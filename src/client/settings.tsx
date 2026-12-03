/**
 * The settings view: the plugin's own switches in one form inside the existing
 * Dayflow panel.
 *
 * The host projects its resolved configuration into one model and owns the
 * profile write, so the view never touches a file: it reads the model, seeds a
 * form from it, validates the edited values against the same ranges the profile
 * schema enforces, and sends only the fields the user actually changed as one
 * patch. A saved patch restarts the plugin, which the success line says plainly.
 *
 * The form is grouped by the configuration blocks the profile already has —
 * source, capture, analysis, automation, and the panel switches — and nothing
 * here is a secret: the profile's credentials live in the host's own model
 * providers, not in this plugin's configuration, so no field can leak one.
 *
 * The view adds no tab and no header entry. It is the panel's fourth view,
 * reached from the same switch the calendar, week, and insights use, and it
 * reads its settings once when first opened instead of on every panel mount.
 *
 * The pure helpers at the top are exported so the suite can check the form
 * seeding, the range and enum validation, the model-row editing, and the
 * patch construction without a browser or a DOM.
 * @module dsh-plugin-dayflow/client/settings
 */

import { useEffect, useRef, useState } from 'react';
import type { FormEvent, ReactNode } from 'react';

import { fetchAnalysisEndpoint, saveAnalysisEndpoint as postAnalysisEndpoint } from './data.js';
import type {
  AnalysisEndpointCredential,
  AnalysisEndpointInfo,
  AnalysisEndpointSaveBody,
  AnalysisEndpointSaveResponse,
  AnalysisEndpointView,
  SettingsModel,
  SettingsPatch,
  SettingsResponse,
  SettingsSaveResponse,
} from './data.js';
import type { Translate } from './format.js';

/** The two read backends a profile can select. */
export type SettingsSourceValue = 'dayflow' | 'owned';

/** Which displays native capture records. */
export type SettingsDisplaysValue = 'main' | 'all';

/** Where analysis may send frames. */
export type SettingsConsentValue = 'none' | 'cloud' | 'local';

/** A weekday the weekly close runs on. */
export type SettingsWeekdayValue =
  | 'monday'
  | 'tuesday'
  | 'wednesday'
  | 'thursday'
  | 'friday'
  | 'saturday'
  | 'sunday';

/** The accepted values behind the form's selects, in display order. */
export const SETTINGS_SOURCES: readonly SettingsSourceValue[] = ['dayflow', 'owned'];
export const SETTINGS_DISPLAYS: readonly SettingsDisplaysValue[] = ['main', 'all'];
export const SETTINGS_CONSENTS: readonly SettingsConsentValue[] = ['none', 'cloud', 'local'];
export const SETTINGS_WEEKDAYS: readonly SettingsWeekdayValue[] = [
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
  'sunday',
];

/**
 * One named analysis model as the form holds it.
 *
 * Every field is a string because the row is edited through plain inputs; the
 * id, provider, and model are required, the label is optional, and a row whose
 * four fields are all blank is dropped instead of reported as invalid.
 */
export interface SettingsModelRow {
  id: string;
  provider: string;
  model: string;
  label: string;
}

/** The capture block's form values; numbers stay strings while being edited. */
export interface SettingsCaptureValues {
  enabled: boolean;
  intervalSeconds: string;
  idleSeconds: string;
  maxFramesPerDay: string;
  keepFramesDays: string;
  pauseApps: string;
  displays: SettingsDisplaysValue;
  /**
   * The native video recorder, seeded from the model's snake_case fields.
   *
   * The four video fields are optional on the wire so a host that predates the
   * recorder still type-checks; {@link settingsFormValues} fills the profile
   * defaults when they are absent, so the form always shows resolved values.
   */
  videoEnabled: boolean;
  videoSegmentSeconds: string;
  videoFps: string;
  videoKeepDays: string;
}

/** The analysis block's form values. */
export interface SettingsAnalysisValues {
  enabled: boolean;
  consent: SettingsConsentValue;
  provider: string;
  model: string;
  models: SettingsModelRow[];
  windowMinutes: string;
  framesPerWindow: string;
  maxCallsPerDay: string;
  dailyTokenBudget: string;
  localProviders: string;
}

/** The automation block's form values. */
export interface SettingsAutomationValues {
  enabled: boolean;
  dailyAt: string;
  weeklyOn: SettingsWeekdayValue;
  catchUpOnStart: boolean;
  catchUpDays: string;
}

/** The top-level panel switches. */
export interface SettingsPanelValues {
  panel: boolean;
  edits: boolean;
  skills: boolean;
  icons: boolean;
  memoryContext: boolean;
}

/** Everything the form edits, as the inputs hold it. */
export interface SettingsFormValues {
  source: SettingsSourceValue;
  capture: SettingsCaptureValues;
  analysis: SettingsAnalysisValues;
  automation: SettingsAutomationValues;
  panel: SettingsPanelValues;
}

/**
 * The whole-number fields with the range the profile schema enforces.
 *
 * The ranges mirror `src/config.ts`; the host re-checks them, but validating
 * here keeps a bad value from costing a round trip and names the field.
 */
export const SETTINGS_NUMBER_RANGES = {
  'capture.intervalSeconds': { min: 5, max: 600 },
  'capture.idleSeconds': { min: 0, max: 3600 },
  'capture.maxFramesPerDay': { min: 1, max: 10_000 },
  'capture.keepFramesDays': { min: 0, max: 30 },
  'capture.videoSegmentSeconds': { min: 10, max: 600 },
  'capture.videoFps': { min: 1, max: 15 },
  'capture.videoKeepDays': { min: 0, max: 90 },
  'analysis.windowMinutes': { min: 1, max: 60 },
  'analysis.framesPerWindow': { min: 1, max: 5 },
  'analysis.maxCallsPerDay': { min: 1, max: 1000 },
  'analysis.dailyTokenBudget': { min: 1000, max: 2_000_000 },
  'automation.catchUpDays': { min: 1, max: 30 },
} as const;

/** One whole-number field of the form. */
export type SettingsNumberField = keyof typeof SETTINGS_NUMBER_RANGES;

/** The locale key naming each whole-number field, for the range error. */
const SETTINGS_NUMBER_LABEL_KEYS: Record<SettingsNumberField, string> = {
  'capture.intervalSeconds': 'settingsIntervalSeconds',
  'capture.idleSeconds': 'settingsIdleSeconds',
  'capture.maxFramesPerDay': 'settingsMaxFramesPerDay',
  'capture.keepFramesDays': 'settingsKeepFramesDays',
  'capture.videoSegmentSeconds': 'settingsVideoSegmentSeconds',
  'capture.videoFps': 'settingsVideoFps',
  'capture.videoKeepDays': 'settingsVideoKeepDays',
  'analysis.windowMinutes': 'settingsWindowMinutes',
  'analysis.framesPerWindow': 'settingsFramesPerWindow',
  'analysis.maxCallsPerDay': 'settingsMaxCallsPerDay',
  'analysis.dailyTokenBudget': 'settingsDailyTokenBudget',
  'automation.catchUpDays': 'settingsCatchUpDays',
};

/** The capture fields, in form order. */
const CAPTURE_NUMBER_FIELDS: readonly SettingsNumberField[] = [
  'capture.intervalSeconds',
  'capture.idleSeconds',
  'capture.maxFramesPerDay',
  'capture.keepFramesDays',
  'capture.videoSegmentSeconds',
  'capture.videoFps',
  'capture.videoKeepDays',
];

/** The analysis fields, in form order. */
const ANALYSIS_NUMBER_FIELDS: readonly SettingsNumberField[] = [
  'analysis.windowMinutes',
  'analysis.framesPerWindow',
  'analysis.maxCallsPerDay',
  'analysis.dailyTokenBudget',
];

/** A local `HH:MM` close time, the same shape the profile schema accepts. */
const DAILY_AT_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

/** The most named models one profile may carry, matching the loader's bound. */
const SETTINGS_MAX_MODELS = 8;

/**
 * The profile defaults behind the four video fields.
 *
 * The host's settings model always answers all four; these are the values
 * `src/config.ts` resolves when a profile names none, repeated here so the form
 * can seed a payload written before the video line instead of showing blanks.
 */
export const SETTINGS_VIDEO_DEFAULTS = {
  videoEnabled: true,
  videoSegmentSeconds: 60,
  videoFps: 2,
  videoKeepDays: 7,
} as const;

/** Why the form refused to build a patch; the view renders the copy for it. */
export type SettingsFormError =
  | { kind: 'number'; field: SettingsNumberField; min: number; max: number }
  | { kind: 'time'; field: 'automation.dailyAt' }
  | { kind: 'modelRequired'; index: number }
  | { kind: 'modelDuplicate'; index: number; id: string };

/** The outcome of {@link buildSettingsPatch}: a write, or the field that is wrong. */
export type SettingsBuildResult =
  | { readonly ok: true; readonly patch: SettingsPatch }
  | { readonly ok: false; readonly error: SettingsFormError };

/** One cleaned model row ready for the patch; the label disappears when blank. */
export interface SettingsModelWriteRow {
  id: string;
  provider: string;
  model: string;
  label?: string;
}

/** The outcome of {@link cleanSettingsModelRows}. */
export type SettingsModelCleanResult =
  | { readonly ok: true; readonly models: SettingsModelWriteRow[] }
  | { readonly ok: false; readonly error: SettingsFormError };

/** How much of a host failure the view shows before it cuts it short. */
export const SETTINGS_ERROR_MAX_LENGTH = 200;

/**
 * Fit a host failure into the view's one error line: trim the edges and cut a
 * long message with an ellipsis, so a verbose failure cannot grow the panel or
 * push the Save button out of view. The goal card uses the same treatment.
 * @param message - the host's error message.
 * @param limit - the maximum characters to keep.
 * @returns the message, shortened when it is longer than `limit`.
 */
export function truncateSettingsError(message: string, limit = SETTINGS_ERROR_MAX_LENGTH): string {
  const trimmed = message.trim();
  const max = Math.max(0, Math.floor(limit));
  if (trimmed.length <= max) return trimmed;
  return `${trimmed.slice(0, max)}…`;
}

