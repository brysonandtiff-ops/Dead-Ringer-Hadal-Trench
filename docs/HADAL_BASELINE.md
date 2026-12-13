# DEAD RINGER: HADAL // TRENCH — source baseline

**Migration date:** 13 December 2026, Perth.
**Edition:** offline browser slice 01.
**Source reference:** owner-supplied `Dead-Ringer-Hadal-Trench.html`.

## Source identity

| Item | Identity |
| --- | --- |
| Source HTML size | 4,735,432 bytes |
| Source HTML SHA-256 | `65fd7196f7fde765c4a3e95c47b9320f0a99ff620a9c076a9b6ac83defa328a9` |
| Git baseline before conversion | `385c9de45409c82e12a438e40d4b2d7a23fba533` |
| Published repaired source | `15672711c10c35baedb8186761a24daeb51fa829` |
| Displayed title | `DEAD RINGER: HADAL // TRENCH` |
| Repository name | `Dead-Ringer-Hadal-Trench` |
| Package slug | `dead-ringer-hadal-trench` |

The source HTML supplies the game, utility styles, renderer and concept image. The `parts_at_extraction` entries in [the reference manifest](REFERENCE_MANIFEST.json) record the original byte-identical extraction. They are historical provenance, not a claim that every current source file still has its original hash.

The current game script intentionally includes four narrow repairs: graphics preset startup, failed graphics initialization, Restore digest failure reporting, and clipboard denial reporting. Its SHA-256 is `4eb4c2a38b76c9e07a0d4206f85013bca78b7a8be844c5be8330ea6a8ca71afa`. Both CSS files, the bundled Three.js file and the concept JPEG retain their original extraction hashes. Gameplay rules, save namespace and visual identity are unchanged. Current tests, captures and publication correspondence belong in [verification](VERIFICATION.md).

## Technology inventory

| Component | Actual implementation |
| --- | --- |
| Game | Browser JavaScript with procedural 3D geometry |
| Renderer | Bundled Three.js r128, using WebGL |
| Interface | HTML, bundled Tailwind CSS 3.4.17 and game-specific CSS |
| Audio | Procedural Web Audio effects; requires browser user activation |
| Input | Keyboard, pointer and touch |
| Persistence | Browser localStorage; session-only memory fallback; version 3 snapshots |
| Integrity checks | SHA-256 through Web Crypto; labeled FNV-1a fallback where Web Crypto is unavailable |
| Local server | Node.js built-in HTTP/filesystem libraries |
| Network game service | None |
| Native Godot content | Six excerpts displayed inside the browser; no complete runnable project |

Keep dependency license notices with extracted files. Bundled dependencies allow the app to run without third-party asset requests; that is not a claim that every browser/platform has been tested.

## Supplied world and mechanics

The basin contains five tidepools, 12 world props across six forms, four rival bots, a capture beacon, a destroyer ramp/deck and a shrinking ocean wall. The Play tab is the live browser scene. The Design tab is reference material. The Godot tab is a code excerpt viewer.

The nine-step ledger records start, level entry, movement, interaction, morphing, objective completion, saving, restarting and restoring. It is an in-game progress guide. It is not a release certificate or automated test result.

## Native target

Godot **4.7.2** remains the stated native design target. The embedded `project.godot` refers to missing scenes and startup scripts. The referenced archive is not part of the supplied file. Do not require an unrelated local Godot installation to run browser checks, or report the excerpts as a compiled/exported engine build.

## Work order

- **Project:** DEAD RINGER: HADAL // TRENCH browser repository.
- **Goal:** make the supplied game the active application and align repository naming, files, documentation and verification with it.
- **Executor:** the authorized coding session and connected repository tools; HORIZON remains the game-development coordination interface.
- **Requirements:** retain Git history, preserve supplied artwork/identity and existing Hadal saves, use honest browser/native evidence boundaries.
- **Completion criteria:** converted source, corrected project documents, working serve/check commands, genuine browser checks and media, and verified remote repository metadata.
- **Current evidence:** consult [verification](VERIFICATION.md); release/device certification is separate from migration completion.
