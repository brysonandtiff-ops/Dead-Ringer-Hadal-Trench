# Dead Ringer: Hadal // Trench — Abyssal Hunters

## Project and authority

This repository contains the Three.js browser game **DEAD RINGER: HADAL // TRENCH — Abyssal Hunters**. Use existing authorized tools, preserve Git history and unrelated owner changes, and keep the separate native game repository outside routine web work. Do not create a replacement repository.

The owner approved the proposed **Abyssal Hunters** concept during this task on 13 December 2026 and requested removal of the earlier active prop direction. This authorization covers the hunter encounter, station/creature art direction, interface, local Together repairs, testing and genuine runtime evidence. It does not make generated concept art runtime proof or authorize an unrelated redesign.

## Approved identity and preserved history

Follow `docs/ART_DIRECTION.md`: navy, teal, ivory, copper and amber; industrial hunter silhouettes, a weathered deep-sea station and readable creature threats. The exact approved reference is `assets/dead-ringer-abyssal-hunters-concept.png`. Preserve its bytes and label it as concept art. This owner-approved direction supersedes the earlier active Direction 3 identity described in historical documents.

Keep the owner-supplied `Dead-Ringer-Hadal-Trench.html` provenance, original concept JPG, extracted legacy stylesheet bytes and Git history. Their original hashes remain in `docs/REFERENCE_MANIFEST.json`. These materials are historical references, not the current gameplay specification. Do not restore old prop mechanics or fictional engine-build claims into the active interface.

## Hadal Royale — separate owner-approved world art baseline

For the additive Three.js Hadal Royale mode only, follow [HADAL_ROYALE_ART_BASELINE.md](docs/HADAL_ROYALE_ART_BASELINE.md) (HADAL-ROYALE-WORLD-ART-V1, owner-approved 14 December 2026). Preserve the exact [reference PNG](docs/references/dead-ringer-royale-world-baseline-v1.png) and its [hash manifest](docs/HADAL_ROYALE_ART_BASELINE.json). This generated concept is the required quality target for world design, models/materials, lighting, environmental/player animation, water and VFX; never present it as gameplay or achieved visual quality. This does not replace the approved Abyssal Hunters mission artwork, change the original mission or duel, authorize a native port or relax release gates. Future Royale visual work must record the baseline ID, actual comparable runtime captures, model/animation proof when applicable, measured performance and outstanding differences. Route work through the existing S.I.R.E. teams and real executors, not simulated roles.

## Royale studio ownership and team routing

Use [the existing work order's current studio ownership](docs/WORK_ORDER.md#current-studio-ownership--world-art-baseline-v1) and [team assignment register](docs/HADAL_ROYALE_TEAM_ASSIGNMENTS.json) for all Hadal Royale work. Every registered production seat and overlapping studio catalogue role has an assigned area; assignments are not dispatched workers. Respect package dependencies, one writer per shared file, actual executor readiness, zero-cost consent, separate independent review and owner release authority. Do not invoke native-only or unrelated specialists outside approved scope; no simulated worker progress.

## Architecture, controls and persistence

Keep the current Three.js/browser architecture unless a further justified change is approved. Main rules live in `js/dead-ringer.js`, input routing in `js/dead-ringer-input.js`, and procedural visual construction in `js/dead-ringer-world.js`. The interface retains stable DOM and binding identifiers for compatibility. The historical identifiers `morph`, `anchor` and `clone` now bind Pressure Surge, Brace and Echo Beacon; their names are not permission to reintroduce the old mechanics.

The hunter schema is 1 with separate keys `dead_ringer_abyssal_hunters_solo_v1` and `dead_ringer_abyssal_hunters_together_v1`. Preserve legacy keys `dead_ringer_hadal_slice01_save_v3` and `dead_ringer_hadal_together_save_v1` as separate data. Validate actor and world data independently before applying a restore. Treat save changes as explicit migrations; never silently overwrite older slots.

Local Together play requires independent actors, exclusive device ownership, join/rejoin, per-player remapping, reliable pause/recovery and accurate control hints. Simulated browser gamepads do not establish physical controller or Bluetooth acceptance. The browser project and preserved Godot excerpts do not establish a native Godot build.

## Verify and report

Use Node.js 20 or later. `npm start` serves the game; `npm run verify` runs source/asset checks and explicit HTTP, input-router and hunter-save tests. `npm run test:browser` and `npm run test:browser:together` are the current browser suites. Historical prop-era harnesses are named `test:legacy:*`; do not present them as current acceptance tests.

Follow FIND → PLAN → BUILD → TEST → REPAIR → RETEST → SHOW → HARDEN → PROVE → FINISH. Repair root causes and preserve meaningful original assertions. Capture and display genuine screenshots/video when an authorized capture environment is available. Keep blocked, failed, controlled-fixture, emulated-device and physical-device results distinct. Record exact tested commit plus dirty source hashes when relevant.

Use actual authorized executors and real collaboration agents only. S.I.R.E. role registries are not live workers. The original offline `proof_vault` CLI records and verifies evidence-byte integrity; it does not certify runtime, release, an external signer or a connected cloud runner. Preserve source identity, evidence provenance and clear remaining limitations before reporting completion.

## Owner-directed visual-first development order — 16 December 2026

For future authorised game slices, prioritise the approved visual direction and actual in-game look before expanding mechanics. Establish a small functional scene foundation, then refine materials, lighting, environment, characters and UI against the locked reference. Next organise real scene nodes, rooms, platforms, collision, navigation waypoints and movement/camera paths; prove attractive, connected and usable traversal across the intended areas and independent local Together controls. Only then expand mechanics, AI, interactions and objectives throughout the connected areas rather than a single demonstration location. Complete existing safe checkpoints before beginning new work. Visual priority does not waive necessary collision foundations, critical repairs, existing safety, performance, physical-device, native asset/animation, independent-review, evidence or release gates. Preserve existing gameplay, saves and canonical artwork. The new priority is not permission to remove working mechanics or add decorative fake routes.
