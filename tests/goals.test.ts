/**
 * Goal setting, host side: the owned goal write behind `POST
 * /api/dayflow/goals`, its panel projection, and the Dayflow bridge path.
 *
 * These tests use disposable journals under a temporary directory; they never
 * touch the default `$DSH_HOME` journal. The Dayflow bridge path runs against a
 * fake app over a Unix-domain socket, so no real Dayflow app is needed.
 */
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { copyFileSync, mkdtempSync, rmSync } from 'node:fs';
import { createServer } from 'node:net';
import type { Server, Socket } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

import { DayflowError } from '../src/errors.js';
import { panelGoal, setDayGoal, setOwnedDayGoal } from '../src/goals.js';
import { openJournal } from '../src/journal.js';
import { dayGoalPayload } from '../src/queries.js';
import { createFixtureDatabase } from './fixtures/database.js';
import { makeRuntime } from './helpers.js';

const fixture = createFixtureDatabase();
const directory = mkdtempSync(join(tmpdir(), 'dsh-dayflow-goals-'));
after(() => {
  fixture.cleanup();
  rmSync(directory, { recursive: true, force: true });
});

let fileCounter = 0;

/** A fresh journal path inside the disposable directory. */
function journalFile(label: string): string {
  fileCounter += 1;
  return join(directory, `${label}-${fileCounter}.sqlite`);
}

/** Seed the user's own category colors on a fresh owned journal. */
function seedCategories(journalPath: string): void {
  const db = openJournal(journalPath);
  try {
    const insert = db.prepare('INSERT INTO categories (source_id, source_key, name, color_hex) VALUES (?, ?, ?, ?)');
    insert.run('manual', 'category:work', 'Work', '#6A7EFF');
    insert.run('manual', 'category:distraction', 'Distraction', '#FF6B6B');
  } finally {
    db.close();
  }
}

test('the owned write stores a day goal, its categories, and the user category colors', () => {
  const journalPath = journalFile('create');
  seedCategories(journalPath);
  const db = openJournal(journalPath);
  try {
    const goal = setOwnedDayGoal(db, {
      day: '2026-11-20',
      focus_minutes: 240,
      distraction_limit_minutes: 60,
      focus_categories: ['Work', 'Deep Work'],
      distraction_categories: ['Distraction'],
    });
    assert.deepEqual(goal, {
      focus_minutes: 240,
      distraction_limit_minutes: 60,
      is_skipped: false,
      focus_categories: [{ name: 'Work', color_hex: '#6A7EFF' }, { name: 'Deep Work' }],
      distraction_categories: [{ name: 'Distraction', color_hex: '#FF6B6B' }],
    });

    // The day read sees exactly the goal just written.
    const readBack = dayGoalPayload(db, '2026-11-20', true);
    assert.equal(readBack.found, true);
    assert.equal(readBack.focus_minutes, 240);
    assert.equal(readBack.distraction_limit_minutes, 60);
    assert.equal(readBack.is_skipped, false);
    assert.deepEqual(readBack.focus_categories, goal?.focus_categories);
    assert.deepEqual(readBack.distraction_categories, goal?.distraction_categories);

    // The row is the manual goal, un-skipped, with the stable per-day key.
    const goalRow = db
      .prepare('SELECT source_id, source_key, day, focus_minutes, distraction_limit_minutes, payload_json FROM goals')
      .get() as Record<string, unknown>;
    assert.equal(goalRow.source_id, 'manual');
    assert.equal(goalRow.source_key, 'goal:2026-11-20');
    assert.equal(goalRow.day, '2026-11-20');
    assert.equal(goalRow.focus_minutes, 240);
    assert.equal(goalRow.distraction_limit_minutes, 60);
    assert.deepEqual(JSON.parse(String(goalRow.payload_json)), { is_skipped: false });

    // One category row per name, focus first, each carrying its role and color.
    const rows = db
      .prepare('SELECT source_id, source_key, goal_id, category_name, role, payload_json FROM goal_categories ORDER BY id')
      .all() as Record<string, unknown>[];
    assert.deepEqual(
      rows.map((row) => [row.category_name, row.role, row.source_key, JSON.parse(String(row.payload_json))]),
      [
        ['Work', 'focus', 'goal:2026-11-20:focus:Work', { category_name: 'Work', category_color_hex: '#6A7EFF', role: 'focus' }],
        ['Deep Work', 'focus', 'goal:2026-11-20:focus:Deep Work', { category_name: 'Deep Work', role: 'focus' }],
        [
          'Distraction',
          'distraction',
          'goal:2026-11-20:distraction:Distraction',
          { category_name: 'Distraction', category_color_hex: '#FF6B6B', role: 'distraction' },
        ],
      ],
    );
    assert.ok(rows.every((row) => row.source_id === 'manual'));
    assert.ok(rows.every((row) => typeof row.goal_id === 'number'));
  } finally {
    db.close();
  }
});

