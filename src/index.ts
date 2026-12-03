/**
 * dsh-plugin-dayflow: the Dayflow work journal as DSH tools and skills.
 *
 * The Dayflow Mac app records the user's screen and turns it into a timeline of
 * activities. This plugin exposes that timeline natively: twenty-three tools
 * (twelve reads, one journal importer, one review queue, one long-task tool, one
 * memory tool, one reflection tool, and six gated edits), plus Dayflow's eight
 * skills. The read backend can be the app's SQLite database or the plugin-owned
 * journal.
 *
 * It also injects one budgeted system context: the active long tasks and the
 * most recent non-superseded memory claims, so the model starts each session
 * knowing what is in flight. Empty data injects nothing.
 *
 * On hosts that expose the command registry, five optional slash commands give
 * the user quick capture that writes the owned journal directly, without a model
 * turn (`/dayflow-task`, `/dayflow-remember`, `/dayflow-reflect`), plus two
 * manual background triggers (`/dayflow-analyze`, `/dayflow-run-close`).
 *
 * When capture and analysis are both enabled, one {@link AnalysisWorker} runs
 * the analysis pipeline on its own timer and one {@link AutomationScheduler}
 * closes the day at `automation.dailyAt` (04:00 by default) and the week on
 * `automation.weeklyOn`: a daily brief, the day's insight pass, and the weekly
 * rollup, each recorded in the automation ledger so a restart resumes instead of
 * duplicating. Both live behind a dynamic `llm` injection: a composition without
 * the model service still loads everything else, and neither loop starts without
 * an analyser.
 *
 * The timeline covers screen activity only. It has no location, calendar, or
 * presence data, so a quiet stretch means nothing was captured rather than
 * nothing happened; the prompt and the skills tell the model to say so.
 * @module dsh-plugin-dayflow
 */

import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import type { Context } from '@deepseek-ai/cordis';

import { Config, resolveConfig } from './config.js';
import type { DayflowConfig, ResolvedConfig } from './config.js';
import {
  ANALYSIS_ENDPOINT_CREDENTIAL_REF,
  credentialServiceFromHost,
  describeAnalysisEndpoint,
  resolveAnalysisApiKey,
  selectAnalysisAnalyser,
  testAnalysisEndpoint,
} from './analyse/endpoint.js';
import type { AnalysisAnalyserFallbackReason, CredentialServiceLike } from './analyse/endpoint.js';
import type { HostLlmLike } from './analyse/host.js';
import type { AnalysisRunResult } from './analyse/pipeline.js';
import { AnalysisWorker } from './analyse/worker.js';
import { runDayInsights } from './automation/insights.js';
import { runWeeklyLint } from './automation/lint.js';
import type { WeeklyLintResult } from './automation/lint.js';
import { AutomationScheduler } from './automation/scheduler.js';
import type { AutomationCloseOutcome } from './automation/scheduler.js';
import { writeDailyBrief } from './briefs/daily.js';
import { writeWeeklyBrief } from './briefs/weekly.js';
import { readPreferences } from './categories.js';
import { registerCommands } from './commands.js';
import type { CommandRegistration } from './commands.js';
import { registerMemoryContext } from './context.js';
import { DayflowError } from './errors.js';
import { importDayflowDatabase } from './journal.js';
import {
  ANALYSIS_ENDPOINT_UNAVAILABLE_TEXT,
  ANALYSIS_SETUP_NO_DEFAULT_MODEL_TEXT,
  ANALYSIS_SETUP_UNAVAILABLE_TEXT,
  CAPTURE_ENABLE_UNAVAILABLE_TEXT,
  MIGRATION_UNAVAILABLE_TEXT,
  registerPanelRoutes,
} from './panel.js';
import type { PanelAnalysisEndpointSaveInput } from './panel.js';
import type {
  PanelAnalysisSetupRequest,
  PanelAutomationStatus,
  PanelCapturePermission,
  PanelMigrationResult,
} from './panel-contract.js';
import { CaptureEngine } from './capture/engine.js';
import { createRecorderCaptureProvider } from './capture/recorder.js';
import type { RecorderCaptureProvider } from './capture/recorder.js';
import { createNativeCaptureProvider } from './capture/provider.js';
import type { CaptureProvider, NativeCaptureProvider } from './capture/provider.js';
import { defaultVideosDirectory } from './paths.js';
import { registerPrompt } from './prompt.js';
import { buildPanelSettings, settingsWritable, writePanelSettings } from './settings.js';
import { detectDayflow } from './setup.js';
import { registerSkills } from './skills.js';
import type { ToolRuntime } from './tools/shared.js';
import { readTools } from './tools/read.js';
import { journalImportTools } from './tools/import.js';
import { memoryTools } from './tools/memory.js';
import { reflectionTools } from './tools/reflection.js';
import { reviewTools } from './tools/review.js';
import { setupTools } from './tools/setup.js';
import { taskTools } from './tools/task.js';
import { writeTools } from './tools/write.js';

