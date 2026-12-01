# The real week on `v0.14.0` — the seven-day replacement validation

[← Back to README](../README.md) · [Migration](MIGRATION.md) · [Runbook](RUNBOOK.md) ·
[Panel](PANEL.md) · [Native capture](NATIVE_CAPTURE.md) ·
[Cutover rehearsal](CUTOVER_REHEARSAL.md) · [Roadmap](ROADMAP.md)

> **Status: the manual to run before 1.0.0; not yet run.** This page is the
> owner-facing record for **seven consecutive Dayflow days on the tagged
> `v0.14.0` tree**. Its completion —
> **"REAL_WEEK.md completed on v0.14.0 with 7 PASS days"** — is the 1.0.0
> prerequisite and the 1.0.0 gate
> ([`ROADMAP.md`](ROADMAP.md) §1.0.x, [`PATCH_PLAN_1.0.md`](PATCH_PLAN_1.0.md)
> §3's real-week section). The week is a **manual record**: the fixture rehearsal
> ([`CUTOVER_REHEARSAL.md`](CUTOVER_REHEARSAL.md), 20/20 checks), the migration
> smoke ([`MIGRATION.md`](MIGRATION.md) §2), and CI prove the code paths; none of
> them can prove that an **installed** plugin records a real week, analyses it,
> closes the days, restarts, and loses nothing. A FAIL day is a blocking finding:
> it produces `v0.14.1` (the 29th tag) and a re-validated window, and 1.0.0 is
> not cut (it would then be the 30th tag). With no blocking finding, `1.0.0`
> follows a PASS as the 29th tag.
>
> **What the week proves.** The plugin, installed from the `v0.14.0` tag into a
> profile, either (a) imports an existing Dayflow app's history and switches to
> its own journal in one panel click, or (b) starts as a fresh capture-enabled
> profile with no Dayflow database; then for seven full Dayflow days it captures,
> analyses (text-only), closes each day and the Monday week, survives at least
> two host restarts and a pause/resume, and keeps every count intact. **What it
> does not prove:** pixels / image admission (D11 stays open; the line is
> text-only), npm availability (the registry still answers `404`), automatic
> conversion of an existing profile (the click is the explicit act), a resident
> menu-bar app (capture runs inside the DSH host and stops with it), or another
> machine / macOS version.

---

## 1. Before the week (one sitting, before Day 0)

### 1.1 Freeze the tree

The week runs on the **tag**, not on `main`. Build it once and do not rebuild or
check out anything else during the week: a behaviour change under the record is
the finding the week exists to avoid.

```sh
git fetch --tags
git checkout v0.14.0
git describe --tags --exact-match            # v0.14.0
node -p "require('./package.json').version"  # 0.14.0
npm ci
npm run build
npm test                                     # 853 pass / 0 fail on v0.14.0
npm run typecheck                            # exit 0
npm run check:package                        # check-package: ok
```

Record in the week file: the tag, the commit it points at
(`git rev-parse 'v0.14.0^{commit}'`), `git status --porcelain`, Node version,
macOS version, and the DSH host version. The build must come from the tag:
`git diff v0.14.0 -- src/ scripts/` should be empty (the version line above
covers `package.json`), and a source change under the record is the finding this
freeze exists to avoid (later
**docs-only** commits on `main` do not matter, but if you want the cleanest
record, build a pristine worktree — `git worktree add /tmp/dayflow-v0.14.0
v0.14.0` — and point the profile's symlink at it). The shipped shape to
confirm: **853/853** tests, **28** unique host Fetch routes (29 method entries: 13 `GET` + 16 `POST`),
schema **v10**, 5 commands, 23 tools, 8 skills. A different number on the tag is
a finding, not a routine bump. Installation from the checkout is in the
[README](../README.md#install); the operator health checks are
[`RUNBOOK.md`](RUNBOOK.md) §1.

### 1.2 Run the migration smoke first (it changes nothing)

The smoke is the safe rehearsal of the import: it reads the Dayflow database
**read-only** into a temporary journal, reads the month and a day back through
the owned backend, prints counts, and deletes the copy. It never touches the real
journal, the profile, or capture.

```sh
node scripts/migration-smoke.mjs \
  --record "/tmp/dayflow-migration-smoke-$(date +%F).json"
```

Expected end: `MIGRATION SMOKE PASS` and exit code `0`. Record the output lines
that matter: source path and size, import seconds, **imported rows**, skipped
source tables, and the owned read-back (`days` / `days with data` / `cards`). The
`--record` JSON is **counts-only** — no card titles, summaries, or app names —
and is safe to keep with the week file. A `MIGRATION SMOKE FAIL` stops the week
before it starts; the failure modes and fixes are
[`MIGRATION.md`](MIGRATION.md) §2 and §6. On this Mac's **190.4 MB** database the
recorded baseline is about **8.5 s / 110,995 rows** (a later run differs — the
app keeps recording); the smoke itself never writes the profile.

### 1.3 Back up before any click

The import is additive and read-only towards the app, but back up anyway: the
week's data-integrity section (§5) compares against these files.

| What | How | Where |
| --- | --- | --- |
| Dayflow app database | quit the Dayflow app, then `sqlite3 "$HOME/Library/Application Support/Dayflow/chunks.sqlite" ".backup '/path/dayflow-app-backup.sqlite'"` — or `cp` the app's whole support directory while it is quit | outside the repository and outside `$DSH_HOME` |
| Owned journal (if it exists) | `sqlite3 "${DSH_HOME:-$HOME/.dsh}/dayflow/journal.sqlite" ".backup '/path/dayflow-journal-day0.sqlite'"` | outside the repository |
| Profile patch | copy the profile's `cordis.patch.yml` (the plugin's row) next to the backups | `$DSH_HOME/profiles/<profile>/cordis.patch.yml` |
| Disk space | `df -h` — the import needs roughly the source row size plus transaction headroom (94.2 MiB of journal for the 190.4 MB database above) | — |

If no owned journal exists yet, record that ("absent") instead: the migration
creates it. The backups are the recovery point; the journal restore steps are in
§6 and in [`RUNBOOK.md`](RUNBOOK.md) §4.

### 1.4 Pick the profile and name the route

The week validates one profile; name it in the record. Two routes are valid and
the record must say which one ran (this is the "names the technique" requirement
in [`PATCH_PLAN_1.0.md`](PATCH_PLAN_1.0.md) §4 Q4):

- **Route A — migration (this page's Day 0, the real replacement for an existing
  Dayflow user).** The profile sees the real Dayflow database and the owned
  journal holds no activity, so the panel reports `migration_needed` and offers
  **Import Dayflow history and switch**. Use the profile the owner intends to
  keep (the daily `web` or `desktop` profile), or a copy of it that still sees the
  same `databasePath`.
- **Route B — fresh first run (no Dayflow database).** A throwaway profile whose
  `databasePath` points at a path that does not exist — never delete or move the
  app's support directory — reports `first_run` and shows the first-run card. The
  Day 1–7 checks are identical.

Either route runs **on the tagged `v0.14.0` build**, and either way the Dayflow
app is **quit for the week** after the import, so the week proves the replacement
rather than a mirror. If the app is left running, say so in the record and expect
its own writes to its database (§5).

The negative check for the *other* route is part of the week too: a profile with
the Dayflow database present and capture off (`source: dayflow`) must still read
the app's data unchanged, and a default profile must still record nothing.

## 2. Day 0 — the switch (about 15 minutes, owner at the machine)

Day 0 is setup, not part of the seven counted days. Record each act's result in
the week file and in the Day 0 row of the sign-off table (§7).

1. **Start the host and open the panel.** Restart `dsh web` (or quit/reopen the
   Desktop App) so the freshly built `v0.14.0` plugin loads, then open the header
   **Dayflow** button. On a pending migration the panel opens on **Journal
   insights** by itself, where the setup card lives ([`PANEL.md`](PANEL.md)
   § First-run setup).
2. **Record the pre-click state.** Read the capture status
   (`GET /api/dayflow/capture/status`) through the card and the capture line:
   `source`, `dayflow_database_present`, `migration_needed`,
   `owned_journal_present`, `owned_activity_count`, `permission`, plus the
   analysis line and the close-state line. This is the "before" snapshot.
3. **Grant Screen Recording first.** System Settings → Privacy & Security →
   **Screen Recording** → allow **DeepSeek Harness**, then reload. If it is
   denied, the `v0.14.0` card turns amber, names that path, links **Open System
   Settings** / **打开系统设置**, and renders **Start native capture** disabled as
   **Screen Recording permission is off** / **屏幕录制权限未开启** — record that
   state and the round trip, because it is the permission-aware card the tag
   exists for. The import itself is **not** blocked by a denied permission (it
   copies database rows, not the screen), but capture cannot start without it.
4. **Click the import.** The card shows **Replace the Dayflow app** /
   **迁移并取代 Dayflow app** with one action: **Import Dayflow history and
   switch** / **导入 Dayflow 历史并切换**. Click it; while the synchronous import
   runs the button is disabled and reads **Importing…**. Wait for the answer — do
   not close the panel. On success it reports **Imported {rows} rows into the
   owned journal.** Record: **rows imported**, **elapsed** (measured full minutes
   or seconds; the recorded baseline is 8–15 s once for a database this size),
   the success copy, and whether the plugin restarted (the card asks for a
   reload). On failure the card says **Could not import the Dayflow history**
   plus the reason and writes no configuration; retry is safe (additive and
   idempotent), and two failures is a FAIL to investigate.
5. **Reload and record the post-import state.** After the reload: `source` is
   `owned`, `dayflow_database_present` is still true for Route A, `migration_needed`
   is false, `capture.enabled` is true, the owned journal exists, and
   `owned_activity_count` matches the imported rows. Record the same status
   fields as step 2 as the "after" snapshot; take the **Day 0 journal backup**
   (this is the data-integrity baseline for §5).
6. **Enable cloud analysis.** The same card switches to **Finish enabling
   analysis** / **完成分析启用** with **Enable cloud analysis** /
   **启用云端分析**. Click it: it writes `analysis.consent` (cloud), the
   provider/model pair taken from the host's own default model selection, and
   `models: []`, then restarts. Reload and record the analysis line's consent and
   active model. Leaving analysis at `consent: none` is a valid end state for the
   plugin, but **not for this week**: the week validates analysis, so it must be
   on. The manual pair and local-consent variants are in
   [`PROVIDERS.md`](PROVIDERS.md).
7. **Quit the Dayflow app** and confirm the replacement: the panel's month view
   still paints the imported days and the day view opens their cards, with the
   app closed. From here the app is optional.
8. **Try Quick look.** In the day view, open a card's **Quick look** play
   button. An imported Dayflow card replays the clips the app recorded for that
   card's interval (read-only, local); a native card plays its captured frames.
   Record the kind shown (video / frames / empty), whether playback worked, and
   that nothing was uploaded or analysed from the dialog.
   With native video enabled, a card recorded by this plugin should now show
   **video** (its own segmented mp4) rather than only frames; record the kind.
9. **Confirm the first frames.** Within a few capture intervals (default
   `capture.intervalSeconds: 45`), the capture line's today frame count moves and
   `screenshots` rows with `source_id = 'native'` appear. If the line says
   permission needed, return to step 3.
10. **Close Day 0** with the pre/post status block, the import numbers, the
    backup paths, the analysis pair, and the Quick look result in the week file.
    Day 1 starts at the next local **04:00** boundary.

If the owner validated Route B instead, Day 0 is steps 1, 3, 6, 7, 8 plus the
first-run card's **Start native capture** action, and the record says `first_run`
rather than `migration_needed`.

## 3. Daily checks — Day 1 to Day 7

Record at the **same local time every day** (for example 18:00), and name the
Dayflow day you are reporting: a day runs **04:00–04:00 local**, not midnight to
midnight. A day is counted only when it is a full Dayflow day after Day 0, so Day
1 starts at the 04:00 boundary after the switch.

Run this block once a day (it is all read-only) and copy the numbers beside the
panel readings:

```sh
J="${DSH_HOME:-$HOME/.dsh}/dayflow/journal.sqlite"
sqlite3 -header -column "$J" <<'SQL'
SELECT date('now','localtime','-4 hours') AS dayflow_day;

SELECT COUNT(*) AS frames_today
FROM screenshots
WHERE source_id = 'native'
  AND date(captured_at,'unixepoch','localtime','-4 hours')
      = date('now','localtime','-4 hours');

SELECT status, COUNT(*) AS jobs
FROM analysis_jobs
WHERE day = date('now','localtime','-4 hours')
GROUP BY status ORDER BY status;

SELECT SUM(attempts > 0) AS calls,
       COALESCE(SUM(input_tokens),0) AS input_tokens,
       COALESCE(SUM(output_tokens),0) AS output_tokens
FROM analysis_jobs WHERE day = date('now','localtime','-4 hours');

SELECT (SELECT COUNT(*) FROM activities)      AS activities,
       (SELECT COUNT(*) FROM observations)    AS observations,
       (SELECT COUNT(*) FROM screenshots)     AS screenshots,
       (SELECT COUNT(*) FROM analysis_jobs)   AS analysis_jobs,
       (SELECT COUNT(*) FROM briefs)          AS briefs,
       (SELECT COUNT(*) FROM automation_runs) AS automation_runs;

SELECT job, day, status, attempts FROM automation_runs
ORDER BY day DESC, job LIMIT 4;

SELECT kind, period_key FROM briefs ORDER BY period_key DESC LIMIT 3;

SELECT version AS schema_version FROM schema_version;
PRAGMA integrity_check;
SQL
```

The panel is the primary reading; the SQL is the corroboration. Keep **one row
per day** in the table below.

| Day | Date (Dayflow) | Frames today | `analysis_jobs` queued/running/complete/failed/skipped | `activities` / `observations` | Prev. day close (standup + reflection) | Weekly close (Mon only) | Calls / tokens | Panel month · week · day · insights | Plugin log | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | | | | | | n/a | | | | |
| 2 | | | | | | n/a | | | | |
| 3 | | | | | | n/a | | | | |
| 4 | | | | | | n/a | | | | |
| 5 | | | | | | | | | | |
| 6 | | | | | | n/a | | | | |
| 7 | | | | | | n/a | | | | |

What each column means on a PASS day:

- **Frames today** — the panel capture line's today count and the SQL count agree
  and are **> 0** on a day the owner used the Mac. A `0` on a working day is a
  finding unless the Mac was off/away (record why; the engine skips locked,
  idle, paused, and paused-app ticks by design —
  [`NATIVE_CAPTURE.md`](NATIVE_CAPTURE.md)).
- **`analysis_jobs`** — the day's jobs by status. The normal end state is every
  window `complete` or `skipped` (a skip carries its gate reason), **no `failed`**
  without an explained transient (retry/catch-up), and nothing left
  `queued`/`running` at the end of the day. `attempts` shows retries.
- **`activities` / `observations`** — the totals grow day over day on working
  days; existing days never shrink. This is the card count the panel reads.
- **Previous day close** — the 04:00 boundary runs the close for the day just
  ended: an `automation_runs` row `job='day_close'` `complete` for that day, a
  `daily_standup_entries` row for it, a day reflection
  (`reflections`, `kind='day'`, `period_key=<day>`), and the matching review
  items/task sessions. The panel's **Close history** and **Briefs** blocks are
  the visible form. **The day brief in the panel is rendered from the standup
  entry** — the `briefs` table itself only gains a `week` row, when the Monday
  close runs.
- **Weekly close (Mon only)** — when the window crosses a Monday 04:00, exactly
  one `automation_runs` `job='week_close'` `complete`, exactly one `briefs` row
  with `kind='week'` and `period_key` = that Monday, and its body/`payload_json`
  carry the memory-health digest. The `lint` run completes too. **No weekly
  reflection is expected** — the automation writes the day reflection only. If
  the seven-day window contains no Monday, record `n/a`; that is not a FAIL.
- **Calls / tokens** — the analysis line's `N/120 calls · Xk/200k tokens`
  (`analysis.maxCallsPerDay`, `analysis.dailyTokenBudget`) and the SQL sums
  agree. Amber **Daily token budget reached** is valid only with the matching
  numbers; a silent budget crossing or a call count past the cap is a finding.
- **Panel views** — **Month** paints the days, **Week** shows the swim lanes,
  **Day** opens the day's cards, **Journal insights** shows the three status
  lines, tasks, queue, memory, reflections, briefs, and close history, with no
  error line and a working refresh. A view that fails to render is a finding.
- **Plugin log** — the terminal running `dsh web` (or the Desktop App's log)
  shows no `dayflow` error, no journal-open/schema error, no `database is locked`
  that stops capture, and no unhandled rejection. Record any line and its time.

Also record daily: the current **`capture_state`** pause flag (not paused), the
frames directory's size if `keepFramesDays` is not `0` (with `0`, analysed frame
files are deleted by design — the `screenshots` rows stay), and one line on what
the owner actually did that day (a journal note, not a card title) so a zero day
has context.

## 4. Restarts, pause/resume, and recovery (at least two restarts)

The week needs **at least two host restarts**: one mid-day, and one **across a
display sleep/lock** (leave the Mac, let the display sleep, come back, restart or
wake the host). A restart is the moment the engine, the worker, and the scheduler
rebuild their state from the journal, so it is where loss or duplication shows.

For each restart:

1. **Before:** record the count block (§3 SQL), today's frame count, the last
   two `automation_runs` rows, and the day's last activity row (`id`, day,
   `start_ts`).
2. **Restart:** quit and reopen the Desktop App, or stop and start `dsh web`.
   For the display-sleep restart, lock/sleep the Mac with capture on, wake it,
   then restart the host.
3. **After:** reload the panel and compare. PASS requires **every existing count
   identical** (the restart delta is zero), today's frame count continues (it
   must not reset or disappear), capture reads **recording**, the analysis worker
   resumes (finished calls counted once — `analysis_jobs.job_key` is unique, so a
   window cannot be analysed twice), the close-state line is intact, and no
   duplicate card appears (the `activities`/`observations` totals do not jump by
   rows that already existed; uniqueness is `(source_id, source_key)`).
