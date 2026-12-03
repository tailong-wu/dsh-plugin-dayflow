/**
 * The wire contract shared by the host routes and the browser panel.
 *
 * This module must stay dependency-free and browser-safe: the client bundle
 * imports it, so nothing here may reach for `node:` builtins or host services.
 * The one import below is type-only, so it is erased from the client bundle;
 * it keeps the analysis status wire shape defined once, beside its builder.
 * @module dsh-plugin-dayflow/panel-contract
 */

import type { AnalysisStatusPayload } from './analyse/status.js';
import type { PanelCloseSummary } from './automation/read.js';
import type { PanelBriefSummary } from './briefs/read.js';
import type { MemoryClaimPayload } from './memory.js';
import type { ReviewItemPayload } from './review.js';
import type { LongTaskPayload } from './tasks.js';

export type { PanelCloseSummary } from './automation/read.js';
export type { PanelBriefMemoryHealth, PanelBriefSummary } from './briefs/read.js';

/** One timeline card, as the panel renders it. */
export interface PanelCard {
  record_id: number;
  start: string;
  end: string;
  duration_minutes: number;
  title: string;
  summary: string;
  category: string;
  subcategory?: string;
  apps?: string[];
  distraction_count?: number;
}

/**
 * One media segment of a card's quick look: an mp4 clip or one still frame,
 * served by the read-only `/api/dayflow/media` route.
 *
 * `url` is a same-origin URL under that route, so the browser reads the bytes
 * with the session cookie it already sends; the file never appears in a JSON
 * body. `captured_at` is the segment's first capture instant, ISO 8601 in local
 * time with an explicit offset, the same shape the rest of the panel uses.
 */
export interface PanelCardMediaSegment {
  /** Same-origin URL that serves this segment's bytes. */
  url: string;
  /** First capture instant of the segment, ISO 8601; absent when unknown. */
  captured_at?: string;
  /** The file's size in bytes; absent when it could not be read. */
  file_size?: number;
  /**
   * Which recording the segment came from: the plugin's own native video
   * (`native`) or the imported Dayflow app's clips (`dayflow`). Additive, so an
   * older client that ignores it still plays the URL.
   */
  source?: 'native' | 'dayflow';
}

/** The card a quick-look media answer describes, in raw storage units. */
export interface PanelCardMediaCard {
  /** The activity's record ID. */
  record_id: number;
  /** Card start, Unix epoch **seconds**. */
  start_ts: number;
  /** Card end, Unix epoch **seconds**. */
  end_ts: number;
  title: string;
}

/**
 * One card's quick-look media: the clips or frames recorded inside the card.
 *
 * The route classifies the plugin's own native video segments and every
 * screenshot row overlapping the card's time range: a finalized
 * `<journal dir>/videos/<day>/<startMs>-<endMs>.mp4` segment becomes a native
 * video segment, an mp4 recording under the Dayflow app's recordings directory
 * becomes an imported video segment, and an image under the plugin's own frames
 * directory becomes a frame segment; anything else is skipped. `kind` names
 * which class won — video first (the plugin's own recording before the app's on
 * an owned profile, the app's before the plugin's on a Dayflow profile), then
 * frames — and `segments` carries only that class, in capture order. A read-only
 * answer: it never writes, moves, or deletes a file.
 */
export interface PanelCardMedia {
  card: PanelCardMediaCard;
  /** `video` when clips overlap the card, `frames` for stills only, else `none`. */
  kind: 'video' | 'frames' | 'none';
  /** The winning class's segments, in capture order; empty for `none`. */
  segments: PanelCardMediaSegment[];
  /** Total bytes of the segments, as they are on disk. */
  total_bytes: number;
  /**
   * The app's own video summary URL, when the card carries one. Additive: it is
   * never auto-played by this plugin, and it is absent when the app stored none.
   */
  summary_url?: string;
}

/** Answer to a card media read: the card's quick-look media. */
export interface PanelCardMediaResponse {
  media: PanelCardMedia;
}

/** One category's share of the day, with the user's own color. */
export interface PanelCategory {
  name: string;
  minutes: number;
  share: number;
  color_hex: string;
}

/** One category the user chose for a day's goal, with the user's own color. */
export interface PanelGoalCategory {
  name: string;
  color_hex?: string;
}

/** The goal the user set for one day, as the panel renders it. */
export interface PanelGoal {
  focus_minutes?: number;
  distraction_limit_minutes?: number;
  is_skipped?: boolean;
  focus_categories: PanelGoalCategory[];
  distraction_categories: PanelGoalCategory[];
}

/**
 * Body the panel sends to set or replace one day's goal.
 *
 * The route is the native goal entry: an owned profile writes the goal into its
 * own journal, while a Dayflow profile forwards the same write to the running
 * app over its edit bridge. `date` is resolved to the Dayflow 04:00 day before
 * either backend is touched; the two category lists are trimmed, de-duplicated,
 * and bounded by the route.
 */
export interface PanelGoalSetRequest {
  /** Day as `YYYY-MM-DD`; omitted means the current Dayflow day. */
  date?: string;
  /** Target focused minutes for the day, 0-1440. */
  focus_minutes: number;
  /** Distraction budget in minutes, 0-1440; omitted means no stated budget. */
  distraction_limit_minutes?: number;
  /** Category names that count as focus, at most 20 after cleanup. */
  focus_categories?: string[];
  /** Category names that count as distraction, at most 20 after cleanup. */
  distraction_categories?: string[];
}

/** Answer to a successful goal set: the goal the active backend stored. */
export interface PanelGoalSetResponse {
  goal: PanelGoal | null;
}

