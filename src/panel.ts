/**
 * Host half of the optional Dayflow panel: exact Fetch routes under
 * `/api/dayflow`, served through the connection service so they inherit the
 * browser-trust fence and the session cookie.
 *
 * The routes are registered through a dynamic `connection` injection rather
 * than the plugin's static `inject` list, because a headless composition has no
 * web surface and must still get the tools.
 * @module dsh-plugin-dayflow/panel
 */

import { existsSync } from 'node:fs';
import type { DatabaseSync } from 'node:sqlite';

import type { Context } from '@deepseek-ai/cordis';
import type {} from '@deepseek-ai/dsh-client-connection';

import { compactArgs, dayArgument, readDatabase } from './tools/shared.js';
import { deleteOwnedActivity, readActivityField, updateOwnedActivity } from './activities.js';
import {
  ENDPOINT_LOCAL_CONSENT_TEST_TEXT,
  isLocalEndpointUrl,
  normalizeAnalysisEndpointBaseUrl,
} from './analyse/endpoint.js';
import type { AnalysisAnalyserFallbackReason, ResolvedAnalysisEndpoint } from './analyse/endpoint.js';
import { buildAnalysisStatus } from './analyse/status.js';
import type { AnalysisStatusPayload } from './analyse/status.js';
import { readPanelCloses } from './automation/read.js';
import { sendBridgeOperation } from './bridge.js';
import { buildCardMedia } from './card-media.js';
import { countScreenshotsForDay, readCaptureState, writeCaptureState } from './capture/state.js';
import { readPanelBriefs } from './briefs/read.js';
import { panelGoal, setDayGoal } from './goals.js';
import { journalCategories, withJournal, withJournalWrite } from './journal.js';
import { IconStore } from './icons.js';
import { serveMediaFile } from './media.js';
import type { MediaDirectories } from './media.js';
import { addMemoryClaim, listMemoryClaims } from './memory.js';
import type { MemoryClaimPayload } from './memory.js';
import { getReflection, listReflections, saveReflection } from './reflections.js';
import type { ReflectionPayload } from './reflections.js';
import { applyReviewDecision } from './review-actions.js';
import type { ReviewDecision } from './review-actions.js';
import { listReviewItems } from './review.js';
import {
  attachTaskSession,
  createLongTask,
  detachTaskSession,
  getLongTask,
  listLongTasks,
  scanTaskHistory,
} from './tasks.js';
import type { LongTaskPayload, TaskHistoryDayInput } from './tasks.js';
import { dayWindowContaining, dayWindowForKey, formatDayKey, timeZoneName, weekWindowContaining } from './day.js';
import type { DayWindow } from './day.js';
import { DayflowError, isDayflowError } from './errors.js';
import { defaultFramesDirectory, defaultRecordingsDirectory, defaultVideosDirectory } from './paths.js';
import {
  PANEL_ACTIVITIES_PATH,
  PANEL_ANALYSIS_ENDPOINT_PATH,
  PANEL_ANALYSIS_SETUP_PATH,
  PANEL_ANALYSIS_STATUS_PATH,
  PANEL_AUTOMATION_STATUS_PATH,
  PANEL_CAPTURE_ENABLE_PATH,
  PANEL_CAPTURE_PAUSE_PATH,
  PANEL_CAPTURE_STATUS_PATH,
  PANEL_CARD_MEDIA_PATH,
  PANEL_CONFIG_PATH,
  PANEL_DAY_PATH,
  PANEL_GOAL_SET_PATH,
  PANEL_ICON_PATH,
  PANEL_INSIGHTS_PATH,
  PANEL_MEDIA_PATH,
  PANEL_MEMORY_ADD_PATH,
  PANEL_MONTH_PATH,
  PANEL_REFLECTION_ADD_PATH,
  PANEL_REVIEW_DECIDE_PATH,
  PANEL_SETTINGS_PATH,
  PANEL_SETUP_MIGRATE_PATH,
  PANEL_STORAGE_PATH,
  PANEL_STORAGE_PRUNE_PATH,
  PANEL_TASK_ADD_PATH,
  PANEL_TASK_ATTACH_PATH,
  PANEL_TASK_DETACH_PATH,
  PANEL_TASK_LINK_PATH,
  PANEL_TASK_SCAN_PATH,
  PANEL_WEEK_PATH,
  isMonthKey,
  monthDayKeys,
  shiftDayKey,
} from './panel-contract.js';
import type {
  PanelActivityDeleteResponse,
  PanelActivityUpdateResponse,
  PanelAnalysisEndpointInfo,
  PanelAnalysisEndpointSaveResponse,
  PanelAnalysisEndpointTestResult,
  PanelAnalysisEndpointView,
  PanelAnalysisSetupConsent,
  PanelAnalysisSetupRequest,
  PanelAnalysisSetupResponse,
  PanelAnalysisStatus,
  PanelAutomationStatus,
  PanelAutomationStatusResponse,
  PanelCaptureEnableResponse,
  PanelCapturePermission,
  PanelCaptureStatus,
  PanelCaptureStatusResponse,
  PanelCard,
  PanelCardMediaResponse,
  PanelCategory,
  PanelClaimSummary,
  PanelConfig,
  PanelDay,
  PanelError,
  PanelGoalSetRequest,
  PanelGoalSetResponse,
  PanelInsights,
  PanelMemoryAddRequest,
  PanelMemoryAddResponse,
  PanelMigrationResponse,
  PanelMigrationResult,
  PanelMonth,
  PanelRating,
  PanelReflectionAddRequest,
  PanelReflectionAddResponse,
  PanelReflectionSummary,
  PanelReviewDecisionRequest,
  PanelReviewDecisionResponse,
  PanelReviewItem,
  PanelSettingsResponse,
  PanelSettingsSaveResponse,
  PanelStoragePruneRequest,
  PanelStoragePruneResponse,
  PanelStorageResponse,
  PanelTaskAddRequest,
  PanelTaskAddResponse,
  PanelTaskAttachRequest,
  PanelTaskAttachResponse,
  PanelTaskDetachRequest,
  PanelTaskDetachResponse,
  PanelTaskLinkRequest,
  PanelTaskLinkResponse,
  PanelTaskScanRequest,
  PanelTaskScanResponse,
  PanelTaskSummary,
  PanelWeek,
} from './panel-contract.js';
import {
  activitiesForDay,
  activitiesStartingBetween,
  activityPayload,
  categoryTotals,
  dayCaptures,
  dayGoalPayload,
  dayPendingBatches,
  durationMinutes,
  lastCaptureInWindow,
  pendingBatchesInWindow,
  reviewRatingsForDay,
} from './queries.js';
import type { DayGoalPayload } from './queries.js';
import { SETTINGS_UNAVAILABLE_TEXT, buildPanelSettings, parsePanelSettingsPatch } from './settings.js';
import { pruneFrameStorage, readFrameStorage } from './storage.js';
import type { PanelSettingsBridge } from './settings.js';
import type { ToolRuntime } from './tools/shared.js';

/** Connection members this module uses; typed narrowly so the host stays testable. */
export interface FetchRouteRegistry {
  register(route: {
    path: string;
    methods: readonly string[];
    requestBody: 'buffered' | 'streaming';
    fetch: (request: Request) => Promise<Response>;
  }): () => Promise<void>;
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
    },
  });
}

/** Map a Dayflow failure onto a status the panel can explain. */
function failureResponse(error: unknown): Response {
  if (isDayflowError(error)) {
    const status =
      error.code === 'invalid_input'
        ? 400
        : error.code === 'not_found'
          ? 404
          : error.code === 'no_data' || error.code === 'database_error'
            ? 503
            : 500;
    return jsonResponse({ error: error.message } satisfies PanelError, status);
  }
  return jsonResponse(
    { error: error instanceof Error ? error.message : String(error) } satisfies PanelError,
    500,
  );
}

/** The longest task title the panel's add route accepts, in characters. */
const PANEL_TASK_TITLE_MAX_CHARS = 200;
/** The longest free text the memory and reflection add routes accept. */
const PANEL_ADD_TEXT_MAX_CHARS = 4000;
/** The longest memory subject the panel derives from free text, in characters. */
const PANEL_MEMORY_SUBJECT_MAX_CHARS = 60;
/** How many recent days a history scan covers when the caller states none. */
const PANEL_TASK_SCAN_DEFAULT_DAYS = 14;
/** The most history days one scan may cover. */
const PANEL_TASK_SCAN_MAX_DAYS = 90;
/** The most days one link request may attach. */
const PANEL_TASK_LINK_MAX_DAYS = 90;
/** The most minutes one day goal may target: a whole day. */
const PANEL_GOAL_MAX_MINUTES = 1440;
/** The most category names one goal list may carry after trimming and de-duplication. */
const PANEL_GOAL_MAX_CATEGORIES = 20;

/**
 * Read one JSON object request body.
 *
 * A malformed body is the caller's mistake, not a server failure, so it maps
 * onto the same `invalid_input` code the rest of the validation uses (a 400).
 * @param request - the incoming POST request.
 * @returns the parsed object.
 */
async function readJsonBody(request: Request): Promise<Record<string, unknown>> {
  let parsed: unknown;
  try {
    parsed = await request.json();
  } catch {
    throw new DayflowError('Invalid JSON body.', 'invalid_input');
  }
  if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new DayflowError('The request body must be a JSON object.', 'invalid_input');
  }
  return parsed as Record<string, unknown>;
}

/**
 * Validate one add route's free text.
 * @param value - the untrusted field of the JSON body.
 * @param required - the message for a missing or blank value.
 * @param limit - the message for a value over the route's bound.
 * @param maxChars - the route's bound, in characters after trimming.
 * @returns the trimmed text.
 */
function panelAddText(value: unknown, required: string, limit: string, maxChars: number): string {
  if (typeof value !== 'string' || value.trim() === '') throw new DayflowError(required, 'invalid_input');
  const text = value.trim();
  if (text.length > maxChars) throw new DayflowError(limit, 'invalid_input');
  return text;
}

/**
 * Derive a claim's grouping subject from its free text.
 * @param text - the claim body, already validated.
 * @returns the text itself, or a shortened form ending in an ellipsis.
 */
function memorySubject(text: string): string {
  if (text.length <= PANEL_MEMORY_SUBJECT_MAX_CHARS) return text;
  return `${text.slice(0, PANEL_MEMORY_SUBJECT_MAX_CHARS).trimEnd()}…`;
}

/** Project one long task into the list summary the insights view reads. */
function taskSummary(task: LongTaskPayload): PanelTaskSummary {
  const summary: PanelTaskSummary = {
    id: task.id,
    title: task.title,
    status: task.status,
    origin: task.origin,
    total_minutes: task.total_minutes,
    session_days: task.session_days,
    stalled: task.stalled,
  };
  if (task.last_session_day !== undefined) summary.last_session_day = task.last_session_day;
  if (task.target_date !== undefined) summary.target_date = task.target_date;
  // The panel draws one Unlink action per already-attached day, so the summary
  // carries the day-by-day sessions. A task with no session keeps the field off
  // the wire, exactly like its other absent optional fields.
  if (task.sessions !== undefined && task.sessions.length > 0) {
    summary.sessions = task.sessions.map((session) => ({ day: session.day, minutes: session.minutes }));
  }
  return summary;
}

