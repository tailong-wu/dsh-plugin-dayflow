/**
 * Read-only media serving for the panel's card quick look.
 *
 * Three kinds share the one route: `video` reads the Dayflow Mac app's
 * recordings directory (`~/Library/Application Support/Dayflow/recordings`,
 * read-only), `frame` reads the plugin's own frames directory, and
 * `native_video` reads the plugin's own recorded video segments
 * (`<journal dir>/videos`, the recorder's output). All three are contained by
 * real path, so a relative-looking path, a `..`, a symlink, or an absolute path
 * can never reach a file outside its own directory. A Range request answers
 * `206` with a `Content-Range`, so an mp4 seeks without a full download; a
 * plain read answers `200`. Nothing here writes a file, lists a directory, or
 * opens either database — a media read is a read.
 *
 * The classification half is shared with the card quick-look builder: the same
 * extension and containment rules decide which screenshots are playable, so the
 * URLs a card advertises are exactly the ones this route will serve.
 * @module dsh-plugin-dayflow/media
 */

import { open, realpath, stat } from 'node:fs/promises';
import { extname, isAbsolute, relative, resolve, sep } from 'node:path';

import { DayflowError, isDayflowError } from './errors.js';
import { PANEL_MEDIA_PATH } from './panel-contract.js';

/**
 * One media class: the Dayflow app's screen clips, the plugin's still frames, or
 * the plugin's own recorded video segments.
 */
export type MediaKind = 'video' | 'frame' | 'native_video';

/**
 * The two directories a media read may touch.
 *
 * Injected rather than read from the host config so a test can point them at a
 * temporary tree; the panel resolves the real defaults from
 * {@link defaultRecordingsDirectory} and {@link defaultFramesDirectory}.
 */
export interface MediaDirectories {
  /** The Dayflow app's `recordings` directory; read-only to this plugin. */
  recordingsDirectory: string;
  /** The plugin's own frames directory (`<journal dir>/frames`). */
  framesDirectory: string;
  /**
   * The plugin's own videos directory (`<journal dir>/videos`), the recorder's
   * segmented output. A missing one reads as "nothing to serve", like the other
   * two roots.
   */
  videosDirectory: string;
}

/** One media file that resolved to a servable path inside its directory. */
export interface ResolvedMedia {
  /** The file's real path on disk (symlinks resolved). */
  path: string;
  /** File size in bytes. */
  size: number;
  /** Media type the extension promises. */
  contentType: string;
}

/**
 * One screenshots row classified as media: playable, inside its directory, and
 * expressed the way the media route expects to receive it.
 */
export interface ClassifiedMedia {
  /** Which directory accepted the file. */
  kind: MediaKind;
  /** Path relative to the real directory root, `/`-separated for a URL. */
  relativePath: string;
  /** File size in bytes, read from disk rather than from the row. */
  size: number;
  /** Media type the extension promises. */
  contentType: string;
}

/** One inclusive byte range of a file. */
export interface MediaByteRange {
  /** First byte, inclusive. */
  start: number;
  /** Last byte, inclusive. */
  end: number;
}

/** The raw query values and Range header one media request carries. */
export interface MediaRequest {
  /** The `kind` search parameter, verbatim. */
  kind: string | null;
  /** The `path` search parameter, verbatim. */
  path: string | null;
  /** The request's `Range` header, verbatim. */
  range?: string | null;
}

/** A range that cannot be satisfied: the answer is a `416`, never a silent full read. */
const UNSATISFIABLE_RANGE = 'unsatisfiable';

/** What {@link parseRangeHeader} answers: no range, a range, or 416. */
export type ParsedRange = MediaByteRange | typeof UNSATISFIABLE_RANGE | undefined;

/** The one video extension the app's recordings use. */
const VIDEO_EXTENSION = '.mp4';

/** Still-frame extensions and their media types, lowercase. */
const FRAME_CONTENT_TYPES: ReadonlyMap<string, string> = new Map([
  ['.jpg', 'image/jpeg'],
  ['.jpeg', 'image/jpeg'],
  ['.png', 'image/png'],
]);

/** The video media type. */
const VIDEO_CONTENT_TYPE = 'video/mp4';

/** The cache policy every media answer carries: private, never stored. */
const MEDIA_CACHE_CONTROL = 'private, max-age=0, no-store';

/**
 * The refusal for a path that resolves outside its own media directory.
 *
 * A dedicated class (rather than a `DayflowError` code) keeps the vocabulary in
 * `errors.ts` unchanged while still letting the route answer `403`: the caller
 * asked for something the route may not serve, which is not a bad argument and
 * not a missing file.
 */
