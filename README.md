# DEAD RINGER: HADAL // TRENCH

**Drained Seabed Prop Royale — browser slice 01.**

**Verification status — 13 December 2026:** repository renamed, browser game converted and the tested repairs published to `main` at [`1567271`](https://github.com/brysonandtiff-ops/Dead-Ringer-Hadal-Trench/commit/15672711c10c35baedb8186761a24daeb51fa829). The recorded checks total **56 passes**: 9 HTTP, 12 core browser, 17 recovery/input and 18 controlled mechanics checks. Genuine runtime screenshots, desktop/touch recordings and generated game audio are available. See [verification](docs/VERIFICATION.md) for exact source identity, test methods and publication correspondence.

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

These commands check the repository and server; `npm run verify` runs both. Browser checks require Playwright and an available Chromium executable:

```sh
npm run test:browser
TEST_PHASE=retest node scripts/browser-extended.cjs
node scripts/browser-mechanics.cjs
```

Set `CHROMIUM_EXECUTABLE_PATH` to the browser binary when it is not found automatically. The extended suite tests persistence, graphics, input and explicitly injected error conditions. The mechanics suite runs real rendering with controlled player/bot fixtures and a controlled clock; it is not a natural playthrough.

[Verification](docs/VERIFICATION.md) records the actual source hashes, results and genuine screenshots/video. These browser runs use software WebGL and automated keyboard/pointer/touch input. They establish browser behavior, not physical-device or native-engine certification.

## Runtime evidence

[Watch the 42-second runtime video](artifacts/dead-ringer-proof/dead-ringer-end-to-end.mp4).

These are captures of the actual game in Chromium with software WebGL and automated input. The phone-sized view is browser emulation, not a physical-phone acceptance test. The video combines desktop and touch recordings; the desktop segment includes actual game audio with approximate synchronization, and the phone segment is silent. [Media provenance](artifacts/dead-ringer-proof/media-export.json) records the sources and edits.

![Actual Dead Ringer desktop runtime](artifacts/dead-ringer-proof/dead-ringer-desktop.png)

![Actual Dead Ringer phone-sized browser runtime](artifacts/dead-ringer-proof/dead-ringer-phone.png)

[Desktop recording](artifacts/dead-ringer-proof/dead-ringer-gameplay.webm) · [Touch recording](artifacts/dead-ringer-proof/dead-ringer-touch.webm) · [Captured game audio](artifacts/dead-ringer-proof/dead-ringer-runtime-audio.webm)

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