/** Project one memory claim into the summary the insights view reads. */
function claimSummary(claim: MemoryClaimPayload): PanelClaimSummary {
  return {
    id: claim.id,
    kind: claim.kind,
    subject: claim.subject,
    observed_on: claim.observed_on,
    confidence: claim.confidence,
  };
}

/** Project one reflection into the summary the insights view reads. */
function reflectionSummary(reflection: ReflectionPayload): PanelReflectionSummary {
  return {
    id: reflection.id,
    kind: reflection.kind,
    period_key: reflection.period_key,
    body: reflection.body,
    updated_at: reflection.updated_at,
  };
}

/** Select categories and edit capability from the active backend. */
function panelPreferences(runtime: ToolRuntime): { categories: readonly { name: string; colorHex: string }[]; editsEnabled: boolean } {
  const preferences = runtime.preferences();
  if (runtime.config.dayflow) return preferences;
  const categories = journalCategories(runtime.config.journalPath, runtime.config.databasePath);
  return {
    categories: categories.length > 0 ? categories : preferences.categories,
    // The owned journal is the plugin's own store: a native card edit or delete
    // needs no Dayflow app and no "Allow edits" switch, so an owned profile
    // reports editing as always available. The Dayflow backend keeps the app's
    // own switch above.
    editsEnabled: true,
  };
}

/**
 * Project one day's cards, backlog, and capture freshness into a payload.
 * @param dayKey - the Dayflow day.
 * @param activities - that day's cards, already ordered.
 * @param pendingBatches - batches inside the day still being analyzed.
 * @param lastCaptureAt - the day's last screen capture, when it has one.
 * @param colors - category name to the user's color.
 * @param editsEnabled - the app's edit switch.
 * @param today - the Dayflow day containing now.
 * @returns the stable day payload.
 */
function dayPayload(
  dayKey: string,
  activities: ReturnType<typeof activitiesForDay>,
  pendingBatches: number,
  lastCaptureAt: Date | undefined,
  colors: ReadonlyMap<string, string>,
  editsEnabled: boolean,
  today: string,
): PanelDay {
  const { totals, tracked } = categoryTotals(activities);
  const categories: PanelCategory[] = totals.map((total) => ({
    name: total.name,
    minutes: total.minutes,
    share: total.share,
    color_hex: colors.get(total.name) ?? '#A0AEC0',
  }));

  const payload: PanelDay = {
    date: dayKey,
    today,
    time_zone: timeZoneName(),
    day_boundary_hour: 4,
    cards: activities.map((activity) => activityPayload(activity, false) as PanelCard),
    tracked_minutes: tracked,
    categories,
    pending_batches: pendingBatches,
    edits_enabled: editsEnabled,
  };
  if (lastCaptureAt !== undefined) payload.last_capture_at = lastCaptureAt.toISOString();
  return payload;
}

/**
 * Build one day's panel payload.
 * @param runtime - the plugin runtime.
 * @param date - an optional `YYYY-MM-DD`; omitted means the current Dayflow day.
 * @returns the payload the browser renders.
 */
export function buildPanelDay(runtime: ToolRuntime, date?: string): PanelDay {
  const window = dayArgument(date);
  const preferences = panelPreferences(runtime);
  const colors = new Map(preferences.categories.map((category) => [category.name, category.colorHex]));

  // The goal and the review marks are the user's own records, so they are read
  // on the same connection as the day's screen activity.
  const { activities, pending, lastCapture, goal, ratings } = readDatabase(runtime, (db) => ({
    activities: activitiesForDay(db, window),
    pending: pendingBatchesInWindow(db, window),
    lastCapture: lastCaptureInWindow(db, window),
    goal: dayGoalPayload(db, window.dayKey, !runtime.config.dayflow),
    ratings: reviewRatingsForDay(db, window, !runtime.config.dayflow),
  }));

  const payload = dayPayload(
    window.dayKey,
    activities,
    pending,
    lastCapture,
    colors,
    preferences.editsEnabled,
    formatDayKey(new Date()),
  );
  payload.goal = panelGoal(goal);
  payload.ratings = ratings;
  return payload;
}

/**
 * Build one month of panel payloads for the calendar.
 *
 * Every calendar day is present so the grid can tell a quiet, recorded day from
 * a day with no captures at all; each day reuses the single-day payload shape.
 * @param runtime - the plugin runtime.
 * @param month - an optional `YYYY-MM`; omitted means the current month.
 * @returns the month payload.
 */
export function buildPanelMonth(runtime: ToolRuntime, month?: string): PanelMonth {
  const target = month?.trim() === undefined || month?.trim() === '' ? formatDayKey(new Date()).slice(0, 7) : month.trim();
  if (!isMonthKey(target)) {
    throw new DayflowError(`"${target}" is not a month. Use YYYY-MM, for example 2026-03.`, 'invalid_input');
  }

  const dayKeys = monthDayKeys(target);
  const windows = dayKeys.map((key) => dayArgument(key));
  const firstWindow = windows[0];
  const lastWindow = windows[windows.length - 1];
  const preferences = panelPreferences(runtime);
  const colors = new Map(preferences.categories.map((category) => [category.name, category.colorHex]));
  const owned = !runtime.config.dayflow;

  const { activities, captures, pending, goals, ratings } = readDatabase(runtime, (db) => ({
    activities: activitiesStartingBetween(db, firstWindow.start, lastWindow.end),
    captures: dayCaptures(db, firstWindow.start, lastWindow.end),
    pending: dayPendingBatches(db, firstWindow.start, lastWindow.end),
    // The goal and the review marks are the user's own records, so every
    // calendar day reads them on the same connection as its screen activity.
    goals: new Map<string, DayGoalPayload>(dayKeys.map((key) => [key, dayGoalPayload(db, key, owned)])),
    ratings: new Map<string, PanelRating[]>(
      windows.map((window) => [window.dayKey, reviewRatingsForDay(db, window, owned)]),
    ),
  }));

  const byDay = new Map<string, typeof activities>();
  for (const activity of activities) {
    const key = dayWindowContaining(activity.start).dayKey;
    const bucket = byDay.get(key);
    if (bucket === undefined) byDay.set(key, [activity]);
    else bucket.push(activity);
  }

  const today = formatDayKey(new Date());
  const days = dayKeys.map((key) => {
    const payload = dayPayload(
      key,
      byDay.get(key) ?? [],
      pending.get(key) ?? 0,
      captures.get(key)?.lastCaptureAt,
      colors,
      preferences.editsEnabled,
      today,
    );
    const goal = goals.get(key);
    payload.goal = goal === undefined ? null : panelGoal(goal);
    payload.ratings = ratings.get(key) ?? [];
    return payload;
  });

  return {
    month: target,
    today,
    time_zone: timeZoneName(),
    day_boundary_hour: 4,
    days,
  };
}

/**
 * Build one Monday-anchored week of panel payloads for the swim-lane view.
 * @param runtime - the plugin runtime.
 * @param date - any day inside the wanted week; omitted means the current week.
 * @returns seven consecutive days, Monday first.
 */
export function buildPanelWeek(runtime: ToolRuntime, date?: string): PanelWeek {
  const anchor = date === undefined || date.trim() === '' ? new Date() : dayArgument(date).start;
  const week = weekWindowContaining(anchor);
  const preferences = panelPreferences(runtime);
  const colors = new Map(preferences.categories.map((category) => [category.name, category.colorHex]));
  const owned = !runtime.config.dayflow;

  const mondayKey = formatDayKey(week.start);
  const windows: DayWindow[] = [];
  for (let offset = 0; offset < 7; offset += 1) {
    // Step by calendar day, not by 86_400_000 ms: a daylight-saving boundary
    // would otherwise land the window on the wrong date (or the wrong 4 AM).
    const window = dayWindowForKey(shiftDayKey(mondayKey, offset));
    if (window !== undefined) windows.push(window);
  }

  const { activities, captures, pending, goals, ratings } = readDatabase(runtime, (db) => ({
    activities: activitiesStartingBetween(db, week.start, week.end),
    captures: dayCaptures(db, week.start, week.end),
    pending: dayPendingBatches(db, week.start, week.end),
    // Same as the month view: each of the seven days reads its own goal and
    // review marks on this connection.
    goals: new Map<string, DayGoalPayload>(
      windows.map((window) => [window.dayKey, dayGoalPayload(db, window.dayKey, owned)]),
    ),
    ratings: new Map<string, PanelRating[]>(
      windows.map((window) => [window.dayKey, reviewRatingsForDay(db, window, owned)]),
    ),
  }));

  const byDay = new Map<string, typeof activities>();
  for (const activity of activities) {
    const key = dayWindowContaining(activity.start).dayKey;
    const bucket = byDay.get(key);
    if (bucket === undefined) byDay.set(key, [activity]);
    else bucket.push(activity);
  }

  const today = formatDayKey(new Date());
  const days: PanelDay[] = [];
  for (const window of windows) {
    const payload = dayPayload(
      window.dayKey,
      byDay.get(window.dayKey) ?? [],
      pending.get(window.dayKey) ?? 0,
      captures.get(window.dayKey)?.lastCaptureAt,
      colors,
      preferences.editsEnabled,
      today,
    );
    const goal = goals.get(window.dayKey);
    payload.goal = goal === undefined ? null : panelGoal(goal);
    payload.ratings = ratings.get(window.dayKey) ?? [];
    days.push(payload);
  }

  return {
    week_start: days[0]?.date ?? '',
    week_end: days[6]?.date ?? '',
    today,
    time_zone: timeZoneName(),
    day_boundary_hour: 4,
    days,
  };
}

/**
 * Build the Insights payload from the owned journal.
 *
 * A missing journal is not an error: it is the shape of a fresh install, so the
 * answer is six empty lists and the file is never created by a read.
 * @param runtime - the plugin runtime.
 * @returns the journal's tasks, review queue, memory claims, reflections,
 *   stored day/week briefs, and recent automation closes.
 */
export function buildPanelInsights(runtime: ToolRuntime): PanelInsights {
  const empty: PanelInsights = { tasks: [], review: [], memory: [], reflections: [], briefs: [], closes: [] };
  if (!existsSync(runtime.config.journalPath)) return empty;
  return withJournal(runtime.config.journalPath, (db) => ({
    // The list carries the day-by-day sessions too, so the panel can offer one
    // Unlink per attached day; read each task back with its sessions.
    tasks: listLongTasks(db, { status: 'active', limit: 20 })
      .map((task) => getLongTask(db, task.id))
      .map(taskSummary),
    review: listReviewItems(db, { status: 'proposed', limit: 20 }).map((item) => {
      const summary: PanelReviewItem = {
        id: item.id,
        kind: item.kind,
        status: item.status,
        title: item.title,
        confidence: item.confidence,
      };
      if (item.source_day !== undefined) summary.source_day = item.source_day;
      return summary;
    }),
    memory: listMemoryClaims(db, { limit: 20 }).map(claimSummary),
    reflections: listReflections(db, { limit: 10 }).map(reflectionSummary),
    // Same connection as the rest of the payload: the briefs read is one more
    // query on the journal this call already opened, never a second open.
    briefs: readPanelBriefs(db),
    // The close history is read from the same ledger the scheduler writes, on
    // the same connection: the additive 0.9.1 list, newest closes first. A
    // malformed ledger row is a database error, not a silently shorter history.
    closes: readPanelCloses(db),
  }));
}

/**
 * Read one positive row id from an untrusted JSON body.
 * @param value - the body's id field.
 * @param message - the invalid-input message for a missing or malformed id.
 * @returns the validated id.
 */