test('setting the same day again replaces the goal row and its categories', () => {
  const journalPath = journalFile('replace');
  seedCategories(journalPath);
  const db = openJournal(journalPath);
  try {
    setOwnedDayGoal(db, {
      day: '2026-11-21',
      focus_minutes: 240,
      distraction_limit_minutes: 60,
      focus_categories: ['Work'],
      distraction_categories: ['Distraction'],
    });
    const before = db.prepare('SELECT id FROM goals WHERE day = ?').get('2026-11-21') as { id: number };
    // The user had marked the goal skipped; setting it again is opting back in.
    db.prepare('UPDATE goals SET payload_json = ? WHERE id = ?').run('{"is_skipped":true}', before.id);

    const goal = setOwnedDayGoal(db, {
      day: '2026-11-21',
      focus_minutes: 300,
      focus_categories: ['Distraction'],
      distraction_categories: [],
    });
    assert.deepEqual(goal, {
      focus_minutes: 300,
      is_skipped: false,
      focus_categories: [{ name: 'Distraction', color_hex: '#FF6B6B' }],
      distraction_categories: [],
    });
    assert.equal(goal !== null && 'distraction_limit_minutes' in goal, false, 'an omitted limit clears the old one');

    // One goal row, updated in place, and only the newly requested category.
    const goalRows = db.prepare('SELECT id, focus_minutes, distraction_limit_minutes, payload_json FROM goals WHERE day = ?').all('2026-11-21') as Record<string, unknown>[];
    assert.equal(goalRows.length, 1);
    assert.equal(goalRows[0]?.id, before.id);
    assert.equal(goalRows[0]?.focus_minutes, 300);
    assert.equal(goalRows[0]?.distraction_limit_minutes, null);
    assert.deepEqual(JSON.parse(String(goalRows[0]?.payload_json)), { is_skipped: false });
    const categoryRows = db
      .prepare('SELECT role, category_name FROM goal_categories ORDER BY id')
      .all() as Record<string, unknown>[];
    assert.deepEqual(categoryRows.map((row) => ({ role: row.role, category_name: row.category_name })), [
      { role: 'focus', category_name: 'Distraction' },
    ]);
  } finally {
    db.close();
  }
});

