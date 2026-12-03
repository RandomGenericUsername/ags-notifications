# Changelog

## Unreleased — runtime consumer manifest (ags-platform v1.9.1)

- Load the per-app consumer manifest from the live runtime projection
  (`<XDG_DATA_HOME>/dotfiles/icon-consumers/notifications.json`) through
  `ags-platform/adapters/consumer-runtime`, with the bundled
  `icon-consumer.json` as the always-available fallback. A missing runtime file
  is silent; an invalid one falls back with one warning.
- Guard the loaded manifest's state/value/condition/action names against the
  app registry (`lintConsumerNames`). A runtime manifest naming code this app
  does not register falls back to the bundled manifest with a warning instead of
  half-rendering the progress cards.
- Bump the local/CI `ags-platform` pin from `v1.9.0` to `v1.9.1`. `contracts`
  stays `v0.12.0`.
- `tests/consumer-runtime.test.mjs` covers runtime-preferred, missing → bundled,
  invalid → bundled with a warning, unregistered names → bundled with a warning,
  and slot resolution from the selected manifest.

## Unreleased — consumer manifest (doc 118 §4)

- Replace the retired `icon-consumers.yaml` declaration with ONE authored
  `icon-consumer.yaml`: version 1, `id: notifications`, panel `progress-cards`,
  slots `card-picture` (`wallpaper-progress`, `dark-glass`, `picture`) and
  `card-check` (`check-circle`). The progress-card icons now resolve through the
  slot lookup (`lib/consumer.ts`, `lib/consumer-model.ts`); no call site names a
  group or surface. The `null` fallback tile is unchanged.
- Add the build bridge `make consumer` / `make consumer-check`: python3 + PyYAML
  convert the YAML to `icon-consumer.json`, `lib/consumer-registry.ts` derives
  `consumer-registry.json` (`states: [progressCardsOpen]`, empty
  values/conditions/actions), and the platform readers validate the shape, the
  corpus facts and the code names. `--check` fails on drift.
- Bump the local/CI `ags-platform` pin from `v1.8.1` to `v1.9.0` (the typed
  consumer manifest contract). `contracts` stays `v0.12.0`.
- `tests/icon-consumers.test.mjs` now validates the shipped JSON, the corpus,
  the registry and the slot lookup instead of the retired declaration.

## Unreleased — surface-aware icon resolution + consumer declaration

- The progress-card icons now resolve through the platform's surface-aware live
  source: `resolveIconPath` calls
  `runtimeResolveVariant(group, "dark-glass", variant)` instead of the
  pre-surface two-argument `registryProvider.resolve(group, variant)`. The
  two-argument call answered `null` under platform v1.8.1, so every progress
  tile silently fell back to its glyph placeholder; the fallback itself is
  unchanged. `wallpaper-progress` serves `dark-glass` only.
- Add `icon-consumers.yaml`: this app's declaration for the platform consumer
  contract (`id: notifications`, `surfaces: [dark-glass]`, group
  `wallpaper-progress` painted in the progress cards). It is validated by the
  new `tests/icon-consumers.test.mjs` gate.
- Bump the local/CI `ags-platform` pin from `v1.1.0` to `v1.8.1`. `contracts`
  stays `v0.12.0`.

## Unreleased — ags-platform v1.1.0 / contracts v0.12.0 pin

- Bump the local/CI `ags-platform` pin from `v1.0.1` to `v1.1.0` and the
  `contracts` pin from `v0.8.0` to `v0.12.0` for dev-pin parity.
- No app code, handler/ack, `style.css` or layout-token change.

## Unreleased — ags-platform v1.0.1 pin

- Bump the local/CI `ags-platform` pin from `v1.0.0` to `v1.0.1` for dev-pin
  parity. `contracts` stays `v0.8.0`.
- No app code, handler/ack, `style.css` or layout-token change.

## Unreleased — Generations v3

- Migrate to Generations v3: `app.tsx` keeps one module-level
  `createAppearance({ configDir: "ags-notifications" })`, `main()` calls
  `appearance.apply()`, and the request handler is
  `createAppearanceRefreshHandler(appearance, work)`. The command is now
  `appearance-refresh <genHash>`; the handler answers with the exact requested
  generation (`{"applied":"<genHash>"}` or a generation-bound
  `deferred`/`failed`), never the v2 `{"ok":true}` ack.
- The app-owned palette-refresh work is unchanged: the progress-card icons are
  re-resolved after the generation is applied, and open wallpaper/speed-test
  cards, queued notifications and the AstalNotifd daemon/bus subscription
  survive. `style.css` remains the bundled glass fallback and the card width
  still comes from `layout.ags-notifications.card-width`.
- Pin `ags-platform` `v1.0.0` (the Generations v3 consumer) and `contracts`
  `v0.8.0` (the Generations v3 contract).

## Unreleased — v0.2.1

- Notification cards are opaque (`background-color: @surface`) instead of
  `alpha(@surface, 0.92)`. Notifications overlay arbitrary app windows, so the
  8% transparency let the window text bleed through the card (live screenshot:
  chat text over the wallpaper-completion toast). Regression test added.

## Unreleased

- Migrate `style.css` from the legacy `@color_*` projection to the
  `palette.v1` semantic roles (`@surface`, `@on_surface`, `@primary`,
  `@error`, `@error_container`). Geometry, selectors and alpha values are
  unchanged.
- Migrate to the v2 appearance plane: `app.tsx` builds one module-level
  `createAppearance({ configDir: "ags-notifications" })`, `main()` calls
  `appearance.apply()`, and `palette-refresh` uses
  `createAppearanceRefreshHandler(appearance, work)`. `style.css` remains the
  bundled glass fallback; the app-owned work is still the progress-card icon
  re-resolution, with no new request command.
- Read the card width from `layout.ags-notifications.card-width` (fallback
  `380`) through `appearance.value()` instead of the `CARD_WIDTH` constant.
- Pin `ags-platform` `v0.9.0` (the unified Appearance consumer) and
  `contracts` `v0.7.0` (the appearance plane v2).

## v0.1.0 — 2026-10-27

- Extract the notification daemon and card stack from `ags-apps` v0.5.0 into
  the standalone `ags-notifications` repo (repo root is the app package).
- Identity: app/instance `notifications`, config dir `ags-notifications`,
  window `notifications-window`, launcher `notifications-ui`, keybind
  description “Open notifications”.
- Preserve the real v0.5.0 `palette-refresh` work behind the platform v0.3.0
  handler: re-apply the Theme pointer and re-resolve progress-card icons;
  idempotent by appearance hash; one JSON-string response.
- Preserve the open wallpaper/speed-test progress cards and the AstalNotifd
  daemon/bus subscription on refresh; no rebuild, dismissal or restart.
- Add the standalone dev flow (`AGENTS.md`, tickets, worktree guard, Makefile,
  CI, tests, `templates/ags-app/`) and the manifest/handler conformance gate.
- Pin the local-only v0.3.0 `ags-platform`/`contracts` tuple via `.dev/`.
