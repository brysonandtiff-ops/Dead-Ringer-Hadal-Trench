# DEAD RINGER V19.4 — Fractured basalt scenery

[Reviewed development source bc6f7e7](https://github.com/brysonandtiff-ops/Dead-Ringer-Hadal-Trench/commit/bc6f7e70e7f7271b2c3453bed9c03ea9f8a5cd68) | [Draft PR #2](https://github.com/brysonandtiff-ops/Dead-Ringer-Hadal-Trench/pull/2)

209/209 committed tests passed. Independent source-only approval. Development publication, not a production release.

## Actual gameplay

[Watch the original silent WebM recording](v194-gameplay.webm) — 48 distinct decoded frames; capture metadata reports 7.005 seconds elapsed.

![Actual CPU Solo gameplay](01-v194-actual-gameplay.png)

![Together gameplay with simulated controller](02-v194-together.png)

## Matched visual comparisons

Controlled CPU-rendered views, not live gameplay. Before: V19.3. After: V19.4. All eleven capture-bound source hashes match the published commit; Classic comparison pixels match exactly in all three views.

| V19.3 before | V19.4 after |
|---|---|
| ![East bank before](before-east-bank.png) | ![East bank after](after-east-bank.png) |
| ![North bank before](before-north-bank.png) | ![North bank after](after-north-bank.png) |
| ![High ground before](before-high-ground.png) | ![High ground after](after-high-ground.png) |

Twenty-four existing rock meshes use deterministic fractured shapes and varied heights, remaining outside the playable circle. Existing geometry count, triangle budget, materials, collision and routes remain unchanged. Median CPU render-call timings: east bank 28 to 28 ms, north bank 27 to 28 ms, high ground 117 to 100.5 ms. Limited measurements, not device FPS or a certified performance improvement.

The rocks remain low-poly. No playable terrain expansion, native GPU, physical controls or production release is established.

[Evidence manifest](manifest.json) | [Checksums](SHA256SUMS)
