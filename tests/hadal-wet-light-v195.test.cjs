'use strict';
const {test}=require('node:test'),a=require('node:assert/strict');
const T=require('../vendor/three-r128.min.js'),K=require('../js/dead-ringer-wreck.js');
require('../js/dead-ringer-cpu-renderer.js');
const cfg={pixel:1,detail:0,segments:64};
const make=(options={})=>K.build(T,new T.Scene(),cfg,{highGround:true,competitive:true,visualPass:true,cinematicPass:true,depthPass:true,architecturePass:true,basaltPass:true,...options});
const snapshot=w=>w.group.children.map(o=>[o.name,o.type,o.position.toArray(),o.rotation.toArray(),o.scale.toArray(),o.count||0,o.geometry?Array.from(o.geometry.attributes.position.array):null,o.instanceMatrix?Array.from(o.instanceMatrix.array):null,o.material?.color?.toArray(),o.material?.roughness,o.intensity]);
test('wet-light pass only tags existing basalt rocks, leaving geometry and material budgets unchanged',()=>{
 const old=make(),next=make({wetLightPass:true}),classic=make({depthPass:false,wetLightPass:true}),legacy=make({highGround:false,wetLightPass:true}),noBasalt=make({basaltPass:false,wetLightPass:true});
 try{
  a.equal(next.wetLightPass,true);a.equal(next.group.userData.v195WetLight,true);
  const tagged=next.group.children.filter(o=>o.userData.v195WetRock);
  a.equal(tagged.length,24);a.ok(tagged.every(o=>o.userData.wreckScenicRock&&o.userData.v194Basalt));
  a.deepEqual(snapshot(next),snapshot(old));
  for(const key of ['geometry','material'])a.equal(new Set(next.group.children.map(o=>o[key]).filter(Boolean)).size,new Set(old.group.children.map(o=>o[key]).filter(Boolean)).size);
  for(const w of [old,classic,legacy,noBasalt]){
   a.equal(w.wetLightPass,false);a.equal(w.group.userData.v195WetLight,undefined);
   a.ok(!w.group.children.some(o=>o.userData.v195WetRock));
  }
 }finally{for(const w of [old,next,classic,legacy,noBasalt])w.dispose();}
});
test('directional rock shading is world anchored, bounded and isolated from inspection and other meshes',()=>{
 const nop=()=>{};let fills=[],paint;
 const grad=(...v)=>{a.ok(v.every(Number.isFinite));return {stops:[],addColorStop(n,c){a.ok(Number.isFinite(n));this.stops.push(c)}}};
 const ctx={fillRect:nop,beginPath:nop,moveTo:nop,lineTo:nop,closePath:nop,stroke:nop,fill(){fills.push(paint)},save:nop,restore:nop,clip:nop,rect:nop,translate:nop,transform:nop,drawImage:nop,createLinearGradient:grad,createRadialGradient:grad};
 Object.defineProperty(ctx,'fillStyle',{set(v){paint=v}});
 const scene=new T.Scene(),group=new T.Group();scene.add(group);
 group.userData.v17Atmosphere=group.userData.v191Atmosphere=group.userData.v195WetLight=true;
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,0,2,0],3));geo.computeVertexNormals();
 const mat=new T.MeshStandardMaterial({color:0x37535c,side:T.DoubleSide});mat.userData.v191Environment=true;
 const mesh=new T.Mesh(geo,mat);mesh.userData.v195WetRock=true;group.add(mesh);
 const r=global.DeadRingerCpuRenderer.create(T,{getContext:()=>ctx}),cam=new T.PerspectiveCamera(68,1.5,.1,100);
 const draw=x=>{fills=[];cam.position.set(x,0,7);cam.lookAt(0,0,0);r.render(scene,cam);a.equal(r.getStats().polygons,1);return fills.at(-1)};
 try{
  r.setSize(720,480);r.setViewport(0,0,720,480);
  const lit=draw(3);a.equal(lit.stops.length,3);
  a.deepEqual(draw(-3).stops,lit.stops);
  mesh.rotation.y=Math.PI;const dark=draw(3);a.equal(dark.stops.length,3);
  const brightness=c=>c.match(/\d+/g).map(Number).reduce((x,y)=>x+y,0);
  a.ok(brightness(lit.stops[1])>brightness(dark.stops[1]));
  mesh.rotation.y=0;group.userData.v195WetLight=false;const base=draw(3);a.equal(typeof base,'string');
  group.userData.v195WetLight=true;mesh.userData.v195WetRock=false;a.equal(draw(3),base);
  mesh.userData.v195WetRock=true;scene.userData.inspection=true;a.equal(typeof draw(3),'string');
  delete scene.userData.inspection;group.userData.v191Atmosphere=false;a.equal(typeof draw(3),'string');
 }finally{r.dispose();geo.dispose();mat.dispose();}
});
