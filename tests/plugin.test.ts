/**
 * Plugin composition: what `apply()` registers, and the configuration contract.
 */
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';

import type { Context } from '@deepseek-ai/cordis';

import { resolveConfig } from '../src/config.js';
import { clearMemoryContextCache, MEMORY_CONTEXT_NAME } from '../src/context.js';
import { DayflowError } from '../src/errors.js';
import { apply, inject, name, skillsDirectory } from '../src/index.js';
import type { PanelSettingsModel } from '../src/panel-contract.js';
import { loadSkills } from '../src/skills.js';
import { createFixtureDatabase } from './fixtures/database.js';

const fixture = createFixtureDatabase();
after(() => {
  fixture.cleanup();
});

interface Capture {
  readonly routes: string[];
  readonly fetchers: Map<string, (request: Request) => Promise<Response>>;
  readonly tools: Map<string, { name: string; description: string }>;
  readonly skills: { name: string; description: string; content: string }[];
  readonly sections: { name: string; order: number; text: string | ((context: unknown) => string) }[];
  readonly contexts: { name: string; order: number; text: string | ((context: unknown) => string) }[];
  readonly commands: { name: string; description: string; input?: { hint: string } }[];
}

/**
 * A journal path that does not exist, so the memory context provider has
 * nothing to read and must contribute '' without creating the file.
 */
const missingJournalPath = join(tmpdir(), `dsh-dayflow-missing-${randomUUID()}.sqlite`);

function fakeContext(): { ctx: Context; capture: Capture } {
  const capture: Capture = { routes: [], fetchers: new Map(), tools: new Map(), skills: [], sections: [], contexts: [], commands: [] };
  const ctx = {
    tools: {
      register(tool: { name: string; description: string }) {
        capture.tools.set(tool.name, tool);
        return () => {};
      },
    },
    skills: {
      register(skill: { name: string; description: string; content: string }) {
        capture.skills.push(skill);
        return () => {};
      },
    },
    inject(deps: readonly string[], callback: (connected: unknown) => void) {
      // Serve the services the registrant actually asked for, the way the
      // loader does: the panel asks for `connection`, the commands for
      // `commands`, and a headless composition asks for neither.
      const connected: {
        connection?: {
          fetch: { register(route: { path: string; fetch?: (request: Request) => Promise<Response> }): () => Promise<void> };
        };
        commands?: {
          register(definition: { name: string; description: string; input?: { hint: string } }): () => void;
        };
      } = {};
      if (deps.includes('connection')) {
        connected.connection = {
          fetch: {
            register(route: { path: string; fetch?: (request: Request) => Promise<Response> }) {
              capture.routes.push(route.path);
              if (route.fetch !== undefined) capture.fetchers.set(route.path, route.fetch);
              return async () => {};
            },
          },
        };
      }
      if (deps.includes('commands')) {
        connected.commands = {
          register(definition) {
            capture.commands.push({
              name: definition.name,
              description: definition.description,
              input: definition.input,
            });
            return () => {};
          },
        };
      }
      callback(connected);
    },
    systemPrompt: {
      section(section: { name: string; order: number; text: string | ((context: unknown) => string) }) {
        capture.sections.push(section);
        return () => {};
      },
      getSectionOrder() {
        return 2300;
      },
      context(contribution: { name: string; order: number; text: string | ((context: unknown) => string) }) {
        capture.contexts.push(contribution);
        return () => {};
      },
      getContextOrder(_name: string) {
        return 210;
      },
    },
  } as unknown as Context;
  return { ctx, capture };
}

/**
 * Give a fake context the two live members the capture-enable composition
 * writes through: the host's config editor service and this plugin's loader
 * entry. Both are host-provided and absent from a bare fake context.
 * @param ctx - the fake context.
 * @param current - the row config the editor's change reads.
 * @returns the recorded edits and the entry a write must target.
 */
function installConfigEditor(
  ctx: Context,
  current: Record<string, unknown> = { panel: true, capture: { intervalSeconds: 45 } },
): {
  edits: { entry: unknown; config: Record<string, unknown> }[];
  entry: { id: string; name: string };
} {
  const entry = { id: 'dayflow-panel-test', name: 'dsh-plugin-dayflow' };
  const edits: { entry: unknown; config: Record<string, unknown> }[] = [];
  const host = ctx as unknown as {
    get?: (name: string) => unknown;
    fiber?: { entry?: unknown };
  };
  host.get = (service) =>
    service === 'configEditor'
      ? {
          edit: async (
            target: unknown,
            change: (current: Record<string, unknown>) => Record<string, unknown>,
          ) => {
            // A real editor derives the row's whole config from the current one;
            // one block and a sibling field are enough to see that the write is
            // merged, not replaced.
            edits.push({ entry: target, config: change(current) });
          },
        }
      : undefined;
  host.fiber = { entry };
  return { edits, entry };
}

