/**
 * One timeline card's quick-look media: the screen clips or still frames that
 * were recorded inside the card's time range.
 *
 * The read is a join across two stores, exactly like the rest of the panel: the
 * active backend (the Dayflow app's database, or the plugin-owned journal)
 * supplies the card and its `screenshots` rows, and the files those rows point
 * at are classified against two directories. An mp4 recording inside the
 * Dayflow app's recordings directory becomes an imported video segment; an image
 * inside the plugin's own frames directory becomes a frame segment; anything
 * else (a stale pointer, a deleted file, a path that left its directory, a
 * non-media suffix) is skipped. Since 0.14.0 the plugin also lists its own
 * finalized recording segments, `<videos dir>/<day>/<startMs>-<endMs>.mp4`, and
 * keeps those whose half-open range overlaps the card: they are the record of
 * this card under this replacement.
 *
 * The winning class is `video` when any native or imported clip overlaps the
 * card, otherwise `frames`, otherwise `none`, and only its segments are
 * returned so the URLs in one answer are all playable the same way. Within the
 * video class the plugin's own recording is preferred on an owned profile (it
 * is this plugin's record) and the app's imported clips are preferred on a
 * Dayflow profile (the card is the app's, so its own clip is the truer replay);
 * a class never mixes sources, and each segment names its source.
 *
 * This module never writes: it opens the active backend read-only, stats files,
 * and builds URLs. A missing backend file, journal, or card is a `not_found`
 * answer rather than an empty one, so the panel can tell "no quick look" from
 * "this card no longer exists".
 * @module dsh-plugin-dayflow/card-media
 */

import { existsSync } from 'node:fs';
import { readdir, stat } from 'node:fs/promises';
import type { DatabaseSync } from 'node:sqlite';
import { join } from 'node:path';

import { formatIso } from './day.js';
import { DayflowError } from './errors.js';
import { classifyMediaFile, mediaUrlFor } from './media.js';
import type { ClassifiedMedia, MediaDirectories } from './media.js';
import type { PanelCardMedia, PanelCardMediaSegment } from './panel-contract.js';
import { readDatabase } from './tools/shared.js';
import type { ToolRuntime } from './tools/shared.js';

/** A timestamp at or above this cannot be seconds; treat it as milliseconds. */
const EPOCH_MILLISECONDS_FLOOR = 100_000_000_000;

/** A finalized native segment's name: two 13-digit epoch-millisecond instants. */
const FINALIZED_SEGMENT_NAME = /^(\d{13})-(\d{13})\.mp4$/;

/** One card as the media read needs it. */
interface StoredCard {
  readonly recordId: number;
  readonly startTs: number;
  readonly endTs: number;
  readonly title: string;
  /** The app's own summary URL; empty when it stored none. */
  readonly summaryUrl?: string;
}

/** One distinct screenshot file inside the card's time range. */
interface StoredScreenshot {
  /** The row's `file_path`, as stored. */
  readonly filePath: string;
  /** Epoch milliseconds of the file's first capture inside the range. */
  readonly capturedAt?: number;
}

/** The card and its screenshot rows, read on one connection. */
interface StoredCardMedia {
  readonly card: StoredCard;
  readonly screenshots: readonly StoredScreenshot[];
}

/** One candidate classified as playable, with the timestamp that ordered it. */
interface PlayableScreenshot {
  readonly media: ClassifiedMedia;
  readonly capturedAt?: number;
}

/** One finalized native video segment whose range overlaps the card. */
interface NativeSegment {
  /** Path inside the videos directory, `/<day>/<startMs>-<endMs>.mp4`. */
  readonly relativePath: string;
  /** Segment start, epoch milliseconds, from the file name. */
  readonly startMs: number;
  readonly endMs: number;
  /** File size in bytes, read from disk. */
  readonly size: number;
}

/** The video class the answer plays, and which recording it came from. */
interface ChosenVideos {
  readonly source: 'native' | 'dayflow';
  readonly segments: PanelCardMediaSegment[];
  readonly totalBytes: number;
}

/** Read one SQLite value as a finite number; some builds expose INTEGER as bigint. */
function asNumber(value: unknown): number | undefined {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'bigint') {
    const number = Number(value);
    return Number.isFinite(number) ? number : undefined;
  }
  if (typeof value === 'string' && value.trim() !== '') {
    const number = Number(value);
    return Number.isFinite(number) ? number : undefined;
  }
  return undefined;
}

/** Read one SQLite value as text. */
function asText(value: unknown): string | undefined {
  return typeof value === 'string' ? value : undefined;
}

