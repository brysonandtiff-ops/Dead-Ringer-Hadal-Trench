/* Pressure War uses the shipped Three.js, hunter models, and input router. */
(function(){
  'use strict';
  const $=id=>document.getElementById(id),P=PressureWar,T=THREE;
  const stage=$('stage'),canvas=$('arena'),status=$('status'),notice=$('notice'),controls=$('controls');
  let state=P.create(),running=false,paused=true,last=0,raf=0;
  const pending=[new Set(),new Set()],touch=new Set(),look=[0,0];
  let renderer;
  try{renderer=new T.WebGLRenderer({canvas,antialias:false});}catch(e){status.textContent='WebGL unavailable. Arena cannot start.';notice.querySelector('strong').textContent='GRAPHICS UNAVAILABLE';$('next').disabled=true;return;}
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.25));renderer.setScissorTest(true);renderer.outputEncoding=T.sRGBEncoding;
  const scene=new T.Scene();scene.background=new T.Color(0x071922);scene.fog=new T.FogExp2(0x071922,.025);
  scene.add(new T.HemisphereLight(0xa1dddd,0x18232a,1.4));const light=new T.DirectionalLight(0xffcb94,1.2);light.position.set(5,15,4);scene.add(light);
  const mat=(c,e=0)=>new T.MeshStandardMaterial({color:c,roughness:.7,metalness:.35,emissive:e});
  const floor=mat(0x27474c),steel=mat(0x32474b),copper=mat(0x9c6c47),glow=mat(0x76c8c7,0x245c60);
  function box(x,y,z,w,h,d,m){const o=new T.Mesh(new T.BoxGeometry(w,h,d),m);o.position.set(x,y,z);scene.add(o);return o;}
  box(0,-.15,0,32,.3,32,floor);
  for(let i=-14;i<=14;i+=2){box(i,.012,0,.025,.025,31,steel);box(0,.012,i,31,.025,.025,steel);}
  for(const [x,z,w,d] of P.cover){box(x,1.3,z,w,2.6,d,steel);box(x,2.63,z,w,.08,d,copper);box(x,1.5,z+d/2+.03,w,.12,.06,glow);box(x,1.5,z-d/2-.03,w,.12,.06,glow);}
  for(const sign of [-1,1]){box(sign*16,1.5,0,.5,3,32,steel);box(0,1.5,sign*16,32,3,.5,steel);for(let i=-12;i<=12;i+=4){box(sign*15.6,2.7,i,.1,.13,1.1,glow);box(i,2.7,sign*15.6,1.1,.13,.1,glow);}}
  const ventMeshes=P.vents.map(([x,z])=>{const o=new T.Mesh(new T.TorusGeometry(1.65,.07,8,48),glow);o.rotation.x=-Math.PI/2;o.position.set(x,.08,z);scene.add(o);box(x,.04,z,.7,.08,.7,copper);return o;});
  const ring=new T.Mesh(new T.TorusGeometry(1,.012,6,96),new T.MeshBasicMaterial({color:0xffa653}));ring.rotation.x=-Math.PI/2;ring.position.y=.12;scene.add(ring);
  const models=[0,1].map(i=>{const o=DeadRingerWorld.createHunter(i);scene.add(o);return o;});
  const guards=[0,1].map(i=>{const o=DeadRingerWorld.createGuard();scene.add(o);return o;});
  const cams=[0,1].map(()=>new T.PerspectiveCamera(65,1,.1,100));
  const tracers=Array.from({length:8},()=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(6),3));const o=new T.Line(g,new T.LineBasicMaterial({color:0xffb65d}));o.frustumCulled=false;o.visible=false;scene.add(o);return o;});
  let storage=null;try{const ls=window.localStorage;storage={getItem:k=>ls.getItem('pressure_war_'+k),setItem:(k,v)=>ls.setItem('pressure_war_'+k,v)};}catch(_){}
  const router=DeadRingerInput.create({storage,onDisconnect(){paused=true;clearInputs();},onMenu(){togglePause();}});
  router.assignKeyboard(0);
  function clearLocal(){pending.forEach(a=>a.clear());touch.clear();look.fill(0);}
  function clearInputs(){router.clear();clearLocal();}
  function ready(s=router.snapshot()){return s.slots.every(p=>p.kind==='keyboard'||p.kind==='gamepad'&&p.connected&&!p.needsConfirmation&&p.neutralReady);}
  function setNotice(text,button){notice.hidden=false;notice.querySelector('strong').textContent=text;$('next').textContent=button;$('next').disabled=controls.open||!ready();}
  function togglePause(){if(state.phase!=='playing'||!running||controls.open)return;if(paused){if(!ready())return;paused=false;clearLocal();canvas.focus({preventScroll:true});}else{paused=true;clearInputs();}}
  function next(){if(controls.open||!ready())return;if(state.phase==='match-over')state=P.create();else if(state.phase==='round-over')P.nextRound(state);running=true;paused=false;clearLocal();canvas.focus({preventScroll:true});}
  let audio=null;function unlockAudio(){try{const AC=window.AudioContext||window.webkitAudioContext;if(AC){audio=audio||new AC();if(audio.state==='suspended')audio.resume().catch(()=>{});}}catch(_){audio=null;}}
  function gunAudio(g,hit){if(!audio||audio.state!=='running')return;try{const o=audio.createOscillator(),a=audio.createGain(),t=audio.currentTime;o.type=g===1?'sawtooth':g===2?'triangle':'square';o.frequency.setValueAtTime(g===1?120:g===2?460:760,t);o.frequency.exponentialRampToValueAtTime(hit?52:110,t+.11);a.gain.setValueAtTime(.045,t);a.gain.exponentialRampToValueAtTime(.001,t+.14);o.connect(a);a.connect(audio.destination);o.start(t);o.stop(t+.15);}catch(_){}}
  $('next').onclick=()=>{unlockAudio();next();};$('pause').onclick=togglePause;
  $('new').onclick=()=>{state=P.create();running=false;paused=true;clearInputs();};
  controls.addEventListener('toggle',()=>{if(controls.open){paused=true;clearInputs();}});
  window.addEventListener('blur',()=>{paused=true;clearInputs();});
  document.addEventListener('visibilitychange',()=>{if(document.hidden){paused=true;clearInputs();}});
  const validTarget=e=>!['INPUT','SELECT','BUTTON','SUMMARY','TEXTAREA','A'].includes(e.target?.tagName);
  window.addEventListener('keydown',e=>{if(!running||paused||state.phase!=='playing'||!validTarget(e)||controls.open)return;const out=router.keyDown(e.code,e);if(out.handled)e.preventDefault();if(out.action&&out.player!==null)pending[out.player].add(out.action);});
  window.addEventListener('keyup',e=>router.keyUp(e.code));
  let drag=null;canvas.addEventListener('pointerdown',e=>{if(!running||paused)return;const owner=router.snapshot().keyboardOwner,rect=canvas.getBoundingClientRect(),part=stage.clientWidth<=700?Number(e.clientY-rect.top>=rect.height/2):Number(e.clientX-rect.left>=rect.width/2);if(owner!==part)return;drag={id:e.pointerId,x:e.clientX};canvas.setPointerCapture(e.pointerId);});
  canvas.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;const owner=router.snapshot().keyboardOwner;if(owner!==null)look[owner]+=(drag.x-e.clientX)*.005;drag.x=e.clientX;});
  for(const ev of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(ev,()=>{drag=null;});
  document.querySelectorAll('[data-action],[data-move]').forEach(el=>{
    const value=el.dataset.action||el.dataset.move;
    el.addEventListener('pointerdown',e=>{const i=router.snapshot().keyboardOwner;if(i===null||paused)return;e.preventDefault();el.setPointerCapture(e.pointerId);if(el.dataset.move||value==='fire')touch.add(value);else pending[i].add(value);});
    for(const ev of ['pointerup','pointercancel','lostpointercapture'])el.addEventListener(ev,()=>touch.delete(value));
  });
  const actionNames={fire:'Fire',morph:'Swap gun',anchor:'Brace',sonar:'Sonar',dash:'Dash',reload:'Reload',clone:'Unused: beacon',melee:'Unused: blade',forward:'Forward',backward:'Backward',left:'Left',right:'Right',turnLeft:'Aim left',turnRight:'Aim right'};
  for(const name of DeadRingerInput.COMMANDS){const o=document.createElement('option');o.value=name;o.textContent=actionNames[name]||name;$('remap-action').append(o);}
  function bindResult(r){status.textContent=r.ok?'Controls updated. Resume when ready.':r.error;refreshControls(true);}
  $('set-key').onclick=()=>bindResult(router.remapKey(+$('remap-player').value,$('remap-action').value,$('remap-key').value.trim()));
  $('set-pad').onclick=()=>bindResult(router.remapButton(+$('remap-player').value,$('remap-action').value,+$('remap-pad').value));
  $('reset-bindings').onclick=()=>bindResult(router.reset());
  for(const i of [0,1])$('p'+i).onchange=e=>{const v=e.target.value;paused=true;clearInputs();bindResult(v==='keyboard'?router.assignKeyboard(i):v==='none'?router.release(i):router.assignGamepad(i,+v.slice(4)));};
  let lastSignature='';
  function refreshControls(force=false){
    const s=router.snapshot(),sig=JSON.stringify([s.slots,s.gamepads,s.bindings]);if(!force&&sig===lastSignature)return;lastSignature=sig;
    for(const i of [0,1]){
      const select=$('p'+i),slot=s.slots[i],choices=[['none','Waiting'],['keyboard','Keyboard / touch'],...s.gamepads.map(p=>['pad-'+p.index,'Controller '+(p.index+1)+(p.assignedPlayer===1-i?' (other hunter)':'')])];
      if(slot.kind==='gamepad'&&!choices.some(c=>c[0]==='pad-'+slot.index))choices.push(['pad-'+slot.index,'Disconnected — press Menu to rejoin']);
      select.replaceChildren(...choices.map(([v,t])=>{const o=document.createElement('option');o.value=v;o.textContent=t;return o;}));select.value=slot.kind==='gamepad'?'pad-'+slot.index:slot.kind;
    }
    $('bindings').textContent=s.slots.map((slot,i)=>'P'+(i+1)+': '+slot.kind+' | '+Object.entries(slot.kind==='gamepad'?s.bindings.buttons[i]:s.bindings.keys[i]).filter(([k])=>k!=='clone'&&k!=='melee').map(([k,v])=>actionNames[k]+' '+v).join(' · ')).join(' / ');
    $('touch').hidden=s.keyboardOwner===null;
  }
  let renderW=0,renderH=0;const hudCache=['',''];
  function render(){
    const w=Math.max(1,stage.clientWidth),h=Math.max(1,stage.clientHeight);
    if(renderW!==w||renderH!==h){renderW=w;renderH=h;renderer.setSize(w,h,false);}
    ring.scale.setScalar(state.radius);
    state.players.forEach((p,i)=>{const o=models[i];o.position.set(p.x,0,p.z);o.rotation.y=p.yaw;DeadRingerWorld.animateHunter(o,{moving:p.moving,time:state.time,brace:p.guard>0,fire:p.fx,dash:p.dash>2.8});guards[i].position.copy(o.position);guards[i].rotation.y=p.yaw;guards[i].visible=p.guard>0;});
    tracers.forEach((o,i)=>{const s=state.shots[i];o.visible=!!s;if(s){const a=o.geometry.attributes.position;a.setXYZ(0,s.x,1.3,s.z);a.setXYZ(1,s.ex,1.3,s.ez);a.needsUpdate=true;o.material.color.setHex(s.owner===0?0xffb65d:0x76c8c7);}});
    for(let i=0;i<2;i++){const p=state.players[i],cam=cams[i],f={x:-Math.sin(p.yaw),z:-Math.cos(p.yaw)},portrait=w<=700;
      const halfW=Math.floor(w/2),halfH=Math.floor(h/2),sw=portrait?w:i===0?halfW:w-halfW,sh=portrait?i===0?h-halfH:halfH:h,x=portrait?0:i*halfW,y=portrait?i===0?halfH:0:0;
      let back=5;while(back>1.1&&(P.blocked(p.x-f.x*back,p.z-f.z*back,.12)||P.obstruction(p,{x:p.x-f.x*back,z:p.z-f.z*back})))back-=.3;cam.position.set(p.x-f.x*back,3.3,p.z-f.z*back);cam.lookAt(p.x+f.x*7,1.25,p.z+f.z*7);cam.aspect=sw/sh;cam.updateProjectionMatrix();
      renderer.setViewport(x,y,sw,sh);renderer.setScissor(x,y,sw,sh);renderer.render(scene,cam);
      const g=P.guns[p.gun],q=state.players[1-i],signal=q.revealed>0?(' · SIGNAL '+Math.round(Math.hypot(q.x-p.x,q.z-p.z))+'m'):' · SILENT';
      const html='<strong>P'+(i+1)+' · '+g.name+'</strong><br>HULL '+Math.ceil(p.hp)+'<div class="meter"><i style="width:'+p.hp+'%"></i></div>PRESSURE '+Math.floor(p.pressure)+'<div class="meter"><i style="width:'+p.pressure+'%"></i></div><b>'+p.ammo[p.gun]+'/'+g.clip+(p.reload>0?' · RELOADING':'')+signal+'</b>';if(html!==hudCache[i]){$('hud'+i).innerHTML=html;hudCache[i]=html;}
    }
    const remaining=Math.max(0,Math.ceil(state.limit-state.time));$('timer').textContent=String(Math.floor(remaining/60)).padStart(2,'0')+':'+String(remaining%60).padStart(2,'0');$('score').textContent=state.score.join(' : ');$('round').textContent='ROUND '+String(state.round).padStart(2,'0');$('radius').textContent='FIELD '+state.radius.toFixed(1)+'m';
  }
  function frame(now){
    const dt=Math.min(.05,Math.max(0,(now-last)/1000));last=now;
    // Keep controller observation and neutral confirmation alive during pause. No input reaches rules while paused.
    const frames=router.poll(undefined,{active:true});
    const both=ready();refreshControls();
    if(!both){paused=true;setNotice('CONNECT BOTH HUNTERS','START / RESUME');}
    else if(state.phase!=='playing'){setNotice(state.winner===null?'ROUND DRAW':'HUNTER '+(state.winner+1)+' WINS · '+state.reason,state.phase==='match-over'?'NEW MATCH':'NEXT ROUND');}
    else if(paused||!running||controls.open){setNotice(controls.open?'CONTROLS OPEN':running?'MATCH PAUSED':'BOTH HUNTERS READY',running?'RESUME':'START ROUND');$('next').disabled=controls.open;}
    else{notice.hidden=true;const owner=router.snapshot().keyboardOwner;if(owner!==null){const i=frames[owner];i.forward+=Number(touch.has('forward'))-Number(touch.has('backward'));i.strafe+=Number(touch.has('right'))-Number(touch.has('left'));if(touch.has('fire'))i.actions.push('fire');i.look=look[owner];}
      frames.forEach((v,i)=>v.actions.push(...pending[i]));P.tick(state,frames,dt);for(const p of state.players){if(p.fx===.12)gunAudio(p.gun,state.shots.some(s=>s.owner===p.id&&s.hit));}
    }
    pending.forEach(a=>a.clear());look.fill(0);render();raf=requestAnimationFrame(frame);
  }
  refreshControls(true);raf=requestAnimationFrame(frame);
  window.addEventListener('pagehide',()=>{cancelAnimationFrame(raf);router.destroy();renderer.dispose();if(audio)audio.close().catch(()=>{});},{once:true});
})();
