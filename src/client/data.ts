/**
 * Browser-side reads of the host's panel routes.
 *
 * Every route sits behind the same `/api` trust fence and session cookie as the
 * rest of the client, so a same-origin fetch with credentials is enough.
 * @module dsh-plugin-dayflow/client/data
 */

import {
  PANEL_ACTIVITIES_PATH,
  PANEL_ANALYSIS_ENDPOINT_PATH,
  PANEL_ANALYSIS_SETUP_PATH,
  PANEL_ANALYSIS_STATUS_PATH,
  PANEL_AUTOMATION_STATUS_PATH,
  PANEL_CARD_MEDIA_PATH,
  PANEL_CAPTURE_ENABLE_PATH,
  PANEL_CAPTURE_PAUSE_PATH,
  PANEL_CAPTURE_STATUS_PATH,
  PANEL_CONFIG_PATH,
  PANEL_DAY_PATH,
  PANEL_GOAL_SET_PATH,
  PANEL_INSIGHTS_PATH,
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
} from '../panel-contract.js';
import type {
  PanelActivityDeleteRequest,
  PanelActivityDeleteResponse,
  PanelActivityUpdateRequest,
  PanelActivityUpdateResponse,
  PanelAnalysisEndpointCredential,
  PanelAnalysisEndpointInfo,
  PanelAnalysisEndpointSaveRequest,
  PanelAnalysisEndpointSaveResponse,
  PanelAnalysisEndpointView,
  PanelAnalysisSetupConsent,
  PanelAnalysisSetupResponse,
  PanelAnalysisStatus,
  PanelAutomationStatusResponse,
  PanelCaptureEnableResponse,
  PanelCaptureStatusResponse,
  PanelCardMediaResponse,
  PanelConfig,
  PanelDay,
  PanelError,
  PanelGoalSetRequest,
  PanelGoalSetResponse,
  PanelInsights,
  PanelMemoryAddResponse,
  PanelMigrationCounts,
  PanelMigrationResponse,
  PanelMonth,
  PanelReflectionAddResponse,
  PanelReviewDecisionRequest,
  PanelReviewDecisionResponse,
  PanelSettingsModel,
  PanelSettingsPatch,
  PanelSettingsResponse,
  PanelSettingsSaveResponse,
  PanelStorage,
  PanelStoragePruneMode,
  PanelStoragePruneRequest,
  PanelStoragePruneResponse,
  PanelStorageResponse,
  PanelTaskAddResponse,
  PanelTaskAttachRequest,
  PanelTaskAttachResponse,
  PanelTaskDetachRequest,
  PanelTaskDetachResponse,
  PanelTaskLinkRequest,
  PanelTaskLinkResponse,
  PanelTaskScanRequest,
  PanelTaskScanResponse,
  PanelWeek,
} from '../panel-contract.js';

/**
 * The analysis worker's status line's data, as the host reports it.
 *
 * The contract module names the wire shape once, beside its builder; this alias
 * keeps the client's own imports free of the host-side analysis modules, which
 * no browser bundle may pull in.
 */
export type AnalysisStatusSummary = PanelAnalysisStatus['analysis'];

/** Answer to an analysis status read. */
export type AnalysisStatusResponse = PanelAnalysisStatus;

/**
 * Answer to the capture-enable write.
 *
 * The contract module names the wire shape beside its route; this alias keeps
 * the client's own imports free of the host-side panel modules. `enabled`
 * confirms the host switched native capture on for this profile, and `restart`
 * says the plugin restarts on that config change, so the panel must be reloaded
 * before the new capture state can be read.
 */
export type NativeCaptureEnableResponse = PanelCaptureEnableResponse;

async function readError(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as Partial<PanelError>;
    if (typeof body.error === 'string' && body.error !== '') return body.error;
  } catch {
    // Fall through to the status line.
  }
  return `Dayflow request failed (${response.status}).`;
}

/**
 * Read whether the panel is enabled for this profile.
 * @param signal - caller cancellation.
 * @returns the host's answer.
 */
