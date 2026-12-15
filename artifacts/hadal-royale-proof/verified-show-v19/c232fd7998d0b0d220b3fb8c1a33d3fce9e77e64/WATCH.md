# DEAD RINGER V19 — Watch better gun combat

[Published V19 source c232fd7](https://github.com/brysonandtiff-ops/Dead-Ringer-Hadal-Trench/commit/c232fd7998d0b0d220b3fb8c1a33d3fce9e77e64) | [Development PR #2](https://github.com/brysonandtiff-ops/Dead-Ringer-Hadal-Trench/pull/2). 199/199 committed tests passed. Independent source review approved; not release certification.

## Actual two-player combat

![Actual final V19 gameplay preview](gameplay-preview.gif)

[Full 19.57-second MP4](v19-gameplay.mp4) | [Original WebM](v19-gameplay.webm) | [Actual canvas screenshot](v19-gameplay.png)

This is a silent canvas recording from the corrected CPU browser build. It contains 65 distinct original decoded frames. The reduced GIF is derived from that recording. HUD labels are verified in the separate browser screenshots below.

![V19 lobby](01-v19-lobby.png)

## Actual hit and independent reloads

![After a real shot](02-v19-after-fire.png)

P1's Rail Speargun shot reduced P2 shield from 75 to 33; only P1 received the shield-hit confirmation. P1 reloaded independently. P2 used a simulated controller, firing from 25 to 23 rounds and reloading to 25 while P1 retained 4 rounds.

![P1 reload in its own HUD](03-v19-p1-reload.png)

![P2 reload in its own HUD](04-v19-p2-reload.png)

![Solo reload](05-v19-solo-reload.png)

## Corrected split-screen layout

The first runtime screenshot revealed overlap and a viewport breakpoint mismatch. The final source repaired this and passed fresh browser checks at three sizes. Original first-run evidence is preserved separately, not presented as final-build proof.

![Wide Together](07-v19-wide-together.png)

![Compact Together](08-v19-compact-together.png)

![Compact lobby](06-v19-compact-lobby.png)

All three existing fictional weapons have distinct bounded visual recoil and reload poses on the original rigs. Damage, accuracy, movement, ammo, collision, saves and V18 supplies are unchanged. Classic feedback and earlier modes remain available.

Actual Firefox CPU compatibility only, with simulated second controller. Audible sound quality, physical Fold/Xbox input, hardware WebGL, native animation, final art, cloud Proof Vault and release acceptance remain unverified. No FPS or native-engine claim.

[Evidence manifest](manifest.json) | [SHA-256 checksums](SHA256SUMS)
