/**
 * One day in full: totals, category filters, and the activity timeline.
 * @module dsh-plugin-dayflow/client/day
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import type { ChangeEvent, ReactNode } from 'react';

import type { PanelCard, PanelCategory, PanelDay, PanelGoal, PanelRating } from '../panel-contract.js';
import { deleteActivity, setDayGoal, updateActivity } from './data.js';
import {
  ACTIVITY_TITLE_MAX,
  activityCategoryChoices,
  activityFormErrorCopy,
  activityFormValues,
  buildActivityDeleteInput,
  buildActivityUpdateInput,
  buildDayGoalInput,
  formatClock,
  formatDuration,
  formatShare,
  GOAL_MINUTES_MAX,
  goalCategoryChoices,
  goalFormValues,
  goalSummary,
  longDate,
  panelLanguage,
  ratingLabel,
  ratingTimeRange,
  toggleGoalCategory,
  truncateActivityError,
  truncateGoalError,
} from './format.js';
import type {
  ActivityFormError,
  ActivityFormValues,
  GoalCategoryChoice,
  GoalCategoryRole,
  GoalFormValues,
  GoalFormResult,
  Translate,
} from './format.js';
import type { RingState } from './ring.js';
import { AppBadge } from './app-badge.js';
import { QuickLook } from './quick-look.js';
import { dayState } from './state.js';
import type { Phase } from './types.js';

const BACK_ARROW = (
  <path d="M9.5 3 4.5 8l5 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
);
const CHEVRON_LEFT = (
  <path d="M10 3.5 5.5 8l4.5 4.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
);
const CHEVRON_RIGHT = (
  <path d="M6 3.5 10.5 8 6 12.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
);
const REFRESH_GLYPH = (
  <path
    d="M13 8a5 5 0 1 1-1.6-3.7M13 2.5V5h-2.5"
    stroke="currentColor"
    strokeWidth="1.5"
    strokeLinecap="round"
    strokeLinejoin="round"
  />
);
const PLAY_GLYPH = <path d="M5.5 3.2 12.4 8l-6.9 4.8V3.2Z" fill="currentColor" />;

/** Props for the day view. */
export interface DayViewProps {
  /** The day payload; stays set while a refresh runs, so the view never blanks. */
  day: PanelDay | undefined;
  phase: Phase;
  /** The last failure's message, shown as a banner when data is already on screen. */
  error: string;
  t: Translate;
  onBack: () => void;
  onPrev: () => void;
  onNext: () => void;
  onRefresh: () => void;
  onRetry: () => void;
}

function iconButton(path: ReactNode, label: string, onClick: () => void): ReactNode {
  return (
    <button type="button" className="dfp-icon-button" aria-label={label} title={label} onClick={onClick}>
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
        {path}
      </svg>
    </button>
  );
}

function stateText(state: RingState, t: Translate): string {
  switch (state) {
    case 'pending':
      return t('statePending');
    case 'empty':
      return t('stateEmpty');
    case 'no-data':
      return t('stateNoData');
    default:
      return t('stateNoData');
  }
}

function stateHint(state: RingState, t: Translate): string {
  switch (state) {
    case 'pending':
      return t('analyzingHint');
    case 'empty':
      return t('emptyDayHint');
    default:
      return t('noDataHint');
  }
}

/** The dot color for one review rating; an unknown stored value stays neutral. */
function ratingColor(rating: string): string {
  switch (rating) {
    case 'focused':
      return 'var(--dsw-alias-state-success-primary)';
    case 'distracted':
      return 'var(--dsw-alias-state-warn-primary)';
    default:
      return 'var(--dsw-alias-label-tertiary)';
  }
}

/**
 * One checklist of a goal form: a role's label and its category checkboxes.
 *
 * The two roles share one checkbox list, because the host keeps the two lists
 * independent: the same category may be both focus and distraction. A day with
 * no recorded categories says so instead of rendering an empty group.
 * @param props - the role, its label, the offered categories, and the selection.
 * @returns the group.
 */
