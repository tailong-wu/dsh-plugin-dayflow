# Native capture

[← Back to README](../README.md)

> **Status:** native capture has been the plugin's own recording path since the
> `0.7.x`–`0.8.x` lines; the **0.14.0** line (`v0.14.0`, the 28th tag and
> Latest, cut 2026-12-01) turns it into a **recorder**. A long-lived ScreenCaptureKit +
> AVAssetWriter Swift helper records the **main display** into segmented H.264
> mp4 clips and, from that same stream, supplies the JPEG frames the capture
> engine stores. Capture and analysis stay off/inert by default:
> `capture.enabled` is `false` and `analysis.consent` is `'none'`, so a default
> profile records nothing and calls no model. A profile that already has
> capture on **records video after this upgrade** unless it sets
> `capture.videoEnabled: false` — one key is the rollback. Every shipped release
> stays text-only: the video is recorded, kept, and played locally and is
> **never analysed or uploaded**; D11 (image admission) is untouched.
>
> The owned journal stays schema **v10** — no table, column, or row is added for
> video, because a segment's range lives in its own file name. The panel keeps
> its three compact status lines (capture, analysis, close state), gains a
> **Quick look** that plays the plugin's own recording first, and its lazy
> **Storage** block now counts and cleans native recordings beside the frames.
> The tagged tree measures **853/853** tests over the same **28 / 29** host routes
> (thirteen `GET`, sixteen `POST`) and a **175**-file package. This page covers
> the capture provider and engine (including the recorder),
> the text-only analysis pipeline and its worker, the scheduled day/week closes
> and insights pass, the weekly memory lint, the analysis-ledger gates, the
> stored-briefs reading view, and the native video line. The full plan and its
> status are in [PATCH_PLAN_0.14.md](PATCH_PLAN_0.14.md),
> [NATIVE_PORT.md](NATIVE_PORT.md), and
> [CUTOVER_REHEARSAL.md](CUTOVER_REHEARSAL.md).

