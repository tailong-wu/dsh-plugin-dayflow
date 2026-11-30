# Publish plan: `0.11.1`, the first npm publish candidate

[← Back to README](../README.md)

**Status: `v0.11.1` is tagged, and nothing is on npm.** The tag is cut —
release commit **`535de57`** (`chore(release): 0.11.1`), annotated tag object
**`0b2d380`**, the **24th** tag and GitHub Release, `Latest` — and
`package.json` says **0.11.1**, the tree measures **631/631** tests, **21** host
Fetch routes (nine `GET`, twelve `POST`), schema **v10**. None of that publishes
anything. D7 is answered `yes` (2026-11-27) — that authorises publication, it
does not perform it, and the owner's **per-release confirmation is still
missing** (P1). The name `dsh-plugin-dayflow` still answers **404**, this
machine is **not logged in** to npm (`npm whoami` → `need auth` / `ENEEDAUTH`;
pinned to the public registry → `E401`, so the token line already in `~/.npmrc`
is stale), and `scripts/release.mjs` has no publish step. Nothing on this page
has run: it is the plan, the preconditions, the steps, the failure paths, the
checklist and the record sheet for the **one manual step that follows the tag**.

Checked against `main` @ `5c1c0d4` (`git describe --tags` →
`v0.11.1-1-g5c1c0d4`) on 2026-11-30, package **0.11.1**, **631/631** tests,
Node v25.8.1, npm 11.11.0, macOS 15.1 (arm64). The publish itself runs from the
**tag commit `535de57`**, never from `main`: the one commit `main` is ahead is
docs-only (`README.md`, `docs/ROADMAP.md`, `docs/RUNBOOK.md`, this page). The
`npm pack` figures in §8 were measured from the **`v0.11.1` tag tree** and are
therefore final for the publish artifact.

