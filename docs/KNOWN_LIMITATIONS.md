# DEAD RINGER: HADAL // TRENCH — known limitations

The migration establishes the supplied browser game as the current project. It does not certify a finished multiplayer or native release.

| Area | Current limitation | Required evidence or work |
| --- | --- | --- |
| Together Mode | One local player only; no second-player input, join/rejoin or remapping | Implement and test the required two-player flow with two Xbox controllers and mixed controller/keyboard input |
| Controllers | No Gamepad API handling | Implement mappings and run genuine device tests |
| Networking | Four local bots; no multiplayer relay or synchronization | Implement the approved network architecture and test real peers before claiming online play |
| Native engine | Six Godot excerpts; missing project scenes/startup files/archive | Obtain/build the complete approved Godot 4.7.2 project and test it in the actual engine |
| Packaging | No verified APK, desktop/native export or store package | Produce and validate packages for each supported target |
| Physical devices | Browser emulation does not prove Fold, controller or TV acceptance | Capture actual device identity, play and recovery results |
| Match rules | Health floors keep the player alive; an objective does not end the round | Complete and test death, round end, victory and retry rules |
| Collision | Movement clamps arena bounds and follows a ramp height function; world props do not provide complete collision | Implement and test geometry collision and shot occlusion |
| Balance | Repeated morphing can refill shield | Define and test the intended recharge/cooldown policy |
| Persistence | Saves belong to one browser/origin; fallback survives only in the open page | Reload, denied-storage and corrupt/digest-failure behavior have browser coverage; cross-origin export/migration is not implemented |
| Accessibility | Touch controls and readable labels are present; full assistive-technology and remapping acceptance is unverified | Perform keyboard, focus, contrast, zoom and assistive-technology checks |
| Performance | No hardware-wide frame-rate or memory certification | Measure on named target devices using the actual scene |

## Repaired browser boundaries

The current integration applies the selected graphics preset at startup, leaves the reference tabs usable when 3D initialization fails, reports Restore digest failures while retaining the current round, and reports clipboard denial without claiming a copy succeeded. The extended suite reproduced all four defects on the original game script and passed all 17 checks after repair. See [verification](VERIFICATION.md) for source identity and fault-injection scope.

These repairs do not change the gameplay rules, save namespace, palette, artwork or geometry limits below.

## Reference geometry gaps

The supplied design copy describes a 200 m ocean wall and three-tier verticality. Its current browser wall geometry is 78 units tall. The walkable destroyer deck reaches 3.4 units, while parts of the design copy say 3.8 m. The elevated oil rig is visual geometry, with no corresponding walkable tier in the height function. These differences are design/runtime gaps, not verified native features.

## Evidence boundaries

The concept JPEG is approved visual reference, not a gameplay screenshot. Static production notes and the in-game nine-step tracker are not test reports. Genuine migration test results and captures are listed in [verification](VERIFICATION.md). A passing source check, mocked browser input or software WebGL run should retain its exact label.
