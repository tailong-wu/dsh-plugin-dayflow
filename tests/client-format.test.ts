/**
 * Panel formatting helpers, shared by the browser bundle and this suite.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  compactDuration,
  compactGoalText,
  dayLabel,
  formatClock,
  formatDuration,
  formatHour,
  formatShare,
  goalDetail,
  goalMarkerText,
  goalSummary,
  layoutDayCards,
  leadingBlanks,
  longDate,
  monthKeyOf,
  monthLabel,
  monthOfDay,
  panelLanguage,
  ratingColor,
  ratingDots,
  ratingLabel,
  ratingTimeRange,
  ratingsMarkerText,
  ratingsSummary,
  RATING_DOTS_LIMIT,
  shiftWeekKey,
  shortDate,
  todayKey,
  weekRangeLabel,
  weekdayLabels,
} from '../src/client/format.js';
import type { PanelCard, PanelGoal, PanelRating } from '../src/panel-contract.js';
import { EN, ZH } from '../src/client/locale.js';
import { SYSTEM_SETTINGS_SCREEN_RECORDING_URL } from '../src/client/setup.js';

const en = (key: string): string => EN[key] ?? key;
const zh = (key: string): string => ZH[key] ?? key;

test('durations match the host rendering', () => {
  assert.equal(formatDuration(0), '0m');
  assert.equal(formatDuration(45), '45m');
  assert.equal(formatDuration(60), '1h');
  assert.equal(formatDuration(125), '2h 05m');
  assert.equal(formatDuration(-5), '0m');
});

test('clock times read as the app shows them', () => {
  const nineTwelve = new Date(2026, 9, 19, 9, 12, 0);
  assert.equal(formatClock(nineTwelve.toISOString()), '9:12 AM');
  assert.equal(formatClock(nineTwelve.toISOString(), 'zh-CN'), '09:12');
  assert.equal(formatClock(new Date(2026, 9, 19, 21, 5).toISOString(), 'zh-CN'), '21:05');
  assert.equal(formatClock('not-a-date'), '');
});

test('the panel formats dates in the language the translator speaks', () => {
  assert.equal(panelLanguage(en), 'en-US');
  assert.equal(panelLanguage(zh), 'zh-CN');
});

test('the day label prefers Today and Yesterday', () => {
  assert.equal(dayLabel('2026-10-19', '2026-10-19', en), 'Today');
  assert.equal(dayLabel('2026-10-18', '2026-10-19', en), 'Yesterday');
  assert.equal(dayLabel('2026-10-19', '2026-10-19', zh), '今天');
  assert.equal(dayLabel('2026-10-18', '2026-10-19', zh), '昨天');

  const older = dayLabel('2026-10-01', '2026-10-19', en);
  assert.match(older, /Oct/);
  assert.match(older, /1/);
});

test('both dictionaries carry the same keys', () => {
  assert.deepEqual(Object.keys(ZH).sort(), Object.keys(EN).sort());
  for (const [key, value] of Object.entries(EN)) {
    assert.ok(value.length > 0, `English copy for ${key} is not empty`);
  }
});

test('the direct-endpoint card copy is in both dictionaries', () => {
  // Fixed sentences: no placeholder may reach the panel.
  const fixed = [
    'settingsEndpointTitle',
    'settingsEndpointHint',
    'settingsEndpointCodingPlanHint',
    'settingsEndpointConsentHint',
    'settingsEndpointTakesPrecedence',
    'settingsEndpointModeHost',
    'settingsEndpointPreset',
    'settingsEndpointPresetCustom',
    'settingsEndpointPresetDeepseek',
    'settingsEndpointPresetGlm',
    'settingsEndpointPresetKimi',
    'settingsEndpointPresetOpenrouter',
    'settingsEndpointBaseUrl',
    'settingsEndpointModel',
    'settingsEndpointModelHint',
    'settingsEndpointLabel',
    'settingsEndpointLabelHint',
    'settingsEndpointApiKey',
    'settingsEndpointKeyPlaceholderEmpty',
    'settingsEndpointKeyPlaceholderSavedNoMask',
    'settingsEndpointKeyStoreHint',
    'settingsEndpointKeyConfiguredNoMask',
    'settingsEndpointKeyMissing',
    'settingsEndpointKeyMissingAction',
    'settingsEndpointReadOnlyAction',
    'settingsEndpointKeyReadOnly',
    'settingsEndpointSave',
    'settingsEndpointSaving',
    'settingsEndpointWorking',
    'settingsEndpointSaved',
    'settingsEndpointClearKey',
    'settingsEndpointUseDefault',
    'settingsEndpointLoadFailed',
    'settingsEndpointSaveFailed',
    'settingsEndpointUnavailable',
    'settingsEndpointPairRequired',
    'settingsEndpointInvalidUrl',
  ];
  for (const key of fixed) {
    assert.ok((EN[key] ?? '').length > 0, `English copy for ${key} is not empty`);
    assert.ok((ZH[key] ?? '').length > 0, `Chinese copy for ${key} is not empty`);
    assert.doesNotMatch(EN[key] ?? '', /\{\w+\}/, `English copy for ${key} has no placeholder`);
    assert.doesNotMatch(ZH[key] ?? '', /\{\w+\}/, `Chinese copy for ${key} has no placeholder`);
  }

  // The interpolated sentences name every value the panel substitutes.
  const interpolated: [string, readonly string[]][] = [
    ['settingsEndpointSummaryHint', ['label']],
    ['settingsEndpointModeCustom', ['detail']],
    ['settingsEndpointKeyPlaceholderSaved', ['masked']],
    ['settingsEndpointKeyConfigured', ['masked']],
    ['settingsEndpointKeySource', ['source']],
    ['settingsEndpointLabelTooLong', ['max']],
  ];
  for (const [key, placeholders] of interpolated) {
    for (const dictionary of [EN, ZH]) {
      const copy = dictionary[key] ?? '';
      assert.ok(copy.length > 0, `copy for ${key} is not empty`);
      for (const placeholder of placeholders) {
        assert.ok(copy.includes(`{${placeholder}}`), `${key} carries {${placeholder}}`);
      }
    }
  }
});

test('compact durations fit a small ring centre', () => {
  assert.equal(compactDuration(0), '0m');
  assert.equal(compactDuration(28), '28m');
  assert.equal(compactDuration(60), '1h');
  assert.equal(compactDuration(402), '6h42');
});

test('shares render as whole percentages', () => {
  assert.equal(formatShare(0.659), '66%');
  assert.equal(formatShare(0), '0%');
  assert.equal(formatShare(1), '100%');
});

test('month and weekday labels follow the panel language', () => {
  assert.equal(monthLabel('2026-10', en), 'October 2026');
  assert.match(monthLabel('2026-10', zh), /2026/);
  const weekdays = weekdayLabels(en);
  assert.equal(weekdays.length, 7);
  assert.match(weekdays[0] ?? '', /^Mon/);
  assert.match(weekdays[6] ?? '', /^Sun/);
});

test('the calendar starts on Monday', () => {
  // 2026-10-01 is a Thursday, so three blanks precede it.
  assert.equal(leadingBlanks('2026-10'), 3);
  assert.equal(leadingBlanks('2026-06'), 0, 'June 2026 starts on a Monday');
  assert.equal(leadingBlanks('2026-11'), 6, 'November 2026 starts on a Sunday');
});

test('full dates carry the weekday', () => {
  assert.equal(shortDate('2026-10-19', en), 'Mon, Oct 19');
  assert.match(longDate('2026-10-19', en), /Monday, October 19, 2026/);
});

test('local day and month keys are stable', () => {
  assert.match(todayKey(), /^\d{4}-\d{2}-\d{2}$/);
  assert.match(monthKeyOf(new Date(2026, 9, 19, 12)), /^2026-10$/);
  assert.equal(monthOfDay('2026-10-19'), '2026-10');
});

/**
 * A card on the local 2026-10-19 at the given local hours.
 *
 * Built from local `Date`s rather than a fixed `+08:00` offset: the layout reads
 * local hours, and a CI runner in UTC must see the same clock positions as a
 * developer in Asia/Shanghai.
 */
function card(recordId: number, startHour: number, endHour: number, category = 'Work'): PanelCard {
  const start = new Date(2026, 9, 19, startHour, 0, 0, 0);
  const end = new Date(2026, 9, 19, endHour, 0, 0, 0);
  return {
    record_id: recordId,
    start: start.toISOString(),
    end: end.toISOString(),
    duration_minutes: Math.round((end.getTime() - start.getTime()) / 60_000),
    title: `Card ${recordId}`,
    summary: '',
    category,
  };
}

test('the week axis labels hours per language', () => {
  assert.equal(formatHour(9), '9 AM');
  assert.equal(formatHour(0), '12 AM');
  assert.equal(formatHour(12), '12 PM');
  assert.equal(formatHour(13), '1 PM');
  assert.equal(formatHour(9, 'zh-CN'), '09:00');
  assert.equal(formatHour(25), '1 AM');
});

test('cards pack into the fewest non-overlapping lanes', () => {
  const placed = layoutDayCards([card(1, 9, 10), card(2, 9, 10), card(3, 10, 11), card(4, 12, 13)]);
  assert.deepEqual(placed.map((entry) => entry.card.record_id), [1, 2, 3, 4]);
  assert.deepEqual(placed.map((entry) => entry.lane), [0, 1, 0, 0]);
  assert.equal(placed[0]?.lanes, 2);
  assert.equal(placed[2]?.topMinutes, 600);
  assert.equal(placed[2]?.heightMinutes, 60);
});

test('a card keeps a minimum height and clamps to the day', () => {
  const [short] = layoutDayCards([card(1, 9, 9)]);
  assert.ok(short);
  assert.equal(short.heightMinutes, 18);
  const lateStart = new Date(2026, 9, 19, 23, 0, 0, 0);
  const lateEnd = new Date(2026, 9, 20, 2, 0, 0, 0);
  const [late] = layoutDayCards([
    { ...card(1, 23, 23), start: lateStart.toISOString(), end: lateEnd.toISOString() },
  ]);
  assert.ok(late);
  assert.equal(late.heightMinutes, 60, '23:00 to midnight is one hour, not three');
});