export class MediaForbiddenError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'MediaForbiddenError';
  }
}

/** Whether a thrown value is the filesystem saying the path is not there. */
function isMissingPathError(error: unknown): boolean {
  const code = (error as NodeJS.ErrnoException | undefined)?.code;
  return code === 'ENOENT' || code === 'ENOTDIR';
}

/** The lowercase extension of a file path, dot included. */
function extensionOf(filePath: string): string {
  return extname(filePath).toLowerCase();
}

/**
 * The media kind a file name advertises, or `undefined` when it is not media.
 * @param filePath - an absolute path (or a bare file name).
 * @returns the class the extension belongs to, or `undefined`.
 */
export function mediaKindForPath(filePath: string): MediaKind | undefined {
  const extension = extensionOf(filePath);
  if (extension === VIDEO_EXTENSION) return 'video';
  return FRAME_CONTENT_TYPES.has(extension) ? 'frame' : undefined;
}

/**
 * The media type for one file of a kind, or `undefined` when the extension does
 * not belong to that kind.
 * @param kind - the directory class the file came from.
 * @param filePath - the file name or path.
 * @returns the media type, or `undefined`.
 */
export function mediaContentType(kind: MediaKind, filePath: string): string | undefined {
  const extension = extensionOf(filePath);
  if (kind === 'video' || kind === 'native_video') {
    return extension === VIDEO_EXTENSION ? VIDEO_CONTENT_TYPE : undefined;
  }
  return FRAME_CONTENT_TYPES.get(extension);
}

/** The directory one kind is contained to. */
function rootFor(kind: MediaKind, directories: MediaDirectories): string {
  if (kind === 'video') return directories.recordingsDirectory;
  if (kind === 'native_video') return directories.videosDirectory;
  return directories.framesDirectory;
}

/** The human name of a kind's directory, for error text. */
function rootLabel(kind: MediaKind): string {
  if (kind === 'video') return 'recordings';
  if (kind === 'native_video') return 'videos';
  return 'frames';
}

/**
 * Whether a path is inside a root, lexically.
 *
 * The lexical half of the containment check: it refuses a spelled-out escape
 * (`..`, an absolute path) before the filesystem is touched, and the real-path
 * half below refuses a symlinked ancestor.
 * @param candidate - the path to test.
 * @param root - the directory that bounds it.
 * @returns whether the candidate is the root itself or below it.
 */
function isInsidePath(candidate: string, root: string): boolean {
  const offset = relative(resolve(root), resolve(candidate));
  return offset === '' || (!offset.startsWith('..') && !isAbsolute(offset));
}

/** A real path, or `undefined` when it cannot be resolved (a skipped candidate). */
async function realpathOrUndefined(path: string): Promise<string | undefined> {
  try {
    return await realpath(path);
  } catch {
    return undefined;
  }
}

/** The `/`-separated path of a file relative to its real root, for a URL query. */
function portableRelative(root: string, filePath: string): string {
  const offset = relative(root, filePath);
  return sep === '/' ? offset : offset.split(sep).join('/');
}

/**
 * Classify one screenshots row as playable media, contained to its directory.
 *
 * A candidate qualifies when its extension belongs to a media kind, its real
 * path is inside that kind's real directory, and it is a regular file. Anything
 * else — a missing file, an out-of-directory path, a symlink pointing away, a
 * non-media suffix — is skipped rather than reported, because one unusable row
 * must not fail the whole card.
 * @param filePath - the row's `file_path`.
 * @param directories - the two media roots.
 * @returns the classification, or `undefined` when the file is not served.
 */
export async function classifyMediaFile(
  filePath: string,
  directories: MediaDirectories,
): Promise<ClassifiedMedia | undefined> {
  const kind = mediaKindForPath(filePath);
  if (kind === undefined) return undefined;
  const contentType = mediaContentType(kind, filePath);
  if (contentType === undefined) return undefined;
  const rootReal = await realpathOrUndefined(rootFor(kind, directories));
  if (rootReal === undefined) return undefined;
  const fileReal = await realpathOrUndefined(filePath);
  if (fileReal === undefined) return undefined;
  if (!isInsidePath(fileReal, rootReal) || fileReal === rootReal) return undefined;
  let info;
  try {
    info = await stat(fileReal);
  } catch {
    return undefined;
  }
  if (!info.isFile()) return undefined;
  return { kind, relativePath: portableRelative(rootReal, fileReal), size: info.size, contentType };
}

