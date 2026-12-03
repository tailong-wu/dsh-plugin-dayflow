# Operations runbook

[← Back to README](../README.md)

Operator manual for a **checkout install** of `dsh-plugin-dayflow`: health checks, first run, safe switches, data and backup, upgrades between tags, rollback, the maintenance checklist, and troubleshooting. The shipped tree is the tagged **`v0.14.0`** (the 28th tag, package 0.14.0, checked against release commit **`73822cc`** on 2026-12-01 with DSH host **0.2.2-rc.5**, Node v25.8.1 on macOS 15.1 (arm64)); the **`0.15.0` line, cut as `v0.15.0` (29th tag; release round)**, adds the direct OpenAI-compatible analysis endpoint and measures **938/938** tests over **29 / 31** panel routes. npm still answers **404**. D1 (`cloud`), D7 (`yes`), and D10 (the 2026-11-30 replacement goal) are answered; D2 is partially answered (custom models, the A/B/C form open), and D11 (pixels) stays open and off this line ([OWNER_DECISIONS.md](OWNER_DECISIONS.md)). Native video recording (0.14.0) is replacement parity for the app's own clips, not image admission. The owner's real-capture week moves to the tagged `v0.15.0` tree once it is cut, before `1.0.0` (planned as the 30th tag; 31st if a blocking finding forces `v0.15.1`). Re-run §1 before trusting numbers.

## 1. What is installed

