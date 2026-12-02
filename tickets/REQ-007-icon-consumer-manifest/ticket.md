---
id: REQ-007
title: "Adopt the consumer manifest: slot-bound icons and a YAML to JSON build bridge"
kind: requirement
status: done
lane: direct
links:
  openspec: none
  bmad: none
worktree: .worktrees/REQ-007/
branch: ticket/REQ-007-icon-consumer-manifest
---

# Adopt the consumer manifest: slot-bound icons and a YAML to JSON build bridge

## Requirement

Doc 118 §4 replaces the retired `icon-consumers.yaml` declaration with ONE
authored `icon-consumer.yaml` that owns the card slots (group + surface +
state|variant), the panel and the names of code functions. The app must resolve
icons through a slot lookup, not hardcoded group/surface strings.

1. Add `icon-consumer.yaml` (version 1, `id: notifications`): panel
   `progress-cards`, slots `card-picture` (`wallpaper-progress`, `dark-glass`,
   `variant: picture`) and `card-check` (`variant: check-circle`).
2. Add `consumer-registry.json` (states/values/conditions/actions; empty arrays
   where unused) and the build bridge `make consumer` / `make consumer-check`:
   python3 + PyYAML converts the YAML to `icon-consumer.json`, the platform
   readers validate shape/names/corpus, and `--check` fails on drift.
3. `ui/NotificationsWindow.tsx` imports the JSON and resolves both card glyphs
   through the slot lookup; the existing fallback tile stays.
4. Bump `AGS_PLATFORM_VERSION` (Makefile + CI) to `v1.9.0` and add tests for the
   manifest, registry, corpus facts and slot lookup.
5. Delete the legacy `icon-consumers.yaml`.

## Acceptance

- [ ] `make consumer` writes `icon-consumer.json` + `consumer-registry.json`;
      `make consumer-check` passes and fails on a hand edit.
- [ ] `tests/icon-consumers.test.mjs` validates shape, corpus, names, slot
      lookup and the source binding; `make test` passes.
- [ ] The card code no longer names the group or surface.
- [ ] The Makefile, CI workflow and app-contract assertions pin `v1.9.0`.
- [ ] `make gates` passes.
- [ ] Tagged, merged fast-forward to `main` and pushed.

## Done-when

`make gates` passes on `ticket/REQ-007-icon-consumer-manifest`, the branch is
merged fast-forward to `main`, and an annotated patch release is tagged and
pushed.

## Evidence

- `icon-consumer.yaml:17-27` is the authored manifest: two slots
  (`card-picture` / `card-check`, both `wallpaper-progress` on `dark-glass`,
  literal `picture` / `check-circle` variants, sizes 25/15) and panel
  `progress-cards` triggered by `progressCardsOpen`.
- `make consumer` converts the YAML with `python3` + PyYAML, validates
  `readConsumerManifest` / `lintConsumerManifest` / `readConsumerRegistry` /
  `lintConsumerNames` and wrote `icon-consumer.json` + `consumer-registry.json`
  (states `[progressCardsOpen]`; values/conditions/actions empty).
  `make consumer-check` prints
  `ok: consumer artifacts are current (2 slots, 1 panels, 1 states)`; appending
  one byte to `icon-consumer.json` makes it exit 2 with
  `FAIL: consumer artifacts are stale`.
- `lib/consumer-model.ts:65-77` resolves a literal slot's
  `(group, surface, variant)` from the manifest; `:60-61` reads its size.
  `ui/NotificationsWindow.tsx:52-53` is the only resolver, and `:419,457,531,536`
  call `resolveCardIcon("card-picture"|"card-check")`; no call site names the
  group or surface (`CARD_ICON_SURFACE` is gone). The `null` path still paints
  the `notif-fallback` label (`:420-425`).
- `tests/icon-consumers.test.mjs` validates the shipped JSON with the platform
  readers, lints the corpus against
  `node_modules/ags-platform/icons.json`, lints the registry names, proves the
  slot lookup records `(wallpaper-progress, dark-glass, picture|check-circle)`
  and asserts the source binding + fallback.
- `Makefile:10` `AGS_PLATFORM_VERSION := v1.9.0`; `:117` puts
  `consumer-check` in `ci`; `:124-139` are the bridge targets.
  `.github/workflows/ci.yml:26-27` checks out `v1.9.0` and `:36` installs
  PyYAML; `tests/app-contract.test.mjs` asserts `v1.9.0`.
- `make gates` → exit 0:
  - `make test` — 25/25 pass (consumer suite 6/6);
  - `make conformance` — 16/16 pass;
  - `make drift` — `all checks passed`;
  - `make consumer-check` — current (2 slots, 1 panel, 1 state);
  - `make bundle` — `build/ags-notifications.js` 1268368 bytes;
  - `make typecheck` — 0 errors in the tree, 27 tolerated runtime errors,
    0 platform errors.
- Annotated tag `v0.5.4` = `3c65336fc9f6a0b7b3cfa00bf8f52d314ff83b53`,
  merged fast-forward to `main` and pushed.

Verify:

```sh
cd .worktrees/REQ-007
make consumer-check
make gates
```

## Commits

| Commit | Subject |
| --- | --- |
| `27bd61a` | `docs(REQ-007): file the consumer-manifest migration ticket` |
| `240edea` | `docs(REQ-007): document the v1.9.0 consumer manifest and build bridge` |
| `3c65336` | `feat(REQ-007): adopt the consumer manifest and slot-bound card icons` |
| this closeout commit | `docs(REQ-007): record the consumer-manifest evidence` |

## Deviations / notes

- The manifest-declared slot sizes (25/15) now drive `set_pixel_size`, so the
  size moved into the authored manifest with the address.
- Corpus existence is linted at build time against the platform's pinned
  projection; the app still reads the LIVE runtime manifest at run time.
- Generic progress-card chrome (the `○`/`▧` fallbacks) is not a corpus icon and
  stays app code.

## Status

Complete on `ticket/REQ-007-icon-consumer-manifest`; worktree
`.worktrees/REQ-007/`, base `7d5f10a` (main, `v0.5.3`). Tagged annotated patch
release `v0.5.4`.