export async function fetchPanelConfig(signal?: AbortSignal): Promise<PanelConfig> {
  const response = await fetch(PANEL_CONFIG_PATH, {
    credentials: 'same-origin',
    headers: { accept: 'application/json' },
    ...(signal === undefined ? {} : { signal }),
  });
  if (!response.ok) throw new Error(await readError(response));
  return (await response.json()) as PanelConfig;
}

/**
 * Read one day of the timeline.
 * @param date - `YYYY-MM-DD`, or `undefined` for the current Dayflow day.
 * @param signal - caller cancellation.
 * @returns the day payload.
 */
export async function fetchDay(date?: string, signal?: AbortSignal): Promise<PanelDay> {
  const query = date === undefined || date === '' ? '' : `?date=${encodeURIComponent(date)}`;
  const response = await fetch(`${PANEL_DAY_PATH}${query}`, {
    credentials: 'same-origin',
    headers: { accept: 'application/json' },
    ...(signal === undefined ? {} : { signal }),
  });
  if (!response.ok) throw new Error(await readError(response));
  return (await response.json()) as PanelDay;
}

/**
 * Read one month of days.
 * @param month - `YYYY-MM`, or `undefined` for the current month.
 * @param signal - caller cancellation.
 * @returns the month payload.
 */
export async function fetchMonth(month?: string, signal?: AbortSignal): Promise<PanelMonth> {
  const query = month === undefined || month === '' ? '' : `?month=${encodeURIComponent(month)}`;
  const response = await fetch(`${PANEL_MONTH_PATH}${query}`, {
    credentials: 'same-origin',
    headers: { accept: 'application/json' },
    ...(signal === undefined ? {} : { signal }),
  });
  if (!response.ok) throw new Error(await readError(response));
  return (await response.json()) as PanelMonth;
}

/**
 * Read one Monday-anchored week of days.
 * @param date - any day inside the week, or `undefined` for the current week.
 * @param signal - caller cancellation.
 * @returns the week payload.
 */
export async function fetchWeek(date?: string, signal?: AbortSignal): Promise<PanelWeek> {
  const query = date === undefined || date === '' ? '' : `?date=${encodeURIComponent(date)}`;
  const response = await fetch(`${PANEL_WEEK_PATH}${query}`, {
    credentials: 'same-origin',
    headers: { accept: 'application/json' },
    ...(signal === undefined ? {} : { signal }),
  });
  if (!response.ok) throw new Error(await readError(response));
  return (await response.json()) as PanelWeek;
}

/**
 * A card's review media, as the card-media route builds it.
 *
 * The contract module names the wire shape once beside the route; this alias
 * keeps the client's own imports free of the host-side media modules, which no
 * browser bundle may pull in. The overlay reads the media object itself, whose
 * segments already point at the host's media route.
 */
export type CardMediaResponse = PanelCardMediaResponse;

/** One card's review media: the card, its playable segments, and their kind. */
export type CardMediaValue = CardMediaResponse['media'];

/**
 * Read one card's review media: the recording clips or captured frames behind
 * it.
 *
 * This is a lazy read, called only when the user opens the Quick look overlay,
 * so opening a day never pays for a media scan. The answer's segments already
 * point at the host's media route, so the overlay hands each URL straight to
 * `<video src>` or `<img src>` and never builds a media path itself.
 * @param recordId - the card's record ID.
 * @param signal - caller cancellation.
 * @returns the card's media.
 */
export async function fetchCardMedia(
  recordId: number,
  signal?: AbortSignal,
): Promise<CardMediaResponse> {
  const query = `?record_id=${encodeURIComponent(String(recordId))}`;
  const response = await fetch(`${PANEL_CARD_MEDIA_PATH}${query}`, {
    credentials: 'same-origin',
    headers: { accept: 'application/json' },
    ...(signal === undefined ? {} : { signal }),
  });
  if (!response.ok) throw new Error(await readError(response));
  return (await response.json()) as CardMediaResponse;
}

