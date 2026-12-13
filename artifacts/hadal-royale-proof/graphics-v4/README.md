# HADAL ROYALE — S.I.R.E. Graphics V4
14 December 2026, Perth time. Parent dbf1c20b3e918b6acb01b029471f346ed6d0b0b7. Exact candidate source bytes: source-sha256.txt. Engineering preview, not GPU or release certification.

## Delivered
- CPU projection separates disconnected baked material pieces into individual hulls in close/inspection views rather than bridging them. Quantized per-frame shading cache, per-piece shading and bounded polygon budget. No change to original rig, meshes, game rules, collision, input or saves.
- Graphics Health section in existing controls: renderer readiness, buffer dimensions, recent render submission timings and explicitly non-FPS cadence. WebGL candidate initialization requires an actual shader draw and verified pixel readback. Failed candidates are disposed. User-initiated retry retains the current CPU canvas and match when WebGL is unavailable.
- Context-loss/render-error recovery path can switch from WebGL to CPU and pause a running match. Successful GPU startup, physical context-loss recovery and shader rendering on a real GPU remain NOT RUN in this environment.

## Proof
- S.I.R.E. visual intent schema passed; Git Stop commit/push gates required. Connected Termux executor ran source and browser tests. No independent art team or independent certification asserted.
- Full npm run verify: 88/88 passed, 0 failed/skipped. Six new tests cover valid/invalid readback, target lifecycle, candidate rejection, bounded timing, disconnected geometry and finite projections. WebGL success/failed-readback unit tests use controlled renderer fixtures, not a real GPU.
- Thirteen protected source/asset hashes match. Original mission, duel, Royale rules, input, approved artwork, actor and world geometry untouched.
- One matched controlled Node projection benchmark per source, identical 40-frame scene after warmup: median 65.5830 to 54.8833 ms (16.3% lower), p95 108.7034 to 75.4679 ms. The command sink excludes actual Canvas2D painting; not a universal speedup or physical FPS measurement. Results and benchmark source retained.
- Real Firefox 152.0.2 via WebDriver on Termux X11: solo combat, pause, graphics retry refusal with identical canvas, timer and player HUD, resume and simulated Together firing passed. Desktop 1152x836 and compact 500x715 layout: no horizontal overflow; desktop start button fully visible. Actual WebGL remains unavailable. Live CPU submission cadence in the captured controls report was 11.2–11.6 Hz; not display FPS. Physical Android touch, Galaxy Fold, Xbox and independent review not verified.
- Eleven actual UI screenshots and two four-angle rig inspection sheets (actual source models, CPU projection). Twelve original sampled gameplay frames and a silent 7.25-second H.264 recording retained. The sampled recording is not continuous animation or performance proof. Browser-internal shutdown exception noted; no application exception observed in filtered log.
- No new dependencies, purchases, main-branch promotion or release certification. Roll back by reverting this review-branch commit.

See SHA256SUMS for evidence integrity.
