/**
 * The direct analysis endpoint: URL validation, the profile block resolver, the
 * credential helpers, the connection-test helper, the consent gates that treat
 * a complete endpoint as the configured model pair, the status/settings
 * projection, and the `GET/POST /api/dayflow/analysis/endpoint` route.
 *
 * The wire tests use a fake Fetch registry and a fake bridge, so no panel or
 * network is involved; the connection test gets both a fake fetch and a real
 * loopback `node:http` server (no egress).
 */
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { randomUUID } from 'node:crypto';
import { after, test } from 'node:test';

import { resolveConfig } from '../src/config.js';
import type { ResolvedAnalysisConfig } from '../src/config.js';
import { decideAnalysis } from '../src/analyse/consent.js';
import {
  ANALYSIS_ENDPOINT_CREDENTIAL_REF,
  ENDPOINT_LOCAL_CONSENT_TEST_TEXT,
  credentialServiceFromHost,
  describeAnalysisCredential,
  describeAnalysisEndpoint,
  endpointHostname,
  isLocalEndpointUrl,
  maskApiKey,
  normalizeAnalysisEndpointBaseUrl,
  resolveAnalysisEndpointInput,
  selectAnalysisAnalyser,
  testAnalysisEndpoint,
} from '../src/analyse/endpoint.js';
import type { CredentialServiceLike } from '../src/analyse/endpoint.js';
import { DIRECT_ANALYSIS_PROVIDER } from '../src/analyse/endpoint.js';
import { buildAnalysisStatus } from '../src/analyse/status.js';
import { decideTextAnalysis } from '../src/automation/consent.js';
import { DayflowError } from '../src/errors.js';
import { PANEL_ANALYSIS_ENDPOINT_PATH } from '../src/panel-contract.js';
import type {
  PanelAnalysisEndpointSaveResponse,
  PanelAnalysisEndpointView,
} from '../src/panel-contract.js';
import { ANALYSIS_ENDPOINT_UNAVAILABLE_TEXT, registerPanelRoutes } from '../src/panel.js';
import type { PanelAnalysisEndpointBridge, PanelRouteOptions } from '../src/panel.js';
import { buildPanelSettings, mergePanelSettingsPatch } from '../src/settings.js';
import { makeRuntime } from './helpers.js';

// --- shared fixtures --------------------------------------------------------

/** A complete analysis block for the runtime override. */
function analysisConfig(overrides: Partial<ResolvedAnalysisConfig> = {}): ResolvedAnalysisConfig {
  return {
    enabled: true,
    intervalMinutes: 5,
    consent: 'none',
    provider: '',
    model: '',
    windowMinutes: 10,
    framesPerWindow: 3,
    maxCallsPerDay: 120,
    dailyTokenBudget: 200_000,
    localProviders: [],
    ...overrides,
  };
}

/** A journal path that never exists, so reads return their empty defaults. */
function missingJournalPath(): string {
  return join(tmpdir(), `dsh-dayflow-endpoint-test-${randomUUID()}.sqlite`);
}

/** Assert a value is rejected as invalid input. */
function rejectsInvalid(fn: () => unknown, pattern: RegExp): void {
  assert.throws(
    fn,
    (error: unknown) =>
      error instanceof DayflowError && error.code === 'invalid_input' && pattern.test(error.message),
  );
}

// --- URL validation ---------------------------------------------------------

test('the endpoint base URL keeps its path and loses only trailing slashes', () => {
  assert.equal(normalizeAnalysisEndpointBaseUrl('https://api.deepseek.com'), 'https://api.deepseek.com');
  assert.equal(normalizeAnalysisEndpointBaseUrl('  https://api.deepseek.com/  '), 'https://api.deepseek.com');
  assert.equal(
    normalizeAnalysisEndpointBaseUrl('https://open.bigmodel.cn/api/coding/paas/v4///'),
    'https://open.bigmodel.cn/api/coding/paas/v4',
  );
  assert.equal(normalizeAnalysisEndpointBaseUrl('http://127.0.0.1:11434/v1'), 'http://127.0.0.1:11434/v1');
});