/**
 * Read the journal's insights: long tasks, the review queue, dated memory
 * claims, and saved reflections.
 *
 * The host answers all four lists in one response, so the Insights tab never
 * flashes four independently-loading sections.
 * @param signal - caller cancellation.
 * @returns the insights payload.
 */
export async function fetchInsights(signal?: AbortSignal): Promise<PanelInsights> {
  const response = await fetch(PANEL_INSIGHTS_PATH, {
    credentials: 'same-origin',
    headers: { accept: 'application/json' },
    ...(signal === undefined ? {} : { signal }),
  });
  if (!response.ok) throw new Error(await readError(response));
  return (await response.json()) as PanelInsights;
}

/**
 * Send one JSON body to a panel write route.
 * @param path - the exact route.
 * @param payload - the JSON body.
 * @param signal - caller cancellation.
 * @returns the parsed answer.
 */
async function postJson<T>(path: string, payload: unknown, signal?: AbortSignal): Promise<T> {
  const response = await fetch(path, {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify(payload),
    ...(signal === undefined ? {} : { signal }),
  });
  if (!response.ok) throw new Error(await readError(response));
  return (await response.json()) as T;
}

/**
 * The goal write's body, as the panel builds it from its inline form.
 *
 * The contract module names the wire shape beside its route; this alias keeps
 * the client's own imports free of the host-side panel modules.
 */
export type DayGoalSetRequest = PanelGoalSetRequest;

/**
 * The goal write's answer: the saved goal, or `null` when the day ends up
 * without one, in exactly the shape the day payload renders.
 */
export type DayGoalSetResponse = PanelGoalSetResponse;

/**
 * Set the goal of one day: its focus target, optional distraction limit, and
 * the categories that count for each.
 *
 * The host writes the goal on the active backend — the owned journal natively,
 * or Dayflow through its bridge when edits are enabled there — and answers the
 * saved goal, so the day view can refresh from the same shape it already reads.
 * Both category lists always cross the wire, even empty, so clearing every
 * selection clears the stored categories too.
 * @param input - the day, its targets, and its category selections.
 * @param signal - caller cancellation.
 * @returns the saved goal.
 */
export async function setDayGoal(
  input: DayGoalSetRequest,
  signal?: AbortSignal,
): Promise<DayGoalSetResponse> {
  return postJson<DayGoalSetResponse>(PANEL_GOAL_SET_PATH, input, signal);
}

/**
 * The card update body and its answer, as the contract module names them.
 *
 * The contract module defines the wire shape once beside the route; these
 * aliases keep the client's own imports free of the host-side panel modules.
 */
export type ActivityUpdateRequest = PanelActivityUpdateRequest;

/** Answer to a successful card update: the card the write produced. */
export type ActivityUpdateResponse = PanelActivityUpdateResponse;

/** The delete body and its answer, as the contract module names them. */
export type ActivityDeleteRequest = PanelActivityDeleteRequest;

/** Answer to a successful card delete: the record ID that was removed. */
export type ActivityDeleteResponse = PanelActivityDeleteResponse;

/**
 * Change one card's title and/or category.
 *
 * The host writes the card on the active backend — the owned journal natively,
 * or Dayflow through its edit bridge when edits are enabled there — and answers
 * the card it stored. The panel refetches the day route afterwards, because the
 * day payload stays the single source of truth for the card list, the totals,
 * and the category chips.
 * @param input - the card to change and the values the user provided.
 * @param signal - caller cancellation.
 * @returns the card the write produced.
 */
export async function updateActivity(
  input: ActivityUpdateRequest,
  signal?: AbortSignal,
): Promise<ActivityUpdateResponse> {
  return postJson<ActivityUpdateResponse>(PANEL_ACTIVITIES_PATH, input, signal);
}

/**
 * Delete one card and its observations.
 *
 * The body always carries `confirm: true`: the panel asks for the user's
 * explicit inline confirmation before it ever builds the request. The host
 * soft-deletes the card and its observations, so nothing is recoverable from
 * the panel.
 * @param input - the card to delete, with the user's confirmation.
 * @param signal - caller cancellation.
 * @returns the record ID the host removed.
 */
