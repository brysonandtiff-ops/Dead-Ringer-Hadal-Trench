/* Optional CPU 3D compatibility renderer. Three.js scene + camera, Canvas2D output.
 * Flat-shaded geometry approximation; not WebGL, not a shader or FPS certification.
 * No network, dependencies, or alterations to simulation and input ownership. */
(function(root){
  'use strict';
  function create(T,canvas){
    const ctx=canvas.getContext('2d',{alpha:false});if(!ctx)throw Error('Canvas2D unavailable');
    let size={w:1,h:1},pixel=1,view=[0,0,1,1],disposed=false;
    const transform=new T.Matrix4(),modelView=new T.Matrix4(),normalMatrix=new T.Matrix3(),instance=new T.Matrix4(),world=new T.Matrix4();
    const v3=new T.Vector3(),light=new T.Vector3(-.4,.8,.35).normalize(),color=new T.Color(),emissive=new T.Color();
    const cache=new WeakMap();
    const clamp=(v,l,h)=>Math.max(l,Math.min(h,v));
    const near=.16,MAX_POLYGONS=12000;
    function points(geometry){let p=cache.get(geometry);if(p)return p;const a=geometry.getAttribute('position');if(!a)return null;const arr=a.array,index=geometry.index?.array;const n=index?index.length:a.count;p={arr,index,n,count:a.count};cache.set(geometry,p);return p;}
    function cameraPoint(x,y,z,m){const e=m.elements;return [e[0]*x+e[4]*y+e[8]*z+e[12],e[1]*x+e[5]*y+e[9]*z+e[13],-(e[2]*x+e[6]*y+e[10]*z+e[14])];}
    function clipNear(poly){const output=[];for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],ia=a[2]>=near,ib=b[2]>=near;if(ia)output.push(a);if(ia!==ib){const t=(near-a[2])/(b[2]-a[2]);output.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,near]);}}return output;}
    function hull(p){if(p.length<4)return p;const a=p.slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1]),lower=[],upper=[];const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);for(const q of a){while(lower.length>1&&cross(lower.at(-2),lower.at(-1),q)<=0)lower.pop();lower.push(q);}for(let i=a.length-1;i>=0;i--){const q=a[i];while(upper.length>1&&cross(upper.at(-2),upper.at(-1),q)<=0)upper.pop();upper.push(q);}lower.pop();upper.pop();return lower.concat(upper);}
    function css(m,d,shade=1,override=null){
      if(override)color.setHex(override);else if(m?.color)color.copy(m.color);else color.setHex(0x1a4c59);
      if(m?.emissive){emissive.copy(m.emissive).multiplyScalar(Math.min(1.5,m.emissiveIntensity||0));color.add(emissive);}
      // The existing hunter material colors are linear; convert once to display RGB.
      if(m?.map&&m?.color&&m.color.r>.5&&m.color.g>.5&&m.color.b>.5)color.multiplyScalar(.56);
      color.multiplyScalar(shade);color.convertLinearToSRGB();const fog=clamp(d/155,0,.7);
      const rgb=[color.r,color.g,color.b].map((x,i)=>Math.round(clamp(x*(1-fog)+[.035,.095,.13][i]*fog,0,1)*255));
      return 'rgb('+rgb.join(',')+')';
    }
    function render(scene,camera){
      if(disposed)return;scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);camera.matrixWorldInverse.copy(camera.matrixWorld).invert();
      const [vx,vy,vw,vh]=view,ox=vx*pixel,oy=(size.h-vy-vh)*pixel,w=vw*pixel,h=vh*pixel;if(w<=0||h<=0)return;
      const px=camera.projectionMatrix.elements[0]*w/2,py=camera.projectionMatrix.elements[5]*h/2;
      const project=p=>[w/2+p[0]*px/p[2],h/2-p[1]*py/p[2]];
      const polygons=[],lines=[],wall=[],wallLines=[];
      const add=(poly,m,shade=1,override=null,pass=polygons)=>{if(pass.length>=MAX_POLYGONS)return;poly=clipNear(poly);if(poly.length<3)return;const q=poly.map(project);const xs=q.map(x=>x[0]),ys=q.map(x=>x[1]);if(Math.max(...xs)<0||Math.min(...xs)>w||Math.max(...ys)<0||Math.min(...ys)>h)return;const d=poly.reduce((s,p)=>s+p[2],0)/poly.length;pass.push({q,d,fill:css(m,d,shade,override),alpha:m?.transparent?clamp(m.opacity??.8,.05,1):1});};
      function line3(a,b,m,pass=lines,width=1,override=null){
        if(a[2]<near&&b[2]<near)return;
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
        if(params.height===200&&mat.isShaderMaterial){
          const n=Math.max(32,Math.min(64,params.radialSegments||64)),time=mat.uniforms?.time?.value||0;
          for(let k=0;k<n;k++){const a=k/n*Math.PI*2,b=(k+1)/n*Math.PI*2;const aa=[Math.sin(a),Math.cos(a)],bb=[Math.sin(b),Math.cos(b)];
            for(let band=0;band<6;band++){const y0=-100+band*200/6,y1=-100+(band+1)*200/6;const s=.7+.25*Math.sin(a*17+time*.8+band*1.2);add([cameraPoint(aa[0],y0,aa[1],modelView),cameraPoint(bb[0],y0,bb[1],modelView),cameraPoint(bb[0],y1,bb[1],modelView),cameraPoint(aa[0],y1,aa[1],modelView)],{transparent:true,opacity:.65},s,band===0?0x126875:0x10333c,wall);}
          }
          // A small number of moving currents along the actual cylindrical surface.
          for(let k=0;k<24;k++){
            const a=k/24*Math.PI*2,phase=time*.55+k*1.73;
            for(let j=0;j<11;j++){
              const u=j/11,v=(j+1)/11,aa=a+.035*Math.sin(u*13+phase),bb=a+.035*Math.sin(v*13+phase);
              line3(cameraPoint(Math.sin(aa),-99+u*105,Math.cos(aa),modelView),cameraPoint(Math.sin(bb),-99+v*105,Math.cos(bb),modelView),{opacity:.22+.09*Math.sin(phase+j*.6)},wallLines,.85,0x13a5ad);
            }
          }return;
        }
        if(g.type==='TorusGeometry'){
          const r=params.radius||1,n=Math.min(96,Math.max(20,params.tubularSegments||40));
          for(let k=0;k<n;k++){const a=k/n*Math.PI*2,b=(k+1)/n*Math.PI*2;line3(cameraPoint(Math.cos(a)*r,Math.sin(a)*r,0,modelView),cameraPoint(Math.cos(b)*r,Math.sin(b)*r,0,modelView),mat,lines,Math.max(.65,Math.min(2.2,params.tube*18)));}return;
        }
        if(mat.isShaderMaterial&&g.type==='CircleGeometry'){
          const r=params.radius||1,q=[];for(let k=0;k<32;k++){const a=k/32*Math.PI*2;q.push(cameraPoint(Math.cos(a)*r,Math.sin(a)*r,0,modelView));}add(q,{transparent:true,opacity:.7},1,0x06717d);return;
        }
        if(!g.boundingSphere)g.computeBoundingSphere();const sphere=g.boundingSphere;const ctr=cameraPoint(sphere.center.x,sphere.center.y,sphere.center.z,modelView);const e=matrix.elements;const scale=Math.max(Math.hypot(e[0],e[1],e[2]),Math.hypot(e[4],e[5],e[6]),Math.hypot(e[8],e[9],e[10]));const radius=sphere.radius*scale;
        if(ctr[2]+radius<near||ctr[2]-radius>camera.far)return;
        if(ctr[2]>radius+near){const center=project(ctr),r=radius*Math.max(px,py)/Math.max(near,ctr[2]-radius);if(center[0]+r<0||center[0]-r>w||center[1]+r<0||center[1]-r>h)return;}
        // Complex baked parts get a projected geometric silhouette LOD. Near simple
        // meshes retain original triangles, transformed by the same model matrices.
        const useHull=p.n>1200||(ctr[2]>24&&p.n>240)||polygons.length>MAX_POLYGONS-400;
        if(useHull){const arr=p.arr,step=Math.max(1,Math.ceil(p.count/180));const projected=[];for(let i=0;i<p.count;i+=step){const k=i*3,a=cameraPoint(arr[k],arr[k+1],arr[k+2],modelView);if(a[2]>=near)projected.push(project(a));}if(projected.length>=3){const q=hull(projected);if(q.length>=3&&q.some(a=>a[0]>=-w&&a[0]<=w*2&&a[1]>=-h&&a[1]<=h*2))polygons.push({q,d:Math.max(near,ctr[2]),fill:css(mat,ctr[2],.82),alpha:mat.transparent?clamp(mat.opacity??.8,.05,1):1,edge:true});}return;}
        const arr=p.arr,idx=p.index;const points3=new Array(p.count);for(let i=0;i<p.count;i++){const k=i*3;points3[i]=cameraPoint(arr[k],arr[k+1],arr[k+2],modelView);}
        for(let i=0;i+2<p.n;i+=3){const a=points3[idx?idx[i]:i],b=points3[idx?idx[i+1]:i+1],c=points3[idx?idx[i+2]:i+2];const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;const len=Math.hypot(nx,ny,nz)||1;const facing=nx*a[0]+ny*a[1]+nz*a[2];if(!mat.transparent&&mat.side!==T.DoubleSide&&facing<0)continue;const shade=clamp(.55+.45*Math.abs((nx*light.x+ny*light.y+nz*light.z)/len),.45,1);add([a,b,c],mat,shade);}
      }
      scene.traverseVisible(o=>{if(o.isInstancedMesh){for(let i=0;i<o.count;i++){o.getMatrixAt(i,instance);world.multiplyMatrices(o.matrixWorld,instance);drawMesh(o,world);}}else if(o.isMesh)drawMesh(o,o.matrixWorld);else if(o.isLine){const p=points(o.geometry);if(!p)return;modelView.multiplyMatrices(camera.matrixWorldInverse,o.matrixWorld);for(let i=0;i+1<p.count;i+=2){const a=cameraPoint(p.arr[i*3],p.arr[i*3+1],p.arr[i*3+2],modelView),j=(i+1)*3,b=cameraPoint(p.arr[j],p.arr[j+1],p.arr[j+2],modelView);if(a[2]<near&&b[2]<near)continue;line3(a,b,o.material,lines,1.5);}}});
      ctx.save();ctx.translate(ox,oy);ctx.beginPath();ctx.rect(0,0,w,h);ctx.clip();
      const sky=ctx.createLinearGradient(0,0,0,h);sky.addColorStop(0,'#07131e');sky.addColorStop(.56,'#102d3b');sky.addColorStop(1,'#18353c');ctx.fillStyle=sky;ctx.fillRect(0,0,w,h);
      function fill(q,fill,alpha=1,edge=false){if(q.length<3)return;ctx.globalAlpha=alpha;ctx.beginPath();ctx.moveTo(q[0][0],q[0][1]);for(let i=1;i<q.length;i++)ctx.lineTo(q[i][0],q[i][1]);ctx.closePath();ctx.fillStyle=fill;ctx.fill();if(edge){ctx.lineWidth=.6;ctx.strokeStyle='#8fb8bd50';ctx.stroke();}}
      wall.sort((a,b)=>b.d-a.d).forEach(p=>fill(p.q,p.fill,p.alpha));
      function stroke(l){ctx.globalAlpha=l.alpha;ctx.lineWidth=l.width;ctx.strokeStyle=l.color;ctx.beginPath();ctx.moveTo(...l.a);ctx.lineTo(...l.b);ctx.stroke();}
      wallLines.sort((a,b)=>b.d-a.d).forEach(stroke);
      // Floor polygon clipped from the actual camera. Broad grid gives depth without expensive texturing.
      const floor=[[-54,0,-54],[54,0,-54],[54,0,54],[-54,0,54]].map(p=>cameraPoint(...p,camera.matrixWorldInverse));const clipped=clipNear(floor);if(clipped.length>2)fill(clipped.map(project),'#15262d',1);
      function groundLine(a,b){const aa=cameraPoint(...a,camera.matrixWorldInverse),bb=cameraPoint(...b,camera.matrixWorldInverse);if(aa[2]<near&&bb[2]<near)return;let p=aa,q=bb;if(p[2]<near){const f=(near-p[2])/(q[2]-p[2]);p=[p[0]+(q[0]-p[0])*f,p[1]+(q[1]-p[1])*f,near];}else if(q[2]<near){const f=(near-q[2])/(p[2]-q[2]);q=[q[0]+(p[0]-q[0])*f,q[1]+(p[1]-q[1])*f,near];}const u=project(p),v=project(q);ctx.beginPath();ctx.moveTo(...u);ctx.lineTo(...v);ctx.stroke();}
      ctx.globalAlpha=.17;ctx.strokeStyle='#527a83';ctx.lineWidth=.65;for(let k=-50;k<=50;k+=5){groundLine([k,.012,-54],[k,.012,54]);groundLine([-54,.012,k],[54,.012,k]);}
      const draws=[...polygons,...lines].sort((a,b)=>b.d-a.d);for(const p of draws){if(p.q)fill(p.q,p.fill,p.alpha,p.edge);else stroke(p);}
      ctx.restore();ctx.globalAlpha=1;
    }
    return {isCpuRenderer:true,setPixelRatio(r){pixel=clamp(Number(r)||1,.5,1);},setSize(w,h){size={w,h};canvas.width=Math.max(1,Math.round(w*pixel));canvas.height=Math.max(1,Math.round(h*pixel));},setViewport(x,y,w,h){view=[x,y,w,h];},setScissor(){},setScissorTest(){},render,dispose(){disposed=true;}};
  }
  root.DeadRingerCpuRenderer=Object.freeze({create});
})(globalThis);
