/**
 * Card review/edit, host side.
 *
 * The panel's day view lets the user correct one activity card's title or
 * category, and delete a card together with its observations. On an owned
 * profile both are native writes on the plugin's own journal: no Dayflow app,
 * no edit bridge, and no "Allow edits" switch.
 *
 * Every native write leaves a marker in the row's `payload_json`: `_local_edit`
 * on an update and `_local_deleted` on a delete. The markers are what the
 * importer checks before it rewrites an imported card, so an explicit re-import
 * cannot undo the user's review (see `upsertActivity` in
 * {@link module:dsh-plugin-dayflow/journal}). Every other payload key is kept,
 * so a build that treats the payload as an opaque blob still reads it.
 *
 * Both writers are called inside `withJournalWrite`: the update edits the row
 * in place (its `source_id` is untouched, so an imported card stays imported),
 * and the delete is soft — the activity and its observations get
 * `is_deleted = 1` and nothing is hard-deleted, so a hand edit of the journal
 * can still recover the data.
 * @module dsh-plugin-dayflow/activities
 */

import type { DatabaseSync } from 'node:sqlite';

import { DayflowError } from './errors.js';

/** The longest card title a native update accepts, in characters. */
export const ACTIVITY_TITLE_MAX_CHARS = 200;
/** The longest category name a native update accepts, in characters. */
export const ACTIVITY_CATEGORY_MAX_CHARS = 80;
/** The payload marker an edited card carries; the importer reads it. */
export const LOCAL_EDIT_MARKER = '_local_edit';
/** When the edit was made, as an ISO-8601 timestamp beside the marker. */
export const LOCAL_EDIT_AT_MARKER = '_local_edit_at';
/** The payload marker a deleted card carries; the importer reads it. */
export const LOCAL_DELETED_MARKER = '_local_deleted';

/** What a caller supplies when editing one owned card. */
export interface UpdateOwnedActivityInput {
  /** The activity's record ID; a positive integer. */
  record_id: number;
  /** New title, trimmed; omit to keep the current one. */
  title?: string;
  /** New category name, trimmed; omit to keep the current one. */
  category?: string;
}

/** What a caller supplies when deleting one owned card. */
export interface DeleteOwnedActivityInput {
  /** The activity's record ID; a positive integer. */
  record_id: number;
}

/** The card fields a successful native update wrote. */
export interface ActivityEditPayload {
  record_id: number;
  title: string;
  category: string;
}

/** Answer to a successful native update: the card the journal now holds. */
export interface UpdateOwnedActivityResult {
  activity: ActivityEditPayload;
}

/** Answer to a successful native delete: the card that was soft-deleted. */
export interface DeleteOwnedActivityResult {
  deleted: { record_id: number };
}

/** The columns the native writers read from one activity row. */
interface ActivityRow {
  readonly id?: unknown;
  readonly title?: unknown;
  readonly category?: unknown;
  readonly payload_json?: unknown;
  readonly is_deleted?: unknown;
}

function invalid(message: string): DayflowError {
  return new DayflowError(message, 'invalid_input');
}

function notFound(recordId: unknown): DayflowError {
  return new DayflowError(`No activity with record ID ${String(recordId)}.`, 'not_found');
}

function asText(value: unknown): string | undefined {
  return typeof value === 'string' ? value : undefined;
}

/** Read a row's soft-delete flag; a missing flag reads as live. */
function isDeleted(value: unknown): boolean {
  if (value === true || value === false) return value;
  const number = typeof value === 'number' ? value : typeof value === 'bigint' ? Number(value) : undefined;
  return number !== undefined && number !== 0;
}

/** Read a native write's required positive record ID. */
function requireRecordId(value: unknown): number {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 1) {
    throw invalid('An activity write needs a positive record ID.');
  }
  return value;
}

/**
 * Read one optional card field from untrusted input.
 *
 * The value is trimmed, so a blank or whitespace-only value is refused instead
 * of storing an empty title or category; a value over the row's bound is
 * refused instead of being truncated.
 * @param value - the untrusted `title` or `category` field.
 * @param field - which field this is, for the error text and the bound.
 * @returns the trimmed text, or undefined when the caller omitted the field.
 */
export function readActivityField(value: unknown, field: 'title' | 'category'): string | undefined {
  if (value === undefined) return undefined;
  const maxChars = field === 'title' ? ACTIVITY_TITLE_MAX_CHARS : ACTIVITY_CATEGORY_MAX_CHARS;
  if (typeof value !== 'string') throw invalid(`An activity's ${field} must be a string.`);
  const text = value.trim();
  if (text === '') throw invalid(`An activity's ${field} must not be blank.`);
  if (text.length > maxChars) {
    throw invalid(`An activity's ${field} carries at most ${String(maxChars)} characters.`);
  }
  return text;
}

