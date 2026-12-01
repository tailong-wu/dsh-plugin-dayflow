/**
 * The insights view: the journal's long tasks, review queue, memory claims,
 * reflections, and the generated day/week briefs on one page, shown inside the
 * single Dayflow panel.
 *
 * The host answers all five lists in one response, so the view has a single
 * load state and a single refresh: no section can be stale while another is
 * fresh. Every section is still optional — an empty journal shows one quiet
 * empty state instead of five.
 *
 * A compact capture line above the sections shows the native capture switches,
 * the macOS Screen Recording permission, today's frame count, and the persisted
 * pause flag. Phase 0 has no recorder yet, so the line reports the configured
 * state instead of implying that frames are being written. It also names the
 * active capture source — the Dayflow app's database or the owned native
 * journal — because that is the first question the cutover raises. The setup
 * card under the line covers three starts with one surface: a first run (no
 * Dayflow database, no owned journal, capture off), a pending migration (the
 * Dayflow app's database exists and one import must copy it into the owned
 * journal, switch the source, and turn capture on), and the analysis half that
 * still lacks its consent or model after setup began. The card lists the
 * settings that switch the setup on, links the setup notes, and carries the
 * one-write actions that ask the host to run the migration or turn capture or
 * analysis on; it adds no tab and no second entry point. When macOS reports the
 * Screen Recording permission as denied, the card turns amber, names the System
 * Settings path to allow it, links straight to that pane, and replaces its
 * capture action with a disabled label; the migration import stays reachable
 * because importing history does not read the screen, and the card says capture
 * starts once permission is allowed.
 *
 * Under it, a second read-only line reports the analysis worker: whether
 * analysis is enabled, what the consent gate is still waiting for, whether the
 * worker runs or idles, today's failures, and the call/token budget it spends.
 * When the day's token budget is spent the line turns amber and names that stop
 * instead of the normal running/idle state. When the host names the active
 * analysis model, the line also shows it quietly — the named entry's label, or
 * the effective provider/model pair, behind the consent destination word — and
 * adds no control for it. It is deliberately not a control surface — analysis
 * is switched on in the profile, and the panel keeps its one entry point and no
 * new buttons.
 *
 * A third, slimmer line under it reports the scheduled day/week close: the day
 * boundary time, the last stored day close and its status, the weekday the week
 * closes, and how many missed days a catch-up may close. Like the analysis line
 * it is read-only and carries no control; a failed or missing status degrades to
 * the quiet off tone instead of adding an error to a loaded journal.
 *
 * After those status lines, a compact Storage block reports what the plugin's
 * own frame directory is using — the frame count and size, days with frames,
 * the oldest and newest frame, the configured retention with its sweep
 * interval, the last sweep, today's native frame count, and the directory
 * path — and it is the one place the panel can delete frames, with an inline
 * confirmation instead of a browser dialog. The block is lazy: its read runs
 * only when the user opens or retries it, so neither the journal's load nor
 * the first-run probe pays for the directory walk. Its copy says what a
 * cleanup leaves alone (the journal's cards and observations, the Dayflow
 * app's recordings) and that analysis skips a frame that is gone; retention
 * itself stays a read-out that points at the Settings view, so this block adds
 * no second form and no third route.
 *
 * Tasks, memory claims, and today's reflection can also be added from the view
 * itself: a ToDo-style row at the bottom of each of those three sections writes
 * the owned journal directly and refreshes the page on success. Adding a task
 * then offers an optional history scan: the panel previews the recent days whose
 * activity matches the task and links only the days the user confirms, so the
 * create flow stays one step while the evidence stays the user's call.
 *
 * The review queue is the one surface where the user decides: every agent
 * proposal carries its kind's forward decision (Keep for a distillation or a
 * loop, Accept for an improvement or a task proposal), a plain discard, and a
 * restrained "don't suggest again" that asks for one inline confirmation before
 * hard-suppressing the item. A long task's linked days each carry an Unlink,
 * so a mis-scanned day can be detached without opening a second view; attaching
 * still happens only through the history scan's own Link button.
 *
 * The briefs are the view's one read-only list: each generated day or week brief
 * folds to a single row with its kind badge, title, and stored updated date, and
 * expands in place to the full body — the weekly brief's closing
 * "Memory health: …" paragraph included. The section adds no button, no second
 * view, and no entry point beyond pressing a row, and it never calls a model.
 *
 * After the briefs, a slimmer read-only Close history lists the recent
 * automation closes — the job, the day or week it works on, its localized
 * status, the attempt count when it was retried, the stored updated date, and a
 * one-line excerpt of a failure or skip reason. It is display-only and adds no
 * button, tab, or header entry of its own.
 * @module dsh-plugin-dayflow/client/insights
 */

import { useEffect, useState } from 'react';
import type { FormEvent, ReactNode } from 'react';

import type {
  PanelAutomationStatus,
  PanelBriefSummary,
  PanelCaptureStatus,
  PanelCloseSummary,
  PanelInsights,
  PanelReviewItem,
  PanelTaskScanResponse,
  PanelTaskSummary,
} from '../panel-contract.js';
import type { AnalysisStatusSummary, ReviewDecision } from './data.js';
import {
  addMemory,
  addReflection,
  addTask,
  enableNativeCapture,
  fetchAnalysisStatus,
  fetchAutomationStatus,
  fetchCaptureStatus,
  fetchStorage,
  linkTaskHistory,
  migrateToNative,
  postReviewDecision,
  postTaskDetach,
  pruneStorage,
  scanTaskHistory,
  setCapturePaused,
  setupAnalysis,
} from './data.js';
import type { StorageView } from './data.js';
import {
  formatClock,
  formatDayCount,
  formatDuration,
  formatFrameCount,
  formatShare,
  panelLanguage,
  shortDate,
  storageConfirmText,
  storageFramesText,
  storagePruneInput,
  storagePruneResultText,
  storageRecordingsText,
  storageSummaryText,
  storageTimestamp,
  weekdayLabels,
  weekRangeLabel,
} from './format.js';
import type { StoragePruneMode, StoragePruneTarget, StorageTotals, StorageWindows, Translate } from './format.js';
import {
  captureBlockedByPermission,
  needsAnalysisSetup,
  needsMigration,
  showSetupCard,
  SYSTEM_SETTINGS_SCREEN_RECORDING_URL,
} from './setup.js';
import type { Phase } from './types.js';

const REFRESH_GLYPH = (
  <path
    d="M13 8a5 5 0 1 1-1.6-3.7M13 2.5V5h-2.5"
    stroke="currentColor"
    strokeWidth="1.5"
    strokeLinecap="round"
    strokeLinejoin="round"
  />
);

/** Longest reflection line the list shows before shortening it. */
const REFLECTION_PREVIEW_CHARS = 140;

/** How many recent days the panel offers to scan after a task is added. */
const SCAN_DAY_COUNT = 14;

/** How many matching days the preview lists before it counts the rest. */
const SCAN_PREVIEW_ROWS = 5;

/** Longest setup-error detail the first-run card shows before shortening it. */
const FIRST_RUN_ERROR_PREVIEW_CHARS = 160;

/**
 * The setup notes the first-run guide links: the repository's README and the two
 * documents that name every field the guide mentions. The panel is read-only, so
 * these links are the only way out to the exact configuration reference.
 */
const FIRST_RUN_DOCS = [
  { key: 'firstRunReadme', href: 'https://github.com/tailong-wu/dsh-plugin-dayflow#readme' },
  {
    key: 'firstRunConfiguration',
    href: 'https://github.com/tailong-wu/dsh-plugin-dayflow/blob/main/docs/CONFIGURATION.md',
  },
  { key: 'firstRunProviders', href: 'https://github.com/tailong-wu/dsh-plugin-dayflow/blob/main/docs/PROVIDERS.md' },
] as const;

/** The capture backend the host resolved for this profile. */
type CaptureSource = 'dayflow' | 'owned';

/**
 * The capture status including the additive 0.11.x cutover fields.
 *
 * The fields stay optional while the host contract rolls them out: a host that
 * omits them renders the shipped line without a source, with the first-run
 * guide hidden, instead of failing. A host that declares them in full satisfies
 * this view as well, so the client reads both shapes. The migration fields work
 * the same way: an older host reports no `migration_needed`, so the replacement
 * card stays hidden and its import action is never guessed at.
 */
type CaptureStatusView = Omit<
  PanelCaptureStatus,
  | 'source'
  | 'dayflow_database_present'
  | 'first_run'
  | 'owned_journal_present'
  | 'owned_activity_count'
  | 'migration_needed'
> & {
  /** The active backend; absent on a host that predates the field. */
  source?: CaptureSource;
  /** Whether the Dayflow app's database exists on this Mac. */
  dayflow_database_present?: boolean;
  /** A first run: capture off, no Dayflow database, and no owned journal yet. */
  first_run?: boolean;
  /** Whether the plugin-owned journal exists yet. */
  owned_journal_present?: boolean;
  /** How many activities the owned journal already holds. */
  owned_activity_count?: number;
  /** A Dayflow database exists and the one-shot import into the owned journal is owed. */
  migration_needed?: boolean;
};

/** What the capture line shows when the host does not answer: capture off. */
const OFF_CAPTURE_STATUS: CaptureStatusView = {
  enabled: false,
  paused: false,
  permission: 'unknown',
  analysis_enabled: false,
  analysis_consent: 'none',
  frames_today: 0,
  source: 'dayflow',
  dayflow_database_present: false,
  first_run: false,
  migration_needed: false,
};

/**
 * What the analysis line shows when the host does not answer: analysis off.
 *
 * The budget fields are the shipped defaults, so a host that predates the
 * status route still renders the same quiet "off" line instead of a blank.
 */
const OFF_ANALYSIS_STATUS: AnalysisStatusSummary = {
  enabled: false,
  consent: 'none',
  intervalMinutes: 5,
  worker: 'stopped',
  queued: 0,
  running: 0,
  completed: 0,
  failed: 0,
  skipped: 0,
  callsToday: 0,
  maxCallsPerDay: 120,
  tokensToday: { input: 0, output: 0 },
  dailyTokenBudget: 200_000,
  tokenBudgetExhausted: false,
};

/**
 * What the close line shows when the host does not answer: automation off.
 *
 * A host without the route, or a failed read, still renders the same quiet grey
 * line the rest of the view uses, with no error text; the schedule fields are
 * the shipped defaults so the copy stays coherent.
 */
const OFF_AUTOMATION_STATUS: PanelAutomationStatus = {
  enabled: false,
  running: false,
  dailyAt: '04:00',
  weeklyOn: 'monday',
  catchUpDays: 2,
};

/** Where the optional history scan of a just-added task stands. */
type CaptureStage = 'ask' | 'scanning' | 'result' | 'linking';

