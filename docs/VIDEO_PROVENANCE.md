# Abyssal Hunters — genuine runtime video and integrity

The [82-second runtime video](https://chatgpt.com/library?file_id=libfile_453b82a15c1c8191b6c7ee2df3af8b11&account_id=personal) contains the completed Solo mission, a Together interaction demonstration followed by shared mission extraction, and a phone-size touch demonstration. This is a file-owner-access attachment, not public game hosting.

## What was recorded

All three segments record the actual Three.js game at normal browser clock with ordinary inputs. There are no actor/world state assignments, controlled clocks or test renderer-completion hooks in the recordings. Together's second controller is an explicitly simulated Gamepad API device. Phone touch is browser emulation, not a physical phone or a completed phone mission.

The native canvas stream carries actual game-generated Web Audio. It omits DOM HUD/menus, so the [desktop](../artifacts/hunters-proof/hunters-initial-scene.png), [Together portrait](../artifacts/together-proof/hunters/together-portrait.png) and [phone touch](../artifacts/hunters-proof/hunters-phone-touch.png) screenshots supply the interface context. A shared Together extraction does not mean both hunters physically returned to the extraction platform.

| Final segment | Start | Duration | Observed result |
| --- | ---: | ---: | --- |
| Solo | 0.0s | 35.9s | Relay recovered, returned and extracted through ordinary keyboard actions. |
| Together | 35.9s | 32.9s | Independent P1 keyboard / simulated P2 controller actions, then completed shared extraction by the carrier. |
| Phone | 68.8s | 13.2s | Synthetic touch movement and action demonstration; no full-mission claim. |

The desktop capture viewport was 700 × 450 with the public Low preset; its actual canvas was 566 × 304. The phone viewport was 390 × 844 with a 316 × 464 canvas. These used Chromium 147 and SwiftShader software WebGL on Linux. The scene and source are real; this is not physical-device or native-GPU performance acceptance.

## Final export

| Property | Recorded value |
| --- | --- |
| Filename | `Dead-Ringer-Abyssal-Hunters-End-to-End-2026-12-13.mp4` |
| Duration | 82.020996 seconds |
| Size | 8,167,419 bytes |
| Image | 1024 × 576, H.264 |
| Audio | AAC, from the original game's recorded Web Audio |
| SHA-256 | `28a546b20421bcfae9a7fe4971ab0a35df138ac2429eab917e1dc1bbc9005cfd` |

Editing was limited to letterboxing, clear segment labels, H.264/AAC encoding and concatenation of the complete segments. Original normal-clock timing and audio timestamp gaps were preserved. Constant 10fps encoding repeats frames where required; it adds no interpolated/generated motion and does not claim ten distinct rendered frames each second. No music, narration or substitute effects were added.

The raw recordings contain 196 Solo, 246 Together and 120 phone video frames. Software-renderer pacing is visibly variable; scaling and encoding do not improve the original rendering rate or detail. Decoded audio is finite and nonzero in all three segments. That establishes a recorded game signal, not physical-speaker behavior or subjective listening quality.

## Source and independent review

Every recording identifies source checkpoint `5330ef609e83391d9fabbcc4858c93a2df64af08` and application SHA-256 `e8814cb926a04e2e555211093b8ed79d6c01ce92f782237a45d873e207c8f981`. All 13 production source files match the accepted browser reports, current files and fetched Git objects.

- [Source correspondence](../artifacts/hunters-proof/source-correspondence.json).
- [81-check functional acceptance](../artifacts/hunters-proof/functional-acceptance.json).
- [Raw-media inspection](../artifacts/hunters-proof/canvas-capture/verified-media.json), SHA-256 `741d18e22e5c1def9cf881dd7c28dc39fed1cbf893ae511d0970284b1f566017`.
- [Independent media-source review](../artifacts/hunters-proof/media-source-review.json), SHA-256 `420bd976b3e4348b9385cb17bded86f1221fd2d856e1b618fcc9db52e06045c5`.

The raw-media review checks report/helper/checkpoint hashes, monotonic observations, decoded frames/audio, mission outcomes and source identity. Its scope is the raw recordings; the later final export is identified separately by its hash above. Genuine video was displayed in chat before evidence-vault capture.

| Original recording | SHA-256 |
| --- | --- |
| Solo WebM | `5684682c5c614d0d44868c61415b8f486e6e3f8ae27434165a2dbfacfe56fec6` |
| Together WebM | `c46fc1f444f7a832f213ce6b956c86fa818cf51819c77cc7b7065f213fcf9a5e` |
| Phone WebM | `a10108496b79ac10bd18736c5b00923bbeb5e85ce04d1d4010a9142222f795a4` |

## Executed S.I.R.E. integrity check

The original, unmodified `proof_vault` CLI from S.I.R.E. source `d192f1af5235952cda640d6338e00b984c59cbc8` was executed locally. Both capture and anchored verify exited successfully. This used the actual approved workspace executor; no remote runner or independent signer is claimed.

| Field | Actual result |
| --- | --- |
| Capture status | `RECORDED_NOT_CERTIFIED` |
| Record ID | `f2075714101545999169aadaf5811252` |
| Manifest SHA-256 | `93210217c243750afe13c34a0a56ed07c4fc403348c615266e801f77309ca3b0` |
| Claimed game source SHA | `5330ef609e83391d9fabbcc4858c93a2df64af08` |
| Anchored verification | `ANCHORED_INTEGRITY_ONLY` |
| `certified` / `runtime_verified` / `release_verified` | All `false` |

The result verifies archived evidence bytes against the expected manifest and claimed source identity. The separate source correspondence review binds that identity to the tested game. The integrity result does not certify game behavior, release readiness, a native engine or physical devices. Private S.I.R.E. source, vault contents and private receipt files are not copied into the public repository.

Raw WebMs and the final MP4 are delivered outside Git. Public reports, reproducible helpers and selected genuine PNGs remain in the repository; media filenames in raw reports refer to the separately delivered evidence.

## Delivered proof archive

[Dead-Ringer-Abyssal-Hunters-Proof-2026-12-13.zip](https://chatgpt.com/library?file_id=libfile_88f03aac4920819184c343c534dbefca&account_id=personal) is a file-owner-access evidence attachment, not a public deployment. It contains 15 entries, including the exact S.I.R.E. vault record and final MP4, the three main raw recordings, two pilots and the first failed capture, and export script/probe/audio/assembly provenance. Thirteen payload hashes were independently checked. Public Git reports are referenced by path and hash rather than duplicated. It contains no Git repository clone or private S.I.R.E. source.

- Size: **12,575,854 bytes**.
- SHA-256: `ea6430d1cb2926780929e23555876ca9979c9903bca295b75bb34bfd06bd326d`.
- Delivery order: genuine final video displayed in chat, actual S.I.R.E. capture/anchored verification, then durable video/archive saving. Saved-file bytes were rechecked unchanged.
