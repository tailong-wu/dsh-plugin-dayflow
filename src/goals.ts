/**
 * Goal setting, host side.
 *
 * The panel's goal entry writes the user's own day goal, and it has two
 * backends: an owned profile stores the goal in the plugin's journal (`goals`
 * plus one `goal_categories` row per category), while a Dayflow profile forwards
 * the same write to the running app over its edit bridge and reads the stored
 * goal back. The owned write is the native path, so setting a goal never needs
 * the Dayflow app.
 *
 * The category rows carry the user's own colors: a name that exists in the
 * journal's `categories` table stores that `color_hex` beside the name, and an
 * unknown name stores the name alone.
 * @module dsh-plugin-dayflow/goals
 */

import type { DatabaseSync } from 'node:sqlite';

import { sendBridgeOperation } from './bridge.js';
import { queryRows } from './db.js';
import { DayflowError } from './errors.js';
import { withJournalWrite } from './journal.js';
import type { PanelGoal } from './panel-contract.js';
import { dayGoalPayload } from './queries.js';
import type { DayGoalPayload } from './queries.js';
import { compactArgs, readDatabase } from './tools/shared.js';
import type { ToolRuntime } from './tools/shared.js';

/** A validated goal set for one Dayflow day. */
export interface SetDayGoalInput {
  /** The Dayflow day, `YYYY-MM-DD`; the 04:00 boundary is already applied. */
  day: string;
  /** Target focused minutes, 0-1440. */
  focus_minutes: number;
  /** Distraction budget in minutes, 0-1440; omitted means none was stated. */
  distraction_limit_minutes?: number;
  /** Category names that count as focus; omitted means the owned list is empty. */
  focus_categories?: string[];
  /** Category names that count as distraction; omitted means the owned list is empty. */
  distraction_categories?: string[];
}

/**
 * The source every panel-written goal row carries. A re-import moves Dayflow's
 * own rows under `dayflow`, so the user's panel edit stays the newest live goal.
 */
const MANUAL_SOURCE_ID = 'manual';

/**
 * Project a day's goal query result into the panel's shape.
 * @param goal - the goal payload read for the day.
 * @returns the goal, or null when the user set none for that day.
 */
export function panelGoal(goal: DayGoalPayload): PanelGoal | null {
  if (!goal.found) return null;
  const payload: PanelGoal = {
    focus_categories: goal.focus_categories,
    distraction_categories: goal.distraction_categories,
  };
  if (goal.focus_minutes !== undefined) payload.focus_minutes = goal.focus_minutes;
  if (goal.distraction_limit_minutes !== undefined) payload.distraction_limit_minutes = goal.distraction_limit_minutes;
  if (goal.is_skipped !== undefined) payload.is_skipped = goal.is_skipped;
  return payload;
}

/**
 * Set or replace one day's goal on the active backend.
 *
 * An owned profile writes the journal directly, so the answer is read back from
 * the row it just wrote. A Dayflow profile refuses while the app's "Allow edits"
 * switch is off, sends `goal_set` over the edit bridge, and then reads the goal
 * back from the app's database.
 * @param runtime - the plugin runtime.
 * @param input - the validated goal set.
 * @param signal - caller cancellation for the bridge write.
 * @returns the stored goal, or null when the backend stored none.
 */
export async function setDayGoal(
  runtime: ToolRuntime,
  input: SetDayGoalInput,
  signal?: AbortSignal,
): Promise<PanelGoal | null> {
  if (runtime.config.dayflow) return setDayflowDayGoal(runtime, input, signal);
  return withJournalWrite(runtime.config.journalPath, (db) => setOwnedDayGoal(db, input));
}

/**
 * Forward one goal set to the running Dayflow app.
 * @param runtime - a runtime reading the Dayflow backend.
 * @param input - the validated goal set.
 * @param signal - caller cancellation.
 * @returns the goal the app's database now reports.
 */
async function setDayflowDayGoal(
  runtime: ToolRuntime,
  input: SetDayGoalInput,
  signal?: AbortSignal,
): Promise<PanelGoal | null> {
  if (!runtime.preferences().editsEnabled) {
    throw new DayflowError(
      'Editing is off. Turn on "Allow edits" in Dayflow → Settings → AI Tools, then try again.',
      'edits_disabled',
    );
  }
  // The bridge takes the same operation and argument shape the dayflow_set_goal
  // tool sends; a category list the caller omitted stays off the wire, so the
  // app keeps the list it already had instead of receiving an empty one.
  await sendBridgeOperation(
    'goal_set',
    compactArgs({
      date: input.day,
      focus_minutes: input.focus_minutes,
      distraction_limit_minutes: input.distraction_limit_minutes,
      focus_categories: input.focus_categories,
      distraction_categories: input.distraction_categories,
    }),
    { socketPath: runtime.config.agentSocket, ...(signal === undefined ? {} : { signal }) },
  );
  return panelGoal(readDatabase(runtime, (db) => dayGoalPayload(db, input.day, false)));
}

