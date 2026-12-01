/**
 * Panel-side formatting, kept pure so it is testable without a browser.
 * @module dsh-plugin-dayflow/client/format
 */

import { shiftDayKey } from '../panel-contract.js';
import type {
  PanelActivityDeleteRequest,
  PanelActivityUpdateRequest,
  PanelCard,
  PanelCardMedia,
  PanelCardMediaSegment,
  PanelCategory,
  PanelGoal,
  PanelGoalSetRequest,
  PanelRating,
  PanelStoragePrune,
  PanelStoragePruneMode,
  PanelStoragePruneTarget,
} from '../panel-contract.js';

/** Translation function bound to the panel namespace. */
export type Translate = (key: string, params?: Record<string, string | number>) => string;

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

/** `45m`, `2h`, or `2h 05m`, matching the host's rendering. */
export function formatDuration(minutes: number): string {
  const safe = Math.max(0, Math.round(minutes));
  const hours = Math.floor(safe / 60);
  const rest = safe % 60;
  if (hours === 0) return `${rest}m`;
  if (rest === 0) return `${hours}h`;
  return `${hours}h ${pad(rest)}m`;
}

/** A tighter duration for a small ring centre: `6h42`, `2h`, `45m`. */
export function compactDuration(minutes: number): string {
  const safe = Math.max(0, Math.round(minutes));
  const hours = Math.floor(safe / 60);
  const rest = safe % 60;
  if (hours === 0) return `${rest}m`;
  if (rest === 0) return `${hours}h`;
  return `${hours}h${pad(rest)}`;
}

/**
 * Local wall-clock time: `9:12 AM` in English, `09:12` in Chinese.
 * @param iso - an ISO timestamp.
 * @param language - the panel language; Chinese uses a 24-hour clock.
 * @returns the formatted time, or an empty string for an invalid timestamp.
 */
export function formatClock(iso: string, language = 'en-US'): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const hours = date.getHours();
  if (language.startsWith('zh')) return `${pad(hours)}:${pad(date.getMinutes())}`;
  const suffix = hours < 12 ? 'AM' : 'PM';
  const twelve = hours % 12 === 0 ? 12 : hours % 12;
  return `${twelve}:${pad(date.getMinutes())} ${suffix}`;
}

/**
 * The goal card's target line: `Focus target: 4h 30m · Distraction limit: 2h`.
 *
 * Only the targets the goal actually carries are joined, so a goal with one
 * target reads as one clause and a goal with none reads as an empty string.
 * The goal's focus and distraction categories are deliberately not flattened
 * into this string: the view renders each as a chip beside its own color, and
 * a plain string cannot carry that color.
 * @param goal - the day's goal, as the host serialises it.
 * @param t - the bound translator.
 * @returns the target line, or an empty string when the goal has no target.
 */
export function goalSummary(goal: PanelGoal, t: Translate): string {
  const parts: string[] = [];
  if (goal.focus_minutes !== undefined) {
    parts.push(t('goalFocusTarget', { value: formatDuration(goal.focus_minutes) }));
  }
  if (goal.distraction_limit_minutes !== undefined) {
    parts.push(t('goalDistractionLimit', { value: formatDuration(goal.distraction_limit_minutes) }));
  }
  if (goal.is_skipped === true) parts.push(t('goalSkipped'));
  return parts.join(' · ');
}

/**
 * The goal's own description with the target copy folded out: its targets when
 * it has any, otherwise the categories it names, otherwise an empty string.
 *
 * The month and week views have no room for a full goal section, so they read
 * this one-line form instead; the day view keeps rendering the card itself.
 * @param goal - the day's goal, as the host serialises it.
 * @param t - the bound translator.
 * @returns the description, or an empty string when the goal names nothing.
 */
export function goalDetail(goal: PanelGoal, t: Translate): string {
  const summary = goalSummary(goal, t);
  if (summary !== '') return summary;
  return [...goal.focus_categories, ...goal.distraction_categories]
    .map((category) => category.name)
    .filter((name) => name !== '')
    .join(' · ');
}

/**
 * A compact stand-in for a goal on a small chip: the focus target, else the
 * distraction limit, else `Skipped`, else nothing for a goal that reads as
 * categories alone.
 * @param goal - the day's goal, as the host serialises it.
 * @param t - the bound translator.
 * @returns the compact text, or an empty string.
 */
export function compactGoalText(goal: PanelGoal, t: Translate): string {
  if (goal.is_skipped === true) return t('goalSkipped');
  if (goal.focus_minutes !== undefined) return compactDuration(goal.focus_minutes);
  if (goal.distraction_limit_minutes !== undefined) {
    return t('goalLimitCompact', { value: compactDuration(goal.distraction_limit_minutes) });
  }
  return '';
}

/**
 * The one-line description a compact goal marker carries as its title and
 * accessible label: the goal's detail behind a `Goal` prefix, or the bare
 * prefix when the goal names nothing at all.
 * @param goal - the day's goal, as the host serialises it.
 * @param t - the bound translator.
 * @returns a string with no raw `{…}` placeholder left in it.
 */
export function goalMarkerText(goal: PanelGoal, t: Translate): string {
  const detail = goalDetail(goal, t);
  return detail === '' ? t('goalMarker') : t('goalMarkerTitle', { summary: detail });
}

/* ── The day goal's inline editor ────────────────────────────────────── */

/**
 * The largest whole minute count the goal write accepts.
 *
 * The host enforces the same bound; the form checks it first so a typo never
 * costs a round trip.
 */
export const GOAL_MINUTES_MAX = 1440;

/**
 * What the goal form holds while the user types.
 *
 * Minutes stay raw strings, so a half-typed number or a cleared field never
 * collapses to `0`; the two category lists are the goal's own selection by
 * name, in the order it was picked.
 */
export interface GoalFormValues {
  readonly focus_minutes: string;
  readonly distraction_limit_minutes: string;
  readonly focus_categories: readonly string[];
  readonly distraction_categories: readonly string[];
}

/** The two category roles a day's goal carries. */
export type GoalCategoryRole = 'focus' | 'distraction';

/** One category the goal form can check, with the color the day gave it. */
export interface GoalCategoryChoice {
  readonly name: string;
  readonly color_hex?: string;
}