test('the endpoint validation refuses every URL shape that is not a plain http(s) base', () => {
  rejectsInvalid(() => normalizeAnalysisEndpointBaseUrl('file:///etc/passwd'), /http:\/\//);
  rejectsInvalid(() => normalizeAnalysisEndpointBaseUrl('ftp://example.com'), /http:\/\//);
  rejectsInvalid(() => normalizeAnalysisEndpointBaseUrl('api.deepseek.com'), /absolute/);
  rejectsInvalid(() => normalizeAnalysisEndpointBaseUrl(''), /non-empty/);
  rejectsInvalid(() => normalizeAnalysisEndpointBaseUrl(42), /must be a string/);
  rejectsInvalid(
    () => normalizeAnalysisEndpointBaseUrl('https://user:secret@api.deepseek.com'),
    /username or password/,
  );
  rejectsInvalid(() => normalizeAnalysisEndpointBaseUrl('https://api.deepseek.com?x=1'), /query or fragment/);
  rejectsInvalid(() => normalizeAnalysisEndpointBaseUrl('https://api.deepseek.com#frag'), /query or fragment/);
});

test('locality is loopback only, and the hostname helper is the honest display value', () => {
  assert.equal(isLocalEndpointUrl('http://localhost:11434'), true);
  assert.equal(isLocalEndpointUrl('http://127.0.0.1:4000/v1'), true);
  assert.equal(isLocalEndpointUrl('http://[::1]:8080'), true);
  assert.equal(isLocalEndpointUrl('http://LOCALHOST:1234'), true);
  assert.equal(isLocalEndpointUrl('https://api.deepseek.com'), false);
  assert.equal(isLocalEndpointUrl('http://192.168.1.10:11434'), false);
  assert.equal(isLocalEndpointUrl('not a url'), false);

  assert.equal(endpointHostname('https://api.deepseek.com/v1'), 'api.deepseek.com');
  assert.equal(endpointHostname('not a url'), '');
});

// --- the profile block ------------------------------------------------------

test('a complete endpoint resolves trimmed, with an optional bounded label', () => {
  assert.deepEqual(
    resolveAnalysisEndpointInput({
      baseUrl: ' https://api.kimi.com/coding/v1/ ',
      model: ' k3 ',
      label: ' Kimi ',
    }),
    { baseUrl: 'https://api.kimi.com/coding/v1', model: 'k3', label: 'Kimi' },
  );
  assert.deepEqual(resolveAnalysisEndpointInput({ baseUrl: 'http://localhost:11434', model: 'qwen3:8b' }), {
    baseUrl: 'http://localhost:11434',
    model: 'qwen3:8b',
  });
  assert.deepEqual(
    resolveAnalysisEndpointInput({ baseUrl: 'http://localhost:11434', model: 'qwen3:8b', label: '   ' }),
    { baseUrl: 'http://localhost:11434', model: 'qwen3:8b' },
  );
});

test('an absent or half-written endpoint resolves to nothing so the legacy pair applies', () => {
  assert.equal(resolveAnalysisEndpointInput(undefined), undefined);
  assert.equal(resolveAnalysisEndpointInput(null), undefined);
  assert.equal(resolveAnalysisEndpointInput({}), undefined);
  assert.equal(resolveAnalysisEndpointInput({ baseUrl: 'https://api.deepseek.com' }), undefined);
  assert.equal(resolveAnalysisEndpointInput({ model: 'deepseek-flash' }), undefined);
  assert.equal(resolveAnalysisEndpointInput({ baseUrl: '  ', model: 'deepseek-flash' }), undefined);
});

test('a malformed endpoint block is invalid input, never silently ignored', () => {
  rejectsInvalid(() => resolveAnalysisEndpointInput('not-an-object'), /must be an object/);
  rejectsInvalid(() => resolveAnalysisEndpointInput(['https://api.deepseek.com']), /must be an object/);
  rejectsInvalid(() => resolveAnalysisEndpointInput({ baseUrl: 'https://api.deepseek.com', model: 'm', key: 'x' }), /Unknown analysis\.endpoint key/);
  rejectsInvalid(() => resolveAnalysisEndpointInput({ baseUrl: 1, model: 'm' }), /baseUrl must be a string/);
  rejectsInvalid(() => resolveAnalysisEndpointInput({ baseUrl: 'file:///x', model: 'm' }), /http:\/\//);
  rejectsInvalid(
    () => resolveAnalysisEndpointInput({ baseUrl: 'https://api.example.com', model: 'm', label: 'x'.repeat(81) }),
    /at most 80 characters/,
  );
  rejectsInvalid(
    () => resolveAnalysisEndpointInput({ baseUrl: 'https://api.example.com', model: 'm', label: 7 }),
    /label must be a string/,
  );
});

// --- config resolution ------------------------------------------------------

test('a default profile carries no endpoint key at all', () => {
  const resolved = resolveConfig({ databasePath: '/nonexistent/dayflow/chunks.sqlite' });
  assert.equal('endpoint' in resolved.analysis, false, 'the pre-0.15 legacy shape stays byte-identical');
  assert.equal(resolved.analysis.provider, '');
  assert.equal(resolved.analysis.model, '');
});

test('resolveConfig keeps a complete endpoint and leaves the legacy pair untouched', () => {
  const resolved = resolveConfig({
    databasePath: '/nonexistent/dayflow/chunks.sqlite',
    analysis: {
      consent: 'cloud',
      provider: 'legacy-provider',
      model: 'legacy-model',
      endpoint: { baseUrl: 'https://api.deepseek.com/', model: 'deepseek-flash', label: 'DeepSeek' },
    },
  });
  assert.deepEqual(resolved.analysis.endpoint, {
    baseUrl: 'https://api.deepseek.com',
    model: 'deepseek-flash',
    label: 'DeepSeek',
  });
  assert.equal(resolved.analysis.provider, 'legacy-provider');
  assert.equal(resolved.analysis.model, 'legacy-model');
});

test('resolveConfig ignores an incomplete endpoint and rejects a malformed one', () => {
  const partial = resolveConfig({
    databasePath: '/nonexistent/dayflow/chunks.sqlite',
    analysis: { endpoint: { baseUrl: 'https://api.deepseek.com' } },
  });
  assert.equal(partial.analysis.endpoint, undefined);

  rejectsInvalid(
    () =>
      resolveConfig({
        databasePath: '/nonexistent/dayflow/chunks.sqlite',
        analysis: { endpoint: { baseUrl: 'file:///etc/passwd', model: 'm' } },
      }),
    /http:\/\//,
  );
});

test('a local consent refuses a remote endpoint at load, and accepts a loopback one', () => {
  rejectsInvalid(
    () =>
      resolveConfig({
        databasePath: '/nonexistent/dayflow/chunks.sqlite',
        analysis: { consent: 'local', endpoint: { baseUrl: 'https://api.deepseek.com', model: 'x' } },
      }),
    /consent is "local"/,
  );

  const local = resolveConfig({
    databasePath: '/nonexistent/dayflow/chunks.sqlite',
    analysis: { consent: 'local', endpoint: { baseUrl: 'http://127.0.0.1:11434/v1', model: 'qwen3:8b' } },
  });
  assert.equal(local.analysis.endpoint?.baseUrl, 'http://127.0.0.1:11434/v1');
});

// --- credentials ------------------------------------------------------------

/** A fake credential service that records writes and can be made to fail. */
function fakeCredentials(
  initial: string | null = 'sk-stored-key',
  options: { broken?: boolean } = {},
): CredentialServiceLike & { stored?: string; sets: string[]; unsets: number } {
  const service: CredentialServiceLike & { stored?: string; sets: string[]; unsets: number } = {
    ...(initial === null ? {} : { stored: initial }),
    sets: [],
    unsets: 0,
    async resolve(ref: string) {
      if (options.broken === true) throw new Error('store unavailable');
      assert.equal(ref, ANALYSIS_ENDPOINT_CREDENTIAL_REF);
      return service.stored === undefined ? undefined : { value: service.stored, source: 'file' };
    },
    async describe(ref: string) {
      if (options.broken === true) throw new Error('store unavailable');
      assert.equal(ref, ANALYSIS_ENDPOINT_CREDENTIAL_REF);
      return {
        configured: service.stored !== undefined,
        writable: true,
        source: 'file',
        ...(service.stored === undefined ? {} : { masked: maskApiKey(service.stored) }),
      };
    },
    async set(ref: string, value: string) {
      assert.equal(ref, ANALYSIS_ENDPOINT_CREDENTIAL_REF);
      service.sets.push(value);
      service.stored = value;
    },
    async unset(ref: string) {
      assert.equal(ref, ANALYSIS_ENDPOINT_CREDENTIAL_REF);
      service.unsets += 1;
      service.stored = undefined;
    },
  };
  return service;
}

test('the credential facts pass through masked/source/writable and never the key', async () => {
  const credentials = fakeCredentials('sk-abcdefghijklmnop');
  assert.deepEqual(await describeAnalysisCredential(credentials), {
    configured: true,
    writable: true,
    source: 'file',
    masked: maskApiKey('sk-abcdefghijklmnop'),
  });

  assert.deepEqual(await describeAnalysisCredential(undefined), { configured: false, writable: false });
  assert.deepEqual(await describeAnalysisCredential(fakeCredentials(null)), {
    configured: false,
    writable: true,
    source: 'file',
  });
  assert.deepEqual(await describeAnalysisCredential(fakeCredentials('sk-x', { broken: true })), {
    configured: false,
    writable: false,
  });
});

test('the analysis key is resolved trimmed and a broken store reads as no key', async () => {
  const { resolveAnalysisApiKey } = await import('../src/analyse/endpoint.js');
  const credentials = fakeCredentials('  sk-from-store  ');
  assert.equal(await resolveAnalysisApiKey(credentials), 'sk-from-store');
  assert.equal(await resolveAnalysisApiKey(undefined), undefined);
  assert.equal(await resolveAnalysisApiKey(fakeCredentials(null)), undefined);
  assert.equal(await resolveAnalysisApiKey(fakeCredentials('sk-x', { broken: true })), undefined);
});

test('the key mask shows only a head and tail, and fully masks short keys', () => {
  assert.equal(maskApiKey('sk-1234567890abcd'), 'sk-…abcd');
  assert.equal(maskApiKey('short'), '••••');
  assert.equal(maskApiKey(''), '');
});

test('the credential service is read structurally through the optional host get', () => {
  const credentials = fakeCredentials();
  assert.equal(credentialServiceFromHost({ get: (name) => (name === 'credentials' ? credentials : undefined) }), credentials);
  assert.equal(credentialServiceFromHost({ get: () => undefined }), undefined);
  assert.equal(credentialServiceFromHost({}), undefined);
  assert.equal(credentialServiceFromHost({ get: () => ({ resolve: 1 }) }), undefined);
  assert.equal(
    credentialServiceFromHost({
      get: () => {
        throw new Error('no such service');
      },
    }),
    undefined,
  );
});

test('the endpoint view is the config projection plus the credential facts', async () => {
  const view = await describeAnalysisEndpoint(
    { baseUrl: 'https://api.deepseek.com', model: 'deepseek-flash', label: 'DeepSeek' },
    fakeCredentials('sk-abcdefghijklmnop'),
  );
  assert.deepEqual(view, {
    endpoint: { baseUrl: 'https://api.deepseek.com', model: 'deepseek-flash', label: 'DeepSeek' },
    credential: { configured: true, writable: true, source: 'file', masked: 'sk-…mnop' },
  });
  assert.deepEqual(await describeAnalysisEndpoint(undefined, undefined), {
    endpoint: null,
    credential: { configured: false, writable: false },
  });
});

// --- the test helper --------------------------------------------------------

/** One request a fake fetch received. */
interface RecordedCall {
  url: string;
  init: RequestInit;
  body: Record<string, unknown>;
}

/** A fetch stub that answers with the handler and records every call. */
function stubFetch(
  handler: (call: RecordedCall) => Response | Promise<Response>,
): { fetch: typeof globalThis.fetch; calls: RecordedCall[] } {
  const calls: RecordedCall[] = [];
  const fetch = async (input: string | URL | Request, init?: RequestInit): Promise<Response> => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
    const body = typeof init?.body === 'string' ? (JSON.parse(init.body) as Record<string, unknown>) : {};
    const call = { url, init: init ?? {}, body };
    calls.push(call);
    return handler(call);
  };
  return { fetch: fetch as unknown as typeof globalThis.fetch, calls };
}

/** A 2xx chat-completion answer for the test helper. */
function completionBody(model = 'served-model'): Response {
  return new Response(
    JSON.stringify({ model, choices: [{ message: { role: 'assistant', content: 'ok' } }] }),
    { status: 200, headers: { 'content-type': 'application/json' } },
  );
}

test('the connection test sends one tiny completion and reports the model', async () => {
  const { fetch, calls } = stubFetch(() => completionBody('deepseek-flash'));
  const result = await testAnalysisEndpoint({
    baseUrl: 'https://api.deepseek.com/',
    model: 'deepseek-chat',
    apiKey: 'sk-test',
    fetch,
  });
  assert.equal(result.ok, true);
  assert.equal(result.status, 200);
  assert.equal(result.model, 'deepseek-flash');
  assert.equal(typeof result.latencyMs, 'number');

  const call = calls[0]!;
  assert.equal(call.url, 'https://api.deepseek.com/chat/completions');
  assert.equal((call.init.headers as Record<string, string>).authorization, 'Bearer sk-test');
  assert.equal(call.body.model, 'deepseek-chat');
  assert.equal(call.body.max_tokens, 1);
  assert.equal(call.body.temperature, 0);
  assert.deepEqual(call.body.messages, [
    { role: 'system', content: 'ping' },
    { role: 'user', content: 'ping' },
  ]);
  assert.equal(call.init.redirect, 'error', 'a validated URL must not bounce the key elsewhere');
});

test('the connection test does not double-append the completions path', async () => {
  const { fetch, calls } = stubFetch(() => completionBody());
  const result = await testAnalysisEndpoint({
    baseUrl: 'https://api.example.com/v1/chat/completions',
    model: 'm',
    apiKey: 'sk-test',
    fetch,
  });
  assert.equal(result.ok, true);
  assert.equal(calls[0]?.url, 'https://api.example.com/v1/chat/completions');
});

test('a 200 that is not a chat completion is reported as a failure with the path hint', async () => {
  const { fetch } = stubFetch(
    () => new Response(JSON.stringify({ code: 1001, success: false, msg: 'invalid api key' }), { status: 200 }),
  );
  const result = await testAnalysisEndpoint({
    baseUrl: 'https://open.bigmodel.cn/api/paas/v4',
    model: 'glm-4.6',
    apiKey: 'sk-test',
    fetch,
  });
  assert.equal(result.ok, false);
  assert.equal(result.status, 200);
  assert.match(result.error ?? '', /not a chat completion/);
  assert.match(result.error ?? '', /\/api\/coding\/paas\/v4/);
});

test('a rejected HTTP answer reports its status and redacts the key from the body', async () => {
  const { fetch } = stubFetch(
    () => new Response('{"error":"invalid key sk-test"}', { status: 401 }),
  );
  const result = await testAnalysisEndpoint({
    baseUrl: 'https://api.example.com',
    model: 'm',
    apiKey: 'sk-test',
    fetch,
  });
  assert.equal(result.ok, false);
  assert.equal(result.status, 401);
  assert.match(result.error ?? '', /HTTP 401/);
  assert.match(result.error ?? '', /invalid key/);
  assert.doesNotMatch(result.error ?? '', /sk-test/);
});

test('a transport failure reports the cause, and a timeout reports the timeout', async () => {
  const failed = stubFetch(() => Promise.reject(new Error('fetch failed', { cause: new Error('ECONNREFUSED') })));
  const refused = await testAnalysisEndpoint({
    baseUrl: 'https://api.example.com',
    model: 'm',
    apiKey: 'sk-test',
    fetch: failed.fetch,
  });
  assert.equal(refused.ok, false);
  assert.match(refused.error ?? '', /ECONNREFUSED/);

  const hanging = stubFetch(
    (call) =>
      new Promise((_resolve, reject) => {
        call.init.signal?.addEventListener('abort', () => reject(new Error('aborted')));
      }),
  );
  const timedOut = await testAnalysisEndpoint({
    baseUrl: 'https://api.example.com',
    model: 'm',
    apiKey: 'sk-test',
    fetch: hanging.fetch,
    timeoutMs: 20,
  });
  assert.equal(timedOut.ok, false);
  assert.match(timedOut.error ?? '', /Timed out after 20 ms/);
});

test('the connection test refuses an unconfigured candidate and never calls fetch', async () => {
  const { fetch, calls } = stubFetch(() => completionBody());

  const noKey = await testAnalysisEndpoint({ baseUrl: 'https://api.example.com', model: 'm', apiKey: '  ', fetch });
  assert.equal(noKey.ok, false);
  assert.match(noKey.error ?? '', /API key is required/);

  const badUrl = await testAnalysisEndpoint({ baseUrl: 'file:///x', model: 'm', apiKey: 'sk', fetch });
  assert.equal(badUrl.ok, false);

  const noModel = await testAnalysisEndpoint({ baseUrl: 'https://api.example.com', model: ' ', apiKey: 'sk', fetch });
  assert.equal(noModel.ok, false);
  assert.match(noModel.error ?? '', /model/);

  const remote = await testAnalysisEndpoint({
    baseUrl: 'https://api.example.com',
    model: 'm',
    apiKey: 'sk',
    fetch,
    requireLocalhost: true,
  });
  assert.equal(remote.ok, false);
  assert.equal(remote.error, ENDPOINT_LOCAL_CONSENT_TEST_TEXT);

  assert.equal(calls.length, 0, 'no candidate reached the network');
});

// --- a real loopback HTTP stub ---------------------------------------------

/** Start a one-answer loopback server; the caller closes it. */
function loopbackServer(
  handler: (request: IncomingMessage, response: ServerResponse) => void,
): Promise<{ baseUrl: string; close: () => Promise<void> }> {
  return new Promise((resolve, reject) => {
    const server = createServer((req, res) => {
      req.resume();
      req.on('end', () => handler(req, res));
    });
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      if (address === null || typeof address === 'string') {
        reject(new Error('the loopback stub did not bind a port'));
        return;
      }
      resolve({
        baseUrl: `http://127.0.0.1:${String(address.port)}`,
        close: () =>
          new Promise<void>((done, failed) => {
            server.close((error) => (error === undefined || error === null ? done() : failed(error)));
          }),
      });
    });
  });
}

