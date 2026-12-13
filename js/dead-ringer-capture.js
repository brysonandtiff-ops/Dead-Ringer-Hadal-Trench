/* S.I.R.E. browser evidence adapter: capture actual completed canvas frames.
 * Compatible with Three.js WebGL (copy synchronously after render) and Canvas2D.
 * No microphone, screen sharing, uploads, network calls, or hidden recording. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.DeadRingerCapture=api;})(globalThis,function(){
 'use strict';
 const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
 const mimeOptions=['video/webm;codecs=vp8','video/webm','video/mp4'];
 function dimensions(w,h,max=1280){
  if(!Number.isFinite(w)||!Number.isFinite(h)||w<1||h<1)throw Error('Invalid source dimensions');
  const s=Math.min(1,max/Math.max(w,h));
  return {width:Math.max(2,Math.floor(w*s/2)*2),height:Math.max(2,Math.floor(h*s/2)*2)};
 }
 function create({makeCanvas=()=>document.createElement('canvas'),Recorder=globalThis.MediaRecorder,clock=()=>performance.now(),onResult=()=>{},onStatus=()=>{},limitMs=30000,maxBytes=32*1024*1024}={}){
  let pending=null,record=null,disposed=false;
  const status=(text)=>onStatus(text);
  const stopTracks=r=>{if(r.stream)for(const t of r.stream.getTracks())try{t.stop();}catch(_){}};
  const canvasFor=(source,max)=>{const c=makeCanvas(),d=dimensions(source.width,source.height,max);c.width=d.width;c.height=d.height;const ctx=c.getContext('2d',{alpha:false});if(!ctx)throw Error('Capture canvas unavailable');return {canvas:c,ctx};};
  function copy(source,target){
   if(!source||source.width<1||source.height<1)throw Error('No rendered frame');
   const c=target.canvas,x=target.ctx,s=Math.min(c.width/source.width,c.height/source.height),w=source.width*s,h=source.height*s;
   x.fillStyle='#04070d';x.fillRect(0,0,c.width,c.height);x.drawImage(source,(c.width-w)/2,(c.height-h)/2,w,h);
  }
  function snapshot(meta={}){
   if(disposed||pending)return false;
   const request={meta:{...meta},timer:null};
   request.timer=setTimeout(()=>{if(pending===request){pending=null;status('Screenshot failed: no completed frame');}},5000);
   pending=request;status('Screenshot requested');return true;
  }
  function finish(r,reason){
   if(record!==r)return;
   clearTimeout(r.timer);clearTimeout(r.watchdog);stopTracks(r);record=null;
   if(r.cancelled){status('Recording discarded: '+reason);return;}
   if(!r.frames||!r.chunks.length||!r.bytes){status('Recording failed: no encoded frames');return;}
   const type=r.recorder.mimeType||r.chunks[0].type||'video/webm',blob=new Blob(r.chunks,{type});
   onResult({kind:'video',blob,meta:{...r.meta,kind:'continuous_canvas_recording',renderer:r.renderer,sourceWidth:r.sourceWidth,sourceHeight:r.sourceHeight,width:r.target.canvas.width,height:r.target.canvas.height,frameCopies:r.frames,elapsedMs:Math.round(Math.max(0,r.stoppedAt-r.startedAt)),mime:type,reason,audio:false}});
   status('Video ready · '+r.frames+' real frame copies · silent');
  }
  function stop(reason='user'){
   const r=record;if(!r||r.stopping)return false;r.stopping=true;r.stoppedAt=clock();r.reason=reason;clearTimeout(r.timer);
   if(!r.recorder){clearTimeout(r.watchdog);record=null;status('Recording stopped before first frame');return true;}
   try{if(r.recorder.state!=='inactive'){r.watchdog=setTimeout(()=>{if(record===r){r.cancelled=true;finish(r,'encoder finalization timeout');}},4000);r.recorder.stop();}else finish(r,reason);}catch(_){r.cancelled=true;finish(r,'encoder stop failure');}
   return true;
  }
  function start(meta={}){
   if(disposed||record)return false;
   if(typeof Recorder!=='function'){status('Video recording unavailable in this browser');return false;}
   const r={meta:{...meta},frames:0,bytes:0,chunks:[],last:-Infinity,stopping:false,recorder:null,stream:null,watchdog:null};
   r.timer=setTimeout(()=>stop('duration limit'),clamp(limitMs,1000,60000));
   r.watchdog=setTimeout(()=>{if(record===r&&!r.recorder){r.cancelled=true;stop('no completed frame');status('Recording failed: no completed frame');}},5000);
   record=r;status('Recording requested · silent · maximum '+Math.round(clamp(limitMs,1000,60000)/1000)+'s');return true;
  }
  function afterFrame(source,meta={}){
   if(disposed)return;
   if(pending){
    const p=pending;pending=null;clearTimeout(p.timer);
    try{
     // Copy before returning to the browser: WebGL's drawing buffer may be discarded afterwards.
     const target=canvasFor(source,1920);copy(source,target);
     const receipt={...p.meta,...meta,kind:'completed_canvas_frame',sourceWidth:source.width,sourceHeight:source.height,width:target.canvas.width,height:target.canvas.height,mime:'image/png',audio:false};
     target.canvas.toBlob(blob=>{if(disposed)return;if(blob&&blob.size){onResult({kind:'image',blob,meta:receipt});status('Screenshot ready');}else status('Screenshot encoding failed');},'image/png');
    }catch(_){status('Screenshot failed: canvas capture unavailable');}
   }
   const r=record;if(!r||r.stopping)return;
   try{
    const now=clock();
    if(!r.recorder){
     r.target=canvasFor(source,1280);r.sourceWidth=source.width;r.sourceHeight=source.height;r.renderer=meta.renderer||'unknown';r.meta={...r.meta,...meta};
     copy(source,r.target);r.frames=1;r.last=now;
     if(typeof r.target.canvas.captureStream!=='function')throw Error('Canvas stream unavailable');
     r.stream=r.target.canvas.captureStream(15);
     const type=mimeOptions.find(m=>typeof Recorder.isTypeSupported==='function'&&Recorder.isTypeSupported(m));
     r.recorder=new Recorder(r.stream,type?{mimeType:type,videoBitsPerSecond:1800000}:{videoBitsPerSecond:1800000});
     r.recorder.ondataavailable=e=>{
      if(record!==r||!e.data?.size)return;
      r.bytes+=e.data.size;
      if(r.bytes>maxBytes){r.cancelled=true;stop('memory limit');return;}
      r.chunks.push(e.data);
     };
     r.recorder.onstop=()=>finish(r,r.reason||'encoder stopped');
     r.recorder.onerror=()=>{r.cancelled=true;stop('encoder failure');};
     r.startedAt=now;r.recorder.start(500);clearTimeout(r.watchdog);status('Recording actual rendered frames · silent');
    }else{
     // A renderer swap ends the segment. No mixing CPU and WebGL evidence.
     if((meta.renderer||'unknown')!==r.renderer||meta.scene!==r.meta.scene){stop('renderer or scene changed');return;}
     if(now-r.last>=1000/15-1){copy(source,r.target);r.last=now;r.frames++;}
    }
   }catch(_){r.cancelled=true;clearTimeout(r.timer);clearTimeout(r.watchdog);stopTracks(r);if(r.recorder&&r.recorder.state!=='inactive')try{r.recorder.stop();}catch(_){};record=null;status('Recording unavailable: canvas/encoder rejected capture');}
  }
  function dispose(){disposed=true;if(pending){clearTimeout(pending.timer);pending=null;}if(record){const r=record;r.cancelled=true;stop('page closed');stopTracks(r);}}
  return Object.freeze({snapshot,start,stop,afterFrame,dispose,isRecording:()=>!!record,isPending:()=>!!pending});
 }
 return Object.freeze({create,dimensions});
});
