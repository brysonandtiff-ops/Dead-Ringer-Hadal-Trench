# Together Mode work-in-progress checkpoint

**Historical checkpoint:** this document records the unfinished pre-Hunters source at `c99185092443ebceab770c73efb317c3a29ada8a`. Its failures and test totals remain unchanged. Current Abyssal Hunters scope and results are tracked in [WORK_ORDER.md](WORK_ORDER.md) and [VERIFICATION.md](VERIFICATION.md). Run the archived harness against its matching historical source; current npm browser commands target the hunter edition.

**Status: HOLD — unfinished work preserved after the owner redirected the design.**

On 13 December 2026, the owner requested removal of the prop direction and a better art style and theme. This checkpoint preserves the existing Together foundation so its input, rendering, persistence and test work can be recovered during the redesign. It does not implement or approve the new visual direction, remove the existing prop mechanics, or establish a finished Together release.

## Source and preserved work

The checkpoint branch is `sire/dead-ringer-together-mode-20261213`, based on `782769a44cfa4eb85463ec13064147bbd94a4861`. The default `main` branch remains at that base. The checkpoint includes the current browser source, separate input module, Together CSS, automated tests, browser harness changes and small JSON reports. The original source history and canonical reference artwork remain available.

The preserved foundation includes two player actors and cameras, split views, independent state and input routing, controller assignment and join/rejoin handling, per-player remapping, a separate Together save envelope, and Solo regression coverage. These are work-in-progress implementations with the unresolved defects below.

The app SHA-256 observed in the browser baseline and this checkpoint is `26341f0abfc9ff7fa4ac372143621381f51b01c5007931a99bb585a8b51d4e0d`. The input module SHA-256 is `92ba5f38f6d66ca8088d683098833624c9eaf45081d4ae025186da00c513fc17`. The reports identify base HEAD plus the dirty source hashes actually tested; their historical source fields must not be rewritten to imply that the future checkpoint commit was already tested.

## Observed verification

| Check | Recorded result | Scope |
|---|---|---|
| `npm run verify`, rerun while preparing this checkpoint | Source and asset checks passed; 27 Node tests passed, 0 failed | JavaScript syntax, asset references, 18 input-router tests and 9 HTTP server tests. No browser or physical-device claim. |
| [Full Together baseline](../artifacts/together-proof/baseline-20/together-results.json) | 18 passed, 2 failed out of 20 | Actual Chromium 147.0.7727.0 with software WebGL; automated keyboard/pointer input, simulated standard gamepads and explicitly described clock/world fixtures. |
| [Focused Together diagnostic](../artifacts/together-proof/together-results-diagnostic-baseline.json) | 1 passed, 2 failed out of 3 | An isolated remapping retry passed; portrait resizing and adversarial save validation failed. |
| [Save-validator review](../artifacts/together-proof/review-save-baseline.json) | Two invalid player fixtures were incorrectly accepted | The actual validator evaluated in a local Node VM. This is controlled code-level evidence, not a browser or visual test. |
| [Solo browser retest](../artifacts/together-proof/solo-core/browser-results.json) | 12 checks passed | Actual browser regression test with automated keyboard and simulated touch. The [initial failed run](../artifacts/together-proof/solo-core-initial/browser-results.json) is retained. |

The original 20-test harness is archived beside its baseline report as a source snapshot. The current `scripts/browser-together.cjs` includes the additional save-validation regression and focused diagnostic options. Its current source hash therefore differs from the original baseline harness. The complete current Together suite has not passed.

## Open defects and review items

1. **Portrait layout and camera geometry:** the baseline and diagnostic both failed the stacked viewport assertion: expected aspect `4.072368421052632`, observed `1.2491694352159468`. The Together portrait CSS/layout and camera sizing need repair and retesting.
2. **Intermittent controller remapping:** the full baseline expected the acting player's ammunition to fall from 28 to 27, but it remained 28. The isolated diagnostic passed. The discrepancy is unresolved; the isolated pass does not close the full-suite failure.
3. **World fields can mask invalid saved player values:** additional world `hp` or `x` properties can make player validation accept an invalid second actor. The VM review accepted `hp: "bad"` and `x: 999`; a browser diagnostic reproduced replacement of the current actor by corrupt saved values. Save validation and restore application require repair together.
4. **Input ownership and displayed control hints:** review remains open for exclusive ownership, alternate-device transitions and accurate per-player prompts. Passing individual routing tests is not complete input acceptance.

## Required standards before resuming completion claims

Retain the original behavioral assertions. Repair the underlying defects, rerun each failing regression, then run the complete Together suite and the applicable Solo/extended/mechanics regressions. A narrower passing retry must not replace a failed full run. Preserve the failing baseline, exact source identity and the distinction between synthetic input, controlled fixtures and observed browser rendering.

The browser command for the current harness is:

```sh
CHROMIUM_EXECUTABLE_PATH=/tmp/chromium PLAYWRIGHT_FFMPEG_PATH=/usr/bin/ffmpeg npm run test:browser:together
```

Use an installed compatible browser path in another environment. Playwright is supplied by the authorized execution environment rather than a new runtime dependency. `TOGETHER_PHASE` labels a report and `TOGETHER_TEST_FILTER` selects focused diagnostics; filtered runs do not prove the full suite.

The new screenshots and videos referenced by the JSON reports remain local artifacts and are intentionally outside this small source checkpoint. Their filenames are retained as historical evidence references, not guaranteed downloadable repository attachments. Genuine Together showcase video and final visual acceptance have not been completed. The harnesses can regenerate runtime evidence after repairs.

Physical two-controller hardware, Bluetooth behavior, the owner's phone, real-device performance and accessibility acceptance, native Godot startup/build/export, multiplayer networking, independent release review and final packaging remain unverified or outside this browser checkpoint. The six displayed Godot excerpts are not a native game project. No S.I.R.E. cache, private runner source, cloud job, PR, merge or release is part of this checkpoint.

## Later hunter acceptance — 13 December 2026

This historical HOLD checkpoint remains unchanged as evidence of its original state. The later Abyssal Hunters source at `5330ef609e83391d9fabbcc4858c93a2df64af08` has passed the complete 24-case Together browser suite, including portrait geometry, remapping, exclusive ownership, revive/extraction and independent actor/world save validation. Together joins 35 Node and 22 Solo checks in the [81-check functional aggregate](../artifacts/hunters-proof/functional-acceptance.json). The source correspondence receipt binds all 13 production files to actual fetched Git objects.

The accepted browser cases use controlled clocks/fixtures, software WebGL and simulated controllers. Their raw reports preserve the original media-related PARTIAL statuses. Later normal-clock Solo/Together missions and an emulated phone touch demonstration were captured with genuine game audio; [video provenance](VIDEO_PROVENANCE.md) records the delivered artifact. No physical-device or native-engine acceptance is implied. See [current verification](VERIFICATION.md).