/** The just-added task, the scan's preview, and the step the card is on. */
interface CaptureState {
  task: PanelTaskSummary;
  stage: CaptureStage;
  scan?: PanelTaskScanResponse['scan'];
  error?: string;
}

/** Props the panel body passes to the insights view. */
export interface InsightsPanelProps {
  /** Reads the journal's insights from the host. */
  loadInsights: (signal?: AbortSignal) => Promise<PanelInsights>;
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

/**
 * Make a failed add readable in the row that raised it, without a dialog.
 * @param cause - the rejected write.
 * @param t - the bound translator.
 * @returns the message the row shows.
 */
function addFailureMessage(cause: unknown, t: Translate): string {
  const message = rawMessage(cause).trim();
  if (message === '') return t('addItemFailed');
  return humanize(message, t);
}

/**
 * Make a failed decision or unlink readable in the row that raised it.
 *
 * The row keeps its buttons, so the message names the action and then the
 * transport or server detail; an empty failure falls back to the action copy
 * rather than an empty line.
 * @param cause - the rejected write.
 * @param action - the localized action that failed.
 * @param t - the bound translator.
 * @returns the message the row shows.
 */
function actionFailureMessage(cause: unknown, action: string, t: Translate): string {
  const detail = humanize(rawMessage(cause).trim(), t);
  return detail === '' ? action : `${action} · ${detail}`;
}

/**
 * The two decisions a review item's kind allows.
 *
 * The store decides distillations and loops with keep/discard and improvements
 * and task proposals with accept/reject; the panel's forward button is the
 * positive one, and both the plain discard and the permanent "don't suggest
 * again" use the negative one.
 * @param kind - the review item's kind.
 * @returns the positive and the negative decision for that kind.
 */
function reviewDecisions(kind: string): { forward: ReviewDecision; negative: ReviewDecision; forwardLabel: 'keep' | 'accept' } {
  return kind === 'distillation' || kind === 'loop'
    ? { forward: 'keep', negative: 'discard', forwardLabel: 'keep' }
    : { forward: 'accept', negative: 'reject', forwardLabel: 'accept' };
}

/**
 * Shorten a call or token count for the status line's budget summary.
 *
 * The line sits on one compact row, so 200000 reads as "200k" and 1200000 as
 * "1.2M"; the raw number stays in the tooltip-free budget read, never invented.
 * @param value - the count to shorten.
 * @returns the compact label, or "0" for a missing or negative count.
 */
function compactCount(value: number): string {
  if (!Number.isFinite(value) || value <= 0) return '0';
  if (value < 1_000) return String(Math.round(value));
  if (value < 1_000_000) {
    const thousands = value / 1_000;
    return thousands >= 100 ? `${Math.round(thousands)}k` : `${Math.round(thousands * 10) / 10}k`;
  }
  return `${Math.round((value / 1_000_000) * 10) / 10}M`;
}

/** The first non-empty line of a reflection body, shortened for the list. */
function firstLine(body: string): string {
  const line = body
    .split(/\r?\n/)
    .map((entry) => entry.trim())
    .find((entry) => entry !== '');
  if (line === undefined) return '';
  return line.length > REFLECTION_PREVIEW_CHARS ? `${line.slice(0, REFLECTION_PREVIEW_CHARS).trimEnd()}…` : line;
}

/** Whether the journal holds nothing to show at all. */
function isBlank(data: PanelInsights): boolean {
  return (
    data.tasks.length === 0 &&
    data.review.length === 0 &&
    data.memory.length === 0 &&
    data.reflections.length === 0 &&
    data.briefs.length === 0 &&
    data.closes.length === 0
  );
}

/**
 * The stored brief `updated_at` as the short date the journal shows.
 *
 * The store keeps SQLite `CURRENT_TIMESTAMP` text (`YYYY-MM-DD HH:MM:SS`) and
 * an importer may write an ISO instant; both start with the stored day, which
 * is what the row shows. A value with no leading day passes through unchanged
 * rather than being guessed at.
 * @param updatedAt - the stored timestamp.
 * @param t - the bound translator.
 * @returns the short local date, or the raw value when unreadable.
 */
function briefDate(updatedAt: string, t: Translate): string {
  const match = /^(\d{4}-\d{2}-\d{2})/.exec(updatedAt);
  return match === null ? updatedAt : shortDate(match[0], t);
}

/**
 * The Sunday key of the week whose Monday is `monday`.
 *
 * The host stores a week close against its Monday only; the row shows the whole
 * week through {@link weekRangeLabel}, which needs the Sunday as well. A value
 * without a leading day passes through unchanged rather than being guessed at.
 * @param monday - the stored Monday day key.
 * @returns the Sunday day key, or the input when it is not a day key.
 */
function weekEndOf(monday: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(monday);
  if (match === null) return monday;
  const start = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]), 12);
  const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 6, 12);
  const month = String(end.getMonth() + 1).padStart(2, '0');
  const day = String(end.getDate()).padStart(2, '0');
  return `${end.getFullYear()}-${month}-${day}`;
}

/** The dot that separates two facts on one row. */
function Sep(): ReactNode {
  return (
    <span className="dfp-insights-sep" aria-hidden="true">
      ·
    </span>
  );
}

/**
 * One ToDo-style inline add row: a text input and an Add button.
 *
 * The row owns its draft, its busy flag, and its inline error, so a failed add
 * never disturbs the rest of the view. The parent's `onAdd` performs the write
 * and refreshes the page on success; Enter and the button both submit the form.
 * @param props - the placeholder, the button label, the translator, and the writer.
 * @returns the row, with its error line underneath when a write failed.
 */
function AddRow(props: {
  placeholder: string;
  action: string;
  t: Translate;
  onAdd: (text: string) => Promise<unknown>;
}): ReactNode {
  const { placeholder, action, t, onAdd } = props;
  const [text, setText] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const submit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    const value = text.trim();
    if (value === '' || saving) return;
    setSaving(true);
    setError('');
    void onAdd(value).then(
      () => {
        setSaving(false);
        setText('');
      },
      (cause: unknown) => {
        setSaving(false);
        setError(addFailureMessage(cause, t));
      },
    );
  };

  return (
    <>
      <form className="dfp-insights-add" onSubmit={submit}>
        <input
          type="text"
          className="dfp-insights-add-input"
          value={text}
          placeholder={placeholder}
          aria-label={placeholder}
          disabled={saving}
          onChange={(event) => setText(event.target.value)}
        />
        <button type="submit" className="dfp-insights-add-button" disabled={saving || text.trim() === ''}>
          {saving ? t('addItemSaving') : action}
        </button>
      </form>
      {error !== '' && <p className="dfp-insights-add-error">{error}</p>}
    </>
  );
}

/**
 * One still-open review item with the decisions its kind allows.
 *
 * The row owns its inline confirmation, its busy flag, and its error line, so a
 * failed decision never disturbs the rest of the queue. "Don't suggest again"
 * swaps the action row for one confirm/cancel question — no browser dialog —
 * and only the confirmed write carries `forever`, which hard-suppresses the
 * item for good.
 * @param props - the item, the translator, and the parent's writer.
 * @returns the item row in its decision state.
 */
function ReviewRow(props: {
  item: PanelReviewItem;
  t: Translate;
  onDecide: (item: PanelReviewItem, decision: ReviewDecision, forever: boolean) => Promise<void>;
}): ReactNode {
  const { item, t, onDecide } = props;
  const { forward, negative, forwardLabel } = reviewDecisions(item.kind);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const run = (decision: ReviewDecision, forever: boolean): void => {
    if (busy) return;
    setBusy(true);
    setError('');
    void onDecide(item, decision, forever).then(
      () => {
        // The parent removes the item and refreshes, so this row unmounts; the
        // state reset only matters when a slow refresh keeps it mounted.
        setBusy(false);
        setConfirming(false);
      },
      (cause: unknown) => {
        setBusy(false);
        setError(actionFailureMessage(cause, t('actionFailed'), t));
      },
    );
  };

  return (
    <li className="dfp-insights-row">
      <div className="dfp-insights-row-head">
        <span className={`dfp-insights-badge is-${item.kind}`}>{item.kind}</span>
        <span className="dfp-insights-row-title">{item.title}</span>
      </div>
      <div className="dfp-insights-meta">
        <span>
          {t('confidenceLabel')} {formatShare(item.confidence)}
        </span>
        {item.source_day !== undefined && item.source_day !== '' && (
          <>
            <Sep />
            <span className="dfp-insights-date">{shortDate(item.source_day, t)}</span>
          </>
        )}
      </div>
      {confirming ? (
        <div className="dfp-insights-confirm">
          <span className="dfp-insights-confirm-text">{t('foreverConfirm')}</span>
          <button
            type="button"
            className="dfp-insights-action is-confirm"
            disabled={busy}
            onClick={() => run(negative, true)}
          >
            {busy ? t('working') : t('confirm')}
          </button>
          <button
            type="button"
            className="dfp-insights-action"
            disabled={busy}
            onClick={() => {
              setConfirming(false);
              setError('');
            }}
          >
            {t('cancel')}
          </button>
        </div>
      ) : (
        <div className="dfp-insights-actions">
          <button
            type="button"
            className="dfp-insights-action is-primary"
            disabled={busy}
            onClick={() => run(forward, false)}
          >
            {t(forwardLabel)}
          </button>
          <button type="button" className="dfp-insights-action" disabled={busy} onClick={() => run(negative, false)}>
            {t('discard')}
          </button>
          <button
            type="button"
            className="dfp-insights-action is-danger"
            disabled={busy}
            onClick={() => {
              setConfirming(true);
              setError('');
            }}
          >
            {t('dontSuggestAgain')}
          </button>
          {busy && <span className="dfp-insights-working">{t('working')}</span>}
        </div>
      )}
      {error !== '' && (
        <p className="dfp-insights-action-error" role="status">
          {error}
        </p>
      )}
    </li>
  );
}

/**
 * The days a long task already carries, each with its Unlink.
 *
 * The chips come from the insights payload's per-task session list, so a day
 * that was linked by the history scan (or by an agent) can be detached later
 * from the task itself. Unlinking only says "this day should not count": the
 * activities behind it are untouched.
 * @param props - the task, the in-flight key, the inline error, the translator, and the writer.
 * @returns the session row, or nothing when the task carries no day.
 */
