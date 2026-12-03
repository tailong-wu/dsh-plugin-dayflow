/**
 * Host half of the panel: the day, month, week, and insights payload builders
 * and the panel's exact Fetch routes.
 */
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, utimesSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import type { Server, Socket } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';

import { recordScreenshotRow } from '../src/capture/state.js';
import { formatDayKey, dayWindowContaining } from '../src/day.js';
import { importDayflowDatabase, openJournal } from '../src/journal.js';
import { defaultFramesDirectory, defaultVideosDirectory } from '../src/paths.js';
import { addMemoryClaim, supersedeMemoryClaim } from '../src/memory.js';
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
  shiftDayKey,
} from '../src/panel-contract.js';
import type {
  PanelActivityDeleteResponse,
  PanelActivityUpdateResponse,
  PanelAnalysisSetupRequest,
  PanelAnalysisSetupResponse,
  PanelCaptureEnableResponse,
  PanelCaptureStatusResponse,
  PanelConfig,
  PanelMigrationResponse,
  PanelDay,
  PanelError,
  PanelGoalSetResponse,
  PanelInsights,
  PanelMonth,
  PanelStoragePruneResponse,
  PanelStorageResponse,
  PanelWeek,
} from '../src/panel-contract.js';
import type { ResolvedConfig } from '../src/config.js';
import { DayflowError } from '../src/errors.js';
import {
  buildPanelDay,
  buildPanelInsights,
  buildPanelMonth,
  buildPanelWeek,
  registerPanelRoutes,
} from '../src/panel.js';
import type { PanelRouteOptions } from '../src/panel.js';
import { saveReflection } from '../src/reflections.js';
import { decideReviewItem, proposeReviewItem } from '../src/review.js';
import { attachTaskSession, createLongTask, updateLongTaskStatus } from '../src/tasks.js';
import { createFixtureDatabase } from './fixtures/database.js';
import { makeRuntime } from './helpers.js';

const fixture = createFixtureDatabase();
after(() => {
  fixture.cleanup();
});

interface RegisteredRoute {
  path: string;
  methods: readonly string[];
  requestBody: string;
  fetch: (request: Request) => Promise<Response>;
}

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

/**
 * POST one body to a registered write route the way the browser would.
 * @param routes - the registered routes.
 * @param path - the exact route to call.
 * @param body - a JSON-able value, or a raw string sent verbatim.
 * @returns the route's answer.
 */
async function postJson(
  routes: Map<string, RegisteredRoute>,
  path: string,
  body: unknown,
): Promise<Response> {
  const route = routes.get(path);
  assert.ok(route, `route ${path} is not registered`);
  return route.fetch(
    new Request(`http://127.0.0.1${path}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: typeof body === 'string' ? body : JSON.stringify(body),
    }),
  );
}

const insightsDirectory = mkdtempSync(join(tmpdir(), 'dsh-dayflow-panel-insights-'));
after(() => {
  rmSync(insightsDirectory, { recursive: true, force: true });
});

let journalCounter = 0;

/** A fresh journal path inside the disposable insights directory. */
function journalFile(label: string): string {
  journalCounter += 1;
  return join(insightsDirectory, `${label}-${journalCounter}.sqlite`);
}

/** A seeded row's id; a missing one would be a store bug, so fail loudly. */
function requiredId(id: number | undefined): number {
  assert.ok(id !== undefined, 'a seeded row must carry an id');
  return id;
}

interface SeededJournal {
  journalPath: string;
  recentDay: string;
  activeTaskId: number;
  agentTaskId: number;
  pausedTaskId: number;
  proposedReviewId: number;
  supersededClaimId: number;
  replacementClaimId: number;
  keptClaimId: number;
}

/**
 * Seed one disposable journal with a row of every kind the Insights tab shows,
 * plus the rows it must hide: a paused task, a decided review item, and a
 * superseded claim.
 * @returns the journal path and the ids the assertions refer to.
 */
function seedInsightsJournal(): SeededJournal {
  const journalPath = journalFile('insights');
  const recentDay = formatDayKey(new Date());
  const db = openJournal(journalPath);
  try {
    const activeTask = createLongTask(db, {
      title: 'Ship the panel',
      description: 'Finish the Insights tab.',
      target_date: '2027-01-31',
      categories: ['Work'],
      apps: ['Code'],
    });
    attachTaskSession(db, activeTask.id, { day: shiftDayKey(recentDay, -1), minutes: 25, note: 'wireframe' });
    attachTaskSession(db, activeTask.id, { day: recentDay, minutes: 35, note: 'build' });

    const pausedTask = createLongTask(db, { title: 'Paused experiment' });
    updateLongTaskStatus(db, pausedTask.id, 'paused');
    const agentTask = createLongTask(db, { title: 'Agent-raised cleanup', origin: 'agent', proposed_by: 'lead' });

    const openReview = proposeReviewItem(db, {
      kind: 'loop',
      title: 'Late starts',
      confidence: 0.8,
      source_day: recentDay,
    });
    const proposedReviewId = requiredId(openReview.item?.id);
    const decidedReview = proposeReviewItem(db, { kind: 'improvement', title: 'Already decided', confidence: 0.6 });
    decideReviewItem(db, requiredId(decidedReview.item?.id), 'reject');

    const supersededClaim = addMemoryClaim(db, {
      kind: 'preference',
      subject: 'release ritual',
      body: 'Tag only after the notes are written.',
      observed_on: shiftDayKey(recentDay, -40),
      confidence: 0.6,
    });
    const replacement = supersedeMemoryClaim(db, supersededClaim.id, {
      body: 'Tag after the notes, then publish the changelog.',
      observed_on: shiftDayKey(recentDay, -35),
    });
    const keptClaim = addMemoryClaim(db, {
      kind: 'correction',
      subject: 'day boundary',
      body: 'Days start at 4 AM.',
      observed_on: shiftDayKey(recentDay, -38),
      confidence: 0.9,
    });

    saveReflection(db, { kind: 'day', period: shiftDayKey(recentDay, -2), body: 'Shipped the day route.' });
    saveReflection(db, { kind: 'day', period: shiftDayKey(recentDay, -3), body: 'Wrote the contract.' });

    return {
      journalPath,
      recentDay,
      activeTaskId: activeTask.id,
      agentTaskId: agentTask.id,
      pausedTaskId: pausedTask.id,
      proposedReviewId,
      supersededClaimId: supersededClaim.id,
      replacementClaimId: replacement.id,
      keptClaimId: keptClaim.id,
    };
  } finally {
    db.close();
  }
}

test('the panel payload matches the tools for a day', () => {
  const runtime = makeRuntime(fixture.path);
  const payload = buildPanelDay(runtime, '2026-10-19');

  assert.equal(payload.date, '2026-10-19');
  assert.equal(payload.day_boundary_hour, 4);
  assert.equal(payload.cards.length, 7);
  assert.equal(payload.tracked_minutes, 138);
  assert.equal(payload.pending_batches, 0);
  assert.equal(payload.edits_enabled, false);
  assert.equal(payload.cards[0]?.title, 'Writing the DSH plugin');
  assert.deepEqual(
    payload.categories.map((category) => category.name),
    ['Work', 'Personal', 'Idle', 'Distraction'],
  );
  assert.equal(payload.categories[0]?.color_hex, '#B984FF');
  assert.equal(typeof payload.today, 'string');
  assert.ok(payload.last_capture_at !== undefined);

  // The day route also carries the user's own goal and review marks.
  assert.ok(payload.goal !== null);
  assert.equal(payload.goal?.focus_minutes, 240);
  assert.equal(payload.goal?.distraction_limit_minutes, 60);
  assert.equal(payload.goal?.is_skipped, false);
  assert.deepEqual(payload.goal?.focus_categories, [
    { name: 'Work', color_hex: '#6A7EFF' },
    { name: 'Communication', color_hex: '#FFAE8C' },
  ]);
  assert.deepEqual(payload.goal?.distraction_categories, [{ name: 'Distraction', color_hex: '#FF6B6B' }]);

  assert.equal(payload.ratings?.length, 3);
  const firstRating = payload.ratings?.[0];
  assert.ok(firstRating);
  assert.equal(firstRating.rating, 'focused');
  assert.equal(firstRating.record_id, 1);
  assert.equal(firstRating.title, 'Writing the DSH plugin');
  assert.match(firstRating.start, /^2026-10-19T09:12:00[+-]\d{2}:\d{2}$/);
  assert.match(firstRating.end, /^2026-10-19T09:40:00[+-]\d{2}:\d{2}$/);
  assert.deepEqual(
    payload.ratings?.map(({ rating, record_id, title }) => ({ rating, record_id, title })),
    [
      { rating: 'focused', record_id: 1, title: 'Writing the DSH plugin' },
      { rating: 'distracted', record_id: 4, title: 'YouTube break' },
      { rating: 'neutral', record_id: 5, title: 'No screen activity' },
    ],
  );
});

test('a day without a goal keeps the goal null and the ratings empty', () => {
  const runtime = makeRuntime(fixture.path);
  const payload = buildPanelDay(runtime, '2026-10-18');
  assert.equal(payload.goal, null);
  assert.deepEqual(payload.ratings, []);
});

test('a category without a stored color falls back to the neutral token color', () => {
  const runtime = makeRuntime(fixture.path, { categories: [] });
  const payload = buildPanelDay(runtime, '2026-10-19');
  assert.equal(payload.categories[0]?.color_hex, '#A0AEC0');
});

test('the day route answers JSON and rejects an impossible date', async () => {
  const routes = fakeHost(makeRuntime(fixture.path));
  assert.deepEqual(
    [...routes.keys()].sort(),
    [
      PANEL_DAY_PATH,
      PANEL_GOAL_SET_PATH,
      PANEL_ACTIVITIES_PATH,
      PANEL_MONTH_PATH,
      PANEL_WEEK_PATH,
      PANEL_ICON_PATH,
      PANEL_INSIGHTS_PATH,
      PANEL_CONFIG_PATH,
      PANEL_CAPTURE_STATUS_PATH,
      PANEL_CAPTURE_ENABLE_PATH,
      PANEL_CARD_MEDIA_PATH,
      PANEL_TASK_ADD_PATH,
      PANEL_MEMORY_ADD_PATH,
      PANEL_REFLECTION_ADD_PATH,
      PANEL_TASK_SCAN_PATH,
      PANEL_TASK_LINK_PATH,
      PANEL_CAPTURE_PAUSE_PATH,
      PANEL_ANALYSIS_STATUS_PATH,
      PANEL_ANALYSIS_SETUP_PATH,
      PANEL_ANALYSIS_ENDPOINT_PATH,
      PANEL_AUTOMATION_STATUS_PATH,
      PANEL_REVIEW_DECIDE_PATH,
      PANEL_TASK_ATTACH_PATH,
      PANEL_TASK_DETACH_PATH,
      PANEL_SETUP_MIGRATE_PATH,
      PANEL_SETTINGS_PATH,
      PANEL_STORAGE_PATH,
      PANEL_STORAGE_PRUNE_PATH,
      PANEL_MEDIA_PATH,
    ].sort(),
  );

  // Twenty-nine exact paths carry the thirty-one routes of this patch: the
  // settings and analysis-endpoint paths own both a GET and a POST, and every
  // other path owns one method. The split is fourteen reads and seventeen
  // writes: the analysis-endpoint read is the newest GET, its save the newest
  // POST.
  const methodRoutes = [...routes.values()].flatMap((route) =>
    route.methods.map((method) => `${method} ${route.path}`),
  );
  assert.equal(routes.size, 29);
  assert.equal(methodRoutes.length, 31);
  assert.equal(methodRoutes.filter((entry) => entry.startsWith('GET ')).length, 14);
  assert.equal(methodRoutes.filter((entry) => entry.startsWith('POST ')).length, 17);

  // Both quick-look routes are reads: the card media query is a GET, and the
  // byte route it points at is a GET with the same buffered-request registry.
  for (const path of [PANEL_CARD_MEDIA_PATH, PANEL_MEDIA_PATH]) {
    const quickLook = routes.get(path);
    assert.ok(quickLook, `route ${path} is registered`);
    assert.deepEqual([...quickLook.methods], ['GET']);
    assert.equal(quickLook.requestBody, 'buffered');
  }

  const storage = routes.get(PANEL_STORAGE_PATH);
  assert.ok(storage);
  assert.deepEqual([...storage.methods], ['GET']);
  assert.equal(storage.requestBody, 'buffered');

  const storagePrune = routes.get(PANEL_STORAGE_PRUNE_PATH);
  assert.ok(storagePrune);
  assert.deepEqual([...storagePrune.methods], ['POST']);
  assert.equal(storagePrune.requestBody, 'buffered');

  const settings = routes.get(PANEL_SETTINGS_PATH);
  assert.ok(settings);
  assert.deepEqual([...settings.methods], ['GET', 'POST']);
  assert.equal(settings.requestBody, 'buffered');

  const day = routes.get(PANEL_DAY_PATH);
  assert.ok(day);
  assert.deepEqual([...day.methods], ['GET']);
  assert.equal(day.requestBody, 'buffered');

  const ok = await day.fetch(new Request(`http://127.0.0.1${PANEL_DAY_PATH}?date=2026-10-19`));
  assert.equal(ok.status, 200);
  assert.equal(ok.headers.get('content-type'), 'application/json; charset=utf-8');
  assert.equal(ok.headers.get('cache-control'), 'no-store');
  const payload = (await ok.json()) as PanelDay;
  assert.equal(payload.date, '2026-10-19');
  assert.equal(payload.cards.length, 7);
  assert.equal(payload.goal?.focus_minutes, 240);
  assert.equal(payload.ratings?.length, 3);

  const bad = await day.fetch(new Request(`http://127.0.0.1${PANEL_DAY_PATH}?date=2026-02-30`));
  assert.equal(bad.status, 400);
  assert.match(((await bad.json()) as { error: string }).error, /YYYY-MM-DD/);

  const today = await day.fetch(new Request(`http://127.0.0.1${PANEL_DAY_PATH}`));
  assert.equal(today.status, 200);
  assert.equal(typeof ((await today.json()) as PanelDay).date, 'string');
});

// ---------------------------------------------------------------------------
// Goal setting: the owned write route and the Dayflow edit gate
// ---------------------------------------------------------------------------

/** A runtime that reads and writes the owned journal instead of Dayflow. */
function ownedRuntime(journalPath: string): ReturnType<typeof makeRuntime> {
  return makeRuntime('/nonexistent/dayflow/chunks.sqlite', { journalPath, source: 'owned', dayflow: false });
}

test('the goal route sets an owned day goal with category colors and the day route reads it', async () => {
  const journalPath = journalFile('goal-owned');
  const seed = openJournal(journalPath);
  try {
    const insert = seed.prepare('INSERT INTO categories (source_id, source_key, name, color_hex) VALUES (?, ?, ?, ?)');
    insert.run('manual', 'category:work', 'Work', '#6A7EFF');
    insert.run('manual', 'category:distraction', 'Distraction', '#FF6B6B');
  } finally {
    seed.close();
  }
  const runtime = ownedRuntime(journalPath);
  const routes = fakeHost(runtime);
  const goalRoute = routes.get(PANEL_GOAL_SET_PATH);
  assert.ok(goalRoute);
  assert.deepEqual([...goalRoute.methods], ['POST']);
  assert.equal(goalRoute.requestBody, 'buffered');

  const response = await postJson(routes, PANEL_GOAL_SET_PATH, {
    date: '2026-11-20',
    focus_minutes: 240,
    distraction_limit_minutes: 60,
    // A messy list: blank and repeated names are cleaned, and the first
    // position of a repeated name wins.
    focus_categories: [' Work ', 'Deep Work', 'Work', ''],
    distraction_categories: ['Distraction'],
  });
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('content-type'), 'application/json; charset=utf-8');
  assert.equal(response.headers.get('cache-control'), 'no-store');
  const payload = (await response.json()) as PanelGoalSetResponse;
  assert.deepEqual(payload, {
    goal: {
      focus_minutes: 240,
      distraction_limit_minutes: 60,
      is_skipped: false,
      focus_categories: [{ name: 'Work', color_hex: '#6A7EFF' }, { name: 'Deep Work' }],
      distraction_categories: [{ name: 'Distraction', color_hex: '#FF6B6B' }],
    },
  });

  // The same goal rides on the existing day route, so the panel can refresh
  // with the one read it already makes.
  const dayRoute = routes.get(PANEL_DAY_PATH);
  assert.ok(dayRoute);
  const dayResponse = await dayRoute.fetch(new Request(`http://127.0.0.1${PANEL_DAY_PATH}?date=2026-11-20`));
  assert.equal(dayResponse.status, 200);
  assert.deepEqual(((await dayResponse.json()) as PanelDay).goal, payload.goal);
});

