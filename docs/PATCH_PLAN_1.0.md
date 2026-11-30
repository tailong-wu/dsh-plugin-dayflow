# Patch plan: the 1.0.x cutover line

> **Status: 0.11.0 is landed — cut at `v0.11.0` in this release round, the 23rd
> tag and GitHub Release; 0.11.1 and 1.0.0 remain planned.** The line is opened
> by the owner's 2026-11-30 goal, and the tag **folds the 0.10.0 scope into
> 0.11.0** (§7 records the decision): 0.10.0 was never tagged, so cloud
> analysis + multi-model selection + the provider setup ship beside the cutover
> mechanics in this one tag, and the tag order is `v0.11.0` (23rd), `v0.11.1`
> (24th), `v1.0.0` (25th) — there is no `v0.10.0`. **The cut has happened:**
> release commit **`8a45ffa`** (`chore(release): 0.11.0`), annotated tag
> **`v0.11.0`** (tag object `a0b44fb`), GitHub Release **Latest**, package
> version **0.11.0**, cut 2026-11-30 from `main` `5e302b3`.
> On 2026-11-30 the owner set the goal
> **"装上即取代 Dayflow app"** — *installed, it replaces the Dayflow app*. That
> sentence is the **D10 authorisation**: the owner wants a fresh install to read
> and fill the plugin's own journal, with the Dayflow app reduced to an optional
> import source. It opens the **1.0.x cutover line** planned here:
> **0.11.0 — cutover mechanics** (the `source: owned` auto-selection, the panel
> naming the active source, a first-run guide and its two setup actions — the
> 19th and 20th host routes — docs and tests),
> **0.11.1 — real-capture validation** (the owner's real week on the flipped
> default, the first-run walkthrough recorded), and **1.0.0 — the replacement
> release**, cut only after that week passes without data loss. **D10 is answered
> by this goal; D11 stays open and is not on this line:** image admission is an
> enhancement, not a prerequisite for replacing the app's journal, so the line
> ships **text-only** and no attachment peer, `includeImages` key, or
> `privacy_apps` list enters it. **The privacy defaults do not move:** capture
> stays explicit (`capture.enabled` is still `false` by default) and
> `analysis.consent` stays `none`; "installed" does not mean "recording", and the
> first-run guide explains the one-time setup — its two buttons perform only the
> capture switch (`capture.enabled`) and the analysis consent with the host's
> own default model pair, and never the Screen Recording permission or the
> source selection.
>
> **Baseline, measured on `main` `a3d9ce0` (2026-11-30):** the latest tag is
> **`v0.9.2`** (`ccac653`, annotated), **22 tags / 22 GitHub Releases**, schema
> **v10**, **18** panel routes (9 `GET` + 9 `POST`; the mechanics round adds the
> nineteenth and twentieth, §3), **5** slash commands,
> **23** tools, **8** skills, DSH `0.2.2-rc.5` declared and pinned, and **npm
> still answers 404** (never published; this machine is not logged in). The suite
> is **583 test cases**; measured at that commit on 2026-11-30 it is **582 pass /
> 1 fail** — the failing case is a wall-clock date rot in
> `tests/memory-lint-store.test.ts`: the claim it observes on 2026-06-01 has
> crossed the 180-day `MEMORY_LINT_AGE_DAYS` horizon the lint's default clock
> uses (the 2026-05-01 fixture was already past it), so the expected `aged` list
> has one entry more. It is unrelated to this line, but a red suite at a cut
> violates the repo's release rule, so the guard is a pre-cut fix this plan
> assumes and does not own. The exact count is recorded again at each cut.
>
> **The tree being cut (`main` `5e302b3`, 2026-11-30) measures 610/610 tests and
> 20 panel routes** (9 `GET` + 11 `POST`), with typecheck, build, and
> `check:package` green, and the **real-cloud smoke PASS is recorded** (provider
> level; record `/tmp/dayflow-cloud-smoke-2026-11-30.json`, outside the
> repository and not committed: provider `deepseek`, endpoint host
> `api.deepseek.com`, model `deepseek-chat`, 1095 ms, 1 attempt, 720 input / 94
> output tokens, `valid: true`; no key). **After the cut the release trail is 23
> tags / 23 GitHub Releases** (`v0.11.0` Latest; `v0.9.2` was Latest before it),
> up from the 22 / 22 baseline below. The release commit and tag are the lead's
> cut in this round; the exact count and hash are re-measured at the cut.
>
> **Implementation round, 2026-11-30: the 0.11.0 mechanics are in the tree and
> now in the `v0.11.0` release.** The config resolves `source` to `owned` when
> capture is enabled
> and no Dayflow database exists (explicit `source`/`dayflow` still wins); the
> capture-status payload carries the additive `source` /
> `dayflow_database_present` / `first_run` fields; the insights view shows the
> active source, the first-run guide, and **the guide's two setup actions**, one
> per setup act:
>
> - **Start native capture** submits `POST /api/dayflow/capture/enable` (the
>   **19th** host Fetch route). It takes no request body (any body is ignored)
>   and delegates to an `enableCapture` callback the composition injects — the
>   callback edits the current profile patch through the host's `configEditor`
>   and sets `capture.enabled: true` — and answers
>   `{ enabled: true, restart: true }` because the config change restarts the
>   plugin.
> - **Enable cloud analysis** submits `POST /api/dayflow/analysis/setup` (the
>   **20th** host Fetch route). Its body is `{ consent: 'cloud' | 'local' }`
>   (required; a missing or other value is an `invalid_input` that the shipped
>   `failureResponse` answers as `{ error }` JSON with `400`) with optional
>   `provider` / `model` strings (trimmed, non-empty when present). It delegates
>   to a `setupAnalysis` callback the composition injects: when the body omits
>   the pair — or one half of it — the callback reads the host's own current
>   default model selection (`agentDefaultModel.currentSelection()`) and fills
>   every missing value from it. It then edits the current profile patch
>   through the same `configEditor` — the
>   `analysis` block gets `consent`, `provider`, `model`, and an empty
>   `models: []` (clearing the named list so the written legacy pair is the
>   effective one), with every other analysis key and every other config key
>   preserved — and the route answers `{ enabled: true, restart: true }`. A
>   missing editor, entry, or host default selection answers `{ error }` JSON
>   with `500` (`bridge_error`).
>
> Both panel routes never read or write the profile file and open no journal;
> any thrown route failure takes the shipped `{ error }` JSON path instead of
> crashing. The mechanics commit measured **595/595** (up from the
> 583-case/1-failure baseline; the date-rot guard is fixed); the capture setup
> action added its route and client cases (the tree measured **601**), and the
> analysis setup action added its route, composition, and client cases, so the
> tree being cut (`main` `5e302b3`) measures **610** — the exact count is
> re-measured at the cut. Typecheck, build and `check:package` are green. **The
> route set is 20** (9 `GET` + 11 `POST`, asserted as an exact union). **0.11.0
> is cut in this release round as the 23rd tag and carries the folded 0.10.0
> scope**; the real-cloud smoke PASS is recorded (status block above, §7), so the
> cut waits on no other tag.

