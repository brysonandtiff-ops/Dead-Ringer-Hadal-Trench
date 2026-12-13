# Abyssal Hunters — browser acceptance and evidence

**Date:** 13 December 2026, Perth.

**Edition:** DEAD RINGER: HADAL // TRENCH — Abyssal Hunters, version 0.2.0 browser playtest.

**Functional acceptance: 81 checks passed, 0 failed — 35 Node, 22 Solo browser and 24 Together browser.** The game source is unchanged from published feature checkpoint `5330ef609e83391d9fabbcc4858c93a2df64af08`. Desktop and portrait screenshots have been compared with the approved concept. The genuine 82-second normal-clock video has been completed and displayed, and the original S.I.R.E. CLI has verified its anchored byte integrity. This evidence revision preserves the exact tested production bytes.

This is acceptance of the exercised browser playtest. It is not a native-engine, physical-device, performance or release certification.

## Exact source correspondence

The [source correspondence receipt](../artifacts/hunters-proof/source-correspondence.json) independently compares all 13 production files from both successful browser reports with current bytes and actual fetched Git objects at [`5330ef6`](https://github.com/brysonandtiff-ops/Dead-Ringer-Hadal-Trench/commit/5330ef609e83391d9fabbcc4858c93a2df64af08). Every comparison matches.

Production application SHA-256:

```text
e8814cb926a04e2e555211093b8ed79d6c01ce92f782237a45d873e207c8f981
```

The raw browser reports retain their original `c9918509…` HEAD and dirty-worktree source hashes. They are not rewritten to imply that the later checkpoint already existed when the tests ran. Exact executed harnesses and raw reports are preserved separately from subsequent harness maintenance.

## Functional results

The [functional acceptance aggregate](../artifacts/hunters-proof/functional-acceptance.json) binds the following results, raw-file hashes and source correspondence. Video is not included in the 81-check count.

| Suite | Result | Coverage |
| --- | --- | --- |
| [Node and source checks](../artifacts/hunters-proof/acceptance-20261213/node-results.log) | 35/35 passed; source/asset check passed | Nine HTTP tests, 18 input-router tests and eight tests of the shipped save validator. Includes bounded serving, device ownership, mapping, independent actor/world schemas and corrupt-state rejection. |
| [Solo browser](../artifacts/hunters-proof/acceptance-20261213/solo-results.json) | 22/22 functional cases passed | Actual scene/actors, movement and aim, all equipment, collision/occlusion, creature attack phases, cell recovery/extraction, loss/restart, save/restore, denied storage/digest, touch, graphics/audio, focus/navigation and failure recovery. |
| [Together browser](../artifacts/hunters-proof/acceptance-20261213/together-results.json) | 24/24 functional cases passed | Separate actors/views/state, simultaneous simulated controllers, either keyboard owner, deadzone, owned weapons/abilities, joining, disconnect/rejoin, remapping, pause, portrait geometry, shared time/objective, legacy saves, strict restore, P2 extraction and revive. |

The browser reports show zero unexpected application/asset errors and zero external requests in these accepted runs. Explicitly injected failures remain identified as test conditions.

Both raw browser reports retain **PARTIAL** as their overall historical status: Solo finished all 22 assertions but its original recording timed out; Together finished all 24 assertions with recording intentionally disabled. The aggregate records complete functional acceptance without changing those media outcomes.

## Method and test limits

The actual environment is Linux with Chromium 147.0.7727.0, SwiftShader software WebGL and bundled Three.js r128, served by the production Node server. Tests use automated keyboard/pointer events, Chromium touch emulation and explicitly labeled simulated standard gamepads. Phone cases use a 390 × 844 browser viewport.

Functional scenarios use controlled browser clocks. Actor, world and fault-injection fixtures are identified in each report. Solo cases use fresh browser contexts. Together uses a fresh Chromium process per case and completes outstanding WebGL work after each controlled view draw. This bounds software-renderer work without changing game timing, input durations or behavioral assertions. These checks do not measure normal-clock frame rate or physical devices.

After acceptance, the harness separated functional result reporting from the obsolete full-page capture path. Complete functional runs now exit successfully without implying a video result; filtered diagnostics remain explicitly separate. The original assertion bodies and controller fixtures were preserved. Source/Node verification passed again after that harness cleanup; unchanged expensive browser assertions were not rerun merely for report formatting. The aggregate records both executed and current harness hashes.

## Genuine visual review

- [Desktop Mission screenshot](../artifacts/hunters-proof/hunters-initial-scene.png).
- [Portrait Together screenshot](../artifacts/together-proof/hunters/together-portrait.png).
- [Phone touch screenshot](../artifacts/hunters-proof/hunters-phone-touch.png).

The desktop and portrait captures were compared with the exact owner-approved [concept reference](../assets/dead-ringer-abyssal-hunters-concept.png). They show an ivory/copper heavy diver, a teal scout, worn R-7 structures and visible Echo Stalkers. The portrait capture shows distinct stacked views and compact player status; touch controls hide when two controllers own the players.

The result is a stylised procedural browser implementation of the direction. It does not match every illustrated material/detail or establish production-art fidelity. The generated concept remains clearly labeled and is never used as a runtime capture.

The [completed 82-second video](https://chatgpt.com/library?file_id=libfile_453b82a15c1c8191b6c7ee2df3af8b11&account_id=personal) contains uncut normal-clock Solo and Together missions, then an emulated phone touch demonstration. This attachment requires file-owner access and is not public game hosting. Original canvas gameplay and real Web Audio are retained; labels, letterboxing, encoding and concatenation are documented in [video provenance](VIDEO_PROVENANCE.md). Canvas-only capture omits DOM HUD/menus, which are shown in the genuine screenshots. Variable software-renderer pacing and original audio gaps remain visible/audible; the export does not invent smooth motion or physical-device acceptance.

## Preserved failures and repairs

The [Hunter baseline](../artifacts/hunters-proof/hunters-results-baseline.json) retains 17/21 passes and four failures. The [Together incomplete baseline](../artifacts/together-proof/hunters/together-results-baseline.json) retains 14 completed passes from 24 planned cases, with ten not run. The [crash-cascade snapshot](../artifacts/hunters-proof/checkpoint-20261213/together-results-cascade.json) retains five passes and 19 failures. None was relabeled as a passing run.

The earlier [Together checkpoint](TOGETHER_WORK_IN_PROGRESS.md) preserves its old portrait, intermittent remapping and actor/world save-validation findings. The current full suite closes those exercised browser regressions. It also checks pointer ownership, per-player prompts, strict save relationships and exclusive input routing.

The [audio fault review](../artifacts/hunters-proof/review.json) records actual shipped functions evaluated in a Node VM with injected constructor and oscillator failures, plus before/after source hashes. Current browser cases verify that audio construction, synthesis and resume failures keep gameplay usable and permit retry. These are fault-handling results, not physical-speaker certification.

Renderer diagnosis addressed the controlled-test execution path. The frozen production runtime remained unchanged. Full successful Together results supersede the failed execution attempt for functional acceptance, while the failed reports remain traceable.

## Repeatable commands

```sh
npm run verify
CHROMIUM_EXECUTABLE_PATH=/tmp/chromium PLAYWRIGHT_FFMPEG_PATH=/usr/bin/ffmpeg npm run test:browser
CHROMIUM_EXECUTABLE_PATH=/tmp/chromium PLAYWRIGHT_FFMPEG_PATH=/usr/bin/ffmpeg npm run test:browser:together
```

Use an installed authorized browser path on another system. Playwright is supplied by the development environment; the game has no third-party runtime package installation. `npm run test:browser:all` runs both functional browser suites. For exact reproduction, restore the immutable executed harness bytes to their canonical `scripts/` paths in an isolated checkout of the recorded source, preserving their relative imports. `test:legacy:*` commands require the corresponding historical game source.

The separate normal-clock capture command is:

```sh
CHROMIUM_EXECUTABLE_PATH=/tmp/chromium node artifacts/hunters-proof/capture-real-missions.cjs --mode=all --together-mission
```

Capture does not use controlled clocks, actor/world fixtures or the test renderer-completion hook. Its outcome and media integrity must be checked separately. The PowerShell wrapper has not been verified on a real Windows device by the Linux runs.

## Publication and proof status

Tested source checkpoint `5330ef6` is durable on `sire/abyssal-hunters-20261213`. This evidence revision preserves its production bytes and adds the accepted reports, reproducible tools and genuine visual evidence. The pre-Hunters main baseline `782769a44cfa4eb85463ec13064147bbd94a4861`, earlier Together branch and original conversion history remain preserved. Current branch refs are established by the final publication readback, independently of runtime acceptance.

The existing S.I.R.E. `proof_vault` CLI records evidence and verifies byte integrity against an anchored manifest and claimed source SHA. Its `RECORDED_NOT_CERTIFIED` and `ANCHORED_INTEGRITY_ONLY` results do not certify runtime/release, independent signing authority or a live cloud runner. The actual capture/verify run returned record `f2075714101545999169aadaf5811252` and manifest hash `93210217c243750afe13c34a0a56ed07c4fc403348c615266e801f77309ca3b0` for source `5330ef6`; `certified`, `runtime_verified` and `release_verified` are all false. [Video provenance](VIDEO_PROVENANCE.md) records the exact output hash, source clips, owner-access link and integrity scope. Private proof receipts/source remain outside Git. The owner-access [proof archive](https://chatgpt.com/library?file_id=libfile_88f03aac4920819184c343c534dbefca&account_id=personal) preserves final/raw video, export provenance and the exact integrity record; [video provenance](VIDEO_PROVENANCE.md) records its hash and contents.

No live game deployment URL is claimed from a Git commit. The verified repository is [Dead-Ringer-Hadal-Trench](https://github.com/brysonandtiff-ops/Dead-Ringer-Hadal-Trench). Original conversion reports and media retain their [historical scope](HISTORICAL_CONVERSION_VERIFICATION.md).

Physical controllers/Bluetooth, the owner's phone, hardware performance, comprehensive accessibility, native startup/export and online networking remain separate scopes in [known limitations](KNOWN_LIMITATIONS.md).
