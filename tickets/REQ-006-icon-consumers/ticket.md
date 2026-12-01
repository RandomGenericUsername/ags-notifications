---
id: REQ-006
title: "Resolve the progress-card icons on their real surface and declare icon usage"
kind: requirement
status: in-progress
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