/**
 * Read a `screenshots.captured_at` as epoch milliseconds.
 *
 * The column stores epoch seconds, but a row written by an older caller may
 * carry milliseconds; every screenshot reader distinguishes them the same way.
 * @param value - the raw column value.
 * @returns the instant in epoch milliseconds, or `undefined`.
 */
function captureInstant(value: unknown): number | undefined {
  const number = asNumber(value);
  if (number === undefined || number <= 0) return undefined;
  return number >= EPOCH_MILLISECONDS_FLOOR ? Math.floor(number) : Math.floor(number * 1000);
}

/**
 * Whether one `screenshots`-backed table carries a column.
 *
 * The owned journal's compatibility view and a current Dayflow database both
 * carry `video_summary_url`, but an older app database may not: the column is
 * selected only when it exists so a quick look never fails over an additive
 * field.
 * @param db - an open database.
 * @param table - `timeline_cards`.
 * @param column - the column to test for.
 * @returns whether the column is present.
 */
function hasColumn(db: DatabaseSync, table: string, column: string): boolean {
  const rows = db.prepare(`PRAGMA table_info(${table})`).all() as { name?: unknown }[];
  return rows.some((row) => row.name === column);
}

/**
 * Read one card by record ID from the active backend.
 * @param db - the open active backend.
 * @param recordId - the timeline card's ID.
 * @returns the card, or `undefined` when the row is missing or soft-deleted.
 */
function readStoredCard(db: DatabaseSync, recordId: number): StoredCard | undefined {
  const summaryColumn = hasColumn(db, 'timeline_cards', 'video_summary_url') ? ', video_summary_url' : '';
  const row = db
    .prepare(`SELECT id, start_ts, end_ts, title${summaryColumn} FROM timeline_cards WHERE id = ? AND is_deleted = 0`)
    .get(recordId) as Record<string, unknown> | undefined;
  if (row === undefined) return undefined;
  const id = asNumber(row.id);
  const startTs = asNumber(row.start_ts);
  const endTs = asNumber(row.end_ts);
  // A card without a usable time range has no overlap to look up; treat it as
  // absent rather than inferring a range the app never stored.
  if (id === undefined || startTs === undefined || endTs === undefined) return undefined;
  const summaryUrl = asText(row.video_summary_url)?.trim();
  return {
    recordId: Math.floor(id),
    startTs: Math.floor(startTs),
    endTs: Math.floor(endTs),
    title: asText(row.title) ?? '',
    ...(summaryUrl === undefined || summaryUrl === '' ? {} : { summaryUrl }),
  };
}

/**
 * Read the distinct screenshot files captured inside one card's range.
 *
 * A screenshot is an instant, so "inside the card" means `captured_at` within
 * `[start_ts, end_ts]` inclusive. Rows are de-duplicated by `file_path` (the
 * app may point several capture instants at one recording) and ordered by their
 * first capture instant, which is the order the quick look plays them in.
 * @param db - the open active backend.
 * @param card - the card whose range is read.
 * @returns the distinct files, in first-capture order.
 */
function readCardScreenshots(db: DatabaseSync, card: StoredCard): StoredScreenshot[] {
  const rows = db
    .prepare(
      `SELECT file_path AS file_path, MIN(captured_at) AS captured_at
         FROM screenshots
        WHERE COALESCE(is_deleted, 0) = 0
          AND file_path IS NOT NULL AND TRIM(file_path) <> ''
          AND captured_at >= ? AND captured_at <= ?
        GROUP BY file_path
        ORDER BY captured_at ASC, file_path ASC`,
    )
    .all(card.startTs, card.endTs) as Record<string, unknown>[];
  const screenshots: StoredScreenshot[] = [];
  for (const row of rows) {
    const filePath = asText(row.file_path)?.trim();
    if (filePath === undefined || filePath === '') continue;
    const capturedAt = captureInstant(row.captured_at);
    screenshots.push({ filePath, ...(capturedAt === undefined ? {} : { capturedAt }) });
  }
  return screenshots;
}

/**
 * The path the active backend reads its card and screenshots from.
 *
 * A missing backend file is `not_found` (there is no card to quick-look), not a
 * `no_data` database failure; the plugin never creates either file for a read.
 * @param runtime - the plugin runtime.
 * @returns whether the active backend's database file exists.
 */
function backendPresent(runtime: ToolRuntime): boolean {
  return existsSync(runtime.config.dayflow ? runtime.config.databasePath : runtime.config.journalPath);
}

/**
 * Read the card and its screenshot rows on one connection.
 * @param runtime - the plugin runtime.
 * @param recordId - the timeline card's ID.
 * @returns the card and its screenshot rows, or `undefined` when the card is absent.
 */
