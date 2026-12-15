# DEAD RINGER V16 - Watch the visual update

Published game: [7871a3e](https://github.com/brysonandtiff-ops/Dead-Ringer-Hadal-Trench/commit/7871a3e6e30b9c3ecb05bd42fb1782ebcf1e194d) | [Draft PR #2](https://github.com/brysonandtiff-ops/Dead-Ringer-Hadal-Trench/pull/2). 178 regression tests passed; independent source review approved.

The pictures and animated GIFs below render as images rather than opening raw MP4 bytes. GIFs are smaller silent derivatives; original videos remain available. Actual gameplay uses the CPU compatibility renderer. Final art and hardware acceptance are not certified.

## Actual V16 gameplay

![V16 actual gameplay](01-v16-actual-gameplay.png)

![V16 moving gameplay preview](gameplay-preview.gif)

[Full 15.25-second gameplay MP4](v16-gameplay.mp4) | [Original WebM](v16-gameplay.webm)

## Coast and material comparison

Matched camera engineering fixtures, not gameplay; exact earlier baseline module isolation was not independently validated.

| Before fixture | After V16 fixture |
|---|---|
| ![Before coast](before-coast.png) | ![After coast](after-coast.png) |
| ![Before wreck](before-wreck.png) | ![After wreck](after-wreck.png) |
| ![Before high ground](before-high-ground.png) | ![After high ground](after-high-ground.png) |

## Shoreline motion

![Controlled foam animation preview](shore-foam-preview.gif)

[7.65-second controlled playback copy](v16-shore-foam-loop.mp4) | [Original WebM](v16-shore-foam-loop.webm). Source loop sampled 0 to 8 seconds; not native clip or zero-dropped-frame certification.

## Together mode

![Actual browser Together test using simulated controller](02-v16-together.png)

Both renderer optimisation trials were reverted. The visual-only V16 source remains intact. Native WebGL, real phone/controller, final art and release gates remain open.

[Source and media manifest](manifest.json) | [SHA-256 checksums](SHA256SUMS).
