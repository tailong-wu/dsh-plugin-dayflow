/**
 * The panel's Settings view, host half: the resolved configuration snapshot the
 * view renders, the partial patch it may send back, and the one profile write
 * that saves it.
 *
 * Reading a settings snapshot is a pure projection of the already-validated
 * runtime configuration: it never opens a database, touches the profile file,
 * or calls a model. Writing is the opposite extreme: only the composition owns
 * configuration, so the route hands a validated patch to an injected bridge and
 * that bridge merges it into the current raw profile config through the host's
 * config editor. The panel never edits YAML itself.
 * @module dsh-plugin-dayflow/settings
 */

import {
  MAX_ANALYSIS_MODEL_ID_LENGTH,
  MAX_ANALYSIS_MODEL_LABEL_LENGTH,
  MAX_ANALYSIS_MODELS,
} from './analyse/models.js';
import { DayflowError } from './errors.js';
import type {
  PanelAnalysisSettingsPatch,
  PanelAutomationSettingsPatch,
  PanelCaptureSettingsPatch,
  PanelEntrySettingsPatch,
  PanelSettingsModel,
  PanelSettingsModelChoice,
  PanelSettingsPatch,
} from './panel-contract.js';
import type { ToolRuntime } from './tools/shared.js';

/**
 * The failure text when this profile cannot persist a settings save: the route
 * without a composition bridge and the bridge without a config editor or loader
 * entry both report it, and the user edits the profile patch by hand instead.
 */
export const SETTINGS_UNAVAILABLE_TEXT =
  'This profile cannot save plugin configuration; edit the dayflow row in the profile patch.';

/**
 * The settings bridge the composition injects into the panel routes.
 *
 * `read` projects the currently resolved configuration, `editable` answers
 * whether this profile owns the config editor and its loader entry (so a save
 * can land), and `write` persists one partial patch. Only the composition can
 * see those host members, so the route never touches the profile file itself.
 */
export interface PanelSettingsBridge {
  read: () => PanelSettingsModel;
  editable: () => boolean;
  write: (patch: PanelSettingsPatch) => Promise<void>;
}

/**
 * The live context members the settings write uses: the host's profile config
 * editor service and this plugin's loader entry. Both are optional host-provided
 * members, read through this narrow structural shape the same way the
 * capture-enable and analysis-setup callbacks do.
 */
export interface PanelSettingsConfigurableHost {
  get?: (name: string) => unknown;
  fiber?: { entry?: unknown };
}

/** The host's profile config editor, as far as the settings write uses it. */
interface PanelProfileConfigEditor {
  edit(
    entry: unknown,
    change: (current: Record<string, unknown>) => Record<string, unknown>,
  ): Promise<void>;
}

/** The sources the settings view offers, in written order. */
const SETTINGS_SOURCES = ['dayflow', 'owned'] as const;

/** The capture displays the profile accepts. */
const SETTINGS_DISPLAYS = ['main', 'all'] as const;

/** The analysis consents the profile accepts. */
const SETTINGS_CONSENTS = ['none', 'cloud', 'local'] as const;

/** The weekdays the weekly close accepts. */
const SETTINGS_WEEKDAYS = [
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
  'sunday',
] as const;

/** The local close time pattern the profile schema enforces. */
const SETTINGS_DAILY_AT_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

/** Describe a rejected value without echoing a whole object. */
function describeReceived(value: unknown): string {
  if (typeof value === 'string') return JSON.stringify(value);
  if (value === undefined) return 'undefined';
  if (value === null) return 'null';
  if (Array.isArray(value)) return 'an array';
  if (typeof value === 'object') return 'an object';
  return String(value);
}

/** Reject an untrusted body with the route's `invalid_input` code. */
function invalidSettings(message: string): never {
  throw new DayflowError(message, 'invalid_input');
}

/** Read one untrusted value as a plain object. */
function settingsRecord(value: unknown, field: string): Record<string, unknown> {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    invalidSettings(`A settings patch needs "${field}" to be an object (received ${describeReceived(value)}).`);
  }
  return value as Record<string, unknown>;
}

/** Read one untrusted value as a boolean. */
function settingsBoolean(value: unknown, field: string): boolean {
  if (typeof value !== 'boolean') {
    invalidSettings(`Setting "${field}" must be a boolean (received ${describeReceived(value)}).`);
  }
  return value;
}

