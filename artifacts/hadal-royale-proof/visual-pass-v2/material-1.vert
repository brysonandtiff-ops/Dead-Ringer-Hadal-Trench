#version 100
precision highp float;
precision highp int;
attribute vec3 position; attribute vec2 uv;
uniform mat4 projectionMatrix,modelViewMatrix,modelMatrix,viewMatrix;
varying vec2 uvv;void main(){uvv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