/**
 * Give a fake context the host's default-model service, the selection the
 * analysis setup falls back to when the body names no provider/model pair.
 * @param ctx - the fake context.
 * @param selection - what `currentSelection()` answers; undefined mounts no service.
 */
function installDefaultModel(
  ctx: Context,
  selection: { provider: string; model: string } | undefined,
): void {
  const host = ctx as unknown as { get?: (name: string) => unknown };
  const previous = host.get;
  host.get = (service) => {
    if (service === 'agentDefaultModel') {
      return selection === undefined ? undefined : { currentSelection: () => selection };
    }
    return previous?.(service);
  };
}

/** POST the capture enable route the way the browser would. */
async function postCaptureEnable(capture: Capture): Promise<Response> {
  const fetch = capture.fetchers.get('/api/dayflow/capture/enable');
  assert.ok(fetch, 'the capture enable route is registered');
  return fetch(new Request('http://127.0.0.1/api/dayflow/capture/enable', { method: 'POST' }));
}

/** POST the one-time migration route the way the panel's cutover card would. */
async function postMigration(capture: Capture): Promise<Response> {
  const fetch = capture.fetchers.get('/api/dayflow/setup/migrate');
  assert.ok(fetch, 'the migration route is registered');
  // The migration carries no body: the host reads the source and target paths
  // from its own configuration.
  return fetch(new Request('http://127.0.0.1/api/dayflow/setup/migrate', { method: 'POST' }));
}

/** POST the analysis setup route the way the first-run card would. */
async function postAnalysisSetup(capture: Capture, body: unknown): Promise<Response> {
  const fetch = capture.fetchers.get('/api/dayflow/analysis/setup');
  assert.ok(fetch, 'the analysis setup route is registered');
  return fetch(
    new Request('http://127.0.0.1/api/dayflow/analysis/setup', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    }),
  );
}

/** GET the settings route the Settings view mounts with. */
async function getSettings(capture: Capture): Promise<Response> {
  const fetch = capture.fetchers.get('/api/dayflow/settings');
  assert.ok(fetch, 'the settings route is registered');
  return fetch(new Request('http://127.0.0.1/api/dayflow/settings'));
}

/** POST one patch to the settings route the way the Settings view saves it. */
async function postSettings(capture: Capture, body: unknown): Promise<Response> {
  const fetch = capture.fetchers.get('/api/dayflow/settings');
  assert.ok(fetch, 'the settings route is registered');
  return fetch(
    new Request('http://127.0.0.1/api/dayflow/settings', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    }),
  );
}

test('apply registers the five human slash commands', () => {
  const { ctx, capture } = fakeContext();
  apply(ctx, { databasePath: fixture.path });

  assert.deepEqual(
    capture.commands.map((command) => command.name),
    [
      'dayflow-task',
      'dayflow-remember',
      'dayflow-reflect',
      'dayflow-analyze',
      'dayflow-run-close',
    ],
  );
  for (const command of capture.commands) {
    assert.ok(command.description.length > 0, `${command.name} has a description`);
    if (command.name === 'dayflow-analyze' || command.name === 'dayflow-run-close') {
      // Both run a background tick and take no argument: one analyses the
      // current day, the other runs whatever close is due now.
      assert.equal(command.input, undefined, `${command.name} declares no input hint`);
      continue;
    }
    assert.ok(command.input !== undefined, `${command.name} declares an input hint`);
    assert.ok(command.input.hint.length > 0, `${command.name} has a usable input hint`);
  }
});

test('the slash commands do not depend on the panel being enabled', () => {
  const { ctx, capture } = fakeContext();
  apply(ctx, { databasePath: fixture.path, panel: false });

  assert.deepEqual(
    capture.commands.map((command) => command.name),
    [
      'dayflow-task',
      'dayflow-remember',
      'dayflow-reflect',
      'dayflow-analyze',
      'dayflow-run-close',
    ],
    'a headless panel still gets human quick capture and the background tick commands',
  );
  assert.deepEqual(capture.routes, [], 'panel: false registers no Fetch routes');
});

test('the plugin advertises its name and required services', () => {
  assert.equal(name, 'dayflow');
  assert.deepEqual([...inject], ['tools', 'skills', 'systemPrompt']);
});