function TaskSessions(props: {
  task: PanelTaskSummary;
  unlinking: string | undefined;
  error: string;
  t: Translate;
  onUnlink: (task: PanelTaskSummary, day: string) => void;
}): ReactNode {
  const { task, unlinking, error, t, onUnlink } = props;
  const sessions = task.sessions ?? [];
  if (sessions.length === 0) return null;
  return (
    <>
      <div className="dfp-insights-sessions">
        <span>{t('sessionsLabel')}</span>
        {sessions.map((session) => {
          const key = `${task.id}:${session.day}`;
          const busy = unlinking === key;
          const date = shortDate(session.day, t);
          return (
            <span key={session.day} className="dfp-insights-session">
              <span className="dfp-insights-date">{date}</span>
              <button
                type="button"
                className="dfp-insights-session-unlink"
                aria-label={t('unlinkDay', { date })}
                title={t('unlinkDay', { date })}
                disabled={unlinking !== undefined}
                onClick={() => onUnlink(task, session.day)}
              >
                {busy ? t('working') : t('unlink')}
              </button>
            </span>
          );
        })}
      </div>
      {error !== '' && (
        <p className="dfp-insights-session-error" role="status">
          {error}
        </p>
      )}
    </>
  );
}

/**
 * One generated brief in the read-only Briefs list, expanding in place.
 *
 * The head is a real button, so Enter and Space toggle the row with no custom
 * key handling, while `aria-expanded` and `aria-controls` expose the state and
 * the body it governs. The body itself stays in the DOM so that control always
 * names a real element, and is folded with `hidden` while the row is closed. It
 * is the stored text verbatim and never truncated: a weekly brief's closing
 * "Memory health: …" digest is the final paragraph the user reads here. The row
 * owns its open flag, so folding one brief never moves another.
 * @param props - the brief and the translator.
 * @returns the row, with its body underneath while it is open.
 */
function BriefRow(props: { brief: PanelBriefSummary; t: Translate }): ReactNode {
  const { brief, t } = props;
  const [open, setOpen] = useState(false);
  const bodyId = `dfp-brief-body-${brief.kind}-${brief.period_key}`;
  const week = brief.kind === 'week';
  const updated = briefDate(brief.updated_at, t);
  const toggleLabel = open
    ? t('briefCollapse', { title: brief.title })
    : t('briefExpand', { title: brief.title });
  const body = brief.body.trim() === '' ? t('untitled') : brief.body;

  return (
    <li className="dfp-insights-row dfp-brief">
      <button
        type="button"
        className="dfp-brief-head"
        aria-expanded={open}
        aria-controls={bodyId}
        aria-label={toggleLabel}
        title={toggleLabel}
        onClick={() => setOpen((value) => !value)}
      >
        <span className={`dfp-insights-badge is-${week ? 'week' : 'day'}`}>
          {week ? t('briefWeekBadge') : t('briefDayBadge')}
        </span>
        <span className="dfp-insights-row-title">{brief.title}</span>
        <span className="dfp-insights-date" title={t('briefUpdated', { date: updated })}>
          {updated}
        </span>
        <span className={`dfp-brief-chevron${open ? ' is-open' : ''}`} aria-hidden="true" />
      </button>
      <div className="dfp-brief-body" id={bodyId} hidden={!open}>
        <p className="dfp-brief-text">{body}</p>
      </div>
    </li>
  );
}

/**
 * The localized badge for one close job.
 * @param job - the stored job name.
 * @param t - the bound translator.
 * @returns `Day close`, `Week close`, `Lint`, or the raw name for a future job.
 */
function closeJobLabel(job: PanelCloseSummary['job'], t: Translate): string {
  switch (job) {
    case 'day_close':
      return t('closeDay');
    case 'week_close':
      return t('closeWeek');
    case 'lint':
      return t('closeLint');
    default:
      return job;
  }
}

/**
 * The localized word for one close status.
 * @param status - the stored run status.
 * @param t - the bound translator.
 * @returns the localized status, or the raw value for a future status.
 */
function closeStatusLabel(status: PanelCloseSummary['status'], t: Translate): string {
  switch (status) {
    case 'pending':
      return t('closeStatusPending');
    case 'running':
      return t('closeStatusRunning');
    case 'complete':
      return t('closeStatusComplete');
    case 'failed':
      return t('closeStatusFailed');
    case 'skipped':
      return t('closeStatusSkipped');
    default:
      return status;
  }
}

/**
 * One close in the read-only Close history list.
 *
 * The row is display-only: a job badge, the day the close works on (a week close
 * shows its whole week), a localized status word, the attempt count when the
 * close was retried, and the stored updated date. A stored error or skip reason
 * folds to one truncated line whose title and label carry the full message, so a
 * long failure never breaks the narrow sidebar. Failed and skipped rows tint the
 * status word amber instead of adding a banner; the row itself stays flat.
 * @param props - the close and the translator.
 * @returns the row, with its one-line error underneath when the host stored one.
 */
function CloseHistoryRow(props: { close: PanelCloseSummary; t: Translate }): ReactNode {
  const { close, t } = props;
  const week = close.job === 'week_close';
  const day = week ? weekRangeLabel(close.day, weekEndOf(close.day), t) : shortDate(close.day, t);
  const updated = briefDate(close.updated_at, t);
  const error = close.error?.trim() ?? '';

  return (
    <li className={`dfp-close-row is-${close.status}`}>
      <div className="dfp-close-head">
        <span className="dfp-close-job">{closeJobLabel(close.job, t)}</span>
        <span className="dfp-close-day">{day}</span>
        <span className={`dfp-close-status is-${close.status}`}>{closeStatusLabel(close.status, t)}</span>
        {close.attempts > 1 && <span className="dfp-close-attempts">{t('closeAttempts', { count: close.attempts })}</span>}
        <span className="dfp-insights-date dfp-close-updated" title={t('closeUpdated', { date: updated })}>
          {updated}
        </span>
      </div>
      {error !== '' && (
        <p
          className="dfp-close-error"
          title={t('closeError', { message: error })}
          aria-label={t('closeError', { message: error })}
        >
          {error}
        </p>
      )}
    </li>
  );
}

/**
 * One titled block with its count, its own empty message, its rows, and an
 * optional add row that stays reachable even when the block is empty.
 * @param props - the block's title, item count, empty copy, rows, and add row.
 * @returns the section.
 */
function Section(props: {
  tone: 'tasks' | 'review' | 'memory' | 'reflections' | 'briefs' | 'closes';
  title: string;
  count: number;
  empty: string;
  add?: ReactNode;
  children: ReactNode;
}): ReactNode {
  const { tone, title, count, empty, add, children } = props;
  return (
    <section className={`dfp-insights-section is-${tone}`}>
      <div className="dfp-insights-section-head">
        <span className="dfp-insights-dot" aria-hidden="true" />
        <span className="dfp-insights-section-title">{title}</span>
        <span className="dfp-insights-count">{count}</span>
      </div>
      {count === 0 ? <p className="dfp-insights-empty">{empty}</p> : children}
      {add}
    </section>
  );
}

/**
 * The compact capture status line above the journal sections.
 *
 * Phase 0 has no recorder yet, so the line is deliberately a status strip, not
 * a control panel: it shows whether capture is configured on, what macOS says
 * about Screen Recording, which source is active, how many frames today already
 * holds, and the pause flag. Pause/Resume writes that one flag through the host;
 * the line rereads the answer so the dot and the button can never disagree.
 * @param props - the status, the busy flag, an inline error, the translator, and the toggle.
 * @returns the line in its current tone.
 */
function CaptureLine(props: {
  status: CaptureStatusView;
  busy: boolean;
  error: string;
  t: Translate;
  onToggle: () => void;
}): ReactNode {
  const { status, busy, error, t, onToggle } = props;
  const denied = status.permission === 'denied';
  const tone = !status.enabled ? 'is-off' : denied || status.paused ? 'is-warn' : 'is-on';
  const headline = !status.enabled
    ? t('captureOff')
    : denied
      ? t('capturePermission')
      : status.paused
        ? t('capturePaused')
        : t('captureRecording');
  // The active source is the cutover's first question — "which journal is this
  // panel reading?" — so the line always names it. It is context, not a warning:
  // it keeps the quiet copy tone and adds no control. A host that predates the
  // field shows no source rather than guessing one.
  const sourceLabel =
    status.source === undefined
      ? ''
      : status.source === 'owned'
        ? t('captureSourceOwned')
        : t('captureSourceDayflow');

  return (
    <div className={`dfp-capture-line ${tone}`} role="status">
      <span className="dfp-capture-dot" aria-hidden="true" />
      <span className="dfp-capture-copy">
        <span className="dfp-capture-state">{headline}</span>
        {sourceLabel !== '' && (
          <>
            <Sep />
            <span className="dfp-capture-source">{t('captureSource', { source: sourceLabel })}</span>
          </>
        )}
        {status.enabled && !denied && !status.paused && (
          <>
            <Sep />
            <span className="dfp-capture-hint">{t('capturePending')}</span>
          </>
        )}
      </span>
      <span className="dfp-capture-side">
        {status.enabled && !denied ? (
          <>
            <span className="dfp-capture-frames">{t('captureToday', { frames: status.frames_today })}</span>
            <button type="button" className="dfp-capture-button" onClick={onToggle} disabled={busy}>
              {status.paused ? t('captureResume') : t('capturePause')}
            </button>
          </>
        ) : (
          <span className="dfp-capture-off-hint">{denied ? t('capturePermissionHint') : t('captureOffHint')}</span>
        )}
      </span>
      {error !== '' && (
        <span className="dfp-capture-error" role="status">
          {error}
        </span>
      )}
    </div>
  );
}

/**
 * Shorten one setup failure to the card's single retry line.
 *
 * A host bridge error can name a whole config command; one truncated line keeps
 * the card narrow while the button stays for a retry.
 * @param failure - the full action sentence.
 * @returns the line the card renders.
 */
function firstRunFailureText(failure: string): string {
  return failure.length > FIRST_RUN_ERROR_PREVIEW_CHARS
    ? `${failure.slice(0, FIRST_RUN_ERROR_PREVIEW_CHARS - 1)}…`
    : failure;
}

/**
 * Total rows the migration answer reports as imported.
 *
 * The host answers the importer's per-entity counts, and the card shows one
 * total instead of the whole table. Anything but finite positive numbers is
 * ignored, so a host that omits the field — or a future payload shape — renders
 * "Imported 0 rows" rather than `NaN` or a raw object.
 * @param imported - the answer's per-entity counts, unvalidated.
 * @returns the summed row count, never negative.
 */
function importedRowCount(imported: unknown): number {
  if (typeof imported !== 'object' || imported === null) return 0;
  let total = 0;
  for (const value of Object.values(imported as Record<string, unknown>)) {
    if (typeof value === 'number' && Number.isFinite(value) && value > 0) total += value;
  }
  return total;
}

