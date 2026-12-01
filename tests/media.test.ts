/**
 * The panel's read-only media service: extension classification, real-path
 * containment, single-range parsing, and the byte answers the card quick look's
 * URLs point at.
 *
 * Everything here runs against a temporary tree: the tests never read the real
 * Dayflow recordings, the real frames directory, or either database.
 */
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { after, test } from 'node:test';

import { DayflowError } from '../src/errors.js';
import {
  MediaForbiddenError,
  classifyMediaFile,
  mediaContentType,
  mediaKindForPath,
  mediaUrlFor,
  parseMediaKind,
  parseRangeHeader,
  resolveMediaFile,
  serveMediaFile,
} from '../src/media.js';
import type { MediaDirectories } from '../src/media.js';
import { PANEL_MEDIA_PATH } from '../src/panel-contract.js';

/** The shared disposable root; each case gets its own media roots. */
const casesDirectory = mkdtempSync(join(tmpdir(), 'dsh-dayflow-media-'));
after(() => {
  rmSync(casesDirectory, { recursive: true, force: true });
});

let caseCounter = 0;

/** One media case: the three roots, plus the directories for direct file writes. */
interface MediaCase {
  /** The case's own temporary directory. */
  readonly root: string;
  /** The injected media roots. */
  readonly directories: MediaDirectories;
  /** The recordings directory the `video` kind reads. */
  readonly recordings: string;
  /** The frames directory the `frame` kind reads. */
  readonly frames: string;
  /** The plugin's own videos directory the `native_video` kind reads. */
  readonly videos: string;
}

/** A fresh recordings/frames/videos trio, so no case can see another's files. */
function mediaCase(label: string): MediaCase {
  caseCounter += 1;
  const root = join(casesDirectory, `${label}-${String(caseCounter)}`);
  const recordings = join(root, 'recordings');
  const frames = join(root, 'frames');
  const videos = join(root, 'videos');
  mkdirSync(recordings, { recursive: true });
  mkdirSync(frames, { recursive: true });
  mkdirSync(videos, { recursive: true });
  return {
    root,
    directories: { recordingsDirectory: recordings, framesDirectory: frames, videosDirectory: videos },
    recordings,
    frames,
    videos,
  };
}

/** Write one file (creating parent directories) and return its path. */
function writeFile(path: string, bytes: readonly number[] | string): string {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, typeof bytes === 'string' ? bytes : Buffer.from(bytes));
  return path;
}

/** A response body as a Buffer, for byte assertions. */
async function bodyOf(response: Response): Promise<Buffer> {
  return Buffer.from(await response.arrayBuffer());
}

/** A JSON error body. */
async function errorOf(response: Response): Promise<string> {
  const body = (await response.json()) as { error?: unknown };
  return typeof body.error === 'string' ? body.error : '';
}

/** Whether a thrown value is the media service's forbidden-path refusal. */
function isForbidden(error: unknown): boolean {
  return error instanceof MediaForbiddenError;
}

/** Whether a thrown value is a Dayflow failure carrying a code. */
function hasCode(error: unknown, code: DayflowError['code']): boolean {
  return error instanceof DayflowError && error.code === code;
}

// ---------------------------------------------------------------------------
// Classification: what may be served, and from which directory
// ---------------------------------------------------------------------------

test('a media kind comes from the file suffix, never from the row', () => {
  assert.equal(mediaKindForPath('/x/clip.mp4'), 'video');
  assert.equal(mediaKindForPath('/x/CLIP.MP4'), 'video');
  assert.equal(mediaKindForPath('/x/frame.jpg'), 'frame');
  assert.equal(mediaKindForPath('/x/frame.jpeg'), 'frame');
  assert.equal(mediaKindForPath('/x/frame.PNG'), 'frame');
  // A still the app cannot decode from its suffix, and a clip container the
  // plugin does not serve, are both skipped rather than guessed.
  assert.equal(mediaKindForPath('/x/frame.webp'), undefined);
  assert.equal(mediaKindForPath('/x/clip.mov'), undefined);
  assert.equal(mediaKindForPath('/x/notes.txt'), undefined);
  assert.equal(mediaKindForPath('/x/clip'), undefined);
});

