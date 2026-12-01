# Patch plan: the 0.14.x line — native video recording (ScreenCaptureKit + AVAssetWriter), frames from the same stream, video storage, and a video-first quick look

> Status: **cut — `v0.14.0` is the 28th tag, the 28th GitHub Release, and
> Latest since 2026-12-01.** Package version **0.14.0**; release commit
> **`73822cc`** (`chore(release): 0.14.0`); annotated tag **`v0.14.0`** (tag
> object **`e27694e8a92a5d9ed893943b80039785cdc388ba`** → `73822cc`); GitHub
> Release **Latest**; the trail is **28 tags / 28 GitHub Releases**, with
> `v0.13.0` (27th, cut 2026-12-01) the **previous tag**. The tagged tree
> re-measures **853/853** tests (6.28 s, 2026-12-01), **28** unique panel paths /
> **29** method entries (13 `GET` + 16 `POST`), schema **v10**, **5 / 23 / 8**
> commands/tools/skills, and one panel entry with **four** views; `typecheck`,
> `build`, and `check:package` are green (`check-package: ok · 175 files ·
> 2.91 MB packed`), CI is green on `main` and on the tag, the tree is clean, and
> npm still answers **404** for `dsh-plugin-dayflow`. The cut carries the whole
> line: the **recorder commit `a8d92dc`** (the Swift helper, the Node provider,
> the engine's `no_frame` skip, the recorder suite — **817 tests** there) and the
> **panel commit `ee75d2e`** (the fourth `capture.videoKeepDays` key, the
> pause→helper signal channel, the video retention sweep, the `videos` storage
> read/prune target, the native-first quick look, the Settings model's four
> fields **and the view's four form fields / Storage videos block / quick-look
> source caption**) — **853/853** tests at the cut (799 on `v0.13.0` → 817 →
> **853**). The cut's docs round (`73822cc`) carries the version bump and the
> CHANGELOG, README, NATIVE_CAPTURE, CONFIGURATION, PANEL, ARCHITECTURE,
> RUNBOOK, MIGRATION, and REAL_WEEK updates; **the release commit and tag object
> are recorded above, not pre-written**. **After the cut the owner's real week
> runs on the tagged `v0.14.0` tree** — the earlier `v0.12.0` and `v0.13.0`
> assignments were superseded before any week ran — and **`v1.0.0` is planned
> as the 29th tag** (**30th** if a blocking finding during the week forces
> **`v0.14.1`**, the 29th). **No future tag is pre-written:** `v0.14.1` is only
> the blocking contingency and `v1.0.0` is the planned release after the week.
> The npm candidate is **`0.14.0`** and the publish is still the owner's
> separate step (**P1**/**P2** missing; nothing is published).
>
> **The owner's requirement, in one sentence: the replacement must record
> video.** The Dayflow app records short screen clips and its review plays
> them; the replacement could show the app's imported clips and its own JPEG
> frames (quick look, `v0.13.0`) but it recorded **no video of its own**, so an
> owned-journal profile whose Dayflow app is gone had nothing to look back at but
> stills. This line gives the plugin its **own** continuous recording —
> **ScreenCaptureKit `SCStream` → `AVAssetWriter` H.264 mp4**, cut into segments
> — and, because video capture already needs a stream that runs continuously,
> the **frames analysis uses come out of that same stream**. It also adds the
> **video storage read/cleanup** the app has, exposes the four config keys in
> the Settings model and the Settings view's capture block (the backend model
> and the view's form fields), and makes the day
> card's **Quick look play the plugin's own video first**.
>
> **The pre-line tree was the tagged `v0.13.0`:** **799/799** tests, **28**
> unique panel paths / **29** method entries (**13** `GET` + **16** `POST`),
> schema **v10**, **5** slash commands, **23** tools, **8** skills, one panel
> entry with **four** views; `typecheck`, `build`, and `check:package` green
> (`check-package: ok · 170 files · 2.84 MB packed`). Re-measured for this plan
> on the pre-line working tree at HEAD `ad1013b` (2026-12-01): `npm test` →
> **799 tests, 799 pass, 0 fail** (4.85 s). The line adds **no schema version,
> no route path, no method entry, no tool, command, skill, or view**; it adds
> **four config keys**, a Swift recorder helper and provider, additive wire
> fields, the `videos` storage read/prune target, the native-first quick look,
> and the client and Settings surfaces below. **The tagged `v0.14.0` tree
> re-measures 853/853 tests** (6.28 s, 2026-12-01; the recorder commit measured
> 817 and the panel round/cut 853) with the same **28 / 29** route inventory,
> schema **v10**, and **5 / 23 / 8** commands/tools/skills.
>
> **Feasibility is measured, not assumed.** The prototype
> (`/tmp/scktest`, outside the repository and not committed) compiled a Swift
> `ScreenCaptureKit` + `AVAssetWriter` recorder with `swiftc` on **macOS 15.1
> (24B83, arm64, Swift 6.0.3)** and recorded a real 5-second clip:
> `ffprobe` reports **h264, 1280×800, 5.116667 s, 11 frames, 187,971 bytes,
> 293,896 bps**; a frame extracted from the file is real screen content, not a
> blank frame. That is ≈**36.7 KB/s ≈ 2.2 MB/min ≈ 132 MB/h** at the
> prototype's ~2 fps of a mostly static screen. The prototype proves the Swift
> API path only; it has no rolling segments, no gate, and no JPEG handoff — the
> line's work is those, not the capture primitive.
>
> **The tag is cut, and no future tag is pre-written.** `v0.14.0` is the
> tagged, released 28th; `v0.14.1` is only the blocking contingency (or the
> de-scope valve, §7); `v1.0.0` stays the planned release after the week. The
> npm candidate is **`0.14.0`** and the publish is still the owner's separate
> step (**P1**/**P2** missing; nothing is published).

## 1. Why this line exists

The owner's goal is **"装上即取代 Dayflow app"** — *installed, it replaces the
Dayflow app* — and the replacement has been the cutover line's claim since
`v0.11.0`: installed, it owns the journal, imports the app's history once, and
does the app's daily acts in its own panel. `v0.12.0` added the panel entries
(goal, Settings, card review/edit, storage) and `v0.13.0` added the read-only
media look-back. Read against the app it replaces, one gap stayed open:

- **The app records video; the replacement recorded only stills.** Its review
  plays a card's own clip. The plugin's native capture takes one JPEG per
  `capture.intervalSeconds` (`screencapture`/`CGWindowListCreateImage`) — enough
  for analysis, but there is no continuous record to look back at. On an owned
  profile with the app removed, quick look had only frames to show.
- **The frame path is a screenshot loop, not a stream.** A new frame costs a
  process spawn and a full capture each tick; there is no shared stream to draw
  video and frames from. Once a recording stream exists, the frame the analysis
  pipeline wants is a banked sample of it, not a separate screenshot.
- **Storage management counted only frames.** `v0.12.0`'s storage read/prune
  walks `<journal dir>/frames`; a video directory would grow unseen and
  unbounded unless the same surface learns to count and clean it.

This is **replacement parity, not image admission.** The video is recorded
locally, kept locally, played locally to the user, and **never sent to a
model**: analysis stays **text-only** (frontmost app, window title, frame hash),
no `includeImages` key, attachment peer, or `privacy_apps` list is added, and
**D11's image line keeps its own unopened slot** — the `0.14.x` number is not a
reservation for it. What is new is that the plugin records its own screen the
way the app it replaces does, and can show that recording back.

Two design consequences follow, and they shape every section below:

1. **One stream, two outputs.** The Swift helper owns the `SCStream`, appends
   samples to an `AVAssetWriter` mp4 and writes JPEG keyframes for the capture
   engine — so a profile that records video does not also spawn a screenshot
   process per tick. The shipped screenshot provider stays as the fallback when
   the helper cannot run (no Swift toolchain, permission denied, stream
   failure), so a video failure never costs the frames analysis depends on.
2. **The privacy gate must run where the bytes are produced.** Video is
   continuous private screen content. The pause switch, idle, lock/sleep, and
   `capture.pauseApps` are enforced **inside the Swift helper**, once a second,
   so a gated moment does not reach the writer's segment — not only in the Node
   engine, where the next tick could be 45 seconds away (§2.6).

## 2. The line at patch level

### 2.1 Summary

| Patch | Theme | Surface | Route delta | Schema | Tag |
| --- | --- | --- | --- | --- | --- |
| 0.14.0 | **Native video recording** — ScreenCaptureKit/AVAssetWriter H.264 mp4 segments plus the JPEG keyframes the capture engine stores, from one continuous stream; a Swift-side privacy gate; video storage and retention; a video-first quick look | one recorder helper + provider, four config keys, the Settings model's four fields and the view's four form fields, a videos block in storage, a native-video source in quick look; **no new view, entry point, tool, command, skill, or route path** | **no new path and no new method**: `GET /api/dayflow/media` gains one additive `kind=native_video` value; the card-media, capture-status, storage, and settings payloads gain additive fields — 28 / **29** unchanged | **v10 unchanged** (no table, no column, no row for video; segment times live in the file name) | `v0.14.0` — **cut 2026-12-01**, the **28th** tag and GitHub Release **Latest** (release commit `73822cc`, tag object `e27694e`); package 0.14.0 |
| (real week on the `0.14.x` tree) | **Real-capture validation**, now including video: the owner's real week on the tagged `v0.14.0` tree — installed profile, migration, seven days of capture + text-only analysis, restarts, quick look playing the plugin's own recording, storage numbers, no data loss | Native port Phase 4 acceptance / 1.0.0 prerequisite | **not a tag of its own** — runs on the tagged `v0.14.0` tree; its summary row also fills [`CUTOVER_REHEARSAL.md`](CUTOVER_REHEARSAL.md)'s real-profile row, and [`REAL_WEEK.md`](REAL_WEEK.md) is the owner-facing manual | — | — |
| 1.0.0 | Replacement release: the installed plugin owns the journal **and** records its own video, with honest text-only / capture-opt-in / explicit one-click-migration copy; a release commit only (no functional diff from `v0.14.0`), npm publication only as a separate owner-confirmed step | The owner's replacement goal | — | — | `v1.0.0` — planned **29th**, after the week's 7 PASS days (**30th** if a blocking finding forces `v0.14.1`, the 29th); not cut (the 28th is the cut `v0.14.0`) |

### 2.2 The Swift recorder helper (`src/capture/recorder-source.ts`, new)

One embedded Swift source string, compiled lazily by the Node provider (§2.3)
with `xcrun swiftc` into a private directory, exactly as the shipped capture
helper is (`src/capture/provider.ts`). It is one **long-lived child process**,
not a per-tick tool:

- **One continuous stream.** Resolve the main display through
  `SCShareableContent`, build an `SCContentFilter(display:excludingWindows:)`,
  configure `SCStreamConfiguration` at the display's **point size** (a 2× panel
  records at 1×, e.g. 2048×1152 for a 4096×2304 panel), `showsCursor: true`, and
  attach it to an `SCStreamOutput`.
