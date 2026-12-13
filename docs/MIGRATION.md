# DEAD RINGER: HADAL // TRENCH — repository migration

**Date:** 13 December 2026, Perth.
**Requested outcome:** convert the existing web-game repository to the supplied game, rename the repository and project-specific files, and reset active documentation to match.

## Repository identity

| Item | Previous identity | Target identity |
| --- | --- | --- |
| Repository | `brysonandtiff-ops/-Aetheria-Hyperstrike-Web` | `brysonandtiff-ops/Dead-Ringer-Hadal-Trench` |
| Game | Aetheria: Hyperstrike | DEAD RINGER: HADAL // TRENCH |
| Package/project slug | No package manifest on the baseline | `dead-ringer-hadal-trench` |
| Gate script | `RUN_HYPERSTRIKE_SUPER_GATES.ps1` | `RUN_DEAD_RINGER_GATES.ps1` |
| Baseline document | `docs/HYPERSTRIKE_BASELINE.md` | `docs/HADAL_BASELINE.md` |
| Visual document | `docs/SUPER_ART_REPORT.md` | `docs/VISUAL_IDENTITY.md` |

The starting repository was archived. It must be reopened before GitHub accepts repository writes. The final remote archive flag, name, default-branch commit and test/capture results are recorded in [verification](VERIFICATION.md). This migration plan alone is not evidence that a remote operation succeeded.

Target URL: <https://github.com/brysonandtiff-ops/Dead-Ringer-Hadal-Trench>.

## Source conversion

The owner-supplied `Dead-Ringer-Hadal-Trench.html` is the game reference. Its original SHA-256 is `65fd7196f7fde765c4a3e95c47b9320f0a99ff620a9c076a9b6ac83defa328a9`.

The integration separates its HTML, application CSS, bundled Tailwind stylesheet, bundled Three.js renderer, application JavaScript and embedded concept JPEG into maintained project files. It preserves dependency licenses, the game identity and the `dead_ringer_hadal_slice01_save_v3` save namespace. The original image must retain its exact bytes.

The old hero shooter modules, obsolete proof images, incompatible test assumptions and dangling `overwatch-nexus` gitlink are retired from the active working tree. They are not renamed into misleading Hadal features or evidence. Standard filenames such as `index.html`, `README.md`, `server.js` and `package.json` remain standard entry/configuration names.

The separate native `Aetheria-Hyperstrike-Godot` repository is outside this web-repository migration and is not renamed or modified by it.

## Documentation reset

Current documentation describes the supplied training slice and its actual browser technology. The reset removes obsolete hero/boss systems, unrelated Windows paths, assumed native installations, claimed relay networking and unsupported performance certifications from active docs.

Historical names appear here only to make the transition traceable. The six displayed Godot excerpts remain reference material, with missing native project/package work explicit. Together Mode and physical controller acceptance remain release requirements.

## History and rollback

History is retained. The pre-conversion default-branch commit is:

```text
385c9de45409c82e12a438e40d4b2d7a23fba533
```

Use that commit to inspect or recover prior files. Prefer a reviewed revert or a new branch from the preserved baseline if rollback is needed. Do not force-reset published history or replace unrelated repository work.

Changing the repository slug does not itself migrate browser saves across origins or update an external hosting configuration. Any deployment URL or external integration change requires its own verified result. The task does not authorize a fabricated native build or new paid service.