**Recommended first version: `0.11.1`.** The reasoning — the 0.10.0 fold, the
tag order, and why the install-ready tag is the first publish — is in
[PATCH_PLAN_1.0.md](PATCH_PLAN_1.0.md) §7 and
[OWNER_DECISIONS.md](OWNER_DECISIONS.md#d7--npm-publication); this page does not
re-argue them, it makes the step checkable.

## 1. Scope: what the publish step is and is not

| | |
| --- | --- |
| **Authorised** | D7 = `yes` for npm publication as a **separate reviewed step** ([OWNER_DECISIONS.md](OWNER_DECISIONS.md#d7--npm-publication)); it changes no tag, no line, no code. |
| **Unmet** | the owner's per-release confirmation (P1), the npm login/token (P2), and the 2FA path that depends on it (P8). The tag is **no longer** among the unmet items: `v0.11.1` is cut and clean. |
| **Candidate** | `0.11.1` — the **install-and-replace installable version**. It carries `v0.11.0`'s fold (cloud analysis with the named `analysis.models` list, the additive `model` status summary, [`PROVIDERS.md`](PROVIDERS.md), and the `source: owned` cutover mechanics) **plus** `v0.11.1`'s two client-only first-run fixes and the existing-Dayflow **migration onboarding** (the 21st route `POST /api/dayflow/setup/migrate`). The patch itself moves no schema, command, tool, skill, entry point, or privacy default; the folded release is text-only, and capture/consent stay off until the user clicks. |
| **Not in CI** | `.github/workflows/ci.yml` has a test matrix (`macos-15`, Node 24 and 22) that also runs `check:package`, and a `release-check` job that fails unless the tag equals `v$(package.json version)`. There is **no publish job**, and `permissions: contents: read`. |
| **Not in the release script** | `scripts/release.mjs` (the script that cut `v0.11.1`) runs `npm test`, bumps `package.json` + `package-lock.json`, commits `chore(release): v<version>`, creates the **annotated** tag, pushes `main` + tag, and runs `gh release create`. It refuses a dirty tree other than `CHANGELOG.md`, a non-`main` branch, or an existing tag. It does **not** publish. |
| **Not part of the tag** | The tag and its GitHub Release stand whether or not the publish happens. The publish adds **no** tag of its own; the post-publish documentary updates are a normal docs commit (no new tag). |
| **This page** | A **post-tag** docs revision: it was updated after `535de57`, so the tag's own copy of this page is the 0.10.0-era revision and does **not** carry these corrections. The publish runs from the tag, which means the published tarball carries the tag's documentation (this page, the `README.md` line that `5c1c0d4` fixed, and `RUNBOOK.md`'s older status paragraph) — a documentation-only difference from `main`. Do **not** move the tag to carry docs; if a clean shipped README is worth another tag, that is an owner decision (a docs-only patch), not part of this step. |

The ordered release strategy (tag first, then publish) and the imperative not to
automate the publish are in [PATCH_PLAN_1.0.md](PATCH_PLAN_1.0.md) §7 (tag
order, the fold, rollback) and §6 (the per-patch Definition of Done; npm only as
a separate owner-confirmed step). The operator-facing upgrade/rollback material
is in [RUNBOOK.md](RUNBOOK.md) §5–§6; this page only adds the registry step.

## 2. Preconditions: all of them, each verifiable

Every row must be **green** before `npm publish`. A red row stops the publish; it
does not stop the tag.

| # | Precondition | Verify | State 2026-11-30 |
| --- | --- | --- | --- |
| **P1** | **Owner confirms the exact version and the public name in writing** — a one-line "publish `dsh-plugin-dayflow@0.11.1`, public" is enough (D7's yes is authorisation, not a per-release confirmation). | the owner's message, quoted in the §6 record | **missing** |
| **P2** | **`npm whoami` succeeds** against the public registry, as the account that should own the package. | `npm whoami --registry=https://registry.npmjs.org` → a username | **fails** — `need auth`/`ENEEDAUTH` on the default (mirror) registry, `E401 Unauthorized` on `registry.npmjs.org`: the stored `_authToken` is stale. `npm login --registry=https://registry.npmjs.org` or a fresh granular token is required; both live **outside this repository** |
| **P3** | **The name is still unclaimed.** A 404 today is a snapshot; names can be taken at any time in between. | `curl -s -o /dev/null -w '%{http_code}\n' https://registry.npmjs.org/dsh-plugin-dayflow` → `404`; `npm view dsh-plugin-dayflow version --registry=https://registry.npmjs.org` → `E404` | **green** (404, re-check immediately before publishing) |
| **P4** | **The publish targets the public registry, not the configured mirror.** The default here is `https://registry.npmmirror.com` (`npm config get registry`), which is a read-only mirror; publish must be pinned with `--registry=https://registry.npmjs.org`. Do not edit `~/.npmrc`'s registry permanently to force it. | `npm config get registry`; every registry command in §3 carries `--registry=https://registry.npmjs.org` | **attention** — mirror is the default |
| **P5** | **The release tag is final and the source tree is clean.** The publish runs from the tagged commit, never from a dirty tree and never from `main` ahead of the tag. The tag is annotated, the version in it is `0.11.1`, and the tag push was CI-green (`test` matrix + `release-check`). | `git checkout v0.11.1`; `git describe --tags --exact-match` → `v0.11.1`; `git cat-file -t v0.11.1` → `tag`; `node -p "require('./package.json').version"` → `0.11.1`; `git status --porcelain` → empty | **satisfied** — annotated tag object `0b2d380` → release commit `535de57`; tag-push CI run **46353311698** succeeded for all three jobs (`test (24)`, `test (22, --experimental-sqlite)`, `release-check`) |
| **P6** | **The gates at the tag are green** (§3 step 2), including `npm test` at the cut's recorded count, `npm run typecheck`, `npm run build`, and `npm run check:package`, plus the real-cloud smoke the folded 0.10.0 scope requires. | the commands and outputs in §3 step 2; the smoke record in §8 | **green** — measured 2026-11-30: **631/631** tests, typecheck clean, build green, `check-package: ok · 154 files · 2.66 MB packed · 4.33 MB unpacked` (the tag's code/tests are identical to the measured `main`; the tag-push CI is green, P5); real-cloud smoke **PASS** recorded on the release commit `535de57` (§8) |
| **P7** | **The tarball is reviewed and clean**: required entry points present, no `src/`, `tests/`, `scripts/`, `node_modules/`, `.map`, `.tgz`, `.github/`, no secret material. | §3 step 3 audit; measured at the tag on 2026-11-30, evidence in §8: **154 files / 2,784,640 B = 2.66 MB packed / 4,545,276 B = 4.33 MB unpacked**, 0 forbidden paths, 0 credential values | **green for the tag artifact** — the tag is immutable, so this is the publish artifact; re-audit whatever the checkout packs and compare against §8 |
| **P8** | **2FA/OTP is available for the publishing account** (or a granular token created with 2FA-bypass for a single publish), and the operator can answer the prompt. | after login: `npm profile get tfa --registry=https://registry.npmjs.org`; whichever path is used, the record says which | **unknown while logged out** — cannot be checked before P2 |
| **P9** | **The release-semantic gates hold**: tag == `v$(package.json version)` (`v0.11.1` == `v` + `0.11.1`); `0.11.1` is a stable version (no `-suffix`) so it goes to `latest`; the name has never been published, so the first publish **creates** `latest`; there is no older `latest` that could be newer. If a name-claim publish of an older version ever went first, `0.11.1` is still newer and the publish moves `latest` forward to it. | the checks in §3 step 5 | **green** — first publish; expected `dist-tags` → `{ latest: '0.11.1' }`; re-check right before publishing |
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
git checkout v0.11.1
git describe --tags --exact-match            # v0.11.1
git cat-file -t v0.11.1                      # tag   (annotated, not lightweight)
git rev-parse v0.11.1                        # 0b2d380…  the tag object
git rev-parse v0.11.1^{commit}               # 535de57…  the release commit
node -p "require('./package.json').version"  # 0.11.1
git status --porcelain                       # empty
```

If the describe line prints anything other than `v0.11.1`, the tag object is not
`0b2d380`/the commit not `535de57`, or the tree is not clean, stop — you would be
building an artifact the tag does not name.

### Step 2 — re-run the gates at the tag

```sh
npm ci
npm test          # tests 631 · pass 631 · fail 0 (the v0.11.1 count; 610 at v0.11.0, 557 at v0.9.2)
npm run typecheck # exit 0, no output
npm run build     # host (tsc) and client bundle
npm run check:package   # check-package: ok · 154 files · 2.66 MB packed · 4.33 MB unpacked
```

Plus the two CI legs on the tag push: `test` (Node 24, Node 22 with
`--experimental-sqlite`) and `release-check` (tag == version). They are already
green for this tag (run **46353311698**, 2026-11-30). The cut itself proved the
non-reproducible gates in [PATCH_PLAN_1.0.md](PATCH_PLAN_1.0.md) §6 and the
**real-cloud smoke** — that one is a tag gate and cannot be re-derived here; it
is already recorded on the release commit (§8), so a re-run is optional. If you
do re-run it, use [`scripts/cloud-smoke.mjs`](../scripts/cloud-smoke.mjs) per
[`SMOKE.md`](SMOKE.md), record the PASS line, and keep the record outside the
repo; without a PASS record at all, the folded release would not have been
tagged and this page would not apply.

`npm test` builds first (`prepack`/`build`), so `lib/` in the working tree comes
from the tag's `src/`; `lib/` is gitignored and never committed — the published
artifact is built at publish time from the tagged source, which is why the
checkout must be the tag.

### Step 3 — audit the tarball

```sh
# in the v0.11.1 checkout
mkdir -p /tmp/dayflow-publish-0.11.1
npm pack --dry-run --json > /tmp/dayflow-publish-0.11.1/pack.json
node scripts/check-package.mjs /tmp/dayflow-publish-0.11.1/pack.json
npm pack --pack-destination /tmp/dayflow-publish-0.11.1
cd /tmp/dayflow-publish-0.11.1
```

Then check the artifact, not just the report:

```sh
shasum -a 1 dsh-plugin-dayflow-0.11.1.tgz
openssl dgst -sha512 -binary dsh-plugin-dayflow-0.11.1.tgz | openssl base64 -A   # sha512-<b64> == pack.json .integrity
tar -tzf dsh-plugin-dayflow-0.11.1.tgz | sed 's#^package/##' | grep -v '^$' | sort > tar-files.txt
# required: package.json, lib/index.js, lib/client.js, lib/types/index.d.ts,
#           cordis.patch.yml, README.md, README.zh.md, CHANGELOG.md, LICENSE,
#           skills/{dayflow,long-task,memory,onboarding,reflection,review-queue,standup,weekly-review}/SKILL.md
# forbidden: ^(src|tests|\.test-build|\.github|scripts|node_modules|out)/ · *.tgz · *.map · *.tsbuildinfo · non-declaration .ts
```

At the `v0.11.1` tag the expected values are **154 files**,
**2,784,640 B packed / 4,545,276 B unpacked**, `shasum`
`ea088f738a3a70390baee6a5b1c81a06c4b9ffd0`, `integrity`
`sha512-VtbOB7gP67A4gZfj3RPWEfq6/K8OwhzTlkD83MIuaVy8RuU4OKDRe1nQ7cJA4rDwKTGFrg/dVKSx2HjeKMrTng==`.
Record `file count`, `size`, `unpackedSize`, `shasum`, `integrity` from
`pack.json`, and compare the file list with the accepted `npm pack --dry-run`
list — the published file list must be identical to the audited one. `pack.json`
is not pure JSON: `npm pack --json` prints the build banner on stdout before the
array (`built lib/client.js (207.5 kB)`), which is why `check-package.mjs` starts
at the first line that opens `[`. Any other reader (node, `jq`) must slice from
that line too. Also grep the extracted tree for credential shapes (`sk-…`,
`ghp_…`, `AKIA…`, `-----BEGIN … PRIVATE KEY`, `_authToken`, `Bearer <token>`):
expected hits are only documentation naming a **reference** (`apiKeyEnv`, in
seven docs), the fake fixture name in prose (`FIXTURE_LLM_SECRET`, in three
docs), and this page naming `//registry.npmjs.org/:_authToken` while describing
the stale line — never a value. The one `sk-…` regex match in the tag artifact is
the literal `task-unavailable:` in `lib/automation/insights.js`, a false
positive.

### Step 4 — review `npm publish --dry-run` (operator, part of the publish step)

```sh
npm publish --dry-run --access public --registry=https://registry.npmjs.org
```

This sends nothing. Confirm the printed contents, that the version is `0.11.1`,
the name is `dsh-plugin-dayflow`, no `src/`/`tests/`/`scripts/`, and that the
`latest` tag is the intended destination. **This page's author did not run it** —
it belongs to the publish step and to the operator holding the credentials.
(The dry run is also where a wrong `package.json` version or a wrong registry
shows up cheaply.)

### Step 5 — publish, once

```sh
# the pre-publish semantic checks (P9)
VERSION="$(node -p "require('./package.json').version")"     # 0.11.1
TAG="$(git describe --tags --exact-match)"                   # v0.11.1
[ "$TAG" = "v$VERSION" ] || { echo "tag/version mismatch"; exit 1; }
LATEST="$(npm view dsh-plugin-dayflow dist-tags.latest --registry=https://registry.npmjs.org 2>/dev/null || true)"
node -e 'const [v,l="0.0.0"]=process.argv.slice(1); const p=s=>s.split("-")[0].split(".").map(Number);
  const a=p(v), b=p(l); const cmp=b[0]-a[0]||b[1]-a[1]||b[2]-a[2];
  if (cmp>0) { console.error(`refusing: latest ${l} is newer than ${v}`); process.exit(1); }
  console.log(`ok: latest ${l} is not newer than ${v}`)' "$VERSION" "${LATEST:-0.0.0}"

# the publish itself — stable version, default dist-tag `latest`, no `--tag`
npm publish --access public --registry=https://registry.npmjs.org
```

`0.11.1` has no prerelease suffix, so it must go to `latest`; do **not** pass
`--tag next`/`--tag alpha`. The name has never been published, so the first
publish **creates** `latest`; if a name-claim publish of an older version ever
went first, this publish still moves `latest` forward to `0.11.1`.
`--access public` is explicit and harmless for an unscoped name. If the account
uses 2FA, npm prompts for the one-time code: answer the prompt, do not put the
code on a command line where a shell or log keeps it, and never paste it into
chat or a document.

### Step 6 — verify the registry artifact (do not skip)

```sh
R=https://registry.npmjs.org
npm view dsh-plugin-dayflow version --registry=$R              # 0.11.1
npm view dsh-plugin-dayflow dist-tags --registry=$R            # { latest: '0.11.1' }
npm view dsh-plugin-dayflow@0.11.1 dist.integrity dist.shasum --registry=$R
# must equal the audited pack.json .integrity and .shasum

cd /tmp && rm -rf pub-verify && mkdir pub-verify && cd pub-verify
npm pack dsh-plugin-dayflow@0.11.1 --registry=$R
tar -tzf dsh-plugin-dayflow-0.11.1.tgz | sed 's#^package/##' | grep -v '^$' | sort \
  | diff - /tmp/dayflow-publish-0.11.1/tar-files.txt   # identical file list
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
  version` expectation moves from `E404` to `0.11.1`; §5's "nothing is on npm"
  sentence is corrected.
- [ROADMAP.md](ROADMAP.md) and [CHANGELOG.md](../CHANGELOG.md): the published
  fact and this page's status header.
- This file: status line and the filled record.

Do not move, re-create, or annotate `v0.11.1` for the publish; its GitHub Release
was already created by `scripts/release.mjs` from the CHANGELOG section.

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
| published, but the artifact/metadata is wrong or vulnerable | version exists permanently | `npm deprecate dsh-plugin-dayflow@0.11.1 "<reason>"`; fix; bump patch (`0.11.2`), tag, publish the patch | republish `0.11.1`; delete the git tag; force-push |
| wrong `latest` (e.g. moved backwards by an older version) | version exists | `npm dist-tag add dsh-plugin-dayflow@0.11.1 latest` (or `npm dist-tag rm` on the bad tag); record it | leave `latest` pointing at the wrong version |
| token or OTP leaked | — | revoke the token at the npm account immediately, issue a new one, publish the version once with it; if already published, no republish — deprecate/patch as above | "rotate later"; paste the new token anywhere |
| artifact needs a real recall | version exists | `npm deprecate` (visible warning) + forward patch; `npm unpublish` only inside the registry's current policy window (currently narrow: recently published, no dependents) and **only with the owner's explicit agreement** | unpublish as the first repair |

Two boundaries that do not change: the **runtime** rollback is config-first —
`analysis.consent: none`, clear `analysis.models`/the pair, remove the provider
row; a default profile is inert with no code change (R8 in
[PATCH_PLAN_1.0.md](PATCH_PLAN_1.0.md) §7). The **version** rollback on a
checkout install stays `git checkout <older tag>` + `npm ci` + `npm run build`
([RUNBOOK.md](RUNBOOK.md) §6); the npm artifact is not a rollback path, because a
published version cannot be withdrawn cleanly.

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
- **Tarball.** Measured clean on 2026-11-30 at the `v0.11.1` tag (§8): no
  `src/`, `tests/`, `scripts/`, `node_modules/`, `.map`, `.tgz`, `.github/`; no
  credential-shaped string. The key-adjacent text is documentation naming a
  **reference** (`apiKeyEnv`, seven docs), the fake fixture name
  `FIXTURE_LLM_SECRET` in prose in three docs — the fixture itself lives in
  `tests/` and does not ship — and this page naming the stale
  `//registry.npmjs.org/:_authToken` line as prose, not a value. The single
  `sk-…` regex match is the literal `task-unavailable:` in
  `lib/automation/insights.js`, a false positive. The plugin stores no credential
  and reads no key (the host resolves `apiKeyEnv`); keep it that way — a
  `publishConfig` token or any key written into the repo would be a disclosure.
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
- [ ] P1 owner's written confirmation of `dsh-plugin-dayflow@0.11.1`, public
- [ ] P2 `npm whoami --registry=https://registry.npmjs.org` returns the intended account
- [ ] P3 name still 404 at the public registry (re-checked minutes before the publish)
- [ ] P4 every publish/verify command pins `--registry=https://registry.npmjs.org`
- [ ] P5 `git checkout v0.11.1`; `describe --exact-match` = `v0.11.1`; tag object `0b2d380`, commit `535de57`; version `0.11.1`; tree clean
- [ ] P5b tag push CI green: `test` matrix (Node 24/22) and `release-check` (run 46353311698, 2026-11-30)
- [ ] P6 `npm ci`, `npm test` (631/631), `npm run typecheck`, `npm run build`, `npm run check:package` green at the tag
- [ ] P6b the real-cloud smoke PASS record exists (§8, release commit `535de57`)
- [ ] P7 tarball audited: required files present, no forbidden paths, no secrets, list accepted (154 files)
- [ ] P8 2FA/OTP path chosen and available to the operator
- [ ] P9 tag==version; stable → `latest`; no older `latest` (first publish)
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
| Version | `0.11.1` (cut) |
| Tag | `v0.11.1` (annotated) |
| Release commit sha | `535de5741a188479d46ef52d029f278ff3e62644` (`535de57`) |
| Annotated tag object sha | `0b2d38054b1d7620f497aaec20f02d0dc4c36e45` (`0b2d380`) |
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
2. **Confirm the release in one line** — "publish `dsh-plugin-dayflow@0.11.1`,
   public". D7's `yes` authorises the act; this line is the per-release
   confirmation the act waits for.
3. **Confirm the account and the public default** — the publishing account becomes
   the package owner (unscoped names have no org model), and the package is
   intended to be **public** (the default). Say so, or say otherwise now.

And one independent item: **rotate the API key that was pasted into chat**
([PATCH_PLAN_0.10.md](PATCH_PLAN_0.10.md) §6 risk 2). The GitHub side is already
ready — `gh` is authenticated as `tailong-wu` on this machine, `v0.11.1` is the
latest Release — so npm is the only missing credential.

## 8. Measured evidence (2026-11-30: `main` @ `5c1c0d4` and the `v0.11.1` tag)

Run from the repository root at package `0.11.1`, Node v25.8.1, npm 11.11.0,
macOS 15.1 (arm64):

```sh
$ node -v; npm -v
v25.8.1
11.11.0
$ npm whoami
npm error need auth            # not logged in on the default (mirror) registry
$ npm whoami --registry=https://registry.npmjs.org
npm error code E401            # a token line exists in ~/.npmrc but is stale
$ npm view dsh-plugin-dayflow version --registry=https://registry.npmjs.org
npm error code E404            # the name is unclaimed
$ curl -s -o /dev/null -w '%{http_code}\n' https://registry.npmjs.org/dsh-plugin-dayflow
404
$ npm config get registry
https://registry.npmmirror.com # a mirror — publish must pin the public registry
$ git describe --tags
v0.11.1-1-g5c1c0d4             # main is one docs commit past the tag
$ git cat-file -t v0.11.1      # tag          (annotated)
$ git rev-parse v0.11.1        # 0b2d38054b1d7620f497aaec20f02d0dc4c36e45
$ git rev-parse v0.11.1^{commit}  # 535de5741a188479d46ef52d029f278ff3e62644
$ git tag --list 'v*' | wc -l  # 24
$ gh release list --limit 30   # 24 releases, v0.11.1 Latest
$ npm test
tests 631 · pass 631 · fail 0
$ npm run typecheck            # exit 0, no output
$ npm run build                # host (tsc) and client bundle
$ npm run check:package
check-package: ok · 154 files · 2.66 MB packed · 4.33 MB unpacked
```

The tag-push CI run **46353311698** (2026-11-30) succeeded for all three jobs:
`test (24)`, `test (22, --experimental-sqlite)`, and `release-check` (tag ==
version).

The **real-cloud smoke PASS** for the release gate was re-run on the release
commit and recorded outside the repository:

| Field | Value |
| --- | --- |
| Record | `/tmp/dayflow-cloud-smoke-v0.11.1.json` (outside the repo, not committed) |
| Date | 2026-11-30T04:26:44.634Z |
| Result / attempts | **PASS** / 1 |
| `pluginVersion` / `gitHead` / `gitDirty` | `0.11.1` / `535de57` / `false` |
| Provider / endpoint host / model | `deepseek` / `api.deepseek.com` / `deepseek-chat` |
| Latency / tokens | **846 ms** / **720 input, 96 output** |
| Answer | `valid: true`, a ≤500-character preview; **no key** and no prompt body in the record |

It is a **provider-level** smoke — the real prompt/analyser/retry/usage path and
a validated answer JSON, not the DSH capture chain; the boundary is stated in
[`docs/SMOKE.md`](SMOKE.md). The folded 0.10.0 hard gate is this kind of record
(the 0.11.0 round's run at `5e302b3` PASSed with 1095 ms and 720/94 tokens); the
`v0.11.1` run above is the same gate re-run on the release commit.

The tarball itself (`npm pack --pack-destination /tmp/dayflow-v0111-tag/tagdist`
from an extracted `git archive v0.11.1` tree), unpacked and audited, was
byte-identical to what the dry run described:

| | |
| --- | --- |
| Files | **154** (`lib/` 111, `docs/` 28, `skills/` 8 — each with `SKILL.md` — plus 7 root files: `package.json`, `cordis.patch.yml`, `README.md`, `README.zh.md`, `CHANGELOG.md`, `CONTRIBUTING.md`, `LICENSE`) |
| Packed / unpacked | **2,784,640 B = 2.66 MB** / 4,545,276 B = 4.33 MB |
| `shasum` (sha1) | `ea088f738a3a70390baee6a5b1c81a06c4b9ffd0` |
| `integrity` (sha512) | `sha512-VtbOB7gP67A4gZfj3RPWEfq6/K8OwhzTlkD83MIuaVy8RuU4OKDRe1nQ7cJA4rDwKTGFrg/dVKSx2HjeKMrTng==` |
| Forbidden paths | none (`src/`, `tests/`, `scripts/`, `node_modules/`, `.test-build/`, `.github/`, `out/`, `*.tgz`, `*.map`, `*.tsbuildinfo`, non-declaration `.ts` all zero) |
| Secret scan | no credential value: the `sk-…` regex match is the literal `task-unavailable:` in `lib/automation/insights.js`; `apiKeyEnv` names a **reference** in seven docs; `FIXTURE_LLM_SECRET` is prose in three docs (the fixture lives in `tests/` and does not ship); this page names the stale `_authToken` line as prose |
| Real `npm pack` vs dry run | byte size 2,784,640 identical; the 154-entry file list is identical |

These are the **tag's** numbers and they are final for the publish artifact,
because `v0.11.1` is immutable. The committed `main` tree at `5c1c0d4` (before
this page's revision) packed the same **154 files**, with a few tens of bytes'
difference in size (2,784,701 B / 4,545,244 B) and therefore different hashes;
the committed differences at that point are `README.md`, `docs/ROADMAP.md`, and
`docs/RUNBOOK.md` — this page's revision makes a fourth. Do not copy `main`'s
hashes into the record — the record takes the tag's, printed by your own Step 3
run.

**Reconciling the earlier counts.** The previous revision of this page measured
**150 files** (`lib/` 111, `docs/` 24, `skills/` 8, 7 root) at the 0.9.2-labelled
tree of 2026-11-27. The tag now ships **154**: `lib/` (111), `skills/` (8), and
the 7 root files are unchanged in count, and `docs/` is +4 — the four pages that
landed after that measurement, `docs/DECISION_BRIEFS.md`,
`docs/PATCH_PLAN_1.0.md`, `docs/PROVIDERS.md`, and `docs/SMOKE.md`. Because
`docs/` is in `files`, **this page ships too**, and the tag's copy of it is the
older revision (§1). The two GIFs and six PNGs under `docs/` are ~1.99 MB of the
4.33 MB unpacked size (2.66 MB packed) — deliberate, they make the README's
recordings work off-repository; not a defect, and not worth changing on this
step.

## 9. Related pages

- [PATCH_PLAN_1.0.md](PATCH_PLAN_1.0.md) §6 (per-patch Definition of Done, the measured gate counts) and §7 (tag order, the 0.10.0 fold, rollback, R8)
- [OWNER_DECISIONS.md](OWNER_DECISIONS.md) D7 (authorisation, the recommended `0.11.1`-first order, prerequisites, "if it stalls")
- [RUNBOOK.md](RUNBOOK.md) §1 (health checks), §5 (upgrade between tags), §6 (rollback)
- [ROADMAP.md](ROADMAP.md) (§1.0.x status, the 24-tag trail), [CHANGELOG.md](../CHANGELOG.md) (`[0.11.1]` and the folded `[0.11.0]`)
- [SMOKE.md](SMOKE.md) (the real-cloud smoke boundary and record shape)
- [PATCH_PLAN_0.10.md](PATCH_PLAN_0.10.md) (the folded 0.10.x line, retained as history; §6 risk 2 is the key-rotation note)
- `scripts/release.mjs` (bump + tag + GitHub Release, no publish), `scripts/check-package.mjs` (tarball guard), `.github/workflows/ci.yml` (test matrix + tag `release-check`)
