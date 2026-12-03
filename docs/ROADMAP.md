# Roadmap: from a Dayflow reader to a personal agent memory

> Status: **`v0.15.0` — cut in the 2026-12-03 release round, the 29th tag and
> GitHub Release, and Latest from the cut.** It is the
> **direct-analysis-endpoint release**: on top of `v0.14.0`'s own native video
> recording, `v0.13.0`'s read-only card Quick look, and `v0.12.0`'s panel-entry
> completion (day-goal editing, the Settings view, card review/edit, and storage
> management), analysis can now call an **OpenAI-compatible endpoint the owner
> chooses** — supplier/reseller presets (DeepSeek, 智谱 GLM, Kimi, OpenRouter,
> and a custom endpoint), an optional `analysis.endpoint` block
> (`baseUrl`/`model`/`label`, three new keys), and the API key stored **only** in
> the **host credential seam** under `DAYFLOW_ANALYSIS_API_KEY` — instead of
> requiring a matching DSH provider route in the profile, with test-before-save,
> a masked echo, and an explicit host-pair fallback when the endpoint is
> cleared. The direct request carries the same prompt text and nothing else, so
> analysis stays **text-only** and **D11 stays open**. The tag order is
> **`v0.11.0` (23rd), `v0.11.1` (24th), `v0.11.2` (25th), `v0.12.0` (26th),
> `v0.13.0` (27th), `v0.14.0` (28th), `v0.15.0` (29th)** — there is no
> `v0.10.0`. **The validation tree is the tagged `v0.15.0`** — the `v0.12.0`,
> `v0.13.0`, and `v0.14.0` assignments were superseded before any validated week
> was claimed, so no validated day is lost; if a window was in fact started, the
> 7 PASS days are re-run on `v0.15.0`. With no blocking finding **`v1.0.0` is
> planned as the 30th** tag (**31st** if a blocking finding during the week
> forces **`v0.15.1`**, the 30th); the trail is **29 tags / 29 GitHub Releases**,
> `v0.14.0` (28th) is the **previous tag** and `v0.13.0` (27th) the one before
> it, and **`v0.15.0` is Latest**. The tagged tree re-measures **938/938** tests
> and **29 unique paths / 31 method entries** (14 `GET` + 17 `POST`), schema
> **v10**, **5/23/8** commands/tools/skills, and one panel entry with four views;
> `typecheck`, `build`, and `check:package` are green (`check-package: ok · 180
> files · 3.00 MB packed`), CI is green on `main` and on the tag, the tree is
> clean, and npm still answers **404**. **No future tag is pre-written:**
> `v0.15.1` is the blocking contingency and `v1.0.0` is the release after the
> week.
>
> **2026-12-03 — release revision: the `0.15.x` direct-analysis-endpoint line is
> implemented and cut as `v0.15.0`, the 29th tag and GitHub Release Latest**
> (§0.15.x; plan [`PATCH_PLAN_0.15.md`](PATCH_PLAN_0.15.md)). The implementation
> commit **`dad6810`** (`feat(analysis): call a chosen OpenAI-compatible endpoint
> with a stored API key`) delivered the two host modules
> (`analyse/endpoint.ts`, `analyse/direct.ts`), the optional
> `analysis.endpoint` block (base URL/model/label, three keys), the
> `DAYFLOW_ANALYSIS_API_KEY` credential reference in the host credential seam,
> the one-token test-before-save probe, the one new
> `GET`/`POST /api/dayflow/analysis/endpoint` route (**28 / 29 → 29 / 31**),
> the analyser selection with its explicit host fallback and additive status
> fields, the consent/locality/URL rules, and the Settings card; the release
> commit **`524de10`** (`chore(release): 0.15.0`) carries the version bump and
> the docs sweep. The tagged tree measures **938/938** tests, **29 / 31** routes,
> schema **v10**, and **5 / 23 / 8**; `typecheck`, `build`, and `check:package`
> are green, CI is green on `main` and on the tag, the tree is clean, and npm
> still answers **404** with **P1**/**P2** missing, so nothing is published.
> **The owner's real week now runs on the tagged `v0.15.0` tree**, then
> **`v1.0.0` is the 30th tag** (**31st** with a blocking `v0.15.1`, the 30th).
> The line **supersedes** the earlier recorded D2 option-C recommendation ("do
> not build a plugin endpoint") while **preserving** the key-safety rule in
> substance: the plugin still stores or echoes no key — the host credential
> provider owns the value — and the direct request stays text-only, so D11 is
> not reopened.
>
> **2026-12-03 — planning revision (no implementation, no cut): the `0.15.x`
> direct-analysis-endpoint line opens** (§0.15.x; plan
> [`PATCH_PLAN_0.15.md`](PATCH_PLAN_0.15.md)). The owner required that analysis
> can choose a **supplier/reseller preset** and use an **API key directly**,
> migrated from the mature `dsh-paper-reader` translation-endpoint settings
> (DeepSeek/智谱 GLM/Kimi/OpenRouter/custom presets, `baseUrl`/`model`/key, a
> masked echo, and test-before-save). The line is planned as **`v0.15.0`, the
> 29th tag**: a plugin-owned OpenAI-compatible `POST {baseUrl}/chat/completions`
> analyser, the key stored **only** in the host credential seam
> (`DAYFLOW_ANALYSIS_API_KEY`; `describe()` masked, resolved per call, never
> echoed), `analysis.endpoint` (`baseUrl`/`model`/`label`) written through the
> config editor, one `GET`/`POST /api/dayflow/analysis/endpoint` route
> (**28 / 29 → 29 / 31**, §0.15.x), the consent/locality/URL rules, and a
> Settings card. It was **not implemented and not cut at this revision**, and
> it **supersedes**
> the earlier recorded "do not build a plugin endpoint" recommendation (D2
> option C) while **preserving** the key-safety rule in substance: the plugin
> still stores or echoes no key — the host credential provider owns the value.
> The real week moves to the tagged `v0.15.0` tree and **`v1.0.0`
> becomes the 30th tag** (**31st** with a blocking `v0.15.1`, the 30th); npm
> still answers **404** with **P1**/**P2** missing, so nothing is published.
> **Superseded on 2026-12-03 by the release revision above:** the line is
> implemented (`dad6810`) and **cut as `v0.15.0`, the 29th tag and Latest**, the
> real week runs on the tagged tree, and `v1.0.0` is the 30th tag (31st with a
> blocking `v0.15.1`, the 30th).
>
> **The `v0.13.0` cut record (the tag before the previous one).** The cut was the lead's
> release: package version **0.13.0**, release commit **`994b548`**
> (`chore(release): 0.13.0`), annotated tag **`v0.13.0`** (tag object
> **`8ea6c4f3ff21b65698a52757d69d1734ea925290`** → `994b548`), GitHub Release
> **Latest until the `v0.14.0` cut**, cut 2026-12-01; the trail was then **27
> tags / 27 GitHub Releases**, with `v0.12.0` (26th) the previous tag behind it. The quick-look implementation is
> **`0ce189c`** (`feat(day): look back at a card's recording in place`), its
> docs round **`28fea4d`** (`docs: record the card quick look and plan the
> 0.13.0 cut`), and the release commit adds the version bump and the release
> docs. The tagged tree carries **799/799** tests and **28 unique panel paths /
> 29 method entries** (13 `GET` + 16 `POST`) against `v0.12.0`'s **757/757**
> and **26 / 27** (11 + 16), with schema **v10**, 5/23/8 commands/tools/skills,
> and one panel entry with four views unchanged; `typecheck`, `build`, and
> `check:package` are green and CI is green on `main` and on the tag. Because
> the week validates the installed replacement and the replacement's daily
> review includes the app's own media look-back, **the real week was assigned at
> that cut to the tagged `v0.13.0` tree**; the earlier `v0.12.0` and `v0.11.2`
> assignments were superseded **before any week ran**, so no validated days are
> lost, and the week's gate was **"REAL_WEEK.md completed on the `v0.13.0` tree
> with 7 PASS days"** at that cut — the manual then named the `v0.13.0` tag.
> **`v1.0.0` was planned as
> the 28th tag at that cut**, with **`v0.13.1` the 28th and 1.0.0 the 29th** if
> the week found a blocking defect (both superseded by §0.14.x and by the note
> below). The npm publish candidate **was `0.13.0`** at that cut (D7
> answered; **P1** and **P2** still missing, so nothing is published and the
> cut shipped as an annotated tag and GitHub Release only). **No `v0.13.1` or
> `v1.0.0` tag was pre-written at that cut; `v0.13.0` was the only cut recorded
> then.** **Superseded on 2026-12-01 by §0.14.x:** the owner requires native
> video recording before the week, so the week moved to the **`v0.14.0`** tree
> (the 28th tag, **cut 2026-12-01 and Latest**) **before any week ran**, and
> `v1.0.0` is planned as the **29th** tag (**30th** with a blocking `v0.14.1`,
> the 29th); the npm candidate is `0.14.0` and the `v0.13.0` publish candidacy
> is superseded. **That arithmetic is itself superseded by §0.15.x:** the
> `0.15.x` direct-analysis-endpoint line is **cut as `v0.15.0`** (the 29th tag
> and Latest, cut 2026-12-03), the real week runs on that tagged tree, and `v1.0.0` is
> planned as the 30th tag (31st with a blocking `v0.15.1`, the 30th).
> **The `v0.12.0` cut is three tags back (26th):** package version **0.12.0**,
> release commit **`446fcf5`** (`chore(release): 0.12.0`), annotated tag
> **`v0.12.0`** (tag object `e0f09fc`), GitHub Release **Latest until the
> `v0.13.0` cut**, cut 2026-11-30. **The `v0.11.2` cut is the tag before it
> (25th):** package
> version **0.11.2**, release commit **`7417844`** (`chore(release): 0.11.2`),
> annotated tag **`v0.11.2`** (tag object `1ed7051`), GitHub Release
> **Latest until the `v0.12.0` cut** — the install-and-replace,
> install-ready follow-up release that carried the permission-aware first-run
> card, its Open System Settings deep link, and the migration smoke tooling.
> The `v0.12.0` round recorded the decision, the gate evidence, the counts, and
> the known cut hashes (the `v0.12.0` and `v0.11.2` hashes are the lead's cuts
> and are recorded here). **The `v0.11.1` cut is the tag before it (24th):**
> release commit **`535de57`** (`chore(release): 0.11.1`), annotated tag
> **`v0.11.1`** (tag object `0b2d380`), package version **0.11.1**, GitHub
> Release **Latest until the `v0.11.2` cut**. **The `v0.11.0` cut (23rd):**
> release commit **`8a45ffa`** (`chore(release): 0.11.0`), annotated tag
> **`v0.11.0`** (tag object `a0b44fb`), package version **0.11.0** — cut on
> 2026-11-30 from `main` `5e302b3` (the inspected head), and it **folds the
> 0.10.0 scope into 0.11.0**: 0.10.0 was never tagged separately, so its cloud
> analysis + multi-model selection (option A baseline) + provider setup ships
> together with the cutover mechanics in that tag (the fold is a recorded lead
> decision, [`PATCH_PLAN_1.0.md`](PATCH_PLAN_1.0.md) §7, not a quiet renumber).
>
> **0.11.0's hard gate is met — a real-cloud smoke PASS is recorded.** On
> 2026-11-30, from a clean checkout of `main` `5e302b3` (`gitDirty: false`), one
> run of [`scripts/cloud-smoke.mjs`](../scripts/cloud-smoke.mjs) against the
> owner's real DeepSeek provider PASSed and wrote
> `/tmp/dayflow-cloud-smoke-2026-11-30.json` (outside the repository; not
> committed): `result: PASS`, provider `deepseek`, endpoint host
> `api.deepseek.com`, model `deepseek-chat`, 1095 ms, 1 attempt, 720 input / 94
> output tokens, `valid: true`, and a ≤500-character answer preview. The record
> carries **no key** and no prompt body, and its `pluginVersion` is the pre-bump
> `0.9.2` because the version bump belongs to the release commit. It is a
> **provider-level** smoke: it proves the real prompt/analyser/retry/usage path
> and a validated answer JSON, not the DSH capture chain — the boundary
> [`docs/SMOKE.md`](SMOKE.md) states.
>
> **Measured on the tree being cut (`v0.12.0`, 2026-11-30):** **757/757** tests
> green (the pre-line 635 plus the four 0.12.x patches' suites: 657, 693, 723,
> 757), **26** unique panel paths / **27** method entries (**11** `GET` + **16**
> `POST`; the 22nd–27th are the goal write, the settings read/write, the
> activity write, and the storage read/prune), schema **v10**, **5** slash
> commands, **23** tools, **8** skills, DSH `0.2.2-rc.5` declared and pinned,
> and `npm run typecheck`, `npm run build`, and `npm run check:package` green;
> CI is green on `main` and on the tag. **Across the repository the trail is
> 26 tags / 26 GitHub Releases after the `v0.12.0` cut** (25 after `v0.11.2`;
> 24 after `v0.11.1`; 23 after `v0.11.0`; 22 before that, when `v0.9.2` was
> Latest), with **`v0.12.0` Latest until the `v0.13.0` cut** and **`v0.11.2`
> the previous tag**. **The
> `v0.11.2` cut measured 635/635 tests and 21 routes; the `v0.11.1` cut
> measured 631/631 tests and 21 routes; the `v0.11.0` cut measured 610/610
> tests and 20 routes** (583 at the 0.10.0 implementation head; 595 at the
> 0.11.0 mechanics commit `d52c451`; the capture setup action's route and
> client cases took it to 601 and the analysis setup action's route,
> composition, and client cases to 610).
>
> **Measured on the tagged `v0.13.0` tree (2026-12-01):** **799/799** tests
> green (the tagged 757 plus the line's 42: 18 + 10 + 13 new cases and the
> updated route/contract/client suites), **28** unique panel paths / **29**
> method entries (**13** `GET` + **16** `POST`; the 28th is the card-media read
> and the 29th is the media byte route), schema **v10**, **5** slash commands,
> **23** tools, **8** skills, DSH `0.2.2-rc.5` declared and pinned, one panel
> entry with **four** views, and `npm run typecheck`, `npm run build`, and
> `npm run check:package` green (`check-package: ok · 170 files · 2.84 MB
> packed`); CI is green on `main` and on the tag. **Across the repository the
> trail is 27 tags / 27 GitHub Releases after the `v0.13.0` cut** (26 after
> `v0.12.0`), with **`v0.13.0` Latest until the `v0.14.0` cut** and **`v0.12.0`
> the previous tag behind it**; package version **0.13.0** on the tag; the
> registry still answers **404** (D7 answered, publish not executed).
>
> **Measured on the tagged `v0.14.0` tree (2026-12-01):** **853/853** tests
> green (the tagged 799 plus the line's 54: the recorder suite, the video
> retention sweep, the storage/prune target, the native-first card media, the
> settings round-trip, and the panel's additive fields), **28** unique panel
> paths / **29** method entries (**13** `GET` + **16** `POST`), schema **v10**,
> **5** slash commands, **23** tools, **8** skills, DSH `0.2.2-rc.5` declared
> and pinned, one panel entry with **four** views, and `npm run typecheck`,
> `npm run build`, and `npm run check:package` green (`check-package: ok · 175
> files · 2.91 MB packed`); CI is green on `main` and on the tag. **Across the
> repository the trail is 28 tags / 28 GitHub Releases after the `v0.14.0`
> cut** (27 after `v0.13.0`; 26 after `v0.12.0`), with **`v0.14.0` Latest until
> the `v0.15.0` cut** and **`v0.13.0` the previous tag**; package version
> **0.14.0** on the tag; the registry still answers **404** (D7 answered,
> publish not executed).
>
> **Measured on the tagged `v0.15.0` tree (2026-12-03):** **938/938** tests
> green (the tagged 853 plus the line's 85: the direct-adapter suite, the
> endpoint config/credential/probe suites, the consent/status/panel/plugin
> extensions, and the client preset/form cases), **29** unique panel paths /
> **31** method entries (**14** `GET` + **17** `POST`), schema **v10**, **5**
> slash commands, **23** tools, **8** skills, DSH `0.2.2-rc.5` declared and
> pinned, one panel entry with **four** views, and `npm run typecheck`,
> `npm run build`, and `npm run check:package` green (`check-package: ok · 180
> files · 3.00 MB packed`); CI is green on `main` and on the tag. **Across the
> repository the trail is 29 tags / 29 GitHub Releases after the `v0.15.0`
> cut** (28 after `v0.14.0`; 27 after `v0.13.0`), with **`v0.15.0` Latest** and
> **`v0.14.0` the previous tag**; package version **0.15.0** on the tag; the
> registry still answers **404** (D7 answered, publish not executed).
>
> **What the `v0.11.0` tag ships.** The **folded 0.10.0 scope** — cloud analysis
> behind an explicit `analysis.consent: cloud`, the named `analysis.models` list
> (option A: one active entry per call, the legacy pair untouched when the list is
> empty), the additive optional `model` status summary and its client line, and
> the provider setup/rotation page — **plus the 0.11.0 cutover mechanics**:
> `source: owned` auto-selected for a capture-enabled profile with no Dayflow
> database (an explicit selector still wins; a present database keeps `dayflow`),
> the three additive capture-status fields (`source`,
> `dayflow_database_present`, `first_run`), the panel's source segment, the
> first-run guide, and its two setup actions — `POST /api/dayflow/capture/enable`
> (the 19th route) and `POST /api/dayflow/analysis/setup` (the 20th; body
> `analysis.consent` plus an optional provider/model pair, falling back to the
> host's own default selection) — recorded in
> [`PATCH_PLAN_1.0.md`](PATCH_PLAN_1.0.md) §3. **No privacy default moves:**
> `capture.enabled` is still `false` and `analysis.consent` still `none` by
> default, and analysis stays **text-only** while D11 is open.
>
> **What the `v0.11.1` cut adds on top (the 24th tag, cut earlier in this
> round).** The two
> client-only first-run fixes and the existing-Dayflow migration onboarding
> recorded below — the **21st** route `POST /api/dayflow/setup/migrate` (the set
> moves **20 → 21**, 9 `GET` + 12 `POST`), the three additive capture-status
> fields (`owned_journal_present`, `owned_activity_count`,
> `migration_needed`), the setup card's migration state
> (**Replace the Dayflow app** / **Import Dayflow history and switch**), and the
> mount-time opening rule extended to `first_run || migration_needed`. **No
> schema, command, tool, skill, entry point, or privacy default moves**, and
> nothing is persisted: `capture.enabled` stays `false` and
> `analysis.consent` stays `none` by default, and analysis stays **text-only**
> while D11 is open. That tag was the first **install-and-replace installable
> version**: it is the first tag whose install carries the fixed first-run
> walkthrough and the one-click move off the Dayflow app. The `v0.11.2`
> follow-up below superseded it as the validation tree, and §0.12.x moved the
> week once more: with the permission-aware card and its deep link in
> `v0.11.2`, the real week moved to **`v0.12.0`**, the tree that also carries
> the four panel entries — and §0.13.x moves it once more to the **tagged
> `v0.13.0`** before any week ran.
>
> **The two post-tag bugfixes were cut into `v0.11.1`; the `v0.11.0` tree never
> carried them.** They landed on `main`, untagged, after the `v0.11.0` tag, and
> the 2026-11-30 round's `v0.11.1` cut is what makes them installable. The first is the
> first-run card's **visibility.** The card
> rendered only while `first_run` was true, so its own **Start native capture**
> action — which writes `capture.enabled: true` and clears `first_run` on the
> next start — took the card away with **Enable cloud analysis** still
> unclicked: the fresh profile the card exists for could not finish the two-step
> setup from the panel. That fix keeps the card visible after capture is on until
> analysis has both a consent and a model (the already-done capture action
> hidden, the analysis action left, and the analysis-only title **Finish
> enabling analysis** / **完成分析启用**). The second is its **reachability.**
> The panel opens on the **month** calendar, and the card lives only in
> **Journal insights**, so a fresh profile opened the panel on a view with no
> setup card and no reason to guess the third one; a mount-time read of the
> existing capture status now selects **insights** when it reports `first_run`
> and the reader has not switched views themselves — the probe never blocks the
> first paint, the reader's own choice is never overridden, a failed read stays
> silent on the month view, and no view preference is persisted, so the default
> view literal is still `month`. **Both fixes are client-only** and add no route,
> no schema or default change, no new entry point, and no new copy (fix 2 adds
> one extra read of the existing capture-status route at mount). The two-fix
> tree measures **618/618** with typecheck, build, and `check:package` green.
> **They are folded into the `v0.11.1` cut (the 24th tag, cut 2026-11-30):** they
> were bugfix commits after `v0.11.0`, on `main`, untagged, and the lead's
> release-round decision is the install-ready `v0.11.1` tag that carries them —
> not a separate hotfix on the 0.11.0 line — so the owner's real week runs on a
> tagged, installable tree. Recorded in
> [`PATCH_PLAN_1.0.md`](PATCH_PLAN_1.0.md) §0.11.0 post-tag fixes 1–2 and §3's
> 0.11.1 section.
>
> **A post-tag feature is also in `v0.11.1`, and the `v0.11.0` tree does not
> carry it.** It sat on `main`, untagged, after `v0.11.0`. The
> **existing-Dayflow migration onboarding** (feature 3) gives
> the user who already runs the Dayflow app the first-run card's missing third
> start. This Mac is that user: its real Dayflow database is **190.4 MB** while
> the owned journal holds no activity, and 0.11.0's rule correctly keeps that
> profile on `source: dayflow` — so the setup card never appears for the one
> profile with history to move, and migration was `journal_import` plus two
> profile edits and a restart. The panel now performs it in one click:
> **`POST /api/dayflow/setup/migrate`, the 21st host Fetch route** (the set moves
> **20 → 21**, 9 `GET` + 12 `POST`) runs the shipped read-only,
> additive/idempotent importer over the app's database, then writes
> `source: owned` + `capture.enabled: true` in one `configEditor` edit; the
> import is **synchronous — about 8 s on that database** (measured 8354 ms; an
> earlier run 8118 ms) — and a failure writes **no** configuration and creates
> no journal. Three additive capture-status fields (`owned_journal_present`,
> `owned_activity_count`, `migration_needed`) drive the card — **Replace the
> Dayflow app** / **Import Dayflow history and switch** — and after the restart
> the **same card** switches to its existing **Finish enabling analysis** state,
> because the migration writes no analysis key; the panel also opens on the
> card's view for a pending migration, the same mount-time redirect fix 2 added
> for a first run. No new entry, view, schema, default, command, tool, or skill
> moves; the cut tree measures **631/631** (the two-fix 618 plus 13) with
> typecheck, build, and `check:package` green. **It is in the `v0.11.1` cut with
> the two fixes:** the tagged `v0.11.0` tree keeps its 20 routes and no
> migration card, while `v0.11.1` is the 24th tag and carries 21 routes, the
> migration card, and the **631/631** suite; recorded in
> [`PATCH_PLAN_1.0.md`](PATCH_PLAN_1.0.md) §0.11.0 post-tag feature 3 and §3's
> 0.11.1 section.
>
> **A fourth post-tag change is cut in `v0.11.2` (fix 4).** It landed on
> `main`, untagged, after the `v0.11.1` cut, and the 2026-11-30 round's follow-up
> cut makes it installable. The first-run card is now **permission-aware**:
> it reads the capture status' existing `permission` field, and when macOS
> reports Screen Recording as `denied` it turns the card amber, adds the
> **System Settings → Privacy & Security → Screen Recording** path with the
> **DeepSeek Harness** app to allow, and renders **Start native capture**
> **disabled**, labelled **Screen Recording permission is off** /
> **屏幕录制权限未开启** — instead of offering a switch that would set
> `capture.enabled` but record nothing; the migration state's import stays
> usable (it copies the app's database, not the screen) and its copy says
> capture begins once the permission is allowed. The denied warning also links
> straight to that pane (fix 4a): **Open System Settings** / **打开系统设置** is
> an anchor to the macOS URL scheme
> `x-apple.systempreferences:com.apple.preference.security?Privacy_ScreenCapture`,
> a browser navigation with no route and no fetch, and the written path stays
> for a host that does not handle the scheme. A `granted` permission keeps
> the shipped card, and `unknown` is not treated as a denial. It is
> **client-only**: no route (still **21**), no capture-status field
> (`permission` already existed), no schema (**v10**) or default change, and no
> new entry, view, or persisted state. **The `v0.11.1` tag does not carry it** —
> that tag was cut before this change and its 631/631 / 21-route record stands —
> and it is **not tagged separately**: it rides the 2026-11-30 round's **`v0.11.2`**
> follow-up cut (the 25th tag) with fix 4a and the migration tooling, which is
> the tree the owner's real week now validates. The fix-4 tree measured
> **634/634** (631 plus the three client cases), and fix 4a's single client case
> takes it to **635/635** — the `v0.11.2` cut tree, with **21** routes; recorded
> in [`PATCH_PLAN_1.0.md`](PATCH_PLAN_1.0.md) §0.11.1 post-tag fixes 4 and 4a
> and §3's 0.11.2 section.
>
> **Migration validation tooling is cut in `v0.11.2`, not a tag of its own.**
> It landed on `main`, untagged, after the `v0.11.1` cut and rides the same
> follow-up cut as fix 4/4a. Two files let an operator check
> the existing-Dayflow import before trusting the card's one click:
> [`scripts/migration-smoke.mjs`](../scripts/migration-smoke.mjs) imports the
> Dayflow database **read-only into a temporary journal** (created with
> `mkdtemp` and removed afterwards) and reads it back through the owned panel
> builder — elapsed time, imported rows, days with data, card count, and a
> latest-day sample, then a `MIGRATION SMOKE PASS` or `MIGRATION SMOKE FAIL`
> verdict — **without writing the real owned journal or the profile**;
> [`docs/MIGRATION.md`](MIGRATION.md) is the operator page around the
> replacement path (smoke first, then the card's import, then analysis) with its
> read-only source, backup/rollback, idempotent retry, and troubleshooting story.
> On this Mac's real **190.4 MB** Dayflow database
> the lead measured **8.5 s** for the import, and the owned read-back covered
> **28 days / 418 cards** in the throwaway journal. It adds no application code
> path (no route, schema, default, command, tool, skill, or count), is **not in
> the `v0.11.1` tag**, and is **not tagged separately**: it rides the
> **`v0.11.2`** follow-up cut with fix 4/4a, so the operator check ships on the
> same tree the owner validates; it is recommended in the `v0.11.2` release
> round (and again before the `1.0.0` cut). Recorded in
> [`PATCH_PLAN_1.0.md`](PATCH_PLAN_1.0.md) §0.11.0 post-tag feature 3 (operator
> validation) and §3's 0.11.2 section.
>
> **A third finding plans a follow-on line, and the line is now implemented:
> the panel-entry completion line.**
> Reading the installed replacement against the app it replaces, the owner found
> **three daily entries the app has and the replacement does not** — **goal
> setting** (the app sets a day's focus goal; the panel's goal card is read-only
> and the owned backend has no native goal write), **card review/edit** (the app
> edits and deletes activity cards; the owned backend has no native card write
> and the panel has no control), and **storage management** (frames live in
> `$DSH_HOME/dayflow/frames` under `capture.keepFramesDays`, but the panel
> exposes only `frames_today` — no count, size, path, retention readout, or
> clean-up). They are **replacement-parity gaps, not features**: D10's claim is
> that the installed plugin replaces the app, and the owned backend — the
> install-and-replace default path — has no app and no bridge to fall back on.
> On the same day the owner added a **fourth requirement that is not a parity
> gap**: **「应该有设置 UI 界面，不用都去 profile 调整」** — there should be a
> settings UI; not everything should require editing the profile. At planning
> time every knob the panel's three one-click setup writes did not cover —
> capture cadence and retention, the analysis switches and model pair, the
> automation schedule, the read backend, and the panel's own switches — was a
> profile edit plus a restart. **The line is four single-theme patches** — three
> native owned writes plus the settings view's one profile write, each with its
> panel surface — in
> [`PATCH_PLAN_0.12.md`](PATCH_PLAN_0.12.md): **0.12.0 goal setting**
> (**`5918df9`**), **0.12.1 Settings view** (the
> panel's fourth view, `GET` + `POST /api/dayflow/settings` through the
> composition's `configEditor` — **`8be3c6a`**),
> **0.12.2 card review/edit** (**`6fde656`**),
> and **0.12.3 storage management** (**`2270761`**); **all four are included in
> `v0.12.0`**, the line's single release; route set
> **21 → 22 → 24 → 25 → 27 method entries** over **21 → 22 → 23 → 24 → 26
> unique paths**, schema **v10** throughout, tools/commands/skills **23/5/8**
> unchanged, one entry and **four views** after 0.12.1, no privacy default
> moved, and **text-only** (D11 is closed for this line in the text-only sense —
> not reopened; the image line's
> `0.12.0` candidate label in
> [`DECISION_BRIEFS.md`](DECISION_BRIEFS.md) is a placeholder, and this line
> assigns `0.12.x` to replacement parity). **The line's four cuts folded into
> one release: `v0.12.0`, the 26th tag, cut 2026-11-30** — none of the patch
> commits bumped the package version (every one carries **0.11.2**), so a retro
> tag apiece would fail the tag==version gate; the fold is the honest record,
> the four patches keep their own implementation records, commits, and
> acceptance lists, and no patch is renumbered. **The cut is done:** package
> **0.12.0**, release commit **`446fcf5`**, annotated tag **`v0.12.0`** (tag
> object `e0f09fc`), GitHub Release **Latest**, trail **26 tags / 26 GitHub
> Releases**; the tagged tree measures **757/757** tests and **26 unique paths /
> 27 method entries** (the ladder measured 635, 657, 693, 723, and 757),
> `v0.11.2` is the tag before it, and the real week was assigned to
> the `v0.12.0` tree that carries the four entries (§0.12.x), and §0.13.x
> moved it to the **tagged `v0.13.0`** tree before any week ran (§0.14.x then
> moved it to the tagged `v0.14.0`; `v0.12.0` is now two tags back).
>
> **What is next, in order.** **Both recent releases are cut:** `v0.14.0`, the
> native-video tag (28th, 2026-12-01), and **`v0.15.0`, the
> direct-analysis-endpoint tag (29th, 2026-12-03, GitHub Release Latest)** — the
> release the week validates had to carry the owner's supplier/reseller preset +
> API-key setup, migrated from `dsh-paper-reader` (§0.15.x; plan
> [`PATCH_PLAN_0.15.md`](PATCH_PLAN_0.15.md)). **Next is the owner's real week
> on the tagged `v0.15.0` tree** (`v0.15.0` is Latest and the 29th tag;
> `v0.14.0` is the previous tag and `v0.13.0` before it) — the release that
> carries the panel-entry completion (goal setting, the settings view, card
> review/edit, storage management; all four ship in `v0.12.0`), the read-only
> quick look (§0.13.x: the card's imported recording clips or its captured
> frames, two read-only `GET` routes, no write), **the plugin's own recording**
> (§0.14.x), **and the direct analysis endpoint** (§0.15.x: presets, the
> `analysis.endpoint` block, the key in the host credential seam,
> test-before-save, the host fallback). The week runs on an installed profile
> with the Dayflow app migrated (or, on the fresh-install route, with the
> Dayflow database absent from that profile's view), records the
> first-run/migration walkthrough (including the permission-denied card and its
> **Open System Settings** link), opens a card's media look-back (the plugin's
> own recording first), confirms a paused/idle/locked span recorded nothing,
> reads the storage numbers including videos, saves a preset + API key through
> the Settings card, analyses a day through the direct endpoint, clears the
> endpoint back to the host pair, and shows zero data loss across
> restarts — the owner's act, per
> [`OWNER_DECISIONS.md`](OWNER_DECISIONS.md), and the only gate before release.
> The week's owner-facing manual and sign-off are
> [`REAL_WEEK.md`](REAL_WEEK.md); its completion —
> **"REAL_WEEK.md completed on the `v0.15.0` tree with 7 PASS days"** (the
> manual's tree name and Day 0/Day 1–7 rows were updated in the `v0.15.0`
> release round) — is the 1.0.0 gate. The tree moved from `v0.12.0` to `v0.13.0`
> to `v0.14.0` and now to the tagged `v0.15.0` **before any validated week is
> claimed**, so no validated days are lost: a blocking finding during it
> produces **`v0.15.1`** (the 30th tag) and re-validation, shifting 1.0.0 to the
> 31st; with no blocking finding **1.0.0 — the replacement release** is the
> **30th** tag (the 28th is the cut `v0.14.0` and the 29th is the cut
> `v0.15.0`), cut only after that
> week's PASS; its gate set is unchanged
> (text-only, capture opt-in, runs inside the DSH host, Dayflow optional and
> imported explicitly). **D7 is
> answered `yes` but nothing is published**: the registry still answers **404**
> for `dsh-plugin-dayflow` and this machine is not logged in (no `npm whoami`),
> so `v0.15.0` shipped as an annotated tag and GitHub Release only, and a
> publish is a separate owner-confirmed step
> ([`PUBLISH_PLAN.md`](PUBLISH_PLAN.md)); the publish candidate is
> **`0.15.0`**, with **P1**/**P2** still missing. **D1 is
> answered (`cloud`), D2 is partially answered** (multi-model direction, option A
> implemented and sufficient for the validation week; the C form now ships as the
> 0.15.0 direct endpoint, and the B form is still open), **D10 is answered** by
> the owner's 2026-11-30 goal *"装上即取代 Dayflow
> app"*, and **D11 is open** but deliberately off this line: the quick look
> plays media already on this Mac to the local user and sends nothing to a
> model, so it is **not** image admission; 0.14.0's recording is local-only and
> never analysed, and 0.15.0's endpoint/key are a destination and a credential,
> not a payload, so neither reopens D11.
>
> **History this status inherits.** The 0.10.x line is **closed by the fold**:
> its implementation round (2026-11-27, `main` `0d8d3c8`, feature `7de9aec`) is
> kept as the record in [`PATCH_PLAN_0.10.md`](PATCH_PLAN_0.10.md) and its hard
> gate is satisfied by the smoke record above — 0.10.0 has no tag and no
> Release of its own. The 0.9.x line is closed: functional scope at `v0.9.1`
> (`ce0827e`, 557 tests) plus the 0.9.2 maintenance tag (`ccac653`, DSH
> `0.2.2-rc.5` compatibility), and nothing in it is re-described. The 0.8 line's
> tags are exactly `v0.8.0` (`f4191b9`), `v0.8.1` (`af002c3`), `v0.8.4`, each
> with a Release; the owner-gated 0.8.2 (image admission) and 0.8.3 (Phase 4
> cutover) were never started and are not renumbered — the cutover was replanned
> on this line, not re-slotted. The 0.7.x line is closed at `v0.7.6` (`007c287`)
> with all seven tags released, and 0.7.0 (`v0.7.0`, `45a7e42`) remains the phase
> baseline. Phase 4 was **rehearsed only** before this line — the fixture chain
> is **20/20** in [`CUTOVER_REHEARSAL.md`](CUTOVER_REHEARSAL.md) and
> `npm run rehearsal`; the **real** week was planned for the `0.12.x` tree that
> carried the panel entries and now runs on the **tagged `v0.15.0`** tree that
> adds the read-only quick look, the plugin's own recording, and the direct
> analysis endpoint (§0.12.x, §0.13.x, §0.14.x, §0.15.x; the earlier assignments
> were superseded before any week ran), and no
> `source: owned`
> default was flipped in a tagged tree before `v0.11.0`.
>
> **What remains after this line:** the owner's real week on the **tagged
> `v0.15.0`** tree — the last 1.0.0 prerequisite — and `1.0.0` (the **30th**
> tag; the 31st with a blocking `v0.15.1`, the 30th). The cuts landed:
> **`v0.15.0` is Latest and the 29th tag** (§0.15.x: supplier/reseller presets,
> the `analysis.endpoint` block, the key in the host credential seam,
> test-before-save, the host fallback), **`v0.14.0` is the previous tag and the
> 28th** (§0.14.x: the plugin's own recording, frames from the same stream,
> video storage, a video-first quick look), and `v0.13.0` (27th) is the one
> before it with `v0.12.0` (26th) behind. All four 0.12.x
> patches are in the tagged `v0.12.0` tree, the quick look in `v0.13.0`, the
> plugin's own recording in `v0.14.0`, and the direct endpoint in `v0.15.0` — the
> owned-journal write path
> carries the native goal write (0.12.0), the card write (0.12.2), and the
> storage read/prune (0.12.3), the settings view (0.12.1) is the general profile
> write there, and the category store stays bridge-only; ahead are also the
> `dsh dayflow import`
> CLI (queued after
> 1.0.0, [`PATCH_PLAN_1.0.md`](PATCH_PLAN_1.0.md) §4.Q5), the `review.cards`
> switch (the plugin never had a card stack, so the switch has no surface), task
> tagging from the summarization prompt, automatic activity attribution, goal
> analytics beyond stored-data rendering, embeddings, and Phase 5. The native
> port's stored-data read gaps are all closed (the last *Missing* read, the close
> history, landed in 0.9.1), and image admission (D11) is the one product
> decision still open, off the replacement line.
>
> Last revised: 2026-12-03 — **release revision: the `0.15.x`
> direct-analysis-endpoint line is implemented and cut as `v0.15.0`, the 29th tag
> and GitHub Release Latest** (§0.15.x; plan
> [`PATCH_PLAN_0.15.md`](PATCH_PLAN_0.15.md)). The implementation commit
> **`dad6810`** (`feat(analysis): call a chosen OpenAI-compatible endpoint with
> a stored API key`) delivered supplier/reseller presets (DeepSeek, 智谱 GLM,
> Kimi, OpenRouter, custom), the optional `analysis.endpoint` block
> (`baseUrl`/`model`/`label`, three new keys) written through the config editor,
> the API key under the credential reference **`DAYFLOW_ANALYSIS_API_KEY`** in the
> host credential seam (store/mask/resolve/clear only; never in the profile,
> journal, logs, or panel bundle), the direct OpenAI-compatible
> `POST {baseUrl}/chat/completions` analyser beside the shipped host adapter, the
> one-token test-before-save probe, one `GET`/`POST
> /api/dayflow/analysis/endpoint` route (**28 / 29 → 29 / 31**), the explicit
> host-pair fallback, the consent/locality/URL rules, the worker/command/
> automation wiring, and the Settings card; the release commit **`524de10`**
> carries the version bump and the docs sweep. The tagged tree measures
> **938/938** tests, **29 / 31** routes, schema **v10**, **5 / 23 / 8**, and
> `typecheck` / `build` / `check:package` green; CI is green on `main` and on the
> tag, the tree is clean, and npm still answers **404** with **P1**/**P2**
> missing, so nothing is published. The line **supersedes** the earlier recorded
> D2 option-C recommendation ("do not build a plugin endpoint") and **preserves**
> the key-safety rule in substance: the plugin still stores or echoes no key —
> the host credential provider owns the value — and the direct request stays
> text-only, so D11 is not reopened. **The owner's real week now runs on the
> tagged `v0.15.0` tree**, then **`v1.0.0` is planned as the 30th tag** (31st
> with a blocking `v0.15.1`, the 30th).
>
> **The planning revision below is kept as the record of what was planned before
> the implementation:** it opened the line planned as `v0.15.0`, the 29th tag,
> with the same scope and the real week on the planned tagged tree, and claimed
> no implementation, no cut, and no release hash. That status is **superseded by
> this release revision**.
>
> Last revised: 2026-12-03 — **planning revision: the `0.15.x`
> direct-analysis-endpoint line opens, planned as `v0.15.0`, the 29th tag (no
> implementation, no cut, no release hash)** (§0.15.x; plan
> [`PATCH_PLAN_0.15.md`](PATCH_PLAN_0.15.md)). The owner requires analysis to
> offer **supplier/reseller presets** (DeepSeek, 智谱 GLM, Kimi, OpenRouter,
> custom) with a direct **API key**, migrated from the mature
> `dsh-paper-reader` translation-endpoint settings: `analysis.endpoint`
> (`baseUrl`/`model`/`label`, three new keys) written through the config editor,
> the key under the credential reference **`DAYFLOW_ANALYSIS_API_KEY`** in the
> host credential seam (store/mask/resolve/clear only; never in the profile,
> journal, logs, or panel bundle), a plugin-owned direct OpenAI-compatible
> `POST {baseUrl}/chat/completions` analyser beside the shipped host adapter,
> one `GET`/`POST /api/dayflow/analysis/endpoint` route (**28 / 29 → 29 / 31**,
> §0.15.x), test-before-save, the explicit host-pair fallback when cleared, the
> consent/locality/URL rules, and a Settings card. The line **supersedes** the
> earlier recorded D2 option-C recommendation ("do not build a plugin endpoint")
> and **preserves** the key-safety rule in substance: the plugin still stores or
> echoes no key — the host credential provider owns the value. The real week
> moves to the tagged `v0.15.0` tree (the `v0.14.0` assignment is
> superseded; no validated week was recorded on it) and **`v1.0.0` is planned as
> the 30th tag** (**31st** with a blocking `v0.15.1`, the 30th); npm still
> answers **404** with **P1**/**P2** missing, so nothing is published.
> **Superseded on 2026-12-03 by the release revision above:** the line is
> implemented (`dad6810`) and **cut as `v0.15.0`, the 29th tag and Latest**, the
> real week runs on the tagged tree, and `v1.0.0` is the 30th tag (31st with a
> blocking `v0.15.1`, the 30th).
>
> Last revised: 2026-12-01 — **release revision: `v0.14.0` is cut as the 28th
> tag and GitHub Release Latest, and the real week now runs on it** (§0.14.x;
> plan [`PATCH_PLAN_0.14.md`](PATCH_PLAN_0.14.md)): the plugin's own
> ScreenCaptureKit/AVAssetWriter recording, JPEG keyframes from the same stream
> for the shipped capture engine, a Swift-side privacy gate, rolling segments
> under `$DSH_HOME/dayflow/videos/<day>/`, the **four** `capture.video*` keys
> (including `videoKeepDays`), the pause→helper SIGUSR1/SIGUSR2 channel, the
> video retention sweep, the `videos` storage read/prune target, a video-first
> quick look, and the panel's Settings form / Storage videos block / source
> caption. Release commit **`73822cc`** (`chore(release): 0.14.0`), annotated
> tag **`v0.14.0`** (tag object
> **`e27694e8a92a5d9ed893943b80039785cdc388ba`** → `73822cc`), package
> **0.14.0**, GitHub Release **Latest**, cut 2026-12-01; trail **28 tags / 28
> GitHub Releases** with `v0.13.0` (27th) the previous tag. The tagged tree
> re-measures **853/853** tests (799 at `v0.13.0`), **28 / 29** routes (13 `GET`
> + 16 `POST`), schema **v10**, **5/23/8**, and four views; `typecheck`,
> `build`, and `check:package` green (`ok · 175 files · 2.91 MB packed`), CI
> green on `main` and on the tag, the tree clean, and npm still **404**. The
> client UI landed in `ee75d2e` and the docs sweep in `73822cc`. **What
> remained at that revision:** the owner's real week on the tagged **`v0.14.0`**
> tree, then **`v1.0.0` as the 29th tag** (**30th** with a blocking `v0.14.1`,
> the 29th); **no future tag was pre-written**, and the npm candidate `0.14.0`
> kept **P1**/**P2** missing. **Superseded on 2026-12-03 by the planning revision
> and the release revision above:** the `0.15.x` direct-analysis-endpoint line
> opened as the planned `v0.15.0` (29th) and is now **cut as `v0.15.0`, the 29th
> tag and Latest**; the real week runs on the tagged tree, and `v1.0.0` is
> planned as the 30th tag (31st with a blocking `v0.15.1`, the 30th).
> **Before that, 2026-12-01 — implementation revision: the `0.14.x` native-video
> line was implemented on `main`, untagged** — the recorder helper and provider,
> the four keys, the pause signals, the retention sweep, the videos storage
> read/prune, and the native-first quick look (the pre-client tree's own count at
> that revision; the client UI, docs, and cut followed).
> **Before that, 2026-12-01 — `v0.13.0` cut as the 27th tag** (release commit
> `994b548`, tag object `8ea6c4f`, GitHub Release **Latest until the `v0.14.0`
> cut**, cut 2026-12-01), re-measuring **799/799** tests and **28 unique paths /
> 29 method entries** on the tagged tree, with `v0.12.0` the previous tag and
> the trail at **27 tags / 27 releases**; at that cut the real week was assigned
> to the tagged `v0.13.0` tree, which §0.14.x superseded **before any week
> ran**.
> **Before that, 2026-11-30, the release round:** 0.10.0 folded into 0.11.0 and
> the fold recorded; the real-cloud smoke PASS recorded without a key;
> `v0.11.0` cut as the **23rd** tag carrying both scopes; **then the
> install-ready `v0.11.1` cut as the 24th tag**, carrying the two post-tag
> first-run fixes and the existing-Dayflow migration onboarding, with the counts
> re-measured on that tree (**631** tests, **21** routes, schema v10); **then
> the install-ready follow-up `v0.11.2` cut as the 25th tag**, carrying the
> permission-aware first-run card (fix 4), its **Open System Settings** deep link
> (fix 4a), and the migration smoke tooling, with the counts re-measured on that
> tree (**635** tests, **21** routes, schema v10) and the next step restated as
> the owner's real week **on `v0.11.2`**, then 1.0.0 as the 26th tag; **then two
> planning rounds recorded the owner's install-and-replace finding and the
> settings requirement and planned the `0.12.x` panel-entry line, and the
> implementation rounds carried all four patches onto `main`** —
> **0.12.0 goal setting** (`5918df9`), the **0.12.1 Settings view** (the panel's
> fourth view, `GET` + `POST /api/dayflow/settings` through the composition's
> `configEditor`, `8be3c6a`), **0.12.2 card review/edit** (`6fde656`), and
> **0.12.3 storage management** (`2270761`), **all four included in the line's
> single release**;
> their trees measure **657/657**, **693/693** (23 unique paths / 24 method
> entries), **723/723** (24 unique paths / 25 method entries), and **757/757**
> (the storage tree: 26 unique paths / 27 method entries, schema v10, no
> privacy default moved, one entry and **four
> views**); **the line's one cut landed as `v0.12.0` (the 26th tag)** — release
> commit `446fcf5`, annotated tag `v0.12.0` (tag object `e0f09fc`), GitHub
> Release **Latest**, package **0.12.0**, re-measuring **757/757** tests and
> **26 unique paths / 27 method entries** on the tagged tree, with `v0.11.2` the
> previous tag and the trail at **26 tags / 26 releases**; every patch commit
> still carries package version 0.11.2, so a retro tag apiece would have failed
> the tag==version gate. The real week was then assigned to
> the `v0.12.0` tree with 1.0.0 the **27th** tag (§0.12.x), and §0.13.x
> **moved the week to the tagged `v0.13.0` tree, making
> 1.0.0 the 28th tag (29th with a blocking `v0.13.1`, the 28th)**; §0.14.x then
> moved the week to the **`v0.14.0`** tree (the 28th tag, **cut 2026-12-01 and
> Latest**) before any week ran, making 1.0.0 the **29th** tag (30th with a
> blocking `v0.14.1`, the 29th).
> The 0.10.0 record stays frozen in
> [`PATCH_PLAN_0.10.md`](PATCH_PLAN_0.10.md) and §0.10.x below. **The two
> post-tag first-run bugfixes are recorded with their own trees** — both
> client-only, no route/schema/default change: the **visibility** fix keeps the
> card after its own capture action (**616/616** on its own fixed tree), and the
> **reachability** fix opens the panel on **insights** instead of **month** from
> a mount-time capture-status read reporting `first_run`, so a fresh profile sees
> the card without guessing the view; the two-fix tree measures **618/618**.
> The **post-tag migration onboarding (feature 3)** is recorded after them — the
> existing-Dayflow one-click import onto the owned journal, the **21st** route
> `POST /api/dayflow/setup/migrate`, the three additive capture-status fields,
> the card's migration state, and the **631/631** feature tree. All three are
> **cut into `v0.11.1`** (the 24th tag): the tagged `v0.11.0` tree keeps the two
> first-run bugs and its 20 routes, while the `v0.11.1` install carries the fixed
> walkthrough, the migration card, and 21 routes (§1.0.x,
> [`PATCH_PLAN_1.0.md`](PATCH_PLAN_1.0.md) §0.11.0 post-tag fixes 1–2 and §3's
> 0.11.1 section). **After that cut a post-`v0.11.1` client fix (fix 4) is
> recorded** — the first-run card reads the capture status' `permission` and, on
> `denied`, warns with the Screen Recording path and disables the capture action
> (**Screen Recording permission is off** / **屏幕录制权限未开启**) while the
> migration import stays usable and says capture starts after authorization; the
> warning links to that pane with **Open System Settings** / **打开系统设置**
> (`x-apple.systempreferences:...Privacy_ScreenCapture`, fix 4a — an anchor, no
> route or fetch), and the fix-4 tree measures **634/634** (**635/635** with the
> link's single case), no route or default changes, on `main` untagged, and no
> separate tag (§1.0.x,
> [`PATCH_PLAN_1.0.md`](PATCH_PLAN_1.0.md) §0.11.1 post-tag fixes 4 and 4a).
> **That band is cut in `v0.11.2`** (the 25th tag, cut 2026-11-30): fix 4, fix 4a,
> and the migration validation tooling below ride the same install-ready
> follow-up release, which was the validation tree that round named; §0.12.x
> superseded that assignment, so the owner's real week moved to `v0.12.0`,
> and §0.13.x moved it once more to the **tagged `v0.13.0`** before any week ran,
> and §0.14.x moved it to the **tagged `v0.14.0`** (cut 2026-12-01); the
> `v0.11.1` tag keeps its own **631/631** / 21-route record. **That band also
> carries the migration validation tooling** —
> [`scripts/migration-smoke.mjs`](../scripts/migration-smoke.mjs) and
> [`docs/MIGRATION.md`](MIGRATION.md): the script imports the Dayflow database
> read-only into a temporary journal and reads it back through the owned panel
> builder (the lead's real **190.4 MB** run measured **8.5 s**, and the read-back
> covered **28 days / 418 cards**), writing neither the real owned journal nor
> the profile; script and docs only, no application code, route, schema, default,
> or count change. The `v0.11.2` cut re-measures **635/635** tests and **21**
> routes; no tag hash is pre-written here. **The week's owner-facing manual is
> [`REAL_WEEK.md`](REAL_WEEK.md)** — the prerequisites and backups, the Day 0
> migration/analysis switch, the Day 1–7 check table, the restart and
> data-integrity evidence, the rollback drill, and the 1.0.0 sign-off; **the 1.0.0
> gate is "REAL_WEEK.md completed on the `v0.13.0` tree with 7 PASS days"** —
> §0.13.x moved the tree from the `v0.12.0` one before
> any week ran — not a
> fixture run.
>
> **2026-12-01, the quick-look release revision:** the day card's read-only
> quick look was **implemented on `main` as `0ce189c`**, documented by
> `28fea4d`, and **cut as `v0.13.0`, the 27th tag and GitHub Release** (release
> commit `994b548`, tag object `8ea6c4f3ff21b65698a52757d69d1734ea925290`, cut
> 2026-12-01, **Latest until the `v0.14.0` cut**) — **799/799** tests, **28 unique paths / 29 method
> entries** (13 `GET` + 16 `POST`), schema **v10**, `typecheck` / `build` /
> `check:package` green, and **no write** on the line; its plan is
> [`PATCH_PLAN_0.13.md`](PATCH_PLAN_0.13.md). At that cut the real week was
> assigned to the **tagged `v0.13.0`** tree (the earlier `v0.12.0` and `v0.11.2`
> assignments were superseded **before any week ran**), with **1.0.0 planned as
> the 28th tag** (**29th** with a blocking `v0.13.1`, the 28th), and the npm
> publish candidate **was `0.13.0`** with **P1**/**P2** still missing. §0.14.x
> then **moved the week to the `v0.14.0` tree before any week ran** (the owner
> requires native video recording), and **that line was cut on 2026-12-01 as
> `v0.14.0`, the 28th tag and Latest**, making **1.0.0 the 29th tag**
> (**30th** with a blocking `v0.14.1`, the 29th) and the npm candidate
> **`0.14.0`**. At this revision `v0.12.0` was the previous tag (26th) and the
> trail was **27 tags / 27 releases**. **No future tag is pre-written:**
> `v0.13.1`, `v0.14.1`, and `v1.0.0` are contingencies/next steps, not cuts.
> §0.13.x below is the line's record and §0.14.x the new line's record.
>
> **2026-12-01, the 0.14.x planning revision:** the owner's native-video
> requirement opens the **`0.14.x` line** — the plugin's own
> ScreenCaptureKit/AVAssetWriter recording, JPEG keyframes from the same stream
> for the shipped capture engine, a Swift-side privacy gate, rolling segments
> under `$DSH_HOME/dayflow/videos/<day>/`, the three `capture.video*` keys,
> video storage read/cleanup, and a video-first quick look — planned as
> **`v0.14.0`, the 28th tag** (§0.14.x; plan
> [`PATCH_PLAN_0.14.md`](PATCH_PLAN_0.14.md)). Schema **v10** and the
> **28 / 29** route inventory do not move; the line adds **three config keys**
> and a videos directory, and **nothing on it was landed, tagged, released, or
> published at that revision**. The real week moved to the `v0.14.0` tree (no
> week had run yet, so no validated days were lost), and **`v1.0.0` is planned
> as the 29th** tag (**30th** with a blocking **`v0.14.1`**, the 29th); the npm
> candidate is **`0.14.0`** with **P1**/**P2** still missing. **Superseded by
> the implementation and release revisions above:** the line landed on `main`,
> the config surface became four keys, and it was cut as **`v0.14.0`, the 28th
> tag and Latest**, on 2026-12-01 with **853/853** tests.

## Where this starts

`dsh-plugin-dayflow` started as a **reader**: 14 Dayflow tools, 4 skills, one panel, all
pointed at the Dayflow Mac app's SQLite file and its `agent.sock` write bridge.
That was the right first version, and it proved the data is worth reading. It is
the wrong long-term shape, for two reasons the owner named:

1. **Two dependencies to stay alive for one product.** The plugin cannot record,
   cannot analyze, and cannot run without the app; the app knows nothing about
   the harness. Every Dayflow release can move the schema under us, and every
   harness release can move the plugin surface under us. Two moving floors.
2. **The journal is a means, not the product.** The point of the work log is not
   the calendar. It is that a personal agent should get better at helping *this*
   person — remembering how they work, what they repeat, what they keep putting
   off — and the log is the raw material for that.

So the target is not "Dayflow, but inside dsh". It is: **the plugin owns the
journal, and the journal teaches the agent.**

## What is actually portable, measured

Upstream is MIT-licensed; I cloned it and measured rather than guessed.

| Area | Lines (Swift) | Portable into a Node plugin? |
| --- | ---: | --- |
| Views / SwiftUI UI | 54,650 | **No.** Different UI runtime; the panel is React already. |
| Core/AI (providers, prompts, parsing) | 22,663 | **Partly.** The *prompt design* is reusable knowledge; the code is not. |
| Core/Recording (ScreenCaptureKit) | 7,468 | **No.** Needs screen-recording permission and a resident process. |
| Core/Flow (voice planning) | 3,334 | **No.** Needs the microphone. |
| Core/Weekly + DailyBrief | 5,191 | **Yes, logic.** Pure aggregation over the database. |
| Core/AgentAccess (Codex/Claude session logs) | 1,239 | **Yes.** Plain files on disk. |
| Storage / models / migrations | ~2,000 | **Yes, schema and semantics.** |

Roughly 88% of upstream is capture, native UI, or provider plumbing that cannot
cross the language and permission boundary. What crosses is the **data model**,
the **aggregation logic**, and the **prompt design** — which is exactly the part
that matters for memory. That is good news: the hard, valuable part is the
portable part.

## The decision this roadmap is built on

**Recording stays out of scope, permanently.** A dsh plugin runs inside the
harness process; it has no business asking for screen-recording or microphone
permission, and a background capture daemon is a different product with a
different install story.

The plugin therefore becomes an **owner of the journal, not a capturer of it**.
Entries arrive by one of three doors, and the schema does not care which:

1. **Import** from an existing Dayflow database (one command, lossless).
2. **Agent-written**: the agent records what it just did, from the transcript it
   already has, through `journal_*` tools.
3. **User-written**: the person types an entry, or a future capture tool (of
   theirs or yours) appends observations through the same public interface.

That is the clean break: after phase 2 the plugin never opens Dayflow's file
again, and Dayflow becomes just one of the import sources.

## Phases

Each phase is shippable on its own and leaves the plugin working. Later phases
are not blocked on earlier ones being *finished*, only on their schema landing.

### Phase 1 — Own the schema (foundation)

The point of this phase is that the plugin stops being a guest in someone else's
database.

- Adopt a plugin-owned SQLite file (`$DSH_HOME/dayflow/journal.sqlite` or a
  configurable path), with a schema that generalizes Dayflow's:
  `days`, `activities`, `observations`, `categories`, `goals`, `journal_entries`,
  `reviews`, `sources`. Keep Dayflow's semantics where they are good — the 4 AM
  day boundary, `System` excluded from totals, `Idle` meaning *no capture*.
- Add a `schema_version` table and a forward-only migration runner from day one.
  This is the piece that was missing the first time and is the whole reason the
  plugin is fragile today.
- Keep the current Dayflow reader behind a `source: 'dayflow'` adapter that
  satisfies the same interface the new store does, so both can be live at once
  and the tools do not fork.

**Exit criteria:** the same 14 tools answer from either backend, with a test
that runs the read suite twice — once against the Dayflow fixture, once against
the owned store — and gets identical payloads.

### Phase 2 — Import, then cut the cord

- `journal_import` (shipped in 0.6.0) / `dsh dayflow import` (deferred): read a
  Dayflow database and write it into the owned store, losslessly for
  `timeline_cards`, `observations`, `daily_standup_entries`, `day_goals`,
  `day_goal_categories`, `timeline_review_ratings`, `journal_entries`, and the
  category colors.
- Report what it imported and what it deliberately skipped (credentials in
  `llm_calls`, chat history containing private text) rather than silently
  dropping it.
- Idempotent: re-running must not duplicate. Import is keyed on the source's
  stable ids, recorded in a `sources` map.
- After this phase, a config flag `dayflow: false` makes the plugin run with no
  Dayflow install at all. **This is the "no more double dependency" milestone.**

**Exit criteria:** on a machine with Dayflow uninstalled, the panel and every
read tool work from the imported store; the test for it deletes the Dayflow path
and asserts the tools still answer.

### Phase 3 — Close the read gap (new tools, small increments)

These are the surfaces Dayflow has and the plugin never exposed. Each is a
read-only tool plus a renderer; each is independently shippable.

- `journal_entry` — read and write the daily journal (intentions, notes,
  reflections, summary, status). **Write path needs investigating**: the
  Dayflow bridge exposes `activity_*`, `category_*`, `goal_set` but no journal
  operation, so today this is read-only. In the owned store it becomes writable
  because the plugin owns the file.
- `observations` — the per-observation record (788 rows on this Mac, ~2.2 per
  activity). It is the evidence behind a card; `dayflow_activity` should be able
  to show it.
- `review_ratings` — the user's own focused/distracted marks (29 on this Mac).
  A weekly review that can cite the user's judgement is much better than one
  that only counts minutes.
- `goal_categories` — goals currently write `day_goals` but not
  `day_goal_categories`, so the focus/distraction split is lost.

**Shipped in 0.7.0 (tagged `v0.7.0`):**
`journal_entry` → `dayflow_journal`, `observations` → `dayflow_observations`,
`review_ratings` → `dayflow_review_ratings`, `goal_categories` →
`dayflow_goals`. All four are read-only and answer on both the Dayflow backend
and the owned journal. The panel's day view shows the goal and the review marks;
the month and week payloads stayed unchanged on the 0.7.x line so browsing them
does not pay for those reads. **0.9.0 reverses that for these two fields only**
(landed in `v0.9.0`: the month and week days carry the same `goal`/`ratings` the
day payload does; see *0.9.x iterations*).

**Exit criteria:** each tool has a fixture case and a failure case; the panel
gains the goal and review surfaces it already has data for.

### Phase 3.5 — Reviewing: two different things, separated

Dayflow has one review surface — swipe through the day's activity cards and rate
each `focused` / `neutral` / `distracted`. I read the implementation before
planning this, because its shape explains why it should not stay the centre of
the product.

**How Dayflow does it (for reference):**

| Piece | File | What it does |
| --- | --- | --- |
| Rating store | `Core/Recording/StorageManager+TimelineReview.swift` | `timeline_review_ratings(start_ts, end_ts, rating)`; a rating **splits** overlapping segments and re-inserts the leftovers, so ratings tile the timeline without overlapping |
| "Cards to review" count | same file, `fetchUnreviewedTimelineCardCount(forDay:coverageThreshold:)` | A card counts as unreviewed when less than **80%** of its duration is covered by any rating; `System` cards are skipped |
| Prompt gating | `Views/UI/MainView/Layout+Panels.swift`, `cardsToReviewPromptCount` | The badge only appears if there are unreviewed cards **and** the user has rated recently (or never rated at all) |
| Badge | `Views/Components/CardsToReviewBadge.swift` | Orange→lilac pill, stacked-cards icon with the count, label "Review cards" |
| Swipe UI | `Views/UI/TimelineReviewOverlay.swift` + `TimelineReviewCard/Chrome/Scrubber`, 2,704 lines total | Tinder-style card stack, drag to rate, per-card screen-recording playback, day summary pie at the end |

Two properties of that design matter for us:

1. **It is expensive and it front-loads low-value work.** Rating every card is a
   manual pass over raw activity, and its output is a coarse three-way label.
2. **It is the only thing the product asks the user to review**, so it occupies
   the position where the *valuable* review should be.

**What we keep, and what moves:**

- **Keep** the rating data and the review UI. It answers "was this time well
  spent", it is genuinely useful to review now and then, and the tiling
  semantics in the Swift code above are worth reimplementing faithfully
  (coverage threshold and all).
- **Add** a setting: `review.cards: 'always' | 'never'`. The default is
  **`never`**: no badge, no prompt, no card stack. Someone who wants the old
  ritual can turn it on; nobody is nagged into it.
- **Move the centre.** The review surface that matters is not "rate your
  afternoon". It is a queue of things that must survive the day, in three
  shapes:

  - **Distillations** — an experience the agent believes is worth keeping: "this
    flaky test fails when run in parallel, and serialising it fixed it"; "the
    migration needs a lock or the replica lags". Each arrives as a proposal with
    its evidence (which day, which activities) and a decision: **keep** (it
    becomes memory, retrievable later) or **discard**.
  - **Loops** — a *recurring* pattern, which is the thing a journal is uniquely
    placed to notice and the user usually is not: "every release week, the same
    three checks get run by hand", "the first hour of every day goes to email".
    A loop is the compressed form of many distillations; see the vocabulary
    below. Decision: **keep** (it becomes a standing observation the agent can
    act on) or **discard**.
  - **Improvements** — a concrete change to what the user is working on: "the
    release script does not gate on the tag" → a proposed todo. Decision:
    **accept** (it enters the todo list) or **reject**.

  This is the review that earns its place, because its output is state the agent
  will act on later. The card-stack review produces a label; this produces
  memory and work.

**Vocabulary borrowed from `loop-me`** (mattpocock/skills, MIT). These three
words do real work in the queue design, so they are used with their original
meaning rather than reinvented:

| Term | Meaning here |
| --- | --- |
| **Trigger** | What makes a loop happen again: an **event** (a new issue, a deploy) or a **schedule** (every Monday). Event triggers are usually the more useful signal, because the journal can see them as a repeating sequence. |
| **Checkpoint** | The human decision point. The review queue *is* the checkpoint. |
| **Push right** | Defer the checkpoint as far as it will go: the agent does all the reading, correlation, and drafting first, so the user is asked once, late, with everything prepared. A queue that asks the user to interpret raw activity has pushed left, and is a defect. |
| **Brief** | What a checkpoint shows: a decision-ready summary — what is claimed, why now, and a link down to the evidence. The user reads a brief, not a draft. |

**Push right is a requirement, not a style note.** Each review item must arrive
with its evidence assembled and its confidence stated, and the decision must be
a single act (keep / discard). If understanding an item requires opening the
underlying activities, the item is not ready to be shown.

**A loop is not a long task.** A long task (3.7) has a destination — "ship the
plugin" — and ends. A loop has no destination; it recurs, which is what makes it
worth compressing. The same activity trail can produce both, and that is fine:
the task is what you are doing this month, the loop is how you do this every
month.

**Schema for the review queue** (shipped as owned schema v3, since migrated
through v6):

```
review_items(id, kind, status, title, body, confidence, source_day,
             source_activity_ids, evidence, created_at, decided_at,
             decision_note, suppression,
             loop_occurrences, loop_span_days, loop_trigger)
  kind    = 'distillation' | 'loop' | 'improvement' | 'task_proposal'
  status  = 'proposed' | 'kept' | 'discarded' | 'accepted' | 'rejected'
  suppression = 'none' | 'soft' | 'hard'   -- see below
  loop_trigger = 'event' | 'schedule' | NULL   -- only for kind = 'loop'
```

`loop_occurrences` and `loop_span_days` are what make a loop arguable: "seen 4
times over 6 weeks" is a claim the user can check, where "you seem to do this a
lot" is not.

`kept` distillations and loops become rows in the memory table (phase 4);
`accepted` improvements become todos; `accepted` task proposals become long
tasks (3.7). All keep a link back to `review_items`, so "why does the agent
believe this" is always answerable.

**Discarding is a choice, not an erasure — decided.** A discarded item records
*how* it was discarded, because "not now" and "never again" are different
answers and the agent should learn the difference:

- **Discard once** (`suppression: 'soft'`) — the default on a plain reject. The
  item does not come back today, but the same idea may be proposed again later
  if the evidence is materially new (a different day, more occurrences, higher
  confidence). This is the right behaviour for "too early to judge".
- **Never propose this again** (`suppression: 'hard'`) — an explicit second
  action next to the plain reject. The agent stores the fingerprint (a
  normalized hash of kind + title + subject) and skips any future proposal that
  matches it, until the user clears the suppression list in settings.

The plain button says Discard; the secondary one says "Discard and don't
suggest again". Making the second choice deliberate is what keeps the first one
cheap.

**Exit criteria:** with `review.cards: 'never'`, the panel shows no card-review
badge anywhere; the distillation, loop, and improvement queues are reachable; deciding
an item changes retrievable state; a `hard`-suppressed item is never re-proposed
(a test replays the same evidence and asserts it is dropped); a `soft`-discarded
item *is* re-proposed when the evidence changes.

**Shipped in 0.7.0 (tagged `v0.7.0`):** the owned schema (version 3) stores
`review_items` with kind/status/confidence/evidence, `journal_review` exposes
list/propose/decide/unsuppress, and the `review-queue` skill teaches the
push-right proposal discipline. The hard/soft suppression rules, the confidence
floor, and the per-day cap are enforced and tested. The panel renders that queue
in the Journal insights view; it was read-only in 0.7.0–0.7.2. **0.7.3** made
it interactive in the panel: one decision route (keep/accept/discard/reject,
with "Don't suggest again" as the deliberate hard-suppressing second action), the
same decision composer the `journal_review` tool uses, and no
suppression-management surface (D6 stays agent-only). The `review.cards` switch
remains open.

**The marks at browse scale (0.9.0, landed).** The day view has rendered
the stored marks since 0.7.0; **0.9.0** extends the same records, read-only, to
the month cell and the week column — a compact rating strip and a goal marker,
with the day hover card carrying the goal target summary and the mark counts. It
adds no rating surface: the plugin still does not rate (there is no card stack,
so `review.cards` still has no surface), it only shows the marks Dayflow stored,
and it changes no schema, route, or default.

### Phase 3.6 — Privacy for cloud summarization

If the screen summary runs on a cloud model, a window the user marked private
must not leave the machine. Dayflow already does the capture-time version of
this, and it is worth copying the mechanism even though our capture lives
elsewhere.

**How Dayflow does it:** `Core/Recording/RecordingPrivacyPreferences.swift` keeps
a blocked bundle-identifier list (seeded with password managers: 1Password,
Bitwarden, Keychain Access, …). In `ScreenRecorder.swift` (around line 557) two
things happen per frame:

```swift
// 1. Foreground app is blocked → never capture the real pixels at all;
//    store a placeholder image instead and keep the duration.
if let blocked = RecordingPrivacyPreferences.frontmostBlockedApplication() {
    let placeholder = RecordingPrivacyPlaceholder.image(width:height:applicationName:)
    try appendFrame(placeholder, ...)
    return .succeeded
}

// 2. Otherwise exclude blocked apps' windows from the SCContentFilter,
//    so a visible-but-background blocked window never appears in the frame.
let excluded = RecordingPrivacyPreferences.blockedScreenCaptureApplications(in: cachedContent)
let filter = SCContentFilter(display: display, excludingApplications: excluded, exceptingWindows: [])
```

Note what it preserves: the time is still recorded, and a placeholder keeps the
frame count honest. Privacy hides *content*, not *duration*.

**What the plugin does instead** — it does not capture, so the exclusion belongs
at the summarization boundary:

- A `privacy_apps` list in the owned store (bundle id + display name), with the
  same password-manager seed and the same rule: **time is recorded, content is
  not summarized**.
- **Cloud models: redact. Local models: no redaction — decided.** The rule is
  about data leaving the machine, not about the plugin judging what is
  sensitive. An observation whose foreground app is on the list is replaced with
  a fixed placeholder ("private application, content withheld") before any
  request that can cross the network, and is left intact for a model the user
  runs locally. There is no third mode: a local model reading the user's own
  private window on the user's own machine is the point of running it locally.
  If a future provider is ambiguous (a "local" gateway that proxies out), it is
  treated as cloud; the default is the safe side.
- The activity card still exists and still has its duration, so totals and the
  calendar stay correct.

**The honest limitation, which the settings UI must state.** Blocking an app is
a rule about windows; it cannot be a rule about *content*. When a browser is not
blocked, nothing stops a page inside it — a webmail tab, an internal dashboard, a
patient record — from being summarized and sent. The same holds for a terminal
showing secrets, or a chat window with a private conversation. So the setting's
description says, in both languages:

> Marking an app private hides that app's own window from summaries sent to a
> cloud model. It cannot tell what is *inside* a browser tab or a document body.
> If you open private material in an app that is not marked, it will be
> summarized like anything else. Mark the app, or pause recording, when that
> matters.

That sentence is the feature. A privacy control whose limits are unstated is
worse than none, because it buys false confidence.

**Exit criteria:** an observation from a private app never reaches a cloud
request (asserted on the request bodies in a test) and does reach a local-model
request intact; its duration still appears in totals; the settings copy contains
the limitation text.

**Status at 0.7.3:** not implemented for pixels — no image is admitted yet, so
there is nothing to redact. `capture.pauseApps` already skips capture of a
matching app entirely (stronger than redaction), and cloud analysis stays off by
default until its own consent. 0.7.2 made a `local` or `cloud` consent
exercisable for the first time, but its contract is **text-only** (frontmost app,
window title, frame hash; no pixels), so it ships the 3.6 limitation copy next to
the analysis line instead of a redaction list — two locale keys: the text-only
disclosure, plus the cloud-only "the metadata leaves the Mac" sentence. 0.7.4's
close jobs send activity text only (never frames or window titles) behind that
same consent, so this status does not change. The `privacy_apps` list is **not**
on the 0.7.x line and is **not** on the 0.8.x line either: it was scoped for
image admission as **0.8.2**, but the owner did not answer D1/D2/D11, so the slot
is **deferred to the next line**
([`PATCH_PLAN_0.8.md`](PATCH_PLAN_0.8.md) §0.8.2). The analysis contract stays
**text-only**, and no `privacy_apps` list, `includeImages` key, or attachment
peer exists in the tagged tree.

### Phase 3.7 — Long-horizon task tracking

This is the piece that turns the journal from a record into a collaborator. A
**long task** is a goal that outlives a day: "port the recorder", "finish the
paper", "get the plugin published". The user defines it once; the journal then
recognises when the user is working on it and keeps a progress trail.

- `long_tasks(id, title, description, status, created_at, target_date,
   origin, proposed_by, accepted_at)`
  `origin = 'user' | 'agent'` — **the agent may propose tasks too, decided.**
- `long_task_sessions(id, task_id, day, activity_ids, minutes, note, created_at)`
- A **match setting** per task: how aggressively to claim an activity belongs to
  it. Matching is a small, inspectable step — category and app overlap first,
  then a model call only for the ambiguous cases — never "the model decided".

**Agent-proposed tasks.** Beyond the tasks the user writes, the agent watches for
work that is forming one ("four sessions this week, all on the same migration")
and proposes it as a task. The proposal goes to the **review queue** as
`kind = 'task_proposal'` — the same accept/reject gate as everything else, never
silently created. Accepting sets `origin = 'agent'` and `accepted_at`; the task
then behaves exactly like a user-written one. This is the same principle as the
distillation queue: the agent may notice, only the user may decide.

**In the summarization prompt.** The screen-summary step is where the signal is
freshest, so the prompt carries the active long tasks and is asked to tag each
observation with zero or more task ids, plus whether the work advanced, stalled,
or changed direction. This is the "if it is handling that thing, update the
task" behaviour the owner asked for, and it costs one prompt section, not a
second pipeline.

**Next-step suggestions.** From a task's session trail the agent can propose the
next concrete step ("the last three sessions all ended in the same test failure;
the next step is probably fixing the fixture"). Suggestions are proposals in the
review queue — same accept/reject gate as improvements — never silent edits.

**Exit criteria:** creating a task and working on it for a day produces sessions
attached to it without manual tagging; a task with no activity for N days
surfaces as "stalled"; an agent-proposed task appears in the review queue and
does not exist as a task until accepted; every suggestion lands in the review
queue rather than being applied.

**Shipped in 0.7.0 (tagged `v0.7.0`):** the `long_tasks`/`long_task_sessions`
schema (version 4), `journal_task` (create/list/get/update/attach/detach/suggest),
stalled detection after seven days, explainable category/app matching as a
`suggest` step, and review-queue `task_proposal` acceptance creating the task in
the same transaction. Sessions are attached by the agent from an inspectable
`suggest` result rather than tagged silently; the Journal insights view already
adds a task and offers a post-add history scan → link flow over the owned
journal. **0.7.3** completed the panel half: an attached day can be detached
(without deleting activities) and the review queue can be decided in place.
Summarization-prompt tagging and automatic matching remain open.

**Not extended by 0.9.0:** the month/week read-only layer above renders the
day's goal and review marks, not tasks or sessions. A month/week task trail
(sessions per task over time) would be a new product surface, needs its own
patch, and is not scheduled; long tasks stay in the day view and the Journal
insights view.

### Phase 4 — The memory layer (the actual product)

This is where the plugin stops being a journal viewer. Three mechanisms, in
increasing ambition. dsh supports all three without forking the host:

**(a) Retrieval, on demand.** A `memory_search` tool over the owned journal:
"what did I do last time I touched auth", "how long do migrations usually take
me". Chunked summaries + FTS5 (SQLite built-in, no dependency) is enough to
start; embeddings are an upgrade, not a prerequisite.

**(b) Injected context, per turn.** `systemPrompt.context({ text })` accepts a
function evaluated at **each assembly**, so the plugin can inject a small,
budgeted "what this person is working on right now" block — current day's
activities, open intentions, last week's recurring pattern — without the model
having to call a tool. This is the mechanism that makes the agent feel like it
remembers. It must be strictly budgeted and cached; the host pays for it every
step.

**(c) Reflections, written back.** After a day or a week, generate a compact
reflection (what happened, what repeated, what stalled) and store it as an
entry in the owned store, not only in the prompt. The next session retrieves it
instead of re-deriving it. **This is the compression the owner asked for**:
patterns are distilled once and reused, instead of replaying raw days forever.

**(d) Memory is written as history, not as the present.** This rule comes from
`chief-of-staff` (mattpocock/skills, MIT) and it is the single most effective
defence against the top risk, memory that is confidently wrong:

- Every stored claim carries the date it was observed: "on 2026-10-13, the
  release script did not gate on the tag", never "the release script does not
  gate on the tag".
- When something changes, **append a new dated claim and mark the old one
  superseded**. Never rewrite an old claim. A memory that mutates is a memory
  whose current value cannot be trusted; a memory that accretes can be read at
  any past date.
- The reason is mechanical, not stylistic: the journal is always behind reality,
  and it cannot know when it has fallen behind. "Currently" is a claim the data
  cannot support. A dated claim is one it can.
- Retrieval therefore returns claims *with* their dates and supersede status, and
  the injected context says "as of <date>" rather than presenting a fact as
  still true. A claim past its usefulness is not deleted; it is superseded or
  aged out by the lint pass below.

**Ingest / Query / Lint.** The memory is maintained by three operations, not
just written to:

- **Ingest** — when something durable is learned (a kept distillation, a new
  loop, a user correction), update every claim it touches, not only add a row.
- **Query** — before proposing anything, read the existing claims; if the answer
  produced is worth keeping, store it rather than leaving it in context.
- **Lint** — a periodic pass (a scheduled job, using `dsh-tool-schedule`) that
  looks for contradictions between claims, claims superseded by newer evidence,
  and claims nothing references. Without this the store only grows; with it, the
  store stays arguable.

**Suggested memory schema** (append-only):

```
memory_claims(id, kind, subject, body, observed_on, recorded_at,
              source_review_item, source_days, confidence,
              superseded_by, superseded_on)
  kind = 'distillation' | 'loop' | 'preference' | 'correction'
  observed_on   -- the day the claim describes (what the user can check)
  recorded_at   -- when the agent wrote it down (for audit, not for reading)
  superseded_by -- the id of the claim that replaced this one, or NULL
```

Every read path filters `superseded_by IS NULL` unless it is deliberately asking
for history. The claim is never updated in place; a change is a new row plus a
pointer.

**Exit criteria:** a fresh session, with no prior conversation, answers "what am
I usually doing at this hour" and "what did I keep postponing" from memory
alone; a test asserts the injected block stays under its byte budget; and a test
asserts that superseding a claim leaves the old row intact with
`superseded_by` set, so retrieval at an older date still answers correctly.

**Shipped in 0.7.0 (tagged `v0.7.0`):** the `memory_claims` schema (version 5),
`journal_memory` (add/search/list/supersede/forget), append-only dated claims
with `superseded_by`/`superseded_on`, FTS5 retrieval with a `LIKE` fallback, and
review-kept distillation/loop promotion into memory, the budgeted dynamic
context (4b: 1000-byte cap, 60-second cache, nothing injected when empty), and
reflections (4c) stored in the owned journal so later sessions read a compiled
summary instead of replaying raw days. The read-only lint is implemented as
`journal_memory` `action: "lint"`; the panel's in-panel insights view renders
review items, tasks, claims, and reflections. The scheduled lint job **landed
in 0.7.5** (`v0.7.5`, `f117cdc`) and is recorded in
[PATCH_PLAN.md](PATCH_PLAN.md): it turns the read-only lint into a weekly
advisory pass whose findings become review proposals (at most one per claim per
week, never more than three per pass) and whose digest is written into the
weekly brief — schema v10, and no claim is ever written by it (D8/D9). With it,
phase 4's ingest/query/lint maintenance loop is complete on the 0.7.x line; the
remaining phase-4 work is the cutover, not the lint.

**The cutover, and where it now sits.** The Phase 4 default (`source: owned`
when capture is enabled and no Dayflow database exists) is **not** on the
0.7.x line. 0.7.6 rehearsed it — `npm run rehearsal` walks the fixture chain
(capture → analysis → day close → day insights → weekly lint → weekly brief →
reopen), passed **20/20**, and `docs/CUTOVER_REHEARSAL.md` carries the pass/fail
checklist and the record table (permission, frames, cards, standup, brief,
reflection, queue, restart with no data loss); the fixture run needs no screen
permission, network, or model. It flipped nothing. The real cutover was scoped as
**0.8.3** and owner-gated on D10 plus a real captured week on a fresh profile
with no data loss; the owner did not answer D1/D2/D10 before the 0.8.x close, so
the slot was **deferred to the next line** ([`PATCH_PLAN_0.8.md`](PATCH_PLAN_0.8.md)
§0.8.3 and §0.8.4 G). **That deferral ends on 2026-11-30:** the owner's goal
*"装上即取代 Dayflow app"* answers **D10**, and **Phase 4's cutover is now
owner-directed and cut** — **0.11.0 landed at `v0.11.0` in this release round**
with the mechanics
(the `source: owned` auto-selection for a capture-enabled profile with no
Dayflow database, the panel naming the active source, the first-run guide and
its two setup actions — the 19th and 20th panel routes — docs and tests, plus the
folded 0.10.0 cloud/multi-model scope), **the install-ready `v0.11.1`**
(cut earlier in this release round as the 24th tag) carries the two post-tag
first-run fixes and the existing-Dayflow migration onboarding on top of those
mechanics — so an install can move the app's history and switch to the owned
journal from the panel — **and the install-ready follow-up `v0.11.2`** (this
round's 25th tag) carries the permission-aware first-run card, its **Open System
Settings** deep link, and the migration smoke tooling, **the owner's real
captured week then runs on `v0.11.2`** (zero data loss, first-run walkthrough,
including the permission-denied card), and **1.0.0** is the
replacement release after that week passes — [`PATCH_PLAN_1.0.md`](PATCH_PLAN_1.0.md).
No default is flipped in a tagged tree yet, and **D11 (image admission) stays
open and off this line**, so the replacement ships text-only. A capture-only
week (`consent: none`) is a narrower variant the owner may choose instead; the
analysed week is the one the Phase 4 acceptance describes.

### Native port — capture and analysis inside the harness

The owner selected the full port (option C): move Dayflow's own capture →
analysis → cards → briefs pipeline into `dsh-plugin-dayflow`, so the owned journal
can be the source of truth and the Dayflow app becomes optional. The plan,
including the privacy/consent design, schema migrations, phases, acceptance
criteria, and cost caps, lives in [`NATIVE_PORT.md`](NATIVE_PORT.md). Phase 0
(the feasibility spike) and Phase 1 (the capture engine) landed in 0.7.0
(tagged `v0.7.0`): the capture provider (now including a lazily compiled Swift
helper that captures frames with a 64-bit dHash and screen-lock/display-sleep
state) and its local smoke script, schema v7 `capture_state`, the
`capture`/`analysis`/`automation` config skeleton (capture off by default), the
insights capture status/pause line, and the engine itself — an interval timer
wired into the plugin lifecycle only when `capture.enabled` is true, which skips
paused, locked, idle, and `pauseApps` ticks, dedupes with dHash, writes frames
under `$DSH_HOME/dayflow/frames/` plus `screenshots` rows, caps the day, and
sweeps retention. Phase 2's foundation landed in 0.7.1 (tagged `v0.7.1`) behind
the consent gate: owned schema v8 `analysis_jobs`, the five `analyse/` modules
(window grouping, strict JSON contract, sessionisation, idempotent writes,
retries, the per-day call cap, and frame release at `keepFramesDays: 0`), and the
pure consent gate; the contract is **text-only** (frontmost app, window title,
frame hash) and nothing runs on its own. **0.7.2** made it visible and operable:
the analysis worker/timer, the text-only host `llm` adapter over
`ctx.llm.stream`, `GET /api/dayflow/analysis/status`, one analysis line under
the capture line in the insights view (with the privacy disclosure),
`/dayflow-analyze`, the budget ledger read from `analysis_jobs`, and
`analysis.intervalMinutes`; no schema change (v8), and skipped jobs stayed
terminal on the 0.7.x line (the skipped-window catch-up, the token-cap gate, and
the 04:00 day tail **landed in 0.8.0**, closing the 0.7.2 debt). **0.7.3** added
no native-port work: it is the panel's interactive layer (review decisions and
task-session attach/detach) and touches neither capture nor
analysis. **0.7.4 has landed and is native port Phase 3** (text-only
automation): a daily close writes the standup into `daily_standup_entries`, a
daily insight pass writes one reflection, at most three review proposals and
high-confidence task sessions, and the weekly close writes one `briefs` row;
schema **v9** adds `automation_runs` + `briefs`; the scheduler runs at
`automation.dailyAt` (04:00) and `automation.weeklyOn`, with the catch-up window
`automation.catchUpDays` (1–30, default 2) and missed days older than it marked
`skipped`, never fabricated; a pure text-analysis gate reuses
`analysis.enabled`/`analysis.consent`/provider/model and the close jobs send
activity text only — never frames or window titles — while the scheduler mounts
inside the existing capture+analysis+`llm` block, so a default profile still
runs nothing. That patch also adds `GET /api/dayflow/automation/status` (route
set 18) and `/dayflow-run-close`. **0.7.5** added the scheduled weekly memory
lint and its digest (schema v10, proposals only, no claim writes) as part of the
weekly close, so the text-only automation slice now covers the whole maintenance
loop; **0.7.6** closed the line — seven GitHub Releases, reconciled docs, and the
Phase 4 cutover rehearsed in `docs/CUTOVER_REHEARSAL.md` — without flipping a
default. **0.8.0** is the first patch of the current line and it closed the three
analysis-ledger follow-ups, still text-only and with no schema, route, command,
tool, skill, config key, or default change (521 tests): the token budget is a
post-call gate with a pre-call already-spent guard and `budget-tokens` skips, a
repaired consent or provider replays today's and yesterday's transient skips,
and the 04:00 boundary runs one bounded yesterday tail behind the
`analysis_tail_checked_on` checkpoint. The remaining native work is recorded in
[`PATCH_PLAN_0.8.md`](PATCH_PLAN_0.8.md): **0.8.1** is the briefs reading view
(**landed**, `v0.8.1`, 537 tests), **0.8.2** would have admitted images and
**0.8.3** would have been the cutover itself (both are now **deferred to the next
line** — the line stays text-only and no default flips), and **0.8.4** closed the
line; the **0.9.x line's functional scope is closed at `v0.9.1`** (0.9.0's
month/week goal and rating surfaces, and 0.9.1's close-history surface — the last
item this section's *Missing* list recorded as a stored-data read gap; see
*0.9.x iterations*, where the post-close 0.9.2 host-compatibility maintenance
patch is recorded), and **1.0.0 follows the real captured week on the
install-ready `v0.11.1` tag** on the cutover
line ([`PATCH_PLAN_1.0.md`](PATCH_PLAN_1.0.md)), which
the owner's 2026-11-30 replacement goal opened by answering D10.
The phasing above (Phase 5 and later) is untouched by these lines until the
native path lands.

### Phase 5 — Personalization that acts

Only after 4 is trustworthy. **Not on the 0.7.x or 0.8.x line:** no patch
above starts it; it remains a proposal.

- **Planning**: turn open intentions and observed patterns into proposed tasks
  (the agent already has `dsh-tool-schedule` and a jobs system available).
- **Recaps**: daily/weekly briefs generated from the owned store, replacing
  Dayflow's `DailyBrief`/`Weekly` logic with the plugin's own. (0.7.4 ships the
  generation itself — standup into `daily_standup_entries`, weekly brief into
  `briefs`; Phase 5 is what would act on top of those stored briefs.)
- **Progressive memory**: promote repeated reflections into durable "how I work"
  notes, deduplicated, with a decay/review policy so the prompt does not fill
  with stale self-description.

## Patch iterations (0.7.x, line closed)

0.7.0 closed the long development line; `main` then moved to small tagged
patches so every change is reviewable, testable, and revertible on its own.
**0.7.1–0.7.6 landed and the line is closed**: `v0.7.6` (`007c287`) is the last
tag, all seven tags have GitHub Releases, and the package is still not on npm
(D7 unanswered). The per-patch execution record — deliverables at file level,
acceptance assertions, decisions and safe defaults, risks and rollback — is
[`PATCH_PLAN.md`](PATCH_PLAN.md) (frozen history). One line each:

| Patch | Theme | Roadmap item | Status |
| --- | --- | --- | --- |
| 0.7.1 | Analysis foundation: the `analyse/` modules, consent gate, schema v8 `analysis_jobs`, fake-adapter tests; text-only, skipped jobs terminal — nothing leaves the machine | Native port Phase 2 | landed |
| 0.7.2 | Analysis visible: worker timer, text-only host `llm` adapter, analysis status route and panel line, budget ledger, `/dayflow-analyze`; no schema change | Native port Phase 2 | landed |
| 0.7.3 | Interactive insights: decide review items and attach/detach task sessions in the panel — three POST routes, one shared decision module, no schema change or model call; panel routes 14 → 17, 425 tests | Phase 3.5 / 3.7 remain | landed |
| 0.7.4 | The day closes itself: schema v9 `automation_runs` + `briefs`, daily standup and weekly brief, a daily insight pass (reflection, ≤3 proposals at ≥0.6 confidence, high-confidence task sessions), and the scheduler with `automation.catchUpDays` (1–30, default 2); panel routes 17 → 18, `/dayflow-run-close`, 477 tests | Native port Phase 3 | landed |
| 0.7.5 | Scheduled memory lint and the weekly digest: schema v10 (`automation_runs` accepts `lint`, plus `briefs.payload_json`), a weekly advisory pass that proposes at most one item per claim per week through the existing queue rules and never writes a claim, and a Memory-health paragraph in the weekly brief; no route, command, tool, or entry change (18 routes, 5 commands), 493 tests | Phase 4 lint remainder | landed |
| 0.7.6 | **landed** (`v0.7.6`, `007c287`) — Release and compatibility close: seven GitHub Releases (`v0.7.1`–`v0.7.5` backfilled from the corrected CHANGELOG, `v0.7.6` cut by the release tool), npm settled without publishing by default (D7 unanswered), docs reconciliation, the Phase 4 cutover rehearsed in `docs/CUTOVER_REHEARSAL.md` plus the repo-side `npm run rehearsal` (20/20 checks, not shipped), the config-defaults audit, and both CI legs + `check:package` green; no plugin-source, schema, route, config, or default change (494 tests, 18 routes, 5 commands, schema v10) | Release closure / Phase 4 rehearsal | landed |

The line's landed record, kept from the status history this roadmap carried while
the line was open (the intent, not a second changelog): 0.6.0 shipped the read
path of Phases 1+2 — the owned schema, its forward migration, the Dayflow
importer, and the owned read backend. 0.7.0 is the phase baseline: it closed the
Phase 3 read gap (`dayflow_journal`, `dayflow_goals`, `dayflow_observations`,
`dayflow_review_ratings`), landed the Phase 3.5/3.7/4 **storage and tool** slices
(the review queue, long tasks, dated append-and-supersede memory, reflections,
the budgeted memory context, and the read-only lint), added the Journal insights
view, and landed native capture Phase 0/1 (provider + engine, default off,
schema v7). 0.7.1 added the native port Phase 2 foundation (schema v8, the
`analyse/` modules, the consent gate; text-only, skipped jobs terminal); 0.7.2
made it visible (worker, text-only host `llm` adapter, status route, panel line,
budget ledger, `/dayflow-analyze`; 408 tests, 14 routes); 0.7.3 made the insights
view interactive (review decisions, task-session attach/detach; 425 tests, 17
routes); 0.7.4 made the day close itself (schema v9, text-only automation, the
scheduler with `automation.catchUpDays`, the fifth command; 477 tests, 18
routes); 0.7.5 added the scheduled weekly memory lint and its digest (schema
v10, proposals only, no claim writes; 493 tests); 0.7.6 closed the line as this
table's last row records (494 tests). Every tag on the line was default-safe,
none changed a default, and none is on npm.

Ordering note: the interactive panel (0.7.3) landed **before** the automation
that fills the review queue (0.7.4), because a queue whose only decision path is
an agent turn becomes the chore Risk 7 warns about. The Phase 4 default cutover
was never part of this line — it belongs to the next minor release after a real
week of capture. The three analysis-ledger items (skipped-window catch-up, the
token cap as a gate, the 04:00 day tail) were deliberately not in 0.7.2–0.7.5,
kept as single-theme patches, and **landed in 0.8.0** because they needed no
owner answer. 0.7.4's own catch-up is about missed **close jobs**
(`automation_runs`) and is bounded by `automation.catchUpDays`; it is not a
replay of analysis-ledger skips. Image admission (pixels need a host attachment
peer plus a vision contract) and the Phase 4 `source: owned` default flip were
scoped as **0.8.2** and **0.8.3**, both owner-gated; the owner did not answer
D1/D2/D10/D11, so both are **deferred to the next line**, and the 0.8 analysis
contract stays text-only. The cutover, not the lint, is the remaining Phase 4
work.

**Deferred from the 0.7.x line, now landed or deferred again:** the three
analysis-ledger follow-ups **landed in 0.8.0**; the briefs reading view
**landed in 0.8.1**; image admission (**0.8.2**) and the Phase 4 `source: owned`
default flip (**0.8.3**, owner-gated on D10 plus a real week) are **deferred to
the next line** — the owner did not answer D1/D2/D10/D11, so neither carries a
0.8 tag. None was in a 0.7.x patch; 0.7.6 only rehearsed the cutover. The 0.8.x
plan is [`PATCH_PLAN_0.8.md`](PATCH_PLAN_0.8.md).

## 0.8.x iterations

The 0.7.x line is closed and the 0.8.x line is closed at `v0.8.4`. **0.8.0 and
0.8.1 landed; 0.8.2 and 0.8.3 are deferred to the next line; 0.8.4 landed as
the line's release close** (docs and release artefacts only, no code). Its
execution plan is
[`PATCH_PLAN_0.8.md`](PATCH_PLAN_0.8.md): patch-level deliverables, acceptance
at the assertion level, the gates and owner decisions, the version-slot rule (an
unanswered owner-gated slot is deferred in 0.8.4, not renumbered), and the next
line's prerequisites (§0.8.4 G). One line each:

| Patch | Theme | Roadmap item | Status |
| --- | --- | --- | --- |
| 0.8.0 | Analysis ledger follow-ups: the token budget becomes a post-call gate (with a pre-call already-spent guard), transient skips replay inside today and yesterday, and the 04:00 boundary gets a one-shot day tail behind the `analysis_tail_checked_on` checkpoint; no schema, route, command, config key, or model change | Native port Phase 2 remainder / analysis ledger | **landed** — `v0.8.0` (`f4191b9`), GitHub Release (Latest until 0.8.1), 521 tests (494 → +27) |
| 0.8.1 | Briefs reading view: the stored day/week briefs join the existing insights payload (an additive `briefs` array on `/api/dayflow/insights`), one read module (`src/briefs/read.ts`), one read-only expandable section in the existing view; no new route, tab, or model call; 537 tests (521 → +16) | Phase 3 standup/brief surface | **landed** — `v0.8.1` (`af002c3`), GitHub Release (Latest until `v0.8.4`), 537 tests |
| 0.8.2 | Image admission: an optional host attachment/vision contract, the `privacy_apps` redaction list, the 3.6 limitation copy, `includeImages: false` by default; scope kept, no config key/schema/peer shipped | Native port Phase 2 image slice / 3.6 | **deferred to the next line** — D1/D2/D11 unanswered; never started; no 0.8 tag |
| 0.8.3 | Phase 4 cutover: `source: owned` default for a fresh capture-enabled profile, the first-run walkthrough, the real week | Native port Phase 4 / 1.0.0 prerequisite | **deferred to the next line / 1.0.0 prerequisite** — D1/D2/D10 unanswered; no default flipped; no 0.8 tag |
| 0.8.4 | Release close: a release for every shipped tag, the npm decision with no publish by default, docs reconciliation, the deferred slots named, and the next line's prerequisites recorded; flips nothing | Release closure | **landed** (`v0.8.4`) — the line's last patch |

Order rationale: 0.8.0 went first and shipped — decision-free, it paid the three
debts 0.7.2 left and made the money ledger honest before anything could flip a
default; 0.8.1 came second and shipped — the decision-free visible win that makes
0.7.4/0.7.5's stored output readable; the owner-gated 0.8.2/0.8.3 were to follow
in the roadmap's order, with the default flip last among the functional patches,
but the owner did not answer and both are deferred rather than renumbered; 0.8.4
closed the line and flipped nothing. The line's tags are exactly `v0.8.0`,
`v0.8.1`, and `v0.8.4`. 0.8.0 was tagged whole, so the pre-tag renumbering
window is closed; from the first tag of the line, slots are deferred rather than
renumbered.

**The 0.8.0 record (kept as landed history).** Tag `v0.8.0` (`f4191b9`), GitHub
Release Latest at the time, 521 green tests, schema v10, 18 routes, 5 commands.
It shipped the three ledger follow-ups in the plan's implementation order —
token gate, then catch-up, then day tail — with one addition the plan did not
have: a pre-call token-already-spent guard between the call gate and the call,
so a later run or the day tail cannot spend a second crossing call. The catch-up
landed as a bounded worker-level pass in the new `src/analyse/skips.ts`
(`TRANSIENT_SKIP_REASONS`, `isTransientSkipReason`,
`replaySkippedAnalysisWindows`) covering today and yesterday, not as a relaxed
pipeline idempotency branch; the 04:00 tail keeps its
`capture_state.analysis_tail_checked_on` checkpoint, written only for a
non-blocked run, and the worker's order is today's run → catch-up (only when
that run was not blocked) → day tail. No `jobs.ts` or `panel-contract.ts` change
was needed; the analysis status payload gained the additive `tokenBudgetExhausted`
field and the panel one amber state. No schema, route, command, tool, skill,
config key, peer, or default changed, and the line stays text-only. The full
deviation list is in [`PATCH_PLAN_0.8.md`](PATCH_PLAN_0.8.md) §0.8.0.

**The 0.8.1 record (kept as landed history).** Tag `v0.8.1` (`af002c3`), GitHub
Release Latest until `v0.8.4`, 537 green tests (521 at 0.8.0), schema v10, 18
routes (9 GET + 9 POST), 5 commands, 23 tools, 8 skills, npm still 404. The
briefs reading view landed as one additive payload field plus one read module
plus one read-only section: `PanelInsights.briefs: PanelBriefSummary[]`;
`src/briefs/read.ts`'s
`listPanelBriefs` (and the `readPanelBriefs` reader the payload path uses) merge
`briefs` rows with native `daily_standup_entries`, normalise standups to day
entries, de-duplicate per `(kind, period_key)` with the stored brief winning,
sort newest-period-first, cap at 10, answer `[]` for a missing or unreadable
journal without creating it, and degrade a malformed payload instead of throwing;
the panel's insights view gains one expandable Briefs block after reflections,
with no tab, button, route, config key, schema version, host peer, or model call.
The six deviations from the plan's sketch (the type's home, the extra
`readPanelBriefs` export, the clock-free `now`, the plain-`body` standup
fallback, the button/`aria-controls` row, and the seven locale keys) and the 16
new test cases are recorded in
[`PATCH_PLAN_0.8.md`](PATCH_PLAN_0.8.md) §0.8.1.

## 0.9.x iterations

The 0.8.x line is closed, and the 0.9.x line's **functional scope** is closed at
`v0.9.1`; the line is reopened once, for the decision-free maintenance patch
**0.9.2 — DSH `0.2.2-rc.5` compatibility — which has landed**. **0.9.0 —
month/week goal and rating surfaces — landed** (`v0.9.0`, 544 tests); **0.9.1 —
the close-history surface — landed too** (`v0.9.1`, 557 tests), making the stored
day/week/lint close history readable in the existing insights view. The earlier
docs-parity candidate for 0.9.1 was withdrawn; the functional line closed at its
second tag. Its execution plan is
[`PATCH_PLAN_0.9.md`](PATCH_PLAN_0.9.md): patch-level deliverables, acceptance at
the assertion level, the frozen-contract rule with its two declared exceptions
(values in `PanelDay`'s already-declared optional fields; one additive `closes`
list on the insights payload), the three-route agreement test, and the rule that
owner-gated work does not enter 0.9. One line each:

| Patch | Theme | Roadmap item | Status |
| --- | --- | --- | --- |
| 0.9.0 | Month/week goal and rating surfaces: the month and week payloads fill `PanelDay.goal`/`ratings` from the same readers the day route uses, and the client renders them read-only — a goal marker and rating dots in the month cell and the week column, the goal summary and review marks in the day hover card; no schema, config key, route, command, tool, skill, default, host peer, or model call; 18 routes and 5 commands unchanged | Phase 3 goal/rating read surfaces (the last stored-data panel gap) | **landed** — `v0.9.0` (`d0f9b5a`), GitHub Release (Latest until 0.9.1), 544 tests (537 → +7); shipped shape and deviations in [`PATCH_PLAN_0.9.md`](PATCH_PLAN_0.9.md) §0.9.0 |
| 0.9.1 | Close-history surface: the recent scheduled closes the automation already records (day close, week close, weekly memory lint) join the existing insights payload as one additive `closes` list, and the existing view gains one read-only Close history block; no new route, schema, config key, command, tool, skill, peer, write path, or model call | Native port Phase 3 remainder / §1 Missing (close-history surface) | **landed** — `v0.9.1`, 557 tests (544 → +13); shipped shape in [`PATCH_PLAN_0.9.md`](PATCH_PLAN_0.9.md) §0.9.1 |
| 0.9.2 | DSH `0.2.2-rc.5` compatibility (maintenance): declare `0.2.2-rc.5` in `dsh.compatibility.dshReleases`, move the seven DSH SDK dev dependencies and the lock from `0.2.1-rc.2` to `0.2.2-rc.5`, add the three client host peers as devDependencies for clean `npm ci` resolution, apply a minimal adaptation only if the new typings require one, and re-run suite/typecheck/build/package; no behaviour, default, schema, config key, route, command, tool, skill, runtime dependency, or host peer change | Maintenance — host-compatibility fix (decision-free) | **landed** (`v0.9.2`) — after the tag/Release the line returns to maintenance |

Order rationale: 0.9.0 went first and landed because it was the only remaining
decision-free item with a real user-visible payoff — the data and the wire types
already exist, so it is a renderer plus an equality test, not new behaviour — and
it closed the last stored-data gap the panel had. 0.9.1 closed the last stored
history the native port recorded as missing, still with no route or decision.
The `dsh dayflow import` CLI is deliberately **not** on this line: it is a new
entry point (5 → 6 commands) whose acceptance belongs beside the cutover's
no-Dayflow runbook. The functional line stops at 0.9.1 because everything further
needs the owner or is a new write/entry surface; the 0.8.4 close's own
advice was "ship the decision-free month/week goal and rating surfaces as 0.9.0
and stop there." **0.9.2 is the one post-close exception, and it is not a theme:**
the harness itself moved to `0.2.2-rc.5` after the tag, so the declared cohort,
the dev dependency pins, and the verification record are no longer true statements
about this tree. Fixing that is maintenance in the narrow sense the pause allows
— verification and necessary fixes only — and it ships nothing a user can see,
configure, or decide.

**The line's tags at this revision:** **`v0.9.0`** (2026-11-27, commit
`d0f9b5a`), **`v0.9.1`** (2026-11-27, annotated tag on commit `ce0827e`, the
functional close; GitHub Release Latest until 0.9.2), and **`v0.9.2`**
(2026-11-27, annotated tag on commit `ccac653`, the maintenance fix; GitHub
Release **Latest**). Each has a GitHub Release, so the repository trail was
**22 tags / 22 Releases** at the 0.9.2 close (23 after the `v0.11.0` cut, 24
after the `v0.11.1` cut) and
the line returned to maintenance after the
`v0.9.2` cut. The functional line stays closed at `v0.9.1`.

**The 0.9.0 record (kept as landed history).** Tag `v0.9.0` on `d0f9b5a`, GitHub
Release (Latest until 0.9.1), 544 green tests (537 at 0.8.4, so +7 in 2 files:
two panel route tests and five `client-format` cases), schema v10, 18 routes
(9 GET + 9 POST),
5 commands, 23 tools, 8 skills, no new host peer, npm still 404. The patch shipped
one feature commit (`38178c5`, *feat(panel): show the stored goal and review
marks on month and week*) plus the release commit: the month and week payloads
now attach the day route's own `goal`/`ratings` on the connection they already
open (`goal: null` / `ratings: []` when the user recorded nothing), and the
client renders them read-only — a goal marker plus up to three rating dots (full
count in the marker's accessible label) and a goal summary plus the marks in the
month hover card, and a compact goal chip plus dot row in the week column's meta
line. No route, command, tool, skill, schema step, configuration key, default,
dependency, or host peer changed, and no model is called; the panel keeps one
entry and 18 routes. The docs travelled with the tag (README/README.zh,
`docs/PANEL.md`, `docs/ARCHITECTURE.md`, CHANGELOG, this roadmap, and
[`PATCH_PLAN_0.9.md`](PATCH_PLAN_0.9.md)). The presentation deviations from the
design sketch — the three-dot cap, no extracted hover body, and `ratingColor`
kept as a duplicate of the day view's local map — are recorded in
[`PATCH_PLAN_0.9.md`](PATCH_PLAN_0.9.md) §0.9.0 *Landed shape and deviations*.

**The 0.9.1 record (kept as landed history).** Annotated tag `v0.9.1` on commit
`ce0827e` (`chore(release): 0.9.1`), whose feature commit is `be7a10c`
(*feat(panel): read the stored close history in the insights view*); GitHub
Release **Latest until 0.9.2**, 557 green tests (544 at 0.9.0, so +13 in 3
files: eleven cases in a new `tests/automation-read.test.ts`, one payload case in
`tests/panel-insights.test.ts`, and one copy case in
`tests/client-format.test.ts`), schema v10, 18 routes (9 GET + 9 POST),
5 commands, 23 tools, 8 skills, no new host peer, npm still 404. The patch made
the automation ledger readable: `PanelInsights.closes: PanelCloseSummary[]` is
one additive list (the 0.8.1 `briefs` precedent), produced by the new
`src/automation/read.ts` (`readPanelCloses`/`listPanelCloses`) from the store's
existing `listAutomationRuns` — no new SQL and no `src/automation/store.ts`
change. Each entry is `{job, day, status, attempts, error?, updated_at}`: newest
`updated_at` first with ties by descending row id, capped at 10 by default (the
reader accepts a 1–20 limit), a stored error clamped to 500 characters, and no
row id, `created_at`, or stored `payload` on the wire. A missing, blank, or
unopenable journal answers `[]` and creates no file; a corrupt ledger row is not
silently dropped — the store's strict mapping surfaces `database_error` and the
route answers a JSON error (503) rather than a shorter history that would read as
complete. The client renders one read-only **Close history** block after
**Briefs**: a job badge (Day close / Week close / Lint), the day or the week's
date range, the localized status, the attempt count when a close needed more
than one, the truncated error summary with the full message in its
`title`/`aria-label`, and the updated date; failed and skipped rows carry one
restrained amber tone, and nothing becomes a button — no retry, no re-run, no add
row, no decision row. Both dictionaries carry the copy, and the block adds no
route, tab, header button, schema step, configuration key, default, dependency,
or model call. The docs travelled with the tag (README/README.zh,
`docs/PANEL.md`, `docs/ARCHITECTURE.md`, `docs/NATIVE_PORT.md`, CHANGELOG, this
roadmap, and [`PATCH_PLAN_0.9.md`](PATCH_PLAN_0.9.md)). The deviations recorded
against the section's sketch — the strict bad-row semantics instead of a
tolerance, the row-local client helpers kept in `insights.tsx`, and the two
`closes: []` literals in `tests/panel.test.ts` — are in
[`PATCH_PLAN_0.9.md`](PATCH_PLAN_0.9.md) §0.9.1.

**Not on 0.9.x (owner-gated or a new surface):** image admission (D1/D2/D11; the
former 0.8.2 scope), the Phase 4 `source: owned` cutover (D10 plus a real
captured week; the former 0.8.3 scope), any npm publish (D7), the `dsh dayflow
import` CLI, and the owned-journal write path. The 1.0.0 prerequisites — a real
captured week, **D10**, **D1/D2**, **D11**, **D7**, and the first-run/rollback
runbook — were unchanged and untouched by this line; they remain in
[`PATCH_PLAN_0.8.md`](PATCH_PLAN_0.8.md) §0.8.4 G and are restated in
[`PATCH_PLAN_0.9.md`](PATCH_PLAN_0.9.md) §4 (the owner has since answered D1
`cloud` and D7 `yes` and partially D2, and §0.10.x and §Next line above record
the updated status).

### After 0.9.1 — maintenance, paused pending owner decisions

**`v0.9.1` was the last planned *functional* tag, and the project went into
maintenance; the one post-close exception is the 0.9.2 host-compatibility patch
described below.** It was **paused pending the owner's answers, not abandoned**:
the plugin works at its current scope (readable journal, briefs, review queue,
panel views, native capture and text-only analysis on the safe defaults), every
tag has a Release, and the suite is green (re-run at this revision, after the
post-tag guard: **558 pass, 0 fail** — **557** at the `v0.9.2` tag) — but
everything left is owner-gated, a new product surface, or not
worth a release, so no `0.10.0` or `1.0.0` was opened then. The `0.9.2`
compatibility patch is not a counter-example: it was opened by the harness's own
version move *after* the evaluation below, changes no default, ships nothing a
user can see or configure, and needs no owner answer. The next action at that
revision was the single five-question list in
[`OWNER_DECISIONS.md`](OWNER_DECISIONS.md). This section records the evaluation
that reached that conclusion, so a later round does not re-litigate it. **The
pause ended on 2026-11-27** — D1 (`cloud`) and D7 (`yes`) answered, D2 partially
answered — and the 0.10.x line opened (see *After 0.9.2 — the pause ends: 0.10.x
opens*).

**Decision-free candidates evaluated at this revision — none worth a tag.** Each
was judged against three tests: is the change user-visible? is there a real risk
or defect? is it worth a tag? The verdicts:

| Candidate | What it is | Verdict |
| --- | --- | --- |
| `dsh dayflow import` CLI | One command over the existing `journal_import` importer; a new entry point (5 → 6 commands) | **Deferred, not patch material here.** Decision-free, but it is a new entry surface whose acceptance — import a real Dayflow database losslessly, re-run without duplicating, make `dayflow: false` usable on a machine with no Dayflow — belongs beside the cutover line's no-Dayflow runbook, exactly where the 0.9 plan already puts it ([`PATCH_PLAN_0.9.md`](PATCH_PLAN_0.9.md) §3). Shipping it alone would front-run a line that is itself gated and add release noise |
| Month/week goal and rating query batching | The month view reads up to three indexed point queries per calendar day (a goal row plus its categories, and the day's review marks) — ~93 queries for a 31-day month, 21 for a week, all on one read-only local connection | **Refactor with no user-visible change and no measured risk.** Batching them would touch the read path for a micro-optimisation on local SQLite; the line's rule (P5) is that a patch needs a user-visible payoff, and this has none |
| a11y / i18n / UX small fixes | No tracked defect: no open issue names one; the view switch, icon buttons, refresh, error summaries, and the close-history error line already carry `aria-label`/`title`; and `tests/client-format.test.ts` asserts `EN`/`ZH` key parity plus the copy rules | **Nothing to fix.** Inventing a polish patch would be release noise |
| docs/README parity | The 0.9.1 docs pass shipped with the tag; the counts agree across `README`/`README.zh`, [`ARCHITECTURE.md`](ARCHITECTURE.md), this roadmap, and the plans (557 tests, 18 routes, 5 commands, 23 tools, 8 skills), and no stale version label remains | **No drift, so no patch.** A docs-only tag would be release noise by definition (R6 attaches docs to a tag; it does not create one) |
| Test dedup (`ratingColor` in `day.tsx` and `format.ts`) | One small pure colour function duplicated between the day view and the shared formatter | **Known, accepted deviation** recorded in [`PATCH_PLAN_0.9.md`](PATCH_PLAN_0.9.md) §0.9.0 *Landed shape and deviations*; removing it is a client refactor with zero behaviour change and no coverage gain |
| Release tooling | Explicit-version releases are already supported (`nextVersion` accepts `X.Y.Z`), CI gates the tag against `package.json`, the suite and package contents run on every push, and the one historical gap (the `v0.6.0` Release) was a missed Release on an existing tag that was added manually — not a tag whose tooling was missing | **No defect to patch.** A `--backfill` mode for an existing tag would be ops convenience only, with no product change; the operation was exercised once and is in the runbook |

**Verdict: “No further decision-free *feature* patch is worth a tag at this
revision.”** The one fix the evaluation did not and could not cover is the host's
own version move — DSH `0.2.2-rc.5` arrived after `v0.9.1` and after this review
— and that is the single maintenance patch opened below, 0.9.2. **The owner has
since answered:** D1 (`cloud`) and D7 (`yes`) are answered and D2 is partially
answered, which opened the 0.10.x line; **D10 was answered on 2026-11-30 by the
owner's replacement goal**, which opened the planned 1.0.x cutover line above
(with the `dsh dayflow import` CLI queued after 1.0.0), while D11 and D2's
remaining form shape the later lines. In the 2026-11-30 release round the
project ships **`v0.11.0`** (23rd; 0.10.0 is **folded into it and never
tagged**, the smoke PASS is recorded, and the cutover mechanics ship beside the
analysis work), the **install-ready `v0.11.1`** (24th; the two post-tag
first-run fixes and the existing-Dayflow migration onboarding), and the
**install-ready follow-up `v0.11.2`** (25th; fix 4, fix 4a, and the migration
smoke tooling) — the `0.12.x` panel-entry line ships as **`v0.12.0`** (26th;
goal setting, the settings view, card review/edit, and storage in one release,
Latest), then the `0.13.x` read-only quick look cut as **`v0.13.0`**
(27th, cut 2026-12-01), then the `0.14.x` native-video line cut as
**`v0.14.0`** (28th, cut 2026-12-01), then the `0.15.x`
direct-analysis-endpoint line **cut as `v0.15.0`** (29th and Latest, 2026-12-03), so the
owner's real week on the tagged `v0.15.0` tree, and **1.0.0** (the 30th
tag; 31st with a blocking `v0.15.1`, the 30th) remain after it,
not released;
the decisions and their current status are on
[`OWNER_DECISIONS.md`](OWNER_DECISIONS.md).

**Engineering-only guard added after the `v0.9.2` tag — no tag, no new patch,
pause unchanged.** The metadata 0.9.2 realigned — the
`dsh.compatibility.dshReleases` map, the bumped DSH devDependencies, and the peer
ranges — is invisible at runtime, so one more host move could drift it again
exactly as it drifted before 0.9.2, and the behavioural suite would stay green
because no request exercises those declarations. The new
`tests/compatibility.test.ts` closes that gap with one metadata-contract case: it
pins the compat map (`0.2.0-rc.2`, `0.2.1-rc.2`, `0.2.2-rc.5`), the seven SDK and
three client host devDependency pins, the two deliberate deviations (`cordis`
`4.1.0` against the `^4.0.4` peer floor; `schemastery` dev `3.18.5` against the
conservative `~3.18.4` peer), the DSH peer ranges, the empty `dependencies`, and
the absence of an attachment package — with each assertion message naming the
drifted field, so the next upgrade fails at the declaration instead of drifting
silently. It is engineering-only: it adds no behaviour, default, route, schema,
command, tool, skill, or dependency, produces no tag and no release, and left
the pause and the five owner questions exactly as they were at the time (the
owner has since answered D1/D7 and partially D2, opening 0.10.x). It was the
first case the tree gained after the tag (557 → **558**); that count was a
maintenance measurement, not a patch. 0.10.0's implementation has since added
23 cases and the quality pass two more, putting the current tree at **583**
against **557** at `v0.9.2` (581 at the `0d8d3c8` implementation head; the
tree cut as `v0.11.0` measures **610** — §0.10.x/§1.0.x record the exact
count and the smoke PASS).

### 0.9.2 — DSH 0.2.2-rc.5 compatibility (landed)

**The gap.** The harness moved under the closed line. The DSH app installed on
this machine reports **`0.2.2-rc.5`** (`CFBundleShortVersionString` from
`/Applications/DeepSeek Harness.app/Contents/Info.plist`), while `package.json` at
`v0.9.1` declares `dsh.compatibility.dshReleases` for `0.2.0-rc.2` and
`0.2.1-rc.2` only and pins all seven DSH development dependencies at
`0.2.1-rc.2`; the npm registry carries the full `0.2.2-rc.5` cohort (checked
2026-11-27). The plugin has therefore never been built or tested against the host
it runs on, and its declared compatibility record is one release stale.

**What the gap is and is not.** It is not an admission failure: the host checks
`engines.dsh` if a plugin declares one, else its `@deepseek-ai/dsh`/`dsh-*` peer
ranges, with prereleases included (`plugin-compatibility.ts` in the 0.2.2-rc.5
app bundle); this plugin declares no `engines.dsh`, and its `^0.2.0-rc.2` peers
already admit `0.2.2-rc.5`. The `dshReleases` map is the declared-compatibility
record rather than an admission input, so no installed user is blocked and no
runtime defect is claimed. What is real is the stale declaration plus the missing
verification — maintenance-class work under the pause.

**Scope (decision-free, patch-level).**

- `package.json`: add `"0.2.2-rc.5": "compatible"` to
  `dsh.compatibility.dshReleases` beside the two existing entries, and move the
  seven DSH development dependencies (`dsh-llm`, `dsh-skill`,
  `dsh-system-prompt`, `dsh-tools`, `dsh-util-values`, `dsh-client-connection`,
  `dsh-client-ui-primitives`) from `0.2.1-rc.2` to `0.2.2-rc.5`; refresh
  `package-lock.json`. No dependency is added and no peer entry or host peer range
  changes.
- `src/**`: a minimal source/typing adaptation **only if** the `0.2.2-rc.5`
  declarations require one; behaviour, defaults, and the wire contract stay
  identical.
- `tests/**`: the suite runs on the new cohort; any assertion about the
  compatibility map stays true, and no test case is dropped or weakened.
- Verification: `npm test` (**557+** at the cut), `npm run typecheck`,
  `npm run build` (host and client bundle), and `npm run check:package`.
- Docs travel with the tag (R6): README/README.zh, `docs/ARCHITECTURE.md`,
  `docs/RUNBOOK.md`, `CHANGELOG.md`, this roadmap section, and
  [`PATCH_PLAN_0.9.md`](PATCH_PLAN_0.9.md) §0.9.2.

**Acceptance.**

- The suite is green on the `0.2.2-rc.5` dev dependencies at **557+ cases** —
  v0.9.1's 557 are the floor and the count is recorded at the cut — with no
  assertion removed or weakened; `typecheck`, `build` (host and client bundle),
  and `check:package` are green.
- `dsh.compatibility.dshReleases` lists exactly `0.2.0-rc.2`, `0.2.1-rc.2`, and
  `0.2.2-rc.5`, each `"compatible"`; no `engines.dsh` is added.
- The diff changes no behaviour, default, schema (**v10**), route (**18**: 9
  `GET` + 9 `POST`), command (**5**), tool (**23**), skill (**8**), configuration
  key, runtime dependency, or host peer entry, and no model call or egress
  changes.
- `package.json` differs only in the dev-dependency pins and the compatibility
  map (plus the release commit's version bump), and the lock follows; if the new
  cohort's own peer declarations force the `cordis`/`schemastery` pins or those
  two non-DSH peer ranges to move, that is the one recorded deviation (risk 2
  above), not a new dependency or peer.
- Release: `v0.9.2` is tagged with a GitHub Release from the CHANGELOG section
  (`v0.9.2` becomes the 22nd tag and Release); npm still answers **404** (D7) and
  no publish happens; the line returned to maintenance, and the five owner
  questions were untouched by the patch at the time. The owner has since
  answered D1/D7 and partially D2, which opened 0.10.x (§0.10.x).

**Why 0.9.2 and not 0.10.0.** It is a patch by every test in this roadmap: no new
surface, no new default, no schema/route/config change, no new dependency, and no
user-visible behaviour — the only things that change are the declared
compatibility metadata and the dev-only toolchain, and the package version moves
only because a released tag is immutable and the fix needs its own record. A minor
would advertise a functional increment the release does not have; 1.0.0 is the
cutover line and stays owner-gated. It cannot "reopen 0.9.1" either: `v0.9.1` is
an annotated tag whose tree is released and described, so a new patch tag is the
honest record, exactly as 0.9.0 and 0.9.1 were separate slots.

**Risk and rollback.** Low, with three named risks: (1) **typing/API drift** in
`0.2.2-rc.5` — if a declaration the plugin imports changed, the adaptation stays
minimal and behaviour-identical, and the suite is the gate; (2) **the toolchain
chain** — the `0.2.2-rc.5` packages declare their own peers on cordis `~4.1.0`
and schemastery `~3.19.0` (the host app ships cordis 4.1.0 and schemastery
3.19.0), while the `v0.9.1` tree pins `@deepseek-ai/cordis` `4.0.5` and
`@deepseek-ai/schemastery` `3.18.5` and declares the non-DSH peer ranges
`^4.0.4` / `~3.18.4`; if the cohort's own declarations force a pin or a non-DSH
peer range to move, that is a declared deviation recorded in
[`PATCH_PLAN_0.9.md`](PATCH_PLAN_0.9.md) §0.9.2 *Landed shape and deviations*,
never a new peer or dependency; (3) **verification gap** — a green suite proves
the plugin against its dev dependencies, not inside the host, so the host's
admission rule is recorded as evidence and a real load check is attempted where
possible. Rollback is a normal revert of the patch commits: a declaration plus
dependency pins and a lockfile, with no migration, no profile state, and no
configuration key to switch (R8's config-first rule has nothing to act on); a
defective tag is corrected by a forward patch, never by moving it.

### After 0.9.2 — the pause ends: 0.10.x opens (2026-11-27)

**The maintenance pause is over.** On 2026-11-27 the owner answered **D1 =
`cloud`**, **D7 = `yes`**, and partially **D2** (several custom models wanted,
DeepSeek first; the A/B/C form is still open). The three answers are recorded
with their safe-default and unlock effects in
[`OWNER_DECISIONS.md`](OWNER_DECISIONS.md); this section records the line they
open. What changes is narrow and deliberate:

- **D1 `cloud`** permits screen metadata to be analysed by a cloud provider
  after an explicit `analysis.consent: cloud`; the default profile still makes no
  call, and because **D11 is still open** the contract stays **text-only** (no
  pixels, no attachment peer, no `privacy_apps`).
- **D7 `yes`** authorises npm publication, but **nothing has been published**:
  the registry still answers **404** and this machine is not logged in. The
  publish is a separate reviewed step that needs an npm login/token, 2FA, and the
  owner's explicit version confirmation; it creates no tag and moves no Release.
- **D2's partial answer** is the direction, not the form: 0.10.0 implemented
  option **A** (a named model list with one active entry per call; folded into
  `v0.11.0` and never tagged), and **B** (fallback)/**C** (custom `baseURL`)
  wait for the owner's form choice.

What did not change when the line opened: the 0.9.x record above (closed at
`v0.9.1` for function plus the 0.9.2 maintenance tag), **D11's safe default**,
the absence of any cutover default in a tagged tree, the text-only analysis
contract, and the fact that no `1.0.0` was planned then. **The owner has since
answered D10 (2026-11-30) with the replacement goal and opened the planned 1.0.x
cutover line above** — 0.11.0 carries the flip, and the real captured week is
still what gates 1.0.0. The line's plan is
[`PATCH_PLAN_0.10.md`](PATCH_PLAN_0.10.md); **its 0.10.0 implementation is
complete as of 2026-11-27** (`main` `0d8d3c8`), and in the 2026-11-30 release
round it is **folded into `v0.11.0` and never tagged**: the plan's §3.7/§3.9 hard
gate — the recorded provider-level real-cloud smoke — **is met** (PASS,
2026-11-30, no key; summary in the status header and §0.10.x), and the separate
npm publish still waits on an npm login and the owner's version
confirmation (§4 and [`PUBLISH_PLAN.md`](PUBLISH_PLAN.md)).

## 0.10.x iterations

The 0.10.x line is the first line opened after the 0.9.x close, and it is
**not** a renumbering of the deferred 0.8.2/0.8.3 slots: image admission (D11)
and the cutover (D10) stay out. It carries the analysis work the owner's answers
authorised — **cloud analysis plus multi-model selection (option A baseline)** —
and it prepares, without performing, the first npm publish. Its execution plan is
[`PATCH_PLAN_0.10.md`](PATCH_PLAN_0.10.md): the configuration shape and
validation, the file-level deliverables, the acceptance at the assertion level,
the deferred forms, the release/publish strategy, and the real-cloud
verification that CI cannot provide. The line is **closed by the fold**
(2026-11-30): 0.10.0 was never tagged, and its cloud/multi-model scope ships in
**`v0.11.0`**, this release round's cut.

**Round status (2026-11-30, release round): 0.10.0 is folded into `v0.11.0` and
was never tagged.** Its implementation round is complete and kept as the record
(`main` `0d8d3c8`, feature commit `7de9aec`, docs commit `0d8d3c8`) in parallel
lanes — host configuration (`analysis.models`, the resolved pair and `modelId`,
the additive optional `model` status summary), the client display, the provider
page, and the docs — while its execution plan keeps the measured gates, the
file-level scope, and the publish preconditions in
[`PATCH_PLAN_0.10.md`](PATCH_PLAN_0.10.md) §3.9 as history. **The plan's hard
gate is met:** the 2026-11-30 provider-level run of
[`scripts/cloud-smoke.mjs`](../scripts/cloud-smoke.mjs) (procedure:
[`docs/SMOKE.md`](SMOKE.md)) against the owner's real DeepSeek provider PASSed
from a clean checkout of `main` `5e302b3` — provider `deepseek`, endpoint host
`api.deepseek.com`, model `deepseek-chat`, 1095 ms, 1 attempt, 720 input / 94
output tokens, `valid: true` — and the record
`/tmp/dayflow-cloud-smoke-2026-11-30.json` lives outside the repository (not
committed) and carries **no key**. The suite on the tree being cut measures
**610/610** (583 at the 0.10.0 head; 595 at the 0.11.0 mechanics commit
`d52c451`; 601 after the capture setup action; 610 after the analysis setup
action), with `npm run typecheck`, `npm run build`, and `npm run check:package`
green and CI on `main` green. **No `v0.10.0` tag and no 0.10.x GitHub Release
exist and none will:** the capability ships in `v0.11.0` — cut in this release
round as the **23rd** tag and Release — together with the cutover mechanics, and
the fold is the recorded lead decision of
[`PATCH_PLAN_1.0.md`](PATCH_PLAN_1.0.md) §7. **No npm publish has run** (D7 is
answered `yes`, the registry answers **404**, this machine is not logged in);
the publish stays a separate owner-confirmed step, and with the fold the
recommended first-publish version is **0.11.0** ([`PUBLISH_PLAN.md`](PUBLISH_PLAN.md);
the former 0.10.0-first reasoning is kept with its fold note in
[`PATCH_PLAN_0.10.md`](PATCH_PLAN_0.10.md) §4). D2's **B**/**C** forms and
**D11** are still open and deferred; **D10 was answered on 2026-11-30** and the
cutover line is §1.0.x below (not a renumbering of this line).

| Patch | Theme | Roadmap item | Status |
| --- | --- | --- | --- |
| 0.10.0 | Cloud analysis + multi-model selection (option A baseline), provider setup, first-npm-publish preparation: a named `analysis.models` list (`{id, provider, model, label?}`) with exactly one active entry per call (first entry by default, `analysis.model` selects an entry id), the legacy `analysis.provider`/`analysis.model` pair unchanged when the list is empty, both consent gates and the scheduled closes/briefs using the active pair, and the analysis status line naming the active model through the additive optional `model` field on the analysis status payload (its label when present, otherwise `provider`/`model`); the provider page [`docs/PROVIDERS.md`](PROVIDERS.md) (written in the planning round) updated for the named list, host-provider/`apiKeyEnv`-or-credentials setup, rotation, and the text-only cloud disclosure; one recorded real-cloud smoke. No schema, route, command, tool, skill, host peer, runtime dependency, image, cutover, or write-path change; the npm publish itself is a separate owner-confirmed step, not part of this patch | Phase 3.6 (cloud analysis and its honest privacy copy) and the Native port analysis line; owner answers **D1 = `cloud`**, **D2 partially answered (multi-model direction, option A)**, **D7 = `yes` (publication authorised, not executed)** | **folded into `v0.11.0` — 0.10.0 was never tagged (2026-11-30 release round).** Its implementation is complete on `main` `0d8d3c8` (583 tests at that head) and its hard gate is met by the recorded provider-level real-cloud smoke PASS (2026-11-30, no key, record outside the repository); the capability ships with the 0.11.0 cutover mechanics in the **23rd** tag (this release round), where the tree measures **610** tests with typecheck/build/`check:package` green; no npm publish — [`PUBLISH_PLAN.md`](PUBLISH_PLAN.md) is the separate owner-confirmed step and its recommended first-publish version is now `0.11.0` |

Order rationale: 0.10.0 goes first because it is the only patch the two full
answers point at — D1 makes a real analysed day/week possible, D2's direction
asks for several custom models with DeepSeek first, and the tree can call one
hand-written pair but cannot name a set of models or tell the user which one is
active. Option A is the minimum shape that serves that answer without inventing
the fallback/`baseURL` semantics the owner has not chosen. The provider-page
update and one real-cloud smoke are part of the patch, not follow-ups: without
them "cloud analysis works" is a claim this tree has never evidenced, and CI
deliberately never calls a model. The legacy pair is frozen, so no existing
profile changes behaviour. **B/C wait for D2's form**, image admission waits for
D11, the cutover is planned on the 1.0.x line above now that the owner answered
D10 (and still waits for the real captured week), and the `dsh dayflow import`
CLI and the owned-journal write path stay off this line. The npm publish is
authorised by D7 but is **not** part of the patch: it is a separate reviewed step
after the tag, with an npm-login/token precondition this machine does not yet
meet and the owner's explicit version confirmation; with 0.10.0 folded, the
recommended first-publish version is **`v0.11.0`**, and the 0.9.2-first
alternative and its cost stay in
[`PATCH_PLAN_0.10.md`](PATCH_PLAN_0.10.md) §4 (with the fold note).

**The line's tags at this revision: none — 0.10.0 was never tagged.** The line
is folded into **`v0.11.0`**, this release round's cut and the repository's
**23rd** tag and Release (22 before it; `v0.9.2`, `ccac653`, was Latest and
remains the previous tag; `v0.11.0` is Latest from the cut). The smoke's PASS
record now exists (summary above), so the hard gate that kept 0.10.0 untagged is
satisfied by the release that carries its code, and the tree being cut measures
**610/610** with typecheck/build/`check:package` green. npm still answers **404**
(D7 answered, publish not executed). **No `v0.10.0` tag or Release will be
created** — the fold is the recorded decision, not a deferred cut.

**Not on 0.10.x (deferred, gated, or a separate act):** image admission (D1
answered, but **D2 vision-capable entries and D11** are not), the Phase 4
`source: owned` cutover (**D10** plus a real captured week — since 2026-11-30
that work is the planned 1.0.x cutover line, not this one), D2's **B**
(fallback) and **C** (custom `baseURL`) forms, the `dsh dayflow import` CLI
(queued after 1.0.0), the owned-journal write path (the 0.12.x line already
carries the native goal write and card edits in `v0.12.0`; the settings
view adds the general profile write there, and storage management ships there
too), and the **npm
publish execution** itself (a separate owner-confirmed step, see the plan §4).
The remaining 1.0.0 gates are the cutover line's: the real week on the
**tagged `v0.15.0`** tree, with D11 open but off the text-only line, D2's option A
sufficient for the analysed week, and D2's C form shipped as the direct endpoint.

## 1.0.x iterations — the cutover line (`v0.11.0` 23rd, the install-ready `v0.11.1` 24th, and the install-ready follow-up `v0.11.2` 25th cut in the 2026-11-30 release round; the 0.12.x panel-entry completion cut as `v0.12.0` 26th; the 0.13.x read-only quick look cut as `v0.13.0` 27th on 2026-12-01 [§0.13.x]; the 0.14.x native-video line cut as `v0.14.0` 28th and Latest on 2026-12-01 [§0.14.x]; the 0.15.x direct-analysis-endpoint line **cut as `v0.15.0` 29th and Latest, on 2026-12-03** [§0.15.x]; the real week on the tagged `v0.15.0` tree, then 1.0.0 planned as the 30th tag — 31st with a blocking `v0.15.1`, the 30th; the earlier `v0.12.0`/27th, `v0.13.0`/28th, and `v0.14.0`/29th assignments were superseded before any validated week was claimed)

**The validation tree moved again on 2026-12-03 (§0.15.x): the real week runs
on the tagged `v0.15.0` direct-analysis-endpoint tree (the 29th tag and
Latest), and 1.0.0 is the 30th tag (31st
if the week forces `v0.15.1`, the 30th).** `v0.14.0` (28th, cut 2026-12-01 and
Latest until the `v0.15.0` cut) is the previous tag and
`v0.13.0` (27th) the one before it, and nothing
below is erased: the paragraphs and rows keep the
2026-11-30 round's record, and their
`v0.12.0`/`v0.13.0`/`v0.14.0` validation-tree and
27th/28th/29th-tag wording is **superseded** by this paragraph and by
§0.14.x/§0.15.x. The
cutover line
itself is unchanged — install-and-replace mechanics, the migration path, the
text-only / capture-opt-in gates, and the real week as the 1.0.0 gate.

**The line is open by the owner's goal; `v0.11.0` (23rd), the install-ready
`v0.11.1` (24th), and the install-ready follow-up `v0.11.2` (25th) were cut
earlier in the 2026-11-30 release round, the panel-entry completion was cut as
`v0.12.0` (26th), the quick-look cut `v0.13.0` (27th, cut 2026-12-01)
shipped, and §0.14.x's native-video line is cut as `v0.14.0` (28th, cut
2026-12-01);
§0.15.x's direct-analysis-endpoint line is **cut as `v0.15.0`** (the 29th tag
and Latest, 2026-12-03), the validation tree; 1.0.0 is planned as the 30th.** On
2026-11-30 the owner set the goal **"装上即取代
Dayflow app"** — *installed, it replaces the Dayflow app* — and that goal is the
**D10 authorisation**. It opens the cutover line the roadmap has carried as the
1.0.0 prerequisite since the 0.8.3 deferral: **0.11.0 cutover mechanics**,
**the install-ready 0.11.1** (the two post-tag first-run fixes and the
existing-Dayflow migration onboarding, cut as the 24th tag on 2026-11-30), **the
install-ready follow-up 0.11.2** (fix 4, the permission-aware first-run card;
fix 4a, its **Open System Settings** deep link; and the migration smoke tooling,
cut as the 25th tag), **the owner's real week on the tagged `v0.15.0`
tree**
(the real-capture validation, now including video and the direct endpoint,
moved there by §0.15.x; the earlier `v0.12.0`/`v0.13.0` assignments and the
`v0.14.0` one were superseded before any validated week was claimed),
and **1.0.0 replacement
release**. The plan —
decisions, file-level deliverables, acceptance at the assertion level, the
route/schema budget, the risks, the rollback ladder and the tag order — is
[`PATCH_PLAN_1.0.md`](PATCH_PLAN_1.0.md). **The week itself has its own
owner-facing manual and sign-off, [`REAL_WEEK.md`](REAL_WEEK.md), and the 1.0.0
gate is its completion: "REAL_WEEK.md completed on the `v0.15.0` tree with 7
PASS days" —
seven consecutive Dayflow days, zero data loss across at least two restarts, and
an integrity check that holds.** **0.11.0 is cut in this release
round as the 23rd tag, and it carries the folded 0.10.0 scope:** 0.10.0 was
never tagged, so cloud analysis + multi-model selection (option A) + provider
setup ship with the cutover mechanics in `v0.11.0` (the fold is the recorded
lead decision of [`PATCH_PLAN_1.0.md`](PATCH_PLAN_1.0.md) §7; the tag order is
`v0.11.0` 23rd → `v0.11.1` 24th → `v0.11.2` 25th → the `0.12.x` line's single
`v0.12.0` 26th (cut 2026-11-30) → the `0.13.x` line's `v0.13.0` 27th (cut
2026-12-01) → the `0.14.x` line's `v0.14.0` 28th (cut 2026-12-01, Latest; then
the real week on it) → the `0.15.x` line's `v0.15.0` 29th (cut 2026-12-03, Latest;
then the real week on it) → `v1.0.0` 30th, with no
`v0.10.0`).

**The validation tree moved with the panel-entry line (§0.12.x), again with
the quick-look line (§0.13.x), again with the native-video line (§0.14.x), and
again with the direct-analysis-endpoint line (§0.15.x):
the week runs on the tagged `v0.15.0` tree (the 29th tag and Latest), not
on `v0.11.2`, and `v1.0.0` is the 30th tag (31st with a blocking `v0.15.1`, the
30th).** No
seven-day window has been spent on `v0.11.2` (nor on `v0.12.0`, `v0.13.0`, or
`v0.14.0`), so
the moves cost no validated
days: the owner's install-and-replace review found three panel entries the
replacement lacks (goal setting, card review/edit, storage management) and the
owner added the settings-UI requirement, so the replacement the week validates
must carry all four, and **all four patches are implemented on
`main` (`5918df9`, `8be3c6a`, `6fde656`, and `2270761`) and included in the
tagged tree**; the line's four cuts **fold into one release, `v0.12.0` (the
26th tag, cut 2026-11-30)** — each patch commit still carries package version
0.11.2, so a retro tag apiece would fail the tag==version gate — so the week was
assigned to that single release; §0.13.x then adds the read-only quick look in a
second release, cut as `v0.13.0` (27th), and moves the week to it; and **§0.14.x
adds the plugin's own video recording, cut as `v0.14.0` (28th, 2026-12-01,
Latest), and moved the week to that tree**, because the owner requires the
installed replacement to record video before the week validates it; and
**§0.15.x adds the direct analysis endpoint, cut as `v0.15.0` (29th and
Latest, 2026-12-03), and moved the week to that tagged tree**, because the release the week
validates must also carry the owner's supplier/reseller preset + API-key setup.
The
`v0.11.3` contingency named below is superseded by **`v0.13.1`**, then by
**`v0.14.1`**, and now by **`v0.15.1`** (the 30th tag, with 1.0.0 then the
31st). The
paragraphs and rows below keep the release round's record as
written; their validation-tree and tag arithmetic wording is superseded by this
paragraph and by §0.12.x/§0.13.x/§0.14.x/§0.15.x.

