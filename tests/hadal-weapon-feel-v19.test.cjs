'use strict';
const {test}=require('node:test'),a=require('node:assert/strict');
const R=require('../js/dead-ringer-royale-rules.js'),K=require('../js/dead-ringer-wreck.js'),A=K.highGroundArena;
const setup=(more={})=>R.create({humans:2,arena:A,tactical:true,tacticalProfile:'standard',seed:42,salvage:true,weaponFeedback:true,...more});
const tick=(s,inputs=[{},{}],n=1)=>{for(let i=0;i<n;i++)R.tick(s,inputs,.05)};
const fire={actions:['fire']},reload={actions:['reload']};
function duel(gun=0,more={}){
 const s=setup(more);s.players.slice(2).forEach(p=>p.alive=false);
 s.time=6;s.objects=[];s.decoys=[];
 const [p,q]=s.players;
 Object.assign(p,{x:0,y:0,z:4,yaw:0,gun,ammo:R.guns[gun].clip});
 Object.assign(q,{x:0,y:0,z:-4,yaw:Math.PI,gun:0,ammo:12});
 return s;
}
function normalized(s){
 const {weaponFeedback,random,arena,...plain}=s;
 return {...plain,players:plain.players.map(({weaponFeedback,...p})=>p)};
}
test('V19 is opt-in only for High Ground tactical play; initial state, seed stream and older modes are unchanged',()=>{
 const s=setup(),base=setup({weaponFeedback:false});
 a.equal(s.weaponFeedback,true);a.ok(s.players.every(p=>p.weaponFeedback.shot===0&&p.weaponFeedback.impactLeft===0));
 a.deepEqual(normalized(s),normalized(base));a.equal(s.random(),base.random());
 a.equal(R.create().weaponFeedback,undefined);
 a.equal(R.create({arena:A,tactical:true}).weaponFeedback,undefined);
 a.equal(R.create({arena:A,tactical:false,weaponFeedback:true}).weaponFeedback,undefined);
 a.equal(R.create({arena:K.combatArena,tactical:true,weaponFeedback:true}).weaponFeedback,undefined);
 a.equal(K.init(R.create({weaponFeedback:true}),{highGround:true}).weaponFeedback,undefined);
 a.equal(R.weaponFeedbackPose(base.players[0]),null);a.deepEqual(R.weaponCue(base.players[0]),{kind:'',text:''});
 a.ok(Object.isFrozen(R.weaponFeedbackProfiles)&&R.weaponFeedbackProfiles.every(Object.isFrozen));
});
test('paired deterministic matches retain identical positions, damage, shots, ammo, loot, events and AI decisions',()=>{
 for(const seed of [1,42,77]){
  const s=setup({seed,loadouts:[0,2]}),base=setup({seed,loadouts:[0,2],weaponFeedback:false});
  for(let i=0;i<300&&s.phase==='running';i++){
   const frames=[{forward:i%90<35?.7:0,turn:i%120<30?.5:0,actions:i%40===0?['reload']:i%3===0?['fire']:[]},{strafe:i%70<22?.5:0,actions:i%65===0?['reload']:i%8===0?['fire']:[]}];
   tick(s,frames);tick(base,frames);
   a.deepEqual(normalized(s),normalized(base),'seed '+seed+' tick '+i);
  }
  a.equal(s.random(),base.random());
 }
});
test('confirmed shield, armour, hull and elimination cues come only from the actual successful gun damage path',()=>{
 for(const [expected,setupTarget] of [['SHIELD HIT',()=>{}],['ARMOUR HIT',q=>{q.armor=45}],['HULL HIT',q=>{q.shield=0}],['ELIMINATED',q=>{q.shield=0;q.hp=5}]]){
  const s=duel(),[p,q]=s.players;setupTarget(q);
  a.equal(R.firstHit(s,p,R.guns[p.gun].range,.78).best?.entity,q);
  tick(s,[fire,{}]);a.equal(p.ammo,11);a.equal(p.weaponFeedback.impact,expected);a.equal(R.weaponCue(p).kind,'confirm');
  a.equal(q.weaponFeedback.impact,'');a.equal(q.weaponFeedback.shot,0);
  a.equal(p.weaponFeedback.impactLeft,.38);
 }
});
test('grace, blocked and missed shots never claim a hit; false props and decoys have their own warning cues',()=>{
 const g=duel(),[p,q]=g.players;g.time=0;tick(g,[fire,{}]);a.equal(p.ammo,12);a.equal(p.weaponFeedback.shot,0);a.equal(R.weaponCue(p).text,'');
 const miss=duel(),[m,n]=miss.players;m.yaw=Math.PI;tick(miss,[fire,{}]);a.equal(m.ammo,11);a.equal(n.shield,75);a.equal(R.weaponCue(m).kind,'');
 const prop=duel(),[x,y]=prop.players;prop.objects=[{id:0,type:1,x:0,y:0,z:0}];
 a.equal(R.firstHit(prop,x,R.guns[0].range,.78).best?.kind,'prop');
 tick(prop,[fire,{}]);a.equal(y.shield,75);a.equal(x.shield,71);a.deepEqual(R.weaponCue(x),{kind:'warn',text:'BACKLASH'});
 const clone=duel(),[c,b]=clone.players;clone.decoys=[{id:'test',owner:1,type:1,x:0,y:0,z:0,expire:30}];
 a.equal(R.firstHit(clone,c,R.guns[0].range,.78).best?.kind,'clone');
 tick(clone,[fire,{}]);a.equal(b.shield,75);a.deepEqual(R.weaponCue(c),{kind:'warn',text:'DECOY'});a.equal(clone.decoys.length,0);
});
test('recoil starts only on accepted fire and decays without altering aim, position or weapon cooldown',()=>{
 for(const id of [0,1,2]){
  const s=duel(id),[p]=s.players,f=R.weaponFeedbackProfiles[id],g=R.guns[id],before={yaw:p.yaw,x:p.x,y:p.y,z:p.z};
  tick(s,[fire,{}]);const first=R.weaponFeedbackPose(p);
  a.equal(p.ammo,g.clip-1);a.equal(p.shot,g.interval);a.equal(first.travel,f.travel);a.equal(first.pitch,f.pitch);a.equal(first.flash,true);
  tick(s,[fire,{}]);const second=R.weaponFeedbackPose(p);
  a.equal(p.ammo,g.clip-1);a.ok(second.travel<first.travel);a.ok(second.pitch<first.pitch);
  tick(s,[{},{}],12);const end=R.weaponFeedbackPose(p);
  a.equal(end.travel,0);a.equal(end.pitch,0);a.equal(end.flash,false);a.equal(R.weaponCue(p).text,'');
  a.deepEqual({yaw:p.yaw,x:p.x,y:p.y,z:p.z},before);
 }
});
test('all three reloads retain original time/ammo contract with bounded phased motion and accurate local progress',()=>{
 for(const id of [0,1,2]){
  const s=duel(id),[p,q]=s.players,g=R.guns[id],f=R.weaponFeedbackProfiles[id];p.ammo=1;
  tick(s,[reload,{}]);a.equal(p.reload,g.reload);a.equal(R.weaponCue(p).text,'RELOAD 0%');a.equal(q.weaponFeedback.shot,0);a.equal(R.weaponCue(q).text,'');
  let max=0,last=-1,steps=0;
  while(p.reload>0&&steps++<50){
   const cue=R.weaponCue(p),v=R.weaponFeedbackPose(p);const n=Number(cue.text.match(/\d+/)[0]);
   a.ok(n>=last&&n<=100);last=n;max=Math.max(max,v.drop);
   a.ok(v.reload>=0&&v.reload<=1&&v.drop>=0&&v.drop<=f.drop&&v.twist>=0&&v.twist<=f.twist+.06);a.equal(v.flash,false);
   tick(s,[{},{}]);if(p.reload>0)a.equal(p.ammo,1);
  }
  a.equal(p.ammo,g.clip);a.equal(p.reload,0);a.equal(R.weaponFeedbackPose(p).drop,0);a.equal(R.weaponFeedbackPose(p).twist,0);a.ok(max>f.drop*.9);
 }
});
test('empty and low pressure warnings are truthful; dead, disguised, reset and paused simulation cannot create new cues',()=>{
 const s=duel(),[p,q]=s.players;p.ammo=0;
 a.equal(R.weaponCue(p).text,'EMPTY - RELOAD');tick(s,[fire,{}]);a.equal(p.ammo,0);a.equal(p.weaponFeedback.shot,0);
 p.ammo=12;p.pressure=0;a.equal(R.weaponCue(p).text,'LOW PRESSURE');tick(s,[fire,{}]);a.equal(p.ammo,12);
 p.disguise=1;a.equal(R.weaponCue(p).text,'');p.disguise=null;p.alive=false;a.equal(R.weaponCue(p).text,'');
 const next=setup();a.ok(next.players.every(v=>R.weaponCue(v).text===''));a.equal(R.weaponCue(q).text,'');
 const ended=duel();ended.phase='ended';tick(ended,[fire,{}]);a.equal(ended.players[0].weaponFeedback.shot,0);
});
global.THREE=require('../vendor/three-r128.min.js');require('../js/dead-ringer-world.js');require('../js/dead-ringer-royale-art.js');
function fixture(fn){
 const old=global.document,nop=()=>{},grad=()=>({addColorStop:nop});
 const ctx={fillRect:nop,beginPath:nop,moveTo:nop,lineTo:nop,closePath:nop,stroke:nop,fill:nop,save:nop,restore:nop,clip:nop,rect:nop,translate:nop,createLinearGradient:grad,createRadialGradient:grad,fillText:nop,strokeText:nop,measureText(){return {width:30}}};
 global.document={createElement(){return {width:0,height:0,getContext(){return ctx}}}};
 const art=global.DeadRingerRoyaleArt.create(global.THREE);
 try{fn(art)}finally{art.dispose();if(old===undefined)delete global.document;else global.document=old;}
}
test('both original rigs complete distinct weapon recoil and reload motion on their original pivots without cumulative drift',()=>fixture(art=>{
 for(const i of [0,1]){
  const h=global.DeadRingerWorld.createHunter(i),rig=art.dress(h,i),u=h.userData,weapon=u.weapon,limbs=u.limbs;
  const p=setup().players[i],recoil=[],depths=[];
  for(const id of [0,1,2]){
   p.gun=id;art.equip(rig,id);const g=R.guns[id],f=R.weaponFeedbackProfiles[id];
   const frame=()=>{art.animateCombat(rig,p,1,g,R.weaponFeedbackPose(p));h.traverse(o=>a.ok([...o.position.toArray(),...o.rotation.toArray().slice(0,3)].every(Number.isFinite)));};
   p.weaponFeedback.shot=f.recovery;p.combatMotion.fire=.12;frame();recoil.push(u.weapon.position.z);a.equal(u.flash.visible,true);
   const snap=[u.weapon.position.z,u.weapon.position.y,u.weapon.rotation.x,u.weapon.rotation.z,u.limbs.rightArm.rotation.x];
   frame();a.deepEqual([u.weapon.position.z,u.weapon.position.y,u.weapon.rotation.x,u.weapon.rotation.z,u.limbs.rightArm.rotation.x],snap);
   p.weaponFeedback.shot=0;p.combatMotion.fire=0;frame();a.equal(u.weapon.position.z,-.52);a.equal(u.flash.visible,false);
   const poses=[];for(let k=0;k<=20;k++){p.reload=g.reload*(1-k/20);frame();poses.push(u.weapon.position.y);a.equal(u.flash.visible,false);}
   a.equal(poses[0],1.12);a.equal(poses[20],1.12);depths.push(Math.min(...poses));
   a.equal(u.weapon.rotation.z,0);a.equal(u.weapon,weapon);a.equal(u.limbs,limbs);a.equal(rig.weapons.filter(w=>w.visible).length,1);
  }
  a.equal(new Set(recoil).size,3);a.equal(new Set(depths).size,3);
  art.resetCombat(rig);global.DeadRingerWorld.animateHunter(h,{time:1});a.equal(u.weapon.position.y,1.12);a.equal(u.weapon.rotation.z,0);a.equal(u.weapon.position.z,-.52);
 }
}));
