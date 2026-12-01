/**
 * The settings view's pure half: seeding the form from the host's resolved
 * model, validating the edited values against the profile schema's ranges,
 * editing the named model rows, and building the partial write the host
 * accepts. The component itself is covered by the typecheck and the bundle
 * build; the decisions live in these helpers.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { SettingsModel } from '../src/client/data.js';
import { EN, ZH } from '../src/client/locale.js';
import {
  buildSettingsPatch,
  cleanSettingsModelRows,
  formatSettingsList,
  parseSettingsList,
  SETTINGS_CONSENTS,
  SETTINGS_DISPLAYS,
  SETTINGS_ERROR_MAX_LENGTH,
  SETTINGS_NUMBER_RANGES,
  SETTINGS_SOURCES,
  SETTINGS_VIDEO_DEFAULTS,
  SETTINGS_WEEKDAYS,
  settingsErrorMessage,
  settingsFieldLabelKey,
  settingsFormValues,
  settingsPatchIsEmpty,
  truncateSettingsError,
} from '../src/client/settings.js';
import type { SettingsFormValues, SettingsModelRow, SettingsNumberField } from '../src/client/settings.js';

/** One named model the base model carries when a case needs list mode. */
const NAMED_MODELS = [{ id: 'fast', provider: 'acme', model: 'acme-fast', label: 'Fast' }];

/**
 * A resolved settings model with every field filled, so each case overrides
 * only what it is about. The base is the profile's safe default: everything
 * conservative, analysis off by consent, and no named models.
 */
function settingsModel(fields: {
  source?: SettingsModel['source'];
  capture?: Partial<SettingsModel['capture']>;
  analysis?: Partial<SettingsModel['analysis']>;
  automation?: Partial<SettingsModel['automation']>;
  panel?: Partial<SettingsModel['panel']>;
} = {}): SettingsModel {
  return {
    source: fields.source ?? 'dayflow',
    capture: {
      enabled: false,
      intervalSeconds: 45,
      idleSeconds: 120,
      maxFramesPerDay: 1200,
      keepFramesDays: 0,
      pauseApps: ['com.apple.Safari'],
      displays: 'main',
      video_enabled: true,
      video_segment_seconds: 60,
      video_fps: 2,
      video_keep_days: 7,
      ...fields.capture,
    },
    analysis: {
      enabled: true,
      consent: 'none',
      provider: '',
      model: '',
      models: [],
      windowMinutes: 10,
      framesPerWindow: 3,
      maxCallsPerDay: 120,
      dailyTokenBudget: 200_000,
      localProviders: [],
      ...fields.analysis,
    },
    automation: {
      enabled: true,
      dailyAt: '04:00',
      weeklyOn: 'monday',
      catchUpOnStart: true,
      catchUpDays: 2,
      ...fields.automation,
    },
    panel: {
      panel: true,
      edits: true,
      skills: true,
      icons: true,
      memoryContext: true,
      ...fields.panel,
    },
  };
}

/** The seeded form of the base model; each case clones and edits it. */
function baseForm(): SettingsFormValues {
  return settingsFormValues(settingsModel());
}

/** A deep copy of a form, so a case never mutates the fixture it shares. */
function cloneForm(values: SettingsFormValues): SettingsFormValues {
  return JSON.parse(JSON.stringify(values)) as SettingsFormValues;
}

/** A model row with the fields a case needs. */
function modelRow(fields: Partial<SettingsModelRow>): SettingsModelRow {
  return { id: '', provider: '', model: '', label: '', ...fields };
}

/** A translator over one dictionary that fills `{name}` placeholders. */
function translator(
  dictionary: Record<string, string>,
): (key: string, params?: Record<string, string | number>) => string {
  return (key, params) => {
    const template = dictionary[key] ?? key;
    if (params === undefined) return template;
    return template.replace(/\{(\w+)\}/g, (placeholder, name: string) => {
      const value = params[name];
      return value === undefined ? placeholder : String(value);
    });
  };
}