/**
 * The setup guide under the capture line.
 *
 * One card covers three starts. It stays visible while the host reports
 * `first_run` — no Dayflow database, no owned journal, and capture still off —
 * and it stays visible after the capture action too, while analysis has neither
 * a consent nor a model. Enabling capture clears the host's first-run flag on
 * the next start, so without the second condition the card would vanish with
 * the analysis action still unclicked; the two-step install would break in the
 * middle.
 *
 * A machine that already runs the Dayflow app is the third start: the host
 * reports `migration_needed` while the app's database exists, the owned journal
 * holds nothing yet, and native capture is still off. The card then becomes the
 * replacement card — its title names the replacement, its body names the
 * one-shot import (read the Dayflow database, copy its history into the owned
 * journal, switch the source, turn native capture on, roughly 8 to 15 seconds,
 * once), and its only action runs that import. The capture and analysis actions
 * are withheld during the migration because the import already switches capture
 * on and the analysis step only becomes reachable after the restart. The action
 * shows a pending state for the seconds the synchronous import takes, reports
 * how many rows arrived on success, asks for a panel reload because the plugin
 * restarts, and leaves the button in place after a failure so a retry needs no
 * navigation.
 *
 * It names what switches the setup on: the macOS Screen Recording permission,
 * `capture.enabled`, the analysis consent with its provider and model, and the
 * automatic switch of the source to the owned journal once no Dayflow database
 * is present. Each one-write action asks the host to write its own switch: the
 * capture action sets `capture.enabled` for this profile, the migration action
 * runs the import plus that same cutover, and the analysis action, under it,
 * turns analysis on by writing `analysis.consent: cloud` plus the DSH default
 * provider/model. An action whose step is already done is not rendered — capture
 * hides once `capture.enabled` is on, analysis hides once its consent and model
 * are configured, and the migration action hides once the host reports the
 * import is done — so the second state of the card offers only the step that is
 * left. With capture already on, the title and body name that remaining step;
 * otherwise they keep the full first-run copy. The other settings stay manual
 * profile edits, and the card still adds no tab, header, or second view. Each
 * button disables itself while its write is in flight, reports the restart on
 * success, and shows a short truncated reason on failure; the analysis
 * disclosure names exactly what would leave this Mac (text-only window
 * metadata) and where it goes (the default model).
 *
 * The card also reads the macOS Screen Recording permission. When it is denied,
 * the capture switch is not something the user can usefully turn on yet, so the
 * card turns amber, adds the System Settings path to allow it, and swaps the
 * capture action for its disabled blocked label; the warning also links the
 * path's deep link so one click opens the Screen Recording pane, and a browser
 * that ignores the scheme loses nothing because the copy still names the path.
 * The migration import stays but its card says capture begins after the
 * permission is allowed. A granted permission, or an unknown one the host could
 * not probe, renders the shipped card unchanged.
 * @param props - the translator, whether capture is already on, whether the analysis step is configured, whether the Dayflow database still needs importing, and the macOS Screen Recording permission.
 * @returns the guide card.
 */
function FirstRunGuide(props: {
  t: Translate;
  captureEnabled: boolean;
  analysisConfigured: boolean;
  migrationNeeded: boolean;
  permission: PanelCaptureStatus['permission'];
}): ReactNode {
  const { t, captureEnabled, analysisConfigured, migrationNeeded, permission } = props;
  // macOS may report Screen Recording as denied even though the profile's
  // capture switch can be written: the button would appear to work but record
  // nothing, so the card warns and withholds that one action. The migration
  // import is unaffected — it reads the Dayflow database, not the screen.
  const captureBlocked = captureBlockedByPermission(permission);
  const [state, setState] = useState<'idle' | 'pending' | 'done'>('idle');
  const [error, setError] = useState('');
  const [analysisState, setAnalysisState] = useState<'idle' | 'pending' | 'done'>('idle');
  const [analysisError, setAnalysisError] = useState('');
  const [migrationState, setMigrationState] = useState<'idle' | 'pending' | 'done'>('idle');
  const [migrationError, setMigrationError] = useState('');
  const [migrationRows, setMigrationRows] = useState(0);

  // The host owns the profile write: the panel sends the one request and only
  // reports what came back. A failure keeps the button so the user can retry.
  // A denied permission is the one state where there is no write to send: the
  // switch would be written but macOS would record nothing.
  const startCapture = (): void => {
    if (captureBlocked || state !== 'idle') return;
    setState('pending');
    setError('');
    void enableNativeCapture().then(
      () => setState('done'),
      (cause: unknown) => {
        setState('idle');
        setError(firstRunFailureText(actionFailureMessage(cause, t('firstRunEnableFailed'), t)));
      },
    );
  };

  // The analysis write is the capture write's sibling: one request, the host
  // owns the profile edit, and the answer only says the plugin restarts. The
  // card offers `cloud` only; a local model stays a manual profile edit.
  const startAnalysis = (): void => {
    if (analysisState !== 'idle') return;
    setAnalysisState('pending');
    setAnalysisError('');
    void setupAnalysis({ consent: 'cloud' }).then(
      () => setAnalysisState('done'),
      (cause: unknown) => {
        setAnalysisState('idle');
        setAnalysisError(firstRunFailureText(actionFailureMessage(cause, t('firstRunAnalysisEnableFailed'), t)));
      },
    );
  };

  // The migration write is the existing-Dayflow user's one action: the host
  // imports the app's database into the owned journal, writes the owned source
  // plus capture.enabled: true, and restarts. The card reports the imported
  // total; a failure keeps the button so the import can be retried, and a retry
  // is safe because the import is additive and idempotent.
  const startMigration = (): void => {
    if (migrationState !== 'idle') return;
    setMigrationState('pending');
    setMigrationError('');
    void migrateToNative().then(
      (answer) => {
        setMigrationState('done');
        setMigrationRows(importedRowCount(answer.imported));
      },
      (cause: unknown) => {
        setMigrationState('idle');
        setMigrationError(firstRunFailureText(actionFailureMessage(cause, t('migrationFailed'), t)));
      },
    );
  };

  const title = migrationNeeded
    ? t('migrationTitle')
    : captureEnabled
      ? t('firstRunAnalysisOnlyTitle')
      : t('firstRunTitle');
  const body = migrationNeeded
    ? t('migrationBody')
    : captureEnabled
      ? t('firstRunAnalysisOnlyBody')
      : t('firstRunBody');

  return (
    <section
      className={`dfp-first-run${captureBlocked ? ' is-blocked' : ''}`}
      aria-labelledby="dfp-first-run-title"
    >
      <p className="dfp-first-run-title" id="dfp-first-run-title">
        {title}
      </p>
      <p className="dfp-first-run-body">{body}</p>
      {captureBlocked && (
        <div className="dfp-first-run-warning" role="alert">
          <p className="dfp-first-run-warning-title">{t('firstRunPermissionTitle')}</p>
          <p className="dfp-first-run-warning-body">{t('firstRunPermissionBody')}</p>
          <a
            className="dfp-first-run-warning-link"
            href={SYSTEM_SETTINGS_SCREEN_RECORDING_URL}
            target="_blank"
            rel="noreferrer"
          >
            {t('firstRunOpenSettings')}
          </a>
          {migrationNeeded && (
            <p className="dfp-first-run-warning-body">{t('migrationPermissionNote')}</p>
          )}
        </div>
      )}
      {!migrationNeeded && (
        <ol className="dfp-first-run-steps">
          <li className="dfp-first-run-step">{t('firstRunStepPermission')}</li>
          <li className="dfp-first-run-step">{t('firstRunStepCapture')}</li>
          <li className="dfp-first-run-step">{t('firstRunStepConsent')}</li>
          <li className="dfp-first-run-step">{t('firstRunStepSource')}</li>
        </ol>
      )}
      {migrationNeeded && (
        <div className="dfp-first-run-actions">
          {migrationState === 'done' ? (
            <>
              <p className="dfp-first-run-result" role="status">
                {t('migrationImported', { rows: migrationRows })}
              </p>
              <p className="dfp-first-run-body">{t('migrationRestart')}</p>
            </>
          ) : (
            <button
              type="button"
              className="dfp-first-run-action"
              onClick={startMigration}
              disabled={migrationState === 'pending'}
            >
              {migrationState === 'pending' ? t('migrationImporting') : t('migrationAction')}
            </button>
          )}
          {migrationError !== '' && (
            <p className="dfp-first-run-error" role="status">
              {migrationError}
            </p>
          )}
        </div>
      )}
      {!captureEnabled && !migrationNeeded && (
        <div className="dfp-first-run-actions">
          {state === 'done' ? (
            <p className="dfp-first-run-result" role="status">
              {t('firstRunEnabled')}
            </p>
          ) : captureBlocked ? (
            // The action stays on screen so the card does not silently lose its
            // step, but it is disabled and says why: the permission, not the
            // profile switch, is what has to change first.
            <button type="button" className="dfp-first-run-action" disabled>
              {t('firstRunPermissionButton')}
            </button>
          ) : (
            <button type="button" className="dfp-first-run-action" onClick={startCapture} disabled={state === 'pending'}>
              {state === 'pending' ? t('firstRunEnabling') : t('firstRunStartCapture')}
            </button>
          )}
          {error !== '' && (
            <p className="dfp-first-run-error" role="status">
              {error}
            </p>
          )}
        </div>
      )}
      {!analysisConfigured && !migrationNeeded && (
        <>
          <p className="dfp-first-run-body">{t('firstRunAnalysisNote')}</p>
          <div className="dfp-first-run-actions">
            {analysisState === 'done' ? (
              <p className="dfp-first-run-result" role="status">
                {t('firstRunAnalysisEnabled')}
              </p>
            ) : (
              <button
                type="button"
                className="dfp-first-run-action"
                onClick={startAnalysis}
                disabled={analysisState === 'pending'}
              >
                {analysisState === 'pending' ? t('firstRunAnalysisEnabling') : t('firstRunAnalysisStart')}
              </button>
            )}
            {analysisError !== '' && (
              <p className="dfp-first-run-error" role="status">
                {analysisError}
              </p>
            )}
          </div>
        </>
      )}
      <p className="dfp-first-run-docs">
        <span>{t('firstRunDocsHint')}</span>
        {FIRST_RUN_DOCS.map((doc) => (
          <a key={doc.key} className="dfp-first-run-link" href={doc.href} target="_blank" rel="noreferrer">
            {t(doc.key)}
          </a>
        ))}
      </p>
      {!migrationNeeded && <p className="dfp-first-run-footnote">{t('firstRunFootnote')}</p>}
    </section>
  );
}

/**
 * The one state the analysis line reports, and the tone it draws.
 *
 * The order is the contract: disabled first, then a consent-gate block with its
 * precise reason, then the day's spent token budget, then a stopped worker, and
 * only then the running/idle split. A reason wins over "stopped" because it is
 * the one thing the user can unblock in the profile; the budget wins over the
 * running/idle split because the worker is fine — the day has simply spent what
 * it may spend. A failure count never changes the state, it sits beside it.
 */
interface AnalysisView {
  /** The dot and background tone. */
  tone: 'is-on' | 'is-warn' | 'is-off';
  /** The short state copy. */
  state: string;
  /** The quiet next-step hint, when the line has one. */
  hint?: string;
}

