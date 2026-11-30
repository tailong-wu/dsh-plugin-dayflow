/**
 * The plugin's own frame storage: the read model the panel's Storage block
 * renders and the one confirmed cleanup it can run.
 *
 * Every case gets its own disposable directory with a real (migrated) journal
 * and a real `frames` tree, built through the same helpers the capture engine
 * uses. Rows are written with `recordScreenshotRow`, so the units, the native
 * source id, and the day window match production. File mtimes are forced with
 * `utimesSync`, which is the clock the retention sweep reads, so the cutoff is
 * deterministic without waiting days.
 */
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, symlinkSync, utimesSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';

import type { DatabaseSync } from 'node:sqlite';

import type { ResolvedCaptureConfig } from '../src/config.js';
import { dayWindowContaining, formatDayKey } from '../src/day.js';
import { isDayflowError } from '../src/errors.js';
import { openJournal } from '../src/journal.js';
import { shiftDayKey } from '../src/panel-contract.js';
import { defaultFramesDirectory } from '../src/paths.js';
import { pruneFrameStorage, readFrameStorage } from '../src/storage.js';
import { recordScreenshotRow, writeCaptureState } from '../src/capture/state.js';
import { makeRuntime } from './helpers.js';

const root = mkdtempSync(join(tmpdir(), 'dsh-dayflow-storage-test-'));
after(() => {
  rmSync(root, { recursive: true, force: true });
});

/** The capture block these storage cases read, resolved from the real schema. */
const BASE_CAPTURE: ResolvedCaptureConfig = {
  enabled: true,
  intervalSeconds: 45,
  idleSeconds: 120,
  maxFramesPerDay: 1200,
  keepFramesDays: 3,
  retentionCheckMinutes: 30,
  pauseApps: [],
  displays: 'main',
};

/** One throwaway journal + frames tree, plus the runtime that reads it. */
interface StorageCase {
  journalPath: string;
  framesDirectory: string;
  runtime: ReturnType<typeof makeRuntime>;
}

let caseCount = 0;

/**
 * Build a fresh case.
 * @param capture - capture config overrides for the storage model.
 * @param options - `dayflow: true` builds a runtime reading the app backend.
 * @returns the throwaway paths and the runtime.
 */
function freshCase(
  capture: Partial<ResolvedCaptureConfig> = {},
  options: { dayflow?: boolean } = {},
): StorageCase {
  caseCount += 1;
  const directory = join(root, `case-${caseCount}`);
  mkdirSync(directory, { recursive: true });
  const journalPath = join(directory, 'journal.sqlite');
  const dayflow = options.dayflow ?? false;
  const runtime = makeRuntime('/nonexistent/dayflow/chunks.sqlite', {
    journalPath,
    source: dayflow ? 'dayflow' : 'owned',
    dayflow,
    capture: { ...BASE_CAPTURE, ...capture },
  });
  return {
    journalPath,
    framesDirectory: defaultFramesDirectory(journalPath),
    runtime,
  };
}

/** Run one callback over an opened, migrated journal. */
function withDb<T>(path: string, work: (db: DatabaseSync) => T): T {
  const db = openJournal(path);
  try {
    return work(db);
  } finally {
    db.close();
  }
}

/** Write one frame file under a day directory and force its mtime. */
function writeFrame(testCase: StorageCase, day: string, name: string, bytes: number, mtime?: Date): string {
  const directory = join(testCase.framesDirectory, day);
  mkdirSync(directory, { recursive: true, mode: 0o700 });
  const filePath = join(directory, name);
  writeFileSync(filePath, Buffer.alloc(bytes, 7), { mode: 0o600 });
  if (mtime !== undefined) utimesSync(filePath, mtime, mtime);
  return filePath;
}

/** One native screenshot row, the way the capture engine writes it. */
interface SeededRow {
  id: number;
  filePath: string;
  fileSize: number;
}

/**
 * Seed one native row pointing at a frame file.
 * @returns the row id and the file facts the assertions refer to.
 */