function GoalCategoryGroup(props: {
  role: GoalCategoryRole;
  label: string;
  choices: readonly GoalCategoryChoice[];
  selected: readonly string[];
  disabled: boolean;
  onToggle: (role: GoalCategoryRole, name: string) => void;
  t: Translate;
}): ReactNode {
  const { role, label, choices, selected, disabled, onToggle, t } = props;
  return (
    <fieldset className="dfp-goal-group">
      <legend className="dfp-goal-label">{label}</legend>
      {choices.length === 0 ? (
        <p className="dfp-goal-hint">{t('goalNoCategories')}</p>
      ) : (
        <div className="dfp-goal-checks">
          {choices.map((choice) => (
            <label key={choice.name} className="dfp-goal-check">
              <input
                type="checkbox"
                checked={selected.includes(choice.name)}
                disabled={disabled}
                onChange={() => onToggle(role, choice.name)}
              />
              <span
                className="dfp-dot"
                style={{ background: choice.color_hex ?? 'var(--dsw-alias-label-tertiary)' }}
              />
              <span className="dfp-goal-check-name">{choice.name}</span>
            </label>
          ))}
        </div>
      )}
    </fieldset>
  );
}

/**
 * The goal the user set for the day: its read-only targets and categories,
 * plus the inline editor that sets or replaces them.
 *
 * The read-only half always renders, so a refresh that has not landed yet keeps
 * showing the goal already saved. The form exists only while the user has it
 * open; Save writes through the host and asks the day view to refresh, Cancel
 * drops the draft. A failed write stays in the form with the host's own message
 * (trimmed) so the user can retry with the values still in place.
 * @param props - the day, its goal, the day's categories, and the refresh action.
 * @returns the goal card.
 */
