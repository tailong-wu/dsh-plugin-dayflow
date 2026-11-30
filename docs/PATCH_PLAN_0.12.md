# Patch plan: the 0.12.x line — the panel entries install-and-replace still lacks

> Status: **`v0.12.0` is cut — the 26th tag and GitHub Release, and Latest
> from the cut — and all four patches ship in it.** This page is the execution
> plan and the executed record of the 0.12.x line. **0.12.0** (goal setting),
> **0.12.1** (the Settings view), and **0.12.2** (card review/edit) were
> implemented on `main` as **`5918df9`**, **`8be3c6a`**, and **`6fde656`**;
> **0.12.3** (storage management) as **`2270761`**; each was documented by the
> docs round beside it (**`8ad61ca`**, **`41d8ec2`**, **`e6f83be`**, and
> **`1b06d8b`**). **All four are included in `v0.12.0`.** The cut is the lead's
> release: release commit **`446fcf5`** (`chore(release): 0.12.0`, package
> version **0.12.0**), annotated tag **`v0.12.0`** (tag object
> **`e0f09fc6506a4b46dd9e73bcf6978e689e0c2402`**), GitHub Release **Latest**,
> cut 2026-11-30. The trail is **26 tags / 26 GitHub Releases**, with `v0.11.2`
> (25th) as the previous tag; the withdrawn four-cut schedule's `v0.12.1` /
> `v0.12.2` / `v0.12.3` tags do **not** exist (fold rationale below) — only a
> blocking-finding contingency named `v0.12.1` remains possible after the week.
> The next step is the owner's real week
> **on the `v0.12.0` tree**, then `1.0.0` (the 27th tag) — not a 0.12.x cut.
>
> **One release, not four — and why.** The line was planned as four single-theme
> cuts (`v0.12.0`–`v0.12.3`, the 26th–29th tags). It folded into **one release,
> `v0.12.0` (the 26th tag, now cut)**, carrying all four patches, because the
> patches
> never bumped the package version: every implementation commit — `5918df9`,
> `8be3c6a`, `6fde656`, and the storage commit `2270761` — carries package
> version **0.11.2**, and this repository's release tooling derives the tag from
> the bumped version (`scripts/release.mjs`: a release commit bumps the version,
> then the tag is cut on it) while its CI refuses a release tag that does not
> name exactly the `package.json` version (`.github/workflows/ci.yml`, the
> "Tag matches package.json" step). A retro tag on a 0.11.2 tree would fail that
> tag==version gate,
> and writing version bumps into the historical commits would rewrite history
> to manufacture four releases the repository never made. **One release that
> names what it contains is the honest record**; the four patches keep their
> own implementation records, commits, acceptance lists, and fold rationale
> below. What is withdrawn is only the four-cut schedule: the former
> `v0.12.1`–`v0.12.3` cuts (27th–29th) are **not cut**, and no patch is
> renumbered.
>
> **The cut re-measures the line.** The pre-line baseline at `main`
> **`2f76fa4`** measured **635/635** tests and **21** routes (**9** `GET` +
> **12** `POST`); **0.12.0** at **`5918df9`** measured **657/657** tests and
> **22** routes (**9** + **13**); **0.12.1** at **`8be3c6a`** measured
> **693/693** tests and **24** method entries over **23** unique paths
> (**10** + **14**); **0.12.2** at **`6fde656`** measured **723/723** tests
> and **25** method entries over **24** unique paths (**10** + **15**); and
> **0.12.3** at **`2270761`** measured **757/757** tests and **27** method
> entries over **26** unique paths (**11** `GET` + **16** `POST`). The tagged
> tree (**`446fcf5`**) measures the same **757/757** and **26 unique paths /
> 27 method entries**: the release commit adds only the version bump.
> Schema is **v10**, with **5** slash commands, **23** tools, **8** skills, one
> panel entry with **four** views, DSH `0.2.2-rc.5` declared and pinned, and
> `npm run typecheck`, `npm run build`, and `npm run check:package` green on
> each implementation tree and on the tagged tree. Package version is **0.12.0**
> on the tag; the four patch trees carried **0.11.2** because none of them
> bumped it (the fold reason below). **Each patch's acceptance list in §3 is
> met on its own tree**, the release commit and tag object are recorded above,
> and CI is green on `main` and on the tag.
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
> On the same day the owner added a **fourth requirement that is not a parity
> gap**: **「应该有设置 UI 界面，不用都去 profile 调整」** — *there should be a
> settings UI; not everything should require editing the profile.* At planning
> time the panel's settings surface was three narrow one-click setup writes
> (capture on, analysis setup, migration); **every other knob** — capture cadence
> and retention, pause apps and displays, the analysis switches and model pair,
> the automation schedule, the read backend, and the panel's own five switches —
> was a profile-patch edit plus a plugin restart. The app has a settings screen; the
> replacement that claims to replace it treats the profile as an installation
> file, not a settings surface. A week validating a replacement whose every
> setting still needs a profile edit would validate the wrong product.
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
> **The line is four single-theme patches, one per entry**, all four included
> in the line's one release (`v0.12.0`, the 26th tag):
> **0.12.0 — goal setting** (owned goal write + `POST /api/dayflow/goals`, the
> **22nd** method entry, + the day goal card's edit form; **implemented on
> `main` `5918df9`, included in `v0.12.0`**); **0.12.1 — Settings view** (the
> panel's **4th view**, `GET` + `POST /api/dayflow/settings` — the **23rd and
> 24th** method entries — a whitelisted partial profile patch written through
> the composition's `configEditor`, and no journal write; **implemented on
> `main` `8be3c6a`, included in `v0.12.0`**); **0.12.2 — card review/edit**
> (owned activity update/delete + `POST /api/dayflow/activities`, the **25th**
> method entry, + per-card edit and confirmed delete in the day view;
> **implemented on `main` `6fde656`, included in `v0.12.0`**);
> **0.12.3 — storage management** (a frames/retention read model, panel storage
> section, `GET /api/dayflow/storage` and `POST /api/dayflow/storage/prune`,
> the **26th and 27th** method entries; **implemented on `main` `2270761`,
> included in `v0.12.0`**). The route set moved **21 → 22 → 24 → 25 → 27
> method entries** over **21 → 22 → 23 → 24 → 26 unique paths**;
> **schema stays v10** (every journal write uses tables the journal already
> has); commands, tools, and skills stay **5 / 23 / 8** (the two editing tools
> become dual-backend, no tool is added); the panel still has **one entry**, and
> grows **three views → four** — the Settings view is the line's one declared
> surface-count change — with the storage surface a section inside Journal
> insights, beside the capture strip; and **no privacy default moves** — capture
> stays opt-in, analysis consent stays `none`, analysis stays local/cloud-text
> as configured, and nothing new leaves the machine.
>
> **D10 is answered; D11 is closed for this line in the text-only sense.** The
> entries are journal text, local frame files, and the plugin's own config, not
> pixels, so the line stays **text-only**
> and adds no attachment peer, `includeImages` key, `privacy_apps` list, or image
> admission: **D11's image theme keeps its own unopened line**, and the
> `0.12.0` label it carries as a *candidate* in
> [`DECISION_BRIEFS.md`](DECISION_BRIEFS.md) §2.6/§5 is a **placeholder, not a
> reservation** — that page states versions are assigned when a line opens, and
> this line opens `0.12.x` for replacement parity; the image line's number is
> fixed when it opens. D2's option A stays sufficient (no B/C form is touched),
> and **D7 stays answered but unexecuted**: the registry still answers 404 and
> this machine is not logged in, so `v0.12.0` ships as an **annotated tag and
> GitHub Release only** (no npm publish — a separate owner-confirmed step).
>
> **Relation to the real week and to 1.0.0.** The real-capture validation
> ([`REAL_WEEK.md`](REAL_WEEK.md)) is the 1.0.0 gate, and its whole point is to
> validate the *installed replacement*. A week on a tree whose panel cannot set a
> goal, cannot correct a card, cannot see or prune its own frame storage, and
> still sends the owner into the profile to change a setting would validate a
> replacement that **sends the user back to the app for three daily acts and the
> profile for every configuration change** — so **the week must run on a tree
> that carries all four entries**, which with the single release means **the
> `v0.12.0` tree**, cut on 2026-11-30 and Latest. The plan's order was
> **`v0.12.0` first (the one release carrying all four patches), then the real
> week on that tree, then 1.0.0**; the release is cut, so **the week is the next
> step**.
> Concretely: **`v0.12.0` is the 26th tag and carries the whole line, and
> `v1.0.0` becomes the 27th** (the 28th if a blocking finding during the week
> forces `v0.12.1`, the 27th tag). The former `v0.11.3` contingency — a 26th tag
> if the week on `v0.11.2` found a blocker — is **superseded**, not because the
> code changed but because **the week has not run yet**: moving it to the
> `v0.12.0` tree gives the validation the entries it is validating, and no
> seven-day window has been spent on `v0.11.2`. `REAL_WEEK.md`'s sign-off line
> and its prerequisite tree name were updated **in the release round** (docs edit
> in that round's own scope; not in this page's two files), so the record names
> the tree actually validated. `1.0.0`'s other gates are unchanged: D10 answered
> (the flip landed in `v0.11.0`), D11 open but off the text-only replacement, D2
> option A sufficient, D7 answered but unexecuted, and the real week's seven
> PASS days.
>
> **The cut is recorded, and nothing future is pre-written.** The only measured
> numbers here are the implementation ladder above and each patch's own tree
> record, and the recorded implementation hashes are the six commits named there
> (three feature commits, three docs rounds) plus the storage commit
> **`2270761`** (documented by **`1b06d8b`**). The line's release facts are the
> lead's cut and appear above and in the roadmap's §0.12.x: release commit
> **`446fcf5`**, annotated tag **`v0.12.0`** (tag object
> **`e0f09fc6506a4b46dd9e73bcf6978e689e0c2402`**), GitHub Release **Latest**,
> package **0.12.0**, cut 2026-11-30. **No future tag is pre-written:** `v1.0.0`
> (27th) and the contingency `v0.12.1` (27th, pushing 1.0.0 to 28th) are planned
> outcomes only — neither exists. All four entries are **included in the tagged
> tree** and their acceptance lists are met on their own trees; **the only cut
> ahead is `v1.0.0` after the real week on `v0.12.0`.**