/** Why the goal form refused to build a write; each value is a locale key. */
export type GoalFormError = 'goalFocusRequired' | 'goalMinutesRange';

/** The minute field a validation failure belongs to, so the input can mark it. */
export type GoalFormField = 'focus_minutes' | 'distraction_limit_minutes';

/** The outcome of {@link buildDayGoalInput}: a request, or the copy to show. */
export type GoalFormResult =
  | { readonly ok: true; readonly input: PanelGoalSetRequest }
  | { readonly ok: false; readonly error: GoalFormError; readonly field: GoalFormField };

/**
 * Seed the goal form from the day's current goal.
 *
 * A missing goal (`null` for "the user set none", `undefined` for a payload
 * older than the field) leaves every field empty, which is exactly the state
 * `Set goal` opens on.
 * @param goal - the day's goal, as the host serialises it.
 * @returns the form's initial values.
 */
export function goalFormValues(goal: PanelGoal | null | undefined): GoalFormValues {
  const names = (categories: readonly { name: string }[] | undefined): string[] =>
    (categories ?? []).map((category) => category.name).filter((name) => name !== '');
  return {
    focus_minutes: goal?.focus_minutes === undefined ? '' : String(goal.focus_minutes),
    distraction_limit_minutes:
      goal?.distraction_limit_minutes === undefined ? '' : String(goal.distraction_limit_minutes),
    focus_categories: names(goal?.focus_categories),
    distraction_categories: names(goal?.distraction_categories),
  };
}

/**
 * The checkboxes the goal form offers: the day's own categories in their day
 * order, then any category a saved goal names that the day no longer lists.
 *
 * Keeping the goal-only names matters: a category the user set before it left
 * the day would otherwise silently disappear the next time the goal is saved.
 * @param categories - the day's category shares.
 * @param goal - the goal being edited, when there is one.
 * @returns each offered category once, in display order.
 */
export function goalCategoryChoices(
  categories: readonly PanelCategory[],
  goal?: PanelGoal | null,
): GoalCategoryChoice[] {
  const choices = new Map<string, GoalCategoryChoice>();
  for (const category of categories) {
    if (category.name === '') continue;
    choices.set(category.name, { name: category.name, color_hex: category.color_hex });
  }
  for (const category of [...(goal?.focus_categories ?? []), ...(goal?.distraction_categories ?? [])]) {
    if (category.name === '' || choices.has(category.name)) continue;
    choices.set(category.name, { name: category.name, color_hex: category.color_hex });
  }
  return [...choices.values()];
}

/**
 * Toggle one category in one role's selection.
 *
 * The two roles stay independent, so the same name can count as focus and as
 * distraction at once, exactly as the host stores the two lists. The input
 * values are not mutated, so React state updates stay predictable.
 * @param values - the form's current values.
 * @param role - which list the category belongs to.
 * @param name - the category to add or remove.
 * @returns a new set of values.
 */
export function toggleGoalCategory(
  values: GoalFormValues,
  role: GoalCategoryRole,
  name: string,
): GoalFormValues {
  const current = role === 'focus' ? values.focus_categories : values.distraction_categories;
  const next = current.includes(name)
    ? current.filter((category) => category !== name)
    : [...current, name];
  if (role === 'focus') return { ...values, focus_categories: next };
  return { ...values, distraction_categories: next };
}

/** Trim, drop blanks, and de-duplicate one category list, keeping pick order. */
function cleanCategoryNames(names: readonly string[]): string[] {
  const clean: string[] = [];
  for (const name of names) {
    const trimmed = name.trim();
    if (trimmed === '' || clean.includes(trimmed)) continue;
    clean.push(trimmed);
  }
  return clean;
}

/** One minute field as a whole number, or `undefined` when it is not one in range. */
function wholeMinutes(raw: string): number | undefined {
  if (!/^\d+$/.test(raw)) return undefined;
  const value = Number(raw);
  if (!Number.isSafeInteger(value) || value > GOAL_MINUTES_MAX) return undefined;
  return value;
}

/**
 * Turn the form's raw values into the goal write's body, or name the field
 * that is wrong.
 *
 * Focus minutes is required; the distraction limit is optional, and both are
 * whole minutes from 0 to {@link GOAL_MINUTES_MAX}. Both category lists always
 * travel, even when empty, so clearing every checkbox clears the saved goal's
 * categories instead of leaving the old ones behind.
 * @param values - the form's current values.
 * @param date - the day the goal belongs to; omitted for the host's today.
 * @returns the write body, or the error and the field it belongs to.
 */
export function buildDayGoalInput(values: GoalFormValues, date?: string): GoalFormResult {
  const focusRaw = values.focus_minutes.trim();
  if (focusRaw === '') return { ok: false, error: 'goalFocusRequired', field: 'focus_minutes' };
  const focus = wholeMinutes(focusRaw);
  if (focus === undefined) return { ok: false, error: 'goalMinutesRange', field: 'focus_minutes' };
  const distractionRaw = values.distraction_limit_minutes.trim();
  const distraction = distractionRaw === '' ? undefined : wholeMinutes(distractionRaw);
  if (distractionRaw !== '' && distraction === undefined) {
    return { ok: false, error: 'goalMinutesRange', field: 'distraction_limit_minutes' };
  }
  const input: PanelGoalSetRequest = {
    focus_minutes: focus,
    focus_categories: cleanCategoryNames(values.focus_categories),
    distraction_categories: cleanCategoryNames(values.distraction_categories),
  };
  if (date !== undefined && date !== '') input.date = date;
  if (distraction !== undefined) input.distraction_limit_minutes = distraction;
  return { ok: true, input };
}

/** How much of a host failure the goal card shows before it cuts it short. */
export const GOAL_ERROR_MAX_LENGTH = 160;

/** Trim the edges and cut a long message with an ellipsis. */
function truncateLine(message: string, limit: number): string {
  const trimmed = message.trim();
  const max = Math.max(0, Math.floor(limit));
  if (trimmed.length <= max) return trimmed;
  return `${trimmed.slice(0, max)}…`;
}

/**
 * Fit a host failure into the goal card's one error line: trim the edges and
 * cut a long message with an ellipsis, so a verbose failure cannot grow the
 * panel or push the Save button out of view.
 * @param message - the host's error message.
 * @param limit - the maximum characters to keep.
 * @returns the message, shortened when it is longer than `limit`.
 */
