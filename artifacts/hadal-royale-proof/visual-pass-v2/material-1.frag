#version 100
precision highp float;
precision highp int;
uniform vec3 cameraPosition;
varying vec2 uvv;uniform float time;void main(){vec2 p=uvv-.5;float r=length(p)*2.;float edge=1.-smoothstep(.8,1.,r);float waves=.5+.5*sin(31.*p.x+17.*p.y+sin(p.y*22.+time*.7)*1.6-time*.9);float shimmer=pow(waves,9.)*(.55+.45*sin(p.y*25.-time*.5));vec3 c=mix(vec3(.009,.055,.074),vec3(.035,.20,.24),waves*.36);c+=vec3(.015,.18,.21)*shimmer;c+=vec3(0.,.36,.40)*exp(-abs(r-.94)*45.);gl_FragColor=vec4(c,edge*.85);}
