'use strict';
const {test}=require('node:test'),a=require('node:assert/strict');
const T=require('../vendor/three-r128.min.js'),R=require('../js/dead-ringer-royale-rules.js'),K=require('../js/dead-ringer-wreck.js'),A=K.highGroundArena;
const point=(x,y,z,yaw=0)=>({x,y,z,yaw});
const tick=(s,frames=[{},{}],n=1)=>{for(let i=0;i<n;i++)R.tick(s,frames,.05);};
const duel=(p,q)=>{const s=R.create({humans:2,arena:A});s.players.slice(2).forEach(p=>p.alive=false);s.objects=[];Object.assign(s.players[0],p);Object.assign(s.players[1],q);s.time=A.grace;return s;};
function travel(p,q,step=.1){
 for(let i=0;i<1800;i++){
  const dx=q.x-p.x,dz=q.z-p.z,m=Math.hypot(dx,dz);
  if(m<.025){a.ok(Math.abs(p.y-q.y)<.06,JSON.stringify({p,q}));return;}
  const y=p.y,k=Math.min(1,step/m);
  a.ok(A.move(p,dx*k,dz*k),'blocked '+JSON.stringify({p,q}));
  a.ok(Math.abs(p.y-y)<=.12);
  a.equal(A.occupied(p.x,p.y,p.z),false);
 }
 a.fail('route timeout');
}
const circuit=[
 point(0,0,-9),point(14,0,-9),point(14,0,0),point(0,4,0),
 point(3.3,4,4.7),point(19.1,12,4.7),point(19.1,12,9.5),
 point(0,12,9.5),point(-19.1,12,9.5),point(-19.1,12,4.7),
 point(-3.3,4,4.7),point(0,4,0),point(-14,0,0)
];
test('V14 adds an immutable third tier without changing V13 base geometry or props',()=>{
 a.equal(K.HIGH,12);a.equal(K.solids.length,37);a.equal(K.supports.length,3);
 a.equal(K.highSupports.length,8);a.equal(K.highSolids.length,62);
 a.equal(K.combatArena.nodes.length,12);a.equal(K.combatArena.links.length,14);
 a.equal(K.combatArena.props.length,12);a.equal(A.props.length,16);
 a.equal(A.highGround,true);a.equal(K.combatArena.highGround,false);
 a.ok(K.solids.every(Object.isFrozen));a.ok(K.highSolids.every(Object.isFrozen));
 a.ok(K.highSolids.filter(s=>s.id.startsWith('high-')).length>0);
 const normal=R.create(),old=R.create({arena:K.combatArena}),v14=R.create({arena:A,humans:2});
 a.equal(normal.arena,undefined);a.equal(old.arena.id,'wreck-royale');a.equal(v14.arena.id,'wreck-high-royale');
 a.equal(v14.players.length,8);a.equal(v14.players.filter(p=>p.human).length,2);
 for(const p of [...v14.players,...v14.objects]){a.equal(A.occupied(p.x,p.y,p.z),false);a.ok(Math.abs(A.supportAt(p,p.x,p.z).y-p.y)<.001);}
 for(const p of v14.objects)a.equal(A.occupied(p.x,p.y,p.z,null,.7),false);
});
test('all 26 links are bidirectionally walkable on the actual 62-solid collision layout',()=>{
 a.equal(A.nodes.length,21);a.equal(A.links.length,26);
 for(const [i,j] of A.links){a.ok(A.canWalk(A.nodes[i],A.nodes[j]),i+'->'+j);a.ok(A.canWalk(A.nodes[j],A.nodes[i]),j+'->'+i);}
 for(const p of A.nodes){a.equal(A.occupied(p.x,p.y,p.z),false);a.ok(Math.abs(A.supportAt(p,p.x,p.z).y-p.y)<1e-6);}
});
test('complete circuit traverses all three tiers and descends the opposite ramp with no teleport',()=>{
 const p=point(0,0,11),heights=new Set([0]);
 for(const q of circuit){travel(p,q);heights.add(Math.round(p.y));}
 a.deepEqual([...heights].sort((x,y)=>x-y),[0,4,12]);a.equal(p.y,0);
 const reverse=point(-14,0,0);for(const q of [...circuit].reverse().slice(1))travel(reverse,q);
 a.equal(reverse.y,0);a.ok(A.distance(reverse,circuit[0])<.05);
});
test('high practice records all eight checkpoints with real tick movement; original five remain unchanged',()=>{
 const old=K.init(R.create({humans:1}));a.equal(Object.keys(old.players[0].visits).length,5);
 const s=K.init(R.create({humans:2}),{highGround:true}),p=s.players[0],q=s.players[1],before={...q};let reached=0;
 for(const dest of [{x:-1.1,y:0,z:-9},...circuit.slice(1)]){
  for(let i=0;i<2000;i++){
   const dx=dest.x-p.x,dz=dest.z-p.z,m=Math.hypot(dx,dz);if(m<.035)break;
   p.yaw=Math.atan2(-dx,-dz);
   K.tick(s,[{forward:Math.min(1,m/(4.5*.05)),actions:['fire','dash']},{}],.05);
   reached=Math.max(reached,p.y);
   a.equal(A.occupied(p.x,p.y,p.z),false);
  }
  a.ok(A.distance(p,dest)<.07,JSON.stringify({p,dest}));
 }
 a.equal(reached,12);a.equal(p.y,0);a.equal(p.hp,100);a.equal(p.ammo,12);
 a.equal(q.x,before.x);a.equal(q.y,before.y);a.equal(q.z,before.z);
 a.equal(Object.keys(p.visits).length,8);a.ok(Object.values(p.visits).every(Boolean),JSON.stringify(p.visits));
});
test('upper rails prevent stepping off, support rejects teleporting and high pylon is solid',()=>{
 const p=point(0,12,9.5);A.move(p,0,9);a.ok(p.z<10.6);a.equal(p.y,12);
 const q=point(19.1,12,7.1);A.move(q,8,0);a.ok(q.x<20.2);a.equal(q.y,12);
 a.equal(A.supportAt(point(0,0,9.5),0,9.5).y,0);
 a.equal(A.supportAt(point(0,8,9.5),0,9.5),null);
 a.equal(A.occupied(19.4,0,9.4),true);
 a.equal(K.occupied(19.4,0,9.4),false);
});
test('high platform and ramp prisms block vertical attacks, exposed equal-height shots retain damage',()=>{
 a.ok(A.segment({x:0,y:1.35,z:9.5},{x:0,y:13.35,z:9.5})<1);
 a.equal(K.segment({x:0,y:1.35,z:9.5},{x:0,y:13.35,z:9.5}),1);
 const blocked=duel(point(0,0,11,0),point(0,12,9.5));
 tick(blocked,[{actions:['fire','melee']},{}]);a.equal(blocked.players[1].shield,75);
 const s=duel(point(-6,12,9.5,-Math.PI/2),point(6,12,9.5));
 tick(s,[{actions:['fire']},{}]);a.equal(s.players[1].shield,58);a.equal(s.tracers[0].y,13.35);a.equal(s.tracers[0].ey,13.35);
 const exposed=duel(point(0,4,4.7,-Math.PI/2),point(19.1,12,4.7));
 a.equal(A.aimReachable(exposed.players[0],exposed.players[1],38),true);
 tick(exposed,[{actions:['fire']},{}]);a.equal(exposed.players[1].shield,58);
 a.equal(exposed.tracers[0].y,5.35);a.equal(exposed.tracers[0].ey,13.35);
});
test('upper props, clones and extraction remain height-aware',()=>{
 const s=duel(point(0,12,9.5,Math.PI/2),point(0,0,17));s.objects=[{id:0,type:1,x:-2,y:12,z:9.5}];
 tick(s,[{actions:['morph']},{}]);a.equal(s.players[0].disguise,1);
 tick(s,[{actions:['clone']},{}]);a.equal(s.decoys.length,1);a.equal(s.decoys[0].y,12);
 a.equal(A.inPool(point(16,12,5)),false);a.equal(A.extraction(point(0,4,0)),false);a.equal(A.extraction(point(0,12,0)),false);a.equal(A.extraction(point(0,0,0)),true);
});
test('navigation routes connect ground to high bridge and return to extraction during contraction',()=>{
 const p=point(0,0,19),goal=point(0,12,9.5),path=A.route(p,goal);a.ok(path.length>=5);
 for(const q of path)travel(p,q);
 a.equal(p.y,12);
 a.equal(A.evacuate(p,20),true);a.equal(A.evacuate(p,21),false);a.equal(K.combatArena.evacuate(p,20),false);
 a.equal(A.evacuate(point(0,4,0),20),true);
 for(let i=0;i<100;i++)a.equal(A.goal(()=>i/100,20).y,0);
 const down=A.route(p,point(0,0,0));a.ok(down.length>=5);
 for(const q of down)travel(p,q);
 a.equal(p.y,0);a.ok(A.extraction(p));
});
test('live AI simulation ascends upper ramp toward high goal and seeks ground in late storm',()=>{
 const s=R.create({arena:A,humans:1,seed:9}),bot=s.players[1];s.players.slice(2).forEach(p=>p.alive=false);s.objects=[];
 Object.assign(s.players[0],point(0,0,-20));s.players[0].disguise=1;s.players[0].moving=false;
 Object.assign(bot,point(3.3,4,4.7,-Math.PI/2));bot.goal=point(19.1,12,4.7);bot.think=30;
 let maxY=0;for(let i=0;i<160;i++){tick(s,[{}]);maxY=Math.max(maxY,bot.y);a.equal(A.occupied(bot.x,bot.y,bot.z),false);}
 a.ok(maxY>=11.9,'bot height '+maxY);
 // Controlled late-storm setup: keep the human inside the ring; measure the actual bot tick route.
 Object.assign(bot,point(0,12,9.5,-Math.PI/2));bot.navigation=null;bot.goal=point(0,12,9.5);bot.think=30;bot.hp=100;bot.shield=75;bot.pressure=100;bot.disguise=null;bot.anchored=false;
 Object.assign(s.players[0],point(0,0,-5));s.players[0].disguise=1;s.time=61;s.phase='running';
 let minY=12;for(let i=0;i<420&&bot.alive&&s.phase==='running';i++){tick(s,[{}]);minY=Math.min(minY,bot.y);a.equal(A.occupied(bot.x,bot.y,bot.z),false);if(bot.y<.1)break;}
 a.ok(minY<.1,'AI failed to evacuate high route: '+JSON.stringify({x:bot.x,y:bot.y,z:bot.z,minY,alive:bot.alive,navigation:bot.navigation}));
});
test('source scene creates every V14 collision prism with matching actual Three.js bounds',()=>{
 const scene=new T.Scene(),w=K.build(T,scene,{pixel:1,detail:0,segments:64},{competitive:true,highGround:true});
 scene.updateMatrixWorld(true);
 const meshes=w.group.children.filter(o=>o.userData.wreckSolid);a.equal(meshes.length,K.highSolids.length);
 for(const o of K.highSolids){
  const m=meshes.find(x=>x.userData.wreckSolid===o.id);a.ok(m,o.id);
  const b=new T.Box3().setFromObject(m),y0=o.y0+Math.min(o.offset+o.slope*o.x0,o.offset+o.slope*o.x1),y1=o.y1+Math.max(o.offset+o.slope*o.x0,o.offset+o.slope*o.x1);
  for(const [x,y] of [[b.min.x,o.x0],[b.max.x,o.x1],[b.min.z,o.z0],[b.max.z,o.z1],[b.min.y,y0],[b.max.y,y1]])a.ok(Math.abs(x-y)<.00001,o.id+' '+x+' != '+y);
 }
 a.ok(w.group.children.length<340);
 w.update(1,18,true);a.equal(w.group.children.find(x=>x.userData.wreckScenicWall).scale.x,18);a.equal(w.group.children.find(x=>x.userData.wreckExtraction).visible,true);
 w.dispose();a.ok(!scene.children.includes(w.group));
 const old=K.build(T,scene,{pixel:1,detail:0,segments:64},{competitive:true});a.equal(old.group.children.filter(o=>o.userData.wreckSolid).length,37);old.dispose();
});
test('seeded high-ground matches end with valid finite actors and bounded effects',()=>{
 for(const seed of [1,42,77]){
  const s=R.create({humans:2,arena:A,seed});
  for(let i=0;i<4900&&s.phase==='running';i++){
   tick(s,[{},{}]);
   for(const p of s.players.filter(x=>x.alive)){a.ok([p.x,p.y,p.z,p.hp,p.shield].every(Number.isFinite));a.equal(A.occupied(p.x,p.y,p.z),false);}
  }
  a.equal(s.phase,'ended');a.ok(s.events.length<=24&&s.ripples.length<=32&&s.tracers.length<=32);
 }
});
test('stalled high-ground navigation recovers an unreachable cached waypoint',()=>{
 const s=R.create({arena:A,humans:1,seed:3}),p=s.players[1];s.players.slice(2).forEach(q=>q.alive=false);s.objects=[];
 Object.assign(s.players[0],point(0,0,-20));s.players[0].disguise=1;
 Object.assign(p,point(0,4,5));const goal=point(19.1,12,9.5);
 s.time=10;p.goal=goal;p.think=30;
 p.navigation={goal,path:[goal],index:0,retryAt:6,progressIndex:0,progressDistance:A.distance(p,goal),progressAt:5};
 a.equal(A.canWalk(p,goal),false);
 const old=p.navigation;tick(s,[{}]);a.notEqual(p.navigation,old);
 a.ok(p.navigation.path.length>1);
 a.ok(A.canWalk(p,p.navigation.path[0]));
});