## 1. Starting point, measured

### 1.1 The tree

- The tagged tree is **`446fcf5`** (`chore(release): 0.12.0`; `main`
  **`1b06d8b`** before it, `docs: record the storage entry and fold 0.12 into one
  release`), carrying all four implementation rounds: **`5918df9`**
  (`feat(panel): add the day-goal editing entry`, 0.12.0), **`8be3c6a`**
  (`feat(panel): add the settings view for profile configuration`, 0.12.1),
  **`6fde656`** (`feat(day): review cards in place on the owned journal`,
  0.12.2), and **`2270761`** (`feat(storage): show and prune the native frame storage`,
  0.12.3), documented by **`8ad61ca`**, **`41d8ec2`**, **`e6f83be`**, and
  **`1b06d8b`**.
  Package version **0.12.0**, annotated tag **`v0.12.0`** (the 26th tag, tag
  object `e0f09fc`) and GitHub Release **Latest**; the previous tag is
  **`v0.11.2`** (25th, release commit `7417844`, tag object `1ed7051`), and
  the trail before it is `v0.11.0` (23rd) and `v0.11.1` (24th) cut in the same
  release round, with **no `v0.10.0`** (folded into `v0.11.0`).
- **757/757** tests measured on the tagged tree (all four entries' suites
  included); `npm run typecheck`, `npm run build`, and `npm run check:package`
  green on the tagged tree and on each implementation tree (recorded in
  `CHANGELOG.md` at each docs round); schema **v10**; CI green on `main` and on
  the tag.
- Panel: **26** unique paths, **27** method entries — **11** `GET` + **16**
  `POST`. `GET` `icon`/`day`/`month`/`week`/`insights`/`config`/`settings`/
  `storage`/`capture/status`/`analysis/status`/`automation/status` and `POST`
  `settings`/`capture/pause`/`capture/enable`/`analysis/setup`/`setup/migrate`/
  `tasks`/`memory`/`reflections`/`tasks/scan`/`tasks/link`/`review`/
  `tasks/attach`/`tasks/detach`/`goals`/`activities`/`storage/prune`.
- **5** slash commands, **23** tools, **8** skills, one panel entry with four
  views (month/week, day, journal insights, Settings), one client bundle.
- **The planning baseline is superseded, not erased.** The first revision of
  this page was written against `main` `2f76fa4` (**635/635** tests, **21**
  routes, 9 `GET` + 12 `POST`); the implementation ladder then measured
  **657/657** and **22** routes at `5918df9` (0.12.0), **693/693** and **24**
  method entries over **23** unique paths (10 + 14) at `8be3c6a` (0.12.1),
  **723/723** and **25** method entries over **24** unique paths (10 + 15) at
  `6fde656` (0.12.2), and **757/757** and **27** method entries over **26**
  unique paths (11 + 16) at `2270761` (0.12.3) and on the tagged tree. The route
  arithmetic below starts from the planning baseline's **21** and climbs the
  four declared steps.

### 1.2 Gap (a) — goal setting is read-only on the owned backend (closed on `main`)

- **Status:** implemented on `main` as `5918df9`, **included in `v0.12.0`**
  (the **26th** tag). Its tree measured **657/657** tests and **22** routes; the
  acceptance list in §3.2 is the executed record and is met, and the release
  commit `446fcf5` carries it.
- The owned read path exists and is already backend-symmetric:
  `dayGoalPayload` dispatches to `ownedDayGoalPayload` / `dayflowDayGoalPayload`
  (`src/queries.ts`), which reads the owned journal's `goals` and
  `goal_categories` tables and returns the same `DayGoalPayload`
  (`focus_minutes`, `distraction_limit_minutes`, `is_skipped`,
  `focus_categories`, `distraction_categories`). The goal rides the day, month,
  and week `GET` payloads as `goal: PanelGoal | null`.
- **Before 0.12.0 no write path existed.** The only writer of the owned
  `goals` / `goal_categories` tables was the Dayflow importer (`src/journal.ts`,
  the `upsertGoal`/`importGenericRows` path), which writes rows with
  `source_id = 'dayflow'` from the app's database. The `dayflow_set_goal` tool
  (`src/tools/write.ts`) called `sendEdit('goal_set', …)`, and `sendEdit`
  refused outright when the resolved backend was owned:
  *"Editing the owned journal is not part of this release. Use journal_import to
  add Dayflow data, or select source: dayflow for app edits."* It also refused
  when the app's **"Allow edits"** switch was off, because the bridge is the only
  channel. Both refusals were correct for the shipped tree and wrong for the
  replacement: the owned backend has neither the app nor its switch.
- The panel's goal card (`GoalCard` in `src/client/day.tsx`) rendered the title,
  the focus/distraction summary, and the category chips; a day with no goal got
  the quiet no-goal line; there was no edit control, no form, and no route that
  accepts a goal body.

### 1.3 Gap (b) — card review/edit is bridge-only (closed on `main`)

- **Status:** implemented on `main` as `6fde656`, **included in `v0.12.0`**
  (the **26th** tag). Its tree measured **723/723** tests and **25** method
  entries over **24** unique paths; the acceptance list in §3.4 is the executed
  record and is met, and the release commit `446fcf5` carries it.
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
  rule. This line defines that rule (§3.4).

### 1.4 Gap (c) — frame storage has no panel surface (closed on `main` `2270761`)

- **Status:** implemented on `main` as `2270761`, **included in `v0.12.0`**
  (the **26th** tag); the scope in §3.5 is the executed record, its acceptance
  list is met on its tree, and the release commit `446fcf5` carries it. Its
  tree measures **757/757** tests and **27** method entries over **26** unique
  paths (**11** `GET` + **16** `POST`).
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
- The retention **value** stopped being a profile-only edit when 0.12.1 landed:
  the Settings view edits `capture.keepFramesDays` (and the analysis/capture/
  automation keys) through `configEditor`; the 0.12.3 storage block reads the
  value and points at that view instead of growing its own form (§3.5).

### 1.5 Gap (d) — no settings surface: every setting is a profile edit (closed on `main`)

- **Status:** implemented on `main` as `8be3c6a`, **included in `v0.12.0`**
  (the **26th** tag). Its tree measured **693/693** tests and **24** method
  entries over **23** unique paths; the acceptance list in §3.3 is the executed
  record and is met, and the release commit `446fcf5` carries it.
- The panel's views were month/week, day, and Journal insights. There was **no
  settings view**: changing `capture.enabled`, `capture.intervalSeconds`,
  `capture.keepFramesDays`, `capture.pauseApps`, `capture.displays`,
  `analysis.enabled`/`consent`/`provider`/`model(s)`/budgets,
  `automation.enabled`/`dailyAt`/`weeklyOn`/`catchUp*`, `source`, or any of the
  five panel switches (`panel`, `edits`, `skills`, `icons`, `memoryContext`)
  means editing the profile patch by hand and restarting the plugin.
- Three narrow config writes exist, and each is a one-click **setup** action,
  not a settings surface: `POST /api/dayflow/capture/enable` writes
  `capture.enabled: true`; `POST /api/dayflow/analysis/setup` writes
  `analysis.consent` + a provider/model pair + `models: []`;
  `POST /api/dayflow/setup/migrate` writes `source: owned`, the `dayflow` alias,
  and `capture.enabled: true` after an import. Each delegates to a
  composition-injected callback because **only the composition may persist
  configuration** — the routes never read or write the profile file.
- A settings view is the generalization of that pattern: one read route that
  reports the resolved values and whether this profile can save, and one write
  route that accepts a validated, whitelisted partial patch, merges it into the
  current profile row through the same `configEditor.edit`/Loader reconcile the
  three shipped callbacks use, and answers `restart: true`. No new config key,
  no new host service, and **no journal write** is involved.

### 1.6 The owned write precedent this line follows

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
0.12.x journal writes reused both patterns: **a store module behind a route**, and
**additive contract fields** where the data already rides an existing read. The
0.12.1 settings patch reuses the **config-write** pattern instead (§1.5): one
composition-injected callback, one whitelisted patch, one `configEditor.edit` —
implemented on `main` as `8be3c6a` with no journal write and no config key.

### 1.7 What this line is not

