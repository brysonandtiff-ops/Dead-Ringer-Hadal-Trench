# DEAD RINGER V19.3 — Industrial portal architecture

[Reviewed development source 40db5e1](https://github.com/brysonandtiff-ops/Dead-Ringer-Hadal-Trench/commit/40db5e175cc7669a93076711197bd9209cf6426d) | [Draft PR #2](https://github.com/brysonandtiff-ops/Dead-Ringer-Hadal-Trench/pull/2)

207/207 committed tests passed. Independent source-only approval. Development publication, not a production release.

## Actual gameplay

[Watch the original silent WebM recording](v193-gameplay.webm) — 46 distinct decoded frames; capture metadata reports 7.072 seconds elapsed.

![Actual CPU Solo gameplay](01-v193-actual-gameplay.png)

![Together gameplay with simulated controller](02-v193-together.png)

## Matched visual comparisons

Controlled CPU-rendered views, not live gameplay. Before: V19.2. After: V19.3. All ten capture-bound source hashes match the published commit; Classic comparison pixels match exactly in all three views.

| V19.2 before | V19.3 after |
|---|---|
| ![Coast before](before-coast.png) | ![Coast after](after-coast.png) |
| ![Wreck before](before-wreck.png) | ![Wreck after](after-wreck.png) |
| ![High ground before](before-high-ground.png) | ![High ground after](after-high-ground.png) |

Twelve angled braces and overhead casing pieces use two instanced batches and existing materials. All 62 collision solids and the original routes remain unchanged. Median CPU render-call timings: coast 113 to 114.5 ms, wreck 96.5 to 99.5 ms, high ground 106.5 to 104.5 ms. Limited measurements, not device FPS or certified performance improvement.

This is an incremental architectural improvement, not final art. Native GPU, physical controls and production release remain unverified.

[Evidence manifest](manifest.json) | [Checksums](SHA256SUMS)