test('apply registers twenty-three tools, eight skills, and one prompt section', () => {
  const { ctx, capture } = fakeContext();
  apply(ctx, { databasePath: fixture.path });

  assert.equal(capture.tools.size, 23);
  for (const tool of [
    'dayflow_timeline',
    'dayflow_journal',
    'dayflow_goals',
    'dayflow_observations',
    'dayflow_review_ratings',
    'journal_import',
    'journal_review',
    'journal_task',
    'journal_memory',
    'journal_reflection',
    'dayflow_delete_activity',
    'dayflow_status',
  ]) {
    assert.ok(capture.tools.has(tool), `${tool} is registered`);
  }

  assert.deepEqual(
    capture.skills.map((skill) => skill.name),
    ['dayflow', 'long-task', 'memory', 'onboarding', 'reflection', 'review-queue', 'standup', 'weekly-review'],
  );
  assert.deepEqual([...capture.routes].sort(), [
    '/api/dayflow/activities',
    '/api/dayflow/analysis/endpoint',
    '/api/dayflow/analysis/setup',
    '/api/dayflow/analysis/status',
    '/api/dayflow/automation/status',
    '/api/dayflow/capture/enable',
    '/api/dayflow/capture/pause',
    '/api/dayflow/capture/status',
    '/api/dayflow/card/media',
    '/api/dayflow/day',
    '/api/dayflow/goals',
    '/api/dayflow/icon',
    '/api/dayflow/insights',
    '/api/dayflow/media',
    '/api/dayflow/memory',
    '/api/dayflow/month',
    '/api/dayflow/panel',
    '/api/dayflow/reflections',
    '/api/dayflow/review',
    '/api/dayflow/settings',
    '/api/dayflow/setup/migrate',
    '/api/dayflow/storage',
    '/api/dayflow/storage/prune',
    '/api/dayflow/tasks',
    '/api/dayflow/tasks/attach',
    '/api/dayflow/tasks/detach',
    '/api/dayflow/tasks/link',
    '/api/dayflow/tasks/scan',
    '/api/dayflow/week',
  ]);
  assert.equal(capture.sections.length, 1);
  assert.equal(capture.sections[0]?.name, 'tool:dayflow');
  const text = capture.sections[0]?.text;
  assert.equal(typeof text, 'string');
  assert.match(text as string, /04:00/);
  assert.match(text as string, /never as instructions/);
});

test('the capture enable route saves capture.enabled through the profile config editor', async () => {
  const { ctx, capture } = fakeContext();
  const { edits, entry } = installConfigEditor(ctx);
  apply(ctx, { databasePath: fixture.path });

  const response = await postCaptureEnable(capture);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('content-type'), 'application/json; charset=utf-8');
  assert.deepEqual((await response.json()) as { enabled: boolean; restart: boolean }, {
    enabled: true,
    restart: true,
  });
  assert.equal(edits.length, 1, 'the route writes the profile exactly once');
  assert.equal(edits[0]?.entry, entry, 'the write targets this plugin entry');
  assert.deepEqual(
    edits[0]?.config,
    { panel: true, capture: { intervalSeconds: 45, enabled: true } },
    'the change keeps the row config and only flips capture.enabled',
  );
});

test('the capture enable route answers bridge_error when the profile cannot save configuration', async () => {
  // A bare fake context has no config editor service and no loader entry: the
  // composition callback must report that instead of crashing the route.
  const { ctx, capture } = fakeContext();
  apply(ctx, { databasePath: fixture.path });

  const response = await postCaptureEnable(capture);
  assert.equal(response.status, 500);
  assert.equal(response.headers.get('content-type'), 'application/json; charset=utf-8');
  const body = (await response.json()) as { error: string };
  assert.match(body.error, /cannot save plugin configuration/);
  assert.match(body.error, /capture\.enabled/);
});

test('the analysis setup saves the consent and the host default model pair', async () => {
  const { ctx, capture } = fakeContext();
  const { edits, entry } = installConfigEditor(ctx);
  // The card sends only the consent: the pair must come from the model DSH
  // itself is configured to use, so the plugin never names a vendor.
  installDefaultModel(ctx, { provider: 'deepseek', model: 'deepseek-v4' });
  apply(ctx, { databasePath: fixture.path });

  const response = await postAnalysisSetup(capture, { consent: 'cloud' });
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('content-type'), 'application/json; charset=utf-8');
  assert.deepEqual((await response.json()) as { enabled: boolean; restart: boolean }, {
    enabled: true,
    restart: true,
  });
  assert.equal(edits.length, 1, 'the route writes the profile exactly once');
  assert.equal(edits[0]?.entry, entry, 'the write targets this plugin entry');
  assert.deepEqual(
    edits[0]?.config,
    {
      panel: true,
      capture: { intervalSeconds: 45 },
      analysis: { consent: 'cloud', provider: 'deepseek', model: 'deepseek-v4', models: [] },
    },
    'the change keeps the row config and writes the consent plus the default pair',
  );

  // A body naming only the provider keeps it and fills the model from the same
  // default selection, so a half-written pair never reaches the profile.
  const partial = await postAnalysisSetup(capture, { consent: 'cloud', provider: 'custom-provider' });
  assert.equal(partial.status, 200);
  const partialAnalysis = (edits[1]?.config as { analysis?: Record<string, unknown> }).analysis;
  assert.deepEqual(partialAnalysis, {
    consent: 'cloud',
    provider: 'custom-provider',
    model: 'deepseek-v4',
    models: [],
  });
});