test('setting the same day goal again replaces it in the owned journal', async () => {
  const journalPath = journalFile('goal-replace');
  const runtime = ownedRuntime(journalPath);
  const routes = fakeHost(runtime);

  const first = await postJson(routes, PANEL_GOAL_SET_PATH, {
    date: '2026-11-21',
    focus_minutes: 240,
    distraction_limit_minutes: 60,
    focus_categories: ['Work'],
    distraction_categories: ['Distraction'],
  });
  assert.equal(first.status, 200);

  const second = await postJson(routes, PANEL_GOAL_SET_PATH, {
    date: '2026-11-21',
    focus_minutes: 300,
    focus_categories: ['Writing'],
    distraction_categories: [],
  });
  assert.equal(second.status, 200);
  const payload = (await second.json()) as PanelGoalSetResponse;
  assert.deepEqual(payload.goal, {
    focus_minutes: 300,
    is_skipped: false,
    focus_categories: [{ name: 'Writing' }],
    distraction_categories: [],
  });
  assert.equal(payload.goal !== null && 'distraction_limit_minutes' in payload.goal, false);

  // One goal row and one category row: a second set replaces rather than stacks.
  const db = openJournal(journalPath);
  try {
    const goalRows = db.prepare('SELECT id FROM goals').all() as unknown[];
    assert.equal(goalRows.length, 1);
    const categoryRows = db
      .prepare('SELECT category_name, role FROM goal_categories ORDER BY id')
      .all() as Record<string, unknown>[];
    assert.deepEqual(categoryRows.map((row) => [row.category_name, row.role]), [['Writing', 'focus']]);
  } finally {
    db.close();
  }
});

test('a goal save beside an imported row adds a manual row the day route then prefers', async () => {
  const journalPath = journalFile('goal-manual-vs-imported');
  const seed = openJournal(journalPath);
  let importedId = 0;
  try {
    const inserted = seed
      .prepare(
        `INSERT INTO goals (source_id, source_key, day, focus_minutes, distraction_limit_minutes, payload_json)
         VALUES ('dayflow', '2026-11-22', '2026-11-22', 120, 30, '{"is_skipped":true}')`,
      )
      .run();
    importedId = Number(inserted.lastInsertRowid);
    seed
      .prepare(
        `INSERT INTO goal_categories (source_id, source_key, goal_id, category_name, role, payload_json)
         VALUES ('dayflow', 'imported:focus:Work', ?, 'Work', 'focus', '{"category_name":"Work","role":"focus"}')`,
      )
      .run(importedId);
  } finally {
    seed.close();
  }
  const runtime = ownedRuntime(journalPath);
  const routes = fakeHost(runtime);
  const dayRoute = routes.get(PANEL_DAY_PATH);
  assert.ok(dayRoute);

  // Before the save the imported goal is what the day route reads.
  const before = (await (
    await dayRoute.fetch(new Request(`http://127.0.0.1${PANEL_DAY_PATH}?date=2026-11-22`))
  ).json()) as PanelDay;
  assert.equal(before.goal?.focus_minutes, 120);

  const response = await postJson(routes, PANEL_GOAL_SET_PATH, {
    date: '2026-11-22',
    focus_minutes: 240,
    distraction_limit_minutes: 60,
    focus_categories: ['Writing'],
    distraction_categories: [],
  });
  assert.equal(response.status, 200);
  const saved = (await response.json()) as PanelGoalSetResponse;
  assert.deepEqual(saved.goal, {
    focus_minutes: 240,
    distraction_limit_minutes: 60,
    is_skipped: false,
    focus_categories: [{ name: 'Writing' }],
    distraction_categories: [],
  });

  // The save added a manual row; the imported row and its categories stay as imported.
  const db = openJournal(journalPath);
  try {
    const rows = db
      .prepare(
        `SELECT id, source_id, focus_minutes, distraction_limit_minutes, payload_json FROM goals
          WHERE day = ? ORDER BY id`,
      )
      .all('2026-11-22') as Record<string, unknown>[];
    assert.equal(rows.length, 2, 'the imported row is not replaced, a manual row is added');
    assert.equal(rows[0]?.id, importedId);
    assert.equal(rows[0]?.source_id, 'dayflow');
    assert.equal(rows[0]?.focus_minutes, 120);
    assert.deepEqual(JSON.parse(String(rows[0]?.payload_json)), { is_skipped: true });
    assert.equal(rows[1]?.source_id, 'manual');
    assert.equal(rows[1]?.focus_minutes, 240);
  } finally {
    db.close();
  }

  // The day route now reports the panel-set manual goal.
  const after = (await (
    await dayRoute.fetch(new Request(`http://127.0.0.1${PANEL_DAY_PATH}?date=2026-11-22`))
  ).json()) as PanelDay;
  assert.deepEqual(after.goal, saved.goal);

  // A second save updates that same manual row instead of adding another one.
  const again = await postJson(routes, PANEL_GOAL_SET_PATH, { date: '2026-11-22', focus_minutes: 300 });
  assert.equal(again.status, 200);
  const db2 = openJournal(journalPath);
  try {
    const rows = db2
      .prepare('SELECT source_id, focus_minutes FROM goals WHERE day = ? ORDER BY id')
      .all('2026-11-22') as Record<string, unknown>[];
    assert.equal(rows.length, 2);
    assert.deepEqual(rows.map((row) => [row.source_id, row.focus_minutes]), [
      ['dayflow', 120],
      ['manual', 300],
    ]);
  } finally {
    db2.close();
  }
});

test('the goal route dates an omitted date to the current Dayflow day', async () => {
  const journalPath = journalFile('goal-today');
  const runtime = ownedRuntime(journalPath);
  const routes = fakeHost(runtime);

  const response = await postJson(routes, PANEL_GOAL_SET_PATH, { focus_minutes: 90 });
  assert.equal(response.status, 200);
  const payload = (await response.json()) as PanelGoalSetResponse;
  assert.deepEqual(payload.goal, {
    focus_minutes: 90,
    is_skipped: false,
    focus_categories: [],
    distraction_categories: [],
  });

  // The goal is stored on the 04:00 day containing now, which is the day the
  // panel's default day read covers.
  const today = dayWindowContaining(new Date()).dayKey;
  const db = openJournal(journalPath);
  try {
    const rows = db.prepare('SELECT day FROM goals').all() as Record<string, unknown>[];
    assert.deepEqual(rows.map((row) => row.day), [today]);
  } finally {
    db.close();
  }
  assert.deepEqual(buildPanelDay(runtime).goal, payload.goal);
});

test('the goal route rejects invalid input with a 400 and writes nothing', async () => {
  const journalPath = journalFile('goal-invalid');
  const runtime = ownedRuntime(journalPath);
  const routes = fakeHost(runtime);

  const cases: readonly [string, unknown][] = [
    ['a missing focus target', {}],
    ['a negative focus target', { focus_minutes: -1 }],
    ['a fractional focus target', { focus_minutes: 1.5 }],
    ['a focus target past a whole day', { focus_minutes: 1441 }],
    ['a string focus target', { focus_minutes: '240' }],
    ['a negative distraction limit', { focus_minutes: 60, distraction_limit_minutes: -5 }],
    ['a fractional distraction limit', { focus_minutes: 60, distraction_limit_minutes: 0.5 }],
    ['a distraction limit past a whole day', { focus_minutes: 60, distraction_limit_minutes: 1441 }],
    ['a non-string date', { date: 7, focus_minutes: 60 }],
    ['an impossible date', { date: '2026-02-30', focus_minutes: 60 }],
    ['category names that are not a list', { focus_minutes: 60, focus_categories: 'Work' }],
    ['a category name that is not a string', { focus_minutes: 60, focus_categories: [7] }],
    [
      'too many category names',
      { focus_minutes: 60, focus_categories: Array.from({ length: 21 }, (_, index) => `category ${String(index)}`) },
    ],
  ];
  for (const [label, body] of cases) {
    const response = await postJson(routes, PANEL_GOAL_SET_PATH, body);
    assert.equal(response.status, 400, label);
    assert.equal(response.headers.get('content-type'), 'application/json; charset=utf-8', label);
    const error = (await response.json()) as PanelError;
    assert.equal(typeof error.error, 'string', label);
  }

  const malformed = await postJson(routes, PANEL_GOAL_SET_PATH, '{not json');
  assert.equal(malformed.status, 400);
  assert.match(((await malformed.json()) as PanelError).error, /Invalid JSON body/);
  assert.equal(existsSync(journalPath), false, 'invalid input never creates or writes the journal');

  // A refusal does not poison the route: a valid body still writes the goal.
  const ok = await postJson(routes, PANEL_GOAL_SET_PATH, { date: '2026-11-27', focus_minutes: 60 });
  assert.equal(ok.status, 200);
});