It is not: a new schema version (v10 stays); a privacy change (capture stays
opt-in, analysis consent stays `none` by default, analysis stays text-only); an
image or attachment surface (D11 not reopened); a category-store write line
(`dayflow_create_category` / `update_category` / `delete_category` stay
bridge-only on this line); a bulk editor, a card-stack or "review.cards" surface,
a resident menu-bar app, an npm publish, or a `dsh dayflow import` CLI. It adds
no new tool, command, skill, or panel entry, and exactly **one** panel view (the
Settings view, §3.3); the two editing tools gain an owned branch and no
parameter changes.

## 2. Iteration rules

1. **One theme per patch.** 0.12.0 is goals, 0.12.1 is settings, 0.12.2 is
   cards, 0.12.3 is storage. A patch that grows a second theme is split, not
   squeezed.
2. **Dual backend or it does not ship.** Every journal entry works on the
   **owned** backend natively (no app, no bridge, no edit switch) and keeps the
   **Dayflow** backend on the shipped bridge (same operations, same edits gate).
   A route or tool that only works on one backend is a bug in the patch. The
   settings patch is backend-neutral: it writes the profile's read switch, never
   a journal backend.
3. **Never write the app's database.** Owned journal writes go to
   `runtime.config.journalPath` inside a `withJournalWrite` transaction; app
   writes go through the bridge and nowhere else. No route opens the Dayflow
   database for writing.
4. **Configuration is written only by the composition.** A panel route may
   *ask* for a config change through a callback the composition injects; only
   that callback calls the host's `configEditor.edit`, and neither the route nor
   the client ever reads or writes the profile file. The settings view is the
   line's one general config write; it adds no key to the config schema.
5. **No schema change.** Every journal write uses the v10 tables the journal
   already has. A patch that needs v11 stops the line and redraws the plan; it
   does not sneak a migration into a 0.12.x cut.
6. **Additive contracts.** New payload fields are additive with documented
   absence semantics (the tree's existing style); no existing field is renamed or
   repurposed. The one semantic extension is `edits_enabled: true` on owned day
   payloads (§3.4), documented in [`PANEL.md`](PANEL.md) in that patch.
7. **The day boundary is 04:00 local, everywhere.** Goal days and card days use
   `dayWindowForKey`/`dayWindowContaining`; a write that names a date validates
   it as a real `YYYY-MM-DD` and resolves the same Dayflow day the reads use.
8. **Destructive acts demand `confirm: true` in the body and an inline
   confirmation in the UI** — no browser dialog, matching the tree's shipped
   review/detach pattern in `src/client/insights.tsx`. Frames deletion and card
   deletion are the two destructive acts on this line; the settings view uses the
   same inline confirmation for its one self-disabling switch (`panel: false`).
9. **Import consistency is part of the patch, not a follow-up.** A native edit
   users make must survive an explicit re-import; a native delete must not be
   resurrected (§3.4).
10. **Tests and docs travel with each patch**, on the existing fake seams — no
    live model, no macOS permission probe needed for these routes. The measured
    ladder is **635 → 657 → 693 → 723 → 757** tests (pre-line, then 0.12.0/
    0.12.1/0.12.2/0.12.3); the cut still re-records its own measured total
    rather than copying a plan estimate.
11. **The route budget is declared per patch and checked at the cut** (§4). A
    patch that needs another route updates this page before it ships. The
    settings patch's one path carries two methods and counts as **two** method
    entries, the way the tree counts 9 `GET` + 13 `POST` = 22.
12. **Release mechanics — once, for the line:** one release commit that bumps
    package version **0.11.2 → 0.12.0**, one annotated tag **`v0.12.0`** (the
    26th), one GitHub Release; no npm publish (registry 404, no login); no
    release-commit hash, tag object, or cut date pre-written in either doc (the
    implementation trees' measured counts are recorded because they were
    measured). The four patches ride that one cut because none of their commits
    bumped the version, so a retro-tag apiece would fail the tag==version gate;
    the fold rationale is in the header and §9.1.
13. **Rollback per patch is a commit revert.** No schema downgrade is involved:
    the owned journals leave rows the shipped read paths already understand
    (goals and goal categories are read by the existing `ownedDayGoalPayload`;
    card edits are in-place row updates; prune only deletes frame files). The
    settings write touches **only existing config keys**, so a reverted build
    reads the resulting profile exactly as before; a restart already applied a
    saved setting, so reverting the code does not revert the value — the user
    changes it back by editing the profile patch, which is the same way the
    reverted build reads it.
14. **Privacy:** the storage surface reports local counts, sizes, times, and the
    local directory path to the local user only; it sends no frame, title, or
    path off the machine, adds no cloud body, and changes no analysis request.
    The settings read/write is local too, exposes no secret (this config has no
    credential field), and never shows the deployment paths. Card edits and goals
    are local journal text. The line adds no telemetry.

## 3. The line at patch level

### 3.1 Summary

| Patch | Entry | Native owned write / surface | Route delta | Panel surface | Schema | Tag |
| --- | --- | --- | --- | --- | --- | --- |
| 0.12.0 | Goal setting *(implemented on `main` `5918df9`, in `v0.12.0`)* | save/replace a day's owned goal + its focus/distraction categories | `POST /api/dayflow/goals` — 21 → **22** method entries (9 `GET` + 13 `POST`) over **22** unique paths | goal card gains an edit form (and an empty-state set-goal action) in the day view | v10 | `v0.12.0` — 26th (the line's one release; carries all four patches) |
| 0.12.1 | Settings view *(implemented on `main` `8be3c6a`, in `v0.12.0`)* | no journal write: the plugin's first **general profile write** — a validated, whitelisted partial patch through the composition-injected `configEditor` | `GET` / `POST /api/dayflow/settings` — 22 → **24** method entries (10 `GET` + 14 `POST`) over **23** unique paths | **new 4th view** in the same panel entry: source, capture, analysis, automation, and the five panel switches; save → restart notice | v10 | rides `v0.12.0` — 26th (not a separate cut) |
| 0.12.2 | Card review/edit *(implemented on `main` `6fde656`, in `v0.12.0`)* | update/delete title and/or category; soft-delete a card with its observations; import-protection markers | `POST /api/dayflow/activities` (body action `update` or `delete`) — 24 → **25** method entries (10 `GET` + 15 `POST`) over **24** unique paths | per-card edit form + inline confirmed delete in the day view; `edits_enabled: true` for owned | v10 | rides `v0.12.0` — 26th (not a separate cut) |
| 0.12.3 | Storage management *(implemented on `main` `2270761`, in `v0.12.0`)* | frames read model + prune (retention window or everything) under the plugin's frames directory | `GET /api/dayflow/storage` + `POST /api/dayflow/storage/prune` — 25 → **27** method entries (11 `GET` + 16 `POST`) over **26** unique paths | storage section in Journal insights (counts, bytes, oldest/newest, path, retention read from Settings, last sweep, prune) | v10 | rides `v0.12.0` — 26th (not a separate cut) |
| (real week) | Real-capture validation | — | — | — | — | activity on `v0.12.0`, not a tag |
| 1.0.0 | Replacement release | — | — | — | — | `v1.0.0` — 27th, after the week's 7 PASS days (28th if a blocking finding forces `v0.12.1`) |

### 3.2 0.12.0 — goal setting entry

**Status.** The 0.12.0 goal entry is **implemented on `main` as `5918df9`**
and **included in `v0.12.0`** (the **26th** tag); the scope below is the
executed record, its acceptance list is met on its tree. Its tree measured
**657/657** tests and **22** routes (**9** `GET` + **13** `POST`).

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
   the line's one cut re-records them. *(Measured on its tree: 657/657.)*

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

