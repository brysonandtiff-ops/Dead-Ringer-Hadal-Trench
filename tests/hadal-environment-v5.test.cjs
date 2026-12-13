'use strict';
// Source-level Three.js geometry/material and quality-budget tests.
// Renderer configuration fixtures are not GPU runtime proof.
const {test}=require('node:test'),assert=require('node:assert/strict');
const T=require('../vendor/three-r128.min.js'),R=require('../js/dead-ringer-royale-rules.js');
require('../js/dead-ringer-environment-quality.js');
require('../js/dead-ringer-basin-world.js');
const Q=global.DeadRingerEnvironmentQuality,W=global.DeadRingerBasinWorld;
function fixture(tier,fn){
 const old=global.document,noop=()=>{};
 global.document={createElement(){return {width:0,height:0,getContext(){return {fillRect:noop,beginPath:noop,moveTo:noop,lineTo:noop,stroke:noop}}}}};
 const scene=new T.Scene();let world;
 try{world=W.build(T,scene,{tier,rules:R});fn(world,scene);}finally{if(world)world.dispose();if(old===undefined)delete global.document;else global.document=old;}
}
test('four quality tiers cap texture, sediment and shadow budgets',()=>{
 const names=['FOLD_SAFE','PC_BALANCED','PC_HIGH','HORIZON_ULTRA'];
 assert.equal(Q.profile('unknown'),Q.quality.FOLD_SAFE);
 let prev=0;for(const name of names){const p=Q.profile(name);assert.ok(p.detailCount>prev&&p.detailCount<=320);assert.ok([128,256,512].includes(p.texSize));assert.ok(p.shadowSize>=0&&p.shadowSize<=2048);prev=p.detailCount;}
 assert.equal(Q.profile('FOLD_SAFE').shadowSize,0);
});
test('material data is deterministic, opaque, bounded and distinct between surfaces',()=>{
 const a=Q.textureData(128,'basalt'),b=Q.textureData(128,'basalt'),c=Q.textureData(128,'steel');
 assert.equal(a.length,128*128*4);assert.deepEqual(a,b);assert.notDeepEqual(a,c);
 for(let i=3;i<a.length;i+=4)assert.equal(a[i],255);
 assert.throws(()=>Q.textureData(4096,'basalt'),RangeError);
});
test('GPU quality sets bounded actual light shadow configuration and disposes superseded atlas',()=>{
 const sun=new T.DirectionalLight(0xffffff,1),fill=new T.DirectionalLight(0xffffff,1),renderer={shadowMap:{}};
 let result=Q.apply(T,renderer,sun,'PC_HIGH',fill);
 assert.equal(result.shadowSize,1536);assert.equal(renderer.shadowMap.enabled,true);assert.equal(renderer.shadowMap.autoUpdate,false);assert.equal(renderer.shadowMap.needsUpdate,true);assert.equal(sun.castShadow,true);assert.equal(sun.shadow.mapSize.x,1536);assert.equal(sun.shadow.camera.left,-49);
 let disposed=0;sun.shadow.map={dispose(){disposed++}};
 result=Q.apply(T,renderer,sun,'FOLD_SAFE',fill);assert.equal(disposed,1);assert.equal(sun.shadow.map,null);assert.equal(sun.castShadow,false);assert.equal(renderer.shadowMap.enabled,false);assert.equal(result.shadowSize,0);
 Q.apply(T,renderer,sun,'PC_BALANCED',fill);
 sun.shadow.map={dispose(){disposed++}};
 assert.equal(Q.apply(T,{isCpuRenderer:true},sun,'HORIZON_ULTRA',fill).shadowSize,0);
 assert.equal(disposed,2);assert.equal(sun.shadow.map,null);assert.equal(sun.castShadow,false);
});
test('all environment detail is bounded and cover/pool gameplay coordinates are preserved',()=>{
 for(const tier of Object.keys(Q.quality))fixture(tier,(w)=>{
   const cover=w.group.children.filter(x=>x.userData.surface==='industrial-cover');
   assert.deepEqual(cover.map(x=>[x.position.x,x.position.z,x.scale.x,x.scale.z]),R.cover);
   const pools=w.group.children.filter(x=>x.geometry?.type==='CircleGeometry');
   assert.deepEqual(pools.map(x=>[x.position.x,x.position.z,x.geometry.parameters.radius]),R.pools);
   const detail=w.group.children.filter(x=>x.userData.environmentDetail);
   assert.equal(detail.length,5);assert.ok(detail.every(x=>x.isInstancedMesh));
   assert.equal(w.detailCounts.sediment,Q.profile(tier).detailCount);
   const m=new T.Matrix4(),pos=new T.Vector3(),rot=new T.Quaternion(),scale=new T.Vector3();
   const sediment=detail.find(x=>x.name==='Flush basalt fragments');
   for(let i=0;i<sediment.count;i++){
      sediment.getMatrixAt(i,m);m.decompose(pos,rot,scale);
      assert.ok(pos.y>=0&&pos.y+scale.y/2<.05);
      assert.ok(!R.isBlocked(pos.x,pos.z,.19));
      assert.ok(R.pools.every(([x,z,r])=>Math.hypot(pos.x-x,pos.z-z)>r+.25));
   }
   // Cover-facing details remain surface relief near the exact collision rectangles.
   for(const obj of detail.filter(x=>x!==sediment))for(let i=0;i<obj.count;i++){
     obj.getMatrixAt(i,m);m.decompose(pos,rot,scale);
     assert.ok(R.cover.some(([x,z,w,d])=>Math.abs(pos.x-x)+scale.x/2<=w/2+.09&&Math.abs(pos.z-z)+scale.z/2<=d/2+.09));
   }
 });
});
test('high quality uses actual DataTexture surface maps and disposes them with world',()=>fixture('PC_HIGH',(w)=>{
 const floor=w.group.children.find(x=>x.geometry?.type==='PlaneGeometry');
 assert.ok(floor.receiveShadow&&floor.material.roughnessMap.isDataTexture&&floor.material.bumpMap.isDataTexture);
 assert.equal(floor.material.bumpMap.image.width,256);
 const steel=w.group.children.filter(x=>x.userData.surface==='industrial-cover')[2].material;
 assert.ok(steel.roughnessMap.isDataTexture&&steel.bumpMap.isDataTexture);
 const wall=w.group.children.find(x=>x.geometry?.parameters?.height===200);
 assert.ok(wall);w.update(10,31,false);assert.equal(wall.scale.x,31);assert.equal(wall.scale.y,1);
 let disposed=0;const maps=new Set([floor.material.bumpMap,steel.bumpMap]);
 for(const map of maps)map.addEventListener('dispose',()=>disposed++);
 w.dispose();assert.equal(disposed,maps.size);
}));