test('the goal route refuses a Dayflow write while edits are off and writes nothing', async () => {
  const journalPath = journalFile('goal-edits-off');
  // The default runtime reads Dayflow and reports the app's edit switch as off.
  const runtime = makeRuntime(fixture.path, { journalPath });
  const routes = fakeHost(runtime);

  const response = await postJson(routes, PANEL_GOAL_SET_PATH, { date: '2026-10-19', focus_minutes: 120 });
  assert.equal(response.status, 500);
  assert.equal(response.headers.get('content-type'), 'application/json; charset=utf-8');
  const error = (await response.json()) as PanelError;
  assert.match(error.error, /Editing is off/);
  assert.equal(existsSync(journalPath), false, 'a refused Dayflow write never touches the owned journal');

  // The Dayflow database still reports the goal it had: nothing was written.
  const dayRoute = routes.get(PANEL_DAY_PATH);
  assert.ok(dayRoute);
  const day = (await (await dayRoute.fetch(new Request(`http://127.0.0.1${PANEL_DAY_PATH}?date=2026-10-19`))).json()) as PanelDay;
  assert.equal(day.goal?.focus_minutes, 240);
});

test('a Dayflow goal write with no app bridge answers a 500 JSON error', async () => {
  const runtime = makeRuntime(fixture.path, {
    journalPath: journalFile('goal-offline'),
    editsEnabled: true,
    agentSocket: join(tmpdir(), `dsh-dayflow-goal-offline-${String(process.pid)}.sock`),
  });
  const routes = fakeHost(runtime);

  const response = await postJson(routes, PANEL_GOAL_SET_PATH, { date: '2026-10-19', focus_minutes: 120 });
  assert.equal(response.status, 500);
  assert.equal(response.headers.get('content-type'), 'application/json; charset=utf-8');
  const error = (await response.json()) as PanelError;
  assert.match(error.error, /edit bridge is not listening/);
});

// ---------------------------------------------------------------------------
// Card review/edit: the owned write route and the Dayflow edit gate
// ---------------------------------------------------------------------------

/** The day the card-route tests seed and read. */
const CARD_DAY = '2026-11-22';

/** One bridge request the fake Dayflow app received. */
interface PanelBridgeRequest {
  protocol_version: number;
  operation: string;
  arguments: Record<string, unknown>;
}

/**
 * Start a fake Dayflow edit bridge that records requests and answers ok.
 * @returns the socket path, the recorded requests, and a close helper.
 */
async function startFakeBridge(): Promise<{
  socketPath: string;
  requests: PanelBridgeRequest[];
  close: () => Promise<void>;
}> {
  // Keep the socket path short: macOS bounds a Unix-domain socket path at 104 bytes.
  const socketPath = join(tmpdir(), `dsh-df-${randomUUID().slice(0, 8)}.sock`);
  const requests: PanelBridgeRequest[] = [];
  const server: Server = createServer((socket: Socket) => {
    let received = '';
    socket.setEncoding('utf8');
    socket.on('data', (chunk: string) => {
      received += chunk;
      const newline = received.indexOf('\n');
      if (newline === -1) return;
      const request = JSON.parse(received.slice(0, newline)) as PanelBridgeRequest;
      requests.push(request);
      socket.end(`${JSON.stringify({ ok: true, data: { updated: true, record_id: request.arguments.record_id } })}\n`);
    });
  });
  await new Promise<void>((resolve) => {
    server.listen(socketPath, resolve);
  });
  return {
    socketPath,
    requests,
    close: () =>
      new Promise<void>((resolve) => {
        server.close(() => resolve());
        rmSync(socketPath, { force: true });
      }),
  };
}

/**
 * Seed one owned journal with two cards on {@link CARD_DAY}, the first with an
 * observation and an app payload key the marker must preserve.
 * @param journalPath - the disposable journal to seed.
 */
function seedOwnedCards(journalPath: string): void {
  const db = openJournal(journalPath);
  try {
    const insertActivity = db.prepare(
      `INSERT INTO activities
         (id, source_id, source_key, start, end, start_ts, end_ts, day, title, summary, category, payload_json)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    );
    const cards: readonly { id: number; title: string; category: string; hour: number; payload: string | null }[] = [
      { id: 1, title: 'Deep work block', category: 'Work', hour: 9, payload: JSON.stringify({ app: { label: 'Cursor' } }) },
      { id: 2, title: 'Reading break', category: 'Personal', hour: 11, payload: null },
    ];
    for (const card of cards) {
      const start = new Date(2026, 10, 22, card.hour, 0, 0);
      const end = new Date(start.getTime() + 25 * 60_000);
      insertActivity.run(
        card.id,
        'dayflow',
        `card:${String(card.id)}`,
        start.toISOString(),
        end.toISOString(),
        Math.floor(start.getTime() / 1000),
        Math.floor(end.getTime() / 1000),
        CARD_DAY,
        card.title,
        '',
        card.category,
        card.payload,
      );
    }
    db.prepare(
      `INSERT INTO observations (id, source_id, source_key, activity_id, start_ts, end_ts, payload_json)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
    ).run(10, 'dayflow', 'observation:10', 1, 0, 1, '{}');
  } finally {
    db.close();
  }
}

/** Read one activity row from a journal file a route wrote. */
function readCardRow(journalPath: string, id: number): Record<string, unknown> | undefined {
  const db = openJournal(journalPath);
  try {
    return db.prepare('SELECT * FROM activities WHERE id = ?').get(id) as Record<string, unknown> | undefined;
  } finally {
    db.close();
  }
}

/** Read one observation row from a journal file a route wrote. */
function readObservationRow(journalPath: string, id: number): Record<string, unknown> | undefined {
  const db = openJournal(journalPath);
  try {
    return db.prepare('SELECT * FROM observations WHERE id = ?').get(id) as Record<string, unknown> | undefined;
  } finally {
    db.close();
  }
}

test('the activities route edits an owned card and every day view reads the new values', async () => {
  assert.equal(PANEL_ACTIVITIES_PATH, '/api/dayflow/activities');
  const journalPath = journalFile('card-update');
  seedOwnedCards(journalPath);
  const runtime = ownedRuntime(journalPath);
  const routes = fakeHost(runtime);

  const response = await postJson(routes, PANEL_ACTIVITIES_PATH, {
    action: 'update',
    record_id: 1,
    title: '  Deep work, corrected  ',
    category: 'Personal',
  });
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('content-type'), 'application/json; charset=utf-8');
  assert.deepEqual((await response.json()) as PanelActivityUpdateResponse, {
    activity: { record_id: 1, title: 'Deep work, corrected', category: 'Personal' },
  });

  // The row is edited in place: it stays an imported row and keeps its app payload.
  const row = readCardRow(journalPath, 1);
  assert.ok(row);
  assert.equal(row.source_id, 'dayflow');
  assert.equal(row.title, 'Deep work, corrected');
  assert.equal(row.category, 'Personal');
  const storedPayload = JSON.parse(String(row.payload_json)) as Record<string, unknown>;
  assert.equal(storedPayload._local_edit, true);
  assert.deepEqual(storedPayload.app, { label: 'Cursor' });

  // Category-only updates keep the title.
  const categoryOnly = await postJson(routes, PANEL_ACTIVITIES_PATH, {
    action: 'update',
    record_id: 2,
    category: 'Work',
  });
  assert.equal(categoryOnly.status, 200);
  assert.deepEqual((await categoryOnly.json()) as PanelActivityUpdateResponse, {
    activity: { record_id: 2, title: 'Reading break', category: 'Work' },
  });

  // The day, month, and week reads all surface the edit and recompute the totals.
  const day = buildPanelDay(runtime, CARD_DAY);
  const dayCard = day.cards.find((card) => card.record_id === 1);
  assert.ok(dayCard);
  assert.equal(dayCard.title, 'Deep work, corrected');
  assert.equal(dayCard.category, 'Personal');
  assert.deepEqual(
    day.categories.map((category) => category.name).sort(),
    ['Personal', 'Work'],
    'the day categories follow the edited rows',
  );
  assert.equal(day.edits_enabled, true);
  const monthDay = buildPanelMonth(runtime, '2026-11').days.find((entry) => entry.date === CARD_DAY);
  assert.ok(monthDay);
  assert.equal(monthDay.cards.find((card) => card.record_id === 1)?.title, 'Deep work, corrected');
  const weekDay = buildPanelWeek(runtime, CARD_DAY).days.find((entry) => entry.date === CARD_DAY);
  assert.ok(weekDay);
  assert.equal(weekDay.cards.find((card) => card.record_id === 1)?.title, 'Deep work, corrected');
});

test('the activities route deletes an owned card and its observations only with confirm: true', async () => {
  const journalPath = journalFile('card-delete');
  seedOwnedCards(journalPath);
  const runtime = ownedRuntime(journalPath);
  const routes = fakeHost(runtime);

  // A delete without the user's explicit confirmation writes nothing.
  const unconfirmed = await postJson(routes, PANEL_ACTIVITIES_PATH, { action: 'delete', record_id: 1 });
  assert.equal(unconfirmed.status, 400);
  assert.equal(unconfirmed.headers.get('content-type'), 'application/json; charset=utf-8');
  assert.match(((await unconfirmed.json()) as PanelError).error, /confirm: true/);
  assert.equal(readCardRow(journalPath, 1)?.is_deleted, 0);
  assert.equal(readObservationRow(journalPath, 10)?.is_deleted, 0);

  const response = await postJson(routes, PANEL_ACTIVITIES_PATH, { action: 'delete', record_id: 1, confirm: true });
  assert.equal(response.status, 200);
  assert.deepEqual((await response.json()) as PanelActivityDeleteResponse, { deleted: { record_id: 1 } });

  const row = readCardRow(journalPath, 1);
  assert.ok(row, 'the row still exists: the delete is soft');
  assert.equal(row.is_deleted, 1);
  assert.equal((JSON.parse(String(row.payload_json)) as Record<string, unknown>)._local_deleted, true);
  assert.equal(readObservationRow(journalPath, 10)?.is_deleted, 1, "the card's observations are soft-deleted too");
  assert.equal(readCardRow(journalPath, 2)?.is_deleted, 0, 'the other card is untouched');

  const day = buildPanelDay(runtime, CARD_DAY);
  assert.ok(day.cards.every((card) => card.record_id !== 1), 'the day no longer lists the deleted card');

  // A missing or already-deleted card is the 404 the panel explains.
  const again = await postJson(routes, PANEL_ACTIVITIES_PATH, { action: 'delete', record_id: 1, confirm: true });
  assert.equal(again.status, 404);
  assert.match(((await again.json()) as PanelError).error, /No activity with record ID 1/);
  const missing = await postJson(routes, PANEL_ACTIVITIES_PATH, { action: 'update', record_id: 99, title: 'Nope' });
  assert.equal(missing.status, 404);
});