4. **Pause/Resume:** click **Pause** in the capture strip, wait at least two
   capture intervals (≥ 90 s) and confirm the today frame count and `screenshots`
   total stop moving; pause again and **restart while paused** — the flag is
   persisted in `capture_state`, so capture must stay paused after the restart;
   click **Resume**, wait two intervals, and confirm frames and rows resume. A
   pause that does not stop rows, or a resume that does not, is a finding.

Record each restart as a row: `when · what was restarted · counts before/after ·
delta · capture resumed (yes/no) · duplicates (none/n) · pause round trip
(ok/no)`. Any non-zero delta or duplicate is a **blocking finding** for the week.

## 5. Data integrity (daily and at Day 7)

The owned journal is a normal SQLite file; the week's claim is that it only
grows, never loses or duplicates a row, and stays readable.

1. **Counts against the Day 0 backup.** Take a `.backup` snapshot at Day 0
   (post-import) and again at Day 7, then compare the same six counts the week
   tracks: `activities`, `observations`, `screenshots`, `analysis_jobs`,
   `briefs`, `automation_runs`. PASS: every count is **greater than or equal to**
   the Day 0 snapshot (append-only), no count ever falls between daily records,
   and the six totals are plausible against the days recorded (screenshots grow
   with capture, `analysis_jobs` with windows, `briefs` only on a Monday).