/** Cordis plugin name, used in loader diagnostics and log lines. */
export const name = 'dayflow';

/** Services the plugin needs before it can load. */
export const inject = ['tools', 'skills', 'systemPrompt'];

export { Config };
export type { DayflowConfig };

/**
 * Locate the bundled `skills` directory.
 *
 * The published layout is `lib/index.js` beside `skills/`; the test build is
 * one level deeper, so both are tried before giving up.
 * @returns the absolute path to the skills root.
 */
export function skillsDirectory(): string {
  const candidates = [new URL('../skills/', import.meta.url), new URL('../../skills/', import.meta.url)];
  for (const candidate of candidates) {
    const path = fileURLToPath(candidate);
    if (existsSync(path)) return path;
  }
  return fileURLToPath(candidates[0] as URL);
}

/**
 * Render one manual analysis run for `/dayflow-analyze`.
 * @param result - what the run did.
 * @returns a one-line, user-facing summary.
 */
function describeAnalysisRun(result: AnalysisRunResult): string {
  if (result.outcome === 'empty') return `${result.day}: no frames to analyse`;
  const parts = [`${result.day}: ${String(result.analysed)}/${String(result.windows)} window(s) analysed`];
  if (result.activitiesWritten > 0) parts.push(`${String(result.activitiesWritten)} card(s) written`);
  if (result.skipped > 0) parts.push(`${String(result.skipped)} skipped`);
  if (result.failed > 0) parts.push(`${String(result.failed)} failed`);
  if (result.outcome === 'blocked') parts.push(`blocked by ${result.blockedReason ?? 'a gate'}`);
  return parts.join(' · ');
}

/** The text the analysis command shows when no worker is mounted. */
const ANALYSIS_UNAVAILABLE_TEXT = 'analysis is not enabled or the model service is unavailable';

/** The text the close command shows when no scheduler is mounted. */
const AUTOMATION_UNAVAILABLE_TEXT = 'automation is not enabled or the model service is unavailable';

/**
 * The gate reasons a brief or insight pass reports instead of doing its work.
 *
 * The automation passes share the profile's consent and provider settings with
 * frame analysis, so a blocked pass is a configuration outcome, not a failure:
 * the run is recorded as skipped with the reason the panel and the status show.
 */
const AUTOMATION_BLOCKED_REASONS: ReadonlySet<string> = new Set([
  'analysis-disabled',
  'consent:none',
  'consent:endpoint-not-local',
  'provider-unset',
  'model-unset',
]);

/** The part of a brief-writing result the close mapping reads. */
interface BriefOutcomeView {
  status: string;
  reason?: string;
}

/** The part of an insight-pass result the close mapping reads. */
interface InsightsOutcomeView {
  status: string;
  reasons: readonly string[];
}

/**
 * Map a daily brief plus a day's insight pass onto one close outcome.
 *
 * Both passes share the same gates, so when both are skipped the reason says
 * whether the close was blocked (consent, provider, or model) — recorded as
 * skipped — or whether it simply had nothing new to write, which is a completed,
 * idempotent close. A thrown failure never reaches this mapping: the close
 * callback records it as failed, which is how a broken model call reaches the
 * scheduler's bounded retry.
 * @param brief - what the daily brief pass reported.
 * @param insights - what the day's insight pass reported.
 * @returns the close outcome the scheduler records.
 */
function describeDayClose(brief: BriefOutcomeView, insights: InsightsOutcomeView): AutomationCloseOutcome {
  if (brief.status === 'skipped' && insights.status === 'skipped') {
    const blocked = [brief.reason, insights.reasons[0]].find(
      (reason) => reason !== undefined && AUTOMATION_BLOCKED_REASONS.has(reason),
    );
    return blocked === undefined ? { status: 'complete' } : { status: 'skipped', error: blocked };
  }
  return { status: 'complete' };
}