const enT = translator(EN);
const zhT = translator(ZH);

test('the form seeds from the resolved model without changing a value', () => {
  assert.deepEqual(baseForm(), {
    source: 'dayflow',
    capture: {
      enabled: false,
      intervalSeconds: '45',
      idleSeconds: '120',
      maxFramesPerDay: '1200',
      keepFramesDays: '0',
      pauseApps: 'com.apple.Safari',
      displays: 'main',
      videoEnabled: true,
      videoSegmentSeconds: '60',
      videoFps: '2',
      videoKeepDays: '7',
    },
    analysis: {
      enabled: true,
      consent: 'none',
      provider: '',
      model: '',
      models: [],
      windowMinutes: '10',
      framesPerWindow: '3',
      maxCallsPerDay: '120',
      dailyTokenBudget: '200000',
      localProviders: '',
    },
    automation: {
      enabled: true,
      dailyAt: '04:00',
      weeklyOn: 'monday',
      catchUpOnStart: true,
      catchUpDays: '2',
    },
    panel: {
      panel: true,
      edits: true,
      skills: true,
      icons: true,
      memoryContext: true,
    },
  });

  // A named list seeds read-only rows, with the resolved pair still carried.
  const named = settingsFormValues(
    settingsModel({ analysis: { provider: 'acme', model: 'acme-fast', models: NAMED_MODELS } }),
  );
  assert.deepEqual(named.analysis.models, [{ id: 'fast', provider: 'acme', model: 'acme-fast', label: 'Fast' }]);
  assert.equal(named.analysis.provider, 'acme');
  assert.equal(named.analysis.model, 'acme-fast');

  // A label-less entry opens as a blank label, so the field never shows "undefined".
  const unlabelled = settingsFormValues(
    settingsModel({ analysis: { models: [{ id: 'slow', provider: 'acme', model: 'acme-slow' }] } }),
  );
  assert.deepEqual(unlabelled.analysis.models, [{ id: 'slow', provider: 'acme', model: 'acme-slow', label: '' }]);
});

test('the video fields seed from the model and fall back to the profile defaults', () => {
  const explicit = settingsFormValues(
    settingsModel({
      capture: { video_enabled: false, video_segment_seconds: 120, video_fps: 5, video_keep_days: 30 },
    }),
  );
  assert.equal(explicit.capture.videoEnabled, false);
  assert.equal(explicit.capture.videoSegmentSeconds, '120');
  assert.equal(explicit.capture.videoFps, '5');
  assert.equal(explicit.capture.videoKeepDays, '30');

  // A payload written before the video line has none of the four fields; the
  // form opens on the values src/config.ts resolves rather than blanks.
  const bare = settingsModel();
  delete bare.capture.video_enabled;
  delete bare.capture.video_segment_seconds;
  delete bare.capture.video_fps;
  delete bare.capture.video_keep_days;
  const seeded = settingsFormValues(bare);
  assert.equal(seeded.capture.videoEnabled, SETTINGS_VIDEO_DEFAULTS.videoEnabled);
  assert.equal(seeded.capture.videoSegmentSeconds, String(SETTINGS_VIDEO_DEFAULTS.videoSegmentSeconds));
  assert.equal(seeded.capture.videoFps, String(SETTINGS_VIDEO_DEFAULTS.videoFps));
  assert.equal(seeded.capture.videoKeepDays, String(SETTINGS_VIDEO_DEFAULTS.videoKeepDays));
  // The defaults are the values the plan and src/config.ts name.
  assert.deepEqual(SETTINGS_VIDEO_DEFAULTS, {
    videoEnabled: true,
    videoSegmentSeconds: 60,
    videoFps: 2,
    videoKeepDays: 7,
  });
});