/**
 * Split one comma- or newline-separated field into its values.
 *
 * Trims, drops blanks, and de-duplicates while keeping the written order, which
 * is exactly how the host normalises `pauseApps` and `localProviders`.
 * @param text - the raw field text.
 * @returns the clean value list.
 */
export function parseSettingsList(text: string): string[] {
  const values: string[] = [];
  for (const part of text.split(/[\n,]/)) {
    const trimmed = part.trim();
    if (trimmed === '' || values.includes(trimmed)) continue;
    values.push(trimmed);
  }
  return values;
}

/**
 * Render one value list back into its editable field text.
 * @param values - the stored value list.
 * @returns the comma-separated field text.
 */
export function formatSettingsList(values: readonly string[]): string {
  return values.join(', ');
}

/** A non-negative whole number, or `undefined` when the text is not one. */
function settingsInteger(raw: string): number | undefined {
  const trimmed = raw.trim();
  if (!/^\d+$/.test(trimmed)) return undefined;
  const value = Number(trimmed);
  return Number.isSafeInteger(value) ? value : undefined;
}

/** One number field's raw form text. */
function settingsNumberRaw(values: SettingsFormValues, field: SettingsNumberField): string {
  switch (field) {
    case 'capture.intervalSeconds':
      return values.capture.intervalSeconds;
    case 'capture.idleSeconds':
      return values.capture.idleSeconds;
    case 'capture.maxFramesPerDay':
      return values.capture.maxFramesPerDay;
    case 'capture.keepFramesDays':
      return values.capture.keepFramesDays;
    case 'capture.videoSegmentSeconds':
      return values.capture.videoSegmentSeconds;
    case 'capture.videoFps':
      return values.capture.videoFps;
    case 'capture.videoKeepDays':
      return values.capture.videoKeepDays;
    case 'analysis.windowMinutes':
      return values.analysis.windowMinutes;
    case 'analysis.framesPerWindow':
      return values.analysis.framesPerWindow;
    case 'analysis.maxCallsPerDay':
      return values.analysis.maxCallsPerDay;
    case 'analysis.dailyTokenBudget':
      return values.analysis.dailyTokenBudget;
    case 'automation.catchUpDays':
      return values.automation.catchUpDays;
  }
}

/** Read one number field, or the range error the form shows. */
function readSettingsNumber(
  values: SettingsFormValues,
  field: SettingsNumberField,
): { ok: true; value: number } | { ok: false; error: SettingsFormError } {
  const range = SETTINGS_NUMBER_RANGES[field];
  const parsed = settingsInteger(settingsNumberRaw(values, field));
  if (parsed === undefined || parsed < range.min || parsed > range.max) {
    return { ok: false, error: { kind: 'number', field, min: range.min, max: range.max } };
  }
  return { ok: true, value: parsed };
}

/** The locale key naming one whole-number field. */
export function settingsFieldLabelKey(field: SettingsNumberField): string {
  return SETTINGS_NUMBER_LABEL_KEYS[field];
}

/**
 * The copy for one form error, in the panel's language.
 * @param error - the refusal from {@link buildSettingsPatch}.
 * @param t - the bound translator.
 * @returns the message to show beside the form actions.
 */
export function settingsErrorMessage(error: SettingsFormError, t: Translate): string {
  switch (error.kind) {
    case 'number':
      return t('settingsInvalidNumber', {
        field: t(settingsFieldLabelKey(error.field)),
        min: error.min,
        max: error.max,
      });
    case 'time':
      return t('settingsInvalidTime', { field: t('settingsDailyAt') });
    case 'modelRequired':
      return t('settingsModelRequired', { index: error.index + 1 });
    case 'modelDuplicate':
      return t('settingsModelDuplicate', { index: error.index + 1, id: error.id });
  }
}

/**
 * Seed the form from the host's resolved model.
 *
 * The model carries resolved values, so the form opens on exactly what the
 * plugin is running with; nothing is changed until the user saves.
 * @param model - the host's resolved settings model.
 * @returns the form's initial values.
 */
export function settingsFormValues(model: SettingsModel): SettingsFormValues {
  const models = (model.analysis.models ?? []).map(
    (entry): SettingsModelRow => ({
      id: entry.id,
      provider: entry.provider,
      model: entry.model,
      label: entry.label ?? '',
    }),
  );
  return {
    source: model.source,
    capture: {
      enabled: model.capture.enabled,
      intervalSeconds: String(model.capture.intervalSeconds),
      idleSeconds: String(model.capture.idleSeconds),
      maxFramesPerDay: String(model.capture.maxFramesPerDay),
      keepFramesDays: String(model.capture.keepFramesDays),
      pauseApps: formatSettingsList(model.capture.pauseApps),
      displays: model.capture.displays,
      videoEnabled: model.capture.video_enabled ?? SETTINGS_VIDEO_DEFAULTS.videoEnabled,
      videoSegmentSeconds: String(
        model.capture.video_segment_seconds ?? SETTINGS_VIDEO_DEFAULTS.videoSegmentSeconds,
      ),
      videoFps: String(model.capture.video_fps ?? SETTINGS_VIDEO_DEFAULTS.videoFps),
      videoKeepDays: String(model.capture.video_keep_days ?? SETTINGS_VIDEO_DEFAULTS.videoKeepDays),
    },
    analysis: {
      enabled: model.analysis.enabled,
      consent: model.analysis.consent,
      provider: model.analysis.provider,
      model: model.analysis.model,
      models,
      windowMinutes: String(model.analysis.windowMinutes),
      framesPerWindow: String(model.analysis.framesPerWindow),
      maxCallsPerDay: String(model.analysis.maxCallsPerDay),
      dailyTokenBudget: String(model.analysis.dailyTokenBudget),
      localProviders: formatSettingsList(model.analysis.localProviders),
    },
    automation: {
      enabled: model.automation.enabled,
      dailyAt: model.automation.dailyAt,
      weeklyOn: model.automation.weeklyOn,
      catchUpOnStart: model.automation.catchUpOnStart,
      catchUpDays: String(model.automation.catchUpDays),
    },
    panel: {
      panel: model.panel.panel,
      edits: model.panel.edits,
      skills: model.panel.skills,
      icons: model.panel.icons,
      memoryContext: model.panel.memoryContext,
    },
  };
}

/**
 * Validate the edited model rows and normalise them for the write.
 *
 * A row whose four fields are all blank is dropped (an add row the user opened
 * and left empty), every other row needs an id, provider, and model, and the
 * ids must be unique case-insensitively — the same rules the profile loader
 * applies to a named list.
 * @param rows - the form's model rows.
 * @returns the cleaned write rows, or the row that is wrong.
 */
export function cleanSettingsModelRows(rows: readonly SettingsModelRow[]): SettingsModelCleanResult {
  const models: SettingsModelWriteRow[] = [];
  const seen = new Set<string>();
  for (let index = 0; index < rows.length; index += 1) {
    const row = rows[index];
    if (row === undefined) continue;
    const id = row.id.trim();
    const provider = row.provider.trim();
    const model = row.model.trim();
    const label = row.label.trim();
    if (id === '' && provider === '' && model === '' && label === '') continue;
    if (id === '' || provider === '' || model === '') {
      return { ok: false, error: { kind: 'modelRequired', index } };
    }
    const key = id.toLowerCase();
    if (seen.has(key)) return { ok: false, error: { kind: 'modelDuplicate', index, id } };
    seen.add(key);
    models.push(label === '' ? { id, provider, model } : { id, provider, model, label });
  }
  return { ok: true, models };
}

/** Whether two string lists hold the same values in the same order. */
function sameSettingsList(left: readonly string[], right: readonly string[]): boolean {
  return left.length === right.length && left.every((value, index) => value === right[index]);
}

/** Whether two cleaned model lists are the same write. */
function sameSettingsModels(left: readonly SettingsModelWriteRow[], right: readonly SettingsModelWriteRow[]): boolean {
  if (left.length !== right.length) return false;
  return left.every((row, index) => {
    const other = right[index];
    return (
      other !== undefined &&
      row.id === other.id &&
      row.provider === other.provider &&
      row.model === other.model &&
      (row.label ?? '') === (other.label ?? '')
    );
  });
}

/** The cleaned form rows of an initial snapshot; validated values never fail. */
function initialModelRows(rows: readonly SettingsModelRow[]): SettingsModelWriteRow[] {
  const clean = cleanSettingsModelRows(rows);
  return clean.ok ? clean.models : [];
}

/** Whether one whole-number field differs from the initial snapshot. */
function numberChanged(values: SettingsFormValues, initial: SettingsFormValues, field: SettingsNumberField): boolean {
  return settingsInteger(settingsNumberRaw(values, field)) !== settingsInteger(settingsNumberRaw(initial, field));
}

/**
 * Turn the edited form into the partial settings write the host accepts.
 *
 * Every value is validated first, so a bad field is reported without a round
 * trip. The patch then carries only the fields that differ from the loaded
 * snapshot, which keeps the profile from pinning a resolved default the user
 * never touched; a block whose fields are all unchanged is omitted entirely.
 *
 * A named-model list owns the provider/model pair, so a profile that keeps its
 * list only rewrites the list and its selector. Switching between the legacy
 * pair and a list writes the pair or clears it, because the two shapes cannot
 * share a stale provider: a list needs `provider` empty while the legacy shape
 * needs `model` to be the model id, not an entry selector.
 * @param values - the form's current values.
 * @param initial - the snapshot the form was seeded from.
 * @returns the write, or the field that is wrong.
 */