/**
 * Merge the local markers into a card's payload JSON without losing its keys.
 *
 * An unreadable or non-object blob is replaced by the markers alone: the row's
 * columns are what every read uses, and the marker must survive regardless.
 * @param existing - the row's current `payload_json`.
 * @param markers - the marker entries to set.
 * @returns the merged JSON text.
 */
function payloadWithMarkers(existing: unknown, markers: Record<string, unknown>): string {
  const merged: Record<string, unknown> = {};
  const text = asText(existing);
  if (text !== undefined && text !== '') {
    try {
      const parsed = JSON.parse(text) as unknown;
      if (parsed !== null && typeof parsed === 'object' && !Array.isArray(parsed)) {
        Object.assign(merged, parsed as Record<string, unknown>);
      }
    } catch {
      // An opaque payload blob is not a reason to refuse the user's edit.
    }
  }
  Object.assign(merged, markers);
  return JSON.stringify(merged);
}

/**
 * Load one live card row.
 * @param db - an open owned journal.
 * @param recordId - the validated positive record ID.
 * @returns the row.
 * @throws DayflowError `not_found` when the row is missing or already deleted.
 */
function requireLiveActivity(db: DatabaseSync, recordId: number): ActivityRow {
  const row = db
    .prepare('SELECT id, title, category, payload_json, is_deleted FROM activities WHERE id = ?')
    .get(recordId) as ActivityRow | undefined;
  if (row === undefined || isDeleted(row.is_deleted)) throw notFound(recordId);
  return row;
}

/**
 * Change one owned card's title and/or category.
 *
 * At least one of the two fields is required. The row's `source_id` is left
 * untouched so an imported card stays an imported card, `updated_at` is
 * refreshed, and the payload gains the local-edit markers alongside its
 * existing keys.
 * @param db - an open owned journal.
 * @param input - the validated update.
 * @param now - the edit timestamp; injectable so tests are deterministic.
 * @returns the card the journal now holds.
 */
export function updateOwnedActivity(
  db: DatabaseSync,
  input: UpdateOwnedActivityInput,
  now: Date = new Date(),
): UpdateOwnedActivityResult {
  if (input === undefined || input === null) throw invalid('An activity update is required.');
  const recordId = requireRecordId(input.record_id);
  const title = readActivityField(input.title, 'title');
  const category = readActivityField(input.category, 'category');
  if (title === undefined && category === undefined) {
    throw invalid('An activity update needs a new title or category. Nothing was changed.');
  }
  const row = requireLiveActivity(db, recordId);
  const nextTitle = title ?? asText(row.title) ?? '';
  const nextCategory = category ?? asText(row.category) ?? '';
  const payload = payloadWithMarkers(row.payload_json, {
    [LOCAL_EDIT_MARKER]: true,
    [LOCAL_EDIT_AT_MARKER]: now.toISOString(),
  });
  db.prepare(
    'UPDATE activities SET title = ?, category = ?, payload_json = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
  ).run(nextTitle, nextCategory, payload, recordId);
  return { activity: { record_id: recordId, title: nextTitle, category: nextCategory } };
}

/**
 * Soft-delete one owned card together with its observations.
 *
 * The card's payload gains `_local_deleted` before the flag is set, because the
 * marker is what protects the row from a later import; the activity and every
 * observation row that points at it get `is_deleted = 1`. Nothing is
 * hard-deleted.
 * @param db - an open owned journal.
 * @param input - the validated delete.
 * @returns the record ID that was soft-deleted.
 */
export function deleteOwnedActivity(
  db: DatabaseSync,
  input: DeleteOwnedActivityInput,
): DeleteOwnedActivityResult {
  if (input === undefined || input === null) throw invalid('An activity delete is required.');
  const recordId = requireRecordId(input.record_id);
  const row = requireLiveActivity(db, recordId);
  const payload = payloadWithMarkers(row.payload_json, { [LOCAL_DELETED_MARKER]: true });
  db.prepare('UPDATE activities SET is_deleted = 1, payload_json = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(
    payload,
    recordId,
  );
  db.prepare('UPDATE observations SET is_deleted = 1, updated_at = CURRENT_TIMESTAMP WHERE activity_id = ?').run(
    recordId,
  );
  return { deleted: { record_id: recordId } };
}
