---
id: REQ-007
title: "Adopt the consumer manifest: slot-bound icons and a YAML to JSON build bridge"
kind: requirement
status: in-progress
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

Fill after the gates run.

## Commits

| Commit | Subject |
| --- | --- |
| this commit | `docs(REQ-007): file the consumer-manifest migration ticket` |