let realServer: { baseUrl: string; close: () => Promise<void> } | undefined;
after(async () => {
  await realServer?.close();
});

test('the connection test works against a real loopback endpoint', async () => {
  realServer = await loopbackServer((_req, res) => {
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ model: 'local-model', choices: [{ message: { content: 'pong' } }] }));
  });
  const result = await testAnalysisEndpoint({
    baseUrl: realServer.baseUrl,
    model: 'local-model',
    apiKey: 'sk-loopback',
    requireLocalhost: true,
  });
  assert.equal(result.ok, true);
  assert.equal(result.model, 'local-model');
  assert.equal(result.status, 200);
});

// --- consent gates ----------------------------------------------------------

/** A capture block for the consent gate. */
const CAPTURE_ON = { enabled: true };

test('a complete endpoint stands in for the provider/model pair on the pixel gate', () => {
  const decision = decideAnalysis({
    analysis: {
      enabled: true,
      consent: 'cloud',
      provider: '',
      model: '',
      endpoint: { baseUrl: 'https://api.deepseek.com', model: 'deepseek-flash', label: 'DeepSeek' },
    },
    capture: CAPTURE_ON,
    paused: false,
  });
  assert.equal(decision.allowed, true);
  assert.deepEqual(decision.allowed === true ? decision.endpoint : undefined, {
    baseUrl: 'https://api.deepseek.com',
    model: 'deepseek-flash',
    label: 'DeepSeek',
  });
  assert.equal(decision.allowed === true ? decision.provider : '', DIRECT_ANALYSIS_PROVIDER);
  assert.equal(decision.allowed === true ? decision.model : '', 'deepseek-flash');
});

