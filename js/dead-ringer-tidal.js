/* Deterministic visual-only tidal field. Not a fluid solver. Match boundaries
 * and player-generated ripple events remain authoritative. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.DeadRingerTidal=api;})(globalThis,function(){
  'use strict';
  const waves=Object.freeze([Object.freeze([.019,1.3,.8,1.7]),Object.freeze([.010,-1,2.4,2.5]),Object.freeze([.005,3.9,-2.2,3.0])]);
  const clamp=(n,l,h)=>Math.max(l,Math.min(h,n));
  const smooth=(a,b,x)=>{const q=clamp((x-a)/(b-a),0,1);return q*q*(3-2*q);};
  function sample(x,y,time,radius){
    let height=.005*Math.sin(time*.18),dx=0,dy=0;
    for(const [a,kx,ky,w] of waves){const v=kx*x+ky*y-w*time;height+=a*Math.sin(v);dx+=a*kx*Math.cos(v);dy+=a*ky*Math.cos(v);}
    const edge=1-smooth(.76,1,Math.hypot(x,y)/radius);
    return {height:height*edge,dx:dx*edge,dy:dy*edge};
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
  const poolFragment='varying vec2 uvv;varying vec2 localXY;varying vec3 vWorld;uniform float time;'+waveGLSL+'void main(){vec2 p=uvv-.5;float r=length(p)*2.;float shore=1.-smoothstep(.76,1.,r);vec3 w=wave(localXY,time);vec3 N=normalize(vec3(-w.y*shore,1.,w.z*shore));vec3 V=normalize(cameraPosition-vWorld);vec3 L=normalize(vec3(-.48,.72,.37));float f=pow(1.-clamp(dot(N,V),0.,1.),4.);float spec=pow(max(0.,dot(N,normalize(L+V))),64.);float c1=sin(localXY.x*3.7+localXY.y*2.9+sin(localXY.y*3.2-time*.8)*1.3-time*1.3);float c2=sin(localXY.y*5.2-localXY.x*3.1+sin(localXY.x*2.2+time*.6));float caustic=pow(max(0.,1.-abs(c1+c2)*.78),9.);float crest=smoothstep(.018,.032,w.x);float rim=exp(-abs(r-(.94+.012*sin(atan(p.y,p.x+0.000001)*7.+time*1.4)))*65.);vec3 deep=mix(vec3(.014,.065,.082),vec3(.04,.17,.19),smoothstep(.28,.96,r));vec3 reflected=mix(vec3(.04,.14,.21),vec3(.20,.41,.48),f);vec3 c=mix(deep,reflected,.18+f*.65);c+=vec3(.02,.12,.105)*caustic*(1.-f)*shore+vec3(.32,.49,.49)*spec*.65+vec3(.06,.13,.14)*crest+rim*vec3(.11,.32,.30)*(.45+.55*crest);gl_FragColor=vec4(c,(1.-smoothstep(.96,1.,r))*.91);}';
  const wallVertex='varying vec2 vUv;varying vec3 vWorld;uniform float time;void main(){vUv=uv;vec3 p=position;float a=uv.x*6.2831853,y=p.y+100.;float n=.005*sin(a*13.+y*.065-time*.8)+.0025*sin(a*29.-y*.12+time*.7)+.0015*sin(a*53.+y*.2-time*1.2);p.xz*=1.+n;vec4 world=modelMatrix*vec4(p,1.);vWorld=world.xyz;gl_Position=projectionMatrix*viewMatrix*world;}';
  const wallFragment='varying vec2 vUv;varying vec3 vWorld;uniform float time;uniform float radius;void main(){float a=vUv.x*6.2831853,y=vWorld.y;float roll=sin(a*13.+y*.065-time*.8)+.5*sin(a*29.-y*.12+time*.7)+.3*sin(a*53.+y*.2-time*1.2);float shear=.5+.5*sin(a*21.+y*.12+roll*1.8-time*1.5);float veins=pow(max(0.,sin(a*11.+y*.16+roll*2.-time*1.9)),17.);float folds=.5+.5*sin(a*7.+roll*1.6-y*.04);vec3 N=normalize(vec3(-vWorld.x,0.,-vWorld.z)),V=normalize(cameraPosition-vWorld);float f=pow(1.-clamp(abs(dot(N,V)),0.,1.),3.);vec3 c=mix(vec3(.012,.029,.060),vec3(.032,.116,.16),folds*.64+shear*.23);c+=vec3(.015,.20,.24)*veins*(.35+.65*shear);float wash=exp(-max(0.,y)*.19);float foam=pow(max(0.,sin(a*31.+y*.9-roll*1.8-time*2.7)),6.);c+=wash*(vec3(.02,.16,.18)+foam*vec3(.14,.38,.37));c+=vec3(.015,.065,.09)*f+vec3(.06,.19,.21)*smoothstep(175.,200.,y);float nearEdge=1.-smoothstep(0.,10.,abs(length(cameraPosition.xz)-radius));gl_FragColor=vec4(c,.87-nearEdge*.33);}';
  return Object.freeze({sample,wallOffset,disk,poolVertex,poolFragment,wallVertex,wallFragment});
});
