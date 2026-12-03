# Owner decisions: what the next line waits on — and what is now answered

> Status: **`v0.15.0` is cut in the 2026-12-03 release round (the 29th tag and
> GitHub Release), and it is Latest from the cut.** It is the
> **direct-analysis-endpoint release**: on top of the previous tags' scope (the
> folded 0.10.0 cloud analysis + multi-model selection (option A) + provider
> setup, the 0.11.0 cutover mechanics, the two post-tag first-run fixes, the
> existing-Dayflow migration onboarding, the permission-aware first-run card
> (fix 4), its Open System Settings deep link (fix 4a), the migration smoke
> tooling, all four 0.12.x panel entries, the read-only card Quick look, and the
> native-video recording) **analysis can call an OpenAI-compatible endpoint the
> owner chooses** — supplier/reseller presets (DeepSeek, 智谱 GLM, Kimi,
> OpenRouter, and a custom endpoint), an optional `analysis.endpoint` block
> (`baseUrl`/`model`/`label`, three keys), and the API key stored **only** in
> the host credential seam under `DAYFLOW_ANALYSIS_API_KEY` — instead of
> requiring a matching DSH provider route in the profile, with test-before-save,
> a masked echo, and an explicit host-pair fallback when the endpoint is
> cleared. It is the **install-and-replace installable version** the owner's
> real week validates. **Analysis stays text-only: the endpoint and its key are
> a destination and a credential, not pixels, so D11 stays open and
> undisturbed.** The tag order is `v0.11.0` (23rd), `v0.11.1` (24th), `v0.11.2`
> (25th), `v0.12.0` (26th), `v0.13.0` (27th), `v0.14.0` (28th), `v0.15.0`
> (29th), `v1.0.0` (30th; 31st if a blocking finding forces `v0.15.1` = 30th);
> there is no `v0.10.0`. **The `v0.15.0` cut is this round's release:** package
> version **0.15.0**, release commit **`524de10`** (`chore(release): 0.15.0`),
> annotated tag **`v0.15.0`** (tag object
> `d81cb6259c9612268808adb03fdc8ed5c34a0af4` → `524de10`), GitHub Release
> **Latest**, cut 2026-12-03; the implementation commit is **`dad6810`**
> (`feat(analysis): call a chosen OpenAI-compatible endpoint with a stored API
> key`); the trail is **29 tags / 29 GitHub Releases**. **The `v0.14.0` cut** is
> the previous tag: package version **0.14.0**, release commit **`73822cc`**
> (`chore(release): 0.14.0`), annotated tag **`v0.14.0`** (tag object
> `e27694e8a92a5d9ed893943b80039785cdc388ba`), GitHub Release **Latest until the
> `v0.15.0` cut**, cut 2026-12-01. **The `v0.13.0` cut** is the tag before it:
> package version **0.13.0**,
> release commit **`994b548`** (`chore(release): 0.13.0`), annotated tag
> **`v0.13.0`** (tag object `8ea6c4f3ff21b65698a52757d69d1734ea925290`), GitHub
> Release **Latest until the `v0.14.0` cut**, cut 2026-12-01. **The `v0.12.0`
> cut** is the tag before it: package version **0.12.0**, release commit
> **`446fcf5`** (`chore(release): 0.12.0`), annotated tag **`v0.12.0`** (tag
> object `e0f09fc`), GitHub Release **Latest until the `v0.13.0` cut**, cut
> 2026-11-30. **The `v0.11.2` cut** is the tag before that: package version
> **0.11.2**, release commit **`7417844`** (`chore(release): 0.11.2`),
> annotated tag **`v0.11.2`** (tag object `1ed7051`), GitHub Release **Latest
> until the `v0.12.0` cut**. **The `v0.11.1` cut** is the tag before that:
> release commit **`535de57`**, annotated tag **`v0.11.1`** (tag object
> `0b2d380`, package version **0.11.1**); **the `v0.11.0` cut before it** is
> release commit **`8a45ffa`**, annotated tag **`v0.11.0`** (tag object
> `a0b44fb`, package version **0.11.0**), cut 2026-11-30 from `main`
> `5e302b3`.
>
> **The owner's answers stand:** on 2026-11-27 **D1 = `cloud`** and
> **D7 = `yes`**, and **D2 partially** (several custom models, DeepSeek first;
> the B form is still open, and **0.15.0 now delivers the C form as the
> owner-required plugin endpoint surface** with the key in the host seam — see
> D2's amendment note). On 2026-11-30 the replacement goal **"装上即取代
> Dayflow app"** — *installed, it replaces the Dayflow app* — **answered D10**.
> **D11 is still open**, but deliberately off the cutover line: the replacement
> is the journal, not pixels, so it ships text-only. **No privacy default moved:**
> a default profile is still inert (`capture.enabled: false`,
> `analysis.consent: 'none'`, empty pair), so "installed" does not mean
> "recording"; 0.14.0's one visible default change is that **video follows
> capture** — a capture-enabled profile records video after upgrading unless it
> sets `capture.videoEnabled: false`, announced in the release note and the
> Settings form — and the recording is local-only and never analysed. **0.15.0
> adds no privacy default and no capture change:** its endpoint card is opt-in
> (the optional `analysis.endpoint` block plus a key in the host credential
> store), and its direct analysis request carries the same text-only prompt, so
> it does not reopen D11.
>
> **Measured on the tagged `v0.15.0` tree (2026-12-03):** **938/938** tests
> green (853 at `v0.14.0` plus the line's 85: the direct-adapter suite, the
> endpoint config/credential/probe suites, the consent/status/panel/plugin
> extensions, and the client preset/form cases), schema **v10**, **29** unique
> panel paths / **31** method entries (**14** `GET` + **17** `POST`), **5**
> slash commands, **23** tools, **8** skills, DSH `0.2.2-rc.5` declared and
> pinned, one panel entry with **four** views, and typecheck/build/
> `check:package` green (`check-package: ok · 180 files · 3.00 MB packed`);
> CI is green on `main` and on the tag, the tree is clean, and npm still answers
> **404** (**P1**/**P2** missing; the publish is still not executed). **Across
> the repository the trail is 29 tags / 29 GitHub Releases after the `v0.15.0`
> cut**, with **`v0.15.0` Latest** and `v0.14.0` the previous tag
> (`v0.13.0` before it, then `v0.12.0`, `v0.11.2`, `v0.11.1`, `v0.11.0`, and
> `v0.9.2` before the round). **The `v0.14.0` cut measured 853/853** tests and
> **28 / 29** routes; the earlier cuts' measured counts are recorded in the
> paragraph below.
>
> **Measured on the tagged `v0.14.0` tree (2026-12-01):** **853/853** tests
> green (the tagged 799 plus the line's 54: the recorder suite, the video
> retention sweep, the storage/prune target, the native-first card media, the
> settings round-trip, and the panel's additive fields), schema **v10**, **28**
> unique panel paths / **29** method entries (**13** `GET` + **16** `POST`),
> **5** slash commands, **23** tools, **8** skills, DSH `0.2.2-rc.5` declared
> and pinned, one panel entry with **four** views, and typecheck/build/
> `check:package` green (`ok · 175 files · 2.91 MB packed`); CI is green on
> `main` and on the tag. **The `v0.13.0` cut measured 799/799** tests and
> **28 / 29** routes (the tagged 757 plus the quick look's 42); **the `v0.12.0`
> cut measured 757/757** tests and **26** unique paths / **27** method entries
> (**11** `GET` + **16** `POST`), with typecheck/build/`check:package` green
> and CI green on `main` and on its tag (`v0.11.2`
> measured 635/635 and 21 routes; `v0.11.1` measured 631/631 and 21 routes;
> `v0.11.0` measured 610/610 and 20 routes). **The real-cloud smoke PASS is
> recorded** (provider-level; record
> `/tmp/dayflow-cloud-smoke-2026-11-30.json`, external and not committed, no
> key: provider `deepseek`, endpoint `api.deepseek.com`, model `deepseek-chat`,
> 1095 ms, 1 attempt, 720 input / 94 output tokens, valid). **After the
> `v0.14.0` cut the trail was 28 tags / 28 GitHub Releases** with `v0.14.0`
> Latest until the `v0.15.0` cut (`v0.13.0` was the previous tag; `v0.12.0`,
> `v0.11.2`, `v0.11.1`, and `v0.11.0` before it; `v0.9.2` before the round),
> and **npm still answers 404** — never published, and this
> machine is not logged in. The 0.9.x line's record is unchanged: functional
> scope closed at `v0.9.1`, plus the 0.9.2 maintenance tag.
>
> **Both lines this page opened converge on this release round:** the **0.10.x
> line** (D1 + D2's direction) is **closed by the fold** — its 0.10.0 scope ships
> in `v0.11.0`, and its implementation record stays in
> [`PATCH_PLAN_0.10.md`](PATCH_PLAN_0.10.md); the **1.0.x cutover line** (D10) is
> **open with `v0.11.0` (23rd), the install-ready `v0.11.1` (24th), the
> install-ready follow-up `v0.11.2` (25th), the panel-entry completion `v0.12.0`
> (26th), the quick-look `v0.13.0` (27th), the native-video `v0.14.0` (28th), and
> this round's direct-analysis-endpoint `v0.15.0` (29th) cut**, and the owner's
> **real week on `v0.15.0`** then **1.0.0 (the replacement release, the 30th
> tag)** are next — written in
> [`PATCH_PLAN_1.0.md`](PATCH_PLAN_1.0.md) and
> [`ROADMAP.md`](ROADMAP.md) §1.0.x. **Nothing on 1.0.0 is tagged or landed, and
> the real week has not run yet.** The answered cloud direction does **not**
> admit pixels: while
> **D11** is open every analysis call stays **text-only** — 0.14.0's video is
> local-only, never sent to a model, and 0.15.0's endpoint and key are a
> destination and a credential, not a payload, so neither reopens D11. A
> question left open keeps its safe default — unanswered is still not the same
> as "not now".
>
> **No credential appears on this page.** The owner pasted a key in chat while
> answering; no real key is recorded here or anywhere in this repository.
> Provider credentials live in the **host profile**, referenced through
> `apiKeyEnv` (a credential reference the host resolves — against its credential
> store, launch environment, or `.env`) or through the host's credentials
> record; the plugin itself never stores, reads, or echoes a key. A key shared in
> a chat is a disclosure even when nothing is committed: **rotate it**, and use
> only the rotated credential for the cloud verification run. See *Key safety*
> below.

## The one-page list

**D1** and **D7** are answered; **D2** is partially answered; **D10** is
**answered (2026-11-30)** by the owner's replacement goal; **D11** is open and
deliberately off the cutover line. Answer each remaining question in one line:
every decision has a default that keeps the current behaviour if it is skipped,
so a partial answer is safe; an **unanswered** question is not the same as a
**"not now"** answer for the `1.0.0` checklist, which asks each decision the
release actually depends on to be *decided*.

### D1 — analysis destination

- **Question:** may screen metadata (and, only if D11 says yes, pixels) leave
  the Mac for analysis, and whose model reads it?
- **Options:** `none` (nothing leaves the machine), `local` (a model running on
  this Mac), `cloud` (a provider that may proxy out).
- **Answered: `cloud` (2026-11-27).** Screen metadata may be analysed by a cloud
  provider — but only after an explicit `analysis.consent: cloud` in the profile.
  The safe default is unchanged: a default profile is `consent: none`, sends
  nothing, and records no analysed week. `local` remains a valid choice; the
  answer permits cloud, it does not force it. Because the cloud provider can see
  the text, the 3.6 limitation copy is part of the accepted setting and must stay
  visible: the analysis call sends the frontmost app, the window title, and the
  frame hash — **no pixels while D11 is open** — and a window-level rule cannot
  tell what is inside a browser tab or a document. The two locale keys that state
  the text-only fact and the cloud egress have shipped since 0.7.2; 0.10.0 keeps
  them and repeats them in the provider-setup page.
- **Unlocks:** a real analysed day and the analysed week the cutover line wants;
  the folded 0.10.0 cloud analysis scope (shipped in `v0.11.0`). It does **not**
  unlock image analysis: D11 is a separate decision and remains open, so the
  analysis contract stays text-only.
- **Still needed on top of it:** D2 (which provider/model, or which named model
  list) and, only for pixels, D11.

### D2 — provider and model

- **Question:** which provider/model pair should analysis use — and, if D11 is
  ever yes, which **vision-capable** pair reads frames?
- **Options:** an explicit `analysis.provider` + `analysis.model` pair; a named
  list of several custom models with one active entry; for the image path a pair
  that can see images.
- **Partially answered (2026-11-27):** the owner wants **several custom models**
  and wants to **start with DeepSeek**. That is enough direction for the baseline
  shape; the exact **A/B/C form is still the owner's choice**:
  - **A — named model list only.** `analysis.models` holds `{id, provider,
    model, label?}` entries; the first entry is the default and `analysis.model`
    selects an entry id; the legacy single pair still works untouched when the
    list is empty. **This is what the folded 0.10.0 scope ships (inside
    `v0.11.0`), and it is the only form that line committed.**
  - **A+B — list plus fallback.** The next entry is used when a call fails. This
    changes cost and retry semantics, so it waits for the owner.
  - **A+B+C — plus a custom `baseURL` per entry.** This waits too, and even if
    chosen the endpoint and its key must stay a **host-profile provider** with
    `apiKeyEnv`; the plugin must never become a credential store.
- **Safe default today:** no implicit host default. A pair must be set
  explicitly; empty means "not configured" and jobs are `skipped` (the rule is
  settled and shipped since 0.7.1). The plugin never chooses a vendor for the
  owner. With `analysis.models` absent/empty, the old pair is used exactly as
  before.
- **Unlocks:** a working configured entry is what turns the analysis code into a
  real analysed week for 1.0.0. The owner's DeepSeek preference names the first
  entry; the provider and model ids remain **host-owned** (the host profile
  exposes them), so the value written in the plugin is a host provider/model id,
  not a new vendor integration.
- **What still needs the owner:** pick **A**, **A+B**, or **A+B+C** (or explicitly
  accept A), and confirm the entry set and the DeepSeek provider/model ids the
  host profile will expose. Until then, 1.0.0's "D2 decided" box stays open even
  though the baseline is buildable.
- **Amended 2026-12-03 by the `v0.15.0` cut (the C form, now a plugin
  surface).** The owner required the endpoint/credential surface the earlier
  recommendation had declined, so **C ships as the optional
  `analysis.endpoint` block** (base URL/model/label, three keys) with the API key
  in the **host credential seam** (`DAYFLOW_ANALYSIS_API_KEY`) — presets, a
  masked echo, test-before-save, and an explicit host-pair fallback in the
  Settings card. This **supersedes any reading of the option-C bullet above as
  "the endpoint must stay a host-profile provider"** while **preserving the
  key-safety rule in substance**: the plugin's profile, journal, logs, and bundle
  still hold no key; the host credential provider owns the value, masking,
  rotation, and writability. The host-profile provider route with `apiKeyEnv`
  remains the documented alternative and the shipped fallback when no endpoint is
  configured. A profile that never declares the block behaves exactly as
  `v0.14.0`, and **C's arrival does not reopen D11** (text-only is unchanged).

### D7 — npm publication

- **Question:** should `dsh-plugin-dayflow` be published to the npm registry, and
  if so when?
- **Options:** `no` (keep "tagged here, not on the registry"), `yes` now (a
  separate reviewed step: tarball, token, 2FA), `yes at 1.0.0` (the natural first
  publish).
- **Answered: `yes` (2026-11-27).** Publication is authorised — but **nothing has
  been published**, and this answer does not mean "published". The registry still
  answers **404**, `npm whoami` on this machine answers `ENEEDAUTH`, and the
  release script does not publish: it bumps, tests, commits, tags, pushes, and
  creates the GitHub Release only. The publish is a **separate reviewed step**
  after whichever release is current, and it needs:
  - the **owner's explicit confirmation of the exact version** (a one-line
    "publish 0.14.0" is enough; D7's yes is authorisation, not a per-release
    confirmation),
  - an npm login or granular token with publish permission, plus 2FA, supplied
    outside this repository (environment/`.npmrc` outside the tree; never
    committed, never pasted into docs or chat),
  - the package name still unclaimed (`npm view dsh-plugin-dayflow version` →
    404 today), a green gated tree, and a reviewed tarball
    (`npm run check:package`, `npm pack --dry-run`; 146 files at 0.9.2).
- **Recommended order (after this round's cut):** publish the **current
  direct-analysis-endpoint tag — `0.15.0` — first** as the package's first npm
  version: it is the latest tagged tree and the one the owner's real week
  validates, carrying the folded cloud/multi-model surface, the first-run fixes,
  the migration onboarding, the permission-aware card with its deep link, the
  migration tooling, all four panel entries (goal setting, the Settings
  view, card review/edit, and storage management), the read-only card
  quick look, the plugin's own local-only screen recording, **and the direct
  analysis endpoint (supplier/reseller presets, the three-key
  `analysis.endpoint` block, the key in the host credential store,
  test-before-save, the host fallback)**, and one
  reviewed publish is
  better than a maintenance dry run followed by the real one. (The earlier
  `0.11.0`/`0.11.1`/`0.11.2`/`0.12.0`/`0.13.0`/`0.14.0`-first recommendations
  predate this cut;
  publishing `0.9.2` first only if the owner wants the name claimed sooner.) The
  reasoning and the exact preconditions are
  in [`PATCH_PLAN_0.10.md`](PATCH_PLAN_0.10.md) §4. **Status unchanged: D7 is
  answered `yes`, and nothing has been published.**
- **Unlocks:** distribution only. It is not a feature: it changes no tag, no
  line, and no code, and publication stays a separately reviewed step after
  whichever release is current. A published version is repaired by
  `npm deprecate` plus a forward patch, never by republishing.
- **If it stalls:** the version stays unpublished (safe), and **no release waits
  on it** — 1.0.0 can ship as a GitHub Release only. The "D7 decided" box is
  closed by this answer; execution is tracked, not decided.

### D10 — Phase 4 cutover (`source: owned` default)

- **Question:** after the real captured week, may `source: owned` become the
  default for a fresh capture-enabled profile?
- **Options:** `yes` (flip the default, with the first-run walkthrough and
  rollback by `source: dayflow` alone) or `no` (keep `source: dayflow` as the
  default, mirroring Dayflow while it is installed).
- **Answered: `yes` (2026-11-30).** The answer came as the owner's goal
  **"装上即取代 Dayflow app"** — *installed, it replaces the Dayflow app*. That
  is the explicit authorisation the question asked for: a fresh install is meant
  to fill and read the plugin's own journal, with the Dayflow app reduced to an
  optional import source. The flip is implemented as **0.11.0's cutover
  mechanics** (`source: owned` auto-selected when capture is enabled and no
  Dayflow database exists; an explicit selector still wins; a present database
  keeps `dayflow`) and **landed in `v0.11.0` (23rd), cut in the 2026-11-30
  release round** with the folded 0.10.0 scope; **the install-ready `v0.11.1`
  (24th) and the install-ready follow-up `v0.11.2` (25th) were cut in the same
  round** (the two post-tag first-run fixes and the migration onboarding, then
  fix 4, fix 4a, and the migration smoke tooling), **the
  panel-entry completion `v0.12.0` (26th) was cut in that round too** (goal
  setting, the Settings view, card review/edit, and storage management, in one
  release), **the quick-look `v0.13.0` (27th) is cut** (the read-only card media
  look-back), **the native-video `v0.14.0` (28th) was cut in the 2026-12-01
  round** (the plugin's own screen recording), and **the direct-analysis-
  endpoint `v0.15.0` (29th) is cut in this round** (supplier/reseller presets,
  the key in the host credential seam, test-before-save, the host fallback);
  **the owner's real captured week on `v0.15.0`** validates it; **1.0.0**
  is the replacement release after that week's PASS —
  [`PATCH_PLAN_1.0.md`](PATCH_PLAN_1.0.md).
- **What the answer does *not* mean.** It does not turn capture on
  (`capture.enabled` stays `false` by default — screen recording is an explicit
  act), does not admit pixels (**D11** is separate and still open), does not
  convert an existing Dayflow profile silently (a present database keeps
  `dayflow`; migration is `journal_import` + `source: owned`, or the panel's
  explicit migration card), and does not waive
  the real week — the week is the validation gate before 1.0.0, not a decision.
- **What changed at the `v0.11.0` cut:** the flip ships in the tagged tree for
  the first time — a capture-enabled profile with no Dayflow database now
  resolves `source: owned` unless an explicit selector says otherwise; every
  other profile still resolves `dayflow` (unset selector, capture off, or a
  present database).
- **What changed at the `v0.11.1` cut (earlier in the 2026-11-30 round):** the installable
  tree carried the two first-run fixes (the setup card stays reachable after its
  own capture action, and the panel opens on the card's view) and the
  **existing-Dayflow migration onboarding** — the **Replace the Dayflow app**
  card that imports the app's database read-only and explicitly writes
  `source: owned` + `capture.enabled: true` in one click — so the user with
  history to move meets the replacement inside the panel.
- **What changed at the `v0.11.2` cut:** the installable tree now
  also carries the **permission-aware first-run card** (fix 4: a `denied` Screen
  Recording permission turns the card amber, names the macOS setting, and
  disables **Start native capture** while the migration import stays usable),
  its **Open System Settings** deep link (fix 4a: one click to the Screen
  Recording pane), and the **migration smoke tooling**
  ([`scripts/migration-smoke.mjs`](../scripts/migration-smoke.mjs) +
  [`docs/MIGRATION.md`](MIGRATION.md)) that checks the one-click import
  read-only before it is trusted. **No privacy default moves**
  (`capture.enabled: false`, `analysis.consent: 'none'`), the blocked-permission
  state is derived and never persisted, and no Dayflow profile is converted
  without the click.
- **What changed at the `v0.12.0` cut (the previous cut):** the installable
  tree also carried the **four panel entries** — day-goal editing on the owned
  journal, the **Settings** view (the panel's fourth view; a whitelisted partial
  profile write through `configEditor`), card review/edit with import-protection
  markers, and frame-storage read/prune — so the installed replacement performs
  the app's daily acts and edits its own settings with no Dayflow app. **No
  privacy default moves** (capture opt-in, consent `none`), schema stays
  **v10**, and the tools/commands/skills stay **23/5/8**.
- **What changed at the `v0.13.0` cut (the previous cut):** the installable tree now
  also carries the **read-only card Quick look** — every day card's play entry
  opens the card's imported Dayflow recording clips or its own captured frames
  from two read-only `GET` routes — so the installed replacement performs the
  app's review look-back to the local user with no Dayflow app. It is **not
  image admission**: nothing is sent to a model, analysis stays text-only, and
  **no capture, consent, or privacy default moves**; schema stays **v10**, the
  tools/commands/skills stay **23/5/8**, and the panel keeps one entry with four
  views (the look-back is an overlay, not a view).
- **What changed at the `v0.14.0` cut (the previous cut):** the installable tree
  also carried the plugin's **own continuous screen recording** — one
  ScreenCaptureKit stream → `AVAssetWriter` H.264 mp4 segments, the analysis
  JPEGs drawn from the same stream, a Swift-side privacy gate for
  pause/idle/lock/sleep/paused apps, video storage retention
  (`capture.videoKeepDays`, default 7, 0 disables), a `videos` storage read and
  a confirmed `target: frames | videos | all` cleanup, and a native-first card
  quick look — so the installed replacement records the video the app it
  replaces records. The recording is **local-only and never analysed**: no
  frame, clip, or byte enters an analysis request, and image admission (**D11**)
  is not reopened. **No privacy default moves** (capture opt-in, consent
  `none`); the one visible change is that a capture-enabled profile records
  video after upgrading unless it sets `capture.videoEnabled: false` (the
  one-key rollback). Schema stays **v10**, the tools/commands/skills stay
  **23/5/8**, and the panel keeps one entry with four views.
- **What changed at the `v0.15.0` cut (this round):** the installable tree now
  also carries the **direct analysis endpoint** — supplier/reseller presets, the
  optional `analysis.endpoint` block (base URL/model/label), the API key in the
  host credential seam under `DAYFLOW_ANALYSIS_API_KEY`, test-before-save, and
  the explicit host-pair fallback — so the installed replacement analyses
  through the owner's own OpenAI-compatible endpoint instead of needing a
  matching DSH provider route. The direct request carries the same **text-only**
  prompt; no frame, clip, or media byte is sent, so **D11 is not reopened**.
  **No privacy default moves** (capture opt-in, consent `none`); schema stays
  **v10**, the tools/commands/skills stay **23/5/8**, and the panel keeps one
  entry with four views; the route inventory grows to **29 / 31**
  (14 `GET` + 17 `POST`).
- **The real-capture validation has not run yet.** It runs on the tagged
  **`v0.15.0`** tree (not on untagged `main`), and now includes the endpoint
  checks (preset + key save, a day analysed through the direct endpoint, the
  host fallback after clearing) on top of the recording and panel checks; so the
  flip is shipped but unvalidated, and Phase 4's fixture rehearsal
  (`npm run rehearsal`, 20/20) is not the week.
- **Unlocks:** the 1.0.x cutover line (the former 0.8.3 scope) — `v0.11.0`,
  the install-ready `v0.11.1`, the install-ready follow-up `v0.11.2`, the
  panel-entry completion `v0.12.0`, the quick-look `v0.13.0`, the
  native-video `v0.14.0`, and the direct-analysis-endpoint `v0.15.0` are cut —
  and, with D1/D2's answers, the `1.0.0` replacement release after the real week
  on `v0.15.0` (the 30th tag; 31st if a blocking finding forces `v0.15.1`, the
  30th).
- **Residual owner acts (not decisions):** the first-run walkthrough on the
  owner's machine (permission grant, the explicit capture/consent switches) and
  the real week itself. D10 being answered does not make either optional; it
  makes them scheduled.

### D11 — image admission

- **Question:** may the plugin admit screen pixels at all, through the host
  attachment/vision contract?
- **Options:** `no` (text-only) or `yes` with size and retention caps and a
  `privacy_apps` redaction list (the deferred 0.8.2 scope).
- **Safe default today:** `no` — there is no `dsh-attachment` peer, no
  `includeImages` key, and no `privacy_apps` list; every shipped release is
  text-only, and the 0.10.x cloud line does not change that. **Still open**; the
  explanation has been given.
- **Off the cutover line (2026-11-30 re-scope).** The owner's replacement goal
  is about the journal, not pixels, so **D11 does not block 1.0.0**: the
  replacement ships text-only, and [`PATCH_PLAN_1.0.md`](PATCH_PLAN_1.0.md)
  keeps every image surface (attachment peer, `includeImages`, `privacy_apps`,
  the 3.6 redaction copy) out of the 0.11.x/1.0.0 line. This supersedes the
  earlier wording that listed D11 as a "decided" box on the 1.0.0 checklist;
  D11 now gates only the image line.
- **Native video does not reopen D11.** `v0.14.0` records and plays video, but
  it is **local-only**: played to the local user through the same-origin media
  route, with no frame, clip, or byte entering an analysis request (the model
  still receives only the frontmost app, window title, and frame hash). The
  text-only contract stands, and the image line keeps its own unopened slot.
- **The direct analysis endpoint does not reopen D11 either.** `v0.15.0`'s
  endpoint card chooses **where the text goes** and stores the key in the host
  credential seam; every direct request carries the same prompt text (frontmost
  app, window title, frame hash), with no image, frame path, clip, or
  attachment. An endpoint is a destination and a credential, **not a payload**,
  so the text-only contract stands and the image line keeps its own unopened
  slot.
- **Unlocks:** the image-admission patch (0.8.2's scope as its own theme) on a
  later line. It needs D1 (answered `cloud`), D2 entries that are
  vision-capable, and the D11 answer itself, and once a pixel is sent it cannot
  be recalled.
- **If unanswered:** nothing changes and releases stay text-only; 1.0.0 still
  ships text-only, so the open question costs the image feature, not the
  replacement. An explicit `no`/`not now` additionally lets the image decision
  be closed and drops the 0.8.2 scope from the backlog instead of leaving it
  parked.

## Key safety (applies to D1/D2/D7)

- **The plugin never holds a key.** Its configuration has no `apiKey`,
  `apiKeyEnv`, `token`, or `credentials` field, and 0.15.0's optional
  `analysis.endpoint` block carries a base URL, a model, and a label — never the
  key — so the profile, journal, logs, and panel bundle stay key-free. The API
  key for the direct endpoint lives in the **host credential seam** under
  `DAYFLOW_ANALYSIS_API_KEY` (the plugin resolves it per call and stores it only
  through `ctx.credentials.set`/`unset`); the host-provider path still calls
  through the host's model service. A secret-shaped field accidentally written
  under the plugin's profile row is not used by the plugin, but it must not be
  written there in the first place.
- **Credentials live in the host profile**, either through a provider entry that
  names an **`apiKeyEnv`** credential reference (the host resolves it against
  its credential store, launch environment, or `.env`), through the host's
  **credentials record** for sign-in flows, or — for 0.15.0's direct endpoint —
  through the host credential service under **`DAYFLOW_ANALYSIS_API_KEY`** (the
  panel's card writes and clears it through that service only; the host's
  `describe()` masked preview is the only display source). Rotate by replacing
  the stored reference value or the stored credential at the host; the plugin
  picks the host setup up on the next call and contains nothing to rotate.
- **No real key in this repository.** Documentation and plans use
  `apiKeyEnv`/credentials references and `<provider-id>`/`<model-id>`
  placeholders only. The only key-like string in the tree is the deliberately
  fake `FIXTURE_LLM_SECRET` in `tests/fixtures/database.ts`, which never leaves
  the fixture.
- **Rotate what was shared.** The owner pasted a key in chat; a chat paste is a
  disclosure even if nothing is committed. Rotate that key, and use only the
  rotated credential (supplied by the environment) for the cloud verification
  run. Never paste a real key into an issue, a commit, a test, or a log.
- **Cloud analysis sends text, not pixels.** While D11 is open, the request
  carries the frontmost app, window title, and frame hash (and activity text for
  the scheduled closes) — never an image. The daily call/token caps still apply,
  and `analysis.consent` remains the one switch that permits any egress.

## How to answer

One line (or a short list) is enough. D1, D7, and **D10** are already answered,
so the remaining list is:

```
D2: A — accept the named model list for now
D11: no, not now
```

or with notes:

```
D2: A+B — fall back to the second entry when a call fails
D2 note: entries are DeepSeek <model-id> first, then <model-id>
D11: no, not now
```

Each answer is independent; a partial list is fine. `no`/`not now` is an answer
that keeps the safe default and changes nothing structurally — it just closes the
corresponding box instead of leaving it open. D2's `A` is already buildable and
is sufficient for the 1.0.0 validation week; choosing it explicitly closes the
form box, **B** stays an optional later feature, and **C is no longer a pending
choice** — it shipped in `v0.15.0` as the optional direct endpoint (the key in
the host credential seam, not the profile). **D11 no longer gates
1.0.0** — the replacement ships text-only either way; an explicit `no` only
closes the image decision itself.

## What each answer unlocks

| Decision | Status | Answer | Unlocks | Line |
| --- | --- | --- | --- | --- |
| D1 | **answered (2026-11-27)** | `cloud` | a real analysed day/week through an explicit cloud consent (text-only while D11 is open); adds the 3.6 disclosure to the provider docs | folded 0.10.x scope → `v0.11.0` / 1.0.0 |
| D2 | **partially answered; the C form shipped in `v0.15.0`** | multiple custom models, DeepSeek first; the A+B form open, **C now owner-required and delivered as the optional direct endpoint** | a configurable named model entry (option A) and model calls; the direct endpoint (C) as the plugin surface with the key in the host credential seam; a vision pair would still be required for image admission; **B remains open** | folded 0.10.x scope → `v0.11.0` (A baseline); C → `v0.15.0`; B / later |
| D7 | **answered (2026-11-27)** | `yes` | npm publication as a separate reviewed step (owner-confirmed version, login/token, 2FA); it changes no tag | separate step, never a tag |
| D10 | **answered (2026-11-30)** | `yes` — the goal "装上即取代 Dayflow app" | the 1.0.x cutover line: 0.11.0 mechanics (`v0.11.0`), the install-ready `v0.11.1` (the two first-run fixes + migration onboarding), the install-ready follow-up `v0.11.2` (fix 4/4a + migration tooling), the panel-entry completion `v0.12.0` (goals, Settings view, card review/edit, storage), the read-only quick look `v0.13.0` (card media look-back, no write), the native-video `v0.14.0` (the plugin's own recording, local-only and never analysed), the direct-analysis-endpoint `v0.15.0` (presets, the key in the host credential seam, test-before-save, the host fallback; text-only, so D11 untouched), the owner's real week on `v0.15.0`, 1.0.0 replacement (the 30th tag; 31st with a blocking `v0.15.1`, the 30th); capture stays opt-in and Dayflow profiles are not auto-converted | cutover line / 1.0.0 |
| D11 | **open — off the cutover line** | — | the image-admission patch (attachment peer, `includeImages`, `privacy_apps`, 3.6 copy) only; it does **not** block the text-only 1.0.0 | its own theme, later line |

## How this maps to 1.0.0

- **D1 + D2** are what make 1.0.0's analysis real. D1 is answered (`cloud`) and
  option A makes a named pair configurable, so the analysed week is actionable;
  **D2 is only partially answered** — option A is sufficient for the validation
  week, the **C** form (custom `baseURL`) is now owner-required and shipped in
  `v0.15.0` as the optional direct endpoint (key in the host credential seam),
  and the "decided" box for the **B** (fallback) form stays open for that later
  form, not for 1.0.0.
- **D10 + a real captured week** is the 1.0.0 gate pair, and **D10 is now
  answered**: the owner's 2026-11-30 goal authorises the flip, which **landed in
  `v0.11.0`** and is installable — with the two first-run fixes and the
  migration onboarding in **`v0.11.1`**, the permission-aware card, its deep
  link, and the migration tooling in **`v0.11.2`**, the four panel entries in
  **`v0.12.0`**, the read-only quick look in **`v0.13.0`**, the plugin's own
  recording in **`v0.14.0`**, and the direct analysis endpoint in
  **`v0.15.0`** (all cut; the week moved to `v0.12.0` for the
  entries, to `v0.13.0` for the media look-back, to `v0.14.0` because the
  validated replacement must record video too, and now to `v0.15.0` because it
  must also analyse through the owner's own endpoint); **the owner's real
  week on `v0.15.0`** produces the real-week record in
  [`CUTOVER_REHEARSAL.md`](CUTOVER_REHEARSAL.md) — capture on, `source: owned`
  auto-selected, the Dayflow database absent for the validation profile, a
  preset + key saved through the Settings card, a day analysed through the direct
  endpoint, the host fallback after clearing, zero data loss across restarts.
  Engineering produces the week; the owner produces
  the walkthrough (permission grant, the capture/consent switches, the endpoint
  card save). What remains is the week, not the decision.
- **D7** is answered `yes`: the 1.0.0 "decided" box closes, but the publication
  itself is a separate reviewed step that needs npm credentials and the owner's
  version confirmation. 1.0.0 can ship as a tag and a GitHub Release even if the
  publish is still pending.
- **D11** unlocks image admission (the deferred 0.8.2 scope) and **is
  deliberately off the cutover line**: 1.0.0 ships text-only, and an explicit
  `no`/`not now` is no longer required to cut it (the earlier 1.0.0 checklist
  that asked for it "decided" is re-scoped by the replacement goal). An
  unanswered D11 costs the image feature, not the replacement.
- The remaining 1.0.0 work — the first-run/rollback runbook walkthrough and the
  real week — is engineering work the cutover line produces, not a decision on
  this page; the `dsh dayflow import` CLI is queued **after** 1.0.0
  ([`PATCH_PLAN_1.0.md`](PATCH_PLAN_1.0.md) §4.Q5). The operator runbook itself is
  written ([`RUNBOOK.md`](RUNBOOK.md)); the real week on `v0.15.0` owes the
  walkthrough against a
  real week, and the migration smoke check
  ([`scripts/migration-smoke.mjs`](../scripts/migration-smoke.mjs)) is the
  operator's own pre-check for it.

**Not on this list, because no answer gates them:** the `dsh dayflow import` CLI
is decision-free and queued after 1.0.0
([`PATCH_PLAN_0.9.md`](PATCH_PLAN_0.9.md) §3,
[`PATCH_PLAN_1.0.md`](PATCH_PLAN_1.0.md) §4.Q5); the owned-journal write path is
a new write surface the roadmap deliberately leaves with Dayflow for now; and the
older product-shape questions in [`ROADMAP.md`](ROADMAP.md) (mirroring, agent
session logs, injection default, proposal volume) are questions no tag waits on.
The 0.10.0 patch's own B/C and D10/D11 exclusions are recorded in
[`PATCH_PLAN_0.10.md`](PATCH_PLAN_0.10.md) §3.8 and §5.

## What happens now that some answers are in

**The 2026-11-30, 2026-12-01, and 2026-12-03 release rounds in one place.**

- **The 0.10.x line is closed by the fold.** D1 `cloud`, D7 `yes`, and D2's
  direction opened it, and its only patch was **0.10.0 — cloud analysis +
  multi-model selection (option A baseline) + first-npm-publish preparation**
  ([`PATCH_PLAN_0.10.md`](PATCH_PLAN_0.10.md)). 0.10.0 is **never tagged**: its
  scope ships inside **`v0.11.0`** (the 23rd tag and Release, cut in this release
  round), and its implementation record stays in that plan. Its hard gate — one
  recorded provider-level real-cloud smoke PASS — **is met** (2026-11-30, clean
  `main` `5e302b3`, no key, record external; summary in the status block and
  [`PATCH_PLAN_0.10.md`](PATCH_PLAN_0.10.md) §3.9). The 0.9.x record is
  unchanged and closed at `v0.9.1` for function, plus the 0.9.2 maintenance tag.
- **The 1.0.x cutover line is open, and `v0.11.0` (23rd), the install-ready
  `v0.11.1` (24th), the install-ready follow-up `v0.11.2` (25th), the
  panel-entry completion `v0.12.0` (26th), the quick-look `v0.13.0` (27th), the
  native-video `v0.14.0` (28th), and the direct-analysis-endpoint `v0.15.0`
  (29th) are cut.**
  **D10
  is answered** by the owner's 2026-11-30 replacement goal, so `v0.11.0` carries
  the `source: owned` auto-selection + first-run/source surfaces (with the folded
  0.10.0 scope), **`v0.11.1` adds the two first-run fixes and the migration
  onboarding**, **`v0.11.2` adds the permission-aware card, its deep link, and
  the migration tooling**, **`v0.12.0` adds the four panel entries** (goal
  setting, the Settings view, card review/edit, storage), **`v0.13.0` adds the
  read-only card Quick look**, **`v0.14.0` adds the plugin's own local-only
  screen recording**, **`v0.15.0` adds the direct OpenAI-compatible analysis
  endpoint** (presets, the `analysis.endpoint` block, the key in the host
  credential seam, test-before-save, the host fallback; text-only), **the owner's
  real week on `v0.15.0`** produces the record, and
  **1.0.0** is the
  replacement release after that week's PASS (the 30th tag; 31st if a blocking
  finding forces `v0.15.1` = 30th)
  ([`PATCH_PLAN_1.0.md`](PATCH_PLAN_1.0.md), [`ROADMAP.md`](ROADMAP.md)
  §1.0.x). The flip now ships in a tagged tree, and it is
  **not yet validated by a real week**; the privacy defaults still do not move
  (capture opt-in, consent `none`).
- **`v0.15.0` is the install-and-replace installable version.** It is the tag
  to install for the validation week: the fixed two-step first-run walkthrough,
  the permission-aware card and its **Open System Settings** deep link, the
  one-click explicit migration off the Dayflow app with its read-only smoke
  check, the four panel entries (goal setting, the Settings view, card
  review/edit, and storage management), the read-only card **Quick look**, the
  plugin's **own native screen recording** (ScreenCaptureKit/AVAssetWriter
  segments, a Swift-side privacy gate, video retention and cleanup, a
  native-first quick look), and the **direct OpenAI-compatible analysis
  endpoint** (supplier/reseller presets, the `analysis.endpoint` block, the API
  key in the host credential store, test-before-save, the explicit host
  fallback), **29** unique routes / **31** method entries (14 `GET` + 17
  `POST`), **938/938** tests, text-only (the recording is local-only and never
  analysed; the endpoint changes the text destination, not the payload), and
  capture/consent still off until the user clicks.
  `v1.0.0` inherits it with no functional diff beyond the version bump. The
  `v0.14.0` tag keeps its own **853/853** / **28**-path / **29**-entry record,
  the `v0.13.0` tag its **799/799** / **28**-path / **29**-entry record,
  the `v0.12.0` tag its **757/757** / **26**-path / **27**-entry record,
  the `v0.11.2` tag its **635/635** / 21-route record, and `v0.11.1` its
  **631/631** / 21-route record.
- **D11 still holds its safe default and its own patch.** The analysis contract
  stays text-only with no attachment peer, and the image line waits on D11;
  **0.14.0's video is local-only and never analysed**, and **0.15.0's endpoint
  and key are a destination and a credential, not a payload** — neither reopens
  D11, and that open question does not keep 1.0.0 or the replacement unplanned.
- **Version/trajectory:** the trail is **29 tags / 29 GitHub Releases** after
  the `v0.15.0` cut (`v0.15.0` Latest; `v0.14.0` the previous tag; `v0.13.0`,
  `v0.12.0`, `v0.11.2`, `v0.11.1`, and `v0.11.0` before it), the
  tagged tree measures **938/938** tests / **29** unique paths / **31** method
  entries / schema **v10**, and the remaining release step is the **real week on
  `v0.15.0`** — no further decision is required for it.
- **npm publication is authorised but not performed.** The registry still answers
  404 and this machine is not logged in; publishing waits for the npm login/token
  and the owner's explicit version confirmation, and it will not create or move a
  tag.
- **Nothing is deleted or abandoned.** The shipped scope stays as it is — the
  readable journal, briefs, review queue, panel views, native capture, and
  text-only analysis on the safe defaults — the cutover line replaces the app's
  journal after its real week, and D11 (plus D2's B form) are what the later
  lines still wait on; D2's C form shipped in `v0.15.0` as the optional direct
  endpoint.
