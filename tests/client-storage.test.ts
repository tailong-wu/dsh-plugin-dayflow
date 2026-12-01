/**
 * The insights Storage block's pure half and its two route calls: the media
 * size and time formatters, the target- and mode-dependent confirmation
 * sentences, the confirmed prune body, and the result line split by root. The
 * block itself is covered by the typecheck and the bundle build; the decisions
 * live in these helpers.
 *
 * The block reports two roots — the frames directory and the native video
 * recordings directory — so every sentence here is asserted for each target
 * (`frames`, `videos`, `all`) and each mode (`retention`, `all`), and the
 * retention sentences are asserted to name the window instead of a count the
 * read cannot know. The route calls are exercised with a stubbed `fetch`, so
 * the suite asserts the exact path, method, headers, and body the host
 * receives without a server — including that the read stays a GET and the
 * write always carries the explicit confirmation and the chosen target.
 */
import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';

import { PANEL_STORAGE_PATH, PANEL_STORAGE_PRUNE_PATH } from '../src/panel-contract.js';
import type { PanelStorage, PanelStoragePrune } from '../src/panel-contract.js';
import { fetchStorage, pruneStorage } from '../src/client/data.js';
import { EN, ZH } from '../src/client/locale.js';
import {
  formatBytes,
  formatDayCount,
  formatFrameCount,
  formatRecordingCount,
  storageConfirmText,
  storageFramesText,
  storagePruneInput,
  storagePruneResultText,
  storageRecordingsText,
  storageRetentionDays,
  storageSummaryText,
  storageTimestamp,
} from '../src/client/format.js';
import type { StorageTotals, StorageWindows, Translate } from '../src/client/format.js';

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
    videos_directory: '/Users/someone/.dsh/dayflow/videos',
    videos_exists: true,
    frames: { files: 412, bytes: 90_282_394, day_directories: 7 },
    videos: {
      files: 86,
      bytes: 1_288_490_188,
      day_directories: 5,
      oldest_captured_at: '2026-11-24T04:02:00.000Z',
      newest_captured_at: '2026-11-30T07:59:00.000Z',
    },
    oldest_captured_at: '2026-11-02T04:03:00.000Z',
    newest_captured_at: '2026-11-30T07:58:00.000Z',
    journal: { native_rows: 430, rows_with_files: 412 },
    retention: {
      keep_frames_days: 7,
      video_keep_days: 7,
      retention_check_minutes: 60,
      last_sweep_at: '2026-11-30T04:00:00.000Z',
    },
    frames_today: 96,
    ...fields,
  };
}

/** The cleanup a `frames and recordings` retention run reports. */
const PRUNE: PanelStoragePrune = {
  mode: 'retention',
  target: 'all',
  removed: { files: 300, bytes: 65_536_000, videos: { files: 60, bytes: 900_000_000 } },
  kept: { files: 112, bytes: 24_746_394, videos: { files: 26, bytes: 388_490_188 } },
  removed_days: ['2026-11-20', '2026-11-21'],
  removed_video_days: ['2026-11-20'],
};

/** Both roots' totals as the block holds them while confirming a clean-up. */
const TOTALS: StorageTotals = {
  frames: { files: 412, bytes: 90_282_394 },
  videos: { files: 86, bytes: 1_288_490_188 },
};

/** Both configured retention windows, in days. */
const WINDOWS: StorageWindows = { keepFramesDays: 7, videoKeepDays: 7 };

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

test('frame counts and the frames read-out line say what the block shows', () => {
  assert.equal(formatFrameCount(0, enT), '0 frames');
  assert.equal(formatFrameCount(1, enT), '1 frame');
  assert.equal(formatFrameCount(412, enT), '412 frames');
  assert.equal(formatFrameCount(1, zhT), '1 帧');
  assert.equal(formatFrameCount(412, zhT), '412 帧');
  assert.equal(storageFramesText(412, 90_282_394, enT), '412 frames · 86.1 MB');
  assert.equal(storageFramesText(0, 0, enT), '0 frames');
  assert.equal(storageFramesText(1, 1536, zhT), '1 帧 · 1.5 KB');
});