/**
 * Map a weekly-brief result plus the week's memory-lint pass onto one close outcome.
 *
 * Both passes are part of the same weekly close: the lint pass runs first, its
 * `findings`/`proposals`/`summary` become the brief's memory-health digest, and
 * the brief is only written after it. A thrown failure never reaches this
 * mapping: the close callback records it as failed, which is how a broken model
 * call or a broken lint scan reaches the scheduler's bounded retry.
 *
 * A gate that blocks both passes (consent, provider, model) is recorded as
 * `skipped` with that reason, exactly as the day close does. When both passes
 * only skip because their week was already recorded, the close is `skipped` too:
 * the work for that Monday is already in the journal and the reason says which
 * half reported it first. Any other combination counts as a completed close.
 * @param weekly - what the weekly brief pass reported.
 * @param lint - what the week's memory-lint pass reported.
 * @returns the close outcome the scheduler records.
 */
function describeWeekClose(weekly: BriefOutcomeView, lint: WeeklyLintResult): AutomationCloseOutcome {
  const blocked = [weekly.reason, lint.reason].find(
    (reason) => reason !== undefined && AUTOMATION_BLOCKED_REASONS.has(reason),
  );
  if (blocked !== undefined) return { status: 'skipped', error: blocked };
  if (weekly.status !== 'skipped' || lint.status !== 'skipped') return { status: 'complete' };
  const reason = weekly.reason ?? lint.reason;
  return reason === undefined ? { status: 'complete' } : { status: 'skipped', error: reason };
}

/**
 * The automation status the panel shows when the scheduler is not mounted.
 *
 * The profile still says when a close would run and how far a catch-up reaches;
 * only the live state (a running pass, the last closes) is missing.
 * @param resolved - the resolved plugin configuration.
 * @returns the scheduled status with no run history.
 */
function scheduledAutomationStatus(resolved: ResolvedConfig): PanelAutomationStatus {
  return {
    enabled: resolved.automation.enabled,
    running: false,
    dailyAt: resolved.automation.dailyAt,
    weeklyOn: resolved.automation.weeklyOn,
    catchUpDays: resolved.automation.catchUpDays,
  };
}

/**
 * The host's profile config editor, as far as this plugin uses it.
 *
 * `edit` persists a complete raw config for one loader entry and reconciles it
 * through the normal Loader path, which restarts the affected plugin.
 */
interface ProfileConfigEditor {
  edit(
    entry: unknown,
    change: (current: Record<string, unknown>) => Record<string, unknown>,
  ): Promise<void>;
}

/**
 * The live context members the composition writes configuration through.
 *
 * Neither is part of the plugin's declared service list: the config editor is
 * an optional host service, and the loader entry is added to the fiber by the
 * profile loader, so both are read through this narrow structural shape.
 */
interface ConfigurableContext {
  get?: (name: string) => unknown;
  fiber?: { entry?: unknown };
}

/**
 * The host's default-model service, as far as this plugin uses it.
 *
 * The selection is the agent-level provider/model pair DSH itself is configured
 * to use; the analysis setup falls back to it when the panel sends only a
 * consent, so the card never pins a stale pair. The service is optional (a
 * headless composition may not mount it), hence the structural shape.
 */
interface AgentDefaultModelService {
  currentSelection(): { provider?: unknown; model?: unknown } | null | undefined;
}

/**
 * Read the host's current default model selection as a complete pair.
 *
 * The plugin names no vendor and guesses no pair: a missing service, a partial
 * selection, or a service that throws all mean the analysis block cannot name a
 * model, and the setup reports a `bridge_error` instead.
 * @param service - the host's `agentDefaultModel` service, if mounted.
 * @returns the trimmed provider/model pair, or undefined when there is none.
 */
function agentDefaultModelPair(service: unknown): { provider: string; model: string } | undefined {
  if (service === null || typeof service !== 'object') return undefined;
  const current = service as AgentDefaultModelService;
  if (typeof current.currentSelection !== 'function') return undefined;
  let selection: { provider?: unknown; model?: unknown } | null | undefined;
  try {
    selection = current.currentSelection();
  } catch {
    return undefined;
  }
  if (selection === null || typeof selection !== 'object') return undefined;
  const provider = typeof selection.provider === 'string' ? selection.provider.trim() : '';
  const model = typeof selection.model === 'string' ? selection.model.trim() : '';
  return provider === '' || model === '' ? undefined : { provider, model };
}