/**
 * Choose the line's state from the host's analysis status.
 * @param status - the analysis status, as the route answered it.
 * @param t - the bound translator.
 * @returns the tone, state copy, and optional hint.
 */
function analysisView(status: AnalysisStatusSummary, t: Translate): AnalysisView {
  if (!status.enabled) {
    return { tone: 'is-off', state: t('analysisOff'), hint: t('analysisOffHint') };
  }
  if (status.reason !== undefined && status.reason !== '') {
    switch (status.reason) {
      case 'consent:none':
        return { tone: 'is-warn', state: t('analysisWaitingConsent'), hint: t('analysisWaitingConsentHint') };
      case 'provider-unset':
        return { tone: 'is-warn', state: t('analysisNeedsProvider'), hint: t('analysisNeedsConfigHint') };
      case 'model-unset':
        return { tone: 'is-warn', state: t('analysisNeedsModel'), hint: t('analysisNeedsConfigHint') };
      case 'consent:provider-not-local':
        return {
          tone: 'is-warn',
          state: t('analysisProviderNotLocal'),
          hint: t('analysisProviderNotLocalHint'),
        };
      case 'paused':
        return { tone: 'is-warn', state: t('analysisPaused'), hint: t('analysisPausedHint') };
      default:
        return { tone: 'is-warn', state: t('analysisNeedsConfig'), hint: t('analysisNeedsConfigHint') };
    }
  }
  // A host may report the consent without a reason (e.g. the status was built
  // without a consent decision); consent none is still the same wait for the
  // user, so it reads the same.
  if (status.consent === 'none') {
    return { tone: 'is-warn', state: t('analysisWaitingConsent'), hint: t('analysisWaitingConsentHint') };
  }
  // The token budget is a per-day hard stop that leaves the worker healthy: the
  // day's calls are spent, so the line says why nothing new is being analysed
  // instead of drawing the normal idle tone.
  if (status.tokenBudgetExhausted) {
    return { tone: 'is-warn', state: t('analysisTokenBudget'), hint: t('analysisTokenBudgetHint') };
  }
  if (status.worker !== 'running') {
    return { tone: 'is-off', state: t('analysisWorkerStopped'), hint: t('analysisWorkerStoppedHint') };
  }
  if (status.queued + status.running > 0) return { tone: 'is-on', state: t('analysisRunning') };
  return { tone: 'is-on', state: t('analysisIdle') };
}

/**
 * The active model named on the analysis line.
 *
 * A named entry shows its label; the legacy single pair, or an entry without a
 * label, shows its effective `provider/model` pair. The host omits the summary
 * while no complete pair is configured, and an incomplete one names nothing
 * rather than rendering a stray separator or a bare slash.
 * @param status - the analysis status, including the optional model summary.
 * @returns the model's display text, or an empty string when there is none.
 */
function analysisModelText(status: AnalysisStatusSummary): string {
  const model = status.model;
  if (model === undefined) return '';
  const label = model.label?.trim() ?? '';
  if (label !== '') return label;
  const provider = model.provider.trim();
  const id = model.model.trim();
  return provider !== '' && id !== '' ? `${provider}/${id}` : '';
}

/**
 * The consent destination word that prefixes the active model.
 *
 * The model only means something together with where it runs, so a cloud
 * consent shows the cloud word and a local consent the local word; an unset
 * consent falls back to the plain label, because the pair is configured but not
 * allowed to run yet.
 * @param status - the analysis status.
 * @returns the copy key that formats with the model text.
 */
function analysisModelKey(
  status: AnalysisStatusSummary,
): 'analysisModel' | 'analysisModelCloud' | 'analysisModelLocal' {
  if (status.consent === 'cloud') return 'analysisModelCloud';
  if (status.consent === 'local') return 'analysisModelLocal';
  return 'analysisModel';
}

/**
 * The compact, read-only analysis line under the capture line.
 *
 * It reports what the worker is doing and what today has cost — state, the
 * active model behind its consent word, failures, the call/token budget, and the
 * last job's local time — and deliberately carries no control: enabling analysis
 * or changing its consent is a profile edit, so the panel keeps its one entry
 * point and no second control surface.
 * @param props - the analysis status and the translator.
 * @returns the line in its current tone.
 */
function AnalysisLine(props: { status: AnalysisStatusSummary; t: Translate }): ReactNode {
  const { status, t } = props;
  const view = analysisView(status, t);
  const modelText = analysisModelText(status);
  const modelCopy = modelText === '' ? '' : t(analysisModelKey(status), { model: modelText });
  const budget = t('analysisBudget', {
    calls: compactCount(status.callsToday),
    maxCalls: compactCount(status.maxCallsPerDay),
    tokens: compactCount(status.tokensToday.input + status.tokensToday.output),
    maxTokens: compactCount(status.dailyTokenBudget),
  });
  const lastJob =
    status.lastJobAt === undefined
      ? ''
      : formatClock(new Date(status.lastJobAt).toISOString(), panelLanguage(t));
  // The consent disclosure is the one privacy statement the line carries: as
  // soon as analysis may call a model, say what actually leaves the machine.
  // A cloud consent adds the sentence that says the metadata leaves the Mac.
  const privacy =
    status.consent === 'none'
      ? ''
      : status.consent === 'cloud'
        ? `${t('analysisPrivacy')} ${t('analysisPrivacyCloud')}`
        : t('analysisPrivacy');

  return (
    <div className={`dfp-analysis-line ${view.tone}`} role="status">
      <span className="dfp-analysis-dot" aria-hidden="true" />
      <span className="dfp-analysis-copy">
        <span className="dfp-analysis-state">{view.state}</span>
        {modelCopy !== '' && (
          <>
            <Sep />
            <span className="dfp-analysis-model">{modelCopy}</span>
          </>
        )}
        {view.hint !== undefined && (
          <>
            <Sep />
            <span className="dfp-analysis-hint">{view.hint}</span>
          </>
        )}
        {lastJob !== '' && (
          <>
            <Sep />
            <span className="dfp-analysis-last">{t('analysisLastJob', { time: lastJob })}</span>
          </>
        )}
        {privacy !== '' && <span className="dfp-analysis-privacy">{privacy}</span>}
      </span>
      {status.enabled && (
        <span className="dfp-analysis-side">
          {status.failed > 0 && (
            <span className="dfp-analysis-failed">{t('analysisFailed', { count: status.failed })}</span>
          )}
          <span className="dfp-analysis-budget">{budget}</span>
        </span>
      )}
    </div>
  );
}

/** The weekday names the scheduler writes, Monday first to match `weekdayLabels`. */
const CLOSE_WEEKDAYS: readonly string[] = [
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
  'sunday',
];

/**
 * Name the configured weekly close in the panel's language.
 *
 * The host stores `automation.weeklyOn` as a lowercase English weekday; the
 * calendar's own short labels are Monday-first, so the index maps straight
 * across. An unknown value is shown as stored rather than guessed.
 * @param status - the automation status.
 * @param t - the bound translator.
 * @returns the localised weekday label.
 */
function closeWeekday(status: PanelAutomationStatus, t: Translate): string {
  const index = CLOSE_WEEKDAYS.indexOf(status.weeklyOn.toLowerCase());
  if (index < 0) return status.weeklyOn;
  return weekdayLabels(t)[index] ?? status.weeklyOn;
}

/**
 * Translate a stored close status for the line.
 *
 * The one status the line must make legible is a failure; any other stored word
 * (`complete`, `skipped`, …) is already readable and passes through unchanged.
 * @param status - the stored close status.
 * @param t - the bound translator.
 * @returns the status word the line shows.
 */
function closeStatusWord(status: string, t: Translate): string {
  return status === 'failed' ? t('closeFailed') : status;
}

/**
 * The slim read-only line for the scheduled day/week close.
 *
 * It reports the day boundary time, the last stored day close and its status,
 * the weekday the week closes, and the catch-up window; a failed last close
 * turns the dot amber and a disabled automation turns it grey. It deliberately
 * carries no control and no new entry point: the automation block lives in the
 * profile, and the panel keeps its single button and its three views.
 * @param props - the automation status and the translator.
 * @returns the line in its current tone.
 */
function CloseLine(props: { status: PanelAutomationStatus; t: Translate }): ReactNode {
  const { status, t } = props;
  const failed = status.lastDayClose?.status === 'failed';
  const tone = !status.enabled ? 'is-off' : failed ? 'is-warn' : 'is-on';
  const lastClose = status.lastDayClose;

  return (
    <div className={`dfp-close-line ${tone}`} role="status">
      <span className="dfp-close-dot" aria-hidden="true" />
      <span className="dfp-close-copy">
        {status.enabled ? (
          <>
            <span className="dfp-close-state">{t('closeLine', { time: status.dailyAt })}</span>
            {lastClose !== undefined && (
              <>
                <Sep />
                <span className="dfp-close-last">
                  {t('closeLast', {
                    day: shortDate(lastClose.day, t),
                    status: closeStatusWord(lastClose.status, t),
                  })}
                </span>
              </>
            )}
            <Sep />
            <span className="dfp-close-weekly">{t('closeWeekly', { day: closeWeekday(status, t) })}</span>
            <Sep />
            <span className="dfp-close-catchup">{t('closeCatchUp', { days: status.catchUpDays })}</span>
            {status.running && (
              <>
                <Sep />
                <span className="dfp-close-running">{t('closeRunning')}</span>
              </>
            )}
          </>
        ) : (
          <span className="dfp-close-state">{t('closeOff')}</span>
        )}
      </span>
    </div>
  );
}

/** The clean-up the user picked: which media root, and which mode. */
interface StorageChoice {
  target: StoragePruneTarget;
  mode: StoragePruneMode;
}

/** One read-out row; `display: contents` keeps the definition list flat. */
function StorageRow(props: { label: string; value: ReactNode }): ReactNode {
  const { label, value } = props;
  return (
    <div className="dfp-storage-row">
      <dt className="dfp-storage-label">{label}</dt>
      <dd className="dfp-storage-value">{value}</dd>
    </div>
  );
}

/** One clean-up target's title and its two mode choices. */
function StorageCleanupTarget(props: {
  title: string;
  busy: boolean;
  retentionLabel: string;
  allLabel: string;
  onChoose: (mode: StoragePruneMode) => void;
}): ReactNode {
  const { title, busy, retentionLabel, allLabel, onChoose } = props;
  return (
    <div className="dfp-storage-target">
      <span className="dfp-storage-target-title">{title}</span>
      <div className="dfp-storage-actions">
        <button
          type="button"
          className="dfp-insights-action is-danger"
          disabled={busy}
          onClick={() => onChoose('retention')}
        >
          {retentionLabel}
        </button>
        <button
          type="button"
          className="dfp-insights-action is-danger"
          disabled={busy}
          onClick={() => onChoose('all')}
        >
          {allLabel}
        </button>
      </div>
    </div>
  );
}