The plugin can record its own screen activity instead of only reading what the
Dayflow app captured. **Phase 1 is the capture engine**: it records frames into
the owned journal. `0.7.1` added the analysis foundation and `0.7.2` makes it
operable: an interval worker calls the pipeline, a status route and a panel line
show what it is doing, and `/dayflow-analyze` runs one manual tick. `0.7.4`
closes the day and week on a scheduler, and `0.7.5` adds the weekly memory lint.
`0.8.0` makes the ledger self-healing: the token budget is enforced after each
call, transiently blocked windows are re-queued, and a 04:00 tail covers the day
just ended. `0.8.1` makes the stored day/week briefs readable in the insights
view, and `0.8.4` is the release close (documentation and release-trail work
only). `0.14.0` (cut as `v0.14.0`, the 28th tag and Latest) adds the **native video
recorder**: one stream records segmented mp4 and feeds the frames the engine
stores, with the privacy gate running inside the helper — see
[Native video recording](#native-video-recording-0140). Every model call is
text-only: the analysis call sends the frontmost app, window title, and frame
hash, and the closes send activity text; no image or video is ever sent on any
shipped line. Everything below is off by default.

- **Capture is off by default.** Setting `capture.enabled: true` starts the
  engine with the plugin. The engine does not depend on the panel, so it runs
  with `panel: false` too. The `capture` block carries the knobs below; the
  `analysis` block configures the worker and pipeline, and the `automation`
  block configures the scheduled closes and the weekly lint (the scheduler
  mounts only with the analysis stack).
- **The engine records on an interval.** Every `capture.intervalSeconds` it
  checks the persisted pause flag, whether the screen is locked or the display
  asleep, the idle gate (`capture.idleSeconds`), and `capture.pauseApps`, then
  captures one frame. A skipped tick (paused, locked, idle, paused app, or the
  day's cap already reached) writes neither a file nor a row. With video on
  (0.14.0, the default while capture is on) the frame is the newest sample the
  recorder has queued rather than a fresh screenshot process; a tick where the
  recorder has no frame is a `no_frame` skip, not an error. See
  [Native video recording](#native-video-recording-0140).
- **Near-identical frames are deduped.** The provider reports a 64-bit dHash; a
  frame whose Hamming distance to the previously stored frame is within
  `capture.dedupeDistance` is dropped. When a frame carries no hash (the Swift
  helper is unavailable), the engine compares the JPEG's SHA-256 instead, so an
  identical frame is never stored twice.
- **Frames land on disk and in the journal.** Each stored frame goes to
  `$DSH_HOME/dayflow/frames/<day>/<capturedAt>-….jpg` (directory `0700`, file
  `0600`), and one `screenshots` row with `source_id = 'native'` is written to
  the owned journal. `capture_state` records the pause flag, the last frame
  time, and the last retention sweep, so a restarted process resumes without
  duplicating work. `capture.maxFramesPerDay` caps one Dayflow day.
- **Retention is enforced.** Roughly every `capture.retentionCheckMinutes` the
  engine deletes frame files older than the retention window and removes empty
  day directories. With the 0.7.1 analysis pipeline, a successful window deletes
  its frames immediately when `keepFramesDays: 0`; the engine's sweep still
  covers frames no analysis ever took (at least one day is kept). The same sweep
  (0.14.0) deletes native video segments older than `capture.videoKeepDays` and
  hidden in-progress segments a crash left for over an hour; the frame rule
  never applies to video.
- **Analysis runs on an interval when it is allowed to.** With capture and
  analysis both enabled, the host `llm` service available, a configured
  provider/model, and a non-`none` consent, the analysis worker ticks every
  `analysis.intervalMinutes`. Every tick still goes through the same pure consent
  gate, so a profile left at the defaults analyses nothing.
- **Analysis is observable.** `GET /api/dayflow/analysis/status` reports the
  consent, worker state, job counts, and today's call/token ledger; the insights
  view shows it as one compact line under the capture line, and
  `/dayflow-analyze` runs one manual tick. The per-day call cap is enforced
  before a call; the daily token budget is enforced after each call from the
  recorded ledger (`0.8.0`), so a crossing call completes and the remaining
  windows of that day are skipped as `budget-tokens` — no call is rolled back and
  no budget skip is ever replayed.
- **The day and week close themselves (0.7.4, lint 0.7.5).** With the analysis
  stack mounted, a host scheduler closes the day at `automation.dailyAt` and the
  Monday-anchored week at `automation.weeklyOn`, writing a standup entry
  (`daily_standup_entries`), the day reflection, review proposals, matched task
  sessions, and one stored week brief (`briefs`, `kind = 'week'`). The weekly
  close also runs the read-only memory lint first and renders its digest into
  that brief; both are proposals-only — automation never writes, supersedes, or
  forgets a memory claim. `/dayflow-run-close` triggers one close by hand and
  the panel's close-state line reports the schedule and the last closes. There is
  no weekly reflection on the shipped line; the stored day/week briefs became
  readable in the panel in 0.8.1. Keys and
  gates are in [CONFIGURATION.md](CONFIGURATION.md); the route is in
  [PANEL.md](PANEL.md).
- **The ledger heals itself (0.8.0).** On a tick whose gate is open, windows a
  previous tick skipped for a transient reason (consent, provider/model, paused,
  capture/analysis disabled) are re-queued once for today and yesterday;
  permanent skips and failures are never replayed. After the day's run, a 04:00
  tail runs the previous Dayflow day once (checkpointed under
  `capture_state.analysis_tail_checked_on`, skipped when the gate is blocked, and
  isolated from the current day's result).
- **Status and pause are wired.** `GET /api/dayflow/capture/status` reports the
  capture and analysis switches, the macOS Screen Recording permission, today's
  native frame count, and the persisted pause flag; `POST
  /api/dayflow/capture/pause` writes that flag into `capture_state` and then
  forwards to the mounted engine, which delivers the pause to the recorder
  immediately (SIGUSR1; see [Native video recording](#native-video-recording-0140)).
  The journal write stays the source of truth, and without a mounted engine the
  journaled flag applies at the next tick. The Journal
  insights view shows it as one compact capture line —
  off, on, paused, or permission needed — with a Pause/Resume button when
  capture is configured on.
- **Not yet — deferred to the next line (owner-gated):** image admission and
  downscaling (pixels need a host attachment peer and the D1/D2/D11 decisions, so
  the model keeps receiving app / window-title / hash metadata), and the
  `source: owned` default flip (Phase 4, D10; a 1.0.0 prerequisite after a real
  week of capture without data loss). Native cards live only in the owned
  backend's timeline, not in the Dayflow backend's; the plan is in
  [NATIVE_PORT.md](NATIVE_PORT.md).
- **Nothing is written by a status read.** With no journal, the status route
  answers zeros and does not create the file; only the pause write and the
  engine open it.

The capture block, shown with the 0.14.0 video additions:

```yaml
    capture:
      enabled: true               # off by default
      intervalSeconds: 45         # 5-600
      idleSeconds: 120            # skip after this much input idle; 0 disables
      maxFramesPerDay: 1200       # hard cap on frames per Dayflow day; does not cap video
      keepFramesDays: 0           # delete a frame after its analysis succeeds; at least one day otherwise
      pauseApps: []               # bundle ids or app-name substrings never captured
      displays: main              # 'main' or 'all'; 0.14.0 records the main display only
      dedupeDistance: 4           # dHash Hamming distance treated as a duplicate (0-16)
      retentionCheckMinutes: 60   # how often the retention sweep runs (5-1440)
      videoEnabled: true          # record mp4 segments beside the frames (0.14.0)
      videoSegmentSeconds: 60     # seconds per segment (10-600)
      videoFps: 2                 # stream frame rate (1-15)
      videoKeepDays: 7            # days a segment is kept; 0 disables automatic deletion (0-90)
```

### Native video recording (0.14.0)

`0.14.0` (cut as `v0.14.0`, the 28th tag and Latest) gives the plugin its own screen
recording — the job the Dayflow app does — without changing the capture or
analysis contract. With `capture.enabled` and `capture.videoEnabled` (default
`true`) on, the composition mounts a **recorder** provider instead of the
one-shot screenshot provider: one long-lived Swift helper owns a single
`SCStream` of the **main display**, appends its samples to an `AVAssetWriter`
**H.264 mp4** that it rolls into segments, and writes the JPEG candidates the
engine stores from that same stream. The helper is embedded in the plugin as
Swift source text and compiled lazily with `swiftc` (cached by source digest)
into a private temporary directory, exactly like the shipped screenshot
helper; the package ships no `.swift` file and installs nothing. Screen
Recording permission is unchanged — the same permission frame capture already
needed covers the stream.

**One stream, two outputs.**

- **Video.** Samples append to an `AVAssetWriterInput`
  (`expectsMediaDataInRealTime = true`). A segment closes at
  `capture.videoSegmentSeconds`, when the privacy gate pauses capture, and at
  shutdown. The open file is hidden while the writer runs and is renamed into
  place only when it completes, so a crashed or in-flight segment is never
  served or counted.
- **Frames.** Every JPEG interval (the reciprocal of `capture.videoFps`, i.e.
  0.5 s at the default 2 fps) a sample becomes a JPEG (quality ≈0.7, width
  capped at 1920) with its 9×8 grayscale dHash, reported to the Node side as a
  `frame` event. Those files are a **transient hand-off queue** in a private
  temporary directory (at most four kept, deleted once read) — they are not the
  stored frames. The engine still writes the one canonical
  `$DSH_HOME/dayflow/frames/<day>/<capturedAt>-….jpg` per kept capture and its
  `screenshots` row, keeping the same tick interval, dedupe, gates,
  `capture.maxFramesPerDay` cap, and retention as before. A deduped or gated
  frame leaves no stored file and no row, so the frames directory does not
  collect orphan helper JPEGs.

**Segments and layout.** A finalized segment is one mp4 in a per-day
directory, named by its epoch-millisecond range:

```text
$DSH_HOME/dayflow/videos/<day>/<startMs>-<endMs>.mp4
```

`<day>` is the Dayflow day (04:00–04:00 local). Directories are `0700` and
files `0600`. The stream is configured at the main display's **point size**, so
a 2× Retina panel records at 1× (2048×1152 for a 4096×2304 display); a width
over 4096 (the H.264 limit) is scaled down evenly. There is **no journal row,
table, or schema change** for video: the time range is in the file name, which
is why a v10 journal is not migrated and why deleting a segment is a plain
file delete.

**Privacy gate, inside the helper.** Video is continuous private screen
content, so the gate that protects it runs where the bytes are produced, once a
second, not only in the Node engine (whose tick can be up to
`capture.intervalSeconds` away):

| Gate | Behavior |
| --- | --- |
| **User pause** (`capture_state.paused`, the panel's Pause/Resume) | No frames and no video; the open segment is finalized at the pause, and resume opens a new one. The panel's pause route writes the journal flag first, then signals the helper (SIGUSR1 pause / SIGUSR2 resume). |
| **Idle** (`capture.idleSeconds`; 0 disables) | Same as pause: the segment ends at the idle threshold instead of recording an empty desk. |
| **Locked screen / display asleep** | Same. The stream may stay up, so a resume costs no re-permission. |
| **`capture.pauseApps`** (exact bundle id, or case-insensitive app-name substring) | No frames and no video while a matching app is frontmost; leaving it opens a new segment. |

A gated span leaves **no file**: the open segment is finalized at the gate and
nothing is written for the paused span, while nothing already written is
deleted (it was legitimate when recorded). The gate runs once a second, so the
honest limitations are: the recording can include up to about one second of
content after a private app becomes frontmost, and the gate is a
**frontmost-app** gate, not per-window redaction — a private window visible
beside an allowed app is still recorded. Pause and resume are delivered as
signals only after the helper has written its first stdout line, which proves
its handlers are installed; a pause requested before then is reconciled when
that line arrives. A paused recorder hands the engine **no frame** at all
(a `no_frame` skip) rather than silently falling back to a screenshot, so a
paused span cannot leak through the frame path.

**Pause, and what a paused span looks like.** The panel's Pause button still
writes the journal first and stays the source of truth; the immediate delivery
is the engine forwarding to the recorder (SIGUSR1), so the open segment is
finalized within about a second instead of at the next engine tick. The helper
keeps the stream running, so resuming (SIGUSR2) needs no new Screen Recording
prompt and opens a fresh segment on the next sample.

**Retention and disk budget.** The engine's existing retention sweep (roughly
every `capture.retentionCheckMinutes`) also walks the videos tree: it deletes
finalized segments older than `capture.videoKeepDays` days (default **7**;
`0` disables automatic video deletion) and hidden in-progress segments a crash
left older than an hour, then removes emptied day directories. A segment is
aged by the start instant in its **file name** (mtime is only the fallback for
a stray file), the sweep's floor is one day so it can never delete today's
recording, and a missing videos directory is a no-op that creates nothing.
Video is never analysed, so the frame rule does **not** apply to it: a profile
whose `keepFramesDays: 0` deletes frames after analysis still keeps its
recordings for the video window. The two passes are independent — a failing
frames walk cannot stop the videos pass or vice versa — and
`capture.maxFramesPerDay` caps frames only, not recording length.

Prototype measurements (macOS 15.1, Swift 6.0.3, mostly static screen at
~2 fps) were **293.9 kbps ≈ 2.2 MB/min ≈ 132 MB/h** for a 1280×800 stream.
The working range is **2–5 MB/min typical, up to ~10 MB/min under heavy
motion** — roughly **1–2.5 GB for an 8-hour day** at the typical range and
**≈7–18 GB over the default 7-day window**, with a larger logical display and
heavy motion going higher. The levers are `videoFps: 1`,
`videoSegmentSeconds`, `videoKeepDays`, and the Storage block's manual cleanup.

**Failure ladder.** A broken recorder must never cost the frames analysis
depends on:

| Failure | Behavior |
| --- | --- |
| Not macOS, no Swift toolchain, or the helper fails to compile | The provider records video as unavailable and falls back to the shipped screenshot provider: frames only, as before. |
| The helper cannot spawn, or it exits unexpectedly | Following ticks use the screenshot provider; the reason is kept in the recorder's logs and diagnostics. |
| Screen Recording permission denied/unknown | Unchanged: nothing is captured, and the panel's permission card links to the system pane. |
| The stream stops on its own | The helper finishes the open segment and restarts the stream after a short backoff; a failed restart reports the reason. |
| A tick has no frame (gate closed, cold start) | `no_frame` is a **skip**, not an error. |
| A segment's writer fails (or the disk fills) | That segment reports `write_failed` and is dropped; recording continues with the next segment, and frames/analysis are unaffected. |
| The host exits or reloads | `dispose()` sends SIGTERM, the helper finalizes its open segment and exits, and a hidden temporary left by a crash is swept after an hour. The videos directory is not left growing unseen. |

**Limits, stated plainly.**

- **Main display only.** `0.14.0` records the main display. `capture.displays`
  stays accepted (`main`/`all`), but the recorder — and its frames — use the
  main display in this line; `all` does not yet record a multi-display
  composite.
- **Video is not analysis.** No frame, clip, or byte is sent to a model; the
  analysis request is the same text-only app / window-title / hash metadata as
  before, and D11 (image admission) remains untouched.
- **Recording follows capture.** Capture off means video off; `videoEnabled:
  false` on a capture-on profile keeps exactly the frames-only path.
  `videoKeepDays: 0` means "never delete automatically", not "delete now" —
  the manual cleanup is in the panel's Storage block.

**Where it shows up.** The day card's **Quick look** plays the plugin's own
recording first on an owned profile (falling back to the app's imported clips
on a Dayflow profile, and to frames when there is no video), the insights
view's **Storage** block counts the recordings and offers a confirmed cleanup
per root, and the **Settings** view's Capture group has a **Video** sub-block
with the four keys. The quick-look route serves these files under the additive
`kind=native_video`; the app's `recordings` directory keeps its shipped
read-only `kind=video`. Details are in [PANEL.md](PANEL.md#quick-look) and
[CONFIGURATION.md](CONFIGURATION.md#native-capture-configuration).

The engine's local smoke script is `scripts/native-engine-smoke.mjs`; run
`npm run native:engine-smoke` (or `node scripts/native-engine-smoke.mjs` after a
build). It creates a temporary journal and frames directory, drives the engine
against the real screen provider a few times, prints each capture outcome, then
removes everything — it never touches `$DSH_HOME/dayflow`. The provider-only
smoke stays available as `npm run native:smoke` (permission, three frames,
dimensions/app/idle; writes nothing). Both scripts drive the shipped screenshot
provider, not the 0.14.0 recorder: the recorder's Node half is covered by
`tests/recorder.test.ts` and the video sweep by the engine suite, while a real
recording is verified by enabling capture and checking
`$DSH_HOME/dayflow/videos/<day>/<startMs>-<endMs>.mp4` (and playing the card in
Quick look). The full plan — consent model, schema, phases, and acceptance
criteria — is in [`NATIVE_PORT.md`](NATIVE_PORT.md).