test('week anchors shift by whole weeks', () => {
  assert.equal(shiftWeekKey('2026-10-19', 1), '2026-10-26');
  assert.equal(shiftWeekKey('2026-10-19', -1), '2026-10-12');
});

test('the week range label follows the language', () => {
  assert.equal(weekRangeLabel('2026-10-19', '2026-10-25', en), 'Oct 19 – Oct 25, 2026');
  assert.equal(weekRangeLabel('2026-10-19', '2026-10-25', zh), '2026年10月19日 – 10月25日');
});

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

/** A goal carrying only the fields the case needs. */
function goal(fields: Partial<PanelGoal>): PanelGoal {
  return { focus_categories: [], distraction_categories: [], ...fields };
}

/** A review mark on the local 2026-10-19 covering a quarter of the hour. */
function mark(rating: string, startHour = 9): PanelRating {
  const start = new Date(2026, 9, 19, startHour, 0, 0, 0);
  const end = new Date(2026, 9, 19, startHour, 15, 0, 0);
  return { start: start.toISOString(), end: end.toISOString(), rating };
}

test('the goal summary joins only the targets the goal carries', () => {
  assert.equal(
    goalSummary(goal({ focus_minutes: 270, distraction_limit_minutes: 120 }), enT),
    'Focus target: 4h 30m · Distraction limit: 2h',
  );
  assert.equal(goalSummary(goal({ focus_minutes: 270 }), enT), 'Focus target: 4h 30m');
  assert.equal(goalSummary(goal({ distraction_limit_minutes: 60 }), enT), 'Distraction limit: 1h');
  assert.equal(goalSummary(goal({ is_skipped: true }), enT), 'Skipped');
  assert.equal(goalSummary(goal({}), enT), '');
  assert.equal(
    goalSummary(goal({ focus_minutes: 270, distraction_limit_minutes: 120 }), zhT),
    '专注目标：4h 30m · 分心上限：2h',
  );
});

test('review ratings localise, and an unknown rating passes through', () => {
  assert.equal(ratingLabel('focused', enT), 'Focused');
  assert.equal(ratingLabel('neutral', enT), 'Neutral');
  assert.equal(ratingLabel('distracted', enT), 'Distracted');
  assert.equal(ratingLabel('focused', zhT), '专注');
  assert.equal(ratingLabel('neutral', zhT), '中性');
  assert.equal(ratingLabel('distracted', zhT), '分心');
  assert.equal(ratingLabel('tired', enT), 'tired');
  assert.equal(ratingLabel('', enT), '');
  assert.equal(ratingLabel('toString', enT), 'toString', 'a stored value cannot resolve to a built-in');
});

test('a review mark shows the stretch of the day it covers', () => {
  const start = new Date(2026, 9, 19, 10, 40, 0).toISOString();
  const end = new Date(2026, 9, 19, 10, 55, 0).toISOString();
  assert.equal(ratingTimeRange(start, end), '10:40 AM–10:55 AM');
  assert.equal(ratingTimeRange(start, end, 'zh-CN'), '10:40–10:55');
  assert.equal(ratingTimeRange('not-a-date', end), '');
});

test('the compact goal marker shows what fits a small chip', () => {
  assert.equal(compactGoalText(goal({ focus_minutes: 270 }), enT), '4h30');
  assert.equal(compactGoalText(goal({ distraction_limit_minutes: 120 }), enT), '≤2h');
  assert.equal(compactGoalText(goal({ is_skipped: true }), enT), 'Skipped');
  assert.equal(compactGoalText(goal({}), enT), '');
  assert.equal(compactGoalText(goal({ focus_categories: [{ name: 'Work' }] }), enT), '');
  assert.equal(compactGoalText(goal({ focus_minutes: 270 }), zhT), '4h30');
  assert.equal(compactGoalText(goal({ distraction_limit_minutes: 90 }), zhT), '≤1h30');
});

test('a goal marker falls back from targets to categories to its label', () => {
  assert.equal(goalDetail(goal({ focus_minutes: 270 }), enT), 'Focus target: 4h 30m');
  assert.equal(goalDetail(goal({}), enT), '');
  assert.equal(
    goalMarkerText(goal({ focus_minutes: 270, distraction_limit_minutes: 120 }), enT),
    'Goal · Focus target: 4h 30m · Distraction limit: 2h',
  );
  assert.equal(
    goalMarkerText(goal({ focus_categories: [{ name: 'Work' }], distraction_categories: [{ name: 'Social' }] }), enT),
    'Goal · Work · Social',
  );
  assert.equal(goalMarkerText(goal({}), enT), 'Goal');
  assert.equal(goalMarkerText(goal({}), zhT), '目标');
  assert.equal(goalMarkerText(goal({ is_skipped: true }), zhT), '目标 · 已跳过');
});

test('review ratings paint with the day view states', () => {
  assert.equal(ratingColor('focused'), 'var(--dsw-alias-state-success-primary)');
  assert.equal(ratingColor('distracted'), 'var(--dsw-alias-state-warn-primary)');
  assert.equal(ratingColor('neutral'), 'var(--dsw-alias-label-tertiary)');
  assert.equal(ratingColor('tired'), 'var(--dsw-alias-label-tertiary)');
  assert.equal(ratingColor(''), 'var(--dsw-alias-label-tertiary)');
});

test('a compact ratings marker keeps a few dots and counts the rest in its title', () => {
  const ratings = [mark('focused'), mark('neutral'), mark('distracted'), mark('focused', 11)];
  const dots = ratingDots(ratings);
  assert.equal(dots.length, RATING_DOTS_LIMIT);
  assert.deepEqual(
    dots.map((dot) => dot.rating),
    ['focused', 'neutral', 'distracted'],
  );
  assert.equal(dots[0]?.color, 'var(--dsw-alias-state-success-primary)');
  assert.deepEqual(ratingDots([]), []);
  assert.deepEqual(ratingDots(ratings, 1).map((dot) => dot.rating), ['focused']);
  assert.equal(ratingsSummary(ratings, enT), 'Focused ×2 · Neutral · Distracted');
  assert.equal(ratingsSummary(ratings, zhT), '专注 ×2 · 中性 · 分心');
  assert.equal(ratingsSummary([], enT), '');
  // An unknown stored value keeps its own name and sorts after the known ones.
  assert.equal(ratingsSummary([mark('tired'), mark('focused')], enT), 'Focused · tired');
  assert.equal(
    ratingsMarkerText(ratings, enT),
    'Review marks · Focused ×2 · Neutral · Distracted',
  );
  assert.equal(ratingsMarkerText(ratings, zhT), '回顾标记 · 专注 ×2 · 中性 · 分心');
  assert.equal(ratingsMarkerText([], enT), 'Review marks');
});

test('the compact month and week marker copy exists in both dictionaries', () => {
  // The bare prefixes carry no placeholder, so a title fallback never leaks one.
  for (const key of ['goalMarker', 'ratingsMarker']) {
    assert.ok((EN[key] ?? '').length > 0, `English copy for ${key} is not empty`);
    assert.ok((ZH[key] ?? '').length > 0, `Chinese copy for ${key} is not empty`);
    assert.doesNotMatch(EN[key] ?? '', /\{\w+\}/, `English copy for ${key} has no placeholder`);
    assert.doesNotMatch(ZH[key] ?? '', /\{\w+\}/, `Chinese copy for ${key} has no placeholder`);
  }
  // The titled forms interpolate the summary both languages must carry.
  for (const key of ['goalMarkerTitle', 'ratingsMarkerTitle']) {
    assert.match(EN[key] ?? '', /\{summary\}/, `English copy for ${key} names the summary`);
    assert.match(ZH[key] ?? '', /\{summary\}/, `Chinese copy for ${key} names the summary`);
  }
  for (const dictionary of [EN, ZH]) {
    assert.match(dictionary['goalLimitCompact'] ?? '', /\{value\}/);
    for (const placeholder of ['{label}', '{count}']) {
      assert.ok((dictionary['ratingRepeat'] ?? '').includes(placeholder), `ratingRepeat carries ${placeholder}`);
    }
  }
  assert.equal(enT('goalMarkerTitle', { summary: 'Focus target: 4h 30m' }), 'Goal · Focus target: 4h 30m');
  assert.equal(zhT('goalMarkerTitle', { summary: '专注目标：4h 30m' }), '目标 · 专注目标：4h 30m');
  assert.equal(enT('ratingsMarkerTitle', { summary: 'Focused ×2' }), 'Review marks · Focused ×2');
  assert.equal(zhT('ratingsMarkerTitle', { summary: '专注 ×2' }), '回顾标记 · 专注 ×2');
  assert.equal(enT('ratingRepeat', { label: 'Focused', count: 2 }), 'Focused ×2');
  assert.equal(zhT('ratingRepeat', { label: '专注', count: 2 }), '专注 ×2');
  assert.equal(enT('goalLimitCompact', { value: '2h' }), '≤2h');
  assert.equal(zhT('goalLimitCompact', { value: '2h' }), '≤2h');
});

test('the goal and review copy exists in both dictionaries', () => {
  const keys = [
    'goalTitle',
    'goalFocusTarget',
    'goalDistractionLimit',
    'goalSkipped',
    'goalNoGoal',
    'ratingsTitle',
    'ratingFocused',
    'ratingNeutral',
    'ratingDistracted',
  ];
  for (const key of keys) {
    assert.ok((EN[key] ?? '').length > 0, `English copy for ${key} is not empty`);
    assert.ok((ZH[key] ?? '').length > 0, `Chinese copy for ${key} is not empty`);
  }
});

