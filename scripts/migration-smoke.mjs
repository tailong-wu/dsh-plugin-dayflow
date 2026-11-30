#!/usr/bin/env node
/**
 * Migration smoke: import a real Dayflow database into a throwaway owned
 * journal and read it back through the owned backend.
 *
 * This is the executable form of the pre-switch check in
 * [`docs/MIGRATION.md`](../docs/MIGRATION.md) §2. It proves the whole read path
 * a replacement of the Dayflow app depends on, without changing anything the
 * plugin will later live on:
 *
 * - `importDayflow` from `lib/journal.js` opens the app's `chunks.sqlite`
 *   read-only (`PRAGMA query_only`), pins one consistent read snapshot, and
 *   imports the supported tables into a **fresh temporary** journal under one
 *   `mkdtemp` directory;
 * - `resolveConfig({source: 'owned', databasePath, journalPath})` from
 *   `lib/config.js` resolves the owned backend the panel reads after the
 *   switch;
 * - `buildPanelMonth` and `buildPanelDay` from `lib/panel.js` read the imported
 *   cards back through that backend, using the same runtime shape the plugin
 *   uses (`config`/`preferences`/`presence`) and `DEFAULT_CATEGORIES` from
 *   `lib/categories.js` as the preference fallback. These reads never edit
 *   (the owned backend reports `edits_enabled: false`) and never create a file;
 * - `lib/day.js` supplies the current Dayflow month (a Dayflow day runs 04:00 to
 *   04:00), so the default `--month` matches what the panel would open on.
 *
 * **Boundaries.** The real owned journal (`$DSH_HOME/dayflow/journal.sqlite`),
 * the profile patch, and the capture engine are never touched: the script has
 * no code path that opens the default journal, writes configuration, captures
 * the screen, or calls a model. The source database is only read. The temporary
 * journal is removed before exit. The only optional write is `--record`, a JSON
 * file of counts, timings, version, and the source path — **no card titles,
 * summaries, apps, categories, or frame data**.
 *
 * ```sh
 * npm run build
 * node scripts/migration-smoke.mjs --record /tmp/dayflow-migration-smoke.json
 * ```
 *
 * Exit codes: 0 PASS, 1 FAIL (import, read, cleanup, or record write), 2 usage
 * error, a missing source database, or a missing built `lib/`.
 * @module scripts/migration-smoke
 */