/** One of the user's own review marks for a stretch of the day. */
export interface PanelRating {
  start: string;
  end: string;
  rating: string;
  record_id?: number;
  title?: string;
}

/**
 * Body the panel sends to change one activity card.
 *
 * The route is the native card entry: an owned profile edits its own journal,
 * while a Dayflow profile forwards the same operation to the running app over
 * its edit bridge. `action` selects the write; the update carries at least one
 * of `title`/`category`, and the delete carries the user's explicit
 * `confirm: true`.
 */
export interface PanelActivityUpdateRequest {
  action: 'update';
  /** The activity's record ID; a positive integer. */
  record_id: number;
  /** New title, trimmed, 1-200 characters; at least one field is required. */
  title?: string;
  /** New category name, trimmed, 1-80 characters; at least one field is required. */
  category?: string;
}

/** Body the panel sends to delete one card and its observations. */
export interface PanelActivityDeleteRequest {
  action: 'delete';
  /** The activity's record ID; a positive integer. */
  record_id: number;
  /** The user's explicit agreement; a delete without it writes nothing. */
  confirm: true;
}

/** Either card write the activities route accepts. */
export type PanelActivityWriteRequest = PanelActivityUpdateRequest | PanelActivityDeleteRequest;

/**
 * The card fields a successful update answers.
 *
 * An owned write answers the row it now holds, so both fields are present; a
 * Dayflow write echoes only the fields it sent over the bridge and leaves the
 * untouched ones absent. The panel refetches the day route afterwards, so the
 * day payload stays the source of truth for the card.
 */
export interface PanelActivityEdit {
  record_id: number;
  title?: string;
  category?: string;
}

/** Answer to a successful card update: the card the write produced. */
export interface PanelActivityUpdateResponse {
  activity: PanelActivityEdit;
}

/** Answer to a successful card delete: the record ID that was soft-deleted. */
export interface PanelActivityDeleteResponse {
  deleted: { record_id: number };
}

/** Everything the panel needs for one day, in one response. */
export interface PanelDay {
  /** The Dayflow day these cards belong to. */
  date: string;
  /** The Dayflow day containing now, so the panel can label "Today". */
  today: string;
  time_zone: string;
  day_boundary_hour: number;
  cards: PanelCard[];
  tracked_minutes: number;
  categories: PanelCategory[];
  pending_batches: number;
  last_capture_at?: string;
  /**
   * Whether the day's cards can be edited from the panel. An owned profile
   * reports true: the journal is the plugin's own store, so a native update or
   * delete needs no Dayflow app and no "Allow edits" switch. A Dayflow profile
   * keeps the app's own switch, so edits off reports false and the panel hides
   * the per-card controls behind the "Allow edits" hint.
   */
  edits_enabled: boolean;
  /**
   * The goal the user set for this day; null means no goal. The day, month, and
   * week routes all fill it, so a calendar day carries the same goal its day
   * route reports.
   */
  goal?: PanelGoal | null;
  /**
   * The user's own review marks for this day; an empty array means none. The
   * day, month, and week routes all fill it.
   */
  ratings?: PanelRating[];
}

/** One month of days, for the calendar view. */
export interface PanelMonth {
  /** The month these days belong to, as `YYYY-MM`. */
  month: string;
  /** The Dayflow day containing now. */
  today: string;
  time_zone: string;
  day_boundary_hour: number;
  /** One entry per calendar day, in date order; each is a full {@link PanelDay}. */
  days: PanelDay[];
}

/** One Monday-to-Monday week of days, for the swim-lane view. */
export interface PanelWeek {
  /** Day-flow day key of the week's Monday. */
  week_start: string;
  /** Day-flow day key of the week's Sunday. */
  week_end: string;
  /** The Dayflow day containing now. */
  today: string;
  time_zone: string;
  day_boundary_hour: number;
  /** Seven consecutive days, Monday first; each is a full {@link PanelDay}. */
  days: PanelDay[];
}

/** One day attached to a long task, as the insights list shows it. */
export interface PanelTaskSessionSummary {
  day: string;
  minutes: number;
}

/** One active long task, as the insights list shows it. */
export interface PanelTaskSummary {
  id: number;
  title: string;
  status: string;
  origin: string;
  total_minutes: number;
  session_days: number;
  last_session_day?: string;
  target_date?: string;
  stalled: boolean;
  /** The day-by-day sessions the task already carries; absent when it has none. */
  sessions?: PanelTaskSessionSummary[];
}

/** One still-open review item. */
export interface PanelReviewItem {
  id: number;
  kind: string;
  status: string;
  title: string;
  confidence: number;
  source_day?: string;
}

/** One active memory claim. */
export interface PanelClaimSummary {
  id: number;
  kind: string;
  subject: string;
  observed_on: string;
  confidence: number;
}

/** One stored reflection. */
export interface PanelReflectionSummary {
  id: number;
  kind: string;
  period_key: string;
  body: string;
  updated_at: string;
}

/** Everything the Insights tab renders, in one response. */
export interface PanelInsights {
  tasks: PanelTaskSummary[];
  review: PanelReviewItem[];
  memory: PanelClaimSummary[];
  reflections: PanelReflectionSummary[];
  /**
   * The stored day/week briefs, newest period first; the additive 0.8.1 field.
   * An old client ignores it, and a fresh install answers an empty list.
   */
  briefs: PanelBriefSummary[];
  /**
   * The most recent scheduled closes (day close, week close, memory lint),
   * newest `updated_at` first; the additive 0.9.1 field. An old client ignores
   * it, a fresh install answers an empty list, and a close's JSON payload and
   * row id never reach the wire.
   */
  closes: PanelCloseSummary[];
}