test('the video fields travel as snake_case capture keys, only when changed', () => {
  const initial = baseForm();

  // Whitespace is normalisation, not a change.
  const unchanged = cloneForm(initial);
  unchanged.capture.videoSegmentSeconds = ' 60 ';
  unchanged.capture.videoFps = '2';
  unchanged.capture.videoKeepDays = '7';
  assert.deepEqual(buildSettingsPatch(unchanged, initial), { ok: true, patch: {} });

  const disabled = cloneForm(initial);
  disabled.capture.videoEnabled = false;
  assert.deepEqual(buildSettingsPatch(disabled, initial), {
    ok: true,
    patch: { capture: { video_enabled: false } },
  });

  const numbers = cloneForm(initial);
  numbers.capture.videoSegmentSeconds = '120';
  numbers.capture.videoFps = '5';
  numbers.capture.videoKeepDays = '30';
  const numbersResult = buildSettingsPatch(numbers, initial);
  assert.ok(numbersResult.ok);
  assert.deepEqual(numbersResult.patch, {
    capture: { video_segment_seconds: 120, video_fps: 5, video_keep_days: 30 },
  });
  // The panel never sends a raw profile key; the host maps the wire names onto
  // `capture.videoEnabled` and the other camelCase profile keys.
  const sent = numbersResult.patch.capture ?? {};
  assert.equal('videoSegmentSeconds' in sent, false);
  assert.equal('videoFps' in sent, false);
  assert.equal('videoKeepDays' in sent, false);
  assert.equal('videoEnabled' in sent, false);

  const allFour = cloneForm(initial);
  allFour.capture.videoEnabled = false;
  allFour.capture.videoSegmentSeconds = '30';
  allFour.capture.videoFps = '1';
  allFour.capture.videoKeepDays = '0';
  const allResult = buildSettingsPatch(allFour, initial);
  assert.ok(allResult.ok);
  assert.deepEqual(allResult.patch, {
    capture: {
      video_enabled: false,
      video_segment_seconds: 30,
      video_fps: 1,
      video_keep_days: 0,
    },
  });
});

test('the video ranges match the profile and are named in both languages', () => {
  assert.deepEqual(SETTINGS_NUMBER_RANGES['capture.videoSegmentSeconds'], { min: 10, max: 600 });
  assert.deepEqual(SETTINGS_NUMBER_RANGES['capture.videoFps'], { min: 1, max: 15 });
  assert.deepEqual(SETTINGS_NUMBER_RANGES['capture.videoKeepDays'], { min: 0, max: 90 });
  assert.equal(settingsFieldLabelKey('capture.videoSegmentSeconds'), 'settingsVideoSegmentSeconds');
  assert.equal(settingsFieldLabelKey('capture.videoFps'), 'settingsVideoFps');
  assert.equal(settingsFieldLabelKey('capture.videoKeepDays'), 'settingsVideoKeepDays');

  const initial = baseForm();
  const invalid: readonly [SettingsNumberField, readonly string[]][] = [
    ['capture.videoSegmentSeconds', ['9', '601', '60.5']],
    ['capture.videoFps', ['0', '16', '-1']],
    ['capture.videoKeepDays', ['-1', '91', '']],
  ];
  for (const [field, raws] of invalid) {
    for (const raw of raws) {
      const values = cloneForm(initial);
      if (field === 'capture.videoSegmentSeconds') values.capture.videoSegmentSeconds = raw;
      else if (field === 'capture.videoFps') values.capture.videoFps = raw;
      else values.capture.videoKeepDays = raw;
      const result = buildSettingsPatch(values, initial);
      assert.equal(result.ok, false, `${field} accepted ${JSON.stringify(raw)}`);
      if (result.ok) continue;
      assert.deepEqual(result.error, {
        kind: 'number',
        field,
        min: SETTINGS_NUMBER_RANGES[field].min,
        max: SETTINGS_NUMBER_RANGES[field].max,
      });
    }
  }

  // The boundary values are valid, including video_keep_days = 0.
  const lower = cloneForm(initial);
  lower.capture.videoSegmentSeconds = '10';
  lower.capture.videoFps = '1';
  lower.capture.videoKeepDays = '0';
  assert.ok(buildSettingsPatch(lower, initial).ok);
  const upper = cloneForm(initial);
  upper.capture.videoSegmentSeconds = '600';
  upper.capture.videoFps = '15';
  upper.capture.videoKeepDays = '90';
  assert.ok(buildSettingsPatch(upper, initial).ok);

  // Each new field's label exists in both dictionaries, so the range error can
  // name it instead of printing a key.
  for (const field of ['capture.videoSegmentSeconds', 'capture.videoFps', 'capture.videoKeepDays'] as const) {
    const key = settingsFieldLabelKey(field);
    assert.ok((EN[key] ?? '').length > 0, `English copy for ${key} is not empty`);
    assert.ok((ZH[key] ?? '').length > 0, `Chinese copy for ${key} is not empty`);
    assert.doesNotMatch(EN[key] ?? '', /\{\w+\}/);
    assert.doesNotMatch(ZH[key] ?? '', /\{\w+\}/);
  }
  assert.equal(
    settingsErrorMessage({ kind: 'number', field: 'capture.videoFps', min: 1, max: 15 }, enT),
    'Video frames per second must be a whole number from 1 to 15.',
  );
});

