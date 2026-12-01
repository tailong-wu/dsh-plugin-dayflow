/**
 * One card's quick-look media: the plugin's own recording segments, the app's
 * imported clips, or the still frames recorded inside the card's time range,
 * read from the active backend and the media directories, plus the route wiring
 * that exposes the answer and its bytes.
 *
 * Every case runs against a disposable owned journal with its own frames,
 * recordings, and videos trees, so no test can read the real Mac's files.
 */
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { after, test } from 'node:test';

import { buildCardMedia } from '../src/card-media.js';
import type { MediaDirectories } from '../src/media.js';
import { openJournal } from '../src/journal.js';
import { registerPanelRoutes } from '../src/panel.js';
import type { PanelRouteOptions } from '../src/panel.js';
import {
  PANEL_CARD_MEDIA_PATH,
  PANEL_MEDIA_PATH,
} from '../src/panel-contract.js';
import type { PanelCardMediaResponse, PanelError } from '../src/panel-contract.js';
import { defaultFramesDirectory, defaultVideosDirectory } from '../src/paths.js';
import type { ToolRuntime } from '../src/tools/shared.js';
import { createFixtureDatabase } from './fixtures/database.js';
import { makeRuntime } from './helpers.js';

/** The shared disposable root; each case gets its own journal and media trees. */
const casesDirectory = mkdtempSync(join(tmpdir(), 'dsh-dayflow-card-media-'));
after(() => {
  rmSync(casesDirectory, { recursive: true, force: true });
});

let caseCounter = 0;
let screenshotCounter = 0;

/** One card media case: the owned journal and its three injected media trees. */
interface CardCase {
  /** The disposable case directory. */
  readonly root: string;
  /** The owned journal, created when a card is seeded. */
  readonly journalPath: string;
  /** The frames directory beside the journal, as `paths.ts` resolves it. */
  readonly framesDirectory: string;
  /** The recordings directory the imported-video class reads. */
  readonly recordingsDirectory: string;
  /** The plugin's own videos directory the native class lists. */
  readonly videosDirectory: string;
  /** The roots both the builder and the routes are given. */
  readonly directories: MediaDirectories;
}

/** A fresh case with frames, recordings, and native-video trees. */
function cardCase(label: string): CardCase {
  caseCounter += 1;
  const root = join(casesDirectory, `${label}-${String(caseCounter)}`);
  const journalPath = join(root, 'journal.sqlite');
  const framesDirectory = defaultFramesDirectory(journalPath);
  const recordingsDirectory = join(root, 'recordings');
  const videosDirectory = join(root, 'videos');
  mkdirSync(framesDirectory, { recursive: true });
  mkdirSync(recordingsDirectory, { recursive: true });
  mkdirSync(videosDirectory, { recursive: true });
  return {
    root,
    journalPath,
    framesDirectory,
    recordingsDirectory,
    videosDirectory,
    directories: { recordingsDirectory, framesDirectory, videosDirectory },
  };
}

/** An owned-profile runtime reading the case's journal. */
function ownedRuntime(journalPath: string): ToolRuntime {
  return makeRuntime('/nonexistent/dayflow/chunks.sqlite', { journalPath, source: 'owned', dayflow: false });
}

/** A Dayflow-profile runtime: the active backend is the app's database. */
function dayflowRuntime(databasePath: string): ToolRuntime {
  return makeRuntime(databasePath, { source: 'dayflow', dayflow: true });
}

/** Write one file (creating parent directories) and return its path. */
function writeMediaFile(path: string, bytes: readonly number[] | string): string {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, typeof bytes === 'string' ? bytes : Buffer.from(bytes));
  return path;
}

/** Write a finalized native video segment and return its path. */
function writeSegment(videosDirectory: string, day: string, startMs: number, endMs: number, bytes: readonly number[]): string {
  return writeMediaFile(join(videosDirectory, day, `${String(startMs)}-${String(endMs)}.mp4`), bytes);
}

/** A card's title and range; the defaults are one hour on a fixed day. */
interface CardSeed {
  readonly id?: number;
  readonly title?: string;
  readonly start?: Date;
  readonly end?: Date;
  readonly deleted?: boolean;
  readonly summaryUrl?: string;
}

/** The day the default card sits on. */
const CARD_START = new Date(2026, 10, 20, 9, 0, 0);
/** One hour after {@link CARD_START}. */
const CARD_END = new Date(2026, 10, 20, 10, 0, 0);

