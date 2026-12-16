'use strict';
const {test}=require('node:test'),a=require('node:assert/strict');
const T=require('../vendor/three-r128.min.js'),R=require('../js/dead-ringer-royale-rules.js'),K=require('../js/dead-ringer-wreck.js'),W=require('../js/dead-ringer-tidal.js');
require('../js/dead-ringer-cpu-renderer.js');
test('three named compartments are connected by clear full-height portals; solid bulkheads block side rays',()=>{
 a.deepEqual(K.rooms.map(x=>x.id),['cargo','engineering','control']);
 for(const [z,room] of [[5,'cargo'],[0,'engineering'],[-5,'control']])a.equal(K.roomAt({x:0,y:0,z}).id,room);
 a.equal(K.roomAt({x:0,y:4,z:0}),null);
 const p={x:-1.1,y:0,z:11};
 for(let i=0;i<440;i++)K.move(p,0,-.05);
 a.ok(p.z< -10.9);a.equal(p.y,0);
 for(const z of [-2.6,2.6]){
  a.equal(K.segment({x:0,y:1.55,z:z+1},{x:0,y:1.55,z:z-1}),1);
  a.ok(K.segment({x:3.25,y:2.5,z:z+1},{x:3.25,y:2.5,z:z-1})<1);
  a.ok(K.segment({x:0,y:3.1,z:z+1},{x:0,y:3.1,z:z-1})<1);
 }
});
test('new machinery and deck cargo are solid and remain clear of the two access ramp routes',()=>{
 const p={x:0,y:0,z:0};K.move(p,5,0);a.ok(p.x<2.2&&p.x>1.5);
 const q={x:0,y:4,z:-4.8};K.move(q,5,0);a.ok(q.x<2.3);
 const deck={x:14,y:0,z:0};K.move(deck,-28,0);a.ok(deck.x<-13.9);a.equal(deck.y,0);
});
test('coastal pool footsteps spawn bounded preview-only splashes; idle and dry travel do not',()=>{
 const s=K.init(R.create({humans:2})),p=s.players[0],q=s.players[1];
 Object.assign(p,{x:-16,y:0,z:-3,yaw:0});
 const hull=p.hp,ammo=p.ammo;K.tick(s,[{forward:1},{}],.05);
 a.equal(s.wreckSplashes.length,1);a.equal(s.wreckSplashes[0].id,0);
 for(let i=0;i<120;i++)K.tick(s,[{},{}],.05);
 a.equal(s.wreckSplashes.length,0);
 a.equal(q.x,1.1);a.equal(q.z,11);a.equal(p.hp,hull);a.equal(p.ammo,ammo);a.equal(s.ripples.length,0);
 a.equal(K.poolAt(0,0),null);a.ok(K.poolAt(16,5));
 Object.assign(p,{x:0,y:0,z:9,yaw:0});K.tick(s,[{forward:1},{}],.05);a.equal(s.wreckSplashes.length,0);
 const ordinary=R.create({humans:1});a.equal(ordinary.wreckSplashes,undefined);
});
test('actual wreck scene uses bounded optical water, weathered materials and source-aligned collision; releases resources',()=>{
 const scene=new T.Scene(),w=K.build(T,scene,{pixel:1,detail:0,segments:64});
 const children=w.group.children,solids=children.filter(x=>x.userData.wreckSolid),pools=children.filter(x=>x.userData.wreckWater),wall=children.find(x=>x.userData.wreckScenicWall);
 a.equal(solids.length,K.solids.length);
 a.equal(pools.length,2);a.deepEqual(pools.map(x=>[x.position.x,x.position.z,x.geometry.parameters.radius]),K.pools);
 a.ok(wall.material.isShaderMaterial);a.equal(wall.geometry.parameters.height,200);
 a.equal(wall.scale.x,29);a.equal(pools[0].material.fragmentShader,W.poolFragment);
 a.equal(solids.filter(x=>x.material.map?.isDataTexture).length,solids.length);
 a.ok(children.length<260);
 const fittings=children.filter(x=>x.userData.wreckDressing);a.ok(fittings.length>0&&fittings.length<=10&&fittings.every(x=>x.isInstancedMesh));a.ok(fittings.reduce((n,x)=>n+x.count,0)>80);
 const splash=children.filter(x=>x.userData.wreckSplash);a.equal(splash.length,12);
 w.update(1,24,false,{wreckSplashes:[{x:-16,z:-5,start:.8,id:0}]});
 a.equal(splash.filter(x=>x.visible).length,1);a.ok(splash[0].geometry.attributes.position.array.every(Number.isFinite));
 a.equal(pools[0].material.uniforms.time.value,1);a.equal(wall.material.uniforms.time.value,1);a.equal(wall.scale.x,29);
 w.update(2,24,false,{wreckSplashes:[]});a.equal(splash.filter(x=>x.visible).length,0);
 let disposed=0;const textures=new Set(solids.map(o=>o.material.map));for(const t of textures)t.addEventListener('dispose',()=>disposed++);
 w.dispose();a.equal(disposed,textures.size);a.equal(scene.children.includes(w.group),false);
});
