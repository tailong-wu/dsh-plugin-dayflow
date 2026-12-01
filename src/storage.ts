/**
 * The plugin's own storage: what it is using, and how to reclaim it.
 *
 * The read and the cleanup cover both media roots beside the journal: the frame
 * files under `<journal dir>/frames` and the native video segments under
 * `<journal dir>/videos`, each exposed by one shared `default*Directory` helper
 * so the writer, the quick look, and this module cannot disagree about where
 * they are. The read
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
import { basename, isAbsolute, join, relative, resolve } from 'node:path';
import type { DatabaseSync } from 'node:sqlite';

import { countScreenshotsForDay, readCaptureState } from './capture/state.js';
import type { ResolvedConfig } from './config.js';
import { dayWindowContaining } from './day.js';
import { DayflowError } from './errors.js';
import { withJournal, withJournalWrite } from './journal.js';
import { defaultFramesDirectory, defaultVideosDirectory } from './paths.js';
import type {
  PanelStorage,
  PanelStoragePrune,
  PanelStoragePruneCount,
  PanelStoragePruneMode,
  PanelStoragePruneTarget,
} from './panel-contract.js';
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

/** The `capture.videoKeepDays` default, matching `config.ts`. */
const DEFAULT_VIDEO_KEEP_DAYS = 7;

/** A finalized native segment's name: two 13-digit epoch-millisecond instants. */
const FINALIZED_SEGMENT_NAME = /^(\d{13})-(\d{13})\.mp4$/;

/** A timestamp at or above this cannot be seconds; treat it as milliseconds. */
const EPOCH_MILLISECONDS_FLOOR = 100_000_000_000;

/** The largest number of row ids one `UPDATE … IN (…)` statement addresses. */
const SCREENSHOT_ID_CHUNK = 500;

/** One regular file the walk found, with the stat the read needs anyway. */
interface WalkedFile {
  /** Path under the media root, as the walk spelled it. */
  path: string;
  /** File size in bytes. */
  bytes: number;
  /** Modification time in epoch milliseconds, the engine's retention clock. */
  mtimeMs: number;
}

/** One directory the walk found, with its depth below the media root. */
interface WalkedDirectory {
  /** Path under the media root, as the walk spelled it. */
  path: string;
  /** The entry name, used for the day list a cleanup reports. */
  name: string;
  /** 1 for a per-day directory the engine wrote, deeper for a nested one. */
  depth: number;
}

