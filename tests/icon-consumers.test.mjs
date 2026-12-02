// ---------------------------------------------------------------------------
// The consumer-manifest gate (dotfiles-v3 doc 118 §4/§6; platform v1.9.0).
//
// `icon-consumer.yaml` is the ONE authored source: it owns the progress cards'
// slots (group + surface + variant) and the code names the app registers. The
// build generates `icon-consumer.json` from it (`make consumer`); these tests
// validate the SHIPPED JSON with the platform readers, lint the corpus facts
// against the pinned projection and prove the app resolves through the slot
// lookup instead of hardcoded group/surface strings.
//
// `make consumer-check` is the regen-equals drift gate; this suite is the
// semantic gate.
//
// Run from the repo root:  make test
// ---------------------------------------------------------------------------

import { test } from "node:test"
import assert from "node:assert/strict"
import { existsSync, readFileSync } from "node:fs"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import {
  lintConsumerManifest,
  lintConsumerNames,
  readConsumerManifest,
  readConsumerRegistry,
} from "ags-platform/ports/consumer-manifest"
import { readIconGroup } from "ags-platform/ports/icon-manifest"
import {
  resolveSlotSize,
  resolveSlotVariant,
} from "../lib/consumer-model.ts"

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..")

function read(...parts) {
  return readFileSync(resolve(ROOT, ...parts), "utf8")
}

function readJson(...parts) {
  return JSON.parse(read(...parts))
}

const MANIFEST = readConsumerManifest(readJson("icon-consumer.json"))
const REGISTRY = readConsumerRegistry(readJson("consumer-registry.json"))

/** The pinned corpus projection the platform ships for build-time lint. */
function corpus() {
  const path = resolve(ROOT, "node_modules", "ags-platform", "icons.json")
  assert.ok(existsSync(path), "run make platform-dev so the pinned corpus is linked")
  const artifact = JSON.parse(readFileSync(path, "utf8"))
  const groups = {}
  const declared = new Set(MANIFEST.slots.map((slot) => slot.group))
  for (const name of declared) {
    if (artifact[name] !== undefined) groups[name] = readIconGroup(artifact[name], name)
  }
  return groups
}

test("icon-consumer.json is the notifications manifest, version 1", () => {
  const app = readJson("app.manifest.json")
  assert.equal(MANIFEST.version, 1)
  assert.equal(MANIFEST.id, app.app, "the consumer id is the app id the composition installs")
  assert.deepEqual(
    MANIFEST.slots.map((slot) => slot.id),
    ["card-picture", "card-check"],
  )
  assert.deepEqual(
    MANIFEST.panels.map((panel) => panel.id),
    ["progress-cards"],
  )
})

test("every slot binds a real corpus group, surface and variant", () => {
  assert.deepEqual(lintConsumerManifest(MANIFEST, corpus()), [])
  const picture = MANIFEST.slots.find((slot) => slot.id === "card-picture")
  const check = MANIFEST.slots.find((slot) => slot.id === "card-check")
  assert.deepEqual(picture, {
    id: "card-picture",
    group: "wallpaper-progress",
    surface: "dark-glass",
    variant: "picture",
    size: 25,
  })
  assert.deepEqual(check, {
    id: "card-check",
    group: "wallpaper-progress",
    surface: "dark-glass",
    variant: "check-circle",
    size: 15,
  })
})

test("every code name the manifest uses is registered", () => {
  assert.deepEqual(lintConsumerNames(MANIFEST, REGISTRY), [])
  assert.deepEqual(Object.keys(REGISTRY).sort(), ["actions", "conditions", "states", "values"])
  const states = new Set(REGISTRY.states)
  for (const panel of MANIFEST.panels) {
    assert.ok(states.has(panel.trigger.open), `${panel.id} trigger ${panel.trigger.open}`)
  }
  // The progress cards render literal variants, so only the trigger flag is a
  // state; values/conditions/actions stay empty until an element needs them.
  assert.deepEqual(REGISTRY.values, [])
  assert.deepEqual(REGISTRY.conditions, [])
  assert.deepEqual(REGISTRY.actions, [])
})

test("THE SLOT LOOKUP: the app resolves group/surface/variant from the manifest", () => {
  const calls = []
  const resolveArt = (group, surface, variant) => {
    calls.push({ group, surface, variant })
    return `/icons/${group}/${variant}@${surface}.svg`
  }

  assert.equal(
    resolveSlotVariant(MANIFEST, "card-picture", resolveArt),
    "/icons/wallpaper-progress/picture@dark-glass.svg",
  )
  assert.equal(
    resolveSlotVariant(MANIFEST, "card-check", resolveArt),
    "/icons/wallpaper-progress/check-circle@dark-glass.svg",
  )
  assert.deepEqual(calls, [
    { group: "wallpaper-progress", surface: "dark-glass", variant: "picture" },
    { group: "wallpaper-progress", surface: "dark-glass", variant: "check-circle" },
  ])
  assert.equal(resolveSlotSize(MANIFEST, "card-picture"), 25)
  assert.equal(resolveSlotSize(MANIFEST, "card-check"), 15)
})

test("the card source asks for slots and keeps the null fallback", () => {
  const window = read("ui", "NotificationsWindow.tsx")

  assert.match(
    window,
    /resolveSlotVariant\(CONSUMER_MANIFEST, slotId, runtimeResolveVariant\)/,
    "the resolver takes the slot's address, not a call-site group/surface",
  )
  assert.match(window, /resolveCardIcon\("card-picture"\)/)
  assert.match(window, /resolveCardIcon\("card-check"\)/)
  assert.match(window, /resolveSlotSize\(CONSUMER_MANIFEST, "card-picture"\)/)
  assert.match(window, /resolveSlotSize\(CONSUMER_MANIFEST, "card-check"\)/)
  assert.doesNotMatch(window, /CARD_ICON_SURFACE/, "the surface moved into the manifest")
  assert.doesNotMatch(
    window,
    /runtimeResolveVariant\("wallpaper-progress"/,
    "no call site repeats the group and surface",
  )

  // A null resolution keeps the existing fallback glyph/fixture behaviour.
  assert.match(window, /if \(iconPath === null\)[\s\S]{0,200}notif-fallback/)
})

test("the legacy icon-consumers.yaml declaration is gone", () => {
  assert.equal(existsSync(resolve(ROOT, "icon-consumers.yaml")), false)
  assert.ok(read("icon-consumer.yaml").includes("version: 1"))
})
