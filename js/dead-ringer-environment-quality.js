/* Shared, bounded graphics budgets and GPU lighting. No remote assets or gameplay mutations. */
(function(root){
  'use strict';
  const quality=Object.freeze({
    FOLD_SAFE:Object.freeze({shadowSize:0,detailCount:80,texSize:128,lightFill:.62,exposure:1.30,pixel:1}),
    PC_BALANCED:Object.freeze({shadowSize:1024,detailCount:160,texSize:256,lightFill:.70,exposure:1.35,pixel:1.4}),
    PC_HIGH:Object.freeze({shadowSize:1536,detailCount:240,texSize:256,lightFill:.78,exposure:1.40,pixel:1.75}),
    HORIZON_ULTRA:Object.freeze({shadowSize:2048,detailCount:320,texSize:512,lightFill:.85,exposure:1.45,pixel:2})
  });
  const profile=tier=>quality[tier]||quality.FOLD_SAFE;
  // Seeded periodic material patterns with deterministic fine grain.
  function textureData(size,kind){
    if(![128,256,512].includes(size))throw RangeError('Unsupported material resolution');
    const out=new Uint8Array(size*size*4),TAU=Math.PI*2;
    const h=(x,y)=>{let n=Math.imul(x+19,374761393)^Math.imul(y+71,668265263);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967296;};
    for(let y=0;y<size;y++)for(let x=0;x<size;x++){
      const u=x/size*TAU,v=y/size*TAU;
      const folds=Math.sin(u*4+Math.sin(v*3)*1.1)+.5*Math.sin(v*7+Math.cos(u*5));
      const grains=h(x,y),cross=Math.abs(Math.sin(u*7+Math.sin(v*4)*.9));
      const pit=Math.pow(Math.max(0,1-cross),10),metal=kind==='steel';
      const value=metal?Math.max(0,Math.min(255,172+folds*15+grains*30-pit*36)):Math.max(0,Math.min(255,104+folds*24+grains*34-pit*44));
      const k=(y*size+x)*4;
      out[k]=value;out[k+1]=Math.min(255,value+(metal?4:9));out[k+2]=Math.min(255,value+(metal?7:15));out[k+3]=255;
    }
    return out;
  }
  function apply(T,renderer,sun,tier,fill){
    const p=profile(tier),gpu=!renderer.isCpuRenderer;
    renderer.toneMappingExposure=p.exposure;
    if(fill)fill.intensity=p.lightFill;
    const enabled=gpu&&!!renderer.shadowMap&&p.shadowSize>0;
    if(renderer.shadowMap){
      renderer.shadowMap.enabled=enabled;
      renderer.shadowMap.type=T.PCFSoftShadowMap;
      renderer.shadowMap.autoUpdate=false;
      renderer.shadowMap.needsUpdate=enabled;
    }
    // The old GPU target belongs to the scene light. Release it on CPU recovery too.
    if(sun){
      if(sun.shadow.map&&(sun.shadow.mapSize.x!==p.shadowSize||!enabled)){sun.shadow.map.dispose();sun.shadow.map=null;}
      sun.castShadow=enabled;
      if(enabled){
        sun.shadow.mapSize.set(p.shadowSize,p.shadowSize);
        const c=sun.shadow.camera;c.left=-49;c.right=49;c.top=49;c.bottom=-49;c.near=.5;c.far=155;c.updateProjectionMatrix();
        sun.shadow.normalBias=.045;sun.shadow.bias=-.0002;sun.shadow.radius=2;
      }
    }
    return {tier:quality[tier]?tier:'FOLD_SAFE',shadowSize:enabled?p.shadowSize:0,detailCount:p.detailCount,textureSize:p.texSize};
  }
  root.DeadRingerEnvironmentQuality=Object.freeze({quality,profile,textureData,apply});
})(globalThis);
