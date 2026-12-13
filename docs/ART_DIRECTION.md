# Abyssal Hunters — approved art direction

## Owner decision

The owner approved the proposed **Abyssal Hunters** direction on 13 December 2026 after requesting removal of the earlier prop direction and an improved art style and theme. The active title is **DEAD RINGER: HADAL // TRENCH — Abyssal Hunters**. This document is the canonical direction, summarized in `VISUAL_IDENTITY.md`. Earlier identity guidance remains in Git history and the original assets remain preserved.

## Canonical reference

- File: [`assets/dead-ringer-abyssal-hunters-concept.png`](../assets/dead-ringer-abyssal-hunters-concept.png).
- SHA-256: `21d4f032fc2e8e5f7dcec9648af093688131a1dc8fcb1c924797245fca365856`.
- Size: 2,746,555 bytes; 1024 × 1536 pixels.
- Source: the generated concept explicitly selected and approved by the owner in this task.
- Preservation: copied byte-for-byte. The image's original proposal stamp and “CONCEPT ART — NOT GAMEPLAY” text remain intact.

The image is a visual target, not a screenshot of the shipped game. The Art Direction tab must identify it as concept art. Runtime screenshots and video must be captured from the actual Mission view and identified separately.

## Visual language

**Hunters:** recognizable human silhouettes, ivory pressure armor, teal fabric/equipment, copper mechanical fittings, dark flexible joints and amber helmet lights. Keep the heavy hunter and scout distinguishable at gameplay scale.

**Station:** a deep-sea research outpost embedded in a trench. Cold blue/teal atmosphere, worn structural metal, observation modules, walkways, rails, floodlights and warm entrance lighting establish depth and a readable route. Preserve sight lines around the relay and combat spaces.

**Creatures:** Echo Stalkers use an angular, asymmetric outline, cold luminous detail, visible limbs and clear warning postures. Shape, animation and readable attack cues carry threat information; the interface should not conceal the encounter.

**Interface:** compact station signage, sturdy rectangular controls, clear labels, dark navy surfaces, restrained teal borders and amber action emphasis. Keep the live viewport dominant. Use system fonts with legible weights and no required external font service.

## Interface palette

| Role | Color |
| --- | --- |
| Deep navy background | `#07141c` |
| Panel | `#0d2029` |
| Raised panel | `#142e37` |
| Structural line | `#35515b` |
| Teal guidance and pressure | `#76c8c7` |
| Ivory primary text and armor | `#eee8d9` |
| Secondary text | `#acbfc2` |
| Copper signage and hardware | `#cb8c60` |
| Amber action and warning | `#ffb65d` |

These are interface tokens, not proof of a final renderer/color grade. The 3D scene uses its own lighting and material values to approach the approved reference.

## Gameplay-facing language

The active experience is a hunter encounter. Use **Pressure Surge**, **Brace**, **Echo Beacon**, **Harpoon**, **Trench Blade**, **Sonar** and **Jet Dash**. Navigation is **Mission / Art Direction / Field Guide**. The field guide contains actual mission and control information, not incomplete native-engine code excerpts.

The stable internal input IDs `morph`, `anchor` and `clone`, and the matching DOM hooks, remain compatibility identifiers. They are not player-facing mechanic names. Keep prompts and remapped bindings truthful to the acting player and assigned device.

## Accessibility and layout requirements

Allow browser zoom; do not use `maximum-scale=1` or `user-scalable=no`. Provide visible keyboard focus, readable labels, accessible form names and sufficiently large action targets. Keep the controls dialog scrollable at narrow widths and zoom. On small screens, compact HUD panels should leave room to see threats and aim. Together viewports must match their camera aspects after resizing. Hide unused touch controls when no hunter owns keyboard/touch input.

Reduced-motion preferences disable unnecessary interface transitions. This does not itself prove motion accessibility in the 3D game; test and document that behavior separately.

## Preserve and prove

The original concept JPG and legacy stylesheet payloads remain byte-identical. Do not edit them to manufacture correspondence with the new direction. Earlier screenshots, video and reports remain attached to their original source revisions.

Compare real desktop and phone-size Mission captures with this approved reference, inspect the actual hunter and creature forms, and review the full running interaction. Concept likeness, browser acceptance, physical device acceptance and native-engine packaging are separate findings. Genuine desktop and portrait captures have been compared against the reference: the ivory/copper diver, teal scout, worn R-7 station and visible Echo Stalkers carry the approved direction, with distinct readable portrait views. This is a stylised procedural browser implementation, not a claim of concept-level production detail. Genuine normal-clock Solo/Together missions and phone-touch footage now demonstrate the implemented motion and actual game audio; [VIDEO_PROVENANCE.md](VIDEO_PROVENANCE.md) records their limits.