test('the activities route rejects invalid input with a 400 and writes nothing', async () => {
  const journalPath = journalFile('card-invalid');
  seedOwnedCards(journalPath);
  const routes = fakeHost(ownedRuntime(journalPath));

  const cases: readonly [string, unknown][] = [
    ['a missing action', { record_id: 1, title: 'Nope' }],
    ['an unknown action', { action: 'rename', record_id: 1, title: 'Nope' }],
    ['a missing record id', { action: 'update', title: 'Nope' }],
    ['a zero record id', { action: 'update', record_id: 0, title: 'Nope' }],
    ['a fractional record id', { action: 'update', record_id: 1.5, title: 'Nope' }],
    ['a string record id', { action: 'update', record_id: '1', title: 'Nope' }],
    ['an update with no field', { action: 'update', record_id: 1 }],
    ['a blank title', { action: 'update', record_id: 1, title: '   ' }],
    ['an overlong title', { action: 'update', record_id: 1, title: 'x'.repeat(201) }],
    ['a non-string title', { action: 'update', record_id: 1, title: 7 }],
    ['a blank category', { action: 'update', record_id: 1, category: '' }],
    ['an overlong category', { action: 'update', record_id: 1, category: 'x'.repeat(81) }],
    ['a delete without confirm', { action: 'delete', record_id: 1 }],
    ['a delete with confirm false', { action: 'delete', record_id: 1, confirm: false }],
  ];
  for (const [label, body] of cases) {
    const response = await postJson(routes, PANEL_ACTIVITIES_PATH, body);
    assert.equal(response.status, 400, label);
    assert.equal(response.headers.get('content-type'), 'application/json; charset=utf-8', label);
    assert.equal(typeof ((await response.json()) as PanelError).error, 'string', label);
  }

  const malformed = await postJson(routes, PANEL_ACTIVITIES_PATH, '{not json');
  assert.equal(malformed.status, 400);
  assert.match(((await malformed.json()) as PanelError).error, /Invalid JSON body/);

  // No refusal touched the journal, and the route still works afterwards.
  const row = readCardRow(journalPath, 1);
  assert.ok(row);
  assert.equal(row.title, 'Deep work block');
  assert.equal(row.category, 'Work');
  assert.equal(row.payload_json, JSON.stringify({ app: { label: 'Cursor' } }));
  assert.equal(readObservationRow(journalPath, 10)?.is_deleted, 0);
  const ok = await postJson(routes, PANEL_ACTIVITIES_PATH, { action: 'update', record_id: 2, title: 'Still writable' });
  assert.equal(ok.status, 200);
});

test('a Dayflow card write while edits are off answers the Allow-edits error and calls nothing', async () => {
  const journalPath = journalFile('card-edits-off');
  // The default runtime reads Dayflow and reports the app's edit switch as off.
  const routes = fakeHost(makeRuntime(fixture.path, { journalPath }));

  for (const body of [
    { action: 'update', record_id: 12, title: 'Renamed' },
    { action: 'delete', record_id: 12, confirm: true },
  ]) {
    const response = await postJson(routes, PANEL_ACTIVITIES_PATH, body);
    assert.equal(response.status, 500);
    assert.equal(response.headers.get('content-type'), 'application/json; charset=utf-8');
    assert.match(((await response.json()) as PanelError).error, /Editing is off/);
  }
  assert.equal(existsSync(journalPath), false, 'a refused Dayflow write never touches the owned journal');
});

test('the activities route forwards a Dayflow card write over the edit bridge', async () => {
  const bridge = await startFakeBridge();
  try {
    const runtime = makeRuntime(fixture.path, {
      journalPath: journalFile('card-bridge'),
      editsEnabled: true,
      agentSocket: bridge.socketPath,
    });
    const routes = fakeHost(runtime);

    const updated = await postJson(routes, PANEL_ACTIVITIES_PATH, { action: 'update', record_id: 12, title: ' Renamed ' });
    assert.equal(updated.status, 200);
    assert.deepEqual((await updated.json()) as PanelActivityUpdateResponse, {
      activity: { record_id: 12, title: 'Renamed' },
    });

    const deleted = await postJson(routes, PANEL_ACTIVITIES_PATH, { action: 'delete', record_id: 12, confirm: true });
    assert.equal(deleted.status, 200);
    assert.deepEqual((await deleted.json()) as PanelActivityDeleteResponse, { deleted: { record_id: 12 } });

    assert.deepEqual(bridge.requests, [
      { protocol_version: 1, operation: 'activity_update', arguments: { record_id: 12, title: 'Renamed' } },
      { protocol_version: 1, operation: 'activity_delete', arguments: { record_id: 12 } },
    ]);
  } finally {
    await bridge.close();
  }
});

test('a Dayflow card write with no app bridge answers app_not_running', async () => {
  const runtime = makeRuntime(fixture.path, {
    journalPath: journalFile('card-offline'),
    editsEnabled: true,
    agentSocket: join(tmpdir(), `dsh-df-off-${randomUUID().slice(0, 8)}.sock`),
  });
  const routes = fakeHost(runtime);

  const response = await postJson(routes, PANEL_ACTIVITIES_PATH, { action: 'update', record_id: 12, title: 'Renamed' });
  assert.equal(response.status, 500);
  assert.match(((await response.json()) as PanelError).error, /edit bridge is not listening/);
});

test('an owned day payload reports card editing as always available', () => {
  const runtime = ownedRuntime(journalFile('owned-edits'));
  assert.equal(buildPanelDay(runtime, CARD_DAY).edits_enabled, true);
  assert.ok(buildPanelMonth(runtime, '2026-11').days.every((entry) => entry.edits_enabled));
  assert.ok(buildPanelWeek(runtime, CARD_DAY).days.every((entry) => entry.edits_enabled));

  // A Dayflow profile keeps the app's own switch, both ways.
  assert.equal(buildPanelDay(makeRuntime(fixture.path), '2026-10-19').edits_enabled, false);
  assert.equal(buildPanelDay(makeRuntime(fixture.path, { editsEnabled: true }), '2026-10-19').edits_enabled, true);
});

test('a missing database answers 503 so the panel can explain it', async () => {
  const routes = fakeHost(makeRuntime('/nonexistent/dayflow/chunks.sqlite'));
  const route = routes.get(PANEL_DAY_PATH);
  assert.ok(route);
  const response = await route.fetch(new Request(`http://127.0.0.1${PANEL_DAY_PATH}`));
  assert.equal(response.status, 503);
  assert.match(((await response.json()) as { error: string }).error, /No Dayflow database/);
});

test('the config route reports the panel switch', async () => {
  const enabled = fakeHost(makeRuntime(fixture.path, { panel: true }));
  const enabledRoute = enabled.get(PANEL_CONFIG_PATH);
  assert.ok(enabledRoute);
  assert.deepEqual((await (await enabledRoute.fetch(new Request('http://127.0.0.1'))).json()) as PanelConfig, {
    enabled: true,
  });

  const disabled = fakeHost(makeRuntime(fixture.path, { panel: false }));
  const disabledRoute = disabled.get(PANEL_CONFIG_PATH);
  assert.ok(disabledRoute);
  assert.deepEqual((await (await disabledRoute.fetch(new Request('http://127.0.0.1'))).json()) as PanelConfig, {
    enabled: false,
  });
});

test('a month payload covers every calendar day and keeps the day states apart', () => {
  const runtime = makeRuntime(fixture.path);
  const payload = buildPanelMonth(runtime, '2026-10');

  assert.equal(payload.month, '2026-10');
  assert.equal(payload.days.length, 31);
  assert.deepEqual(payload.days.map((day) => day.date), [
    '2026-10-01',
    '2026-10-02',
    '2026-10-03',
    '2026-10-04',
    '2026-10-05',
    '2026-10-06',
    '2026-10-07',
    '2026-10-08',
    '2026-10-09',
    '2026-10-10',
    '2026-10-11',
    '2026-10-12',
    '2026-10-13',
    '2026-10-14',
    '2026-10-15',
    '2026-10-16',
    '2026-10-17',
    '2026-10-18',
    '2026-10-19',
    '2026-10-20',
    '2026-10-21',
    '2026-10-22',
    '2026-10-23',
    '2026-10-24',
    '2026-10-25',
    '2026-10-26',
    '2026-10-27',
    '2026-10-28',
    '2026-10-29',
    '2026-10-30',
    '2026-10-31',
  ]);

  const day = (key: string): PanelDay => {
    const found = payload.days.find((entry) => entry.date === key);
    assert.ok(found, `missing ${key}`);
    return found;
  };

  // Recorded.
  assert.equal(day('2026-10-19').tracked_minutes, 138);
  assert.equal(day('2026-10-19').cards.length, 7);
  assert.ok(day('2026-10-19').last_capture_at !== undefined);
  assert.equal(day('2026-10-19').categories[0]?.color_hex, '#B984FF');

  // Captured but quiet: no cards, yet not "no data".
  assert.equal(day('2026-10-17').tracked_minutes, 0);
  assert.equal(day('2026-10-17').cards.length, 0);
  assert.ok(day('2026-10-17').last_capture_at !== undefined);

  // No captures at all.
  assert.equal(day('2026-10-18').last_capture_at, undefined);
  assert.equal(day('2026-10-18').tracked_minutes, 0);

  // A day whose batch is still queued.
  assert.equal(day('2026-10-20').pending_batches, 1);
  assert.ok(day('2026-10-20').last_capture_at !== undefined);

  // Every calendar day carries its own goal and review marks now, built the
  // same way the day route builds them.
  assert.equal(day('2026-10-19').goal?.focus_minutes, 240);
  assert.equal(day('2026-10-19').ratings?.length, 3);
  assert.equal(day('2026-10-20').goal?.is_skipped, true);
  assert.deepEqual(day('2026-10-20').ratings, []);
  assert.equal(day('2026-10-18').goal, null);
  assert.deepEqual(day('2026-10-18').ratings, []);

  assert.equal(payload.today, day('2026-10-19').today);
  assert.equal(typeof payload.time_zone, 'string');
});

test('the month route answers JSON and rejects a malformed month', async () => {
  const routes = fakeHost(makeRuntime(fixture.path));
  const month = routes.get(PANEL_MONTH_PATH);
  assert.ok(month);
  assert.deepEqual([...month.methods], ['GET']);
  assert.equal(month.requestBody, 'buffered');

  const ok = await month.fetch(new Request(`http://127.0.0.1${PANEL_MONTH_PATH}?month=2026-10`));
  assert.equal(ok.status, 200);
  const payload = (await ok.json()) as PanelMonth;
  assert.equal(payload.month, '2026-10');
  assert.equal(payload.days.length, 31);
  // The month wire shape now fills each day's goal and review marks.
  assert.ok(payload.days.every((entry) => 'goal' in entry && 'ratings' in entry));
  const recorded = payload.days.find((entry) => entry.date === '2026-10-19');
  assert.ok(recorded);
  assert.equal(recorded.goal?.focus_minutes, 240);
  assert.equal(recorded.ratings?.length, 3);

  const bad = await month.fetch(new Request(`http://127.0.0.1${PANEL_MONTH_PATH}?month=2026-13`));
  assert.equal(bad.status, 400);
  assert.match(((await bad.json()) as { error: string }).error, /YYYY-MM/);

  const fallback = await month.fetch(new Request(`http://127.0.0.1${PANEL_MONTH_PATH}`));
  assert.equal(fallback.status, 200);
  assert.match(((await fallback.json()) as PanelMonth).month, /^\d{4}-\d{2}$/);
});

test('month payloads end on the real last day of the month', () => {
  assert.equal(buildPanelMonth(makeRuntime(fixture.path), '2026-02').days.length, 28);
  assert.equal(buildPanelMonth(makeRuntime(fixture.path), '2024-02').days.length, 29);
});