2. **Integrity and schema.** `PRAGMA integrity_check;` answers `ok` and
   `SELECT version FROM schema_version;` answers **10** every day. A schema error
   or a version other than 10 is a blocking finding; the schema is forward-only,
   so there is no downgrade path — only a restore of the Day 0 backup.
3. **No duplicates, no fabrications.** `(source_id, source_key)` is `UNIQUE` on
   the capture/import rows (`activities`, `observations`, `screenshots`), so a
   re-run or a restart cannot silently double a row; the restart comparison (§4)
   and `integrity_check` are the evidence. Spot check that the past days'
   `activities` counts never changed except by new rows, and that no `is_deleted`
   flips happened (`SELECT COUNT(*) FROM activities WHERE is_deleted != 0`
   should stay at its baseline).
4. **Dayflow source untouched.** If the app is quit for the week (recommended),
   record the app database's **size and mtime** at Day 0 and at Day 7: they must
   be identical, and the import only ever read it (`readOnly`, `PRAGMA
   query_only = 1`, one snapshot — [`MIGRATION.md`](MIGRATION.md) §5). If the app
   was left running, record that its writes are its own and exclude it from the
   "unchanged" check.
5. **Backups restore.** At least confirm the Day 0 backup opens and reports
   schema **v10** (`sqlite3 <backup> 'SELECT version FROM schema_version;'`) —
   a backup that cannot be opened is not a backup. The full restore drill is §6.

