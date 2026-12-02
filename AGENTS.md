# AGENTS.md — ags-notifications operating contract

Canonical agent instructions for this repo. Claude (`CLAUDE.md` symlinks here),
OpenCode and every BMAD/OpenSpec skill must follow this.

## 1. Evidence rule (hard requirement)

No suggestion "in the air". Every technical claim, recommendation or design
decision carries testable evidence: a file path + line range, a commit SHA, a
URL + quoted section, or an executed command with its result.

Format: non-trivial claims get `Evidence:` and `Verify:` lines. If evidence
does not exist yet, write `Evidence: MISSING — run <X>` and do not present the
claim as fact. Prefer executed output over recalled text.

## 2. What this repo is

`ags-notifications` is the standalone notification daemon and top-right stack
extracted from `ags-apps` v0.5.0. The repo root is the app package: `app.tsx`
lives at the root, never in a subdirectory.

Identity is single-valued and enforced by `app.manifest.json`:

```text
app=notifications  instance=notifications  configDir=ags-notifications
mode=live          holdsUnsavedState=false
```

- Window: `notifications-window`; launcher: `notifications-ui`; keybind
  description: “Open notifications”.
- The app HOSTS `org.freedesktop.Notifications` through AstalNotifd. It probes
  `NameHasOwner` before acquiring the daemon so a foreign daemon (dunst) makes
  it exit cleanly instead of tearing down. Do not remove that probe.
- No app imports another app. Depend on `ags-platform` (and `contracts` at test
  time only), never on a sibling app repo.
- The runtime is the only appearance-refresh trigger. Do not subscribe to
  `wallpaper.state` for palette application and do not invent a palette event.

## 3. Ticket flow

All work starts as a ticket in `tickets/` (`_template/`, vocab + rollup in
`INDEX.md`, flow in `LIFECYCLE.md`). App-local work is ticketed here; cross-app
program work stays in `ags-apps` until archive.

Never work on main: `scripts/worktree-guard.sh check-clean` before starting and
`scripts/worktree-guard.sh create <id> <slug>` to branch + worktree. Record
`worktree=` and `branch=` in the ticket. Keep changes small, verifiable and
committable; never mix planning edits with implementation in one turn.

## 4. Local gates vs stock CI

**Local is authoritative for typecheck.** CI runs only stock-runner jobs
(`ubuntu-latest`): `make test`, `make conformance` and `make drift`. There is
no self-hosted runner and no CI secret dependency.

- `make test` — pure unit tests. Node only; nothing imports `gi://*` or `ags/*`.
  Runs `tests/unit.test.mjs` and the real card-model suite.
- `make conformance` — manifest identity, live handler and template gate.
- `make drift` — shared event client against the canonical `contracts` tuple,
  plus the daemon/bus and non-destructive refresh invariants.
- `make typecheck` — LOCAL: needs `ags` on PATH plus GIR/Astal; generates
  machine-specific `@girs/` and `env.d.ts` (gitignored).
- `make bundle` — LOCAL: `ags bundle app.tsx build/ags-notifications.js`.
- `make gates` — all of the above.

The platform tuple is `ags-platform` v1.9.0 / `contracts` v0.12.0, local-only
in this run. `.dev/` is gitignored; never commit a fetched platform,
`node_modules/`, `@girs/`, generated `tsconfig.json` or bundle output.

Icons come from the live runtime source, not the vendored registry. This app
authors ONE `icon-consumer.yaml` (doc 118 §4): the manifest owns the
`progress-cards` panel and its `card-picture` / `card-check` slots
(`wallpaper-progress`, `dark-glass`, literal variants). `make consumer` builds
`icon-consumer.json` + `consumer-registry.json` from it with python3 + PyYAML
(the app ships no YAML parser), `make consumer-check` fails on drift, and
`ui/NotificationsWindow.tsx` resolves the card glyphs through the slot lookup
(`lib/consumer.ts`, `lib/consumer-model.ts`) instead of naming the group or
surface. `tests/icon-consumers.test.mjs` validates the manifest, the corpus
facts, the registry names and the slot lookup.

## 5. Release

Releases are immutable annotated tags (`v0.1.0`, …). A published tag is never
moved. Installed tags are read-only; writable state lives under XDG paths, never
inside the tag. Tag only after `make gates` passes, and record the evidence in
the release ticket.

## 6. Appearance-refresh invariants

The platform's `createAppearanceRefreshHandler(appearance, work)` is
executed by tests, and the app keeps only the derived palette-refresh work:

- exactly one JSON-string response per request, through the platform helper;
- the request is `["appearance-refresh", "<genHash>"]` and the requested
  generation is applied before the registry-backed progress-card icons are
  re-read; the work never calls `theme.apply()` or `skin.apply()`;
- the response names the exact requested generation (`{"applied":"<genHash>"}`,
  or a generation-bound deferred/failed); `{"ok":true}` is never emitted;
- idempotent by generation hash; a thrown refresh is not recorded as applied;
- the real v0.5.0 work is preserved: open wallpaper/speed-test progress cards,
  queued notifications and the AstalNotifd daemon/bus subscription survive;
  the refresh never rebuilds, dismisses or quits anything;
- `wallpaper.state` stays progress/status only.

`make conformance` asserts these source invariants and the platform
`checkAppRepo` template gate. Do not weaken them to make a test pass.