test('a week payload holds seven Monday-first days with the same shapes as the month', () => {
  const runtime = makeRuntime(fixture.path);
  const payload = buildPanelWeek(runtime, '2026-10-21');

  assert.equal(payload.days.length, 7);
  assert.equal(payload.week_start, '2026-10-19');
  assert.equal(payload.week_end, '2026-10-25');
  assert.deepEqual(payload.days.map((day) => day.date), [
    '2026-10-19',
    '2026-10-20',
    '2026-10-21',
    '2026-10-22',
    '2026-10-23',
    '2026-10-24',
    '2026-10-25',
  ]);

  const monday = payload.days[0];
  assert.ok(monday);
  assert.equal(monday.tracked_minutes, 138);
  assert.equal(monday.cards.length, 7);
  assert.equal(monday.categories[0]?.color_hex, '#B984FF');

  // The quiet-but-captured day stays distinct from the no-capture days.
  const quiet = payload.days.find((day) => day.date === '2026-10-19');
  assert.ok(quiet);
  assert.ok(quiet.last_capture_at !== undefined);
  const empty = payload.days.find((day) => day.date === '2026-10-21');
  assert.ok(empty);
  assert.equal(empty.last_capture_at, undefined);
  assert.equal(empty.tracked_minutes, 0);

  // Every week day carries its goal and review marks, like the month view.
  assert.equal(monday.goal?.focus_minutes, 240);
  assert.equal(monday.ratings?.length, 3);
  const skippedGoal = payload.days.find((day) => day.date === '2026-10-20');
  assert.ok(skippedGoal);
  assert.equal(skippedGoal.goal?.is_skipped, true);
  assert.deepEqual(skippedGoal.ratings, []);
  const remaining = payload.days.filter((day) => day.date >= '2026-10-21');
  assert.equal(remaining.length, 5);
  assert.ok(remaining.every((day) => day.goal === null));
  assert.ok(remaining.every((day) => Array.isArray(day.ratings) && day.ratings.length === 0));
});

test('the week route answers JSON, defaults to this week, and rejects bad dates', async () => {
  const routes = fakeHost(makeRuntime(fixture.path));
  const week = routes.get(PANEL_WEEK_PATH);
  assert.ok(week);
  assert.deepEqual([...week.methods], ['GET']);

  const ok = await week.fetch(new Request(`http://127.0.0.1${PANEL_WEEK_PATH}?date=2026-10-21`));
  assert.equal(ok.status, 200);
  const payload = (await ok.json()) as PanelWeek;
  assert.equal(payload.days.length, 7);
  assert.equal(payload.week_start, '2026-10-19');

  const current = await week.fetch(new Request(`http://127.0.0.1${PANEL_WEEK_PATH}`));
  assert.equal(current.status, 200);
  assert.equal(((await current.json()) as PanelWeek).days.length, 7);

  const bad = await week.fetch(new Request(`http://127.0.0.1${PANEL_WEEK_PATH}?date=not-a-day`));
  assert.equal(bad.status, 400);
});

test('the month and week payloads carry the same goal and review marks as the day route', () => {
  const runtime = makeRuntime(fixture.path);
  const month = buildPanelMonth(runtime, '2026-10');
  const week = buildPanelWeek(runtime, '2026-10-21');

  const monthDay = (key: string): PanelDay => {
    const found = month.days.find((entry) => entry.date === key);
    assert.ok(found, `the month is missing ${key}`);
    return found;
  };
  const weekDay = (key: string): PanelDay => {
    const found = week.days.find((entry) => entry.date === key);
    assert.ok(found, `the week is missing ${key}`);
    return found;
  };

  // Both calendar surfaces agree with the day route on the days that carry the
  // user's own records: the main day's goal and marks, the skipped next goal.
  for (const key of ['2026-10-19', '2026-10-20']) {
    const fromDayRoute = buildPanelDay(runtime, key);
    assert.deepEqual(monthDay(key).goal, fromDayRoute.goal, `month goal for ${key}`);
    assert.deepEqual(monthDay(key).ratings, fromDayRoute.ratings, `month ratings for ${key}`);
    assert.deepEqual(weekDay(key).goal, fromDayRoute.goal, `week goal for ${key}`);
    assert.deepEqual(weekDay(key).ratings, fromDayRoute.ratings, `week ratings for ${key}`);
  }
  assert.equal(monthDay('2026-10-19').goal?.focus_minutes, 240);
  assert.equal(monthDay('2026-10-19').ratings?.length, 3);
  assert.equal(monthDay('2026-10-20').goal?.is_skipped, true);

  // A day with no stored goal or review marks carries null and [].
  for (const key of ['2026-10-21', '2026-10-22', '2026-10-23', '2026-10-24', '2026-10-25']) {
    assert.equal(monthDay(key).goal, null);
    assert.deepEqual(monthDay(key).ratings, []);
    assert.equal(weekDay(key).goal, null);
    assert.deepEqual(weekDay(key).ratings, []);
  }
});

test('an empty month and week answer null goals and empty ratings without creating the journal', async () => {
  const journalPath = journalFile('empty-month-week');
  assert.equal(existsSync(journalPath), false);
  const routes = fakeHost(makeRuntime(fixture.path, { journalPath }));

  const monthRoute = routes.get(PANEL_MONTH_PATH);
  assert.ok(monthRoute);
  const monthResponse = await monthRoute.fetch(new Request(`http://127.0.0.1${PANEL_MONTH_PATH}?month=2026-09`));
  assert.equal(monthResponse.status, 200);
  const month = (await monthResponse.json()) as PanelMonth;
  assert.equal(month.days.length, 30);
  assert.ok(month.days.every((entry) => entry.goal === null));
  assert.ok(month.days.every((entry) => Array.isArray(entry.ratings) && entry.ratings.length === 0));

  const weekRoute = routes.get(PANEL_WEEK_PATH);
  assert.ok(weekRoute);
  const weekResponse = await weekRoute.fetch(new Request(`http://127.0.0.1${PANEL_WEEK_PATH}?date=2026-11-04`));
  assert.equal(weekResponse.status, 200);
  const week = (await weekResponse.json()) as PanelWeek;
  assert.equal(week.days.length, 7);
  assert.equal(week.week_start, '2026-11-02');
  assert.ok(week.days.every((entry) => entry.goal === null));
  assert.ok(week.days.every((entry) => Array.isArray(entry.ratings) && entry.ratings.length === 0));

  // A panel read never creates the journal: these payloads come from the
  // Dayflow database on the same connection as the screen activity.
  assert.equal(existsSync(journalPath), false);
});

test('day keys shift across month and year boundaries', () => {
  assert.equal(shiftDayKey('2026-10-19', 1), '2026-10-20');
  assert.equal(shiftDayKey('2026-10-01', -1), '2026-09-30');
  assert.equal(shiftDayKey('2026-12-31', 1), '2027-01-01');
  assert.equal(shiftDayKey('not-a-day', 1), 'not-a-day');
});

test('insights are empty for a fresh install and never create the journal', () => {
  const journalPath = journalFile('absent');
  const runtime = makeRuntime(fixture.path, { journalPath });

  const empty: PanelInsights = {
    tasks: [],
    review: [],
    memory: [],
    reflections: [],
    briefs: [],
    closes: [],
  };
  assert.deepEqual(buildPanelInsights(runtime), empty);
  assert.equal(existsSync(journalPath), false);
});

test("insights map the journal's active tasks, open review, live claims, and reflections", () => {
  const seeded = seedInsightsJournal();
  const payload = buildPanelInsights(makeRuntime(fixture.path, { journalPath: seeded.journalPath }));

  // Only active tasks, newest first; paused work is already the user's decision.
  assert.deepEqual(payload.tasks.map((task) => task.id), [seeded.agentTaskId, seeded.activeTaskId]);
  assert.ok(!payload.tasks.some((task) => task.id === seeded.pausedTaskId));

  const active = payload.tasks.find((task) => task.id === seeded.activeTaskId);
  assert.ok(active);
  assert.equal(active.title, 'Ship the panel');
  assert.equal(active.status, 'active');
  assert.equal(active.origin, 'user');
  assert.equal(active.total_minutes, 60);
  assert.equal(active.session_days, 2);
  assert.equal(active.last_session_day, seeded.recentDay);
  assert.equal(active.target_date, '2027-01-31');
  assert.equal(active.stalled, false);

  // A task without a session carries neither optional key.
  const agent = payload.tasks.find((task) => task.id === seeded.agentTaskId);
  assert.ok(agent);
  assert.deepEqual(agent, {
    id: seeded.agentTaskId,
    title: 'Agent-raised cleanup',
    status: 'active',
    origin: 'agent',
    total_minutes: 0,
    session_days: 0,
    stalled: false,
  });

  // Only the still-open proposal survives, source day included.
  assert.deepEqual(payload.review, [
    {
      id: seeded.proposedReviewId,
      kind: 'loop',
      status: 'proposed',
      title: 'Late starts',
      confidence: 0.8,
      source_day: seeded.recentDay,
    },
  ]);

  // A superseded claim is history, so only its replacement and the other live claim remain.
  assert.deepEqual(
    payload.memory.map(({ id, kind, subject, observed_on, confidence }) => ({
      id,
      kind,
      subject,
      observed_on,
      confidence,
    })),
    [
      {
        id: seeded.replacementClaimId,
        kind: 'preference',
        subject: 'release ritual',
        observed_on: shiftDayKey(seeded.recentDay, -35),
        confidence: 0.6,
      },
      {
        id: seeded.keptClaimId,
        kind: 'correction',
        subject: 'day boundary',
        observed_on: shiftDayKey(seeded.recentDay, -38),
        confidence: 0.9,
      },
    ],
  );
  assert.ok(!payload.memory.some((claim) => claim.id === seeded.supersededClaimId));

  // Newest period first, body carried whole so the tab can render it.
  assert.deepEqual(
    payload.reflections.map(({ period_key, body }) => ({ period_key, body })),
    [
      { period_key: shiftDayKey(seeded.recentDay, -2), body: 'Shipped the day route.' },
      { period_key: shiftDayKey(seeded.recentDay, -3), body: 'Wrote the contract.' },
    ],
  );
  const newest = payload.reflections[0];
  assert.ok(newest);
  assert.equal(newest.kind, 'day');
  assert.match(newest.updated_at, /^\d{4}-\d{2}-\d{2} /);
});

test('insights cap claims at 20 live rows and reflections at 10', () => {
  const journalPath = journalFile('limits');
  const baseDay = formatDayKey(new Date());
  const claimIds: number[] = [];
  const reflectionPeriods: string[] = [];
  const db = openJournal(journalPath);
  try {
    for (let index = 1; index <= 21; index += 1) {
      const claim = addMemoryClaim(db, {
        kind: 'preference',
        subject: `subject ${String(index)}`,
        body: `claim ${String(index)}`,
        observed_on: shiftDayKey(baseDay, -(index + 5)),
      });
      claimIds.push(claim.id);
    }
    for (let index = 0; index < 11; index += 1) {
      const period = shiftDayKey(baseDay, -(index + 5));
      saveReflection(db, { kind: 'day', period, body: `reflection ${String(index)}` });
      reflectionPeriods.push(period);
    }
    const [newestClaimId] = claimIds;
    assert.ok(newestClaimId !== undefined);
    supersedeMemoryClaim(db, newestClaimId, { body: 'The ritual changed.', observed_on: shiftDayKey(baseDay, -1) });
  } finally {
    db.close();
  }

  const payload = buildPanelInsights(makeRuntime(fixture.path, { journalPath }));

  assert.equal(payload.memory.length, 20);
  // The replacement is the newest live claim; the superseded row and the oldest
  // live row fall outside the 20-row window.
  assert.equal(payload.memory[0]?.subject, 'subject 1');
  assert.equal(payload.memory[0]?.observed_on, shiftDayKey(baseDay, -1));
  assert.ok(!payload.memory.some((claim) => claim.id === claimIds[0]));
  assert.ok(!payload.memory.some((claim) => claim.id === claimIds[20]));

  assert.equal(payload.reflections.length, 10);
  assert.deepEqual(payload.reflections.map((reflection) => reflection.period_key), reflectionPeriods.slice(0, 10));
  assert.ok(!payload.reflections.some((reflection) => reflection.period_key === reflectionPeriods[10]));
});

