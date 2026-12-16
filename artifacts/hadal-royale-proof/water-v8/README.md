# Hadal Royale — Water Optics V8
14 December 2026, Perth. Parent 0bd8c463d8bc52ab21ce2fc3ec8aca57fa6ca2a4. Exact candidate bytes recorded in source-sha256.txt. Development proof, not release certification.

## Delivered
Five superposed directional waves with analytically correct shoreline-envelope slopes; wind micro-normal ripples, angle-dependent Schlick Fresnel, procedural depth/absorption, distorted synthetic seabed detail, moving caustic-like glints and broken shoreline foam. Wall material includes layered flow, slope shading and shoreline turbulence. These approximate water optics; there is no physical fluid solver, actual scene reflection/refraction pass or changed water physics. Original water displacement bounds, pool footprints, combat and ripple tells remain preserved.
CPU compatibility uses deterministic view-dependent optical textures, projected over near-clipped displaced triangles inside the exact pool footprint. Adaptive texture size 32/64/96, bounded mesh, cached time/view samples and old crest fallback if Canvas2D texture functions are unavailable. GPU path uses corresponding procedural shading. No new dependencies.

## Verification
- S.I.R.E. visual-intent schema and existing authorized Termux executor used; independent art/team workers not connected.
- Full npm run verify: 107/107 passing, zero failed/skipped. Four new tests verify analytic wave slopes, deterministic view/time/depth optical variation, affine texture projection and actual CPU scene projection with controlled Canvas command fixtures. Seventeen protected source/art files match.
- Actual two custom GLSL ES100 material pairs compile/link offline; WebGL initialization remains unavailable in Termux Firefox. No full GPU material or physical device FPS claim.
- Final real Firefox 152.0.2 via WebDriver over local HTTP: Solo, firing, pause, failed WebGL retry preserving match, resume, simulated standard-controller Together and compact layout passed. Eight real gameplay/UI screenshots. Three source-scene optical water inspection screenshots. Four sampled actual match frames and separate 40-frame water scene animation at a controlled 10 Hz sample clock. Both videos silent; the water clip is a source-render inspection, not gameplay, GPU or fluid physics proof. Original frames retained.
- Performance trade-off: current uncontrolled browser median CPU submission was around 115–116 ms, cadence 8.3 Hz; V7 recorded around 97–98 ms and 9.6–9.7 Hz. These are different match runs, not a controlled benchmark or display FPS. The new optical fallback is heavier; hardware GPU and further CPU optimization remain necessary.
- No changes to the V7 map, rules, original mission, duel, inputs, saves, approved art or bundled engine. No spending, deployment or main promotion. Rollback: revert this isolated review-branch commit.

Evidence integrity: SHA256SUMS. Independent review, GPU, real Android and Xbox and release gates remain open.
