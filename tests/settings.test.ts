/**
 * The panel's Settings view, host half: the resolved-configuration projection,
 * the validated patch, the deep merge into the raw profile config, and the one
 * exact Fetch route that serves the snapshot and saves a patch.
 *
 * No database is opened: the projection reads the resolved configuration only,
 * and the write is exercised through a fake profile host whose config editor
 * records the merged result.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { resolveConfig } from '../src/config.js';
import { DayflowError } from '../src/errors.js';
import { PANEL_SETTINGS_PATH } from '../src/panel-contract.js';
import type { PanelSettingsModel, PanelSettingsPatch } from '../src/panel-contract.js';
import { registerPanelRoutes } from '../src/panel.js';
import type { PanelRouteOptions } from '../src/panel.js';
import {
  SETTINGS_UNAVAILABLE_TEXT,
  buildPanelSettings,
  mergePanelSettingsPatch,
  parsePanelSettingsPatch,
  settingsWritable,
  writePanelSettings,
} from '../src/settings.js';
import type { PanelSettingsConfigurableHost } from '../src/settings.js';
import { makeRuntime } from './helpers.js';

/** One registered Fetch route, as the fake connection records it. */
interface RegisteredRoute {
  path: string;
  methods: readonly string[];
  requestBody: string;
  fetch: (request: Request) => Promise<Response>;
}

/** A cordis-shaped host whose only connection member is the Fetch registry. */
function fakeHost(
  runtime: ReturnType<typeof makeRuntime>,
  options: PanelRouteOptions = {},
): Map<string, RegisteredRoute> {
  const routes = new Map<string, RegisteredRoute>();
  const ctx = {
    effect: (effect: () => (() => void) | void) => effect(),
    inject: (_deps: readonly string[], callback: (connected: unknown) => void) => {
      callback({
        connection: {
          fetch: {
            register: (route: RegisteredRoute) => {
              routes.set(route.path, route);
              return async () => {};
            },
          },
        },
      });
    },
  };
  registerPanelRoutes(ctx as never, runtime, options);
  return routes;
}

/** GET the settings route the way the Settings view mounts it. */
async function getSettings(routes: Map<string, RegisteredRoute>): Promise<Response> {
  const route = routes.get(PANEL_SETTINGS_PATH);
  assert.ok(route, `route ${PANEL_SETTINGS_PATH} is not registered`);
  return route.fetch(new Request(`http://127.0.0.1${PANEL_SETTINGS_PATH}`));
}