/** Body the panel sends to add one long task. */
export interface PanelTaskAddRequest {
  title: string;
}

/** Body the panel sends to remember one dated claim. */
export interface PanelMemoryAddRequest {
  text: string;
}

/** Body the panel sends to append a line to today's reflection. */
export interface PanelReflectionAddRequest {
  text: string;
}

/** Answer to a successful task add. */
export interface PanelTaskAddResponse {
  task: PanelTaskSummary;
}

/** Answer to a successful memory add. */
export interface PanelMemoryAddResponse {
  claim: PanelClaimSummary;
}

/** Answer to a successful reflection append. */
export interface PanelReflectionAddResponse {
  reflection: PanelReflectionSummary;
}

/** Body the panel sends to scan a task's recent history. */
export interface PanelTaskScanRequest {
  task_id: number;
  /** How many recent Dayflow days to scan; the host defaults to 14 and bounds it to 1-90. */
  days?: number;
}

/** One day whose activity matched the task, as the panel previews it. */
export interface PanelTaskScanDay {
  day: string;
  minutes: number;
  activity_ids: number[];
  score: number;
  reasons: string[];
  /** Up to three matched activity titles, for the preview row. */
  titles: string[];
}

/** Answer to a successful history scan; a read-only suggestion, never a write. */
export interface PanelTaskScanResponse {
  scan: {
    task_id: number;
    title: string;
    days: PanelTaskScanDay[];
    total_minutes: number;
    total_days: number;
  };
}

/** Body the panel sends to link scanned days to a task as its sessions. */
export interface PanelTaskLinkRequest {
  task_id: number;
  days: Array<{ day: string; minutes: number; activity_ids: number[] }>;
}

/** Answer to a successful history link: the updated task and the days attached. */
export interface PanelTaskLinkResponse {
  task: PanelTaskSummary;
  linked_days: string[];
}

/**
 * Body the panel sends to record the user's decision on one review item.
 *
 * The decision belongs to the user, so the panel always sends
 * `confirm: true` — the click is that explicit agreement. `forever` turns a
 * negative decision into a hard suppression.
 */
export interface PanelReviewDecisionRequest {
  id: number;
  decision: 'keep' | 'accept' | 'discard' | 'reject';
  note?: string;
  forever?: boolean;
  confirm: true;
}

/** Answer to a successful review decision: the item and what it wrote. */
export interface PanelReviewDecisionResponse {
  review: {
    item: ReviewItemPayload;
    task?: LongTaskPayload;
    memory?: MemoryClaimPayload;
  };
}

/** Body the panel sends to attach one day of work to an existing long task. */
export interface PanelTaskAttachRequest {
  id: number;
  day: string;
  minutes: number;
  note?: string;
  activity_ids?: number[];
  confirm: true;
}

/** Answer to a successful session attach: the task with its sessions. */
export interface PanelTaskAttachResponse {
  task: LongTaskPayload;
}

/** Body the panel sends to remove one day from a long task's progress. */
export interface PanelTaskDetachRequest {
  id: number;
  day: string;
  confirm: true;
}

/** Answer to a successful session detach: the task with its sessions. */
export interface PanelTaskDetachResponse {
  task: LongTaskPayload;
}

/** Whether the host may read this Mac's screen. */
export type PanelCapturePermission = 'granted' | 'denied' | 'unknown';

/** Where the native analysis step is allowed to send captured frames. */
export type PanelCaptureConsent = 'none' | 'cloud' | 'local';

/**
 * The native capture loop's status, as the Insights view shows it.
 *
 * Capture is off by default and the Phase 0 build has no recorder yet, so the
 * panel shows this line to keep the configured state, the system permission,
 * and the pause state visible in one place instead of a second settings view.
 */
export interface PanelCaptureStatus {
  /** The profile's `capture.enabled` master switch. */
  enabled: boolean;
  /** The user's pause flag from the owned journal (`capture_state`). */
  paused: boolean;
  /** The macOS Screen Recording permission, probed on demand. */
  permission: PanelCapturePermission;
  /** The profile's `analysis.enabled` switch. */
  analysis_enabled: boolean;
  /** Where analysis may send frames; `none` keeps everything local. */
  analysis_consent: PanelCaptureConsent;
  /** Native screenshots recorded so far for the current Dayflow day. */
  frames_today: number;
  /** Epoch milliseconds of the last captured frame; absent when none yet. */
  last_frame_at?: number;
  /** The resolved read backend (`source`): the Dayflow app database or the plugin-owned journal. */
  source: 'dayflow' | 'owned';
  /** Whether a Dayflow database exists at the configured path; checked read-only, never opened. */
  dayflow_database_present: boolean;
  /**
   * The safe-cutover signal that this Mac has not started recording natively:
   * native capture is still off, no Dayflow database exists to read, and the
   * plugin-owned journal has not been created yet. The status read only tests
   * for the journal file; it never creates it.
   */
  first_run: boolean;
  /** Whether the plugin-owned journal exists; checked read-only, never created. */
  owned_journal_present: boolean;
  /**
   * Timeline cards in the plugin-owned journal; zero when the journal does not
   * exist or carries no activities yet. The count is a read: it never creates
   * the file.
   */
  owned_activity_count: number;
  /**
   * The existing-Dayflow migration signal: a Dayflow database exists to import
   * and the owned journal has no activities yet, so the panel offers the
   * one-time migration instead of starting a fresh first run.
   */
  migration_needed: boolean;
}

/** Answer to a capture status read or a pause write. */
export interface PanelCaptureStatusResponse {
  capture: PanelCaptureStatus;
}