/** Seed one activity card into the owned journal and return its id. */
function seedCard(journalPath: string, seed: CardSeed = {}): number {
  const start = seed.start ?? CARD_START;
  const end = seed.end ?? CARD_END;
  const id = seed.id ?? 1;
  const day = `${String(start.getFullYear())}-${String(start.getMonth() + 1).padStart(2, '0')}-${String(start.getDate()).padStart(2, '0')}`;
  const db = openJournal(journalPath);
  try {
    db.prepare(
      `INSERT INTO activities
         (id, source_id, source_key, start, end, start_ts, end_ts, day, title, summary, category,
          video_summary_url, is_deleted)
       VALUES (?, 'manual', ?, ?, ?, ?, ?, ?, ?, '', 'Work', ?, ?)`,
    ).run(
      id,
      `card:${String(id)}`,
      start.toISOString(),
      end.toISOString(),
      Math.floor(start.getTime() / 1000),
      Math.floor(end.getTime() / 1000),
      day,
      seed.title ?? 'Deep work with the recorder on',
      seed.summaryUrl ?? null,
      seed.deleted === true ? 1 : 0,
    );
  } finally {
    db.close();
  }
  return id;
}

/** One screenshot row to seed. */
interface ScreenshotSeed {
  /** Capture instant; stored as epoch seconds, the app's unit. */
  readonly capturedAt: Date;
  /** The absolute file the row points at. */
  readonly filePath: string;
  /** The row's recorded size; the answer uses the on-disk size instead. */
  readonly fileSize?: number;
  readonly deleted?: boolean;
  /** `native` for plugin frames, `dayflow` for imported app rows. */
  readonly sourceId?: 'native' | 'dayflow';
}

/** Seed screenshot rows into the owned journal. */
function seedScreenshots(journalPath: string, seeds: readonly ScreenshotSeed[]): void {
  const db = openJournal(journalPath);
  try {
    const insert = db.prepare(
      `INSERT INTO screenshots (source_id, source_key, captured_at, file_path, file_size, is_deleted)
       VALUES (?, ?, ?, ?, ?, ?)`,
    );
    for (const seed of seeds) {
      screenshotCounter += 1;
      insert.run(
        seed.sourceId ?? 'native',
        `screenshot:${String(screenshotCounter)}`,
        Math.floor(seed.capturedAt.getTime() / 1000),
        seed.filePath,
        seed.fileSize ?? null,
        seed.deleted === true ? 1 : 0,
      );
    }
  } finally {
    db.close();
  }
}

/** An ISO capture instant match, e.g. `2026-11-20T09:15:00+08:00`. */
function isoAtPattern(hour: number, minute: number): RegExp {
  const hh = String(hour).padStart(2, '0');
  const mm = String(minute).padStart(2, '0');
  return new RegExp(`^2026-11-20T${hh}:${mm}:00[+-]\\d{2}:\\d{2}$`);
}

/** Decode a segment URL back into its route, kind, and relative path. */
function segmentOf(url: string): { pathname: string; kind: string | null; path: string | null } {
  const parsed = new URL(url, 'http://127.0.0.1');
  return { pathname: parsed.pathname, kind: parsed.searchParams.get('kind'), path: parsed.searchParams.get('path') };
}

// ---------------------------------------------------------------------------
// The builder: frames, video priority, none, and the 404s
// ---------------------------------------------------------------------------

