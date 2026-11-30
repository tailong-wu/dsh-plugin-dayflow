/**
 * The rules behind the insights view's first-run setup card, read without React.
 *
 * The card covers three different starts, and only one of them is a first run.
 * A first run means capture is off, no Dayflow database exists, and no owned
 * journal has been created yet; pressing the card's capture button turns that
 * flag off on the next start. The setup is still only half done at that point:
 * capture now writes frames, but analysis has neither a consent nor a model.
 * The second action must stay reachable, so this predicate answers whether the
 * analysis half is still missing once setup has begun.
 *
 * The second start is the machine that already runs the Dayflow app: its
 * database exists, the owned journal holds nothing yet, and the panel still
 * reads the app's data. The host reports that as `migration_needed`, and the
 * card's one-shot import copies that history into the owned journal, switches
 * the source, and turns capture on. It is neither a first run nor a started
 * setup, so it needs its own signal; the analysis half comes back after the
 * restart, when capture is on and the consent and model are still missing.
 *
 * It is kept out of the view so the rule can be exercised without React: the
 * view renders the card when the host reports a first run, reports a pending
 * migration, *or* this predicate says the analysis step is still open.
 *
 * The same signals also decide where the panel opens: the card is the only
 * setup entry, so a first run or a pending migration opens on the insights view
 * instead of a calendar that cannot show the one action still owed. That rule
 * lives here too, for the same reason.
 *
 * One rule sits beside those: macOS may report the Screen Recording permission
 * as denied. That does not move the card or change the step it owes — the
 * permission gates one action, not the setup — so it is its own predicate: the
 * card warns and disables its capture action, while the migration import stays
 * reachable because it reads the Dayflow database rather than the screen. The
 * constant below is the deep link that warning offers: it opens the Screen
 * Recording pane of System Settings directly, so the user does not have to walk
 * the path the copy names.
 * @module dsh-plugin-dayflow/client/setup
 */

/** The macOS Screen Recording permission the setup card reads. */
export type CapturePermission = 'granted' | 'denied' | 'unknown';

/**
 * The System Settings deep link that opens the Screen Recording pane.
 *
 * macOS answers the `x-apple.systempreferences:` scheme with the pane named by
 * its legacy preference id, and `Privacy_ScreenCapture` is the Screen Recording
 * pane the card's warning names. The warning therefore offers one click straight
 * to the switch that has to change, instead of leaving the user to walk System
 * Settings → Privacy & Security → Screen Recording. The href is a constant, not
 * localized copy: the view and the formatting suite read the same string, while
 * the label stays in `locale.ts`.
 *
 * A browser that does not know the scheme treats the click as a no-op rather than
 * failing, which costs nothing: the warning still names the path, so the copy
 * stays usable without the link. That is why no fallback control is rendered.
 */
export const SYSTEM_SETTINGS_SCREEN_RECORDING_URL =
  'x-apple.systempreferences:com.apple.preference.security?Privacy_ScreenCapture';

/** The capture status fields the setup rule reads. */
export interface CaptureSetupState {
  /** The profile's `capture.enabled` master switch. */
  enabled: boolean;
  /** The host's first-run flag: capture off, no Dayflow database, no journal. */
  first_run?: boolean;
  /**
   * The host's migration flag: a Dayflow database exists, the owned journal
   * holds no activity yet, and the one-shot import into that journal is still
   * owed. Absent on a host that predates the field, and false once the import
   * has run and the plugin restarted on the owned journal.
   */
  migration_needed?: boolean;
}

/** The analysis status fields the setup rule reads. */
export interface AnalysisSetupState {
  /** Where analysis may send frames; `none` keeps analysis off. */
  consent: 'none' | 'cloud' | 'local';
  /** The active model summary; absent while no complete model pair is configured. */
  model?: unknown;
}