The week's record carries the six counts at Day 0 and Day 7, the integrity
answers, the source-database sizes/mtimes, and where the backups live.

## 6. Rollback drill (recommended, not optional for 1.0.0 confidence)

The switch is configuration-first and reversible; run the drill **after** a PASS
week on one day, before the 1.0.0 sign-off, and record it. Do it on the validated
profile with the Day 7 journal backed up first.

1. **Back up** the owned journal (`.backup` to a timestamped file outside the
   repository) and copy the profile patch.
2. **Switch back to the app:**

   ```yaml
   - id: dayflow
     config:
       source: dayflow
       dayflow: true
       capture:
         enabled: false
   ```

   Write the selector pair **consistently** — the resolved config refuses a
   disagreeing `source`/`dayflow` pair (`source and dayflow disagree; use one
   backend selector.`). Reload/restart.
3. **Verify the rollback:** the panel reads the Dayflow app's data again; the
   days captured natively are **hidden while on `dayflow`** (they live only in
   the owned journal) but the owned journal file is **kept, not deleted** — its
   counts are identical to the pre-drill backup. The Dayflow app database was not
   written by the plugin.
4. **Switch forward again:** `source: owned`, `dayflow: false`,
   `capture.enabled: true`; reload/restart. The owned journal reads everything
   again, including the days captured before the drill, and capture resumes.
   Record that both transitions were configuration-only and the journal counts
   were unchanged across them.