/** Body the panel sends to pause or resume capture. */
export interface PanelCapturePauseRequest {
  paused: boolean;
}

/**
 * Answer to a successful capture enable: the profile now records natively.
 *
 * Turning capture on is a configuration write, so the plugin restarts to start
 * its capture engine. The panel must reload after this answer instead of
 * polling the old instance.
 */
export interface PanelCaptureEnableResponse {
  /** The profile's `capture.enabled` is now true. */
  enabled: boolean;
  /** The configuration change restarts the plugin, so the panel should reload. */
  restart: boolean;
}

/** Where the first-run analysis setup may send captured frames. */
export type PanelAnalysisSetupConsent = 'cloud' | 'local';

/**
 * Body the panel sends to enable analysis in one write.
 *
 * `consent` is required and cannot be `none`: the setup click is the user's
 * explicit decision to analyse, so it must name where frames may go. The pair
 * is optional; a body without it falls back to the host's default model
 * selection, which is how the first-run card avoids pinning a stale pair.
 */
export interface PanelAnalysisSetupRequest {
  /** Where analysis may send frames: the cloud provider or an on-machine one. */
  consent: PanelAnalysisSetupConsent;
  /** Provider id; omitted reads the host's current default selection. */
  provider?: string;
  /** Model id; omitted reads the host's current default selection. */
  model?: string;
}

/**
 * Answer to a successful analysis setup: the profile's `analysis` block now
 * carries the consent and a complete provider/model pair.
 *
 * Like the capture enable, this is a configuration write, so the plugin
 * restarts to mount its worker; the panel must reload after this answer
 * instead of polling the old instance.
 */
export interface PanelAnalysisSetupResponse {
  /** The profile's analysis consent is now `cloud` or `local`. */
  enabled: boolean;
  /** The configuration change restarts the plugin, so the panel should reload. */
  restart: boolean;
}

/**
 * One complete direct analysis endpoint, as the endpoint route reports it.
 *
 * The profile carries no secret: this is what `analysis.endpoint` resolves to,
 * and the API key lives under the fixed credential reference
 * `DAYFLOW_ANALYSIS_API_KEY` (see `analyse/endpoint.ts`). `null` in a view
 * means no complete endpoint is configured and analysis falls back to the
 * profile's provider/model pair.
 */
export interface PanelAnalysisEndpointInfo {
  /** Normalized base URL, trimmed and without trailing slashes. */
  baseUrl: string;
  /** The model id the endpoint serves. */
  model: string;
  /** The preset or human label, when one was written. */
  label?: string;
}

/**
 * The endpoint API-key credential's facts, never the key.
 *
 * `configured` says whether the credential reference resolves, `writable`
 * whether the mounted credential service would accept a saved value, `source`
 * names the provider layer that supplied it, and `masked` is the provider's
 * display preview when it offers one. A composition without the credential
 * service answers `{ configured: false, writable: false }`.
 */
export interface PanelAnalysisEndpointCredential {
  configured: boolean;
  masked?: string;
  writable: boolean;
  source?: string;
}

/** Answer to a direct-endpoint read: the endpoint, or `null`, plus its credential. */
export interface PanelAnalysisEndpointView {
  endpoint: PanelAnalysisEndpointInfo | null;
  credential: PanelAnalysisEndpointCredential;
}

/**
 * Answer to one endpoint connection test.
 *
 * A failure carries a human-readable `error` (the key is always redacted) and,
 * when a server answered, its HTTP `status` and latency. `ok: true` names the
 * model the endpoint reported.
 */
export interface PanelAnalysisEndpointTestResult {
  ok: boolean;
  status?: number;
  model?: string;
  latencyMs?: number;
  error?: string;
}

/**
 * Body the panel sends to test and save the direct analysis endpoint.
 *
 * `baseUrl` and `model` together name the endpoint: both non-empty saves it,
 * both explicitly blank clears it and falls back to the profile's
 * provider/model pair, and naming only one is rejected. `label` is the optional
 * preset display name. `apiKey` is written only when non-empty — the field is
 * never prefilled, so blank means "keep the stored key" — and `clearKey: true`
 * removes the stored key instead. Unless `test` is `false`, a non-empty
 * `apiKey` is tested against the endpoint before anything is saved, and a
 * failed test writes nothing.
 */
export interface PanelAnalysisEndpointSaveRequest {
  baseUrl?: string;
  model?: string;
  label?: string;
  apiKey?: string;
  clearKey?: boolean;
}

/**
 * Answer to a successful endpoint save: the re-read endpoint view.
 *
 * The plugin restarts to pick up the new analysis configuration, so the panel
 * re-reads this answer instead of polling the old instance; `saved` is the
 * acknowledgement, and the view is what the form should now show.
 */
export interface PanelAnalysisEndpointSaveResponse extends PanelAnalysisEndpointView {
  saved: true;
}

/** Rows the one-time Dayflow migration imported, keyed by source entity. */
export interface PanelMigrationCounts {
  readonly [entity: string]: number;
}

/**
 * What the injected migration callback reports: the rows it imported from the
 * Dayflow database.
 *
 * The callback imports through the shipped read-only importer and then edits
 * the profile; the route only adds the restart flag to this answer.
 */
export interface PanelMigrationResult {
  /** Imported row counts, keyed by source entity (`timeline_cards`, `screenshots`, ...). */
  imported: PanelMigrationCounts;
}

/**
 * Answer to a successful migration: the imported counts and the restart flag.
 *
 * Migrating an existing Dayflow installation is a configuration write — the
 * profile starts reading the owned journal and recording natively — so the
 * plugin restarts to mount its capture engine. The panel must reload after this
 * answer instead of polling the old instance.
 */