test('recordings get their own count unit, apart from the frames', () => {
  assert.equal(formatRecordingCount(0, enT), '0 recordings');
  assert.equal(formatRecordingCount(1, enT), '1 recording');
  assert.equal(formatRecordingCount(86, enT), '86 recordings');
  assert.equal(formatRecordingCount(1, zhT), '1 段录像');
  assert.equal(formatRecordingCount(86, zhT), '86 段录像');
  assert.equal(storageRecordingsText(86, 1_288_490_188, enT), '86 recordings · 1.2 GB');
  assert.equal(storageRecordingsText(0, 0, enT), '0 recordings');
  assert.equal(storageRecordingsText(1, 1536, zhT), '1 段录像 · 1.5 KB');
});

test('the toggle summary stays frames-only without recordings and names both roots with them', () => {
  assert.equal(
    storageSummaryText({ frames: { files: 412, bytes: 90_282_394 }, videos: { files: 0, bytes: 0 } }, enT),
    '412 frames · 86.1 MB',
  );
  assert.equal(
    storageSummaryText({ frames: { files: 412, bytes: 90_282_394 }, videos: { files: 0, bytes: 0 } }, zhT),
    '412 帧 · 86.1 MB',
  );
  assert.equal(
    storageSummaryText(TOTALS, enT),
    '412 frames · 86.1 MB + 86 recordings · 1.2 GB',
  );
  assert.equal(storageSummaryText(TOTALS, zhT), '412 帧 · 86.1 MB + 86 段录像 · 1.2 GB');
});

test('the retention window names the same one-day floor the host prunes by', () => {
  assert.equal(storageRetentionDays(7), 7);
  assert.equal(storageRetentionDays(1), 1);
  assert.equal(storageRetentionDays(0), 1);
  assert.equal(storageRetentionDays(-3), 1);
  assert.equal(storageRetentionDays(Number.NaN), 1);
  assert.equal(formatDayCount(7, enT), '7 days');
  assert.equal(formatDayCount(1, enT), '1 day');
  assert.equal(formatDayCount(0, enT), '1 day');
  assert.equal(formatDayCount(7, zhT), '7 天');
});

test('the frames confirmations keep the shipped copy exactly', () => {
  assert.equal(
    storageConfirmText('frames', 'all', TOTALS, WINDOWS, enT),
    'Delete 412 frames (86.1 MB)? This cannot be undone.',
  );
  assert.equal(
    storageConfirmText('frames', 'all', { ...TOTALS, frames: { files: 1, bytes: 1536 } }, WINDOWS, enT),
    'Delete 1 frame (1.5 KB)? This cannot be undone.',
  );
  assert.equal(
    storageConfirmText('frames', 'all', TOTALS, WINDOWS, zhT),
    '删除 412 帧（86.1 MB）？此操作无法撤销。',
  );
  assert.equal(
    storageConfirmText('frames', 'retention', TOTALS, WINDOWS, enT),
    'Delete frames older than 7 days? This cannot be undone.',
  );
  assert.equal(
    storageConfirmText('frames', 'retention', TOTALS, { ...WINDOWS, keepFramesDays: 0 }, enT),
    'Delete frames older than 1 day? This cannot be undone.',
  );
  assert.equal(
    storageConfirmText('frames', 'retention', TOTALS, WINDOWS, zhT),
    '删除早于保留期（7 天）的帧？此操作无法撤销。',
  );
});

test('a recordings clean names recordings and its own totals', () => {
  assert.equal(
    storageConfirmText('videos', 'all', TOTALS, WINDOWS, enT),
    'Delete 86 recordings (1.2 GB)? This cannot be undone.',
  );
  assert.equal(
    storageConfirmText('videos', 'all', { ...TOTALS, videos: { files: 1, bytes: 1536 } }, WINDOWS, enT),
    'Delete 1 recording (1.5 KB)? This cannot be undone.',
  );
  assert.equal(
    storageConfirmText('videos', 'all', TOTALS, WINDOWS, zhT),
    '删除 86 段录像（1.2 GB）？此操作无法撤销。',
  );
  assert.equal(
    storageConfirmText('videos', 'retention', TOTALS, WINDOWS, enT),
    'Delete recordings older than 7 days? This cannot be undone.',
  );
  assert.equal(
    storageConfirmText('videos', 'retention', TOTALS, { ...WINDOWS, videoKeepDays: 3 }, enT),
    'Delete recordings older than 3 days? This cannot be undone.',
  );
  // 0 turns the automatic sweep off, but a manual retention clean still floors
  // at one day — the copy names that floor instead of claiming everything.
  assert.equal(
    storageConfirmText('videos', 'retention', TOTALS, { ...WINDOWS, videoKeepDays: 0 }, enT),
    'Delete recordings older than 1 day? This cannot be undone.',
  );
  assert.equal(
    storageConfirmText('videos', 'retention', TOTALS, WINDOWS, zhT),
    '删除早于保留期（7 天）的录像？此操作无法撤销。',
  );
});