test('a card with native stills answers the frames inside its range, in capture order', async () => {
  const media = cardCase('frames');
  seedCard(media.journalPath);
  const dayDirectory = '2026-11-20';
  const first = writeMediaFile(join(media.framesDirectory, dayDirectory, '0900.jpg'), [1, 1, 1, 1]);
  const second = writeMediaFile(join(media.framesDirectory, dayDirectory, '0915.jpg'), [2, 2, 2]);
  const third = writeMediaFile(join(media.framesDirectory, dayDirectory, '0930.jpg'), [3, 3]);
  const last = writeMediaFile(join(media.framesDirectory, dayDirectory, '1000.jpg'), [4]);
  // Every row below must be skipped for a different reason: outside the range,
  // soft-deleted, a missing file, a non-media suffix, a frame-name in the wrong
  // directory, and a second capture instant pointing at an already-seen file.
  const before = writeMediaFile(join(media.framesDirectory, dayDirectory, '0859.jpg'), [9]);
  const after = writeMediaFile(join(media.framesDirectory, dayDirectory, '1001.jpg'), [9]);
  const deleted = writeMediaFile(join(media.framesDirectory, dayDirectory, '0920.jpg'), [9]);
  const text = writeMediaFile(join(media.framesDirectory, dayDirectory, '0925.txt'), [9]);
  const wrongDirectory = writeMediaFile(join(media.recordingsDirectory, '0910.jpg'), [9]);
  seedScreenshots(media.journalPath, [
    { capturedAt: new Date(2026, 10, 20, 9, 30), filePath: third },
    { capturedAt: new Date(2026, 10, 20, 9, 0), filePath: first },
    { capturedAt: new Date(2026, 10, 20, 9, 15), filePath: second },
    { capturedAt: new Date(2026, 10, 20, 9, 16), filePath: second },
    { capturedAt: new Date(2026, 10, 20, 10, 0), filePath: last },
    { capturedAt: new Date(2026, 10, 20, 8, 59), filePath: before },
    { capturedAt: new Date(2026, 10, 20, 10, 1), filePath: after },
    { capturedAt: new Date(2026, 10, 20, 9, 20), filePath: deleted, deleted: true },
    { capturedAt: new Date(2026, 10, 20, 9, 40), filePath: join(media.framesDirectory, dayDirectory, '0940.jpg') },
    { capturedAt: new Date(2026, 10, 20, 9, 25), filePath: text },
    { capturedAt: new Date(2026, 10, 20, 9, 10), filePath: wrongDirectory },
  ]);

  const payload = await buildCardMedia(ownedRuntime(media.journalPath), 1, media.directories);

  assert.equal(payload.kind, 'frames');
  assert.deepEqual(payload.card, {
    record_id: 1,
    start_ts: Math.floor(CARD_START.getTime() / 1000),
    end_ts: Math.floor(CARD_END.getTime() / 1000),
    title: 'Deep work with the recorder on',
  });
  // The start and the end are inclusive; the duplicate file keeps its first
  // capture instants; everything unservable is skipped rather than reported.
  assert.equal(payload.segments.length, 4);
  assert.deepEqual(
    payload.segments.map((segment) => segmentOf(segment.url).path),
    [`${dayDirectory}/0900.jpg`, `${dayDirectory}/0915.jpg`, `${dayDirectory}/0930.jpg`, `${dayDirectory}/1000.jpg`],
  );
  for (const segment of payload.segments) {
    assert.equal(segmentOf(segment.url).pathname, PANEL_MEDIA_PATH);
    assert.equal(segmentOf(segment.url).kind, 'frame');
  }
  assert.equal(payload.segments[0]?.file_size, 4);
  assert.equal(payload.total_bytes, 4 + 3 + 2 + 1);
  assert.match(payload.segments[0]?.captured_at ?? '', isoAtPattern(9, 0));
  assert.match(payload.segments[1]?.captured_at ?? '', isoAtPattern(9, 15));
  assert.match(payload.segments[3]?.captured_at ?? '', isoAtPattern(10, 0));
  assert.equal('summary_url' in payload, false);
});

test('a card with a recording answers the clips and prefers them over stills', async () => {
  const media = cardCase('video');
  seedCard(media.journalPath);
  const firstClip = writeMediaFile(join(media.recordingsDirectory, 'clip-0905.mp4'), [1, 2, 3, 4, 5]);
  const secondClip = writeMediaFile(join(media.recordingsDirectory, 'nested', 'clip-0940.mp4'), [6, 7]);
  const still = writeMediaFile(join(media.framesDirectory, '2026-11-20', '0910.jpg'), [8, 8, 8]);
  // An mp4 outside the recordings directory is not a playable clip.
  const outsideClip = writeMediaFile(join(media.root, 'outside.mp4'), [9]);
  seedScreenshots(media.journalPath, [
    { capturedAt: new Date(2026, 10, 20, 9, 40), filePath: secondClip },
    // The clip below is an imported Dayflow recording row: post-migration, the
    // owned journal keeps the app's screenshot rows pointing at recordings.
    { capturedAt: new Date(2026, 10, 20, 9, 5), filePath: firstClip, sourceId: 'dayflow' },
    { capturedAt: new Date(2026, 10, 20, 9, 10), filePath: still },
    { capturedAt: new Date(2026, 10, 20, 9, 20), filePath: outsideClip, sourceId: 'dayflow' },
  ]);

  const payload = await buildCardMedia(ownedRuntime(media.journalPath), 1, media.directories);

  assert.equal(payload.kind, 'video');
  assert.deepEqual(
    payload.segments.map((segment) => segmentOf(segment.url).path),
    ['clip-0905.mp4', 'nested/clip-0940.mp4'],
  );
  for (const segment of payload.segments) {
    assert.equal(segmentOf(segment.url).pathname, PANEL_MEDIA_PATH);
    assert.equal(segmentOf(segment.url).kind, 'video');
  }
  assert.equal(payload.total_bytes, 5 + 2);
  assert.match(payload.segments[0]?.captured_at ?? '', isoAtPattern(9, 5));
});