/** POST one body to the settings route the way the Settings view saves. */
async function postSettings(routes: Map<string, RegisteredRoute>, body: unknown): Promise<Response> {
  const route = routes.get(PANEL_SETTINGS_PATH);
  assert.ok(route, `route ${PANEL_SETTINGS_PATH} is not registered`);
  return route.fetch(
    new Request(`http://127.0.0.1${PANEL_SETTINGS_PATH}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: typeof body === 'string' ? body : JSON.stringify(body),
    }),
  );
}

/** A runtime built from a full configuration, with the fixture's preferences. */
function runtimeFor(config: Parameters<typeof resolveConfig>[0]): ReturnType<typeof makeRuntime> {
  return { ...makeRuntime('/nonexistent/dayflow/chunks.sqlite'), config: resolveConfig(config) };
}

/**
 * A fake composition host: a config editor that records one merged edit and,
 * optionally, this plugin's loader entry.
 */
function fakeProfileHost(
  current: Record<string, unknown>,
  options: { editor?: boolean; entry?: boolean } = {},
): {
  host: PanelSettingsConfigurableHost;
  edits: { entry: unknown; config: Record<string, unknown> }[];
  entry: { id: string };
} {
  const entry = { id: 'dayflow-settings-test' };
  const edits: { entry: unknown; config: Record<string, unknown> }[] = [];
  const host: PanelSettingsConfigurableHost = {
    get: (service) =>
      service === 'configEditor' && options.editor !== false
        ? {
            edit: async (
              target: unknown,
              change: (value: Record<string, unknown>) => Record<string, unknown>,
            ) => {
              edits.push({ entry: target, config: change(current) });
            },
          }
        : undefined,
  };
  if (options.entry !== false) host.fiber = { entry };
  return { host, edits, entry };
}

/** Assert a value is rejected as invalid input with a readable message. */
function rejectsInvalid(value: unknown, pattern: RegExp): void {
  assert.throws(
    () => parsePanelSettingsPatch(value),
    (error: unknown) =>
      error instanceof DayflowError &&
      error.code === 'invalid_input' &&
      pattern.test(error.message),
  );
}

test('the settings model projects the resolved defaults', () => {
  const runtime = runtimeFor({ databasePath: '/nonexistent/dayflow/chunks.sqlite' });
  const model = buildPanelSettings(runtime);

  assert.deepEqual(model, {
    source: 'dayflow',
    capture: {
      enabled: false,
      intervalSeconds: 45,
      idleSeconds: 120,
      maxFramesPerDay: 1200,
      keepFramesDays: 0,
      pauseApps: [],
      displays: 'main',
      video_enabled: true,
      video_segment_seconds: 60,
      video_fps: 2,
      video_keep_days: 7,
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
    },
    automation: {
      enabled: true,
      dailyAt: '04:00',
      weeklyOn: 'monday',
      catchUpOnStart: true,
      catchUpDays: 2,
    },
    panel: {
      panel: true,
      edits: true,
      skills: true,
      icons: true,
      memoryContext: true,
    },
  } satisfies PanelSettingsModel);
});

test('the settings model projects every configured value, named model included', () => {
  const runtime = runtimeFor({
    databasePath: '/nonexistent/dayflow/chunks.sqlite',
    source: 'owned',
    journalPath: '/nonexistent/dayflow/journal.sqlite',
    capture: {
      enabled: true,
      intervalSeconds: 60,
      idleSeconds: 300,
      maxFramesPerDay: 500,
      keepFramesDays: 7,
      pauseApps: ['Slack'],
      displays: 'all',
    },
    analysis: {
      consent: 'local',
      localProviders: ['Ollama'],
      models: [{ id: 'fast', provider: 'ollama', model: 'qwen3:8b', label: 'Fast' }],
      windowMinutes: 20,
      framesPerWindow: 2,
      maxCallsPerDay: 40,
      dailyTokenBudget: 50_000,
    },
    automation: {
      enabled: false,
      dailyAt: '05:30',
      weeklyOn: 'friday',
      catchUpOnStart: false,
      catchUpDays: 7,
    },
    panel: false,
    edits: false,
    skills: false,
    icons: false,
    memoryContext: false,
  });
  const model = buildPanelSettings(runtime);

  assert.equal(model.source, 'owned');
  assert.deepEqual(model.capture, {
    enabled: true,
    intervalSeconds: 60,
    idleSeconds: 300,
    maxFramesPerDay: 500,
    keepFramesDays: 7,
    pauseApps: ['Slack'],
    displays: 'all',
    // The video keys resolve from the profile defaults when the profile does
    // not name them, so the form always shows a usable value.
    video_enabled: true,
    video_segment_seconds: 60,
    video_fps: 2,
    video_keep_days: 7,
  });
  assert.deepEqual(model.analysis, {
    enabled: true,
    consent: 'local',
    // A non-empty named list makes its selected entry the effective pair.
    provider: 'ollama',
    model: 'qwen3:8b',
    models: [{ id: 'fast', provider: 'ollama', model: 'qwen3:8b', label: 'Fast' }],
    windowMinutes: 20,
    framesPerWindow: 2,
    maxCallsPerDay: 40,
    dailyTokenBudget: 50_000,
    localProviders: ['Ollama'],
  });
  assert.deepEqual(model.automation, {
    enabled: false,
    dailyAt: '05:30',
    weeklyOn: 'friday',
    catchUpOnStart: false,
    catchUpDays: 7,
  });
  assert.deepEqual(model.panel, {
    panel: false,
    edits: false,
    skills: false,
    icons: false,
    memoryContext: false,
  });
});

test('the projector copies profile lists instead of sharing them', () => {
  const runtime = runtimeFor({
    databasePath: '/nonexistent/dayflow/chunks.sqlite',
    capture: { pauseApps: ['Slack'] },
    analysis: { localProviders: ['ollama'] },
  });
  const model = buildPanelSettings(runtime);
  model.capture.pauseApps.push('Xcode');
  assert.deepEqual(runtime.config.capture.pauseApps, ['Slack'], 'the payload cannot mutate the runtime');
});

test('a valid patch is normalized the way the profile resolver normalizes it', () => {
  const patch = parsePanelSettingsPatch({
    source: 'owned',
    capture: {
      enabled: true,
      intervalSeconds: 60,
      idleSeconds: 0,
      maxFramesPerDay: 500,
      keepFramesDays: 7,
      pauseApps: [' Slack ', 'Slack', '', 'Xcode'],
      displays: 'all',
      video_enabled: false,
      video_segment_seconds: 15,
      video_fps: 5,
      video_keep_days: 30,
    },
    analysis: {
      enabled: false,
      consent: 'cloud',
      provider: ' deepseek ',
      model: ' deepseek-v4 ',
      windowMinutes: 1,
      framesPerWindow: 5,
      maxCallsPerDay: 1000,
      dailyTokenBudget: 2_000_000,
      localProviders: [' Ollama ', 'Ollama', ''],
    },
    automation: {
      enabled: true,
      dailyAt: '23:59',
      weeklyOn: 'sunday',
      catchUpOnStart: false,
      catchUpDays: 30,
    },
    panel: { panel: false, edits: false, skills: false, icons: false, memoryContext: false },
  });

  assert.deepEqual(patch, {
    source: 'owned',
    capture: {
      enabled: true,
      intervalSeconds: 60,
      idleSeconds: 0,
      maxFramesPerDay: 500,
      keepFramesDays: 7,
      pauseApps: ['Slack', 'Xcode'],
      displays: 'all',
      video_enabled: false,
      video_segment_seconds: 15,
      video_fps: 5,
      video_keep_days: 30,
    },
    analysis: {
      enabled: false,
      consent: 'cloud',
      provider: 'deepseek',
      model: 'deepseek-v4',
      windowMinutes: 1,
      framesPerWindow: 5,
      maxCallsPerDay: 1000,
      dailyTokenBudget: 2_000_000,
      localProviders: ['Ollama'],
    },
    automation: {
      enabled: true,
      dailyAt: '23:59',
      weeklyOn: 'sunday',
      catchUpOnStart: false,
      catchUpDays: 30,
    },
    panel: { panel: false, edits: false, skills: false, icons: false, memoryContext: false },
  });
});

test('a named-model patch is validated, trimmed, and de-duplicated by id', () => {
  const patch = parsePanelSettingsPatch({
    analysis: {
      // A named list carries its own providers, so the legacy pair stays empty.
      provider: '   ',
      model: ' fast ',
      models: [
        { id: ' fast ', provider: ' ollama ', model: ' qwen3:8b ', label: ' Fast ' },
        { id: 'deep', provider: 'deepseek', model: 'deepseek-v4' },
      ],
    },
  });
  assert.deepEqual(patch, {
    analysis: {
      provider: '',
      model: 'fast',
      models: [
        { id: 'fast', provider: 'ollama', model: 'qwen3:8b', label: 'Fast' },
        { id: 'deep', provider: 'deepseek', model: 'deepseek-v4' },
      ],
    },
  });
});

test('an unknown or malformed patch key is invalid input', () => {
  rejectsInvalid(null, /"patch" to be an object/);
  rejectsInvalid([], /"patch" to be an object/);
  rejectsInvalid('capture', /"patch" to be an object/);
  // Only the settings view's own keys are writable: a config key the view does
  // not model (or a typo) must not sneak into the profile patch.
  rejectsInvalid({ databasePath: '/tmp/chunks.sqlite' }, /Unknown settings key "databasePath"/);
  rejectsInvalid({ capture: { dedupeDistance: 4 } }, /Unknown settings key "capture\.dedupeDistance"/);
  rejectsInvalid({ analysis: { intervalMinutes: 5 } }, /Unknown settings key "analysis\.intervalMinutes"/);
  rejectsInvalid({ automation: { foo: true } }, /Unknown settings key "automation\.foo"/);
  rejectsInvalid({ panel: { allowInstall: true } }, /Unknown settings key "panel\.allowInstall"/);
  rejectsInvalid({ capture: [] }, /"capture" to be an object/);
  rejectsInvalid({ panel: 'all' }, /"panel" to be an object/);
  rejectsInvalid(
    { analysis: { models: [{ id: 'fast', provider: 'ollama', model: 'qwen3:8b', extra: 1 }] } },
    /Unknown settings key "analysis\.models\[0\]\.extra"/,
  );
});

test('an enum value outside the profile schema is invalid input', () => {
  rejectsInvalid({ source: 'database' }, /"source" must be one of dayflow, owned/);
  rejectsInvalid({ capture: { displays: 'secondary' } }, /"capture\.displays" must be one of main, all/);
  rejectsInvalid({ analysis: { consent: 'any' } }, /"analysis\.consent" must be one of none, cloud, local/);
  rejectsInvalid({ automation: { weeklyOn: 'Monday' } }, /"automation\.weeklyOn" must be one of monday/);
  rejectsInvalid({ automation: { dailyAt: '4:00' } }, /"automation\.dailyAt" must be a local time as HH:MM/);
  rejectsInvalid({ automation: { dailyAt: '24:00' } }, /"automation\.dailyAt" must be a local time as HH:MM/);
});

test('a wrong type or an out-of-range number is invalid input', () => {
  rejectsInvalid({ capture: { enabled: 'true' } }, /"capture\.enabled" must be a boolean/);
  rejectsInvalid({ analysis: { enabled: 1 } }, /"analysis\.enabled" must be a boolean/);
  rejectsInvalid({ capture: { intervalSeconds: 4 } }, /whole number from 5 to 600/);
  rejectsInvalid({ capture: { intervalSeconds: 601 } }, /whole number from 5 to 600/);
  rejectsInvalid({ capture: { idleSeconds: -1 } }, /whole number from 0 to 3600/);
  rejectsInvalid({ capture: { maxFramesPerDay: 10_001 } }, /whole number from 1 to 10000/);
  rejectsInvalid({ capture: { keepFramesDays: 31 } }, /whole number from 0 to 30/);
  rejectsInvalid({ capture: { video_enabled: 'yes' } }, /"capture\.video_enabled" must be a boolean/);
  rejectsInvalid({ capture: { video_segment_seconds: 9 } }, /"capture\.video_segment_seconds" must be a whole number from 10 to 600/);
  rejectsInvalid({ capture: { video_segment_seconds: 601 } }, /"capture\.video_segment_seconds" must be a whole number from 10 to 600/);
  rejectsInvalid({ capture: { video_fps: 0 } }, /"capture\.video_fps" must be a whole number from 1 to 15/);
  rejectsInvalid({ capture: { video_fps: 16 } }, /"capture\.video_fps" must be a whole number from 1 to 15/);
  rejectsInvalid({ capture: { video_keep_days: -1 } }, /"capture\.video_keep_days" must be a whole number from 0 to 90/);
  rejectsInvalid({ capture: { video_keep_days: 91 } }, /"capture\.video_keep_days" must be a whole number from 0 to 90/);
  rejectsInvalid({ analysis: { windowMinutes: 10.5 } }, /whole number from 1 to 60/);
  rejectsInvalid({ analysis: { framesPerWindow: 6 } }, /whole number from 1 to 5/);
  rejectsInvalid({ analysis: { maxCallsPerDay: 0 } }, /whole number from 1 to 1000/);
  rejectsInvalid({ analysis: { dailyTokenBudget: 999 } }, /whole number from 1000 to 2000000/);
  rejectsInvalid({ automation: { catchUpDays: 0 } }, /whole number from 1 to 30/);
  rejectsInvalid({ capture: { pauseApps: 'Slack' } }, /"capture\.pauseApps" must be a list of strings/);
  rejectsInvalid({ capture: { pauseApps: [1] } }, /"capture\.pauseApps" must carry only strings/);
  rejectsInvalid({ analysis: { models: {} } }, /"analysis\.models" must be a list/);
  rejectsInvalid({ automation: { catchUpOnStart: 'yes' } }, /"automation\.catchUpOnStart" must be a boolean/);
});

test('a malformed named model is invalid input', () => {
  rejectsInvalid(
    { analysis: { models: [{ id: 'fast', provider: 'ollama', model: 'qwen3:8b' }, { id: 'FAST', provider: 'x', model: 'y' }] } },
    /duplicates "FAST"/,
  );
  rejectsInvalid(
    { analysis: { models: [{ id: '  ', provider: 'ollama', model: 'qwen3:8b' }] } },
    /"analysis\.models\[0\]\.id" must be a non-empty string/,
  );
  rejectsInvalid(
    { analysis: { models: [{ id: 'fast', provider: '', model: 'qwen3:8b' }] } },
    /"analysis\.models\[0\]\.provider" must be a non-empty string/,
  );
  rejectsInvalid(
    { analysis: { models: [{ id: 'fast', provider: 'ollama' }] } },
    /"analysis\.models\[0\]\.model" must be a non-empty string/,
  );
  rejectsInvalid(
    {
      analysis: {
        models: Array.from({ length: 9 }, (_, index) => ({
          id: `m${String(index)}`,
          provider: 'ollama',
          model: `model-${String(index)}`,
        })),
      },
    },
    /may hold at most 8 entries/,
  );
});

test('the merge keeps every raw key the patch does not name', () => {
  const current = {
    panel: true,
    searchLimit: 40,
    databasePath: '/tmp/chunks.sqlite',
    capture: { intervalSeconds: 45, dedupeDistance: 7, pauseApps: ['Slack'] },
    analysis: {
      windowMinutes: 15,
      localProviders: ['ollama'],
      models: [{ id: 'fast', provider: 'ollama', model: 'qwen3:8b' }],
    },
    automation: { dailyAt: '04:00' },
    icons: true,
  };
  const before = structuredClone(current);

  const merged = mergePanelSettingsPatch(
    current,
    parsePanelSettingsPatch({
      source: 'owned',
      capture: {
        enabled: true,
        pauseApps: [' Xcode ', 'Xcode'],
        video_enabled: false,
        video_segment_seconds: 120,
        video_fps: 1,
        video_keep_days: 0,
      },
      analysis: { consent: 'local', models: [] },
      panel: { icons: false, edits: false },
    }),
  );

  assert.deepEqual(merged, {
    panel: true,
    searchLimit: 40,
    databasePath: '/tmp/chunks.sqlite',
    // The read backend also rewrites its compatibility alias, so the selectors
    // cannot disagree after the restart.
    source: 'owned',
    dayflow: false,
    // The four video wire names map onto the profile's raw camelCase keys, and
    // the untouched raw capture keys survive.
    capture: {
      intervalSeconds: 45,
      dedupeDistance: 7,
      pauseApps: ['Xcode'],
      enabled: true,
      videoEnabled: false,
      videoSegmentSeconds: 120,
      videoFps: 1,
      videoKeepDays: 0,
    },
    // The named list replaces as a whole, which is how a legacy pair is restored.
    analysis: { windowMinutes: 15, localProviders: ['ollama'], models: [], consent: 'local' },
    automation: { dailyAt: '04:00' },
    icons: false,
    edits: false,
  });
  assert.deepEqual(current, before, 'the merge never mutates the current raw config');
  assert.deepEqual(mergePanelSettingsPatch(current, {}), current, 'an empty patch changes nothing');
});

test('the settings write performs one configEditor.edit over the merged raw config', async () => {
  const { host, edits, entry } = fakeProfileHost({
    panel: true,
    capture: { intervalSeconds: 45, dedupeDistance: 7 },
  });

  await writePanelSettings(host, parsePanelSettingsPatch({ capture: { enabled: true }, source: 'dayflow' }));

  assert.equal(edits.length, 1, 'one save is one profile write');
  assert.equal(edits[0]?.entry, entry, 'the write targets this plugin entry');
  assert.deepEqual(edits[0]?.config, {
    panel: true,
    capture: { intervalSeconds: 45, dedupeDistance: 7, enabled: true },
    source: 'dayflow',
    dayflow: true,
  });
});

test('an unconfigurable profile answers bridge_error and writes nothing', async () => {
  const hosts = [
    fakeProfileHost({ panel: true }, { editor: false }),
    fakeProfileHost({ panel: true }, { entry: false }),
  ];
  for (const { host, edits } of hosts) {
    assert.equal(settingsWritable(host), false);
    await assert.rejects(
      writePanelSettings(host, {}),
      (error: unknown) =>
        error instanceof DayflowError &&
        error.code === 'bridge_error' &&
        /cannot save plugin configuration/.test(error.message) &&
        /profile patch/.test(error.message),
    );
    assert.deepEqual(edits, [], 'a profile without a bridge is never written');
  }
});

test('settingsWritable follows the config editor and the loader entry', () => {
  assert.equal(settingsWritable(fakeProfileHost({}).host), true);
  assert.equal(settingsWritable(fakeProfileHost({}, { editor: false }).host), false);
  assert.equal(settingsWritable(fakeProfileHost({}, { entry: false }).host), false);
  assert.equal(settingsWritable({}), false);
});

test('the settings route serves the resolved snapshot read-only without a bridge', async () => {
  const runtime = makeRuntime('/nonexistent/dayflow/chunks.sqlite');
  const routes = fakeHost(runtime);
  const route = routes.get(PANEL_SETTINGS_PATH);
  assert.ok(route);
  assert.deepEqual([...route.methods], ['GET', 'POST']);
  assert.equal(route.requestBody, 'buffered');

  const response = await getSettings(routes);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('content-type'), 'application/json; charset=utf-8');
  assert.equal(response.headers.get('cache-control'), 'no-store');
  const body = (await response.json()) as { settings: PanelSettingsModel; editable: boolean };
  assert.deepEqual(body, { settings: buildPanelSettings(runtime), editable: false });
});

test('the settings route uses the injected bridge for reads and the editable flag', async () => {
  const runtime = makeRuntime('/nonexistent/dayflow/chunks.sqlite');
  const injected: PanelSettingsModel = {
    ...buildPanelSettings(runtime),
    source: 'owned',
  };
  let editable = true;
  const routes = fakeHost(runtime, {
    settings: {
      read: () => injected,
      editable: () => editable,
      write: async () => {},
    },
  });

  const first = (await (await getSettings(routes)).json()) as {
    settings: PanelSettingsModel;
    editable: boolean;
  };
  assert.deepEqual(first, { settings: injected, editable: true });

  editable = false;
  const second = (await (await getSettings(routes)).json()) as { editable: boolean };
  assert.equal(second.editable, false, 'the editable answer is read on every request');
});

test('the settings route saves one normalized patch through the bridge', async () => {
  const runtime = makeRuntime('/nonexistent/dayflow/chunks.sqlite');
  const written: PanelSettingsPatch[] = [];
  const routes = fakeHost(runtime, {
    settings: {
      read: () => buildPanelSettings(runtime),
      editable: () => true,
      write: async (patch) => {
        written.push(patch);
      },
    },
  });

  const response = await postSettings(routes, {
    patch: {
      capture: { enabled: true, pauseApps: [' Slack ', 'Slack'], video_fps: 3, video_keep_days: 14 },
      panel: { icons: false },
    },
  });
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('content-type'), 'application/json; charset=utf-8');
  assert.deepEqual((await response.json()) as { saved: boolean; restart: boolean }, {
    saved: true,
    restart: true,
  });
  assert.deepEqual(written, [
    {
      capture: { enabled: true, pauseApps: ['Slack'], video_fps: 3, video_keep_days: 14 },
      panel: { icons: false },
    },
  ]);
});

test('the settings route rejects an unknown key or an invalid value before the bridge', async () => {
  const runtime = makeRuntime('/nonexistent/dayflow/chunks.sqlite');
  const written: PanelSettingsPatch[] = [];
  const routes = fakeHost(runtime, {
    settings: {
      read: () => buildPanelSettings(runtime),
      editable: () => true,
      write: async (patch) => {
        written.push(patch);
      },
    },
  });

  for (const body of [
    { patch: { databasePath: '/tmp/elsewhere.sqlite' } },
    { patch: { analysis: { consent: 'whenever' } } },
    { patch: { capture: { intervalSeconds: 1 } } },
    { patch: { automation: { dailyAt: '25:00' } } },
    { patch: { analysis: { models: [{ id: 'fast', provider: 'x', model: 'y' }, { id: 'fast', provider: 'z', model: 'w' }] } } },
    { patch: null },
    {},
  ]) {
    const response = await postSettings(routes, body);
    assert.equal(response.status, 400, `rejects ${JSON.stringify(body)}`);
    assert.equal(response.headers.get('content-type'), 'application/json; charset=utf-8');
    const payload = (await response.json()) as { error: string };
    assert.equal(typeof payload.error, 'string');
  }
  assert.deepEqual(written, [], 'an invalid patch never reaches the profile write');

  const malformed = await postSettings(routes, '{not json');
  assert.equal(malformed.status, 400);
  assert.deepEqual(((await malformed.json()) as { error: string }).error, 'Invalid JSON body.');
});

test('the settings route answers bridge_error when the profile cannot save', async () => {
  const runtime = makeRuntime('/nonexistent/dayflow/chunks.sqlite');
  const routes = fakeHost(runtime);

  const response = await postSettings(routes, { patch: { capture: { enabled: true } } });
  assert.equal(response.status, 500);
  assert.equal(response.headers.get('content-type'), 'application/json; charset=utf-8');
  const body = (await response.json()) as { error: string };
  assert.equal(body.error, SETTINGS_UNAVAILABLE_TEXT);
  assert.match(body.error, /cannot save plugin configuration/);
});
