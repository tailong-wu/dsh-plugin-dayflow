# Patch plan: the 0.12.x line — the panel entries install-and-replace still lacks

> Status: **planned line, nothing tagged and nothing committed.** This page is
> the execution plan for the three panel entries the owner's install-and-replace
> review found missing; it is written **before** the first patch, in a docs-only
> planning round that touches only this page and [`ROADMAP.md`](ROADMAP.md). No
> code, test, README, CHANGELOG, or other doc changes in this round; no commit,
> no push, no tag. **The baseline is measured:** `main` `2f76fa4`, package
> **0.11.2**, annotated tag **`v0.11.2`** and GitHub Release **Latest** (the
> **25th** tag and Release; the trail is **25 tags / 25 GitHub Releases**),
> **635/635** tests, **21** panel routes (**9** `GET` + **12** `POST`), schema
> **v10**, **5** slash commands, **23** tools, **8** skills, DSH `0.2.2-rc.5`
> declared and pinned, and `npm run typecheck`, `npm run build`, and
> `npm run check:package` green on that tree. Every count this plan states as
> *current* is that baseline; every count it states for a 0.12.x tree is a
> **target/budget**, not a measurement, because no 0.12.x commit exists yet.
>
> **Why the line exists.** The owner's goal is **"装上即取代 Dayflow app"** —
> *installed, it replaces the Dayflow app* — and on 2026-11-30 that goal
> **answered D10** and opened the 1.0.x cutover line, which this tree has carried
> to `v0.11.0` (23rd), the install-ready `v0.11.1` (24th), and the install-ready
> follow-up `v0.11.2` (25th). Reading the installed replacement against the app
> it replaces, the owner found **three daily entries the app has and the
> replacement does not**:
>
> 1. **Goal setting.** The app lets the user set a day's focus goal (focus
>    minutes, a distraction budget, and focus/distraction category lists); the
>    panel's goal card is **read-only** and the `dayflow_set_goal` tool goes
>    through the Dayflow app's write bridge only — the owned backend has **no
>    native goal write**.
> 2. **Card review/edit.** The app lets the user change or delete an activity
>    card; the panel is **read-only** and the owned backend's only *card* writes
>    are the Dayflow bridge, so an owned profile cannot edit or delete a card
>    **without the app running**.
> 3. **Storage management.** Frames are written to `$DSH_HOME/dayflow/frames/`
>    and retention is the `capture.keepFramesDays` profile key, but the panel
>    exposes only `frames_today`: no frame count, no total size, no oldest/newest
>    frame, no frames path, no retention readout, and no clean-up control.
>
> These are **replacement-parity gaps, not new product features**: an app user
> performs all three acts every day, and D10's claim is that the *installed
> plugin* replaces the app. Because the owned backend is the install-and-replace
> default path (a capture-enabled profile with no Dayflow database resolves
> `source: owned`), every one of the three entries must work **natively on the
> owned journal, with no Dayflow app installed, no bridge socket, and no
> "Allow edits" switch to turn on**. The plan therefore pairs each entry with
> the native owned write it needs, and keeps the Dayflow backend on the shipped
> bridge so an app-backed profile loses nothing.
>
> **The line is three single-theme patches, one per entry**, each is its own
> release commit, annotated tag, and GitHub Release:
> **0.12.0 — goal setting** (owned goal write + `POST /api/dayflow/goals`, the
> **22nd** route, + the day goal card's edit form); **0.12.1 — card
> review/edit** (owned activity update/delete + `POST /api/dayflow/activities`,
> the **23rd** route, + per-card edit and confirmed delete in the day view);
> **0.12.2 — storage management** (a frames/retention read model, panel storage
> section, `GET /api/dayflow/storage` and `POST /api/dayflow/storage/prune`,
> the **24th and 25th** routes). The route set moves **21 → 22 → 23 → 25**;
> **schema stays v10** (every write uses tables the journal already has);
> commands, tools, and skills stay **5 / 23 / 8** (the two editing tools become
> dual-backend, no tool is added); the panel still has **one entry and three
> views** (the storage surface is a section inside Journal insights, beside the
> capture strip); and **no privacy default moves** — capture stays opt-in,
> analysis consent stays `none`, analysis stays local/cloud-text as configured,
> and nothing new leaves the machine.
>
> **D10 is answered; D11 is closed for this line in the text-only sense.** The
> three entries are journal text and local frame files, not pixels, so the line
> stays **text-only**
> and adds no attachment peer, `includeImages` key, `privacy_apps` list, or image
> admission: **D11's image theme keeps its own unopened line**, and the
> `0.12.0` label it carries as a *candidate* in
> [`DECISION_BRIEFS.md`](DECISION_BRIEFS.md) §2.6/§5 is a **placeholder, not a
> reservation** — that page states versions are assigned when a line opens, and
> this line opens `0.12.x` for replacement parity; the image line's number is
> fixed when it opens. D2's option A stays sufficient (no B/C form is touched),
> and **D7 stays answered but unexecuted**: the registry still answers 404 and
> this machine is not logged in, so every 0.12.x cut is an **annotated tag and
> GitHub Release only**, with the npm publish a separate owner-confirmed step.
>
> **Relation to the real week and to 1.0.0.** The real-capture validation
> ([`REAL_WEEK.md`](REAL_WEEK.md)) is the 1.0.0 gate, and its whole point is to
> validate the *installed replacement*. A week on a tree whose panel cannot set a
> goal, cannot correct a card, and cannot show or prune its own frame storage
> would validate a replacement that **sends the user back to the app for three
> daily acts** — so **the week must run on a tree that carries all three
> entries**. `v0.11.2` stays the last tagged and Latest tree until 0.12.0 is cut;
> the plan's order is **`v0.12.2` first, then the real week on that tree, then
> 1.0.0**. Concretely: **`v0.12.0` is the 26th tag, `v0.12.1` the 27th,
> `v0.12.2` the 28th, and `v1.0.0` becomes the 29th** (the 30th if a blocking
> finding during the week forces `v0.12.3`). The former `v0.11.3` contingency —
> the 26th tag if the week on `v0.11.2` found a blocker — is **superseded**, not
> because the code changed but because **the week has not run yet**: moving it to
> the `v0.12.2` tree gives the validation the entries it is validating, and no
> seven-day window has been spent on `v0.11.2`. `REAL_WEEK.md`'s sign-off line
> and its prerequisite tree name are updated **in the 0.12.2 patch** (docs edit
> in that patch's own scope), so the record names the tree actually validated.
> `1.0.0`'s other gates are unchanged: D10 answered (the flip landed in
> `v0.11.0`), D11 open but off the text-only replacement, D2 option A
> sufficient, D7 answered but unexecuted, and the real week's seven PASS days.
>
> **Nothing on this line is landed, tagged, or pre-written.** No 0.12.x release
> commit hash, tag object hash, or measured test count appears in this page or in
> the roadmap's §0.12.x: those are recorded when each patch cuts. The only
> measured numbers here are the `v0.11.2` baseline above.

## 1. Starting point, measured

### 1.1 The tree

- `main` **`2f76fa4`** (`docs: fix the duplicated Chinese status paragraph`),
  package version **0.11.2**, annotated tag **`v0.11.2`** (the 25th tag) and
  GitHub Release **Latest**; the trail before it is `v0.11.0` (23rd) and
  `v0.11.1` (24th) cut in the same release round, with **no `v0.10.0`** (folded
  into `v0.11.0`).
- **635/635** tests, `npm run typecheck`, `npm run build`, and
  `npm run check:package` green on the cut tree; schema **v10**.
- Panel: **21** routes, **9** `GET` + **12** `POST` — `GET`
  `icon`/`day`/`month`/`week`/`insights`/`panel`/`capture/status`/`analysis/status`/`automation/status`
  and `POST` `capture/pause`/`capture/enable`/`analysis/setup`/`setup/migrate`/`tasks`/`memory`/`reflections`/`tasks/scan`/`tasks/link`/`review`/`tasks/attach`/`tasks/detach`.
- **5** slash commands, **23** tools, **8** skills, one panel entry with three
  views (month/week, day, journal insights), one client bundle.

### 1.2 Gap (a) — goal setting is read-only on the owned backend

- The owned read path exists and is already backend-symmetric:
  `dayGoalPayload` dispatches to `ownedDayGoalPayload` / `dayflowDayGoalPayload`
  (`src/queries.ts`), which reads the owned journal's `goals` and
  `goal_categories` tables and returns the same `DayGoalPayload`
  (`focus_minutes`, `distraction_limit_minutes`, `is_skipped`,
  `focus_categories`, `distraction_categories`). The goal rides the day, month,
  and week `GET` payloads as `goal: PanelGoal | null`.
- **No write path exists.** The only writer of the owned `goals` /
  `goal_categories` tables is the Dayflow importer (`src/journal.ts`, the
  `upsertGoal`/`importGenericRows` path), which writes rows with
  `source_id = 'dayflow'` from the app's database. The `dayflow_set_goal` tool
  (`src/tools/write.ts`) calls `sendEdit('goal_set', …)`, and `sendEdit` refuses
  outright when the resolved backend is owned:
  *"Editing the owned journal is not part of this release. Use journal_import to
  add Dayflow data, or select source: dayflow for app edits."* It also refuses
  when the app's **"Allow edits"** switch is off, because the bridge is the only
  channel. Both refusals are correct for the shipped tree and wrong for the
  replacement: the owned backend has neither the app nor its switch.
- The panel's goal card (`GoalCard` in `src/client/day.tsx`) renders the title,
  the focus/distraction summary, and the category chips; a day with no goal gets
  the quiet no-goal line. There is no edit control, no form, and no route that
  accepts a goal body.

### 1.3 Gap (b) — card review/edit is bridge-only

- The app can change a card's title/category and delete a card (its delete also
  removes the card's underlying observations). The plugin's
  `dayflow_update_activity` / `dayflow_delete_activity` tools do both **over the
  bridge only**, through the same `sendEdit` that refuses on the owned backend and
  needs the app's edit switch.
- The owned journal has everything a native write needs — `activities`
  (`title`, `summary`, `category`, `payload_json`, `is_deleted`, `updated_at`)
  and `observations` (`activity_id`, `is_deleted`) — and the panel already
  computes an **`edits_enabled`** flag per day payload. But
  `panelPreferences()` in `src/panel.ts` hard-codes `editsEnabled: false` for the
  owned backend, so the panel tells every owned-day payload that editing is
  unavailable; there is no per-card control in the day view and no route that
  accepts a card edit or delete.
- Import-consistency matters here and is measured: the importer's update path
  rewrites an existing activity row from the app's row (`is_deleted` and all
  text fields) whenever the app-row fingerprint changed, and the read layer
  filters only `COALESCE(is_deleted, 0) = 0`. So a repeat import — an explicit
  user act — would silently overwrite a native title/category edit or resurrect a
  natively deleted card unless the native writes and the importer agree on a
  rule. This line defines that rule (§3.3).