export function buildSettingsPatch(
  values: SettingsFormValues,
  initial: SettingsFormValues,
): SettingsBuildResult {
  const numbers = new Map<SettingsNumberField, number>();
  for (const field of CAPTURE_NUMBER_FIELDS) {
    const read = readSettingsNumber(values, field);
    if (!read.ok) return read;
    numbers.set(field, read.value);
  }
  for (const field of ANALYSIS_NUMBER_FIELDS) {
    const read = readSettingsNumber(values, field);
    if (!read.ok) return read;
    numbers.set(field, read.value);
  }
  const models = cleanSettingsModelRows(values.analysis.models);
  if (!models.ok) return models;

  const dailyAt = values.automation.dailyAt.trim();
  if (!DAILY_AT_PATTERN.test(dailyAt)) {
    return { ok: false, error: { kind: 'time', field: 'automation.dailyAt' } };
  }
  const catchUp = readSettingsNumber(values, 'automation.catchUpDays');
  if (!catchUp.ok) return catchUp;
  numbers.set('automation.catchUpDays', catchUp.value);

  const patch: SettingsPatch = {};

  if (values.source !== initial.source) patch.source = values.source;

  const capture: NonNullable<SettingsPatch['capture']> = {};
  if (values.capture.enabled !== initial.capture.enabled) capture.enabled = values.capture.enabled;
  for (const field of CAPTURE_NUMBER_FIELDS) {
    if (!numberChanged(values, initial, field)) continue;
    if (field === 'capture.intervalSeconds') capture.intervalSeconds = numbers.get(field);
    else if (field === 'capture.idleSeconds') capture.idleSeconds = numbers.get(field);
    else if (field === 'capture.maxFramesPerDay') capture.maxFramesPerDay = numbers.get(field);
    else if (field === 'capture.keepFramesDays') capture.keepFramesDays = numbers.get(field);
    // The recorder's fields keep the panel's snake_case wire names; the host
    // maps them onto the profile's camelCase raw keys, so the client never
    // names a profile key.
    else if (field === 'capture.videoSegmentSeconds') capture.video_segment_seconds = numbers.get(field);
    else if (field === 'capture.videoFps') capture.video_fps = numbers.get(field);
    else capture.video_keep_days = numbers.get(field);
  }
  if (values.capture.videoEnabled !== initial.capture.videoEnabled) {
    capture.video_enabled = values.capture.videoEnabled;
  }
  if (
    !sameSettingsList(parseSettingsList(values.capture.pauseApps), parseSettingsList(initial.capture.pauseApps))
  ) {
    capture.pauseApps = parseSettingsList(values.capture.pauseApps);
  }
  if (values.capture.displays !== initial.capture.displays) capture.displays = values.capture.displays;
  if (Object.keys(capture).length > 0) patch.capture = capture;

  const analysis: NonNullable<SettingsPatch['analysis']> = {};
  if (values.analysis.enabled !== initial.analysis.enabled) analysis.enabled = values.analysis.enabled;
  if (values.analysis.consent !== initial.analysis.consent) analysis.consent = values.analysis.consent;
  for (const field of ANALYSIS_NUMBER_FIELDS) {
    if (!numberChanged(values, initial, field)) continue;
    if (field === 'analysis.windowMinutes') analysis.windowMinutes = numbers.get(field);
    else if (field === 'analysis.framesPerWindow') analysis.framesPerWindow = numbers.get(field);
    else if (field === 'analysis.maxCallsPerDay') analysis.maxCallsPerDay = numbers.get(field);
    else analysis.dailyTokenBudget = numbers.get(field);
  }
  if (
    !sameSettingsList(
      parseSettingsList(values.analysis.localProviders),
      parseSettingsList(initial.analysis.localProviders),
    )
  ) {
    analysis.localProviders = parseSettingsList(values.analysis.localProviders);
  }
  const initialModels = initialModelRows(initial.analysis.models);
  const modelsChanged = !sameSettingsModels(models.models, initialModels);
  if (modelsChanged) analysis.models = models.models;
  if (models.models.length > 0) {
    // A named list owns the pair; a profile that switches to one must clear the
    // legacy provider and the legacy model id, which is now an entry selector.
    if (initialModels.length === 0) {
      analysis.provider = '';
      analysis.model = '';
    } else if (modelsChanged) {
      // The list still owns the pair, so only the selector can break: it must
      // keep naming an existing entry. The resolved pair names the active entry,
      // so preserve that entry's id when it survived the edit, and fall back to
      // the first entry (an empty selector) when the user removed the active one.
      const active = initialModels.find(
        (entry) =>
          entry.provider === initial.analysis.provider.trim() && entry.model === initial.analysis.model.trim(),
      );
      const kept =
        active === undefined
          ? undefined
          : models.models.find((entry) => entry.id.toLowerCase() === active.id.toLowerCase());
      analysis.model = kept?.id ?? '';
    }
  } else if (initialModels.length > 0) {
    // Deleting the last entry returns the profile to the legacy pair it shows.
    analysis.provider = values.analysis.provider.trim();
    analysis.model = values.analysis.model.trim();
  } else {
    const provider = values.analysis.provider.trim();
    const model = values.analysis.model.trim();
    if (provider !== initial.analysis.provider.trim()) analysis.provider = provider;
    if (model !== initial.analysis.model.trim()) analysis.model = model;
  }
  if (Object.keys(analysis).length > 0) patch.analysis = analysis;

  const automation: NonNullable<SettingsPatch['automation']> = {};
  if (values.automation.enabled !== initial.automation.enabled) automation.enabled = values.automation.enabled;
  if (dailyAt !== initial.automation.dailyAt) automation.dailyAt = dailyAt;
  if (values.automation.weeklyOn !== initial.automation.weeklyOn) automation.weeklyOn = values.automation.weeklyOn;
  if (values.automation.catchUpOnStart !== initial.automation.catchUpOnStart) {
    automation.catchUpOnStart = values.automation.catchUpOnStart;
  }
  if (numberChanged(values, initial, 'automation.catchUpDays')) {
    automation.catchUpDays = numbers.get('automation.catchUpDays');
  }
  if (Object.keys(automation).length > 0) patch.automation = automation;

  const panel: NonNullable<SettingsPatch['panel']> = {};
  if (values.panel.panel !== initial.panel.panel) panel.panel = values.panel.panel;
  if (values.panel.edits !== initial.panel.edits) panel.edits = values.panel.edits;
  if (values.panel.skills !== initial.panel.skills) panel.skills = values.panel.skills;
  if (values.panel.icons !== initial.panel.icons) panel.icons = values.panel.icons;
  if (values.panel.memoryContext !== initial.panel.memoryContext) {
    panel.memoryContext = values.panel.memoryContext;
  }
  if (Object.keys(panel).length > 0) patch.panel = panel;

  return { ok: true, patch };
}

/**
 * Whether a built patch would write anything at all.
 *
 * An empty save is skipped: the host would restart the plugin for a profile it
 * already has, and the view says there is nothing to save instead.
 * @param patch - the built patch.
 * @returns whether the patch carries at least one block.
 */
export function settingsPatchIsEmpty(patch: SettingsPatch): boolean {
  return Object.keys(patch).length === 0;
}

/** The provider presets the direct-endpoint card offers, in display order. */
export type SettingsEndpointProvider = 'custom' | 'deepseek' | 'glm' | 'kimi' | 'openrouter';

/**
 * One provider preset: the base URL it fills and the model ids it suggests.
 *
 * The model list is a suggestion only — the card's model field stays free text,
 * so a newly released model id never needs a plugin release.
 */
export interface SettingsEndpointPreset {
  /** The select's value. */
  readonly id: SettingsEndpointProvider;
  /** The OpenAI-compatible base URL the preset fills; empty for custom. */
  readonly baseUrl: string;
  /** Suggested model ids, in display order. */
  readonly models: readonly string[];
}

/**
 * The five presets: the reference project's coding-plan/paas targets, plus the
 * OpenRouter gateway.
 *
 * The base URLs are the migration table's (`docs/PATCH_PLAN_0.15.md` §2.9); only
 * `custom` leaves the URL to the user, so selecting a preset always names a
 * target the plugin's probe knows how to call.
 */
export const SETTINGS_ENDPOINT_PRESETS: readonly SettingsEndpointPreset[] = [
  { id: 'custom', baseUrl: '', models: [] },
  { id: 'deepseek', baseUrl: 'https://api.deepseek.com', models: ['deepseek-v4-pro', 'deepseek-flash'] },
  {
    id: 'glm',
    baseUrl: 'https://open.bigmodel.cn/api/coding/paas/v4',
    models: ['glm-5.3-flash', 'glm-5.3', 'glm-4.6'],
  },
  { id: 'kimi', baseUrl: 'https://api.kimi.com/coding/v1', models: ['k3'] },
  {
    id: 'openrouter',
    baseUrl: 'https://openrouter.ai/api/v1',
    models: ['deepseek/deepseek-chat', 'moonshotai/kimi-k2', 'z-ai/glm-4.6'],
  },
];

/** The most characters an endpoint label may hold, matching the host's bound. */
export const SETTINGS_ENDPOINT_LABEL_MAX = 80;

/** The locale key naming one preset, for the select and the default label. */
const SETTINGS_ENDPOINT_PRESET_LABEL_KEYS: Record<SettingsEndpointProvider, string> = {
  custom: 'settingsEndpointPresetCustom',
  deepseek: 'settingsEndpointPresetDeepseek',
  glm: 'settingsEndpointPresetGlm',
  kimi: 'settingsEndpointPresetKimi',
  openrouter: 'settingsEndpointPresetOpenrouter',
};

/**
 * The locale key naming one preset.
 * @param preset - the preset id.
 * @returns the dictionary key for its display name.
 */
export function settingsEndpointPresetLabelKey(preset: SettingsEndpointProvider): string {
  return SETTINGS_ENDPOINT_PRESET_LABEL_KEYS[preset];
}

/** Trim a base URL the way the host stores it: edges trimmed, trailing slashes dropped. */
function normalizeSettingsEndpointBaseUrl(baseUrl: string): string {
  return baseUrl.trim().replace(/\/+$/, '');
}

/**
 * Map a base URL back to its preset — the reference project's `providerOf`.
 *
 * An empty or unknown URL is `custom`, so a hand-edited profile opens on the
 * neutral entry instead of claiming to be a preset it is not.
 * @param baseUrl - the saved or typed base URL.
 * @returns the matching preset id, or `custom`.
 */
export function settingsEndpointPresetOf(baseUrl: string): SettingsEndpointProvider {
  const normalized = normalizeSettingsEndpointBaseUrl(baseUrl);
  if (normalized === '') return 'custom';
  const match = SETTINGS_ENDPOINT_PRESETS.find(
    (preset) => preset.baseUrl !== '' && preset.baseUrl === normalized,
  );
  return match?.id ?? 'custom';
}

