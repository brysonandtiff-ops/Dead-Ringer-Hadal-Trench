'use strict';
const {test}=require('node:test'),a=require('node:assert/strict');
const T=require('../vendor/three-r128.min.js');
require('../js/dead-ringer-graphics.js');
require('../js/dead-ringer-cpu-renderer.js');
const G=global.DeadRingerGraphics,C=global.DeadRingerCpuRenderer;
test('pixel verification rejects blank, wrong, incomplete and nonfinite readbacks',()=>{
 a.equal(G.pixelPass(new Uint8Array([51,153,102,255])),true);
 a.equal(G.pixelPass([52,149,106,250]),true);
 for(const p of [[0,0,0,255],[51,153,102],[51,NaN,102,255],[255,0,0,255]])a.equal(Boolean(G.pixelPass(p)),false);
});
test('actual graphics smoke renders into a target, reads it and disposes it on both results',()=>{
 let disposed=0,target=null,renders=0,reads=0;
 const gl={NO_ERROR:0,isContextLost:()=>false,getError:()=>0};
 const renderer={getContext:()=>gl,setRenderTarget(v){target=v;if(v)v.addEventListener('dispose',()=>disposed++);},setScissorTest(){},clear(){},render(scene,cam){a.equal(target.width,4);a.ok(scene.children[0].material.isShaderMaterial);a.ok(cam.isOrthographicCamera);renders++;},readRenderTargetPixels(t,x,y,w,h,p){a.equal(target,t);a.deepEqual([x,y,w,h],[2,2,1,1]);p.set(reads++?[0,0,0,255]:[51,153,102,255]);}};
 a.equal(G.verify(T,renderer),true);a.equal(target,null);
 a.equal(G.verify(T,renderer),false);a.equal(target,null);
 a.equal(renders,2);a.equal(disposed,2);
 gl.isContextLost=()=>true;a.equal(G.verify(T,renderer),false);a.equal(renders,2);
});
test('failed WebGL candidates are disposed; successful candidates retain the supplied canvas',()=>{
 const canvas={},r={capabilities:{isWebGL2:true},dispose(){this.disposed=true}};
 const failed=G.attemptWebGL(T,canvas,{create:()=>r,check:()=>false});
 a.equal(failed.ok,false);a.equal(r.disposed,true);
 const good={capabilities:{isWebGL2:true},dispose(){a.fail('successful renderer disposed')}};
 const result=G.attemptWebGL(T,canvas,{create:()=>good,check:()=>true});
 a.equal(result.ok,true);a.equal(result.canvas,canvas);a.equal(result.renderer,good);a.equal(result.kind,'WEBGL 2');
 a.equal(G.attemptWebGL(T,canvas,{create(){throw Error('No context')}}).ok,false);
});
test('render meter is bounded, distinguishes missing data and resets cadence after long interruption',()=>{
 const m=G.meter(3);a.equal(m.summary().medianMs,null);
 m.record(0,10);m.record(20,30);m.record(40,55);m.record(60,80);
 const s=m.summary();a.equal(s.samples,3);a.equal(s.medianMs,15);a.equal(s.p95Ms,20);a.ok(s.submissionHz>0);
 a.equal(m.record(NaN,8),false);a.equal(m.record(8,2),false);
 m.record(5000,5010);a.equal(m.summary().submissionHz,null);
 m.reset();a.deepEqual(m.summary(),{samples:0,medianMs:null,p95Ms:null,submissionHz:null});
});
test('baked geometry components join shared vertices but never bridge disconnected armor',()=>{
 const arr=new Float32Array([0,0,0,1,0,0,0,1,0, 1,0,0,1,1,0,0,1,0, 9,0,0,10,0,0,9,1,0]);
 a.deepEqual(C.splitComponents(arr),[[0,3],[6]]);
 const indexed=new Float32Array([0,0,0,1,0,0,0,1,0,1,1,0,9,0,0,10,0,0,9,1,0]);
 a.deepEqual(C.splitComponents(indexed,new Uint16Array([0,1,2,1,3,2,4,5,6])),[[0,3],[6]]);
});
test('near multi-part batches project separate hulls with finite drawing coordinates',()=>{
 const n=()=>{},finite=(...v)=>a.ok(v.every(Number.isFinite)),gradient=(...v)=>{finite(...v);return {addColorStop(i){finite(i)}}};
 const ctx={fillRect:finite,beginPath:n,moveTo:finite,lineTo:finite,closePath:n,stroke:n,fill:n,save:n,restore:n,clip:n,rect:finite,translate:finite,createLinearGradient:gradient,createRadialGradient:gradient};
 const scene=new T.Scene();scene.userData.inspection=true;
 const left=new T.SphereGeometry(.35,14,12).toNonIndexed(),right=left.clone();left.translate(-.75,0,0);right.translate(.75,0,0);
 const arr=new Float32Array(left.attributes.position.array.length+right.attributes.position.array.length);arr.set(left.attributes.position.array);arr.set(right.attributes.position.array,left.attributes.position.array.length);
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(arr,3));
 const mat=new T.MeshStandardMaterial({color:0x8d765a});scene.add(new T.Mesh(geo,mat));
 const r=C.create(T,{getContext:()=>ctx});r.setSize(640,420);r.setViewport(0,0,640,420);
 const cam=new T.PerspectiveCamera(60,640/420,.1,40);cam.position.z=4;cam.lookAt(0,0,0);
 r.render(scene,cam);a.equal(r.getStats().components,2);a.equal(r.getStats().polygons,2);
 r.dispose();left.dispose();right.dispose();geo.dispose();mat.dispose();
});

test('acceleration status never treats a successful WebGL context as hardware proof',()=>{
 const renderer=name=>({getContext:()=>({RENDERER:7937,isContextLost:()=>false,getParameter:key=>{a.equal(key,7937);return name;},getExtension(){a.fail('unmasked fingerprint queried');}})});
 a.equal(G.accelerationStatus({isCpuRenderer:true,getContext(){a.fail('CPU queried as GL');}}),'CPU_COMPATIBILITY');
 for(const name of ['ANGLE (SwiftShader Device)','llvmpipe (LLVM)','softpipe','lavapipe','Software Rasterizer','Microsoft Basic Render Driver','GDI Generic','ANGLE (WARP)'])
  a.equal(G.accelerationStatus(renderer(name)),'SOFTWARE_WEBGL_REPORTED',name);
 for(const name of ['WebKit WebGL','Adreno (TM) 830','ANGLE (vendor)','',null])
  a.equal(G.accelerationStatus(renderer(name)),'WEBGL_ACCELERATION_UNVERIFIED');
 a.equal(G.accelerationStatus({getContext(){throw Error('blocked');}}),'WEBGL_ACCELERATION_UNVERIFIED');
 a.equal(G.accelerationStatus({getContext:()=>({isContextLost:()=>true,getParameter(){a.fail('lost context queried');}})}),'WEBGL_ACCELERATION_UNVERIFIED');
 a.match(G.accelerationLabel('SOFTWARE_WEBGL_REPORTED'),/hardware not verified/);
 a.match(G.accelerationLabel('WEBGL_ACCELERATION_UNVERIFIED'),/not verified/);
 a.match(G.accelerationLabel('CPU_COMPATIBILITY'),/not WebGL/);
});