function panelPositiveId(value: unknown, message: string): number {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 1) {
    throw new DayflowError(message, 'invalid_input');
  }
  return value;
}

/**
 * Read one positive record ID from an untrusted query string.
 *
 * The card media route addresses a card with `?record_id=N`, so the value
 * arrives as text; a missing, negative, zero, or non-decimal value is the
 * caller's mistake (a 400), not a missing card (a 404).
 * @param value - the raw `record_id` query value.
 * @returns the validated record ID.
 */
function panelRecordId(value: string | null): number {
  if (value === null || !/^[0-9]+$/.test(value)) {
    throw new DayflowError('A card media read needs a positive integer record_id.', 'invalid_input');
  }
  const recordId = Number(value);
  if (!Number.isSafeInteger(recordId) || recordId < 1) {
    throw new DayflowError('A card media read needs a positive integer record_id.', 'invalid_input');
  }
  return recordId;
}

/**
 * Resolve the two directories the card quick look reads.
 *
 * The recordings directory belongs to the Dayflow app and is never written; the
 * frames directory is the plugin's own, resolved beside the configured journal
 * so it agrees with the capture engine. Tests may override either root through
 * the route options.
 * @param runtime - the plugin runtime.
 * @param options - the route options holding the overrides.
 * @returns the two media roots.
 */
function panelMediaDirectories(runtime: ToolRuntime, options: PanelRouteOptions): MediaDirectories {
  return {
    recordingsDirectory: options.mediaDirectories?.recordingsDirectory ?? defaultRecordingsDirectory(),
    framesDirectory: options.mediaDirectories?.framesDirectory ?? defaultFramesDirectory(runtime.config.journalPath),
    videosDirectory:
      options.mediaDirectories?.videosDirectory ?? defaultVideosDirectory(runtime.config.journalPath),
  };
}

/**
 * Read one real `YYYY-MM-DD` day key from an untrusted JSON body.
 * @param value - the body's day field.
 * @param message - the invalid-input message for a missing or impossible day.
 * @returns the validated day key.
 */
function panelDayKey(value: unknown, message: string): string {
  const window = typeof value === 'string' ? dayWindowForKey(value) : undefined;
  if (window === undefined || window.dayKey !== value) {
    throw new DayflowError(message, 'invalid_input');
  }
  return window.dayKey;
}

/**
 * Require the user's explicit confirmation in a panel write body.
 *
 * The panel's writes record the user's own decisions and work log, so every
 * route demands `confirm: true`; a missing or false flag changes nothing.
 * @param body - the parsed request body.
 * @param action - what the route would have done, for the error text.
 */
function panelConfirm(body: { confirm?: unknown }, action: string): void {
  if (body.confirm !== true) {
    throw new DayflowError(
      `A ${action} belongs to the user: send confirm: true once they have agreed. Nothing was changed.`,
      'invalid_input',
    );
  }
}

/**
 * Refuse a Dayflow card write while the app's own "Allow edits" switch is off.
 *
 * The owned backend never reaches this gate: its native write needs no app and
 * no switch. A Dayflow profile forwards the card write over the edit bridge, so
 * the app's switch applies exactly as it does for the editing tools.
 * @param runtime - the plugin runtime.
 */
function requireDayflowEdits(runtime: ToolRuntime): void {
  if (runtime.preferences().editsEnabled) return;
  throw new DayflowError(
    'Editing is off. Turn on "Allow edits" in Dayflow → Settings → AI Tools, then try again.',
    'edits_disabled',
  );
}

/** The decisions the review route accepts; the store enforces kind compatibility. */
const PANEL_REVIEW_DECISIONS: ReadonlySet<string> = new Set<ReviewDecision>([
  'keep',
  'accept',
  'discard',
  'reject',
]);

/**
 * Read one review decision from an untrusted JSON body.
 * @param value - the body's decision field.
 * @returns the validated decision; kind compatibility is the store's rule.
 */
function panelReviewDecision(value: unknown): ReviewDecision {
  if (typeof value !== 'string' || !PANEL_REVIEW_DECISIONS.has(value)) {
    throw new DayflowError(
      "A review decision must be one of 'keep', 'accept', 'discard', or 'reject'.",
      'invalid_input',
    );
  }
  return value as ReviewDecision;
}

/**
 * Read one review decision's options, refusing a malformed note or forever flag.
 * @param body - the parsed request body.
 * @returns the options to pass to the shared decision composer.
 */
function panelReviewOptions(body: { note?: unknown; forever?: unknown }): { forever?: boolean; note?: string } {
  const note = body.note;
  if (note !== undefined && typeof note !== 'string') {
    throw new DayflowError('A review decision note must be a string.', 'invalid_input');
  }
  const forever = body.forever;
  if (forever !== undefined && typeof forever !== 'boolean') {
    throw new DayflowError('A review decision "forever" flag must be a boolean.', 'invalid_input');
  }
  return {
    ...(forever === undefined ? {} : { forever }),
    ...(note === undefined ? {} : { note }),
  };
}

/**
 * Read the first-run analysis consent from an untrusted JSON body.
 *
 * `none` is rejected on purpose: the setup click is the user's explicit
 * decision to analyse, so it must name where frames may go, and the off state
 * is the absence of a setup rather than a choice this route stores.
 * @param value - the body's consent field.
 * @returns the accepted consent.
 */
function panelAnalysisConsent(value: unknown): PanelAnalysisSetupConsent {
  if (value === 'cloud' || value === 'local') return value;
  throw new DayflowError('An analysis setup needs a consent of "cloud" or "local".', 'invalid_input');
}

/**
 * Read one optional analysis model field from an untrusted JSON body.
 *
 * An absent field stays absent so the composition can fill it from the host's
 * default selection; a present one must be a non-blank string, because the
 * profile cannot store a blank provider or model.
 * @param value - the body's `provider` or `model` field.
 * @param field - the field's name, for the error text.
 * @returns the trimmed id, or undefined when the body omitted it.
 */
function panelAnalysisModelField(value: unknown, field: 'provider' | 'model'): string | undefined {
  if (value === undefined) return undefined;
  if (typeof value !== 'string' || value.trim() === '') {
    throw new DayflowError(`An analysis setup needs "${field}" to be a non-empty string when set.`, 'invalid_input');
  }
  return value.trim();
}

/**
 * Read one whole-minute goal target from an untrusted JSON body.
 * @param value - the body's `focus_minutes` or `distraction_limit_minutes`.
 * @param field - the field's name, for the error text.
 * @returns the validated minute count.
 */
function panelGoalMinuteCount(value: unknown, field: string): number {
  if (
    typeof value !== 'number' ||
    !Number.isSafeInteger(value) ||
    value < 0 ||
    value > PANEL_GOAL_MAX_MINUTES
  ) {
    throw new DayflowError(
      `A goal's "${field}" must be whole minutes from 0 to ${String(PANEL_GOAL_MAX_MINUTES)}.`,
      'invalid_input',
    );
  }
  return value;
}

/**
 * Read the required focus target from an untrusted JSON body.
 * @param value - the body's `focus_minutes` field.
 * @returns the validated minute count.
 */
function panelGoalFocusMinutes(value: unknown): number {
  if (value === undefined) {
    throw new DayflowError('A goal needs whole "focus_minutes".', 'invalid_input');
  }
  return panelGoalMinuteCount(value, 'focus_minutes');
}

/**
 * Read the optional distraction budget from an untrusted JSON body.
 * @param value - the body's `distraction_limit_minutes` field.
 * @returns the validated minute count, or undefined when the body omitted it.
 */
function panelGoalDistractionLimit(value: unknown): number | undefined {
  if (value === undefined) return undefined;
  return panelGoalMinuteCount(value, 'distraction_limit_minutes');
}

/**
 * Read one optional goal category list from an untrusted JSON body.
 *
 * The list is the user's own naming of categories, so it is cleaned rather than
 * rejected: each entry is trimmed, blank names are dropped, and a repeated name
 * keeps its first position. A list still longer than the route's bound after
 * that cleanup is refused.
 * @param value - the body's `focus_categories` or `distraction_categories` field.
 * @param field - the field's name, for the error text.
 * @returns the cleaned names.
 */
function panelGoalCategoryNames(value: unknown, field: string): string[] {
  if (value === undefined) return [];
  if (!Array.isArray(value)) {
    throw new DayflowError(`A goal's "${field}" must be a list of category names.`, 'invalid_input');
  }
  const names: string[] = [];
  for (const entry of value) {
    if (typeof entry !== 'string') {
      throw new DayflowError(`A goal's "${field}" must carry only category names.`, 'invalid_input');
    }
    const name = entry.trim();
    if (name === '' || names.includes(name)) continue;
    names.push(name);
    if (names.length > PANEL_GOAL_MAX_CATEGORIES) {
      throw new DayflowError(
        `A goal's "${field}" carries at most ${String(PANEL_GOAL_MAX_CATEGORIES)} category names.`,
        'invalid_input',
      );
    }
  }
  return names;
}

/**
 * Read a scan request's optional day count.
 * @param value - the untrusted `days` field.
 * @returns the day count, defaulting to the panel's two-week window.
 */
function panelScanDays(value: unknown): number {
  if (value === undefined) return PANEL_TASK_SCAN_DEFAULT_DAYS;
  if (
    typeof value !== 'number' ||
    !Number.isSafeInteger(value) ||
    value < 1 ||
    value > PANEL_TASK_SCAN_MAX_DAYS
  ) {
    throw new DayflowError(
      `A history scan covers 1-${String(PANEL_TASK_SCAN_MAX_DAYS)} days.`,
      'invalid_input',
    );
  }
  return value;
}

/** One validated day of a link request. */
interface PanelTaskLinkDay {
  day: string;
  minutes: number;
  activity_ids: number[];
}

/**
 * Validate the link request's day list.
 *
 * The panel sends back the days of a scan preview the user confirmed, so this
 * accepts exactly that shape: a non-empty bounded list of real day keys, whole
 * non-negative minutes, and non-negative activity ids.
 * @param value - the untrusted `days` field.
 * @returns the validated days, in the request's order.
 */
function panelLinkDays(value: unknown): PanelTaskLinkDay[] {
  if (!Array.isArray(value) || value.length === 0) {
    throw new DayflowError('A history link needs at least one day.', 'invalid_input');
  }
  if (value.length > PANEL_TASK_LINK_MAX_DAYS) {
    throw new DayflowError(
      `A history link attaches at most ${String(PANEL_TASK_LINK_MAX_DAYS)} days.`,
      'invalid_input',
    );
  }
  return value.map((entry: unknown, index: number) => {
    const position = String(index + 1);
    if (entry === null || typeof entry !== 'object' || Array.isArray(entry)) {
      throw new DayflowError(`Day ${position} of the history link is not an object.`, 'invalid_input');
    }
    const record = entry as Record<string, unknown>;
    const window = typeof record.day === 'string' ? dayWindowForKey(record.day) : undefined;
    if (window === undefined || window.dayKey !== record.day) {
      throw new DayflowError(`Day ${position} of the history link needs a real YYYY-MM-DD day.`, 'invalid_input');
    }
    if (typeof record.minutes !== 'number' || !Number.isSafeInteger(record.minutes) || record.minutes < 0) {
      throw new DayflowError(`Day ${position} of the history link needs non-negative whole minutes.`, 'invalid_input');
    }
    const activityIds = record.activity_ids;
    if (
      !Array.isArray(activityIds) ||
      activityIds.some((id) => typeof id !== 'number' || !Number.isSafeInteger(id) || id < 0)
    ) {
      throw new DayflowError(`Day ${position} of the history link needs non-negative activity ids.`, 'invalid_input');
    }
    return { day: window.dayKey, minutes: record.minutes, activity_ids: [...(activityIds as number[])] };
  });
}