test('an imported goal row is left alone while the panel writes a manual row', () => {
  const journalPath = journalFile('imported');
  seedCategories(journalPath);
  const db = openJournal(journalPath);
  try {
    const inserted = db
      .prepare(
        `INSERT INTO goals (source_id, source_key, day, focus_minutes, distraction_limit_minutes, payload_json)
         VALUES ('dayflow', '2026-11-22', '2026-11-22', 120, 30, '{"is_skipped":true}')`,
      )
      .run();
    const importedId = Number(inserted.lastInsertRowid);
    db.prepare(
      `INSERT INTO goal_categories (source_id, source_key, goal_id, category_name, role, payload_json)
       VALUES ('dayflow', 'imported:focus:Work', ?, 'Work', 'focus', '{"category_name":"Work","role":"focus"}')`,
    ).run(importedId);

    // With no manual row the imported goal still reads exactly as shipped.
    assert.equal(dayGoalPayload(db, '2026-11-22', true).focus_minutes, 120);

    const first = setOwnedDayGoal(db, {
      day: '2026-11-22',
      focus_minutes: 180,
      distraction_limit_minutes: 45,
      focus_categories: ['Deep Work'],
      distraction_categories: ['Distraction'],
    });
    assert.deepEqual(first, {
      focus_minutes: 180,
      distraction_limit_minutes: 45,
      is_skipped: false,
      focus_categories: [{ name: 'Deep Work' }],
      distraction_categories: [{ name: 'Distraction', color_hex: '#FF6B6B' }],
    });

    // The write added the user's manual row and left the imported row untouched.
    const manualRow = db
      .prepare(
        `SELECT id, source_id, source_key, focus_minutes, distraction_limit_minutes, payload_json FROM goals
          WHERE day = ? AND source_id = 'manual'`,
      )
      .get('2026-11-22') as Record<string, unknown>;
    assert.equal(manualRow.source_key, 'goal:2026-11-22');
    assert.equal(manualRow.focus_minutes, 180);
    assert.equal(manualRow.distraction_limit_minutes, 45);
    assert.deepEqual(JSON.parse(String(manualRow.payload_json)), { is_skipped: false });
    const importedRow = db
      .prepare('SELECT id, focus_minutes, distraction_limit_minutes, payload_json FROM goals WHERE id = ?')
      .get(importedId) as Record<string, unknown>;
    assert.equal(importedRow.id, importedId);
    assert.equal(importedRow.focus_minutes, 120);
    assert.equal(importedRow.distraction_limit_minutes, 30);
    assert.deepEqual(JSON.parse(String(importedRow.payload_json)), { is_skipped: true });
    const importedCategories = db
      .prepare('SELECT category_name, role FROM goal_categories WHERE goal_id = ?')
      .all(importedId) as Record<string, unknown>[];
    assert.deepEqual(importedCategories.map((row) => [row.category_name, row.role]), [['Work', 'focus']]);

    // Read preference: the panel goal wins over the imported one.
    const readBack = dayGoalPayload(db, '2026-11-22', true);
    assert.equal(readBack.focus_minutes, 180);
    assert.deepEqual(readBack.focus_categories, [{ name: 'Deep Work' }]);

    // A second set updates that same manual row and still never touches the import.
    const manualId = Number(manualRow.id);
    setOwnedDayGoal(db, { day: '2026-11-22', focus_minutes: 200 });
    const rows = db
      .prepare('SELECT id, source_id, focus_minutes FROM goals WHERE day = ? ORDER BY id')
      .all('2026-11-22') as Record<string, unknown>[];
    assert.deepEqual(rows.map((row) => [row.id, row.source_id, row.focus_minutes]), [
      [importedId, 'dayflow', 120],
      [manualId, 'manual', 200],
    ]);
    const replaced = dayGoalPayload(db, '2026-11-22', true);
    assert.equal(replaced.focus_minutes, 200);
    assert.deepEqual(replaced.focus_categories, []);
    assert.equal(replaced.distraction_limit_minutes, undefined);
  } finally {
    db.close();
  }
});

test('a manual goal is read over a newer imported row for the same day', () => {
  const journalPath = journalFile('manual-preference');
  const db = openJournal(journalPath);
  try {
    setOwnedDayGoal(db, { day: '2026-11-23', focus_minutes: 240, focus_categories: ['Work'] });
    // A later import writes a newer app goal for the same day: the manual row
    // still wins, so the panel-set target cannot be displaced by an import.
    db.prepare(
      `INSERT INTO goals (source_id, source_key, day, focus_minutes, distraction_limit_minutes, payload_json)
       VALUES ('dayflow', '2026-11-23', '2026-11-23', 90, 15, '{"is_skipped":false}')`,
    ).run();
    const readBack = dayGoalPayload(db, '2026-11-23', true);
    assert.equal(readBack.focus_minutes, 240);
    assert.deepEqual(readBack.focus_categories, [{ name: 'Work' }]);

    // An imported-only day keeps reading its imported goal as shipped.
    db.prepare(
      `INSERT INTO goals (source_id, source_key, day, focus_minutes, distraction_limit_minutes, payload_json)
       VALUES ('dayflow', '2026-11-24', '2026-11-24', 90, 15, '{"is_skipped":false}')`,
    ).run();
    assert.equal(dayGoalPayload(db, '2026-11-24', true).focus_minutes, 90);
  } finally {
    db.close();
  }
});

test('setting one day leaves another day goal untouched', () => {
  const journalPath = journalFile('other-day');
  const db = openJournal(journalPath);
  try {
    setOwnedDayGoal(db, { day: '2026-11-24', focus_minutes: 90 });
    setOwnedDayGoal(db, { day: '2026-11-25', focus_minutes: 120, focus_categories: ['Work'] });
    setOwnedDayGoal(db, { day: '2026-11-24', focus_minutes: 180 });

    const other = dayGoalPayload(db, '2026-11-25', true);
    assert.equal(other.focus_minutes, 120);
    assert.deepEqual(other.focus_categories, [{ name: 'Work' }]);
    const rows = db
      .prepare('SELECT day, focus_minutes FROM goals ORDER BY day')
      .all() as Record<string, unknown>[];
    assert.deepEqual(rows.map((row) => [row.day, row.focus_minutes]), [
      ['2026-11-24', 180],
      ['2026-11-25', 120],
    ]);
  } finally {
    db.close();
  }
});

