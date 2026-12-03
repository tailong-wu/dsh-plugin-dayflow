# Configuration

[← Back to README](../README.md)

Set these under the plugin's row in a profile patch, or through the shipped
defaults in `cordis.patch.yml`:

```yaml
- id: dayflow
  config:
    databasePath: ''   # default: ~/Library/Application Support/Dayflow/chunks.sqlite
    source: dayflow    # choose dayflow or owned after journal_import
    # dayflow: false   # compatibility alias; use instead of source, not with it
    journalPath: ''    # default: $DSH_HOME/dayflow/journal.sqlite
    agentSocket: ''    # default: agent.sock beside the database
    edits: true        # register the six editing tools
    skills: true       # register the eight bundled skills
    panel: true        # the optional Web panel and its header button
    icons: true        # site favicons on the panel cards (its only outbound request)
    memoryContext: true  # inject a budgeted snapshot of active tasks and recent memory
    allowInstall: false  # register dayflow_install_dayflow (it changes this Mac)
    searchLimit: 50    # maximum matches per dayflow_search call (1-200)
```

`DAYFLOW_DB` also overrides the Dayflow path when `databasePath` is empty.
`databasePath` and `agentSocket` exist for tests and unusual installs; leave
them empty in normal use. `journalPath` may point at another owned-store file
when a profile needs to share or back up the imported journal.

## The Settings view: editing the profile from the panel