function seedRow(
  testCase: StorageCase,
  input: { key: string; capturedAt: number; day: string; filePath: string; bytes: number },
): SeededRow {
  const id = withDb(testCase.journalPath, (db) =>
    recordScreenshotRow(db, {
      sourceKey: input.key,
      capturedAt: input.capturedAt,
      day: input.day,
      filePath: input.filePath,
      fileSize: input.bytes,
    }),
  );
  return { id, filePath: input.filePath, fileSize: input.bytes };
}

/** Insert one imported (`dayflow`) screenshot row, which storage must exclude. */
function insertImportedRow(testCase: StorageCase, capturedAt: number, filePath: string): void {
  withDb(testCase.journalPath, (db) => {
    db.prepare(
      `INSERT INTO screenshots (source_id, source_key, captured_at, file_path, file_size)
       VALUES ('dayflow', 'imported-1', ?, ?, 10)`,
    ).run(Math.floor(capturedAt / 1000), filePath);
  });
}

/** The roomy day directory that must survive every retention cleanup. */
function todayKey(): string {
  return dayWindowContaining(new Date()).dayKey;
}

/** One native screenshot row's pointer state, read straight from the journal. */
interface RowPointer {
  file_path: string | null;
  file_size: number | null;
}

/** Read row pointers by id. */
function rowPointers(journalPath: string): Map<number, RowPointer> {
  return withDb(journalPath, (db) => {
    const rows = db.prepare('SELECT id, file_path, file_size FROM screenshots').all() as {
      id?: unknown;
      file_path?: unknown;
      file_size?: unknown;
    }[];
    const pointers = new Map<number, RowPointer>();
    for (const row of rows) {
      const id = Number(row.id);
      pointers.set(id, {
        file_path: typeof row.file_path === 'string' ? row.file_path : null,
        file_size: typeof row.file_size === 'number' ? row.file_size : null,
      });
    }
    return pointers;
  });
}

/** Every frame file under a directory, recursively. */
function frameFiles(directory: string): string[] {
  if (!existsSync(directory)) return [];
  const found: string[] = [];
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) found.push(...frameFiles(path));
    else if (entry.name.endsWith('.jpg')) found.push(path);
  }
  return found;
}

// ---------------------------------------------------------------------------
// Read model
// ---------------------------------------------------------------------------

test('a missing frames directory and journal read as zeros and create nothing', async () => {
  const testCase = freshCase();

  const storage = await readFrameStorage(testCase.runtime);

  assert.equal(storage.directory, testCase.framesDirectory);
  assert.equal(storage.exists, false);
  assert.deepEqual(storage.frames, { files: 0, bytes: 0, day_directories: 0 });
  assert.equal(storage.oldest_captured_at, undefined);
  assert.equal(storage.newest_captured_at, undefined);
  assert.deepEqual(storage.journal, { native_rows: 0, rows_with_files: 0 });
  assert.equal(storage.retention.keep_frames_days, 3);
  assert.equal(storage.retention.retention_check_minutes, 30);
  assert.equal(storage.retention.last_sweep_at, undefined);
  assert.equal(storage.frames_today, 0);

  // A read must not create either the journal or the frames directory.
  assert.equal(existsSync(testCase.journalPath), false, 'the read never creates the journal');
  assert.equal(existsSync(testCase.framesDirectory), false, 'the read never creates the frames directory');
});

