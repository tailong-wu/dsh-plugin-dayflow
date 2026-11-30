/**
 * The day view's inline goal editor: seeding the form from a saved goal,
 * offering the day's categories, and building the write body the host route
 * accepts. The component itself is covered by the typecheck and the bundle
 * build; the decisions live in these pure helpers.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  buildDayGoalInput,
  GOAL_ERROR_MAX_LENGTH,
  GOAL_MINUTES_MAX,
  goalCategoryChoices,
  goalFormValues,
  toggleGoalCategory,
  truncateGoalError,
} from '../src/client/format.js';
import type { GoalFormValues } from '../src/client/format.js';
import type { PanelCategory, PanelGoal } from '../src/panel-contract.js';

/** One day category with the fields the form reads. */
function category(name: string, color_hex: string): PanelCategory {
  return { name, minutes: 30, share: 0.1, color_hex };
}

const dayCategories: PanelCategory[] = [
  category('Work', '#123456'),
  category('Communication', '#abcdef'),
  category('Distraction', '#ff0000'),
];

const emptyValues: GoalFormValues = {
  focus_minutes: '',
  distraction_limit_minutes: '',
  focus_categories: [],
  distraction_categories: [],
};

/** A goal carrying only the fields the case needs. */
function goal(fields: Partial<PanelGoal> = {}): PanelGoal {
  return { focus_categories: [], distraction_categories: [], ...fields };
}

test('the form seeds from the saved goal, and opens empty without one', () => {
  assert.deepEqual(goalFormValues(null), emptyValues);
  assert.deepEqual(goalFormValues(undefined), emptyValues);

  const saved = goal({
    focus_minutes: 270,
    distraction_limit_minutes: 60,
    focus_categories: [{ name: 'Work' }, { name: '' }],
    distraction_categories: [{ name: 'Distraction', color_hex: '#ff0000' }],
  });
  assert.deepEqual(goalFormValues(saved), {
    focus_minutes: '270',
    distraction_limit_minutes: '60',
    focus_categories: ['Work'],
    distraction_categories: ['Distraction'],
  });

  // A target the goal does not carry stays blank, so the required field never
  // starts on a zero the user did not choose.
  assert.deepEqual(goalFormValues(goal({ distraction_limit_minutes: 45 })), {
    ...emptyValues,
    distraction_limit_minutes: '45',
  });
});

test('the checkbox list is the day categories plus goal-only names', () => {
  assert.deepEqual(
    goalCategoryChoices(dayCategories, null).map((choice) => choice.name),
    ['Work', 'Communication', 'Distraction'],
  );

  const saved = goal({
    focus_categories: [{ name: 'Communication' }, { name: 'Legacy', color_hex: '#00ff00' }],
    distraction_categories: [{ name: 'Distraction' }],
  });
  // A goal-only category is still offered, so saving the goal again does not
  // silently drop a name the day no longer lists.
  assert.deepEqual(
    goalCategoryChoices(dayCategories, saved).map((choice) => choice.name),
    ['Work', 'Communication', 'Distraction', 'Legacy'],
  );

  const choices = goalCategoryChoices(dayCategories, saved);
  // The day's own color wins for a category it still carries; a goal-only
  // category keeps the color the goal stored.
  assert.equal(choices[1]?.color_hex, '#abcdef');
  assert.deepEqual(choices[3], { name: 'Legacy', color_hex: '#00ff00' });

  // Blank category names are never offered, even when a stored goal has one.
  assert.deepEqual(goalCategoryChoices([], goal({ focus_categories: [{ name: '' }] })), []);
});

test('toggling a category touches only its own role list', () => {
  const focused = toggleGoalCategory(emptyValues, 'focus', 'Work');
  assert.deepEqual(focused.focus_categories, ['Work']);
  assert.deepEqual(focused.distraction_categories, []);

  // One name can sit in both roles; the host keeps the two lists separately.
  const both = toggleGoalCategory(focused, 'distraction', 'Work');
  assert.deepEqual(both.focus_categories, ['Work']);
  assert.deepEqual(both.distraction_categories, ['Work']);

  const removed = toggleGoalCategory(both, 'focus', 'Work');
  assert.deepEqual(removed.focus_categories, []);
  assert.deepEqual(removed.distraction_categories, ['Work']);

  // The input values are never mutated, so React state updates stay reliable.
  assert.deepEqual(emptyValues.focus_categories, []);
  const two = toggleGoalCategory(toggleGoalCategory(emptyValues, 'focus', 'A'), 'focus', 'B');
  assert.deepEqual(two.focus_categories, ['A', 'B']);

  // A toggle leaves the typed minute fields untouched, including a draft.
  assert.equal(toggleGoalCategory({ ...emptyValues, focus_minutes: '90' }, 'focus', 'X').focus_minutes, '90');
});

