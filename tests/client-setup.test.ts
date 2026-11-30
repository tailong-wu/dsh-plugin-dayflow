/**
 * The setup rules the panel reads without React: when the insights view's setup
 * card still owes the analysis action, when an existing Dayflow database owes
 * its one-shot migration, when the card belongs on screen at all, when a first
 * run or a pending migration should open the insights view, and when a denied
 * macOS Screen Recording permission blocks the card's capture action.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  captureBlockedByPermission,
  needsAnalysisSetup,
  needsMigration,
  showSetupCard,
  shouldOpenSetup,
} from '../src/client/setup.js';
import type { AnalysisSetupState, CapturePermission, CaptureSetupState } from '../src/client/setup.js';

/** A capture status carrying only the fields the rule reads. */
function capture(fields: Partial<CaptureSetupState>): CaptureSetupState {
  return { enabled: false, first_run: false, migration_needed: false, ...fields };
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

test('a first run or a pending migration opens the panel on the setup entry', () => {
  // A new install has no calendar data, and the setup card lives in the insights
  // view, so the host's first_run flag moves the opening view there.
  assert.equal(shouldOpenSetup(capture({ enabled: false, first_run: true })), true);
  // Capture can already be on while the first-run flag is still read (a write
  // landed but the plugin has not restarted yet); either signal opens the entry.
  assert.equal(shouldOpenSetup(capture({ enabled: true, first_run: true })), true);
  // An existing Dayflow user has a database but no owned data, so the migration
  // card is the setup entry and the panel opens on it as well.
  assert.equal(shouldOpenSetup(capture({ enabled: false, migration_needed: true })), true);
  assert.equal(shouldOpenSetup(capture({ enabled: true, migration_needed: true })), true);
});

test('a machine with no setup step left keeps the calendar default', () => {
  // Capture on with no first run and no pending migration is past the setup
  // entry: nothing still owes the card, so the panel keeps the calendar.
  assert.equal(shouldOpenSetup(capture({ enabled: true, first_run: false })), false);
  // Capture deliberately off is not a setup need, so the panel does not jump.
  assert.equal(shouldOpenSetup(capture({ enabled: false, first_run: false })), false);
  // A migration that has already run, or was never owed, does not move the view.
  assert.equal(shouldOpenSetup(capture({ migration_needed: false })), false);
  // A host that predates both additive fields reports nothing.
  assert.equal(shouldOpenSetup({ enabled: false }), false);
});

test('only the host signal marks a pending migration', () => {
  // The migration is the host's call: a Dayflow database exists, the owned
  // journal holds nothing, and capture has not taken over. The client must never
  // infer it from the source fields, so the flag alone decides.
  assert.equal(needsMigration(capture({ migration_needed: true })), true);
  assert.equal(needsMigration(capture({ migration_needed: false })), false);
  // A host that predates the additive field reports nothing.
  assert.equal(needsMigration({ enabled: false }), false);
  // Capture being on or off does not change what the flag says; only the host
  // knows whether the Dayflow database was already imported.
  assert.equal(needsMigration(capture({ enabled: true, migration_needed: true })), true);
});

test('a pending migration shows the card without a first run or a started setup', () => {
  // This is the existing-Dayflow upgrade: the database exists (so first_run is
  // false) and capture is off (so the analysis step has not begun). Neither
  // shipped condition shows the card; the migration signal must.
  assert.equal(showSetupCard(capture({ migration_needed: true }), analysis({ consent: 'none' })), true);
  // A manually configured analysis does not replace the import action either.
  assert.equal(
    showSetupCard(
      capture({ migration_needed: true }),
      analysis({ consent: 'cloud', model: { provider: 'deepseek', model: 'chat' } }),
    ),
    true,
  );
});

test('the setup card visibility truth table', () => {
  // Every combination of the three starts the one card covers. The expected
  // column is written out, not recomputed from the implementation: a first run
  // and a pending migration each show the card on their own, the analysis half
  // shows it only once setup has begun (capture on or first run), and a machine
  // with capture deliberately off stays quiet.
  const configured = { consent: 'cloud' as const, model: { provider: 'deepseek', model: 'chat' } };
  const rows: Array<{
    label: string;
    capture: CaptureSetupState;
    analysis: AnalysisSetupState;
    expected: boolean;
  }> = [
    {
      label: 'untouched first run, analysis unconfigured',
      capture: capture({ enabled: false, first_run: true }),
      analysis: analysis({ consent: 'none' }),
      expected: true,
    },
    {
      label: 'first run after a manual analysis edit',
      capture: capture({ enabled: false, first_run: true }),
      analysis: analysis(configured),
      expected: true,
    },
    {
      label: 'pending migration, capture off, analysis unconfigured',
      capture: capture({ migration_needed: true }),
      analysis: analysis({ consent: 'none' }),
      expected: true,
    },
    {
      label: 'pending migration, capture off, analysis configured',
      capture: capture({ migration_needed: true }),
      analysis: analysis(configured),
      expected: true,
    },
    {
      label: 'capture on, analysis unconfigured',
      capture: capture({ enabled: true }),
      analysis: analysis({ consent: 'none' }),
      expected: true,
    },
    {
      label: 'capture on, consent without a model',
      capture: capture({ enabled: true }),
      analysis: analysis({ consent: 'local' }),
      expected: true,
    },
    {
      label: 'capture on, analysis configured',
      capture: capture({ enabled: true }),
      analysis: analysis(configured),
      expected: false,
    },
    {
      label: 'migration already imported, analysis configured',
      capture: capture({ enabled: false, migration_needed: false }),
      analysis: analysis(configured),
      expected: false,
    },
    {
      label: 'capture deliberately off, analysis unconfigured',
      capture: capture({ enabled: false }),
      analysis: analysis({ consent: 'none' }),
      expected: false,
    },
    {
      label: 'host that predates both additive fields',
      capture: { enabled: false },
      analysis: analysis({ consent: 'none' }),
      expected: false,
    },
  ];
  for (const row of rows) {
    assert.equal(showSetupCard(row.capture, row.analysis), row.expected, row.label);
  }
});

test('the migration card keeps the analysis step after the restart', () => {
  // The import writes capture.enabled: true and restarts; the host then stops
  // reporting the migration while the consent and model are still missing. The
  // card must still show, and the analysis half must still be the open step, so
  // the two-step replacement does not stop halfway.
  const afterRestart = capture({ enabled: true, first_run: false, migration_needed: false });
  assert.equal(needsMigration(afterRestart), false);
  assert.equal(needsAnalysisSetup(afterRestart, analysis({ consent: 'none' })), true);
  assert.equal(showSetupCard(afterRestart, analysis({ consent: 'none' })), true);
  // Once analysis is configured too, the card has no step left to show.
  assert.equal(
    showSetupCard(afterRestart, analysis({ consent: 'cloud', model: { provider: 'deepseek', model: 'chat' } })),
    false,
  );
});

test('only a denied Screen Recording permission blocks the capture action', () => {
  // The card's capture button writes capture.enabled, but macOS still has to
  // allow recording: with the permission denied the button would be pressed and
  // record nothing, so only that answer disables it and shows the guidance.
  const rows: Array<{ permission: CapturePermission; expected: boolean }> = [
    { permission: 'denied', expected: true },
    { permission: 'granted', expected: false },
    // Unknown is the honest answer when the host could not probe the permission:
    // the shipped action stays reachable rather than being hidden behind a guess.
    { permission: 'unknown', expected: false },
  ];
  for (const row of rows) {
    assert.equal(captureBlockedByPermission(row.permission), row.expected, row.permission);
  }
});

test('a denied permission does not block the migration import', () => {
  // The migration import reads the Dayflow app's database, not the screen, so a
  // denied Screen Recording permission must leave that action reachable while
  // the capture action is blocked. The permission gates one action only: it is
  // not part of the card-visibility or migration rules, which answer as before.
  assert.equal(captureBlockedByPermission('denied'), true);
  const pendingMigration = capture({ enabled: false, first_run: false, migration_needed: true });
  assert.equal(needsMigration(pendingMigration), true);
  assert.equal(showSetupCard(pendingMigration, analysis({ consent: 'none' })), true);
  // A machine that already imported keeps its analysis-only card, and the
  // permission never hides or invents a card step.
  assert.equal(showSetupCard(capture({ enabled: true }), analysis({ consent: 'none' })), true);
});
