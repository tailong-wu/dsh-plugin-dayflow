/**
 * Native card review/edit: the owned activity writers and their markers.
 *
 * The panel edits one activity card's title/category in place and soft-deletes
 * a card with its observations. Both writes leave a marker in the row's
 * `payload_json` that the importer reads, so a later re-import cannot undo the
 * review. These tests use disposable journals under a temporary directory; they
 * never touch the default `$DSH_HOME` journal.
 */
import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import type { DatabaseSync } from 'node:sqlite';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import {
  ACTIVITY_CATEGORY_MAX_CHARS,
  ACTIVITY_TITLE_MAX_CHARS,
  deleteOwnedActivity,
  readActivityField,
  updateOwnedActivity,
} from '../src/activities.js';
import { DayflowError } from '../src/errors.js';
import { openJournal } from '../src/journal.js';

const directory = mkdtempSync(join(tmpdir(), 'dsh-dayflow-activities-'));
after(() => rmSync(directory, { recursive: true, force: true }));

let fileCounter = 0;

/** A fresh journal path inside the disposable directory. */
function journalFile(label: string): string {
  fileCounter += 1;
  return join(directory, `${label}-${fileCounter}.sqlite`);
}

/** One activity row to seed into a fresh journal. */
interface ActivitySeed {
  id: number;
  title: string;
  category?: string;
  summary?: string;
  sourceId?: string;
  sourceKey?: string;
  payload?: string | null;
  isDeleted?: number;
  updatedAt?: string;
}

/**
 * Insert one activity row the way the importer would leave it.
 * @param db - the open journal.
 * @param seed - the row's fields.
 */