function readStoredCardMedia(runtime: ToolRuntime, recordId: number): StoredCardMedia | undefined {
  if (!backendPresent(runtime)) return undefined;
  return readDatabase(runtime, (db) => {
    const card = readStoredCard(db, recordId);
    if (card === undefined) return undefined;
    return { card, screenshots: readCardScreenshots(db, card) };
  });
}

/**
 * Classify the stored screenshot rows into playable video and frame segments.
 *
 * Rows are checked in capture order, so both classes keep the order the card
 * recorded them in. A row whose file is missing or resolves outside its
 * directory is skipped: the quick look shows what can be served, not what was
 * once recorded.
 * @param screenshots - the distinct files inside the card's range.
 * @param directories - the two media roots.
 * @returns the playable video and frame candidates, in capture order.
 */
async function classifyScreenshots(
  screenshots: readonly StoredScreenshot[],
  directories: MediaDirectories,
): Promise<{ videos: PlayableScreenshot[]; frames: PlayableScreenshot[] }> {
  const videos: PlayableScreenshot[] = [];
  const frames: PlayableScreenshot[] = [];
  for (const screenshot of screenshots) {
    const media = await classifyMediaFile(screenshot.filePath, directories);
    if (media === undefined) continue;
    const playable: PlayableScreenshot = {
      media,
      ...(screenshot.capturedAt === undefined ? {} : { capturedAt: screenshot.capturedAt }),
    };
    if (media.kind === 'video') videos.push(playable);
    else frames.push(playable);
  }
  return { videos, frames };
}

/**
 * The card's range in epoch milliseconds, as a half-open interval.
 *
 * `timeline_cards.start_ts`/`end_ts` store Unix epoch **seconds**, and a card's
 * end second is inclusive, so the end becomes `(end + 1) * 1000`: a segment
 * that ends exactly where the card starts, or starts exactly where the card
 * ends, does not overlap. A value that is already milliseconds (a row written by
 * an older caller) is accepted as milliseconds.
 * @param card - the card whose range is converted.
 * @returns the card's half-open `[startMs, endMsExclusive)` interval.
 */
function cardRangeMilliseconds(card: StoredCard): { startMs: number; endMsExclusive: number } {
  const startMs =
    card.startTs >= EPOCH_MILLISECONDS_FLOOR ? Math.floor(card.startTs) : Math.floor(card.startTs * 1000);
  const endMsExclusive =
    card.endTs >= EPOCH_MILLISECONDS_FLOOR
      ? Math.floor(card.endTs) + 1
      : Math.floor((card.endTs + 1) * 1000);
  return { startMs, endMsExclusive };
}

/**
 * List the plugin's own finalized segments that overlap one card.
 *
 * The recorder writes `<videos dir>/<day>/<startMs>-<endMs>.mp4` and renames a
 * segment into place only when its writer completed, so the name is the only
 * time source and an in-progress or crashed hidden segment never matches. A
 * missing or unreadable videos directory means "no native video", not an error;
 * a symlinked day directory or file is skipped because only real directories and
 * regular files are considered.
 * @param card - the card whose range is matched.
 * @param directories - the media roots, including the videos directory.
 * @returns the overlapping segments, earliest first.
 */
async function listNativeSegments(card: StoredCard, directories: MediaDirectories): Promise<NativeSegment[]> {
  const { startMs, endMsExclusive } = cardRangeMilliseconds(card);
  let dayEntries;
  try {
    dayEntries = await readdir(directories.videosDirectory, { withFileTypes: true });
  } catch {
    return [];
  }

  const segments: NativeSegment[] = [];
  for (const dayEntry of dayEntries) {
    if (!dayEntry.isDirectory()) continue;
    let files;
    try {
      files = await readdir(join(directories.videosDirectory, dayEntry.name), { withFileTypes: true });
    } catch {
      continue;
    }
    for (const file of files) {
      if (!file.isFile()) continue;
      const match = FINALIZED_SEGMENT_NAME.exec(file.name);
      if (match === null) continue;
      const segmentStart = Number(match[1]);
      const segmentEnd = Number(match[2]);
      if (segmentStart >= endMsExclusive || segmentEnd <= startMs) continue;
      const relativePath = `${dayEntry.name}/${file.name}`;
      let size: number;
      try {
        size = (await stat(join(directories.videosDirectory, relativePath))).size;
      } catch {
        continue;
      }
      segments.push({ relativePath, startMs: segmentStart, endMs: segmentEnd, size });
    }
  }
  segments.sort((left, right) => left.startMs - right.startMs || left.relativePath.localeCompare(right.relativePath));
  return segments;
}

