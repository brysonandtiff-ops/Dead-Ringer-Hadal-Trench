# Abyssal Hunters — encounter and combat rules

These are implementation rules from [`js/dead-ringer.js`](../js/dead-ringer.js) and the station definitions in [`js/dead-ringer-world.js`](../js/dead-ringer-world.js). They describe the browser playtest; current runtime results belong in [verification](VERIFICATION.md).

## Mission and state

A hunter starts with 100 hull health, 60 pressure and a 28-round harpoon magazine. Four Echo Stalkers patrol the station, each starting with 100 health. The Heavy and Scout use the same equipment rules and maintain independent combat state.

Recover the relay power cell by approaching it within 2.7 world units, then return it to the extraction area and remain inside for three seconds. Carrying the cell reduces movement speed to 88% of normal. Extraction progress decays when the carrier leaves the area. Kills are tracked but never substitute for recovering the cell. Either hunter can carry it in Together Mode; extraction is a team result.

The safe boundary contracts from radius 52 toward 18 at 0.08 units per simulated second. Outside it, health drains at five per second and can reach zero. A downed carrier drops the cell. When no active hunter remains alive, the mission is lost. Success or failure stops the active encounter until recovery/restart.

A stationary living partner within 2.7 units revives a downed hunter after 2.5 uninterrupted seconds, restoring 50 health, 15 pressure and two seconds of invulnerability. This local revive flow does not establish network co-op.

## Equipment

| Action | Current browser rule |
| --- | --- |
| Pressure Surge | Costs 20 pressure; six-second cooldown. Forward pulse reaches seven units with line-of-sight checks, deals 12 damage, staggers for 1.5 seconds and exposes weak points for 3.5 seconds. |
| Brace | Toggle a directional frontal guard that reduces incoming attack damage to 25%. Entering it requires at least three pressure; while braced, it drains six per second. Movement releases the guard. |
| Harpoon | 24 damage, or 36 while the target is exposed; 28-round magazine; 0.18-second firing interval. Loud attacks attract attention. |
| Trench Blade | 45 damage, or 65 against an exposed target; 3.3-unit range; 0.65-second cooldown. A quiet close-range attack. |
| Reload | 1.25 seconds to refill the magazine. |
| Echo Beacon | Nine-second cooldown; 12-second lifetime; at most two active beacons per hunter. Its pulses attract nearby stalkers. |
| Sonar | Eleven-second cooldown; reveals and exposes living stalkers within 36 units for four seconds. Nearby creatures hear the sweep. |
| Jet Dash | 4.5-second cooldown; attempts a 7.8-unit forward move in collision-checked steps. |

Pressure absorbs ordinary damage before health. Outside Brace, pressure regenerates at three per second when the hunter's noise timer is clear. Pressure Surge and loud equipment temporarily interrupt that quiet recharge.

## Stalkers and collision

Echo Stalkers patrol, investigate sound and lures, telegraph an attack, charge, recover or stagger. A charge has a visible 0.8-second warning and lasts up to 0.65 seconds. An attack can deal 24 damage before pressure/Brace protection. Close targets, noise and echo beacons influence their choice of target.

The browser uses a planar movement model with station obstacle colliders and line-of-sight checks for relevant attacks. The visual scene includes elevated structures and background machinery, but this is not a general-purpose 3D physics, jumping or navigation-mesh implementation. Do not interpret every rendered detail as walkable collision geometry.

## Persistence and compatibility

Hunter and world schemas are validated independently. Unknown fields, invalid actor values, impossible ownership/mission relationships, corrupt integrity data and incompatible legacy envelopes must be rejected before restore application. Tests cover the previously reproduced case where world fields masked corrupt actor data.

The active names are Pressure Surge, Brace and Echo Beacon. Legacy internal binding IDs `morph`, `anchor` and `clone` stay stable only to preserve input mappings. Active prop/disguise mechanics, false-prop tax and old ambush rules do not belong to this edition.

See [controls and recovery](CONTROLS.md), [known limitations](KNOWN_LIMITATIONS.md) and [current verification](VERIFICATION.md) for the exact test and device boundaries.