/**
 * Whether the panel should open on the insights view instead of the calendar.
 *
 * The setup entry is the setup card, and the card lives inside the insights
 * view: a new install that opened on the month calendar would show no data and
 * no visible way to finish setup. An existing-Dayflow machine needs the same
 * reach for the opposite reason — its calendar still shows the data the app
 * recorded, so without this it would open on a view that hides the one
 * replacement action it owes. The host reports those two states as `first_run`
 * and `migration_needed`; a host that predates the fields reports nothing, so
 * the calendar default stands. This is only the opening view, never a lock — the
 * user's own view choice always wins over it.
 * @param capture - the capture status, or the fields of it this rule reads.
 * @returns whether the panel should start on insights.
 */
export function shouldOpenSetup(capture: CaptureSetupState): boolean {
  return capture.first_run === true || capture.migration_needed === true;
}

/**
 * Whether this Mac still reads the Dayflow app's database and owes the one-shot
 * import into the owned journal.
 *
 * The host decides it: a Dayflow database exists, the owned journal holds no
 * activity yet, and native capture has not taken over. The panel never infers
 * it from the source fields, because only the host may open the database and
 * count its rows. A host that predates the field reports nothing, and a machine
 * with no Dayflow database is not migrating, so both answer false.
 * @param capture - the capture status, or the fields of it this rule reads.
 * @returns whether the replacement card and its import action belong on screen.
 */
export function needsMigration(capture: CaptureSetupState): boolean {
  return capture.migration_needed === true;
}

/**
 * Whether macOS Screen Recording permission blocks the setup card's capture
 * action.
 *
 * The card's capture button writes `capture.enabled`, but that switch alone does
 * not let macOS record the screen: with the permission denied the recorder has
 * no frames to offer, so the button would be pressed and appear to do nothing.
 * Only `denied` blocks it. `granted` keeps the shipped action, and `unknown` — the
 * host could not probe the permission — also keeps it rather than hiding a
 * working step behind a guess. This rule only gates the capture action and the
 * guidance above it; the migration import reads the Dayflow app's database, not
 * the screen, so it stays available either way.
 * @param permission - the macOS Screen Recording permission from the capture status.
 * @returns whether the card should warn and disable its capture action.
 */
export function captureBlockedByPermission(permission: CapturePermission): boolean {
  return permission === 'denied';
}

/**
 * Whether the analysis half of the first-run setup still needs the user.
 *
 * Setup counts as begun when native capture is already on or the host still
 * reports its first run — the two states the card is for. In both, analysis is
 * still unconfigured when its consent is `none` or no model is selected, and
 * only then does the card's second action belong on screen. A machine that is
 * not on its first run and has capture deliberately switched off keeps the card
 * hidden, so disabling capture does not resurrect the setup prompt.
 *
 * A pending migration deliberately answers false: the card is showing its
 * import action, capture is not on yet, and the analysis step becomes reachable
 * after the import restarts the plugin with capture on.
 * @param capture - the capture status, or the fields of it this rule reads.
 * @param analysis - the analysis status, or the fields of it this rule reads.
 * @returns whether the card still owes the analysis action.
 */
export function needsAnalysisSetup(capture: CaptureSetupState, analysis: AnalysisSetupState): boolean {
  const setupStarted = capture.enabled === true || capture.first_run === true;
  const analysisMissing = analysis.consent === 'none' || analysis.model === undefined;
  return setupStarted && analysisMissing;
}

/**
 * Whether the insights view's setup card belongs on screen.
 *
 * Three starts share the one card, and each needs its own signal: a first run
 * (no Dayflow database, no owned journal, capture off), a pending migration
 * (a Dayflow database to import, capture still off, so no first run and no
 * started setup), and the analysis half still owing its consent or model after
 * setup began. Keeping the three in one predicate is what lets the view ask a
 * single question, and what lets the combination be tested without React — a
 * migration must show the card even though capture is off and nothing else has
 * started, while a machine that deliberately switches capture off stays quiet.
 * @param capture - the capture status, or the fields of it this rule reads.
 * @param analysis - the analysis status, or the fields of it this rule reads.
 * @returns whether the card renders under the capture line.
 */
export function showSetupCard(capture: CaptureSetupState, analysis: AnalysisSetupState): boolean {
  return capture.first_run === true || needsMigration(capture) || needsAnalysisSetup(capture, analysis);
}