**`v0.11.1` was cut earlier in the same round as the 24th tag — the install-ready
tag** that puts the two first-run fixes and the existing-Dayflow migration
onboarding into a tagged tree (below), because the owner's real week has to run
on an installable release. **Then `v0.11.2` was cut in the 2026-11-30 round as the
25th tag** — the install-ready follow-up that carries the post-`v0.11.1` fix 4, fix
4a, and migration tooling (below), because the validation install must show the
permission-aware card and ship the migration check. **The week is an activity,
not a patch of its own: it runs on the tagged `v0.15.0` tree** (§0.15.x;
the earlier `v0.12.0`, `v0.13.0`, and `v0.14.0` assignments were superseded
before any validated week was claimed — the owner requires the installed
replacement to record video and to offer the direct analysis endpoint), and only
a blocking finding during it adds `v0.15.1` (the 30th tag, with 1.0.0 then the
31st). **D11 stays
open and is deliberately off this line:** the replacement is the journal, not
pixels, so it ships **text-only** with no attachment peer, `includeImages` key,
or `privacy_apps` list. **No privacy default moves:** capture stays opt-in
(`capture.enabled: false` by default) and `analysis.consent` stays `none`, so
"installed" does not mean "recording"; **the first-run guide names the profile
edits and performs two of them — the capture switch, and the analysis consent
with the host's own default model pair — while the Screen Recording permission
stays the user's own act.**

