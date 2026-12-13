#version 100
precision highp float;
precision highp int;
uniform vec3 cameraPosition;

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
 float nearEdge=1.-smoothstep(0.,10.,abs(length(cameraPosition.xz)-radius));
 gl_FragColor=vec4(max(water,vec3(0.)),.89-nearEdge*.32);
}