export interface PanelMigrationResponse extends PanelMigrationResult {
  /** The configuration change restarts the plugin, so the panel should reload. */
  restart: boolean;
}

/**
 * The analysis status line's answer: job counts, the day's call and token
 * budgets, the worker's state, and the consent gate's blocked reason.
 *
 * The additive 0.10.0 `model` summary names the effective analysis model when
 * the profile configures a complete provider/model pair (the active named
 * entry, or the legacy pair); it is absent otherwise, so an older client and an
 * unconfigured profile read the same fields.
 */
export interface PanelAnalysisStatus {
  analysis: AnalysisStatusPayload;
}

/**
 * The scheduled day/week close's status, as the Insights view shows it.
 *
 * The automation switches live in the profile, so the line is read-only: it
 * reports when the day and the week close, whether a close is running now, the
 * last stored close of each, and how many missed days a catch-up may close. The
 * scheduler owns the live state, so the composition injects the builder; without
 * one the route derives the scheduled part from `automation` and reports idle.
 */
export interface PanelAutomationStatus {
  /** The profile's `automation.enabled` master switch. */
  enabled: boolean;
  /** Whether a day or week close is running right now. */
  running: boolean;
  /** The local time the day closes, as `HH:MM` (`automation.dailyAt`). */
  dailyAt: string;
  /** The weekday the week closes (`automation.weeklyOn`), lowercase English. */
  weeklyOn: string;
  /** How many missed days a catch-up may close (`automation.catchUpDays`). */
  catchUpDays: number;
  /** The most recent stored day close; absent when none has run yet. */
  lastDayClose?: { day: string; status: string; at: number };
  /** The most recent stored week close; absent when none has run yet. */
  lastWeekClose?: { monday: string; status: string; at: number };
  /** Epoch milliseconds of the next scheduled day close; absent when unknown. */
  nextDayCloseAt?: number;
}

/** Answer to an automation status read. */
export interface PanelAutomationStatusResponse {
  automation: PanelAutomationStatus;
}

/** Whether the panel's entry points are exposed. */
export interface PanelConfig {
  enabled: boolean;
}

/** Where the panel's settings view reads the timeline from. */
export type PanelSettingsSource = 'dayflow' | 'owned';

/** Which display the native capture loop records. */
export type PanelSettingsDisplays = 'main' | 'all';

/** Where the analysis step may send captured frames. */
export type PanelSettingsConsent = 'none' | 'cloud' | 'local';

/** One weekday name, lowercase English, as the weekly close names it. */
export type PanelSettingsWeekday =
  | 'monday'
  | 'tuesday'
  | 'wednesday'
  | 'thursday'
  | 'friday'
  | 'saturday'
  | 'sunday';

/** One named analysis model, as the settings view lists it. */
export interface PanelSettingsModelChoice {
  /** The selector `analysis.model` names; unique across the list. */
  id: string;
  /** The provider the entry calls. */
  provider: string;
  /** The model id the entry calls. */
  model: string;
  /** Optional human label shown in place of the ids. */
  label?: string;
}

/** The native capture group of the settings view. */
export interface PanelCaptureSettings {
  enabled: boolean;
  intervalSeconds: number;
  idleSeconds: number;
  maxFramesPerDay: number;
  keepFramesDays: number;
  pauseApps: string[];
  displays: PanelSettingsDisplays;
  /**
   * Record native video beside the frames (`capture.videoEnabled`).
   *
   * The four video fields join the shipped capture group with the panel's
   * snake_case wire names; the profile keeps its camelCase raw keys and the
   * settings merge maps between the two. They are optional on the type so a
   * payload or fixture written before the video line still type-checks; the
   * route always answers all four.
   */
  video_enabled?: boolean;
  /** Seconds per recorded video segment (10-600). */
  video_segment_seconds?: number;
  /** Frames per second the recorder captures (1-15). */
  video_fps?: number;
  /** Days a recorded segment is kept (0-90); 0 disables automatic deletion. */
  video_keep_days?: number;
}

/** The frame analysis group of the settings view. */
export interface PanelAnalysisSettings {
  enabled: boolean;
  consent: PanelSettingsConsent;
  provider: string;
  model: string;
  models: PanelSettingsModelChoice[];
  windowMinutes: number;
  framesPerWindow: number;
  maxCallsPerDay: number;
  dailyTokenBudget: number;
  localProviders: string[];
  /**
   * The direct OpenAI-compatible endpoint summary (0.15), present only when
   * `analysis.endpoint` resolves completely.
   *
   * The Settings view shows the label or base URL here and edits it through
   * `GET/POST /api/dayflow/analysis/endpoint` (the key never rides in the
   * settings snapshot); a profile without an endpoint falls back to
   * `provider`/`model` and leaves this field absent, so an older view reads the
   * payload unchanged.
   */
  endpoint?: PanelAnalysisEndpointInfo;
}

/** The scheduled day/week close group of the settings view. */
export interface PanelAutomationSettings {
  enabled: boolean;
  dailyAt: string;
  weeklyOn: PanelSettingsWeekday;
  catchUpOnStart: boolean;
  catchUpDays: number;
}

/** The entry switches the settings view groups together. */
export interface PanelEntrySettings {
  panel: boolean;
  edits: boolean;
  skills: boolean;
  icons: boolean;
  memoryContext: boolean;
}

/**
 * The resolved configuration snapshot the settings view renders.
 *
 * Every value is the current resolved setting, read-only: the view fills its
 * form from this model and sends only the fields the user changed back as a
 * {@link PanelSettingsPatch}. Secrets never appear here — the provider and model
 * fields are plain ids.
 */