test('the read reports the files, native rows, times, retention, and last sweep', async () => {
  const testCase = freshCase({ keepFramesDays: 5, retentionCheckMinutes: 45 });
  const today = todayKey();
  // A row captured inside today's window even right after the 04:00 boundary.
  const todayWindow = dayWindowContaining(new Date());
  const now = Date.now();
  const todayCapturedAt = Math.max(todayWindow.start.getTime() + 60_000, now - 2 * 60 * 60 * 1000);
  const dayOld = shiftDayKey(today, -2);
  const dayNewer = shiftDayKey(today, -1);

  // The oldest and newest frames: one row time wins over a misleading mtime, and
  // a file with no row falls back to its own mtime.
  const aPath = writeFrame(testCase, dayOld, 'a.jpg', 100, new Date('2026-10-01T00:00:00Z'));
  const bPath = writeFrame(testCase, dayNewer, 'b.jpg', 200, new Date('2026-12-31T00:00:00Z'));
  const noRowPath = writeFrame(testCase, dayOld, 'c.jpg', 50, new Date('2026-11-01T09:00:00Z'));
  const todayPath = writeFrame(testCase, today, 'today.jpg', 25, new Date(todayCapturedAt));
  assert.ok(noRowPath, 'the no-row file is on disk');

  const a = seedRow(testCase, {
    key: 'native-a',
    capturedAt: Date.parse('2026-11-20T10:00:00Z'),
    day: dayOld,
    filePath: aPath,
    bytes: 100,
  });
  seedRow(testCase, {
    key: 'native-b',
    capturedAt: Date.parse('2026-11-21T10:00:00Z'),
    day: dayNewer,
    filePath: bPath,
    bytes: 200,
  });
  seedRow(testCase, {
    key: 'native-today',
    capturedAt: todayCapturedAt,
    day: today,
    filePath: todayPath,
    bytes: 25,
  });
  insertImportedRow(testCase, now - 3 * 60 * 60 * 1000, todayPath);
  withDb(testCase.journalPath, (db) => {
    recordScreenshotRow(db, {
      sourceKey: 'native-deleted',
      capturedAt: now - 4 * 60 * 60 * 1000,
      day: today,
      filePath: join(testCase.framesDirectory, today, 'deleted.jpg'),
      fileSize: 5,
    });
    db.prepare('UPDATE screenshots SET is_deleted = 1 WHERE source_id = ? AND source_key = ?').run(
      'native',
      'native-deleted',
    );
    writeCaptureState(db, { lastSweepAt: Date.parse('2026-11-22T00:00:00Z') });
  });

  const storage = await readFrameStorage(testCase.runtime);

  assert.equal(storage.exists, true);
  // Four files across three day directories; the deleted row's missing file is
  // not on disk and does not count.
  assert.deepEqual(storage.frames, { files: 4, bytes: 375, day_directories: 3 });
  assert.ok(storage.oldest_captured_at !== undefined);
  assert.ok(
    Math.abs(Date.parse(storage.oldest_captured_at) - Date.parse('2026-11-01T09:00:00Z')) < 5_000,
    'a file with no row uses its mtime',
  );
  assert.equal(
    storage.newest_captured_at,
    new Date(Math.floor(todayCapturedAt / 1000) * 1000).toISOString(),
    'a row time wins over its file mtime',
  );
  // The imported row and the soft-deleted row are not the plugin's live storage.
  assert.deepEqual(storage.journal, { native_rows: 3, rows_with_files: 3 });
  assert.equal(storage.frames_today, 1);
  assert.equal(storage.retention.keep_frames_days, 5);
  assert.equal(storage.retention.retention_check_minutes, 45);
  assert.equal(storage.retention.last_sweep_at, '2026-11-22T00:00:00.000Z');
  assert.equal(a.fileSize, 100);
});

test('the read never follows a symlink out of the frames directory', async () => {
  const testCase = freshCase();
  const outside = join(root, `outside-${caseCount}`);
  mkdirSync(outside, { recursive: true });
  writeFileSync(join(outside, 'secret.jpg'), Buffer.alloc(999, 1));

  const realDay = shiftDayKey(todayKey(), -1);
  const realPath = writeFrame(testCase, realDay, 'real.jpg', 10);
  // A symlinked day directory must not be walked, and a symlinked frame inside a
  // real day directory must not be counted: nothing outside is storage.
  symlinkSync(outside, join(testCase.framesDirectory, shiftDayKey(todayKey(), -2)));
  symlinkSync(join(outside, 'secret.jpg'), join(testCase.framesDirectory, realDay, 'escape.jpg'));

  const storage = await readFrameStorage(testCase.runtime);

  assert.equal(storage.exists, true);
  assert.deepEqual(storage.frames, { files: 1, bytes: 10, day_directories: 1 });
  assert.ok(realPath);
});