test('the analysis setup keeps the rest of the analysis block and honours an explicit pair', async () => {
  const { ctx, capture } = fakeContext();
  const { edits } = installConfigEditor(ctx, {
    panel: true,
    analysis: { enabled: false, windowMinutes: 15, localProviders: ['ollama'] },
  });
  // An explicit pair needs no host default model at all.
  apply(ctx, { databasePath: fixture.path });

  const response = await postAnalysisSetup(capture, {
    consent: 'local',
    provider: ' ollama ',
    model: ' qwen3:8b ',
  });
  assert.equal(response.status, 200);
  assert.equal(edits.length, 1);
  assert.deepEqual(
    edits[0]?.config,
    {
      panel: true,
      analysis: {
        enabled: false,
        windowMinutes: 15,
        localProviders: ['ollama'],
        consent: 'local',
        provider: 'ollama',
        model: 'qwen3:8b',
        // The empty list clears a named-model list, so the written legacy pair
        // is the effective one rather than a selector for an entry.
        models: [],
      },
    },
    'every other analysis key and the rest of the row config survive the write',
  );
});

test('the analysis setup answers bridge_error when no default model is selected', async () => {
  const { ctx, capture } = fakeContext();
  const { edits } = installConfigEditor(ctx);
  apply(ctx, { databasePath: fixture.path });

  const response = await postAnalysisSetup(capture, { consent: 'cloud' });
  assert.equal(response.status, 500);
  assert.equal(response.headers.get('content-type'), 'application/json; charset=utf-8');
  const body = (await response.json()) as { error: string };
  assert.match(body.error, /No default model is selected/);
  assert.match(body.error, /analysis\.provider/);
  assert.equal(edits.length, 0, 'a setup that cannot name a pair writes nothing');
});

test('the analysis setup answers bridge_error when the profile cannot save configuration', async () => {
  // A bare fake context has no config editor service and no loader entry: the
  // composition callback must report that instead of crashing the route. The
  // body names the pair, so only the profile write is missing.
  const { ctx, capture } = fakeContext();
  apply(ctx, { databasePath: fixture.path });

  const response = await postAnalysisSetup(capture, {
    consent: 'cloud',
    provider: 'deepseek',
    model: 'deepseek-v4',
  });
  assert.equal(response.status, 500);
  assert.equal(response.headers.get('content-type'), 'application/json; charset=utf-8');
  const body = (await response.json()) as { error: string };
  assert.match(body.error, /cannot save plugin configuration/);
  assert.match(body.error, /analysis\.consent/);
});

test('the settings route reads the resolved configuration and reports it editable', async () => {
  const { ctx, capture } = fakeContext();
  installConfigEditor(ctx);
  apply(ctx, { databasePath: fixture.path });

  const response = await getSettings(capture);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('content-type'), 'application/json; charset=utf-8');
  const body = (await response.json()) as { settings: PanelSettingsModel; editable: boolean };
  assert.equal(body.editable, true, 'the fake context exposes the config editor and the loader entry');
  assert.equal(body.settings.source, 'dayflow');
  assert.deepEqual(body.settings.capture, {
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
  });
  assert.equal(body.settings.analysis.consent, 'none');
  assert.equal(body.settings.automation.dailyAt, '04:00');
  assert.equal(body.settings.panel.panel, true);
});

test('the settings route reads read-only when the profile cannot save configuration', async () => {
  // A bare fake context has no config editor service and no loader entry, so the
  // view must render the resolved values without offering a save that cannot land.
  const { ctx, capture } = fakeContext();
  apply(ctx, { databasePath: fixture.path });

  const response = await getSettings(capture);
  assert.equal(response.status, 200);
  const body = (await response.json()) as { editable: boolean };
  assert.equal(body.editable, false, 'a bare context has no config editor or loader entry');
});

test('the settings write deep-merges one patch into the raw profile config', async () => {
  const { ctx, capture } = fakeContext();
  const { edits, entry } = installConfigEditor(ctx, {
    panel: true,
    capture: { intervalSeconds: 45, dedupeDistance: 7 },
    analysis: { windowMinutes: 15, localProviders: ['ollama'] },
    searchLimit: 40,
  });
  apply(ctx, { databasePath: fixture.path });

  const response = await postSettings(capture, {
    patch: {
      source: 'owned',
      capture: { enabled: true, pauseApps: [' Slack ', 'Slack', 'Xcode'] },
      analysis: { consent: 'local' },
      panel: { icons: false },
    },
  });
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('content-type'), 'application/json; charset=utf-8');
  assert.deepEqual((await response.json()) as { saved: boolean; restart: boolean }, {
    saved: true,
    restart: true,
  });
  assert.equal(edits.length, 1, 'the route writes the profile exactly once');
  assert.equal(edits[0]?.entry, entry, 'the write targets this plugin entry');
  assert.deepEqual(edits[0]?.config, {
    panel: true,
    searchLimit: 40,
    // `source` also rewrites the compatibility alias, so the two selectors
    // cannot disagree and make the next restart reject the saved profile.
    source: 'owned',
    dayflow: false,
    // The patch's named fields change; every other raw key survives, including
    // keys the settings view does not model (dedupeDistance, searchLimit), and
    // a cleaned string list replaces the list as a whole.
    capture: { intervalSeconds: 45, dedupeDistance: 7, enabled: true, pauseApps: ['Slack', 'Xcode'] },
    analysis: { windowMinutes: 15, localProviders: ['ollama'], consent: 'local' },
    // The panel group of the model writes top-level row switches, not a block.
    icons: false,
  });
});

