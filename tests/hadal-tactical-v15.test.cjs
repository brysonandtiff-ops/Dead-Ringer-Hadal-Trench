'use strict';
const {test}=require('node:test'),a=require('node:assert/strict');
const T=require('../vendor/three-r128.min.js'),R=require('../js/dead-ringer-royale-rules.js'),K=require('../js/dead-ringer-wreck.js'),A=K.highGroundArena;
const gun=R.guns[0],point=(x,y,z,yaw=0)=>({x,y,z,yaw});
const tick=(s,frames=[{},{}],n=1)=>{for(let i=0;i<n;i++)R.tick(s,frames,.05);};
function duel(p,q,humans=1){
 const s=R.create({arena:A,tactical:true,humans,seed:9});s.players.slice(2).forEach(v=>v.alive=false);s.objects=[];
 Object.assign(s.players[0],p,{gun:0,ammo:12});Object.assign(s.players[1],q,{gun:0,ammo:12});s.time=6;return s;
}
test('tactical V15 is opt-in on high-ground arena only; original modes and practice retain the old state contract',()=>{
 const s=R.create({arena:A,tactical:true,humans:2});
 a.equal(s.tactical,true);a.equal(s.players.filter(p=>p.tactics).length,6);
 a.ok(s.players.every(p=>p.combatMotion));
 a.equal(R.create({arena:A}).tactical,undefined);
 a.equal(R.create({arena:K.combatArena,tactical:true}).tactical,undefined);
 a.equal(R.create({tactical:true}).tactical,undefined);
 const practice=K.init(R.create({humans:2}),{highGround:true});
 a.equal(practice.tactical,undefined);a.equal(Object.keys(practice.players[0].visits).length,8);
});
test('six rivals reserve distinct walkable deployment destinations spanning three tiers without damage or shared enemies',()=>{
 const s=R.create({arena:A,tactical:true,humans:2,seed:42});tick(s);
 const rivals=s.players.slice(2),goals=rivals.map(p=>p.tactics.goal);
 a.ok(goals.every(Boolean));a.equal(new Set(goals.map(q=>[q.x,q.y,q.z].join(','))).size,6);
 a.deepEqual([...new Set(goals.map(q=>q.y))].sort((x,y)=>x-y),[0,4,12]);
 for(const p of rivals){a.equal(p.tactics.intent,'deploy');a.equal(p.tactics.memory,null);a.ok(A.route(p,p.tactics.goal).length);}
 tick(s,[{},{}],50);a.ok(s.players.every(p=>p.hp===100&&p.shield===75&&p.alive));
});
test('upper ambush has a bounded reaction delay before a real same-level hit',()=>{
 const s=duel(point(6,12,9.5,Math.PI/2),point(-6,12,9.5,-Math.PI/2)),p=s.players[1],q=s.players[0];
 tick(s);a.equal(p.tactics.intent,'ambush');a.equal(p.ammo,12);a.equal(q.shield,75);
 const reaction=p.tactics.reactAt;a.ok(reaction-s.time>=.24&&reaction-s.time<=.43);
 tick(s,[{}],4);a.equal(p.ammo,12);a.equal(q.shield,75);
 tick(s,[{}],4);a.equal(p.ammo,11);a.equal(q.shield,58);
});
test('rivals remain free-for-all: two AI hunters can damage one another',()=>{
 const s=R.create({arena:A,tactical:true,humans:1,seed:3});s.objects=[];s.time=6;
 for(const p of s.players)p.alive=[0,2,3].includes(p.id);
 Object.assign(s.players[0],point(0,0,-19),{disguise:1});
 Object.assign(s.players[2],point(-6,12,9.5,-Math.PI/2),{gun:0,ammo:12});
 Object.assign(s.players[3],point(6,12,9.5,Math.PI/2),{gun:0,ammo:12});
 tick(s,[{}],14);
 a.ok(s.players[2].shield<75&&s.players[3].shield<75);
 a.equal(s.players[0].shield,75);
});
test('concealed opponents are not tracked through walls or by their live coordinates; last-seen memory expires',()=>{
 const s=duel(point(0,0,-4,Math.PI),point(0,0,4,0)),q=s.players[0],p=s.players[1];
 tick(s);const seen={...p.tactics.memory};a.equal(seen.z,-4);
 Object.assign(q,point(-18,0,-7),{disguise:1,moving:false,reveal:0});
 tick(s,[{}],8);a.deepEqual(p.tactics.memory,seen);
 a.notEqual(p.tactics.memory.x,q.x);a.equal(q.shield,75);
 tick(s,[{}],85);a.equal(p.tactics.memory,null);a.equal(q.shield,75);
 const blocked=duel(point(0,12,9.5),point(0,0,11));
 a.equal(A.sight(blocked.players[1],blocked.players[0]),false);
 tick(blocked,[{}],8);a.equal(blocked.players[1].tactics.memory,null);
 a.equal(blocked.players[0].shield,75);
});
test('defender repositions around a blocked prop rather than taking repeated backlash',()=>{
 const s=duel(point(0,0,-4,Math.PI),point(0,0,4,0)),p=s.players[1];
 s.objects=[{id:0,type:1,x:0,y:0,z:0}];
 tick(s);a.equal(p.tactics.intent,'flank');a.equal(p.ammo,12);a.equal(p.shield,75);
 a.ok(p.tactics.goal);a.ok(A.route(p,p.tactics.goal).length);
 tick(s,[{}],8);a.equal(p.ammo,12);a.equal(p.shield,75);
});
test('low-shield retreat uses a reachable first leg away from the threat and actually increases separation',()=>{
 const s=duel(point(0,0,-4,Math.PI),point(0,0,4,0)),p=s.players[1],q=s.players[0];p.shield=8;p.ammo=1;
 const before=A.distance(p,q);tick(s);a.equal(p.tactics.intent,'retreat');
 const path=p.navigation.path,first=path.find(n=>A.distance(p,n)>.6);a.ok(first);
 a.ok(A.distance(first,q)>=before-.4,JSON.stringify(path));
 a.ok(A.canWalk(p,first));a.ok(p.tactics.retreatUntil>s.time);
 tick(s,[{}],45);a.ok(A.distance(p,q)>before+2,JSON.stringify(p));
 a.equal(p.ammo,gun.clip);a.equal(p.reload,0);
 a.ok(!s.events.some(e=>e.type==='FIRE'&&e.player===p.id));
 a.equal(A.occupied(p.x,p.y,p.z),false);
});
test('empty magazine triggers existing reload timing and does not fire prematurely',()=>{
 const s=duel(point(0,0,-19),point(0,0,4)),p=s.players[1];s.players[0].disguise=1;p.ammo=0;
 tick(s);a.equal(p.tactics.intent,'reload');a.equal(p.reload,gun.reload);a.equal(p.ammo,0);
 tick(s,[{}],10);a.ok(p.reload>0);a.equal(p.ammo,0);
 tick(s,[{}],15);a.equal(p.ammo,gun.clip);a.equal(p.reload,0);a.equal(s.players[0].shield,75);
});
test('storm evacuation overrides an upper ambush and returns a living bot to ground using real ticks',()=>{
 const s=duel(point(0,0,-5),point(0,12,9.5,-Math.PI/2)),p=s.players[1];s.players[0].disguise=1;s.time=61;
 let low=12;
 for(let i=0;i<420&&p.alive&&s.phase==='running';i++){tick(s,[{}]);low=Math.min(low,p.y);a.equal(A.occupied(p.x,p.y,p.z),false);if(p.y<.1)break;}
 a.ok(low<.1,JSON.stringify({p,low}));a.ok(p.alive);
});
test('three complete deterministic seeded matches exercise all three levels and bounded tactical states',()=>{
 const all=new Set();
 for(const seed of [1,42,77]){
  const s=R.create({arena:A,tactical:true,humans:2,seed}),tiers=new Set();
  for(let i=0;i<4900&&s.phase==='running';i++){
   tick(s);
   for(const p of s.players.filter(p=>p.alive)){
    a.ok([p.x,p.y,p.z,p.hp,p.shield,p.ammo,...Object.values(p.combatMotion)].every(Number.isFinite));
    a.equal(A.occupied(p.x,p.y,p.z),false);
    a.ok(Math.abs(p.combatMotion.aimPitch)<=.611);
    if(p.tactics){all.add(p.tactics.intent);tiers.add(p.y>=11.85?12:p.y>=3.85?4:0);}
   }
  }
  a.equal(s.phase,'ended');a.deepEqual([...tiers].sort((x,y)=>x-y),[0,4,12],String(seed));
  a.ok(s.events.length<=24&&s.ripples.length<=32&&s.tracers.length<=32);
 }
 for(const intent of ['deploy','climb','ambush','defend','flank','retreat','reload','search','evacuate'])a.ok(all.has(intent),intent);
});
test('animation locomotion follows actual travelled distance and ramp slope, stopping when collision blocks motion',()=>{
 const s=duel(point(3.3,4,4.7,-Math.PI/2),point(0,0,-19),2),p=s.players[0];
 tick(s,[{forward:1},{}],12);a.ok(p.y>4);a.ok(p.combatMotion.slope>0);a.ok(p.combatMotion.speed>0);
 const phase=p.combatMotion.phase;tick(s,[{},{}],2);a.equal(p.combatMotion.speed,0);a.equal(p.combatMotion.phase,phase);
 Object.assign(p,point(19.9,12,7.1,-Math.PI/2));tick(s,[{forward:1},{}],15);
 a.equal(p.combatMotion.speed,0);const blockedPhase=p.combatMotion.phase;
 tick(s,[{forward:1},{}],3);a.equal(p.combatMotion.phase,blockedPhase);a.equal(A.occupied(p.x,p.y,p.z),false);
});
test('real fire, reload, melee, dash and hit actions drive separate combat animation channels',()=>{
 const s=duel(point(0,4,4.7,-Math.PI/2),point(19.1,12,4.7),2),p=s.players[0],q=s.players[1];
 tick(s,[{actions:['fire']},{}]);a.equal(p.ammo,11);a.equal(p.combatMotion.fire,.12);a.ok(p.combatMotion.aimPitch>0);a.ok(q.combatMotion.hurt>0);
 tick(s,[{},{}],4);a.equal(p.combatMotion.fire,0);
 tick(s,[{actions:['reload']},{}]);a.equal(p.reload,gun.reload);
 tick(s,[{actions:['fire']},{}]);a.equal(p.ammo,11);a.equal(p.combatMotion.fire,0);
 tick(s,[{},{}],25);a.equal(p.ammo,12);
 tick(s,[{actions:['melee']},{}]);a.equal(p.melee,.7);a.equal(p.combatMotion.fire,0);
 tick(s,[{actions:['dash']},{}]);a.equal(p.combatMotion.dash,.2);
});
global.THREE=T;require('../js/dead-ringer-world.js');require('../js/dead-ringer-royale-art.js');
function fixture(fn){
 const old=global.document,nop=()=>{},grad=()=>({addColorStop:nop});
 const ctx={fillRect:nop,beginPath:nop,moveTo:nop,lineTo:nop,closePath:nop,stroke:nop,fill:nop,save:nop,restore:nop,clip:nop,rect:nop,translate:nop,createLinearGradient:grad,createRadialGradient:grad,fillText:nop,strokeText:nop,measureText(){return {width:30}}};
 global.document={createElement(){return {width:0,height:0,getContext(){return ctx}}}};
 const art=global.DeadRingerRoyaleArt.create(T);
 try{fn(art)}finally{art.dispose();if(old===undefined)delete global.document;else global.document=old;}
}
test('both existing articulated rigs execute complete procedural gait, slope, strafe, reload, blade, recoil, dash and hit cycles',()=>fixture(art=>{
 for(let i=0;i<2;i++){
  const h=global.DeadRingerWorld.createHunter(i),rig=art.dress(h,i),u=h.userData;
  const p=R.create({arena:A,tactical:true,humans:1}).players[0],m=p.combatMotion;
  const frame=()=>{art.animateCombat(rig,p,1,gun);h.traverse(o=>a.ok([...o.position.toArray(),...o.rotation.toArray().slice(0,3)].every(Number.isFinite)));};
  m.speed=1;const gait=[];for(let k=0;k<=16;k++){m.phase=k/16*Math.PI*2;frame();gait.push(u.limbs.leftLeg.rotation.x);}
  a.ok(Math.max(...gait)>.3&&Math.min(...gait)<-.3);a.ok(Math.abs(gait[0]-gait[16])<1e-7);
  m.phase=0;m.slope=.6;frame();const up=u.torso.rotation.x;m.slope=-.6;frame();a.ok(up>u.torso.rotation.x);
  m.slope=0;m.strafe=1;frame();a.ok(u.limbs.leftLeg.rotation.z>.03);m.strafe=0;m.speed=0;
  const reload=[];for(let k=0;k<=8;k++){p.reload=gun.reload*(1-k/8);frame();reload.push(u.weapon.position.y);a.equal(u.flash.visible,false);}
  a.ok(Math.min(...reload)<1.04);a.equal(reload[0],1.12);a.equal(reload[8],1.12);
  const blade=[];for(let k=0;k<=8;k++){p.melee=.7*(1-k/8);frame();blade.push(u.blade.rotation.x);}
  a.ok(Math.max(...blade)>.6);a.ok(Math.abs(blade[0]-blade[8])<1e-7);
  m.aimPitch=.35;m.fire=.12;frame();a.ok(u.weapon.rotation.x>0);a.equal(u.flash.visible,true);
  m.fire=0;frame();a.equal(u.flash.visible,false);
  m.dash=.2;frame();a.ok(u.torso.rotation.x>.1);m.dash=0;frame();
  m.hurt=.14;frame();a.ok(u.torso.rotation.x>.05);m.hurt=0;frame();
  for(const id of [0,1,2]){art.equip(rig,id);frame();a.equal(rig.weapons.filter(w=>w.visible).length,1);}
 }
}));
test('combat layer is non-accumulating, preserves original pivots and resets on legacy mode switch',()=>fixture(art=>{
 const h=global.DeadRingerWorld.createHunter(0),rig=art.dress(h),u=h.userData,weapon=u.weapon,limbs=u.limbs;
 const p=R.create({arena:A,tactical:true,humans:1}).players[1];p.tactics.intent='retreat';p.reload=.5;
 Object.assign(p.combatMotion,{speed:.8,slope:.4,strafe:.9,phase:1.4});
 const snapshot=()=>[u.torso.rotation.x,u.torso.rotation.y,u.weapon.position.y,u.weapon.rotation.z,u.limbs.leftLeg.rotation.z,u.limbs.leftArm.rotation.x];
 art.animateCombat(rig,p,2,gun);const one=snapshot();art.animateCombat(rig,p,2,gun);a.deepEqual(snapshot(),one);
 a.equal(u.weapon,weapon);a.equal(u.limbs,limbs);
 art.resetCombat(rig);global.DeadRingerWorld.animateHunter(h,{time:2});
 a.equal(u.torso.rotation.y,0);a.equal(u.weapon.position.y,1.12);a.equal(u.weapon.rotation.z,0);a.equal(u.limbs.leftLeg.rotation.z,0);a.equal(u.blade.rotation.x,0);
}));
