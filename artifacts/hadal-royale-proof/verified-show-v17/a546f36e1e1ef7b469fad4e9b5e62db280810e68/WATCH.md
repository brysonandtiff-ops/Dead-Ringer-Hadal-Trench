# DEAD RINGER V17 - Watch the cinematic lighting update

Published draft source: [a546f36](https://github.com/brysonandtiff-ops/Dead-Ringer-Hadal-Trench/commit/a546f36e1e1ef7b469fad4e9b5e62db280810e68) | [PR #2](https://github.com/brysonandtiff-ops/Dead-Ringer-Hadal-Trench/pull/2). 183/183 committed tests passed; independent source review approved.

The GIFs below are reduced-resolution silent moving previews. They avoid opening raw MP4 bytes as text. The original recordings and full-quality playback copies remain available. Actual gameplay uses CPU compatibility.

## Actual V17 gameplay

![Actual gameplay at the 10-second checkpoint](01-v17-actual-gameplay.png)

![Actual V17 gameplay moving preview](gameplay-preview.gif)

[Full 15.4-second MP4](v17-gameplay.mp4) | [Original WebM](v17-gameplay.webm)

## Matched visual comparison: V16 to V17

Controlled source render fixtures, not live gameplay. Exact V16 modules and HTTP-verified V17 candidate bytes independently bound; camera, geometry and simulation time matched.

| V16 before | V17 after |
|---|---|
| ![V16 wreck](before-wreck.png) | ![V17 wreck](after-wreck.png) |
| ![V16 coast](before-coast.png) | ![V17 coast](after-coast.png) |
| ![V16 high ground](before-high-ground.png) | ![V17 high ground](after-high-ground.png) |

## Complete source lighting interval

![Controlled lighting-cycle preview](lighting-preview.gif)

[11.9-second playback copy](v17-light-cycle.mp4) | [Original WebM](v17-light-cycle.webm). The three existing light intensities return to their exact initial values after the 0–12s source interval; 275 source samples and 123 distinct decoded frames. No zero-dropped-frame or native animation certification.

## Together mode

![Actual Together browser test with simulated controller](02-v17-together.png)

Existing 62 collision solids, V16 materials, pool/shore geometry and route cues are preserved. Three light fixtures reused; no new geometry, textures or postprocess passes. The matched CPU render-call medians were 107 to 109.5ms, 88 to 87.5ms and 114 to 113ms. No device FPS or performance win claim.

Hardware WebGL, physical controller/phone, final art and release remain open. This is evidence only; no release.

[Manifest](manifest.json) | [SHA-256 checksums](SHA256SUMS)
