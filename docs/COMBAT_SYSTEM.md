# DEAD RINGER: HADAL // TRENCH — combat and prop rules

These values describe the browser implementation in [`js/dead-ringer.js`](../js/dead-ringer.js). They are not a native Godot verification result.

## Round and objective

The diver starts with 100 hull health, 50 pressure shield and 28 harpoon rounds. Four rival bots inhabit the basin. Capturing the telemetry beacon or eliminating one rival completes the slice objective; completing the objective does not end the simulation.

The beacon at `(0, -18)` gains 34 percentage points per second while the diver is within 4.3 units. The ocean boundary contracts from radius 94 to 30. Being outside it drains health, with a training floor of 10. Rival attacks also preserve a training health floor. A full death, elimination and victory system is not implemented.

## Weapons and actions

| Action | Browser rule |
| --- | --- |
| Kestrel-H9 harpoon | 24 base damage; 28-round magazine; 0.14-second firing interval |
| Ambush shot | 45% damage bonus, rounded by the game |
| False-prop shot | Costs 4 shield when the shot strikes a non-rival prop |
| Volt-Fin blade | 48 base damage; 1.6× against disguised rivals; ambush bonus when active |
| Reload | 1.25 seconds |
| Ink clone | 9-second cooldown; clone lasts 12 seconds |
| Sonar | Reveals rivals within 36 units; 11-second cooldown |
| Jet-dash | Moves 7.8 units; 4.5-second cooldown |

Shooting while disguised breaks the disguise and gives an ambush attack. The current hit selection uses horizontal direction and distance checks, not a world-geometry raycast; props and structures do not provide complete collision or bullet occlusion.

## Prop forms

Walk close to a world prop, use **Morph**, then use **Anchor** to hold the disguise still. Movement releases the anchor.

| Prop | Shield gained | Movement multiplier | Special behavior |
| --- | ---: | ---: | --- |
| Barnacle Naval Mine | 35 | 0.90× | Breaking disguise deals 65 damage within 6.5 units |
| Bioluminescent Coral Pod | 20 | 0.96× | Regenerates 6 shield per second while anchored |
| Abyssal Diving Bell | 45 | 0.85× | Heavier pressure shield |
| Hydrothermal Smoker | 30 | 0.92× | Breaking disguise halves remaining dash cooldown |
| Sunken Destroyer Bell | 25 | 0.95× | Breaking disguise reveals rivals within 14 units |
| Trench Telemetry Buoy | 15 | 1.14× | Faster disguised movement |

There are 12 placed prop instances across these six forms. Current balance permits repeated morphing to replenish shield; this is an open balancing issue.

## Tidepool tells

Movement and gunfire in shallow water produce visible ripples. Rival mimics in tidepools pulse every 2.2 seconds. A still or anchored player disguise can conceal the player from the simple rival behavior unless a tidepool wake exposes it.

## Persistence boundary

The snapshot includes player combat state, all four rivals, active clones and the slice tracker. The save key is `dead_ringer_hadal_slice01_save_v3` and the schema version is 3. Restore rejects invalid schema, invalid values and digest mismatches before resetting the current round. See [controls](CONTROLS.md) for the recovery sequence and [known limitations](KNOWN_LIMITATIONS.md) for what is not persistent or certified.