A default profile registers **23 tools** (17 with `edits: false`; 12 read tools, `journal_import`, `journal_review`, `journal_task`, `journal_memory`, `journal_reflection`, six editing tools — [TOOLS.md](TOOLS.md)), **8 skills** (`dayflow`, `onboarding`, `standup`, `weekly-review`, `review-queue`, `long-task`, `memory`, `reflection`), **5 slash commands** (`/dayflow-task`, `/dayflow-remember`, `/dayflow-reflect`, `/dayflow-analyze`, `/dayflow-run-close` — [QUICK_CAPTURE.md](QUICK_CAPTURE.md)), and the optional Web panel: one header button, one right-Sidebar tab, month/week/day views plus Journal insights, and the fourth **Settings** view that edits the plugin's own configuration in place (no profile edit needed — [CONFIGURATION.md](CONFIGURATION.md)), whose day view also edits a card's title/category and deletes a card with an inline confirmation (native on the owned journal, bridged behind the app's **Allow edits** switch on a Dayflow profile), whose cards each carry a read-only **Quick look** play entry that replays the card's own local video (the plugin's native recording first on an owned profile, the app's clips on a Dayflow profile) or its captured frames, and whose insights view carries a lazy **Storage** block that reports the plugin's own frames and native recordings and — behind an inline confirmation — deletes either root older than retention or entirely without touching the journal's cards or the app's recordings; **29 host Fetch routes** over 31 method entries on the `0.15.0` working tree (fourteen `GET`, seventeen `POST`; **28 / 29** — thirteen `GET`, sixteen `POST` — at the `v0.14.0` tag — [PANEL.md](PANEL.md)). The default backend is `source: dayflow`, a read-only read of `~/Library/Application Support/Dayflow/chunks.sqlite` plus the app's socket for edits; the optional owned journal (`$DSH_HOME/dayflow/journal.sqlite`, schema **v10**) is not the default ([ARCHITECTURE.md](ARCHITECTURE.md#owned-journal)). Native capture is off by default; a capture-enabled profile also records its own local mp4 video (0.14.0, `capture.videoEnabled`, on by default) that is never analysed and never leaves the Mac, and every shipped release is text-only (no attachment peer, no image bytes). On the `0.15.0` working tree the Settings view's Analysis section also carries the optional **Provider endpoint** card — supplier/reseller presets, a base URL and model, an API key kept in the host credential store, test-before-save, and the explicit host fallback ([PROVIDERS.md](PROVIDERS.md#5-the-direct-openai-compatible-endpoint-0150-in-progress-not-tagged), [CONFIGURATION.md](CONFIGURATION.md#the-direct-analysis-endpoint-0150-in-progress-not-tagged)) — and the panel gains the `GET`/`POST /api/dayflow/analysis/endpoint` route it reads and writes. Zero dependencies beyond the host (`node:sqlite` supplies SQLite). The host is DSH **0.2.2-rc.5**; `package.json` declares DSH `0.2.0-rc.2`, `0.2.1-rc.2`, and `0.2.2-rc.5` compatible (`dsh.compatibility.dshReleases`) and pins the DSH development dependencies to `0.2.2-rc.5` (the seven SDK packages plus three client host peers as devDependencies; `cordis` `4.1.0`). Node ≥ 22.5.

### Health checks

Run from the repository root:

```sh
node -p "require('./package.json').version"   # 0.14.0 at the v0.14.0 tag; 0.15.0 once the release round bumps it
node -p "require('./package.json').dsh.compatibility.dshReleases['0.2.2-rc.5']"  # compatible
git describe --tags                           # v0.14.0-1-g2d596f5 (one docs commit past the tag)
git tag --list | wc -l                        # 28
npm test                                      # tests 938 · pass 938 · fail 0 on the 0.15.0 working tree (853/853 at v0.14.0, 799 at v0.13.0, 757 at v0.12.0, 557 at v0.9.2; builds first)
npm run typecheck                             # exit 0, no output
npm run rehearsal                             # REHEARSAL PASS: 20/20 checks passed
npm run check:package                         # check-package: ok · 180 files · 3.00 MB packed · 5.52 MB unpacked on the 0.15.0 working tree, measured 2026-12-03 (175 files · 2.91 MB · 5.24 MB at v0.14.0; the cut re-measures)
J="${DSH_HOME:-$HOME/.dsh}/dayflow/journal.sqlite"; test -f "$J" && sqlite3 "$J" 'SELECT version FROM schema_version;'  # 10 once it exists
V="${DSH_HOME:-$HOME/.dsh}/dayflow/videos"; test -d "$V" && find "$V" -name '*.mp4' | wc -l  # >0 after a capture-enabled 0.14.0 run
```

- The host cohort is DSH `0.2.0-rc.2` / `0.2.1-rc.2` / `0.2.2-rc.5`; this runbook was checked against **0.2.2-rc.5**, and the DSH development dependencies are pinned to it (SDK packages plus three client host peers as devDependencies; `cordis` `4.1.0`). The `0.9.2` tag is a compatibility patch only: no behaviour, default, schema, route, command, tool, skill, peer-range, or runtime-dependency change (its one source change is a type-only `Config` annotation for the new typings).
- `npm run rehearsal` is the fixture-only Phase 4 dry run (no screen, no network); a clean run also prints the restart table 13/13 unchanged, and exit code 2 means `lib/` is missing — build first.
- `npm view dsh-plugin-dayflow version` answers **E404**, not a version: nothing is published (owner decision D7), so `dsh plugin add` and `npm install` of the package name are not install or upgrade paths here — use a checkout.
- Release trail: **28 tags / 28 GitHub Releases**, `v0.14.0` Latest; the tag is annotated. With an authenticated `gh`: `gh release list -R tailong-wu/dsh-plugin-dayflow --limit 30 | wc -l` → `28`. A tag without a Release is a trail gap only (§7).
- In the app, the second health check is the panel's Journal insights view: its capture, analysis, and close-state lines must agree with the profile, the header **Dayflow** button must open the tab, and the fourth **Settings** view must show the profile's resolved values (read-only when this profile cannot write them). On a 0.14.0 workspace the Settings → Capture → **Video** sub-block must show the four `capture.video*` values (record on, segment seconds, fps, keep days) and the Storage block's **Recordings** group must match the `videos/` directory on disk.
- The 0.15.0 working tree's endpoint health check is the Settings → Analysis → **Provider endpoint** card: with a complete endpoint saved it names the direct mode and the credential's masked preview, a **Test & save** against a real key passes and saves, and **Use host default** + reload returns the status line to the host provider/model pair. A read-only credential store or a missing host credential service leaves the card disabled with the manual path in the copy (profile edit + `DAYFLOW_ANALYSIS_API_KEY`). The direct mode surfaces in the analysis status as `model.source: 'direct'`; if the composition had to fall back, the summary reports `source: 'host'` plus `endpointFallback` — see §8 and [PROVIDERS.md §5.9](PROVIDERS.md#59-setup-and-troubleshooting).
- The day view's per-card play entry opens the read-only **Quick look** overlay: an owned profile plays the plugin's own native recording segments first (falling back to the app's clips), a Dayflow profile plays the app's clips first, and a card with no video steps a one-second slideshow of the plugin's own JPEG frames. The media is read lazily and is never written, moved, deleted, or uploaded; a card with no servable media shows its empty state ([PANEL.md § Quick look](PANEL.md#quick-look)).
- Video health check on a 0.14.0 workspace: with capture on, `$DSH_HOME/dayflow/videos/<day>/<startMs>-<endMs>.mp4` files appear (they are `0600` in `0700` directories), the panel's Storage block counts them, and Quick look plays one. A helper that cannot compile or start leaves **no** video but frames keep working (the shipped provider fallback); the recorder's reason is in the host log, and `capture.videoEnabled: false` is the clean frames-only state.

## 2. First run

1. **Prerequisites.** macOS; Dayflow installed and recording (`dayflow_status` names what is missing and the `onboarding` skill walks through it); Node ≥ 22.5 (22.5–22.12 and 23.0–23.3 need `--experimental-sqlite`, which CI sets via `NODE_OPTIONS`; 22.13+ and 23.4+ do not); `dsh` ≥ 0.2.0-rc.2 (declared compatible `0.2.0-rc.2`/`0.2.1-rc.2`/`0.2.2-rc.5`; this guide was checked on `0.2.2-rc.5`). `pnpm` is only needed for `dsh plugin add`, unusable until the package is published (D7 is answered; the registry still answers 404).
2. **Build and link** ([README §Install](../README.md#install), [ARCHITECTURE.md](ARCHITECTURE.md#setting-dayflow-up)):

   ```sh
   git clone https://github.com/tailong-wu/dsh-plugin-dayflow.git && cd dsh-plugin-dayflow
   npm install && npm run build
   mkdir -p ~/.dsh/profiles/web/node_modules
   ln -sfn "$PWD" ~/.dsh/profiles/web/node_modules/dsh-plugin-dayflow
   ```

3. **Record the bundle.** Add `"dsh-plugin-dayflow"` to `dsh.profile.bundles` in `~/.dsh/profiles/web/package.json`. The Desktop App runs its own `desktop` profile: link under `~/.dsh/profiles/desktop/node_modules`, add `"dsh-plugin-dayflow": "link:<path>"` to that file's `dependencies` and the bundle entry, then quit and reopen the app.
4. **Start** `dsh web`. With HMR enabled (the default for base-backed profiles) the running app reloads; otherwise restart `dsh web`. Open the header **Dayflow** button. On the shipped defaults the panel shows capture **Native capture is off**, analysis **Analysis is off** (the line reports enabled only when capture and analysis are both on), and close state **Day closes 04:00 · Week close Mon · catch-up 2 days**; turning capture on with `analysis.consent: none` changes the analysis line to **Analysis waits for consent**.
5. **Verify the backend** with `dayflow_status` in a conversation:

   ```text
   Dayflow · last capture 2m ago
   Today: 2026-11-27 (day starts 04:00, Asia/Shanghai)
   Source: dayflow
   Database: /Users/you/Library/Application Support/Dayflow/chunks.sqlite
   ```

   Excerpt: the real answer also prints the `Edit bridge:` and `Edits:` lines. `Analysis backlog: N batches` and `Failed batches: N` appear only when non-zero; the zone is the Mac's IANA zone and the day starts 04:00 local. If it says **not set up on this Mac yet**, return to step 1. Reads work with Dayflow closed; edits do not.

### Owned journal preview (optional, opt-in)

`source: owned` is an opt-in preview of reading the imported copy without Dayflow; it is **not** the default and flipping the default is owner-gated (D10).

```text
journal_import({})   # no source_path: uses the configured databasePath
```

It opens the Dayflow database read-only, imports additively and idempotently, and prints imported/updated/unchanged counts per table plus the `Skipped` tables (provider call logs and chat history are deliberately not imported). Then set `source: owned` — or `dayflow: false`, never both — under the plugin's row in the profile's `cordis.patch.yml`, and let the host reload. Limits: the three category tools stay Dayflow-only, so the panel's category edits and those tools still need `source: dayflow` and the app's **Allow edits** switch; the two activity tools and the goal tool are dual-backend and write the owned journal natively (`dayflow_status` still reports `Edits: disabled (reads only)` on owned because that line describes the app bridge); re-run `journal_import` to pick up new rows (it only adds); native capture cards live only in the owned journal; read the imported journal in the same timezone for exact 04:00-boundary totals ([ARCHITECTURE.md](ARCHITECTURE.md#owned-journal)).

## 3. Safe switches

The shipped defaults are already the safe profile: capture is off, `analysis.consent` is `none` (no model call), the provider and model are empty (there is no implicit host default), and the automation scheduler is inert because it mounts only with capture and analysis on and a host model service available. Analysis is text-only: the call sends the frontmost app, window title, and frame hash — never an image; the closes send activity text. On 0.14.0, `capture.videoEnabled` is `true`, but it is nested under the capture switch: with `capture.enabled: false` (the default) no video is recorded either.

A minimal patch that states the safety-relevant keys explicitly. Put it in the profile's own `cordis.patch.yml` under the plugin's row by id; omitted keys keep their shipped defaults:

```yaml
- id: dayflow
  config:
    panel: true                # optional UI; no write of its own
    capture: { enabled: false }                          # default: nothing is recorded (and no video)
    analysis: { consent: none, provider: '', model: '' } # default: no model call, no implicit host default
    automation: { enabled: false }                       # default true, but mounts only with the analysis stack
```

| Key | Default | Why it is safe |
| --- | --- | --- |
| `capture.enabled` | `false` | No frames are recorded; Screen Recording permission is not used, and no video is recorded either. |
| `capture.videoEnabled` | `true` | The 0.14.0 video switch. It only matters while capture is on; `false` keeps the shipped frames-only path and stops the recorder helper being mounted at all. It is not a privacy default change — capture itself is still off. |
| `analysis.enabled` | `true` | Inert: also needs capture on, a host `llm` service, a non-`none` consent, and an explicit provider + model. |
| `analysis.consent` | `none` | Blocks every analysis and close call; windows are recorded `skipped`. |
| `analysis.provider` / `model` | `''` / `''` | No implicit agent default; empty means "not configured". Under `local`, the provider id must also be in `analysis.localProviders` (empty accepts none). |
| `analysis.endpoint` | absent | The 0.15.0 optional direct OpenAI-compatible endpoint. It is three non-secret keys (`baseUrl`/`model`/`label`); the API key lives in the host credential store as `DAYFLOW_ANALYSIS_API_KEY`, never in the profile. It only makes a call when complete and the analysis consent allows it, and under `local` its URL must be loopback (`localhost`/`127.0.0.1`/`::1`). Clearing it returns to the provider/model pair. |
| `automation.enabled` | `true` | Mounts only with capture + analysis + host `llm`; once mounted a close still needs `cloud`/`local` consent and an explicit provider and model, otherwise it is recorded `skipped`. |
| `panel` | `true` | The views are read-only; the panel's own writes are only user-initiated journal edits (inline task/memory/reflection, review decisions, task-session attach/detach, and the capture pause flag). |
| `edits` | `true` | Registers the six editing tools; on a Dayflow profile the app's **Allow edits** switch gates every bridge write, while the two activity tools and the goal tool also write the owned journal natively. |
| `icons` | `true` | The only outbound request: one `favicon.ico` per domain, no cookie or referrer; `false` stops it. |
| `allowInstall` | `false` | The installer tool exists only when true and `source: dayflow`; it runs `brew install --cask dayflow` after an explicit `confirm: true`. |

Full key list, ranges, and blocks — including `memoryContext` (default `true`), `searchLimit` (default `50`) and the native capture block — are in [CONFIGURATION.md](CONFIGURATION.md) and [NATIVE_CAPTURE.md](NATIVE_CAPTURE.md). To stop everything without removing the plugin:

```yaml
- id: dayflow
  config:
    capture: { enabled: false }
    analysis: { enabled: false, consent: none }
    automation: { enabled: false }
    panel: false
    edits: false
    icons: false
```

## 4. Data and backup

| What | Where (defaults) | Notes |
| --- | --- | --- |
| Dayflow app database | `~/Library/Application Support/Dayflow/chunks.sqlite` | Read-only; override with `databasePath`, or `DAYFLOW_DB` when `databasePath` is empty. |
| Dayflow write socket | `~/Library/Application Support/Dayflow/agent.sock` | Edits only; override with `agentSocket`. |
| Owned journal | `$DSH_HOME/dayflow/journal.sqlite` (`DSH_HOME` defaults to `~/.dsh`) | Schema **v10**; review queue, tasks/sessions, memory claims, reflections, `analysis_jobs`, `automation_runs`, `briefs`, `capture_state`, screenshots and native cards. Directory `0700`, file `0600`. Override with `journalPath`. |
| Capture frames | `$DSH_HOME/dayflow/frames/<day>/<ts>-….jpg` | Directory `0700`, file `0600`; `keepFramesDays: 0` deletes each frame once its window is analysed. |
| Native recordings (0.14.0) | `$DSH_HOME/dayflow/videos/<day>/<startMs>-<endMs>.mp4` | Directory `0700`, file `0600`; finalized segments only (a hidden in-progress/crashed temp is swept after an hour). `videoKeepDays: 0` disables automatic deletion; the engine's sweep floors at one day, so today's recording is never auto-deleted. Delete deliberately with the panel's Storage block. |
| Icon cache | `$DSH_HOME/dayflow-icons` | Regenerated on demand; delete freely. |

Back up the owned journal with SQLite's online backup, safe while the host runs:

```sh
mkdir -p "$HOME/backups/dayflow"
sqlite3 "${DSH_HOME:-$HOME/.dsh}/dayflow/journal.sqlite" \
  ".backup '$HOME/backups/dayflow/journal-$(date +%F).sqlite'"
```

The journal backup holds the **rows**, not the media: `frames/` and (on 0.14.0) `videos/` are separate files. Both are disposable and retention-managed, but copy them deliberately if you want them — `cp -R` while capture is stopped (or pause capture in the panel) so no recorder is mid-segment; a crashed write leaves only a hidden temporary that the sweep removes. The Dayflow app's own `recordings/` directory is never part of this plugin's data or backup.

For a quiet copy, stop `dsh web` first and copy the file. Do **not** copy a running Dayflow app's `chunks.sqlite` blindly — the app uses WAL; quit the app or use `sqlite3 … ".backup …"` for it too. The Dayflow database belongs to the app, so back it up through the app's own lifecycle.

Restore by stopping the host, putting the file back, and restarting:

```sh
# stop dsh web first
cp "$HOME/backups/dayflow/journal-2026-11-27.sqlite" "${DSH_HOME:-$HOME/.dsh}/dayflow/journal.sqlite"
chmod 600 "${DSH_HOME:-$HOME/.dsh}/dayflow/journal.sqlite"
sqlite3 "${DSH_HOME:-$HOME/.dsh}/dayflow/journal.sqlite" 'SELECT version FROM schema_version;'  # 10
```

An older backup migrates forward on first open. A backup **newer** than the installed plugin is refused (`Journal schema N is newer than this plugin supports`), so keep the pre-upgrade backup for a version rollback. Frames are disposable — the journal rows stay — but a frame deleted before analysis means its window cannot be analysed. Journal migrations are **forward-only**: there is no downgrade, only restore from backup. `journal_import` never deletes from either database and re-running it is idempotent; the irreversible operations are listed in §6.

## 5. Upgrade between tags

Nothing is on npm, so an upgrade is a move between tags; a newer tag is not a newer `package.json` on a registry.

```sh
cd dsh-plugin-dayflow
# 1. back up first if the owned journal has data: see §4
git fetch --tags
git checkout v0.14.0           # the target tag (upgrade from any older tag)
npm ci                         # or npm install; the lockfile is committed
npm run build
npm test                       # 853 pass at v0.14.0
```

Let the host reload (HMR) or restart `dsh web`; quit/reopen the Desktop App if that profile is the linked one. Verify:

```sh
git describe --tags --exact-match            # v0.14.0
node -p "require('./package.json').version"  # 0.14.0
J="${DSH_HOME:-$HOME/.dsh}/dayflow/journal.sqlite"; test -f "$J" && sqlite3 "$J" 'SELECT version FROM schema_version;'
V="${DSH_HOME:-$HOME/.dsh}/dayflow/videos"; test -d "$V" && find "$V" -name '*.mp4' | wc -l  # after a 0.14.0 capture run
```

- CI enforces the tag/version pairing: on a tag push, `release-check` fails unless the tag equals `v$(package.json version)`. A mismatch on your checkout means you are between commits, not that the tag is wrong.
- **0.14.0 upgrade note: video is on by default for a profile that already captures.** A profile with `capture.enabled: true` starts recording mp4 after the upgrade (under `$DSH_HOME/dayflow/videos/`) unless it sets `capture.videoEnabled: false`; this is the one behavior change to check when upgrading from `v0.13.0` (the defaults themselves do not move — capture is still off, `analysis.consent` still `none`, schema still **v10**, routes still **28 / 29**). The first videos are only recorded while the Screen Recording permission is granted and capture is running; `videoEnabled: false` is the immediate rollback and keeps every already-recorded file on disk.
- **0.15.0 upgrade note (cut as the 29th tag): the direct endpoint is additive.** A profile that never declares `analysis.endpoint` resolves and behaves byte-identically to `v0.14.0`, so an upgrade changes nothing about the host provider path — no data migration, still schema **v10**, no new host peer or runtime dependency, same 5 commands / 23 tools / 8 skills. To use it after upgrading, open **Settings → Analysis → Provider endpoint**, pick a preset (or custom), enter the model id and paste the API key, and press **Test & save**; the plugin restarts and the panel must be reloaded. The card needs a host that mounts the credential service and a writable profile, otherwise it stays read-only with the manual path. The host provider route and the profile's pair remain the fallback, and **Use host default** (or clearing both endpoint fields) returns to them after a reload — see [PROVIDERS.md §5.9](PROVIDERS.md#59-setup-and-troubleshooting). The route inventory moves from **28 / 29** to **29 / 31**, and the `npm test` expectation becomes **938/938**.
- The owned journal migrates forward the first time the new plugin opens it (read or write), so back it up before the first start after an upgrade. Read the target version's section in [CHANGELOG.md](../CHANGELOG.md), the line status in [ROADMAP.md](ROADMAP.md), and — for the native chain — the records in [CUTOVER_REHEARSAL.md](CUTOVER_REHEARSAL.md).
- The 0.9.x line is closed at `v0.9.2` (557 tests, 18 routes); the 0.11.x install-and-replace line followed, the panel-entry line closed at **`v0.12.0`** (26th, 2026-11-30), the Quick look line at **`v0.13.0`** (27th, 2026-12-01), and the native-video line at **`v0.14.0`** (28th tag and Latest, 2026-12-01). The `v0.14.0` tag adds native video and measures **853** tests; it declares DSH `0.2.2-rc.5` and pins the DSH development dependencies to it (`cordis` `4.1.0`), with **no** host peer, runtime dependency, or schema change across the 0.12.x/0.13.x/0.14.x cuts (schema stays **v10**), so the upgrade is a checkout/rebuild, not a data migration. The peer range stays `^0.2.0-rc.2`, so the declared cohort on an older 0.2 host is unchanged. Verify with §1 and the panel status lines: the test count changes per tag (544 on `v0.9.0`, 557 on `v0.9.1`/`v0.9.2`, 610 on `v0.11.0`, 631 on `v0.11.1`, 635 on `v0.11.2`, 757 on `v0.12.0`, 799 on `v0.13.0`, 853 on `v0.14.0`, and **938** on the `0.15.0` working tree), so compare against that tag's record, not this file.

## 6. Rollback

**Configuration rollback** needs no reinstall. On the default backend, undo the owned preview and turn the optional machinery off:

```yaml
- id: dayflow
  config:
    source: dayflow               # back from owned; the default is dayflow
    capture: { enabled: false }   # stops frames and the 0.14.0 recorder; or keep capture and add videoEnabled: false
    analysis: { consent: none }   # add enabled: false to stop the worker outright
    automation: { enabled: false }
    panel: false                  # removes the header button and the tab
```

Apply it in the profile's patch and reload; Dayflow's own app data is untouched. A 0.14.0 profile that wants to keep frames but stop video sets `capture: { videoEnabled: false }` instead of turning capture off; the recordings already on disk stay there until the Storage block deletes them or retention sweeps them.

**Endpoint rollback (0.15.0)** needs no reinstall either: in **Settings → Analysis → Provider endpoint** press **Use host default** (or clear both endpoint fields) and reload — `analysis.endpoint` is removed and analysis uses the profile's host `provider`/`model` pair (or named list) exactly as before. **Clear API key** removes the stored `DAYFLOW_ANALYSIS_API_KEY` from the host credential store; clearing the endpoint alone leaves the key inert. A code rollback to `v0.14.0` needs no data migration: no schema, journal row, or required profile value is added, and the older build simply never reads the block or the credential reference (the key may stay in the host store, unused).

**Version rollback** is `git checkout <older tag>` + `npm ci` + `npm run build` + restart. The journal schema is forward-only: if the newer plugin migrated the journal past the older plugin's maximum, the older plugin refuses to open it. Restore the backup you took before the upgrade (§4) instead of downgrading the file. A video recording session writes **no** schema and **no** journal row for the clips, so rolling the plugin back leaves the mp4 files on disk as unreferenced media; the older plugin's storage block will not count or serve them, and an older Quick look only serves the app's clips and the frames. Delete `$DSH_HOME/dayflow/videos/` by hand if you want the space back.

**Uninstall** reverses the install: remove `"dsh-plugin-dayflow"` from `dsh.profile.bundles`, `rm` the symlink from `~/.dsh/profiles/web/node_modules/dsh-plugin-dayflow`, and restart. For the Desktop App remove the bundle entry and the `"dsh-plugin-dayflow": "link:…"` dependency from the `desktop` profile's `package.json`, plus its symlink. The plugin's data stays on disk; delete it deliberately if you want it gone: `$DSH_HOME/dayflow/journal.sqlite`, `$DSH_HOME/dayflow/frames/`, `$DSH_HOME/dayflow/videos/`, and `$DSH_HOME/dayflow-icons`. **Do not** delete `~/Library/Application Support/Dayflow` — that is the Dayflow app's data.

**Irreversible operations.** Do these only with the data backed up:

- **Journal migration** — forward-only; the only rollback is restoring a backup.
- **`dayflow_delete_activity`** — also removes the underlying observations and cannot be fully undone; the tool requires confirmation first.
- **`journal_memory` `forget`** — hard-deletes a claim (needs `confirm: true`).
- **Review decisions** — `discard`/`reject` with `forever: true` hard-suppresses an item; decisions and hard suppression cannot be quietly reversed.
- **Deleting media** — the panel's **Storage** block deletes frame files and, on 0.14.0, native recording segments (each root older than its retention window, or all of a root / both). The journal's cards and observations stay, a deleted frame's `file_path`/`file_size` are cleared, video has no rows at all, and the Dayflow app's database and recordings are never touched. A deleted frame or recording is gone: analysis skips a removed frame, and only future captures replace either.
- **Edits through Dayflow** — forwarded to the app, outside the plugin's undo surface.

## 7. Maintenance checklist

**Status:** **`v0.15.0` is the latest tag** (the 29th tag and GitHub Release), cut with the direct OpenAI-compatible analysis endpoint and **938/938** tests over **29 / 31** routes (schema still **v10**, still 5 commands / 23 tools / 8 skills). The owner's real-capture week runs on the tagged `v0.15.0` tree and precedes `1.0.0` (planned as the 30th tag; the 31st if a blocking finding forces `v0.15.1` = 30th). D1 (`cloud`), D7 (`yes`), and D10 (the replacement goal) are answered; D2 is partially answered, and D11 (pixels) stays open and off the line ([OWNER_DECISIONS.md](OWNER_DECISIONS.md)). The 2026-11-27 pause was verification and necessary fixes only and produced the `0.9.2` compatibility patch; it is over. CI runs `npm test` and `check:package` on macOS 15 with Node 22 (with `--experimental-sqlite`) and 24 on every push, and the release check gates a tag against `package.json`.

| Check | Command (repo root) | Expected on the current line |
| --- | --- | --- |
| Suite | `npm test` | `938 pass / 0 fail` on the `0.15.0` working tree (853/853 at `v0.14.0`; 799 at the `v0.13.0` tag; 757 at `v0.12.0`; 557 at `v0.9.2`) |
| Types | `npm run typecheck` | exit 0, no output |
| Fixture rehearsal | `npm run rehearsal` | `REHEARSAL PASS: 20/20 checks passed` |
| Package shape | `npm run check:package` | `check-package: ok`, exactly one package, no `src/`, `tests/`, `scripts/`, sourcemaps (180 files measured on the `0.15.0` working tree; 175 at `v0.14.0`; the cut re-measures) |
| Analysis endpoint | Settings → Analysis → **Provider endpoint**; `GET /api/dayflow/analysis/endpoint` | a saved endpoint shows the direct mode and the masked credential; Test & save probes and writes; Use host default restores the host pair; analysis status `model.source` is `direct` (or `host` + `endpointFallback` when an endpoint could not be used) |
| Tag trail | `git tag --list \| wc -l` | `28` |
| Release trail | `gh release list -R tailong-wu/dsh-plugin-dayflow --limit 30 \| wc -l` | `28`, `v0.14.0` Latest |
| npm | `npm view dsh-plugin-dayflow version` | `E404` (expected; D7) |
| Defaults untouched | `git diff v0.13.0 -- cordis.patch.yml package.json` | `cordis.patch.yml` is empty and `package.json` differs only in the version line (no bundle-patch change). `git diff v0.13.0 -- src/config.ts` shows only additive keys — the four `capture.video*` keys and (working tree) the `analysis.endpoint` passthrough — no existing default changes |
| Schema | `J="${DSH_HOME:-$HOME/.dsh}/dayflow/journal.sqlite"; test -f "$J" && sqlite3 "$J" 'SELECT version FROM schema_version;'` | `10` (0.14.0 adds no migration) |
| Docs links | open the changed pages; no repository script checks links | every relative link resolves |
| Shipped counts | README/ROADMAP/ARCHITECTURE: 938 tests on the `0.15.0` working tree (853 at `v0.14.0`), 29 paths / 31 method entries at the working tree (28 / 29 at the tag), 5 commands, 23 tools, 8 skills, schema v10 | unchanged |

Record **date, commit (`git rev-parse --short HEAD`), tag, Node version, macOS version, and each result**, including deviations. A green run is the expected state; against a tagged record any change in a shipped count or default is a finding to explain, not a routine bump. A tag without a GitHub Release is a release-trail gap only — fix it by hand (the `v0.6.0` gap was backfilled that way) and record it; it does not affect the plugin's runtime or this runbook's upgrade path.

## 8. Troubleshooting

Start with `dayflow_status` in a conversation and the panel's three status lines; most failures name their own fix there.

| Symptom | Check | Fix |
| --- | --- | --- |
| `No Dayflow database at …` or `dayflow_status` says **not set up** | `ls ~/Library/Application\ Support/Dayflow/chunks.sqlite` | Open Dayflow, finish onboarding, record for a few minutes. Setup walk-through: [ARCHITECTURE.md](ARCHITECTURE.md#setting-dayflow-up). |
| An edit fails because the bridge is not listening (e.g. `the edit bridge is not listening at …`) | `dayflow_status` → `Edit bridge:` | Open Dayflow. Reads work while the app is closed; writes need the app and its socket. |
| `Editing is off…` | `dayflow_status` → `Edits:` | Dayflow → Settings → AI Tools → **Allow edits**. `edits: true` only registers the tools; a Dayflow profile's bridge writes (and the category tools on any backend) need the app's switch. |
| `This Node.js (…) has no built-in SQLite` | `node --version` | Use Node 22.13+/23.4+ (24 included), or pass `--experimental-sqlite` on 22.5–22.12/23.0–23.3. |
| Owned journal cannot be opened or written | `ls -ld "${DSH_HOME:-$HOME/.dsh}/dayflow"` and the schema query | Check `DSH_HOME`, disk space, and ownership/mode (directory `0700`, file `0600`); a newer schema than the installed plugin is refused — see §4. |
| Panel has no header button or tab | profile patch `panel: true`; `ls -l ~/.dsh/profiles/*/node_modules/dsh-plugin-dayflow` | Re-check the bundle entry and symlink, then reload or restart `dsh web`; the Desktop App needs its own `desktop` profile (§2). See [PANEL.md](PANEL.md). |
| Panel is unreachable after a restart | host process still running | Restart `dsh web`; rebuild the client chunk with `npm run build` if the panel bundle is stale. |
| Analysis never runs | panel analysis line; `/api/dayflow/analysis/status` | In order: `capture.enabled: true`; `analysis.enabled: true`; host model service available; `analysis.consent` `cloud` or `local`; an explicit call target — the provider/model pair, a named `analysis.models` entry, or a complete `analysis.endpoint`; under `local`, the provider id in `analysis.localProviders` (or a loopback endpoint). A default profile is inert by design; gates and defaults are in [CONFIGURATION.md](CONFIGURATION.md). |
| Endpoint card's **Test & save** fails | the redacted inline detail; the base URL path, model id, and key | Fix the field the message names: the model must exist on that endpoint, the base URL must be the gateway's OpenAI-compatible root (the 智谱 coding path is `/api/coding/paas/v4`), and the key must be valid. A failure writes nothing — the endpoint, profile, and key are unchanged ([PROVIDERS.md §5.9](PROVIDERS.md#59-setup-and-troubleshooting)). |
| Endpoint saved but analysis fails with a save-a-key message | endpoint card's credential line; `GET /api/dayflow/analysis/endpoint` → `credential.configured` | Paste and save the key in the card (the field is write-only; a blank field means "keep"). A rotated key applies to the next call without a restart. An empty key does **not** fall back to the host pair — it fails the direct call. |
| Endpoint card disabled; save answers `503` | `credential.writable` in the endpoint `GET`; profile editor availability | This profile cannot store the endpoint or key (no host credential service, no config editor/loader entry, or a read-only credential provider). Edit `analysis.endpoint` in the profile patch and export `DAYFLOW_ANALYSIS_API_KEY`, or keep using a host provider route. |
| Analysis line reports `consent:endpoint-not-local` | `analysis.consent` and `analysis.endpoint.baseUrl` | `local` consent allows only `localhost`/`127.0.0.1`/`::1`. Point the endpoint at a loopback gateway or set `analysis.consent: cloud`. |
| Analysis still uses the host provider/model after saving an endpoint | endpoint `GET` still answers `endpoint: null`; analysis status `model.endpointFallback` | Either the endpoint is half-written/cleared (re-save base URL + model), or the composition fell back with `no-credentials` (host does not mount the credential service). Reload the panel after the restart. |
| Want to go back to the host provider | endpoint card / analysis status | Press **Use host default** (or clear both fields) and reload; the profile's `analysis.provider`/`model` pair (or named list) applies again. |
| Analysis line says **Daily token budget reached** | status payload `tokenBudgetExhausted` | The day's recorded input+output tokens reached `analysis.dailyTokenBudget` (default `200000`). It resumes after the 04:00 boundary; raise the budget (1000–2000000) to continue today. |
| Close did not happen | panel close-state line, Close history, `/api/dayflow/automation/status` | Closes need the analysis stack mounted (`automation.enabled` is not enough: capture + analysis + host `llm`), plus `cloud`/`local` consent and an explicit call target (provider/model pair, named-list entry, or a complete direct endpoint); otherwise the run is `skipped`. `/dayflow-run-close` runs one due close by hand. A missed day older than `automation.catchUpDays` (default 2) is recorded `skipped`, not replayed. |
| Screen Recording permission is needed | panel capture line | System Settings → Privacy & Security → Screen Recording → grant it to the DSH host; only native capture needs it. See [CUTOVER_REHEARSAL.md](CUTOVER_REHEARSAL.md) step 2. |
| Capture works but no video files appear | `ls -la "${DSH_HOME:-$HOME/.dsh}/dayflow/videos"`; profile `capture.videoEnabled`; host log for `capture.recorder.*` | 0.14.0 records only while capture is on and `videoEnabled` is not `false`. If the Swift helper cannot compile or start, the plugin silently keeps the frames-only fallback (by design) and logs `capture.recorder.unavailable`/`capture.recorder.failed` with the reason; set `videoEnabled: false` to make the state explicit. A paused/idle/locked span produces no segment. |
| Recording storage grows faster than expected | panel Storage → Recordings; `videoFps`, `videoKeepDays` | The prototype measured ~2.2 MB/min at 2 fps on a mostly static screen, but motion and a larger display raise it. Lower `videoFps`, lower `videoKeepDays`, or delete in Storage; `videoKeepDays: 0` disables automatic deletion (it does not delete now). |
| Time looks missing or off by hours | `dayflow_status` backlog counters | Analysis runs in batches (the backlog shows pending/failed batches); the plugin uses the Mac's local timezone and a 04:00–04:00 day. Idle means no screen activity was captured — not evidence of a break. |
| `npm view` answers 404 | §1 | Expected: not published (D7). Install and upgrade from a checkout, not the registry. |

Deeper routes: [PANEL.md](PANEL.md), [NATIVE_PORT.md](NATIVE_PORT.md) for the capture/analysis plan and privacy boundaries, [CUTOVER_REHEARSAL.md](CUTOVER_REHEARSAL.md) for the fixture and real-day checks.

## 9. Maintenance notes

**Revision checked.** This runbook was revised on **2026-11-30** for the `v0.12.0` tree, updated on **2026-12-01** for the **0.13.0 Quick look**, updated again on **2026-12-01** for the tagged **0.14.0 native video**, and updated on **2026-12-03** for the **`0.15.0` direct-analysis-endpoint line** (cut as `v0.15.0`, 29th tag). Latest tag: **`v0.14.0`** (28th, release commit **`73822cc`**, tag object **`e27694e`**), package **0.14.0**, DSH host **0.2.2-rc.5** (declared compatible and pinned in the development dependencies, with `cordis` `4.1.0`), Node **v25.8.1**, macOS **15.1** (arm64). The §1 numbers: the **`v0.14.0`** tag is **853/853 tests**, **28 paths / 29 method entries** (thirteen `GET`, sixteen `POST`) and a **175-file** package; the **0.15.0** working tree is **938/938 tests** over **29 / 31** routes (fourteen `GET`, seventeen `POST`) with the same schema **v10** and **5 / 23 / 8** commands/tools/skills, typecheck clean and npm **404**; re-run §1 before trusting them. The runbook is **written, not exercised**: no first-run or rollback has been walked through on a real cutover profile, and the 0.14.0 recorder's real-capture behavior (video files, gated spans, disk growth) is waiting on the owner's real week — D10 is answered, D11 stays open.

**Host cohort.** DSH `0.2.0-rc.2`, `0.2.1-rc.2`, and `0.2.2-rc.5` are declared compatible in `dsh.compatibility.dshReleases`; this Mac runs **0.2.2-rc.5**, and the DSH development dependencies are pinned to it (`cordis` `4.1.0`). The `0.9.2` tag was a compatibility patch only: no behaviour, default, schema, route, command, tool, skill, peer-range, or runtime-dependency change, and it changed no owner decision. The 2026-11-27 pause it belonged to is over: D1, D7, and D10 are answered, D2 is partially answered, D11 stays open, and npm remains **404** (D7).

**Owner-gated abilities — the owner's answer and the safe state each still implies:**

| Decision | What is gated | Answer and safe state today |
| --- | --- | --- |
| D1 | analysis destination (may screen metadata leave the Mac) | answered **`cloud`**; the shipped default is still `analysis.consent: none`, so no model call and no analysed week until the user consents |
| D2 | provider/model pair (and a vision pair if image admission ever happens) | **partially answered** (several custom models, DeepSeek first; the A/B/C form open); `analysis.provider`/`model` ship empty, with no implicit host default |
| D7 | npm publication | answered **`yes`** (a separate reviewed step); package **404**; every release is a tag + GitHub Release |
| D10 | Phase 4 cutover, `source: owned` as default | answered by the 2026-11-30 replacement goal; `source: dayflow` when unset, and the owned journal / migration card are the explicit opt-in path |
| D11 | image admission (pixels through the host attachment contract) | **open**; text-only; no attachment peer, no `includeImages`, no `privacy_apps` |

So there is **no image analysis**, **no `source: owned` default**, **no npm install**, and **no weekly reflection** (the weekly close stores exactly one week *brief*; a week reflection is a manual `journal_reflection` action). No shipped line ever gives the model pixels — analysis sends app / window title / frame hash only.

**Where to read next:** [README](../README.md) for the product overview, [ARCHITECTURE](ARCHITECTURE.md) for the modules and both stores, [CONFIGURATION](CONFIGURATION.md) for every key, [PANEL](PANEL.md) for the views and routes, [NATIVE_CAPTURE](NATIVE_CAPTURE.md) for capture and analysis, [CUTOVER_REHEARSAL](CUTOVER_REHEARSAL.md) for the cutover record, [TOOLS](TOOLS.md) and [QUICK_CAPTURE](QUICK_CAPTURE.md) for the agent surface, [OWNER_DECISIONS](OWNER_DECISIONS.md) for the five questions, [ROADMAP](ROADMAP.md) for the line status, and [CHANGELOG](../CHANGELOG.md) for what each tag shipped.
