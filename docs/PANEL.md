# Web panel

[← Back to README](../README.md)

The plugin can also draw the month and the week inside the DSH Web GUI. The panel
is optional in both senses: nothing appears until you open it, and a profile can
switch its entry point off entirely.

![The Dayflow month calendar in the dsh right Sidebar](panel.en.png)

## Month calendar

- Open it from the **Dayflow** button in the conversation header. It collapses to
  an icon when the header runs out of room.
- Every day is one segmented ring: each arc is a category, sized by its share of
  the day and drawn in the user's own colours. The centre shows the date and the
  tracked time.
- **A day's state is never faked.** A day with no captures draws only a faint
  dotted track; a captured day with nothing to show draws a plain track; a day
  whose analysis is still queued pulses amber; a recorded day draws its arcs.
  Missing data is not zero activity.
- **The calendar also marks the user's own records, read-only.** A day with a
  stored goal carries a compact goal marker, and a day with review marks
  carries a few small rating dots in the focused, neutral, and distracted
  colours, labelled with the full count; the day's hover card adds the goal
  summary plus each mark's time range and label. A day with neither draws no
  marker, no dot, and no placeholder, so a profile without goals or marks looks
  exactly as before. Both arrive inside the existing `GET /api/dayflow/month`
  answer — the same records and semantics as the day view, with `goal` `null`
  and `ratings` `[]` when the user recorded nothing — so the calendar adds no
  request, no route, no entry point, and no model call.
- Hovering a day shows its total, category split, and the two longest activities;
  hovering one arc shows that category's name, duration, and share. The card
  clamps to the viewport and flips above the anchor near the bottom edge.
- Clicking a day opens it: totals, filter chips, and the timed activity list.
  Clicking a chip filters the list; **Clear filter** restores it.

## Week swim lanes

A **Month / Week** switch in the header swaps the calendar for Dayflow's own
weekly timeline: seven day columns over one hour axis, each activity drawn as a
card placed at its time and tinted with its category colour.

![The Dayflow week swim lanes](demo.en.png)

- The axis follows the data: it starts an hour before the week's first activity
  and ends an hour after its last, so a workday fills the pane instead of a
  4 AM-to-midnight strip. `−`/`+` zoom the axis.
- Overlapping cards share the column in packed lanes instead of covering each
  other, and a card keeps a minimum height so a five-minute block stays legible.
- Today's column is tinted, its date sits in a filled badge, and the header row
  stays pinned while the week scrolls.
- Hovering a card shows its day, time range, duration, apps, and summary;
  clicking it opens that day's detail. `‹`/`›` step weeks and **This week**
  returns to the current one.
- The week header totals the tracked time, and the category legend above the
  grid names every colour in use.
- Each day column also carries that day's own records in a compact meta row: a
  goal chip when the user set a goal, and small rating dots when they marked
  stretches of the day. A day with neither leaves the row empty instead of
  reserving space, and the row never covers the activity cards; a narrow
  sidebar wraps it. It is read-only like the calendar: no control and no extra
  request, because the fields ride in the existing `GET /api/dayflow/week`
  answer (`goal` `null` and `ratings` `[]` when empty). The panel still has one
  entry and four views, and the week surface adds no route.
- Every card carries the icon of the site or app it was recorded from, and falls
  back to a lettered tile in the category colour when a site has no favicon.

## Day view

![One day open in the panel](day.en.png)

- In the day view, `‹`/`›` step days, `⟳` refreshes, and the back arrow (or
  Escape) returns to the calendar with that day still marked as selected.
- The day view also shows the user's own records for that day: the focus goal
  with its focus and distraction categories, or a quiet "no goal" line, with a
  **Set goal**/**Edit goal** form (focus minutes, optional distraction limit, and
  the day's focus/distraction categories) that writes the goal; and the
  review marks they made on the timeline. The month and week answers carry the
  same records per day (see above), so their views mark them without another
  fetch; opening a day still shows the full goal card and the review-mark list.
- On touch devices hover is replaced by tap: a tap opens the day, and the back
  control sits in the day header.

### Quick look

- **Every card carries a play entry.** A small **Quick look** button sits in
  the card's quiet action row, beside **Edit**/**Delete** when the card is
  editable. It opens a read-only overlay and is never gated by
  `edits_enabled`, so a Dayflow profile with **Allow edits** off keeps it.
