# Abyssal Hunters — performance evidence

This document identifies current rendering controls and the evidence required for a performance claim. Earlier-game measurements do not certify the hunter station or Together views. Current functional results belong in [VERIFICATION.md](VERIFICATION.md).

## Graphics presets

| Displayed preset | Internal ID | Pixel-ratio cap |
| --- | --- | ---: |
| Low | `FOLD_SAFE` | 0.85 |
| Balanced | `PC_BALANCED` | 1.25 |
| High | `PC_HIGH` | 1.75 |
| Ultra | `HORIZON_ULTRA` | 2.0 |

The cap is also limited by the device pixel ratio. Low disables shadows. Ultra uses a fog density of 0.014; the other presets use 0.017. Small/coarse-pointer displays select Low at startup. These settings are implementation facts, not promised frame rates.

## Workload

The station and characters use procedural meshes, generated textures, materials, lights and animation. Together renders the scene from two cameras using separate viewports and scissor regions. Short-lived pulses and tracers are disposed when they expire; beacons and creature/hunter animation add active scene work. Functional disposal paths do not prove absence of long-session leaks.

Measure the actual integrated scene with one and two hunters, combat, equipment use, save/restore, resize and restart. Identify shader compilation/startup costs separately from steady play.

## Required measurement record

- Exact commit and any dirty source hashes, browser/engine version, operating system, CPU/GPU and device model.
- Display/render resolution, pixel ratio, graphics preset and Solo/Together mode.
- Hardware GPU or software renderer, test duration and actions exercised.
- Frame-time distribution, dropped frames, application errors, draw calls and memory where measurable.
- Genuine capture locations, instrument details and recording overhead.

The available workspace browser is Chromium 147 with SwiftShader software WebGL on Linux. That environment can exercise rendering and interactions; it cannot certify the owner's phone, Bluetooth controller, native Godot build, thermals or battery use. No new hardware FPS or memory budget is claimed until an appropriate measured report exists.

## Recorded software-renderer sample

The final normal-clock evidence requested 10fps canvas capture and used Low graphics in Chromium 147 / SwiftShader. Desktop canvas streams were 566 × 304; the phone canvas was 316 × 464. The raw recordings contain 196 Solo frames over a 35.197-second video span, 246 Together frames over 32.883 seconds and 120 phone frames over 13.118 seconds. Rendering speed is variable. These capture observations are not hardware performance targets.

The shareable MP4 is 1024 × 576 and encoded at 10fps by repeating original frames when needed, without generated/interpolated motion. Upscaling and repeated frames do not increase the underlying rendering rate or detail. Original timing and audio gaps remain preserved; see [video provenance](VIDEO_PROVENANCE.md).
