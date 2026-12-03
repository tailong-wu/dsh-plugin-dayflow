/**
 * The direct analysis call: one OpenAI-compatible `POST /chat/completions`.
 *
 * This is the second way an analysis request can reach a model. The host
 * adapter in `analyse/host.ts` sends it to a provider route the DSH profile
 * registered; this adapter sends it straight to a user-supplied endpoint — the
 * provider or reseller the owner picked in the panel, with its own base URL,
 * model id, and API key — so cloud analysis no longer requires a matching DSH
 * provider entry. The wire shape is the widely implemented OpenAI Chat
 * Completions shape (DeepSeek, 智谱 GLM, Kimi, OpenRouter, Ollama behind a
 * gateway, …):
 *
 * - `POST {baseUrl}/chat/completions` with a bearer key, a system message, and
 *   one user message — the same prompts the host path sends;
 * - the answer is `choices[0].message.content`, either a plain string or an
 *   array of `{ type: 'text', text }` parts (some gateways answer the latter);
 * - `usage.prompt_tokens` / `usage.completion_tokens` feed the day's token
 *   ledger exactly as the host adapter's usage chunk does;
 * - a non-2xx answer, an unparseable body, a body with no choices, an empty
 *   key, a timeout, or an abort rejects the call. The retry/timeout policy
 *   stays in `analyse/llm.ts`; this adapter only classifies the failure as
 *   `timeout` or `failed` so the wrapper reports the right code.
 *
 * The API key is read per call through `resolveApiKey` — a changed stored key
 * applies to the next call without a restart — and it never appears in a
 * thrown message: the response body and the error text are redacted before
 * they are embedded in one.
 * @module dsh-plugin-dayflow/analyse/direct
 */

import { AnalysisLlmError } from './llm.js';
import type { AnalysisLlmRequest, AnalysisLlmResult, AnalysisLlmStream } from './llm.js';

/** How long one direct attempt may take when the caller names no timeout. */
export const DIRECT_ENDPOINT_TIMEOUT_MS = 60_000;

/** How much of an error body is kept when it is quoted in a failure message. */
const MAX_ERROR_BODY_CHARS = 400;

/** The longest failure message this adapter builds, after redaction. */
const MAX_ERROR_MESSAGE_CHARS = 600;

/** Tuning for {@link createDirectAnalyser}; the production defaults are sensible. */
export interface DirectAnalyserOptions {
  /**
   * Resolve the endpoint's API key, once per call.
   *
   * The composition reads the host credential seam here, so a rotated key is
   * picked up by the next call; a test passes a plain function. `undefined` or
   * a blank string means no key is configured and the call fails as unusable.
   */
  resolveApiKey: () => Promise<string | undefined> | string | undefined;
  /** The endpoint base URL, already validated and without a trailing slash. */
  baseUrl: string;
  /** The model id the endpoint serves. */
  model: string;
  /** Optional human label, kept only for diagnostics; never sent on the wire. */
  label?: string;
  /** Injectable `fetch`, so tests run against a stub; defaults to the global. */
  fetch?: typeof globalThis.fetch;
  /**
   * Abort one attempt after this many milliseconds; defaults to
   * {@link DIRECT_ENDPOINT_TIMEOUT_MS}. The wrapper in `analyse/llm.ts` applies
   * its own per-attempt timeout as well; whichever fires first wins.
   */
  timeoutMs?: number;
  /** Output token ceiling for one call; omitted leaves the endpoint's default. */
  maxTokens?: number;
}

/** One response body's fields this adapter reads. */
interface ChatCompletionBody {
  model?: unknown;
  choices?: unknown;
  usage?: unknown;
}

/** One choice's message fields this adapter reads. */
interface ChatCompletionMessage {
  content?: unknown;
}

/** One content part of a structured message. */
interface ChatContentPart {
  type?: unknown;
  text?: unknown;
}

/** Collapse whitespace and cut a quoted detail to its bound. */
function condense(text: string, limit: number): string {
  const collapsed = text.replace(/\s+/g, ' ').trim();
  return collapsed.length > limit ? `${collapsed.slice(0, limit)}…` : collapsed;
}