> **0.10.0 was folded into 0.11.0 — it is never tagged.** Its implementation
> round is complete (`main` `0d8d3c8`: cloud analysis + the named
> `analysis.models` list, option A baseline), 581 cases at that head and 583 with
> the quality-pass additions; typecheck/build/`check:package` green. Its hard
> gate — one recorded provider-level real-cloud smoke PASS — **is met**: the
> 2026-11-30 run from a clean `main` `5e302b3` wrote the record
> `/tmp/dayflow-cloud-smoke-2026-11-30.json` (outside the repository, not
> committed; provider `deepseek`, host `api.deepseek.com`, model
> `deepseek-chat`, 1095 ms, 1 attempt, 720/94 tokens, valid; no key), and that
> record is the shared release gate for the folded scope. The fold is the lead's
> recorded decision (§7): 0.11.0 ships cloud analysis + multi-model + the
> provider setup + the cutover mechanics in one tag, so the tag order is
> `v0.11.0` (23rd), `v0.11.1` (24th), `v1.0.0` (25th); there is no `v0.10.0`.
> The npm publish is still a separate post-tag step waiting on an npm login.
>
> **The planning round was docs only.** It wrote this file and updated
> [`ROADMAP.md`](ROADMAP.md) and [`OWNER_DECISIONS.md`](OWNER_DECISIONS.md); it
> changed no code, test, schema, default, tag, or publish. A parallel
> implementation lane built the 0.11.0 shape in the tree; this file fixes the
> decisions and the acceptance, and the status of each patch is what the ROADMAP
> records at that patch's cut.
>
> **Last revised:** 2026-11-30, first revision: the owner's replacement goal,
> D10 recorded as answered, D11 recorded as open and off the line, the three
> patches and their gates written, the design questions answered with a
> recommendation each, and the route/command/tool/schema budget held flat.
> **Second revision, same round:** the implementation round's record includes
> the first-run guide's capture setup action, which was the line's first route
> addition — **18 → 19 host routes**, one `POST`
> (`/api/dayflow/capture/enable`), composition-injected `configEditor`, no
> general settings write (§3, §4.Q6).
> **Third revision, same round:** the first-run card then gained its **second**
> action — the analysis setup — in the same parallel implementation lane, so the
> line has **two** route additions: **19 → 20 host routes**, one more `POST`
> (`/api/dayflow/analysis/setup`), with the provider/model taken from the host's
> own current default selection when the body omits the pair, the same
> composition-injected `configEditor`, and still no general settings write (§3,
> §4.Q2's revision, §4.Q6); every count in this file is re-measured at the cut.
> **Fourth revision, 2026-11-30 release round:** **0.10.0 is folded into
> 0.11.0** and never tagged (the smoke PASS record is the shared gate), **0.11.0
> is cut at `v0.11.0`** as the **23rd** tag and Release carrying both scopes, the
> counts are re-measured (**610** tests, **20** routes, schema v10), and the tag
> order is rewritten (`v0.11.0` 23rd, `v0.11.1` 24th, `v1.0.0` 25th); the
> release commit is `8a45ffa` on annotated tag `v0.11.0`.
> **Fifth revision, same round, after the tag:** the **post-tag first-run
> visibility fix (fix 1)** is recorded (§0.11.0 post-tag fix 1) — the tagged card
> rendered only on `first_run`, so enabling capture removed the card before its
> analysis action could be pressed; the fix keeps it visible until analysis is
> configured, hides the action already done, and switches to the analysis-only
> title, as a **client-only change on `main`, untagged**, with **616/616** tests
> on the fixed tree and no route/schema/default change. Whether it gets its own
> tag is the lead's call; the record recommends no separate tag and a fold into
> 0.11.1.
> **Sixth revision, same round, after the tag:** the **post-tag first-run
> reachability fix (fix 2)** is recorded (§0.11.0 post-tag fix 2) — the panel
> opens on the **month** calendar, but the first-run card lives only in
> **Journal insights**, so a fresh profile could open the panel and never see its
> setup card without guessing the third view; a mount-time read of the existing
> capture status selects **insights** when it reports `first_run` and the reader
> has not switched views themselves, the reader's own choice is never overridden,
> and a failed probe stays silent — as a **second client-only change on `main`,
> untagged**, one extra read of an existing route but no new route, view, entry,
> copy, or default. **The two fixes land together and fold into 0.11.1** (or into
> 1.0.0 if the fold point moves); neither is tagged separately, and the combined
> tree measures **618/618**.

## 1. Starting point, measured

Everything below was read from the tree at `a3d9ce0`, not assumed.

| Fact | Measured value | Where |
| --- | --- | --- |
| Backend selector | `source` unset resolves to **`dayflow`** (`dayflow: false` is the owned alias); no capture- or file-based rule exists | `src/config.ts:550` |
| Capture default | `capture.enabled: false` | `src/config.ts` (`capture.enabled ?? false`) |
| Analysis default | `analysis.enabled: true`, `analysis.consent: 'none'`, empty provider/model unless configured | `src/config.ts` |
| Automation default | `automation.enabled: true`, but the scheduler mounts only inside the host `llm` block, so a default profile runs nothing | `src/config.ts`, `src/index.ts` |
| First-run surface | **none** — no setup route, no guide, no persisted first-run state | `src/panel.ts`, `src/client/insights.tsx` |
| Panel source | **not exposed** — `PanelCaptureStatus` has seven fields and no source; `PanelConfig` is `{ enabled }` | `src/panel-contract.ts` |
| Tool-side source | `dayflow_status` already reports `source`; `dayflow_install_dayflow` registers only when `allowInstall && dayflow` (default `false`) | `src/tools/read.ts`, `src/tools/setup.ts`, `src/index.ts` |
| Migration today | `journal_import` tool exists (source opened read-only, additive/idempotent); the `dsh dayflow import` CLI does **not** exist (5 commands) | `src/tools/import.ts`, `src/commands.ts` |
| Route budget | 18 paths, asserted as an exact union in `tests/panel.test.ts` | `src/panel-contract.ts`, `tests/panel.test.ts` |
| Rehearsal | fixture chain **20/20 PASS**, recorded 2026-11-27; real-week row empty | [`CUTOVER_REHEARSAL.md`](CUTOVER_REHEARSAL.md) |
| Phase 4 acceptance | fresh profile with Dayflow closed: install → permission → capture → a day in the panel → next morning standup, reflection, review queue with no agent turn | [`NATIVE_PORT.md`](NATIVE_PORT.md) §8 Phase 4 |

**Moved since that baseline (implementation round, 2026-11-30):** the first-run
surface now exists — the source segment, the first-run guide card, and the
guide's two setup actions (`POST /api/dayflow/capture/enable` and
`POST /api/dayflow/analysis/setup`, §3) — and the route budget is **20**
(9 `GET` + 11 `POST`), not 18. The rows above are kept as measured at
`a3d9ce0` so the change is visible against the baseline.