### 1.4 Gap (c) — frame storage has no panel surface

- Frames are written by the native capture engine under
  `<journal dir>/frames/<YYYY-MM-DD>/…` — by default
  `$DSH_HOME/dayflow/frames/` — with the `screenshots` rows
  (`source_id = 'native'`, `captured_at`, `file_path`, `file_size`) in the owned
  journal. Retention is the profile's `capture.keepFramesDays` (validated
  0–30, default **0** = delete a frame once its analysis completes) with the
  engine's fallback sweep every `capture.retentionCheckMinutes` (default 60),
  and the engine never sweeps younger than **1** day (`MIN_RETENTION_DAYS`) even
  at `keepFramesDays: 0`. The last sweep is persisted as
  `capture_state.lastSweepAt`; the last frame as `lastFrameAt`.
- The panel exposes exactly **one** storage number, `frames_today`, in the
  capture status payload. There is no total frame count, no total bytes, no
  oldest/newest frame, no frames path, no retention readout, no last-sweep time,
  and **no clean-up action**. An owned profile can therefore accumulate frames
  it cannot see or prune from the panel — the exact entry the app's settings
  surface provides.
- Two boundaries the read model must respect: `frames_today` counts only
  `source_id = 'native'` rows (imported app screenshots are *not* the plugin's
  storage), and the app's recordings under
  `~/Library/Application Support/Dayflow` are **never** touched by the plugin —
  a prune may only delete inside the plugin's own frames directory.

### 1.5 The owned write precedent this line follows

The tree already writes the owned journal directly from panel routes for the
user's own records: the task/memory/reflection add routes, the review-decision
route, the task scan/link/attach/detach routes, and the capture pause write all
go through `withJournalWrite(runtime.config.journalPath, …)` in `src/panel.ts`
with a store module behind them (`src/tasks.ts`, `src/memory.ts`,
`src/reflections.ts`, `src/review-actions.ts`, `src/capture/state.ts`), and each
demands `confirm: true` for a destructive act. The capture status already
**adds fields additively** across releases (`source`,
`dayflow_database_present`, `first_run` in 0.11.0; `owned_journal_present`,
`owned_activity_count`, `migration_needed` in 0.11.1) with no route added. The
0.12.x writes reuse both patterns: **a store module behind a route**, and
**additive contract fields** where the data already rides an existing read.

### 1.6 What this line is not

It is not: a new schema version (v10 stays); a privacy change (capture stays
opt-in, analysis consent stays `none` by default, analysis stays text-only); an
image or attachment surface (D11 not reopened); a category-store write line
(`dayflow_create_category` / `update_category` / `delete_category` stay
bridge-only on this line); a bulk editor, a card-stack or "review.cards" surface,
a resident menu-bar app, an npm publish, or a `dsh dayflow import` CLI. It adds
no new tool, command, skill, or panel view.

## 2. Iteration rules

1. **One entry per patch.** 0.12.0 is goals, 0.12.1 is cards, 0.12.2 is storage.
   A patch that grows a second theme is split, not squeezed.