export async function deleteActivity(
  input: ActivityDeleteRequest,
  signal?: AbortSignal,
): Promise<ActivityDeleteResponse> {
  return postJson<ActivityDeleteResponse>(PANEL_ACTIVITIES_PATH, input, signal);
}

/**
 * Read the native capture status line's data.
 *
 * The profile switches, the macOS permission, and the persisted pause flag all
 * come back in one answer, so the line renders from one read instead of three.
 * @param signal - caller cancellation.
 * @returns the capture status.
 */
export async function fetchCaptureStatus(signal?: AbortSignal): Promise<PanelCaptureStatusResponse> {
  const response = await fetch(PANEL_CAPTURE_STATUS_PATH, {
    credentials: 'same-origin',
    headers: { accept: 'application/json' },
    ...(signal === undefined ? {} : { signal }),
  });
  if (!response.ok) throw new Error(await readError(response));
  return (await response.json()) as PanelCaptureStatusResponse;
}

/**
 * Read the analysis worker's status line's data.
 *
 * The enablement, the consent decision, the worker state, today's job counts,
 * and the call/token budget all come back in one answer, so the line renders
 * from one read instead of several.
 * @param signal - caller cancellation.
 * @returns the analysis status.
 */
export async function fetchAnalysisStatus(signal?: AbortSignal): Promise<AnalysisStatusResponse> {
  const response = await fetch(PANEL_ANALYSIS_STATUS_PATH, {
    credentials: 'same-origin',
    headers: { accept: 'application/json' },
    ...(signal === undefined ? {} : { signal }),
  });
  if (!response.ok) throw new Error(await readError(response));
  return (await response.json()) as AnalysisStatusResponse;
}

/**
 * Read the scheduled day/week close's status line's data.
 *
 * The schedule, the catch-up window, whether a close is running now, and the
 * last stored close of each all come back in one answer, so the line renders
 * from one read instead of several.
 * @param signal - caller cancellation.
 * @returns the automation status.
 */
export async function fetchAutomationStatus(signal?: AbortSignal): Promise<PanelAutomationStatusResponse> {
  const response = await fetch(PANEL_AUTOMATION_STATUS_PATH, {
    credentials: 'same-origin',
    headers: { accept: 'application/json' },
    ...(signal === undefined ? {} : { signal }),
  });
  if (!response.ok) throw new Error(await readError(response));
  return (await response.json()) as PanelAutomationStatusResponse;
}

/**
 * The plugin's own frame storage, as the panel's Storage block reads it.
 *
 * The contract module names the wire shape beside its route; this alias keeps
 * the client's own imports free of the host-side storage module, which no
 * browser bundle may pull in.
 */
export type StorageView = PanelStorage;

/** Answer to a storage read: the plugin's own frame storage. */
export type StorageResponse = PanelStorageResponse;

/** The two frame cleanups the prune route accepts. */
export type StoragePruneMode = PanelStoragePruneMode;

/** Body for one frame cleanup, with the user's explicit confirmation. */
export type StoragePruneRequest = PanelStoragePruneRequest;

/** Answer to a frame cleanup: what it removed plus the storage after it. */
export type StoragePruneResponse = PanelStoragePruneResponse;

/**
 * Read the plugin's own frame storage.
 *
 * This read is deliberately outside the mount-time probes and outside the
 * insights payload: it walks the frames directory, so the Storage block calls it
 * only when the user opens or refreshes that block. A missing directory or
 * journal answers zeros with `exists: false` and creates nothing, so a fresh
 * profile reads as an empty state rather than an error.
 * @param signal - caller cancellation.
 * @returns the storage read.
 */
export async function fetchStorage(signal?: AbortSignal): Promise<StorageResponse> {
  const response = await fetch(PANEL_STORAGE_PATH, {
    credentials: 'same-origin',
    headers: { accept: 'application/json' },
    ...(signal === undefined ? {} : { signal }),
  });
  if (!response.ok) throw new Error(await readError(response));
  return (await response.json()) as StorageResponse;
}

