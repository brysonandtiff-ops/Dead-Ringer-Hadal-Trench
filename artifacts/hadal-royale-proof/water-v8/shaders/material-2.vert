#version 100
precision highp float;
precision highp int;
attribute vec3 position; attribute vec2 uv;
uniform mat4 projectionMatrix,modelViewMatrix,modelMatrix,viewMatrix;
varying vec2 vUv;varying vec3 vWorld;uniform float time;void main(){vUv=uv;vec3 p=position;float a=uv.x*6.2831853,y=p.y+100.;float n=.005*sin(a*13.+y*.065-time*.8)+.0025*sin(a*29.-y*.12+time*.7)+.0015*sin(a*53.+y*.2-time*1.2);p.xz*=1.+n;vec4 world=modelMatrix*vec4(p,1.);vWorld=world.xyz;gl_Position=projectionMatrix*viewMatrix*world;}
