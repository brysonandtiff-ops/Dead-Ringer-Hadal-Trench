# Abyssal Hunters — controls, mission and recovery

These controls describe the current browser playtest. Open the in-game **Controls** panel for the active per-player bindings, especially after remapping.

## Default controls

| Action | Keyboard / pointer | Standard controller | Touch |
| --- | --- | --- | --- |
| Move | WASD; Up/Down arrows also move forward/back | Left stick | Left movement stick |
| Aim | Left/Right arrows or horizontal drag | Right stick | Drag across the scene |
| Harpoon | Space or a short scene click | RT | Harpoon button or a short scene tap |
| Pressure surge | Q | Y | Pressure Surge |
| Brace | L | D-pad Up | Brace |
| Trench blade | V | B | Blade |
| Echo beacon | E | RB | Echo Beacon |
| Sonar | F | LB | Sonar |
| Jet dash | Shift | A | Jet Dash |
| Reload | R | X | Reload |
| Join / reconnect / controls | Controls toolbar | Menu | Controls toolbar |
| Save / Restart / Restore | Toolbar buttons | Use the browser toolbar | Toolbar buttons |

Controller names follow the browser's standard gamepad mapping. Custom controllers may need explicit assignment and remapping. Browser simulations do not establish physical Xbox/PlayStation, Bluetooth or phone acceptance.

## Recover, return, extract

1. Enter the Mission tab and travel through Station R-7 toward the amber relay cell.
2. Walk close to the cell to recover it. Carrying it slows the hunter slightly.
3. Return to the marked extraction platform. Keep the carrier inside it for three seconds to extract.
4. Use Pressure Surge or Sonar to expose a stalker's weak point, Brace toward an incoming attack, or place an Echo Beacon to lure threats away.
5. A defeated creature does not complete the mission. If all active hunters are down, use Restart or Restore. A living partner can revive a downed hunter by standing still nearby.

The Mission log records the actual start, entry, movement, cell recovery, surge, extraction, save, restart and restore steps. It is a progress guide, not an automated test result.

## Together and input ownership

Select **Together** for two local actors and split views. Use two standard controllers, or assign keyboard/mouse/touch to either hunter and a controller to the other. The keyboard/pointer route has one owner at a time; unassigned input must not control a hunter. When no hunter owns keyboard/touch, the on-screen touch controls are hidden.

Press Menu to join or reconnect a controller. A disconnected assigned device pauses the shared encounter. Rejoin and release held controls before continuing. Assignment and remapping live in the Controls dialog; bindings are separate for each hunter. Reusing a binding swaps the conflicting actions. Menu remains reserved for joining and recovery.

Together is local play in a single browser. It has no online peer connection or network synchronization.

## Save → Restart → Restore

Save records the mission, active hunters, stalkers, echo beacons and progress ledger. Restart begins a new encounter without deleting the saved snapshot. Restore validates the complete envelope, schema, actor/world fields and integrity checksum before replacing the current round. An invalid save must leave that round intact.

Both hunter save formats use schema 1, with separate keys:

- `dead_ringer_abyssal_hunters_solo_v1`.
- `dead_ringer_abyssal_hunters_together_v1`.

The older `dead_ringer_hadal_slice01_save_v3` and `dead_ringer_hadal_together_save_v1` slots remain separate legacy data and are not imported as hunter saves. Saving in this edition must not overwrite them.

Saves belong to the browser origin: changing host, port or scheme changes access to local storage. Clearing site data removes it. When storage is denied, the game reports a session-only save; keep the page open. A failed hash operation or corrupt snapshot must report failure, retain the current mission and allow a retry. The checksum detects corruption; it is not encryption or authentication.

## Focus, sound and graphics

Changing tabs, opening controls, losing focus or hiding the page clears held input and pauses gameplay where applicable. Audio begins after browser user activation. SFX ON / MUTED controls the procedural sound effects. If audio initialization or synthesis fails, AUDIO UNAVAILABLE is shown while play continues; select it to retry.

Choose Low, Balanced, High or Ultra graphics. Low is the initial choice on small/coarse-pointer displays. Presets adjust rendering cost, not a guaranteed frame rate. Browser zoom is permitted; test target-device readability and control reach.

If graphics initialization fails, the game should display the failure while leaving Art Direction and Field Guide usable. Those panels do not establish a successful game launch. Copy Field Notes reports clipboard failure honestly when copying is denied.
