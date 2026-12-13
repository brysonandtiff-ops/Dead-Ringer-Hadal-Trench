# DEAD RINGER: HADAL // TRENCH — conversion verification

**Date:** 13 December 2026, Perth.
**Repository conversion:** prepared and verified for source integrity and HTTP delivery.
**Rendered gameplay:** blocked by the available capture environment; no screenshot or video is claimed.
**Full game release:** HOLD pending runtime, native and physical two-player acceptance requirements.

## Work order

| Field | Recorded scope |
| --- | --- |
| Project | DEAD RINGER: HADAL // TRENCH browser repository |
| Goal | Replace the previous web game with the supplied game; rename repository and project-specific files; reset active documentation |
| Authorized executors | ChatGPT/Codex workspace and its delegated source/docs/testing tasks; authenticated owner Termux session for GitHub administration |
| Reference | `Dead-Ringer-Hadal-Trench.html`; original SHA-256 in `REFERENCE_MANIFEST.json` |
| Baseline | `385c9de45409c82e12a438e40d4b2d7a23fba533` |
| Completion criteria | Canonical new identity, preserved supplied payloads, complete local assets, applicable passing tests, truthful proof record, verified remote name and source publication |

## Confirmed checks

- `node test_suite.js`: exit 0; source, local asset links, package identity and JavaScript syntax passed.
- Nine real Node HTTP tests passed, with zero failures and zero skips.
- The actual production server returned the entry point and all five referenced assets successfully.
- The game JavaScript, game CSS, bundled Tailwind CSS, Three.js bundle and concept JPEG match the supplied HTML payloads byte for byte. Served bytes match those files.
- The application HTML wrapper was adapted to local asset references and gained descriptive metadata and a blank data favicon. No gameplay, palette or artwork bytes changed.
- Active source, docs, package and project-specific filenames use the new identity. Historical names remain in migration/provenance records only.
- The PowerShell gate's documentation link was corrected during independent review. The wrapper itself was not executed on Windows.

The previous baseline's test suite passed 17 file-presence checks and failed six checks for a missing sibling native project. Those tests did not establish gameplay. The replacement suite tests the actual browser-server scope without requiring that unrelated missing directory.

## Browser capture attempt

`node scripts/browser-smoke.cjs` exits **2, BLOCKED**, with **zero gameplay checks executed**. The local Chromium launcher exists but its browser binary and Playwright browser cache are absent. A standard browser installation attempt returned HTTP 403 and stopped. The separate cloud browser could not open the local preview under its URL policy. No alternate route was used to bypass the denial.

**Runtime screenshots: none. Runtime video: none. Physical phone or controller tests: not run.** The supplied concept image is not used as replacement proof.

The prepared browser verifier exercises the real production server on an ephemeral loopback port. When a permitted browser runtime is available, it checks movement, morph/anchor, combat actions, beacon capture, save/restart/restore, corrupt saves, tab/input reset and phone-size touch behavior, and captures media. Its unexecuted checks are not passing results.

## Evidence and publication

Evidence will be recorded under `artifacts/dead-ringer-proof/`, with source commit/hash identity and remote readback. Repository rename and source publication are pending at the source-conversion commit; the subsequent evidence update records their actual outcome.

## Remaining game limits

See [known limitations](KNOWN_LIMITATIONS.md). The supplied implementation has local bots and one player, no controller/Together Mode or network play, incomplete native Godot excerpts, and training-mode combat/objective limits. Browser source/server verification does not certify those unfinished features or physical-device performance.
