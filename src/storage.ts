/**
 * The plugin's own frame storage: what it is using, and how to reclaim it.
 *
 * Both operations work on `<journal dir>/frames` — the directory the capture
 * engine writes, exposed by one shared `defaultFramesDirectory` helper. The read
 * model is what the panel's Storage block renders: files and bytes on disk, the
 * days that hold them, the oldest and newest frame, the configured retention,
 * the last sweep, today's frame count, and the native screenshot rows that point
 * at the files. The prune is the one irreversible act in the panel, so it is
 * narrow: it deletes files older than `max(capture.keepFramesDays, 1)` days (the
 * engine's own floor, so it can never delete today's evidence) or every file,
 * files before empty day directories, refusing anything outside the frames
 * directory, tolerating already-missing files (a second identical run removes
 * zero), and then clearing `file_path`/`file_size` on the native rows whose
 * frames are gone. The rows themselves stay, so the day and month counts and the
 * analysis skip bookkeeping keep working.
 *
 * Neither operation creates anything that was missing: a missing frames
 * directory reads as zeros, and a missing journal reads as an empty journal
 * side. The Dayflow app's database and recordings are never touched — the prune
 * walks only the plugin's frames directory and writes only the plugin-owned
 * journal.
 * @module dsh-plugin-dayflow/storage
 */

import { existsSync } from 'node:fs';
import type { Dirent } from 'node:fs';
import { readdir, realpath, rmdir, rm, stat } from 'node:fs/promises';
import { isAbsolute, join, relative, resolve } from 'node:path';
import type { DatabaseSync } from 'node:sqlite';

import { countScreenshotsForDay, readCaptureState } from './capture/state.js';
import type { ResolvedConfig } from './config.js';
import { dayWindowContaining } from './day.js';
import { DayflowError } from './errors.js';
import { withJournal, withJournalWrite } from './journal.js';
import { defaultFramesDirectory } from './paths.js';
import type { PanelStorage, PanelStoragePrune, PanelStoragePruneMode } from './panel-contract.js';
import type { ToolRuntime } from './tools/shared.js';

/** A Dayflow day, as milliseconds; retention measures whole days. */
const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * The cleanup's own floor: one day, matching the capture engine. A profile with
 * `keepFramesDays: 0` keeps a frame no analysis job took for a day instead of
 * deleting it at once, so the button can never delete today's evidence.
 */
const MIN_RETENTION_DAYS = 1;

/** The `capture.retentionCheckMinutes` default, matching `config.ts`. */
const DEFAULT_RETENTION_CHECK_MINUTES = 60;

/** A timestamp at or above this cannot be seconds; treat it as milliseconds. */
const EPOCH_MILLISECONDS_FLOOR = 100_000_000_000;

/** The largest number of row ids one `UPDATE … IN (…)` statement addresses. */
const SCREENSHOT_ID_CHUNK = 500;

/** One frame file the walk found: wherever it takes a stat anyway. */
interface WalkedFile {
  /** Path under the frames directory, as the walk spelled it. */
  path: string;
  /** File size in bytes. */
  bytes: number;
  /** Modification time in epoch milliseconds, the engine's retention clock. */
  mtimeMs: number;
}

/** One directory the walk found, with its depth below the frames directory. */
interface WalkedDirectory {
  /** Path under the frames directory, as the walk spelled it. */
  path: string;
  /** The entry name, used for the day list a cleanup reports. */
  name: string;
  /** 1 for a per-day directory the engine wrote, deeper for a nested one. */
  depth: number;
}

/** Everything a walk of the frames directory found, without reading a frame. */
interface WalkedFrames {
  /** Whether the frames directory exists; a missing one reads as zeros. */
  exists: boolean;
  /** Every regular file under it, at any depth. */
  files: WalkedFile[];
  /** Every real directory under it, at any depth. */
  directories: WalkedDirectory[];
  /** The names of the per-day directories directly below the root. */
  dayDirectories: string[];
}

/** The journal side of the read model, before it is projected for the panel. */
interface JournalStorageRead {
  /** Live native screenshot rows, imported rows excluded. */
  nativeRows: number;
  /** Of those, the rows that still carry a frame file path. */
  rowsWithFiles: number;
  /** Frame file path (resolved) to capture instant in epoch milliseconds. */
  capturedAtByPath: Map<string, number>;
  /** Epoch milliseconds of the last retention sweep, when one has run. */
  lastSweepAt?: number;
  /** Native frames recorded in the current Dayflow day. */
  framesToday: number;
}