test('consent none still blocks an endpoint, and a local consent refuses a remote endpoint', () => {
  assert.deepEqual(
    decideAnalysis({
      analysis: {
        enabled: true,
        provider: '',
        model: '',
        consent: 'none',
        endpoint: { baseUrl: 'https://api.deepseek.com', model: 'm' },
      },
      capture: CAPTURE_ON,
      paused: false,
    }),
    { allowed: false, reason: 'consent:none' },
  );

  assert.deepEqual(
    decideAnalysis({
      analysis: {
        enabled: true,
        provider: '',
        model: '',
        consent: 'local',
        endpoint: { baseUrl: 'https://api.deepseek.com', model: 'm' },
      },
      capture: CAPTURE_ON,
      paused: false,
    }),
    { allowed: false, reason: 'consent:endpoint-not-local' },
  );

  const local = decideAnalysis({
    analysis: {
      enabled: true,
      provider: '',
      model: '',
      consent: 'local',
      endpoint: { baseUrl: 'http://127.0.0.1:11434/v1', model: 'qwen3:8b' },
    },
    capture: CAPTURE_ON,
    paused: false,
  });
  assert.equal(local.allowed, true);
});

test('without an endpoint the legacy provider/model checks are unchanged', () => {
  assert.deepEqual(
    decideAnalysis({
      analysis: { enabled: true, consent: 'cloud', provider: '', model: '' },
      capture: CAPTURE_ON,
      paused: false,
    }),
    { allowed: false, reason: 'provider-unset' },
  );
  assert.deepEqual(
    decideAnalysis({
      analysis: { enabled: true, consent: 'cloud', provider: 'openai', model: '' },
      capture: CAPTURE_ON,
      paused: false,
    }),
    { allowed: false, reason: 'model-unset' },
  );
});