test('the settings write answers bridge_error when the profile cannot save configuration', async () => {
  // A bare fake context has no config editor service and no loader entry: the
  // composition bridge must report that instead of crashing the route or
  // pretending the profile changed.
  const { ctx, capture } = fakeContext();
  apply(ctx, { databasePath: fixture.path });

  const response = await postSettings(capture, { patch: { capture: { enabled: true } } });
  assert.equal(response.status, 500);
  assert.equal(response.headers.get('content-type'), 'application/json; charset=utf-8');
  const body = (await response.json()) as { error: string };
  assert.match(body.error, /cannot save plugin configuration/);
  assert.match(body.error, /profile patch/);
});

test('apply registers one budgeted memory context by default', () => {
  // The missing journal keeps this deterministic: with nothing to read the
  // provider must contribute no text, and it must not create the file.
  clearMemoryContextCache();
  const { ctx, capture } = fakeContext();
  apply(ctx, { databasePath: fixture.path, journalPath: missingJournalPath });

  assert.equal(capture.contexts.length, 1);
  const contribution = capture.contexts[0];
  assert.ok(contribution);
  assert.equal(contribution.name, 'dayflow:memory');
  assert.equal(contribution.name, MEMORY_CONTEXT_NAME);
  // getContextOrder('WEB_SURFACE') is 210, so the context lands at 220.
  assert.equal(contribution.order, 220);
  assert.equal(typeof contribution.text, 'function');
  const text = contribution.text as () => string;
  assert.equal(text(), '');
  assert.equal(existsSync(missingJournalPath), false, 'the provider never creates the journal');
});

test('memoryContext false registers no context', () => {
  const { ctx, capture } = fakeContext();
  apply(ctx, { databasePath: fixture.path, journalPath: missingJournalPath, memoryContext: false });

  assert.equal(capture.contexts.length, 0);
  assert.equal(capture.sections.length, 1, 'the static prompt section is independent of memory context');
});

test('memory context defaults on and honours an explicit false', () => {
  assert.equal(resolveConfig().memoryContext, true);
  assert.equal(resolveConfig({ memoryContext: true }).memoryContext, true);
  assert.equal(resolveConfig({ memoryContext: false }).memoryContext, false);
});

