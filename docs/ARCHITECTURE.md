# Architecture

[← Back to README](../README.md)

The plugin reads one of two backends — the Dayflow app's `chunks.sqlite`
(`source: dayflow`, the default) or the plugin-owned journal (`source: owned`,
owned schema version 10, filled by `journal_import`) — and writes through two
channels: Dayflow's Unix socket for app edits, and `withJournalWrite` for the
owned journal. This file covers those paths, the source layout, and the
development scripts.

## How it works

```text
dsh  ──tools──▶  dsh-plugin-dayflow  ──read──▶  chunks.sqlite (read-only, WAL)
                              │                         ▲
                              │                         │ journal_import (read-only)
                              └──owned backend ──▶  $DSH_HOME/dayflow/journal.sqlite
                              │
                              └──write──▶  Dayflow.app over agent.sock
```

- **Dayflow reads** open `chunks.sqlite` with `readOnly: true` and
  `PRAGMA query_only`, so a bug in this plugin cannot damage the app's journal.
  A short busy timeout rides out the app's WAL checkpoints.
- **Owned reads** migrate the plugin journal through a short writable connection,
  then reopen it read-only. Its compatibility views preserve the current query
  and panel contracts.
- **Dayflow writes** are one JSON line over Dayflow's Unix socket
  (`agent.sock`), because the app owns the category store and must refresh its
  UI. The protocol and the edit switch are Dayflow's, not this plugin's.
- **Owned-journal writes** go straight to the plugin's own SQLite file and never
  through Dayflow: `journal_import`, `journal_review`, `journal_task`,
  `journal_memory`, and `journal_reflection` write through `withJournalWrite`
  (`src/journal.ts`), so they are not gated by Dayflow's edit switch. The
  quick-capture slash commands, the panel's three inline add routes, its
  review/task-session decision routes, and its card update/delete route
  (`src/activities.ts`) write the same way. The card writers stamp
  `_local_edit` / `_local_deleted` markers into the row's `payload_json`, and
  the importer skips a marked row so a re-import cannot overwrite an edited
  card or resurrect a deleted one. A panel review
  decision calls `applyReviewDecision` (`src/review-actions.ts`) — the same
  module the `journal_review` tool uses — so both paths combine the item with
  its task or memory claim identically. The 0.7.4 automation adds a third writer
  path through the same module: the scheduler and its insights pass write the
  day's `daily_standup_entries`, the weekly `briefs` row (`kind = 'week'`), the
  day reflection, review proposals, kept memory claims, matched task sessions,
  and one `automation_runs` row per attempted close. The weekly close writes
  exactly that one stored week brief: it adds no weekly reflection and no weekly
  review pass, so a stored week brief is the compressed week record. That path
  is gated by the analysis consent/provider/model, not by Dayflow's edit switch.
  The 0.7.5 weekly memory lint reuses that path but only as a **proposal
  writer**: inside the weekly close it calls `lintMemoryClaims` and files review
  proposals — it never writes, supersedes, or forgets a `memory_claims` row — and
  the digest it returns is rendered into that week's `briefs` body and
  `payload_json`.