test('the goal editor copy exists in both dictionaries', () => {
  // Every label the inline goal form renders. None carry a placeholder: the
  // host's own failure text is appended to the save-error line at runtime.
  const fixed = [
    'goalSet',
    'goalEdit',
    'goalFocusMinutes',
    'goalDistractionLimitField',
    'goalFocusCategories',
    'goalDistractionCategories',
    'goalNoCategories',
    'goalMinutesHint',
    'goalSave',
    'goalSaving',
    'goalSaveError',
    'goalFocusRequired',
    'goalMinutesRange',
  ];
  for (const key of fixed) {
    assert.ok((EN[key] ?? '').length > 0, `English copy for ${key} is not empty`);
    assert.ok((ZH[key] ?? '').length > 0, `Chinese copy for ${key} is not empty`);
    assert.doesNotMatch(EN[key] ?? '', /\{\w+\}/, `English copy for ${key} has no placeholder`);
    assert.doesNotMatch(ZH[key] ?? '', /\{\w+\}/, `Chinese copy for ${key} has no placeholder`);
  }
  // Set and Edit name the two states of the one action, so they must differ.
  assert.equal(enT('goalSet'), 'Set goal');
  assert.equal(enT('goalEdit'), 'Edit goal');
  assert.equal(zhT('goalSet'), '设定目标');
  assert.equal(zhT('goalEdit'), '编辑目标');
  assert.notEqual(enT('goalSet'), enT('goalEdit'));
  assert.notEqual(zhT('goalSet'), zhT('goalEdit'));
  // The save button's pending copy names the same action, just in progress.
  assert.equal(enT('goalSave'), 'Save');
  assert.equal(zhT('goalSave'), '保存');
  assert.equal(enT('goalSaving'), 'Saving…');
  assert.equal(enT('goalSaveError'), 'Could not save the goal');
  assert.equal(zhT('goalSaveError'), '目标保存失败');
  // The cancel action reuses the panel's existing copy rather than adding a
  // second word for the same button.
  assert.equal(enT('cancel'), 'Cancel');
  assert.equal(zhT('cancel'), '取消');
});

test('the card review copy exists in both dictionaries', () => {
  // Every label the per-card Edit/Delete entry renders. None carry a
  // placeholder: the host's own failure text is appended to the error line at
  // runtime, exactly as in the goal form.
  const fixed = [
    'activityEdit',
    'activityDelete',
    'activityTitleField',
    'activityCategoryField',
    'activitySave',
    'activitySaving',
    'activityDeleting',
    'activitySaveError',
    'activityDeleteError',
    'activityTitleRequired',
  ];
  for (const key of fixed) {
    assert.ok((EN[key] ?? '').length > 0, `English copy for ${key} is not empty`);
    assert.ok((ZH[key] ?? '').length > 0, `Chinese copy for ${key} is not empty`);
    assert.doesNotMatch(EN[key] ?? '', /\{\w+\}/, `English copy for ${key} has no placeholder`);
    assert.doesNotMatch(ZH[key] ?? '', /\{\w+\}/, `Chinese copy for ${key} has no placeholder`);
  }
  // The two card actions are distinct verbs, in both languages.
  assert.equal(enT('activityEdit'), 'Edit');
  assert.equal(zhT('activityEdit'), '编辑');
  assert.equal(enT('activityDelete'), 'Delete');
  assert.equal(zhT('activityDelete'), '删除');
  assert.notEqual(enT('activityEdit'), enT('activityDelete'));
  assert.notEqual(zhT('activityEdit'), zhT('activityDelete'));
  // The save button's pending copy names the same action, just in progress.
  assert.equal(enT('activitySave'), 'Save');
  assert.equal(zhT('activitySave'), '保存');
  assert.equal(enT('activitySaving'), 'Saving…');
  assert.notEqual(enT('activitySave'), enT('activitySaving'));
  assert.equal(enT('activitySaveError'), 'Could not save this card');
  assert.equal(zhT('activityDeleteError'), '卡片删除失败');
  // The delete confirmation is the destructive contract's one sentence: it must
  // name both the observations and the irreversibility in both languages.
  assert.equal(
    enT('activityDeleteConfirm'),
    'Delete this card? It also removes its observations. This cannot be undone.',
  );
  assert.equal(zhT('activityDeleteConfirm'), '删除这张卡片？其背后的观测也会一起删除，且无法撤销。');
  // The two bound errors interpolate the same maximum, so neither language can
  // leak a raw placeholder when a value is too long.
  for (const key of ['activityTitleTooLong', 'activityCategoryTooLong']) {
    assert.match(EN[key] ?? '', /\{max\}/, `English copy for ${key} names the maximum`);
    assert.match(ZH[key] ?? '', /\{max\}/, `Chinese copy for ${key} names the maximum`);
  }
  assert.equal(enT('activityTitleTooLong', { max: 200 }), 'Title is too long (max 200 characters)');
  assert.equal(zhT('activityCategoryTooLong', { max: 80 }), '分类名太长（最多 80 个字符）');
});

test('the quick look copy exists in both dictionaries', () => {
  // Every label the card's play entry and its media overlay render. None carry
  // a placeholder: the host's own failure text is appended to the error line at
  // runtime, as in the goal and card forms.
  const fixed = [
    'quickLook',
    'quickLookClose',
    'quickLookDialogLabel',
    'quickLookLoading',
    'quickLookError',
    'quickLookEmptyTitle',
    'quickLookEmptyBody',
    'quickLookVideoError',
    'quickLookPlay',
    'quickLookPause',
    'quickLookPrev',
    'quickLookNext',
  ];
  for (const key of fixed) {
    assert.ok((EN[key] ?? '').length > 0, `English copy for ${key} is not empty`);
    assert.ok((ZH[key] ?? '').length > 0, `Chinese copy for ${key} is not empty`);
    assert.doesNotMatch(EN[key] ?? '', /\{\w+\}/, `English copy for ${key} has no placeholder`);
    assert.doesNotMatch(ZH[key] ?? '', /\{\w+\}/, `Chinese copy for ${key} has no placeholder`);
  }
  // Play and pause name the two states of the one control, so they must differ.
  assert.equal(enT('quickLookPlay'), 'Play');
  assert.equal(zhT('quickLookPlay'), '播放');
  assert.equal(enT('quickLookPause'), 'Pause');
  assert.equal(zhT('quickLookPause'), '暂停');
  assert.notEqual(enT('quickLookPlay'), enT('quickLookPause'));
  assert.notEqual(zhT('quickLookPlay'), zhT('quickLookPause'));
  // The frame's alternative text and the segment count are the only bound
  // quick-look strings; both languages carry the same interpolation points, so
  // a screen reader or a header never shows a raw placeholder.
  for (const dictionary of [EN, ZH]) {
    for (const placeholder of ['{index}', '{count}']) {
      assert.ok(
        (dictionary['quickLookFrameAlt'] ?? '').includes(placeholder),
        `quickLookFrameAlt carries ${placeholder}`,
      );
    }
    for (const key of ['quickLookSummaryOne', 'quickLookSummary']) {
      assert.match(dictionary[key] ?? '', /\{count\}/, `${key} carries {count}`);
    }
  }
  assert.equal(enT('quickLookFrameAlt', { index: 2, count: 7 }), 'Frame 2 of 7');
  assert.equal(zhT('quickLookFrameAlt', { index: 2, count: 7 }), '第 2 帧，共 7 帧');
  assert.equal(enT('quickLookSummaryOne', { count: 1 }), '1 segment');
  assert.equal(enT('quickLookSummary', { count: 3 }), '3 segments');
  assert.equal(zhT('quickLookSummary', { count: 3 }), '3 段');
});

test('the insights copy exists in both dictionaries', () => {
  const keys = [
    'insightsTitle',
    'insightsTabTitle',
    'insightsRefresh',
    'insightsLoading',
    'insightsError',
    'insightsUnavailable',
    'insightsEmpty',
    'insightsIntroTitle',
    'insightsIntro',
    'insightsIntroTasks',
    'insightsIntroReview',
    'insightsIntroMemory',
    'insightsIntroReflections',
    'tasksSection',
    'reviewSection',
    'memorySection',
    'reflectionsSection',
    'noTasks',
    'noReviewItems',
    'noMemoryClaims',
    'noReflections',
    'stalledLabel',
    'targetLabel',
    'confidenceLabel',
    'observedLabel',
    'activeTasksCount',
  ];
  for (const key of keys) {
    assert.ok((EN[key] ?? '').length > 0, `English copy for ${key} is not empty`);
    assert.ok((ZH[key] ?? '').length > 0, `Chinese copy for ${key} is not empty`);
  }
  // The count label is the only insights key with a placeholder; both
  // dictionaries must carry the same interpolation point.
  assert.match(EN['activeTasksCount'] ?? '', /\{count\}/);
  assert.match(ZH['activeTasksCount'] ?? '', /\{count\}/);
  assert.equal(enT('activeTasksCount', { count: 3 }), '3 active');
  assert.equal(zhT('activeTasksCount', { count: 3 }), '3 个进行中');
});

