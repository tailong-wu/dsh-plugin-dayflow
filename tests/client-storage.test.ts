/**
 * The insights Storage block's pure half and its two route calls: the frame
 * size and time formatters, the two confirmation sentences, the confirmed
 * prune body, and the result line. The block itself is covered by the
 * typecheck and the bundle build; the decisions live in these helpers.
 *
 * The route calls are exercised with a stubbed `fetch`, so the suite asserts
 * the exact path, method, headers, and body the host receives without a
 * server — including that the read stays a GET and the write always carries
 * the explicit confirmation.
 */
import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';

import { PANEL_STORAGE_PATH, PANEL_STORAGE_PRUNE_PATH } from '../src/panel-contract.js';
import type { PanelStorage, PanelStoragePrune } from '../src/panel-contract.js';
import { fetchStorage, pruneStorage } from '../src/client/data.js';
import { EN, ZH } from '../src/client/locale.js';
import {
  formatBytes,
  formatFrameCount,
  storageConfirmText,
  storageFramesText,
  storagePruneInput,
  storagePruneResultText,
  storageRetentionDays,
  storageTimestamp,
} from '../src/client/format.js';
import type { Translate } from '../src/client/format.js';

/** A translator over one dictionary that fills `{name}` placeholders. */
function translator(dictionary: Record<string, string>): Translate {
  return (key, params) => {
    const template = dictionary[key] ?? key;
    if (params === undefined) return template;
    return template.replace(/\{(\w+)\}/g, (placeholder, name: string) => {
      const value = params[name];
      return value === undefined ? placeholder : String(value);
    });
  };
}

const enT = translator(EN);
const zhT = translator(ZH);

/** A storage read with every field filled; each case overrides only what it reads. */
function storageView(fields: Partial<PanelStorage> = {}): PanelStorage {
  return {
    directory: '/Users/someone/.dsh/dayflow/frames',
    exists: true,
    frames: { files: 412, bytes: 90_282_394, day_directories: 7 },
    oldest_captured_at: '2026-11-02T04:03:00.000Z',
    newest_captured_at: '2026-11-30T07:58:00.000Z',
    journal: { native_rows: 430, rows_with_files: 412 },
    retention: { keep_frames_days: 7, retention_check_minutes: 60, last_sweep_at: '2026-11-30T04:00:00.000Z' },
    frames_today: 96,
    ...fields,
  };
}

/** The cleanup a retention-mode run reports: what went, what stayed, which days emptied. */
const PRUNE: PanelStoragePrune = {
  mode: 'retention',
  removed: { files: 300, bytes: 65_536_000 },
  kept: { files: 112, bytes: 24_746_394 },
  removed_days: ['2026-11-20', '2026-11-21'],
};

const originalFetch = globalThis.fetch;

interface FetchCall {
  readonly url: string;
  readonly init: RequestInit | undefined;
}

let calls: FetchCall[] = [];

/** Replace the global fetch for one case and record every call it sees. */
function stubFetch(handler: (url: string, init: RequestInit | undefined) => Response | Promise<Response>): void {
  calls = [];
  globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
    calls.push({ url: String(input), init });
    return handler(String(input), init);
  }) as typeof fetch;
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
}

afterEach(() => {
  globalThis.fetch = originalFetch;
  calls = [];
});

test('frame sizes use the four binary units the block names', () => {
  assert.equal(formatBytes(0), '0 B');
  assert.equal(formatBytes(1), '1 B');
  assert.equal(formatBytes(512), '512 B');
  assert.equal(formatBytes(1023), '1023 B');
  assert.equal(formatBytes(1023.9), '1 KB');
  assert.equal(formatBytes(1024), '1 KB');
  assert.equal(formatBytes(1536), '1.5 KB');
  assert.equal(formatBytes(1024 * 1024), '1 MB');
  assert.equal(formatBytes(90_282_394), '86.1 MB');
  assert.equal(formatBytes(100 * 1024 * 1024), '100 MB');
  assert.equal(formatBytes(1024 ** 3), '1 GB');
  assert.equal(formatBytes(2.5 * 1024 ** 3), '2.5 GB');
  // A missing or nonsense size never reaches the screen as NaN.
  assert.equal(formatBytes(-5), '0 B');
  assert.equal(formatBytes(Number.NaN), '0 B');
  assert.equal(formatBytes(Number.POSITIVE_INFINITY), '0 B');
});

test('frame counts and the read-out line say what the block shows', () => {
  assert.equal(formatFrameCount(0, enT), '0 frames');
  assert.equal(formatFrameCount(1, enT), '1 frame');
  assert.equal(formatFrameCount(412, enT), '412 frames');
  assert.equal(formatFrameCount(1, zhT), '1 帧');
  assert.equal(formatFrameCount(412, zhT), '412 帧');
  assert.equal(storageFramesText(412, 90_282_394, enT), '412 frames · 86.1 MB');
  assert.equal(storageFramesText(0, 0, enT), '0 frames');
  assert.equal(storageFramesText(1, 1536, zhT), '1 帧 · 1.5 KB');
});