/** What walking the frames tree and deleting its stale files produced. */
interface PruneWalkResult {
  /** Files and bytes deleted. */
  removed: { files: number; bytes: number };
  /** Files and bytes left inside the frames directory. */
  kept: { files: number; bytes: number };
  /** Names of the per-day directories the cleanup emptied and removed. */
  removedDays: string[];
}

/** An empty journal side: a missing journal, or a profile that reads Dayflow. */
function emptyJournalStorage(): JournalStorageRead {
  return { nativeRows: 0, rowsWithFiles: 0, capturedAtByPath: new Map(), framesToday: 0 };
}

/** An empty prune result: a missing frames directory is a successful no-op. */
function emptyPruneResult(): PruneWalkResult {
  return { removed: { files: 0, bytes: 0 }, kept: { files: 0, bytes: 0 }, removedDays: [] };
}

/** Whether a thrown value is the filesystem saying the path is not there. */
function isMissingPathError(error: unknown): boolean {
  const code = (error as NodeJS.ErrnoException | undefined)?.code;
  return code === 'ENOENT' || code === 'ENOTDIR';
}

/**
 * Wrap one filesystem failure as a panel-visible `503`.
 *
 * A read or cleanup that cannot walk or delete must not crash the host: the
 * route reports it as a database-class failure, the same shape the panel already
 * explains for other storage errors, and nothing outside the frames directory
 * was a candidate anyway.
 * @param action - what was being attempted, for the message.
 * @param error - the underlying failure.
 * @returns the error to throw.
 */
function storageFailure(action: string, error: unknown): DayflowError {
  const message = error instanceof Error ? error.message : String(error);
  return new DayflowError(`The frame storage could not ${action}: ${message}`, 'database_error', {
    cause: error,
  });
}

/**
 * Whether a path is inside a root, lexically.
 *
 * This is the first of the two containment checks a deletion makes: the path
 * must spell out under the frames directory. It is lexical on purpose, so a
 * symlinked ancestor cannot be used to claim a path is inside when it is not.
 * @param candidate - the path to test.
 * @param root - the directory that bounds it.
 * @returns whether the candidate is the root itself or below it.
 */
function isInsidePath(candidate: string, root: string): boolean {
  const offset = relative(resolve(root), resolve(candidate));
  return offset === '' || (!offset.startsWith('..') && !isAbsolute(offset));
}

/**
 * Read one `screenshots.captured_at` value as epoch milliseconds.
 *
 * The column stores epoch **seconds**; a row written by an older caller may
 * carry milliseconds, which every screenshot reader distinguishes by the same
 * floor. A value that is not a positive number reads as absent.
 * @param value - the raw column value.
 * @returns the instant in epoch milliseconds, or `undefined`.
 */
function captureInstant(value: unknown): number | undefined {
  let number: number;
  if (typeof value === 'number') number = value;
  else if (typeof value === 'bigint') number = Number(value);
  else return undefined;
  if (!Number.isFinite(number) || number <= 0) return undefined;
  return number >= EPOCH_MILLISECONDS_FLOOR ? Math.floor(number) : Math.floor(number * 1000);
}

/** Stat one regular file the walk found; a file that vanished is simply absent. */
async function collectFile(path: string, files: WalkedFile[]): Promise<void> {
  try {
    const info = await stat(path);
    if (!info.isFile()) return;
    files.push({ path, bytes: info.size, mtimeMs: info.mtimeMs });
  } catch (error) {
    if (isMissingPathError(error)) return;
    throw storageFailure(`read ${path}`, error);
  }
}

/** Walk one directory below the frames root, collecting files and directories. */
async function walkDirectory(
  directory: string,
  depth: number,
  walked: WalkedFrames,
): Promise<void> {
  let entries: Dirent[];
  try {
    entries = await readdir(directory, { withFileTypes: true });
  } catch (error) {
    // A directory removed between the parent listing and this read is gone, not
    // a failure; anything else must not be silently reported as empty.
    if (isMissingPathError(error)) return;
    throw storageFailure(`read ${directory}`, error);
  }
  for (const entry of entries) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) {
      walked.directories.push({ path, name: entry.name, depth: depth + 1 });
      await walkDirectory(path, depth + 1, walked);
    } else if (entry.isFile()) {
      await collectFile(path, walked.files);
    }
    // A symlink (or any other entry type) is skipped: the walk never follows a
    // symlink out of the frames directory, so nothing outside it is counted or
    // deleted, and no frame's contents are ever read.
  }
}