test('a content type means something only inside its own kind', () => {
  assert.equal(mediaContentType('video', '/x/clip.mp4'), 'video/mp4');
  assert.equal(mediaContentType('native_video', '/x/1700000000000-1700000060000.mp4'), 'video/mp4');
  assert.equal(mediaContentType('native_video', '/x/frame.jpg'), undefined);
  assert.equal(mediaContentType('frame', '/x/frame.jpg'), 'image/jpeg');
  assert.equal(mediaContentType('frame', '/x/frame.jpeg'), 'image/jpeg');
  assert.equal(mediaContentType('frame', '/x/frame.png'), 'image/png');
  // The suffix decides both the kind and the type: a jpg is never a video and
  // an mp4 is never a frame, even when asked for as the other kind.
  assert.equal(mediaContentType('video', '/x/frame.jpg'), undefined);
  assert.equal(mediaContentType('frame', '/x/clip.mp4'), undefined);
  assert.equal(mediaContentType('frame', '/x/frame.webp'), undefined);
});

test('an unknown or missing kind is invalid input, never a silent default', () => {
  assert.equal(parseMediaKind('video'), 'video');
  assert.equal(parseMediaKind('frame'), 'frame');
  assert.equal(parseMediaKind('native_video'), 'native_video');
  for (const value of [null, '', 'VIDEO', 'frames', 'movie', 'nativevideo']) {
    assert.throws(
      () => parseMediaKind(value),
      (error: unknown) => hasCode(error, 'invalid_input'),
      `${String(value)} is not a media kind`,
    );
  }
});

test('a media URL round-trips kind and relative path through the query string', () => {
  const video = new URL(mediaUrlFor('video', 'clips/clip one.mp4'), 'http://127.0.0.1');
  assert.equal(video.pathname, PANEL_MEDIA_PATH);
  assert.equal(video.searchParams.get('kind'), 'video');
  assert.equal(video.searchParams.get('path'), 'clips/clip one.mp4');

  const frame = new URL(mediaUrlFor('frame', 'frame-1.jpg'), 'http://127.0.0.1');
  assert.equal(frame.searchParams.get('kind'), 'frame');
  assert.equal(frame.searchParams.get('path'), 'frame-1.jpg');

  const native = new URL(mediaUrlFor('native_video', '2026-12-01/1700000000000-1700000060000.mp4'), 'http://127.0.0.1');
  assert.equal(native.searchParams.get('kind'), 'native_video');
  assert.equal(native.searchParams.get('path'), '2026-12-01/1700000000000-1700000060000.mp4');
});

// ---------------------------------------------------------------------------
// Real-path containment: a row's path may only reach its own directory
// ---------------------------------------------------------------------------

test('classification keeps a clip in recordings and a frame in frames', async () => {
  const media = mediaCase('classify-roots');
  const clip = writeFile(join(media.recordings, 'nested', 'clip.mp4'), [1, 2, 3, 4, 5, 6]);
  const frame = writeFile(join(media.frames, 'frame-1.jpg'), [7, 8, 9]);

  const video = await classifyMediaFile(clip, media.directories);
  assert.ok(video !== undefined);
  assert.equal(video.kind, 'video');
  assert.equal(video.relativePath, 'nested/clip.mp4');
  assert.equal(video.size, 6);
  assert.equal(video.contentType, 'video/mp4');

  const still = await classifyMediaFile(frame, media.directories);
  assert.ok(still !== undefined);
  assert.equal(still.kind, 'frame');
  assert.equal(still.relativePath, 'frame-1.jpg');
  assert.equal(still.size, 3);
  assert.equal(still.contentType, 'image/jpeg');
});

test('a native segment is served only through its own kind, never as an imported clip', async () => {
  const media = mediaCase('classify-native');
  const segment = writeFile(join(media.videos, '2026-12-01', '1700000000000-1700000060000.mp4'), [1, 2, 3]);

  // The row classifier reads the app's recordings and the plugin's frames; a
  // path under the videos root is neither, so a row pointing at a segment is
  // skipped (the native class is listed from the videos root, not from rows).
  assert.equal(await classifyMediaFile(segment, media.directories), undefined);
  // The route serves it as the native kind, with the real path contained there.
  const resolved = await resolveMediaFile(
    'native_video',
    '2026-12-01/1700000000000-1700000060000.mp4',
    media.directories,
  );
  assert.equal(resolved.size, 3);
  assert.equal(resolved.contentType, 'video/mp4');
});

