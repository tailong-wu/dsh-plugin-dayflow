# Patch plan: the 0.15.x line — a direct OpenAI-compatible analysis endpoint (provider/reseller presets, the API key in the DSH credential seam, test-before-save), migrated from `dsh-paper-reader`

> Status: **cut — `v0.15.0` is the 29th tag, the 29th GitHub Release, and
> Latest since 2026-12-03.** Package version **0.15.0**; release commit
> **`524de10`** (`chore(release): 0.15.0`); annotated tag **`v0.15.0`** (tag
> object **`d81cb6259c9612268808adb03fdc8ed5c34a0af4`** → `524de10`); GitHub
> Release **Latest**; the trail is **29 tags / 29 GitHub Releases**, with
> `v0.14.0` (28th, cut 2026-12-01) the **previous tag**. The tagged tree
> re-measures **938/938** tests, **29** unique panel paths / **31** method
> entries (14 `GET` + 17 `POST`), schema **v10**, **5 / 23 / 8**
> commands/tools/skills, and one panel entry with **four** views; `typecheck`,
> `build`, and `check:package` are green (`check-package: ok · 180 files · 3.00
> MB packed`), CI is green on `main` and on the tag,
> the tree is clean, and npm still answers **404** for `dsh-plugin-dayflow`.
> The cut carries the whole line: the implementation commit **`dad6810`**
> (`feat(analysis): call a chosen OpenAI-compatible endpoint with a stored API
> key`) — the two host modules (`analyse/endpoint.ts`, `analyse/direct.ts`), the
> `analysis.endpoint` block (three keys), the `DAYFLOW_ANALYSIS_API_KEY`
> credential reference, the test-before-save probe, the
> `GET`/`POST /api/dayflow/analysis/endpoint` route, the analyser selection and
> its explicit host fallback, the additive status/settings fields, and the
> Settings card with its bilingual copy — took the suite from 853 to **938**
> (853 on `v0.14.0` → **938** at the cut). The cut's docs round (`524de10`)
> carries the version bump and the CHANGELOG, README, CONFIGURATION, PANEL,
> ARCHITECTURE, PROVIDERS, REAL_WEEK, RUNBOOK, and ROADMAP updates; **the
> release commit and tag object are recorded above, not pre-written.**
> **After the cut the owner's real week runs on the tagged `v0.15.0` tree** —
> the earlier `v0.12.0`, `v0.13.0`, and `v0.14.0` assignments were superseded
> before any week ran — and **`v1.0.0` is planned as the 30th tag** (**31st** if
> a blocking finding during the week forces **`v0.15.1`**, the 30th). **No
> future tag is pre-written:** `v0.15.1` is only the blocking contingency and
> `v1.0.0` is the planned release after the week. The npm candidate is
> **`0.15.0`** and the publish is still the owner's separate step
> (**P1**/**P2** missing; nothing is published). This page remains the line's
> plan of record — the owner's requirement, the migration map from the mature
> `dsh-paper-reader` project, the config and credential contract, the direct
> analyser, the endpoint route, the consent/SSRF rules, the worker wiring, the
> Settings card, the test budget, the acceptance list, the risks, and the tag
> arithmetic — now with the cut's measured facts.
>
> **The owner's requirement.** Analysis provider selection must offer
> **supplier/reseller presets** (DeepSeek, 智谱 GLM, Kimi, OpenRouter, and a
> custom OpenAI-compatible endpoint) and let the owner paste an **API key**, the
> way the reference project's translation-endpoint card already does: a preset
> select that fills the base URL and suggests model ids, `baseUrl` / `model` /
> key fields, a **masked** echo of the saved key, and **test before save**. The
> call must go from the plugin straight to that endpoint
> (`POST {baseUrl}/chat/completions` with a bearer key) so cloud analysis no
> longer requires a matching **DSH provider route** in the profile. The mature
> implementation to migrate is the owner's `~/Documents/dsh-paper-reader`
> (its reader endpoint card and its host config route, mapped in §1.4).
>
> **One earlier recorded position is amended, and one is preserved.** The
> decision briefs recommended **not** building a plugin endpoint/credential
> surface (D2 option C: "declare it in the host profile and reference the
> provider id"), and the owner-decision page's key-safety rule says the plugin
> never holds a key. The owner now **requires** the plugin surface, so that
> recommendation is superseded (this is the recorded amendment, not a quiet
> reversal). The **key-safety rule is preserved in substance**: the plugin's
> profile, journal, logs, and panel bundle never hold the key, and the plugin
> never becomes the credential store — the key lives in the **host's credential
> seam** (`ctx.credentials`), which the host owns, masks, and resolves; the panel
> is only an authorised front-end to that seam (§2.3, §4).
>
> **Tag arithmetic.** The line is **one cut, and it landed: `v0.15.0`, the 29th
> tag**, on top of the 28-tag trail (`v0.14.0`, 28th, is the previous tag and
> `v0.13.0`, 27th, the one before it). The owner's real week runs on the
> **tagged `v0.15.0` tree** — the `v0.12.0`, `v0.13.0`, and `v0.14.0`
> assignments were superseded before any validated week was claimed, so no
> validated day is lost; if a window was in fact started on an earlier tree, the
> gate is re-run on `v0.15.0` and the gate string names this tree. Then
> **`v1.0.0` is planned as the 30th tag**, or the **31st** if the week forces a
> blocking **`v0.15.1`** (the 30th). **No future tag is pre-written:**
> `v0.15.1` is only the blocking contingency and `v1.0.0` is the release after
> the week. The npm candidate is **`0.15.0`**; the publish stays a separate
> owner-confirmed step, **P1**/**P2** remain missing, and npm stays **404** until
> that step happens.

## 1. Why this line exists

Analysis is the one model path the plugin still routes through the **host**:
`resolved.analysis.provider`/`model` (or the active `analysis.models` entry) are
handed to `ctx.llm.stream()` (`src/analyse/host.ts`), and a provider route must
exist in the DSH profile for that pair. The 0.10/0.11 line shipped option A
(named model list over host routes) and the owner's DeepSeek preference, and
that is still the fallback path. It is not enough for the owner's real usage:

- **Suppliers and resellers sell the key, not a DSH route.** Coding-plan and
  reseller endpoints (DeepSeek, 智谱 GLM, Kimi, OpenRouter) commonly hand the
  user one base URL plus one key. Feeding that through DSH means hand-editing a
  provider route in the profile patch — which is exactly the work the owner
  asked the panel to remove.
- **There is no key field anywhere in the panel.** Creating a host provider route
  is outside the panel; the endpoint card the owner already uses in
  `dsh-paper-reader` has no equivalent here, so analysis setup is split across
  two surfaces the owner did not ask to keep.
- **The reference project already proves the UX.** `dsh-paper-reader`'s
  translation endpoint card ships presets, base URL/model/key fields, a masked
  key echo, test-before-save, and a coding-plan-first preset list; its host
  route validates, probes with a one-token completion, and only then persists.
  Migrating that shape keeps the owner's muscle memory instead of inventing a
  second convention.
- **The fallback must stay intact.** A profile with no endpoint — and every
  existing profile — must keep the shipped host provider/model behavior
  byte-identically. 0.15 is a second **analyser** behind a new config block, not
  a replacement of the shipped path.

**What "the plugin calls the endpoint directly" means.** The analysis pipeline
(`src/analyse/pipeline.ts`) still gets one `AnalysisLlmStream` call per window;
the line adds a second implementation of that seam
(`src/analyse/direct.ts`) that performs one `POST {baseUrl}/chat/completions`
with the bearer key, and a selector that hands the worker, the
`/dayflow-analyze` command, and the automation closes either the direct adapter
or the shipped host adapter (§2.8). No pipeline, prompt, validation, dedupe, or
budget logic forks on the mode: the consent gate's decision is the only place
that names the call path, and it returns the endpoint to the composition.

### 1.1 What the owner asked for, and what the line adds

- **Provider presets** in Settings → Analysis: DeepSeek, 智谱 GLM, Kimi,
  OpenRouter, and **自定义（OpenAI 兼容）**. A preset fills the base URL, seeds the
  model datalist, and never overwrites a model the user already typed.
- **A direct OpenAI-compatible endpoint**: `baseUrl` + `model` + `label` in the
  profile's `analysis.endpoint` block (three new config keys), the API key under
  one credential reference (`DAYFLOW_ANALYSIS_API_KEY`) in the host credential
  seam — never in the profile.
- **Test and save** in one action: validate, probe with a one-token
  `chat/completions` call, and persist only after the probe passes; a failure
  writes nothing.
- **A masked echo**: `GET` answers the endpoint and the credential's facts
  (configured, masked preview, writable, source) and never the key.
- **Explicit fallback**: clearing the endpoint (both fields blank) or the
  `clearKey` action returns the profile to its shipped provider/model pair; an
  absent `analysis.endpoint` leaves every pre-0.15 payload and code path exactly
  as shipped.

### 1.2 Why not a host provider route

The host profile can already declare an OpenAI-compatible provider with
`apiKeyEnv` and let `analysis.models` name its provider id (the shipped option A;
[`PROVIDERS.md`](PROVIDERS.md) §2.2). That stays documented and supported, and it
is the **fallback path** when no endpoint is configured. It is not what this line
builds, for three recorded reasons:

1. **The owner's requirement is the panel surface**, not a YAML recipe; a host
   route would still leave the key workflow outside the panel.
2. **The host provider's settings namespace has its own UI** and does not expose
   the reference project's preset/masked/test-before-save flow; wiring the panel
   to it would duplicate a surface rather than migrate one.
3. **A plugin-owned endpoint has to be validated and bounded here anyway**
   (scheme, URL parts, local-consent locality, probe-before-persist); owning that
   contract in the plugin makes it testable without a host provider registry.

### 1.3 What this does not reopen

Analysis stays **text-only**: the direct request carries the same system/user
prompt as the host path (frontmost app, window title, the frame hash — no pixel,
no frame path, no clip, no attachment), so **D11 stays open and undisturbed**.
The endpoint sees the same text the host provider already would under
`consent: cloud`; the line adds a destination, not a payload. D1 (`cloud`) is
answered and unchanged, D2's option A remains the fallback, and D10/D7 are not
touched.

### 1.4 Migration map from `dsh-paper-reader`

The reference project's translation endpoint is split between a browser reader
page and a host route; the line migrates the **behavior**, not the storage:

| Reference (`dsh-paper-reader`) | 0.15 destination | Difference |
| --- | --- | --- |
| `reader/index.html` `PROVIDERS` list: custom, DeepSeek, 智谱 GLM, Kimi (base URLs + suggested models), `providerOf` URL→preset lookup, preset fills URL and model datalist | client preset table in `src/client/settings.ts`; same fill rule | **OpenRouter added** as a fifth preset; model ids stay free text suggestions so new models need no release |
| Coding-plan-first hint ("买套餐是常态…按量用户选自定义") | the same honest hint in the card copy (zh + en) | kept verbatim in meaning |
| `maskApiKey` (first 3 … last 4; ≤8 chars fully masked) | host `maskApiKey` helper for a composition that holds a value; the UI shows the **host provider's** `describe().masked` | the plugin's GET never holds the key, so the host's masked preview is the display source |
| `POST /translate/config`: validate → `testTranslateEndpoint` → write; key blank = keep the stored one; masked echo on GET; DELETE clears | `POST /analysis/endpoint`: validate → probe with the effective key → write; blank `apiKey` = keep; both blank = clear endpoint; `clearKey` removes the key; `GET` masked echo | one POST carries save/clear/clear-key; no separate DELETE method (one path, two methods) |
| `testTranslateEndpoint`: `POST {baseUrl}/chat/completions`, `max_tokens: 1`, `ping`, 15 s timeout, require `choices` in the body (GLM gateways answer 200 + an error envelope), key-redacted/bounded detail, cause from `fetch` | `testAnalysisEndpoint` in `src/analyse/endpoint.ts` | same probe shape, plus `{ status, model, latencyMs }` and a local-consent loopback precheck |
| `0600` `translate.json` in the project's own directory | **`ctx.credentials`** with `credentialRef` `DAYFLOW_ANALYSIS_API_KEY` | the plugin stores no file and no profile secret; the host owns the value, masking, rotation, and writability |
| `translate.ts` babeldoc reasoning-toggle hack (`openai-thinking`, domain regex) | **not migrated** | that flag exists for babeldoc's long per-segment calls; the analysis prompt is unchanged and no model-specific branching is added |
| MinerU / TypeSafe / embed endpoint cards | **not migrated** | different features; only the analysis endpoint is in scope |

The migration is a **port**, not a copy-paste: the reference's file-based secret
store becomes the host seam, and its DELETE route becomes the explicit clear
actions on the one POST.

## 2. The line at patch level

### 2.1 Summary

| Patch | Theme | Surface | Route delta | Schema | Tag |
| --- | --- | --- | --- | --- | --- |
| 0.15.0 | **Direct OpenAI-compatible analysis endpoint** — supplier/reseller presets, `analysis.endpoint` (base URL/model/label), the API key in the host credential seam, a direct analyser beside the host adapter, test-before-save, an explicit fallback | two new host modules (`analyse/endpoint.ts`, `analyse/direct.ts`), one optional config block (**+3 keys**), the credential reference, one Settings card (client), additive status/settings fields; **no new view, entry point, tool, command, skill, or dependency** | **+1 path, +2 methods**: `GET`/`POST` `/api/dayflow/analysis/endpoint` — 28 / 29 → **29 / 31** (14 `GET` + 17 `POST`); see §6 for the count reconciliation of the brief's "29/30" | **v10 unchanged** (no table, column, row, or migration; the key lives in the host credential store, not the journal) | `v0.15.0` — **cut 2026-12-03**, the **29th** tag and GitHub Release **Latest** (release commit `524de10`, tag object `d81cb62`); package 0.15.0 |
| (real week on the `0.15.x` tree) | **Real-capture validation**, now including the direct endpoint: the owner's real week on the tagged `v0.15.0` tree — the shipped checks **plus** a preset+key save, a direct analysis call, the host fallback after clearing, and zero data loss | Native port Phase 4 acceptance / 1.0.0 prerequisite | **not a tag of its own** — runs on the tagged `v0.15.0` tree; its summary row also fills [`CUTOVER_REHEARSAL.md`](CUTOVER_REHEARSAL.md)'s real-profile row | — | — |
| 1.0.0 | Replacement release: the installed plugin owns the journal, records its own video, **and can analyse through the owner's own endpoint**; a release commit only (no functional diff from `v0.15.0`), npm publication only as a separate owner-confirmed step | The owner's replacement goal | — | — | `v1.0.0` — planned **30th**, after the week's 7 PASS days (**31st** if a blocking finding forces `v0.15.1`, the 30th); not cut |

### 2.2 Configuration: the `analysis.endpoint` block (three keys)

`analysis.endpoint` is optional and holds **only** `baseUrl`, `model`, and an
optional display `label` — three new config keys. The API key is deliberately
**not** a config field (the key-safety rule; §2.3).

| Key | Type / bound | Meaning |
| --- | --- | --- |
| `analysis.endpoint.baseUrl` | string, absolute `http(s)` URL; host required; no username/password, query, or fragment; trailing slashes trimmed | The OpenAI-compatible base URL. `{baseUrl}/chat/completions` is the call; a base URL that already ends in `/chat/completions` is used as-is |
| `analysis.endpoint.model` | non-empty string | The model id the endpoint serves (e.g. `deepseek-flash`, `glm-5.3`, `k3`) |
| `analysis.endpoint.label` | optional string, **≤80** chars, trimmed; blank removes it | Display name (a preset name or a reseller label); never sent on the wire |

Rules, all resolved once in `resolveConfig`:

- **Complete or absent.** The endpoint exists only when **both** `baseUrl` and
  `model` are non-empty. A half-written block resolves to no endpoint and the
  shipped provider/model pair (or named-list entry) is the call path — the line
  never invents a call target from one field. A malformed present field
  (wrong type, bad URL, over-long label, unknown key under `analysis.endpoint`) is
  a profile load error (`invalid_input`), not a silent fallback.
- **The schema stays a passthrough** (`z.any()`), validated in
  `resolveConfig`, for the same reason `analysis.models` is: a nested object node
  would inject `endpoint: {}` into every pre-0.15 profile and move the legacy
  resolved shape. A profile that names no endpoint resolves **byte-identically**
  to the shipped tree.
- **Precedence: direct endpoint > named `analysis.models` list > legacy
  `provider`/`model` pair.** The endpoint does not edit or clear either fallback;
  it lies on top. Clearing the endpoint exposes whatever pair the profile
  already has, which is the shipped `fallback host default`.
- **Local consent is enforced at load.** `analysis.consent: local` promises that
  nothing leaves this machine, so a non-loopback `analysis.endpoint.baseUrl`
  refuses the profile at load (`assertEndpointConsent`); `cloud` accepts any
  valid endpoint and `none` blocks every call anyway. The same rule is re-checked
  by the save route and the connection test, so a panel save cannot leave a
  profile that fails to restart.
- **The Settings read is additive.** `PanelAnalysisSettings` gains an optional
  `endpoint` summary (base URL, model, label) so the Settings view can show the
  active mode; the API key never rides in that snapshot.

### 2.3 The credential seam: `DAYFLOW_ANALYSIS_API_KEY`

The API key is one fixed reference, **`DAYFLOW_ANALYSIS_API_KEY`**, read and
written through the host's credential service (`ctx.credentials`). The seam's own
rules are what the line leans on:

- `resolve(ref)` returns the value and its source **per operation** — consumers
  re-resolve on each use, which is why a rotated key reaches the next analysis
  call without a restart. The direct analyser calls a `resolveApiKey()` closure
  **once per call**; nothing caches the value.
- `describe(ref)` returns presence, source layer, writability, and an optional
  provider-generated **masked** preview — never the value. The `GET` route uses
  only `describe`, so the read path never holds a key.
- `set(ref, value)` / `unset(ref)` are the only writes. A composition whose
  credential provider is read-only reports `writable: false`; the route refuses
  to pretend otherwise (§2.6).
- The reference is also an environment-variable name, so a headless composition
  without the service can export `DAYFLOW_ANALYSIS_API_KEY` and the seam's
  ambient fallback still supplies it; the plugin itself writes no file and sets
  no environment.
- **No new npm dependency.** `@deepseek-ai/dsh-credentials` is not a declared
  package of this plugin; the four members the endpoint path uses are read
  structurally through `ctx.get('credentials')` (the shipped
  `HostLlmLike`/`ConfigurableContext` pattern). `tests/compatibility.test.ts`
  keeps its "no new dependency" assertions, and an older host without the service
  simply has an unavailable endpoint (§2.7 last row).

**What the plugin never does with the key** (the preserved key-safety rule): it
never writes it to the profile, journal, logs, a file, or the client bundle;
never returns it from a route; never builds a masked string from a value it
fetched for display (the host's `masked` is the display source; a `maskApiKey`
helper — first 3 … last 4, all dots for ≤8 chars — exists only for a composition
or a test that already holds the value); and never echoes it in a thrown message,
a test failure detail, or an analysis job's `error` column — the direct adapter
and the probe both redact the exact key from any quoted body or cause before
bounding it.

### 2.4 The direct analyser (`src/analyse/direct.ts`, new)

`createDirectAnalyser(options)` implements the shipped `AnalysisLlmStream` seam
and nothing else; the pipeline, the prompt, and `callAnalysisModel`'s
timeout/retry policy stay where they are.

- **Request.** `POST {baseUrl}/chat/completions` with `content-type:
  application/json`, `accept: application/json`, `authorization: Bearer <key>`,
  and a body of `{ model, messages: [{role:'system', content}, {role:'user',
  content}], temperature: 0 }` — the same two prompt pieces the host adapter
  sends — plus `max_tokens` only when the caller configured a ceiling. One call
  per attempt; the adapter never retries itself.
- **Key, per call.** The key is resolved before any network I/O; an unset,
  empty, or unreadable key fails immediately with an actionable "save a key in
  the panel (or set `DAYFLOW_ANALYSIS_API_KEY`) and retry" message. The value is
  used only for that call's header and never stored by the adapter.
- **Response parsing (OpenAI Chat Completions).** `choices[0].message.content`
  is accepted as a plain string **or** as an array of `{type:'text', text}` parts
  (several gateways answer the structured form) and concatenated in order;
  `usage.prompt_tokens`/`usage.completion_tokens` become the ledger's input/output
  tokens exactly as the host adapter's `usage` chunk does; the response's
  `model`, when reported, is recorded as the usage model (otherwise the
  configured model).
- **Failure classification.** A non-2xx answer, a non-JSON body, a body with no
  `choices`, a choice with no text, or an empty answer is
  `AnalysisLlmError('failed')` with the HTTP status and a redacted, bounded body
  quote (≤400 chars body, ≤600 chars message); an attempt timeout (default
  **60 s**, and the wrapper's own per-attempt timeout still applies — whichever
  fires first) is `'timeout'`; the caller's abort rejects as cancelled. The
  wrapper in `analyse/llm.ts` keeps the shipped retry/backoff, and the final job
  failure records the classified reason.
- **No streaming in 0.15.** The endpoint call is one non-streaming completion;
  SSE is not implemented and not promised. The host path keeps its streaming
  adapter unchanged.
- **Egress rules on the call.** The URL is the profile's validated base URL
  (scheme/host/userinfo/query/fragment rules already applied at load and save);
  the request sets **`redirect: 'error'`** so a validated URL cannot bounce the
  bearer key to a different host, and the call inherits the shipped per-attempt
  timeout. The redirect rule is a line requirement, not an option (§2.7 and §4).

The ledger records the bookkeeping provider string **`direct-endpoint`** for a
direct call (the pipeline requires one stable provider id); the status line names
the human label or the endpoint host instead, so no fake provider id leaks into
the panel's model summary.

### 2.5 Test connection before save (`testAnalysisEndpoint`)

One minimal probe proves the URL, key, and model name agree before anything is
persisted, so a wrong key cannot wait for a multi-minute analysis loop to fail:

- `POST {baseUrl}/chat/completions` with `{ model, messages: [{role:'system',
  content:'ping'}, {role:'user', content:'ping'}], max_tokens: 1, temperature:
  0 }` — the **same request envelope** the analyser sends (roles, temperature,
  optional ceiling shape), with tiny contents so the check costs a token or
  two — the bearer key, **15 s** timeout (`AbortController`), `redirect:
  'error'`.
- **Success requires a chat completion**, not just a 2xx: the body must parse as
  JSON and carry a `choices` array. Several compatible gateways answer `200`
  with an error envelope (`{"code":…,"success":false}`) when the base path is
  wrong; checking only the status is how a broken endpoint gets saved. A failure
  detail names the likely fix (the 智谱 coding path, for example).
- The result is `{ ok, status?, model?, latencyMs?, error? }`: the reported model
  (or the candidate when absent), the HTTP status, latency, and a **key-redacted,
  whitespace-collapsed, bounded** error/detail. `fetch` causes
  (`ECONNREFUSED`, certificate failures) are included, because "fetch failed"
  alone is not actionable.
- **Local-consent precheck.** When the profile's consent is `local`, the probe
  refuses a non-loopback URL before any network call
  (`ENDPOINT_LOCAL_CONSENT_TEST_TEXT`), matching the load/save rules.
- **No charge worth counting:** `max_tokens: 1` and a one-word prompt; the probe
  is user-triggered only (the line never calls it from a timer or a status read).

### 2.6 The endpoint route: `GET`/`POST /api/dayflow/analysis/endpoint`

One exact path, two methods, registered through the shipped `connection`
injection alongside the other panel routes (`+1` path, `+2` methods; §6).

**`GET`** answers `PanelAnalysisEndpointView`:

```json
{
  "endpoint": { "baseUrl": "https://api.deepseek.com", "model": "deepseek-flash", "label": "DeepSeek" },
  "credential": { "configured": true, "masked": "sk-…abcd", "writable": true, "source": "file" }
}
```

- `endpoint` is `null` when the profile has no complete endpoint (the shipped
  provider/model pair is the call path).
- `credential` is built from `describe()` only: `configured`, the provider's
  `masked` preview when it offers one, `writable`, and the source layer. Without
  the credential service the route still answers the resolved endpoint and
  reports `{ configured: false, writable: false }`; without the composition's
  bridge the GET answers from the resolved config with the credential
  unconfigured.
- **The key is not in the answer under any branch**, and the route never resolves
  the value.

**`POST`** is the one write path for the endpoint and its key. The body is
`{ baseUrl?, model?, label?, apiKey?, clearKey? }`; the route validates,
probes when required, and only then hands the change to the composition:

| Body | Meaning |
| --- | --- |
| `baseUrl` + `model` both non-empty | Persist (or replace) the endpoint. `label` may ride along (blank removes it); unknown fields, a bad URL, or a half pair is a `400` and nothing is written |
| `baseUrl` + `model` both blank/absent from a pair | **Clear** the endpoint block (`analysis.endpoint` removed) so the profile's provider/model pair (or named list) is the call path again — the explicit fallback action |
| `label` only | Rename the endpoint the profile already has; rejected when no endpoint is saved |
| `apiKey` non-empty | Store the key under `DAYFLOW_ANALYSIS_API_KEY`, after a successful probe |
| `apiKey` blank | **Keep the stored key** (the field is never prefilled; the route never echoes or re-reads it into a response) |
| `clearKey: true` | Remove the stored key; allowed without an endpoint; rejected together with a new `apiKey` |

Ordering and failure rules:

1. **Validate** the body and URL (and, under `local`, the loopback rule); a bad
   body is a `400 { error }` and writes nothing.
2. **Probe** with the **effective** key — the body's new key, or, when the key
   field is blank, the stored key resolved through the credential seam
   (server-side; never echoed). A failed probe is a `400` with the redacted
   detail; **neither the key nor the profile changes**. The probe runs for every
   save that persists an endpoint or a key, so the owner's "test before save"
   survives an endpoint edit that keeps the existing key.
3. **Write the key first, then the profile block.** The key is set through
   `ctx.credentials`, then one `configEditor.edit` merges `analysis.endpoint`
   (or removes it on clear) while preserving every other row key and every other
   analysis field. A profile write failure leaves an unused credential rather
   than a call target that cannot authenticate.
4. **Answer the saved state**: `{ saved: true, endpoint, credential }` — the
   endpoint just persisted (or `null` on clear) and a fresh `describe()`. The
   profile write restarts the plugin, so the card says so and the panel must be
   reopened, exactly like the shipped settings save. No hash or config content is
   logged.
5. **Errors are JSON**: `400` invalid input / probe failure; `503` with
   `ANALYSIS_ENDPOINT_UNAVAILABLE_TEXT` when this profile cannot store either
   half — the credential provider is not writable, or the composition has no
   credential service, config editor, or loader entry; `500` for an unexpected
   failure via the shipped `failureResponse`. The route
   opens no journal and calls no model other than the probe. A read-only
   credential provider (`writable: false` from `describe`) is refused **before**
   the probe, so no probe is spent on a save that cannot persist.

**No other route changes.** The shipped `POST /api/dayflow/analysis/setup`
(first-run consent + host pair) is unchanged: with a direct endpoint configured,
the analysis status already names a model (the endpoint summary), so the
first-run card treats the analysis step as configured and does not prompt; a
consent-only setup save remains harmless because the host pair is dormant. The
shipped settings route is unchanged; the endpoint block is written only through
this route, and both writes go through the same config editor.

### 2.7 Consent, privacy, and URL rules

- **The endpoint stands in for the provider/model pair.** `decideAnalysis`
  (pixel path) and `decideTextAnalysis` (automation text path) accept the
  resolved endpoint: when complete, it is the configured call path, so
  `provider-unset`/`model-unset` do not block, and the allowed decision carries
  the endpoint so the composition can pick the adapter. The shipped pair checks
  run unchanged when no endpoint is configured.
- **The endpoint is cloud.** `consent: none` blocks analysis (shipped); `cloud`
  accepts a valid endpoint; **`local` accepts only a loopback endpoint**
  (`localhost`, `127.0.0.1`, `::1`) and otherwise blocks with the new reason
  **`consent:endpoint-not-local`** — the first-failing-check order is preserved,
  so the panel says the one thing to fix. The same new reason exists in the
  automation text gate, because the day/week closes call the same analyser.
- **Three enforcement points, one rule.** The locality check runs at profile load
  (`assertEndpointConsent`, refuses the profile), at the save route (refuses the
  write), and at the connection test (`requireLocalhost`, refuses the probe); the
  composition's selector also refuses a non-loopback endpoint under `local` as a
  defensive fallback for a hand-built config. A `local` profile can therefore
  never make a direct call off this machine, and a `cloud` profile's explicit
  endpoint is exactly as authorised as its host provider would be.
- **URL rules (load, save, and probe):** only `http`/`https` with a host;
  `file:`, `data:`, `ftp:`, and every other scheme refused; embedded
  `user:pass@` refused (it would leak a secret through logs); query and fragment
  refused (`{baseUrl}/chat/completions` would be ambiguous); trailing slashes
  trimmed. The probe and the analysis call set **`redirect: 'error'`** so a
  validated URL cannot redirect the bearer key elsewhere.
- **What is deliberately not added:** no private-range/IP-literal blocklist beyond
  the loopback rule, no DNS-rebinding pinning, no proxy support — the URL is
  owner-authored in a local, browser-trusted panel, and those hardenings are
  recorded as residual risks (§8 R1), not silently claimed. Cleartext `http` to
  a **remote** host is accepted because self-hosted gateways commonly use it; the
  preset URLs are `https`, and the docs name the trade (§8 R2).
- **Text-only unchanged:** the probe and the analysis call carry the shipped
  prompt text only; no image, frame path, clip, or attachment enters either
  request. D11 is not reopened.
- **The key never reaches the panel.** GET returns facts only; POST accepts a key
  and immediately hands it to `ctx.credentials`; the client's password field is
  cleared after a save and on unmount; the key is never written to
  `localStorage`, a URL, a log line, or an error body.

### 2.8 Worker, command, and automation wiring

The shipped composition mounts the analysis worker and the close scheduler
inside one dynamic `llm` injection (`src/index.ts`). The line keeps that mount
shape and changes only **which analyser** it hands the worker:

- At apply time the composition reads the credential service once
  (`credentialServiceFromHost(ctx)`; optional, no new dependency).
- `selectAnalysisAnalyser({ analysis, llm, credentials })` returns the seam and
  its source:
  - **direct** when `analysis.endpoint` is complete **and** the credential
    service is mounted — `createDirectAnalyser` with a per-call key resolver;
  - **host** (the shipped adapter, unchanged) when no endpoint is configured;
  - **host with an explicit fallback reason** when an endpoint exists but cannot
    be used: `no-credentials` (the host does not mount the credential seam, so
    the key cannot be read), or `local-consent-requires-localhost` (the
    defensive case; profile load already refuses it). The fallback is **not
    silent**: the selector returns the reason and the composition exposes it on
    the analysis status summary beside `source` (below), so the panel can say why
    a configured endpoint is not in use. It is the only time a configured
    endpoint is not used.
- The worker, `/dayflow-analyze`, the day close's brief + insights, and the
  weekly close all share that one analyser instance, so there is exactly one
  choice per plugin instance and no call site forks on the mode.
- **The mount still requires the host `llm` service** even in direct mode. That
  is a deliberate compatibility simplification, not a provider dependency: the
  direct path never calls `llm.stream`, and every DSH Web composition mounts the
  model service; a headless composition without it starts no analysis worker
  today either. Recorded as §10 P3.
- The analysis status payload gains two additive, optional fields in the model
  summary: **`source: 'host' | 'direct'`** (and names the endpoint's label or
  host as the provider/model when direct), plus **`endpointFallback?`** — the
  selector's reason when a configured endpoint could not be used. A pre-0.15
  client ignores both; a pre-0.15 profile's payload is byte-identical.
- The analysis ledger records `direct-endpoint` as the provider for direct calls
  and the endpoint's model as the usage model — the existing columns, no schema
  change.
- An empty key does not silently fall back: the direct adapter fails the call
  with the actionable "save a key" message before any network I/O, the job is
  recorded failed, and the endpoint GET explains the credential is missing. The
  fallback to the host pair happens only when the endpoint is **not configured**
  (or unusable per the two reasons above), which is what the owner selected.

### 2.9 The Settings view (client)

No new view and no new entry point: a **direct analysis endpoint** block inside
the existing Settings view's **Analysis** section (the `v0.12.1` view). The
host-side route is authoritative; the card reads and writes it, while the rest of
the Analysis section keeps using the shipped settings read/write.

- **Presets.** A select with **自定义（OpenAI 兼容） / Custom (OpenAI-compatible)**,
  **DeepSeek**, **智谱 GLM / Zhipu GLM**, **Kimi**, **OpenRouter**. Selecting a
  preset fills the base URL and seeds the model `datalist`; it sets the first
  suggested model only when the model field is empty or not one of the
  suggestions (the reference project's rule), and it never overwrites a URL the
  user typed in custom mode. Opening the card maps the saved base URL back to a
  preset (`providerOf`); an unknown URL is custom.
- **Preset table** (base URLs migrated from the reference; OpenRouter added; the
  model lists are **suggestions**, the field stays free text so new ids need no
  release):

| Preset | Base URL | Suggested models |
| --- | --- | --- |
| 自定义 / Custom | (empty; the user fills any OpenAI-compatible base URL) | — |
| DeepSeek | `https://api.deepseek.com` | `deepseek-v4-pro`, `deepseek-flash` |
| 智谱 GLM | `https://open.bigmodel.cn/api/coding/paas/v4` | `glm-5.3-flash`, `glm-5.3`, `glm-4.6` |
| Kimi | `https://api.kimi.com/coding/v1` | `k3` |
| OpenRouter | `https://openrouter.ai/api/v1` | namespaced examples such as `deepseek/deepseek-chat`, `moonshotai/kimi-k2`, `z-ai/glm-4.6` |

- **Fields:** preset select, base URL (text), model (text + datalist), label
  (optional text, preset name by default), API key (`type="password"`,
  `autocomplete="new-password"`, never prefilled; placeholder shows the host's
  masked preview, e.g. `已保存（sk-…abcd），留空则不修改`).
- **Buttons:** **测试并保存 / Test & save** (the POST; the route probes first),
  **清除 key / Clear key** (`clearKey`), **恢复 DSH 默认 / Use host default**
  (clear the endpoint with an empty pair). A note says the coding-plan endpoints
  are the presets' targets and pay-as-you-go users choose custom; a note says
  the endpoint is a cloud destination under the analysis consent; a note says the
  key is stored in DSH's credential store, not the profile.
- **States:** load on card mount via `GET`; show the active mode ("直连
  {label} · {baseUrl} · {model}" vs "DSH provider/model"); disable the form when
  the profile is not configurable or the credential service is not writable;
  show the credential's configured/masked/source and, when configured but no key,
  an actionable "save the key to use this endpoint" line; when the analysis
  status reports `endpointFallback`, show why the configured endpoint is not in
  use rather than pretending the direct mode is active.
- **Save behavior:** the profile write restarts the plugin, so the success line
  says so and the panel is reopened, exactly like the shipped settings save; the
  form is not saved into `localStorage`, the key field is cleared after a
  successful POST and on unmount, and the client aborts its fetch on unmount.
- **Bilingual copy:** every new string lands in both the `zh` and `en` locale
  dictionaries (the parity test in `tests/client-format.test.ts` fails on a
  missing side).
- **The endpoint summary in the settings model** lets the Analysis section name
  the direct mode beside the host pair; the host provider/model fields stay
  editable (they are the fallback) and the card says the endpoint takes
  precedence while set.

### 2.10 Failure ladder

| Failure | Behavior |
| --- | --- |
| Bad URL / half pair / unknown field | `400 { error }`; nothing written; the form keeps its values |
| Probe fails (auth, path, model, timeout, non-completion 2xx) | `400` with the redacted detail; the key and the profile are unchanged |
| Endpoint saved but the key is missing/unset | Analysis calls fail before any network I/O with the actionable "save a key" error; the endpoint GET says the credential is not configured; clearing the endpoint restores the host pair |
| Key rejected later (401/403) | The call fails with the redacted status; fixing the key in the card applies to the next call (per-call resolve) without a restart |
| Endpoint unreachable/timeout | Per-attempt 60 s ceiling, the shipped retry policy, then a classified `timeout` failure in the ledger |
| Host does not mount `ctx.credentials` | GET reports the credential unconfigured, POST answers `503` with the actionable text, and the analyser selector uses the host adapter (`no-credentials`) so analysis does not die |
| `local` consent + remote endpoint | Profile load refused, save refused, probe refused (three points); the analysis status reports `consent:endpoint-not-local` for a hand-built config |
| Composition has no config editor / loader entry | POST answers `503`; GET still reads the resolved endpoint; the user edits the profile patch and sets `DAYFLOW_ANALYSIS_API_KEY` |
| Endpoint cleared | `analysis.endpoint` removed; the profile's provider/model pair (or named list) applies after the restart; the stored key may remain (inert) until `clearKey` |
| A pre-0.15 profile | Resolves and behaves exactly as shipped: no endpoint field, no new payload key, host adapter, same tests |

### 2.11 Tests (measured on the tagged tree)

The new logic is deliberately Node-side and injectable: the HTTP probe and the
direct call take an injectable `fetch`, the credential service is a structural
fake, the route is exercised through the registered fetcher, and the client's
pure half is tested without a browser (the shipped pattern). The line's gate
was the shipped **853/853** plus the new cases; **the cut measured 938/938**
(853 plus the line's 85 cases), and no acceptance item depends on the exact
number.

- **`tests/direct.test.ts` (new)** — direct adapter with a fake fetch and one
  loopback `node:http` stub (no egress): URL composition (trailing slash, a base
  URL that already ends in
  `/chat/completions`), system+user messages, bearer header, `temperature: 0`,
  optional `max_tokens`; string content and structured text parts; usage
  recording; reported/configured model; non-2xx; non-JSON; no `choices`; empty
  text; key missing (no fetch is made); key redacted from bodies and errors; the
  timeout classification; the caller's abort; wrapper retry/backoff interplay
  (via `callAnalysisModel`).
- **`tests/endpoint.test.ts` (new)** — config/credential/probe/route:
  `resolveAnalysisEndpointInput` (complete/absent/half, URL rules, label bounds,
  unknown keys), `assertEndpointConsent` (local + loopback/non-loopback),
  `isLocalEndpointUrl`, `testAnalysisEndpoint` (envelope shape, one-token body,
  choices gate, 200-error-envelope gate, 15 s timeout, redaction/bounds,
  status/model/latency, `requireLocalhost`), `describe`-only GET building,
  `selectAnalysisAnalyser` (direct / host / `no-credentials` / local fallback),
  and the `GET`/`POST /api/dayflow/analysis/endpoint` route through the
  registered fetcher. If the implementation round prefers one file, the suites
  may share; the assertions are the gate either way.
- **`tests/analyse-consent.test.ts` (extend)** — the endpoint stands in for the
  pair: cloud allows; local + loopback allows; local + remote blocks with
  `consent:endpoint-not-local` and not before the consent check; none blocks; an
  absent endpoint keeps every shipped case; no input mutation. The automation
  text gate's suite gets the same four cases.
- **`tests/config.test.ts` / `tests/settings.test.ts` (extend)** — the three keys
  resolve and validate; a malformed block fails at load; the legacy resolved
  shape is unchanged; the settings model's endpoint summary appears only when
  complete; a settings write preserves `analysis.endpoint`.
- **`tests/panel.test.ts` (extend)** — inventory becomes **29 unique paths / 31
  method entries (14 `GET` + 17 `POST`)**; the new route is `GET`+`POST` and
  buffered; GET shape (endpoint/null + credential, **no key**); POST
  save/test-before-save ordering (probe sees the effective key; a failed probe
  writes nothing), clear, `clearKey`, label-only, half-pair rejection, unknown
  field rejection, local-consent refusal, `503` without the bridge,
  credentials-not-writable refusal, and that the other routes' assertions are
  untouched.
- **`tests/analyse-status.test.ts` / automation suites (extend)** — the model
  summary names the endpoint (label or host, `source: 'direct'`), the new blocked
  reason surfaces, and a pre-0.15 payload is unchanged.
- **`tests/client-settings.test.ts` (extend)** — preset lookup (`providerOf`),
  preset fill rules, form seeding from the GET view, the save payload builder
  (blank key = keep, both-blank = clear, `clearKey`), the masked placeholder, the
  disabled states, and the error copy; the locale parity test covers the new
  strings.
- **`tests/plugin.test.ts` (extend)** — `apply` registers the new route and the
  endpoint bridge in a composition that provides the services; a composition
  without them still loads and the GET route answers. The real panel path is the
  registered fetcher, so no browser is needed.
- **`tests/client-bundle.test.ts`** — the bundle registers the same slots; no
  secret or preset key can appear in it (the presets are public URLs/model names).

## 3. Schema, storage, and what does not migrate

- **The owned journal stays schema v10.** No table, column, index, row, or
  migration is added; the analysis job's provider string `direct-endpoint` is a
  new **value**, not a new column, and existing jobs read unchanged.
- **No new file and no new directory.** The endpoint lives in the profile's
  `analysis.endpoint` block; the key lives in the host credential store (outside
  the journal and outside the profile); the plugin creates neither.
- **No plugin-side secret file.** Unlike the reference project's `0600`
  `translate.json`, the line writes no key file; there is nothing for the plugin
  to back up, rotate, or leak.
- **The Dayflow app's database and recordings remain read-only/untouched**, as
  shipped; the line reads no new app data.
- **No migration of the reference project's config.** `dsh-paper-reader`'s
  `translate.json` is not read; the owner re-enters the key once in the panel
  (or exports `DAYFLOW_ANALYSIS_API_KEY`), which is the only remaining manual
  step and is named in the docs.
- **The shipped settings write path is not replaced.** The settings route keeps
  owning every other analysis field; the endpoint route owns only
  `analysis.endpoint` and the credential reference. Both writes go through the
  host config editor.

## 4. Privacy and safety model

1. **The endpoint is a cloud destination.** It is only reachable under
   `analysis.consent: cloud` (or `local` with a loopback URL, which sends
   nothing off the machine); `none` blocks analysis. The card and the docs say
   this next to the field.
2. **The plugin never holds a key.** The key is written to and read from the
   host credential seam only; it never enters the profile, a journal row, a log
   line, a route answer, a client bundle, a URL, or an error string. The GET path
   is `describe`-only; the analysis path resolves per call and redacts the key
   from every quoted body and cause.
3. **The host owns storage, masking, and rotation.** `describe().masked` is the
   only display source; `writable` is honoured (a read-only provider refuses the
   save); rotating the stored value applies to the next call without a restart.
4. **The URL surface is bounded.** Only absolute `http(s)` with a host; no
   `file:`/`data:`/other schemes; no embedded credentials; no query or fragment;
   `redirect: 'error'` on the probe and the call; the probe is one token and
   15 s-bounded; the call reuses the shipped 60 s/retry policy.
5. **Local means local.** `consent: local` refuses a non-loopback endpoint at
   profile load, at save, and at test, and blocks it in the consent gate with
   `consent:endpoint-not-local`; `cloud` accepts the owner's explicit endpoint.
6. **Text-only.** Both requests carry the shipped prompt text and nothing else;
   no image/frame/clip/attachment path is added; **D11 stays open**.
7. **Spend is bounded like the shipped path.** Direct calls share
   `analysis.maxCallsPerDay` and `analysis.dailyTokenBudget` through the same job
   ledger; the probe is a one-token user-triggered call; no timer ever probes.
8. **Fallbacks are explicit, not silent.** Clearing the endpoint returns the
   host pair; an unusable endpoint (no credential service, defensive local
   mismatch) falls back to the host adapter with a recorded reason in the status
   summary; an empty key fails loudly instead of routing screen metadata to a
   destination the owner did not choose.
9. **No new default.** Analysis stays `consent: none` and capture stays off by
   default; a profile that never declares `analysis.endpoint` behaves exactly as
   `v0.14.0`.

## 5. Acceptance (assertion level)

These items are the line's gate. The Node-side suites cover 2–10; a real
endpoint call (1) and the real week (12) are the owner/release-round evidence.
No item depends on a promised test count.

1. **A real direct call works.** With a configured preset, a saved key, and
   `consent: cloud`, the panel's **Test & save** passes against a real
   OpenAI-compatible endpoint (or a local mock in the suite), and one analysis
   window produces a validated activity card through the direct analyser; the
   ledger records provider `direct-endpoint`, the endpoint's model, and usage
   tokens.
2. **Test before save.** A wrong key, wrong base path, or model is a `400` with
   a redacted detail, and **nothing is written** (credential unchanged, profile
   unchanged); a correct one saves. The probe sees the form's new key, or the
   stored key when the field is blank, and never echoes the key.
3. **The key never leaks.** GET, the settings snapshot, the POST answer, the
   panel bundle, the journal (`analysis_jobs.error`), log lines, and the docs
   contain no real key; error bodies are key-redacted; `clearKey` removes it and
   a subsequent GET reports unconfigured.
4. **Presets round-trip.** The five presets fill the base URL and model
   suggestions; a saved base URL maps back to its preset on reopen; a custom URL
   stays custom; a typed model is never overwritten.
5. **Fallback host default.** Clearing the endpoint (both blank) removes the
   block and, after the restart, analysis uses the profile's provider/model pair
   (or named list) exactly as shipped; a profile without an endpoint resolves and
   behaves byte-identically; the shipped setup route remains harmless.
6. **Consent and locality.** `none` blocks; `cloud` allows the endpoint;
   `local` + loopback allows; `local` + remote blocks with
   `consent:endpoint-not-local` at load, save, and test; the automation text
   closes obey the same rule.
7. **URL and SSRF rules.** `file:`, other schemes, embedded credentials, query,
   and fragment are rejected; a redirect is refused (`redirect: 'error'`); the
   probe is one bounded token; a failure detail is bounded and redacted.
8. **Wiring.** The worker, `/dayflow-analyze`, and both scheduled closes share
   one analyser choice; direct mode does not call `llm.stream`; the host mode is
   unchanged; a missing credential service (or the defensive local mismatch)
   falls back to host **and the status summary carries the reason**
   (`source: 'host'` plus `endpointFallback`), so a configured endpoint never
   disappears silently; the status names the direct source when it is used.
9. **Route contract.** `GET`/`POST /api/dayflow/analysis/endpoint` exist with the
   documented shapes and JSON errors; the inventory is **29 paths / 31 method
   entries (14 `GET` + 17 `POST`)**; no new tool, command, skill, view, or entry
   point; schema **v10**.
10. **The client card behaves.** Presets, fields, masked placeholder, test-and-
    save, clear key, use-host-default, disabled states, bilingual copy, cleared
    key field after save/unmount, and the "plugin restarts, reopen the panel"
    success line.
11. **Counts and gates.** `npm test` green (**938/938** at the cut);
    `typecheck`, `build`, and `check:package` green; the route inventory/schema/
    tool-command-skill-view counts as in §6; `git diff --check` clean.
12. **The real week runs on the tagged `v0.15.0` tree**: the shipped
    copy of [`REAL_WEEK.md`](REAL_WEEK.md) plus a day analysed through the direct
    endpoint, a preset+key save, and the host fallback after clearing; the 1.0.0
    gate string names the `v0.15.0` tree. The week has **not** run at this
    revision, and no PASS day is claimed.
13. **The npm position is unchanged.** Nothing published, registry **404**,
    **P1**/**P2** missing; the candidate is `0.15.0` at the cut and the
    publish remains a separate owner-confirmed step.

## 6. Route, count, and surface budget

| Measure | `v0.14.0` (shipped, 28th) | `v0.15.0` (cut 2026-12-03, 29th) | Delta |
| --- | --- | --- | --- |
| Panel unique paths | 28 | **29** | **+1** (`/api/dayflow/analysis/endpoint`) |
| Panel method entries | 29 (13 `GET` + 16 `POST`) | **31** (14 `GET` + 17 `POST`) | **+2** (the endpoint is `GET`+`POST`) |
| Tests | **853/853** | **938/938** | **+85** (the direct adapter, endpoint, consent/status/panel/plugin, and client cases) |
| Owned schema | v10 | **v10** | none |
| Slash commands / tools / skills | 5 / 23 / 8 | **5 / 23 / 8** | none |
| Panel entry / views | 1 / 4 | **1 / 4** | none (the card lives in the existing Settings view) |
| Config keys | shipped analysis block | **+3** (`endpoint.baseUrl`, `endpoint.model`, `endpoint.label`) | declared config-surface growth |
| Settings model fields | shipped analysis block | **+1** additive `endpoint` summary (read-only) | the view's card is client-side |
| New npm dependencies | none | **none** (`ctx.credentials` read structurally) | none |
| New journal tables/rows | — | **none** | none |
| npm publishes | 0 | **0** | none (P1/P2 missing) |

**Count reconciliation (the brief says "29 paths/30 methods").** The shipped
inventory counts one entry per registered method, and the new route adds a path
with **both** methods, so the tree's own counting rule gives **28/29 + 1/2 =
29/31** (14 `GET` + 17 `POST`). The brief's "30" is arithmetically reachable only
by also retiring one existing method: the only candidate is the shipped
`POST /api/dayflow/analysis/setup`, which this line keeps (it is the first-run
consent + host-pair save and still works; the direct card simply means it is not
prompted). Retiring it would give 28 paths / 30 methods and would shrink the
panel's first-run surface, which is not in the owner's brief. **This plan records
29/31 as the tree's count**, so the cut's inventory test and the docs agree; if
the owner wants exactly 30, the retirement is a separate recorded decision, not a
quiet re-count.

## 7. Tag arithmetic and the cut

- **Trail today:** **29 tags / 29 GitHub Releases**; `v0.15.0` is Latest (29th),
  `v0.14.0` (28th) the previous tag and `v0.13.0` (27th) the one before it.
- **The line was one cut: `v0.15.0`, the 29th tag, and it landed 2026-12-03.**
  Config + credential + direct adapter + probe + route + worker wiring + the
  Settings card shipped together: the card is the feature's only UI, and the
  tagged tree is the one the real week validates.
- **The real week runs on the tagged `v0.15.0` tree.** The earlier `v0.12.0`,
  `v0.13.0`, and `v0.14.0` assignments are superseded (no validated week was
  recorded on any of them; if a window was in fact started, the validated days
  are carried as pre-line evidence and the 7 PASS days are re-run on `v0.15.0`,
  with the gate string naming this tree).
- **`v1.0.0` is planned as the 30th tag** after the week's 7 PASS days; **a
  blocking finding during the week produces `v0.15.1`, the 30th tag**, and a
  re-validated window, making **`v1.0.0` the 31st**.
- **No future tag is pre-written.** The release round records the release
  commit (`524de10`), the tag object (`d81cb62`), the measured counts, and the
  packed size; `v0.15.1` and `v1.0.0` are not written ahead of their cuts.
- **The npm candidate is `0.15.0`**; publication stays a separate
  owner-confirmed step, **P1**/**P2** remain missing, and npm stays **404**.
- **No de-scope split was needed.** The card and the server side shipped in the
  same cut; the server-only shape stays recorded only as the contingency a
  blocking `v0.15.1` would use if a client round had to be deferred.

## 8. Risks and rollback

- **R1 — SSRF / arbitrary egress.** A user-supplied URL makes the host process
  request an arbitrary destination with a bearer key. Mitigations: scheme/host
  validation, no embedded credentials, no query/fragment, `redirect: 'error'`,
  the probe bounded to 15 s/one token, the call reusing the shipped timeout and
  retry, the card being the only writer, and the owner authoring the URL in a
  browser-trusted panel. **Residual, documented:** no private-IP/DNS-rebinding
  pinning and no proxy interception in 0.15 — the URL is owner-authored, but a
  hostile DNS name can still resolve inward; a later hardening can pin resolved
  addresses, and the local-consent rule already keeps `local` on loopback.
- **R2 — A key over cleartext.** `http://` is accepted (self-hosted gateways are
  common); a remote cleartext endpoint would send the key unencrypted. The presets
  are all `https`, the docs state the trade, and a future `https`-only rule for
  non-loopback is a one-line policy change (§10 P5).
- **R3 — Key storage and masking.** The plugin stores no key; the host seam
  does. Mitigations: `describe`-only reads, provider-supplied masking, redaction
  of the exact key in every quoted body/cause, `writable` honoured, no key in the
  bundle/logs/journal, and tests that assert the redaction. The residual risk is
  the host's credential store itself, which is outside this plugin's threat
  model and rotation is the host's documented path.
- **R4 — Silent destination change.** A configured endpoint that cannot be used
  must never silently send screen metadata to the host provider. Mitigations: no
  fallback in the consent gate for a configured endpoint; the two fallback
  reasons are explicit and surfaced in the status summary; an empty key fails
  loudly; clearing is the only quiet path back to the host pair. A review should
  keep that rule.
- **R5 — Analysis regression on the shipped path.** The host adapter, pipeline,
  prompt, validation, budgets, and retry policy are untouched; the selector
  returns the shipped adapter when no endpoint is configured; the legacy resolved
  config and payloads are byte-identical; the consent suite's shipped cases
  stay. The direct adapter is one seam implementation with its own suite.
- **R6 — Spend.** A test probe is one token and user-triggered; direct analysis
  calls share the shipped per-day call/token caps through the same ledger; no
  timer probes; a broken endpoint fails fast rather than retrying mysteriously.
- **R7 — Endpoint variance.** OpenAI-compatible endpoints differ in base paths,
  content shape, and error envelopes. Mitigations: the choices gate, the
  structured-content acceptance, the 智谱 path hint, `label`/host naming in the
  status, and `{ status, error }` in the test result so the owner can fix a
  preset or pick custom.
- **R8 — Route/count drift.** The inventory test must move to 29/31 (the count
  reconciliation is in §6); the docs' counts, `ARCHITECTURE.md`, and
  `REAL_WEEK.md` are updated in the release round; the cut re-measures.
- **R9 — A failed profile write after the key write.** The key is written first;
  a config-editor failure leaves an unused credential rather than a call target
  that cannot authenticate. The route already requires the editor and the loader
  entry before writing, so this is a rare loader failure; the card reports it and
  the owner can retry.
- **R10 — Compatibility.** `ctx.credentials` is optional and read structurally
  (no new dependency); an older host gets an unavailable endpoint, `503` on save,
  and the host pair for analysis; the compatibility metadata test is unaffected.
- **Rollback is two actions.** Clear the endpoint (both blank) or remove
  `analysis.endpoint` from the profile patch → the shipped provider/model path
  after the restart; `clearKey` removes the stored secret. The code revert needs
  no migration: no schema, no journal row, no required profile value, and a
  reverted build simply never reads the block or the credential reference.

## 9. What this line is not

It is **not image admission or D11**: no pixel, frame, clip, thumbnail, or
attachment enters the probe or the call; analysis stays **text-only** and the
image line keeps its own unopened slot. It is also not a new DSH provider
adapter or provider-route registration (the host route path stays the documented
fallback), not a plugin credential store (the host seam owns the key), not
streaming/SSE for the direct call, not a multi-endpoint fallback chain (one
active endpoint; clearing is the fallback), not a change to the shipped
`analysis.models`/pair semantics, not a new schema version (v10), table, journal
row, view, entry point, tool, command, skill, or npm dependency, not a
migration of the reference project's file config, and not a publish. It also
does not migrate the reference project's babeldoc reasoning-toggle hack or its
MinerU/TypeSafe/embed endpoints; those are different features.

## 10. Open design points and decisions

- **P1 — one route, two methods; the count is 29/31.** Decided above: the
  endpoint is `GET`+`POST` on one path, and the tree counts both methods. The
  brief's "29/30" would require retiring the shipped analysis-setup route; that
  retirement is rejected (§6).
- **P2 — test-before-save has no bypass.** The migrated contract always probes
  before persisting an endpoint or key, including when the key field is blank
  (the stored key is resolved server-side for the probe and never echoed). An
  opt-out (`test: false`) was considered for a save that changes only the label
  and rejected: the owner's requirement is exactly "test before save", and a
  flag that can skip the probe is one more way to save an unverified endpoint.
  If a future release adds one for a purely cosmetic change, it must never skip
  the probe for a key or URL change.
- **P2a — the probe must prove the analysis request, not a lookalike.** The
  probe sends the same request envelope the analyser sends — the same
  `temperature: 0`, the same message roles, and `max_tokens: 1` only because the
  answer is irrelevant — so a field some endpoint rejects fails the probe
  instead of the first real analysis call. (A probe with a different body could
  pass while the analysis call fails; the line does not accept that gap.)
- **P3 — the worker still mounts under the `llm` injection.** The direct mode
  does not call `llm.stream`, but the composition keeps the shipped mount shape
  (one worker/scheduler mount path, one set of tests). A headless composition
  without the model service starts no worker, exactly as shipped; DSH Web always
  mounts it. Recorded as a compatibility simplification, not a hidden dependency.
- **P4 — the endpoint config is written only by the endpoint route.** The
  settings route keeps its patch surface; the endpoint block is not a settings
  field, so there is one write path and one validation point. The settings
  model's additive `endpoint` summary is read-only.
- **P5 — cleartext `http` is accepted, `https` is the presets' rule.** Self-hosted
  gateways commonly use `http` on a LAN; refusing it would block those. The docs
  state the key-over-cleartext trade; a later `https`-only-for-non-loopback rule
  is a policy change, not a redesign.
- **P6 — `::1` counts as loopback,** with `localhost` and `127.0.0.1`; a LAN or
  tailnet address is remote from this machine's point of view, so `local`
  refuses it (§2.7). The plan names the three accepted loopback spellings.
- **P7 — the fallback when the credential service is missing is the host
  adapter** (`no-credentials`), not a dead worker. The alternative (refuse to
  analyse at all) was rejected because it would break analysis on a host that
  simply predates the credential seam; the fallback is explicit in the status
  summary.
- **P8 — the direct call is non-streaming.** The pipeline wants one answer and
  one usage record per window; a non-streaming completion is simpler and matches
  every OpenAI-compatible endpoint. SSE is a later option, not in 0.15.
- **P9 — what the week must show.** The real week adds: a preset + key saved
  through the card (masked echo visible), a day analysed through the direct
  endpoint, the host fallback after clearing, and zero data loss — on the tagged
  `v0.15.0` tree.

## 11. Release-round checklist (satisfied by the `v0.15.0` cut)

The line is **implemented and cut at this revision**; the checklist below is
what the release round satisfied when it cut `v0.15.0`. The release commit and
tag object are recorded in the status block, not pre-written.

1. `package.json` / `package-lock.json`: version bump to **0.15.0** in the
   release commit.
2. `CHANGELOG.md`: the 0.15.0 entry (the presets, the direct endpoint, the
   credential seam, test-before-save, the fallback, the counts, the key-safety
   statement).
3. `README.md` / `README.zh.md`: the analysis setup description and the counts.
4. `docs/CONFIGURATION.md`: the three `analysis.endpoint` keys, their bounds,
   precedence, the local-consent rule, and the "no key in the profile; the key is
   `DAYFLOW_ANALYSIS_API_KEY` in the host credential store (or the environment)"
   statement.
5. `docs/PANEL.md`: the endpoint route contract (GET/POST shapes, status codes,
   test-before-save, clear/clear-key), the Settings card, and the new route
   count.
6. `docs/ARCHITECTURE.md`: the direct adapter beside the host adapter, the
   analyser selection, the credential seam (no new dependency), the route
   inventory, and the new file count.
7. `docs/PROVIDERS.md`: the presets and coding-plan endpoints, the custom
   reseller path, the host-provider alternative (still supported), and the
   migration note from the reference project.
8. `docs/OWNER_DECISIONS.md` / `docs/DECISION_BRIEFS.md`: the recorded amendment
   — D2's option C is now owner-required as a plugin surface; the key-safety
   rule is preserved because the plugin still stores/echoes no key (the host
   credential seam does), and the earlier "do not build it" recommendation is
   superseded with the date.
9. `docs/REAL_WEEK.md`: the validation tree becomes **`v0.15.0`** and the Day
   1–7 table gains the endpoint checks (preset+key save, direct analysis call,
   host fallback after clearing).
10. `docs/CUTOVER_REHEARSAL.md`: the real-profile row's tree/gate wording.
11. `docs/PUBLISH_PLAN.md`: the candidate becomes **`0.15.0`** with **P1**/**P2**
    still the missing preconditions; the publish stays a separate step.
12. The cut itself: annotated **`v0.15.0`**, the 29th tag and GitHub Release
    **Latest**, the trail at **29 tags / 29 releases**, CI green on `main` and on
    the tag, the measured test/route/schema/command-tool-skill counts,
    `typecheck`, `build`, and `check:package` green — **satisfied**: release
    commit `524de10`, tag object `d81cb6259c9612268808adb03fdc8ed5c34a0af4`,
    **938/938** tests, **29 / 31** routes, schema **v10**, **5 / 23 / 8**.
13. [`ROADMAP.md`](ROADMAP.md) §0.15.x: the status paragraph, the line table,
    and the forward arithmetic are updated from "planned" to the cut record; the
    real week and `v1.0.0` (30th; 31st with a blocking `v0.15.1`, the 30th) stay
    as planned until the week runs — **satisfied by this release revision**.

## 12. Revision record

- **2026-12-03 — release revision: `v0.15.0` is cut, the 29th tag and GitHub
  Release Latest.** Package **0.15.0**, release commit **`524de10`**
  (`chore(release): 0.15.0`), annotated tag **`v0.15.0`** (tag object
  **`d81cb6259c9612268808adb03fdc8ed5c34a0af4`**), GitHub Release **Latest**;
  trail **29 tags / 29 GitHub Releases**, `v0.14.0` (28th) the previous tag.
  The implementation commit is **`dad6810`** (`feat(analysis): call a chosen
  OpenAI-compatible endpoint with a stored API key`): the direct analyser, the
  endpoint config/credential/probe layers, the one `GET`/`POST
  /api/dayflow/analysis/endpoint` route, the analyser selection with its
  explicit host fallback, the additive status/settings fields, and the Settings
  card. The tagged tree measures **938/938** tests (853 at `v0.14.0`), **29**
  unique panel paths / **31** method entries (14 `GET` + 17 `POST`), schema
  **v10**, and **5 / 23 / 8** commands/tools/skills; `typecheck`, `build`, and
  `check:package` are green, CI is green on `main` and on the tag, the tree is
  clean, and npm still answers **404**. The owner's real week now runs on the
  tagged `v0.15.0` tree, and **`v1.0.0` is planned as the 30th tag** (**31st**
  with a blocking `v0.15.1`, the 30th); **no future tag is pre-written.** The
  earlier planning revision below is kept as the record of what was planned
  before the implementation.
- **2026-12-03 — initial planning revision (no implementation claimed, no cut,
  no release hash).** The owner's requirement opens the **`0.15.x` line**: a
  direct OpenAI-compatible analysis endpoint with supplier/reseller presets
  (DeepSeek, 智谱 GLM, Kimi, OpenRouter, custom), `analysis.endpoint`
  (`baseUrl`/`model`/`label`, three new keys) written through the config editor,
  the API key under the credential reference `DAYFLOW_ANALYSIS_API_KEY`
  (store/mask/resolve through the host credential seam; never in the profile,
  journal, logs, or panel bundle), a direct analyser beside the shipped host
  adapter, a `GET`/`POST /api/dayflow/analysis/endpoint` route (28/29 → **29/31**;
  the brief's "29/30" reconciled in §6), test-before-save, the explicit fallback
  to the profile's provider/model pair, the consent/locality/URL rules, the
  worker/command/automation wiring, and the Settings card. The migration map
  from `dsh-paper-reader` is §1.4. The line is planned as **`v0.15.0`, the 29th
  tag**; the real week moves to the tagged `v0.15.0` tree (the `v0.14.0`
  assignment superseded; no validated day is claimed lost); **`v1.0.0` is planned
  as the 30th tag**, or the **31st** with a blocking **`v0.15.1`** (the 30th);
  the npm candidate becomes `0.15.0` at the cut, **P1**/**P2** still missing and
  npm still **404**. This revision **amends** the recorded D2 option-C
  recommendation (now owner-required as a plugin surface) while **preserving**
  the key-safety rule in substance (the host owns the key; the plugin never
  stores, reads, or echoes it outside the seam). Nothing on this line was
  implemented, tagged, released, or published at that revision, and no future
  tag was pre-written. **Superseded on 2026-12-03 by the release revision
  above:** the line is implemented (`dad6810`) and cut as `v0.15.0`, the 29th
  tag and GitHub Release Latest.**