**Tag.** Included in `v0.12.0` — the line's **single** release (the **26th**
tag and GitHub Release), which carries all four patches; no npm publish. The
code is on `main` (`5918df9`) and its tree's measured counts are recorded
above; the cut's release commit (`446fcf5`, the 0.11.2 → 0.12.0 bump), tag
object (`e0f09fc`), and cut date (2026-11-30) are recorded in the header.
There is no separate cut for this patch (see the header's fold rationale).

### 3.3 0.12.1 — Settings view (the panel's settings surface)

**Status.** The settings view is **implemented on `main` as `8be3c6a`**
and **included in `v0.12.0`** (the **26th** tag); the scope below is the
executed record, its acceptance list is met on its tree. Its tree measured **693/693** tests and
**24** method entries over **23** unique paths (**10** `GET` + **14** `POST`),
with the panel at four views.

**Goal.** The installed plugin's own configuration becomes editable from the
panel: a **fourth view inside the same panel entry** reads the currently
effective settings and saves a validated, whitelisted **partial patch** through
the composition's `configEditor`, so the user no longer edits the profile patch
for the read backend, capture cadence/retention/pause apps/displays, the
analysis switches and model pair, the automation schedule, or the panel's five
switches. It is **one new view, one path with two methods, one profile write,
and no journal write** — no new config key, no schema change, no new host
service.

**Gap (d), measured (§1.5).** At planning time the panel had three views and
three narrow config writes; every other key was a profile edit plus a restart,
and the shipped panel
had never had a general settings write (the 1.0.x plan's own record states
"still no general settings write" for the 0.11 line,
[`PATCH_PLAN_1.0.md`](PATCH_PLAN_1.0.md) §3). The settings view is the
generalization of the three shipped callbacks: one whitelisted patch, one
`configEditor.edit`, the host's normal Loader reconcile, one restart.

**Read model, validator, and merge (`src/settings.ts`, new).** The module
exports the projection, the whitelist parser, the raw-config merge, the editable
probe, the write, and the failure text:

- `buildPanelSettings(runtime)` projects the **already-resolved**
  `runtime.config` into the wire model's `settings` half: `source`, `capture`,
  `analysis`, `automation`, and `panel`. It never reads the profile file, opens
  no journal, creates no file, and calls no model; it copies the list-valued
  fields, so a caller cannot mutate the runtime through the payload.
- `settings` mirrors the profile's own vocabulary so the form and the profile
  read the same words: `source`; `capture { enabled, intervalSeconds,
  idleSeconds, maxFramesPerDay, keepFramesDays, pauseApps, displays }`;
  `analysis { enabled, consent, provider, model, models, windowMinutes,
  framesPerWindow, maxCallsPerDay, dailyTokenBudget, localProviders }`;
  `automation { enabled, dailyAt, weeklyOn, catchUpOnStart, catchUpDays }`; and
  `panel { panel, edits, skills, icons, memoryContext }` — the five
  **top-level** config keys grouped under one wire key, so a switch is never
  confused with a block. `analysis.provider`/`model` are the **effective**
  resolved pair and `analysis.models` is the normalized named list (empty in
  the legacy pair shape), so the form shows what would actually run. The values
  are resolved values, not raw profile bytes: a key the profile leaves at its
  default shows the default, and a save pins the value it shows.
- `settingsWritable(host)` reports whether a save can land: it needs both the
  host's `configEditor` service and this plugin's loader entry
  (`fiber.entry`). The route exposes it as the response's `editable` flag, so a
  composition that cannot persist configuration renders the view read-only
  instead of offering a Save that would always fail.
- `parsePanelSettingsPatch(body.patch)` validates the `patch` field of the
  request body and throws `DayflowError(..., 'invalid_input')` (the route's
  `failureResponse` maps it to `400`) for a missing/non-object `patch`, an
  unknown top-level or nested key, a wrong type, an out-of-range number, or an
  unknown enum. A valid patch is normalized the way the profile resolver
  normalizes: strings trimmed, string lists cleaned (blanks and repeats
  dropped), model ids unique case-insensitively, blank labels dropped.
  The whitelist and its bounds mirror the config schema exactly:

  | Wire key | Type | Bound / rule |
  | --- | --- | --- |
  | `source` | `'owned' \| 'dayflow'` | written with the `dayflow` alias pair |
  | `capture.enabled` | boolean | — |
  | `capture.intervalSeconds` | integer | 5–600 |
  | `capture.idleSeconds` | integer | 0–3600 |
  | `capture.maxFramesPerDay` | integer | 1–10000 |
  | `capture.keepFramesDays` | integer | 0–30 |
  | `capture.pauseApps` | string[] | trimmed, blanks and repeats dropped |
  | `capture.displays` | `'main' \| 'all'` | — |
  | `analysis.enabled` | boolean | — |
  | `analysis.consent` | `'none' \| 'cloud' \| 'local'` | — |
  | `analysis.provider` | string | trimmed; may be blank |
  | `analysis.model` | string | trimmed; may be blank |
  | `analysis.models` | array of objects | at most 8; each `id` (non-empty, ≤64, unique case-insensitively), `provider` (non-empty), `model` (non-empty), optional `label` (≤80, blank dropped) |
  | `analysis.windowMinutes` | integer | 1–60 |
  | `analysis.framesPerWindow` | integer | 1–5 |
  | `analysis.maxCallsPerDay` | integer | 1–1000 |
  | `analysis.dailyTokenBudget` | integer | 1000–2000000 |
  | `analysis.localProviders` | string[] | trimmed, blanks and repeats dropped |
  | `automation.enabled` | boolean | — |
  | `automation.dailyAt` | string | `/^([01]\d\|2[0-3]):[0-5]\d$/` |
  | `automation.weeklyOn` | string | one of `monday`…`sunday` |
  | `automation.catchUpOnStart` | boolean | — |
  | `automation.catchUpDays` | integer | 1–30 |
  | `panel.panel` / `panel.edits` / `panel.skills` / `panel.icons` / `panel.memoryContext` | boolean | — |

  The three advanced keys the form does not show — `capture.dedupeDistance`,
  `capture.retentionCheckMinutes`, and `analysis.intervalMinutes` — are **not
  patchable** on this patch and stay profile-only; because the merge is
  partial, a save never rewrites them. Two shape rules live in the **client's**
  patch builder rather than in the route: a named-model list owns the
  provider/model pair (the builder clears `provider` and names the active entry
  id in `model`; the pair inputs are disabled with a "derived from the named
  model list" hint), and an unchanged form is skipped before a request is sent
  (`No changes to save.`). A hand-written `POST` that contradicts the list/pair
  rule is not rejected by the route; the profile resolver catches it on the next
  load, which is recorded as a residual risk (§5 R4).
- `mergePanelSettingsPatch(current, patch)` returns the **complete raw config**
  the composition persists: `source` writes the `source` name **and its
  `dayflow` alias together** (`owned` ↔ `false`, `dayflow` ↔ `true`) so the
  resolved config cannot reject the pair; `capture`/`analysis`/`automation` are
  shallow block merges that keep every key not in the patch (including the
  three advanced keys and any future key); the `panel` group writes the five
  top-level booleans. An empty patch returns the current config unchanged (the
  client never sends one). Because the merge is partial and preserves unknown
  keys, a save cannot drop a key the profile already carries.
- `writePanelSettings(host, patch)` performs the one
  `configEditor.edit(entry, (current) => mergePanelSettingsPatch(current,
  patch))`; a host without the editor or the loader entry throws the exported
  `SETTINGS_UNAVAILABLE_TEXT` as `bridge_error`, so the route answers JSON
  instead of pretending the profile changed.
- The validator's bounds are the schema's bounds; the tests feed boundary and
  out-of-range values through the parser and compare the accepted values with
  `resolveConfig`, so a schema change the settings view does not mirror fails a
  settings test rather than producing a profile the loader rejects.

**Routes (`GET` and `POST /api/dayflow/settings` — the 23rd and 24th method
entries).**

- One path constant, `PANEL_SETTINGS_PATH = '/api/dayflow/settings'`, and one
  registration with `methods: ['GET', 'POST']`, branching on `request.method`:
  the **method count** is what the tree's route budget counts, so the set moves
  **22 → 24** method entries (10 `GET` + 14 `POST`) over 22 → 23 unique paths.
- `GET` answers `200 { settings, editable }`, using the injected bridge's
  `read`/`editable` when present and the local projection with
  `editable: false` otherwise. It never writes, never restarts, and creates no
  file.
- `POST` reads `{ patch: … }` from the body, validates it, and awaits the
  bridge's `write`; a request when no bridge was injected answers the
  `SETTINGS_UNAVAILABLE_TEXT` as `500` (`bridge_error`) and writes nothing. On
  success the route answers `{ saved: true, restart: true }` — the config edit
  reconciles through the Loader and restarts the plugin, which is the shipped
  capture-enable contract. An invalid patch is `400` with a readable message
  naming the key and the bound, and the editor is never called.
- Contract additions in `src/panel-contract.ts`: `PANEL_SETTINGS_PATH` and the
  wire types `PanelSettingsSource` / `PanelSettingsDisplays` /
  `PanelSettingsConsent` / `PanelSettingsWeekday`,
  `PanelSettingsModelChoice`, `PanelCaptureSettings`,
  `PanelAnalysisSettings`, `PanelAutomationSettings`, `PanelEntrySettings`,
  `PanelSettingsModel`, the four partial-patch group types,
  `PanelSettingsPatch`, `PanelSettingsResponse`, and
  `PanelSettingsSaveResponse`; the doc comments carry the `400`/`500` behavior
  and the restart meaning. No existing field is renamed or repurposed;
  `PanelCaptureStatus` is unchanged.
- `PanelRouteOptions` gains `settings?: PanelSettingsBridge` (`read`,
  `editable`, `write` — declared in `src/settings.ts` beside the host-side
  module); without it the GET still serves the resolved values read-only and
  the POST answers `bridge_error`.

**Composition write (`src/index.ts`).** The composition injects the settings
bridge next to `enableCapture`/`setupAnalysis`/`migrateToNative`:

- `read: () => buildPanelSettings(runtime)`, `editable: () =>
  settingsWritable(ctx)`, `write: (patch) => writePanelSettings(ctx, patch)` —
  the same narrow structural read of `configEditor`/`fiber.entry` the shipped
  callbacks use;
- `writePanelSettings` makes the one `configEditor.edit` call whose callback
  merges the validated patch into the row's current raw config. Neither the
  route nor the client imports the editor, opens the profile file, or holds the
  config between requests; the plugin's config schema is untouched
  (`src/config.ts` gains no key).

**Panel (`src/client/settings.tsx` new; `src/client/app.tsx`,
`src/client/index.ts`, `src/client/data.ts`, `src/client/locale.ts`,
`src/client/styles.ts`).**

- The panel's `PanelView` union gains `'settings'` and the existing
  `SegmentedControl` row gains a fourth option (`Settings` / `设置`) — **same
  tab, same entry, no header button, no second tab**. A first-run redirect still
  opens Journal insights; without a setup state the default stays month. The
  view is reachable at any width like the other three.
- The view reads the route **when it is first opened** — the component mounts
  only when the fourth segment is selected, so the panel's mount-time read set
  is unchanged (the shipped capture-status probe plus the opening view's data).
  A loading state, a failed read with a **Retry** action (a re-run nonce), and a
  read-only form when `editable: false` follow the shipped patterns; a failed
  read never blocks the other views.
- The form is one page with five sections, each rendering the profile
  vocabulary:
  * **Source** — a select (`Dayflow app` / `Owned journal`) with a one-line
    explanation and the note that switching imports nothing.
  * **Capture** — `enabled` (toggle), `intervalSeconds` / `idleSeconds` /
    `maxFramesPerDay` / `keepFramesDays` (number inputs with the schema's
    min/max), `pauseApps` (comma-separated patterns), `displays` (select:
    `Main only` / `All displays`).
  * **Analysis** — `enabled` (toggle), `consent` (select; the copy states that
    analysis is text-only and what cloud changes), the provider/model pair
    (text inputs) **or** the named model list: rows of `id` / `provider` /
    `model` / optional `label`, **Add model** / **Remove** controls, and — when
    the list is non-empty — the pair inputs disabled with the "derived from the
    named model list" hint (the active entry is the resolved pair; removing it
    falls back to the first entry); `windowMinutes` / `framesPerWindow` /
    `maxCallsPerDay` / `dailyTokenBudget` (number inputs), `localProviders`
    (comma-separated, with the `local`-consent hint).
  * **Automation** — `enabled` (toggle), `dailyAt` (`HH:MM` text input),
    `weeklyOn` (select), `catchUpOnStart` (toggle), `catchUpDays` (number).
  * **Panel** — the five switches `panel` / `edits` / `skills` / `icons` /
    `memoryContext`, each with the config schema's one-line meaning (`edits` is
    the profile switch that registers the editing tools — not the Dayflow app's
    "Allow edits" switch), plus the hint that these take effect after the plugin
    restarts.
- Behaviour: the loaded snapshot is the baseline; the patch carries only the
  changed keys/blocks (the route's partial-patch shape), and the client's
  builder refuses a bad number/time/model row before a request is sent. An
  unchanged form answers `No changes to save.` without a request, so a no-op
  never restarts the plugin. **Save** submits; **Reset** returns the form to the
  loaded snapshot and sends nothing. A successful save shows the success line
  **Saved — the plugin restarts; reload the panel.** and leaves the form as
  saved (the restart has to happen before the new values can be read back; the
  view does not claim they are already active). A route error renders its
  message above the actions and keeps the form editable. No autosave, no
  persistence of an unsaved draft, no `localStorage`/cookie, and leaving the
  view discards an unsaved draft silently (there is no hidden write). The
  `panel: false` switch is the one value that can hide the view after the
  restart: the section copy says the switches apply after a restart and that a
  profile edit is the way back, and this plan records the missing hard guard as
  a residual risk (§5 R4).
- Bilingual copy (`Settings` / `设置`, `Source` / `数据来源`,
  `Capture` / `采集`, `Analysis` / `分析`, `Automation` / `自动化`,
  `Panel` / `面板`, `Save` / `保存`, `Reset` / `重置`,
  `Saved — the plugin restarts; reload the panel.` /
  `设置已保存。插件将重启以应用更改，面板稍后恢复。`,
  `This profile cannot be written from the panel` / `此 profile 无法在面板中写入`,
  `Change the settings in the profile file, then reload the panel.` /
  `请在 profile 文件中修改设置，然后重新加载面板。`,
  `No changes to save.` / `没有需要保存的更改。`, plus the field labels above and
  the route's failure text) and styles in the panel stylesheet.

**Privacy and safety.**

- **No secrets.** This plugin's config block has no credential field (provider
  credentials belong to the host profile's own integration rows, which this
  route neither reads nor shows); `provider`, `model`, entry ids, and
  `localProviders` are plain identifiers. The GET payload carries no token,
  key, or path.
- **Deployment keys stay profile-only.** `databasePath`, `journalPath`,
  `agentSocket`, `searchLimit`, `allowInstall`, and `iconDirectory` are not in
  the payload and cannot be patched from the panel; the form shows no local
  filesystem path.
- **Reads never write.** `GET` changes no file — not the profile, not the
  journal — and only an explicit Save writes. There is no autosave.
- **Only the composition persists.** The route delegates to the injected
  bridge; only `writePanelSettings` calls `configEditor.edit`; the route and
  client never open or write the profile file. The settings view adds no route
  that can read the profile.
- **One write, one restart.** A save is a single profile-row replacement through
  the host's Loader reconcile; a failed edit leaves the profile unchanged and
  the route answers JSON. The success line says the plugin restarts.
- **No telemetry, no new external call.** The view is local; nothing leaves the
  machine, and no frame, title, path, or journal content is sent anywhere by
  this patch.
- **Secret-safe errors.** Validation messages name the key and the bound; they
  never echo a whole object or file content.

**Acceptance (assertion level).**

1. On the 0.12.0 tree (22 routes, three views), `GET /api/dayflow/settings`
   answers the resolved settings — defaults included — with `editable: true`
   when the composition injected the bridge, and the read changes **no** file
   (the profile and journal are byte-identical before/after).
2. `POST { patch: { capture: { intervalSeconds: 30 } } }` calls the fake
   `configEditor.edit` once; the object handed to it keeps every other config
   key and block — including keys absent from the form (`databasePath`,
   `journalPath`, `capture.dedupeDistance`, `analysis.intervalMinutes`,
   `searchLimit`) — and changes only the requested key; the route answers
   `{ saved: true, restart: true }`.
3. Editing `source` writes both aliases consistently (`owned` + `dayflow:
   false`, `dayflow` + `dayflow: true`) so the resolved config still loads.
4. Analysis shapes: a named model list is validated, trimmed, and
   de-duplicated by id; duplicate ids, more than 8 entries, a missing
   id/provider/model, or a blank required value answers `400`; a valid list is
   sent to the editor as sent (the client builder keeps the list/pair shape
   consistent and disables the derived pair).
5. Invalid bodies (missing/non-object `patch`, unknown key, wrong type,
   out-of-range integer, malformed `dailyAt`, unknown `weeklyOn`, unknown
   `consent`/`displays`, a non-string list entry) answer `400` with a readable
   message and call no editor; every boundary value (5/600, 0/3600, 1/10000,
   0/30, 1/60, 1/5, 1/1000, 1000/2000000, 1/30) is accepted.
6. The parser's accepted values are compared against the real resolved
   configuration for the boundary cases, so a changed schema range fails a
   settings test rather than the loader.
7. A composition without `configEditor` or the loader entry answers `GET` with
   `editable: false` and the resolved values, and `POST` with `500` JSON
   (`bridge_error`, the unavailable text) while the profile stays untouched.
8. Client: the Settings view is the **4th** option in the same entry, the panel
   makes no settings read at mount (selecting the view triggers exactly one),
   the form fills from the route, only changed fields enter the patch, Reset and
   leaving send nothing, a bad number/time/model row is refused client-side, an
   unchanged form answers `No changes to save.` with no request, a successful
   save shows the restart line, and a route error renders its message without
   losing the form; `editable: false` renders the read-only hint.
9. Route set measures **24 method entries** (10 `GET` + 14 `POST`) over **23
   unique paths**, schema stays **v10**, the tools/commands/skills stay
   **23 / 5 / 8**, the panel stays **one entry** and goes **three views →
   four**, and suite/typecheck/build/`check:package` are green; the line's one
   cut re-records the counts.

**File-level scope.** `src/settings.ts` (new: projection, whitelist parser,
partial merge, editable probe, write, bridge type, failure text);
`src/panel.ts` (`PANEL_SETTINGS_PATH` registration with `GET` and `POST`, the
`settings` option); `src/index.ts` (composition bridge); `src/panel-contract.ts`
(path, wire types, docs); `src/client/settings.tsx` (new view and its pure patch
builder); `src/client/app.tsx` (fourth view + props); `src/client/index.ts`
(inject `loadSettings` / `saveSettings`); `src/client/data.ts` (two fetchers and
their aliases); `src/client/locale.ts`; `src/client/styles.ts`;
`tests/settings.test.ts` (new); `tests/client-settings.test.ts` (new);
`tests/panel.test.ts`; `tests/panel-insights.test.ts` (route/render
assertions); `tests/plugin.test.ts` (route set); `tests/client-bundle.test.ts`
and `tests/client-format.test.ts` if the bundle/format assertions enumerate the
views or the new copy; plus the patch's docs (`PANEL.md` — the fourth view and
the restart behavior, `CONFIGURATION.md` — the settings view as the alternative
to a profile edit, `README.md`/`README.zh.md`, `CHANGELOG.md`) and this plan's
section marked landed at its tag only after the cut. **No schema, config
default, journal write, tool, command, skill, or entry-point change.**

**Risks and rollback.** R3–R5 of the line are here (§5): a write that produces a
profile the loader rejects (mitigated by the whitelist parser mirroring the
schema's bounds, the partial merge that preserves unknown keys, and the
source-alias rule); the restart interrupting the panel, capture, or analysis
briefly (mitigated by save-on-click, the unchanged-form skip, and the success
line); `panel: false` hiding the very surface that saved it after the restart
(the section copy says a profile edit is the way back; there is no hard
confirmation, recorded as R4's residual), and the analysis list/pair cross-rule
and an empty `{ patch: {} }` relying on the client's builder are recorded there
too; and the deployment keys staying out of the view. The write touches **only
existing config keys**, so the revert path needs **no schema or data
migration**: an old build reads a profile saved by this view exactly as it read
one edited by hand. Rollback: revert the patch commit — the route and the view
disappear; a setting already saved stays in the profile and the old build reads
it (the restart has already applied it, so reverting the code does not revert
the value); no journal bytes changed, and the pair `source`/`dayflow` is left
consistent by the patch.

**Tag.** Included in `v0.12.0` — the line's **single** release (the **26th**
tag and GitHub Release), which carries all four patches; no npm publish. Its
tree's measured test total (**693/693**) and route count (**23** unique paths /
**24** method entries) are recorded above; the cut's release commit
(`446fcf5`), tag object (`e0f09fc`), and cut date (2026-11-30) are recorded in
the header. There is no separate cut for this patch (see the header's fold
rationale).