test('the automation gate also treats a complete endpoint as the configured pair', () => {
  const cloud = decideTextAnalysis({
    enabled: true,
    consent: 'cloud',
    provider: '',
    model: '',
    endpoint: { baseUrl: 'https://api.deepseek.com', model: 'deepseek-flash' },
  });
  assert.equal(cloud.allowed, true);
  assert.equal(cloud.allowed === true ? cloud.model : '', 'deepseek-flash');

  assert.deepEqual(
    decideTextAnalysis({
      enabled: true,
      consent: 'none',
      provider: '',
      model: '',
      endpoint: { baseUrl: 'https://api.deepseek.com', model: 'deepseek-flash' },
    }),
    { allowed: false, reason: 'consent:none' },
  );

  assert.deepEqual(
    decideTextAnalysis({
      enabled: true,
      consent: 'local',
      provider: '',
      model: '',
      endpoint: { baseUrl: 'https://api.deepseek.com', model: 'deepseek-flash' },
    }),
    { allowed: false, reason: 'consent:endpoint-not-local' },
  );

  assert.deepEqual(decideTextAnalysis({ enabled: true, consent: 'cloud', provider: '', model: '' }), {
    allowed: false,
    reason: 'provider-unset',
  });
});

// --- status and settings projection ----------------------------------------

test('the analysis status names the direct endpoint instead of a fabricated provider', async () => {
  const runtime = makeRuntime('/nonexistent/dayflow/chunks.sqlite', {
    journalPath: missingJournalPath(),
    capture: { enabled: false, intervalSeconds: 45, idleSeconds: 120, maxFramesPerDay: 1200, keepFramesDays: 0, pauseApps: [], displays: 'main' },
    analysis: analysisConfig({
      consent: 'cloud',
      endpoint: { baseUrl: 'https://api.deepseek.com', model: 'deepseek-flash', label: 'DeepSeek' },
    }),
  });
  const status = await buildAnalysisStatus({ journalPath: runtime.config.journalPath, config: runtime.config, paused: false });
  assert.deepEqual(status.model, {
    provider: 'api.deepseek.com',
    model: 'deepseek-flash',
    label: 'DeepSeek',
    source: 'direct',
  });

  const unlabelled = await buildAnalysisStatus({
    journalPath: runtime.config.journalPath,
    config: {
      ...runtime.config,
      analysis: analysisConfig({ consent: 'cloud', endpoint: { baseUrl: 'http://127.0.0.1:11434/v1', model: 'qwen3:8b' } }),
    },
    paused: false,
  });
  assert.deepEqual(unlabelled.model, {
    provider: '127.0.0.1',
    model: 'qwen3:8b',
    source: 'direct',
  });

  // A configured endpoint the composition could not use keeps its name in the
  // summary but reports the host source and why, so it never disappears.
  const fallback = await buildAnalysisStatus({
    journalPath: runtime.config.journalPath,
    config: runtime.config,
    paused: false,
    endpointFallback: 'no-credentials',
  });
  assert.deepEqual(fallback.model, {
    provider: 'api.deepseek.com',
    model: 'deepseek-flash',
    label: 'DeepSeek',
    source: 'host',
    endpointFallback: 'no-credentials',
  });
});

test('a hand-built local profile with a remote endpoint reports the endpoint block', async () => {
  const runtime = makeRuntime('/nonexistent/dayflow/chunks.sqlite', {
    journalPath: missingJournalPath(),
    capture: { enabled: true, intervalSeconds: 45, idleSeconds: 120, maxFramesPerDay: 1200, keepFramesDays: 0, pauseApps: [], displays: 'main' },
    analysis: analysisConfig({
      consent: 'local',
      endpoint: { baseUrl: 'https://api.deepseek.com', model: 'deepseek-flash' },
    }),
  });
  const status = await buildAnalysisStatus({ journalPath: runtime.config.journalPath, config: runtime.config, paused: false });
  assert.equal(status.reason, 'consent:endpoint-not-local');
});

test('a shipped settings write preserves the endpoint block it does not own', () => {
  const current = {
    analysis: {
      enabled: true,
      consent: 'cloud',
      provider: 'deepseek',
      model: 'deepseek-chat',
      endpoint: { baseUrl: 'https://api.deepseek.com', model: 'deepseek-flash', label: 'DeepSeek' },
    },
  };
  const merged = mergePanelSettingsPatch(current, { analysis: { windowMinutes: 20 } });
  assert.deepEqual((merged.analysis as Record<string, unknown>).endpoint, {
    baseUrl: 'https://api.deepseek.com',
    model: 'deepseek-flash',
    label: 'DeepSeek',
  });
  assert.equal((merged.analysis as Record<string, unknown>).windowMinutes, 20);
  assert.deepEqual(current.analysis, {
    enabled: true,
    consent: 'cloud',
    provider: 'deepseek',
    model: 'deepseek-chat',
    endpoint: { baseUrl: 'https://api.deepseek.com', model: 'deepseek-flash', label: 'DeepSeek' },
  }, 'the merge never mutates the current raw config');
});

test('the settings snapshot carries the endpoint summary only when configured', () => {
  const withoutEndpoint = makeRuntime('/nonexistent/dayflow/chunks.sqlite');
  assert.equal('endpoint' in buildPanelSettings(withoutEndpoint).analysis, false);

  const withEndpoint = makeRuntime('/nonexistent/dayflow/chunks.sqlite', {
    analysis: analysisConfig({
      consent: 'cloud',
      endpoint: { baseUrl: 'https://api.deepseek.com', model: 'deepseek-flash', label: 'DeepSeek' },
    }),
  });
  assert.deepEqual(buildPanelSettings(withEndpoint).analysis.endpoint, {
    baseUrl: 'https://api.deepseek.com',
    model: 'deepseek-flash',
    label: 'DeepSeek',
  });
});

// --- analyser selection -----------------------------------------------------

/** A fake host llm service that records streams and answers one chunk pair. */
function fakeHostLlm(): {
  llm: { stream(options: { provider: string; model: string }): AsyncIterable<{ type: string; text?: string; usage?: { inputTokens?: number; outputTokens?: number } }> };
  calls: { provider: string; model: string }[];
} {
  const calls: { provider: string; model: string }[] = [];
  return {
    calls,
    llm: {
      async *stream(options: { provider: string; model: string }) {
        calls.push({ provider: options.provider, model: options.model });
        yield { type: 'text-delta', text: '{"title":"Host"}' };
        yield { type: 'usage', usage: { inputTokens: 2, outputTokens: 1 } };
      },
    },
  };
}