/**
 * Save the first-run analysis setup into the current profile patch.
 *
 * The panel route validates the body and delegates here, because only the
 * composition owns configuration writes. A body that omits the pair (or one
 * half of it) falls back to the host's default model selection; the `analysis`
 * block then gets the consent and a complete `provider`/`model` pair, with an
 * empty `models: []` so the written legacy pair is the effective one instead of
 * a named-list selector, and every other config key preserved.
 * @param ctx - the harness context.
 * @param input - the validated setup body.
 */
async function saveAnalysisSetup(ctx: Context, input: PanelAnalysisSetupRequest): Promise<void> {
  const host = ctx as unknown as ConfigurableContext;
  const editor = host.get?.('configEditor') as ProfileConfigEditor | undefined;
  const entry = host.fiber?.entry;
  if (editor?.edit === undefined || entry === undefined) {
    throw new DayflowError(ANALYSIS_SETUP_UNAVAILABLE_TEXT, 'bridge_error');
  }
  let provider = input.provider ?? '';
  let model = input.model ?? '';
  if (provider === '' || model === '') {
    const selection = agentDefaultModelPair(host.get?.('agentDefaultModel'));
    if (selection === undefined) {
      throw new DayflowError(ANALYSIS_SETUP_NO_DEFAULT_MODEL_TEXT, 'bridge_error');
    }
    if (provider === '') provider = selection.provider;
    if (model === '') model = selection.model;
  }
  await editor.edit(entry, (current) => {
    // Keep the rest of the row's configuration and the rest of the analysis
    // block; only the consent and the call pair change. The named model list is
    // cleared so it cannot contradict the pair the resolver reads.
    const analysis =
      typeof current.analysis === 'object' && current.analysis !== null
        ? (current.analysis as Record<string, unknown>)
        : {};
    return {
      ...current,
      analysis: { ...analysis, consent: input.consent, provider, model, models: [] },
    };
  });
}

/**
 * Persist one validated direct-endpoint save: the key, then the profile block.
 *
 * Only the composition owns the credential store and the profile config editor,
 * so the panel route delegates here after it validated and tested the body.
 * The key is written first: a failure then leaves an unused credential rather
 * than an endpoint that cannot authenticate. Setting `endpoint: null` removes
 * `analysis.endpoint` from the row's analysis block so the legacy
 * provider/model pair applies again; every other row key survives.
 * @param ctx - the harness context.
 * @param input - the validated endpoint/credential change.
 */
async function saveAnalysisEndpoint(ctx: Context, input: PanelAnalysisEndpointSaveInput): Promise<void> {
  const host = ctx as unknown as ConfigurableContext;
  const credentials = credentialServiceFromHost(host);
  const editor = host.get?.('configEditor') as ProfileConfigEditor | undefined;
  const entry = host.fiber?.entry;
  if (
    credentials === undefined ||
    credentials.set === undefined ||
    credentials.unset === undefined ||
    editor?.edit === undefined ||
    entry === undefined
  ) {
    throw new DayflowError(ANALYSIS_ENDPOINT_UNAVAILABLE_TEXT, 'bridge_error');
  }
  if (input.apiKey !== undefined) {
    await credentials.set(ANALYSIS_ENDPOINT_CREDENTIAL_REF, input.apiKey);
  } else if (input.clearKey === true) {
    await credentials.unset(ANALYSIS_ENDPOINT_CREDENTIAL_REF);
  }
  if (input.endpoint === undefined) return;
  const endpoint = input.endpoint;
  await editor.edit(entry, (current) => {
    const existing =
      typeof current.analysis === 'object' && current.analysis !== null
        ? (current.analysis as Record<string, unknown>)
        : {};
    if (endpoint === null) {
      const { endpoint: _removed, ...rest } = existing;
      return { ...current, analysis: rest };
    }
    return {
      ...current,
      analysis: {
        ...existing,
        endpoint: {
          baseUrl: endpoint.baseUrl,
          model: endpoint.model,
          ...(endpoint.label === undefined ? {} : { label: endpoint.label }),
        },
      },
    };
  });
}

