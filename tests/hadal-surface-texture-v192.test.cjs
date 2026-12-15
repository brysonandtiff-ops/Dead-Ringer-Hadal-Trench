'use strict';
const {test}=require('node:test'),a=require('node:assert/strict');
const T=require('../vendor/three-r128.min.js');
require('../js/dead-ringer-cpu-renderer.js');
test('existing material maps are projected, cached, bounded and disabled in inspection',()=>{
 const nop=()=>{},grad=()=>({addColorStop:nop});
 let draws=0,writes=0;
 const ctx={fillRect:nop,beginPath:nop,moveTo:nop,lineTo:nop,closePath:nop,stroke:nop,fill:nop,save:nop,restore:nop,clip:nop,rect:nop,translate:nop,transform(...v){a.ok(v.every(Number.isFinite))},drawImage(){draws++},createLinearGradient:grad,createRadialGradient:grad};
 const saved=global.document;
 global.document={createElement(){return {getContext(){return {createImageData(w,h){return {data:new Uint8ClampedArray(w*h*4)}},putImageData(){writes++}}}}}};
 const s=new T.Scene(),g=new T.Group();s.add(g);g.userData.v17Atmosphere=true;g.userData.v191Atmosphere=true;
 const tex=new T.DataTexture(new Uint8Array(16).fill(255),2,2,T.RGBAFormat);
 const mat=new T.MeshStandardMaterial({map:tex});mat.userData.v191Environment=true;
 const geo=new T.BoxGeometry(2,2,2);
 for(let i=0;i<40;i++){const m=new T.Mesh(geo,mat);m.userData.v16Surface='bulkhead';g.add(m);}
 const r=global.DeadRingerCpuRenderer.create(T,{getContext:()=>ctx});
 const cam=new T.PerspectiveCamera(68,1.5,.1,100);cam.position.set(0,0,5);cam.lookAt(0,0,0);
 try{
 r.setSize(720,480);r.setViewport(0,0,720,480);r.render(s,cam);
 a.ok(draws>0);a.ok(draws<=48);a.equal(writes,1);
 const first=draws;draws=0;r.render(s,cam);a.equal(draws,first);a.equal(writes,1);
 s.userData.inspection=true;draws=0;r.render(s,cam);a.equal(draws,0);
 delete s.userData.inspection;g.userData.v191Atmosphere=false;r.render(s,cam);a.equal(draws,0);
 }finally{r.dispose();geo.dispose();mat.dispose();tex.dispose();if(saved===undefined)delete global.document;else global.document=saved;}
});
