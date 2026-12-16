# DEAD RINGER V19.5 — Directional basalt lighting

[Reviewed development source f3562ba](https://github.com/brysonandtiff-ops/Dead-Ringer-Hadal-Trench/commit/f3562ba29de951940003ccf19a7735f647f4b0d3) | [Draft PR #2](https://github.com/brysonandtiff-ops/Dead-Ringer-Hadal-Trench/pull/2)

211/211 committed tests passed. Independent source-only approval. Development publication, not a production release.

## Actual gameplay

[Original silent WebM recording](v195-gameplay.webm). Capture metadata reports 8.247 seconds elapsed and 51 frame copies; browser playback was verified. Independent frame decoding remains pending. Frame-copy count is not a distinct decoded-frame count.

![Actual CPU Solo gameplay](01-v195-actual-gameplay.png)

![Together gameplay with simulated controller](02-v195-together.png)

## Matched visual comparisons

Controlled CPU-rendered views, not live gameplay. Before: V19.4. After: V19.5. All twelve capture-bound source hashes match the published commit. Classic comparison pixels and all measured renderer counts match in all three views.

| V19.4 before | V19.5 after |
|---|---|
| ![East bank before](before-east-bank.png) | ![East bank after](after-east-bank.png) |
| ![North bank before](before-north-bank.png) | ![North bank after](after-north-bank.png) |
| ![High ground before](before-high-ground.png) | ![High ground after](after-high-ground.png) |

World-anchored directional CPU shading on the existing 24 basalt rocks improves contrast without adding geometry, materials, lights or changing collision. Median CPU render-call timings: east bank 28 to 30.5 ms, north bank 28.5 to 31 ms, high ground 126.5 to 126 ms. Limited samples, not device FPS.

The rocks remain low-poly and require richer surface detail. No real shadow maps, reflections, native GPU, physical controls or production release established.

[Evidence manifest](manifest.json) | [Checksums](SHA256SUMS)
