'use strict';
const {test}=require('node:test'),a=require('node:assert/strict');
const T=require('../vendor/three-r128.min.js'),K=require('../js/dead-ringer-wreck.js');
const cfg={pixel:1,detail:0,segments:64};
const make=(options={})=>K.build(T,new T.Scene(),cfg,{highGround:true,competitive:true,visualPass:true,cinematicPass:true,depthPass:true,...options});
const trims=w=>w.group.children.filter(o=>o.userData.v193TrimSolids);
const geometry=w=>w.group.children.filter(o=>o.geometry&&!o.userData.v193TrimSolids).map(o=>[o.name,o.type,o.position.toArray(),o.rotation.toArray(),o.scale.toArray(),Array.from(o.geometry.attributes.position.array),o.count||0,o.instanceMatrix?Array.from(o.instanceMatrix.array):null]);
test('portal architecture is isolated to the enhanced High Ground pass',()=>{
 const enabled=make({architecturePass:true}),baseline=make(),classic=make({architecturePass:true,depthPass:false}),legacy=make({architecturePass:true,highGround:false});
 try{
  a.equal(enabled.architecturePass,true);a.equal(enabled.group.userData.v193Architecture,true);
  for(const w of [baseline,classic,legacy]){a.equal(w.architecturePass,false);a.equal(trims(w).length,0);a.equal(w.group.userData.v193Architecture,undefined);}
  a.deepEqual(geometry(enabled),geometry(baseline));
  a.equal(enabled.group.children.filter(o=>o.userData.wreckSolid).length,62);
  for(const key of ['geometry','material']){
   const set=w=>new Set(w.group.children.map(o=>o[key]).filter(Boolean));
   a.equal(set(enabled).size,set(baseline).size);
  }
 }finally{for(const w of [enabled,baseline,classic,legacy])w.dispose();}
});
test('twelve casing pieces reuse the unit mesh and stay within 24mm of existing solid faces',()=>{
 const w=make({architecturePass:true});
 try{
  const batches=trims(w),eps=1e-6;
  a.equal(batches.length,2);a.equal(batches.reduce((n,o)=>n+o.count,0),12);
  const counts=new Map(),names=new Set(),matrix=new T.Matrix4();
  for(const o of batches){
   a.ok(o.isInstancedMesh&&o.userData.wreckDressing);
   a.equal(o.userData.v193TrimSolids.length,o.count);
   a.equal(o.userData.v193TrimNames.length,o.count);
   for(let i=0;i<o.count;i++){
    const id=o.userData.v193TrimSolids[i],s=K.highSolids.find(x=>x.id===id);a.ok(s&&!s.slope&&!s.support);
    names.add(o.userData.v193TrimNames[i]);counts.set(id,(counts.get(id)||0)+1);
    const original=w.group.children.find(m=>m.userData.wreckSolid===id);
    a.equal(o.geometry,original.geometry);
    o.getMatrixAt(i,matrix);
    const position=new T.Vector3(),rotation=new T.Quaternion(),scale=new T.Vector3();
    matrix.decompose(position,rotation,scale);
    if(id.startsWith('portal-header-')){
     a.ok(Math.abs(scale.y-.54)<eps);
    }else{
     a.ok(Math.abs(position.y-(s.y0+s.y1)/2)<eps);
     a.ok(Math.abs(scale.x-1)<eps&&Math.abs(scale.y-3.15)<eps);
     a.ok(Math.abs(rotation.z)>0.08,'structural brace must be angled');
    }
    const b=new T.Box3(new T.Vector3(-.5,-.5,-.5),new T.Vector3(.5,.5,.5)).applyMatrix4(matrix);
    a.ok(b.min.x>=s.x0-eps&&b.max.x<=s.x1+eps);
    a.ok(b.min.y>=s.y0-eps&&b.max.y<=s.y1+eps);
    a.ok(b.min.z>=s.z0-.024-eps&&b.max.z<=s.z1+.024+eps);
    a.ok(Math.abs(b.min.z-s.z1)<eps||Math.abs(b.max.z-s.z0)<eps);
   }
  }
  a.equal(names.size,12);a.equal(counts.size,6);a.ok([...counts.values()].every(n=>n===2));
 }finally{w.dispose();}
});
