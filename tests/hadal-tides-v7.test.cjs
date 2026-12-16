'use strict';
const {test}=require('node:test'),a=require('node:assert/strict');
const T=require('../vendor/three-r128.min.js'),R=require('../js/dead-ringer-royale-rules.js'),W=require('../js/dead-ringer-tidal.js');
require('../js/dead-ringer-basin-world.js');
require('../js/dead-ringer-cpu-renderer.js');
const originalCover=[[-19,-12,5,10],[-9,-24,12,3],[18,-19,8,4],[28,-8,3,9],[-23,19,9,3],[-11,29,4,8],[17,23,11,4],[27,13,4,9],[-6,3,4,9],[8,-4,4,8]];
const originalPools=[[-17,-1,6],[14,6,5],[0,20,5],[4,-22,6]];
test('four connected encounter sectors preserve original ten cover footprints, four pools and legal spawns',()=>{
 a.equal(R.START_RADIUS,48);a.deepEqual(R.cover.slice(0,10),originalCover);a.deepEqual(R.pools,originalPools);
 a.equal(R.cover.length,14);a.equal(R.sectors.length,4);a.equal(new Set(R.sectors.map(s=>s.id)).size,4);
 for(const sector of R.sectors){a.equal(R.sectorAt(...sector.center),sector.name);a.equal(R.isBlocked(...sector.center,.52),false);a.ok(R.cover[sector.cover]);}
 a.equal(R.sectorAt(0,0),'CONTAINMENT HEART');
 for(let seed=1;seed<=12;seed++){const s=R.create({humans:2,seed});a.ok(s.players.every(p=>!R.isBlocked(p.x,p.z)));a.equal(new Set(s.objects.map(p=>p.type)).size,6);}
});
test('all eight authored routes are traversable with player clearance and connect ring sectors to heart',()=>{
 a.equal(R.routes.length,8);const eq=(x,y)=>JSON.stringify(x)===JSON.stringify(y);
 for(let k=0;k<R.routes.length;k++){
   const r=R.routes[k],from=R.sectors[k%4].center;
   a.ok(eq(r[0],from));a.ok(eq(r.at(-1),k<4?R.sectors[(k+1)%4].center:[0,0]));
   for(let i=1;i<r.length;i++){
     const [x,z]=r[i-1],[u,v]=r[i],n=Math.ceil(Math.hypot(u-x,v-z)*5);
     a.equal(R.segment({x,z},{x:u,z:v}),1);
     for(let j=0;j<=n;j++){const t=j/n;a.equal(R.isBlocked(x+(u-x)*t,z+(v-z)*t,.52),false,'route '+k+' segment '+i);}
   }
 }
});
test('shared water field moves over time, stays within wave bounds and never expands the gameplay pool',()=>{
 let changed=false;
 for(let t=0;t<16;t+=.25)for(let x=-6;x<=6;x+=.5)for(let y=-6;y<=6;y+=.5){
  const s=W.sample(x,y,t,6);a.ok(Object.values(s).every(Number.isFinite));a.ok(Math.abs(s.height)<=.0390001);
  if(Math.hypot(x,y)>=6)a.equal(Math.abs(s.height),0);
  if(Math.abs(s.height-W.sample(x,y,t+.2,6).height)>.001)changed=true;
 }
 a.ok(changed);
 for(let t=0;t<16;t+=.2)for(let k=0;k<64;k++){const u=k*Math.PI/32;a.ok(Math.abs(W.wallOffset(u,4,t))<=.0090001);a.ok(Math.abs(W.wallOffset(u,4,t)-W.wallOffset(u+Math.PI*2,4,t))<1e-9);}
});
test('subdivided tidal disks retain radius, UV/normal counts, winding and bounded geometry budgets',()=>{
 for(const [segments,rings] of [[48,6],[64,10],[80,14],[96,18]]){
  const g=W.disk(T,6,segments,rings),p=g.attributes.position,n=g.attributes.normal,uv=g.attributes.uv,idx=g.index.array;
  a.equal(g.type,'CircleGeometry');a.equal(g.parameters.radius,6);a.equal(p.count,1+segments*rings);a.equal(n.count,p.count);a.equal(uv.count,p.count);a.ok(p.count<=1729);
  for(let i=0;i<p.count;i++){a.ok(Math.hypot(p.getX(i),p.getY(i))<=6.000001);a.ok(n.getZ(i)>.99);}
  for(let i=0;i<idx.length;i+=3){const [j,k,l]=[idx[i],idx[i+1],idx[i+2]];a.ok(j<p.count&&k<p.count&&l<p.count);a.ok((p.getX(k)-p.getX(j))*(p.getY(l)-p.getY(j))-(p.getY(k)-p.getY(j))*(p.getX(l)-p.getX(j))>0);}
  g.dispose();
 }
});
test('actual CPU renderer projects visible, changing tidal crests and bounded foam on the real basin scene',()=>{
 const old=global.document,nop=()=>{},trace=[];
 const finite=(...v)=>a.ok(v.every(Number.isFinite),'Nonfinite projected point');
 const grad=(...v)=>{finite(...v);return {addColorStop:nop};};
 const ctx={fillRect:finite,beginPath:nop,moveTo(...v){finite(...v);if(trace.length<25000)trace.push(v);},lineTo:finite,closePath:nop,stroke:nop,fill:nop,save:nop,restore:nop,clip:nop,rect:finite,translate:finite,createLinearGradient:grad,createRadialGradient:grad};
 global.document={createElement(){return {width:0,height:0,getContext(){return ctx;}}}};
 const scene=new T.Scene();let world,render;
 try{
  world=global.DeadRingerBasinWorld.build(T,scene,{rules:R,tier:'FOLD_SAFE'});
  render=global.DeadRingerCpuRenderer.create(T,{getContext:()=>ctx});render.setSize(800,500);render.setViewport(0,0,800,500);
  const cam=new T.PerspectiveCamera(68,800/500,.1,330);cam.position.set(-17,4.5,12);cam.lookAt(-17,0,-1);
  world.update(2,48,false);render.render(scene,cam);const s=render.getStats(),first=JSON.stringify(trace);trace.length=0;
  a.ok(s.waveSegments>0&&s.waveSegments<1000);a.ok(s.wall<=640&&s.polygons<=12000);
  world.update(2.7,48,false);render.render(scene,cam);a.notEqual(JSON.stringify(trace),first);a.ok(render.getStats().waveSegments>0);
  const pools=world.group.children.filter(x=>x.userData.tidalPool);a.equal(pools.length,4);a.ok(pools.every(x=>x.material.uniforms.time.value===2.7));
  const routeMarks=world.group.getObjectByName('Ground-level connected sector routes');a.ok(routeMarks.children.length>20&&routeMarks.children.length<100);
  for(const o of routeMarks.children){a.ok(o.position.y+o.scale.y/2<.05);a.equal(R.isBlocked(o.position.x,o.position.z,.15),false);}
 }finally{if(render)render.dispose();if(world)world.dispose();if(old===undefined)delete global.document;else global.document=old;}
});