5. **Journal restore drill (on a copy, never on the live file).** Confirm the
   documented restore procedure works without endangering the week's data: stop
   the host, copy the Day 0/Day 7 backup to a **scratch path**, point a throwaway
   profile's `journalPath` at that copy, start the host, and confirm the owned
   backend reads it (schema v10, the month paints). The live restore command, for
   a real emergency only, is in [`RUNBOOK.md`](RUNBOOK.md) §4: stop the host,
   copy the backup over `journal.sqlite`, `chmod 600`, restart, and check the
   schema.

A rollback that deletes rows, loses the owned journal, or cannot be switched
forward again is a blocking finding; a rollback that hides native days while on
`dayflow` is expected behaviour, not loss.

## 7. PASS/FAIL and sign-off

### 7.1 The verdict

A day is **PASS** only when every row of its §3 record holds: frames recorded on
a working day, no unexplained `failed`/stuck analysis job, activities and
observations grew, the previous day's close complete (standup + day reflection),
the Monday week close complete when the window crossed a Monday, calls and tokens
inside the caps, all four panel views rendered, and no plugin error in the log.

A day is **FAIL** if any of these happened, and the **week is FAIL** with it:

- any lost or duplicated row, or a non-zero restart delta (§4);
- a full day with no captured frames or no analysed windows that cannot be
  explained by the owner being away or the capture gates (permission, consent,
  pause) behaving as documented;