test('the read-only briefs copy exists in both dictionaries', () => {
  // Every label the foldable Briefs section renders; the two dictionaries share
  // the key set, so a missing language fails in the consistency test above.
  const fixed = ['briefsSection', 'noBriefs', 'briefDayBadge', 'briefWeekBadge'];
  for (const key of fixed) {
    assert.ok((EN[key] ?? '').length > 0, `English copy for ${key} is not empty`);
    assert.ok((ZH[key] ?? '').length > 0, `Chinese copy for ${key} is not empty`);
    assert.doesNotMatch(EN[key] ?? '', /\{\w+\}/, `English copy for ${key} has no placeholder`);
    assert.doesNotMatch(ZH[key] ?? '', /\{\w+\}/, `Chinese copy for ${key} has no placeholder`);
  }
  // The day and week badges stay distinct labels so a folded row names its kind.
  assert.equal(enT('briefDayBadge'), 'Day');
  assert.equal(enT('briefWeekBadge'), 'Week');
  assert.equal(zhT('briefDayBadge'), '日');
  assert.equal(zhT('briefWeekBadge'), '周');
  // Each row's expand/collapse label names the brief it folds, so both
  // dictionaries must carry the same interpolation point and resolve it.
  for (const key of ['briefExpand', 'briefCollapse']) {
    assert.match(EN[key] ?? '', /\{title\}/);
    assert.match(ZH[key] ?? '', /\{title\}/);
  }
  assert.equal(enT('briefExpand', { title: 'Week of 2026-10-19' }), 'Expand brief: Week of 2026-10-19');
  assert.equal(zhT('briefExpand', { title: 'Week of 2026-10-19' }), '展开简报：Week of 2026-10-19');
  assert.equal(enT('briefCollapse', { title: 'Mon, Oct 19' }), 'Collapse brief: Mon, Oct 19');
  assert.equal(zhT('briefCollapse', { title: 'Mon, Oct 19' }), '收起简报：Mon, Oct 19');
  // The updated-date chip is the row's only other placeholder; both languages
  // must carry it so neither leaks a raw `{date}`.
  assert.match(EN['briefUpdated'] ?? '', /\{date\}/);
  assert.match(ZH['briefUpdated'] ?? '', /\{date\}/);
  assert.equal(enT('briefUpdated', { date: 'Nov 26' }), 'Updated Nov 26');
  assert.equal(zhT('briefUpdated', { date: '11月26日' }), '更新于 11月26日');
});

test('the read-only close history copy exists in both dictionaries', () => {
  // Every label the Close history section under the briefs renders; the two
  // dictionaries share the key set, so a missing language fails above.
  const fixed = [
    'closeHistory',
    'closeNoHistory',
    'closeDay',
    'closeWeek',
    'closeLint',
    'closeStatusComplete',
    'closeStatusFailed',
    'closeStatusSkipped',
    'closeStatusRunning',
    'closeStatusPending',
  ];
  for (const key of fixed) {
    assert.ok((EN[key] ?? '').length > 0, `English copy for ${key} is not empty`);
    assert.ok((ZH[key] ?? '').length > 0, `Chinese copy for ${key} is not empty`);
    assert.doesNotMatch(EN[key] ?? '', /\{\w+\}/, `English copy for ${key} has no placeholder`);
    assert.doesNotMatch(ZH[key] ?? '', /\{\w+\}/, `Chinese copy for ${key} has no placeholder`);
  }
  // The section titles and the empty state stay distinct from the briefs copy,
  // so a user never sees the two read-only lists named the same.
  assert.equal(enT('closeHistory'), 'Close history');
  assert.equal(zhT('closeHistory'), '收盘记录');
  assert.equal(enT('closeNoHistory'), 'No closes recorded yet.');
  assert.equal(zhT('closeNoHistory'), '还没有收盘记录');
  assert.notEqual(EN['closeHistory'], EN['briefsSection']);
  assert.notEqual(ZH['closeHistory'], ZH['briefsSection']);
  // The three jobs keep distinct labels so a row names what closed.
  assert.equal(enT('closeDay'), 'Day close');
  assert.equal(enT('closeWeek'), 'Week close');
  assert.equal(enT('closeLint'), 'Lint');
  assert.equal(zhT('closeDay'), '日收盘');
  assert.equal(zhT('closeWeek'), '周收盘');
  assert.equal(zhT('closeLint'), '检查');
  // The five run states keep their own labels: a pending or running row must
  // never read as a finished one.
  const statuses = [
    'closeStatusPending',
    'closeStatusRunning',
    'closeStatusComplete',
    'closeStatusFailed',
    'closeStatusSkipped',
  ];
  for (const dictionary of [EN, ZH]) {
    assert.equal(
      new Set(statuses.map((key) => dictionary[key])).size,
      statuses.length,
      'close status labels stay distinct',
    );
  }
  assert.equal(enT('closeStatusComplete'), 'Complete');
  assert.equal(enT('closeStatusFailed'), 'Failed');
  assert.equal(enT('closeStatusSkipped'), 'Skipped');
  assert.equal(enT('closeStatusRunning'), 'Running');
  assert.equal(enT('closeStatusPending'), 'Pending');
  assert.equal(zhT('closeStatusComplete'), '已完成');
  assert.equal(zhT('closeStatusFailed'), '失败');
  assert.equal(zhT('closeStatusSkipped'), '已跳过');
  assert.equal(zhT('closeStatusRunning'), '进行中');
  assert.equal(zhT('closeStatusPending'), '等待中');
  // The retry count and the stored date are the row's data carries; both
  // dictionaries must interpolate them so neither leaks a raw `{…}`.
  for (const dictionary of [EN, ZH]) {
    assert.match(dictionary['closeAttempts'] ?? '', /\{count\}/);
    assert.match(dictionary['closeUpdated'] ?? '', /\{date\}/);
    // The full error rides the title/label around the truncated line.
    assert.match(dictionary['closeError'] ?? '', /\{message\}/);
  }
  assert.equal(enT('closeAttempts', { count: 2 }), '2 attempts');
  assert.equal(zhT('closeAttempts', { count: 2 }), '2 次尝试');
  assert.equal(enT('closeUpdated', { date: 'Nov 27' }), 'Updated Nov 27');
  assert.equal(zhT('closeUpdated', { date: '11月27日' }), '更新于 11月27日');
  assert.equal(enT('closeError', { message: 'model timed out' }), 'Error: model timed out');
  assert.equal(zhT('closeError', { message: 'model timed out' }), '错误：model timed out');
});

test('the review decision and session unlink copy exists in both dictionaries', () => {
  // Every label the interactive review queue and the task session row render;
  // the two dictionaries share the key set, so a missing language fails here.
  const fixed = [
    'accept',
    'keep',
    'discard',
    'dontSuggestAgain',
    'foreverConfirm',
    'confirm',
    'cancel',
    'working',
    'actionFailed',
    'unlink',
    'unlinkFailed',
    'sessionsLabel',
  ];
  for (const key of fixed) {
    assert.ok((EN[key] ?? '').length > 0, `English copy for ${key} is not empty`);
    assert.ok((ZH[key] ?? '').length > 0, `Chinese copy for ${key} is not empty`);
    assert.doesNotMatch(EN[key] ?? '', /\{\w+\}/, `English copy for ${key} has no placeholder`);
    assert.doesNotMatch(ZH[key] ?? '', /\{\w+\}/, `Chinese copy for ${key} has no placeholder`);
  }
  // The per-day unlink label names the date, so both dictionaries must carry
  // the same interpolation point and resolve it.
  assert.match(EN['unlinkDay'] ?? '', /\{date\}/);
  assert.match(ZH['unlinkDay'] ?? '', /\{date\}/);
  assert.equal(enT('unlinkDay', { date: 'Oct 19' }), 'Unlink Oct 19');
  assert.equal(zhT('unlinkDay', { date: '10月19日' }), '取消关联 10月19日');
  // The kind's forward decision keeps the store's two vocabularies apart: a
  // distillation is Kept, a task proposal is Accepted, and both label rows.
  assert.equal(enT('keep'), 'Keep');
  assert.equal(zhT('keep'), '保留');
  assert.equal(enT('accept'), 'Accept');
  assert.equal(zhT('accept'), '接受');
  assert.equal(enT('working'), 'Working…');
  assert.equal(zhT('working'), '正在处理…');
});

test('the analysis status copy exists in both dictionaries', () => {
  const keys = [
    'analysisOff',
    'analysisOffHint',
    'analysisWaitingConsent',
    'analysisWaitingConsentHint',
    'analysisNeedsProvider',
    'analysisNeedsModel',
    'analysisNeedsConfig',
    'analysisNeedsConfigHint',
    'analysisProviderNotLocal',
    'analysisProviderNotLocalHint',
    'analysisPaused',
    'analysisPausedHint',
    'analysisRunning',
    'analysisIdle',
    'analysisWorkerStopped',
    'analysisWorkerStoppedHint',
    'analysisFailed',
    'analysisBudget',
    'analysisLastJob',
    'analysisPrivacy',
    'analysisPrivacyCloud',
  ];
  for (const key of keys) {
    assert.ok((EN[key] ?? '').length > 0, `English copy for ${key} is not empty`);
    assert.ok((ZH[key] ?? '').length > 0, `Chinese copy for ${key} is not empty`);
  }
  // The budget, failure, and last-job labels interpolate host numbers; both
  // dictionaries must carry every placeholder so no language leaks a raw `{…}`.
  for (const dictionary of [EN, ZH]) {
    const budget = dictionary['analysisBudget'] ?? '';
    for (const placeholder of ['{calls}', '{maxCalls}', '{tokens}', '{maxTokens}']) {
      assert.ok(budget.includes(placeholder), `analysisBudget carries ${placeholder}`);
    }
    assert.match(dictionary['analysisFailed'] ?? '', /\{count\}/);
    assert.match(dictionary['analysisLastJob'] ?? '', /\{time\}/);
  }
  assert.equal(
    enT('analysisBudget', { calls: 3, maxCalls: 120, tokens: '12k', maxTokens: '200k' }),
    '3/120 calls · 12k/200k tokens',
  );
  assert.equal(zhT('analysisBudget', { calls: 3, maxCalls: 120, tokens: '12k', maxTokens: '200k' }), '调用 3/120 · token 12k/200k');
  assert.equal(enT('analysisFailed', { count: 2 }), '2 failed');
  assert.equal(zhT('analysisFailed', { count: 2 }), '2 个失败');
  assert.equal(enT('analysisLastJob', { time: '9:12 AM' }), 'Last job 9:12 AM');
  assert.equal(zhT('analysisLastJob', { time: '09:12' }), '上次任务 09:12');
});