/**
 * Set or replace one day's goal in the owned journal.
 *
 * Only the user's own `source_id = 'manual'` row is ever written: the newest
 * live manual row for the day is updated in place, or a manual row is inserted
 * when the day has none. An imported (`source_id = 'dayflow'`) goal row is left
 * untouched, so a later import can never overwrite the goal the panel set. The
 * selected goal's `goal_categories` rows are rebuilt from the request, and the
 * answer is the goal read back from the journal. The write is one transaction,
 * so a failure never leaves a half-rebuilt goal.
 * @param db - the open owned journal.
 * @param input - the validated goal set.
 * @returns the stored goal, or null when none could be stored.
 */
export function setOwnedDayGoal(db: DatabaseSync, input: SetDayGoalInput): PanelGoal | null {
  const goalKey = `goal:${input.day}`;
  const focusCategories = input.focus_categories ?? [];
  const distractionCategories = input.distraction_categories ?? [];
  // Setting a goal is the user asking to work against it, so it clears a
  // previous "skip this goal" mark the same row may carry.
  const goalJson = JSON.stringify({ is_skipped: false });

  db.exec('BEGIN IMMEDIATE');
  try {
    // Only a manual row is ours to replace: the day may also carry an imported
    // goal, which stays as the importer wrote it.
    const existing = queryRows(
      db,
      `SELECT id FROM goals
        WHERE day = ? AND source_id = ? AND COALESCE(is_deleted, 0) = 0
        ORDER BY id DESC
        LIMIT 1`,
      [input.day, MANUAL_SOURCE_ID],
    )[0];
    let goalId = asInteger(existing?.id);
    if (goalId === undefined) {
      goalId = insertOwnedGoal(db, goalKey, input, goalJson);
    } else {
      db.prepare(
        `UPDATE goals SET focus_minutes = ?, distraction_limit_minutes = ?, payload_json = ?,
         updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
      ).run(input.focus_minutes, input.distraction_limit_minutes ?? null, goalJson, goalId);
    }
    db.prepare('DELETE FROM goal_categories WHERE goal_id = ?').run(goalId);
    insertOwnedGoalCategories(db, goalId, goalKey, focusCategories, distractionCategories);
    db.exec('COMMIT');
  } catch (cause) {
    try {
      db.exec('ROLLBACK');
    } catch {
      // Preserve the original failure when rollback itself cannot run.
    }
    throw cause;
  }
  return panelGoal(dayGoalPayload(db, input.day, true));
}

/**
 * Insert the manual goal row for a day that has no live manual row yet.
 * @returns the new row id.
 */
function insertOwnedGoal(db: DatabaseSync, goalKey: string, input: SetDayGoalInput, goalJson: string): number {
  const inserted = db
    .prepare(
      `INSERT INTO goals (source_id, source_key, day, focus_minutes, distraction_limit_minutes, payload_json)
       VALUES (?, ?, ?, ?, ?, ?)`,
    )
    .run(
      MANUAL_SOURCE_ID,
      goalKey,
      input.day,
      input.focus_minutes,
      input.distraction_limit_minutes ?? null,
      goalJson,
    );
  const id = asInteger(inserted.lastInsertRowid);
  if (id === undefined) throw new DayflowError('Could not read the id of the new day goal.', 'database_error');
  return id;
}

/**
 * Rebuild one goal's category rows, focus list first.
 * @param db - the open owned journal.
 * @param goalId - the goal row the categories belong to.
 * @param goalKey - the goal's stable key, the prefix of each category key.
 * @param focusCategories - the cleaned focus names.
 * @param distractionCategories - the cleaned distraction names.
 */
function insertOwnedGoalCategories(
  db: DatabaseSync,
  goalId: number,
  goalKey: string,
  focusCategories: readonly string[],
  distractionCategories: readonly string[],
): void {
  const insert = db.prepare(
    `INSERT INTO goal_categories (source_id, source_key, goal_id, category_name, role, payload_json)
     VALUES (?, ?, ?, ?, ?, ?)`,
  );
  const roles: readonly [string, readonly string[]][] = [
    ['focus', focusCategories],
    ['distraction', distractionCategories],
  ];
  for (const [role, names] of roles) {
    for (const name of names) {
      const payload: Record<string, unknown> = { category_name: name };
      const color = categoryColorHex(db, name);
      if (color !== undefined) payload.category_color_hex = color;
      payload.role = role;
      insert.run(
        MANUAL_SOURCE_ID,
        `${goalKey}:${role}:${name}`,
        goalId,
        name,
        role,
        JSON.stringify(payload),
      );
    }
  }
}

/**
 * The user's own color for one category name, when the journal knows it.
 * @param db - the open owned journal.
 * @param name - the cleaned category name.
 * @returns the stored hex color, or undefined when the name has none.
 */
function categoryColorHex(db: DatabaseSync, name: string): string | undefined {
  const row = queryRows(db, 'SELECT color_hex FROM categories WHERE name = ? ORDER BY id ASC LIMIT 1', [name])[0];
  const color = typeof row?.color_hex === 'string' ? row.color_hex.trim() : '';
  return color === '' ? undefined : color;
}

/** Read one whole SQLite integer column, tolerating the bigint form. */
function asInteger(value: unknown): number | undefined {
  if (typeof value === 'number') return Number.isSafeInteger(value) ? value : undefined;
  if (typeof value === 'bigint') {
    const number = Number(value);
    return Number.isSafeInteger(number) ? number : undefined;
  }
  return undefined;
}