- **Video.** Samples append to an `AVAssetWriter` H.264 mp4
  (`AVAssetWriterInput`, `expectsMediaDataInRealTime = true`). A segment closes
  at `videoSegmentSeconds`, at a gate pause, and at shutdown. A segment is
  written under a hidden temporary name and **renamed into place only when the
  writer completes**, so an in-progress or crashed segment is never served or
  counted: `<videos-dir>/<day>/<startMs>-<endMs>.mp4`, file mode `0600`,
  directory `0700`, day = the Dayflow day (04:00–04:00 local,
  `dayWindowContaining`'s boundary). H.264's 4096-pixel width limit is enforced
  by scaling a wider display down evenly.
- **Frames from the same stream.** Every **frame interval** (default `1 / fps`,
  i.e. 0.5 s at the default 2 fps) a sample is converted to JPEG (quality ≈0.7,
  width capped at 1920), its **9×8 grayscale dHash** is computed with the same
  rule as `dhashFromGray9x8`, and it is written to the provider's **transient
  frames directory**
  (`<tmp>/dayflow-recorder-frames-<pid>-<suffix>/<day>/<capturedAtMs>-<dhash>.jpg`);
  the helper reports the path, the capture instant in epoch milliseconds, the
  pixel size, and the hash in a `frame` event. The transient directory is the
  JPEG hand-off queue, **not** the engine's stored frames: the provider keeps at
  most four queued frames, hands the engine the next one, and deletes each file
  once its bytes are read (§2.4), so the engine still writes the one canonical
  frame per kept capture. A video-enabled profile needs no second capture
  primitive.
- **JSON lines on stdout, one object per line.** Events: `state` (locked,
  display asleep, idle seconds, frontmost app bundle id/name/window title,
  recording, `userPaused`, gate reason — emitted once a second), `frame` (path,
  `capturedAt`, width, height, `hash`), `segment` (path, `startAt`, `endAt`,
  bytes), and `error` with a stable code (`permission_denied`, `capture_failed`,
  `write_failed`, `stream_stopped`) plus a readable message. The helper writes
  nothing on stderr except diagnostics the provider logs.
- **Arguments:** `--frames-dir`, `--videos-dir`, `--segment-seconds`,
  `--frame-interval`, `--fps`, `--idle-seconds` (0 disables the idle gate),
  `--pause-apps` (comma-separated bundle ids or display-name substrings).
- **Pause channel.** The user's pause switch arrives out of band as a signal —
  **SIGUSR1 pauses** (finalizing the open segment and stopping the keyframe
  writer, so the paused span produces no file) and **SIGUSR2 resumes** (the next
  sample opens a new segment). The helper ignores the default action for both
  signals and handles them on its own queue, so a pause takes effect immediately
  rather than at the next one-second gate tick; the provider sends a signal only
  once the helper's first stdout line proves the handlers are installed, and
  reconciles a pause requested before then (§2.3).
- **Exit.** SIGTERM/SIGINT finish the open segment, flush a final `state`, and
  exit 0; the provider's `dispose()` is the only normal termination path, and a
  signal-ignoring child that misses the deadline is killed after a grace period.

The helper is deliberately **the only place that knows ScreenCaptureKit**: the
Node side never calls it directly, and the Swift text is embedded the way the
shipped helper is, so the package ships no `.swift` file and installs nothing.
The helper never writes to the journal, the profile, or the app's directories.

### 2.3 The recorder provider (`src/capture/recorder.ts`, new)

`createRecorderCaptureProvider(options)` implements the **shipped
`CaptureProvider` interface unchanged** (`permission`, `capture`, `state`,
`name`), plus a `dispose()` the composition calls. That is the line's seam: the
engine, the dedupe, the gates, and the journal writes around a frame are not
rewritten.

- **Compile once, lazily, cached.** The same `swiftc`/cache approach as the
  shipped helper (a shared compile helper may be exported from
  `src/capture/provider.ts` or mirrored; the line does not fork the logic). A
  failed compile is **not fatal**: the provider returns the shipped
  `createNativeCaptureProvider()` instead and records that video is unavailable
  (§2.10).
- **Frames as a queue.** Parse stdout line by line, keep the latest `state` and
  a bounded FIFO of unclaimed `frame` events (at most **four** retained, oldest
  dropped), so the frame the engine gets is at most a couple of seconds old
  rather than a stale backlog. `capture()` takes the next frame,
  reads its JPEG bytes, deletes that transient file, and returns the
  `CaptureFrame` shape
  (jpeg/width/height/capturedAt/hash/app/idleSeconds); an empty queue waits up
  to **two frame intervals**, then answers `CaptureError('no_frame')`. `state()`
  returns the latest helper state; `permission()` reuses the shipped probe.
  `dispose()` removes the transient frames directory with the helper.
- **Segments are events, not writes.** A `segment` event is a callback the
  composition may log (bytes, span); the provider never writes a row, a file,
  or the journal for video — the segment already exists on disk.
- **The user's pause reaches the helper.** The gate in §2.6 covers idle, lock,
  sleep, and paused apps in-process; the **global pause flag is the Node side's
  to deliver**, and the shipped implementation is the **SIGUSR1/SIGUSR2 signal
  channel**: the provider exposes `pause()`/`resume()`, sends SIGUSR1 only once
  the helper's first stdout line proves its handlers are live (a pause requested
  before then is reconciled when the helper becomes ready), and drops every
  queued hand-off frame so a paused span cannot reach the engine. The panel's
  pause route writes `capture_state` first and then calls the composition's
  `capturePause` hook, which forwards to the mounted engine's `pause()`/
  `resume()` — the journal write stays the source of truth, and without a
  mounted engine the journaled pause still applies at the next tick.
  `dispose()` terminates the helper.