test('the retention window names the same one-day floor the host prunes by', () => {
  assert.equal(storageRetentionDays(7), 7);
  assert.equal(storageRetentionDays(1), 1);
  assert.equal(storageRetentionDays(0), 1);
  assert.equal(storageRetentionDays(-3), 1);
  assert.equal(storageRetentionDays(Number.NaN), 1);
});

test('the all-frames confirmation names exactly what it deletes', () => {
  const totals = { files: 412, bytes: 90_282_394 };
  assert.equal(
    storageConfirmText('all', totals, 7, enT),
    'Delete 412 frames (86.1 MB)? This cannot be undone.',
  );
  assert.equal(
    storageConfirmText('all', { files: 1, bytes: 1536 }, 7, enT),
    'Delete 1 frame (1.5 KB)? This cannot be undone.',
  );
  assert.equal(storageConfirmText('all', totals, 7, zhT), '删除 412 帧（86.1 MB）？此操作无法撤销。');
});

test('the retention confirmation names the window, never a count it cannot know', () => {
  const totals = { files: 412, bytes: 90_282_394 };
  assert.equal(
    storageConfirmText('retention', totals, 7, enT),
    'Delete frames older than 7 days? This cannot be undone.',
  );
  assert.equal(
    storageConfirmText('retention', totals, 0, enT),
    'Delete frames older than 1 day? This cannot be undone.',
  );
  assert.equal(storageConfirmText('retention', totals, 7, zhT), '删除早于保留期（7 天）的帧？此操作无法撤销。');
});

test('the prune body always carries the explicit confirmation', () => {
  assert.deepEqual(storagePruneInput('retention'), { mode: 'retention', confirm: true });
  assert.deepEqual(storagePruneInput('all'), { mode: 'all', confirm: true });
});

test('the result line reports what the cleanup removed', () => {
  assert.equal(storagePruneResultText({ files: 412, bytes: 90_282_394 }, enT), 'Removed 412 frames (86.1 MB).');
  assert.equal(storagePruneResultText({ files: 1, bytes: 1536 }, enT), 'Removed 1 frame (1.5 KB).');
  assert.equal(storagePruneResultText({ files: 0, bytes: 0 }, enT), 'Removed 0 frames (0 B).');
  assert.equal(storagePruneResultText({ files: 412, bytes: 90_282_394 }, zhT), '已删除 412 帧（86.1 MB）。');
});

test('a storage instant reads in the panel language and time zone', () => {
  const at = new Date(2026, 10, 30, 15, 58).toISOString();
  assert.equal(storageTimestamp(at, enT), 'Mon, Nov 30 · 3:58 PM');
  assert.match(storageTimestamp(at, zhT), /11月30日/);
  assert.match(storageTimestamp(at, zhT), /15:58/);
  // A host without a time, or an unreadable one, leaves the row value empty
  // instead of printing a guessed date.
  assert.equal(storageTimestamp(undefined, enT), '');
  assert.equal(storageTimestamp('', enT), '');
  assert.equal(storageTimestamp('not-a-date', enT), '');
});

test('the storage read is one GET of the lazy storage route', async () => {
  const payload = { storage: storageView() };
  stubFetch(() => jsonResponse(payload));
  const controller = new AbortController();
  const answer = await fetchStorage(controller.signal);
  assert.deepEqual(answer, payload);
  assert.equal(calls.length, 1);
  assert.equal(calls[0]?.url, PANEL_STORAGE_PATH);
  assert.equal(calls[0]?.init?.method, undefined, 'the read stays a GET');
  assert.equal(calls[0]?.init?.credentials, 'same-origin');
  assert.deepEqual(calls[0]?.init?.headers, { accept: 'application/json' });
  assert.equal(calls[0]?.init?.signal, controller.signal);
});

test('a rejected storage read keeps the host error readable', async () => {
  stubFetch(() => jsonResponse({ error: 'frames directory is not a directory' }, 503));
  await assert.rejects(() => fetchStorage(), /frames directory is not a directory/);

  stubFetch(() => new Response('not json', { status: 500 }));
  await assert.rejects(() => fetchStorage(), /Dayflow request failed \(500\)\./);
});

test('the cleanup POST sends the confirmed mode and answers with the new read', async () => {
  const payload = { prune: PRUNE, storage: storageView({ frames: { ...PRUNE.kept, day_directories: 5 } }) };
  stubFetch(() => jsonResponse(payload));
  const answer = await pruneStorage(storagePruneInput('retention'));
  assert.deepEqual(answer, payload);
  assert.equal(calls.length, 1);
  assert.equal(calls[0]?.url, PANEL_STORAGE_PRUNE_PATH);
  assert.equal(calls[0]?.init?.method, 'POST');
  assert.deepEqual(calls[0]?.init?.headers, {
    'content-type': 'application/json',
    accept: 'application/json',
  });
  assert.equal(calls[0]?.init?.body, JSON.stringify({ mode: 'retention', confirm: true }));
});

test('a failed cleanup surfaces the host error instead of a silent zero', async () => {
  stubFetch(() => jsonResponse({ error: 'could not remove a frame' }, 503));
  await assert.rejects(() => pruneStorage(storagePruneInput('all')), /could not remove a frame/);
  assert.equal(calls.length, 1);
});