test('the insights route answers JSON from the owned journal', async () => {
  const seeded = seedInsightsJournal();
  const routes = fakeHost(makeRuntime(fixture.path, { journalPath: seeded.journalPath }));
  const route = routes.get(PANEL_INSIGHTS_PATH);
  assert.ok(route);
  assert.deepEqual([...route.methods], ['GET']);
  assert.equal(route.requestBody, 'buffered');

  const response = await route.fetch(new Request(`http://127.0.0.1${PANEL_INSIGHTS_PATH}`));
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('content-type'), 'application/json; charset=utf-8');
  assert.equal(response.headers.get('cache-control'), 'no-store');
  const payload = (await response.json()) as PanelInsights;
  for (const key of ['tasks', 'review', 'memory', 'reflections'] as const) {
    assert.ok(Array.isArray(payload[key]), `${key} is a list`);
  }
  assert.equal(payload.tasks.length, 2);
  assert.equal(payload.tasks[1]?.title, 'Ship the panel');
  assert.equal(payload.review[0]?.title, 'Late starts');
  assert.equal(payload.memory.length, 2);
  assert.equal(payload.reflections.length, 2);

  // A missing journal is a fresh install, not a failure.
  const fresh = fakeHost(makeRuntime(fixture.path, { journalPath: journalFile('route-absent') }));
  const freshRoute = fresh.get(PANEL_INSIGHTS_PATH);
  assert.ok(freshRoute);
  const freshResponse = await freshRoute.fetch(new Request(`http://127.0.0.1${PANEL_INSIGHTS_PATH}`));
  assert.equal(freshResponse.status, 200);
  assert.deepEqual((await freshResponse.json()) as PanelInsights, {
    tasks: [],
    review: [],
    memory: [],
    reflections: [],
    briefs: [],
    closes: [],
  });
});

// ---------------------------------------------------------------------------
// Safe cutover: the capture status source and first-run line
// ---------------------------------------------------------------------------

/** The resolved capture block, on or off, for the cutover status tests. */
function captureConfig(enabled: boolean): ResolvedConfig['capture'] {
  return {
    enabled,
    intervalSeconds: 45,
    idleSeconds: 120,
    maxFramesPerDay: 1200,
    keepFramesDays: 0,
    dedupeDistance: 4,
    retentionCheckMinutes: 60,
    pauseApps: [],
    displays: 'main',
  };
}

/** Fetch and parse the capture status route from a fake host. */
async function readCaptureStatus(routes: Map<string, RegisteredRoute>): Promise<PanelCaptureStatusResponse> {
  const route = routes.get(PANEL_CAPTURE_STATUS_PATH);
  assert.ok(route);
  const response = await route.fetch(new Request(`http://127.0.0.1${PANEL_CAPTURE_STATUS_PATH}`));
  assert.equal(response.status, 200);
  return (await response.json()) as PanelCaptureStatusResponse;
}

test('a fresh profile reports first_run without creating the journal', async () => {
  const journalPath = journalFile('capture-first-run');
  assert.equal(existsSync(journalPath), false);
  const runtime = makeRuntime('/nonexistent/dayflow/chunks.sqlite', { journalPath });

  const payload = await readCaptureStatus(fakeHost(runtime));
  assert.deepEqual(payload.capture, {
    enabled: false,
    paused: false,
    permission: 'unknown',
    analysis_enabled: true,
    analysis_consent: 'none',
    frames_today: 0,
    source: 'dayflow',
    dayflow_database_present: false,
    first_run: true,
    owned_journal_present: false,
    owned_activity_count: 0,
    migration_needed: false,
  });
  assert.equal(existsSync(journalPath), false, 'a status read must not create the journal');
});

test('an existing Dayflow database is reported and clears first_run', async () => {
  const journalPath = journalFile('capture-db-present');
  const runtime = makeRuntime(fixture.path, { journalPath });

  const payload = await readCaptureStatus(fakeHost(runtime));
  assert.equal(payload.capture.dayflow_database_present, true);
  assert.equal(payload.capture.source, 'dayflow');
  assert.equal(payload.capture.first_run, false, 'a readable app database is not a first run');
  assert.equal(payload.capture.enabled, false);
  assert.equal(payload.capture.owned_journal_present, false, 'the status read does not create the journal');
  assert.equal(payload.capture.owned_activity_count, 0);
  assert.equal(payload.capture.migration_needed, true, 'an app database with no owned activities offers the import');
  assert.equal(existsSync(journalPath), false, 'the migration signal is read-only');
});

test('an existing owned journal clears first_run without a Dayflow database', async () => {
  const journalPath = journalFile('capture-journal-present');
  openJournal(journalPath).close();
  const runtime = makeRuntime('/nonexistent/dayflow/chunks.sqlite', { journalPath });

  const payload = await readCaptureStatus(fakeHost(runtime));
  assert.equal(payload.capture.dayflow_database_present, false);
  assert.equal(payload.capture.first_run, false, 'a journal that already exists means recording started');
  assert.equal(payload.capture.owned_journal_present, true);
  assert.equal(payload.capture.owned_activity_count, 0, 'an empty journal has no activities');
  assert.equal(payload.capture.migration_needed, false, 'no app database means nothing to migrate');
});

test('capture on without a Dayflow database reports the owned source', async () => {
  const journalPath = journalFile('capture-owned');
  const runtime = makeRuntime('/nonexistent/dayflow/chunks.sqlite', {
    journalPath,
    source: 'owned',
    dayflow: false,
    capture: captureConfig(true),
  });

  const payload = await readCaptureStatus(fakeHost(runtime));
  assert.deepEqual(payload.capture, {
    enabled: true,
    paused: false,
    permission: 'unknown',
    analysis_enabled: true,
    analysis_consent: 'none',
    frames_today: 0,
    source: 'owned',
    dayflow_database_present: false,
    first_run: false,
    owned_journal_present: false,
    owned_activity_count: 0,
    migration_needed: false,
  });
  assert.equal(existsSync(journalPath), false, 'the owned source does not create its journal on a status read');
});

test('capture on with a Dayflow database keeps the dayflow source and clears first_run', async () => {
  const journalPath = journalFile('capture-on-db');
  const runtime = makeRuntime(fixture.path, {
    journalPath,
    capture: captureConfig(true),
  });

  const payload = await readCaptureStatus(fakeHost(runtime));
  assert.equal(payload.capture.source, 'dayflow');
  assert.equal(payload.capture.dayflow_database_present, true);
  assert.equal(payload.capture.first_run, false);
  assert.equal(payload.capture.enabled, true);
});

test('an existing Dayflow database plus an empty owned journal needs migration', async () => {
  // The real existing-Dayflow machine this feature targets: the app database is
  // there, an owned journal exists but has no activities, so the status must
  // offer the one-time import instead of a first run.
  const journalPath = journalFile('migration-needed');
  openJournal(journalPath).close();
  const runtime = makeRuntime(fixture.path, { journalPath });

  const payload = await readCaptureStatus(fakeHost(runtime));
  assert.equal(payload.capture.owned_journal_present, true);
  assert.equal(payload.capture.owned_activity_count, 0, 'an empty owned journal has no activities');
  assert.equal(payload.capture.migration_needed, true, 'the app database plus an empty journal offers the import');
  assert.equal(payload.capture.first_run, false, 'an existing database is not a first run');
});

test('an owned journal with imported activities needs no migration', async () => {
  const journalPath = journalFile('migration-done');
  // The shipped read-only importer is the migration's own first half, so a
  // completed import is the exact state that must clear the signal.
  importDayflowDatabase({ sourcePath: fixture.path, journalPath, sourceId: 'dayflow' });
  const runtime = makeRuntime(fixture.path, { journalPath });

  const payload = await readCaptureStatus(fakeHost(runtime));
  assert.equal(payload.capture.owned_journal_present, true);
  assert.ok(payload.capture.owned_activity_count > 0, 'the imported timeline is counted');
  assert.equal(payload.capture.migration_needed, false, 'an owned timeline means the migration already ran');
});

// ---------------------------------------------------------------------------
// First-run setup action: one POST that asks the composition to flip capture on
// ---------------------------------------------------------------------------

/**
 * Fetch the capture enable route the way the panel's first-run button does.
 * @param routes - the registered routes.
 * @param body - an optional raw request body (the button sends none).
 * @returns the route's answer.
 */
async function requestCaptureEnable(
  routes: Map<string, RegisteredRoute>,
  body?: string,
): Promise<Response> {
  const route = routes.get(PANEL_CAPTURE_ENABLE_PATH);
  assert.ok(route);
  return route.fetch(
    new Request(`http://127.0.0.1${PANEL_CAPTURE_ENABLE_PATH}`, {
      method: 'POST',
      ...(body === undefined ? {} : { headers: { 'content-type': 'application/json' }, body }),
    }),
  );
}

test('the capture enable route turns the profile switch on through the injected callback', async () => {
  const calls: string[] = [];
  const routes = fakeHost(makeRuntime(fixture.path), {
    enableCapture: async () => {
      calls.push('enable');
    },
  });
  const route = routes.get(PANEL_CAPTURE_ENABLE_PATH);
  assert.ok(route);
  assert.deepEqual([...route.methods], ['POST'], 'the setup action is a POST');
  assert.equal(route.requestBody, 'buffered');

  const response = await requestCaptureEnable(routes);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('content-type'), 'application/json; charset=utf-8');
  assert.equal(response.headers.get('cache-control'), 'no-store');
  assert.deepEqual(
    (await response.json()) as PanelCaptureEnableResponse,
    { enabled: true, restart: true },
    'the answer says capture is on and the plugin restarts',
  );
  assert.deepEqual(calls, ['enable'], 'the injected callback runs exactly once');

  // The panel may send an empty JSON object instead of no body; both are accepted.
  const emptyBody = await requestCaptureEnable(routes, '{}');
  assert.equal(emptyBody.status, 200);
  assert.deepEqual(calls, ['enable', 'enable']);
});

test('a failing capture enable answers the shipped error JSON, not a crash', async () => {
  const routes = fakeHost(makeRuntime(fixture.path), {
    enableCapture: async () => {
      throw new DayflowError('The profile config editor rejected the change.', 'bridge_error');
    },
  });

  const response = await requestCaptureEnable(routes);
  assert.equal(response.status, 500);
  assert.equal(response.headers.get('content-type'), 'application/json; charset=utf-8');
  assert.deepEqual((await response.json()) as { error: string }, {
    error: 'The profile config editor rejected the change.',
  });
});

test('a capture enable without a composition callback explains the profile edit', async () => {
  // A panel registered with no options (a composition that cannot save
  // configuration) still renders the button, but the click must answer a 500
  // JSON error telling the user how to edit the profile patch.
  const routes = fakeHost(makeRuntime(fixture.path));

  const response = await requestCaptureEnable(routes);
  assert.equal(response.status, 500);
  assert.equal(response.headers.get('content-type'), 'application/json; charset=utf-8');
  const body = (await response.json()) as { error: string };
  assert.match(body.error, /cannot save plugin configuration/);
  assert.match(body.error, /capture\.enabled in the profile patch/);
});

// ---------------------------------------------------------------------------
// Existing-Dayflow migration: one POST that imports the app database and cuts over
// ---------------------------------------------------------------------------

/**
 * Fetch the migration route the way the panel's one-time card does.
 * @param routes - the registered routes.
 * @returns the route's answer.
 */
async function requestMigration(routes: Map<string, RegisteredRoute>): Promise<Response> {
  const route = routes.get(PANEL_SETUP_MIGRATE_PATH);
  assert.ok(route);
  // The migration takes no body: the host reads the source and target paths
  // from its own configuration, so the request carries nothing.
  return route.fetch(new Request(`http://127.0.0.1${PANEL_SETUP_MIGRATE_PATH}`, { method: 'POST' }));
}

test('the migration route hands the one-time import to the injected callback', async () => {
  const calls: string[] = [];
  const journalPath = journalFile('migration-route');
  const routes = fakeHost(makeRuntime(fixture.path, { journalPath }), {
    migrateToNative: async () => {
      calls.push('migrate');
      return { imported: { timeline_cards: 3, screenshots: 2 } };
    },
  });
  const route = routes.get(PANEL_SETUP_MIGRATE_PATH);
  assert.ok(route);
  assert.deepEqual([...route.methods], ['POST'], 'the migration is a POST');
  assert.equal(route.requestBody, 'buffered');

  const response = await requestMigration(routes);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('content-type'), 'application/json; charset=utf-8');
  assert.equal(response.headers.get('cache-control'), 'no-store');
  assert.deepEqual(
    (await response.json()) as PanelMigrationResponse,
    { imported: { timeline_cards: 3, screenshots: 2 }, restart: true },
    'the answer carries the imported counts and the restart flag',
  );
  assert.deepEqual(calls, ['migrate'], 'the injected callback runs exactly once');
  assert.equal(existsSync(journalPath), false, 'the route itself imports nothing and creates no journal');
});