function GoalCard(props: {
  date: string;
  goal: PanelGoal | null | undefined;
  categories: readonly PanelCategory[];
  t: Translate;
  onRefresh: () => void;
}): ReactNode {
  const { date, goal, categories, t, onRefresh } = props;
  const saved = goal ?? null;
  const [editing, setEditing] = useState(false);
  const [values, setValues] = useState<GoalFormValues>(() => goalFormValues(saved));
  const [pending, setPending] = useState(false);
  const [invalid, setInvalid] = useState<Extract<GoalFormResult, { ok: false }> | undefined>(undefined);
  const [failure, setFailure] = useState('');
  const request = useRef<AbortController | undefined>(undefined);

  // A save still in flight when the card unmounts must not call onRefresh.
  useEffect(() => () => request.current?.abort(), []);

  const choices = useMemo(() => goalCategoryChoices(categories, saved), [categories, saved]);
  const summary = saved === null ? '' : goalSummary(saved, t);
  const savedCategories = saved === null ? [] : [...saved.focus_categories, ...saved.distraction_categories];

  const open = (): void => {
    setValues(goalFormValues(saved));
    setInvalid(undefined);
    setFailure('');
    setEditing(true);
  };

  const close = (): void => {
    setEditing(false);
    setInvalid(undefined);
    setFailure('');
  };

  const save = (): void => {
    const form = buildDayGoalInput(values, date);
    if (!form.ok) {
      setInvalid(form);
      return;
    }
    setInvalid(undefined);
    setFailure('');
    setPending(true);
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setDayGoal(form.input, controller.signal).then(
      () => {
        setPending(false);
        setEditing(false);
        onRefresh();
      },
      (error: unknown) => {
        setPending(false);
        setFailure(truncateGoalError(error instanceof Error ? error.message : String(error)));
      },
    );
  };

  const updateMinutes =
    (field: 'focus_minutes' | 'distraction_limit_minutes') =>
    (event: ChangeEvent<HTMLInputElement>): void => {
      const next = event.target.value;
      setValues((current) =>
        field === 'focus_minutes'
          ? { ...current, focus_minutes: next }
          : { ...current, distraction_limit_minutes: next },
      );
      setInvalid(undefined);
    };

  const toggleCategory = (role: GoalCategoryRole, name: string): void => {
    setValues((current) => toggleGoalCategory(current, role, name));
  };

  const invalidFocus = invalid !== undefined && invalid.field === 'focus_minutes';
  const invalidDistraction = invalid !== undefined && invalid.field === 'distraction_limit_minutes';

  return (
    <section className="dfp-goal">
      <div className="dfp-goal-head">
        <div className="dfp-goal-title">{t('goalTitle')}</div>
        {!editing && (
          <button type="button" className="dfp-goal-edit" onClick={open}>
            {saved === null ? t('goalSet') : t('goalEdit')}
          </button>
        )}
      </div>
      {summary !== '' && <div className="dfp-goal-meta">{summary}</div>}
      {savedCategories.length > 0 && (
        <div className="dfp-goal-cats">
          {savedCategories.map((category, index) => (
            <span key={`${category.name}-${index}`} className="dfp-cat">
              <span className="dfp-dot" style={{ background: category.color_hex ?? 'var(--dsw-alias-label-tertiary)' }} />
              {category.name}
            </span>
          ))}
        </div>
      )}
      {saved === null && !editing && <p className="dfp-goal-empty">{t('goalNoGoal')}</p>}
      {editing && (
        <form
          className="dfp-goal-form"
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            save();
          }}
          onKeyDown={(event) => {
            // Escape closes the editor before it reaches the day view's own
            // Escape-to-calendar handler.
            if (event.key !== 'Escape') return;
            event.stopPropagation();
            close();
          }}
        >
          <label className="dfp-goal-field">
            <span className="dfp-goal-label">
              {t('goalFocusMinutes')}
              <span className="dfp-goal-required" aria-hidden="true">
                *
              </span>
            </span>
            <input
              className="dfp-goal-input"
              type="number"
              inputMode="numeric"
              min={0}
              max={GOAL_MINUTES_MAX}
              step={1}
              required
              value={values.focus_minutes}
              disabled={pending}
              aria-invalid={invalidFocus}
              onChange={updateMinutes('focus_minutes')}
            />
            <span className="dfp-goal-hint">{t('goalMinutesHint')}</span>
          </label>
          <label className="dfp-goal-field">
            <span className="dfp-goal-label">{t('goalDistractionLimitField')}</span>
            <input
              className="dfp-goal-input"
              type="number"
              inputMode="numeric"
              min={0}
              max={GOAL_MINUTES_MAX}
              step={1}
              value={values.distraction_limit_minutes}
              disabled={pending}
              aria-invalid={invalidDistraction}
              onChange={updateMinutes('distraction_limit_minutes')}
            />
          </label>
          <GoalCategoryGroup
            role="focus"
            label={t('goalFocusCategories')}
            choices={choices}
            selected={values.focus_categories}
            disabled={pending}
            onToggle={toggleCategory}
            t={t}
          />
          <GoalCategoryGroup
            role="distraction"
            label={t('goalDistractionCategories')}
            choices={choices}
            selected={values.distraction_categories}
            disabled={pending}
            onToggle={toggleCategory}
            t={t}
          />
          {failure !== '' && (
            <p className="dfp-goal-error" role="alert">
              {t('goalSaveError')}: {failure}
            </p>
          )}
          {invalid !== undefined && (
            <p className="dfp-goal-error" role="alert">
              {t(invalid.error)}
            </p>
          )}
          <div className="dfp-goal-actions">
            <button type="submit" className="dfp-goal-save" disabled={pending}>
              {pending ? t('goalSaving') : t('goalSave')}
            </button>
            <button type="button" className="dfp-today-button" disabled={pending} onClick={close}>
              {t('cancel')}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}

/** The user's own focused/neutral/distracted marks for the day. */
function RatingMarks(props: { ratings: readonly PanelRating[]; t: Translate }): ReactNode {
  const { ratings, t } = props;
  const language = panelLanguage(t);
  return (
    <section className="dfp-ratings">
      <div className="dfp-ratings-title">{t('ratingsTitle')}</div>
      <ul className="dfp-rating-list">
        {ratings.map((rating, index) => {
          const range = ratingTimeRange(rating.start, rating.end, language);
          return (
            <li key={`${rating.start}-${index}`} className="dfp-rating">
              {range !== '' && (
                <>
                  <span className="dfp-rating-time">{range}</span>
                  <span className="dfp-rating-sep" aria-hidden="true">
                    ·
                  </span>
                </>
              )}
              <span className="dfp-rating-label">
                <span className="dfp-dot" style={{ background: ratingColor(rating.rating) }} />
                {ratingLabel(rating.rating, t)}
              </span>
              {rating.title !== undefined && rating.title !== '' && (
                <>
                  <span className="dfp-rating-sep" aria-hidden="true">
                    ·
                  </span>
                  <span className="dfp-rating-title">{rating.title}</span>
                </>
              )}
              {rating.record_id !== undefined && <span className="dfp-rating-id">(#{rating.record_id})</span>}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** The three states one card row can be in. */
type CardMode = 'view' | 'edit' | 'confirm';

/**
 * One timeline card, with its Edit/Delete review entry.
 *
 * The day payload's `edits_enabled` decides whether the two quiet controls
 * exist at all: an owned profile always shows them, and a Dayflow profile whose
 * app switch is off hides them, because the host would refuse the write. Edit
 * replaces the card's text with an inline title/category form; Delete replaces
 * it with the inline confirmation that names both the observations and the
 * irreversibility. Both writes mark the row busy until they settle, and a
 * successful one asks the day view to refetch, which is what updates the card
 * list, the totals, and the category chips together.
 *
 * Quick look is a read and is not gated by `edits_enabled`: the play entry
 * opens the media overlay, which fetches the card's own segments lazily. It
 * sits in the same quiet action row so the row still reads as one review entry,
 * and the overlay is a dialog over the day view, not a new route or view.
 * @param props - the card, the day's categories, its color, and the refresh action.
 * @returns the card row in its current state.
 */
function CardRow(props: {
  card: PanelCard;
  categories: readonly PanelCategory[];
  color: string;
  editable: boolean;
  t: Translate;
  onRefresh: () => void;
}): ReactNode {
  const { card, categories, color, editable, t, onRefresh } = props;
  const [mode, setMode] = useState<CardMode>('view');
  const [quickOpen, setQuickOpen] = useState(false);
  const [values, setValues] = useState<ActivityFormValues>(() => activityFormValues(card));
  const [invalid, setInvalid] = useState<ActivityFormError | undefined>(undefined);
  const [failure, setFailure] = useState('');
  const [pending, setPending] = useState(false);
  const request = useRef<AbortController | undefined>(undefined);

  // A write still in flight when the row unmounts must not call onRefresh or
  // set state on a card that is already gone.
  useEffect(() => () => request.current?.abort(), []);

  const choices = useMemo(
    () => activityCategoryChoices(categories, card.category),
    [categories, card.category],
  );

  const openEdit = (): void => {
    setValues(activityFormValues(card));
    setInvalid(undefined);
    setFailure('');
    setMode('edit');
  };

  const openConfirm = (): void => {
    setInvalid(undefined);
    setFailure('');
    setMode('confirm');
  };

  const close = (): void => {
    if (pending) return;
    setMode('view');
    setInvalid(undefined);
    setFailure('');
  };

  // One request at a time: a retry after a failure replaces the previous
  // controller, whose promise already settled.
  const begin = (): AbortController => {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setInvalid(undefined);
    setFailure('');
    setPending(true);
    return controller;
  };

  // Aborted means the row unmounted; there is no state left to update.
  const settle = (controller: AbortController, done: () => void): void => {
    if (controller.signal.aborted) return;
    setPending(false);
    done();
  };

  const fail = (controller: AbortController, error: unknown): void => {
    if (controller.signal.aborted) return;
    setPending(false);
    setFailure(truncateActivityError(error instanceof Error ? error.message : String(error)));
  };

  const save = (): void => {
    if (pending) return;
    const form = buildActivityUpdateInput(values, card.record_id);
    if (!form.ok) {
      setInvalid(form.error);
      return;
    }
    const controller = begin();
    updateActivity(form.input, controller.signal).then(
      () =>
        settle(controller, () => {
          setMode('view');
          onRefresh();
        }),
      (error: unknown) => fail(controller, error),
    );
  };

  const remove = (): void => {
    if (pending) return;
    const controller = begin();
    deleteActivity(buildActivityDeleteInput(card.record_id), controller.signal).then(
      () =>
        settle(controller, () => {
          setMode('view');
          onRefresh();
        }),
      (error: unknown) => fail(controller, error),
    );
  };

  const updateTitle = (event: ChangeEvent<HTMLInputElement>): void => {
    const next = event.target.value;
    setValues((current) => ({ ...current, title: next }));
    setInvalid(undefined);
  };

  const updateCategory = (event: ChangeEvent<HTMLSelectElement>): void => {
    const next = event.target.value;
    setValues((current) => ({ ...current, category: next }));
    setInvalid(undefined);
  };

  const escapeCloses = (event: { key: string; stopPropagation: () => void }): void => {
    if (event.key !== 'Escape') return;
    event.stopPropagation();
    close();
  };

  const titleInvalid = invalid === 'activityTitleRequired' || invalid === 'activityTitleTooLong';
  const categoryInvalid = invalid === 'activityCategoryTooLong';
  const categoryColor =
    choices.find((choice) => choice.name === values.category)?.color_hex ??
    'var(--dsw-alias-label-tertiary)';

  return (
    <li className="dfp-event">
      <div className="dfp-event-time">
        {formatClock(card.start, panelLanguage(t))}
        <span className="dfp-event-duration">{formatDuration(card.duration_minutes)}</span>
      </div>
      <div className="dfp-event-body">
        {mode === 'view' && (
          <>
            <div className="dfp-event-head">
              <span className="dfp-event-title">{card.title === '' ? t('untitled') : card.title}</span>
              <span className="dfp-event-actions">
                <button
                  type="button"
                  className="dfp-event-action is-icon"
                  aria-label={`${t('quickLook')}: ${card.title === '' ? t('untitled') : card.title}`}
                  title={t('quickLook')}
                  onClick={() => setQuickOpen(true)}
                >
                  <svg width="12" height="12" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                    {PLAY_GLYPH}
                  </svg>
                </button>
                {editable && (
                  <>
                    <button type="button" className="dfp-event-action" onClick={openEdit}>
                      {t('activityEdit')}
                    </button>
                    <button type="button" className="dfp-event-action is-danger" onClick={openConfirm}>
                      {t('activityDelete')}
                    </button>
                  </>
                )}
              </span>
            </div>
            <span className="dfp-event-meta">
              {card.apps !== undefined && card.apps[0] !== undefined && (
                <AppBadge
                  domain={card.apps[0]}
                  color={color}
                  size={15}
                  className="dfp-event-badge"
                />
              )}
              <span className="dfp-dot" style={{ background: color }} />
              {card.category === '' ? t('uncategorized') : card.category}
              {card.subcategory !== undefined && card.subcategory !== '' && ` · ${card.subcategory}`}
              {card.apps !== undefined && card.apps.length > 0 && ` · ${card.apps.join(' · ')}`}
            </span>
            {card.summary !== '' && <p className="dfp-event-summary">{card.summary}</p>}
          </>
        )}
        {mode === 'edit' && (
          <form
            className="dfp-event-edit"
            noValidate
            onSubmit={(event) => {
              event.preventDefault();
              save();
            }}
            onKeyDown={escapeCloses}
          >
            <div className="dfp-event-edit-fields">
              <label className="dfp-event-field">
                <span className="dfp-event-label">{t('activityTitleField')}</span>
                <input
                  className="dfp-event-input"
                  type="text"
                  maxLength={ACTIVITY_TITLE_MAX}
                  value={values.title}
                  disabled={pending}
                  aria-invalid={titleInvalid}
                  onChange={updateTitle}
                />
              </label>
              <label className="dfp-event-field">
                <span className="dfp-event-label">
                  <span className="dfp-dot" style={{ background: categoryColor }} />
                  {t('activityCategoryField')}
                </span>
                <select
                  className="dfp-event-select"
                  value={values.category}
                  disabled={pending}
                  aria-invalid={categoryInvalid}
                  onChange={updateCategory}
                >
                  {values.category === '' && <option value="">{t('uncategorized')}</option>}
                  {choices.map((choice) => (
                    <option key={choice.name} value={choice.name}>
                      {choice.name}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            {invalid !== undefined && (
              <p className="dfp-event-error" role="alert">
                {activityFormErrorCopy(invalid, t)}
              </p>
            )}
            {failure !== '' && (
              <p className="dfp-event-error" role="alert">
                {t('activitySaveError')}: {failure}
              </p>
            )}
            <div className="dfp-event-edit-actions">
              <button type="submit" className="dfp-event-save" disabled={pending}>
                {pending ? t('activitySaving') : t('activitySave')}
              </button>
              <button type="button" className="dfp-event-action" disabled={pending} onClick={close}>
                {t('cancel')}
              </button>
            </div>
          </form>
        )}
        {mode === 'confirm' && (
          <div className="dfp-event-confirm" onKeyDown={escapeCloses}>
            <p className="dfp-event-confirm-text">{t('activityDeleteConfirm')}</p>
            {failure !== '' && (
              <p className="dfp-event-error" role="alert">
                {t('activityDeleteError')}: {failure}
              </p>
            )}
            <div className="dfp-event-confirm-actions">
              <button
                type="button"
                className="dfp-event-action is-confirm"
                disabled={pending}
                onClick={remove}
              >
                {pending ? t('activityDeleting') : t('activityDelete')}
              </button>
              <button type="button" className="dfp-event-action" disabled={pending} onClick={close}>
                {t('cancel')}
              </button>
            </div>
          </div>
        )}
      </div>
      {/* The overlay portals under `document.body`; it keeps the card row's own
        * state so opening it never touches the day's filter or refresh. */}
      {quickOpen && <QuickLook card={card} t={t} onClose={() => setQuickOpen(false)} />}
    </li>
  );
}

/**
 * Render one day.
 * @param props - the day, its load state, and the navigation callbacks.
 * @returns the day view.
 */
export function DayView(props: DayViewProps): ReactNode {
  const { day, phase, error, t, onBack, onPrev, onNext, onRefresh, onRetry } = props;
  const [filter, setFilter] = useState<string | undefined>(undefined);

  useEffect(() => {
    setFilter(undefined);
  }, [day?.date]);

  const colors = useMemo(() => {
    const map = new Map<string, string>();
    for (const category of day?.categories ?? []) map.set(category.name, category.color_hex);
    return map;
  }, [day]);

  const status: RingState = day === undefined ? 'no-data' : dayState(day);
  const cards = day === undefined ? [] : filter === undefined ? day.cards : day.cards.filter((card) => card.category === filter);
  // The day, month, and week routes all fill these; undefined means an older
  // payload predates the field, while null is a real "the user set no goal".
  const goal = day?.goal;
  const ratings = day?.ratings;

  return (
    <div className="dfp-view">
      <div className="dfp-day-head">
        {iconButton(BACK_ARROW, t('back'), onBack)}
        <div className="dfp-day-heading">
          <span className="dfp-day-title">{day === undefined ? t('loading') : longDate(day.date, t)}</span>
          {day !== undefined && (
            <span className="dfp-day-sub">
              {formatDuration(day.tracked_minutes)} {t('tracked')} ·{' '}
              {t(day.cards.length === 1 ? 'activitiesOne' : 'activities', { count: day.cards.length })}
            </span>
          )}
        </div>
        {iconButton(CHEVRON_LEFT, t('prevDay'), onPrev)}
        {iconButton(CHEVRON_RIGHT, t('nextDay'), onNext)}
        {iconButton(REFRESH_GLYPH, t('refresh'), onRefresh)}
      </div>

      {phase === 'loading' && day === undefined && <div className="dfp-state">{t('loading')}</div>}

      {phase === 'error' && day === undefined && (
        <div className="dfp-state">
          <span className="dfp-state-title">{t('error')}</span>
          <span>{error}</span>
          <button type="button" className="dfp-today-button" onClick={onRetry}>
            {t('retry')}
          </button>
        </div>
      )}

      {day !== undefined && (
        <>
          {error !== '' && (
            <div className="dfp-banner">
              <span>{error}</span>
              <button type="button" className="dfp-today-button" onClick={onRetry}>
                {t('retry')}
              </button>
            </div>
          )}

          {day.categories.length > 0 && (
            <div className="dfp-chips">
              {day.categories.map((category) => (
                <button
                  key={category.name}
                  type="button"
                  className={`dfp-chip${filter === category.name ? ' is-active' : ''}`}
                  aria-pressed={filter === category.name}
                  onClick={() => setFilter((current) => (current === category.name ? undefined : category.name))}
                >
                  <span className="dfp-dot" style={{ background: category.color_hex }} />
                  {category.name}
                  <span className="dfp-chip-meta">
                    {formatDuration(category.minutes)} · {formatShare(category.share)}
                  </span>
                </button>
              ))}
              {filter !== undefined && (
                <button type="button" className="dfp-chip dfp-chip-clear" onClick={() => setFilter(undefined)}>
                  {t('filterAll')}
                </button>
              )}
            </div>
          )}

          {/* One card covers both states: no goal offers Set goal, a saved goal Edit goal. */}
          <GoalCard key={day.date} date={day.date} goal={goal} categories={day.categories} t={t} onRefresh={onRefresh} />

          {ratings !== undefined && ratings.length > 0 && <RatingMarks ratings={ratings} t={t} />}

          {day.cards.length === 0 ? (
            <div className="dfp-state">
              <span className="dfp-state-title">{stateText(status, t)}</span>
              <span>{stateHint(status, t)}</span>
            </div>
          ) : cards.length === 0 ? (
            <div className="dfp-state">{t('filteredEmpty')}</div>
          ) : (
            <ul className="dfp-events">
              {cards.map((card) => (
                <CardRow
                  key={card.record_id}
                  card={card}
                  categories={day.categories}
                  color={colors.get(card.category) ?? 'var(--dsw-alias-label-tertiary)'}
                  editable={day.edits_enabled === true}
                  t={t}
                  onRefresh={onRefresh}
                />
              ))}
            </ul>
          )}

          {day.pending_batches > 0 && <p className="dfp-note">{t('pending', { count: day.pending_batches })}</p>}
        </>
      )}
    </div>
  );
}