/** Read one untrusted value as one of a fixed set of strings. */
function settingsChoice<T extends string>(value: unknown, field: string, allowed: readonly T[]): T {
  if (typeof value !== 'string' || !(allowed as readonly string[]).includes(value)) {
    invalidSettings(
      `Setting "${field}" must be one of ${allowed.join(', ')} (received ${describeReceived(value)}).`,
    );
  }
  return value as T;
}

/** Read one untrusted value as a bounded whole number. */
function settingsWholeNumber(value: unknown, field: string, min: number, max: number): number {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < min || value > max) {
    invalidSettings(
      `Setting "${field}" must be a whole number from ${String(min)} to ${String(max)} (received ${describeReceived(value)}).`,
    );
  }
  return value;
}

/** Read one untrusted value as a trimmed, possibly blank string. */
function settingsText(value: unknown, field: string): string {
  if (typeof value !== 'string') {
    invalidSettings(`Setting "${field}" must be a string (received ${describeReceived(value)}).`);
  }
  return value.trim();
}

/** Read one untrusted value as a non-empty, trimmed, optionally bounded string. */
function requiredSettingsText(value: unknown, field: string, maxLength?: number): string {
  if (typeof value !== 'string') {
    invalidSettings(`Setting "${field}" must be a non-empty string (received ${describeReceived(value)}).`);
  }
  const text = value.trim();
  if (text === '') {
    invalidSettings(`Setting "${field}" must be a non-empty string.`);
  }
  if (maxLength !== undefined && text.length > maxLength) {
    invalidSettings(
      `Setting "${field}" must be at most ${String(maxLength)} characters (received ${String(text.length)}).`,
    );
  }
  return text;
}

/** Read one untrusted string list, trimming entries and dropping blanks and repeats. */
function settingsStringList(value: unknown, field: string): string[] {
  if (!Array.isArray(value)) {
    invalidSettings(`Setting "${field}" must be a list of strings (received ${describeReceived(value)}).`);
  }
  const resolved: string[] = [];
  for (const entry of value) {
    if (typeof entry !== 'string') {
      invalidSettings(`Setting "${field}" must carry only strings (received ${describeReceived(entry)}).`);
    }
    const trimmed = entry.trim();
    if (trimmed === '' || resolved.includes(trimmed)) continue;
    resolved.push(trimmed);
  }
  return resolved;
}

/** Reject a key that is not part of the settings patch surface. */
function unknownSettingsKey(path: string): never {
  invalidSettings(`Unknown settings key ${JSON.stringify(path)}.`);
}

/** Read the settings view's named model list. */
function settingsModels(value: unknown): PanelSettingsModelChoice[] {
  if (!Array.isArray(value)) {
    invalidSettings(
      `Setting "analysis.models" must be a list of { id, provider, model, label? } entries (received ${describeReceived(value)}).`,
    );
  }
  if (value.length > MAX_ANALYSIS_MODELS) {
    invalidSettings(
      `Setting "analysis.models" may hold at most ${String(MAX_ANALYSIS_MODELS)} entries (received ${String(value.length)}).`,
    );
  }
  const models: PanelSettingsModelChoice[] = [];
  const seenIds = new Set<string>();
  for (const [index, entry] of value.entries()) {
    const path = `analysis.models[${String(index)}]`;
    const record = settingsRecord(entry, path);
    for (const key of Object.keys(record)) {
      if (key !== 'id' && key !== 'provider' && key !== 'model' && key !== 'label') {
        unknownSettingsKey(`${path}.${key}`);
      }
    }
    const id = requiredSettingsText(record.id, `${path}.id`, MAX_ANALYSIS_MODEL_ID_LENGTH);
    const seenKey = id.toLowerCase();
    if (seenIds.has(seenKey)) {
      invalidSettings(
        `Setting "${path}.id" duplicates ${JSON.stringify(id)} (ids are unique and matched case-insensitively).`,
      );
    }
    seenIds.add(seenKey);
    const provider = requiredSettingsText(record.provider, `${path}.provider`);
    const model = requiredSettingsText(record.model, `${path}.model`);
    const label = settingsModelLabel(record.label, `${path}.label`);
    models.push({ id, provider, model, ...(label === undefined ? {} : { label }) });
  }
  return models;
}

