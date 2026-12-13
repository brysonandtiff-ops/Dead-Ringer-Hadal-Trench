#version 100
precision highp float;
precision highp int;
attribute vec3 position; attribute vec2 uv;
uniform mat4 projectionMatrix,modelViewMatrix,modelMatrix,viewMatrix;
varying vec2 uvv;varying vec2 localXY;varying vec3 vWorld;uniform float time;vec3 wave(vec2 p,float t){float h=.005*sin(t*.18);vec2 d=vec2(0.);float q0=dot(p,vec2(1.30000,0.80000))-1.70000*t;h+=0.01900*sin(q0);d+=0.01900*vec2(1.30000,0.80000)*cos(q0);float q1=dot(p,vec2(-1.00000,2.40000))-2.50000*t;h+=0.01000*sin(q1);d+=0.01000*vec2(-1.00000,2.40000)*cos(q1);float q2=dot(p,vec2(3.90000,-2.20000))-3.00000*t;h+=0.00500*sin(q2);d+=0.00500*vec2(3.90000,-2.20000)*cos(q2);return vec3(h,d);}void main(){uvv=uv;localXY=position.xy;float edge=1.-smoothstep(.76,1.,length(uv-.5)*2.);vec3 p=position;p.z+=wave(p.xy,time).x*edge;vec4 w=modelMatrix*vec4(p,1.);vWorld=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}