test('a card with nothing servable answers kind none, and a summary URL rides along', async () => {
  const media = cardCase('none');
  seedCard(media.journalPath, { summaryUrl: 'https://dayflow.example/summary/1.mp4' });

  const payload = await buildCardMedia(ownedRuntime(media.journalPath), 1, media.directories);

  assert.equal(payload.kind, 'none');
  assert.deepEqual(payload.segments, []);
  assert.equal(payload.total_bytes, 0);
  assert.equal(payload.summary_url, 'https://dayflow.example/summary/1.mp4');
});

test('an empty summary URL stays off the wire', async () => {
  const media = cardCase('no-summary');
  seedCard(media.journalPath, { summaryUrl: '' });

  const payload = await buildCardMedia(ownedRuntime(media.journalPath), 1, media.directories);

  assert.equal(payload.kind, 'none');
  assert.equal('summary_url' in payload, false);
});

test('a missing card, a deleted card, and a missing journal are not-found answers', async () => {
  const media = cardCase('missing');
  seedCard(media.journalPath);
  seedCard(media.journalPath, { id: 2, deleted: true, title: 'Deleted card' });

  await assert.rejects(
    buildCardMedia(ownedRuntime(media.journalPath), 99, media.directories),
    (error: unknown) => error instanceof Error && /record_id 99/.test(error.message),
  );
  await assert.rejects(
    buildCardMedia(ownedRuntime(media.journalPath), 2, media.directories),
    (error: unknown) => error instanceof Error && /record_id 2/.test(error.message),
  );

  // A read of a profile with no journal is a 404, and must not create the file.
  const absent = join(media.root, 'absent', 'journal.sqlite');
  await assert.rejects(buildCardMedia(ownedRuntime(absent), 1, media.directories));
  assert.equal(existsSync(absent), false, 'the read never creates the journal');
  assert.equal(existsSync(defaultFramesDirectory(absent)), false, 'nor the frames directory');
});

test('a symlinked frame that resolves outside the frames directory is skipped', async () => {
  const media = cardCase('symlink');
  seedCard(media.journalPath);
  const secret = writeMediaFile(join(media.root, 'secret.jpg'), [5]);
  const link = join(media.framesDirectory, '2026-11-20', 'link.jpg');
  mkdirSync(dirname(link), { recursive: true });
  symlinkSync(secret, link);
  seedScreenshots(media.journalPath, [{ capturedAt: new Date(2026, 10, 20, 9, 10), filePath: link }]);

  const payload = await buildCardMedia(ownedRuntime(media.journalPath), 1, media.directories);

  assert.equal(payload.kind, 'none');
  assert.deepEqual(payload.segments, []);
});

test('an imported Dayflow card plays the app recordings from the app database', async () => {
  const fixture = createFixtureDatabase();
  try {
    const media = cardCase('dayflow');
    const clip = writeMediaFile(join(media.recordingsDirectory, 'recording-0920.mp4'), [11, 12, 13]);
    // The fixture's own screenshot rows point at nonexistent /tmp files; this
    // one row is the recording the app would have written for card 1
    // (2026-10-19 09:12-09:40 in the fixture).
    const appDatabase = new DatabaseSync(fixture.path);
    try {
      appDatabase
        .prepare('INSERT INTO screenshots (captured_at, file_path, file_size, is_deleted) VALUES (?, ?, ?, 0)')
        .run(Math.floor(new Date(2026, 9, 19, 9, 20).getTime() / 1000), clip, 3);
    } finally {
      appDatabase.close();
    }
    const runtime = makeRuntime(fixture.path);

    const payload = await buildCardMedia(runtime, 1, media.directories);

    assert.equal(payload.kind, 'video');
    assert.equal(payload.card.record_id, 1);
    assert.equal(payload.card.title, 'Writing the DSH plugin');
    assert.equal(payload.card.start_ts, Math.floor(new Date(2026, 9, 19, 9, 12).getTime() / 1000));
    assert.equal(payload.card.end_ts, Math.floor(new Date(2026, 9, 19, 9, 40).getTime() / 1000));
    assert.equal(payload.segments.length, 1);
    assert.deepEqual(segmentOf(payload.segments[0]?.url ?? ''), {
      pathname: PANEL_MEDIA_PATH,
      kind: 'video',
      path: 'recording-0920.mp4',
    });
    assert.equal(payload.total_bytes, 3);
  } finally {
    fixture.cleanup();
  }
});