/**
 * The compact Storage block under the status lines.
 *
 * It reports the plugin's own media storage — the frame files under its frames
 * directory and the finalized video segments under its recordings directory —
 * and it is the one place the panel can delete them. The block is lazy by
 * design: its read walks both directories, so the host is asked only when the
 * user opens or retries the block, never when the insights view mounts; the
 * shipped mount-time status probes stay unchanged. Cleanup is the panel's one
 * irreversible write, so the block uses no browser dialog: choosing a target
 * and a mode turns into an inline question naming exactly what it deletes, and
 * only the confirmed answer reaches the route. That answer carries a fresh
 * storage read, so the result line and the new totals arrive together.
 * Retention is shown read-only and points at the Settings view — the panel
 * keeps its one form there and adds no second place to edit the profile.
 * @param props - the translator.
 * @returns the collapsed Storage button, or the block with its numbers.
 */
function StorageBlock({ t }: { t: Translate }): ReactNode {
  const [open, setOpen] = useState(false);
  const [storage, setStorage] = useState<StorageView | undefined>(undefined);
  const [loading, setLoading] = useState(false);
  const [readError, setReadError] = useState('');
  const [readNonce, setReadNonce] = useState(0);
  const [choice, setChoice] = useState<StorageChoice | undefined>(undefined);
  const [busy, setBusy] = useState(false);
  const [pruneError, setPruneError] = useState('');
  const [result, setResult] = useState('');

  // The read rides the open, not the mount: a directory walk does not belong
  // with the first-run probe or the journal's own load, so neither pays for it.
  useEffect(() => {
    if (!open) return;
    const controller = new AbortController();
    setLoading(true);
    setReadError('');
    setStorage(undefined);
    fetchStorage(controller.signal).then(
      (answer) => {
        if (controller.signal.aborted) return;
        setStorage(answer.storage);
        setLoading(false);
      },
      (cause: unknown) => {
        if (controller.signal.aborted) return;
        setLoading(false);
        setReadError(actionFailureMessage(cause, t('storageError'), t));
      },
    );
    return () => {
      controller.abort();
    };
  }, [open, readNonce]);

  const toggle = (): void => {
    setOpen((current) => !current);
    setChoice(undefined);
    setPruneError('');
    setResult('');
  };

  // The route answers with what it removed plus a fresh read, so the result
  // line and the new totals come from one answer: no second request, and no
  // moment where the block still shows the pre-delete numbers.
  const runPrune = (): void => {
    if (choice === undefined || busy) return;
    const chosen = choice;
    setBusy(true);
    setPruneError('');
    void pruneStorage(storagePruneInput(chosen.mode, chosen.target)).then(
      (answer) => {
        setBusy(false);
        setChoice(undefined);
        setStorage(answer.storage);
        // The host answers the target it ran; the requested one is the fallback
        // for a payload written before the field existed.
        setResult(storagePruneResultText(answer.prune.target ?? chosen.target, answer.prune.removed, t));
      },
      (cause: unknown) => {
        setBusy(false);
        setPruneError(actionFailureMessage(cause, t('storagePruneError'), t));
      },
    );
  };

  const ask = (target: StoragePruneTarget, mode: StoragePruneMode): void => {
    if (busy) return;
    setChoice({ target, mode });
    setPruneError('');
  };

  const frames = storage?.frames.files ?? 0;
  const bytes = storage?.frames.bytes ?? 0;
  const days = storage?.frames.day_directories ?? 0;
  const recordings = storage?.videos?.files ?? 0;
  const recordingBytes = storage?.videos?.bytes ?? 0;
  const recordingDays = storage?.videos?.day_directories ?? 0;
  const oldest = storage === undefined ? '' : storageTimestamp(storage.oldest_captured_at, t);
  const newest = storage === undefined ? '' : storageTimestamp(storage.newest_captured_at, t);
  const recordingsOldest =
    storage === undefined ? '' : storageTimestamp(storage.videos?.oldest_captured_at, t);
  const recordingsNewest =
    storage === undefined ? '' : storageTimestamp(storage.videos?.newest_captured_at, t);
  const swept = storage === undefined ? '' : storageTimestamp(storage.retention.last_sweep_at, t);
  const keepDays = storage?.retention.keep_frames_days ?? 0;
  const videoKeepDays = storage?.retention.video_keep_days ?? 0;
  const checkMinutes = storage?.retention.retention_check_minutes ?? 0;
  const totals: StorageTotals = {
    frames: { files: frames, bytes },
    videos: { files: recordings, bytes: recordingBytes },
  };
  const windows: StorageWindows = { keepFramesDays: keepDays, videoKeepDays };
  // The recordings block and its clean-ups only exist when the host answered
  // them: a payload from before the video line keeps exactly the shipped block.
  const hasRecordings = storage?.videos !== undefined;
  const canCleanFrames = frames > 0;
  const canCleanRecordings = recordings > 0;
  const canCleanBoth = canCleanFrames && canCleanRecordings;

  return (
    <section className="dfp-storage">
      <button
        type="button"
        className="dfp-storage-toggle"
        aria-expanded={open}
        aria-controls="dfp-storage-body"
        title={t(open ? 'storageCollapse' : 'storageExpand')}
        onClick={toggle}
      >
        <span className={`dfp-storage-chevron${open ? ' is-open' : ''}`} aria-hidden="true" />
        <span className="dfp-storage-title">{t('storageTitle')}</span>
        {open && storage !== undefined && (
          <span className="dfp-storage-summary">{storageSummaryText(totals, t)}</span>
        )}
      </button>
      <div className="dfp-storage-body" id="dfp-storage-body" hidden={!open}>
        {open && (
          <>
            {loading && storage === undefined && <p className="dfp-storage-note">{t('storageLoading')}</p>}
            {readError !== '' && (
              <p className="dfp-storage-error" role="status">
                <span>{readError}</span>
                <button
                  type="button"
                  className="dfp-insights-action"
                  onClick={() => setReadNonce((value) => value + 1)}
                >
                  {t('retry')}
                </button>
              </p>
            )}
            {storage !== undefined && (
              <>
                {!storage.exists && <p className="dfp-storage-note">{t('storageMissing')}</p>}
                {storage.exists && frames === 0 && <p className="dfp-storage-note">{t('storageEmpty')}</p>}
                {frames > 0 && (
                  <dl className="dfp-storage-rows">
                    <StorageRow label={t('storageFrames')} value={storageFramesText(frames, bytes, t)} />
                    <StorageRow
                      label={t('storageDays')}
                      value={t(days === 1 ? 'storageDaysValueOne' : 'storageDaysValue', { count: days })}
                    />
                    {oldest !== '' && <StorageRow label={t('storageOldest')} value={oldest} />}
                    {newest !== '' && <StorageRow label={t('storageNewest')} value={newest} />}
                    <StorageRow label={t('storageToday')} value={formatFrameCount(storage.frames_today, t)} />
                  </dl>
                )}
                {hasRecordings && (
                  <div className="dfp-storage-group">
                    <span className="dfp-storage-group-title">{t('storageVideosTitle')}</span>
                    {storage.videos_exists === false && (
                      <p className="dfp-storage-note">{t('storageVideosMissing')}</p>
                    )}
                    {storage.videos_exists !== false && recordings === 0 && (
                      <p className="dfp-storage-note">{t('storageVideosEmpty')}</p>
                    )}
                    {recordings > 0 && (
                      <dl className="dfp-storage-rows">
                        <StorageRow
                          label={t('storageVideosOnDisk')}
                          value={storageRecordingsText(recordings, recordingBytes, t)}
                        />
                        <StorageRow
                          label={t('storageVideosDays')}
                          value={t(recordingDays === 1 ? 'storageDaysValueOne' : 'storageDaysValue', {
                            count: recordingDays,
                          })}
                        />
                        {recordingsOldest !== '' && (
                          <StorageRow label={t('storageVideosOldest')} value={recordingsOldest} />
                        )}
                        {recordingsNewest !== '' && (
                          <StorageRow label={t('storageVideosNewest')} value={recordingsNewest} />
                        )}
                      </dl>
                    )}
                  </div>
                )}
                <dl className="dfp-storage-rows">
                  <StorageRow
                    label={t('storageRetention')}
                    value={
                      <>
                        {t('storageRetentionValue', { days: keepDays, minutes: checkMinutes })}
                        {keepDays < 1 && (
                          <span className="dfp-storage-floor"> {t('storageRetentionFloor')}</span>
                        )}
                      </>
                    }
                  />
                  {hasRecordings && (
                    <StorageRow
                      label={t('storageVideoRetention')}
                      value={
                        videoKeepDays < 1 ? t('storageVideoRetentionOff') : formatDayCount(videoKeepDays, t)
                      }
                    />
                  )}
                  <StorageRow label={t('storageLastCleanup')} value={swept === '' ? t('storageNever') : swept} />
                  <StorageRow
                    label={t('storageDirectory')}
                    value={<code className="dfp-storage-path">{storage.directory}</code>}
                  />
                  {storage.videos_directory !== undefined && (
                    <StorageRow
                      label={t('storageVideosDirectory')}
                      value={<code className="dfp-storage-path">{storage.videos_directory}</code>}
                    />
                  )}
                </dl>
                <p className="dfp-storage-hint">{t('storageSettingsHint')}</p>
                {(canCleanFrames || canCleanRecordings) && (
                  <div className="dfp-storage-cleanup">
                    <span className="dfp-storage-cleanup-title">{t('storageCleanUp')}</span>
                    {choice === undefined ? (
                      <div className="dfp-storage-targets">
                        {canCleanFrames && (
                          <StorageCleanupTarget
                            title={t('storageCleanUpFrames')}
                            busy={busy}
                            retentionLabel={t('storageDeleteRetention')}
                            allLabel={t('storageDeleteAll')}
                            onChoose={(mode) => ask('frames', mode)}
                          />
                        )}
                        {canCleanRecordings && (
                          <StorageCleanupTarget
                            title={t('storageCleanUpVideos')}
                            busy={busy}
                            retentionLabel={t('storageDeleteRecordingsRetention')}
                            allLabel={t('storageDeleteRecordingsAll')}
                            onChoose={(mode) => ask('videos', mode)}
                          />
                        )}
                        {canCleanBoth && (
                          <StorageCleanupTarget
                            title={t('storageCleanUpBoth')}
                            busy={busy}
                            retentionLabel={t('storageDeleteBothRetention')}
                            allLabel={t('storageDeleteBothAll')}
                            onChoose={(mode) => ask('all', mode)}
                          />
                        )}
                      </div>
                    ) : (
                      <div className="dfp-insights-confirm">
                        <span className="dfp-insights-confirm-text">
                          {storageConfirmText(choice.target, choice.mode, totals, windows, t)}
                        </span>
                        <button
                          type="button"
                          className="dfp-insights-action is-confirm"
                          disabled={busy}
                          onClick={runPrune}
                        >
                          {busy ? t('storageDeleting') : t('storageDelete')}
                        </button>
                        <button
                          type="button"
                          className="dfp-insights-action"
                          disabled={busy}
                          onClick={() => {
                            setChoice(undefined);
                            setPruneError('');
                          }}
                        >
                          {t('cancel')}
                        </button>
                      </div>
                    )}
                    <p className="dfp-storage-notice">{t('storagePruneNotice')}</p>
                  </div>
                )}
                {result !== '' && (
                  <p className="dfp-storage-result" role="status">
                    {result}
                  </p>
                )}
                {pruneError !== '' && (
                  <p className="dfp-insights-action-error" role="status">
                    {pruneError}
                  </p>
                )}
              </>
            )}
          </>
        )}
      </div>
    </section>
  );
}