test('the automation close line copy exists in both dictionaries', () => {
  // Every label the close line under the analysis line renders; the two
  // dictionaries share the key set, so a missing language fails here.
  const keys = [
    'closeOff',
    'closeLine',
    'closeLast',
    'closeFailed',
    'closeWeekly',
    'closeCatchUp',
    'closeRunning',
  ];
  for (const key of keys) {
    assert.ok((EN[key] ?? '').length > 0, `English copy for ${key} is not empty`);
    assert.ok((ZH[key] ?? '').length > 0, `Chinese copy for ${key} is not empty`);
  }
  // The placeholders are the line's only data carries; both languages must
  // interpolate the same ones so no language leaks a raw `{…}`.
  for (const dictionary of [EN, ZH]) {
    assert.match(dictionary['closeLine'] ?? '', /\{time\}/);
    assert.match(dictionary['closeLast'] ?? '', /\{day\}/);
    assert.match(dictionary['closeLast'] ?? '', /\{status\}/);
    assert.match(dictionary['closeWeekly'] ?? '', /\{day\}/);
    assert.match(dictionary['closeCatchUp'] ?? '', /\{days\}/);
  }
  for (const key of ['closeOff', 'closeFailed', 'closeRunning']) {
    assert.doesNotMatch(EN[key] ?? '', /\{\w+\}/, `English copy for ${key} has no placeholder`);
    assert.doesNotMatch(ZH[key] ?? '', /\{\w+\}/, `Chinese copy for ${key} has no placeholder`);
  }
  assert.equal(enT('closeLine', { time: '04:00' }), 'Day closes 04:00');
  assert.equal(zhT('closeLine', { time: '04:00' }), '日收盘 04:00');
  assert.equal(enT('closeWeekly', { day: 'Mon' }), 'Week close Mon');
  assert.equal(zhT('closeWeekly', { day: '周一' }), '周收盘 周一');
  assert.equal(enT('closeLast', { day: 'Nov 26', status: 'failed' }), 'last close Nov 26 failed');
  assert.equal(zhT('closeLast', { day: '11月26日', status: '失败' }), '上次收盘 11月26日 失败');
  assert.equal(enT('closeCatchUp', { days: 2 }), 'catch-up 2 days');
  assert.equal(zhT('closeCatchUp', { days: 2 }), '补收盘 2 天');
  assert.equal(enT('closeOff'), 'Scheduled close is off');
  assert.equal(zhT('closeOff'), '定时收盘未启用');
});

test('the analysis line names the spent daily token budget in both languages', () => {
  // The spent-budget state is a static amber line, not a control: both
  // dictionaries must carry it, with no placeholder to interpolate.
  for (const key of ['analysisTokenBudget', 'analysisTokenBudgetHint']) {
    assert.ok((EN[key] ?? '').length > 0, `English copy for ${key} is not empty`);
    assert.ok((ZH[key] ?? '').length > 0, `Chinese copy for ${key} is not empty`);
    assert.doesNotMatch(EN[key] ?? '', /\{\w+\}/, `English copy for ${key} has no placeholder`);
    assert.doesNotMatch(ZH[key] ?? '', /\{\w+\}/, `Chinese copy for ${key} has no placeholder`);
  }
  // The budget state is distinct from the normal idle tone it replaces.
  assert.notEqual(EN['analysisTokenBudget'], EN['analysisIdle']);
  assert.notEqual(ZH['analysisTokenBudget'], ZH['analysisIdle']);
  // The hint names the config key the user can raise to continue today.
  assert.match(EN['analysisTokenBudgetHint'] ?? '', /analysis\.dailyTokenBudget/);
  assert.match(ZH['analysisTokenBudgetHint'] ?? '', /analysis\.dailyTokenBudget/);
  assert.equal(enT('analysisTokenBudget'), 'Daily token budget reached');
  assert.equal(zhT('analysisTokenBudget'), '今日 token 预算已用尽');
});

test('the analysis line names the active model in both languages', () => {
  // The additive 0.10 model summary is the line's one new read: three copy
  // variants keyed by the consent destination. Every variant carries `{model}`
  // so neither language can drop the value or leak a raw `{…}`.
  for (const key of ['analysisModel', 'analysisModelCloud', 'analysisModelLocal']) {
    assert.ok((EN[key] ?? '').length > 0, `English copy for ${key} is not empty`);
    assert.ok((ZH[key] ?? '').length > 0, `Chinese copy for ${key} is not empty`);
    assert.match(EN[key] ?? '', /\{model\}/, `English copy for ${key} names the model`);
    assert.match(ZH[key] ?? '', /\{model\}/, `Chinese copy for ${key} names the model`);
  }
  // The consent word is what tells the two allowed destinations apart, and the
  // unset-consent fallback must read differently from both.
  assert.equal(
    enT('analysisModelCloud', { model: 'deepseek-official/deepseek-flash' }),
    'cloud · deepseek-official/deepseek-flash',
  );
  assert.equal(zhT('analysisModelCloud', { model: 'deepseek-official/deepseek-flash' }), '云端 · deepseek-official/deepseek-flash');
  assert.equal(enT('analysisModelLocal', { model: 'ollama/llama3' }), 'local · ollama/llama3');
  assert.equal(zhT('analysisModelLocal', { model: 'ollama/llama3' }), '本地 · ollama/llama3');
  assert.equal(
    enT('analysisModel', { model: 'deepseek-official/deepseek-flash' }),
    'Model deepseek-official/deepseek-flash',
  );
  assert.equal(zhT('analysisModel', { model: 'deepseek-official/deepseek-flash' }), '模型 deepseek-official/deepseek-flash');
  assert.notEqual(EN['analysisModelCloud'], EN['analysisModelLocal']);
  assert.notEqual(ZH['analysisModelCloud'], ZH['analysisModelLocal']);
});

test('the capture strip names the active source in both languages', () => {
  // The additive 0.11.0 source read: the line says which journal the panel is
  // reading. The template carries `{source}` and the two backend labels carry no
  // placeholder, so neither language can drop the value or leak a raw `{…}`.
  for (const key of ['captureSource', 'captureSourceDayflow', 'captureSourceOwned']) {
    assert.ok((EN[key] ?? '').length > 0, `English copy for ${key} is not empty`);
    assert.ok((ZH[key] ?? '').length > 0, `Chinese copy for ${key} is not empty`);
  }
  for (const dictionary of [EN, ZH]) {
    assert.match(dictionary['captureSource'] ?? '', /\{source\}/, 'captureSource carries the source label');
    for (const key of ['captureSourceDayflow', 'captureSourceOwned']) {
      assert.doesNotMatch(dictionary[key] ?? '', /\{\w+\}/, `${key} has no placeholder`);
    }
  }
  assert.equal(enT('captureSource', { source: 'Dayflow app' }), 'Source: Dayflow app');
  assert.equal(enT('captureSource', { source: 'native journal (owned)' }), 'Source: native journal (owned)');
  assert.equal(zhT('captureSource', { source: 'Dayflow app' }), '来源：Dayflow app');
  assert.equal(zhT('captureSource', { source: '原生日志（owned）' }), '来源：原生日志（owned）');
  // The two backends are distinct, or the line could not tell them apart.
  assert.notEqual(EN['captureSourceDayflow'], EN['captureSourceOwned']);
  assert.notEqual(ZH['captureSourceDayflow'], ZH['captureSourceOwned']);
});

test('the first-run guide copy exists in both languages and names the profile edits', () => {
  // The read-only guide under the capture strip: every line it renders must
  // exist in both dictionaries, and the two static sentences carry no value.
  const keys = [
    'firstRunTitle',
    'firstRunBody',
    'firstRunStepPermission',
    'firstRunStepCapture',
    'firstRunStepConsent',
    'firstRunStepSource',
    'firstRunFootnote',
    'firstRunDocsHint',
    'firstRunReadme',
    'firstRunConfiguration',
    'firstRunProviders',
    'firstRunStartCapture',
    'firstRunEnabling',
    'firstRunEnabled',
    'firstRunEnableFailed',
  ];
  for (const key of keys) {
    assert.ok((EN[key] ?? '').length > 0, `English copy for ${key} is not empty`);
    assert.ok((ZH[key] ?? '').length > 0, `Chinese copy for ${key} is not empty`);
  }
  for (const key of ['firstRunTitle', 'firstRunBody', 'firstRunFootnote', 'firstRunDocsHint']) {
    assert.doesNotMatch(EN[key] ?? '', /\{\w+\}/, `English copy for ${key} has no placeholder`);
    assert.doesNotMatch(ZH[key] ?? '', /\{\w+\}/, `Chinese copy for ${key} has no placeholder`);
  }
  // The guide's whole point is the exact profile fields, so both languages must
  // name the same switches and the same two consent values.
  const fields = ['capture.enabled', 'analysis.consent', 'provider', 'model'] as const;
  for (const dictionary of [EN, ZH]) {
    const steps = `${dictionary['firstRunStepPermission']} ${dictionary['firstRunStepCapture']} ${dictionary['firstRunStepConsent']} ${dictionary['firstRunStepSource']}`;
    for (const field of fields) {
      assert.ok(steps.includes(field), `the first-run steps name ${field}`);
    }
    assert.match(dictionary['firstRunStepConsent'] ?? '', /cloud/);
    assert.match(dictionary['firstRunStepConsent'] ?? '', /local/);
    // The automatic source switch is what makes the native journal the backend
    // once capture is on without a Dayflow database.
    assert.match(dictionary['firstRunStepSource'] ?? '', /owned/);
  }
  // The three setup-note links are named in both languages.
  assert.equal(enT('firstRunTitle'), 'Set up native capture');
  assert.equal(zhT('firstRunTitle'), '设置原生采集');
  assert.equal(enT('firstRunReadme'), 'README');
  assert.equal(enT('firstRunConfiguration'), 'CONFIGURATION');
  assert.equal(enT('firstRunProviders'), 'PROVIDERS');
  assert.equal(zhT('firstRunReadme'), 'README');
  assert.equal(zhT('firstRunConfiguration'), 'CONFIGURATION');
  assert.equal(zhT('firstRunProviders'), 'PROVIDERS');
});

