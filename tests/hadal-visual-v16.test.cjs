'use strict';
const {test}=require('node:test'),a=require('node:assert/strict');
const T=require('../vendor/three-r128.min.js'),K=require('../js/dead-ringer-wreck.js');
require('../js/dead-ringer-cpu-renderer.js');
const C=global.DeadRingerCpuRenderer,config={pixel:1,detail:0,segments:64};
const build=(scene,more={})=>K.build(T,scene,config,{competitive:true,highGround:true,...more});
const signature=w=>w.group.children.filter(o=>o.userData.wreckSolid).map(o=>({id:o.userData.wreckSolid,box:new T.Box3().setFromObject(o).min.toArray().concat(new T.Box3().setFromObject(o).max.toArray())}));
test('V16 is opt-in on high-ground only, preserves all 62 authoritative meshes, water and scenic-rock bounds',()=>{
 const s=new T.Scene(),t=new T.Scene(),old=build(s),v=build(t,{visualPass:true});
 try{
  a.equal(old.visualPass,false);a.equal(v.visualPass,true);a.deepEqual(signature(old),signature(v));a.equal(signature(v).length,62);
  const compare=key=>a.deepEqual(old.group.children.filter(o=>o.userData[key]).map(o=>[o.position.toArray(),o.scale.toArray(),o.rotation.toArray()]),v.group.children.filter(o=>o.userData[key]).map(o=>[o.position.toArray(),o.scale.toArray(),o.rotation.toArray()]));
  compare('wreckWater');compare('wreckScenicRock');compare('wreckScenicWall');
  a.equal(v.group.children.length-old.group.children.length,6);
  const legacy=K.build(T,new T.Scene(),config,{visualPass:true});
  a.equal(legacy.visualPass,false);a.ok(!legacy.group.children.some(o=>o.userData.v16Shore||o.userData.v16Surface||o.userData.v16Foam));legacy.dispose();
 }finally{old.dispose();v.dispose();}
});
test('deterministic material data and separate linear roughness maps preserve bounded texture budgets and dispose once',()=>{
 const s=new T.Scene(),v=build(s,{visualPass:true}),b=build(new T.Scene(),{visualPass:true});
 try{
  const mats=v.group.children.filter(o=>o.userData.wreckSolid).map(o=>o.material);
  const bMats=b.group.children.filter(o=>o.userData.wreckSolid).map(o=>o.material);
  for(let i=0;i<mats.length;i++){
   const m=mats[i];a.ok(m.map?.isDataTexture&&m.roughnessMap?.isDataTexture);
   a.notEqual(m.map,m.roughnessMap);a.equal(m.map.encoding,T.sRGBEncoding);a.equal(m.roughnessMap.encoding,T.LinearEncoding);
   a.deepEqual(m.map.image.data,bMats[i].map.image.data);
   a.deepEqual(m.roughnessMap.image.data,bMats[i].roughnessMap.image.data);
   a.equal(m.map.image.width,128);a.ok(m.roughness>=0&&m.roughness<=1&&m.metalness>=0&&m.metalness<=1);
   const values=m.roughnessMap.image.data;
   for(let j=0;j<values.length;j+=4){a.ok(values[j]>=45&&values[j]<=225);a.equal(values[j],values[j+1]);a.equal(values[j],values[j+2]);a.equal(values[j+3],255);}
  }
  const textures=new Set();v.group.traverse(o=>{if(o.material)for(const k of ['map','roughnessMap','bumpMap'])if(o.material[k])textures.add(o.material[k]);});
  a.ok(textures.size<=6);let disposed=0;for(const t of textures)t.addEventListener('dispose',()=>disposed++);
  v.dispose();a.equal(disposed,textures.size);a.equal(s.children.includes(v.group),false);
 }finally{b.dispose();}
});
test('irregular shore bands are finite, ground-level, outside the hull and inside the playable boundary, with upward normals',()=>{
 const s=new T.Scene(),v=build(s,{visualPass:true});
 try{
  const shore=v.group.children.filter(o=>o.userData.v16Shore);a.equal(shore.length,4);
  for(const o of shore){
   const [x,z,r]=K.pools.find(p=>p[0]===o.position.x&&p[1]===o.position.z);
   const p=o.geometry.attributes.position,n=o.geometry.attributes.normal;
   a.equal(p.count,66);a.equal(o.geometry.index.count,192);
   for(let i=0;i<p.count;i++){
    const rr=Math.hypot(p.getX(i),p.getZ(i));
    a.ok(rr>=r*.984&&rr<=r+1.3);
    a.equal(p.getY(i),0);a.ok(n.getY(i)>.999);
    a.ok(Math.hypot(x+p.getX(i),z+p.getZ(i))<K.RADIUS);
    a.ok(Math.abs(x+p.getX(i))>8);
   }
   a.ok(o.position.y<0&&o.position.y>-.025);
  }
  for(let i=0;i<360;i++){
   const angle=i*Math.PI/180,r=3.6;
   a.ok(K.shoreRadius(r,angle,0)<K.shoreRadius(r,angle,1)&&K.shoreRadius(r,angle,1)<K.shoreRadius(r,angle,2));
  }
 }finally{v.dispose();}
});
test('eight-second shore foam loop stays inside both original pools, is visibly moving, and has exact loop seam',()=>{
 for(const [x,z,r] of K.pools){
  const buf=()=>new Float32Array(K.FOAM_SEGMENTS*6),first=K.shoreFoam(x,z,r,0,buf());
  const mid=K.shoreFoam(x,z,r,2,buf()),end=K.shoreFoam(x,z,r,K.FOAM_PERIOD,buf());
  a.deepEqual(first,end);a.notDeepEqual(first,mid);
  for(let t=0;t<8;t+=.25)for(let k=0,b=K.shoreFoam(x,z,r,t,buf());k<b.length;k+=3){
   a.ok(Number.isFinite(b[k])&&Number.isFinite(b[k+1])&&Number.isFinite(b[k+2]));
   a.ok(Math.hypot(b[k]-x,b[k+2]-z)<r);a.ok(b[k+1]>.04&&b[k+1]<.08);
  }
 }
 const v=build(new T.Scene(),{visualPass:true}),o=v.group.children.filter(o=>o.userData.v16Foam);
 try{
  a.equal(o.length,2);const original=Array.from(o[0].geometry.attributes.position.array);
  v.update(2,18,false);a.notDeepEqual(Array.from(o[0].geometry.attributes.position.array),original);
  v.update(8,18,false);a.deepEqual(Array.from(o[0].geometry.attributes.position.array),original);
  a.equal(v.group.children.find(o=>o.userData.wreckScenicWall).scale.x,18);
 }finally{v.dispose();}
});
test('CPU compatibility paints shore bands and clipped industrial details with finite bounded commands',()=>{
 const nop=()=>{},finite=(...v)=>a.ok(v.every(Number.isFinite),'nonfinite render coordinate');
 const grad=(...v)=>{finite(...v);return {addColorStop(n){finite(n)}};};
 const ctx={fillRect:finite,beginPath:nop,moveTo:finite,lineTo:finite,closePath:nop,stroke:nop,fill:nop,save:nop,restore:nop,clip:nop,rect:finite,translate:finite,transform:finite,drawImage:nop,createImageData(w,h){return {data:new Uint8ClampedArray(w*h*4)}},putImageData:nop,createLinearGradient:grad,createRadialGradient:grad};
 const saved=global.document;global.document={createElement(){return{width:0,height:0,getContext(){return ctx}}}};
 const s=new T.Scene(),v=build(s,{visualPass:true}),renderer=C.create(T,{getContext:()=>ctx});
 try{
  renderer.setSize(720,580);renderer.setViewport(0,0,720,580);
  const cam=new T.PerspectiveCamera(68,720/580,.1,330);cam.position.set(20,9,13);cam.lookAt(10,1,0);v.update(2,24,false);renderer.render(s,cam);
  let r=renderer.getStats();a.ok(r.shoreFaces>0&&r.shoreFaces<=256);a.ok(r.shoreLines>0&&r.shoreLines<=48);a.ok(r.polygons<=12000);a.ok(r.surfaceDetailLines<=420);
  cam.position.set(8,4,13);cam.lookAt(0,2,0);renderer.render(s,cam);r=renderer.getStats();a.ok(r.surfaceDetailLines>0&&r.surfaceDetailLines<=420);
 }finally{renderer.dispose();v.dispose();if(saved===undefined)delete global.document;else global.document=saved;}
});
