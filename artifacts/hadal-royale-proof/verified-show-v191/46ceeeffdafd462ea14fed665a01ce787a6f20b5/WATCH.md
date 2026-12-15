# DEAD RINGER V19.1 — Abyssal Depth

[Reviewed development source 46ceeef](https://github.com/brysonandtiff-ops/Dead-Ringer-Hadal-Trench/commit/46ceeeffdafd462ea14fed665a01ce787a6f20b5) | [Draft PR #2](https://github.com/brysonandtiff-ops/Dead-Ringer-Hadal-Trench/pull/2). 204/204 committed tests passed. Independent source-only review approved. Not a release.

## Actual gameplay

![Actual CPU browser gameplay preview](gameplay-preview.gif)

[Full 6.20-second MP4](v191-gameplay.mp4) | [Original silent WebM](v191-gameplay.webm)

![Actual Solo browser gameplay](01-v191-actual-gameplay.png)

![Together browser gameplay with simulated second controller](02-v191-together.png)

44 distinct original decoded frames. Reduced-resolution GIF is a derivative of the actual recording, not generated imagery.

## Matched visual comparison

These are controlled CPU-rendered environment views, not live gameplay. Exact Git V19 modules and HTTP-verified V19.1 candidate modules ran in separate lexical roots, using identical cameras, scene geometry, time and light intensities. Classic selection reproduced the exact V19 PNG pixels at all three views.

| V19 before | V19.1 after |
|---|---|
| ![Coast before](before-coast.png) | ![Coast after](after-coast.png) |
| ![Wreck interior before](before-wreck.png) | ![Wreck interior after](after-wreck.png) |
| ![High ground before](before-high-ground.png) | ![High ground after](after-high-ground.png) |

Modest changes to ocean-wall colours, wet basalt, steel and copper. All 62 solids, six textures, three room lights, original route markers, movement, combat and saves remain. No new geometry or postprocess. The enhanced shader passed offline linking only.

The eight interleaved CPU render-call samples per view/version give medians coast 115.5 to 117.5ms, wreck 83.5 to 88ms and high ground 107.5 to 112.5ms. Identical draw counts, slight observed extra cost; not hardware FPS or an optimization claim.

## Owner's new development order

Visuals first, scene nodes and movement routes next, then mechanics throughout the connected areas. See [project instructions](https://github.com/brysonandtiff-ops/Dead-Ringer-Hadal-Trench/blob/46ceeeffdafd462ea14fed665a01ce787a6f20b5/AGENTS.md). Existing mechanics and safety/approval gates are preserved.

Actual Firefox CPU compatibility only. Simulated controller, not physical Fold/Xbox acceptance. Final art quality, hardware WebGL, real performance, cloud vault and release remain unverified.

[Evidence manifest](manifest.json) | [Checksums](SHA256SUMS)
