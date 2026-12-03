// ---------------------------------------------------------------------------
// The runtime consumer-manifest selection gate (REQ-008; ags-platform v1.9.1).
//
// `lib/consumer.ts` now asks the platform's runtime loader for the projection
// provisioning/the bench write and falls back to the bundled `icon-consumer.json`.
// These tests exercise the PURE selection half (the GLib adapter is the platform
// unit's own test): runtime preferred, missing → bundled, invalid → bundled with
// a warning, and a runtime manifest naming unregistered code → bundled with a
// warning. The final test proves the selected manifest still resolves the app's
// slots.
//
// Run from the repo root:  make test
// ---------------------------------------------------------------------------

import { test } from "node:test"
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { dirname, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import {
  readConsumerManifest,
  readConsumerRegistry,
} from "ags-platform/ports/consumer-manifest"
import { loadRuntimeConsumerManifest } from "ags-platform/ports/consumer-runtime"
import { selectConsumerManifest } from "../lib/consumer-runtime.ts"
import { resolveSlotVariant } from "../lib/consumer-model.ts"

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..")

function readJson(...parts) {
  return JSON.parse(readFileSync(resolve(ROOT, ...parts), "utf8"))
}

const BUNDLED = readConsumerManifest(readJson("icon-consumer.json"))
const REGISTRY = readConsumerRegistry(readJson("consumer-registry.json"))

/** A runtime copy of the bundled manifest with one visible difference. */
function runtimeManifest(label = "Runtime progress") {
  const copy = JSON.parse(JSON.stringify(BUNDLED))
  copy.panels[0].label = label
  return copy
}

function load(data) {
  return loadRuntimeConsumerManifest(data, BUNDLED, "notifications")
}

test("a valid runtime projection is preferred over the bundled manifest", () => {
  const selected = selectConsumerManifest(
    load(runtimeManifest()),
    BUNDLED,
    REGISTRY,
  )
  assert.equal(selected.source, "runtime")
  assert.equal(selected.issue, undefined)
  assert.equal(selected.warning, undefined)
  assert.equal(selected.manifest.panels[0].label, "Runtime progress")
})

test("a missing runtime projection falls back to the bundled manifest silently", () => {
  const warnings = []
  const selected = selectConsumerManifest(
    load(undefined),
    BUNDLED,
    REGISTRY,
    (message) => warnings.push(message),
  )
  assert.equal(selected.source, "bundled")
  assert.match(selected.issue ?? "", /missing/)
  assert.deepEqual(selected.manifest, BUNDLED)
  assert.deepEqual(warnings, [])
})

test("an invalid runtime projection falls back to the bundled manifest with a warning", () => {
  const warnings = []
  const selected = selectConsumerManifest(
    load({ version: 99 }),
    BUNDLED,
    REGISTRY,
    (message) => warnings.push(message),
  )
  assert.equal(selected.source, "bundled")
  assert.match(selected.issue ?? "", /runtime manifest is invalid/)
  assert.deepEqual(selected.manifest, BUNDLED)
  assert.equal(warnings.length, 1)
  assert.match(warnings[0], /consumer "notifications".*using the bundled manifest/)
})

test("a runtime projection naming an unregistered function falls back to bundled", () => {
  const runtime = runtimeManifest()
  runtime.panels[0].trigger.open = "notRegisteredOpen"
  const warnings = []
  const selected = selectConsumerManifest(
    load(runtime),
    BUNDLED,
    REGISTRY,
    (message) => warnings.push(message),
  )
  assert.equal(selected.source, "bundled")
  assert.match(selected.issue ?? "", /unregistered function|unregistered functions/)
  assert.deepEqual(selected.manifest, BUNDLED)
  assert.equal(warnings.length, 1)
  assert.match(warnings[0], /notRegisteredOpen/)
})

test("the selected manifest still resolves the app's card slots", () => {
  const selected = selectConsumerManifest(
    load(runtimeManifest()),
    BUNDLED,
    REGISTRY,
  )
  const calls = []
  const resolveArt = (group, surface, variant) => {
    calls.push({ group, surface, variant })
    return `/icons/${group}/${variant}@${surface}.svg`
  }

  assert.equal(
    resolveSlotVariant(selected.manifest, "card-picture", resolveArt),
    "/icons/wallpaper-progress/picture@dark-glass.svg",
  )
  assert.equal(
    resolveSlotVariant(selected.manifest, "card-check", resolveArt),
    "/icons/wallpaper-progress/check-circle@dark-glass.svg",
  )
  assert.deepEqual(calls, [
    { group: "wallpaper-progress", surface: "dark-glass", variant: "picture" },
    { group: "wallpaper-progress", surface: "dark-glass", variant: "check-circle" },
  ])
})