test('classification skips a file of the other kind, an outside file, and a missing one', async () => {
  const media = mediaCase('classify-skips');
  // A clip name inside the frames directory is not a frame: mp4 belongs to
  // recordings, so the wrong root must not accept it.
  const clipInFrames = writeFile(join(media.frames, 'clip.mp4'), [1]);
  const frameInRecordings = writeFile(join(media.recordings, 'frame.jpg'), [1]);
  const outside = writeFile(join(media.root, 'outside.mp4'), [1]);

  assert.equal(await classifyMediaFile(clipInFrames, media.directories), undefined);
  assert.equal(await classifyMediaFile(frameInRecordings, media.directories), undefined);
  assert.equal(await classifyMediaFile(outside, media.directories), undefined);
  assert.equal(await classifyMediaFile(join(media.recordings, 'missing.mp4'), media.directories), undefined);
  assert.equal(await classifyMediaFile(join(media.recordings, 'notes.txt'), media.directories), undefined);
  // A directory that happens to carry the right suffix is not a file.
  mkdirSync(join(media.recordings, 'directory.mp4'));
  assert.equal(await classifyMediaFile(join(media.recordings, 'directory.mp4'), media.directories), undefined);
});

test('classification refuses a symlink that resolves outside its directory', async () => {
  const media = mediaCase('classify-symlink');
  const secret = writeFile(join(media.root, 'secret.jpg'), [1, 2]);
  symlinkSync(secret, join(media.frames, 'escape.jpg'));
  symlinkSync(secret, join(media.recordings, 'escape.mp4'));

  assert.equal(await classifyMediaFile(join(media.frames, 'escape.jpg'), media.directories), undefined);
  assert.equal(await classifyMediaFile(join(media.recordings, 'escape.mp4'), media.directories), undefined);
});

test('classification reads a missing directory as "nothing to serve", not an error', async () => {
  const media = mediaCase('classify-missing-root');
  rmSync(media.recordings, { recursive: true, force: true });
  assert.equal(await classifyMediaFile(join(media.recordings, 'clip.mp4'), media.directories), undefined);
});

// ---------------------------------------------------------------------------
// Resolution: the route's own containment, with a status for every refusal
// ---------------------------------------------------------------------------

test('resolution accepts a file inside its directory and reports it truthfully', async () => {
  const media = mediaCase('resolve-ok');
  const frame = writeFile(join(media.frames, 'frame.png'), [4, 5, 6]);

  const resolved = await resolveMediaFile('frame', 'frame.png', media.directories);
  // The resolved path is the real one: on macOS `/var` is a symlink to
  // `/private/var`, and the containment check compares real paths.
  assert.equal(resolved.path, realpathSync(frame));
  assert.equal(resolved.size, 3);
  assert.equal(resolved.contentType, 'image/png');
});

test('resolution refuses a lexical escape, an absolute path, and a symlink out', async () => {
  const media = mediaCase('resolve-escape');
  writeFile(join(media.root, 'secret.mp4'), [1]);
  const outside = writeFile(join(media.root, 'secret.jpg'), [1]);
  symlinkSync(outside, join(media.frames, 'link.jpg'));
  mkdirSync(join(media.recordings, 'nested'), { recursive: true });

  for (const [kind, relativePath] of [
    ['video', '../secret.mp4'],
    ['video', 'nested/../../secret.mp4'],
    ['video', '/etc/passwd'],
    ['frame', '../secret.jpg'],
    ['frame', 'link.jpg'],
  ] as const) {
    await assert.rejects(
      resolveMediaFile(kind, relativePath, media.directories),
      (error: unknown) => isForbidden(error),
      `${kind} ${relativePath} must be refused as an escape`,
    );
  }
});

test('resolution reports a missing root, a missing file, and a wrong suffix as not found', async () => {
  const media = mediaCase('resolve-missing');
  writeFile(join(media.frames, 'frame.jpg'), [1]);
  writeFile(join(media.recordings, 'still.jpg'), [1]);
  const emptyRoots: MediaDirectories = {
    recordingsDirectory: join(media.root, 'no-recordings'),
    framesDirectory: join(media.root, 'no-frames'),
    videosDirectory: join(media.root, 'no-videos'),
  };

  await assert.rejects(
    resolveMediaFile('video', 'clip.mp4', emptyRoots),
    (error: unknown) => hasCode(error, 'not_found'),
  );
  await assert.rejects(
    resolveMediaFile('video', 'missing.mp4', media.directories),
    (error: unknown) => hasCode(error, 'not_found'),
  );
  // A jpg inside recordings is contained, but it is not a video file.
  await assert.rejects(
    resolveMediaFile('video', 'still.jpg', media.directories),
    (error: unknown) => hasCode(error, 'not_found'),
    'a jpg is not a video file',
  );
  // And an mp4 outside frames is contained only by its own directory.
  await assert.rejects(
    resolveMediaFile('frame', 'clip.mp4', media.directories),
    (error: unknown) => hasCode(error, 'not_found'),
  );
});

