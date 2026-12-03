# Changelog

All notable changes to this project are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project
adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.15.0] - 2026-12-03

The direct-endpoint line lets cloud analysis call an **OpenAI-compatible
endpoint the user chooses** — a supplier or reseller preset plus its own API key
— instead of requiring a matching DSH provider route in the profile. It is a
second analyser behind an optional `analysis.endpoint` block, not a change to
the shipped path: a profile that never declares the block resolves and behaves
byte-identically to `v0.14.0`, the optional endpoint **outranks** the host pair
and is **cleared** to return to it, the API key lives in the host credential
store under `DAYFLOW_ANALYSIS_API_KEY` (never in the profile), and every
analysis call stays **text-only** with **D11** still open. The line is **in
progress on `main` and not tagged**: it moves the route inventory to **29 unique
paths / 31 method entries** (14 `GET` + 17 `POST`), measures **938/938** tests,
keeps owned schema **v10** and the **5 / 23 / 8** commands/tools/skills, and the
npm registry still answers `404`.

### Added

- **Provider endpoint in Settings → Analysis (0.15.0).** The Analysis section
  gains a **Provider endpoint** sub-block with a **preset** select (**Custom
  (OpenAI-compatible)**, **DeepSeek**, **智谱 GLM**, **Kimi**, **OpenRouter**;
  a preset fills the base URL and seeds the model suggestions), **Base URL**,
  **Model** (free text with the preset's suggestions in a datalist, so a new
  model id needs no release), **Label (optional)**, and an **API key**
  (`type="password"`, never prefilled — a blank field keeps the stored key, and
  the host's masked preview is the placeholder), plus **Test & save**, **Clear
  API key**, and **Use host default**. A state line names the active mode
  (direct label · base URL · model, or "Using host default"), the credential's
  presence/masked/source, a read-only notice, and a "save the key" warning; the
  card is disabled when the profile or the credential store is not writable, the
  typed key is cleared after a save and on unmount, and the success line says
  the plugin restarts and the panel must be reloaded. Bilingual copy (zh/en) and
  preset lookup on open are covered.
- **The direct analyser (`src/analyse/direct.ts`).** A second
  `AnalysisLlmStream` implementation beside the shipped host adapter: one
  non-streaming `POST {baseUrl}/chat/completions` per attempt with
  `authorization: Bearer <key>`, the same system+user prompt pieces, and
  `temperature: 0` (plus `max_tokens` only when a ceiling is configured). It
  accepts `choices[0].message.content` as a plain string or as
  `{type:'text'}` parts concatenated in order, feeds
  `usage.prompt_tokens`/`usage.completion_tokens` into the shipped token ledger,
  records the endpoint's reported model, and classifies a non-2xx, non-JSON, or
  no-choices answer, an empty answer, a timeout (60 s per attempt, then the
  shipped wrapper retry policy), or a caller abort as `failed`/`timeout`. It
  sets `redirect: 'error'` so a validated URL cannot bounce the bearer key
  elsewhere, retries nothing itself, and redacts the exact key from every quoted
  body/cause before bounding it. There is no streaming and no model-specific
  branching.
- **`analysis.endpoint`: the optional three-key block (config schema v10
  unchanged).** `analysis.endpoint` is `{baseUrl, model, label?}`: `baseUrl` an
  absolute `http(s)` URL with a host, no embedded username/password, no query or
  fragment, trailing slashes trimmed (a URL already ending in
  `/chat/completions` is used as-is); `model` a non-empty model id; `label` an
  optional display name of at most 80 characters that is never sent on the wire.
  The block is enabled only when **both** `baseUrl` and `model` are present — a
  half-written block falls back to the shipped pair, while a malformed field
  refuses the profile at load with `invalid_input`. The nested schema stays a
  passthrough (`z.any()`), so a pre-0.15 profile gains no `endpoint: {}` node
  and the resolved legacy shape is byte-identical; no table, column, row, or
  migration is added (schema **v10**).
- **The endpoint API key in the host credential seam.** One fixed reference,
  **`DAYFLOW_ANALYSIS_API_KEY`**, read and written through `ctx.credentials`:
  `resolve()` once per direct call (a rotated key reaches the next call without
  a restart), `describe()` only for the panel read (presence, source,
  writability, and the provider's masked preview — never the value),
  `set()`/`unset()` for the write and **Clear API key**, and an ambient
  environment fallback so a headless composition can export the variable. The
  plugin stores no secret file, writes no profile secret, has no credential in
  the client bundle, journal, or log line, refuses a save when the credential
  provider reports `writable: false`, and declares **no new npm dependency**
  (`ctx.get('credentials')` is read structurally; an older host without the
  service reports the credential unconfigured and analysis uses the host
  adapter).
- **Test before save (`src/analyse/endpoint.ts`).** `POST
  {baseUrl}/chat/completions` with `{model, messages: [system "ping", user
  "ping"], max_tokens: 1, temperature: 0}`, the bearer key, a **15 s** timeout,
  and `redirect: 'error'`. Success requires a real chat completion — a JSON body
  with a `choices` array — not merely a `2xx`, because several compatible
  gateways answer `200` with an error envelope when the base path is wrong; the
  reported failure is key-redacted, whitespace-collapsed, bounded, and names the
  likely fix. A save that persists an endpoint or a key is always probed with
  the **effective** key (the body's new key, or the stored key resolved
  server-side when the body sent none) and writes **nothing** on failure; there
  is no skip-test flag, and clearing the endpoint or the key (which persist no
  call target) does not probe. The probe is user-triggered only.
- **One endpoint route: `GET`/`POST /api/dayflow/analysis/endpoint`.** `GET`
  answers `{endpoint: {baseUrl, model, label?} | null, credential:
  {configured, masked?, writable, source?}}` — never the key, and without the
  composition bridge it still answers from the resolved configuration.
  `POST` takes `{baseUrl?, model?, label?, apiKey?, clearKey?}` and is the one
  writer for the block: both endpoint fields non-empty saves, both blank clears
  and returns to the host pair, naming only one is a `400`; `label` renames the
  saved endpoint (blank removes it); a non-empty `apiKey` is stored after the
  probe, a blank one keeps the stored key, and `clearKey: true` removes only the
  stored key; an unknown field, a half pair, a local-consent non-loopback
  endpoint, a failed probe, or a key with no endpoint answers `400`
  (`invalid_input`); a profile that cannot store either half (no bridge/config
  editor/loader entry, no credential service, or a read-only credential
  provider) answers `503` (`bridge_error`) before a probe is spent; a
  successful save writes the key first and then the profile block and answers
  `{saved: true, endpoint, credential}` (the plugin restarts; reload the panel).
- **Explicit fallback and status reporting.** The composition's
  `selectAnalysisAnalyser` hands the worker, `/dayflow-analyze`, the day close's
  brief + insights, and the weekly close **one** analyser: **direct** when the
  endpoint is complete and the credential service is mounted, otherwise the
  shipped **host** adapter — with an explicit `no-credentials` or
  `local-consent-requires-localhost` reason when a configured endpoint could not
  be used. The analysis status `model` summary gains the additive
  **`source: 'host' | 'direct'`** and **`endpointFallback`** fields (the direct
  mode names the endpoint's label or host plus its model), the settings snapshot
  gains an additive read-only `endpoint` summary, and the automation text gate
  shares the same endpoint-as-call-target rule. An empty endpoint key fails
  loudly before any network I/O; only an unconfigured or unusable endpoint
  falls back to the host pair, and clearing the endpoint is the quiet path back.
- **Consent for the endpoint.** A complete endpoint is the configured call
  path: under `consent: cloud` it is authorised exactly like a host provider,
  `none` blocks analysis, and under **`local` only a loopback endpoint**
  (`localhost`, `127.0.0.1`, `::1`) is accepted — otherwise the profile is
  refused at load, the save and the connection test are refused, and the
  analysis gates report the new reason **`consent:endpoint-not-local`**. The
  check runs at load (`assertEndpointConsent`), at save, and at test, with a
  defensive check in the analyser selector.
- **Counts.** The working tree measures **938/938 tests** (up from 853 at
  `v0.14.0`), with the direct adapter, the endpoint config/credential/probe
  logic, the route, the consent gates, the analyser selection, the status
  fields, the settings round-trip, and the client card covered; `typecheck` and
  `build` are green, and `check:package` measures **180 files / 3.00 MB packed
  / 5.52 MB unpacked** on the working tree (2026-12-03) — the cut re-measures.
  The route
  inventory moves to **29 unique paths / 31 method entries** (14 `GET` +
  17 `POST`); owned schema stays **v10**, and the **5 / 23 / 8**
  commands/tools/skills are unchanged.

### Changed

- **Analysis can now name a user-supplied endpoint instead of a host route.**
  Precedence is **direct endpoint > named `analysis.models` list > legacy
  `provider`/`model` pair**; the endpoint does not edit the fallback fields, and
  clearing it exposes them again after the restart. A profile without the block
  loads and behaves exactly as before, and the shipped first-run setup route is
  unchanged (a configured endpoint already gives the analysis status a model, so
  the first-run card does not prompt).
- **`GET /api/dayflow/analysis/status`** keeps its shipped shape and adds, in
  the model summary only, `source` and `endpointFallback`; a pre-0.15 payload is
  otherwise unchanged. The analysis block's other keys, the Settings patch, and
  both consent gates' existing reasons are untouched.

### Security

- **The key never leaves the host seam.** The plugin never writes the endpoint
  key to the profile, the journal, a log line, a route answer, or the client
  bundle; the read path is `describe`-only, the write path is `set`/`unset`, the
  analysis path resolves once per call and redacts the exact key from every
  quoted body/cause, and the panel shows only the host's masked preview.
  Rotation reaches the next call without a restart.
- **The endpoint URL is bounded but not hardened against hostile DNS.** Only
  absolute `http(s)` with a host; no `file:`/other schemes, no embedded
  credentials, no query or fragment; `redirect: 'error'` on the probe and the
  call; the probe is one token and 15 s-bounded; the call reuses the shipped
  60 s/retry policy. No private-range/IP blocklist beyond the loopback rule and
  no DNS-rebinding pinning is added — the URL is owner-authored in a local,
  browser-trusted panel — and cleartext `http` to a remote host is accepted
  (the presets are all `https`). These are recorded residual risks, not claimed
  protections.
- **No privacy default moves.** `analysis.consent` stays `none` and capture
  stays off by default; a profile that never declares an endpoint behaves
  exactly as `v0.14.0`; both analysers send the same text-only window metadata
  (frontmost app, window title, frame hash, category names) and never a pixel,
  frame path, clip, or attachment, so **D11 stays open**. Direct calls share
  the shipped daily call/token caps through the same ledger.

## [0.14.0] - 2026-12-01

The native-video release gives the plugin its own continuous screen recording —
ScreenCaptureKit + AVAssetWriter in a lazily compiled Swift helper — and draws
the JPEG frames the capture engine stores from that same stream. Recording is
local-only and is never analysed; capture stays off by default, every analysis
call stays text-only, the owned journal stays schema **v10**, and the route
inventory stays **28 unique paths / 29 method entries**. The npm registry still
answers `404`. The one behavior change for an existing capture-enabled profile
is that it **starts recording video after upgrading** unless it sets
`capture.videoEnabled: false`.

### Added

- **Native video recording (0.14.0).** With `capture.enabled` and
  `capture.videoEnabled` (the new key, default `true`) on, the composition
  mounts a recorder provider instead of the one-shot screenshot provider: one
  long-lived Swift helper owns a single `SCStream` of the **main display** and
  appends its samples to an `AVAssetWriter` H.264 mp4 that is rolled into
  segments. The helper is embedded as Swift source and compiled lazily with
  `swiftc` (cached by source digest) into a private temporary directory, so the
  package ships no `.swift` file and installs nothing. A finalized segment is
  hidden while its writer runs and is renamed into place only on completion:
  `$DSH_HOME/dayflow/videos/<day>/<startMs>-<endMs>.mp4` (`<day>` is the
  04:00–04:00 Dayflow day; directories `0700`, files `0600`). There is **no
  journal row, table, or schema change** for video — the range is in the file
  name — and the stream is configured at the main display's point size, scaling
  any width over H.264's 4096-pixel limit down evenly.
- **Frames from the same stream.** Every `1 / capture.videoFps` seconds (0.5 s
  by default) the helper turns a sample into a JPEG candidate with its 9×8
  grayscale dHash and reports it as a `frame` event; the Node provider keeps a
  bounded queue of at most four, hands the engine the next one per
  `capture.intervalSeconds` tick, and deletes each transient file once read.
  The engine still writes the one canonical frame file and `screenshots` row per
  kept capture, with the shipped dedupe, gates, daily cap, and retention, so
  the analysis pipeline and its text-only request are unchanged and the frames
  directory gains no orphan JPEGs. A tick with no frame (a gated or warming-up
  stream) is a `no_frame` **skip**, not an error.
- **The privacy gate runs inside the helper.** Once a second, and next to the
  writer, the Swift gate stops both outputs for the user's pause
  (`capture_state.paused`), input idle at `capture.idleSeconds`, a locked screen
  or sleeping display, and a frontmost app matching `capture.pauseApps`. A
  gated span finalizes the open segment and writes no frame or video; resume
  opens a new segment, and the stream stays up so no re-permission is needed.
  The panel's pause route still writes the journal flag first and then forwards
  to the mounted engine, which sends **SIGUSR1 pause / SIGUSR2 resume** to the
  helper (only after its first stdout line proves the handlers are installed, so
  a pause before that is reconciled). The docs state the honest limits: the
  gate can lag by up to about a second and is a frontmost-app gate, not
  per-window redaction. A paused recorder answers `no_frame` rather than
  falling back to a screenshot, so a paused span cannot leak through the frame
  path.
- **Retention, fallback, and failure behavior.** The engine's existing retention
  sweep also walks the videos tree and deletes finalized segments older than
  `capture.videoKeepDays` (default **7**, range 0–90, **0** disables automatic
  deletion) plus hidden temporaries a crash left over an hour old, then removes
  emptied day directories; the sweep's floor is one day and a segment is aged
  by the start instant in its file name. Video retention is independent of the
  frame rule (`keepFramesDays`, including delete-on-success at 0), and
  `maxFramesPerDay` caps frames only. If the helper cannot be compiled,
  spawned, or kept alive, the provider falls back to the shipped screenshot
  provider and frames keep working; a writer error drops only that segment; a
  host exit finalizes the open segment before the helper terminates.
- **Video storage read and cleanup.** `GET /api/dayflow/storage` gains an
  additive `videos` block (`files`, `bytes`, `day_directories`,
  `oldest_captured_at?`, `newest_captured_at?`), plus `videos_directory` and
  `videos_exists`, and `retention.video_keep_days`; only finalized segments are
  counted. `POST /api/dayflow/storage/prune` gains an optional
  `target: 'frames' | 'videos' | 'all'` **defaulting to `frames`**, so shipped
  callers keep their exact meaning; the answer gains `prune.target`,
  `removed.videos`, `kept.videos`, and `removed_video_days` additively. Each
  root keeps its own containment checks (lexical and real path), one-day floor,
  and inode rows: a frames cleanup still clears `file_path`/`file_size` on the
  native rows, while video has no rows to clear. The app's `recordings`
  directory is never touched.
- **Native-first Quick look.** The card media answer now also lists the plugin's
  finalized segments whose half-open range overlaps the card; each
  segment carries an additive `source: 'native' | 'dayflow'`. An **owned**
  profile prefers the plugin's own recording and falls back to the app's
  imported clips, a **Dayflow** profile prefers the app's clips and falls back
  to native, one answer never mixes sources, and the wire `kind` stays
  `video | frames | none` with frames as the fallback. The media route,
  `GET /api/dayflow/media`, gains the additive `kind=native_video` (same
  containment, `200`/`206`/`416`, and `private, no-store` behavior); the shipped
  `video` (app recordings) and `frame` meanings are unchanged. Playback is the
  shipped overlay, so no new view or entry point.
- **Settings and configuration.** Four new `capture` keys: `videoEnabled`
  (default `true`), `videoSegmentSeconds` (**60**, 10–600), `videoFps` (**2**,
  1–15), and `videoKeepDays` (**7**, 0–90). The Settings view's Capture group
  gains a **Video** sub-block with the four fields (bilingual, validated
  against the same ranges, partial save, profile camelCase ↔ panel snake_case
  mapping); the panel's settings model answers the four fields additively. The
  profile schema and loader validate them like the shipped keys, and the
  capture switch still gates everything — with `capture.enabled: false` no
  video is recorded. `capture.displays` is unchanged and honest: 0.14.0 records
  the main display only.
- **Counts.** The 0.14.0 tree measures **853/853 tests** (up from 799 at the
  `v0.13.0` tag), with the recorder suite, the video sweep, the storage/prune
  target, the native-first card media, the settings round-trip, and the panel's
  additive fields covered; `typecheck`, `build`, and `check:package` are green
  (**175 files**, 2.91 MB packed, 5.24 MB unpacked). The route inventory stays
  **28 unique paths / 29 method entries** (13 `GET` + 16 `POST`), schema stays
  **v10**, and the 5 commands / 23 tools / 8 skills are unchanged.

### Security

- **No privacy default moves below opt-in, and no media leaves the Mac.**
  Capture is still off by default and `analysis.consent` is still `none`; no
  frame, clip, or byte enters an analysis request (the model still receives the
  frontmost app, window title, and frame hash), no host attachment peer or
  image-admission key is added, and D11 stays open. Native video is replacement
  parity for the app's own clips, recorded, kept, and played locally under the
  plugin's own roots. The one visible change is that a capture-enabled profile
  records video after upgrading — announced in the release note, the Settings
  form's Video hint, and the runbook, with `capture.videoEnabled: false` as the
  one-key rollback.

## [0.13.0] - 2026-12-01

The quick-look release adds the day card's **Quick look**: a read-only replay of the
media behind one card, without leaving the panel and without adding a tab, a
view, or an entry point. Everything it reads stays local; capture and analysis
consent stay off until the user acts, the npm registry still answers `404`, and
there is no schema or privacy-default change.

### Added

- **Card Quick look (0.13.0).** Every card in the day view gains a small
  **Quick look** play button. It opens a dialog that reads the card's media
  lazily (opening a day never scans media) and plays one of two things: an
  **imported Dayflow card** replays the clips the app recorded inside the
  card's time range from
  `~/Library/Application Support/Dayflow/recordings/*.mp4` — read-only, several
  clips in order, a finished clip advancing to the next and stopping on the
  last, **‹**/**›** with wrap-around, and a `1 / 3` plus capture-time caption —
  and a **native card** steps a one-second slideshow of the plugin's own JPEG
  frames (**Play/Pause**, previous/next with wrap-around), with `Frame 2 of 7`
  alt text. A card with no servable file shows a **No media to look back at**
  empty state that explains the imported recording may not be on this Mac and
  native capture stored no frames for it, and a failed read (or a clip that
  fails to load) is explained in place with a **Retry**. The close button,
  Escape, and a backdrop press dismiss the overlay, focus returns to the card's
  play entry, and the entry exists regardless of `edits_enabled` because the
  overlay is a read.
  Two read routes back it: `GET /api/dayflow/card/media?record_id=N` answers
  `{media: {card, kind: 'video' | 'frames' | 'none', segments: [{url,
  captured_at?, file_size?}], total_bytes, summary_url?}}` — video when any
  clip overlaps the card, otherwise frames, otherwise `none` — with `404` for a
  missing card or backend and `400` for a malformed `record_id`; and
  `GET /api/dayflow/media?kind=video|frame&path=<relative>` streams one file
  with `200`/`206` (`Range`, `Content-Range`) and a media type, `403` for a
  path that escapes its media directory by spelling or by symlink, `404` for a
  missing file or non-media suffix, and `400` for an unknown kind or a missing
  path, with a `no-store` cache policy on every answer (file answers are also
  `private`). The route set moves **27 → 29 method
  entries** (13 `GET` + 16 `POST`) over **28 unique paths**; the plugin still
  has one entry, one header button, one tab, and four views.
  It is read-only throughout: it writes neither the owned journal nor the
  Dayflow app's database, never moves, manages, or deletes a recording, never
  uploads a video for analysis, and adds **no schema change, no new
  configuration key, and no privacy-default change** — capture and analysis
  consent stay off until the user clicks. The suite measures **799/799** in the
  current tree; typecheck, build, and `check:package` are green (170 files).

## [0.12.0] - 2026-11-30

The panel-entry completion release. Without the Dayflow app, an owned profile can
now set a day goal, edit the plugin's own configuration in a **Settings** view,
review cards in place (edit or delete), and inspect and prune its frame storage.
All four entries write the owned journal natively; a Dayflow-backed profile keeps
the bridge and the app's **Allow edits** gate. No schema, command, tool, skill, or
privacy-default change; capture and consent stay off until the user acts, and the
npm registry still answers `404`.

### Added

- **Day-goal editing entry (0.12.0).** The day view's
  goal card gains **Set goal**/**Edit goal**: focus minutes, an optional
  distraction limit, and the day's focus/distraction categories, saved through a
  new `POST /api/dayflow/goals` (the 22nd host Fetch route). On the owned backend
  the goal and its category rows are written natively in one transaction, with
  the manual row taking precedence over imported data so a re-import cannot
  overwrite a goal set in the panel; on the Dayflow backend the bridge path and
  its **Allow edits** gate are unchanged. The suite measured **657/657** when
  the goal entry landed; typecheck, build, and `check:package` are green. No
  schema, command, tool, skill, or privacy-default change.
- **Settings view (0.12.1).** The panel gains a
  **fourth view**, **Settings**, that edits the plugin's own configuration in
  place, so a shipped switch no longer needs a hand edit of the profile patch.
  It covers `source`; the `capture` group (enabled, interval, idle gate, frame
  cap, retention, paused apps, displays); the `analysis` group (enabled,
  consent, provider/model pair or the named `analysis.models` list, window,
  frames per window, daily call cap, token budget, local providers); the
  `automation` group (enabled, day-close time, week-close weekday, catch-up);
  and the five top-level switches `panel`/`edits`/`skills`/`icons`/
  `memoryContext`. The one path `/api/dayflow/settings` carries both a `GET` —
  `{settings, editable}`, the resolved snapshot and whether this profile can
  write it, carrying no secret and never writing — and a `POST` — a validated,
  whitelisted `{patch}` that the composition merges into the current raw
  profile row through the host's `configEditor.edit` (unnamed, unshown, and
  profile-only keys survive; `source` and its `dayflow` alias are written
  together) and answers `{saved: true, restart: true}`. The route set moves
  **22 → 24 method entries** (10 `GET` + 14 `POST`) over **23 unique paths**;
  `editable: false` renders the form read-only on a profile with no config
  editor or loader entry, and an invalid patch answers `{error}` with `400`
  before any write. No new header button, tab, or entry point (the view shares
  the panel's own switch), no schema change, no new configuration key, and no
  journal write. The suite measured **693/693** when the settings view
  landed; typecheck, build, and `check:package` are green.
- **Card review/edit entry (0.12.2).** The day view
  gains per-card review, so the panel can change or remove a card without the
  Dayflow app: **Edit** opens an inline title input and a category select drawn
  from the day's own categories with **Save**/**Cancel**, and **Delete** replaces
  the card with the inline confirmation **Delete this card? It also removes its
  observations. This cannot be undone.** before it writes (no browser dialog).
  A new `POST /api/dayflow/activities` (the **25th** host Fetch route) takes
  `{action: 'update', record_id, title?, category?}` or `{action: 'delete',
  record_id, confirm: true}` and answers `{activity}` or `{deleted:
  {record_id}}`; an update needs a non-blank trimmed title (at most 200
  characters) or category (at most 80), a delete without the explicit
  `confirm: true` writes nothing, and invalid input answers `400` before either
  backend is touched (a missing or already soft-deleted id answers `404` on
  owned). On the **owned** backend the route writes the plugin's own journal
  through a new `src/activities.ts` store — the card is updated in place with
  its `source_id` kept, and a delete soft-deletes the card and its observations
  (`is_deleted = 1`, nothing hard-deleted) — and both writers stamp
  `_local_edit` / `_local_deleted` markers into the row's `payload_json`. The
  importer skips a marked row (reporting it as `locally edited` / `locally
  deleted`), so a later re-import cannot overwrite an edited card or resurrect
  a deleted one while untouched imported rows keep updating as before. On the
  **Dayflow** backend the route forwards `activity_update` /
  `activity_delete` over the shipped bridge and keeps the app's **Allow edits**
  gate. The owned day payload now reports `edits_enabled: true` (a Dayflow
  profile keeps the app's switch and hides the controls when it is off), and a
  successful write refetches the day route so the cards, totals, and category
  chips stay in step. The two activity tools (`dayflow_update_activity` /
  `dayflow_delete_activity`) become **dual-backend** as well: on an owned
  profile they call the same `src/activities.ts` store natively with no app and
  no edit switch, while a Dayflow profile keeps the bridge; the three category
  tools stay bridge-only. The route set moves **24 → 25 method entries** (10
  `GET` + 15 `POST`) over **24 unique paths**. No schema change, no new
  command, tool, skill, or configuration key, and no privacy-default change.
  The suite measures **723/723** in the current tree; typecheck, build, and
  `check:package` are green.
- **Frame storage management (0.12.3).** The
  **Journal insights** view gains a compact, lazy **Storage** block after its
  three status lines: collapsed until the reader opens it, it sends
  `GET /api/dayflow/storage` only then — not on panel mount and not inside the
  insights payload — and reports the plugin's own frames directory (frame count
  and size in binary units, the day directories that hold them, the oldest and
  newest frame, today's native frame count, the `keepFramesDays` /
  `retentionCheckMinutes` retention read-only with a pointer to the Settings
  view, the last sweep, and the absolute path). A new `src/storage.ts` supplies
  the read model and the cleanup: it walks `<journal dir>/frames` without
  reading a frame and counts only the owned journal's native screenshot rows
  (`source_id = 'native'`; imported Dayflow rows are never counted), while a
  missing directory or journal reads as zeros and creates neither.
  **Clean up frames** adds the panel's one irreversible write behind an inline
  confirmation instead of a browser dialog: **Delete frames older than
  retention** names the effective window (`max(keepFramesDays, 1)` days, the
  capture engine's own floor), **Delete all frames** names the exact count and
  size, and both end **This cannot be undone.**; the result line is
  **Removed N frames (X MB).**, taken from the same
  `POST /api/dayflow/storage/prune` answer that carries a fresh storage read.
  The prune deletes only files inside the frames directory — checked both
  lexically and by real path with symlinked entries skipped, files before the
  empty day directories, already-missing files tolerated so a second identical
  run removes zero — and then clears `file_path`/`file_size` on the native rows
  while keeping the rows themselves, so the journal's cards and observations,
  the day/month counts, and the analysis skip bookkeeping are untouched. The
  Dayflow app's database and recordings are never touched, and analysis skips a
  frame that was removed before it read it. The route set moves **25 → 27
  method entries** (11 `GET` + 16 `POST`) over **26 unique paths**: the storage
  read and its prune are the newest two host Fetch routes, and
  `POST /api/dayflow/storage/prune` requires `{mode, confirm: true}` — a missing
  confirmation or unknown mode answers `400` and deletes nothing, a filesystem
  failure answers `503`. No schema change, no new command, tool, skill, or
  configuration key, and no privacy-default change. The suite measures
  **757/757** in the current tree; typecheck, build, and `check:package` are
  green (165 files).

## [0.11.2] - 2026-11-30

The install-ready follow-up: the first-run card now explains a denied Screen
Recording permission and links straight to the macOS setting, and operators can
validate a Dayflow migration without touching their journal or profile. No
schema, route, command, tool, skill, or privacy-default change; the npm registry
still answers `404`.

### Fixed

- The first-run card is **permission-aware**: when macOS reports Screen
  Recording as denied it shows the exact System Settings path, disables
  **Start native capture** with the reason, and keeps the Dayflow import action
  available (importing history needs no recording; capture starts once the
  permission is granted).
- The denied warning links **Open System Settings** / **打开系统设置** to the
  Screen Recording pane through the `x-apple.systempreferences:` URL scheme, so
  the setting is one click away.

### Added

- **Migration smoke harness** — `scripts/migration-smoke.mjs` imports a Dayflow
  database read-only into a temporary journal, reads it back through the owned
  backend, and prints `MIGRATION SMOKE PASS`/`FAIL` with import counts, days,
  cards, and tracked minutes. It writes no real journal and changes no profile.
- **[`docs/MIGRATION.md`](docs/MIGRATION.md)** documents the replacement path:
  safe validation, the panel's **Import Dayflow history and switch**, analysis
  setup, backup/rollback, and troubleshooting.
- The suite measures **635/635** (from 631 at `v0.11.1`); typecheck, build, and
  `check:package` are green; 21 host Fetch routes and schema v10 are unchanged.

## [0.11.1] - 2026-11-30

The install-ready cutover release: the first-run setup card survives its own
actions, the panel opens on the view that shows it, and an existing Dayflow user
can migrate without leaving the panel. No schema, command, tool, skill, or
default change; the npm registry still answers `404`.

### Fixed

- The first-run card no longer disappears after **Start native capture**. It
  stays until analysis is configured, hides the action already done, and switches
  to the analysis-only title (**Finish enabling analysis** / **完成分析启用**).
- The panel opens on **Journal insights** when the capture status reports a first
  run **or** a pending migration, so the setup card is on screen without the
  reader having to guess the view; a manual view choice always wins, and a failed
  status read leaves the month calendar in place.

### Added

- **Existing-Dayflow migration onboarding.** The capture status gains
  `owned_journal_present`, `owned_activity_count`, and `migration_needed`
  (Dayflow database present and the owned journal still empty). The twenty-first
  host route, `POST /api/dayflow/setup/migrate`, imports the Dayflow database
  read-only and idempotently (about 8 seconds for the 190 MB database on this
  Mac), then writes `source: 'owned'`, `dayflow: false`, and
  `capture.enabled: true` through the host's configuration editor in one edit;
  a failed import writes nothing. The setup card gains a
  **Replace the Dayflow app** / **迁移并取代 Dayflow app** state with
  **Import Dayflow history and switch**, then hands off to the existing analysis
  action after the restart.
- The suite measures **631/631** (from 610 at `v0.11.0`), with typecheck, build,
  and `check:package` green; the route set is **21** (nine `GET`, twelve
  `POST`).

## [0.11.0] - 2026-11-30

### Added

- **Cloud analysis with a named model list.** (The 0.10.0 work, folded into this
  release; no `v0.10.0` tag exists.) The analysis selection grows from one explicit
  `analysis.provider`/`analysis.model` pair to an optional named list,
  `analysis.models`: 1–8 entries `{id, provider, model, label?}` (id ≤ 64
  characters, label ≤ 80), each naming a **host-registered** provider route and
  a model id. With the list absent or empty nothing changes — the legacy pair
  resolves and behaves exactly as at `v0.9.2`. With a non-empty list the effective call pair is the **active
  entry**: `analysis.model` selects an entry `id` (trimmed, case-insensitive;
  empty selects the first entry) and `analysis.provider` must be left empty
  because each entry carries its own provider. An unknown selector, a duplicate
  or blank `id`/`provider`/`model`, a list plus a non-empty
  `analysis.provider`, or more than eight entries is refused at load with
  `invalid_input` (an unknown selector names the known ids) rather than
  silently selecting another model. The active pair feeds the frame analyser
  and the scheduled day/week closes and briefs through the existing consent
  gates and ledger; no gate logic changed.
- **Active-model status.** `GET /api/dayflow/analysis/status` gains one additive
  `model` summary (`{ id?, provider, model, label? }`) naming the model the
  next analysis call would use: `provider`/`model` are the effective pair, `id`
  and `label` appear only in named-list mode (`label` only when the profile
  wrote one), and the field is absent while no complete pair is configured, so
  an older payload and an unconfigured profile read exactly as before. The
  panel's read-only analysis line shows the label (or `provider/model`) behind
  the consent word. No route, button, tab, or fetch was added — still **18**
  host Fetch routes, **5** slash commands, **23** tools, **8** skills, and
  schema **v10**.
- **Provider setup documentation.** [`docs/PROVIDERS.md`](docs/PROVIDERS.md)
  covers the host side end to end: the `llm-pi-ai.providers` route with
  `apiKeyEnv` (a credential **reference**, resolved by the host — never a value
  in this repository), the DeepSeek card route, how the plugin names that route
  in `analysis.models`, what a cloud call sends (text metadata only), and
  rotation. The plugin stores no credential, reads no key from the environment,
  and echoes none into status, errors, jobs, or logs.
- **Install-and-replace cutover mechanics.** A profile with capture enabled and no
  Dayflow database at `databasePath` now resolves `source: owned` (an explicit
  `source`/`dayflow` still wins, and a present database keeps `dayflow`). The
  capture-status payload gains three additive fields — `source`,
  `dayflow_database_present`, and `first_run` — and the Journal insights view
  names the active source and shows a read-only first-run guide.
- **Two first-run setup actions.** `POST /api/dayflow/capture/enable` writes
  `capture.enabled: true`; `POST /api/dayflow/analysis/setup` writes
  `analysis.consent: cloud` with the host's current default provider/model (or a
  pair supplied in the request) and clears the named list so the legacy pair is
  active. Both go through the host's `configEditor`, return
  `{enabled: true, restart: true}`, and report `bridge_error` JSON when this
  profile cannot save configuration. The panel stays one tab, one header button,
  and now **20** host Fetch routes (nine `GET`, eleven `POST`).
- **Date-rot test fix.** The memory-lint fixture now pins its `now`, so the
  2026-06-01 claim no longer crosses the 180-day horizon with wall-clock time.
- The default profile stays inert: `analysis.consent: none`, `analysis.models:
  []`, and an empty pair, so it makes no model call and sends nothing. Cloud
  analysis still requires an explicit `analysis.consent: cloud` plus a complete
  host-configured provider route. **Not in 0.11.0:** image admission (**D11**
  open — every shipped call stays **text-only**, and no attachment peer, image
  block, or `includeImages` key was added), the Phase 4 `source: owned` cutover
  (**D10** open), option **B** (fallback) and option **C** (per-entry
  `baseURL`), both deferred until the owner picks D2's form, and the npm
  publish itself: **D7** authorises it, but the registry still answers **404**,
  this machine is not logged in, and the publish is a separate owner-confirmed
  step after the tag. The repository version is `0.11.0`; this release is the
  23rd tag and GitHub Release.

## [0.9.2] - 2026-11-27

### Added

- **0.9.2 — DSH `0.2.2-rc.5` compatibility.** `dsh.compatibility.dshReleases`
  gains `"0.2.2-rc.5": "compatible"` beside the existing `0.2.0-rc.2` and
  `0.2.1-rc.2` entries, so the plugin declares the harness release it now builds
  and verifies against.

### Changed

- The development dependencies move to the new DSH cohort: the seven
  `@deepseek-ai/dsh-*` SDK packages go to `0.2.2-rc.5`, the three client host
  peers used by the local tree (`dsh-client-locale`,
  `dsh-client-ui-conversation`, `dsh-client-ui-sidebar-right`) are added as
  devDependencies at the same version so `npm ci` resolves the cohort's
  `cordis ~4.1.0` peers cleanly, `@deepseek-ai/cordis` goes from `4.0.5` to
  `4.1.0` (the version the new cohort brings in), and
  `@deepseek-ai/schemastery` stays at `3.18.5`. These are development-only pins:
  the `peerDependencies` keep their declared ranges (`^0.2.0-rc.2`, `cordis`
  `^4.0.4`), no runtime dependency is added, and `package-lock.json` was
  refreshed for the new pins.
- One type-only source change follows the new typings: `Config` carries an
  explicit `Schema` annotation so the emitted declaration does not name a nested
  `node_modules` schemastery path when the tree holds two copies. Validation,
  defaults, and runtime behaviour are unchanged.
- Verified against the new cohort: 557/557 tests, `npm run typecheck`,
  `npm run build`, and `npm run check:package` pass on DSH host `0.2.2-rc.5`.
- No behaviour, default, schema (**v10**), route (**18**: nine `GET` and nine
  `POST`), command (**5**), tool (**23**, 17 with `edits: false`), skill (**8**),
  configuration key, or runtime-dependency change. The maintenance pause and the
  five owner decisions are unchanged, and nothing is on npm — the registry still
  answers **404** (owner decision D7); this patch takes no publish step.

## [0.9.1] - 2026-11-27

### Added

- **0.9.1 — close-history surface.** The closes the plugin already records — the
  scheduled day close, the Monday-anchored week close, and the weekly memory
  lint — become readable inside the existing Journal insights view. The change
  is additive: `GET /api/dayflow/insights` gains one `closes:
  PanelCloseSummary[]` field (job `day_close`/`week_close`/`lint`, the close's
  `day`, status `pending`/`running`/`complete`/`failed`/`skipped`, `attempts`,
  optional `error`, and `updated_at`), so an older client is unaffected and the
  panel adds no request — still **18** host Fetch routes, nine `GET` and nine
  `POST`.
- New `src/automation/read.ts` exports `readPanelCloses` and `listPanelCloses`:
  they read the store's existing `automation_runs` rows newest-updated first
  (ties by descending row id), map each to that summary, clamp a stored error to
  the store's 500-character maximum, and cap the list at 10 entries (the reader
  accepts a 1–20 limit). A missing journal answers `[]` without creating the
  file, and the read is a plain query on the caller's journal connection: no
  writes and no model call.
- The insights view gains a read-only **Close history** block after **Briefs**:
  each row carries a job badge (`Day close`, `Week close`, or `Lint`), the
  close's day or the week's date range, the status, the attempt count when a
  close needed more than one, the error summary (one truncated line with the
  full message in its title), and the updated date. `Complete` uses the normal
  green status tone, `Failed` and `Skipped` one restrained amber warning tone,
  and `Running`/`Pending` stay neutral; the copy is in both languages. There is
  no add row, no retry or re-run button, and no decision row, so no entry point
  changed.
- No route, command, tool, skill, configuration key, schema version, default,
  or host peer changed, and no model call was added. When nothing has been
  recorded the block keeps its quiet **No closes recorded yet.** line, so a
  default profile shows an empty section and spends nothing. Tests cover the
  additive payload, the ordering and the 10-entry cap, the error truncation, the
  missing journal that writes no file, the unchanged 18-route set and
  single-entry test, and both locales.

## [0.9.0] - 2026-11-27

### Added

- **0.9.0 — month/week goal and rating surfaces.** The month calendar and the
  week swim lanes now mark the records the day view already showed. Additively,
  `GET /api/dayflow/month` and `GET /api/dayflow/week` fill every `PanelDay`
  with `goal: PanelGoal | null` and `ratings: PanelRating[]` — the same records
  and semantics as `GET /api/dayflow/day`, read on the same connection. A day
  the user set no goal for answers `goal: null`, and a day with no review marks
  answers `ratings: []`; both fields are optional in the contract, so a client
  that does not read them is unaffected.
- The client renders those records read-only: a month cell carries a compact
  goal marker and small rating dots (its hover card adds the goal summary and
  the marks), and a week day column carries a compact goal chip and rating dots
  in its meta row. A day with neither draws no marker, dot, or placeholder, so
  a profile with no goals or marks looks exactly as before, and browsing it
  makes no model call. No button, tab, view, entry point, or click behaviour
  changed; the panel keeps its single entry point and three views.
- No route, command, tool, skill, configuration key, schema version, or host
  peer change: the fields ride in the two existing answers, so the panel stays
  at its **18 host Fetch routes** (nine `GET` and nine `POST`). Tests cover the
  month and week payloads carrying the same goal and review marks the day
  answer reports, an empty month or week that still answers `200` with `null`
  and `[]` on every day, the unchanged 18-route set, and a panel read that still
  never creates the owned journal.

## [0.8.4] - 2026-11-27

### Added

- **0.8.4 — release close.** The last patch of the 0.8.x line changes no plugin
  source: it reconciles the documentation with what actually shipped and closes
  the version map for the line. `v0.8.0` is recorded as the analysis-ledger
  follow-ups (post-call token gate, transient-skip catch-up within today and
  yesterday, and the 04:00 day tail), `v0.8.1` as the briefs reading view
  (additive `PanelInsights.briefs`, `listPanelBriefs`, and the read-only
  expandable block in the insights view), and the planned `0.8.2` image
  admission and `0.8.3` Phase 4 cutover as **deferred to the next line**
  (owner-gated: D1/D2/D11 for image admission, D10 for the `source: owned`
  default flip, with 1.0.0 after a real week of capture without data loss).
  Every count matches the tagged tree: **537** tests, **18** host Fetch routes
  (nine `GET` and nine `POST`), **5** slash commands, **23** tools (17 with
  `edits: false`), **8** skills, and owned schema **v10**.
- No npm artifact and no publish authorization (D7): the package is tagged in
  this repository (`v0.8.0`, `v0.8.1`, `v0.8.4`) and the npm registry still
  answers **404**. The release trail is verified per tag — `v0.8.0` and
  `v0.8.1` each carry one GitHub Release note derived from its CHANGELOG
  section, and this close adds the `v0.8.4` note.
- Compatibility: the 0.8.x line adds no host peer and no runtime dependency.
  `@deepseek-ai/dsh-llm` was already a declared peer and stays the only host
  service the analysis path calls; `@deepseek-ai/dsh-attachment` is still not a
  dependency because every shipped release is text-only (app / window-title /
  frame-hash metadata, never pixels). No 0.8.x release changes the schema, a
  route, a command, a tool, a skill, a configuration key, or a default; 0.8.4's
  package version is the only `package.json` change.

## [0.8.1] - 2026-11-27

### Added

- **0.8.1 — briefs reading view.** The journal's most condensed text — the
  stored week briefs (with their `Memory health: …` digest) and the native daily
  standups — is readable inside the existing Journal insights view. The change
  is additive: `GET /api/dayflow/insights` gains one `briefs:
  PanelBriefSummary[]` field (kind `day`/`week`, `period_key`, `title`, `body`,
  optional `model` and `memory_health`, `updated_at`), so an older client is
  unaffected and the panel adds no request — still **18** host Fetch routes,
  nine `GET` and nine `POST`.
- New `src/briefs/read.ts` exports `listPanelBriefs`: it reads the journal's
  `briefs` rows plus the most recent native `daily_standup_entries` (each
  standup normalised into a `day` entry), de-duplicates per
  `(kind, period_key)` with the stored brief winning, sorts the newest period
  first, and caps the list at 10 entries. A missing or unreadable journal
  answers `[]` without creating the file, a malformed stored payload is skipped
  rather than thrown, and the read calls no model.
- The insights view gains a read-only **Briefs** block after its other sections:
  each entry is a collapsed row with a `day`/`week` badge, the title, and its
  updated date, and opening it shows the body — the weekly memory-health
  paragraph is part of that body, not a second surface. There is no add row and
  no decision row; when nothing is stored the block keeps a quiet empty line, so
  a default profile shows an empty section and spends nothing.
- No surface change beyond the additive field and the block: no new route,
  command, tool, skill, configuration key, schema version, or host peer, and no
  model call. Tests cover the additive field, the standup normalisation and the
  de-duplication, the ordering and the cap, the empty journal that writes no
  file, the unchanged 18-route set and single-entry test, and both locales.

## [0.8.0] - 2026-11-27

### Added

- **0.8.0 — analysis ledger follow-ups.** `analysis.dailyTokenBudget` is now a
  gate rather than a display: the pipeline reads the day's recorded
  `input_tokens + output_tokens` (summed over `analysis_jobs`) before a window
  starts and again right after each completed call. A run that begins with the
  day already at the cap starts no call, and once a completion puts the day at
  or above the budget every remaining window in the run is skipped with reason
  `budget-tokens` while the run reports `outcome: 'budget'` and
  `budgetKind: 'tokens'`. The call that crossed the budget is paid and stays
  complete: nothing is rolled back, nothing is recomputed, and the budget resets
  only because the 04:00 boundary changes the day key. The call cap stays a
  **pre-call** gate (reason `budget`, `budgetKind: 'calls'`), so the two limits
  stay distinct in the ledger.
- Transient-skip catch-up: new `src/analyse/skips.ts` holds the pure, forward-
  compatible whitelist of configuration-caused skip reasons
  (`analysis-disabled`, `capture-disabled`, `paused`, `consent:none`,
  `provider-unset`, `model-unset`, `consent:provider-not-local`,
  `analyser-unset`), and its bounded `replaySkippedAnalysisWindows` pass requeues
  those rows `skipped → queued` with a conditional update after a non-blocked
  worker tick. Replay is bounded to **today and yesterday** (no older sweep, no replay on
  startup), leaves `attempts` untouched, and keeps the previous reason in
  `analysis_jobs.payload_json` as `replayed_from` / `replayed_at` — `budget`,
  `budget-tokens`, `failed`, and unknown reasons are never replayed.
- The **04:00 day tail**: after that catch-up the worker runs one bounded
  pipeline run for yesterday, so the frames captured between the last
  pre-boundary tick and 04:00 are analysed. The checkpoint
  `analysis_tail_checked_on` in `capture_state` makes it once per Dayflow day; a
  blocked run leaves the checkpoint unwritten (a later consent/provider/model
  fix on the same day still catches up), and a tail throw is logged and recorded
  on the worker's `lastError` without changing today's outcome.
- `GET /api/dayflow/analysis/status` gains one additive field,
  `tokenBudgetExhausted`, and the Journal insights analysis line turns amber
  with **Daily token budget reached** while it is true — still status, not a
  control, and no new route.
- Tests cover the post-call token gate, the skip whitelist and replay audit,
  attempts and budget skips never replayed, the once-per-day tail with its
  blocked retry and throw isolation, the additive status field, and the inert
  default profile; the suite stays network-free on the existing fake analyser
  seam.
- No surface change either: the owned schema stays **v10**, the panel stays at
  **18** host Fetch routes, the **5** commands and **8** skills are unchanged,
  no tool is added, and there is no new configuration key and no changed default
  (`analysis.maxCallsPerDay` 120 and `analysis.dailyTokenBudget` 200,000 keep
  their values). A default profile — capture off or `analysis.consent: 'none'` —
  still makes no model call, and the read-only status route still never creates
  the journal.

## [0.7.6] - 2026-11-27

### Added

- `scripts/cutover-rehearsal.mjs` and `npm run rehearsal`: a fixture-based Phase 4
  cutover dry run that drives the real capture engine (fake provider), the
  analysis pipeline (fake text-only model), the daily brief, the day insight
  pass, the weekly brief and the scheduled weekly lint inside one throwaway
  directory, then reopens the journal and proves 13 table counts survive a
  restart. It prints 20 named checks, never touches the screen or the network,
  and exits non-zero on any mismatch.
- `docs/CUTOVER_REHEARSAL.md`: the written pass/fail checklist for the Phase 4
  rehearsal, its safety boundaries, the optional real-capture day, the rollback
  path, the recorded fixture run, and the 0.7.0 → 0.7.5 config-defaults audit
  (no existing default changed; three keys added, all inert or owner-set).

### Changed

- The 0.7.x documentation was reconciled with what actually shipped: the 0.7.4
  weekly close writes one stored week brief (no weekly reflection and no review
  pass), the memory lint and its digest are 0.7.5's, the journal schemas are
  v8 `analysis_jobs`, v9 `automation_runs` + `briefs`, v10 the `lint` rebuild
  with `briefs.payload_json`, every 0.7.x model call is text-only (images were
  0.8.0 material then, and are deferred to the next line since 0.8.4), and the
  deferred analysis-ledger items landed in 0.8.0.
- GitHub Releases now exist for every 0.7.x tag: `v0.7.1`–`v0.7.5` were
  backfilled by hand with the notes from their CHANGELOG sections, and `v0.7.6`
  is released with this section.

### Fixed

- No npm publication: the line stays tagged and unpublished until the owner
  authorizes D7; the README says so unambiguously.

## [0.7.5] - 2026-11-27

### Added

- The 0.7.5 scheduled memory lint: schema **v10** rebuilds `automation_runs`
  inside one transaction so its `job` CHECK also accepts `'lint'` — every v9 row
  is copied, the rest of the table shape is unchanged, and no data is rewritten —
  and adds a nullable `briefs.payload_json` for the weekly digest (every v9
  brief keeps its row with a NULL payload). `src/automation/lint.ts` runs the
  read-only `lintMemoryClaims` check once a week as part of the weekly close,
  before the week's brief is written so its digest lands in that brief. Each
  finding becomes at most one review **proposal** per claim per week (kind
  `improvement`, through the existing review fingerprint and suppression,
  bounded by the existing daily cap); the pass never supersedes or forgets a
  claim and writes nothing to `memory_claims`. It records one `automation_runs`
  row with `job: 'lint'` and `day` = the week's Monday, so re-running the same
  week is a no-op, and a week with no findings says "nothing to report" instead
  of an empty digest. The week's brief gains a short "Memory health: …" line in
  its body and in `payload_json.memory_health`. That is the safe default for
  lint findings — proposals plus a digest, never an automatic repair; a
  digest-only weekly pass was considered and not taken.
- The lint adds no route, no command, and no configuration key: it rides the
  0.7.4 scheduler and `automation.enabled`/`automation.weeklyOn`, the panel stays
  at 18 host Fetch routes with the same close-state line, and a default profile
  stays inert (the scheduler mounts only with the analysis stack, so a
  capture-off profile runs neither a close nor the lint).

## [0.7.4] - 2026-11-27

### Added

- The 0.7.4 text-only automation slice: the day and the week now close
  themselves. Schema v9 adds two tables — `automation_runs` (one idempotent row
  per attempted day/week close: period, status, attempts, error, timestamps) and
  `briefs` for the stored weekly brief bodies (the daily standup keeps its
  `daily_standup_entries` home; `kind = 'day'` is reserved). The change is
  additive, so an existing journal migrates forward with no schema
  compatibility break and the existing tables and panel payloads are unchanged.
- `src/briefs/`: the daily brief writes the day's standup into
  `daily_standup_entries` (compatible with the standup skill), and the weekly
  brief rolls seven days into `briefs`.
- `src/automation/`: the scheduler closes the Dayflow day at
  `automation.dailyAt` (04:00) and the Monday-anchored week at
  `automation.weeklyOn`, through the analysis consent gate and with no image;
  the new `automation.catchUpDays` (1–30, default 2) bounds how many missed days
  the next start (or sleep wake) catches up, anything older is recorded
  `skipped` instead of replayed, a failed close retries up to the two-attempt
  cap, and `automation_runs` keeps re-running the same day a no-op. The post-close
  insights pass writes one day reflection, at most three review proposals
  (distillation/loop/improvement, confidence ≥ 0.6), memory claims only as a
  kept promotion (never silently active), and the matching long-task sessions
  through `scanTaskHistory` + `attachTaskSession` (a low-confidence match becomes
  a review item); the weekly close writes exactly one stored week brief
  (`briefs`, `kind = 'week'`) — the compressed week record — and adds no weekly
  reflection and no weekly review pass (a weekly reflection is not scheduled on
  the 0.7.x line; the stored week brief is the record). The scheduled weekly
  memory lint and its digest landed later, in 0.7.5, and are described in the
  section above.
- `/dayflow-run-close`: one manual close through the same idempotent store, for
  testing and catch-up.
- `GET /api/dayflow/automation/status` and the panel's **close-state line**: the
  Journal insights view gains a compact line under the analysis line — `Day
  closes 04:00`, the last stored day close and its status, `Week close Mon`,
  and the catch-up window — with a green dot for an enabled schedule (or a close
  running now), amber when the last day close failed, and grey when automation is
  off. The route answers `{automation: {enabled, running, dailyAt, weeklyOn,
  catchUpDays, lastDayClose?, lastWeekClose?, nextDayCloseAt?}}`, derives the
  schedule from the profile when the composition does not inject the scheduler,
  and never creates the journal; the panel is now 18 host Fetch routes (9 `GET`,
  9 `POST`). The line has no button, no new view, and no new header entry, and
  its copy is in both languages.
- The automation pass is a native-capture feature in 0.7.4 and inert on a
  default profile: the scheduler mounts only with the analysis stack
  (`capture.enabled` and `analysis.enabled` plus the host model service), so a
  capture-off profile runs no close; once mounted, `analysis.consent: 'none'`,
  an empty `analysis.provider`, or an empty `analysis.model` records the close
  `skipped` and calls no model.

## [0.7.3] - 2026-11-27

### Added

- The 0.7.3 interactive insights panel: open review items are decided and
  long-task sessions attached or detached in the panel, with no agent turn.
  Three host routes back it — `POST /api/dayflow/review`
  (`{id, decision, note?, forever?, confirm: true}` →
  `{review: {item, task?, memory?}}`), `POST /api/dayflow/tasks/attach`
  (`{id, day, minutes, note?, activity_ids?, confirm: true}` → `{task}`), and
  `POST /api/dayflow/tasks/detach` (`{id, day, confirm: true}` → `{task}`) —
  bringing the panel to 17 host Fetch routes (8 `GET`, 9 `POST`). All three
  require `confirm: true`; an unknown id answers 404, and a malformed body or an
  already-decided item answers 400.
- `src/review-actions.ts`: the decision combination the `journal_review` tool had
  inlined is extracted into `applyReviewDecision`, which decides the item and, in
  the same write, creates the long task for an accepted task proposal or the
  dated memory claim for a kept distillation or loop. The tool and the new
  decide route both call it, so a click and a tool call leave identical state.
- Each waiting review item in the **Journal insights** view now carries a
  decision row: **Keep** for a distillation or loop, **Accept** for an
  improvement or task proposal, plus **Discard** (the negative `discard` or
  `reject` decision for that kind) and **Don't suggest again**. The last asks
  one inline question — **Hide this for good?** with **Confirm** / **Cancel**,
  no browser dialog — and only then stores the hard suppression; a plain
  discard stays soft and may return with materially new evidence. In the task
  row, each linked day sits under **Linked** with its own **Unlink**, which
  detaches the session and leaves the day's activities untouched. Buttons
  disable while a write is in flight, a failed write shows an inline error
  without removing the item, and the loading/error/empty copy is in both
  languages.
- No schema change and no model or LLM dependency: the panel still writes
  through the owned journal's existing write path, and it adds no second view,
  tab, or header button — the single entry point is unchanged. Clearing a hard
  suppression remains an agent-only action in 0.7.x.

## [0.7.2] - 2026-11-27

### Added

- The 0.7.2 analysis runtime, text-only and still inert on a default profile:
  when `capture.enabled` and `analysis.enabled` are both on and the host's model
  service is available, an `AnalysisWorker` runs one tick immediately and then
  every `analysis.intervalMinutes` (1–60, default 5), driving the 0.7.1 pipeline
  through a new host adapter (`src/analyse/host.ts`) over `ctx.llm` — aggregated
  text deltas out, the provider-reported input/output tokens recorded on
  `analysis_jobs`. Ticks never overlap, a failing tick is logged and rescheduled
  instead of crashing the host, and the worker starts and stops with the plugin
  lifecycle. No schema change.
- `GET /api/dayflow/analysis/status` and `src/analyse/status.ts`: the
  enablement and consent decision, the worker state, today's queued / running /
  completed / failed / skipped job counts, the call and token ledger read from
  `analysis_jobs` (not a second counter), the last job time, and the daily
  budgets. A status read never creates the journal.
- The Journal insights panel shows a read-only **analysis line** under the
  capture line: off, waiting for consent, a missing provider or model, paused
  with capture, running, idle, or a stopped worker — with today's failed count,
  the call/token budget (for example `3/120 calls · 12k/200k tokens`), and the
  last job's local time. Once a consent is set it also carries one quiet
  sentence on what leaves the machine (the frontmost app, window title, and
  frame hash — never the image; a `cloud` consent says the metadata leaves the
  Mac). No button and no new view: analysis is enabled in the profile, so the
  panel keeps its single entry point. Both languages carry the new copy, and
  the line falls back to "analysis off" when the route is unavailable.
- `/dayflow-analyze`: one manual analysis tick for the current Dayflow day
  through the same consent gate; a blocked or failed tick returns command text
  rather than throwing into the host.
- Still inert on a default profile: `analysis.consent: 'none'` blocks every
  model call, and a `cloud` or `local` consent needs an explicit
  `analysis.provider` and `analysis.model` — there is no implicit default. A
  window the gate blocks is recorded as a terminal `skipped` job, so enabling
  consent later does not replay it (catch-up is future work), and frames still
  reach the model as app / window-title / hash metadata rather than image bytes.

## [0.7.1] - 2026-11-27

### Added

- The 0.7.1 analysis foundation, verified with fake adapters and **no network
  access**: the owned journal moves to schema v8 with an `analysis_jobs` table,
  and new `src/analyse/` modules turn a day's stored native frames into
  `activities` and `observations`. A pure consent gate runs before any adapter
  call — analysis and capture enabled, capture not paused, `analysis.consent`,
  `analysis.localProviders` for a `local` consent, and an explicitly set
  provider/model — and a blocked window is recorded as a `skipped` job with its
  reason. The pipeline groups frames into windows, sends at most
  `analysis.framesPerWindow` representative frames, validates the model's strict
  JSON object, sessionises adjacent windows, writes idempotently under a
  deterministic window key (`analysis:<job key>`), retries a failed job up to its
  attempts cap, and stops at the per-day call budget. With `capture.keepFramesDays: 0` a
  successfully analysed window's frame files are deleted and their
  `screenshots.file_path` cleared while the row, its key, and its hash stay; the
  engine's retention sweep remains the fallback for frames no job took. There is
  no worker, timer, status route, or real provider call yet (0.7.2), so default
  profiles analyse nothing and no frame leaves the machine.

## [0.7.0] - 2026-11-27

### Added

- Four read tools that close the roadmap Phase 3 read gap, on both the Dayflow
  backend and the owned journal: `dayflow_journal` (the user's own journal entry
  for a day), `dayflow_goals` (the day's focus target and its focus/distraction
  category split), `dayflow_observations` (the per-observation evidence behind
  one activity), and `dayflow_review_ratings` (the user's own focused/distracted
  marks). Observations and ratings are matched to activities by time overlap,
  because Dayflow does not store a card foreign key for those rows.
- The panel's day view now shows the user's own records: the day's focus goal
  with its focus and distraction categories, and the review marks they made on
  the timeline. Both are read only by `GET /api/dayflow/day`; the month and week
  payloads are unchanged, so no extra work happens while browsing the calendar.
- A review queue in the owned journal (schema version 3, `review_items`) with the
  `journal_review` tool and a `review-queue` skill. The agent may propose a
  distillation, loop, improvement, or task proposal with its evidence and
  confidence; keep/accept/discard/reject decisions belong to the user and need
  `confirm: true`. A plain discard or reject is soft and the idea may return once
  the evidence is materially new; `forever: true` hard-suppresses it by
  fingerprint, and `unsuppress` clears that. Confidence below 0.5 is dropped, and
  at most five proposals are kept open per source day.
- Long-task tracking in the owned journal (schema version 4, `long_tasks` and
  `long_task_sessions`) with the `journal_task` tool and a `long-task` skill. A
  task keeps a progress trail of per-day sessions (minutes plus the activity
  records behind them) and reports stalled when an active task has had no new
  session for more than seven days. `suggest` matches a day's activities to
  active tasks by category (+2) and app (+1) overlap, states the reason for each
  match, and never writes; `attach` and `detach` record or correct a session.
  Accepting a `task_proposal` in the review queue now creates the task in the
  same transaction, so a proposal becomes tracked work without a second step.
- A dated memory layer in the owned journal (schema version 5, `memory_claims`)
  with the `journal_memory` tool and a `memory` skill. Claims are history, not
  the present: each carries the day it describes, a change appends a new claim
  and marks the old one superseded (the old row stays for audit), and retrieval
  hides superseded claims unless asked. Kept distillations and loops from the
  review queue become memory automatically; `forget` hard-deletes a claim only
  with `confirm: true`. Search uses FTS5 when the runtime has it and falls back
  to `LIKE` when it does not.
- A budgeted memory context injected as dynamic system context: active long
  tasks and recent, non-superseded memory claims are rendered as dated records
  (never as the present) with a hard 1000-byte cap, a 60-second cache, and
  nothing at all when the journal has nothing worth saying. `memoryContext: false`
  switches it off; an unreadable or missing journal degrades to no injection
  rather than a prompt-assembly error.
- Reflections written back into the owned journal (schema version 6,
  `reflections`) with the `journal_reflection` tool and a `reflection` skill. A
  day or a week can be compressed once into what happened, what repeated, and
  what stalled; the next session reads the stored reflection instead of
  re-deriving it. Saving the same period edits the existing row, a week is
  normalized to its Monday from any day inside it, and deleting one needs
  `confirm: true`.
- A read-only memory lint exposed as `journal_memory` `action: "lint"`: it
  reports contradicting claims on the same subject, older claims overtaken by a
  newer dated claim, claims with no source to trace, and active claims aged past
  180 days. Nothing is repaired automatically; acting on a finding stays a
  supersede/forget decision for the user.
- A **Journal insights** view inside the panel (one of its month/week/insights
  views, not a second tab): it lists active long tasks with progress and stalled
  marks, the open review queue, recent date-stamped memory claims, and stored
  day/week reflections, served by a new `GET /api/dayflow/insights` route over
  the owned journal. The plugin still has exactly one UI entry: one
  conversation-header button and one panel tab. The server never creates or
  migrates a journal just to render the view, and a missing journal renders as
  empty lists instead of an error.
- Human slash commands for quick capture: `/dayflow-task`,
  `/dayflow-remember`, `/dayflow-reflect` write directly to the owned journal
  through the host command registry (hosts without it skip them).
- Inline add rows in the Journal insights view for tasks, memory claims, and
  today's reflection, backed by `POST` routes on the panel API; the review queue
  stays agent-proposed and user-decided.
- After adding a long task from the Insights view, the panel offers to scan the
  last 14 days of activity and link the days whose titles, categories, or apps
  match the task. The scan is a read-only preview; linking writes the task
  sessions (a second link for the same day replaces, not doubles).
- Phase 0 of the native capture port, all off by default and with no analysis
  yet: a `screencapture` capture provider with an optional Swift helper for the
  frontmost app and idle time plus a local smoke script; the `capture`,
  `analysis`, and `automation` configuration blocks (validated, capture
  disabled); schema version 7 with a `capture_state` table; and the panel's
  native capture status — `GET /api/dayflow/capture/status` and
  `POST /api/dayflow/capture/pause`, surfaced as one compact capture line
  (off / on / paused / permission needed, with Pause and Resume) above the
  Journal insights sections. Capture is off by default and no activity can be
  recorded or analysed from it yet.
- Phase 1 of the native capture port: the capture engine. With
  `capture.enabled: true` it starts with the plugin (with or without the panel),
  captures one frame every `capture.intervalSeconds`, and skips paused, locked,
  display-asleep, idle, and `capture.pauseApps` ticks without writing anything.
  Near-identical frames are deduped by a 64-bit dHash distance
  (`capture.dedupeDistance`, with a SHA-256 fallback when the helper is
  unavailable); a stored frame lands under `$DSH_HOME/dayflow/frames/<day>/`
  with one `screenshots` row (`source_id = 'native'`) and `capture_state` resume
  data, capped by `capture.maxFramesPerDay`. A retention sweep runs every
  `capture.retentionCheckMinutes` and keeps at least one day of frames while
  analysis does not exist. Capture stays off by default and nothing is analysed
  yet: no activity cards, no timeline, no briefs, and no insights.
  `npm run native:engine-smoke` drives the real engine against a temporary
  journal and never touches the live one.

### Changed

- The Journal insights view has its own visual language: one tinted accent card
  per source (blue tasks, amber review queue, violet memory, green reflections),
  colored kind badges, dated chips, a small minutes bar per task, inline add rows
  that pick up the section accent, and a gradient introduction card when the
  journal is empty. It follows the harness light and dark themes.

### Fixed

- The importer now maps Dayflow's real `day_goals.focus_target_minutes` column
  into the owned `goals.focus_minutes`; previously an owned journal exposed a
  NULL focus target while Dayflow had the value.
- The system-prompt section now says that `dayflow_journal` and `dayflow_goals`
  return the user's own writing and targets rather than screen content, so the
  model does not treat an on-screen-only timeline as the whole day.
- The npm package no longer ships the build sourcemaps, and a CI check now
  asserts that the tarball contains only shipped files (`lib/`, `skills/`, both
  READMEs, LICENSE), trimming the unpacked package from 3.10 MB to 2.83 MB.
- The panel's insights view keeps the month/week switch in its header, so it is
  no longer a one-way trip: any of the three views can be switched to directly.
- When the journal has nothing to show yet, the insights view explains what it
  will contain instead of showing a single bare line.
- The panel's view switch moved to its own row above the content, so Month,
  Week, and Insights stay visible and clickable at any sidebar width instead of
  the third option being clipped out of the header. A host that does not inject
  the insights reader now shows an explanation instead of a blank pane.

## [0.6.0] - 2026-11-11

### Added

- A plugin-owned SQLite journal at `$DSH_HOME/dayflow/journal.sqlite` with a
  forward-only `schema_version` migration and compatibility views that preserve
  the existing tool and panel payloads.
- `journal_import`, a read-only, additive, idempotent Dayflow importer. It keeps
  stable source IDs, imports timeline/capture/standup and future journal tables,
  and reports unchanged rows plus deliberately skipped data.
- An `owned` backend selected with `source: owned` (or `dayflow: false`), so the
  panel and read tools can run after Dayflow is removed; Dayflow remains the
  default backend for existing profiles.
- Both READMEs open with an 8-second recording of the panel — month calendar,
  week swim lanes with a hover card, and one day in full — captured from this
  project's own week of Dayflow data.
- `scripts/demo/`: the pipeline that produces that recording. It bundles the real
  client half with a replay data source and the three harness primitives it
  imports, drives it through a scripted tour in headless Chromium, and encodes a
  GIF from settled stills. `npm run demo` regenerates both languages; see
  CONTRIBUTING for the steps.
- The demo's fixture is committed already sanitized: `capture.mjs` replaces every
  title and summary with fictional copy while keeping the recorded timings,
  durations, categories, and apps, so the repository never holds a real activity
  title.

### Changed

- The next capability increment is intentionally limited to roadmap Phases 1–2:
  review queues, privacy redaction, long tasks, and memory injection remain
  later minor releases.
- Added the documented `npm run smoke` script and updated the package metadata
  to the `0.6.0` minor line.
- `docs/panel.*.png` and `docs/day.*.png` were re-captured from the same
  fixture, and the separate `docs/week.*.png` stills were dropped in favour of
  `docs/demo.*.png`, so the README's stills and its GIF show one consistent week
  instead of three unrelated ones.

### Fixed

- The plugin no longer implies the journal knows about the world off-screen.
  Dayflow records screen activity, so it cannot say where the user was, whether
  they were at the desk, who they were with, or what happened while the Mac was
  idle or closed. Several places read as if it could:
  - the system-prompt section said to "treat Idle as time away from work", which
    turns a stretch of no captured pixels into a claim about what the user did;
    it now defines Idle as no screen activity and forbids naming an activity for
    it, and states up front that the timeline covers the screen only
  - the `dayflow` skill promised answers about "where their time went" and now
    says what to do when a question is about the physical world: say the
    timeline cannot answer it and offer what was on screen
  - the `weekly-review` skill now warns that a week of low tracked time can be a
    week of meetings, travel, or leave
  - the READMEs claimed a timeline of "what you actually worked on" and asked
    "where did the week go"; both now say screen time, with a section on what the
    journal can and cannot tell you
  - the panel's "No data" and "Recorded, no activity" states now say what they
    actually mean (no capture, or captured with nothing to show) instead of
    reading as "nothing happened"
- The test fixture and the demo copy pool no longer contain cards that only a
  location sensor could produce ("Grocery run", "Away from the keyboard",
  "Lunch and a walk"); personal time is represented as what it is, screen
  activity such as a shopping tab or a news site.
- The `dayflow_timeline`, `dayflow_activity`, and `dayflow_breakdown`
  descriptions state that they return recorded screen time rather than the
  user's whole day.

### Notes

- Tagged as `v0.6.0`. The npm registry release has not happened yet, so the
  checkout install in both READMEs remains the supported path.

## [0.5.1] - 2026-10-26

### Fixed

- `dayflow_status` read the host's real install state, so its tests depended on
  whether the runner had Dayflow: CI (no app, no Homebrew) rendered the setup
  path and failed an assertion written for a recording machine. The probe is now
  injected through the tool runtime, the tests describe the machine they need,
  and a new case covers the uninstalled path.
- Experiment and demo artifacts (`out/`, `scripts/demo/`, demo GIFs) are ignored,
  so a release commit cannot sweep hundreds of megabytes into the repository.

## [0.5.0] - 2026-10-26

### Added

- Setup detection: `dayflow_status` now answers on a machine where Dayflow is
  not installed, returning `setup.ready`, an ordered `setup.missing` list
  (install → open → screen recording → provider → first recording),
  `setup.install_command`, `setup.download_url`, `homebrew_installed`, and
  `database_present`. A missing database is a setup state, not a tool failure.
- `dayflow_install_dayflow`, registered only with `allowInstall: true`,
  installs Dayflow through `brew install --cask dayflow` after an explicit
  `confirm: true`. It runs one fixed command without a shell, never opens the
  app, and reports the Homebrew output tail on failure.
- The `onboarding` skill now walks the user through those steps and treats the
  installer as optional, so a profile without `allowInstall` gets the command or
  the download page instead.

### Changed

- `dayflow_status` gained `database_present`; the capture counters read zero when
  there is nothing to read instead of failing the call.

## [0.4.0] - 2026-10-23

### Added

- Site icons on the panel: every week card and day-detail row now shows the
  favicon of the app or site it was recorded from, falling back to a lettered
  tile in the category colour.
- `GET /api/dayflow/icon?domain=…`, which fetches one `favicon.ico` per domain on
  first use, caches it under `$DSH_HOME/dayflow-icons`, and serves it with a
  week-long cache header. This is the plugin's only outbound request: no
  cookies, no referrer, loopback and bare-IP names refused, 4 s timeout, and
  256 KB cap.
- An `icons` configuration switch (default `true`); `false` makes no request and
  also ignores already-cached icons.

### Changed

- Week cards keep their title readable next to the badge: the title is the only
  child that may shrink, so a long host name never squeezes it to one character.

## [0.3.1] - 2026-10-23

### Fixed

- The week view stepped through its seven days by adding 86,400,000 ms per day,
  which lands on the wrong date across a daylight-saving boundary (for example
  Berlin's late-October change returned a six-day week). It now steps by
  calendar day and resolves each day with the 4 AM window, so DST weeks keep
  seven days.
- The week-layout tests built cards from fixed `+08:00` offsets, so they failed
  on a UTC runner. They now build local dates, and the suite passes in UTC,
  Berlin, New York, Kolkata, Auckland, and Lord Howe.

## [0.3.0] - 2026-10-23

### Added

- A **Week** view beside the calendar: seven day columns over one hour axis, with
  each activity drawn as a card placed at its time and tinted by its category
  colour, matching Dayflow's own weekly timeline.
- `GET /api/dayflow/week?date=YYYY-MM-DD`, returning seven consecutive
  `PanelDay` payloads anchored on Monday, so the week view needs no client-side
  merging across month boundaries.
- Packed lanes for overlapping cards, a minimum card height so short blocks stay
  readable, a data-driven hour axis with `−`/`+` zoom, a sticky header row, a
  tinted today column with a date badge, an inline category legend, and a weekly
  tracked total.
- Hover cards on week cards (day, time range, duration, apps, summary) and
  click-through to the day detail.
- A **Month / Week** segmented switch in the panel header; switching keeps the
  selected day marked in both views.

### Changed

- The panel body now owns the view state, so the day detail returns to whichever
  view opened it.

## [0.2.1] - 2026-10-22

### Added

- Desktop App compatibility metadata: `dsh.compatibility.dshReleases` declares
  `0.2.0-rc.2` and `0.2.1-rc.2` compatible, and `dsh.client.inject` names the
  client packages whose services the panel's slots come from.
- Peer declarations for `@deepseek-ai/dsh-client-connection`,
  `@deepseek-ai/dsh-client-ui-primitives`, `@deepseek-ai/dsh-client-locale`,
  `@deepseek-ai/dsh-client-ui-conversation`,
  `@deepseek-ai/dsh-client-ui-sidebar-right`, `react`, and `react-dom`, so the
  manifest's requirements match what the two halves actually import.

### Changed

- The development cohort moves to DSH `0.2.1-rc.2` (`cordis` 4.0.5,
  `schemastery` 3.18.5), and the panel type-checks against the real
  `@deepseek-ai/dsh-client-ui-primitives` types instead of a local shim.

### Notes

- Verified on both `0.2.0-rc.2` and `0.2.1-rc.2`: the tool-definition surface,
  the skill registry, the system-prompt sections, and the exact Fetch-route
  signature are unchanged across that corridor, and the client platform table
  still exposes React, React DOM, and the UI primitives.

## [0.2.0] - 2026-10-20

### Changed

- The Web panel is now a month calendar. Every day is a segmented ring sized by
  that day's category minutes, with hover cards, click-through day details,
  category filters, day stepping, and a layout that follows the pane width and
  switches from hover to tap on touch devices.
- `PanelDay.pending_batches` and `PanelDay.last_capture_at` now describe the day
  itself rather than the process-wide backlog and the newest capture anywhere.
- The conversation-header toggle collapses to an icon below 720px, where the
  header runs out of room.

### Added

- `GET /api/dayflow/month?month=YYYY-MM`: one `PanelDay` per calendar day, plus
  the month, today, and timezone. Day states are derived from `tracked_minutes`,
  `pending_batches`, and `last_capture_at`, so quiet days, days with no captures,
  and days still being analyzed never render as zero activity.
- Tests for the month payload and route, per-day capture and backlog queries,
  month math, localized formatting, and the Monday-first calendar grid.
- Localized documentation screenshots for the calendar and the day view.

### Fixed

- Chinese timestamps in the panel and hover cards now use a 24-hour clock.

## [0.1.0] - 2026-10-19

### Added

- Eight read tools over Dayflow's local SQLite database: `dayflow_timeline`,
  `dayflow_activity`, `dayflow_breakdown`, `dayflow_search`, `dayflow_daily`,
  `dayflow_weekly`, `dayflow_categories`, and `dayflow_status`.
- Six editing tools over Dayflow's Unix-socket bridge, gated by the app's own
  "Allow edits" switch: `dayflow_update_activity`, `dayflow_delete_activity`,
  `dayflow_create_category`, `dayflow_update_category`,
  `dayflow_delete_category`, and `dayflow_set_goal`.
- Four skills registered at runtime: `dayflow`, `onboarding`, `standup`, and
  `weekly-review`.
- A system-prompt section documenting the 4 AM day boundary, `Idle`/`System`
  handling, analysis lag, and the untrusted-content boundary.
- An optional Web panel: a conversation-header button opens a right-Sidebar tab
  with the day's category bar and activity cards, drawn with the harness's own
  primitives and design tokens. `panel: false` removes its entry points.
- Two host routes behind the panel, `GET /api/dayflow/day` and
  `GET /api/dayflow/panel`, registered through the connection service so they
  inherit the browser-trust fence and session cookie.
- A browser half built as a lazy-CJS `__ModuleLoader__` bundle with esbuild,
  using only the harness's frozen platform modules (React and the UI
  primitives) and no runtime dependencies.
- A bundle patch so `dsh plugin add` mounts the plugin, plus `databasePath`,
  `agentSocket`, `edits`, `skills`, and `searchLimit` configuration.
- Tests covering day and week boundaries, SQL semantics, the stable payloads,
  preference parsing, the socket protocol, error codes, plugin composition, the
  panel payload and routes, panel formatting, and the built client bundle's
  registration contract (67 tests).

[Unreleased]: https://github.com/tailong-wu/dsh-plugin-dayflow/compare/v0.15.0...HEAD
[0.15.0]: https://github.com/tailong-wu/dsh-plugin-dayflow/compare/v0.14.0...v0.15.0
[0.14.0]: https://github.com/tailong-wu/dsh-plugin-dayflow/compare/v0.13.0...v0.14.0
[0.13.0]: https://github.com/tailong-wu/dsh-plugin-dayflow/compare/v0.12.0...v0.13.0
[0.12.0]: https://github.com/tailong-wu/dsh-plugin-dayflow/compare/v0.11.2...v0.12.0
[0.11.2]: https://github.com/tailong-wu/dsh-plugin-dayflow/compare/v0.11.1...v0.11.2
[0.11.1]: https://github.com/tailong-wu/dsh-plugin-dayflow/compare/v0.11.0...v0.11.1
[0.11.0]: https://github.com/tailong-wu/dsh-plugin-dayflow/compare/v0.9.2...v0.11.0
[0.9.2]: https://github.com/tailong-wu/dsh-plugin-dayflow/compare/v0.9.1...v0.9.2
[0.9.1]: https://github.com/tailong-wu/dsh-plugin-dayflow/compare/v0.9.0...v0.9.1
[0.9.0]: https://github.com/tailong-wu/dsh-plugin-dayflow/compare/v0.8.4...v0.9.0
[0.8.4]: https://github.com/tailong-wu/dsh-plugin-dayflow/compare/v0.8.1...v0.8.4
[0.8.1]: https://github.com/tailong-wu/dsh-plugin-dayflow/compare/v0.8.0...v0.8.1
[0.8.0]: https://github.com/tailong-wu/dsh-plugin-dayflow/compare/v0.7.6...v0.8.0
[0.7.6]: https://github.com/tailong-wu/dsh-plugin-dayflow/compare/v0.7.5...v0.7.6
[0.7.5]: https://github.com/tailong-wu/dsh-plugin-dayflow/compare/v0.7.4...v0.7.5
[0.7.4]: https://github.com/tailong-wu/dsh-plugin-dayflow/compare/v0.7.3...v0.7.4
[0.7.3]: https://github.com/tailong-wu/dsh-plugin-dayflow/compare/v0.7.2...v0.7.3
[0.7.2]: https://github.com/tailong-wu/dsh-plugin-dayflow/compare/v0.7.1...v0.7.2
[0.7.1]: https://github.com/tailong-wu/dsh-plugin-dayflow/compare/v0.7.0...v0.7.1
[0.7.0]: https://github.com/tailong-wu/dsh-plugin-dayflow/compare/v0.6.0...v0.7.0
[0.6.0]: https://github.com/tailong-wu/dsh-plugin-dayflow/releases/tag/v0.6.0
[0.5.1]: https://github.com/tailong-wu/dsh-plugin-dayflow/releases/tag/v0.5.1
[0.5.0]: https://github.com/tailong-wu/dsh-plugin-dayflow/releases/tag/v0.5.0
[0.4.0]: https://github.com/tailong-wu/dsh-plugin-dayflow/releases/tag/v0.4.0
[0.3.1]: https://github.com/tailong-wu/dsh-plugin-dayflow/releases/tag/v0.3.1
[0.3.0]: https://github.com/tailong-wu/dsh-plugin-dayflow/releases/tag/v0.3.0
[0.2.1]: https://github.com/tailong-wu/dsh-plugin-dayflow/releases/tag/v0.2.1
[0.2.0]: https://github.com/tailong-wu/dsh-plugin-dayflow/releases/tag/v0.2.0
[0.1.0]: https://github.com/tailong-wu/dsh-plugin-dayflow/releases/tag/v0.1.0