/** One analysis request the selection's analyser receives. */
const REQUEST = {
  provider: 'unused',
  model: 'unused',
  system: 'system',
  user: 'user',
  signal: new AbortController().signal,
};

test('an endpoint plus the credential service selects the direct analyser', async () => {
  const { fetch, calls } = stubFetch(() => completionBody());
  const host = fakeHostLlm();
  const selection = selectAnalysisAnalyser({
    analysis: { consent: 'cloud', endpoint: { baseUrl: 'https://api.deepseek.com', model: 'deepseek-flash' } },
    llm: host.llm,
    credentials: fakeCredentials('sk-direct'),
    fetch,
  });
  assert.equal(selection.source, 'direct');
  assert.equal(selection.endpoint?.model, 'deepseek-flash');
  const result = await selection.analyser(REQUEST);
  assert.equal(result.text, 'ok');
  assert.equal(calls.length, 1, 'the direct adapter made the one call');
  assert.equal((calls[0]!.init.headers as Record<string, string>).authorization, 'Bearer sk-direct');
  assert.equal(host.calls.length, 0, 'the host provider was never called');
});

test('no endpoint, or an unusable one, keeps the host analyser', async () => {
  const flat = fakeHostLlm();
  const noEndpoint = selectAnalysisAnalyser({ analysis: { consent: 'cloud' }, llm: flat.llm });
  assert.equal(noEndpoint.source, 'host');
  assert.equal(noEndpoint.fallbackReason, undefined);
  await noEndpoint.analyser(REQUEST);
  assert.equal(flat.calls.length, 1);

  const noCredentialsHost = fakeHostLlm();
  const noCredentials = selectAnalysisAnalyser({
    analysis: { consent: 'cloud', endpoint: { baseUrl: 'https://api.deepseek.com', model: 'm' } },
    llm: noCredentialsHost.llm,
  });
  assert.equal(noCredentials.source, 'host');
  assert.equal(noCredentials.fallbackReason, 'no-credentials');
  await noCredentials.analyser(REQUEST);
  assert.equal(noCredentialsHost.calls.length, 1);

  const notLocalHost = fakeHostLlm();
  const notLocal = selectAnalysisAnalyser({
    analysis: { consent: 'local', endpoint: { baseUrl: 'https://api.deepseek.com', model: 'm' } },
    llm: notLocalHost.llm,
    credentials: fakeCredentials('sk'),
  });
  assert.equal(notLocal.source, 'host');
  assert.equal(notLocal.fallbackReason, 'local-consent-requires-localhost');
});

// --- the panel route -------------------------------------------------------

/** One registered Fetch route, as the fake connection records it. */
interface RegisteredRoute {
  path: string;
  methods: readonly string[];
  requestBody: string;
  fetch: (request: Request) => Promise<Response>;
}

/** A cordis-shaped host whose only connection member is the Fetch registry. */
function fakeHost(
  runtime: ReturnType<typeof makeRuntime>,
  options: PanelRouteOptions = {},
): Map<string, RegisteredRoute> {
  const routes = new Map<string, RegisteredRoute>();
  const ctx = {
    effect: (effect: () => (() => void) | void) => effect(),
    inject: (_deps: readonly string[], callback: (connected: unknown) => void) => {
      callback({
        connection: {
          fetch: {
            register: (route: RegisteredRoute) => {
              routes.set(route.path, route);
              return async () => {};
            },
          },
        },
      });
    },
  };
  registerPanelRoutes(ctx as never, runtime, options);
  return routes;
}

/** A fake endpoint bridge that records what the route hands it. */
function fakeBridge(overrides: Partial<PanelAnalysisEndpointBridge> = {}): PanelAnalysisEndpointBridge & {
  testCalls: { baseUrl: string; model: string; apiKey?: string }[];
  saveCalls: Record<string, unknown>[];
  reads: number;
} {
  const state = {
    testCalls: [] as { baseUrl: string; model: string; apiKey?: string }[],
    saveCalls: [] as Record<string, unknown>[],
    reads: 0,
  };
  const defaultView: PanelAnalysisEndpointView = {
    endpoint: { baseUrl: 'https://api.deepseek.com', model: 'deepseek-flash', label: 'DeepSeek' },
    credential: { configured: true, writable: true, masked: 'sk-…abcd', source: 'file' },
  };
  const bridge: PanelAnalysisEndpointBridge & { reads: number } = {
    read: async () => {
      state.reads += 1;
      return defaultView;
    },
    writable: () => true,
    test: async (input) => {
      state.testCalls.push({ ...input });
      return { ok: true, status: 200, model: input.model };
    },
    save: async (input) => {
      state.saveCalls.push({ ...input });
    },
    ...overrides,
  } as PanelAnalysisEndpointBridge & { reads: number };
  // Live counters, not copies: the route calls the returned object.
  Object.defineProperty(bridge, 'reads', { get: () => state.reads, enumerable: false });
  Object.defineProperty(bridge, 'testCalls', { get: () => state.testCalls, enumerable: false });
  Object.defineProperty(bridge, 'saveCalls', { get: () => state.saveCalls, enumerable: false });
  return bridge as PanelAnalysisEndpointBridge & {
    testCalls: { baseUrl: string; model: string; apiKey?: string }[];
    saveCalls: Record<string, unknown>[];
    reads: number;
  };
}

/** GET the endpoint route. */
async function getEndpoint(routes: Map<string, RegisteredRoute>): Promise<Response> {
  const route = routes.get(PANEL_ANALYSIS_ENDPOINT_PATH);
  assert.ok(route, 'the endpoint route is registered');
  return route.fetch(new Request(`http://127.0.0.1${PANEL_ANALYSIS_ENDPOINT_PATH}`));
}