/** Read one named model's optional human label. */
function settingsModelLabel(value: unknown, field: string): string | undefined {
  if (value === undefined) return undefined;
  if (typeof value !== 'string') {
    invalidSettings(
      `Setting "${field}" must be a string of at most ${String(MAX_ANALYSIS_MODEL_LABEL_LENGTH)} characters when set (received ${describeReceived(value)}).`,
    );
  }
  const label = value.trim();
  if (label === '') return undefined;
  if (label.length > MAX_ANALYSIS_MODEL_LABEL_LENGTH) {
    invalidSettings(
      `Setting "${field}" must be at most ${String(MAX_ANALYSIS_MODEL_LABEL_LENGTH)} characters (received ${String(label.length)}).`,
    );
  }
  return label;
}

/** Read the capture group of an untrusted patch. */
function parseCaptureSettingsPatch(value: unknown): PanelCaptureSettingsPatch {
  const patch = settingsRecord(value, 'capture');
  const parsed: PanelCaptureSettingsPatch = {};
  for (const key of Object.keys(patch)) {
    switch (key) {
      case 'enabled':
        parsed.enabled = settingsBoolean(patch.enabled, 'capture.enabled');
        break;
      case 'intervalSeconds':
        parsed.intervalSeconds = settingsWholeNumber(patch.intervalSeconds, 'capture.intervalSeconds', 5, 600);
        break;
      case 'idleSeconds':
        parsed.idleSeconds = settingsWholeNumber(patch.idleSeconds, 'capture.idleSeconds', 0, 3600);
        break;
      case 'maxFramesPerDay':
        parsed.maxFramesPerDay = settingsWholeNumber(
          patch.maxFramesPerDay,
          'capture.maxFramesPerDay',
          1,
          10_000,
        );
        break;
      case 'keepFramesDays':
        parsed.keepFramesDays = settingsWholeNumber(patch.keepFramesDays, 'capture.keepFramesDays', 0, 30);
        break;
      case 'pauseApps':
        parsed.pauseApps = settingsStringList(patch.pauseApps, 'capture.pauseApps');
        break;
      case 'displays':
        parsed.displays = settingsChoice(patch.displays, 'capture.displays', SETTINGS_DISPLAYS);
        break;
      case 'video_enabled':
        parsed.video_enabled = settingsBoolean(patch.video_enabled, 'capture.video_enabled');
        break;
      case 'video_segment_seconds':
        parsed.video_segment_seconds = settingsWholeNumber(
          patch.video_segment_seconds,
          'capture.video_segment_seconds',
          10,
          600,
        );
        break;
      case 'video_fps':
        parsed.video_fps = settingsWholeNumber(patch.video_fps, 'capture.video_fps', 1, 15);
        break;
      case 'video_keep_days':
        parsed.video_keep_days = settingsWholeNumber(patch.video_keep_days, 'capture.video_keep_days', 0, 90);
        break;
      default:
        unknownSettingsKey(`capture.${key}`);
    }
  }
  return parsed;
}

/** Read the analysis group of an untrusted patch. */
function parseAnalysisSettingsPatch(value: unknown): PanelAnalysisSettingsPatch {
  const patch = settingsRecord(value, 'analysis');
  const parsed: PanelAnalysisSettingsPatch = {};
  for (const key of Object.keys(patch)) {
    switch (key) {
      case 'enabled':
        parsed.enabled = settingsBoolean(patch.enabled, 'analysis.enabled');
        break;
      case 'consent':
        parsed.consent = settingsChoice(patch.consent, 'analysis.consent', SETTINGS_CONSENTS);
        break;
      case 'provider':
        parsed.provider = settingsText(patch.provider, 'analysis.provider');
        break;
      case 'model':
        parsed.model = settingsText(patch.model, 'analysis.model');
        break;
      case 'models':
        parsed.models = settingsModels(patch.models);
        break;
      case 'windowMinutes':
        parsed.windowMinutes = settingsWholeNumber(patch.windowMinutes, 'analysis.windowMinutes', 1, 60);
        break;
      case 'framesPerWindow':
        parsed.framesPerWindow = settingsWholeNumber(patch.framesPerWindow, 'analysis.framesPerWindow', 1, 5);
        break;
      case 'maxCallsPerDay':
        parsed.maxCallsPerDay = settingsWholeNumber(patch.maxCallsPerDay, 'analysis.maxCallsPerDay', 1, 1000);
        break;
      case 'dailyTokenBudget':
        parsed.dailyTokenBudget = settingsWholeNumber(
          patch.dailyTokenBudget,
          'analysis.dailyTokenBudget',
          1000,
          2_000_000,
        );
        break;
      case 'localProviders':
        parsed.localProviders = settingsStringList(patch.localProviders, 'analysis.localProviders');
        break;
      default:
        unknownSettingsKey(`analysis.${key}`);
    }
  }
  return parsed;
}