/**
 * The capture card under a task add: offer to scan the recent history, preview
 * the days whose activity matches the task, and link the confirmed ones.
 *
 * The card owns no state of its own — the view holds the stage, the preview,
 * and the inline error, so a failed scan or link never disturbs the sections
 * around it and no hooks are needed inside this purely presentational block.
 * @param props - the current state, the translator, and the three actions.
 * @returns the card in its current stage.
 */
function ScanPrompt(props: {
  state: CaptureState;
  t: Translate;
  onScan: () => void;
  onLink: () => void;
  onDismiss: () => void;
}): ReactNode {
  const { state, t, onScan, onLink, onDismiss } = props;
  const { task, stage, scan, error } = state;
  const candidates = scan?.days ?? [];
  const linking = stage === 'linking';

  return (
    <section className="dfp-insights-capture" aria-live="polite">
      <p className="dfp-insights-capture-title">{t('captureTaskAdded', { title: task.title })}</p>

      {stage === 'ask' && (
        <>
          <p className="dfp-insights-capture-body">{t('captureScanAsk')}</p>
          <div className="dfp-insights-capture-actions">
            <button type="button" className="dfp-insights-capture-button is-primary" onClick={onScan}>
              {t('captureScanAction')}
            </button>
            <button type="button" className="dfp-insights-capture-button" onClick={onDismiss}>
              {t('captureScanLater')}
            </button>
          </div>
        </>
      )}

      {stage === 'scanning' && (
        <>
          <p className="dfp-insights-capture-body">{t('captureScanScanning')}</p>
          <div className="dfp-insights-capture-actions">
            <button type="button" className="dfp-insights-capture-button is-primary" disabled>
              {t('captureScanAction')}
            </button>
            <button type="button" className="dfp-insights-capture-button" disabled>
              {t('captureScanLater')}
            </button>
          </div>
        </>
      )}

      {(stage === 'result' || stage === 'linking') && (
        <>
          {candidates.length === 0 ? (
            <p className="dfp-insights-capture-body">{t('captureScanEmpty')}</p>
          ) : (
            <>
              <p className="dfp-insights-capture-summary">
                {t('captureScanFound', {
                  days: scan?.total_days ?? 0,
                  minutes: formatDuration(scan?.total_minutes ?? 0),
                })}
              </p>
              <ul className="dfp-insights-capture-list">
                {candidates.slice(0, SCAN_PREVIEW_ROWS).map((candidate) => (
                  <li key={candidate.day} className="dfp-insights-capture-row">
                    <span className="dfp-insights-capture-date">{shortDate(candidate.day, t)}</span>
                    <Sep />
                    <span className="dfp-insights-capture-minutes">{formatDuration(candidate.minutes)}</span>
                    <Sep />
                    <span className="dfp-insights-capture-text">{candidate.titles[0] ?? t('untitled')}</span>
                  </li>
                ))}
              </ul>
              {candidates.length > SCAN_PREVIEW_ROWS && (
                <p className="dfp-insights-capture-more">
                  {t('captureScanMore', { count: candidates.length - SCAN_PREVIEW_ROWS })}
                </p>
              )}
            </>
          )}
          <div className="dfp-insights-capture-actions">
            {candidates.length === 0 ? (
              <button type="button" className="dfp-insights-capture-button is-primary" onClick={onDismiss}>
                {t('captureScanOk')}
              </button>
            ) : (
              <>
                <button
                  type="button"
                  className="dfp-insights-capture-button is-primary"
                  onClick={onLink}
                  disabled={linking}
                >
                  {linking ? t('captureScanLinking') : t('captureScanLink', { count: candidates.length })}
                </button>
                <button type="button" className="dfp-insights-capture-button" onClick={onDismiss} disabled={linking}>
                  {t('captureScanCancel')}
                </button>
              </>
            )}
          </div>
        </>
      )}

      {error !== undefined && error !== '' && (
        <p className="dfp-insights-capture-error" role="status">
          {t('captureScanError')} · {error}
        </p>
      )}
    </section>
  );
}

/**
 * Render the insights view.
 * @param props - the injected reader and translator.
 * @returns the five journal sections, or one of the page states.
 */