- **Failure is a state, not an exception.** Spawn failure, a helper exit, a
  `write_failed`, or a missing frame all leave `capture()` working off the
  fallback provider on the next tick, with the reason kept for the status read.

### 2.4 Frames from the stream, and the engine wiring

- **`src/index.ts`** chooses the provider: native capture enabled **and**
  `capture.videoEnabled` → the recorder provider; otherwise the shipped
  provider. The panel's permission probe keeps using the shipped provider (it
  must work even when the recorder is unavailable), the composition owns the
  recorder's `dispose()` on teardown, and the panel's pause route reaches the
  mounted engine through a `capturePause` hook that forwards pause/resume to the
  recorder (the journaled flag is written first and stays the source of truth).
- **`src/capture/engine.ts`** gains one outcome: a `CaptureError` with code
  **`no_frame`** is a **skip**, not an error — the stream produced nothing this
  tick (a gate pause, a display asleep between ticks, a startup warm-up). Every
  other gate, the dedupe (dHash first, SHA-256 when a provider has no hash), the
  frames file naming, the `screenshots` row, `capture_state`, and the retention
  sweep stay exactly as shipped, and the engine forwards a pause/resume to the
  provider immediately (`pause()`/`resume()`), so a long-lived recorder
  finalizes its segment now rather than at the next tick. **The engine's
  semantic surface does not move**; that is what keeps the shipped suite
  meaningful.
- **One stored file per kept frame.** The helper's JPEG is the source of the
  frame's bytes, not the stored frame: the provider reads and removes the
  helper's copy before returning, and the engine writes the shipped
  `<capturedAt>-….jpg` and its row only for a kept frame. The engine still
  captures at most one frame per `capture.intervalSeconds` tick — what the
  stream changes is that the frame is a recent sample and costs no separate
  screenshot process. A deduped frame leaves no file and no row, and the frames
  directory never accumulates orphan JPEGs the storage read would count (§10
  P2). Acceptance asserts **files-on-disk == rows-with-files** after a session.

### 2.5 Segments, layout, retention

- **Layout:** `<journal dir>/videos/<day>/<startMs>-<endMs>.mp4` — beside
  `frames/`, so the writer and the readers share one resolver:
  `src/paths.ts` gains **`defaultVideosDirectory(journalPath)`**
  (`join(dirname(journalPath), 'videos')`).
- **No journal row, no table, no schema change.** The segment's time range is
  **in its file name** — two 13-digit epoch-millisecond integers — so quick look
  matches a card's `[start_ts, end_ts]` without a row and without a migration.
  The journal stays **schema v10**; a v10 journal opened by the new build is not
  migrated.
- **Only finalized files exist.** A hidden temporary segment is renamed on
  writer completion; the readers accept only a name matching
  `^\d{13}-\d{13}\.mp4$`, so a crashed or in-flight segment is never matched,
  served, or counted.
- **Retention is enforced by the engine's existing sweep.** The sweep that
  already walks frames also walks videos and deletes segments older than
  **`capture.videoKeepDays` days** — the fourth key, default **7**, range
  **0–90**, where **0 disables automatic video deletion** — and hidden temporary
  segments older than 1 hour, then removes emptied day directories. The sweep's
  own **floor is 1 day**, so a cleanup can never delete today's recording
  (`max(videoKeepDays, 1)`); a segment is aged by the start instant in its own
  file name. A missing videos directory is a no-op; the sweep creates nothing.
  **Video is not analysed**, so the frame rule (`max(capture.keepFramesDays, 1)`
  days, and delete-on-success when `keepFramesDays: 0`) does **not** apply to
  it — a profile that deletes frames after analysis still keeps its recording
  for the video retention window. Retention is independent of the frame sweep:
  a failed frames walk cannot stop the videos pass and vice versa.
- **Disk truth, honestly stated.** The measured 293.9 kbps at ~2 fps of a
  mostly static screen is ~2.2 MB/min / ~132 MB/h; a busy screen and a larger
  logical display are several times that. The plan's working range is
  **2–5 MB/min typical, up to ~10 MB/min under heavy motion**, i.e. **≈1–2.5 GB
  for an 8-hour day** and **≈7–18 GB at the default 7-day window** in the worst
  case. The real week measures the actual day (§5.10); the first levers are
  `videoFps: 1`, `videoKeepDays`, a narrower segment window, and the storage
  page's delete.
- **The day frame cap is a frame cap.** `capture.maxFramesPerDay` continues to
  stop **frame capture** for the rest of the Dayflow day and, in 0.14.0, **does
  not stop video** — video is never analysed, so tying it to the analysis
  evidence cap would stop the look-back mid-afternoon while the cap's purpose
  (bound analysis spend) is already met. The relationship is documented, the
  storage page shows the video bytes, and `videoEnabled: false` is the switch
  for a profile that wants no video at all (§10 P3).

### 2.6 The privacy gate (Swift side, once a second)

Video is the most revealing artifact this plugin has ever produced: it captures
whatever was on screen continuously, including windows the user did not mark
private. The gate is therefore the line's hard rule and it lives **inside the
helper**, next to the writer:

| Gate | Where it is enforced | Behavior |
| --- | --- | --- |
| **User pause** (`capture_state.paused`, the panel's Pause/Resume) | Swift gate, fed by the Node side as **SIGUSR1 pause / SIGUSR2 resume** (§2.3) | No frames, no video; the open segment is finalized **at the pause**, and resume starts a new segment |
| **Idle** (no input for `capture.idleSeconds`; 0 disables) | Swift gate | Same as pause; a segment ends at the idle threshold instead of recording an empty desk |
| **Locked screen / sleeping display** | Swift gate (`CGSession` / display state) | Same; the stream may stay up so a resume costs no re-permission |
| **`capture.pauseApps`** (bundle id exact, or case-insensitive display-name substring — the shipped matcher's rule) | Swift gate on the frontmost app | No frames or video while a matching app is frontmost; leaving it opens a new segment |

- **The frames keep the shipped behavior.** The engine's own order (pause →
  locked/asleep → day cap → capture → idle → paused app → dedupe → store) is
  unchanged, so a frame the engine drops is still dropped for the shipped
  reason; the helper's gate is the extra layer that stops the **writer** and the
  **keyframe JPEGs** in between Node ticks.
- **Latency and honesty.** The gate is evaluated once a second, so a gated
  moment can be missing from the recording at worst one second late — far better
  than the 45-second tick, but not zero. The docs state it: the recording can
  include up to ~1 s of content after a private app becomes frontmost, and it
  can include a private window that was visible next to an allowed frontmost app
  (the gate is a frontmost-app gate, not per-window redaction). This is the same
  honest limitation the frame line and §3.6 of the roadmap carry, in the
  place where it matters most.
- **Paused spans leave no file.** A pause finalizes the open segment; nothing is
  written for the gated span; nothing already written is deleted (it was
  legitimate when written).
- **Nothing about the gate is persisted in a new key.** The pause flag and the
  paused-app list are the shipped ones; the helper reads the flag from the Node
  side and matches apps with the shipped rule.

### 2.7 Config and the Settings view

Four keys, all under `capture`, all defaulted so an existing profile keeps
working:

| Key | Type / range | Default | Meaning |
| --- | --- | --- | --- |
| `capture.videoEnabled` | boolean | **`true`** (video runs whenever capture runs; capture off means no video either way) | Record video at all. `false` keeps exactly today's capture path (the shipped screenshot provider, frames only) — the one-key rollback lever |
| `capture.videoSegmentSeconds` | integer, **10–600** | **60** | Length of one mp4 segment before it is finalized and a new one opens |
| `capture.videoFps` | integer, **1–15** | **2** | Stream frame rate for the video (and the ceiling for keyframe cadence) |
| `capture.videoKeepDays` | integer, **0–90** | **7** | Days a finalized segment is kept by the engine's video sweep; **0 disables automatic video deletion**. The sweep's own floor is 1 day, so today's recording is never deleted |

- **Resolution and validation** follow the shipped `resolveInteger`/boolean
  rules in `src/config.ts`: defaults materialize, out-of-range and wrong-type
  values are rejected by the profile schema and by the settings write, and the
  resolved block is what every reader sees.
- **The Settings model round-trips the four fields** in the existing capture
  block: the panel wire uses **snake_case** (`video_enabled`,
  `video_segment_seconds`, `video_fps`, `video_keep_days`) while the profile
  keeps its documented **camelCase** raw keys, and the settings merge maps only
  those four. A partial save touches only the named fields, a profile edited
  only by hand reads as before, and the model shows the resolved values
  (defaults when the profile does not name them). **The client form's four
  fields landed with the panel round** (`ee75d2e`) — the backend model, its
  validation/merge, and the view's four fields are in the tagged `v0.14.0`
  tree.
- **The Settings view exposes them** in the existing capture block (the
  `v0.12.1` view, no new view): a boolean and three number fields with the
  ranges above, bilingual copy, a partial-save that touches only changed fields,
  and the same "a saved profile restarts the plugin" behavior the view already
  has.
- **`capture.displays` is honest about video:** 0.14.0 records the **main**
  display in video; `all` keeps its shipped frame behavior but does not promise
  a multi-display video composite (the helper is single-display in this line).
  The docs say so rather than implying parity that is not there.
- **No privacy default moves below opt-in:** capture stays `false` by default
  and `analysis.consent` stays `none`. The one thing a capture-enabled profile
  sees after upgrading is that its capture now records video too — the release
  note, the Settings form, and the capture status line say so, and the switch is
  one key. (The owner asked for video recording; §8 R2 records the trade.)

### 2.8 Video storage read and cleanup (`src/storage.ts`, additive)

- **The read grows a `videos` block** beside the shipped `frames` block:
  the videos directory (absolute), whether it exists, files, bytes, day
  directories, oldest/newest segment, and `retention.video_keep_days` (the
  resolved fourth key), read-only and lazy like today's storage read. A missing
  directory reads zeros and creates nothing.
- **The prune gains an additive target.** `POST /api/dayflow/storage/prune`
  keeps its `mode: 'retention' | 'all'` and `confirm: true`, and gains an
  optional **`target?: 'frames' | 'videos' | 'all'` defaulting to `'frames'`** —
  so the shipped callers and their semantics do not change, `videos` deletes
  only finalized segments under the videos root (never frames, never a journal
  row), and `all` runs both roots in one confirmed request. The answer gains
  `removed.videos` / `kept.videos` blocks and `removed_video_days` additively;
  the shipped totals stay.
- **Containment is the same two checks** as the frames prune (lexical and real
  path) against the videos root; a symlink or `..` cannot escape, emptied day
  directories are removed, and the **Dayflow app's recordings directory is never
  touched** — it stays read-only to this plugin.
- **The panel shows the videos block** in the existing Storage section, with a
  second confirmed cleanup ("Delete old recordings" / "Delete all recordings")
  and the same "cannot be undone" copy. No new route, no new view.
- **No journal rows are cleared for video** — video has no rows by design; the
  prune's frame-row bookkeeping stays the frame path's.

### 2.9 Quick look: native video first (`src/media.ts`, `src/card-media.ts`, client)

- **`src/media.ts` gains a third class.** `kind=native_video` reads the plugin's
  `<journal dir>/videos` root, with the same suffix rule (`.mp4`), the same two
  containment checks, the same `200`/`206`/`416` Range behavior, and the same
  `private, no-store` headers. `kind=video` keeps meaning the app's recordings
  and `kind=frame` the frames — **no shipped meaning changes**.
- **`src/card-media.ts` classifies the plugin's own recording beside the app's.**
  After the shipped screenshots classification, it lists the finalized segments
  in the day directories covering the card's range and keeps those whose
  `[startMs, endMs]` overlaps the card's `[start_ts, end_ts]` (half-open, so
  adjacent segments do not count). The answer's order is
  **native video → imported app clips → frames → none**, with one profile
  nuance: an **owned** profile prefers the plugin's native recording and falls
  back to the app's imported clips, while a **Dayflow** profile prefers the
  imported clips (the card came from the app) and falls back to native. The
  first class with any playable file wins and only its files are returned (the
  two sources are never mixed in one answer), so every URL in one answer plays
  the same way. Native segments carry a same-origin URL under the media route,
  the segment start as `captured_at`, and the file size; the wire shape stays
  the shipped `kind: 'video' | 'frames' | 'none'` with `segments` — an additive
  `source: 'native' | 'dayflow'` on each segment lets the overlay caption say
  which.