/** Read the automation group of an untrusted patch. */
function parseAutomationSettingsPatch(value: unknown): PanelAutomationSettingsPatch {
  const patch = settingsRecord(value, 'automation');
  const parsed: PanelAutomationSettingsPatch = {};
  for (const key of Object.keys(patch)) {
    switch (key) {
      case 'enabled':
        parsed.enabled = settingsBoolean(patch.enabled, 'automation.enabled');
        break;
      case 'dailyAt':
        if (typeof patch.dailyAt !== 'string' || !SETTINGS_DAILY_AT_PATTERN.test(patch.dailyAt)) {
          invalidSettings(
            `Setting "automation.dailyAt" must be a local time as HH:MM from 00:00 to 23:59 (received ${describeReceived(patch.dailyAt)}).`,
          );
        }
        parsed.dailyAt = patch.dailyAt;
        break;
      case 'weeklyOn':
        parsed.weeklyOn = settingsChoice(patch.weeklyOn, 'automation.weeklyOn', SETTINGS_WEEKDAYS);
        break;
      case 'catchUpOnStart':
        parsed.catchUpOnStart = settingsBoolean(patch.catchUpOnStart, 'automation.catchUpOnStart');
        break;
      case 'catchUpDays':
        parsed.catchUpDays = settingsWholeNumber(patch.catchUpDays, 'automation.catchUpDays', 1, 30);
        break;
      default:
        unknownSettingsKey(`automation.${key}`);
    }
  }
  return parsed;
}

/** Read the entry-switch group of an untrusted patch. */
function parseEntrySettingsPatch(value: unknown): PanelEntrySettingsPatch {
  const patch = settingsRecord(value, 'panel');
  const parsed: PanelEntrySettingsPatch = {};
  for (const key of Object.keys(patch)) {
    switch (key) {
      case 'panel':
        parsed.panel = settingsBoolean(patch.panel, 'panel.panel');
        break;
      case 'edits':
        parsed.edits = settingsBoolean(patch.edits, 'panel.edits');
        break;
      case 'skills':
        parsed.skills = settingsBoolean(patch.skills, 'panel.skills');
        break;
      case 'icons':
        parsed.icons = settingsBoolean(patch.icons, 'panel.icons');
        break;
      case 'memoryContext':
        parsed.memoryContext = settingsBoolean(patch.memoryContext, 'panel.memoryContext');
        break;
      default:
        unknownSettingsKey(`panel.${key}`);
    }
  }
  return parsed;
}

/**
 * Project the resolved runtime configuration into the settings view's model.
 *
 * The projection is read-only and side-effect free: it copies the already
 * validated values (lists included, so a caller cannot mutate the runtime
 * through the payload) and adds nothing the profile did not resolve.
 * @param runtime - the plugin runtime.
 * @returns the snapshot the Settings view renders.
 */
