# DEAD RINGER: HADAL // TRENCH — Last Signal Standing
TYRASIC CREATIONS · S.I.R.E. governed browser development slice.
Owner brief: original PvP Three.js battle royale, 13 Dec 2026.
Base: f4572b7f6655fb7b00392556b4f52b91de28c258 (existing Pressure War draft #2). No new repository.

## Visual direction
Follow the latest Hadal Trench direction: drained seabed, living ocean storm and obsidian basalt #04070d / #111923, emerald #00efc7, cyan #00d6ff, violet #a855f7, amber #fbbf24, danger #ff3b5c. Reuse the shipped Three.js r128, input router and procedural hunter models. Preserve canonical artwork, historical source and saves.
- One bounded playable floor: 96m initial diameter. 200m tall inward-visible animated water cylinder, shrinking radius follows match rules. Analytical currents, crest tint, ring and bounded mist, no fluid simulation.
- Readable cover aligned to collision rectangles. Four tidepools are shared gameplay and visual coordinates. Distant wreck, oil rig, laboratory and smoker silhouettes are scenic landmarks, not fully walkable sectors.
- Four quality settings change wall tessellation, decorative detail, mist and resolution cap. FOLD_SAFE is a target, not a performance certification.
- Six procedural prop families use shared art resources and exact gameplay identity; no new four-angle model certification or final animation proof.

## Rules and match
Eight contestants, either one local human + seven bots or two locally controlled competitive humans + six bots. Lobby weapon choice: Kestrel-H9, Cavitation SMG, Rail-Speargun. Independent player inputs, persistent arena-only remaps and touch joystick. No server peers, matchmaking, account service or online play.
- Scan nearest valid object within 6.8m, spend 12 pressure; Q toggles morph/breach. L anchors. Armed after 0.8s. A charged breach grants +45% damage for 2.2s.
- Mine: 65 damage within 6.5m with solid cover occlusion. Coral: +6 shield/s anchored. Smoker: steam damage within 3.5m, halve dash cooldown. Diving bell: +45 temporary armour once per morph, not a toggle refill. Brass bell: 14m reveal. Buoy: +14% disguised movement speed.
- Innocent prop gun hit: -4 shield and shooter exposed. Silent blade does 1.6x against disguises. Decoy owner and expiry separate; shooter exposed when popped. Sonar: 36m. Tidepool ripples: moving/firing, and idle disguises every 2.2s. Jet dash consumes pressure and respects cover.
- Wall starts closing after 20s. Exposure damages shields/hull. End when last competitor survives, all local players lose, or 240s safety limit resolves by remaining health/kills. At <=12m radius the extraction beacon lights up; hold centre uncontested for 4s to win.
- HUD includes match strip, per-hunter hull/shield/pressure, weapon, morph status, cooldowns, sonar radar, touch controls and field log. The field log is not a replay implementation.
- Original Solo/Together mission and Pressure War duel remain separate routes; original input binding and save keys are untouched.

## Gate record
S.I.R.E. professional game team role blueprint was inspected. Authenticated Codex CLI was available; bounded technical-art task produced no file and its session ended without usable result. Builder completed the module directly. Do not count a planning role or attempted worker as delivered work. Git Stop governs publication; independent review is distinct. A separate authenticated Codex read-only review exited 1 with a usage-limit error. No review findings or independent certification were produced; no credits were purchased.
Run npm run verify (existing plus new checks), npm run test:royale (rules + real bundled Three.js geometry construction with controlled canvas fixture). Geometry construction is not shader compilation, actual WebGL rendering or gameplay video. The installed Termux Firefox failed its headless software framebuffer probe; Playwright could not launch. No new browser dependency or paid executor installed.
Required before promoting: real browser match and controller join/rejoin tests, runtime screenshot and clickable video from exact source, shader/visual checks, physical Galaxy Fold and Xbox acceptance, performance/thermal measurement, independent technical and art review. Expanded 4 walkable sectors/3 vertical tiers, 4 final rig archetypes, full 12+ prop roster, online networking, replay and final asset/animation proof are unfinished. Native Godot remains separate.
Rollback: revert the isolated Royale commit after review; previous mission and duel remain intact.
