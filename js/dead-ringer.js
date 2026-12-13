
    // ==================== PROCEDURAL ABYSSAL WEB AUDIO SYNTHESIZER ====================
    const Sfx = {
      ctx: null,
      muted: false,
      ensure() {
        if (this.muted) return null;
        if (!this.ctx) {
          const AC = window.AudioContext || window.webkitAudioContext;
          if (AC) this.ctx = new AC();
        }
        if (this.ctx && this.ctx.state === 'suspended') {
          this.ctx.resume().catch(() => {});
        }
        return this.ctx;
      },
      chirp(f1, f2, dur, type, gainVal) {
        const ctx = this.ensure();
        if (!ctx) return;
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = type || 'sine';
        osc.frequency.setValueAtTime(f1, now);
        osc.frequency.exponentialRampToValueAtTime(Math.max(28, f2), now + dur);
        gain.gain.setValueAtTime(gainVal || 0.12, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + dur);
      },
      play(cue) {
        if (cue === 'fire') this.chirp(560, 145, 0.08, 'sawtooth', 0.11);
        else if (cue === 'melee') this.chirp(250, 660, 0.11, 'triangle', 0.15);
        else if (cue === 'morph') this.chirp(260, 920, 0.16, 'sine', 0.14);
        else if (cue === 'mine') {
          this.chirp(190, 42, 0.28, 'sawtooth', 0.2);
          setTimeout(() => this.chirp(320, 75, 0.18, 'square', 0.12), 45);
        }
        else if (cue === 'ripple') this.chirp(480, 720, 0.09, 'sine', 0.06);
        else if (cue === 'ambush') this.chirp(880, 140, 0.18, 'square', 0.13);
        else if (cue === 'sonar') this.chirp(1180, 680, 0.25, 'sine', 0.11);
        else if (cue === 'tax') this.chirp(170, 95, 0.14, 'sawtooth', 0.12);
        else if (cue === 'win') {
          this.chirp(440, 660, 0.14, 'triangle', 0.13);
          setTimeout(() => this.chirp(660, 1020, 0.2, 'triangle', 0.13), 110);
        }
      }
    };

    // ==================== S.I.R.E. 9-STAGE ONE PLAYABLE SLICE LEDGER ====================
    const SLICE_STAGES = [
      { id: 'START_GAME', label: '1.START' },
      { id: 'ENTER_LEVEL', label: '2.ENTER' },
      { id: 'MOVE', label: '3.MOVE' },
      { id: 'INTERACT', label: '4.INTERACT' },
      { id: 'USE_PRIMARY_MECHANIC', label: '5.MORPH' },
      { id: 'COMPLETE_OBJECTIVE', label: '6.OBJECTIVE' },
      { id: 'SAVE', label: '7.SAVE' },
      { id: 'RESTART', label: '8.RESTART' },
      { id: 'RESTORE_PROGRESS', label: '9.RESTORE' }
    ];
    const sliceLedger = {};
    SLICE_STAGES.forEach(s => { sliceLedger[s.id] = false; });

    function renderSliceStrip() {
      const strip = document.getElementById('slice-stages-strip');
      if (!strip) return;
      strip.innerHTML = SLICE_STAGES.map(s => {
        const ok = !!sliceLedger[s.id];
        const cls = ok
          ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/50'
          : 'bg-white/5 text-slate-400 border-white/10';
        return `<span title="${s.label}" data-num="${ok ? '✓' : s.label[0]}" class="mono text-[10px] px-1.5 py-0.5 rounded border ${cls}">${ok ? '✓ ' : ''}${s.label}</span>`;
      }).join('');
    }

    function markStage(id) {
      if (sliceLedger[id] === false) {
        sliceLedger[id] = true;
        renderSliceStrip();
      }
    }

    // ==================== DESIGN BIBLE & REPO DATA ====================
    const SIRE_10_STEPS = [
      ['1. READ', 'VERIFIED', 'S.I.R.E. LAW 105 Ω, LAW-108 DAG, 5-Gate Sovereign Workflow, One Playable Slice.'],
      ['2. FIND', 'VERIFIED', 'Locked Direction 3 HADAL // TRENCH on Offline browser edition.'],
      ['3. DEFINE', 'VERIFIED', 'Drained Seabed Prop Royale inside a 200m Roaring Bioluminescent Ocean Wall.'],
      ['4. RESEARCH', 'VERIFIED', 'Functional Prop Powers (65-DMG Naval Mine Blast) + Bioluminescent Tidepool Tells.'],
      ['5. SCOPE', 'VERIFIED', 'Mariana Basin, Sunken Destroyer ramp, Oil Rig, 5 Tidepools, 6 Abyssal Vessels.'],
      ['6. DESIGN', 'VERIFIED', 'Abyssal Basalt, Chromatophore Iridescence, Obsidian HUD & Fold touch controls.'],
      ['7. ENGINEER', 'VERIFIED', 'Godot 4.7.2 typed GDScript, TidepoolTellZone Area3D, 4 HORIZON tiers.'],
      ['8. PROTECT', 'VERIFIED', '$0.00 cost, Git + Cloudflare ready, Guarded PowerShell dirty-tree safety.'],
      ['9. PROVE', 'VERIFIED', 'Use the live 3D browser slice to check playability. The separate Godot ZIP is required for native tests.'],
      ['10. HANDOFF', 'READY', 'Native Godot and physical phone tests remain open.']
    ];

    const HORIZON_12_STAGES = [
      ['01. DRAW', 'Locked HADAL // TRENCH concept plate & cephalopod vessel silhouettes'],
      ['02. MAP', 'Mariana Containment Basin: Basalt seabed, Sunken Destroyer & Oil Rig'],
      ['03. RULES', '65-DMG Naval Mine Breach, Coral Shield Regen & Tidepool Wake Tells'],
      ['04. SHAPE', 'Spiked Naval Mines, Diving Bells, Coral Pods, Smoker Vents & Shipwreck'],
      ['05. PAINT', '3 HORIZON shaders: Abyssal Basalt, Chromatophore Morph & 200m Ocean Wall'],
      ['06. MOVE', 'Shipwreck deck boarding ramp (+3.8m), Cephalopod Jet-Dash & Seabed Anchor'],
      ['07. BLOCK', '5 Bioluminescent Tidepool choke points around central Telemetry Beacon'],
      ['08. PLAY', 'Kestrel-H9 Harpoon + Volt-Fin Trench Blade + Ink Clone + Sonar Pulse'],
      ['09. JOIN', 'Deterministic state snapshot ready for ENet/WebRTC PvP expansion'],
      ['10. GLOW', 'Bioluminescent ocean-crest foam, hydrothermal embers & ripple rings'],
      ['11. SCREEN', 'Obsidian HUD with live 9-gate Slice tracker & Tidepool Radar'],
      ['12. GOLD', 'Held honestly pending local Windows Godot 4.7.2 & Galaxy Fold APK test']
    ];

    const REPO_FILES = {
      'project.godot': `; Godot 4.7.2 Configuration — DEAD RINGER: HADAL // TRENCH (Slice 01)
config_version=5

[application]
config/name="DEAD RINGER: HADAL // TRENCH (Slice 01)"
config/version="0.2.0-hadal-slice01"
run/main_scene="res://scenes/main_slice01.tscn"
config/features=PackedStringArray("4.7", "Forward Plus")

[autoload]
HorizonTierManager="*res://autoloads/horizon_tier_manager.gd"
SireSliceTracker="*res://autoloads/sire_slice_tracker.gd"
DeadRingerSaveManager="*res://autoloads/dead_ringer_save_manager.gd"
ProceduralSfxBus="*res://autoloads/procedural_sfx_bus.gd"`,
      'scripts/world/tidepool_tell_zone.gd': `extends Area3D
class_name TidepoolTellZone

signal tidepool_disturbed(world_pos: Vector3, intensity: float, source_actor: Node3D)

@export var pool_radius: float = 5.5
var _ripple_timer: float = 0.0

func check_actor_disturbance(actor: Node3D, is_moving_or_firing: bool, is_subtle_mimic_pulse: bool) -> bool:
\tvar planar_dist: float = Vector2(actor.global_position.x - global_position.x, actor.global_position.z - global_position.z).length()
\tif planar_dist > pool_radius:
\t\treturn false
\tif is_moving_or_firing or is_subtle_mimic_pulse:
\t\t_ripple_timer = 1.1
\t\tProceduralSfxBus.play_cue("tidepool_ripple")
\t\ttidepool_disturbed.emit(actor.global_position, 1.0 if is_moving_or_firing else 0.45, actor)
\t\treturn true
\treturn false`,
      'scripts/player/operator_controller.gd': `extends CharacterBody3D
class_name OperatorController

# Cephalopod Chromatophore Rig + Naval Mine 65-DMG Shell Detonation +
# Coral Pod Anchor Regen + Kestrel-H9 Harpoon + Volt-Fin Trench Blade.
const MINE_DETONATION_DAMAGE: float = 65.0
const MINE_DETONATION_RADIUS: float = 6.5

func _detonate_naval_mine_shell() -> int:
\tProceduralSfxBus.play_cue("mine_detonation")
\tvar hits: int = 0
\tfor node in get_tree().get_nodes_in_group("rival_bots"):
\t\tif node is Node3D and (node as Node3D).global_position.distance_to(global_position) <= MINE_DETONATION_RADIUS:
\t\t\thits += 1
\t\t\tnode.call("receive_combat_damage", MINE_DETONATION_DAMAGE, self, true)
\treturn hits`,
      'shaders/horizon_ocean_wall.gdshader': `shader_type spatial;
render_mode blend_mix, depth_draw_never, cull_disabled, unshaded;

// 200m Roaring Bioluminescent Ocean Containment Wall
uniform vec4 deep_water_color : source_color = vec4(0.02, 0.24, 0.38, 0.56);
uniform vec4 crest_biolum_color : source_color = vec4(0.0, 0.94, 0.78, 0.88);
uniform float surge_speed : hint_range(0.4, 5.0) = 1.85;

void fragment() {
\tfloat churn = sin(UV.x * 36.0 + TIME * surge_speed) * cos(UV.y * 18.0 - TIME * surge_speed * 1.4);
\tfloat foam = smoothstep(0.35, 0.95, churn * 0.5 + 0.5);
\tALBEDO = mix(deep_water_color.rgb, crest_biolum_color.rgb, foam * 0.65);
\tALPHA = mix(deep_water_color.a, crest_biolum_color.a, foam * 0.5);
}`,
      'shaders/horizon_chromatophore_morph.gdshader': `shader_type spatial;
render_mode blend_mix, depth_draw_opaque, cull_back;

uniform vec4 cyan_shift : source_color = vec4(0.0, 0.84, 1.0, 1.0);
uniform vec4 violet_shift : source_color = vec4(0.66, 0.33, 0.97, 1.0);
uniform float chromatophore_speed : hint_range(0.5, 6.0) = 2.2;

void fragment() {
\tfloat band = sin((UV.y * 22.0) + TIME * chromatophore_speed) * 0.5 + 0.5;
\tfloat fresnel = pow(1.0 - clamp(dot(NORMAL, VIEW), 0.0, 1.0), 2.2);
\tvec3 irid = mix(cyan_shift.rgb, violet_shift.rgb, band);
\tALBEDO = irid * 0.55;
\tEMISSION = irid * (0.45 + fresnel * 1.35);
}`,
      '.sire/run_sire_autotest.ps1': `$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest
# Guarded PowerShell 7.6 Verifier (HADAL // TRENCH): preserves dirty trees,
# verifies 26 files under Python normal + -O, and runs Godot 4.7.2 headless
# Naval Mine morph + Tidepool + SHA-256 save/restore probe.`
    };

    function populateStaticPanels() {
      const s10 = document.getElementById('sire-10step-list');
      s10.innerHTML = SIRE_10_STEPS.map(([step, , desc]) => `
        <div class="p-2 rounded-lg bg-white/5 border border-white/10 flex items-start justify-between gap-2">
          <div><span class="mono font-bold text-white">${step}</span> — <span class="text-slate-300">${desc}</span></div>
          <span class="mono text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 shrink-0">NOTE</span>
        </div>
      `).join('');

      const h12 = document.getElementById('horizon-12stage-list');
      h12.innerHTML = HORIZON_12_STAGES.map(([st, desc]) => `
        <div class="p-2 rounded-lg bg-white/5 border border-white/10">
          <span class="mono font-bold text-emerald-300">${st}</span> — <span class="text-slate-300">${desc}</span>
        </div>
      `).join('');

      const listEl = document.getElementById('repo-file-list');
      const keys = Object.keys(REPO_FILES);
      function selectRepoFile(k) {
        document.getElementById('repo-active-filename').textContent = k;
        document.getElementById('repo-code-preview').textContent = REPO_FILES[k];
        Array.from(listEl.querySelectorAll('button')).forEach(b => {
          const active = b.getAttribute('data-file') === k;
          b.className = active
            ? 'w-full text-left mono text-xs px-3 py-2 rounded-xl bg-emerald-500/20 border border-emerald-400/50 text-white font-semibold'
            : 'w-full text-left mono text-xs px-3 py-2 rounded-xl bg-white/5 border border-white/10 text-slate-300 hover:text-white';
        });
      }
      listEl.innerHTML = keys.map(k => `<button type="button" data-file="${k}">${k}</button>`).join('');
      Array.from(listEl.querySelectorAll('button')).forEach(btn => {
        btn.addEventListener('click', () => selectRepoFile(btn.getAttribute('data-file')));
      });
      selectRepoFile(keys[0]);
    }

    // ==================== 3D HADAL // TRENCH ENGINE (THREE.JS) ====================
    const PROP_SPECS = {
      naval_mine:   { name: 'Barnacle Naval Mine',      color: 0x4b5563, emissive: 0xd97706, r: 0.72, h: 1.45, kind: 'mine',  shield: 35, speed: 0.90, power: '65 DMG Blast on Breach' },
      coral_pod:    { name: 'Bioluminescent Coral Pod', color: 0x0d9488, emissive: 0x00efc7, r: 0.75, h: 1.15, kind: 'coral', shield: 20, speed: 0.96, power: '+6 SHD/s while Anchored' },
      diving_bell:  { name: 'Abyssal Diving Bell',      color: 0x78350f, emissive: 0x38bdf8, r: 0.78, h: 1.95, kind: 'bell',  shield: 45, speed: 0.85, power: '+45 Heavy Pressure Hull' },
      vent_chimney: { name: 'Hydrothermal Smoker',      color: 0x292524, emissive: 0xf97316, r: 0.55, h: 2.25, kind: 'vent',  shield: 30, speed: 0.92, power: '50% Jet-Dash Refund' },
      ship_bell:    { name: 'Sunken Destroyer Bell',    color: 0xca8a04, emissive: 0xfacc15, r: 0.55, h: 1.35, kind: 'sbell', shield: 25, speed: 0.95, power: '14m Concussive Ping' },
      bathy_buoy:   { name: 'Trench Telemetry Buoy',    color: 0x0284c7, emissive: 0x00d6ff, r: 0.42, h: 1.75, kind: 'buoy',  shield: 15, speed: 1.14, power: '+14% Stealth Speed' }
    };

    let scene, camera, renderer, animId;
    let playerGroup, operatorMesh, disguiseMesh, lockRingMesh;
    let oceanWallGroup, oceanWallMesh, oceanCrestRing, sonarRingMesh, beaconRingMesh;
    const worldProps = [];
    const tidepools = [];
    const ripples = [];
    const blasts = [];
    const rivalBots = [];
    const tracers = [];
    const decoys = [];
    let inMemorySaveEnvelope = null;

    const game = {
      x: 0, y: 0, z: 14, yaw: 0,
      hp: 100, shield: 50,
      ammo: 28, magMax: 28,
      reloadCd: 0, fireCd: 0, meleeCd: 0, decoyCd: 0, sonarCd: 0, dashCd: 0,
      isDisguised: false, propId: '', isLocked: false, stillTime: 0, ambushTimer: 0,
      tidepoolWakeTimer: 0, rippleStepAccum: 0,
      collapseRadius: 94, beaconProgress: 0, kills: 0, objectiveDone: false,
      sonarWave: 0,
      keys: {}, joyX: 0, joyY: 0
    };

    // One shared world with explicit local-player contexts. The legacy `game`
    // object remains P1 plus the shared match fields so Solo v3 saves stay readable.
    const WORLD_FIELDS = ['collapseRadius', 'beaconProgress', 'kills', 'objectiveDone'];
    const players = [];
    let coopEnabled = false;
    let inputRouter = null;
    let inputFrames = [];
    let padReadError = false;

    function initializePlayers() {
      players.push({ id: 0, state: game, group: playerGroup, operator: operatorMesh,
        disguise: null, lockRing: lockRingMesh, sonarRing: sonarRingMesh, camera, joined: true });
      const state = { ...game, x: 3.5, keys: {} };
      for (const key of WORLD_FIELDS) Object.defineProperty(state, key, {
        enumerable: true, get: () => game[key], set: value => { game[key] = value; }
      });
      const group = new THREE.Group();
      const operator = operatorMesh.clone(true);
      const lockRing = lockRingMesh.clone();
      lockRing.visible = false;
      group.add(operator, lockRing);
      group.visible = false;
      const sonarRing = sonarRingMesh.clone();
      sonarRing.material = sonarRingMesh.material.clone();
      sonarRing.visible = false;
      scene.add(group, sonarRing);
      players.push({ id: 1, state, group, operator, disguise: null, lockRing,
        sonarRing, camera: camera.clone(), joined: false });
    }

    function syncPrimaryVisualAliases() { disguiseMesh = players[0]?.disguise || null; }
    function showActorToast(actor, message, color) {
      if (!coopEnabled || actor.id === 0) showToast(message, color);
      const element = document.getElementById('p2-hud-toast');
      if (coopEnabled && actor.id === 1 && element) {
        element.textContent = message;
        element.style.borderLeftColor = color || '#00efc7';
      }
    }
    function activePlayers() { return players.filter(player => player.joined); }
    function setTogetherMode(enabled) {
      if (!players.length || busy) return;
      stopControls();
      coopEnabled = !!enabled;
      players[1].joined = coopEnabled;
      players[1].group.visible = coopEnabled;
      if (!coopEnabled) {
        players[1].sonarRing.visible = false;
        players[1].state.sonarWave = 0;
        for (let i = decoys.length - 1; i >= 0; i--) if (decoys[i].owner === 1) {
          disposeVisual(decoys[i].mesh); decoys.splice(i, 1);
        }
        if (inputRouter) inputRouter.release(1);
      }
      document.getElementById('viewport-wrap').classList.toggle('together', coopEnabled);
      document.getElementById('btn-together').textContent = coopEnabled ? 'TOGETHER ON' : 'TOGETHER';
      document.getElementById('btn-together').setAttribute('aria-pressed', String(coopEnabled));
      document.getElementById('p2-hud').hidden = !coopEnabled;
      document.getElementById('split-divider').hidden = !coopEnabled;
      document.getElementById('p2-aim').hidden = !coopEnabled;
      document.getElementById('save-slot-label').textContent = coopEnabled ? 'Together save slot' : 'Solo save slot';
      resizeViews();
      refreshInputUI();
    }

    // Walkable 3-Tier Elevation: Basalt Trench Floor (0m) + Sunken Destroyer Ramp/Deck (+0m -> +3.6m)
    function getSeabedElevation(x, z) {
      // Sunken Destroyer Deck Zone on West Shelf: x in [-21, -13.5], z in [-24, -2]
      if (x >= -21.2 && x <= -13.2 && z >= -24.0 && z <= -1.5) {
        if (z > -8.5) {
          // Walkable boarding ramp from z = -1.5 (0m) up to z = -8.5 (3.4m)
          const t = (-1.5 - z) / 7.0;
          return Math.max(0, Math.min(3.4, t * 3.4));
        }
        return 3.4;
      }
      return 0;
    }

    function showToast(msg, borderCol) {
      const el = document.getElementById('hud-toast');
      if (!el) return;
      el.textContent = msg;
      el.style.borderLeftColor = borderCol || '#00efc7';
    }

    function buildHadalPropVisual(propId, isChromatophore) {
      const spec = PROP_SPECS[propId] || PROP_SPECS.naval_mine;
      const group = new THREE.Group();
      const mat = new THREE.MeshStandardMaterial({
        color: spec.color,
        roughness: 0.45,
        metalness: spec.kind === 'mine' || spec.kind === 'sbell' ? 0.55 : 0.2,
        emissive: isChromatophore ? 0xa855f7 : spec.emissive,
        emissiveIntensity: isChromatophore ? 0.38 : (spec.kind === 'coral' || spec.kind === 'vent' ? 0.42 : 0.12)
      });

      if (spec.kind === 'mine') {
        const core = new THREE.Mesh(new THREE.SphereGeometry(spec.r, 16, 14), mat);
        core.position.y = spec.r + 0.15;
        core.castShadow = true;
        group.add(core);
        const hornMat = new THREE.MeshStandardMaterial({ color: 0x9ca3af, emissive: 0xf59e0b, emissiveIntensity: 0.25 });
        const dirs = [
          [1, 0.4, 0], [-1, 0.4, 0], [0, 0.4, 1], [0, 0.4, -1],
          [0.7, 0.8, 0.7], [-0.7, 0.8, -0.7], [0.7, -0.4, -0.7], [-0.7, -0.4, 0.7]
        ];
        dirs.forEach(([dx, dy, dz]) => {
          const horn = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.42, 7), hornMat);
          const v = new THREE.Vector3(dx, dy, dz).normalize();
          horn.position.set(v.x * (spec.r + 0.12), spec.r + 0.15 + v.y * (spec.r + 0.12), v.z * (spec.r + 0.12));
          horn.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v);
          group.add(horn);
        });
      } else if (spec.kind === 'coral') {
        [[0, 0.55, 0, 0.56], [0.38, 0.38, 0.28, 0.36], [-0.36, 0.42, -0.25, 0.38], [0.2, 0.35, -0.38, 0.3]].forEach(([cx, cy, cz, cr]) => {
          const lobe = new THREE.Mesh(new THREE.DodecahedronGeometry(cr, 1), mat);
          lobe.position.set(cx, cy, cz);
          lobe.castShadow = true;
          group.add(lobe);
        });
      } else if (spec.kind === 'vent') {
        const spire = new THREE.Mesh(new THREE.ConeGeometry(0.68, spec.h, 9), mat);
        spire.position.y = spec.h * 0.5;
        spire.castShadow = true;
        group.add(spire);
        const glowTop = new THREE.Mesh(
          new THREE.SphereGeometry(0.22, 10, 10),
          new THREE.MeshBasicMaterial({ color: 0xf97316 })
        );
        glowTop.position.y = spec.h - 0.15;
        group.add(glowTop);
      } else {
        const cyl = new THREE.Mesh(new THREE.CylinderGeometry(spec.r * 0.72, spec.r, spec.h, 16), mat);
        cyl.position.y = spec.h * 0.5;
        cyl.castShadow = true;
        group.add(cyl);
      }

      group.userData = { spec, mainMat: mat };
      return group;
    }

    function spawnTidepoolRipple(x, z, maxR, colHex) {
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.25, 0.42, 28),
        new THREE.MeshBasicMaterial({ color: colHex || 0x00efc7, transparent: true, opacity: 0.9, side: THREE.DoubleSide })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(x, 0.08, z);
      scene.add(ring);
      ripples.push({ mesh: ring, x, z, r: 0.3, maxR: maxR || 4.8, opacity: 0.9 });
    }

    function spawnMineBlastVisual(x, y, z) {
      const sph = new THREE.Mesh(
        new THREE.SphereGeometry(1, 20, 16),
        new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.75, wireframe: true })
      );
      sph.position.set(x, y + 1.0, z);
      scene.add(sph);
      blasts.push({ mesh: sph, scale: 0.6, maxScale: 6.5, opacity: 0.85 });
    }

    function initThreeSlice() {
      const wrap = document.getElementById('viewport-wrap');
      const canvas = document.getElementById('three-canvas');
      scene = new THREE.Scene();
      scene.background = new THREE.Color(0x05131f);
      scene.fog = new THREE.FogExp2(0x061a29, 0.0082);

      camera = new THREE.PerspectiveCamera(60, wrap.clientWidth / wrap.clientHeight, 0.1, 420);
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
      renderer.setSize(wrap.clientWidth, wrap.clientHeight);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.shadowMap.enabled = true;

      const hemi = new THREE.HemisphereLight(0x38bdf8, 0x090d16, 0.72);
      scene.add(hemi);

      const moon = new THREE.DirectionalLight(0xa5f3fc, 0.95);
      moon.position.set(28, 56, 22);
      moon.castShadow = true;
      moon.shadow.mapSize.width = 1024;
      moon.shadow.mapSize.height = 1024;
      scene.add(moon);

      const ventLight = new THREE.PointLight(0xf97316, 1.3, 38);
      ventLight.position.set(12, 3, -18);
      scene.add(ventLight);

      // Drained Abyssal Basalt Seabed
      const seabed = new THREE.Mesh(
        new THREE.BoxGeometry(240, 1.0, 240),
        new THREE.MeshStandardMaterial({ color: 0x131d27, roughness: 0.88 })
      );
      seabed.position.y = -0.5;
      seabed.receiveShadow = true;
      scene.add(seabed);

      // Basalt Trench Contour Grid
      const grid = new THREE.GridHelper(160, 40, 0x0d9488, 0x1e293b);
      grid.position.y = 0.02;
      grid.material.opacity = 0.22;
      grid.material.transparent = true;
      scene.add(grid);

      // 5 Bioluminescent Tidepool Tell Zones
      const poolDefs = [
        { x: -6.5, z: 2.5, r: 4.8 },
        { x: 7.5,  z: -3.5, r: 4.6 },
        { x: 0.0,  z: -18.0, r: 5.6 },
        { x: -9.0, z: -13.5, r: 4.8 },
        { x: 10.0, z: -16.5, r: 5.0 }
      ];
      poolDefs.forEach(pd => {
        const poolMesh = new THREE.Mesh(
          new THREE.CircleGeometry(pd.r, 32),
          new THREE.MeshStandardMaterial({
            color: 0x0369a1,
            emissive: 0x00d6ff,
            emissiveIntensity: 0.32,
            roughness: 0.08,
            metalness: 0.35,
            transparent: true,
            opacity: 0.78
          })
        );
        poolMesh.rotation.x = -Math.PI / 2;
        poolMesh.position.set(pd.x, 0.04, pd.z);
        scene.add(poolMesh);

        const rim = new THREE.Mesh(
          new THREE.RingGeometry(pd.r - 0.14, pd.r + 0.06, 32),
          new THREE.MeshBasicMaterial({ color: 0x00efc7, transparent: true, opacity: 0.55, side: THREE.DoubleSide })
        );
        rim.rotation.x = -Math.PI / 2;
        rim.position.set(pd.x, 0.05, pd.z);
        scene.add(rim);
        tidepools.push(pd);
      });

      // TIER 2 LANDMARK: Sunken Destroyer Shipwreck (West Shelf) with Walkable Boarding Ramp
      const rustMat = new THREE.MeshStandardMaterial({ color: 0x5c3428, roughness: 0.82 });
      const deckHull = new THREE.Mesh(new THREE.BoxGeometry(7.6, 3.4, 15.5), rustMat);
      deckHull.position.set(-17.2, 1.7, -16.2);
      deckHull.castShadow = true;
      deckHull.receiveShadow = true;
      scene.add(deckHull);

      // Walkable Sloped Boarding Ramp from z = -1.5 up to z = -8.5
      const rampGeo = new THREE.BoxGeometry(7.2, 0.45, 7.8);
      const rampMesh = new THREE.Mesh(rampGeo, rustMat);
      rampMesh.position.set(-17.2, 1.65, -5.0);
      rampMesh.rotation.x = 0.45;
      rampMesh.receiveShadow = true;
      scene.add(rampMesh);

      // Destroyer Bridge Superstructure & Naval Turret
      const bridge = new THREE.Mesh(new THREE.BoxGeometry(4.2, 3.6, 4.8), rustMat);
      bridge.position.set(-17.2, 5.1, -20.5);
      scene.add(bridge);

      const turret = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.6, 1.2, 10), new THREE.MeshStandardMaterial({ color: 0x3f2e28 }));
      turret.position.set(-17.2, 4.0, -12.5);
      scene.add(turret);

      // TIER 3 LANDMARK: Rusted Deep-Sea Oil Rig Platform (East Ridge)
      const rigMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.7 });
      [[14, -20], [22, -20], [14, -28], [22, -28]].forEach(([lx, lz]) => {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.75, 11, 10), rigMat);
        leg.position.set(lx, 5.5, lz);
        leg.castShadow = true;
        scene.add(leg);
      });
      const rigDeck = new THREE.Mesh(new THREE.BoxGeometry(10.5, 1.1, 10.5), rigMat);
      rigDeck.position.set(18, 11, -24);
      scene.add(rigDeck);
      const derrick = new THREE.Mesh(new THREE.ConeGeometry(2.4, 8.5, 4), new THREE.MeshStandardMaterial({ color: 0xb45309, wireframe: true }));
      derrick.position.set(18, 15.8, -24);
      scene.add(derrick);

      // Central Abyssal Telemetry Beacon at (0, 0, -18)
      const pad = new THREE.Mesh(
        new THREE.CylinderGeometry(3.6, 4.0, 0.24, 28),
        new THREE.MeshStandardMaterial({ color: 0x082f49, emissive: 0x00efc7, emissiveIntensity: 0.45 })
      );
      pad.position.set(0, 0.12, -18);
      scene.add(pad);

      beaconRingMesh = new THREE.Mesh(
        new THREE.RingGeometry(3.2, 3.8, 32),
        new THREE.MeshBasicMaterial({ color: 0x00efc7, side: THREE.DoubleSide })
      );
      beaconRingMesh.rotation.x = -Math.PI / 2;
      beaconRingMesh.position.set(0, 0.26, -18);
      scene.add(beaconRingMesh);

      const beam = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.18, 18, 12),
        new THREE.MeshBasicMaterial({ color: 0x00efc7, transparent: true, opacity: 0.42 })
      );
      beam.position.set(0, 9, -18);
      scene.add(beam);

      // 12 Scannable Hadal Props across Trench, Tidepools & Shipwreck Deck
      const propSpawns = [
        ['naval_mine',   -5.8,  3.2],
        ['coral_pod',     6.8, -2.5],
        ['diving_bell',  -8.2, -6.5],
        ['vent_chimney', 11.5, -17.5],
        ['ship_bell',   -16.8, -10.5],
        ['bathy_buoy',    4.5, -14.0],
        ['naval_mine',    0.0, -9.0],
        ['coral_pod',   -10.5, -15.0],
        ['naval_mine',   11.5,  3.5],
        ['vent_chimney', -11.5, 8.5],
        ['diving_bell',   9.5, -24.5],
        ['bathy_buoy',   -3.5, -25.5]
      ];
      propSpawns.forEach(([pid, px, pz]) => {
        const py = getSeabedElevation(px, pz);
        const vis = buildHadalPropVisual(pid, false);
        vis.position.set(px, py, pz);
        scene.add(vis);
        worldProps.push({ propId: pid, x: px, y: py, z: pz, mesh: vis });
      });

      // Local Cephalopod Diver Operative Rig
      playerGroup = new THREE.Group();
      operatorMesh = new THREE.Group();
      const suitMat = new THREE.MeshStandardMaterial({
        color: 0x1e1b4b,
        roughness: 0.3,
        metalness: 0.45,
        emissive: 0x7c3aed,
        emissiveIntensity: 0.35
      });
      const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.36, 1.38, 14), suitMat);
      torso.position.y = 0.96;
      torso.castShadow = true;
      operatorMesh.add(torso);

      const helmet = new THREE.Mesh(
        new THREE.SphereGeometry(0.34, 14, 14),
        new THREE.MeshStandardMaterial({ color: 0x0f172a, emissive: 0x00efc7, emissiveIntensity: 0.85 })
      );
      helmet.position.set(0, 1.84, 0);
      operatorMesh.add(helmet);

      const harpoonGun = new THREE.Mesh(
        new THREE.BoxGeometry(0.16, 0.2, 1.05),
        new THREE.MeshStandardMaterial({ color: 0x00d6ff, emissive: 0x00d6ff, emissiveIntensity: 0.45 })
      );
      harpoonGun.position.set(0.46, 1.16, -0.48);
      operatorMesh.add(harpoonGun);

      playerGroup.add(operatorMesh);

      lockRingMesh = new THREE.Mesh(
        new THREE.RingGeometry(0.85, 1.08, 6),
        new THREE.MeshBasicMaterial({ color: 0x00efc7, side: THREE.DoubleSide })
      );
      lockRingMesh.rotation.x = -Math.PI / 2;
      lockRingMesh.position.y = 0.08;
      lockRingMesh.visible = false;
      playerGroup.add(lockRingMesh);

      scene.add(playerGroup);

      // COLOSSAL 200M ROARING BIOLUMINESCENT OCEAN-WALL STORM
      oceanWallGroup = new THREE.Group();
      oceanWallMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(1, 1.04, 78, 56, 1, true),
        new THREE.MeshBasicMaterial({ color: 0x0284c7, transparent: true, opacity: 0.44, side: THREE.DoubleSide })
      );
      oceanWallMesh.position.y = 39;
      oceanWallGroup.add(oceanWallMesh);

      const biolumBand = new THREE.Mesh(
        new THREE.CylinderGeometry(0.99, 1.01, 14, 56, 1, true),
        new THREE.MeshBasicMaterial({ color: 0x00efc7, transparent: true, opacity: 0.28, side: THREE.DoubleSide })
      );
      biolumBand.position.y = 7;
      oceanWallGroup.add(biolumBand);

      oceanCrestRing = new THREE.Mesh(
        new THREE.CylinderGeometry(1.03, 1.0, 5, 48, 1, true),
        new THREE.MeshBasicMaterial({ color: 0x67e8f9, transparent: true, opacity: 0.55, wireframe: true })
      );
      oceanCrestRing.position.y = 2.5;
      oceanWallGroup.add(oceanCrestRing);
      scene.add(oceanWallGroup);

      // Bathymetric Sonar Wave Ring
      sonarRingMesh = new THREE.Mesh(
        new THREE.RingGeometry(0.8, 1.35, 40),
        new THREE.MeshBasicMaterial({ color: 0xa855f7, transparent: true, opacity: 0.88, side: THREE.DoubleSide })
      );
      sonarRingMesh.rotation.x = -Math.PI / 2;
      sonarRingMesh.position.y = 0.2;
      sonarRingMesh.visible = false;
      scene.add(sonarRingMesh);

      initializePlayers();
      spawnRivalBots();
      markStage('START_GAME');
      markStage('ENTER_LEVEL');
    }

    function spawnRivalBots() {
      rivalBots.forEach(b => disposeVisual(b.group));
      rivalBots.length = 0;
      // Notice MIMIC-KRAKEN & MIMIC-CUTTLE hide inside Tidepools so players can spot their periodic Tidepool Tells!
      const configs = [
        { name: 'MIMIC-KRAKEN', x: -7.8, z: -12.5, mimic: true,  propId: 'naval_mine' },
        { name: 'DIVER-VEX',    x: 10.5, z: -11.0, mimic: false, propId: 'diving_bell' },
        { name: 'MIMIC-CUTTLE', x:  8.2, z:  -4.2, mimic: true,  propId: 'coral_pod' },
        { name: 'DIVER-ORCA',   x: -3.5, z: -23.5, mimic: false, propId: 'bathy_buoy' }
      ];
      configs.forEach((cfg, idx) => {
        const g = new THREE.Group();
        const human = new THREE.Mesh(
          new THREE.CylinderGeometry(0.42, 0.36, 1.68, 12),
          new THREE.MeshStandardMaterial({ color: 0xf43f5e, emissive: 0xbe123c, emissiveIntensity: 0.25 })
        );
        human.position.y = 0.86;
        human.castShadow = true;
        g.add(human);

        const propVis = buildHadalPropVisual(cfg.propId, false);
        g.add(propVis);
        human.visible = !cfg.mimic;
        propVis.visible = cfg.mimic;

        g.position.set(cfg.x, getSeabedElevation(cfg.x, cfg.z), cfg.z);
        scene.add(g);
        rivalBots.push({
          name: cfg.name,
          x: cfg.x,
          z: cfg.z,
          hp: 90,
          alive: true,
          isDisguised: cfg.mimic,
          propId: cfg.propId,
          exposedTimer: 0,
          tellTimer: idx * 0.9,
          phase: idx * 1.7,
          shootCd: 1.5,
          group: g,
          humanMesh: human,
          propMesh: propVis
        });
      });
    }

    // ==================== TIDEPOOL TELLS & ABYSSAL PROP ACTIONS ====================
    function isInsideTidepool(x, z) {
      for (let i = 0; i < tidepools.length; i++) {
        const tp = tidepools[i];
        if (Math.hypot(x - tp.x, z - tp.z) <= tp.r) return tp;
      }
      return null;
    }

    function findNearestProp(maxDist, actor = players[0]) {
      const game = actor.state;
      let best = null;
      let bestD = maxDist;
      worldProps.forEach(p => {
        const d = Math.hypot(p.x - game.x, p.z - game.z);
        if (d <= bestD) { bestD = d; best = p; }
      });
      return best;
    }

    function completeObjective(reason) {
      if (!game.objectiveDone) {
        game.objectiveDone = true;
        markStage('COMPLETE_OBJECTIVE');
        Sfx.play('win');
        showToast(`OBJECTIVE COMPLETE (${reason})! Click [7. SAVE] → [8. RESTART] → [9. RESTORE] to verify 9/9 gates.`, '#00efc7');
      }
    }

    function setDisguise(propId, actor = players[0]) {
      const game = actor.state;
      let disguiseMesh = actor.disguise;
      const playerGroup = actor.group, operatorMesh = actor.operator;
      if (disguiseMesh) {
        disposeVisual(disguiseMesh);
        disguiseMesh = null;
      }
      const spec = PROP_SPECS[propId] || PROP_SPECS.naval_mine;
      game.isDisguised = true;
      game.propId = propId;
      game.stillTime = 0;
      game.shield = Math.min(100, game.shield + spec.shield);
      disguiseMesh = buildHadalPropVisual(propId, true);
      playerGroup.add(disguiseMesh);
      actor.disguise = disguiseMesh;
      syncPrimaryVisualAliases();
      operatorMesh.visible = false;
      Sfx.play('morph');
      markStage('INTERACT');
      markStage('USE_PRIMARY_MECHANIC');
      showActorToast(actor, `CHROMATOPHORE SHIFT → ${spec.name} (${spec.power})!`, '#a855f7');
    }

    function breakDisguise(withAmbush, actor = players[0]) {
      const game = actor.state;
      let disguiseMesh = actor.disguise;
      const operatorMesh = actor.operator, lockRingMesh = actor.lockRing;
      if (!game.isDisguised) return;
      const prevProp = game.propId;
      game.isDisguised = false;
      game.isLocked = false;
      game.propId = '';
      if (disguiseMesh) {
        disposeVisual(disguiseMesh);
        disguiseMesh = null;
      }
      actor.disguise = null;
      syncPrimaryVisualAliases();
      operatorMesh.visible = true;
      lockRingMesh.visible = false;

      // FUNCTIONAL VESSEL BREACH POWERS
      if (prevProp === 'naval_mine') {
        Sfx.play('mine');
        spawnMineBlastVisual(game.x, game.y, game.z);
        let hits = 0;
        rivalBots.forEach(b => {
          if (!b.alive) return;
          if (Math.hypot(b.x - game.x, b.z - game.z) <= 6.5) {
            hits += 1;
            b.isDisguised = false;
            b.propMesh.visible = false;
            b.humanMesh.visible = true;
            b.hp -= 65;
            if (b.hp <= 0) {
              b.alive = false;
              b.group.visible = false;
              game.kills += 1;
              completeObjective(`Naval Mine Breach Blast on ${b.name}`);
            }
          }
        });
        game.ambushTimer = 2.2;
        showActorToast(actor, `NAVAL MINE SHELL DETONATED (6.5m)! Blasted ${hits} rival(s) for 65 DMG + Ambush Surge!`, '#fbbf24');
        return;
      }
      if (prevProp === 'vent_chimney') {
        game.dashCd *= 0.5;
      } else if (prevProp === 'ship_bell') {
        rivalBots.forEach(b => {
          if (b.alive && Math.hypot(b.x - game.x, b.z - game.z) <= 14) b.exposedTimer = 2.5;
        });
      }

      if (withAmbush) {
        game.ambushTimer = 2.2;
        Sfx.play('ambush');
        showActorToast(actor, 'AMBUSH SURGE! +45% Harpoon & Trench-Blade Damage for 2.2s!', '#fbbf24');
      } else {
        showActorToast(actor, 'Chromatophore camouflage disengaged.', '#00d6ff');
      }
    }

    function actionMorph(actor = players[0]) {
      const game = actor.state;
      if (game.isDisguised) {
        breakDisguise(game.stillTime >= 0.7 || game.propId === 'naval_mine', actor);
        return;
      }
      const nearest = findNearestProp(6.8, actor);
      if (!nearest) {
        showActorToast(actor, 'Move within 6.8m of a Naval Mine, Coral Pod, Diving Bell, or Vent Spire to morph!', '#fbbf24');
        return;
      }
      setDisguise(nearest.propId, actor);
    }

    function actionLock(actor = players[0]) {
      const game = actor.state;
      const lockRingMesh = actor.lockRing;
      if (!game.isDisguised) {
        showActorToast(actor, 'Morph into an abyssal vessel [Q] first, then press [L] to engage Seabed Anchor!', '#fbbf24');
        return;
      }
      game.isLocked = !game.isLocked;
      lockRingMesh.visible = game.isLocked;
      if (game.isLocked) {
        game.yaw = Math.round(game.yaw / (Math.PI * 0.5)) * (Math.PI * 0.5);
        const bonus = game.propId === 'coral_pod' ? ' (+6 Shield/s Coral Regen active!)' : '';
        showActorToast(actor, `SEABED ANCHOR LOCKED${bonus}`, '#00efc7');
      } else {
        showActorToast(actor, 'Seabed Anchor released.', '#00d6ff');
      }
    }

    function spawnTracer(x1, y1, z1, x2, y2, z2, col) {
      const pts = [new THREE.Vector3(x1, y1 + 1.2, z1), new THREE.Vector3(x2, y2 + 1.1, z2)];
      const geo = new THREE.BufferGeometry().setFromPoints(pts);
      const line = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: col }));
      scene.add(line);
      tracers.push({ mesh: line, ttl: 0.15 });
    }

    function actionFire(actor = players[0]) {
      const game = actor.state;
      if (game.reloadCd > 0 || game.fireCd > 0) return;
      if (game.ammo <= 0) {
        actionReload(actor);
        return;
      }
      let ambush = game.ambushTimer > 0;
      if (game.isDisguised) {
        ambush = true;
        breakDisguise(true, actor);
      }
      game.ammo -= 1;
      game.fireCd = 0.14;
      Sfx.play('fire');

      // Tidepool gunfire shockwave tell!
      if (isInsideTidepool(game.x, game.z)) {
        game.tidepoolWakeTimer = 1.6;
        spawnTidepoolRipple(game.x, game.z, 5.2, 0x00d6ff);
      }

      const dirX = -Math.sin(game.yaw);
      const dirZ = -Math.cos(game.yaw);
      const dmg = Math.round(24 * (ambush ? 1.45 : 1.0));

      let bestBot = null;
      let bestDist = 44;
      rivalBots.forEach(b => {
        if (!b.alive) return;
        const dx = b.x - game.x;
        const dz = b.z - game.z;
        const proj = dx * dirX + dz * dirZ;
        if (proj > 0 && proj < bestDist) {
          const perp = Math.abs(dx * dirZ - dz * dirX);
          if (perp < 1.6) { bestDist = proj; bestBot = b; }
        }
      });

      if (bestBot) {
        const by = getSeabedElevation(bestBot.x, bestBot.z);
        spawnTracer(game.x, game.y, game.z, bestBot.x, by, bestBot.z, ambush ? 0xfbbf24 : 0x00efc7);
        if (bestBot.isDisguised) {
          bestBot.isDisguised = false;
          bestBot.propMesh.visible = false;
          bestBot.humanMesh.visible = true;
        }
        bestBot.hp -= dmg;
        if (bestBot.hp <= 0) {
          bestBot.alive = false;
          bestBot.group.visible = false;
          game.kills += 1;
          showActorToast(actor, `HARPOONED ${bestBot.name}${ambush ? ' (AMBUSH SURGE!)' : ''}!`, '#00efc7');
          completeObjective(`Eliminated ${bestBot.name}`);
        } else {
          showActorToast(actor, `Harpoon hit ${bestBot.name} for ${dmg} DMG (${Math.max(0, Math.round(bestBot.hp))} HP left)`, '#00d6ff');
        }
        return;
      }

      let hitProp = null;
      let propDist = 28;
      worldProps.forEach(p => {
        const dx = p.x - game.x;
        const dz = p.z - game.z;
        const proj = dx * dirX + dz * dirZ;
        if (proj > 0 && proj < propDist) {
          const perp = Math.abs(dx * dirZ - dz * dirX);
          if (perp < 1.15) { propDist = proj; hitProp = p; }
        }
      });

      if (hitProp) {
        spawnTracer(game.x, game.y, game.z, hitProp.x, hitProp.y, hitProp.z, 0xff3b5c);
        game.shield = Math.max(0, game.shield - 4);
        Sfx.play('tax');
        showActorToast(actor, 'FALSE VESSEL! Cavitation Backlash (-4 Shield). Watch Tidepool ripples or cleave silently with [V]!', '#ff3b5c');
        return;
      }

      spawnTracer(game.x, game.y, game.z, game.x + dirX * 34, game.y, game.z + dirZ * 34, 0x00d6ff);
    }

    function actionMelee(actor = players[0]) {
      const game = actor.state;
      if (game.meleeCd > 0) return;
      let ambush = game.ambushTimer > 0;
      if (game.isDisguised) {
        ambush = true;
        breakDisguise(true, actor);
      }
      game.meleeCd = 0.42;
      Sfx.play('melee');

      let hitAny = false;
      rivalBots.forEach(b => {
        if (!b.alive) return;
        const d = Math.hypot(b.x - game.x, b.z - game.z);
        if (d <= 4.1) {
          hitAny = true;
          const mimicMult = b.isDisguised ? 1.6 : 1.0;
          const dmg = Math.round(48 * (ambush ? 1.45 : 1.0) * mimicMult);
          b.isDisguised = false;
          b.propMesh.visible = false;
          b.humanMesh.visible = true;
          b.hp -= dmg;
          if (b.hp <= 0) {
            b.alive = false;
            b.group.visible = false;
            game.kills += 1;
            showActorToast(actor, `SILENT VOLT-FIN EXECUTION on ${b.name} (${dmg} DMG)!`, '#00efc7');
            completeObjective(`Volt-Fin Execution on ${b.name}`);
          } else {
            showActorToast(actor, `Volt-Fin Trench Blade cleaved ${b.name} for ${dmg} DMG!`, '#fbbf24');
          }
        }
      });
      if (!hitAny) {
        showActorToast(actor, 'Volt-Fin Trench Blade arc (silent check — zero Tidepool gunfire wake).', '#00efc7');
      }
    }

    function actionDecoy(actor = players[0]) {
      const game = actor.state;
      if (game.decoyCd > 0) return;
      game.decoyCd = 9.0;
      const pid = game.isDisguised ? game.propId : 'naval_mine';
      const vis = buildHadalPropVisual(pid, true);
      const dx = game.x - Math.sin(game.yaw) * 2.3;
      const dz = game.z - Math.cos(game.yaw) * 2.3;
      vis.position.set(dx, getSeabedElevation(dx, dz), dz);
      scene.add(vis);
      decoys.push({ owner: actor.id, mesh: vis, pid, x: dx, z: dz, ttl: 12.0 });
      markStage('INTERACT');
      Sfx.play('morph');
      showActorToast(actor, `PHANTOM INK-CLONE deployed (${PROP_SPECS[pid].name})!`, '#a855f7');
    }

    function actionSonar(actor = players[0]) {
      const game = actor.state;
      const sonarRingMesh = actor.sonarRing;
      if (game.sonarCd > 0) return;
      game.sonarCd = 11.0;
      game.sonarWave = 0.01;
      sonarRingMesh.position.set(game.x, game.y + 0.2, game.z);
      sonarRingMesh.visible = true;
      Sfx.play('sonar');

      let count = 0;
      rivalBots.forEach(b => {
        if (b.alive && b.isDisguised && Math.hypot(b.x - game.x, b.z - game.z) <= 36) {
          b.exposedTimer = 3.4;
          count += 1;
        }
      });
      showActorToast(actor, `BATHYMETRIC SONAR (36m): ${count} abyssal mimic(s) glitched in violet!`, '#a855f7');
    }

    function actionDash(actor = players[0]) {
      const game = actor.state;
      const lockRingMesh = actor.lockRing;
      if (game.dashCd > 0) return;
      game.dashCd = 4.5;
      game.isLocked = false;
      lockRingMesh.visible = false;
      game.x = Math.max(-68, Math.min(68, game.x - Math.sin(game.yaw) * 7.8));
      game.z = Math.max(-68, Math.min(68, game.z - Math.cos(game.yaw) * 7.8));
      game.y = getSeabedElevation(game.x, game.z);
      if (isInsideTidepool(game.x, game.z)) {
        spawnTidepoolRipple(game.x, game.z, 5.0, 0x00efc7);
      }
      markStage('MOVE');
      Sfx.play('morph');
      showActorToast(actor, 'CEPHALOPOD JET-DASH! 7.8m pressurized hydro-burst.', '#00efc7');
    }

    function actionReload(actor = players[0]) {
      const game = actor.state;
      if (game.reloadCd <= 0 && game.ammo < game.magMax) {
        game.reloadCd = 1.25;
        showActorToast(actor, 'Repressurizing Kestrel-H9 Harpoon Magazine...', '#fbbf24');
      }
    }

    // ==================== ATOMIC JSON + SHA-256 SAVE / RESTART / RESTORE ====================
    const SAVE_KEY = 'dead_ringer_hadal_slice01_save_v3';
    const RESTART_KEY = SAVE_KEY + '_restarted';
    const COOP_SAVE_KEY = 'dead_ringer_hadal_together_save_v1';
    let coopMemoryEnvelope = null, coopMemoryOnly = false, coopAfterRestart = '';
    try { coopAfterRestart = sessionStorage.getItem(COOP_SAVE_KEY + '_restarted') || ''; } catch (_) {}
    const initialState = {...game};
    const playerFields = Object.keys(initialState).filter(k => !['keys','joyX','joyY','y','sonarWave'].includes(k));
    const actorFields = playerFields.filter(key => !WORLD_FIELDS.includes(key));
    const botFields = ['x','z','hp','alive','isDisguised','exposedTimer','tellTimer','phase','shootCd'];
    const pick = (ob, keys) => Object.fromEntries(keys.map(k => [k, ob[k]]));
    let afterRestart = '';
    let busy = false;
    let memoryOnly = false;
    try { afterRestart = sessionStorage.getItem(RESTART_KEY) || ''; } catch (_) {}
    function setRestartStamp(stamp) {
      afterRestart = stamp;
      try { sessionStorage.setItem(RESTART_KEY, stamp); } catch (_) {}
    }
    function readSave() {
      if (memoryOnly) return inMemorySaveEnvelope;
      try {
        const raw = localStorage.getItem(SAVE_KEY);
        if (raw) return JSON.parse(raw);
      } catch (e) {
        if (e instanceof SyntaxError) return null;
      }
      return inMemorySaveEnvelope;
    }
    async function fingerprint(payload) {
      const s = JSON.stringify(payload);
      if (globalThis.crypto?.subtle) {
        const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
        return Array.from(new Uint8Array(hash), n => n.toString(16).padStart(2,'0')).join('');
      }
      // Local, non-secure contexts may lack Web Crypto. Label the weaker checksum accurately.
      let h = 2166136261;
      for (let i=0; i<s.length; i++) h = Math.imul(h ^ s.charCodeAt(i),16777619);
      return 'fnv1a-' + (h >>> 0).toString(16);
    }
    function validSnapshot(p) {
      const finite = Number.isFinite;
      const coord = o => o && finite(o.x) && finite(o.z) && Math.abs(o.x)<=72 && Math.abs(o.z)<=72;
      const prop = id => Object.prototype.hasOwnProperty.call(PROP_SPECS, id);
      return p?.art === 'HADAL_TRENCH' && coord(p) && playerFields.every(k =>
        typeof p[k] === typeof initialState[k] && (typeof p[k] !== 'number' || finite(p[k]))) &&
        (!p.isDisguised || prop(p.propId)) && (!p.isLocked || p.isDisguised) &&
        p.hp>=0 && p.hp<=100 && p.shield>=0 && p.shield<=100 && p.magMax===initialState.magMax &&
        Number.isInteger(p.ammo) && p.ammo>=0 && p.ammo<=p.magMax &&
        p.beaconProgress>=0 && p.beaconProgress<=100 && p.collapseRadius>=30 && p.collapseRadius<=94 &&
        SLICE_STAGES.every(({id})=>typeof p.ledger?.[id]==='boolean') &&
        p.ledger.COMPLETE_OBJECTIVE===p.objectiveDone &&
        Array.isArray(p.bots) && p.bots.length===rivalBots.length &&
        p.bots.every(b=>coord(b) && botFields.every(k=>['alive','isDisguised'].includes(k) ?
          typeof b[k]==='boolean' : finite(b[k]))) &&
        p.kills===p.bots.filter(b=>!b.alive).length &&
        Array.isArray(p.clones) && p.clones.length<=2 &&
        p.clones.every(c=>coord(c) && finite(c.ttl) && c.ttl>0 && c.ttl<=12 && prop(c.pid));
    }
    function disposeVisual(obj) {
      if (!obj) return;
      obj.parent?.remove(obj);
      obj.traverse(child => {
        child.geometry?.dispose();
        if (Array.isArray(child.material)) child.material.forEach(m=>m.dispose());
        else child.material?.dispose();
      });
    }
    function restoreActorVisual(actor, state) {
      disposeVisual(actor.disguise);
      actor.disguise = null;
      actor.operator.visible = true;
      actor.lockRing.visible = false;
      actor.sonarRing.visible = false;
      Object.assign(actor.state, pick(state, actorFields), { keys: {}, joyX: 0, joyY: 0, sonarWave: 0 });
      actor.state.y = getSeabedElevation(actor.state.x, actor.state.z);
      if (actor.state.isDisguised) {
        actor.disguise = buildHadalPropVisual(actor.state.propId, true);
        actor.group.add(actor.disguise);
        actor.operator.visible = false;
        actor.lockRing.visible = actor.state.isLocked;
      }
      actor.group.position.set(actor.state.x, actor.state.y, actor.state.z);
      actor.group.rotation.y = actor.state.yaw;
      syncPrimaryVisualAliases();
    }
    function restoreSharedVisuals(payload) {
      rivalBots.forEach((bot, index) => {
        Object.assign(bot, pick(payload.bots[index], botFields));
        bot.group.visible = bot.alive;
        bot.propMesh.visible = bot.isDisguised;
        bot.humanMesh.visible = !bot.isDisguised;
        bot.group.position.set(bot.x, getSeabedElevation(bot.x, bot.z), bot.z);
      });
      payload.clones.forEach(clone => {
        const mesh = buildHadalPropVisual(clone.pid, true);
        mesh.position.set(clone.x, getSeabedElevation(clone.x, clone.z), clone.z);
        scene.add(mesh);
        decoys.push({ ...clone, owner: clone.owner ?? 0, mesh });
      });
    }
    function resetWorld() {
      stopControls();
      for (const list of [ripples, blasts, tracers, decoys]) {
        list.forEach(e => disposeVisual(e.mesh));
        list.length = 0;
      }
      Object.assign(game, initialState, { keys: {} });
      players.forEach(actor => restoreActorVisual(actor, { ...initialState, x: actor.id ? 3.5 : 0 }));
      spawnRivalBots();
      for (const { id } of SLICE_STAGES) sliceLedger[id] = id === 'START_GAME' || id === 'ENTER_LEVEL';
    }
    async function saveSliceState() {
      if (coopEnabled) return saveTogetherState();
      if (busy) return;
      busy=true;
      try {
        const payload = {
          art:'HADAL_TRENCH', ...pick(game, playerFields),
          ledger:{...sliceLedger, SAVE:true, RESTART:false, RESTORE_PROGRESS:false},
          bots:rivalBots.map(b=>pick(b,botFields)),
          clones:decoys.map(c=>pick(c,['pid','x','z','ttl']))
        };
        if (!validSnapshot(payload)) throw Error('Invalid game state');
        const digest=await fingerprint(payload);
        const env={schema_version:3,digest,payload};
        inMemorySaveEnvelope=env;
        memoryOnly=true;
        try {
          localStorage.setItem(SAVE_KEY, JSON.stringify(env));
          memoryOnly=false;
        } catch (_) {}
        setRestartStamp('');
        Object.assign(sliceLedger,payload.ledger);
        renderSliceStrip();
        showToast(memoryOnly ? 'Session save only. Keep this page open to restore.' :
          'Progress saved on this device. Restart, then restore your save.', '#00efc7');
      } catch (_) { showToast('Save failed. Your last snapshot is unchanged.', '#ff3b5c'); }
      finally { busy=false; }
    }
    function restartSliceState() {
      if (coopEnabled) return restartTogetherState();
      if (busy) return;
      const env=readSave();
      setRestartStamp(typeof env?.digest==='string' ? env.digest : '');
      resetWorld();
      sliceLedger.RESTART=!!afterRestart;
      renderSliceStrip();
      showToast(afterRestart ? 'New round. Restore to return to your saved position.' :
        'New round. Follow the cyan beam to the beacon.', '#fbbf24');
    }
    async function restoreSliceState() {
      if (coopEnabled) return restoreTogetherState();
      if (busy) return;
      busy=true;
      try {
        const env=readSave();
        if (!env) {
          showToast('No readable save on this device. Save before restarting.', '#fbbf24');
          return;
        }
        const p=env.payload;
        if (env.schema_version!==3 || !validSnapshot(p)) {
          showToast('Invalid save. Your current round is unchanged.', '#ff3b5c');
          return;
        }
        let digest;
        try { digest=await fingerprint(p); }
        catch (_) {
          showToast('Could not verify this save. Your current round is unchanged. Try Restore again.', '#ff3b5c');
          return;
        }
        if (digest!==env.digest) {
          showToast('Invalid save. Your current round is unchanged.', '#ff3b5c');
          return;
        }
        resetWorld();
        Object.assign(game, pick(p, WORLD_FIELDS));
        restoreActorVisual(players[0], p);
        restoreSharedVisuals(p);
        Object.assign(sliceLedger,pick(p.ledger,SLICE_STAGES.map(s=>s.id)));
        sliceLedger.RESTART = afterRestart===env.digest;
        sliceLedger.RESTORE_PROGRESS = sliceLedger.RESTART;
        renderSliceStrip();
        const count=SLICE_STAGES.filter(s=>sliceLedger[s.id]).length;
        Sfx.play('win');
        showToast('Restored • '+count+'/9 steps'+(count===9?' complete!':!sliceLedger.RESTART?
          '. Restart, then restore to verify recovery.':'. Finish the remaining steps and save again.'), '#00efc7');
      } finally { busy=false; }
    }

    // Together snapshots have a separate key and schema; Solo v3 is never overwritten.
    function readTogetherSave() {
      if (coopMemoryOnly) return coopMemoryEnvelope;
      try {
        const raw = localStorage.getItem(COOP_SAVE_KEY);
        if (raw) return JSON.parse(raw);
      } catch (error) { if (error instanceof SyntaxError) return null; }
      return coopMemoryEnvelope;
    }
    function validTogetherSnapshot(payload) {
      if (!payload || payload.art !== 'HADAL_TRENCH' || payload.mode !== 'TOGETHER' ||
          !payload.world || !Array.isArray(payload.players) || payload.players.length !== 2 ||
          !Array.isArray(payload.clones) || payload.clones.length > 4 ||
          !payload.clones.every(clone => clone && (clone.owner === 0 || clone.owner === 1))) return false;
      return payload.players.every((state, id) => state && validSnapshot({ ...state, ...payload.world,
        art: payload.art, ledger: payload.ledger, bots: payload.bots,
        clones: payload.clones.filter(clone => clone.owner === id) }));
    }
    function setTogetherRestartStamp(stamp) {
      coopAfterRestart = stamp;
      try { sessionStorage.setItem(COOP_SAVE_KEY + '_restarted', stamp); } catch (_) {}
    }
    async function saveTogetherState() {
      if (busy) return;
      busy = true;
      try {
        const payload = { art: 'HADAL_TRENCH', mode: 'TOGETHER', world: pick(game, WORLD_FIELDS),
          players: players.map(actor => pick(actor.state, actorFields)),
          ledger: { ...sliceLedger, SAVE: true, RESTART: false, RESTORE_PROGRESS: false },
          bots: rivalBots.map(bot => pick(bot, botFields)),
          clones: decoys.map(clone => ({ owner: clone.owner ?? 0, ...pick(clone, ['pid', 'x', 'z', 'ttl']) })) };
        if (!validTogetherSnapshot(payload)) throw Error('Invalid Together state');
        const envelope = { schema_version: 1, digest: await fingerprint(payload), payload };
        coopMemoryEnvelope = envelope;
        coopMemoryOnly = true;
        try { localStorage.setItem(COOP_SAVE_KEY, JSON.stringify(envelope)); coopMemoryOnly = false; } catch (_) {}
        setTogetherRestartStamp('');
        Object.assign(sliceLedger, payload.ledger);
        renderSliceStrip();
        showToast(coopMemoryOnly ? 'Together session save only. Keep this page open to restore both players.' :
          'Together progress saved for both players. Your Solo save is unchanged.', '#00efc7');
      } catch (_) { showToast('Together save failed. Your last snapshot is unchanged.', '#ff3b5c'); }
      finally { busy = false; }
    }
    function restartTogetherState() {
      if (busy) return;
      const envelope = readTogetherSave();
      setTogetherRestartStamp(typeof envelope?.digest === 'string' ? envelope.digest : '');
      resetWorld();
      sliceLedger.RESTART = !!coopAfterRestart;
      renderSliceStrip();
      showToast('New Together round. Restore to recover both players.', '#fbbf24');
    }
    async function restoreTogetherState() {
      if (busy) return;
      busy = true;
      try {
        const envelope = readTogetherSave();
        if (!envelope) { showToast('No readable Together save. Save both players first.', '#fbbf24'); return; }
        const payload = envelope.payload;
        if (envelope.schema_version !== 1 || !validTogetherSnapshot(payload)) {
          showToast('Invalid Together save. Both players are unchanged.', '#ff3b5c'); return;
        }
        let digest;
        try { digest = await fingerprint(payload); }
        catch (_) { showToast('Could not verify this Together save. Both players are unchanged.', '#ff3b5c'); return; }
        if (digest !== envelope.digest) { showToast('Invalid Together save. Both players are unchanged.', '#ff3b5c'); return; }
        resetWorld();
        Object.assign(game, payload.world);
        payload.players.forEach((state, id) => restoreActorVisual(players[id], state));
        restoreSharedVisuals(payload);
        Object.assign(sliceLedger, pick(payload.ledger, SLICE_STAGES.map(stage => stage.id)));
        sliceLedger.RESTART = coopAfterRestart === envelope.digest;
        sliceLedger.RESTORE_PROGRESS = sliceLedger.RESTART;
        renderSliceStrip();
        Sfx.play('win');
        showToast('Together restored. Both players and the shared round are back.', '#00efc7');
      } finally { busy = false; }
    }

    // ==================== RADAR & SIMULATION LOOP ====================
    function drawRadar() {
      const c = document.getElementById('radar-canvas');
      if (!c) return;
      const ctx = c.getContext('2d');
      ctx.clearRect(0, 0, 128, 128);
      const cx = 64, cy = 64, scale = 0.78;

      // Tidepools on Radar
      tidepools.forEach(tp => {
        ctx.fillStyle = 'rgba(0, 214, 255, 0.18)';
        ctx.beginPath();
        ctx.arc(cx + tp.x * scale, cy + tp.z * scale, tp.r * scale, 0, Math.PI * 2);
        ctx.fill();
      });

      // Sunken Destroyer Footprint
      ctx.fillStyle = 'rgba(180, 83, 9, 0.35)';
      ctx.fillRect(cx - 21 * scale, cy - 24 * scale, 8 * scale, 22 * scale);

      // 200m Ocean Wall Containment Circle
      ctx.strokeStyle = '#00efc7';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, Math.min(61, game.collapseRadius * scale), 0, Math.PI * 2);
      ctx.stroke();

      // Extraction Beacon
      ctx.fillStyle = '#00efc7';
      ctx.beginPath();
      ctx.arc(cx, cy - 18 * scale, 3.5, 0, Math.PI * 2);
      ctx.fill();

      // Active Tidepool Ripple Pings (reveals hidden mimics pulsing in water!)
      ripples.forEach(rp => {
        ctx.strokeStyle = `rgba(0, 239, 199, ${rp.opacity})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(cx + rp.x * scale, cy + rp.z * scale, rp.r * scale, 0, Math.PI * 2);
        ctx.stroke();
      });

      // Rival Bots (show active divers or sonar-exposed mimics)
      rivalBots.forEach(b => {
        if (!b.alive) return;
        if (!b.isDisguised || b.exposedTimer > 0) {
          ctx.fillStyle = b.exposedTimer > 0 ? '#a855f7' : '#ff3b5c';
          ctx.beginPath();
          ctx.arc(cx + b.x * scale, cy + b.z * scale, 3, 0, Math.PI * 2);
          ctx.fill();
        }
      });

      // Local Player
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(cx + game.x * scale, cy + game.z * scale, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }

    let lastTs = performance.now();
    let stopControls = () => {};
    const playing = () => !document.hidden && !document.getElementById('view-play').classList.contains('hidden');
    function updateActor(actor, dt) {
      const game = actor.state;
      const playerGroup = actor.group, lockRingMesh = actor.lockRing, sonarRingMesh = actor.sonarRing;
      game.fireCd = Math.max(0, game.fireCd - dt);
      game.meleeCd = Math.max(0, game.meleeCd - dt);
      game.decoyCd = Math.max(0, game.decoyCd - dt);
      game.sonarCd = Math.max(0, game.sonarCd - dt);
      game.dashCd = Math.max(0, game.dashCd - dt);
      game.ambushTimer = Math.max(0, game.ambushTimer - dt);
      game.tidepoolWakeTimer = Math.max(0, game.tidepoolWakeTimer - dt);
      if (game.reloadCd > 0) {
        game.reloadCd = Math.max(0, game.reloadCd - dt);
        if (game.reloadCd === 0) {
          game.ammo = game.magMax;
          showActorToast(actor, 'Kestrel-H9 Harpoon Magazine Pressurized (28/28).', '#00efc7');
        }
      }

      // Coral Pod Functional Regen while Anchored
      if (game.isDisguised && game.propId === 'coral_pod' && game.isLocked) {
        game.shield = Math.min(100, game.shield + 6.0 * dt);
      }

      // Movement
      const frame = inputFrames[actor.id] || {};
      let forward = frame.forward || 0, strafe = frame.strafe || 0;
      game.yaw += (frame.turn || 0) * 2.1 * dt;
      if (game.keys['KeyW'] || game.keys['ArrowUp']) forward += 1;
      if (game.keys['KeyS'] || game.keys['ArrowDown']) forward -= 1;
      if (game.keys['KeyA']) strafe -= 1;
      if (game.keys['KeyD']) strafe += 1;
      if (game.keys['ArrowLeft']) game.yaw += 2.1 * dt;
      if (game.keys['ArrowRight']) game.yaw -= 2.1 * dt;

      if (Math.hypot(game.joyX, game.joyY) > 0.08) {
        strafe = game.joyX;
        forward = -game.joyY;
      }

      const moving = Math.hypot(forward, strafe) > 0.05;
      if (moving) {
        markStage('MOVE');
        if (game.isLocked) {
          game.isLocked = false;
          lockRingMesh.visible = false;
        }
        const len = Math.max(1, Math.hypot(forward, strafe));
        const nf = forward / len, ns = strafe / len;
        const spd = 8.3 * (game.isDisguised ? (PROP_SPECS[game.propId]?.speed || 0.94) : 1.0);
        const fX = -Math.sin(game.yaw), fZ = -Math.cos(game.yaw);
        const rX = Math.cos(game.yaw),  rZ = -Math.sin(game.yaw);
        game.x = Math.max(-68, Math.min(68, game.x + (fX * nf + rX * ns) * spd * dt));
        game.z = Math.max(-68, Math.min(68, game.z + (fZ * nf + rZ * ns) * spd * dt));
        game.stillTime = 0;

        // Tidepool Movement Wake Tell
        game.rippleStepAccum += dt;
        if (game.rippleStepAccum >= 0.36 && isInsideTidepool(game.x, game.z)) {
          game.rippleStepAccum = 0;
          game.tidepoolWakeTimer = 1.2;
          spawnTidepoolRipple(game.x, game.z, 4.2, 0x00efc7);
          Sfx.play('ripple');
        }
      } else if (game.isDisguised) {
        game.stillTime += dt;
      }

      game.y = getSeabedElevation(game.x, game.z);
      playerGroup.position.set(game.x, game.y, game.z);
      playerGroup.rotation.y = game.yaw;

      // Sonar Wave
      if (game.sonarWave > 0) {
        game.sonarWave += dt * 42;
        sonarRingMesh.scale.setScalar(game.sonarWave);
        if (game.sonarWave >= 36) {
          game.sonarWave = 0;
          sonarRingMesh.visible = false;
        }
      }

    }

    function tick(now) {
      pollPlayerInputs();
      if (!playing() || busy || controlsOpen() || controllerDisconnected()) {
        lastTs=now;
        animId=requestAnimationFrame(tick);
        return;
      }
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;

      activePlayers().forEach(actor => updateActor(actor, dt));

      // Extraction Beacon Capture at (0, -18)
      const atBeacon = activePlayers().some(actor => Math.hypot(actor.state.x, actor.state.z + 18) <= 4.3);
      beaconRingMesh.rotation.z += dt * 1.6;
      if (atBeacon) {
        markStage('INTERACT');
        game.beaconProgress = Math.min(100, game.beaconProgress + dt * 34);
        if (game.beaconProgress >= 100) {
          completeObjective('Abyssal Telemetry Beacon Secured');
        }
      }

      // Shrinking 200m Roaring Bioluminescent Ocean Wall
      if (game.collapseRadius > 30) {
        game.collapseRadius = Math.max(30, game.collapseRadius - dt * 0.42);
      }
      oceanWallGroup.scale.set(game.collapseRadius, 1, game.collapseRadius);
      oceanCrestRing.rotation.y += dt * 0.35;
      for (const actor of activePlayers()) {
        if (Math.hypot(actor.state.x, actor.state.z) > game.collapseRadius)
          actor.state.hp = Math.max(10, actor.state.hp - dt * 5.0);
      }

      // Animate Tidepool Ripples & Naval Mine Blasts
      for (let i = ripples.length - 1; i >= 0; i--) {
        const rp = ripples[i];
        rp.r += dt * 4.4;
        rp.opacity -= dt * 0.82;
        rp.mesh.scale.setScalar(rp.r);
        rp.mesh.material.opacity = Math.max(0, rp.opacity);
        if (rp.opacity <= 0 || rp.r >= rp.maxR) {
          disposeVisual(rp.mesh);
          ripples.splice(i, 1);
        }
      }
      for (let i = blasts.length - 1; i >= 0; i--) {
        const bl = blasts[i];
        bl.scale += dt * 24;
        bl.opacity -= dt * 2.6;
        bl.mesh.scale.setScalar(bl.scale);
        bl.mesh.material.opacity = Math.max(0, bl.opacity);
        if (bl.opacity <= 0) {
          disposeVisual(bl.mesh);
          blasts.splice(i, 1);
        }
      }

      for (let i = decoys.length - 1; i >= 0; i--) {
        decoys[i].ttl -= dt;
        if (decoys[i].ttl <= 0) {
          disposeVisual(decoys[i].mesh);
          decoys.splice(i, 1);
        }
      }
      for (let i = tracers.length - 1; i >= 0; i--) {
        tracers[i].ttl -= dt;
        if (tracers[i].ttl <= 0) {
          disposeVisual(tracers[i].mesh);
          tracers.splice(i, 1);
        }
      }

      // Rival Bots FSM + Tidepool Micro-Ripple Tells!
      rivalBots.forEach(b => {
        if (!b.alive) return;
        if (b.exposedTimer > 0) {
          b.exposedTimer = Math.max(0, b.exposedTimer - dt);
          const mat = b.propMesh.userData?.mainMat;
          if (mat) {
            mat.emissive.setHex(b.exposedTimer > 0 ? 0xa855f7 : (PROP_SPECS[b.propId]?.emissive || 0x000000));
            mat.emissiveIntensity = b.exposedTimer > 0 ? 0.95 : 0.25;
          }
        }

        // Disguised mimics standing in a Tidepool emit a subtle ripple every 2.2s!
        b.tellTimer += dt;
        if (b.isDisguised && b.tellTimer >= 2.2) {
          b.tellTimer = 0;
          if (isInsideTidepool(b.x, b.z)) {
            spawnTidepoolRipple(b.x, b.z, 3.6, 0x38bdf8);
          }
        }

        const visiblePlayers = activePlayers().filter(actor => {
          const state = actor.state;
          return !(state.isDisguised && (state.isLocked || state.stillTime > 0.6) && state.tidepoolWakeTimer <= 0);
        });
        const candidates = visiblePlayers.length ? visiblePlayers : activePlayers();
        const targetActor = candidates.reduce((near, actor) =>
          Math.hypot(actor.state.x - b.x, actor.state.z - b.z) < Math.hypot(near.state.x - b.x, near.state.z - b.z) ? actor : near);
        const playerHidden = visiblePlayers.length === 0;
        const target = decoys.length > 0 ? decoys[0] : targetActor.state;
        const dPlayer = Math.hypot(target.x - b.x, target.z - b.z);
        if (b.isDisguised) {
          if (dPlayer < 7.2 && (!playerHidden || decoys.length > 0)) {
            b.isDisguised = false;
            b.propMesh.visible = false;
            b.humanMesh.visible = true;
            showToast(`${b.name} surged out of a ${PROP_SPECS[b.propId].name} disguise!`, '#ff3b5c');
          }
        } else {
          b.phase += dt * 1.05;
          let vx = Math.cos(b.phase) * 2.5;
          let vz = Math.sin(b.phase) * 2.5;
          if (dPlayer < 21 && (!playerHidden || decoys.length > 0)) {
            const ang = Math.atan2(target.z - b.z, target.x - b.x);
            vx = Math.cos(ang) * 3.3;
            vz = Math.sin(ang) * 3.3;
            b.shootCd -= dt;
            if (b.shootCd <= 0) {
              b.shootCd = 1.65;
              const by = getSeabedElevation(b.x, b.z);
              spawnTracer(b.x, by, b.z, target.x, getSeabedElevation(target.x, target.z), target.z, 0xff3b5c);
              if (decoys.length === 0) {
                const dmg = 6;
                const victim = targetActor.state;
                const sAbs = Math.min(victim.shield, dmg);
                victim.shield -= sAbs;
                victim.hp = Math.max(15, victim.hp - (dmg - sAbs));
              }
            }
          }
          b.x = Math.max(-55, Math.min(55, b.x + vx * dt));
          b.z = Math.max(-55, Math.min(55, b.z + vz * dt));
          const by = getSeabedElevation(b.x, b.z);
          b.group.position.set(b.x, by, b.z);
        }
      });

      activePlayers().forEach(actor => updatePlayerHUD(actor));
      drawRadar();
      renderPlayerViews();
      animId = requestAnimationFrame(tick);
    }

    function updatePlayerHUD(actor) {
      const game = actor.state;
      const hudElement = id => document.getElementById((actor.id ? 'p2-' : '') + id);
      // Nearest Vessel Prompt & HUD Update
      const near = findNearestProp(6.8, actor);
      const promptEl = hudElement('scan-prompt');
      const morphSub = actor.id === controlPlayer().id ? document.getElementById('lbl-morph-sub') : { textContent: '' };
      if (game.isDisguised) {
        promptEl.classList.remove('hidden');
        promptEl.textContent = game.propId === 'naval_mine'
          ? 'NAVAL MINE ARMED: [Q / FIRE / BLADE] FOR 65-DMG BLAST!'
          : (game.stillTime >= 0.7 ? 'AMBUSH SURGE READY!' : 'HOLD STILL FOR AMBUSH SURGE');
        morphSub.textContent = game.propId === 'naval_mine' ? 'Detonate Shell!' : 'Breach Surge';
      } else if (near) {
        const sp = PROP_SPECS[near.propId];
        promptEl.classList.remove('hidden');
        promptEl.textContent = `SHIFT: ${sp.name} (${sp.power}) [Q]`;
        morphSub.textContent = sp.name;
      } else {
        promptEl.classList.add('hidden');
        morphSub.textContent = 'Move Near Vessel';
      }

      hudElement('hud-hp-val').textContent = Math.round(game.hp);
      hudElement('hud-hp-bar').style.width = `${Math.max(0, Math.min(100, game.hp))}%`;
      hudElement('hud-shd-val').textContent = Math.round(game.shield);
      hudElement('hud-shd-bar').style.width = `${Math.max(0, Math.min(100, game.shield))}%`;
      hudElement('hud-ring-timer').textContent = `200M OCEAN WALL: ${Math.round(game.collapseRadius)}m`;
      hudElement('hud-weapon-txt').textContent = game.reloadCd > 0
        ? `PRESSURIZING (${game.reloadCd.toFixed(1)}s)`
        : `HARPOON-H9: ${game.ammo}/${game.magMax}`;
      hudElement('hud-kills-txt').textContent = `RIVALS: ${game.kills}/4`;
      hudElement('hud-beacon-txt').textContent = `BEACON: ${Math.round(game.beaconProgress)}%`;

      const badge = hudElement('hud-form-badge');
      if (game.tidepoolWakeTimer > 0) {
        badge.textContent = 'TIDEPOOL WAKE DETECTED (WATER RIPPLES!)';
        badge.className = 'mono text-[11px] font-bold px-2 py-0.5 rounded bg-cyan-500/30 text-cyan-200 border border-cyan-300/70';
      } else if (game.ambushTimer > 0) {
        badge.textContent = `AMBUSH SURGE (+45% DMG): ${game.ambushTimer.toFixed(1)}s`;
        badge.className = 'mono text-[11px] font-bold px-2 py-0.5 rounded bg-amber-500/25 text-amber-300 border border-amber-400/60';
      } else if (game.isDisguised) {
        badge.textContent = `VESSEL: ${PROP_SPECS[game.propId].name}${game.isLocked ? ' [ANCHORED]' : ''}`;
        badge.className = 'mono text-[11px] font-bold px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-400/50';
      } else {
        const tierLabel = game.y > 1.5 ? ' • SHIPWRECK DECK' : '';
        badge.textContent = `SUIT: CHROMATOPHORE DIVER${tierLabel}`;
        badge.className = 'mono text-[11px] font-bold px-2 py-0.5 rounded bg-purple-500/20 text-purple-200 border border-purple-400/50';
      }

      if (actor.id === controlPlayer().id) document.getElementById('cd-decoy').textContent = game.decoyCd > 0 ? `${game.decoyCd.toFixed(1)}s` : 'READY';
      if (actor.id === controlPlayer().id) document.getElementById('cd-sonar').textContent = game.sonarCd > 0 ? `${game.sonarCd.toFixed(1)}s` : 'READY';
      if (actor.id === controlPlayer().id) document.getElementById('cd-dash').textContent = game.dashCd > 0 ? `${game.dashCd.toFixed(1)}s` : 'READY';
      if (actor.id === controlPlayer().id) document.getElementById('cd-reload').textContent = `${game.ammo}/${game.magMax}`;

    }

    function renderPlayerViews() {
      renderer.setScissorTest(coopEnabled);
      for (const actor of activePlayers()) {
        const game = actor.state, camera = actor.camera;
      // Third-person Abyssal Camera follow (tracks Shipwreck elevation smoothly)
      const camDist = 7.4;
      const camX = game.x + Math.sin(game.yaw) * camDist;
      const camZ = game.z + Math.cos(game.yaw) * camDist;
      camera.position.set(camX, game.y + 4.4, camZ);
      camera.lookAt(game.x - Math.sin(game.yaw) * 4.5, game.y + 1.4, game.z - Math.cos(game.yaw) * 4.5);

        const view = actor.view;
        renderer.setViewport(view.x, view.y, view.width, view.height);
        renderer.setScissor(view.x, view.y, view.width, view.height);
        renderer.render(scene, camera);
      }
    }

    // ==================== LOCAL INPUT OWNERSHIP & SPLIT VIEWS ====================
    const controlsOpen = () => !!document.getElementById('controls-dialog')?.open;
    function controlPlayer() { return players[inputRouter?.snapshot().keyboardOwner ?? 0] || players[0]; }
    function controllerDisconnected() {
      return !!inputRouter && inputRouter.snapshot().slots.some(slot => players[slot.player]?.joined &&
        slot.kind === 'gamepad' && (!slot.connected || slot.needsConfirmation));
    }
    function readGamepads() {
      try { padReadError = false; return navigator.getGamepads ? navigator.getGamepads() : []; }
      catch (_) { padReadError = true; return []; }
    }
    function performAction(actor, name) {
      if (!actor?.joined || !renderer || busy || !playing() || controlsOpen() || controllerDisconnected()) return;
      const actions = { fire: actionFire, morph: actionMorph, anchor: actionLock, melee: actionMelee,
        clone: actionDecoy, sonar: actionSonar, dash: actionDash, reload: actionReload };
      if (actions[name]) { Sfx.ensure(); actions[name](actor); }
    }
    function pollPlayerInputs() {
      if (!inputRouter) return;
      inputFrames = inputRouter.poll(readGamepads(), { active: playing() && !busy && !controlsOpen() && !controllerDisconnected() });
      if (!playing() || busy || controlsOpen() || controllerDisconnected()) return;
      inputFrames.forEach((frame, id) => frame.actions.forEach(action => performAction(players[id], action)));
    }
    function resizeViews() {
      if (!renderer || !players.length) return;
      const wrap = document.getElementById('viewport-wrap');
      const width = wrap.clientWidth, height = wrap.clientHeight;
      if (!width || !height) return;
      renderer.setSize(width, height, false);
      const stacked = coopEnabled && width < 760;
      wrap.classList.toggle('stacked', stacked);
      const firstWidth = Math.floor(width / 2), firstHeight = Math.floor(height / 2);
      players.forEach((actor, id) => {
        actor.view = !coopEnabled ? { x: 0, y: 0, width, height } : stacked ?
          { x: 0, y: id ? 0 : height - firstHeight, width, height: id ? height - firstHeight : firstHeight } :
          { x: id ? firstWidth : 0, y: 0, width: id ? width - firstWidth : firstWidth, height };
        actor.camera.aspect = actor.view.width / actor.view.height;
        actor.camera.updateProjectionMatrix();
      });
    }
    function refreshInputUI() {
      if (!inputRouter) return;
      const state = inputRouter.snapshot();
      const label = slot => slot.kind === 'keyboard' ? 'Keyboard + mouse' : slot.kind === 'none' ? 'Waiting for input' :
        !slot.connected || slot.needsConfirmation ? 'Controller lost · press Menu to rejoin' : `Controller ${slot.index + 1}`;
      const summary = (coopEnabled ? state.slots : state.slots.slice(0, 1)).map(slot => `P${slot.player + 1}: ${label(slot)}`).join(' · ');
      document.getElementById('input-status').textContent = controllerDisconnected() ? 'PAUSED · ' + summary : summary;
      document.getElementById('input-status').style.color = controllerDisconnected() ? '#fbbf24' : '#00efc7';
      for (const id of [0, 1]) {
        const select = document.getElementById('input-p' + (id + 1));
        const options = [['none', 'Waiting for input'], ['keyboard', 'Keyboard + mouse'],
          ...state.gamepads.map(pad => ['pad:' + pad.index, `Controller ${pad.index + 1}${pad.standard ? '' : ' (custom mapping)'}`])];
        const slot = state.slots[id];
        const current = slot.kind === 'gamepad' ? 'pad:' + slot.index : slot.kind;
        if (!options.some(([value]) => value === current)) options.push([current, 'Disconnected controller · rejoin with Menu']);
        const signature = JSON.stringify(options);
        if (select.dataset.options !== signature) {
          select.replaceChildren(...options.map(([value, text]) => new Option(text, value)));
          select.dataset.options = signature;
        }
        select.value = current;
      }
      const player = Number(document.getElementById('controls-player').value);
      const action = document.getElementById('remap-action').value;
      const buttons = state.bindings.buttons[player], keys = state.bindings.keys[player];
      const buttonSelect = document.getElementById('remap-button');
      buttonSelect.disabled = !(action in buttons);
      document.getElementById('apply-button').disabled = !(action in buttons);
      if (action in buttons) buttonSelect.value = String(buttons[action]);
      document.getElementById('remap-key').value = String(keys[action] || '').replace(/^Key|^Digit/, '');
      const list = document.getElementById('current-bindings');
      list.replaceChildren(...Object.entries(keys).map(([command, code]) => {
        const element = document.createElement('span');
        element.textContent = `${command}: ${code.replace(/^Key|^Digit/, '')}${command in buttons ? ' · button ' + buttons[command] : ''}`;
        return element;
      }));
      if (state.lastError) document.getElementById('controls-status').textContent = state.lastError;
      else if (state.slots.some(slot => slot.requiresCustomBindings)) document.getElementById('controls-status').textContent = 'Custom controller detected. Check each button mapping before playing.';
      else if (!state.storage.persistent) document.getElementById('controls-status').textContent = 'Controls work for this session. Browser storage is unavailable, so changes will not survive a refresh.';
    }
    function initializeTogetherUI() {
      const wrap = document.getElementById('viewport-wrap');
      const originalHUD = wrap.querySelector('.hud');
      originalHUD.id = 'p1-hud';
      const partnerHUD = originalHUD.cloneNode(true);
      partnerHUD.querySelectorAll('[id]').forEach(element => { element.id = 'p2-' + element.id; });
      partnerHUD.id = 'p2-hud';
      partnerHUD.hidden = true;
      wrap.appendChild(partnerHUD);
      [originalHUD, partnerHUD].forEach((hud, id) => {
        const label = document.createElement('span');
        label.className = 'player-view-label'; label.textContent = 'PLAYER ' + (id + 1);
        hud.firstElementChild.prepend(label);
      });
      const aim = document.getElementById('crosshair-ring').parentElement.parentElement;
      aim.id = 'p1-aim';
      const partnerAim = aim.cloneNode(true);
      partnerAim.querySelectorAll('[id]').forEach(element => { element.id = 'p2-' + element.id; });
      partnerAim.id = 'p2-aim'; partnerAim.hidden = true; wrap.appendChild(partnerAim);
      const divider = document.createElement('div');
      divider.id = 'split-divider'; divider.hidden = true; wrap.appendChild(divider);
      inputRouter = DeadRingerInput.create({
        onJoin(id) { if (id === 1 && !coopEnabled) setTogetherMode(true); stopControls(); refreshInputUI(); },
        onDisconnect() { stopControls(); refreshInputUI(); },
        onChange() { refreshInputUI(); },
        onMenu() {
          const dialog = document.getElementById('controls-dialog');
          stopControls();
          if (dialog.open) dialog.close(); else dialog.showModal();
        }
      });
      document.getElementById('btn-together').addEventListener('click', () => setTogetherMode(!coopEnabled));
      const dialog = document.getElementById('controls-dialog');
      document.getElementById('btn-controls').addEventListener('click', () => { stopControls(); refreshInputUI(); dialog.showModal(); });
      document.getElementById('close-controls').addEventListener('click', () => dialog.close());
      dialog.addEventListener('close', () => stopControls());
      for (const id of [0, 1]) document.getElementById('input-p' + (id + 1)).addEventListener('change', event => {
        stopControls();
        const value = event.target.value;
        const result = value === 'keyboard' ? inputRouter.assignKeyboard(id) : value === 'none' ? inputRouter.release(id) :
          inputRouter.assignGamepad(id, Number(value.slice(4)), readGamepads());
        document.getElementById('controls-status').textContent = result.ok ? 'Input assigned. Release the controls, then play.' : result.error;
        refreshInputUI();
      });
      document.getElementById('controls-player').addEventListener('change', refreshInputUI);
      document.getElementById('remap-action').addEventListener('change', refreshInputUI);
      const mappingResult = result => {
        stopControls();
        refreshInputUI();
        const persistent = inputRouter.snapshot().storage.persistent;
        document.getElementById('controls-status').textContent = result.ok ?
          `Controls updated${persistent ? ' and saved' : ' for this session only'}. Release held buttons before returning.` : result.error;
      };
      document.getElementById('apply-key').addEventListener('click', () => {
        let code = document.getElementById('remap-key').value.trim();
        if (/^[a-z]$/i.test(code)) code = 'Key' + code.toUpperCase();
        else if (/^[0-9]$/.test(code)) code = 'Digit' + code;
        else if (/^shift$/i.test(code)) code = 'ShiftLeft';
        else if (/^space$/i.test(code)) code = 'Space';
        mappingResult(inputRouter.remapKey(Number(document.getElementById('controls-player').value), document.getElementById('remap-action').value, code));
      });
      document.getElementById('apply-button').addEventListener('click', () => mappingResult(inputRouter.remapButton(
        Number(document.getElementById('controls-player').value), document.getElementById('remap-action').value,
        Number(document.getElementById('remap-button').value))));
      document.getElementById('reset-bindings').addEventListener('click', () => mappingResult(inputRouter.reset(Number(document.getElementById('controls-player').value))));
      refreshInputUI();
      resizeViews();
    }

    // ==================== INPUTS, TABS & HORIZON TIERS ====================
    function bindControls() {
      const tabs = [
        ['tab-btn-play', 'view-play'],
        ['tab-btn-design', 'view-design'],
        ['tab-btn-repo', 'view-repo']
      ];
      tabs.forEach(([btnId, viewId]) => {
        document.getElementById(btnId).addEventListener('click', () => {
          stopControls();
          window.scrollTo(0,0);
          tabs.forEach(([b, v]) => {
            const active = b === btnId;
            document.getElementById(v).classList.toggle('hidden', !active);
            const btnEl = document.getElementById(b);
            if (active) btnEl.classList.add('tab-active');
            else btnEl.classList.remove('tab-active');
          });
          if (viewId === 'view-play' && renderer && document.getElementById('three-canvas')) {
            const wrap = document.getElementById('viewport-wrap');
            resizeViews();
          }
        });
      });

      document.getElementById('tier-select').addEventListener('change', (e) => {
        if (!renderer) return;
        const tier = e.target.value;
        const ratios = { FOLD_SAFE: 0.85, PC_BALANCED: 1.25, PC_HIGH: 1.75, HORIZON_ULTRA: 2.0 };
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, ratios[tier] || 1.25));
        renderer.shadowMap.enabled = tier !== 'FOLD_SAFE';
        scene.fog.density = tier === 'HORIZON_ULTRA' ? 0.0065 : 0.0082;
        showToast(`Applied HORIZON Graphics Tier: ${tier}`, '#00efc7');
      });

      document.getElementById('btn-audio-toggle').addEventListener('click', (e) => {
        Sfx.muted = !Sfx.muted;
        e.currentTarget.textContent = Sfx.muted ? 'MUTED' : 'SFX ON';
      });

      document.getElementById('btn-save-slice').addEventListener('click', () => { saveSliceState(); });
      document.getElementById('btn-restart-slice').addEventListener('click', () => { restartSliceState(); });
      document.getElementById('btn-restore-slice').addEventListener('click', () => { restoreSliceState(); });

      document.getElementById('act-morph')?.addEventListener('click', () => performAction(controlPlayer(), 'morph'));
      document.getElementById('act-lock')?.addEventListener('click', () => performAction(controlPlayer(), 'anchor'));
      document.getElementById('act-fire')?.addEventListener('click', () => performAction(controlPlayer(), 'fire'));
      document.getElementById('act-melee')?.addEventListener('click', () => performAction(controlPlayer(), 'melee'));
      document.getElementById('act-decoy')?.addEventListener('click', () => performAction(controlPlayer(), 'clone'));
      document.getElementById('act-sonar')?.addEventListener('click', () => performAction(controlPlayer(), 'sonar'));
      document.getElementById('act-dash')?.addEventListener('click', () => performAction(controlPlayer(), 'dash'));
      document.getElementById('act-reload')?.addEventListener('click', () => performAction(controlPlayer(), 'reload'));

      document.getElementById('btn-copy-code').addEventListener('click', () => {
        const txt = document.getElementById('repo-code-preview').textContent;
        const status = document.getElementById('repo-copy-status');
        const done = () => {
          status.textContent = 'COPIED TO CLIPBOARD ✓';
          setTimeout(() => { status.textContent = 'Godot 4.7.2 • HADAL // TRENCH'; }, 1800);
        };
        const failed = () => { status.textContent = 'Copy failed. Select the code and copy it manually.'; };
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(txt).then(done).catch(() => fallbackCopy(txt, done, failed));
        } else {
          fallbackCopy(txt, done, failed);
        }
      });

      function fallbackCopy(text, onSuccess, onFailure) {
        const ta = document.createElement('textarea');
        ta.value = text;
        document.body.appendChild(ta);
        ta.select();
        let copied = false;
        try { copied = document.execCommand('copy'); } catch (_e) {}
        document.body.removeChild(ta);
        if (copied) onSuccess();
        else onFailure();
      }

      window.addEventListener('keydown', event => {
        if (!renderer || !inputRouter || !playing() || busy || controlsOpen() || controllerDisconnected() ||
            ['INPUT', 'SELECT', 'TEXTAREA'].includes(event.target?.tagName)) return;
        const input = inputRouter.keyDown(event.code, { repeat: event.repeat });
        if (input.handled) event.preventDefault();
        if (input.action) performAction(players[input.player], input.action);
      });
      window.addEventListener('keyup', event => { inputRouter?.keyUp(event.code); });

      const canvas = document.getElementById('three-canvas');
      let dragging = false, startX = 0, lastX = 0, moved = false, dragId=null, joyId=null, dragPlayer=null, joyPlayer=null;
      if (!canvas || !renderer) return;
      canvas.addEventListener('pointerdown', (e) => {
        Sfx.ensure();
        if (dragging) return;
        dragPlayer=controlPlayer();
        dragId=e.pointerId;
        canvas.setPointerCapture(dragId);
        dragging = true;
        moved = false;
        startX = lastX = e.clientX;
      });
      window.addEventListener('pointermove', (e) => {
        if (!dragging || e.pointerId!==dragId) return;
        const dx = e.clientX - lastX;
        lastX = e.clientX;
        if (Math.abs(e.clientX - startX) > 6) moved = true;
        if (dragPlayer && playing() && !busy && !controllerDisconnected()) dragPlayer.state.yaw -= dx * 0.0075;
      });
      window.addEventListener('pointercancel', e => { if(e.pointerId===dragId) dragging=false; });
      window.addEventListener('pointerup', (e) => {
        if(e.pointerId!==dragId) return;
        if (dragging && !moved) performAction(dragPlayer, 'fire');
        dragging = false;
      });

      const joyZone = document.getElementById('joy-zone');
      const joyKnob = document.getElementById('joy-knob');
      let joyActive = false;
      function updateJoy(clientX, clientY) {
        const rect = joyZone.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        let dx = clientX - cx;
        let dy = clientY - cy;
        const maxR = 36;
        const dist = Math.hypot(dx, dy);
        if (dist > maxR) { dx = (dx / dist) * maxR; dy = (dy / dist) * maxR; }
        joyKnob.style.transform = `translate(${dx}px, ${dy}px)`;
        if (joyPlayer) { joyPlayer.state.joyX = dx / maxR; joyPlayer.state.joyY = dy / maxR; }
      }
      joyZone.addEventListener('pointerdown', (e) => {
        e.stopPropagation();
        Sfx.ensure();
        if(joyActive) return;
        joyPlayer=controlPlayer();
        joyId=e.pointerId;
        joyActive = true;
        joyZone.setPointerCapture(e.pointerId);
        updateJoy(e.clientX, e.clientY);
      });
      joyZone.addEventListener('pointermove', (e) => {
        if (joyActive && e.pointerId===joyId) updateJoy(e.clientX, e.clientY);
      });
      const resetJoy = e => {
        if (e && e.pointerId!==joyId) return;
        joyId=null;
        joyActive = false;
        for (const actor of players) { actor.state.joyX = 0; actor.state.joyY = 0; }
        joyPlayer=null;
        joyKnob.style.transform = 'translate(0px, 0px)';
      };
      joyZone.addEventListener('pointerup', resetJoy);
      joyZone.addEventListener('pointercancel', resetJoy);

      stopControls = () => {
        players.forEach(actor => { actor.state.keys = {}; });
        inputRouter?.clear();
        inputFrames=[];
        dragging=false;
        dragPlayer=null;
        dragId=null;
        resetJoy();
      };
      window.addEventListener('blur', stopControls);
      document.addEventListener('visibilitychange',stopControls);
      const wrap=document.getElementById('viewport-wrap');
      const header=document.querySelector('header');
      const fit=()=>{
        document.documentElement.style.setProperty('--top', header.offsetHeight+'px');
        if (!renderer || !wrap.clientWidth || !wrap.clientHeight) return;
        resizeViews();
      };
      const observer=new ResizeObserver(fit);
      observer.observe(header);
      observer.observe(wrap);
      window.addEventListener('resize', fit);
      fit();
      const tier=document.getElementById('tier-select');
      if (window.matchMedia('(max-width: 800px), (pointer:coarse)').matches) tier.value='FOLD_SAFE';
      tier.dispatchEvent(new Event('change'));
      showToast('Move forward with W or the stick. Morph near a prop, then hold the cyan beacon until it reaches 100%.','#00efc7');
    }

    window.onload = () => {

      renderSliceStrip();
      populateStaticPanels();
      try { initThreeSlice(); } catch (error) {
        try { renderer?.dispose(); } catch (_) {}
        renderer=null;
        const wrap=document.getElementById('viewport-wrap');
        wrap.textContent='3D graphics could not start. Open the downloaded HTML in a WebGL-enabled browser with hardware acceleration on.';
        wrap.style.padding='30px';
        document.querySelector('.tools').style.display='none';
        console.error(error);
        document.querySelector('.together-toolbar').hidden = true;
        bindControls();
        return;
      }
      initializeTogetherUI();
      bindControls();
      if (animId) cancelAnimationFrame(animId);
      lastTs = performance.now();
      animId = requestAnimationFrame(tick);
    };