test('a failing migration answers the shipped error JSON, not a crash', async () => {
  const routes = fakeHost(makeRuntime(fixture.path), {
    migrateToNative: async () => {
      throw new Error('The import was interrupted.');
    },
  });

  const response = await requestMigration(routes);
  assert.equal(response.status, 500);
  assert.equal(response.headers.get('content-type'), 'application/json; charset=utf-8');
  assert.deepEqual((await response.json()) as { error: string }, { error: 'The import was interrupted.' });
});

test('a migration without a composition callback explains the manual import', async () => {
  // A panel registered with no options (a composition that cannot import or
  // save configuration) still renders the card, but the click must answer a 500
  // JSON error telling the user how to import and cut over by hand.
  const routes = fakeHost(makeRuntime(fixture.path));

  const response = await requestMigration(routes);
  assert.equal(response.status, 500);
  assert.equal(response.headers.get('content-type'), 'application/json; charset=utf-8');
  const body = (await response.json()) as { error: string };
  assert.match(body.error, /cannot run the one-time Dayflow migration/);
  assert.match(body.error, /journal_import/);
  assert.match(body.error, /source: owned/);
});

// ---------------------------------------------------------------------------
// First-run analysis setup: consent plus the model pair, saved by the composition
// ---------------------------------------------------------------------------

/**
 * Fetch the analysis setup route the way the first-run card does.
 * @param routes - the registered routes.
 * @param body - the raw JSON body, or undefined for no body.
 * @returns the route's answer.
 */
async function requestAnalysisSetup(
  routes: Map<string, RegisteredRoute>,
  body?: string,
): Promise<Response> {
  const route = routes.get(PANEL_ANALYSIS_SETUP_PATH);
  assert.ok(route);
  return route.fetch(
    new Request(`http://127.0.0.1${PANEL_ANALYSIS_SETUP_PATH}`, {
      method: 'POST',
      ...(body === undefined ? {} : { headers: { 'content-type': 'application/json' }, body }),
    }),
  );
}

test('the analysis setup route hands the consent and model pair to the injected callback', async () => {
  const calls: PanelAnalysisSetupRequest[] = [];
  const routes = fakeHost(makeRuntime(fixture.path), {
    setupAnalysis: async (input) => {
      calls.push(input);
    },
  });
  const route = routes.get(PANEL_ANALYSIS_SETUP_PATH);
  assert.ok(route);
  assert.deepEqual([...route.methods], ['POST'], 'the setup action is a POST');
  assert.equal(route.requestBody, 'buffered');

  // A consent-only body is the card's one click: the pair stays absent, so the
  // composition can fill it from the host's current default model selection.
  const consentOnly = await requestAnalysisSetup(routes, JSON.stringify({ consent: 'cloud' }));
  assert.equal(consentOnly.status, 200);
  assert.equal(consentOnly.headers.get('content-type'), 'application/json; charset=utf-8');
  assert.equal(consentOnly.headers.get('cache-control'), 'no-store');
  assert.deepEqual(
    (await consentOnly.json()) as PanelAnalysisSetupResponse,
    { enabled: true, restart: true },
    'the answer says analysis is on and the plugin restarts',
  );
  assert.deepEqual(calls, [{ consent: 'cloud' }], 'the pair is left to the composition');

  // An explicit pair is trimmed at the route and passed through unchanged.
  const explicit = await requestAnalysisSetup(
    routes,
    JSON.stringify({ consent: 'local', provider: ' ollama ', model: ' qwen3:8b ' }),
  );
  assert.equal(explicit.status, 200);
  assert.deepEqual(calls[1], { consent: 'local', provider: 'ollama', model: 'qwen3:8b' });
});

test('the analysis setup route rejects a missing, unknown, or malformed body', async () => {
  const calls: PanelAnalysisSetupRequest[] = [];
  const routes = fakeHost(makeRuntime(fixture.path), {
    setupAnalysis: async (input) => {
      calls.push(input);
    },
  });

  for (const body of ['{}', JSON.stringify({ consent: 'none' }), JSON.stringify({ consent: 'everything' })]) {
    const response = await requestAnalysisSetup(routes, body);
    assert.equal(response.status, 400, `${body} is invalid input`);
    assert.equal(response.headers.get('content-type'), 'application/json; charset=utf-8');
    const error = (await response.json()) as { error: string };
    assert.match(error.error, /consent of "cloud" or "local"/);
  }

  for (const body of [
    JSON.stringify({ consent: 'cloud', provider: '   ' }),
    JSON.stringify({ consent: 'cloud', model: 7 }),
  ]) {
    const response = await requestAnalysisSetup(routes, body);
    assert.equal(response.status, 400, `${body} is invalid input`);
    const error = (await response.json()) as { error: string };
    assert.match(error.error, /non-empty string when set/);
  }

  const malformed = await requestAnalysisSetup(routes, '{not json');
  assert.equal(malformed.status, 400);
  assert.match(((await malformed.json()) as { error: string }).error, /Invalid JSON body/);

  // Nothing reached the composition: the callback only sees a complete body.
  assert.deepEqual(calls, []);
});

test('a failing analysis setup answers the shipped error JSON, not a crash', async () => {
  const routes = fakeHost(makeRuntime(fixture.path), {
    setupAnalysis: async () => {
      throw new DayflowError('The profile config editor rejected the change.', 'bridge_error');
    },
  });

  const response = await requestAnalysisSetup(routes, JSON.stringify({ consent: 'cloud' }));
  assert.equal(response.status, 500);
  assert.equal(response.headers.get('content-type'), 'application/json; charset=utf-8');
  assert.deepEqual((await response.json()) as { error: string }, {
    error: 'The profile config editor rejected the change.',
  });
});

test('an analysis setup without a composition callback explains the profile edit', async () => {
  // A panel registered with no options (a composition that cannot save
  // configuration) still renders the button, but the click must answer a 500
  // JSON error telling the user how to edit the profile patch.
  const routes = fakeHost(makeRuntime(fixture.path));

  const response = await requestAnalysisSetup(routes, JSON.stringify({ consent: 'cloud' }));
  assert.equal(response.status, 500);
  assert.equal(response.headers.get('content-type'), 'application/json; charset=utf-8');
  const body = (await response.json()) as { error: string };
  assert.match(body.error, /cannot save plugin configuration/);
  assert.match(body.error, /analysis\.consent/);
  assert.match(body.error, /analysis\.model/);
});

// ---------------------------------------------------------------------------
// Storage management: the lazy read route and the confirmed cleanup route
// ---------------------------------------------------------------------------

/** A throwaway directory for the storage route cases, with its own frames tree. */
const storageCases = mkdtempSync(join(tmpdir(), 'dsh-dayflow-panel-storage-'));
after(() => {
  rmSync(storageCases, { recursive: true, force: true });
});

let storageCounter = 0;

/** One journal and its own frames directory, so cases cannot see each other's files. */
function storageCase(label: string): { journalPath: string; framesDirectory: string } {
  storageCounter += 1;
  const directory = join(storageCases, `${label}-${storageCounter}`);
  mkdirSync(directory, { recursive: true });
  const journalPath = join(directory, 'journal.sqlite');
  return { journalPath, framesDirectory: defaultFramesDirectory(journalPath) };
}

/** The capture config these storage cases resolve; a short retention stays visible. */
function storageRuntime(journalPath: string, keepFramesDays = 2): ReturnType<typeof makeRuntime> {
  return makeRuntime('/nonexistent/dayflow/chunks.sqlite', {
    journalPath,
    source: 'owned',
    dayflow: false,
    capture: {
      enabled: true,
      intervalSeconds: 45,
      idleSeconds: 120,
      maxFramesPerDay: 1200,
      keepFramesDays,
      retentionCheckMinutes: 15,
      pauseApps: [],
      displays: 'main',
    },
  });
}

/** Write one frame file under a day directory and force its mtime. */
function writePanelFrame(
  framesDirectory: string,
  day: string,
  name: string,
  bytes: number,
  mtime?: Date,
): string {
  const directory = join(framesDirectory, day);
  mkdirSync(directory, { recursive: true, mode: 0o700 });
  const filePath = join(directory, name);
  writeFileSync(filePath, Buffer.alloc(bytes, 7), { mode: 0o600 });
  if (mtime !== undefined) utimesSync(filePath, mtime, mtime);
  return filePath;
}

/** Write one finalized native video segment under a day directory and force its mtime. */
function writePanelSegment(
  videosDirectory: string,
  day: string,
  startMs: number,
  endMs: number,
  bytes: number,
  mtime?: Date,
): string {
  const directory = join(videosDirectory, day);
  mkdirSync(directory, { recursive: true, mode: 0o700 });
  const filePath = join(directory, `${String(startMs)}-${String(endMs)}.mp4`);
  writeFileSync(filePath, Buffer.alloc(bytes, 5), { mode: 0o600 });
  if (mtime !== undefined) utimesSync(filePath, mtime, mtime);
  return filePath;
}

/** Seed one native screenshot row the way the capture engine writes it. */
function seedStorageRow(
  journalPath: string,
  input: { key: string; day: string; filePath: string; bytes: number; capturedAt: number },
): void {
  const db = openJournal(journalPath);
  try {
    recordScreenshotRow(db, {
      sourceKey: input.key,
      capturedAt: input.capturedAt,
      day: input.day,
      filePath: input.filePath,
      fileSize: input.bytes,
    });
  } finally {
    db.close();
  }
}

/** GET the storage read route the way the panel's Storage block does. */
function fetchStorage(routes: Map<string, RegisteredRoute>): Promise<Response> {
  const route = routes.get(PANEL_STORAGE_PATH);
  assert.ok(route, `route ${PANEL_STORAGE_PATH} is not registered`);
  return route.fetch(new Request(`http://127.0.0.1${PANEL_STORAGE_PATH}`));
}

/** The pointer state of every screenshot row, for the cleanup assertions. */
function storageRowPointers(journalPath: string): { file_path: unknown; file_size: unknown }[] {
  const db = openJournal(journalPath);
  try {
    return db
      .prepare('SELECT file_path, file_size FROM screenshots ORDER BY id')
      .all() as { file_path: unknown; file_size: unknown }[];
  } finally {
    db.close();
  }
}

test('the storage route reads the frames on disk and the native journal rows', async () => {
  const { journalPath, framesDirectory } = storageCase('storage-read');
  const window = dayWindowContaining(new Date());
  const today = window.dayKey;
  const oldDay = shiftDayKey(today, -3);
  const now = Date.now();
  const todayCapturedAt = Math.max(window.start.getTime() + 60_000, now - 60 * 60 * 1000);

  const todayPath = writePanelFrame(framesDirectory, today, 'today.jpg', 40, new Date(now));
  const oldPath = writePanelFrame(framesDirectory, oldDay, 'old.jpg', 60, new Date(now - 4 * 86_400_000));
  seedStorageRow(journalPath, { key: 'today', day: today, filePath: todayPath, bytes: 40, capturedAt: todayCapturedAt });
  seedStorageRow(journalPath, { key: 'old', day: oldDay, filePath: oldPath, bytes: 60, capturedAt: now - 4 * 86_400_000 });

  const response = await fetchStorage(fakeHost(storageRuntime(journalPath)));

  assert.equal(response.status, 200);
  assert.equal(response.headers.get('content-type'), 'application/json; charset=utf-8');
  assert.equal(response.headers.get('cache-control'), 'no-store');
  const payload = (await response.json()) as PanelStorageResponse;
  assert.equal(payload.storage.directory, framesDirectory);
  assert.equal(payload.storage.exists, true);
  assert.deepEqual(payload.storage.frames, { files: 2, bytes: 100, day_directories: 2 });
  assert.deepEqual(payload.storage.journal, { native_rows: 2, rows_with_files: 2 });
  assert.equal(payload.storage.frames_today, 1, 'the storage number agrees with the capture strip');
  assert.equal(payload.storage.retention.keep_frames_days, 2);
  assert.equal(payload.storage.retention.retention_check_minutes, 15);
  assert.ok(payload.storage.oldest_captured_at !== undefined);
  assert.ok(payload.storage.newest_captured_at !== undefined);
});