**Implementation round (2026-11-30): the 0.11.0 mechanics are in the tree on
`main` and now in the `v0.11.0` release.** The config resolves `source: owned`
for a capture-enabled profile with no Dayflow database (an explicit `source`
still wins); the capture-status payload carries the three additive fields and the
panel names the active source; the first-run guide lists the setup steps; and
**both first-run setup actions are implemented**, one per setup act:

- the guide's **Start native capture** button calls
  `POST /api/dayflow/capture/enable` — the **19th** panel route, 18 → 19 — which
  sets `capture.enabled: true` through the composition-injected `configEditor`
  and answers `{ enabled: true, restart: true }`;
- the guide's **Enable cloud analysis** button calls
  `POST /api/dayflow/analysis/setup` — the **20th** panel route, 19 → 20 (the
  set is now 9 `GET` + 11 `POST`). Its body carries the `analysis.consent`
  (`cloud` or `local`; a missing or unknown value answers `{ error }` JSON with
  `400`), with an optional `provider`/`model` pair; when the body omits the pair
  (or one half of it) the composition fills the missing value(s) from the
  host's own current default model selection
  (`agentDefaultModel.currentSelection()`), and the write sets the `analysis`
  block's `consent`, `provider`, `model`, and `models: []` — preserving every
  other analysis key — through the same `configEditor`, answering
  `{ enabled: true, restart: true }`.