/** The direct-endpoint card's form values; the key is transient and never seeded. */
export interface SettingsEndpointFormValues {
  preset: SettingsEndpointProvider;
  baseUrl: string;
  model: string;
  label: string;
  /** The key the user typed; empty means "keep the stored key". */
  apiKey: string;
}

/** A blank card: the state a profile without an endpoint opens on. */
export function emptySettingsEndpointForm(): SettingsEndpointFormValues {
  return { preset: 'custom', baseUrl: '', model: '', label: '', apiKey: '' };
}

/**
 * Seed the card from the endpoint GET.
 *
 * The saved URL maps back to its preset; `endpoint: null` opens the blank custom
 * card, which is also what "Use host default" leaves behind. The key is always
 * blank — the host answers only its facts, and the field is a write-only input.
 * @param view - the endpoint route's GET answer.
 * @returns the card's initial values.
 */
export function settingsEndpointFormValues(view: AnalysisEndpointView): SettingsEndpointFormValues {
  const endpoint = view.endpoint;
  if (endpoint === null) return emptySettingsEndpointForm();
  return {
    preset: settingsEndpointPresetOf(endpoint.baseUrl),
    baseUrl: endpoint.baseUrl,
    model: endpoint.model,
    label: endpoint.label ?? '',
    apiKey: '',
  };
}

/**
 * Apply one preset selection to the card.
 *
 * The base URL follows the preset. The model keeps the user's value only when it
 * is one of the preset's suggestions; an empty or foreign model becomes the
 * first suggestion, which is the reference project's fill rule. Choosing
 * `custom` keeps the typed URL, model, and label — switching to the neutral
 * entry never erases a hand-written endpoint. The key field is never touched.
 * @param values - the card's current values.
 * @param preset - the preset the select now names.
 * @param t - the bound translator, for the preset's default label.
 * @returns the updated card.
 */
export function fillSettingsEndpointPreset(
  values: SettingsEndpointFormValues,
  preset: SettingsEndpointProvider,
  t: Translate,
): SettingsEndpointFormValues {
  const definition = SETTINGS_ENDPOINT_PRESETS.find((entry) => entry.id === preset);
  if (definition === undefined || preset === 'custom') return { ...values, preset: 'custom' };
  const model = values.model.trim();
  const keepModel = model !== '' && definition.models.includes(model);
  return {
    ...values,
    preset,
    baseUrl: definition.baseUrl,
    model: keepModel ? model : (definition.models[0] ?? ''),
    label: t(settingsEndpointPresetLabelKey(preset)),
  };
}

/** Whether a base URL is the absolute credential-free http(s) URL the host accepts. */
function settingsEndpointBaseUrlValid(baseUrl: string): boolean {
  try {
    const url = new URL(baseUrl);
    return (
      (url.protocol === 'http:' || url.protocol === 'https:') &&
      url.hostname !== '' &&
      url.username === '' &&
      url.password === '' &&
      url.search === '' &&
      url.hash === ''
    );
  } catch {
    return false;
  }
}

/** Why the card refused a write; the view renders the copy for it. */
export type SettingsEndpointFormError =
  | { kind: 'pair' }
  | { kind: 'baseUrl' }
  | { kind: 'label'; max: number };

/**
 * The copy for one card refusal, in the panel's language.
 * @param error - the refusal from {@link buildSettingsEndpointRequest}.
 * @param t - the bound translator.
 * @returns the message to show beside the card's actions.
 */
export function settingsEndpointErrorMessage(error: SettingsEndpointFormError, t: Translate): string {
  switch (error.kind) {
    case 'pair':
      return t('settingsEndpointPairRequired');
    case 'baseUrl':
      return t('settingsEndpointInvalidUrl');
    case 'label':
      return t('settingsEndpointLabelTooLong', { max: error.max });
  }
}

/** The three writes the direct-endpoint card offers. */
export type SettingsEndpointAction = 'save' | 'clearKey' | 'useDefault';

/** The outcome of {@link buildSettingsEndpointRequest}: a body, or the value that is wrong. */
export type SettingsEndpointBuildResult =
  | { readonly ok: true; readonly body: AnalysisEndpointSaveBody }
  | { readonly ok: false; readonly error: SettingsEndpointFormError };

/**
 * Build one direct-endpoint POST body from the card.
 *
 * `save` sends `baseUrl` and `model` together — both blank is the explicit clear
 * that returns to the host default — the label as typed (blank removes it), and
 * the key only when the field is non-empty, because a blank key means "keep the
 * stored key" on the host. `clearKey` sends only that flag, and `useDefault`
 * sends the empty pair. The body never carries a `test` field: the route probes
 * on every save and rejects an unknown body key.
 * @param action - the button the user pressed.
 * @param values - the card's current values.
 * @returns the body, or the field the card can name.
 */
export function buildSettingsEndpointRequest(
  action: SettingsEndpointAction,
  values: SettingsEndpointFormValues,
): SettingsEndpointBuildResult {
  if (action === 'clearKey') return { ok: true, body: { clearKey: true } };
  if (action === 'useDefault') return { ok: true, body: { baseUrl: '', model: '' } };

  const baseUrl = normalizeSettingsEndpointBaseUrl(values.baseUrl);
  const model = values.model.trim();
  if (baseUrl === '' && model === '') return { ok: true, body: { baseUrl: '', model: '' } };
  if (baseUrl === '' || model === '') return { ok: false, error: { kind: 'pair' } };
  if (!settingsEndpointBaseUrlValid(baseUrl)) return { ok: false, error: { kind: 'baseUrl' } };
  const label = values.label.trim();
  if (label.length > SETTINGS_ENDPOINT_LABEL_MAX) {
    return { ok: false, error: { kind: 'label', max: SETTINGS_ENDPOINT_LABEL_MAX } };
  }
  const apiKey = values.apiKey.trim();
  return {
    ok: true,
    body: { baseUrl, model, label, ...(apiKey === '' ? {} : { apiKey }) },
  };
}

/**
 * Describe the credential facts in one line: presence, the masked preview when
 * the host offers one, its source, and a read-only warning.
 *
 * The key itself never appears — the host answers only
 * {@link AnalysisEndpointCredential}, and the card must not widen that.
 * @param credential - the endpoint GET's credential facts.
 * @param t - the bound translator.
 * @returns the status line.
 */
export function settingsEndpointCredentialText(
  credential: AnalysisEndpointCredential,
  t: Translate,
): string {
  const line = !credential.configured
    ? t('settingsEndpointKeyMissing')
    : credential.masked === undefined || credential.masked === ''
      ? t('settingsEndpointKeyConfiguredNoMask')
      : t('settingsEndpointKeyConfigured', { masked: credential.masked });
  const extras: string[] = [];
  if (credential.source !== undefined && credential.source !== '') {
    extras.push(t('settingsEndpointKeySource', { source: credential.source }));
  }
  if (credential.writable === false) extras.push(t('settingsEndpointKeyReadOnly'));
  return extras.length === 0 ? line : `${line} · ${extras.join(' · ')}`;
}

/**
 * The API-key field's placeholder: the host's masked echo with the keep-stored
 * rule, or the prompt when nothing is saved.
 *
 * The field is never prefilled, so the key cannot be read back out of the form
 * and the masked preview is the only echo there is.
 * @param credential - the endpoint GET's credential facts.
 * @param t - the bound translator.
 * @returns the placeholder copy.
 */
export function settingsEndpointKeyPlaceholder(
  credential: AnalysisEndpointCredential,
  t: Translate,
): string {
  if (!credential.configured) return t('settingsEndpointKeyPlaceholderEmpty');
  if (credential.masked === undefined || credential.masked === '') {
    return t('settingsEndpointKeyPlaceholderSavedNoMask');
  }
  return t('settingsEndpointKeyPlaceholderSaved', { masked: credential.masked });
}

/**
 * Name the current call target: the host's provider/model pair, or the direct
 * endpoint that overrides it.
 * @param endpoint - the endpoint GET's endpoint, or `null`.
 * @param t - the bound translator.
 * @returns the mode line.
 */
export function settingsEndpointModeText(endpoint: AnalysisEndpointInfo | null, t: Translate): string {
  if (endpoint === null) return t('settingsEndpointModeHost');
  const detail = [endpoint.label, endpoint.baseUrl, endpoint.model]
    .filter((part): part is string => part !== undefined && part !== '')
    .join(' · ');
  return t('settingsEndpointModeCustom', { detail });
}

/**
 * Whether the card must render read-only: the profile cannot be written, the
 * credential service refuses a stored key, or a write is already in flight.
 *
 * Disabling the controls keeps the card from spending a probe on a save the
 * host would refuse.
 * @param editable - whether the settings profile can be written.
 * @param credential - the endpoint GET's credential facts.
 * @param pending - whether an endpoint write is in flight.
 * @returns whether every control is disabled.
 */
export function settingsEndpointLocked(
  editable: boolean,
  credential: AnalysisEndpointCredential,
  pending: boolean,
): boolean {
  return !editable || credential.writable === false || pending;
}

/**
 * Make an endpoint write failure readable.
 *
 * The host's probe failure is already key-redacted and bounded, and the card
 * never puts the typed key into an error, so the message is shown as-is; a
 * transport failure falls back to the panel's network copy, and every message is
 * shortened to one line.
 * @param cause - the rejected write.
 * @param t - the bound translator.
 * @returns the line under the card's actions.
 */
export function settingsEndpointFailure(cause: unknown, t: Translate): string {
  const message = cause instanceof Error ? cause.message : String(cause);
  const detail = truncateSettingsError(humanize(message, t));
  return detail === '' ? t('settingsEndpointSaveFailed') : detail;
}

/** Props the panel body passes to the settings view. */
export interface SettingsViewProps {
  /** Reads the resolved settings model and whether the profile is writable. */
  loadSettings: (signal?: AbortSignal) => Promise<SettingsResponse>;
  /** Writes one partial settings patch to the profile through the host. */
  saveSettings: (patch: SettingsPatch, signal?: AbortSignal) => Promise<SettingsSaveResponse>;
  /**
   * Reads the direct analysis endpoint and its credential facts (0.15).
   *
   * Optional so a caller that predates the card still type-checks; the view
   * falls back to the data module's reader.
   */
  loadAnalysisEndpoint?: (signal?: AbortSignal) => Promise<AnalysisEndpointView>;
  /**
   * Tests and saves one direct-endpoint change.
   *
   * Optional for the same reason as the reader; the view falls back to the data
   * module's writer.
   */
  saveAnalysisEndpoint?: (
    body: AnalysisEndpointSaveBody,
    signal?: AbortSignal,
  ) => Promise<AnalysisEndpointSaveResponse>;
  /** Namespace-bound translation. */
  t: Translate;
}

