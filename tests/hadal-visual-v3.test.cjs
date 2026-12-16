'use strict';
// Real shipped model constructors and CPU projection against a finite-command Canvas fixture.
const {test}=require('node:test'),a=require('node:assert/strict');
const T=require('../vendor/three-r128.min.js'),R=require('../js/dead-ringer-royale-rules.js');
global.THREE=T;
require('../js/dead-ringer-world.js');
require('../js/dead-ringer-royale-art.js');
require('../js/dead-ringer-basin-world.js');
require('../js/dead-ringer-cpu-renderer.js');
const W=global.DeadRingerWorld,A=global.DeadRingerRoyaleArt,B=global.DeadRingerBasinWorld;
function fixture(fn){
 const old=global.document,nop=()=>{};
 const finite=(...v)=>a.ok(v.every(Number.isFinite),'Nonfinite drawing coordinate');
 const grad=(...v)=>{finite(...v);return {addColorStop(n){finite(n)}};};
 const ctx={fillRect:finite,beginPath:nop,moveTo:finite,lineTo:finite,closePath:nop,stroke:nop,fill:nop,save:nop,restore:nop,clip:nop,rect:finite,translate:finite,createLinearGradient:grad,createRadialGradient:grad,fillText:nop,strokeText:nop,measureText(){return {width:30}}};
 global.document={createElement(){return {width:0,height:0,getContext(){return ctx}}}};
 const art=A.create(T);
 try{fn(art,{width:0,height:0,getContext(){return ctx}})}finally{art.dispose();if(old===undefined)delete global.document;else global.document=old;}
}
test('three actual fictional weapon models have distinct geometry and nondegenerate bounds',()=>fixture(art=>{
 const shapes=[0,1,2].map(i=>art.weapon(i));
 const signature=o=>o.children.map(x=>[x.geometry.type,...x.position.toArray(),...x.scale.toArray()]);
 a.equal(new Set(shapes.map(x=>JSON.stringify(signature(x)))).size,3);
 for(const o of shapes){
  a.ok(o.children.length>=8&&o.children.length<=18);
  const size=new T.Box3().setFromObject(o).getSize(new T.Vector3());
  a.ok(size.toArray().every(v=>Number.isFinite(v)&&v>0&&v<2));
  a.ok(o.userData.muzzleZ<-.5&&o.userData.muzzleZ>-1);
 }
}));
test('dress retains original rig pivots and equips exactly one visual loadout without changing gameplay',()=>fixture(art=>{
 for(let i=0;i<2;i++){
  const h=W.createHunter(i),u=h.userData,old={limbs:u.limbs,weapon:u.weapon,muzzle:u.muzzle,flash:u.flash,torso:u.torso,helmet:u.helmet};
  const rig=art.dress(h,i);a.equal(art.dress(h,i),rig);
  for(const [k,v] of Object.entries(old))a.equal(u[k],v);
  for(const id of [0,1,2,0]){
   art.equip(rig,id);a.equal(rig.weapons.filter(x=>x.visible).length,1);a.equal(rig.weapons[id].visible,true);
   a.equal(u.muzzle.position.z,rig.weapons[id].userData.muzzleZ);
   W.animateHunter(h,{time:.4,moving:true,fire:.8});
   a.equal(u.flash.visible,true);a.equal(u.weapon.position.x,rig.originalMountX+.09);
  }
 }
}));
test('four orthographic projections of each new weapon use the real CPU renderer without invalid drawing coordinates',()=>fixture((art,canvas)=>{
 const scene=new T.Scene();scene.userData.inspection=true;
 const renderer=global.DeadRingerCpuRenderer.create(T,canvas);
 renderer.setSize(400,360);renderer.setViewport(0,0,400,360);
 const cam=new T.OrthographicCamera(-.72,.72,.65,-.65,.1,20);
 for(let id=0;id<3;id++){
  const model=art.weapon(id);scene.add(model);
  for(const angle of [0,Math.PI/2,Math.PI,Math.PI*1.5]){
   cam.position.set(Math.sin(angle)*4,0,Math.cos(angle)*4-.24);cam.lookAt(0,0,-.24);
   renderer.render(scene,cam);const s=renderer.getStats();a.ok(s.polygons>0&&s.polygons<=12000);a.equal(s.ground,0);
  }
  scene.remove(model);
 }
 renderer.dispose();
}));
test('scenic art pass leaves all collision cover dimensions and pool positions unchanged',()=>fixture(()=>{
 const scene=new T.Scene(),world=B.build(T,scene,{rules:R,tier:'FOLD_SAFE'});
 const covers=world.group.children.filter(o=>o.userData.surface==='industrial-cover');
 a.deepEqual(covers.map(o=>[o.position.x,o.position.z,o.scale.x,o.scale.z]),R.cover);
 const landmarks=world.group.children.filter(o=>o.name.includes('non-playable skyline'));
 a.equal(landmarks.length,4);
 for(const x of landmarks)a.ok(Math.hypot(x.position.x,x.position.z)>R.START_RADIUS);
 world.dispose();
}));
