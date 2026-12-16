#version 100
precision highp float;
precision highp int;
uniform vec3 cameraPosition;
varying vec2 uvv;varying vec2 localXY;varying vec3 vWorld;uniform float time;vec3 wave(vec2 p,float t){float h=.005*sin(t*.18);vec2 d=vec2(0.);float q0=dot(p,vec2(0.83000,0.46000))-1.28000*t;h+=0.01300*sin(q0);d+=0.01300*vec2(0.83000,0.46000)*cos(q0);float q1=dot(p,vec2(1.47000,0.77000))-1.84000*t;h+=0.00900*sin(q1);d+=0.00900*vec2(1.47000,0.77000)*cos(q1);float q2=dot(p,vec2(-1.00000,2.40000))-2.50000*t;h+=0.00600*sin(q2);d+=0.00600*vec2(-1.00000,2.40000)*cos(q2);float q3=dot(p,vec2(3.90000,-2.20000))-3.00000*t;h+=0.00400*sin(q3);d+=0.00400*vec2(3.90000,-2.20000)*cos(q3);float q4=dot(p,vec2(-4.40000,-3.20000))-3.70000*t;h+=0.00200*sin(q4);d+=0.00200*vec2(-4.40000,-3.20000)*cos(q4);return vec3(h,d);}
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
}
