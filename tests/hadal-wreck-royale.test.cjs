'use strict';
const {test}=require('node:test'),a=require('node:assert/strict');
const T=require('../vendor/three-r128.min.js'),R=require('../js/dead-ringer-royale-rules.js'),K=require('../js/dead-ringer-wreck.js'),A=K.combatArena;
require('../js/dead-ringer-basin-world.js');
const tick=(s,frames=[{},{}],n=1)=>{for(let i=0;i<n;i++)R.tick(s,frames,.05);};
function duel(p,q){
 const s=R.create({arena:A,humans:2});s.players.slice(2).forEach(x=>x.alive=false);s.objects=[];
 Object.assign(s.players[0],p);Object.assign(s.players[1],q);s.time=A.grace;return s;
}
const place=(x,y,z,yaw=0)=>({x,y,z,yaw});
test('optional Wreck Royale has eight legal starts, twelve supported props, all six families and independent local selection',()=>{
 const s=R.create({arena:A,humans:2,seed:13,loadouts:[0,2]});
 a.equal(s.radius,24);a.equal(s.players.filter(p=>p.alive).length,8);a.equal(s.players.filter(p=>p.human).length,2);
 a.equal(s.players[1].gun,2);a.equal(s.objects.length,12);a.equal(new Set(s.objects.map(o=>o.type)).size,6);
 for(const p of [...s.players,...s.objects]){
  a.equal(K.occupied(p.x,p.y,p.z),false);a.equal(K.supportAt(p,p.x,p.z).y,p.y);
 }
 a.equal(s.objects.filter(p=>p.y===4).length,2);
 for(const p of s.players)for(const o of s.objects)a.ok(A.distance(p,o)>1.2);
 const normal=R.create({humans:1});a.equal(normal.arena,undefined);a.equal(normal.radius,48);a.equal(normal.players[0].z,40);
 const preview=K.init(R.create({humans:2}));a.equal(preview.arena,undefined);a.equal(preview.players.filter(p=>p.alive).length,2);
});
test('combat movement climbs the exact wreck ramps; other player stays independent',()=>{
 const s=duel(place(14,0,0,Math.PI/2),place(0,0,-14)),p=s.players[0],q=s.players[1];
 tick(s,[{forward:1},{}],46);a.ok(p.x<.25&&p.x>-.3);a.equal(p.y,4);a.equal(q.z,-14);a.equal(q.y,0);
 tick(s,[{forward:1},{}],47);a.ok(p.x<-13.7);a.equal(p.y,0);a.ok(!K.occupied(p.x,p.y,p.z));
});
test('same-level fire retains the original gun damage and vertical tracer is correctly aligned',()=>{
 const s=duel(place(0,0,4),place(0,0,-4));tick(s,[{actions:['fire']},{}]);
 a.equal(s.players[1].shield,58);a.equal(s.players[0].ammo,11);
 a.equal(s.tracers[0].y,1.35);a.equal(s.tracers[0].ey,1.35);
});
test('deck and bulkheads block otherwise horizontally aligned shots and morph queries',()=>{
 const s=duel(place(0,0,4),place(0,4,-4));tick(s,[{actions:['fire']},{}]);a.equal(s.players[1].shield,75);
 const b=duel(place(3,0,3.7),place(3,0,1.5));tick(b,[{actions:['fire']},{}]);a.equal(b.players[1].shield,75);
 const m=duel(place(0,0,0),place(0,0,15));m.objects=[{id:0,type:0,x:0,y:4,z:0}];
 tick(m,[{actions:['morph']},{}]);a.equal(m.players[0].disguise,null);
});
test('bounded elevation assist hits exposed deck targets only within horizontal aim and pitch limit',()=>{
 const s=duel(place(14,0,0,Math.PI/2),place(0,4,0));tick(s,[{actions:['fire']},{}]);
 a.equal(s.players[1].shield,58);a.equal(s.tracers[0].ey,5.35);
 const off=duel(place(14,0,0,Math.PI/2),place(0,4,1.5));tick(off,[{actions:['fire']},{}]);a.equal(off.players[1].shield,75);
 const close=duel(place(0,0,0),place(0,4,-.4));a.equal(R.firstHit(close,close.players[0],38,.78).best,null);
});
test('melee and charged mine do not damage players across the solid deck',()=>{
 const s=duel(place(0,0,0),place(0,4,-.8));tick(s,[{actions:['melee']},{}]);a.equal(s.players[1].shield,75);
 const p=s.players[0];p.disguise=0;p.anchored=true;p.anchorTime=1;p.morph=0;
 tick(s,[{actions:['morph']},{}]);a.equal(s.players[1].shield,75);a.equal(p.disguise,null);a.ok(p.surge>2);
});
test('deck morph and clone preserve level, and world props retain the innocent-prop shield tax',()=>{
 const s=duel(place(0,4,1),place(0,0,12));s.objects=[{id:0,type:1,x:0,y:4,z:-1}];tick(s,[{actions:['morph']},{}]);a.equal(s.players[0].disguise,1);
 tick(s,[{actions:['clone']},{}]);a.equal(s.decoys.length,1);a.equal(s.decoys[0].y,4);a.equal(s.decoys[0].owner,0);
 const b=duel(place(0,4,4),place(0,4,-4));b.objects=[{id:0,type:1,x:0,y:4,z:0}];tick(b,[{actions:['fire']},{}]);a.equal(b.players[0].shield,71);a.equal(b.players[1].shield,75);
});
test('all graph connections are bidirectionally walkable and a cross-floor route traverses a ramp',()=>{
 for(const [i,j] of A.links){a.ok(A.canWalk(A.nodes[i],A.nodes[j]),i+'->'+j);a.ok(A.canWalk(A.nodes[j],A.nodes[i]),j+'->'+i);}
 const p=place(0,0,19),goal=place(0,4,-4),path=A.route(p,goal);a.ok(path.length>2);
 for(const next of path){a.ok(A.canWalk(p,next));K.move(p,next.x-p.x,next.z-p.z);a.ok(A.distance(p,next)<.08);a.ok(!K.occupied(p.x,p.y,p.z));}
 a.equal(p.y,4);a.ok(A.distance(p,goal)<.08);
});
test('real AI tick navigates an access ramp toward a selected deck goal',()=>{
 const s=R.create({arena:A,humans:1,seed:9});s.players.slice(2).forEach(p=>p.alive=false);s.objects=[];
 const human=s.players[0],bot=s.players[1];
 Object.assign(human,place(0,0,-20));human.disguise=1;human.moving=false;
 Object.assign(bot,place(14,0,0,Math.PI/2));bot.goal=place(0,4,0);bot.think=20;
 let maxY=0;for(let i=0;i<100;i++){tick(s,[{}]);maxY=Math.max(maxY,bot.y);a.equal(K.occupied(bot.x,bot.y,bot.z),false);}
 a.ok(maxY>=3.9,'AI never reached the deck: '+JSON.stringify({x:bot.x,y:bot.y,z:bot.z,goal:bot.goal,navigation:bot.navigation}));
});
test('storm contracts from 24 to 8 metres, damages outside players, extraction is lower-level only',()=>{
 const s=duel(place(0,4,0),place(0,0,19));s.time=170;tick(s);a.ok(s.radius<10);a.ok(s.players[1].shield<75);a.equal(s.beacon.owner,null);
 Object.assign(s.players[1],place(0,0,0));tick(s,[{},{}],81);a.equal(s.phase,'ended');a.equal(s.winner,1);
 const b=duel(place(0,0,0),place(0,0,2));b.time=170;tick(b,[{},{}],100);a.equal(b.phase,'running');a.equal(b.beacon.owner,null);
});
test('competitive wreck reuses source meshes and prop kit, storm and ground ring follow game state, training stays fixed',()=>{
 const scene=new T.Scene(),world=K.build(T,scene,{pixel:1,detail:0,segments:64},{competitive:true});
 const wall=world.group.children.find(x=>x.userData.wreckScenicWall),ring=world.group.children.find(x=>x.userData.wreckExtraction);
 a.equal(wall.scale.x,24);a.equal(ring.position.y,.085);a.equal(ring.visible,false);
 world.update(1,10,true);a.equal(wall.scale.x,10);a.equal(wall.material.uniforms.radius.value,10);a.equal(ring.visible,true);
 const old=global.document;global.document={createElement(){return {getContext(){return {fillRect(){},beginPath(){},moveTo(){},lineTo(){},stroke(){}}}}}};
 try{
  const kit=global.DeadRingerBasinWorld.build(T,scene,{rules:R,propsOnly:true});
  a.equal(kit.group.children.length,0);
  for(let i=0;i<6;i++){const prop=kit.prop(i);a.ok(prop.children.length>0);a.ok(prop.children.every(o=>o.geometry&&o.material));}
  kit.dispose();a.ok(!scene.children.includes(kit.group));
 }finally{global.document=old}
 world.dispose();a.ok(!scene.children.includes(world.group));
 const preview=K.build(T,scene,{pixel:1,detail:0,segments:64});preview.update(1,10,true);a.equal(preview.group.children.find(x=>x.userData.wreckScenicWall).scale.x,29);a.equal(preview.group.children.some(x=>x.userData.wreckExtraction),false);preview.dispose();
});
test('seeded competitive wreck matches end with finite, collision-valid actors and bounded effects',()=>{
 for(const seed of [1,42,77]){
  const s=R.create({arena:A,humans:2,seed});
  for(let i=0;i<4900&&s.phase==='running';i++){
   tick(s,[{},{}]);
   for(const p of s.players.filter(p=>p.alive)){a.ok([p.x,p.y,p.z,p.hp,p.shield].every(Number.isFinite));a.equal(K.occupied(p.x,p.y,p.z),false);}
  }
  a.equal(s.phase,'ended');a.ok(s.events.length<=24&&s.ripples.length<=32&&s.tracers.length<=32);
 }
});
test('clone placement cannot teleport through a solid hull even when the far endpoint is empty',()=>{
 const s=duel(place(3.8,0,-3.3,-Math.PI/2),place(0,0,16)),p=s.players[0];
 a.equal(K.occupied(p.x,p.y,p.z),false);
 a.equal(K.occupied(5.4,0,-3.3,null,.7),false);
 p.disguise=1;tick(s,[{actions:['clone']},{}]);
 a.equal(s.decoys.length,0);a.equal(p.pressure,100);a.equal(p.clone,0);
});
test('height-aware aim range rejects steep or blocked sightlines while allowing exposed ramp shots',()=>{
 a.equal(A.aimReachable(place(14,0,0),place(0,4,0),38),true);
 a.equal(A.aimReachable(place(0,0,0),place(0,4,-.5),38),false);
 a.equal(A.aimReachable(place(14,0,0),place(0,4,0),10),false);
 a.equal(A.aimReachable(place(14,0,0),place(0,4,0),38,true),false);
});
test('fair four-second deployment permits movement but blocks attacks and damage for every contestant',()=>{
 const s=duel(place(0,0,4),place(0,0,-4)),p=s.players[0],q=s.players[1];s.time=0;
 tick(s,[{forward:1,actions:['fire','melee']},{}],4);
 a.ok(p.z<4);a.equal(p.ammo,12);a.equal(q.shield,75);a.equal(s.tracers.length,0);
 p.disguise=0;p.anchored=true;p.anchorTime=1;p.morph=0;
 tick(s,[{actions:['morph']},{}]);a.equal(q.shield,75);
 s.time=A.grace;tick(s,[{actions:['fire']},{}]);
 a.equal(p.ammo,11);a.ok(q.shield<75);
});
test('deployment countdown does not alter ordinary basin combat or preview immunity',()=>{
 const normal=R.create({humans:2});normal.players.slice(2).forEach(p=>p.alive=false);normal.objects=[];
 Object.assign(normal.players[0],{x:0,z:4,yaw:0});Object.assign(normal.players[1],{x:0,z:-4});
 tick(normal,[{actions:['fire']},{}]);a.equal(normal.players[1].shield,58);
 const s=R.create({arena:A,humans:1,seed:1});
 for(let i=0;i<60;i++)tick(s,[{}]);
 a.ok(s.players.every(p=>p.alive&&p.hp===100&&p.shield===75));
 a.equal(s.players[0].ammo,R.guns[s.players[0].gun].clip);
});