/**
 * Remove the API key from a message that may quote an endpoint response.
 *
 * A gateway that echoes the `Authorization` header, or a fetch error that
 * quotes the request, would otherwise put the key into a job's `error` column
 * and the panel. Redaction happens before truncation so a cut cannot leave a
 * short key fragment behind.
 */
function redact(text: string, apiKey: string): string {
  if (apiKey === '') return text;
  return text.split(apiKey).join('[redacted]');
}

/** Build one bounded, redacted failure message. */
function failureMessage(summary: string, detail: string, apiKey: string): string {
  const quoted = condense(redact(detail, apiKey), MAX_ERROR_BODY_CHARS);
  const message = condense(quoted === '' ? summary : `${summary} ${quoted}`, MAX_ERROR_MESSAGE_CHARS);
  return message;
}

/** The URL one call posts to, tolerating a base URL that already names the path. */
export function directChatCompletionsUrl(baseUrl: string): string {
  const base = baseUrl.trim().replace(/\/+$/, '');
  if (/\/chat\/completions$/i.test(base)) return base;
  return `${base}/chat/completions`;
}

/**
 * Read one completed choice's text.
 *
 * A plain string is the common shape; an array of parts is accepted and its
 * `type: 'text'` parts are concatenated in order, because several
 * OpenAI-compatible gateways answer the structured form.
 * @param content - the untrusted `choices[0].message.content` value.
 * @returns the answer text, or `undefined` when no text part exists.
 */
function readContent(content: unknown): string | undefined {
  if (typeof content === 'string') return content;
  if (!Array.isArray(content)) return undefined;
  let text = '';
  let found = false;
  for (const part of content) {
    if (part === null || typeof part !== 'object') continue;
    const candidate = part as ChatContentPart;
    if (candidate.type !== 'text' || typeof candidate.text !== 'string') continue;
    text += candidate.text;
    found = true;
  }
  return found ? text : undefined;
}

/** A finite, non-negative token count, or 0 when the endpoint reported none. */
function tokenCount(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? Math.floor(value) : 0;
}

/** Read one usage object, keeping absent counts at zero. */
function readUsage(value: unknown): { inputTokens: number; outputTokens: number } {
  if (value === null || typeof value !== 'object') return { inputTokens: 0, outputTokens: 0 };
  const usage = value as { prompt_tokens?: unknown; completion_tokens?: unknown };
  return { inputTokens: tokenCount(usage.prompt_tokens), outputTokens: tokenCount(usage.completion_tokens) };
}

/** One finished HTTP response, narrowed to the fields the parser reads. */
interface HttpAnswer {
  ok: boolean;
  status: number;
  text: string;
}

/** Parse the successful (or explainable) HTTP answer into an analysis result. */
function parseAnswer(answer: HttpAnswer, configuredModel: string, apiKey: string): AnalysisLlmResult {
  if (!answer.ok) {
    throw new AnalysisLlmError(
      failureMessage(`The analysis endpoint answered HTTP ${String(answer.status)}.`, answer.text, apiKey),
      'failed',
    );
  }

  let parsed: ChatCompletionBody;
  try {
    parsed = JSON.parse(answer.text) as ChatCompletionBody;
  } catch {
    throw new AnalysisLlmError(
      failureMessage('The analysis endpoint returned a non-JSON response.', answer.text, apiKey),
      'failed',
    );
  }
  if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new AnalysisLlmError(
      failureMessage('The analysis endpoint returned a non-object JSON response.', answer.text, apiKey),
      'failed',
    );
  }

  const choices = parsed.choices;
  if (!Array.isArray(choices) || choices.length === 0) {
    throw new AnalysisLlmError(
      failureMessage(
        'The analysis endpoint answered without a chat completion (no choices).',
        answer.text,
        apiKey,
      ),
      'failed',
    );
  }
  const choice = choices[0] as { message?: unknown } | null;
  const message =
    choice !== null && typeof choice === 'object' ? (choice.message as ChatCompletionMessage | undefined) : undefined;
  const text = message === undefined ? undefined : readContent(message.content);
  if (text === undefined || text.trim() === '') {
    throw new AnalysisLlmError(
      failureMessage('The analysis endpoint returned no text.', answer.text, apiKey),
      'failed',
    );
  }

  const usage = readUsage(parsed.usage);
  const reportedModel = typeof parsed.model === 'string' && parsed.model.trim() !== '' ? parsed.model.trim() : '';
  return {
    text,
    model: reportedModel === '' ? configuredModel : reportedModel,
    inputTokens: usage.inputTokens,
    outputTokens: usage.outputTokens,
  };
}