import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { mkdtemp, rm } from 'node:fs/promises';
import { homedir, tmpdir } from 'node:os';
import { dirname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

/** The repository root, from this file's location (`<repo>/scripts/…`). */
const REPO_ROOT = dirname(dirname(fileURLToPath(import.meta.url)));

/** The one file the temporary journal directory holds. */
const JOURNAL_FILE = 'journal.sqlite';

/** Prefix of the `mkdtemp` directory, so a leaked one is recognizable. */
const TEMP_PREFIX = 'dayflow-migration-smoke-';

/** How many characters of a record's failure reason are kept. */
const FAILURE_REASON_CHARS = 500;

/** How many characters of a card title the console sample keeps. */
const SAMPLE_TITLE_CHARS = 100;

/** How many card apps the console sample lists. */
const SAMPLE_APP_COUNT = 3;

/** A line width the table-count detail wraps at. */
const COUNT_LINE_WIDTH = 100;

/** The indent that lines up count details under a banner value. */
const COUNT_INDENT = ' '.repeat(13);

/** The built modules this smoke drives; each maps to `lib/<name>.js`. */
const LIB_MODULES = ['journal', 'config', 'categories', 'panel', 'day'];

const USAGE = `Migration smoke — import a real Dayflow database into a temporary owned
journal and read it back through the owned backend.

Usage: node scripts/migration-smoke.mjs [options]

Options:
  --source <path>    Dayflow database to read (default: $DAYFLOW_DB, then
                     ~/Library/Application Support/Dayflow/chunks.sqlite)
  --month <YYYY-MM>  month the owned month read opens (default: the current
                     Dayflow month, which is the month containing now with the
                     04:00 day boundary)
  --record <path>    write a JSON record of counts, timings, version, and source
                     path; no card titles, summaries, apps, or categories
                     (recommended: /tmp/…)
  -h, --help         print this help and exit 0

Exit codes: 0 PASS · 1 FAIL (import, read, cleanup, or record write) ·
            2 usage error, missing source database, or lib/ not built.

The source database is opened read-only and imported into one mkdtemp
directory, which is removed before exit. The real owned journal, the profile
patch, and the capture engine are never touched, and no model is called.
Run \`npm run build\` first.`;

/** A caller mistake: bad flag, bad month, missing source, or missing build. */
class UsageError extends Error {
  constructor(message) {
    super(message);
    this.name = 'UsageError';
  }
}

/** The smoke ran but a check failed; the reason is printed and recorded. */
class SmokeError extends Error {
  constructor(message) {
    super(message);
    this.name = 'SmokeError';
  }
}

/** Read an environment variable, treating empty or whitespace-only as unset. */
function envValue(name) {
  const value = process.env[name];
  return typeof value === 'string' && value.trim() !== '' ? value.trim() : undefined;
}

/** Pull one flag's value, accepting `--flag value` and `--flag=value`. */
function takeValue(argv, index, flag) {
  const argument = argv[index];
  const equals = argument.indexOf('=');
  if (equals !== -1) {
    const inline = argument.slice(equals + 1);
    if (inline === '') throw new UsageError(`${flag} needs a value.`);
    return { value: inline, next: index };
  }
  const next = argv[index + 1];
  if (next === undefined || next.startsWith('--')) throw new UsageError(`${flag} needs a value.`);
  return { value: next, next: index + 1 };
}

/** Whether a value is a real `YYYY-MM` month. */
function isMonthKey(value) {
  const match = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(value);
  return match !== null && Number(match[1]) >= 1970;
}

/**
 * Parse the command line.
 *
 * Unknown arguments are a usage error rather than ignored, so a typo cannot
 * silently fall back to the current month or the default source database.
 */
function parseArgs(argv) {
  const options = { help: false, source: undefined, month: undefined, record: undefined };
  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index];
    if (argument === '-h' || argument === '--help') {
      options.help = true;
      continue;
    }
    const flag = argument.startsWith('--') ? argument.split('=')[0] : undefined;
    if (flag === '--source' || flag === '--month' || flag === '--record') {
      const taken = takeValue(argv, index, flag);
      index = taken.next;
      if (flag === '--source') options.source = taken.value;
      else if (flag === '--record') options.record = taken.value;
      else {
        if (!isMonthKey(taken.value)) {
          throw new UsageError(`--month must be YYYY-MM, for example 2026-11 (received ${JSON.stringify(taken.value)}).`);
        }
        options.month = taken.value;
      }
      continue;
    }
    throw new UsageError(`unexpected argument: ${argument}`);
  }
  return options;
}

/**
 * Resolve which Dayflow database to read: `--source`, then `DAYFLOW_DB`, then
 * the app's own path. A relative path resolves from the current directory.
 */
function resolveSourcePath(flagValue) {
  const explicit = flagValue?.trim();
  if (explicit !== undefined && explicit !== '') return resolve(explicit);
  const fromEnvironment = envValue('DAYFLOW_DB');
  if (fromEnvironment !== undefined) return resolve(fromEnvironment);
  return join(homedir(), 'Library', 'Application Support', 'Dayflow', 'chunks.sqlite');
}

/** Shorten a home-directory path for display; the record keeps it absolute. */
function displayPath(path) {
  const home = homedir();
  return path.startsWith(`${home}${sep}`) ? `~${path.slice(home.length)}` : path;
}

