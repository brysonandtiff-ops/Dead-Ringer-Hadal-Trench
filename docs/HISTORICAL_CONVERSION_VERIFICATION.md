# Historical conversion verification — archived record

This is the preserved verification record for the earlier prop-era game, including repaired source commit `15672711c10c35baedb8186761a24daeb51fa829` and its later evidence archive. All references below to “current,” “final,” feature availability and command names describe that historical source. The 56-pass count and media are not Abyssal Hunters evidence.

For the active game, use [current verification](VERIFICATION.md), [controls](CONTROLS.md), [combat rules](COMBAT_SYSTEM.md) and the current `test:browser` / `test:browser:together` commands. Historical harnesses require their matching source revision; their retained npm aliases are `test:legacy:*`. The original report body follows unchanged.

---

# DEAD RINGER: HADAL // TRENCH — conversion and browser verification

**Date:** 13 December 2026, Perth.
**Repository:** renamed and reopened as [brysonandtiff-ops/Dead-Ringer-Hadal-Trench](https://github.com/brysonandtiff-ops/Dead-Ringer-Hadal-Trench), retaining repository ID `1326070549` and Git history.
**Browser validation:** 47 browser checks passed, alongside nine production HTTP checks: **56 passes in total**. Actual desktop/touch runtime media and generated game audio were captured.
**Full game release:** HOLD for the documented native, Together Mode, controller and physical-device requirements.

## Work order

| Field | Recorded scope |
| --- | --- |
| Project | DEAD RINGER: HADAL // TRENCH browser repository |
| Goal | Convert the existing web repository to the supplied game; rename repository and project-specific files; reset active documentation |
| Authorized executors | ChatGPT/Codex workspace and delegated source/docs/testing tasks; authenticated owner Termux session for GitHub administration |
| Reference | Owner-supplied `Dead-Ringer-Hadal-Trench.html`; source SHA-256 in `REFERENCE_MANIFEST.json` |
| Pre-conversion baseline | `385c9de45409c82e12a438e40d4b2d7a23fba533` |
| Completion criteria | New identity, preserved artwork/provenance, working browser source, applicable tests, genuine runtime media, truthful proof record and verified remote publication |

## Source identity and intentional repairs

The original game script was extracted byte for byte, with SHA-256 `27e142f7d903fd6df3b56e88a9e5caf32307d72462ec3c1530e1661cf63978eb`. The imported CSS, Three.js and concept image remain unchanged.

Current repaired game script SHA-256:

```text
4eb4c2a38b76c9e07a0d4206f85013bca78b7a8be844c5be8330ea6a8ca71afa
```

Four failures were reproduced on the original script and repaired:

| Observed problem | Repair | Verification boundary |
| --- | --- | --- |
| Balanced selected at startup, but DPR 2 rendered at ratio 2 | Apply the selected preset before animation begins | Desktop startup now uses the 1.25 cap; all four presets checked |
| Failed WebGL initialization caused a second error when binding removed controls | Dispose the partial renderer, clear its reference and bind only existing action controls | Injected graphics failure retains usable reference tabs without an uncaught secondary error |
| A rejected digest operation during Restore had no accurate failure message | Catch verification failure before resetting the world | Current round remains intact, the failure is displayed and the busy flag clears |
| A rejected clipboard operation plus failed fallback still claimed success | Check the fallback return value and display failure | Denied clipboard never reports a successful copy |

No gameplay rule, save key, approved palette, concept-art byte or CSS payload was changed by these repairs. `parts_at_extraction` in [the reference manifest](REFERENCE_MANIFEST.json) records historical provenance; current source hashes in each test result identify what was actually exercised.

## Test results

| Check | Recorded result | Scope |
| --- | --- | --- |
| Final source and production HTTP verification | 9/9 HTTP tests passed on repaired source; source/local links/JavaScript syntax passed | Actual server responses and complete local asset delivery; refreshed report identifies current source hashes |
| Extended defect baseline | 13/17 passed; four failures retained in evidence | Original script; explicit storage/graphics/digest/clipboard failure conditions |
| Extended repair retest | 17/17 passed on current script `4eb4c2…71afa` | Current browser recovery, graphics and input behavior |
| Controlled mechanics suite | 18/18 passed on current script `4eb4c2…71afa` | Six props, combat, cooldowns, tidepool tells, ramp, storm and richer save/restore state |
| Final paced core run | 12/12 passed on current script `4eb4c2…71afa` | Actual desktop/touch interaction, gameplay, recovery and media capture; zero application, asset or external-request errors |

The 56-pass total counts the nine HTTP checks and the current 12+17+18 browser checks. The historical baseline failures are retained separately and are not added to that total. The original core run also passed 12 checks before repair; the final current-source run supersedes it.

The mechanics suite deliberately sets player and bot fixtures on the paused Design tab and uses a controlled browser clock, then exercises visible controls. It proves those integration boundaries; it is not an uninterrupted human playthrough. The extended suite labels its injected faults. Neither class is physical-device evidence.

The current mechanics report records identical game-script hashes before and after execution. The browser tests ran from the preceding checkout HEAD while the repairs were uncommitted; their accompanying source hashes identify the exercised bytes. The repaired source was subsequently published and read back with an exact tree match, as recorded below.

## Runtime environment and capture

Completed browser runs use **Chromium 147.0.7727.0**, **Node.js 24.24.0**, Linux and **SwiftShader software WebGL**. Inputs come from Playwright keyboard/pointer events and Chromium touch events. The actual Three.js r128 scene renders in the real browser through the production local server.

The first capture attempt was blocked by an absent browser binary. That historical attempt is superseded by successful later browser execution. The concept JPEG is never used as replacement runtime proof.

The final core run captured three genuine screenshots, a desktop WebM and a phone-sized touch WebM. Its `browser-results.json` records the current game-script hash and zero application, asset or external-request errors.

A parallel `MediaStreamDestination` tap recorded the game's actual Web Audio output: 29,269 bytes, 14 tapped output connections and a running AudioContext. The source contains a nonzero audio signal, with measured maximum volume of -15 dB. This is generated game audio, not microphone or physical-speaker acceptance.

The [final runtime MP4](../artifacts/dead-ringer-proof/dead-ringer-end-to-end.mp4) combines the genuine desktop and touch recordings. A full FFmpeg decode passed and four sampled frames were visually inspected. [Media provenance](../artifacts/dead-ringer-proof/media-export.json) records the exact input recordings, encoding command and edits.

| Export property | Verified value |
| --- | --- |
| Duration | 41.96 seconds |
| Video | H.264, 1280 × 800, 25 fps |
| Audio | AAC, 48 kHz, stereo |
| File size | 4,432,707 bytes |
| SHA-256 | `8afb2b0324799023a474806223dedeaec29ea9a6a7422c2dca369cfdce68872a` |
| Desktop segment | 34.16 seconds; recorded game audio with approximate end alignment |
| Touch segment | 7.8 seconds; phone-sized capture with letterboxing/scope captions; silent |

Audio synchronization is approximate, not frame-accurate. The export adds no generated gameplay. Encoding and signal checks do not certify physical speakers or subjective audio quality.

- [Desktop runtime screenshot](../artifacts/dead-ringer-proof/dead-ringer-desktop.png)
- [Restored-game screenshot](../artifacts/dead-ringer-proof/dead-ringer-restored.png)
- [Phone-sized browser screenshot](../artifacts/dead-ringer-proof/dead-ringer-phone.png)
- [Desktop recording](../artifacts/dead-ringer-proof/dead-ringer-gameplay.webm)
- [Touch recording](../artifacts/dead-ringer-proof/dead-ringer-touch.webm)
- [Actual game-audio recording](../artifacts/dead-ringer-proof/dead-ringer-runtime-audio.webm)

Physical phone, Xbox controller, native Godot and Together Mode tests have not run.

## Repeatable commands

Use Node.js 20+, Playwright and an available Chromium binary. No runtime library installation is needed by the game. Set `CHROMIUM_EXECUTABLE_PATH` if the browser is outside the default location. The recorded Linux environment used `/tmp/chromium`.

```sh
npm run verify
CHROMIUM_EXECUTABLE_PATH=/tmp/chromium DEAD_RINGER_CAPTURE_AUDIO=1 node scripts/browser-smoke.cjs
CHROMIUM_EXECUTABLE_PATH=/tmp/chromium TEST_PHASE=retest node scripts/browser-extended.cjs
CHROMIUM_EXECUTABLE_PATH=/tmp/chromium node scripts/browser-mechanics.cjs
```

Replace `/tmp/chromium` with the actual permitted executable on another machine. `TEST_PHASE=retest` preserves the original extended baseline record. The package also exposes `test:browser`, `test:browser:extended`, `test:browser:mechanics` and `test:browser:all`; default extended runs use a separate current phase.

An unavailable browser is a blocked run, not a pass. The PowerShell gate wraps source/server checks and was not executed on Windows; it does not establish native or device playability.

## Evidence and publication

The first converted source was published at [`2a00381b0b39a991278e73b74d3bbeeeaa257328`](https://github.com/brysonandtiff-ops/Dead-Ringer-Hadal-Trench/commit/2a00381b0b39a991278e73b74d3bbeeeaa257328), followed by the original evidence record at `f70baaaf6dca913a250a860103e3a9b7dfde2fb0`. Those historical commits predate the four current repairs. The pre-conversion baseline remains an ancestor; no history reset is required.

The repaired source and test harnesses are published on `main` at [`15672711c10c35baedb8186761a24daeb51fa829`](https://github.com/brysonandtiff-ops/Dead-Ringer-Hadal-Trench/commit/15672711c10c35baedb8186761a24daeb51fa829). The [repair publication receipt](../artifacts/dead-ringer-proof/source-publication-e2e.json) confirms remote readback and the same game-script SHA-256 used by the passing tests.

Its Git tree `0d0d6a71956f5bfb20841a2bcb7d4ec805ca4903` exactly matches local tested source commit `480981654fb48a56381e12ed9413024525591f82`. Publication used an expected-parent guard without a forced update. A later documentation/media archive commit can advance `main` without changing those tested source files.

The initial conversion receipt remains historical. Current repair, test and media records are preserved in [the proof directory](../artifacts/dead-ringer-proof/).

| Record | Meaning |
| --- | --- |
| `node-verification.log` and `node-results.json` | Source and HTTP verification commands/results |
| [`reference-integrity.json`](../artifacts/dead-ringer-proof/reference-integrity.json) | Historical original five-payload extraction and HTTP-byte comparison |
| [`current-reference-integrity.json`](../artifacts/dead-ringer-proof/current-reference-integrity.json) | Current CSS, Three.js and artwork preservation; intentional four-repair JavaScript change |
| `browser-results.json` | Core rendered gameplay results, source hashes and media inventory |
| `extended/extended-results-baseline.json` | Original 13/17 run retaining four reproduced failures |
| `extended/extended-results-retest.json` | Current 17/17 repair retest with explicit fault-injection scope |
| `mechanics/mechanics-results.json` | Current 18/18 controlled mechanics results and unchanged source hash |
| `source-publication.json` | Historical initial conversion identity and source readback |
| [`source-publication-e2e.json`](../artifacts/dead-ringer-proof/source-publication-e2e.json) | Current repaired source publication, exact tree correspondence and guarded remote readback |
| [`media-export.json`](../artifacts/dead-ringer-proof/media-export.json) | Final MP4 hash, codecs, duration, capture sources, edits and approximate audio alignment |
| [`E2E-results.json`](../artifacts/dead-ringer-proof/E2E-results.json) | Consolidated 56-pass final test/runtime evidence scope and results |
| [`evidence-manifest.json`](../artifacts/dead-ringer-proof/evidence-manifest.json) | Archived evidence inventory and integrity hashes |
| [`source-manifest.json`](../artifacts/dead-ringer-proof/source-manifest.json) | Source-file hashes for published repair `1567271`; docs/artifacts excluded from this source scope |
| [`source-correspondence.json`](../artifacts/dead-ringer-proof/source-correspondence.json) | Three browser reports and current HTTP/source checks match the bytes published at `1567271` |

## Remaining game limits

[Known limitations](KNOWN_LIMITATIONS.md) remain explicit: one player and local bots, no controller/Together Mode or network play, incomplete native Godot excerpts, training-mode combat/objective limits and geometry differences from the concept. Browser tests establish the behaviors they exercise; they do not certify unfinished features or physical-device performance.