/**
 * Collect the last `days` Dayflow days of activity as history-scanner input.
 *
 * The active backend supplies the days (Dayflow's app database, or the owned
 * journal), while the task itself always lives in the owned journal. Days with
 * no captured activity are left out instead of handed over empty.
 * @param runtime - the plugin runtime.
 * @param days - how many recent days to read, newest first.
 * @returns one input per day that has activity.
 */
function taskHistoryDays(runtime: ToolRuntime, days: number): TaskHistoryDayInput[] {
  const today = dayWindowContaining(new Date()).dayKey;
  const inputs: TaskHistoryDayInput[] = [];
  for (let offset = 0; offset < days; offset += 1) {
    // Step by calendar day so a daylight-saving boundary keeps the 4 AM windows.
    const day = shiftDayKey(today, -offset);
    const window = dayWindowForKey(day);
    if (window === undefined) continue;
    const activities = runtime.config.dayflow
      ? readDatabase(runtime, (db) => activitiesForDay(db, window))
      : withJournal(runtime.config.journalPath, (db) => activitiesForDay(db, window));
    if (activities.length === 0) continue;
    inputs.push({
      day,
      activities: activities.map((activity) => ({
        recordId: activity.recordId,
        category: activity.category,
        apps: activity.apps,
        title: activity.title,
        summary: activity.summary,
        minutes: durationMinutes(activity),
      })),
    });
  }
  return inputs;
}

/**
 * Scan a task's recent history for matching activity.
 *
 * A read-only suggestion pass: the days come from the active backend, the
 * scoring reads the owned journal, and nothing is attached. The caller links a
 * preview only when the user confirms it.
 * @param runtime - the plugin runtime.
 * @param taskId - the task to scan for.
 * @param days - how many recent Dayflow days to cover.
 * @returns the scanner's answer in the panel's wire shape.
 */
function panelTaskScan(runtime: ToolRuntime, taskId: number, days: number): PanelTaskScanResponse['scan'] {
  if (!existsSync(runtime.config.journalPath)) {
    // Only a journal task can be scanned, so a missing journal means no task.
    // A read must not create the file just to say that.
    throw new DayflowError(`No long task with id ${String(taskId)}.`, 'not_found');
  }
  const inputs = taskHistoryDays(runtime, days);
  const result = withJournal(runtime.config.journalPath, (db) => scanTaskHistory(db, taskId, inputs));
  return {
    task_id: result.task_id,
    title: result.title,
    days: result.days.map((candidate) => ({
      day: candidate.day,
      minutes: candidate.minutes,
      activity_ids: [...candidate.activity_ids],
      score: candidate.score,
      reasons: [...candidate.reasons],
      titles: [...candidate.titles],
    })),
    total_minutes: result.total_minutes,
    total_days: result.total_days,
  };
}

/** Optional host probes the panel routes can use. */
export interface PanelRouteOptions {
  /**
   * Probes the macOS Screen Recording permission for the capture status line.
   * Only the composition knows whether a provider is mounted, so this stays
   * injected; without a probe the panel reports `unknown` instead of guessing.
   */
  capturePermission?: () => Promise<PanelCapturePermission>;
  /**
   * Builds the analysis status the status route answers with. The composition
   * injects this when it owns the worker; without it the route builds the
   * status from the journal and the configuration itself.
   */
  analysisStatus?: () => Promise<AnalysisStatusPayload> | AnalysisStatusPayload;
  /**
   * The worker's current state. Only read by the route's own status builder,
   * which uses it when no `analysisStatus` builder is injected.
   */
  analysisWorker?: () => { running: boolean };
  /**
   * Builds the automation status the status route answers with. The
   * composition injects this when it owns the scheduler; without it the route
   * builds the scheduled part from the profile's `automation` block and reports
   * an idle, never-run state.
   */
  automationStatus?: () => PanelAutomationStatus | Promise<PanelAutomationStatus>;
  /**
   * Turns the profile's native capture switch on. Only the composition may
   * persist configuration, so it injects this callback (which edits the
   * current profile patch through the host's config editor); the route itself
   * never reads or writes the profile file. Without the callback the route
   * answers a `bridge_error` with the manual-edit instruction instead of
   * pretending the switch changed.
   */
  enableCapture?: () => Promise<void>;
  /**
   * Saves the first-run analysis setup: the user's consent plus the model pair
   * the worker will call. Only the composition may persist configuration, so it
   * injects this callback (which reads the host's default model selection when
   * the body names no pair and edits the current profile patch through the
   * host's config editor); the route itself never reads or writes the profile
   * file. Without the callback the route answers a `bridge_error` with the
   * manual-edit instruction instead of pretending analysis is configured.
   */
  setupAnalysis?: (input: PanelAnalysisSetupRequest) => Promise<void>;
  /**
   * Migrates an existing Dayflow installation onto the owned journal: imports
   * the app's database through the shipped read-only importer, then edits the
   * profile to read the owned journal and record natively. Only the composition
   * may import and persist configuration, so it injects this callback; the
   * route itself opens no database and never reads or writes the profile file.
   * Without the callback the route answers a `bridge_error` with the manual
   * import instruction instead of pretending the migration ran.
   */
  migrateToNative?: () => Promise<PanelMigrationResult>;
  /**
   * The Settings view's bridge: reads the resolved configuration snapshot,
   * reports whether this profile can save it, and persists one validated patch
   * through the host's profile config editor. Only the composition can see the
   * editor and this plugin's loader entry, so this stays injected; without it
   * the route still answers the resolved values, reports `editable: false`, and
   * a write answers a `bridge_error` instead of pretending the profile changed.
   */
  settings?: PanelSettingsBridge;
  /**
   * The direct analysis endpoint's bridge: read the endpoint and its
   * credential's facts, test a candidate endpoint, and persist the endpoint
   * and the API key. Only the composition may reach the host's credential
   * service and config editor, so it injects this; the route itself validates
   * the body and never touches the profile file or the credential store.
   * Without it the GET route still answers from the resolved configuration
   * (with the credential reported unconfigured), and a POST answers a
   * `bridge_error` with 503 instead of pretending the endpoint was saved.
   */
  analysisEndpoint?: PanelAnalysisEndpointBridge;
  /**
   * Why the composition did not use a configured endpoint, when it fell back
   * to the host provider (0.15): `no-credentials` or the defensive
   * `local-consent-requires-localhost`. Injected by the composition, which is
   * the only layer that made the analyser choice; the status line uses it so a
   * configured endpoint never disappears silently.
   */
  analysisEndpointFallback?: () => AnalysisAnalyserFallbackReason | undefined;
  /**
   * Overrides the two media roots the card quick look reads. The defaults are
   * the Dayflow app's recordings directory and the plugin's own frames
   * directory; tests inject a temporary tree so they never read the real Mac's
   * files, and a launch with a non-default data directory can point at it here.
   */
  mediaDirectories?: {
    /** Defaults to {@link defaultRecordingsDirectory}. */
    recordingsDirectory?: string;
    /** Defaults to the frames directory beside the configured journal. */
    framesDirectory?: string;
    /** Defaults to the videos directory beside the configured journal. */
    videosDirectory?: string;
  };
  /**
   * Notifies the mounted capture engine that the user's pause switch changed.
   *
   * The journal write is the source of truth; this hook exists so the recorder's
   * Swift helper hears about the pause immediately (SIGUSR1/SIGUSR2) instead of
   * at the engine's next tick, which is what stops the open video segment within
   * ~1–2 s. Without the hook the journaled pause still applies, one tick later.
   */
  capturePause?: (paused: boolean) => Promise<void> | void;
}

/**
 * The failure text when this profile cannot persist the capture switch: the
 * route without a composition callback and the callback without a config
 * editor both report it, and the user edits the profile patch by hand instead.
 */
export const CAPTURE_ENABLE_UNAVAILABLE_TEXT =
  'This profile cannot save plugin configuration; edit capture.enabled in the profile patch.';

/**
 * The failure text when this profile cannot persist the analysis setup: the
 * route without a composition callback and the callback without a config
 * editor or loader entry both report it, and the user edits the profile patch
 * by hand instead.
 */
export const ANALYSIS_SETUP_UNAVAILABLE_TEXT =
  'This profile cannot save plugin configuration; edit analysis.consent, analysis.provider, and analysis.model in the profile patch.';

/**
 * The failure text when the analysis setup body names no pair and the host has
 * no current default model selection to fill it: the profile must name its own
 * model, because the plugin never guesses a vendor.
 */
export const ANALYSIS_SETUP_NO_DEFAULT_MODEL_TEXT =
  'No default model is selected; choose a DSH default model or name analysis.provider and analysis.model in the profile patch.';

/**
 * The failure text when this profile cannot run the one-time migration: the
 * route without a composition callback and the callback without a config
 * editor both report it, and the user imports by hand instead.
 */
export const MIGRATION_UNAVAILABLE_TEXT =
  'This profile cannot run the one-time Dayflow migration; import with journal_import, then set source: owned and capture.enabled in the profile patch.';

/** The permission the status line reports when no probe is injected. */
const UNPROBED_CAPTURE_PERMISSION: PanelCapturePermission = 'unknown';

/**
 * Run the injected permission probe, turning a probe failure into `unknown`.
 *
 * A missing or broken permission check is not a panel failure: the capture line
 * still has to render, so the route answers instead of returning a 500.
 * @param probe - the host's probe.
 * @returns the probe's answer, or `unknown` when it throws.
 */
async function probeCapturePermission(probe: () => Promise<PanelCapturePermission>): Promise<PanelCapturePermission> {
  try {
    return await probe();
  } catch {
    return UNPROBED_CAPTURE_PERMISSION;
  }
}

/**
 * Count the owned journal's timeline cards.
 *
 * The status line uses this to tell an empty owned journal from one that has
 * imported (or recorded) activities. It is a plain read of the `activities`
 * table on an already-open journal; it never creates the file.
 * @param db - the opened owned journal.
 * @returns the number of activity rows.
 */
function countOwnedActivities(db: DatabaseSync): number {
  const row = db.prepare('SELECT COUNT(*) AS total FROM activities').get() as { total?: number } | undefined;
  return typeof row?.total === 'number' ? row.total : 0;
}

/**
 * Build the capture status the Insights view shows.
 *
 * A missing journal answers all zeros without creating the file: capture has
 * recorded nothing yet, and a status read must stay a read. An existing journal
 * contributes the persisted pause flag, the last frame time, today's native
 * screenshot count, and the owned activity count. The switches themselves
 * always come from the profile.
 *
 * The line also reports the cutover state additively: the resolved `source`, a
 * read-only `dayflow_database_present` check, and `first_run` — capture off, no
 * Dayflow database, and no owned journal yet. `migration_needed` is the
 * existing-Dayflow onboarding signal: the app's database exists to import while
 * the owned journal holds no activities yet. None of these checks creates a
 * file, so reading the status on a fresh profile stays side-effect free.
 * @param runtime - the plugin runtime.
 * @param probe - the host's permission probe.
 * @returns the status payload.
 */