/** Walk the frames directory, tolerating only a missing root. */
async function walkFrames(directory: string): Promise<WalkedFrames> {
  let entries: Dirent[];
  try {
    entries = await readdir(directory, { withFileTypes: true });
  } catch (error) {
    if (isMissingPathError(error)) {
      return { exists: false, files: [], directories: [], dayDirectories: [] };
    }
    throw storageFailure(`read ${directory}`, error);
  }
  const walked: WalkedFrames = { exists: true, files: [], directories: [], dayDirectories: [] };
  for (const entry of entries) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) {
      walked.dayDirectories.push(entry.name);
      walked.directories.push({ path, name: entry.name, depth: 1 });
      await walkDirectory(path, 1, walked);
    } else if (entry.isFile()) {
      await collectFile(path, walked.files);
    }
    // Symlinks are skipped at the root for the same reason as below it.
  }
  return walked;
}

/**
 * Read the journal side of the storage model: the plugin's native rows.
 *
 * Only the owned backend and only the owned journal: imported Dayflow screenshot
 * rows are the app's storage, not the plugin's, and the source filter excludes
 * them even when a migration left them behind. A missing journal reads as zeros
 * and is never created — the probe is a read.
 * @param config - the resolved plugin config.
 * @returns the native row counts, their frame times, the last sweep, and today's
 * frame count.
 */
function readJournalStorage(config: ResolvedConfig): JournalStorageRead {
  const empty = emptyJournalStorage();
  // A Dayflow profile keeps its timeline in the app; the storage model describes
  // the plugin's own native rows in the owned journal, so that side is empty
  // there without opening either database.
  if (config.dayflow) return empty;
  const journalPath = config.journalPath;
  if (!existsSync(journalPath)) return empty;

  return withJournal(journalPath, (db) => {
    const rows = db
      .prepare(
        `SELECT file_path, captured_at FROM screenshots
          WHERE source_id = 'native' AND COALESCE(is_deleted, 0) = 0`,
      )
      .all() as { file_path?: unknown; captured_at?: unknown }[];

    const read = emptyJournalStorage();
    for (const row of rows) {
      read.nativeRows += 1;
      const filePath = typeof row.file_path === 'string' ? row.file_path.trim() : '';
      if (filePath === '') continue;
      read.rowsWithFiles += 1;
      const capturedAt = captureInstant(row.captured_at);
      if (capturedAt !== undefined) read.capturedAtByPath.set(resolve(filePath), capturedAt);
    }
    const state = readCaptureState(db);
    if (state.lastSweepAt !== undefined) read.lastSweepAt = state.lastSweepAt;
    read.framesToday = countScreenshotsForDay(db, dayWindowContaining(new Date()).dayKey);
    return read;
  });
}

/**
 * Read what the plugin's own frame storage is using.
 *
 * The file side stats the frames directory (never reading a frame); the journal
 * side reads the native rows. A file's capture instant comes from its native row
 * when one exists, and from the file's own mtime otherwise, so a frame written
 * before the journal existed still has a time. Nothing here creates a file or a
 * directory, and a missing frames directory reports zeros with `exists: false`
 * instead of an error.
 * @param runtime - the plugin runtime.
 * @returns the storage read model.
 */
export async function readFrameStorage(runtime: ToolRuntime): Promise<PanelStorage> {
  const config = runtime.config;
  const directory = defaultFramesDirectory(config.journalPath);
  const walked = await walkFrames(directory);
  const journal = readJournalStorage(config);

  let bytes = 0;
  let oldest: number | undefined;
  let newest: number | undefined;
  for (const file of walked.files) {
    bytes += file.bytes;
    const capturedAt = journal.capturedAtByPath.get(resolve(file.path)) ?? file.mtimeMs;
    if (oldest === undefined || capturedAt < oldest) oldest = capturedAt;
    if (newest === undefined || capturedAt > newest) newest = capturedAt;
  }

  const storage: PanelStorage = {
    directory,
    exists: walked.exists,
    frames: {
      files: walked.files.length,
      bytes,
      day_directories: walked.dayDirectories.length,
    },
    journal: {
      native_rows: journal.nativeRows,
      rows_with_files: journal.rowsWithFiles,
    },
    retention: {
      keep_frames_days: config.capture.keepFramesDays,
      retention_check_minutes: config.capture.retentionCheckMinutes ?? DEFAULT_RETENTION_CHECK_MINUTES,
    },
    frames_today: journal.framesToday,
  };
  if (oldest !== undefined) storage.oldest_captured_at = new Date(oldest).toISOString();
  if (newest !== undefined) storage.newest_captured_at = new Date(newest).toISOString();
  if (journal.lastSweepAt !== undefined) {
    storage.retention.last_sweep_at = new Date(journal.lastSweepAt).toISOString();
  }
  return storage;
}

