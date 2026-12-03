/**
 * The direct analysis endpoint: its configuration validation, its API-key
 * credential reference, the save-before-test helper, and the composition's
 * analyser selection.
 *
 * The owner asked for the paper-reader's provider settings: pick a preset
 * (DeepSeek, 智谱 GLM, Kimi, …) or a custom OpenAI-compatible endpoint, type a
 * base URL, a model id, and an API key, press **Test & save**, and have cloud
 * analysis call that endpoint directly instead of going through a DSH provider
 * route. This module is the host half of that contract and has no route or
 * panel code:
 *
 * - **configuration** — `analysis.endpoint` is an optional
 *   `{ baseUrl, model, label? }` object. `baseUrl` must be an absolute
 *   `http(s)` URL without credentials or extra URL parts, `model` must be
 *   non-empty, and `label` is a bounded display name. The endpoint exists only
 *   when both `baseUrl` and `model` are present; a half-written endpoint falls
 *   back to the profile's legacy provider/model pair instead of being invented
 *   from one field.
 * - **the key** — one fixed credential reference,
 *   {@link ANALYSIS_ENDPOINT_CREDENTIAL_REF}, read through the host's
 *   `credentials` seam. The key never enters the profile and this module never
 *   returns it: GET answers use `credentials.describe()` (presence, source,
 *   writability, optional masked preview).
 * - **the test** — {@link testAnalysisEndpoint} sends one minimal
 *   `/chat/completions` request with the candidate URL, model, and key, and
 *   reports `{ ok, status, model, error }` for the save-before-persist step.
 *   A failure is what stops a broken endpoint from being saved.
 * - **the selection** — {@link selectAnalysisAnalyser} chooses the direct
 *   adapter when a complete endpoint and the credential seam exist, and the
 *   host adapter otherwise, so `/dayflow-analyze`, the worker, and the
 *   scheduled closes all share one decision.
 *
 * **Consent.** A direct endpoint can be a remote server, so it is treated as
 * cloud: `consent: none` blocks every call, `consent: cloud` accepts any valid
 * http(s) endpoint, and `consent: local` accepts only a loopback endpoint
 * (`localhost`, `127.0.0.1`, `::1`) — a rule enforced when the profile loads
 * (see `resolveConfig`), when the panel tests or saves an endpoint, and when
 * the composition picks the analyser.
 * @module dsh-plugin-dayflow/analyse/endpoint
 */

import { DayflowError } from '../errors.js';
import type {
  PanelAnalysisEndpointCredential,
  PanelAnalysisEndpointInfo,
  PanelAnalysisEndpointTestResult,
  PanelAnalysisEndpointView,
} from '../panel-contract.js';
import { createDirectAnalyser, directChatCompletionsUrl } from './direct.js';
import { createHostAnalyser } from './host.js';
import type { HostLlmLike } from './host.js';
import type { AnalysisLlmStream } from './llm.js';

/**
 * The one credential reference the direct endpoint's API key lives under.
 *
 * The profile carries no secret: the key is stored through the host credential
 * seam under this fixed reference, so it can be rotated, masked, and removed
 * without editing YAML. `DAYFLOW_ANALYSIS_API_KEY` is also the environment
 * variable a headless composition can export when no credential service is
 * mounted.
 */
export const ANALYSIS_ENDPOINT_CREDENTIAL_REF = 'DAYFLOW_ANALYSIS_API_KEY';

/** Most characters an endpoint label may hold, after trimming. */
export const MAX_ANALYSIS_ENDPOINT_LABEL_LENGTH = 80;

/** How long one connection test may take before it is reported as timed out. */
export const ANALYSIS_ENDPOINT_TEST_TIMEOUT_MS = 15_000;

/**
 * The provider name the analysis ledger records for a direct call.
 *
 * A direct endpoint has no DSH provider route, so the pipeline still needs one
 * stable string for the job/activity payload. This is bookkeeping, not a
 * provider claim: the status summary names the endpoint's label (or its host)
 * instead of this constant.
 */
export const DIRECT_ANALYSIS_PROVIDER = 'direct-endpoint';

/** The endpoint block as written in the profile's `analysis` config. */
export interface AnalysisEndpointConfig {
  /** Absolute `http(s)` base URL, for example `https://api.deepseek.com`. */
  baseUrl?: string;
  /** The model id the endpoint serves, for example `deepseek-flash`. */
  model?: string;
  /** Optional human label (a preset name), at most 80 characters. */
  label?: string;
}