export function InsightsPanel({ loadInsights, t }: InsightsPanelProps): ReactNode {
  const [data, setData] = useState<PanelInsights | undefined>(undefined);
  const [phase, setPhase] = useState<Phase>('loading');
  const [error, setError] = useState('');
  const [nonce, setNonce] = useState(0);
  const [capture, setCapture] = useState<CaptureState | undefined>(undefined);
  const [captureStatus, setCaptureStatus] = useState<CaptureStatusView | undefined>(undefined);
  const [captureBusy, setCaptureBusy] = useState(false);
  const [captureError, setCaptureError] = useState('');
  const [analysisStatus, setAnalysisStatus] = useState<AnalysisStatusSummary | undefined>(undefined);
  const [automationStatus, setAutomationStatus] = useState<PanelAutomationStatus | undefined>(undefined);
  // One review decision at a time, and one session unlink at a time: the item
  // row disables its own buttons while its write is in flight.
  const [unlinking, setUnlinking] = useState<string | undefined>(undefined);
  const [unlinkError, setUnlinkError] = useState<{ taskId: number; message: string } | undefined>(undefined);

  useEffect(() => {
    if (typeof loadInsights !== 'function') {
      setPhase('error');
      setError(t('insightsUnavailable'));
      return;
    }
    const controller = new AbortController();
    setPhase('loading');
    setError('');
    loadInsights(controller.signal).then(
      (payload) => {
        if (controller.signal.aborted) return;
        setData(payload);
        setPhase('ready');
      },
      (cause: unknown) => {
        if (controller.signal.aborted) return;
        setError(rawMessage(cause));
        setPhase('error');
      },
    );
    return () => {
      controller.abort();
    };
  }, [loadInsights, nonce]);

  // The capture line rides the same refresh: one extra read alongside the
  // insights read. A host without the route (or a failed probe) degrades to the
  // off state silently, because capture being unavailable is not a load error.
  useEffect(() => {
    const controller = new AbortController();
    fetchCaptureStatus(controller.signal).then(
      (answer) => {
        if (controller.signal.aborted) return;
        setCaptureStatus(answer.capture);
      },
      () => {
        if (controller.signal.aborted) return;
        setCaptureStatus(OFF_CAPTURE_STATUS);
      },
    );
    return () => {
      controller.abort();
    };
  }, [nonce]);

  // The analysis line rides the same refresh: one more read alongside the
  // insights read. A host without the route (or a failed probe) degrades to the
  // off state silently, because analysis being unavailable is not a load error
  // and must not add noise to a journal that already loaded.
  useEffect(() => {
    const controller = new AbortController();
    fetchAnalysisStatus(controller.signal).then(
      (answer) => {
        if (controller.signal.aborted) return;
        setAnalysisStatus(answer.analysis);
      },
      () => {
        if (controller.signal.aborted) return;
        setAnalysisStatus(OFF_ANALYSIS_STATUS);
      },
    );
    return () => {
      controller.abort();
    };
  }, [nonce]);

  // The close line rides the same refresh as the two lines above: one more read
  // beside the insights read. A host without the route (or a failed read)
  // degrades to the quiet off line, because a missing schedule is not a load
  // error and must not add noise to a journal that already loaded.
  useEffect(() => {
    const controller = new AbortController();
    fetchAutomationStatus(controller.signal).then(
      (answer) => {
        if (controller.signal.aborted) return;
        setAutomationStatus(answer.automation);
      },
      () => {
        if (controller.signal.aborted) return;
        setAutomationStatus(OFF_AUTOMATION_STATUS);
      },
    );
    return () => {
      controller.abort();
    };
  }, [nonce]);

  const refresh = (): void => setNonce((value) => value + 1);
  const retry = (): void => setNonce((value) => value + 1);
  // Pause/Resume is the line's only write; the host answers with the reread
  // status, so the button never shows a state the journal does not hold.
  const toggleCapture = (): void => {
    if (captureStatus === undefined || captureBusy) return;
    const paused = !captureStatus.paused;
    setCaptureBusy(true);
    setCaptureError('');
    void setCapturePaused(paused).then(
      (answer) => {
        setCaptureBusy(false);
        setCaptureStatus(answer.capture);
      },
      (cause: unknown) => {
        setCaptureBusy(false);
        setCaptureError(addFailureMessage(cause, t));
      },
    );
  };
  // Tasks share one scale so the bars compare within the visible list.
  const maxTaskMinutes = Math.max(1, ...(data?.tasks.map((task) => task.total_minutes) ?? []));
  // The host caps and orders the briefs; the section renders them as read.
  const briefs = data?.briefs ?? [];
  // The closes ride the same payload, newest first; the section renders them as
  // read.
  const closes = data?.closes ?? [];
  // The setup card is not only the host's first run: enabling capture clears
  // `first_run` on the next start while the analysis consent and model are still
  // missing, so the card must survive that half-finished state or its second
  // action could never be pressed. A machine that still reads the Dayflow app's
  // database is neither state — capture is off and no first run is reported — so
  // its own migration flag must show the card too, or the replacement action
  // would never be reachable. Both status reads must have arrived before the
  // rule is asked, so an unsent analysis status cannot hide or invent a step.
  const analysisNeedsSetup =
    captureStatus !== undefined &&
    analysisStatus !== undefined &&
    needsAnalysisSetup(captureStatus, analysisStatus);
  const migrationNeeded = captureStatus !== undefined && needsMigration(captureStatus);
  const setupCardVisible =
    captureStatus !== undefined &&
    analysisStatus !== undefined &&
    showSetupCard(captureStatus, analysisStatus);

  // Each add writes the owned journal directly, then refreshes the whole view so
  // the new row and its section count arrive together with no local merge.
  const submitTask = async (title: string): Promise<void> => {
    const { task } = await addTask(title);
    // The scan is offered, never forced: the card can be dismissed and the task
    // keeps the zero sessions it was created with.
    setCapture({ task, stage: 'ask' });
    refresh();
  };
  // Scan and link are the card's two writes-in-waiting: the scan is read-only,
  // and only the link attaches the confirmed days as the task's sessions.
  const runScan = (): void => {
    if (capture === undefined || capture.stage === 'scanning') return;
    const task = capture.task;
    setCapture({ task, stage: 'scanning' });
    void scanTaskHistory(task.id, SCAN_DAY_COUNT).then(
      (answer) => setCapture({ task, stage: 'result', scan: answer.scan }),
      (cause: unknown) => setCapture({ task, stage: 'ask', error: addFailureMessage(cause, t) }),
    );
  };
  const runLink = (): void => {
    if (capture === undefined || capture.scan === undefined || capture.stage === 'linking') return;
    const { task, scan } = capture;
    const days = scan.days.map((candidate) => ({
      day: candidate.day,
      minutes: candidate.minutes,
      activity_ids: candidate.activity_ids,
    }));
    setCapture({ task, stage: 'linking', scan });
    void linkTaskHistory(task.id, days).then(
      () => {
        // The linked days are sessions now: drop the card and re-read the page
        // so the task row shows its new total in the same pass.
        setCapture(undefined);
        refresh();
      },
      (cause: unknown) => setCapture({ task, stage: 'result', scan, error: addFailureMessage(cause, t) }),
    );
  };
  const dismissCapture = (): void => setCapture(undefined);
  // A decision is the user's own write: it lands on the host's review route and
  // the row re-reads the page, so an accepted proposal's new task appears in the
  // tasks section in the same pass. The item is dropped from the local list
  // first so the row cannot be decided twice while the re-read is in flight.
  const decideReview = async (item: PanelReviewItem, decision: ReviewDecision, forever: boolean): Promise<void> => {
    await postReviewDecision(item.id, decision, forever ? { forever: true } : undefined);
    setData((current) =>
      current === undefined
        ? current
        : { ...current, review: current.review.filter((entry) => entry.id !== item.id) },
    );
    refresh();
  };
  // Detaching says one day should not count; the activities behind it stay. The
  // write answers with the updated task, but the page still re-reads so the
  // totals, the stall mark, and the section counts move together.
  const unlinkSession = (task: PanelTaskSummary, day: string): void => {
    const key = `${task.id}:${day}`;
    if (unlinking !== undefined) return;
    setUnlinking(key);
    setUnlinkError(undefined);
    void postTaskDetach(task.id, day).then(
      () => {
        setUnlinking(undefined);
        refresh();
      },
      (cause: unknown) => {
        setUnlinking(undefined);
        setUnlinkError({ taskId: task.id, message: actionFailureMessage(cause, t('unlinkFailed'), t) });
      },
    );
  };
  const submitMemory = async (text: string): Promise<void> => {
    await addMemory(text);
    refresh();
  };
  const submitReflection = async (text: string): Promise<void> => {
    await addReflection(text);
    refresh();
  };

  return (
    <div className="dfp-view dfp-insights">
      <div className="dfp-insights-head">
        <div className="dfp-insights-heading">
          <span className="dfp-insights-title">{t('insightsTitle')}</span>
          {phase === 'ready' && data !== undefined && (
            <span className="dfp-insights-sub">{t('activeTasksCount', { count: data.tasks.length })}</span>
          )}
        </div>
        <button
          type="button"
          className="dfp-icon-button"
          aria-label={t('insightsRefresh')}
          title={t('insightsRefresh')}
          onClick={refresh}
        >
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
            {REFRESH_GLYPH}
          </svg>
        </button>
      </div>

      {captureStatus !== undefined && (
        <CaptureLine
          status={captureStatus}
          busy={captureBusy}
          error={captureError}
          t={t}
          onToggle={toggleCapture}
        />
      )}

      {captureStatus !== undefined && setupCardVisible && (
        <FirstRunGuide
          t={t}
          captureEnabled={captureStatus.enabled}
          analysisConfigured={!analysisNeedsSetup}
          migrationNeeded={migrationNeeded}
          permission={captureStatus.permission}
        />
      )}

      {analysisStatus !== undefined && <AnalysisLine status={analysisStatus} t={t} />}

      {automationStatus !== undefined && <CloseLine status={automationStatus} t={t} />}

      <StorageBlock t={t} />

      {phase === 'loading' && data === undefined && <div className="dfp-state">{t('insightsLoading')}</div>}

      {phase === 'error' && data === undefined && (
        <div className="dfp-state">
          <span className="dfp-state-title">{t('insightsError')}</span>
          <span>{humanize(error, t)}</span>
          <button type="button" className="dfp-today-button" onClick={retry}>
            {t('retry')}
          </button>
        </div>
      )}

      {data !== undefined && (
        <>
          {error !== '' && (
            <div className="dfp-banner">
              <span>{humanize(error, t)}</span>
              <button type="button" className="dfp-today-button" onClick={retry}>
                {t('retry')}
              </button>
            </div>
          )}

          {isBlank(data) && (
            <div className="dfp-insights-intro">
              <p className="dfp-insights-intro-title">{t('insightsIntroTitle')}</p>
              <p className="dfp-insights-intro-body">{t('insightsIntro')}</p>
              <ul className="dfp-insights-intro-list">
                {[
                  { title: t('tasksSection'), body: t('insightsIntroTasks') },
                  { title: t('reviewSection'), body: t('insightsIntroReview') },
                  { title: t('memorySection'), body: t('insightsIntroMemory') },
                  { title: t('reflectionsSection'), body: t('insightsIntroReflections') },
                ].map((row) => (
                  <li key={row.title} className="dfp-insights-intro-item">
                    <span className="dfp-insights-badge">{row.title}</span>
                    <p className="dfp-insights-intro-text">{row.body}</p>
                  </li>
                ))}
              </ul>
              <p className="dfp-insights-intro-hint">{t('insightsEmpty')}</p>
            </div>
          )}

          {capture !== undefined && (
            <ScanPrompt
              state={capture}
              t={t}
              onScan={runScan}
              onLink={runLink}
              onDismiss={dismissCapture}
            />
          )}

          <Section
            tone="tasks"
            title={t('tasksSection')}
            count={data.tasks.length}
            empty={t('noTasks')}
            add={
              <AddRow
                placeholder={t('addTaskPlaceholder')}
                action={t('addTaskAction')}
                t={t}
                onAdd={submitTask}
              />
            }
          >
            <ul className="dfp-insights-list">
              {data.tasks.map((task) => (
                <li key={task.id} className="dfp-insights-row">
                  <div className="dfp-insights-row-head">
                    <span className="dfp-insights-row-title">{task.title}</span>
                    {task.stalled && <span className="dfp-insights-badge is-warn">{t('stalledLabel')}</span>}
                  </div>
                  <div className="dfp-insights-meta">
                    <span className="dfp-insights-kind">{task.status}</span>
                    <Sep />
                    <span className="dfp-insights-num">{formatDuration(task.total_minutes)}</span>
                    <Sep />
                    <span>{t(task.session_days === 1 ? 'daysRecordedOne' : 'daysRecorded', { count: task.session_days })}</span>
                    {task.target_date !== undefined && task.target_date !== '' && (
                      <>
                        <Sep />
                        <span className="dfp-insights-target">
                          {t('targetLabel')} {task.target_date}
                        </span>
                      </>
                    )}
                  </div>
                  <span className="dfp-insights-progress" aria-hidden="true">
                    <span style={{ width: `${Math.max(6, Math.round((task.total_minutes / maxTaskMinutes) * 100))}%` }} />
                  </span>
                  <TaskSessions
                    task={task}
                    unlinking={unlinking}
                    error={unlinkError?.taskId === task.id ? unlinkError.message : ''}
                    t={t}
                    onUnlink={unlinkSession}
                  />
                </li>
              ))}
            </ul>
          </Section>

          <Section tone="review" title={t('reviewSection')} count={data.review.length} empty={t('noReviewItems')}>
            <ul className="dfp-insights-list">
              {data.review.map((item) => (
                <ReviewRow key={item.id} item={item} t={t} onDecide={decideReview} />
              ))}
            </ul>
          </Section>

          <Section
            tone="memory"
            title={t('memorySection')}
            count={data.memory.length}
            empty={t('noMemoryClaims')}
            add={
              <AddRow
                placeholder={t('addMemoryPlaceholder')}
                action={t('addMemoryAction')}
                t={t}
                onAdd={submitMemory}
              />
            }
          >
            <ul className="dfp-insights-list">
              {data.memory.map((claim) => (
                <li key={claim.id} className="dfp-insights-row">
                  <div className="dfp-insights-row-head">
                    <span className={`dfp-insights-badge is-${claim.kind}`}>{claim.kind}</span>
                    <span className="dfp-insights-row-title">{claim.subject}</span>
                  </div>
                  <div className="dfp-insights-meta">
                    <span className="dfp-insights-date">{shortDate(claim.observed_on, t)}</span>
                    <Sep />
                    <span>
                      {t('confidenceLabel')} {formatShare(claim.confidence)}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          </Section>

          <Section
            tone="reflections"
            title={t('reflectionsSection')}
            count={data.reflections.length}
            empty={t('noReflections')}
            add={
              <AddRow
                placeholder={t('addReflectionPlaceholder')}
                action={t('addReflectionAction')}
                t={t}
                onAdd={submitReflection}
              />
            }
          >
            <ul className="dfp-insights-list">
              {data.reflections.map((reflection) => {
                const preview = firstLine(reflection.body);
                return (
                  <li key={reflection.id} className="dfp-insights-row">
                    <div className="dfp-insights-row-head">
                      <span className={`dfp-insights-badge is-${reflection.kind}`}>{reflection.kind}</span>
                      <span className="dfp-insights-row-title dfp-insights-period">{shortDate(reflection.period_key, t)}</span>
                    </div>
                    <p className="dfp-insights-body">{preview === '' ? t('untitled') : preview}</p>
                  </li>
                );
              })}
            </ul>
          </Section>

          <Section
            tone="briefs"
            title={t('briefsSection')}
            count={briefs.length}
            empty={t('noBriefs')}
          >
            <ul className="dfp-insights-list">
              {briefs.map((brief) => (
                <BriefRow key={`${brief.kind}:${brief.period_key}`} brief={brief} t={t} />
              ))}
            </ul>
          </Section>

          <Section
            tone="closes"
            title={t('closeHistory')}
            count={closes.length}
            empty={t('closeNoHistory')}
          >
            <ul className="dfp-insights-list">
              {closes.map((close) => (
                <CloseHistoryRow key={`${close.job}:${close.day}:${close.updated_at}`} close={close} t={t} />
              ))}
            </ul>
          </Section>
        </>
      )}
    </div>
  );
}
