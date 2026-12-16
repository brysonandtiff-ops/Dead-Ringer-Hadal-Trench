'use strict';
// Real bundled Three.js geometry construction, with a controlled texture-canvas fixture.
// This is not a GPU/browser screenshot, shader compilation or performance test.
const {test}=require('node:test'),a=require('node:assert/strict'),T=require('../vendor/three-r128.min.js'),R=require('../js/dead-ringer-royale-rules.js');
require('../js/dead-ringer-basin-world.js');
const W=globalThis.DeadRingerBasinWorld;
const oldDoc=globalThis.document;
function withWorld(tier,fn){
  globalThis.document={createElement(tag){a.equal(tag,'canvas');return {width:0,height:0,getContext(){return {fillRect(){},beginPath(){},moveTo(){},lineTo(){},stroke(){}};}};}};
  const scene=new T.Scene();let w;
  try{w=W.build(T,scene,{tier,rules:R});fn(w,scene);}finally{if(w)w.dispose();if(oldDoc===undefined)delete globalThis.document;else globalThis.document=oldDoc;}
}
test('real Three.js r128 builds a 200 metre water wall and updates radius without changing height',()=>withWorld('FOLD_SAFE',(w,scene)=>{
  let wall;scene.traverse(o=>{if(o.isMesh&&o.geometry.parameters?.height===200)wall=o;});
  a.ok(wall);a.equal(wall.position.y,100);a.equal(wall.scale.y,1);a.equal(wall.scale.x,48);w.update(7,19,true);
  a.equal(wall.scale.x,19);a.equal(wall.scale.z,19);a.equal(wall.scale.y,1);a.equal(wall.material.uniforms.time.value,7);a.equal(wall.material.uniforms.radius.value,19);
}));
test('each morph family builds distinct bounded geometry and is cloneable',()=>withWorld('FOLD_SAFE',(w)=>{
  const shapes=R.props.map((_,i)=>w.prop(i));
  a.ok(shapes.every(g=>g.isGroup&&g.children.length>=2&&g.children.length<=12));
  const signatures=shapes.map(g=>g.children.map(m=>[m.geometry.type,m.position.y,m.scale.x,m.scale.y,m.scale.z]));
  a.equal(new Set(signatures.map(JSON.stringify)).size,6);
  a.ok(shapes.every(g=>g.clone().children.length===g.children.length));
}));
test('quality tiers bound ocean geometry and mist, and disposal removes world from scene',()=>{
  const names=['FOLD_SAFE','PC_BALANCED','PC_HIGH','HORIZON_ULTRA'];let last=0;
  for(const tier of names)withWorld(tier,(w,scene)=>{a.ok(w.config.segments>last);last=w.config.segments;a.ok(w.config.mist<=96);a.ok(w.config.pixel<=2);a.equal(scene.children.includes(w.group),true);});
  withWorld('FOLD_SAFE',(w,scene)=>{w.dispose();a.equal(scene.children.includes(w.group),false);});
});
