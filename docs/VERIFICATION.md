# Abyssal Hunters — work-in-progress verification

**Date:** 13 December 2026, Perth.

**Edition:** DEAD RINGER: HADAL // TRENCH — Abyssal Hunters, version 0.2.0 browser playtest.

**Status: WIP / HOLD.** Source checks and all 35 Node tests pass. All 22 Solo browser assertions pass, but that run remains **partial** because its video capture failed. Final Together acceptance and a successful current runtime video are not complete. This checkpoint preserves progress and failures; it is not a finished feature, release or certification.

## Checkpoint and source

The owner approved the Abyssal Hunters direction in the current task. Active gameplay recovers a relay cell and extracts from a procedural station with armored hunters and creature threats. Local Together, interface and persistence repairs remain under integrated review. The [work order](WORK_ORDER.md) identifies the actual executor and requirements.

The durable checkpoint uses `sire/abyssal-hunters-20261213`, based on `c99185092443ebceab770c73efb317c3a29ada8a`. The previous Together checkpoint branch is preserved. At this WIP publication, default `main` remains `782769a44cfa4eb85463ec13064147bbd94a4861`.

Current production application SHA-256:

```text
e8814cb926a04e2e555211093b8ed79d6c01ce92f782237a45d873e207c8f981
```

The passing Solo assertions identify that exact application hash and stable production assets before and after execution. Their recorded HEAD is the preceding checkpoint; the dirty source hashes identify what actually ran. Later harness changes for renderer diagnosis are not retroactively covered by earlier reports. Matching tested harnesses are preserved in `artifacts/hunters-proof/functional-harness-20261213/`; a snapshot of the harness staged for this checkpoint is preserved in `artifacts/hunters-proof/checkpoint-20261213/harness/`.

## Actual results retained

| Check | Recorded result | Scope and limit |
| --- | --- | --- |
| [Source and Node verification](../artifacts/hunters-proof/node-final.log) | Source/asset checks passed; 35 Node tests passed, 0 failed | Nine production HTTP, 18 input-router and eight shipped save-validator tests. The validator uses controlled VM fixtures; this is not browser rendering proof. |
| [Hunter baseline](../artifacts/hunters-proof/hunters-results-baseline.json) | 17/21 passed, four failed | Earlier source; failures and the matching baseline harness remain evidence. |
| [Current Solo browser run](../artifacts/hunters-proof/hunters-results.json) | 22/22 assertions passed; overall status partial | Actual Chromium/WebGL, automated inputs and explicitly labeled controlled fixtures. Showcase capture timed out; the report is not promoted to a complete pass. |
| [Together incomplete baseline](../artifacts/together-proof/hunters/together-results-baseline.json) | 14 of 24 planned checks completed and passed; ten not run | Interrupted baseline, not a passing full suite. The original partial payload is preserved beside it. |
| [Together failure cascade snapshot](../artifacts/hunters-proof/checkpoint-20261213/together-results-cascade.json) | 5/24 passed, 19 failed | The saved run records page/context crashes, WebGL initialization failures and cascading unavailable-browser errors. Root-cause diagnosis and full acceptance remain open. |
| [Audio fault review](../artifacts/hunters-proof/review.json) | Constructor and oscillator failure retests passed | Actual shipped functions in a Node VM with injected audio/DOM faults. Actions continue and the interface reports unavailable audio. No real audio-output or device claim. |
| Final current video and Together acceptance | Not complete | Required before closing the visual browser work order. |

Counts are not combined into a release score. The incomplete Together baseline, failure cascade and failed video capture remain visible. A single focused diagnostic retry cannot replace the complete applicable suite.

## Repairs and remaining investigation

The earlier [Together WIP record](TOGETHER_WORK_IN_PROGRESS.md) retains its original 18/20 baseline, intermittent remapping failure, portrait camera geometry failure and corrupt-save case where extra world fields masked invalid actor data. The hunter implementation validates actor and world data independently and adds meaningful regression tests. Current Solo checks exercise recovery and failure handling; full Together acceptance is still required.

The portrait interface was compacted after genuine preview review: one row of hull/pressure values, a smaller player heading, shared readouts removed from Player 2, and eight 44px actions arranged in two rows of four. Final media and integrated Together review must confirm the finished presentation.

Audio construction and oscillator failures previously interrupted a player action. The current application catches those failures, continues gameplay, displays AUDIO UNAVAILABLE and allows retry. The saved VM review identifies both before and after application hashes.

Renderer/capture diagnosis is ongoing. The cascade report records observed failures; it does not establish that every failed assertion represents a separate game-rule defect. A successful short diagnostic alone does not establish stable full-run rendering or video capture.

## Evidence retained by this small checkpoint

This checkpoint includes application assets, current documentation, meaningful tests, completed reports and immutable harness snapshots. It excludes new runtime PNG/WebM/MP4 files and actively changing diagnostic outputs. Capture filenames inside reports are original local evidence references, not promises that those media files are committed here. Final selected media, video provenance and the completed evidence archive are separate remaining work.

Original conversion reports, media and manifests already tracked in `artifacts/dead-ringer-proof/` remain unchanged. Their [historical verification record](HISTORICAL_CONVERSION_VERIFICATION.md) describes 56 passes on the preceding game. Those rules, source bytes and media do not certify this edition.

## Repeatable current commands

```sh
npm run verify
CHROMIUM_EXECUTABLE_PATH=/tmp/chromium PLAYWRIGHT_FFMPEG_PATH=/usr/bin/ffmpeg npm run test:browser
CHROMIUM_EXECUTABLE_PATH=/tmp/chromium PLAYWRIGHT_FFMPEG_PATH=/usr/bin/ffmpeg npm run test:browser:together
```

Use an installed authorized browser path on another system. Playwright is supplied by the execution environment; the shipped game needs no third-party runtime package installation. `npm run test:browser:all` runs both current suites. The `test:legacy:*` aliases require matching historical game source. Current harness behavior may change during diagnosis; use the recorded snapshot for exact reproduction of a saved report.

The PowerShell wrapper has not been established on a real Windows device by these Linux tests.

## Runtime and proof boundaries

The workspace uses Linux, Chromium 147.0.7727.0 and SwiftShader software WebGL, running bundled Three.js r128 through the production Node server. Browser keyboard/pointer events, synthetic touch, simulated Gamepad API devices, controlled clocks, world fixtures and injected faults are labeled in reports. They do not establish physical phone, controller or Bluetooth acceptance.

Concept art is a reference only. Final screenshots/video must come from the running game and identify tested source. Any recording edits, scaling, separate audio or synchronization limits must be documented. A final video has not yet been successfully completed for this checkpoint.

The existing S.I.R.E. `proof_vault` CLI can archive evidence and verify byte integrity against an anchored manifest and claimed source SHA. `RECORDED_NOT_CERTIFIED` and `ANCHORED_INTEGRITY_ONLY` are not runtime/release certification, independent signing authority or a live cloud-runner claim. Final evidence archival remains pending.

Native startup/export, online networking, physical devices, hardware performance and comprehensive accessibility remain separate acceptance scopes; see [known limitations](KNOWN_LIMITATIONS.md).