test('a both-roots clean names both roots and, when they differ, both windows', () => {
  assert.equal(
    storageConfirmText('all', 'all', TOTALS, WINDOWS, enT),
    'Delete 412 frames (86.1 MB) and 86 recordings (1.2 GB)? This cannot be undone.',
  );
  assert.equal(
    storageConfirmText('all', 'all', TOTALS, WINDOWS, zhT),
    '删除 412 帧（86.1 MB）和 86 段录像（1.2 GB）？此操作无法撤销。',
  );
  // Two roots with the same window read as one window.
  assert.equal(
    storageConfirmText('all', 'retention', TOTALS, WINDOWS, enT),
    'Delete frames and recordings older than 7 days? This cannot be undone.',
  );
  assert.equal(
    storageConfirmText('all', 'retention', TOTALS, WINDOWS, zhT),
    '删除早于保留期（7 天）的帧与录像？此操作无法撤销。',
  );
  // Two different windows are both named; the read never guesses a count.
  assert.equal(
    storageConfirmText('all', 'retention', TOTALS, { keepFramesDays: 0, videoKeepDays: 30 }, enT),
    'Delete frames older than 1 day and recordings older than 30 days? This cannot be undone.',
  );
  assert.equal(
    storageConfirmText('all', 'retention', TOTALS, { keepFramesDays: 3, videoKeepDays: 30 }, zhT),
    '删除早于3 天的帧与早于30 天的录像？此操作无法撤销。',
  );
});

test('the prune body always carries the explicit confirmation and the chosen target', () => {
  assert.deepEqual(storagePruneInput('retention', 'frames'), {
    mode: 'retention',
    target: 'frames',
    confirm: true,
  });
  assert.deepEqual(storagePruneInput('all', 'frames'), { mode: 'all', target: 'frames', confirm: true });
  assert.deepEqual(storagePruneInput('retention', 'videos'), {
    mode: 'retention',
    target: 'videos',
    confirm: true,
  });
  assert.deepEqual(storagePruneInput('all', 'videos'), { mode: 'all', target: 'videos', confirm: true });
  assert.deepEqual(storagePruneInput('all', 'all'), { mode: 'all', target: 'all', confirm: true });
});