test('the storage route reads a missing directory as zeros and creates nothing', async () => {
  const { journalPath, framesDirectory } = storageCase('storage-missing');

  const response = await fetchStorage(fakeHost(storageRuntime(journalPath)));

  assert.equal(response.status, 200);
  const payload = (await response.json()) as PanelStorageResponse;
  assert.equal(payload.storage.exists, false);
  assert.deepEqual(payload.storage.frames, { files: 0, bytes: 0, day_directories: 0 });
  assert.deepEqual(payload.storage.journal, { native_rows: 0, rows_with_files: 0 });
  assert.equal(payload.storage.frames_today, 0);
  assert.equal(payload.storage.oldest_captured_at, undefined);
  assert.equal(payload.storage.newest_captured_at, undefined);
  assert.equal(payload.storage.videos_exists, false);
  assert.deepEqual(payload.storage.videos, { files: 0, bytes: 0, day_directories: 0 });
  assert.equal(payload.storage.retention.video_keep_days, 7);
  assert.equal(existsSync(journalPath), false, 'the read never creates the journal');
  assert.equal(existsSync(framesDirectory), false, 'the read never creates the frames directory');
  assert.equal(existsSync(defaultVideosDirectory(journalPath)), false, 'nor the videos directory');
});

test('the prune route deletes every frame after confirm and answers the fresh read', async () => {
  const { journalPath, framesDirectory } = storageCase('storage-prune-all');
  const today = dayWindowContaining(new Date()).dayKey;
  const yesterday = shiftDayKey(today, -1);
  const now = Date.now();
  const firstPath = writePanelFrame(framesDirectory, today, 'first.jpg', 40);
  const secondPath = writePanelFrame(framesDirectory, yesterday, 'second.jpg', 60, new Date(now - 86_400_000));
  seedStorageRow(journalPath, { key: 'first', day: today, filePath: firstPath, bytes: 40, capturedAt: now });
  seedStorageRow(journalPath, {
    key: 'second',
    day: yesterday,
    filePath: secondPath,
    bytes: 60,
    capturedAt: now - 86_400_000,
  });

  const routes = fakeHost(storageRuntime(journalPath));
  const response = await postJson(routes, PANEL_STORAGE_PRUNE_PATH, { mode: 'all', confirm: true });

  assert.equal(response.status, 200);
  assert.equal(response.headers.get('content-type'), 'application/json; charset=utf-8');
  const payload = (await response.json()) as PanelStoragePruneResponse;
  assert.equal(payload.prune.mode, 'all');
  assert.deepEqual(payload.prune.removed, { files: 2, bytes: 100, videos: { files: 0, bytes: 0 } });
  assert.deepEqual(payload.prune.kept, { files: 0, bytes: 0, videos: { files: 0, bytes: 0 } });
  assert.deepEqual(payload.prune.removed_days, [today, yesterday].sort());
  // The answer carries the fresh read, so the panel re-renders in one round trip.
  assert.deepEqual(payload.storage.frames, { files: 0, bytes: 0, day_directories: 0 });
  assert.deepEqual(payload.storage.journal, { native_rows: 2, rows_with_files: 0 });
  assert.deepEqual(readdirSync(framesDirectory), []);
  // The rows stay; only their frame pointers are cleared.
  assert.equal(storageRowPointers(journalPath).length, 2);
  for (const row of storageRowPointers(journalPath)) {
    assert.equal(row.file_path, null);
    assert.equal(row.file_size, null);
  }

  const second = await postJson(routes, PANEL_STORAGE_PRUNE_PATH, { mode: 'all', confirm: true });
  assert.equal(second.status, 200);
  const secondPayload = (await second.json()) as PanelStoragePruneResponse;
  assert.deepEqual(secondPayload.prune.removed, { files: 0, bytes: 0, videos: { files: 0, bytes: 0 } });
  assert.deepEqual(secondPayload.prune.removed_days, []);
});

test('the prune route deletes only frames older than the retention window', async () => {
  const { journalPath, framesDirectory } = storageCase('storage-prune-retention');
  const today = dayWindowContaining(new Date()).dayKey;
  const oldDay = shiftDayKey(today, -5);
  const now = Date.now();
  const recentPath = writePanelFrame(framesDirectory, today, 'recent.jpg', 40, new Date(now - 60 * 60 * 1000));
  const oldPath = writePanelFrame(framesDirectory, oldDay, 'old.jpg', 60, new Date(now - 5 * 86_400_000));
  seedStorageRow(journalPath, { key: 'recent', day: today, filePath: recentPath, bytes: 40, capturedAt: now });
  seedStorageRow(journalPath, { key: 'old', day: oldDay, filePath: oldPath, bytes: 60, capturedAt: now - 5 * 86_400_000 });

  const response = await postJson(fakeHost(storageRuntime(journalPath)), PANEL_STORAGE_PRUNE_PATH, {
    mode: 'retention',
    confirm: true,
  });

  assert.equal(response.status, 200);
  const payload = (await response.json()) as PanelStoragePruneResponse;
  assert.deepEqual(payload.prune.removed, { files: 1, bytes: 60, videos: { files: 0, bytes: 0 } });
  assert.deepEqual(payload.prune.kept, { files: 1, bytes: 40, videos: { files: 0, bytes: 0 } });
  assert.deepEqual(payload.prune.removed_days, [oldDay]);
  assert.deepEqual(payload.storage.frames, { files: 1, bytes: 40, day_directories: 1 });
  assert.equal(existsSync(recentPath), true);
  assert.equal(existsSync(oldPath), false);
});

test('the prune route refuses a missing confirmation or an unknown mode and deletes nothing', async () => {
  const { journalPath, framesDirectory } = storageCase('storage-prune-refused');
  const today = dayWindowContaining(new Date()).dayKey;
  const path = writePanelFrame(framesDirectory, today, 'keep.jpg', 25);
  seedStorageRow(journalPath, { key: 'keep', day: today, filePath: path, bytes: 25, capturedAt: Date.now() });
  const routes = fakeHost(storageRuntime(journalPath));

  for (const body of [
    JSON.stringify({ mode: 'all' }),
    JSON.stringify({ mode: 'all', confirm: false }),
    JSON.stringify({ mode: 'nonsense', confirm: true }),
    JSON.stringify({ mode: 'all', target: 'recordings', confirm: true }),
  ]) {
    const response = await postJson(routes, PANEL_STORAGE_PRUNE_PATH, body);
    assert.equal(response.status, 400, `${body} is invalid input`);
    assert.equal(response.headers.get('content-type'), 'application/json; charset=utf-8');
    const error = (await response.json()) as { error: string };
    assert.match(error.error, /Nothing was/);
  }

  assert.equal(existsSync(path), true, 'a refused cleanup deletes nothing');
  assert.equal(storageRowPointers(journalPath)[0]?.file_path, path);
});

test('the storage route reports the native video block beside the frames block', async () => {
  const { journalPath, framesDirectory } = storageCase('storage-videos');
  const videosDirectory = defaultVideosDirectory(journalPath);
  const today = dayWindowContaining(new Date()).dayKey;
  const now = Date.now();
  const firstStart = now - 2 * 3_600_000;
  writePanelFrame(framesDirectory, today, 'frame.jpg', 10);
  writePanelSegment(videosDirectory, today, firstStart, firstStart + 60_000, 120);
  writePanelSegment(videosDirectory, today, firstStart + 60_000, firstStart + 120_000, 30);
  // A hidden in-progress segment is never counted as video storage.
  mkdirSync(join(videosDirectory, today), { recursive: true });
  writeFileSync(join(videosDirectory, today, '.segment-1700000000000-part.mp4'), Buffer.alloc(9, 1));

  const response = await fetchStorage(fakeHost(storageRuntime(journalPath)));
  assert.equal(response.status, 200);
  const payload = (await response.json()) as PanelStorageResponse;

  assert.equal(payload.storage.videos_directory, videosDirectory);
  assert.equal(payload.storage.videos_exists, true);
  assert.deepEqual(payload.storage.frames, { files: 1, bytes: 10, day_directories: 1 });
  assert.deepEqual(payload.storage.videos, {
    files: 2,
    bytes: 150,
    day_directories: 1,
    oldest_captured_at: new Date(firstStart).toISOString(),
    newest_captured_at: new Date(firstStart + 60_000).toISOString(),
  });
  assert.equal(payload.storage.retention.video_keep_days, 7);
});

test('the prune route deletes only the targeted root and reports both roots', async () => {
  const { journalPath, framesDirectory } = storageCase('storage-prune-videos');
  const videosDirectory = defaultVideosDirectory(journalPath);
  const today = dayWindowContaining(new Date()).dayKey;
  const now = Date.now();
  const framePath = writePanelFrame(framesDirectory, today, 'keep.jpg', 25);
  seedStorageRow(journalPath, { key: 'keep', day: today, filePath: framePath, bytes: 25, capturedAt: now });
  const segmentPath = writePanelSegment(videosDirectory, today, now - 60_000, now, 75);

  const routes = fakeHost(storageRuntime(journalPath));
  // A missing confirmation is refused before the target is even read.
  const unconfirmed = await postJson(routes, PANEL_STORAGE_PRUNE_PATH, {
    mode: 'all',
    target: 'videos',
  });
  assert.equal(unconfirmed.status, 400);
  assert.equal(existsSync(segmentPath), true);

  const response = await postJson(routes, PANEL_STORAGE_PRUNE_PATH, {
    mode: 'all',
    target: 'videos',
    confirm: true,
  });
  assert.equal(response.status, 200);
  const payload = (await response.json()) as PanelStoragePruneResponse;
  assert.equal(payload.prune.target, 'videos');
  assert.deepEqual(payload.prune.removed, { files: 0, bytes: 0, videos: { files: 1, bytes: 75 } });
  assert.deepEqual(payload.prune.kept, { files: 1, bytes: 25, videos: { files: 0, bytes: 0 } });
  assert.deepEqual(payload.prune.removed_video_days, [today]);
  assert.equal(existsSync(segmentPath), false);
  assert.equal(existsSync(framePath), true, 'a videos target leaves the frames and their rows');
  assert.deepEqual(storageRowPointers(journalPath)[0]?.file_path, framePath);
  // The fresh read in the same answer reports the emptied video block.
  assert.deepEqual(payload.storage.videos, { files: 0, bytes: 0, day_directories: 0 });
});

test('the capture pause route delivers the switch to the captured engine hook', async () => {
  const { journalPath } = storageCase('capture-pause-hook');
  const runtime = makeRuntime('/nonexistent/dayflow/chunks.sqlite', {
    journalPath,
    source: 'owned',
    dayflow: false,
    capture: {
      enabled: true,
      intervalSeconds: 45,
      idleSeconds: 120,
      maxFramesPerDay: 1200,
      keepFramesDays: 0,
      retentionCheckMinutes: 15,
      pauseApps: [],
      displays: 'main',
    },
  });
  const delivered: boolean[] = [];
  const routes = fakeHost(runtime, {
    capturePause: (paused) => {
      delivered.push(paused);
    },
  });

  const paused = await postJson(routes, PANEL_CAPTURE_PAUSE_PATH, { paused: true });
  assert.equal(paused.status, 200);
  const resumed = await postJson(routes, PANEL_CAPTURE_PAUSE_PATH, { paused: false });
  assert.equal(resumed.status, 200);
  assert.deepEqual(delivered, [true, false], 'the journal write is followed by the engine delivery');

  // A rejected body never reaches the hook, so a bad pause cannot stop a recorder.
  const invalid = await postJson(routes, PANEL_CAPTURE_PAUSE_PATH, { paused: 'yes' });
  assert.equal(invalid.status, 400);
  assert.deepEqual(delivered, [true, false]);
});

test('the prune route answers 503 when the frames path cannot be walked', async () => {
  const { journalPath, framesDirectory } = storageCase('storage-broken');
  // The parent directory exists (the journal path is beside it), but the frames
  // path is a regular file: walking it is a filesystem failure, not a no-op.
  writeFileSync(framesDirectory, 'not a directory');

  const response = await postJson(fakeHost(storageRuntime(journalPath)), PANEL_STORAGE_PRUNE_PATH, {
    mode: 'all',
    confirm: true,
  });

  assert.equal(response.status, 503);
  assert.equal(response.headers.get('content-type'), 'application/json; charset=utf-8');
  const body = (await response.json()) as PanelError;
  assert.equal(typeof body.error, 'string');
  assert.equal(existsSync(framesDirectory), true);
});
