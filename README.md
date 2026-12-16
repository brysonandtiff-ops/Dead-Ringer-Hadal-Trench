# DEAD RINGER: HADAL // TRENCH — Abyssal Hunters

**Version 0.2.0 — browser playtest.**

Enter the abandoned R-7 station, face the creatures of the trench, recover its relay power cell and return to extraction. Abyssal Hunters is the owner-approved direction for the existing Three.js browser game: industrial diving armor, a weathered research station, cold teal depths and warm amber lights.

**Current verification:** all **81 functional checks pass**: 35 Node, 22 Solo browser and 24 Together browser. Genuine screenshots and an 82-second video show the current game, complete Solo/Together missions and a phone touch demonstration. The reports distinguish controlled fixtures, simulated controllers and browser touch emulation from physical-device acceptance; see [verification](docs/VERIFICATION.md).

## Hadal Royale — Last Signal Standing (development vertical slice)

Select **HADAL ROYALE** from the mission or duel. This is a new local Three.js battle royale candidate: eight contestants (Solo vs seven AI rivals or two local competitive players vs six AI rivals), a 200 m animated ocean-wall mesh, six functional morph families, tidepool tells, three weapons, separate local input bindings and a final extraction beacon. The current playable circle starts at 48 m radius; scenery landmarks beyond it are not walkable vertical tiers. Original mission and duel remain available.

The [Hadal Royale direction and acceptance record](docs/HADAL_ROYALE.md) documents the labelled CPU 3D compatibility fallback for unavailable WebGL and the responsive touch layout. Full Node verification passed 75/75 on the repaired checkout; [fresh Firefox browser evidence](artifacts/hadal-royale-proof/cpu-compatibility-recheck/README.md) confirms compatibility-mode solo startup, firing, pause/resume and controls on the Termux executor. Native WebGL, real Android touch/Xbox and multiplayer networking remain separate gates. Historical 81-check mission and 51-check duel evidence does not certify the new battle royale. Use FOLD_SAFE as the default quality target; no FPS claim.

**Visual Pass V2:** fractured seabed, wet industrial panels, reflective pools, moving ocean-wall currents and compatibility-mode contact shadows. [Fresh evidence](artifacts/hadal-royale-proof/visual-pass-v2/README.md) records 78/78 Node tests, two offline GLSL shader pairs and genuine Firefox CPU-mode match captures. No GPU/60 FPS or physical-input certification is claimed.

**Art Pass V3:** existing diver armor fittings, three equipped fictional weapon models, skyline detail, live loadout lobby and refined HUD. [82/82 tests and visual proof](artifacts/hadal-royale-proof/art-pass-v3/README.md), including nine four-angle model sheets and actual CPU-mode solo/simulated Together captures. Original gameplay and art reference preserved; no native GPU or hardware certification.

**Graphics V4:** improved close-range armour projection, measured graphics diagnostics and safe WebGL retry. [88/88 tests and runtime proof](artifacts/hadal-royale-proof/graphics-v4/README.md). The failed WebGL retry preserved the existing match; CPU compatibility remains active on the test executor. Real GPU/physical-device acceptance remains outstanding.

**Environment V5:** detailed industrial surface fittings and seabed, enhanced scenic landmarks, procedural material maps and tier-controlled GPU shadows. [93/93 tests and actual compatibility-mode proof](artifacts/hadal-royale-proof/environment-v5/README.md). Native GPU rendering, physical devices and independent review remain unverified.

**Tides V7:** four playable sector encounters, eight connected routes, tessellated animated shallow water, shoreline foam and storm-wall motion, improved texture layers. [103/103 checks and actual CPU-mode proof](artifacts/hadal-royale-proof/tides-v7/README.md). The basin remains a 96 m development slice; full GPU and physical hardware acceptance are not verified.

**Water Optics V8:** five directional waves, micro-ripples, depth tint, Fresnel, procedural seabed distortion and moving foam; adaptive optical texture projection in CPU mode. [107/107 tests and current water proof](artifacts/hadal-royale-proof/water-v8/README.md). Actual GPU and full fluid simulation remain unverified/not implemented, respectively.