export function buildPanelSettings(runtime: ToolRuntime): PanelSettingsModel {
  const config = runtime.config;
  const analysis = config.analysis;
  return {
    source: config.source,
    capture: {
      enabled: config.capture.enabled,
      intervalSeconds: config.capture.intervalSeconds,
      idleSeconds: config.capture.idleSeconds,
      maxFramesPerDay: config.capture.maxFramesPerDay,
      keepFramesDays: config.capture.keepFramesDays,
      pauseApps: [...config.capture.pauseApps],
      displays: config.capture.displays,
      video_enabled: config.capture.videoEnabled ?? true,
      video_segment_seconds: config.capture.videoSegmentSeconds ?? DEFAULT_VIDEO_SEGMENT_SECONDS,
      video_fps: config.capture.videoFps ?? DEFAULT_VIDEO_FPS,
      video_keep_days: config.capture.videoKeepDays ?? DEFAULT_VIDEO_KEEP_DAYS,
    },
    analysis: {
      enabled: analysis.enabled,
      consent: analysis.consent,
      provider: analysis.provider,
      model: analysis.model,
      models: (analysis.models ?? []).map((entry) => ({
        id: entry.id,
        provider: entry.provider,
        model: entry.model,
        ...(entry.label === undefined ? {} : { label: entry.label }),
      })),
      windowMinutes: analysis.windowMinutes,
      framesPerWindow: analysis.framesPerWindow,
      maxCallsPerDay: analysis.maxCallsPerDay,
      dailyTokenBudget: analysis.dailyTokenBudget,
      localProviders: [...analysis.localProviders],
      // The direct endpoint summary (0.15) rides along only when the profile
      // has a complete one: a legacy profile's snapshot must stay byte-identical
      // to the pre-0.15 shape, and the API key never appears here — only the
      // endpoint's base URL, model, and optional label.
      ...(analysis.endpoint === undefined
        ? {}
        : {
            endpoint: {
              baseUrl: analysis.endpoint.baseUrl,
              model: analysis.endpoint.model,
              ...(analysis.endpoint.label === undefined ? {} : { label: analysis.endpoint.label }),
            },
          }),
    },
    automation: {
      enabled: config.automation.enabled,
      dailyAt: config.automation.dailyAt,
      weeklyOn: config.automation.weeklyOn,
      catchUpOnStart: config.automation.catchUpOnStart,
      catchUpDays: config.automation.catchUpDays,
    },
    panel: {
      panel: config.panel,
      edits: config.edits,
      skills: config.skills,
      icons: config.icons,
      memoryContext: config.memoryContext,
    },
  };
}

/**
 * Validate one untrusted settings patch.
 *
 * Only the settings view's own keys are accepted; an unknown top-level or
 * nested key, a wrong type, an out-of-range number, or an unknown enum value is
 * the caller's mistake and maps onto `invalid_input` (a 400) before any profile
 * write is attempted. Values are normalized the way the profile resolver would
 * normalize them (trimmed strings, cleaned string lists, unique model ids), so
 * the merged raw config stays tidy.
 * @param value - the untrusted `patch` field of the request body.
 * @returns the validated, normalized patch.
 */
export function parsePanelSettingsPatch(value: unknown): PanelSettingsPatch {
  const patch = settingsRecord(value, 'patch');
  const parsed: PanelSettingsPatch = {};
  for (const key of Object.keys(patch)) {
    switch (key) {
      case 'source':
        parsed.source = settingsChoice(patch.source, 'source', SETTINGS_SOURCES);
        break;
      case 'capture':
        parsed.capture = parseCaptureSettingsPatch(patch.capture);
        break;
      case 'analysis':
        parsed.analysis = parseAnalysisSettingsPatch(patch.analysis);
        break;
      case 'automation':
        parsed.automation = parseAutomationSettingsPatch(patch.automation);
        break;
      case 'panel':
        parsed.panel = parseEntrySettingsPatch(patch.panel);
        break;
      default:
        unknownSettingsKey(key);
    }
  }
  return parsed;
}

/** The profile defaults the settings model falls back to for the video keys. */
const DEFAULT_VIDEO_SEGMENT_SECONDS = 60;
const DEFAULT_VIDEO_FPS = 2;
const DEFAULT_VIDEO_KEEP_DAYS = 7;

/** The settings-model wire name of a capture key, when it differs from the raw one. */
const CAPTURE_RAW_KEYS: Readonly<Record<string, string>> = {
  video_enabled: 'videoEnabled',
  video_segment_seconds: 'videoSegmentSeconds',
  video_fps: 'videoFps',
  video_keep_days: 'videoKeepDays',
};

/**
 * Translate the capture patch's wire names into the profile's raw keys.
 *
 * The shipped capture fields are already named identically in both places; the
 * four video fields join the view with the panel's snake_case wire names while
 * the profile keeps its documented camelCase keys, so the merge maps only those
 * four. A key with no mapping is written through unchanged.
 * @param block - the validated capture patch.
 * @returns the block to merge into the profile's raw `capture` row.
 */