test('a Dayflow profile reports an empty journal side but the frames on disk', async () => {
  const testCase = freshCase({ retentionCheckMinutes: undefined }, { dayflow: true });
  const today = todayKey();
  const filePath = writeFrame(testCase, today, 'frame.jpg', 40);
  seedRow(testCase, { key: 'native-1', capturedAt: Date.now(), day: today, filePath, bytes: 40 });

  const storage = await readFrameStorage(testCase.runtime);

  // The journal side belongs to the owned backend; a Dayflow profile never opens
  // it, so the native counts and today's count are zeros there.
  assert.deepEqual(storage.journal, { native_rows: 0, rows_with_files: 0 });
  assert.equal(storage.frames_today, 0);
  assert.equal(storage.retention.retention_check_minutes, 60, 'the config default fills an absent value');
  // The file side is still reported: those frames are the plugin's.
  assert.deepEqual(storage.frames, { files: 1, bytes: 40, day_directories: 1 });
  assert.equal(storage.directory, testCase.framesDirectory);
});

// ---------------------------------------------------------------------------
// Prune: retention
// ---------------------------------------------------------------------------

test('the retention cleanup deletes only old frames, clears their rows, and runs idempotently', async () => {
  const testCase = freshCase({ keepFramesDays: 3 });
  const today = todayKey();
  const oldDay = shiftDayKey(today, -10);
  const midDay = shiftDayKey(today, -5);
  const now = Date.now();

  const oldPath = writeFrame(testCase, oldDay, 'old.jpg', 100, new Date(now - 10 * 24 * 60 * 60 * 1000));
  const midPath = writeFrame(testCase, midDay, 'mid.jpg', 200, new Date(now - 5 * 24 * 60 * 60 * 1000));
  const recentPath = writeFrame(testCase, today, 'recent.jpg', 50, new Date(now - 60 * 60 * 1000));

  const oldRow = seedRow(testCase, { key: 'old', capturedAt: now - 10 * 86_400_000, day: oldDay, filePath: oldPath, bytes: 100 });
  const midRow = seedRow(testCase, { key: 'mid', capturedAt: now - 5 * 86_400_000, day: midDay, filePath: midPath, bytes: 200 });
  const recentRow = seedRow(testCase, { key: 'recent', capturedAt: now - 3_600_000, day: today, filePath: recentPath, bytes: 50 });

  const prune = await pruneFrameStorage(testCase.runtime, { mode: 'retention' });

  assert.equal(prune.mode, 'retention');
  assert.deepEqual(prune.removed, { files: 2, bytes: 300 });
  assert.deepEqual(prune.kept, { files: 1, bytes: 50 });
  assert.deepEqual(prune.removed_days, [oldDay, midDay].sort());
  assert.deepEqual(frameFiles(testCase.framesDirectory), [recentPath]);
  assert.equal(existsSync(join(testCase.framesDirectory, oldDay)), false);
  assert.equal(existsSync(join(testCase.framesDirectory, midDay)), false);

  // The rows stay; only the pointers to deleted frames are cleared.
  const pointers = rowPointers(testCase.journalPath);
  assert.equal(pointers.size, 3, 'a prune never deletes a journal row');
  assert.deepEqual(pointers.get(oldRow.id), { file_path: null, file_size: null });
  assert.deepEqual(pointers.get(midRow.id), { file_path: null, file_size: null });
  assert.deepEqual(pointers.get(recentRow.id), { file_path: recentPath, file_size: 50 });

  const second = await pruneFrameStorage(testCase.runtime, { mode: 'retention' });
  assert.deepEqual(second.removed, { files: 0, bytes: 0 });
  assert.deepEqual(second.kept, { files: 1, bytes: 50 });
  assert.deepEqual(second.removed_days, []);
});

