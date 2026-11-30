/**
 * The day view's per-card Edit/Delete entries: seeding the inline form from the
 * card, offering the day's categories, building the activities route's two
 * bodies, and explaining a rejected form. The component itself is covered by
 * the typecheck and the bundle build; the decisions live in these pure helpers.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  ACTIVITY_CATEGORY_MAX,
  ACTIVITY_ERROR_MAX_LENGTH,
  ACTIVITY_TITLE_MAX,
  activityCategoryChoices,
  activityFormErrorCopy,
  activityFormValues,
  buildActivityDeleteInput,
  buildActivityUpdateInput,
  truncateActivityError,
} from '../src/client/format.js';
import type { PanelCard, PanelCategory } from '../src/panel-contract.js';
import { EN, ZH } from '../src/client/locale.js';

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

/** One day category with the fields the select reads. */
function category(name: string, color_hex: string): PanelCategory {
  return { name, minutes: 30, share: 0.1, color_hex };
}

const dayCategories: PanelCategory[] = [
  category('Work', '#123456'),
  category('Communication', '#abcdef'),
  category('Distraction', '#ff0000'),
];

/** One card carrying only the fields the form reads. */
function card(fields: Partial<PanelCard> = {}): PanelCard {
  return {
    record_id: 7,
    start: '2026-10-19T09:12:00+08:00',
    end: '2026-10-19T09:40:00+08:00',
    duration_minutes: 28,
    title: 'Writing the DSH plugin',
    summary: '',
    category: 'Work',
    ...fields,
  };
}

test('the bounds match the route the panel writes through', () => {
  // These exact numbers are the host's validation, repeated here so a change on
  // one side can never silently make the client's first check wrong.
  assert.equal(ACTIVITY_TITLE_MAX, 200);
  assert.equal(ACTIVITY_CATEGORY_MAX, 80);
  assert.equal(ACTIVITY_ERROR_MAX_LENGTH, 160);
});

test('the form seeds from the card it edits', () => {
  assert.deepEqual(activityFormValues(card()), {
    title: 'Writing the DSH plugin',
    category: 'Work',
  });

  // A card with no title and no category opens blank rather than collapsing the
  // fields, so the user can type a title over the "untitled" card.
  assert.deepEqual(activityFormValues(card({ title: '', category: '' })), {
    title: '',
    category: '',
  });
  assert.deepEqual(activityFormValues(card({ title: '  padded  ' })), {
    title: '  padded  ',
    category: 'Work',
  });
});

test('the category select offers the day categories plus the card-only name', () => {
  assert.deepEqual(
    activityCategoryChoices(dayCategories, 'Work').map((choice) => choice.name),
    ['Work', 'Communication', 'Distraction'],
  );
  // The day's own order and colors are what the chips show, so the select shows
  // the same ones; the current category is not duplicated.
  assert.deepEqual(activityCategoryChoices(dayCategories, 'Work')[0], {
    name: 'Work',
    color_hex: '#123456',
  });

  // A category the card still carries after it left the day is kept, so saving
  // a title change cannot silently reassign the card.
  assert.deepEqual(
    activityCategoryChoices(dayCategories, 'Legacy').map((choice) => choice.name),
    ['Work', 'Communication', 'Distraction', 'Legacy'],
  );
  assert.deepEqual(activityCategoryChoices(dayCategories, 'Legacy')[3], { name: 'Legacy' });

  // An uncategorized card adds no option of its own: the form renders its own
  // placeholder, because the route cannot clear the category.
  assert.deepEqual(
    activityCategoryChoices(dayCategories, '').map((choice) => choice.name),
    ['Work', 'Communication', 'Distraction'],
  );
  assert.deepEqual(activityCategoryChoices([], ''), []);

  // Blank and duplicate names never reach the select.
  assert.deepEqual(
    activityCategoryChoices([category('', '#000000'), category('Work', '#123456')], 'Work').map(
      (choice) => choice.name,
    ),
    ['Work'],
  );
  // A padded current name is matched trimmed, so it is not offered twice.
  assert.deepEqual(
    activityCategoryChoices(dayCategories, ' Work ').map((choice) => choice.name),
    ['Work', 'Communication', 'Distraction'],
  );
});