async function buildCaptureStatus(
  runtime: ToolRuntime,
  probe: () => Promise<PanelCapturePermission>,
): Promise<PanelCaptureStatus> {
  const permission = await probeCapturePermission(probe);
  // The cutover detection is a pair of read-only existence checks: the app's
  // database decides whether Dayflow can be read, and the missing journal says
  // the plugin has not recorded anything yet. Neither check creates a file.
  const dayflowDatabasePresent = existsSync(runtime.config.databasePath);
  const journalPresent = existsSync(runtime.config.journalPath);
  const status: PanelCaptureStatus = {
    enabled: runtime.config.capture.enabled,
    paused: false,
    permission,
    analysis_enabled: runtime.config.analysis.enabled,
    analysis_consent: runtime.config.analysis.consent,
    frames_today: 0,
    source: runtime.config.source,
    dayflow_database_present: dayflowDatabasePresent,
    first_run: !runtime.config.capture.enabled && !dayflowDatabasePresent && !journalPresent,
    // An absent journal counts as empty, so the migration signal is exactly
    // "the app database exists and the owned timeline has nothing in it".
    owned_journal_present: journalPresent,
    owned_activity_count: 0,
    migration_needed: dayflowDatabasePresent,
  };
  if (!journalPresent) return status;
  const today = dayWindowContaining(new Date()).dayKey;
  return withJournal(runtime.config.journalPath, (db) => {
    // Dayflow days run 04:00 to 04:00, so "today" is the day containing now.
    const state = readCaptureState(db);
    status.paused = state.paused;
    status.frames_today = countScreenshotsForDay(db, today);
    status.owned_activity_count = countOwnedActivities(db);
    status.migration_needed = dayflowDatabasePresent && status.owned_activity_count === 0;
    if (state.lastFrameAt !== undefined) status.last_frame_at = state.lastFrameAt;
    return status;
  });
}

/**
 * Read the persisted pause flag from the owned journal.
 *
 * The analysis status needs the same flag the capture line shows. A missing or
 * unreadable journal reads as not paused: a status read must not create the
 * file, and analysis is blocked by the switches and the consent gate anyway.
 * @param runtime - the plugin runtime.
 * @returns whether the user paused capture.
 */
function panelCapturePaused(runtime: ToolRuntime): boolean {
  if (!existsSync(runtime.config.journalPath)) return false;
  try {
    return withJournal(runtime.config.journalPath, (db) => readCaptureState(db).paused);
  } catch {
    return false;
  }
}

/**
 * Build the analysis status the Insights view shows.
 *
 * The composition may inject a ready-made builder because it is the only layer
 * that knows the worker's state; when it does not, the route builds the status
 * itself, so a panel registered without options still answers.
 * @param runtime - the plugin runtime.
 * @param options - the route options holding the injected builders.
 * @returns the status response body.
 */
async function buildPanelAnalysisStatus(
  runtime: ToolRuntime,
  options: PanelRouteOptions,
): Promise<PanelAnalysisStatus> {
  if (options.analysisStatus !== undefined) {
    return withEndpointFallback({ analysis: await options.analysisStatus() }, options);
  }
  const worker = options.analysisWorker?.();
  return withEndpointFallback(
    {
      analysis: await buildAnalysisStatus({
        journalPath: runtime.config.journalPath,
        config: runtime.config,
        paused: panelCapturePaused(runtime),
        ...(worker === undefined ? {} : { worker }),
      }),
    },
    options,
  );
}

/**
 * Record why a configured direct endpoint is not in use on the status summary.
 *
 * The status builder reads the configuration, not the composition's analyser
 * choice, so the composition injects the fallback reason and this decorator
 * marks the model summary `source: 'host'` with that reason. A legacy profile
 * (no endpoint, no reason) is untouched, and an injected builder that already
 * reports a model keeps it.
 */
function withEndpointFallback(status: PanelAnalysisStatus, options: PanelRouteOptions): PanelAnalysisStatus {
  const reason = options.analysisEndpointFallback?.();
  if (reason === undefined) return status;
  const model = status.analysis.model;
  if (model === undefined) return status;
  model.source = 'host';
  model.endpointFallback = reason;
  return status;
}

/**
 * Build the automation status the Insights view shows when nothing is injected.
 *
 * The live state belongs to the scheduler, so this fallback reports only what
 * the profile itself says: the switches, the day/week time, and the catch-up
 * window. A run in progress and the last closes are left off because only the
 * scheduler knows them; the line still renders from this answer.
 * @param runtime - the plugin runtime.
 * @returns the scheduled status with no run history.
 */
function buildPanelAutomationStatus(runtime: ToolRuntime): PanelAutomationStatus {
  const automation = runtime.config.automation;
  return {
    enabled: automation.enabled,
    running: false,
    dailyAt: automation.dailyAt,
    weeklyOn: automation.weeklyOn,
    catchUpDays: automation.catchUpDays,
  };
}

/**
 * Build the automation status the Insights view shows.
 *
 * The composition may inject a ready-made builder because it is the only layer
 * that knows the scheduler's run state; when it does not, the route answers the
 * scheduled state from the profile. Either way this is a read: it never opens or
 * creates the journal.
 * @param runtime - the plugin runtime.
 * @param options - the route options holding the injected builder.
 * @returns the status response body.
 */
async function buildPanelAutomation(runtime: ToolRuntime, options: PanelRouteOptions): Promise<PanelAutomationStatusResponse> {
  const automation =
    options.automationStatus === undefined
      ? buildPanelAutomationStatus(runtime)
      : await options.automationStatus();
  return { automation };
}

/**
 * The failure text when this profile cannot test or save the direct analysis
 * endpoint: the route without a composition bridge and the bridge without the
 * credential service, config editor, or loader entry both report it.
 */
export const ANALYSIS_ENDPOINT_UNAVAILABLE_TEXT =
  'This profile cannot store the analysis endpoint or its API key; the host credential service or config editor is unavailable. Edit analysis.endpoint in the profile patch and set DAYFLOW_ANALYSIS_API_KEY instead.';

/**
 * One endpoint save the route hands to the composition.
 *
 * `endpoint` is tri-state on purpose: an object persists the complete endpoint,
 * `null` removes the block (back to the profile's provider/model pair), and
 * `undefined` leaves the profile alone because only the credential changed.
 */
export interface PanelAnalysisEndpointSaveInput {
  endpoint?: ResolvedAnalysisEndpoint | null;
  /** The key to store; omitted when the body sent none or cleared it. */
  apiKey?: string;
  /** Remove the stored key instead of writing one. */
  clearKey?: boolean;
}

/**
 * The composition's direct-endpoint bridge, injected into the panel routes.
 *
 * `read` projects the resolved endpoint and describes the credential without
 * returning its value, `writable` answers whether this profile can persist
 * either half (the credential service owns a write and the config editor owns
 * the endpoint block), `test` sends the minimal connection check against a
 * candidate URL/model/key, and `save` writes the credential and the profile
 * block. The route validates first, so a bad body never reaches any of them.
 */
export interface PanelAnalysisEndpointBridge {
  read: () => Promise<PanelAnalysisEndpointView> | PanelAnalysisEndpointView;
  writable: () => boolean;
  test: (input: {
    baseUrl: string;
    model: string;
    /** The new key to probe; omitted probes the stored key resolved by the host. */
    apiKey?: string;
  }) => Promise<PanelAnalysisEndpointTestResult>;
  save: (input: PanelAnalysisEndpointSaveInput) => Promise<void>;
}

/** The endpoint view built from the resolved configuration when no bridge is injected. */
function panelEndpointView(runtime: ToolRuntime): PanelAnalysisEndpointView {
  const endpoint = runtime.config.analysis.endpoint;
  const endpointInfo = endpoint === undefined ? null : endpointInfoOf(endpoint);
  return { endpoint: endpointInfo, credential: { configured: false, writable: false } };
}

/** Project one resolved endpoint into the wire shape. */
function endpointInfoOf(endpoint: ResolvedAnalysisEndpoint): PanelAnalysisEndpointInfo {
  return {
    baseUrl: endpoint.baseUrl,
    model: endpoint.model,
    ...(endpoint.label === undefined ? {} : { label: endpoint.label }),
  };
}

/** The body keys the direct-endpoint POST accepts; anything else is a caller bug. */
const ANALYSIS_ENDPOINT_BODY_KEYS: ReadonlySet<string> = new Set([
  'baseUrl',
  'model',
  'label',
  'apiKey',
  'clearKey',
]);

/** Reject an endpoint-save body with the route's `invalid_input` code. */
function invalidEndpointBody(message: string): never {
  throw new DayflowError(message, 'invalid_input');
}

/** Read one optional string field of the endpoint body. */
function endpointBodyText(body: Record<string, unknown>, key: string): string | undefined {
  if (!Object.prototype.hasOwnProperty.call(body, key)) return undefined;
  const value = body[key];
  if (typeof value !== 'string') {
    invalidEndpointBody(`The endpoint field "${key}" must be a string. Nothing was saved.`);
  }
  return value.trim();
}

/** Read one optional boolean field of the endpoint body. */
function endpointBodyBoolean(body: Record<string, unknown>, key: string): boolean | undefined {
  if (!Object.prototype.hasOwnProperty.call(body, key)) return undefined;
  const value = body[key];
  if (typeof value !== 'boolean') {
    invalidEndpointBody(`The endpoint field "${key}" must be a boolean. Nothing was saved.`);
  }
  return value;
}

/** What one validated endpoint-save body asks for. */
interface ParsedEndpointSave {
  /** The endpoint to persist: object, `null` to clear, `undefined` to keep. */
  endpoint?: ResolvedAnalysisEndpoint | null;
  /** The new key, when the body carried one. */
  apiKey?: string;
  clearKey: boolean;
  /** The endpoint a test should probe, when there is one. */
  testEndpoint?: ResolvedAnalysisEndpoint;
}

/**
 * Validate one direct-endpoint POST body against the currently resolved endpoint.
 *
 * The merge rule keeps a form save simple and unambiguous: `baseUrl` and
 * `model` are sent together — both non-empty persists the endpoint, both blank
 * clears it, and naming only one is rejected because a half-written endpoint
 * cannot be called. `label` changes the display name (blank removes it), a
 * non-empty `apiKey` is stored and tested, `clearKey` removes the stored key,
 * and the save always probes the effective key (there is no skip). At least one real change is
 * required, so a POST with nothing to do is a caller mistake, not a silent
 * no-op.
 */
