# Abyssal Hunters — known limitations

This repository is a browser playtest. Current implementation, observed test results and physical/native acceptance are separate statements. All 81 functional checks pass on the recorded source; genuine normal-clock media has been captured with explicit input, canvas and software-rendering limits. [VERIFICATION.md](VERIFICATION.md) records the scope and source identity.

| Area | Current boundary |
| --- | --- |
| Together | Two local actors, split views, independent routing, join/rejoin and remapping passed 24 browser cases with simulated controllers and controlled scenarios. This does not establish hardware or network acceptance. |
| Physical controllers | Gamepad API routing and simulated controller tests do not prove Xbox/PlayStation hardware, Bluetooth reconnect or custom-device mappings. |
| Physical phone | Phone-size browser rendering and synthetic touch do not establish acceptance on the owner's actual phone. |
| Networking | No online multiplayer server, relay, remote peer synchronization or latency handling. Together runs in one browser. |
| Native engine | The live game uses Three.js r128/WebGL. Preserved historical Godot excerpts are not a complete native project or engine build. |
| Packaging | No verified APK, native desktop export or store package is established by the browser playtest. |
| World and movement | Station colliders and planar movement/attack occlusion are implemented; no general 3D physics, jumping, navigation mesh or guarantee that all decorative geometry is walkable. |
| Visual fidelity | The approved concept is a target. Procedural browser characters, materials and animation must be assessed from genuine captures, not the concept image. |
| Persistence | Saves are local to a browser origin. Session-only fallback ends when the page closes. Cross-origin export/sync and automatic migration of incompatible older mechanics are not provided. |
| Security | Save checksums detect corruption; they are not encryption, authentication or anti-cheat protection. |
| Accessibility | Zoom, labeled controls, visible focus and reduced UI transitions are included. Comprehensive assistive-technology and real-device accessibility acceptance remain unverified. |
| Performance | No hardware-wide FPS, memory, thermal or battery certification. Software WebGL test results do not establish phone/GPU performance. |
| Audio | Procedural Web Audio depends on browser activation. Recorded signal evidence does not establish physical speaker behavior or subjective sound quality. |

## Defect lineage

The earlier Together checkpoint `c99185092443ebceab770c73efb317c3a29ada8a` retains its 18/20 baseline, intermittent remapping observation, portrait geometry failure and actor/world save-validation defect. Those historical reports are intentionally preserved in [TOGETHER_WORK_IN_PROGRESS.md](TOGETHER_WORK_IN_PROGRESS.md).

The current hunter implementation independently validates actor/world schemas. The complete 24-case Together suite now passes, including portrait geometry, remapping, ownership and the adversarial save regression. The old failures remain unchanged in their reports; current passes are tied to exact source bytes.

## Evidence interpretation

Concept art, an in-game mission checklist, source checks and S.I.R.E. evidence-byte integrity are not runtime certification. Identify automated keyboard/pointer input, simulated gamepads, injected errors, controlled world fixtures, software rendering and device emulation in every report that uses them. Preserve genuine failures and source hashes.

Final integrated test results and media may resolve specific browser findings; they do not silently resolve the physical-device, native-engine or networking boundaries above.