test('the comma-separated fields clean like the host normalises them', () => {
  assert.deepEqual(parseSettingsList(''), []);
  assert.deepEqual(parseSettingsList('  , \n '), []);
  assert.deepEqual(parseSettingsList('com.a, com.b\ncom.c'), ['com.a', 'com.b', 'com.c']);
  assert.deepEqual(parseSettingsList(' com.a , com.a ,'), ['com.a']);
  // De-duplication is exact: the host keeps two case variants as two entries.
  assert.deepEqual(parseSettingsList('Com.a, com.a'), ['Com.a', 'com.a']);
  assert.equal(formatSettingsList([]), '');
  assert.equal(formatSettingsList(['com.a', 'com.b']), 'com.a, com.b');
});

test('the model rows clean, require their ids and pair, and drop blank rows', () => {
  assert.deepEqual(cleanSettingsModelRows([]), { ok: true, models: [] });
  // An add row the user opened and left empty is not an error.
  assert.deepEqual(cleanSettingsModelRows([modelRow({ id: ' ', label: ' ' })]), { ok: true, models: [] });

  // Trimming covers every field, and a blank label disappears from the write.
  assert.deepEqual(
    cleanSettingsModelRows([modelRow({ id: ' fast ', provider: ' acme ', model: ' acme-fast ', label: '  ' })]),
    { ok: true, models: [{ id: 'fast', provider: 'acme', model: 'acme-fast' }] },
  );
  assert.deepEqual(
    cleanSettingsModelRows([modelRow({ id: 'fast', provider: 'acme', model: 'acme-fast', label: ' Fast ' })]),
    { ok: true, models: [{ id: 'fast', provider: 'acme', model: 'acme-fast', label: 'Fast' }] },
  );

  assert.deepEqual(cleanSettingsModelRows([modelRow({ id: 'fast', model: 'm' })]), {
    ok: false,
    error: { kind: 'modelRequired', index: 0 },
  });
  assert.deepEqual(
    cleanSettingsModelRows([
      modelRow({ id: 'fast', provider: 'acme', model: 'm' }),
      modelRow({ id: 'FAST ', provider: 'acme', model: 'n' }),
    ]),
    { ok: false, error: { kind: 'modelDuplicate', index: 1, id: 'FAST' } },
  );
  // A blank row before a bad row does not shift the reported index.
  assert.deepEqual(
    cleanSettingsModelRows([modelRow({}), modelRow({ id: 'x', provider: 'acme' })]),
    { ok: false, error: { kind: 'modelRequired', index: 1 } },
  );
});