/** A complete, validated direct endpoint. */
export interface ResolvedAnalysisEndpoint {
  /** Normalized base URL: trimmed and without trailing slashes. */
  readonly baseUrl: string;
  /** The trimmed model id. */
  readonly model: string;
  /** The trimmed preset label, present only when the profile wrote one. */
  readonly label?: string;
}

/**
 * The host credential seam, narrowed to the four members this plugin uses.
 *
 * The real service is `@deepseek-ai/dsh-credentials`; this plugin does not
 * import that package (it is not a declared dependency yet), so the members are
 * read structurally through `ctx.get('credentials')`. The credential reference
 * is a branded string type in the package and a plain string at runtime, so a
 * plain string is compatible.
 */
export interface CredentialServiceLike {
  /** Resolve a reference to its current value, or `undefined` when unset. */
  resolve(ref: string): Promise<{ value: string; source?: string } | undefined>;
  /** Presence/writability facts for a configuration UI; never the value. */
  describe(ref: string): Promise<CredentialInfoLike>;
  /** Store a value under the reference, when the provider supports writes. */
  set?(ref: string, value: string): Promise<void>;
  /** Remove a stored value; a no-op when absent. */
  unset?(ref: string): Promise<void>;
}

/** The credential facts a configuration UI may show; never the value. */
export interface CredentialInfoLike {
  /** Whether the reference is configured. */
  configured: boolean;
  /** Provider-defined source layer, when reported. */
  source?: string;
  /** Whether a stored write would currently succeed. */
  writable?: boolean;
  /** Optional provider-supplied masked preview. */
  masked?: string;
}

/** Describe a rejected value without echoing a whole object. */
function describeReceived(value: unknown): string {
  if (typeof value === 'string') return JSON.stringify(value);
  if (value === undefined) return 'undefined';
  if (value === null) return 'null';
  if (Array.isArray(value)) return 'an array';
  if (typeof value === 'object') return 'an object';
  return String(value);
}

/** A trimmed, non-empty, length-bounded string, or an `invalid_input` error. */
function requiredText(value: unknown, field: string, maxLength?: number): string {
  if (typeof value !== 'string') {
    throw new DayflowError(`${field} must be a string (received ${describeReceived(value)}).`, 'invalid_input');
  }
  const trimmed = value.trim();
  if (trimmed === '') {
    throw new DayflowError(`${field} must be a non-empty string.`, 'invalid_input');
  }
  if (maxLength !== undefined && trimmed.length > maxLength) {
    throw new DayflowError(
      `${field} must be at most ${String(maxLength)} characters (received ${String(trimmed.length)}).`,
      'invalid_input',
    );
  }
  return trimmed;
}

/**
 * Validate and normalize one endpoint base URL.
 *
 * Accepted: an absolute `http://` or `https://` URL with a host and a path
 * (trailing slashes trimmed), such as `https://api.deepseek.com` or
 * `https://open.bigmodel.cn/api/coding/paas/v4`. Refused: any other scheme
 * (`file:`, `ftp:`, …), credentials embedded in the URL (`user:pass@host`,
 * which would leak a secret through logs), a missing host, and a query or
 * fragment, which would make `{baseUrl}/chat/completions` ambiguous.
 * @param value - the untrusted base URL.
 * @param field - the path used in an error message.
 * @returns the normalized URL, without a trailing slash.
 * @throws DayflowError `invalid_input` when the URL is unusable.
 */
export function normalizeAnalysisEndpointBaseUrl(value: unknown, field = 'analysis.endpoint.baseUrl'): string {
  const text = requiredText(value, field);
  let url: URL;
  try {
    url = new URL(text);
  } catch {
    throw new DayflowError(
      `${field} must be an absolute http:// or https:// URL (received ${JSON.stringify(text)}).`,
      'invalid_input',
    );
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new DayflowError(
      `${field} must use http:// or https:// (received scheme ${JSON.stringify(url.protocol.replace(/:$/, ''))}).`,
      'invalid_input',
    );
  }
  if (url.username !== '' || url.password !== '') {
    throw new DayflowError(
      `${field} must not embed a username or password; the API key is stored through the credential service.`,
      'invalid_input',
    );
  }
  if (url.hostname === '') {
    throw new DayflowError(`${field} must name a host (received ${JSON.stringify(text)}).`, 'invalid_input');
  }
  if (url.search !== '' || url.hash !== '') {
    throw new DayflowError(
      `${field} must not carry a query or fragment; put the base path in the URL itself.`,
      'invalid_input',
    );
  }
  const trimmed = text.replace(/\/+$/, '');
  return trimmed;
}