function captureRawKeys(block: object): Record<string, unknown> {
  const mapped: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(block)) {
    if (value === undefined) continue;
    mapped[CAPTURE_RAW_KEYS[key] ?? key] = value;
  }
  return mapped;
}

/** Read one raw config block as an object, treating anything else as empty. */
function rawSettingsBlock(current: Readonly<Record<string, unknown>>, key: string): Record<string, unknown> {
  const block = current[key];
  if (block === null || typeof block !== 'object' || Array.isArray(block)) return {};
  return block as Record<string, unknown>;
}

/**
 * Deep-merge one validated patch into the current raw profile config.
 *
 * The merge is what keeps a settings save from wiping the profile: every key the
 * patch does not name survives, including keys older or newer than this plugin
 * knows about, and only the named fields change. The three configuration blocks
 * merge one level deep, the named-model and string lists replace as a whole, and
 * the `panel` group of the patch writes top-level switches because the model
 * groups those five row keys there.
 *
 * Writing `source` also rewrites the `dayflow` compatibility alias, because the
 * profile resolver rejects a row whose two selectors disagree; without this the
 * next restart would refuse the configuration this write just saved.
 * @param current - the profile row's current raw config.
 * @param patch - the validated patch.
 * @returns the complete raw config to persist.
 */
export function mergePanelSettingsPatch(
  current: Readonly<Record<string, unknown>>,
  patch: PanelSettingsPatch,
): Record<string, unknown> {
  const merged: Record<string, unknown> = { ...current };
  if (patch.source !== undefined) {
    merged.source = patch.source;
    merged.dayflow = patch.source === 'dayflow';
  }
  for (const section of ['capture', 'analysis', 'automation'] as const) {
    const block = patch[section];
    if (block === undefined) continue;
    merged[section] = {
      ...rawSettingsBlock(current, section),
      ...(section === 'capture' ? captureRawKeys(block) : block),
    };
  }
  if (patch.panel !== undefined) {
    // The settings model groups the five entry switches under `panel`, but in
    // the profile row they are five top-level keys beside `capture` and friends.
    for (const [key, value] of Object.entries(patch.panel)) {
      if (value !== undefined) merged[key] = value;
    }
  }
  return merged;
}

/** Find the host's profile config editor, if the composition mounted one. */
function settingsConfigEditor(host: PanelSettingsConfigurableHost): PanelProfileConfigEditor | undefined {
  const service = host.get?.('configEditor');
  if (service === null || typeof service !== 'object') return undefined;
  const candidate = service as { edit?: unknown };
  if (typeof candidate.edit !== 'function') return undefined;
  return service as PanelProfileConfigEditor;
}

/**
 * Whether this profile can save one settings patch.
 *
 * A save needs both the host's profile config editor service and this plugin's
 * loader entry; without either the view renders read-only instead of offering a
 * button that would always fail.
 * @param host - the composition context.
 * @returns whether the write bridge can land.
 */
export function settingsWritable(host: PanelSettingsConfigurableHost): boolean {
  return settingsConfigEditor(host) !== undefined && host.fiber?.entry !== undefined;
}

/**
 * Persist one validated settings patch into the current profile row.
 *
 * Only the composition may change configuration, so this runs one
 * `configEditor.edit` call: the editor hands back the row's current raw config,
 * this merges the patch into it (preserving every unnamed key), and the loader
 * reconciles and restarts the plugin. A context without the editor or the loader
 * entry answers a `bridge_error` instead of pretending the profile changed.
 * @param host - the composition context.
 * @param patch - the validated patch.
 */
export async function writePanelSettings(
  host: PanelSettingsConfigurableHost,
  patch: PanelSettingsPatch,
): Promise<void> {
  const editor = settingsConfigEditor(host);
  const entry = host.fiber?.entry;
  if (editor === undefined || entry === undefined) {
    throw new DayflowError(SETTINGS_UNAVAILABLE_TEXT, 'bridge_error');
  }
  await editor.edit(entry, (current) => mergePanelSettingsPatch(current, patch));
}