/** Point the first `--month` day of a month key. */
function monthOfDate(date) {
  const pad = (value) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}`;
}

/** The current Dayflow month: before 4 AM the day still belongs to yesterday. */
function currentMonth(day) {
  return monthOfDate(day.dayWindowContaining(new Date()).start);
}

/** Every calendar day a `YYYY-MM` month has. */
function daysInMonth(month) {
  const [year, monthNumber] = month.split('-').map(Number);
  return new Date(year, monthNumber, 0).getDate();
}

/** Format an integer with thousands separators. */
function formatCount(value) {
  return String(value).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

/** Format a duration in milliseconds as `12 ms` or `8.9 s`. */
function formatMs(milliseconds) {
  if (!Number.isFinite(milliseconds)) return 'unknown';
  return milliseconds < 1000 ? `${Math.round(milliseconds)} ms` : `${(milliseconds / 1000).toFixed(1)} s`;
}

/** Format a byte count in MiB. */
function formatBytes(bytes) {
  return Number.isFinite(bytes) ? `${(bytes / 1024 / 1024).toFixed(1)} MiB` : 'unknown size';
}

/** Keep an error's own message; never a stack trace (it may carry paths and rows). */
function errorMessage(error) {
  if (error instanceof UsageError || error instanceof SmokeError) return error.message;
  const message = error instanceof Error ? error.message : String(error);
  return message.trim() === '' ? 'unknown failure' : message;
}

/** Truncate one line to a maximum length. */
function truncate(text, maxChars) {
  return text.length <= maxChars ? text : `${text.slice(0, maxChars - 1).trimEnd()}…`;
}

/** The plugin version from the repository's package.json (or `unknown`). */
function readPluginVersion() {
  try {
    const pkg = JSON.parse(readFileSync(resolve(REPO_ROOT, 'package.json'), 'utf8'));
    return typeof pkg.version === 'string' && pkg.version !== '' ? pkg.version : 'unknown';
  } catch {
    return 'unknown';
  }
}

/** The short git HEAD and dirty flag when git answers; nulls otherwise. */
function readGitState() {
  try {
    const head = execFileSync('git', ['rev-parse', '--short', 'HEAD'], {
      cwd: REPO_ROOT,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
    const status = execFileSync('git', ['status', '--porcelain'], {
      cwd: REPO_ROOT,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
    return { head: head === '' ? null : head, dirty: status !== '' };
  } catch {
    return { head: null, dirty: null };
  }
}

/** Load the built modules, or fail with the one command that fixes it. */
async function loadLibrary() {
  try {
    const modules = await Promise.all(
      LIB_MODULES.map((name) => import(new URL(`../lib/${name}.js`, import.meta.url).href)),
    );
    const [journal, config, categories, panel, day] = modules;
    return { journal, config, categories, panel, day };
  } catch (error) {
    if (error?.code === 'ERR_MODULE_NOT_FOUND') {
      throw new UsageError('the built library is missing (lib/). Run `npm run build` first, then re-run this smoke.');
    }
    throw error;
  }
}

/** Print one `label: value` banner line. */
function printBannerLine(label, value) {
  console.log(`  ${label.padEnd(10)} ${value}`);
}

/** Print a wrapped `table count · table count` detail line under a banner label. */
function printCounts(byTable, indent) {
  const entries = Object.entries(byTable).filter(
    ([table, count]) => typeof count === 'number' && count > 0 && typeof table === 'string',
  );
  if (entries.length === 0) return;
  let line = '';
  for (const [table, count] of entries) {
    const piece = `${table} ${formatCount(count)}`;
    if (line === '') {
      line = piece;
    } else if (`${line} · ${piece}`.length > COUNT_LINE_WIDTH) {
      console.log(`${indent}${line} ·`);
      line = piece;
    } else {
      line = `${line} · ${piece}`;
    }
  }
  if (line !== '') console.log(`${indent}${line}`);
}

/** A local `HH:MM` from a card's ISO start/end string. */
function clockTime(iso) {
  const text = typeof iso === 'string' ? iso : '';
  const match = /T(\d{2}:\d{2})/.exec(text);
  return match === null ? '??:??' : match[1];
}

/**
 * Run the smoke.
 *
 * Everything that can be a caller mistake is checked before the first import
 * write: the build, the source path, and the month. Then one temporary
 * directory holds the imported journal for the whole run, and the `finally`
 * block removes it whether the run passed or failed.
 * @param argv - the process arguments after the script path.
 * @returns the process exit code.
 */
async function run(argv) {
  const options = parseArgs(argv);
  if (options.help) {
    console.log(USAGE);
    return 0;
  }

  const library = await loadLibrary();
  const sourcePath = resolveSourcePath(options.source);
  if (!existsSync(sourcePath)) {
    throw new UsageError(
      `no Dayflow database at ${displayPath(sourcePath)}. Pass --source <path>, set DAYFLOW_DB, ` +
        'or open the Dayflow app and let it record something first.',
    );
  }
  let sourceStat;
  try {
    sourceStat = statSync(sourcePath);
  } catch (error) {
    throw new UsageError(`the Dayflow database at ${displayPath(sourcePath)} is unreadable: ${errorMessage(error)}`);
  }
  if (!sourceStat.isFile()) {
    throw new UsageError(`the source is not a file: ${displayPath(sourcePath)}`);
  }
  const month = options.month ?? currentMonth(library.day);

  const pluginVersion = readPluginVersion();
  const git = readGitState();
  const gitLabel =
    git.head === null ? 'unknown' : `${git.head}${git.dirty === null ? '' : git.dirty ? ' (dirty)' : ' (clean)'}`;

  console.log('Migration smoke — Dayflow database into a temporary owned journal');
  printBannerLine('boundary:', 'source read-only · temporary journal · owned-backend reads · no profile write · no capture');
  printBannerLine('plugin:', `${pluginVersion} · git ${gitLabel} · node ${process.version} · ${process.platform}-${process.arch}`);
  printBannerLine('source:', `${displayPath(sourcePath)} (${formatBytes(sourceStat.size)})`);
  printBannerLine('month:', `${month}${options.month === undefined ? ' (current Dayflow month)' : ''}`);

  const tempDirectory = await mkdtemp(join(tmpdir(), TEMP_PREFIX));
  const journalPath = join(tempDirectory, JOURNAL_FILE);
  printBannerLine('journal:', `${displayPath(journalPath)} (temporary; removed before exit)`);

  const observed = {
    importedByTable: null,
    importedRows: null,
    skippedTables: [],
    journalBytes: null,
    ownedActivities: null,
    monthDays: null,
    daysWithData: null,
    cards: null,
    trackedMinutes: null,
    latestDay: null,
    sampleDay: null,
    dayCards: null,
    dayTrackedMinutes: null,
    timingMs: { import: null, month: null, day: null, total: null, cleanup: null },
  };
  const checks = { import: false, monthRead: false, dayRead: false, tempRemoved: false };
  const runStart = Date.now();
  let failure;

  try {
    // 1. Import: the shipped importer opens the source read-only and writes the
    //    temporary journal. It takes the same options the panel's migrate action
    //    passes (minus the profile-specific category list, replaced by the
    //    shipped defaults so no macOS preference is read).
    const importStart = Date.now();
    const report = library.journal.importDayflow({
      sourcePath,
      journalPath,
      categories: library.categories.DEFAULT_CATEGORIES,
    });
    observed.timingMs.import = Date.now() - importStart;
    observed.importedByTable = report.imported ?? {};
    observed.importedRows = Object.values(observed.importedByTable).reduce(
      (sum, count) => sum + (typeof count === 'number' ? count : 0),
      0,
    );
    const skippedEntries = report.skipped ?? [];
    observed.skippedTables = skippedEntries
      .map((entry) => entry.table)
      .filter((table) => typeof table === 'string');
    const skippedSensitive = skippedEntries.some((entry) =>
      typeof entry.reason === 'string' && entry.reason.includes('intentionally not imported'),
    );
    observed.ownedActivities =
      typeof observed.importedByTable.timeline_cards === 'number' ? observed.importedByTable.timeline_cards : 0;

    if (!existsSync(journalPath)) {
      throw new SmokeError('the import reported success but wrote no journal file; the temporary backend cannot be read.');
    }
    observed.journalBytes = statSync(journalPath).size;
    if (observed.ownedActivities === 0) {
      throw new SmokeError(
        'the Dayflow database has no timeline cards to import. Record with the Dayflow app first, ' +
          'or point --source at a database that has at least one day of activity.',
      );
    }
    checks.import = true;

    printBannerLine('import:', `${formatMs(observed.timingMs.import)} · ${formatCount(observed.importedRows)} rows imported`);
    printCounts(observed.importedByTable, COUNT_INDENT);
    if (observed.skippedTables.length > 0) {
      const skipped = observed.skippedTables.join(', ');
      const label = `${formatCount(observed.skippedTables.length)} source tables not imported:`;
      printBannerLine('skipped:', `${label} ${skipped}`);
      if (skippedSensitive) {
        console.log(`${COUNT_INDENT}(credentials, model calls, and chat history are intentionally excluded)`);
      }
    }

    // 2. Resolve the owned backend exactly as the plugin does after the switch,
    //    and read one month through the panel payload the browser gets.
    const config = library.config.resolveConfig({
      source: 'owned',
      databasePath: sourcePath,
      journalPath,
    });
    if (config.source !== 'owned' || config.dayflow !== false) {
      throw new SmokeError(`the owned backend did not resolve (source=${config.source}, dayflow=${config.dayflow}).`);
    }
    const runtime = {
      config,
      preferences: () => ({ categories: library.categories.DEFAULT_CATEGORIES, editsEnabled: false }),
      // The month/day readers never call presence; the runtime carries it
      // because the plugin's runtime shape does.
      presence: () => ({ databasePresent: true }),
    };

    const monthStart = Date.now();
    const monthPayload = library.panel.buildPanelMonth(runtime, month);
    observed.timingMs.month = Date.now() - monthStart;
    const expectedDays = daysInMonth(month);
    if (monthPayload?.month !== month) {
      throw new SmokeError(`the owned month read answered ${String(monthPayload?.month)} instead of ${month}.`);
    }
    if (!Array.isArray(monthPayload.days) || monthPayload.days.length !== expectedDays) {
      throw new SmokeError(
        `the owned month read returned ${String(monthPayload?.days?.length)} days for ${month}; expected ${expectedDays}.`,
      );
    }
    const malformedDay = monthPayload.days.find(
      (day) => !Array.isArray(day?.cards) || typeof day?.tracked_minutes !== 'number',
    );
    if (malformedDay !== undefined) {
      throw new SmokeError(
        `the owned month payload for ${String(malformedDay?.date)} is missing cards or tracked_minutes; the read is incomplete.`,
      );
    }
    const daysWithData = monthPayload.days.filter((day) => day.cards.length > 0);
    observed.monthDays = monthPayload.days.length;
    observed.daysWithData = daysWithData.length;
    observed.cards = monthPayload.days.reduce((sum, day) => sum + day.cards.length, 0);
    observed.trackedMinutes = monthPayload.days.reduce(
      (sum, day) => sum + (typeof day.tracked_minutes === 'number' ? day.tracked_minutes : 0),
      0,
    );
    observed.latestDay = daysWithData.length > 0 ? daysWithData[daysWithData.length - 1] : null;
    checks.monthRead = true;

    printBannerLine(
      'owned:',
      `source=owned (dayflow=false) · month ${month} · ${formatMs(observed.timingMs.month)} · ` +
        `${formatCount(observed.monthDays)} days · ${formatCount(observed.daysWithData)} with data · ` +
        `${formatCount(observed.cards)} cards · ${formatCount(observed.trackedMinutes)} tracked minutes`,
    );

    // 3. Read one day back through buildPanelDay: the migrated day when the
    //    month has data, otherwise today (an empty day is still a valid read).
    const dayStart = Date.now();
    const sampleDay = observed.latestDay === null ? monthPayload.today : observed.latestDay.date;
    observed.sampleDay = sampleDay;
    const dayPayload = library.panel.buildPanelDay(runtime, sampleDay);
    observed.timingMs.day = Date.now() - dayStart;
    if (dayPayload?.date !== sampleDay) {
      throw new SmokeError(`the owned day read answered ${String(dayPayload?.date)} instead of ${sampleDay}.`);
    }
    if (!Array.isArray(dayPayload.cards) || typeof dayPayload.tracked_minutes !== 'number') {
      throw new SmokeError(`the owned day payload for ${sampleDay} is missing cards or tracked_minutes; the read is incomplete.`);
    }
    if (observed.latestDay !== null && dayPayload.cards.length !== observed.latestDay.cards.length) {
      throw new SmokeError(
        `the owned day read returned ${dayPayload.cards.length} cards for ${sampleDay}, but the month read returned ` +
          `${observed.latestDay.cards.length}; the two reads disagree.`,
      );
    }
    observed.dayCards = dayPayload.cards.length;
    observed.dayTrackedMinutes = dayPayload.tracked_minutes;
    checks.dayRead = true;

    printBannerLine(
      'day read:',
      `${sampleDay} · buildPanelDay → ${formatCount(observed.dayCards)} cards · ` +
        `${formatCount(observed.dayTrackedMinutes)} tracked minutes`,
    );
    if (observed.latestDay !== null) {
      const card = observed.latestDay.cards[0];
      const apps = Array.isArray(card.apps) && card.apps.length > 0
        ? ` (${card.apps.slice(0, SAMPLE_APP_COUNT).join(', ')})`
        : '';
      const title = typeof card.title === 'string' && card.title.trim() !== ''
        ? ` · "${truncate(card.title.trim(), SAMPLE_TITLE_CHARS)}"`
        : '';
      printBannerLine(
        'sample:',
        `${observed.latestDay.date} first card ${clockTime(card.start)}–${clockTime(card.end)} · ` +
          `${formatCount(card.duration_minutes ?? 0)} min · ${String(card.category ?? 'uncategorized')}${title}${apps}`,
      );
    } else {
      printBannerLine(
        'sample:',
        `no cards in ${month}. The owned read is verified; pass --month with a month that has data to sample one.`,
      );
      printBannerLine(
        'note:',
        `the owned journal holds ${formatCount(observed.ownedActivities)} imported cards; none fall in ${month}.`,
      );
    }
    observed.timingMs.total = Date.now() - runStart;
  } catch (error) {
    failure = errorMessage(error);
  } finally {
    const cleanupStart = Date.now();
    try {
      await rm(tempDirectory, { recursive: true, force: true });
      checks.tempRemoved = !existsSync(tempDirectory);
    } catch (error) {
      checks.tempRemoved = false;
      if (failure === undefined) {
        failure = `the temporary directory could not be removed: ${errorMessage(error)}`;
      }
    }
    observed.timingMs.cleanup = Date.now() - cleanupStart;
    if (failure === undefined && !checks.tempRemoved) {
      failure = `the temporary journal was left behind at ${displayPath(journalPath)}.`;
    }
  }

  const record = {
    tool: 'migration-smoke',
    formatVersion: 1,
    result: failure === undefined ? 'PASS' : 'FAIL',
    date: new Date().toISOString(),
    pluginVersion,
    gitHead: git.head,
    gitDirty: git.dirty,
    node: process.version,
    platform: `${process.platform}-${process.arch}`,
    sourcePath,
    sourceBytes: sourceStat.size,
    month,
    timingMs: observed.timingMs,
    counts: {
      importedRows: observed.importedRows,
      importedByTable: observed.importedByTable,
      skippedTables: observed.skippedTables,
      journalBytes: observed.journalBytes,
      ownedActivities: observed.ownedActivities,
      monthDays: observed.monthDays,
      daysWithData: observed.daysWithData,
      cards: observed.cards,
      trackedMinutes: observed.trackedMinutes,
      latestDay:
        observed.latestDay === null
          ? null
          : {
              date: observed.latestDay.date,
              cards: observed.latestDay.cards.length,
              trackedMinutes: observed.latestDay.tracked_minutes,
            },
      dayRead: { date: observed.sampleDay, cards: observed.dayCards, trackedMinutes: observed.dayTrackedMinutes },
    },
    checks: { ...checks },
  };
  if (failure !== undefined) record.failureReason = truncate(failure, FAILURE_REASON_CHARS);

  // 4. Optionally write the evidence file. The record is counts-only: no card
  //    title, summary, app, category, or frame ever goes into it.
  let recordedPath;
  let recordFailure;
  if (options.record !== undefined) {
    try {
      const target = resolve(options.record);
      if (target === resolve(tempDirectory) || target.startsWith(`${resolve(tempDirectory)}${sep}`)) {
        throw new SmokeError('--record must not point inside the temporary directory, which is removed when the smoke ends.');
      }
      writeFileSync(target, `${JSON.stringify(record, null, 2)}\n`, 'utf8');
      recordedPath = target;
    } catch (error) {
      recordFailure = errorMessage(error);
    }
  }

  printBannerLine(
    'cleanup:',
    checks.tempRemoved
      ? `temporary journal removed (${formatMs(observed.timingMs.cleanup)})`
      : `temporary journal left behind: ${displayPath(journalPath)}`,
  );
  if (recordedPath !== undefined) {
    printBannerLine('record:', `${displayPath(recordedPath)} (counts only; no card titles)`);
  }
  if (recordFailure !== undefined) {
    printBannerLine('record:', `not written — ${recordFailure}`);
  }

  if (failure === undefined && recordFailure === undefined) {
    console.log(
      'MIGRATION SMOKE PASS — the Dayflow source imported into a temporary journal and the owned ' +
        'backend read it back; the source database and the profile were untouched.',
    );
    return 0;
  }
  console.error(`MIGRATION SMOKE FAIL — ${failure ?? `the record could not be written: ${recordFailure}`}`);
  return 1;
}

try {
  process.exitCode = await run(process.argv.slice(2));
} catch (error) {
  if (error instanceof UsageError) {
    console.error(`Migration smoke: ${error.message}`);
    process.exitCode = 2;
  } else {
    console.error(`Migration smoke: unexpected failure: ${errorMessage(error)}`);
    process.exitCode = 1;
  }
}