function parseAnalysisEndpointSaveBody(
  body: Record<string, unknown>,
  current: ResolvedAnalysisEndpoint | undefined,
): ParsedEndpointSave {
  for (const key of Object.keys(body)) {
    if (!ANALYSIS_ENDPOINT_BODY_KEYS.has(key)) {
      invalidEndpointBody(`Unknown analysis endpoint field ${JSON.stringify(key)}. Nothing was saved.`);
    }
  }

  const baseUrl = endpointBodyText(body, 'baseUrl');
  const model = endpointBodyText(body, 'model');
  const label = endpointBodyText(body, 'label');
  const apiKeyText = endpointBodyText(body, 'apiKey');
  const clearKey = endpointBodyBoolean(body, 'clearKey') ?? false;

  const apiKey = apiKeyText === undefined || apiKeyText === '' ? undefined : apiKeyText;
  if (apiKey !== undefined && clearKey) {
    invalidEndpointBody('Send either a new API key or "clearKey", not both. Nothing was saved.');
  }

  const hasBaseUrl = baseUrl !== undefined;
  const hasModel = model !== undefined;
  if (hasBaseUrl !== hasModel) {
    invalidEndpointBody(
      'Send baseUrl and model together; send both blank to clear the endpoint and fall back to the provider/model pair.',
    );
  }

  let endpoint: ResolvedAnalysisEndpoint | null | undefined;
  if (hasBaseUrl && hasModel) {
    const base = baseUrl ?? '';
    const wantedModel = model ?? '';
    if (base === '' && wantedModel === '') {
      // Both blank is the explicit clear: remove analysis.endpoint so the
      // profile's provider/model pair (or named list) is the call path again.
      endpoint = null;
    } else if (base === '' || wantedModel === '') {
      invalidEndpointBody(
        'A direct endpoint needs both a base URL and a model; send both blank to clear the endpoint.',
      );
    } else {
      const normalizedBase = normalizeAnalysisEndpointBaseUrl(base);
      // A preset label describes the target it came from: keep the current
      // label only while the target is unchanged, so switching URLs without
      // sending a label never leaves a stale preset name behind.
      const sameTarget =
        current !== undefined && current.baseUrl === normalizedBase && current.model === wantedModel;
      const chosenLabel =
        label === undefined ? (sameTarget ? current?.label : undefined) : label === '' ? undefined : label;
      if (chosenLabel !== undefined && chosenLabel.length > 80) {
        invalidEndpointBody(`The endpoint label must be at most 80 characters (received ${String(chosenLabel.length)}).`);
      }
      endpoint = {
        baseUrl: normalizedBase,
        model: wantedModel,
        ...(chosenLabel === undefined ? {} : { label: chosenLabel }),
      };
    }
  } else if (label !== undefined) {
    // A label-only save renames the endpoint the profile already has.
    if (current === undefined) {
      invalidEndpointBody('A label needs a saved endpoint; send baseUrl and model with it.');
    }
    const chosenLabel = label === '' ? undefined : label;
    if (chosenLabel !== undefined && chosenLabel.length > 80) {
      invalidEndpointBody(`The endpoint label must be at most 80 characters (received ${String(chosenLabel.length)}).`);
    }
    endpoint = { baseUrl: current.baseUrl, model: current.model, ...(chosenLabel === undefined ? {} : { label: chosenLabel }) };
  }

  const effectiveEndpoint = endpoint === undefined ? current : endpoint ?? undefined;
  if (apiKey !== undefined && effectiveEndpoint === undefined) {
    invalidEndpointBody('Save the endpoint base URL and model before its API key. Nothing was saved.');
  }
  if (endpoint === undefined && apiKey === undefined && !clearKey && label === undefined) {
    invalidEndpointBody('The request changes nothing: send an endpoint, a label, an API key, or clearKey.');
  }
  return {
    ...(endpoint === undefined ? {} : { endpoint }),
    ...(apiKey === undefined ? {} : { apiKey }),
    clearKey,
    ...(effectiveEndpoint === undefined ? {} : { testEndpoint: effectiveEndpoint }),
  };
}

/**
 * Register the panel's routes when a web connection exists.
 * @param ctx - the plugin context.
 * @param runtime - the plugin runtime.
 * @param options - optional host probes, such as the capture permission probe.
 */