test('the retention cleanup floors keepFramesDays at one day', async () => {
  const testCase = freshCase({ keepFramesDays: 0 });
  const today = todayKey();
  const oldDay = shiftDayKey(today, -2);
  const now = Date.now();

  const floorPath = writeFrame(testCase, today, 'within-floor.jpg', 30, new Date(now - 2 * 60 * 60 * 1000));
  const oldPath = writeFrame(testCase, oldDay, 'old.jpg', 60, new Date(now - 26 * 60 * 60 * 1000));
  seedRow(testCase, { key: 'floor', capturedAt: now - 7_200_000, day: today, filePath: floorPath, bytes: 30 });
  seedRow(testCase, { key: 'old', capturedAt: now - 93_600_000, day: oldDay, filePath: oldPath, bytes: 60 });

  const prune = await pruneFrameStorage(testCase.runtime, { mode: 'retention' });

  assert.deepEqual(prune.removed, { files: 1, bytes: 60 });
  assert.deepEqual(prune.kept, { files: 1, bytes: 30 });
  assert.deepEqual(frameFiles(testCase.framesDirectory), [floorPath], 'today’s evidence is never deleted');
});

// ---------------------------------------------------------------------------
// Prune: all
// ---------------------------------------------------------------------------

test('the all cleanup empties the frames directory, clears every pointer, and keeps the rows', async () => {
  const testCase = freshCase();
  const today = todayKey();
  const yesterday = shiftDayKey(today, -1);
  const now = Date.now();

  const firstPath = writeFrame(testCase, today, 'first.jpg', 70);
  const secondPath = writeFrame(testCase, yesterday, 'second.jpg', 90);
  const firstRow = seedRow(testCase, { key: 'first', capturedAt: now, day: today, filePath: firstPath, bytes: 70 });
  const secondRow = seedRow(testCase, { key: 'second', capturedAt: now - 86_400_000, day: yesterday, filePath: secondPath, bytes: 90 });
  withDb(testCase.journalPath, (db) => {
    db.prepare(
      `INSERT INTO activities (source_id, source_key, start_ts, end_ts, day, title)
       VALUES ('native', 'card-1', ?, ?, ?, 'A card the cleanup must not touch')`,
    ).run(now - 600_000, now, today);
  });

  const prune = await pruneFrameStorage(testCase.runtime, { mode: 'all' });

  assert.equal(prune.mode, 'all');
  assert.deepEqual(prune.removed, { files: 2, bytes: 160 });
  assert.deepEqual(prune.kept, { files: 0, bytes: 0 });
  assert.deepEqual(prune.removed_days, [today, yesterday].sort());
  assert.deepEqual(frameFiles(testCase.framesDirectory), [], 'the frames directory is empty but still exists');
  assert.equal(existsSync(testCase.framesDirectory), true);

  const pointers = rowPointers(testCase.journalPath);
  assert.equal(pointers.size, 2);
  assert.deepEqual(pointers.get(firstRow.id), { file_path: null, file_size: null });
  assert.deepEqual(pointers.get(secondRow.id), { file_path: null, file_size: null });
  const cards = withDb(testCase.journalPath, (db) => db.prepare('SELECT count(*) AS count FROM activities').get() as { count?: unknown });
  assert.equal(Number(cards.count), 1, 'the cards the journal already had survive');

  const second = await pruneFrameStorage(testCase.runtime, { mode: 'all' });
  assert.deepEqual(second.removed, { files: 0, bytes: 0 });
  assert.deepEqual(second.kept, { files: 0, bytes: 0 });
  assert.deepEqual(second.removed_days, []);
});

test('a missing frames directory is a prune no-op that creates nothing and keeps the journal', async () => {
  const testCase = freshCase();
  const today = todayKey();
  const stalePath = join(testCase.framesDirectory, today, 'gone.jpg');
  const row = seedRow(testCase, { key: 'stale', capturedAt: Date.now(), day: today, filePath: stalePath, bytes: 12 });

  const prune = await pruneFrameStorage(testCase.runtime, { mode: 'all' });

  assert.deepEqual(prune.removed, { files: 0, bytes: 0 });
  assert.deepEqual(prune.kept, { files: 0, bytes: 0 });
  assert.deepEqual(prune.removed_days, []);
  assert.equal(existsSync(testCase.framesDirectory), false, 'the prune never creates the frames directory');
  // A stale pointer to a frame that is already gone is cleared, not an error.
  assert.deepEqual(rowPointers(testCase.journalPath).get(row.id), { file_path: null, file_size: null });
});