/**
 * Build the direct OpenAI-compatible adapter for the analysis model seam.
 *
 * One request makes one HTTP call; the returned function never retries itself.
 * The key is resolved first, so an unconfigured key fails before any network
 * I/O; the attempt is then bounded by `timeoutMs` and by the caller's abort
 * signal, and only after a complete 2xx response is parsed.
 *
 * @param options - base URL, model, key resolver, and the test seams.
 * @returns a stream function the analysis pipeline calls.
 */
export function createDirectAnalyser(options: DirectAnalyserOptions): AnalysisLlmStream {
  const baseUrl = options.baseUrl.trim().replace(/\/+$/, '');
  const model = options.model.trim();
  const label = options.label?.trim() ?? '';
  const fetchImpl = options.fetch ?? globalThis.fetch;
  const timeoutMs =
    options.timeoutMs === undefined || !Number.isFinite(options.timeoutMs) || options.timeoutMs <= 0
      ? DIRECT_ENDPOINT_TIMEOUT_MS
      : Math.floor(options.timeoutMs);
  const maxTokens =
    options.maxTokens === undefined || !Number.isFinite(options.maxTokens) || options.maxTokens <= 0
      ? undefined
      : Math.floor(options.maxTokens);
  const url = directChatCompletionsUrl(baseUrl);

  const stream: AnalysisLlmStream = async (request: AnalysisLlmRequest): Promise<AnalysisLlmResult> => {
    let apiKey = '';
    try {
      apiKey = ((await options.resolveApiKey()) ?? '').trim();
    } catch (error) {
      throw new AnalysisLlmError(
        failureMessage('The analysis endpoint key could not be read.', error instanceof Error ? error.message : String(error), ''),
        'failed',
      );
    }
    if (apiKey === '') {
      throw new AnalysisLlmError(
        'The analysis endpoint has no API key. Save one in the panel (or set DAYFLOW_ANALYSIS_API_KEY) and retry.',
        'failed',
      );
    }

    const body: Record<string, unknown> = {
      model,
      messages: [
        { role: 'system', content: request.system },
        { role: 'user', content: request.user },
      ],
      temperature: 0,
    };
    if (maxTokens !== undefined) body.max_tokens = maxTokens;

    const controller = new AbortController();
    let timedOut = false;
    const onExternalAbort = (): void => {
      controller.abort(request.signal.reason);
    };
    if (request.signal.aborted) {
      throw new AnalysisLlmError('The analysis call was cancelled before it started.', 'failed');
    }
    request.signal.addEventListener('abort', onExternalAbort, { once: true });
    const timer = setTimeout(() => {
      timedOut = true;
      controller.abort(new Error('direct analysis endpoint timeout'));
    }, timeoutMs);

    let answer: HttpAnswer;
    try {
      const response = await fetchImpl(url, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          accept: 'application/json',
          authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify(body),
        // A validated URL must not bounce the bearer key to another host.
        redirect: 'error',
        signal: controller.signal,
      });
      const text = await response.text().catch(() => '');
      answer = { ok: response.ok, status: response.status, text };
    } catch (error) {
      if (timedOut) {
        throw new AnalysisLlmError(
          `The analysis endpoint${label === '' ? '' : ` (${label})`} timed out after ${String(timeoutMs)} ms.`,
          'timeout',
        );
      }
      if (request.signal.aborted) {
        throw new AnalysisLlmError('The analysis call was cancelled.', 'failed');
      }
      const cause = error instanceof Error && error.cause instanceof Error ? `: ${error.cause.message}` : '';
      const detail = error instanceof Error ? `${error.message}${cause}` : String(error);
      throw new AnalysisLlmError(
        failureMessage(`The analysis endpoint request failed${label === '' ? '' : ` (${label})`}.`, detail, apiKey),
        'failed',
      );
    } finally {
      clearTimeout(timer);
      request.signal.removeEventListener('abort', onExternalAbort);
    }

    return parseAnswer(answer, model, apiKey);
  };

  return stream;
}
