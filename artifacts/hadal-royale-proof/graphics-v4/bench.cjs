const path=require('path'),root=process.cwd(),{performance}=require('perf_hooks'),T=require(path.join(root,'vendor/three-r128.min.js'));global.THREE=T;
const nop=()=>{},grad=()=>({addColorStop:nop});
const ctx={fillRect:nop,beginPath:nop,moveTo:nop,lineTo:nop,stroke:nop,fill:nop,closePath:nop,save:nop,restore:nop,clip:nop,rect:nop,translate:nop,arc:nop,rotate:nop,fillText:nop,strokeText:nop,measureText(){return {width:30}},createLinearGradient:grad,createRadialGradient:grad};
global.document={createElement(){return {getContext(){return ctx}}}};
require(path.join(root,'js/dead-ringer-world.js'));require(path.join(root,'js/dead-ringer-royale-art.js'));require(path.join(root,'js/dead-ringer-royale-rules.js'));require(path.join(root,'js/dead-ringer-basin-world.js'));
require(process.argv[2]);
const R=require(path.join(root,'js/dead-ringer-royale-rules.js')),scene=new T.Scene(),world=DeadRingerBasinWorld.build(T,scene,{rules:R,tier:'FOLD_SAFE'}),art=DeadRingerRoyaleArt.create(T),state=R.create({humans:2,seed:42});
for(const p of state.players){const h=DeadRingerWorld.createHunter(p.id%2);art.equip(art.dress(h,p.id),p.gun);h.position.set(p.x,0,p.z);h.rotation.y=p.yaw;scene.add(h);}
for(const p of state.objects){const o=world.prop(p.type);o.position.set(p.x,0,p.z);scene.add(o);}
const renderer=DeadRingerCpuRenderer.create(T,{getContext(){return ctx}});renderer.setSize(880,454);
const cam=new T.PerspectiveCamera(68,880/454,.1,330);cam.position.set(0,3.3,45.3);cam.lookAt(0,1.3,32);renderer.setViewport(0,0,880,454);
for(let i=0;i<10;i++){world.update(i*.1,48,false);renderer.render(scene,cam);}
const samples=[];for(let i=0;i<40;i++){world.update(1+i*.1,48,false);const t=performance.now();renderer.render(scene,cam);samples.push(performance.now()-t);}
samples.sort((a,b)=>a-b);console.log(JSON.stringify({mode:'CPU projection into command sink, not real canvas FPS',frames:samples.length,medianMs:samples[Math.floor(samples.length/2)],p95Ms:samples[Math.floor(samples.length*.95)-1],stats:renderer.getStats()},null,2));
renderer.dispose();world.dispose();art.dispose();
