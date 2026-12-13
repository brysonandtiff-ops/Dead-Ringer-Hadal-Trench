#version 100
precision highp float;
precision highp int;
attribute vec3 position; attribute vec2 uv;
uniform mat4 projectionMatrix,modelViewMatrix,modelMatrix,viewMatrix;
varying vec2 uvv;varying vec2 localXY;varying vec3 vWorld;uniform float time;vec3 wave(vec2 p,float t){float h=.005*sin(t*.18);vec2 d=vec2(0.);float q0=dot(p,vec2(0.83000,0.46000))-1.28000*t;h+=0.01300*sin(q0);d+=0.01300*vec2(0.83000,0.46000)*cos(q0);float q1=dot(p,vec2(1.47000,0.77000))-1.84000*t;h+=0.00900*sin(q1);d+=0.00900*vec2(1.47000,0.77000)*cos(q1);float q2=dot(p,vec2(-1.00000,2.40000))-2.50000*t;h+=0.00600*sin(q2);d+=0.00600*vec2(-1.00000,2.40000)*cos(q2);float q3=dot(p,vec2(3.90000,-2.20000))-3.00000*t;h+=0.00400*sin(q3);d+=0.00400*vec2(3.90000,-2.20000)*cos(q3);float q4=dot(p,vec2(-4.40000,-3.20000))-3.70000*t;h+=0.00200*sin(q4);d+=0.00200*vec2(-4.40000,-3.20000)*cos(q4);return vec3(h,d);}void main(){uvv=uv;localXY=position.xy;float edge=1.-smoothstep(.76,1.,length(uv-.5)*2.);vec3 p=position;p.z+=wave(p.xy,time).x*edge;vec4 w=modelMatrix*vec4(p,1.);vWorld=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}