/**
 * Whether one walked entry may be deleted: inside the frames directory both
 * lexically and by its real path.
 *
 * The lexical check is the one that matters for a normal file; the real-path
 * check refuses an entry whose resolved target escapes the frames directory (for
 * example a symlinked ancestor), so a cleanup can never reach the app's
 * recordings or anything else outside the plugin's frames.
 * @param candidate - the walked path to test.
 * @param directory - the frames directory the walk started from.
 * @param rootReal - the frames directory's real path.
 * @returns whether the candidate is a safe deletion target.
 */
async function isRemovable(candidate: string, directory: string, rootReal: string): Promise<boolean> {
  if (!isInsidePath(candidate, directory)) return false;
  try {
    return isInsidePath(await realpath(candidate), rootReal);
  } catch (error) {
    if (isMissingPathError(error)) return false;
    throw storageFailure(`resolve ${candidate}`, error);
  }
}

/**
 * Delete frame files and empty day directories under the frames directory.
 *
 * Files first, then the directories they emptied, deepest first. The retention
 * mode uses the engine's own clock: a file survives when its mtime is at or after
 * the cutoff, and the floor is {@link MIN_RETENTION_DAYS} day. The `all` mode
 * deletes every file. A missing frames directory is a successful no-op that
 * creates nothing, and a file that is already gone is not a failure.
 * @param directory - the frames directory.
 * @param mode - `retention` or `all`.
 * @param keepFramesDays - the configured retention, floored by the engine rule.
 * @returns what was removed, what was kept, and the day directories removed.
 */
async function pruneFrames(
  directory: string,
  mode: PanelStoragePruneMode,
  keepFramesDays: number,
): Promise<PruneWalkResult> {
  let info;
  try {
    info = await stat(directory);
  } catch (error) {
    if (isMissingPathError(error)) return emptyPruneResult();
    throw storageFailure(`read ${directory}`, error);
  }
  if (!info.isDirectory()) {
    // A regular file where the frames directory belongs is not a no-op: deleting
    // nothing while reporting success would hide a broken profile.
    throw new DayflowError(
      `The frames path is not a directory, so nothing was deleted: ${directory}`,
      'database_error',
    );
  }

  let rootReal: string;
  try {
    rootReal = await realpath(directory);
  } catch (error) {
    if (isMissingPathError(error)) return emptyPruneResult();
    throw storageFailure(`resolve ${directory}`, error);
  }

  const walked = await walkFrames(directory);
  const keepDays = Math.max(keepFramesDays, MIN_RETENTION_DAYS);
  const cutoff = Date.now() - keepDays * DAY_MS;
  const removed = { files: 0, bytes: 0 };
  const totalBytes = walked.files.reduce((total, file) => total + file.bytes, 0);

  for (const file of walked.files) {
    if (mode === 'retention' && file.mtimeMs >= cutoff) continue;
    if (!(await isRemovable(file.path, directory, rootReal))) continue;
    try {
      await rm(file.path, { force: true });
    } catch (error) {
      // Already gone counts as removed by someone else, not as a failure.
      if (isMissingPathError(error)) continue;
      throw storageFailure(`delete ${file.path}`, error);
    }
    removed.files += 1;
    removed.bytes += file.bytes;
  }

  // Deepest directories first, so a day directory left empty by the file pass is
  // removed even when it had nested directories of its own. A directory that
  // still holds a kept (or concurrent) file stays: only empty ones are removed.
  const removedDays: string[] = [];
  const deepestFirst = [...walked.directories].sort((left, right) => right.depth - left.depth);
  for (const entry of deepestFirst) {
    if (!(await isRemovable(entry.path, directory, rootReal))) continue;
    try {
      await rmdir(entry.path);
    } catch {
      // Non-empty, already gone, or not removable: the directory stays, which
      // is cosmetic. The files are what a cleanup promises to delete.
      continue;
    }
    if (entry.depth === 1) removedDays.push(entry.name);
  }
  removedDays.sort();

  return {
    removed,
    kept: { files: walked.files.length - removed.files, bytes: totalBytes - removed.bytes },
    removedDays,
  };
}