test('an unchanged form builds an empty patch, so a save writes nothing', () => {
  const initial = baseForm();
  const result = buildSettingsPatch(cloneForm(initial), initial);
  assert.deepEqual(result, { ok: true, patch: {} });
  assert.ok(result.ok && settingsPatchIsEmpty(result.patch));

  // Whitespace and list formatting are normalisation, not a change.
  const spaced = cloneForm(initial);
  spaced.capture.intervalSeconds = ' 45 ';
  spaced.capture.pauseApps = ' com.apple.Safari , ';
  spaced.analysis.windowMinutes = '10\n';
  const spacedResult = buildSettingsPatch(spaced, initial);
  assert.ok(spacedResult.ok);
  assert.deepEqual(spacedResult.patch, {});
  assert.equal(settingsPatchIsEmpty(spacedResult.patch), true);
});

test('the patch carries only the fields that differ from the snapshot', () => {
  const initial = baseForm();
  const changed = cloneForm(initial);
  changed.source = 'owned';
  changed.capture.intervalSeconds = '60';
  changed.capture.pauseApps = 'com.a, com.b\ncom.a';
  changed.capture.displays = 'all';
  changed.panel.icons = false;
  changed.automation.weeklyOn = 'friday';
  changed.automation.catchUpOnStart = false;
  const result = buildSettingsPatch(changed, initial);
  assert.ok(result.ok);
  assert.deepEqual(result.patch, {
    source: 'owned',
    capture: { intervalSeconds: 60, pauseApps: ['com.a', 'com.b'], displays: 'all' },
    automation: { weeklyOn: 'friday', catchUpOnStart: false },
    panel: { icons: false },
  });
});

test('a named model list owns the provider/model pair', () => {
  // Adding the first entry to a legacy profile clears the pair the list replaces.
  const initial = baseForm();
  const withModels = cloneForm(initial);
  withModels.analysis.models = [modelRow({ id: 'fast', provider: 'acme', model: 'acme-fast' })];
  const added = buildSettingsPatch(withModels, initial);
  assert.ok(added.ok);
  assert.deepEqual(added.patch.analysis, {
    models: [{ id: 'fast', provider: 'acme', model: 'acme-fast' }],
    provider: '',
    model: '',
  });

  // An unchanged list keeps its selector in the profile, so no pair travels.
  const listInitial = settingsFormValues(
    settingsModel({ analysis: { provider: 'acme', model: 'acme-fast', models: NAMED_MODELS } }),
  );
  const listUnchanged = buildSettingsPatch(cloneForm(listInitial), listInitial);
  assert.deepEqual(listUnchanged, { ok: true, patch: {} });

  // Editing a row rewrites the list and pins the selector to the active entry,
  // so the profile cannot keep a selector the edit invalidated.
  const renamed = cloneForm(listInitial);
  renamed.analysis.models = [{ ...renamed.analysis.models[0]!, label: 'Faster' }];
  const renamedResult = buildSettingsPatch(renamed, listInitial);
  assert.ok(renamedResult.ok);
  assert.deepEqual(renamedResult.patch.analysis, {
    models: [{ id: 'fast', provider: 'acme', model: 'acme-fast', label: 'Faster' }],
    model: 'fast',
  });

  // Removing the active entry moves the selector to the first remaining one.
  const twoModels = settingsFormValues(
    settingsModel({
      analysis: {
        provider: 'beta',
        model: 'beta-1',
        models: [
          { id: 'alpha', provider: 'alpha', model: 'a1' },
          { id: 'beta', provider: 'beta', model: 'beta-1' },
        ],
      },
    }),
  );
  const removedActive = cloneForm(twoModels);
  removedActive.analysis.models = removedActive.analysis.models.filter((row) => row.id !== 'beta');
  const removedActiveResult = buildSettingsPatch(removedActive, twoModels);
  assert.ok(removedActiveResult.ok);
  assert.deepEqual(removedActiveResult.patch.analysis, {
    models: [{ id: 'alpha', provider: 'alpha', model: 'a1' }],
    model: '',
  });

  // Deleting the last row returns the profile to the legacy pair the form shows.
  const emptied = cloneForm(listInitial);
  emptied.analysis.models = [];
  const emptiedResult = buildSettingsPatch(emptied, listInitial);
  assert.ok(emptiedResult.ok);
  assert.deepEqual(emptiedResult.patch.analysis, { models: [], provider: 'acme', model: 'acme-fast' });
});