function rawMessage(cause: unknown): string {
  return cause instanceof Error ? cause.message : String(cause);
}

/**
 * Make a transport failure readable without hiding a server message.
 * @param message - the raw failure message.
 * @param t - the bound translator.
 * @returns the message to show.
 */
function humanize(message: string, t: Translate): string {
  return /fetch|network|load failed/i.test(message) ? t('network') : message;
}

/** The draft row the model editor's add controls hold. */
interface SettingsModelDraft {
  id: string;
  provider: string;
  model: string;
  label: string;
}

const EMPTY_MODEL_DRAFT: SettingsModelDraft = { id: '', provider: '', model: '', label: '' };

/** The form phase the view renders; the panel body already owns the load state. */
type SettingsPhase = 'loading' | 'ready' | 'error';

/** The result line under the actions. */
type SettingsStatus = 'idle' | 'saved' | 'unchanged';

/** One titled card of the form. */
function SettingsSection(props: { title: string; hint?: string; children: ReactNode }): ReactNode {
  const { title, hint, children } = props;
  return (
    <section className="dfp-settings-section">
      <h3 className="dfp-settings-section-title">{title}</h3>
      {hint !== undefined && <p className="dfp-settings-hint">{hint}</p>}
      <div className="dfp-settings-fields">{children}</div>
    </section>
  );
}

/** A text/number/password field with its label, hint, and error state. */
function SettingsText(props: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  disabled: boolean;
  type?: 'text' | 'number' | 'password';
  placeholder?: string;
  min?: number;
  max?: number;
  /** A `datalist` id to attach, for a field that suggests values while staying free text. */
  list?: string;
  /** The browser autofill hint; secrets use `new-password` so nothing is prefilled. */
  autoComplete?: string;
  hint?: string;
  invalid?: boolean;
}): ReactNode {
  const {
    id,
    label,
    value,
    onChange,
    disabled,
    type = 'text',
    placeholder,
    min,
    max,
    list,
    autoComplete,
    hint,
    invalid,
  } = props;
  return (
    <div className="dfp-settings-field">
      <label className="dfp-settings-label" htmlFor={id}>
        {label}
      </label>
      <input
        id={id}
        className="dfp-settings-input"
        type={type}
        inputMode={type === 'number' ? 'numeric' : undefined}
        value={value}
        placeholder={placeholder}
        min={type === 'number' ? min : undefined}
        max={type === 'number' ? max : undefined}
        step={type === 'number' ? 1 : undefined}
        list={list}
        autoComplete={autoComplete}
        disabled={disabled}
        aria-invalid={invalid === true ? 'true' : undefined}
        onChange={(event) => onChange(event.target.value)}
      />
      {hint !== undefined && <p className="dfp-settings-hint">{hint}</p>}
    </div>
  );
}

/** A select with its label. */
function SettingsSelect<T extends string>(props: {
  id: string;
  label: string;
  value: T;
  options: readonly { value: T; label: string }[];
  onChange: (value: T) => void;
  disabled: boolean;
  hint?: string;
}): ReactNode {
  const { id, label, value, options, onChange, disabled, hint } = props;
  return (
    <div className="dfp-settings-field">
      <label className="dfp-settings-label" htmlFor={id}>
        {label}
      </label>
      <select
        id={id}
        className="dfp-settings-input dfp-settings-select"
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value as T)}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      {hint !== undefined && <p className="dfp-settings-hint">{hint}</p>}
    </div>
  );
}

/** One checkbox row; the whole label toggles it. */
function SettingsCheck(props: {
  id: string;
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled: boolean;
  hint?: string;
}): ReactNode {
  const { id, label, checked, onChange, disabled, hint } = props;
  return (
    <div className="dfp-settings-check-field">
      <label className="dfp-settings-check" htmlFor={id}>
        <input
          id={id}
          type="checkbox"
          checked={checked}
          disabled={disabled}
          onChange={(event) => onChange(event.target.checked)}
        />
        <span className="dfp-settings-check-label">{label}</span>
      </label>
      {hint !== undefined && <p className="dfp-settings-hint">{hint}</p>}
    </div>
  );
}

/** One existing named model, read-only, with its remove action. */
function SettingsModelItem(props: {
  row: SettingsModelRow;
  disabled: boolean;
  removeLabel: string;
  onRemove: () => void;
}): ReactNode {
  const { row, disabled, removeLabel, onRemove } = props;
  return (
    <div className="dfp-settings-model-row">
      <span className="dfp-settings-model-id">{row.id}</span>
      <span className="dfp-settings-model-meta">
        {row.provider} / {row.model}
        {row.label === '' ? '' : ` · ${row.label}`}
      </span>
      <button
        type="button"
        className="dfp-settings-model-remove"
        disabled={disabled}
        onClick={onRemove}
        aria-label={`${removeLabel} ${row.id}`}
      >
        {removeLabel}
      </button>
    </div>
  );
}

/**
 * Render the settings form.
 * @param props - the injected readers and translator.
 * @returns the settings view inside the panel.
 */
