'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),C=require('../js/dead-ringer-capture.js');
function fixture(){
 let now=0,draws=0,tracks=0,recorder,source={width:883,height:453};
 const results=[],statuses=[];
 const canvas=()=>({width:0,height:0,getContext(){return{fillRect(){},drawImage(s){a.equal(s,source);draws++;}}},toBlob(cb){cb(new Blob(['image'],{type:'image/png'}))},captureStream(){return {getTracks(){return[{stop(){tracks++;}}]}}}});
 class Recorder{
  static isTypeSupported(t){return t.startsWith('video/webm')}
  constructor(stream,opts){this.state='inactive';this.mimeType=opts.mimeType;recorder=this}
  start(){this.state='recording'}
  stop(){this.state='inactive';this.ondataavailable({data:new Blob(['real recorder fixture'],{type:'video/webm'})});this.onstop()}
 }
 const c=C.create({makeCanvas:canvas,Recorder,clock:()=>now,onResult:r=>results.push(r),onStatus:s=>statuses.push(s)});
 return {c,source,results,statuses,step(ms,meta={renderer:'CPU 3D',scene:'wreck-preview'}){now+=ms;c.afterFrame(source,meta);},counts:()=>({draws,tracks}),recorder:()=>recorder};
}
test('capture dimensions are even and bounded without upscaling large frames',()=>{
 a.deepEqual(C.dimensions(3840,2160),{width:1280,height:720});a.deepEqual(C.dimensions(883,453),{width:882,height:452});a.throws(()=>C.dimensions(0,1));
});
test('PNG waits for a completed frame and retains renderer/scene receipt',()=>{
 const f=fixture();try{a.ok(f.c.snapshot());a.equal(f.c.snapshot(),false);a.equal(f.results.length,0);f.step(1);a.equal(f.results.length,1);a.equal(f.results[0].meta.renderer,'CPU 3D');a.equal(f.results[0].meta.kind,'completed_canvas_frame');a.equal(f.counts().draws,1);}finally{f.c.dispose()}
});
test('continuous recorder copies bounded frame cadence, stops tracks and emits actual encoded blob',()=>{
 const f=fixture();try{a.ok(f.c.start());a.equal(f.c.start(),false);f.step(0);f.step(30);f.step(40);f.step(70);a.ok(f.c.stop());a.equal(f.results.length,1);a.equal(f.results[0].meta.frameCopies,3);a.equal(f.results[0].meta.audio,false);a.equal(f.results[0].meta.reason,'user');a.equal(f.counts().tracks,1);a.equal(f.c.isRecording(),false);}finally{f.c.dispose()}
});
test('renderer or scene replacement closes recording instead of mixing proof',()=>{
 const f=fixture();try{f.c.start();f.step(0,{renderer:'WEBGL 2',scene:'royale'});f.step(80,{renderer:'CPU 3D',scene:'royale'});a.equal(f.results.length,1);a.equal(f.results[0].meta.renderer,'WEBGL 2');a.equal(f.results[0].meta.frameCopies,1);a.equal(f.results[0].meta.reason,'renderer or scene changed');}finally{f.c.dispose()}
});
test('stopping before first rendered frame and unsupported encoding produce no false media',()=>{
 const f=fixture();try{f.c.start();f.c.stop();a.equal(f.results.length,0);a.equal(f.c.isRecording(),false);}finally{f.c.dispose()}
 const c=C.create({Recorder:null});a.equal(c.start(),false);c.dispose();
});

test('completed-frame PNG and continuous video preserve separate acceleration and hardware-proof fields',()=>{
 const f=fixture(),meta={renderer:'WEBGL 2',acceleration:'SOFTWARE_WEBGL_REPORTED',hardwareGpuVerified:false,scene:'wreck-preview'};
 try{
  a.ok(f.c.snapshot());f.step(1,meta);
  a.ok(f.c.start());f.step(1,meta);f.step(80,meta);a.ok(f.c.stop());
  a.equal(f.results.length,2);
  for(const result of f.results){
   a.equal(result.meta.renderer,'WEBGL 2');
   a.equal(result.meta.acceleration,'SOFTWARE_WEBGL_REPORTED');
   a.equal(result.meta.hardwareGpuVerified,false);
   a.equal(Object.hasOwn(result.meta,'rawRenderer'),false);
  }
 }finally{f.c.dispose()}
});