/**
 * Delete stored frames in one mode.
 *
 * This is the panel's one irreversible write, so the body always carries
 * `confirm: true`; the host answers with what it removed plus a fresh storage
 * read, so the block re-renders from the same answer instead of racing a second
 * request. Only the frames files are candidates: the journal's cards and
 * observations stay, the native rows keep their identity with the file path
 * cleared, and the Dayflow app's recordings are never touched.
 * @param input - the cleanup mode and the explicit confirmation.
 * @param signal - caller cancellation.
 * @returns the cleanup result and the storage after it.
 */
export async function pruneStorage(
  input: StoragePruneRequest,
  signal?: AbortSignal,
): Promise<StoragePruneResponse> {
  return postJson<StoragePruneResponse>(PANEL_STORAGE_PRUNE_PATH, input, signal);
}

/**
 * The settings model, its write patch, and the read answer, as the host names
 * them.
 *
 * The contract module defines the wire shape once beside the routes; these
 * aliases keep the client's own imports free of the host-side settings module,
 * which no browser bundle may pull in.
 */
export type SettingsModel = PanelSettingsModel;

/** A partial settings write: any block, and any field inside it, may be omitted. */
export type SettingsPatch = PanelSettingsPatch;

/** Answer to the settings read: the resolved model plus whether the profile can be written. */
export type SettingsResponse = PanelSettingsResponse;

/**
 * Answer to a settings save.
 *
 * `saved` confirms the host wrote the profile through its config editor, and
 * `restart` says the plugin restarts on that change, so the panel must be
 * reloaded before the new settings can be read back. The contract module names
 * the shape beside its builder.
 */
export type SettingsSaveResponse = PanelSettingsSaveResponse;

/**
 * Read the settings the panel can show and edit.
 *
 * The host projects its resolved configuration into one model and reports
 * whether this composition can write the profile at all, so the view can
 * render every control from one answer instead of guessing defaults.
 * @param signal - caller cancellation.
 * @returns the settings model and the editable flag.
 */
export async function fetchSettings(signal?: AbortSignal): Promise<SettingsResponse> {
  const response = await fetch(PANEL_SETTINGS_PATH, {
    credentials: 'same-origin',
    headers: { accept: 'application/json' },
    ...(signal === undefined ? {} : { signal }),
  });
  if (!response.ok) throw new Error(await readError(response));
  return (await response.json()) as SettingsResponse;
}

/**
 * Write one settings patch to the profile through the host.
 *
 * The host owns the file write and validates every value before its config
 * editor sees it; a rejected patch comes back as a readable error, and a saved
 * one restarts the plugin. The panel never edits the profile itself, and only
 * the fields the user changed belong in `patch`.
 * @param patch - the partial settings write.
 * @param signal - caller cancellation.
 * @returns the host's save answer.
 */
export async function saveSettings(patch: SettingsPatch, signal?: AbortSignal): Promise<SettingsSaveResponse> {
  return postJson<SettingsSaveResponse>(PANEL_SETTINGS_PATH, { patch }, signal);
}

/**
 * Pause or resume native capture and read the status that resulted.
 * @param paused - whether capture should be paused.
 * @param signal - caller cancellation.
 * @returns the status after the write.
 */
export async function setCapturePaused(
  paused: boolean,
  signal?: AbortSignal,
): Promise<PanelCaptureStatusResponse> {
  return postJson<PanelCaptureStatusResponse>(PANEL_CAPTURE_PAUSE_PATH, { paused }, signal);
}

/**
 * Switch native capture on for this profile.
 *
 * The host writes `capture.enabled: true` through the profile's config editor and
 * answers that capture is on and the plugin restarts; it owns the file write, so
 * the panel never edits the profile itself. This is the first-run card's one
 * action: the remaining capture settings stay manual profile edits.
 * @param signal - caller cancellation.
 * @returns the host's answer.
 */
export async function enableNativeCapture(signal?: AbortSignal): Promise<NativeCaptureEnableResponse> {
  return postJson<NativeCaptureEnableResponse>(PANEL_CAPTURE_ENABLE_PATH, {}, signal);
}

