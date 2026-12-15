/* Deterministic visual-only tidal field. Not a fluid solver. Match boundaries
 * and player-generated ripple events remain authoritative. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.DeadRingerTidal=api;})(globalThis,function(){
  'use strict';
  // Long-period swells plus shorter wind chop. Total vertical amplitude remains <= 3.9cm.
  const waves=Object.freeze([[.013,.83,.46,1.28],[.009,1.47,.77,1.84],[.006,-1,2.4,2.5],[.004,3.9,-2.2,3.0],[.002,-4.4,-3.2,3.7]].map(Object.freeze));
  const clamp=(n,l,h)=>Math.max(l,Math.min(h,n));
  const smooth=(a,b,x)=>{const q=clamp((x-a)/(b-a),0,1);return q*q*(3-2*q);};
  function sample(x,y,time,radius){
    let height=.005*Math.sin(time*.18),dx=0,dy=0;
    for(const [a,kx,ky,w] of waves){const v=kx*x+ky*y-w*time;height+=a*Math.sin(v);dx+=a*kx*Math.cos(v);dy+=a*ky*Math.cos(v);}
    const distance=Math.hypot(x,y),ratio=distance/radius,q=clamp((ratio-.76)/.24,0,1);
    const edge=1-q*q*(3-2*q);
    // Include the derivative of the shore envelope, not just the wave slope.
    const derivative=distance>1e-8?-6*q*(1-q)/(.24*radius*distance):0;
    return {height:height*edge,dx:dx*edge+height*derivative*x,dy:dy*edge+height*derivative*y};
  }
  const mix=(a,b,t)=>a+(b-a)*t;
  const norm=(x,y,z)=>{const l=Math.hypot(x,y,z)||1;return [x/l,y/l,z/l];};
  const LIGHT=norm(-.48,.72,.37);
  // Analytical optical model in display-space colours. No sampled scene image or fluid solver.
  // View vector uses world axes; local disk Y is negative world Z.
  function optics(x,y,t,radius,vx,vy,vz,out=new Uint8ClampedArray(4),offset=0){
    const r=Math.hypot(x,y)/radius,w=sample(x,y,t,radius);
    const shore=1-smooth(.78,1,r);
    const q1=x*11.2+y*7.3-t*3.9+.55*Math.sin(y*3.7+t*.8);
    const q2=x*-8.7+y*14.1-t*4.8+.48*Math.sin(x*3.2-t*.6);
    const q3=x*22.1-y*17.3-t*6.2;
    const mx=.055*Math.cos(q1)+.045*Math.cos(q2)+.020*Math.cos(q3);
    const my=.041*Math.cos(q1)-.066*Math.cos(q2)-.024*Math.cos(q3);
    const N=norm(-w.dx-mx*shore,1,w.dy+my*shore),V=norm(vx,vy,vz);
    const ndv=clamp(N[0]*V[0]+N[1]*V[1]+N[2]*V[2],0,1);
    const fresnel=.0204+.9796*Math.pow(1-ndv,5);
    const H=norm(LIGHT[0]+V[0],LIGHT[1]+V[1],LIGHT[2]+V[2]);
    const nh=clamp(N[0]*H[0]+N[1]*H[1]+N[2]*H[2],0,1);
    const spec=Math.pow(nh,38)*.75+Math.pow(nh,125)*.48;
    const depth=.045+.70*(1-smooth(.28,1,r));
    const tx=x+.17*N[0]*depth,ty=y-.17*N[2]*depth;
    const bed=.5+.5*Math.sin(tx*6.1+Math.sin(ty*5.4)*1.8)*Math.sin(ty*7.1+Math.sin(tx*4.4));
    const c1=Math.sin(tx*5.8+ty*3.4+1.5*Math.sin(ty*3.1-t*.74)-t*1.4);
    const c2=Math.sin(ty*6.2-tx*4.6+1.2*Math.sin(tx*3.5+t*.73)+t*.83);
    const caustic=Math.pow(Math.max(0,1-Math.abs(c1+c2)*.83),7);
    const reflectedY=clamp(2*ndv*N[1]-V[1],0,1);
    const sky=mix(.63,1.18,Math.pow(1-reflectedY,2));
    const grain=.5+.5*Math.sin(q1+q2*.45)*Math.sin(q3*.62);
    const noise=.5+.5*Math.sin(x*3.3+y*2.2-t*.78+1.6*Math.sin(x*1.8-y*2.7+t*.52));
    const foamEdge=.94+.026*Math.sin(x*2.6-y*2.1-t*1.15)+.014*Math.sin(y*6.4+x*3.7+t*1.8);
    const foam=Math.exp(-Math.abs(r-foamEdge)*44)*smooth(.48,.88,noise)*(.62+.38*grain);
    const crest=smooth(.018,.034,w.height)*smooth(.52,.92,grain)*.18*shore;
    const depthTransmission=Math.exp(-depth*2.4);
    const water=[12,47,58],bedRGB=[43+bed*30,64+bed*39,61+bed*35],skyRGB=[77*sky,125*sky,141*sky];
    for(let i=0;i<3;i++){
      const transmitted=mix(water[i],bedRGB[i]+caustic*[34,57,49][i],depthTransmission);
      const color=mix(transmitted,skyRGB[i],fresnel)+spec*[120,150,153][i]+crest*[36,65,62][i];
      out[offset+i]=clamp(mix(color,[173,202,196][i],clamp(foam*.72,0,.75)),0,255);
    }
    out[offset+3]=Math.round(255*(1-smooth(.97,1,r)));
    return out;
  }
  function texture(size,radius,t,view,output){
    const n=Math.max(16,Math.min(128,Math.floor(size)));
    const out=output||new Uint8ClampedArray(n*n*4);
    if(out.length!==n*n*4)throw RangeError('Unexpected water texture buffer');
    for(let j=0;j<n;j++)for(let i=0;i<n;i++){
      const x=((i+.5)/n*2-1)*radius,y=(1-(j+.5)/n*2)*radius,k=(j*n+i)*4;
      if(Math.hypot(x,y)>radius){out[k]=out[k+1]=out[k+2]=out[k+3]=0;continue;}
      optics(x,y,t,radius,view.x-(view.orthographic?0:x),view.y,view.z+(view.orthographic?0:y),out,k);
    }
    return out;
  }
  function wallOffset(a,y,t){return .005*Math.sin(a*13+y*.065-t*.8)+.0025*Math.sin(a*29-y*.12+t*.7)+.0015*Math.sin(a*53+y*.2-t*1.2);}
  function disk(T,radius,segments,rings){
    const g=new T.CircleGeometry(radius,segments),p=[0,0,0],uv=[.5,.5],idx=[];
    for(let ring=1;ring<=rings;ring++)for(let j=0;j<segments;j++){
      const a=j/segments*Math.PI*2,r=radius*ring/rings,x=Math.cos(a)*r,y=Math.sin(a)*r;
      p.push(x,y,0);uv.push(.5+x/(2*radius),.5+y/(2*radius));
    }
    for(let j=0;j<segments;j++)idx.push(0,1+j,1+(j+1)%segments);
    for(let ring=2;ring<=rings;ring++)for(let j=0;j<segments;j++){
      const a=1+(ring-2)*segments+j,b=1+(ring-2)*segments+(j+1)%segments,c=a+segments,d=b+segments;
      idx.push(a,c,d,a,d,b);
    }
    g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.deleteAttribute('normal');g.computeVertexNormals();g.computeBoundingSphere();g.boundingSphere.radius+=.05;return g;
  }
  const waveGLSL='vec3 wave(vec2 p,float t){float h=.005*sin(t*.18);vec2 d=vec2(0.);'+waves.map(([a,x,y,w],i)=>{
    const f=n=>n.toFixed(5);return 'float q'+i+'=dot(p,vec2('+f(x)+','+f(y)+'))-'+f(w)+'*t;h+='+f(a)+'*sin(q'+i+');d+='+f(a)+'*vec2('+f(x)+','+f(y)+')*cos(q'+i+');';
  }).join('')+'return vec3(h,d);}';
  const poolVertex='varying vec2 uvv;varying vec2 localXY;varying vec3 vWorld;uniform float time;'+waveGLSL+'void main(){uvv=uv;localXY=position.xy;float edge=1.-smoothstep(.76,1.,length(uv-.5)*2.);vec3 p=position;p.z+=wave(p.xy,time).x*edge;vec4 w=modelMatrix*vec4(p,1.);vWorld=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}';
  const poolFragment='varying vec2 uvv;varying vec2 localXY;varying vec3 vWorld;uniform float time;'+waveGLSL+`
void main(){
 vec2 p=localXY;float r=length(uvv-.5)*2.;float radius=length(p)/max(r,.00001);radius=max(radius,.01);
 float q=clamp((r-.76)/.24,0.,1.),edge=1.-q*q*(3.-2.*q);vec3 w=wave(p,time);
 vec2 edgeD=-6.*q*(1.-q)/(.24*radius)*p/max(length(p),.00001);
 vec2 d=w.yz*edge+w.x*edgeD;float h=w.x*edge,shore=1.-smoothstep(.78,1.,r);
 float q1=p.x*11.2+p.y*7.3-time*3.9+.55*sin(p.y*3.7+time*.8);
 float q2=p.x*-8.7+p.y*14.1-time*4.8+.48*sin(p.x*3.2-time*.6);
 float q3=p.x*22.1-p.y*17.3-time*6.2;
 vec2 micro=vec2(.055*cos(q1)+.045*cos(q2)+.020*cos(q3),.041*cos(q1)-.066*cos(q2)-.024*cos(q3))*shore;
 vec3 N=normalize(vec3(-d.x-micro.x,1.,d.y+micro.y)),V=normalize(cameraPosition-vWorld),L=normalize(vec3(-.48,.72,.37));
 float ndv=clamp(dot(N,V),0.,1.),fresnel=.0204+.9796*pow(1.-ndv,5.);
 float nh=clamp(dot(N,normalize(L+V)),0.,1.),spec=.75*pow(nh,38.)+.48*pow(nh,125.);
 float depth=.045+.70*(1.-smoothstep(.28,1.,r));vec2 b=p+.17*vec2(N.x,-N.z)*depth;
 float bed=.5+.5*sin(b.x*6.1+sin(b.y*5.4)*1.8)*sin(b.y*7.1+sin(b.x*4.4));
 float c1=sin(b.x*5.8+b.y*3.4+1.5*sin(b.y*3.1-time*.74)-time*1.4),c2=sin(b.y*6.2-b.x*4.6+1.2*sin(b.x*3.5+time*.73)+time*.83);
 float caustic=pow(max(0.,1.-abs(c1+c2)*.83),7.);
 float sky=mix(.63,1.18,pow(1.-clamp(2.*ndv*N.y-V.y,0.,1.),2.));
 float grain=.5+.5*sin(q1+q2*.45)*sin(q3*.62),noise=.5+.5*sin(p.x*3.3+p.y*2.2-time*.78+1.6*sin(p.x*1.8-p.y*2.7+time*.52));
 float foamEdge=.94+.026*sin(p.x*2.6-p.y*2.1-time*1.15)+.014*sin(p.y*6.4+p.x*3.7+time*1.8);
 float foam=exp(-abs(r-foamEdge)*44.)*smoothstep(.48,.88,noise)*(.62+.38*grain);
 float crest=smoothstep(.018,.034,h)*smoothstep(.52,.92,grain)*.18*shore;
 vec3 water=vec3(12.,47.,58.),bottom=vec3(43.,64.,61.)+bed*vec3(30.,39.,35.)+caustic*vec3(34.,57.,49.);
 vec3 transmission=mix(water,bottom,exp(-depth*2.4));
 vec3 col=mix(transmission,vec3(77.,125.,141.)*sky,fresnel)+spec*vec3(120.,150.,153.)+crest*vec3(36.,65.,62.);
 col=mix(col,vec3(173.,202.,196.),clamp(foam*.72,0.,.75));
 gl_FragColor=vec4(clamp(col/255.,0.,1.),1.-smoothstep(.97,1.,r));
}`;
  const wallVertex='varying vec2 vUv;varying vec3 vWorld;uniform float time;void main(){vUv=uv;vec3 p=position;float a=uv.x*6.2831853,y=p.y+100.;float n=.005*sin(a*13.+y*.065-time*.8)+.0025*sin(a*29.-y*.12+time*.7)+.0015*sin(a*53.+y*.2-time*1.2);p.xz*=1.+n;vec4 world=modelMatrix*vec4(p,1.);vWorld=world.xyz;gl_Position=projectionMatrix*viewMatrix*world;}';
  const wallSource=extra=>`
varying vec2 vUv;varying vec3 vWorld;uniform float time;uniform float radius;
void main(){
 float a=vUv.x*6.2831853,y=vWorld.y;
 float q1=a*13.+y*.065-time*.8,q2=a*29.-y*.12+time*.7,q3=a*53.+y*.2-time*1.2;
 float roll=sin(q1)+.5*sin(q2)+.3*sin(q3);
 float shortFlow=sin(a*91.+y*.47+roll*.8-time*2.3);
 float sheet=.5+.5*sin(a*17.+y*.098+roll*1.65-time*1.6);
 float streak=pow(max(0.,sin(a*21.+y*.18+roll*2.4-time*1.7)),11.);
 float folds=.5+.5*sin(a*9.+roll*1.8-y*.047);
 vec3 radial=normalize(vec3(vWorld.x,0.,vWorld.z)),tangent=vec3(radial.z,0.,-radial.x);
 float azSlope=.065*cos(q1)+.0725*cos(q2)+.0795*cos(q3)+.025*cos(a*91.+y*.47-time*2.3);
 float upSlope=radius*(.000325*cos(q1)-.00030*cos(q2)+.00030*cos(q3))+.025*shortFlow;
 vec3 N=normalize(-radial+tangent*azSlope+vec3(0.,upSlope,0.)),V=normalize(cameraPosition-vWorld);
 float ndv=clamp(abs(dot(N,V)),0.,1.),f=.0204+.9796*pow(1.-ndv,5.);
 float wash=exp(-max(0.,y)*.16),foamNoise=.5+.5*sin(a*31.+y*.94-roll*1.8-time*2.7)*sin(a*47.-y*1.7+time*2.2);
 float foam=wash*smoothstep(.59,.91,foamNoise),crest=smoothstep(176.,200.,y);
 vec3 water=mix(vec3(.013,.031,.060),vec3(.045,.137,.18),folds*.58+sheet*.26);
 water+=streak*vec3(.015,.14,.17)*(.36+.64*sheet)+shortFlow*vec3(.008,.015,.019);
 water=mix(water,vec3(.10,.24,.31),f*.64);
 water+=wash*vec3(.008,.062,.071)+foam*vec3(.28,.47,.45)+crest*vec3(.035,.15,.18);
${extra} float nearEdge=1.-smoothstep(0.,10.,abs(length(cameraPosition.xz)-radius));
 gl_FragColor=vec4(max(water,vec3(0.)),.89-nearEdge*.32);
}`;
  const wallFragment=wallSource('');
  // Existing moving folds supply a broader, cold luminous curtain. No
  // displacement, extra sampling, new transparency or gameplay changes.
  const depthWallFragment=wallSource(`
 float depthGlow=(.28+.72*folds)*(.40+.60*sheet);
 water=water*vec3(.82,1.02,1.10)+depthGlow*vec3(.012,.047,.058);
 water+=foam*vec3(.025,.035,.035);
`);
  return Object.freeze({sample,optics,texture,wallOffset,disk,poolVertex,poolFragment,wallVertex,wallFragment,depthWallFragment});
});
