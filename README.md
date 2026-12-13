# DEAD RINGER: HADAL // TRENCH

**Drained Seabed Prop Royale — browser slice 01.**

**Conversion status — 13 December 2026:** repository renamed, source published and nine server tests passed. Fresh browser capture is blocked in the current execution environment; no runtime screenshots or video are claimed. See [verification](docs/VERIFICATION.md).

Explore a drained abyssal basin, disguise yourself as ocean-floor props, ambush rival divers and secure the telemetry beacon. This repository contains the playable Three.js browser edition of the supplied game.

The game uses its approved obsidian, cyan and emerald identity. The Design tab includes the supplied concept image; the Play tab renders the actual game. The Godot tab contains six reference excerpts and is not a complete native project.

## Play locally

Use Node.js 20 or later. No third-party runtime packages or build step are required.

```sh
npm start
```

Open `http://localhost:8080`. The server binds to `127.0.0.1` by default; `HOST` and `PORT` can be set explicitly for another authorized environment. Serve the repository through HTTP so all local assets load under one origin. The application assets are bundled; no CDN or backend is required to play.

Move with **WASD**, turn with the arrow keys or drag across the game view, and fire with **Space**. On touch screens, use the left stick and action buttons. Walk close to a prop and press **Q** to morph. Follow the cyan beam and remain near the beacon until it reaches 100%.

Use **Save → Restart → Restore** to check recovery. Saves belong to the browser and origin where they were created. If browser storage is blocked, the game labels the save as session-only; keep the page open.

See [all controls](docs/CONTROLS.md) and [combat and prop rules](docs/COMBAT_SYSTEM.md).

## What is implemented

- A procedural 3D basin with five tidepools, a destroyer ramp and deck, vents, an oil rig and a contracting ocean wall.
- Six prop forms, anchoring, mine breach damage, coral shield regeneration and other prop powers.
- Harpoon, blade, ink clone, sonar, jet-dash and four local rival bots.
- A beacon objective and a nine-step play/save/recovery tracker.
- Keyboard, pointer and touch controls, graphics presets and procedural sound effects.
- Validated version 3 save snapshots for the player, bots, decoys and progress.

## Verify the conversion

```sh
npm test
npm run check
```

These commands check the repository and server; `npm run verify` runs both. Browser runtime checks use `npm run test:browser`, which requires Playwright as test tooling. Browser evidence and its exact scope are recorded in [verification](docs/VERIFICATION.md). Passing a source or server check does not establish real-device playability.

## Current boundary

This is a **single-player browser training slice**, with local bots. It has no online multiplayer, controller support or two-player Together Mode. The native Godot project, packaging and physical phone/controller acceptance remain open. Its training rules do not yet include a complete battle royale death/win flow.

No previous project's performance measurements or proof images certify this game. See [known limitations](docs/KNOWN_LIMITATIONS.md) and [performance evidence requirements](docs/PERFORMANCE_REPORT.md).

## Project files

| Path | Purpose |
| --- | --- |
| `index.html` | Browser entry point and interface |
| `js/dead-ringer.js` | Game rules, rendering, input, sound and saves |
| `css/dead-ringer.css` | Game-specific visual layout |
| `css/tailwind-3.4.17.min.css` | Bundled utility styles and license |
| `vendor/three-r128.min.js` | Bundled Three.js renderer and license |
| `assets/dead-ringer-hadal-trench-concept.jpg` | Supplied concept art, not runtime proof |
| `server.js` | Local static server |
| `docs/` | Current game documentation and provenance |

The [baseline](docs/HADAL_BASELINE.md) records the source and technology inventory. The [migration record](docs/MIGRATION.md) explains repository naming, retired content and history recovery. Preserve the [visual identity](docs/VISUAL_IDENTITY.md) and original artwork when developing further.
