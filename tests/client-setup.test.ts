/**
 * The setup rules the panel reads without React: when the insights view's setup
 * card still owes the analysis action, and when a first run should open there.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { needsAnalysisSetup, shouldOpenSetup } from '../src/client/setup.js';
import type { AnalysisSetupState, CaptureSetupState } from '../src/client/setup.js';

/** A capture status carrying only the fields the rule reads. */
function capture(fields: Partial<CaptureSetupState>): CaptureSetupState {
  return { enabled: false, first_run: false, ...fields };
}

/** An analysis status carrying only the fields the rule reads. */
function analysis(fields: Partial<AnalysisSetupState>): AnalysisSetupState {
  return { consent: 'none', ...fields };
}

test('an untouched first run still owes the analysis action', () => {
  // The shipped state: capture off, no Dayflow database, no owned journal. The
  // host reports first_run, so the card is shown and its analysis action is open.
  assert.equal(needsAnalysisSetup(capture({ enabled: false, first_run: true }), analysis({ consent: 'none' })), true);
  // A model selected by a manual profile edit is not enough without the consent.
  assert.equal(
    needsAnalysisSetup(
      capture({ enabled: false, first_run: true }),
      analysis({ consent: 'none', model: { provider: 'deepseek', model: 'chat' } }),
    ),
    true,
  );
  // A consent written ahead of time without a model pair is still incomplete.
  assert.equal(
    needsAnalysisSetup(capture({ enabled: false, first_run: true }), analysis({ consent: 'cloud' })),
    true,
  );
});

test('the card survives the restart that clears first_run', () => {
  // The v0.11.0 break: pressing the capture action writes capture.enabled, the
  // plugin restarts, and the host's first_run flag is false on the next read.
  // The analysis action must still be offered, so the rule answers from the
  // capture switch instead of the flag alone.
  assert.equal(needsAnalysisSetup(capture({ enabled: true, first_run: false }), analysis({ consent: 'none' })), true);
  assert.equal(
    needsAnalysisSetup(capture({ enabled: true, first_run: false }), analysis({ consent: 'cloud' })),
    true,
    'a consent without a model still leaves the step open',
  );
  assert.equal(
    needsAnalysisSetup(capture({ enabled: true, first_run: false }), analysis({ consent: 'local' })),
    true,
    'a local consent needs its model before the card may close',
  );
});

test('a fully configured analysis closes the card', () => {
  // The step is done once the consent is set and the host names the model it
  // would use; the card then belongs to no state and disappears until the next
  // setup need.
  for (const consent of ['cloud', 'local'] as const) {
    assert.equal(
      needsAnalysisSetup(
        capture({ enabled: true, first_run: false }),
        analysis({ consent, model: { provider: 'deepseek', model: 'chat' } }),
      ),
      false,
    );
  }
  assert.equal(
    needsAnalysisSetup(
      capture({ enabled: false, first_run: true }),
      analysis({ consent: 'cloud', model: { id: 'default', provider: 'deepseek', model: 'chat' } }),
    ),
    false,
  );
});

test('a machine that is not on its first run and has capture off stays quiet', () => {
  // Capture deliberately off is not a setup need: the user knows the switch, and
  // resurrecting the first-run card on every disabled profile would be noise.
  assert.equal(needsAnalysisSetup(capture({ enabled: false, first_run: false }), analysis({ consent: 'none' })), false);
  assert.equal(
    needsAnalysisSetup(
      capture({ enabled: false, first_run: false }),
      analysis({ consent: 'cloud' }),
    ),
    false,
  );
  // A host that predates the first_run field renders no card unless capture is on.
  assert.equal(needsAnalysisSetup(capture({ enabled: false }), analysis({ consent: 'none' })), false);
});

test('a first run whose capture switch is already written still asks for analysis', () => {
  // Defensive: the two signals can overlap between a write and the next restart
  // read. Either one starting setup is enough; the analysis step decides.
  assert.equal(needsAnalysisSetup(capture({ enabled: true, first_run: true }), analysis({ consent: 'none' })), true);
  assert.equal(
    needsAnalysisSetup(
      capture({ enabled: true, first_run: true }),
      analysis({ consent: 'cloud', model: { provider: 'deepseek', model: 'chat' } }),
    ),
    false,
  );
});

test('a first run opens the panel on the setup entry', () => {
  // A new install has no calendar data, and the setup card lives in the insights
  // view, so the host's first_run flag moves the opening view there.
  assert.equal(shouldOpenSetup(capture({ enabled: false, first_run: true })), true);
  // The two first-run signals can overlap between a write and the next restart
  // read; the flag alone decides where the panel opens.
  assert.equal(shouldOpenSetup(capture({ enabled: true, first_run: true })), true);
});

test('a machine that is not on its first run keeps the calendar default', () => {
  assert.equal(shouldOpenSetup(capture({ enabled: true, first_run: false })), false);
  // Capture deliberately off is not a setup need, so the panel does not jump.
  assert.equal(shouldOpenSetup(capture({ enabled: false, first_run: false })), false);
  // A host that predates the additive first_run field reports nothing.
  assert.equal(shouldOpenSetup({ enabled: false }), false);
});
