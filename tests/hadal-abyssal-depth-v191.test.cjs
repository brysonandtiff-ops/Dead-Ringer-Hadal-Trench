'use strict';
const {test}=require('node:test'),a=require('node:assert/strict');
const T=require('../vendor/three-r128.min.js'),K=require('../js/dead-ringer-wreck.js'),R=require('../js/dead-ringer-royale-rules.js');
require('../js/dead-ringer-cpu-renderer.js');
const D=require('../js/dead-ringer-tidal.js'),C=global.DeadRingerCpuRenderer,cfg={pixel:1,detail:0,segments:64};
const make=(scene,depthPass=false,options={})=>K.build(T,scene,cfg,{highGround:true,competitive:true,visualPass:true,cinematicPass:true,depthPass,...options});
const materialSet=w=>{const s=new Set();w.group.traverse(o=>{if(o.material)s.add(o.material)});return [...s];};
const snapshot=w=>{const a=[];w.group.traverse(o=>{if(o.geometry){const g=o.geometry,p=g.attributes.position;a.push([o.name,o.type,o.position.toArray(),o.rotation.toArray(),o.scale.toArray(),o.count||0,g.type,p.count,Array.from(p.array),g.index?Array.from(g.index.array):null,o.userData.wreckSolid||null]);}});return a;};
const textures=w=>new Set(materialSet(w).flatMap(m=>[m.map,m.roughnessMap,m.bumpMap]).filter(Boolean));
test('depth pass is isolated to the high-ground cinematic environment and preserves the legacy fog contract',()=>{
 const s=new T.Scene();s.background=new T.Color(0x04070d);s.fog=new T.FogExp2(0x081721,.009);
 const enabled=make(s,true),old=make(new T.Scene()),legacy=make(new T.Scene(),true,{highGround:false}),noFilm=make(new T.Scene(),true,{cinematicPass:false});
 try{
  a.equal(enabled.depthPass,true);a.equal(old.depthPass,false);a.equal(legacy.depthPass,false);a.equal(noFilm.depthPass,false);
  a.equal(enabled.group.userData.v191Atmosphere,true);a.equal(old.group.userData.v191Atmosphere,undefined);
  K.applyCinematicAtmosphere(s,true,true);a.equal(s.background.getHex(),0x061827);a.equal(s.fog.color.getHex(),0x102a38);a.equal(s.fog.density,.008);
  K.applyCinematicAtmosphere(s,true);a.equal(s.background.getHex(),0x07121e);a.equal(s.fog.density,.008);
  K.applyCinematicAtmosphere(s,false,true);a.equal(s.background.getHex(),0x04070d);a.equal(s.fog.color.getHex(),0x081721);a.equal(s.fog.density,.009);
 }finally{enabled.dispose();old.dispose();legacy.dispose();noFilm.dispose();}
});
test('same exact scene mesh positions, geometry data, bounds, material/texture budget and light fixtures',()=>{
 const old=make(new T.Scene()),v=make(new T.Scene(),true);
 try{
  for(const t of [0,2,5.5]){
   old.update(t,24,true);v.update(t,24,true);
   a.deepEqual(snapshot(v),snapshot(old));
   const lights=w=>w.group.children.filter(o=>o.isPointLight).map(l=>[l.position.toArray(),l.color.toArray(),l.intensity,l.distance,l.decay]);
   a.deepEqual(lights(v),lights(old));
  }
  a.equal(v.group.children.filter(o=>o.userData.wreckSolid).length,62);
  a.equal(materialSet(v).length,materialSet(old).length);a.equal(textures(v).size,6);a.equal(textures(old).size,6);
  const pos=w=>w.group.children.filter(o=>o.userData.wreckWater).map(o=>[o.position.toArray(),o.geometry.attributes.position.count]);
  a.deepEqual(pos(v),pos(old));
 }finally{v.dispose();old.dispose();}
});
test('only existing environmental materials acquire depth tags, chromatic maps are bounded and disposal is exact',()=>{
 const old=make(new T.Scene()),v=make(new T.Scene(),true);
 try{
  const om=materialSet(old),vm=materialSet(v),tagged=vm.filter(m=>m.userData.v191Environment);
  a.ok(tagged.length>4);a.ok(tagged.every(m=>m.isMeshStandardMaterial&&m.emissive.getHex()===0));
  a.ok(om.every(m=>!m.userData.v191Environment));
  const cues=w=>materialSet(w).filter(m=>m.isMeshBasicMaterial||m.isLineBasicMaterial||m.emissive&&m.emissive.getHex()!==0).map(m=>[m.type,m.color?.toArray(),m.emissive?.toArray(),m.emissiveIntensity,m.opacity]);
  a.deepEqual(cues(v),cues(old));
  const t=[...textures(v)],o=[...textures(old)];
  a.deepEqual(t.map(x=>[x.image.width,x.image.height,x.encoding]),o.map(x=>[x.image.width,x.image.height,x.encoding]));
  a.ok(t.some((x,i)=>!x.image.data.every((v,j)=>v===o[i].image.data[j])));
  for(const x of t){const d=x.image.data;a.ok(d instanceof Uint8Array);for(let i=0;i<d.length;i+=4){a.equal(d[i+3],255);if(x.encoding===T.LinearEncoding)a.equal(d[i],d[i+1]),a.equal(d[i],d[i+2]);}}
  let count=0;for(const x of t)x.addEventListener('dispose',()=>count++);v.dispose();a.equal(count,t.length);
 }finally{old.dispose();}
});
test('wall enhancement is a separate fragment variant; original displacement and opacity stay unchanged',()=>{
 const old=make(new T.Scene()),v=make(new T.Scene(),true);
 try{
  const find=w=>w.group.children.find(o=>o.userData.wreckScenicWall);
  const x=find(old),y=find(v);a.equal(x.material.fragmentShader,D.wallFragment);a.equal(y.material.fragmentShader,D.depthWallFragment);
  a.equal(x.material.vertexShader,y.material.vertexShader);a.equal(y.material.vertexShader,D.wallVertex);
  a.equal(x.material.depthWrite,y.material.depthWrite);a.equal(x.material.transparent,y.material.transparent);
  a.ok(!D.wallFragment.includes('depthGlow'));a.ok(D.depthWallFragment.includes('depthGlow'));
  const extra=/\n float depthGlow=[\s\S]*?water\+=foam\*vec3\(\.025,\.035,\.035\);\n/;
  a.equal(D.depthWallFragment.replace(extra,''),D.wallFragment);
 }finally{old.dispose();v.dispose();}
});
test('CPU depth paint changes matched environment views without more geometry work, with exact classic and inspection restoration',()=>{
 const nop=()=>{},finite=(...v)=>a.ok(v.every(Number.isFinite),'nonfinite coordinate');let paint=[];
 const grad=(...v)=>{finite(...v);return {addColorStop(n,c){finite(n);paint.push(c)}};};
 const ctx={fillRect:finite,beginPath:nop,moveTo:finite,lineTo:finite,closePath:nop,stroke:nop,fill:nop,save:nop,restore:nop,clip:nop,rect:finite,translate:finite,transform:finite,drawImage:nop,createImageData(w,h){return {data:new Uint8ClampedArray(w*h*4)}},putImageData:nop,createLinearGradient:grad,createRadialGradient:grad};
 Object.defineProperty(ctx,'fillStyle',{set(v){if(typeof v==='string')paint.push(v)}});
 const saved=global.document;global.document={createElement(){return {width:0,height:0,getContext(){return ctx}}}};
 const s=new T.Scene(),t=new T.Scene(),old=make(s),v=make(t,true),r=C.create(T,{getContext:()=>ctx});
 try{
  r.setSize(720,480);r.setViewport(0,0,720,480);
  const cam=new T.PerspectiveCamera(68,720/480,.1,330);cam.position.set(0,2.4,8.9);cam.lookAt(0,1.55,-1);
  const draw=(scene,w)=>{paint=[];w.update(2,24,false);r.render(scene,cam);return {paint:paint.slice(),stats:r.getStats()};};
  const base=draw(s,old),next=draw(t,v);
  a.ok(next.paint.includes('#173d50'));a.ok(!base.paint.includes('#173d50'));
  a.notDeepEqual(next.paint,base.paint);a.deepEqual(next.stats,base.stats);
  // waterPixels counts fresh texture writes, not geometry or output pixels.
  // Repeated identical camera/time must reuse the cache, not regenerate it.
  const repeat=(scene,w,first)=>{const again=draw(scene,w);a.deepEqual(again.paint,first.paint);a.equal(again.stats.waterPixels,0);a.ok(first.stats.waterPixels>0);a.deepEqual({...again.stats,waterPixels:first.stats.waterPixels},first.stats);};
  repeat(s,old,base);
  t.userData.inspection=true;a.ok(!draw(t,v).paint.includes('#173d50'));delete t.userData.inspection;
  repeat(t,v,next);
 }finally{r.dispose();old.dispose();v.dispose();if(saved===undefined)delete global.document;else global.document=saved;}
});