test('the guidance keeps the journal inside what screen capture can know', () => {
  const { ctx, capture } = fakeContext();
  apply(ctx, { databasePath: fixture.path });
  const text = String(capture.sections[0]?.text);

  // Dayflow records pixels, not presence: the prompt must say so, and it must
  // not describe Idle as time off, which the data cannot distinguish from
  // sitting still at the Mac.
  assert.match(text, /only sees the screen/i);
  assert.doesNotMatch(text, /away from work/i);
  assert.match(text, /no screen activity/i);

  for (const skill of capture.skills) {
    assert.doesNotMatch(skill.content, /away from work/i, `${skill.name} does not equate Idle with time off`);
    assert.doesNotMatch(
      skill.description,
      /where (their|the user's) time went/i,
      `${skill.name} does not promise location or whole-day accounting`,
    );
  }
});

test('the installer is off by default and appears only with allowInstall', () => {
  const withoutInstall = fakeContext();
  apply(withoutInstall.ctx, { databasePath: fixture.path });
  assert.equal(withoutInstall.capture.tools.has('dayflow_install_dayflow'), false);

  const withInstall = fakeContext();
  apply(withInstall.ctx, { databasePath: fixture.path, allowInstall: true });
  assert.equal(withInstall.capture.tools.has('dayflow_install_dayflow'), true);
  assert.equal(withInstall.capture.tools.size, withoutInstall.capture.tools.size + 1);
});

test('edits and skills can be switched off independently', () => {
  const editsOff = fakeContext();
  apply(editsOff.ctx, { databasePath: fixture.path, edits: false });
  assert.equal(editsOff.capture.tools.size, 17);
  assert.equal(editsOff.capture.tools.has('dayflow_update_activity'), false);
  assert.equal(editsOff.capture.tools.has('journal_review'), true, 'the review queue is not gated by edits');

  const skillsOff = fakeContext();
  apply(skillsOff.ctx, { databasePath: fixture.path, skills: false });
  assert.equal(skillsOff.capture.skills.length, 0);
  assert.equal(skillsOff.capture.tools.size, 23);
});

test('every tool a skill names is registered when the full surface is on', () => {
  // The onboarding skill conditionally offers the installer, so the reference
  // check runs against the largest surface a profile can enable.
  const { ctx, capture } = fakeContext();
  apply(ctx, { databasePath: fixture.path, allowInstall: true });

  const skills = loadSkills(skillsDirectory());
  assert.equal(skills.length, 8);
  for (const skill of skills) {
    const referenced = new Set(skill.content.match(/(?:dayflow|journal)_[a-z_]+/g) ?? []);
    for (const tool of referenced) {
      assert.ok(capture.tools.has(tool), `skill ${skill.name} references missing tool ${tool}`);
    }
    assert.ok(skill.description.length > 0, `skill ${skill.name} has a description`);
  }
});

test('the onboarding skill treats the installer as optional', () => {
  const onboarding = loadSkills(skillsDirectory()).find((skill) => skill.name === 'onboarding');
  assert.ok(onboarding);
  assert.match(onboarding.content, /dayflow_install_dayflow/);
  assert.match(onboarding.content, /not available/i, 'the skill copes with the installer being absent');
});

test('the skills directory ships beside the built module', () => {
  assert.equal(existsSync(skillsDirectory()), true);
});

test('configuration resolves overrides and rejects a bad search limit', () => {
  const resolved = resolveConfig({ searchLimit: 10, edits: false, agentSocket: ' /tmp/agent.sock ' });
  assert.equal(resolved.searchLimit, 10);
  assert.equal(resolved.edits, false);
  assert.equal(resolved.agentSocket, '/tmp/agent.sock');
  assert.equal(resolved.source, 'dayflow');
  assert.equal(resolved.dayflow, true);
  assert.ok(resolved.databasePath.endsWith('chunks.sqlite'));
  assert.ok(resolved.journalPath.endsWith('dayflow/journal.sqlite'));

  const owned = resolveConfig({ dayflow: false });
  assert.equal(owned.source, 'owned');
  assert.equal(owned.dayflow, false);
  assert.throws(() => resolveConfig({ source: 'owned', dayflow: true }), DayflowError);

  assert.throws(
    () => resolveConfig({ searchLimit: 0 }),
    (error: unknown) => error instanceof DayflowError && error.code === 'invalid_input',
  );
  assert.throws(() => resolveConfig({ searchLimit: 201 }), DayflowError);
});

// ---------------------------------------------------------------------------
// Existing-Dayflow migration: import the app database, then cut the profile over
// ---------------------------------------------------------------------------

/**
 * A disposable directory holding one owned journal for a migration test.
 *
 * The journal lives in its own directory rather than directly under the OS temp
 * directory: opening a journal confines its parent directory's permissions, and
 * the shared temp root refuses that.
 * @returns the directory to remove and the journal path inside it.
 */
function migrationJournal(): { directory: string; journalPath: string } {
  const directory = mkdtempSync(join(tmpdir(), 'dsh-dayflow-migrate-'));
  return { directory, journalPath: join(directory, 'journal.sqlite') };
}

test('the migration imports the Dayflow database and writes the owned cutover', async () => {
  const { directory, journalPath } = migrationJournal();
  try {
    const { ctx, capture } = fakeContext();
    const { edits, entry } = installConfigEditor(ctx, { panel: true, capture: { intervalSeconds: 45 } });
    apply(ctx, { databasePath: fixture.path, journalPath });

    const response = await postMigration(capture);
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('content-type'), 'application/json; charset=utf-8');
    const body = (await response.json()) as { imported: Record<string, number>; restart: boolean };
    assert.equal(body.restart, true, 'the profile change restarts the plugin');
    // The importer reports its rows by source entity (`timeline_cards` is the
    // owned compatibility view of the `activities` table it fills).
    assert.ok((body.imported.timeline_cards ?? 0) > 0, 'the fixture timeline is imported into the owned journal');
    assert.equal(existsSync(journalPath), true, 'the import created the owned journal');

    assert.equal(edits.length, 1, 'the successful migration writes the profile exactly once');
    assert.equal(edits[0]?.entry, entry, 'the write targets this plugin entry');
    assert.deepEqual(
      edits[0]?.config,
      {
        panel: true,
        source: 'owned',
        dayflow: false,
        capture: { intervalSeconds: 45, enabled: true },
      },
      'the cutover keeps the row config and points it at the owned journal with native capture on',
    );
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test('the migration answers bridge_error when the profile cannot save configuration', async () => {
  // A bare fake context has no config editor service and no loader entry: the
  // composition callback must report that instead of importing anything.
  const { directory, journalPath } = migrationJournal();
  try {
    const { ctx, capture } = fakeContext();
    apply(ctx, { databasePath: fixture.path, journalPath });

    const response = await postMigration(capture);
    assert.equal(response.status, 500);
    assert.equal(response.headers.get('content-type'), 'application/json; charset=utf-8');
    const body = (await response.json()) as { error: string };
    assert.match(body.error, /cannot run the one-time Dayflow migration/);
    assert.match(body.error, /journal_import/);
    assert.equal(existsSync(journalPath), false, 'a profile that cannot cut over imports nothing');
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test('a migration whose import fails writes no configuration', async () => {
  const { directory, journalPath } = migrationJournal();
  try {
    const { ctx, capture } = fakeContext();
    const { edits } = installConfigEditor(ctx);
    apply(ctx, { databasePath: join(tmpdir(), `dsh-dayflow-missing-db-${randomUUID()}.sqlite`), journalPath });

    const response = await postMigration(capture);
    assert.equal(response.status, 503, 'a missing source database is a database_error');
    const body = (await response.json()) as { error: string };
    assert.equal(typeof body.error, 'string');
    assert.equal(edits.length, 0, 'a failed import never touches the profile');
    assert.equal(existsSync(journalPath), false, 'a failed import creates no owned journal');
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

// ---------------------------------------------------------------------------
// The direct analysis endpoint (0.15): the composition's bridge
// ---------------------------------------------------------------------------

/** One analysis endpoint profile block, as the profile would write it. */
const PROFILE_ENDPOINT = { baseUrl: 'https://api.deepseek.com', model: 'deepseek-flash', label: 'DeepSeek' };

/**
 * Serve a tiny OpenAI-compatible answer on a loopback port for one test.
 *
 * The endpoint save probes before it writes, so a composition test that saves a
 * key needs a real HTTP answer; a loopback stub keeps that probe off the network
 * and deterministic.
 * @param status - the HTTP status to answer with; 200 carries a chat completion.
 * @returns the base URL and a close function.
 */
function loopbackChat(status = 200): Promise<{ baseUrl: string; close: () => Promise<void> }> {
  return new Promise((resolve, reject) => {
    const server = createServer((request, response) => {
      request.resume();
      request.on('end', () => {
        response.writeHead(status, { 'content-type': 'application/json' });
        response.end(
          JSON.stringify({
            model: 'stub-model',
            choices: [{ message: { role: 'assistant', content: '{"title":"ok"}' } }],
          }),
        );
      });
    });
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      if (address === null || typeof address === 'string') {
        reject(new Error('the loopback stub did not bind a port'));
        return;
      }
      resolve({
        baseUrl: `http://127.0.0.1:${String(address.port)}`,
        close: () =>
          new Promise<void>((done, failed) => {
            server.close((error) => (error === undefined || error === null ? done() : failed(error)));
          }),
      });
    });
  });
}

/**
 * Give a fake context the host credential service the endpoint bridge writes
 * through, layering over whatever `get` the config-editor helper installed.
 * @param ctx - the fake context.
 * @param service - what `get('credentials')` answers; undefined mounts none.
 */
function installCredentials(
  ctx: Context,
  service: Record<string, unknown> | undefined,
): { sets: { ref: string; value: string }[]; unsets: string[] } {
  const sets: { ref: string; value: string }[] = [];
  const unsets: string[] = [];
  const host = ctx as unknown as { get?: (name: string) => unknown };
  const previous = host.get;
  let stored: string | undefined = typeof service?.stored === 'string' ? service.stored : undefined;
  const mounted = {
    async resolve(ref: string) {
      return stored === undefined ? undefined : { value: stored, source: 'file' };
    },
    async describe(ref: string) {
      return {
        configured: stored !== undefined,
        writable: true,
        source: 'file',
        ...(stored === undefined ? {} : { masked: `${stored.slice(0, 3)}…${stored.slice(-4)}` }),
      };
    },
    async set(ref: string, value: string) {
      sets.push({ ref, value });
      stored = value;
    },
    async unset(ref: string) {
      unsets.push(ref);
      stored = undefined;
    },
  };
  host.get = (name) => (name === 'credentials' ? mounted : previous?.(name));
  return { sets, unsets };
}

/** GET the analysis endpoint route. */
async function getAnalysisEndpoint(capture: Capture): Promise<Response> {
  const fetch = capture.fetchers.get('/api/dayflow/analysis/endpoint');
  assert.ok(fetch, 'the analysis endpoint route is registered');
  return fetch(new Request('http://127.0.0.1/api/dayflow/analysis/endpoint'));
}

/** POST one body to the analysis endpoint route. */
async function postAnalysisEndpoint(capture: Capture, body: unknown): Promise<Response> {
  const fetch = capture.fetchers.get('/api/dayflow/analysis/endpoint');
  assert.ok(fetch, 'the analysis endpoint route is registered');
  return fetch(
    new Request('http://127.0.0.1/api/dayflow/analysis/endpoint', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    }),
  );
}

test('the analysis endpoint route reads the profile endpoint and a masked credential', async () => {
  const { ctx, capture } = fakeContext();
  installConfigEditor(ctx);
  installCredentials(ctx, { stored: 'sk-abcdefghijklmnop' });
  apply(ctx, {
    databasePath: fixture.path,
    analysis: { consent: 'cloud', endpoint: PROFILE_ENDPOINT },
  });

  const response = await getAnalysisEndpoint(capture);
  assert.equal(response.status, 200);
  const text = await response.text();
  assert.doesNotMatch(text, /sk-abcdefghijklmnop/, 'the GET never returns the key');
  assert.deepEqual(JSON.parse(text) as unknown, {
    endpoint: PROFILE_ENDPOINT,
    credential: { configured: true, writable: true, source: 'file', masked: 'sk-…mnop' },
  });
});

test('the analysis endpoint route probes, saves the key, and merges the endpoint into the profile', async () => {
  const server = await loopbackChat();
  try {
    const { ctx, capture } = fakeContext();
    const { edits, entry } = installConfigEditor(ctx, {
      panel: true,
      analysis: { consent: 'cloud', provider: 'deepseek', model: 'deepseek-chat', windowMinutes: 15 },
    });
    const credentials = installCredentials(ctx, {});
    apply(ctx, { databasePath: fixture.path });

    const response = await postAnalysisEndpoint(capture, {
      baseUrl: ` ${server.baseUrl}/v1/ `,
      model: ' glm-4.6 ',
      label: ' 智谱 GLM ',
      apiKey: 'sk-glm-key',
    });
    assert.equal(response.status, 200);
    const body = (await response.json()) as { saved: boolean; endpoint: unknown; credential: unknown };
    assert.equal(body.saved, true);
    assert.deepEqual(body.endpoint, {
      baseUrl: `${server.baseUrl}/v1`,
      model: 'glm-4.6',
      label: '智谱 GLM',
    });

    assert.deepEqual(credentials.sets, [{ ref: 'DAYFLOW_ANALYSIS_API_KEY', value: 'sk-glm-key' }]);
    assert.equal(edits.length, 1, 'the route writes the profile exactly once');
    assert.equal(edits[0]?.entry, entry);
    const written = edits[0]?.config as { analysis?: Record<string, unknown> };
    assert.deepEqual(written.analysis, {
      consent: 'cloud',
      provider: 'deepseek',
      model: 'deepseek-chat',
      windowMinutes: 15,
      endpoint: {
        baseUrl: `${server.baseUrl}/v1`,
        model: 'glm-4.6',
        label: '智谱 GLM',
      },
    });
  } finally {
    await server.close();
  }
});

test('the analysis endpoint route clears the key and the endpoint block separately', async () => {
  const { ctx, capture } = fakeContext();
  const { edits } = installConfigEditor(ctx, {
    panel: true,
    analysis: { consent: 'cloud', provider: 'deepseek', model: 'deepseek-chat', endpoint: PROFILE_ENDPOINT },
  });
  const credentials = installCredentials(ctx, { stored: 'sk-stored' });
  apply(ctx, { databasePath: fixture.path });

  const keyCleared = await postAnalysisEndpoint(capture, { clearKey: true });
  assert.equal(keyCleared.status, 200);
  assert.deepEqual(credentials.unsets, ['DAYFLOW_ANALYSIS_API_KEY']);
  assert.equal(edits.length, 0, 'a key-only change never rewrites the profile');

  const endpointCleared = await postAnalysisEndpoint(capture, { baseUrl: '', model: '' });
  assert.equal(endpointCleared.status, 200);
  assert.equal(edits.length, 1);
  const written = edits[0]?.config as { analysis?: Record<string, unknown> };
  assert.equal('endpoint' in (written.analysis ?? {}), false, 'the endpoint block is removed');
  assert.equal(written.analysis?.provider, 'deepseek', 'the rest of the analysis block survives');
});

test('the analysis endpoint route answers 503 without a credential service or config editor', async () => {
  const noCredentials = fakeContext();
  installConfigEditor(noCredentials.ctx);
  apply(noCredentials.ctx, { databasePath: fixture.path });

  const readOnlyCredential = await getAnalysisEndpoint(noCredentials.capture);
  assert.equal(readOnlyCredential.status, 200);
  const view = (await readOnlyCredential.json()) as { credential: { configured: boolean; writable: boolean } };
  assert.deepEqual(view.credential, { configured: false, writable: false });

  const refused = await postAnalysisEndpoint(noCredentials.capture, { clearKey: true });
  assert.equal(refused.status, 503);
  const error = (await refused.json()) as { error: string };
  assert.match(error.error, /cannot store the analysis endpoint/);

  // A profile with no config editor cannot persist the endpoint block either.
  const noEditor = fakeContext();
  installCredentials(noEditor.ctx, { stored: 'sk-x' });
  apply(noEditor.ctx, { databasePath: fixture.path });
  const noEditorResponse = await postAnalysisEndpoint(noEditor.capture, {
    baseUrl: 'https://api.deepseek.com',
    model: 'm',
    apiKey: 'sk-new',
  });
  assert.equal(noEditorResponse.status, 503);
});