/**
 * Clear the frame pointer on the native rows whose frames a cleanup just deleted.
 *
 * The row, its source key, and its captured time stay: the day and month counts
 * and the analysis skip bookkeeping read them. Only `file_path`/`file_size` are
 * cleared, and only on a native row whose path is inside the frames directory and
 * whose file is now gone, so imported rows, rows pointing elsewhere, and retained
 * frames are untouched. A missing journal is skipped without creating one.
 * @param journalPath - the plugin-owned journal.
 * @param directory - the frames directory the cleanup emptied.
 */
function clearPrunedRows(journalPath: string, directory: string): void {
  if (!existsSync(journalPath)) return;
  try {
    withJournalWrite(journalPath, (db) => {
      const ids = matchingPrunedRowIds(db, directory);
      for (let start = 0; start < ids.length; start += SCREENSHOT_ID_CHUNK) {
        const chunk = ids.slice(start, start + SCREENSHOT_ID_CHUNK);
        const placeholders = chunk.map(() => '?').join(', ');
        db.prepare(
          `UPDATE screenshots SET file_path = NULL, file_size = NULL
            WHERE source_id = 'native' AND id IN (${placeholders})`,
        ).run(...chunk);
      }
    });
  } catch (error) {
    if (error instanceof DayflowError) throw error;
    throw storageFailure('update the owned journal', error);
  }
}

/**
 * The native row ids a cleanup must clear: frame path inside the frames
 * directory, file gone.
 * @param db - an open, migrated journal connection.
 * @param directory - the frames directory the cleanup emptied.
 * @returns the row ids to clear.
 */
function matchingPrunedRowIds(db: DatabaseSync, directory: string): number[] {
  const rows = db
    .prepare(
      `SELECT id, file_path FROM screenshots
        WHERE source_id = 'native' AND COALESCE(is_deleted, 0) = 0
          AND file_path IS NOT NULL AND TRIM(file_path) <> ''`,
    )
    .all() as { id?: unknown; file_path?: unknown }[];

  const ids: number[] = [];
  for (const row of rows) {
    const filePath = typeof row.file_path === 'string' ? row.file_path : '';
    if (filePath === '' || !isInsidePath(filePath, directory)) continue;
    if (existsSync(resolve(filePath))) continue;
    const id = typeof row.id === 'number' ? row.id : Number(row.id);
    if (!Number.isSafeInteger(id) || id <= 0) continue;
    ids.push(id);
  }
  return ids;
}

/**
 * Delete stored frames and clear the journal's pointers to them.
 *
 * `retention` deletes files older than `max(capture.keepFramesDays, 1)` days —
 * the capture engine's own floor, so the cleanup can never delete today's
 * evidence — and `all` deletes every file under the frames directory. Both walk
 * only `<journal dir>/frames`, never follow a symlink, refuse a path outside it,
 * and tolerate already-missing files, so a second identical run removes zero.
 * Then the owned journal's matching native rows lose `file_path`/`file_size`;
 * the rows themselves are kept. A missing frames directory is a successful no-op
 * that creates nothing.
 * @param runtime - the plugin runtime.
 * @param input - which cleanup to run.
 * @returns what the cleanup removed and kept.
 */
export async function pruneFrameStorage(
  runtime: ToolRuntime,
  input: { mode: PanelStoragePruneMode },
): Promise<PanelStoragePrune> {
  const mode = input.mode;
  if (mode !== 'retention' && mode !== 'all') {
    throw new DayflowError(
      "A frame cleanup needs a mode of 'retention' or 'all'. Nothing was deleted.",
      'invalid_input',
    );
  }
  const directory = defaultFramesDirectory(runtime.config.journalPath);
  const result = await pruneFrames(directory, mode, runtime.config.capture.keepFramesDays);
  clearPrunedRows(runtime.config.journalPath, directory);
  return {
    mode,
    removed: result.removed,
    kept: result.kept,
    removed_days: result.removedDays,
  };
}
