/* HADAL ROYALE — drained Mariana Basin. Bundled Three.js r128. */
(function(root){
  'use strict';
  const tiers=Object.freeze({FOLD_SAFE:{segments:64,mist:20,detail:0,pixel:1},PC_BALANCED:{segments:96,mist:38,detail:1,pixel:1.4},PC_HIGH:{segments:128,mist:64,detail:2,pixel:1.75},HORIZON_ULTRA:{segments:160,mist:96,detail:3,pixel:2}});
  function build(T,scene,{tier='FOLD_SAFE',rules=root.HadalRoyale,propsOnly=false}={}){
    const config=tiers[tier]||tiers.FOLD_SAFE,group=new T.Group(),geo=new Set(),mats=new Set(),textures=new Set();scene.add(group);
    const quality=root.DeadRingerEnvironmentQuality;
    const tidal=root.DeadRingerTidal||(typeof module==='object'&&module.exports?require('./dead-ringer-tidal.js'):null);if(!tidal)throw Error('Tidal field unavailable');
    // The dependency is loaded by royale.html; retain standalone Node/world fixtures.
    const detailBudget=quality?quality.profile(tier).detailCount:[80,160,240,320][config.detail];
    const G=(x)=>{geo.add(x);return x;},M=(x)=>{mats.add(x);return x;};
    // Authored sRGB palette is converted once for Three r128's linear lighting.
    const linear=value=>new T.Color(value).convertSRGBToLinear();
    const metal=(color,roughness=.45,emissive=0,emissiveIntensity=0)=>M(new T.MeshStandardMaterial({color:linear(color),roughness,metalness:.68,emissive:linear(emissive),emissiveIntensity}));
    const basalt=M(new T.MeshStandardMaterial({color:linear(0x18232b),roughness:.42,metalness:.09}));
    const steel=metal(0x516871,.38),rust=metal(0x775142,.61),copper=metal(0xb18556,.36),dark=metal(0x263c45,.62);
    const cyan=metal(0x00d6ff,.28,0x00d6ff,.65),emerald=metal(0x00efc7,.35,0x00efc7,.55),amber=metal(0xfbbf24,.45,0xff9a19,.8),violet=metal(0xa855f7,.4,0x8c32ef,.6);
    const boxGeo=G(new T.BoxGeometry(1,1,1)),sphereGeo=G(new T.SphereGeometry(1,12,8)),cylGeo=G(new T.CylinderGeometry(1,1,1,12)),coneGeo=G(new T.ConeGeometry(1,1,6)),ringGeo=G(new T.TorusGeometry(1,.035,6,32));
    function mesh(parent,g,m,x,y,z,sx=1,sy=1,sz=1){const o=new T.Mesh(g,m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);parent.add(o);return o;}
    function box(parent,m,x,y,z,w,h,d){return mesh(parent,boxGeo,m,x,y,z,w,h,d);}
    const rand=(()=>{let n=0x8f3512;return()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);})();
    function materialTexture(){
      const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');x.fillStyle='#141e27';x.fillRect(0,0,256,256);
      // Layer broad sediment patches, mineral veins, grain and fractured wet edges.
      const detailRand=(()=>{let n=0x41dd;return()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);})();
      for(let i=0;i<250;i++){const v=Math.floor(12+detailRand()*24);x.fillStyle='rgba('+v+','+(v+12)+','+(v+19)+',.24)';x.fillRect(detailRand()*256,detailRand()*256,12+detailRand()*45,5+detailRand()*29);}
      for(let i=0;i<1800;i++){const v=Math.floor(15+rand()*45);x.fillStyle='rgba('+v+','+(v+8)+','+(v+15)+',.45)';x.fillRect(rand()*256,rand()*256,1+rand()*8,1+rand()*3);}
      for(let i=0;i<500;i++){const v=Math.floor(33+detailRand()*26);x.fillStyle='rgba('+v+','+(v+11)+','+(v+15)+',.28)';x.fillRect(detailRand()*256,detailRand()*256,2+detailRand()*6,.7+detailRand());}
      x.lineWidth=1.4;for(let i=0;i<24;i++){let a=rand()*256,b=rand()*256;x.beginPath();x.moveTo(a,b);for(let j=0;j<4;j++){a+=(rand()-.5)*24;b+=(rand()-.5)*24;x.lineTo(a,b);}x.strokeStyle='#071016';x.stroke();}
      const tex=new T.CanvasTexture(c);tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(22,22);tex.encoding=T.sRGBEncoding;textures.add(tex);return tex;
    }
    // Two reusable procedural maps; no external assets or new mesh geometry.
    const floorMap=materialTexture();
    const cliffMap=floorMap.clone();cliffMap.repeat.set(1,1);cliffMap.needsUpdate=true;textures.add(cliffMap);
    const cliff=M(new T.MeshStandardMaterial({color:linear(0x69747c),roughness:.76,metalness:.08,map:cliffMap}));
    const floor=M(new T.MeshStandardMaterial({color:linear(0xd1dce0),roughness:.36,metalness:.14,map:floorMap}));
    if(quality&&config.detail>0){
      const size=quality.profile(tier).texSize;
      const detail=new T.DataTexture(quality.textureData(size,'basalt'),size,size,T.RGBAFormat);
      detail.wrapS=detail.wrapT=T.RepeatWrapping;detail.repeat.set(31,31);detail.generateMipmaps=true;detail.minFilter=T.LinearMipmapLinearFilter;detail.magFilter=T.LinearFilter;detail.needsUpdate=true;textures.add(detail);
      floor.roughnessMap=detail;
      if(config.detail>=2){floor.bumpMap=detail;floor.bumpScale=.055;}
    }
    function plateTexture(){
      const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');
      x.fillStyle='#b6bec1';x.fillRect(0,0,256,256);
      let n=0x5c20;const sample=()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);
      for(let i=0;i<900;i++){const v=90+Math.floor(sample()*100);x.fillStyle='rgba('+v+','+v+','+v+',.24)';x.fillRect(sample()*256,sample()*256,1+sample()*4,3+sample()*22);}
      for(const y of [10,128,246]){x.fillStyle='#5b646a';x.fillRect(0,y,256,2);x.fillStyle='#d0d7d9';x.fillRect(0,y+2,256,1);}
      for(const u of [12,244])for(const v of [19,118,138,237]){x.fillStyle='#565f64';x.fillRect(u-2,v-2,5,5);x.fillStyle='#dce0e1';x.fillRect(u-1,v-2,3,1);}
      const tex=new T.CanvasTexture(c);tex.encoding=T.sRGBEncoding;textures.add(tex);return tex;
    }
    const plateMap=plateTexture();steel.map=plateMap;rust.map=plateMap;
    if(quality&&config.detail>=1){
      const size=quality.profile(tier).texSize;
      const patina=new T.DataTexture(quality.textureData(size,'steel'),size,size,T.RGBAFormat);
      patina.wrapS=patina.wrapT=T.RepeatWrapping;patina.generateMipmaps=true;patina.minFilter=T.LinearMipmapLinearFilter;patina.magFilter=T.LinearFilter;patina.needsUpdate=true;textures.add(patina);
      steel.roughnessMap=patina;rust.roughnessMap=patina;
      if(config.detail>=2){steel.bumpMap=patina;steel.bumpScale=.035;rust.bumpMap=patina;rust.bumpScale=.055;}
    }
    // Reuse the exact existing prop meshes/materials in Wreck Royale without building a second basin.
    if(propsOnly)return {group,prop,dispose,config};
    const floorMesh=mesh(group,G(new T.PlaneGeometry(108,108)),floor,0,-.03,0);floorMesh.rotation.x=-Math.PI/2;floorMesh.receiveShadow=true;
    const rocks=new T.InstancedMesh(G(new T.DodecahedronGeometry(1,0)),basalt,config.detail?100:56),tmp=new T.Object3D();
    for(let i=0;i<rocks.count;i++){const a=rand()*Math.PI*2,r=49+rand()*6;tmp.position.set(Math.sin(a)*r,0,Math.cos(a)*r);tmp.rotation.set(rand(),rand()*6,rand());tmp.scale.set(1+rand()*3,.4+rand()*2,1+rand()*3);tmp.updateMatrix();rocks.setMatrixAt(i,tmp.matrix);}
    group.add(rocks);
    // Gameplay cover geometry exactly matches the planar collision rectangles.
    for(let k=0;k<rules.cover.length;k++){
      const [x,z,w,d]=rules.cover[k],h=2.5+(k%3)*.55;
      const zone=rules.sectors?.find(v=>v.cover===k);const body=box(group,zone?.id==='caldera'?cliff:zone?.id==='wreck'||k<2?rust:steel,x,h/2,z,w,h,d);body.castShadow=true;body.receiveShadow=true;body.userData.surface='industrial-cover';body.userData.naturalRock=zone?.id==='caldera';body.userData.groundShadow={x:w/2,z:d/2,shape:'box',strength:.27};
      box(group,copper,x,h+.05,z,w,.12,d);
      for(const sign of [-1,1]){
        box(group,dark,x+sign*(w/2-.16),h/2,z,.23,h+.2,d+.06);
        box(group,cyan,x,h*.68,z+sign*(d/2+.025),w*.68,.065,.06);
        box(group,steel,x-w*.3,h*.3,z+sign*(d/2+.04),.2,h*.45,.08);
      }
      if(config.detail>0)for(let i=0;i<3;i++)box(group,rust,x-w*.35+i*w*.35,h*.85,z+d/2+.065,w*.14,.18,.13);
      if(zone){
        const accent=zone.id==='caldera'?amber:zone.id==='lab'?emerald:zone.id==='wreck'?copper:cyan;
        for(const side of [-1,1]){
          box(group,accent,x,h*.74,z+side*(d/2+.026),w*.76,.09,.05);
          box(group,dark,x+side*(w/2-.3),h*.45,z,.33,h*.85,d*.94);
        }
        if(zone.id==='caldera'){
          for(let j=0;j<3;j++)mesh(group,coneGeo,basalt,x-w*.23+j*w*.23,h+.12,z,w*.21,.3,d*.28);
        }else{
          for(let j=0;j<3;j++)box(group,zone.id==='wreck'?rust:dark,x-w*.28+j*w*.28,h+.14,z,w*.18,.24,d*.85);
        }
      }
    }
    // Instanced raised plate fittings, within the existing cover faces, with at most 8cm surface relief.
    const fittingGeo=boxGeo;
    function batch(name,material,items){
      if(!items.length)return null;
      const inst=new T.InstancedMesh(fittingGeo,material,items.length);inst.name=name;
      inst.userData.environmentDetail=true;inst.frustumCulled=false;
      const t=new T.Object3D();
      items.forEach((a,i)=>{t.position.set(a[0],a[1],a[2]);t.rotation.set(0,a[6]||0,0);t.scale.set(a[3],a[4],a[5]);t.updateMatrix();inst.setMatrixAt(i,t.matrix);});
      inst.instanceMatrix.needsUpdate=true;group.add(inst);return inst;
    }
    const plates=[],rivets=[],lights=[],insets=[];
    rules.cover.forEach(([x,z,w,d],k)=>{
      const h=2.5+(k%3)*.55;
      for(const sign of [-1,1]){
        for(const u of [-.30,.30]){
          const zFace=z+sign*(d/2+.018);
          plates.push([x+u*w,h*.43,zFace,.085,h*.75,.065,0]);
          rivets.push([x+u*w,h*.78,zFace,.12,.11,.08,0]);
          insets.push([x+u*w,h*.23,zFace,w*.17,.13,.045,0]);
        }
        plates.push([x+sign*(w/2+.018),h*.48,z,.08,h*.74,d*.84,0]);
        if(config.detail>=1)for(const u of [-.30,0,.30])rivets.push([x+sign*(w/2+.018),h*.78,z+u*d,.09,.11,.12,0]);
      }
      lights.push([x,h+.018,z,w*.30,.036,.09,0]);
    });
    batch('Cover inset ribs',dark,plates);batch('Cover fasteners',copper,rivets);batch('Cover recessed panels',rust,insets);batch('Cover deck service lights',cyan,lights);
    // Sediment is flush with the ground, deterministic, and excluded from combat pools and cover.
    const sediment=[],seabedRand=(()=>{let n=0x92df;return()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);})();
    for(let j=0;j<detailBudget*10&&sediment.length<detailBudget;j++){
      const x=(seabedRand()-.5)*94,z=(seabedRand()-.5)*94;
      if(Math.hypot(x,z)>47||rules.isBlocked(x,z,.20)||rules.pools.some(([a,b,r])=>Math.hypot(x-a,z-b)<r+.3))continue;
      const w=.11+seabedRand()*.33,d=.12+seabedRand()*.45;
      sediment.push([x,.012,z,w,.024,d,seabedRand()*Math.PI*2]);
    }
    batch('Flush basalt fragments',basalt,sediment);
    const detailCounts={plates:plates.length,rivets:rivets.length,insets:insets.length,lights:lights.length,sediment:sediment.length};
    const trail=new T.Group();trail.name='Ground-level connected sector routes';group.add(trail);
    for(const [ri,route] of (rules.routes||[]).entries()){
      for(let j=1;j<route.length;j++){
        const [ax,az]=route[j-1],[bx,bz]=route[j],dx=bx-ax,dz=bz-az,len=Math.hypot(dx,dz);
        const n=Math.max(1,Math.floor(len/5.5));
        for(let k=1;k<=n;k++){
          const t=(k-.5)/n,x=ax+dx*t,z=az+dz*t;
          if(rules.pools.some(([u,v,r])=>Math.hypot(x-u,z-v)<r+.8))continue;
          const marker=box(trail,ri<4?copper:dark,x,.009,z,.32,.018,1.05);marker.rotation.y=Math.atan2(dx,dz);
          marker.userData.routeMark=true;
        }
      }
    }
    // Shallow tidepools are actual gameplay locations, not decorative off-grid clues.
    const poolMat=M(new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{time:{value:0}},vertexShader:tidal.poolVertex,fragmentShader:tidal.poolFragment}));
    for(const [x,z,r] of rules.pools){const p=mesh(group,G(tidal.disk(T,r,[48,64,80,96][config.detail],[6,10,14,18][config.detail])),poolMat,x,.033,z);p.rotation.x=-Math.PI/2;p.userData.tidalPool=true;}
    // Scenic landmark silhouettes outside the playable collision circle.
    function landmark(a){
      const g=new T.Group();g.position.set(Math.sin(a)*57,0,Math.cos(a)*57);g.rotation.y=a;group.add(g);return g;
    }
    function brace(parent,mat,a,b,thick){
      const A=new T.Vector3(...a),B=new T.Vector3(...b),v=B.clone().sub(A),mid=A.clone().add(B).multiplyScalar(.5);
      const o=box(parent,mat,mid.x,mid.y,mid.z,thick,v.length(),thick);
      o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());return o;
    }
    const wreck=landmark(-2.3);wreck.name='Shipwreck Graveyard / non-playable skyline';
    const hull=mesh(wreck,cylGeo,rust,0,5,0,4.8,27,4.8);hull.rotation.z=Math.PI/2+.15;
    box(wreck,dark,0,9,0,24,2,6);box(wreck,steel,3,12,0,6,7,5);
    // Broken conning tower, bridge, keel ribs and antenna mast reinforce the existing wreck.
    box(wreck,steel,3,15.7,0,7.2,.7,5.6);box(wreck,rust,-7,10.7,0,7,2.0,4.5);
    box(wreck,dark,5.2,19,0,1.1,7.1,1.1);box(wreck,copper,5.2,21.2,0,5.3,.30,.35);
    for(let i=0;i<5;i++){
      const x=-8+i*4;box(wreck,cyan,x,9.6,3.1,1.4,.15,.1);
      box(wreck,dark,x,6.7,4.25,.22,4.0,.16);
    }
    for(const x of [1.0,3.0,5.0])box(wreck,cyan,x,13.5,2.53,1.25,.48,.08);
    brace(wreck,rust,[-12,9.7,3],[-5,14.1,3],.27);
    brace(wreck,steel,[-12,9.7,-3],[-5,14.1,-3],.27);
    box(wreck,copper,-12,9.5,0,.35,.25,6.3);
    const rig=landmark(.9);rig.name='Sunken Oil Derrick / non-playable skyline';
    for(const x of [-6,6])for(const z of [-5,5])box(rig,rust,x,10,z,1.25,20,1.25);
    for(const y of [7,14,20]){box(rig,steel,0,y,0,15,.6,13);for(const x of [-6.5,6.5])box(rig,copper,x,y+1,0,.15,.15,13);}
    box(rig,dark,0,26,0,2.1,12,2.1);box(rig,amber,4,30,0,13,.5,.6);
    for(const z of [-5,5]){
      brace(rig,rust,[-6,1,z],[6,14,z],.42);
      brace(rig,rust,[6,7,z],[-6,20,z],.42);
      box(rig,cyan,0,14.6,z,10,.16,.1);
    }
    brace(rig,steel,[0,30,0],[12,24,0],.45);
    brace(rig,steel,[0,27,0],[12,24,0],.35);
    brace(rig,dark,[12,24,0],[12,12,0],.075);
    box(rig,copper,12,12,0,.7,.75,.7);
    const lab=landmark(2.2);lab.name='Abyssal Kelp Laboratory / non-playable skyline';
    mesh(lab,sphereGeo,steel,0,3,0,9,6,6);
    for(let i=-2;i<=2;i++){
      box(lab,emerald,i*2.2,3.5,5.6,1.4,3,.2);
      box(lab,dark,i*2.2-.82,3.5,5.72,.16,3.2,.16);
    }
    box(lab,steel,0,6.5,0,12,.45,5.0);box(lab,copper,0,6.9,0,2.5,.3,4.0);
    box(lab,dark,-8,2.5,0,4.5,5,5.5);box(lab,cyan,-8,3.8,2.8,3.2,.15,.08);
    for(const x of [-6.5,6.5])brace(lab,rust,[x,0,4.8],[x,5.8,1.2],.26);
    const smoker=landmark(-.5);smoker.name='Hydrothermal Caldera / non-playable skyline';
    for(let i=0;i<8;i++){const h=6+rand()*9;mesh(smoker,cylGeo,basalt,(i%4-1.5)*4,h/2,Math.floor(i/4)*6,1.3,h,1.3);mesh(smoker,coneGeo,amber,(i%4-1.5)*4,h+.3,Math.floor(i/4)*6,1.2,.7,1.2);}
    // Additional visible vents use the existing scenic zone, not gameplay prop spawns.
    for(const x of [-7,5]){
      mesh(smoker,cylGeo,basalt,x,4,-4,2.1,8,2.1);
      mesh(smoker,cylGeo,rust,x,7.6,-4,2.35,.55,2.35);
      mesh(smoker,sphereGeo,amber,x,7.95,-4,1.1,.21,1.1);
    }
    // Additional visible surface structure on the existing skyline assemblies.
    // No walkable tiers are added. Keep geometry outside the combat rules.
    for(const sign of [-1,1]){
      for(let i=0;i<5;i++){
        const x=-8+i*4;
        box(wreck,rust,x,8.1,sign*4.3,1.8,.48,.14);
        box(wreck,copper,x,8.4,sign*4.37,1.5,.085,.10);
      }
      brace(rig,dark,[-6,14,sign*5],[6,7,sign*5],.32);
      for(let y=8;y<=18;y+=2)box(rig,rust,sign*6.3,y,0,.23,.18,9);
    }
    for(let i=0;i<5;i++)box(lab,steel,-4.4+i*2.2,1.0,5.76,1.5,.35,.16);
    // A 200m geometry shell is rendered with analytical currents, not fluid simulation.
    const wallUniforms={time:{value:0},radius:{value:rules.START_RADIUS}};
    const wallMat=M(new T.ShaderMaterial({side:T.DoubleSide,transparent:true,depthWrite:false,uniforms:wallUniforms,vertexShader:tidal.wallVertex,fragmentShader:tidal.wallFragment}));
    const wall=mesh(group,G(new T.CylinderGeometry(1,1,200,config.segments,[8,16,24,32][config.detail],true)),wallMat,0,100,0,rules.START_RADIUS,1,rules.START_RADIUS);
    wall.renderOrder=4;
    const stormRing=mesh(group,G(new T.TorusGeometry(1,.013,6,config.segments)),M(new T.MeshBasicMaterial({color:0x00efc7,transparent:true,opacity:.85})),0,.09,0,rules.START_RADIUS,rules.START_RADIUS,1);stormRing.rotation.x=-Math.PI/2;
    const mistPos=new Float32Array(config.mist*3),mistGeo=G(new T.BufferGeometry());mistGeo.setAttribute('position',new T.BufferAttribute(mistPos,3));
    const mist=M(new T.PointsMaterial({color:0x64cbd5,size:1.6,transparent:true,opacity:.22,depthWrite:false,blending:T.AdditiveBlending}));
    const mistPoints=new T.Points(mistGeo,mist);mistPoints.frustumCulled=false;group.add(mistPoints);
    const beacon=new T.Group();group.add(beacon);
    mesh(beacon,cylGeo,steel,0,.12,0,2.8,.24,2.8);
    const halo=mesh(beacon,ringGeo,emerald,0,.27,0,2.7,2.7,1);halo.rotation.x=-Math.PI/2;
    const beam=mesh(beacon,G(new T.CylinderGeometry(.26,.65,27,16,1,true)),M(new T.MeshBasicMaterial({color:0x00efc7,transparent:true,opacity:.23,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending})),0,13.5,0);
    beacon.visible=false;
    function prop(type){
      const g=new T.Group();
      if(type===0){mesh(g,sphereGeo,steel,0,.7,0,.63,.63,.63);for(let i=0;i<7;i++){const a=i*Math.PI*2/7;const o=mesh(g,coneGeo,rust,Math.sin(a)*.73,.7,Math.cos(a)*.73,.16,.38,.16);o.rotation.z=-Math.sin(a)*Math.PI/2;o.rotation.x=Math.cos(a)*Math.PI/2;}mesh(g,sphereGeo,amber,0,1.36,0,.08,.08,.08);}
      else if(type===1){mesh(g,sphereGeo,dark,0,.35,0,.57,.35,.57);for(let i=0;i<5;i++){const a=i*2.4;mesh(g,sphereGeo,emerald,Math.sin(a)*.29,.7+i*.1,Math.cos(a)*.29,.2,.42,.2);}}
      else if(type===2){mesh(g,cylGeo,basalt,0,.85,0,.36,1.7,.36);mesh(g,cylGeo,rust,0,1.63,0,.48,.18,.48);mesh(g,sphereGeo,amber,0,1.68,0,.31,.09,.31);}
      else if(type===3){mesh(g,sphereGeo,rust,0,.95,0,.78,.93,.78);mesh(g,cylGeo,dark,0,.24,0,.8,.24,.8);mesh(g,sphereGeo,cyan,0,1.02,.68,.23,.23,.10);}
      else if(type===4){const b=mesh(g,coneGeo,copper,0,.72,0,.62,1.05,.62);b.rotation.z=Math.PI;mesh(g,cylGeo,copper,0,.21,0,.68,.13,.68);mesh(g,sphereGeo,dark,0,1.3,0,.17,.17,.17);}
      else{mesh(g,cylGeo,rust,0,.35,0,.48,.7,.48);mesh(g,sphereGeo,steel,0,.78,0,.42,.35,.42);mesh(g,cylGeo,dark,0,1.23,0,.07,.83,.07);mesh(g,sphereGeo,cyan,0,1.67,0,.12,.12,.12);}
      g.traverse(o=>{if(o.isMesh&&!o.material.transparent){o.castShadow=true;o.receiveShadow=true;}});
      return g;
    }
    function update(time,radius,beaconActive=false){beacon.visible=beaconActive;beam.material.opacity=.19+.06*Math.sin(time*4);wallUniforms.time.value=time;wallUniforms.radius.value=radius;wall.scale.set(radius,1,radius);stormRing.scale.set(radius,radius,1);poolMat.uniforms.time.value=time;
      for(let i=0;i<config.mist;i++){const a=i/config.mist*Math.PI*2+time*.018;mistPos[i*3]=Math.sin(a)*(radius-.6);mistPos[i*3+1]=.35+((i*19%13)/13)*3.1+.25*Math.sin(time+i);mistPos[i*3+2]=Math.cos(a)*(radius-.6);}
      mistGeo.attributes.position.needsUpdate=true;
    }
    function dispose(){scene.remove(group);geo.forEach(g=>g.dispose());mats.forEach(m=>m.dispose());textures.forEach(t=>t.dispose());}
    return {group,prop,update,dispose,config,tiers,detailCounts};
  }
  root.DeadRingerBasinWorld=Object.freeze({build,tiers});
})(globalThis);