/** Everything a walk of one media root found, without reading a file. */
interface WalkedTree {
  /** Whether the root exists; a missing one reads as zeros. */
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

/** An empty journal side: a missing journal, or a profile that reads Dayflow. */
function emptyJournalStorage(): JournalStorageRead {
  return { nativeRows: 0, rowsWithFiles: 0, capturedAtByPath: new Map(), framesToday: 0 };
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
  return new DayflowError(`The plugin storage could not ${action}: ${message}`, 'database_error', {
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

/** Walk one directory below a media root, collecting files and directories. */
async function walkDirectory(
  directory: string,
  depth: number,
  walked: WalkedTree,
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
    // symlink out of the media root, so nothing outside it is counted or
    // deleted, and no file's contents are ever read.
  }
}

/** Walk one media root, tolerating only a missing root. */
async function walkRoot(directory: string): Promise<WalkedTree> {
  let entries: Dirent[];
  try {
    entries = await readdir(directory, { withFileTypes: true });
  } catch (error) {
    if (isMissingPathError(error)) {
      return { exists: false, files: [], directories: [], dayDirectories: [] };
    }
    throw storageFailure(`read ${directory}`, error);
  }
  const walked: WalkedTree = { exists: true, files: [], directories: [], dayDirectories: [] };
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
 * Read the start instant a finalized segment's file name carries.
 *
 * A segment is named `<startMs>-<endMs>.mp4`, two 13-digit epoch-millisecond
 * integers, so the file name is the time source and no journal row is needed.
 * Anything else (an in-progress temporary file, an unrelated file) is not a
 * finalized segment and answers `undefined`.
 * @param name - the file's base name.
 * @returns the start instant in epoch milliseconds, or `undefined`.
 */
function finalizedSegmentStart(name: string): number | undefined {
  const match = FINALIZED_SEGMENT_NAME.exec(name);
  if (match === null) return undefined;
  const startMs = Number(match[1]);
  return Number.isSafeInteger(startMs) && startMs > 0 ? startMs : undefined;
}

/**
 * The instant one video file is aged by for retention and read-out.
 *
 * A finalized segment's start time is its own name; any other file (a crashed
 * temporary segment) falls back to its modification time.
 * @param file - one regular file the walk found.
 * @returns the instant in epoch milliseconds.
 */
function videoFileInstant(file: WalkedFile): number {
  return finalizedSegmentStart(basename(file.path)) ?? file.mtimeMs;
}

/** The finalized video segments among a walk's files, in walk order. */
function finalizedSegments(walked: WalkedTree): WalkedFile[] {
  return walked.files.filter((file) => finalizedSegmentStart(basename(file.path)) !== undefined);
}

/** Sum one file list's size. */
function totalBytes(files: readonly WalkedFile[]): number {
  return files.reduce((total, file) => total + file.bytes, 0);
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
 * Read what the plugin's own storage is using.
 *
 * The file side stats both media roots (never reading a frame or a segment); the
 * journal side reads the native rows. A frame's capture instant comes from its
 * native row when one exists, and from the file's own mtime otherwise, so a frame
 * written before the journal existed still has a time. A video segment is aged by
 * the start instant in its own name. Nothing here creates a file or a directory,
 * and a missing root reports zeros with `exists: false` instead of an error.
 * @param runtime - the plugin runtime.
 * @returns the storage read model.
 */
export async function readFrameStorage(runtime: ToolRuntime): Promise<PanelStorage> {
  const config = runtime.config;
  const directory = defaultFramesDirectory(config.journalPath);
  const videosDirectory = defaultVideosDirectory(config.journalPath);
  const walked = await walkRoot(directory);
  const videosWalked = await walkRoot(videosDirectory);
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

  // Only finalized segments are the plugin's video storage: a hidden temporary
  // segment is in flight (or was left by a crash) and is never served or counted.
  const segments = finalizedSegments(videosWalked);
  let videoOldest: number | undefined;
  let videoNewest: number | undefined;
  for (const file of segments) {
    const startMs = finalizedSegmentStart(basename(file.path)) as number;
    if (videoOldest === undefined || startMs < videoOldest) videoOldest = startMs;
    if (videoNewest === undefined || startMs > videoNewest) videoNewest = startMs;
  }

  const videos: NonNullable<PanelStorage['videos']> = {
    files: segments.length,
    bytes: totalBytes(segments),
    day_directories: videosWalked.dayDirectories.length,
  };
  const storage: PanelStorage = {
    directory,
    exists: walked.exists,
    videos_directory: videosDirectory,
    videos_exists: videosWalked.exists,
    frames: {
      files: walked.files.length,
      bytes,
      day_directories: walked.dayDirectories.length,
    },
    videos,
    journal: {
      native_rows: journal.nativeRows,
      rows_with_files: journal.rowsWithFiles,
    },
    retention: {
      keep_frames_days: config.capture.keepFramesDays,
      video_keep_days: config.capture.videoKeepDays ?? DEFAULT_VIDEO_KEEP_DAYS,
      retention_check_minutes: config.capture.retentionCheckMinutes ?? DEFAULT_RETENTION_CHECK_MINUTES,
    },
    frames_today: journal.framesToday,
  };
  if (oldest !== undefined) storage.oldest_captured_at = new Date(oldest).toISOString();
  if (newest !== undefined) storage.newest_captured_at = new Date(newest).toISOString();
  if (videoOldest !== undefined) videos.oldest_captured_at = new Date(videoOldest).toISOString();
  if (videoNewest !== undefined) videos.newest_captured_at = new Date(videoNewest).toISOString();
  if (journal.lastSweepAt !== undefined) {
    storage.retention.last_sweep_at = new Date(journal.lastSweepAt).toISOString();
  }
  return storage;
}

/**
 * Whether one walked entry may be deleted: inside its media root both lexically
 * and by its real path.
 *
 * The lexical check is the one that matters for a normal file; the real-path
 * check refuses an entry whose resolved target escapes the root (for example a
 * symlinked ancestor), so a cleanup can never reach the app's recordings or
 * anything else outside the plugin's own media directories.
 * @param candidate - the walked path to test.
 * @param directory - the media root the walk started from.
 * @param rootReal - the media root's real path.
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
 * How one media root's files are classified and aged for a cleanup.
 */
interface PruneRootRules {
  /** The root's human name, used in error messages: `frames` or `videos`. */
  readonly root: string;
  /** Whether a walked file is a deletion candidate at all. */
  readonly eligible: (file: WalkedFile) => boolean;
  /** The instant a candidate is aged by; the retention cutoff compares against it. */
  readonly retentionInstant: (file: WalkedFile) => number;
}

/** Frames: every file under the root is a candidate, aged by its mtime (shipped rule). */
const FRAME_PRUNE_RULES: PruneRootRules = {
  root: 'frames',
  eligible: () => true,
  retentionInstant: (file) => file.mtimeMs,
};

/** Videos: only finalized segments are candidates, aged by the start in the name. */
const VIDEO_PRUNE_RULES: PruneRootRules = {
  root: 'videos',
  eligible: (file) => finalizedSegmentStart(basename(file.path)) !== undefined,
  retentionInstant: (file) => videoFileInstant(file),
};

/** What one root's cleanup produced. */
interface PruneRootResult {
  /** Files and bytes deleted from this root. */
  readonly removed: PanelStoragePruneCount;
  /** Names of the per-day directories this cleanup emptied and removed. */
  readonly removedDays: string[];
}

/** An empty root result: a missing root is a successful no-op. */
function emptyRootResult(): PruneRootResult {
  return { removed: { files: 0, bytes: 0 }, removedDays: [] };
}

/**
 * Delete one media root's eligible files and the empty day directories.
 *
 * Files first, then the directories they emptied, deepest first. The retention
 * mode deletes a candidate whose retention instant predates `max(keepDays, 1)`
 * days (the engine's own floor, so today's evidence can never be deleted); the
 * `all` mode deletes every eligible file. A missing root is a successful no-op
 * that creates nothing, a root that is not a directory is a failure rather than a
 * false success, and a file that is already gone is not a failure.
 * @param directory - the media root.
 * @param mode - `retention` or `all`.
 * @param keepDays - the configured retention, floored by the one-day rule.
 * @param rules - how this root classifies and ages its files.
 * @returns what was removed and the day directories removed.
 */
async function pruneRoot(
  directory: string,
  mode: PanelStoragePruneMode,
  keepDays: number,
  rules: PruneRootRules,
): Promise<PruneRootResult> {
  let info;
  try {
    info = await stat(directory);
  } catch (error) {
    if (isMissingPathError(error)) return emptyRootResult();
    throw storageFailure(`read ${directory}`, error);
  }
  if (!info.isDirectory()) {
    // A regular file where the media root belongs is not a no-op: deleting
    // nothing while reporting success would hide a broken profile.
    throw new DayflowError(
      `The ${rules.root} path is not a directory, so nothing was deleted: ${directory}`,
      'database_error',
    );
  }

  let rootReal: string;
  try {
    rootReal = await realpath(directory);
  } catch (error) {
    if (isMissingPathError(error)) return emptyRootResult();
    throw storageFailure(`resolve ${directory}`, error);
  }

  const walked = await walkRoot(directory);
  const floorDays = Math.max(keepDays, MIN_RETENTION_DAYS);
  const cutoff = Date.now() - floorDays * DAY_MS;
  const removed = { files: 0, bytes: 0 };

  for (const file of walked.files) {
    if (!rules.eligible(file)) continue;
    if (mode === 'retention' && rules.retentionInstant(file) >= cutoff) continue;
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

  return { removed, removedDays };
}

/** The frame files and bytes left under the frames root (shipped total). */
async function frameTotals(directory: string): Promise<PanelStoragePruneCount> {
  const walked = await walkRoot(directory);
  return { files: walked.files.length, bytes: totalBytes(walked.files) };
}

/** The finalized video segments and bytes left under the videos root. */
async function videoTotals(directory: string): Promise<PanelStoragePruneCount> {
  const walked = await walkRoot(directory);
  const segments = finalizedSegments(walked);
  return { files: segments.length, bytes: totalBytes(segments) };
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
 * Delete stored frames and/or native video segments, clearing the journal's
 * frame pointers when the frame side ran.
 *
 * `retention` deletes files older than `max(keepDays, 1)` days — the capture
 * engine's own floor, so the cleanup can never delete today's evidence — and
 * `all` deletes every eligible file. The target defaults to `frames`, the
 * shipped behavior, so an older caller's request keeps its exact meaning;
 * `videos` walks only `<journal dir>/videos` and deletes only finalized
 * `<day>/<startMs>-<endMs>.mp4` segments (an in-flight temporary segment is never
 * a candidate, and a video has no journal row to clear); `all` runs both.
 *
 * Both roots are contained by real path, no symlink is followed, an already
 * missing file is not a failure, and a missing root is a successful no-op that
 * creates nothing. The frame rows themselves are kept: only their
 * `file_path`/`file_size` are cleared, so the day and month counts and the
 * analysis skip bookkeeping keep working.
 * @param runtime - the plugin runtime.
 * @param input - which cleanup to run and which root to target.
 * @returns what the cleanup removed and kept, in both roots.
 */
export async function pruneFrameStorage(
  runtime: ToolRuntime,
  input: { mode: PanelStoragePruneMode; target?: PanelStoragePruneTarget },
): Promise<PanelStoragePrune> {
  const mode = input.mode;
  if (mode !== 'retention' && mode !== 'all') {
    throw new DayflowError(
      "A media cleanup needs a mode of 'retention' or 'all'. Nothing was deleted.",
      'invalid_input',
    );
  }
  const target = input.target ?? 'frames';
  if (target !== 'frames' && target !== 'videos' && target !== 'all') {
    throw new DayflowError(
      "A media cleanup needs a target of 'frames', 'videos', or 'all'. Nothing was deleted.",
      'invalid_input',
    );
  }

  const config = runtime.config;
  const framesDirectory = defaultFramesDirectory(config.journalPath);
  const videosDirectory = defaultVideosDirectory(config.journalPath);
  const framesRan = target === 'frames' || target === 'all';
  const videosRan = target === 'videos' || target === 'all';

  const framesResult = framesRan
    ? await pruneRoot(framesDirectory, mode, config.capture.keepFramesDays, FRAME_PRUNE_RULES)
    : undefined;
  const videosResult = videosRan
    ? await pruneRoot(
        videosDirectory,
        mode,
        config.capture.videoKeepDays ?? DEFAULT_VIDEO_KEEP_DAYS,
        VIDEO_PRUNE_RULES,
      )
    : undefined;

  if (framesRan) clearPrunedRows(config.journalPath, framesDirectory);

  return {
    mode,
    target,
    removed: {
      files: framesResult?.removed.files ?? 0,
      bytes: framesResult?.removed.bytes ?? 0,
      videos: videosResult?.removed ?? { files: 0, bytes: 0 },
    },
    kept: {
      ...(await frameTotals(framesDirectory)),
      videos: await videoTotals(videosDirectory),
    },
    removed_days: framesResult?.removedDays ?? [],
    removed_video_days: videosResult?.removedDays ?? [],
  };
}
