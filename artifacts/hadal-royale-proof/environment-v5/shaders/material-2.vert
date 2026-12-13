#version 100
precision highp float;
precision highp int;
attribute vec3 position; attribute vec2 uv;
uniform mat4 projectionMatrix,modelViewMatrix,modelMatrix,viewMatrix;
varying vec2 vUv;varying vec3 vWorld;uniform float time;void main(){vUv=uv;vec3 p=position;float n=sin(uv.x*53.+time*.55+uv.y*21.)*.003+sin(uv.x*117.-time*.8)*.0015;p.xz*=1.+n;vec4 world=modelMatrix*vec4(p,1.);vWorld=world.xyz;gl_Position=projectionMatrix*viewMatrix*world;}