test('the result line reports what each root removed', () => {
  // The frames target keeps the shipped line.
  assert.equal(
    storagePruneResultText('frames', { files: 412, bytes: 90_282_394 }, enT),
    'Removed 412 frames (86.1 MB).',
  );
  assert.equal(storagePruneResultText('frames', { files: 1, bytes: 1536 }, enT), 'Removed 1 frame (1.5 KB).');
  assert.equal(storagePruneResultText('frames', { files: 0, bytes: 0 }, enT), 'Removed 0 frames (0 B).');
  assert.equal(
    storagePruneResultText('frames', { files: 412, bytes: 90_282_394 }, zhT),
    '已删除 412 帧（86.1 MB）。',
  );
  // The recordings target reports recordings, not frames.
  assert.equal(
    storagePruneResultText('videos', { files: 0, bytes: 0, videos: { files: 86, bytes: 1_288_490_188 } }, enT),
    'Removed 86 recordings (1.2 GB).',
  );
  assert.equal(
    storagePruneResultText('videos', { files: 0, bytes: 0, videos: { files: 1, bytes: 1536 } }, enT),
    'Removed 1 recording (1.5 KB).',
  );
  assert.equal(
    storagePruneResultText('videos', { files: 0, bytes: 0, videos: { files: 0, bytes: 0 } }, enT),
    'Removed 0 recordings (0 B).',
  );
  assert.equal(
    storagePruneResultText('videos', { files: 0, bytes: 0, videos: { files: 86, bytes: 1_288_490_188 } }, zhT),
    '已删除 86 段录像（1.2 GB）。',
  );
  // A both-roots target names both halves and their own sizes.
  assert.equal(
    storagePruneResultText(
      'all',
      { files: 300, bytes: 65_536_000, videos: { files: 60, bytes: 900_000_000 } },
      enT,
    ),
    'Removed 300 frames (62.5 MB) and 60 recordings (858 MB).',
  );
  assert.equal(
    storagePruneResultText(
      'all',
      { files: 300, bytes: 65_536_000, videos: { files: 60, bytes: 900_000_000 } },
      zhT,
    ),
    '已删除 300 帧（62.5 MB）和 60 段录像（858 MB）。',
  );
  // A combined clean only names the half that removed something, so a run that
  // found no recordings to delete still reads honestly.
  assert.equal(
    storagePruneResultText('all', { files: 300, bytes: 65_536_000, videos: { files: 0, bytes: 0 } }, enT),
    'Removed 300 frames (62.5 MB).',
  );
  assert.equal(
    storagePruneResultText('all', { files: 0, bytes: 0, videos: { files: 60, bytes: 900_000_000 } }, enT),
    'Removed 60 recordings (858 MB).',
  );
  // A payload from before the video line has no `videos` count; the frames
  // half is still reported rather than a guessed zero recordings.
  assert.equal(
    storagePruneResultText('all', { files: 300, bytes: 65_536_000 }, enT),
    'Removed 300 frames (62.5 MB).',
  );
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

test('a payload written before the video line still reads', async () => {
  const shipped = storageView();
  delete shipped.videos_directory;
  delete shipped.videos_exists;
  delete shipped.videos;
  delete shipped.retention.video_keep_days;
  stubFetch(() => jsonResponse({ storage: shipped }));
  const answer = await fetchStorage();
  assert.deepEqual(answer, { storage: shipped });
  assert.equal(answer.storage.videos, undefined);
});

test('a rejected storage read keeps the host error readable', async () => {
  stubFetch(() => jsonResponse({ error: 'frames directory is not a directory' }, 503));
  await assert.rejects(() => fetchStorage(), /frames directory is not a directory/);

  stubFetch(() => new Response('not json', { status: 500 }));
  await assert.rejects(() => fetchStorage(), /Dayflow request failed \(500\)\./);
});

test('the cleanup POST sends the confirmed mode and target and answers with the new read', async () => {
  const payload = { prune: PRUNE, storage: storageView({ frames: { ...PRUNE.kept, day_directories: 5 } }) };
  stubFetch(() => jsonResponse(payload));
  const answer = await pruneStorage(storagePruneInput('retention', 'all'));
  assert.deepEqual(answer, payload);
  assert.equal(calls.length, 1);
  assert.equal(calls[0]?.url, PANEL_STORAGE_PRUNE_PATH);
  assert.equal(calls[0]?.init?.method, 'POST');
  assert.deepEqual(calls[0]?.init?.headers, {
    'content-type': 'application/json',
    accept: 'application/json',
  });
  assert.equal(calls[0]?.init?.body, JSON.stringify({ mode: 'retention', target: 'all', confirm: true }));
});

test('a videos-only cleanup sends only the videos target', async () => {
  const payload = {
    prune: {
      mode: 'all',
      target: 'videos',
      removed: { files: 0, bytes: 0, videos: { files: 86, bytes: 1_288_490_188 } },
      kept: { files: 412, bytes: 90_282_394, videos: { files: 0, bytes: 0 } },
      removed_days: [],
      removed_video_days: ['2026-11-24', '2026-11-30'],
    } satisfies PanelStoragePrune,
    storage: storageView({ videos: { files: 0, bytes: 0, day_directories: 0 } }),
  };
  stubFetch(() => jsonResponse(payload));
  const answer = await pruneStorage(storagePruneInput('all', 'videos'));
  assert.deepEqual(answer, payload);
  assert.equal(calls.length, 1);
  assert.equal(calls[0]?.init?.body, JSON.stringify({ mode: 'all', target: 'videos', confirm: true }));
});

test('a failed cleanup surfaces the host error instead of a silent zero', async () => {
  stubFetch(() => jsonResponse({ error: 'could not remove a frame' }, 503));
  await assert.rejects(() => pruneStorage(storagePruneInput('all', 'frames')), /could not remove a frame/);
  assert.equal(calls.length, 1);
});