export interface PanelSettingsModel {
  source: PanelSettingsSource;
  capture: PanelCaptureSettings;
  analysis: PanelAnalysisSettings;
  automation: PanelAutomationSettings;
  panel: PanelEntrySettings;
}

/** A partial capture group: only the fields the user changed are present. */
export interface PanelCaptureSettingsPatch {
  enabled?: boolean;
  intervalSeconds?: number;
  idleSeconds?: number;
  maxFramesPerDay?: number;
  keepFramesDays?: number;
  pauseApps?: string[];
  displays?: PanelSettingsDisplays;
  /** `capture.videoEnabled`; the merge writes the profile's raw `videoEnabled`. */
  video_enabled?: boolean;
  /** `capture.videoSegmentSeconds` (10-600). */
  video_segment_seconds?: number;
  /** `capture.videoFps` (1-15). */
  video_fps?: number;
  /** `capture.videoKeepDays` (0-90). */
  video_keep_days?: number;
}

/** A partial analysis group: only the fields the user changed are present. */
export interface PanelAnalysisSettingsPatch {
  enabled?: boolean;
  consent?: PanelSettingsConsent;
  provider?: string;
  model?: string;
  models?: PanelSettingsModelChoice[];
  windowMinutes?: number;
  framesPerWindow?: number;
  maxCallsPerDay?: number;
  dailyTokenBudget?: number;
  localProviders?: string[];
}

/** A partial automation group: only the fields the user changed are present. */
export interface PanelAutomationSettingsPatch {
  enabled?: boolean;
  dailyAt?: string;
  weeklyOn?: PanelSettingsWeekday;
  catchUpOnStart?: boolean;
  catchUpDays?: number;
}

/** A partial entry-switch group: only the switches the user changed are present. */
export interface PanelEntrySettingsPatch {
  panel?: boolean;
  edits?: boolean;
  skills?: boolean;
  icons?: boolean;
  memoryContext?: boolean;
}

/**
 * Body the panel sends to save settings.
 *
 * Every field is optional and nested groups merge into the profile's current
 * values, so the view may send one changed field without resending the rest.
 */
export interface PanelSettingsPatch {
  source?: PanelSettingsSource;
  capture?: PanelCaptureSettingsPatch;
  analysis?: PanelAnalysisSettingsPatch;
  automation?: PanelAutomationSettingsPatch;
  panel?: PanelEntrySettingsPatch;
}

/**
 * Answer to a settings read: the resolved snapshot and whether this profile can
 * save it. `editable: false` means the composition has no profile config editor,
 * so the view renders the values read-only instead of offering a save.
 */
export interface PanelSettingsResponse {
  settings: PanelSettingsModel;
  editable: boolean;
}

/**
 * Answer to a successful settings save.
 *
 * The write changes the profile configuration, so the plugin restarts to apply
 * it; the panel must reload after this answer instead of polling the old
 * instance.
 */
export interface PanelSettingsSaveResponse {
  saved: true;
  restart: true;
}

/** Failure body the routes return. */
export interface PanelError {
  error: string;
}

/**
 * What the plugin's own storage is using, as the panel's Storage block reads it.
 *
 * The read describes the plugin's two media roots beside the journal: the frame
 * files under `<journal dir>/frames`, the native video segments under
 * `<journal dir>/videos`, and the native screenshot rows in the owned journal
 * that point at frames. Imported Dayflow screenshot rows are not the plugin's
 * storage and are never counted. A missing directory or journal reads as zeros
 * rather than an error, and a read never creates either.
 */
export interface PanelStorage {
  /** Absolute path of the frames directory (`<journal dir>/frames`). */
  directory: string;
  /** Whether the frames directory exists; a missing one reads as zeros. */
  exists: boolean;
  /**
   * Absolute path of the native videos directory (`<journal dir>/videos`).
   * Additive: absent on a payload written before the video line.
   */
  videos_directory?: string;
  /** Whether the videos directory exists; absent when {@link videos_directory} is. */
  videos_exists?: boolean;
  /** The frame files on disk and what they use. */
  frames: {
    /** Number of frame files under the directory. */
    files: number;
    /** Total size of those files in bytes. */
    bytes: number;
    /** Number of per-day directories the engine wrote directly under it. */
    day_directories: number;
  };
  /**
   * The native video segments on disk and what they use.
   *
   * Only finalized segments (`<day>/<startMs>-<endMs>.mp4`) are counted; an
   * in-progress or crashed hidden temporary file is never served or counted.
   * There are no journal rows for video, so this block is disk truth only.
   * Additive: absent on a payload written before the video line.
   */
  videos?: {
    /** Number of finalized video segments under the directory. */
    files: number;
    /** Total size of those segments in bytes. */
    bytes: number;
    /** Number of per-day directories under the videos directory. */
    day_directories: number;
    /** Start instant of the oldest segment, ISO 8601; absent when none. */
    oldest_captured_at?: string;
    /** Start instant of the newest segment, ISO 8601; absent when none. */
    newest_captured_at?: string;
  };
  /** Capture instant of the oldest frame on disk, ISO 8601; absent when none. */
  oldest_captured_at?: string;
  /** Capture instant of the newest frame on disk, ISO 8601; absent when none. */
  newest_captured_at?: string;
  /** The plugin's native screenshot rows in the owned journal. */
  journal: {
    /** Live native rows (`source_id = 'native'`, not deleted). */
    native_rows: number;
    /** Of those, the rows that still carry a frame file path. */
    rows_with_files: number;
  };
  /** The configured retention, shown read-out beside the storage numbers. */
  retention: {
    /** `capture.keepFramesDays`; the engine's cleanup floor is at least one day. */
    keep_frames_days: number;
    /** `capture.videoKeepDays`; 0 disables automatic video deletion. Additive. */
    video_keep_days?: number;
    /** `capture.retentionCheckMinutes`; how often the engine sweeps. */
    retention_check_minutes: number;
    /** When the engine last swept, ISO 8601; absent when it never has. */
    last_sweep_at?: string;
  };
  /** Today's native frame count, the same number the capture strip shows. */
  frames_today: number;
}