2. **Dual backend or it does not ship.** Every entry works on the **owned**
   backend natively (no app, no bridge, no edit switch) and keeps the **Dayflow**
   backend on the shipped bridge (same operations, same edits gate). A route or
   tool that only works on one backend is a bug in the patch.
3. **Never write the app's database.** Owned writes go to
   `runtime.config.journalPath` inside a `withJournalWrite` transaction; app
   writes go through the bridge and nowhere else. No route opens the Dayflow
   database for writing.
4. **No schema change.** Every write uses the v10 tables the journal already has.
   A patch that needs v11 stops the line and redraws the plan; it does not sneak
   a migration into a 0.12.x cut.
5. **Additive contracts.** New payload fields are additive with documented
   absence semantics (the tree's existing style); no existing field is renamed or
   repurposed. The one semantic extension is `edits_enabled: true` on owned day
   payloads (§3.3), documented in [`PANEL.md`](PANEL.md) in that patch.
6. **The day boundary is 04:00 local, everywhere.** Goal days and card days use
   `dayWindowForKey`/`dayWindowContaining`; a write that names a date validates
   it as a real `YYYY-MM-DD` and resolves the same Dayflow day the reads use.
7. **Destructive acts demand `confirm: true` in the body and an inline
   confirmation in the UI** — no browser dialog, matching the tree's shipped
   review/detach pattern in `src/client/insights.tsx`. Frames deletion and card
   deletion are the two destructive acts on this line.
8. **Import consistency is part of the patch, not a follow-up.** A native edit
   users make must survive an explicit re-import; a native delete must not be
   resurrected (§3.3).
9. **Tests and docs travel with each patch**, on the existing fake seams — no
   live model, no macOS permission probe needed for these routes. The suite
   baseline is 635; each cut records its own measured total, not a pre-written
   one.
10. **Route budget is declared per patch and checked at cut** (§4). A patch that
    needs another route updates this page before it ships.
11. **Release mechanics per patch:** release commit, annotated tag, GitHub
    Release; no npm publish (registry 404, no login); no tag hash or test count
    pre-written in either doc.
12. **Rollback per patch is a commit revert plus (for 0.12.2) a stopped prune.**
    No schema downgrade is involved: the owned writes leave rows the shipped
    read paths already understand (goals and goal categories are read by the
    existing `ownedDayGoalPayload`; card edits are in-place row updates; prune
    only deletes frame files, which is the one irrecoverable act on the line and
    is stated in the panel copy).
13. **Privacy:** the storage surface reports local counts, sizes, times, and the
    local directory path to the local user only; it sends no frame, title, or
    path off the machine, adds no cloud body, and changes no analysis request.
    Card edits and goals are local journal text. The line adds no telemetry.

## 3. The line at patch level

### 3.1 Summary

| Patch | Entry | Native owned write | Route delta | Panel surface | Schema | Tag |
| --- | --- | --- | --- | --- | --- | --- |
| 0.12.0 | Goal setting | save/replace a day's owned goal + its focus/distraction categories | `POST /api/dayflow/goals` — 21 → **22** (9 `GET` + 13 `POST`) | goal card gains an edit form (and an empty-state set-goal action) in the day view | v10 | `v0.12.0` — 26th |
| 0.12.1 | Card review/edit | update/del title and/or category; soft-delete a card with its observations; import-protection markers | `POST /api/dayflow/activities` (body action `update` or `delete`) — 22 → **23** (9 `GET` + 14 `POST`) | per-card edit form + inline confirmed delete in the day view; `edits_enabled: true` for owned | v10 | `v0.12.1` — 27th |
| 0.12.2 | Storage management | frames read model + prune (retention window or everything) under the plugin's frames directory | `GET /api/dayflow/storage` + `POST /api/dayflow/storage/prune` — 23 → **25** (10 `GET` + 15 `POST`) | storage section in Journal insights (counts, bytes, oldest/newest, path, retention, last sweep, prune) | v10 | `v0.12.2` — 28th |
| (real week) | Real-capture validation | — | — | — | — | activity on `v0.12.2`, not a tag |
| 1.0.0 | Replacement release | — | — | — | — | `v1.0.0` — 29th, after the week's 7 PASS days |

### 3.2 0.12.0 — goal setting entry

**Goal.** An owned profile can set or replace a day's focus goal from the panel,
with no Dayflow app; an app-backed profile keeps the bridge; the
`dayflow_set_goal` tool works natively on both backends.

**Store (`src/goals.ts`, new).** One exported owned writer called inside
`withJournalWrite`, plus a small dispatcher the route and the tool share:

- `setOwnedDayGoal(db, input)` where `input` is
  `{ date: string; focus_minutes: number; distraction_limit_minutes?: number; focus_categories: readonly string[]; distraction_categories: readonly string[] }`.
- It updates the day's newest live **manual** goal row when one exists (or
  inserts a **manual** row — `source_id = 'manual'`,
  `source_key = 'goal:<YYYY-MM-DD>'` — when it does not), leaving any imported
  (`source_id = 'dayflow'`) goal row untouched so a later import cannot overwrite
  the user's goal; then rebuilds that goal's `goal_categories` rows in one
  transaction (stable `source_key = 'goal:<date>:<role>:<name>'`), inserting one
  row per focus/distraction name with `role = 'focus' | 'distraction'` and a
  `payload_json` carrying the resolved `category_color_hex` when the owned
  `categories` table knows the name.
- The goal row's `payload_json` records the skip state, and the category truth
  is the `goal_categories` rows; the row's `updated_at` refreshes on a replace
  and the whole write is one transaction, so a failure never leaves a
  half-rebuilt goal.
- `is_skipped` is **not** a form field: an explicit set **clears** any stored
  skip mark (setting a goal is the user asking to work against it) and writes
  `{ is_skipped: false }`; the app's "skip this goal" act is out of 0.12.0's
  scope and the panel has no skip control.
- **Read-preference fix (same patch):** `ownedDayGoalPayload` currently takes the
  highest `id` regardless of source. It must prefer a manual row over an imported
  one (`ORDER BY CASE WHEN source_id = 'manual' THEN 0 ELSE 1 END, id DESC`) so
  a later import of an updated app goal cannot displace a goal the user set in
  the panel. Additive, one query change, covered by a test.

**Route (`POST /api/dayflow/goals`, the 22nd).**

- Request:
  `{ date?: string; focus_minutes: number; distraction_limit_minutes?: number; focus_categories?: string[]; distraction_categories?: string[] }`.
  `date` defaults to the current Dayflow day (04:00 boundary); a malformed date
  is `400`. `focus_minutes` is required, an integer 0–1440;
  `distraction_limit_minutes`, when present, is an integer 0–1440; category
  arrays are cleaned — each entry trimmed, blanks dropped, repeats keeping their
  first position — and bounded at 20 names per side. A non-array value, a
  non-string entry, or a list over the bound answers `{ error }` JSON with `400`
  and writes nothing.