/** Project one native segment into the wire shape, naming its source. */
function nativeSegment(segment: NativeSegment): PanelCardMediaSegment {
  return {
    url: mediaUrlFor('native_video', segment.relativePath),
    captured_at: formatIso(new Date(segment.startMs)),
    file_size: segment.size,
    source: 'native',
  };
}

/**
 * Project one imported playable video candidate into the wire shape.
 * @param playable - the classified file and its first capture instant.
 * @returns the segment, tagged as the app's recording.
 */
function importedVideoSegment(playable: PlayableScreenshot): PanelCardMediaSegment {
  return { ...mediaSegment(playable), source: 'dayflow' };
}

/**
 * Pick the video class one answer plays, preferring the profile's own source.
 *
 * An owned profile prefers the plugin's native recording (it is the record of
 * this card under this replacement) and falls back to the app's imported clips;
 * a Dayflow profile prefers the imported clips (the card came from the app) and
 * falls back to native. The two sources are never mixed in one answer, so every
 * URL it returns plays the same way.
 * @param native - the plugin's own overlapping segments, earliest first.
 * @param imported - the app's playable clips, in capture order.
 * @param dayflowProfile - whether the active backend is the Dayflow app's database.
 * @returns the chosen class, or `undefined` when there is no video at all.
 */
function chooseVideos(
  native: readonly NativeSegment[],
  imported: readonly PlayableScreenshot[],
  dayflowProfile: boolean,
): ChosenVideos | undefined {
  const nativeChoice =
    native.length === 0
      ? undefined
      : {
          source: 'native' as const,
          segments: native.map(nativeSegment),
          totalBytes: native.reduce((total, segment) => total + segment.size, 0),
        };
  const importedChoice =
    imported.length === 0
      ? undefined
      : {
          source: 'dayflow' as const,
          segments: imported.map(importedVideoSegment),
          totalBytes: imported.reduce((total, playable) => total + playable.media.size, 0),
        };
  if (dayflowProfile) return importedChoice ?? nativeChoice;
  return nativeChoice ?? importedChoice;
}

/**
 * Project one playable candidate into the wire shape.
 * @param playable - the classified file and its first capture instant.
 * @returns the segment, with an ISO capture instant when the row carried one.
 */
function mediaSegment(playable: PlayableScreenshot): PanelCardMediaSegment {
  const segment: PanelCardMediaSegment = {
    url: mediaUrlFor(playable.media.kind, playable.media.relativePath),
    file_size: playable.media.size,
  };
  if (playable.capturedAt !== undefined) segment.captured_at = formatIso(new Date(playable.capturedAt));
  return segment;
}

/**
 * Build one card's quick-look media answer.
 *
 * A missing card, a missing backend file, or a card whose timestamps are absent
 * answers `not_found`, so the panel can drop the card instead of showing an
 * unexplained empty quick look. A card with no servable file answers `kind:
 * 'none'` and an empty segment list: it exists, it just has nothing to show.
 * @param runtime - the plugin runtime.
 * @param recordId - the timeline card's ID.
 * @param directories - the two media roots to classify files against.
 * @returns the card's media, ready for the wire.
 */
export async function buildCardMedia(
  runtime: ToolRuntime,
  recordId: number,
  directories: MediaDirectories,
): Promise<PanelCardMedia> {
  const stored = readStoredCardMedia(runtime, recordId);
  if (stored === undefined) {
    throw new DayflowError(`No activity card with record_id ${String(recordId)}.`, 'not_found');
  }
  const { videos: importedVideos, frames } = await classifyScreenshots(stored.screenshots, directories);
  const native = await listNativeSegments(stored.card, directories);
  // Video wins over frames when both exist: a clip is the truer replay, and the
  // frame pointers beside it are the same period's stills rather than a second
  // quick look. Only the winning class reaches the wire, so every URL in the
  // answer is playable the same way.
  const chosenVideos = chooseVideos(native, importedVideos, runtime.config.dayflow);
  const kind: PanelCardMedia['kind'] =
    chosenVideos !== undefined ? 'video' : frames.length > 0 ? 'frames' : 'none';
  const segments =
    chosenVideos !== undefined ? chosenVideos.segments : frames.map(mediaSegment);
  const totalBytes =
    chosenVideos !== undefined
      ? chosenVideos.totalBytes
      : frames.reduce((total, playable) => total + playable.media.size, 0);
  const media: PanelCardMedia = {
    card: {
      record_id: stored.card.recordId,
      start_ts: stored.card.startTs,
      end_ts: stored.card.endTs,
      title: stored.card.title,
    },
    kind,
    segments,
    total_bytes: totalBytes,
  };
  if (stored.card.summaryUrl !== undefined) media.summary_url = stored.card.summaryUrl;
  return media;
}
