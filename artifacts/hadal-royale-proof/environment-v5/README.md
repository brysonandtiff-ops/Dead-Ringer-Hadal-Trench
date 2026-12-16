# HADAL ROYALE — Environment V5
14 December 2026, Perth time. Parent 3517cebdd02083efa26cae7ec4627f7405e362f5. Exact tested candidate: source-sha256.txt. Development preview, not GPU or release certification.

## Delivered
- Seeded instanced steel cover ribs, fasteners and surface insets; bounded flush basalt fragments outside existing cover and gameplay tidepools. Four existing non-playable skyline assemblies have additional structural detail. No collision or playable map geometry changes.
- Four quality tiers with deterministic material-data textures, roughness and tier-limited bump maps, exposure/fill and dynamic directional shadow atlases. FOLD_SAFE shadows off; PC_BALANCED 1024, PC_HIGH 1536, HORIZON_ULTRA 2048. One shared shadow atlas update per frame, including Together Mode.
- Disposed old shadow targets on quality switches and GPU-to-CPU fallback even when the replacement has no shadow-map API. Existing CPU renderer and graphics retry preserve the running match.
- Original fourteen protected file hashes match, including gameplay, input, original hunter/art, existing CPU renderer, mission, duel, server and bundled Three.js.

## Verification
- Existing S.I.R.E. visual intent schema and authorized Termux runner. Planning roles are not separately executing specialists. No independent review or art certification.
- Final npm run verify: 93/93 passed, 0 failed or skipped. Five new tests exercise quality budgets, deterministic material data, shadow resource lifecycle including CPU fallback, exact collision/pool dimensions, bounded detail and texture disposal. GPU configuration tests are fixtures, not hardware execution.
- Actual shipped pool and wall GLSL ES100 shader pairs compiled and linked with installed glslangValidator, offline only.
- Real Firefox 152.0.2 over Termux X11 loopback HTTP on final candidate: solo combat, failed WebGL retry preserved HUD/timer/canvas, resume, simulated controller Together Mode, desktop and compact layout passed. WebGL creation fails on this executor; CPU mode remains active. Desktop 1152x836 and compact 500x715 zero horizontal overflow. A prior retest driver disconnected; shortened retry passed the exact final source. No native Android browser or physical controller result.
- Eight genuine browser UI captures and four four-angle environment model sheets (16 orthographic source-model views). Eight original sampled browser frames and silent H.264 gameplay video retained. Sampled recording is not continuous animation/FPS proof. Actual GPU shadows, bump materials, physical Fold, Xbox hardware, native Godot and independent certification remain unverified.
- To try the native GPU path: serve the exact candidate using the existing server on the phone's loopback interface, open the URL directly in a native Android browser, inspect Controls / Graphics Health. Require successful WebGL pixel test before choosing higher tier; start FOLD_SAFE on Fold. No new deployment, runner or credentials required.
- No new dependencies or purchased services. Review branch only; main unchanged. Revert this commit to roll back.

Evidence and source receipts are in SHA256SUMS.