- **The overlay (client) plays it unchanged in shape:** the shipped `<video>`
  walking the card's segments in order receives native-video URLs too; the
  caption names the source, a card with no video still falls back to the frames
  slideshow as shipped, and a failed clip keeps the shipped Retry. The overlay
  still fetches only when it opens, aborts when it closes, and never builds a
  media path. The **source caption landed with the panel round** (`ee75d2e`):
  the answer carries `source` and the overlay captions it, and an older client
  that ignores it still plays the URL.
- **Why native-first on an owned profile:** the plugin's own recording is the
  record of *this* card under *this* replacement; imported app clips are the
  app's older data. A profile that never enabled capture answers exactly as
  `v0.13.0` did.

### 2.10 Failure ladder and fallback

The line must never make capture worse on the release that gates 1.0.0:

| Failure | Behavior |
| --- | --- |
| No Swift toolchain / the helper fails to compile | Video state **`unavailable`** with the reason; frames continue on the shipped screenshot provider; capture status says so |
| Screen Recording permission denied/unknown | Shipped behavior: no capture; the permission card and its **Open System Settings** link are the path (video adds nothing new here) |
| `SCShareableContent`/stream start fails | The helper retries; Node keeps the fallback provider for the affected ticks; a repeated failure is `failed` with the reason surfaced |
| The helper exits or is killed | Every queued frame still works; following ticks use the fallback provider; a bounded restart (3 attempts / 10 min) then stops until the plugin restarts |
| A tick's `capture()` has no frame | `no_frame` **skip**, not an error — the stream was gated or warming up |
| Writer error / disk full | `write_failed` for that segment only; recording continues on the next segment; frame capture and analysis are unaffected |
| Crash mid-segment | The hidden temporary file is never served or counted; the sweep removes it after 1 hour; at most one segment's content is lost |
| Host exits | `dispose()` finalizes the segment and terminates the helper; a missed helper exits on its own deadline (no orphan keeps recording) |
| Videos directory unwritable | Video state `failed` with the reason, frames continue; storage reads zeros for a missing directory |

### 2.11 Tests (measured on the tagged tree)

The new logic is deliberately Node-side and injectable, so the Swift helper is
exercised by a real smoke plus a fake-stdio contract — not by the unit suite:

- **`tests/recorder.test.ts` (new)** — fake compile/spawn: JSON-line parsing
  across chunk boundaries, frame queue order and `capturedAt`, `no_frame` after
  two intervals, `state()` adoption, the `segment` event callback, `pause()`/
  `resume()` **SIGUSR1/SIGUSR2** delivery (before and after the helper becomes
  ready), `dispose()` signals once and kills after the grace period, compile
  failure → fallback provider, helper exit → fallback, restart bound, permission
  delegation.
- **The video sweep and the fourth key live in the shipped engine/config
  suites** — a segment is aged by the start instant in its file name (not its
  mtime), the one-hour temporary sweep, `videoKeepDays: 0` disabling only the
  video pass, a missing videos directory as a creating-nothing no-op, and the
  0–90 range and default 7 in the config suite.
- **Extensions to the shipped suites** — engine `no_frame` skip, pause/resume
  delivery once per transition, and recorder lifecycle; storage videos
  read/prune/target (`frames` | `videos` | `all`)/containment; card-media
  native-first priority and the profile-order fallback; media `native_video`
  kind and Range/containment; settings model round-trip for the four keys; panel
  additive capture/storage fields.