/** Answer to a storage read: the plugin's own storage, as it is now. */
export interface PanelStorageResponse {
  storage: PanelStorage;
}

/** Which cleanup the prune route runs: keep the retention window, or delete all. */
export type PanelStoragePruneMode = 'retention' | 'all';

/**
 * Which root a cleanup targets.
 *
 * `frames` is the shipped default, so a request written before the videos block
 * existed keeps its exact meaning; `videos` deletes only finalized native video
 * segments; `all` runs both cleanups in one request.
 */
export type PanelStoragePruneTarget = 'frames' | 'videos' | 'all';

/**
 * Body the panel sends to delete stored media.
 *
 * Cleanup is the one irreversible act in the panel, so the click has to carry
 * the user's explicit `confirm: true`; a missing or false flag, an unknown
 * mode, or an unknown target answers `400` and deletes nothing.
 */
export interface PanelStoragePruneRequest {
  /** `retention` deletes files older than the retention window, `all` every file. */
  mode: PanelStoragePruneMode;
  /**
   * Which root to clean. Defaults to `frames`, the shipped behavior, so an
   * older caller that sends only `mode` and `confirm` is unchanged.
   */
  target?: PanelStoragePruneTarget;
  /** The user's explicit agreement; a cleanup without it deletes nothing. */
  confirm: true;
}

/** One file class's count and bytes. */
export interface PanelStoragePruneCount {
  /** Number of files. */
  files: number;
  /** Total size in bytes. */
  bytes: number;
}

/** What one cleanup removed, kept, and emptied. */
export interface PanelStoragePrune {
  /** The cleanup mode that ran. */
  mode: PanelStoragePruneMode;
  /** The root the cleanup targeted (`frames` when a request named none). Additive. */
  target?: PanelStoragePruneTarget;
  /**
   * What the cleanup deleted. `files`/`bytes` stay the shipped frame counts;
   * `videos` reports the native video segments this same request deleted.
   */
  removed: {
    /** Number of frame files deleted. */
    files: number;
    /** Total frame bytes deleted. */
    bytes: number;
    /** Native video segments deleted by this request. Additive. */
    videos?: PanelStoragePruneCount;
  };
  /** What the cleanup left on disk, in both roots after the request. */
  kept: {
    /** Number of frame files still on disk. */
    files: number;
    /** Total frame bytes still on disk. */
    bytes: number;
    /** Native video segments still on disk. Additive. */
    videos?: PanelStoragePruneCount;
  };
  /** Frame day directories the cleanup emptied and removed, name-sorted. */
  removed_days: string[];
  /** Video day directories the cleanup emptied and removed, name-sorted. Additive. */
  removed_video_days?: string[];
}

/**
 * Answer to a successful cleanup: what it removed plus a fresh storage read,
 * so the panel can re-render without a second round trip.
 *
 * The journal rows themselves stay: their `file_path`/`file_size` are cleared,
 * so the day and month counts and the analysis skip bookkeeping keep working.
 * Video has no journal rows, so a video cleanup touches no row.
 */
export interface PanelStoragePruneResponse extends PanelStorageResponse {
  prune: PanelStoragePrune;
}

/** Exact Fetch route for one day's timeline. */
export const PANEL_DAY_PATH = '/api/dayflow/day';

/** Exact Fetch route for one month of days. */
export const PANEL_MONTH_PATH = '/api/dayflow/month';

/** Exact Fetch route for one Monday-anchored week of days. */
export const PANEL_WEEK_PATH = '/api/dayflow/week';

/** Exact Fetch route for one site's favicon. */
export const PANEL_ICON_PATH = '/api/dayflow/icon';

/** Exact Fetch route for the panel's enablement. */
export const PANEL_CONFIG_PATH = '/api/dayflow/panel';

/** Exact Fetch route for the panel's settings snapshot (GET) and its partial save (POST). */
export const PANEL_SETTINGS_PATH = '/api/dayflow/settings';

/** Exact Fetch route for the native capture status line. */
export const PANEL_CAPTURE_STATUS_PATH = '/api/dayflow/capture/status';

/** Exact Fetch route that turns native capture on in the profile. */
export const PANEL_CAPTURE_ENABLE_PATH = '/api/dayflow/capture/enable';

/** Exact Fetch route that pauses or resumes native capture. */
export const PANEL_CAPTURE_PAUSE_PATH = '/api/dayflow/capture/pause';

/** Exact Fetch route for the analysis worker's status and the day's budget ledger. */
export const PANEL_ANALYSIS_STATUS_PATH = '/api/dayflow/analysis/status';

/** Exact Fetch route that saves the first-run analysis consent and model pair. */
export const PANEL_ANALYSIS_SETUP_PATH = '/api/dayflow/analysis/setup';

/**
 * Exact Fetch route for the direct analysis endpoint: a GET serves the endpoint
 * and its credential's facts (never the key), and a POST tests then saves the
 * endpoint and the credential.
 */
export const PANEL_ANALYSIS_ENDPOINT_PATH = '/api/dayflow/analysis/endpoint';

