/* Optional CPU 3D compatibility renderer. Three.js scene + camera, Canvas2D output.
 * Flat-shaded geometry approximation; not WebGL, not a shader or FPS certification.
 * No network, dependencies, or alterations to simulation and input ownership. */
(function(root){
  'use strict';
  // Baked material meshes contain several rigid pieces. Group triangles by shared
  // local vertices so a convex approximation cannot bridge disconnected armor.
  function splitComponents(arr,index){
    const n=Math.floor((index?index.length:arr.length/3)/3);
    const parent=Int32Array.from({length:n},(_,i)=>i),rank=new Uint8Array(n),owner=new Map();
    function find(i){while(parent[i]!==i){parent[i]=parent[parent[i]];i=parent[i];}return i;}
    function join(a,b){a=find(a);b=find(b);if(a===b)return;if(rank[a]<rank[b]){parent[a]=b;}else{parent[b]=a;if(rank[a]===rank[b])rank[a]++;}}
    const at=i=>index?index[i]:i;
    const key=i=>{const k=at(i)*3;return Math.round(arr[k]*100000)+':'+Math.round(arr[k+1]*100000)+':'+Math.round(arr[k+2]*100000);};
    for(let i=0;i<n;i++)for(let j=0;j<3;j++){const k=key(i*3+j),seen=owner.get(k);if(seen!==undefined)join(i,seen);else owner.set(k,i);}
    const groups=new Map();
    for(let i=0;i<n;i++){const k=find(i);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(i*3);}
    return [...groups.values()];
  }
  // Transform a triangle of texture-pixel coordinates into a screen triangle.
  function textureAffine(src,dst){
    const [a,b,c]=src,[p,q,r]=dst,ux=b[0]-a[0],uy=b[1]-a[1],vx=c[0]-a[0],vy=c[1]-a[1];
    const den=ux*vy-uy*vx;if(Math.abs(den)<1e-8)return null;
    const X=q[0]-p[0],Y=q[1]-p[1],Z=r[0]-p[0],W=r[1]-p[1];
    const A=(X*vy-Z*uy)/den,B=(Y*vy-W*uy)/den,C=(Z*ux-X*vx)/den,D=(W*ux-Y*vx)/den;
    const e=p[0]-A*a[0]-C*a[1],f=p[1]-B*a[0]-D*a[1],m=[A,B,C,D,e,f];
    return m.every(Number.isFinite)?m:null;
  }
  function create(T,canvas){
    const ctx=canvas.getContext('2d',{alpha:false});if(!ctx)throw Error('Canvas2D unavailable');
    const tides=root.DeadRingerTidal||(typeof module==='object'&&module.exports?require('./dead-ringer-tidal.js'):null);
    let size={w:1,h:1},pixel=1,view=[0,0,1,1],disposed=false;
    const transform=new T.Matrix4(),modelView=new T.Matrix4(),normalMatrix=new T.Matrix3(),instance=new T.Matrix4(),world=new T.Matrix4();
    const v3=new T.Vector3(),light=new T.Vector3(-.4,.8,.35).normalize(),color=new T.Color(),emissive=new T.Color();
    // Match the existing scene's fixed key/fill directions; CPU approximation only.
    const wetKey=new T.Vector3(-24,35,18).normalize(),wetFill=new T.Vector3(35,14,-15).normalize();
    const cache=new WeakMap();
    const waterCache=new WeakMap();
    const surfaceCache=new WeakMap();
    let shadeCache=new WeakMap(),depthAtmosphere=false;
    const clamp=(v,l,h)=>Math.max(l,Math.min(h,v));
    const near=.16,MAX_POLYGONS=12000,MAX_LINES=2400;
    let stats={polygons:0,lines:0,ground:0,wall:0,shadow:0,pools:0};
    const hash=(x,y)=>{let n=Math.imul(x+913,1597334677)^Math.imul(y+317,3812015801);n=Math.imul(n^(n>>>16),2246822519);return ((n^(n>>>13))>>>0)/4294967296;};
    // Stable, world-space fractured basalt surface. No screen-space noise or grid motion.
    const terrain=[],N=18,step=108/N;
    const corner=(x,z)=>[-54+x*step+(x>0&&x<N?(hash(x,z)-.5)*step*.78:0),.001,-54+z*step+(z>0&&z<N?(hash(z+71,x)-.5)*step*.78:0)];
    for(let z=0;z<N;z++)for(let x=0;x<N;x++){
      const q=[corner(x,z),corner(x+1,z),corner(x+1,z+1),corner(x,z+1)],r=hash(x+19,z+37);
      const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
      const c=mix(mix(q[0],q[1],.29+r*.35),mix(q[3],q[2],.33+r*.3),.48);
      const crack=[mix(q[0],q[1],.19+r*.57),mix(c,q[1],.12),mix(c,q[3],.08),mix(q[2],q[3],.2+r*.6)];
      const wet=[mix(c,q[0],.18),mix(c,q[1],.44),mix(c,q[2],.24),mix(c,q[3],.34)];
      terrain.push({q,r,center:c,crack,wet});
    }
    function points(geometry){let p=cache.get(geometry);if(p)return p;const a=geometry.getAttribute('position');if(!a)return null;const arr=a.array,index=geometry.index?.array;const n=index?index.length:a.count;p={arr,index,n,count:a.count};cache.set(geometry,p);return p;}
    function cameraPoint(x,y,z,m){const e=m.elements;return [e[0]*x+e[4]*y+e[8]*z+e[12],e[1]*x+e[5]*y+e[9]*z+e[13],-(e[2]*x+e[6]*y+e[10]*z+e[14])];}
    function clipNear(poly){const output=[];for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],ia=a[2]>=near,ib=b[2]>=near;if(ia)output.push(a);if(ia!==ib){const t=(near-a[2])/(b[2]-a[2]);output.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,near]);}}return output;}
    function hull(p){if(p.length<4)return p;const a=p.slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1]),lower=[],upper=[];const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);for(const q of a){while(lower.length>1&&cross(lower.at(-2),lower.at(-1),q)<=0)lower.pop();lower.push(q);}for(let i=a.length-1;i>=0;i--){const q=a[i];while(upper.length>1&&cross(upper.at(-2),upper.at(-1),q)<=0)upper.pop();upper.push(q);}lower.pop();upper.pop();return lower.concat(upper);}
    function css(m,d,shade=1,override=null){
      // Reuse quantized material lighting across triangles in the current frame only.
      let bucket,key;
      if(m?.uuid&&override===null){
        d=Math.max(0,Math.round(d*2)/2);shade=Math.round(shade*24)/24;
        bucket=shadeCache.get(m);if(!bucket){bucket=new Map();shadeCache.set(m,bucket);}
        key=d+':'+shade;if(bucket.has(key))return bucket.get(key);
      }
      if(override)color.setHex(override);else if(m?.color)color.copy(m.color);else color.setHex(0x1a4c59);
      if(m?.emissive){emissive.copy(m.emissive).multiplyScalar(Math.min(1.5,m.emissiveIntensity||0));color.add(emissive);}
      // Approximate the restrained amber room bounce only on tagged V17
      // environment materials, never on actors, props or gameplay effects.
      if(override===null&&m?.userData?.v17WarmBounce){
        const b=clamp(m.userData.v17WarmBounce,0,.07);
        color.r+=b;color.g+=b*.39;color.b+=b*.065;
      }
      // The existing hunter material colors are linear; convert once to display RGB.
      if(m?.map&&m?.color&&m.color.r>.5&&m.color.g>.5&&m.color.b>.5)color.multiplyScalar(.56);
      color.multiplyScalar(shade);color.convertLinearToSRGB();
      // Environment-only depth separation. No actor, projectile, supply or
      // hazard recolour, and no full-screen haze masking combat cues.
      const environment=depthAtmosphere&&override===null&&m?.userData?.v191Environment===true;
      const fog=environment?clamp(1-Math.exp(-.00032*d*d),0,.48):clamp(d/155,0,.7);
      const rgb=[color.r,color.g,color.b].map((x,i)=>Math.round(clamp(x*(1-fog)+(environment?[.075,.16,.20]:[.035,.095,.13])[i]*fog,0,1)*255));
      const out='rgb('+rgb.join(',')+')';if(bucket)bucket.set(key,out);return out;
    }
    function render(scene,camera){
      if(disposed)return;shadeCache=new WeakMap();scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);camera.matrixWorldInverse.copy(camera.matrixWorld).invert();
      const [vx,vy,vw,vh]=view,ox=vx*pixel,oy=(size.h-vy-vh)*pixel,w=vw*pixel,h=vh*pixel;if(w<=0||h<=0)return;
      const px=camera.projectionMatrix.elements[0]*w/2,py=camera.projectionMatrix.elements[5]*h/2;
      const ortho=camera.isOrthographicCamera===true,inspection=scene.userData.inspection===true;
      const cinematic=!inspection&&scene.children.some(o=>o.visible&&o.userData.v17Atmosphere===true);
      depthAtmosphere=cinematic&&scene.children.some(o=>o.visible&&o.userData.v191Atmosphere===true);
      const wetLight=depthAtmosphere&&scene.children.some(o=>o.visible&&o.userData.v195WetLight===true);
      const project=p=>ortho
        ?[w/2+p[0]*px+camera.projectionMatrix.elements[12]*w/2,h/2-p[1]*py-camera.projectionMatrix.elements[13]*h/2]
        :[w/2+p[0]*px/p[2],h/2-p[1]*py/p[2]];
      const polygons=[],lines=[],wall=[],wallLines=[],pools=[],shadows=[],mist=[],poolSites=[],shoreFaces=[],shoreLines=[];
      let surfaceDetailLines=0;
      let surfaceTextureFaces=0;
      let componentsDrawn=0;
      let texturedWater=0,waterTriangles=0,waterPixels=0;
      const add=(poly,m,shade=1,override=null,pass=polygons)=>{if(pass.length>=MAX_POLYGONS)return;poly=clipNear(poly);if(poly.length<3)return;const q=poly.map(project);const xs=q.map(x=>x[0]),ys=q.map(x=>x[1]);if(Math.max(...xs)<0||Math.min(...xs)>w||Math.max(...ys)<0||Math.min(...ys)>h)return;const d=poly.reduce((s,p)=>s+p[2],0)/poly.length;const item={q,d,fill:css(m,d,shade,override),alpha:m?.transparent?clamp(m.opacity??.8,.05,1):1};pass.push(item);return item;};
      function line3(a,b,m,pass=lines,width=1,override=null){
        if(pass.length>=MAX_LINES||a[2]<near&&b[2]<near)return;
        if(a[2]<near){const f=(near-a[2])/(b[2]-a[2]);a=[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f,near];}
        else if(b[2]<near){const f=(near-b[2])/(a[2]-b[2]);b=[b[0]+(a[0]-b[0])*f,b[1]+(a[1]-b[1])*f,near];}
        const q=project(a),v=project(b),d=(a[2]+b[2])/2;
        if(Math.max(q[0],v[0])<0||Math.min(q[0],v[0])>w||Math.max(q[1],v[1])<0||Math.min(q[1],v[1])>h)return;
        pass.push({a:q,b:v,d,color:css(m,d,1,override),alpha:m?.opacity??1,width});
      }
      function drawMesh(o,matrix){
        const g=o.geometry,mat=Array.isArray(o.material)?o.material[0]:o.material;if(!g||!mat||!mat.visible)return;
        const p=points(g);if(!p||p.n<3)return;modelView.multiplyMatrices(camera.matrixWorldInverse,matrix);
        const c=cameraPoint(0,0,0,modelView);const params=g.parameters||{};
        if(g.type==='PlaneGeometry'&&params.width>=100)return; // Background floor, drawn without painter occlusion.
        if(o.userData.v16Shore){
          const at=i=>cameraPoint(p.arr[i*3],p.arr[i*3+1],p.arr[i*3+2],modelView);
          for(let i=0;i+2<p.n&&shoreFaces.length<256;i+=3){
            const a=at(p.index?p.index[i]:i),b=at(p.index?p.index[i+1]:i+1),c=at(p.index?p.index[i+2]:i+2);
            const shade=.68+.24*(.5+.5*Math.sin(i*.73));
            add([a,b,c],mat,shade,null,shoreFaces);
          }
          return;
        }
        if(params.height===200&&mat.isShaderMaterial){
          const n=Math.max(48,Math.min(80,params.radialSegments||64)),time=mat.uniforms?.time?.value||0;
          const heights=[0,3,8,17,32,58,95,145,200];
          const surface=(a,y)=>{const r=1+(tides?tides.wallOffset(a,y,time):.003*Math.sin(a*8.43+time*.55+y*.105));return cameraPoint(Math.sin(a)*r,y-100,Math.cos(a)*r,modelView);};
          const tone=(a,y)=>{const wash=Math.exp(-Math.max(0,y)*.16),deep=Math.exp(-Math.max(0,y)*.018),roll=.5+.5*Math.sin(a*13+y*.065-time*.8+.7*Math.sin(a*29-y*.12+time*.7));const foam=wash*Math.pow(Math.max(0,Math.sin(a*31+y*.94-time*2.7)*Math.sin(a*47-y*1.7+time*2.2)),3);
            // Broader cool/cyan folds and brighter natural wash on the existing wall.
            const rgb=depthAtmosphere?[5+9*deep+8*wash+12*roll+35*foam,15+29*deep+31*wash+29*roll+63*foam,32+35*deep+24*wash+30*roll+65*foam]:[7+11*deep+10*wash+7*roll+30*foam,19+27*deep+29*wash+17*roll+57*foam,34+28*deep+22*wash+16*roll+58*foam];
            return 'rgb('+rgb.map(Math.round).join(',')+')';};
          // Graduated turbulent curtains with a dense, luminous base, not a flat teal fence.
          for(let k=0;k<n;k++){
            const a=k/n*Math.PI*2,b=(k+1)/n*Math.PI*2;
            for(let band=0;band<heights.length-1;band++){
              const y0=heights[band],y1=heights[band+1],wave=.5+.5*Math.sin(a*13+time*.63+band*.82+Math.sin(a*27-band*.55));
              const shade=.57+.34*wave,hex=band===0?0x145e62:band===1?0x0b3d49:band<4?0x092e40:0x081b31;
              const patch=add([surface(a,y0),surface(b,y0),surface(b,y1),surface(a,y1)],{transparent:true,opacity:.85},shade,hex,wall);
              if(patch)patch.gradient=[tone((a+b)/2,y1),tone((a+b)/2,y0)];
            }
          }
          // Subtle braided current ribbons, tied to the moving water surface.
          for(let k=0;k<30;k++){
            const a=k/30*Math.PI*2,phase=time*.49+k*1.73;
            for(let j=0;j<18;j++){
              const u=j/18,v=(j+1)/18;
              const wobble=t=>.055*Math.sin(t*14+phase)+.018*Math.sin(t*27-phase*.55);
              const width=(k%5===0?2.15:1.0),opacity=(k%5===0?.34:.13)+.10*Math.sin(phase+j*.51);
              line3(surface(a+wobble(u),.3+u*112),surface(a+wobble(v),.3+v*112),{opacity:clamp(opacity,.05,.45)},wallLines,width, k%5===0?0x1699a1:0x0d677e);
            }
          }
          // Short irregular shoreline wash segments follow the actual storm surface.
          for(let k=0;k<n;k++){
            const a=k/n*Math.PI*2,b=(k+1)/n*Math.PI*2,crest=.5+.5*Math.sin(a*31-time*2.2);
            if(crest<.26)continue;
            line3(surface(a,.28+crest*.72),surface(b,.28+(.5+.5*Math.sin(b*31-time*2.2))*.72),{opacity:.12+crest*.24},wallLines,1.1,0x278a8e);
          }
          return;
        }
        if(g.type==='TorusGeometry'){
          const r=params.radius||1,n=Math.min(96,Math.max(20,params.tubularSegments||40));
          for(let k=0;k<n;k++){const a=k/n*Math.PI*2,b=(k+1)/n*Math.PI*2;line3(cameraPoint(Math.cos(a)*r,Math.sin(a)*r,0,modelView),cameraPoint(Math.cos(b)*r,Math.sin(b)*r,0,modelView),mat,lines,Math.max(.65,Math.min(2.2,params.tube*18)));}return;
        }
        if(mat.isShaderMaterial&&g.type==='CircleGeometry'){
          const r=params.radius||1,q=[];
          poolSites.push([matrix.elements[12],matrix.elements[14],r]);
          for(let k=0;k<48;k++){const a=k/48*Math.PI*2;q.push(cameraPoint(Math.cos(a)*r,Math.sin(a)*r,0,modelView));}
          const item=add(q,{transparent:true,opacity:.94},1,0x064651,pools);
          if(item){
            item.rim='#245c66';item.stripes=[];item.foam=[];
            const time=mat.uniforms?.time?.value||0;
            if(tides?.texture&&typeof ctx.drawImage==='function'&&typeof ctx.transform==='function'&&typeof document!=='undefined'){
              const ex=matrix.elements,ce=camera.matrixWorld.elements;
              const xs=item.q.map(v=>v[0]),ys=item.q.map(v=>v[1]);
              const sw=Math.min(w,Math.max(...xs))-Math.max(0,Math.min(...xs)),sh=Math.min(h,Math.max(...ys))-Math.max(0,Math.min(...ys));
              const n=sw>330&&sh>105?96:sw>145?64:32;
              const eye=ortho?{x:ce[8]*10,y:ce[9]*10,z:ce[10]*10,orthographic:true}:{x:ce[12]-ex[12],y:ce[13]-ex[13],z:ce[14]-ex[14],orthographic:false};
              item.optical={owner:o,time,radius:r,size:n,eye,triangles:[]};
              // A bounded, displaced mesh for perspective-correct-enough Canvas2D texture projection.
              // Clip in camera space with interpolated UVs; don't divide by a behind-camera depth.
              const steps=sw>330?8:sw>145?5:3,vertices=[];
              for(let j=0;j<=steps;j++)for(let i=0;i<=steps;i++){
                const u=i/steps,v=j/steps,x=(u*2-1)*r,y=(1-v*2)*r;
                vertices.push([...cameraPoint(x,y,tides.sample(x,y,time,r).height,modelView),u,v]);
              }
              function clippedTri(tri){
                const result=[];
                for(let i=0;i<3;i++){
                  const a=tri[i],b=tri[(i+1)%3],inside=a[2]>=near,other=b[2]>=near;
                  if(inside)result.push(a);
                  if(inside!==other){const t=(near-a[2])/(b[2]-a[2]);result.push(a.map((v,k)=>v+(b[k]-v)*t));}
                }
                for(let i=1;i+1<result.length;i++){
                  const tri=[result[0],result[i],result[i+1]],dst=tri.map(project),src=tri.map(v=>[v[3]*n,v[4]*n]);
                  if(Math.max(...dst.map(v=>v[0]))<0||Math.min(...dst.map(v=>v[0]))>w||Math.max(...dst.map(v=>v[1]))<0||Math.min(...dst.map(v=>v[1]))>h)continue;
                  const affine=textureAffine(src,dst);if(affine)item.optical.triangles.push({dst,affine});
                }
              }
              for(let j=0;j<steps;j++)for(let i=0;i<steps;i++){
                const a=j*(steps+1)+i,b=a+1,c=a+steps+1,d=c+1;
                clippedTri([vertices[a],vertices[b],vertices[d]]);clippedTri([vertices[a],vertices[d],vertices[c]]);
              }
            }

            const K=Math.hypot(1.3,.8),nx=1.3/K,ny=.8/K,tx=-ny,ty=nx;
            // Advect the crest lines through the actual disk, sampling the shared height field.
            const phase=1.7*time+Math.PI/2,lo=Math.ceil((-r*K-phase)/(Math.PI*2)),hi=Math.floor((r*K-phase)/(Math.PI*2));
            for(let k=lo;k<=hi;k++){
              const offset=(phase+k*Math.PI*2)/K,half=Math.sqrt(Math.max(0,r*r*.90-offset*offset));
              if(half<.12)continue;
              let prev=null;
              for(let j=0;j<=14;j++){
                const along=(j/14*2-1)*half;
                const bend=.14*Math.sin(along*1.9-time*1.1+k*.83);
                const x=nx*(offset+bend)+tx*along,y=ny*(offset+bend)+ty*along;
                const inside=Math.hypot(x,y)<r*.98;
                const v=tides?tides.sample(x,y,time,r):{height:0,dx:0,dy:0};
                const pt=cameraPoint(x,y,v.height,modelView),alpha=.13+.17*(.5+.5*Math.sin(along*1.25-time*1.7+k));
                if(prev&&inside)line3(prev,pt,{opacity:alpha},item.stripes,1.35,0x4a9498);
                if(prev&&inside&&alpha>.24)line3(prev,pt,{opacity:.11},item.stripes,2.8,0x347579);
                prev=inside?pt:null;
              }
            }
            // Broken capillary glints and shoreline foam, never moving full-circle tell rings.
            for(let k=0;k<32;k++){
              const a=k/32*Math.PI*2,b=(k+.7)/32*Math.PI*2,crest=.5+.5*Math.sin(a*7-time*1.4);
              if(crest<.50)continue;
              const edge=.93+.012*Math.sin(a*9-time*1.4);
              line3(cameraPoint(Math.cos(a)*r*edge,Math.sin(a)*r*edge,.005,modelView),cameraPoint(Math.cos(b)*r*edge,Math.sin(b)*r*edge,.005,modelView),{opacity:.20+crest*.25},item.foam,1.0,0x57acac);
            }
          }return;
        }
        if(!g.boundingSphere)g.computeBoundingSphere();const sphere=g.boundingSphere;const ctr=cameraPoint(sphere.center.x,sphere.center.y,sphere.center.z,modelView);const e=matrix.elements;const scale=Math.max(Math.hypot(e[0],e[1],e[2]),Math.hypot(e[4],e[5],e[6]),Math.hypot(e[8],e[9],e[10]));const radius=sphere.radius*scale;
        if(ctr[2]+radius<near||ctr[2]-radius>camera.far)return;
        if(ctr[2]>radius+near){const center=project(ctr),r=radius*Math.max(px,py)/(ortho?1:Math.max(near,ctr[2]-radius));if(center[0]+r<0||center[0]-r>w||center[1]+r<0||center[1]-r>h)return;}
        if(g.type==='BoxGeometry'){
          const x=(params.width||1)/2,y=(params.height||1)/2,z=(params.depth||1)/2;
          const faces=[
            [[x,-y,-z],[x,y,-z],[x,y,z],[x,-y,z]],
            [[-x,-y,z],[-x,y,z],[-x,y,-z],[-x,-y,-z]],
            [[-x,y,z],[x,y,z],[x,y,-z],[-x,y,-z]],
            [[-x,-y,-z],[x,-y,-z],[x,-y,z],[-x,-y,z]],
            [[-x,-y,z],[x,-y,z],[x,y,z],[-x,y,z]],
            [[x,-y,-z],[-x,-y,-z],[-x,y,-z],[x,y,-z]]
          ];
          const shades=[.71,.52,1,.39,.82,.6];
          const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
          for(let i=0;i<faces.length;i++){
            const q=faces[i].map(a=>cameraPoint(...a,modelView));
            const [a,b,c]=q,ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];
            const facing=(uy*vz-uz*vy)*a[0]+(uz*vx-ux*vz)*a[1]+(ux*vy-uy*vx)*a[2];
            if(!mat.transparent&&mat.side!==T.DoubleSide&&(ortho?(ux*vy-uy*vx)<0:facing<0))continue;
            const face=add(q,mat,shades[i]);if(!face)continue;
            if(o.userData.v16Surface){
              // Local face shading, no geometry, new hitbox or postprocess.
              const relief=depthAtmosphere&&mat?.userData?.v191Environment===true;
              face.gradient=[css(mat,face.d,Math.min(1.25,shades[i]*(relief?1.38:1.15))),css(mat,face.d,shades[i]*(relief?.43:.66))];
            }
            // Bounded affine texture overlay on existing visible, unclipped faces.
            // Reuse the original material map; no geometry or simulation changes.
            if(depthAtmosphere&&mat?.userData?.v191Environment===true&&o.userData.v16Surface&&mat.map?.image?.data&&surfaceTextureFaces<24&&q.every(p=>p[2]>=near)&&ctr[2]<20){
              const dst=q.map(project),xs=dst.map(p=>p[0]),ys=dst.map(p=>p[1]);
              if(Math.max(...xs)-Math.min(...xs)>48&&Math.max(...ys)-Math.min(...ys)>48){
                const image=mat.map.image;
                const src=[[0,image.height],[0,0],[image.width,0],[image.width,image.height]];
                const triangles=[[0,1,2],[0,2,3]].map(ids=>({dst:ids.map(k=>dst[k]),affine:textureAffine(ids.map(k=>src[k]),ids.map(k=>dst[k]))}));
                if(triangles.every(t=>t.affine)){face.surfaceTexture={map:mat.map,triangles};surfaceTextureFaces++;}
              }
            }
            if(o.userData.surface==='industrial-cover'&&!o.userData.naturalRock&&ctr[2]<45){
              face.edge=true;face.detail=[];
              const xs=face.q.map(v=>v[0]),ys=face.q.map(v=>v[1]);
              if(Math.max(...xs)-Math.min(...xs)>18&&Math.max(...ys)-Math.min(...ys)>18){
                const detail=(a,b,color,opacity,width)=>line3(a,b,{opacity},face.detail,width,color);
                for(const t of [.12,.49,.88]){
                  detail(mix(q[0],q[3],t),mix(q[1],q[2],t),0x03070d,.58,1.35);
                  detail(mix(q[0],q[3],t+.013),mix(q[1],q[2],t+.013),0x52686b,.32,.8);
                }
                detail(mix(q[0],q[1],.16),mix(q[3],q[2],.16),0x070d12,.65,1.4);
                detail(mix(q[0],q[1],.87),mix(q[3],q[2],.87),0x8b724e,.36,.8);
                for(const u of [.19,.81]){
                  detail(mix(q[0],q[3],u),mix(mix(q[0],q[1],.23),mix(q[3],q[2],.23),u),0x805b43,.25,2.0);
                }
              }
            }
            if(o.userData.v16Surface&&ctr[2]<28&&surfaceDetailLines<420){
              const xs=face.q.map(v=>v[0]),ys=face.q.map(v=>v[1]);
              if(Math.max(...xs)-Math.min(...xs)>26&&Math.max(...ys)-Math.min(...ys)>22){
                face.detail=face.detail||[];
                const prev=face.detail.length;
                const dline=(a,b,col,op,width)=>{if(surfaceDetailLines+face.detail.length-prev<420)line3(a,b,{opacity:op},face.detail,width,col);};
                const uv=(u,v)=>mix(mix(q[0],q[1],u),mix(q[3],q[2],u),v);
                // Wear and bolt highlights stay clipped to the actual visible face.
                for(const u of [.09,.91])for(const v of [.12,.88]){
                  dline(uv(u-.012,v),uv(u+.012,v),0x0b151b,.8,2.0);
                  dline(uv(u-.008,v-.012),uv(u+.008,v-.012),0xc2a477,.75,.9);
                }
                for(const u of [.24,.61,.82]){
                  dline(uv(u,.22),uv(u+.012,.76),0x203c43,.32,1.2);
                }
                if(o.userData.v16Surface==='deck'||o.userData.v16Surface==='rail'){
                  dline(uv(.06,.13),uv(.94,.13),0x93b6ba,.36,1.1);
                }
                surfaceDetailLines+=face.detail.length-prev;
              }
            }
          }return;
        }
        // Complex baked parts get a projected geometric silhouette LOD. Near simple
        // meshes retain original triangles, transformed by the same model matrices.
        if(polygons.length>=MAX_POLYGONS)return;
        const useHull=p.n>1200||(ctr[2]>24&&p.n>240)||polygons.length>MAX_POLYGONS-400;
        if(useHull&&g.type==='BufferGeometry'&&p.n>1200&&(inspection||ctr[2]<12)&&polygons.length<MAX_POLYGONS-400){
          // Preserve the actual disconnected piece outlines of the close/inspected model.
          // Each piece uses its own stable depth, not a single hull over a material batch.
          if(!p.components)p.components=splitComponents(p.arr,p.index);
          const arr=p.arr,idx=p.index,transformed=new Map();
          const at=i=>{const v=idx?idx[i]:i;if(!transformed.has(v)){const k=v*3;transformed.set(v,cameraPoint(arr[k],arr[k+1],arr[k+2],modelView));}return transformed.get(v);};
          for(const part of p.components){
            if(polygons.length>=MAX_POLYGONS)break;
            const points=[],projected=[];
            // Clip triangles that straddle the near plane before taking the piece hull.
            for(const i of part){
              const a=at(i),b=at(i+1),c=at(i+2);
              const poly=a[2]>=near&&b[2]>=near&&c[2]>=near?[a,b,c]:clipNear([a,b,c]);
              for(const v of poly){points.push(v);projected.push(project(v));}
            }
            if(projected.length<3)continue;
            const q=hull(projected);
            if(q.length<3||Math.max(...q.map(x=>x[0]))<0||Math.min(...q.map(x=>x[0]))>w||Math.max(...q.map(x=>x[1]))<0||Math.min(...q.map(x=>x[1]))>h)continue;
            const d=points.reduce((sum,v)=>sum+v[2],0)/points.length;
            polygons.push({q,d,fill:css(mat,d,.82),gradient:[css(mat,d,1),css(mat,d,.49)],alpha:mat.transparent?clamp(mat.opacity??.8,.05,1):1});
            componentsDrawn++;
          }
          return;
        }
        if(useHull){const arr=p.arr,step=Math.max(1,Math.ceil(p.count/180));const projected=[];for(let i=0;i<p.count;i+=step){const k=i*3,a=cameraPoint(arr[k],arr[k+1],arr[k+2],modelView);if(a[2]>=near)projected.push(project(a));}if(projected.length>=3){const q=hull(projected);if(q.length>=3&&q.some(a=>a[0]>=-w&&a[0]<=w*2&&a[1]>=-h&&a[1]<=h*2))polygons.push({q,d:Math.max(near,ctr[2]),fill:css(mat,ctr[2],.82),alpha:mat.transparent?clamp(mat.opacity??.8,.05,1):1,edge:true});}return;}
        const wetRock=wetLight&&o.userData.v195WetRock===true&&mat.userData?.v191Environment===true&&g.attributes.normal;
        if(wetRock)normalMatrix.getNormalMatrix(matrix);
        const arr=p.arr,idx=p.index;const points3=new Array(p.count);for(let i=0;i<p.count;i++){const k=i*3;points3[i]=cameraPoint(arr[k],arr[k+1],arr[k+2],modelView);}
        for(let i=0;i+2<p.n;i+=3){const a=points3[idx?idx[i]:i],b=points3[idx?idx[i+1]:i+1],c=points3[idx?idx[i+2]:i+2];const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;const len=Math.hypot(nx,ny,nz)||1;const facing=nx*a[0]+ny*a[1]+nz*a[2];if(!mat.transparent&&mat.side!==T.DoubleSide&&(ortho?(ux*vy-uy*vx)<0:facing<0))continue;let shade=clamp(.55+.45*Math.abs((nx*light.x+ny*light.y+nz*light.z)/len),.45,1);
          if(wetRock){
            // Signed world-space normals avoid the old camera-relative light
            // rotating around stationary rocks. Upward wet faces receive a
            // restrained highlight, not a real reflection or shadow map.
            v3.fromBufferAttribute(wetRock,idx?idx[i]:i).applyNormalMatrix(normalMatrix);
            shade=clamp(.23+.88*Math.max(0,v3.dot(wetKey))+.23*Math.max(0,v3.dot(wetFill))+.12*Math.max(0,v3.y),.23,1.35);
          }
          const face=add([a,b,c],mat,shade);
          if(face&&wetRock)face.gradient=[css(mat,face.d,Math.min(1.45,shade*1.22)),css(mat,face.d,shade*.72)];
          else if(face&&o.userData.v16Surface)face.gradient=[css(mat,face.d,shade*1.08),css(mat,face.d,shade*.78)];}
      }
      scene.traverseVisible(o=>{
        const shadow=o.userData.groundShadow;
        if(shadow&&shadows.length<40){
          const e=o.matrixWorld.elements,cx=e[12],cz=e[14],q=[];
          const n=shadow.shape==='box'?4:12;
          for(let i=0;i<n;i++){
            const a=shadow.shape==='box'?(i+.5)*Math.PI/2:i/n*Math.PI*2,k=shadow.shape==='box'?Math.SQRT2:1;
            q.push(cameraPoint(cx+Math.cos(a)*shadow.x*k,.009,cz+Math.sin(a)*shadow.z*k,camera.matrixWorldInverse));
          }
          const item=add(q,{transparent:true,opacity:shadow.strength},1,0x02080b,shadows);
          if(item)item.alpha=shadow.strength;
        }
        if(o.isPoints&&o.geometry?.attributes?.position){
          const pos=o.geometry.attributes.position;modelView.multiplyMatrices(camera.matrixWorldInverse,o.matrixWorld);
          for(let i=0;i<Math.min(pos.count,32);i++){
            const p=cameraPoint(pos.getX(i),pos.getY(i),pos.getZ(i),modelView);if(p[2]<2)continue;
            const q=project(p),r=clamp(1.3*py/p[2],2,30);if(q[0]+r<0||q[0]-r>w||q[1]+r<0||q[1]-r>h)continue;
            mist.push({q,r});
          }
        }
        if(o.isInstancedMesh){for(let i=0;i<o.count;i++){o.getMatrixAt(i,instance);world.multiplyMatrices(o.matrixWorld,instance);drawMesh(o,world);}}else if(o.isMesh)drawMesh(o,o.matrixWorld);else if(o.isLine){const p=points(o.geometry);if(!p)return;modelView.multiplyMatrices(camera.matrixWorldInverse,o.matrixWorld);for(let i=0;i+1<p.count;i+=2){const a=cameraPoint(p.arr[i*3],p.arr[i*3+1],p.arr[i*3+2],modelView),j=(i+1)*3,b=cameraPoint(p.arr[j],p.arr[j+1],p.arr[j+2],modelView);if(a[2]<near&&b[2]<near)continue;line3(a,b,o.material,o.userData.v16Foam?shoreLines:lines,o.userData.strokeWidth||1.5);}}});
      ctx.save();ctx.translate(ox,oy);ctx.beginPath();ctx.rect(0,0,w,h);ctx.clip();
      const sky=ctx.createLinearGradient(0,0,0,h);sky.addColorStop(0,depthAtmosphere?'#04101d':cinematic?'#06121f':'#07131e');sky.addColorStop(.56,depthAtmosphere?'#173d50':cinematic?'#193b4e':'#102d3b');sky.addColorStop(1,depthAtmosphere?'#335b62':cinematic?'#254c55':'#18353c');ctx.fillStyle=sky;ctx.fillRect(0,0,w,h);
      function fill(q,fill,alpha=1,edge=false){if(q.length<3)return;ctx.globalAlpha=alpha;ctx.beginPath();ctx.moveTo(q[0][0],q[0][1]);for(let i=1;i<q.length;i++)ctx.lineTo(q[i][0],q[i][1]);ctx.closePath();ctx.fillStyle=fill;ctx.fill();if(edge){ctx.lineWidth=.6;ctx.strokeStyle='#8fb8bd50';ctx.stroke();}}
      wall.sort((a,b)=>b.d-a.d).forEach(p=>{
        let paint=p.fill;if(p.gradient){const lo=Math.min(...p.q.map(v=>v[1])),hi=Math.max(...p.q.map(v=>v[1]));if(hi-lo>.1){paint=ctx.createLinearGradient(0,lo,0,hi);paint.addColorStop(0,p.gradient[0]);paint.addColorStop(1,p.gradient[1]);}}
        fill(p.q,paint,p.alpha);
      });
      function stroke(l){ctx.globalAlpha=l.alpha;ctx.lineWidth=l.width;ctx.strokeStyle=l.color;ctx.beginPath();ctx.moveTo(...l.a);ctx.lineTo(...l.b);ctx.stroke();}
      wallLines.sort((a,b)=>b.d-a.d).forEach(l=>{
        if(l.width>2){stroke({...l,width:l.width*3,alpha:l.alpha*.25});stroke({...l,width:l.width*.7,alpha:Math.min(.65,l.alpha*1.3)});}
        else stroke(l);
      });
      let groundCount=0;
      if(!inspection){
      // World-space floor, material breakup, and contact shadows are composited before actors.
      const floor=[[-54,0,-54],[54,0,-54],[54,0,54],[-54,0,54]].map(p=>cameraPoint(...p,camera.matrixWorldInverse));const clipped=clipNear(floor);
      const ground=ctx.createLinearGradient(0,h*.34,0,h);ground.addColorStop(0,depthAtmosphere?'#35535e':cinematic?'#2b424d':'#20343d');ground.addColorStop(.42,depthAtmosphere?'#1b323a':cinematic?'#1d333c':'#182930');ground.addColorStop(1,depthAtmosphere?'#0d1823':'#101c25');
      if(clipped.length>2)fill(clipped.map(project),ground,1);
      for(const tile of terrain){
        const center=cameraPoint(...tile.center,camera.matrixWorldInverse);
        if(center[2]<-9||center[2]>85)continue;
        const poly=clipNear(tile.q.map(p=>cameraPoint(...p,camera.matrixWorldInverse)));
        if(poly.length<3)continue;
        const q=poly.map(project);
        if(Math.max(...q.map(p=>p[0]))<0||Math.min(...q.map(p=>p[0]))>w||Math.max(...q.map(p=>p[1]))<0||Math.min(...q.map(p=>p[1]))>h)continue;
        const fog=depthAtmosphere?clamp(1-Math.exp(-.00032*Math.max(0,center[2])**2),0,.78):clamp(center[2]/95,0,.85),r=tile.r;
        const shore=poolSites.reduce((n,[x,z,rr])=>Math.min(n,Math.abs(Math.hypot(tile.center[0]-x,tile.center[2]-z)-rr)),100);
        const damp=clamp(1-shore/4.5,0,1);
        const base=depthAtmosphere?[13+r*20-3*damp,23+r*22+7*damp,32+r*23+9*damp]:[18+r*14-3*damp,28+r*15+4*damp,36+r*17+5*damp],target=depthAtmosphere?[45,77,89]:cinematic?[45,70,82]:[35,54,62];
        const tint=base.map((v,i)=>Math.round(v*(1-fog)+target[i]*fog));
        fill(q,'rgb('+tint.join(',')+')',.86);groundCount++;
        if(center[2]<38&&r>.18){
          const c=tile.crack.map(p=>cameraPoint(...p,camera.matrixWorldInverse)),crack=[];
          for(let i=0;i<c.length-1;i++)line3(c[i],c[i+1],{opacity:.8},crack,1.15,0x02070b);
          crack.forEach(stroke);
          if(r>.48){
            const wet=clipNear(tile.wet.map(p=>cameraPoint(...p,camera.matrixWorldInverse)));
            if(wet.length>=3){
              const wp=wet.map(project);fill(wp,'#3b5960',.14+r*.09);
              const g=[];line3(wet[0],wet[1],{opacity:.18},g,.8,0x527d82);g.forEach(stroke);
            }
          }
        }
      }
      shoreFaces.sort((a,b)=>b.d-a.d).forEach(p=>fill(p.q,p.fill,p.alpha));
      shadows.forEach(p=>fill(p.q,'#02070a',p.alpha));
      function opticalSurface(p){
        const o=p.optical;if(!o||!o.triangles.length)return false;
        let entry=waterCache.get(o.owner);
        if(!entry||entry.size!==o.size){
          const tile=document.createElement('canvas');tile.width=tile.height=o.size;
          const c=tile.getContext('2d');
          if(!c||typeof c.createImageData!=='function'||typeof c.putImageData!=='function')return false;
          entry={tile,c,size:o.size,data:c.createImageData(o.size,o.size),key:''};waterCache.set(o.owner,entry);
        }
        const t=Math.floor(o.time*10)/10,quant=v=>Math.round(v*3)/3;
        const eye={x:quant(o.eye.x),y:quant(o.eye.y),z:quant(o.eye.z),orthographic:o.eye.orthographic};
        const key=[t,eye.x,eye.y,eye.z,eye.orthographic].join(':');
        if(key!==entry.key){tides.texture(o.size,o.radius,t,eye,entry.data.data);entry.c.putImageData(entry.data,0,0);entry.key=key;waterPixels+=o.size*o.size;}
        ctx.globalAlpha=1;
        for(const tri of o.triangles){
          const cx=tri.dst.reduce((n,p)=>n+p[0],0)/3,cy=tri.dst.reduce((n,p)=>n+p[1],0)/3;
          const edge=tri.dst.map(([x,y])=>{const d=Math.hypot(x-cx,y-cy)||1;return [x+(x-cx)/d*.55,y+(y-cy)/d*.55];});
          ctx.save();ctx.beginPath();ctx.moveTo(...edge[0]);ctx.lineTo(...edge[1]);ctx.lineTo(...edge[2]);ctx.closePath();ctx.clip();
          ctx.transform(...tri.affine);ctx.drawImage(entry.tile,0,0);ctx.restore();waterTriangles++;
        }
        texturedWater++;return true;
      }
      for(const p of pools){
        // Clip animated optical texture to the exact pool footprint. Gameplay tells remain separate.
        const ymin=Math.min(...p.q.map(v=>v[1])),ymax=Math.max(...p.q.map(v=>v[1]));
        if(ymax-ymin<.01)continue;
        const gloss=ctx.createLinearGradient(0,ymin,0,ymax);
        gloss.addColorStop(0,'#315e69');gloss.addColorStop(.26,'#194657');gloss.addColorStop(.67,'#0b2637');gloss.addColorStop(1,'#245663');
        fill(p.q,gloss,p.alpha);ctx.save();ctx.beginPath();ctx.moveTo(...p.q[0]);for(let i=1;i<p.q.length;i++)ctx.lineTo(...p.q[i]);ctx.closePath();ctx.clip();if(!opticalSurface(p)){p.stripes.forEach(stroke);p.foam?.forEach(stroke);}ctx.restore();
        ctx.globalAlpha=.43;ctx.strokeStyle=p.rim;ctx.lineWidth=.9;ctx.beginPath();ctx.moveTo(...p.q[0]);for(let i=1;i<p.q.length;i++)ctx.lineTo(...p.q[i]);ctx.closePath();ctx.stroke();
      }
      shoreLines.forEach(stroke);
      for(const m of mist){
        const g=ctx.createRadialGradient(m.q[0],m.q[1],0,m.q[0],m.q[1],m.r);
        g.addColorStop(0,'rgba(90,183,186,.13)');g.addColorStop(1,'rgba(90,183,186,0)');
        ctx.globalAlpha=1;ctx.fillStyle=g;ctx.fillRect(m.q[0]-m.r,m.q[1]-m.r,m.r*2,m.r*2);
      }
      }
      const draws=[...polygons,...lines].sort((a,b)=>b.d-a.d);for(const p of draws){if(p.q){let paint=p.fill;
        if(p.gradient){
          const top=Math.min(...p.q.map(v=>v[1])),bottom=Math.max(...p.q.map(v=>v[1]));
          if(bottom-top>.1){paint=ctx.createLinearGradient(0,top,0,bottom);paint.addColorStop(0,p.gradient[0]);paint.addColorStop(.5,p.fill);paint.addColorStop(1,p.gradient[1]);}
        }
        fill(p.q,paint,p.alpha,p.edge);
        if(p.surfaceTexture&&typeof document!=='undefined'&&typeof ctx.transform==='function'&&typeof ctx.drawImage==='function'){
          const {map,triangles}=p.surfaceTexture;let tile=surfaceCache.get(map);
          if(!tile){
            const im=map.image,c=document.createElement('canvas');c.width=im.width;c.height=im.height;
            const t=c.getContext('2d');
            if(t&&typeof t.createImageData==='function'&&typeof t.putImageData==='function'){
              const data=t.createImageData(im.width,im.height);data.data.set(im.data);t.putImageData(data,0,0);tile=c;surfaceCache.set(map,tile);
            }
          }
          if(tile)for(const tri of triangles){
            ctx.save();ctx.globalAlpha=.22;ctx.beginPath();ctx.moveTo(...tri.dst[0]);ctx.lineTo(...tri.dst[1]);ctx.lineTo(...tri.dst[2]);ctx.closePath();ctx.clip();ctx.transform(...tri.affine);ctx.drawImage(tile,0,0);ctx.restore();
          }
        }
        if(p.detail&&p.detail.length){ctx.save();ctx.beginPath();ctx.moveTo(...p.q[0]);for(let i=1;i<p.q.length;i++)ctx.lineTo(...p.q[i]);ctx.closePath();ctx.clip();p.detail.forEach(stroke);ctx.restore();}}else stroke(p);}
      stats={polygons:polygons.length,lines:lines.length,ground:groundCount,wall:wall.length,shadow:shadows.length,pools:pools.length,mist:mist.length,components:componentsDrawn,waveSegments:pools.reduce((n,p)=>n+p.stripes.length+(p.foam?.length||0),0),texturedWater,waterTriangles,waterPixels,shoreFaces:shoreFaces.length,shoreLines:shoreLines.length,surfaceDetailLines};
      ctx.restore();ctx.globalAlpha=1;
    }
    return {isCpuRenderer:true,getStats(){return {...stats};},setPixelRatio(r){pixel=clamp(Number(r)||1,.5,1);},setSize(w,h){size={w,h};canvas.width=Math.max(1,Math.round(w*pixel));canvas.height=Math.max(1,Math.round(h*pixel));},setViewport(x,y,w,h){view=[x,y,w,h];},setScissor(){},setScissorTest(){},render,dispose(){disposed=true;}};
  }
  root.DeadRingerCpuRenderer=Object.freeze({create,splitComponents,textureAffine});
})(globalThis);
