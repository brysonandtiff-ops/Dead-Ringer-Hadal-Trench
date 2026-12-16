'use strict';
// Actual Three.js scene traversal with a controlled Canvas2D command sink.
// Verifies finite/bounded projection and stable geometry, not GPU/pixel quality.
const {test}=require('node:test'),assert=require('node:assert/strict');
const T=require('../vendor/three-r128.min.js'),R=require('../js/dead-ringer-royale-rules.js');
require('../js/dead-ringer-basin-world.js');
require('../js/dead-ringer-cpu-renderer.js');
const W=globalThis.DeadRingerBasinWorld,C=globalThis.DeadRingerCpuRenderer;
function setup(fn){
 const original=globalThis.document;
 const trace=[];
 let canvas={width:0,height:0};
 const check=(...a)=>{assert.ok(a.every(Number.isFinite),'Nonfinite Canvas2D coordinate');};
 const noop=()=>{};
 const gradient=(...a)=>{check(...a);return {addColorStop(n,c){check(n);assert.equal(typeof c,'string');assert.ok(n>=0&&n<=1);}};};
 const ctx={fillRect:check,beginPath:noop,moveTo:check,lineTo:check,closePath:noop,stroke:noop,fill:noop,save:noop,restore:noop,clip:noop,rect:check,translate:check,createLinearGradient:gradient,createRadialGradient:gradient};
 canvas.getContext=()=>ctx;
 globalThis.document={createElement(){return {width:0,height:0,getContext(){return ctx;}};}};
 const scene=new T.Scene();let world,renderer;
 try{
  world=W.build(T,scene,{tier:'FOLD_SAFE',rules:R});world.update(4,48,false);
  renderer=C.create(T,canvas);renderer.setSize(900,560);
  const cam=new T.PerspectiveCamera(68,900/560,.1,330);
  cam.position.set(0,3.3,45.3);cam.lookAt(0,1.3,32);
  fn({scene,world,renderer,cam,canvas,trace});
 }finally{if(renderer)renderer.dispose();if(world)world.dispose();if(original===undefined)delete globalThis.document;else globalThis.document=original;}
}
test('cover bodies retain exact collision dimensions and every gameplay pool retains its original position and radius',()=>setup(({world})=>{
 const bodies=world.group.children.filter(o=>o.userData.surface==='industrial-cover');
 assert.equal(bodies.length,R.cover.length);
 bodies.forEach((o,i)=>{const [x,z,w,d]=R.cover[i];assert.equal(o.position.x,x);assert.equal(o.position.z,z);assert.equal(o.scale.x,w);assert.equal(o.scale.z,d);assert.equal(o.geometry.type,'BoxGeometry');assert.deepEqual([o.userData.groundShadow.x,o.userData.groundShadow.z],[w/2,d/2]);assert.ok(o.material.map?.isCanvasTexture);});
 const pools=world.group.children.filter(o=>o.geometry?.type==='CircleGeometry');
 assert.equal(pools.length,R.pools.length);
 pools.forEach((o,i)=>{const [x,z,r]=R.pools[i];assert.equal(o.position.x,x);assert.equal(o.position.z,z);assert.equal(o.geometry.parameters.radius,r);});
}));
test('real CPU scene projection draws bounded visible floor, water and cover with finite coordinates',()=>setup(({scene,renderer,cam})=>{
 renderer.setViewport(0,0,900,560);renderer.render(scene,cam);
 const s=renderer.getStats();
 assert.ok(s.ground>0&&s.ground<=324);assert.ok(s.wall>0&&s.wall<=640);assert.ok(s.polygons>0&&s.polygons<=12000);assert.ok(s.lines<=2400);
 assert.ok(s.pools>0&&s.pools<=R.pools.length);assert.ok(s.shadow>0&&s.shadow<=40);assert.ok(s.mist<=32);
 renderer.render(scene,cam);assert.deepEqual(renderer.getStats(),s);
}));
test('near-clipped cover and portrait split viewport do not produce invalid coordinates',()=>setup(({scene,world,renderer,cam})=>{
 const [x,z,w,d]=R.cover[0];
 cam.position.set(x+w/2+.05,1.8,z);cam.lookAt(x-w/2,1.5,z);
 renderer.setSize(390,630);cam.aspect=390/315;cam.updateProjectionMatrix();
 renderer.setViewport(0,315,390,315);renderer.render(scene,cam);
 assert.ok(renderer.getStats().polygons<=12000);
 world.update(90,20,true);renderer.setViewport(0,0,390,315);renderer.render(scene,cam);
 assert.ok(renderer.getStats().lines<=2400);
}));