test('the panel projection is null for a day without a goal', () => {
  const journalPath = journalFile('empty');
  const db = openJournal(journalPath);
  try {
    assert.equal(panelGoal(dayGoalPayload(db, '2026-11-26', true)), null);
  } finally {
    db.close();
  }
});

// ---------------------------------------------------------------------------
// The Dayflow backend: the edit switch and the bridge write
// ---------------------------------------------------------------------------

interface BridgeRequest {
  protocol_version: number;
  operation: string;
  arguments: Record<string, unknown>;
}

const socketPath = join(tmpdir(), `dsh-dayflow-goals-bridge-${process.pid}-${Date.now()}.sock`);
const requests: BridgeRequest[] = [];
/** Where the fake app writes a received goal, when a test wants a read-back. */
let bridgeWritePath: string | undefined;
let server: Server;

/** Write one received `goal_set` into the fake app's database copy. */
function writeDayflowGoal(path: string, args: Record<string, unknown>): void {
  const day = typeof args.date === 'string' ? args.date : '';
  const db = new DatabaseSync(path);
  try {
    db.prepare('DELETE FROM day_goals WHERE day = ?').run(day);
    db.prepare(
      `INSERT INTO day_goals (day, focus_target_minutes, distraction_limit_minutes, is_skipped, created_at, updated_at)
       VALUES (?, ?, ?, 0, 0, 0)`,
    ).run(
      day,
      typeof args.focus_minutes === 'number' ? args.focus_minutes : 0,
      typeof args.distraction_limit_minutes === 'number' ? args.distraction_limit_minutes : 0,
    );
    db.prepare('DELETE FROM day_goal_categories WHERE day = ?').run(day);
    const insert = db.prepare(
      `INSERT INTO day_goal_categories (day, kind, category_id, category_name, category_color_hex, sort_order)
       VALUES (?, ?, ?, ?, ?, ?)`,
    );
    const roles: readonly [string, unknown][] = [
      ['focus', args.focus_categories],
      ['distraction', args.distraction_categories],
    ];
    for (const [kind, entry] of roles) {
      if (!Array.isArray(entry)) continue;
      (entry as string[]).forEach((name, index) => {
        insert.run(day, kind, `${kind}-${String(index)}`, name, kind === 'focus' ? '#123456' : '#654321', index);
      });
    }
  } finally {
    db.close();
  }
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
      if (request.operation === 'goal_set' && bridgeWritePath !== undefined) {
        writeDayflowGoal(bridgeWritePath, request.arguments);
      }
      socket.end(`${JSON.stringify({ ok: true, data: { updated: true } })}\n`);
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
});

test('the Dayflow backend refuses a goal set while edits are off and forwards nothing', async () => {
  requests.length = 0;
  const runtime = makeRuntime(fixture.path, { agentSocket: socketPath, editsEnabled: false });

  await assert.rejects(
    () => setDayGoal(runtime, { day: '2026-10-19', focus_minutes: 120 }),
    (error: unknown) =>
      error instanceof DayflowError &&
      error.code === 'edits_disabled' &&
      /Allow edits/.test(error.message),
  );
  assert.deepEqual(requests, [], 'nothing reaches the app');
});

test('the Dayflow backend forwards goal_set over the bridge and reads the stored goal back', async () => {
  const copyPath = join(directory, 'dayflow-goals-copy.sqlite');
  copyFileSync(fixture.path, copyPath);
  bridgeWritePath = copyPath;
  requests.length = 0;
  try {
    const runtime = makeRuntime(copyPath, { agentSocket: socketPath, editsEnabled: true });
    const goal = await setDayGoal(runtime, {
      day: '2026-10-19',
      focus_minutes: 300,
      distraction_limit_minutes: 45,
      focus_categories: ['Work'],
      distraction_categories: ['Distraction'],
    });

    assert.deepEqual(requests, [
      {
        protocol_version: 1,
        operation: 'goal_set',
        arguments: {
          date: '2026-10-19',
          focus_minutes: 300,
          distraction_limit_minutes: 45,
          focus_categories: ['Work'],
          distraction_categories: ['Distraction'],
        },
      },
    ]);
    assert.deepEqual(goal, {
      focus_minutes: 300,
      distraction_limit_minutes: 45,
      is_skipped: false,
      focus_categories: [{ name: 'Work', color_hex: '#123456' }],
      distraction_categories: [{ name: 'Distraction', color_hex: '#654321' }],
    });
  } finally {
    bridgeWritePath = undefined;
  }
});