/**
 * Whether an endpoint URL stays on this machine.
 *
 * The analysis-local consent accepts only loopback endpoints: the point of
 * `local` is that no cloud server sees the journal or the screen metadata, and
 * a direct endpoint can be anywhere. Only `localhost`, `127.0.0.1`, and `::1`
 * count; a LAN or tailnet address is a remote server from this machine's point
 * of view.
 * @param baseUrl - the candidate base URL.
 * @returns true for a loopback host.
 */
export function isLocalEndpointUrl(baseUrl: string): boolean {
  let host: string;
  try {
    // WHATWG URL keeps an IPv6 hostname in brackets (`[::1]`); the compare
    // wants the bare address.
    host = new URL(baseUrl).hostname.toLowerCase().replace(/^\[/, '').replace(/\]$/, '');
  } catch {
    return false;
  }
  return host === 'localhost' || host === '127.0.0.1' || host === '::1';
}

/**
 * The endpoint's host, used by the status line when no label is configured.
 * @param baseUrl - a valid endpoint base URL.
 * @returns the lowercased hostname, or an empty string for a malformed URL.
 */
export function endpointHostname(baseUrl: string): string {
  try {
    return new URL(baseUrl).hostname.toLowerCase();
  } catch {
    return '';
  }
}

/**
 * Validate the profile's `analysis.endpoint` block.
 *
 * Every field that is present must be valid; blank strings mean "not written".
 * The block is enabled only when both `baseUrl` and `model` are present, so an
 * incomplete endpoint returns `undefined` and the profile keeps its legacy
 * provider/model pair. A malformed `baseUrl`, a non-string field, or an
 * over-long label is the profile author's mistake and fails as `invalid_input`.
 * @param value - the untrusted `analysis.endpoint` value.
 * @returns the complete endpoint, or `undefined` when absent or incomplete.
 * @throws DayflowError `invalid_input` for a malformed field.
 */
export function resolveAnalysisEndpointInput(value: unknown): ResolvedAnalysisEndpoint | undefined {
  if (value === undefined || value === null) return undefined;
  if (typeof value !== 'object' || Array.isArray(value)) {
    throw new DayflowError(
      `analysis.endpoint must be an object { baseUrl, model, label? } (received ${describeReceived(value)}).`,
      'invalid_input',
    );
  }
  const record = value as Record<string, unknown>;
  for (const key of Object.keys(record)) {
    if (key !== 'baseUrl' && key !== 'model' && key !== 'label') {
      throw new DayflowError(`Unknown analysis.endpoint key ${JSON.stringify(key)}.`, 'invalid_input');
    }
  }

  const rawBaseUrl = record.baseUrl;
  let baseUrl = '';
  if (rawBaseUrl !== undefined && rawBaseUrl !== null) {
    if (typeof rawBaseUrl !== 'string') {
      throw new DayflowError(
        `analysis.endpoint.baseUrl must be a string (received ${describeReceived(rawBaseUrl)}).`,
        'invalid_input',
      );
    }
    baseUrl = rawBaseUrl.trim() === '' ? '' : normalizeAnalysisEndpointBaseUrl(rawBaseUrl);
  }

  const rawModel = record.model;
  let model = '';
  if (rawModel !== undefined && rawModel !== null) {
    if (typeof rawModel !== 'string') {
      throw new DayflowError(
        `analysis.endpoint.model must be a string (received ${describeReceived(rawModel)}).`,
        'invalid_input',
      );
    }
    model = rawModel.trim();
  }

  const rawLabel = record.label;
  let label: string | undefined;
  if (rawLabel !== undefined && rawLabel !== null) {
    if (typeof rawLabel !== 'string') {
      throw new DayflowError(
        `analysis.endpoint.label must be a string of at most ${String(MAX_ANALYSIS_ENDPOINT_LABEL_LENGTH)} characters (received ${describeReceived(rawLabel)}).`,
        'invalid_input',
      );
    }
    const trimmed = rawLabel.trim();
    if (trimmed !== '') {
      if (trimmed.length > MAX_ANALYSIS_ENDPOINT_LABEL_LENGTH) {
        throw new DayflowError(
          `analysis.endpoint.label must be at most ${String(MAX_ANALYSIS_ENDPOINT_LABEL_LENGTH)} characters (received ${String(trimmed.length)}).`,
          'invalid_input',
        );
      }
      label = trimmed;
    }
  }

  if (baseUrl === '' || model === '') return undefined;
  const resolved: ResolvedAnalysisEndpoint = { baseUrl, model };
  if (label !== undefined) return { ...resolved, label };
  return resolved;
}