- Backend dispatch: the goal store's `setDayGoal` writes the **owned** journal
  directly (`withJournalWrite` + the owned writer) and, for the **dayflow**
  backend, checks `runtime.preferences().editsEnabled`, sends the shipped
  `goal_set` bridge operation through the same `sendBridgeOperation` path the
  tool uses, and reads the stored goal back from the app. An edits-off profile
  answers the "Allow edits" instruction as `{ error }` JSON through the route's
  failure mapper — no bridge call, no write — and a missing app/socket answers
  the existing `app_not_running` text as JSON. The route never writes the app's
  database and never reads or writes the profile file.
- Response: `{ goal: PanelGoal | null }` — the day's goal after the write, built
  with the same `panelGoal` projection the day route uses, so the client can
  update in place without a refetch. A write that removes the last target is not
  an operation in this patch (no clear/goal-delete route); a goal with
  `focus_minutes: 0` is stored as written and the card summary renders it.
- Contract additions in `src/panel-contract.ts`: `PANEL_GOAL_SET_PATH`, the
  `PanelGoalSetRequest` / `PanelGoalSetResponse` interfaces, and the documented
  `400` behavior. No field is removed from `PanelDay`/`PanelGoal`.

**Panel (`src/client/day.tsx`, `src/client/data.ts`, `src/client/state.ts`,
`src/client/locale.ts`, `src/client/styles.ts`).**

- The day view's `GoalCard` gains an **Edit goal** control; a day with no goal
  shows a **Set goal** action in place of the quiet no-goal line. Both open an
  inline form inside the card: focus minutes (number, required), distraction
  limit (number, optional), focus categories and distraction categories as
  multi-select chips drawn from the day's own categories (the names and colors
  the day payload already carries) with no free-text tag entry in this patch.
  Save and Cancel; the current values prefill the form; an unchanged save still
  writes (it is a replace, and the route is idempotent for the same body).
- Save posts to the new route, marks the card busy, replaces the day's local
  `goal` with the response's `goal`, and restores the read view; an error keeps
  the form open with the route's message; Cancel changes nothing and never sends
  a request. Escape closes the form, and no open/closed state is persisted.
- Availability: in the **owned** backend the goal entry is always available
  (there is no app switch to consult); in the **dayflow** backend the entry is
  shown but disabled with the existing "Allow edits" hint when
  `edits_enabled` is false, because the write there is the app's and needs that
  switch. This mirrors the shipped `edits_enabled` contract instead of inventing
  a second capability flag.
- Bilingual copy in the panel locale (`Edit goal` / `编辑目标`,
  `Set goal` / `设置目标`, `Focus minutes` / `专注分钟`,
  `Distraction limit` / `分心上限`, `Focus categories` / `专注类别`,
  `Distraction categories` / `分心类别`, `Save` / `保存`, `Cancel` / `取消`,
  plus the write-failure line), and the styles in the panel stylesheet. No new
  view, no new entry point, no new fetch on mount.

**Tool (`src/tools/write.ts`).** `dayflow_set_goal` becomes dual-backend: when
owned, it calls the same `setOwnedDayGoal` store inside `withJournalWrite` and
returns a JSON payload shaped like the bridge's answer; when dayflow, it keeps
`sendEdit` exactly as shipped (edits gate included). The tool description drops
the "edits" hint for the owned backend and states the per-backend requirement;
the parameters do not change, so the tool count stays **23**.

**Acceptance (assertion level).**

1. On a profile with **no Dayflow database and no bridge socket**
   (`source: owned`), `POST /api/dayflow/goals` writes the goal and the day route
   reads it back with the same focus/distraction minutes and category names (and
   colors where the owned category table knows the name).
2. A second identical save does not create a duplicate manual goal row and does
   not duplicate category rows (idempotent replace).
3. A manual goal survives a later import of a *different* app goal for the same
   day (read preference), and an imported goal with no manual row still reads as
   shipped.
4. Invalid bodies (`focus_minutes` missing, non-integer, out of 0–1440; a
   malformed date; a non-array category field; more than 20 names after
   cleaning) answer `400`, write nothing, and leave the journal byte-identical;
   blank and repeated category names are cleaned, not refused.
5. On a dayflow-backed profile the route uses the bridge and, with "Allow
   edits" off, answers the edits instruction as JSON `{ error }` without
   calling the bridge; a missing app answers the JSON `app_not_running` text.
6. The day, month, and week payloads all reflect the saved goal after the write
   (the same `dayGoalPayload` read on all three routes).
7. `dayflow_set_goal` succeeds on an owned profile with the app absent, and on a
   dayflow profile it still refuses without the edits switch.
8. Client: the edit form opens from the card and the empty state, prefill is the
   current goal, save updates the card in place, cancel/escape send nothing, and
   the disabled state appears only for the dayflow backend with edits off.
9. Route set measures **22** (9 `GET` + 13 `POST`), schema stays **v10** on the
   written journal, tools/commands/skills stay **23 / 5 / 8**, and the suite,
   typecheck, build, and `check:package` are green. No count is pre-written here;
   the patch's cut records them.

**File-level scope.** `src/goals.ts` (new); `src/panel.ts` (route + import);
`src/panel-contract.ts` (path, request/response, doc); `src/queries.ts`
(read-preference query only); `src/tools/write.ts` (`dayflow_set_goal` branch);
`src/client/day.tsx`, `src/client/data.ts`, `src/client/state.ts`,
`src/client/locale.ts`, `src/client/styles.ts`, `src/client/types.ts` if the
client type re-exports the contract; `tests/goals.test.ts` (new);
`tests/panel.test.ts`; `tests/write-tools.test.ts`; `tests/queries.test.ts`;
`tests/client-format.test.ts`; plus the patch's docs (`PANEL.md`, `TOOLS.md`,
`README.md`, `CHANGELOG.md`) and the mixed-set fixture if the helpers need one.
No change to `src/config.ts`, `src/journal.ts` schema, or any other route.

**Risks and rollback.** The goal write is additive: the shipped read path
already reads the rows, so a revert needs **no schema downgrade** and leaves any
written goal visible to the old build (it renders as the same read-only card).
The import/read-preference ordering is the subtle part and is covered by test 3;
the day-boundary validation is shared with the reads; the dayflow branch keeps
the shipped bridge behavior byte-for-byte except that an edits-off profile now
answers the readable JSON `{ error }` instead of an unhandled failure. Rollback:
revert the patch commit; no data migration; any manual goal row stays in the
journal and is simply read-only again.

**Tag.** `v0.12.0` — the **26th** tag and GitHub Release, cut only after the
patch's gates above; no npm publish.

### 3.3 0.12.1 — card review/edit entry

**Goal.** An owned profile can change a card's title and category, and delete a
card (with its observations) from the panel, with no Dayflow app; an app-backed
profile keeps the bridge; the two editing tools work natively on both backends.
The patch also makes the importer respect native edits/deletes so a repeat import
cannot undo the user's review.

