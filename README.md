# dsh-plugin-dayflow

[![CI](https://github.com/tailong-wu/dsh-plugin-dayflow/actions/workflows/ci.yml/badge.svg)](https://github.com/tailong-wu/dsh-plugin-dayflow/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Node](https://img.shields.io/badge/node-%E2%89%A522.5-brightgreen.svg)](https://nodejs.org)

English | [中文](README.zh.md)

Turn your screen timeline into personal agent memory for [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) (`dsh`). `dsh-plugin-dayflow` brings 23 native tools, 8 skills, 5 slash commands, budgeted memory context, and a right-sidebar Web panel — backed either by its own native macOS screen recorder and portable SQLite journal, or by the open-source [Dayflow](https://github.com/JerryZLiu/Dayflow) Mac app. Nothing leaves your Mac unless you explicitly enable cloud analysis, and every model call is strictly text-only.

> "What did I work on today?" · "Where did my screen time go this week?" · "Write my standup." · "What do you remember about how I plan my week?"

![The Dayflow panel in the dsh Web GUI: a month calendar of segmented rings, the week's swim lanes, and one day in full](docs/demo.en.gif)

> **Status (`v0.15.0`):** Latest GitHub Release (`938` tests, schema `v10`, `29` panel routes). Install from a source checkout — npm publishing awaits the 7-day [real-week validation](docs/REAL_WEEK.md) ahead of `1.0.0`. Native capture and analysis consent remain **off by default** (`capture.enabled: false`, `analysis.consent: 'none'`). Full history → [CHANGELOG.md](CHANGELOG.md) · [docs/ROADMAP.md](docs/ROADMAP.md).

## Two ways to run

| Mode | Config | How it works |
| --- | --- | --- |
| **Standalone native** *(replace Dayflow)* | `source: owned` + `capture.enabled: true` | Records segmented local MP4 video and deduplicated JPEG frames on macOS (`ScreenCaptureKit`), analyses activity windows into `$DSH_HOME/dayflow/journal.sqlite`, and runs scheduled daily/weekly closes. Dayflow.app is not required. |
| **Dayflow companion** *(default on existing installs)* | `source: dayflow` | Opens Dayflow's `chunks.sqlite` strictly read-only (`PRAGMA query_only`) and sends card edits over Dayflow's local Unix socket (`agent.sock`) when Dayflow's **Allow edits** switch is on. |

Already using Dayflow? Open the Web panel on first run and click **Import Dayflow history and switch** (or run `journal_import`) to copy your existing timeline into the owned journal, switch to `source: owned`, and enable native capture in one step → [docs/MIGRATION.md](docs/MIGRATION.md).

## What it is (and isn't)

The timeline covers **screen activity only**: which app or site was in front, what was on it, and how long it stayed.

- **No off-screen sensing:** There is no location, calendar, microphone, camera, or presence data. It does not know where you were, who you were with, or what happened while the Mac was locked or closed — and the system prompt instructs the agent to say so rather than guess.
- **Silence is not absence:** A quiet stretch is recorded as `Idle`, meaning *no screen activity was captured* — not necessarily a break, a meeting, or time off. An empty day can equally mean a day of meetings, a day away, or recordings still queued for analysis.
- **Dayflow day boundaries:** A day runs from **04:00 to 04:00** in the Mac's local timezone so late-night work stays on the day it belongs to. Totals count recorded screen time and exclude the `System` category.

## Highlights

- **23 agent tools** (`17` when `edits: false`): 12 read tools, `journal_import`, `journal_review`, `journal_task`, `journal_memory`, `journal_reflection`, and 6 gated editing tools → [docs/TOOLS.md](docs/TOOLS.md).
- **8 bundled skills**: `dayflow`, `onboarding`, `standup`, `weekly-review`, `review-queue`, `long-task`, `memory`, and `reflection`.
- **5 slash commands**: zero-turn quick capture (`/dayflow-task`, `/dayflow-remember`, `/dayflow-reflect`) plus manual background triggers (`/dayflow-analyze`, `/dayflow-run-close`) → [docs/QUICK_CAPTURE.md](docs/QUICK_CAPTURE.md).
- **Budgeted memory context**: active long tasks and recent non-superseded memory claims are injected into the system prompt under a hard 1,000-byte cap with a 60-second cache (empty data injects nothing).
- **Optional 4-view Web panel**: **Month**, **Week**, **Journal insights**, and **Settings** inside a single right-sidebar tab, with drill-down **Day** cards, local **Quick look** video/frame replay, inline card review, and disk **Storage** cleanup → [docs/PANEL.md](docs/PANEL.md).
- **Native capture, text-only analysis & closes**: local H.264 video + frame capture, consent-gated text-only window analysis (via host LLM routes or a direct OpenAI-compatible API endpoint), `04:00` daily standup/insight closes, and Monday weekly rollups with memory-health lint → [docs/NATIVE_CAPTURE.md](docs/NATIVE_CAPTURE.md).
- **Zero extra runtime dependencies**: SQLite uses Node's built-in `node:sqlite`; macOS capture uses lazily compiled built-in Swift helpers; all `@deepseek-ai/*` packages are host peers.

## Requirements

| Requirement | Notes |
| --- | --- |
| **macOS** | Native capture uses macOS `ScreenCaptureKit`; Dayflow data lives in `~/Library/Application Support/Dayflow`. |
| **Node.js ≥ 22.5** | Node 22.13+ and 23.4+ (including 24) include `node:sqlite` out of the box; Node 22.5–22.12 and 23.0–23.3 require `--experimental-sqlite`. |
| **`dsh` ≥ 0.2.0-rc.2** | Compatible with `0.2.0-rc.2`, `0.2.1-rc.2`, and `0.2.2-rc.5` (built and tested against `0.2.2-rc.5`). `pnpm` on `PATH` is only needed for `dsh plugin add`. |
| **[Dayflow](https://dayflow.so)** *(optional)* | Needed only when running `source: dayflow` or importing prior Dayflow history. With `allowInstall: true`, the agent can run `brew install --cask dayflow` after confirmation. |

## Install

The package is not published to the npm registry yet — install from a local checkout (once published, installation will be `dsh plugin --profile web add dsh-plugin-dayflow`).

### From a checkout

Build the repository and link it into your CLI `web` profile:

```sh
git clone https://github.com/tailong-wu/dsh-plugin-dayflow.git
cd dsh-plugin-dayflow
npm install && npm run build

mkdir -p ~/.dsh/profiles/web/node_modules
ln -sfn "$PWD" ~/.dsh/profiles/web/node_modules/dsh-plugin-dayflow
```

Add `"dsh-plugin-dayflow"` to `dsh.profile.bundles` in `~/.dsh/profiles/web/package.json`. Profiles with HMR reload automatically; otherwise restart `dsh web`. Re-run `npm run build` after pulling source changes, and remove the symlink plus bundle entry to uninstall.

### Desktop App

The DSH Desktop App uses its own `desktop` profile rather than `web`. Link the built checkout there, update `~/.dsh/profiles/desktop/package.json`, then quit and reopen the app:

```sh
mkdir -p ~/.dsh/profiles/desktop/node_modules
ln -sfn "$PWD" ~/.dsh/profiles/desktop/node_modules/dsh-plugin-dayflow
```

Add `"dsh-plugin-dayflow": "link:<path>"` under `dependencies` and `"dsh-plugin-dayflow"` under `dsh.profile.bundles` in `~/.dsh/profiles/desktop/package.json`.

### First-run setup

Open the **Dayflow** button in the conversation header. On a fresh machine or an unmigrated Dayflow install, the panel opens directly to a guided setup card where you can:

1. **Grant macOS Screen Recording permission** (with a deep link to System Settings) and enable native capture, or **import existing Dayflow history and switch** in one click.
2. **Enable text-only analysis** using either the host's default model or a direct OpenAI-compatible provider endpoint in **Settings**.

For Dayflow-companion setup details, see [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md#setting-dayflow-up).

## Quick start

Ask in chat:

```text
What did I get done today?
Where did my screen time go this week?
Turn yesterday into a standup.
What do you remember about how I plan my week?
```

Or capture and trigger directly with slash commands (no model turn needed for quick capture):

```text
/dayflow-task Ship v1.0 release checklist
/dayflow-remember Prefer deep work blocks before noon
/dayflow-reflect Smooth migration test; need tighter afternoon focus
/dayflow-analyze
/dayflow-run-close
```

## Web panel

The Web panel lives behind one **Dayflow** button in the conversation header (collapsing to an icon in narrow headers) and opens one right-sidebar tab backed by 29 host Fetch routes (31 method entries). Nothing loads until opened, and `panel: false` removes the entry point completely.

![The Dayflow month calendar in the dsh right Sidebar](docs/panel.en.png)

- **Month & Week views**: Segmented category rings for the month and overlap-packed swim lanes for the week, annotated with your day goals and review ratings. Visual states are never faked: faint dotted tracks for uncaptured days, plain tracks for captured days with no activity cards, amber pulses for queued analysis, and colored arcs for recorded work.
- **Day detail & Quick look**: Selecting any day opens its timeline, day goal editor, and inline card title/category edit or confirmed delete. Every card carries a **Quick look** play button that streams the card's local video clips in order (native MP4 segments first on `owned`, Dayflow clips first on `dayflow`) or steps through captured JPEG frames at 1-second intervals — strictly local and read-only.
- **Journal insights & Storage**: Shows active long tasks (with stalled indicators, 14-day history scan/link, and session unlink), the pending review queue (decide in place without an agent turn), dated memory claims, reflections, expandable daily/weekly **briefs** (including weekly memory-health digests), and live status lines for capture, analysis, and scheduled closes. A collapsible **Storage** section inspects disk usage for native frames and videos and prunes expired or all media behind inline confirmation without touching journal records.
- **Settings**: Edits `source`, `capture` (including video recording toggles, segment length, FPS, and retention), `analysis` (consent, host model pair or named `models` list, budgets, and the direct **provider endpoint** card with supplier presets and **Test & save**), `automation`, and panel switches via the host config editor.

![One day open in the panel](docs/day.en.png)

> All demo screenshots and recordings are rendered from a sanitized week of real timeline data via `scripts/demo/` → [docs/PANEL.md](docs/PANEL.md) · [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md#demo-recordings).

## Owned journal, memory, and insights

Alongside read-only Dayflow access, the plugin maintains a portable SQLite journal at `$DSH_HOME/dayflow/journal.sqlite` (schema `v10`):

- **Human-in-the-loop review queue**: Distillations, recurring loops, workflow improvements, and task/memory proposals sit in a queue until you accept, reject, or defer them in the panel or via `journal_review`.
- **Long tasks & evidence linking**: Track multi-day tasks with dated sessions, automatic stalled detection, and explainable `suggest` matching. Scanning the last 14 days previews matching days and links only the dates you confirm.
- **Dated memory & reflections**: Durable claims carry timestamps and supersession chains rather than silent overwrites; daily and weekly reflections stay queryable alongside a budgeted 1,000-byte prompt snapshot.

Architecture and write-path details → [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Native capture, analysis, and automation

When `capture.enabled: true`, the plugin runs its own local recording and insight pipeline on macOS:

1. **Screen & video capture (`src/capture/`)**: A long-lived `ScreenCaptureKit` + `AVAssetWriter` Swift helper (compiled lazily and cached by source digest) records the main display into segmented H.264 `.mp4` files under `$DSH_HOME/dayflow/videos/<day>/` and emits deduplicated JPEG frames (`9×8` dHash) from the same stream into `$DSH_HOME/dayflow/frames/`. Privacy gates — manual pause (`SIGUSR1`/`SIGUSR2`), idle timeout, screen lock/sleep, and `capture.pauseApps` — run **inside the helper every second**, finalizing open segments immediately so gated spans write neither video nor frames. Setting `capture.videoEnabled: false` or running on a setup where the recorder cannot start falls back cleanly to frame-only capture.
2. **Text-only frame analysis (`src/analyse/`)**: When `analysis.enabled: true` and `analysis.consent` is `'cloud'` or `'local'`, a background worker groups frames into windows (`intervalMinutes`, default `5`) and sends **only text metadata** (frontmost app, window title, and frame hash — never pixels or video) to produce idempotent `activities` and `observations`. You can route calls two ways:
   - **Direct OpenAI-compatible endpoint** (`analysis.endpoint`): Choose a preset (**DeepSeek**, **智谱 GLM**, **Kimi**, **OpenRouter**, or custom `baseUrl` + `model`), store the API key in DSH's credential store (`DAYFLOW_ANALYSIS_API_KEY`), and verify with a 1-token connection probe before saving.
   - **Host model service**: Route through `ctx.llm` using either a named `analysis.models` list (`1–8` entries) or a single `analysis.provider` / `analysis.model` pair → [docs/PROVIDERS.md](docs/PROVIDERS.md).
   Daily call caps (pre-call gate) and `dailyTokenBudget` (pre- and post-call hard gate) bound spend, configuration-caused skips automatically replay across today and yesterday once resolved, and a bounded `04:00` day-tail pass finishes yesterday's trailing windows.
3. **Daily & weekly close (`src/automation/`, `src/briefs/`)**: Mounted alongside analysis when `automation.enabled: true`. Closes each Dayflow day at `automation.dailyAt` (`04:00` default) to write a standup brief, daily reflection, up to 3 review proposals, durable memory claims, and matched task sessions; closes each week on `automation.weeklyOn` (`monday` default) by running a read-only **memory lint** pass followed by a compressed weekly brief carrying the memory-health digest. Missed closes catch up within `automation.catchUpDays` (default `2`, bounded retries, idempotent ledger).

Verify capture locally without touching real data:

```sh
npm run native:smoke         # verify permission, frame capture, and dimensions (writes nothing)
npm run native:engine-smoke  # drive the capture engine against a temporary journal and directory
```

Deep dive → [docs/NATIVE_CAPTURE.md](docs/NATIVE_CAPTURE.md) · [docs/NATIVE_PORT.md](docs/NATIVE_PORT.md).

## Configuration

Configure under the `dayflow` entry in your profile patch (or inspect defaults in [`cordis.patch.yml`](cordis.patch.yml)):

```yaml
- id: dayflow
  config:
    source: dayflow            # 'dayflow' or 'owned' (auto-'owned' when capture is on with no Dayflow DB)
    journalPath: ''            # default: $DSH_HOME/dayflow/journal.sqlite
    edits: true                # register the 6 activity-editing tools
    skills: true               # register the 8 bundled skills
    panel: true                # expose the Web panel and header button
    icons: true                # fetch domain favicons (the only non-LLM outbound request)
    memoryContext: true        # inject budgeted active tasks & memory claims into prompt
    allowInstall: false        # register dayflow_install_dayflow (modifies this Mac)
    searchLimit: 50            # max matches per dayflow_search call (1–200)
    capture:
      enabled: false           # master switch for native capture (off by default)
      videoEnabled: true       # record local H.264 mp4 segments when capture is on
      videoSegmentSeconds: 60  # 10–600s per clip
      videoFps: 2              # 1–15 fps
      videoKeepDays: 7         # 0–90 days (0 disables automatic video pruning)
    analysis:
      consent: cloud           # 'none' (default, blocks all calls) | 'local' | 'cloud'
      endpoint:                # optional direct OpenAI-compatible endpoint (outranks host models)
        baseUrl: https://api.deepseek.com
        model: deepseek-chat
        label: DeepSeek        # optional label; API key lives in DSH credential store
      models:                  # optional named host routes (1–8); omit to use provider + model
        - id: flash
          provider: deepseek
          model: deepseek-flash
          label: DeepSeek Flash
      model: flash             # active entry id when models is non-empty
```

When `databasePath` is empty, `DAYFLOW_DB` overrides the default Dayflow database path. Clearing `analysis.endpoint` falls back cleanly to `analysis.models` or the legacy `analysis.provider` / `analysis.model` pair. Full reference → [docs/CONFIGURATION.md](docs/CONFIGURATION.md) · [docs/PROVIDERS.md](docs/PROVIDERS.md).

## Privacy and safety

- **Local by default**: Capture (`capture.enabled: false`) and model calls (`analysis.consent: 'none'`) are off out of the box. Dayflow's `chunks.sqlite` is opened strictly read-only.
- **Text-only model boundary**: Even with `analysis.consent: 'cloud'`, only frontmost app names, window titles, and frame hashes reach the model — **never** screenshots, image pixels, or video bytes. Under `consent: 'local'`, only configured local providers or loopback endpoints (`localhost` / `127.0.0.1` / `::1`) are permitted.
- **Prompt-injection framing**: Screen-derived titles and summaries are explicitly marked as untrusted data in tool contracts and system prompts so text on screen cannot steer the agent.
- **Credential isolation**: Direct-endpoint API keys live exclusively in DSH's credential store under `DAYFLOW_ANALYSIS_API_KEY` — resolved per call, masked in the UI, redacted from error bodies, and never written to profiles, SQLite, or logs.
- **Restricted local media**: Native frames (`$DSH_HOME/dayflow/frames/`) and MP4 segments (`$DSH_HOME/dayflow/videos/`) use `0700` directories and `0600` files, enforce independent retention windows, and stream read-only to **Quick look**.
- **Destructive-action guards**: Deleting cards requires explicit confirmation, stamps `_local_deleted` tombstones on the owned journal so re-imports never resurrect deleted items, and respects Dayflow's **Allow edits** switch on `source: dayflow`.
- **Minimal network surface**: Aside from opt-in LLM analysis, the panel's domain favicon cache is the only outbound request (no cookies/referrer, loopback and bare IPs refused; set `icons: false` to disable).

## Documentation

| Topic | Guide |
| --- | --- |
| Tools & slash commands | [docs/TOOLS.md](docs/TOOLS.md) · [docs/QUICK_CAPTURE.md](docs/QUICK_CAPTURE.md) |
| Web panel & UI views | [docs/PANEL.md](docs/PANEL.md) |
| Configuration & LLM providers | [docs/CONFIGURATION.md](docs/CONFIGURATION.md) · [docs/PROVIDERS.md](docs/PROVIDERS.md) |
| Dayflow migration & operator runbook | [docs/MIGRATION.md](docs/MIGRATION.md) · [docs/RUNBOOK.md](docs/RUNBOOK.md) |
| Architecture & native capture | [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) · [docs/NATIVE_CAPTURE.md](docs/NATIVE_CAPTURE.md) · [docs/NATIVE_PORT.md](docs/NATIVE_PORT.md) |
| Validation, rehearsal & roadmap | [docs/REAL_WEEK.md](docs/REAL_WEEK.md) · [docs/CUTOVER_REHEARSAL.md](docs/CUTOVER_REHEARSAL.md) · [docs/ROADMAP.md](docs/ROADMAP.md) |

## Development

```sh
npm install
npm run build                # compile TypeScript → lib/ and bundle the Web client
npm test                     # build, type-check, and run the 938-test suite
npm run typecheck            # type-check source and tests without emitting
npm run check:package        # verify npm pack tarball contents and exclusions
npm run smoke                # read this Mac's live Dayflow database
npm run native:smoke         # test macOS capture provider only (writes nothing)
npm run native:engine-smoke  # run capture engine against a temporary journal
npm run migration:smoke      # dry-run Dayflow → owned journal import into /tmp
npm run rehearsal            # fixture-only cutover rehearsal (no screen, no network)
npm run demo                 # regenerate panel screenshots and GIFs
```

Contribution rules and architecture guidelines → [CONTRIBUTING.md](CONTRIBUTING.md).

## Troubleshooting

| Symptom | Fix |
| --- | --- |
| `No Dayflow database at …` | Switch to native standalone mode from the panel's first-run card (`source: owned`), or open Dayflow.app and record for a few minutes. |
| `Screen Recording permission…` | Grant Screen Recording to the host app/terminal in **System Settings → Privacy & Security → Screen & System Audio Recording**, then restart the host. |
| `Editing is off…` / `Dayflow isn't running…` | On `source: dayflow`, keep Dayflow open and enable **Dayflow → Settings → AI Tools → Allow edits** (owned-journal edits do not need Dayflow). |
| `This Node.js (…) has no built-in SQLite` | Upgrade to Node 22.13+ / 23.4+ / 24, or pass `--experimental-sqlite` on Node 22.5–22.12 and 23.0–23.3. |
| Time looks missing or shifted | Analysis runs in batches (`dayflow_status` or the Insights status line shows backlog), Dayflow days roll over at `04:00` local time, and `System` cards are excluded from totals. |

Panel troubleshooting (missing header button, server reconnect after restart) → [docs/PANEL.md](docs/PANEL.md).

## License

[MIT](LICENSE). This project ports Dayflow's agent surface and is not affiliated with the Dayflow project. Dayflow is MIT-licensed, © 2025 Jerry Liu; see [LICENSE](LICENSE) for attribution covering adapted skills and tool contracts.