/**
 * Throw when a configured endpoint is incompatible with the analysis consent.
 *
 * `consent: local` means frames and journal text stay on this machine, so an
 * endpoint that is not loopback is refused. `cloud` accepts any valid endpoint,
 * and `none` blocks every call anyway, so the check does not apply there.
 * @param endpoint - the complete endpoint, when configured.
 * @param consent - the profile's analysis consent.
 * @throws DayflowError `invalid_input` when a local consent names a remote endpoint.
 */
export function assertEndpointConsent(
  endpoint: ResolvedAnalysisEndpoint | undefined,
  consent: 'none' | 'cloud' | 'local',
): void {
  if (endpoint === undefined || consent !== 'local') return;
  if (isLocalEndpointUrl(endpoint.baseUrl)) return;
  throw new DayflowError(
    `analysis.consent is "local", so analysis.endpoint.baseUrl must stay on this machine (localhost, 127.0.0.1, or ::1); received ${JSON.stringify(endpoint.baseUrl)}.`,
    'invalid_input',
  );
}

/** The failure text for a connection test under a local consent. */
export const ENDPOINT_LOCAL_CONSENT_TEST_TEXT =
  'analysis.consent is "local", so the endpoint must be on this machine (localhost, 127.0.0.1, or ::1).';

/** Tuning for {@link testAnalysisEndpoint}; every seam has a production default. */
export interface TestAnalysisEndpointOptions {
  /** The candidate base URL. */
  baseUrl: string;
  /** The candidate model id. */
  model: string;
  /** The candidate API key (never echoed in the result). */
  apiKey: string;
  /** Injectable `fetch`, so tests run against a stub; defaults to the global. */
  fetch?: typeof globalThis.fetch;
  /** Abort one test after this many milliseconds (default 15 s). */
  timeoutMs?: number;
  /** Refuse a non-loopback endpoint, for `analysis.consent: local`. */
  requireLocalhost?: boolean;
}

/** Collapse whitespace, redact the key, and bound one reported detail. */
function testDetail(text: string, apiKey: string): string {
  const redacted = apiKey === '' ? text : text.split(apiKey).join('[redacted]');
  const collapsed = redacted.replace(/\s+/g, ' ').trim();
  return collapsed.length > 300 ? `${collapsed.slice(0, 300)}…` : collapsed;
}

/** The message of an unknown thrown value, redacted and bounded. */
function errorDetail(error: unknown, apiKey: string): string {
  const message = error instanceof Error ? error.message : String(error);
  const cause = error instanceof Error && error.cause instanceof Error ? `: ${error.cause.message}` : '';
  return testDetail(`${message}${cause}`, apiKey);
}

/**
 * Test one candidate endpoint before the panel persists it.
 *
 * Sends a deliberately tiny chat completion (`max_tokens: 1`, one `ping`
 * message) so the check proves the URL, the key, and the model name match the
 * endpoint without a real analysis prompt. The result is safe to show: the key
 * is redacted from every quoted body and error, and the model id and HTTP
 * status are what a user needs to fix a wrong preset.
 *
 * A 2xx answer that is not a chat completion is reported as a failure, because
 * several OpenAI-compatible gateways answer `200` with an error envelope
 * (`{"code":…,"success":false}`) when the base path is wrong; checking only
 * the status would save a broken endpoint.
 * @param options - candidate URL/model/key plus the fetch, timeout, and locality seams.
 * @returns `{ ok: true, status, model }`, or `{ ok: false, status?, error }`.
 */
