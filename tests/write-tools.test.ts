/**
 * The editing suite: the app's edit switch, the bridge protocol, the owned
 * journal's native writes, and the failure codes a caller sees.
 *
 * The bridge tests run against a fake app over a Unix-domain socket. The owned
 * tests use disposable journals under a temporary directory; they never touch
 * the default `$DSH_HOME` journal, and they run with no app socket and the
 * app's edit switch off, so a successful write proves the native path.
 */
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { createServer } from 'node:net';
import type { Server, Socket } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { DatabaseSync } from 'node:sqlite';
import { after, before, test } from 'node:test';

import { dayWindowContaining } from '../src/day.js';
import { DayflowError } from '../src/errors.js';
import { openJournal } from '../src/journal.js';
import { writeTools } from '../src/tools/write.js';
import { executionContext, makeRuntime, toolMap, toolNamed } from './helpers.js';

interface BridgeRequest {
  protocol_version: number;
  operation: string;
  arguments: Record<string, unknown>;
}

const journalDirectory = mkdtempSync(join(tmpdir(), 'dsh-dayflow-write-tools-'));
let journalCounter = 0;

/** A fresh owned-journal path inside the disposable directory. */
function journalFile(label: string): string {
  journalCounter += 1;
  return join(journalDirectory, `${label}-${journalCounter}.sqlite`);
}

/** One activity row to seed into an owned journal, the way the importer leaves it. */
interface CardSeed {
  id: number;
  title: string;
  category?: string;
  payload?: string | null;
  isDeleted?: number;
}

/**
 * Insert one imported activity row.
 * @param db - the open journal.
 * @param seed - the row's fields.
 */