test('the legacy provider/model pair travels only when it changed', () => {
  const model = settingsModel({ analysis: { provider: 'acme', model: 'acme-fast' } });
  const initial = settingsFormValues(model);

  const unchanged = cloneForm(initial);
  unchanged.analysis.provider = ' acme ';
  unchanged.analysis.model = ' acme-fast ';
  assert.deepEqual(buildSettingsPatch(unchanged, initial), { ok: true, patch: {} });

  const changed = cloneForm(initial);
  changed.analysis.provider = 'other';
  changed.analysis.model = 'other-model';
  const result = buildSettingsPatch(changed, initial);
  assert.ok(result.ok);
  assert.deepEqual(result.patch.analysis, { provider: 'other', model: 'other-model' });
});

test('every number field rejects a value outside the profile range', () => {
  const initial = baseForm();
  const setValue = (values: SettingsFormValues, field: SettingsNumberField, raw: string): void => {
    switch (field) {
      case 'capture.intervalSeconds':
        values.capture.intervalSeconds = raw;
        return;
      case 'capture.idleSeconds':
        values.capture.idleSeconds = raw;
        return;
      case 'capture.maxFramesPerDay':
        values.capture.maxFramesPerDay = raw;
        return;
      case 'capture.keepFramesDays':
        values.capture.keepFramesDays = raw;
        return;
      case 'capture.videoSegmentSeconds':
        values.capture.videoSegmentSeconds = raw;
        return;
      case 'capture.videoFps':
        values.capture.videoFps = raw;
        return;
      case 'capture.videoKeepDays':
        values.capture.videoKeepDays = raw;
        return;
      case 'analysis.windowMinutes':
        values.analysis.windowMinutes = raw;
        return;
      case 'analysis.framesPerWindow':
        values.analysis.framesPerWindow = raw;
        return;
      case 'analysis.maxCallsPerDay':
        values.analysis.maxCallsPerDay = raw;
        return;
      case 'analysis.dailyTokenBudget':
        values.analysis.dailyTokenBudget = raw;
        return;
      case 'automation.catchUpDays':
        values.automation.catchUpDays = raw;
        return;
    }
  };

  const cases: readonly { field: SettingsNumberField; raws: readonly string[] }[] = [
    { field: 'capture.intervalSeconds', raws: ['', '4', '601', '45.5', '-5'] },
    { field: 'capture.idleSeconds', raws: ['-1', '3601'] },
    { field: 'capture.maxFramesPerDay', raws: ['0', '10001'] },
    { field: 'capture.keepFramesDays', raws: ['-1', '31'] },
    { field: 'capture.videoSegmentSeconds', raws: ['9', '601'] },
    { field: 'capture.videoFps', raws: ['0', '16'] },
    { field: 'capture.videoKeepDays', raws: ['-1', '91'] },
    { field: 'analysis.windowMinutes', raws: ['0', '61'] },
    { field: 'analysis.framesPerWindow', raws: ['0', '6'] },
    { field: 'analysis.maxCallsPerDay', raws: ['0', '1001'] },
    { field: 'analysis.dailyTokenBudget', raws: ['999', '2000001'] },
    { field: 'automation.catchUpDays', raws: ['0', '31'] },
  ];

  for (const entry of cases) {
    for (const raw of entry.raws) {
      const values = cloneForm(initial);
      setValue(values, entry.field, raw);
      const result = buildSettingsPatch(values, initial);
      assert.equal(result.ok, false, `${entry.field} accepted ${JSON.stringify(raw)}`);
      if (result.ok) continue;
      assert.deepEqual(result.error, {
        kind: 'number',
        field: entry.field,
        min: SETTINGS_NUMBER_RANGES[entry.field].min,
        max: SETTINGS_NUMBER_RANGES[entry.field].max,
      });
    }
  }

  // The boundary values are valid.
  const bounds = cloneForm(initial);
  bounds.capture.intervalSeconds = '5';
  bounds.capture.idleSeconds = '0';
  bounds.capture.maxFramesPerDay = '10000';
  bounds.capture.keepFramesDays = '30';
  bounds.capture.videoSegmentSeconds = '600';
  bounds.capture.videoFps = '15';
  bounds.capture.videoKeepDays = '90';
  bounds.analysis.windowMinutes = '1';
  bounds.analysis.framesPerWindow = '5';
  bounds.analysis.maxCallsPerDay = '1';
  bounds.analysis.dailyTokenBudget = '1000';
  bounds.automation.catchUpDays = '30';
  assert.ok(buildSettingsPatch(bounds, initial).ok);
});

