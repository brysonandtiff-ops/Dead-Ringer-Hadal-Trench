'use strict';
const {test}=require('node:test'),a=require('node:assert/strict');
const T=require('../vendor/three-r128.min.js'),R=require('../js/dead-ringer-royale-rules.js'),W=require('../js/dead-ringer-tidal.js');
require('../js/dead-ringer-basin-world.js');require('../js/dead-ringer-cpu-renderer.js');
const C=global.DeadRingerCpuRenderer;
test('five-wave envelope includes correct analytical shoreline normals',()=>{
 const e=.0001;
 for(const r of [5,6])for(const t of [0,.75,3,11])for(const [x,y] of [[0,0],[1,2],[-r*.84,.2],[r*.92,.3],[r+.2,0]]){
  const v=W.sample(x,y,t,r);
  const dx=(W.sample(x+e,y,t,r).height-W.sample(x-e,y,t,r).height)/(2*e);
  const dy=(W.sample(x,y+e,t,r).height-W.sample(x,y-e,t,r).height)/(2*e);
  a.ok(Math.abs(v.dx-dx)<1e-6);a.ok(Math.abs(v.dy-dy)<1e-6);a.ok(Math.abs(v.height)<=.039001);
 }
});
test('water optics respond to motion, viewing angle and depth; texture is deterministic and clipped',()=>{
 const front={x:0,y:9,z:0},grazing={x:0,y:1,z:16},n=80;
 const v=W.texture(n,6,1,front),b=W.texture(n,6,2,front),c=W.texture(n,6,1,grazing);
 a.deepEqual(v,W.texture(n,6,1,front));a.notDeepEqual(v,b);a.notDeepEqual(v,c);
 let colors=new Set(),changed=0,clear=0;
 for(let i=0;i<v.length;i+=4){
  if(v[i+3]===0)clear++;else colors.add([v[i],v[i+1],v[i+2]].join(','));
  if(v[i]!==b[i]||v[i+1]!==b[i+1]||v[i+2]!==b[i+2])changed++;
 }
 a.ok(colors.size>400);a.ok(changed>2000);a.ok(clear>1000);a.equal(v[3],0);
 const out=new Uint8ClampedArray(n*n*4);a.equal(W.texture(n,6,1,front,out),out);a.deepEqual(out,v);
 a.throws(()=>W.texture(n,6,1,front,new Uint8ClampedArray(2)),RangeError);
});
test('affine projection maps source texture triangles to the target triangle',()=>{
 const src=[[1,2],[8,3],[3,9]],dst=[[100,90],[250,110],[120,280]];
 const [A,B,Cc,D,e,f]=C.textureAffine(src,dst);
 for(let i=0;i<3;i++){const [x,y]=src[i];a.ok(Math.abs(A*x+Cc*y+e-dst[i][0])<1e-8);a.ok(Math.abs(B*x+D*y+f-dst[i][1])<1e-8);}
 a.equal(C.textureAffine([[0,0],[1,1],[2,2]],dst),null);
});
test('real CPU scene projects optical water with finite triangles, bounded texture work and reuse',()=>{
 const old=global.document,nop=()=>{},calls={draw:0,pixels:0},finite=(...v)=>a.ok(v.every(Number.isFinite));
 const ctx={fillRect:finite,beginPath:nop,moveTo:finite,lineTo:finite,closePath:nop,stroke:nop,fill:nop,save:nop,restore:nop,clip:nop,rect:finite,translate:finite,transform:finite,drawImage(){calls.draw++;},createImageData(w,h){return{data:new Uint8ClampedArray(w*h*4)}},putImageData(v){calls.pixels+=v.data.length/4;},createLinearGradient(){return {addColorStop:nop}},createRadialGradient(){return {addColorStop:nop}}};
 global.document={createElement(){return{width:0,height:0,getContext(){return ctx}}}};
 const scene=new T.Scene();let world,render;
 try{
  world=global.DeadRingerBasinWorld.build(T,scene,{rules:R,tier:'FOLD_SAFE'});
  render=C.create(T,{getContext:()=>ctx});render.setSize(900,560);render.setViewport(0,0,900,560);
  const cam=new T.PerspectiveCamera(60,900/560,.1,330);cam.position.set(-17,3.4,10);cam.lookAt(-17,.12,-5.2);
  world.update(2,48,false);render.render(scene,cam);
  const s=render.getStats();a.ok(s.texturedWater>0&&s.texturedWater<=4);a.ok(s.waterTriangles>0&&s.waterTriangles<=1024);a.ok(s.waterPixels>0&&s.waterPixels<=4*96*96);a.equal(s.waterPixels,calls.pixels);a.equal(s.waterTriangles,calls.draw);
  render.render(scene,cam);a.equal(render.getStats().waterPixels,0);
  world.update(2.2,48,false);render.render(scene,cam);a.ok(render.getStats().waterPixels>0);
  cam.position.set(-17,.6,0);cam.lookAt(-17,0,-8);render.render(scene,cam);a.ok(render.getStats().waterTriangles<=1024);
 }finally{if(render)render.dispose();if(world)world.dispose();if(old===undefined)delete global.document;else global.document=old;}
});