/**
 * The same-origin URL that serves one classified segment.
 *
 * Built here, beside the route it names, so the card quick-look builder and the
 * route cannot disagree about the query shape.
 * @param kind - the segment's class.
 * @param relativePath - path relative to the class's directory.
 * @returns the relative URL under {@link PANEL_MEDIA_PATH}.
 */
export function mediaUrlFor(kind: MediaKind, relativePath: string): string {
  const params = new URLSearchParams();
  params.set('kind', kind);
  params.set('path', relativePath);
  return `${PANEL_MEDIA_PATH}?${params.toString()}`;
}

/**
 * Read one media kind from an untrusted query value.
 * @param value - the raw `kind` parameter.
 * @returns the accepted kind.
 * @throws `invalid_input` for any other value.
 */
export function parseMediaKind(value: string | null): MediaKind {
  if (value === 'video' || value === 'frame' || value === 'native_video') return value;
  throw new DayflowError(
    'A media request needs kind=video, kind=frame, or kind=native_video.',
    'invalid_input',
  );
}

/**
 * Resolve one media request to a servable file.
 *
 * The relative path is resolved inside the kind's directory, then contained
 * twice: lexically against the configured root (refusing `..` and absolute
 * paths) and by real path against the root's real path (refusing a symlink out
 * of the directory). A missing root or file is `not_found`; an escape is a
 * {@link MediaForbiddenError}; a file whose extension does not belong to the
 * kind is `not_found`, because it is not a media file this route serves.
 * @param kind - `video`, `frame`, or `native_video`.
 * @param relativePath - the `path` query value.
 * @param directories - the two media roots.
 * @returns the resolved file, its size, and its media type.
 */
export async function resolveMediaFile(
  kind: MediaKind,
  relativePath: string,
  directories: MediaDirectories,
): Promise<ResolvedMedia> {
  if (relativePath.trim() === '') {
    throw new DayflowError('A media request needs a non-empty relative path.', 'invalid_input');
  }
  const root = rootFor(kind, directories);
  const candidate = resolve(root, relativePath);
  if (!isInsidePath(candidate, root)) {
    throw new MediaForbiddenError(`The media path must stay inside the ${rootLabel(kind)} directory.`);
  }
  let rootReal: string;
  try {
    rootReal = await realpath(root);
  } catch (error) {
    if (isMissingPathError(error)) {
      throw new DayflowError(`No ${rootLabel(kind)} directory is configured on this Mac.`, 'not_found');
    }
    throw error;
  }
  let fileReal: string;
  try {
    fileReal = await realpath(candidate);
  } catch (error) {
    if (isMissingPathError(error)) throw new DayflowError(`No media file at ${relativePath}.`, 'not_found');
    throw error;
  }
  if (!isInsidePath(fileReal, rootReal)) {
    throw new MediaForbiddenError(`The media path must stay inside the ${rootLabel(kind)} directory.`);
  }
  const contentType = mediaContentType(kind, fileReal);
  if (contentType === undefined) {
    throw new DayflowError(
      `${relativePath} is not a ${kind === 'video' ? 'video' : 'frame'} file.`,
      'not_found',
    );
  }
  let info;
  try {
    info = await stat(fileReal);
  } catch (error) {
    if (isMissingPathError(error)) throw new DayflowError(`No media file at ${relativePath}.`, 'not_found');
    throw error;
  }
  if (!info.isFile()) throw new DayflowError(`${relativePath} is not a file.`, 'not_found');
  return { path: fileReal, size: info.size, contentType };
}

/**
 * Parse one `Range` header against a file size.
 *
 * Only a single `bytes` range is honoured; a malformed header, a multi-range
 * request, or a backwards range is ignored (the caller answers `200` with the
 * whole file, as HTTP allows). A syntactically valid range that lies entirely
 * past the end answers {@link UNSATISFIABLE_RANGE}, so the caller can return a
 * truthful `416` instead of a misleading full read.
 * @param value - the raw header, or `null`.
 * @param size - the file size in bytes.
 * @returns `undefined` (serve all), a clamped inclusive range, or `unsatisfiable`.
 */