- a host crash or a plugin-caused restart, or capture that stops silently;
- a journal/schema error, `PRAGMA integrity_check` not `ok`, or a schema version
  other than 10;
- a panel route/view that fails, or a close that never runs while the analysis
  stack is mounted.

**Any FAIL day means 1.0.0 is not cut.** The finding is a **blocking fix** —
`v0.14.1` (the 29th tag) with the affected window **re-validated**, which shifts
`v1.0.0` to the 30th tag; with no blocking finding, 1.0.0 follows a PASS as the
29th tag. A week with a fix in it restarts the seven counted days
on the fixed tree. This is the same rule the fixture rehearsal states: data loss
is a blocking finding, not a note.

### 7.2 Day 0 and the daily verdicts

| Day | Date | Status the panel showed | Import rows / elapsed | Status fields (`source`, `migration_needed`, `owned_activity_count`, `permission`) | Verdict |
| --- | --- | --- | --- | --- | --- |
| 0 | | | | | |

| Day | Date | Verdict (PASS/FAIL) | Notes / deviation |
| --- | --- | --- | --- |
| 1 | | | |
| 2 | | | |
| 3 | | | |
| 4 | | | |
| 5 | | | |
| 6 | | | |
| 7 | | | |

### 7.3 1.0.0 sign-off

Fill this block only when the week is over. **The 1.0.0 gate is this block
completed with 7 PASS days and no blocking finding** — nothing in CI, the
rehearsal, or the migration smoke substitutes for it.