- **The media is read lazily.** Opening the overlay is the only time the panel
  sends `GET /api/dayflow/card/media?record_id=N`; opening a day never scans
  media, and closing the overlay aborts a request still in flight. The answer
  picks one of three kinds for the card's time range:
  - **video** — replays the clips recorded inside the card's time range,
    served read-only from this Mac. Since 0.14.0 there are two sources and the
    profile picks the truer one: an **owned** profile prefers the plugin's own
    native recording (finalized segments under
    `<journal dir>/videos/<day>/<startMs>-<endMs>.mp4`, played through the media
    route's additive `kind=native_video`) and falls back to the app's imported
    clips; a **Dayflow** profile prefers the clips the app recorded for that
    card (`~/Library/Application Support/Dayflow/recordings`) and falls back to
    the plugin's recording. The two sources are never mixed in one answer —
    every video segment carries an additive `source: 'native' | 'dayflow'` — and
    the
    selected clips play in order in one player; a finished clip advances to the
    next and stops on the last instead of looping, and **‹**/**›** step
    previous/next with wrap-around. The caption under the player is `2 / 3`
    plus that clip's capture time when one was stored, and the head reads the
    card's title, its time span, and the segment count and total size
    (`3 segments · 12.4 MB`).
  - **frames** — when no video overlaps the card, a **native card** plays the
    plugin's own captured JPEG frames as a one-second slideshow. It starts
    playing when the overlay opens; **Play/Pause** stops and resumes the timer,
    and **‹**/**›** step through the frames with wrap-around, while a one-frame
    card has nothing to advance to. Each frame's alt text is `Frame 2 of 7`,
    and the same `2 / 3 · 9:12 AM` caption carries its capture time.
  - **none** — the card exists but no servable media was found: the overlay
    reports **No media to look back at** and explains that the imported Dayflow
    recording may not be on this Mac and native capture stored no video or
    frames for it.
- **A read that fails is explained in place.** The overlay is one shell with
  loading, empty, and error states; a media read that fails shows the host's
  shortened reason and a **Retry**, and a clip that fails to load keeps its
  player with a retry that asks for the bytes again. The bytes are
  served by the same-origin `GET /api/dayflow/media` route (see
  [Panel routes and icons](#panel-routes-and-icons)), so the overlay hands each
  segment URL to `<video>`/`<img>` and never builds a path itself.
- **Closing is always available.** The close button, Escape, and a backdrop
  press all dismiss the overlay; focus moves to the close button on open and
  returns to the card's play entry on close. The overlay is a dialog over the
  day view — not a tab, view, or second entry point — and it adds no header
  control.
- **It is read-only throughout.** Quick look writes neither journal nor app
  data: it opens the active backend read-only, stats the files its
  `screenshots` rows point at (and, for a native card, lists the plugin's own
  recording segments), and serves their bytes. It never moves,
  deletes, or manages a recording, never writes Dayflow's database, and never
  uploads a video for analysis — the media is read from this Mac. A card whose
  imported recording was deleted or moved goes to the empty state instead of
  failing the day view (see
  [MIGRATION.md § After the switch](MIGRATION.md#4-after-the-switch)).

### Card review and edit

- Every card in the day view also carries the two quiet review controls,
  **Edit** and **Delete**, when `edits_enabled` is true. Edit replaces the card
  with an inline form — a title input (up to
  200 characters) and a category select drawn from the day's own categories —
  with **Save** and **Cancel**. Delete replaces the card with an inline
  confirmation, **Delete this card? It also removes its observations. This
  cannot be undone.** / **删除这张卡片？其背后的观测也会一起删除，且无法撤销。**,
  plus **Delete** and **Cancel**; there is no browser dialog. Both are real
  writes, never an agent turn.
- **The day payload's `edits_enabled` decides whether the controls exist.** An
  **owned** profile reports `true` — there is no app switch, because the plugin
  writes its own journal — and a **Dayflow** profile keeps the app's own
  **Allow edits** switch, so when it is off the controls are hidden and the
  [Settings view](#settings-view) hint applies. The `edits` switch there is a
  different thing: it registers the plugin's editing tools for the agent — it
  is not this app-side gate.
- **A successful write refetches the day route.** The day payload is the single
  source of truth for the card list, the totals, and the category chips, so the
  row stays busy and its controls disabled until that read settles, and an
  edit or a delete is reflected in the cards, totals, and chips together. A
  cancelled form sends nothing; the previous card values come back unchanged.
- **A later import cannot undo the review.** An owned update edits the
  `activities` row in place (its `source_id` is kept, so an imported card stays
  imported), and an owned delete soft-deletes the card and its observation rows
  (`is_deleted = 1`, nothing is hard-deleted); both stamp `_local_edit` /
  `_local_deleted` markers into the card's `payload_json`. The importer skips a
  row that carries a marker — reporting it as `locally edited` / `locally
  deleted` — so a repeat import cannot overwrite an edited card or resurrect a
  deleted one, while imported rows the user never touched keep updating exactly
  as before. On a Dayflow profile the bridge owns the write, so there is no
  imported copy to protect.

## Journal insights

- The panel's month/week switch has a third view, **Journal insights**: it lists
  what the agent has learned — active long tasks (with progress and stalled
  marks), the open review queue, recent date-stamped memory claims, stored
  day/week reflections, the stored day and week **briefs** (read-only; see
  [Briefs in the panel](#briefs-in-the-panel)), and the recent **close history**
  of the scheduled closes (read-only; see
  [Close history in the panel](#close-history-in-the-panel)). It is a view
  inside the panel, not a second tab or button, so the plugin keeps one entry.
  The task, memory, and reflection blocks also take an inline add, and a newly
  added task can be offered a history scan (see
  [Quick capture](QUICK_CAPTURE.md)); the review queue has no add row — its
  items are the agent's proposals — but each one can be decided in place, and a
  task session can be unlinked (see below).
- Above those sections sit three quiet status lines. The first is the native
  capture strip (permission, today's frame count, Pause/Resume). Since 0.14.0
  the Pause/Resume button still writes the journal flag first and then forwards
  to the mounted capture engine, so an enabled recorder finalizes its open
  video segment within about a second instead of at the next capture tick. The
  second
  reports the **analysis worker** as read-only: off, waiting for consent, a
  missing provider or model, paused with capture, running, idle, or a stopped
  worker; today's failed count; the call and token budget (for example
  `3/120 calls · 12k/200k tokens`); and the last job's local time. Once a
  consent lets analysis call a model it also states, in one quiet sentence,
  what leaves the machine — the frontmost app, window title, and frame hash,
  never the image — and a `cloud` consent adds that this metadata leaves the
  Mac while no image is sent. It has **no button** of its own — the analysis
  consent is written in the profile, by the first-run card's one-click
  analysis action (see [First-run setup](#first-run-setup)), or in the
  [Settings view](#settings-view) — so the panel keeps its single entry point
  and the line stays status. When the status
  payload's additive
  `tokenBudgetExhausted` is true, the line turns **amber** and reads
  **Daily token budget reached**, with the hint that analysis resumes tomorrow
  or immediately if `analysis.dailyTokenBudget` is raised — the call that
  crossed the budget was already paid, and a token-budget skip is never
  replayed. That state is drawn before the stopped-worker and running/idle
  tones — the stop is about the day's spend, not the worker — and it is
  still status, not a control: no button and no new route (the budget itself
  is one field in the [Settings view](#settings-view)). Since 0.15.0 the
  model summary can also name a **direct endpoint**: the line shows the
  endpoint's label (or host) and model instead of the host pair, and when a
  configured endpoint is not in use because the composition had to fall back,
  the summary's additive `endpointFallback` reason is what the line explains,
  so a configured endpoint never silently disappears.
- The third line is the **close-state line**: one compact row under the
  analysis line that reads `Day closes 04:00`, the last stored day close and
  its status (`last close Nov 26 complete`), `Week close Mon`, and
  `catch-up 2 days` (the `automation.catchUpDays` window). Its dot is green
  for an enabled schedule (or a close running now), amber when the last day
  close failed, and grey when automation is off; a failed or missing read
  degrades to the quiet grey line instead of an error. Like the analysis line
  it is status, not a control: no button, no view of its own, no header entry,
  and the copy is in both languages. The weekly close's stored brief carries a
  short **memory health** digest in its body and `payload_json`, and 0.8.1
  makes it readable: the week brief appears in the insights view's **Briefs**
  block with that digest inside its expanded body (see below). The close-state
  line itself still reports only the schedule and the last week close — it adds
  no route, line, or button.

### Storage

- A compact **Storage** block sits after the three status lines (below the
  first-run card when it is shown), above the insights sections. It is the
  read-out of the plugin's own media storage — the frame files under
  `<journal dir>/frames` and, since 0.14.0, the native recording segments under
  `<journal dir>/videos` — and the one place the panel can delete them.
- **It is lazy.** The block is a collapsed title until the reader opens it, and
  opening it (or **Retry** after a failed read) is the only time
  `GET /api/dayflow/storage` is sent. It is not one of the mount-time status
  probes and not part of the `GET /api/dayflow/insights` payload, so neither
  the first-run probe nor the journal's own load pays for the directory walk.
- Open, it reports the frames on disk and their total size (binary units such
  as `412 frames · 86.1 MB`), the number of day directories that hold them, the
  oldest and newest frame (in the panel's local date and time), today's native
  frame count, and the last retention sweep (or **Never**). On a 0.14.0 host it
  also shows a **Recordings** group for the plugin's own video: the finalized
  segments on disk (`86 recordings · 1.2 GB`), the days that hold them, the
  oldest and newest segment start, and the recordings directory path (or the
  empty state **No recordings on disk yet.** / **The recordings directory does
  not exist yet.**). The **retention** read-out names both windows —
  `keepFramesDays` days for frames and `videoKeepDays` days for recordings (or
  **Off (0 days)**), swept every `retentionCheckMinutes` min, read-only, with
  **Set frames and video retention in Settings** as its only pointer — and the
  absolute frames directory. **Retention is not editable here**: the panel keeps
  its one form in the [Settings view](#settings-view), and
  `retentionCheckMinutes` stays a profile-only key. An older host's answer has
  no recordings fields, and the block then renders exactly the frames-only
  read-out it did before.
- **The read counts only the plugin's own storage.** It walks the two
  directories without reading a file and reads the owned journal's native
  screenshot rows (`source_id = 'native'`); imported Dayflow screenshot rows are
  never counted, and the app's own `recordings` directory is not part of this
  block. Only finalized segments (`<day>/<startMs>-<endMs>.mp4`) are counted
  as recordings — an in-progress or crashed hidden temporary is never served or
  counted. A missing directory reads as zeros, an existing empty one reads its
  empty state, and a missing journal reads as an empty journal side — none of
  them is created by the read.
- **Clean up** offers a target and a mode behind an inline confirmation, never
  a browser dialog. The targets are **Frames**, **Recordings**, and **Frames and
  recordings** (the last only when both roots hold files); each target's two
  modes are **Delete … older than retention**, which asks with the effective
  window(s) in days, and **Delete all …**, which asks with the exact count and
  size that mode would remove. The question ends **This cannot be undone.**, and
  only **Delete** sends the cleanup; **Cancel** sends nothing. While it runs the
  button reads **Deleting…**; the result line is split by root — **Removed 412
  frames (86.1 MB).**, **Removed 86 recordings (1.2 GB).**, or both — from the
  same answer that carries the fresh storage read, so the numbers and the
  result arrive together. A failed cleanup shows its reason inline and leaves
  the buttons usable for a retry.
- **What a cleanup leaves alone.** Frames delete frame files only: the owned
  journal's cards and observations are kept (the native rows stay; only their
  `file_path`/`file_size` pointers are cleared), and analysis simply skips a
  frame that was removed before it read it. Recordings delete finalized mp4
  segments only — video has no journal rows, so no row is touched — and never
  mix with frames in one target's count. Both modes use the capture engine's
  one-day floor (`max(capture.keepFramesDays, 1)` for frames,
  `max(capture.videoKeepDays, 1)` for recordings), so a cleanup can never
  delete the current day's evidence; a second identical run removes zero. A
  missing root is a successful no-op that creates nothing, the Dayflow app's
  database and recordings are never touched, and nothing in the block deletes
  outside the plugin's own two roots.
- The block adds the two routes in
  [Panel routes and icons](#panel-routes-and-icons) and **no other surface**:
  no schema change, no new entry point, and no model call. The four video
  settings themselves are edited in the [Settings view](#settings-view).

### First-run setup

- The first-run card appears under the capture strip, above the analysis line.
  It is shown in the three states where the setup still owes something: while the
  host reports `first_run` — capture off, no Dayflow database at the configured
  path, and no plugin-owned journal yet; while it reports `migration_needed` —
  the Dayflow database **exists** at the configured path but the plugin-owned
  journal holds no activity, so the app's history can be imported; and after
  setup has begun, while capture is on but analysis has **neither a consent nor
  a model**. The second and third states keep the card reachable: enabling
  capture clears `first_run` on the next start, so a card gated on `first_run`
  alone would vanish with its analysis action still unclicked, and an
  existing-Dayflow profile is never on a first run at all. A default profile, a
  profile that has finished the setup, and a profile whose capture is
  deliberately off after the first run never see it (turning capture off does
  not resurrect the prompt). It is part of the same **Journal insights** view,
  so it adds no tab, no header button, and no second entry point, and its state
  is derived from the host's two status reads on every render, never persisted.
- **The migration state is the existing-Dayflow start.** While the host reports
  `migration_needed` — derived as "the Dayflow database exists at the configured
  path and the owned journal's `activities` count is 0" (an absent journal counts
  as empty; the status read creates no file) — the card takes the migration
  title/body and its one action, and the first-run capture and analysis actions
  and the four setup steps are withheld, because the import itself switches
  capture on and the analysis step only becomes reachable after the restart. The
  title is **Replace the Dayflow app** / **迁移并取代 Dayflow app** and the body
  says one import copies the app's recorded history into the plugin's own
  journal, switches the source to that journal, and turns native capture on —
  **about 8–15 seconds, once** — with the Dayflow app and its database left
  untouched. The action is **Import Dayflow history and switch** / **导入 Dayflow
  历史并切换**; while the synchronous import runs the button is disabled and
  reads **Importing…** / **正在导入…**; on success the card reports **Imported
  {rows} rows into the owned journal.** / **已向原生日志（owned）导入 {rows}
  行记录。** and says the plugin restarts with the owned journal as its source,
  asking for a panel reload (it does not reload itself); on failure it shows
  **Could not import the Dayflow history** / **无法导入 Dayflow 历史** plus the
  host's shortened reason inline and leaves the button in place — a retry is
  safe because the import is additive and idempotent. The README /
  [CONFIGURATION.md](CONFIGURATION.md) / [PROVIDERS.md](PROVIDERS.md) links stay.
- **After the migration the analysis step is still the original card.** The
  import writes only the cutover (`source: owned` plus `capture.enabled: true`)
  and never an analysis key, so after the restart `migration_needed` is false,
  capture is on, and the same card switches to its existing **Finish enabling
  analysis** / **完成分析启用** state with **Enable cloud analysis** as the one
  action. The analysis action stays the shipped `POST
  /api/dayflow/analysis/setup`; the migration adds no second analysis surface and
  no new card.
- The panel opens on the **month** calendar and the card lives only in
  **Journal insights**, so the setup states are taken to that view. The panel
  reads the existing capture status once at mount; when it reports `first_run`
  true **or `migration_needed` true** and the reader has not switched views
  themselves, the panel selects **Journal insights**, so the card is on screen
  without a click. The migration signal is there for the opposite reason a first
  run needs it: an existing-Dayflow profile's calendar still shows the app's
  data, so without the redirect it would open on a view that hides the one
  replacement action it owes. The probe never blocks the first paint, and the
  reader's own switch — to **Month**, **Week**,
  or **Journal insights** — wins and is never overridden for the rest of the
  panel session. A failed capture-status read leaves the month calendar in place
  with no error from this behaviour, and a host whose status predates the
  additive fields keeps month as well; no view preference is stored, so the
  default view is still month and a profile that is not in a setup state opens
  on month as before. It is a selection inside the existing views: no tab,
  header control, entry point, route, copy, or persisted setting is added, and
  the one added request is a mount-time read of the existing capture-status
  route.
- The card lists the four setup acts — the macOS Screen Recording permission,
  `capture.enabled`, `analysis.consent` with a provider/model pair, and the
  automatic switch of the source to the owned journal once no Dayflow database
  is present — and links the README, [CONFIGURATION.md](CONFIGURATION.md), and
  [PROVIDERS.md](PROVIDERS.md). The Screen Recording permission stays a macOS
  act, and a `local` consent, a specific provider/model pair, a named
  `analysis.models` entry, and the source selector are edited in the profile
  or in the [Settings view](#settings-view), not by the card; **the card
  performs the setup acts itself** — the capture switch, the analysis
  consent with the host's default model pair, and, in the migration state, the
  history import plus the source/capture cutover (the migration state names that
  equivalent act for a profile whose Dayflow database does exist, instead of the
  four first-run steps). In the card's first state both
  setup actions are offered; in the second state only the step that is left is
  rendered; in the migration state the one import action replaces both for that
  start.
- **The card's title and body name the step that is left.** While capture is off
  it keeps the full first-run copy — **Set up native capture** /
  **设置原生采集**. Once the reloaded status reports `capture.enabled: true` it
  switches to **Finish enabling analysis** / **完成分析启用**, with a body that
  says native capture is already on and the button turns analysis on. While
  `migration_needed` is true the migration title/body take precedence over both
  states (see above). The four setup steps, the docs links, and the footnote
  stay in the first two states; only the actions and the analysis note for steps
  already done are dropped, and the migration state withholds the steps and the
  footnote instead.
- **Start native capture** is the card's first control, in both languages. It is
  rendered only while the host reports `capture.enabled: false`, so the card's
  second state never offers the write that is already done. While the request is
  in flight the button is disabled and says it is enabling; on success the card
  says capture is enabled and that the plugin restarts, and asks the user to
  reload the panel (the action does not force a reload); a failure shows the
  host's short reason inline, shortened to one line, and the button stays usable
  so a retry is one click.
- The card is **permission-aware**, and a denied Screen Recording permission is
  its one amber state. It reads the capture status' existing `permission` field —
  the same `granted` / `denied` / `unknown` probe the capture strip shows — and
  when it reports `denied` the card takes the warning tone, adds a warning that
  names the macOS path (**Screen Recording is blocked** / **屏幕录制未获授权**:
  allow **DeepSeek Harness** in System Settings → Privacy & Security → Screen
  Recording, then reload the panel, because until it is allowed native capture
  cannot record this Mac), and renders **Start native capture** **disabled**,
  labelled **Screen Recording permission is off** / **屏幕录制权限未开启**. The
  warning also links straight to that pane: **Open System Settings** /
  **打开系统设置** is an anchor to
  `x-apple.systempreferences:com.apple.preference.security?Privacy_ScreenCapture`
  that opens System Settings' Screen Recording pane in a new tab
  (`rel="noreferrer"`). It is a browser navigation to the macOS URL scheme, not a
  fetch — the panel sends no request and adds no route — and the
  written path stays for a host that does not handle the scheme. The action stays
  on screen rather than vanishing, so the card keeps the step and
  says why it cannot be pressed: the route's write would still set
  `capture.enabled: true` by design, but macOS would hand the recorder no frames,
  so a switch that cannot record would look enabled anyway. After the permission
  is granted and the panel reloaded, the same button is a one-click retry; the
  warning is derived on every render, is never persisted, and a `granted`
  permission keeps the shipped card unchanged.
  **`unknown` is not treated as a denial** — a host that could not probe the
  permission keeps the action rather than hiding a step the user may already have
  granted. The migration action is **not blocked**: the import reads the Dayflow
  app's database and never records the screen, so **Import Dayflow history and
  switch** stays usable while permission is denied, and the migration state's
  warning adds **The import below still works without the permission; capture
  starts once Screen Recording is allowed.** /
  **下面的导入在未授权时仍可用；屏幕录制授权后采集才会开始。** — the import
  still turns `capture.enabled` on, which is exactly why the note says when
  recording starts. The warning is a state of the existing card, not a third
  setup step: it adds no route, no capture-status field, no stored state, no new
  view, and no default change.
- The first button submits `POST /api/dayflow/capture/enable` (see
  [Panel routes and icons](#panel-routes-and-icons)). It writes only
  `capture.enabled: true` into the current profile patch through the host's
  config editor, which the plugin composition injects — the panel route never
  reads or writes the profile file — and it never sets `analysis.consent`,
  names a provider or model, pauses capture, or touches the journal. A profile
  that cannot save configuration answers `{error}` JSON and the card shows that
  failure instead of pretending the switch changed.
- **Enable cloud analysis** is the card's second control, in both languages, and
  it is the only action the second state renders. It is hidden once analysis has
  both a consent and a model summary, so a done step is never offered again —
  and a configured direct endpoint already produces that summary (its label or
  host plus its model), so an endpoint-configured profile is not prompted even
  though its host `provider`/`model` pair may be empty. Its
  copy says what the act does: analysis sends only window metadata — the
  frontmost app, window title, and frame hash, never the image — to the model
  DSH is configured to use by default, and the click writes
  `analysis.consent: cloud` plus that provider/model pair, then restarts the
  plugin. While the request is in flight the button is disabled and says it is
  enabling; on success the card says analysis is consented and that the plugin
  restarts, and asks the user to reload the panel; a failure shows the host's
  short reason inline, shortened to one line, and the button stays usable so a
  retry is one click.
- The second button submits `POST /api/dayflow/analysis/setup` (see
  [Panel routes and icons](#panel-routes-and-icons)) with
  `{consent: 'cloud'}`. The route's body can also carry `local` and an explicit
  `provider`/`model`, but the card sends the cloud consent only and has no model
  picker: when the request omits the pair (or one half), the route fills the
  missing value(s) from the host's own current default model selection, and the
  write sets the `analysis` block's `consent`,
  `provider`, `model`, and `models: []` (clearing the named list so the written
  pair is the effective one) through the host's config editor, preserving every
  other analysis key. The two controls are separate acts: the capture click
  never sets the consent, the analysis click never enables capture, and neither
  touches the Screen Recording permission, pause apps, the database path, or the
  journal. A profile that cannot save configuration (or a host with no default
  model selection) answers `{error}` JSON and the card shows that failure
  instead of pretending the setting changed.
- **Import Dayflow history and switch** is the migration state's only control,
  in both languages. It submits `POST /api/dayflow/setup/migrate` (see
  [Panel routes and icons](#panel-routes-and-icons)), which imports the app's
  database into the owned journal and writes the cutover through the host's
  config editor, then restarts the plugin. The button is disabled while the
  synchronous import runs (about 8–15 seconds on a real-sized database) and the
  panel waits for the answer rather than polling; on success the card reports the
  imported row total and asks for a panel reload; a failure shows the host's
  shortened reason inline and leaves the button usable, and a retry is safe
  because the import is additive and idempotent. The action never touches the
  Dayflow app or its database, and it writes no analysis key — the analysis step
  stays the card's other action.
- Nothing is persisted for the setup itself, and the card adds no state of its
  own: its visibility is derived from the host's two status reads on every
  render — `first_run`, `migration_needed`, and the analysis half's consent/model
  gaps. It closes only when the host reports no setup need: no first run, no
  pending migration, and no half-finished setup (capture on with analysis still
  missing a consent or a model). A profile
  that turns capture off again before finishing the analysis step keeps the card
  hidden (it is not a re-entry point for a setup the user backed out of), and a
  profile that has already finished the setup never sees it again. If the
  analysis-status read fails, the host falls back to the unconfigured shape, so
  the card can prompt for the analysis step even when it is configured; the
  action is harmless and a reload reconciles the card with the status.

### Decisions in the panel

- **The review queue is decided in place.** Each waiting item carries an inline
  decision row, matched to its kind: a **distillation** or **loop** offers
  **Keep** (the primary action) and **Discard**; an **improvement** or **task
  proposal** offers **Accept** (primary) and the same **Discard** button, which
  the store records as the kind's negative decision (`discard` or `reject`).
  Accepting a task proposal creates the long task in the same act, and keeping
  a distillation or loop writes the dated memory claim — the panel calls the
  same decision module as `journal_review`, so a click and a tool call leave the
  store in the same state.
- **Don't suggest again asks twice.** The item's row asks one inline question —
  **Hide this for good?** with **Confirm** / **Cancel** (no browser dialog);
  only **Confirm** sends `forever: true` and stores a *hard* suppression, after
  which that proposal fingerprint is dropped on sight. A plain **Discard** is
  *soft*: the agent may propose the same idea again only when the evidence is
  materially new — a different source day, a confidence jump, or more
  occurrences. Clearing a hard suppression stays agent-only (the
  `journal_review` unsuppress action), so the panel deliberately has no
  suppression-management surface.
- **Task sessions can be unlinked.** The history scan still previews, and
  **Link** attaches the confirmed days; in the task row each linked day sits
  under **Linked** with its own **Unlink**, which removes that day's session and
  leaves the day's recorded activities untouched.
- **States are honest.** While a decision is in flight its row disables the
  buttons and says it is working; a failed decision or unlink shows the error
  inline and leaves the row in place; an empty queue keeps its quiet "no items
  waiting" line. The new action, confirmation, and error copy is in both
  languages.
- **Nothing else moved.** Deciding is still the same **Journal insights** view:
  no schema change, no model call, no second tab, and no new header button.

### Briefs in the panel

- The **Briefs** block sits at the end of the **Journal insights** view, after
  the task, review, memory, and reflection sections. It is the reading view for
  the text the automation already stores: the weekly close's briefs (with the
  **memory health** digest) and the native daily standups, which are normalised
  into day briefs so the two kinds share one list.
- Each entry is a collapsed row: a **Day** or **Week** badge, the title, and its
  updated date. Opening a row shows the brief body; the weekly
  `Memory health: …` paragraph is part of that body, not a second surface. An
  entry with an empty body reads as **(untitled)**, like the other rows.
- The block is **read-only**. It has no add row, no decision row, and no button
  beyond expanding a row, so the view keeps its existing controls. The entries
  arrive inside the existing `GET /api/dayflow/insights` answer as the additive
  `briefs` field: the panel adds no request and no route, with no tab, header
  button, or page of its own, and the plugin keeps its single entry point.
- The list is bounded and ordered: newest period first, at most ten entries, one
  entry per kind and period (a stored brief wins over a standup for the same
  day). A standup deleted in the journal is not shown, and an unreadable stored
  payload is skipped instead of failing the view.
- When nothing has been stored yet the block keeps its quiet **No briefs yet**
  line — a default profile shows an empty Briefs section, exactly like the other
  blocks, and reading it makes no model call.
- That was the 0.8.x line's last panel change: `v0.8.1` added the block, the
  planned `0.8.2` image admission and `0.8.3` Phase 4 cutover are deferred to
  the next line (owner-gated), and `v0.8.4` is a release close with no panel
  change — so that line kept its one entry and three views, and the block adds
  no route of its own.

### Close history in the panel

- The **Close history** block sits at the end of the **Journal insights** view,
  after **Briefs**. It is the reading view for the closes the automation already
  records — the scheduled day close, the Monday-anchored week close, and the
  weekly memory lint — so a failure or a skip inside the catch-up window is
  inspectable instead of showing only on the close-state line.
- Each entry is one row: a job badge (**Day close**, **Week close**, or
  **Lint**), the close's period (the day itself, or the week's date range for a
  week close), the status, the attempt count when the close needed more than one
  (for example `2 attempts`), the error summary when one was recorded, and the
  updated date (a short date whose tooltip reads `Updated Nov 27`). The error is
  one truncated line; the full message stays in its `Error: …` title and
  accessible label.
- Status copy is localized and the tone stays quiet: **Complete** uses the
  normal green status tone, **Failed** and **Skipped** share one restrained
  amber warning tone — a coloured row, never an error banner — and a **Running**
  or **Pending** close stays neutral grey.
- The block is **read-only**. It has no add row, no retry or re-run button, no
  decision row, and no entry of its own, so the view keeps its existing controls
  and the plugin keeps its single entry point.
- The entries arrive inside the existing `GET /api/dayflow/insights` answer as
  the additive `closes` field (`job`, `day`, `status`, `attempts`, optional
  `error`, `updated_at`), so the panel adds no request and no route, with no
  tab, header button, or page of its own, and no model call.
- The list is bounded and ordered: most recently updated first (ties by row id,
  newest first), at most ten entries. A missing journal answers `[]` and creates
  no file, so a default profile reads an empty list without writing to disk.
- When nothing has been recorded yet the block keeps its quiet **No closes
  recorded yet.** line — a default profile shows an empty Close history section,
  exactly like the other blocks, and reading it makes no model call.

### Automation status

- The close-state line above reads `GET /api/dayflow/automation/status`, which
  answers `{automation: {...}}`:
  - `enabled`, `running` — the profile's `automation.enabled` switch and
    whether a day or week close is running now;
  - `dailyAt`, `weeklyOn`, `catchUpDays` — the schedule and the catch-up
    window (default `04:00`, `monday`, `2`, bounded 1–30);
  - `lastDayClose` / `lastWeekClose` — the last stored close of each as
    `{day, status, at}` and `{monday, status, at}`, absent until one has run;
  - `nextDayCloseAt` — epoch milliseconds of the next scheduled close, absent
    when unknown.
- The scheduler owns the live fields, so the host composition injects the
  builder; without one the route derives the schedule from the `automation`
  block and reports idle. The route is a read: it never opens or creates the
  owned journal, so a fresh profile answers the schedule without a file.
- The line adds no control. Enabling automation, choosing the time or the
  weekday, and setting the catch-up window are edited in the
  [Settings view](#settings-view) (or in the profile patch — the same data,
  [CONFIGURATION.md](CONFIGURATION.md)); the panel keeps its single entry
  point and four views.

## Settings view

- The panel's own switch has a fourth view, **Settings**, after **Month**,
  **Week**, and **Journal insights**. It is a view inside the same tab, behind
  the same header button: no new tab, no new header control, no second entry
  point, and no new way into the panel.
- It edits the plugin's own configuration where it is used instead of asking
  for a profile edit. The form has five groups, exactly the keys that belong to
  this plugin's row:
  - **Source** — the read backend (`dayflow` or `owned`; switching imports
    nothing).
  - **Capture** — the native-capture switch, the interval and the idle gate in
    seconds, the daily frame cap, the frame-retention days, the paused apps
    (comma-separated bundle ids or names), and the displays (`main` / `all`).
    Its **Video** sub-block (0.14.0) holds the four recorder keys: **Record
    video** (`videoEnabled`, on by default), **Segment length (seconds)**
    (10–600), **Video frames per second** (1–15), and **Keep video (days)**
    (0–90, where 0 keeps recordings until you delete them), with a hint that
    video records the main display only and is never analysed; recordings are
    cleaned in Insights → Storage.
  - **Analysis** — the frame-analysis switch; the consent (`none` / `cloud` /
    `local`); the `provider`/`model` pair **or** the named `analysis.models`
    list (up to eight rows, each `id` + `provider` + `model` + an optional
    label; while a named list is non-empty the pair's fields are derived from
    the active entry and disabled); the window minutes, frames per window,
    daily call cap, daily token budget, and the local-providers list.
  - **Provider endpoint (0.15.0)** — a sub-block inside Analysis for a
    **direct OpenAI-compatible endpoint**, so cloud analysis can call a supplier
    or reseller without a DSH provider route. It reads and writes its own
    `GET`/`POST /api/dayflow/analysis/endpoint` route rather than the settings
    patch, because it owns one secret the patch must not carry. Its controls:
    a **Provider** select (**Custom (OpenAI-compatible)**, **DeepSeek**,
    **智谱 GLM**, **Kimi**, **OpenRouter** — choosing one fills the base URL and
    seeds the model suggestions; a typed model that is one of the preset's
    suggestions is kept, and **Custom** keeps whatever was typed); **Base URL**;
    **Model** (free text with the preset's suggestions in a datalist, so a new
    model id needs no release); **Label (optional)** (the name shown in the
    panel and status line; the preset name by default); and **API key**
    (`type="password"`, never prefilled, blank means "keep the stored key", with
    the host's masked preview in the placeholder, e.g. `已保存（sk-…abcd），留空则不修改`).
    **Test & save** is the one save action — the host probes first and writes
    only after the probe passes; **Clear API key** removes only the stored key;
    **Use host default** clears the endpoint so the provider/model pair (or
    named list) applies again. A state line names the active mode (direct
    `label · baseUrl · model`, or "Using host default"), the credential's
    presence/masked/source, a read-only notice when the host cannot write the
    credential, and a warning when an endpoint is saved without a key. The
    whole card is disabled when the profile is not writable, the credential
    service is read-only, or a write is in flight. A successful save says the
    plugin restarts and the panel must be reloaded; the typed key is cleared
    after a save and on unmount, and neither the form nor the key is stored in
    `localStorage`. The endpoint is a **cloud destination**: the card says so
    next to the field, and the consent above still gates every call.
  - **Automation** — the scheduled-close switch, the day-close time (`HH:MM`),
    the week-close weekday, catch up on start, and the catch-up window.
  - **Panel** — the five top-level switches: the panel itself, the editing
    tools, the bundled skills, the site icons, and the memory context.
- **Only the changed fields are sent.** The form seeds itself from the resolved
  configuration, validates the whole numbers and the `HH:MM` time against the
  same bounds the profile schema enforces, cleans the string lists and the
  named model rows the way the loader does (trimmed; blanks, duplicates, and
  unnamed model rows dropped; ids unique case-insensitively; at most eight
  entries), and posts one `{patch}` carrying just the fields the user changed.
  An unchanged form writes nothing and says so. **Reset** restores the loaded
  values without a request.
- **The write reaches the profile through the host, not the view.** A save goes
  through the host's config editor, which merges the patch into the current
  raw profile row and restarts the plugin; every key the patch does not name
  survives, including keys the form does not model and keys an older or newer
  version wrote. `source` and its `dayflow` compatibility alias are written
  together (the resolver rejects a row whose selectors disagree), the three
  nested groups merge one level deep, and the `panel` group writes the five
  top-level switches. The success line says the plugin restarts and that the
  panel must be reloaded; a load failure shows the host's reason with a
  **Retry**, and a save failure keeps the form in place with the reason inline
  and the button usable.
- **`editable` comes from the profile.** The read reports `editable: false`
  when the composition has no profile config editor or no loader entry for
  this plugin, and the view then renders the resolved values disabled, hides no
  data, and offers no save that could not land (a save attempt against such a
  profile answers `{error}` JSON). A `true` answer is required for the **Save**
  button to do anything.
- **The profile-only keys never appear.** Deployment and test paths
  (`databasePath`, `journalPath`, `agentSocket`), the installer switch
  (`allowInstall`), `searchLimit`, and the advanced knobs
  `capture.dedupeDistance`, `capture.retentionCheckMinutes`, and
  `analysis.intervalMinutes` remain profile edits — the form shows neither them
  nor the `dayflow` alias. The full key map is in
  [CONFIGURATION.md](CONFIGURATION.md).
- **The settings payload carries no secret.** The settings read and write have
  no credential field — providers and their credentials live in the host's own
  model configuration — so they carry only the switches, bounds, names, and
  lists above, and the settings snapshot's additive `endpoint` summary
  (`baseUrl`, `model`, optional `label`) carries no key. The 0.15.0 endpoint
  card is the one deliberate exception to "no secret in a panel payload": it
  has its **own** route, sends the key only as a write-only POST field and keeps
  it out of the settings patch, and its `GET` answers only the host's masked
  credential facts. Both routes are local: the view adds no third-party network
  request, and every route is on the harness's authenticated `/api` bridge.
- **Turning the panel off is the one self-disabling switch.** `panel: false`
  removes the header button and the tab, so the view cannot be reached to turn
  it back on; the group says a profile edit is the way back. The other four
  switches take effect on the same restart.
- The view reads its settings once when it is first opened, not on every panel
  mount, and adds no journal write, no schema change, and no configuration
  key. The 0.15.0 endpoint card reads its own route once on mount rather than
  riding the settings read, and the only model call the view can make is the
  card's user-pressed, one-token connection probe during a save — never a
  background or timer call.

## Panel routes and icons

- The panel reads `GET /api/dayflow/month`, `GET /api/dayflow/week`,
  `GET /api/dayflow/day`, `GET /api/dayflow/insights`, and
  `GET /api/dayflow/panel` (the enablement probe) through the harness's
  authenticated `/api` bridge. The three inline add rows submit
  `POST /api/dayflow/tasks`, `POST /api/dayflow/memory`, and
  `POST /api/dayflow/reflections` on the same bridge, and the post-add history
  scan and its link submit `POST /api/dayflow/tasks/scan` and
  `POST /api/dayflow/tasks/link`. The newer writes are `POST /api/dayflow/review`
  (a review decision) and `POST /api/dayflow/tasks/attach` /
  `POST /api/dayflow/tasks/detach` (one day of a task's sessions); the day
  view's card review adds `POST /api/dayflow/activities` (one card update or
  delete, see [Card review and edit](#card-review-and-edit)). The
  native capture line adds `GET /api/dayflow/capture/status` and
  `POST /api/dayflow/capture/pause`, the first-run card adds the two setup
  actions `POST /api/dayflow/capture/enable` and
  `POST /api/dayflow/analysis/setup` and — for an existing-Dayflow profile — the
  migration action `POST /api/dayflow/setup/migrate` (see
  [First-run setup](#first-run-setup)), the analysis line adds
  `GET /api/dayflow/analysis/status`, the close-state line adds
  `GET /api/dayflow/automation/status` (see
  [Native capture](NATIVE_CAPTURE.md)), and the Settings view adds
  `/api/dayflow/settings` with **both** a `GET` and a `POST`, plus (0.15.0) the
  analysis endpoint's `GET`/`POST /api/dayflow/analysis/endpoint` (see
  [Settings view](#settings-view)). The Storage block adds the lazy
  `GET /api/dayflow/storage` read and its `POST /api/dayflow/storage/prune`
  (see [Storage](#storage)). The day view's **Quick look** adds the two
  read-only routes `GET /api/dayflow/card/media` and
  `GET /api/dayflow/media` (see [Quick look](#quick-look)). Together with the
  icon route below, those are the panel's host Fetch routes — **twenty-nine
  unique paths / thirty-one method entries: fourteen `GET` and seventeen
  `POST`**. `/api/dayflow/settings` and `/api/dayflow/analysis/endpoint` are the
  two paths that carry both methods (the second is the 0.15.0 addition: the
  endpoint read is the newest `GET`, its test-and-save the newest `POST`).
- `/api/dayflow/settings` is the Settings view's settings route, and one of the
  panel's two paths with two methods. The `GET` answers `{settings, editable}`:
  `settings` is the resolved configuration snapshot the form renders (`source`;
  the `capture`, `analysis`, and `automation` blocks; the five `panel`
  switches), and `editable` reports whether this profile can save. The read is
  a pure projection of the loaded configuration — it never opens a database,
  reads or writes the profile file, or calls a model, and it carries no secret.
  The `POST` takes `{patch}` and answers `{saved: true, restart: true}`: the
  patch is whitelisted to the form's keys, validated (booleans, bounded whole
  numbers, enums, trimmed strings, cleaned string lists, and at most eight
  named models with unique ids), and merged into the plugin row's current raw
  config through the composition-injected bridge, which owns the one
  `configEditor.edit` call — the route itself never touches the profile file.
  A save whose patch changes nothing still answers `saved: true` (the view does
  not send that request at all), and the configuration change restarts the
  plugin, so the panel must be reloaded. A malformed body, an unknown key, a wrong type, an
  out-of-range value, an unknown enum value, or a malformed named model answers
  `{error: "..."}` with `400` (`invalid_input`) before any write; a profile
  that cannot save configuration answers `{error: "..."}` with `500`
  (`bridge_error`). It needs no `confirm: true`: the click is the explicit act.
- `/api/dayflow/analysis/endpoint` is the Settings view's direct-endpoint
  route (0.15.0) and the panel's other two-method path. Its two halves are one
  feature: the `GET` is the card's read, the `POST` is test-before-save.
  - `GET` answers `{endpoint, credential}`:
    `endpoint` is `{baseUrl, model, label?}` or `null` when no complete
    endpoint is configured, and `credential` is
    `{configured, masked?, writable, source?}` — facts only, **never the key**,
    under any branch. It never resolves the credential value (`describe()` only)
    and never opens the journal. A composition whose bridge is not injected
    still answers from the resolved configuration with
    `{configured: false, writable: false}`.
  - `POST` takes `{baseUrl?, model?, label?, apiKey?, clearKey?}` (no other
    field; an unknown field, a non-string value, or a wrong type answers `400`,
    and there is **no `test` flag** — the probe cannot be skipped). The rules:
    `baseUrl` and `model` are sent **together** — both non-empty saves the
    endpoint, both explicitly blank **clears** it (`analysis.endpoint` removed,
    so the host pair or named list applies after the restart), and naming only
    one is a `400`; `label` renames the saved endpoint (blank removes it, and a
    label-only save needs an existing endpoint); a non-empty `apiKey` is stored
    under `DAYFLOW_ANALYSIS_API_KEY`, while a blank/absent one **keeps the
    stored key** (the field is never prefilled or echoed); `clearKey: true`
    removes only the stored key (allowed without an endpoint and rejected
    together with a new key); and a key cannot be saved before the endpoint
    exists.
  - **Test before save.** After validation the route probes the **effective
    key** — the body's new key, or the stored key resolved server-side when the
    body sent none — with the same one-token `chat/completions` request the
    analyser sends; a failure is a `400` with the redacted detail and writes
    **nothing**, while a success writes the key first and then the profile block
    through the composition's config editor. A save that persists an endpoint
    or a key is always probed; clearing the endpoint or clearing the key
    persists no call target, so those two actions skip the probe. Saving an
    endpoint with no key at all answers `400` with the "save a key first"
    message.
  - **Refusals.** `400` (`invalid_input`) for a bad body, an unknown field, a
    half pair, a local-consent non-loopback endpoint, a failed probe, or a key
    sent with no endpoint; `503` (`bridge_error`) when this profile cannot store
    the change — no composition bridge, no config editor/loader entry, or no
    credential service — and, for a request that stores or clears a key, a
    credential provider reporting `writable: false` is refused **before** a
    probe is spent; `500` for an unexpected failure via
    the shipped `failureResponse`. A successful save answers
    `{saved: true, endpoint, credential}` with the just-saved endpoint (or
    `null` on clear) and a fresh credential description; the profile write
    restarts the plugin, so the card says the panel must be reloaded.
  - **One writer for the block.** `analysis.endpoint` is written only through
    this route; the settings route keeps every other analysis field, and the
    settings snapshot's additive `endpoint` summary is read-only. The probe is
    user-triggered only — no timer, no status read, and no journal access — and
    both halves are on the harness's authenticated `/api` bridge.
- The Storage block's two routes are `GET /api/dayflow/storage` — the lazy read
  (see [Storage](#storage)) — and `POST /api/dayflow/storage/prune`, the one
  irreversible write. The `GET` answers `{storage}`: `directory` (the absolute
  frames path), `exists`, `frames: {files, bytes, day_directories}`,
  `oldest_captured_at?` and `newest_captured_at?`, the owned journal's
  `journal: {native_rows, rows_with_files}`, `retention: {keep_frames_days,
  video_keep_days, retention_check_minutes, last_sweep_at?}`, and
  `frames_today`. Since 0.14.0 it also answers the additive video fields:
  `videos_directory` (the absolute recordings root, `<journal dir>/videos`),
  `videos_exists`, and `videos: {files, bytes, day_directories,
  oldest_captured_at?, newest_captured_at?}` for the finalized segments — all
  absent from an older host's answer, which the block renders as frames-only.
  It stats files
  without reading them and never creates either directory or the journal; a
  missing one reads as zeros with `exists: false`, and a filesystem failure
  answers `{error: "..."}` with `503` (`database_error`). It is never part of
  the mount-time probes.
- The prune `POST` takes `{mode: 'retention' | 'all', target?: 'frames' |
  'videos' | 'all', confirm: true}` and
  answers `{prune, storage}`: what the cleanup removed
  (`removed: {files, bytes}` for frames plus an additive
  `removed.videos: {files, bytes}`), what it kept (`kept: {files, bytes}` plus
  `kept.videos`), and the
  day directories it emptied (`removed_days` for frames and an additive
  `removed_video_days` for recordings, name-sorted), plus a fresh
  storage read so the block re-renders from one answer. `target` defaults to
  `frames`, so a request written before 0.14.0 keeps its exact shipped meaning;
  `videos` deletes only finalized segments under the recordings root, and `all`
  runs both root cleanups in one confirmed request. A missing or false
  `confirm`, or an unknown `mode` or `target`, answers `{error: "..."}` with
  `400`
  (`invalid_input`) and deletes nothing; a filesystem failure answers `503`.
  Each cleanup deletes only files under its own root — checked both
  lexically and by real path, with symlinks skipped — removes empty day
  directories deepest first, tolerates files that are already gone (a second
  identical run removes zero), and uses the capture engine's floors:
  `max(capture.keepFramesDays, 1)` days for frames and
  `max(capture.videoKeepDays, 1)` days for recordings under `retention` (`all`
  deletes every eligible file). Cleared frames lose their
  `file_path`/`file_size` on the native
  rows; the rows themselves stay, so the journal's cards and observations and
  the analysis bookkeeping keep working. Video has no journal rows, so a
  recordings cleanup touches no row. A missing root is a
  successful no-op, and neither route opens the Dayflow app's database or
  touches its recordings.
- The **Quick look** media read is `GET /api/dayflow/card/media?record_id=N`. It
  validates the query as a positive integer and answers `{media}`: `card`
  (`record_id`, `start_ts`/`end_ts` in epoch seconds, `title`), `kind`
  (`video`, `frames`, or `none`), `segments` (`{url, captured_at?, file_size?,
  source?}`, in capture order), `total_bytes`, and the additive `summary_url`
  when the app
  stored one. It opens the active backend read-only and classifies the files the
  card's `screenshots` rows point at by their directory: an `.mp4` under the
  Dayflow app's `recordings` directory is an imported **video** segment, a
  `.jpg`/`.jpeg`/`.png` under the plugin's frames directory is a **frame**
  segment, and a stale pointer, a missing file, a path outside its directory, or
  a non-media suffix is skipped rather than reported. Since 0.14.0 it also lists
  the plugin's own finalized segments whose half-open `[startMs, endMs]`
  overlaps the card and returns them in the **video** class, each with an
  additive `source: 'native'`: an owned profile prefers them and falls back to
  the app's clips, a Dayflow profile prefers the app's clips and falls back to
  them, and one answer never mixes the two sources. The winning class is video
  when any clip overlaps the card, otherwise frames, otherwise `none` with an
  empty `segments` list, so every URL in one answer is playable the same way. A
  missing card, a missing backend file, or a card without a usable time range
  answers `{error: "..."}` with `404` (`not_found`) instead of an empty quick
  look; a missing, zero, negative, or non-decimal `record_id` answers `400`
  (`invalid_input`) before the backend is opened. The read creates no database
  or directory and writes nothing.
- `GET /api/dayflow/media?kind=video|frame|native_video&path=<relative>` serves
  one segment's bytes and is what every `url` above points at. `kind=video`
  reads the Dayflow app's recordings directory, `kind=frame` the plugin's frames
  directory, and the additive `kind=native_video` the plugin's own recordings
  root (`<journal dir>/videos`); `path` is resolved inside that directory and
  contained twice — by
  spelling (`..` and absolute paths are refused before the filesystem is
  touched) and by real path (a symlink that points out is refused) — so no
  request reads a file outside its own media directory. An unknown or missing
  `kind`, a missing `path`, or an empty one answers `{error: "..."}` with `400`
  (`invalid_input`), an escape answers `403`, and a missing root, a missing
  file, a non-file, or a suffix that does not belong to the kind answers `404`
  (`not_found`). A plain read answers `200` with the file's `content-type` and
  length; a `Range` read answers `206` with `Content-Range` (and `416` when the
  range lies past the end) so an mp4 seeks without a full download. A file
  answer carries `accept-ranges: bytes`, `x-content-type-options: nosniff`, and
  `cache-control: private, max-age=0, no-store`; an error answer is JSON with
  `cache-control: no-store`. The route reads one file, never lists a
  directory, and never writes.
- The day-goal form adds `POST /api/dayflow/goals`: it takes
  `{date?, focus_minutes, distraction_limit_minutes?, focus_categories?,
  distraction_categories?}`, validates the minutes as whole numbers in 0–1440
  and the category lists (trimmed, deduplicated, at most 20 each), and answers
  `{goal}`. On the owned backend it writes the goal and its category rows in one
  transaction (a manual row that a re-import does not overwrite); on the Dayflow
  backend it keeps the bridge path and still requires the app's **Allow edits**
  switch. The insights answer carries every section of the view,
  the additive `briefs` and `closes` lists included, in that one response, so
  the Briefs and Close history blocks add no request. It never touches the
  database itself.
- The card review controls add `POST /api/dayflow/activities`, the one route
  behind the day view's Edit and Delete (see
  [Card review and edit](#card-review-and-edit)). It takes
  `{action: 'update', record_id, title?, category?}` or
  `{action: 'delete', record_id, confirm: true}` and answers
  `{activity: {record_id, title?, category?}}` or `{deleted: {record_id}}`.
  `action` must be `update` or `delete`; `record_id` is a positive integer; an
  update needs a non-blank trimmed `title` (at most 200 characters) or
  `category` (at most 80), and a delete needs the user's explicit
  `confirm: true` — a delete without it answers `400` and writes nothing. The
  body is validated before either backend is touched, so invalid input never
  half-writes a card: a bad action, record ID, delete confirmation, or an
  update with neither field answers `{error: "..."}` with `400`, and a missing
  or already soft-deleted id answers `404` on the owned backend. On the
  **owned** backend both actions are native journal writes (see
  [Card review and edit](#card-review-and-edit)); on the **Dayflow** backend
  the route forwards `activity_update` / `activity_delete` over the bridge and
  keeps the app's **Allow edits** gate, answering the JSON `{error}` without a
  bridge call when that switch is off. The client refetches the day route after
  either write rather than trusting the answer, because the day payload is the
  single source of truth for the card list, the totals, and the category chips.
- The three new writes require `confirm: true` in the body — the same guard the
  `journal_review` tool uses — and answer with the store's own payload:
  - `POST /api/dayflow/review` takes
    `{id, decision: keep | accept | discard | reject, note?, forever?, confirm: true}`
    and answers `{review: {item, task?, memory?}}`; `task` is present when
    accepting a task proposal created it, and `memory` when keeping a
    distillation or loop wrote the claim. An unknown id answers `404`; a
    malformed body or an item that is already decided answers `400`.
  - `POST /api/dayflow/tasks/attach` takes
    `{id, day, minutes, note?, activity_ids?, confirm: true}` — `minutes` is a
    non-negative whole number — and answers `{task}`. Attaching the same day
    again replaces that day's session instead of recording a second one.
  - `POST /api/dayflow/tasks/detach` takes `{id, day, confirm: true}` and answers
    `{task}`; the detached day's recorded activities stay in the journal. An
    unknown task id answers `404`, and detaching a day that was never attached
    is a no-op that still answers with the current task.
- `POST /api/dayflow/capture/enable` is the first-run card's first setup action
  and one of the four routes that can change plugin configuration. It takes no
  request body (the client sends `{}`; any body is ignored) and answers
  `{enabled: true, restart: true}`: the write sets `capture.enabled: true`, the
  config change restarts the plugin, and the panel must be reloaded. The panel
  route never touches the profile file — the plugin composition injects a
  callback that edits the current profile patch through the host's config
  editor — and the write changes no other key. A profile that cannot save
  configuration (no editor, or no current plugin entry) answers
  `{error: "..."}` with `500` (`bridge_error`), and any other thrown failure
  takes the same JSON path, so the card can show the reason instead of a crash.
  It needs no `confirm: true`: the click is the explicit act, and the route
  cannot set anything besides `capture.enabled`.
- `POST /api/dayflow/analysis/setup` is the first-run card's second setup action
  and another of the four routes that can change plugin configuration. It takes
  `{consent: 'cloud' | 'local'}` — required, and a missing or unknown value
  answers `{error: "..."}` with `400` — plus optional `provider` and `model`
  strings (trimmed and non-empty when present). The panel sends
  `{consent: 'cloud'}` and has no model picker: when the request omits the pair
  (or one half), the composition fills the missing value(s) from the host's own
  current default model selection, so the panel never chooses a vendor itself.
  The write sets the `analysis` block's `consent`, `provider`, `model`, and an
  empty `models: []` (clearing the named list so the written pair is the
  effective one), preserving every other analysis key. Success answers
  `{enabled: true, restart: true}`: the config change restarts the plugin and
  the panel must be reloaded. The panel route never touches the profile file —
  the plugin composition injects a callback that edits the current profile
  patch through the host's config editor — and the write changes no other key of
  any other block. A profile that cannot save configuration (no editor, or no
  current plugin entry) or a host with no default model selection answers
  `{error: "..."}` with `500` (`bridge_error`), and any other thrown failure
  takes the same JSON path. It needs no `confirm: true`: the click is the
  explicit act. It opens no journal and calls no model — the analysis itself
  stays text-only, sending window metadata only — and a `local` consent, a
  specific pair, or a named `analysis.models` entry are edited in the profile or
  the [Settings view](#settings-view), not by this one-click action.
- `POST /api/dayflow/setup/migrate` is the existing-Dayflow replacement action
  and one of the four routes that can change plugin configuration. It takes no
  request body (the client sends `{}`; a bodyless request and `{}` answer the
  same) and answers `{imported: {…}, restart: true}`: it runs the shipped
  read-only, additive/idempotent importer over the app's database — the same
  path as the `journal_import` tool — and then, **only after a completed
  import**, writes the cutover through the composition-injected config editor:
  `source: owned`,
  `dayflow: false` (the pair must agree, or the resolved config rejects the
  profile), and `capture.enabled: true`, keeping the row's other keys and the
  other capture keys. The import is **synchronous** — about 8 seconds on this
  Mac's 190.4 MB database — which is why the card shows a pending state; the
  answer's `imported` is the importer's per-entity row counts (`timeline_cards`,
  `screenshots`, `observations`, `analysis_batches`, …, only entities with rows),
  and `restart: true` because the configuration change restarts the plugin, so
  the panel must be reloaded. The panel route itself opens neither database and
  never touches the profile file. Failure is the shipped `{error: "..."}` JSON,
  not a crash: an unreadable or missing source database answers `503`
  (`database_error`) **without writing configuration and without creating the
  owned journal**; a profile that cannot save configuration (or has no
  composition callback) answers `500` (`bridge_error`) with the manual path
  (`journal_import`, then `source: owned` plus `capture.enabled: true`), and any
  other thrown failure takes the same JSON path. The import skips the sensitive
  source tables the tool already skips, never modifies or deletes the Dayflow
  database, and is idempotent, so a retry is safe. It needs no `confirm: true`:
  the click is the explicit act, and the route cannot write anything beyond the
  cutover pair and the capture switch.
- Icons come from `GET /api/dayflow/icon?domain=…`, which fetches one
  `favicon.ico` per domain on first use and caches it under
  `$DSH_HOME/dayflow-icons`. That is the plugin's only outbound request: it
  sends no cookies and no referrer, refuses loopback and bare-IP names, and
  stops entirely with `icons: false`.

## Switching views

- Switching views keeps the selected day, so a day picked in the calendar stays
  marked when you move to the week and back.
- The same switch carries all four views: **Month**, **Week**, **Journal
  insights**, and **Settings**. Settings is reached there like any other view;
  it adds no header control.

## Turning the panel off

Set `panel: false` to remove the header button and the tab type. The
[Settings view](#settings-view) can turn it off too, but once the entry is gone
it cannot turn it back on: the profile patch is the way back.
