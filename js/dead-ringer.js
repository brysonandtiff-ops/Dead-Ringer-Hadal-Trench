
    // ==================== PROCEDURAL ABYSSAL WEB AUDIO SYNTHESIZER ====================
    const Sfx = {
      ctx: null,
      muted: false,
      unavailable: false,
      failureReason: '',
      markUnavailable(error) {
        this.unavailable = true;
        this.failureReason = error?.name || 'AudioUnavailable';
        const button = document.getElementById('btn-audio-toggle');
        if (button) {
          button.textContent = 'AUDIO UNAVAILABLE';
          button.dataset.audioState = 'unavailable';
          button.title = 'The game is continuing without sound. Select to retry audio.';
        }
      },
      ensure() {
        if (this.muted || this.unavailable) return null;
        try {
          if (!this.ctx || this.ctx.state === 'closed') {
            const AC = window.AudioContext || window.webkitAudioContext;
            if (typeof AC !== 'function') throw new Error('AudioUnavailable');
            this.ctx = new AC();
          }
          if (this.ctx.state === 'suspended') {
            Promise.resolve(this.ctx.resume()).catch(error => this.markUnavailable(error));
          }
          return this.ctx;
        } catch (error) {
          this.markUnavailable(error);
          return null;
        }
      },
      chirp(f1, f2, dur, type, gainVal) {
        const ctx = this.ensure();
        if (!ctx) return;
        try {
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
        } catch (error) {
          this.markUnavailable(error);
        }
      },
      play(cue) {
        if (cue === 'fire') this.chirp(560, 145, 0.08, 'sawtooth', 0.11);
        else if (cue === 'melee') this.chirp(250, 660, 0.11, 'triangle', 0.15);
        else if (cue === 'surge') this.chirp(260, 920, 0.16, 'sine', 0.14);
        else if (cue === 'impact') {
          this.chirp(190, 42, 0.28, 'sawtooth', 0.2);
          setTimeout(() => this.chirp(320, 75, 0.18, 'square', 0.12), 45);
        }
        else if (cue === 'ripple') this.chirp(480, 720, 0.09, 'sine', 0.06);
        else if (cue === 'danger') this.chirp(880, 140, 0.18, 'square', 0.13);
        else if (cue === 'sonar') this.chirp(1180, 680, 0.25, 'sine', 0.11);
        else if (cue === 'tax') this.chirp(170, 95, 0.14, 'sawtooth', 0.12);
        else if (cue === 'win') {
          this.chirp(440, 660, 0.14, 'triangle', 0.13);
          setTimeout(() => this.chirp(660, 1020, 0.2, 'triangle', 0.13), 110);
        }
      }
    };


    // DEAD RINGER: HADAL // TRENCH — ABYSSAL HUNTERS.
    // Browser runtime. Owner-approved direction, 13 December 2026.
    const SLICE_STAGES = [
      {id:'START_GAME',label:'1.START'}, {id:'ENTER_LEVEL',label:'2.ENTER'},
      {id:'MOVE',label:'3.MOVE'}, {id:'INTERACT',label:'4.RECOVER'},
      {id:'USE_PRIMARY_MECHANIC',label:'5.SURGE'}, {id:'COMPLETE_OBJECTIVE',label:'6.EXTRACT'},
      {id:'SAVE',label:'7.SAVE'}, {id:'RESTART',label:'8.RESTART'}, {id:'RESTORE_PROGRESS',label:'9.RESTORE'}
    ];
    const sliceLedger = Object.fromEntries(SLICE_STAGES.map(s=>[s.id,false]));
    function renderSliceStrip() {
      const strip=document.getElementById('slice-stages-strip');
      if (!strip) return;
      strip.innerHTML=SLICE_STAGES.map(s=>`<span title="${s.label}" data-num="${sliceLedger[s.id]?'✓':s.label[0]}" class="mission-step ${sliceLedger[s.id]?'complete':''}">${sliceLedger[s.id]?'✓ ':''}${s.label}</span>`).join('');
    }
    function markStage(id) { if (sliceLedger[id]===false) { sliceLedger[id]=true; renderSliceStrip(); } }
    const FIELD_GUIDE = {
      'THE MISSION': 'RECOVER → RETURN → EXTRACT\n\nEnter Relay R-7 at the far end of the station. Walk close to the amber power cell to collect it. Carry it back to the marked extraction platform and hold position for three seconds.\n\nA kill does not complete the mission. Your recovered cell is the objective. In Together Mode either hunter can carry it; the whole team shares extraction. A downed hunter drops the cell and can be revived by a partner standing nearby.',
      'SUIT & WEAPONS': 'PRESSURE SURGE · Q / Y\n20 pressure · 6-second cooldown. A forward pulse staggers nearby creatures and exposes their weak point.\n\nBRACE · L / D-pad Up\nA directional forearm guard reduces damage from the front. It drains pressure; movement cancels it.\n\nHARPOON · Space / RT\nLoud ranged attack. Reload with R / X.\n\nBLADE · V / B\nA quiet close-range strike. JET-DASH · Shift / A crosses a short distance; station walls still block it.',
      'SOUND & PREDATORS': 'ECHO BEACON · E / RB\nThrow a small acoustic lure. Each hunter owns their beacon. Creatures investigate its pulses.\n\nSONAR · F / LB\nReveal creatures and expose weak points. The sweep is loud: nearby creatures investigate the source.\n\nECHO STALKER\nWatch the amber warning posture before a charge. Step aside, brace toward the creature or interrupt it with a pressure surge. Pressure recovers slowly while you remain quiet and unbraced.',
      'PLAY TOGETHER': 'Select TOGETHER to split the view. Use two standard controllers, or assign keyboard/mouse to either hunter. Press Menu on a controller to join or rejoin.\n\nThe Controls panel supports separate button and key mappings for both players. A disconnected assigned controller pauses the shared encounter. Rejoin and release held controls before continuing.\n\nBrowser gamepad support is implemented. Physical Bluetooth Xbox and phone acceptance must still be checked on the owners’ devices.',
      'SAVE & RECOVERY': 'Solo and Together use separate Abyssal Hunters save slots. Save, Restart and Restore recover the mission, both hunters, predators and active echo beacons.\n\nLegacy prop-edition save slots remain untouched. Their incompatible disguise mechanics are not imported into this edition.\n\nSaved data is validated before use and includes an integrity checksum. That checksum detects accidental corruption; it is not authentication or encryption. If browser storage is unavailable, the UI clearly reports a session-only save.'
    };
    function populateStaticPanels() {
      const notes=[['THE HUNTERS','Ivory/copper heavy suit and petrol-teal scout. Both have the full equipment kit.'],['THE STATION','Recover the relay cell and return to extraction. Pressure closes in over time.'],['THE PREDATOR','Echo Stalkers investigate sound, warn before charging and recoil when staggered.'],['THE PROOF','This page runs Three.js in your browser. Concept artwork is shown separately.']];
      for (const id of ['sire-10step-list','horizon-12stage-list']) {
        const el=document.getElementById(id); if(el) el.innerHTML=notes.map(([a,b])=>`<div class="field-note"><strong>${a}</strong><p>${b}</p></div>`).join('');
      }
      const list=document.getElementById('repo-file-list');
      if (!list) return;
      function select(key) {
        document.getElementById('repo-active-filename').textContent=key;
        document.getElementById('repo-code-preview').textContent=FIELD_GUIDE[key];
        list.querySelectorAll('button').forEach(b=>b.classList.toggle('selected',b.dataset.file===key));
      }
      list.replaceChildren(...Object.keys(FIELD_GUIDE).map(key=>{const b=document.createElement('button');b.type='button';b.dataset.file=key;b.textContent=key;b.addEventListener('click',()=>select(key));return b;}));
      select(Object.keys(FIELD_GUIDE)[0]);
    }

    let scene,camera,renderer,animId,world;
    let playerGroup,operatorMesh,lockRingMesh,sonarRingMesh,beaconRingMesh;
    const players=[],rivalBots=[],decoys=[],tracers=[],ripples=[],blasts=[];
    let coopEnabled=false,inputRouter=null,inputFrames=[],padReadError=false,busy=false;
    const WORLD_FIELDS=['collapseRadius','beaconProgress','kills','objectiveDone','cellCarrier','cellX','cellZ','cellRecovered','failed','elapsed'];
    const ACTOR_DEFAULTS={x:0,z:14,yaw:0,hp:100,shield:60,ammo:28,magMax:28,
      reloadCd:0,fireCd:0,meleeCd:0,decoyCd:0,sonarCd:0,dashCd:0,surgeCd:0,
      bracing:false,noiseTimer:0,invuln:0,reviveProgress:0};
    const WORLD_DEFAULTS={collapseRadius:52,beaconProgress:0,kills:0,objectiveDone:false,
      cellCarrier:-1,cellX:0,cellZ:-18,cellRecovered:false,failed:false,elapsed:0};
    const game={...ACTOR_DEFAULTS,...WORLD_DEFAULTS,y:0,keys:{},joyX:0,joyY:0,sonarWave:0};
    const actorFields=Object.keys(ACTOR_DEFAULTS),playerFields=[...actorFields,...WORLD_FIELDS];
    const initialState={...game};
    const botFields=['x','z','yaw','hp','alive','mode','phase','attackCd','staggerCd','exposedTimer','targetX','targetZ','windup','chargeTime','chargeHit'];
    const BOT_SPAWNS=[[-9,-8],[11,-14],[-6,-24],[12,1]];
    const pick=(o,keys)=>Object.fromEntries(keys.map(k=>[k,o[k]]));
    const getSeabedElevation=()=>0;
    function activePlayers() {return players.filter(a=>a.joined);}
    function showToast(message,color) {
      const el=document.getElementById('hud-toast'); if(el){el.textContent=message;el.style.borderLeftColor=color||'#f0bc72';}
    }
    function showActorToast(actor,message,color) {
      const el=document.getElementById((actor.id?'p2-':'')+'hud-toast');
      if(el){el.textContent=message;el.style.borderLeftColor=color||'#f0bc72';}
    }
    function disposeVisual(obj) {
      if(!obj)return; obj.parent?.remove(obj);
      // Transient effects own their resources; persistent hunter/stalker rigs are reused.
      const materials=new Set(),geometries=new Set();
      obj.traverse(c=>{if(c.geometry)geometries.add(c.geometry);if(Array.isArray(c.material))c.material.forEach(m=>materials.add(m));else if(c.material)materials.add(c.material);});
      geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());
    }
    function makeSonarRing() {
      const mesh=new THREE.Mesh(new THREE.RingGeometry(.9,1,56),new THREE.MeshBasicMaterial({color:0x92d8d0,transparent:true,opacity:.7,side:THREE.DoubleSide,depthWrite:false}));
      mesh.rotation.x=-Math.PI/2;mesh.visible=false;scene.add(mesh);return mesh;
    }
    function initThreeSlice() {
      const wrap=document.getElementById('viewport-wrap'),canvas=document.getElementById('three-canvas');
      scene=new THREE.Scene();scene.background=new THREE.Color(0x07171e).convertSRGBToLinear();scene.fog=new THREE.FogExp2(0x0d2730,.017);scene.fog.color.convertSRGBToLinear();
      camera=new THREE.PerspectiveCamera(58,wrap.clientWidth/wrap.clientHeight,.1,240);
      renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false});
      renderer.outputEncoding=THREE.sRGBEncoding;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.25));renderer.setSize(wrap.clientWidth,wrap.clientHeight);
      renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
      world=DeadRingerWorld.build(scene);
      for(let id=0;id<2;id++) {
        const state=id?{...ACTOR_DEFAULTS,x:3.5,y:0,keys:{},joyX:0,joyY:0,sonarWave:0}:game;
        if(id)for(const key of WORLD_FIELDS)Object.defineProperty(state,key,{enumerable:true,get:()=>game[key],set:value=>{game[key]=value;}});
        const group=new THREE.Group(),operator=DeadRingerWorld.createHunter(id),guard=DeadRingerWorld.createGuard();
        group.add(operator,guard);guard.visible=false;group.visible=id===0;scene.add(group);
        players.push({id,state,group,operator,lockRing:guard,sonarRing:makeSonarRing(),camera:id?camera.clone():camera,joined:id===0,moving:false,fireFx:0,meleeFx:0,dashFx:0});
      }
      playerGroup=players[0].group;operatorMesh=players[0].operator;lockRingMesh=players[0].lockRing;sonarRingMesh=players[0].sonarRing;beaconRingMesh=world.extractionRing;
      spawnRivalBots();markStage('START_GAME');markStage('ENTER_LEVEL');
    }
    function spawnRivalBots() {
      BOT_SPAWNS.forEach(([x,z],index)=>{
        let b=rivalBots[index];
        if(!b){const group=DeadRingerWorld.createStalker(index);scene.add(group);b={name:'ECHO STALKER '+(index+1),group};rivalBots.push(b);}
        Object.assign(b,{x,z,yaw:0,hp:100,alive:true,mode:'patrol',phase:index*1.7,attackCd:1.5,staggerCd:0,exposedTimer:0,targetX:x,targetZ:z,windup:0,chargeTime:0,chargeHit:false});
        b.group.visible=true;b.group.position.set(x,0,z);
      });
    }
    function canAct(actor){return actor?.joined&&actor.state.hp>0&&!game.failed&&!game.objectiveDone;}
    function emitNoise(actor,duration=2){actor.state.noiseTimer=Math.max(actor.state.noiseTimer,duration);}
    function moveBody(body,dx,dz,radius=.6) {
      const blocked=(x,z)=>(world?.colliders||[]).some(c=>Math.abs(x-c.x)<c.w/2+radius&&Math.abs(z-c.z)<c.d/2+radius);
      const nx=Math.max(-29,Math.min(29,body.x+dx));if(!blocked(nx,body.z))body.x=nx;
      const nz=Math.max(-31,Math.min(23,body.z+dz));if(!blocked(body.x,nz))body.z=nz;
    }
    function lineBlocked(x1,z1,x2,z2) {
      // Ray versus each solid station footprint. A wall blocks attacks as well as movement.
      const dx=x2-x1,dz=z2-z1;
      return (world?.colliders||[]).some(c=>{
        let enter=0,leave=1;
        for(const [start,delta,min,max] of [[x1,dx,c.x-c.w/2,c.x+c.w/2],[z1,dz,c.z-c.d/2,c.z+c.d/2]]) {
          if(Math.abs(delta)<1e-8){if(start<min||start>max)return false;}
          else {let a=(min-start)/delta,b=(max-start)/delta;if(a>b)[a,b]=[b,a];enter=Math.max(enter,a);leave=Math.min(leave,b);if(enter>leave)return false;}
        }
        return leave>.01&&enter<.99;
      });
    }
    function spawnPulse(x,z,radius,color=0xa4e3db) {
      const mesh=new THREE.Mesh(new THREE.RingGeometry(.8,1,48),new THREE.MeshBasicMaterial({color,transparent:true,opacity:.7,side:THREE.DoubleSide,depthWrite:false}));
      mesh.rotation.x=-Math.PI/2;mesh.position.set(x,.12,z);scene.add(mesh);ripples.push({mesh,x,z,r:.3,maxR:radius,opacity:.7});
    }
    function spawnTracer(x1,y1,z1,x2,y2,z2,color) {
      const mesh=new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(x1,y1+1.35,z1),new THREE.Vector3(x2,y2+1.25,z2)]),new THREE.LineBasicMaterial({color,transparent:true,opacity:.95}));
      scene.add(mesh);tracers.push({mesh,ttl:.16});
    }
    function damageBot(bot,damage) {
      if(!bot.alive)return;bot.hp=Math.max(0,bot.hp-damage);
      if(bot.hp===0){bot.alive=false;bot.group.visible=false;game.kills++;spawnPulse(bot.x,bot.z,2.5,0xe9bd80);}
    }
    function actionSurge(actor=players[0]) {
      if(!canAct(actor))return;const s=actor.state;
      if(s.surgeCd>0)return;
      if(s.shield<20){showActorToast(actor,'Surge needs 20 pressure. Stay quiet to recharge.','#dc8e71');return;}
      s.shield-=20;s.surgeCd=6;s.bracing=false;emitNoise(actor,3);let hits=0;
      rivalBots.forEach(b=>{if(!b.alive)return;const dx=b.x-s.x,dz=b.z-s.z,d=Math.hypot(dx,dz);const dot=(-Math.sin(s.yaw)*dx-Math.cos(s.yaw)*dz)/Math.max(.1,d);
        if(d<=7&&dot>=.2&&!lineBlocked(s.x,s.z,b.x,b.z)){hits++;damageBot(b,12);b.staggerCd=1.5;b.exposedTimer=3.5;b.mode='stagger';moveBody(b,dx/Math.max(d,.1)*1.5,dz/Math.max(d,.1)*1.5,.8);}});
      spawnPulse(s.x,s.z,7,0xe9bd80);Sfx.play('surge');markStage('USE_PRIMARY_MECHANIC');
      showActorToast(actor,`PRESSURE SURGE · ${hits?hits+' staggered. Weak points exposed.':'Keep threats in front of you.'}`);
    }
    // Stable binding identifiers preserve the owner's per-player input mappings.
    const actionMorph=actionSurge;
    function actionLock(actor=players[0]) {
      if(!canAct(actor))return;const s=actor.state;
      if(!s.bracing&&s.shield<3){showActorToast(actor,'Pressure too low to brace.');return;}
      s.bracing=!s.bracing;actor.lockRing.visible=s.bracing;
      showActorToast(actor,s.bracing?'BRACED · face the attack. Moving releases your guard.':'Guard released.');
    }
    function actionFire(actor=players[0]) {
      if(!canAct(actor))return;const s=actor.state;if(s.fireCd>0||s.reloadCd>0)return;if(s.ammo<=0){actionReload(actor);return;}
      s.ammo--;s.fireCd=.18;actor.fireFx=.16;emitNoise(actor,3);Sfx.play('fire');
      const fx=-Math.sin(s.yaw),fz=-Math.cos(s.yaw);let target=null,best=38;
      rivalBots.forEach(b=>{if(!b.alive)return;const dx=b.x-s.x,dz=b.z-s.z,along=dx*fx+dz*fz,across=Math.abs(dx*fz-dz*fx);if(along>0&&along<best&&across<1.25&&!lineBlocked(s.x,s.z,b.x,b.z)){best=along;target=b;}});
      if(target){const damage=target.exposedTimer>0?36:24;damageBot(target,damage);spawnTracer(s.x,0,s.z,target.x,0,target.z,0xf1c585);showActorToast(actor,`HARPOON · ${damage} damage${target.alive?'':' · Stalker down'}.`);}
      else spawnTracer(s.x,0,s.z,s.x+fx*32,0,s.z+fz*32,0xf1c585);
    }
    function actionMelee(actor=players[0]) {
      if(!canAct(actor))return;const s=actor.state;if(s.meleeCd>0)return;s.meleeCd=.65;actor.meleeFx=.35;Sfx.play('melee');let hits=0;
      rivalBots.forEach(b=>{if(!b.alive)return;const dx=b.x-s.x,dz=b.z-s.z,d=Math.hypot(dx,dz);if(d<=3.3&&(-Math.sin(s.yaw)*dx-Math.cos(s.yaw)*dz)/Math.max(.1,d)>-.1&&!lineBlocked(s.x,s.z,b.x,b.z)){hits++;damageBot(b,b.exposedTimer>0?65:45);}});
      showActorToast(actor,hits?'BLADE · quiet close-range hit.':'Blade ready. Close the distance for a quiet strike.');
    }
    function actionDecoy(actor=players[0]) {
      if(!canAct(actor))return;const s=actor.state;if(s.decoyCd>0)return;s.decoyCd=9;
      const point={x:s.x,z:s.z};for(let i=0;i<10;i++)moveBody(point,-Math.sin(s.yaw)*.5,-Math.cos(s.yaw)*.5,.3);
      const owned=decoys.filter(b=>b.owner===actor.id);if(owned.length>=2){const first=decoys.indexOf(owned[0]);disposeVisual(decoys[first].mesh);decoys.splice(first,1);}
      const mesh=DeadRingerWorld.createEchoBeacon();mesh.position.set(point.x,0,point.z);scene.add(mesh);
      decoys.push({owner:actor.id,x:point.x,z:point.z,ttl:12,mesh,pulse:0});Sfx.play('sonar');showActorToast(actor,'ECHO BEACON · creatures investigate its pulses.');
    }
    function actionSonar(actor=players[0]) {
      if(!canAct(actor))return;const s=actor.state;if(s.sonarCd>0)return;s.sonarCd=11;s.sonarWave=.01;emitNoise(actor,3.5);
      actor.sonarRing.position.set(s.x,.14,s.z);actor.sonarRing.visible=true;let count=0;
      rivalBots.forEach(b=>{if(b.alive&&Math.hypot(b.x-s.x,b.z-s.z)<=36){b.exposedTimer=4;count++;b.targetX=s.x;b.targetZ=s.z;if(!['charge','telegraph','stagger'].includes(b.mode))b.mode='investigate';}});
      Sfx.play('sonar');showActorToast(actor,`SONAR · ${count} threats revealed. They heard the sweep.`);
    }
    function actionDash(actor=players[0]) {
      if(!canAct(actor))return;const s=actor.state;if(s.dashCd>0)return;s.dashCd=4.5;s.bracing=false;actor.dashFx=.3;emitNoise(actor,1.5);
      for(let i=0;i<26;i++)moveBody(s,-Math.sin(s.yaw)*.3,-Math.cos(s.yaw)*.3);
      spawnPulse(s.x,s.z,2.5,0x89ccc6);markStage('MOVE');Sfx.play('surge');showActorToast(actor,'JET-DASH · pressure burst.');
    }
    function actionReload(actor=players[0]) {
      if(!canAct(actor))return;const s=actor.state;if(s.reloadCd<=0&&s.ammo<s.magMax){s.reloadCd=1.25;showActorToast(actor,'Reloading the harpoon.');}
    }
    function hurtActor(actor,damage,source) {
      const s=actor.state;if(s.hp<=0||s.invuln>0)return;
      const dx=source.x-s.x,dz=source.z-s.z,d=Math.hypot(dx,dz);
      const front=(-Math.sin(s.yaw)*dx-Math.cos(s.yaw)*dz)/Math.max(.1,d)>=.2;
      if(s.bracing&&s.shield>0&&front){damage*=.25;spawnPulse(s.x,s.z,1.7,0xf0c690);}
      const absorbed=Math.min(s.shield,damage);s.shield-=absorbed;s.hp=Math.max(0,s.hp-(damage-absorbed));s.invuln=.5;
      if(s.hp===0){s.bracing=false;dropCell(actor);showActorToast(actor,coopEnabled?'HUNTER DOWN · your partner can revive you.':'HUNTER DOWN · Restart or Restore to recover.','#dc8e71');}
    }
    function dropCell(actor) {
      if(game.cellCarrier===actor.id){game.cellCarrier=-1;game.cellX=actor.state.x;game.cellZ=actor.state.z;game.beaconProgress=0;}
    }
    function completeObjective() {
      if(game.objectiveDone)return;game.objectiveDone=true;game.beaconProgress=100;markStage('COMPLETE_OBJECTIVE');Sfx.play('win');
      activePlayers().forEach(a=>showActorToast(a,'EXTRACTION COMPLETE · power cell secured. Save your progress or restart.','#b9ddd0'));
    }
    function updateMission(dt) {
      if(game.failed||game.objectiveDone)return;
      const living=activePlayers().filter(a=>a.state.hp>0);
      if(!living.length){game.failed=true;showToast('MISSION LOST · Restart for a new attempt, or Restore your save.','#dc8e71');return;}
      for(const actor of activePlayers()) {
        if(actor.state.hp>0)continue;
        const near=living.some(partner=>!partner.moving&&Math.hypot(partner.state.x-actor.state.x,partner.state.z-actor.state.z)<2.7);
        actor.state.reviveProgress=near?actor.state.reviveProgress+dt:0;
        if(actor.state.reviveProgress>=2.5){actor.state.hp=50;actor.state.shield=15;actor.state.invuln=2;actor.state.reviveProgress=0;showActorToast(actor,'REVIVED · stay close to your partner.');}
      }
      if(game.cellCarrier<0){const actor=living.find(a=>Math.hypot(a.state.x-game.cellX,a.state.z-game.cellZ)<2.7);if(actor){game.cellCarrier=actor.id;game.cellRecovered=true;markStage('INTERACT');Sfx.play('win');showActorToast(actor,'POWER CELL RECOVERED · return to the amber extraction platform.');}}
      const carrier=players[game.cellCarrier];
      if(carrier){game.cellX=carrier.state.x;game.cellZ=carrier.state.z;const close=Math.hypot(carrier.state.x-world.extraction.x,carrier.state.z-world.extraction.z)<world.extraction.r;
        if(close){game.beaconProgress=Math.min(100,game.beaconProgress+dt*100/3);if(game.beaconProgress>=100)completeObjective();}
        else game.beaconProgress=Math.max(0,game.beaconProgress-dt*20);
      }
    }
    function updateActor(actor,dt) {
      const s=actor.state;
      for(const k of ['fireCd','meleeCd','decoyCd','sonarCd','dashCd','surgeCd','noiseTimer','invuln'])s[k]=Math.max(0,s[k]-dt);
      actor.fireFx=Math.max(0,actor.fireFx-dt);actor.meleeFx=Math.max(0,actor.meleeFx-dt);actor.dashFx=Math.max(0,actor.dashFx-dt);
      if(s.reloadCd>0){s.reloadCd=Math.max(0,s.reloadCd-dt);if(s.reloadCd===0)s.ammo=s.magMax;}
      if(s.hp<=0){actor.moving=false;return;}
      const f=inputFrames[actor.id]||{};let forward=f.forward||0,strafe=f.strafe||0;s.yaw+=(f.turn||0)*2.1*dt;
      if(Math.hypot(s.joyX,s.joyY)>.08){strafe=s.joyX;forward=-s.joyY;}
      const moving=Math.hypot(forward,strafe)>.05;actor.moving=moving;
      if(moving&&!game.objectiveDone&&!game.failed){s.bracing=false;const len=Math.max(1,Math.hypot(forward,strafe));const speed=7.5*(game.cellCarrier===actor.id ? 0.88 : 1);
        moveBody(s,(-Math.sin(s.yaw)*forward+Math.cos(s.yaw)*strafe)/len*speed*dt,(-Math.cos(s.yaw)*forward-Math.sin(s.yaw)*strafe)/len*speed*dt);markStage('MOVE');}
      if(s.bracing){s.shield=Math.max(0,s.shield-dt*6);if(s.shield===0)s.bracing=false;}
      else if(s.noiseTimer===0&&!game.failed)s.shield=Math.min(100,s.shield+dt*3);
      actor.lockRing.visible=s.bracing;
      if(s.sonarWave>0){s.sonarWave+=dt*32;actor.sonarRing.scale.setScalar(s.sonarWave);actor.sonarRing.material.opacity=Math.max(0,.8*(1-s.sonarWave/36));if(s.sonarWave>=36){s.sonarWave=0;actor.sonarRing.visible=false;}}
    }
    function updateStalker(b,dt) {
      if(!b.alive)return;b.phase+=dt;b.attackCd=Math.max(0,b.attackCd-dt);b.exposedTimer=Math.max(0,b.exposedTimer-dt);b.staggerCd=Math.max(0,b.staggerCd-dt);
      if(b.staggerCd>0){b.mode='stagger';return;}
      if(b.mode==='stagger')b.mode='recover';
      const living=activePlayers().filter(a=>a.state.hp>0);if(!living.length)return;
      const nearest=living.reduce((n,a)=>Math.hypot(a.state.x-b.x,a.state.z-b.z)<Math.hypot(n.state.x-b.x,n.state.z-b.z)?a:n);
      const nearestD=Math.hypot(nearest.state.x-b.x,nearest.state.z-b.z);
      let lure=null,lureD=25;for(const d of decoys){const distance=Math.hypot(d.x-b.x,d.z-b.z);if(distance<lureD){lure=d;lureD=distance;}}
      const noisy=living.filter(a=>a.state.noiseTimer>0&&Math.hypot(a.state.x-b.x,a.state.z-b.z)<28);
      const target=lure||(noisy.length?noisy.reduce((n,a)=>Math.hypot(a.state.x-b.x,a.state.z-b.z)<Math.hypot(n.state.x-b.x,n.state.z-b.z)?a:n).state:nearestD<12?nearest.state:null);
      if(b.mode==='telegraph') {
        b.windup=Math.max(0,b.windup-dt);
        if(b.windup===0){b.mode='charge';b.chargeTime=.65;b.chargeHit=false;}
      } else if(b.mode==='charge') {
        const vx=-Math.sin(b.yaw)*13*dt,vz=-Math.cos(b.yaw)*13*dt;moveBody(b,vx,vz,.8);b.chargeTime=Math.max(0,b.chargeTime-dt);
        if(!b.chargeHit){const victim=living.find(a=>Math.hypot(a.state.x-b.x,a.state.z-b.z)<2.1&&!lineBlocked(b.x,b.z,a.state.x,a.state.z));if(victim){hurtActor(victim,24,b);b.chargeHit=true;}}
        if(b.chargeTime===0){b.mode='recover';b.attackCd=2.4;}
      } else {
        if(target){b.targetX=target.x;b.targetZ=target.z;b.mode='investigate';}
        const dx=b.targetX-b.x,dz=b.targetZ-b.z,d=Math.hypot(dx,dz);
        if(target&&d<6.5&&!lure&&b.attackCd===0){b.mode='telegraph';b.windup=.8;b.yaw=Math.atan2(-dx,-dz);Sfx.play('danger');}
        else if(target&&d>1.5){b.yaw=Math.atan2(-dx,-dz);moveBody(b,dx/d*2.9*dt,dz/d*2.9*dt,.8);}
        else if(!target){b.mode='patrol';const vx=Math.cos(b.phase*.35)*.6*dt,vz=Math.sin(b.phase*.35)*.6*dt;moveBody(b,vx,vz,.8);b.yaw=Math.atan2(-vx,-vz);}
        if(lure&&lureD<1.6)lure.ttl=Math.max(0,lure.ttl-dt*.4);
      }
    }
    function updateEffects(dt) {
      for(let i=ripples.length-1;i>=0;i--){const r=ripples[i];r.r+=dt*12;r.opacity-=dt*1.2;r.mesh.scale.setScalar(r.r);r.mesh.material.opacity=Math.max(0,r.opacity);if(r.opacity<=0||r.r>=r.maxR){disposeVisual(r.mesh);ripples.splice(i,1);}}
      for(let i=tracers.length-1;i>=0;i--){tracers[i].ttl-=dt;if(tracers[i].ttl<=0){disposeVisual(tracers[i].mesh);tracers.splice(i,1);}}
      for(let i=decoys.length-1;i>=0;i--){const b=decoys[i];b.ttl-=dt;b.pulse+=dt;b.mesh.rotation.y+=dt*.4;if(b.pulse>1.2){b.pulse=0;spawnPulse(b.x,b.z,3,0x9bd3c6);}if(b.ttl<=0){disposeVisual(b.mesh);decoys.splice(i,1);}}
    }
    function syncVisuals() {
      activePlayers().forEach(a=>{const s=a.state;a.group.position.set(s.x,0,s.z);a.group.rotation.y=s.yaw;a.operator.rotation.z=s.hp<=0?Math.PI/2:0;
        DeadRingerWorld.animateHunter(a.operator,{moving:a.moving&&s.hp>0,time:game.elapsed,brace:s.bracing,fire:a.fireFx,melee:a.meleeFx,dash:a.dashFx});a.lockRing.visible=s.bracing&&s.hp>0;});
      rivalBots.forEach(b=>{b.group.visible=b.alive;b.group.position.set(b.x,0,b.z);b.group.rotation.y=b.yaw;DeadRingerWorld.animateStalker(b.group,{time:b.phase,moving:b.mode==='investigate'||b.mode==='charge'||b.mode==='patrol',mode:b.mode,exposed:b.exposedTimer>0});});
      if(world.powerCell){const a=players[game.cellCarrier];world.powerCell.visible=!game.objectiveDone;world.powerCell.position.set(game.cellX,a?2.65:1.1+Math.sin(game.elapsed*2)*.12,game.cellZ);world.powerCell.rotation.y=game.elapsed*.7;}
      if(world.extractionRing){world.extractionRing.material.opacity=game.cellRecovered?.65+Math.sin(game.elapsed*3)*.15:.18;}
    }
    let lastTs=performance.now(),lastHUD=0;let stopControls=()=>{};
    const playing=()=>!document.hidden&&!document.getElementById('view-play').classList.contains('hidden');
    function tick(now) {
      pollPlayerInputs();
      if(!playing()||busy||controlsOpen()||controllerDisconnected()){lastTs=now;animId=requestAnimationFrame(tick);return;}
      const dt=Math.min(.05,Math.max(0,(now-lastTs)/1000));lastTs=now;
      if(!game.failed&&!game.objectiveDone){game.elapsed+=dt;activePlayers().forEach(a=>updateActor(a,dt));rivalBots.forEach(b=>updateStalker(b,dt));updateMission(dt);
        game.collapseRadius=Math.max(18,game.collapseRadius-dt*.08);
        activePlayers().forEach(a=>{if(a.state.hp>0&&Math.hypot(a.state.x,a.state.z)>game.collapseRadius){a.state.hp=Math.max(0,a.state.hp-dt*5);if(a.state.hp===0){a.state.bracing=false;dropCell(a);}}});
      }
      updateEffects(dt);world.ambientUpdate?.(game.elapsed,dt);syncVisuals();
      if(now-lastHUD>90){activePlayers().forEach(updatePlayerHUD);drawRadar();lastHUD=now;}
      renderPlayerViews();animId=requestAnimationFrame(tick);
    }
    function updatePlayerHUD(actor) {
      const s=actor.state,el=id=>document.getElementById((actor.id?'p2-':'')+id);
      if(!el('hud-hp-val'))return;
      el('hud-hp-val').textContent=Math.round(s.hp);el('hud-hp-bar').style.width=s.hp+'%';el('hud-shd-val').textContent=Math.round(s.shield);el('hud-shd-bar').style.width=s.shield+'%';
      el('hud-ring-timer').textContent='SAFE ZONE '+Math.round(game.collapseRadius)+'m';
      el('hud-weapon-txt').textContent=s.reloadCd>0?'RELOADING '+s.reloadCd.toFixed(1)+'s':'HARPOON '+s.ammo+'/'+s.magMax;
      el('hud-kills-txt').textContent='STALKERS '+game.kills+'/4';
      el('hud-beacon-txt').textContent=game.objectiveDone?'EXTRACTED':game.cellCarrier<0?(game.cellRecovered?'RECOVER DROPPED CELL':'RECOVER CELL'):'EXTRACT '+Math.round(game.beaconProgress)+'%';
      el('hud-form-badge').textContent=s.hp<=0?'DOWN · '+Math.round(s.reviveProgress/2.5*100)+'% REVIVE':(actor.id?'SCOUT':'HEAVY')+(s.bracing?' · BRACED':s.noiseTimer>0?' · SOUND DETECTED':' · SUIT ONLINE');
      const prompt=el('scan-prompt');prompt.classList.remove('hidden');
      if(game.objectiveDone)prompt.textContent='POWER CELL SECURED';
      else if(game.failed)prompt.textContent='MISSION LOST · RESTART / RESTORE';
      else if(game.cellCarrier===actor.id)prompt.textContent='RETURN TO EXTRACTION · '+Math.round(Math.hypot(s.x-world.extraction.x,s.z-world.extraction.z))+'m';
      else if(game.cellCarrier>=0)prompt.textContent='PROTECT YOUR PARTNER';
      else prompt.textContent='RELAY CELL · '+Math.round(Math.hypot(s.x-game.cellX,s.z-game.cellZ))+'m';
      const owner=controlPlayer();if(owner?.id===actor.id){document.getElementById('lbl-morph-sub').textContent=s.surgeCd>0?s.surgeCd.toFixed(1)+'s':'20 pressure';document.getElementById('lbl-lock-sub').textContent=s.bracing?'Guard raised':'Front defence';
        for(const [id,key] of [['cd-decoy','decoyCd'],['cd-sonar','sonarCd'],['cd-dash','dashCd']])document.getElementById(id).textContent=s[key]>0?s[key].toFixed(1)+'s':'READY';document.getElementById('cd-reload').textContent=s.ammo+'/'+s.magMax;}
    }
    function drawRadar() {
      const c=document.getElementById('radar-canvas');if(!c)return;const ctx=c.getContext('2d'),sc=1.55;
      ctx.fillStyle='#091c24';ctx.fillRect(0,0,128,128);ctx.strokeStyle='#32484d';ctx.lineWidth=1;
      for(let i=16;i<128;i+=24){ctx.beginPath();ctx.moveTo(i,0);ctx.lineTo(i,128);ctx.moveTo(0,i);ctx.lineTo(128,i);ctx.stroke();}
      const dot=(x,z,r,color)=>{ctx.fillStyle=color;ctx.beginPath();ctx.arc(64+x*sc,64+z*sc,r,0,Math.PI*2);ctx.fill();};
      dot(world.extraction.x,world.extraction.z,4,'#b2d9c6');if(!game.objectiveDone)dot(game.cellX,game.cellZ,3,'#e7b96f');
      rivalBots.forEach(b=>{if(b.alive&&(b.exposedTimer>0||activePlayers().some(a=>Math.hypot(a.state.x-b.x,a.state.z-b.z)<10)))dot(b.x,b.z,2.5,b.mode==='telegraph'?'#ffe1a0':'#df8d78');});
      decoys.forEach(b=>dot(b.x,b.z,2,'#91d6cd'));activePlayers().forEach(a=>dot(a.state.x,a.state.z,3,a.id?'#7bc9c6':'#eee0c3'));
    }
    function renderPlayerViews() {
      renderer.setScissorTest(coopEnabled);
      for(const actor of activePlayers()){
        const s=actor.state,c=actor.camera,view=actor.view;if(!view)continue;
        const distance=coopEnabled?8:7.5;
        c.position.set(s.x+Math.sin(s.yaw)*distance,4.7,s.z+Math.cos(s.yaw)*distance);
        c.lookAt(s.x-Math.sin(s.yaw)*4,1.25,s.z-Math.cos(s.yaw)*4);
        renderer.setViewport(view.x,view.y,view.width,view.height);renderer.setScissor(view.x,view.y,view.width,view.height);renderer.render(scene,c);
      }
    }

    // Versioned hunter saves. Incompatible legacy slots remain byte-for-byte untouched.
    const SAVE_KEY='dead_ringer_abyssal_hunters_solo_v1';
    const COOP_SAVE_KEY='dead_ringer_abyssal_hunters_together_v1';
    const LEGACY_SAVE_KEYS=['dead_ringer_hadal_slice01_save_v3','dead_ringer_hadal_together_save_v1'];
    const RESTART_KEY=SAVE_KEY+'_restarted';
    const saves={SOLO:{memory:null,memoryOnly:false,restarted:''},TOGETHER:{memory:null,memoryOnly:false,restarted:''}};
    for(const mode of ['SOLO','TOGETHER'])try{saves[mode].restarted=sessionStorage.getItem((mode==='SOLO'?SAVE_KEY:COOP_SAVE_KEY)+'_restarted')||'';}catch(_){}
    async function fingerprint(payload) {
      const value=JSON.stringify(payload);
      if(globalThis.crypto?.subtle){const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value));return Array.from(new Uint8Array(digest),v=>v.toString(16).padStart(2,'0')).join('');}
      let hash=2166136261;for(let i=0;i<value.length;i++)hash=Math.imul(hash^value.charCodeAt(i),16777619);return 'fnv1a-'+(hash>>>0).toString(16);
    }
    const exactFields=(o,fields)=>!!o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===fields.length&&fields.every(k=>Object.prototype.hasOwnProperty.call(o,k));
    const numberIn=(v,lo,hi)=>typeof v==='number'&&Number.isFinite(v)&&v>=lo&&v<=hi;
    const coord=o=>o&&numberIn(o.x,-30,30)&&numberIn(o.z,-32,24);
    function validActor(s) {
      return exactFields(s,actorFields)&&coord(s)&&actorFields.every(k=>typeof s[k]===typeof ACTOR_DEFAULTS[k]&&(typeof s[k]!=='number'||Number.isFinite(s[k])))&&
        numberIn(s.hp,0,100)&&numberIn(s.shield,0,100)&&s.magMax===28&&Number.isInteger(s.ammo)&&numberIn(s.ammo,0,28)&&
        actorFields.filter(k=>k.endsWith('Cd')||['noiseTimer','invuln','reviveProgress'].includes(k)).every(k=>numberIn(s[k],0,120))&&(!s.bracing||s.hp>0);
    }
    function validSnapshot(p,mode=p?.mode) {
      if(!exactFields(p,['art','mode','world','players','ledger','bots','decoys'])||p.art!=='ABYSSAL_HUNTERS'||!['SOLO','TOGETHER'].includes(mode)||p.mode!==mode)return false;
      const w=p.world,count=mode==='TOGETHER'?2:1;
      if(!exactFields(w,WORLD_FIELDS)||!WORLD_FIELDS.every(k=>typeof w[k]===typeof WORLD_DEFAULTS[k]&&(typeof w[k]!=='number'||Number.isFinite(w[k]))))return false;
      if(!numberIn(w.collapseRadius,18,52)||!numberIn(w.beaconProgress,0,100)||!Number.isInteger(w.kills)||!numberIn(w.kills,0,4)||!Number.isInteger(w.cellCarrier)||!numberIn(w.cellCarrier,-1,count-1)||!numberIn(w.cellX,-30,30)||!numberIn(w.cellZ,-32,24)||!numberIn(w.elapsed,0,100000000))return false;
      if((w.cellCarrier>=0&&!w.cellRecovered)||(w.objectiveDone&&(!w.cellRecovered||w.beaconProgress!==100))||(w.failed&&w.objectiveDone))return false;
      if(!Array.isArray(p.players)||p.players.length!==count||!p.players.every(validActor))return false;
      if(w.cellCarrier>=0&&p.players[w.cellCarrier].hp<=0)return false;
      if(!exactFields(p.ledger,SLICE_STAGES.map(s=>s.id))||!Object.values(p.ledger).every(v=>typeof v==='boolean')||p.ledger.COMPLETE_OBJECTIVE!==w.objectiveDone)return false;
      if(!Array.isArray(p.bots)||p.bots.length!==4||!p.bots.every(b=>exactFields(b,botFields)&&coord(b)&&botFields.every(k=>['alive','chargeHit'].includes(k)?typeof b[k]==='boolean':k==='mode'?['patrol','investigate','telegraph','charge','stagger','recover'].includes(b[k]):Number.isFinite(b[k]))&&numberIn(b.hp,0,100)&&b.alive===(b.hp>0)&&['attackCd','staggerCd','exposedTimer','windup','chargeTime'].every(k=>numberIn(b[k],0,120))))return false;
      if(w.kills!==p.bots.filter(b=>!b.alive).length)return false;
      return Array.isArray(p.decoys)&&p.decoys.length<=count*2&&p.decoys.every(d=>exactFields(d,['owner','x','z','ttl'])&&Number.isInteger(d.owner)&&numberIn(d.owner,0,count-1)&&coord(d)&&numberIn(d.ttl,.000001,12))&&p.players.every((_,id)=>p.decoys.filter(d=>d.owner===id).length<=2);
    }
    function validTogetherSnapshot(p){return validSnapshot(p,'TOGETHER');}
    function saveMode(){return coopEnabled?'TOGETHER':'SOLO';}
    function keyFor(mode){return mode==='TOGETHER'?COOP_SAVE_KEY:SAVE_KEY;}
    function readSave(mode=saveMode()) {
      const slot=saves[mode];if(slot.memoryOnly)return slot.memory;
      try{const raw=localStorage.getItem(keyFor(mode));if(raw)return JSON.parse(raw);}catch(error){if(error instanceof SyntaxError)return null;}
      return slot.memory;
    }
    const readTogetherSave=()=>readSave('TOGETHER');
    function setRestartStamp(mode,stamp){saves[mode].restarted=stamp;try{sessionStorage.setItem(keyFor(mode)+'_restarted',stamp);}catch(_){}}
    function resetWorld() {
      stopControls();for(const list of [decoys,tracers,ripples,blasts]){list.forEach(e=>disposeVisual(e.mesh));list.length=0;}
      Object.assign(game,WORLD_DEFAULTS);
      players.forEach(a=>{Object.assign(a.state,ACTOR_DEFAULTS,{x:a.id?3.5:0,y:0,keys:{},joyX:0,joyY:0,sonarWave:0});a.operator.visible=true;a.operator.rotation.z=0;a.lockRing.visible=false;a.sonarRing.visible=false;a.moving=false;a.fireFx=a.meleeFx=a.dashFx=0;});
      spawnRivalBots();for(const s of SLICE_STAGES)sliceLedger[s.id]=['START_GAME','ENTER_LEVEL'].includes(s.id);syncVisuals();
    }
    async function saveSliceState() {
      if(busy)return;busy=true;const mode=saveMode(),slot=saves[mode];
      try{const payload={art:'ABYSSAL_HUNTERS',mode,world:pick(game,WORLD_FIELDS),players:activePlayers().map(a=>pick(a.state,actorFields)),ledger:{...sliceLedger,SAVE:true,RESTART:false,RESTORE_PROGRESS:false},bots:rivalBots.map(b=>pick(b,botFields)),decoys:decoys.map(d=>pick(d,['owner','x','z','ttl']))};
        if(!validSnapshot(payload,mode))throw Error('Invalid state');const envelope={schema_version:1,digest:await fingerprint(payload),payload};
        // Do not replace the last good memory or storage snapshot until validation and hashing succeed.
        slot.memory=envelope;slot.memoryOnly=true;try{localStorage.setItem(keyFor(mode),JSON.stringify(envelope));slot.memoryOnly=false;}catch(_){}
        setRestartStamp(mode,'');Object.assign(sliceLedger,payload.ledger);renderSliceStrip();
        showToast(slot.memoryOnly?'Session save only. Keep this page open to restore.':(coopEnabled?'Together progress saved for both hunters.':'Progress saved on this device.'));
      }catch(_){showToast('Save failed. Your last snapshot is unchanged.','#dc8e71');}finally{busy=false;}
    }
    function restartSliceState() {
      if(busy)return;const mode=saveMode(),env=readSave(mode);setRestartStamp(mode,typeof env?.digest==='string'?env.digest:'');resetWorld();sliceLedger.RESTART=!!saves[mode].restarted;renderSliceStrip();showToast('New mission. Recover the relay cell, then return to extraction.');
    }
    async function restoreSliceState() {
      if(busy)return;busy=true;const mode=saveMode();
      try{const env=readSave(mode);if(!env){showToast('No readable save in this slot. Save before restarting.','#dc8e71');return;}
        if(!exactFields(env,['schema_version','digest','payload'])||env.schema_version!==1||typeof env.digest!=='string'||!validSnapshot(env.payload,mode)){showToast('Invalid save. Your current mission is unchanged.','#dc8e71');return;}
        let digest;try{digest=await fingerprint(env.payload);}catch(_){showToast('Could not verify this save. Your current mission is unchanged. Try Restore again.','#dc8e71');return;}
        if(digest!==env.digest){showToast('Invalid save. Your current mission is unchanged.','#dc8e71');return;}
        const p=env.payload;resetWorld();Object.assign(game,pick(p.world,WORLD_FIELDS));p.players.forEach((s,id)=>Object.assign(players[id].state,pick(s,actorFields)));
        rivalBots.forEach((b,i)=>Object.assign(b,pick(p.bots[i],botFields)));
        p.decoys.forEach(d=>{const mesh=DeadRingerWorld.createEchoBeacon();mesh.position.set(d.x,0,d.z);scene.add(mesh);decoys.push({...d,pulse:0,mesh});});
        Object.assign(sliceLedger,p.ledger);sliceLedger.RESTART=saves[mode].restarted===env.digest;sliceLedger.RESTORE_PROGRESS=sliceLedger.RESTART;renderSliceStrip();syncVisuals();Sfx.play('win');
        showToast((coopEnabled?'Together restored. Both hunters':'Progress restored. Your hunter')+' and the mission are back.');
      }finally{busy=false;}
    }
    const saveTogetherState=()=>saveSliceState(),restartTogetherState=()=>restartSliceState(),restoreTogetherState=()=>restoreSliceState();
    function setTogetherMode(enabled) {
      if(!players.length||busy||!!enabled===coopEnabled)return;stopControls();
      if(!enabled)dropCell(players[1]);coopEnabled=!!enabled;players[1].joined=coopEnabled;players[1].group.visible=coopEnabled;
      if(!coopEnabled){players[1].sonarRing.visible=false;players[1].state.sonarWave=0;for(let i=decoys.length-1;i>=0;i--)if(decoys[i].owner===1){disposeVisual(decoys[i].mesh);decoys.splice(i,1);}if(inputRouter){inputRouter.release(1);if(inputRouter.snapshot().slots[0].kind==='none')inputRouter.assignKeyboard(0);}}
      else if(inputRouter?.snapshot().slots[0].kind==='keyboard')inputRouter.assignKeyboard(0);
      const wrap=document.getElementById('viewport-wrap');wrap.classList.toggle('together',coopEnabled);
      document.getElementById('btn-together').textContent=coopEnabled?'TOGETHER ON':'TOGETHER';document.getElementById('btn-together').setAttribute('aria-pressed',String(coopEnabled));
      for(const id of ['p2-hud','split-divider','p2-aim'])document.getElementById(id).hidden=!coopEnabled;
      document.getElementById('save-slot-label').textContent=coopEnabled?'Together save slot':'Solo save slot';resizeViews();refreshInputUI();
    }
    // ==================== LOCAL INPUT OWNERSHIP & SPLIT VIEWS ====================
    const controlsOpen = () => !!document.getElementById('controls-dialog')?.open;
    function controlPlayer() { const owner=inputRouter?.snapshot().keyboardOwner; return owner === 0 || owner === 1 ? (players[owner]?.joined ? players[owner] : null) : null; }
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
      renderer.domElement.style.width='100%'; renderer.domElement.style.height='100%';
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
      const owner=state.keyboardOwner;
      const cluster=document.querySelector('.controls');if(cluster)cluster.hidden=owner===null||!players[owner]?.joined;
      const names={morph:'Pressure Surge',anchor:'Brace',clone:'Echo Beacon',fire:'Harpoon',melee:'Blade',sonar:'Sonar',dash:'Jet-dash',reload:'Reload'};
      const ids={morph:'act-morph',anchor:'act-lock',clone:'act-decoy',fire:'act-fire',melee:'act-melee',sonar:'act-sonar',dash:'act-dash',reload:'act-reload'};
      if(owner!==null) for(const [action,id] of Object.entries(ids)){const hint=document.querySelector('#'+id+' .key');if(hint)hint.textContent='['+String(state.bindings.keys[owner][action]).replace(/^Key|^Digit/,'').replace('ShiftLeft','Shift')+'] ';}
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
        element.textContent = `${names[command]||command}: ${code.replace(/^Key|^Digit/, '')}${command in buttons ? ' · button ' + buttons[command] : ''}`;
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
        scene.fog.density = tier === 'HORIZON_ULTRA' ? 0.014 : 0.017;
        showToast(`Applied HORIZON Graphics Tier: ${tier}`, '#00efc7');
      });

      document.getElementById('btn-audio-toggle').addEventListener('click', (e) => {
        if (Sfx.unavailable) {
          Sfx.unavailable = false;
          Sfx.muted = false;
          Sfx.ensure();
          Sfx.play('sonar');
        } else {
          Sfx.muted = !Sfx.muted;
          if (!Sfx.muted) Sfx.ensure();
        }
        if (!Sfx.unavailable) {
          e.currentTarget.textContent = Sfx.muted ? 'MUTED' : 'SFX ON';
          e.currentTarget.dataset.audioState = Sfx.muted ? 'muted' : 'ready';
          e.currentTarget.title = 'Toggle game sound';
        }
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
          setTimeout(() => { status.textContent = 'ABYSSAL HUNTERS · FIELD GUIDE'; }, 1800);
        };
        const failed = () => { status.textContent = 'Copy failed. Select the guide text and copy it manually.'; };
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
        if (event.code==='Escape' && renderer && playing() && !controlsOpen()) {
          stopControls(); refreshInputUI(); document.getElementById('controls-dialog').showModal();
          event.preventDefault(); return;
        }
        if (!renderer || !inputRouter || !playing() || busy || controlsOpen() || controllerDisconnected() ||
            ['INPUT', 'SELECT', 'TEXTAREA'].includes(event.target?.tagName)) return;
        if (['BUTTON','A'].includes(event.target?.tagName) && ['Space','Enter'].includes(event.code)) return;
        const input = inputRouter.keyDown(event.code, { repeat: event.repeat });
        if (input.handled) event.preventDefault();
        if (input.action) performAction(players[input.player], input.action);
      });
      window.addEventListener('keyup', event => { inputRouter?.keyUp(event.code); });

      const canvas = document.getElementById('three-canvas');
      let dragging = false, startX = 0, lastX = 0, moved = false, dragId=null, joyId=null, dragPlayer=null, joyPlayer=null;
      if (!canvas || !renderer) return;
      canvas.tabIndex=0;
      canvas.setAttribute('aria-label','Abyssal Hunters game view. WASD to move, arrows to turn. Escape opens controls.');
      canvas.addEventListener('pointerdown', (e) => {
        Sfx.ensure();
        if (dragging || !controlPlayer() || !playing() || controlsOpen() || busy || controllerDisconnected()) return;
        dragPlayer=controlPlayer();
        canvas.focus({preventScroll:true});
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
        if (dragPlayer && playing() && !controlsOpen() && !busy && !controllerDisconnected()) dragPlayer.state.yaw -= dx * 0.0075;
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
        if(joyActive || !controlPlayer() || !playing() || controlsOpen() || busy || controllerDisconnected()) return;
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
      showToast('Recover the relay power cell. Return to extraction. Sound attracts the creatures.','#00efc7');
    }

    window.onload = () => {

      renderSliceStrip();
      populateStaticPanels();
      try { initThreeSlice(); } catch (error) {
        try { renderer?.dispose(); } catch (_) {}
        renderer=null;
        const wrap=document.getElementById('viewport-wrap');
        wrap.textContent='3D graphics could not start. Use a WebGL-enabled browser with hardware acceleration on, then reload. Your saved progress is unchanged.';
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

