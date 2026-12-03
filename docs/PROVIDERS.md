# Providers and models for cloud analysis

[← Back to README](../README.md)

> **Status:** the DSH provider facts below were checked against the installed
> **DeepSeek Harness Desktop 0.2.2-rc.5** on **2026-11-27**. The shipped tree is
> the tagged **`v0.14.0`** (2026-12-01, the 28th tag): **28** unique panel paths
> / **29** method entries (13 `GET` + 16 `POST`), **853/853** tests, owned
> schema **v10**, and every analysis call routed through a host provider route.
> The **`0.15.0` line, cut as `v0.15.0` (29th tag; release round)**, adds a **direct
> OpenAI-compatible analysis endpoint** — supplier/reseller presets plus an API
> key kept in the host credential seam — so cloud analysis can skip the host
> provider route entirely; the line is documented in
> [§5](#5-the-direct-openai-compatible-endpoint-0150-in-progress-not-tagged),
> measures **29 / 31** routes and **938/938** tests, and keeps the host route as
> the documented fallback. The owner answered **D1 = cloud**, **D7 = yes**, and
> partially answered **D2** (several custom models, DeepSeek first; the 0.10.0
> named list [§4.3](#43-the-named-model-list-0100-in-progress-not-tagged), and
> now one direct endpoint with its own model). Image admission (**D11**) is
> still undecided, so every shipped analysis call — host or direct — is
> **text-only**. The owner's answers and the safe defaults are in
> [`OWNER_DECISIONS.md`](OWNER_DECISIONS.md); the plugin's own configuration
> keys are in [`CONFIGURATION.md`](CONFIGURATION.md).

This page is the missing half of the cloud setup: `CONFIGURATION.md` says which
`analysis` keys to set, and this page says how the DSH host gets the provider
and model those keys name, where the credential lives, and what a cloud call
actually sends.

The DSH facts below were read from the installed app bundle
(`/Applications/DeepSeek Harness.app/Contents/Resources/app.asar/dsh/`), not
from memory. The source files are listed in [§9](#9-last-checked-version-date-and-paths).

## 1. What "cloud analysis" sends, and what it does not

The plugin makes model calls in two places. Both use the same `analysis.consent`
switch and the same explicit effective call target — the legacy
`analysis.provider`/`analysis.model`, the entry a non-empty `analysis.models`
list makes active
([§4.3](#43-the-named-model-list-0100-in-progress-not-tagged)), or a complete
direct endpoint ([§5](#5-the-direct-openai-compatible-endpoint-0150-in-progress-not-tagged))
— but through two gates: frame analysis additionally requires capture enabled,
the capture loop unpaused, and — under `consent: local` — a provider on the
local allowlist (or a loopback endpoint); the scheduled closes read rows
already on disk and need only the analysis switch, the consent value, and the
explicit call target (though the scheduler itself mounts with the same
capture-and-analysis stack).

| Call | When it runs | What the text prompt contains |
| --- | --- | --- |
| **Window analysis** (one call per window) | the analysis worker, every `analysis.intervalMinutes` (default 5), over the frames the plugin's own capture engine recorded | the Dayflow day key, the window's start and end, the frame count, up to `analysis.framesPerWindow` representative frames (default 3, max 5) — each with its capture instant, frontmost app name and bundle id, window title (cut to 200 characters) and content hash — and the owned category names the answer may choose from. The user message is capped at 2000 characters. |
| **Day close** (two calls) | `automation.dailyAt`, default `04:00` local | the daily-brief call: day key, tracked entry count and minutes, then one line per activity (clock range, duration, title, category, app names). The insights call: the same activity lines plus the active long-task list (task id, title, categories, apps) used for session matching. |
| **Week close** (one call) | `automation.weeklyOn`, default `monday` | the Monday-anchored week range, entry/minute totals, category totals in minutes, and the week's activities grouped by day (same fields as the daily lines). The weekly memory lint that runs beside it is **local only** and makes no model call. |

The exact prompt builders are `src/analyse/prompt.ts` (window analysis),
`src/briefs/daily.ts`, `src/automation/insights.ts` and `src/briefs/weekly.ts`
(automation). Every prompt declares the screen-derived text as **data, not
instructions**, answers are validated as one strict JSON object, and the
analysis model gets no tools — a hostile window title can be described but not
obeyed.

**Not sent, by design:**

- no screen pixels, no image bytes, no frame files or their paths — neither
  analysis adapter builds an image content block (`src/analyse/host.ts` on the
  host route, `src/analyse/direct.ts` on the 0.15 direct endpoint), and the
  pipeline's prompt carries metadata only;
- no SQLite database or journal file, and no journal-entry notes, reflections,
  or memory-claim bodies;
- no chat history, session log, tool output, or API key material;
- no local allowlist or other configuration values beyond the category names.

One limit on that disclosure: the metadata is what the capture provider
reported — app identity, window title, hash — not a page's or document's
contents beyond what the window title exposes. A paused capture or a
`capture.pauseApps` match is never captured at all, but no window-level rule
can tell what is inside a browser tab or a document.

What the provider itself does with a request (logging, retention, training) is
the provider's own policy; this plugin and DSH cannot make that promise for it.
The one privacy claim the plugin does make is enforced locally: with
`analysis.consent: none` — the shipped default — no model call is made, and
with `cloud` the metadata above may leave the Mac.

## 2. Add a DeepSeek provider in the host profile

### 2.1 Where the provider is configured

DSH's provider settings — routes, endpoints, model catalogs, and credential
references — come from the **profile's patch layer**; the shipped composition
supplies the adapters only:

- Desktop: `$DSH_HOME/profiles/desktop/cordis.patch.yml`
- `dsh web`: `$DSH_HOME/profiles/web/cordis.patch.yml`
- another profile: `$DSH_HOME/profiles/<profile>/cordis.patch.yml`

`$DSH_HOME` defaults to `~/.dsh`. Do **not** edit the profile's `cordis.yml`
(it is an intentionally empty root; its own comment says to edit the patch
file). The DSH **Settings → Models** page writes the same document, so using
the page and hand-editing the YAML are two ways to say the same thing; the page
covers the common fields, and the YAML covers everything else.

The installed 0.2.2-rc.5 base composition mounts these two provider entries (a
third, the signed-in `deepseek-account` route, is not used by this guide):

| Entry | Adapter | Route(s) it registers | Use it for |
| --- | --- | --- | --- |
| `llm-pi-ai` | `@deepseek-ai/dsh-llm-pi-ai` | one route per key under `config.providers` | several providers, relays, gateways; the DeepSeek route named `deepseek` comes from pi-ai's installed catalog |
| `llm-deepseek` | `@deepseek-ai/dsh-llm-deepseek-api-key` | `deepseek-official` | DeepSeek's official Messages endpoint with the smallest setup (the **DeepSeek** card on the Models page) |

The two adapters coexist because their route names differ. A route name must be
unique across adapters: registering `deepseek-official` elsewhere fails with
`DUPLICATE_ADAPTER`, and registering a route another adapter already owns fails
plugin loading.

### 2.2 Minimal YAML for the `deepseek` pi-ai route

pi-ai's installed catalog already describes DeepSeek: route id `deepseek`,
OpenAI-completions protocol, endpoint `https://api.deepseek.com`, environment
reference `DEEPSEEK_API_KEY`, and two models. The whole minimal addition is a
route that names the credential reference:

```yaml
# $DSH_HOME/profiles/desktop/cordis.patch.yml
- id: llm-pi-ai
  name: "@deepseek-ai/dsh-llm-pi-ai"
  config:
    providers:
      deepseek:
        displayName: DeepSeek
        apiKeyEnv: DEEPSEEK_API_KEY
```

`apiKeyEnv` is a **credential reference name, never a key value**: DSH resolves
it per request through its credential seam (see [§3](#3-credentials)). The
catalog supplies the endpoint, the protocol, the model list, context windows,
output caps and reasoning levels; a route that deviates from the catalog can
add `api`, `baseURL`, `models`, `compat`, and the other fields DSH accepts.

> **Merge, do not replace.** A profile row overrides the entry's **complete**
> config. If your profile already declares `llm-pi-ai.providers` (this Mac's
> Desktop profile does), add the `deepseek` key inside the existing `providers`
> map and keep every other provider — a new row carrying only `deepseek` would
> drop the routes already there. On a profile with no `llm-pi-ai` entry, the
> row above is the whole addition.

### 2.3 An explicit `models` list, including input modalities

The two models the installed pi-ai catalog carries for `deepseek` are
`deepseek-flash` (DeepSeek V4.1 Flash, text and image input, 1,000,000-token
context, 384,000-token output cap) and `deepseek-v4-pro` (DeepSeek V4 Pro,
text-only, the same capacities). Writing a `models` list **replaces the route's
catalog wholesale**, and each unset field defaults from the installed model
with the same id, so this form narrows the route to the same two models while
spelling out their modalities:

```yaml
- id: llm-pi-ai
  name: "@deepseek-ai/dsh-llm-pi-ai"
  config:
    providers:
      deepseek:
        displayName: DeepSeek
        apiKeyEnv: DEEPSEEK_API_KEY
        models:
          - id: deepseek-flash
            name: DeepSeek V4.1 Flash
            input: [text, image]
          - id: deepseek-v4-pro
            name: DeepSeek V4 Pro
            input: [text]
```

- `input` is per model and accepts `text` and `image`; an omitted list inherits
  the installed catalog's entry, then the route's `defaultInput` (default
  `[text]`). A route can set `defaultInput: [text, image]` once instead of on
  every model. `input` states a claim about the endpoint — DSH does not verify
  it, and a gateway that does not serve images rejects the request.
- `reasoningEfforts` is optional and inherits the catalog's levels. Each key is
  a level the picker offers and its value is the spelling sent on the wire;
  `off:` is allowed empty.
- Model **ids are the provider's**, not this page's. A relay, a newer endpoint,
  or an older catalog may use different ids (for example `deepseek-chat` /
  `deepseek-reasoner`); confirm them against the provider's model listing or
  the Models page's **Fetch available models**, and adjust the list. An id the
  catalog does not describe needs its capacities (`contextWindow`,
  `maxTokens`) at minimum.
- To correct **one** installed-catalog model without replacing the whole list,
  use `modelOverrides` keyed by model id instead of a `models` list; setting
  both on one catalog route is refused.

> **Not the plugin's `analysis.models`.** This host-side `models` list is the
> route's own model catalog — what the DSH route offers to any surface. The
> plugin's `analysis.models` is a different list: it selects which host
> provider/model pair cloud analysis calls
> ([§4.3](#43-the-named-model-list-0100-in-progress-not-tagged)). A model
> declared here can be named by the plugin list, but the two lists are separate
> settings in different files (host profile vs plugin row).

### 2.4 A route pi-ai does not ship

For a gateway, relay, company endpoint, or self-hosted server that pi-ai has no
catalog entry for, the route must state the protocol, endpoint, and a non-empty
model list. An unserviceable profile is refused where it is written:

```yaml
- id: llm-pi-ai
  name: "@deepseek-ai/dsh-llm-pi-ai"
  config:
    providers:
      acme-deepseek:
        displayName: Acme DeepSeek
        apiKeyEnv: ACME_DEEPSEEK_API_KEY
        api: openai-completions        # or openai-responses / anthropic-messages / google-generative-ai
        baseURL: https://gateway.example/v1
        models:
          - id: <model-id-from-the-gateway>
            name: <display name>
            input: [text]
```

The four protocol values are the ones the Models page's **API protocol** picker
offers; a gateway that speaks two protocols needs two routes. Common gateway
translation needs are two `compat` switches —
`supportsDeveloperRole: false` and `maxTokensField: max_tokens` — and
`compat.thinkingFormat: deepseek` for a DeepSeek model behind an
OpenAI-compatible endpoint that keeps thinking unless told not to.

### 2.5 The DeepSeek card path (no YAML)

For DeepSeek only, the shortest path is **Settings → Models → DeepSeek**: enter
the API key and save. That writes `llm-deepseek` config and stores the key, and
exposes the official route **`deepseek-official`**, which passes model ids
through to the wire and, while uncustomized, follows DeepSeek's published model
listing. Its built-in defaults are `deepseek-flash` (text and image) and
`deepseek-v4-pro` (text-only), and its `apiKeyEnv` defaults to
`DEEPSEEK_API_KEY`.

The two routes also treat unknown model ids differently: `deepseek-official`
passes a model id through to the wire (so a newly published id can be used
before the catalog knows it), while the pi-ai route refuses a model it does not
describe with `UNKNOWN_MODEL` before any network I/O unless the route's
`models` list declares it.

Choose between the two routes deliberately:

| | `deepseek-official` | `deepseek` (pi-ai) |
| --- | --- | --- |
| Adapter | `dsh-llm-deepseek-api-key` | `dsh-llm-pi-ai` |
| Protocol | DeepSeek Messages (`https://api.deepseek.com/anthropic`) | OpenAI Chat Completions (`https://api.deepseek.com`) |
| Setup | Models page card, or `llm-deepseek` config | a `providers` route, as above |
| Model list | built-in two, then DeepSeek's published listing | pi-ai's installed catalog, replaceable with `models` |
| Unknown model id | passed through to the wire | `UNKNOWN_MODEL` unless declared |
| Good for | one provider, least configuration | several providers or gateways in one profile |

### 2.6 Apply and verify the host route

A provider or model change needs **no restart** in the normal case: DSH re-reads
the profile and the adapters resolve the current settings on the next request
(the installed user guide says model changes take effect on the next request
without restarting the server; a profile edit is re-read the same way). If a
newly added route does not appear, restart the Desktop app — that is the
fallback when HMR is disabled or a saved candidate was rejected.

Verify at the host level:

1. **Settings → Models** lists the provider card/the route's models.
2. The composer's model picker offers `deepseek-flash` / `deepseek-v4-pro`
   (selecting one also makes it the default for new sessions).
3. Optionally pin the harness's own default for fresh agents — this is
   **separate from the plugin's analysis selection**:

```yaml
- id: agent-default-model
  name: "@deepseek-ai/dsh-agent-default-model"
  config:
    provider: deepseek          # a registered route name, not a display name
    model: deepseek-flash       # a model id on that route
    # reasoningEffort: high     # optional; omitted removes the field
```

`agent-default-model` answers "which model does a freshly created agent start
on?". The plugin never reads it: `analysis.provider`/`analysis.model` must be
set explicitly — the legacy pair, or an active `analysis.models` entry
([§4.2](#42-selecting-the-pair-the-plugin-uses),
[§4.3](#43-the-named-model-list-0100-in-progress-not-tagged)) — so changing this
page's default does **not** turn analysis on.

## 3. Credentials

### 3.1 `apiKeyEnv` is a reference, not a secret

`apiKeyEnv: DEEPSEEK_API_KEY` names a **credential reference**; the value is
resolved per request through the harness credential seam, so no secret enters
the profile file:

- a reference that resolves to nothing fails the request with
  `MISSING_CREDENTIAL`;
- a malformed stored value fails with `INVALID_CREDENTIAL`;
- omitting `apiKeyEnv` leaves a route configured-but-keyless, which for an
  installed catalog route defers to pi-ai's provider-native ambient discovery —
  an OpenAI-compatible local server still needs a placeholder credential or an
  `Authorization` header.

The installed credential store is `@deepseek-ai/dsh-credentials-local`, a
private YAML document at **`$DSH_HOME/.credentials.yaml`**. Lookup order is
fixed, first hit wins:

| Place | How it is set | Notes |
| --- | --- | --- |
| the stored file (`refs:`) | **Settings → Models** saves a key here, or `ctx.credentials.set` | wins over everything; a save takes effect for the next request; the UI shows only a masked descriptor |
| the environment DSH was launched in | e.g. `DEEPSEEK_API_KEY=… dsh` | a **snapshot at launch** — a variable exported after DSH started is not seen |
| the project's `.env` | `<invocation cwd>/.env` | fallback |
| the harness-home `.env` | `$DSH_HOME/.env` | fallback; the practical file-based option for the Desktop app |

On the Desktop app, the launching environment is the Dock/Finder environment,
so a shell export in a separate terminal is not a reliable way to feed the key:
use the Models page, or put `DEEPSEEK_API_KEY=…` in `$DSH_HOME/.env` and restart
the app. `refs:` maps the reference name to its value; adding or removing a key
there changes the next resolution, and removing it reveals the lower layer
again rather than blanking it.

### 3.2 `apiKeyEnv` vs a credentials **record**

The credentials store has two spaces, and providers use them for different
things:

- `refs:` — flat `NAME: value` entries for API keys, addressed by the
  `apiKeyEnv` reference. This is what the Models page and the minimal DeepSeek
  example use.
- `records:` — per-plugin credentials addressed as `<owner>/<id>`. Model
  sign-in flows write `llm-pi-ai/<provider-id>` records (an OAuth grant or an
  interactive key), refreshed under the store's lock and removed on sign-out.
  A **hand-declared** route id must be a lowercase hyphenated identifier to be
  sign-in-able; a catalog route can also be signed in this way, while an
  `apiKeyEnv` route needs no record at all. Plugin code stores a secret it
  owns with `ctx.credentials.modifyRecord()` rather than in configuration;
  the installed credential-store reference owns the record grammar and the
  cross-process lock.

For this plugin the distinction is simple: **the plugin stores no credential
file of its own**. On the shipped host path it passes the configured
provider/model strings to the host's `ctx.llm.stream` and never touches the
key; authentication belongs entirely to the DSH route. On the `0.15.0` line
(cut as the 29th tag) it gains **one** credential it manages through the
host's own seam: the direct analysis endpoint's key under the fixed reference
`DAYFLOW_ANALYSIS_API_KEY` ([§5.3](#53-the-api-key-one-credential-reference-never-in-the-profile)).
Even there the plugin is not the store — it calls `ctx.credentials`
(`describe` for display, `set`/`unset` for writes, `resolve` per call) and never
writes the value to the profile, the journal, a log line, or the panel bundle.
It still reads no `apiKeyEnv` reference, no `.credentials.yaml` record, and no
provider key from the environment itself (it does read non-secret settings such
as `DSH_HOME` and `DAYFLOW_DB`, documented in
[`CONFIGURATION.md`](CONFIGURATION.md)).

### 3.3 Rotation and exposure

- **Rotate a key you believe was exposed.** A key pasted into a chat, an
  issue, a commit, a log, or a screenshot should be rotated at the provider
  console; do not try to scrub every copy. After rotating, save the new value in
  **Settings → Models** (or update `$DSH_HOME/.env`) so the next request uses it.
- **Never commit** `$DSH_HOME/.credentials.yaml` or a profile patch containing
  a literal key. A profile patch may safely contain only the reference name,
  such as `apiKeyEnv: DEEPSEEK_API_KEY`; this repository contains no key and
  must not gain one.
- The credentials file is created owner-readable only, and on POSIX DSH refuses
  a file other users can read. That is not a boundary against the agent: the
  agent's tool processes run as the same OS user and can read the file, which
  is why `apiKeyEnv` references (not inlined values) are the right way to
  configure a route.
- To stop using a stored key, remove it deliberately: deleting the `refs:`
  entry falls back to the launch environment, and if that has the variable the
  key becomes active again.

## 4. Multiple providers and models

### 4.1 Several providers in one profile

One `llm-pi-ai` entry holds every pi-ai route; add keys under the same
`providers` map (again, preserve the existing ones):

```yaml
- id: llm-pi-ai
  name: "@deepseek-ai/dsh-llm-pi-ai"
  config:
    providers:
      deepseek:
        displayName: DeepSeek
        apiKeyEnv: DEEPSEEK_API_KEY
        models:
          - id: deepseek-flash
            input: [text, image]
          - id: deepseek-v4-pro
            input: [text]
      acme-deepseek:
        displayName: Acme DeepSeek
        apiKeyEnv: ACME_DEEPSEEK_API_KEY
        api: openai-completions
        baseURL: https://gateway.example/v1
        models:
          - id: <model-id-from-the-gateway>
            input: [text]
```

Each key is its own route with its own credential reference, endpoint, and
catalog; `deepseek-official` from the other adapter can be mounted at the same
time. Profiles resolve the current provider settings per request, and a route
set change updates registration atomically, keeping the previous routes if
another adapter owns a requested name.

### 4.2 Selecting the pair the plugin uses

The plugin makes **one active call target per call**. With no direct endpoint
configured, the legacy shape passes `analysis.provider` and `analysis.model` to
the host stream and blocks analysis with `provider-unset` / `model-unset` until
both are set; in the named-list shape the active entry's `provider`/`model` are
that pair instead
([§4.3](#43-the-named-model-list-0100-in-progress-not-tagged)). A complete
direct endpoint outranks both and names its own base URL and model
([§5](#5-the-direct-openai-compatible-endpoint-0150-in-progress-not-tagged)).
Either way there is no implicit agent default and no provider discovery inside
the plugin. The selection is independent of `agent-default-model` and of the
composer's selection.

```yaml
- id: dayflow
  config:
    capture:
      enabled: true                  # off by default: analysis needs frames
    analysis:
      enabled: true                  # default true
      consent: cloud                 # default none; cloud is the owner's D1 answer
      provider: deepseek             # a registered route name
      model: deepseek-flash          # a model id on that route
```

This block goes in the **plugin's own row** (`- id: dayflow`, the id the bundle
inserts), in the same profile patch as the provider route — it is not part of
the `llm-pi-ai` entry. `capture.enabled` is shown because frame analysis needs
frames, and the shipped default is `false`. Merge these keys into the row that
already configures the plugin instead of replacing its other fields: like any
Cordis config override, the row supplies the entry's complete config, and only
the plugin's own defaults fill whatever is left out.

Rules of thumb:

- use the **route name** (`deepseek`, `deepseek-official`, `acme-deepseek`),
  never a display name;
- use a **model id**, never a display name; the composer's picker only offers
  catalog entries, so an id that only the wire endpoint knows has to be named
  in config (and the pi-ai route refuses it unless the route declares it);
- `analysis.model` is a **model id** in the legacy shape; only when
  `analysis.models` is non-empty does it name an entry `id`
  ([§4.3](#43-the-named-model-list-0100-in-progress-not-tagged));
- changing the strings takes effect when the profile reloads the plugin; the
  worker then re-evaluates the consent gate on its next tick.

The plugin does not check the pair against the host's catalog when it loads:
an unknown route or model passes configuration validation and shows up as a
**failed** window at call time (`UNKNOWN_MODEL`), not as a plugin start error.
The same holds for a named-list entry's ids — they are validated for shape at
load, not against the host catalog.

### 4.3 The named model list (0.10.0, in progress, not tagged)

The owner asked for several custom models with DeepSeek first; the 0.10.0 line
answers that with **option A, a named model list** — a configuration shape, not
a new call path. `analysis.models` is an optional array of 1–8 entries, each
naming a **host-registered** route and a model id on it:

```yaml
- id: dayflow
  config:
    capture:
      enabled: true                  # off by default: frame analysis needs frames
    analysis:
      enabled: true                  # default true
      consent: cloud                 # explicit; the default is still none
      models:
        - id: flash                  # the selector id analysis.model names
          provider: deepseek         # a registered route name in the host profile
          model: deepseek-flash      # a model id on that route
          label: DeepSeek V4.1 Flash # optional; shown in the panel
        - id: pro
          provider: deepseek
          model: deepseek-v4-pro
          label: DeepSeek V4 Pro
      model: flash                   # optional; empty selects the first entry
      # provider: ''                 # must stay empty with a non-empty list
```

Selection semantics (the rule the tests pin):

- `analysis.models` **absent or `[]`** → the legacy single pair: the trimmed
  `analysis.provider`/`analysis.model` are the call pair exactly as before,
  with the same `provider-unset`/`model-unset` blocks and no implicit default.
- **1–8 entries** → the **active entry** is the call pair. `analysis.model`
  names an entry **`id`**, trimmed and case-insensitive; empty selects the
  **first entry in written order**. A non-empty selector matching no entry id
  is a load-time `invalid_input` that names the unknown id and the known ids —
  not a silent fallback to another model.
- With a non-empty list, **`analysis.provider` must be empty**: each entry
  carries its own provider, and a non-empty provider is a load-time
  `invalid_input` telling you to remove the legacy field.
- Each entry requires a non-empty `id` (trimmed, unique case-insensitively,
  at most 64 characters), a non-empty `provider`, and a non-empty `model`;
  `label` is optional, trimmed, and at most 80 characters. A blank field, a
  duplicate id, or a list outside 1–8 entries is a load-time `invalid_input`
  that names the offending field and entry.
- The effective pair is resolved once and feeds **every** analysis call — the
  frame analyser, the scheduled day/week closes, and the briefs pass — so the
  consent gates, the ledger, and the blocked reasons are unchanged. Under
  `consent: local` the **active entry's** provider must be on
  `analysis.localProviders` for frame analysis, exactly as the single pair is
  today.
- `GET /api/dayflow/analysis/status` reports the active pair as **one additive
  `model` summary** — `{ id?, provider, model, label? }` — present only when a
  complete pair is configured. `id` and `label` appear only in the named-list
  shape (`label` only when the profile wrote one), so the legacy pair's summary
  is just `provider`/`model` and a 0.9.2 payload without the field still
  parses. The panel's analysis line shows the label (or `provider/model`) behind
  the consent word, read-only ([§7.1](#71-the-plugins-own-status)).

Switching models is then one line (`analysis.model: pro`); adding an entry is
one list item. The shipped default profile is unchanged — no list, an empty
pair, `consent: none` — so nothing calls a model until a profile opts in.
**Not in 0.10.0:** per-call fallback to the next entry
(**option B**) and a per-entry custom `baseURL` (**option C**) — both wait on
D2's form. The `0.15.0` line answers the endpoint need separately with
`analysis.endpoint` ([§5](#5-the-direct-openai-compatible-endpoint-0150-in-progress-not-tagged)):
one plugin-owned direct endpoint whose key lives in the host credential seam,
not option C's per-entry `baseURL` in the host provider profile. A named entry
is not image admission: pixels stay out while **D11** is open
([§6](#6-vision-models-and-d11)).

## 5. The direct OpenAI-compatible endpoint (0.15.0, cut as the 29th tag)

The host-provider path above is one way to get a model; it is not the only one.
The **`0.15.0` line** adds a second **analyser** that calls an
**OpenAI-compatible endpoint directly** — the owner's supplier/reseller
presets (DeepSeek, 智谱 GLM, Kimi, OpenRouter, or any custom compatible
endpoint), its own base URL and model id, and its own API key — so cloud
analysis no longer requires a matching DSH provider route in the profile. The
line is **cut as `v0.15.0` (29th tag; release round)**: it measures **29 / 31** panel
routes and **938/938** tests, and nothing on it is released or published.

**What is the same.** The analysis pipeline, prompt, answer validation, budgets,
dedupe, retry policy, and the consent gate are unchanged; the direct endpoint is
just another implementation of the one model seam (`AnalysisLlmStream`). Both
paths send the **same screen-derived text** — the frontmost app, window title,
frame hash, and the category names — and neither sends a pixel, a frame path, a
clip, or an attachment. **D11 stays open.**

**What is different.**

| | Host provider route (shipped) | Direct endpoint (0.15.0, shipped) |
| --- | --- | --- |
| Where the call is configured | the profile's provider entries (`llm-pi-ai`, `llm-deepseek`, …) — Settings → Models or YAML ([§2](#2-add-a-deepseek-provider-in-the-host-profile)) | Settings → Analysis → **Provider endpoint** (or the `analysis.endpoint` block) |
| Who makes the HTTP request | DSH (`ctx.llm.stream()`), with the route's adapter, retries, and stream handling | the plugin (`src/analyse/direct.ts`): one `POST {baseUrl}/chat/completions` per attempt |
| What the profile names | a route id plus a model id on that route (`analysis.provider`/`model`, or a named list entry) | a base URL plus a model id (`analysis.endpoint.baseUrl`/`model`) — no route id |
| The key | the route's `apiKeyEnv` reference, resolved by DSH's provider adapter | the fixed credential reference `DAYFLOW_ANALYSIS_API_KEY`, resolved by the plugin per call through the host credential seam ([§5.3](#53-the-api-key-one-credential-reference-never-in-the-profile)) |
| Streaming | whatever the host adapter does | **non-streaming** — one completed response per window |
| Fallback | it **is** the fallback | clearing it returns analysis to the host pair ([§5.7](#57-the-fallback-and-why-it-is-never-silent)) |

**Precedence:** a complete direct endpoint **outranks** the named
`analysis.models` list, which outranks the legacy `provider`/`model` pair. The
endpoint does not edit or clear the fallback fields; it lies on top, so clearing
it exposes whatever pair the profile already has. A profile that never writes
`analysis.endpoint` resolves and behaves byte-identically to `v0.14.0`.

### 5.1 The three configuration keys

`analysis.endpoint` is optional and holds only three keys. The API key is
deliberately **not** one of them.

```yaml
- id: dayflow
  config:
    capture:
      enabled: true
    analysis:
      enabled: true
      consent: cloud                 # explicit; the default is still none
      endpoint:
        baseUrl: https://api.deepseek.com
        model: deepseek-flash
        label: DeepSeek              # optional display name, ≤ 80 chars
      # the host fallback underneath (still valid, still used when the endpoint is cleared)
      # provider: deepseek
      # model: deepseek-flash
```

| Key | Type / bound | Meaning |
| --- | --- | --- |
| `analysis.endpoint.baseUrl` | string, an absolute `http(s)` URL with a host; no username/password, no query, no fragment; trailing slashes trimmed | The OpenAI-compatible base URL. The call is `{baseUrl}/chat/completions`; a base URL that already ends in `/chat/completions` is used as-is. |
| `analysis.endpoint.model` | non-empty string | The model id the endpoint serves (for example `deepseek-flash`, `glm-5.3`, `k3`). Free text, so a newly released model needs no plugin release. |
| `analysis.endpoint.label` | optional string, **≤ 80** characters, trimmed; blank removes it | A display name (the preset name or a reseller label); shown in the panel and status line, never sent on the wire. |

Rules, all resolved once when the profile loads:

- **Complete or absent.** The endpoint exists only when **both** `baseUrl` and
  `model` are non-empty. A half-written block resolves to **no endpoint** and
  the shipped fallback applies; the panel's save path rejects a half pair with
  `400` instead of writing one, because a half-written endpoint cannot be
  called.
- **Malformed is an error, not a fallback.** A wrong type, a bad URL
  (`file:`, `ftp:`, a missing host, embedded credentials, a query or fragment),
  an over-long label, or an unknown key under `analysis.endpoint` refuses the
  profile at load with `invalid_input`. Silently ignoring a typo in a URL would
  be worse than refusing to start.
- **The schema is a passthrough.** Like `analysis.models`, the block is carried
  as `z.any()` and validated in `resolveConfig`, so a pre-0.15 profile does not
  gain an empty `endpoint: {}` node and the resolved legacy shape stays
  byte-identical.
- **Written through the panel, not by hand — both are the same data.** The
  endpoint route owns only this block and the credential; the shipped Settings
  route keeps every other analysis key, and both go through the host's config
  editor into the plugin's row ([§5.3](#53-the-api-key-one-credential-reference-never-in-the-profile)).
  The Settings snapshot carries an additive read-only `endpoint` summary
  (`baseUrl`, `model`, optional `label`); the key never rides in it.
- **The endpoint is a cloud destination.** Under `analysis.consent: cloud` it
  is exactly as authorised as the host provider would be; `none` blocks every
  call; `local` accepts only a loopback endpoint ([§5.6](#56-consent-locality-and-url-rules)).

### 5.2 Presets

The panel's card offers five presets. Selecting one fills the base URL and seeds
the model suggestions (the model field stays free text, so any id the endpoint
serves is accepted); choosing **custom** keeps a hand-typed URL and model.
Switching to a preset never overwrites a model the user already typed when it
is one of that preset's suggestions, and the presets target **coding-plan**
endpoints — a pay-as-you-go key usually belongs on **custom**.

| Preset | Base URL | Suggested models (not exhaustive) |
| --- | --- | --- |
| 自定义 / Custom (OpenAI-compatible) | — (the user fills any compatible base URL) | — |
| DeepSeek | `https://api.deepseek.com` | `deepseek-v4-pro`, `deepseek-flash` |
| 智谱 GLM / Zhipu GLM | `https://open.bigmodel.cn/api/coding/paas/v4` | `glm-5.3-flash`, `glm-5.3`, `glm-4.6` |
| Kimi | `https://api.kimi.com/coding/v1` | `k3` |
| OpenRouter | `https://openrouter.ai/api/v1` | `deepseek/deepseek-chat`, `moonshotai/kimi-k2`, `z-ai/glm-4.6` |

Reopening the card maps a saved base URL back to its preset; an unknown URL
opens as **custom** instead of claiming a preset it is not. The preset table is
the owner's reference project's list (`dsh-paper-reader`), migrated with
OpenRouter added; only the behaviour and the URLs migrate — the reference
project's file-based secret store does not.

### 5.3 The API key: one credential reference, never in the profile

The key is stored and read through the **host credential seam** under one fixed
reference:

```
DAYFLOW_ANALYSIS_API_KEY
```

- **The profile carries no secret.** `analysis.endpoint` holds only
  `baseUrl`/`model`/`label`; the key is written with
  `ctx.credentials.set(...)` and removed with `ctx.credentials.unset(...)`.
  The plugin creates no credential file, sets no environment variable, and
  writes no profile secret.
- **The plugin never displays the key.** The endpoint `GET` calls
  `credentials.describe()` only — presence, source layer, writability, and an
  optional provider-supplied **masked** preview (for example `sk-…abcd`) — and
  never resolves the value for display. The password field is never prefilled,
  is cleared after a save and on unmount, and is not written to
  `localStorage`, a URL, a log line, or an error body.
- **Rotation takes effect on the next call.** The direct analyser resolves the
  key through the seam **once per call**, so a key replaced in the panel or by
  the host applies to the next analysis call without restarting the plugin.
- **A missing key fails loudly.** An endpoint saved without a key (or an
  unset/empty reference) makes the direct call fail **before any network I/O**
  with an actionable "save one in the panel (or set `DAYFLOW_ANALYSIS_API_KEY`)
  and retry" message; the endpoint read reports the credential unconfigured.
  It does **not** silently switch destinations.
- **Read-only credential providers are honoured.** When the host reports
  `writable: false`, the panel disables the card's writes, and a save that would
  store or clear a key answers `503` instead of pretending to persist it.
- **The reference is also an environment variable.** `DAYFLOW_ANALYSIS_API_KEY`
  is a name, so a host whose credential service resolves the ambient layer can
  be fed the key by exporting that variable; the plugin itself reads no
  environment secret and creates no file.
- **No new dependency.** `@deepseek-ai/dsh-credentials` is not a declared
  package of this plugin; the four members the endpoint path uses
  (`resolve`, `describe`, `set`, `unset`) are read structurally through
  `ctx.get('credentials')`, the same pattern the host `llm` seam uses. A host
  that does not mount the service simply has no direct endpoint: the endpoint
  reports unconfigured, a save answers `503`, and analysis uses the host
  adapter ([§5.7](#57-the-fallback-and-why-it-is-never-silent)).

**Redaction.** The probe and the direct adapter remove the exact key from any
quoted response body or `fetch` cause before they bound and return the message,
so a gateway that echoes the `Authorization` header cannot put the key into an
analysis job's `error` column, the panel, or a log line.

### 5.4 Test and save, and what a save writes

**Test before save** is the card's one write action. The route validates the
body, then sends a minimal probe with the **effective key** — the new key if the
form carried one, otherwise the stored key resolved server-side (never echoed) —
and persists **only after the probe passes**; a failed probe answers `400` with
a redacted detail and changes neither the key nor the profile. There is **no
skip-test flag**: a key or URL change is always probed.

The probe is one `POST {baseUrl}/chat/completions` with `{ model, messages:
[system "ping", user "ping"], max_tokens: 1, temperature: 0 }`, the bearer key,
a **15 s** timeout, and `redirect: 'error'`. Success requires a real chat
completion — a JSON body with a `choices` array — not merely a `2xx`, because
several compatible gateways answer `200` with an error envelope
(`{"code":…,"success":false}`) when the base path is wrong; a failure detail
names the likely fix (for example the 智谱 coding path). The probe is
user-triggered only and costs a token or two; no timer probes.

A save that changes both writes in one order: **the key first, then the
profile block** through the host's config editor. A profile-write failure therefore leaves an unused
credential rather than an endpoint that cannot authenticate. The answer is the
state the save left behind (`{saved: true, endpoint, credential}`); the profile
write restarts the plugin, so the panel must be reloaded before the new endpoint
is in use, exactly like the shipped settings save.

The panel also offers **Clear API key** (`clearKey: true` — removes only the
stored key; allowed without an endpoint) and **Use host default** (both endpoint
fields blank — removes `analysis.endpoint` so the profile's provider/model pair
or named list applies after the restart). Clearing the endpoint does not clear
the stored key; the unused credential stays inert until **Clear API key**.

### 5.5 What one direct analysis call sends

`POST {baseUrl}/chat/completions` with:

- `content-type: application/json`, `accept: application/json`,
  `authorization: Bearer <key>`;
- a body of `{ model, messages: [{ role: 'system', content }, { role: 'user',
  content }], temperature: 0 }`, plus `max_tokens` only when the profile set a
  ceiling — the same two prompt pieces the host adapter sends, so the endpoint
  sees the same text;
- **no streaming** (SSE is not implemented); the pipeline wants one answer and
  one usage record per window;
- the **shipped per-attempt timeout and retry policy** on top: one direct
  attempt fails after **60 s**, the wrapper retries up to its cap, and the final
  failure is classified `timeout` or `failed` in the job ledger;
- `redirect: 'error'`, so a validated URL cannot bounce the bearer key to
  another host.

The answer is `choices[0].message.content`, accepted as a plain string **or**
as an array of `{ type: 'text', text }` parts (several gateways answer the
structured form) and concatenated in order. `usage.prompt_tokens` /
`usage.completion_tokens` feed the day's token ledger exactly as the host
adapter's usage does, and the endpoint's reported `model` (when present) is
recorded as the usage model. A non-`2xx`, a non-JSON body, a body with no
`choices`, an empty answer, or an empty key is a classified failure with a
redacted, bounded detail.

The ledger records the bookkeeping provider string **`direct-endpoint`** for a
direct call (the pipeline needs one stable provider id); the panel's status line
names the endpoint's **label** (or its host) and model instead, so no fake
provider id leaks into the model summary.

### 5.6 Consent, locality, and URL rules

- **The endpoint is cloud.** `none` blocks analysis; `cloud` accepts any valid
  `http(s)` endpoint; **`local` accepts only a loopback endpoint** —
  `localhost`, `127.0.0.1`, or `::1` — and otherwise blocks with the new reason
  **`consent:endpoint-not-local`**. A LAN or tailnet address is remote from
  this machine's point of view. The same reason exists in the automation text
  gate, because the day/week closes call the same analyser.
- **Three enforcement points, one rule.** The locality check runs at profile
  load (a non-loopback endpoint under `local` refuses the profile), at the save
  route (refuses the write), and at the connection test (refuses the probe); the
  composition's analyser selector also refuses it defensively. A `local`
  profile can therefore never send a direct call off this machine.
- **URL rules (load, save, and probe):** only `http`/`https` with a host;
  every other scheme (`file:`, `data:`, `ftp:`, …) is refused; embedded
  `user:pass@` is refused (it would leak a secret through logs); query and
  fragment are refused (`{baseUrl}/chat/completions` would be ambiguous);
  trailing slashes are trimmed.
- **Text-only is unchanged.** The probe and the call carry the shipped prompt
  text only; no image, frame path, clip, or attachment enters either request.
  D11 is not reopened.

### 5.7 The fallback, and why it is never silent

The direct endpoint is a second analyser, not a replacement. The composition
picks **one** analyser per run for the worker, `/dayflow-analyze`, and the
scheduled closes:

- **direct** when `analysis.endpoint` is complete **and** the host mounts the
  credential service — the direct adapter with per-call key resolution;
- **host** (the shipped adapter, unchanged) when no endpoint is configured;
- **host with an explicit reason** when an endpoint is configured but cannot be
  used: `no-credentials` (the host does not mount the credential seam) or
  `local-consent-requires-localhost` (the defensive local mismatch that profile
  load already refuses). The fallback is surfaced in the analysis status
  summary (`source: 'host'` plus `endpointFallback`), so the panel can say why a
  configured endpoint is not in use instead of pretending direct mode is active.

Two consequences worth knowing:

- **Clearing the endpoint is the quiet path back.** Remove the block (or press
  **Use host default**) and analysis returns to the profile's provider/model
  pair, or its named list, after the restart. The stored key may remain, inert,
  until **Clear API key**.
- **An empty key is not a fallback.** It fails the direct call loudly; only an
  **unconfigured or unusable** endpoint falls back to the host pair. Routing
  screen metadata to a destination the user did not choose would be the wrong
  quiet behaviour.

### 5.8 Security notes for the endpoint

- **The URL surface is bounded:** scheme/host validation, no embedded
  credentials, no query or fragment, `redirect: 'error'` on the probe and the
  call, the probe bounded to 15 s and one token, and the call bounded by the
  shipped timeout/retry.
- **What is deliberately not added:** no private-range/IP-literal blocklist
  beyond the loopback rule, no DNS-rebinding pinning, and no proxy support —
  the URL is owner-authored in a local, browser-trusted panel. These are
  residual risks, not claimed protections; the loopback rule keeps `local`
  consent on this machine.
- **Cleartext `http` is accepted** because self-hosted gateways commonly use it;
  a remote cleartext endpoint would send the key unencrypted. The presets are
  all `https`, and an `https`-only-for-non-loopback rule would be a small,
  separate policy change.
- **Spend is bounded like the host path.** Direct calls share
  `analysis.maxCallsPerDay` and `analysis.dailyTokenBudget` through the same
  job ledger; the probe is one token and user-triggered; no timer probes.
- **The plugin is not the credential store.** The host owns the value,
  masking, rotation, and writability; the plugin only asks the seam to
  resolve/describe/set/unset the one reference, and never writes the key to the
  profile, journal, logs, panel bundle, or a route answer.

### 5.9 Setup and troubleshooting

1. Open **Settings → Analysis → Provider endpoint**.
2. Pick a preset (or **custom**), keep or adjust the model id, optionally set a
   label, and paste the API key.
3. Press **Test & save**. A failure is shown inline, key-redacted, and nothing
   is written; fix and retry.
4. The plugin restarts; reload the panel. The card should show the direct mode
   and the masked key. One `/dayflow-analyze` then exercises a real call.

| Symptom | Likely cause | Fix |
| --- | --- | --- |
| Test & save answers `400` with a connection detail | wrong key, wrong base path, wrong model id, timeout, or a `200` that is not a chat completion | read the redacted detail; check the preset's base URL (the 智谱 coding path is a common miss) and the model id |
| Test & save answers `400` "needs an API key" | saving an endpoint whose key field is blank and no key is stored | paste the key with the endpoint; it is stored after the probe passes |
| Card says the key is not set / analysis fails with the save-a-key message | endpoint saved without a key, or the credential was cleared | paste and save the key; a rotated key applies to the next call without a restart |
| Card is disabled, save answers `503` | this profile cannot store the endpoint or key (no credential service, config editor, or loader entry, or a read-only credential provider) | edit `analysis.endpoint` in the profile patch and export `DAYFLOW_ANALYSIS_API_KEY` (or use a host provider route) |
| Analysis line reports `consent:endpoint-not-local` | `analysis.consent: local` with a non-loopback endpoint | point the endpoint at `localhost`/`127.0.0.1`/`::1`, or use `cloud` |
| Analysis never uses the endpoint although it is saved | the status summary carries `endpointFallback: no-credentials` | the host does not mount the credential service; analysis falls back to the host pair — configure the host route ([§2](#2-add-a-deepseek-provider-in-the-host-profile)) or run a host that mounts the seam |
| Analysis uses the old provider/model | the endpoint was cleared (or is half-written) | check the card's mode line; re-save the endpoint |
| Dirty or wrong answers from the endpoint | the endpoint/model differs from what the preset promises | switch to the right preset, or **custom** with the gateway's exact base URL and model id |

The status surfaces and the gate reasons are in [§7.1](#71-the-plugins-own-status);
the journal's `analysis_jobs.error` column keeps the classified failure with the
key redacted.

## 6. Vision models and D11

`input: [text, image]` on a model (or `defaultInput` on the route, or
`modelOverrides` for an installed-catalog model you do not list) is how DSH
learns that an endpoint accepts images. That is the correct declaration for a
vision-capable model, and the installed pi-ai catalog already makes
`deepseek-flash` text-and-image on the `deepseek` route; the direct DeepSeek
adapter states the same capability as `inputModalities` on its catalog entry.

It does **not** make this plugin send pixels. D11 (image admission) is still
open, the safe default is "no", and the shipped plugin has no attachment peer,
no `includeImages` key, and no `privacy_apps` list: both analysis adapters (host
and direct) build one text content block and never an image block, so a vision
model receives the same metadata as a text model. Declaring image input today is therefore:

- correct for other DSH surfaces that do use attachments;
- the prerequisite the plugin would need if D11 is ever answered "yes", along
  with a vision-capable model as the active analysis model;
- **not** a way to turn image analysis on — nothing in the plugin reads it.

A model that declares images its endpoint does not serve is refused by the
provider at request time; DSH cannot verify the declaration.

## 7. Verify and troubleshoot

### 7.1 The plugin's own status

The plugin exposes these read-only surfaces and two manual triggers:

| Surface | What it shows / does |
| --- | --- |
| Panel **Insights** analysis line | the frame-analysis gate's state, today's failures, calls/tokens against the daily caps, the last job time, and the privacy line once consent is not `none`; the close-state line beside it reports the automation passes |
| `GET /api/dayflow/analysis/status` (with the panel enabled, the default) | the same facts as JSON: `consent`, `worker`, `queued`/`running`/`completed`/`failed`/`skipped`, `callsToday`, `maxCallsPerDay`, `tokensToday`, `dailyTokenBudget`, `tokenBudgetExhausted`, and `reason` when blocked, plus the additive `model` summary (`{ id?, provider, model, label?, source?, endpointFallback? }`), present when a complete pair or a direct endpoint is configured |
| `/dayflow-analyze` | one manual worker tick; answers e.g. `<day>: 3/9 window(s) analysed · 2 card(s) written · 6 skipped` or `blocked by <reason>` |
| `/dayflow-run-close` | runs a due day/week close through the automation gate and ledger |

The status payload and the panel line report the switches, the gate reason, and
the ledger. The 0.10.0 line (cut as the 29th tag) adds one optional
**`model` summary** naming the active model: `provider`/`model` are the
effective pair, `id` is the selected named-list entry's id, and `label` is the
entry's label when the profile wrote one. The **0.15.0** line extends the same
summary for a direct endpoint: `provider` is the endpoint's host (an honest
fact, not a made-up provider id), `model` is the endpoint's model, `label` is
its label when written, and the additive `source` is `'direct'`; when a
configured endpoint could not be used, `source` is `'host'` and the additive
`endpointFallback` names the reason (`no-credentials` or
`local-consent-requires-localhost`) instead of hiding the fallback. The summary
is absent while no complete pair or endpoint is configured — an incomplete pair
is exactly what the consent gate reports as `provider-unset`/`model-unset` — so
a pre-0.15 payload and an unconfigured profile read as before. The panel renders
it read-only behind the consent word.

The **frame-analysis** gate checks, in order, and reports the first block:
`analysis-disabled`, `capture-disabled`, `paused`, `consent:none`, then for a
configured direct endpoint `consent:endpoint-not-local` (a `local` consent with
a non-loopback endpoint) and `model-unset` (an empty endpoint model, only
possible for a hand-built config), otherwise `provider-unset`, `model-unset`,
`consent:provider-not-local`. The **automation** gate is narrower —
`analysis-disabled`, `consent:none`, then the same two direct-endpoint checks,
otherwise `provider-unset`/`model-unset` — because it reads rows already on
disk. In addition, a composition without the host LLM service does not mount
the worker at all, and windows it cannot serve are recorded as `analyser-unset`
(the panel's disabled/stopped states cover this). Blocked-by-configuration
skips are requeued for today and yesterday once the gate opens; failures and
budget skips are not replayed. A configured endpoint that the composition
cannot use falls back to the host adapter with the reason in the status
summary; an empty endpoint key does **not** fall back — it fails the direct
call with the actionable save-a-key error ([§5.7](#57-the-fallback-and-why-it-is-never-silent)).

### 7.2 Common problems

| Symptom | Likely cause | Fix |
| --- | --- | --- |
| analysis line says it needs a provider/model | no complete effective pair: the legacy `analysis.provider`/`analysis.model` is empty, or the named list is empty/incomplete, and no direct endpoint is configured | set the pair, or a complete `analysis.models` entry and — to pick a non-first entry — its `id` in `analysis.model`; or configure the direct endpoint ([§5](#5-the-direct-openai-compatible-endpoint-0150-in-progress-not-tagged)) |
| the plugin fails to load with `invalid_input` about `analysis.models` | duplicate or blank entry fields, an unknown `analysis.model` selector, or `analysis.provider` set beside the list | fix the field/entry the message names; with a non-empty list keep `analysis.provider` empty, and set `analysis.model` to one of the known ids or leave it empty |
| the plugin fails to load with `invalid_input` about `analysis.endpoint` | a malformed base URL (bad scheme, missing host, embedded credentials, query/fragment), a non-string field, an over-long label, an unknown key under the block, or `consent: local` with a non-loopback endpoint | fix the endpoint block or the consent; `analysis.endpoint` is written by the Settings card, so a hand edit is only needed when the panel cannot write the profile |
| analysis line waits for consent (`consent:none`) | default consent | set `analysis.consent: cloud` |
| `consent:provider-not-local` | `consent: local` and the provider is not on the allowlist | use `cloud`, or list the provider id in `analysis.localProviders` |
| `consent:endpoint-not-local` | `consent: local` and the direct endpoint is not loopback | point the endpoint at `localhost`/`127.0.0.1`/`::1`, or use `cloud` |
| nothing ever runs | `capture.enabled: false` (default), analysis disabled, no frames yet, or the host LLM service is not mounted | enable capture and analysis, capture a few frames, then `/dayflow-analyze` |
| `failed` count grows with `UNKNOWN_MODEL` in the job error | the model id is not in the route's catalog | pick a catalog model, or declare the id under the route's `models` |
| `failed` count grows with `MISSING_CREDENTIAL` | the `apiKeyEnv` reference resolves to nothing | save the key in Models, or provide the variable in `$DSH_HOME/.env` (then restart the app) |
| `INVALID_CREDENTIAL` | the stored value is malformed | replace the saved key |
| `QUOTA` / `RATE_LIMIT` | provider-side quota or throttling | check the account; the route's `retryPolicy` applies |
| the provider appears but every request is refused | gateway request shape differs from OpenAI's | start with `compat.supportsDeveloperRole: false` and `compat.maxTokensField: max_tokens` |
| **Fetch available models** returns 401 | wrong key or no `/models` endpoint | fix the key, or enter model ids by hand |
| model picker does not offer the new route | profile not reloaded, or the route was rejected | reopen Settings; if it is still absent, restart the Desktop app and check the entry id/name and YAML |
| the direct endpoint's **Test & save** fails | wrong key, base path, or model id; the endpoint is down; or a `200` that is not a chat completion | read the redacted inline detail and fix the field it names; the 智谱 coding path (`/api/coding/paas/v4`) is the common miss ([§5.9](#59-setup-and-troubleshooting)) |
| the endpoint card is disabled or a save answers `503` | this profile cannot store the endpoint or its key (no host credential service, no config editor/loader entry, or a read-only credential provider) | edit `analysis.endpoint` in the profile patch and export `DAYFLOW_ANALYSIS_API_KEY`, or keep using a host provider route |

For a failed window, the stored reason is the job's `error` column in the owned
journal (`$DSH_HOME/dayflow/journal.sqlite`, `analysis_jobs`); the panel line
and `/dayflow-analyze` only count failures. A failed window is retried up to
the analysis attempt cap and then makes no further call; the jobs that stay
failed are safe to inspect and are not replayed by the configuration-skip
catch-up. The host-level failures are the pi-ai/DeepSeek codes:
`MISSING_CREDENTIAL`, `INVALID_CREDENTIAL`, `UNKNOWN_MODEL`, `QUOTA`,
`RATE_LIMIT`, plus `DUPLICATE_ADAPTER` at composition time.

### 7.3 Budget and cost checks

Cloud calls bill at the provider, outside this plugin. The plugin's own caps
are `analysis.maxCallsPerDay` (default 120, checked before a window) and
`analysis.dailyTokenBudget` (default 200,000 tokens, checked before a window and
again after each completed call). Reaching either stops new calls for the rest
of the Dayflow day with `budget` / `budget-tokens`; the crossing call stays
complete. The caps apply to **both** analysers: a direct-endpoint call shares the
same job ledger and the same day's token totals as a host call, and the endpoint
probe is one token and user-triggered. The status line and
`GET /api/dayflow/analysis/status` show `callsToday` and `tokensToday`, so a
suspicious bill can be compared with what the plugin recorded before changing
provider, endpoint, model, or caps.

## 8. Security notes

- **No secrets in this repository or in profile YAML.** Provider routes carry
  `apiKeyEnv` reference names only; the key lives in the credential store or an
  environment layer, and this page deliberately shows no real key. The direct
  endpoint's key is the same shape of reference — `DAYFLOW_ANALYSIS_API_KEY` —
  stored through the host credential seam, never in `analysis.endpoint`.
- **Rotate first, then update.** Any key that was pasted into a chat, issue,
  log, screenshot, or commit is treated as exposed; rotate it at the provider
  and save the replacement in Models (or `$DSH_HOME/.env`), or in the endpoint
  card for that key. A rotated endpoint key reaches the next analysis call
  without a restart.
- **Cloud consent is an explicit decision.** `none` is the default and makes no
  call; `cloud` allows the metadata in [§1](#1-what-cloud-analysis-sends-and-what-it-does-not)
  to leave the Mac; `local` accepts only providers on `localProviders`, which
  is an allowlist of names, not a locality proof, and — for a direct endpoint —
  only loopback URLs (`localhost`/`127.0.0.1`/`::1`), which is a locality check
  rather than a naming convention.
- **The direct endpoint adds a user-supplied destination.** The URL is
  owner-authored through the panel and bounded (http/https with a host, no
  embedded credentials, no query/fragment, redirects refused), but `0.15.0`
  deliberately adds no private-range blocklist and no DNS-rebinding pinning:
  a hostile DNS name could still resolve inward. That residual risk is stated,
  not claimed away.
- **Treat screen text as untrusted.** The prompts mark it as data, the answer
  is validated as JSON, and the analysis model has no tools; that bounds prompt
  injection, not the provider's own handling of the request.
- **Keep the budget deliberate.** The daily call and token caps are the
  plugin-side stop; the provider account (and its billing) is the outer one.

## 9. Last checked: version, date, and paths

| Fact | Value |
| --- | --- |
| Checked on | 2026-11-27 (DSH provider facts); the 0.15.0 endpoint section was read from this plugin's uncommitted working tree on 2026-12-03 — it is not a release |
| Docs revised | 2026-12-03 — direct-endpoint section added for the `0.15.0` line (cut as the 29th tag) |
| DSH Desktop app | **0.2.2-rc.5** (`/Applications/DeepSeek Harness.app/Contents/Resources/app.asar/package.json`) |
| DSH CLI package | `@deepseek-ai/dsh` **0.2.2-rc.5** (same bundle) |
| DSH profile used for verification | `desktop` (`DSH_PROFILE=desktop`), `$DSH_HOME=/Users/wtl/.dsh` |
| Provider config file | `$DSH_HOME/profiles/desktop/cordis.patch.yml` (present, mounted) |
| Credential store | `$DSH_HOME/.credentials.yaml` (`@deepseek-ai/dsh-credentials-local`) |
| pi-ai DeepSeek route in the installed catalog | `deepseek` — `openai-completions`, `https://api.deepseek.com`, env `DEEPSEEK_API_KEY`, models `deepseek-flash` (text+image) and `deepseek-v4-pro` (text) |
| Direct DeepSeek route | `deepseek-official` (`@deepseek-ai/dsh-llm-deepseek-api-key`, Messages protocol) |
| Plugin baseline | **`v0.14.0`** (28th tag, 2026-12-01; 853/853 tests, 28 / 29 routes); the **0.15.0** line cut as `v0.15.0` (29th tag; release round) (938/938 tests, 29 / 31 routes) |
| Plugin analysis contract | `src/analyse/{consent,prompt,host,llm,pipeline,status}.ts`, `src/config.ts`, `src/briefs/*`, `src/automation/{insights,consent}.ts` — and, on the 0.10.0 line, `src/analyse/models.ts`; the 0.15.0 line adds `src/analyse/endpoint.ts` (URL/credential/probe/selection), `src/analyse/direct.ts` (the OpenAI-compatible adapter), the `GET`/`POST /api/dayflow/analysis/endpoint` route, and the additive `source`/`endpointFallback` status fields |
| Endpoint credential reference | `DAYFLOW_ANALYSIS_API_KEY`, resolved/written only through `ctx.get('credentials')` (`@deepseek-ai/dsh-credentials-local`); read structurally, no new plugin dependency |

Installed DSH sources consulted (inside the app bundle; the file-read tool can
read `app.asar`):

- `.../app.asar/dsh/node_modules/@deepseek-ai/dsh/docs/user/guide/providers.md`
  — the Settings → Models / custom provider guide, model picker, image input,
  compat, and the troubleshooting codes;
- `.../@deepseek-ai/dsh-llm-pi-ai/README.md` — `providers` fields and defaults,
  credential references, catalog replacement, sign-in records, failure codes;
- `.../@deepseek-ai/dsh-llm-deepseek/README.md` and
  `.../@deepseek-ai/dsh-llm-deepseek-api-key/README.md` — the
  `deepseek-official` route, its `DEEPSEEK_API_KEY` default, and the official
  model listing;
- `.../@deepseek-ai/dsh-credentials-local/README.md` — the store, its
  precedence, `refs:`/`records:`, and file permissions;
- `.../@deepseek-ai/dsh-agent-default-model/README.md` — what the default
  model selection is for;
- `.../@deepseek-ai/dsh-base/cordis.patch.yml` — the shipped composition that
  mounts the provider adapters (with the dormant `llm-pi-ai` entry) and the
  default `agent-default-model`;
- `.../@earendil-works/pi-ai/dist/providers/{deepseek.js,data/deepseek.json}` —
  the installed `deepseek` catalog route and model metadata.