/**
 * Rows the one-shot migration imported, keyed by owned-schema entity.
 *
 * The contract module names the wire shape beside its route; this alias keeps
 * the client's own imports free of the host-side panel modules.
 */
export type NativeMigrationCounts = PanelMigrationCounts;

/**
 * Answer to the one-shot Dayflow-to-owned-journal migration.
 *
 * `imported` reports what the import added, entity by entity; the setup card
 * shows one total instead of the whole table. `restart` says the host wrote the
 * cutover to the profile — the read source became the owned journal and native
 * capture was switched on — so the plugin restarts and the panel must be
 * reloaded before it can read the journal it just imported into.
 */
export type NativeMigrationResponse = PanelMigrationResponse;

/**
 * Import the Dayflow app's database into the owned journal and switch to it.
 *
 * This is the existing-Dayflow user's one action: the host opens the app's
 * database read-only, imports its history into the owned journal, writes
 * `source: owned` plus `capture.enabled: true` to the profile, and restarts the
 * plugin. The panel sends the single request and reports the counts; a failure
 * leaves the Dayflow source in place and the button retryable.
 *
 * The import is synchronous on the host's side — roughly 8 to 15 seconds for a
 * real database — so the action renders a pending state while it waits.
 * @param signal - caller cancellation.
 * @returns the imported row counts and the restart flag.
 */
export async function migrateToNative(signal?: AbortSignal): Promise<NativeMigrationResponse> {
  // The route takes no fields; the host reads the Dayflow database path from its
  // own configuration. An empty JSON body keeps every panel write uniform.
  return postJson<NativeMigrationResponse>(PANEL_SETUP_MIGRATE_PATH, {}, signal);
}

/**
 * The consent the first-run card can grant in one write.
 *
 * The card sends `cloud`: window metadata (text-only) goes to the DSH default
 * model. `local` is a supported value of the host route for a profile that
 * points at an owned local model, but the card offers no button for it, so a
 * local model stays a manual configuration.
 */
export type AnalysisSetupConsent = PanelAnalysisSetupConsent;

/**
 * Turn analysis on for this profile in one write.
 *
 * The host writes `analysis.consent` plus the DSH default provider/model through
 * the profile's config editor and answers that analysis is on and the plugin
 * restarts; it owns the file write, so the panel never edits the profile itself.
 * Only the consent crosses the wire — the host fills the model from its own
 * default selection, so the card can never pin a stale provider/model pair.
 * @param input - the consent to grant.
 * @param signal - caller cancellation.
 * @returns the host's answer.
 */
export async function setupAnalysis(
  input: { consent: AnalysisSetupConsent },
  signal?: AbortSignal,
): Promise<PanelAnalysisSetupResponse> {
  return postJson<PanelAnalysisSetupResponse>(PANEL_ANALYSIS_SETUP_PATH, input, signal);
}

/**
 * The direct analysis endpoint's wire shapes, as the contract module names them.
 *
 * 0.15 adds one optional `analysis.endpoint` block to the profile — a base URL,
 * a model id, and an optional label — plus one API key under the host's
 * credential seam; the settings snapshot carries the endpoint as a plain summary
 * and the key never rides in it. These aliases keep the client's imports free of
 * the host-side endpoint module, which no browser bundle may pull in.
 */
export type AnalysisEndpointInfo = PanelAnalysisEndpointInfo;

/** The credential facts the endpoint read may show; never the key itself. */
export type AnalysisEndpointCredential = PanelAnalysisEndpointCredential;

/** Answer to an endpoint read: the endpoint or `null`, plus its credential's facts. */
export type AnalysisEndpointView = PanelAnalysisEndpointView;

/**
 * The body one endpoint write sends.
 *
 * The contract's request minus its stale `test` flag: the endpoint route probes
 * on every save and refuses an unknown body field, so the client can never ask
 * it to skip the probe.
 */
export type AnalysisEndpointSaveBody = Omit<PanelAnalysisEndpointSaveRequest, 'test'>;