- **Native analysis (0.7.1 pipeline, 0.7.2 worker, 0.8.0 ledger gates, 0.8.1 briefs reading view).**
  `analyse/pipeline.ts` reads one Dayflow day's native `screenshots` rows
  (04:00–04:00), groups them into windows (`analysis.windowMinutes`, at most
  `framesPerWindow` representative frames), runs the pure consent gate, builds
  the strict-JSON prompt, calls the analyser (the host `ctx.llm` adapter in
  production, a scripted fake in tests), validates the single JSON object, and
  writes `activities` + `observations` with `source_id = 'native'` and a
  deterministic window key (`analysis:<job key>`, per-frame keys for
  observations) in one journal transaction. `analysis_jobs` (schema v8) records
  each window so replaying the same frames is a no-op. `analyse/worker.ts` ticks
  on `analysis.intervalMinutes` only when `capture.enabled` and
  `analysis.enabled` are on and the host model service is available;
  `analyse/status.ts` backs `GET /api/dayflow/analysis/status` and the panel's
  analysis line, and `/dayflow-analyze` runs one manual tick. With
  `capture.keepFramesDays: 0` a successful window's frame files are deleted and
  its `screenshots.file_path` is cleared, while the row, its key, and its hash
  stay; the engine's retention sweep is the fallback for frames no job took. It
  stays inert on a default profile (`analysis.consent: 'none'` blocks every
  call), and the whole shipped line is text-only: the model receives the
  frontmost app, window title, and frame hash as metadata, never pixels; image
  admission is deferred to the next line (owner-gated D1/D2/D11). Since 0.8.0 the same
  ledger is money-bounded and self-healing, with no schema change: the day's
  recorded `input_tokens + output_tokens` (summed from `analysis_jobs`) is
  compared with `analysis.dailyTokenBudget` before a window starts and again
  right after each completed call. A run that begins with the day already at the
  cap starts no call, and once a completion puts the day at or above the budget
  every remaining window in that run is recorded `skipped` with reason
  `budget-tokens`; the call that crossed it stays complete (nothing is clawed
  back), and the run result carries `outcome: 'budget'` with
  `budgetKind: 'tokens'`. The call cap stays a pre-call gate (reason `budget`,
  `budgetKind: 'calls'`) and wins when it trips first. `analyse/skips.ts` holds
  the pure whitelist of configuration-caused skip reasons
  (`TRANSIENT_SKIP_REASONS`: disabled/paused/consent/provider/model/analyser,
  plus a non-local provider) and the bounded replay pass
  `replaySkippedAnalysisWindows`, which requeues today's and yesterday's
  transient skips `skipped → queued` with a conditional update after a
  non-blocked tick — attempts are not reset, the previous reason is kept in
  `payload_json` as `replayed_from` / `replayed_at`, a failed pass is logged
  (`analysis.catch_up`) without changing the day's result, and `budget`,
  `budget-tokens`, `failed`, and unknown reasons are never replayed. The worker
  also runs the **04:00 day tail**: one bounded pipeline run for yesterday, so
  yesterday's just-requeued windows are picked up in the same pass; the run is
  guarded by the checkpoint
  `analysis_tail_checked_on` in `capture_state` (the checkpoint holds today's
  day key and is written for every non-blocked outcome; a blocked run leaves it
  unwritten so a later consent fix that day still catches up). The tail runs in
  its own `try/catch`: a throw is recorded on the worker's `lastError` and
  logged as `analysis.day_tail`, but it never changes today's `lastOutcome`,
  never counts toward the backoff, and never stops the loop. The checkpoint
  lives beside the existing `capture_state` keys `paused`, `last_frame_at`, and
  `last_sweep_at`. The status payload gains the additive
  `tokenBudgetExhausted`, and the panel's analysis line turns amber (state
  "Daily token budget reached") while the day's token budget is spent.
- **Direct analysis endpoint (0.15.0, cut as the 29th tag).** A second
  implementation of the same one model seam (`AnalysisLlmStream`): where the
  host adapter calls `ctx.llm.stream()` through a DSH provider route,
  `src/analyse/direct.ts` posts one non-streaming
  `POST {baseUrl}/chat/completions` with a bearer key and parses the OpenAI Chat
  Completions answer (string content or `{type:'text'}` parts,
  `usage.prompt_tokens`/`usage.completion_tokens` into the shipped ledger). The
  configuration half is `src/analyse/endpoint.ts`: it validates the optional
  `analysis.endpoint` block (`baseUrl`/`model`/`label`), owns the fixed
  credential reference `DAYFLOW_ANALYSIS_API_KEY`, sends the test-before-save
  probe (`max_tokens: 1`, 15 s, `redirect: 'error'`, a `choices` gate so a
  `200` error envelope is not saved), and selects the analyser
  (`selectAnalysisAnalyser`): **direct** when the endpoint is complete and the
  host credential service is mounted, **host** otherwise — including an
  explicit `no-credentials` / `local-consent-requires-localhost` fallback reason
  surfaced on the analysis status. The worker, `/dayflow-analyze`, the day
  close's brief + insights, and the weekly close share that one selection, so
  no call site forks on the mode and the retry/timeout policy stays in
  `analyse/llm.ts`. The API key is read through `ctx.credentials` structurally
  (`ctx.get('credentials')`, no new npm dependency), resolved **once per call**
  so a rotated key applies without a restart, and never written to the profile,
  journal, logs, panel state, or a route answer — the `GET` route uses
  `describe()` only, and both probes and calls redact the exact key from quoted
  bodies. Consent treats the endpoint as **cloud**: `none` blocks, `cloud`
  accepts, `local` accepts only a loopback URL (`localhost`/`127.0.0.1`/`::1`,
  else `consent:endpoint-not-local`) at profile load, save, and probe; analysis
  stays text-only and **D11 stays open**. `src/index.ts` mounts the worker and
  the close scheduler exactly as before and only swaps which analyser it hands
  them; the profile write goes through the same `configEditor.edit`, with the
  key written first so a profile-write failure leaves an unused credential
  rather than an endpoint that cannot authenticate. No schema, journal row,
  table, view, tool, command, skill, or configuration default changes; the
  endpoint route adds one path and two methods (**29 unique paths / 31 method
  entries**: 14 `GET` + 17 `POST`), and the line measures **938/938** tests.