export function truncateGoalError(message: string, limit = GOAL_ERROR_MAX_LENGTH): string {
  return truncateLine(message, limit);
}

/* ── The card review: the inline edit form and the delete confirmation ── */

/**
 * The longest card title the activities route accepts, in characters.
 *
 * The host enforces the same bound; the inline form checks it first so a pasted
 * title never costs a round trip.
 */
export const ACTIVITY_TITLE_MAX = 200;

/** The longest category name the activities route accepts, in characters. */
export const ACTIVITY_CATEGORY_MAX = 80;

/** How much of a host failure a card's inline form shows before it cuts it short. */
export const ACTIVITY_ERROR_MAX_LENGTH = 160;

/** What one card's inline edit form holds while the user types. */
export interface ActivityFormValues {
  readonly title: string;
  readonly category: string;
}

/** One option the card's category select offers. */
export interface ActivityCategoryChoice {
  readonly name: string;
  readonly color_hex?: string;
}

/** Why the card form refused to build a write; each value is a locale key. */
export type ActivityFormError =
  | 'activityTitleRequired'
  | 'activityTitleTooLong'
  | 'activityCategoryTooLong';

/** The outcome of {@link buildActivityUpdateInput}: a request, or the copy to show. */
export type ActivityFormResult =
  | { readonly ok: true; readonly input: PanelActivityUpdateRequest }
  | { readonly ok: false; readonly error: ActivityFormError };

/**
 * Seed the inline edit form from the card it edits.
 *
 * The form always starts on the saved values, so Save with no change is the
 * harmless "write the same values back" case, and Cancel is the only way to
 * leave without a write.
 * @param card - the card being edited.
 * @returns the form's initial values.
 */
export function activityFormValues(card: PanelCard): ActivityFormValues {
  return { title: card.title, category: card.category };
}

/**
 * The options the card's category select offers: the day's own categories in
 * their day order, then the card's current category when the day no longer
 * lists it.
 *
 * Keeping the card-only name matters: a category that left the day would
 * otherwise be silently changed to the first option when the title is saved.
 * The empty category is not offered, because the route cannot clear it; the
 * form renders its own "uncategorized" placeholder for a card that carries
 * none.
 * @param categories - the day's category shares.
 * @param current - the card's current category name.
 * @returns each offered category once, in display order.
 */
export function activityCategoryChoices(
  categories: readonly PanelCategory[],
  current: string,
): ActivityCategoryChoice[] {
  const choices: ActivityCategoryChoice[] = [];
  const seen = new Set<string>();
  for (const category of categories) {
    if (category.name === '' || seen.has(category.name)) continue;
    seen.add(category.name);
    choices.push({ name: category.name, color_hex: category.color_hex });
  }
  const trimmed = current.trim();
  if (trimmed !== '' && !seen.has(trimmed)) choices.push({ name: trimmed });
  return choices;
}

/**
 * Turn the card form's raw values into the activities route's update body.
 *
 * The title is required: trimmed, non-empty, and at most
 * {@link ACTIVITY_TITLE_MAX} characters, exactly like the host's own bound. The
 * category is optional; a blank category means the card carries none, so it is
 * omitted rather than sent as an empty string the route would reject. Both
 * provided values always travel, so saving the form writes the card's full
 * editable state.
 * @param values - the form's current values.
 * @param recordId - the card's record ID.
 * @returns the update body, or the copy that explains the refusal.
 */
export function buildActivityUpdateInput(
  values: ActivityFormValues,
  recordId: number,
): ActivityFormResult {
  const title = values.title.trim();
  if (title === '') return { ok: false, error: 'activityTitleRequired' };
  if (title.length > ACTIVITY_TITLE_MAX) return { ok: false, error: 'activityTitleTooLong' };
  const category = values.category.trim();
  if (category.length > ACTIVITY_CATEGORY_MAX) return { ok: false, error: 'activityCategoryTooLong' };
  const input: PanelActivityUpdateRequest = { action: 'update', record_id: recordId, title };
  if (category !== '') input.category = category;
  return { ok: true, input };
}

/**
 * Build the activities route's delete body for one card.
 *
 * The inline confirmation is what puts the user's agreement on screen, so this
 * body always carries `confirm: true`; there is no unconfirmed delete path from
 * the panel.
 * @param recordId - the card's record ID.
 * @returns the delete body.
 */
export function buildActivityDeleteInput(recordId: number): PanelActivityDeleteRequest {
  return { action: 'delete', record_id: recordId, confirm: true };
}

/**
 * The localised copy for one rejected card form, with the bound it names
 * interpolated.
 * @param error - the refusal from {@link buildActivityUpdateInput}.
 * @param t - the bound translator.
 * @returns the copy to show under the fields.
 */
export function activityFormErrorCopy(error: ActivityFormError, t: Translate): string {
  if (error === 'activityTitleTooLong') return t(error, { max: ACTIVITY_TITLE_MAX });
  if (error === 'activityCategoryTooLong') return t(error, { max: ACTIVITY_CATEGORY_MAX });
  return t(error);
}

/**
 * Fit a host failure into a card's one error line: trim the edges and cut a
 * long message with an ellipsis, so a verbose failure cannot grow the row or
 * push the form's actions out of view.
 * @param message - the host's error message.
 * @param limit - the maximum characters to keep.
 * @returns the message, shortened when it is longer than `limit`.
 */
export function truncateActivityError(
  message: string,
  limit = ACTIVITY_ERROR_MAX_LENGTH,
): string {
  return truncateLine(message, limit);
}

/** The locale key for each review rating Dayflow writes. */
const RATING_KEYS: Record<string, string> = {
  focused: 'ratingFocused',
  neutral: 'ratingNeutral',
  distracted: 'ratingDistracted',
};

/**
 * One review mark's rating as copy: `Focused` / `Neutral` / `Distracted`, in
 * the panel's language. An unknown rating is the user's own stored value, so it
 * is passed through rather than hidden.
 * @param rating - the stored rating value.
 * @param t - the bound translator.
 * @returns the localised label, or the stored value when it is not a known rating.
 */
export function ratingLabel(rating: string, t: Translate): string {
  // `hasOwn` keeps a stored value like `toString` from resolving to a built-in.
  if (!Object.hasOwn(RATING_KEYS, rating)) return rating;
  return t(RATING_KEYS[rating] ?? rating);
}