/** Answer to a successful endpoint write: the state the save left behind. */
export type AnalysisEndpointSaveResponse = PanelAnalysisEndpointSaveResponse;

/**
 * Read the direct analysis endpoint and its API-key credential's facts.
 *
 * `endpoint: null` means no complete endpoint is configured and analysis falls
 * back to the profile's provider/model pair. The answer never carries the key —
 * only `configured`, the provider's `masked` preview, `writable`, and `source` —
 * so it is safe to render beside an editable form.
 *
 * The read is the card's authority: it re-reads after every save instead of
 * polling the pre-restart instance, and the view stays usable while the settings
 * snapshot's endpoint summary may lag by one restart.
 * @param signal - caller cancellation.
 * @returns the endpoint, or `null`, and its credential's facts.
 */
export async function fetchAnalysisEndpoint(signal?: AbortSignal): Promise<AnalysisEndpointView> {
  const response = await fetch(PANEL_ANALYSIS_ENDPOINT_PATH, {
    credentials: 'same-origin',
    headers: { accept: 'application/json' },
    ...(signal === undefined ? {} : { signal }),
  });
  if (!response.ok) throw new Error(await readError(response));
  return (await response.json()) as AnalysisEndpointView;
}

/**
 * Test and save the direct analysis endpoint in one write.
 *
 * The host validates the body, probes the endpoint with the effective key — the
 * body's new one, or the stored one when the body sends none — and persists only
 * after the probe passes; a failed probe answers 400 and writes nothing, and the
 * answer's message is already redacted and safe to show. Both endpoint fields
 * blank removes the block (back to the host default), a non-empty `apiKey` is
 * stored after its probe, `label` renames the endpoint, and `clearKey: true`
 * removes only the stored key. There is no skip-test flag. A saved write
 * restarts the plugin, so the panel is reloaded before the endpoint is in use.
 * @param input - the endpoint, label, or key change.
 * @param signal - caller cancellation.
 * @returns the endpoint view the save left behind.
 */
export async function saveAnalysisEndpoint(
  input: AnalysisEndpointSaveBody,
  signal?: AbortSignal,
): Promise<AnalysisEndpointSaveResponse> {
  return postJson<AnalysisEndpointSaveResponse>(PANEL_ANALYSIS_ENDPOINT_PATH, input, signal);
}

/**
 * Add one long task to the owned journal.
 * @param title - the task title; the host trims and bounds it.
 * @param signal - caller cancellation.
 * @returns the new task's summary.
 */
export async function addTask(title: string, signal?: AbortSignal): Promise<PanelTaskAddResponse> {
  return postJson<PanelTaskAddResponse>(PANEL_TASK_ADD_PATH, { title }, signal);
}

/**
 * Remember one dated preference claim about how the user works.
 * @param text - the claim; the host dates it to the current Dayflow day.
 * @param signal - caller cancellation.
 * @returns the new claim's summary.
 */
export async function addMemory(text: string, signal?: AbortSignal): Promise<PanelMemoryAddResponse> {
  return postJson<PanelMemoryAddResponse>(PANEL_MEMORY_ADD_PATH, { text }, signal);
}

/**
 * Append one line to today's saved day reflection.
 * @param text - the line to append.
 * @param signal - caller cancellation.
 * @returns the saved reflection.
 */
export async function addReflection(text: string, signal?: AbortSignal): Promise<PanelReflectionAddResponse> {
  return postJson<PanelReflectionAddResponse>(PANEL_REFLECTION_ADD_PATH, { text }, signal);
}

/**
 * Scan the recent history for activity that looks like a task's work.
 *
 * The answer is a read-only preview: the host reads the active backend's
 * activity but attaches nothing until {@link linkTaskHistory} is called.
 * @param taskId - the task to scan for.
 * @param days - how many recent Dayflow days to cover; omitted means the host's 14.
 * @param signal - caller cancellation.
 * @returns the matching days, newest first.
 */