function seedCard(db: DatabaseSync, seed: CardSeed): void {
  const start = new Date(2026, 10, 22, 9, 0, 0);
  const end = new Date(start.getTime() + 30 * 60_000);
  db.prepare(
    `INSERT INTO activities
       (id, source_id, source_key, start, end, start_ts, end_ts, day, title, summary, category, payload_json, is_deleted, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    seed.id,
    'dayflow',
    `activity:${String(seed.id)}`,
    start.toISOString(),
    end.toISOString(),
    Math.floor(start.getTime() / 1000),
    Math.floor(end.getTime() / 1000),
    '2026-11-22',
    seed.title,
    'Imported summary.',
    seed.category ?? 'Work',
    seed.payload ?? null,
    seed.isDeleted ?? 0,
    '2026-11-22 04:00:00',
  );
}

/**
 * Insert one observation row pointing at an activity.
 * @param db - the open journal.
 * @param id - the observation's row id.
 * @param activityId - the activity it belongs to.
 */
function seedObservation(db: DatabaseSync, id: number, activityId: number): void {
  db.prepare(
    `INSERT INTO observations (id, source_id, source_key, activity_id, start_ts, end_ts, payload_json, is_deleted)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(id, 'dayflow', `observation:${String(id)}`, activityId, 0, 1, '{}', 0);
}

/** Seed one activity row into a fresh journal and return its path. */
function journalWithCard(seed: CardSeed): string {
  const journalPath = journalFile('cards');
  const db = openJournal(journalPath);
  try {
    seedCard(db, seed);
  } finally {
    db.close();
  }
  return journalPath;
}

/**
 * Run one read against a journal and close it afterwards.
 * @param journalPath - the owned journal.
 * @param read - the work to perform.
 * @returns whatever `read` returns.
 */
function readJournal<T>(journalPath: string, read: (db: DatabaseSync) => T): T {
  const db = openJournal(journalPath);
  try {
    return read(db);
  } finally {
    db.close();
  }
}

/**
 * A runtime on the owned backend with no usable Dayflow app: the bridge socket
 * is missing and the app's edit switch is off, so only a native write can
 * succeed.
 * @param journalPath - the owned journal the tools write.
 * @returns the runtime.
 */
function ownedRuntime(journalPath: string): ReturnType<typeof makeRuntime> {
  return makeRuntime('/nonexistent/dayflow/chunks.sqlite', {
    source: 'owned',
    dayflow: false,
    journalPath,
    agentSocket: join(tmpdir(), 'dsh-dayflow-no-such.sock'),
    editsEnabled: false,
  });
}

const socketPath = join(tmpdir(), `dsh-dayflow-bridge-${process.pid}-${Date.now()}.sock`);
const requests: BridgeRequest[] = [];
let server: Server;

function respond(socket: Socket, request: BridgeRequest): void {
  if (request.operation === 'category_remove') {
    socket.end(`${JSON.stringify({ ok: false, error: { code: 'not_found', message: 'No such category.' } })}\n`);
    return;
  }
  const data: Record<string, unknown> = { updated: true };
  if (typeof request.arguments.record_id === 'number') data.record_id = request.arguments.record_id;
  socket.end(`${JSON.stringify({ ok: true, data })}\n`);
}

before(async () => {
  server = createServer((socket: Socket) => {
    let received = '';
    socket.setEncoding('utf8');
    socket.on('data', (chunk: string) => {
      received += chunk;
      const newline = received.indexOf('\n');
      if (newline === -1) return;
      const request = JSON.parse(received.slice(0, newline)) as BridgeRequest;
      requests.push(request);
      respond(socket, request);
    });
  });
  await new Promise<void>((resolve) => {
    server.listen(socketPath, resolve);
  });
});

after(async () => {
  await new Promise<void>((resolve) => {
    server.close(() => resolve());
  });
  rmSync(socketPath, { force: true });
  rmSync(journalDirectory, { recursive: true, force: true });
});

const enabledRuntime = makeRuntime('/nonexistent/chunks.sqlite', {
  agentSocket: socketPath,
  editsEnabled: true,
});
const enabledTools = toolMap(writeTools(enabledRuntime));

test('the editing suite registers six tools with stable names', () => {
  assert.deepEqual([...enabledTools.keys()], [
    'dayflow_update_activity',
    'dayflow_delete_activity',
    'dayflow_create_category',
    'dayflow_update_category',
    'dayflow_delete_category',
    'dayflow_set_goal',
  ]);
});

test('an edit sends the bridge envelope and drops unset arguments', async () => {
  requests.length = 0;
  const value = await toolNamed(enabledTools, 'dayflow_update_activity').execute(
    { record_id: 12, title: 'Renamed' },
    { signal: new AbortController().signal } as never,
  );

  assert.deepEqual(requests, [
    {
      protocol_version: 1,
      operation: 'activity_update',
      arguments: { record_id: 12, title: 'Renamed' },
    },
  ]);
  assert.deepEqual(value, { updated: true, record_id: 12 });
});

test('deleting and goal setting map onto their bridge operations', async () => {
  requests.length = 0;
  await toolNamed(enabledTools, 'dayflow_delete_activity').execute(
    { record_id: 9 },
    { signal: new AbortController().signal } as never,
  );
  await toolNamed(enabledTools, 'dayflow_set_goal').execute(
    { date: '2026-10-19', focus_minutes: 180, distraction_categories: ['Distraction'] },
    { signal: new AbortController().signal } as never,
  );

  assert.deepEqual(requests.map((request) => request.operation), ['activity_delete', 'goal_set']);
  assert.deepEqual(requests[1]?.arguments, {
    date: '2026-10-19',
    focus_minutes: 180,
    distraction_categories: ['Distraction'],
  });
});

test("the app's own edit switch gates every write", async () => {
  const disabledRuntime = makeRuntime('/nonexistent/chunks.sqlite', {
    agentSocket: socketPath,
    editsEnabled: false,
  });
  const disabledTools = toolMap(writeTools(disabledRuntime));
  requests.length = 0;

  await assert.rejects(
    () =>
      toolNamed(disabledTools, 'dayflow_update_activity').execute(
        { record_id: 1, title: 'Nope' },
        { signal: new AbortController().signal } as never,
      ),
    (error: unknown) =>
      error instanceof DayflowError &&
      error.code === 'edits_disabled' &&
      /Settings → AI Tools/.test(error.message),
  );
  assert.equal(requests.length, 0, 'nothing reaches the app');
});

test('a missing app socket is reported as app_not_running', async () => {
  const offlineRuntime = makeRuntime('/nonexistent/chunks.sqlite', {
    agentSocket: join(tmpdir(), 'dsh-dayflow-no-such.sock'),
    editsEnabled: true,
  });
  const offlineTools = toolMap(writeTools(offlineRuntime));

  await assert.rejects(
    () =>
      toolNamed(offlineTools, 'dayflow_create_category').execute(
        { name: 'Focus' },
        { signal: new AbortController().signal } as never,
      ),
    (error: unknown) => error instanceof DayflowError && error.code === 'app_not_running',
  );
});

test("an app-side refusal surfaces the app's message", async () => {
  await assert.rejects(
    () =>
      toolNamed(enabledTools, 'dayflow_delete_category').execute(
        { name: 'Missing' },
        { signal: new AbortController().signal } as never,
      ),
    (error: unknown) =>
      error instanceof DayflowError && error.code === 'bridge_error' && error.message === 'No such category.',
  );
});

test('an already-cancelled call never opens the socket', async () => {
  const controller = new AbortController();
  controller.abort();
  requests.length = 0;
  await assert.rejects(
    () =>
      toolNamed(enabledTools, 'dayflow_update_category').execute(
        { name: 'Work', color: '#000000' },
        { signal: controller.signal } as never,
      ),
    (error: unknown) => error instanceof DayflowError && /cancelled/.test(error.message),
  );
  assert.equal(requests.length, 0);
});

// --- Native writes on the owned backend -------------------------------------
// The three dual-backend tools below must work with no Dayflow app and no
// edit switch. The shipped bridge tests above stay untouched: a Dayflow
// profile keeps the bridge path, while these tests prove the native path.

test('an owned profile edits a card natively with no app and no edit switch', async () => {
  const journalPath = journalWithCard({
    id: 7,
    title: 'Original title',
    category: 'Work',
    payload: JSON.stringify({ app: { confidence: 0.5 }, note: 'keep me' }),
  });
  const tools = toolMap(writeTools(ownedRuntime(journalPath)));
  requests.length = 0;

  const value = await toolNamed(tools, 'dayflow_update_activity').execute(
    { record_id: 7, title: '  Corrected title  ' },
    executionContext(),
  );

  assert.deepEqual(value, { activity: { record_id: 7, title: 'Corrected title', category: 'Work' } });
  assert.equal(requests.length, 0, 'an owned edit never opens the bridge');

  const row = readJournal(journalPath, (db) =>
    db.prepare('SELECT title, category, payload_json, source_id FROM activities WHERE id = 7').get(),
  ) as Record<string, unknown>;
  assert.equal(row.title, 'Corrected title');
  assert.equal(row.category, 'Work');
  assert.equal(row.source_id, 'dayflow', 'the row stays an imported row');

  const payload = JSON.parse(String(row.payload_json)) as Record<string, unknown>;
  assert.equal(payload._local_edit, true);
  assert.equal(typeof payload._local_edit_at, 'string');
  assert.ok(!Number.isNaN(Date.parse(String(payload._local_edit_at))), 'the marker carries a timestamp');
  assert.deepEqual(payload.app, { confidence: 0.5 }, 'every other payload key is kept');
  assert.equal(payload.note, 'keep me');
});

test('an owned update reports not_found for a missing or deleted card', async () => {
  const journalPath = journalWithCard({ id: 1, title: 'Live card' });
  readJournal(journalPath, (db) => seedCard(db, { id: 2, title: 'Deleted card', isDeleted: 1 }));
  const tools = toolMap(writeTools(ownedRuntime(journalPath)));

  for (const recordId of [99, 2]) {
    await assert.rejects(
      () => toolNamed(tools, 'dayflow_update_activity').execute({ record_id: recordId, title: 'Nope' }, executionContext()),
      (error: unknown) =>
        error instanceof DayflowError &&
        error.code === 'not_found' &&
        new RegExp(`No activity with record ID ${String(recordId)}`).test(error.message),
      `record ${String(recordId)}`,
    );
  }

  const rows = readJournal(journalPath, (db) =>
    db.prepare('SELECT id, title, is_deleted FROM activities ORDER BY id').all(),
  ) as Record<string, unknown>[];
  assert.deepEqual(
    rows.map((row) => [row.id, row.title, row.is_deleted]),
    [
      [1, 'Live card', 0],
      [2, 'Deleted card', 1],
    ],
    'a refused update changes nothing',
  );
});

test('an owned delete soft-deletes the card and its observations natively', async () => {
  const journalPath = journalWithCard({
    id: 5,
    title: 'Delete me',
    payload: JSON.stringify({ app: { confidence: 0.4 }, note: 'keep me' }),
  });
  readJournal(journalPath, (db) => {
    seedCard(db, { id: 6, title: 'Keep me' });
    seedObservation(db, 50, 5);
    seedObservation(db, 51, 5);
    seedObservation(db, 52, 6);
  });
  const tools = toolMap(writeTools(ownedRuntime(journalPath)));
  requests.length = 0;

  const value = await toolNamed(tools, 'dayflow_delete_activity').execute({ record_id: 5 }, executionContext());
  assert.deepEqual(value, { deleted: { record_id: 5 } });
  assert.equal(requests.length, 0, 'an owned delete never opens the bridge');

  const snapshot = readJournal(journalPath, (db) => ({
    cards: db.prepare('SELECT id, is_deleted, payload_json FROM activities ORDER BY id').all(),
    observations: db.prepare('SELECT id, activity_id, is_deleted FROM observations ORDER BY id').all(),
  })) as {
    cards: Record<string, unknown>[];
    observations: Record<string, unknown>[];
  };
  assert.deepEqual(
    snapshot.cards.map((row) => [row.id, row.is_deleted]),
    [
      [5, 1],
      [6, 0],
    ],
    'nothing is hard-deleted and only the target card is soft-deleted',
  );
  const payload = JSON.parse(String(snapshot.cards[0]?.payload_json)) as Record<string, unknown>;
  assert.equal(payload._local_deleted, true);
  assert.deepEqual(payload.app, { confidence: 0.4 });
  assert.equal(payload.note, 'keep me');
  assert.deepEqual(
    snapshot.observations.map((row) => [row.id, row.activity_id, row.is_deleted]),
    [
      [50, 5, 1],
      [51, 5, 1],
      [52, 6, 0],
    ],
    "the deleted card's observations are soft-deleted too, and no other card's are",
  );

  await assert.rejects(
    () => toolNamed(tools, 'dayflow_delete_activity').execute({ record_id: 5 }, executionContext()),
    (error: unknown) => error instanceof DayflowError && error.code === 'not_found',
    'deleting the same card twice is not_found',
  );
});

test('an owned profile stores a day goal and its categories natively', async () => {
  const journalPath = journalFile('owned-goal');
  readJournal(journalPath, (db) => {
    const insert = db.prepare('INSERT INTO categories (source_id, source_key, name, color_hex) VALUES (?, ?, ?, ?)');
    insert.run('manual', 'category:work', 'Work', '#6A7EFF');
  });
  const tools = toolMap(writeTools(ownedRuntime(journalPath)));
  requests.length = 0;

  const value = await toolNamed(tools, 'dayflow_set_goal').execute(
    {
      date: '2026-11-20',
      focus_minutes: 180,
      distraction_limit_minutes: 45,
      focus_categories: ['Work'],
      distraction_categories: ['Distraction'],
    },
    executionContext(),
  );
  assert.deepEqual(value, {
    focus_minutes: 180,
    distraction_limit_minutes: 45,
    is_skipped: false,
    focus_categories: [{ name: 'Work', color_hex: '#6A7EFF' }],
    distraction_categories: [{ name: 'Distraction' }],
  });
  assert.equal(requests.length, 0, 'an owned goal never opens the bridge');

  const snapshot = readJournal(journalPath, (db) => ({
    goal: db
      .prepare('SELECT source_id, source_key, day, focus_minutes, distraction_limit_minutes FROM goals')
      .get(),
    categories: db
      .prepare('SELECT category_name, role FROM goal_categories ORDER BY id')
      .all(),
  })) as { goal: Record<string, unknown>; categories: Record<string, unknown>[] };
  assert.equal(snapshot.goal.source_id, 'manual');
  assert.equal(snapshot.goal.source_key, 'goal:2026-11-20');
  assert.equal(snapshot.goal.day, '2026-11-20');
  assert.equal(snapshot.goal.focus_minutes, 180);
  assert.equal(snapshot.goal.distraction_limit_minutes, 45);
  assert.deepEqual(
    snapshot.categories.map((row) => [row.category_name, row.role]),
    [
      ['Work', 'focus'],
      ['Distraction', 'distraction'],
    ],
  );
});

test('an owned goal with no date writes today with the 04:00 boundary', async () => {
  const journalPath = journalFile('owned-goal-today');
  const tools = toolMap(writeTools(ownedRuntime(journalPath)));
  const before = dayWindowContaining(new Date()).dayKey;

  const value = await toolNamed(tools, 'dayflow_set_goal').execute({ focus_minutes: 60 }, executionContext());

  const after = dayWindowContaining(new Date()).dayKey;
  assert.deepEqual(value, {
    focus_minutes: 60,
    is_skipped: false,
    focus_categories: [],
    distraction_categories: [],
  });

  const goal = readJournal(
    journalPath,
    (db) => db.prepare('SELECT day, focus_minutes FROM goals').get(),
  ) as Record<string, unknown>;
  assert.ok(
    [before, after].includes(String(goal.day)),
    `the omitted date resolves to the current Dayflow day, got ${String(goal.day)}`,
  );
  assert.equal(goal.focus_minutes, 60);
});

test('the category tools stay bridge-only on an owned profile', async () => {
  const journalPath = journalFile('owned-categories');
  const tools = toolMap(writeTools(ownedRuntime(journalPath)));
  requests.length = 0;

  const calls: readonly [string, Record<string, unknown>][] = [
    ['dayflow_create_category', { name: 'Focus' }],
    ['dayflow_update_category', { name: 'Work', color: '#000000' }],
    ['dayflow_delete_category', { name: 'Work' }],
  ];
  for (const [name, args] of calls) {
    await assert.rejects(
      () => toolNamed(tools, name).execute(args, executionContext()),
      (error: unknown) =>
        error instanceof DayflowError &&
        error.code === 'invalid_input' &&
        /not part of this release/.test(error.message),
      name,
    );
  }
  assert.equal(requests.length, 0);
});
