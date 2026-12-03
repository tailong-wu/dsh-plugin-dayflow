/**
 * The direct analysis adapter: the OpenAI-compatible request it sends, the
 * answer shapes it accepts, and every failure it classifies for the retry
 * wrapper.
 *
 * No network is touched: a fake `fetch` is injected for the shape tests, and a
 * loopback `node:http` stub proves the adapter works against a real HTTP server
 * without sending anything off this machine.
 */
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { after, test } from 'node:test';

import { createDirectAnalyser, directChatCompletionsUrl } from '../src/analyse/direct.js';
import { AnalysisLlmError, callAnalysisModel } from '../src/analyse/llm.js';
import type { AnalysisLlmRequest } from '../src/analyse/llm.js';

/** One request the fake fetch received, in the order it was called. */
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
    const call: RecordedCall = { url, init: init ?? {}, body };
    calls.push(call);
    return handler(call);
  };
  return { fetch: fetch as unknown as typeof globalThis.fetch, calls };
}

/** A successful chat-completion body with one text choice. */
function completion(content: unknown, extra: Record<string, unknown> = {}): Response {
  return new Response(
    JSON.stringify({
      id: 'chatcmpl-test',
      model: 'served-model',
      choices: [{ index: 0, message: { role: 'assistant', content } }],
      usage: { prompt_tokens: 12, completion_tokens: 7 },
      ...extra,
    }),
    { status: 200, headers: { 'content-type': 'application/json' } },
  );
}

/** One analysis request as the pipeline builds it. */
function request(overrides: Partial<AnalysisLlmRequest> = {}): AnalysisLlmRequest {
  return {
    provider: 'direct-endpoint',
    model: 'unused-by-direct',
    system: 'You are a summarizer.',
    user: 'Summarize the window.',
    signal: new AbortController().signal,
    ...overrides,
  };
}

/** The analyser under test with sensible defaults; every seam is overridable. */
function analyser(
  fetch: typeof globalThis.fetch,
  overrides: {
    baseUrl?: string;
    model?: string;
    apiKey?: string | undefined;
    timeoutMs?: number;
    maxTokens?: number;
    resolveApiKey?: () => Promise<string | undefined> | string | undefined;
  } = {},
): ReturnType<typeof createDirectAnalyser> {
  return createDirectAnalyser({
    resolveApiKey: overrides.resolveApiKey ?? (() => overrides.apiKey ?? 'sk-test-key'),
    baseUrl: overrides.baseUrl ?? 'https://api.example.com',
    model: overrides.model ?? 'model-x',
    fetch,
    ...(overrides.timeoutMs === undefined ? {} : { timeoutMs: overrides.timeoutMs }),
    ...(overrides.maxTokens === undefined ? {} : { maxTokens: overrides.maxTokens }),
  });
}

test('the direct adapter posts one OpenAI-compatible chat completion with the bearer key', async () => {
  const { fetch, calls } = stubFetch(() => completion('{"title":"Work"}'));
  const result = await analyser(fetch)(request());

  assert.equal(calls.length, 1);
  const call = calls[0]!;
  assert.equal(call.url, 'https://api.example.com/chat/completions');
  assert.equal(call.init.method, 'POST');
  assert.equal(call.init.redirect, 'error', 'a validated URL must not bounce the key elsewhere');
  const headers = call.init.headers as Record<string, string>;
  assert.equal(headers.authorization, 'Bearer sk-test-key');
  assert.equal(headers['content-type'], 'application/json');
  assert.deepEqual(call.body, {
    model: 'model-x',
    messages: [
      { role: 'system', content: 'You are a summarizer.' },
      { role: 'user', content: 'Summarize the window.' },
    ],
    temperature: 0,
  });

  assert.deepEqual(result, {
    text: '{"title":"Work"}',
    model: 'served-model',
    inputTokens: 12,
    outputTokens: 7,
  });
});

test('the base URL is normalized and the path is appended only once', () => {
  assert.equal(directChatCompletionsUrl('https://api.example.com'), 'https://api.example.com/chat/completions');
  assert.equal(directChatCompletionsUrl('https://api.example.com/'), 'https://api.example.com/chat/completions');
  assert.equal(directChatCompletionsUrl('https://api.example.com/v1/'), 'https://api.example.com/v1/chat/completions');
  assert.equal(
    directChatCompletionsUrl('https://api.example.com/chat/completions'),
    'https://api.example.com/chat/completions',
  );

  assert.equal(typeof analyser(async () => completion('x'), { baseUrl: 'https://api.example.com///' }), 'function');
});