**Store (`src/activities.ts`, new).** Two exported writers, called inside
`withJournalWrite`:

- `updateOwnedActivity(db, { record_id, title?, category? })`: validates the id is
  a positive integer, loads the row, answers `not_found` when the row is missing
  or soft-deleted, applies the provided fields (title trimmed, non-empty, at most
  200 characters; category trimmed, non-empty, at most 80 characters), stamps
  `updated_at`, and merges a local-edit marker into `payload_json`
  (`_local_edit: true`, `_local_edit_at: <ISO>`) while preserving every other
  payload key. The row's `source_id` is untouched, so imported rows stay
  imported.
- `deleteOwnedActivity(db, { record_id })`: soft-deletes the activity
  (`is_deleted = 1`) and its observations (`observations.activity_id = …`), and
  merges `_local_deleted: true` into the activity's `payload_json` before the
  flag is set (reads filter the row out; the marker is what protects it from a
  re-import). Nothing is hard-deleted; a hand edit of the journal can still
  recover it.
- Both return the minimal JSON the route answers (`{ activity }` for the update,
  `{ deleted: { record_id } }` for the delete).

**Import-consistency rule (part of this patch).** The importer's activity update
path (`upsertActivity` in `src/journal.ts`) checks the existing local row's
`payload_json` first: a row carrying `_local_edit` or `_local_deleted` is
**skipped** and counted as skipped with a reason (`locally edited` /
`locally deleted`) instead of being rewritten from the app row. This is the one
behavioral change to an existing write path on the line; it is what makes the
panel edit meaningful for an imported timeline, it cannot overwrite app data
(the source database is opened read-only), and it is covered by a fixture test.

**Route (`POST /api/dayflow/activities`, the 23rd).**

- Request:
  `{ action: 'update'; record_id: number; title?: string; category?: string }`
  or `{ action: 'delete'; record_id: number; confirm: true }`. A delete without
  `confirm: true` answers `400` and writes nothing (the shipped destructive-route
  pattern). An update with neither `title` nor `category` answers `400`.
  `record_id` is a positive integer; `title`/`category` bounds as in the store;
  an oversized or empty value is `400`.
- Backend branch: owned → `withJournalWrite` + the store; dayflow → the shipped
  `activity_update` / `activity_delete` bridge operations, with the same edits
  gate as the tool (edits off answers the "Allow edits" JSON `{ error }`, app
  absent answers the JSON `app_not_running` text). The route never opens the app
  database for writing.
- Response: the store's minimal JSON (`{ activity }` or
  `{ deleted: { record_id } }`). After a successful write the client **refetches
  the day route** — the day payload is the single source of truth for the card
  list, the totals, and the category chips — and keeps the row busy until the
  refetch settles, so the visible totals cannot drift from the journal.
- Contract additions: `PANEL_ACTIVITIES_PATH` plus the request/response types
  and the `400`/`404` behavior in `src/panel-contract.ts`.

**Panel (`src/client/day.tsx`, `src/client/data.ts`, `src/client/locale.ts`,
`src/client/styles.ts`).**

- Each card in the day view gains two quiet controls revealed on hover and always
  present on touch: **Edit** and **Delete**. Edit opens an inline form in the
  card row with a title input and a category select drawn from the day's
  categories (the same names/colors the chips and the day payload carry), Save
  and Cancel; Delete replaces the row with the inline confirmation
  **Delete this card? It also removes its observations. This cannot be undone.**
  plus **Delete** / **Cancel**, following the shipped review-row confirmation
  pattern (no browser dialog).
- Both actions post to the new route with the day's `record_id`; the panel
  marks the row busy while the request is in flight, disables the controls, and
  shows the route's message on failure. Availability follows the day payload's
  `edits_enabled`: **owned** now reports `true` (there is no app switch — native
  writes are always available), **dayflow** keeps the app's switch, so the
  controls are hidden/disabled with the "Allow edits" hint when it is off. The
  `edits_enabled` field's owned-side meaning is documented in
  [`PANEL.md`](PANEL.md) and `src/panel-contract.ts` in this patch.
- Bilingual copy (`Edit` / `编辑`, `Delete` / `删除`,
  `Delete this card? It also removes its observations. This cannot be undone.` /
  `删除这张卡片？其背后的观测也会一起删除，且无法撤销。`, `Save` / `保存`,
  `Cancel` / `取消`) and styles; no new view, entry, or mount-time fetch.

**Tool (`src/tools/write.ts`).** `dayflow_update_activity` and
`dayflow_delete_activity` become dual-backend: owned calls the store (delete
requires the tool's caller to have confirmed with the user, which the tool
description already demands); dayflow keeps `sendEdit` and its edits gate. Their
parameters do not change (tool count stays **23**), and `dayflow_create_category`
/ `update_category` / `delete_category` stay bridge-only on this line (their
owned write is a later patch, recorded in §8).

**Acceptance (assertion level).**

1. On an owned profile with no app and no bridge socket, update changes the
   title/category and the day, month, and week routes read the new values; the
   category chips and totals recompute as the journal dictates.
2. Delete soft-deletes the activity **and** its observations; the day route no
   longer lists the card; the row and its data still exist in the journal with
   `is_deleted = 1`.
3. A repeat import of the same app database does **not** overwrite an edited
   card and does **not** resurrect a deleted card; the imported rows untouched by
   the user still update exactly as shipped; the import record counts the
   protected rows as skipped with the reason.
4. Invalid requests (missing action, bad `record_id`, delete without
   `confirm: true`, update without fields, over-long title/category) answer
   `400` and write nothing; a missing/soft-deleted id answers `404` on owned.
5. On a dayflow-backed profile the route uses the bridge, and with edits off it
   answers the "Allow edits" JSON `{ error }` without a bridge call.
6. The two tools succeed on an owned profile with the app absent and keep their
   shipped edits-gate refusal on dayflow.
7. Client: edit opens prefilled, save updates the row, cancel sends nothing,
   delete needs the inline confirmation, the row stays busy/disabled during the
   write, and `edits_enabled: true` appears on owned day payloads while the
   dayflow behavior is unchanged.
8. Route set measures **23** (9 `GET` + 14 `POST`), schema stays **v10**, and
   suite/typecheck/build/`check:package` are green; the cut records the counts.

**File-level scope.** `src/activities.ts` (new); `src/journal.ts` (importer
skip rule + `upsertActivity` guard); `src/panel.ts` (route,
`panelPreferences` owned `editsEnabled: true`); `src/panel-contract.ts` (path,
types, `edits_enabled` doc); `src/tools/write.ts` (two dual-backend tools);
`src/client/day.tsx`, `src/client/data.ts`, `src/client/locale.ts`,
`src/client/styles.ts`; `tests/activities.test.ts` (new);
`tests/panel.test.ts`; `tests/write-tools.test.ts`; `tests/journal.test.ts`
(import protection, fixture-based); `tests/cutover-rehearsal.test.ts` if the
fixture chain asserts card counts; plus the patch's docs (`PANEL.md`, `TOOLS.md`,
`README.md`, `CHANGELOG.md`). No schema, config, or other-route change.

