# Pressure War — local arena development preview
Owner direction: turn Dead Ringer into a unique PvP gun arena; 13 December 2026.
Base: fbe4d4c4de88e26e49066e4aabe797ac1c71637c.
Design decision: additive mode to preserve the original mission, co-op, artwork and saves.

## Rules
- Two local hunters, independent camera and input ownership, first to three round wins.
- Needle Rifle: 15 damage, 5 pressure, 12 rounds. Breaker Cannon: 38 damage, 22 pressure, 3 rounds. Echo Repeater: 22 damage, 11 pressure, 7 rounds; hits expose the rival's signal.
- Weapon magazines remain independent after switching. Reloads take time. Every shot emits a visible tracer, consumes pressure and exposes the shooter. Opponent signal distance is shown while revealed.
- Three uncontested pressure vents speed recharge; sonar reveals both hunters. Brace reduces frontal damage; jet dash spends pressure and cannot cross solid cover.
- Contracting field starts at 30 seconds; outside it, hull drains. Time limit 90 seconds. Simultaneous knockouts and equal-health timeouts are draws.
- Reuse canonical procedural hunters and palette; same held model across weapon selections. No new model or animation certification. New arena geometry is a first-pass symmetric greybox, not final art.
- Preserve original mission's routes and inputs; add explicit arena page allowlist, no broader file exposure. Arena bindings are separate from mission bindings. No account, backend, matchmaking or online play.

## Acceptance
Run npm run verify and npm run test:arena. Source-level combat rules and HTTP tests do not prove WebGL, full input flow, audio, real hardware, accessibility or runtime performance. The historical mission browser evidence is not transferred to the arena. New browser proof must cover join/rejoin, keyboard ownership, both simulated pads, remapping, pause, portrait/landscape, full match, actual audio and genuine runtime capture. Physical Xbox and phone verification, native integration and independent review remain required. No release claims.

Rollback: remove the development branch or revert its additive change after review; original mission data is untouched.