/**
 * Exact Fetch route for the one-time existing-Dayflow migration: import the
 * app's database into the owned journal and switch the profile to read it.
 */
export const PANEL_SETUP_MIGRATE_PATH = '/api/dayflow/setup/migrate';

/** Exact Fetch route for the scheduled day/week close's status. */
export const PANEL_AUTOMATION_STATUS_PATH = '/api/dayflow/automation/status';

/** Exact Fetch route for the journal insights (tasks, review, memory, reflections). */
export const PANEL_INSIGHTS_PATH = '/api/dayflow/insights';

/** Exact Fetch route that adds one long task to the owned journal. */
export const PANEL_TASK_ADD_PATH = '/api/dayflow/tasks';

/** Exact Fetch route that remembers one dated preference claim. */
export const PANEL_MEMORY_ADD_PATH = '/api/dayflow/memory';

/** Exact Fetch route that appends a line to today's saved day reflection. */
export const PANEL_REFLECTION_ADD_PATH = '/api/dayflow/reflections';

/** Exact Fetch route that sets or replaces one day's goal. */
export const PANEL_GOAL_SET_PATH = '/api/dayflow/goals';

/**
 * Exact Fetch route that updates or deletes one activity card; the body's
 * `action` selects which native/system write the route performs.
 */
export const PANEL_ACTIVITIES_PATH = '/api/dayflow/activities';

/** Exact Fetch route that scans a task's recent history for matching activity. */
export const PANEL_TASK_SCAN_PATH = '/api/dayflow/tasks/scan';

/** Exact Fetch route that attaches scanned days to a task as its sessions. */
export const PANEL_TASK_LINK_PATH = '/api/dayflow/tasks/link';

/** Exact Fetch route that records the user's decision on one review item. */
export const PANEL_REVIEW_DECIDE_PATH = '/api/dayflow/review';

/** Exact Fetch route that attaches one day of work to a long task. */
export const PANEL_TASK_ATTACH_PATH = '/api/dayflow/tasks/attach';

/** Exact Fetch route that detaches one day of work from a long task. */
export const PANEL_TASK_DETACH_PATH = '/api/dayflow/tasks/detach';

/**
 * Exact Fetch route for the plugin's own frame storage: a lazy read of the
 * frames directory and the native screenshot rows, fetched only when the
 * panel's Storage block is opened or refreshed.
 */
export const PANEL_STORAGE_PATH = '/api/dayflow/storage';

/**
 * Exact Fetch route that deletes stored frames: the body's `mode` selects
 * `retention` (older than `capture.keepFramesDays`, floored at one day) or
 * `all`, and the user's `confirm: true` is required before anything is deleted.
 */
export const PANEL_STORAGE_PRUNE_PATH = '/api/dayflow/storage/prune';

/**
 * Exact Fetch route for one card's quick-look media: the clips or frames
 * recorded inside the card's time range, as URLs the browser streams from
 * {@link PANEL_MEDIA_PATH}. Read-only.
 */
export const PANEL_CARD_MEDIA_PATH = '/api/dayflow/card/media';

/**
 * Exact Fetch route that serves one media file's bytes: `kind=video` reads the
 * Dayflow app's recordings directory and `kind=frame` the plugin's frames
 * directory; the relative `path` is contained to its own directory, and a
 * Range request answers `206` so a clip seeks without a full download.
 */
export const PANEL_MEDIA_PATH = '/api/dayflow/media';

const DAY_KEY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const MONTH_KEY_PATTERN = /^(\d{4})-(\d{2})$/;

function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

/**
 * Whether a string is a `YYYY-MM` month label.
 * @param value - candidate label.
 * @returns whether the month is real (month 01-12).
 */
export function isMonthKey(value: string): boolean {
  const match = MONTH_KEY_PATTERN.exec(value);
  if (match === null) return false;
  const month = Number(match[2]);
  return month >= 1 && month <= 12;
}

/** The month containing a `YYYY-MM-DD` day. */
export function monthOfDay(dayKey: string): string {
  return dayKey.slice(0, 7);
}

/**
 * Every calendar day in a month, in order.
 * @param month - `YYYY-MM`.
 * @returns `YYYY-MM-DD` labels; empty when the month label is invalid.
 */
export function monthDayKeys(month: string): string[] {
  if (!isMonthKey(month)) return [];
  const [yearText, monthText] = month.split('-');
  const year = Number(yearText);
  const monthIndex = Number(monthText);
  const daysInMonth = new Date(year, monthIndex, 0).getDate();
  return Array.from({ length: daysInMonth }, (_, index) => `${month}-${pad2(index + 1)}`);
}

/**
 * Shift a month label by whole months.
 * @param month - `YYYY-MM`.
 * @param delta - signed month count.
 * @returns the shifted label, or the input when it is not a month.
 */
export function shiftMonthKey(month: string, delta: number): string {
  if (!isMonthKey(month)) return month;
  const [yearText, monthText] = month.split('-');
  const date = new Date(Number(yearText), Number(monthText) - 1 + delta, 1, 12, 0, 0, 0);
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}`;
}

/**
 * Shift a `YYYY-MM-DD` label by whole calendar days.
 * @param dayKey - the label to shift.
 * @param days - signed day count.
 * @returns the shifted label, or the input unchanged when it is not a day key.
 */
export function shiftDayKey(dayKey: string, days: number): string {
  const match = DAY_KEY_PATTERN.exec(dayKey);
  if (match === null) return dayKey;
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]), 12, 0, 0, 0);
  date.setDate(date.getDate() + days);
  const pad = (value: number): string => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}