0.12.1 adds the panel's fourth view, **Settings**
([PANEL.md](PANEL.md#settings-view)). It is a **visual write path for this same
profile row, not a second configuration**: the view reads the already-resolved
values and saves through the host's config editor into the plugin's row, so a
value set in the form and a value hand-written in the profile patch are the
same data. Nothing is stored anywhere else, and a profile edited only by hand
reads exactly as before (the form shows those values on open).

The form covers the keys it models:

- `source` — the read backend;
- `capture`: `enabled`, `intervalSeconds`, `idleSeconds`, `maxFramesPerDay`,
  `keepFramesDays`, `pauseApps`, `displays`, and the 0.14.0 video sub-block
  `videoEnabled`, `videoSegmentSeconds`, `videoFps`, `videoKeepDays`;
- `analysis`: `enabled`, `consent`, `provider`, `model`, `models`,
  `windowMinutes`, `framesPerWindow`, `maxCallsPerDay`, `dailyTokenBudget`,
  `localProviders`, plus the separate **Provider endpoint** card (0.15.0) that
  reads and writes `analysis.endpoint` and the API-key credential through its
  own `GET`/`POST /api/dayflow/analysis/endpoint` route — not through the
  settings patch ([§ the direct analysis endpoint](#the-direct-analysis-endpoint-0150-in-progress-not-tagged));
- `automation`: `enabled`, `dailyAt`, `weeklyOn`, `catchUpOnStart`,
  `catchUpDays`;
- the five top-level entry switches: `panel`, `edits`, `skills`, `icons`,
  `memoryContext`.

These keys stay **profile-only** and never appear in the form: the deployment
and test paths `databasePath`, `journalPath`, and `agentSocket`; the installer
switch `allowInstall`; `searchLimit`; and the three advanced knobs
`capture.dedupeDistance`, `capture.retentionCheckMinutes`, and
`analysis.intervalMinutes`. The `dayflow` compatibility alias is not shown
either — the view keeps it in sync when it writes `source`.

A save is a **partial, validated patch**: the view sends only the fields that
changed, and the host merges them into the current raw row so every unnamed key
— including the profile-only keys above — survives. The three nested groups
merge one level deep, a string list or the named `analysis.models` list replaces
as a whole, and the five entry switches are written at the top level. The write
restarts the plugin, so the view says the change applies after the restart and
the panel must be reloaded; `panel: false` removes the panel entry itself, so
the profile patch is the way back (the view says that too).

Whether the form can save is the `editable` flag on
`GET /api/dayflow/settings`: true only when the host gave the composition a
profile config editor and this plugin's loader entry. Without them the view
renders the resolved values read-only, and a write answers `{error}` instead of
pretending the profile changed. An invalid patch (unknown key, wrong type, an
out-of-range number, an unknown enum, a malformed named model) answers
`{error}` with `400` before any write. The settings read and write carry no
secret — this configuration has no credential field — and the 0.15.0 analysis
endpoint card is the deliberate exception: its own route takes an API key in a
write-only field and answers only the host's masked credential facts, never the
value ([§ the direct analysis endpoint](#the-direct-analysis-endpoint-0150-in-progress-not-tagged)).
The route contract is in [PANEL.md](PANEL.md#panel-routes-and-icons).

## Analysis and automation configuration

Both blocks are validated at load time. Since 0.7.2, `analysis` runs on its
own: when `capture.enabled` and `analysis.enabled` are both on and the host's
model service is available, the plugin starts an analysis worker that ticks
every `analysis.intervalMinutes` and turns stored frames into
`activities`/`observations` rows. It stays inert on a default profile: the
shipped `analysis.consent: 'none'` blocks every model call, and a consent only
works with an explicit call target — the legacy `analysis.provider`/
`analysis.model` pair, a complete entry named by `analysis.models`, or (0.15.0)
a complete direct `analysis.endpoint` — there is no implicit agent default route
and no implicit image upload. The panel's analysis line and
`GET /api/dayflow/analysis/status` report the worker's state and the day's
call/token ledger; `/dayflow-analyze` runs one manual tick through the same
consent gate.

A profile that needs more than one host model can replace the single pair with
the optional **named model list** (`analysis.models`, added by the 0.10.0 line,
which is in progress and not tagged yet):

```yaml
    analysis:
      consent: cloud              # explicit; the default is still none
      models:
        - id: flash               # the selector id analysis.model names
          provider: deepseek      # a route name the host profile registers
          model: deepseek-flash   # a model id on that route
          label: DeepSeek Flash   # optional; shown in the panel
        - id: pro
          provider: deepseek
          model: deepseek-v4-pro
      model: flash                # optional entry id; empty selects the first
      # provider: ''              # must stay empty while models is non-empty
```

The rules: with `analysis.models` absent or `[]` the legacy shape applies and
the trimmed `analysis.provider`/`analysis.model` pair is the call pair, exactly
as before. With 1–8 entries the **active entry** is the call pair —
`analysis.model` names an entry `id` (trimmed, case-insensitive; empty selects
the first entry), and `analysis.provider` must be empty because each entry
carries its own provider. A list plus a non-empty provider, a duplicate, unknown,
or blank `id`, a blank `provider`/`model`, or more than eight entries is
refused at load with `invalid_input` (an unknown selector names the known ids).
Under `consent: local` the active entry's provider still has to be on
`analysis.localProviders` for frame analysis. The active pair drives the frame
analyser and the scheduled closes, and the analysis status reports the active
model in one additive `model` summary (`id`, `provider`, `model`, and `label`
when the profile set one).

Where the DSH provider route and model id that pair must name come from — how to
add a DeepSeek route to the host profile, which credential reference to use,
and exactly what metadata a cloud call sends — is covered in
[PROVIDERS.md](PROVIDERS.md).

### The direct analysis endpoint (0.15.0, in progress, not tagged)

The **`0.15.0` line** adds an optional fourth way to name the analysis model: a
direct OpenAI-compatible endpoint. When it is complete, the plugin posts
`{baseUrl}/chat/completions` itself with the endpoint's bearer key, so cloud
analysis no longer needs a matching DSH provider route. It is a second
**analyser** behind an optional config block, not a change to the shipped path:
a profile that never writes the block resolves byte-identically to `v0.14.0`.
The line is **in progress on `main` and not tagged**; the panel card and the
route contract are in [PROVIDERS.md](PROVIDERS.md#5-the-direct-openai-compatible-endpoint-0150-in-progress-not-tagged)
and [PANEL.md](PANEL.md#settings-view), and the run flow is in
[PROVIDERS.md §5.9](PROVIDERS.md#59-setup-and-troubleshooting).

```yaml
    analysis:
      consent: cloud              # explicit; the default is still none
      endpoint:                   # optional; both keys are required to enable it
        baseUrl: https://api.deepseek.com
        model: deepseek-flash
        label: DeepSeek           # optional display name, ≤ 80 chars; never sent
      provider: ''                # the fallback pair stays untouched
      model: ''
```

Three keys, no secret:

| Key | Type / bound | Meaning |
| --- | --- | --- |
| `analysis.endpoint.baseUrl` | string, an absolute `http(s)` URL with a host; no username/password, query, or fragment; trailing slashes trimmed | The OpenAI-compatible base URL. The call is `{baseUrl}/chat/completions`; a base URL that already ends in `/chat/completions` is used as-is. |
| `analysis.endpoint.model` | non-empty string | The model id the endpoint serves; free text, so a new model id needs no release. |
| `analysis.endpoint.label` | optional string, ≤ 80 characters, trimmed; blank removes it | Display name (a preset name or a reseller label); shown in the panel and status line, never sent on the wire. |

Rules:

- **Complete or absent.** The endpoint is enabled only when **both** `baseUrl`
  and `model` are non-empty. A half-written block resolves to no endpoint and
  the shipped fallback applies; the Settings card refuses to save a half pair.
  A malformed present field (wrong type, bad URL, over-long label, unknown key
  under `analysis.endpoint`) is a load-time `invalid_input`, not a silent
  fallback.
- **Precedence: direct endpoint > named `analysis.models` list > legacy
  `provider`/`model` pair.** The endpoint does not edit or clear either
  fallback; clearing it (both fields blank, or the card's **Use host default**)
  removes `analysis.endpoint` and the profile's existing pair or named list
  applies after the restart. That explicit fallback is the only quiet route back
  to the host provider.
- **The API key is not a config field.** It lives under the fixed credential
  reference **`DAYFLOW_ANALYSIS_API_KEY`** in the host credential store, written
  and masked through `ctx.credentials` and resolved once per call (a rotated key
  reaches the next call without a restart). The key never enters the profile,
  the journal, a log line, or the panel state; the plugin creates no credential
  file. A profile without the credential service reports the credential
  unconfigured, refuses a card save with `503`, and analysis falls back to the
  host adapter with a recorded reason (`no-credentials`). A headless
  composition may export `DAYFLOW_ANALYSIS_API_KEY` in the launch environment.
- **Local consent is enforced at load.** `analysis.consent: local` promises that
  nothing leaves this machine, so a non-loopback `analysis.endpoint.baseUrl`
  refuses the profile at load (`assertEndpointConsent`); `cloud` accepts any
  valid endpoint, and `none` blocks every call anyway. The same locality rule is
  re-checked by the save route and the connection test, and the analysis gate
  reports `consent:endpoint-not-local` for a hand-built config. Loopback means
  exactly `localhost`, `127.0.0.1`, or `::1`.
- **The URL is bounded.** Only `http`/`https` with a host; `file:`, `data:`,
  `ftp:`, and other schemes are refused; embedded `user:pass@` is refused (it
  would leak a secret through logs); a query or fragment is refused; the probe
  and the call set `redirect: 'error'` so a validated URL cannot bounce the
  bearer key elsewhere.
- **The endpoint is a cloud destination.** It is only reachable under
  `analysis.consent: cloud` (or `local` with a loopback URL); `none` blocks
  analysis. The Settings card says this next to the field.
- **The Settings read is additive.** `PanelAnalysisSettings` gains an optional
  `endpoint` summary (`baseUrl`, `model`, optional `label`) so the Analysis
  section can name the direct mode; the API key never rides in it, and a
  pre-0.15 payload is unchanged.

Where the endpoint is written, how test-before-save and the presets work, and
what one direct call sends is in
[PROVIDERS.md §5](PROVIDERS.md#5-the-direct-openai-compatible-endpoint-0150-in-progress-not-tagged).

On the 0.7.4 line `automation` is used: a scheduler closes a Dayflow day at
`automation.dailyAt` and a Monday-anchored week on `automation.weeklyOn`. Both
closes are **text-only LLM passes** — no images — and go through the analysis
consent gate. The scheduler mounts with the analysis stack — `capture.enabled`
and `analysis.enabled` on and the host's model service available, the same gate
as the analysis worker — so a profile without native capture runs no closes;
once mounted, a close needs `analysis.consent` set to `cloud` or `local` and a
complete effective call target (`analysis.provider` + `analysis.model`, the
active `analysis.models` entry, or a complete `analysis.endpoint`), and is
recorded `skipped` without a model call until
then. The day close writes the day's standup entry
(`daily_standup_entries`), the day's reflection, at most a few review proposals,
and matching long-task sessions; the weekly close writes
exactly one stored week brief (`briefs`, `kind = 'week'`) — the compressed week
record — and adds no weekly reflection and no weekly review pass. Memory claims
are written only through a **kept** promotion, never silently made active. A
failed close retries up to the run's two-attempt cap, and a missed close older
than the `automation.catchUpDays` window is recorded as `skipped` rather than
replayed.
`/dayflow-run-close` runs one close by hand through the same idempotent store,
and the panel's close-state line plus `GET /api/dayflow/automation/status`
report the schedule and the last stored closes. Defaults are shown.

0.7.5 adds a **weekly memory lint** to the weekly close. Once a week, as part
of the weekly close, a read-only pass (`src/automation/lint.ts`) applies the
memory check behind `journal_memory` `action: "lint"` to the dated claims and
turns each finding into **review proposals only** — at most one proposal per
claim per week (kind `improvement`), deduplicated by the existing review
fingerprint and bounded by the existing suppression and daily cap. It never
supersedes or forgets a claim and writes nothing to `memory_claims`; the pass
makes no model call, so a week whose model call is gated off still gets the
proposals while the close itself is recorded `skipped`. It records one
`automation_runs` row with `job: 'lint'` keyed to the week's Monday, so
re-running the same week is a no-op, and the week's brief gains a short
**Memory health** digest (also mirrored in its `payload_json.memory_health`);
a week with no findings says "nothing to report" rather than showing an empty
section. That is the safe default for lint findings — proposals plus a digest,
never an automatic repair (a digest-only weekly pass was considered and not
taken). There is no new configuration key: the pass rides `automation.enabled`
and `automation.weeklyOn` with the automation scheduler, so a profile with
automation off or not mounted (capture and analysis off, or no host model
service) runs no lint either.

0.8.0 closes the three analysis-ledger gaps without adding a key. The **token
budget is now enforced on the recorded ledger**, not just reported: a completed
window records its provider-reported input/output tokens on its
`analysis_jobs` row, and once the day's recorded total reaches
`analysis.dailyTokenBudget` every remaining window in that run is skipped with
reason `budget-tokens` — the run's outcome is `budget` with
`budgetKind: 'tokens'`. The gate reads before a window starts too, so a run that
begins with the day already at the cap starts no call; the call that crossed the
cap is paid and stays complete (nothing is rolled back), and the budget resets
only because the 04:00 boundary changes the day key. The call cap
(`analysis.maxCallsPerDay`) stays a **pre-call** gate (reason `budget`,
`budgetKind: 'calls'`), so the two limits cannot be confused in the ledger. The
status payload adds `tokenBudgetExhausted`, and the panel's analysis line turns
amber to say the daily token budget is reached (analysis resumes tomorrow, or
immediately if the budget is raised). A skipped window is no longer terminal
when its reason was configuration: after a non-blocked worker tick, skips from
**today and yesterday** whose reason is one of `analysis-disabled`,
`capture-disabled`, `paused`, `consent:none`, `provider-unset`, `model-unset`,
`consent:provider-not-local`, or `analyser-unset` are requeued through
`src/analyse/skips.ts` (`replaySkippedAnalysisWindows`, bounded to one earlier
day by default). Attempts are not reset, the previous reason is kept in the
job's `payload_json` (`replayed_from` / `replayed_at`) as an audit record, and
`budget`, `budget-tokens`, `failed`, and unknown reasons are never replayed.
Then the first worker tick after 04:00 runs one bounded pipeline run for
**yesterday** after the day's own run (and after that replay), so the frames
captured between the last pre-boundary tick and 04:00 are analysed and any
window the replay just requeued is picked up; the checkpoint
`analysis_tail_checked_on` in `capture_state` makes it once per boundary (any
non-blocked outcome writes it), a blocked run leaves the checkpoint unwritten
(so a consent/provider/model fix later the same day still catches up), and a
tail failure is logged and isolated from today's outcome. None of this adds a
schema, route, command, or configuration key, and a default profile still calls
nothing.

The 0.8.x line adds no configuration key and changes no default after 0.8.0.
0.8.1 is an additive insights payload plus a read-only panel block; 0.8.2 (image
admission) and 0.8.3 (the Phase 4 cutover) are formally deferred to the next
line (owner-gated D1/D2/D10/D11); and 0.8.4 is the release close. There is
therefore still no key for pixels or for a `source: owned` default: `source`
keeps defaulting to `dayflow`, `analysis.consent` keeps `none`, and the shipped
line adds no host peer (`@deepseek-ai/dsh-llm` was already declared;
`@deepseek-ai/dsh-attachment` is not a dependency because the line is
text-only), no runtime dependency, and no schema, route, command, tool, or
skill. The package version is the only `package.json` change on 0.8.4.

| Key | Default | Meaning |
| --- | --- | --- |
| `analysis.enabled` | `true` | Run the frame analyser (also needs capture enabled). |
| `analysis.consent` | `none` | `none`, `cloud` (frames may leave the machine), or `local` (only providers listed in `localProviders`; a direct `analysis.endpoint` must additionally be a loopback URL). |
| `analysis.localProviders` | `[]` | Provider ids accepted as local under `consent: local`, matched case-insensitively and exactly; empty accepts no provider. |
| `analysis.provider` | `''` | Model provider id; empty blocks analysis with a "needs provider" status. Must be empty when `analysis.models` is non-empty (each entry carries its own provider). |
| `analysis.model` | `''` | Model id; empty blocks analysis with a "needs model" status. With a non-empty `analysis.models` it is instead the entry `id` to select (empty selects the first entry; an id matching no entry is `invalid_input`). |
| `analysis.models` | `[]` | Optional named model list (0.10.0): 1–8 entries `{id, provider, model, label?}` (id ≤ 64 characters, label ≤ 80), each naming a host-registered provider and model id. Empty keeps the legacy `provider`/`model` pair; non-empty makes the active entry the call pair, keeps `analysis.provider` empty, and rejects duplicate/unknown/blank fields at load with `invalid_input`. The active pair is used by frame analysis and the scheduled closes, and reported by the analysis status in its additive `model` summary (`id`/`provider`/`model`/`label`, with `id` only in list mode). |
| `analysis.endpoint` | absent | Optional direct OpenAI-compatible endpoint (0.15.0), `{baseUrl, model, label?}`: `baseUrl` an absolute credential-free `http(s)` URL, `model` a non-empty model id, `label` an optional ≤ 80-character display name. Enabled only when `baseUrl` and `model` are both present; it outranks `analysis.models` and the legacy pair, and clearing it exposes them again. Malformed fields and a non-loopback URL under `consent: local` are load-time `invalid_input`. The API key is **not** here — it is the `DAYFLOW_ANALYSIS_API_KEY` credential reference in the host credential store. |
| `analysis.intervalMinutes` | `5` | Minutes between worker ticks (1–60). |
| `analysis.windowMinutes` | `10` | Minutes of frames grouped into one analysis window (1–60). |
| `analysis.framesPerWindow` | `3` | Representative frames sent per window (1–5). |
| `analysis.maxCallsPerDay` | `120` | Hard cap on analysis calls for one day (1–1000). Checked **before** a window starts: when the day has started this many calls, the run's remaining windows are skipped with reason `budget` (the run outcome is `budget` with `budgetKind: 'calls'`). |
| `analysis.dailyTokenBudget` | `200000` | Daily token budget for one Dayflow day (1000–2000000). Enforced since 0.8.0 on the day's recorded ledger: checked before a window starts and again right after each completed call, so once the recorded input+output tokens reach it the run's remaining windows are skipped with reason `budget-tokens` and the status reports `tokenBudgetExhausted`. The crossing call stays complete and nothing is rolled back; the budget resets at the 04:00 day boundary. |

| Key | Default | Meaning |
| --- | --- | --- |
| `automation.enabled` | `true` | Run the scheduled day and week closes and the weekly memory lint (the closes are still gated by the analysis consent/provider/model; the lint makes no model call). |
| `automation.dailyAt` | `04:00` | Local time the day closes, as `HH:MM` (00:00–23:59). |
| `automation.weeklyOn` | `monday` | Weekday of the weekly close, `monday`–`sunday` (lowercase). |
| `automation.catchUpOnStart` | `true` | Run missed closes after the host starts. |
| `automation.catchUpDays` | `2` | Size of the bounded catch-up window in days, including the due day (1–30); a missing day older than the window is recorded as `skipped`. |

## Native capture configuration

Capture is off by default: a profile that says nothing records nothing. The
capture block, with the Phase 1 additions:

```yaml
    capture:
      enabled: true               # off by default
      intervalSeconds: 45         # 5-600
      idleSeconds: 120            # skip after this much input idle; 0 disables
      maxFramesPerDay: 1200       # hard cap on frames per Dayflow day; does not cap video
      keepFramesDays: 0           # 0: delete a frame once its window is analysed; unanalysed frames live a day
      pauseApps: []               # bundle ids or app-name substrings never captured
      displays: main              # 'main' or 'all'; 0.14.0 records the main display only
      dedupeDistance: 4           # dHash Hamming distance treated as a duplicate (0-16)
      retentionCheckMinutes: 60   # how often the retention sweep runs (5-1440)
      videoEnabled: true          # 0.14.0: record mp4 segments beside the frames
      videoSegmentSeconds: 60     # seconds per recorded segment (10-600)
      videoFps: 2                 # stream frame rate the recorder captures (1-15)
      videoKeepDays: 7            # days a segment is kept; 0 disables automatic video deletion (0-90)
```

### Video recording (0.14.0)

`0.14.0` records native video whenever capture is on: the same ScreenCaptureKit
stream that produces the frames also rolls H.264 mp4 segments into
`$DSH_HOME/dayflow/videos/<day>/<startMs>-<endMs>.mp4`. The four keys are all
under `capture` and all default so an existing profile loads unchanged:

| Key | Default | Range | Meaning |
| --- | --- | --- | --- |
| `capture.videoEnabled` | `true` | boolean | Record video beside the frames. Video runs only when capture runs; `false` keeps exactly the shipped frames-only path (the shipped screenshot provider is used instead of the recorder). This is the one-key rollback. |
| `capture.videoSegmentSeconds` | `60` | 10–600 | Length of one mp4 segment before it is finalized and a new one opens. Shorter segments bound how much one crash can lose but add more files. |
| `capture.videoFps` | `2` | 1–15 | The stream frame rate; it also sets the JPEG interval (`1 / videoFps`, i.e. one candidate frame every 0.5 s at the default). A low rate keeps clips small. |
| `capture.videoKeepDays` | `7` | 0–90 | Days a finalized segment is kept by the engine's retention sweep. **`0` disables automatic video deletion** (it does not delete now); the manual cleanup in the panel still works. The sweep's own floor is one day, so it never deletes today's recording. |

What to know before turning it on or leaving it on:

- **Default-on for an existing capture-enabled profile.** A profile that
  already has `capture.enabled: true` starts recording video after upgrading to
  0.14.0. Set `videoEnabled: false` to keep the old frames-only behavior.
- **Main display only.** `capture.displays` stays `main`/`all`, but 0.14.0
  records (and takes its frames from) the main display; `all` is accepted and
  does not yet produce a multi-display recording.
- **Never analysed.** Video is local-only; analysis still sends text metadata
  (frontmost app, window title, frame hash), never a frame or a clip.
- **Video and frames have separate retention.** `keepFramesDays` (0–30) governs
  JPEG frames — including delete-on-success when `0` — and `videoKeepDays`
  governs segments; the frame rule never deletes video, so a profile that
  deletes frames after analysis still keeps its recordings. `maxFramesPerDay`
  caps frames only, not recording.
- **Disk.** The measured prototype rate was ~2.2 MB/min / ~132 MB/h at 2 fps on
  a mostly static screen; plan for roughly 1–2.5 GB per 8-hour day at the
  typical 2–5 MB/min range and ~7–18 GB over the default 7-day window (heavy
  motion and larger displays go higher). The panel's Storage block shows the
  actual bytes and can delete them; see [NATIVE_CAPTURE.md](NATIVE_CAPTURE.md#native-video-recording-0140).
- **Settings view.** The four keys are in the form's Capture group, under a
  **Video** sub-block; the advanced `dedupeDistance` and
  `retentionCheckMinutes` stay profile-only as before.

What the engine does with these settings, and what it still does not do, is
described in [NATIVE_CAPTURE.md](NATIVE_CAPTURE.md).

The panel's **Storage** block reads `keepFramesDays`, `videoKeepDays`, and
`retentionCheckMinutes` read-only and points at the
[Settings view](PANEL.md#settings-view) for both retention windows. Its manual
cleanup uses the same floors as the engine (`max(keepFramesDays, 1)` for frames,
`max(videoKeepDays, 1)` for recordings), so it never deletes the current day's
frames or today's recording even when a window is `0`; it can clean frames,
recordings, or both in one confirmed request, and `retentionCheckMinutes` stays
a profile-only key, because the Settings form does not model it.