### 3.4 0.12.2 — card review/edit entry

**Status.** The card review/edit entry is **implemented on `main` as
`6fde656`** and **included in `v0.12.0`** (the **26th** tag); the scope below
is the executed record, its acceptance list is met on its tree. Its tree measures **723/723**
tests and **25** method entries over **24** unique paths (**10** `GET` +
**15** `POST`).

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

**Route (`POST /api/dayflow/activities`, the 25th).**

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
  [`PANEL.md`](PANEL.md) and `src/panel-contract.ts` in this patch. The settings
  view's `edits` switch (0.12.1) is the **profile** switch that registers the
  editing tools — it is not this app switch, and the settings copy says so.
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
8. Route set measures **25** (10 `GET` + 15 `POST`), schema stays **v10**, and
   suite/typecheck/build/`check:package` are green; the line's one cut
   re-records the counts.

**File-level scope.** `src/activities.ts` (new); `src/journal.ts` (importer
skip rule + `upsertActivity` guard); `src/panel.ts` (route,
`panelPreferences` owned `editsEnabled: true`); `src/panel-contract.ts` (path,
types, `edits_enabled` doc); `src/tools/write.ts` (two dual-backend tools);
`src/client/day.tsx`, `src/client/data.ts`, `src/client/locale.ts`,
`src/client/styles.ts`; `tests/activities.test.ts` (new);
`tests/panel.test.ts`; `tests/write-tools.test.ts`; `tests/journal.test.ts`
(import protection, fixture-based); `tests/cutover-rehearsal.test.ts` if the
fixture chain asserts card counts; plus the patch's docs (`PANEL.md`, `TOOLS.md`,
`README.md`, `CHANGELOG.md`). No schema, config, journal-write-pattern, or
other-route change.