test('the first-run capture action copy exists in both languages', () => {
  // The guide's one new action: the button label, its in-flight state, the
  // restart notice, and the short failure prefix the truncated host message
  // follows. None of the four carries a value placeholder.
  for (const key of ['firstRunStartCapture', 'firstRunEnabling', 'firstRunEnabled', 'firstRunEnableFailed']) {
    assert.ok((EN[key] ?? '').length > 0, `English copy for ${key} is not empty`);
    assert.ok((ZH[key] ?? '').length > 0, `Chinese copy for ${key} is not empty`);
    assert.doesNotMatch(EN[key] ?? '', /\{\w+\}/, `English copy for ${key} has no placeholder`);
    assert.doesNotMatch(ZH[key] ?? '', /\{\w+\}/, `Chinese copy for ${key} has no placeholder`);
  }
  assert.equal(enT('firstRunStartCapture'), 'Start native capture');
  assert.equal(zhT('firstRunStartCapture'), '开启原生采集');
  assert.equal(enT('firstRunEnabling'), 'Enabling…');
  assert.equal(zhT('firstRunEnabling'), '正在开启…');
  assert.equal(enT('firstRunEnabled'), 'Capture enabled — the plugin restarts; reload the panel.');
  assert.equal(zhT('firstRunEnabled'), '已开启采集——插件会重启，请重新加载面板。');
  // The failure prefix is the action line the host's message is appended to, so
  // it must exist in both languages and stay distinct from the idle/button copy.
  assert.equal(enT('firstRunEnableFailed'), 'Could not enable capture');
  assert.equal(zhT('firstRunEnableFailed'), '无法开启采集');
  assert.notEqual(EN['firstRunStartCapture'], EN['firstRunEnabling']);
  assert.notEqual(ZH['firstRunStartCapture'], ZH['firstRunEnabling']);
});

test('the first-run analysis action copy exists in both languages', () => {
  // The guide's second action: the privacy note that discloses what leaves this
  // Mac, the button, its in-flight state, the restart notice, and the short
  // failure prefix the truncated host message follows. None of the five carries
  // a value placeholder, because the card interpolates nothing.
  for (const key of [
    'firstRunAnalysisNote',
    'firstRunAnalysisStart',
    'firstRunAnalysisEnabling',
    'firstRunAnalysisEnabled',
    'firstRunAnalysisEnableFailed',
  ]) {
    assert.ok((EN[key] ?? '').length > 0, `English copy for ${key} is not empty`);
    assert.ok((ZH[key] ?? '').length > 0, `Chinese copy for ${key} is not empty`);
    assert.doesNotMatch(EN[key] ?? '', /\{\w+\}/, `English copy for ${key} has no placeholder`);
    assert.doesNotMatch(ZH[key] ?? '', /\{\w+\}/, `Chinese copy for ${key} has no placeholder`);
  }
  // The note is the disclosure that makes the button's consent meaningful: both
  // languages must name the text-only window metadata, say that no pixels leave
  // the Mac, and name the destination (the DSH default model) and the field the
  // write sets. A bare "enable analysis" asks for a blind consent.
  for (const dictionary of [EN, ZH]) {
    const note = dictionary['firstRunAnalysisNote'] ?? '';
    for (const field of ['app', 'hash', 'text-only', 'analysis.consent', 'cloud', 'provider', 'model']) {
      assert.ok(note.includes(field), `the analysis note names ${field}`);
    }
    assert.match(note, /title|标题/, 'the analysis note names the window title');
  }
  assert.match(EN['firstRunAnalysisNote'] ?? '', /no pixels/);
  assert.match(ZH['firstRunAnalysisNote'] ?? '', /像素/);
  assert.match(EN['firstRunAnalysisNote'] ?? '', /default model/);
  assert.match(ZH['firstRunAnalysisNote'] ?? '', /默认模型/);
  // The button, its pending state, the restart notice, and the failure prefix
  // read exactly as the route's one action, in both languages.
  assert.equal(enT('firstRunAnalysisStart'), 'Enable cloud analysis');
  assert.equal(zhT('firstRunAnalysisStart'), '启用云端分析');
  assert.equal(enT('firstRunAnalysisEnabling'), 'Enabling…');
  assert.equal(zhT('firstRunAnalysisEnabling'), '正在开启…');
  assert.equal(enT('firstRunAnalysisEnabled'), 'Analysis enabled — the plugin restarts; reload the panel.');
  assert.equal(zhT('firstRunAnalysisEnabled'), '已启用分析——插件会重启，请重新加载面板。');
  assert.equal(enT('firstRunAnalysisEnableFailed'), 'Could not enable analysis');
  assert.equal(zhT('firstRunAnalysisEnableFailed'), '无法启用分析');
  // Both setup buttons share one in-flight word ("Enabling…"), but each names
  // its own outcome; the button, pending state, result, and failure prefix must
  // read separately from the capture write's, so a retry or a success line
  // cannot be mistaken for the other action's.
  assert.equal(EN['firstRunAnalysisEnabling'], EN['firstRunEnabling']);
  assert.equal(ZH['firstRunAnalysisEnabling'], ZH['firstRunEnabling']);
  for (const [analysisKey, captureKey] of [
    ['firstRunAnalysisStart', 'firstRunStartCapture'],
    ['firstRunAnalysisEnabled', 'firstRunEnabled'],
    ['firstRunAnalysisEnableFailed', 'firstRunEnableFailed'],
  ] as const) {
    assert.notEqual(EN[analysisKey], EN[captureKey], `${analysisKey} differs from ${captureKey} in English`);
    assert.notEqual(ZH[analysisKey], ZH[captureKey], `${analysisKey} differs from ${captureKey} in Chinese`);
  }
});

test('the analysis-only setup copy exists in both languages', () => {
  // The card's second state: the capture action is done, so the title and body
  // name the one step that is left. Both languages must carry the copy, neither
  // interpolates a value, and each line reads differently from the full
  // first-run copy so the two states cannot be mistaken for each other.
  for (const key of ['firstRunAnalysisOnlyTitle', 'firstRunAnalysisOnlyBody']) {
    assert.ok((EN[key] ?? '').length > 0, `English copy for ${key} is not empty`);
    assert.ok((ZH[key] ?? '').length > 0, `Chinese copy for ${key} is not empty`);
    assert.doesNotMatch(EN[key] ?? '', /\{\w+\}/, `English copy for ${key} has no placeholder`);
    assert.doesNotMatch(ZH[key] ?? '', /\{\w+\}/, `Chinese copy for ${key} has no placeholder`);
  }
  assert.equal(enT('firstRunAnalysisOnlyTitle'), 'Finish enabling analysis');
  assert.equal(zhT('firstRunAnalysisOnlyTitle'), '完成分析启用');
  // The body is what tells the user capture is already on: it must name both
  // halves in each language, not just the one it still asks for.
  for (const dictionary of [EN, ZH]) {
    assert.match(dictionary['firstRunAnalysisOnlyBody'] ?? '', /capture|采集/i);
    assert.match(dictionary['firstRunAnalysisOnlyBody'] ?? '', /analysis|分析/i);
  }
  for (const [onlyKey, fullKey] of [
    ['firstRunAnalysisOnlyTitle', 'firstRunTitle'],
    ['firstRunAnalysisOnlyBody', 'firstRunBody'],
  ] as const) {
    assert.notEqual(EN[onlyKey], EN[fullKey], `${onlyKey} differs from ${fullKey} in English`);
    assert.notEqual(ZH[onlyKey], ZH[fullKey], `${onlyKey} differs from ${fullKey} in Chinese`);
  }
});

test('the existing-Dayflow migration card copy exists in both languages', () => {
  // The setup card's replacement state: the title that names the Dayflow app,
  // the body that discloses what the one-shot import does, the one button, its
  // in-flight state, the imported summary, the restart notice, and the short
  // failure prefix the truncated host message follows.
  const fixed = [
    'migrationTitle',
    'migrationBody',
    'migrationAction',
    'migrationImporting',
    'migrationRestart',
    'migrationFailed',
  ];
  for (const key of fixed) {
    assert.ok((EN[key] ?? '').length > 0, `English copy for ${key} is not empty`);
    assert.ok((ZH[key] ?? '').length > 0, `Chinese copy for ${key} is not empty`);
    assert.doesNotMatch(EN[key] ?? '', /\{\w+\}/, `English copy for ${key} has no placeholder`);
    assert.doesNotMatch(ZH[key] ?? '', /\{\w+\}/, `Chinese copy for ${key} has no placeholder`);
  }
  // Only the success line interpolates the host's imported row total, and both
  // languages must carry the same interpolation point.
  assert.match(EN['migrationImported'] ?? '', /\{rows\}/);
  assert.match(ZH['migrationImported'] ?? '', /\{rows\}/);
  assert.equal(enT('migrationImported', { rows: 1234 }), 'Imported 1234 rows into the owned journal.');
  assert.equal(zhT('migrationImported', { rows: 1234 }), '已向原生日志（owned）导入 1234 行记录。');
  // The replacement state must read differently from every other card title, or
  // an existing-Dayflow user could mistake the import for the first-run setup.
  for (const other of ['firstRunTitle', 'firstRunAnalysisOnlyTitle']) {
    assert.notEqual(EN['migrationTitle'], EN[other], `migrationTitle differs from ${other} in English`);
    assert.notEqual(ZH['migrationTitle'], ZH[other], `migrationTitle differs from ${other} in Chinese`);
  }
  assert.equal(enT('migrationTitle'), 'Replace the Dayflow app');
  assert.equal(zhT('migrationTitle'), '迁移并取代 Dayflow app');
  assert.equal(enT('migrationAction'), 'Import Dayflow history and switch');
  assert.equal(zhT('migrationAction'), '导入 Dayflow 历史并切换');
  assert.equal(enT('migrationImporting'), 'Importing…');
  assert.equal(zhT('migrationImporting'), '正在导入…');
  // The body discloses the whole cutover: the source database it reads, the
  // owned journal it copies into, the capture switch that comes with it, and the
  // one-time cost, so the button is not a blind import.
  for (const dictionary of [EN, ZH]) {
    const body = dictionary['migrationBody'] ?? '';
    assert.match(body, /Dayflow/, 'the migration body names the Dayflow app');
    assert.match(body, /owned|原生日志/, 'the migration body names the owned journal');
    assert.match(body, /capture|采集/, 'the migration body names the capture switch');
    assert.match(body, /8/, 'the migration body names the fast import duration');
    assert.match(body, /15/, 'the migration body names the slow import duration');
    assert.match(body, /source|来源/, 'the migration body names the source switch');
  }
  // The restart notice is the only reload instruction: both languages say the
  // plugin restarts on the owned journal and ask for a panel reload.
  assert.match(EN['migrationRestart'] ?? '', /restarts?/);
  assert.match(EN['migrationRestart'] ?? '', /reload/i);
  assert.match(ZH['migrationRestart'] ?? '', /重启/);
  assert.match(ZH['migrationRestart'] ?? '', /重新加载/);
  // The failure prefix stays distinct from the action and from the first-run
  // capture prefix, so a retry cannot be mistaken for another button.
  assert.notEqual(EN['migrationFailed'], EN['migrationAction']);
  assert.notEqual(ZH['migrationFailed'], ZH['migrationAction']);
  assert.notEqual(EN['migrationFailed'], EN['firstRunEnableFailed']);
  assert.notEqual(ZH['migrationFailed'], ZH['firstRunEnableFailed']);
});