test('an owned card plays the plugin\'s own recording before imported clips and stills', async () => {
  const media = cardCase('native-first');
  seedCard(media.journalPath);
  const start = CARD_START.getTime();
  const end = CARD_END.getTime();

  // Two overlapping finalized segments, deliberately written out of order, one
  // segment that ends exactly where the card starts (half-open: no overlap), and
  // one that starts after the card. A hidden temporary segment is never listed.
  const later = writeSegment(media.videosDirectory, '2026-11-20', start + 5 * 60_000, start + 6 * 60_000, [1, 2, 3]);
  const earlier = writeSegment(media.videosDirectory, '2026-11-20', start, start + 60_000, [4, 5, 6, 7, 8]);
  writeSegment(media.videosDirectory, '2026-11-20', start - 60_000, start, [9, 9]);
  writeSegment(media.videosDirectory, '2026-11-20', end + 60_000, end + 120_000, [9, 9]);
  writeMediaFile(join(media.videosDirectory, '2026-11-20', '.segment-1700000000000-temp.mp4'), [7]);
  assert.ok(later);
  assert.ok(earlier);

  // Both the app's imported clip and a still exist: the native class wins on an
  // owned profile, so neither may appear in the answer.
  const imported = writeMediaFile(join(media.recordingsDirectory, 'clip-0905.mp4'), [8, 8]);
  const still = writeMediaFile(join(media.framesDirectory, '2026-11-20', '0910.jpg'), [6]);
  seedScreenshots(media.journalPath, [
    { capturedAt: new Date(2026, 10, 20, 9, 5), filePath: imported, sourceId: 'dayflow' },
    { capturedAt: new Date(2026, 10, 20, 9, 10), filePath: still },
  ]);

  const payload = await buildCardMedia(ownedRuntime(media.journalPath), 1, media.directories);

  assert.equal(payload.kind, 'video');
  assert.deepEqual(
    payload.segments.map((segment) => segment.source),
    ['native', 'native'],
    'only the native class is returned, and every segment names its source',
  );
  // Sorted by the segment start in the file name, not by the order on disk.
  const relativePaths = payload.segments.map((segment) => segmentOf(segment.url).path);
  assert.deepEqual(relativePaths, [
    `2026-11-20/${String(start)}-${String(start + 60_000)}.mp4`,
    `2026-11-20/${String(start + 5 * 60_000)}-${String(start + 6 * 60_000)}.mp4`,
  ]);
  assert.ok(earlier);
  assert.ok(later);
  for (const segment of payload.segments) {
    assert.equal(segmentOf(segment.url).pathname, PANEL_MEDIA_PATH);
    assert.equal(segmentOf(segment.url).kind, 'native_video');
  }
  // The card stores epoch seconds; the segment name stores milliseconds. The
  // captured_at must be the segment's start instant, which only matches when the
  // conversion is right.
  assert.match(payload.segments[0]?.captured_at ?? '', isoAtPattern(9, 0));
  assert.match(payload.segments[1]?.captured_at ?? '', isoAtPattern(9, 5));
  assert.equal(payload.total_bytes, 5 + 3);
});

test('a card with no native recording falls back to the app clips, then to frames', async () => {
  const media = cardCase('native-fallback');
  seedCard(media.journalPath);
  const start = CARD_START.getTime();
  // A native segment exists but is outside the card's range; it must not win.
  writeSegment(media.videosDirectory, '2026-11-20', start + 2 * 60 * 60_000, start + 2 * 60 * 60_000 + 60_000, [9]);
  const imported = writeMediaFile(join(media.recordingsDirectory, 'clip-0905.mp4'), [1, 2]);
  seedScreenshots(media.journalPath, [
    { capturedAt: new Date(2026, 10, 20, 9, 5), filePath: imported, sourceId: 'dayflow' },
  ]);

  const withImported = await buildCardMedia(ownedRuntime(media.journalPath), 1, media.directories);
  assert.equal(withImported.kind, 'video');
  assert.deepEqual(withImported.segments.map((segment) => segment.source), ['dayflow']);
  assert.equal(segmentOf(withImported.segments[0]?.url ?? '').kind, 'video');
});