test('a structured content-part answer is concatenated in order', async () => {
  const { fetch } = stubFetch(() =>
    completion([
      { type: 'text', text: '{"title":' },
      { type: 'text', text: '"Work"}' },
    ]),
  );
  const result = await analyser(fetch)(request());
  assert.equal(result.text, '{"title":"Work"}');
});

test('a missing reported model falls back to the configured one', async () => {
  const { fetch } = stubFetch(() => completion('answer', { model: undefined }));
  const result = await analyser(fetch, { model: 'fallback-model' })(request());
  assert.equal(result.model, 'fallback-model');
});

test('max_tokens is sent only when configured', async () => {
  const first = stubFetch(() => completion('ok'));
  await analyser(first.fetch)(request());
  assert.equal('max_tokens' in first.calls[0]!.body, false);

  const second = stubFetch(() => completion('ok'));
  await analyser(second.fetch, { maxTokens: 32 })(request());
  assert.equal(second.calls[0]!.body.max_tokens, 32);
});

test('usage counts that are absent or malformed read as zero', async () => {
  const { fetch } = stubFetch(() =>
    new Response(JSON.stringify({ choices: [{ message: { content: 'ok' } }], usage: { prompt_tokens: 'x' } }), {
      status: 200,
    }),
  );
  const result = await analyser(fetch)(request());
  assert.equal(result.inputTokens, 0);
  assert.equal(result.outputTokens, 0);
});

test('a non-2xx answer is a failed AnalysisLlmError that never quotes the key', async () => {
  const { fetch } = stubFetch(
    () =>
      new Response('{"error":{"message":"bad key sk-test-key"}}', {
        status: 401,
        headers: { 'content-type': 'application/json' },
      }),
  );
  await assert.rejects(
    analyser(fetch)(request()),
    (error: unknown) => {
      assert.ok(error instanceof AnalysisLlmError);
      assert.equal(error.code, 'failed');
      assert.match(error.message, /HTTP 401/);
      assert.match(error.message, /bad key/);
      assert.doesNotMatch(error.message, /sk-test-key/);
      return true;
    },
  );
});

test('a 2xx answer that is not JSON or carries no completion is a failed call', async () => {
  const nonJson = stubFetch(() => new Response('<html>gateway</html>', { status: 200 }));
  await assert.rejects(analyser(nonJson.fetch)(request()), (error: unknown) => {
    assert.ok(error instanceof AnalysisLlmError);
    assert.equal(error.code, 'failed');
    assert.match(error.message, /non-JSON/);
    return true;
  });

  const envelope = stubFetch(
    () => new Response(JSON.stringify({ code: 1001, success: false }), { status: 200 }),
  );
  await assert.rejects(analyser(envelope.fetch)(request()), (error: unknown) => {
    assert.ok(error instanceof AnalysisLlmError);
    assert.equal(error.code, 'failed');
    assert.match(error.message, /no choices|chat completion/);
    return true;
  });

  const emptyContent = stubFetch(() => completion([{ type: 'image' }]));
  await assert.rejects(analyser(emptyContent.fetch)(request()), (error: unknown) => {
    assert.ok(error instanceof AnalysisLlmError);
    assert.equal(error.code, 'failed');
    assert.match(error.message, /no text/);
    return true;
  });
});

test('an attempt that outlives the timeout fails with the timeout code', async () => {
  // A real fetch rejects when its signal aborts; the stub does the same so the
  // adapter's own timeout is the only thing that settles the attempt.
  const hanging = (_call: RecordedCall): Promise<Response> =>
    new Promise((_resolve, reject) => {
      const signal = _call.init.signal;
      signal?.addEventListener('abort', () => reject(new Error('aborted')));
    });
  const { fetch } = stubFetch(hanging);
  const startedAt = Date.now();
  await assert.rejects(analyser(fetch, { timeoutMs: 20 })(request()), (error: unknown) => {
    assert.ok(error instanceof AnalysisLlmError);
    assert.equal(error.code, 'timeout');
    assert.match(error.message, /timed out/);
    return true;
  });
  assert.ok(Date.now() - startedAt < 2_000, 'the timeout wins instead of waiting out the stub');
});

test('an external abort cancels the call and is not retried here', async () => {
  const { fetch, calls } = stubFetch(() => completion('never reached'));
  const controller = new AbortController();
  controller.abort();
  await assert.rejects(analyser(fetch)(request({ signal: controller.signal })), (error: unknown) => {
    assert.ok(error instanceof AnalysisLlmError);
    assert.match(error.message, /cancelled/);
    return true;
  });
  assert.equal(calls.length, 0, 'a pre-aborted call never reaches the network');
});

