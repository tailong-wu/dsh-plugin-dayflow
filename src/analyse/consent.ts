/**
 * The analysis consent gate: one pure decision, checked before any provider call.
 *
 * Analysing screen frames is the one thing in this plugin that can send pixels
 * or screen text off the machine, so the decision is deliberately not spread
 * across the pipeline. It is a single pure function over the resolved
 * configuration and the capture runtime state:
 *
 * - the analysis switch and the capture switch must both be on;
 * - a paused capture loop blocks analysis of old frames too;
 * - `consent: 'none'` blocks everything, which is the shipped default;
 * - a `cloud` consent needs an explicit provider and model — there is no
 *   implicit host default for something that costs money and sees the screen;
 * - a `local` consent additionally requires the provider to be on the explicit
 *   allowlist of providers that stay on this machine;
 * - a complete `analysis.endpoint` (0.15) stands in for the provider/model
 *   pair: it is the configured call path, and under `local` it must be a
 *   loopback URL because a direct endpoint is otherwise a remote server.
 *
 * The order of the checks is part of the contract: the first matching block is
 * the reported reason, so the panel can say the one thing the user has to fix
 * next. The function reads no database, no environment, and no clock, which is
 * what lets every branch be tested without a network or a real journal.
 * @module dsh-plugin-dayflow/analyse/consent
 */

import { DIRECT_ANALYSIS_PROVIDER, isLocalEndpointUrl } from './endpoint.js';
import type { ResolvedAnalysisEndpoint } from './endpoint.js';

/** Why analysis may not run. The first failing check wins. */
export type AnalysisBlockedReason =
  /** `analysis.enabled` is false. */
  | 'analysis-disabled'
  /** `capture.enabled` is false: nothing is being recorded. */
  | 'capture-disabled'
  /** The user paused capture, which also stops analysing old frames. */
  | 'paused'
  /** `analysis.consent` is `none` (or unrecognized): frames stay local. */
  | 'consent:none'
  /** `consent: local`, but the provider is not on the local allowlist. */
  | 'consent:provider-not-local'
  /** `consent: local`, but the direct endpoint is not a loopback URL. */
  | 'consent:endpoint-not-local'
  /** No provider is configured; there is no implicit host default. */
  | 'provider-unset'
  /** No model is configured; there is no implicit host default. */
  | 'model-unset';

/** Analysis may proceed with this provider and model. */
export interface AnalysisAllowed {
  allowed: true;
  /**
   * The configured provider, trimmed.
   *
   * For a direct endpoint this is the bookkeeping constant
   * {@link DIRECT_ANALYSIS_PROVIDER}: the call path is named by
   * {@link endpoint}, and the direct adapter ignores the request's
   * provider/model. The status line names the endpoint's label or host instead.
   */
  provider: string;
  /** The configured model, trimmed; the endpoint's model on the direct path. */
  model: string;
  /**
   * The direct OpenAI-compatible endpoint to call, when the profile configured
   * one (0.15). Present means the composition's direct adapter handles the
   * call; absent means the host provider/model pair does.
   */
  endpoint?: ResolvedAnalysisEndpoint;
}

/** Analysis may not proceed, and this is the single reason to show. */
export interface AnalysisBlocked {
  allowed: false;
  reason: AnalysisBlockedReason;
}

/** The consent gate's answer. */
export type ConsentDecision = AnalysisAllowed | AnalysisBlocked;

/** The configuration slice the gate reads. */
export interface AnalysisConsentInput {
  analysis: {
    /** The analysis master switch. */
    enabled: boolean;
    /** Where frames may be analysed: nowhere, a cloud provider, or local only. */
    consent: 'none' | 'cloud' | 'local';
    /** Provider id, as configured (may be empty or padded). */
    provider: string;
    /** Model id, as configured (may be empty or padded). */
    model: string;
    /**
     * Provider ids that are allowed under `consent: 'local'`.
     *
     * Optional so a caller holding an older resolved config (or a hand-built
     * literal in an embedder) still type-checks; absent means the allowlist is
     * empty, which refuses every `local` provider rather than silently trusting
     * a name.
     */
    localProviders?: readonly string[];
    /**
     * The direct OpenAI-compatible endpoint, when the profile configured one.
     *
     * A complete endpoint stands in for the provider/model pair: the call goes
     * straight to it, so `provider-unset`/`model-unset` do not block. Under
     * `consent: 'local'` the endpoint must be loopback, or analysis is blocked
     * with `consent:endpoint-not-local`; `cloud` accepts any valid endpoint.
     */
    endpoint?: ResolvedAnalysisEndpoint | null;
  };
  capture: {
    /** The native capture master switch. */
    enabled: boolean;
  };
  /** Whether the user paused capture (`capture_state.paused`). */
  paused: boolean;
}

/** Whether `provider` appears on the local allowlist, case-insensitively. */
function isLocalProvider(provider: string, localProviders: readonly string[] | undefined): boolean {
  if (localProviders === undefined) return false;
  const wanted = provider.toLowerCase();
  return localProviders.some((entry) => typeof entry === 'string' && entry.trim().toLowerCase() === wanted);
}

/**
 * Decide whether one analysis call may run.
 *
 * Checks run in this order, and the first block is returned:
 * analysis switch, capture switch, pause, consent, provider, model, local
 * allowlist. An unrecognized `consent` value is treated as `none` (fail closed).
 *
 * @param input - the resolved analysis/capture config plus the pause flag.
 * @returns `{ allowed: true, provider, model }` with trimmed ids, or
 *   `{ allowed: false, reason }`.
 */
export function decideAnalysis(input: AnalysisConsentInput): ConsentDecision {
  const analysis = input.analysis;
  if (!analysis.enabled) return { allowed: false, reason: 'analysis-disabled' };
  if (!input.capture.enabled) return { allowed: false, reason: 'capture-disabled' };
  if (input.paused) return { allowed: false, reason: 'paused' };

  const consent = analysis.consent;
  if (consent !== 'cloud' && consent !== 'local') return { allowed: false, reason: 'consent:none' };

  // A complete direct endpoint is the configured call path: `baseUrl` and
  // `model` are validated when the profile loads, so the host provider/model
  // pair is not required at all. The endpoint is treated as cloud unless it is
  // loopback, because a user-supplied URL can be any server.
  const endpoint = analysis.endpoint ?? undefined;
  if (endpoint !== undefined) {
    if (consent === 'local' && !isLocalEndpointUrl(endpoint.baseUrl)) {
      return { allowed: false, reason: 'consent:endpoint-not-local' };
    }
    const endpointModel = endpoint.model.trim();
    if (endpointModel === '') return { allowed: false, reason: 'model-unset' };
    return {
      allowed: true,
      provider: DIRECT_ANALYSIS_PROVIDER,
      model: endpointModel,
      endpoint: { baseUrl: endpoint.baseUrl, model: endpointModel, ...(endpoint.label === undefined ? {} : { label: endpoint.label }) },
    };
  }

  const provider = analysis.provider.trim();
  if (provider === '') return { allowed: false, reason: 'provider-unset' };
  const model = analysis.model.trim();
  if (model === '') return { allowed: false, reason: 'model-unset' };

  if (consent === 'local' && !isLocalProvider(provider, analysis.localProviders)) {
    return { allowed: false, reason: 'consent:provider-not-local' };
  }

  return { allowed: true, provider, model };
}