**World Art Baseline V1:** [owner-approved Hadal Royale visual target](docs/HADAL_ROYALE_ART_BASELINE.md) with exact concept PNG, world/model/material/animation/VFX acceptance criteria and proof rules. The current game is not yet at that visual quality; original mission art remains locked separately.

**Studio ownership:** [15 project areas and all existing S.I.R.E. game-role assignments](docs/WORK_ORDER.md#current-studio-ownership--world-art-baseline-v1). [Complete machine-readable register](docs/HADAL_ROYALE_TEAM_ASSIGNMENTS.json): 82 production seats and 214 overlapping catalogue definitions, not active staffing. Existing executor, art, GPU, hardware and independent release gates remain binding.

**Wreck V9:** enterable lower hull, 4m deck and two ramps in a separate Solo/Together traversal preview; completed-frame PNG and continuous browser video controls. [119/119 tests and live capture evidence](artifacts/hadal-royale-proof/wreck-v9-capture/README.md) · [capture contract](docs/HADAL_BROWSER_CAPTURE.md). CPU compatibility proof only, not native GPU or finished art.

**Wreck V10:** connected cargo, engineering and control compartments, detailed industrial fittings, weathered material maps, coastal pools and preview-only footsteps/splashes. [123/123 tests and actual browser/capture proof](artifacts/hadal-royale-proof/wreck-v10/README.md). This remains a non-combat 48m traversal preview with a 4m deck, not full competitive world or GPU certification.

## Pressure War — local competitive arena (development preview)

Select **PRESSURE WAR PvP** in the mission header. The new third-person split-screen duel uses the existing hunter art and input router, three pressure-powered weapons, contested recharge vents, directional guard and a contracting pressure field. First to three round wins; simultaneous knockouts are draws. Two local players are required. The original mission and save slots are unchanged, and arena remaps use a separate storage namespace.

The arena is a development preview; the recorded 81 mission checks and existing video do **not** certify this new mode. See [Pressure War design and acceptance](docs/PRESSURE_WAR.md). Online matchmaking, physical controllers, native Godot and new arena runtime capture remain separate gates.

## Play locally

Use Node.js 20 or later. The game has no third-party runtime package installation or build step.

```sh
npm start
```

Open the address printed by the server (default port 8080). The default bind address is `127.0.0.1`; set `HOST` and `PORT` explicitly for another authorized environment. Serve the game through HTTP so its local assets share one browser origin. Three.js, styles and game assets are bundled.

### Your hunter's kit

| Action | Default keyboard control |
| --- | --- |
| Move | WASD |
| Aim | Drag the game view or use the left/right arrow keys |
| Harpoon / reload | Space / R |
| Pressure surge | Q |
| Brace | L |
| Trench blade | V |
| Echo beacon | E |
| Sonar | F |
| Jet dash | Shift |

The on-screen stick and action buttons support touch input. Open **Controls** to assign devices, inspect current bindings or remap actions for either hunter. A standard controller's left stick moves and right stick aims; Menu joins or reconnects. Browser recognition and mapping vary by controller, so use the displayed bindings for custom devices.

**Together** is local play in one browser with two views and two actors. It is not online multiplayer. Real hardware acceptance remains a separate verification step.

### Mission, reference and field guide

The **Mission** tab contains the running game. **Art Direction** displays the approved concept as a reference, clearly labeled as concept art. **Field Guide** contains mission notes, threat cues and controls rather than engine code excerpts. The interface keeps the viewport prominent and allows browser zoom.

Use **Save → Restart → Restore** to recover a run. Saves belong to the browser origin that created them. The new save slots use schema 1:

- Solo: `dead_ringer_abyssal_hunters_solo_v1`.
- Together: `dead_ringer_abyssal_hunters_together_v1`.

The earlier `dead_ringer_hadal_slice01_save_v3` and `dead_ringer_hadal_together_save_v1` slots remain separate legacy data. They must not be overwritten or interpreted as hunter saves. If persistent storage is unavailable, follow the game's session-only recovery message.

## Verification

```sh
npm run verify
npm run test:browser
npm run test:browser:together
```

`npm run verify` runs source/asset checks and the explicit HTTP, input-router and hunter-save test files. The save tests evaluate actual shipped validation code with controlled fixtures; they do not establish browser rendering.

The current browser commands require Playwright and a compatible Chromium executable. Set `CHROMIUM_EXECUTABLE_PATH` when needed. `npm run test:browser:all` runs the current hunter and Together suites. Reports distinguish direct player-visible input from simulated gamepads, controlled clocks and world fixtures. Browser emulation does not establish physical-phone, Bluetooth or controller-hardware acceptance.

Historical harnesses remain available under `test:legacy:browser`, `test:legacy:extended` and `test:legacy:mechanics`. Their original rules belong to the earlier game and matching historical source revisions; they are not the current hunter acceptance suite. Preserve earlier failing reports and genuine captures unchanged.

## Art direction and evidence

The owner approved **Abyssal Hunters** on 13 December 2026. [Art direction](docs/ART_DIRECTION.md) records the exact concept hash, palette, character and station requirements, and reference-to-runtime boundaries. It supersedes the earlier active prop direction. Original artwork and migration provenance are preserved.

The archived [Together work-in-progress record](docs/TOGETHER_WORK_IN_PROGRESS.md) retains the 18/20 baseline and its unresolved findings at that checkpoint. [Current verification](docs/VERIFICATION.md) records the hunter work. The separate [historical conversion record](docs/HISTORICAL_CONVERSION_VERIFICATION.md) and `artifacts/dead-ringer-proof/` describe the preceding game. New runtime proof must identify the hunter source it actually exercised.

[Watch the genuine 82-second runtime video](https://chatgpt.com/library?file_id=libfile_453b82a15c1c8191b6c7ee2df3af8b11&account_id=personal). The attachment requires file-owner access. It contains actual canvas gameplay and game audio; [video provenance](docs/VIDEO_PROVENANCE.md) identifies complete missions, emulated input, edits, software-rendering limits and exact hashes.

![Actual Abyssal Hunters desktop game](artifacts/hunters-proof/hunters-initial-scene.png)

[Portrait Together view](artifacts/together-proof/hunters/together-portrait.png) · [Phone touch view](artifacts/hunters-proof/hunters-phone-touch.png)

S.I.R.E.'s original offline proof CLI was executed to capture and verify the completed video. Its result is **ANCHORED_INTEGRITY_ONLY**; runtime/release certification flags remain false. It is not independent signing authority or a claim that a cloud runner executed the game.

## Project structure

| Path | Purpose |
| --- | --- |
| `index.html` | Mission interface, art reference and field guide |
| `js/dead-ringer.js` | Hunter rules, encounter, sound, UI and saves |
| `js/dead-ringer-input.js` | Independent input assignment and per-player bindings |
| `js/dead-ringer-world.js` | Procedural station, hunter and creature visuals |
| `css/dead-ringer-hunters.css` | Active navy/teal/ivory/copper/amber interface |
| `assets/dead-ringer-abyssal-hunters-concept.png` | Exact approved concept reference; not runtime proof |
| `server.js` | Bounded local static server |
| `tests/` and `scripts/` | Source, HTTP, validation and browser verification |

The retained legacy stylesheets, original concept JPG and [reference manifest](docs/REFERENCE_MANIFEST.json) preserve the migration baseline. The [migration record](docs/MIGRATION.md) explains naming and history recovery.

## Scope still requiring separate proof

Native Godot builds and packaging, real phone performance, physical controllers and Bluetooth, online networking, independent release review and device accessibility acceptance are not established by this browser playtest. Approved concept art is not evidence that every detail has reached the live scene.