**What D10's answer does and does not change.** It authorises the default flip
and the replacement claim; it does not flip a default by itself (0.11.0 does
that in code), does not waive the real captured week (0.11.1 produces it), and
does not touch the privacy defaults (capture opt-in, consent `none`). D2 stays
partially answered: option **A** (a named model list, one active pair) is
implemented and is enough for the validation week; the **B**/**C** forms
(fallback, custom `baseURL`) remain open and are not 1.0.0 prerequisites. D7 is
answered `yes`; publication is still a separate reviewed step and 1.0.0 can ship
as a tag and GitHub Release without it.

## 2. What "装上即取代 Dayflow app" means operationally

The goal is a product statement, so the line needs a definition it can be
accepted against — one that is honest about the privacy boundary:

1. **Install, then a one-time first run.** The profile is created, the panel
   opens, and the first-run guide lists the four setup acts: grant Screen
   Recording, set `capture.enabled: true`, choose `analysis.consent` and the
   provider/model pair, and understand that with no Dayflow database the active
   source becomes the plugin's own journal. **The panel can perform two of
   them.** The card's **Start native capture** button writes
   `capture.enabled: true` into the current profile patch through the host's
   `configEditor` (injected by the composition; the panel never edits the
   profile file); its **Enable cloud analysis** button writes
   `analysis.consent: cloud` plus a provider/model pair — the host's own current
   default model selection when the request names none (or only one half) —
   with an empty `models: []`, again through the composition's `configEditor`.
   Each write restarts the plugin, and the card says to reload. The Screen
   Recording permission stays a macOS act, and a `local` consent, a specific
   provider/model pair, or a named `analysis.models` entry stay profile edits
   ([CONFIGURATION.md](CONFIGURATION.md), [PROVIDERS.md](PROVIDERS.md)); the
   first-run state is derived, never persisted, and "installed" does not mean
   "recording" — or "analysed" — before those clicks or edits.
2. **The journal is the plugin's own.** With no Dayflow database present, a
   capture-enabled profile resolves `source: owned` automatically; the plugin
   records, analyses (text-only), and reads its own journal. The Dayflow app is
   not needed to install, to record, or to read.
3. **Dayflow becomes one import source.** An existing Dayflow profile is never
   silently converted: while the app's database exists, the source stays
   `dayflow` (no regression). Migration is explicit — `journal_import` today, the
   `dsh dayflow import` CLI on a later line — plus `source: owned` (or
   `dayflow: false`) when the user chooses to move.
4. **The limits are stated, not hidden.** The replacement is text-only while
   D11 is open; it runs inside the DSH host (so capture stops when the host
   stops, unlike a resident menu-bar app); and it does not rebuild Dayflow's
   product beyond the journal (no card-stack review by default per 3.5, no voice
   planning, no native SwiftUI app). 1.0.0's release copy says exactly this.

## 3. The line at patch level

One theme per patch (the repo's iteration rule), decision-free except where the
owner has now answered. **0.11.0 is landed — cut at `v0.11.0` in this release
round as the 23rd tag, carrying the folded 0.10.0 scope; 0.11.1 and 1.0.0 are
still planned.** The release commit is `8a45ffa`, annotated tag `v0.11.0`,
GitHub Release Latest, package version 0.11.0; the 0.11.0 mechanics — the
first-run setup actions included — are in that tag, cut from `main` `5e302b3`.

| Patch | Theme | Roadmap item | Status |
| --- | --- | --- | --- |
| 0.11.0 | **Cutover mechanics**: the `source: owned` auto-selection rule, the panel naming the active source, the first-run guide **and its two setup actions** (`POST /api/dayflow/capture/enable`, the 19th route, and `POST /api/dayflow/analysis/setup`, the 20th), the docs/tests for the rule, and the route budget moved **18 → 20**; the tag also carries the **folded 0.10.0 scope** (cloud analysis + the named `analysis.models` list + provider setup) | Native port Phase 4 (mechanics) + the folded analysis line | **landed — cut at `v0.11.0` in this release round (23rd tag and Release).** 610 tests / 20 routes / schema v10; the recorded provider-level real-cloud smoke PASS meets the release gate; no npm publish. The 0.10.0 fold is recorded in §7. **Two post-tag client-only first-run fixes sit on `main`, untagged** (no route/schema/default change; the tagged tree keeps both bugs — §0.11.0 post-tag fixes 1–2): fix 1 keeps the card after its own capture action, and fix 2 opens the panel on **insights** instead of **month** while the capture status reports `first_run`, so the card is on screen on a first run |
| 0.11.1 | **Real-capture validation**: the owner's real week on the flipped default (throwaway profile, Dayflow database absent), the first-run walkthrough recorded, the week's record in the rehearsal doc, any blocking fixes | Native port Phase 4 (acceptance) / 1.0.0 prerequisite | **planned** — next after the 0.11.0 cut; would be the 24th tag |
| 1.0.0 | **Replacement release**: the first release whose fresh-install story is "the plugin owns the journal"; version bump, honest release copy, tag and GitHub Release; npm publication only if separately confirmed | The owner's 2026-11-30 goal | **planned** — cut only after 0.11.1's week PASS; would be the 25th tag |

### 0.11.0 — cutover mechanics

**One theme:** a fresh capture-enabled profile with no Dayflow database reads
the plugin's own journal, and the panel says which journal it is reading and
what is still missing — and can make two of the setup decisions (the capture
switch, and the analysis consent with the host's own current default model)
without asking the user to edit the profile by hand.

**The source rule (exact).** Evaluation order, once per plugin start, in config
resolution:

1. An explicitly written `source: owned` / `source: dayflow` wins; a
   contradictory `dayflow:` alias still fails with the shipped error.
2. `dayflow: false` means `owned` (the shipped compatibility alias).
3. Otherwise, **`capture.enabled === true` and the configured Dayflow database
   file does not exist → `owned`**.
4. Otherwise → `dayflow` (the historical default, including every profile that
   does not capture, and every profile whose database is present).

The rule is documented as a decision table in [`CONFIGURATION.md`](CONFIGURATION.md)
and tested as a table. It is a **read-backend choice, not a data migration**: no
row moves, no schema changes, and the Dayflow database is only ever stat'ed,
never opened by the rule.

**Panel surface — additive fields, two new routes.** The existing
`GET /api/dayflow/capture/status` payload gains three fields:

- `source: 'dayflow' | 'owned'` — the resolved backend;
- `dayflow_database_present: boolean` — a read-only existence check, never an
  open;
- `first_run: boolean` — `!capture.enabled && !dayflow_database_present &&
  !owned_journal_present`, i.e. "nothing has started on this Mac yet".

The panel's existing capture line names the source, and while `first_run` is
true one guide card under it lists the setup steps and links the README /
CONFIGURATION / PROVIDERS docs. **The guide carries two controls, one per setup
act, and they are the line's whole route addition:**

- `POST /api/dayflow/capture/enable` — the **19th** host Fetch route. Takes no
  request body (any body is ignored). The route delegates to an
  `enableCapture` callback the composition injects; the callback edits the
  current profile patch through the host's `configEditor` — `capture.enabled:
  true` and no other key — so the panel route itself never reads or writes the
  profile file and opens no journal. Success answers
  `{ enabled: true, restart: true }`: the config change restarts the plugin, and
  the card's copy says so and asks the user to reload the panel.
- `POST /api/dayflow/analysis/setup` — the **20th** host Fetch route. The body
  is `{ consent: 'cloud' | 'local' }`, required; a missing or unknown value is
  an `invalid_input` that `failureResponse` answers as `{ error }` JSON with
  `400`. `provider` and `model` are optional strings, trimmed and non-empty when
  present. The route delegates to a `setupAnalysis` callback the composition
  injects. When the body omits the pair — or one half of it — the callback reads
  the host's own current default model selection —
  `agentDefaultModel.currentSelection()`, the model DSH itself is configured to
  use — and fills the missing value(s) from it; the plugin names no vendor and
  holds no credential. The callback edits the current profile patch through the
  same `configEditor`: the
  `analysis` block gets `consent`, `provider`, `model`, and an empty
  `models: []` (so the written legacy pair is the effective one instead of a
  named-list entry), with every other analysis key and every other config key
  preserved. Success answers `{ enabled: true, restart: true }`: the config
  change restarts the plugin and the card asks for a reload. The route creates
  no journal, calls no model, and never reads or writes the profile file.
- **Failure is JSON, not a crash.** A body the route rejects answers the
  shipped `{ error }` JSON with `400` (`invalid_input`); a profile that cannot
  save configuration (no `configEditor` or no current plugin entry) and a host
  with no default model selection make the callback throw
  `DayflowError(..., 'bridge_error')`; the shipped `failureResponse` answers
  `{ error: "..." }` with `500`, the same path every other thrown route failure
  takes. The client shows that message in the card, truncated, with the button
  usable again.
- **The card appears only on a first run** — `first_run` true, i.e. capture off,
  no Dayflow database, no owned journal — so a default profile, an existing
  Dayflow user, and a profile that already recorded never see it. It is the
  same **Journal insights** view: no new tab, header button, settings page, or
  second entry point, and the panel's one entry / three views are unchanged.
  **This is the tagged condition; post-tag fix 1 below supersedes it on
  `main`** (the card also shows while a begun setup still owes its analysis
  step, and fix 2 opens the panel on the card's view on a first run).
- **The writes are two single-purpose edits.** The capture button writes only
  `capture.enabled`; the analysis button writes only `consent`, the
  provider/model pair, and `models: []` inside the `analysis` block. Neither
  sets the Screen Recording permission, `capture.pauseApps`, `databasePath`, or
  the `source` selector, and neither edits the journal; those stay profile
  edits. This is why the line can add routes at all (§4.Q6) and why `first_run`
  is still derived rather than persisted (§4.Q7). The route set moves **18 → 20**
  (9 `GET` + 11 `POST`), and the exact-union test in `tests/panel.test.ts` moves
  with it in this patch.

**Deliverables (file level).**

- `src/config.ts` — the resolution rule, documented in the type comment and the
  `Config` schema description; the rule in one place — ideally a pure helper over
  the three inputs — plus one existence check, so the table is testable without
  spawning a host.
- `src/panel-contract.ts` — the three additive `PanelCaptureStatus` fields, the
  `PANEL_CAPTURE_ENABLE_PATH` and `PANEL_ANALYSIS_SETUP_PATH` route constants,
  and the request/answer types for both setup actions.
- `src/panel.ts` — fill the fields in `buildCaptureStatus` (read-only checks
  only) and register the two `POST` routes, each calling its injected callback
  and answering through the shipped `failureResponse`; the analysis route
  validates the `consent` body before delegating, and neither route opens the
  journal.
- `src/index.ts` — inject `enableCapture` and `setupAnalysis` at
  `registerPanelRoutes`: take `configEditor` from the context, edit the current
  entry's config patch to `capture.enabled: true` (spread the existing `capture`
  block so a profile's other capture keys survive) for the first, and for the
  second read the host's current default model selection
  (`agentDefaultModel.currentSelection()`) when the body names no pair, then
  write the `analysis` block's `consent` / `provider` / `model` / `models: []`
  with the other analysis keys spread in; throw the `bridge_error`
  `DayflowError` when there is no editor, no entry, or no default selection.
- `src/client/data.ts` — the `enableNativeCapture()` and `setupAnalysis()` POST
  helpers.
- `src/client/insights.tsx`, `locale.ts`, `styles.ts` — the source segment in
  the capture line and the first-run guide card **with both setup buttons**
  (pending, success, and inline-error copy each; EN/ZH keys in both
  dictionaries); no new tab, view, or entry, and the analysis button sends the
  `cloud` consent only (a `local` consent, a specific pair, or a named
  `analysis.models` entry stay profile edits).
- `tests/config.test.ts` — the rule table (including the no-capture and
  database-present rows and the existing error cases, unchanged).
- `tests/panel.test.ts` — payload cases for the three fields, the `first_run`
  matrix, "a status read on a fresh profile creates no file", the capture
  route's success case (a fake callback is called once, the answer is
  `{ enabled: true, restart: true }`, no file is created), its error cases
  (callback throws → `{ error }` JSON with `500`; no callback → the same JSON
  failure, not a crash), the analysis route's success case (the body reaches the
  callback, the answer is `{ enabled: true, restart: true }`), its validation
  case (missing or unknown `consent` → `{ error }` JSON with `400`), its failure
  cases (callback throws → `{ error }` with `500`; no callback → the same JSON
  failure, not a crash), and the route union **20** (9 `GET` + 11 `POST`).
- `tests/plugin.test.ts` — the composition's `setupAnalysis` write against a
  fake host context: `configEditor.edit` is called with the `consent` from the
  body plus the provider/model from `agentDefaultModel.currentSelection()` when
  the body omits the pair or one half of it (and the body's own values when it
  supplies them), the written `analysis` block carries `consent` / `provider` /
  `model` / `models: []` with the other analysis keys preserved, and a context
  without the editor or without the selection throws `bridge_error`.
- `tests/client-format.test.ts` / the client bundle test — locale parity for the
  new copy and the guide's presence only when `first_run` is true, both buttons
  included. (As tagged: post-tag fix 1 below adds the second visibility state
  and its client cases, and fix 2 adds the opening-view rule and its cases.)
- Docs that travel with the tag (R6): README + README.zh (the replacement
  scope, "native vs imported", the source rule and the first-run actions),
  [`CONFIGURATION.md`](CONFIGURATION.md) (the decision table),
  [`ARCHITECTURE.md`](ARCHITECTURE.md) (where the existence check lives and why
  the config writes are composition-injected), [`PANEL.md`](PANEL.md) (the route
  list and both setup actions), [`NATIVE_PORT.md`](NATIVE_PORT.md) Phase 4
  status, [`RUNBOOK.md`](RUNBOOK.md) (first run and the Dayflow→owned
  conversion), CHANGELOG, [`ROADMAP.md`](ROADMAP.md) §1.0.x, and this file.

**Acceptance (assertions, not intentions).**

- [ ] Rule table green: explicit selectors win; `dayflow: false` → owned; unset
      + capture on + database absent → owned; unset + capture on + database
      present → dayflow; unset + capture off (database absent or present) →
      dayflow; contradictory selectors and the same-file guard still throw the
      shipped errors.
- [ ] On a fresh profile with `capture.enabled: true` and a Dayflow database
      path that does not exist, a read tool answers from the owned journal
      (empty answers, not `database_error`) and the panel reports
      `source: owned`, `dayflow_database_present: false`.
- [ ] An existing Dayflow profile (database present) changes **nothing** in
      payloads, source, or defaults, with capture off or on.
- [ ] The capture-status route gains the three fields additively; the route
      union moves **18 → 20** (9 `GET` + 11 `POST`), and a status read creates
      no file.
- [ ] The capture setup route is the 19th route only: the injected
      `enableCapture` writes `capture.enabled: true` through `configEditor` and
      answers `{ enabled: true, restart: true }`; without the callback (or
      without an editor/entry) it answers `{ error }` JSON with `500` and does
      not crash; the panel route never reads or writes the profile file, and the
      call creates no journal.
- [ ] The analysis setup route is the 20th route only: the body is a required
      `consent` (`cloud` or `local`; a missing or unknown value answers
      `{ error }` JSON with `400`), optional `provider`/`model` reach the
      injected `setupAnalysis` (and a body pair wins), an omitted pair (or one
      half of it) makes the callback fill the missing value(s) from the host's
      `agentDefaultModel.currentSelection()` selection, the written `analysis`
      block is `consent` + `provider` + `model` + `models: []` with the other
      analysis keys preserved, the answer is `{ enabled: true, restart: true }`,
      a thrown or missing callback (or a host with no default selection) answers
      `{ error }` JSON with `500`, the route creates no journal and calls no
      model, and the panel route never reads or writes the profile file.
- [ ] The first-run card renders only while `first_run` (as tagged; post-tag fix
      1 below adds the analysis-only state on `main`, and fix 2 makes the card's
      view the panel's opening view on a first run); both dictionaries carry
      every key; its **two setup buttons** are the only new controls (each
      disabled while pending, success copy naming the restart and reload, inline
      error on failure) and no new tab, header entry, view, or settings page
      appears; the panel keeps its single entry point.
- [ ] No schema change (**v10**), no command/tool/skill change (**5/23/8**), no
      new dependency or host peer, no route beyond the two `POST`s (**18 → 20**),
      and no change to the capture/analysis defaults (`capture.enabled: false`,
      `analysis.consent: 'none'`); the buttons set only `capture.enabled` and
      the analysis block's `consent`/pair/`models`, and the patch itself calls
      no model.
- [x] Suite green (**595** at the mechanics commit, none reduced; the capture
      setup action took it to **601**, and the analysis setup action added its
      route, composition, and client cases, so **610** — the exact count
      is measured at the cut), `npm run typecheck`, `npm run build`, and
      `npm run check:package` green.
- [ ] `package.json` **0.11.0**, annotated tag `v0.11.0` and a GitHub Release
      from the CHANGELOG section, carrying the folded 0.10.0 scope (there is no
      0.10.0 tag); no npm publish. Cut by the lead in this release round; the
      recorded real-cloud smoke PASS meets the shared gate.

### 0.11.0 post-tag fix 1 — the first-run card survives its own first action (on `main`, no tag)

**One theme:** the two-step first-run setup stays reachable from the panel, so a
fresh profile can be walked from "nothing yet" to "capture and analysis
configured" without a hand-edit of the profile.

**The defect, in the tagged tree.** The card rendered on
`capture-status.first_run === true` alone. `first_run` is the safe-cutover signal
— capture off, no Dayflow database, no owned journal — so pressing **Start native
capture** writes `capture.enabled: true`, the plugin restarts, and the reloaded
panel derives `first_run: false`. The card disappeared with **Enable cloud
analysis** still unclicked, and on exactly the profile it exists for (a fresh
profile with no Dayflow database) the second act could only be reached by
hand-editing `analysis.consent` — the profile edit the card was added to avoid. No
host surface was wrong: both routes, the payload, and both writes behaved as
recorded; the client's visibility condition was.

**The fix (client only).** A pure predicate in a new `src/client/setup.ts` —
`needsAnalysisSetup(capture, analysis)`:

- `setupStarted = capture.enabled === true || capture.first_run === true`;
- `analysisMissing = analysis.consent === 'none' || analysis.model === undefined`,
  read from the **analysis status route** — not the capture payload's
  `analysis_consent` / `analysis_enabled`, and not `analysis.enabled`;
- the card renders while `first_run === true || needsAnalysisSetup(...)`, once
  both status reads have answered. The second term is what survives the restart;
  the net effect is `first_run || (capture.enabled && analysis still missing)`.

Inside the card:

- **Start native capture** is rendered only while `capture.enabled` is false, so
  the second state never offers the write that is already done.
- **Enable cloud analysis** is rendered only while analysis is unconfigured; it is
  the second state's only action.
- The title and body switch when `capture.enabled` is true: the full first-run
  copy (**Set up native capture** / **设置原生采集**) on a true first run, and
  **Finish enabling analysis** / **完成分析启用** — *"Native capture is on. The
  button below turns analysis on; the remaining settings stay manual:"* — once
  capture is already on. The four setup steps, the docs links, and the footnote
  stay in both states; only the actions and the analysis note for steps already
  done are dropped.
- A profile that is not on its first run and has capture deliberately off keeps
  the card hidden, so disabling capture does not resurrect the prompt; the card
  closes only when `first_run` is false **and** analysis has both a consent and a
  model.
- One known edge is recorded rather than hidden: a failed analysis-status read
  falls back to the unconfigured shape, so the second-state card can appear as a
  prompt even when analysis is actually configured; the action is harmless and a
  read-success flag is a possible later guard.

**No host surface moves.** No route (still **20**: 9 `GET` + 11 `POST`), no
capture-status field (the panel contract is untouched), no schema change
(**v10**), no configuration default (`capture.enabled: false`,
`analysis.consent: 'none'`), no new dependency, and both setup writes and their
failure paths are unchanged. Only `src/client/` (the helper, the view, and the two
locale keys) and the client tests change. The fixed tree measures **616/616**
(610 + the 5 predicate cases and the locale case), and `npm run typecheck`,
`npm run build`, and `npm run check:package` are green.

**Tag disposition — no new tag; the lead decides if that changes.** This is a
**bugfix commit after `v0.11.0`, on `main`, untagged**. `package.json` stays
**0.11.0**, `v0.11.0` stays the Latest tag and GitHub Release, and the **tagged
tree keeps the bug** — the mismatch is recorded here rather than hidden.
**Recommendation: no separate tag** — land the fix before 0.11.1's real week and
fold it into **0.11.1**, because the week records the first-run walkthrough and
that walkthrough should be the fixed two-step one; a real week validated on a
walkthrough that dead-ends after step one would test the wrong tree. If the lead
prefers a hotfix on the 0.11.0 line, that tag becomes the **24th** and shifts
`v0.11.1` → 25th and `v1.0.0` → 26th; §7's tag order and the ROADMAP's tag counts
would move with it. Until the lead decides, no tag is created and no version
moves.

**Acceptance (assertions, not intentions).**

- [ ] On a true first run both actions render; the card does not depend on
      `analysis.enabled` or the capture payload's `analysis_consent`.
- [ ] After the capture action and the reload, with `analysis.consent: 'none'`
      (or a consent without a model), the card still renders — the capture
      action is gone and **Enable cloud analysis** is the one action, under the
      **Finish enabling analysis** title/body.
- [ ] With capture on and analysis configured (a consent plus a model summary)
      the card does not render; a profile with capture off that is not a first
      run does not render it either.
- [ ] No route addition (**20**), no payload/schema/default change; the route
      union assertion and the schema version are unchanged.
- [ ] Suite green (**616/616**), with `npm run typecheck`, `npm run build`, and
      `npm run check:package` green.
- [ ] Not tagged: `package.json` **0.11.0**, `v0.11.0` still the Latest tag and
      Release, and the fix recorded as on `main`, untagged, in
      [`ROADMAP.md`](ROADMAP.md) §1.0.x and [`PANEL.md`](PANEL.md)
      §First-run setup.

### 0.11.0 post-tag fix 2 — the first-run card is reachable when the panel opens (on `main`, no tag)

**One theme:** a fresh profile meets the setup card on the panel's first screen,
without having to know that the card lives in a third view.

**The defect, after fix 1.** The panel opens on **Month** — the calendar is the
default view (`useState('month')`), and a fresh profile has no recorded days to
fill it. The first-run card is part of **Journal insights**, the month/week
switch's third view, so the tagged tree and fix 1's fixed tree both put the card
one view switch away from the opening screen. A user who installs on a clean
profile sees an empty month and no setup guidance, and nothing on that screen
says a setup card exists elsewhere; the card's state was correct and its
visibility rule was correct, but the reader had no reason to switch to a view
named "insights" to look for setup. Fix 1 answers "does the card stay after its
first action"; fix 2 answers the separate question "does the user ever see it".

**The fix (client only).** The initial view stays **month**; the panel body gains
one mount-time probe and one in-memory rule:

- a pure predicate, `shouldOpenSetup(capture)` in `src/client/setup.ts`, answers
  `capture.first_run === true` — the host's existing signal for "capture off, no
  Dayflow database, no owned journal" — and answers false when the field is
  absent, so a host that predates the additive 0.11.0 status keeps the calendar
  default;
- the panel body receives the capture status through a new injected
  `loadCaptureStatus` reader; `src/client/index.ts` registers it over the
  existing `GET /api/dayflow/capture/status` route and hands the body
  `answer.capture` (the insights view keeps its own read for the capture line, so
  this is one extra read of an existing route, not a new route);
- the probe runs once at mount in an effect, never blocks the first paint, is
  aborted on unmount, and when it answers `first_run` true while the reader has
  not switched views themselves it selects **insights** — the card's view;
- the reader's own switch (to **Month**, **Week**, or **Journal insights**) sets
  an in-memory "a view was picked" flag, so a probe that answers afterwards does
  not override the choice; once the probe has settled it never runs again for
  that mount;
- a profile that is not on a first run keeps the month calendar it always had,
  and once `first_run` goes false (capture enabled, restart) the panel opens on
  month again — no view preference is persisted;
- a failed, thrown, or rejected probe is silent: the panel stays on month, no
  error line is raised for the switch, and no retry loop is added; the reload the
  capture flow already asks for re-runs the probe.

**What it does not touch.** No route (still **20**: 9 `GET` + 11 `POST`), no
capture-status field (the panel contract is untouched), no schema change
(**v10**), no configuration default (`capture.enabled: false`,
`analysis.consent: 'none'`), no new dependency, no new tab, header control,
settings surface, entry point, or copy, and no persisted view preference. The
panel does make **one additional read** of the existing
`GET /api/dayflow/capture/status` at mount — one request, not a route. Only
`src/client/` (the view, the helper, and the reader injection) and the client
tests change. Fix 1's card, actions, and writes keep their recorded behaviour;
the two fixes compose: fix 2 brings the reader to the card's view, fix 1 keeps
the card reachable there until the setup is finished.

**Tag disposition — same as fix 1; the lead decides.** A second **bugfix commit
after `v0.11.0`, on `main`, untagged**. `package.json` stays **0.11.0**,
`v0.11.0` stays the Latest tag and GitHub Release, and the **tagged tree keeps
the bug** — recorded here rather than hidden. **Recommendation: no separate
tag** — the two fixes land together before 0.11.1's real week and are folded into
**0.11.1**, because the first-run walkthrough that week records must be the fixed
one: on the tagged tree it opens on a month view with no setup card and, once the
card is found, dead-ends after the capture step. A hotfix on the 0.11.0 line
would still become the **24th** tag and shift `v0.11.1` → 25th and `v1.0.0` →
26th; §7's tag order and the ROADMAP's tag counts would move with it. Until the
lead decides, no tag is created and no version moves.

**Acceptance (assertions, not intentions).**

- [ ] Opening the panel on a profile whose capture status reports
      `first_run: true` moves the opening view to **Journal insights** once the
      mount-time read answers, without a click, and the first-run card is on
      screen.
- [ ] A profile that is not on a first run opens on **Month**, and no automatic
      view change happens; a host whose status predates the additive `first_run`
      field also keeps month.
- [ ] A view chosen by hand before the probe answers wins — the probe does not
      override it — and after the probe has settled no later read moves the
      reader; the chosen view stands for the rest of the panel session.
- [ ] A failed or thrown capture-status probe leaves the view on month, shows no
      error from the rule, and adds no retry loop; unmount aborts it.
- [ ] The default view is still `month`, no view preference is persisted, and no
      route/payload/schema/default change is made (**20** routes, schema **v10**,
      `capture.enabled: false`, `analysis.consent: 'none'`); the only added traffic
      is one mount-time read of the existing capture-status route.
- [ ] Suite green (**618/618** on the two-fix tree: fix 1's 616 plus the two
      `shouldOpenSetup` cases and the bundle test's injected-reader assertions),
      with `npm run typecheck`, `npm run build`, and `npm run check:package`
      green.
- [ ] Not tagged: `package.json` **0.11.0**, `v0.11.0` still the Latest tag and
      Release, and both fixes recorded as on `main`, untagged, in
      [`ROADMAP.md`](ROADMAP.md) §1.0.x and [`PANEL.md`](PANEL.md)
      §First-run setup.

### 0.11.1 — real-capture validation and close-out

**One theme:** the owner's real week proves the flipped default records and
reads without the app and without losing a row.

**Week setup (recorded before it starts).** A throwaway profile — never the
daily one — with the **Dayflow database absent from that profile's point of
view**: either `databasePath` pointed at a path that does not exist (the
non-destructive way to say "no Dayflow database" on a machine that has one) or
the app's support directory moved aside with a backup; never deleted. Then
`capture.enabled: true`, Screen Recording granted, `analysis.consent` and an
explicit provider/model pair (the folded 0.10.0 named list is enough; D2 option
A),
`automation.enabled: true`, and the Dayflow app not running. The source is left
unwritten so the new rule selects `owned` — that selection is the thing being
validated.

**The week.** Seven consecutive Dayflow days (04:00–04:00). Record the
per-day counts and **at least two host restarts** (including one across a
display sleep/lock and one mid-day), then compare every count before and after.
Record the first-run walkthrough step by step — install, permission, guide,
switches, the moment the panel says `source: owned` — and the negative checks: a
default profile still records nothing, and an existing Dayflow profile is still
not converted.

**Acceptance.**

- [ ] [`NATIVE_PORT.md`](NATIVE_PORT.md) §8 Phase 4: a fresh profile with the
      database absent and Dayflow closed goes install → permission → capture →
      a day in the panel → next morning the standup, reflection, and review
      queue are populated with no agent turn; the first weekly close lands when
      the window crosses a Monday 04:00.
- [ ] **Zero data loss**: every recorded count identical across each restart,
      no duplicated rows, no fabricated rows, and the restart delta in
      [`CUTOVER_REHEARSAL.md`](CUTOVER_REHEARSAL.md)'s own terms is zero. Any
      loss is a **blocking finding**, not a note, and 1.0.0 is not cut.
- [ ] Frame retention behaves as configured (`keepFramesDays: 0` releases frames
      after analysis); permission revocation stops capture and the status line
      says why; the analysis call count stays inside the daily caps.
- [ ] The existing Dayflow profile on the same Mac remains on `source: dayflow`
      with byte-identical reads; the migration path (`journal_import` +
      `source: owned`) is exercised once and recorded in
      [`RUNBOOK.md`](RUNBOOK.md).
- [ ] The week's record joins [`CUTOVER_REHEARSAL.md`](CUTOVER_REHEARSAL.md)
      as a real-profile row (operator, macOS, permission, frames, cards,
      standup, brief, reflection, proposals, restart loss, verdict) with its
      deviations paragraph; docs travel with the tag (README pair, RUNBOOK,
      NATIVE_PORT, ROADMAP §1.0.x, CHANGELOG, this file).
- [ ] **Code freeze through the week:** no behavioural change after the week
      starts. A blocking defect found during the week is fixed **before** the
      PASS is recorded, and the affected window is re-validated; after PASS only
      docs and the record change. A `v0.11.1` tag and Release follow the PASS;
      no npm publish.

### 1.0.0 — the replacement release

**One theme:** the first release whose fresh-install story is "the plugin owns
the journal, the Dayflow app is optional". It is a **release patch**, not a
feature patch: the flip landed in `v0.11.0` (cut in this release round) and will
be validated in 0.11.1.

**Preconditions (all required).**

1. `v0.11.0` (tagged in this release round) and `v0.11.1` are tagged with
   GitHub Releases.
2. The 0.11.1 real-week record is **PASS** with zero restart loss and no
   blocking finding; the first-run walkthrough is recorded.
3. The release copy states the honest scope: **text-only** analysis (D11 open),
   capture **opt-in**, runs inside the DSH host, Dayflow optional and imported
   explicitly; no npm install instructions while the registry answers 404.
4. All counts re-measured at the cut: tests, schema **v10**, routes **20**
   (9 `GET` + 11 `POST`, both first-run setup actions included),
   commands **5**, tools **23**, skills **8**, no new host peer; suite,
   typecheck, build, `check:package`, and CI green.

**Contents.**

- `package.json` **1.0.0** (release script bump), `CHANGELOG.md` 1.0.0 section,
  README + README.zh 1.0 claims (replacement scope, privacy, migration), the
  docs status line updates, and this file's landed record.
- Tag `v1.0.0` and a GitHub Release; ROADMAP §1.0.x closes the line.
- If the owner separately confirms a version and supplies npm credentials, a
  publish is a **separate reviewed step** ([`PUBLISH_PLAN.md`](PUBLISH_PLAN.md));
  if nothing has been published by then, 1.0.0 is the natural first npm version,
  but the choice stays the owner's. A publish changes no tag; a release waits on
  no publish.

**Acceptance.**

- [ ] Every assertion of the 0.11.0 and 0.11.1 sections above holds on the
      cut tree, and the real-week record is linked from the release.
- [ ] The 1.0.0 release notes and README do **not** overclaim: no pixels, no
      resident menu-bar app, no automatic conversion of existing Dayflow
      profiles.
- [ ] No functional diff between `v0.11.1` and `v1.0.0` beyond the version bump
      and docs; anything else means another 0.11.x patch first.
- [ ] `v1.0.0` becomes the 25th tag and Release if `v0.11.0` and `v0.11.1` are
      tagged in order (0.10.0 is folded into 0.11.0 and never tagged); the
      ROADMAP records the exact count at the cut.

## 4. Design questions, with a recommendation each

**Q1 — should capture start enabled by default, to make "installed" equal
"replaced"?** **No — keep `capture.enabled: false`.** Screen recording is the
most sensitive permission the plugin can ask for; a default-on switch would
record before the user has read anything, and the host's permission prompt is
not consent. The replacement claim is satisfied by the first-run guide making
the one-time setup short and explicit, not by recording unasked. This also keeps
every existing privacy statement true (a default profile records nothing) and
keeps the 0.7.x–0.10.x safe-default record intact. If the owner later wants a
one-switch default, that is a new D-level decision with its own copy — not a
silent part of this line.

**Q2 — how does the first analysis get a provider/model?** **Keep the explicit
pair: no implicit host default in the worker.** The settled rule since 0.7.1 is
that a pair must be written and an empty pair means "not configured" (jobs
`skipped`); the worker never chooses a vendor for the owner, and the folded
0.10.0 `analysis.models` list (option A) already lets one entry be selected. The
first-run guide names the act ("set `analysis.consent` and the provider/model,
or the `analysis.models` entry"), links [`PROVIDERS.md`](PROVIDERS.md), and —
since the implementation round — offers one click that performs it (the
revision below). Alternatives rejected for 1.0.0: an implicit host default the
user never confirms (silently picks and pays for a vendor); auto-detecting a
local endpoint (no such API, and "it looked local" is a privacy claim the
plugin cannot make); a plugin-owned default key (never — the plugin holds no
credential).

**Revised in the implementation round.** The first-run card gained a second
action, **Enable cloud analysis**, which writes the pair for the user instead of
leaving it as a YAML edit — and when its request body names no pair (or names
only one half) it fills the rest from the **host's own current default model
selection**
(`agentDefaultModel.currentSelection()`, the model the user configured for DSH
itself) rather than making one up. That is a *confirmed* fallback, not the
rejected implicit default: the user's click is the act, the pair is the one the
user already chose for the host, the route records it in the profile patch as
`analysis.provider` / `analysis.model` with `models: []`, so the write is
visible and the analysis line names the active model after the restart; the
worker's rule is unchanged (a written pair or `skipped`, never a guess); a
pair in the request body wins over the fallback; a host with no default
selection answers the `bridge_error` JSON instead of silently doing nothing;
and a `local` consent, a specific pair, or a named `analysis.models` entry
remain profile edits. The existing explicit-pair path is untouched, and the
plugin still holds no credential.

**Q3 — does D11 (image admission) block "replacing the app"?** **No.** A
capture-enabled, text-only profile records the journal, analyses frontmost
app/window title/frame hash, and fills standup, reflection, review queue, and
briefs — the product behaviours the owner's goal is about. Pixels are
Dayflow's screenshot/playback surface, not the journal; D11 stays open, and an
explicit "no" is not even required to cut 1.0.0 because 1.0.0 does not claim
images. This is a **re-scope of the old 1.0.0 checklist** (which listed D11 as
"decided") and is recorded in [`OWNER_DECISIONS.md`](OWNER_DECISIONS.md) as
"open, off the cutover line". The image line remains its own later theme
(attachment/vision contract, `privacy_apps` redaction, the 3.6 copy).

**Q4 — where does the real week run when the owner's Mac has a Dayflow
database?** **In a throwaway profile that makes the database absent
explicitly**, because the default database path is user-level and a "fresh
profile" alone still sees it — the rule would correctly select `dayflow` and the
week would validate nothing new. Point that profile's `databasePath` at a
non-existent path (non-destructive), or move the app's support directory aside
with a backup (never delete). The daily profile is not the validation profile,
and the real week's record names which technique was used. This also makes the
"missing `databasePath` flips to owned when capture is on" edge an intended
part of the rule rather than a surprise: the panel's `source` and
`dayflow_database_present` fields make the selection visible, and a profile that
points at a typo'd path sees `dayflow_database_present: false` while capture is
on.

**Q5 — does the `dsh dayflow import` CLI join this line?** **After 1.0.0, as the
first 1.0.x candidate — not a 1.0.0 blocker.** Migration already exists as the
`journal_import` tool (read-only source, additive/idempotent) plus `source:
owned`/`dayflow: false`; 0.11.1 exercises exactly that path and records it. The
CLI is a new entry surface (5 → 6 commands) whose value is convenience for an
import that already works, and landing it between the 0.11.0 cut and the week
would move the tree the week validates after validation has effectively begun,
for no validation gain. The 0.11.1 tail is a defensible alternative **only if**
it stays a thin wrapper over `journal_import` and lands **before** the week
starts (then the week validates the final tree); the cost is the sixth command,
a command test, and the docs counts.

**Q6 — the first-run surface: display-only (18 routes), one setup route (19),
or two (20)?** **The status read stays reused; each of the guide's two actions
gets exactly one route, and the set becomes 20.** The planning round kept the
surface display-only because the panel had never written profile configuration.
The implementation round revisited that against the owner's goal: "installed"
then still stopped one profile edit short of a working recorder, and the guide's
first step sent a new user into a YAML patch; the second review found the same
gap one step later — a recording profile that never analyses is still a profile
edit short of the product, and the analysis consent plus a pair is the most
error-prone of the four edits. The decided limit is not "no write" but **one
write per setup act, in that act's own field(s), through the host's own editor**:
`POST /api/dayflow/capture/enable` sets `capture.enabled: true` and nothing
else; `POST /api/dayflow/analysis/setup` sets `analysis.consent` and the
provider/model pair (with `models: []`) and nothing else. The composition's
injected `configEditor` performs both edits, so the routes (and the panel) never
touch the profile file; a profile that cannot save answers `bridge_error` JSON
instead of a crash. Rejected harder still: a general settings route for
`analysis.consent`, the provider/model pair, `capture.pauseApps`, or
`databasePath` — each is a distinct privacy or routing decision, and an HTML
webview is not where that record should be created; a `GET
/api/dayflow/setup/status` that duplicates the capture payload for no
capability; a model picker in the panel (the second action takes the host's own
current default selection; an explicit pair can arrive in the request body, but
the card offers no vendor or model list); and a persisted first-run/dismissal
route. The route budget moves with the capability, not silently: the
exact-union test in `tests/panel.test.ts`, the docs counts, and the
18 → 19 → 20 budget change in this patch, and any later route must move them
again in its own patch.

**Q7 — is `first_run` persisted (a dismissal flag) or derived?** **Derived.**
It is a pure function of three facts — capture off, no Dayflow database, no
owned journal — so there is no onboarding table, no schema step, and no "mark as
read" write. The setup button makes the derivation do its job: once capture is
enabled (by the button or by a profile edit) and the plugin restarts, the card
disappears without anyone recording a dismissal; if the user turns capture off
later, the journal exists, so it does not return. The button's own click is the
only record the action leaves — `capture.enabled: true` in the profile patch —
and there is no second state to keep in sync.

## 5. Risks and mitigations, ranked

1. **A misconfigured or missing `databasePath` flips a capturing profile to an
   empty owned journal**, which looks like data loss even though nothing moved.
   Mitigation: the panel always names `source` and `dayflow_database_present`;
   the `dayflow_status` tool already reports `source`; CONFIGURATION's decision
   table and RUNBOOK's troubleshooting name the exact symptom; the owned journal
   is a separate file and the Dayflow database is never modified, so recovery is
   one selector away.
2. **An existing Dayflow user is silently converted.** Mitigation: the rule
   returns `dayflow` whenever the database exists; 0.11.0's tests assert
   payload equality for that profile; the release copy says migration is
   explicit.
3. **The panel now writes profile configuration — a boundary it never crossed
   before.** A first-run button that can edit the profile is one bad change
   away from becoming a settings surface, and a webview is the wrong place to
   record consent. Mitigation: one write per setup act, each in its own
   field(s) and one route each (`capture.enabled`; `analysis.consent` plus the
   pair and `models: []`), through the host's `configEditor`; neither route
   reads or writes the profile file; the permission, `capture.pauseApps`,
   `databasePath`, and the source stay profile edits; a profile that cannot
   save answers `bridge_error` JSON; both routes are exercised with fake
   callbacks in `tests/panel.test.ts`, the composition's write with a fake host
   context in `tests/plugin.test.ts`, and the exact-union test pins both
   additions.
4. **One click is misread as another act's consent.** The capture click must not
   be read as consent to analyse, and the analysis click must not be read as
   permission to record. Mitigation: the capture button sets `capture.enabled`
   only, so `analysis.consent` stays `none` and jobs stay `skipped`; the
   analysis button sets the consent and pair only, and its copy states the
   text-only boundary (the frontmost app, window title, and frame hash — never
   the image); the two actions are separate, each with its own explanation and
   its own click; the OS Screen Recording prompt is still its own gate; the
   default profile still records nothing, and the card only exists on a first
   run.
5. **The analysis action names a model the user did not write in this plugin.**
   The fallback reads the host's default selection, so the pair may differ from
   what the user expected for analysis — or the host may have none. Mitigation:
   the fallback is the host's own configured model, never a plugin-chosen
   vendor; the write records `provider`/`model` in the profile and the analysis
   line names the active model after the restart; the card says the DSH default
   model is used and that an explicit pair (or a named `analysis.models` entry)
   stays a profile edit; a body-supplied pair wins over the fallback; a host
   with no default selection answers the `bridge_error` JSON instead of
   guessing; the worker's "a written pair or `skipped`" rule is unchanged; and
   the plugin still holds no credential.
6. **The real week validates the wrong profile** (a fresh profile that still
   sees the user-level database). Mitigation: Q4's setup is part of the record;
   the verdict is invalid without `dayflow_database_present: false` in the
   captured status.
7. **A red or date-rotten suite hides a regression at the cut.** Mitigation:
   the `memory-lint-store` clock dependency was fixed before 0.11.0 (the tree
   measures **610/610**), every cut is gated on
   suite/typecheck/build/`check:package`/CI, and the exact count is recorded.
8. **The line was blocked behind 0.10.0's tag gate**, which is unrelated to the
   cutover. Mitigation: the lead took the documented fold (§7) — 0.10.0 is never
   tagged and its scope rides `v0.11.0`, so the block is gone.
9. **"Replaced" is overclaimed in the release copy** — text-only, host-process
   bound (capture stops when the host stops), no menu-bar app, no auto-migration.
   Mitigation: §2's definition is the release copy's source, and 1.0.0's
   acceptance forbids the overclaim.
10. **A week's fix reopens the validation window.** Mitigation: code freeze
    through the week; fixes land before PASS; anything behavioural after PASS
    restarts the affected window or defers 1.0.0.
11. **npm expectations.** D7 is answered but this machine is not logged in, so
    1.0.0 ships as a tag and GitHub Release; the release copy says so.
    Mitigation: publish stays a separate reviewed step (never a tag gate).
12. **The route count drifts from the test.** The exact-union test makes 20 a
    hard assertion, so a route added or removed without moving the test is red.
    Mitigation: the count, the union test, [`PANEL.md`](PANEL.md)'s route list,
    and the ROADMAP budget move together in this patch; the cut re-measures and
    records the count.

## 6. Definition of Done, every patch

- One theme; the declared file scope only; no unrelated refactor rides along.
- Suite green at the measured baseline or above (0.11.0's mechanics measured
  **595** at `d52c451`; the capture setup action took it to **601**, and the
  analysis setup action took it to **610** — none is removed or weakened),
  `npm run
  typecheck`, `npm run build`, and `npm run check:package` green; CI green on
  `main`.
- Budgets held unless the patch's own section says otherwise: schema **v10**,
  routes **20** for 0.11.0 (18 at the baseline; its two first-run setup actions
  are the two `POST`s it adds), commands **5**, tools **23**, skills **8**, no
  new dependency or host peer, no secret in the tree or in docs.
- Privacy defaults unchanged: `capture.enabled: false`, `analysis.consent:
  'none'`; the setup actions write only `capture.enabled`, and the `analysis`
  block's `consent`/pair/`models: []`, when the user clicks them, and no cutover
  patch calls a model itself.
- Docs travel with the tag (README pair, CONFIGURATION, ARCHITECTURE, PANEL,
  NATIVE_PORT, RUNBOOK, CHANGELOG, ROADMAP §1.0.x, this file); the counts in
  them are re-measured, not copied.
- An annotated tag and GitHub Release per patch; npm publish only as a separate
  owner-confirmed step. A defective tag is corrected by a forward patch, never
  by moving it.

## 7. Tag order, the 0.10.0 fold, and rollback

**Tag order.** The lead chose the recorded fold: **0.10.0 is never tagged; its
scope (cloud analysis + named `analysis.models` list + provider setup) ships in
`v0.11.0` together with the cutover mechanics.** The tags are therefore
`v0.11.0` (23rd), `v0.11.1` (24th), `v1.0.0` (25th), on top of the 22-tag trail
(`v0.9.2` was Latest). The 0.10.0 hard gate — one recorded provider-level
real-cloud smoke PASS — is met by the 2026-11-30 record (no key; summary in the
status block and [`PATCH_PLAN_0.10.md`](PATCH_PLAN_0.10.md) §3.9), so the folded
release ships with the gate green. The alternative (cut `v0.10.0` first) is
closed: the fold keeps the analysis work and the cutover in one reviewable
release and avoids two cuts of a tree that was already tested together.

**Rollback.** Every step is configuration-first (R8) and no step migrates data:

- **0.11.0** — a normal revert of the rule, the additive payload, the two
  routes, and the two first-run buttons; the owned journal is untouched, no
  schema moved, and an older build reads the same journal. A user who wants the
  previous behaviour sets `source: dayflow` (with a database present) or
  `capture.enabled: false`; analysis stops with `analysis.consent: none`. The
  setup actions write only `capture.enabled: true`, and `analysis.consent` plus
  a provider/model pair with `models: []`, so a revert leaves every journal
  byte-identical; a user who enabled capture stops it with `capture.enabled:
  false`, a user who enabled analysis sets `analysis.consent: none` (or restores
  a named `analysis.models` entry), and a profile edited only by the buttons has
  those keys to remove.
- **0.11.1** — the week is a record, not a migration; a failure stops 1.0.0,
  produces a fix patch, and re-validates. Deleting the throwaway profile (or
  naming it in the record) removes the test data; the daily profile is never
  touched.
- **1.0.0** — immutable once tagged; a defect is fixed forward in 1.0.1. A user
  rollback is `source: dayflow` with the app database present, or
  `capture.enabled: false` alone to stop recording while keeping the owned
  journal readable; the plugin never deletes journal data on uninstall or on a
  source change.

## 8. What this line does not do

- **No image admission** (D11): no pixels, no attachment peer, no
  `includeImages`, no `privacy_apps` list, no vision pair. D11 stays open.
- **No general settings write.** The panel's two writes are the first-run setup
  acts (`POST /api/dayflow/capture/enable`, `capture.enabled` only, and
  `POST /api/dayflow/analysis/setup`, `analysis.consent` plus a provider/model
  pair with `models: []`, both through the composition's `configEditor`); a
  `local` consent, a specific pair or named `analysis.models` entry,
  `analysis.localProviders`, `capture.pauseApps`, and `databasePath` stay profile
  edits, and there is no settings page, no `GET` setup route, and no persisted
  first-run state.
- **No owned-journal write path**: the editing tools still go through the
  Dayflow app while the source is `dayflow`; the owned path's writability is a
  later product decision, not a cutover mechanic.
- **No card-stack review, voice planning, or native app**: the replacement is
  the journal product the roadmap defines, with `review.cards` still defaulting
  off (3.5).
- **No re-description of 0.9.x or 0.10.0**: 0.9.0–0.9.2 are tagged facts and stay
  as recorded; 0.10.0's implementation record stays frozen and its scope is
  folded into `v0.11.0` (it is never tagged).
- **No npm publish, no new credential**: D7 authorises publication, this line
  does not execute it, and the plugin still holds no key.
- **No schema change**: the cutover is a default and a surface, not a migration;
  the owned journal stays at v10 through 1.0.0 unless a separate patch says
  otherwise.

## 9. Related records

- [`ROADMAP.md`](ROADMAP.md) §1.0.x — the line's roadmap entry and the Phase 4
  status; §Next line (1.0.0) carries the cross-line prerequisites.
- [`OWNER_DECISIONS.md`](OWNER_DECISIONS.md) — D10 recorded as answered by the
  2026-11-30 goal, D11 open and off this line, D2 partial, D1/D7 answered.
- [`NATIVE_PORT.md`](NATIVE_PORT.md) §8 Phase 4 — the acceptance this line is
  measured against.
- [`PANEL.md`](PANEL.md) — the panel's route list (now twenty, nine `GET` and
  eleven `POST`), the first-run setup section with both actions, and each setup
  button's copy and failure behaviour.
- [`CUTOVER_REHEARSAL.md`](CUTOVER_REHEARSAL.md) — the fixture chain (20/20) and
  the real-week row 0.11.1 fills.
- [`PATCH_PLAN_0.8.md`](PATCH_PLAN_0.8.md) §0.8.3 — the deferred cutover slot's
  original scope, kept as history; the composition-time placement it sketched is
  superseded by §4's single rule in config resolution (one rule for every
  caller, with a pure helper for the three-input decision where practical and
  one existence check).
- [`PATCH_PLAN_0.10.md`](PATCH_PLAN_0.10.md) — the folded 0.10.x line (folded
  into `v0.11.0`, never tagged) and the publish preconditions.
- [`RUNBOOK.md`](RUNBOOK.md) — the operator manual 0.11.1 exercises and extends.
- [`PUBLISH_PLAN.md`](PUBLISH_PLAN.md) — the separate publication step 1.0.0
  may or may not take.