/**
 * One review mark's stretch of the day: `10:40 AM–10:55 AM` in English,
 * `10:40–10:55` in Chinese, matching every other clock in the panel.
 * @param start - the mark's ISO start.
 * @param end - the mark's ISO end.
 * @param language - the panel language; Chinese uses a 24-hour clock.
 * @returns the range, or an empty string when either timestamp is invalid.
 */
export function ratingTimeRange(start: string, end: string, language = 'en-US'): string {
  const from = formatClock(start, language);
  const to = formatClock(end, language);
  if (from === '' || to === '') return '';
  return `${from}–${to}`;
}

/**
 * The color a review rating paints with. The dot reads like the day view's own
 * marks: focused is the success state, distracted the warning state, and an
 * unknown stored value stays neutral rather than disappearing.
 * @param rating - the stored rating value.
 * @returns a `--dsw-*` color token.
 */
export function ratingColor(rating: string): string {
  switch (rating) {
    case 'focused':
      return 'var(--dsw-alias-state-success-primary)';
    case 'distracted':
      return 'var(--dsw-alias-state-warn-primary)';
    default:
      return 'var(--dsw-alias-label-tertiary)';
  }
}

/** How many review dots a compact marker shows before the rest fold into its title. */
export const RATING_DOTS_LIMIT = 3;

/** One compact review dot: the stored rating and the color token it paints with. */
export interface RatingDot {
  readonly rating: string;
  readonly color: string;
}

/**
 * The first few review marks of a day, one dot each.
 *
 * A month cell and a week column are too small for every mark, so the marker's
 * title carries the whole count instead; an empty list yields no dots at all.
 * @param ratings - the day's review marks, in the order the host sent them.
 * @param limit - how many dots to keep.
 * @returns up to `limit` dots.
 */
export function ratingDots(ratings: readonly PanelRating[], limit = RATING_DOTS_LIMIT): RatingDot[] {
  return ratings
    .slice(0, Math.max(0, limit))
    .map((rating) => ({ rating: rating.rating, color: ratingColor(rating.rating) }));
}

/**
 * A count summary of a day's review marks: `Focused ×2 · Neutral`.
 *
 * Known ratings come first in their fixed order, so two days holding the same
 * marks read the same no matter which order the host stored them in.
 * @param ratings - the day's review marks.
 * @param t - the bound translator.
 * @returns the summary, or an empty string for an empty list.
 */
export function ratingsSummary(ratings: readonly PanelRating[], t: Translate): string {
  const counts = new Map<string, number>();
  for (const rating of ratings) counts.set(rating.rating, (counts.get(rating.rating) ?? 0) + 1);
  const known = ['focused', 'neutral', 'distracted'];
  const order = [
    ...known.filter((rating) => counts.has(rating)),
    ...[...counts.keys()].filter((rating) => !known.includes(rating)),
  ];
  return order
    .map((rating) => {
      const count = counts.get(rating) ?? 0;
      const label = ratingLabel(rating, t);
      return count > 1 ? t('ratingRepeat', { label, count }) : label;
    })
    .join(' · ');
}

/**
 * The one-line description a compact ratings marker carries as its title and
 * accessible label: the mark counts behind a `Review marks` prefix.
 * @param ratings - the day's review marks.
 * @param t - the bound translator.
 * @returns the description, or the bare prefix for an empty list.
 */
export function ratingsMarkerText(ratings: readonly PanelRating[], t: Translate): string {
  const summary = ratingsSummary(ratings, t);
  return summary === '' ? t('ratingsMarker') : t('ratingsMarkerTitle', { summary });
}

/**
 * An hour label for the week axis: `9 AM` in English, `09:00` in Chinese.
 * @param hour - 0-24 local hour.
 * @param language - the panel language.
 * @returns the label.
 */
export function formatHour(hour: number, language = 'en-US'): string {
  const safe = ((hour % 24) + 24) % 24;
  if (language.startsWith('zh')) return `${pad(safe)}:00`;
  if (safe === 0) return '12 AM';
  if (safe === 12) return '12 PM';
  return safe < 12 ? `${safe} AM` : `${safe - 12} PM`;
}

/** `45%`, from a 0-1 share. */
export function formatShare(share: number): string {
  return `${Math.round(Math.max(0, Math.min(1, share)) * 100)}%`;
}

/**
 * The language the panel formats dates in.
 *
 * The slot only injects a translator, so the language is read back from the
 * copy the translator returns — a fixed pair with no guessing in between.
 * @param t - the bound translator.
 * @returns a BCP 47 tag for `Intl`.
 */
export function panelLanguage(t: Translate): string {
  return t('today') === '今天' ? 'zh-CN' : 'en-US';
}

function formatter(t: Translate, options: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
  return new Intl.DateTimeFormat(panelLanguage(t), options);
}

