---
id: REQ-006
title: "Resolve the progress-card icons on their real surface and declare icon usage"
kind: requirement
status: done
lane: direct
links:
  openspec: none
  bmad: none
worktree: .worktrees/REQ-006/
branch: ticket/REQ-006-icon-consumers
---

# Resolve the progress-card icons on their real surface and declare icon usage

## Requirement

Platform v1.8.1 made icon resolution surface-aware: the provider signature is
`(group, surface, variant)`, and the pre-surface two-argument call this app
still made (`registryProvider.resolve(group, variant)`) answers `null`, so both
progress-card variants silently fell back to the glyph placeholder.

1. The progress-card icons resolve through
   `runtimeResolveVariant("wallpaper-progress", "dark-glass", variant)` — the
   group serves only `dark-glass` in the corpus. The existing fallback glyph
   behaviour stays.
2. `icon-consumers.yaml` at the repo root declares this app's icon usage for the
   platform consumer contract: `id: notifications`, the resolved surface, and a
   truthful category per paint.
3. A test reads the file with `readIconConsumerDeclaration` and asserts its
   shape and self-consistency (id equals the manifest's `app`, declared
   surfaces equal the category-union surfaces). Corpus existence stays a
   provision-time check.
4. `AGS_PLATFORM_VERSION` (and every other surface that pins it) is `v1.8.1`.
5. No two-argument resolve survives anywhere in the tree.

## Acceptance

- [ ] `ui/NotificationsWindow.tsx` calls `runtimeResolveVariant` with
      `dark-glass` and keeps the `iconPath === null` fallback tile.
- [ ] `icon-consumers.yaml` declares `notifications`, `dark-glass` and
      `wallpaper-progress` with one truthful category.
- [ ] `tests/icon-consumers.test.mjs` passes and is part of `make test`.
- [ ] The Makefile, CI workflow and app-contract assertions pin `v1.8.1`.
- [ ] `make gates` passes.
- [ ] Tagged, merged fast-forward to `main` and pushed.

## Done-when

`make gates` passes on `ticket/REQ-006-icon-consumers`, the branch is merged
fast-forward to `main`, and an annotated patch release is tagged and pushed.

## Evidence

- `ui/NotificationsWindow.tsx:14` imports `runtimeResolveVariant` from
  `ags-platform/adapters/icon-runtime`; `:45` pins
  `const CARD_ICON_SURFACE = "dark-glass"`; `:54` is the only resolve,
  `runtimeResolveVariant(group, CARD_ICON_SURFACE, variant)`. No
  `registryProvider.resolve(` remains (`rg -n 'registryProvider' ui lib app.tsx`
  prints nothing).
- `ui/NotificationsWindow.tsx:422-424` keeps the fallback: a `null` path still
  paints the `▧` `notif-fallback` label instead of a blank tile.
- `icon-consumers.yaml:12-22` is the declaration (`version: 1`,
  `id: notifications`, `surfaces: [dark-glass]`, `groups:
  [wallpaper-progress]`, one category `Progress cards`, `context: card`).
- `tests/icon-consumers.test.mjs` reads that file through
  `readIconConsumerDeclaration(…, "notifications")`, asserts
  `id === app.manifest.json.app`, that the declared surfaces equal the
  category-union surfaces (`dark-glass`), and that the source calls
  `runtimeResolveVariant(group, CARD_ICON_SURFACE, variant)` with no
  `registryProvider.resolve(`.
- `Makefile:8` `AGS_PLATFORM_VERSION := v1.8.1`; `Makefile:91-92` runs the new
  test; `.github/workflows/ci.yml:25-26` checks out `ref: v1.8.1`;
  `tests/app-contract.test.mjs:268-280` asserts `v1.8.1` and rejects `v1.1.0`.
- `make gates` with `CONTRACTS_ROOT=/home/inumaki/Development/dotfiles/contracts`
  → exit 0:
  - `make test` — 21/21 pass (new `icon-consumers` suite: 2/2);
  - `make conformance` — 16/16 pass;
  - `make drift` — `all checks passed`;
  - `make bundle` — `build/ags-notifications.js` 1137384 bytes;
  - `make typecheck` — 0 errors in the `ags-notifications` tree, 27 tolerated
    `/usr/share/ags/js` errors, 0 platform errors.
- Platform checkout: the pinned `v1.8.1` tag content
  (`69b4c6e175d2b89a51665200efec868b7bc7851e`), whose
  `adapters/icon-runtime.ts` exports `runtimeResolveVariant` and
  `ports/icon-consumers.ts` exports `readIconConsumerDeclaration`. The corpus
  group `ui` serves `solid`, `wallpaper-progress` serves `dark-glass`.

Verify:

```sh
cd .worktrees/REQ-006
rg -n 'registryProvider|runtimeResolveVariant' ui/NotificationsWindow.tsx
make gates CONTRACTS_ROOT=/home/inumaki/Development/dotfiles/contracts
```

## Commits

| Commit | Subject |
| --- | --- |
| `8f26a38` | `docs(REQ-006): file the icon-consumer surface migration ticket` |
| `51e0f10` | `fix(REQ-006): resolve progress-card icons on dark-glass and declare icon usage` |
| this closeout commit | `docs(REQ-006): record the icon-consumer migration evidence` |

## Deviations / notes

- The helper keeps its `resolveIconPath(group, variant)` signature: the group is
  always `wallpaper-progress` and the surface is a module constant, so no call
  site changed and the existing `refreshWallpaperIcon` source invariant in
  `tests/app-contract.test.mjs:363` still holds.
- Dangling variants are not fixed here: `wallpaper-progress` carries only
  `picture` and `check-circle` and the app calls exactly those two.
- Corpus existence (`lintIconConsumers` against `icons.json`) is a provision-time
  check, not this repo's; the gate asserts the declaration is self-consistent.


## Status

Complete on `ticket/REQ-006-icon-consumers`; worktree `.worktrees/REQ-006/`,
base `68a2af3` (main, `v0.5.2`). Tagged annotated patch release `v0.5.3`,
merged fast-forward to `main`; `main` and the tag are pushed. Only this
repository was modified.
