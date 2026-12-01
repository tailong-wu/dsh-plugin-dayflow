# Patch plan: the 1.0.x cutover line

> **Status (2026-12-01, after `v0.14.0`): the gate is a real week on the tagged
> `v0.14.0` tree, and `v0.14.0` is cut — the 28th tag and GitHub Release, Latest
> from the cut.** Release commit **`73822cc`** (`chore(release): 0.14.0`),
> annotated tag **`v0.14.0`** (tag object
> `e27694e8a92a5d9ed893943b80039785cdc388ba`), package version **0.14.0**, cut
> from `main`; the trail is **28 tags / 28 GitHub Releases**, with `v0.13.0`
> (27th) as the previous tag. The tagged tree measures **853/853** tests, **28**
> unique host Fetch paths over **29** method entries (thirteen `GET`, sixteen
> `POST`), schema **v10**, **5** slash commands, **23** tools, **8** skills, DSH
> `0.2.2-rc.5` declared and pinned, a **175**-file package, npm **404**. The
> 0.14.0 cut adds the **native video** recorder (the
> ScreenCaptureKit/AVAssetWriter helper, the JPEG frames drawn from the same
> stream, the `videos` storage/prune target and native-first **Quick look**) —
> see [`PATCH_PLAN_0.14.md`](PATCH_PLAN_0.14.md) — and carries 0.13.0's read-only
> **Quick look** overlay. **The owner's real week runs on the tagged `v0.14.0`
> tree;** with no blocking finding, **`1.0.0` is the 29th tag**, while a blocking
> finding produces **`v0.14.1` (the 29th tag)** with a re-validated window and
> shifts `1.0.0` to the 30th. This page's 0.11.x/0.12.x body below is the
> executed record of the previous tags, kept as history; where it plans a week on
> an earlier tree or numbers `1.0.0` as the 26th/27th/28th, that was the plan at
> that cut and is superseded by this paragraph, §3's real-week section, and §7.
>
> **Previous tag record (the `v0.11.2` cut, the 25th tag) — kept as history;**
> it is the line's **install-ready follow-up cut**: it carries the
> post-`v0.11.1` permission-aware first-run card (fix 4), its **Open System
> Settings** deep link (fix 4a), and the repeatable migration check
> (`scripts/migration-smoke.mjs` + `docs/MIGRATION.md`) on top of the
> `v0.11.1` install-ready cut, so the owner's real week validates the panel the
> tag actually installs instead of a tree that predates those changes. The line
> is opened
> by the owner's 2026-11-30 goal, and `v0.11.0` **folds the 0.10.0 scope into
> 0.11.0** (§7 records the decision): 0.10.0 was never tagged, so cloud
> analysis + multi-model selection + the provider setup ship beside the cutover
> mechanics in that tag, and the tag order was `v0.11.0` (23rd), `v0.11.1`
> (24th), **`v0.11.2`** (25th), `v1.0.0` (26th at that cut; now the 29th) —
> there is no `v0.10.0`. **The
> `v0.11.0` cut:** release
> commit **`8a45ffa`** (`chore(release): 0.11.0`), annotated tag **`v0.11.0`**
> (tag object `a0b44fb`), GitHub Release Latest until this round's cut, package
> version **0.11.0**, cut 2026-11-30 from `main` `5e302b3`.
> On 2026-11-30 the owner set the goal
> **"装上即取代 Dayflow app"** — *installed, it replaces the Dayflow app*. That
> sentence is the **D10 authorisation**: the owner wants a fresh install to read
> and fill the plugin's own journal, with the Dayflow app reduced to an optional
> import source. It opens the **1.0.x cutover line** planned here:
> **0.11.0 — cutover mechanics** (the `source: owned` auto-selection, the panel
> naming the active source, a first-run guide and its two setup actions — the
> 19th and 20th host routes — docs and tests),
> **0.11.1 — the install-ready hotfix cut earlier in this release round** (the
> two post-tag first-run fixes and the existing-Dayflow migration onboarding,
> the 21st route; the 24th tag), **0.11.2 — the install-ready follow-up cut in
> this release round** (fix 4, the permission-aware card; fix 4a, its **Open
> System Settings** deep link; and the migration smoke tooling —
> `scripts/migration-smoke.mjs` + `docs/MIGRATION.md`; the 25th tag), **the
> owner's real week on `v0.11.2`** (the real-capture validation, the first-run
> walkthrough recorded), and **1.0.0 — the replacement release**, cut only
> after that week passes without data loss. **Superseded by the `v0.14.0`
> cut (status above):** the real week runs on the tagged `v0.14.0` tree and
> `1.0.0` is the 29th tag. **The week's owner-facing manual and
> sign-off are [`REAL_WEEK.md`](REAL_WEEK.md)** (prerequisites and backups, the
> Day 0 migration/analysis switch, the Day 1–7 check table, the restart and
> data-integrity evidence, the rollback drill, and the 1.0.0 go/no-go); its
> completion — **"REAL_WEEK.md completed on `v0.11.2` with 7 PASS days"** — was
> the 1.0.0 gate at that cut (the current gate is **"REAL_WEEK.md completed on
> the tagged `v0.14.0` tree with 7 PASS days"**). **D10 is answered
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
> **The `v0.11.0` tree being cut (`main` `5e302b3`, 2026-11-30) measured 610/610
> tests and 20 panel routes** (9 `GET` + 11 `POST`), with typecheck, build, and
> `check:package` green, and the **real-cloud smoke PASS is recorded** (provider
> level; record `/tmp/dayflow-cloud-smoke-2026-11-30.json`, outside the
> repository and not committed: provider `deepseek`, endpoint host
> `api.deepseek.com`, model `deepseek-chat`, 1095 ms, 1 attempt, 720 input / 94
> output tokens, `valid: true`; no key). **The `v0.11.1` tree cut earlier in this
> round measured 631/631 tests and 21 panel routes** (9 `GET` + 12
> `POST`), with the same three quality gates green. **The tree being cut for
> `v0.11.2` (this round) measures 635/635 tests** (631 at the `v0.11.1` cut,
> plus fix 4's three client cases and fix 4a's one) **and 21 panel routes**
> (9 `GET` + 12 `POST`), with the same three quality gates green. **After the
> `v0.11.2` cut the release trail was 25 tags / 25 GitHub Releases**
> (`v0.11.2` was Latest; `v0.11.1` was Latest until it; `v0.11.0` before that;
> `v0.9.2` before the round), up from the 22 / 22 baseline below. The current
> trail is **26 / 26 with `v0.12.0` Latest** (status above). The `v0.11.2`
> release commit and annotated tag are the lead's cut in that round; the exact
> count and hash are re-measured at the cut and are not pre-written here.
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
> provider setup + the cutover mechanics in one tag, so the tag order at that cut
> was `v0.11.0` (23rd), `v0.11.1` (24th), `v0.11.2` (25th), `v1.0.0` (26th at
> that cut; now the 27th after the `v0.12.0` cut); there is
> no `v0.10.0`.
> The npm publish is still a separate post-tag step waiting on an npm login.
>
> **The install-ready `v0.11.1` cut (earlier in this release round).** The two
> post-tag first-run fixes and the existing-Dayflow migration onboarding
> (§0.11.0 post-tag fixes 1–2 and feature 3 below) are **cut together in
> `v0.11.1`**: the **24th** tag and GitHub Release, release commit `535de57`
> (`chore(release): 0.11.1`), annotated tag `v0.11.1` (tag object `0b2d380`),
> **Latest until this round's `v0.11.2` cut**, on top of `v0.11.0` (23rd). The
> tree cut there measured **631/631** tests and **21** panel routes (9 `GET` +
> 12 `POST`; the 21st is the migration `POST`), schema **v10**,
> commands/tools/skills **5/23/8**, with typecheck/build/`check:package` green;
> the provider-level real-cloud smoke PASS recorded for the folded 0.10.0 scope
> (2026-11-30, no key) stands as the release gate and may be re-run on the
> release commit; **the npm publish is still pending** (registry 404, this
> machine not logged in), so the cut is an annotated tag and GitHub Release
> only.
>
> **The install-ready `v0.11.2` follow-up cut (this round's third tag).** The
> post-`v0.11.1` permission-aware first-run card (**fix 4**), its **Open System
> Settings** deep link (**fix 4a**), and the **migration smoke tooling**
> (`scripts/migration-smoke.mjs` + `docs/MIGRATION.md`) are **cut together in
> `v0.11.2`**: the **25th** tag and GitHub Release, **Latest from the cut**, on
> top of `v0.11.1` (24th). The tree being cut measures **635/635** tests and
> **21** panel routes (9 `GET` + 12 `POST`; no route is added), schema **v10**,
> commands/tools/skills **5/23/8**, with `capture.enabled: false` and
> `analysis.consent: 'none'` still the defaults, and typecheck/build/
> `check:package` green; the same recorded provider-level real-cloud smoke PASS
> is the release gate and may be re-run on the release commit; **the npm
> publish is still pending** (registry 404, no login), so the cut is an
> annotated tag and GitHub Release only. The `v0.11.2` release commit and tag
> are the lead's cut in this round and are not pre-written here. **The owner's
> real week ran on `v0.11.2`**
> in that paragraph's plan — the install-and-replace installable version
> and the tree 1.0.0 would inherit — and only a blocking finding during the week
> would add `v0.11.3` (the 26th tag); with no blocking finding 1.0.0 would follow
> a PASS as the **26th** tag (the 27th if `v0.11.3` was needed). **Superseded by
> the `v0.14.0` cut (status above):** the week runs on the tagged `v0.14.0`
> tree, the 28th tag is `v0.14.0`, and `1.0.0` is the 29th with no blocking
> finding; a blocking finding produces `v0.14.1` (the 29th) with `1.0.0` then the
> 30th — no `v0.11.3` is planned.
>
> **The planning round was docs only.** It wrote this file and updated
> [`ROADMAP.md`](ROADMAP.md) and [`OWNER_DECISIONS.md`](OWNER_DECISIONS.md); it
> changed no code, test, schema, default, tag, or publish. A parallel
> implementation lane built the 0.11.0 shape in the tree; this file fixes the
> decisions and the acceptance, and the status of each patch is what the ROADMAP
> records at that patch's cut.
>
> **Revision history (the 0.11.x round — previous tags):** the entries below are
> the record of that round; the tag numbers, counts, and "real week on `v0.11.2`"
> plan in them are that time's and are superseded by the `v0.14.0` status at the
> top of this page. The current order is `v0.14.0` (28th) → `1.0.0` (29th; 30th
> if a blocking finding forces `v0.14.1` = 29th).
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
> **Seventh revision, same round, after the tag:** the **post-tag existing-Dayflow
> migration onboarding (feature 3)** is recorded (§0.11.0 post-tag feature 3) —
> the setup card's missing third start. This Mac already runs the Dayflow app: its
> real database is **190 MB** while the owned journal is empty, and 0.11.0's rule
> correctly keeps that profile on `source: dayflow`, so the first-run card never
> appears for the user with history to move; migration was still `journal_import`
> plus two profile edits and a restart. The panel now owns that path as **one
> click**: `POST /api/dayflow/setup/migrate` (the **21st** route; the set moves
> **20 → 21**, 9 `GET` + 12 `POST`) runs the shipped read-only,
> additive/idempotent importer over the app's database and then writes
> `source: owned` + `capture.enabled: true` in one `configEditor` edit; the
> import is **synchronous — about 8 s on that 190 MB database** (measured
> 8354 ms; an earlier run 8118 ms) — and a failure writes **no** configuration
> and creates no journal. Three additive capture-status fields
> (`owned_journal_present`, `owned_activity_count`, `migration_needed`) drive the
> card (**Replace the Dayflow app** / **Import Dayflow history and switch**), and
> after the restart the **same card** switches to its existing analysis state,
> because the migration writes no analysis keys. No new entry, view, schema,
> default, command, tool, or skill moves; the feature tree measures **631/631**
> (the two-fix 618 plus 13) with typecheck, build, and `check:package` green.
> **It is untagged on `main` like the two fixes**, and the recommendation is the
> same — **no separate tag**, fold fixes 1–2 **and feature 3** into 0.11.1; the
> tagged `v0.11.0` tree keeps 20 routes and no migration card.
> **Eighth revision, same round, the `v0.11.1` cut:** the lead's decision is to
> **cut the two fixes and feature 3 together as `v0.11.1`** — the **24th** tag
> and GitHub Release, cut in this release round, **Latest from the cut** —
> instead of leaving them untagged or cutting a separate hotfix. It is the
> line's **install-and-replace installable version** and the tree the owner's
> real week validates; §3 gains the `0.11.1` section, the former `0.11.1`
> real-week section becomes the **1.0.0 prerequisite activity on the tag** (a
> blocking finding adds `0.11.2`, the 25th, and shifts 1.0.0 to the 26th), and
> the counts are re-measured at **631/631** tests / **21** routes (9 `GET` + 12
> `POST`), schema v10, with the same release gates and **no npm publish** (still
> waiting on the npm login).
> **Ninth revision, same round, after the `v0.11.1` cut:** the **post-`v0.11.1`
> permission-aware first-run card (fix 4)** is recorded (§0.11.1 post-tag fix 4)
> — the setup card now reads the capture status' existing `permission` field, and
> a `denied` Screen Recording permission turns the card amber, names the System
> Settings path and the host app, and disables its **Start native capture**
> action (**Screen Recording permission is off** / **屏幕录制权限未开启**)
> instead of offering a switch that cannot record; the migration import stays
> usable and says capture starts once the permission is allowed, while `granted`
> and `unknown` keep the shipped card. It is **client-only** and on `main`,
> untagged, **after** the `v0.11.1` cut — not in the tag (its 631/631 and
> 21-route record stands) and **not tagged separately**: the eleventh revision
> cuts it in `v0.11.2`, the install-ready follow-up. The fixed tree's suite adds
> three client cases (**631 → 634**), and fix 4a's link case takes the tree to
> **635/635**.
> **Tenth revision, same round, after the `v0.11.1` cut:** the permission-aware
> card gains its **deep-link follow-up (fix 4a)** — the denied warning's box now
> carries **Open System Settings** / **打开系统设置**, an anchor to
> `x-apple.systempreferences:com.apple.preference.security?Privacy_ScreenCapture`
> that opens the macOS Screen Recording pane directly, so the path the warning
> names is one click instead of a sentence to retype (§0.11.1 post-tag fix 4a).
> It is **client-only and adds no route or fetch** (still **21** routes; the link
> is a browser navigation to the macOS URL scheme), no capture-status field, no
> schema or default change, and no new state; it is on `main` after the `v0.11.1`
> cut, **untagged, and not tagged separately** either — it rides the same
> `v0.11.2` follow-up cut fix 4 rides.
> **Eleventh revision, same round, the `v0.11.2` cut:** the lead decides to cut
> the post-`v0.11.1` fixes 4/4a and the migration smoke tooling together as
> **`v0.11.2`** — the **25th** tag and GitHub Release, this release round's
> install-ready follow-up, **Latest from the cut** — instead of leaving them
> untagged for a cut a *possible* real-week finding would have produced. §3
> gains the `0.11.2` section, the real-week section becomes the **1.0.0
> prerequisite activity on `v0.11.2`** (now stated as a blocking finding adding
> `v0.11.3`, the 26th, and shifting 1.0.0 to the 27th), the counts are
> re-measured at **635/635** tests / **21** routes (9 `GET` + 12 `POST`), schema
> v10, with the same release gates and **no npm publish** (still waiting on the
> npm login), and the tag order is `v0.11.0` (23rd) → `v0.11.1` (24th) →
> `v0.11.2` (25th) → `v1.0.0` (26th). The earlier contingency wording in
> revisions eight through ten (a `v0.11.2` produced only by a real-week finding)
> is superseded by this cut; the `v0.11.2` release commit and annotated tag are
> the lead's cut and their hashes are not pre-written here.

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
`a3d9ce0` so the change is visible against the baseline. **The install-ready
`v0.11.1` cut (this round) brings those post-tag changes into a tagged tree:**
the existing-Dayflow migration onboarding adds the panel's third configuration
write and the **21st** route
(`POST /api/dayflow/setup/migrate`, one `POST`), so the **tagged `v0.11.1`
tree's budget is 21** (9 `GET` + 12 `POST`); the tagged `v0.11.0` tree stays at
20 (§0.11.0 post-tag feature 3, §3's 0.11.1 section). **The `v0.11.2` follow-up
cut (this round) keeps the same 21-route budget** — fix 4, fix 4a, and the
migration smoke tooling add no route, schema step, or default — and its tree
measures **635/635** tests (§3's 0.11.2 section).

**What D10's answer does and does not change.** It authorises the default flip
and the replacement claim; it does not flip a default by itself (0.11.0 does
that in code), does not waive the real captured week (the real week on the
tagged `v0.14.0` tree produces it; the earlier `v0.12.0` and `v0.11.2` assignments
were superseded before any week ran), and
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
   `dayflow: false`) when the user chooses to move. **Since the `v0.11.1` cut
   (feature 3, §0.11.0 post-tag feature 3) the panel's migration card performs
   that same explicit move in one click** — the read-only import plus the
   selector pair and `capture.enabled` — so the existing-Dayflow user meets the
   replacement inside the panel; the app's database is still opened read-only and
   never converted without the click, and the CLI stays on the later line.
4. **The limits are stated, not hidden.** The replacement is text-only while
   D11 is open; it runs inside the DSH host (so capture stops when the host
   stops, unlike a resident menu-bar app); and it does not rebuild Dayflow's
   product beyond the journal (no card-stack review by default per 3.5, no voice
   planning, no native SwiftUI app). 1.0.0's release copy says exactly this.

## 3. The line at patch level

One theme per patch (the repo's iteration rule), decision-free except where the
owner has now answered. **The 0.11.x rows below are the previous tags' executed
record: `v0.11.0` (23rd), the install-ready `v0.11.1` (24th), and the
install-ready follow-up `v0.11.2` (25th), all cut on 2026-11-30.** The live line
is **`v0.14.0` (the 28th tag and Latest, 853/853 tests, 28 paths / 29 method
entries)**; the owner's real week runs on the tagged `v0.14.0` tree, and `1.0.0`
is the 29th tag (the 30th if a blocking finding forces `v0.14.1` = 29th) — status
above and §3's real-week section below. The
`v0.11.0` release commit is `8a45ffa`, annotated tag `v0.11.0` (tag object
`a0b44fb`), and its mechanics — the first-run setup actions included — are in
that tag, cut from `main` `5e302b3`; `v0.11.1` added the two post-tag first-run
fixes and feature 3 (its cut: **631/631** tests, **21** routes); `v0.11.2` added
fix 4, fix 4a, and the migration smoke tooling on top of it (**635/635** tests,
**21** routes at that cut).

| Patch | Theme | Roadmap item | Status |
| --- | --- | --- | --- |
| 0.11.0 | **Cutover mechanics**: the `source: owned` auto-selection rule, the panel naming the active source, the first-run guide **and its two setup actions** (`POST /api/dayflow/capture/enable`, the 19th route, and `POST /api/dayflow/analysis/setup`, the 20th), the docs/tests for the rule, and the route budget moved **18 → 20**; the tag also carries the **folded 0.10.0 scope** (cloud analysis + the named `analysis.models` list + provider setup) | Native port Phase 4 (mechanics) + the folded analysis line | **landed — cut at `v0.11.0` in the previous release round (23rd tag and Release).** 610 tests / 20 routes / schema v10; the recorded provider-level real-cloud smoke PASS meets the release gate; no npm publish. The 0.10.0 fold is recorded in §7. **The post-tag client-only first-run fixes and feature 3 are not in this tag** (no route/schema/default change; the tagged tree keeps both bugs and its 20 routes — §0.11.0 post-tag fixes 1–2 and feature 3): fix 1 keeps the card after its own capture action, fix 2 opens the panel on **insights** instead of **month** while the capture status reports `first_run`, and feature 3 is the existing-Dayflow migration onboarding (the **21st** route `POST /api/dayflow/setup/migrate`, 9 `GET` + **12** `POST`, plus the migration card). All three are **cut in the `v0.11.1` row below** |
| 0.11.1 | **Install-ready hotfix**: the two post-tag first-run fixes (card visibility after its own action; insights auto-open on a first run) **and the existing-Dayflow migration onboarding** — the **21st** route `POST /api/dayflow/setup/migrate` (20 → 21, 9 `GET` + 12 `POST`), the three additive capture-status fields (`owned_journal_present` / `owned_activity_count` / `migration_needed`), and the **Replace the Dayflow app** card that imports read-only and idempotently (about 8 s on this Mac's 190 MB database) and writes `source: owned` + `capture.enabled: true` in one edit; **no** schema, command, tool, skill, entry point, privacy default, or persisted-state change | Native port Phase 4 (install-ready cut) | **cut earlier in the previous release round — the 24th tag and GitHub Release, Latest until the `v0.11.2` cut.** It was the **install-and-replace installable version** until the follow-up cut: **631/631** tests, **21** routes, schema v10, typecheck/build/`check:package` green; the folded 0.10.0 scope's recorded provider-level real-cloud smoke PASS (no key; may be re-run on the release commit) is the release gate; **npm publish still pending** (registry 404, no login). The post-`v0.11.1` fixes 4/4a and the migration tooling are **cut in the `v0.11.2` row below** (the 25th tag), which supersedes this tag as the validation tree then; **it is itself superseded now** — the line later cut `v0.12.0` (26th), the real week runs there, and a blocking finding during it produces `v0.12.1` (27th) with `1.0.0` then the 28th (status above) |
| 0.11.2 | **Install-ready follow-up**: fix 4 (the permission-aware first-run card — a `denied` Screen Recording permission turns the card amber, names the System Settings path and the host app, and disables **Start native capture** as **Screen Recording permission is off** / **屏幕录制权限未开启**, while `granted`/`unknown` keep the shipped card and the migration import stays usable), fix 4a (**Open System Settings** / **打开系统设置** — an anchor to `x-apple.systempreferences:com.apple.preference.security?Privacy_ScreenCapture`, a browser navigation with no route and no fetch), and the migration smoke tooling (`scripts/migration-smoke.mjs` read-only into a temporary journal with a PASS/FAIL verdict + `docs/MIGRATION.md` operator page); **no** route (still 21), schema, default, command, tool, skill, entry point, or persisted-state change | Native port Phase 4 (install-ready follow-up) | **cut in the previous release round — the 25th tag and GitHub Release, Latest until the `v0.12.0` cut.** It was the **install-and-replace installable version** until the panel-entry completion cut: **635/635** tests, **21** routes, schema v10, typecheck/build/`check:package` green; the recorded provider-level real-cloud smoke PASS (no key; may be re-run on the release commit) is the release gate; **npm publish still pending** (registry 404, no login). The `v0.11.1` tag keeps its own 631/631 / 21-route record. **Superseded as the validation tree by `v0.12.0` (26th, 757/757, 26 paths / 27 method entries):** the real week runs there, `1.0.0` is the 27th tag with no blocking finding, and a blocking finding adds `v0.12.1` (27th) and shifts `1.0.0` to the 28th (status above) |
| 1.0.0 | **Replacement release**: the first release whose fresh-install story is "the plugin owns the journal"; version bump, honest release copy, tag and GitHub Release; npm publication only if separately confirmed | The owner's 2026-11-30 goal | **planned** — cut only after **"REAL_WEEK.md completed on the `v0.14.0` tree with 7 PASS days"** ([`REAL_WEEK.md`](REAL_WEEK.md)); the **29th** tag (the 28th is the single `v0.14.0` release; the 30th if a blocking fix needed `v0.14.1`) |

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

### 0.11.0 post-tag fix 1 — the first-run card survives its own first action (cut in `v0.11.1`)

**One theme:** the two-step first-run setup stays reachable from the panel, so a
fresh profile can be walked from "nothing yet" to "capture and analysis
configured" without a hand-edit of the profile.

**The defect, in the tagged `v0.11.0` tree.** The card rendered on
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

**Tag disposition — cut in `v0.11.1`.** This is a **bugfix commit after
`v0.11.0`, on `main`, untagged**, and it was **folded into this round's
`v0.11.1` cut** (the 24th tag and GitHub Release) together with fix 2 and
feature 3; on its own tree it measured 616/616. The decision, recorded for the
release round: the owner's real week records the first-run walkthrough, so the
walkthrough must be the fixed two-step one — a real week validated on a
walkthrough that dead-ends after step one would test the wrong tree — and the
install-ready tag is what makes that walkthrough installable. **No separate
hotfix tag** is cut on the 0.11.0 line; the tagged `v0.11.0` tree keeps the bug.
The tag order at that cut was `v0.11.0` (23rd) → `v0.11.1` (24th) → `v1.0.0`
(25th); the later `v0.11.2` follow-up cut makes the 25th tag the install-ready
follow-up and shifts 1.0.0 to the 26th (§7 and §3's 0.11.2 section) — a later
round superseded that: the panel-entry completion `v0.12.0` is the 26th tag and
`1.0.0` is the 27th (status at the top).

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
- [ ] Cut in `v0.11.1`: `package.json` **0.11.1**, the **24th** tag and Release,
      and the fix recorded as landed in [`ROADMAP.md`](ROADMAP.md) §1.0.x and
      [`PANEL.md`](PANEL.md) §First-run setup.

### 0.11.0 post-tag fix 2 — the first-run card is reachable when the panel opens (cut in `v0.11.1`)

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

**Tag disposition — same as fix 1: cut in `v0.11.1`.** A second **bugfix commit
after `v0.11.0`, on `main`, untagged**, folded into the same **`v0.11.1`** cut
(the 24th tag and GitHub Release). The reason it could not stay untagged: the
first-run walkthrough that the owner's real week records must be the fixed one —
on the tagged `v0.11.0` tree it opens on a month view with no setup card and,
once the card is found, dead-ends after the capture step. The two fixes compose
on the tag, so the installable tree is the one validated; **no separate hotfix**
is cut on the 0.11.0 line and the tag order at that cut (`v0.11.0` 23rd →
`v0.11.1` 24th → `v1.0.0` 25th) stood — the later `v0.11.2` follow-up cut makes
the 25th tag the installable follow-up and shifts 1.0.0 to the 26th (§7, §3's
0.11.2 section) — since superseded: `v0.12.0` is the 26th tag and `1.0.0` is the
27th (status at the top).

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
- [ ] Cut in `v0.11.1`: `package.json` **0.11.1**, the **24th** tag and Release,
      and both fixes recorded as landed in [`ROADMAP.md`](ROADMAP.md) §1.0.x and
      [`PANEL.md`](PANEL.md) §First-run setup.

### 0.11.0 post-tag feature 3 — existing-Dayflow migration onboarding (cut in `v0.11.1`)

**One theme:** the user who already runs the Dayflow app gets the same one-click
start as a fresh install — one card action imports the app's history into the
plugin-owned journal, switches the profile to it, and turns native capture on,
and the existing analysis card then finishes the setup.

**Why this is the missing start.** This Mac is the target: its real Dayflow
database is **190.4 MB** and the owned journal holds **no activity**. 0.11.0's
rule is right to keep such a profile on `source: dayflow` — an existing user must
never be silently converted — but it also means the first-run card never appears
for the one user who has history to move: `first_run` is false while the
database exists, and enabling capture by hand still resolves to `dayflow` while
the file is there. Migration therefore remained the `journal_import` tool plus
two profile edits (`source: owned`, `capture.enabled: true`) and a restart —
exactly the manual profile work the first-run card exists to remove, for the user
with the most to carry over. Feature 3 closes that gap without weakening the
rule: the migration is a **click**, never automatic.

**The host surface — three additive fields and the 21st route.** The existing
`GET /api/dayflow/capture/status` payload gains three fields, and the read still
creates no file:

- `owned_journal_present: boolean` — a read-only existence check of the owned
  journal at `journalPath` (the internal fact `first_run` already used, now
  reported).
- `owned_activity_count: number` — `COUNT(*)` over the owned journal's
  `activities` table; **0** when the journal file is absent, read inside the same
  side-effect-free status read.
- `migration_needed: boolean` — exactly `dayflow_database_present &&
  owned_activity_count === 0`: "the app's database is there to import and the
  owned timeline is still empty". An absent journal counts as empty, so the
  signal is true for a never-created and for an empty owned journal alike, and
  false once any activity exists or when no Dayflow database is present. It is
  derived on every read, never persisted (on this Mac the status now reports
  `owned_journal_present: true`, `owned_activity_count: 0`,
  `migration_needed: true`; on the tagged tree no migration card could show).

**`POST /api/dayflow/setup/migrate` — the 21st host Fetch route.** The set moves
**20 → 21** (9 `GET` + **12** `POST`), and the route assertions move with it — the
exact union in `tests/panel.test.ts`, the full method/request-body checks in
`tests/panel-insights.test.ts`, and the composition's route list in
`tests/plugin.test.ts`. The request carries **no required body**: both a bodyless
`POST`
and an empty `{}` answer the same, and the route never parses a body — the host
reads the source database and owned-journal paths from its own configuration. It
opens neither database itself and never reads or writes the profile file; it
delegates to a `migrateToNative` callback the composition injects and answers
`{ imported: { <source entity>: <count>, … }, restart: true }`. `imported` is the
shipped importer's `report.imported` map, keyed by the source/compatibility
entities (`analysis_batches`, `timeline_cards`, `screenshots`,
`daily_standup_entries`, `observations`, `day_goals`, `day_goal_categories`,
`journal_entries`, `timeline_review_ratings`, `categories`; only entities with
rows appear). The real 190.4 MB database run produced `analysis_batches: 1273`,
`timeline_cards: 1874`, `screenshots: 103739`, `daily_standup_entries: 31`,
`observations: 3960`, `day_goals: 17`, `day_goal_categories: 68`,
`timeline_review_ratings: 29`. `restart: true` because the configuration write
restarts the plugin, so the card asks for a panel reload instead of polling the
old instance. Failure is the shipped `{ error }` JSON, never a crash: a profile
that cannot persist configuration (no `configEditor` or no composition callback)
answers `MIGRATION_UNAVAILABLE_TEXT` with `500` (`bridge_error`) and names
`journal_import` plus `source: owned` as the manual path; an unreadable or
missing source database is the importer's own `database_error`, answered with
`503`; any other thrown failure takes the same JSON path. It needs no
`confirm: true`: one explicit click is the act, and the route cannot write
anything except the cutover settings.

**The composition write, and the ordering that is the failure rule.** The
injected callback imports first, through the shipped `importDayflowDatabase` —
the same **read-only, additive/idempotent** path behind the `journal_import`
tool: the source is opened read-only under one `BEGIN` snapshot, sensitive source
tables (`llm_calls`, chat history) are deliberately skipped, and a second run
reports unchanged/updated rows instead of duplicating them — from the configured
`databasePath` into the configured `journalPath` under the legacy `dayflow`
source id, with the user's stored categories passed through. Only a completed
import reaches **one** `configEditor.edit`, which keeps the current row's
configuration (panel, analysis, automation, `journalPath`, …) and writes exactly
the cutover: `source: 'owned'`, `dayflow: false` (both selectors agree, or
`resolveConfig` rejects the profile) and `capture: { ...capture, enabled: true }`
(so a profile's other capture keys survive). The order is what makes a failure
safe: a failed import throws **before any configuration is written**, so the
profile keeps reading Dayflow, no owned journal is created, and the user can
retry; the importer is idempotent, so a retry imports only new rows. A config
write that fails after a completed import answers `{ error }` and leaves the
profile reading Dayflow with the imported rows already in the owned journal; the
manual finish is `source: owned` plus `capture.enabled: true`, and a failure
discovered only after a reload is the one edge recorded here (§5 risk 14).

**The card — three starts, one surface.** The insights view's existing setup card
gains the migration state; there is no new card, tab, header control, settings
page, entry point, or view — still the same **Journal insights** view and the
same single entry. The card renders once both status reads have answered, under
the same `showSetupCard` rule as the fixes: `first_run || migration_needed ||
needsAnalysisSetup(capture, analysis)`. The migration deliberately answers
`needsAnalysisSetup` false — capture is not on yet and the analysis step only
becomes reachable after the import — so it needs its own signal, and a pending
migration shows the card even when a manual analysis edit has already configured
the analysis half. In the migration state the card takes precedence over both
other title/body states, and:

- the title/body are **Replace the Dayflow app** / **迁移并取代 Dayflow app** and
  a body that says one import copies the app's recorded history into the plugin's
  own journal, switches the source to that journal, and turns native capture on —
  **about 8–15 seconds, once** — with the app and its database left untouched;
- the one action is **Import Dayflow history and switch** / **导入 Dayflow 历史
  并切换**. While the synchronous import runs the button is disabled and reads
  **Importing…** / **正在导入…**; success reports **Imported {rows} rows into the
  owned journal.** / **已向原生日志（owned）导入 {rows} 行记录。** (the panel sums
  the per-entity counts, ignoring non-positive/non-finite values) and adds the
  restart/reload line — the panel does **not** reload itself; a failure shows the
  prefix **Could not import the Dayflow history** / **无法导入 Dayflow 历史** plus
  the shortened host reason inline and leaves the button in place, and a retry is
  safe because the import is idempotent;
- the capture action, the analysis note/action, the four setup steps, and the
  first-run footnote are withheld — the import already switches capture on and
  the analysis step comes after the restart — while the README / CONFIGURATION /
  PROVIDERS links stay;
- after the import and the restart, `migration_needed` is false and capture is on
  with analysis still lacking its consent/model, so the **same** card switches to
  its existing **Finish enabling analysis** / **完成分析启用** state with the
  **Enable cloud analysis** action: the analysis setup still goes through the
  original card, because the migration writes no analysis key.

The card lives where the first-run card lives — **Journal insights** — and the
mount-time auto-open rule is extended to it: `shouldOpenSetup` is now
`first_run || migration_needed`, so an existing-Dayflow profile is taken to the
card's view as well (its calendar still shows the app's data, so without the
redirect it would open on a view that hides the one replacement action it owes).
It is still only the opening view, never a lock — the reader's own view switch
wins for the rest of the panel session, a failed capture-status read leaves the
month calendar in place, and a host that predates the fields reports nothing. It
reuses the mount-time read of the existing capture-status route, so it adds no
request beyond fix 2's one, and no tab, header control, entry point, view, or
persisted preference is added. A host that predates the additive fields reports
no `migration_needed`, so the client hides the replacement card instead of
guessing at it.

**What it does not touch.** No schema change (**v10**), no command/tool/skill
change (**5/23/8**), no new dependency or host peer, and no move to the read
defaults: an existing Dayflow profile still resolves `source: dayflow`, and
`capture.enabled: false` / `analysis.consent: 'none'` stay the profile defaults —
the import runs only on the card's click. The migration writes only the cutover
pair (`source`/`dayflow` plus `capture.enabled`) in one edit and no analysis
key, Screen Recording permission, `capture.pauseApps`, or `databasePath`; the
import never modifies or deletes the Dayflow file, skips the sensitive source
tables the importer already skips, and creates the owned journal only on success.

**Counts and gates on the feature tree (2026-11-30, `main` `8a2bac9` + the
uncommitted feature).** **631/631** tests — the two-fix tree's 618 plus **13**
(the host's +8: `tests/panel.test.ts` +5, `tests/plugin.test.ts` +3; the client's
+5: `tests/client-setup.test.ts` +4, `tests/client-format.test.ts` +1) — schema
**v10**, **21** routes (9 `GET` + 12 `POST`), **5** commands, **23** tools,
**8** skills; `npm run typecheck`, `npm run build`, and `npm run check:package`
are green. The import itself was measured at **8354 ms** on the 190.4 MB real
database (an earlier run: 8118 ms) into a throwaway journal, so "about 8
seconds" is the honest figure and the card's "about 8–15 seconds" covers a
larger or slower disk.

**Tag disposition — cut in `v0.11.1` with the two fixes.** Like the two fixes
this is a **commit after `v0.11.0`, on `main`, untagged**, folded into this
round's **`v0.11.1`** cut (the 24th tag and GitHub Release): the tagged
`v0.11.0` tree keeps its 20 routes, 610 tests, and no migration surface, while
`v0.11.1` carries the 21st route and the migration card. The decision: the
walkthrough the owner's real week records is the installation path, and an
existing-Dayflow migration is the path the owner's replacement claim most needs
to be honest about, so it ships in the installable tag rather than waiting for
1.0.0; **no separate feature tag** is cut and the tag order at that cut
(`v0.11.0` 23rd → `v0.11.1` 24th → `v1.0.0` 25th) stood — the later `v0.11.2`
follow-up cut makes the 25th tag the installable follow-up and shifts 1.0.0 to
the 26th (§7, §3's 0.11.2 section) — since superseded: `v0.12.0` is the 26th
tag and `1.0.0` is the 27th (status at the top).

**Operator validation — `scripts/migration-smoke.mjs` + `docs/MIGRATION.md` (cut
in `v0.11.2`, after the `v0.11.1` cut).** The card's import is one click, but
an operator should be able to prove the import path on this machine's database
before trusting it — without touching the profile or the plugin's real journal.
The two additions make that a repeatable step:
[`scripts/migration-smoke.mjs`](../scripts/migration-smoke.mjs) (ESM, no new
dependency; `--source <path>`, `--month YYYY-MM`, `--record <path>`, `--help`,
defaulting to `DAYFLOW_DB` or the app's database) imports the Dayflow database
**read-only into a temporary journal** created under `mkdtemp` and removed in
`finally`, then reads that journal back through the owned backend
(`buildPanelMonth` / `buildPanelDay`) and prints the import timing, the
per-entity imported counts, the days with data, the card count, and the latest
day's sample, ending in a `MIGRATION SMOKE PASS` or `MIGRATION SMOKE FAIL`
verdict (exit `1` on a failed check, `2` on bad input, a missing source, or a
missing built `lib/`). It **never writes the real owned journal or the profile**,
opens the source read-only, prints no secrets, and its optional `--record` JSON
keeps only counts, timing, version, and the source path — no card titles or
other content.
[`docs/MIGRATION.md`](MIGRATION.md) is the operator guide around it: the
existing-Dayflow replacement order (**run the smoke, then the card's Import
Dayflow history and switch, then Enable cloud analysis; the app can be closed
afterwards**), what the import preserves and skips (read-only source,
additive/idempotent retry, local metadata, text-only analysis), backup and
rollback (owned-journal restore, `source: dayflow` + `capture.enabled: false`),
and troubleshooting (missing source, permissions, disk, long run,
`migration_needed: false` once the owned journal holds activity). Measured by the
lead on the real **190.4 MB** database: **8.5 s** for the import, and the owned
read-back covered **28 days / 418 cards** in the throwaway journal — consistent
with the route's measured 8354 ms and the card's "about 8 seconds".
**Recommended manual check:** as part of the `v0.11.2` release round and again
before `1.0.0`, after `npm run build`, run `node scripts/migration-smoke.mjs`
against the machine's Dayflow database and confirm `MIGRATION SMOKE PASS` with
the expected days/cards before trusting the one-click import on the shipped
profile. The tooling changes no application code path, route, schema, default,
command, tool, skill, or count, and is **cut in `v0.11.2`** with fix 4/4a (the
25th tag): it rode the same untagged band on `main` and this round's follow-up
cut is what makes it installable.

**Acceptance (assertions, not intentions).**

- [ ] The three capture-status fields are additive and side-effect free: a fresh
      profile answers `owned_journal_present: false`, `owned_activity_count: 0`,
      `migration_needed: false` (no Dayflow database); a profile whose configured
      Dayflow database exists with an absent or empty owned journal answers
      `migration_needed: true`; any owned activity, or a missing database, clears
      it; the status read creates no journal file.
- [ ] The migration route is the **21st** route only: `POST
      /api/dayflow/setup/migrate`, no required body, the injected callback called
      once, success answers `{ imported, restart: true }`; a missing callback or
      a profile that cannot persist configuration answers `{ error }` JSON with
      `500` and names the `journal_import` manual path; an unreadable/missing
      source database answers `{ error }` JSON with `503`, writes **no**
      configuration, and creates no owned journal; the route opens no journal
      itself and never touches the profile file.
- [ ] The composition imports first through the shipped read-only idempotent
      importer and then writes the cutover **exactly once**:
      `source: 'owned'`, `dayflow: false`, `capture.enabled: true`, every other
      row key and every other `capture` key preserved; a failed import performs
      **no** `configEditor.edit`.
- [ ] The existing-Dayflow card: visible while `migration_needed` even without
      `first_run` and regardless of analysis configuration; the migration
      title/body/action/pending/success/failure copy as recorded in both
      languages; the capture and analysis actions, the four setup steps, and the
      footnote are withheld in the migration state while the docs links stay; the
      button is disabled during the synchronous import and retryable after a
      failure; a host without the additive field shows no replacement card.
- [ ] After success and the restart the migration state is gone and the **same**
      card shows the existing analysis state (**Finish enabling analysis**,
      **Enable cloud analysis** as the one action) because the import wrote no
      analysis keys; once the analysis action is done the card closes.
- [ ] The panel keeps its single entry point and three views, and no new tab,
      header control, settings page, view, or copy surface is added beyond the
      one card state and its strings; the mount-time opening rule is extended to
      `first_run || migration_needed` (still only the opening view — the
      reader's own switch wins, a failed read keeps month, no preference is
      persisted), reusing the existing capture-status read, so an
      existing-Dayflow profile lands on Journal insights and the card.
- [ ] Budget held: no schema change (**v10**), no command/tool/skill change
      (**5/23/8**), no new dependency or host peer, read defaults unchanged, and
      one `POST` beyond the tagged 20 → **21** (9 `GET` + 12 `POST`) with the
      exact-union assertions moved.
- [ ] Suite green (**631/631** on the feature tree: the two-fix 618 plus 13), with
      `npm run typecheck`, `npm run build`, and `npm run check:package` green.
- [ ] Cut in `v0.11.1`: `package.json` **0.11.1**, the **24th** tag and Release,
      the feature recorded as landed in [`ROADMAP.md`](ROADMAP.md) §1.0.x and
      [`PANEL.md`](PANEL.md) §First-run setup.

### 0.11.1 — install-ready hotfix (cut in the previous release round, the 24th tag)

**One theme:** the install-and-replace experience is one tagged, installable
release. The two post-tag first-run fixes (§0.11.0 post-tag fixes 1–2) and the
existing-Dayflow migration onboarding (§0.11.0 post-tag feature 3) were complete
on `main` but untagged after `v0.11.0`, and the owner's real week has to prove
the *installed* experience — so they are cut together, as the **24th** tag and
GitHub Release, rather than left on `main` or shipped as a separate hotfix on the
0.11.0 line.

**What the tag contains.** The client-only **visibility** fix (the first-run card
survives its own capture action and switches to **Finish enabling analysis**
until analysis is configured), the client-only **reachability** fix (the panel
opens on **Journal insights** when the capture status reports a first run **or**
a pending migration), and the **existing-Dayflow migration onboarding**: three
additive capture-status fields (`owned_journal_present`, `owned_activity_count`,
`migration_needed`), the **21st** host route `POST /api/dayflow/setup/migrate`
(20 → 21, 9 `GET` + 12 `POST`), and the setup card's **Replace the Dayflow app**
/ **Import Dayflow history and switch** state that runs the shipped read-only,
additive/idempotent importer over the app's database (about 8 s on this Mac's
190.4 MB database: 8354 ms measured, 8118 ms earlier) and writes `source: owned`
+ `dayflow: false` + `capture.enabled: true` in one `configEditor` edit. A
failed import writes no configuration and creates no journal, and a retry is
safe. **No schema, command, tool, skill, entry point, privacy default, or
persisted-state change**: schema **v10**, commands/tools/skills **5/23/8**,
`capture.enabled: false` and `analysis.consent: 'none'` still defaults, and
nothing is persisted beyond what the user's own click writes.

**Measured on the cut tree.** **631/631** tests (the two-fix 618 plus the
feature's 13), **21** routes (9 `GET` + 12 `POST`), schema **v10**, with
`npm run typecheck`, `npm run build`, and `npm run check:package` green. The
release gate is the folded 0.10.0 scope's recorded **provider-level real-cloud
smoke PASS** (2026-11-30, from a clean `main` `5e302b3`, endpoint
`api.deepseek.com`, model `deepseek-chat`, `valid: true`, no key); it may be
re-run on the release commit, but the existing record already meets the gate.
**No npm publish**: the registry still answers **404** and this machine is not
logged in, so the cut is an annotated tag and GitHub Release only.

**Tag disposition — cut earlier in the previous release round: the 24th tag and
GitHub Release, Latest until that round's `v0.11.2` cut.** `v0.11.0` (23rd,
`8a45ffa`, tag object `a0b44fb`) was the previous tag and keeps its own fix-free
tree (20 routes, 610 tests, both first-run bugs, no migration card). The tag
order at that cut was
`v0.11.0` (23rd) → **`v0.11.1`** (24th) → `v0.11.2` (25th, the install-ready
follow-up cut later in the same round) → `v1.0.0` (26th); a blocking finding
during the real week on `v0.11.2` would have added `v0.11.3` (26th) and shifted
1.0.0 to the 27th. **Superseded now:** the panel-entry completion `v0.12.0` is
the 26th tag, the real week runs on it, and `1.0.0` is the 27th (28th if a
blocking finding forces `v0.12.1` = 27th) — status at the top. **This tag was
the install-and-replace installable version** — the
`v0.11.2` follow-up (§3's 0.11.2 section) supersedes it as the validation tree,
and 1.0.0 inherits `v0.12.0` without a functional diff.

**Acceptance (assertions, not intentions).**

- [ ] `package.json` **0.11.1**, annotated tag `v0.11.1` (the 24th) and a GitHub
      Release that is Latest; `v0.11.0` remains the previous tag.
- [ ] Suite green at **631/631** on the cut tree, with `npm run typecheck`,
      `npm run build`, and `npm run check:package` green, and CI green on `main`
      at the release commit.
- [ ] Route set **21** (9 `GET` + 12 `POST`) in the exact-union assertion; no
      schema change (**v10**); commands/tools/skills **5/23/8**; no new
      dependency or host peer.
- [ ] Privacy defaults unchanged (`capture.enabled: false`,
      `analysis.consent: 'none'`); the migration writes only on the card's click
      and only the cutover pair plus `capture.enabled`.
- [ ] The release gate holds: the recorded provider-level real-cloud smoke PASS
      (no key, record outside the repository), or a re-run of it on the release
      commit; **no npm publish** (registry 404, no login) and no publish in the
      release script.
- [ ] Docs travel with the tag: this file's `0.11.1` section, ROADMAP's status
      header and §1.0.x, OWNER_DECISIONS' version status, and the
      README/CHANGELOG pair the release lane updates; the real-week record and
      1.0.0 stay out of the tag.

### 0.11.1 post-tag fix 4 — the first-run card is permission-aware (cut in `v0.11.2`)

**One theme:** the setup card does not offer a capture switch that cannot record.
When macOS reports Screen Recording as denied, the card says what is blocked, how
to allow it, and keeps the one setup act that still works — the import.

**The gap, after the `v0.11.1` cut.** The capture status has carried `permission`
(`granted` / `denied` / `unknown`) since the capture status line landed in 0.7.0,
and the capture strip above the card has always shown it, but the setup card
ignored it: **Start native capture**
rendered for any profile whose `capture.enabled` was false. With a **denied**
permission the click still answered `{ enabled: true, restart: true }` — the
write was correct — but macOS gives the recorder no frames, so the panel reported
capture enabled while nothing recorded. The migration state has the same shape
after its restart, because the import's cutover writes `capture.enabled: true`;
the card claimed native capture was on with no recording behind it. In both
paths the user was left to discover the macOS Screen Recording setting on their
own, after an action that looked successful — the setup that exists to remove
hand-edits ended in a dead recording switch.

**The fix (client only).** A pure predicate in `src/client/setup.ts`,
`captureBlockedByPermission(permission)`, answers `permission === 'denied'`.
Only `denied` blocks: `granted` keeps the shipped action, and `unknown` — the host
could not probe the permission — also keeps it rather than hiding a step the user
may already have granted. The insights view passes the capture status' existing
`permission` into the setup card, and when the predicate is true the card:

- takes the warning tone — an amber left accent on the existing card — and shows
  a warning box naming the exact macOS path: allow **DeepSeek Harness** in
  **System Settings → Privacy & Security → Screen Recording**, then reload the
  panel, because until it is allowed native capture cannot record this Mac
  (**Screen Recording is blocked** / **屏幕录制未获授权**);
- renders **Start native capture** **disabled**, labelled **Screen Recording
  permission is off** / **屏幕录制权限未开启**. The button stays on screen so
  the card does not silently lose its step, and its click handler is guarded as
  well, so no `POST /api/dayflow/capture/enable` is sent while blocked;
- in the migration state, keeps **Import Dayflow history and switch** usable,
  because the import reads the Dayflow app's database and never records the
  screen, and the warning adds the note **The import below still works without
  the permission; capture starts once Screen Recording is allowed.** /
  **下面的导入在未授权时仍可用；屏幕录制授权后采集才会开始。** — the import
  still writes `capture.enabled: true`, so the copy says when recording actually
  begins.

After the permission is granted and the panel reloaded, the status reads
`granted` and the shipped action returns; the blocked state is derived on every
render and nothing is persisted for it, so the card needs no dismissal.

**What it does not touch.** No route (still **21**: 9 `GET` + 12 `POST`), no
capture-status field (the `permission` field already existed in the panel
contract and the status read), no schema change (**v10**), no command/tool/skill
change (**5/23/8**), no configuration default (`capture.enabled: false`,
`analysis.consent: 'none'`), no new entry point, tab, view, or copy surface beyond
the card's new strings, and no change to the three setup writes, their bodies, or
the migration's import-then-cutover order. Only `src/client/` (the helper, the
view, the two dictionaries, and the warning styles) and the client tests change.

**Counts on the fixed tree.** The suite moves from **631/631** to **634/634**
(measured: 634 pass / 0 fail) — the helper's truth table (denied blocks; granted
and unknown do not), the migration-not-blocked rule, and the bilingual copy case
are the three new client cases — with **21** routes, schema **v10**,
commands/tools/skills **5/23/8** unchanged, and `npm run typecheck`, `npm run
build`, and `npm run check:package` green. The `v0.11.1` tag's own record is
untouched: that tag was cut before this change and keeps its **631/631** and
**21** routes.

**Tag disposition — cut in `v0.11.2` (that round's 25th tag).** It was a
**client-only fix on `main`, untagged, after the `v0.11.1` cut**, and it is
**not in the `v0.11.1` tag** — that tag was cut before it and its 631/631 /
21-route record stands. It is **not tagged separately**: it rode that round's
**`v0.11.2`** follow-up cut together with fix 4a and the migration tooling
(§3's `0.11.2` section). The plan's `1.0.0` rule — no functional diff from
`v0.11.1` beyond the version bump and docs — is why a `0.11.x` patch was its
natural home, and with the follow-up cut the owner's real week was planned on
the tree that carries this fix. The `v0.11.1` tag keeps its own record; 1.0.0
would then remain
the 26th tag (the 27th only if a blocking finding forces `v0.11.3`) **at that
cut — superseded: `v0.12.0` is the 26th tag and `1.0.0` is the 27th (status at
the top)**.

**Acceptance (assertions, not intentions).**

- [ ] On a first-run card with `permission: 'denied'` and
      `capture.enabled: false`, the card takes the warning tone, names the
      System Settings path and **DeepSeek Harness**, and renders **Start native
      capture** disabled with **Screen Recording permission is off** /
      **屏幕录制权限未开启**; the disabled action sends no
      `POST /api/dayflow/capture/enable`, and the request guard also holds when
      the handler is reached another way.
- [ ] `permission: 'granted'` and `permission: 'unknown'` render the shipped card
      unchanged — the action is enabled with **Start native capture** — so a
      probe shortfall cannot hide a step the user may already have granted.
- [ ] In the migration state (`migration_needed: true`) with a denied
      permission, **Import Dayflow history and switch** stays enabled and runs
      the unchanged migration route and callback, and the warning includes the
      migration note that the import still works and capture starts after the
      permission is allowed; the import's success copy and the same card's
      post-restart analysis state keep their recorded behaviour.
- [ ] The blocked state is derived from the capture status on every render and is
      never persisted: after a reload with `granted` the card shows its shipped
      action without a dismissal, and no view, entry, or stored preference is
      added.
- [ ] Budget held: no route addition (**21**), no capture-status field, no schema
      change (**v10**), no default change (`capture.enabled: false`,
      `analysis.consent: 'none'`), no new dependency or host peer, no new tab,
      header control, settings surface, entry point, or copy surface beyond the
      card's new strings; only `src/client/` and the client tests change.
- [ ] Suite green at **634/634** (631 plus three client cases; measured 634 pass /
      0 fail), with `npm run typecheck`, `npm run build`, and
      `npm run check:package` green; the `v0.11.1` tag's record is unchanged.

### 0.11.1 post-tag fix 4a — the denied warning deep-links to the Screen Recording setting (cut in `v0.11.2`, rides fix 4)

**One theme:** the card that says permission is off also opens the one settings
pane where it can be allowed. Fix 4 names the macOS path; fix 4a makes that path
one click away instead of a sentence to retype.

**What it adds (client only).** The permission-denied warning fix 4 renders gains
one link — **Open System Settings** / **打开系统设置** — a plain anchor inside the
warning that opens the URL scheme
`x-apple.systempreferences:com.apple.preference.security?Privacy_ScreenCapture`
in a new tab (`target="_blank"`, `rel="noreferrer"`), landing on **System
Settings → Privacy & Security → Screen Recording**, the pane the warning names.
The URL is one exported client constant (`SYSTEM_SETTINGS_SCREEN_RECORDING_URL`
in `src/client/setup.ts`), so the warning, its locale pair, and the tests cite a
single string; the existing sentence that names the path and the **DeepSeek
Harness** app stays in place, so a host or browser that does not handle the
`x-apple.` scheme still has the written instructions rather than a dead card —
deliberately no fallback button.

The link appears only in the denied warning — the amber state fix 4 defines for
`permission === 'denied'`; `granted` and `unknown` keep the shipped card with no
link, and the migration state's warning carries it while **Import Dayflow history
and switch** stays usable, because that action never records the screen. The two
locale dictionaries gain the one pair, and the client cases assert the pair is
non-empty in both languages and that the exported constant is the scheme URL.

**What it does not touch.** No route and no fetch: the link is a browser
navigation to a macOS URL scheme, so clicking it sends no request to the host, the
panel route set stays **21** (9 `GET` + 12 `POST`), and no capture-status field,
schema (**v10**), command/tool/skill count (**5/23/8**), default, entry point,
view, or stored preference moves. The disabled **Start native capture** action and
its click guard, the warning copy fix 4 wrote, and the migration import's
behaviour are unchanged; only `src/client/` (the constant, the warning markup, one
locale pair, and a link style inside the warning) and the client tests change.

**Counts on the fixed tree.** Fix 4's record stands as written for the tree it
described (**634/634**, 21 routes, v10). Fix 4a adds **one** client case to the
same `tests/client-format.test.ts` — the constant's exact `x-apple.` value, its
`Privacy_ScreenCapture` pane, and the bilingual label — so the current tree
measures **635/635**, with **21** routes, schema **v10**,
commands/tools/skills **5/23/8**, and `npm run typecheck`, `npm run build`, and
`npm run check:package` green.

**Tag disposition — cut in `v0.11.2` with fix 4; no tag of its own.** Same
post-`v0.11.1`, client-only band: it was untagged on `main`, **not in the
`v0.11.1` tag** (that tag was cut before either change and keeps its 631/631 /
21-route record), and it was **not tagged separately** — it rode that round's
`v0.11.2` follow-up cut with fix 4 and the migration tooling (§3's `0.11.2`
section), which was the tree the owner's real week validated in that plan. With
no blocking finding 1.0.0 was the 26th tag; a week-induced fix would have been
`v0.11.3` (the 27th) — at
that cut; superseded now (the week runs on `v0.12.0` and `1.0.0` is the 27th;
a blocking finding is `v0.12.1`, the 27th, with `1.0.0` then the 28th).

**Acceptance (assertions, not intentions).**

- [ ] With `permission: 'denied'` the warning renders **Open System Settings** /
      **打开系统设置** as an anchor whose `href` is exactly
      `x-apple.systempreferences:com.apple.preference.security?Privacy_ScreenCapture`,
      opened `target="_blank"` with `rel="noreferrer"`; the URL comes from the
      exported client constant rather than an inline literal.
- [ ] The link is present only in the denied warning: `granted` and `unknown`
      render the shipped card with no link, and the migration state's warning
      carries it with **Import Dayflow history and switch** still enabled.
- [ ] No route and no fetch: the route set stays **21** (9 `GET` + 12 `POST`),
      the click issues no request to the host, and no capture-status field,
      schema, default, entry point, view, or persisted state is added.
- [ ] Both dictionaries carry the pair (the client tests assert non-empty EN and
      ZH), and `tests/client-format.test.ts` asserts the constant's scheme URL.
- [ ] Typecheck, build, and `check:package` green at the cut; the `v0.11.1` tag's
      631/631 / 21-route record is untouched.

### 0.11.2 — install-ready follow-up (cut in the previous release round, the 25th tag)

**One theme:** the tag the owner installs for the validation week is the tree
the panel actually shows — the permission-aware first-run card, its Screen
Recording deep link, and the repeatable migration check — not a `v0.11.1` tag
that predates them. The three post-`v0.11.1` changes (fix 4, fix 4a, and feature
3's operator validation) were complete on `main` but untagged; cutting them as
one follow-up release makes the installable tree and the validated tree the same
tree, without moving the `v0.11.1` tag the earlier record describes.

**What the tag contains.** The three changes are recorded in full above and are
not re-described here; the cut is the same content:

- **fix 4 — the permission-aware setup card** (§0.11.1 post-tag fix 4): the card
  reads the capture status' existing `permission` field, and a `denied` Screen
  Recording permission turns it amber, names the exact macOS path and the
  **DeepSeek Harness** app, and renders **Start native capture** disabled and
  labelled **Screen Recording permission is off** / **屏幕录制权限未开启** — with
  the click handler guarded, so no `POST /api/dayflow/capture/enable` is sent
  while blocked. `granted` and `unknown` keep the shipped card (a probe
  shortfall must not hide a grantable step), and the migration state's **Import
  Dayflow history and switch** stays usable because it copies the app's database,
  not the screen.
- **fix 4a — the denied warning deep-links to the Screen Recording pane**
  (§0.11.1 post-tag fix 4a): **Open System Settings** / **打开系统设置** is an
  anchor to the URL scheme
  `x-apple.systempreferences:com.apple.preference.security?Privacy_ScreenCapture`
  (`target="_blank"`, `rel="noreferrer"`, one exported client constant), a
  browser navigation with no route and no fetch; the written path stays for a
  host that does not handle the scheme, so there is deliberately no fallback
  button.
- **migration smoke tooling** (§0.11.0 post-tag feature 3, operator
  validation): [`scripts/migration-smoke.mjs`](../scripts/migration-smoke.mjs)
  imports the Dayflow database **read-only into a temporary journal**
  (`mkdtemp`, removed in `finally`) and reads it back through the owned panel
  builder, printing the import timing, per-entity counts, days with data, card
  count, latest-day sample, and a `MIGRATION SMOKE PASS` / `MIGRATION SMOKE
  FAIL` verdict — without writing the real owned journal or the profile — and
  [`docs/MIGRATION.md`](MIGRATION.md) is the operator page around it (smoke
  first, then the card's import, then analysis; read-only source,
  backup/rollback, idempotent retry, troubleshooting). Measured by the lead on
  the real **190.4 MB** database: **8.5 s** for the import, **28 days / 418
  cards** read back in the throwaway journal.

**What it does not touch.** No application code path, route, schema, default,
command, tool, skill, entry point, view, or persisted state moves: fix 4 and fix
4a are **client-only** (the route set stays **21**, 9 `GET` + 12 `POST`; no
capture-status field is added — `permission` already existed; schema **v10**;
commands/tools/skills **5/23/8**), and the tooling adds script and docs only — it
changes no application code path at all. The privacy defaults do not move
(`capture.enabled: false`, `analysis.consent: 'none'`), and the blocked
permission state is derived on every render, never persisted, so no dismissal is
needed and no stored state is added.

**Measured on the cut tree.** **635/635** tests green (the `v0.11.1` cut's 631
plus fix 4's three client cases and fix 4a's one), **21** panel routes (9 `GET` +
12 `POST`), schema **v10**, commands/tools/skills **5/23/8**, with
`npm run typecheck`, `npm run build`, and `npm run check:package` green. The
release gate is unchanged: the folded 0.10.0 scope's recorded **provider-level
real-cloud smoke PASS** (2026-11-30, endpoint `api.deepseek.com`, model
`deepseek-chat`, `valid: true`, no key), which may be re-run on the release
commit. **No npm publish**: the registry still answers **404** and this machine
is not logged in, so the cut is an annotated tag and GitHub Release only.

**Tag disposition — cut in the previous release round: the 25th tag and GitHub
Release, Latest until the `v0.12.0` cut.** The tag order at that cut was
`v0.11.0` (23rd) → `v0.11.1` (24th) → **`v0.11.2`** (25th) → `v1.0.0` (26th).
Fix 4, fix 4a, and the tooling sat on
`main`, untagged, after the `v0.11.1` cut; they are **not tagged separately** —
they ride this one cut — and the `v0.11.1` tag keeps its own **631/631** /
21-route record. **The owner's real week ran on `v0.11.2` in this cut's plan**:
it was the install-and-replace installable version and the tree 1.0.0 would
inherit. Only a blocking finding during the week would add `v0.11.3` (the
26th tag) and shift 1.0.0 to the 27th; with no blocking finding, 1.0.0 would
follow a PASS as the **26th** tag. **Superseded by the `v0.12.0` cut (status at
the top):** the week runs on the `v0.12.0` tree, `1.0.0` is the 27th, and a
blocking finding is `v0.12.1` (27th) with `1.0.0` then the 28th.

**Acceptance (assertions, not intentions).**

- [ ] `package.json` **0.11.2**, annotated tag `v0.11.2` (the 25th) and a GitHub
      Release that is Latest; `v0.11.1` remains the previous tag.
- [ ] Suite green at **635/635** on the cut tree, with `npm run typecheck`,
      `npm run build`, and `npm run check:package` green.
- [ ] Route set **21** (9 `GET` + 12 `POST`) in the exact-union assertion; no
      schema change (**v10**); commands/tools/skills **5/23/8**; no new
      dependency or host peer.
- [ ] Privacy defaults unchanged (`capture.enabled: false`,
      `analysis.consent: 'none'`); fix 4/4a add no route, no capture-status
      field, no default, and no persisted blocked state, and the tooling writes
      neither the real owned journal nor the profile.
- [ ] The `v0.11.1` tag's record is untouched (631/631 tests, 21 routes); the
      `v0.11.2` cut re-measures and records its own counts.
- [ ] The release gate holds: the recorded provider-level real-cloud smoke PASS
      (no key, record outside the repository), or a re-run of it on the release
      commit; **no npm publish** (registry 404, no login) and no publish in the
      release script.
- [ ] Docs travel with the tag: this file's `0.11.2` section, ROADMAP's status
      header and §1.0.x, OWNER_DECISIONS' version status, and the
      README/CHANGELOG pair the release lane updates; the real-week record and
      1.0.0 stay out of the tag.

### 0.12.0's real week — real-capture validation and close-out (a 1.0.0 prerequisite, run on the tagged `v0.12.0`)

**Superseded (status above):** this section is the executed record of the round
that planned the week on the tagged `v0.12.0` tree. The current gate is the week
on the tagged `v0.14.0` tree, and `1.0.0` is the 29th tag (the 30th if a blocking
finding forces `v0.14.1` = 29th); the `v0.12.0` counts and tag numbers below are
that cut's and are kept as history.

**One theme:** the owner's real week **on the tagged `v0.12.0` panel-entry
completion tree** proves the flipped default records and reads without the app and
without losing a row, on the same tree the panel installs (the permission-aware
card included, plus the four panel entries: goal setting, the Settings view,
card review/edit, and frame storage). This is not a patch of its own — it is the
**validation activity on the tag** cut above; a blocking finding would add
`v0.12.1` (the 27th tag) and a re-validated window, shifting `1.0.0` to the 28th.

**The operator manual and the gate.** The week is run from
[`REAL_WEEK.md`](REAL_WEEK.md): prerequisites and backups, the Day 0
migration/analysis switch, the Day 1–7 daily check table, the restart and
data-integrity evidence, the rollback drill, and the owner sign-off. **Its
completion — "REAL_WEEK.md completed on the `v0.12.0` tree with 7 PASS days" —
is the 1.0.0 gate.** It is a manual record; the fixture rehearsal, the migration
smoke, and CI prove the code paths and are not a substitute for it.

**Week setup (recorded before it starts).** One profile, named in the record —
the profile the owner keeps, or a copy of it. Two routes are valid and the record
must say which one ran (§4 Q4 requires the technique to be named):

- **Migration (the existing-Dayflow replacement; [`REAL_WEEK.md`](REAL_WEEK.md)
  §2 walks it).** The profile sees the real Dayflow database and the owned
  journal holds no activity, so the panel reports `migration_needed` and offers
  **Import Dayflow history and switch**; the one click imports read-only,
  additively, and writes the cutover pair (`source: owned`, `dayflow: false`,
  `capture.enabled: true`). The analysis step follows on the same card.
- **Fresh first run.** The **Dayflow database is absent from that profile's
  point of view**: either `databasePath` pointed at a path that does not exist
  (the non-destructive way to say "no Dayflow database" on a machine that has
  one) or the app's support directory moved aside with a backup; never deleted.
  The source is left unwritten so the new rule selects `owned` — that selection
  is the thing being validated on this route.

Either way the week runs **on the tagged `v0.12.0` build** (package **0.12.0**,
**757/757** tests, **26** unique paths / **27** method entries — not on untagged
`main`), with
`capture.enabled: true` after the switch, Screen Recording granted,
`analysis.consent` and an explicit provider/model pair (the folded 0.10.0 named
list is enough; D2 option A), `automation.enabled: true`, and the **Dayflow app
quit for the week** so the source database can be shown unchanged. If the first
run is denied the permission, the card's amber warning and the **Open System
Settings** link are the walkthrough's first state; granting it and reloading
returns the shipped action (fix 4/4a), and the walkthrough records that round
trip.

**The week.** Seven consecutive Dayflow days (04:00–04:00), recorded in
[`REAL_WEEK.md`](REAL_WEEK.md)'s daily table: the per-day frame count,
`analysis_jobs` by status, the `activities`/`observations` growth, the previous
day's close (standup + day reflection), the Monday week close and its one
`briefs` row, the call/token ledger, all four panel views, and the plugin log.
Then **at least two host restarts** (including one across a display sleep/lock
and one mid-day) with every count compared before and after, a pause/resume round
trip, the data-integrity comparison against the Day 0 backup, and the rollback
drill. Record the walkthrough step by step — install, permission, card,
switches, the moment the panel says `source: owned` — and the negative checks: a
default profile still records nothing, and an existing Dayflow profile is still
not converted without the click.

**Acceptance.**

- [ ] **The gate itself:** [`REAL_WEEK.md`](REAL_WEEK.md) is **completed on the
      `v0.12.0` tree with 7 PASS days** — the Day 0 switch recorded, the Day 1–7
      verdicts all PASS, at least two restarts with zero loss, the integrity
      comparison and the rollback drill done, and the §7 sign-off filled with
      **GO**. A FAIL day is a blocking finding and 1.0.0 is not cut.
- [ ] [`NATIVE_PORT.md`](NATIVE_PORT.md) §8 Phase 4: a fresh profile with the
      database absent and Dayflow closed goes install → permission → capture →
      a day in the panel → next morning the standup, reflection, and review
      queue are populated with no agent turn; the first weekly close lands when
      the window crosses a Monday 04:00.
- [ ] **Zero data loss**: every recorded count identical across each restart,
      no duplicated rows, no fabricated rows, and the restart delta in
      [`REAL_WEEK.md`](REAL_WEEK.md) §4 is zero. Any
      loss is a **blocking finding**, not a note, and 1.0.0 is not cut.
- [ ] Frame retention behaves as configured (`keepFramesDays: 0` releases frames
      after analysis); permission revocation stops capture and the status line
      says why; the analysis call count stays inside the daily caps.
- [ ] The existing Dayflow profile on the same Mac remains on `source: dayflow`
      with byte-identical reads; the migration path (`journal_import` +
      `source: owned`, and the panel's migration card cut in `v0.11.1`) is
      exercised once and recorded in
      [`RUNBOOK.md`](RUNBOOK.md).
- [ ] The week's record is [`REAL_WEEK.md`](REAL_WEEK.md) §7 (the Day 0 and
      Day 1–7 verdict rows plus the sign-off block), and its summary row
      (operator, macOS, permission, frames, cards, standup, brief, reflection,
      proposals, restart loss, verdict) is copied into
      [`CUTOVER_REHEARSAL.md`](CUTOVER_REHEARSAL.md) §6 as the real-profile row
      with its deviations paragraph; the record and the 1.0.0 release copy travel
      with the 1.0.0 cut (README pair, RUNBOOK, NATIVE_PORT, ROADMAP §1.0.x,
      CHANGELOG, this file — the fix, deep-link, migration, and tooling docs
      already travelled with `v0.11.2` in the previous round).
- [ ] **Code freeze at the tag:** the week runs on the tagged `v0.12.0` build
      and no behavioural change lands after the week starts. A blocking defect
      found during the week is fixed **before** the PASS is recorded — it
      becomes `v0.12.1` (the 27th tag, with 1.0.0 then the 28th) and the
      affected window is re-validated; after PASS only docs, the record, and the
      1.0.0 release change. **No npm publish.**

### 1.0.0 — the replacement release

**One theme:** the first release whose fresh-install story is "the plugin owns
the journal, the Dayflow app is optional". It is a **release patch**, not a
feature patch: the flip landed in `v0.11.0` (cut in the previous release round) and the
panel-entry completion **`v0.12.0`** (26th) is what the owner's real week
validates.

**Preconditions (all required).**

1. `v0.11.0` (23rd), the install-ready `v0.11.1` (24th), the install-ready
   follow-up `v0.11.2` (25th), and the panel-entry completion `v0.12.0` (26th)
   are tagged with GitHub Releases (or, if the week forced it, `v0.12.1` = the
   27th replaces `v0.12.0` as the validated tag).
2. **"REAL_WEEK.md completed on the `v0.12.0` tree with 7 PASS days"**
   ([`REAL_WEEK.md`](REAL_WEEK.md) §7 sign-off: GO) with zero restart loss and
   no blocking finding; the first-run/migration walkthrough — including the
   permission-denied card and its **Open System Settings** link — is recorded.
   A FAIL day, a lost or duplicated row, or an integrity failure is a NO-GO:
   `v0.12.1` and a re-validated window, never 1.0.0.
3. The release copy states the honest scope: **text-only** analysis (D11 open),
   capture **opt-in**, runs inside the DSH host, Dayflow optional and imported
   explicitly (the panel card is the explicit one-click path; no automatic
   conversion); no npm install instructions while the registry answers 404.
4. All counts re-measured at the cut: tests (**757** on the validated tree),
   schema **v10**, **26** unique paths / **27** method entries
   (eleven `GET` + sixteen `POST`; both first-run setup actions, the migration
   `POST`, and the four panel entries included), commands **5**, tools **23**,
   skills **8**, no new host peer;
   suite, typecheck, build, `check:package`, and CI green.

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

- [ ] Every assertion of the 0.11.0, 0.11.1, 0.11.2, and `0.12.0` sections above
      holds on the cut tree, and the real-week record is linked from the release.
- [ ] The 1.0.0 release notes and README do **not** overclaim: no pixels, no
      resident menu-bar app, no automatic conversion of existing Dayflow
      profiles.
- [ ] No functional diff between `v0.12.0` and `v1.0.0` beyond the version bump
      and docs; anything else means another 0.12.x patch first.
- [ ] `v1.0.0` becomes the **27th** tag and Release if the trail is
      `v0.11.0` (23rd), `v0.11.1` (24th), `v0.11.2` (25th), and `v0.12.0`
      (26th) in order (0.10.0 is folded into 0.11.0 and never tagged; if the
      week forced `v0.12.1` = 27th, that tag is the validated one and
      `v1.0.0` is the 28th); the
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
database?** **On a profile whose route is named in the record**, because the
default database path is user-level and a "fresh profile" alone still sees it —
the rule would correctly select `dayflow` and the week would validate nothing
new. Two routes are valid and [`REAL_WEEK.md`](REAL_WEEK.md) §1.4 carries both:

- **Migration:** the profile the owner keeps sees the real Dayflow database with
  an empty owned journal, so the panel reports `migration_needed` and its
  **Import Dayflow history and switch** card performs the read-only, additive
  import and the cutover pair. This is the existing-user replacement the owner's
  goal is about, and the week records the import (rows, elapsed, the `source` /
  `owned_journal_present` / `migration_needed` / `owned_activity_count` status
  fields before and after).
- **Fresh first run:** make the database absent explicitly — point that profile's
  `databasePath` at a non-existent path (non-destructive), or move the app's
  support directory aside with a backup (never delete) — and the profile reports
  `first_run`; that route makes the "missing `databasePath` flips to owned when
  capture is on" edge an intended part of the rule rather than a surprise: the
  panel's `source` and `dayflow_database_present` fields make the selection
  visible, and a profile that points at a typo'd path sees
  `dayflow_database_present: false` while capture is on.

Either way the record names the profile and the technique, the Dayflow app is
quit for the week so the source database can be shown unchanged, and the negative
check — an existing Dayflow profile on `source: dayflow` is not converted without
the click — is recorded too.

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

**Revised after the tag — feature 3 makes the budget 21.** The existing-Dayflow
user needed a third single-purpose act the first-run surface did not cover:
import the app's history into the owned journal and switch the read backend in
one click. It gets **one route** — `POST /api/dayflow/setup/migrate`, the
**21st** (9 `GET` + 12 `POST`) — and **one write of its own act**, the cutover
pair `source: owned` / `dayflow: false` plus `capture.enabled: true`, through the
same composition-injected `configEditor`; the route itself neither imports nor
edits, the import is the shipped read-only idempotent importer, and the analysis
consent stays the card's second action (the migration never writes it). The
rejected alternatives stay rejected: no general settings route, no migration
job/queue or polling surface (the one-time import is synchronous like the panel's
other writes, measured ~8 s on the real 190 MB database), and no automatic
conversion — the click is the act, and a user who does not click keeps reading
Dayflow. The per-act limit still holds: this act's fields are the source pair and
the capture switch, nothing else.

**Q7 — is `first_run` persisted (a dismissal flag) or derived?** **Derived.**
It is a pure function of three facts — capture off, no Dayflow database, no
owned journal — so there is no onboarding table, no schema step, and no "mark as
read" write. The setup button makes the derivation do its job: once capture is
enabled (by the button or by a profile edit) and the plugin restarts, the card
disappears without anyone recording a dismissal; if the user turns capture off
later, the journal exists, so it does not return. The button's own click is the
only record the action leaves — `capture.enabled: true` in the profile patch —
and there is no second state to keep in sync.

**Revised after the tag — feature 3's migration signal is derived too.**
`migration_needed` is a pure function of two read-only facts — the configured
Dayflow database exists, and the owned journal holds no activity — so there is
still no onboarding table, no dismissal write, and no persisted migration state.
The one click fills the owned journal and writes the cutover; on the next status
read the signal is false and the card moves to its analysis state. A user who
stays on Dayflow simply does not click: nothing is converted, and no prompt
returns once the owned journal holds rows.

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
   explicit; and the post-tag migration card (feature 3) only ever runs on the
   user's click — no build, start, or status read imports or switches anything.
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
12. **The route count drifts from the test.** The exact-union test made 20 a
    hard assertion at the tag and makes **21** one after feature 3, so a route
    added or removed without moving the test is red. Mitigation: the count, the
    union test, [`PANEL.md`](PANEL.md)'s route list, and the ROADMAP budget move
    together in each patch; the cut re-measures and records the count.
13. **The one-time import blocks a panel request.** `POST
    /api/dayflow/setup/migrate` runs the import synchronously, measured at
    **8354 ms** (an earlier run 8118 ms) on the real 190.4 MB database, so the
    card's button sits pending for seconds and a much larger or slower database
    could strain the host fetch's patience. Mitigation: the import was measured
    on the exact real database this feature targets; it is a one-time act with a
    disabled pending button; it is local SQLite read plus local write with no
    network; a failure leaves no config written and a retry is safe (idempotent
    import); a job/queue or polling surface is the recorded later option if a
    real database outgrows the comfort window, not part of this feature.
14. **A config write that fails after a completed import** clears the migration
    signal without the profile having moved: the rows are in the owned journal,
    `migration_needed` is false on the next read, and after a reload the card
    will not offer the import again. Mitigation: the route answers `{ error }`
    with the config-save reason, the in-session card keeps its retry button
    (the import is idempotent), the manual finish is `source: owned` plus
    `capture.enabled: true` (the same profile edit the bridge error names), and
    the migration is additive — nothing is lost or duplicated; a stronger guard
    (derive the signal from the read source as well) is a possible later change,
    recorded rather than hidden.

## 6. Definition of Done, every patch

- One theme; the declared file scope only; no unrelated refactor rides along.
- **Current tree (`v0.12.0`, the 26th tag):** re-measured **757** tests, **26**
  unique host Fetch paths / **27** method entries, schema **v10**, 5 commands /
  23 tools / 8 skills, typecheck/build/`check:package` green.
- Suite green at the measured baseline or above (0.11.0's mechanics measured
  **595** at `d52c451`; the capture setup action took it to **601**, the
  analysis setup action to **610**, the two post-tag first-run fixes to **618**,
  the post-tag migration feature to **631**, and the install-ready follow-up to
  **635** (fix 4 and fix 4a) — none is removed or weakened), `npm run
  typecheck`, `npm run build`, and `npm run check:package` green; CI green on
  `main`.
- Budgets held unless the patch's own section says otherwise: schema **v10**,
  routes **21** on the tagged `v0.11.1` and `v0.11.2` (the 24th and 25th; 20 at
  the tagged `v0.11.0`, whose two first-run setup actions are its two `POST`s,
  and feature 3's migration `POST` is the 21st; fix 4/4a add none), commands
  **5**, tools **23**, skills **8**, no new dependency or host peer, no secret
  in the tree or in docs.
- Privacy defaults unchanged: `capture.enabled: false`, `analysis.consent:
  'none'`; the setup actions write only `capture.enabled`, the `analysis`
  block's `consent`/pair/`models: []`, and — for the migration act only — the
  cutover pair `source: owned` / `dayflow: false` plus `capture.enabled`, each
  when the user clicks it, and no cutover patch calls a model itself.
- Docs travel with the tag (README pair, CONFIGURATION, ARCHITECTURE, PANEL,
  NATIVE_PORT, RUNBOOK, CHANGELOG, ROADMAP §1.0.x, this file); the counts in
  them are re-measured, not copied. The three post-tag changes (fixes 1–2 and
  feature 3) are recorded in this file, ROADMAP §1.0.x, and PANEL's first-run
  and route sections, and **travel with the `v0.11.1` cut** (the README pair and
  CHANGELOG included); the post-`v0.11.1` changes (fixes 4/4a and the migration
  tooling) **travel with the `v0.11.2` cut**, with the README pair, CHANGELOG,
  and [`MIGRATION.md`](MIGRATION.md) included; the real-week record rides the
  later 1.0.0 cut.
- An annotated tag and GitHub Release per patch; npm publish only as a separate
  owner-confirmed step. A defective tag is corrected by a forward patch, never
  by moving it.

## 7. Tag order, the 0.10.0 fold, and rollback

**Tag order.** The recorded fold stands: **0.10.0 is never tagged; its
scope (cloud analysis + named `analysis.models` list + provider setup) ships in
`v0.11.0` together with the cutover mechanics.** The actual trail is
`v0.11.0` (23rd), `v0.11.1` (24th), `v0.11.2` (25th), **`v0.12.0` (26th)**,
`v1.0.0` (27th; 28th if a blocking finding forces `v0.12.1` = 27th), on
top of the 22-tag trail (`v0.9.2` was Latest; `v0.11.0` was Latest after its
cut; `v0.11.1` was Latest until the `v0.11.2` cut; `v0.11.2` was Latest until
this round's `v0.12.0` cut, which is Latest).
The 0.10.0 hard gate — one recorded provider-level
real-cloud smoke PASS — is met by the 2026-11-30 record (no key; summary in the
status block and [`PATCH_PLAN_0.10.md`](PATCH_PLAN_0.10.md) §3.9), so the folded
release ships with the gate green. The alternative (cut `v0.10.0` first) is
closed: the fold keeps the analysis work and the cutover in one reviewable
release and avoids two cuts of a tree that was already tested together.
**The post-tag fixes 1–2 and feature 3 were cut in `v0.11.1`** — the 24th tag —
and **the post-`v0.11.1` fixes 4/4a and the migration tooling were cut in
`v0.11.2`** — the 25th tag, that round's install-ready follow-up — and the
panel-entry line closed at **`v0.12.0`** (the 26th tag, this round's single
release) — so the order
`v0.11.0` (23rd) → `v0.11.1` (24th) → `v0.11.2` (25th) → `v0.12.0` (26th) →
`v1.0.0` (27th)
stands; the owner's real week runs on `v0.12.0`, and only a blocking finding
during it adds `v0.12.1` (the 27th tag), shifting `v1.0.0` to the 28th. The
separate-hotfix alternatives are closed by these cuts.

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
- **Post-tag fixes 1–2 and feature 3** revert cleanly and change no stored data
  beyond what their own act wrote. Reverting feature 3 removes the 21st route and
  the migration card; the imported rows stay in the owned journal (the importer
  never deletes and never touches the Dayflow file), and a user who wants to
  return to the app sets `source: dayflow` (with the database present) or removes
  the written selector pair; `capture.enabled: false` stops recording and
  `analysis.consent: none` stops analysis, as above. Re-running the import after
  a revert is idempotent, so a return and a later retry never duplicate rows.
- **0.11.1** — the install-ready tag, revertible like its parts: a normal revert
  to `v0.11.0` restores the two first-run bugs and removes the migration card
  and the 21st route; the imported rows stay in the owned journal (the importer
  never deletes and never touches the Dayflow file), the written cutover pair
  can be removed or overridden with `source: dayflow` while the database
  exists, and `capture.enabled: false` / `analysis.consent: none` stop recording
  and analysis, as above. No schema moved, so an older build reads the same
  journal.
- **Post-`v0.11.1` fixes 4/4a and the migration tooling** revert cleanly: the
  permission-aware card, its deep link, and the smoke script/operator page touch
  no stored data, no configuration, no schema, and no route, so a revert leaves
  every journal and profile byte-identical; the blocked state is derived, never
  persisted, so there is no state to unset.
- **The real week on `v0.12.0`** — the week is a record, not a migration
  ([`REAL_WEEK.md`](REAL_WEEK.md) is the manual and the sign-off); a
  failure stops 1.0.0, produces a fix patch (`v0.12.1`), and re-validates.
  The record names the profile, so the week's data is identified: a copy or
  throwaway profile can be deleted after the week, while the kept profile's owned
  journal stays — it is the user's data and a rollback to `source: dayflow` only
  hides it. The Dayflow app database is never deleted or modified by the week,
  and the record's backups (§1.3 of the manual) are taken before any click.
- **1.0.0** — immutable once tagged; a defect is fixed forward in 1.0.1. A user
  rollback is `source: dayflow` with the app database present, or
  `capture.enabled: false` alone to stop recording while keeping the owned
  journal readable; the plugin never deletes journal data on uninstall or on a
  source change.

## 8. What this line does not do

- **No image admission** (D11): no pixels, no attachment peer, no
  `includeImages`, no `privacy_apps` list, no vision pair. D11 stays open.
- **No general settings write.** The panel's three writes are the setup acts,
  one per act and each in its own field(s), all through the composition's
  `configEditor`: `POST /api/dayflow/capture/enable` (`capture.enabled` only),
  `POST /api/dayflow/analysis/setup` (`analysis.consent` plus a provider/model
  pair with `models: []`), and — post-tag feature 3 —
  `POST /api/dayflow/setup/migrate` (the cutover pair `source: owned` /
  `dayflow: false` plus `capture.enabled`, after the import it runs); a `local`
  consent, a specific pair or named `analysis.models` entry,
  `analysis.localProviders`, `capture.pauseApps`, and `databasePath` stay profile
  edits, and there is no settings page, no read-only `GET` setup route, and no
  persisted first-run or migration state.
- **No automatic migration.** An existing Dayflow profile is never converted by
  a build, by a first start, or by the status read: the import runs only on the
  migration card's click, the app's database is opened read-only and left
  untouched, its sensitive tables are skipped, and a user who does not click
  keeps reading the app's data. The one click imports and switches; it is still
  explicit.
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
- [`PANEL.md`](PANEL.md) — the panel's route list (**26** unique paths / **27**
  method entries: eleven `GET` and sixteen `POST` on the `v0.12.0` tree; the
  previous tags' 21- and 22-route records stay historical), the first-run setup
  section with all three states and
  their actions — the two 0.11.0 setup actions and the `v0.11.1` migration
  action — and each button's copy and failure behaviour.
- [`REAL_WEEK.md`](REAL_WEEK.md) — the seven-day owner-facing manual and sign-off
  for the tagged `v0.12.0` tree: prerequisites and backups, the Day 0
  migration/analysis switch, the Day 1–7 daily checks, the restart and
  data-integrity evidence, the rollback drill, and the 1.0.0 go/no-go. Its
  completion — **"REAL_WEEK.md completed on the `v0.12.0` tree with 7 PASS
  days"** — is the 1.0.0 gate.
- [`CUTOVER_REHEARSAL.md`](CUTOVER_REHEARSAL.md) — the fixture chain (20/20) and
  its historical `v0.8.4` baseline; the `v0.12.0` week's summary row is copied
  into its real-profile row, while the week's day-by-day record lives in
  REAL_WEEK.md.
- [`MIGRATION.md`](MIGRATION.md) — the existing-Dayflow operator page shipped
  with the `v0.11.2` cut: run the smoke, then the card's import, then analysis;
  read-only source, backup/rollback, and troubleshooting.
- [`PATCH_PLAN_0.12.md`](PATCH_PLAN_0.12.md) — the 0.12.x line's execution plan
  and executed record: the four panel-entry patches folded into `v0.12.0` (the
  26th tag), with the fold rationale, the counts (757/757 tests, 26 paths / 27
  method entries), and the release commit `446fcf5`.
- [`PATCH_PLAN_0.8.md`](PATCH_PLAN_0.8.md) §0.8.3 — the deferred cutover slot's
  original scope, kept as history; the composition-time placement it sketched is
  superseded by §4's single rule in config resolution (one rule for every
  caller, with a pure helper for the three-input decision where practical and
  one existence check).
- [`PATCH_PLAN_0.10.md`](PATCH_PLAN_0.10.md) — the folded 0.10.x line (folded
  into `v0.11.0`, never tagged) and the publish preconditions.
- [`RUNBOOK.md`](RUNBOOK.md) — the operator manual the `v0.12.0` real week
  exercises and extends; its Dayflow→owned conversion section is the manual path
  the migration card's `bridge_error` names, and its travel updates (route
  count, migration, the smoke check) rode the `v0.11.1`/`v0.11.2` cuts and the
  `v0.12.0` cut.
- [`PUBLISH_PLAN.md`](PUBLISH_PLAN.md) — the separate publication step 1.0.0
  may or may not take.