function insertActivityRow(db: DatabaseSync, seed: ActivitySeed): void {
  const start = new Date(2026, 10, 22, 9, 0, 0);
  const end = new Date(start.getTime() + 30 * 60_000);
  db.prepare(
    `INSERT INTO activities
       (id, source_id, source_key, start, end, start_ts, end_ts, day, title, summary, category, payload_json, is_deleted, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    seed.id,
    seed.sourceId ?? 'manual',
    seed.sourceKey ?? `activity:${String(seed.id)}`,
    start.toISOString(),
    end.toISOString(),
    Math.floor(start.getTime() / 1000),
    Math.floor(end.getTime() / 1000),
    '2026-11-22',
    seed.title,
    seed.summary ?? '',
    seed.category ?? 'Work',
    seed.payload ?? null,
    seed.isDeleted ?? 0,
    seed.updatedAt ?? '2026-11-22 04:00:00',
  );
}

/**
 * Insert one observation row pointing at an activity.
 * @param db - the open journal.
 * @param id - the observation's row id.
 * @param activityId - the activity it belongs to.
 * @param isDeleted - the row's soft-delete flag.
 */
function insertObservationRow(db: DatabaseSync, id: number, activityId: number, isDeleted = 0): void {
  db.prepare(
    `INSERT INTO observations (id, source_id, source_key, activity_id, start_ts, end_ts, payload_json, is_deleted)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(id, 'manual', `observation:${String(id)}`, activityId, 0, 1, '{}', isDeleted);
}

/** Read one activity row from the open journal. */
function activityRow(db: DatabaseSync, id: number): Record<string, unknown> | undefined {
  return db.prepare('SELECT * FROM activities WHERE id = ?').get(id) as Record<string, unknown> | undefined;
}

/** Read one activity's payload back as an object. */
function payloadOf(db: DatabaseSync, id: number): Record<string, unknown> {
  const raw = String(activityRow(db, id)?.payload_json ?? '{}');
  return JSON.parse(raw) as Record<string, unknown>;
}

/** Assert an asynchronous call fails with a specific Dayflow error code. */
function isCode(error: unknown, code: string): boolean {
  return error instanceof DayflowError && error.code === code;
}

test('a native update changes the title and category and stamps the edit marker', () => {
  const journalPath = journalFile('update');
  const db = openJournal(journalPath);
  try {
    insertActivityRow(db, {
      id: 1,
      title: 'Old title',
      category: 'Work',
      summary: 'The app wrote this summary.',
      sourceId: 'dayflow',
      sourceKey: '3',
      payload: JSON.stringify({ app: { confidence: 0.9 }, note: 'keep me' }),
    });

    const result = updateOwnedActivity(
      db,
      { record_id: 1, title: '  Corrected title  ', category: '  Personal  ' },
      new Date('2026-11-22T10:00:00.000Z'),
    );
    assert.deepEqual(result, {
      activity: { record_id: 1, title: 'Corrected title', category: 'Personal' },
    });

    const row = activityRow(db, 1);
    assert.ok(row);
    assert.equal(row.title, 'Corrected title');
    assert.equal(row.category, 'Personal');
    assert.equal(row.source_id, 'dayflow', 'the row stays an imported row');
    assert.equal(row.source_key, '3');
    assert.equal(row.summary, 'The app wrote this summary.', 'the app text fields are untouched');
    assert.notEqual(row.updated_at, '2026-11-22 04:00:00', 'the write refreshes updated_at');

    // The edit marker is added beside the app payload instead of replacing it.
    const payload = payloadOf(db, 1);
    assert.equal(payload._local_edit, true);
    assert.equal(payload._local_edit_at, '2026-11-22T10:00:00.000Z');
    assert.deepEqual(payload.app, { confidence: 0.9 });
    assert.equal(payload.note, 'keep me');
  } finally {
    db.close();
  }
});

test('a native update with one field keeps the other field', () => {
  const journalPath = journalFile('partial');
  const db = openJournal(journalPath);
  try {
    insertActivityRow(db, { id: 1, title: 'Old title', category: 'Work' });

    const titleOnly = updateOwnedActivity(db, { record_id: 1, title: 'New title' });
    assert.deepEqual(titleOnly, {
      activity: { record_id: 1, title: 'New title', category: 'Work' },
    });
    assert.equal(activityRow(db, 1)?.category, 'Work');

    const categoryOnly = updateOwnedActivity(db, { record_id: 1, category: 'Personal' });
    assert.deepEqual(categoryOnly, {
      activity: { record_id: 1, title: 'New title', category: 'Personal' },
    });
    assert.equal(activityRow(db, 1)?.title, 'New title');
  } finally {
    db.close();
  }
});

test('a native update replaces an unreadable payload blob with the marker alone', () => {
  const journalPath = journalFile('bad-payload');
  const db = openJournal(journalPath);
  try {
    insertActivityRow(db, { id: 1, title: 'Old title', payload: 'not-json' });
    updateOwnedActivity(db, { record_id: 1, title: 'New title' }, new Date('2026-11-22T10:00:00.000Z'));
    assert.deepEqual(payloadOf(db, 1), {
      _local_edit: true,
      _local_edit_at: '2026-11-22T10:00:00.000Z',
    });
  } finally {
    db.close();
  }
});

test('a native update refuses invalid input and writes nothing', () => {
  const journalPath = journalFile('update-invalid');
  const db = openJournal(journalPath);
  try {
    insertActivityRow(db, { id: 1, title: 'Old title', category: 'Work' });
    insertActivityRow(db, { id: 2, title: 'Deleted title', isDeleted: 1 });
    const overlongTitle = 'x'.repeat(ACTIVITY_TITLE_MAX_CHARS + 1);
    const overlongCategory = 'x'.repeat(ACTIVITY_CATEGORY_MAX_CHARS + 1);

    const invalidCases: readonly [string, Record<string, unknown>][] = [
      ['a missing record id', { title: 'Nope' }],
      ['a zero record id', { record_id: 0, title: 'Nope' }],
      ['a negative record id', { record_id: -3, title: 'Nope' }],
      ['a fractional record id', { record_id: 1.5, title: 'Nope' }],
      ['a string record id', { record_id: '1', title: 'Nope' }],
      ['a blank title', { record_id: 1, title: '   ' }],
      ['a non-string title', { record_id: 1, title: 7 }],
      ['an overlong title', { record_id: 1, title: overlongTitle }],
      ['a blank category', { record_id: 1, category: ' ' }],
      ['a non-string category', { record_id: 1, category: 7 }],
      ['an overlong category', { record_id: 1, category: overlongCategory }],
      ['no changed field', { record_id: 1 }],
    ];
    for (const [label, input] of invalidCases) {
      assert.throws(
        () => updateOwnedActivity(db, input as never),
        (error: unknown) => isCode(error, 'invalid_input'),
        label,
      );
    }

    assert.throws(
      () => updateOwnedActivity(db, { record_id: 9, title: 'Nope' }),
      (error: unknown) => isCode(error, 'not_found'),
      'a missing row is not_found',
    );
    assert.throws(
      () => updateOwnedActivity(db, { record_id: 2, title: 'Nope' }),
      (error: unknown) => isCode(error, 'not_found'),
      'a soft-deleted row is not_found',
    );

    // Nothing above changed either row's columns or payload.
    assert.equal(activityRow(db, 1)?.title, 'Old title');
    assert.equal(activityRow(db, 1)?.category, 'Work');
    assert.equal(activityRow(db, 1)?.payload_json, null);
    assert.equal(activityRow(db, 2)?.is_deleted, 1);
  } finally {
    db.close();
  }
});

test('a native delete soft-deletes the card and its observations and writes the marker', () => {
  const journalPath = journalFile('delete');
  const db = openJournal(journalPath);
  try {
    insertActivityRow(db, {
      id: 1,
      title: 'Delete me',
      payload: JSON.stringify({ app: { confidence: 0.4 }, note: 'keep me' }),
    });
    insertActivityRow(db, { id: 2, title: 'Keep me' });
    insertObservationRow(db, 10, 1);
    insertObservationRow(db, 11, 1, 1);
    insertObservationRow(db, 12, 2);

    const result = deleteOwnedActivity(db, { record_id: 1 });
    assert.deepEqual(result, { deleted: { record_id: 1 } });

    // Soft delete: the activity row still exists with is_deleted = 1.
    const rows = db.prepare('SELECT id, is_deleted FROM activities ORDER BY id').all() as Record<string, unknown>[];
    assert.equal(rows.length, 2, 'nothing is hard-deleted');
    assert.deepEqual(
      rows.map((row) => [row.id, row.is_deleted]),
      [
        [1, 1],
        [2, 0],
      ],
    );

    const payload = payloadOf(db, 1);
    assert.equal(payload._local_deleted, true);
    assert.deepEqual(payload.app, { confidence: 0.4 });
    assert.equal(payload.note, 'keep me');

    const observations = db
      .prepare('SELECT id, activity_id, is_deleted FROM observations ORDER BY id')
      .all() as Record<string, unknown>[];
    assert.deepEqual(
      observations.map((row) => [row.id, row.activity_id, row.is_deleted]),
      [
        [10, 1, 1],
        [11, 1, 1],
        [12, 2, 0],
      ],
      "the deleted card's observations are soft-deleted too, and no other card's are",
    );

    // Deleting the same card twice is not_found: the row is already gone from
    // every read, so the second request has nothing to delete.
    assert.throws(
      () => deleteOwnedActivity(db, { record_id: 1 }),
      (error: unknown) => isCode(error, 'not_found'),
    );
  } finally {
    db.close();
  }
});

test('a native delete refuses invalid input and writes nothing', () => {
  const journalPath = journalFile('delete-invalid');
  const db = openJournal(journalPath);
  try {
    insertActivityRow(db, { id: 1, title: 'Keep me' });
    insertObservationRow(db, 10, 1);

    for (const badId of [undefined, null, 0, -1, 1.5, '1']) {
      assert.throws(
        () => deleteOwnedActivity(db, { record_id: badId as never }),
        (error: unknown) => isCode(error, 'invalid_input'),
        `record_id ${String(badId)}`,
      );
    }
    assert.throws(
      () => deleteOwnedActivity(db, { record_id: 9 }),
      (error: unknown) => isCode(error, 'not_found'),
    );

    assert.equal(activityRow(db, 1)?.is_deleted, 0);
    assert.equal(activityRow(db, 1)?.payload_json, null);
    const observation = db.prepare('SELECT is_deleted FROM observations WHERE id = 10').get() as Record<string, unknown>;
    assert.equal(observation.is_deleted, 0);
  } finally {
    db.close();
  }
});

test('the field reader trims, bounds, and rejects blank values', () => {
  assert.equal(readActivityField(undefined, 'title'), undefined);
  assert.equal(readActivityField('  spaced  ', 'title'), 'spaced');
  assert.equal(readActivityField('x'.repeat(ACTIVITY_TITLE_MAX_CHARS), 'title'), 'x'.repeat(ACTIVITY_TITLE_MAX_CHARS));
  assert.equal(readActivityField('x'.repeat(ACTIVITY_CATEGORY_MAX_CHARS), 'category'), 'x'.repeat(ACTIVITY_CATEGORY_MAX_CHARS));
  for (const value of ['', '   ', 7, null, ['title']]) {
    assert.throws(
      () => readActivityField(value, 'title'),
      (error: unknown) => isCode(error, 'invalid_input'),
      `title value ${JSON.stringify(value)}`,
    );
  }
  assert.throws(
    () => readActivityField('x'.repeat(ACTIVITY_CATEGORY_MAX_CHARS + 1), 'category'),
    (error: unknown) => isCode(error, 'invalid_input'),
  );
});