/**
 * Migrate an existing Dayflow installation onto the plugin-owned journal.
 *
 * The existing-Dayflow first run: import the app's read-only database into the
 * owned journal through the shipped idempotent importer, then edit the profile
 * to read the owned journal and record natively, so the plugin takes over from
 * the app instead of reading it. The import is a synchronous one-time pass —
 * seconds on a large database (about eight seconds for a 190 MB
 * `chunks.sqlite` on this Mac) — so the request blocks for its duration.
 *
 * Ordering is the failure rule: the import runs first and a failed import
 * throws before any configuration is written, so the profile keeps reading
 * Dayflow and the user can retry. Only a completed import reaches the one
 * config-editor write, which keeps every other row key and flips the backend
 * selector pair plus `capture.enabled` (the `source`/`dayflow` aliases must
 * agree, or the resolved config rejects the profile).
 * @param ctx - the harness context.
 * @param runtime - the plugin runtime.
 * @returns the rows the migration imported, for the panel's answer.
 */
async function migrateToNative(ctx: Context, runtime: ToolRuntime): Promise<PanelMigrationResult> {
  const host = ctx as unknown as ConfigurableContext;
  const editor = host.get?.('configEditor') as ProfileConfigEditor | undefined;
  const entry = host.fiber?.entry;
  if (editor?.edit === undefined || entry === undefined) {
    throw new DayflowError(MIGRATION_UNAVAILABLE_TEXT, 'bridge_error');
  }
  const report = importDayflowDatabase({
    sourcePath: runtime.config.databasePath,
    journalPath: runtime.config.journalPath,
    sourceId: 'dayflow',
    categories: runtime.preferences().categories,
  });
  await editor.edit(entry, (current) => {
    // Keep the rest of the row's configuration; only the read backend and the
    // native capture master switch change. The selector pair must stay
    // consistent, so both the `source` name and its `dayflow` alias are written.
    const capture =
      typeof current.capture === 'object' && current.capture !== null
        ? (current.capture as Record<string, unknown>)
        : {};
    return {
      ...current,
      source: 'owned',
      dayflow: false,
      capture: { ...capture, enabled: true },
    };
  });
  return { imported: report.imported };
}

/**
 * Mount the Dayflow plugin.
 * @param ctx - the harness context.
 * @param config - validated profile configuration.
 */