test('resolution refuses an empty path as invalid input', async () => {
  const media = mediaCase('resolve-empty');
  await assert.rejects(
    resolveMediaFile('video', '   ', media.directories),
    (error: unknown) => hasCode(error, 'invalid_input'),
  );
});

// ---------------------------------------------------------------------------
// Range parsing: one single range, clamped, with a truthful 416
// ---------------------------------------------------------------------------

test('a Range header is parsed, clamped, and refused only when unsatisfiable', () => {
  assert.equal(parseRangeHeader(null, 100), undefined);
  assert.equal(parseRangeHeader(undefined, 100), undefined);
  assert.equal(parseRangeHeader('', 100), undefined);
  assert.deepEqual(parseRangeHeader('bytes=0-9', 100), { start: 0, end: 9 });
  assert.deepEqual(parseRangeHeader('bytes=5-5', 100), { start: 5, end: 5 });
  assert.deepEqual(parseRangeHeader('bytes=90-', 100), { start: 90, end: 99 });
  assert.deepEqual(parseRangeHeader('bytes=-10', 100), { start: 90, end: 99 });
  // An over-long end is clamped to the file, not refused.
  assert.deepEqual(parseRangeHeader('bytes=90-999', 100), { start: 90, end: 99 });
  assert.deepEqual(parseRangeHeader('  bytes=2-4  ', 10), { start: 2, end: 4 });
  // A range entirely past the end cannot be satisfied.
  assert.equal(parseRangeHeader('bytes=100-', 100), 'unsatisfiable');
  assert.equal(parseRangeHeader('bytes=-0', 100), 'unsatisfiable');
  assert.equal(parseRangeHeader('bytes=0-0', 0), 'unsatisfiable');
  // Malformed and multi-range headers are ignored: the whole file is served.
  assert.equal(parseRangeHeader('bytes=5-3', 100), undefined);
  assert.equal(parseRangeHeader('bytes=', 100), undefined);
  assert.equal(parseRangeHeader('bytes=abc', 100), undefined);
  assert.equal(parseRangeHeader('bytes=0-1,5-9', 100), undefined);
  assert.equal(parseRangeHeader('items=0-1', 100), undefined);
});

// ---------------------------------------------------------------------------
// The byte answer: 200, 206, and the refusals
// ---------------------------------------------------------------------------

test('a plain media read answers 200 with the bytes, type, and no-store headers', async () => {
  const media = mediaCase('serve-200');
  const bytes = [10, 20, 30, 40, 50];
  writeFile(join(media.recordings, 'clip.mp4'), bytes);

  const response = await serveMediaFile(media.directories, { kind: 'video', path: 'clip.mp4' });
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('content-type'), 'video/mp4');
  assert.equal(response.headers.get('content-length'), String(bytes.length));
  assert.equal(response.headers.get('accept-ranges'), 'bytes');
  assert.equal(response.headers.get('cache-control'), 'private, max-age=0, no-store');
  assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
  assert.deepEqual([...(await bodyOf(response))], bytes);

  const frame = writeFile(join(media.frames, 'frame.png'), [1, 2, 3]);
  const frameResponse = await serveMediaFile(media.directories, { kind: 'frame', path: 'frame.png' });
  assert.equal(frameResponse.status, 200);
  assert.equal(frameResponse.headers.get('content-type'), 'image/png');
  assert.deepEqual([...(await bodyOf(frameResponse))], [1, 2, 3]);
});

test('a Range read answers 206 with Content-Range and just that slice', async () => {
  const media = mediaCase('serve-206');
  const bytes = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
  writeFile(join(media.recordings, 'clip.mp4'), bytes);

  const middle = await serveMediaFile(media.directories, {
    kind: 'video',
    path: 'clip.mp4',
    range: 'bytes=2-5',
  });
  assert.equal(middle.status, 206);
  assert.equal(middle.headers.get('content-range'), `bytes 2-5/${String(bytes.length)}`);
  assert.equal(middle.headers.get('content-length'), '4');
  assert.equal(middle.headers.get('accept-ranges'), 'bytes');
  assert.deepEqual([...(await bodyOf(middle))], [2, 3, 4, 5]);

  // A suffix range is the browser's "give me the tail to find the index".
  const tail = await serveMediaFile(media.directories, {
    kind: 'video',
    path: 'clip.mp4',
    range: 'bytes=-3',
  });
  assert.equal(tail.status, 206);
  assert.equal(tail.headers.get('content-range'), `bytes 7-9/${String(bytes.length)}`);
  assert.deepEqual([...(await bodyOf(tail))], [7, 8, 9]);
});