export async function testAnalysisEndpoint(
  options: TestAnalysisEndpointOptions,
): Promise<PanelAnalysisEndpointTestResult> {
  const apiKey = typeof options.apiKey === 'string' ? options.apiKey.trim() : '';
  let baseUrl: string;
  let model: string;
  try {
    baseUrl = normalizeAnalysisEndpointBaseUrl(options.baseUrl, 'analysis.endpoint.baseUrl');
    model = requiredText(options.model, 'analysis.endpoint.model');
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : String(error) };
  }
  if (apiKey === '') {
    return { ok: false, error: 'An API key is required to test the endpoint.' };
  }
  if (options.requireLocalhost === true && !isLocalEndpointUrl(baseUrl)) {
    return { ok: false, error: ENDPOINT_LOCAL_CONSENT_TEST_TEXT };
  }

  const fetchImpl = options.fetch ?? globalThis.fetch;
  const timeoutMs =
    options.timeoutMs === undefined || !Number.isFinite(options.timeoutMs) || options.timeoutMs <= 0
      ? ANALYSIS_ENDPOINT_TEST_TIMEOUT_MS
      : Math.floor(options.timeoutMs);
  const controller = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort(new Error('endpoint test timeout'));
  }, timeoutMs);
  const startedAt = Date.now();

  try {
    const response = await fetchImpl(directChatCompletionsUrl(baseUrl), {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        accept: 'application/json',
        authorization: `Bearer ${apiKey}`,
      },
      // The same envelope the analyser sends (roles + temperature), with tiny
      // contents: the probe proves the path/key/model triple, not the prompt.
      body: JSON.stringify({
        model,
        messages: [
          { role: 'system', content: 'ping' },
          { role: 'user', content: 'ping' },
        ],
        max_tokens: 1,
        temperature: 0,
      }),
      // A validated URL must not bounce the bearer key to another host.
      redirect: 'error',
      signal: controller.signal,
    });
    const latencyMs = Date.now() - startedAt;
    const text = await response.text().catch(() => '');
    if (!response.ok) {
      const detail = testDetail(text, apiKey);
      return {
        ok: false,
        status: response.status,
        latencyMs,
        error: `HTTP ${String(response.status)}${detail === '' ? '' : ` ${detail}`}`,
      };
    }
    let body: unknown;
    try {
      body = JSON.parse(text);
    } catch {
      return {
        ok: false,
        status: response.status,
        latencyMs,
        error: `HTTP 200 but the response is not a chat completion: ${testDetail(text, apiKey)} (check the base URL path, for example 智谱 uses /api/coding/paas/v4).`,
      };
    }
    if (body === null || typeof body !== 'object' || !Array.isArray((body as { choices?: unknown }).choices)) {
      return {
        ok: false,
        status: response.status,
        latencyMs,
        error: `HTTP 200 but the response is not a chat completion: ${testDetail(text, apiKey)} (check the base URL path, for example 智谱 uses /api/coding/paas/v4).`,
      };
    }
    const reported = (body as { model?: unknown }).model;
    const result: PanelAnalysisEndpointTestResult = { ok: true, status: response.status, latencyMs };
    const reportedModel = typeof reported === 'string' ? reported.trim() : '';
    result.model = reportedModel === '' ? model : reportedModel;
    return result;
  } catch (error) {
    if (timedOut) {
      return { ok: false, latencyMs: Date.now() - startedAt, error: `Timed out after ${String(timeoutMs)} ms.` };
    }
    return { ok: false, latencyMs: Date.now() - startedAt, error: errorDetail(error, apiKey) };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Mask one API key for display: the first three and last four characters.
 *
 * The host credential service usually supplies its own masked preview; this
 * helper exists for a composition that stores the value itself and for tests,
 * and it matches the reference project's convention. A short key is fully
 * masked so no useful fragment is shown.
 * @param key - the full key.
 * @returns the display string, never the full key.
 */
export function maskApiKey(key: string): string {
  const trimmed = key.trim();
  if (trimmed === '') return '';
  return trimmed.length <= 8 ? '••••' : `${trimmed.slice(0, 3)}…${trimmed.slice(-4)}`;
}

/**
 * The task-contract spelling of {@link testAnalysisEndpoint}.
 *
 * The 0.15 brief names the helper `testEndpoint`; the module keeps the
 * qualified name in its implementation so the endpoint's other helpers read
 * clearly, and exports this alias for callers that were written against the
 * brief. It is the same function with the same options.
 */
export const testEndpoint = testAnalysisEndpoint;

/**
 * Read the host's credential service through the context's optional `get`.
 *
 * The service is an optional host member (a minimal composition need not mount
 * it), so this returns `undefined` instead of throwing, and only claims the
 * three members the endpoint path uses.
 * @param host - the composition context (or a fake with a `get`).
 * @returns the narrowed service, or `undefined` when it is not mounted.
 */
export function credentialServiceFromHost(host: {
  get?: (name: string) => unknown;
}): CredentialServiceLike | undefined {
  let service: unknown;
  try {
    service = host.get?.('credentials');
  } catch {
    return undefined;
  }
  if (service === null || typeof service !== 'object') return undefined;
  const candidate = service as { resolve?: unknown; describe?: unknown };
  if (typeof candidate.resolve !== 'function' || typeof candidate.describe !== 'function') return undefined;
  return service as CredentialServiceLike;
}

/**
 * Describe the endpoint API-key credential for a configuration UI.
 *
 * Never resolves the value: only `describe()` is called, so the answer is
 * presence, source, writability, and the provider's masked preview. A missing
 * service reads as `{ configured: false, writable: false }`, and a broken
 * describe call reads the same way rather than failing a status read.
 * @param credentials - the host credential service, when mounted.
 * @returns the credential facts the GET route answers with.
 */
export async function describeAnalysisCredential(
  credentials: CredentialServiceLike | undefined,
): Promise<PanelAnalysisEndpointCredential> {
  if (credentials === undefined) return { configured: false, writable: false };
  try {
    const info = await credentials.describe(ANALYSIS_ENDPOINT_CREDENTIAL_REF);
    const credential: PanelAnalysisEndpointCredential = {
      configured: info.configured === true,
      writable: info.writable === true,
    };
    const masked = typeof info.masked === 'string' ? info.masked : '';
    if (masked !== '') credential.masked = masked;
    if (typeof info.source === 'string' && info.source !== '') credential.source = info.source;
    return credential;
  } catch {
    return { configured: false, writable: false };
  }
}

/**
 * Resolve the endpoint's current API key, once per call.
 *
 * A missing service, an unset reference, an empty stored value, or a throwing
 * provider all read as "no key"; the direct adapter turns that into its
 * actionable "save a key" failure. No value is logged or cached here.
 * @param credentials - the host credential service, when mounted.
 * @returns the key, or `undefined`.
 */
export async function resolveAnalysisApiKey(
  credentials: CredentialServiceLike | undefined,
): Promise<string | undefined> {
  if (credentials === undefined) return undefined;
  try {
    const resolved = await credentials.resolve(ANALYSIS_ENDPOINT_CREDENTIAL_REF);
    const value = resolved?.value?.trim() ?? '';
    return value === '' ? undefined : value;
  } catch {
    return undefined;
  }
}

/**
 * Build the GET route's answer for the endpoint row.
 *
 * The endpoint half is a projection of the resolved configuration (never the
 * profile file), and the credential half comes from `describe()` only, so the
 * answer cannot leak a key. An incomplete or absent endpoint is `null`.
 * @param endpoint - the resolved endpoint, when the profile has a complete one.
 * @param credentials - the host credential service, when mounted.
 * @returns the endpoint and credential view.
 */
export async function describeAnalysisEndpoint(
  endpoint: ResolvedAnalysisEndpoint | undefined,
  credentials: CredentialServiceLike | undefined,
): Promise<PanelAnalysisEndpointView> {
  const info: PanelAnalysisEndpointInfo | null =
    endpoint === undefined
      ? null
      : {
          baseUrl: endpoint.baseUrl,
          model: endpoint.model,
          ...(endpoint.label === undefined ? {} : { label: endpoint.label }),
        };
  return { endpoint: info, credential: await describeAnalysisCredential(credentials) };
}

/** Which adapter the composition installed for this run. */
export type AnalysisAnalyserSource = 'direct' | 'host';

/**
 * Why a configured endpoint was not used, when it was not.
 *
 * - `no-credentials`: the host did not mount a credential service, so the
 *   endpoint's key cannot be read; the host provider/model path is used.
 * - `local-consent-requires-localhost`: `analysis.consent` is `local` and the
 *   configured endpoint is not loopback. `resolveConfig` refuses such a profile
 *   at load time, so this is the defensive answer for a hand-built config.
 */
export type AnalysisAnalyserFallbackReason = 'no-credentials' | 'local-consent-requires-localhost';

/** The analyser the composition should call, and where it goes. */
export interface AnalysisAnalyserSelection {
  /** The model seam: a direct endpoint adapter, or the host adapter. */
  analyser: AnalysisLlmStream;
  /** `direct` posts to the configured endpoint; `host` uses `llm.stream`. */
  source: AnalysisAnalyserSource;
  /** The endpoint in use, when `source` is `direct`. */
  endpoint?: ResolvedAnalysisEndpoint;
  /** Why the host adapter was chosen although an endpoint is configured. */
  fallbackReason?: AnalysisAnalyserFallbackReason;
}

/** The configuration slice the analyser selection reads. */
export interface AnalysisAnalyserInput {
  /** The resolved `analysis` block (its `endpoint` field is the only one read). */
  analysis: {
    /** Where screen-derived data may go; `local` restricts a direct endpoint to loopback. */
    consent: 'none' | 'cloud' | 'local';
    /** The complete direct endpoint, when the profile configured one. */
    endpoint?: ResolvedAnalysisEndpoint;
  };
}

/** Tuning for {@link selectAnalysisAnalyser}. */
export interface SelectAnalysisAnalyserOptions extends AnalysisAnalyserInput {
  /** The host `llm` service (or a fake with the same shape) for the fallback. */
  llm: HostLlmLike;
  /** The host credential seam; absent means the direct endpoint cannot read a key. */
  credentials?: CredentialServiceLike;
  /** Injectable `fetch` for the direct adapter, so tests stay off the network. */
  fetch?: typeof globalThis.fetch;
  /** Abort one direct attempt after this many milliseconds. */
  timeoutMs?: number;
  /** Output token ceiling for one call; omitted leaves the endpoint/provider default. */
  maxTokens?: number;
  /** Host adapter token ceiling, when the host path is chosen. */
  hostMaxTokens?: number;
}

/**
 * Choose the analyser the worker, `/dayflow-analyze`, and the scheduled closes
 * call.
 *
 * A complete `analysis.endpoint` plus a mounted credential service selects the
 * direct adapter, whose per-call key resolution is the point of the feature. A
 * profile without an endpoint keeps the pre-0.15 host adapter unchanged; a
 * profile with an endpoint it cannot use (no credential service, or a
 * non-loopback endpoint under a local consent) also keeps the host adapter, and
 * reports why. The selection never resolves a key itself.
 * @param options - the analysis block, the host `llm` service, and the seams.
 * @returns the analyser and the path it uses.
 */
export function selectAnalysisAnalyser(options: SelectAnalysisAnalyserOptions): AnalysisAnalyserSelection {
  const hostAnalyser = (): AnalysisLlmStream =>
    createHostAnalyser(options.llm, options.hostMaxTokens === undefined ? {} : { maxTokens: options.hostMaxTokens });

  const endpoint = options.analysis.endpoint;
  if (endpoint === undefined) return { analyser: hostAnalyser(), source: 'host' };
  if (options.analysis.consent === 'local' && !isLocalEndpointUrl(endpoint.baseUrl)) {
    return { analyser: hostAnalyser(), source: 'host', fallbackReason: 'local-consent-requires-localhost' };
  }
  const credentials = options.credentials;
  if (credentials === undefined) return { analyser: hostAnalyser(), source: 'host', fallbackReason: 'no-credentials' };

  const direct = createDirectAnalyser({
    resolveApiKey: () => resolveAnalysisApiKey(credentials),
    baseUrl: endpoint.baseUrl,
    model: endpoint.model,
    ...(endpoint.label === undefined ? {} : { label: endpoint.label }),
    ...(options.fetch === undefined ? {} : { fetch: options.fetch }),
    ...(options.timeoutMs === undefined ? {} : { timeoutMs: options.timeoutMs }),
    ...(options.maxTokens === undefined ? {} : { maxTokens: options.maxTokens }),
  });
  return { analyser: direct, source: 'direct', endpoint };
}