test('the form builds the write body from whole minute values', () => {
  const result = buildDayGoalInput(
    {
      focus_minutes: '270',
      distraction_limit_minutes: '60',
      focus_categories: ['Work'],
      distraction_categories: ['Distraction'],
    },
    '2026-10-19',
  );
  assert.ok(result.ok);
  assert.deepEqual(result.input, {
    date: '2026-10-19',
    focus_minutes: 270,
    distraction_limit_minutes: 60,
    focus_categories: ['Work'],
    distraction_categories: ['Distraction'],
  });

  // Zero is a real target, and the bound itself is still accepted.
  const zero = buildDayGoalInput({ ...emptyValues, focus_minutes: '0' });
  assert.ok(zero.ok);
  assert.equal(zero.input.focus_minutes, 0);
  const bound = buildDayGoalInput({ ...emptyValues, focus_minutes: String(GOAL_MINUTES_MAX) });
  assert.ok(bound.ok);
  assert.equal(bound.input.focus_minutes, GOAL_MINUTES_MAX);

  // The optional distraction limit is omitted when blank, never sent as null,
  // and the day is omitted when the caller does not name one.
  const focusOnly = buildDayGoalInput({ ...emptyValues, focus_minutes: ' 90 ' });
  assert.ok(focusOnly.ok);
  assert.deepEqual(focusOnly.input, {
    focus_minutes: 90,
    focus_categories: [],
    distraction_categories: [],
  });
  assert.equal('date' in focusOnly.input, false);
  assert.equal('distraction_limit_minutes' in focusOnly.input, false);

  // Both category lists always travel, so clearing every checkbox clears the
  // stored selection; names are trimmed and de-duplicated on the way out.
  const cleaned = buildDayGoalInput({
    ...emptyValues,
    focus_minutes: '1',
    focus_categories: [' Work ', 'Work', '', 'Play'],
    distraction_categories: [''],
  });
  assert.ok(cleaned.ok);
  assert.deepEqual(cleaned.input.focus_categories, ['Work', 'Play']);
  assert.deepEqual(cleaned.input.distraction_categories, []);
});

test('the form names the field that keeps the write from being valid', () => {
  assert.deepEqual(buildDayGoalInput(emptyValues), {
    ok: false,
    error: 'goalFocusRequired',
    field: 'focus_minutes',
  });
  assert.deepEqual(buildDayGoalInput({ ...emptyValues, focus_minutes: '   ' }), {
    ok: false,
    error: 'goalFocusRequired',
    field: 'focus_minutes',
  });

  for (const invalidFocus of ['12.5', '-1', '1441', 'abc', '1e3', '01x']) {
    assert.deepEqual(
      buildDayGoalInput({ ...emptyValues, focus_minutes: invalidFocus }),
      { ok: false, error: 'goalMinutesRange', field: 'focus_minutes' },
      `focus minutes ${invalidFocus}`,
    );
  }

  for (const invalidLimit of ['12.5', '-5', '1441', 'soon']) {
    assert.deepEqual(
      buildDayGoalInput({ ...emptyValues, focus_minutes: '60', distraction_limit_minutes: invalidLimit }),
      { ok: false, error: 'goalMinutesRange', field: 'distraction_limit_minutes' },
      `distraction limit ${invalidLimit}`,
    );
  }
});

test('a host failure is trimmed and cut to one line', () => {
  assert.equal(truncateGoalError('  Dayflow edits are disabled.  '), 'Dayflow edits are disabled.');
  assert.equal(truncateGoalError(''), '');
  assert.equal(truncateGoalError('dayflow 400: invalid_input'), 'dayflow 400: invalid_input');

  const long = 'x'.repeat(GOAL_ERROR_MAX_LENGTH + 50);
  const cut = truncateGoalError(long);
  assert.equal(cut, `${'x'.repeat(GOAL_ERROR_MAX_LENGTH)}…`);
  assert.equal(cut.length, GOAL_ERROR_MAX_LENGTH + 1);

  // The limit is honoured exactly, including a boundary-sized message.
  assert.equal(truncateGoalError('abcdef', 3), 'abc…');
  assert.equal(truncateGoalError('abc', 3), 'abc');
  assert.equal(truncateGoalError('abcdef', 0), '…');
});
