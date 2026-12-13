# Dead Ringer — current technology and source lineage

**Current edition:** DEAD RINGER: HADAL // TRENCH — Abyssal Hunters, version 0.2.0 browser playtest.
**Owner direction approval:** 13 December 2026, Perth.

## Current technology

| Component | Actual implementation |
| --- | --- |
| Game rules | Browser JavaScript in `js/dead-ringer.js` |
| World and characters | Procedural Three.js geometry, materials, textures and animation in `js/dead-ringer-world.js` |
| Renderer | Bundled Three.js r128 / WebGL |
| Interface | HTML, bundled Tailwind CSS 3.4.17, preserved legacy CSS and current `css/dead-ringer-hunters.css` |
| Input | Keyboard, pointer, touch and per-player Gamepad API routing in `js/dead-ringer-input.js` |
| Local players | Solo or two-player Together in one browser; no online networking |
| Audio | Procedural Web Audio effects activated by user interaction |
| Persistence | Separate schema 1 hunter Solo/Together localStorage slots with session-only fallback |
| Save integrity | Web Crypto SHA-256 where available, labeled deterministic fallback otherwise; not authentication |
| Server | Node.js built-in HTTP/filesystem libraries; Node 20+ |
| Verification | Explicit Node test files and Playwright/Chromium browser harnesses |
| Native build | None established by this repository's browser runtime |

Keep bundled dependency licenses. Running without CDN requests does not prove acceptance on every browser or device.

## Active identity

The active title, concept and palette are described in [ART_DIRECTION.md](ART_DIRECTION.md). The Mission tab is live gameplay, Art Direction is labeled concept reference, and Field Guide contains current player instructions. The hunter mission recovers the relay cell and extracts it; defeating one creature does not complete the mission.

The new save keys are `dead_ringer_abyssal_hunters_solo_v1` and `dead_ringer_abyssal_hunters_together_v1`, both schema 1. The earlier slots remain separate legacy data.

## Preserved lineage

| Item | Historical identity |
| --- | --- |
| Original uploaded HTML | `Dead-Ringer-Hadal-Trench.html` |
| Original HTML size | 4,735,432 bytes |
| Original HTML SHA-256 | `65fd7196f7fde765c4a3e95c47b9320f0a99ff620a9c076a9b6ac83defa328a9` |
| Before conversion | `385c9de45409c82e12a438e40d4b2d7a23fba533` |
| Published original-browser repairs | `15672711c10c35baedb8186761a24daeb51fa829` |
| Original proof archive | `782769a44cfa4eb85463ec13064147bbd94a4861` |
| Together WIP checkpoint | `c99185092443ebceab770c73efb317c3a29ada8a` |
| Published hunter source checkpoint | `5330ef609e83391d9fabbcc4858c93a2df64af08` |
| Repository | `brysonandtiff-ops/Dead-Ringer-Hadal-Trench` |
| Package slug | `dead-ringer-hadal-trench` |

[REFERENCE_MANIFEST.json](REFERENCE_MANIFEST.json) records the original byte-identical extraction. Its old application-script hash is provenance, not a current hunter source assertion. Original styles, renderer and concept JPG remain intact; the approved PNG is an additional exact reference.

The old prop rules, old source/media reports and Godot excerpts remain available through Git history. They are not the new game's controls or native build proof. Current source hashes, tests, capture and publication correspondence belong in [VERIFICATION.md](VERIFICATION.md); active scope and completion criteria are in [WORK_ORDER.md](WORK_ORDER.md).