/** POST one body to the endpoint route. */
async function postEndpoint(routes: Map<string, RegisteredRoute>, body: unknown): Promise<Response> {
  const route = routes.get(PANEL_ANALYSIS_ENDPOINT_PATH);
  assert.ok(route, 'the endpoint route is registered');
  return route.fetch(
    new Request(`http://127.0.0.1${PANEL_ANALYSIS_ENDPOINT_PATH}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: typeof body === 'string' ? body : JSON.stringify(body),
    }),
  );
}

/** A runtime with one complete endpoint and a cloud consent. */
function endpointRuntime(overrides: Partial<ResolvedAnalysisConfig> = {}): ReturnType<typeof makeRuntime> {
  return makeRuntime('/nonexistent/dayflow/chunks.sqlite', {
    analysis: analysisConfig({
      consent: 'cloud',
      endpoint: { baseUrl: 'https://api.deepseek.com', model: 'deepseek-flash', label: 'DeepSeek' },
      ...overrides,
    }),
  });
}

test('the endpoint route owns one GET and one POST method', () => {
  const routes = fakeHost(endpointRuntime());
  const route = routes.get(PANEL_ANALYSIS_ENDPOINT_PATH);
  assert.ok(route);
  assert.deepEqual([...route.methods], ['GET', 'POST']);
  assert.equal(route.requestBody, 'buffered');
});

test('the endpoint GET answers from the resolved config without a bridge', async () => {
  const response = await getEndpoint(fakeHost(endpointRuntime()));
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('content-type'), 'application/json; charset=utf-8');
  assert.equal(response.headers.get('cache-control'), 'no-store');
  assert.deepEqual((await response.json()) as PanelAnalysisEndpointView, {
    endpoint: { baseUrl: 'https://api.deepseek.com', model: 'deepseek-flash', label: 'DeepSeek' },
    credential: { configured: false, writable: false },
  });

  const bare = await getEndpoint(fakeHost(makeRuntime('/nonexistent/dayflow/chunks.sqlite')));
  assert.deepEqual(await bare.json(), {
    endpoint: null,
    credential: { configured: false, writable: false },
  });
});

test('the endpoint GET serves the injected bridge and never a key', async () => {
  const bridge = fakeBridge();
  const response = await getEndpoint(fakeHost(endpointRuntime(), { analysisEndpoint: bridge }));
  assert.equal(response.status, 200);
  const text = await response.text();
  assert.doesNotMatch(text, /sk-direct/);
  const body = JSON.parse(text) as PanelAnalysisEndpointView;
  assert.deepEqual(body.credential.masked, 'sk-…abcd');
  assert.equal('value' in body.credential, false);
  assert.equal(bridge.reads, 1);
});

test('the endpoint POST answers 503 when the composition cannot save', async () => {
  const noBridge = await postEndpoint(fakeHost(endpointRuntime()), { baseUrl: 'https://api.deepseek.com', model: 'm' });
  assert.equal(noBridge.status, 503);
  const error = (await noBridge.json()) as { error: string };
  assert.match(error.error, /cannot store the analysis endpoint/);

  const readOnly = fakeBridge({ writable: () => false });
  const notWritable = await postEndpoint(fakeHost(endpointRuntime(), { analysisEndpoint: readOnly }), {
    baseUrl: 'https://api.deepseek.com',
    model: 'm',
  });
  assert.equal(notWritable.status, 503);
  assert.equal(readOnly.saveCalls.length, 0);
});

test('the endpoint POST rejects an ambiguous, unknown, or empty body', async () => {
  const bridge = fakeBridge();
  const routes = fakeHost(endpointRuntime(), { analysisEndpoint: bridge });

  const malformed = await postEndpoint(routes, 'not json');
  assert.equal(malformed.status, 400);

  const onlyBaseUrl = await postEndpoint(routes, { baseUrl: 'https://api.deepseek.com' });
  assert.equal(onlyBaseUrl.status, 400);
  assert.match(((await onlyBaseUrl.json()) as { error: string }).error, /together/);

  const unknown = await postEndpoint(routes, { baseUrl: 'https://api.deepseek.com', model: 'm', key: 'x' });
  assert.equal(unknown.status, 400);
  assert.match(((await unknown.json()) as { error: string }).error, /Unknown analysis endpoint field/);

  const nothing = await postEndpoint(routes, {});
  assert.equal(nothing.status, 400);
  assert.match(((await nothing.json()) as { error: string }).error, /changes nothing/);

  assert.equal(bridge.saveCalls.length, 0, 'no rejected body wrote anything');
});

test('the endpoint POST tests the key before saving it, and a failed test writes nothing', async () => {
  const bridge = fakeBridge();
  const routes = fakeHost(endpointRuntime(), { analysisEndpoint: bridge });

  const failedBridge = fakeBridge({
    test: async () => ({ ok: false, status: 401, error: 'HTTP 401 invalid key' }),
  });
  const failedRoutes = fakeHost(endpointRuntime(), { analysisEndpoint: failedBridge });
  const failed = await postEndpoint(failedRoutes, {
    baseUrl: 'https://api.deepseek.com',
    model: 'deepseek-flash',
    label: 'DeepSeek',
    apiKey: 'sk-test-key',
  });
  assert.equal(failed.status, 400);
  const error = (await failed.json()) as { error: string };
  assert.match(error.error, /Connection test failed: HTTP 401/);
  assert.doesNotMatch(error.error, /sk-test-key/);
  assert.equal(failedBridge.saveCalls.length, 0, 'a failed test never saves');

  const response = await postEndpoint(routes, {
    baseUrl: 'https://api.deepseek.com',
    model: 'deepseek-flash',
    label: 'DeepSeek',
    apiKey: 'sk-test-key',
  });
  assert.equal(response.status, 200);
  assert.deepEqual(bridge.testCalls, [
    { baseUrl: 'https://api.deepseek.com', model: 'deepseek-flash', apiKey: 'sk-test-key' },
  ]);
  assert.equal(bridge.saveCalls.length, 1);
  assert.deepEqual(bridge.saveCalls[0], {
    endpoint: { baseUrl: 'https://api.deepseek.com', model: 'deepseek-flash', label: 'DeepSeek' },
    apiKey: 'sk-test-key',
  });
  const body = (await response.json()) as PanelAnalysisEndpointSaveResponse;
  assert.equal(body.saved, true);
  assert.deepEqual(body.endpoint, { baseUrl: 'https://api.deepseek.com', model: 'deepseek-flash', label: 'DeepSeek' });
  assert.deepEqual(body.credential, { configured: true, writable: true, masked: 'sk-…abcd', source: 'file' });
});

test('a save without a new key probes with the stored key resolved server-side', async () => {
  const bridge = fakeBridge();
  const response = await postEndpoint(fakeHost(endpointRuntime(), { analysisEndpoint: bridge }), {
    baseUrl: 'http://127.0.0.1:11434/v1',
    model: 'qwen3:8b',
    label: 'Local Qwen',
  });
  assert.equal(response.status, 200);
  assert.deepEqual(bridge.testCalls, [{ baseUrl: 'http://127.0.0.1:11434/v1', model: 'qwen3:8b' }]);
  assert.deepEqual(bridge.saveCalls[0], {
    endpoint: { baseUrl: 'http://127.0.0.1:11434/v1', model: 'qwen3:8b', label: 'Local Qwen' },
  });
});

test('a save with no key at all is refused before any probe or write', async () => {
  const bridge = fakeBridge({
    read: async () => ({
      endpoint: null,
      credential: { configured: false, writable: true },
    }),
  });
  const response = await postEndpoint(fakeHost(endpointRuntime(), { analysisEndpoint: bridge }), {
    baseUrl: 'https://api.deepseek.com',
    model: 'deepseek-flash',
  });
  assert.equal(response.status, 400);
  assert.match(((await response.json()) as { error: string }).error, /needs an API key/);
  assert.equal(bridge.testCalls.length, 0, 'no probe without an effective key');
  assert.equal(bridge.saveCalls.length, 0);
});

test('there is no skip-the-test flag: an unknown "test" field is rejected', async () => {
  const bridge = fakeBridge();
  const response = await postEndpoint(fakeHost(endpointRuntime(), { analysisEndpoint: bridge }), {
    baseUrl: 'https://api.deepseek.com',
    model: 'deepseek-flash',
    apiKey: 'sk-test',
    test: false,
  });
  assert.equal(response.status, 400);
  assert.match(((await response.json()) as { error: string }).error, /Unknown analysis endpoint field/);
  assert.equal(bridge.saveCalls.length, 0);
});

test('both endpoint fields blank clears the block, and clearKey removes the stored key', async () => {
  const bridge = fakeBridge();
  const routes = fakeHost(endpointRuntime(), { analysisEndpoint: bridge });

  const cleared = await postEndpoint(routes, { baseUrl: '', model: '' });
  assert.equal(cleared.status, 200);
  assert.deepEqual(bridge.saveCalls[0], { endpoint: null });
  const body = (await cleared.json()) as PanelAnalysisEndpointSaveResponse;
  assert.equal(body.endpoint, null);

  const keyCleared = await postEndpoint(routes, { clearKey: true });
  assert.equal(keyCleared.status, 200);
  assert.deepEqual(bridge.saveCalls[1], { clearKey: true });

  const both = await postEndpoint(routes, { clearKey: true, apiKey: 'sk-new' });
  assert.equal(both.status, 400);
  assert.match(((await both.json()) as { error: string }).error, /not both/);
});

test('changing the endpoint target drops a stale preset label, and keeps the label otherwise', async () => {
  const bridge = fakeBridge();
  const routes = fakeHost(endpointRuntime(), { analysisEndpoint: bridge });

  // A new target without a label: the old preset name ("DeepSeek") must not
  // describe a different URL.
  const newTarget = await postEndpoint(routes, {
    baseUrl: 'https://openrouter.ai/api/v1',
    model: 'deepseek/deepseek-chat',
    apiKey: 'sk-router',
  });
  assert.equal(newTarget.status, 200);
  assert.deepEqual(bridge.saveCalls[0], {
    endpoint: { baseUrl: 'https://openrouter.ai/api/v1', model: 'deepseek/deepseek-chat' },
    apiKey: 'sk-router',
  });

  // The same target keeps the label it already has.
  const sameTarget = await postEndpoint(routes, { baseUrl: 'https://api.deepseek.com', model: 'deepseek-flash' });
  assert.equal(sameTarget.status, 200);
  assert.deepEqual(bridge.saveCalls[1], {
    endpoint: { baseUrl: 'https://api.deepseek.com', model: 'deepseek-flash', label: 'DeepSeek' },
  });
});

test('a label-only save renames the saved endpoint', async () => {
  const bridge = fakeBridge();
  const response = await postEndpoint(fakeHost(endpointRuntime(), { analysisEndpoint: bridge }), {
    label: 'DeepSeek 官方',
  });
  assert.equal(response.status, 200);
  assert.deepEqual(bridge.saveCalls[0], {
    endpoint: { baseUrl: 'https://api.deepseek.com', model: 'deepseek-flash', label: 'DeepSeek 官方' },
  });

  const noEndpoint = fakeHost(makeRuntime('/nonexistent/dayflow/chunks.sqlite'), {
    analysisEndpoint: fakeBridge(),
  });
  const rejected = await postEndpoint(noEndpoint, { label: 'x' });
  assert.equal(rejected.status, 400);
});

test('a local consent refuses a remote endpoint save before any test or write', async () => {
  const bridge = fakeBridge();
  const runtime = makeRuntime('/nonexistent/dayflow/chunks.sqlite', {
    analysis: analysisConfig({ consent: 'local', provider: 'ollama', localProviders: ['ollama'] }),
  });
  const routes = fakeHost(runtime, { analysisEndpoint: bridge });

  const remote = await postEndpoint(routes, {
    baseUrl: 'https://api.deepseek.com',
    model: 'deepseek-flash',
    apiKey: 'sk-test',
  });
  assert.equal(remote.status, 400);
  assert.match(((await remote.json()) as { error: string }).error, /consent is "local"/);
  assert.equal(bridge.testCalls.length, 0);
  assert.equal(bridge.saveCalls.length, 0);

  const local = await postEndpoint(routes, {
    baseUrl: 'http://127.0.0.1:11434/v1',
    model: 'qwen3:8b',
    apiKey: 'sk-local',
  });
  assert.equal(local.status, 200);
  assert.equal(bridge.saveCalls.length, 1);
});

test('a read-only credential provider is refused before the probe', async () => {
  const bridge = fakeBridge({
    read: async () => ({
      endpoint: { baseUrl: 'https://api.deepseek.com', model: 'deepseek-flash' },
      credential: { configured: true, writable: false },
    }),
  });
  const routes = fakeHost(endpointRuntime(), { analysisEndpoint: bridge });
  const keySave = await postEndpoint(routes, { apiKey: 'sk-new' });
  assert.equal(keySave.status, 503);
  assert.match(((await keySave.json()) as { error: string }).error, /cannot store the analysis endpoint/);
  const keyClear = await postEndpoint(routes, { clearKey: true });
  assert.equal(keyClear.status, 503);
  assert.equal(bridge.testCalls.length, 0);
  assert.equal(bridge.saveCalls.length, 0);
});

test('the endpoint POST refuses an unnamed key and a bad URL before saving', async () => {
  const bridge = fakeBridge();
  const routes = fakeHost(makeRuntime('/nonexistent/dayflow/chunks.sqlite'), { analysisEndpoint: bridge });

  const keyOnly = await postEndpoint(routes, { apiKey: 'sk-orphan' });
  assert.equal(keyOnly.status, 400);
  assert.match(((await keyOnly.json()) as { error: string }).error, /before its API key/);

  const badUrl = await postEndpoint(routes, {
    baseUrl: 'file:///etc/passwd',
    model: 'm',
    apiKey: 'sk-test',
  });
  assert.equal(badUrl.status, 400);
  assert.equal(bridge.saveCalls.length, 0);
});