**Risks and rollback.** R1 of the line is here: an in-place edit is a write on
imported rows, so the import-protection rule is not optional — without it a
repeat import is data loss. The marker design keeps every other payload key,
so a shipped build reading the journal ignores it (it only sees `payload_json`
as an opaque blob); the importer change is scoped to rows that carry the marker.
Deletes are soft, so rollback is a revert plus (if wanted) a hand reset of
`is_deleted`; no schema downgrade. The `edits_enabled: true` owned semantics is
additive and documented; dayflow profiles are unchanged.

**Tag.** `v0.12.1` — the **27th** tag and GitHub Release, after the gates; no npm
publish.

### 3.4 0.12.2 — storage management entry

**Goal.** The panel shows what the plugin's own frame storage is using and lets
the user prune it — with an explicit confirmation — natively on the owned
journal, with no app; retention stays the profile's `capture.keepFramesDays`
(read-out only in this patch) and the app's recordings are never touched.

**Read model (`src/storage.ts`, new).** Two exported functions:

- `readFrameStorage(runtime)` returns
  `{ directory: string; exists: boolean; frames: { files: number; bytes: number; day_directories: number }; oldest_captured_at?: string; newest_captured_at?: string; journal: { native_rows: number; rows_with_files: number }; retention: { keep_frames_days: number; retention_check_minutes: number; last_sweep_at?: string }; frames_today: number }`.
  The file side walks the plugin's frames directory (the direction the capture
  engine writes: `<journal dir>/frames`, exposed by one shared
  `defaultFramesDirectory(journalPath)` helper in `src/paths.ts` that the engine
  also uses, so there is one definition); a missing directory reads as zeros and
  creates nothing. Times come from the native `screenshots` rows'
  `captured_at` (a file's mtime fills a file that has no row); the read never
  follows a symlink out of the directory and
  never reads frame contents — it stats files only. The journal side reads
  `screenshots` rows with `source_id = 'native'` and `COALESCE(is_deleted, 0) = 0`
  on the **owned journal only** (imported app screenshot rows are not the
  plugin's storage and are excluded by the source filter), plus
  `readCaptureState` for the last sweep. A missing owned journal reads as an
  absent journal (zeros, no file creation) and the frames directory is still
  reported if it exists.
- `pruneFrameStorage(runtime, { mode })` returns
  `{ mode: 'retention' | 'all'; removed: { files: number; bytes: number }; kept: { files: number; bytes: number }; removed_days: string[] }`.
  `mode: 'retention'` deletes files older than
  `max(capture.keepFramesDays, 1)` days — the engine's own floor, so the button
  can never delete today's evidence — and `mode: 'all'` deletes every file under
  the frames directory. Both walk only `defaultFramesDirectory(journalPath)`,
  resolve real paths and refuse to delete anything that is not inside it, delete
  files before empty day directories, tolerate already-missing files (idempotent,
  a second run removes 0), then open the owned journal in `withJournalWrite` and
  clear `file_path`/`file_size` on the matching native rows (rows stay; the
  analysis pipeline already treats a missing file as a skip, and the day counts
  stay honest). It never touches `~/Library/Application Support/Dayflow`, never
  deletes a journal row, and never follows a symlink. The function runs on the
  route's request; it does not need the capture engine or the app.

**Routes (the 24th and 25th).**

- `GET /api/dayflow/storage` — the 24th route (the `GET` count moves 9 → 10;
  the `POST` below then makes the set 10 `GET` + 15 `POST`, i.e. 25). Reads
  `readFrameStorage` and answers `{ storage: … }`. It is lazy: the panel calls it only when the storage section
  is opened/refreshed, and it is **not** added to the mount-time capture-status
  probe — a directory walk must not ride the first-run probe, and it is not
  folded into the insights payload either, which stays a journal read (the
  panel's heavy read stays one read).
- `POST /api/dayflow/storage/prune` — the 25th route. Request
  `{ mode: 'retention' | 'all'; confirm: true }`; a missing/false `confirm` or an
  unknown mode answers `400` and deletes nothing. Response: the prune result
  plus a fresh `readFrameStorage` (so the panel can re-render without a second
  round trip). A filesystem failure answers `{ error }` with `503`
  (`database_error`-class handling) instead of a crash; nothing outside the
  frames directory is ever a candidate.
- Contract additions in `src/panel-contract.ts`: `PANEL_STORAGE_PATH`,
  `PANEL_STORAGE_PRUNE_PATH`, and the request/response types including the
  `400`/`503` behavior. No existing payload field changes.

**Panel (the storage section in Journal insights).**

- Under the shipped capture strip, a compact **Storage** block shows: frames on
  disk and their total size, days with frames, the oldest and newest frame time,
  the frames directory path (monospace, selectable), the configured retention
  (`capture.keepFramesDays` and `capture.retentionCheckMinutes`), the last sweep
  time when one has run, and today's native frame count (reusing the capture
  strip's number). A profile with no frames shows a quiet empty state rather than
  zeros pretending to be data; a missing directory says so plainly.
- One action: **Clean up frames** with two inline choices —
  **Delete frames older than retention** (the `retention` mode) and
  **Delete all frames** (the `all` mode) — each followed by the inline
  confirmation pattern (no browser dialog):
  **Delete N frames (M MB)? This cannot be undone.** and **Delete** / **Cancel**.
  The copy names what is not deleted (the journal's cards and observations stay,
  the Dayflow app's recordings are not touched), warns that pruning removes
  frames the analysis has not read yet (analysis then skips them), and shows the
  result line after the write (for example `Removed 412 frames (86.1 MB).`).
- Retention **value** stays a profile edit in this patch: the block shows the
  key and its current value, and the plan defers a `configEditor` form to change
  `capture.keepFramesDays` (§8) because a config write restarts the plugin and
  the shipped panel rule is that profile settings are edits; the clean-up action
  already gives the user the effect they need with the configured window.
- Bilingual copy (`Storage` / `存储`, `Frames` / `帧`, `Frames on disk` /
  `磁盘上的帧`, `Retention` / `保留期`, `Last cleanup` / `上次清理`,
  `Clean up frames` / `清理帧`, `Delete frames older than retention` /
  `删除早于保留期的帧`, `Delete all frames` / `删除全部帧`,
  `This cannot be undone.` / `此操作无法撤销。`) and styles. No new view, entry
  point, or mount-time fetch.

**Acceptance (assertion level).**

1. With a frames directory holding files across several days and native rows in
   the journal, `GET /api/dayflow/storage` reports the file count, total bytes,
   day count, oldest/newest times, and the configured retention, and its numbers
   agree with the files on disk and with `frames_today`.
2. `mode: 'retention'` deletes only files older than
   `max(keepFramesDays, 1)` days, clears the matching rows' `file_path`, keeps
   the rows, never deletes anything created within the floor window, and the
   second identical run removes 0.
3. `mode: 'all'` empties the frames directory, clears every native row's
   `file_path`, keeps all journal rows and cards, and a missing directory is a
   successful no-op that creates nothing.
4. A body without `confirm: true` or with an unknown mode answers `400` and
   deletes nothing; a file outside the frames directory (including a symlinked
   path and the app's recordings directory) is never deleted.
5. `GET` on an owned profile with no journal and no frames directory answers
   zeros with `exists: false` and creates no file; `GET` never deletes or writes.
6. The panel section renders the numbers, empty states, both clean-up choices,
   the inline confirmation, the result line, and the not-deleted copy; the
   section fetches only when shown, not at mount.
7. Route set measures **25** (10 `GET` + 15 `POST`), schema stays **v10**, and
   suite/typecheck/build/`check:package` are green; the cut records the counts.

**File-level scope.** `src/storage.ts` (new); `src/paths.ts`
(`defaultFramesDirectory` helper); `src/capture/engine.ts` (use the helper for
its default frames directory, no behavior change, one test asserting equality);
`src/panel.ts` (two routes); `src/panel-contract.ts` (paths, types);
`src/client/insights.tsx` (storage block), `src/client/data.ts`,
`src/client/locale.ts`, `src/client/styles.ts`; `tests/storage.test.ts` (new,
temp directories); `tests/panel.test.ts`; `tests/capture-engine.test.ts` if the
helper is asserted there; plus the patch's docs (`PANEL.md`, `CONFIGURATION.md`,
`README.md`, `CHANGELOG.md`) and `REAL_WEEK.md`'s tree-name/sign-off line
(§3.5). No config default, schema, or other-route change.

**Risks and rollback.** The destructive act is the line's only irreversible one:
frames deleted are gone, and no rollback restores them — hence the mandatory
`confirm: true`, the two-mode choice with the retention floor, the path
containment, the inline confirmation, and the copy that says it cannot be
undone. The read model must keep native-only (`source_id = 'native'`) numbers or
it will report the app's imported screenshot rows as if they were ours; the
journal rows survive a prune so day/month counts and analysis skip bookkeeping
keep working. Rollback: revert the patch (the routes disappear; deleted frames
stay deleted); no schema downgrade.

**Tag.** `v0.12.2` — the **28th** tag and GitHub Release, after the gates; no npm
publish.

### 3.5 The real week, on the 0.12.x tree (activity on `v0.12.2`, not a tag)

The real-capture validation keeps its shipped manual and sign-off
([`REAL_WEEK.md`](REAL_WEEK.md)): an installed profile with the Dayflow app
migrated (or the fresh-install route with the database absent from that profile's
view), seven consecutive Dayflow days with capture and text-only analysis on
`source: owned`, zero data loss across at least two restarts, the data-integrity
comparison, the rollback drill, and the sign-off. **What moves is the tree it
runs on and the entries it exercises.** The week now runs **after `v0.12.2` is
cut**, on the `v0.12.2` tree, so the validated replacement includes the three
entries: the manual's Day 1–7 table gains a check for setting a goal, for editing
and deleting a card, and for reading and pruning the storage section, and the
manual's prerequisite/tree-name text and the sign-off line's
**"REAL_WEEK.md completed on v0.12.2 with 7 PASS days"** are updated in the
0.12.2 patch (docs only, that patch's scope). If the owner ever starts the week
on an earlier tree, those days do not count toward the parity claim and the seven
days restart on a tree that carries the entries. **`v1.0.0` is the 29th tag**
after the week's PASS (the 30th if a blocking finding forces `v0.12.3` and a
re-validated window); `v0.11.2` remains Latest until `v0.12.0` is cut. The
`v0.11.3` line item in §1.0.x of the roadmap is superseded by this ordering —
not by a code change, but because no seven-day window has been spent on
`v0.11.2` yet.

## 4. Route, schema, and count budget

| After patch | Routes | `GET` | `POST` | Schema | Tools | Commands | Skills | Views / entries |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| baseline `v0.11.2` | 21 | 9 | 12 | v10 | 23 | 5 | 8 | 3 / 1 |
| 0.12.0 | **22** | 9 | 13 | v10 | 23 | 5 | 8 | 3 / 1 |
| 0.12.1 | **23** | 9 | 14 | v10 | 23 | 5 | 8 | 3 / 1 |
| 0.12.2 | **25** | 10 | 15 | v10 | 23 | 5 | 8 | 3 / 1 |

The two 0.12.2 routes are deliberate: a read that walks the frames directory must
not ride the mount-time capture-status probe (fix 2's mount-time read), and a
destructive write must not be a `GET` or a body mode of the storage read. A
future retention-value form would add a third route only if the owner wants the
panel to write `capture.keepFramesDays`; this plan keeps that a profile edit
(§8).

## 5. Risks and mitigations, ranked

1. **Re-import undoes native card review (R1, 0.12.1).** The importer updates
   existing rows from the app's row. Mitigation: the `_local_edit` /
   `_local_deleted` markers plus the importer skip rule, a fixture test that
   imports twice around an edit/delete, and the same protection in the migration
   card's repeat path. Residual: the protection is keyed on the marker; a hand
   edit that removes the marker gives the import the power to overwrite, which is
   the documented escape hatch.
2. **Irreversible frame deletion (R2, 0.12.2).** Frames are real files. Mitigation:
   mandatory `confirm: true`, an inline confirmation that names the count and
   size, the retention floor of one day for the safe mode, path containment, and
   copy that says the act cannot be undone. Residual: `mode: 'all'` is
   deliberately total; the copy says so.
3. **Goal/import disagreement (R3, 0.12.0).** A goal the user set in the panel
   must not be displaced by a later import. Mitigation: manual rows live under
   their own `source_id`, the read prefers manual rows, and a test imports an
   app goal after a manual one.
4. **Dayflow-backend regression (R4, all).** App-backed profiles today edit
   through the bridge and its "Allow edits" switch. Mitigation: the dayflow
   branch keeps the shipped calls and gate; the route's only addition is a JSON
   `{ error }` instead of a generic failure; panel availability follows
   `edits_enabled`; each patch has a dayflow-path test.
5. **Privacy surface creep (R5, all).** No new external call, no image, no
   telemetry; analysis stays text-only. The storage read is local and reports
   sizes/paths to the local panel only; card titles and goals are local journal
   text, already handled by the shipped text-only analysis consent. Nothing in
   this line changes the analysis request or adds a cloud body.
6. **Destructive actions on the wrong target (R6, 0.12.2).** A prune must only
   ever touch the plugin's frames directory. Mitigation: one shared
   `defaultFramesDirectory` helper, real-path containment checks, no symlink
   following, native-source filtering, and a test that plants a file outside the
   directory (and a symlink) and asserts it survives.
7. **Concurrent writes / journal contention (R7, 0.12.0/0.12.1).** Writes are
   short `withJournalWrite` transactions; reads stay `withJournal`, which leaves
   a stable journal read-only. No route holds a transaction across a filesystem
   walk (the prune deletes files first, then writes rows in one transaction).
8. **Schema drift (R8, all).** No patch needs v11; a patch that would need one
   stops the line. Every write targets existing v10 columns.
9. **Counts drift (R9, all).** The panel contract is additive; the route budget
   is declared and re-measured at each cut; a cut records its own measured test
   total, never a plan estimate.
10. **Rollback cannot undo a prune (R10, 0.12.2).** Recorded explicitly: every
    other act on the line is recoverable (goals and edits by revert, deletes by a
    hand reset of `is_deleted`); deleted frame files are not.

## 6. Definition of Done, every patch

A patch is done only when all of these hold on its tree:

1. The dual-backend behavior above is implemented and covered: owned native write
   with **no app and no bridge socket**, dayflow bridge with the edits gate.
2. The listed acceptance assertions pass, and the suite, `npm run typecheck`,
   `npm run build`, and `npm run check:package` are green.
3. The route/schema/count budget is the one declared in §4 (or this page is
   updated first, and the roadmap with it).
4. No schema version, privacy default, tool/command/skill count, panel view
   count, or entry-point count moves.
5. Docs updated with the patch: `PANEL.md` (the surface and its behavior),
   `TOOLS.md` (the two editing tools' backend rule), `CONFIGURATION.md` where the
   patch reads config, `README.md` and `CHANGELOG.md`, this plan's section marked
   **landed at its tag** only after the cut, and `ROADMAP.md`'s §0.12.x row
   updated with the measured counts and the tag — **never pre-written**.
6. The release commit is made, the annotated tag cut, and the GitHub Release
   published; no npm publish; no secret, frame content, card title, or profile
   path appears in a committed record.
7. The rollback path is written in the patch's release note: revert the commit;
   no schema downgrade; call out the one irreversible act of 0.12.2.

## 7. Tag order, contingencies, and rollback

- **Order:** `v0.12.0` (26th) → `v0.12.1` (27th) → `v0.12.2` (28th) → the real
  week on the `v0.12.2` tree → `v1.0.0` (29th). `v0.11.2` (25th) stays Latest
  until `v0.12.0` is cut. A blocking finding during the week adds `v0.12.3`
  (29th, with 1.0.0 then 30th); no other patch is planned on the line.
- **Why this order:** goals first — it is the smallest native-write patch and it
  proves the owned-write plumbing (store, route, dual backend, inline form) on a
  non-destructive act; cards second — it is the entry with the import-consistency
  rule and the first destructive act, and it builds on the goal patch's route and
  form patterns; storage third — it is independent of the other two but needs the
  same route and panel-section pattern, and putting the line's only irreversible
  act last means the two earlier cuts are already validated before the panel
  grows a delete button. The week comes after all three because validating the
  replacement without them validates a replacement that sends the user to the
  app.
- **Rollback ladder:** (a) revert the patch commit — the routes and controls
  disappear and the shipped read paths keep working; (b) config rollback never
  needed (no config write on this line); (c) no schema downgrade (v10 stays);
  (d) data left by a reverted patch is readable by the old build (goals read by
  `ownedDayGoalPayload`, card edits are row updates, prune leaves the rows);
  (e) a prune's deleted files are gone — the release note says so and the UI
  copy says so before the click.

## 8. What this line does not do

- **No image admission and no D11 work.** The line is text-only; D11's image
  theme stays open and unopened, with its number fixed when it opens (the
  `0.12.0` candidate label in [`DECISION_BRIEFS.md`](DECISION_BRIEFS.md) §2.6/§5
  is a placeholder and this plan takes `0.12.x` for replacement parity).
- **No category-store writes.** `dayflow_create_category` / `update_category` /
  `delete_category` stay bridge-only; an owned profile's category palette is
  whatever the journal stores, and changing that store is a later, separate
  theme.
- **No goal skip/clear action.** The app's separate "skip this goal" act and a
  clear-a-goal control are not in 0.12.0 (an explicit set clears a stored skip
  mark); if the owner wants them, a later patch adds them.
- **No retention-value form in the panel.** `capture.keepFramesDays` is shown and
  honoured, not edited: the clean-up action covers the need with the configured
  window and a profile edit stays the way to change it (§3.4); a `configEditor`
  form is a candidate for a later patch.
- **No bulk edit, no undo stack, no category-wide renames, no card stack
  (`review.cards`)**, no resident menu-bar app, no npm publish, no
  `dsh dayflow import` CLI, no new tool/command/skill/view/entry point.
- **No change to the Dayflow backend's behavior** beyond the readable JSON
  `{ error }` edits-off answer on the two new routes.

## 9. Decisions taken by this plan (no owner answer needed)

1. **Three patches, not one.** Each entry is a single-theme cut with its own tag,
   so a regression in the card editor cannot hold the goal form hostage.
2. **Owned writes always available; the dayflow backend keeps its switch.** The
   panel's `edits_enabled` becomes backend-true for owned (there is no switch),
   and stays the app's switch for dayflow.
3. **Card deletes are soft in the journal** (`is_deleted = 1`, observations too),
   with an import-protection marker; frames deletes are real files with a
   mandatory confirmation and the retention floor.
4. **Goal writes are manual-source rows** so an import can never overwrite a goal
   set in the panel, and the owned read prefers manual rows.
5. **The storage read is lazy and separate** from the mount-time capture status
   and from the insights payload, and clean-up is one `POST` with two explicit
   modes.
6. **Retention value stays a profile edit** on this line.
7. **The real week moves to the `v0.12.2` tree** (no week has been spent on
   `v0.11.2`), and 1.0.0 becomes the 29th tag.

## 10. Related records

- [`ROADMAP.md`](ROADMAP.md) §0.12.x — this line's status table and its relation
  to §1.0.x, the real week, and 1.0.0.
- [`ROADMAP.md`](ROADMAP.md) §1.0.x and [`PATCH_PLAN_1.0.md`](PATCH_PLAN_1.0.md)
  — the cutover line this line extends before 1.0.0.
- [`REAL_WEEK.md`](REAL_WEEK.md) — the owner-facing manual and sign-off; its
  tree name and Day 1–7 table are updated in the 0.12.2 patch.
- [`PANEL.md`](PANEL.md) — the panel surface (the storage section, the goal and
  card edits, the owned `edits_enabled` semantics land there with each patch).
- [`TOOLS.md`](TOOLS.md) — the two editing tools' dual-backend rule.
- [`CONFIGURATION.md`](CONFIGURATION.md) — `capture.keepFramesDays`,
  `capture.retentionCheckMinutes`, and the journal/frames locations the storage
  read reports.
- [`OWNER_DECISIONS.md`](OWNER_DECISIONS.md) — D10 answered, D11 open and off
  this line, D2 option A sufficient, D7 answered but unexecuted.
- [`DECISION_BRIEFS.md`](DECISION_BRIEFS.md) §2.6/§5 — the image line's
  placeholder number, not a reservation.
- [`MIGRATION.md`](MIGRATION.md) — the import path whose re-run the 0.12.1
  protection rule makes safe for edited/deleted cards.