test('the permission-blocked setup card copy exists in both languages', () => {
  // The card's amber state when macOS reports Screen Recording as denied: a
  // warning title, the guidance naming the System Settings path, the disabled
  // capture action's label, the deep-link label that opens that pane, and the
  // migration note that keeps the import reachable. None of them interpolates a
  // value, because the card passes none.
  const keys = [
    'firstRunPermissionTitle',
    'firstRunPermissionBody',
    'firstRunPermissionButton',
    'firstRunOpenSettings',
    'migrationPermissionNote',
  ];
  for (const key of keys) {
    assert.ok((EN[key] ?? '').length > 0, `English copy for ${key} is not empty`);
    assert.ok((ZH[key] ?? '').length > 0, `Chinese copy for ${key} is not empty`);
    assert.doesNotMatch(EN[key] ?? '', /\{\w+\}/, `English copy for ${key} has no placeholder`);
    assert.doesNotMatch(ZH[key] ?? '', /\{\w+\}/, `Chinese copy for ${key} has no placeholder`);
  }
  // The disabled action says what is off, not what to press: its wording is the
  // mandated blocked label in both languages, distinct from the enabled action.
  assert.equal(enT('firstRunPermissionButton'), 'Screen Recording permission is off');
  assert.equal(zhT('firstRunPermissionButton'), '屏幕录制权限未开启');
  assert.notEqual(EN['firstRunPermissionButton'], EN['firstRunStartCapture']);
  assert.notEqual(ZH['firstRunPermissionButton'], ZH['firstRunStartCapture']);
  assert.notEqual(EN['firstRunPermissionTitle'], EN['firstRunPermissionButton']);
  assert.notEqual(ZH['firstRunPermissionTitle'], ZH['firstRunPermissionButton']);
  // The guidance must carry the whole unlock path plus the host app name: a
  // "grant permission" line without either would send the user hunting.
  for (const [dictionary, path] of [
    [EN, ['System Settings', 'Privacy & Security', 'Screen Recording']],
    [ZH, ['系统设置', '隐私与安全性', '屏幕录制']],
  ] as const) {
    const body = dictionary['firstRunPermissionBody'] ?? '';
    assert.ok(body.includes('DeepSeek Harness'), 'the guidance names the host app');
    for (const part of path) {
      assert.ok(body.includes(part), `the guidance names ${part}`);
    }
  }
  assert.match(EN['firstRunPermissionBody'] ?? '', /reload/i);
  assert.match(ZH['firstRunPermissionBody'] ?? '', /重新加载/);
  // Only the migration card renders the import note, and it must say both that
  // the import still works and that capture waits for the permission.
  assert.match(EN['migrationPermissionNote'] ?? '', /capture/i);
  assert.match(ZH['migrationPermissionNote'] ?? '', /采集/);
  assert.match(EN['migrationPermissionNote'] ?? '', /permission/i);
  assert.match(ZH['migrationPermissionNote'] ?? '', /授权/);
  // The new lines are new copy: none repeats a pre-existing line, so the amber
  // state cannot read as the strip's permission warning or as the enabled
  // action. (A key that collided with an existing one would also fail the
  // dictionary key-set test above.)
  const newKeys = new Set(keys);
  const existingEn = new Set(Object.entries(EN).filter(([key]) => !newKeys.has(key)).map(([, value]) => value));
  const existingZh = new Set(Object.entries(ZH).filter(([key]) => !newKeys.has(key)).map(([, value]) => value));
  for (const key of keys) {
    assert.ok(!existingEn.has(EN[key] ?? ''), `English copy for ${key} does not duplicate existing copy`);
    assert.ok(!existingZh.has(ZH[key] ?? ''), `Chinese copy for ${key} does not duplicate existing copy`);
  }
});

test('the permission warning links straight to the Screen Recording pane', () => {
  // The warning's one actionable line is a plain anchor, not another host write:
  // it opens the Screen Recording pane of System Settings through the legacy
  // x-apple scheme, so the user does not have to walk the path the body names.
  // The href is a constant rather than localized copy, so this suite asserts the
  // exact value the view renders.
  assert.equal(
    SYSTEM_SETTINGS_SCREEN_RECORDING_URL,
    'x-apple.systempreferences:com.apple.preference.security?Privacy_ScreenCapture',
  );
  assert.match(SYSTEM_SETTINGS_SCREEN_RECORDING_URL, /^x-apple\.systempreferences:/);
  assert.ok(
    SYSTEM_SETTINGS_SCREEN_RECORDING_URL.includes('Privacy_ScreenCapture'),
    'the deep link lands on the Screen Recording pane the warning names',
  );
  // It is an app scheme, not an http(s) URL, so it cannot be mistaken for the
  // setup notes' web links and needs no fallback control.
  assert.doesNotMatch(SYSTEM_SETTINGS_SCREEN_RECORDING_URL, /^https?:/);
  // The label is localized and names the action in both languages; the href is
  // not translated and no copy doubles as it.
  assert.equal(enT('firstRunOpenSettings'), 'Open System Settings');
  assert.equal(zhT('firstRunOpenSettings'), '打开系统设置');
  for (const dictionary of [EN, ZH]) {
    const label = dictionary['firstRunOpenSettings'] ?? '';
    assert.ok(label.length > 0, 'the deep-link label is not empty');
    assert.doesNotMatch(label, /\{\w+\}/, 'the deep-link label has no placeholder');
    assert.notEqual(label, SYSTEM_SETTINGS_SCREEN_RECORDING_URL, 'the label is copy, not the href');
    assert.ok(
      !Object.values(dictionary).includes(SYSTEM_SETTINGS_SCREEN_RECORDING_URL),
      'no localized copy doubles as the href',
    );
  }
  // The link label must read differently from the disabled capture action it
  // sits above, so the amber box offers one click and one explanation.
  assert.notEqual(EN['firstRunOpenSettings'], EN['firstRunPermissionButton']);
  assert.notEqual(ZH['firstRunOpenSettings'], ZH['firstRunPermissionButton']);
  assert.notEqual(EN['firstRunOpenSettings'], EN['firstRunPermissionTitle']);
  assert.notEqual(ZH['firstRunOpenSettings'], ZH['firstRunPermissionTitle']);
});