- **Native video recording (0.14.0).** `src/capture/recorder-source.ts` embeds
  one Swift helper and `src/capture/recorder.ts` is its Node half. The helper is
  compiled lazily with `swiftc` into a private temp directory (cached by source
  digest, like the shipped screenshot helper), runs as one long-lived child
  process, and owns a single `SCStream` of the main display at its point size.
  Its samples go two places: an `AVAssetWriter` H.264 mp4 that is rolled into
  segments (`<journal dir>/videos/<day>/<startMs>-<endMs>.mp4`, hidden and
  renamed into place only when the writer completes) and the JPEG candidates
  the capture engine stores (a `frame` event carries the temp path, epoch-ms
  capture instant, size, and 9×8 dHash; the provider keeps at most four queued,
  reads one per `capture()` and deletes it). The engine writes the canonical
  frame and `screenshots` row exactly as before, so the analysis pipeline is
  unchanged. The privacy gate — user pause, idle, locked screen / sleeping
  display, `capture.pauseApps` — runs **inside the helper once a second**, next
  to the writer, so a gated span writes no frame and no video; the panel's
  pause route reaches it as SIGUSR1 (resume SIGUSR2) through the engine's
  `pause()`/`resume()`, and the provider sends a signal only after the helper's
  first stdout line proves the handlers are installed. When the helper cannot
  be compiled, spawned, or kept alive the provider answers from the shipped
  `createNativeCaptureProvider()` (frames only), and a tick with no frame is a
  `no_frame` skip rather than an error. The engine's retention sweep also walks
  the videos tree and deletes finalized segments older than
  `capture.videoKeepDays` (default 7, 0 disables) plus hidden temporaries a
  crash left over an hour old, aging a segment by its file-name start; the
  frame rule and the video rule are independent. `src/index.ts` mounts the
  recorder only when capture is on and `capture.videoEnabled` is not `false`,
  keeps the shipped provider for the permission probe, and disposes the child
  on teardown. No journal row, table, or schema change: the segment range is
  file-name data.