export function registerPanelRoutes(ctx: Context, runtime: ToolRuntime, options: PanelRouteOptions = {}): void {
  const icons = new IconStore(runtime.config.iconDirectory, runtime.config.icons);
  const capturePermission =
    options.capturePermission ?? (async (): Promise<PanelCapturePermission> => UNPROBED_CAPTURE_PERMISSION);
  ctx.inject(['connection'], (connected) => {
    const connection = (connected as unknown as { connection: { fetch: FetchRouteRegistry } }).connection;
    connection.fetch.register({
      path: PANEL_ICON_PATH,
      methods: ['GET'],
      requestBody: 'buffered',
      fetch: async (request) => {
        const domain = new URL(request.url).searchParams.get('domain') ?? '';
        const icon = await icons.get(domain);
        if (icon === undefined) return new Response('not found', { status: 404 });
        return new Response(new Blob([icon.bytes], { type: icon.mediaType }), {
          status: 200,
          headers: {
            'content-type': icon.mediaType,
            'content-length': String(icon.bytes.byteLength),
            // A favicon rarely changes; a week of caching keeps the panel quiet.
            'cache-control': 'public, max-age=604800, immutable',
            'x-content-type-options': 'nosniff',
            'content-security-policy': "default-src 'none'; style-src 'unsafe-inline'; sandbox",
          },
        });
      },
    });
    connection.fetch.register({
      path: PANEL_DAY_PATH,
      methods: ['GET'],
      requestBody: 'buffered',
      fetch: async (request) => {
        try {
          const date = new URL(request.url).searchParams.get('date') ?? undefined;
          return jsonResponse(buildPanelDay(runtime, date));
        } catch (error) {
          return failureResponse(error);
        }
      },
    });
    connection.fetch.register({
      path: PANEL_MONTH_PATH,
      methods: ['GET'],
      requestBody: 'buffered',
      fetch: async (request) => {
        try {
          const month = new URL(request.url).searchParams.get('month') ?? undefined;
          return jsonResponse(buildPanelMonth(runtime, month));
        } catch (error) {
          return failureResponse(error);
        }
      },
    });
    connection.fetch.register({
      path: PANEL_WEEK_PATH,
      methods: ['GET'],
      requestBody: 'buffered',
      fetch: async (request) => {
        try {
          const date = new URL(request.url).searchParams.get('date') ?? undefined;
          return jsonResponse(buildPanelWeek(runtime, date));
        } catch (error) {
          return failureResponse(error);
        }
      },
    });
    connection.fetch.register({
      path: PANEL_INSIGHTS_PATH,
      methods: ['GET'],
      requestBody: 'buffered',
      fetch: async () => {
        try {
          return jsonResponse(buildPanelInsights(runtime));
        } catch (error) {
          return failureResponse(error);
        }
      },
    });
    connection.fetch.register({
      path: PANEL_CONFIG_PATH,
      methods: ['GET'],
      requestBody: 'buffered',
      fetch: async () => jsonResponse({ enabled: runtime.config.panel } satisfies PanelConfig),
    });
    // The Settings view's one exact route: a GET serves the resolved
    // configuration snapshot plus whether this profile can save it, and a POST
    // saves one partial patch. The read projects `runtime.config`, so it never
    // opens a database or the profile file; the write validates the patch's
    // whitelist, types, ranges, and enums first, then hands it to the
    // composition's bridge, which owns the single `configEditor.edit` call. The
    // route itself never reads or writes the profile patch.
    connection.fetch.register({
      path: PANEL_SETTINGS_PATH,
      methods: ['GET', 'POST'],
      requestBody: 'buffered',
      fetch: async (request) => {
        try {
          if (request.method === 'POST') {
            const body = await readJsonBody(request);
            if (options.settings?.write === undefined) {
              throw new DayflowError(SETTINGS_UNAVAILABLE_TEXT, 'bridge_error');
            }
            await options.settings.write(parsePanelSettingsPatch(body.patch));
            return jsonResponse({ saved: true, restart: true } satisfies PanelSettingsSaveResponse);
          }
          return jsonResponse({
            settings: options.settings?.read() ?? buildPanelSettings(runtime),
            editable: options.settings?.editable() ?? false,
          } satisfies PanelSettingsResponse);
        } catch (error) {
          return failureResponse(error);
        }
      },
    });
    // The native capture line: Phase 0 has no recorder yet, so the panel shows
    // the configured state, the system permission, and the persisted pause flag
    // without pretending to have captured anything. The pause write is the one
    // thing the user can change from the line; a later engine honours it.
    connection.fetch.register({
      path: PANEL_CAPTURE_STATUS_PATH,
      methods: ['GET'],
      requestBody: 'buffered',
      fetch: async () => {
        try {
          return jsonResponse({
            capture: await buildCaptureStatus(runtime, capturePermission),
          } satisfies PanelCaptureStatusResponse);
        } catch (error) {
          return failureResponse(error);
        }
      },
    });
    connection.fetch.register({
      path: PANEL_CAPTURE_PAUSE_PATH,
      methods: ['POST'],
      requestBody: 'buffered',
      fetch: async (request) => {
        try {
          const body = await readJsonBody(request);
          const paused = body.paused;
          if (typeof paused !== 'boolean') {
            throw new DayflowError('A capture pause needs a boolean "paused" field.', 'invalid_input');
          }
          withJournalWrite(runtime.config.journalPath, (db) => writeCaptureState(db, { paused }));
          // The journal is the source of truth; the hook delivers the pause to
          // the recorder so its open segment finalizes now, not at the next tick.
          await options.capturePause?.(paused);
          return jsonResponse({
            capture: await buildCaptureStatus(runtime, capturePermission),
          } satisfies PanelCaptureStatusResponse);
        } catch (error) {
          return failureResponse(error);
        }
      },
    });
    // The one-click first run: the panel asks the composition to switch native
    // capture on in the profile. This route never touches the profile file; the
    // injected callback owns the config-editor write. The changed configuration
    // restarts the plugin, so the answer tells the client to reload instead of
    // waiting for a switch this instance will not pick up. A profile that cannot
    // save configuration answers the shipped `{ error }` JSON, not a crash.
    connection.fetch.register({
      path: PANEL_CAPTURE_ENABLE_PATH,
      methods: ['POST'],
      requestBody: 'buffered',
      fetch: async () => {
        try {
          if (options.enableCapture === undefined) {
            throw new DayflowError(CAPTURE_ENABLE_UNAVAILABLE_TEXT, 'bridge_error');
          }
          await options.enableCapture();
          return jsonResponse({
            enabled: true,
            restart: true,
          } satisfies PanelCaptureEnableResponse);
        } catch (error) {
          return failureResponse(error);
        }
      },
    });
    // The existing-Dayflow user's one-time migration: the panel asks the
    // composition to import the app's database into the owned journal and then
    // switch the profile to read it and record natively. This route takes no
    // body, opens neither database, and never touches the profile file: the
    // injected callback owns both, because only the composition can import and
    // persist configuration. The import is a synchronous one-time pass (seconds
    // on a large app database), so this request blocks for its duration. A
    // failed import or config write answers the shipped `{ error }` JSON and
    // leaves the profile reading Dayflow; a profile that cannot run the
    // migration answers the manual-import bridge error instead of a crash.
    connection.fetch.register({
      path: PANEL_SETUP_MIGRATE_PATH,
      methods: ['POST'],
      requestBody: 'buffered',
      fetch: async () => {
        try {
          if (options.migrateToNative === undefined) {
            throw new DayflowError(MIGRATION_UNAVAILABLE_TEXT, 'bridge_error');
          }
          const result = await options.migrateToNative();
          return jsonResponse({ imported: result.imported, restart: true } satisfies PanelMigrationResponse);
        } catch (error) {
          return failureResponse(error);
        }
      },
    });
    // The analysis status line: the switches, the consent gate's answer, the
    // worker's state, and today's job ledger. It is a read, so a missing
    // journal answers zeros instead of being created by the request.
    connection.fetch.register({
      path: PANEL_ANALYSIS_STATUS_PATH,
      methods: ['GET'],
      requestBody: 'buffered',
      fetch: async () => {
        try {
          return jsonResponse((await buildPanelAnalysisStatus(runtime, options)) satisfies PanelAnalysisStatus);
        } catch (error) {
          return failureResponse(error);
        }
      },
    });
    // The analysis half of the first run: one POST that saves where frames may
    // go and which model analyses them. The route validates the body, then hands
    // it to the composition; the callback reads the host's default model
    // selection when the body names no pair and owns the config-editor write.
    // The changed configuration restarts the plugin, so the answer says reload.
    // A profile that cannot save configuration answers the shipped `{ error }`
    // JSON, not a crash, and the route opens no journal and calls no model.
    connection.fetch.register({
      path: PANEL_ANALYSIS_SETUP_PATH,
      methods: ['POST'],
      requestBody: 'buffered',
      fetch: async (request) => {
        try {
          const body = await readJsonBody(request);
          const consent = panelAnalysisConsent(body.consent);
          const provider = panelAnalysisModelField(body.provider, 'provider');
          const model = panelAnalysisModelField(body.model, 'model');
          if (options.setupAnalysis === undefined) {
            throw new DayflowError(ANALYSIS_SETUP_UNAVAILABLE_TEXT, 'bridge_error');
          }
          await options.setupAnalysis({
            consent,
            ...(provider === undefined ? {} : { provider }),
            ...(model === undefined ? {} : { model }),
          });
          return jsonResponse({
            enabled: true,
            restart: true,
          } satisfies PanelAnalysisSetupResponse);
        } catch (error) {
          return failureResponse(error);
        }
      },
    });
    // The direct analysis endpoint (0.15): the supply/reseller preset path. GET
    // serves the resolved endpoint and its credential's facts — never the key.
    // POST validates the body, tests a candidate key against the endpoint before
    // writing anything, then hands the endpoint and the key to the composition,
    // which owns the credential store and the single config-editor write. A
    // profile without that bridge answers 503 instead of pretending to save.
    connection.fetch.register({
      path: PANEL_ANALYSIS_ENDPOINT_PATH,
      methods: ['GET', 'POST'],
      requestBody: 'buffered',
      fetch: async (request) => {
        try {
          const bridge = options.analysisEndpoint;
          if (request.method === 'GET') {
            const view = bridge === undefined ? panelEndpointView(runtime) : await bridge.read();
            return jsonResponse(view satisfies PanelAnalysisEndpointView);
          }

          if (bridge === undefined || !bridge.writable()) {
            throw new DayflowError(ANALYSIS_ENDPOINT_UNAVAILABLE_TEXT, 'bridge_error');
          }
          const body = await readJsonBody(request);
          const parsed = parseAnalysisEndpointSaveBody(body, runtime.config.analysis.endpoint);
          const view = await bridge.read();
          const candidate = parsed.testEndpoint;
          const savesEndpoint = parsed.endpoint === null || parsed.endpoint !== undefined;
          // A read-only credential provider ("writable: false") is refused
          // before the probe, so no call is spent on a save that cannot land.
          if ((parsed.apiKey !== undefined || parsed.clearKey) && view.credential.writable === false) {
            throw new DayflowError(ANALYSIS_ENDPOINT_UNAVAILABLE_TEXT, 'bridge_error');
          }
          // A remote endpoint can never satisfy a local consent; refuse it here
          // as well as at profile load, so a save does not leave the plugin
          // unable to restart. Clearing the endpoint is always allowed.
          if (savesEndpoint && candidate !== undefined && runtime.config.analysis.consent === 'local') {
            if (!isLocalEndpointUrl(candidate.baseUrl)) {
              throw new DayflowError(ENDPOINT_LOCAL_CONSENT_TEST_TEXT, 'invalid_input');
            }
          }
          // Test before save, unconditionally: a bad key/model/path must not
          // reach the profile or the credential store. Every save that persists
          // an endpoint or a key is probed with the effective key — the body's
          // new key, or the stored key resolved server-side when the body sent
          // none (never echoed, never prefetched into the form). There is no
          // skip flag; a profile with neither key cannot save an endpoint (the
          // clear and clear-key actions are exempt because they persist no call
          // target).
          const persistsCallTarget = parsed.apiKey !== undefined || savesEndpoint;
          if (persistsCallTarget && candidate !== undefined) {
            if (parsed.apiKey === undefined && !view.credential.configured) {
              throw new DayflowError(
                'A connection test needs an API key: send the key with the endpoint and it will be stored after the test passes.',
                'invalid_input',
              );
            }
            const tested = await bridge.test({
              baseUrl: candidate.baseUrl,
              model: candidate.model,
              ...(parsed.apiKey === undefined ? {} : { apiKey: parsed.apiKey }),
            });
            if (!tested.ok) {
              throw new DayflowError(
                `Connection test failed: ${tested.error === undefined || tested.error === '' ? 'the endpoint did not answer as a chat completion' : tested.error}`,
                'invalid_input',
              );
            }
          }
          await bridge.save({
            ...(parsed.endpoint === undefined ? {} : { endpoint: parsed.endpoint }),
            ...(parsed.apiKey === undefined ? {} : { apiKey: parsed.apiKey }),
            ...(parsed.clearKey ? { clearKey: true } : {}),
          });
          // The answer is the state the save left behind: the endpoint part is
          // what was just persisted (the runtime config only re-reads after the
          // plugin restarts), and the credential part is a fresh describe().
          const after = await bridge.read();
          const savedEndpoint =
            parsed.endpoint === undefined ? after.endpoint : parsed.endpoint === null ? null : endpointInfoOf(parsed.endpoint);
          return jsonResponse({
            saved: true,
            endpoint: savedEndpoint,
            credential: after.credential,
          } satisfies PanelAnalysisEndpointSaveResponse);
        } catch (error) {
          if (error instanceof DayflowError && error.code === 'bridge_error') {
            return jsonResponse({ error: error.message } satisfies PanelError, 503);
          }
          return failureResponse(error);
        }
      },
    });
    // The automation status line: when the scheduled day and week close run, the
    // last stored close of each, and the catch-up window. The scheduler owns the
    // live state and injects its builder; the fallback reports the profile's
    // schedule only. It is a read, so a missing journal is never created.
    connection.fetch.register({
      path: PANEL_AUTOMATION_STATUS_PATH,
      methods: ['GET'],
      requestBody: 'buffered',
      fetch: async () => {
        try {
          return jsonResponse((await buildPanelAutomation(runtime, options)) satisfies PanelAutomationStatusResponse);
        } catch (error) {
          return failureResponse(error);
        }
      },
    });
    // The three write routes below are the panel's only way to grow the journal:
    // the Insights view stays one page of reads with a small ToDo-style add row
    // per section, and each add writes the owned journal directly.
    connection.fetch.register({
      path: PANEL_TASK_ADD_PATH,
      methods: ['POST'],
      requestBody: 'buffered',
      fetch: async (request) => {
        try {
          const body = (await readJsonBody(request)) as Partial<PanelTaskAddRequest>;
          const title = panelAddText(
            body.title,
            'A task needs a non-empty title.',
            `A task title must be at most ${String(PANEL_TASK_TITLE_MAX_CHARS)} characters.`,
            PANEL_TASK_TITLE_MAX_CHARS,
          );
          const task = withJournalWrite(runtime.config.journalPath, (db) =>
            createLongTask(db, { title, origin: 'user' }),
          );
          return jsonResponse({ task: taskSummary(task) } satisfies PanelTaskAddResponse);
        } catch (error) {
          return failureResponse(error);
        }
      },
    });
    connection.fetch.register({
      path: PANEL_MEMORY_ADD_PATH,
      methods: ['POST'],
      requestBody: 'buffered',
      fetch: async (request) => {
        try {
          const body = (await readJsonBody(request)) as Partial<PanelMemoryAddRequest>;
          const text = panelAddText(
            body.text,
            'A memory needs non-empty text.',
            `A memory must be at most ${String(PANEL_ADD_TEXT_MAX_CHARS)} characters.`,
            PANEL_ADD_TEXT_MAX_CHARS,
          );
          // The user's own words are dated today: the claim describes what they
          // just told the panel, which is the current Dayflow day (04:00 boundary).
          const today = dayWindowContaining(new Date()).dayKey;
          const claim = withJournalWrite(runtime.config.journalPath, (db) =>
            addMemoryClaim(db, {
              kind: 'preference',
              subject: memorySubject(text),
              body: text,
              observed_on: today,
              confidence: 0.7,
              source_days: [today],
            }),
          );
          return jsonResponse({ claim: claimSummary(claim) } satisfies PanelMemoryAddResponse);
        } catch (error) {
          return failureResponse(error);
        }
      },
    });
    connection.fetch.register({
      path: PANEL_REFLECTION_ADD_PATH,
      methods: ['POST'],
      requestBody: 'buffered',
      fetch: async (request) => {
        try {
          const body = (await readJsonBody(request)) as Partial<PanelReflectionAddRequest>;
          const text = panelAddText(
            body.text,
            'A reflection needs non-empty text.',
            `A reflection must be at most ${String(PANEL_ADD_TEXT_MAX_CHARS)} characters.`,
            PANEL_ADD_TEXT_MAX_CHARS,
          );
          const today = dayWindowContaining(new Date()).dayKey;
          const reflection = withJournalWrite(runtime.config.journalPath, (db) => {
            // Adding a line appends to today's saved reflection instead of
            // replacing it, so repeated captures build one day summary.
            const existing = getReflection(db, 'day', today);
            const merged = existing !== undefined && existing.body.trim() !== '' ? `${existing.body}\n${text}` : text;
            return saveReflection(db, { kind: 'day', period: today, body: merged, source_days: [today] });
          });
          return jsonResponse({ reflection: reflectionSummary(reflection) } satisfies PanelReflectionAddResponse);
        } catch (error) {
          return failureResponse(error);
        }
      },
    });
    // The goal write: one POST sets or replaces one day's goal. An owned profile
    // stores it in the journal itself, so setting a target never needs the
    // Dayflow app; a Dayflow profile forwards it over the edit bridge and reads
    // the stored goal back. The body is fully validated before either backend is
    // touched, so invalid input never half-writes a goal.
    connection.fetch.register({
      path: PANEL_GOAL_SET_PATH,
      methods: ['POST'],
      requestBody: 'buffered',
      fetch: async (request) => {
        try {
          const body = (await readJsonBody(request)) as Partial<PanelGoalSetRequest>;
          const date = body.date;
          if (date !== undefined && typeof date !== 'string') {
            throw new DayflowError('A goal date must be a YYYY-MM-DD string.', 'invalid_input');
          }
          const focusMinutes = panelGoalFocusMinutes(body.focus_minutes);
          const distractionLimit = panelGoalDistractionLimit(body.distraction_limit_minutes);
          const focusCategories = panelGoalCategoryNames(body.focus_categories, 'focus_categories');
          const distractionCategories = panelGoalCategoryNames(body.distraction_categories, 'distraction_categories');
          // A list the caller omitted stays off the bridge wire, so the Dayflow
          // app keeps the category list it already had; the owned write rebuilds
          // the lists it is given, so there an omission means an empty list.
          const goal = await setDayGoal(
            runtime,
            {
              day: dayArgument(date).dayKey,
              focus_minutes: focusMinutes,
              ...(distractionLimit === undefined ? {} : { distraction_limit_minutes: distractionLimit }),
              ...(body.focus_categories === undefined ? {} : { focus_categories: focusCategories }),
              ...(body.distraction_categories === undefined ? {} : { distraction_categories: distractionCategories }),
            },
            request.signal,
          );
          return jsonResponse({ goal } satisfies PanelGoalSetResponse);
        } catch (error) {
          return failureResponse(error);
        }
      },
    });
    // The card write: one POST updates a card's title and/or category, or
    // soft-deletes the card together with its observations. An owned profile
    // writes its own journal, so review never needs the Dayflow app; a Dayflow
    // profile forwards the same operation over the edit bridge and keeps the
    // app's own "Allow edits" gate. The body is validated before either backend
    // is touched, so invalid input never half-writes a card.
    connection.fetch.register({
      path: PANEL_ACTIVITIES_PATH,
      methods: ['POST'],
      requestBody: 'buffered',
      fetch: async (request) => {
        try {
          const body = (await readJsonBody(request)) as Record<string, unknown>;
          const action = body.action;
          if (action !== 'update' && action !== 'delete') {
            throw new DayflowError(
              "An activity write needs an action of 'update' or 'delete'.",
              'invalid_input',
            );
          }
          const recordId = panelPositiveId(body.record_id, 'An activity write needs a positive record_id.');
          if (action === 'delete') {
            // A delete owns the user's screen history, so the click has to carry
            // the explicit confirmation the destructive-route pattern demands.
            panelConfirm(body, 'card delete');
            if (runtime.config.dayflow) {
              requireDayflowEdits(runtime);
              await sendBridgeOperation(
                'activity_delete',
                { record_id: recordId },
                { socketPath: runtime.config.agentSocket, signal: request.signal },
              );
              return jsonResponse({ deleted: { record_id: recordId } } satisfies PanelActivityDeleteResponse);
            }
            const deleted = withJournalWrite(runtime.config.journalPath, (db) =>
              deleteOwnedActivity(db, { record_id: recordId }),
            );
            return jsonResponse(deleted satisfies PanelActivityDeleteResponse);
          }
          const title = readActivityField(body.title, 'title');
          const category = readActivityField(body.category, 'category');
          if (title === undefined && category === undefined) {
            throw new DayflowError(
              'An activity update needs a new title or category. Nothing was changed.',
              'invalid_input',
            );
          }
          if (runtime.config.dayflow) {
            requireDayflowEdits(runtime);
            await sendBridgeOperation(
              'activity_update',
              compactArgs({ record_id: recordId, title, category }),
              { socketPath: runtime.config.agentSocket, signal: request.signal },
            );
            // A Dayflow write answers what it sent: the app owns the row, and
            // the client refetches the day route for the card's final state.
            return jsonResponse({
              activity: {
                record_id: recordId,
                ...(title === undefined ? {} : { title }),
                ...(category === undefined ? {} : { category }),
              },
            } satisfies PanelActivityUpdateResponse);
          }
          const updated = withJournalWrite(runtime.config.journalPath, (db) =>
            updateOwnedActivity(db, {
              record_id: recordId,
              ...(title === undefined ? {} : { title }),
              ...(category === undefined ? {} : { category }),
            }),
          );
          return jsonResponse(updated satisfies PanelActivityUpdateResponse);
        } catch (error) {
          return failureResponse(error);
        }
      },
    });
    // A scan reads the active backend's activity and scores it against the task
    // in the owned journal; it writes nothing. Linking is the explicit second
    // step: the user confirms the preview, then each confirmed day becomes a
    // task session (attaching the same day again replaces it, never doubles it).
    connection.fetch.register({
      path: PANEL_TASK_SCAN_PATH,
      methods: ['POST'],
      requestBody: 'buffered',
      fetch: async (request) => {
        try {
          const body = (await readJsonBody(request)) as Partial<PanelTaskScanRequest>;
          const taskId = panelPositiveId(body.task_id, 'A history scan needs a positive task id.');
          const days = panelScanDays(body.days);
          return jsonResponse({ scan: panelTaskScan(runtime, taskId, days) } satisfies PanelTaskScanResponse);
        } catch (error) {
          return failureResponse(error);
        }
      },
    });
    connection.fetch.register({
      path: PANEL_TASK_LINK_PATH,
      methods: ['POST'],
      requestBody: 'buffered',
      fetch: async (request) => {
        try {
          const body = (await readJsonBody(request)) as Partial<PanelTaskLinkRequest>;
          const taskId = panelPositiveId(body.task_id, 'A history link needs a positive task id.');
          const days = panelLinkDays(body.days);
          const task = withJournalWrite(runtime.config.journalPath, (db) => {
            for (const item of days) {
              attachTaskSession(db, taskId, {
                day: item.day,
                minutes: item.minutes,
                activity_ids: item.activity_ids,
              });
            }
            return getLongTask(db, taskId);
          });
          return jsonResponse({
            task: taskSummary(task),
            linked_days: days.map((item) => item.day),
          } satisfies PanelTaskLinkResponse);
        } catch (error) {
          return failureResponse(error);
        }
      },
    });
    // The three routes below are the panel's interactive insights: the user may
    // decide a review item, and attach or detach one day of a long task, without
    // an agent turn. Each is a user-owned write, so each demands confirm: true;
    // the review decision reuses the same composer as the journal_review tool.
    connection.fetch.register({
      path: PANEL_REVIEW_DECIDE_PATH,
      methods: ['POST'],
      requestBody: 'buffered',
      fetch: async (request) => {
        try {
          const body = (await readJsonBody(request)) as Partial<PanelReviewDecisionRequest>;
          panelConfirm(body, 'review decision');
          const id = panelPositiveId(body.id, 'A review decision needs a positive review item id.');
          const decision = panelReviewDecision(body.decision);
          const review = withJournalWrite(runtime.config.journalPath, (db) =>
            applyReviewDecision(db, id, decision, panelReviewOptions(body)),
          );
          return jsonResponse({ review } satisfies PanelReviewDecisionResponse);
        } catch (error) {
          return failureResponse(error);
        }
      },
    });
    connection.fetch.register({
      path: PANEL_TASK_ATTACH_PATH,
      methods: ['POST'],
      requestBody: 'buffered',
      fetch: async (request) => {
        try {
          const body = (await readJsonBody(request)) as Partial<PanelTaskAttachRequest>;
          panelConfirm(body, 'task session attach');
          const id = panelPositiveId(body.id, 'A task session attach needs a positive task id.');
          const day = panelDayKey(body.day, 'A task session attach needs a real YYYY-MM-DD day.');
          const minutes = body.minutes;
          if (typeof minutes !== 'number' || !Number.isSafeInteger(minutes) || minutes < 0) {
            throw new DayflowError('A task session attach needs non-negative whole minutes.', 'invalid_input');
          }
          const note = body.note;
          if (note !== undefined && typeof note !== 'string') {
            throw new DayflowError('A task session note must be a string.', 'invalid_input');
          }
          const activityIds = body.activity_ids;
          if (
            activityIds !== undefined &&
            (!Array.isArray(activityIds) ||
              activityIds.some((entry) => !Number.isSafeInteger(entry) || entry < 0))
          ) {
            throw new DayflowError(
              'A task session attach needs non-negative whole activity ids.',
              'invalid_input',
            );
          }
          const task = withJournalWrite(runtime.config.journalPath, (db) =>
            attachTaskSession(db, id, {
              day,
              minutes,
              ...(note === undefined ? {} : { note }),
              ...(activityIds === undefined ? {} : { activity_ids: activityIds }),
            }),
          );
          return jsonResponse({ task } satisfies PanelTaskAttachResponse);
        } catch (error) {
          return failureResponse(error);
        }
      },
    });
    connection.fetch.register({
      path: PANEL_TASK_DETACH_PATH,
      methods: ['POST'],
      requestBody: 'buffered',
      fetch: async (request) => {
        try {
          const body = (await readJsonBody(request)) as Partial<PanelTaskDetachRequest>;
          panelConfirm(body, 'task session detach');
          const id = panelPositiveId(body.id, 'A task session detach needs a positive task id.');
          const day = panelDayKey(body.day, 'A task session detach needs a real YYYY-MM-DD day.');
          const task = withJournalWrite(runtime.config.journalPath, (db) =>
            detachTaskSession(db, id, day),
          );
          return jsonResponse({ task } satisfies PanelTaskDetachResponse);
        } catch (error) {
          return failureResponse(error);
        }
      },
    });
    // The storage entry: one lazy read of the plugin's own frame storage, and one
    // explicitly confirmed cleanup. The read only walks the frames directory and
    // reads the owned journal, creating neither, and it is deliberately not part
    // of the mount-time capture probe — a directory walk must not ride first run.
    connection.fetch.register({
      path: PANEL_STORAGE_PATH,
      methods: ['GET'],
      requestBody: 'buffered',
      fetch: async () => {
        try {
          return jsonResponse({ storage: await readFrameStorage(runtime) } satisfies PanelStorageResponse);
        } catch (error) {
          return failureResponse(error);
        }
      },
    });
    connection.fetch.register({
      path: PANEL_STORAGE_PRUNE_PATH,
      methods: ['POST'],
      requestBody: 'buffered',
      fetch: async (request) => {
        try {
          const body = (await readJsonBody(request)) as Partial<PanelStoragePruneRequest>;
          const mode = body.mode;
          if (mode !== 'retention' && mode !== 'all') {
            throw new DayflowError(
              "A media cleanup needs a mode of 'retention' or 'all'. Nothing was deleted.",
              'invalid_input',
            );
          }
          const target = body.target ?? 'frames';
          if (target !== 'frames' && target !== 'videos' && target !== 'all') {
            throw new DayflowError(
              "A media cleanup needs a target of 'frames', 'videos', or 'all'. Nothing was deleted.",
              'invalid_input',
            );
          }
          // Cleanup is the panel's one irreversible act: the body must carry the
          // user's explicit confirmation before a single file is touched.
          panelConfirm(body, 'media cleanup');
          const prune = await pruneFrameStorage(runtime, { mode, target });
          return jsonResponse({
            prune,
            storage: await readFrameStorage(runtime),
          } satisfies PanelStoragePruneResponse);
        } catch (error) {
          return failureResponse(error);
        }
      },
    });
    // The quick look: one read that answers the clips or frames recorded inside
    // one card's time range. It opens the active backend read-only, stats the
    // files its screenshot rows point at, and returns URLs under the media route
    // below; it never writes, moves, or deletes a file, and a missing card is a
    // 404 rather than an empty answer.
    connection.fetch.register({
      path: PANEL_CARD_MEDIA_PATH,
      methods: ['GET'],
      requestBody: 'buffered',
      fetch: async (request) => {
        try {
          const recordId = panelRecordId(new URL(request.url).searchParams.get('record_id'));
          const media = await buildCardMedia(runtime, recordId, panelMediaDirectories(runtime, options));
          return jsonResponse({ media } satisfies PanelCardMediaResponse);
        } catch (error) {
          return failureResponse(error);
        }
      },
    });
    // The media byte route the quick-look URLs point at: `kind` picks the
    // directory (the app's recordings or the plugin's frames), `path` is
    // contained to it by real path, and a Range request answers 206 so a clip
    // seeks without a full download. It is a read of one file: no directory
    // listing, no write, and every answer is private and no-store.
    connection.fetch.register({
      path: PANEL_MEDIA_PATH,
      methods: ['GET'],
      requestBody: 'buffered',
      fetch: async (request) => {
        const params = new URL(request.url).searchParams;
        return serveMediaFile(panelMediaDirectories(runtime, options), {
          kind: params.get('kind'),
          path: params.get('path'),
          range: request.headers.get('range'),
        });
      },
    });
  });
}