Neither panel route reads or writes the profile file, opens the journal, or
calls a model; a profile that cannot save configuration (or a host with no
default model selection) answers `{ error }` JSON with `500` (`bridge_error`)
instead of crashing. The mechanics commit measured **595/595**; the capture
setup action's route and client cases took the tree to **601**, and the analysis
setup action's route, composition, and client cases took it to **610** on the
tree being cut (`main` `5e302b3`; release commit `8a45ffa`, annotated tag
`v0.11.0`). **The tag carries both scopes:** the folded 0.10.0 work (cloud
analysis, the `analysis.models` list, the additive `model` status summary, the
provider page) and these cutover mechanics — the hard gate for both is the
recorded real-cloud smoke PASS (see the status header and §0.10.x). The cut
re-measured the suite at **610** and the route set at **20**.

**Release-round decision: `v0.11.1` is the install-ready tag (the 24th), not a
validation patch.** The two post-tag first-run fixes and the migration
onboarding (§ below) were untagged on `main` after `v0.11.0`; landing them one by
one and then cutting a validation-only tag would leave the owner's real week —
whose whole point is to prove the *installed* experience — without an installable
tree carrying them. The lead therefore folds all three into **one** release:
**`v0.11.1` is cut in the 2026-11-30 release round as the 24th tag and GitHub Release**,
it is the first tag whose install carries the fixed two-step first-run
walkthrough **and** the one-click move off the Dayflow app, and it is the
**install-and-replace installable version** the owner installs for the validation
week. The release round's gates are the folded tree's own: **631/631** tests,
**21** routes (9 `GET` + 12 `POST`), schema **v10**, commands/tools/skills
**5/23/8** unchanged, `npm run typecheck`, `npm run build`, and
`npm run check:package` green; the folded 0.10.0 scope's provider-level
real-cloud smoke PASS (the 2026-11-30 record from the `v0.11.0` round, no key)
stands as the release gate and may be re-run on the release commit. **No npm
publish** — the registry still answers 404 and this machine is not logged in, so
this is an annotated tag and GitHub Release only. That cut left the order at
`v0.11.0` (23rd) → `v0.11.1` (24th) → `v1.0.0` (25th); the later release-round
decision recorded below inserts the **`v0.11.2` (25th) install-ready follow-up**,
so the real week now runs on `v0.11.2`, `v1.0.0` is the **26th** tag, and only a
blocking finding during the week adds `v0.11.3` (26th, shifting 1.0.0 to the
27th).