export function SettingsView({
  loadSettings,
  saveSettings,
  loadAnalysisEndpoint = fetchAnalysisEndpoint,
  saveAnalysisEndpoint: writeAnalysisEndpoint = postAnalysisEndpoint,
  t,
}: SettingsViewProps): ReactNode {
  const [phase, setPhase] = useState<SettingsPhase>('loading');
  const [loadError, setLoadError] = useState('');
  const [nonce, setNonce] = useState(0);
  const [editable, setEditable] = useState(false);
  const [values, setValues] = useState<SettingsFormValues | undefined>(undefined);
  const [initial, setInitial] = useState<SettingsFormValues | undefined>(undefined);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<SettingsStatus>('idle');
  const [saveError, setSaveError] = useState('');
  const [formError, setFormError] = useState<SettingsFormError | undefined>(undefined);
  const [modelDraft, setModelDraft] = useState<SettingsModelDraft>(EMPTY_MODEL_DRAFT);
  // The direct-endpoint card (0.15) reads and writes its own route, separate from
  // the settings patch: the endpoint and its key are one atomic write that the
  // host probes before persisting.
  const [endpointSummary, setEndpointSummary] = useState<AnalysisEndpointInfo | undefined>(undefined);
  const [endpointPhase, setEndpointPhase] = useState<SettingsPhase>('loading');
  const [endpointView, setEndpointView] = useState<AnalysisEndpointView | undefined>(undefined);
  const [endpointForm, setEndpointForm] = useState<SettingsEndpointFormValues | undefined>(undefined);
  const [endpointNonce, setEndpointNonce] = useState(0);
  const [endpointPending, setEndpointPending] = useState<SettingsEndpointAction | undefined>(undefined);
  const [endpointSaved, setEndpointSaved] = useState(false);
  const [endpointFailure, setEndpointFailure] = useState('');
  const endpointAbort = useRef<AbortController | undefined>(undefined);

  useEffect(() => {
    // A host that predates the injection leaves the reader unset; say so instead
    // of crashing inside the open view, exactly like the insights view does.
    if (typeof loadSettings !== 'function') {
      setPhase('error');
      setLoadError(t('settingsUnavailable'));
      return;
    }
    const controller = new AbortController();
    setPhase('loading');
    setLoadError('');
    loadSettings(controller.signal).then(
      (answer) => {
        if (controller.signal.aborted) return;
        const seed = settingsFormValues(answer.settings);
        setEditable(answer.editable);
        setValues(seed);
        setInitial(seed);
        setModelDraft(EMPTY_MODEL_DRAFT);
        setEndpointSummary(answer.settings.analysis.endpoint);
        setStatus('idle');
        setSaveError('');
        setFormError(undefined);
        setPhase('ready');
      },
      (cause: unknown) => {
        if (controller.signal.aborted) return;
        setLoadError(truncateSettingsError(humanize(rawMessage(cause), t)));
        setPhase('error');
      },
    );
    return () => {
      controller.abort();
    };
    // `t` only renders the failure copy; a locale change remounts the view.
  }, [loadSettings, nonce]);

  useEffect(() => {
    // The endpoint card reads its own route on mount; a host that predates the
    // injection leaves the reader unset and the card says so instead of crashing.
    if (typeof loadAnalysisEndpoint !== 'function') {
      setEndpointPhase('error');
      setEndpointFailure(t('settingsEndpointUnavailable'));
      return;
    }
    const controller = new AbortController();
    setEndpointPhase('loading');
    setEndpointFailure('');
    setEndpointSaved(false);
    loadAnalysisEndpoint(controller.signal).then(
      (answer) => {
        if (controller.signal.aborted) return;
        setEndpointView(answer);
        setEndpointForm(settingsEndpointFormValues(answer));
        setEndpointPhase('ready');
      },
      (cause: unknown) => {
        if (controller.signal.aborted) return;
        setEndpointFailure(truncateSettingsError(humanize(rawMessage(cause), t)));
        setEndpointPhase('error');
      },
    );
    return () => {
      controller.abort();
    };
    // Retry re-runs the read; `t` only renders the failure copy.
  }, [loadAnalysisEndpoint, endpointNonce]);

  useEffect(
    () => () => {
      // The key field is transient state; aborting the in-flight write on
      // unmount both stops the request and keeps its handler from touching a
      // form that no longer exists.
      endpointAbort.current?.abort();
    },
    [],
  );

  /** Apply one form edit and clear the previous result line. */
  const edit = (update: (current: SettingsFormValues) => SettingsFormValues): void => {
    setValues((current) => (current === undefined ? current : update(current)));
    setStatus('idle');
    setSaveError('');
    setFormError(undefined);
  };

  const submit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    if (!editable || saving || values === undefined || initial === undefined) return;
    if (typeof saveSettings !== 'function') {
      setSaveError(t('settingsUnavailable'));
      return;
    }
    const result = buildSettingsPatch(values, initial);
    if (!result.ok) {
      setFormError(result.error);
      setSaveError('');
      setStatus('idle');
      return;
    }
    if (settingsPatchIsEmpty(result.patch)) {
      setFormError(undefined);
      setSaveError('');
      setStatus('unchanged');
      return;
    }
    setFormError(undefined);
    setSaveError('');
    setSaving(true);
    saveSettings(result.patch).then(
      () => {
        setSaving(false);
        setStatus('saved');
      },
      (cause: unknown) => {
        setSaving(false);
        const detail = truncateSettingsError(humanize(rawMessage(cause), t));
        setSaveError(detail === '' ? t('settingsSaveFailed') : detail);
      },
    );
  };

  const reset = (): void => {
    if (saving || initial === undefined) return;
    setValues(initial);
    setModelDraft(EMPTY_MODEL_DRAFT);
    setStatus('idle');
    setSaveError('');
    setFormError(undefined);
  };

  if (phase === 'loading') {
    return (
      <div className="dfp-view dfp-settings">
        <p className="dfp-settings-state">{t('loading')}</p>
      </div>
    );
  }

  if (phase === 'error' || values === undefined || initial === undefined) {
    return (
      <div className="dfp-view dfp-settings">
        <div className="dfp-settings-error" role="alert">
          <span className="dfp-settings-error-title">{t('settingsLoadFailed')}</span>
          {loadError !== '' && <span className="dfp-settings-error-detail">{loadError}</span>}
        </div>
        <button type="button" className="dfp-settings-button" onClick={() => setNonce((current) => current + 1)}>
          {t('retry')}
        </button>
      </div>
    );
  }

  const locked = !editable || saving;
  const listMode = values.analysis.models.length > 0;
  const invalidNumber = formError?.kind === 'number' ? formError.field : undefined;
  const invalidTime = formError?.kind === 'time';
  const draftReady =
    modelDraft.id.trim() !== '' && modelDraft.provider.trim() !== '' && modelDraft.model.trim() !== '';

  const addModelRow = (): void => {
    if (locked || !draftReady || values.analysis.models.length >= SETTINGS_MAX_MODELS) return;
    const row: SettingsModelRow = {
      id: modelDraft.id.trim(),
      provider: modelDraft.provider.trim(),
      model: modelDraft.model.trim(),
      label: modelDraft.label.trim(),
    };
    edit((current) => {
      // The first named entry replaces the legacy pair, so clear the pair the
      // disabled fields show; the patch writes it empty anyway.
      const listMode = current.analysis.models.length > 0;
      return {
        ...current,
        analysis: {
          ...current.analysis,
          ...(listMode ? {} : { provider: '', model: '' }),
          models: [...current.analysis.models, row],
        },
      };
    });
    setModelDraft(EMPTY_MODEL_DRAFT);
  };

  const removeModelRow = (index: number): void => {
    if (locked) return;
    edit((current) => ({
      ...current,
      analysis: {
        ...current.analysis,
        models: current.analysis.models.filter((_row, rowIndex) => rowIndex !== index),
      },
    }));
  };

  /** Apply one endpoint-card edit and clear the previous result line. */
  const editEndpoint = (update: (current: SettingsEndpointFormValues) => SettingsEndpointFormValues): void => {
    setEndpointForm((current) => (current === undefined ? current : update(current)));
    setEndpointSaved(false);
    setEndpointFailure('');
  };

  /**
   * Test and save one endpoint-card write.
   *
   * The card's three buttons share one path: the pure builder turns the form
   * into the route's body, the host probes before persisting, and the answer is
   * the card's new state. A failure keeps the form as typed and shows the host's
   * redacted message; the key is cleared only by seeding the form from a
   * successful answer, and the in-flight request is aborted on unmount.
   */
  const runEndpointAction = (action: SettingsEndpointAction): void => {
    if (endpointView === undefined || endpointForm === undefined) return;
    if (settingsEndpointLocked(editable, endpointView.credential, saving || endpointPending !== undefined)) {
      return;
    }
    const built = buildSettingsEndpointRequest(action, endpointForm);
    if (!built.ok) {
      setEndpointSaved(false);
      setEndpointFailure(settingsEndpointErrorMessage(built.error, t));
      return;
    }
    const controller = new AbortController();
    endpointAbort.current = controller;
    setEndpointPending(action);
    setEndpointSaved(false);
    setEndpointFailure('');
    writeAnalysisEndpoint(built.body, controller.signal).then(
      (answer) => {
        if (controller.signal.aborted) return;
        const view: AnalysisEndpointView = { endpoint: answer.endpoint, credential: answer.credential };
        setEndpointPending(undefined);
        setEndpointView(view);
        // Re-seeding drops the typed key after a successful save; the answer's
        // endpoint is what the form should show until the plugin restarts.
        setEndpointForm(settingsEndpointFormValues(view));
        setEndpointSummary(answer.endpoint ?? undefined);
        setEndpointSaved(true);
      },
      (cause: unknown) => {
        if (controller.signal.aborted) return;
        setEndpointPending(undefined);
        setEndpointFailure(settingsEndpointFailure(cause, t));
      },
    );
  };

  const weekdayOptions = SETTINGS_WEEKDAYS.map((value) => ({
    value,
    label: t(`settingsWeekday${value.charAt(0).toUpperCase()}${value.slice(1)}`),
  }));

  const endpointCredential = endpointView?.credential;
  const endpointDisabled =
    endpointCredential === undefined ||
    settingsEndpointLocked(editable, endpointCredential, saving || endpointPending !== undefined);
  const endpointPresetModels =
    SETTINGS_ENDPOINT_PRESETS.find((preset) => preset.id === endpointForm?.preset)?.models ?? [];

  return (
    <div className="dfp-view dfp-settings">
      <div className="dfp-settings-head">
        <h2 className="dfp-settings-title">{t('settingsTitle')}</h2>
        <p className="dfp-settings-sub">{t('settingsSubtitle')}</p>
        {!editable && (
          <p className="dfp-settings-readonly">
            <strong>{t('settingsReadOnly')}</strong> {t('settingsReadOnlyHint')}
          </p>
        )}
      </div>

      <form className="dfp-settings-form" onSubmit={submit}>
        <SettingsSection title={t('settingsSourceTitle')} hint={t('settingsSourceHint')}>
          <SettingsSelect<SettingsSourceValue>
            id="dfp-settings-source"
            label={t('settingsSource')}
            value={values.source}
            disabled={locked}
            options={SETTINGS_SOURCES.map((value) => ({
              value,
              label: value === 'dayflow' ? t('settingsSourceDayflow') : t('settingsSourceOwned'),
            }))}
            onChange={(source) => edit((current) => ({ ...current, source }))}
          />
        </SettingsSection>

        <SettingsSection title={t('settingsCaptureTitle')}>
          <SettingsCheck
            id="dfp-settings-capture-enabled"
            label={t('settingsCaptureEnabled')}
            checked={values.capture.enabled}
            disabled={locked}
            onChange={(enabled) =>
              edit((current) => ({ ...current, capture: { ...current.capture, enabled } }))
            }
          />
          <div className="dfp-settings-grid">
            <SettingsText
              id="dfp-settings-capture-interval"
              label={t('settingsIntervalSeconds')}
              type="number"
              min={SETTINGS_NUMBER_RANGES['capture.intervalSeconds'].min}
              max={SETTINGS_NUMBER_RANGES['capture.intervalSeconds'].max}
              value={values.capture.intervalSeconds}
              disabled={locked}
              invalid={invalidNumber === 'capture.intervalSeconds'}
              onChange={(intervalSeconds) =>
                edit((current) => ({ ...current, capture: { ...current.capture, intervalSeconds } }))
              }
            />
            <SettingsText
              id="dfp-settings-capture-idle"
              label={t('settingsIdleSeconds')}
              type="number"
              min={SETTINGS_NUMBER_RANGES['capture.idleSeconds'].min}
              max={SETTINGS_NUMBER_RANGES['capture.idleSeconds'].max}
              value={values.capture.idleSeconds}
              disabled={locked}
              invalid={invalidNumber === 'capture.idleSeconds'}
              onChange={(idleSeconds) =>
                edit((current) => ({ ...current, capture: { ...current.capture, idleSeconds } }))
              }
            />
            <SettingsText
              id="dfp-settings-capture-max-frames"
              label={t('settingsMaxFramesPerDay')}
              type="number"
              min={SETTINGS_NUMBER_RANGES['capture.maxFramesPerDay'].min}
              max={SETTINGS_NUMBER_RANGES['capture.maxFramesPerDay'].max}
              value={values.capture.maxFramesPerDay}
              disabled={locked}
              invalid={invalidNumber === 'capture.maxFramesPerDay'}
              onChange={(maxFramesPerDay) =>
                edit((current) => ({ ...current, capture: { ...current.capture, maxFramesPerDay } }))
              }
            />
            <SettingsText
              id="dfp-settings-capture-keep-frames"
              label={t('settingsKeepFramesDays')}
              type="number"
              min={SETTINGS_NUMBER_RANGES['capture.keepFramesDays'].min}
              max={SETTINGS_NUMBER_RANGES['capture.keepFramesDays'].max}
              value={values.capture.keepFramesDays}
              disabled={locked}
              invalid={invalidNumber === 'capture.keepFramesDays'}
              onChange={(keepFramesDays) =>
                edit((current) => ({ ...current, capture: { ...current.capture, keepFramesDays } }))
              }
            />
          </div>
          <SettingsText
            id="dfp-settings-capture-pause-apps"
            label={t('settingsPauseApps')}
            hint={t('settingsPauseAppsHint')}
            value={values.capture.pauseApps}
            disabled={locked}
            placeholder="com.example.app, Mail"
            onChange={(pauseApps) =>
              edit((current) => ({ ...current, capture: { ...current.capture, pauseApps } }))
            }
          />
          <SettingsSelect<SettingsDisplaysValue>
            id="dfp-settings-capture-displays"
            label={t('settingsDisplays')}
            value={values.capture.displays}
            disabled={locked}
            options={SETTINGS_DISPLAYS.map((value) => ({
              value,
              label: value === 'main' ? t('settingsDisplaysMain') : t('settingsDisplaysAll'),
            }))}
            onChange={(displays) => edit((current) => ({ ...current, capture: { ...current.capture, displays } }))}
          />
          <div className="dfp-settings-subgroup">
            <h4 className="dfp-settings-subgroup-title">{t('settingsVideoTitle')}</h4>
            <p className="dfp-settings-hint">{t('settingsVideoHint')}</p>
            <SettingsCheck
              id="dfp-settings-capture-video-enabled"
              label={t('settingsVideoEnabled')}
              hint={t('settingsVideoEnabledHint')}
              checked={values.capture.videoEnabled}
              disabled={locked}
              onChange={(videoEnabled) =>
                edit((current) => ({ ...current, capture: { ...current.capture, videoEnabled } }))
              }
            />
            <div className="dfp-settings-grid">
              <SettingsText
                id="dfp-settings-capture-video-segment"
                label={t('settingsVideoSegmentSeconds')}
                type="number"
                min={SETTINGS_NUMBER_RANGES['capture.videoSegmentSeconds'].min}
                max={SETTINGS_NUMBER_RANGES['capture.videoSegmentSeconds'].max}
                value={values.capture.videoSegmentSeconds}
                disabled={locked}
                invalid={invalidNumber === 'capture.videoSegmentSeconds'}
                onChange={(videoSegmentSeconds) =>
                  edit((current) => ({ ...current, capture: { ...current.capture, videoSegmentSeconds } }))
                }
              />
              <SettingsText
                id="dfp-settings-capture-video-fps"
                label={t('settingsVideoFps')}
                type="number"
                min={SETTINGS_NUMBER_RANGES['capture.videoFps'].min}
                max={SETTINGS_NUMBER_RANGES['capture.videoFps'].max}
                value={values.capture.videoFps}
                disabled={locked}
                invalid={invalidNumber === 'capture.videoFps'}
                onChange={(videoFps) =>
                  edit((current) => ({ ...current, capture: { ...current.capture, videoFps } }))
                }
              />
              <SettingsText
                id="dfp-settings-capture-video-keep-days"
                label={t('settingsVideoKeepDays')}
                type="number"
                min={SETTINGS_NUMBER_RANGES['capture.videoKeepDays'].min}
                max={SETTINGS_NUMBER_RANGES['capture.videoKeepDays'].max}
                value={values.capture.videoKeepDays}
                hint={t('settingsVideoKeepDaysHint')}
                disabled={locked}
                invalid={invalidNumber === 'capture.videoKeepDays'}
                onChange={(videoKeepDays) =>
                  edit((current) => ({ ...current, capture: { ...current.capture, videoKeepDays } }))
                }
              />
            </div>
          </div>
        </SettingsSection>

        <SettingsSection title={t('settingsAnalysisTitle')}>
          <SettingsCheck
            id="dfp-settings-analysis-enabled"
            label={t('settingsAnalysisEnabled')}
            checked={values.analysis.enabled}
            disabled={locked}
            onChange={(enabled) =>
              edit((current) => ({ ...current, analysis: { ...current.analysis, enabled } }))
            }
          />
          <SettingsSelect<SettingsConsentValue>
            id="dfp-settings-analysis-consent"
            label={t('settingsConsent')}
            value={values.analysis.consent}
            disabled={locked}
            hint={`${t('analysisPrivacy')} ${t('analysisPrivacyCloud')}`}
            options={SETTINGS_CONSENTS.map((value) => ({
              value,
              label:
                value === 'none'
                  ? t('settingsConsentNone')
                  : value === 'cloud'
                    ? t('settingsConsentCloud')
                    : t('settingsConsentLocal'),
            }))}
            onChange={(consent) => edit((current) => ({ ...current, analysis: { ...current.analysis, consent } }))}
          />
          <div className="dfp-settings-grid">
            <SettingsText
              id="dfp-settings-analysis-provider"
              label={t('settingsProvider')}
              value={values.analysis.provider}
              disabled={locked || listMode}
              hint={listMode ? t('settingsProviderDerived') : undefined}
              onChange={(provider) =>
                edit((current) => ({ ...current, analysis: { ...current.analysis, provider } }))
              }
            />
            <SettingsText
              id="dfp-settings-analysis-model"
              label={t('settingsModel')}
              value={values.analysis.model}
              disabled={locked || listMode}
              hint={listMode ? t('settingsProviderDerived') : undefined}
              onChange={(model) => edit((current) => ({ ...current, analysis: { ...current.analysis, model } }))}
            />
          </div>
          {endpointSummary !== undefined && (
            <p className="dfp-settings-hint">
              {t('settingsEndpointSummaryHint', {
                label: endpointSummary.label ?? endpointSummary.baseUrl,
              })}
            </p>
          )}
          <div className="dfp-settings-field">
            <span className="dfp-settings-label">{t('settingsModels')}</span>
            <p className="dfp-settings-hint">{t('settingsModelsHint')}</p>
            {values.analysis.models.length === 0 ? (
              <p className="dfp-settings-hint">{t('settingsNoModels')}</p>
            ) : (
              <div className="dfp-settings-models">
                {values.analysis.models.map((row, index) => (
                  <SettingsModelItem
                    key={`${row.id}-${index}`}
                    row={row}
                    disabled={locked}
                    removeLabel={t('settingsRemoveModel')}
                    onRemove={() => removeModelRow(index)}
                  />
                ))}
              </div>
            )}
            <div className="dfp-settings-model-add">
              <input
                className="dfp-settings-input"
                type="text"
                value={modelDraft.id}
                placeholder={t('settingsModelId')}
                aria-label={t('settingsModelId')}
                disabled={locked}
                onChange={(event) => setModelDraft({ ...modelDraft, id: event.target.value })}
              />
              <input
                className="dfp-settings-input"
                type="text"
                value={modelDraft.provider}
                placeholder={t('settingsModelProvider')}
                aria-label={t('settingsModelProvider')}
                disabled={locked}
                onChange={(event) => setModelDraft({ ...modelDraft, provider: event.target.value })}
              />
              <input
                className="dfp-settings-input"
                type="text"
                value={modelDraft.model}
                placeholder={t('settingsModelModel')}
                aria-label={t('settingsModelModel')}
                disabled={locked}
                onChange={(event) => setModelDraft({ ...modelDraft, model: event.target.value })}
              />
              <input
                className="dfp-settings-input"
                type="text"
                value={modelDraft.label}
                placeholder={t('settingsModelLabel')}
                aria-label={t('settingsModelLabel')}
                disabled={locked}
                onChange={(event) => setModelDraft({ ...modelDraft, label: event.target.value })}
              />
              <button
                type="button"
                className="dfp-settings-button"
                disabled={locked || !draftReady || values.analysis.models.length >= SETTINGS_MAX_MODELS}
                onClick={addModelRow}
              >
                {t('settingsAddModel')}
              </button>
            </div>
          </div>
          <div className="dfp-settings-grid">
            <SettingsText
              id="dfp-settings-analysis-window"
              label={t('settingsWindowMinutes')}
              type="number"
              min={SETTINGS_NUMBER_RANGES['analysis.windowMinutes'].min}
              max={SETTINGS_NUMBER_RANGES['analysis.windowMinutes'].max}
              value={values.analysis.windowMinutes}
              disabled={locked}
              invalid={invalidNumber === 'analysis.windowMinutes'}
              onChange={(windowMinutes) =>
                edit((current) => ({ ...current, analysis: { ...current.analysis, windowMinutes } }))
              }
            />
            <SettingsText
              id="dfp-settings-analysis-frames"
              label={t('settingsFramesPerWindow')}
              type="number"
              min={SETTINGS_NUMBER_RANGES['analysis.framesPerWindow'].min}
              max={SETTINGS_NUMBER_RANGES['analysis.framesPerWindow'].max}
              value={values.analysis.framesPerWindow}
              disabled={locked}
              invalid={invalidNumber === 'analysis.framesPerWindow'}
              onChange={(framesPerWindow) =>
                edit((current) => ({ ...current, analysis: { ...current.analysis, framesPerWindow } }))
              }
            />
            <SettingsText
              id="dfp-settings-analysis-max-calls"
              label={t('settingsMaxCallsPerDay')}
              type="number"
              min={SETTINGS_NUMBER_RANGES['analysis.maxCallsPerDay'].min}
              max={SETTINGS_NUMBER_RANGES['analysis.maxCallsPerDay'].max}
              value={values.analysis.maxCallsPerDay}
              disabled={locked}
              invalid={invalidNumber === 'analysis.maxCallsPerDay'}
              onChange={(maxCallsPerDay) =>
                edit((current) => ({ ...current, analysis: { ...current.analysis, maxCallsPerDay } }))
              }
            />
            <SettingsText
              id="dfp-settings-analysis-token-budget"
              label={t('settingsDailyTokenBudget')}
              type="number"
              min={SETTINGS_NUMBER_RANGES['analysis.dailyTokenBudget'].min}
              max={SETTINGS_NUMBER_RANGES['analysis.dailyTokenBudget'].max}
              value={values.analysis.dailyTokenBudget}
              disabled={locked}
              invalid={invalidNumber === 'analysis.dailyTokenBudget'}
              onChange={(dailyTokenBudget) =>
                edit((current) => ({ ...current, analysis: { ...current.analysis, dailyTokenBudget } }))
              }
            />
          </div>
          <SettingsText
            id="dfp-settings-analysis-local-providers"
            label={t('settingsLocalProviders')}
            hint={t('settingsLocalProvidersHint')}
            value={values.analysis.localProviders}
            disabled={locked}
            onChange={(localProviders) =>
              edit((current) => ({ ...current, analysis: { ...current.analysis, localProviders } }))
            }
          />
          <div className="dfp-settings-subgroup">
            <h4 className="dfp-settings-subgroup-title">{t('settingsEndpointTitle')}</h4>
            <p className="dfp-settings-hint">{t('settingsEndpointHint')}</p>

            {endpointPhase === 'loading' && <p className="dfp-settings-hint">{t('loading')}</p>}

            {endpointPhase === 'error' && (
              <div className="dfp-settings-endpoint-state">
                <div className="dfp-settings-error" role="alert">
                  <span className="dfp-settings-error-title">{t('settingsEndpointLoadFailed')}</span>
                  {endpointFailure !== '' && (
                    <span className="dfp-settings-error-detail">{endpointFailure}</span>
                  )}
                </div>
                <button
                  type="button"
                  className="dfp-settings-button"
                  onClick={() => setEndpointNonce((current) => current + 1)}
                >
                  {t('retry')}
                </button>
              </div>
            )}

            {endpointPhase === 'ready' &&
              endpointView !== undefined &&
              endpointView.credential !== undefined &&
              endpointForm !== undefined && (
                <>
                  <p
                    className={`dfp-settings-endpoint-status${
                      endpointView.endpoint === null ? '' : ' is-direct'
                    }`}
                  >
                    {settingsEndpointModeText(endpointView.endpoint, t)}
                  </p>
                  {endpointView.endpoint !== null && (
                    <p className="dfp-settings-hint">{t('settingsEndpointTakesPrecedence')}</p>
                  )}
                  <p className="dfp-settings-hint">
                    {settingsEndpointCredentialText(endpointView.credential, t)}
                  </p>
                  {endpointView.endpoint !== null && !endpointView.credential.configured && (
                    <p className="dfp-settings-endpoint-warn">{t('settingsEndpointKeyMissingAction')}</p>
                  )}
                  {endpointView.credential.writable === false && (
                    <p className="dfp-settings-endpoint-warn">{t('settingsEndpointReadOnlyAction')}</p>
                  )}
                  <SettingsSelect<SettingsEndpointProvider>
                    id="dfp-settings-endpoint-preset"
                    label={t('settingsEndpointPreset')}
                    value={endpointForm.preset}
                    disabled={endpointDisabled}
                    options={SETTINGS_ENDPOINT_PRESETS.map((preset) => ({
                      value: preset.id,
                      label: t(settingsEndpointPresetLabelKey(preset.id)),
                    }))}
                    onChange={(preset) =>
                      editEndpoint((current) => fillSettingsEndpointPreset(current, preset, t))
                    }
                  />
                  <div className="dfp-settings-grid">
                    <SettingsText
                      id="dfp-settings-endpoint-base-url"
                      label={t('settingsEndpointBaseUrl')}
                      value={endpointForm.baseUrl}
                      disabled={endpointDisabled}
                      placeholder="https://api.deepseek.com"
                      onChange={(baseUrl) =>
                        editEndpoint((current) => ({
                          ...current,
                          baseUrl,
                          preset: settingsEndpointPresetOf(baseUrl),
                        }))
                      }
                    />
                    <SettingsText
                      id="dfp-settings-endpoint-model"
                      label={t('settingsEndpointModel')}
                      value={endpointForm.model}
                      disabled={endpointDisabled}
                      placeholder={endpointPresetModels[0] ?? 'model-id'}
                      list={endpointPresetModels.length === 0 ? undefined : 'dfp-settings-endpoint-models'}
                      hint={t('settingsEndpointModelHint')}
                      onChange={(model) => editEndpoint((current) => ({ ...current, model }))}
                    />
                  </div>
                  <datalist id="dfp-settings-endpoint-models">
                    {endpointPresetModels.map((model) => (
                      <option key={model} value={model} />
                    ))}
                  </datalist>
                  <SettingsText
                    id="dfp-settings-endpoint-label"
                    label={t('settingsEndpointLabel')}
                    value={endpointForm.label}
                    disabled={endpointDisabled}
                    hint={t('settingsEndpointLabelHint')}
                    onChange={(label) => editEndpoint((current) => ({ ...current, label }))}
                  />
                  <SettingsText
                    id="dfp-settings-endpoint-api-key"
                    label={t('settingsEndpointApiKey')}
                    type="password"
                    autoComplete="new-password"
                    value={endpointForm.apiKey}
                    disabled={endpointDisabled}
                    placeholder={settingsEndpointKeyPlaceholder(endpointView.credential, t)}
                    hint={t('settingsEndpointKeyStoreHint')}
                    onChange={(apiKey) => editEndpoint((current) => ({ ...current, apiKey }))}
                  />
                  <div className="dfp-settings-endpoint-actions">
                    <button
                      type="button"
                      className="dfp-settings-save"
                      disabled={endpointDisabled}
                      onClick={() => runEndpointAction('save')}
                    >
                      {endpointPending === 'save'
                        ? t('settingsEndpointSaving')
                        : t('settingsEndpointSave')}
                    </button>
                    <button
                      type="button"
                      className="dfp-settings-button"
                      disabled={endpointDisabled || !endpointView.credential.configured}
                      onClick={() => runEndpointAction('clearKey')}
                    >
                      {endpointPending === 'clearKey'
                        ? t('settingsEndpointWorking')
                        : t('settingsEndpointClearKey')}
                    </button>
                    <button
                      type="button"
                      className="dfp-settings-button"
                      disabled={endpointDisabled || endpointView.endpoint === null}
                      onClick={() => runEndpointAction('useDefault')}
                    >
                      {endpointPending === 'useDefault'
                        ? t('settingsEndpointWorking')
                        : t('settingsEndpointUseDefault')}
                    </button>
                    {endpointSaved && (
                      <span className="dfp-settings-status is-saved" role="status">
                        {t('settingsEndpointSaved')}
                      </span>
                    )}
                    {endpointFailure !== '' && (
                      <span className="dfp-settings-status is-error" role="alert">
                        {endpointFailure}
                      </span>
                    )}
                  </div>
                  <p className="dfp-settings-hint">{t('settingsEndpointCodingPlanHint')}</p>
                  <p className="dfp-settings-hint">{t('settingsEndpointConsentHint')}</p>
                </>
              )}
          </div>
        </SettingsSection>

        <SettingsSection title={t('settingsAutomationTitle')}>
          <SettingsCheck
            id="dfp-settings-automation-enabled"
            label={t('settingsAutomationEnabled')}
            checked={values.automation.enabled}
            disabled={locked}
            onChange={(enabled) =>
              edit((current) => ({ ...current, automation: { ...current.automation, enabled } }))
            }
          />
          <div className="dfp-settings-grid">
            <SettingsText
              id="dfp-settings-automation-daily-at"
              label={t('settingsDailyAt')}
              value={values.automation.dailyAt}
              disabled={locked}
              placeholder="04:00"
              invalid={invalidTime}
              onChange={(dailyAt) =>
                edit((current) => ({ ...current, automation: { ...current.automation, dailyAt } }))
              }
            />
            <SettingsSelect<SettingsWeekdayValue>
              id="dfp-settings-automation-weekly-on"
              label={t('settingsWeeklyOn')}
              value={values.automation.weeklyOn}
              disabled={locked}
              options={weekdayOptions}
              onChange={(weeklyOn) =>
                edit((current) => ({ ...current, automation: { ...current.automation, weeklyOn } }))
              }
            />
            <SettingsText
              id="dfp-settings-automation-catch-up-days"
              label={t('settingsCatchUpDays')}
              type="number"
              min={SETTINGS_NUMBER_RANGES['automation.catchUpDays'].min}
              max={SETTINGS_NUMBER_RANGES['automation.catchUpDays'].max}
              value={values.automation.catchUpDays}
              disabled={locked}
              invalid={invalidNumber === 'automation.catchUpDays'}
              onChange={(catchUpDays) =>
                edit((current) => ({ ...current, automation: { ...current.automation, catchUpDays } }))
              }
            />
          </div>
          <SettingsCheck
            id="dfp-settings-automation-catch-up-start"
            label={t('settingsCatchUpOnStart')}
            checked={values.automation.catchUpOnStart}
            disabled={locked}
            onChange={(catchUpOnStart) =>
              edit((current) => ({ ...current, automation: { ...current.automation, catchUpOnStart } }))
            }
          />
        </SettingsSection>

        <SettingsSection title={t('settingsPanelTitle')} hint={t('settingsPanelHint')}>
          <SettingsCheck
            id="dfp-settings-panel-enabled"
            label={t('settingsPanelEnabled')}
            hint={t('settingsPanelEnabledHint')}
            checked={values.panel.panel}
            disabled={locked}
            onChange={(panel) => edit((current) => ({ ...current, panel: { ...current.panel, panel } }))}
          />
          <SettingsCheck
            id="dfp-settings-panel-edits"
            label={t('settingsEditsEnabled')}
            hint={t('settingsEditsHint')}
            checked={values.panel.edits}
            disabled={locked}
            onChange={(edits) => edit((current) => ({ ...current, panel: { ...current.panel, edits } }))}
          />
          <SettingsCheck
            id="dfp-settings-panel-skills"
            label={t('settingsSkillsEnabled')}
            hint={t('settingsSkillsHint')}
            checked={values.panel.skills}
            disabled={locked}
            onChange={(skills) => edit((current) => ({ ...current, panel: { ...current.panel, skills } }))}
          />
          <SettingsCheck
            id="dfp-settings-panel-icons"
            label={t('settingsIconsEnabled')}
            hint={t('settingsIconsHint')}
            checked={values.panel.icons}
            disabled={locked}
            onChange={(icons) => edit((current) => ({ ...current, panel: { ...current.panel, icons } }))}
          />
          <SettingsCheck
            id="dfp-settings-panel-memory-context"
            label={t('settingsMemoryContextEnabled')}
            hint={t('settingsMemoryContextHint')}
            checked={values.panel.memoryContext}
            disabled={locked}
            onChange={(memoryContext) =>
              edit((current) => ({ ...current, panel: { ...current.panel, memoryContext } }))
            }
          />
        </SettingsSection>

        {formError !== undefined && (
          <p className="dfp-settings-error" role="alert">
            {settingsErrorMessage(formError, t)}
          </p>
        )}

        <div className="dfp-settings-actions">
          <button type="submit" className="dfp-settings-save" disabled={locked}>
            {saving ? t('settingsSaving') : t('settingsSave')}
          </button>
          <button type="button" className="dfp-settings-button" disabled={locked} onClick={reset}>
            {t('settingsReset')}
          </button>
          {status === 'saved' && <span className="dfp-settings-status is-saved">{t('settingsSaved')}</span>}
          {status === 'unchanged' && <span className="dfp-settings-status">{t('settingsNoChanges')}</span>}
          {saveError !== '' && (
            <span className="dfp-settings-status is-error" role="alert">
              {saveError}
            </span>
          )}
        </div>
      </form>
    </div>
  );
}
