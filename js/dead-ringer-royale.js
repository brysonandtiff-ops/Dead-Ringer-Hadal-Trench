/* HADAL ROYALE. Local browser runtime; no online service or native-engine claims. */
(function(){
  'use strict';
  const T=THREE,R=HadalRoyale,W=DeadRingerBasinWorld,K=DeadRingerWreck,G=DeadRingerGraphics,$=id=>document.getElementById(id);
  const stage=$('stage'),dialog=$('controls'),overlay=$('overlay');let canvas=$('game');
  let renderer,graphicsKind='',graphicsReason='',graphicsAcceleration='',graphicsFailed=false;
  const timing=G.meter();
  const captureURLs=new Map();
  function captureLink(id,blob,filename){
    const el=$(id),old=captureURLs.get(id);if(old)URL.revokeObjectURL(old);
    const url=URL.createObjectURL(blob);captureURLs.set(id,url);el.href=url;el.download=filename;el.hidden=false;return url;
  }
  const capture=DeadRingerCapture.create({
    onStatus(text){$('capture-status').textContent=text;$('capture-video').textContent=capture.isRecording()?'STOP RECORDING':'RECORD 30s';},
    onResult(result){
      const receipt={...result.meta,bytes:result.blob.size,capturedAt:new Date().toISOString(),engine:'Three.js r'+THREE.REVISION};
      const ext=result.kind==='image'?'png':result.blob.type.includes('mp4')?'mp4':'webm';
      if(result.kind==='image')captureLink('capture-image-link',result.blob,'hadal-screenshot.png');
      else{const url=captureLink('capture-video-link',result.blob,'hadal-recording.'+ext);$('capture-preview').src=url;$('capture-preview').hidden=false;}
      captureLink(result.kind==='image'?'capture-image-receipt':'capture-video-receipt',new Blob([JSON.stringify(receipt,null,2)+'\n'],{type:'application/json'}),'hadal-'+result.kind+'-receipt.json');
    }
  });
  $('capture-png').onclick=()=>{capture.snapshot();if(active())canvas.focus({preventScroll:true});};
  $('capture-video').onclick=()=>{if(capture.isRecording())capture.stop();else capture.start();if(active())canvas.focus({preventScroll:true});};

  function configureRenderer(r){r.outputEncoding=T.sRGBEncoding;r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=1.35;r.setScissorTest(true);}
  function fatalGraphics(){
    graphicsFailed=true;$('panel-title').textContent='GRAPHICS UNAVAILABLE';$('panel-text').textContent='Neither rendering path could continue. Reload this game in a supported browser.';overlay.hidden=false;$('lobby').hidden=true;
    $('start').disabled=true;for(const el of document.querySelectorAll('#lobby select,#overlay-settings,#settings,#pause,#touch button,#retry-webgl'))el.disabled=true;
  }
  function describeGraphics(){
    $('renderer-note').hidden=!renderer.isCpuRenderer;
    $('renderer-note').textContent='CPU 3D COMPATIBILITY MODE · '+graphicsReason+' · reduced material detail and effects';
    $('quality').disabled=renderer.isCpuRenderer;
    if(renderer.isCpuRenderer)$('quality').value='FOLD_SAFE';
  }
  const initial=G.attemptWebGL(T,canvas);
  if(initial.ok){renderer=initial.renderer;graphicsKind=initial.kind;graphicsReason=initial.reason;}
  else{
    try{const replacement=canvas.cloneNode(false);renderer=DeadRingerCpuRenderer.create(T,replacement);canvas.replaceWith(replacement);canvas=replacement;graphicsKind='CPU 3D';graphicsReason=initial.reason;}
    catch(_){fatalGraphics();return;}
  }
  graphicsAcceleration=G.accelerationStatus(renderer);
  configureRenderer(renderer);describeGraphics();
  const scene=new T.Scene();scene.background=new T.Color(0x04070d);scene.fog=new T.FogExp2(0x081721,.009);
  scene.add(new T.HemisphereLight(0xa3dfeb,0x35404b,2.0));
  const sun=new T.DirectionalLight(0xc5e9ff,1.6);sun.position.set(-24,35,18);scene.add(sun);
  const fill=new T.DirectionalLight(0x00efc7,.55);fill.position.set(35,14,-15);scene.add(fill);
  let state=R.create(),world=null,worldTier='',worldKind='',mode='lobby',paused=false,renderW=0,renderH=0,raf=0,last=0,accumulator=0,hudAt=-1,lobbySeed=42;
  const cameras=[0,1].map(()=>new T.PerspectiveCamera(68,1,.1,330));
  const art=DeadRingerRoyaleArt.create(T);
  const actors=state.players.map((p,i)=>{
    const group=new T.Group(),hunter=DeadRingerWorld.createHunter(i%2);group.userData.groundShadow={x:.64,z:.56,shape:'ellipse',strength:.34};group.add(hunter);scene.add(group);
    const mark=new T.Mesh(new T.TorusGeometry(.8,.025,6,24),new T.MeshBasicMaterial({color:0xa855f7,transparent:true,opacity:.85,depthWrite:false}));mark.rotation.x=-Math.PI/2;mark.position.y=.08;group.add(mark);
    return {group,hunter,rig:art.dress(hunter,i),mark,prop:null,type:null};
  });
  const objects=new T.Group(),decoyGroup=new T.Group(),salvageGroup=new T.Group();scene.add(objects,decoyGroup,salvageGroup);const decoys=new Map();
  // Static flat glyphs reuse one geometry/material per kind. They are UI
  // markers in world space, not new 3D assets, props, hitboxes or animations.
  const salvageGlyphs=new Map();
  const glyphLines={
    repair:[[-.36,0,.36,0],[0,-.36,0,.36]],
    shield:[[-.36,.29,0,.4],[0,.4,.36,.29],[.36,.29,.28,-.13],[.28,-.13,0,-.4],[0,-.4,-.28,-.13],[-.28,-.13,-.36,.29]],
    pressure:[[-.32,-.3,0,.38],[0,.38,.32,-.3],[.32,-.3,-.32,-.3]],
    regulator:[[-.32,-.17,0,.08],[0,.08,.32,-.17],[-.32,.10,0,.35],[0,.35,.32,.10]]
  };
  function makeSalvageMarker(item){
    if(!salvageGlyphs.has(item.type)){
      const vertices=glyphLines[item.type].flatMap(([x,y,u,v])=>[x,y,0,u,v,0]);
      const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
      g.computeBoundingSphere();
      const m=new T.LineBasicMaterial({color:R.salvageKinds[item.type].color,transparent:true,opacity:.96,depthWrite:false});
      salvageGlyphs.set(item.type,{g,m});
    }
    const {g,m}=salvageGlyphs.get(item.type),o=new T.LineSegments(g,m);
    o.position.set(item.x,item.y+.72,item.z);o.userData.salvageId=item.id;o.userData.strokeWidth=2.3;
    return o;
  }
  const tracers=Array.from({length:32},()=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(6),3));const l=new T.Line(g,new T.LineBasicMaterial({color:0x9ef6ff,transparent:true,opacity:.9,depthWrite:false}));l.userData.strokeWidth=1.4;l.frustumCulled=false;l.visible=false;scene.add(l);return l;});
  const rippleGeo=new T.TorusGeometry(1,.018,6,40);
  const ripples=Array.from({length:32},()=>{const o=new T.Mesh(rippleGeo,new T.MeshBasicMaterial({color:0x00d6ff,transparent:true,opacity:0,depthWrite:false}));o.rotation.x=-Math.PI/2;o.visible=false;scene.add(o);return o;});
  const pending=[new Set(),new Set()],look=[0,0],stick={x:0,y:0,id:null},firePointers=new Set();
  let storage=null;try{const ls=window.localStorage;storage={getItem:k=>ls.getItem('hadal_royale_'+k),setItem:(k,v)=>ls.setItem('hadal_royale_'+k,v)};}catch(_){}
  const router=DeadRingerInput.create({storage,onDisconnect(i){if(i<state.humans&&mode==='match'){paused=true;clear();}},onMenu(i){if(i<state.humans&&mode==='match')togglePause();}});
  router.assignKeyboard(0);
  function clearLocal(){pending.forEach(a=>a.clear());look.fill(0);stick.x=stick.y=0;stick.id=null;firePointers.clear();$('stick-knob').style.transform='none';drag=null;}
  function clear(){router.clear();clearLocal();}
  const choice=()=>[2,4,6,8,10].includes(+$('mode').value)?2:1;
  const wreckChoice=()=>[3,4,9,10].includes(+$('mode').value);
  const wreckCombatChoice=()=>[5,6,7,8].includes(+$('mode').value);
  const highChoice=()=>[7,8,9,10].includes(+$('mode').value);
  const highActive=()=>!!(state.highGroundTraining||state.arena?.highGround);
  const worldType=()=>state.training?(highActive()?'wreck-high-preview':'wreck'):state.arena?.id||'royale';
  function ready(count){return router.snapshot().slots.slice(0,count).every(s=>s.kind==='keyboard'||s.kind==='gamepad'&&s.connected&&!s.needsConfirmation&&s.neutralReady);}
  function clearWorldObjects(){hudCache.fill('');objects.clear();decoyGroup.clear();salvageGroup.clear();decoys.clear();for(const a of actors){if(a.prop)a.group.remove(a.prop);a.prop=null;a.type=null;}}
  function createWorld(tier){
    clearWorldObjects();if(world)world.dispose();worldKind=worldType();
    world=worldKind==='royale'?W.build(T,scene,{tier,rules:R}):K.build(T,scene,W.tiers[tier]||W.tiers.FOLD_SAFE,{competitive:!!state.arena,highGround:highActive(),visualPass:highActive(),cinematicPass:highActive(),depthPass:highActive()&&$('world-visuals').value==='depth',architecturePass:highActive()&&$('world-visuals').value==='depth',basaltPass:highActive()&&$('world-visuals').value==='depth',wetLightPass:highActive()&&$('world-visuals').value==='depth'});
    K.applyCinematicAtmosphere(scene,world.cinematicPass===true,world.depthPass===true);
    if(state.arena){const kit=W.build(T,scene,{tier,rules:R,propsOnly:true}),dispose=world.dispose;world.prop=kit.prop;world.dispose=()=>{dispose();kit.dispose();};}
    worldTier=tier;
    DeadRingerEnvironmentQuality.apply(T,renderer,sun,tier,fill);
    renderer.setPixelRatio(renderer.isCpuRenderer?Math.min(devicePixelRatio||1,.8):Math.min(devicePixelRatio||1,world.config.pixel));renderW=renderH=0;buildObjects();
  }
  function buildObjects(){objects.clear();salvageGroup.clear();for(const q of state.objects){const o=world.prop(q.type);o.position.set(q.x,q.y||0,q.z);objects.add(o);}
    for(const item of state.salvage||[])salvageGroup.add(makeSalvageMarker(item));}
  // The actual canvas width is the shared breakpoint for view overlays,
  // render viewports and the existing pointer ownership calculation.
  function viewMode(){
    const split=state.humans===2&&mode==='match';
    stage.classList.toggle('split',split);stage.classList.toggle('split-stacked',split&&stage.clientWidth<=700);
    $('view1').hidden=!split;
  }
  function panel(){
    if(graphicsFailed)return;
    overlay.hidden=mode==='match'&&!paused&&!dialog.open;
    document.body.dataset.playState=overlay.hidden?'active':'overlay';
    document.body.dataset.screen=mode;document.body.dataset.training=String(!!state.training);document.body.dataset.arena=state.arena?.id||'';document.body.dataset.highGround=String(highActive());document.body.dataset.tactical=String(!!state.tactical);document.body.dataset.tacticalProfile=state.tacticalProfile||'';document.body.dataset.salvage=String(!!state.salvage);document.body.dataset.weaponFeedback=String(!!state.weaponFeedback);document.body.dataset.depthPass=String(world?.depthPass===true);
    if(overlay.hidden)return;
    $('lobby').hidden=mode!=='lobby';$('back-lobby').hidden=mode==='lobby';$('overlay-settings').hidden=false;
    const count=mode==='lobby'?choice():state.humans;
    const ok=ready(count)&&!dialog.open;
    $('input-note').textContent=ok?'Inputs ready.':'Assign connected, released controls to every local hunter.';
    $('start').disabled=mode==='result'?false:!ok;
    if(mode==='lobby'){
      $('difficulty-label').hidden=!(highChoice()&&wreckCombatChoice());
      $('salvage-label').hidden=$('difficulty-label').hidden;$('weapon-feedback-label').hidden=$('difficulty-label').hidden;$('world-visuals-label').hidden=!highChoice();
      $('panel-kicker').textContent='MARIANA CONTAINMENT BASIN';$('panel-title').textContent='LAST SIGNAL STANDING';
      $('panel-text').textContent=highChoice()?(wreckChoice()?'Practice the three height tiers: seabed, 4m mid deck and 12m catwalk. Cross the upper bridge and descend the opposite ramp. No combat.':'Fight across three height tiers: seabed, 4m mid deck and 12m catwalk. Two upper ramps, connected bridge, height-aware fire and lower-level extraction. Four seconds to reach cover. Tactical rivals spread out, seek high ground, take cover and retreat.'):wreckChoice()?'Explore three connected wreck compartments, two ramps and a four-metre deck. Animated coastal water. No combat or storm damage.':wreckCombatChoice()?'Eight divers fight across three rooms, two ramps and the upper deck. Four seconds to reach cover before combat. Horizontal aim with bounded elevation assist. Hold the lower-level extraction ring or survive.':'Eight divers. A collapsing 200-metre ocean wall. Scan, morph, ambush, survive.';$('start').textContent=highChoice()?(wreckChoice()?'EXPLORE HIGH GROUND':'ENTER HIGH GROUND ROYALE'):wreckChoice()?'ENTER WRECK PREVIEW':wreckCombatChoice()?'ENTER WRECK ROYALE':'DROP INTO THE BASIN';
    }else if(mode==='result'){
      const winner=state.players.find(p=>p.id===state.winner);
      $('panel-kicker').textContent='CONTAINMENT CLOSED';$('panel-title').textContent=winner?winner.human?'HUNTER '+(winner.id+1)+' SURVIVES':'AI RIVAL SURVIVES':'SIGNAL LOST';
      $('panel-text').textContent=state.players.slice(0,state.humans).map(p=>'Hunter '+(p.id+1)+': '+p.kills+' eliminations · '+(p.alive?'survived':'eliminated')).join(' / ');
      $('start').textContent='PLAY AGAIN';$('start').disabled=!ok;
    }else{
      $('panel-kicker').textContent=state.training?'TRAVERSAL SUSPENDED':'MATCH SUSPENDED';$('panel-title').textContent=ok?(state.training?'WRECK PAUSED':'PRESSURE HOLD'):'INPUT LOST';$('panel-text').textContent=ok?'Resume when all assigned hunters are ready.':'Reconnect and release the assigned inputs before resuming.';$('start').textContent=state.training?'RESUME TRAVERSAL':'RESUME MATCH';
    }
  }
  let audio=null,lastEvent=null;
  function unlock(){try{const AC=window.AudioContext||window.webkitAudioContext;if(AC){audio=audio||new AC();if(audio.state==='suspended')audio.resume().catch(()=>{});}}catch(_){audio=null;}}
  function cue(type,gun=0){
    if(!audio||audio.state!=='running')return;
    try{const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime;
      const f=type==='FIRE'?[520,720,145][gun]:type==='SONAR'?1350:type==='BLADE'?450:type==='BREACH'?220:380;
      const profile=type==='FIRE'&&state.weaponFeedback?R.weaponFeedbackProfiles[gun]:null;
      o.type=type==='FIRE'?'triangle':'sine';
      o.frequency.setValueAtTime(profile?profile.soundStart:f,t);
      o.frequency.exponentialRampToValueAtTime(profile?profile.soundEnd:type==='SONAR'?520:75,t+(profile?profile.soundTime*.8:.15));
      g.gain.setValueAtTime(profile?profile.soundGain:.035,t);g.gain.exponentialRampToValueAtTime(.001,t+(profile?profile.soundTime:.19));
      o.connect(g);g.connect(audio.destination);o.start(t);o.stop(t+(profile?profile.soundTime+.01:.2));
    }catch(_){}
  }
  function playEvents(){const i=lastEvent?state.events.indexOf(lastEvent):-1;const next=state.events.slice(i+1).filter(e=>e.player!==null&&e.player<state.humans&&['FIRE','BLADE','SONAR','BREACH','MORPH'].includes(e.type));for(const e of next.slice(-4))cue(e.type,state.players[e.player].gun);lastEvent=state.events[state.events.length-1]||null;}
  function start(){
    if(dialog.open)return;
    if(mode==='match'){if(!ready(state.humans))return;paused=false;clearLocal();canvas.focus({preventScroll:true});panel();return;}
    const count=mode==='lobby'?choice():state.humans;if(!ready(count))return;
    unlock();const loadouts=[+$('gun0').value,+$('gun1').value];
    state=R.create({humans:count,seed:lobbySeed++,loadouts,arena:wreckCombatChoice()?(highChoice()?K.highGroundArena:K.combatArena):null,tactical:highChoice()&&wreckCombatChoice(),tacticalProfile:$('difficulty').value,salvage:$('salvage').value==='on',weaponFeedback:$('weapon-feedback').value==='on'});if(wreckChoice())K.init(state,{highGround:highChoice()});lastEvent=null;clearWorldObjects();
    if(worldTier!==$('quality').value||worldKind!==worldType()||!!world?.depthPass!==(highActive()&&$('world-visuals').value==='depth'))createWorld($('quality').value);else buildObjects();
    mode='match';paused=false;accumulator=0;hudAt=-1;clearLocal();viewMode();canvas.focus({preventScroll:true});panel();
  }
  function toLobby(){mode='lobby';paused=false;clear();state=R.create({humans:choice(),seed:lobbySeed});clearWorldObjects();if(worldKind!=='royale')createWorld($('quality').value);else buildObjects();viewMode();hudAt=-1;panel();}
  function togglePause(){if(mode!=='match'||dialog.open)return;if(paused){if(!ready(state.humans))return;paused=false;clearLocal();canvas.focus({preventScroll:true});}else{paused=true;clear();}panel();}
  $('start').onclick=start;$('back-lobby').onclick=toLobby;$('pause').onclick=togglePause;
  function settings(){if(mode==='match'){paused=true;clear();}dialog.showModal();panel();refreshControls(true);updateGraphicsReport();}
  $('settings').onclick=settings;$('overlay-settings').onclick=settings;$('close').onclick=()=>dialog.close();dialog.addEventListener('close',()=>{clearLocal();panel();});
  $('mode').onchange=()=>{const n=choice();$('gun1label').hidden=n!==2;if(n===1&&router.snapshot().keyboardOwner===1)router.assignKeyboard(0);panel();};
  $('quality').onchange=()=>{if(mode==='lobby'){createWorld($('quality').value);hudAt=-1;}};
  for(const id of ['gun0','gun1'])for(let i=0;i<R.guns.length;i++){const opt=document.createElement('option');opt.value=i;opt.textContent=R.guns[i].name;$(id).append(opt);}
  const active=()=>mode==='match'&&!paused&&!dialog.open&&ready(state.humans);
  window.addEventListener('blur',()=>{if(mode==='match'){paused=true;clear();panel();}});
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='match'){paused=true;clear();panel();}});
  window.addEventListener('keydown',e=>{
    if(!active()||['INPUT','SELECT','BUTTON','TEXTAREA','A'].includes(e.target?.tagName))return;
    const out=router.keyDown(e.code,e);if(out.handled)e.preventDefault();if(out.action&&out.player!==null&&out.player<state.humans)pending[out.player].add(out.action);
  });
  window.addEventListener('keyup',e=>router.keyUp(e.code));
  let drag=null;
  function bindCanvas(node){
  node.addEventListener('pointerdown',e=>{
    if(!active())return;
    const owner=router.snapshot().keyboardOwner;if(owner===null||owner>=state.humans)return;
    const r=node.getBoundingClientRect(),part=state.humans===1?0:stage.clientWidth<=700?Number(e.clientY-r.top>=r.height/2):Number(e.clientX-r.left>=r.width/2);
    if(owner!==part)return;drag={id:e.pointerId,x:e.clientX,owner};node.setPointerCapture(e.pointerId);e.preventDefault();
  });
  node.addEventListener('pointermove',e=>{if(drag&&drag.id===e.pointerId&&active()){look[drag.owner]+=(drag.x-e.clientX)*.005;drag.x=e.clientX;}});
  for(const ev of ['pointerup','pointercancel','lostpointercapture'])node.addEventListener(ev,e=>{if(drag?.id===e.pointerId)drag=null;});
    node.addEventListener('webglcontextlost',e=>{
      if(node!==canvas||renderer.isCpuRenderer)return;
      e.preventDefault();recoverGraphics('WebGL context lost');
    });
  }
  bindCanvas(canvas);
  function installRenderer(candidate,kind,reason){
    capture.stop('renderer changed');
    const old=renderer,oldCanvas=canvas;
    renderer=candidate.renderer;canvas=candidate.canvas;
    graphicsKind=kind;graphicsReason=reason;graphicsAcceleration=G.accelerationStatus(renderer);
    configureRenderer(renderer);oldCanvas.replaceWith(canvas);bindCanvas(canvas);
    try{old.dispose();}catch(_){}
    timing.reset();lastCpuDraw=-Infinity;renderW=renderH=0;
    describeGraphics();
    DeadRingerEnvironmentQuality.apply(T,renderer,sun,worldTier,fill);
    renderer.setPixelRatio(renderer.isCpuRenderer?Math.min(devicePixelRatio||1,.8):Math.min(devicePixelRatio||1,world.config.pixel));
  }
  function recoverGraphics(reason){
    if(graphicsFailed||renderer.isCpuRenderer)return false;
    paused=mode==='match';clear();accumulator=0;
    try{
      const replacement=canvas.cloneNode(false);
      const next={canvas:replacement,renderer:DeadRingerCpuRenderer.create(T,replacement)};
      installRenderer(next,'CPU 3D',reason);
      if(worldTier!=='FOLD_SAFE')createWorld('FOLD_SAFE');
      panel();updateGraphicsReport();return true;
    }catch(_){fatalGraphics();return false;}
  }
  function updateGraphicsReport(){
    const m=timing.summary(),fmt=x=>x===null?'Not measured':x.toFixed(1);
    const q=DeadRingerEnvironmentQuality.profile(worldTier);
    $('graphics-report').textContent=graphicsKind+' · '+graphicsReason+'\nAcceleration: '+G.accelerationLabel(graphicsAcceleration)+'\nBuffer: '+canvas.width+' × '+canvas.height+'\nRecent submissions: '+m.samples+' · median '+fmt(m.medianMs)+' ms · p95 '+fmt(m.p95Ms)+' ms\nSubmission cadence: '+fmt(m.submissionHz)+' Hz (not display FPS)\nTier: '+worldTier+' · shadow atlas '+(renderer.isCpuRenderer||!q.shadowSize?'off':q.shadowSize+' × '+q.shadowSize);
  }
  $('retry-webgl').onclick=()=>{
    if(graphicsFailed||mode==='match'&&!paused)return;
    if(!renderer.isCpuRenderer){
      if(G.verify(T,renderer)){renderer.setScissorTest(true);graphicsReason='WebGL pixel test passed';updateGraphicsReport();}
      else recoverGraphics('WebGL pixel test failed');
      return;
    }
    const replacement=canvas.cloneNode(false),next=G.attemptWebGL(T,replacement);
    if(!next.ok){graphicsReason=next.reason+' on retry';describeGraphics();updateGraphicsReport();return;}
    installRenderer(next,next.kind,next.reason);updateGraphicsReport();panel();
  };
  const stickEl=$('stick');
  function stickMove(e){const r=stickEl.getBoundingClientRect(),x=(e.clientX-r.left-r.width/2)/(r.width*.36),y=(e.clientY-r.top-r.height/2)/(r.height*.36),d=Math.max(1,Math.hypot(x,y));stick.x=x/d;stick.y=-y/d;$('stick-knob').style.transform='translate('+(stick.x*r.width*.25)+'px,'+(-stick.y*r.height*.25)+'px)';}
  stickEl.addEventListener('pointerdown',e=>{if(!active()||router.snapshot().keyboardOwner===null||stick.id!==null)return;stick.id=e.pointerId;stickEl.setPointerCapture(e.pointerId);stickMove(e);e.preventDefault();});
  stickEl.addEventListener('pointermove',e=>{if(stick.id===e.pointerId)stickMove(e);});
  for(const ev of ['pointerup','pointercancel','lostpointercapture'])stickEl.addEventListener(ev,e=>{if(stick.id===e.pointerId){stick.id=null;stick.x=stick.y=0;$('stick-knob').style.transform='none';}});
  document.querySelectorAll('[data-action]').forEach(el=>{
    const value=el.dataset.action;
    el.addEventListener('pointerdown',e=>{const i=router.snapshot().keyboardOwner;if(!active()||i===null||i>=state.humans)return;e.preventDefault();el.setPointerCapture(e.pointerId);if(value==='fire')firePointers.add(e.pointerId);else pending[i].add(value);});
    for(const ev of ['pointerup','pointercancel','lostpointercapture'])el.addEventListener(ev,e=>firePointers.delete(e.pointerId));
  });
  const names={fire:'Fire',morph:'Morph / breach',anchor:'Anchor lock',melee:'Blade',clone:'Ink clone',sonar:'Sonar',dash:'Dash',reload:'Reload',forward:'Forward',backward:'Backward',left:'Left',right:'Right',turnLeft:'Aim left',turnRight:'Aim right'};
  for(const name of DeadRingerInput.COMMANDS){const o=document.createElement('option');o.value=name;o.textContent=names[name]||name;$('remap-action').append(o);}
  function bindingResult(r){$('binding-status').textContent=r.ok?'Controls updated.':r.error;refreshControls(true);panel();}
  $('set-key').onclick=()=>bindingResult(router.remapKey(+$('remap-player').value,$('remap-action').value,$('remap-key').value.trim()));
  $('set-pad').onclick=()=>bindingResult(router.remapButton(+$('remap-player').value,$('remap-action').value,+$('remap-pad').value));
  $('reset-bindings').onclick=()=>bindingResult(router.reset());
  for(const i of [0,1])$('p'+i).onchange=e=>{const v=e.target.value;clear();bindingResult(v==='keyboard'?router.assignKeyboard(i):v==='none'?router.release(i):router.assignGamepad(i,+v.slice(4)));};
  let signature='';
  function refreshControls(force=false){
    const s=router.snapshot(),sig=JSON.stringify([s.slots,s.gamepads,s.bindings]);if(!force&&sig===signature)return;signature=sig;
    for(const i of [0,1]){
      const el=$('p'+i),slot=s.slots[i],choices=[['none','Waiting'],['keyboard','Keyboard / touch'],...s.gamepads.map(p=>['pad-'+p.index,'Controller '+(p.index+1)+(p.assignedPlayer===1-i?' (other hunter)':'')])];
      if(slot.kind==='gamepad'&&!choices.some(c=>c[0]==='pad-'+slot.index))choices.push(['pad-'+slot.index,'Disconnected — Menu to rejoin']);
      el.replaceChildren(...choices.map(([v,t])=>{const o=document.createElement('option');o.value=v;o.textContent=t;return o;}));el.value=slot.kind==='gamepad'?'pad-'+slot.index:slot.kind;
    }
    $('bindings').textContent=s.slots.map((p,i)=>'P'+(i+1)+' '+p.kind+' · '+Object.entries(p.kind==='gamepad'?s.bindings.buttons[i]:s.bindings.keys[i]).map(([k,v])=>names[k]+' '+v).join(' / ')).join(' | ');
    $('touch').hidden=s.keyboardOwner===null||s.keyboardOwner>=(mode==='lobby'?choice():state.humans);
  }
  function updateActors(){
    for(const o of salvageGroup.children){const item=state.salvage?.[o.userData.salvageId];o.visible=!!item&&R.salvageAvailable(state,item);}
    state.players.forEach((p,i)=>{
      const a=actors[i];a.group.visible=p.alive;a.group.position.set(p.x,p.y||0,p.z);a.group.rotation.y=p.yaw;
      if(a.type!==p.disguise){if(a.prop)a.group.remove(a.prop);a.prop=null;a.type=p.disguise;if(p.disguise!==null){a.prop=world.prop(p.disguise);a.group.add(a.prop);}}
      a.hunter.visible=p.disguise===null;
      art.equip(a.rig,mode==='lobby'&&i===0?+$("gun0").value:p.gun);
      if(!state.tactical)art.resetCombat(a.rig);
      if(p.alive&&a.hunter.visible){
        if(state.tactical)art.animateCombat(a.rig,p,state.time,R.guns[p.gun],R.weaponFeedbackPose(p));
        else DeadRingerWorld.animateHunter(a.hunter,{moving:p.moving,time:state.time,fire:Math.min(1,p.fx/.12),melee:p.melee>.5,dash:p.dash>3.8,brace:false});
      }
      a.mark.visible=mode!=='lobby'&&p.alive&&(p.reveal>0||p.surge>0);a.mark.material.color.setHex(p.surge>0?0xfbbf24:0xa855f7);
    });
    for(const d of state.decoys){if(!decoys.has(d.id)){const o=world.prop(d.type);o.position.set(d.x,d.y||0,d.z);decoys.set(d.id,o);decoyGroup.add(o);}}
    for(const [id,o] of decoys)if(!state.decoys.some(d=>d.id===id)){decoyGroup.remove(o);decoys.delete(id);}
    tracers.forEach((o,i)=>{const a=state.tracers[i];o.visible=!!a;if(a){const p=o.geometry.attributes.position;p.setXYZ(0,a.x,a.y??1.35,a.z);p.setXYZ(1,a.ex,a.ey??1.35,a.ez);p.needsUpdate=true;o.material.opacity=Math.min(1,a.life/.13);}});
    ripples.forEach((o,i)=>{const a=state.ripples[i];o.visible=!!a;if(a){const r=(.9-a.life)/.9*(a.blast?6.5:a.small?1.7:3.4)+.15;o.position.set(a.x,(a.y||0)+.08,a.z);o.scale.set(r,r,1);o.material.color.setHex(a.blast?0xfbbf24:0x00d6ff);o.material.opacity=a.life/.9*(a.small?.42:.82);}});
  }
  function updateWeaponCues(){
    for(let i=0;i<2;i++){
      const view=$('view'+i),label=$('weapon-cue'+i);
      const enabled=state.weaponFeedback&&mode==='match'&&!paused&&!dialog.open&&i<state.humans&&state.time>=state.arena.grace;
      const cue=enabled?R.weaponCue(state.players[i]):{kind:'',text:''};
      if(cue.kind){if(view.dataset.weaponCue!==cue.kind)view.dataset.weaponCue=cue.kind;}
      else if(view.dataset.weaponCue!==undefined)delete view.dataset.weaponCue;
      if(label.textContent!==cue.text)label.textContent=cue.text;
      const hidden=!cue.text;if(label.hidden!==hidden)label.hidden=hidden;
    }
  }
  function radar(i){
    if(state.training||state.arena){const c=$('radar'+i),x=c.getContext('2d'),scale=2.7,p=state.players[i];x.clearRect(0,0,c.width,c.height);x.save();x.translate(c.width/2,c.height/2);x.strokeStyle='#6d8589';x.strokeRect(-4.6*scale,-7*scale,9.2*scale,14*scale);for(const z of [-2.6,2.6]){x.beginPath();x.moveTo(-4.4*scale,z*scale);x.lineTo(-1.8*scale,z*scale);x.moveTo(1.8*scale,z*scale);x.lineTo(4.4*scale,z*scale);x.stroke();}x.fillStyle='#165465';for(const [a,b,r] of K.pools){x.beginPath();x.arc(a*scale,b*scale,r*scale,0,Math.PI*2);x.fill();}x.fillStyle='#8a694b';for(const o of K.supports.slice(1))x.fillRect(o.x0*scale,o.z0*scale,(o.x1-o.x0)*scale,(o.z1-o.z0)*scale);if(highActive()){x.strokeStyle='#fbbf24';for(const o of K.highSupports.slice(K.supports.length))x.strokeRect(o.x0*scale,o.z0*scale,(o.x1-o.x0)*scale,(o.z1-o.z0)*scale);}
    if(state.arena){
      x.strokeStyle='#00efc7';x.beginPath();x.arc(0,0,state.radius*scale,0,Math.PI*2);x.stroke();
      if(state.beacon.active){x.strokeStyle='#fbbf24';x.beginPath();x.arc(0,0,3*scale,0,Math.PI*2);x.stroke();}
      // Known static supply sites, same tier only; never reveal another hunter.
      for(const o of state.salvage||[]){if(!R.salvageAvailable(state,o)||Math.abs(p.y-o.y)>.25)continue;
        x.strokeStyle='#'+R.salvageKinds[o.type].color.toString(16).padStart(6,'0');x.beginPath();
        for(const [a,b,c,d] of glyphLines[o.type]){x.moveTo(o.x*scale+a*6,o.z*scale-b*6);x.lineTo(o.x*scale+c*6,o.z*scale-d*6);}x.stroke();
      }
      for(const q of state.players){if(q===p||!q.alive||q.reveal<=0)continue;x.fillStyle=highActive()?(q.y>K.DECK+.15?'#fbbf24':q.y>1?'#67e6f0':'#a855f7'):(q.y>1?'#fbbf24':'#a855f7');x.fillRect(q.x*scale-2,q.z*scale-2,4,4);}
    }x.fillStyle=highActive()&&p.y>K.DECK+.15?'#fbbf24':'#9ef6ff';x.beginPath();x.arc(p.x*scale,p.z*scale,3,0,Math.PI*2);x.fill();x.restore();return;}
    const p=state.players[i],c=$('radar'+i),x=c.getContext('2d'),w=c.width,h=c.height,scale=65/R.START_RADIUS;
    x.clearRect(0,0,w,h);x.save();x.translate(w/2,h/2);x.strokeStyle='#36545b';x.lineWidth=1;
    for(const r of [24,48,65]){x.beginPath();x.arc(0,0,r,0,Math.PI*2);x.stroke();}
    x.strokeStyle='#00efc7';x.beginPath();x.arc(0,0,state.radius*scale,0,Math.PI*2);x.stroke();
    x.strokeStyle='#8b76534c';x.lineWidth=.8;
    for(const route of R.routes){x.beginPath();route.forEach(([a,b],j)=>j?x.lineTo(a*scale,b*scale):x.moveTo(a*scale,b*scale));x.stroke();}
    x.fillStyle='#165465';for(const [cx,cz,r] of R.pools){x.beginPath();x.arc(cx*scale,cz*scale,r*scale,0,Math.PI*2);x.fill();}
    x.fillStyle='#395361';for(const [cx,cz,a,b] of R.cover)x.fillRect((cx-a/2)*scale,(cz-b/2)*scale,a*scale,b*scale);
    for(const sector of R.sectors){x.fillStyle='#'+sector.color.toString(16).padStart(6,'0');x.fillRect(sector.center[0]*scale-1.5,sector.center[1]*scale-1.5,3,3);}
    for(const q of state.players){if(!q.alive||q!==p&&q.reveal<=0)continue;x.fillStyle=q===p?'#e5f1f2':'#a855f7';x.beginPath();x.arc(q.x*scale,q.z*scale,q===p?3:2.5,0,Math.PI*2);x.fill();}
    x.restore();
  }
  const hudCache=['',''];
  function hud(){
    $('alive').previousElementSibling.textContent=state.training?'DIVERS':'ALIVE';$('field').previousElementSibling.textContent=state.training?'HEIGHT TARGET':'WALL RADIUS';
    if(state.training){
      for(const id of ['hud0','hud1'])delete $(id).dataset.wreckCombatPose;
      $('alive').textContent=String(state.humans).padStart(2,'0');$('field').textContent=highActive()?'12m catwalk':'4m deck';
      $('phase').textContent=paused?'PREVIEW PAUSED':highActive()?'HIGH GROUND TRAVERSAL':'WRECK TRAVERSAL';const n=Math.floor(state.time);$('timer').textContent=String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0');
      for(let i=0;i<state.humans;i++){
        const p=state.players[i],v=p.visits,steps=Object.values(v).filter(Boolean).length,el=$('hud'+i);
        const html='<div class="name">HUNTER 0'+(i+1)+' · TRAVERSAL</div><div>'+(K.roomAt(p)?.name||K.location(p,highActive()))+' · '+p.y.toFixed(2)+' m'+(p.y<.15&&K.poolAt(p.x,p.z)?' · SHORE WATER':'')+'</div><div>X '+p.x.toFixed(1)+' / Z '+p.z.toFixed(1)+'</div><div class="weapon">ROUTE CHECKPOINTS '+steps+'/'+(highActive()?8:5)+'</div>';
        if(hudCache[i]!==html){el.innerHTML=html;hudCache[i]=html;}
        el.dataset.wreckPose=JSON.stringify({x:p.x,y:p.y,z:p.z,visits:v,water:p.y<.15&&!!K.poolAt(p.x,p.z),splashes:state.wreckSplashes.filter(e=>e.id===i).length});
        $('hint'+i).textContent=(highActive()?Object.values(v).every(Boolean):v.returned)?'ROUTE COMPLETE · EXPLORE OR RETURN TO LOBBY':!v.south?'ENTER SOUTH HULL OPENING':!v.interior?'CROSS LOWER INTERIOR':!v.north?'EXIT NORTH OPENING':!v.deck?'CIRCLE OUTSIDE TO A SIDE RAMP · CLIMB TO 4m DECK':highActive()&&!v.upper?'TAKE AMBER RAMP TO 12m':highActive()&&!v.bridge?'CROSS HIGH CATWALK TO OTHER PLATFORM':highActive()&&!v.returnedHigh?'DESCEND OPPOSITE HIGH RAMP AND RETURN TO SEABED':'DESCEND EITHER RAMP TO SEABED';
        radar(i);
      }
      $('feed').textContent=highActive()?'V14 HIGH GROUND · 0m / 4m / 12m · two upper access ramps and connecting catwalk · non-combat practice.':'WRECK V10 · Cargo / engineering / control rooms · Coastal water and footsteps · Non-combat traversal preview.';return;
    }
    for(const id of ['hud0','hud1']){delete $(id).dataset.wreckPose;if(!state.arena)delete $(id).dataset.wreckCombatPose;}
    const alive=state.players.filter(p=>p.alive).length;$('alive').textContent=String(alive).padStart(2,'0');$('field').textContent=Math.ceil(state.radius)+'m';
    const n=Math.floor(state.time);$('timer').textContent=String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0');
    $('phase').textContent=mode==='lobby'?'DIVE-BELL LOBBY':mode==='result'?'MATCH ENDED':paused?'PRESSURE HOLD':state.beacon.active?'EXTRACTION LIVE':state.arena&&state.time<state.arena.grace?'DEPLOYMENT · '+Math.ceil(state.arena.grace-state.time)+'s':state.time<20?(state.tactical?(state.tacticalProfile==='standard'?'TACTICAL · STANDARD':'TACTICAL · VETERAN'):highActive()?'HIGH GROUND ROYALE':state.arena?'WRECK ROYALE':'BASIN OPEN'):'WALL CONTRACTING';
    for(let i=0;i<state.humans;i++){
      const p=state.players[i],g=R.guns[p.gun],label=!p.alive?'ELIMINATED':p.surge>0?'AMBUSH SURGE '+p.surge.toFixed(1)+'s':p.anchored?'ANCHOR LOCK':p.disguise!==null?R.props[p.disguise].name:'DIVER ACTIVE';
      const meter=(name,value,max,style)=>'<span>'+name+'</span><b>'+Math.ceil(value)+'</b><div class="meter '+style+'"><i style="width:'+Math.max(0,Math.min(100,value/max*100))+'%"></i></div>';
      const equipment=state.salvage?'<div class="salvage-status">SALVAGE '+p.salvage.collected+' · REGULATOR '+p.salvage.regulator+'/2</div>':'';
      const html='<div class="name">HUNTER 0'+(i+1)+' · '+p.kills+' KILLS</div><div class="sector-label">'+(state.arena?(K.roomAt(p)?.name||K.location(p,highActive()))+' · '+p.y.toFixed(2)+' m':R.sectorAt(p.x,p.z))+'</div><div class="weapon">'+g.name+' · '+p.ammo+'/'+g.clip+(p.reload>0?' RELOADING':'')+'</div>'+equipment+'<div class="vitals">'+meter('HULL',p.hp,100,'hull')+meter('SHIELD',p.shield,75,'shield')+meter('PRESSURE',p.pressure,100,'pressure')+'</div><div class="badge">'+label+(p.armor>0?' · +'+Math.ceil(p.armor)+' ARMOUR':'')+'</div><span>'+(p.reveal>0?'SIGNAL EXPOSED · ':'')+'SONAR '+(p.sonar>0?Math.ceil(p.sonar)+'s':'READY')+' · DASH '+(p.dash>0?Math.ceil(p.dash)+'s':'READY')+'</span>';
      if(html!==hudCache[i]){$('hud'+i).innerHTML=html;hudCache[i]=html;}
      if(state.arena)$('hud'+i).dataset.wreckCombatPose=JSON.stringify({x:p.x,y:p.y,z:p.z,ammo:p.ammo,hp:p.hp,shield:p.shield,alive:p.alive,...(state.salvage?{salvage:p.salvage.collected,regulator:p.salvage.regulator}: {})});
      const supply=R.nearbySalvage(state,p);
      const near=state.objects.filter(o=>R.distanceBetween(state,p,o)<=6.8&&R.visibleBetween(state,p,o)).sort((a,b)=>R.distanceBetween(state,p,a)-R.distanceBetween(state,p,b))[0];
      $('hint'+i).textContent=!p.alive?'SPECTATING':state.arena&&state.time<state.arena.grace?'MOVE TO COVER · COMBAT OPENS IN '+Math.ceil(state.arena.grace-state.time)+'s':Math.hypot(p.x,p.z)>state.radius?'DANGER · RETURN INSIDE OCEAN WALL':state.arena?.evacuate?.(p,state.radius)?'HIGH ROUTES CLOSING · DESCEND TO SEABED':state.beacon.active?(state.arena?'EXTRACTION · LOWER DECK CENTRE 4s':'EXTRACTION · HOLD CENTRE 4s')+(state.beacon.owner===i?' · '+state.beacon.hold.toFixed(1)+'s':''):p.disguise!==null?R.props[p.disguise].anchor+' · '+R.props[p.disguise].breach:state.salvage&&p.salvage.until>state.time?'RECOVERED '+p.salvage.last:supply?'AUTO SALVAGE · '+R.salvageKinds[supply.type].label+' · '+R.distanceBetween(state,p,supply).toFixed(1)+'m':near?'MORPH: '+R.props[near.type].name+' · '+R.distanceBetween(state,p,near).toFixed(1)+'m':state.arena?'HEIGHT ASSIST · AIM LEFT / RIGHT':'';
      radar(i);
    }
    $('feed').textContent=state.events.filter(e=>!['FIRE','BLADE'].includes(e.type)).slice(-4).map(e=>(e.player===null?'MATCH':'H'+(e.player+1))+' '+e.type+(e.detail?' · '+e.detail:'')+(e.other!==null?' H'+(e.other+1):'')).join('  /  ')||'Awaiting contact.';
  }
  let lastCpuDraw=-Infinity;
  function render(now){
    if(renderer.isCpuRenderer&&now-lastCpuDraw<66)return;lastCpuDraw=now;
    const started=performance.now();
    const w=Math.max(1,stage.clientWidth),h=Math.max(1,stage.clientHeight);
    if(renderW!==w||renderH!==h){renderW=w;renderH=h;renderer.setSize(w,h,false);}
    world.update(mode==='lobby'?now/1000:state.time,state.radius,state.beacon.active,state.training?state:null);updateActors();
    const count=mode==='match'?state.humans:1,portrait=w<=700,hw=Math.floor(w/2),hh=Math.floor(h/2);
    stage.classList.toggle('split-stacked',count===2&&portrait);
    // Update shared light shadow atlas only once per frame, even with two local views.
    if(renderer.shadowMap?.enabled)renderer.shadowMap.needsUpdate=true;
    for(let i=0;i<count;i++){
      const p=state.players[i],cam=cameras[i],f=R.heading(p);
      let sw=w,sh=h,x=0,y=0;
      if(count===2){if(portrait){sh=i===0?h-hh:hh;y=i===0?hh:0;}else{sw=i===0?hw:w-hw;x=i*hw;}}
      if(mode==='lobby'){
        const t=.42+Math.sin(now*.00035)*.30;
        cam.position.set(p.x+Math.sin(t)*3.8,2.35,p.z-Math.cos(t)*3.8);
        cam.lookAt(p.x+(w>700?.90:0),1.16,p.z);
      }
      else if(state.training||state.arena){
        const eye={x:p.x,y:p.y+1.55,z:p.z},desired={x:p.x-f.x*4.5,y:p.y+2.7,z:p.z-f.z*4.5};
        const t=Math.max(0,(highActive()?K.highGroundArena.segment:K.segment)(eye,desired)-.045);cam.position.set(eye.x+(desired.x-eye.x)*t,eye.y+(desired.y-eye.y)*t,eye.z+(desired.z-eye.z)*t);cam.lookAt(p.x+f.x*7,p.y+1.2,p.z+f.z*7);
      }else{
        let back=5.3;while(back>1.1&&(R.isBlocked(p.x-f.x*back,p.z-f.z*back,.12)||R.segment(p,{x:p.x-f.x*back,z:p.z-f.z*back})<1))back-=.3;
        cam.position.set(p.x-f.x*back,3.3,p.z-f.z*back);cam.lookAt(p.x+f.x*8,1.3,p.z+f.z*8);
      }
      cam.aspect=sw/sh;cam.updateProjectionMatrix();for(const o of salvageGroup.children)if(o.visible)o.quaternion.copy(cam.quaternion);renderer.setViewport(x,y,sw,sh);renderer.setScissor(x,y,sw,sh);renderer.render(scene,cam);
    }
    capture.afterFrame(canvas,{renderer:graphicsKind,acceleration:graphicsAcceleration,hardwareGpuVerified:false,scene:state.training?(highActive()?'wreck-high-preview':'wreck-preview'):state.arena?.id||'royale',mode,players:state.humans,quality:worldTier,simulationTime:state.time,...(state.weaponFeedback?{weaponFeedbackPass:'V19-weapon-feel'}:{}),...(world?.visualPass?{visualPass:'V16-coastal-materials'}:{}),...(world?.cinematicPass?{lightingPass:'V17-cinematic-lighting'}:{}),...(world?.depthPass?{depthPass:'V19.1-abyssal-depth'}:{}),...(world?.architecturePass?{architecturePass:'V19.3-portal-casing'}:{}),...(world?.basaltPass?{basaltPass:'V19.4-fractured-basalt'}:{}),...(world?.wetLightPass?{wetLightPass:'V19.5-directional-basalt'}:{}),...(state.salvage?{salvagePass:'V18-match-salvage'}:{}),...(state.tactical?{tactical:true,tacticalProfile:state.tacticalProfile}: {})});
    timing.record(started,performance.now());
  }
  function frame(now){
    const dt=Math.min(.1,Math.max(0,(now-last)/1000));last=now;
    const inputs=router.poll(undefined,{active:true});refreshControls();
    if(mode==='match'&&!ready(state.humans)){if(!paused){paused=true;clear();}panel();}
    if(active()){
      const owner=router.snapshot().keyboardOwner;
      if(owner!==null&&owner<state.humans){inputs[owner].strafe+=stick.x;inputs[owner].forward+=stick.y;if(firePointers.size)inputs[owner].actions.push('fire');inputs[owner].look=look[owner];}
      inputs.forEach((v,i)=>{for(const a of v.actions)if(a!=='fire')pending[i].add(a);v.actions=[...new Set([...v.actions,...pending[i]])];});
      accumulator+=dt;let steps=0;
      while(accumulator>=1/60&&steps<6&&state.phase==='running'){
        (state.training?K.tick:R.tick)(state,inputs,1/60);accumulator-=1/60;steps++;
        inputs.forEach(v=>{v.actions=v.actions.filter(a=>a==='fire');v.look=0;});
      }
      if(steps>0){pending.forEach(a=>a.clear());look.fill(0);}
      if(steps===6)accumulator=0;
      playEvents();
      if(state.phase==='ended'){mode='result';paused=true;clear();viewMode();panel();hudAt=-1;}
    }else{pending.forEach(a=>a.clear());look.fill(0);accumulator=0;}
    updateWeaponCues();
    if(now-hudAt>=100||hudAt<0){hud();panel();if(dialog.open)updateGraphicsReport();hudAt=now;}
    try{render(now);}catch(_){if(renderer.isCpuRenderer)fatalGraphics();else recoverGraphics('WebGL render failed');}
    if(!graphicsFailed)raf=requestAnimationFrame(frame);
  }
  createWorld('FOLD_SAFE');refreshControls(true);viewMode();panel();raf=requestAnimationFrame(frame);
  window.addEventListener('pagehide',()=>{capture.dispose();for(const url of captureURLs.values())URL.revokeObjectURL(url);captureURLs.clear();cancelAnimationFrame(raf);router.destroy();world.dispose();salvageGroup.clear();for(const {g,m} of salvageGlyphs.values()){g.dispose();m.dispose();}salvageGlyphs.clear();art.dispose();renderer.dispose();if(audio)audio.close().catch(()=>{});},{once:true});
})();
