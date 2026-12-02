/**
 * The notifications consumer-registry: the ONE code seam the manifest names
 * (doc 118 §4.3).
 *
 * `icon-consumer.yaml` names state/value/condition/action FUNCTIONS; this
 * module registers them by name. `scripts/gen-icon-consumer.mjs` writes the
 * keys to `consumer-registry.json`, and the tests run the platform's
 * `lintConsumerNames` over the manifest + registry — a typo is a test failure,
 * not a blank glyph.
 *
 * PURE: no GTK, no AGS, no I/O. The progress cards render literal-variant
 * slots (`picture` / `check-circle`), so the state bucket only carries the
 * panel's open flag; the other three buckets are deliberately empty until a
 * panel element needs them.
 */

/** A registered state function: snapshot -> an icon state key. */
export type StateFn = (state: unknown) => string

/** The state functions the manifest's `state` fields name. */
export const STATE_FNS: Readonly<Record<string, StateFn>> = Object.freeze({})

/**
 * The open-state flags a panel trigger/visibility reads. The platform treats
 * `trigger.open` as a registered state, so they live in the states bucket.
 */
export const OPEN_FLAGS = Object.freeze(["progressCardsOpen"] as const)

/** The value functions the manifest's `value` fields name. */
export const VALUE_FNS: Readonly<Record<string, (state: unknown) => string | number | boolean>> =
  Object.freeze({})

/** The condition functions the manifest's `visibleWhen` fields name. */
export const CONDITION_FNS: Readonly<Record<string, (state: unknown) => boolean>> =
  Object.freeze({})

/** The action handlers the manifest's `action` fields name. */
export const ACTION_FNS: Readonly<Record<string, () => void>> = Object.freeze({})

/** Resolve a registered state function by manifest name. Throws on a typo. */
export function stateFn(name: string): StateFn {
  const fn = STATE_FNS[name]
  if (fn === undefined) throw new Error(`no registered state function "${name}"`)
  return fn
}
