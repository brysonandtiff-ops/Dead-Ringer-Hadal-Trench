'use strict';
const {test}=require('node:test'),a=require('node:assert/strict');
const T=require('../vendor/three-r128.min.js'),K=require('../js/dead-ringer-wreck.js');
require('../js/dead-ringer-cpu-renderer.js');
const C=global.DeadRingerCpuRenderer,config={pixel:1,detail:0,segments:64};
const build=(scene,options={})=>K.build(T,scene,config,{competitive:true,highGround:true,visualPass:true,...options});
const solids=w=>w.group.children.filter(o=>o.userData.wreckSolid);
const bounds=w=>solids(w).map(o=>({id:o.userData.wreckSolid,box:new T.Box3().setFromObject(o).min.toArray().concat(new T.Box3().setFromObject(o).max.toArray())}));
const materials=w=>{const set=new Set();w.group.traverse(o=>{if(o.material)set.add(o.material)});return [...set];};
const lights=w=>w.group.children.filter(o=>o.isPointLight);
const geometryCount=w=>{const set=new Set();w.group.traverse(o=>{if(o.geometry)set.add(o.geometry)});return set.size;};
test('V17 is strictly opt-in; V16 collision geometry, water, materials and original fixture positions are preserved',()=>{
 const old=build(new T.Scene()),v=build(new T.Scene(),{cinematicPass:true}),legacy=K.build(T,new T.Scene(),config,{cinematicPass:true,visualPass:true});
 try{
  a.equal(old.cinematicPass,false);a.equal(v.cinematicPass,true);a.equal(legacy.cinematicPass,false);
  a.equal(v.group.userData.v17Atmosphere,true);a.equal(legacy.group.userData.v17Atmosphere,undefined);
  a.deepEqual(bounds(old),bounds(v));a.equal(bounds(v).length,62);
  a.equal(geometryCount(v),geometryCount(old));
  a.equal(lights(old).length,3);a.equal(lights(v).length,3);
  a.deepEqual(lights(v).map(l=>[l.position.toArray(),l.color.toArray(),l.distance,l.decay]),lights(old).map(l=>[l.position.toArray(),l.color.toArray(),l.distance,l.decay]));
  for(let i=0;i<solids(v).length;i++){
   const x=solids(v)[i],y=solids(old)[i],m=x.material,n=y.material;
   a.equal(x.userData.v16Surface,y.userData.v16Surface);a.deepEqual(m.color.toArray(),n.color.toArray());
   a.equal(m.roughness,n.roughness);a.equal(m.metalness,n.metalness);
   a.deepEqual(m.map.image.data,n.map.image.data);a.deepEqual(m.roughnessMap.image.data,n.roughnessMap.image.data);
   if(m.userData.v17WarmBounce){const box=new T.Box3().setFromObject(x);a.ok(box.max.y<=3.750001&&box.min.x>=-4.610001&&box.max.x<=4.610001);}
  }
  for(const key of ['wreckWater','v16Shore','v16Foam','wreckScenicRock','wreckExtraction']){
   const f=w=>w.group.children.filter(o=>o.userData[key]).map(o=>[o.position.toArray(),o.scale.toArray(),o.geometry.attributes.position.count]);a.deepEqual(f(old),f(v));
  }
  a.ok(!materials(old).some(m=>m.userData.v17WarmBounce||m.userData.v17Lamp));
  a.ok(!materials(legacy).some(m=>m.userData.v17WarmBounce||m.userData.v17Lamp));
 }finally{old.dispose();v.dispose();legacy.dispose();}
});
test('existing light animation is bounded, periodic, phase-offset and does not animate route lamps',()=>{
 a.equal(K.LIGHT_PERIOD,12);const v=build(new T.Scene(),{cinematicPass:true});
 try{
  const l=lights(v),m=materials(v),lamp=m.find(m=>m.userData.v17Lamp),warm=m.filter(m=>m.userData.v17WarmBounce);
  a.equal(m.filter(m=>m.userData.v17Lamp).length,1);a.ok(warm.length>0&&warm.length<=4);
  const route=m.filter(m=>m.emissive?.getHex()===lamp.emissive.getHex()&&!m.userData.v17Lamp);a.ok(route.length>0);
  const original=route.map(m=>m.emissiveIntensity);
  const snapshot=()=>[...l.map(l=>l.intensity),lamp.emissiveIntensity,...warm.map(m=>m.userData.v17WarmBounce)];
  v.update(0,24,false);const initial=snapshot();
  for(let t=0;t<=12;t+=.125){
   v.update(t,24,false);
   a.ok(l.every((x,i)=>Math.abs(x.intensity-K.cinematicLight(t,i))<1e-10&&x.intensity>=1.06-1e-10&&x.intensity<=1.38+1e-10));
   a.ok(lamp.emissiveIntensity>=.77-1e-10&&lamp.emissiveIntensity<=.84+1e-10);
   a.ok(warm.every(m=>m.userData.v17WarmBounce>=.054-1e-10&&m.userData.v17WarmBounce<=.068+1e-10));
   a.deepEqual(route.map(m=>m.emissiveIntensity),original);
  }
  a.deepEqual(snapshot(),initial);v.update(3,24,false);a.notDeepEqual(snapshot(),initial);
  const at3=snapshot();v.update(3,24,false);a.deepEqual(snapshot(),at3);
  a.equal(K.cinematicLight(Infinity),K.cinematicLight(0));a.equal(K.cinematicLight(-12),K.cinematicLight(0));
 }finally{v.dispose();}
});
test('no additional texture allocation; cloned room surfaces and lamp materials dispose exactly once',()=>{
 const s=new T.Scene(),v=build(s,{cinematicPass:true}),old=build(new T.Scene());
 try{
  const tex=w=>new Set(materials(w).flatMap(m=>['map','roughnessMap','bumpMap'].map(k=>m[k]).filter(Boolean)));
  const t=tex(v);a.equal(t.size,tex(old).size);a.equal(t.size,6);
  const m=materials(v).filter(m=>m.userData.v17Lamp||m.userData.v17WarmBounce);a.ok(m.length<=5);
  let disposed=0,td=0;for(const mat of m)mat.addEventListener('dispose',()=>disposed++);for(const texture of t)texture.addEventListener('dispose',()=>td++);
  v.dispose();a.equal(disposed,m.length);a.equal(td,t.size);a.ok(!s.children.includes(v.group));
 }finally{old.dispose();}
});
test('scene-owned atmosphere resets exactly to the legacy palette when leaving high ground',()=>{
 const s=new T.Scene();s.background=new T.Color(0x04070d);s.fog=new T.FogExp2(0x081721,.009);
 K.applyCinematicAtmosphere(s,true);a.equal(s.background.getHex(),0x07121e);a.equal(s.fog.color.getHex(),0x102a38);a.equal(s.fog.density,.008);
 K.applyCinematicAtmosphere(s,false);a.equal(s.background.getHex(),0x04070d);a.equal(s.fog.color.getHex(),0x081721);a.equal(s.fog.density,.009);
 const empty=new T.Scene();K.applyCinematicAtmosphere(empty,true);a.equal(empty.background,null);a.equal(empty.fog,null);
});
test('CPU room lighting changes only environment paint while retaining the same geometry and bounded draw counts',()=>{
 const nop=()=>{},finite=(...v)=>a.ok(v.every(Number.isFinite),'nonfinite render coordinate');let paint=[];
 const grad=(...v)=>{finite(...v);return {addColorStop(n,c){finite(n);paint.push(c)}};};
 const ctx={fillRect:finite,beginPath:nop,moveTo:finite,lineTo:finite,closePath:nop,stroke:nop,fill:nop,save:nop,restore:nop,clip:nop,rect:finite,translate:finite,transform:finite,drawImage:nop,createImageData(w,h){return {data:new Uint8ClampedArray(w*h*4)}},putImageData:nop,createLinearGradient:grad,createRadialGradient:grad};
 Object.defineProperty(ctx,'fillStyle',{set(v){if(typeof v==='string')paint.push(v)}});
 const saved=global.document;global.document={createElement(){return {width:0,height:0,getContext(){return ctx}}}};
 const s=new T.Scene(),t=new T.Scene(),old=build(s),v=build(t,{cinematicPass:true}),r=C.create(T,{getContext:()=>ctx});
 try{
  r.setSize(720,480);r.setViewport(0,0,720,480);
  const cam=new T.PerspectiveCamera(68,720/480,.1,330);cam.position.set(0,2.4,8.9);cam.lookAt(0,1.55,-1);
  const draw=(scene,w,time)=>{paint=[];w.update(time,24,false);r.render(scene,cam);return {paint:paint.slice(),stats:r.getStats()};};
  const baseline=draw(s,old,2),next=draw(t,v,2);
  a.ok(next.paint.includes('#193b4e'));a.ok(!baseline.paint.includes('#193b4e'));
  a.notDeepEqual(next.paint,baseline.paint);
  for(const k of ['polygons','lines','ground','shoreFaces','shoreLines','surfaceDetailLines','wall','pools'])a.equal(next.stats[k],baseline.stats[k],k);
  a.ok(next.stats.polygons<=12000&&next.stats.surfaceDetailLines<=420);
  const at5=draw(t,v,5),again=draw(t,v,5);a.deepEqual(again.paint,at5.paint);
 }finally{r.dispose();old.dispose();v.dispose();if(saved===undefined)delete global.document;else global.document=saved;}
});