**A post-tag bugfix on `main` (fix 1) restores the first-run card's second step —
it is cut in `v0.11.1`.** In the tagged `v0.11.0` tree the card rendered on
`first_run` alone, so
**Start native capture** — the action that writes `capture.enabled: true` and
clears `first_run` on the next start — made the card disappear before **Enable
cloud analysis** could be pressed: the fresh profile the card exists for could not
finish the walkthrough from the panel. The fix is **client-only** and lives after
the tag on `main`: a pure `needsAnalysisSetup(capture, analysis)` helper
(`src/client/setup.ts`) answers "setup has begun and analysis is still missing",
read from the **analysis status route** (`analysis.consent === 'none'` or no
`model` summary) together with the capture status; the card then renders while
`first_run` is true **or** that predicate holds, hides the capture action once
`capture.enabled` is true and the analysis action once analysis is configured, and
switches its title/body to the analysis-only copy (**Finish enabling analysis** /
**完成分析启用**) when capture is already on. It adds **no route (still 20)**, no
capture-status field (the contract is untouched), no schema change (**v10**), and
no default change; the fixed tree measures **616/616** (610 + 6 new client cases),
with typecheck, build, and `check:package` green. **It is in the `v0.11.1` cut**:
it landed on `main` untagged after `v0.11.0`, and the release-round decision cuts
it with fix 2 and feature 3 into the **24th** tag — the install-ready tree that
round validated — instead of a separate hotfix on the 0.11.0 line; the tagged
`v0.11.0` tree keeps the bug. One known edge is recorded rather than
hidden: a failed analysis-status read falls back to the unconfigured shape, so the
second-state card can appear as a prompt even when analysis is actually
configured; the action stays harmless and a success flag is a possible later
guard. Recorded in [`PATCH_PLAN_1.0.md`](PATCH_PLAN_1.0.md) §0.11.0 post-tag fix 1.

**A second post-tag bugfix on `main` (fix 2) makes that card reachable when the
panel opens — it is cut in `v0.11.1` too.** The panel opens on the **month** calendar,
and the first-run card lives only in **Journal insights**, so a fresh profile saw
an empty month with no setup guidance and no hint that the card was one view
away. The panel body now reads the existing capture status once at mount —
through an injected `loadCaptureStatus` reader and the pure
`shouldOpenSetup(capture)` rule in `src/client/setup.ts` — and selects
**insights** when that read reports `first_run` while the reader has not
switched views themselves; the probe never blocks the first paint, the reader's
own switch wins for the rest of the session, a failed read stays silent on the
month view, a host whose status predates `first_run` keeps month, and no view
preference is persisted — the default view literal is still `month`, and a
profile that is not on a first run opens on month as before. It is
**client-only** and adds **no route (still 20)**, no capture-status field (the
contract is untouched), no schema change (**v10**), no default change, and no
new entry point, view, or copy; the one added request is a mount-time read of
the existing capture-status route. The two fixes compose: fix 2 brings the
reader to the card's view, fix 1 keeps the card reachable there until the setup
finishes; the fix-1 tree's **616/616** gains fix 2's two client cases, so the current tree
measures **618/618**, with typecheck, build, and `check:package` green. **It is
in the same `v0.11.1` cut** as fix 1: the two fixes compose on the tag, the
tagged `v0.11.0` tree keeps both bugs, and the **24th** tag was the fixed tree
that cut validated — no separate hotfix on the 0.11.0 line; the later `v0.11.2`
follow-up is now the tree the owner's real week runs on. Recorded in
[`PATCH_PLAN_1.0.md`](PATCH_PLAN_1.0.md) §0.11.0 post-tag fix 2.

**A third post-tag change, a feature (feature 3), adds the existing-Dayflow
start — it is cut in `v0.11.1` too.** 0.11.0's rule keeps a profile on `source: dayflow`
while the app's database exists (correct: no silent conversion), which also
meant the setup card never appeared for the one user with history to move — on
this Mac the app's database is **190.4 MB** while the owned journal holds no
activity. The panel now owns that path as one click: the existing capture status
gains three additive fields (`owned_journal_present`, `owned_activity_count`,
`migration_needed`, the last exactly "database present and owned activity count
0"), the same **Journal insights** setup card gains a migration state —
**Replace the Dayflow app** / **迁移并取代 Dayflow app**, with **Import Dayflow
history and switch** / **导入 Dayflow 历史并切换** — and
**`POST /api/dayflow/setup/migrate` (the 21st host route, 20 → 21, 9 `GET` + 12
`POST`)** runs the shipped read-only, additive/idempotent importer over the app's
database, then writes `source: owned` + `capture.enabled: true` in one
composition `configEditor` edit. The import is **synchronous — about 8 s on that
190.4 MB database** (measured 8354 ms; an earlier run 8118 ms); a failure writes
no configuration and creates no journal, and a retry is safe. After the restart
`migration_needed` is false and the **same card** switches to its existing
**Finish enabling analysis** state, because the migration writes no analysis
keys; the panel's mount-time opening rule is extended to
`first_run || migration_needed`, so an existing-Dayflow profile is taken to the
card's view as well (only the opening view — the reader's own switch wins, no
persistence). It is **client + one route**, with no schema, default, command,
tool, skill, or entry point moved; the cut tree measures **631/631** (the
two-fix 618 plus 13) with typecheck, build, and `check:package` green. **It is in
the `v0.11.1` cut with fixes 1–2:** the tagged `v0.11.0` tree keeps 20 routes and
no migration card, and `v0.11.1` (the 24th tag) is the install-ready tree with
21 routes, the migration card, and the **631/631** suite; recorded in
[`PATCH_PLAN_1.0.md`](PATCH_PLAN_1.0.md) §0.11.0 post-tag feature 3 and §3's
0.11.1 section.

**A post-`v0.11.1` client fix (fix 4) makes the first-run card permission-aware —
it is on `main`, untagged, after the cut.** The card's capture action writes
`capture.enabled: true`, but with macOS Screen Recording **denied** that write
records nothing: the panel said capture was on while no frames arrived, and the
migration state had the same shape after its restart because the import's cutover
also turns capture on. The card now reads the capture status' existing
`permission` field through a pure `captureBlockedByPermission(permission)` helper
(`src/client/setup.ts`; only `denied` blocks — `granted` keeps the shipped action
and `unknown` is not a denial, because a probe shortfall must not hide a grantable
step). On `denied` the insights card turns amber, adds a warning naming the exact
macOS path — **System Settings → Privacy & Security → Screen Recording**, allow
**DeepSeek Harness**, then reload — (**Screen Recording is blocked** /
**屏幕录制未获授权**) and renders **Start native capture** disabled, labelled
**Screen Recording permission is off** / **屏幕录制权限未开启**, with the click
handler guarded so no `POST /api/dayflow/capture/enable` is sent; the migration
state's **Import Dayflow history and switch** stays usable (it reads the app's
database,
not the screen) and its warning adds **The import below still works without the
permission; capture starts once Screen Recording is allowed.** /
**下面的导入在未授权时仍可用；屏幕录制授权后采集才会开始。** A `granted` status
returns the shipped card without a dismissal, and nothing is persisted for the
blocked state. It is **client-only** and adds **no route (still 21)**, no
capture-status field (the `permission` field already existed in the panel
contract), no schema or default change, and no new entry, view, or settings
surface; the fixed tree measures **634/634** (631 plus the three new client cases),
with typecheck, build, and `check:package` green. **It is
not in the `v0.11.1` tag** — that tag was cut before this change and keeps its
631/631 / 21-route record — and it is **not tagged separately**: it rides this
round's **`v0.11.2`** follow-up cut (the 25th tag) with fix 4a and the migration
tooling, and that is the tree the owner's real week now validates; recorded in
[`PATCH_PLAN_1.0.md`](PATCH_PLAN_1.0.md) §0.11.1 post-tag fix 4 and §3's 0.11.2
section.

**The deep-link follow-up (fix 4a) rides the same untagged band.** The denied
warning now carries **Open System Settings** / **打开系统设置**, a plain anchor to
`x-apple.systempreferences:com.apple.preference.security?Privacy_ScreenCapture`
that opens macOS's Screen Recording pane in a new tab (`target="_blank"`,
`rel="noreferrer"`), with the URL held in one exported client constant
(`SYSTEM_SETTINGS_SCREEN_RECORDING_URL`) so the card and its tests cite the same
string. It is a browser navigation to the macOS URL scheme, not a fetch: the panel
sends no request, the route set stays **21**, and no capture-status field, schema,
default, entry point, view, or stored state moves; the written path fix 4 added
stays for a host that does not handle the scheme, and `granted` / `unknown` keep
the shipped card with no link. The fix-4 tree's **634/634** stands as its own
measure; fix 4a adds **one** client case to the same
`tests/client-format.test.ts` (the constant's exact `x-apple.` URL and the
bilingual label), so the tree at fix 4a measured **635/635**. **It is not in the
`v0.11.1` tag and not tagged separately** — it rides the **`v0.11.2`** follow-up
cut with fix 4 and the migration tooling, so the real week validates the tree
that carries it; recorded in
[`PATCH_PLAN_1.0.md`](PATCH_PLAN_1.0.md) §0.11.1 post-tag fix 4a and §3's 0.11.2
section.

**Migration validation tooling on `main` after the `v0.11.1` cut (untagged) makes
the smoke repeatable.** [`scripts/migration-smoke.mjs`](../scripts/migration-smoke.mjs)
(ESM, no new dependency; `--source`, `--month`, `--record`, `--help`) imports the
Dayflow database **read-only into a temporary journal** (`mkdtemp`, removed in
`finally`) and reads that journal back through the owned backend
(`buildPanelMonth` / `buildPanelDay`), printing the import timing, the
per-entity imported counts, the days with data, the card count, and the latest
day's sample before ending in a `MIGRATION SMOKE PASS` or `MIGRATION SMOKE FAIL`
verdict; it never touches the real owned journal or the profile, writes no
secrets, and its optional `--record` JSON holds only counts, timing, version, and
source path — not card titles. [`docs/MIGRATION.md`](MIGRATION.md) is the
operator guide: the existing-Dayflow order (**run the smoke, then the card's
Import Dayflow history and switch, then Enable cloud analysis; the app can be
closed afterwards**), safety and rollback (read-only source, owned-journal
backup, `source: dayflow` + `capture.enabled: false`, idempotent retry, local
metadata and text-only analysis), and troubleshooting (missing source,
permissions, disk, long run, `migration_needed: false` once the owned journal has
activity). On the real **190.4 MB** database the lead measured **8.5 s**, and the
owned read-back covered **28 days / 418 cards** in the throwaway journal — the
same order as the card's "about 8 seconds". **It is not in the `v0.11.1` tag and
not tagged separately:** it rides the **`v0.11.2`** follow-up cut with fix 4/4a,
changes no application code path, route, schema, default, command, tool, skill,
or count, and is recommended in the `v0.11.2` release round (and again before
the `1.0.0` cut). Recorded in
[`PATCH_PLAN_1.0.md`](PATCH_PLAN_1.0.md) §0.11.0 post-tag feature 3 (operator
validation) and §3's 0.11.2 section.