export function apply(ctx: Context, config: DayflowConfig = {}): void {
  const resolved = resolveConfig(config);
  const runtime: ToolRuntime = {
    config: resolved,
    preferences: () => readPreferences(),
    presence: () => detectDayflow(resolved.databasePath),
  };
  // The host credential service is optional (a minimal composition need not
  // mount one). The direct analysis endpoint reads its key through it per call,
  // and the panel's endpoint bridge describes/writes the same reference; when
  // it is missing, the endpoint path falls back to the host provider/model.
  const credentials: CredentialServiceLike | undefined = credentialServiceFromHost(
    ctx as unknown as ConfigurableContext,
  );

  // The worker and the close scheduler are created only when the host exposes
  // `llm`; the command seam is read lazily because the command registry is
  // injected before either loop exists.
  let analysisWorker: AnalysisWorker | undefined;
  // Why the analyser selection fell back to the host adapter while an endpoint
  // is configured (0.15); the panel's analysis status reports it so a configured
  // endpoint never disappears silently.
  let analyserFallback: AnalysisAnalyserFallbackReason | undefined;
  let analysisRunner: (() => Promise<{ ok: boolean; text: string }>) | undefined;
  let automationScheduler: AutomationScheduler | undefined;
  let closeRunner: (() => Promise<{ ok: boolean; text: string }>) | undefined;

  for (const tool of readTools(runtime)) ctx.tools.register(tool);
  for (const tool of journalImportTools(runtime)) ctx.tools.register(tool);
  for (const tool of reviewTools(runtime)) ctx.tools.register(tool);
  for (const tool of taskTools(runtime)) ctx.tools.register(tool);
  for (const tool of memoryTools(runtime)) ctx.tools.register(tool);
  for (const tool of reflectionTools(runtime)) ctx.tools.register(tool);
  if (resolved.edits) {
    for (const tool of writeTools(runtime)) ctx.tools.register(tool);
  }
  if (resolved.allowInstall && resolved.dayflow) {
    // Off by default: installing changes the machine; an owned-only profile has
    // no reason to install the source app.
    for (const tool of setupTools(runtime)) ctx.tools.register(tool);
  }
  if (resolved.skills) {
    registerSkills(ctx, skillsDirectory());
  }
  // The native screenshot provider answers the panel's permission probe and is
  // the recorder's fallback. It is created lazily and only when capture is
  // switched on, because the provider compiles a small macOS helper on first use.
  let provider: NativeCaptureProvider | undefined;
  const captureProvider = (): NativeCaptureProvider =>
    (provider ??= createNativeCaptureProvider());

  // The engine records video through a long-lived ScreenCaptureKit helper when
  // the profile allows it (on by default): segmented mp4 clips beside the
  // journal, and the same stream supplies the engine's JPEG frames. The
  // provider falls back to the native provider by itself when the recorder
  // cannot be compiled, spawned, or kept running.
  let recorderProvider: RecorderCaptureProvider | undefined;
  /**
   * The mounted capture engine, when capture is on.
   *
   * The panel's pause route reaches it through the `capturePause` hook below so
   * the recorder's Swift helper hears SIGUSR1/SIGUSR2 immediately instead of at
   * the next engine tick; the journal write stays the source of truth.
   */
  let captureEngine: CaptureEngine | undefined;
  const engineProvider = (): CaptureProvider => {
    if (resolved.capture.videoEnabled === false) return captureProvider();
    recorderProvider ??= createRecorderCaptureProvider({
      videosDirectory: defaultVideosDirectory(runtime.config.journalPath),
      segmentSeconds: resolved.capture.videoSegmentSeconds,
      fps: resolved.capture.videoFps,
      idleSeconds: resolved.capture.idleSeconds,
      pauseApps: resolved.capture.pauseApps,
      nativeProvider: captureProvider(),
    });
    return recorderProvider;
  };

  if (resolved.panel) {
    // Optional: only mounts where a Web connection service exists. The capture
    // permission probe uses the native provider (the recorder reuses it too);
    // when the helper cannot answer the panel shows "unknown" rather than
    // failing the route.
    const capturePermission = async (): Promise<PanelCapturePermission> => {
      if (!resolved.capture.enabled) return 'unknown';
      try {
        return await captureProvider().permission();
      } catch {
        return 'unknown';
      }
    };
    registerPanelRoutes(ctx, runtime, {
      capturePermission,
      // Deliver the panel's pause/resume to the mounted engine so a recorder
      // finalizes its open segment within about a second instead of at the next
      // tick. The journaled flag is written by the route first and stays the
      // source of truth; without a mounted engine this is a no-op.
      capturePause: async (paused) => {
        if (paused) await captureEngine?.pause();
        else await captureEngine?.resume();
      },
      // The status line reads the worker's state through this hook; it answers
      // "stopped" until the analysis worker has been mounted.
      analysisWorker: () => analysisWorker?.status() ?? { running: false },
      // The close line reads the scheduler's live state through this hook; it
      // answers with the profile's schedule until the scheduler has been mounted.
      automationStatus: () => automationScheduler?.status() ?? scheduledAutomationStatus(resolved),
      // The first-run guide's one action: flip the current profile's capture
      // switch. Only the composition may persist configuration, so this owns the
      // host config-editor call; the write restarts the plugin, which is why the
      // route answers `restart: true`. A context without the editor or the
      // loader entry (a composition that cannot save configuration) answers the
      // shipped `bridge_error` JSON instead of pretending the switch changed.
      enableCapture: async () => {
        const host = ctx as unknown as ConfigurableContext;
        const editor = host.get?.('configEditor') as ProfileConfigEditor | undefined;
        const entry = host.fiber?.entry;
        if (editor?.edit === undefined || entry === undefined) {
          throw new DayflowError(CAPTURE_ENABLE_UNAVAILABLE_TEXT, 'bridge_error');
        }
        await editor.edit(entry, (current) => {
          // Keep the rest of the row's configuration; only the master capture
          // switch changes, so the analysis consent and the model pair stay as
          // the user set them.
          const capture =
            typeof current.capture === 'object' && current.capture !== null
              ? (current.capture as Record<string, unknown>)
              : {};
          return { ...current, capture: { ...capture, enabled: true } };
        });
      },
      // The analysis half of the first run: save the user's consent and the
      // model pair the worker will call. A consent-only body falls back to the
      // agent default model, so the card cannot pin a stale pair; like the
      // capture switch this is a profile write the plugin cannot do itself, so
      // a context without an editor, an entry, or a default selection answers
      // a `bridge_error` JSON instead of pretending analysis is configured.
      setupAnalysis: async (input) => saveAnalysisSetup(ctx, input),
      // The existing-Dayflow one-time migration: import the app's database into
      // the owned journal, then point the profile at it with native capture on.
      // A profile that cannot save configuration answers the shipped
      // `bridge_error` JSON; a failed import writes nothing, so the user can
      // retry without the plugin having moved the read backend.
      migrateToNative: async () => migrateToNative(ctx, runtime),
      // The Settings view: the read projects the resolved configuration, the
      // editable probe answers whether this profile owns the config editor and
      // this plugin's loader entry, and the write deep-merges one validated
      // patch into the current raw config through a single editor call. Only the
      // composition owns configuration, so the route never reads or writes the
      // profile patch itself; every unnamed key survives the merge.
      settings: {
        read: () => buildPanelSettings(runtime),
        editable: () => settingsWritable(ctx as unknown as ConfigurableContext),
        write: (patch) => writePanelSettings(ctx as unknown as ConfigurableContext, patch),
      },
      // The direct analysis endpoint (0.15): the read describes the endpoint
      // and the key's facts without the value, the test sends the minimal
      // connection probe, and the save writes the credential and the profile
      // block. `writable` needs both halves a save touches — the credential
      // service and the config editor plus this plugin's loader entry.
      analysisEndpoint: {
        read: () => describeAnalysisEndpoint(resolved.analysis.endpoint, credentials),
        writable: () =>
          credentials?.set !== undefined &&
          credentials.unset !== undefined &&
          settingsWritable(ctx as unknown as ConfigurableContext),
        test: async (input) => {
          // A blank key means "probe the stored key": resolve it server-side
          // through the same seam the analyser uses; it is never echoed.
          const apiKey = input.apiKey?.trim() ?? '';
          const effectiveKey = apiKey === '' ? ((await resolveAnalysisApiKey(credentials)) ?? '') : apiKey;
          return testAnalysisEndpoint({
            baseUrl: input.baseUrl,
            model: input.model,
            apiKey: effectiveKey,
            requireLocalhost: resolved.analysis.consent === 'local',
          });
        },
        save: (input) => saveAnalysisEndpoint(ctx, input),
      },
      // The composition is the only layer that chose the analyser, so it owns
      // the fallback reason the status line reports.
      analysisEndpointFallback: () => analyserFallback,
    });
  }

  if (resolved.capture.enabled) {
    // Native capture is off by default. This effect is the Phase 1 capture
    // engine: it writes JPEG frames under $DSH_HOME/dayflow/frames/ and one
    // `screenshots` row per stored frame, with dedupe, idle/lock/pause gates,
    // and retention cleanup. It does not analyse frames, build activity cards,
    // write a timeline, or generate insights — that is a later phase. The
    // engine is independent of the panel: capture keeps running with `panel:
    // false`, and on a machine without the macOS permission it records an
    // error outcome instead of crashing the plugin.
    ctx.effect(() => {
      const engine = new CaptureEngine({
        journalPath: runtime.config.journalPath,
        provider: engineProvider(),
        config: resolved,
      });
      captureEngine = engine;
      engine.start();
      return () => {
        engine.stop();
        if (captureEngine === engine) captureEngine = undefined;
        // The recorder is a child process: a reload must not leave a second
        // one writing the same video directory.
        void recorderProvider?.dispose();
      };
    }, 'dayflow capture: engine');
  }
  registerPrompt(ctx);
  // Budgeted, read-only context: active long tasks and recent memory claims.
  // A profile can switch it off; empty data contributes no context at all.
  registerMemoryContext(ctx, runtime);
  // Optional human commands: hosts without a command registry skip them. The
  // analysis command reads `analysisRunner` lazily, so it is registered before
  // the worker exists and answers with an error result until one does.
  ctx.inject(['commands'], (scoped) => {
    registerCommands(scoped as unknown as { commands: CommandRegistration }, runtime, {
      runAnalysis: () =>
        analysisRunner === undefined
          ? Promise.resolve({ ok: false, text: ANALYSIS_UNAVAILABLE_TEXT })
          : analysisRunner(),
      // The close command runs the scheduler's own pass, so the timer and the
      // manual trigger share the ledger, the catch-up window, and the gates.
      runClose: () =>
        closeRunner === undefined
          ? Promise.resolve({ ok: false, text: AUTOMATION_UNAVAILABLE_TEXT })
          : closeRunner(),
    });
  });

  if (resolved.capture.enabled && resolved.analysis.enabled) {
    // Frame analysis needs captured frames and a model service. It is mounted
    // inside a dynamic `llm` injection: a composition without the host LLM
    // keeps the rest of the plugin but starts no worker, rather than running a
    // pipeline whose missing analyser would write skipped terminal jobs.
    ctx.inject(['llm'], (scoped) => {
      const llm = (scoped as unknown as { llm: HostLlmLike }).llm;
      // One decision feeds the worker and every automation pass: the direct
      // endpoint when the profile configured one and the credential service is
      // mounted, otherwise the host provider/model adapter unchanged. The
      // per-call key resolution means a rotated key is used without a restart.
      const selection = selectAnalysisAnalyser({
        analysis: resolved.analysis,
        llm,
        ...(credentials === undefined ? {} : { credentials }),
      });
      analyserFallback = selection.fallbackReason;
      const analyser = selection.analyser;
      const worker = new AnalysisWorker({
        journalPath: runtime.config.journalPath,
        framesDirectory: join(dirname(runtime.config.journalPath), 'frames'),
        config: resolved,
        analyser,
      });
      analysisWorker = worker;
      analysisRunner = () =>
        worker.runOnce().then((result) => ({
          ok: result.failed === 0 && result.outcome !== 'blocked',
          text: describeAnalysisRun(result),
        }));
      scoped.effect(() => {
        worker.start();
        return () => worker.stop();
      }, 'dayflow analysis: worker');

      if (resolved.automation.enabled) {
        // The close work itself lives above this module: a day close writes the
        // standup brief and then the day's insight pass, a week close runs the
        // scheduled memory lint and then writes the weekly rollup carrying its
        // digest. The scheduler owns the clock and the ledger, and maps each
        // pass's result onto the one outcome it records.
        const closeDay = async (day: string): Promise<AutomationCloseOutcome> => {
          try {
            const brief = await writeDailyBrief({
              journalPath: runtime.config.journalPath,
              config: resolved,
              analyser,
              day,
            });
            const insights = await runDayInsights({
              journalPath: runtime.config.journalPath,
              config: resolved,
              analyser,
              day,
            });
            return describeDayClose(brief, insights);
          } catch (error) {
            return { status: 'failed', error: error instanceof Error ? error.message : String(error) };
          }
        };
        const closeWeek = async (monday: string): Promise<AutomationCloseOutcome> => {
          try {
            // The lint pass is proposals-only and records its own run; it runs
            // first so the brief can carry this week's memory-health digest.
            const lint = await runWeeklyLint({
              journalPath: runtime.config.journalPath,
              config: resolved,
              weekMonday: monday,
            });
            const weekly = await writeWeeklyBrief({
              journalPath: runtime.config.journalPath,
              config: resolved,
              analyser,
              monday,
              memoryHealth: {
                findings: lint.findings,
                proposals: lint.proposals,
                summary: lint.summary,
              },
            });
            return describeWeekClose(weekly, lint);
          } catch (error) {
            return { status: 'failed', error: error instanceof Error ? error.message : String(error) };
          }
        };
        const scheduler = new AutomationScheduler({
          journalPath: runtime.config.journalPath,
          config: resolved,
          runDayClose: closeDay,
          runWeekClose: closeWeek,
        });
        automationScheduler = scheduler;
        closeRunner = async () => {
          const due = await scheduler.runDue();
          const status = scheduler.status();
          const parts: string[] = [];
          let ok = true;
          if (due.day !== undefined) {
            const last = status.lastDayClose;
            const word = last !== undefined && last.day === due.day ? last.status : 'complete';
            if (word === 'failed') ok = false;
            parts.push(`Day close ${due.day}: ${word}`);
          }
          if (due.week !== undefined) {
            const last = status.lastWeekClose;
            const word = last !== undefined && last.monday === due.week ? last.status : 'complete';
            if (word === 'failed') ok = false;
            parts.push(`Week close ${due.week}: ${word}`);
          }
          return parts.length === 0
            ? { ok: true, text: 'No automation close is due.' }
            : { ok, text: parts.join(' · ') };
        };
        scoped.effect(() => {
          scheduler.start();
          return () => scheduler.stop();
        }, 'dayflow automation: scheduler');
      }
    });
  }
}