export async function scanTaskHistory(
  taskId: number,
  days?: number,
  signal?: AbortSignal,
): Promise<PanelTaskScanResponse> {
  const payload: PanelTaskScanRequest = days === undefined ? { task_id: taskId } : { task_id: taskId, days };
  return postJson<PanelTaskScanResponse>(PANEL_TASK_SCAN_PATH, payload, signal);
}

/**
 * Attach confirmed history days to a task as its sessions.
 *
 * Linking the same day again replaces that day's minutes instead of doubling
 * them, so a retried link is safe.
 * @param taskId - the task to attach the days to.
 * @param days - the confirmed days from a scan preview.
 * @param signal - caller cancellation.
 * @returns the updated task and the days now attached.
 */
export async function linkTaskHistory(
  taskId: number,
  days: PanelTaskLinkRequest['days'],
  signal?: AbortSignal,
): Promise<PanelTaskLinkResponse> {
  return postJson<PanelTaskLinkResponse>(PANEL_TASK_LINK_PATH, { task_id: taskId, days }, signal);
}

/** One decision the insights view can send for a still-open review item. */
export type ReviewDecision = 'keep' | 'accept' | 'discard' | 'reject';

/**
 * Apply the user's decision to one review item.
 *
 * The panel is the user's own surface, so every write carries `confirm: true`;
 * the host refuses a decision without it. A negative decision with
 * `forever: true` hard-suppresses the item's fingerprint so the agent never
 * proposes it again, while a plain discard only soft-suppresses it.
 * @param id - the review item's id.
 * @param decision - keep/accept for the forward path, discard/reject to drop it.
 * @param options - the optional decision note and the permanent-suppression flag.
 * @param signal - caller cancellation.
 * @returns the decided item, plus the task or memory the decision produced.
 */
export async function postReviewDecision(
  id: number,
  decision: ReviewDecision,
  options?: { note?: string; forever?: boolean },
  signal?: AbortSignal,
): Promise<PanelReviewDecisionResponse> {
  const payload: PanelReviewDecisionRequest = { id, decision, confirm: true };
  if (options?.note !== undefined) payload.note = options.note;
  if (options?.forever !== undefined) payload.forever = options.forever;
  return postJson<PanelReviewDecisionResponse>(PANEL_REVIEW_DECIDE_PATH, payload, signal);
}

/**
 * Attach one day of work to a long task.
 *
 * Attaching the same `(task, day)` again replaces that day's minutes instead of
 * doubling them, so the write is safe to retry. The panel keeps no attach form
 * of its own: the history scan's Link button is the only attach entry point.
 * @param id - the task's id.
 * @param day - the Dayflow day key (`YYYY-MM-DD`) to attach.
 * @param minutes - the day's minutes from the scan preview.
 * @param options - the optional note and the matched activity ids.
 * @param signal - caller cancellation.
 * @returns the updated task, with its full session list.
 */
export async function postTaskAttach(
  id: number,
  day: string,
  minutes: number,
  options?: { note?: string; activity_ids?: number[] },
  signal?: AbortSignal,
): Promise<PanelTaskAttachResponse> {
  const payload: PanelTaskAttachRequest = { id, day, minutes, confirm: true };
  if (options?.note !== undefined) payload.note = options.note;
  if (options?.activity_ids !== undefined) payload.activity_ids = options.activity_ids;
  return postJson<PanelTaskAttachResponse>(PANEL_TASK_ATTACH_PATH, payload, signal);
}

/**
 * Remove one day from a long task's progress.
 *
 * Detaching a day that was never attached is a no-op that still answers with the
 * current task, so a stale row can always be repaired.
 * @param id - the task's id.
 * @param day - the day to detach.
 * @param signal - caller cancellation.
 * @returns the updated task, with the day gone from its sessions.
 */
export async function postTaskDetach(
  id: number,
  day: string,
  signal?: AbortSignal,
): Promise<PanelTaskDetachResponse> {
  const payload: PanelTaskDetachRequest = { id, day, confirm: true };
  return postJson<PanelTaskDetachResponse>(PANEL_TASK_DETACH_PATH, payload, signal);
}
