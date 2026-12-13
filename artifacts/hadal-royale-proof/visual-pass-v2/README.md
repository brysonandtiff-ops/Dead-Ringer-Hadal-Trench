# HADAL ROYALE — Visual Pass V2
14 December 2026, Perth time. Base 9494a89b59434ca6ff622a640f3cac0b2ab08c5f.
This pass follows the S.I.R.E. typed visual intent (visual-intent.json); automated aesthetic grading is not implemented and no independent art grade is asserted.

## Changes
- Replaced the compatibility renderer's straight ground grid with deterministic projected basalt patches, fractured seams, wet sheen and contact shadows. All are visual surface treatments using existing world geometry.
- Upgraded existing steel and rust materials with a shared procedural panel/patina map and tier-limited bump response. CPU projection uses physical box faces rather than diagonal triangle seams, with depth/viewport-clipped panel detailing.
- Layered storm curtains, animated current ribbons, shoreline mist, reflective shallow-pool shading and edge highlights. Static water reflections do not introduce fake moving-mimic radial tell rings. Existing gameplay ripple/weapon effects and 200m wall dimensions remain.
- Preserved the original meshes, cover extents, pool locations, collision, weapon balance, AI, controls, game modes, mission artwork, saves and bundled Three.js. No new standalone 3D models, assets or clips. CPU fallback remains reduced-detail; WebGL remains the preferred path.

## Verification
- Fresh npm run verify: 78 passed, 0 failed, 0 skipped (75 prior plus three visual projection, geometry and viewport checks).
- glslangValidator 16.3.0: standalone GLSL ES100 compile/link of the actual two ShaderMaterial pairs, including the injected built-in declarations. Not GPU runtime evidence.
- Existing eight protected sources/assets match all recorded SHA-256 hashes. Changed production and test source hashes are in source-sha256.txt; the evidence captures are bound to those exact bytes before the documentation/evidence commit.
- Fresh Firefox 152.0.2 via geckodriver and HTTP on the owner's connected Termux X11 executor: lobby/start, movement/fire (ammo 12/12 to 8/12, shield/pressure changes), pause/resume and controls passed. No application JS exception was observed in the filtered log; one browser-internal shutdown TypeError was logged.
- Five original runtime PNGs; previous baseline at artifacts/hadal-royale-proof/cpu-compatibility-recheck/phone-firefox-combat.png. MP4 is a 960x696 H.264 silent sampled capture of 12 consecutive actual WebDriver screenshots over 6.505 seconds, encoded at 12fps with measured capture intervals (6.75-second output). It is not continuous video or evidence of renderer FPS. Original sampled frames are retained on the authorized phone in the test directory, and not represented as native Android capture.
- Physical Galaxy Fold Android browser, Xbox hardware, measured performance, full-quality WebGL, independent review, expanded map verticality, online multiplayer and native Godot remain not verified. Do not certify or merge based only on these results.
- Rollback: revert the visual-pass commit on the existing review branch; no save migration or changed game rules.

All commands and evidence were run without new dependencies or credits. See SHA256SUMS for media and receipts.