| Field | Value |
| --- | --- |
| Week window (Day 1 start 04:00 → Day 7 end 04:00, local) | |
| Validated tag / commit | `v0.14.0` / |
| Package version · DSH host · Node · macOS | 0.14.0 · · · |
| Profile under test (web/desktop) and route (A migration / B fresh first run) | |
| Days PASS | / 7 |
| Host restarts performed (mid-day + across display sleep/lock) | / 2 |
| Journal at Day 7: `PRAGMA integrity_check` · schema version | / |
| Six-count compare Day 0 → Day 7 (no loss, no duplicate) | |
| Backups taken (Dayflow app · Day 0 journal · Day 7 journal) and opened | |
| Rollback drill (§6) | done / not done |
| Dayflow app database unchanged (quit for the week) | yes / n/a (app left running) |
| Blocking findings | none / n |
| **1.0.0 go / no-go** | **GO** only if 7/7 PASS, zero restart loss, integrity ok, no blocking finding; otherwise **NO-GO** with the finding and its fix tag |
| Owner | |
| Date · operator | |

**GO** moves the line to the 1.0.0 release patch
([`PATCH_PLAN_1.0.md`](PATCH_PLAN_1.0.md) §1.0.0: a release commit and docs, no
functional diff from `v0.14.0`). **NO-GO** keeps the tree frozen, opens
`v0.14.1` with the blocking fix, and restarts the week after the fix. A GO with
deviations is allowed only when every deviation is written down here and in
[`CUTOVER_REHEARSAL.md`](CUTOVER_REHEARSAL.md)'s deviations paragraph, and none
of them is a loss.

## 8. Where the record lives

- **Keep the working record outside the repository**, for example
  `/tmp/dayflow-real-week-<start-date>.md` (start date = Day 1). It holds the
  pre/post status blocks, the import numbers, the seven daily rows, the restart
  rows, the integrity counts, and this sign-off block.
- **No PII in the record.** Counts, timings, versions, status-field values, and
  verdicts only — no card titles, summaries, window titles, app names, journal
  text, credentials, or paths containing the owner's name. The migration smoke's
  `--record` JSON is already counts-only, so it can be kept beside the file; the
  terminal's `sample:` card title must not be copied into it.
- **The repository gets the verdict, not the raw notes.** When the week is done,
  the sign-off summary and the deviations paragraph are copied into
  [`CUTOVER_REHEARSAL.md`](CUTOVER_REHEARSAL.md) §6 as the real-profile row the
  rehearsal always planned (operator, macOS, permission, frames, cards, standup,
  brief, reflection, proposals, restart loss, verdict) and into
  [`ROADMAP.md`](ROADMAP.md) §1.0.x and
  [`PATCH_PLAN_1.0.md`](PATCH_PLAN_1.0.md)'s real-week section as "completed on
  `v0.14.0` with 7 PASS days". Do not commit the `/tmp` file itself; the raw
  record may be kept in the owner's private storage.
- **One record per attempt.** A failed week keeps its file (rename it
  `<start-date>-attempt-<n>.md`); the re-validated window starts a new one. The
  1.0.0 cut links the record that passed.

## 9. Related pages

- [`MIGRATION.md`](MIGRATION.md) — run the smoke, then the card's import, then
  analysis; read-only source, backup/rollback, idempotent retry, troubleshooting.
- [`RUNBOOK.md`](RUNBOOK.md) — the health checks (§1), the safe switches, the
  data/backup paths and the restore procedure (§4), upgrades, and rollback (§6).
- [`PANEL.md`](PANEL.md) — the month/week/day/insights views, the three status
  lines, the first-run/migration card and its exact copy, and the 28 unique routes / 29 method entries.
- [`NATIVE_CAPTURE.md`](NATIVE_CAPTURE.md) — what the engine records, the gates
  that make a tick skip, retention, the analysis ledger, and the closes.
- [`CUTOVER_REHEARSAL.md`](CUTOVER_REHEARSAL.md) — the fixture chain (20/20) and
  the real-profile row this week fills; its v0.8.4 baseline stays historical.
- [`ROADMAP.md`](ROADMAP.md) §1.0.x and [`PATCH_PLAN_1.0.md`](PATCH_PLAN_1.0.md)
  §3's real-week section — the line this manual gates; 1.0.0's scope and the tag
  order.
- [`OWNER_DECISIONS.md`](OWNER_DECISIONS.md) — D10, the replacement authorisation
  this week validates; D11 (pixels) stays open and off this line.
- [`PROVIDERS.md`](PROVIDERS.md) — what cloud analysis sends and the
  provider/model variants; [`CONFIGURATION.md`](CONFIGURATION.md) — every key
  named here.