test('the form builds the activities update body from its values', () => {
  const result = buildActivityUpdateInput({ title: 'Deep work', category: 'Work' }, 7);
  assert.ok(result.ok);
  assert.deepEqual(result.input, {
    action: 'update',
    record_id: 7,
    title: 'Deep work',
    category: 'Work',
  });

  // Both provided values are trimmed on the way out.
  const padded = buildActivityUpdateInput({ title: '  Deep work  ', category: ' Work ' }, 7);
  assert.ok(padded.ok);
  assert.deepEqual(padded.input, {
    action: 'update',
    record_id: 7,
    title: 'Deep work',
    category: 'Work',
  });

  // A card with no category sends only the title: an empty category would be
  // rejected by the route, not clear the stored one.
  const titleOnly = buildActivityUpdateInput({ title: 'Deep work', category: '' }, 7);
  assert.ok(titleOnly.ok);
  assert.deepEqual(titleOnly.input, { action: 'update', record_id: 7, title: 'Deep work' });
  assert.equal('category' in titleOnly.input, false);
  const whitespaceCategory = buildActivityUpdateInput({ title: 'Deep work', category: '   ' }, 7);
  assert.ok(whitespaceCategory.ok);
  assert.equal('category' in whitespaceCategory.input, false);

  // The bound itself is accepted; one character past it is not.
  const atTitleBound = buildActivityUpdateInput(
    { title: 'x'.repeat(ACTIVITY_TITLE_MAX), category: 'Work' },
    7,
  );
  assert.ok(atTitleBound.ok);
  const atCategoryBound = buildActivityUpdateInput(
    { title: 'ok', category: 'c'.repeat(ACTIVITY_CATEGORY_MAX) },
    7,
  );
  assert.ok(atCategoryBound.ok);
  assert.equal(atCategoryBound.input.category, 'c'.repeat(ACTIVITY_CATEGORY_MAX));
});

test('the form names the value that keeps the update from being valid', () => {
  for (const blank of ['', '   ', '\n\t']) {
    assert.deepEqual(buildActivityUpdateInput({ title: blank, category: 'Work' }, 7), {
      ok: false,
      error: 'activityTitleRequired',
    });
  }

  assert.deepEqual(
    buildActivityUpdateInput({ title: 'x'.repeat(ACTIVITY_TITLE_MAX + 1), category: 'Work' }, 7),
    { ok: false, error: 'activityTitleTooLong' },
  );
  assert.deepEqual(
    buildActivityUpdateInput({ title: 'ok', category: 'c'.repeat(ACTIVITY_CATEGORY_MAX + 1) }, 7),
    { ok: false, error: 'activityCategoryTooLong' },
  );

  // The title is checked first, so an invalid title never hides behind an
  // invalid category.
  assert.deepEqual(
    buildActivityUpdateInput(
      { title: 'x'.repeat(ACTIVITY_TITLE_MAX + 1), category: 'c'.repeat(ACTIVITY_CATEGORY_MAX + 1) },
      7,
    ),
    { ok: false, error: 'activityTitleTooLong' },
  );
});

test('every form refusal explains itself in both languages', () => {
  assert.equal(activityFormErrorCopy('activityTitleRequired', enT), 'Enter a title');
  assert.equal(activityFormErrorCopy('activityTitleRequired', zhT), '请输入标题');
  assert.equal(
    activityFormErrorCopy('activityTitleTooLong', enT),
    `Title is too long (max ${ACTIVITY_TITLE_MAX} characters)`,
  );
  assert.equal(
    activityFormErrorCopy('activityCategoryTooLong', zhT),
    `分类名太长（最多 ${ACTIVITY_CATEGORY_MAX} 个字符）`,
  );
  // The resolved copy never leaks the raw placeholder.
  for (const error of [
    'activityTitleRequired',
    'activityTitleTooLong',
    'activityCategoryTooLong',
  ] as const) {
    for (const t of [enT, zhT]) {
      assert.doesNotMatch(activityFormErrorCopy(error, t), /\{\w+\}/, `${error} resolves its placeholders`);
    }
  }
});

test('the delete body always carries the user confirmation', () => {
  // The inline confirmation is the user's agreement, so the body is built only
  // after it and always carries `confirm: true`.
  assert.deepEqual(buildActivityDeleteInput(7), {
    action: 'delete',
    record_id: 7,
    confirm: true,
  });
});

test('a host failure is trimmed and cut to one line', () => {
  assert.equal(truncateActivityError('  Dayflow edits are disabled.  '), 'Dayflow edits are disabled.');
  assert.equal(truncateActivityError(''), '');
  assert.equal(truncateActivityError('dayflow 400: invalid_input'), 'dayflow 400: invalid_input');

  const long = 'x'.repeat(ACTIVITY_ERROR_MAX_LENGTH + 50);
  const cut = truncateActivityError(long);
  assert.equal(cut, `${'x'.repeat(ACTIVITY_ERROR_MAX_LENGTH)}…`);
  assert.equal(cut.length, ACTIVITY_ERROR_MAX_LENGTH + 1);

  // The limit is honoured exactly, including a boundary-sized message.
  assert.equal(truncateActivityError('abcdef', 3), 'abc…');
  assert.equal(truncateActivityError('abc', 3), 'abc');
  assert.equal(truncateActivityError('abcdef', 0), '…');
  // A negative limit behaves like zero rather than slicing from the end.
  assert.equal(truncateActivityError('abcdef', -2), '…');
});