- **Measured:** **853/853 tests pass** on the tagged `v0.14.0` tree (6.28 s,
  2026-12-01) — **799** on the tagged `v0.13.0`, **817** on the recorder
  commit, and **853** at the cut (**+54** on the line, including the panel
  round's form/storage/overlay cases). No acceptance item depends on the exact
  number.
- **Route inventory stays 28 unique paths / 29 method entries** (13 `GET` + 16
  `POST`); schema **v10**; **5/23/8** commands/tools/skills; one panel entry
  with **four** views.

## 3. Schema, storage, and what does not migrate

- **The owned journal stays schema v10.** No table, column, index, or row is
  added for video; a v10 journal opened by the new build is not migrated, and a
  recording session writes only the shipped `screenshots` rows and
  `capture_state` keys it already writes.
- **Segment ranges are file-name data,** not database data: `startMs` and
  `endMs` in `<day>/<startMs>-<endMs>.mp4`. Deleting a segment is a plain file
  delete; there is no row to orphan and no migration to unwind.
- **The Dayflow app's files are untouched.** Its database is never imported by
  this line, its `recordings` directory is never written, moved, or deleted, and
  the plugin's prune walks only its own `frames`/`videos` roots.
- **No migration of imported app clips into the plugin's videos directory.** The
  app's clips are played in place, read-only, as `v0.13.0` shipped; the two
  sources are distinguished by `source`/`kind`, never merged on disk.

## 4. Privacy and safety model

1. **Local only.** Recording stays on this Mac; no module on the line makes a
   network call, adds an upload, or puts a path or a byte into an analysis
   request. Analysis stays text-only; **D11 is not reopened**.
2. **Gate where the bytes are made.** Pause, idle, lock/sleep, and paused apps
   are enforced in the Swift helper once a second (§2.6), so the writer and the
   keyframe JPEGs stop even between Node ticks.
3. **Paused means no new file.** A gated span finalizes the open segment and
   writes no frame; nothing already written is deleted.
4. **Permissions and modes.** Frames and videos directories `0700`; files
   `0600`; the helper binaries compile into the shipped private temp location;
   the videos root is served only same-origin, only through the contained media
   route, with `private, no-store`.
5. **Bounded retention.** A `capture.videoKeepDays` window (default **7** days,
   range 0–90, **0 disables** automatic deletion, and the sweep's own floor is
   1 day), a one-hour temp-file sweep, and the confirmed storage delete; no
   unbounded growth after a forgotten profile.
6. **Read-only where it is not the plugin's.** The app's recordings and database
   stay read-only; the prune's containment cannot leave the plugin's roots.
7. **The honest limitation is documented, not implied:** the recording can
   include up to ~1 s after a private app becomes frontmost and can include a
   private window visible beside an allowed app; the gate is a frontmost-app
   gate, not per-window redaction. The docs say this next to the switch.
8. **No new privacy default.** Capture and analysis stay off/`none` by default;
   a capture-enabled profile records video after upgrading unless it sets
   `videoEnabled: false` — said in the release note, the Settings form, the
   status line, and the runbook (§3.6's disclosure pattern).

## 5. Acceptance (assertion level)

These items are the line's gate, not a claim of a signed acceptance. On the
tagged `v0.14.0` tree the Node-side suite covers items 2, 3, 5, 6, 7, 8, 9, and
11 in full (**853/853 tests**), including the panel form, storage, and overlay
cases; the real 5-second capture smoke (item 1), a real gated session (item
3/4's disk truth), a real day's disk numbers (item 10), and the docs sweep (item
12) are the release round's and the real week's evidence.

1. **Real capture smoke PASS.** Running the line's compiled helper for 5 real
   seconds writes one finalized segment matching `^\d{13}-\d{13}\.mp4$`; its
   `ffprobe` codec is **h264**, its duration is **4–6 s**, its size is >0, and a
   frame read from it is real screen content (not blank). The run writes only
   into a temporary directory and leaves `$DSH_HOME` untouched.
2. **The segment plays and seeks.** Served through the media route as
   `kind=native_video`: a plain read is `200` with `video/mp4`, a `Range` read is
   `206` with the correct `Content-Range`, an unsatisfiable range is `416`; a
   `<video>` element plays it and seeks; the card-media read answers those URLs.
3. **Frames come from the stream and analysis is unchanged.** With video
   enabled, each stored frame is a JPEG produced by the helper; the engine
   writes one `screenshots` row (`source_id = 'native'`) with that capturedAt
   and one file under `frames/<day>/`; a deduped frame writes neither; after a
   session **files on disk == rows with files** (no orphan helper JPEGs); the
   analysis pipeline reads the same rows and its text-only request is unchanged.
4. **Every gate stops writing.** For each of user pause, idle ≥
   `capture.idleSeconds`, a locked screen, a sleeping display, and a frontmost
   app matching `capture.pauseApps`: no new segment and no new frame appears for
   the gated span within ≤2 s; the open segment was finalized at the gate; a
   resume opens a new segment; no existing file is deleted. The **user pause**
   half is the SIGUSR1/SIGUSR2 channel (§2.3): pause finalizes the segment and
   resume reopens one.
5. **Cleanup is contained.** `target: 'videos'` (or `'all'`) retention/all
   deletes only files under `<journal dir>/videos` (never frames, never the app's
   recordings), removes emptied day directories, keeps every journal row
   untouched, and a missing directory is a zero-reading no-op; the engine's
   sweep deletes segments older than `capture.videoKeepDays` days (floor 1 day;
   `0` disables) and temporary segments older than 1 hour only.
6. **Quick look prefers the plugin's video.** On an owned profile, a card whose
   range is covered by a native segment answers `kind: 'video'` with
   `source: 'native'` segments in capture order; a card with both native and
   imported clips returns the native ones; without native video it returns the
   app's clips; without either it returns frames; with nothing it returns the
   explained empty state. A Dayflow profile prefers its imported clips and
   falls back to native, and the two sources are never mixed in one answer. It
   works on the owned backend with the app absent, and the shipped read-only
   behavior (lazy fetch, abort on close, no path building) is unchanged; the
   overlay's source caption is the client round.
7. **The schema does not move.** The journal is **v10** before and after a
   recording session, no table/column exists for video, no video row is written,
   and a pre-0.14 journal opens without migration.
8. **Nothing leaves the Mac.** No line module makes a network call; the
   analysis request carries no video path or bytes; the recorded files are served
   only same-origin with `private, no-store`.
9. **Failure degrades, never regresses.** With the helper absent/uncompilable,
   permission denied, a crashing helper, or an unwritable videos directory,
   frames still capture through the fallback provider (or the shipped permission
   path runs when permission is denied), the status surfaces the video state and
   reason, no temporary segment is ever served, and no orphan helper keeps
   recording after `dispose()`.
10. **The real week measures the disk.** The release round records a real day's
    video bytes/bitrate and a short CPU check; the storage page shows the video
    bytes; the `videoKeepDays` window and the `videoFps: 1` lever are documented;
    the measured day is in `REAL_WEEK.md`.
11. **Config and Settings behave.** The four keys resolve with the documented
    defaults and ranges, invalid values are rejected, `videoEnabled: false`
    keeps today's capture path, and the **Settings model** round-trips them with
    a partial save that leaves the other fields untouched (snake_case wire names
    mapped to the profile's camelCase keys), and the view's four form fields
    are in the tagged tree.
12. **Counts and docs.** Route inventory stays **28 unique paths / 29 method
    entries**, schema **v10**, **5/23/8** commands/tools/skills, one entry with
    four views; the tagged `v0.14.0` tree measures **853/853 tests**;
    `typecheck`, `build`, and `check:package` green on the cut;
    `NATIVE_CAPTURE.md`, `CONFIGURATION.md`, `PANEL.md`, `README.md`, and
    `CHANGELOG.md` carry the line (docs round, listed in §11);
    `git diff --check` clean.

## 6. Route, count, and surface budget

| Measure | `v0.13.0` (27th, previous tag) | `v0.14.0` (28th, cut 2026-12-01 and Latest) | Delta |
| --- | --- | --- | --- |
| Panel unique paths | 28 | **28** | none |
| Panel method entries | 29 (13 `GET` + 16 `POST`) | **29** (13 `GET` + 16 `POST`) | none (`media`'s `kind` gains a value; no path/method) |
| Tests | 799 | **853 measured on the tagged tree** | +54 |
| Owned schema | v10 | **v10** | none |
| Slash commands / tools / skills | 5 / 23 / 8 | **5 / 23 / 8** | none |
| Panel entry / views | 1 / 4 | **1 / 4** | none |
| Config keys | shipped `capture` block | **+4** (`videoEnabled`, `videoSegmentSeconds`, `videoFps`, `videoKeepDays`) | declared config-surface growth |
| Settings fields | shipped capture block | **+4** (same four; snake_case wire, camelCase raw) | the view's four form fields ship in the cut |
| New directories on disk | frames | **+ `videos/`** | backed-up data grows; nothing in the journal |
| npm publishes | 0 | **0** | none (P1/P2 missing) |

## 7. The 0.14.0 / 0.14.1 split, and the recommendation

**The plan of record was one cut, `v0.14.0`, carrying the whole line — and
that is the cut that was taken.** The tag arithmetic held: **`v0.13.0` 27th →
`v0.14.0` 28th → the real week on the tagged `v0.14.0` → `v1.0.0` 29th**; a
blocking finding during the week produces **`v0.14.1` (the 29th)** and a
re-validated window, making **`v1.0.0` the 30th**. The npm candidate is
`0.14.0`. The line's code, the client UI, the docs, and the cut all landed in
`v0.14.0` (§12), so the split below is the **de-scope valve that was not
taken** — kept as the shape a blocking `v0.14.1` (or a slipped client round in
a future release) would take, not as an open question.

**If the client round is what holds the cut, the de-scope shape is:**

| Cut | Contents |
| --- | --- |
| `0.14.0` (28th) — **as cut** | the Swift recorder helper, the recorder provider, frames from the stream, the engine wiring, the privacy gate, the **four** config keys, rolling segments + the `videoKeepDays` retention sweep, the server-side video storage read/prune target, the native-first card-media answer and `kind=native_video`, the Settings **model** round-trip, and the **view's four form fields / Storage videos block / quick-look source caption** — the whole line, as shipped |
| `0.14.1` (29th) — **contingency** | the blocking-fix release if the real week finds a defect; **not used by this cut**, and the client fields it would have deferred are already in `v0.14.0` |

**The recommendation was: do not take it unless the client round slips — and
it was not taken.** Three reasons it stays the fallback shape:
1. **It would not de-risk the critical path.** The recorder, the gate, the
   retention, the storage/prune target, and the native-first answer were
   implemented before the client round; a split would have deferred only the
   small, paved client work on shipped modules (§2.7/§2.8/§2.9) and shipped a
   recorder whose Settings form and Storage block did not show it, so the real
   week would validate an incomplete surface.
2. **It moves the week and the release arithmetic.** A planned `0.14.1` means
   the week validates the *last* functional cut, so `v1.0.0` becomes the 30th
   (31st with a blocking `v0.14.2`, the 30th) — one more tag on the 1.0.0 path,
   for a smaller first release.
3. **The split has one non-negotiable:** the **retention sweep ships in
   `0.14.0`** whichever shape is taken — a recorder without retention is
   unbounded disk on a profile that forgets it.

The de-scope valve remains available for a future release if a client round
slips (tag the server-side tree, land the view's fields/block one release
later); the recording, the gate, the frames, the retention, and the storage
read/prune are `0.14.0`'s minimum.

## 8. Risks and rollback

- **R1 — Video is continuous private screen content.** Mitigations: the Swift
  gate (§2.6) for pause/idle/lock/sleep/paused apps, paused spans write nothing,
  local-only design, `0700`/`0600`, `private, no-store` serving, the
  `videoKeepDays` window (default 7, 0 disables, floor 1 day),
  the confirmed delete, one switch off, and the honest limitation in the docs.
  This is the line's top risk and the reason the gate is not Node-side only.
- **R2 — A capture-enabled profile starts recording video on upgrade.** The
  owner asked for video, and "video follows capture" is the requested default;
  mitigations: `videoEnabled: false` is the one-key opt-out, the Settings form
  and capture status show the state, the release note states it in the same
  breath as the feature, and nothing is uploaded or analysed. If the owner
  prefers explicit opt-in, the default is a one-line change; the plan records
  this as the only moved default and §4.8 states it.
- **R3 — ScreenCaptureKit permission/TCC.** The prototype proves the API path
  on macOS 15.1 with a `swiftc`-compiled CLI; the real install runs the helper
  from the DSH host's process tree, where TCC attribution can differ. Mitigation:
  a permission probe before recording, the shipped permission card/link, video
  `unavailable` with a reason, and the screenshot fallback. The failure is a
  degraded status, not a broken plugin.
- **R4 — CPU and disk.** H.264 encoding uses VideoToolbox; the measured
  bitrate is ~294 kbps at the prototype's ~2 fps of a mostly static screen, with
  busy content several times that (§2.5). The same stream also converts a JPEG
  every `1/fps` into the transient queue (capped at four files, deleted after a
  read); that conversion is the extra CPU cost of drawing frames from the stream
  instead of screenshotting, and the provider can be given a longer frame
  interval if it matters. Mitigations: `videoFps` default 2 with
  a documented 1 fps lever, the `videoKeepDays` window (default 7, 0 disables),
  60 s segments (bounded loss and bounded buffer),
  the storage read-out, and the real week's measured day.
- **R5 — The frame path regresses.** Frames now come from the stream. The risk
  is on the release that gates 1.0.0; mitigations: the provider implements the
  shipped interface unchanged, a shared provider-contract suite runs both
  providers, `no_frame` is a skip, per-tick fallback to the shipped provider,
  and `videoEnabled: false` reproduces today's path byte-for-byte.
- **R6 — A crash leaves an unplayable segment.** Mitigation: a hidden temporary
  name, rename only on writer completion, readers matching only finalized names,
  a 1-hour temp sweep, and ≤ one segment's loss.
- **R7 — Wrong video matched to a card.** Mitigation: the file name is the only
  time source (two 13-digit epoch-ms ints), half-open overlap, finalized-only
  listing, and a native-first rule that never mixes sources in one answer; the
  answer carries `source` and the overlay captions it.
- **R8 — Duplicate/orphan frame files.** Mitigation: the provider removes the
  helper's JPEG after reading it; acceptance asserts files == rows (§2.4).
- **R9 — Global pause does not reach the writer (resolved by the implementing
  round).** The plan's open question was how the user's pause flag reaches the
  helper; it is now the **SIGUSR1/SIGUSR2 channel** (§2.3): pause finalizes the
  open segment, resume reopens one, and a pause requested before the helper's
  handlers are live is reconciled when the helper becomes ready. The residual
  risk is an external `kill` that never reaches the child (wrong pid) or a
  handler that fails to install; acceptance 4 is behavioral, so it still fails
  the line if pause lets a segment continue.
- **R10 — Disk fills.** Mitigation: retention, one-hour temp cleanup, the
  storage read-out, the `videoFps` lever, `videoKeepDays`, and the documented
  estimate; a disk-full write error degrades video, never capture.
- **R11 — The Settings write touches the wrong fields.** Mitigation: the shipped
  partial-patch model, the **four** keys only, the snake_case→camelCase map, the
  settings suite's round-trip, and a config test that a legacy profile with none
  of the keys resolves the defaults.
- **R12 — Count drift.** The route inventory is unchanged by design; the cut
  re-measured tests/routes/schema on the tagged tree; this page's **853** is
  the tagged `v0.14.0` tree's measured count.
- **Rollback is one key.** `capture.videoEnabled: false` (or a reverted config)
  restores the shipped provider and frames-only capture; the existing `videos`
  directory becomes inert data, and the storage delete can remove it. A code
  revert needs no migration: no schema, no rows, no profile value is required to
  read the journal, and the reverted build simply never looks at `videos/`.
  Deleting `videos/` by hand is safe — nothing references it in the journal.

## 9. What this line is not

It is **not image admission or D11**: no frame, keyframe, clip, thumbnail, or
transcript is sent to a model, no analysis request changes, and no
attachment/`includeImages`/`privacy_apps` surface is added — analysis stays
**text-only**, and the video exists for the human looking back at their own
screen. It is also not: a schema version (v10 stays), a new table or row for
video, a migration or import of the app's recordings, a new route path, method,
tool, command, skill, panel view, or entry point; not audio capture, not
multi-display video compositing in 0.14.0, not an always-on recorder (capture
stays opt-in and every gate applies), not OCR/transcription/AI summarization of
video, not a publish, and not a change to the day/month/week/insights payloads.

## 10. Open design points and decisions

- **P1 — how the user's pause reaches the helper (resolved: SIGUSR1/SIGUSR2).**
  Required behavior: pausing from the panel stops frames and video within ~1–2 s.
  The implemented mechanism is the **signal channel**: the provider sends
  SIGUSR1 to pause (the helper finalizes the open segment and stops the keyframe
  writer) and SIGUSR2 to resume (the next sample opens a new segment); the
  signals are sent only after the helper's first stdout line proves its handlers
  are installed, a pause requested earlier is reconciled then, and the queued
  hand-off frames are dropped so a paused span cannot reach the engine. The
  panel's pause route writes `capture_state` first and then notifies the mounted
  engine through the `capturePause` hook, so the journal write stays the source
  of truth. The acceptance item remains behavioral (§5.4).
- **P2 — the helper's JPEG vs the engine's stored frame (resolved by the
  transient queue).** The helper writes keyframes into the provider's transient
  queue directory, the provider deletes each file after reading its bytes, and
  the engine writes the shipped frame — so there is **one stored file per kept
  frame** and no unjournaled JPEG under the frames directory for the storage
  read to count. The alternative (the engine adopts the helper's path and row)
  must not leave two files.
- **P3 — the day cap and video (decided: frames only).** `maxFramesPerDay`
  continues to stop frames; video is bounded by its own retention. If the owner
  prefers one cap for both, it is a single control-channel addition, but the
  shipped key's meaning would change — the plan does not change it.
- **P4 — video retention (resolved: `capture.videoKeepDays`, the fourth key).**
  The planning round left retention as a 7-day code constant; the implementing
  round made it a config key: integer **0–90**, default **7**, where **0
  disables automatic video deletion** and the sweep's own floor is **1 day**
  (today's recording is never deleted). The storage read exposes the resolved
  window as `retention.video_keep_days`, and the real week still records the
  actual disk numbers the default should be judged against.
- **P5 — displays (decided: main only in 0.14.0).** `capture.displays: all`
  keeps the shipped frame behavior; multi-display video is not promised.
- **P6 — preview naming.** The plugin's own video is called **native video**
  everywhere (status, storage, quick look source), matching the shipped "native
  capture" vocabulary and never implying the app's imported clips changed.
- **P7 — what the week must show.** The real week adds: a card's quick look
  playing the plugin's own recording, a pause/idle/locked span producing no
  video, the storage numbers including videos, and zero data loss.

## 11. Release-round checklist (satisfied by the `v0.14.0` cut)

The line's code, tests, client UI, and docs are in the tagged `v0.14.0`. The
checklist below was satisfied by the cut: the **client UI round** landed with
`ee75d2e` (the Settings form's four fields, the Storage block's videos read and
second cleanup, and the quick-look source caption), the **docs round** landed in
the release commit `73822cc`'s sweep (items 2–9, with the owner-decisions
revision carried by the post-release round), and the **release round** landed
items 1, 10, and 11. **No release hash was pre-written** — the release commit
and tag object are recorded in the status block at the top of this page.

1. `package.json` / `package-lock.json`: version bump to **0.14.0** in the
   release commit.
2. `CHANGELOG.md`: the 0.14.0 entry (the recorder, frames from the stream, the
   gate, the four keys, the video storage, the video-first quick look, the
   counts, the honest privacy statement).
3. `README.md` (and `README.zh.md` if it carries the counts): status line,
   route/test counts, and the capture description ("records video, locally").
4. `docs/NATIVE_CAPTURE.md`: the video section — stream, segments, keyframes,
   the gate and its latency, retention, and the fallback ladder.
5. `docs/CONFIGURATION.md`: the four keys in the capture block and in the
   Settings view's covered-keys list; the video/key distinction.
6. `docs/PANEL.md`: the media route's `kind=native_video`, quick look's
   native-first order (and the Dayflow-profile fallback), the storage videos
   block and its confirmed `target` cleanup, and the capture status additions.
7. `docs/ARCHITECTURE.md` / `docs/RUNBOOK.md`: the recorder in the layout and
   the operations section (what to check when video is `unavailable`).
8. `docs/REAL_WEEK.md`: the validation tree becomes **`v0.14.0`** and the Day
   1–7 table gains the video checks (a card's recording plays, a gated span
   records nothing, the storage numbers include videos, no data loss).
9. `docs/CUTOVER_REHEARSAL.md` and `docs/OWNER_DECISIONS.md`: the real-profile
   row and the recorded owner requirement for native video (replacement parity;
   D11 untouched).
10. The cut itself: annotated **`v0.14.0`**, GitHub Release **Latest**, the
    trail at **28 tags / 28 releases**, CI green on `main` and on the tag,
    **853/853** tests re-measured on the tagged tree — release commit
    **`73822cc`**, tag object **`e27694e`** (recorded in the status block).
11. `docs/PUBLISH_PLAN.md`: candidate **`0.14.0`**, with **P1**/**P2** still the
    missing preconditions; the publish stays a separate owner-confirmed step.

## 12. Revision record

- **2026-12-01 — release revision (`v0.14.0` cut and released).** The line was
  cut as **`v0.14.0`, the 28th tag and GitHub Release, Latest from the cut**:
  package **0.14.0**, release commit **`73822cc`** (`chore(release): 0.14.0`),
  annotated tag **`v0.14.0`** (tag object
  **`e27694e8a92a5d9ed893943b80039785cdc388ba`** → `73822cc`), trail **28 tags
  / 28 GitHub Releases**, with `v0.13.0` (27th) the previous tag. The tagged
  tree re-measures **853/853** tests (6.28 s), **28 / 29** routes (13 `GET` +
  16 `POST`), schema **v10**, **5/23/8**, and four views; `typecheck`, `build`,
  and `check:package` are green (`ok · 175 files · 2.91 MB packed`), CI is green
  on `main` and on the tag, the tree is clean, and npm still answers **404**.
  The **client UI round** landed in `ee75d2e` (Settings form four fields,
  Storage videos block + second cleanup, quick-look source caption) and the cut's
  docs sweep is in `73822cc`. **What remains:** the owner's real week on the
  tagged **`v0.14.0`** tree, then **`v1.0.0` as the 29th tag** (**30th** with a
  blocking **`v0.14.1`**, the 29th); npm candidate **`0.14.0`** with
  **P1**/**P2** missing; **no future tag is pre-written** and nothing is
  published.
- **2026-12-01 — implementation revision (on `main`, untagged; no cut, no
  release, no publish).** The recorder commit **`a8d92dc`** added the Swift
  ScreenCaptureKit/AVAssetWriter helper, the Node recorder provider, the
  engine's `no_frame` skip, and the recorder suite (**817 tests**). **This
  round's host-B commit** (its hash is recorded by the lead/release round, not
  pre-written here) completes the line: `capture.videoKeepDays` as the
  **fourth** key (0–90, default 7, **0 disables**, sweep floor 1 day), the
  pause→helper **SIGUSR1/SIGUSR2** channel (provider `pause()`/`resume()`, panel
  `capturePause` hook, handlers-live gating), the engine's video retention
  sweep, the `videos` storage read and the `frames | videos | all` prune
  target, the native-first card-media answer with `kind=native_video` and
  `source: 'native' | 'dayflow'`, and the Settings model's four snake_case wire
  fields mapped to the profile's camelCase keys. The tree measures **845/845
  tests** (5.06 s), with the route inventory **28 / 29**, schema **v10**, and
  **5/23/8** unchanged. **Status at that revision:** implemented on `main`,
  **untagged**; `v0.14.0` was then the planned **28th** tag and no release hash
  was pre-written. **What remained at that revision:** the client UI round
  (Settings form fields, Storage block videos read + second cleanup, quick-look
  source caption), the docs sweep, and the release round/cut. **Superseded by
  the release revision above:** the client UI landed in `ee75d2e`, and the line
  was cut as **`v0.14.0` (28th, Latest)** on 2026-12-01 with **853/853** tests;
  the owner's real week now runs on the tagged `v0.14.0`, and **`v1.0.0` is
  planned as the 29th** tag (**30th** with a blocking **`v0.14.1`**, the 29th).
- **2026-12-01 — initial planning revision (no implementation, no cut).** The
  `0.14.x` line is opened by the owner's native-video requirement (replacement
  parity under the 2026-11-30 goal, not D11). The line is planned as
  **`0.14.0`, the 28th tag**: ScreenCaptureKit/AVAssetWriter recording in a
  Swift helper, JPEG keyframes from the same stream for the capture engine, a
  Swift-side privacy gate, rolling 60 s segments under
  `$DSH_HOME/dayflow/videos/<day>/`, the three `capture.video*` keys, the video
  storage read/cleanup, and a native-first quick look; schema **v10** and the
  **28 / 29** route inventory stay unchanged. The real week moves to the tagged
  **`v0.14.0`** tree and **`v1.0.0` is planned as the 29th** tag (**30th** with
  a blocking **`v0.14.1`**, the 29th); npm candidate **`0.14.0`**, nothing
  published. The feasibility evidence is the 5.117 s / 187,971-byte h264
  prototype measured on macOS 15.1 with Swift 6.0.3. **Superseded by the
  implementation and release revisions above:** the code landed on `main`, the
  config surface is four keys, and the line was cut as **`v0.14.0`, the 28th tag
  and GitHub Release Latest**, on 2026-12-01.