**Risks and rollback.** R1 of the line is here: an in-place edit is a write on
imported rows, so the import-protection rule is not optional — without it a
repeat import is data loss. The marker design keeps every other payload key,
so a shipped build reading the journal ignores it (it only sees `payload_json`
as an opaque blob); the importer change is scoped to rows that carry the marker.
Deletes are soft, so rollback is a revert plus (if wanted) a hand reset of
`is_deleted`; no schema downgrade. The `edits_enabled: true` owned semantics is
additive and documented; dayflow profiles are unchanged.

**Tag.** Included in `v0.12.0` — the line's **single** release (the **26th**
tag and GitHub Release), which carries all four patches; no npm publish. Its
tree's measured counts (**723/723** tests, **24** unique paths / **25** method
entries) are recorded above; the cut's release commit (`446fcf5`), tag object
(`e0f09fc`), and cut date (2026-11-30) are recorded in the header. There is no
separate cut for this patch (see the header's fold rationale).

### 3.5 0.12.3 — storage management entry

**Status.** **Implemented on `main` as `2270761`**, **included in
`v0.12.0`** (the **26th** tag); the scope below is the executed record, its
acceptance list is met on its tree. Its tree measures **757/757** tests and
**27** method entries over **26** unique paths (**11** `GET` + **16**
`POST`).

**Goal.** The panel shows what the plugin's own frame storage is using and lets
the user prune it — with an explicit confirmation — natively on the owned
journal, with no app; retention stays the profile's `capture.keepFramesDays`
(now editable through the 0.12.1 Settings view, read-out in this block) and the
app's recordings are never touched.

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

**Routes (the 26th and 27th).**

- `GET /api/dayflow/storage` — the 26th route (the `GET` count moves 10 → 11;
  the `POST` below then makes the set 11 `GET` + 16 `POST`, i.e. 27). Reads
  `readFrameStorage` and answers `{ storage: … }`. It is lazy: the panel calls it only when the storage section
  is opened/refreshed, and it is **not** added to the mount-time capture-status
  probe — a directory walk must not ride the first-run probe, and it is not
  folded into the insights payload either, which stays a journal read (the
  panel's heavy read stays one read).
- `POST /api/dayflow/storage/prune` — the 27th route. Request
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
  (`capture.keepFramesDays` and `capture.retentionCheckMinutes` — both shown as
  read-out), the last sweep time when one has run, and today's native frame
  count (reusing the capture strip's number). A profile with no frames shows a
  quiet empty state rather than zeros pretending to be data; a missing directory
  says so plainly.
- One action: **Clean up frames** with two inline choices —
  **Delete frames older than retention** (the `retention` mode) and
  **Delete all frames** (the `all` mode) — each followed by the inline
  confirmation pattern (no browser dialog):
  **Delete N frames (M MB)? This cannot be undone.** and **Delete** / **Cancel**.
  The copy names what is not deleted (the journal's cards and observations stay,
  the Dayflow app's recordings are not touched), warns that pruning removes
  frames the analysis has not read yet (analysis then skips them), and shows the
  result line after the write (for example `Removed 412 frames (86.1 MB).`).
- Retention **value** is edited in the **Settings view** (0.12.1), which already
  ships `capture.keepFramesDays` and the rest of the capture block: the storage
  block shows the key and its current value and points at **Settings** instead
  of growing a second form or a third route. That keeps this patch a read plus
  one destructive write, and keeps the config write in the one place the line
  established for it.
- Bilingual copy (`Storage` / `存储`, `Frames` / `帧`, `Frames on disk` /
  `磁盘上的帧`, `Retention` / `保留期`, `Last cleanup` / `上次清理`,
  `Clean up frames` / `清理帧`, `Delete frames older than retention` /
  `删除早于保留期的帧`, `Delete all frames` / `删除全部帧`,
  `This cannot be undone.` / `此操作无法撤销。`,
  `Set retention in Settings` / `在设置中修改保留期`) and styles. No new view,
  entry point, or mount-time fetch.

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
   the inline confirmation, the result line, the not-deleted copy, and the
   Settings pointer; the section fetches only when shown, not at mount.
7. Route set measures **27** (11 `GET` + 16 `POST`), schema stays **v10**, and
   suite/typecheck/build/`check:package` are green (the line's gate on the
   tagged tree), and the tagged tree records the counts.

**File-level scope (as implemented).** `src/storage.ts` (new: read model and
prune); `src/paths.ts`
(`defaultFramesDirectory` helper); `src/capture/engine.ts` (uses the helper for
its default frames directory, no behavior change, one test asserting equality);
`src/panel.ts` (two routes); `src/panel-contract.ts` (paths, types);
`src/client/insights.tsx` (storage block), `src/client/format.ts` (the block's
pure size/count/confirmation formatters), `src/client/data.ts`,
`src/client/locale.ts`, `src/client/styles.ts`; `tests/storage.test.ts` (new,
temp directories), `tests/client-storage.test.ts` (new: the formatters and the
two route calls); `tests/panel.test.ts`; `tests/capture-engine.test.ts`;
`tests/client-format.test.ts`; `tests/panel-insights.test.ts` (the route/render
assertions); `tests/plugin.test.ts` (the route set); plus the patch's docs
(`PANEL.md`, `CONFIGURATION.md`, `README.md`, `CHANGELOG.md`) and
`REAL_WEEK.md`'s tree-name/sign-off line (§3.6). No config default, schema, or
other-route change.

**Risks and rollback.** R2 of the line is here: the destructive act is the
line's only irreversible one — frames deleted are gone, and no rollback restores
them — hence the mandatory `confirm: true`, the two-mode choice with the
retention floor, the path containment, the inline confirmation, and the copy
that says it cannot be undone. The read model must keep native-only
(`source_id = 'native'`) numbers or it will report the app's imported screenshot
rows as if they were ours; the journal rows survive a prune so day/month counts
and analysis skip bookkeeping keep working. Rollback: revert the patch (the
routes disappear; deleted frames stay deleted); no schema downgrade.

**Tag.** Included in `v0.12.0` — the line's **single** release (the **26th**
tag and GitHub Release), which carries all four patches; no npm publish. Its
measured counts (**757/757** tests, **26** unique paths / **27** method
entries) are the line's gate and the tagged tree's totals; the cut's release
commit (`446fcf5`), tag object (`e0f09fc`), and cut date (2026-11-30) are
recorded in the header. There is no separate cut for this patch (see the
header's fold rationale).

### 3.6 The real week, on the `v0.12.0` tree (activity on `v0.12.0`, not a tag)

The real-capture validation keeps its shipped manual and sign-off
([`REAL_WEEK.md`](REAL_WEEK.md)): an installed profile with the Dayflow app
migrated (or the fresh-install route with the database absent from that profile's
view), seven consecutive Dayflow days with capture and text-only analysis on
`source: owned`, zero data loss across at least two restarts, the data-integrity
comparison, the rollback drill, and the sign-off. **What moves is the tree it
runs on and the entries it exercises.** The week now runs **after `v0.12.0` is
cut**, on the `v0.12.0` tree — the line's one release, carrying all four
entries — so the validated replacement includes them: the manual's Day 1–7
table gains a check for setting a goal, for editing
and deleting a card, for reading and pruning the storage section, and for
changing a setting in the Settings view and seeing it applied after the restart;
the manual's prerequisite/tree-name text and the sign-off line's
**"REAL_WEEK.md completed on v0.12.0 with 7 PASS days"** are updated in the
release round (docs only, that round's scope — not in this page's two files).
If the owner ever starts the week
on an earlier tree, those days do not count toward the parity claim and the seven
days restart on a tree that carries the entries. **`v1.0.0` is the 27th tag**
after the week's PASS (the 28th if a blocking finding forces `v0.12.1` — the
27th tag — and a re-validated window); `v0.12.0` is cut and **Latest**, so the
week starts on a tagged tree. The
`v0.11.3` line item in §1.0.x of the roadmap is superseded by this ordering —
not by a code change, but because no seven-day window has been spent on
`v0.11.2` yet.

## 4. Route, schema, and count budget

Measured implementation ladder — each row is a git state, not a cut:

| Tree / state | Tests | Unique paths | Methods | `GET` | `POST` | Schema | Tools | Commands | Skills | Views / entries |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| pre-line `main` `2f76fa4` (planning baseline) | 635 | 21 | 21 | 9 | 12 | v10 | 23 | 5 | 8 | 3 / 1 |
| 0.12.0 implemented on `main` `5918df9` | **657** | 22 | 22 | 9 | 13 | v10 | 23 | 5 | 8 | 3 / 1 |
| 0.12.1 implemented on `main` `8be3c6a` | **693** | 23 | **24** | 10 | 14 | v10 | 23 | 5 | 8 | **4 / 1** |
| 0.12.2 implemented on `main` `6fde656`, documented by `e6f83be` | **723** | 24 | **25** | 10 | 15 | v10 | 23 | 5 | 8 | 4 / 1 |
| 0.12.3 implemented on `main` `2270761`, documented by `1b06d8b` | **757** | **26** | **27** | 11 | 16 | v10 | 23 | 5 | 8 | 4 / 1 |
| `v0.12.0` tagged tree `446fcf5` (release commit) | **757** | **26** | **27** | 11 | 16 | v10 | 23 | 5 | 8 | 4 / 1 |

The line has **one** cut (`v0.12.0`, the 26th tag) and it adds no code beyond
the four implementation trees above; it re-measures its own tree at
**757/757** tests and **26** unique paths / **27** method entries, the same
totals as the 0.12.3 tree because the release commit carries only the version
bump. No patch is still ahead: all four are in the tagged tree. The two 0.12.3 routes are
deliberate: a read that walks the frames directory must not ride the
mount-time capture-status probe (fix 2's mount-time read), and a destructive
write must not be a `GET` or a body mode of the storage read. The 0.12.1
settings path is deliberately **one path with two methods**: a settings read and
a settings write are the same resource, and the method count (not the path
count) is what the tree's route budget counts, so 0.12.1 measured **24 method
entries over 23 unique paths** (the plugin test's route-set assertion lists the
23 paths) and the tagged tree measures **27 method entries over 26 unique
paths**. There is no third settings route for retention:
`capture.keepFramesDays` is edited by the same view, so the storage patch stays
a read plus a prune.

## 5. Risks and mitigations, ranked

All four implemented patches carry their listed mitigations on `main` and in
the tagged tree (R1–R13); **R2, R9, and R13 are the storage patch's**,
implemented with `2270761` and covered by the tests recorded in §3.5.

1. **Re-import undoes native card review (R1, 0.12.2).** The importer updates
   existing rows from the app's row. Mitigation: the `_local_edit` /
   `_local_deleted` markers plus the importer skip rule, a fixture test that
   imports twice around an edit/delete, and the same protection in the migration
   card's repeat path. Residual: the protection is keyed on the marker; a hand
   edit that removes the marker gives the import the power to overwrite, which is
   the documented escape hatch.
2. **Irreversible frame deletion (R2, 0.12.3).** Frames are real files. Mitigation:
   mandatory `confirm: true`, an inline confirmation that names the count and
   size, the retention floor of one day for the safe mode, path containment, and
   copy that says the act cannot be undone. Residual: `mode: 'all'` is
   deliberately total; the copy says so.
3. **A saved setting produces a profile the loader rejects (R3, 0.12.1).** A
   config write is the one place a bad value can keep the plugin from mounting.
   Mitigation: the route validates every key against the schema's own bounds, the
   parser's accepted boundary values are compared with the real resolved
   configuration, the merge is partial and preserves unknown keys, and `source`
   is written with its `dayflow` alias together. Residual: the analysis
   list/pair cross-rule and an empty `{ patch: {} }` are guarded by the **client**
   builder, not the route — a hand-written `POST` can still write a shape the
   loader rejects at the next start — and a hand edit of the profile after a save
   can break it exactly as before.
4. **The settings save restarts the plugin (R4, 0.12.1).** A write reconciles
   through the host Loader and restarts the plugin, interrupting capture,
   analysis, and the panel for a moment. Mitigation: save only on the explicit
   Save click, the dirty gate means an unchanged form never calls the route, the
   success line says the plugin restarts, and the same reconcile path already
   ships for the two first-run setup actions. Residual: a restart is a restart;
   the notice says so instead of pretending otherwise, and `panel: false` is
   recoverable only by a profile edit after the restart (the section copy says
   so; no hard confirmation guards it).
5. **The settings view exposes more than it should (R5, 0.12.1).** A settings
   payload is a new read surface. Mitigation: it carries only the plugin's own
   config vocabulary; this config has no credential field; the deployment keys
   (`databasePath`, `journalPath`, `agentSocket`, `searchLimit`, `allowInstall`,
   `iconDirectory`) are neither returned nor patchable; the read never touches
   the profile file; nothing leaves the machine. Residual: `pauseApps` and
   provider/model ids are local text the user wrote, and they are shown back to
   the same local user.
6. **Goal/import disagreement (R6, 0.12.0).** A goal the user set in the panel
   must not be displaced by a later import. Mitigation: manual rows live under
   their own `source_id`, the read prefers manual rows, and a test imports an
   app goal after a manual one.
7. **Dayflow-backend regression (R7, all).** App-backed profiles today edit
   through the bridge and its "Allow edits" switch. Mitigation: the dayflow
   branch keeps the shipped calls and gate; the route's only addition is a JSON
   `{ error }` instead of a generic failure; panel availability follows
   `edits_enabled`; each patch has a dayflow-path test. The settings view is
   backend-neutral and does not change what the bridge does.
8. **Privacy surface creep (R8, all).** No new external call, no image, no
   telemetry; analysis stays text-only. The storage read is local and reports
   sizes/paths to the local panel only; card titles and goals are local journal
   text, already handled by the shipped text-only analysis consent; the settings
   read/write is local and secret-free. Nothing in this line changes the analysis
   request or adds a cloud body.
9. **Destructive actions on the wrong target (R9, 0.12.3).** A prune must only
   ever touch the plugin's frames directory. Mitigation: one shared
   `defaultFramesDirectory` helper, real-path containment checks, no symlink
   following, native-source filtering, and a test that plants a file outside the
   directory (and a symlink) and asserts it survives.
10. **Concurrent writes / journal contention (R10, 0.12.0/0.12.2).** Writes are
    short `withJournalWrite` transactions; reads stay `withJournal`, which leaves
    a stable journal read-only. No route holds a transaction across a filesystem
    walk (the prune deletes files first, then writes rows in one transaction).
    The settings write is a profile write, not a journal write, so it never
    contends with a journal transaction.
11. **Schema drift (R11, all).** No patch needs v11; a patch that would need one
    stops the line. Every journal write targets existing v10 columns, and the
    settings patch adds no config key.
12. **Counts drift (R12, all).** The panel contract is additive; the route budget
    is declared per patch and re-measured at the line's one cut; the cut records
    its own measured test total, never a plan estimate. The view count moves
    once, here, and is declared in §4.
13. **Rollback cannot undo a prune (R13, 0.12.3).** Recorded explicitly: every
    other act on the line is recoverable (goals and edits by revert, deletes by a
    hand reset of `is_deleted`, settings by editing the profile back); deleted
    frame files are not.

## 6. Definition of Done, every patch

A patch is done only when all of these hold on its tree. For this line items
**1–5 apply per patch tree**, and items **6–7 apply once**, to the line's single
release cut (`v0.12.0`):

1. The dual-backend behavior above is implemented and covered: owned native write
   with **no app and no bridge socket**, dayflow bridge with the edits gate. For
   0.12.1 the equivalent is: the settings write is reachable only through the
   composition callback, and a composition without an editor reports
   `editable: false` and refuses the write instead of pretending.
2. The listed acceptance assertions pass, and the suite, `npm run typecheck`,
   `npm run build`, and `npm run check:package` are green.
3. The route/schema/count budget is the one declared in §4 (or this page is
   updated first, and the roadmap with it).
4. No schema version, privacy default, tool/command/skill count, or entry-point
   count moves. The panel view count moves **once on the line**, by the declared
   Settings view in 0.12.1, and is recorded in §4.
5. Docs updated with the patch: `PANEL.md` (the surface and its behavior — for
   0.12.1 the fourth view, the settings form, and the restart notice),
   `TOOLS.md` (the two editing tools' backend rule), `CONFIGURATION.md` where the
   patch reads or writes config (for 0.12.1 the settings view as the alternative
   to a profile edit), `README.md`/`README.zh.md` and `CHANGELOG.md`, this
   plan's section marked **implemented on `main`** while the tree was untagged
   and **included in `v0.12.0`** after the cut, and `ROADMAP.md`'s §0.12.x rows
   updated with the measured counts and the recorded release tag — **the tag
   never pre-written**.
6. The release commit is made (package version 0.11.2 → **0.12.0**), the one
   annotated tag **`v0.12.0`** cut, and the GitHub Release
   published; no npm publish; no secret, frame content, card title, or profile
   path appears in a committed record. For 0.12.1 the same rule applies to the
   saved settings: no credential and no deployment path is ever part of a
   committed record.
7. The rollback path is written in the release note: revert the commit;
   no schema downgrade; call out the one irreversible act of 0.12.3 and, for
   0.12.1, that a saved setting stays in the profile and is changed back by a
   profile edit.

## 7. Tag order, contingencies, and rollback

- **Order:** the line's one cut **`v0.12.0` (26th, carrying all four patches,
  cut 2026-11-30)** → the real week on the `v0.12.0` tree → **`v1.0.0`
  (27th)**. `v0.12.0` is Latest and `v0.11.2` (25th) is the previous tag. A
  blocking finding during the week adds `v0.12.1` (the 27th tag, with `1.0.0`
  then 28th); no other patch is planned on the line.
- **State at this revision:** **all four patches — 0.12.0, 0.12.1, 0.12.2, and
  0.12.3 — are implemented on `main` (`5918df9`, `8be3c6a`, `6fde656`,
  `2270761`) and included in the tagged tree (`446fcf5`).** The line's one cut
  has landed: package **0.12.0**, annotated tag **`v0.12.0`** (tag object
  `e0f09fc`), GitHub Release **Latest**, trail **26 tags / 26 releases**. The
  fold reason (each patch commit still carries package version 0.11.2, so four
  retro tags would fail the tag==version gate) is in the header and §9.1.
- **Why this order:** goals first — it is the smallest native-write patch and it
  proves the owned-write plumbing (store, route, dual backend, inline form) on a
  non-destructive act, and it is already on `main`; settings second — it is the
  one patch with no journal write and no schema surface, it proves the general
  config-write path (validated patch, composition callback, restart notice) and
  the fourth-view framework, and it had to land **before** storage, whose block
  reads `capture.keepFramesDays` and points at the settings view instead of
  growing a form; cards third — it is the entry with the import-consistency rule
  and the first destructive act, and it builds on the goal patch's route and form
  patterns; storage last — it is independent of the other two but needs the same
  route and panel-section pattern, and putting the line's **only irreversible
  act last** means the earlier implementation trees were already validated
  before the panel grew a file deletion button. The week comes after all four
  because validating the
  replacement without them validates a replacement that sends the user to the
  app for three daily acts and to the profile for every setting. **The single
  release does not change the implementation order or this rationale; it changes
  only how many tags carry the line: one.**
- **Rollback ladder:** (a) revert the patch commit — the routes and controls
  disappear and the shipped read paths keep working; (b) for 0.12.1, no config
  rollback is needed beyond reading the profile as it is: the settings write uses
  only existing keys, so the old build reads them exactly as it reads a hand
  edit; a value it wrote stays applied (the restart already reconciled it) and is
  changed back by a profile edit; (c) no schema downgrade (v10 stays); (d) data
  left by a reverted patch is readable by the old build (goals read by
  `ownedDayGoalPayload`, card edits are row updates, prune leaves the rows);
  (e) a prune's deleted files are gone — the release note says so and the UI copy
  says so before the click.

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
- **No advanced-key form and no deployment-key editing.** The settings view
  covers the keys §3.3 lists; `capture.dedupeDistance`,
  `capture.retentionCheckMinutes`, and `analysis.intervalMinutes` stay
  profile-only on this patch, and `databasePath` / `journalPath` / `agentSocket`
  / `searchLimit` / `allowInstall` / `iconDirectory` are neither shown nor
  patchable (deployment/path keys are not a settings surface).
- **No autosave, no settings history, no per-profile switching.** One Save
  writes one partial patch; there is no undo stack, no draft persistence, and no
  multi-profile editor.
- **No bulk edit, no undo stack, no category-wide renames, no card stack
  (`review.cards`)**, no resident menu-bar app, no npm publish, no
  `dsh dayflow import` CLI, and no new tool/command/skill or entry point. The
  line's only new view is the declared Settings view.
- **No change to the Dayflow backend's behavior** beyond the readable JSON
  `{ error }` edits-off answer on the new routes and the settings view's
  backend-neutral read switch.

## 9. Decisions taken by this plan (no owner answer needed)

1. **Four single-theme patches, one release.** Each entry stays its own
   single-theme patch with its own implementation record and commit, so a
   regression in the card editor is still attributable to one patch and its
   acceptance list; but the four cut into **one** release, `v0.12.0` (the 26th
   tag, cut 2026-11-30), because none of the patch commits bumped the package
   version — every one carries **0.11.2**, so a retro tag apiece would fail the
   tag==version gate, and the single release is the honest record (header fold
   rationale).
2. **Owned journal writes are always available; the dayflow backend keeps its
   switch.** The panel's `edits_enabled` becomes backend-true for owned (there is
   no switch), and stays the app's switch for dayflow.
3. **Card deletes are soft in the journal** (`is_deleted = 1`, observations too),
   with an import-protection marker; frames deletes are real files with a
   mandatory confirmation and the retention floor.
4. **Goal writes are manual-source rows** so an import can never overwrite a goal
   set in the panel, and the owned read prefers manual rows.
5. **One settings view, one whitelisted partial patch.** The view is the fourth
   view of the same entry; the write is a partial patch validated against the
   schema's bounds; the settings write is the line's only config write.
6. **Only the composition persists configuration.** The route delegates to an
   injected callback; the panel and the route never touch the profile file, and
   the settings patch adds no config key.
7. **The deployment keys and the three advanced keys stay profile-only**
   (`databasePath`/`journalPath`/`agentSocket`/`searchLimit`/`allowInstall`/
   `iconDirectory`; `capture.dedupeDistance`/`capture.retentionCheckMinutes`/
   `analysis.intervalMinutes`). The form covers the user-facing knobs; a partial
   merge means an unchanged advanced key is never rewritten.
8. **A settings save is a restart and says so.** The save click is the only
   trigger; the dirty gate prevents no-op writes; the restart notice and the
   Reload action are part of the view, not a footnote.
9. **The storage read is lazy and separate** from the mount-time capture status
   and from the insights payload, and clean-up is one `POST` with two explicit
   modes.
10. **The retention value is edited in the Settings view**, so the storage block
    reads it and points at Settings; no third storage route and no second form.
11. **The real week moves to the `v0.12.0` tree** (no week has been spent on
    `v0.11.2`) — the line's one release, carrying all four entries — and 1.0.0
    becomes the 27th tag (28th if a blocking finding during the week forces
    `v0.12.1`, the 27th tag).

## 10. Related records

- [`ROADMAP.md`](ROADMAP.md) §0.12.x — this line's status table and its relation
  to §1.0.x, the real week, and 1.0.0.
- [`ROADMAP.md`](ROADMAP.md) §1.0.x and [`PATCH_PLAN_1.0.md`](PATCH_PLAN_1.0.md)
  — the cutover line this line extends before 1.0.0.
- [`REAL_WEEK.md`](REAL_WEEK.md) — the owner-facing manual and sign-off; its
  tree name and Day 1–7 table are updated in the release round that cuts
  `v0.12.0` (not in this page's two files).
- [`PANEL.md`](PANEL.md) — the panel surface (the Settings view, the storage
  section, the goal and card edits, the owned `edits_enabled` semantics land
  there with each patch).
- [`CONFIGURATION.md`](CONFIGURATION.md) — the keys the settings view edits,
  `capture.keepFramesDays`, `capture.retentionCheckMinutes`, and the journal/
  frames locations the storage read reports.
- [`TOOLS.md`](TOOLS.md) — the two editing tools' dual-backend rule.
- [`OWNER_DECISIONS.md`](OWNER_DECISIONS.md) — D10 answered, D11 open and off
  this line, D2 option A sufficient, D7 answered but unexecuted.
- [`DECISION_BRIEFS.md`](DECISION_BRIEFS.md) §2.6/§5 — the image line's
  placeholder number, not a reservation.
- [`MIGRATION.md`](MIGRATION.md) — the import path whose re-run the 0.12.2
  protection rule makes safe for edited/deleted cards.