test('every enum value the form offers round-trips into the patch', () => {
  const initial = baseForm();

  for (const source of SETTINGS_SOURCES) {
    const values = cloneForm(initial);
    values.source = source;
    const result = buildSettingsPatch(values, initial);
    assert.ok(result.ok);
    assert.deepEqual(result.patch, source === initial.source ? {} : { source });
  }

  for (const consent of SETTINGS_CONSENTS) {
    const values = cloneForm(initial);
    values.analysis.consent = consent;
    const result = buildSettingsPatch(values, initial);
    assert.ok(result.ok);
    assert.equal(result.patch.analysis?.consent, consent === initial.analysis.consent ? undefined : consent);
  }

  for (const displays of SETTINGS_DISPLAYS) {
    const values = cloneForm(initial);
    values.capture.displays = displays;
    const result = buildSettingsPatch(values, initial);
    assert.ok(result.ok);
    assert.equal(result.patch.capture?.displays, displays === initial.capture.displays ? undefined : displays);
  }

  for (const weeklyOn of SETTINGS_WEEKDAYS) {
    const values = cloneForm(initial);
    values.automation.weeklyOn = weeklyOn;
    const result = buildSettingsPatch(values, initial);
    assert.ok(result.ok);
    assert.equal(
      result.patch.automation?.weeklyOn,
      weeklyOn === initial.automation.weeklyOn ? undefined : weeklyOn,
    );
  }

  // The lists name every accepted value exactly once, in display order.
  assert.deepEqual([...SETTINGS_SOURCES], ['dayflow', 'owned']);
  assert.deepEqual([...SETTINGS_DISPLAYS], ['main', 'all']);
  assert.deepEqual([...SETTINGS_CONSENTS], ['none', 'cloud', 'local']);
  assert.equal(SETTINGS_WEEKDAYS.length, 7);
  assert.equal(new Set(SETTINGS_WEEKDAYS).size, 7);
});

test('the day close time must be a local HH:MM time', () => {
  const initial = baseForm();
  for (const raw of ['4:00', '24:00', '04:60', '04:00:00', '', 'noon']) {
    const values = cloneForm(initial);
    values.automation.dailyAt = raw;
    const result = buildSettingsPatch(values, initial);
    assert.equal(result.ok, false, `accepted ${JSON.stringify(raw)}`);
    if (result.ok) continue;
    assert.deepEqual(result.error, { kind: 'time', field: 'automation.dailyAt' });
  }

  const valid = cloneForm(initial);
  valid.automation.dailyAt = ' 23:59 ';
  const result = buildSettingsPatch(valid, initial);
  assert.ok(result.ok);
  assert.deepEqual(result.patch.automation, { dailyAt: '23:59' });
});

