/**
 * The signal behind the insights view's first-run setup card.
 *
 * The card covers two different starts, and only one of them is a first run.
 * A first run means capture is off, no Dayflow database exists, and no owned
 * journal has been created yet; pressing the card's capture button turns that
 * flag off on the next start. The setup is still only half done at that point:
 * capture now writes frames, but analysis has neither a consent nor a model.
 * The second action must stay reachable, so this predicate answers whether the
 * analysis half is still missing once setup has begun.
 *
 * It is kept out of the view so the rule can be exercised without React: the
 * view renders the card when the host reports a first run *or* this predicate
 * says the analysis step is still open.
 * @module dsh-plugin-dayflow/client/setup
 */

/** The capture status fields the setup rule reads. */
export interface CaptureSetupState {
  /** The profile's `capture.enabled` master switch. */
  enabled: boolean;
  /** The host's first-run flag: capture off, no Dayflow database, no journal. */
  first_run?: boolean;
}

/** The analysis status fields the setup rule reads. */
export interface AnalysisSetupState {
  /** Where analysis may send frames; `none` keeps analysis off. */
  consent: 'none' | 'cloud' | 'local';
  /** The active model summary; absent while no complete model pair is configured. */
  model?: unknown;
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
 * @param capture - the capture status, or the fields of it this rule reads.
 * @param analysis - the analysis status, or the fields of it this rule reads.
 * @returns whether the card still owes the analysis action.
 */
export function needsAnalysisSetup(capture: CaptureSetupState, analysis: AnalysisSetupState): boolean {
  const setupStarted = capture.enabled === true || capture.first_run === true;
  const analysisMissing = analysis.consent === 'none' || analysis.model === undefined;
  return setupStarted && analysisMissing;
}