- **Frame storage and cleanup (0.12.3).** `src/storage.ts` owns the read model
  behind the panel's **Storage** block and the one irreversible write it
  offers. The read walks `<journal dir>/frames` — the single path
  `defaultFramesDirectory` (`src/paths.ts`) defines, so the capture engine's
  writer and this reader cannot disagree about where the frames are — stats
  files without reading a frame, sums their bytes, counts the per-day
  directories, and keeps the oldest/newest capture time from the owned
  journal's native screenshot row (`source_id = 'native'`, imported rows
  excluded) when one exists, or from the file's own mtime otherwise; today's
  count and the last sweep come from the same capture-state helpers the panel's
  capture line uses. Since 0.14.0 it also walks
  `<journal dir>/videos` (`defaultVideosDirectory`, the recorder's output),
  counts only finalized `<startMs>-<endMs>.mp4` segments, reports their bytes,
  day directories, and oldest/newest start, and exposes `video_keep_days` in the
  retention block. A missing root or journal reads as zeros and creates
  neither, and a Dayflow profile reports an empty journal side without opening
  either database. The prune deletes files older than
  `max(capture.keepFramesDays, 1)`
  days — the capture engine's own floor, so the current day's evidence is never
  a candidate — or every file, and the same rules now apply per root:
  `target: 'frames'` (the default, exactly the shipped behavior),
  `'videos'` (finalized segments only, no journal row), or `'all'` (both in one
  confirmed request). It refuses anything outside the targeted directory
  both by its lexical path and by its real path, so a symlinked ancestor cannot
  redirect it; skips symlinked entries in the walk; deletes files before the
  day directories they emptied (deepest first); tolerates already-missing files,
  so a second identical run removes zero; and then clears `file_path` /
  `file_size` on the matching native rows while keeping the rows, so the
  day/month counts and the analysis skip ledger keep reading them. It writes
  only the plugin-owned journal and never opens the Dayflow app's database or
  recordings; the change needs no schema migration. The panel exposes it as the
  lazy `GET /api/dayflow/storage` (never a mount-time probe) and
  `POST /api/dayflow/storage/prune` (`mode: 'retention' | 'all'`, a `target`,
  and `confirm: true`).
- **Card quick look (0.13.0, native video 0.14.0).** `src/card-media.ts` builds
  one day card's
  quick-look answer and `src/media.ts` serves the bytes; both are reads. The
  builder opens the active backend read-only (the Dayflow database or the owned
  journal), reads one `timeline_cards` row by record ID and the distinct
  `screenshots` files whose `captured_at` falls inside its `[start_ts, end_ts]`,
  and classifies each file by the directory it resolves into:
  `defaultRecordingsDirectory()` (`src/paths.ts`) — the Dayflow app's
  `~/Library/Application Support/Dayflow/recordings` — accepts `.mp4` as an
  imported **video** segment, and the plugin's
  `defaultFramesDirectory(journalPath)`
  accepts `.jpg`/`.jpeg`/`.png` as a **frame** segment. Since 0.14.0 it also
  lists the finalized segments under `defaultVideosDirectory(journalPath)` and
  keeps those whose half-open `[startMs, endMs]` range overlaps the card, so the
  plugin's own recording is a third, source-tagged (`source: 'native'`) video
  candidate. A media directory that
  is missing, a file that no longer exists, a non-media suffix, and a real path
  outside its directory are skipped, so one stale row cannot fail the card.
  Video wins when any clip overlaps the card, otherwise frames, otherwise the
  answer is `kind: 'none'`; within video an **owned** profile prefers the native
  segments and falls back to the app's clips, a **Dayflow** profile prefers the
  app's clips and falls back to native, and one answer never mixes sources. Only
  the winning class is returned, in capture
  order. `GET /api/dayflow/card/media?record_id=N` exposes that answer. The
  bytes route, `GET /api/dayflow/media?kind=video|frame|native_video&path=<relative>`,
  is
  contained twice — lexically and by resolved real path, so a `..`, an absolute
  path, or a symlink pointing out of the directory is refused — and streams one
  file: `200` with the media type for a plain read, `206` with `Content-Range`
  for a `Range` request, and a `no-store` cache policy on every answer (a file
  answer is also `private`). The additive `kind=native_video` reads the
  plugin's own recordings root; the shipped `video` and `frame` meanings are
  unchanged.
  The client half is `src/client/quick-look.tsx`, a lazily fetched overlay that
  plays the card's clips in order or steps a one-second frame slideshow; it
  contributes no write, database open, or model call, and adds no schema change,
  configuration key, or entry point. Both media sources are read-only
  here: the plugin never moves, manages, or deletes the app's recordings, its
  own recording deletion goes only through the Storage block's confirmed
  cleanup, and no media is
  uploaded for analysis.
- **Categories** live in the app's preferences
  (`teleportlabs.com.Dayflow`, key `colorCategories`), not in SQLite. They are
  read with `defaults export` and parsed from the plist.
- **Day boundaries** mirror the app: a day is 4 AM to 4 AM local time, and a
  week is Monday 4 AM to Monday 4 AM, so late-night work lands on the day it
  belongs to.
- **Totals** leave out the `System` category; `focus_minutes` additionally
  leaves out `Idle`. Every total is a total of recorded screen time, not of the
  user's day.

## Differences from Dayflow's own CLI and MCP server

- No MCP transport and no Swift binary: the plugin is plain Node and reads the
  database itself.
- `source: owned` (or `dayflow: false`) removes the runtime dependency on the
  Dayflow app after `journal_import`; the source database is never modified.
- Editing tools are always registered (with `edits: true`) and rejected at call
  time, instead of disappearing from `tools/list` when the user disables edits.
  Users who want them gone can set `edits: false`.
- Search escapes `%` and `_`, so a query is literal text rather than a SQL
  pattern.
- Impossible dates such as `2026-02-30` are rejected instead of being rolled
  over.
- Failures carry a stable code: `no_data`, `edits_disabled`, `app_not_running`,
  `not_found`, `invalid_input`, `database_error`, or `bridge_error`.

## Owned journal

The `0.6.0` roadmap cut lets the plugin own a second, portable SQLite journal.
Dayflow remains the default source, so existing profiles do not change. Import a
Dayflow database once, then point the profile at the owned backend:

```text
journal_import({})
```

```yaml
- id: dayflow
  config:
    source: owned
    journalPath: ''  # default: $DSH_HOME/dayflow/journal.sqlite
```

`journal_import` opens the Dayflow source read-only, writes a forward-migrated
owned schema, keeps stable source IDs, and can be run again without duplicating
rows. The owned store exposes the same query views, so the existing tools and
panel routes keep their payloads. Dayflow's 4 AM buckets use the machine's local
timezone; read an imported journal in the same timezone for exact cross-midnight
totals. The importer also reports data it deliberately skips (for example
provider call logs and chat history). The three category tools remain
Dayflow-only in this increment; use `source: dayflow` when you need the app's
category edits. The two activity tools and the goal tool are dual-backend, so
an owned profile writes them natively. The panel's per-card edit/delete takes
the same native path: on an owned profile it updates the row in place or
soft-deletes the card and its observations, with the import-protection markers
above.

## Layout

```text
src/
  index.ts        plugin entry: name, inject, Config, apply()
  config.ts       schema + validation
  capture/        the native capture engine and its providers (0.14.0 adds the recorder)
    engine.ts     interval schedule, gates, dedupe, the journal frame write, frame + video retention sweep
    provider.ts   shipped screenshot/ScreenCaptureKit provider: permission, frames, state, recorder fallback
    recorder.ts   recorder provider: lazy Swift compile/spawn, frame hand-off queue, pause/resume signals, fallback
    recorder-source.ts  the embedded Swift ScreenCaptureKit/AVAssetWriter helper source
    state.ts      capture_state read/write: pause flag, last frame, last sweep, day counters
  analyse/        text-only frame analysis (0.7.1 foundation, 0.7.2 worker, 0.8.0 ledger gates)
    jobs.ts       analysis_jobs state machine, attempts cap, per-day call/token totals the gates read
    skips.ts      the pure skip-replay policy (TRANSIENT_SKIP_REASONS) and the bounded today/yesterday requeue pass
    consent.ts    the pure consent/allow gate checked before any provider call
    prompt.ts     strict JSON contract, category list injection, untrusted-content rule
    llm.ts        caller-supplied stream wrapper: retries, timeout, token accounting, fake adapter
    host.ts       adapts the host llm service (text blocks only, no images)
    endpoint.ts   direct-endpoint config/URL validation, the DAYFLOW_ANALYSIS_API_KEY credential reference, the test-before-save probe, and the analyser selection (0.15.0)
    direct.ts     the direct OpenAI-compatible adapter: one POST {baseUrl}/chat/completions per attempt, per-call key, redacted failures (0.15.0)
    worker.ts     interval worker, single-flight ticks, backoff, 04:00 day tail, manual runOnce
    status.ts     read-only analysis status/ledger payload (incl. tokenBudgetExhausted) for the panel route
    pipeline.ts   window grouping, output validation, sessionisation, pre/post-call budget gates, activities/observations writes
  briefs/         text-only day and week briefs written by the close (0.7.4)
    daily.ts      standup/daily brief from the day's activities → daily_standup_entries
    weekly.ts     seven-day rollup → briefs
    read.ts       listPanelBriefs: the additive insights payload behind the panel's read-only Briefs block (0.8.1)
  automation/     the scheduled day/week close (0.7.4), plus the weekly lint (0.7.5)
    store.ts      automation_runs state machine: idempotent closes, bounded retries, skipped rows
    consent.ts    the automation pass reuses the analysis consent/provider/model gate
    scheduler.ts  host timers, 04:00/Monday boundaries, catchUpOnStart + catchUpDays catch-up
    insights.ts   post-close reflection, review proposals, kept memory claims, task sessions
    lint.ts       weekly memory lint inside the weekly close: proposals only, never a claim edit; digest in the weekly brief
  day.ts          4 AM days, Monday 4 AM weeks, formatting
  db.ts           lazy node:sqlite, read-only open, query helper
  journal.ts      owned schema, migrations, importer, withJournalWrite
  queries.ts      SQL reads and the stable JSON payloads
  categories.ts   preferences → categories and the edit switch
  bridge.ts       Unix-socket write client
  format.ts       model-facing text renderers
  skills.ts       SKILL.md loading and runtime registration
  prompt.ts       the guidance section
  review.ts       review queue: proposals, decisions, suppression
  review-actions.ts  one decision path: item + task/memory via applyReviewDecision
  tasks.ts        long tasks, their daily sessions, derived progress
  memory.ts       dated memory claims: supersede, search, lint
  reflections.ts  day/week reflections stored in the owned journal
  context.ts      the budgeted long-task/memory system context
  icons.ts        favicon fetch, cache, and the icon route's data
  setup.ts        read-only detection of the Dayflow install
  errors.ts       the stable failure codes
  paths.ts        Dayflow's database/socket and read-only recordings directory; the plugin's own journal, frames, and videos paths
  card-media.ts   one card's quick-look read: card row + screenshot rows + native video segments → video/frame, read-only
  media.ts        read-only media serving for video (app), native_video (plugin), and frame: containment, Range 206, media types, no-store
  activities.ts   card review/edit native store: update in place, soft delete with import markers
  panel.ts        the host Fetch routes behind the Web panel (reads, adds, decisions, card review, settings, media, status lines, and the 0.15.0 analysis-endpoint read/test/save)
  panel-contract.ts  the wire payloads shared by host and browser (including the 0.15.0 analysis-endpoint shapes)
  settings.ts     the Settings view's host half: resolved snapshot, patch validation, one configEditor merge (the endpoint block is written only by the endpoint route)
  storage.ts      the panel's media-storage read model (frames + native video) and its guarded per-target prune: owned roots only, containment checks, frame rows kept
  tools/read.ts   the twelve read tools
  tools/import.ts the journal_import tool
  tools/setup.ts  the conditional dayflow_install_dayflow tool
  tools/review.ts the journal_review tool
  tools/task.ts   the journal_task tool
  tools/memory.ts the journal_memory tool
  tools/reflection.ts the journal_reflection tool
  tools/write.ts  the six editing tools
  client/         the browser half: month calendar, week swim lanes, day
                  detail, card edit form, quick-look overlay, insights tab, settings form, rings, styles
skills/           SKILL.md per skill, shipped in the npm package
tests/            node:test suite with a fixture database and a fake socket
scripts/smoke.mjs real-data smoke test
```

`lib/client.js` is not compiled by `tsc`: `scripts/build-client.mjs` bundles
`src/client/` with esbuild and wraps the CommonJS body in the harness's
`window.__ModuleLoader__.load({ id, factory })` registration, resolving `react`,
`react/jsx-runtime`, and `@deepseek-ai/dsh-client-ui-primitives` against the
browser shell's frozen platform table. `tests/client-bundle.test.ts` runs that
bundle in a VM with stubbed platform modules, so the registration contract is
tested without a browser.

The fixture database in `tests/fixtures/database.ts` reproduces the app's
schema and the cases that are easy to get wrong: a card after midnight, a
soft-deleted card, `System` time, and metadata with apps and distractions. The
bridge tests run a real Unix socket server, so the protocol is exercised end to
end.

## Release line

The 0.8.x line is closed at `v0.8.4` and the 0.9.x line at `v0.9.2`; their shape
is what the modules and tests above describe:

- `v0.8.0` — analysis-ledger follow-ups: the token budget is a post-call gate,
  configuration-caused skips replay within today and yesterday, and the 04:00
  boundary gets one bounded day tail. No schema, route, command, tool, skill,
  configuration key, or default change.
- `v0.8.1` — briefs reading view: the insights payload gains the additive
  `briefs` list, and the panel renders it as a read-only, expandable block.
- `0.8.2` (planned, **deferred to the next line**) — image admission. At that
  deferral the owner had not answered D1/D2/D11 (D1 is now answered `cloud`,
  D2 partially, and D11 stays open), so every shipped release stays text-only.
- `0.8.3` (planned, **deferred to the next line / 1.0.0 prerequisite**) — the
  Phase 4 cutover; only the rehearsal exists ([CUTOVER_REHEARSAL.md](CUTOVER_REHEARSAL.md)),
  and D10 was unanswered at that deferral (it was answered on 2026-11-30 by the
  owner's replacement goal).
- `v0.8.4` — release close: documentation, release-trail verification, and the
  explicit deferral above. No plugin source, schema, route, command, tool,
  skill, configuration key, default, or dependency change; the package version
  is the only `package.json` change.
- `v0.9.0` and `v0.9.1` — additive panel payloads: the month/week goal marks and
  review rating dots, then the read-only close-history block. No route, schema,
  command, configuration key, or default change.
- `v0.9.2` — compatibility patch: `dsh.compatibility.dshReleases` declares DSH
  `0.2.2-rc.5`, the development dependencies move to `0.2.2-rc.5` (the SDK packages plus the three client host peers added as devDependencies; `cordis` to
  `4.1.0`), and `Config` gains an explicit type-only `Schema` annotation so its
  emitted declaration stays portable. No behaviour, default, schema, route,
  command, tool, skill, peer-range, or runtime-dependency change; the package
  version is the only other `package.json` change.
- `v0.14.0` (the 28th tag, cut 2026-12-01, **Latest**) — native video recording: the
  ScreenCaptureKit/AVAssetWriter recorder helper and its provider, the JPEG
  frames drawn from the same stream, the Swift-side privacy gate and the
  pause/resume signal channel, the four `capture.video*` keys (on by default
  while capture is on), the engine's video retention sweep, the `videos` block
  and `frames | videos | all` target in the storage read/prune, and the
  native-first quick look. It keeps schema **v10**, the **28 / 29** route
  inventory, and the **5 / 23 / 8** commands/tools/skills, and every analysis
  call stays text-only.
- **`v0.15.0` (cut as `v0.15.0`, 29th tag)** — the direct
  OpenAI-compatible analysis endpoint: supplier/reseller presets in Settings →
  Analysis, the optional `analysis.endpoint` block (`baseUrl`/`model`/`label`),
  the API key under the host credential reference
  `DAYFLOW_ANALYSIS_API_KEY`, the test-before-save probe, the second analyser
  (`analyse/endpoint.ts`, `analyse/direct.ts`), the explicit fallback to the
  profile's provider/model pair, and `GET`/`POST
  /api/dayflow/analysis/endpoint`. It keeps schema **v10** and the **5 / 23 /
  8** commands/tools/skills, moves the route inventory to **29 / 31** (14 `GET`
  + 17 `POST`), measures **938/938** tests, and keeps every analysis call
  text-only (D11 still open).

Every 0.8.x and 0.9.x release is text-only and adds no host peer or runtime
dependency. The later lines are recorded in [ROADMAP.md](ROADMAP.md),
[PATCH_PLAN_0.12.md](PATCH_PLAN_0.12.md), and
[PATCH_PLAN_0.14.md](PATCH_PLAN_0.14.md): the 0.10.0 scope folded into
`v0.11.0` (never tagged on its own), the install-and-replace line ran `v0.11.0`
(23rd), `v0.11.1` (24th), and `v0.11.2` (25th), the panel-entry line closed
at **`v0.12.0`** (26th, cut 2026-11-30), the Quick look line cut
**`v0.13.0`** (27th, cut 2026-12-01, previous tag), and the native-video line cut
**`v0.14.0`** (28th, cut 2026-12-01), and the direct-endpoint line cut
**`v0.15.0`** (29th, cut 2026-12-03, **Latest**). The owner's real-capture week
runs on the tagged `v0.15.0` tree and precedes `1.0.0`, planned
as the 30th tag (31st if a blocking finding forces `v0.15.1`).

At the `v0.9.2` tag the tree ran **557** tests, served **18** host Fetch routes
(nine `GET` and nine `POST`), registered **5** slash commands and **23** tools
(17 with `edits: false`), shipped **8** skills, and kept owned schema **v10**.
The `v0.12.0` tag ran **757** tests over **26** unique host Fetch paths and
**27** method entries (eleven `GET` and sixteen `POST`); the `v0.13.0` tag ran
**799** tests over **28** unique paths and **29** method entries (thirteen
`GET` and sixteen `POST`) with the same **5** commands / **23** tools / **8**
skills and schema **v10**; and the **`v0.14.0`** tag runs **853** tests over the
same **28 / 29** routes and a **175**-file package; the **`v0.15.0`** tag runs
**938** tests over **29 / 31** routes (14 `GET` + 17 `POST`), still schema
**v10**, the same **5 / 23 / 8** commands/tools/skills, and a **180**-file
package. Nothing is on the npm
registry: every release is a tag and GitHub Release in the repository, the trail
is **28 tags / 28 GitHub Releases** with `v0.14.0` Latest, and the registry
answers 404 (no publish authorization, owner decision D7).

## Development

```sh
npm install
npm run build       # TypeScript → lib/, with .d.ts files
npm test            # 938 tests at the v0.15.0 tag (853 at the v0.14.0 tag, 799 at the v0.13.0 tag, 757 at the v0.12.0 tag, 557 at v0.9.2): boundaries, SQL, adapters, import, review queue, long tasks, memory, reflections, context injection, panel, card review, settings view, the direct analysis endpoint (config, credential, probe, adapter, consent, route), media storage and prune (frames + video), card media and quick look, the recorder and video sweep, history scan, native capture, cutover rehearsal, bundle
npm run typecheck   # type-check sources and tests together
npm run smoke       # read this Mac's real Dayflow database (needs real data)
npm run check:package  # assert the tarball ships lib/ and skills/ and no src/, tests/, or sourcemaps
```

`npm run smoke` prints status, today's timeline, a seven-day breakdown, the
week, and the categories from the live database; pass a date to inspect another
day.

Two other groups of scripts are documented where their subject is:

- `npm run demo` regenerates the panel's stills and GIFs (both languages) — see
  [Demo recordings](#demo-recordings).
- `npm run native:smoke` and `npm run native:engine-smoke` are the native
  capture smoke scripts — see [NATIVE_CAPTURE.md](NATIVE_CAPTURE.md).

## Environment and runtime

- macOS: Dayflow is a Mac app, and its data lives in
  `~/Library/Application Support/Dayflow`.
- Node.js ≥ 22.5. Node 22.5–22.12 and 23.0–23.3 need `--experimental-sqlite`;
  Node 22.13+ and 23.4+ (24 included) do not.
- `dsh` ≥ 0.2.0-rc.2: the plugin peers on the 0.2 line of the harness. Supported
  DSH releases are `0.2.0-rc.2`, `0.2.1-rc.2`, and `0.2.2-rc.5` (declared in
  `dsh.compatibility.dshReleases`); as of 0.9.2 the development dependencies and
  the verification run are on `0.2.2-rc.5` (`cordis` `4.1.0`), and the `v0.12.0`
  tree keeps that pin. The 0.7.x and
  0.8.x lines added **no** host peer beyond that declared cohort and no runtime
  dependency: `@deepseek-ai/dsh-llm` was already declared and is the only host
  service the analysis path calls, and `@deepseek-ai/dsh-attachment` is not a
  dependency because every shipped release is text-only, and no 0.8.x release
  adds a runtime dependency: across 0.8.0–0.8.4 `package.json` differs only in the
  package version. The 0.9.2 compatibility patch adds no peer or runtime
  dependency either: it only widens the declared cohort and moves the
  development-dependency pins, and its one source change is a type-only `Config`
  annotation (validation and defaults untouched). Image admission, which would
  need that attachment service, is deferred to the next line (owner-gated: D11
  stays open, while D1 and D10 are answered and D2 is partial). The `0.15.0`
  line adds no host peer and no runtime dependency either: the direct endpoint
  reads the host credential service **structurally** through
  `ctx.get('credentials')`, so `@deepseek-ai/dsh-credentials` is not declared
  and an older host simply has no endpoint; the host `llm` service stays the
  only declared model peer (direct mode never calls `llm.stream`, but the worker
  keeps the shipped mount shape and a Web composition always mounts it).
- `pnpm` on `PATH` is only needed for `dsh plugin add`; a linked development
  install does not need it.

## Demo recordings

The recordings and stills above all come from one real week of this project's own
Dayflow data: the timings, durations, categories, and capture times are what the
app recorded. Every activity title and summary is fictional, because that text
names documents, colleagues, and projects; project-specific sites are mapped to
neutral hosts for the same reason. `scripts/demo/` holds the whole pipeline:
`fixture-text.mjs` is the fictional copy pool, `capture.mjs` freezes a week with
that copy applied, and `record.mjs` drives the real client half through the
`tour.mjs` script and encodes the GIF. Regenerate with:

```sh
npm run demo          # both languages: build, capture stills, encode GIFs
npm run demo -- zh    # or just one
```

## Setting Dayflow up

`dayflow_status` works even before Dayflow exists: `setup.ready`,
`setup.missing`, `setup.install_command`, and `database_present` describe what is
left to do, and the `onboarding` skill walks the user through those steps in
order.

Installing is opt-in twice over. The tool `dayflow_install_dayflow` only exists
when the profile sets `allowInstall: true` **and** still reads Dayflow
(`source: dayflow`, the backend whose app it installs); a profile on
`source: owned` does not register it. Even then it still requires an explicit
`confirm: true` from a call the user agreed to. It runs exactly
`brew install --cask dayflow` (no shell, no free-form arguments), never opens the
app, and leaves screen recording, the provider choice, and the first recordings
to the user. Without Homebrew it returns the download page instead of installing
Homebrew.