test('an empty or unreadable key fails as unusable before any network call', async () => {
  for (const value of [undefined, '', '   ']) {
    const { fetch, calls } = stubFetch(() => completion('never'));
    await assert.rejects(analyser(fetch, { resolveApiKey: () => value })(request()), (error: unknown) => {
      assert.ok(error instanceof AnalysisLlmError);
      assert.equal(error.code, 'failed');
      assert.match(error.message, /no API key/);
      return true;
    });
    assert.equal(calls.length, 0);
  }

  const { fetch, calls } = stubFetch(() => completion('never'));
  await assert.rejects(
    analyser(fetch, {
      resolveApiKey: () => {
        throw new Error('credential store unavailable');
      },
    })(request()),
    (error: unknown) => {
      assert.ok(error instanceof AnalysisLlmError);
      assert.match(error.message, /key could not be read/);
      return true;
    },
  );
  assert.equal(calls.length, 0);
});

test('the key is resolved once per call, so a rotated key is used next time', async () => {
  let key = 'sk-first';
  const { fetch, calls } = stubFetch(() => completion('ok'));
  const stream = analyser(fetch, { resolveApiKey: () => key });
  await stream(request());
  key = 'sk-second';
  await stream(request());
  assert.equal((calls[0]!.init.headers as Record<string, string>).authorization, 'Bearer sk-first');
  assert.equal((calls[1]!.init.headers as Record<string, string>).authorization, 'Bearer sk-second');
});

test('the shipped wrapper retries a failed direct call and keeps its backoff', async () => {
  let attempts = 0;
  const { fetch, calls } = stubFetch(() => {
    attempts += 1;
    if (attempts < 3) {
      return new Response('{"error":"temporarily unavailable"}', { status: 503 });
    }
    return completion('{"title":"Recovered"}');
  });
  const delays: number[] = [];
  const result = await callAnalysisModel(analyser(fetch), request(), {
    sleep: async (milliseconds) => {
      delays.push(milliseconds);
    },
  });
  assert.equal(result.text, '{"title":"Recovered"}');
  assert.equal(calls.length, 3, 'two failures then the success');
  assert.deepEqual(delays, [250, 500], 'the shipped exponential backoff is unchanged');
  assert.equal(result.model, 'served-model');
  assert.equal(result.inputTokens, 12);
});

test('a direct call that times out every attempt reports the timeout code', async () => {
  const hanging = (call: RecordedCall): Promise<Response> =>
    new Promise((_resolve, reject) => {
      call.init.signal?.addEventListener('abort', () => reject(new Error('aborted')));
    });
  const { fetch, calls } = stubFetch(hanging);
  await assert.rejects(
    callAnalysisModel(analyser(fetch, { timeoutMs: 10 }), request(), {
      sleep: async () => {},
    }),
    (error: unknown) => {
      assert.ok(error instanceof AnalysisLlmError);
      assert.equal(error.code, 'timeout');
      assert.match(error.message, /timed out/);
      return true;
    },
  );
  assert.equal(calls.length, 3, 'the wrapper made its one attempt plus two retries');
});

// ---------------------------------------------------------------------------
// A real loopback HTTP server: the adapter against a real endpoint, no egress
// ---------------------------------------------------------------------------

/** Serve a fixed JSON answer on a loopback port for the tests below. */
function loopbackServer(
  handler: (request: IncomingMessage, response: ServerResponse, body: string) => void,
): Promise<{ baseUrl: string; close: () => Promise<void> }> {
  return new Promise((resolve, reject) => {
    const server = createServer((req, res) => {
      let body = '';
      req.on('data', (chunk: Buffer) => {
        body += chunk.toString('utf8');
      });
      req.on('end', () => handler(req, res, body));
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

let chatServer: { baseUrl: string; close: () => Promise<void> } | undefined;
after(async () => {
  await chatServer?.close();
});

test('a real loopback OpenAI-compatible server answers the direct adapter', async () => {
  const seen: { authorization?: string; body?: Record<string, unknown> } = {};
  chatServer = await loopbackServer((req, res, body) => {
    seen.authorization = req.headers.authorization;
    seen.body = JSON.parse(body) as Record<string, unknown>;
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(
      JSON.stringify({
        model: 'stub-model',
        choices: [{ message: { role: 'assistant', content: '{"title":"Loopback"}' } }],
        usage: { prompt_tokens: 3, completion_tokens: 2 },
      }),
    );
  });

  const result = await analyser(globalThis.fetch, {
    baseUrl: chatServer.baseUrl,
    model: 'stub-model',
    apiKey: 'sk-loopback',
  })(request());

  assert.deepEqual(result, { text: '{"title":"Loopback"}', model: 'stub-model', inputTokens: 3, outputTokens: 2 });
  assert.equal(seen.authorization, 'Bearer sk-loopback');
  assert.equal(seen.body?.model, 'stub-model');
  assert.equal((seen.body?.messages as unknown[]).length, 2);
});