test('a bad model row surfaces before the time check and after the ranges', () => {
  const initial = baseForm();

  // Capture ranges come first: a broken interval wins over a broken model row.
  const rangesFirst = cloneForm(initial);
  rangesFirst.capture.intervalSeconds = '0';
  rangesFirst.analysis.models = [modelRow({ id: 'x' })];
  const rangeResult = buildSettingsPatch(rangesFirst, initial);
  assert.ok(!rangeResult.ok);
  assert.equal(rangeResult.error.kind, 'number');

  // A model row is reported before a bad close time.
  const modelsFirst = cloneForm(initial);
  modelsFirst.analysis.models = [modelRow({ id: 'x' })];
  modelsFirst.automation.dailyAt = '4:00';
  const modelResult = buildSettingsPatch(modelsFirst, initial);
  assert.ok(!modelResult.ok);
  assert.equal(modelResult.error.kind, 'modelRequired');
});

test('a host failure is shortened to one line', () => {
  assert.equal(truncateSettingsError('  save failed  '), 'save failed');
  assert.equal(truncateSettingsError(''), '');
  assert.equal(truncateSettingsError('abcdefgh', 5), 'abcde…');
  assert.equal(truncateSettingsError('abc', 0), '…');
  const long = 'x'.repeat(SETTINGS_ERROR_MAX_LENGTH + 20);
  const shortened = truncateSettingsError(long);
  assert.equal(shortened.length, SETTINGS_ERROR_MAX_LENGTH + 1);
  assert.ok(shortened.endsWith('…'));
  assert.equal(truncateSettingsError('x'.repeat(SETTINGS_ERROR_MAX_LENGTH)), 'x'.repeat(SETTINGS_ERROR_MAX_LENGTH));
});

test('every form error renders its copy in both languages', () => {
  // The range error names the field and its bounds; a translated label has no
  // placeholder left in it, so each message is its own complete sentence.
  assert.equal(settingsFieldLabelKey('capture.intervalSeconds'), 'settingsIntervalSeconds');
  assert.equal(
    settingsErrorMessage({ kind: 'number', field: 'capture.intervalSeconds', min: 5, max: 600 }, enT),
    'Interval (seconds) must be a whole number from 5 to 600.',
  );
  assert.equal(
    settingsErrorMessage({ kind: 'number', field: 'capture.intervalSeconds', min: 5, max: 600 }, zhT),
    '间隔（秒） 必须是 5 到 600 的整数。',
  );
  assert.equal(
    settingsErrorMessage({ kind: 'time', field: 'automation.dailyAt' }, enT),
    'Day close time (HH:MM) must be a local time as HH:MM.',
  );
  assert.equal(
    settingsErrorMessage({ kind: 'time', field: 'automation.dailyAt' }, zhT),
    '日收盘时间（HH:MM） 必须是 HH:MM 格式的本地时间。',
  );
  assert.equal(
    settingsErrorMessage({ kind: 'modelRequired', index: 1 }, enT),
    'Model row 2: id, provider, and model are required.',
  );
  assert.equal(
    settingsErrorMessage({ kind: 'modelRequired', index: 1 }, zhT),
    '模型第 2 行：id、provider、model 不能为空。',
  );
  assert.equal(
    settingsErrorMessage({ kind: 'modelDuplicate', index: 0, id: 'fast' }, enT),
    'Model row 1: id "fast" is already used.',
  );
  assert.equal(
    settingsErrorMessage({ kind: 'modelDuplicate', index: 0, id: 'fast' }, zhT),
    '模型第 1 行：id“fast”重复。',
  );

  // Each label the range error can name actually exists in both dictionaries.
  for (const field of Object.keys(SETTINGS_NUMBER_RANGES) as SettingsNumberField[]) {
    const key = settingsFieldLabelKey(field);
    assert.ok((EN[key] ?? '').length > 0, `English copy for ${key} is not empty`);
    assert.ok((ZH[key] ?? '').length > 0, `Chinese copy for ${key} is not empty`);
  }
});