/** The local day key for an instant. */
export function dayKeyOf(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Today's local day key; the host settles the 4 AM Dayflow rollover. */
export function todayKey(): string {
  return dayKeyOf(new Date());
}

/** The local month key for an instant. */
export function monthKeyOf(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}`;
}

/** The month containing a day key. */
export function monthOfDay(dayKey: string): string {
  return dayKey.slice(0, 7);
}

/**
 * Shift a week anchor by whole weeks.
 * @param dayKey - any day inside the current week.
 * @param weeks - signed week count.
 * @returns the shifted day key.
 */
export function shiftWeekKey(dayKey: string, weeks: number): string {
  return shiftDayKey(dayKey, weeks * 7);
}

/**
 * The toolbar's day label.
 * @param date - the day being shown.
 * @param today - the Dayflow day containing now.
 * @param t - the bound translator.
 * @returns `Today`, `Yesterday`, or a short formatted date.
 */
export function dayLabel(date: string, today: string, t: Translate): string {
  if (date === today) return t('today');
  if (date === shiftDayKey(today, -1)) return t('yesterday');
  return shortDate(date, t);
}

/** `Mon, Oct 19` in the panel's language. */
export function shortDate(date: string, t: Translate): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  if (match === null) return date;
  const value = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]), 12);
  return formatter(t, { weekday: 'short', month: 'short', day: 'numeric' }).format(value);
}

/** `Monday, October 19, 2026` in the panel's language. */
export function longDate(date: string, t: Translate): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  if (match === null) return date;
  const value = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]), 12);
  return formatter(t, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }).format(value);
}

/** `October 2026` in the panel's language. */
export function monthLabel(month: string, t: Translate): string {
  const match = /^(\d{4})-(\d{2})$/.exec(month);
  if (match === null) return month;
  const value = new Date(Number(match[1]), Number(match[2]) - 1, 1, 12);
  return formatter(t, { year: 'numeric', month: 'long' }).format(value);
}

/**
 * Short weekday names, Monday first, matching the calendar's columns.
 * @param t - the bound translator.
 * @returns seven labels.
 */
export function weekdayLabels(t: Translate): string[] {
  const format = formatter(t, { weekday: 'short' });
  // 2024-01-01 was a Monday, so counting from it gives Monday-first names.
  return Array.from({ length: 7 }, (_, index) => format.format(new Date(2024, 0, 1 + index, 12)));
}

/**
 * The calendar's leading blank cells: how many days of the previous month
 * precede the first, with Monday as the first column.
 * @param month - `YYYY-MM`.
 * @returns 0-6 blanks.
 */
export function leadingBlanks(month: string): number {
  const match = /^(\d{4})-(\d{2})$/.exec(month);
  if (match === null) return 0;
  const weekday = new Date(Number(match[1]), Number(match[2]) - 1, 1, 12).getDay();
  return (weekday + 6) % 7;
}

/** One card placed inside a day's swim-lane column. */
export interface PositionedCard {
  readonly card: PanelCard;
  /** Minutes from local midnight to the card's start. */
  readonly topMinutes: number;
  /** Visible height in minutes, clamped to the day. */
  readonly heightMinutes: number;
  /** Zero-based lane index inside the column. */
  readonly lane: number;
  /** Total lanes the column needed; cards share the width evenly. */
  readonly lanes: number;
}

/**
 * Place a day's cards into overlapping-free lanes.
 *
 * Cards keep chronological order; a card joins the first lane whose last card
 * already ended, otherwise a new lane starts. The column's width is divided by
 * the lane count, so a busy day shrinks every card evenly.
 * @param cards - the day's cards, any order.
 * @returns positioned cards in start order.
 */
export function layoutDayCards(cards: readonly PanelCard[]): PositionedCard[] {
  const timed = cards
    .map((card) => {
      const start = new Date(card.start);
      const end = new Date(card.end);
      const topMinutes = start.getHours() * 60 + start.getMinutes();
      const rawHeight = (end.getTime() - start.getTime()) / 60_000;
      const heightMinutes = Math.max(18, Math.min(rawHeight, 1440 - topMinutes));
      return { card, start: start.getTime(), end: Math.max(end.getTime(), start.getTime()), topMinutes, heightMinutes };
    })
    .sort((left, right) => left.start - right.start);

  // A lane is free once its last card has ended, so the packed value is the
  // card's end, not its start.
  const laneEnds: number[] = [];
  const placed = timed.map((entry) => {
    let lane = laneEnds.findIndex((endAt) => endAt <= entry.start);
    if (lane === -1) {
      lane = laneEnds.length;
      laneEnds.push(entry.end);
    } else {
      laneEnds[lane] = entry.end;
    }
    return { ...entry, lane };
  });

  const lanes = Math.max(1, laneEnds.length);
  return placed.map((entry) => ({
    card: entry.card,
    topMinutes: entry.topMinutes,
    heightMinutes: entry.heightMinutes,
    lane: entry.lane,
    lanes,
  }));
}

/**
 * The week header's range label.
 * @param start - `YYYY-MM-DD` of the Monday.
 * @param end - `YYYY-MM-DD` of the Sunday.
 * @param t - the bound translator.
 * @returns `10月19日 – 10月25日` in Chinese, `Oct 19 – Oct 25` in English.
 */
export function weekRangeLabel(start: string, end: string, t: Translate): string {
  const parse = (key: string): Date | undefined => {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key);
    return match === null ? undefined : new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]), 12);
  };
  const startDate = parse(start);
  const endDate = parse(end);
  if (startDate === undefined || endDate === undefined) return `${start} – ${end}`;
  const format = formatter(t, { month: 'short', day: 'numeric' });
  const zh = panelLanguage(t) === 'zh-CN';
  const label = zh
    ? `${startDate.getMonth() + 1}月${startDate.getDate()}日 – ${endDate.getMonth() + 1}月${endDate.getDate()}日`
    : `${format.format(startDate)} – ${format.format(endDate)}`;
  return zh ? `${startDate.getFullYear()}年${label}` : `${label}, ${startDate.getFullYear()}`;
}

/* Media storage (the Storage block in the insights view).
 *
 * The host reports two roots — the frames directory and the native video
 * recordings directory — and each block carries its totals: file count, bytes,
 * day count, the oldest and newest capture instant, the retention window that
 * root is pruned by, and (for frames) today's native frame count. The panel
 * turns those numbers into the block's read-out.
 *
 * A clean-up names both which root it targets and which mode it runs. The
 * `all` mode knows exactly what it deletes from the same totals, while the
 * `retention` mode's eligible subset is only known to the host, so that
 * question names the retention window instead of inventing a count. A
 * `frames and recordings` clean names both roots — and both windows when the
 * two roots keep different ones — so the one irreversible question never
 * reads as if it covered only half of what it deletes. The numbers a write
 * actually removed come back in `prune.removed`, split by root, and are
 * formatted by the same size and count helpers. Everything here is pure so
 * the suite can assert the copy without a browser.
 */

/** The two clean-up modes the storage prune route accepts. */
export type StoragePruneMode = PanelStoragePruneMode;

/** Which media root a clean-up targets. */
export type StoragePruneTarget = PanelStoragePruneTarget;

/** One media class's file count and total size. */
export interface StorageMediaCount {
  /** Files of this class on disk. */
  files: number;
  /** Their total size in bytes. */
  bytes: number;
}

/** Both roots' totals, as the storage read reports them. */
export interface StorageTotals {
  /** The frame files and their bytes. */
  frames: StorageMediaCount;
  /** The finalized native video segments and their bytes. */
  videos: StorageMediaCount;
}

/** Both retention windows the block reads out, in days. */
export interface StorageWindows {
  /** `capture.keepFramesDays`; the manual clean floors it at one day. */
  keepFramesDays: number;
  /** `capture.videoKeepDays`; 0 turns the automatic video sweep off. */
  videoKeepDays: number;
}

/**
 * A frame size in binary units: `0 B`, `512 B`, `1.5 KB`, `86.1 MB`, `2 GB`.
 *
 * Sizes below one kilobyte stay whole bytes; larger ones pick the largest unit
 * that keeps the number under 1024 and keep one decimal under 100, so the
 * block reads `86.1 MB`, not `86.12345 MB` or `86118 KB`. A missing, negative,
 * or non-finite size reads as `0 B` rather than `NaN`.
 * @param bytes - the size to format.
 * @returns the formatted size.
 */
export function formatBytes(bytes: number): string {
  // Round first so a fractional size just under a unit boundary still reads in
  // the unit the rounded number belongs to (`1023.9` is `1 KB`, not `1024 B`).
  const safe = Number.isFinite(bytes) && bytes > 0 ? Math.round(bytes) : 0;
  if (safe < 1024) return `${safe} B`;
  const units = ['KB', 'MB', 'GB'] as const;
  let value = safe / 1024;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  const rounded = value >= 100 ? Math.round(value) : Math.round(value * 10) / 10;
  return `${rounded} ${units[unit]}`;
}

/**
 * `412 frames`, `1 frame`, or `0 frames`.
 * @param frames - the frame count.
 * @param t - the bound translator.
 * @returns the count with its unit, in the panel's language.
 */
export function formatFrameCount(frames: number, t: Translate): string {
  const safe = Number.isFinite(frames) && frames > 0 ? Math.round(frames) : 0;
  return t(safe === 1 ? 'storageFramesValueOne' : 'storageFramesValue', { frames: safe });
}

/**
 * The block's main read-out for one root: the file count and, when there are
 * bytes, their size — `412 frames · 86.1 MB`.
 * @param frames - the file count.
 * @param bytes - their total size.
 * @param t - the bound translator.
 * @returns the count and size line.
 */
export function storageFramesText(frames: number, bytes: number, t: Translate): string {
  const count = formatFrameCount(frames, t);
  return bytes > 0 ? `${count} · ${formatBytes(bytes)}` : count;
}

/**
 * `86 recordings`, `1 recording`, or `0 recordings`.
 *
 * A recorded segment is the panel's unit of stored video; the word is kept
 * apart from the frames' so the two roots never read as one count.
 * @param recordings - the segment count.
 * @param t - the bound translator.
 * @returns the count with its unit, in the panel's language.
 */
export function formatRecordingCount(recordings: number, t: Translate): string {
  const safe = Number.isFinite(recordings) && recordings > 0 ? Math.round(recordings) : 0;
  return t(safe === 1 ? 'storageRecordingsValueOne' : 'storageRecordingsValue', { recordings: safe });
}

/**
 * The recordings read-out: the segment count and, when there are bytes, their
 * size — `86 recordings · 1.2 GB`.
 * @param recordings - the segment count.
 * @param bytes - their total size.
 * @param t - the bound translator.
 * @returns the count and size line.
 */
export function storageRecordingsText(recordings: number, bytes: number, t: Translate): string {
  const count = formatRecordingCount(recordings, t);
  return bytes > 0 ? `${count} · ${formatBytes(bytes)}` : count;
}

/**
 * The toggle's one-line summary of both roots.
 *
 * With no recordings it stays the shipped frames-only line, so a profile that
 * never records video reads exactly as it did. With recordings it names both,
 * because a video-enabled profile's bytes are mostly there.
 * @param totals - both roots' totals.
 * @param t - the bound translator.
 * @returns the summary line.
 */
export function storageSummaryText(totals: StorageTotals, t: Translate): string {
  const frames = storageFramesText(totals.frames.files, totals.frames.bytes, t);
  if (!(totals.videos.files > 0)) return frames;
  return `${frames} + ${storageRecordingsText(totals.videos.files, totals.videos.bytes, t)}`;
}

/**
 * `1 day` or `7 days`, the window phrase a retention question names.
 * @param days - the effective window, in days.
 * @param t - the bound translator.
 * @returns the count with its unit, floored at one day.
 */
export function formatDayCount(days: number, t: Translate): string {
  const safe = storageRetentionDays(days);
  return t(safe === 1 ? 'storageDayValueOne' : 'storageDayValue', { days: safe });
}

/**
 * The retention window the host's prune actually enforces.
 *
 * The host floors both roots' windows at one day, so the block names the same
 * floor the delete uses instead of reading a configured zero as "delete
 * everything". (The automatic video sweep is off at 0, but the manual
 * `retention` clean still uses this floor — that is what the host runs.)
 * @param keepFramesDays - the configured window, in days.
 * @returns the effective window, at least one day.
 */
export function storageRetentionDays(keepFramesDays: number): number {
  return Number.isFinite(keepFramesDays) ? Math.max(1, keepFramesDays) : 1;
}

/**
 * The inline confirmation sentence for one clean-up target and mode.
 *
 * The `all` mode names exactly what it removes, because the read's totals are
 * that set — split by root, so a `frames and recordings` clean cannot read as
 * a frames-only one. The `retention` mode names the window(s) it prunes by,
 * because the host — not the panel — decides which files fall inside them;
 * the two roots keep their own windows, so both are named when they differ.
 * Both end with the irreversible tail, so the question never reads as a
 * reversible tidy-up.
 * @param target - the root(s) the clean-up covers.
 * @param mode - the chosen clean-up mode.
 * @param totals - the read's totals for both roots.
 * @param windows - both configured retention windows.
 * @param t - the bound translator.
 * @returns the complete confirmation question.
 */
export function storageConfirmText(
  target: StoragePruneTarget,
  mode: StoragePruneMode,
  totals: StorageTotals,
  windows: StorageWindows,
  t: Translate,
): string {
  const frames = normalizedCount(totals.frames);
  const recordings = normalizedCount(totals.videos);
  let question: string;
  if (mode === 'all') {
    if (target === 'videos') {
      question = t('storageConfirmRecordingsAll', {
        recordings: formatRecordingCount(recordings.files, t),
        size: formatBytes(recordings.bytes),
      });
    } else if (target === 'all') {
      question = t('storageConfirmBothAll', {
        frames: formatFrameCount(frames.files, t),
        framesSize: formatBytes(frames.bytes),
        recordings: formatRecordingCount(recordings.files, t),
        recordingsSize: formatBytes(recordings.bytes),
      });
    } else {
      question = t(frames.files === 1 ? 'storageConfirmAllOne' : 'storageConfirmAll', {
        frames: frames.files,
        size: formatBytes(frames.bytes),
      });
    }
  } else {
    // The host decides which files fall inside a window, so the question names
    // the window itself — never a count the read cannot know.
    const keepFramesDays = storageRetentionDays(windows.keepFramesDays);
    const videoKeepDays = storageRetentionDays(windows.videoKeepDays);
    if (target === 'videos') {
      question = t('storageConfirmRecordingsRetention', { window: formatDayCount(videoKeepDays, t) });
    } else if (target === 'all') {
      // The two roots keep their own windows; name one window when they agree
      // and both when they do not, so the question never hides a shorter or
      // longer window behind the other root's number.
      question =
        keepFramesDays === videoKeepDays
          ? t('storageConfirmBothRetention', { window: formatDayCount(keepFramesDays, t) })
          : t('storageConfirmBothRetentionSplit', {
              framesWindow: formatDayCount(keepFramesDays, t),
              recordingsWindow: formatDayCount(videoKeepDays, t),
            });
    } else {
      question = t(keepFramesDays === 1 ? 'storageConfirmRetentionOne' : 'storageConfirmRetention', {
        days: keepFramesDays,
      });
    }
  }
  // English separates two sentences with a space; Chinese does not.
  const separator = panelLanguage(t) === 'zh-CN' ? '' : ' ';
  return `${question}${separator}${t('storageCannotUndo')}`;
}

/** A count/size pair with negatives, fractions, and NaN squeezed to zero. */
function normalizedCount(count: StorageMediaCount): { files: number; bytes: number } {
  const files = Number.isFinite(count.files) && count.files > 0 ? Math.round(count.files) : 0;
  const bytes = Number.isFinite(count.bytes) && count.bytes > 0 ? count.bytes : 0;
  return { files, bytes };
}

/**
 * The write body the prune route accepts.
 *
 * A missing or false `confirm` is the host's 400 path, so the panel only ever
 * sends the confirmed body for a target and mode the user picked in the inline
 * question. `target` is sent explicitly (the host would default it to
 * `frames`) so the request states which root it deletes from.
 * @param mode - the chosen clean-up mode.
 * @param target - the root(s) to clean.
 * @returns the confirmed prune body.
 */
export function storagePruneInput(
  mode: StoragePruneMode,
  target: StoragePruneTarget,
): { mode: StoragePruneMode; target: StoragePruneTarget; confirm: true } {
  return { mode, target, confirm: true };
}

/**
 * The result line after a prune, split by root.
 *
 * `Removed 412 frames (86.1 MB).` for a frames clean,
 * `Removed 86 recordings (1.2 GB).` for a recordings clean, and both halves
 * for a `frames and recordings` clean — with the half that removed nothing
 * left out, so a combined clean that only had frames to delete still reports
 * honestly.
 * @param target - the root(s) the clean-up covered.
 * @param removed - the counts the host reported, split by root.
 * @param t - the bound translator.
 * @returns the result line.
 */
export function storagePruneResultText(
  target: StoragePruneTarget,
  removed: PanelStoragePrune['removed'],
  t: Translate,
): string {
  const frames = normalizedCount(removed);
  const recordings = normalizedCount(removed.videos ?? { files: 0, bytes: 0 });
  const framesLine = (): string =>
    t(frames.files === 1 ? 'storagePruneResultOne' : 'storagePruneResult', {
      frames: frames.files,
      size: formatBytes(frames.bytes),
    });
  const recordingsLine = (): string =>
    t('storagePruneResultRecordings', {
      recordings: formatRecordingCount(recordings.files, t),
      size: formatBytes(recordings.bytes),
    });
  if (target === 'videos') return recordingsLine();
  if (target === 'frames') return framesLine();
  if (recordings.files === 0) return framesLine();
  if (frames.files === 0) return recordingsLine();
  return t('storagePruneResultBoth', {
    frames: formatFrameCount(frames.files, t),
    framesSize: formatBytes(frames.bytes),
    recordings: formatRecordingCount(recordings.files, t),
    recordingsSize: formatBytes(recordings.bytes),
  });
}

/**
 * One storage instant as the block shows it: `Mon, Nov 30 · 3:58 PM`.
 *
 * The host reports captured and swept times as ISO instants; the block reads
 * them in the panel's own time zone and language. A missing or unreadable
 * value reads as an empty string, so the row can be left out instead of
 * showing a guessed time.
 * @param iso - an ISO timestamp, or undefined when the host has none.
 * @param t - the bound translator.
 * @returns the formatted day and clock time.
 */
export function storageTimestamp(iso: string | undefined, t: Translate): string {
  if (iso === undefined || iso === '') return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const clock = formatClock(iso, panelLanguage(t));
  if (clock === '') return '';
  return `${shortDate(dayKeyOf(date), t)} · ${clock}`;
}

/* Card quick look (the day card's media overlay).
 *
 * The media route answers one card's playable segments — the imported Dayflow
 * recording clips (video), the plugin's own captured frames, or nothing — and
 * the overlay either plays them in order or steps a one-second slideshow
 * through them. Navigation wraps, so a two-segment card cycles with the same
 * two buttons; playback ends at the last video segment instead of restarting,
 * because the user may have opened the overlay to watch one clip, not to loop
 * it. Every decision here is pure so the suite can assert it without a
 * browser, and the payload is only ever trusted structurally: an unknown kind
 * or a segment with no URL degrades to the empty state rather than a broken
 * `<video>`/`<img>` request.
 */

/** One playable quick-look segment, as the card-media route builds it. */
export type QuickLookSegment = PanelCardMediaSegment;

/** How one card's media reads: a recording, a frame slideshow, or nothing. */
export type QuickLookKind = PanelCardMedia['kind'];

/** How much of a host failure the overlay shows before it cuts it short. */
export const QUICK_LOOK_ERROR_MAX_LENGTH = 160;

/**
 * Normalize the kind the host reported to the one the overlay can render.
 *
 * The wire carries a closed union, but the overlay is the last stop before a
 * `<video>` or `<img>` request, so an unrecognized or missing value reads as
 * the empty state instead of guessing a player.
 * @param kind - the kind the media route reported, if any.
 * @returns `video`, `frames`, or `none`.
 */
export function quickLookKind(kind: string | undefined): QuickLookKind {
  if (kind === 'video' || kind === 'frames') return kind;
  return 'none';
}

/**
 * The segments the overlay may actually request.
 *
 * A segment without a URL cannot be played, and pointing `<video src>` or
 * `<img src>` at an empty string would re-request the page itself; such rows
 * are dropped so the position counter always matches what is playable.
 * @param segments - the segments the media route answered, if any.
 * @returns the usable segments, in the host's order.
 */
export function quickLookSegments(
  segments: readonly QuickLookSegment[] | undefined,
): readonly QuickLookSegment[] {
  if (segments === undefined) return [];
  return segments.filter((segment) => typeof segment.url === 'string' && segment.url !== '');
}

/**
 * The segment one prev/next press moves to, wrapping at both ends.
 *
 * The two buttons are one decision apart: from the last segment, next is the
 * first, and from the first, previous is the last, so a short card always has
 * somewhere to go.
 * @param index - the segment on screen.
 * @param count - how many playable segments there are.
 * @param step - `1` for next, `-1` for previous.
 * @returns the wrapped index, or `0` when there is nothing to index.
 */
export function quickLookStep(index: number, count: number, step: 1 | -1): number {
  if (!Number.isInteger(count) || count <= 0) return 0;
  const safe = Number.isInteger(index) ? ((index % count) + count) % count : 0;
  return (((safe + step) % count) + count) % count;
}

/**
 * The segment a finished video advances to: the next one, stopping at the end.
 *
 * Automatic playback is sequential, so reaching the last segment leaves the
 * last frame on screen with its controls instead of restarting the card. The
 * prev/next buttons still wrap, which is the user asking to go round again.
 * @param index - the segment that just ended.
 * @param count - how many playable segments there are.
 * @returns the next index, or the last one when playback reached the end.
 */
export function quickLookAdvance(index: number, count: number): number {
  if (!Number.isInteger(count) || count <= 0) return 0;
  const safe = Number.isInteger(index) ? Math.min(Math.max(index, 0), count - 1) : 0;
  return Math.min(safe + 1, count - 1);
}

/**
 * The `1 / 3` position read-out under the media.
 * @param index - the segment on screen.
 * @param count - how many playable segments there are.
 * @returns the one-based position, or an empty string when there is none.
 */
export function quickLookPosition(index: number, count: number): string {
  if (!Number.isInteger(count) || count <= 0) return '';
  const safe = Number.isInteger(index) ? Math.min(Math.max(index + 1, 1), count) : 1;
  return `${safe} / ${count}`;
}

/**
 * A segment's capture time as the overlay shows it: `9:12 AM` / `09:12`.
 *
 * The host reports the capture time as a local ISO instant and the segments
 * are already in capture order; the overlay only needs the clock, because
 * every segment belongs to the same card and therefore the same day. An
 * absent or unreadable value reads as an empty string, so the caption can
 * leave the time out instead of showing a guessed one.
 * @param capturedAt - the ISO instant the host sent for the segment.
 * @param language - the panel language's BCP 47 tag.
 * @returns the formatted clock time.
 */
export function quickLookTimestamp(capturedAt: string | undefined, language = 'en-US'): string {
  if (capturedAt === undefined || capturedAt === '') return '';
  return formatClock(capturedAt, language);
}

/**
 * The caption under one segment: its position and, when known, its capture
 * time — `2 / 3 · 9:12 AM`.
 * @param index - the segment on screen.
 * @param count - how many playable segments there are.
 * @param capturedAt - the segment's ISO capture time, when the host has one.
 * @param language - the panel language's BCP 47 tag.
 * @returns the caption, or an empty string when there is no segment.
 */
export function quickLookCaption(
  index: number,
  count: number,
  capturedAt: string | undefined,
  language = 'en-US',
): string {
  const position = quickLookPosition(index, count);
  if (position === '') return '';
  const time = quickLookTimestamp(capturedAt, language);
  return time === '' ? position : `${position} · ${time}`;
}

/**
 * The alternative text of one slideshow frame: `Frame 2 of 7`.
 * @param index - the frame on screen.
 * @param count - how many frames there are.
 * @param t - the bound translator.
 * @returns the frame's alternative text.
 */
export function quickLookFrameAlt(index: number, count: number, t: Translate): string {
  const safeCount = Number.isInteger(count) && count > 0 ? count : 0;
  const safeIndex = Number.isInteger(index) ? Math.min(Math.max(index, 0), Math.max(0, safeCount - 1)) : 0;
  return t('quickLookFrameAlt', { index: safeIndex + 1, count: safeCount });
}

/**
 * The header read-out of what the overlay is about to show: `3 segments ·
 * 12.4 MB`.
 *
 * The count always shows once there is something playable; the size is left
 * out when the host reported none (an imported row may carry no size), rather
 * than claiming `0 B` for media that exists.
 * @param count - how many playable segments there are.
 * @param totalBytes - their total size in bytes, as the host summed it.
 * @param t - the bound translator.
 * @returns the count with its optional size, or an empty string for no segments.
 */
export function quickLookSummary(count: number, totalBytes: number, t: Translate): string {
  const safe = Number.isInteger(count) && count > 0 ? count : 0;
  if (safe === 0) return '';
  const text = t(safe === 1 ? 'quickLookSummaryOne' : 'quickLookSummary', { count: safe });
  return Number.isFinite(totalBytes) && totalBytes > 0 ? `${text} · ${formatBytes(totalBytes)}` : text;
}

/**
 * Fit a host failure into the overlay's error line: trim the edges and cut a
 * long message with an ellipsis, so a verbose failure cannot push the retry
 * button out of the dialog.
 * @param message - the host's error message.
 * @param limit - the maximum characters to keep.
 * @returns the message, shortened when it is longer than `limit`.
 */
export function truncateQuickLookError(
  message: string,
  limit = QUICK_LOOK_ERROR_MAX_LENGTH,
): string {
  return truncateLine(message, limit);
}
