# DEAD RINGER: HADAL // TRENCH — migration and design lineage

**Date:** 13 December 2026, Perth.
**Original requested outcome:** convert the existing web-game repository to the supplied game, rename the repository and project-specific files, and reset active documentation to match. The owner subsequently approved the Abyssal Hunters replacement direction; current behavior is documented below and in the active guides.

## Repository identity

| Item | Previous identity | Target identity |
| --- | --- | --- |
| Repository | `brysonandtiff-ops/-Aetheria-Hyperstrike-Web` | `brysonandtiff-ops/Dead-Ringer-Hadal-Trench` |
| Game | Aetheria: Hyperstrike | DEAD RINGER: HADAL // TRENCH |
| Package/project slug | No package manifest on the baseline | `dead-ringer-hadal-trench` |
| Gate script | `RUN_HYPERSTRIKE_SUPER_GATES.ps1` | `RUN_DEAD_RINGER_GATES.ps1` |
| Baseline document | `docs/HYPERSTRIKE_BASELINE.md` | `docs/HADAL_BASELINE.md` |
| Visual document | `docs/SUPER_ART_REPORT.md` | `docs/VISUAL_IDENTITY.md` |

The existing repository was reopened and renamed successfully, retaining GitHub repository ID `1326070549` and all prior history. Its default branch remains `main`. The original conversion's source publication and test/capture results are preserved in [historical verification](HISTORICAL_CONVERSION_VERIFICATION.md); [current verification](VERIFICATION.md) covers the hunter edition.

Repository URL: <https://github.com/brysonandtiff-ops/Dead-Ringer-Hadal-Trench>.

## Original source conversion

The owner-supplied `Dead-Ringer-Hadal-Trench.html` was the original conversion reference. Its original SHA-256 is `65fd7196f7fde765c4a3e95c47b9320f0a99ff620a9c076a9b6ac83defa328a9`.

The first integration separated its HTML, application CSS, bundled Tailwind stylesheet, bundled Three.js renderer, application JavaScript and embedded concept JPEG into maintained project files. It preserved dependency licenses, the game identity and the `dead_ringer_hadal_slice01_save_v3` save namespace. The original image and extracted styles retain their exact bytes in the current tree. That save slot is now separate legacy data.

The old hero shooter modules, obsolete proof images, incompatible test assumptions and dangling `overwatch-nexus` gitlink are retired from the active working tree. They are not renamed into misleading Hadal features or evidence. Standard filenames such as `index.html`, `README.md`, `server.js` and `package.json` remain standard entry/configuration names.

The separate native `Aetheria-Hyperstrike-Godot` repository is outside this web-repository migration and is not renamed or modified by it.

## Owner-approved Abyssal Hunters transition

The owner requested removal of the active prop direction and approved the proposed Abyssal Hunters concept on 13 December 2026. The current edition keeps the Dead Ringer repository and package identities while changing active gameplay to armored hunters recovering a relay cell and extracting from Station R-7. The station, hunters and creatures are procedural Three.js visuals. Local Together uses two actors and views in one browser.

The exact approved PNG is an additional reference; [ART_DIRECTION.md](ART_DIRECTION.md) records its provenance and palette. The Mission, Art Direction and Field Guide tabs replace the old training/reference presentation. The six historical Godot excerpts are no longer displayed as active product content and never constituted a complete native project.

Stable internal DOM and binding IDs remain for compatibility, including `morph`, `anchor` and `clone`, now assigned to Pressure Surge, Brace and Echo Beacon. The active schema-1 save slots are `dead_ringer_abyssal_hunters_solo_v1` and `dead_ringer_abyssal_hunters_together_v1`; the earlier Solo and Together slots remain untouched legacy data.

Current [controls](CONTROLS.md), [combat rules](COMBAT_SYSTEM.md), [visual identity](VISUAL_IDENTITY.md), [technology baseline](HADAL_BASELINE.md), [performance boundaries](PERFORMANCE_REPORT.md) and [known limitations](KNOWN_LIMITATIONS.md) describe the hunter edition. Historical tests and evidence retain their original source scope. Native, physical-device and online-network acceptance are not implied by browser implementation or older passes.

The unfinished Together foundation is preserved at `c99185092443ebceab770c73efb317c3a29ada8a` on `sire/dead-ringer-together-mode-20261213`. Current hunter work uses `sire/abyssal-hunters-20261213`. The [work order](WORK_ORDER.md) and current verification record define the requirements for final evidence and publication.

## History and rollback

History is retained. The pre-conversion default-branch commit is:

```text
385c9de45409c82e12a438e40d4b2d7a23fba533
```

Use that commit to inspect or recover prior files. Prefer a reviewed revert or a new branch from the preserved baseline if rollback is needed. Do not force-reset published history or replace unrelated repository work.

Changing the repository slug does not itself migrate browser saves across origins or update an external hosting configuration. Any deployment URL or external integration change requires its own verified result. The task does not authorize a fabricated native build or new paid service.