test('an unsatisfiable Range answers 416 with the size and no bytes', async () => {
  const media = mediaCase('serve-416');
  writeFile(join(media.frames, 'frame.jpg'), [1, 2, 3]);

  const response = await serveMediaFile(media.directories, {
    kind: 'frame',
    path: 'frame.jpg',
    range: 'bytes=99-',
  });
  assert.equal(response.status, 416);
  assert.equal(response.headers.get('content-range'), 'bytes */3');
  assert.equal(response.headers.get('accept-ranges'), 'bytes');
  assert.equal(response.headers.get('content-type'), 'application/json; charset=utf-8');
  assert.match(await errorOf(response), /byte range/);
});

test('the media route refuses an unknown kind, a missing path, an escape, and a missing file', async () => {
  const media = mediaCase('serve-refusals');
  writeFile(join(media.recordings, 'clip.mp4'), [1]);
  writeFile(join(media.root, 'secret.mp4'), [1]);

  const unknownKind = await serveMediaFile(media.directories, { kind: 'movie', path: 'clip.mp4' });
  assert.equal(unknownKind.status, 400);
  assert.match(await errorOf(unknownKind), /kind=video, kind=frame, or kind=native_video/);

  const missingKind = await serveMediaFile(media.directories, { kind: null, path: 'clip.mp4' });
  assert.equal(missingKind.status, 400);

  const missingPath = await serveMediaFile(media.directories, { kind: 'video', path: null });
  assert.equal(missingPath.status, 400);

  const escape = await serveMediaFile(media.directories, { kind: 'video', path: '../secret.mp4' });
  assert.equal(escape.status, 403);
  assert.match(await errorOf(escape), /must stay inside/);

  const absolute = await serveMediaFile(media.directories, { kind: 'video', path: '/etc/passwd' });
  assert.equal(absolute.status, 403);

  const missing = await serveMediaFile(media.directories, { kind: 'video', path: 'missing.mp4' });
  assert.equal(missing.status, 404);
  assert.match(await errorOf(missing), /No media file/);

  const wrongSuffix = await serveMediaFile(media.directories, { kind: 'frame', path: 'clip.mp4' });
  assert.equal(wrongSuffix.status, 404);
});

test('the native video kind serves a segment from the videos root, with 200 and 206', async () => {
  const media = mediaCase('serve-native');
  const bytes = [9, 8, 7, 6, 5];
  writeFile(join(media.videos, '2026-12-01', '1700000000000-1700000060000.mp4'), bytes);
  // The same name in another root must not be reachable as the native kind.
  writeFile(join(media.recordings, '2026-12-01', '1700000000000-1700000060000.mp4'), [1]);

  const full = await serveMediaFile(media.directories, {
    kind: 'native_video',
    path: '2026-12-01/1700000000000-1700000060000.mp4',
  });
  assert.equal(full.status, 200);
  assert.equal(full.headers.get('content-type'), 'video/mp4');
  assert.equal(full.headers.get('cache-control'), 'private, max-age=0, no-store');
  assert.deepEqual([...(await bodyOf(full))], bytes);

  const ranged = await serveMediaFile(media.directories, {
    kind: 'native_video',
    path: '2026-12-01/1700000000000-1700000060000.mp4',
    range: 'bytes=1-3',
  });
  assert.equal(ranged.status, 206);
  assert.equal(ranged.headers.get('content-range'), 'bytes 1-3/5');
  assert.deepEqual([...(await bodyOf(ranged))], [8, 7, 6]);

  // A path outside the videos root is a refusal, whatever the requested kind.
  const escape = await serveMediaFile(media.directories, {
    kind: 'native_video',
    path: '../../secret.mp4',
  });
  assert.equal(escape.status, 403);

  // The recordings file of the same name is not served as native video: the
  // native kind resolves inside the videos root only.
  const missing = await serveMediaFile(media.directories, {
    kind: 'native_video',
    path: '2026-12-01/missing.mp4',
  });
  assert.equal(missing.status, 404);
});

test('an empty media file reads as 200 with zero bytes and no Range can satisfy it', async () => {
  const media = mediaCase('serve-empty');
  writeFile(join(media.frames, 'empty.jpg'), []);

  const full = await serveMediaFile(media.directories, { kind: 'frame', path: 'empty.jpg' });
  assert.equal(full.status, 200);
  assert.equal(full.headers.get('content-length'), '0');
  assert.deepEqual([...(await bodyOf(full))], []);

  const ranged = await serveMediaFile(media.directories, { kind: 'frame', path: 'empty.jpg', range: 'bytes=0-' });
  assert.equal(ranged.status, 416);
});
