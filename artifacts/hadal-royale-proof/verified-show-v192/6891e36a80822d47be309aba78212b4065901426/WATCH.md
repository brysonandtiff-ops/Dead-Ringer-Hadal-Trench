# DEAD RINGER V19.2 — Compatibility surface textures

[Reviewed development source 6891e36](https://github.com/brysonandtiff-ops/Dead-Ringer-Hadal-Trench/commit/6891e36a80822d47be309aba78212b4065901426) | [Draft PR #2](https://github.com/brysonandtiff-ops/Dead-Ringer-Hadal-Trench/pull/2)

205/205 committed tests passed. Independent source-only approval. Development publication, not a production release.

## Actual gameplay

[Watch original silent WebM recording](v191-gameplay.webm) — 46 distinct decoded frames; capture metadata reports 6.826 seconds elapsed. Original file names retain V19.1 labels from the reused harness.

![Actual CPU Solo gameplay](01-v191-actual-gameplay.png)

![Together gameplay with simulated controller](02-v191-together.png)

## Matched visual comparison

Controlled CPU-rendered source comparisons, not live gameplay. Before: V19.1. After: V19.2. Actual runtime files match published source; later test-registration edits verified separately.

| V19.1 before | V19.2 after |
|---|---|
| ![Coast before](before-coast.png) | ![Coast after](after-coast.png) |
| ![Wreck before](before-wreck.png) | ![Wreck after](after-wreck.png) |
| ![High ground before](before-high-ground.png) | ![High ground after](after-high-ground.png) |

Existing material maps and bounded affine CPU texture projection improve surface appearance without changing collision, geometry or simulation. Median CPU render-call timings: coast 116 to 118 ms, wreck 88 to 93 ms, high ground 113 to 117 ms. Limited samples, not device FPS.

Final art, native models, physical controls, actual WebGL and release acceptance remain open. Exact Classic pixel restoration was not tested in this capture.

[Evidence manifest](manifest.json) | [Checksums](SHA256SUMS)
