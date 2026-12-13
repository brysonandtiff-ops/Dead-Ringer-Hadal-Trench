# DEAD RINGER: HADAL // TRENCH — performance evidence

No previous game's frame-rate, memory or draw-call figures apply to this game. This document defines the current controls and the evidence needed for a performance claim. Actual migration observations belong in [verification](VERIFICATION.md).

## Graphics presets

The browser exposes Fold-safe, Balanced, High and Ultra presets. Their pixel-ratio caps are 0.85, 1.25, 1.75 and 2.0 respectively, further limited by the device pixel ratio. Fold-safe disables shadows. Ultra changes the fog density.

The integrated startup path applies the selected preset before the animation loop starts. Desktop Balanced is capped at 1.25 even at device pixel ratio 2; small/coarse-pointer displays start in Fold-safe. The extended browser suite reproduced the original startup mismatch and passed this boundary after repair. This correction does not establish a physical-device frame rate.

## Runtime costs to measure

The scene uses procedural meshes, transparent effects and shadows. HUD text and the radar are updated during the animation loop. Repeated ripples, tracers and blasts create short-lived geometry that is disposed when the effect expires.

These implementation facts identify likely measurement points. They do not establish an FPS value, memory budget or absence of long-session leaks.

## Measurement record

Every reported performance run should identify:

- Exact commit, browser/engine version, operating system and hardware.
- Display and render resolution, device pixel ratio and selected preset.
- Hardware GPU versus software renderer.
- Duration and actions exercised, including combat, morphing and save/restore.
- Frame-time distribution, dropped frames, errors, draw calls and memory where measurable.
- Screenshot/video location and any capture overhead.

The recorded functional browser runs use Chromium 147.0.7727.0 with SwiftShader software WebGL on Linux. They prove the exercised rendering and interaction paths. They do not establish the frame rate of a physical Galaxy Fold, native Godot build or Xbox-controlled play session. No average FPS, minimum FPS or hardware memory budget is certified here.