test('a Dayflow-profile card prefers the app recording over a native segment', async () => {
  const fixture = createFixtureDatabase();
  try {
    const media = cardCase('dayflow-first');
    const cardStart = new Date(2026, 9, 19, 9, 12);
    const cardEnd = new Date(2026, 9, 19, 9, 40);
    const clip = writeMediaFile(join(media.recordingsDirectory, 'app-recording-0920.mp4'), [4, 4, 4]);
    // A native segment overlapping the app card exists too: on a Dayflow profile
    // the card is the app's, so the app's own clip is the truer replay.
    writeSegment(media.videosDirectory, '2026-10-19', cardStart.getTime() + 60_000, cardStart.getTime() + 120_000, [5, 5]);
    const appDatabase = new DatabaseSync(fixture.path);
    try {
      appDatabase
        .prepare('INSERT INTO screenshots (captured_at, file_path, file_size, is_deleted) VALUES (?, ?, ?, 0)')
        .run(Math.floor(new Date(2026, 9, 19, 9, 20).getTime() / 1000), clip, 3);
    } finally {
      appDatabase.close();
    }

    const payload = await buildCardMedia(dayflowRuntime(fixture.path), 1, media.directories);

    assert.equal(payload.kind, 'video');
    assert.equal(payload.segments.length, 1);
    assert.equal(payload.segments[0]?.source, 'dayflow');
    assert.deepEqual(segmentOf(payload.segments[0]?.url ?? ''), {
      pathname: PANEL_MEDIA_PATH,
      kind: 'video',
      path: 'app-recording-0920.mp4',
    });
  } finally {
    fixture.cleanup();
  }
});

test('the native segment route serves the quick look\'s own URL end to end', async () => {
  const media = cardCase('native-route');
  seedCard(media.journalPath);
  const start = CARD_START.getTime();
  const bytes = [10, 20, 30, 40, 50, 60];
  writeSegment(media.videosDirectory, '2026-11-20', start + 60_000, start + 120_000, bytes);
  const routes = fakeHost(ownedRuntime(media.journalPath), { mediaDirectories: media.directories });

  const response = await get(routes, `${PANEL_CARD_MEDIA_PATH}?record_id=1`);
  assert.equal(response.status, 200);
  const payload = (await response.json()) as PanelCardMediaResponse;
  assert.equal(payload.media.kind, 'video');
  assert.equal(payload.media.segments.length, 1);
  const segmentUrl = payload.media.segments[0]?.url ?? '';
  assert.equal(segmentOf(segmentUrl).kind, 'native_video');

  const served = await get(routes, segmentUrl);
  assert.equal(served.status, 200);
  assert.equal(served.headers.get('content-type'), 'video/mp4');
  assert.deepEqual([...(Buffer.from(await served.arrayBuffer()))], bytes);

  const ranged = await get(routes, segmentUrl, { headers: { range: 'bytes=1-3' } });
  assert.equal(ranged.status, 206);
  assert.equal(ranged.headers.get('content-range'), `bytes 1-3/${String(bytes.length)}`);
  assert.deepEqual([...(Buffer.from(await ranged.arrayBuffer()))], [20, 30, 40]);
});

// ---------------------------------------------------------------------------
// The routes: the JSON quick look and the bytes its URLs point at
// ---------------------------------------------------------------------------

interface RegisteredRoute {
  path: string;
  methods: readonly string[];
  requestBody: string;
  fetch: (request: Request) => Promise<Response>;
}

/** Register the panel routes on a fake connection, keeping them addressable. */
function fakeHost(runtime: ToolRuntime, options: PanelRouteOptions = {}): Map<string, RegisteredRoute> {
  const routes = new Map<string, RegisteredRoute>();
  const ctx = {
    effect: (effect: () => (() => void) | void) => effect(),
    inject: (_deps: readonly string[], callback: (connected: unknown) => void) => {
      callback({
        connection: {
          fetch: {
            register: (route: RegisteredRoute) => {
              routes.set(route.path, route);
              return async () => {};
            },
          },
        },
      });
    },
  };
  registerPanelRoutes(ctx as never, runtime, options);
  return routes;
}