test('a prune with no journal and no frames directory is a complete no-op', async () => {
  const testCase = freshCase();

  const prune = await pruneFrameStorage(testCase.runtime, { mode: 'all' });

  assert.deepEqual(prune.removed, { files: 0, bytes: 0 });
  assert.deepEqual(prune.kept, { files: 0, bytes: 0 });
  assert.deepEqual(prune.removed_days, []);
  assert.equal(existsSync(testCase.framesDirectory), false);
  assert.equal(existsSync(testCase.journalPath), false, 'the prune never creates the journal');
});

// ---------------------------------------------------------------------------
// Prune: safety
// ---------------------------------------------------------------------------

test('the cleanup never follows a symlink and never deletes outside the frames directory', async () => {
  const testCase = freshCase();
  const today = todayKey();
  const outside = join(root, `outside-prune-${caseCount}`);
  mkdirSync(outside, { recursive: true });
  const secretPath = join(outside, 'recordings.jpg');
  writeFileSync(secretPath, Buffer.alloc(500, 2));

  const realPath = writeFrame(testCase, today, 'real.jpg', 20);
  const row = seedRow(testCase, { key: 'real', capturedAt: Date.now(), day: today, filePath: realPath, bytes: 20 });
  // A symlinked day directory in the frames tree, and a symlinked frame inside a
  // real day directory: both point at the app's recordings, neither is walked.
  symlinkSync(outside, join(testCase.framesDirectory, shiftDayKey(today, -1)));
  symlinkSync(secretPath, join(testCase.framesDirectory, today, 'escape.jpg'));

  const prune = await pruneFrameStorage(testCase.runtime, { mode: 'all' });

  assert.deepEqual(prune.removed, { files: 1, bytes: 20 });
  assert.equal(existsSync(secretPath), true, 'nothing outside the frames directory is ever deleted');
  assert.deepEqual(rowPointers(testCase.journalPath).get(row.id), { file_path: null, file_size: null });
  // The day directory still holds the symlink, so it is not reported as removed.
  assert.deepEqual(prune.removed_days, []);
  assert.equal(existsSync(join(testCase.framesDirectory, today, 'escape.jpg')), true, 'a symlink is left in place');
});

test('a broken frames path fails the cleanup instead of reporting a false success', async () => {
  const testCase = freshCase();
  // The config says this directory exists, but it is a regular file.
  writeFileSync(testCase.framesDirectory, 'not a directory');

  await assert.rejects(
    pruneFrameStorage(testCase.runtime, { mode: 'all' }),
    (error: unknown) => isDayflowError(error) && error.code === 'database_error',
  );
  assert.equal(existsSync(testCase.framesDirectory), true);
});

test('an unknown prune mode is invalid input and deletes nothing', async () => {
  const testCase = freshCase();
  const today = todayKey();
  const path = writeFrame(testCase, today, 'frame.jpg', 15);

  await assert.rejects(
    pruneFrameStorage(testCase.runtime, { mode: 'nonsense' as never }),
    (error: unknown) => isDayflowError(error) && error.code === 'invalid_input',
  );
  assert.equal(existsSync(path), true);
});

test('a Dayflow-profile cleanup still clears the owned journal pointers', async () => {
  const testCase = freshCase({}, { dayflow: true });
  const today = todayKey();
  const path = writeFrame(testCase, today, 'frame.jpg', 11);
  const row = seedRow(testCase, { key: 'native-1', capturedAt: Date.now(), day: today, filePath: path, bytes: 11 });

  const prune = await pruneFrameStorage(testCase.runtime, { mode: 'all' });

  assert.deepEqual(prune.removed, { files: 1, bytes: 11 });
  // The frames are the plugin's whatever backend reads the timeline, so their
  // rows lose the pointer; the app's own database is never opened.
  assert.deepEqual(rowPointers(testCase.journalPath).get(row.id), { file_path: null, file_size: null });
  assert.equal(existsSync('/nonexistent/dayflow/chunks.sqlite'), false);
});

// A helper so the day labels in this file cannot drift from the 04:00 boundary.
test('the storage cases use the 04:00 day boundary', () => {
  assert.equal(formatDayKey(dayWindowContaining(new Date()).start), todayKey());
});