| Patch | Theme | Roadmap item | Status |
| --- | --- | --- | --- |
| 0.11.0 | Cutover mechanics: `source: owned` auto-selected for a capture-enabled profile with no Dayflow database (an explicit `source` still wins, a present database keeps `dayflow`, a non-capturing profile is unchanged), the three additive capture-status fields (`source`, `dayflow_database_present`, `first_run`), the panel's source segment, the first-run guide **and its two setup actions** (`POST /api/dayflow/capture/enable`, the 19th route, and `POST /api/dayflow/analysis/setup`, the 20th), docs and tests; schema **v10**, commands/tools/skills unchanged, capture/consent defaults unchanged, route set **18 → 20** (two `POST`s) | Native port Phase 4 mechanics | **landed — cut at `v0.11.0` in this release round (the 23rd tag and Release).** It includes the folded 0.10.0 scope (cloud analysis + multi-model selection, option A, provider setup) as well as the cutover mechanics; the tree measures **610** tests / **20** routes / schema v10, and the recorded provider-level real-cloud smoke PASS meets the release gate; no npm publish (separate owner-confirmed step). **The two post-tag client-only first-run fixes and the post-tag feature (feature 3) are not in this tag** (no route/schema/default change; the tagged `v0.11.0` tree keeps both bugs and its 20 routes — [`PATCH_PLAN_1.0.md`](PATCH_PLAN_1.0.md) §0.11.0 post-tag fixes 1–2 and post-tag feature 3): fix 1 keeps the card after its own capture action, fix 2 opens the panel on **insights** on a first run so the card is on screen, and feature 3 is the existing-Dayflow migration onboarding (the **21st** route `POST /api/dayflow/setup/migrate`, 9 `GET` + 12 `POST`, the three additive capture-status fields, and the migration card). All three are **cut in the `v0.11.1` row below** |
| 0.11.1 | **Install-ready hotfix**: the two post-tag first-run fixes (card visibility after its own action; insights auto-open on a first run) and the existing-Dayflow migration onboarding (the **21st** route `POST /api/dayflow/setup/migrate`, 20 → 21, 9 `GET` + 12 `POST`; the three additive capture-status fields `owned_journal_present` / `owned_activity_count` / `migration_needed`; the **Replace the Dayflow app** card that imports read-only and idempotently and writes `source: owned` + `capture.enabled: true` in one edit); no schema, command, tool, skill, entry point, privacy default, or persisted-state change; **631/631** tests, typecheck/build/`check:package` green | Native port Phase 4 (install-ready cut) | **cut earlier in this release round — the 24th tag and GitHub Release, Latest until the `v0.11.2` cut.** It was the **install-and-replace installable version**: the first tag whose install carries the fixed two-step first-run walkthrough and the one-click move off the Dayflow app. The follow-up row below supersedes it as the validation tree. The release gate is the folded 0.10.0 scope's recorded provider-level real-cloud smoke PASS (no key; the record may be re-run on the release commit); no npm publish (registry 404, no login — separate owner-confirmed step) |
| 0.11.2 | **Install-ready follow-up**: fix 4 (permission-aware first-run card — a `denied` Screen Recording permission turns the card amber, names the System Settings path and **DeepSeek Harness** to allow, and renders **Start native capture** disabled as **Screen Recording permission is off** / **屏幕录制权限未开启**, with the click guarded; `granted`/`unknown` keep the shipped card and the migration import stays usable), fix 4a (**Open System Settings** / **打开系统设置** anchor to `x-apple.systempreferences:com.apple.preference.security?Privacy_ScreenCapture`, a browser navigation with no route or fetch), and the migration smoke tooling (`scripts/migration-smoke.mjs` read-only into a temporary journal with a `MIGRATION SMOKE PASS`/`FAIL` verdict + `docs/MIGRATION.md`); **no** route (still 21), schema, default, command, tool, skill, entry point, or persisted-state change; **635/635** tests, typecheck/build/`check:package` green | Native port Phase 4 (install-ready follow-up) | **cut in the 2026-11-30 release round — the 25th tag and GitHub Release, Latest from that cut.** It was the **install-and-replace installable version** at that cut: **635/635** tests, **21** routes, schema v10; the recorded provider-level real-cloud smoke PASS (no key; the record may be re-run on the release commit) is the release gate; no npm publish (registry 404, no login). The `v0.11.1` tag keeps its own 631/631 / 21-route record. **Its validation-tree and `v0.11.3` wording is superseded by the paragraph above and by §0.12.x/§0.13.x/§0.14.x**: the week was planned for the `v0.12.0` tree, ran on the tagged `v0.13.0` tree (the quick look, the 27th tag, cut 2026-12-01) until §0.14.x moved it once more before any week ran, and now runs on the tagged `v0.15.0` native-video + direct-endpoint tree (29th, cut 2026-12-03 and Latest), with a blocking finding adding `v0.15.1` (the 30th tag, with `v1.0.0` then the 31st) |
| (real week on the `0.13.x` tree; formerly `v0.12.0`/`v0.11.2`) | **Real-capture validation** (the former 0.11.1 patch, now an activity on the tag): the owner's real week on the tagged `v0.15.0` tree — an installed profile with the Dayflow app migrated through the panel's **Import Dayflow history and switch** card (or, on the fresh-install route, a throwaway profile with the Dayflow database absent: `databasePath` pointed at a nonexistent path, or the app's support directory moved aside with a backup — never deleted), zero data loss across restarts, the first-run/migration walkthrough recorded (including the permission-denied card and its **Open System Settings** link), the `journal_import` path exercised, the panel's new entries checked (a goal set, a card edited and deleted, frame storage read and pruned, and a setting saved in the Settings view and applied after the restart), docs; code frozen at the tag, blocking fixes before PASS. **The manual and the sign-off are [`REAL_WEEK.md`](REAL_WEEK.md)** (prerequisites, Day 0 switch, Day 1–7 table, restarts, data integrity, rollback drill) | Native port Phase 4 acceptance / 1.0.0 prerequisite | **not a tag of its own** — runs on the tagged `v0.15.0` tree, which carries the panel-entry completion, the read-only quick look, the plugin's own recording, and the direct analysis endpoint (§0.12.x–§0.15.x); the earlier `v0.11.2`, `v0.12.0`, `v0.13.0`, and `v0.14.0` assignments were superseded **before any validated week was claimed**, so no validated days are lost. Its completion, **"REAL_WEEK.md completed on the `v0.15.0` tree with 7 PASS days"**, is the 1.0.0 gate; a blocking finding during it produces **`v0.15.1`** (the 30th tag) and a re-validated window, shifting `v1.0.0` to the 31st. |
| 1.0.0 | Replacement release: the first release whose fresh-install story is "the plugin owns the journal" **and records its own video**, with honest text-only / capture-opt-in / explicit one-click-migration copy; a release commit only (no functional diff from `v0.15.0`), npm publication only as a separate owner-confirmed step | The owner's 2026-11-30 replacement goal | **planned** — cut only after **"REAL_WEEK.md completed on the `v0.15.0` tree with 7 PASS days"** ([`REAL_WEEK.md`](REAL_WEEK.md)); the **30th** tag (the 28th is the cut `v0.14.0`, the 29th the cut `v0.15.0`; the 31st if a blocking finding forces `v0.15.1` = the 30th); not cut |

Order rationale: 0.11.0 goes first because the flip is small and config-only,
but it must be **visible** (the panel names the active source and the first-run
state) and **reversible** (config-first, no schema) before anything records on
it; **0.11.1 comes second as the install-ready tag** — the two first-run fixes
and the migration onboarding cannot stay untagged while the installed experience
is what gets validated, so they are cut into the 24th tag; **0.11.2 comes third
as the install-ready follow-up** — fix 4/4a and the migration tooling cannot stay
untagged either while the installed card is what the walkthrough meets, so they
are cut into the 25th tag; **the real week was then assigned to `v0.11.2`**
and has since moved to the tagged `v0.13.0` tree (§0.12.x, §0.13.x), then to
the tagged `v0.14.0` native-video tree (§0.14.x, cut 2026-12-01), and now to the
tagged `v0.15.0` direct-analysis-endpoint tree (§0.15.x, cut 2026-12-03 and
Latest), because a
default flip is only a claim until a week on the flipped default proves it
records without loss — the fixture rehearsal (20/20) is not that evidence; 1.0.0
is last because "installed, it replaces the app" is a release claim after
validation, not a patch. **The fold is the
recorded decision, not the fallback any more:** 0.10.0 is never tagged, and
`v0.11.0` carries both scopes (its hard gate is met by the smoke record), so the
cut tags are `v0.11.0` (23rd), `v0.11.1` (24th), `v0.11.2` (25th), then —
after the `0.12.x` line's single `v0.12.0` release (26th), the `0.13.x`
read-only quick-look release `v0.13.0` (27th, cut 2026-12-01), the `0.14.x`
native-video release `v0.14.0` (28th, cut 2026-12-01), the `0.15.x` direct-
analysis-endpoint release `v0.15.0` (29th, cut 2026-12-03 and Latest), and the
real week on it — `v1.0.0` (30th).

**The line's tags at this revision: `v0.11.0` (23rd), `v0.11.1` (24th), and
`v0.11.2` (25th) — all cut in the 2026-11-30 release round.** Before the round the
trail was **22 tags / 22 Releases** with `v0.9.2` Latest; after `v0.11.0` it was
23/23; after the `v0.11.1` cut it was 24/24; after the `v0.11.2` cut it was
25/25; after the `v0.12.0` cut it was **26 tags / 26 GitHub Releases** with
`v0.12.0` Latest, after the `v0.13.0` cut **27 tags / 27 GitHub Releases** with
`v0.13.0` Latest, after the `v0.14.0` cut **28 tags / 28 GitHub Releases** with
`v0.14.0` Latest, and after the `v0.15.0` cut it is **29 tags / 29 GitHub
Releases** with **`v0.15.0` Latest** (`v0.14.0` is the previous tag; `v0.13.0`
and `v0.12.0` before it; `v0.11.2` was Latest before the round, `v0.11.1` before
that). `v1.0.0` would be the 30th (the 31st if the real week forces a fix
release, `v0.15.1`, the 30th); npm still answers **404** (D7 answered, publish
not executed), and the publish candidate is **`0.15.0`** with **P1**/**P2**
still missing. **The post-tag first-run fixes and the migration feature were cut in
`v0.11.1`, not separately** — that was the release-round decision (§ above).
**The later permission-aware fix (fix 4), its fix 4a deep link, and the operator
migration tooling
([`scripts/migration-smoke.mjs`](../scripts/migration-smoke.mjs) +
[`docs/MIGRATION.md`](MIGRATION.md)) are cut in `v0.11.2`, not separately:** they
were on `main`, untagged, after `v0.11.1`, and the 25th tag is what makes them
installable — script and docs only for the tooling, no application code, route,
schema, or default change. **The `v0.11.2` cut is recorded**: package version
**0.11.2**, release commit **`7417844`** (`chore(release): 0.11.2`), annotated
tag **`v0.11.2`** (tag object `1ed7051`). §0.12.x moved the validation tree, so
**the owner's real week moved to `v0.12.0`, not `v0.11.2`** (no validated days
were lost), §0.13.x moved it once more to the tagged `v0.13.0` before any
week ran, and §0.14.x moved it to the tagged `v0.14.0`; the `v0.11.2` tag keeps
its own **635/635** / 21-route record and is the tag before `v0.12.0`.

**What 1.0.0 can and cannot claim** — the release copy's source: it can claim a
fresh capture-enabled profile records, analyses (text-only), and reads the
plugin's own journal with no Dayflow app — from the first-run guide through the
next morning's standup, reflection, and review queue — and that an
existing-Dayflow user can import their history and switch to the owned journal
from the panel card in one explicit click (cut in `v0.11.1`); it cannot claim
pixels, a resident menu-bar app, automatic (un-clicked) conversion of an
existing Dayflow profile, or npm availability while the registry answers 404.
The replacement runs inside the
DSH host, so capture stops when the host stops; that limitation is stated, not
hidden.

## 0.12.x iterations — the panel-entry completion line (`0.12.0` goal setting, `0.12.1` Settings view, `0.12.2` card review/edit, and `0.12.3` storage shipped in one release, `v0.12.0` — the 26th tag and the previous tag behind `v0.13.0`, cut 2026-11-30; **its real-week assignment is superseded by §0.13.x, §0.14.x, and then §0.15.x: the week runs on the tagged `v0.15.0` native-video + direct-endpoint tree (the 29th tag, cut 2026-12-03 and Latest), and 1.0.0 is planned as the 30th tag — 31st with a blocking `v0.15.1`, the 30th**)

**The line is a parity line plus one settings surface, and all four patches
ship in `v0.12.0`.** The owner's 2026-11-30 goal **"装上即取代 Dayflow app"** —
*installed, it replaces the Dayflow app* — answered **D10** and produced the
1.0.x cutover line (`v0.11.0` 23rd, the install-ready `v0.11.1` 24th, the
install-ready follow-up `v0.11.2` 25th). Reading the installed replacement
against the app it replaces, the owner then found **three daily entries the app
has and the replacement does not**: **goal setting** (the app sets a day's focus
goal with a distraction budget and focus/distraction category lists; the panel's
goal card is read-only and the owned backend has no native goal write —
`dayflow_set_goal` goes through the Dayflow write bridge, needs the app running,
and needs its "Allow edits" switch), **card review/edit** (the app changes a
card's title/category and deletes a card with its observations; the owned
backend's only *card* writes are that same bridge, and the panel tells every
owned day `edits_enabled: false` with no per-card control), and **storage
management** (frames live in `$DSH_HOME/dayflow/frames` under
`capture.keepFramesDays`, but the panel exposes only `frames_today` — no total
count, size, oldest/newest frame, path, retention readout, last sweep, or
clean-up). On the same day the owner added a **fourth requirement that is not a
parity gap**: **「应该有设置 UI 界面，不用都去 profile 调整」** — there should be
a settings UI; not everything should require editing the profile, because today
every knob the panel's three one-click setup writes do not cover is a profile
edit plus a restart. **The three daily entries are replacement-parity gaps, not
features.** The install-and-replace default path is the owned backend (a
capture-enabled profile with no Dayflow database resolves `source: owned`), so a
replacement that only edits through the app sends the user back to the app for
three daily acts — and on a Mac where the app is uninstalled, it cannot edit at
all. The line's execution plan — decisions, file-level scope, wire contracts,
acceptance at the assertion level, the route budget, risks, rollback, and tag
order — is [`PATCH_PLAN_0.12.md`](PATCH_PLAN_0.12.md). **All four patches are
included in the line's single release, `v0.12.0`** — implemented on `main` as
`5918df9`, `8be3c6a`, `6fde656`, and `2270761` — and **their trees measured
657/657, 693/693, 723/723, and 757/757 tests** (22 method entries over 22
unique paths; 23 unique paths / 24 method entries; 24 unique paths / 25 method
entries; the storage tree and the tagged tree: 26 unique paths / 27 method
entries). **The line's four cuts folded into one release, `v0.12.0` (the 26th
tag), cut 2026-11-30: package 0.12.0, release commit `446fcf5`, annotated tag
(tag object `e0f09fc`), GitHub Release Latest** — no patch commit bumped the
package version (all four carry 0.11.2), so a retro tag apiece would fail the
tag==version gate; the fold is the honest record and the four patches keep
their own implementation records, commits, and acceptance lists. What remained
on the line was the real week on the `v0.12.0` tree and 1.0.0 (27th);
**§0.13.x moved both**: the week moved to the tagged `v0.13.0` quick-look
tree, and 1.0.0 became the 28th tag (29th with a blocking `v0.13.1`, the 28th);
**§0.14.x then moved the week again, to the `v0.14.0` native-video
tree (cut 2026-12-01, the 28th tag)**, and **§0.15.x moved it once more to the
tagged `v0.15.0` direct-analysis-endpoint tree (cut 2026-12-03, the 29th tag and
Latest)**; 1.0.0 is now planned as the 30th tag (31st with a blocking
`v0.15.1`, the 30th).

**The line is four single-theme patches, one per entry — three native owned
journal writes and the settings view, its one profile write — and the four fold
into the line's one release (`v0.12.0`), each keeping its own implementation
record, commit, and acceptance list.** **0.12.0 — goal setting** *(implemented on `main` `5918df9`, included in
`v0.12.0`)*: a `src/goals.ts` store writes the owned `goals` / `goal_categories`
rows (manual source so an import cannot displace a panel-set goal; the owned read
gains a manual-row preference), a **22nd** method entry `POST /api/dayflow/goals`
(21 → 22 method entries over 22 unique paths, **9** `GET` + **13** `POST`)
accepts the goal body, and the day view's
goal card gains an inline edit form (focus minutes, distraction limit,
focus/distraction categories) plus a set-goal empty state; the dayflow backend
keeps the shipped bridge `goal_set` and its "Allow edits" gate, and
`dayflow_set_goal` becomes dual-backend. **0.12.1 — Settings view**
*(implemented on `main` `8be3c6a`, included in `v0.12.0`)*: the panel's
**fourth view** reads the currently effective settings and saves a validated,
whitelisted **partial patch** through a composition-injected bridge over the
host's `configEditor` — one path `GET` + `POST /api/dayflow/settings` (**23rd
and 24th** method entries over 23 unique paths, 10 `GET` + 14 `POST`), covering
the read
backend, the capture block
(`enabled`, interval, idle, frame cap, retention, pause apps, displays), the
analysis block (`enabled`, `consent`, provider/model or the named model list,
window/frame/call/token budgets, local providers), the automation block
(`enabled`, daily time, weekday, catch-up), and the five panel switches; the form
sends only changed keys, shows a restart notice on save, and keeps the
deployment paths and the three advanced keys (`capture.dedupeDistance`,
`capture.retentionCheckMinutes`, `analysis.intervalMinutes`) profile-only; **no
journal write, no schema change, no new config key**. **0.12.2 — card
review/edit** *(implemented on `main` `6fde656`, included in `v0.12.0`)*: a
`src/activities.ts` store updates a card's title/category and
soft-deletes a card with its observations, a **25th** method entry
`POST /api/dayflow/activities` (24 → 25 method entries over 24 unique paths,
10 `GET` + 15 `POST`, body action
`update` or `delete`, delete demands `confirm: true`) serves both, the day view
gains per-card edit and inline-confirmed delete, and the owned day payload
reports `edits_enabled: true` (there is no app switch to consult); the patch also
adds local-edit/local-delete markers and an importer skip rule so a repeat
`journal_import` or migration re-run cannot overwrite a user's card edit or
resurrect a deleted card; the two editing tools become dual-backend.
**0.12.3 — storage management** *(implemented on `main` `2270761`, included in
`v0.12.0`)*: a `src/storage.ts` read model reports the
plugin's own frames (count, bytes, day count, oldest/newest, the frames
directory, `capture.keepFramesDays` / `capture.retentionCheckMinutes`, the last
sweep, today's native count) and prunes them, exposed as a **26th** method
entry `GET /api/dayflow/storage` (11 `GET`) and a **27th** method entry
`POST /api/dayflow/storage/prune` (11 `GET` + 16 `POST` over 26 unique paths)
with two explicit modes —
retention window (never younger than the engine's one-day floor) or everything —
mandatory `confirm: true`, path containment, and the journal rows kept; Journal
insights gains a storage section under the capture strip, and the retention
value is edited in the **Settings view** rather than a second form. **No schema
change: the journal stays v10** through all four (every journal write uses
existing tables, and the settings view writes only existing config keys), the
tool/command/skill counts stay **23 / 5 / 8** (the editing tools become
dual-backend, nothing is added), the panel keeps **one entry** and its view count
moves **three → four** exactly once, at 0.12.1 (the declared Settings view; the
storage surface is a section), and **no privacy default moves** — capture
stays opt-in, analysis consent stays `none` by default, and the line stays
**text-only** (D11 is not reopened by it; no attachment peer, `includeImages`, or
`privacy_apps` is added, and the `0.12.0` *candidate* label the image line
carries in [`DECISION_BRIEFS.md`](DECISION_BRIEFS.md) §2.6/§5 is a placeholder,
not a reservation — that page says the version is assigned when a line opens,
and this line assigns `0.12.x` to replacement parity).

| Patch | Theme | Roadmap item | Status |
| --- | --- | --- | --- |
| 0.12.0 | **Goal setting entry**: the day's goal becomes editable in the panel and native on the owned backend — a new `src/goals.ts` store writes the owned `goals` / `goal_categories` rows with replace semantics, a manual `source_id` so a later import cannot displace a panel-set goal, and a read-preference fix that prefers manual rows; `POST /api/dayflow/goals` (**22nd** method entry, 21 → 22 method entries over 22 unique paths, 9 `GET` + 13 `POST`) validates the body (`focus_minutes` required 0–1440, optional `distraction_limit_minutes`, optional focus/distraction category name lists, date defaulting to the current Dayflow day) and writes the owned journal natively when the backend is owned, while the dayflow backend keeps the shipped bridge `goal_set` with the "Allow edits" gate (an edits-off profile answers the edits instruction as JSON `{ error }`); the day view's goal card gains an inline edit form (prefilled focus minutes / distraction limit / focus and distraction category chips) and an empty-state set-goal action, bilingual and without a new view or mount-time fetch; `dayflow_set_goal` becomes dual-backend. No schema, tool, command, skill, or view change | Replacement parity for the app's daily focus goal (D10, 2026-11-30) | **implemented on `main` (`5918df9`), included in `v0.12.0` (the 26th tag, cut 2026-11-30).** The plan is [`PATCH_PLAN_0.12.md`](PATCH_PLAN_0.12.md) §3.2; its tree measured **657/657** tests and **22** method entries over 22 unique paths (9 `GET` + 13 `POST`), and the tagged tree records 757/757. It is the first native owned write of the line, so it proves the store + route + dual-backend + inline-form pattern on a non-destructive act |
| 0.12.1 | **Settings view**: the panel's fourth view makes the plugin's own configuration editable without a profile edit — `GET /api/dayflow/settings` reports the resolved values plus an `editable` flag, and `POST /api/dayflow/settings` takes a **validated, whitelisted partial patch** (`source`; `capture` enabled/interval/idle/frame cap/retention/pause apps/displays; `analysis` enabled/consent/provider/model or named model list/window/frame/call/token budgets/local providers; `automation` enabled/daily time/weekday/catch-up; the five switches `panel`/`edits`/`skills`/`icons`/`memoryContext`) through a composition-injected bridge that calls the host's `configEditor.edit` and merges it into the current profile row (`source` and its `dayflow` alias written together; unknown keys and the three advanced keys preserved); the one path carries both methods, so the route set moves **22 → 24** method entries (10 `GET` + 14 `POST`) over 23 unique paths; the form sends only changed keys, skips an unchanged form, validates against the schema's bounds, and shows the restart line after save; no journal write, no schema change, no new config key, no secret or deployment path in the payload. No new entry point; the line's only view-count change (three → four) | The owner's settings-UI requirement (2026-11-30: settings should not require profile edits) — the panel's general config surface | **implemented on `main` (`8be3c6a`), included in `v0.12.0` (the 26th tag, cut 2026-11-30).** The plan is [`PATCH_PLAN_0.12.md`](PATCH_PLAN_0.12.md) §3.3; its tree measured **693/693** tests and **24** method entries over **23** unique paths (10 `GET` + 14 `POST`), and the tagged tree records 757/757. It is the line's only non-journal patch and proved the config-write + fourth-view pattern before the two writing patches |
| 0.12.2 | **Card review/edit entry**: an owned profile can change a card's title/category and delete a card from the panel with no Dayflow app, and the change survives a later import — a new `src/activities.ts` store updates the `activities` row in place (title ≤ 200 chars, category ≤ 80 chars) and soft-deletes the card and its observations, both stamping `_local_edit` / `_local_deleted` markers into `payload_json`; `POST /api/dayflow/activities` (**25th** method entry, 24 → 25 method entries over 24 unique paths, 10 `GET` + 15 `POST`) takes action `update` or `delete` (delete demands `confirm: true`; invalid or missing fields answer `400`, a missing/soft-deleted id `404`) and uses the bridge for the dayflow backend (edits-off answers the JSON `{ error }`); the importer's activity update path skips rows carrying the markers; the day view gains per-card edit (title input + category select from the day's categories) and inline-confirmed delete, and the owned day payload reports `edits_enabled: true`; the two editing tools become dual-backend. The settings view's `edits` switch (0.12.1) is the profile's tool-registration switch, distinct from the app's bridge switch. No schema change; the category tools stay bridge-only | Replacement parity for the app's card review/edit (D10, 2026-11-30) | **implemented on `main` (`6fde656`), included in `v0.12.0` (the 26th tag, cut 2026-11-30).** The plan is [`PATCH_PLAN_0.12.md`](PATCH_PLAN_0.12.md) §3.4; its tree measures **723/723** tests and **25** method entries over **24** unique paths (10 `GET` + 15 `POST`), and the tagged tree records 757/757. Its import-consistency rule is part of the patch, not a follow-up |
| 0.12.3 | **Storage management entry**: the panel shows and prunes the plugin's own frame storage — a new `src/storage.ts` read model (frames on disk, total bytes, day directories, oldest/newest frame, the frames directory, `capture.keepFramesDays` / `capture.retentionCheckMinutes`, the last sweep, today's native count, native-only journal rows) and a prune (retention window at the engine's one-day floor, or everything) that deletes only inside the plugin's frames directory, keeps the journal rows and clears their `file_path`, and never touches `~/Library/Application Support/Dayflow`; `GET /api/dayflow/storage` (**26th** method entry, lazily fetched, not on the mount-time capture-status probe) and `POST /api/dayflow/storage/prune` (**27th** method entry, 11 `GET` + 16 `POST` over 26 unique paths, modes `retention` / `all`, mandatory `confirm: true`, filesystem failure `503`); Journal insights gains a storage section (counts, size, oldest/newest, path, retention, last sweep) with two inline-confirmed clean-up choices and result copy that says the deletion cannot be undone; the retention value is edited in the **Settings view** (0.12.1) and only read out here, so no third storage route is added. No schema, config default, or other-route change | Replacement parity for the app's storage management (D10, 2026-11-30) | **implemented on `main` (`2270761`), included in `v0.12.0` (the 26th tag, cut 2026-11-30).** The plan is [`PATCH_PLAN_0.12.md`](PATCH_PLAN_0.12.md) §3.5; its tree measures **757/757** tests and **27** method entries over **26** unique paths (11 `GET` + 16 `POST`) — the tagged tree's own totals. The line's only irreversible act is here, so it was implemented last |
| (real week on the `0.13.x` tree; formerly `v0.12.0`/`v0.11.2`) | **Real-capture validation** (the activity that gates 1.0.0, now on the tree that carries the four entries **and the read-only quick look**): the owner's real week on the tagged `v0.15.0` tree — an installed profile with the Dayflow app migrated through the panel's **Import Dayflow history and switch** card (or the fresh-install route with the app absent), zero data loss across restarts, the first-run/migration walkthrough recorded, the `journal_import` path exercised, and the new entries checked: setting a goal, editing and deleting a card, reading and pruning storage, and saving a setting in the Settings view and seeing it applied after the restart. Code frozen at the tag, blocking fixes before PASS. **The manual and sign-off are [`REAL_WEEK.md`](REAL_WEEK.md)**, whose tree name and Day 1–7 table were updated in the release round | Native port Phase 4 acceptance / 1.0.0 prerequisite | **not a tag of its own** — runs on the tagged `v0.15.0` tree (29th, cut 2026-12-03 and Latest); the earlier `v0.11.2`, `v0.12.0`, `v0.13.0`, and `v0.14.0` assignments were superseded **before any validated week was claimed** (no validated days are lost), because the validated replacement must carry the panel-entry completion, the read-only quick look, the plugin's own recording, and the direct endpoint. Its completion — **"REAL_WEEK.md completed on the `v0.15.0` tree with 7 PASS days"** — is the 1.0.0 gate; a blocking finding during it produces **`v0.15.1`** (the 30th tag) and a re-validated window, shifting `v1.0.0` to the 31st. **§0.14.x and §0.15.x supersede this row:** the week now runs on the tagged `v0.15.0` native-video + direct-endpoint tree, and `v1.0.0` is planned as the 30th (31st with a blocking `v0.15.1`, the 30th) |
| 1.0.0 | Replacement release: the first release whose fresh-install story is "the plugin owns the journal", **records its own video**, **and its panel does the app's daily acts natively and owns its own settings** (goals, card review/edit, storage, the Settings view, the read-only media look-back, and the plugin's own recording), with honest text-only / capture-opt-in / explicit one-click-migration copy; a release commit only (no functional diff from `v0.15.0`), npm publication only as a separate owner-confirmed step | The owner's 2026-11-30 replacement goal | **planned** — cut only after **"REAL_WEEK.md completed on the `v0.15.0` tree with 7 PASS days"** ([`REAL_WEEK.md`](REAL_WEEK.md)); the **30th** tag (the 28th is the cut `v0.14.0`, the 29th the cut `v0.15.0`; the 31st if a blocking finding forces `v0.15.1` = the 30th); not cut |

Order rationale: **0.12.0 first** because it is the smallest native owned write
and it proves the whole journal-write pattern the later patches reuse — a store
module, a route with a dual backend, the "Allow edits" gate preserved for
dayflow, and an inline panel form — on a **non-destructive** act; it also closes
the most frequently used of the three daily entries (a goal is set each
morning). It is on `main` (`5918df9`) and was followed by **0.12.1**, the only
patch with no journal write: it proves the general
config-write path (a validated partial patch through the composition's
`configEditor`, the restart notice, the fourth-view framework) and had to land
**before** storage, whose block reads `capture.keepFramesDays` and points at the
Settings view instead of growing a form. **0.12.2 next** because card review is
the entry with the one real data-consistency constraint: native edits must agree
with the importer, so the patch carries the marker plus skip rule and the first
destructive act, and it builds directly on the goal patch's route and form
pattern. **0.12.3 last** because storage is independent of the others but needs
the same route and panel-section pattern, and putting the line's **only
irreversible act last** means the earlier implementation trees were already
validated before the
panel grows a file deletion button. **All four entries are on
`main` in that order** (`5918df9`, `8be3c6a`, `6fde656`, and `2270761`) and
**included in `v0.12.0`**. **The week comes after all four** because it
validates the replacement, and a replacement that cannot set a goal, cannot
correct a card, cannot see or prune its own frames, and still sends the owner
into the profile for every setting is exactly the gap the owner found; the
plan's order therefore was the single `v0.12.0` release (26th) → the real week
on the tagged tree → `v1.0.0`; **§0.13.x inserted the read-only quick-look
release and §0.14.x the native-video release between them: `v0.12.0` (26th) →
`v0.13.0` (27th) → `v0.14.0` (28th) → the real week on the tagged `v0.14.0` →
`v1.0.0` (29th; 30th with a blocking `v0.14.1`, the 29th)**, and **§0.15.x moves
it once more: `v0.15.0` (29th, cut 2026-12-03 and Latest) → the real week on the
tagged `v0.15.0` → `v1.0.0` (30th; 31st with a blocking `v0.15.1`, the 30th)**
— no `v0.11.3` is
planned any more, because the `v0.11.2` window it was the contingency for was
never spent, and the former four-cut schedule is withdrawn because none of the
patch commits bumped the package version (all four carry 0.11.2, so a retro tag
apiece would fail the tag==version gate). `v0.15.0` is **cut and Latest**, with
`v0.14.0` the previous tag and `v0.13.0` the one before it.

**The line's tags at this revision: `v0.12.0` (26th) — cut, Latest until the
`v0.13.0` cut (now the tag before the previous one), and the only 0.12.x tag.** The line's single release carries all four patches — the
0.12.0 goal entry, the 0.12.1 Settings view, the 0.12.2 card review/edit, and
the 0.12.3 storage work — on `main`
(`5918df9`, `8be3c6a`, `6fde656`, and `2270761`) and **included in the tagged
tree** (`446fcf5`); the withdrawn four-cut schedule's `v0.12.1`/`v0.12.2`/
`v0.12.3` tags do not exist (only a blocking-finding contingency named
`v0.12.1` remains possible after the week). It is not a renumbering of the deferred
image line either: D11 remains its own unopened theme, and the line's
text-only scope is a property of replacement parity, not a decision on pixels.
The trail is **29 tags / 29 GitHub Releases** with **`v0.15.0` Latest** after
the direct-analysis-endpoint cut (`v0.14.0`, 28th, is the previous tag,
`v0.13.0`, 27th, the one before it, and `v0.12.0`, 26th, behind that; in this
section's own record `v0.12.0` was Latest and
`v0.11.2` the previous tag); §0.13.x cut
`v0.13.0` as the **27th** and made `v1.0.0` the **28th** at that time, and
§0.14.x moved the week to the tagged `v0.14.0` (cut 2026-12-01) and `v1.0.0` to
the **29th** (30th with a blocking `v0.14.1`, the 29th); npm still
answers **404** and this
machine is not logged in (D7 answered, publish not executed), so the cut is an
annotated tag and GitHub Release only. **The release facts are recorded, and no
future tag is pre-written:** release commit **`446fcf5`**
(`chore(release): 0.12.0`), annotated tag **`v0.12.0`** (tag object
`e0f09fc`), package **0.12.0**, GitHub Release **Latest**, cut 2026-11-30. The
measured numbers recorded here are each implementation tree's (**657/657**,
**693/693**, **723/723**, and **757/757** tests; 22 method entries over 22
unique paths, 23 unique paths / 24 method entries, 24 unique paths / 25 method
entries, and 26 unique paths / 27 method entries) and the tagged tree's own
(**757/757**; 26 unique paths / 27 method entries). **The rows in §1.0.x keep
the 2026-11-30 release round's record; this section
superseded their validation-tree assignment and 1.0.0's tag number at the time
of the 0.12.x round:** the week was assigned to the `v0.12.0` tree, not
`v0.11.2`, and 1.0.0 was the 27th tag, not the 26th — the 0.12.x line's four
cuts folded into the one `v0.12.0` release. **§0.13.x superseded that
assignment once more:** the week moved to the tagged `v0.13.0` quick-look tree
(the 27th tag, cut 2026-12-01), making 1.0.0 the 28th (29th with a
blocking `v0.13.1`, the 28th). **§0.14.x superseded it again:** the week moved
to the tagged `v0.14.0` native-video tree (the 28th tag, cut 2026-12-01), making
1.0.0 the 29th (30th with a blocking `v0.14.1`, the 29th). **§0.15.x moves it
once more:** the week runs on the tagged `v0.15.0` direct-analysis-endpoint tree
(the 29th tag, cut 2026-12-03 and Latest), and 1.0.0 is planned as the 30th
(31st with a blocking `v0.15.1`, the 30th).

**Not on 0.12.x (deferred, gated, or a separate act):** image admission (D11 —
the line is text-only; the image theme keeps its own unopened line and the
`0.12.0` candidate label in [`DECISION_BRIEFS.md`](DECISION_BRIEFS.md) is a
placeholder this plan supersedes), the owned category store
(`dayflow_create_category` / `update_category` / `delete_category` stay
bridge-only), the "skip this goal" act and a clear-a-goal control, a
retention-value form or any third route in the storage block (the value is
edited in the **Settings view**, which the block reads and points at), the three
advanced config keys (`capture.dedupeDistance`,
`capture.retentionCheckMinutes`, `analysis.intervalMinutes`) and the deployment
keys (`databasePath`, `journalPath`, `agentSocket`, `searchLimit`,
`allowInstall`, `iconDirectory`, which stay profile-only and are not in the
settings payload), autosave/settings history, bulk edit or undo
stacks, the `review.cards` switch (the plugin never had a card stack), the
`dsh dayflow import` CLI (queued after 1.0.0), and the npm publish itself (a
separate owner-confirmed step — [`PUBLISH_PLAN.md`](PUBLISH_PLAN.md)). The
replacement still runs inside the DSH host, so capture stops when the host stops;
that limitation is stated, not hidden.

## 0.13.x iterations — the quick-look line (read-only card media: `v0.13.0` cut as the 27th tag on 2026-12-01 and now two tags back (`v0.15.0` is Latest); **its forward real-week/1.0.0 arithmetic is superseded by §0.14.x and then §0.15.x** — the week runs on the tagged `v0.15.0` tree (the 29th tag, cut 2026-12-03 and Latest) and 1.0.0 is planned as the 30th tag, 31st with a blocking `v0.15.1`, the 30th; the cut record below is unchanged)

**The line is one read-only patch, and it is cut as the 27th tag.** The
owner's goal **"装上即取代 Dayflow app"** — *installed, it replaces the Dayflow
app* — made the panel-entry completion (`v0.12.0`, 26th, cut 2026-11-30, now the
previous tag) the validation tree, but reading the installed replacement against the
app it replaces, the daily review still had a gap: **the app shows a card's own
screen recording (or the frames behind it), and the replacement's day view could
not show any media at all** — even though both classes were already on this Mac.
Imported Dayflow cards' `screenshots` rows point at short `.mp4` clips under
`~/Library/Application Support/Dayflow/recordings`, and native capture writes
JPEG stills under the plugin's own frames directory with their `screenshots`
rows (`source_id = 'native'`) in the owned journal. The app's card review plays
them; the plugin exposed a frame count and `v0.12.0`'s storage read/prune, but
never the media itself. **This is a replacement-parity gap, not image
admission:** the line adds a **local, read-only** way to look at media that
already exists, sends nothing to a model, changes no analysis request, and adds
no `includeImages` key, attachment peer, or `privacy_apps` list — analysis stays
**text-only**, and **D11's image line keeps its own unopened slot** (the
`0.13.x` number is not a reservation for it).

**The patch: the day card's Quick look.** Every day card gains a play entry
that opens a dialog overlay — a video player that walks the card's imported
recording clips in order (a finished clip advances to the next, stopping on the
last; prev/next wrap), a one-second slideshow of the card's frames with
Play/Pause and the same stepping, and an explained empty state when a card has
neither. The overlay is a single shell with loading/empty/error states, a retry
that re-requests the bytes, close on button/Escape/backdrop, focus moving to
the close button on open and back to the card's play entry on close, and the
read aborted when it closes. It is **not** a new view, tab, or entry point: it
is fetched lazily (opening a day never scans media), it is never gated by
`edits_enabled` (it is a read; a Dayflow profile with **Allow edits** off keeps
it), and it never builds a media path — it hands each answered segment URL to
`<video src>`/`<img src>`. Bilingual copy and the overlay styles travel with
it. The line's plan — decisions, file-level scope, wire contracts, acceptance at
the assertion level, the read-only safety model, risks, rollback, and the tag
arithmetic — is [`PATCH_PLAN_0.13.md`](PATCH_PLAN_0.13.md).

**Two new read-only `GET` routes, in the host.** `GET
/api/dayflow/card/media?record_id=N` (the **27th** unique path, the **28th**
method entry) joins the active backend read-only — the Dayflow app database or
the owned journal — reads one non-deleted card and the distinct
`screenshots.file_path` rows inside its inclusive time range, classifies each
against the two directories, and answers `kind: 'video' | 'frames' | 'none'`
with the winning class's segments in capture order (each a same-origin URL, its
capture time, and its file size), the total bytes, and the app's optional
`summary_url` (a data field only; the overlay never auto-plays it). A missing or
deleted card is `404`, a bad `record_id` is `400`, and a card with nothing
servable is a normal `none`, not an error. `GET /api/dayflow/media?kind=…&path=…`
(the **28th** unique path, the **29th** method entry) serves one file's bytes —
`kind=video` from the app's recordings directory (read-only to the plugin),
`kind=frame` from the plugin's frames directory — with the path **contained
twice** (lexically refusing `..` and absolute paths, then by real path refusing
a symlink out); a plain read is `200`, a `Range` request is `206` with
`Content-Range` so a clip seeks without a full download, an unsatisfiable range
is `416`, an escaped path `403`, and a missing root/file/non-media suffix `404`.
Every answer is `private, no-store`, carries `nosniff` and `accept-ranges`, and
the route never lists a directory, writes a file, or opens a database for
writing. The host half is `src/media.ts` (classification, containment, Range,
byte serving) and `src/card-media.ts` (the card+screenshots join and the
URL builder), with `src/paths.ts` adding the app's recordings directory;
`src/panel.ts` registers both routes and injects the two roots for tests. The
wire types and the two path constants are additive in
`src/panel-contract.ts`, and the client is `src/client/quick-look.tsx` plus the
day-card control, the lazy `fetchCardMedia` read, the pure overlay decisions in
`src/client/format.ts`, the bilingual copy, and the styles.

**Measured on the tagged `v0.13.0` tree (2026-12-01):** **799/799** tests (the
`v0.12.0` tree carries **757/757**), **28** unique panel paths / **29** method
entries (**13** `GET` + **16** `POST`, against **26 / 27** and 11 + 16 on the
`v0.12.0` tag), schema **v10** unchanged, **5** slash commands, **23** tools,
**8** skills, one panel entry and **four** views unchanged, `typecheck`, `build`,
and `check:package` green (CI green on `main` and on the tag). The suite grows by **42** cases: `tests/media.test.ts`
(18), `tests/card-media.test.ts` (10), and `tests/client-quicklook.test.ts` (13)
are new, and the existing route/contract/client suites carry the rest. **No
write exists on the line:** the two routes are `GET`-only, the new modules
contain no write call and no journal write, and a media read leaves the journal,
the app database, the frame and recording files, and the profile
byte-identical. The panel docs' **Quick look** section records the feature and
the route-count paragraph carries 28/29 (the `v0.12.0` tag measures 26/27).

| Patch | Theme | Surface | Route delta | Schema | Tag |
| --- | --- | --- | --- | --- | --- |
| 0.13.0 | **Card quick look** — the day card's read-only media look-back: imported Dayflow recording clips or the plugin's own captured frames inside one card's time range, in a lazy overlay; **no write, no capture, no model call** | one play control on every day card + a dialog overlay; **no new view, tab, or entry point** | `GET /api/dayflow/card/media` + `GET /api/dayflow/media` — 26 → **28** unique paths, 27 → **29** method entries (11 + 2 = **13** `GET`; **16** `POST` unchanged) | v10 | `v0.13.0` — **27th**, cut 2026-12-01 (now two tags back) |
| (real week on the `0.13.x` tree; formerly `v0.12.0`) | **Real-capture validation** (the activity that gates 1.0.0, now on the tree that carries the panel-entry completion and the read-only quick look): the owner's real week on the tagged `v0.15.0` tree — an installed profile with the Dayflow app migrated through the panel's **Import Dayflow history and switch** card (or the fresh-install route with the app absent), zero data loss across restarts, the first-run/migration walkthrough recorded, the `journal_import` path exercised, the panel's entries checked (a goal set, a card edited and deleted, storage read and pruned, a setting saved and applied after the restart, and a card's quick look opened: its clip played or its frames stepped), docs | Native port Phase 4 acceptance / 1.0.0 prerequisite | **not a tag of its own** — runs on the tagged `v0.15.0` tree (29th, cut 2026-12-03 and Latest); the `v0.12.0`, `v0.13.0`, and `v0.14.0` assignments were superseded **before any validated week was claimed**, so no validated days are lost. Its completion — **"REAL_WEEK.md completed on the `v0.15.0` tree with 7 PASS days"** — is the 1.0.0 gate; a blocking finding during it produces **`v0.15.1`** (the 30th tag) and a re-validated window, shifting `v1.0.0` to the 31st |
| 1.0.0 | Replacement release: the first release whose fresh-install story is "the plugin owns the journal", **records its own video**, **and its panel does the app's daily acts natively and owns its own settings** (goals, card review/edit, storage, the Settings view, the read-only media look-back, and the plugin's own recording), with honest text-only / capture-opt-in / explicit one-click-migration copy; a release commit only (no functional diff from `v0.15.0`), npm publication only as a separate owner-confirmed step | The owner's 2026-11-30 replacement goal | **planned** — cut only after **"REAL_WEEK.md completed on the `v0.15.0` tree with 7 PASS days"** ([`REAL_WEEK.md`](REAL_WEEK.md)); the **30th** tag (the 28th is the cut `v0.14.0`, the 29th the cut `v0.15.0`; the 31st if a blocking finding forces `v0.15.1` = the 30th); not cut |

**The tag arithmetic and the decision, recorded.** **The forward real-week and
1.0.0 arithmetic in the two rows above is superseded by §0.14.x and then
§0.15.x:** the week moved to the **`v0.14.0`** tree (the 28th tag, cut
2026-12-01) and then to the **tagged `v0.15.0`** tree (the 29th tag, **cut
2026-12-03 and Latest**), and `v1.0.0` is planned as the **30th** tag
(**31st** with a blocking **`v0.15.1`**, the 30th); the `v0.13.0` cut record
above and below is unchanged, and the npm candidate is now `0.15.0`. The lead's decision on
2026-12-01: the quick look is its **own release**, not a fold into the already-cut
`v0.12.0` — a retro tag on the 0.12.0 tree would fail the tag==version gate the
same way the withdrawn four-cut schedule did (every 0.12.x patch commit carries
package version 0.11.2), and the media look-back did not exist on that tagged
tree. So **`v0.13.0` was cut as the 27th tag and GitHub Release** on
2026-12-01 — release commit `994b548`, annotated tag object `8ea6c4f`, GitHub
Release **Latest until the `v0.14.0` cut**, trail **27 tags / 27 releases**,
folded from one patch; **`v0.12.0` was then the previous (26th) tag** and
`v0.11.2` (25th) the tag before it. **The real week was assigned to the tagged
`v0.13.0` tree** (then moved to `v0.14.0` by §0.14.x), because the replacement the week validates must include the
look-back; the `v0.12.0` assignment was superseded **before any week ran** (no
seven-day window has been spent, so no validated days are lost), and
`REAL_WEEK.md`'s tree name and Day 0/Day 1–7 lines were updated in the release
round (that page is not this section's edit). **At that cut, with no blocking
finding, `v1.0.0` was the 28th tag** (the 26th is `v0.12.0` and the
27th is the cut `v0.13.0`); **a blocking finding during the week was to produce
`v0.13.1`, the 28th tag**, and re-validation, making **`v1.0.0` the 29th**.
**§0.14.x and §0.15.x moved all of this once more:** the week now runs on the
tagged **`v0.15.0`** (29th, cut 2026-12-03 and Latest), **`v1.0.0` is planned as
the 30th** tag (31st with a blocking `v0.15.1`, the 30th), and the publish
candidate is **`0.15.0`**; the publish is
still not executed: D7 is answered `yes`, but **P1** (the owner's per-release
confirmation of the exact version and public name) and **P2** (an
`npm whoami`-verified login or fresh token) are still missing, so the cut was an
annotated tag and GitHub Release only and **nothing is published**. **No publish
claim is recorded**; `PUBLISH_PLAN.md` names the `0.14.0` candidate with the
re-measured counts, packs, and the still-missing **P1**/**P2**.

**What this line is not.** It is **not image admission or D11**: no frame, clip,
thumbnail, or transcript goes to a model, no analysis request changes, and no
attachment/`includeImages`/`privacy_apps` surface is added — analysis stays
text-only and D11's image line keeps its own unopened slot. It is also not a new
schema version (v10 stays), a new capture mode or retention change (frames and
recordings are read as they already exist), a storage-management change (prune
stays `v0.12.0`'s confirmed write), a new tool, command, skill, config key, panel
view, or entry point, a media gallery/browser, a transcription/OCR/AI
summarization of media, a publish, or a change to the day/month/week/insights
payloads. It adds two read-only `GET` routes, one card control, one overlay, and
the tests and docs beside them — and nothing else.

**What remains on the line:** the cut is done (2026-12-01: release commit,
annotated tag, GitHub Release, and the release round's
[`CHANGELOG.md`](../CHANGELOG.md), [`README.md`](../README.md),
[`PANEL.md`](PANEL.md), and [`REAL_WEEK.md`](REAL_WEEK.md) landed);
`PUBLISH_PLAN.md` was updated to `0.13.0` on its own page (candidate, counts,
**P1**/**P2** still missing), and §0.14.x makes `0.14.0` the publish candidate
now that the native-video cut has landed. **The real week this section assigned
to `v0.13.0` moved to the `v0.14.0` tree before any week ran** (§0.14.x), and
**that line was cut too: `v0.14.0` is the 28th tag and was Latest until the
`v0.15.0` cut** — the owner's
native-video requirement, not this line's — so this section's remaining action
is nothing; **the live remaining action is the 0.15.x endpoint line — cut as
`v0.15.0`, the 29th tag and Latest (2026-12-03) — then the week on its tagged tree,
then 1.0.0 (the 30th tag; 31st with a blocking `v0.15.1`, the 30th)**, recorded
in §0.15.x and the status block above.

## 0.14.x iterations — the native-video line (`v0.14.0` cut as the 28th tag and GitHub Release Latest on 2026-12-01: the plugin's own ScreenCaptureKit/AVAssetWriter recording, JPEG keyframes from the same stream for analysis, video storage and retention, and a video-first quick look; **its forward real-week/1.0.0 arithmetic and the 1.0.0 row below are superseded by §0.15.x** — the week now runs on the tagged `v0.15.0` tree (the 29th tag, cut 2026-12-03 and Latest) and `v1.0.0` is planned as the 30th tag, the 31st with a blocking `v0.15.1`, the 30th; the cut record below is unchanged)

**The line closes the last gap the app has over the replacement: the app records
video, and the replacement recorded only stills.**
The owner's goal **"装上即取代 Dayflow app"** made the panel entries
(`v0.12.0`) and the read-only media look-back (`v0.13.0`) the replacement's
daily review, but read against the app it replaces, the view could show the
**imported Dayflow recording clips** and the plugin's **JPEG frames** and
nothing else: the plugin's own capture takes one screenshot per
`capture.intervalSeconds` and keeps no continuous record. On an owned profile
whose Dayflow app is gone, a card had frames to step and no recording to play —
while the app it replaced had the recording. The owner's requirement is
explicit: **the replacement must record video natively** — and, once a
continuous stream exists, the **frames the analysis pipeline uses come out of
that same stream** instead of a per-tick `screencapture` process.

**The line is cut: `v0.14.0` is the 28th tag and GitHub Release Latest until
the `v0.15.0` cut (2026-12-01), package 0.14.0, release commit `73822cc`, annotated tag object
`e27694e8a92a5d9ed893943b80039785cdc388ba`, trail 28 tags / 28 releases, with
`v0.13.0` (27th) the previous tag.** The recorder commit took the tree from
**799** to **817** tests (the Swift helper, the Node provider, the engine's
`no_frame` skip, and the recorder suite); the panel commit `ee75d2e` added the
**fourth `capture.videoKeepDays` key** and its retention sweep, the
**pause→helper SIGUSR1/SIGUSR2** channel, the **videos storage read and the
`frames | videos | all` prune target**, the **native-first quick look** (media
`kind=native_video`, per-segment `source`), the **Settings model's four
snake_case fields** over the profile's camelCase keys, **and the client UI**
(the Settings form's four fields, the Storage block's videos read and second
cleanup, the quick-look source caption). The tagged tree re-measures
**853/853** tests (6.28 s) with the route inventory **28 / 29**, schema **v10**,
and **5 / 23 / 8** unchanged; `typecheck`, `build`, and `check:package` are
green, CI is green on `main` and on the tag, and the tree is clean. **What
remains:** the owner's real week on the **tagged `v0.14.0`** tree, then
`v1.0.0`; no further code round is open on this line. **The tag is cut and no
future tag is pre-written:** `v0.14.1` is the blocking contingency and `v1.0.0`
is the planned release after the week.

**This is replacement parity, not image admission.** The recording is made
locally, kept locally, played locally to the user, and **never sent to a model**:
analysis stays **text-only** (frontmost app, window title, frame hash), no
`includeImages` key, attachment peer, or `privacy_apps` list is added, and
**D11's image line keeps its own unopened slot** — the `0.14.x` number is not a
reservation for it. Unlike quick look (`v0.13.0`, which showed media that already
existed), this line **creates new private media**, so its gate is its hard rule
and it lives in the Swift helper, next to the writer.

**The patch: one stream, two outputs, one gate, and the surfaces around them.**
A Swift helper, embedded as source text and compiled lazily the way the shipped
capture helper is, runs as a long-lived child process: it owns one continuous
`SCStream`, appends samples to an `AVAssetWriter` **H.264 mp4**, and writes a
**JPEG keyframe every frame interval** with its **9×8 dHash**, reporting
JSON-lines events (`state`, `frame`, `segment`, `error`) on stdout. A Node
provider (`src/capture/recorder.ts`, new) implements the **shipped
`CaptureProvider` interface unchanged**, so the capture engine's gates, dedupe,
file naming, `screenshots` rows, and retention stay as shipped; a tick with no
frame is a **`no_frame` skip**, not an error. Segments roll every
`capture.videoSegmentSeconds` (default **60**), on a gate pause, and at
shutdown, and are written as
**`$DSH_HOME/dayflow/videos/<day>/<startMs>-<endMs>.mp4`** — the time range is in
the file name, so **no schema row, table, or column is added** (v10 stays) and
quick look can match a card's range without a migration. The **privacy gate
runs inside the helper, once a second**: the user's pause (delivered as
**SIGUSR1 pause / SIGUSR2 resume** from the Node side once the helper's handlers
are live), input idle past `capture.idleSeconds`, a locked screen or sleeping
display, and `capture.pauseApps` all finalize the open segment and stop the
keyframe writer, and a resume opens a new segment, so **a paused span produces
no new file**. Four config keys —
**`capture.videoEnabled`** (on by default whenever capture is on — the config
default is `true`; `false` keeps today's
capture path exactly), **`capture.videoSegmentSeconds`** (10–600),
**`capture.videoFps`** (1–15, default 2), and **`capture.videoKeepDays`**
(0–90, default 7; **0 disables** automatic deletion and the sweep's own floor is
1 day) — resolve through the shipped config, and the **Settings model**
round-trips all four (snake_case wire names over the profile's camelCase keys)
and the view's four form fields ship in `v0.14.0`. The existing
engine's retention sweep extends to videos: segments older than
**`capture.videoKeepDays` days** and hidden temporary segments older than an
hour are removed. The **storage read/prune grows a videos block** (bytes, files,
day directories, oldest/newest, the resolved `videoKeepDays` window) with an
**additive `target: 'frames' | 'videos' | 'all'`** on the shipped confirmed
prune, so the app's recordings stay read-only and untouched. And **Quick look
prefers the plugin's own recording on an owned profile**: the card-media read
lists finalized segments overlapping the card's range (half-open, name-parsed),
answers **native video → imported app clips → frames → none** (a Dayflow profile
prefers its imported clips and falls back to native; the two sources are never
mixed), and the media route serves it through one additive
**`kind=native_video`** value with a per-segment `source: 'native' | 'dayflow'` —
**no new route path or method** (28 / 29 stays, and the card-media wire shape
keeps its shipped `kind`). A helper failure
(no Swift toolchain, no permission, a crash, an unwritable videos directory)
never regresses capture: the shipped screenshot provider is the fallback and the
video state and reason are surfaced in the capture status line.

**The feasibility primitive is measured, not assumed.** A prototype outside the
repository (`/tmp/scktest`, not committed) compiled a Swift
`ScreenCaptureKit` + `AVAssetWriter` recorder with `swiftc` on **macOS 15.1
(24B83, arm64, Swift 6.0.3)** and recorded a real clip: `ffprobe` reports
**h264, 1280×800, 5.116667 s, 11 frames, 187,971 bytes, 293,896 bps**, and an
extracted frame is real screen content, not a blank frame — ≈**36.7 KB/s ≈
2.2 MB/min ≈ 132 MB/h** at the prototype's ~2 fps of a mostly static screen.
The prototype proves the API path only; it has no rolling segments, no gate, and
no JPEG handoff. The disk truth is stated honestly rather than promised: a
typical screen is expected at **2–5 MB/min** (up to ~10 MB/min under heavy
motion), i.e. **≈1–2.5 GB for an 8-hour day** and **≈7–18 GB at the default
7-day `videoKeepDays` window** in the worst case; the real week records an
actual day's bytes, and the first levers are `videoFps: 1`, `videoKeepDays`, and
the storage delete.

**The line was one cut, and its arithmetic is recorded.** The plan of record
was a single **`v0.14.0`, the 28th tag** carrying the recorder, the stream
frames, the gate, the four keys, the video storage, and the video-first quick
look — and that is the tree that was cut and tagged (**853/853** tests; the
client UI landed in `ee75d2e` and the docs sweep in the release commit); the real
week now runs on the **tagged `v0.15.0` tree** — the earlier `v0.12.0`
and `v0.13.0` assignments, and the `v0.14.0` one, were superseded **before any
validated week was claimed**, so no validated days are lost — and **`v1.0.0` is
planned as the 30th tag**; a blocking finding during the week produces
**`v0.15.1` (the 30th tag)** and a re-validated window, making **`v1.0.0` the
31st**. The de-scope split (tag the server-side tree and
move the client fields one release later) was **not taken** and is kept only as
the shape a blocking `v0.15.1` would follow; whichever shape a future release
takes, **the retention sweep ships with the recorder** — a recorder without
retention is unbounded disk. The npm candidate was **`0.14.0`** at that cut;
**P1** /**P2**
are still missing and **nothing is published**, and the candidate became
**`0.15.0`** at the 2026-12-03 cut.

| Patch | Theme | Surface | Route delta | Schema | Tag |
| --- | --- | --- | --- | --- | --- |
| 0.14.0 | **Native video recording** — ScreenCaptureKit/AVAssetWriter H.264 mp4 segments plus the JPEG keyframes the capture engine stores, from one continuous stream; a Swift-side privacy gate; video storage and retention; a video-first quick look | one recorder helper + provider, four config keys, the Settings model's four fields and the view's four form fields, a videos block in storage, a native-video source in quick look; **no new view, entry point, tool, command, skill, or route path** | **no new path and no new method**: `GET /api/dayflow/media` gains one additive `kind=native_video` value; the card-media, capture-status, storage, and settings payloads gain additive fields — 28 / **29** unchanged | **v10** (no table, no column, no row for video; segment times live in the file name) | `v0.14.0` — **cut 2026-12-01**, the **28th** tag and GitHub Release **Latest until the `v0.15.0` cut** (release commit `73822cc`, tag object `e27694e`); package 0.14.0 |
| (real week on the `0.15.x` tree; superseded from the `0.14.x` tree by §0.15.x) | **Real-capture validation**, now including video **and the direct analysis endpoint**: the owner's real week on the tagged `v0.15.0` tree — an installed profile with the app migrated, seven days of capture and text-only analysis, restarts, a card's quick look playing the plugin's own recording, a paused/idle/locked span recording nothing, the storage numbers including videos, a preset + API key saved through the Settings card and a day analysed through the direct endpoint, the host fallback after clearing it, and zero data loss | Native port Phase 4 acceptance / 1.0.0 prerequisite | **not a tag of its own** — runs on the tagged `v0.15.0` tree; its summary row also fills [`CUTOVER_REHEARSAL.md`](CUTOVER_REHEARSAL.md)'s real-profile row | — | — |
| 1.0.0 | Replacement release: the installed plugin owns the journal, **records its own video**, **and can analyse through the owner's own OpenAI-compatible endpoint**, with honest text-only / capture-opt-in / explicit one-click-migration copy; a release commit only (no functional diff from `v0.15.0`), npm publication only as a separate owner-confirmed step | The owner's replacement goal | — | — | `v1.0.0` — planned **30th**, after the week's 7 PASS days (**31st** if a blocking finding forces `v0.15.1`, the 30th); not cut |

**What this line is not.** It is **not image admission or D11**: no frame,
keyframe, clip, thumbnail, or transcript goes to a model, no analysis request
changes, and no attachment/`includeImages`/`privacy_apps` surface is added —
analysis stays text-only and D11's image line keeps its own unopened slot. It is
also not a new schema version (v10 stays), a new table or row for video, a
migration or import of the app's recordings, a new route path, method, tool,
command, skill, panel view, or entry point; not audio capture, not multi-display
video compositing in 0.14.0 (video records the main display; `capture.displays`
keeps its shipped frame behavior), not an always-on recorder (capture stays
opt-in and every gate applies), not OCR/transcription/AI summarization of video,
not a publish, and not a change to the day/month/week/insights payloads.

**What remained on the line (superseded by §0.15.x, now cut):** the owner's real
week on the tagged `v0.14.0` tree — now the tagged `v0.15.0` tree, which adds the
direct endpoint — then `v1.0.0` (planned as the 30th tag; 31st with a blocking
`v0.15.1`, the 30th).
The line's code, client UI, docs, and cut all landed: the recorder and panel
work on `main` (`a8d92dc`, `ee75d2e`), the tagged `v0.14.0` tree at
**853/853** tests, and the release round's docs sweep in `73822cc`. The line's
plan — decision, file-level scope, the Swift helper and provider contracts, the
gate, config, storage, quick look, the test budget, acceptance at the assertion
level, risks, rollback, the split, and the tag arithmetic — is
[`PATCH_PLAN_0.14.md`](PATCH_PLAN_0.14.md).

## 0.15.x iterations — the direct-analysis-endpoint line (`v0.15.0` **cut 2026-12-03 as the 29th tag and GitHub Release Latest**: analysis can choose a supplier/reseller preset and call a plugin-owned OpenAI-compatible endpoint with its API key stored in the DSH credential seam, migrated from `dsh-paper-reader`; the real week now runs on the tagged `v0.15.0` tree, and `v1.0.0` is planned as the 30th tag — the 31st with a blocking `v0.15.1`, the 30th)

**The owner's requirement: analysis must offer supplier/reseller presets and a
direct API key.** On 2026-12-03 the owner asked that the analysis provider
selection work the way the mature `dsh-paper-reader`'s translation-endpoint
settings already do — pick a **preset** (DeepSeek, 智谱 GLM, Kimi, OpenRouter, or
a custom OpenAI-compatible endpoint), fill a **base URL**, a **model**, and an
**API key**, see the saved key **masked**, and **test before save** — and have
analysis call that endpoint **directly** (`POST {baseUrl}/chat/completions` with
a bearer key) instead of requiring a matching **DSH provider route** in the
profile. The shipped analysis path reads `resolved.analysis.provider`/`model`
(or the active `analysis.models` entry) and hands it to `ctx.llm.stream()`;
option A over host routes (shipped in `v0.11.0`) stays the fallback, but it
cannot express the one base URL + one key a coding-plan or reseller endpoint
actually gives the owner, and the panel has no key field at all.

**Two recorded positions are amended, one is preserved.** The decision briefs'
D2 option-C recommendation — "do not build a plugin endpoint/credential surface;
declare an OpenAI-compatible provider in the host profile with `apiKeyEnv`" —
is **superseded by the owner's explicit requirement** (recorded here and in
[`PATCH_PLAN_0.15.md`](PATCH_PLAN_0.15.md) §1.2/§1.4; the host-profile route
stays the documented alternative and the shipped fallback). The owner-decision
page's key-safety rule ("the plugin never holds a key") is **preserved in
substance**: the plugin's profile, journal, logs, and panel bundle still hold no
key, and the plugin never becomes the credential store — the key lives in the
**host's credential seam** (`ctx.credentials`) under the fixed reference
`DAYFLOW_ANALYSIS_API_KEY`, which the host owns, masks, resolves per operation,
and whose writability the route honours. The panel is only an authorised
front-end to that seam.

**The patch.** The line adds, behind a new optional config block and the
credential reference:

- **`analysis.endpoint`** — `baseUrl` + `model` + optional `label` (three new
  config keys), written through the host config editor like every other
  settings write, validated at load and at save (absolute `http(s)` URL with a
  host; no embedded credentials, query, or fragment; `label` ≤80 chars), and
  complete only when both URL and model are present — a half-written block
  falls back to the shipped provider/model pair. Precedence: **direct endpoint
  > named `analysis.models` > legacy pair.** A profile that names no endpoint
  resolves and behaves **byte-identically** to `v0.14.0`.
- **The key in the host credential seam** — `credentialRef`
  `DAYFLOW_ANALYSIS_API_KEY`; written/cleared only through
  `ctx.credentials.set`/`unset`; the `GET` route uses **`describe()` only**
  (configured, provider-masked preview, writable, source) and never returns the
  value; the analyser **resolves it once per call**, so a rotated key applies to
  the next call without a restart. Nothing caches or logs it, and every quoted
  error body is redacted of the exact key. No new npm dependency: the seam is
  read structurally through `ctx.get('credentials')`, and a host without it has
  an unavailable endpoint (explicit fallback, not a crash).
- **A direct analyser beside the host adapter** (`src/analyse/direct.ts`): one
  non-streaming `POST {baseUrl}/chat/completions` with the same
  system+user prompt the host path sends, `temperature: 0`, an optional
  `max_tokens`, a `Bearer` key, `choices[0].message.content` accepted as a
  string or as text parts, `usage.prompt_tokens`/`completion_tokens` feeding the
  shipped token ledger, and the reported model recorded as the usage model. The
  retry/timeout policy stays in `analyse/llm.ts`; the adapter only classifies a
  failure as `timeout` or `failed` and redacts/bounds the quoted body. The
  ledger records the bookkeeping provider string `direct-endpoint`; the panel's
  model summary names the endpoint's label or host instead. **Direct calls are
  non-streaming; SSE is not promised.**
- **Test before save** (`testAnalysisEndpoint`): one minimal
  `chat/completions` probe (`max_tokens: 1`, one `ping` message, 15 s ceiling,
  `redirect: 'error'`), and a save only after a 2xx **that carries a `choices`
  array** — several compatible gateways answer 200 with an error envelope when
  the base path is wrong. A failed probe writes **neither** the key nor the
  profile. The probe uses the form's new key, or the stored key resolved
  server-side when the field is blank, so "test before save" also covers an
  endpoint edit that keeps the existing key.
- **One new route**: `GET`/`POST /api/dayflow/analysis/endpoint` (**+1 path, +2
  methods**). `GET` answers `{ endpoint: { baseUrl, model, label? } | null,
  credential: { configured, masked?, writable, source? } }` and never the key.
  `POST` validates the body (`baseUrl`/`model` together; both blank clears the
  block; `label`-only renames; a non-empty `apiKey` stores after the probe;
  blank keeps; `clearKey` removes), test-before-saves, and answers
  `{ saved: true, endpoint, credential }`; the profile write restarts the
  plugin. Errors are JSON: `400` invalid input / probe failure, `503` when the
  composition has no credential service, config editor, or loader entry.
- **Consent and URL rules**: a complete endpoint **stands in for** the
  provider/model pair in `decideAnalysis` (pixel path) and `decideTextAnalysis`
  (the day/week closes), so the shipped provider/model checks do not block it.
  The endpoint is **cloud**: `none` blocks, `cloud` accepts it, and `local`
  accepts **only loopback** (`localhost`, `127.0.0.1`, `::1`) — otherwise the
  new blocked reason **`consent:endpoint-not-local`**, enforced at profile load,
  at save, and at test. The URL rules (scheme, host, no userinfo/query/fragment,
  `redirect: 'error'`) bound the egress. Text-only is unchanged: the request
  carries the shipped prompt text, no pixel or media path, and **D11 stays
  open**.
- **Worker / command / automation wiring**: the composition reads the credential
  service once and hands the worker, `/dayflow-analyze`, the day close's brief +
  insights, and the weekly close **one analyser choice** — direct when the
  endpoint is complete and the credential seam is mounted, the shipped host
  adapter otherwise. An endpoint that cannot be used (no credential service;
  the defensive local mismatch) falls back to the host adapter **explicitly**,
  with the reason surfaced in the analysis status summary's additive
  `source: 'host' | 'direct'` and `endpointFallback` fields; an empty key fails
  the call loudly before any
  network I/O instead of silently routing screen metadata elsewhere. The mount
  shape (inside the `llm` injection) is kept; direct mode never calls
  `llm.stream`.
- **The Settings card** (client): a **direct analysis endpoint** block inside the
  existing Settings view's Analysis section — preset select, base URL, model
  (+datalist suggestions), optional label, a password key field whose
  placeholder shows the masked preview, **测试并保存 / Test & save**, **清除
  key / Clear key**, and **恢复 DSH 默认 / Use host default**. Presets fill the
  URL and seed the model suggestions without overwriting a typed model; a saved
  URL maps back to its preset. The card says the endpoint is a cloud
  destination, that the key is stored in DSH's credential store (not the
  profile), and that a save restarts the plugin. Bilingual copy, no new view or
  entry point.

**The migration is a port, not a copy.** `dsh-paper-reader`'s preset list, its
URL→preset lookup, its mask rule, its one-token probe, and its
validate→test→persist order are migrated; **OpenRouter is added** to the preset
list, the key moves from the reference project's `0600` JSON file to the host
credential seam, its DELETE route becomes the explicit clear/clear-key actions
on the one POST, and the project's babeldoc reasoning-toggle hack and its
MinerU/TypeSafe/embed cards are **not** migrated (different features). The
reference's file config is not read: the owner re-enters the key once in the
panel, or exports `DAYFLOW_ANALYSIS_API_KEY` in a headless composition.

**Counts, and what this line does not move.** The pre-line tree was the tagged
`v0.14.0`: **853/853** tests, **28 unique paths / 29 method entries** (13 `GET`
+ 16 `POST`), schema **v10**, **5/23/8** commands/tools/skills, one entry with
four views, npm **404**. The line ships **29 unique paths / 31 method entries
(14 `GET` + 17 `POST`)** — the new route adds one path and both methods, so the
brief's "29/30" is reconciled to **29/31** in
[`PATCH_PLAN_0.15.md`](PATCH_PLAN_0.15.md) §6 (reaching 30 would require
retiring the shipped analysis-setup route, which this line keeps); schema
**v10**, **5/23/8**, and one entry with four views stay; the config surface
grows by **three keys**; there is **no new npm dependency**, no new table, no
new journal row, and no new view, entry point, tool, command, or skill. The
tests grow by the direct-adapter suite, the endpoint config/credential/probe
suite, the consent/status/panel/plugin extensions, and the client preset/form
cases — **the tagged tree re-measures 938/938 tests** (853 at `v0.14.0`), with
`check:package` measuring **180 files / 3.00 MB packed**.

**The tag arithmetic is recorded, not pre-written.** The line landed as one
cut, **`v0.15.0`, the 29th tag**, on top of the 28-tag trail (`v0.14.0`, 28th,
is the previous tag and `v0.13.0` the one before it). Release commit
**`524de10`**, annotated tag **`v0.15.0`** (tag object
`d81cb6259c9612268808adb03fdc8ed5c34a0af4`), GitHub Release **Latest**, cut
2026-12-03. The owner's real week runs on the **tagged `v0.15.0` tree** — the
`v0.12.0`, `v0.13.0`, and `v0.14.0` assignments were superseded; the repository
records no validated week on any of them, so no validated day is lost, and if a
window was in fact started the 7 PASS days are re-run on `v0.15.0` — and
**`v1.0.0` is planned as the 30th tag**; a blocking finding during the week
produces **`v0.15.1` (the 30th tag)** and a re-validated window, making
**`v1.0.0` the 31st**. The npm candidate is **`0.15.0`**; the
publish stays a separate owner-confirmed step, **P1**/**P2** remain missing, and
npm stays **404**. **No future tag is pre-written:** `v0.15.1` is only the
blocking contingency and `v1.0.0` is the release after the week.

| Patch | Theme | Surface | Route delta | Schema | Tag |
| --- | --- | --- | --- | --- | --- |
| 0.15.0 | **Direct OpenAI-compatible analysis endpoint** — supplier/reseller presets (DeepSeek, 智谱 GLM, Kimi, OpenRouter, custom), `analysis.endpoint` (base URL/model/label), the API key in the host credential seam, a direct analyser beside the host adapter, test-before-save, and the explicit host-pair fallback | two new host modules (`analyse/endpoint.ts`, `analyse/direct.ts`), **+3 config keys**, the credential reference `DAYFLOW_ANALYSIS_API_KEY`, one Settings card (client), additive status/settings fields; **no new view, entry point, tool, command, skill, or dependency** | **+1 path, +2 methods**: `GET`/`POST /api/dayflow/analysis/endpoint` — 28 / 29 → **29 / 31** (14 `GET` + 17 `POST`); the brief's "29/30" reconciled in the plan §6 | **v10** unchanged (no table, column, row, or migration; the key lives in the host credential store) | `v0.15.0` — **cut 2026-12-03**, the **29th** tag and GitHub Release **Latest** (release commit `524de10`, tag object `d81cb62`); package 0.15.0 |
| (real week on the `0.15.x` tree) | **Real-capture validation**, now including video and the direct endpoint: the owner's real week on the tagged `v0.15.0` tree — the shipped checks plus a preset + key saved through the Settings card, a day analysed through the direct endpoint, the host fallback after clearing it, and zero data loss | Native port Phase 4 acceptance / 1.0.0 prerequisite | **not a tag of its own** — runs on the tagged `v0.15.0` tree; its summary row also fills [`CUTOVER_REHEARSAL.md`](CUTOVER_REHEARSAL.md)'s real-profile row | — | — |
| 1.0.0 | Replacement release: the installed plugin owns the journal, records its own video, **and can analyse through the owner's own OpenAI-compatible endpoint**; a release commit only (no functional diff from `v0.15.0`), npm publication only as a separate owner-confirmed step | The owner's replacement goal | — | — | `v1.0.0` — planned **30th**, after the week's 7 PASS days (**31st** if a blocking finding forces `v0.15.1`, the 30th); not cut |

**What this line is not.** It is **not image admission or D11**: no pixel,
frame, clip, thumbnail, or attachment enters the probe or the call; analysis
stays **text-only** and D11's image line keeps its own unopened slot. It is also
not a new DSH provider adapter or a registration in the host provider directory
(the host-profile route stays the documented alternative/fallback), not a plugin
credential store (the host seam owns the key), not streaming/SSE for the direct
call, not a multi-endpoint fallback chain (one active endpoint; clearing is the
fallback), not a change to the shipped `analysis.models`/pair semantics, not a
new schema version (v10), table, journal row, view, entry point, tool, command,
skill, or npm dependency, not a migration of the reference project's file
config, not a re-run of its babeldoc reasoning toggle, and not a publish.

**What remains on the line, and what is claimed here.** The line is
**implemented, tagged, and released**: the implementation commit **`dad6810`**
carries the two host modules and the wiring, the route with its
validation/test/save order, the client card and its bilingual copy, the
new/extended test suites, and the docs update (CONFIGURATION, PANEL,
ARCHITECTURE, PROVIDERS, OWNER_DECISIONS/REAL_WEEK's `v0.15.0` tree and endpoint
checks, CHANGELOG/README); the release commit **`524de10`** carries the version
bump and the docs sweep; the cut is **`v0.15.0`, the 29th tag and GitHub Release
Latest** (2026-12-03). **What remains is the owner's real week on the tagged
tree**, then `v1.0.0` (the 30th tag; 31st with a blocking `v0.15.1`, the 30th).
The line's plan — the owner requirement, the migration map, the
config/credential contract, the direct analyser and probe, the route,
consent/SSRF/privacy, the worker wiring, the Settings card, the test budget,
acceptance at the assertion level, the risks/rollback, the count reconciliation,
and the tag arithmetic — is [`PATCH_PLAN_0.15.md`](PATCH_PLAN_0.15.md), now the
cut record.

## Next line (1.0.0)

The 1.0.0 line now **exists as the cutover line above (§1.0.x)**: the
owner's 2026-11-30 replacement goal answered **D10**, and that line's cuts
(0.11.0 mechanics, the install-ready 0.11.1, the install-ready follow-up 0.11.2,
the 0.12.x panel-entry completion cut as `v0.12.0` — the 26th tag, cut
2026-11-30 — the 0.13.x read-only quick look cut as `v0.13.0`, the 27th, on
2026-12-01, the 0.14.x native-video line cut as `v0.14.0` —
the 28th, on 2026-12-01 — and the 0.15.x direct-analysis-endpoint line
**cut as `v0.15.0`, the 29th and Latest on 2026-12-03** — the real week on the
tagged `v0.15.0` tree, the 1.0.0 release) are its plan
([`PATCH_PLAN_1.0.md`](PATCH_PLAN_1.0.md)), with the week's owner-facing manual
and sign-off in [`REAL_WEEK.md`](REAL_WEEK.md), the panel-entry line
(§0.12.x: goal setting, the Settings view, card review/edit, and storage —
all four included in `v0.12.0`), the quick-look line
(§0.13.x: the day card's read-only media look-back, two read-only `GET` routes,
no write; [`PATCH_PLAN_0.13.md`](PATCH_PLAN_0.13.md)), the native-video line
(§0.14.x: the plugin's own ScreenCaptureKit/AVAssetWriter recording, frames from
the same stream, video storage, a video-first quick look;
[`PATCH_PLAN_0.14.md`](PATCH_PLAN_0.14.md)), and the direct-endpoint line
(§0.15.x: supplier/reseller presets, `analysis.endpoint`, the API key in the
host credential seam, test-before-save, the host fallback;
[`PATCH_PLAN_0.15.md`](PATCH_PLAN_0.15.md)) between the follow-up cut
and the week. This section keeps the cross-line
checklist and the engineering-prep record, updated to that goal — the 0.9.x
line's two functional patches landed without a functional default change, its
one maintenance patch 0.9.2 changed none of these prerequisites, the folded
0.10.0 scope ships in `v0.11.0` with the analysis work D1 and D2's direction
authorised (option A implemented; its real-cloud smoke PASS is recorded), the
**install-ready `v0.11.1`** carries the two first-run fixes and the
migration onboarding, and the **install-ready follow-up `v0.11.2`** carries the
permission-aware card, its deep link, and the migration tooling — while still
changing no capture, import, or cutover default; the `0.12.x` line then adds the
four panel entries (three journal entries natively and the Settings view as the
general profile write, plus the storage surface — all four included in
`v0.12.0`) with no schema or privacy-default
change and no tool, command, or skill change — its one declared surface-count
change is the panel's fourth view; the `0.13.x` line adds the read-only card
quick look (two `GET` routes, one card control, one overlay) with no schema,
privacy-default, capture, tool, command, skill, or view-count change; the
`0.14.x` line adds the plugin's own video recording and the frames drawn from
its stream (one recorder helper + provider, four `capture.video*` keys, the
pause→helper signals, the videos storage read/prune target, a native-video
quick-look source) with no schema, route
path, method, tool, command, skill, or view change, and its one declared
default-surface change is that a capture-enabled profile records video; and the
`0.15.x` line adds the direct analysis endpoint (two host modules, three
`analysis.endpoint` keys, the `DAYFLOW_ANALYSIS_API_KEY` credential reference,
one `GET`/`POST` route, the Settings card) with no schema, tool, command, skill,
or view change — its declared surface growth is the route inventory
(**28 / 29 → 29 / 31**) and the three config keys, and its one privacy-surface
change is that the analysis destination can now be an owner-supplied URL:

1. **1.0.0 prerequisites (all required):** `v0.11.0` (23rd), the install-ready
   `v0.11.1` (24th), and the install-ready follow-up `v0.11.2` (25th) tagged in
   the 2026-11-30 release round; the `0.12.x` line's single cut — **`v0.12.0`,
   the 26th tag** — carrying all four panel entries
   (§0.12.x: goal setting, the Settings view, card review/edit, and storage are
   all included in the tagged tree; **cut 2026-11-30, previous tag**) — **done**;
   the `0.13.x` line's cut — **`v0.13.0`, the 27th tag** — carrying the
   read-only card quick look
   (§0.13.x: **cut 2026-12-01**, release commit `994b548`, tag object
   `8ea6c4f`, GitHub Release **Latest until the `v0.14.0` cut**; measured
   **799/799** tests and **28** unique panel paths / **29** method entries;
   no write on the line) — **done**;
   the `0.14.x` line's cut — **`v0.14.0`, the 28th tag** — carrying the
   plugin's own video recording
   (§0.14.x: ScreenCaptureKit/AVAssetWriter segments, JPEG keyframes from the
   same stream, the Swift-side privacy gate, the **four** `capture.video*` keys,
   the pause→helper signals, the video retention sweep, the `videos` storage
   read/prune target, a video-first quick look, and the panel's Settings form
   and Storage videos block; **cut 2026-12-01**, release commit `73822cc`, tag
   object `e27694e`, GitHub Release **Latest**; measured **853/853** tests and
   **28 / 29** routes; the client UI landed in `ee75d2e` and the docs sweep in
   the release commit; its plan is
   [`PATCH_PLAN_0.14.md`](PATCH_PLAN_0.14.md)) — **done**;
   the `0.15.x` line's cut — **`v0.15.0`, the 29th tag** — carrying the
   direct analysis endpoint
   (§0.15.x: supplier/reseller presets, `analysis.endpoint`, the API key in the
   host credential seam, test-before-save, the host-pair fallback, the Settings
   card; **cut 2026-12-03**, measured **938/938** tests and **29 / 31**
   routes; its plan is [`PATCH_PLAN_0.15.md`](PATCH_PLAN_0.15.md)) — **done**;
   the **real captured week on the tagged `v0.15.0` tree** — the last
   remaining
   prerequisite — recorded
   and signed off as **"REAL_WEEK.md completed on the `v0.15.0` tree with 7 PASS
   days"**
   ([`REAL_WEEK.md`](REAL_WEEK.md): the Day 0 migration/analysis switch, seven
   consecutive Dayflow days with capture and text-only analysis on `source:
   owned`, the plugin's own recording playing in quick look, a gated span
   recording nothing, the video storage numbers, a preset + API key saved through
   the Settings card and a day analysed through the direct endpoint, the host
   fallback after clearing it, at least two restarts with zero
   data loss, the data-integrity
   comparison, the media look-back check, and the sign-off; its summary row also
   fills
   [`CUTOVER_REHEARSAL.md`](CUTOVER_REHEARSAL.md)'s real-profile row); **D10
   answered**
   (2026-11-30 — the flip landed in `v0.11.0`, not in 1.0.0); **D2's option A
   sufficient** for the analysed week **and D2's option C now owner-required as
   the direct endpoint** (the B form stays open and is not a
   gate; **D1 = `cloud`** is answered, and the owner's DeepSeek-first direction
   names the first entry); **D11 open is not a blocker** — 1.0.0 ships text-only
   and image admission is a later theme, while the quick look is local playback
   of media already on the Mac, not image admission; **D7 = `yes`** (publication
   is a separate reviewed step, so 1.0.0 can ship as a GitHub Release even if the
   publish is still pending); and the first-run/rollback walkthrough exercised
   on the real cutover, extending [`RUNBOOK.md`](RUNBOOK.md).
2. **Not without the owner:** image admission (D11, with vision-capable D2
   entries), the publish execution itself (D7's reviewed step), and the
   owned-journal write path beyond the `0.12.x` goal and card writes (the
   category store stays bridge-only). **The default flip is no longer on this
   list** — D10 is answered and the flip landed in `v0.11.0`.
3. **The next action:** run the owner's real week on the **tagged `v0.15.0`**
   tree against [`REAL_WEEK.md`](REAL_WEEK.md) (its tree name and Day 0/Day 1–7
   rows were moved in the `v0.15.0` release round and the endpoint checks were
   added), then cut 1.0.0 as the **30th** tag. The `0.15.x` line itself is
   **done**: implemented (`dad6810`) and cut as `v0.15.0`, the 29th tag and
   Latest on 2026-12-03 (§0.15.x; plan
   [`PATCH_PLAN_0.15.md`](PATCH_PLAN_0.15.md)); the owner's
   remaining
   decisions are D11 (only if the image path is wanted) and D2's B form
   (only if B is wanted; **C is now owner-required** as the direct endpoint,
   §0.15.x). The consolidated list, with each question's options,
   safe default, unlocked patch, and the cost of not answering, is
   [`OWNER_DECISIONS.md`](OWNER_DECISIONS.md).
4. **No 1.0.0 without the week.** `v0.11.0` ships the flip as a pre-1.0 minor
   behind config (cut in the 2026-11-30 release round), but 1.0.0 — the claim
   that a fresh install replaces the app — is cut only after the real week on
   the tagged `v0.15.0` tree is
   **"REAL_WEEK.md completed on the `v0.15.0` tree with 7 PASS days"**,
   with zero data loss. A failing
   week is a fix patch (`v0.15.1`, the 30th tag) and another window, never a
   release (1.0.0 then becomes the 31st tag).

**Engineering prep and its standing.** The four items on or beside the 1.0.0
checklist are now scheduled rather than waiting on an answer:

- **The operator runbook** ([`RUNBOOK.md`](RUNBOOK.md)) is written for the
  machine as it is today; 0.11.0 extended it with the first-run setup, the
  Dayflow→owned conversion, and the migration operator page
  ([`MIGRATION.md`](MIGRATION.md)) ships with `v0.11.2`; the real week on the
  tagged `v0.15.0` tree records the
  walkthrough against a real
  cutover in [`REAL_WEEK.md`](REAL_WEEK.md) (the prerequisite that still needs
  the week).
- **The rehearsal** ([`CUTOVER_REHEARSAL.md`](CUTOVER_REHEARSAL.md),
  `npm run rehearsal`, **20/20** fixture checks) already exists; the real week on
  the tagged `v0.15.0` tree keeps its own day-by-day record and sign-off
  in
  [`REAL_WEEK.md`](REAL_WEEK.md), and its summary row fills the rehearsal's
  real-profile row under `source: owned` with the week's deviations paragraph.
- **The real-week manual** ([`REAL_WEEK.md`](REAL_WEEK.md)) is written: the
  prerequisites and backups, the Day 0 migration/analysis switch, the
  Day 1–7 check table, the restart and data-integrity evidence, the rollback
  drill, and the owner sign-off. **It is the 1.0.0 gate** — "REAL_WEEK.md
  completed on the `v0.15.0` tree with 7 PASS days" — and no fixture run, migration smoke,
  or CI pass substitutes for it. Its tree name and Day 0/Day 1–7 lines moved to
  `v0.13.0` in that release round (which also added the quick-look check: open a
  card, play its clip or step its frames, confirm no write); §0.14.x moved them
  once more to the tagged `v0.14.0` and added the video checks (a card's
  recording plays, a gated span records nothing, the storage numbers include
  videos), landed in the release round; §0.15.x moved them to the tagged
  `v0.15.0` and added the endpoint checks (preset + key save, a direct
  analysis day, the host fallback after clearing) — **landed in the `v0.15.0`
  release round**, so the manual now names the tagged tree.
- **The `dsh dayflow import` CLI is queued after 1.0.0**, not on the cutover
  line: migration already works through the `journal_import` tool plus an
  explicit `source: owned`/`dayflow: false`, the real week on the tagged
  `v0.15.0` tree exercises that path and
  records it, and the CLI (5 → 6 commands) is convenience whose acceptance
  belongs with the post-release migration story — [`PATCH_PLAN_1.0.md`](PATCH_PLAN_1.0.md)
  §4.Q5.

The 0.9.2 compatibility patch was the paused round's other decision-free work:
maintenance rather than 1.0.0 prep, it changed no default or decision and is
recorded above rather than here. None of the prep items is a 1.0.0 and none is a
release by itself; the cutover line's plan owns what each of them becomes.

## What this deliberately does not do

- **No screen recording by default.** The owner-selected native port is the one
  deliberate exception (see Native port above): its Phase 1 capture engine is
  merged but inert unless the profile sets `capture.enabled: true`, and cloud
  analysis needs its own consent. Nothing records the screen on a default
  profile, which is also why privacy has to work at the summarization boundary
  (3.6) rather than only at the capture boundary the way Dayflow does it.
- **No reimplementation of Dayflow's AI pipeline outside the native port.** The
  plugin does not need to turn screenshots into cards if the cards arrive by
  import or by the agent writing what it did. The native port's analysis phase
  (0.7.1–0.8.0, text-only through the line so far) is the deliberate exception:
  one strict JSON contract over the host's `ctx.llm.stream()` **or, per the
  `0.15.x` endpoint line (cut as `v0.15.0`), over the owner's own
  OpenAI-compatible endpoint behind the same analyser seam** — a second transport, not a rebuilt
  provider zoo, with the key in the host credential seam (§0.15.x).
  `v0.11.0` carries the **cloud analysis** the folded
  0.10.0 scope built, behind the explicit
  consent the owner authorised, and adds a named model list, but the contract
  stays **text-only**; pixels would arrive only after **D11** (the deferred 0.8.2
  scope, owner-gated and not on this line), so no attachment peer exists. The
  `0.13.x` quick look does not reopen that: it shows media already on this Mac
  to the local user (the app's recordings and the plugin's own frames) and
  sends no pixel to a model, so it adds no attachment peer and no
  `includeImages` key.
- **No card-stack review as the centre.** It stays available and defaults to off
  (3.5). The review that matters is the distillation, loop, and improvement
  queue.
- **No Swift in the plugin's logic.** Everything written by hand stays Node +
  TypeScript. The single exception, agreed with the native port, is the embedded
  helper source in `src/capture/provider.ts`, compiled locally only when the
  capture engine needs frontmost-app, idle, and screen-lock metadata; Dayflow's
  Swift is still read for semantics, never copied.
- **No silent coupling to Dayflow's schema.** After phase 2 the only place that
  knows Dayflow's column names is the import adapter.

## Risks, ranked

1. **Memory that is wrong is worse than no memory.** An agent that confidently
   cites a stale or misread pattern is actively harmful. Mitigation: every
   injected fact carries its date and source; reflections are editable and
   deletable; a `memory_forget` operation exists from phase 4 day one.
2. **Memory written as "the present" is stale the moment it is stored.** This is
   the specific mechanism by which risk 1 happens, and the reason 4(d) exists: a
   claim that says "the script does not gate on the tag" becomes a lie the first
   time the tag gate is fixed, and nothing in the data can tell the agent that.
   Mitigation: dated claims, append-and-supersede instead of rewrite, retrieval
   that shows the date, and a lint pass that ages claims out.
3. **False privacy confidence.** 3.6 hides a *window*, not the content inside a
   browser tab or a document. A user who believes otherwise is worse off than
   one with no setting at all. Mitigation: the limitation is part of the
   settings copy in both languages, not a footnote, and the reviewer of any
   privacy change checks that sentence survived.
4. **Automatic task attribution that is wrong.** Filing work under the wrong
   long task silently corrupts every downstream suggestion. Mitigation: the
   matcher is inspectable and low-confidence matches are dropped rather than
   guessed; every session shows why it was attached; the user can detach one.
5. **Prompt budget creep.** Per-turn injection and the long-task section are paid
   on every step. Mitigation: a hard byte cap per contribution, a test that
   asserts it, and a default that injects nothing until there is something worth
   injecting.
6. **Migration is one-way.** Import must be additive and re-runnable; never
   modify the Dayflow file. Mitigation: open it read-only, exactly as now.
7. **The review queue becomes a chore, and then the user stops reading it.** If
   every day proposes five distillations, two loops, and four improvements, the
   panel becomes noise and the good items are lost with the bad. Mitigation: a
   confidence floor, a per-day cap on proposals, a "nothing worth keeping today"
   outcome that counts as success, a soft/hard suppression so the user's "no" is
   remembered, and push-right (3.5) so that reading an item never means reading
   the raw activity behind it.

## Suggested first cut

*Historical: this was the advice before any of it shipped. Phases 1+2 landed in
0.6.0 and 3.5 in 0.7.0, the 0.8 line closed at 0.8.4, and the 0.9 line closed at
`v0.9.1` for function (0.9.0's month/week goal and rating surfaces and 0.9.1's
close-history surface, plus the post-close 0.9.2 compatibility maintenance
patch), so the current order of work is the 1.0.x cutover
line the owner's replacement goal opened — `v0.11.0` (23rd), the
install-ready `v0.11.1` (24th), and the install-ready follow-up `v0.11.2` (25th)
cut in the 2026-11-30 release round (the folded 0.10.0 scope, the two first-run
fixes and the migration onboarding, then the permission-aware card, its deep
link, and the migration tooling), then the
`0.12.x` panel-entry line (§0.12.x: goal setting, the Settings view, card
review/edit, and storage all shipped in the single `v0.12.0` release — the 26th
tag, cut 2026-11-30), the `0.13.x` read-only quick look (§0.13.x:
the day card's media look-back, cut as `v0.13.0`, the 27th, on 2026-12-01),
the `0.14.x` native-video line (§0.14.x: the plugin's own
recording, frames from the same stream, video storage, and a video-first quick
look, cut as `v0.14.0`, the 28th and Latest on 2026-12-01),
the `0.15.x` direct-analysis-endpoint line (§0.15.x: presets, the key in the
host credential seam, test-before-save, the host fallback, **cut as `v0.15.0`,
the 29th and Latest on 2026-12-03**),
the owner's real week on the tagged `v0.15.0` tree,
and 1.0.0 as the 30th tag
(§1.0.x; 31st with a blocking `v0.15.1`, the 30th) — with D11 and D2's B form as post-1.0 topics rather
than gates for the text-only replacement — not this list; it stays because the
reasoning still explains why the early work was sequenced that way.*

If only one thing is built next, build **phase 1 + phase 2**: the owned schema
and the importer. They are unglamorous, they do not change a single user-visible
behaviour, and they are the thing that makes every later phase safe. Everything
else is additive on top; this cannot be added later without a rewrite.

The first *visible* increment should be **3.5** (review queue, card stack off by
default). It is small, it changes the product's centre of gravity, and it gives
the later phases a place to send their proposals — which means 4 and 5 do not
each have to invent one.

## Decisions taken

Settled with the owner on 2026-10-29. They are requirements, not options.

1. **Private apps are redacted for cloud models only.** No redaction for a model
   running locally: the user's own machine reading the user's own window is the
   whole point of running it locally. A provider that might proxy out counts as
   cloud. (See 3.6.)
2. **The agent may propose long tasks.** It notices work forming a goal and
   proposes it into the review queue; it never creates a task silently. Accepting
   is the user's act. (See 3.7.)
3. **"Don't suggest this again" is an available choice, not the default.** A
   plain discard is soft — the idea may return with materially new evidence — and
   a separate, deliberate action hard-suppresses it by fingerprint, clearable in
   settings. (See 3.5.)

## Open questions for the owner

1. Is the owned store the single source of truth once imported, or should it
   keep mirroring Dayflow while Dayflow is installed? (Mirroring is more
   convenient, owning is what removes the dependency.)
2. Should the agent be able to see Codex/Claude Code session logs the way
   Dayflow's `AgentAccess` does, or is the work journal enough?
3. For memory: is "what I usually do" useful enough to pay for on every turn, or
   should injection be opt-in per project?
4. For agent-proposed tasks: how many proposals per week before it becomes
   nagging? A hard cap is easy to add now and hard to add after users are
   annoyed.

Question 3 now has a shipped default (the context is on, capped at 1000 bytes,
and `memoryContext: false` switches it off), so what remains open is whether
that default should stay on; question 4 is made concrete by 0.7.4's automation
cap (at most three proposals a day at confidence ≥ 0.6, inside the store's own
five-a-day cap) and the decisions listed in [PATCH_PLAN.md](PATCH_PLAN.md) §6
and [`PATCH_PLAN_0.8.md`](PATCH_PLAN_0.8.md) §6. D10 and D11 were the two new
owner decisions the 0.8 line needed; **D10 is now answered** — the owner's
2026-11-30 goal "装上即取代 Dayflow app" is the cutover authorisation — while
**D11 is still open but does not block the text-only 1.0.0** (image admission is
a later theme). **D1
is answered `cloud`**, **D7 is answered `yes`** (publication authorised, not
executed), and **D2 is partially answered** (multi-model direction; the A/B form is
open, with option A implemented and sufficient for the validation week and C
shipped in `v0.15.0`). Those
answers opened the 0.10.x line — closed by the fold into `v0.11.0` — and, with
D10, the 1.0.x cutover line above (`v0.11.0` 23rd, the install-ready `v0.11.1`
24th, and the install-ready follow-up `v0.11.2` 25th cut in the 2026-11-30 release round;
the `0.12.x` panel-entry line next (§0.12.x: goal setting, the Settings view,
card review/edit, and storage all shipped in the single `v0.12.0` release, the
26th tag), then the `0.13.x` read-only quick look (§0.13.x: the
card media look-back, cut as `v0.13.0`, the 27th, on 2026-12-01),
then the `0.14.x` native-video line (§0.14.x: the plugin's own recording, frames
from the same stream, video storage, and a video-first quick look, cut as
`v0.14.0`, the 28th and Latest on 2026-12-01),
then the `0.15.x` direct-analysis-endpoint line (§0.15.x: supplier/reseller
presets, the API key in the host credential seam, test-before-save, the host
fallback, **cut as `v0.15.0`, the 29th and Latest on 2026-12-03**),
the real week
on the tagged `v0.15.0` tree, then `1.0.0` as the 30th tag (31st with a
blocking `v0.15.1`, the 30th)); D11 is the only
decision still gating a product surface, and it
gates the image line, not the replacement. The
five release-gating decisions are consolidated, with options, safe defaults, and
what each unlocks, in
[`OWNER_DECISIONS.md`](OWNER_DECISIONS.md); the questions above are product-shape
questions that no tag waits on.

## References and credits

Ideas in this document were borrowed from work published under the MIT licence.
Crediting them is not just courtesy: it lets a reader check the original
reasoning instead of trusting a summary, and it makes it obvious which parts of
this design are ours and which are inherited.

| Source | What we took |
| --- | --- |
| [JerryZLiu/Dayflow](https://github.com/JerryZLiu/Dayflow) (MIT) | The data model, the 4 AM day boundary, the review-rating tiling semantics (3.5), and the privacy-placeholder mechanism (3.6). Read for semantics; no Swift is copied. |
| [mattpocock/skills](https://github.com/mattpocock/skills) (MIT), `loop-me` | The **loop** concept and the vocabulary *Trigger / Checkpoint / Push right / Brief* (3.5). The "mandate nothing structural" rule shapes phase 4's defaults. |
| [mattpocock/skills](https://github.com/mattpocock/skills) (MIT), `chief-of-staff` | **Write history, not the present**: dated claims, append-and-supersede instead of rewrite, and the *Ingest / Query / Lint* maintenance loop (4d). |
| [mattpocock/skills](https://github.com/mattpocock/skills) (MIT), `retro` | The framing that a review should improve the *environment* the agent works in, which is what the improvement queue is for (3.5). |

What is ours: the owned schema and migration story (phases 1–2), the review
queue as the product's centre with distillation/loop/improvement/task_proposal
kinds, the cloud-only privacy boundary, long-horizon task tracking inside the
summarization prompt, and the memory-layer design in phase 4.
