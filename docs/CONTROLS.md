# DEAD RINGER: HADAL // TRENCH — play and recovery

## Controls

| Action | Keyboard/pointer | Touch interface |
| --- | --- | --- |
| Move | W/A/S/D; Up/Down arrows for forward/back | Left joystick |
| Turn | Left/Right arrows; horizontal drag over the scene | Horizontal drag over the scene |
| Fire | Space; scene click | Harpoon button or scene tap |
| Morph or leave disguise | Q | Morph |
| Anchor or release | L | Anchor |
| Blade | V | Blade |
| Ink clone | E | Ink Clone |
| Sonar | F | Sonar |
| Jet-dash | Either Shift key | Jet-Dash |
| Reload | R | Reload |
| Save / restart / restore | Toolbar buttons | Toolbar buttons |
| Change graphics tier | Toolbar selector | Toolbar selector |
| Mute effects | SFX ON / MUTED button | SFX ON / MUTED button |

Controller input, controller remapping, a second local player and join/rejoin are not implemented. Keyboard/pointer and touch support do not establish Xbox-controller support.

## First round

1. Open the Play tab. Move around the basin.
2. Approach a prop until the morph prompt appears, then use **Morph**.
3. Use **Anchor** to hold your disguise still. Fire or morph again to break it.
4. Follow the cyan beacon beam and stay near it until capture reaches 100%. Eliminating one rival also completes the slice objective.
5. Save the round, restart, then restore. The progress strip shows which steps were actually recorded.

The slice is a training environment. It continues after the objective; it does not yet run a complete match-end flow.

## Save → restart → restore

**Save** creates a snapshot of the player, rivals, clones and progress. **Restart** begins a fresh round without deleting that snapshot. **Restore** validates the saved data and returns to it.

To finish all nine tracker steps, complete movement, interaction, morphing and an objective before saving. Then restart and restore the same snapshot. Restoring before a matching restart does not complete the recovery tracker step.

The save key remains `dead_ringer_hadal_slice01_save_v3`. Browser storage is tied to the origin: changing host, scheme or port can make an existing save unavailable under the new address. Clearing site data also removes it.

If storage is unavailable, the on-screen message says **Session save only**. Keep that page open to restore the temporary snapshot. Invalid data is rejected with an on-screen message; the current round is retained.

## Focus and sound

Input state clears when the page loses focus or changes tabs, helping prevent stuck movement. Browser audio generally begins after a click, key or touch interaction. Use the sound toggle if effects are muted.

For smaller displays, start with the Fold-safe graphics preset and verify performance on the actual device. A phone-sized browser capture is not a physical-phone test.
