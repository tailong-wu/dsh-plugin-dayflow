# Patch plan: the 0.13.x line — the card quick look (read-only media look-back)

> Status: **`v0.13.0` is cut — the 27th tag and GitHub Release, and Latest from
> the cut (2026-12-01).** `v0.12.0` (26th, cut 2026-11-30) is the **previous
> tag**. The cut is the lead's release: package version **0.13.0**, release
> commit **`994b548`** (`chore(release): 0.13.0`), annotated tag **`v0.13.0`**
> (tag object **`8ea6c4f3ff21b65698a52757d69d1734ea925290`** → `994b548`),
> GitHub Release **Latest**, cut 2026-12-01; the trail is **27 tags / 27 GitHub
> Releases**. The quick look was implemented on `main` as **`0ce189c`**
> (`feat(day): look back at a card's recording in place`) and documented by
> **`28fea4d`**; the release commit adds the version bump and the release docs.
> This page is the execution plan and the executed record of the line's single
> patch: the day view's **Quick look** — a
> read-only overlay that plays the imported Dayflow recording clips or the
> plugin's own captured frames recorded inside one card's time range, through
> **two new read-only `GET` routes**. There is no write on this line: no
> journal row, no app database row, no file, no profile key, and no analysis
> request changes.
>
> **The tagged tree measures 799/799 tests and 28 unique panel paths / 29 method
> entries (13 `GET` + 16 `POST`)**, against the tagged `v0.12.0` tree's
> **757/757** tests and **26 unique paths / 27 method entries** (11 `GET` + 16
> `POST`); schema stays **v10**, and the counts that do not move are **5** slash
> commands, **23** tools, **8** skills, one panel entry with **four** views.
> `npm run typecheck`, `npm run build`, and `npm run check:package` are green on
> the tagged tree (`check-package: ok · 170 files · 2.84 MB packed · 4.99 MB
> unpacked`, re-measured after the cut), `npm test` re-measures **799 tests, 799
> pass, 0 fail** on `994b548`, and CI is green on `main` and on the tag.
> The additions are 12 modified files plus six new ones
> (`src/media.ts` 455 lines, `src/card-media.ts` 292, `src/client/quick-look.tsx`
> 390, and three test suites), and the suite grows by **42** cases
> (757 → 799): the three new suites carry 18 + 10 + 13 and the existing
> contract/client/route suites carry the rest.
>
> **The cut is recorded, and nothing beyond it is pre-written.** `v0.13.0` is
> the lead's release commit **`994b548`** on `main`, an **annotated tag**
> (`v0.13.0` → tag object `8ea6c4f3ff21b65698a52757d69d1734ea925290`), and a
> GitHub Release marked **Latest**, cut **2026-12-01**. No `v0.13.1`, `v0.14.x`,
> or `v1.0.0` tag is pre-written: `v0.13.1` is only the blocking contingency
> below, and `1.0.0` stays the next planned tag.
>
> **The validation tree is the tagged `v0.13.0`, and the tag arithmetic moves
> with it.** The real week is the 1.0.0 gate, its whole point is to validate the
> *installed replacement*, and the replacement's daily review includes looking
> back at what a card recorded — a tree without the quick look would validate a
> replacement that cannot show the media the app can. So the week runs on the
> **tagged `v0.13.0` tree**: **`v0.13.0` is the 27th tag, and `v1.0.0` is
> planned as the 28th**; a blocking finding during the week produces
> **`v0.13.1` (the 28th tag)** and a re-validated window, making **`v1.0.0` the
> 29th**. The former `v0.12.0` real-week plan is **superseded, not erased, and
> before any week ran** — no seven-day window has been spent on `v0.12.0`, so
> the move costs no validated days, and `v0.12.0` keeps its own cut record and
> its 26th-tag place in the trail.
>
> **npm: the publish candidate is `0.13.0`, and nothing is published.**
> D7 is answered `yes`, but the registry still answers **404** for
> `dsh-plugin-dayflow`, and the two hard preconditions remain missing: **P1**
> (the owner's per-release confirmation of the exact version and public name)
> and **P2** (`npm whoami` as the publishing account — the stored token is
> stale). The 27th cut therefore shipped as an **annotated tag and GitHub
> Release only**; a publish is a separate owner-confirmed step.
> [`PUBLISH_PLAN.md`](PUBLISH_PLAN.md) is its own page and now names the
> **`0.13.0`** candidate with the re-measured counts and **P1**/**P2** still
> missing; its execution record and pack figures are that page's, not this
> one's.

## 1. Why this line exists

The owner's goal is **"装上即取代 Dayflow app"** — *installed, it replaces the
Dayflow app* — and the replacement has been the 1.0.x line's claim since
`v0.11.0` (23rd), the install-ready `v0.11.1` (24th), the install-ready
follow-up `v0.11.2` (25th), and the panel-entry completion release `v0.12.0`
(26th, cut 2026-11-30 and Latest; goal setting, the Settings view, card
review/edit, and storage all ship in that one release).

**The gap the app's user performs every day is the look-back.** Dayflow's
review shows a card's own screen recording (or the frames behind it); the
replacement's day view rendered the card text, let the user edit or delete
it — and could not show the media at all, even though both classes of media
were already on this Mac:

- **The app's recordings.** An imported Dayflow card's `screenshots` rows point
  at short `.mp4` clips under
  `~/Library/Application Support/Dayflow/recordings`. The app plays them; the
  plugin read the card text and nothing else.
- **The plugin's own frames.** Native capture writes JPEG stills under the
  plugin's frames directory (`<journal dir>/frames/<YYYY-MM-DD>/…`) and their
  `screenshots` rows (`source_id = 'native'`) into the owned journal. The panel
  exposed a count today and a storage read/prune since `v0.12.0` — but no way
  to look at one card's frames.

This is a **replacement-parity gap, not a new product feature and not image
admission.** The media already exists; the line only adds a local, read-only
way to look at it. **D11 stays where it is.** No image or frame is sent to a
model, no analysis request changes, no `includeImages` key, attachment peer, or
`privacy_apps` list is added, and the analysis contract stays **text-only**;
the deferred image line's number is assigned when it opens, and `0.13.x` is
**not** that line. What is new is only that the human, on their own Mac, can
look at their own recording instead of opening the app for it.

The line was opened on 2026-12-01 by the quick-look implementation round: the
owner asked for the day card's media look-back (the app's card-stack review
has per-card playback; the replacement should at least show the same media),
the implementation landed on `main` (`0ce189c`), and the lead's decision was to
cut it as its own tag before the real week rather than fold it into the
already-cut `v0.12.0` — so **`v0.13.0` was cut on 2026-12-01** as the 27th tag.
Recorded in the roadmap's §0.13.x.

## 2. The line at patch level

### 2.1 Summary

| Patch | Theme | Surface | Route delta | Schema | Tag |
| --- | --- | --- | --- | --- | --- |
| 0.13.0 | **Card quick look** — the day card's read-only media look-back: imported Dayflow recording clips (video) or the plugin's own captured frames (slideshow) inside one card's time range, in a lazy overlay | one control on every day card (a **Quick look** play button) + a dialog overlay; **no new view, tab, or entry point** | `GET /api/dayflow/card/media?record_id=N` + `GET /api/dayflow/media?kind=…&path=…` — 26 → **28** unique paths, 27 → **29** method entries (11 + 2 = **13** `GET`; **16** `POST` unchanged) | v10 (no change) | `v0.13.0` — **27th**, cut 2026-12-01, Latest |
| (real week) | Real-capture validation | — | — | — | activity on the tagged `v0.13.0` tree, not a tag |
| 1.0.0 | Replacement release | — | — | — | `v1.0.0` — planned **28th**, after the week's 7 PASS days (**29th** if a blocking finding forces `v0.13.1`, the 28th); not cut |

### 2.2 Host module `src/media.ts` (new) — one file, two directory kinds, one byte route

- **One classifier for both halves.** `mediaKindForPath` maps a file suffix to
  the class it belongs to — `.mp4` is **video** (the app's recordings) and
  `.jpg`/`.jpeg`/`.png` are **frame** (the plugin's frames) — and
  `mediaContentType` gives the media type. A suffix outside its class is not
  served, which is what keeps the two directories apart: a still in the
  recordings directory is not a clip, and a clip in the frames directory is not
  a frame.
- **Containment is the security boundary.** `classifyMediaFile(filePath,
  directories)` accepts one stored row path only when it is a regular file
  whose **real** path (symlinks resolved) lies inside the real root of its
  class's directory. `resolveMediaFile(kind, relativePath, directories)` does
  the same for a request path and adds the lexical check first: `..`, an
  absolute path, and a symlink that resolves out are refusals, not reads.
  `MediaForbiddenError` answers `403`; a missing root/file or a wrong suffix is
  `404`; an unknown or missing `kind` and an empty path are `400`.
- **Range support for real players.** `parseRangeHeader` handles one
  `bytes` range — `start-end`, open-ended, and `-suffix` — clamps an over-long
  end, ignores a malformed/multi-range/backwards header (the answer is `200`,
  as HTTP allows), and answers `416` only for a syntactically valid range that
  starts past the end. `serveMediaFile` answers a plain read as `200` with
  `content-length`, a range as `206` with `content-range` and only that slice,
  and `416` with `content-range: bytes */size`; every answer carries
  `accept-ranges: bytes`, `x-content-type-options: nosniff`, and
  `cache-control: private, max-age=0, no-store`. It reads with `open(path,
  'r')` and never lists a directory, writes a file, or opens a database.
- **The roots.** `src/paths.ts` gains
  **`defaultRecordingsDirectory()`** — the app's `recordings` directory inside
  `dayflowDataDir()`, read-only to this plugin and allowed to be absent. The
  frames root is the existing frames resolver beside the configured
  `journalPath`, so the route agrees with the capture engine and with
  `v0.12.0`'s storage read.

### 2.3 Host module `src/card-media.ts` (new) — one card's media, on either backend

- **One read across the two stores.** `buildCardMedia(runtime, recordId,
  directories)` opens the **active backend read-only** (`readDatabase`), reads
  the card row (`timeline_cards` by `id`, refusing a soft-deleted row), and
  reads the distinct `screenshots.file_path` rows whose `captured_at` falls
  inside the card's inclusive `[start_ts, end_ts]` range. Both timestamp shapes
  the tree already tolerates are normalized (seconds stored, milliseconds
  recognized above the epoch-milliseconds floor), and a card with no usable
  range is absent rather than guessed.
- **Video first, then frames, then none.** Each row is classified by
  `classifyMediaFile`; any playable clip makes the answer **`video`** and only
  clips are returned, otherwise playable frames make it **`frames`**, otherwise
  **`none`** with an empty segment list — so every URL in one answer plays the
  same way. Segments are ordered by capture time and carry the same-origin
  `url` (built by `mediaUrlFor`), an optional `captured_at` (ISO 8601 with an
  explicit offset) and optional `file_size`. `total_bytes` sums the segments'
  real disk sizes.
- **A missing card is not an empty card.** A missing/soft-deleted card and a
  missing journal are `not_found` (the panel can drop the card), while a card
  with nothing servable is a normal `none` answer.
- **The app's summary URL rides along additively.** When the backend's
  `timeline_cards` has a `video_summary_url` column (the owned compatibility
  view and a current app database do; an older app database may not), its
  non-empty value is returned as the optional `summary_url` field. It is a
  contract field only — **the overlay does not auto-play or fetch it in
  0.13.0**, so no new network destination is introduced by it.

### 2.4 The two routes (`src/panel.ts`)

Both are registered in the same `registerPanelRoutes` block, both are
`methods: ['GET']`, both are read-only, and both answer the tree's normal JSON
failure shape on error. `PanelRouteOptions.mediaDirectories` injects the two
roots for tests (and for a launch whose data directory is non-default), so the
suite never reads the real Mac's files.

- **`GET /api/dayflow/card/media?record_id=N`** — **the 27th unique path and
  28th method entry**. A missing, non-decimal, zero, or negative `record_id` is
  `400`; an absent/deleted card is `404`; success is
  `{ media: PanelCardMedia }`.
- **`GET /api/dayflow/media?kind=video|frame&path=…`** — **the 28th unique
  path and 29th method entry**. It serves the bytes the card route's URLs
  name: `kind` selects the directory, `path` is contained to it by real path,
  and a `Range` request answers `206`. The failure ladder is the module's: `400`
  unknown kind/missing path, `403` escaped path, `404` missing root/file/
  non-media suffix, `416` unsatisfiable range.
- No other route changes: the day/month/week payloads are untouched, nothing
  is added to the mount-time reads, and the two routes are fetched **only when
  the overlay opens**.

### 2.5 Contracts (`src/panel-contract.ts`) and client

- **Contract additions (additive only):**
  `PanelCardMediaSegment` (`url`, optional `captured_at`, optional
  `file_size`), `PanelCardMediaCard` (`record_id`, `start_ts`, `end_ts`,
  `title`), `PanelCardMedia` (`card`, `kind: 'video' | 'frames' | 'none'`,
  `segments`, `total_bytes`, optional `summary_url`),
  `PanelCardMediaResponse` (`{ media }`), and the two path constants
  `PANEL_CARD_MEDIA_PATH` / `PANEL_MEDIA_PATH`. No existing field is renamed,
  removed, or repurposed.
- **`src/client/quick-look.tsx` (new)** — one portal overlay over the day
  view, not a tab, view, or second entry point. It is a single shell with
  loading, empty, and error states: a `<video>` walking the card's clips in
  order (a finished clip advances to the next, stopping on the last instead of
  looping; **‹**/**›** step with wrap-around), a one-second slideshow of the
  card's frames with **Play/Pause** and the same stepping, and the empty state
  that names why a card has neither. A failed load shows the host's shortened
  reason and a **Retry**; a failed clip/frame keeps its player with a retry
  that remounts the element. The close button, Escape, and a backdrop press
  all close it; focus moves to the close button on open and returns to the
  card's play entry on close; the request aborts when the overlay closes. It
  never builds a media path — it hands each answered segment URL to
  `<video src>`/`<img src>`.
- **The day view (`src/client/day.tsx`)** — every card row gains the play
  entry in its quiet action row, **never gated by `edits_enabled`** (a Dayflow
  profile with **Allow edits** off keeps it; it is a read). Edit/Delete keep
  their shipped behaviour and gating; the overlay is per-card local state, so
  opening it never disturbs the day's filter or refresh.
- **Client data/format/locale/styles** — `fetchCardMedia` is the one lazy read
  (`GET`, `accept: application/json`, caller `AbortSignal`); `src/client/format.ts`
  carries the pure decisions (`quickLookKind`, `quickLookSegments`,
  `quickLookStep`, `quickLookAdvance`, `quickLookPosition`,
  `quickLookTimestamp`, `quickLookCaption`, `quickLookFrameAlt`,
  `quickLookSummary`, `truncateQuickLookError`), so the suite asserts them
  without a browser; `src/client/locale.ts` carries the bilingual copy; and
  `src/client/styles.ts` carries the overlay styles.
- **No new view, no new tool, command, skill, config key, or dependency.** The
  panel entry still has its four views; the day view gains one control and one
  dialog. `react-dom`'s `createPortal` is already a dependency of the client
  build; nothing new is installed.

### 2.6 Tests (799/799 measured)

Three new suites plus updates to the existing route/contract/client suites:

- **`tests/media.test.ts` (new, 18 cases)** — suffix→kind and kind→content-type
  rules; unknown/missing kind is `400`; URL round-trip; classification keeps a
  clip in `recordings` and a frame in `frames` and skips the other class, an
  outside file, and a missing file; a symlink out is skipped; a missing
  directory is "nothing to serve"; resolution accepts inside and refuses
  lexical escape/absolute/symlink-out; missing root/file/wrong suffix are
  `not_found`; empty path is `400`; Range parsing/clamping/`416`; `200` bytes
  with type and no-store; `206` slice with `Content-Range`; `416` with size and
  no bytes; unknown kind/missing path/escape/missing file refusals; an empty
  file is `200` with zero bytes and no satisfiable range.
- **`tests/card-media.test.ts` (new, 10 cases)** — native stills inside a
  card's range in capture order; a recording is preferred over stills; a card
  with nothing servable is `kind: none` and a summary URL rides along; an empty
  summary URL stays off the wire; missing/deleted card and missing journal are
  `not_found`; a symlinked frame out of the frames directory is skipped; an
  imported Dayflow card plays the app recordings from the app database; the two
  routes together answer the quick look and serve its bytes; `record_id`
  validation and `404`; the byte route's `400`/`403`/`404` ladder.
- **`tests/client-quicklook.test.ts` (new, 13 cases)** — unknown kind degrades
  to the empty state; only segments with a URL are playable, in host order;
  prev/next wrap; automatic playback advances but stops at the last segment;
  the position read-out is one-based and bounded; capture time formatting; the
  caption pairing; frame alt text; the header read-out with/without size; a
  long host failure is trimmed; the read is one `GET` of the card-media route;
  a card's own media URLs are played as sent and never rebuilt; a rejected read
  keeps the host error readable.
- **Updated suites** — the route inventory asserts both new `GET` registrations
  and the 28/29 total; the contract/plugin suite lists the new path; the client
  format suite covers the new copy and pure helpers; the day/insights suites
  keep their shipped assertions. `npm test` measures **799 tests, 799 pass, 0
  fail** (5.0 s), and `npm run typecheck`, `npm run build`, and `npm run
  check:package` are green.

## 3. Read-only safety (the line's one hard rule)

This line adds **no write anywhere**. The safety model is the patch's acceptance
surface, not a footnote:

1. **Both routes are `GET` only.** There is no `POST`/`PUT`/`DELETE` on either
   path and no body is read.
2. **No write system call exists in the new host modules.** `src/media.ts` and
   `src/card-media.ts` contain no `writeFile`, `unlink`, `rm`, `rename`,
   `appendFile`, or journal-write path; the byte route reads with
   `open(path, 'r')`. A media look never moves, deletes, or manages a file —
   frame deletion stays `v0.12.0`'s explicit, confirmed storage prune.
3. **No database write.** The active backend is opened read-only for the card
   and its `screenshots` rows; the Dayflow app's database is never opened for
   writing.
4. **No configuration write and no new config key.** The two directory roots
   are resolved from existing paths/config; the overlay writes no profile key
   and nothing new is persisted. Open/closed state, current segment, and
   slideshow state are component memory only.
5. **The app's own files stay the app's.** The recordings directory is opened
   read-only; the plugin never writes there. The frames directory is read by
   this line and remains the only directory `v0.12.0`'s prune may delete from.
6. **Containment is enforced twice, by real path.** A relative-looking path,
   `..`, an absolute path, or a symlink cannot escape its class's directory;
   only files whose stored `screenshots` rows point at them are ever classified,
   so the route is not a directory browser.
7. **No media leaves the Mac.** Nothing calls a model, uploads a clip, or adds
   an analysis request. The bytes are same-origin `GET`s to the local host with
   `private, no-store`; the app's own `summary_url`, when present, is carried
   as a data field and is not auto-played. Analysis stays **text-only**; **D11
   is not reopened.**
8. **No new capture.** Quick look shows media that already exists — the app's
   recordings and the plugin's frames under the user's own
   `capture.keepFramesDays`. It adds no capture, no screenshots row, and no
   retention change; a profile that never enabled capture sees only imported
   app recordings when the app database is present, read-only.
9. **No privacy default moves.** `capture.enabled` stays `false` and
   `analysis.consent` stays `none` by default. The honest limitation is stated
   in the panel docs rather than implied: quick look shows the media this Mac
   already recorded, including whatever the app recorded in a window the user
   did not mark private — the same exposure the app has, on the user's own
   machine.

## 4. Acceptance (assertion level)

1. `GET /api/dayflow/card/media?record_id=N` on a native card returns the
   frames inside the card's range in capture order, as same-origin URLs under
   the media route, with their sizes and `kind: 'frames'`.
2. On an imported Dayflow card (app database backend), the same route returns
   the card's recording clips as `kind: 'video'` and prefers them over any
   stills; on a card with nothing servable it answers `kind: 'none'` and an
   empty segment list, not an error.
3. A missing/deleted card and a missing journal answer `404`; a missing,
   non-decimal, zero, or negative `record_id` answers `400`, and neither writes
   anything.
4. The media route serves a contained file as `200` with its media type and
   no-store headers, a `Range` request as `206` with the correct
   `Content-Range` slice, and an unsatisfiable range as `416` with
   `bytes */size`; `400`/`403`/`404` cover unknown kind, an escaped path, and a
   missing root/file/non-media suffix.
5. A relative, absolute, `..`, or symlink path that resolves outside its class
   directory is never served (`403` by request or skipped by classification),
   and a file of the other class is not served.
6. The overlay fetches the card-media route only when it opens, aborts an
   in-flight read when it closes, renders the video player for `video`, the
   one-second slideshow for `frames`, and the explained empty state for
   `none`; close button, Escape, and backdrop close it and focus returns to the
   card's play entry.
7. The play entry is present on every day card, including a Dayflow profile
   with **Allow edits** off; edit/delete keep their shipped gating.
8. No write exists on the line: the two routes are `GET`-only, the new modules
   contain no write call, a media read leaves the journal, the app database, the
   files, and the profile byte-identical, and no model call or analysis request
   is added.
9. The counts hold on the tagged tree: **799/799** tests, **28** unique panel
   paths / **29** method entries (**13** `GET` + **16** `POST`), schema **v10**,
   **5** slash commands, **23** tools, **8** skills, one panel entry with
   **four** views; `npm run typecheck`, `npm run build`, and `npm run
   check:package` are green on the tagged tree, and the cut re-measured the
   same counts rather than copying the plan (the release commit bumps only the
   version and the release docs).

## 5. Route and count budget

| Measure | `v0.12.0` (26th, cut) | `v0.13.0` (27th, cut) | Delta |
| --- | --- | --- | --- |
| Panel paths | 26 | **28** | +2 (`card/media`, `media`) |
| Method entries | 27 (11 `GET` + 16 `POST`) | **29** (13 `GET` + 16 `POST`) | +2 `GET` |
| Tests | 757 | **799** | +42 |
| Owned schema | v10 | **v10** | none |
| Slash commands / tools / skills | 5 / 23 / 8 | **5 / 23 / 8** | none |
| Panel entry / views | 1 / 4 | **1 / 4** | none (overlay, not a view) |
| Config keys / privacy defaults | — | — | none moved |
| npm publishes | 0 | **0** | none |

The route arithmetic is exact: the card-media read is the **28th** method
entry (27 + 1) on the **27th** unique path, and the byte route is the **29th**
method entry on the **28th** unique path. The new methods are `GET` because the
line is read-only; no `POST` moves.

## 6. Risks and rollback

- **R1 — The media is private screen content.** A frame or clip can contain
  anything that was on screen. Mitigations: the line adds no capture (it shows
  media the user already has), serves it only same-origin with `private,
  no-store`, makes no model/network call, adds no telemetry, and keeps the
  media on this Mac; the overlay requires the user to open a card, and nothing
  auto-plays. The honest limitation — the app's recordings show what the app
  recorded, including windows the user did not mark private — is stated in the
  panel documentation, not hidden.
- **R2 — Path traversal / serving the wrong file.** Mitigations: the two
  containment checks (lexical and real path), the class↔suffix rule, "only
  files a stored `screenshots` row points at", and the test suite's escape and
  symlink cases.
- **R3 — Large videos.** Mitigations: streaming by Range (`206`, 1 MB-scale
  slices of the requested file), `content-length` from the real stat, and the
  browser's own media element seeking; nothing loads a whole directory or
  buffers a file into memory beyond the requested slice.
- **R4 — Stale rows and missing directories.** A deleted/moved recording, an
  older app database without `video_summary_url`, or an absent recordings
  directory must not fail the day view: classification skips the row and the
  card lands in `none`; `summary_url` is selected only when the column exists.
- **R5 — Accessibility of a new dialog.** Mitigations: the overlay is
  `aria-modal` with a labelled dialog, focus moves to close on open and back to
  the card entry on close, Escape and backdrop close, and the empty/error
  states are text, not icon-only.
- **R6 — Count drift.** The tree has a route-count test; the cut re-measured
  799/28/29 rather than copying the plan (confirmed on `994b548`), and
  `README.md` and `PANEL.md` carry the 28/29 route lines (README also names the
  799-test suite), and `PUBLISH_PLAN.md` names `0.13.0` with its re-measured
  figures. `ARCHITECTURE.md` still calls the 0.13.0 tree "unreleased" — a
  remaining docs step outside this page.
- **Rollback is a plain commit revert.** The line writes no data, no schema, no
  config, and no file; a reverted build opens the same journal, the same app
  database, and the same frames exactly as `v0.12.0` does, and the card simply
  loses its play entry. There is no migration to unwind, no profile value to
  restore, and no retained state to clean up.

## 7. Tag, real week, 1.0.0, and npm

- **Tag: `v0.13.0`, the 27th — cut 2026-12-01.** One release commit
  (`994b548`, `chore(release): 0.13.0`) bumped `package.json`/
  `package-lock.json` from **0.12.0** to **0.13.0**; one **annotated tag** sits
  on it (`v0.13.0` → tag object `8ea6c4f3ff21b65698a52757d69d1734ea925290`),
  and one **GitHub Release** is marked **Latest**. `v0.12.0` is the 26th tag
  and now the **previous tag**; `v0.11.2` (25th) is the tag before it. The
  trail is **27 tags / 27 GitHub Releases**. No `v0.13.x` tag between `v0.12.0`
  and this cut exists, and no `v0.13.1` except the blocking contingency below.
- **The real week runs on the tagged `v0.13.0` tree.** The earlier `v0.12.0`
  assignment was superseded **before any week ran** (no validated days lost):
  the installed replacement the week validates must include the look-back the
  app performs. The owner-facing manual and sign-off are
  [`REAL_WEEK.md`](REAL_WEEK.md), and the release round moved its tree name and
  Day 0/Day 1–7 lines to **`v0.13.0`**; its completion —
  **"REAL_WEEK.md completed on the `v0.13.0` tree with 7 PASS days"** — is the
  1.0.0 gate. **The week is the next action**, and it is the owner's.
- **1.0.0 is planned as the 28th tag**, cut only after that week's 7 PASS days,
  as a release commit only (no functional diff from `v0.13.0`); it is not cut.
- **Blocking contingency:** a blocking finding during the week produces
  **`v0.13.1`, the 28th tag**, and a re-validated window; **`v1.0.0` then
  becomes the 29th tag**. A non-blocking finding is recorded and does not add a
  tag.
- **npm:** the publish candidate is **`0.13.0`**, not `0.12.0`; **P1** (the
  owner's per-release confirmation) and **P2** (an `npm whoami`-verified login
  or fresh token) are **still missing**, so the cut shipped as an annotated tag
  and GitHub Release only and **nothing is published**. The publish itself is a
  separate owner-confirmed step; [`PUBLISH_PLAN.md`](PUBLISH_PLAN.md) names the
  **`0.13.0`** candidate with the re-measured counts, packs, and the
  still-missing **P1**/**P2**, on its own page.

## 8. What this line is not

It is **not** image admission or D11: no frames, clips, thumbnails, or
transcripts go to a model, no analysis request changes, and no
`includeImages`/attachment/`privacy_apps` surface is added — analysis stays
text-only and D11's image line keeps its own unopened slot. It is also not: a
new schema version (v10 stays), a new capture mode or retention change (frames
and recordings are read as they already exist), a storage-management change
(prune stays `v0.12.0`'s confirmed write), a new tool, command, skill, config
key, panel view, or entry point, a second media browser or gallery, a
transcription/OCR/AI summarization of media, a publish, or a change to the day,
month, week, or insights payloads. It adds **two read-only `GET` routes, one
card control, one overlay, and the tests and docs beside them** — and nothing
else.

## 9. Release-round checklist (landed, and what remains outside this page)

The cut was honest only when these landed with the release commit. Its file
scope was this page plus [`ROADMAP.md`](ROADMAP.md); this revision also records
the state in [`OWNER_DECISIONS.md`](OWNER_DECISIONS.md). The record as cut:

1. **Landed** — `package.json` / `package-lock.json`: **0.12.0 → 0.13.0** in the
   release commit `994b548`.
2. **Landed** — [`CHANGELOG.md`](../CHANGELOG.md): the 0.13.0 entry (the quick
   look, the two routes, the counts, the read-only statement).
3. **Landed, with one stale sentence left** — [`README.md`](../README.md): the
   status line, the route/test counts (**28** unique paths / **29** method
   entries; **799** tests), and the tag list are on `v0.13.0`; but the status
   block still contains a sentence calling the quick look "the unreleased
   **0.13.0 Quick look**", which contradicts its own cut status and remains a
   separate docs fix.
4. **Landed** — [`PANEL.md`](PANEL.md): the **Quick look** section and the
   route-count paragraph (28 unique paths / 29 method entries, 13 `GET` + 16
   `POST`); [`MIGRATION.md`](MIGRATION.md) names the quick look and the app
   recordings it reads.
5. **Landed** — [`PUBLISH_PLAN.md`](PUBLISH_PLAN.md): candidate **0.13.0**, the
   re-measured counts and pack figures, and **P1**/**P2** still listed as
   missing (the publish itself remains a separate owner-confirmed step).
6. **Landed** — [`REAL_WEEK.md`](REAL_WEEK.md): the validation tree is
   **`v0.13.0`** and its Day 1–7 table includes the quick-look check (open a
   card, play its clip or step its frames, confirm no write and no data
   change).
7. **Landed** — the tag/release itself: annotated **`v0.13.0`**, GitHub Release
   **Latest**, **27 tags / 27 releases**, CI green on `main` and on the tag.

## 10. Revision record

- **2026-12-01 — release revision: `v0.13.0` cut as the 27th tag.** Release
  commit `994b548` (`chore(release): 0.13.0`), annotated tag `v0.13.0` (tag
  object `8ea6c4f3ff21b65698a52757d69d1734ea925290` → `994b548`), GitHub
  Release **Latest**, cut 2026-12-01; trail **27 tags / 27 GitHub Releases**,
  `v0.12.0` the previous tag. The tagged tree re-measures **799/799** tests and
  **28** unique panel paths / **29** method entries (**13** `GET` + **16**
  `POST`), schema **v10**, **5/23/8** commands/tools/skills, one entry with
  four views, with `npm run typecheck`, `npm run build`, and `npm run
  check:package` green (170 files / 2.84 MB packed) and CI green on `main` and
  on the tag. The real week runs on the tagged `v0.13.0` tree, **1.0.0 is
  planned as the 28th** tag (**29th** with a blocking `v0.13.1`, the 28th), and
  the npm candidate is `0.13.0` with **P1**/**P2** still missing (nothing
  published). **No `v0.13.1`, `v0.14.x`, or `v1.0.0` tag is pre-written.**
- **2026-12-01 — planning revision, measured on the quick-look tree.** The day
  card's read-only quick look is implemented on `main` (`0ce189c`), planned as
  **`0.13.0` (the 27th tag)** at the time; the tree measured **799/799** tests,
  **28** unique panel paths / **29** method entries (**13** `GET` + **16**
  `POST`), schema **v10**, **5/23/8** commands/tools/skills, one entry with four
  views, with `npm run typecheck`, `npm run build`, and `npm run check:package`
  green. The real week moved to the planned `v0.13.0` tree, **1.0.0 became the
  28th** tag (**29th** with a blocking `v0.13.1`, the 28th), and the npm
  candidate became `0.13.0` with **P1**/**P2** still missing.
