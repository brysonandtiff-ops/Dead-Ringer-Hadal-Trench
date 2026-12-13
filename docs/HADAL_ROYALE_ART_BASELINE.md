# HADAL ROYALE — World Art Baseline V1
TYRASIC CREATIONS / S.I.R.E. visual direction. Owner approved 14 December 2026 (Perth).
Baseline ID: HADAL-ROYALE-WORLD-ART-V1.

**Mandatory quality target, not finished artwork or runtime evidence.** The owner selected the generated shipwreck and ocean-wall image as the baseline for future world detail, art look, animation and VFX. The exact image is immutable; do not regenerate, retouch, recolor or substitute it without a new owner-approved baseline revision. This is a Royale-only standard. The approved Abyssal Hunters mission reference and Pressure War remain separate, unchanged identities.

![Owner-approved generated world quality target — concept only, not gameplay](references/dead-ringer-royale-world-baseline-v1.png)

- [Machine-readable reference manifest](HADAL_ROYALE_ART_BASELINE.json)
- Exact PNG SHA-256: a1f53204d51a8ceff76e08ba59df554fd0fb9ee46c64c1745399a572c468775f
- 1672 x 941 pixels; 3,537,142 bytes. [Original in S.I.R.E. Project Vault](https://drive.google.com/file/d/1mIfjY3l93OHutT2aOdFgL0BcvnW7oiKo/view?usp=drivesdk).
- Last implemented source at approval: b22f9fad7b0846c259590e64e850da528ca20a9f (Water Optics V8). The target is not yet achieved.

## Locked visual language — read directly from the approved image
- Huge torn and tilted rusted ship hull, with exposed ribs, open compartments, stacked decks, passages, platforms, stairs, railings, pipes and warm amber industrial lighting.
- Broken dark wet rock shelves, irregular coastline and tide channels, pools with visible underwater detail, cyan luminous coral-like growths, kelp and barnacle details. Connected ramps, natural arches and bridges link low ground, middle terraces and higher industrial landmarks.
- Depth through foreground water/rock detail, midground ship interiors, distant rigs, cranes, tanks and wreck silhouettes. No disconnected decorative scenery masquerading as walkable content.
- Towering curling ocean wall, luminous blue-green current structure, white foam, crest spray and wash against rocks. Storm clouds, cool light shafts, mist and atmospheric separation; warm light inside the wreck contrasts with the colder exterior.
- Keep the established obsidian/cyan/emerald, violet morph, amber hazard and crimson threat colour roles and existing hunter silhouette identity. Visual quality and atmosphere must never hide combat cues.

The image defines composition, material language, environment density, lighting mood and motion inspiration. It does not specify an exact map plan, physics implementation, playable dimensions, asset topology or performance result. The following is an engineering interpretation of the approved image and the preceding owner brief.

## Production requirements and acceptance
| Workstream | Required target | Evidence before passing |
| --- | --- | --- |
| World / level design | Connected, larger basin; actual enterable wreck rooms, corridors and decks with multiple entrances/exits; 0m floor, 3–8m middle decks and 10–18m high-ground routes per existing design brief | Traversal through both entrances, ramps and stairs; collision, cover, camera, sightline, AI navigation and shrinking wall checks on every added route |
| Terrain / shoreline | Irregular wet basalt terraces, stepped rocks, connected channels, natural banks and shallow pool margins; detail follows terrain rather than rectangular noise | Overhead map plus eye-level walkthrough; geometry and collision agree; walkable slopes and ledges verified |
| Models / HELIX / Asset Forge | Rusted hull sections, cutaway ribs, deck fittings, railings, bridges, cranes, pipes, coral, kelp, barnacles; reusable modular pieces with UVs, coherent PBR materials and LODs | Exact asset manifest; four orthographic views of each new model; native Blender import/export when runner is available; measured geometry/texture budgets and no invalid topology |
| Materials / technical art | Obsidian rock, layered wetness, patina, chipped steel, algae and corrosion; real roughness/normal response and restrained bioluminescence | Matched real-render material close-ups at several angles and lighting states; original approved art unchanged |
| Water / VFX | Coherent swells and breaking crests, white spray, foam advected by wash, depth/refraction and reflection, shore contact splashes and bounded particles | Genuine motion captures showing crest/shore interaction and multiple phases; verify water footprint, depth, ripple readability and effects budgets. Label approximations; do not claim a full fluid solver or real reflection unless tested |
| Environmental animation | Flowing kelp, hanging cables, moving mist, wind-driven spray, current motion, rotating or moving equipment where relevant | Complete actual loops/clips and natural start/end transitions; no static screenshot accepted as animation evidence; full native clips per LAW-105 where applicable |
| Player animation and gameplay effects | Grounded locomotion over slopes/stairs, weapon pose continuity, footstep water interaction, dash/morph/breach/sonar feedback; maintain the distinct gameplay tell system | End-to-end real gameplay captures and input checks, synchronized footsteps/splash effects, preserved timing and damage rules unless separately approved |
| Lighting / cinematic staging | Cold exterior ocean lighting, cyan/emerald reflections, amber-lit interior passages, readable foreground silhouettes, controlled volumetric impression and depth | Matched camera captures across interiors and exterior routes; lighting tiers, fog and threat visibility verified; no fake lighting pass via concept image |
| GPU / optimisation | Actual WebGL rendering, bounded geometry, instancing, texture/LOD budgets, shared split-screen resources; FOLD_SAFE targets 60 FPS without disabling essential tells | Real GPU render and measured frame timing on supported hardware; physical Fold and Xbox Together acceptance. CPU fallback remains functional and honestly labelled |
| Independent review / evidence | Compare the current actual runtime against this exact reference, with clearly separated concept, isolated asset render and actual gameplay | Source SHA, original media, hashes, test commands, device/settings and independent art/runtime review. No release/freeze until required gates pass |

## Execution order — existing S.I.R.E. workflow
1. **Renderer readiness and budget:** verify real GPU access; measure the current V8 baseline and preserve CPU compatibility. No paid infrastructure without owner approval.
2. **Walkable world:** prototype height-aware movement/raycast/navigation and a connected wreck interior with a reversible map change. Add terrain and natural coastline incrementally; retest combat, Together, storm and save boundaries.
3. **Art production:** use the existing visual-direction planner and HELIX/Asset Forge routes to produce reusable modular assets and materials, where a real authenticated Blender-capable executor exists. Keep original reference bytes.
4. **Water, lighting, animation and VFX:** build visible crest/wash/splash interactions and depth-aware optical shading; add animated world details and complete motion clips. Validate gameplay tell separation and performance.
5. **Integrate, prove and review:** capture matched runtime shots and clickable gameplay videos, plus model/animation proof; archive against exact source. Independent review decides visual acceptance separately from functional regression.

Route gameplay/height/navigation work to KRAIT, engine/render integration to HORIZON/LILITH, models/rigging/animation to HELIX and Asset Forge, and review through the existing independent QA/Git Stop gates. These are work ownership routes, not evidence that disconnected specialist roles have executed.

## Current baseline comparison — not a pass
V8 currently has a 96m flat playable basin, four encounter sectors, fourteen cover footprints, eight tested ground routes, six functional prop families and procedural optical water. The art target adds an intended quality bar; it does not silently change those mechanics. Full walkable vertical tiers and connected wreck interiors, natural shore terrain, breaking-wave contact/splash interactions, richer cinematic lighting and detailed asset/animation production are outstanding. Existing Termux Firefox cannot initialize WebGL; CPU screenshots are reduced-detail compatibility proof. No genuine GPU, Blender, physical Fold/Xbox or independent art certification is established by this approval.

Do not substitute the concept as a splash background and count that as world implementation. Every future visual pass must reference this baseline ID, identify which criteria it advances, retain the exact reference, and show real current-build evidence. A source/test pass is not visual acceptance. See [Hadal Royale](HADAL_ROYALE.md) and [the existing work order](WORK_ORDER.md) for implementation and gates.
