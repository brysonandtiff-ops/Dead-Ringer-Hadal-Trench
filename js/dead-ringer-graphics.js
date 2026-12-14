/* Actual browser renderer readiness. No external calls, fingerprint collection or FPS claims. */
(function(root){
  'use strict';
  function pixelPass(p){
    return p&&p.length===4&&[51,153,102,255].every((v,i)=>Number.isFinite(p[i])&&Math.abs(p[i]-v)<=6);
  }
  // A successful context constructor alone does not prove that shaders can draw.
  function verify(T,renderer){
    let target,geometry,material;
    try{
      const gl=renderer.getContext();
      if(!gl||gl.isContextLost())return false;
      target=new T.WebGLRenderTarget(4,4,{depthBuffer:false,stencilBuffer:false});
      geometry=new T.PlaneGeometry(2,2);
      material=new T.ShaderMaterial({
        vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',
        fragmentShader:'void main(){gl_FragColor=vec4(.2,.6,.4,1.);}',
        depthTest:false,depthWrite:false,toneMapped:false
      });
      const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,10);
      camera.position.z=2;
      scene.add(new T.Mesh(geometry,material));
      renderer.setRenderTarget(target);
      renderer.setScissorTest(false);
      renderer.clear();
      renderer.render(scene,camera);
      const p=new Uint8Array(4);
      renderer.readRenderTargetPixels(target,2,2,1,1,p);
      return !gl.isContextLost()&&gl.getError()===gl.NO_ERROR&&pixelPass(p);
    }catch(_){return false;}
    finally{
      try{renderer.setRenderTarget(null);}catch(_){}
      if(target)target.dispose();
      if(geometry)geometry.dispose();
      if(material)material.dispose();
    }
  }
  function attemptWebGL(T,canvas,{create,check=verify}={}){
    let renderer;
    try{
      renderer=create?create(canvas):new T.WebGLRenderer({canvas,antialias:false,alpha:false,powerPreference:'high-performance'});
      if(!check(T,renderer)){renderer.dispose();return {ok:false,reason:'WebGL pixel test failed'};}
      return {ok:true,renderer,canvas,kind:renderer.capabilities.isWebGL2?'WEBGL 2':'WEBGL 1',reason:'WebGL pixel test passed'};
    }catch(_){
      if(renderer)try{renderer.dispose();}catch(_){}
      return {ok:false,reason:'WebGL context unavailable'};
    }
  }
  // This is a local diagnostic, not hardware attestation. Do not request the
  // unmasked renderer extension, retain raw driver strings or transmit them.
  function accelerationStatus(renderer){
    if(renderer?.isCpuRenderer===true)return 'CPU_COMPATIBILITY';
    try{
      const gl=renderer.getContext();
      if(gl&&!gl.isContextLost()){
        const name=gl.getParameter(gl.RENDERER);
        if(typeof name==='string'&&/\b(?:swiftshader|llvmpipe|softpipe|lavapipe|software rasterizer|software renderer|software rendering|microsoft basic render driver|gdi generic|warp)\b/i.test(name))
          return 'SOFTWARE_WEBGL_REPORTED';
      }
    }catch(_){}
    // A masked/unknown renderer or successful pixel test proves neither
    // physical hardware acceleration nor device performance.
    return 'WEBGL_ACCELERATION_UNVERIFIED';
  }
  function accelerationLabel(status){
    if(status==='CPU_COMPATIBILITY')return 'CPU compatibility (not WebGL)';
    if(status==='SOFTWARE_WEBGL_REPORTED')return 'Software WebGL reported; hardware not verified';
    return 'WebGL hardware acceleration not verified';
  }
  function meter(limit=90){
    limit=Math.max(2,Math.min(240,Math.floor(limit)||90));
    const samples=[],intervals=[];let last=null;
    const push=(a,v)=>{a.push(v);if(a.length>limit)a.shift();};
    const percentile=(a,p)=>a.length?[...a].sort((x,y)=>x-y)[Math.ceil(a.length*p)-1]:null;
    return {
      reset(){samples.length=intervals.length=0;last=null;},
      record(start,end){
        if(!Number.isFinite(start)||!Number.isFinite(end)||end<start)return false;
        push(samples,end-start);
        if(last!==null&&end>last&&end-last<2000)push(intervals,end-last);
        else if(last!==null)intervals.length=0;
        last=end;return true;
      },
      summary(){
        const median=percentile(samples,.5),p95=percentile(samples,.95),cadence=percentile(intervals,.5);
        return {samples:samples.length,medianMs:median,p95Ms:p95,submissionHz:cadence===null?null:1000/cadence};
      }
    };
  }
  root.DeadRingerGraphics=Object.freeze({pixelPass,verify,attemptWebGL,accelerationStatus,accelerationLabel,meter});
})(globalThis);