test('the settings view copy exists in both dictionaries', () => {
  // The fourth view's labels: the switch tab, the page heading, the read-only
  // notice, every section and control, the save flow, and the model-row editor.
  // None of them interpolates a value, because the view passes none.
  const plainKeys = [
    'settingsTabTitle',
    'settingsTitle',
    'settingsSubtitle',
    'settingsReadOnly',
    'settingsReadOnlyHint',
    'settingsLoadFailed',
    'settingsSave',
    'settingsSaving',
    'settingsSaved',
    'settingsSaveFailed',
    'settingsUnavailable',
    'settingsReset',
    'settingsNoChanges',
    'settingsSourceTitle',
    'settingsSource',
    'settingsSourceDayflow',
    'settingsSourceOwned',
    'settingsSourceHint',
    'settingsCaptureTitle',
    'settingsCaptureEnabled',
    'settingsIntervalSeconds',
    'settingsIdleSeconds',
    'settingsMaxFramesPerDay',
    'settingsKeepFramesDays',
    'settingsPauseApps',
    'settingsPauseAppsHint',
    'settingsDisplays',
    'settingsDisplaysMain',
    'settingsDisplaysAll',
    'settingsVideoTitle',
    'settingsVideoHint',
    'settingsVideoEnabled',
    'settingsVideoEnabledHint',
    'settingsVideoSegmentSeconds',
    'settingsVideoFps',
    'settingsVideoKeepDays',
    'settingsVideoKeepDaysHint',
    'settingsAnalysisTitle',
    'settingsAnalysisEnabled',
    'settingsConsent',
    'settingsConsentNone',
    'settingsConsentCloud',
    'settingsConsentLocal',
    'settingsProvider',
    'settingsModel',
    'settingsProviderDerived',
    'settingsModels',
    'settingsModelsHint',
    'settingsModelId',
    'settingsModelProvider',
    'settingsModelModel',
    'settingsModelLabel',
    'settingsAddModel',
    'settingsRemoveModel',
    'settingsNoModels',
    'settingsWindowMinutes',
    'settingsFramesPerWindow',
    'settingsMaxCallsPerDay',
    'settingsDailyTokenBudget',
    'settingsLocalProviders',
    'settingsLocalProvidersHint',
    'settingsAutomationTitle',
    'settingsAutomationEnabled',
    'settingsDailyAt',
    'settingsWeeklyOn',
    'settingsCatchUpOnStart',
    'settingsCatchUpDays',
    'settingsPanelTitle',
    'settingsPanelEnabled',
    'settingsPanelEnabledHint',
    'settingsEditsEnabled',
    'settingsEditsHint',
    'settingsSkillsEnabled',
    'settingsSkillsHint',
    'settingsIconsEnabled',
    'settingsIconsHint',
    'settingsMemoryContextEnabled',
    'settingsMemoryContextHint',
    'settingsPanelHint',
  ];
  for (const key of plainKeys) {
    assert.ok((EN[key] ?? '').length > 0, `English copy for ${key} is not empty`);
    assert.ok((ZH[key] ?? '').length > 0, `Chinese copy for ${key} is not empty`);
    assert.doesNotMatch(EN[key] ?? '', /\{\w+\}/, `English copy for ${key} has no placeholder`);
    assert.doesNotMatch(ZH[key] ?? '', /\{\w+\}/, `Chinese copy for ${key} has no placeholder`);
  }

  // The tab label is the view's name and stays distinct from the insights tab
  // it sits beside, so the switch reads as four different views.
  assert.equal(enT('settingsTabTitle'), 'Settings');
  assert.equal(zhT('settingsTabTitle'), '设置');
  assert.notEqual(EN['settingsTabTitle'], EN['insightsTabTitle']);
  assert.notEqual(ZH['settingsTabTitle'], ZH['insightsTabTitle']);

  // The success line is the only restart instruction and names both the restart
  // and the panel coming back before the new values can be read.
  assert.equal(EN['settingsSaved'], 'Saved — the plugin restarts; reload the panel.');
  assert.match(ZH['settingsSaved'] ?? '', /重启/);
  assert.match(ZH['settingsSaved'] ?? '', /面板/);

  // Each weekday label exists under its own key and names that day; the view
  // builds the key from the stored weekday value.
  const weekdays = [
    'Monday',
    'Tuesday',
    'Wednesday',
    'Thursday',
    'Friday',
    'Saturday',
    'Sunday',
  ] as const;
  for (const day of weekdays) {
    const key = `settingsWeekday${day}`;
    assert.equal(EN[key], day);
    assert.ok((ZH[key] ?? '').length > 0, `Chinese copy for ${key} is not empty`);
    assert.doesNotMatch(ZH[key] ?? '', /\{\w+\}/, `Chinese copy for ${key} has no placeholder`);
  }

  // The error copy fills the same placeholders the helper hands the translator.
  const errorKeys: readonly [key: string, placeholders: readonly string[]][] = [
    ['settingsInvalidNumber', ['{field}', '{min}', '{max}']],
    ['settingsInvalidTime', ['{field}']],
    ['settingsModelRequired', ['{index}']],
    ['settingsModelDuplicate', ['{index}', '{id}']],
  ];
  for (const [key, placeholders] of errorKeys) {
    for (const dictionary of [EN, ZH]) {
      for (const placeholder of placeholders) {
        assert.ok(
          (dictionary[key] ?? '').includes(placeholder),
          `${key} carries ${placeholder}`,
        );
      }
    }
  }
  assert.equal(
    enT('settingsInvalidNumber', { field: 'Interval (seconds)', min: 5, max: 600 }),
    'Interval (seconds) must be a whole number from 5 to 600.',
  );
  assert.equal(enT('settingsModelDuplicate', { index: 1, id: 'fast' }), 'Model row 1: id "fast" is already used.');
  assert.equal(zhT('settingsModelDuplicate', { index: 1, id: 'fast' }), '模型第 1 行：id“fast”重复。');
});

test('the Storage block copy is bilingual and matches the plan wording', () => {
  // The storage block is the view's one destructive surface, so its copy is
  // pinned to the page's plan: the English label, the Chinese translation the
  // plan names, and the irreversible tail both confirmations end with.
  const exact: readonly [key: string, english: string, chinese: string][] = [
    ['storageTitle', 'Storage', '存储'],
    ['storageFrames', 'Frames on disk', '磁盘上的帧'],
    ['storageVideosTitle', 'Recordings', '录像'],
    ['storageVideosOnDisk', 'Recordings on disk', '磁盘上的录像'],
    ['storageVideosDirectory', 'Recordings directory', '录像目录'],
    ['storageRetention', 'Retention', '保留期'],
    ['storageVideoRetention', 'Recording retention', '录像保留期'],
    ['storageLastCleanup', 'Last cleanup', '上次清理'],
    ['storageCleanUp', 'Clean up', '清理'],
    ['storageCleanUpFrames', 'Frames', '帧'],
    ['storageCleanUpVideos', 'Recordings', '录像'],
    ['storageCleanUpBoth', 'Frames and recordings', '帧与录像'],
    ['storageDeleteRetention', 'Delete frames older than retention', '删除早于保留期的帧'],
    ['storageDeleteAll', 'Delete all frames', '删除全部帧'],
    ['storageDeleteRecordingsRetention', 'Delete recordings older than retention', '删除早于保留期的录像'],
    ['storageDeleteRecordingsAll', 'Delete all recordings', '删除全部录像'],
    ['storageDeleteBothRetention', 'Delete old frames and recordings', '删除过旧的帧与录像'],
    ['storageDeleteBothAll', 'Delete all frames and recordings', '删除全部帧与录像'],
    ['storageCannotUndo', 'This cannot be undone.', '此操作无法撤销。'],
    ['storageSettingsHint', 'Set frames and video retention in Settings.', '在设置中修改帧与录像的保留期。'],
    ['storageVideosMissing', 'The recordings directory does not exist yet.', '录像目录还不存在。'],
    ['storageVideosEmpty', 'No recordings on disk yet.', '磁盘上还没有录像。'],
    ['storageVideoRetentionOff', 'Off (0 days)', '已关闭（0 天）'],
  ];
  for (const [key, english, chinese] of exact) {
    assert.equal(en(key), english, `EN ${key}`);
    assert.equal(zh(key), chinese, `ZH ${key}`);
  }

  // The confirmation questions are templates, not sentences baked into the
  // view, and the dictionaries fill the same placeholders the helpers hand in.
  const templates: readonly [key: string, placeholders: readonly string[]][] = [
    ['storageConfirmAll', ['{frames}', '{size}']],
    ['storageConfirmAllOne', ['{frames}', '{size}']],
    ['storageConfirmRetention', ['{days}']],
    ['storageConfirmRetentionOne', ['{days}']],
    ['storageConfirmRecordingsRetention', ['{window}']],
    ['storageConfirmRecordingsAll', ['{recordings}', '{size}']],
    ['storageConfirmBothRetention', ['{window}']],
    ['storageConfirmBothRetentionSplit', ['{framesWindow}', '{recordingsWindow}']],
    ['storageConfirmBothAll', ['{frames}', '{framesSize}', '{recordings}', '{recordingsSize}']],
    ['storagePruneResult', ['{frames}', '{size}']],
    ['storagePruneResultOne', ['{frames}', '{size}']],
    ['storagePruneResultRecordings', ['{recordings}', '{size}']],
    ['storagePruneResultBoth', ['{frames}', '{framesSize}', '{recordings}', '{recordingsSize}']],
    ['storagePruneNotice', []],
    ['storageRecordingsValue', ['{recordings}']],
    ['storageRecordingsValueOne', ['{recordings}']],
    ['storageDayValue', ['{days}']],
    ['storageDayValueOne', ['{days}']],
  ];
  for (const [key, placeholders] of templates) {
    for (const dictionary of [EN, ZH]) {
      for (const placeholder of placeholders) {
        assert.ok((dictionary[key] ?? '').includes(placeholder), `${key} carries ${placeholder}`);
      }
    }
  }
  assert.equal(
    enT('storageConfirmAll', { frames: 412, size: '86.1 MB' }),
    'Delete 412 frames (86.1 MB)?',
  );
  assert.equal(enT('storagePruneResult', { frames: 412, size: '86.1 MB' }), 'Removed 412 frames (86.1 MB).');
  // The recordings lines are their own copy: no shared sentence would let a
  // frame count read as a recording count, and each names its own target.
  assert.equal(
    enT('storageConfirmRecordingsAll', { recordings: '86 recordings', size: '1.2 GB' }),
    'Delete 86 recordings (1.2 GB)?',
  );
  assert.equal(enT('storageConfirmRecordingsRetention', { window: '7 days' }), 'Delete recordings older than 7 days?');
  assert.equal(
    enT('storageConfirmBothAll', {
      frames: '412 frames',
      framesSize: '86.1 MB',
      recordings: '86 recordings',
      recordingsSize: '1.2 GB',
    }),
    'Delete 412 frames (86.1 MB) and 86 recordings (1.2 GB)?',
  );
  assert.equal(
    enT('storageConfirmBothRetentionSplit', { framesWindow: '1 day', recordingsWindow: '7 days' }),
    'Delete frames older than 1 day and recordings older than 7 days?',
  );
  assert.equal(
    enT('storagePruneResultRecordings', { recordings: '86 recordings', size: '1.2 GB' }),
    'Removed 86 recordings (1.2 GB).',
  );
  // The two removal targets name different file classes, so the destructive
  // button never reads as the frames one twice.
  assert.notEqual(EN['storageDeleteAll'], EN['storageDeleteRecordingsAll']);
  assert.notEqual(EN['storageDeleteAll'], EN['storageDeleteBothAll']);
  assert.notEqual(EN['storageDeleteRecordingsAll'], EN['storageDeleteBothAll']);
  assert.notEqual(ZH['storageDeleteAll'], ZH['storageDeleteRecordingsAll']);
  assert.notEqual(ZH['storageDeleteAll'], ZH['storageDeleteBothAll']);
  assert.notEqual(ZH['storageDeleteRecordingsAll'], ZH['storageDeleteBothAll']);
});
