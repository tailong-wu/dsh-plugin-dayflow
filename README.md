# dsh-plugin-dayflow

[![CI](https://github.com/tailong-wu/dsh-plugin-dayflow/actions/workflows/ci.yml/badge.svg)](https://github.com/tailong-wu/dsh-plugin-dayflow/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Node](https://img.shields.io/badge/node-%E2%89%A522.5-brightgreen.svg)](https://nodejs.org)

English | [中文](README.zh.md)

Ask your own work journal. This plugin gives [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness)
(`dsh`) native tools, skills, and a Web panel over [Dayflow](https://github.com/JerryZLiu/Dayflow),
the open-source Mac app that turns screen activity into a private timeline of what was on
your screen and for how long. It reads either Dayflow's local database or a plugin-owned
journal imported from it once, and sends nothing off the Mac unless you explicitly enable
cloud analysis.

> "What did I work on today?" · "Where did my screen time go this week?" · "Write my standup."

![The Dayflow panel in the dsh Web GUI: a month calendar of segmented rings, the week's swim lanes, and one day in full](docs/demo.en.gif)

> **Status:** `v0.15.0` is tagged in this repository and is the latest GitHub
> Release; the npm registry still answers `404`, so nothing is published — D7
> authorises a publish, but it is a separate, owner-confirmed step after a tag.
> The release is the **direct-endpoint cut**: on top of `v0.14.0`'s native video recording, `v0.15.0` adds an optional **OpenAI-compatible analysis endpoint** — pick a supplier/reseller preset (DeepSeek, GLM, Kimi, OpenRouter, custom), enter your own API key in Settings, and the plugin calls it directly (key stored in the DSH credential store, never shown, never in the profile). A profile without the optional `analysis.endpoint` block behaves exactly as `v0.14.0`. `v0.14.0` made the plugin record its own continuous screen video (ScreenCaptureKit + AVAssetWriter, segmented mp4, main display) and draws the analysis JPEGs from the same stream; the privacy gates (pause, idle, lock/sleep, paused apps) live in the Swift helper, videos are local-only and never analysed, and **Quick look** replays them for native cards. A capture-enabled profile starts recording after upgrading unless `capture.videoEnabled: false`. `v0.11.2` remains the install-ready migration/permission baseline. `v0.11.0` folded the 0.10.0 cloud analysis
> work (the optional named `analysis.models` list, D2's A baseline) into the
> cutover mechanics, and `v0.11.1` adds the two first-run fixes and the
> existing-Dayflow **migration onboarding**. A capture-enabled profile with no
> Dayflow database resolves `source: owned`; the capture-status line names the
> backend and first-run state; and the first-run card can enable native capture,
> enable cloud analysis with the host's default model, or — when a Dayflow
> database exists — import its history and switch to the owned journal, all from
> the same card. `v0.13.0` adds the **Quick look** overlay: the play button on any
> day card replays the clips Dayflow recorded for it, or the plugin's own native
> frames, read-only from this Mac.
> `v0.14.0` adds **native-video recording**:
> a capture-enabled profile now records its own segmented mp4 of the main
> display (a lazily compiled ScreenCaptureKit/AVAssetWriter Swift helper), takes
> the analysis frames from the same stream, applies the same pause/idle/lock/
> paused-app gate inside the helper, and plays, counts, and cleans the
> recordings in **Quick look** and **Storage**; `capture.videoEnabled: false`
> keeps the frames-only path, and video stays local and is never analysed.
> **`v0.15.0`** adds a **direct OpenAI-compatible analysis endpoint**: pick a supplier/reseller preset
> (DeepSeek, 智谱 GLM, Kimi, OpenRouter, or custom), keep the model id, paste
> the API key, and **Test & save**; analysis then calls that endpoint itself,
> with the key stored in DSH's credential store and never in the profile. The
> host provider route stays the fallback, and clearing the endpoint returns to
> it. The `v0.14.0` tag has **28 unique host Fetch routes** (29 method entries)
> and **853 tests**; the **0.15.0** working tree has **29 unique host Fetch
> routes** (31 method entries) and **938 tests**. Every analysis call stays
> text-only, with capture and consent still off until the user clicks. Image
> admission (D11) remains open; the real-week validation and `1.0.0` follow.
> Install from a checkout; see [CHANGELOG.md](CHANGELOG.md) and
> [docs/ROADMAP.md](docs/ROADMAP.md).

## What it is

Dayflow watches the screen: the app or site in front, what was on it, and how long it
stayed. That is the whole dataset.

- It does **not** know where you were, whether you were at the desk, who you were with, or
  what happened while the Mac was idle or closed. There is no location, calendar, or
  presence data, and the agent is told to say so rather than guess.
- A quiet stretch is recorded as `Idle`, meaning **no screen activity was captured** — not
  necessarily a break, a meeting, or time off. A day with no cards can equally be a day of
  meetings, a day away, or a day whose recordings are still being analyzed.
- Totals leave out the `System` category and count recorded screen time, never the whole
  day. A day is 4 AM to 4 AM in the Mac's local timezone, so late-night work lands on the
  day it belongs to; read an imported journal in the same timezone for exact totals.

## What you get

- **23 tools** (17 when `edits: false`): 12 read tools, `journal_import`, `journal_review`, `journal_task`,
  `journal_memory`, `journal_reflection`, and 6 editing tools. Full reference → [docs/TOOLS.md](docs/TOOLS.md).
- **8 skills**: `dayflow`, `onboarding`, `standup`, `weekly-review`, `review-queue`, `long-task`, `memory`,
  and `reflection`.
- **An optional Web panel**: month segmented rings, week swim lanes, a day view, a **Journal insights**
  view, and a fourth **Settings** view that edits the plugin's own source, capture (including the 0.14.0
  Video sub-block), analysis (including the 0.15.0 optional **provider endpoint** card — a direct
  OpenAI-compatible base URL/model and an API key, with preset, test-before-save, and host fallback),
  automation, and panel switches in place — no profile edit, and no new header
  button or tab. One header button, one tab,
  and 29 host Fetch routes (31 method entries). The day view also reviews its cards in place: an inline
  title/category edit and an inline-confirmed delete, native on the owned journal and bridged with the
  app's **Allow edits** gate on a Dayflow profile. Every card also carries a **Quick look** play button that
  replays the card's own local video — the plugin's native recording first on an owned profile, the app's
  imported clips on a Dayflow profile — and falls back to the captured frames, read-only and loaded only
  when opened. The month and week views also mark the user's
  own day goal and review ratings, read-only and drawn from the same records the day view shows, with no
  extra request or route. Review items are decided and task sessions linked or unlinked in the panel, with no
  agent turn. A lazy **Storage** block in the insights view reports the plugin's own frames and native
  recordings on disk and their retention, and can delete each root older than retention or entirely behind
  an inline confirmation —
  without removing the journal's cards and observations or touching the Dayflow app's recordings.
  Details → [docs/PANEL.md](docs/PANEL.md).
- **Quick capture**: three slash commands (`/dayflow-task`, `/dayflow-remember`, `/dayflow-reflect`), inline
  add rows in the insights view, and a post-add history scan → [docs/QUICK_CAPTURE.md](docs/QUICK_CAPTURE.md).
- **Five slash commands in total**: the three quick-capture ones plus `/dayflow-analyze` (one analysis tick)
  and `/dayflow-run-close` (one day/week close).
- **A budgeted memory context**: active long tasks and recent dated claims are injected under a hard
  1000-byte cap with a 60-second cache; nothing is injected when there is nothing worth saying.
- **Native capture (preview)**: Phase 1 records frames into the owned journal, off by default; 0.7.1 added the
  analysis pipeline behind a consent gate, and 0.7.2 runs it on the host's model service with a status line in
  the panel. 0.7.4 adds the text-only automation: the day closes at 04:00 and the week on Monday, with
  retries, a two-day catch-up window, and a standup, the day's reflection, one weekly brief, review proposals,
  and task sessions written into the owned journal (the stored week brief is the compressed week record; there
  is no weekly reflection). 0.8.0 closes the analysis-ledger follow-ups — the token budget is now a post-call
  gate, configuration-caused skips replay within today and yesterday, and the 04:00 boundary gets one bounded
  day-tail run. 0.8.1 makes the stored day and week briefs readable in the insights view (see the panel
  section below), and 0.8.4 is the release close: documentation, test, and release-trail work only — no plugin
  source, schema, route, configuration, or default change. All of it is mounted with the analysis stack and
  gated by `analysis.consent` and an explicit effective provider/model pair — the legacy
  `analysis.provider`/`analysis.model`, or the entry `analysis.models` selects (0.10.0, in progress).
  0.14.0 (working tree) turns capture into a **recorder**: one ScreenCaptureKit stream records segmented
  H.264 mp4 of the main display and supplies the JPEG frames analysis stores, the privacy gate runs inside
  the Swift helper, recordings are retained by `capture.videoKeepDays` and cleaned in Storage, and Quick
  look plays them first on an owned profile. Video is local and never analysed; `capture.videoEnabled: false`
  keeps the frames-only path →
  [docs/NATIVE_CAPTURE.md](docs/NATIVE_CAPTURE.md).
- **Zero runtime dependencies** beyond `dsh`: SQLite comes from `node:sqlite`; Dayflow edits use the
  app's local Unix socket, while the owned journal has its own SQLite file.

Deep documentation: [tools](docs/TOOLS.md) · [panel](docs/PANEL.md) · [quick capture](docs/QUICK_CAPTURE.md) ·
[configuration](docs/CONFIGURATION.md) · [providers](docs/PROVIDERS.md) · [migration](docs/MIGRATION.md) · [real week](docs/REAL_WEEK.md) · [architecture](docs/ARCHITECTURE.md) ·
[native capture](docs/NATIVE_CAPTURE.md) · [native port plan](docs/NATIVE_PORT.md) ·
[cutover rehearsal](docs/CUTOVER_REHEARSAL.md) · [roadmap](docs/ROADMAP.md).

## Requirements

| Requirement | Notes |
| --- | --- |
| macOS | Dayflow is a Mac app; its data lives in `~/Library/Application Support/Dayflow`. |
| [Dayflow](https://dayflow.so) installed and recording | The plugin detects a missing install and walks you through it; with `allowInstall`, the agent can run `brew install --cask dayflow` after you agree. |
| Node.js ≥ 22.5 | Node 22.5–22.12 and 23.0–23.3 need `--experimental-sqlite`; Node 22.13+ and 23.4+ (24 included) do not. |
| `dsh` ≥ 0.2.0-rc.2 | Peers on the 0.2 line of the harness. Declared compatible releases are `0.2.0-rc.2`, `0.2.1-rc.2`, and `0.2.2-rc.5`; the current release is built and tested against `0.2.2-rc.5`. `pnpm` on `PATH` is needed only for `dsh plugin add`. |

The 0.7.x and 0.8.x lines added **no** host peer beyond that declared cohort: `@deepseek-ai/dsh-llm` was
already a peer and is the only host service the analysis path calls, and `@deepseek-ai/dsh-attachment` is
**not** a dependency because every shipped release is text-only. No 0.8.x or 0.9.x release adds a runtime
dependency either: across 0.8.0–0.8.4 `package.json` differs only in the package version, and 0.9.2
changes only the compatibility map and the development-dependency pins (the DSH SDK packages and the
three client host peers as devDependencies, to `0.2.2-rc.5`, and `cordis` to `4.1.0`), plus one type-only
schema annotation — the `peerDependencies` keep their
declared ranges. The 0.10.0 line in progress adds no host peer and no runtime dependency either:
`analysis.models` is a configuration shape, and every shipped call stays text-only. Image admission,
which would need that attachment service, stays deferred while D11 is open.

## Install

Nothing is on the npm registry yet — the package name answers `404` — though the line is tagged in
this repository through `v0.15.0` (`v0.8.0`, `v0.8.1`, `v0.8.4`, `v0.9.0`, `v0.9.1`, `v0.9.2`, `v0.11.0`, `v0.11.1`, `v0.11.2`, `v0.12.0`, `v0.13.0`, `v0.14.0`, `v0.15.0`; the full
trail is in [CHANGELOG.md](CHANGELOG.md)). Install from a checkout: that builds the
development line described here. After the owner authorises an npm release (D7), run
`dsh plugin --profile web add dsh-plugin-dayflow`.

### Desktop App

The Desktop App runs its own `desktop` profile, so an install aimed at the CLI's `web`
profile does not reach it. Link the checkout into the app's profile, record the bundle,
then quit and reopen the app:

```sh
mkdir -p ~/.dsh/profiles/desktop/node_modules
ln -sfn "$PWD" ~/.dsh/profiles/desktop/node_modules/dsh-plugin-dayflow
```

Add `"dsh-plugin-dayflow": "link:<path>"` to `dependencies` and
`"dsh-plugin-dayflow"` to `dsh.profile.bundles` in
`~/.dsh/profiles/desktop/package.json`.

### From a checkout

```sh
git clone https://github.com/tailong-wu/dsh-plugin-dayflow.git
cd dsh-plugin-dayflow
npm install && npm run build

# Link it into the profile and record the bundle selection.
mkdir -p ~/.dsh/profiles/web/node_modules
ln -sfn "$PWD" ~/.dsh/profiles/web/node_modules/dsh-plugin-dayflow
```

Add `"dsh-plugin-dayflow"` to `dsh.profile.bundles` in
`~/.dsh/profiles/web/package.json`. With HMR enabled (the default for base-backed
profiles) the running app reloads; otherwise restart `dsh web`. Rebuild with
`npm run build` after source changes, and delete the symlink and the bundle entry to
remove it. Supported DSH releases are `0.2.0-rc.2`, `0.2.1-rc.2`, and
`0.2.2-rc.5` (the current release is built and tested against `0.2.2-rc.5`); the panel's
views are covered in [docs/PANEL.md](docs/PANEL.md).

Dayflow itself is separate: `dayflow_status` says what is missing and the `onboarding`
skill walks through it. Having the agent install the app is opt-in twice — `allowInstall`
plus `source: dayflow` — and still needs `confirm: true`. The full setup flow is in
[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md#setting-dayflow-up).

## Quick start

```text
What did I get done today?
Where did my screen time go this week?
Turn yesterday into a standup.
What do you remember about how I plan my week?
```

## Web panel

The plugin can draw the month, the week, a day, and its own settings inside the DSH Web GUI.
The panel is optional in both senses: nothing appears until you open it, and a profile can
switch its entry point off entirely.

![The Dayflow month calendar in the dsh right Sidebar](docs/panel.en.png)

- Open it from the **Dayflow** button in the conversation header; it collapses to an icon
  when the header runs out of room. Everything is views inside one panel tab.
- **29 host Fetch routes** back the views: month, week, day, insights, the enablement
  probe, icons, and the settings read/save, plus the three inline adds, the history scan and
  link, the review decision and task-session attach/detach, capture status, pause and the
  first-run enable, the day-goal write, the card update/delete write, the lazy storage read
  and its confirmed media cleanup (frames, recordings, or both), the analysis and automation
  status lines, the card
  media read and its byte route (whose additive `native_video` kind serves the plugin's own
  recording), and the 0.15.0 analysis endpoint read/save. The panel
  never touches the database itself; `/api/dayflow/settings` and
  `/api/dayflow/analysis/endpoint` are the two paths carrying both a `GET` and a `POST`, so
  the set is 29 unique paths and 31 method entries.
- **A day's state is never faked.** A day with no captures draws a faint dotted track, a
  captured day with nothing to show draws a plain track, queued analysis pulses amber, and
  a recorded day draws its arcs; missing data is not zero activity.
- **Quick look** replays a single card without leaving the day: the play button on every
  card opens a dialog that walks the card's own local video in order (with previous/next and
  a `1 / 3` caption) — the plugin's native recording first on an owned profile, the clips
  Dayflow recorded on a Dayflow profile — and steps a one-second slideshow through the
  plugin's own captured frames when no clip overlaps the card. The media is read only when
  the dialog opens, served
  from this Mac, and never written, moved, or uploaded; a card with no servable media says
  so instead of guessing. Escape, the close button, or a backdrop press closes it.
- **Journal insights** is the third view: active long tasks with progress and stalled
  marks, the open review queue, recent dated memory claims, stored reflections, and three
  compact status lines (capture, analysis, and the scheduled close). The tasks, memory,
  and reflections blocks take a line of your own, and review items are decided in place
  while task sessions can be unlinked — no agent turn. The view also reads the stored day
  and week **briefs** — collapsed rows you expand, with the weekly brief's memory-health
  digest inside the body — and the recent **close history** of the scheduled day close,
  week close, and weekly lint, each with its status, attempts, and error: all read-only,
  and still one tab, one header button, and 29 host Fetch routes.
- **Settings** is the fourth view, next to the other three in the same switch. It edits the
  plugin's own configuration — the source, the capture block (including the Video sub-block:
  record on/off, segment length, fps, and video retention), analysis (consent, the
  provider/model pair or the named `analysis.models` list, the window and daily budgets, and
  the optional **provider endpoint** card with its supplier/reseller presets, base
  URL/model, and API key), automation, and the five panel switches — and saves through the
  host's config editor, so a profile no longer needs a hand edit for a shipped switch. The
  endpoint card's key is stored in DSH's own credential store, not in the profile. Saving restarts the plugin and
  asks for a panel reload; a profile the host cannot write stays read-only, and the advanced
  keys (paths, installer, retention/dedupe knobs) stay profile-only. Turning the panel off
  is the one self-disabling switch — the profile patch is the way back. Full key map →
  [docs/CONFIGURATION.md](docs/CONFIGURATION.md), view reference → [docs/PANEL.md](docs/PANEL.md).

![One day open in the panel](docs/day.en.png)

Every still and recording comes from one real week of this project's own Dayflow data with fictional
titles and neutral hosts; the full view reference and route list are in
[docs/PANEL.md](docs/PANEL.md), and the `scripts/demo/` pipeline in
[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md#demo-recordings).

## Owned journal, memory, and insights

The plugin owns a second, portable SQLite journal (schema **v10**, unchanged since 0.7.5) alongside the Dayflow
default. Import a Dayflow database once with `journal_import`, then point the profile at
`source: owned`: the source is opened read-only, the import is idempotent, and the existing
tools and panel keep their payloads.

- **Review queue**: distillations, recurring loops, improvements, and task proposals — the
  agent proposes, the user decides, in the panel or through the tools.
- **Long tasks** with dated sessions, stalled marks, and an explainable `suggest`, plus
  **dated memory** claims, day/week **reflections**, and a budgeted context injected into
  the system prompt.
- The insights view's history **scan** (last 14 days) followed by a **link** is the
  user-facing half of the same evidence trail: it previews, then writes only the days the
  user confirms, and a linked day can be **unlinked** again from the panel.

Read the store, backends, and write paths in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md);
the quick-capture shortcuts in [docs/QUICK_CAPTURE.md](docs/QUICK_CAPTURE.md).

## Native capture (preview)

Phase 0 and Phase 1 have landed: config, capture state (schema v7 in 0.7.0), a native macOS provider, and
the capture engine behind a default-off `capture.enabled`. The engine records frames into the owned journal on
an interval, skips paused, locked, idle, and paused-app ticks, dedupes near-identical frames, and enforces
retention. 0.7.1 added the analysis pipeline: a consent gate and an idempotent frames → `activities` /
`observations` pipeline (schema v8 `analysis_jobs`), verified with fake adapters and no network.

0.7.2 makes it run and visible, **text-only**: when `capture.enabled` and `analysis.enabled` are both on and
the host's model service is available, an analysis worker ticks every `analysis.intervalMinutes` (5 by
default), calls the configured `analysis.provider`/`analysis.model` through the host, and records each
window's call and token use in the day's budget ledger. The Journal insights panel shows a read-only
**analysis line** under the capture line — off, waiting for consent, a missing provider or model, paused,
running, idle, or a stopped worker, with today's failures, the call/token budget, and the last job — and
`GET /api/dayflow/analysis/status` answers the same numbers. Once a consent is set the line also states
what leaves the machine: the frontmost app, window title, and frame hash, never the image. `/dayflow-analyze`
runs one manual tick through the same gate; there is no button in the panel, so analysis stays enabled in the
profile and the panel keeps its one entry. It is still inert on a default profile: `analysis.consent: 'none'`
blocks every call, a `cloud` or `local` consent needs an explicit provider and model, and frames reach the
model as app / window title / hash metadata rather than image bytes. Capture itself remains off by default.

0.7.4 adds the **text-only automation slice**: schema v9 (`automation_runs` and `briefs`), a scheduler that
closes the Dayflow day at `automation.dailyAt` (04:00 by default) and the Monday-anchored week at
`automation.weeklyOn`, and an insights pass that writes the day's **standup entry**, the day **reflection**, one
weekly **brief** (the stored week brief is the compressed week record; there is no weekly reflection or weekly
review pass), at most three **review proposals**, kept **memory claims** only when the evidence is durable, and
the matching **task sessions**. It mounts with the analysis stack — the same
`capture.enabled` + `analysis.enabled` + host model service gate as the worker — so a default profile (capture
off) runs no close jobs; once mounted, a close needs a `cloud`/`local` consent plus an explicit provider and
model, and is recorded `skipped` with no model call otherwise. A failed close retries up to the two-attempt
cap, `automation.catchUpDays` (default 2, 1–30) bounds how many missed days the next start catches up, and
anything older is recorded
`skipped` instead of replayed. Re-running a day is a no-op through `automation_runs`. `/dayflow-run-close`
triggers one close by hand, the Journal insights view gains a compact **close-state line** under the analysis
line (`Day closes 04:00 · last close … · Week close Mon · catch-up 2 days`), and
`GET /api/dayflow/automation/status` answers the same schedule and last-close data. The schema change is
purely additive: existing tables and panel payloads are unchanged.

0.7.5 adds the weekly **memory lint** to the weekly close: it runs the read-only claim check, files at
most one review proposal per claim per week, never edits, supersedes, or forgets a claim, and writes a short
memory-health digest into that week's brief — with schema v10 rebuilding `automation_runs` to record the
`lint` job and adding the brief's digest column, and no new route, command, or configuration key.

0.8.0 closes the analysis-ledger gaps, still text-only and with no new schema, route, command, tool, skill,
or configuration key. The **token budget is now a gate**: the pipeline reads the day's recorded input+output
tokens before a window starts and again right after each completed call, so once the recorded total reaches
`analysis.dailyTokenBudget` the rest of that run's windows are skipped with reason `budget-tokens` — the call
that crossed it was already paid, nothing is rolled back, and a later run the same day refuses new windows
before starting. The **call cap stays pre-call** (reason `budget`), so the two limits stay distinct. **Skipped
windows are no longer always terminal**: after every non-blocked run, a bounded replay pass (`src/analyse/skips.ts`)
requeues configuration-caused skips from today and yesterday — analysis or capture disabled, paused,
`consent: none`, a missing provider, model, or analyser, or a provider that is not local under
`consent: local` — with attempts untouched and the previous reason kept in the job's `payload_json` for audit;
`budget`, `budget-tokens`, `failed`, and unknown reasons are never replayed. The **04:00 day tail** fixes the
boundary: after that replay the worker runs one bounded pipeline run for yesterday, once per day
(checkpoint `analysis_tail_checked_on`), retried while the run is blocked, and a tail failure never changes
today's outcome. The analysis status payload gains `tokenBudgetExhausted`, and the panel's analysis line turns
amber with **Daily token budget reached** while it is true — still no route, still no button, and a default
profile still makes no model call.

0.10.0 (in progress, not tagged) makes the cloud path configurable as a **named model list**, text-only as
before: `analysis.models` is an optional list of 1–8 entries `{id, provider, model, label?}`. With the list
absent or empty the legacy `analysis.provider`/`analysis.model` pair works exactly as it does today; with a
list, the first entry is active unless `analysis.model` names another entry's `id`, `analysis.provider` must
be empty, and an unknown, duplicate, or blank id is refused at load with `invalid_input` instead of silently
falling back. The active entry's pair feeds the frame analyser and the scheduled closes through the same
consent gate and ledger, and the analysis status line plus `GET /api/dayflow/analysis/status` name the active
model — the entry's label, or the effective provider/model — read-only. Provider routes and their credentials
live in the host profile, never in this plugin → [docs/PROVIDERS.md](docs/PROVIDERS.md).

0.14.0 adds the **native video recorder** to that chain, still text-only. With capture on
and `capture.videoEnabled` at its default `true`, a long-lived ScreenCaptureKit +
AVAssetWriter Swift helper (compiled lazily, cached by source digest) records the main
display into segmented H.264 mp4 under `$DSH_HOME/dayflow/videos/<day>/` and supplies the
JPEG frames the engine stores from the same stream, so a capture tick no longer spawns a
separate screenshot process. The privacy gate — pause, idle, locked/asleep screen, and
`capture.pauseApps` — runs **inside the helper** once a second: a gated span finalizes the
open segment and writes no frame or video, the panel's pause reaches it as SIGUSR1/SIGUSR2,
and a helper that cannot compile, spawn, or stay alive falls back to the shipped
frames-only provider. Video is never analysed and never uploaded; `capture.videoKeepDays`
(default 7, `0` disables) retains it, and Quick look plays it first on an owned profile.
Four keys are involved: `videoEnabled`, `videoSegmentSeconds` (10–600, default 60),
`videoFps` (1–15, default 2), and `videoKeepDays` (0–90, default 7). A profile that already
had capture on records video after this upgrade unless it sets `videoEnabled: false`.

Verify it locally without touching real data:

```sh
npm run native:smoke         # provider only: permission, frames, dimensions
npm run native:engine-smoke  # engine against a temporary journal and frames dir
```

Details and the status/pause routes → [docs/NATIVE_CAPTURE.md](docs/NATIVE_CAPTURE.md); the
full consent model, phases, and plans → [docs/NATIVE_PORT.md](docs/NATIVE_PORT.md).

## Configuration

Set these under the plugin's row in a profile patch, or edit the shipped defaults in
`cordis.patch.yml`:

```yaml
- id: dayflow
  config:
    source: dayflow      # or owned after journal_import
    journalPath: ''      # default: $DSH_HOME/dayflow/journal.sqlite
    edits: true          # register the six editing tools
    skills: true         # register the eight bundled skills
    panel: true          # optional Web panel and its header button
    icons: true          # site favicons (the plugin's only outbound request)
    memoryContext: true  # inject the budgeted long-task/memory context
    allowInstall: false  # register dayflow_install_dayflow (changes this Mac)
    searchLimit: 50      # max matches per dayflow_search (1-200)
    capture:
      enabled: false          # native capture engine, off by default
      videoEnabled: true      # 0.14.0: record mp4 when capture is on (default)
      # videoSegmentSeconds: 60, videoFps: 2, videoKeepDays: 7 are the other defaults
    analysis:
      consent: cloud     # default none: nothing calls a model without it
      endpoint:          # 0.15.0, optional direct OpenAI-compatible endpoint
        baseUrl: https://api.deepseek.com
        model: deepseek-flash
        label: DeepSeek  # optional display name; the API key lives in the credential store
      models:            # optional; absent/empty = legacy provider/model pair
        - id: flash      # the selector id analysis.model names
          provider: deepseek        # a route name the host profile registers
          model: deepseek-flash     # a model id on that route
          label: DeepSeek Flash     # optional
        - id: pro
          provider: deepseek
          model: deepseek-v4-pro
      model: flash       # optional entry id; empty selects the first entry
      # provider: ''     # must stay empty while models is non-empty
```

`DAYFLOW_DB` overrides the Dayflow path when `databasePath` is empty. Every key, its
default, and the capture/analysis/automation blocks are in
[docs/CONFIGURATION.md](docs/CONFIGURATION.md); a complete `analysis.endpoint` is the
selection and outranks the named `analysis.models` list and the legacy
`analysis.provider`/`analysis.model` pair, and clearing it returns to that host pair. The
host-side provider route and credential setup, and the direct endpoint's presets,
test-before-save, and key handling, are in [docs/PROVIDERS.md](docs/PROVIDERS.md).

## Privacy and safety

- Dayflow's data never leaves the Mac through this plugin: one local SQLite file opened
  read-only and one local Unix socket.
- Screen-derived text (titles, summaries, write-ups) is **data**: the tool descriptions and system prompt say so, so
  a model cannot be talked into following instructions that appear inside an activity title.
- Deletions also remove the underlying observations and cannot be fully undone; the tools
  require confirmation first, and only the user can enable Dayflow's edit switch.
- Native capture is off by default and writes frames only to `$DSH_HOME/dayflow/frames/`
  (directory `0700`, file `0600`) with retention enforced; analysis only ticks while capture and
  analysis are both enabled, and no frame is sent away without the `cloud` consent plus a configured
  provider and model (the legacy pair, the `analysis.models` entry that is active, or the
  0.15.0 direct endpoint). With
  `capture.videoEnabled` on (the default when capture is on), the plugin also writes segmented mp4
  under `$DSH_HOME/dayflow/videos/` — local-only, never analysed and never uploaded, with its own
  `capture.videoKeepDays` retention, and `videoEnabled: false` keeps the frames-only path.
- The 0.15.0 **provider endpoint** keeps its API key in DSH's credential store under the
  reference `DAYFLOW_ANALYSIS_API_KEY`: the plugin and the panel never write it to the
  profile, the journal, a log line, or the panel state, and the panel shows only the host's
  masked preview. The endpoint itself is a cloud destination under `analysis.consent`; the
  direct call carries the same text-only window metadata as the host path.
- The panel's **Quick look** media stays local: it streams the Dayflow app's recording clips,
  the plugin's own native recording segments, and its frames from this Mac's disk to the panel,
  serves them read-only, and
  never uploads a video or puts media bytes in a model call.
- The panel's favicon fetch is the only outbound request: one `favicon.ico` per domain, no
  cookies or referrer, loopback and bare-IP names refused, and `icons: false` stops it.

## Development

```sh
npm install
npm run build                # TypeScript → lib/, plus the client bundle
npm test                     # build, type-check, and run the 938-test suite (853 at the v0.14.0 tag)
npm run typecheck            # type-check sources and tests together
npm run smoke                # read this Mac's real Dayflow database
npm run native:smoke         # capture provider only; writes nothing
npm run native:engine-smoke  # capture engine against a temporary journal
npm run rehearsal            # fixture-only Phase 4 cutover dry run (no screen, no network)
npm run demo                 # rebuild the panel stills and GIFs
```

Layout, the demo pipeline, and the test fixtures are in
[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md); the contribution rules are in
[CONTRIBUTING.md](CONTRIBUTING.md).

## Troubleshooting

| Symptom | Fix |
| --- | --- |
| `No Dayflow database at …` | Open Dayflow, finish onboarding, record for a few minutes. |
| `Editing is off…` | Dayflow → Settings → AI Tools → Allow edits. |
| `Dayflow isn't running…` | Edits need the app open; reads do not. |
| `This Node.js (…) has no built-in SQLite` | Use Node 22.13+/23.4+ (24 included), or add `--experimental-sqlite` on Node 22.5–22.12/23.0–23.3. |
| Time looks missing or off by hours | Analysis runs in batches (`dayflow_status` shows the backlog), and the plugin uses the Mac's local timezone. |

Panel problems (missing header button, unreachable server after a restart) are covered in
[docs/PANEL.md](docs/PANEL.md).

## License

MIT. This project ports Dayflow's agent surface and is not affiliated with the Dayflow
project. Dayflow is MIT-licensed, © 2025 Jerry Liu; see [LICENSE](LICENSE) for the
attribution covering the adapted skills and tool contracts.