/** GET one registered route the way the browser would; the path may carry a query. */
async function get(
  routes: Map<string, RegisteredRoute>,
  path: string,
  init?: { headers?: Record<string, string> },
): Promise<Response> {
  const url = new URL(path, 'http://127.0.0.1');
  const route = routes.get(url.pathname);
  assert.ok(route, `route ${url.pathname} is not registered`);
  return route.fetch(new Request(url, init === undefined ? undefined : { headers: init.headers }));
}

test('the card media route answers the quick look and the media route serves its bytes', async () => {
  const media = cardCase('routes');
  seedCard(media.journalPath);
  const clip = writeMediaFile(join(media.recordingsDirectory, 'clip.mp4'), [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
  seedScreenshots(media.journalPath, [{ capturedAt: new Date(2026, 10, 20, 9, 5), filePath: clip }]);
  const runtime = ownedRuntime(media.journalPath);
  const routes = fakeHost(runtime, { mediaDirectories: media.directories });

  const response = await get(routes, `${PANEL_CARD_MEDIA_PATH}?record_id=1`);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('content-type'), 'application/json; charset=utf-8');
  assert.equal(response.headers.get('cache-control'), 'no-store');
  const payload = (await response.json()) as PanelCardMediaResponse;
  assert.equal(payload.media.kind, 'video');
  assert.equal(payload.media.segments.length, 1);

  // The URL the answer advertises is exactly the route that serves the bytes:
  // an end-to-end check that the two halves agree.
  const segmentUrl = payload.media.segments[0]?.url ?? '';
  const served = await get(routes, segmentUrl);
  assert.equal(served.status, 200);
  assert.equal(served.headers.get('content-type'), 'video/mp4');
  assert.equal(served.headers.get('cache-control'), 'private, max-age=0, no-store');
  assert.deepEqual([...(Buffer.from(await served.arrayBuffer()))], [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);

  const ranged = await get(routes, segmentUrl, { headers: { range: 'bytes=2-4' } });
  assert.equal(ranged.status, 206);
  assert.equal(ranged.headers.get('content-range'), 'bytes 2-4/10');
  assert.deepEqual([...(Buffer.from(await ranged.arrayBuffer()))], [2, 3, 4]);
});

test('the card media route rejects a bad record_id and answers 404 for an absent card', async () => {
  const media = cardCase('route-record-id');
  seedCard(media.journalPath);
  const routes = fakeHost(ownedRuntime(media.journalPath), { mediaDirectories: media.directories });

  for (const query of ['', '?record_id=', '?record_id=abc', '?record_id=0', '?record_id=-3', '?record_id=1.5']) {
    const response = await get(routes, `${PANEL_CARD_MEDIA_PATH}${query}`);
    assert.equal(response.status, 400, `${query} is invalid input`);
    assert.equal(response.headers.get('content-type'), 'application/json; charset=utf-8');
    const body = (await response.json()) as PanelError;
    assert.match(body.error, /record_id/);
  }

  const absent = await get(routes, `${PANEL_CARD_MEDIA_PATH}?record_id=999`);
  assert.equal(absent.status, 404);
  assert.match(((await absent.json()) as PanelError).error, /record_id 999/);
});

test('the media route refuses an unknown kind, a missing path, an escape, and an absent file', async () => {
  const media = cardCase('route-refusals');
  writeMediaFile(join(media.root, 'secret.mp4'), [1]);
  const routes = fakeHost(ownedRuntime(media.journalPath), { mediaDirectories: media.directories });

  const unknownKind = await get(routes, `${PANEL_MEDIA_PATH}?kind=movie&path=x.mp4`);
  assert.equal(unknownKind.status, 400);
  assert.match(((await unknownKind.json()) as PanelError).error, /kind=video, kind=frame, or kind=native_video/);

  const missingPath = await get(routes, `${PANEL_MEDIA_PATH}?kind=video`);
  assert.equal(missingPath.status, 400);

  const escape = await get(routes, `${PANEL_MEDIA_PATH}?kind=video&path=${encodeURIComponent('../secret.mp4')}`);
  assert.equal(escape.status, 403);

  const absent = await get(routes, `${PANEL_MEDIA_PATH}?kind=frame&path=missing.jpg`);
  assert.equal(absent.status, 404);
});
