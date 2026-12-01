# Replacing the Dayflow app with the owned journal

[← Back to README](../README.md) · [Panel](PANEL.md) · [Configuration](CONFIGURATION.md) ·
[Providers](PROVIDERS.md)

> **Status: shipped in `v0.11.1` (2026-11-30), tagged in this repository; the npm
> registry still answers `404`.** Checked against `main` @ `fc7c2e6` on
> **2026-11-30**, package **0.11.1**, Node v25.8.1, macOS 15.1 (arm64), against a
> real **190.4 MB** Dayflow database. `scripts/migration-smoke.mjs` completed in
> **9.1 s wall (8.8 s import)** and read **28 days / 418 cards** of the current
> month back through the owned backend. Every number here is a snapshot: the app
> keeps recording (and the plugin keeps capturing), so a later run differs.

An existing Dayflow user needs two steps to stop depending on the app: verify
the import yourself with a throwaway copy, then click one button in the panel.
Both the smoke and the panel action use the same shipped importer
(`importDayflow` in `lib/journal.js`), so the smoke is not a separate code path —
it is the same read, aimed at a temporary journal instead of the real one.

**The short version**

1. `npm run build`, then run [`scripts/migration-smoke.mjs`](../scripts/migration-smoke.mjs)
   (§2). It imports the app's database into a temporary journal, reads the month
   and one day back through the owned backend, and deletes the temporary copy.
   It never touches the real journal, the profile, or capture.
2. In the panel, when the setup card offers **Import Dayflow history and switch**,
   click it (§3). It imports into the real owned journal and writes
   `source: owned` + `capture.enabled: true`; the plugin restarts.
3. Reload the panel and finish the existing analysis step (**Enable cloud
   analysis**) if you want cloud analysis (§4). The Dayflow app itself is now
   optional and can be closed or removed.

## 1. What the switch does

The migration is one read of the app's SQLite database, one write to a
plugin-owned SQLite journal, and one profile edit:

| Act | What happens | Where it is documented |
| --- | --- | --- |
| Import | The app's `chunks.sqlite` is opened **read-only** and its supported tables are copied into `$DSH_HOME/dayflow/journal.sqlite` (or the profile's `journalPath`). One transaction; the source is never modified. | this page §2–§3; [`ARCHITECTURE.md`](ARCHITECTURE.md#owned-journal) |
| Switch | The plugin's profile row is edited to `source: owned`, `dayflow: false`, and `capture.enabled: true`, keeping every other key. The plugin restarts, and the panel asks for a reload. | [`PANEL.md`](PANEL.md#first-run-setup); [`CONFIGURATION.md`](CONFIGURATION.md) |
| Analysis | The migration writes **no** analysis key. After the restart the card offers the shipped analysis step (**Enable cloud analysis**), exactly as on a first run. | [`PROVIDERS.md`](PROVIDERS.md) |

What is copied, and what is deliberately not:

| Source table(s) | Imported? | What it carries |
| --- | --- | --- |
| `timeline_cards`, `observations` | yes | the day's cards: title, summary, category, apps, start/end, evidence |
| `analysis_batches`, `screenshots` | yes | the analysis/capture bookkeeping the day view and status line read. Screenshot **rows** (capture timestamps, file paths, capture state) are imported; the **files they point at are not copied**. The panel's **Quick look** reads a row's file in place and read-only: an imported row still points into the Dayflow app's `recordings` directory (so imported cards replay only while those files stay there), while a native row points into the plugin's own frames directory; the plugin's own recordings are not rows at all and live beside the journal under `$DSH_HOME/dayflow/videos` |
| `daily_standup_entries` | yes | standup rows |
| `day_goals`, `day_goal_categories` | yes | the user's focus goals and category lists |
| `journal_entries`, `timeline_review_ratings` | yes | the user's own journal notes and focused/neutral/distracted marks |
| `categories` | yes | the category names and colours the calendar paints with |
| `chat_messages`, `llm_calls`, and the other app-internal tables | **no** | provider credentials, model call logs, and private chat history; the importer skips them on purpose and reports them. On the 190.4 MB database above, 6 source tables were skipped: `batch_chunks`, `batch_screenshots`, `chat_conversations`, `chat_messages`, `chunks`, `llm_calls` |

Measured sizes: the 190.4 MB app database produced **110,995 imported rows**
(`timeline_cards` 1,874, `screenshots` 103,739, `analysis_batches` 1,273,
`observations` 3,960, `daily_standup_entries` 31, `day_goals` 17,
`day_goal_categories` 68, `timeline_review_ratings` 29, `categories` 4). The
owned journal was **94.2 MiB** on disk — in this run about half the app database's
size, so budget close to the source size plus temporary headroom for the
transaction, and make sure the disk is not full. Frame files are not copied, so
the journal can be much smaller than the app's recordings directory.

The imported journal is a **portable copy**, not a link: once the import is
complete and `source: owned` is set, the plugin reads only its own journal. The
app's database is left untouched, the app can stay open during the import, and
the app becomes optional afterwards.

## 2. Before you switch: run the smoke (it changes nothing)

`scripts/migration-smoke.mjs` is the executable form of this page. It is a
**safe, read-only rehearsal**: it imports the app's database into one `mkdtemp`
directory, reads that copy through the real owned backend, prints what it found,
and removes the directory. It never opens the real owned journal, never writes
the profile, never starts capture, never calls a model, and never needs the
Screen Recording permission.

Prerequisites: the checkout must be **built** (`lib/` is gitignored) and Node
≥ 22.5 (the package's `engines`). Checked on Node v25.8.1.

```sh
npm run build
node scripts/migration-smoke.mjs \
  --record "/tmp/dayflow-migration-smoke-$(date +%Y-%m-%d).json"
```

A real `PASS` on the 190.4 MB database (one run, trimmed):

```text
Migration smoke — Dayflow database into a temporary owned journal
  boundary:  source read-only · temporary journal · owned-backend reads · no profile write · no capture
  plugin:    0.11.1 · git fc7c2e6 (dirty) · node v25.8.1 · darwin-arm64
  source:    ~/Library/Application Support/Dayflow/chunks.sqlite (181.6 MiB)
  month:     2026-11 (current Dayflow month)
  journal:   /var/folders/…/dayflow-migration-smoke-…/journal.sqlite (temporary; removed before exit)
  import:    8.8 s · 110,995 rows imported
             analysis_batches 1,273 · timeline_cards 1,874 · screenshots 103,739 · daily_standup_entries 31 ·
             observations 3,960 · day_goals 17 · day_goal_categories 68 · timeline_review_ratings 29 ·
             categories 4
  skipped:   6 source tables not imported: batch_chunks, batch_screenshots, chat_conversations, chat_messages, chunks, llm_calls
             (credentials, model calls, and chat history are intentionally excluded)
  owned:     source=owned (dayflow=false) · month 2026-11 · 125 ms · 30 days · 28 with data · 418 cards · 12,682 tracked minutes
  day read:  2026-11-30 · buildPanelDay → 3 cards · 60 tracked minutes
  sample:    2026-11-30 first card 10:33–10:48 · 15 min · Work · "Scattered apps and sites" (chat.deepseek.com, arxiv.org)
  cleanup:   temporary journal removed (21 ms)
  record:    /tmp/dayflow-migration-smoke-2026-11-30.json (counts only; no card titles)
MIGRATION SMOKE PASS — the Dayflow source imported into a temporary journal and the owned backend read it back; the source database and the profile were untouched.
```

The `sample:` line prints one real card title to the terminal so you can see the
migration found meaningful data. That title is **not** in `--record`; the record
holds counts, timings, versions, and the source path only (plus a one-line
failure reason on `FAIL`).

| Input | Flag | Env | Default | Notes |
| --- | --- | --- | --- | --- |
| source database | `--source <path>` | `DAYFLOW_DB` | `~/Library/Application Support/Dayflow/chunks.sqlite` | must exist and be a file; a relative path resolves from the current directory |
| month to read | `--month <YYYY-MM>` | — | the current Dayflow month (the month containing now, where a day runs 04:00–04:00) | a month with no cards still passes the read and prints a note; the imported journal itself must have at least one card |
| evidence file | `--record <path>` | — | off | JSON, counts-only, no card titles/summaries/apps/categories; fixed at the end of the run so a `FAIL` is recorded too |
| help | `-h`, `--help` | — | — | prints usage, exit 0 |

Exit codes:

| Code | Meaning |
| --- | --- |
| **0** | `MIGRATION SMOKE PASS` — import, owned month/day reads, and cleanup all succeeded |
| **1** | `MIGRATION SMOKE FAIL` — the import, a read, the cleanup, or the record write failed |
| **2** | usage error, missing source database, or `lib/` is not built |

What a `PASS` proves, and what it does not:

- **Proves**: the source database is readable; the supported tables import into a
  forward-migrated owned journal; `resolveConfig({source: 'owned', …})` resolves;
  `buildPanelMonth` and `buildPanelDay` return complete payloads from the
  migrated cards (every calendar day present, 4 AM day boundary, per-day cards
  and tracked minutes); the temporary copy is removed.
- **Does not prove**: the panel UI, its routes, the host's config editor, the
  Screen Recording permission, native capture, the analysis pipeline, or a cloud
  call. The smoke deliberately does none of that; the panel click in §3 is the
  first real switch.

If the script says `the built library is missing (lib/)`, run `npm run build`
first. If it says `no Dayflow database at …`, point `--source` at the app's
`chunks.sqlite` (the directory, or a `-wal`/`-shm` file, is not the database).

## 3. The switch in the panel

The one-click path is the shipped **existing-Dayflow migration onboarding**
([`PANEL.md` § First-run setup](PANEL.md#first-run-setup)). It appears only when
the host reports `migration_needed` — the Dayflow database exists at
`databasePath` **and** the owned journal's `activities` count is 0 (a missing
journal counts as empty, and the status read does not create one).

1. Upgrade to **0.11.1** (tagged in this repository; the npm registry still
   answers `404`, so install from a checkout as in the README), then reload the
   panel. The panel opens on **Journal insights** by itself when the status
   reports `migration_needed`, so the card is on screen without switching views.
2. The setup card shows **Replace the Dayflow app** / **迁移并取代 Dayflow
   app** and one action: **Import Dayflow history and switch** / **导入 Dayflow
   历史并切换**. Run the smoke from §2 first if you want independent evidence;
   both use the same importer.
3. Click the action. The import is **synchronous** — the button is disabled and
   reads **Importing…** while it runs — about **8–15 seconds once** for a
   database this size, longer on a slow disk. Do not close the panel while it
   runs; wait for the answer.
4. On success the card reports **Imported {rows} rows into the owned
   journal.** and says the plugin restarts with the owned journal as its source.
   The configuration edit (`source: owned`, `dayflow: false`,
   `capture.enabled: true`, everything else kept) restarts the plugin, so
   **reload the panel**. After the reload `migration_needed` is false, capture is
   on, and the same card switches to the analysis step in §4.
5. On failure the card shows **Could not import the Dayflow history** plus the
   host's reason inline and leaves the button in place. A failed import writes
   **no configuration** and writes no activities, so the read backend has not
   moved; a retry is safe because the import is additive and idempotent. The
   action never touches the Dayflow app or its database, and it needs no
   `confirm: true` — the click is the explicit act.

**Screen Recording may still be off.** The migration is not blocked: it reads the
app's database and never records the screen. The card says so, and native capture
starts once the permission is granted and the panel reloaded
([`PANEL.md`](PANEL.md#first-run-setup)). **The analysis step is deliberately
separate**: the migration writes no `analysis.consent`, `analysis.provider`, or
`analysis.model` key, so a profile with default analysis settings restarts in
exactly the same "Finish enabling analysis" state as a first run.

**Manual fallback (a profile that cannot save configuration).** The route answers
`This profile cannot run the one-time Dayflow migration; import with
journal_import, then set source: owned and capture.enabled in the profile patch.`
when the host has no config editor, no current plugin entry, or no composition
callback. Do the same two acts by hand:

```text
journal_import({})                 # command the agent runs; reads databasePath, writes the owned journal
```

```yaml
# the plugin's row in the profile patch, after the import
- id: dayflow
  config:
    source: owned
    dayflow: false
    capture:
      enabled: true
```

Then restart/reload. The owned-journal location and every other key are in
[`CONFIGURATION.md`](CONFIGURATION.md).

## 4. After the switch

- **Finish setup — analysis (optional).** The setup card now shows **Finish
  enabling analysis** / **完成分析启用** with one action, **Enable cloud
  analysis** / **启用云端分析**. It submits the shipped
  `POST /api/dayflow/analysis/setup` with `{consent: 'cloud'}`; the route fills
  the provider/model pair from the host's own default model selection, writes
  `analysis.consent`, `analysis.provider`, `analysis.model`, and clears the
  named `analysis.models` list, then restarts the plugin (reload the panel).
  This is the only place a model is selected; the migration itself never settled
  a consent. What leaves the machine, and the explicit `provider`/`model` /
  local-consent variants, are in [`PROVIDERS.md`](PROVIDERS.md). Leaving
  analysis at `consent: none` is a valid end state — the timeline tools and panel
  keep working; only the analysed cards stop being generated.
- **Grant Screen Recording if you want native capture.** Capture was switched on
  by the migration, so the capture line reports the missing permission and the
  card links straight to the macOS pane. Grant it in **System Settings → Privacy
  & Security → Screen Recording**, then reload; capture records into the same
  owned journal ([`NATIVE_CAPTURE.md`](NATIVE_CAPTURE.md)).
- **Verify the history.** The month calendar now paints the imported days and the
  day view opens their cards. If the panel was reading Dayflow a moment ago, a
  reload is what makes `source: owned` the active backend.
- **Quick look keeps reading the app's recordings for imported cards.** The day
  view's play button on an imported card replays the clips the app recorded for
  that card by reading the files its imported `screenshots` rows point at — the
  app's own `~/Library/Application Support/Dayflow/recordings/*.mp4`. The
  migration copies the rows, never the video files: those are opened read-only,
  are not uploaded for analysis, and are never managed (moved or deleted) by
  this plugin. So imported cards keep their replay only while the app's
  recordings stay where the app wrote them; if the app or you delete or move
  them, the card opens its empty Quick look state (**No media to look back at**)
  instead of failing the day. Cards captured natively after the switch play the
  plugin's own recording first — segmented mp4 clips under
  `$DSH_HOME/dayflow/videos/<day>/`, written by the 0.14.0 recorder — and fall
  back to its JPEG frames (`$DSH_HOME/dayflow/frames`) when no segment covers
  the card. Both native media live beside the journal and follow the plugin's
  own retention (`capture.videoKeepDays`, default 7 days, and
  `capture.keepFramesDays`); neither is copied into or merged with the app's
  recordings, and the insights view's Storage block counts and cleans them. The
  migration-enabled capture also means a 0.14.0 profile records video from the
  first launch unless you set `capture.videoEnabled: false`
  ([CONFIGURATION.md](CONFIGURATION.md#video-recording-0140)).
- **The Dayflow app is now optional.** Once you are satisfied, you can quit — or
  remove — the app; the plugin no longer reads its database after the switch.
  Keep the app's `chunks.sqlite` (and the app's recordings) if you want the
  originals: the imported copy holds the rows, not the frame images. Keeping the
  recordings is also what keeps imported cards' Quick look replay working (see
  above). If the app keeps recording and you later want those days too, run
  `journal_import({})` again while `databasePath` still points at it; the import
  is additive and idempotent, and the owned backend picks the new rows up without
  another switch.
- **App edits are a Dayflow-only tool.** The editing tools and the panel's edit
  affordances are rejected on the owned backend ("Editing the owned journal is
  not part of this release"); use `source: dayflow` for those app edits. The
  plugin's own journal writes — tasks, memory claims, reflections, review
  decisions — keep working because they live in the owned journal.

## 5. Safety, backup, and rollback

- **The source is read-only.** `importDayflow` opens the app's database through
  `lib/db.js` with `readOnly: true` and `PRAGMA query_only = 1`, pins one read
  snapshot (`BEGIN`), and imports inside one target transaction. It never
  writes to or deletes the app's rows; the app may keep running and writing its
  WAL while the import reads a consistent snapshot.
- **The owned journal is the thing to back up.** Its default location is
  `$DSH_HOME/dayflow/journal.sqlite` (e.g. `~/.dsh/dayflow/journal.sqlite`),
  changeable with `journalPath` in the profile. The `.backup` command below uses
  SQLite's online backup API, which is consistent even while a writer is active;
  for the quietest snapshot, restart DSH first so capture and analysis stop
  writing, then:

  ```sh
  sqlite3 "${DSH_HOME:-$HOME/.dsh}/dayflow/journal.sqlite" ".backup '/path/dayflow-journal-backup.sqlite'"
  ```

  Keep that file outside the repository and outside `$DSH_HOME` if you plan to
  move profiles. The imported journal is a normal SQLite file, so the copy is
  portable. The backup holds the **rows**, not the media: frames under
  `$DSH_HOME/dayflow/frames/` and native recordings under
  `$DSH_HOME/dayflow/videos/` are separate files, and the app's own
  `recordings/` directory is not part of this backup at all. Copy those trees
  deliberately if you want them; both native media roots are disposable and
  retention-managed ([NATIVE_CAPTURE.md](NATIVE_CAPTURE.md#native-video-recording-0140)).
- **The import is additive and idempotent.** Re-running it never duplicates
  rows: unchanged rows are counted as `unchanged` and skipped, updated rows are
  re-fingerprinted. A failed import rolls its transaction back; the app database
  and the profile are unchanged, so retrying on the same card is safe. Until the
  import completes, no cutover key is written.
- **Rollback to the app.** Put the plugin back on the Dayflow backend and stop
  native capture (it writes the owned journal, and on `source: dayflow` those
  rows are not read):

  ```yaml
  - id: dayflow
    config:
      source: dayflow
      dayflow: true
      capture:
        enabled: false
  ```

  Reload/restart. The owned journal is **kept**, not deleted: if you switch back
  to `source: owned` later, the imported history (and anything captured while it
  was the source) is still there. Conversely, the app database never received
  the days captured natively, and switching back to `dayflow` hides them until
  you return to owned. A 0.14.0 profile that wants to keep capturing frames but
  stop the recordings does not need the full rollback — set
  `capture: { videoEnabled: false }`; the existing frames/videos files stay on
  disk and the storage block can delete the recordings.
- **Write the selector pair consistently.** The resolved config refuses a
  disagreeing pair (`source and dayflow disagree; use one backend selector.`).
  The migration writes both `source: owned` and `dayflow: false`, so a manual
  rollback must set both — or remove one of them — rather than editing only
  `source`.
- **Privacy.** The import copies local rows between two local files and makes no
  network call. Titles, summaries, apps, goals, and journal entries stay on this
  Mac. **Quick look is local too**: it streams a recording clip or a frame from
  this Mac's disk to the panel, never uploads a video, and makes no analysis
  call. **Native recording is local as well** (0.14.0): the recorder writes mp4
  segments under the plugin's own videos directory, no module uploads them, and
  analysis still sends only window metadata (frontmost app, window title, frame
  hash) — never a frame or a clip. Only if you later enable cloud **analysis**
  does that metadata go to the
  configured model; see [`PROVIDERS.md`](PROVIDERS.md) and the panel's analysis
  line.

## 6. Troubleshooting

| Symptom | Likely cause | Fix |
| --- | --- | --- |
| `Migration smoke: no Dayflow database at …` (exit 2) | wrong `--source`/`DAYFLOW_DB`, or the app never recorded; the path points at the directory or a `-wal`/`-shm` file | pass the actual `chunks.sqlite`; open the Dayflow app and let it record something first |
| `Migration smoke: the built library is missing (lib/)` (exit 2) | the checkout is not built | `npm run build`, then re-run |
| `Migration smoke: --month must be YYYY-MM …` (exit 2) | wrong month form | `--month 2026-11` |
| `MIGRATION SMOKE FAIL — Could not inspect the Dayflow source: file is not a database` | `--source` is not a SQLite database | point it at the app's `chunks.sqlite` |
| `MIGRATION SMOKE FAIL — database is locked` / `SQLITE_BUSY` | the app is mid-checkpoint or the disk is saturated | retry once; the importer has a 2 s busy timeout and reads a snapshot, so a normal app write does not block it |
| Import (or the smoke) takes much longer than 8–15 s | large database, slow disk, or a machine under load | let it finish; the panel button stays disabled while the synchronous import runs. If it fails, retry — nothing was switched |
| Disk full during import | the owned journal needs roughly the source database's row size (94 MiB observed for 190.4 MB) plus transaction headroom | free space and retry; the failed transaction rolls back and the profile stays on `dayflow` |
| The panel never offers **Import Dayflow history and switch** | `migration_needed` is false: the owned journal already has activities (native capture ran, or a migration already happened) | run `journal_import({})` to top up the journal, then apply the `source: owned` / `capture.enabled: true` pair from §3 by hand if the profile is still on `dayflow` |
| The card says `This profile cannot run the one-time Dayflow migration…` | the host or profile cannot save configuration | use the manual fallback in §3 |
| After the import the setup card still asks for something | that is the analysis step, not the migration | click **Enable cloud analysis** (§4), or leave analysis off on purpose |
| Profile fails to load with `source and dayflow disagree; use one backend selector.` | a hand-edited patch changed only one of the pair | write `source` and `dayflow` consistently (§5), or remove one |
| The panel's month is empty after the switch | the owned backend is active but the requested month has no imported cards | step the calendar to the imported months, or check the smoke's `owned:`/`sample:` lines for the loaded range |
| `skipped: …` in the smoke or the import result | the importer deliberately excludes credentials, model call logs, chat history, and tables the owned schema does not represent | expected; nothing to fix |
| Sources recorded by the app after the switch do not appear | the import is one-way and manual | re-run `journal_import({})` (it reads the configured `databasePath`), or leave the app closed |

## 7. Last checked, related pages

- Last checked: **2026-11-30**, `main` @ `fc7c2e6`, package **0.11.1**, Node
  v25.8.1, macOS 15.1 (arm64). Real database **190,439,424 bytes**
  (181.6 MiB); smoke **PASS** in 9.1 s wall / 8.8 s import; **110,995** imported
  rows; owned journal **94.2 MiB**; current-month read **30 days, 28 with data,
  418 cards, 12,682 tracked minutes**; sample day **2026-11-30, 3 cards,
  60 tracked minutes**; temporary journal removed.
- The importer and owned backend: [`ARCHITECTURE.md` § Owned
  journal](ARCHITECTURE.md#owned-journal); the profile keys `source`,
  `dayflow`, `journalPath`, `capture.enabled`: [`CONFIGURATION.md`](CONFIGURATION.md).
- The panel states this page's click goes through, including the exact copy and
  the route guarantees: [`PANEL.md` § First-run setup](PANEL.md#first-run-setup)
  and [Panel routes and icons](PANEL.md#panel-routes-and-icons).
- What cloud analysis sends and how a provider/model pair is configured:
  [`PROVIDERS.md`](PROVIDERS.md). Native capture and the Screen Recording
  permission: [`NATIVE_CAPTURE.md`](NATIVE_CAPTURE.md).
- The script: [`scripts/migration-smoke.mjs`](../scripts/migration-smoke.mjs);
  the fixture-based end-to-end rehearsal of the owned backend is
  [`CUTOVER_REHEARSAL.md`](CUTOVER_REHEARSAL.md) (`npm run rehearsal`).
- Also in the docs tree: a cloud-analysis provider smoke is described in
  [`SMOKE.md`](SMOKE.md); it covers a model call, not migration.
