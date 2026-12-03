# Publish plan: `0.15.0`, the first npm publish candidate

[← Back to README](../README.md)

**Status: `v0.15.0` is tagged, and nothing is on npm.** The tag is cut —
release commit **`524de10`** (`chore(release): 0.15.0`), annotated tag object
**`d81cb62`**, the **29th** tag and GitHub Release, `Latest` (the trail is
**29 tags / 29 GitHub Releases**) — and `package.json` says **0.15.0**, the tree
measures **938/938** tests, **29** unique host Fetch paths over **31** method
entries (fourteen `GET`, seventeen `POST`), schema **v10**. None of that
publishes anything. D7 is answered `yes` (2026-11-27) — that authorises
publication, it does not perform it, and the owner's **per-release confirmation
is still missing** (P1). The name `dsh-plugin-dayflow` still answers **404**,
this machine is **not logged in** to npm (`npm whoami` → `need auth` /
`ENEEDAUTH`; pinned to the public registry → `E401`, so the token line already in
`~/.npmrc` is stale), and `scripts/release.mjs` has no publish step. Nothing on
this page has run: it is the plan, the preconditions, the steps, the failure
paths, the checklist and the record sheet for the **one manual step that follows
the tag**.

Checked against `main` @ `524de10` (`git describe --tags` → `v0.15.0`, exact —
`main` is at the tag, no commit past it; this page's revision is the uncommitted
docs-only edit on top of it, part of the round's post-tag docs work) on
2026-12-03, package **0.15.0**, **938/938** tests, Node v25.8.1, npm 11.11.0,
macOS 15.1 (arm64). The publish itself runs from the **tag commit `524de10`**.
The `npm pack` figures in §8 were measured from the **`v0.15.0` tag tree** (a
clean `git archive` extraction with `npm ci` in it) and are therefore final for
the publish artifact.

**Recommended first version: `0.15.0`.** The reasoning — the direct-endpoint
cut, the tag order, and why the current tag is the first publish — is in
[OWNER_DECISIONS.md](OWNER_DECISIONS.md#d7--npm-publication) and
[PATCH_PLAN_0.15.md](PATCH_PLAN_0.15.md) (§7 tag arithmetic, §11 the release-round
checklist); this page does not re-argue it, it makes the step checkable. (The
earlier `0.14.0`-first, `0.13.0`-first, `0.12.0`-first, `0.11.x`-first and
`0.9.2`-first recommendations predate this cut; the tag's own copy of D7 still
recommends `0.14.0` first, because the cut-record updates are the round's
post-tag docs work, not the tag's.)

## 1. Scope: what the publish step is and is not

| | |
| --- | --- |
| **Authorised** | D7 = `yes` for npm publication as a **separate reviewed step** ([OWNER_DECISIONS.md](OWNER_DECISIONS.md#d7--npm-publication)); it changes no tag, no line, no code. |
| **Unmet** | the owner's per-release confirmation (P1), the npm login/token (P2), and the 2FA path that depends on it (P8). The tag is **no longer** among the unmet items: `v0.15.0` is cut and clean. |
| **Candidate** | `0.15.0` — the **direct OpenAI-compatible endpoint** release. Analysis gains a **second analyser** behind an optional `analysis.endpoint` block (`baseUrl` / `model` / optional `label?`; schema stays **v10**, no journal table/row/view/tool/command/skill or configuration-default change, still **5** commands / **23** tools / **8** skills). Settings → Analysis gains a **Provider endpoint** card with **presets** — **Custom (OpenAI-compatible)**, **DeepSeek**, **智谱 GLM**, **Kimi**, **OpenRouter** (a preset fills the base URL and seeds the model suggestions), a free-text **Model** (so a new model id needs no release), a **password** API-key field that is never prefilled (a blank field keeps the stored key; the host's masked preview is the placeholder), and **Test & save** / **Clear API key** / **Use host default**. The key lives in the **host credential store** — the DSH credentials seam — under the reference **`DAYFLOW_ANALYSIS_API_KEY`** — read through the host's credential seam (`ctx.credentials` structurally, no new npm dependency; host owns the value, masking and rotation), resolved **once per call** so a rotated key applies without a restart, and **never** written to the profile, journal, logs, panel state or a route answer (the `GET` uses `describe()` only; both probes and calls redact the exact key from quoted bodies). **Test-before-save** validates, probes `POST {baseUrl}/chat/completions` with the effective key, and persists only after the probe passes; clearing both endpoint fields returns to the profile's host `provider`/`model` pair, and the explicit **host default** fallback stays the shipped path — a profile that never declares the block resolves and behaves **byte-identically** to `v0.14.0`. Consent treats the endpoint as **cloud**: `none` blocks, `cloud` accepts, `local` accepts only a loopback URL (`localhost`/`127.0.0.1`/`::1`, else `consent:endpoint-not-local`) at profile load, save and probe; the call sets `redirect: 'error'` so a validated URL cannot bounce the bearer key elsewhere, and analysis stays **text-only** (**D11** stays open). The panel route is the additive **`GET`/`POST /api/dayflow/analysis/endpoint`** (one path, two methods: the endpoint read and its test-and-save); the route inventory moves **28 / 29 → 29 / 31**. The cut carries `0.14.0`'s **native screen recording** (one long-lived ScreenCaptureKit `SCStream` helper → segmented `AVAssetWriter` H.264 mp4 under `$DSH_HOME/dayflow/videos/`, frames drawn from the same stream, privacy gate inside the helper, **local-only and never analysed**; one-key rollback `capture.videoEnabled: false`), `0.13.0`'s read-only **Quick look** (native-first on an owned profile, the app's clips on a Dayflow profile), `0.12.0`'s **panel-entry completion** (goal setting, the Settings view, card review/edit, storage), and the `0.11.x` **install-and-replace/migration** mechanics (owned-journal auto-selection, the permission-aware card with its deep link, migration onboarding and tooling). No tag, line or code changes at publish time. |
| **Not in CI** | `.github/workflows/ci.yml` has a test matrix (`macos-15`, Node 24 and 22 with `--experimental-sqlite`) that also runs `check:package`, and a `release-check` job that fails unless the tag equals `v$(package.json version)`. There is **no publish job**, and `permissions: contents: read`. |
| **Not in the release script** | `scripts/release.mjs` (the script that cut `v0.15.0`) runs `npm test`, bumps `package.json` + `package-lock.json`, commits `chore(release): <version>` (it stages `package.json`, `package-lock.json`, `CHANGELOG.md`), creates the **annotated** tag, pushes `main` + tag, and runs `gh release create`. It refuses a dirty tree other than `CHANGELOG.md`, a non-`main` branch, or an existing tag. It does **not** publish. |
| **Not part of the tag** | The tag and its GitHub Release stand whether or not the publish happens. The publish adds **no** tag of its own; the post-publish documentary updates are a normal docs commit (no new tag). |
| **This page** | A **post-tag** docs revision: it was updated after `524de10`, so the tag's own copy of this page is the **`0.14.0`-era** revision (it recommends publishing `0.14.0`), and the tag's copies of `OWNER_DECISIONS.md`, `ROADMAP.md`, `NATIVE_CAPTURE.md` and `RUNBOOK.md`'s status lines are pre-cut or partly pre-cut status revisions: `OWNER_DECISIONS.md` still recommends `0.14.0` first (D7's copy says a one-line "publish 0.14.0"); `ROADMAP.md`'s top status block and several forward sections still call `v0.14.0` Latest and `v0.15.0` planned (not cut), list **28 tags**, and quote **853/853** tests over **28 / 29** routes (a later 2026-12-03 release-revision block in the same file does record the cut); `NATIVE_CAPTURE.md` reports the `v0.14.0` numbers (**853/853**, **28 / 29**, a **175**-file package); `RUNBOOK.md` still prints package **0.14.0** and **28 tags** in places even though its measured lines say **938/938**, **29 / 31** and **180 files** on the 0.15.0 working tree. The release commit `524de10` updated `CHANGELOG.md`, `README.md`, `README.zh.md`, `ARCHITECTURE.md`, `CONFIGURATION.md`, `PANEL.md`, the new `PATCH_PLAN_0.15.md`, `PROVIDERS.md`, `REAL_WEEK.md`, `ROADMAP.md`'s 0.15.x planning/release-revision blocks and `RUNBOOK.md`'s measured lines, and `REAL_WEEK.md` is already the `v0.15.0` week manual. The publish runs from the tag, which means the published tarball carries the tag's documentation — a documentation-only difference from the round's post-tag docs work on `main`. Do **not** move the tag to carry docs; if a clean shipped page is worth another tag, that is an owner decision (a docs-only patch), not part of this step. |

The ordered release strategy (tag first, then publish) and the imperative not to
automate the publish are in [PATCH_PLAN_1.0.md](PATCH_PLAN_1.0.md) §7 (tag
order, rollback) and §6 (the per-patch Definition of Done; npm only as a
separate owner-confirmed step), with the direct-endpoint line recorded in
[PATCH_PLAN_0.15.md](PATCH_PLAN_0.15.md) (the line's plan of record, now with
the cut's measured facts), the native-video line in
[PATCH_PLAN_0.14.md](PATCH_PLAN_0.14.md) and the quick-look line in
[PATCH_PLAN_0.13.md](PATCH_PLAN_0.13.md). The operator-facing
upgrade/rollback material is in [RUNBOOK.md](RUNBOOK.md) §5–§6; this page only
adds the registry step.

## 2. Preconditions: all of them, each verifiable

Every row must be **green** before `npm publish`. A red row stops the publish; it
does not stop the tag.

| # | Precondition | Verify | State 2026-12-03 |
| --- | --- | --- | --- |
| **P1** | **Owner confirms the exact version and the public name in writing** — a one-line "publish `dsh-plugin-dayflow@0.15.0`, public" is enough (D7's yes is authorisation, not a per-release confirmation). | the owner's message, quoted in the §6 record | **missing** |
| **P2** | **`npm whoami` succeeds** against the public registry, as the account that should own the package. | `npm whoami --registry=https://registry.npmjs.org` → a username | **fails** — `need auth`/`ENEEDAUTH` on the default (mirror) registry, `E401 Unauthorized` on `registry.npmjs.org`: the stored `_authToken` is stale. `npm login --registry=https://registry.npmjs.org` or a fresh granular token is required; both live **outside this repository** |
| **P3** | **The name is still unclaimed.** A 404 today is a snapshot; names can be taken at any time in between. | `curl -s -o /dev/null -w '%{http_code}\n' https://registry.npmjs.org/dsh-plugin-dayflow` → `404`; `npm view dsh-plugin-dayflow version --registry=https://registry.npmjs.org` → `E404` | **green** (404, re-check immediately before publishing) |
| **P4** | **The publish targets the public registry, not the configured mirror.** The default here is `https://registry.npmmirror.com` (`npm config get registry`), which is a read-only mirror; publish must be pinned with `--registry=https://registry.npmjs.org`. Do not edit `~/.npmrc`'s registry permanently to force it. | `npm config get registry`; every registry command in §3 carries `--registry=https://registry.npmjs.org` | **attention** — mirror is the default |
| **P5** | **The release tag is final and the source tree is clean.** The publish runs from the tagged commit, never from a dirty tree and never from `main` ahead of the tag. The tag is annotated, the version in it is `0.15.0`, and the tag push was CI-green (`test` matrix + `release-check`). | `git checkout v0.15.0`; `git describe --tags --exact-match` → `v0.15.0`; `git cat-file -t v0.15.0` → `tag`; `node -p "require('./package.json').version"` → `0.15.0`; `git status --porcelain` → empty | **satisfied** — annotated tag object `d81cb62` → release commit `524de10`; tag-push CI run **47076910022** succeeded for all three jobs (`test (24)`, `test (22, --experimental-sqlite)`, `release-check`) |
| **P6** | **The gates at the tag are green** (§3 step 2), including `npm test` at the cut's recorded count, `npm run typecheck`, `npm run build`, and `npm run check:package`, plus the real-cloud smoke the cut requires. | the commands and outputs in §3 step 2; the smoke record in §8 | **green** — measured 2026-12-03 from a clean `git archive v0.15.0` extraction after `npm ci`: **938/938** tests, typecheck clean, build green, `check-package: ok · 180 files · 3.00 MB packed · 5.52 MB unpacked`; real-cloud smoke **PASS** recorded on the release commit `524de10` (§8). The tag-push CI is green (P5) |
| **P7** | **The tarball is reviewed and clean**: required entry points present, no `src/`, `tests/`, `scripts/`, `node_modules/`, `.map`, `.tgz`, `.github/`, no secret material. | §3 step 3 audit; measured at the tag on 2026-12-03, evidence in §8: **180 files / 3,144,428 B = 3.00 MB packed / 5,790,311 B = 5.52 MB unpacked**, 0 forbidden paths, 0 credential values | **green for the tag artifact** — the tag is immutable, so this is the publish artifact; re-audit whatever the checkout packs and compare against §8 |
| **P8** | **2FA/OTP is available for the publishing account** (or a granular token created with 2FA-bypass for a single publish), and the operator can answer the prompt. | after login: `npm profile get tfa --registry=https://registry.npmjs.org`; whichever path is used, the record says which | **unknown while logged out** — cannot be checked before P2 |
| **P9** | **The release-semantic gates hold**: tag == `v$(package.json version)` (`v0.15.0` == `v` + `0.15.0`); `0.15.0` is a stable version (no `-suffix`) so it goes to `latest`; the name has never been published, so the first publish **creates** `latest`; there is no older `latest` that could be newer. If a name-claim publish of an older version ever went first, `0.15.0` is still newer and the publish moves `latest` forward to it. | the checks in §3 step 5 | **green** — first publish; expected `dist-tags` → `{ latest: '0.15.0' }`; re-check right before publishing |
| **P10** | **Provenance is honestly absent.** npm only signs provenance from a supported CI OIDC context (GitHub Actions / GitLab CI); a local manual publish cannot produce it. Do **not** pass `--provenance`, and record "no provenance". | attempt only if a CI publish job is ever added; see §5 | **not available** — local publish |

## 3. The steps, in order

Run from a **checkout of the tag**, with `--registry=https://registry.npmjs.org`
on every command that talks to the registry. Stop at the first failure and go to
§4; never continue past a red step.

### Step 0 — owner confirmation

P1 above. Record the owner's line, the version, the name, and the intended npm
account. The publishing account **becomes the package owner** (an unscoped name
has no org model), so confirm it is the intended one before the first publish.

### Step 1 — checkout the tag and prove identity

```sh
cd dsh-plugin-dayflow
git fetch --tags
git checkout v0.15.0
git describe --tags --exact-match            # v0.15.0
git cat-file -t v0.15.0                      # tag   (annotated, not lightweight)
git rev-parse v0.15.0                        # d81cb62…  the tag object
git rev-parse v0.15.0^{commit}               # 524de10…  the release commit
node -p "require('./package.json').version"  # 0.15.0
git status --porcelain                       # empty
```

If the describe line prints anything other than `v0.15.0`, the tag object is not
`d81cb62`/the commit not `524de10`, or the tree is not clean, stop — you would be
building an artifact the tag does not name.

### Step 2 — re-run the gates at the tag

```sh
npm ci
npm test          # tests 938 · pass 938 · fail 0 (the v0.15.0 count; 853 at v0.14.0, 799 at v0.13.0, 757 at v0.12.0, 631 at v0.11.1, 610 at v0.11.0, 557 at v0.9.2)
npm run typecheck # exit 0, no diagnostics
npm run build     # host (tsc) and client bundle
npm run check:package   # check-package: ok · 180 files · 3.00 MB packed · 5.52 MB unpacked
```

Plus the two CI legs on the tag push: `test` (Node 24, Node 22 with
`--experimental-sqlite`) and `release-check` (tag == version). They are already
green for this tag (run **47076910022**, 2026-12-03). The cut itself proved the
non-reproducible gates in [PATCH_PLAN_1.0.md](PATCH_PLAN_1.0.md) §6 and the
**real-cloud smoke** — that one is a tag gate and cannot be re-derived here; it
is already recorded on the release commit (§8), so a re-run is optional. If you
do re-run it, use [`scripts/cloud-smoke.mjs`](../scripts/cloud-smoke.mjs) per
[`SMOKE.md`](SMOKE.md), record the PASS line, and keep the record outside the
repo; without a PASS record at all, the release would not have been tagged and
this page would not apply.

`npm test` builds first (`prepack`/`build`), so `lib/` in the working tree comes
from the tag's `src/`; `lib/` is gitignored and never committed — the published
artifact is built at publish time from the tagged source, which is why the
checkout must be the tag.

### Step 3 — audit the tarball

```sh
# in the v0.15.0 checkout
mkdir -p /tmp/dayflow-publish-0.15.0
npm pack --dry-run --json > /tmp/dayflow-publish-0.15.0/pack.json
node scripts/check-package.mjs /tmp/dayflow-publish-0.15.0/pack.json
npm pack --pack-destination /tmp/dayflow-publish-0.15.0
cd /tmp/dayflow-publish-0.15.0
```

Then check the artifact, not just the report:

```sh
shasum -a 1 dsh-plugin-dayflow-0.15.0.tgz
openssl dgst -sha512 -binary dsh-plugin-dayflow-0.15.0.tgz | openssl base64 -A   # sha512-<b64> == pack.json .integrity
tar -tzf dsh-plugin-dayflow-0.15.0.tgz | sed 's#^package/##' | grep -v '^$' | sort > tar-files.txt
# required: package.json, lib/index.js, lib/client.js, lib/types/index.d.ts,
#           cordis.patch.yml, README.md, README.zh.md, CHANGELOG.md, LICENSE,
#           skills/{dayflow,long-task,memory,onboarding,reflection,review-queue,standup,weekly-review}/SKILL.md
# forbidden: ^(src|tests|\.test-build|\.github|scripts|node_modules|out)/ · *.tgz · *.map · *.tsbuildinfo · non-declaration .ts
```

At the `v0.15.0` tag the expected values are **180 files**,
**3,144,428 B packed / 5,790,311 B unpacked**, `shasum`
`7fd68a5ca023ee60549bff3161216ad9d7881537`, `integrity`
`sha512-ZXqVRR9EADxpk9kCsm5vz3oIl9sQWriYKJYZfJ1WFtwaSH25vEO2LbT1N+GcSgokwJTvkBRtJU4Chm68QZsb2g==`.
Record `file count`, `size`, `unpackedSize`, `shasum`, `integrity` from
`pack.json`, and compare the file list with the accepted `npm pack --dry-run`
list — the published file list must be identical to the audited one. `pack.json`
is not pure JSON: `npm pack --json` prints the build banner on stdout before the
array (`built lib/client.js (… kB)`), which is why `check-package.mjs` starts
at the first line that opens `[`. Any other reader (node, `jq`) must slice from
that line too. Also grep the extracted tree for credential shapes (`sk-…`,
`ghp_…`, `AKIA…`, `-----BEGIN … PRIVATE KEY`, `_authToken`, `Bearer <token>`):
expected hits are only documentation naming a **reference** (`apiKeyEnv`, in
`CHANGELOG.md` and seven docs: `DECISION_BRIEFS.md`, `OWNER_DECISIONS.md`,
`PATCH_PLAN_0.10.md`, `PATCH_PLAN_0.15.md`, `PROVIDERS.md`, `PUBLISH_PLAN.md`,
`ROADMAP.md`), the fake fixture name in prose (`FIXTURE_LLM_SECRET`, in three
docs: `OWNER_DECISIONS.md`, `PATCH_PLAN_0.10.md`, `PUBLISH_PLAN.md`), and this
page naming `//registry.npmjs.org/:_authToken` while describing the stale line —
never a value. A loose `sk-` scan also hits `task-…` substrings in prose and
code (e.g. `task-unavailable:` in `lib/automation/insights.js`); that is a false
positive, not a key.

### Step 4 — review `npm publish --dry-run` (operator, part of the publish step)

```sh
npm publish --dry-run --access public --registry=https://registry.npmjs.org
```

This sends nothing. Confirm the printed contents, that the version is `0.15.0`,
the name is `dsh-plugin-dayflow`, no `src/`/`tests/`/`scripts/`, and that the
`latest` tag is the intended destination. **This page's author did not run it** —
it belongs to the publish step and to the operator holding the credentials.
(The dry run is also where a wrong `package.json` version or a wrong registry
shows up cheaply.)

### Step 5 — publish, once

```sh
# the pre-publish semantic checks (P9)
VERSION="$(node -p "require('./package.json').version")"     # 0.15.0
TAG="$(git describe --tags --exact-match)"                   # v0.15.0
[ "$TAG" = "v$VERSION" ] || { echo "tag/version mismatch"; exit 1; }
LATEST="$(npm view dsh-plugin-dayflow dist-tags.latest --registry=https://registry.npmjs.org 2>/dev/null || true)"
node -e 'const [v,l="0.0.0"]=process.argv.slice(1); const p=s=>s.split("-")[0].split(".").map(Number);
  const a=p(v), b=p(l); const cmp=b[0]-a[0]||b[1]-a[1]||b[2]-a[2];
  if (cmp>0) { console.error(`refusing: latest ${l} is newer than ${v}`); process.exit(1); }
  console.log(`ok: latest ${l} is not newer than ${v}`)' "$VERSION" "${LATEST:-0.0.0}"

# the publish itself — stable version, default dist-tag `latest`, no `--tag`
npm publish --access public --registry=https://registry.npmjs.org
```

`0.15.0` has no prerelease suffix, so it must go to `latest`; do **not** pass
`--tag next`/`--tag alpha`. The name has never been published, so the first
publish **creates** `latest` (`latest: 0.15.0`); if a name-claim publish of an
older version ever went first, this publish still moves `latest` forward to
`0.15.0`. `--access public` is explicit and harmless for an unscoped name. If the
account uses 2FA, npm prompts for the one-time code: answer the prompt, do not
put the code on a command line where a shell or log keeps it, and never paste it
into chat or a document.

### Step 6 — verify the registry artifact (do not skip)

```sh
R=https://registry.npmjs.org
npm view dsh-plugin-dayflow version --registry=$R              # 0.15.0
npm view dsh-plugin-dayflow dist-tags --registry=$R            # { latest: '0.15.0' }
npm view dsh-plugin-dayflow@0.15.0 dist.integrity dist.shasum --registry=$R
# must equal the audited pack.json .integrity and .shasum

cd /tmp && rm -rf pub-verify && mkdir pub-verify && cd pub-verify
npm pack dsh-plugin-dayflow@0.15.0 --registry=$R
tar -tzf dsh-plugin-dayflow-0.15.0.tgz | sed 's#^package/##' | grep -v '^$' | sort \
  | diff - /tmp/dayflow-publish-0.15.0/tar-files.txt   # identical file list
```

Then the consumer layer, in an **isolated profile root** — never the operator's
real `web` profile: download/install the published package, link it into a copy
of the shipped `web` profile the way [RUNBOOK.md](RUNBOOK.md) §2 does for a
checkout (`~/.dsh/profiles/<name>/node_modules/dsh-plugin-dayflow` + the
`dsh.profile.bundles` row), boot that profile, and confirm the bundle row mounts:
the panel's Journal insights view opens and one read question answers (e.g.
`dayflow_status`). A `--dump-config` row alone proves registration, not a mount;
the heavier Web check (bundle registers, DOM mounts, no page errors) is the same
one [RUNBOOK.md](RUNBOOK.md) §1 describes for a checkout.

If the registry verification disagrees with the audited artifact, stop and go to
§4 — the version is already published, so the repair is deprecate + forward
patch, not republish.

### Step 7 — record the result and update the documents (docs commit, no tag)

Fill the §6 record (date, version, tag, sha, npm user, OTP path, registry URL,
`latest`, file count, packed size, shasum, integrity, verification results,
consumer-smoke result). Then one docs commit — **no new tag, no tag rewrite** —
updating what the publish changes:

- [README.md](../README.md) / [README.zh.md](../README.zh.md): the install line
  stops saying "from a checkout only" and names the published version; the status
  banner records D7 executed.
- [OWNER_DECISIONS.md](OWNER_DECISIONS.md): D7's "Unlocks" gains the publication
  date/version; the "nothing published" line is corrected.
- [RUNBOOK.md](RUNBOOK.md) §1: the health check `npm view dsh-plugin-dayflow
  version` expectation moves from `E404` to `0.15.0`; §5's "nothing is on npm"
  sentence is corrected.
- [ROADMAP.md](ROADMAP.md) and [CHANGELOG.md](../CHANGELOG.md): the published
  fact and this page's status header.
- This file: status line and the filled record.

Do not move, re-create, or annotate `v0.15.0` for the publish; its GitHub
Release was already created by `scripts/release.mjs` from the CHANGELOG section.

## 4. Failure paths and rollback

The safe rule is the documented one in
[PATCH_PLAN_1.0.md](PATCH_PLAN_1.0.md) §7: **a bad publish is repaired by
`npm deprecate` plus a forward patch, never by republishing the same version.**
Before any registry write, a failure changes nothing at all.

| Situation | Registry state | Action | Never |
| --- | --- | --- | --- |
| P1 absent / owner does not confirm | nothing written | stop; tag + Release stand; version stays unpublished; record it | publish on the strength of D7 alone |
| P2–P4 red (auth, name, registry target) | nothing written | fix the credentials/registry and re-run Step 4–5; nothing to roll back | publish through the mirror, or commit an `.npmrc` |
| `npm publish` returns 402/403 | nothing written | confirm the account and that the name is free; if the name was taken, **stop** — a rename is an owner decision, not a rescue | invent a scope or rename unilaterally |
| publish fails mid-way (network/registry 5xx) | **unknown** | check `npm view … version` first: absent → one retry; present → treat as published and go to Step 6 | blind retries (a retried publish can only fail as "version exists", and a half-state is worse than a quiet re-check) |
| published, but the artifact/metadata is wrong or vulnerable | version exists permanently | `npm deprecate dsh-plugin-dayflow@0.15.0 "<reason>"`; fix; bump patch (`0.15.1`), tag, publish the patch — the same `0.15.1` is already the line's blocking-finding contingency tag, so `v1.0.0` then becomes the 31st | republish `0.15.0`; delete the git tag; force-push |
| wrong `latest` (e.g. moved backwards by an older version) | version exists | `npm dist-tag add dsh-plugin-dayflow@0.15.0 latest` (or `npm dist-tag rm` on the bad tag); record it | leave `latest` pointing at the wrong version |
| token or OTP leaked | — | revoke the token at the npm account immediately, issue a new one, publish the version once with it; if already published, no republish — deprecate/patch as above | "rotate later"; paste the new token anywhere |
| artifact needs a real recall | version exists | `npm deprecate` (visible warning) + forward patch; `npm unpublish` only inside the registry's current policy window (currently narrow: recently published, no dependents) and **only with the owner's explicit agreement** | unpublish as the first repair |

Two boundaries that do not change: the **runtime** rollback is config-first —
`analysis.consent: none`, clear `analysis.models`/the pair, remove the provider
row, and for the direct endpoint press **Use host default** (or clear both
`analysis.endpoint` fields) and, if the key should go too, **Clear API key**
(clearing the endpoint alone leaves the credential inert in the host store); for
the native-video default the one-key rollback is `capture.videoEnabled: false`
(the shipped frames-only path, with the helper not mounted; `capture.enabled:
false` still switches everything off); a default profile is inert with no code
change (R8 in [PATCH_PLAN_1.0.md](PATCH_PLAN_1.0.md) §7). The **version** rollback
on a checkout install stays `git checkout <older tag>` + `npm ci` + `npm run
build` ([RUNBOOK.md](RUNBOOK.md) §6); the npm artifact is not a rollback path,
because a published version cannot be withdrawn cleanly.

## 5. Security

- **Token.** Only two acceptable sources: `npm login` (writes `~/.npmrc`, outside
  this repository) or a granular publish token referenced from `~/.npmrc` as
  `${NPM_TOKEN}` with the value only in the environment of the publishing shell
  (npm expands `${VAR}` references in `.npmrc`; it does not read a bare
  `NPM_TOKEN`/`NODE_AUTH_TOKEN` variable by itself). It is never committed, never
  put in `package.json`/`publishConfig`, never pasted into docs, chat, an issue,
  a test fixture, or a CI log. Do not run the publish with `set -x`. The stale
  `//registry.npmjs.org/:_authToken` line that is already in `~/.npmrc` answers
  **401**; replace it, and never print it.
- **The publishing account owns the name.** An unscoped package has no org
  permission model — the first account to publish becomes the owner. Confirm the
  account (P1) before Step 5; a wrong account is an npm-support problem, not a
  re-publish.
- **2FA and the OTP.** Check the account's 2FA mode after login
  (`npm profile get tfa`). Answer npm's prompt interactively; do not pass the code
  on a shared command line and do not record it. The §6 record asks for the
  *result* (`accepted`/not used), never the code.
- **Tarball.** Measured clean on 2026-12-03 at the `v0.15.0` tag (§8): 180 files;
  no `src/`, `tests/`, `scripts/`, `node_modules/`, `.map`, `.tgz`, `.github/`;
  no credential-shaped string. The key-adjacent text is documentation naming a
  **reference** (`apiKeyEnv`, `CHANGELOG.md` + seven docs), the fake fixture name
  `FIXTURE_LLM_SECRET` in prose in three docs — the fixture itself lives in
  `tests/` and does not ship — and this page naming the stale
  `//registry.npmjs.org/:_authToken` line as prose, not a value. Loose `sk-`
  scans only hit `task-…` substrings (e.g. the literal `task-unavailable:` in
  `lib/automation/insights.js`). The 0.15.0 surface keeps the plugin key-free:
  the API key is read through the host's credential seam as the reference
  `DAYFLOW_ANALYSIS_API_KEY` and is resolved and masked by the host; the plugin
  stores no credential, writes none into the profile/journal/logs/panel, and
  echoes only a masked description on the route. Keep it that way — a
  `publishConfig` token, a shipped key, or any key written into the repo would
  be a disclosure, and the publish must never need the analysis key.
- **Native video stays local.** The recorder writes segmented mp4 under
  `$DSH_HOME/dayflow/videos/` (directories `0700`, files `0600`), the privacy gate
  runs inside the helper, and no video, frame or byte enters an analysis request
  (the model still receives the frontmost app, window title and frame hash; D11
  stays open). The package ships no `.swift` file — the helper is embedded source
  compiled lazily into a private temporary directory — and nothing in the publish
  step touches the recorded media. The behaviour change from `0.14.0` remains
  that a capture-enabled profile records video after upgrading;
  `capture.videoEnabled: false` is the one-key rollback.
- **The direct endpoint's key is not a publish secret, and is not in the tarball.**
  A key saved through the 0.15.0 Settings card lives in the host credential store
  under `DAYFLOW_ANALYSIS_API_KEY` on the user's machine; it must not be exported
  into the publishing shell, the record, the repo, or this page. The publish
  needs only the npm credential.
- **The key pasted in chat is already a disclosure** ([PATCH_PLAN_0.10.md](PATCH_PLAN_0.10.md)
  §6 risk 2). Rotate/revoke it independently of this release; publishing does not
  depend on it and must not use it.
- **Provenance is absent, and recorded as absent.** In the installed npm 11.11.0,
  provenance generation (`libnpmpublish/lib/publish.js`) throws
  `Automatic provenance generation not supported for provider: …` unless it runs
  under GitHub Actions (with `id-token: write`) or GitLab CI. This repository's CI
  has `permissions: contents: read` and no publish job, so a manual local publish
  produces **no attestation**. Do not pass `--provenance`, and do not claim one.
  If provenance is wanted later, that is a separate CI publish workflow with OIDC,
  not a flag on this step.
- **Post-publish audit.** Do not trust the local report alone: re-download the
  published tarball, diff its file list against the audited list, and compare
  `dist.integrity`/`dist.shasum` (Step 6). Keep the pack JSON and hashes with the
  record.
- **Logs.** npm writes debug logs under `~/.npm/_logs`; they are outside the repo
  and must stay there. Do not attach them to a commit, an issue, or a chat.

## 6. Checklist and record

### 6.1 Checklist (tick in the record; a blank box is a stop)

Preconditions
- [ ] P1 owner's written confirmation of `dsh-plugin-dayflow@0.15.0`, public
- [ ] P2 `npm whoami --registry=https://registry.npmjs.org` returns the intended account
- [ ] P3 name still 404 at the public registry (re-checked minutes before the publish)
- [ ] P4 every publish/verify command pins `--registry=https://registry.npmjs.org`
- [ ] P5 `git checkout v0.15.0`; `describe --exact-match` = `v0.15.0`; tag object `d81cb62`, commit `524de10`; version `0.15.0`; tree clean
- [ ] P5b tag push CI green: `test` matrix (Node 24/22) and `release-check` (run 47076910022, 2026-12-03)
- [ ] P6 `npm ci`, `npm test` (938/938), `npm run typecheck`, `npm run build`, `npm run check:package` green at the tag (180 files · 3.00 MB packed · 5.52 MB unpacked)
- [ ] P6b the real-cloud smoke PASS record exists (§8, release commit `524de10`)
- [ ] P7 tarball audited: required files present, no forbidden paths, no secrets, list accepted (180 files)
- [ ] P8 2FA/OTP path chosen and available to the operator
- [ ] P9 tag==version; stable → `latest`; no older `latest` (first publish; expected `latest: 0.15.0`)
- [ ] P10 provenance recorded as absent (not passed, not claimed)

Publish
- [ ] Step 3 pack recorded (files/size/shasum/integrity)
- [ ] Step 4 `npm publish --dry-run` reviewed (operator; sends nothing)
- [ ] Step 5 `npm publish --access public` accepted exactly once
- [ ] Step 6 `npm view` version + dist-tags correct; artifact identity matches
- [ ] Step 6 published tarball file list identical to the audited list
- [ ] Step 6 consumer mount smoke passed (isolated profile, not the real one)
- [ ] Step 7 record filled and docs commit made (no tag)

### 6.2 Record (blank — fill once, do not overwrite history)

The tag facts are known from the cut; the publish fields are blank until it runs.

| Field | Value |
| --- | --- |
| Date / time (local, with zone) | |
| Version | `0.15.0` (cut) |
| Tag | `v0.15.0` (annotated) |
| Release commit sha | `524de104be6507a1f58f40656b89a05ca33a355a` (`524de10`) |
| Annotated tag object sha | `d81cb6259c9612268808adb03fdc8ed5c34a0af4` (`d81cb62`) |
| Package name / registry | `dsh-plugin-dayflow` / `https://registry.npmjs.org` |
| npm user (owner) | |
| 2FA path (prompt / granular token w/ bypass) | |
| OTP result (accepted / not used — never the code) | |
| Publish command + result | |
| `dist-tags` after publish | |
| File count (packed) | |
| Packed size / unpacked size | |
| `shasum` (sha1) | |
| `integrity` (sha512) | |
| `npm publish --dry-run` reviewed by | |
| Artifact identity check (local == registry) | |
| Consumer mount smoke (profile / result) | |
| Failure or anomaly (if any) | |
| Follow-up (deprecate/patch/docs) | |
| Recorded by | |

## 7. What the owner must do

Three things, none of which the repository can do for them:

1. **Log this Mac in to npm** — `npm login --registry=https://registry.npmjs.org`
   (interactive, with the 2FA prompt), or supply a granular **publish** token via
   `~/.npmrc` outside the repository. Until then `npm whoami` fails and every
   publish attempt stops before the registry.
2. **Confirm the release in one line** — "publish `dsh-plugin-dayflow@0.15.0`,
   public". D7's `yes` authorises the act; this line is the per-release
   confirmation the act waits for. (0.15.0 is additive: a profile that never
   declares `analysis.endpoint` behaves byte-identically to `v0.14.0`, so there
   is no required upgrade action unless the direct endpoint is wanted.)
3. **Confirm the account and the public default** — the publishing account becomes
   the package owner (unscoped names have no org model), and the package is
   intended to be **public** (the default). Say so, or say otherwise now.

And one independent item: **rotate the API key that was pasted into chat**
([PATCH_PLAN_0.10.md](PATCH_PLAN_0.10.md) §6 risk 2; the 0.15.0 endpoint keeps
its saved key in the host credential store, so the publish never needs it). The
GitHub side is already ready — `gh` is authenticated as `tailong-wu` on this
machine, `v0.15.0` is the latest Release (29 tags / 29 releases) — so npm is the
only missing credential.

## 8. Measured evidence (2026-12-03: `main` @ `524de10` and the `v0.15.0` tag)

Run on 2026-12-03 at package `0.15.0`, Node v25.8.1, npm 11.11.0, macOS 15.1
(arm64). The `git` and registry probes were run from the repository root; the
gate block (`npm test` through `check:package`) and the `npm pack` figures were
measured in a clean `git archive v0.15.0` extraction with a clean `npm ci` in
it, so the tag tree's numbers are the final ones for the publish artifact:

```sh
$ node -v; npm -v
v25.8.1
11.11.0
$ npm whoami
npm error code ENEEDAUTH       # not logged in on the default (mirror) registry
$ npm whoami --registry=https://registry.npmjs.org
npm error code E401            # a token line exists in ~/.npmrc but is stale
npm error 401 Unauthorized - GET https://registry.npmjs.org/-/whoami
$ npm view dsh-plugin-dayflow version --registry=https://registry.npmjs.org
npm error code E404            # the name is unclaimed
npm error 404 Not Found - GET https://registry.npmjs.org/dsh-plugin-dayflow - Not found
$ curl -s -o /dev/null -w '%{http_code}\n' https://registry.npmjs.org/dsh-plugin-dayflow
404
$ npm config get registry
https://registry.npmmirror.com # a mirror — publish must pin the public registry
$ git describe --tags
v0.15.0                        # main is at the tag
$ git cat-file -t v0.15.0      # tag          (annotated)
$ git rev-parse v0.15.0        # d81cb6259c9612268808adb03fdc8ed5c34a0af4
$ git rev-parse v0.15.0^{commit}  # 524de104be6507a1f58f40656b89a05ca33a355a
$ git tag --list 'v*' | wc -l  # 29
$ gh release list --limit 40   # 29 releases, v0.15.0 Latest
$ npm test
tests 938 · pass 938 · fail 0
$ npm run typecheck            # exit 0, no diagnostics
$ npm run build                # host (tsc) and client bundle
$ npm run check:package
check-package: ok · 180 files · 3.00 MB packed · 5.52 MB unpacked
```

The tag-push CI run **47076910022** (2026-12-03T09:31:42Z) succeeded for all
three jobs: `test (24)`, `test (22, --experimental-sqlite)`, and `release-check`
(tag == version). The release commit's `main` push (run **47076900408**,
2026-12-03T09:31:39Z) is green too (`release-check` skipped on a branch); the
feature commit **`dad6810`** (`feat(analysis): call a chosen OpenAI-compatible
endpoint with a stored API key`) is its parent, so that run covers the whole cut.
The GitHub Release is `v0.15.0 — direct OpenAI-compatible analysis endpoint (own
API key)`, the **29th** tag, created 2026-12-03T09:31:41Z, `Latest`.

The **real-cloud smoke PASS** for the release gate was re-run on the release
commit and recorded outside the repository:

| Field | Value |
| --- | --- |
| Record | `/tmp/dayflow-cloud-smoke-v0.15.0.json` (outside the repo, not committed) |
| Date | 2026-12-03T09:31:30.299Z |
| Result / attempts | **PASS** / 1 |
| `pluginVersion` / `gitHead` / `gitDirty` | `0.15.0` / `524de10` / `false` |
| Provider / endpoint host / model | `deepseek` / `api.deepseek.com` / `deepseek-chat` |
| Latency / tokens | **1034 ms** / **720 input, 95 output** |
| Answer | `valid: true`, a ≤500-character preview; **no key** and no prompt body in the record |

It is a **provider-level** smoke — the real prompt/analyser/retry/usage path and
a validated answer JSON, not the DSH capture chain; the boundary is stated in
[`docs/SMOKE.md`](SMOKE.md). The direct-endpoint cut is this kind of record (the
v0.14.0 round's run at `73822cc` PASSed with 1105 ms and 720/91 tokens; the
v0.13.0 round's at `994b548` with 967 ms and 720/88; the v0.12.0 round's at
`446fcf5` with 1142 ms and 720/93; the 0.11.1 round's at `535de57` with 846 ms
and 720/96; the 0.11.0 round's at `5e302b3` with 1095 ms and 720/94); the
`v0.15.0` run above is the same gate re-run on the release commit.

The tarball itself, measured from a **`git archive v0.15.0` extraction** with a
clean `npm ci` in it, packed, unpacked, and audited, was byte-identical to what
the dry run described:

| | |
| --- | --- |
| Files | **180** (`lib/` 131 — 66 `.js` + 65 `.d.ts`; `docs/` 34 — 26 `.md` + 8 images; `skills/` 8, each with `SKILL.md`; plus 7 root files: `package.json`, `cordis.patch.yml`, `README.md`, `README.zh.md`, `CHANGELOG.md`, `CONTRIBUTING.md`, `LICENSE`) |
| Packed / unpacked | **3,144,428 B = 3.00 MB** / 5,790,311 B = 5.52 MB |
| `shasum` (sha1) | `7fd68a5ca023ee60549bff3161216ad9d7881537` |
| `integrity` (sha512) | `sha512-ZXqVRR9EADxpk9kCsm5vz3oIl9sQWriYKJYZfJ1WFtwaSH25vEO2LbT1N+GcSgokwJTvkBRtJU4Chm68QZsb2g==` |
| Forbidden paths | none (`src/`, `tests/`, `scripts/`, `node_modules/`, `.test-build/`, `.github/`, `out/`, `*.tgz`, `*.map`, `*.tsbuildinfo`, non-declaration `.ts` all zero) |
| Secret scan | no credential value: `apiKeyEnv` names a **reference** in `CHANGELOG.md` + seven docs; `FIXTURE_LLM_SECRET` is prose in three docs (the fixture lives in `tests/` and does not ship); this page names the stale `_authToken` line as prose; loose `sk-` scans only hit `task-…` substrings (e.g. the literal `task-unavailable:` in `lib/automation/insights.js`) |
| Real `npm pack` vs dry run | byte size 3,144,428 identical; the 180-entry file list is identical (dry-run list == `tar -tzf` list) |

These are the **tag's** numbers and they are final for the publish artifact,
because `v0.15.0` is immutable. `main` is at the same commit `524de10` — there is
no commit past the tag — and the round's post-tag docs work (including this
page's revision) is uncommitted working-tree difference. Do not copy a
working-tree pack's hashes into the record; the record takes the tag's, printed
by your own Step 3 run.

**Reconciling the earlier counts.** The previous revision of this page measured
**175 files** at the `v0.14.0` tag (`lib/` 127 — 64 `.js` + 63 `.d.ts`; `docs/`
33; `skills/` 8; 7 root) with **3,056,082 B = 2.91 MB** packed and
**5,496,335 B = 5.24 MB** unpacked. The `v0.15.0` tag ships **180**: `lib/` is
131 (+4 — the compiled JS and declarations of `src/analyse/direct.ts` and
`src/analyse/endpoint.ts`, i.e. `direct.js`/`direct.d.ts` and
`endpoint.js`/`endpoint.d.ts`), `docs/` is 34 (+1:
`PATCH_PLAN_0.15.md`), and `skills/` (8) and the 7 root files are unchanged in
count. The client bundle grew too: `lib/client.js` is now 408,493 B (381,915 B
at `v0.14.0`) because the Settings **Provider endpoint** card and the panel's
endpoint route compile into the existing bundle. Because `docs/` is in `files`,
**this page ships too**, and the tag's copy of it is the older revision (§1). The
two GIFs and six PNGs under `docs/` are still 2,089,019 B (~1.99 MB) of the
5.52 MB unpacked size — deliberate, they make the README's recordings work
off-repository; not a defect, and not worth changing on this step. The +88,346 B
packed / +293,976 B unpacked over `v0.14.0` comes from the four new `lib/`
entries, the one new docs page (a large plan), and the larger client bundle. The
working-tree figures the 0.15.0 docs round quotes (`RUNBOOK.md`: **938/938**
tests, **180 files · 3.00 MB · 5.52 MB**; `PATCH_PLAN_0.15.md`: 853 on
`v0.14.0` → **938** at the cut) were re-measured at the tag and agree with the
tag measurement above (matching the `CHANGELOG.md` line).

## 9. Related pages

- [PATCH_PLAN_1.0.md](PATCH_PLAN_1.0.md) §6 (per-patch Definition of Done, the measured gate counts) and §7 (tag order, rollback, R8)
- [PATCH_PLAN_0.15.md](PATCH_PLAN_0.15.md) (the direct-endpoint line: the `0.15.0` cut, the `analysis.endpoint` block, the `DAYFLOW_ANALYSIS_API_KEY` credential seam, the test-before-save probe, consent/locality, the endpoint route, and the measured counts; §7 tag arithmetic, §11 release-round checklist)
- [PATCH_PLAN_0.14.md](PATCH_PLAN_0.14.md) (the native-video line carried in this release: the recorder, storage/prune and native-first quick look)
- [PATCH_PLAN_0.13.md](PATCH_PLAN_0.13.md) (the quick-look line carried in this release)
- [OWNER_DECISIONS.md](OWNER_DECISIONS.md) D7 (authorisation, prerequisites, "if it stalls"; the tag's copy still recommends `0.14.0` first)
- [RUNBOOK.md](RUNBOOK.md) §1 (health checks, including the endpoint and video checks), §5 (upgrade between tags), §6 (rollback)
- [ROADMAP.md](ROADMAP.md) (§1.0.x status, the 29-tag trail), [CHANGELOG.md](../CHANGELOG.md) (`[0.15.0]` and the folded 0.11.x–0.14.0 lines)
- [PROVIDERS.md](PROVIDERS.md) §5 (the direct OpenAI-compatible endpoint, presets and troubleshooting) and [CONFIGURATION.md](CONFIGURATION.md) (the `analysis.endpoint` block and the credential reference)
- [NATIVE_CAPTURE.md](NATIVE_CAPTURE.md) (the native video recorder: segments, privacy gate, retention, fallback)
- [SMOKE.md](SMOKE.md) (the real-cloud smoke boundary and record shape)
- [REAL_WEEK.md](REAL_WEEK.md) (the owner's real-capture week on the tagged `v0.15.0` tree, not yet run — the 1.0.0 gate)
- [PATCH_PLAN_0.10.md](PATCH_PLAN_0.10.md) (the folded 0.10.x line, retained as history; §6 risk 2 is the key-rotation note)
- `scripts/release.mjs` (bump + tag + GitHub Release, no publish), `scripts/check-package.mjs` (tarball guard), `.github/workflows/ci.yml` (test matrix + tag `release-check`)