export function parseRangeHeader(value: string | null | undefined, size: number): ParsedRange {
  const header = value?.trim();
  if (header === undefined || header === '') return undefined;
  const match = /^bytes=(\d*)-(\d*)$/.exec(header);
  if (match === null) return undefined;
  const [, firstText, lastText] = match;
  if (firstText === '' && lastText === '') return undefined;
  if (size === 0) return UNSATISFIABLE_RANGE;
  if (firstText === '') {
    // A suffix range counts back from the end: `bytes=-500`.
    const suffix = Number(lastText);
    if (!Number.isSafeInteger(suffix) || suffix <= 0) return UNSATISFIABLE_RANGE;
    return { start: Math.max(0, size - suffix), end: size - 1 };
  }
  const start = Number(firstText);
  if (!Number.isSafeInteger(start)) return undefined;
  // A valid range that starts past the end cannot be satisfied.
  if (start >= size) return UNSATISFIABLE_RANGE;
  const end = lastText === '' ? size - 1 : Number(lastText);
  if (!Number.isSafeInteger(end)) return undefined;
  // A last byte before the first byte is a malformed range: ignore the header.
  if (end < start) return undefined;
  // An over-long end is clamped to the file.
  return { start, end: Math.min(end, size - 1) };
}

/**
 * Read one inclusive slice of a file without loading the whole thing.
 * @param path - the file to read.
 * @param start - first byte, inclusive.
 * @param end - last byte, inclusive.
 * @returns the bytes read; a file that shrank is returned as it is.
 */
async function readSlice(path: string, start: number, end: number): Promise<ArrayBuffer> {
  const length = end < start ? 0 : end - start + 1;
  if (length === 0) return new ArrayBuffer(0);
  const handle = await open(path, 'r');
  try {
    const buffer = new ArrayBuffer(length);
    const { bytesRead } = await handle.read(new Uint8Array(buffer), 0, length, start);
    return bytesRead >= length ? buffer : buffer.slice(0, bytesRead);
  } finally {
    await handle.close();
  }
}

/** A JSON error body, the shape every panel route answers failures with. */
function mediaErrorResponse(error: unknown, status: number, extraHeaders: Record<string, string> = {}): Response {
  const message = error instanceof Error ? error.message : String(error);
  return new Response(JSON.stringify({ error: message }), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      ...extraHeaders,
    },
  });
}

/** Map a media failure onto the status the panel can explain. */
function mediaFailure(error: unknown): Response {
  if (error instanceof MediaForbiddenError) return mediaErrorResponse(error, 403);
  if (isDayflowError(error)) {
    const status = error.code === 'invalid_input' ? 400 : error.code === 'not_found' ? 404 : 500;
    return mediaErrorResponse(error, status);
  }
  return mediaErrorResponse(error, 500);
}

/**
 * Answer one `GET /api/dayflow/media` request with file bytes.
 *
 * A plain read answers `200` with the whole file and its media type; a Range
 * read answers `206` with `Content-Range` and just that slice; an unsatisfiable
 * range answers `416` with `Content-Range: bytes *\/size`. Every answer is
 * `private, no-store`, carries `Accept-Ranges: bytes`, and never lists a
 * directory or writes a file. The failure statuses are `400` for an unknown
 * kind or a missing path, `403` for a path that escapes its directory (by
 * spelling or by symlink), and `404` for a missing root, file, or non-media
 * suffix.
 * @param directories - the two media roots.
 * @param request - the raw query values and Range header.
 * @returns the HTTP answer.
 */
export async function serveMediaFile(
  directories: MediaDirectories,
  request: MediaRequest,
): Promise<Response> {
  try {
    const kind = parseMediaKind(request.kind);
    if (request.path === null) {
      throw new DayflowError('A media request needs a relative path.', 'invalid_input');
    }
    const resolved = await resolveMediaFile(kind, request.path, directories);
    const range = parseRangeHeader(request.range, resolved.size);
    const headers: Record<string, string> = {
      'content-type': resolved.contentType,
      'accept-ranges': 'bytes',
      'cache-control': MEDIA_CACHE_CONTROL,
      'x-content-type-options': 'nosniff',
    };
    if (range === UNSATISFIABLE_RANGE) {
      return mediaErrorResponse(
        new DayflowError(`The requested byte range is past the end of ${request.path}.`, 'invalid_input'),
        416,
        { 'content-range': `bytes */${String(resolved.size)}`, 'accept-ranges': 'bytes' },
      );
    }
    if (range === undefined) {
      const bytes = await readSlice(resolved.path, 0, resolved.size - 1);
      headers['content-length'] = String(resolved.size);
      return new Response(bytes, { status: 200, headers });
    }
    const bytes = await readSlice(resolved.path, range.start, range.end);
    headers['content-range'] = `bytes ${String(range.start)}-${String(range.end)}/${String(resolved.size)}`;
    headers['content-length'] = String(range.end - range.start + 1);
    return new Response(bytes, { status: 206, headers });
  } catch (error) {
    return mediaFailure(error);
  }
}
