'use strict';
const {test}=require('node:test'),a=require('node:assert/strict');
const T=require('../vendor/three-r128.min.js'),K=require('../js/dead-ringer-wreck.js');
const cfg={pixel:1,detail:0,segments:64};
const make=(options={})=>K.build(T,new T.Scene(),cfg,{highGround:true,competitive:true,visualPass:true,cinematicPass:true,depthPass:true,architecturePass:true,...options});
const rocks=w=>w.group.children.filter(o=>o.userData.wreckScenicRock);
const meshSnapshot=o=>[o.name,o.type,o.position.toArray(),o.rotation.toArray(),o.scale.toArray(),o.count||0,o.geometry?.type,Array.from(o.geometry?.attributes.position.array||[]),o.instanceMatrix?Array.from(o.instanceMatrix.array):null];
const outside=w=>w.group.children.filter(o=>!o.userData.wreckScenicRock).map(meshSnapshot);
test('V19.4 changes only existing scenic rocks and is isolated to enhanced High Ground',()=>{
 const old=make(),next=make({basaltPass:true}),repeat=make({basaltPass:true}),classic=make({depthPass:false,basaltPass:true}),classicOld=make({depthPass:false}),legacy=make({highGround:false,basaltPass:true}),legacyOld=make({highGround:false}),noArch=make({architecturePass:false,basaltPass:true});
 try{
  a.equal(next.basaltPass,true);a.equal(next.group.userData.v194Basalt,true);
  for(const w of [old,classic,legacy,noArch]){a.equal(w.basaltPass,false);a.equal(w.group.userData.v194Basalt,undefined);}
  a.deepEqual(outside(next),outside(old));
  a.deepEqual(rocks(classic).map(meshSnapshot),rocks(classicOld).map(meshSnapshot));
  a.deepEqual(rocks(legacy).map(meshSnapshot),rocks(legacyOld).map(meshSnapshot));
  a.deepEqual(rocks(next).map(meshSnapshot),rocks(repeat).map(meshSnapshot));
  a.notDeepEqual(rocks(next).map(meshSnapshot),rocks(old).map(meshSnapshot));
  a.equal(next.group.children.length,old.group.children.length);
  a.equal(next.group.children.filter(o=>o.userData.wreckSolid).length,62);
  for(const key of ['geometry','material']){
   const count=w=>new Set(w.group.children.map(o=>o[key]).filter(Boolean)).size;
   a.equal(count(next),count(old));
  }
 }finally{for(const w of [old,next,repeat,classic,classicOld,legacy,legacyOld,noArch])w.dispose();}
});
test('existing 24 rock meshes keep their triangle budget, finite faces and conservative non-playable annulus',()=>{
 const old=make(),next=make({basaltPass:true});
 try{
  const list=rocks(next),prior=rocks(old);
  a.equal(list.length,24);a.equal(new Set(list.map(o=>o.geometry)).size,1);a.equal(new Set(list.map(o=>o.material)).size,1);
  const g=list[0].geometry,p=g.attributes.position,base=prior[0].geometry.attributes.position;
  a.equal(p.count,base.count);a.equal(g.index?.count||0,prior[0].geometry.index?.count||0);
  a.ok(Array.from(p.array).every(Number.isFinite));a.ok(Array.from(g.attributes.normal.array).every(Number.isFinite));
  const A=new T.Vector3(),B=new T.Vector3(),C=new T.Vector3();
  for(let i=0;i<p.count;i+=3){
   A.fromBufferAttribute(p,i);B.fromBufferAttribute(p,i+1);C.fromBufferAttribute(p,i+2);
   a.ok(B.sub(A).cross(C.sub(A)).length()>1e-5,'nondegenerate face');
  }
  let maxHeight=0,minHeight=Infinity;
  const v=new T.Vector3();
  for(const o of list){
   a.ok(o.userData.v194Basalt);o.updateMatrix();
   const radius=Math.hypot(o.position.x,o.position.z);
   let maxOffset=0,lo=Infinity,hi=-Infinity;
   for(let i=0;i<p.count;i++){
    v.fromBufferAttribute(p,i).applyMatrix4(o.matrix);
    maxOffset=Math.max(maxOffset,Math.hypot(v.x-o.position.x,v.z-o.position.z));lo=Math.min(lo,v.y);hi=Math.max(hi,v.y);
   }
   a.ok(radius-maxOffset>=K.RADIUS+.10-1e-5,'entire rock inside non-playable annulus');
   a.ok(radius+maxOffset<=28.95+1e-5,'entire rock inside visual wall');
   a.ok(Math.abs(lo+.025)<1e-5,'seated on seabed');
   maxHeight=Math.max(maxHeight,hi);minHeight=Math.min(minHeight,hi);
  }
  a.ok(maxHeight>3.8&&maxHeight<6.5&&maxHeight-minHeight>1.5,'varied cliff silhouettes');
 }finally{old.dispose();next.dispose();}
});
