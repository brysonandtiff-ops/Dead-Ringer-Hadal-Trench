'use strict';
const {test}=require('node:test'),a=require('node:assert/strict');
const T=require('../vendor/three-r128.min.js'),R=require('../js/dead-ringer-royale-rules.js'),K=require('../js/dead-ringer-wreck.js');
require('../js/dead-ringer-cpu-renderer.js');
function travel(p,x,z){
 for(let n=0;n<1500;n++){
  const dx=x-p.x,dz=z-p.z,m=Math.hypot(dx,dz);if(m<.015)return;
  const k=Math.min(1,.1/m);a.ok(K.move(p,dx*k,dz*k),'Blocked route at '+JSON.stringify(p));a.ok(!K.occupied(p.x,p.y,p.z));
 }
 a.fail('Route timeout');
}
test('enter both lower openings and traverse the wreck without teleport or height changes',()=>{
 for(const direction of [-1,1]){
  const p={x:0,y:0,z:11*direction};
  travel(p,0,-11*direction);a.equal(p.y,0);a.ok(Math.abs(p.z+11*direction)<.015);
 }
});
test('both real ramps reach four metre deck and descend the opposite side',()=>{
 for(const sign of [-1,1]){
  const p={x:14*sign,y:0,z:0};
  travel(p,0,0);a.equal(p.y,4);a.equal(K.location(p),'UPPER DECK');
  travel(p,-14*sign,0);a.equal(p.y,0);
 }
});
test('solid hull and deck railing prevent clipping or falling; underside remains traversable',()=>{
 const low={x:0,y:0,z:3};K.move(low,10,0);a.ok(low.x<3.9);a.equal(low.y,0);
 const high={x:0,y:4,z:0};K.move(high,0,15);a.ok(high.z<6.6&&high.z>6);a.equal(high.y,4);
 const side={x:0,y:4,z:4};K.move(side,12,0);a.ok(side.x<4.1);a.equal(side.y,4);
 const edge={x:9,y:4*(13-9)/8.4,z:0};K.move(edge,0,8);a.ok(edge.z<1.4);
 const outside={x:23,y:0,z:0};K.move(outside,5,0);a.ok(outside.x<=24-K.FOOT+1e-6);
 a.equal(K.occupied(0,0,0),false);a.equal(K.occupied(0,3,0),true);
});
test('height-aware solid rays separate levels and match camera obstruction',()=>{
 a.equal(K.segment({x:0,y:1.5,z:11},{x:0,y:1.5,z:-11}),1);
 a.ok(K.segment({x:0,y:1.5,z:0},{x:0,y:5,z:0})<1);
 a.ok(K.segment({x:0,y:1.5,z:4},{x:7,y:1.5,z:4})<1);
 a.equal(K.segment({x:-3,y:5.5,z:0},{x:3,y:5.5,z:0}),1);
 a.ok(K.segment({x:9,y:4,z:0},{x:9,y:.1,z:0})<1);
});
test('traversal mode uses independent local players; actions cannot damage or advance normal combat',()=>{
 const s=K.init(R.create({humans:2})),p=s.players[0],q=s.players[1],before=q.z;
 for(let i=0;i<120;i++)K.tick(s,[{forward:1,actions:['fire','dash','morph']},{actions:[]}],1/60);
 a.ok(p.z<3);a.equal(q.z,before);a.equal(p.hp,100);a.equal(p.ammo,R.guns[p.gun].clip);a.equal(s.players.filter(x=>x.alive).length,2);a.equal(s.radius,24);a.equal(s.tracers.length,0);
 const prev=p.z;for(let i=0;i<30;i++)K.tick(s,[{}, {forward:1}],1/60);a.equal(p.z,prev);a.ok(q.z<before);
 const normal=R.create({humans:1});a.equal(normal.training,undefined);a.equal(normal.players.length,8);a.equal(normal.players.filter(x=>x.alive).length,8);
});
test('actual traversal state records five sequential checkpoints through both entrances and ramps',()=>{
 const s=K.init(R.create({humans:1})),p=s.players[0];
 for(const [x,z] of [[-1.1,-9],[14,-9],[14,0],[0,0],[-14,0]]){
  for(let i=0;i<1000;i++){
   const dx=x-p.x,dz=z-p.z,m=Math.hypot(dx,dz);if(m<.03)break;
   p.yaw=Math.atan2(-dx,-dz);K.tick(s,[{forward:Math.min(1,m/(4.5/60))}],1/60);
  }
  a.ok(Math.hypot(p.x-x,p.z-z)<.03);
 }
 a.deepEqual(p.visits,{south:true,interior:true,north:true,deck:true,returned:true});
});
test('actual Three.js geometry matches every collision prism and renders finite CPU coordinates',()=>{
 const scene=new T.Scene(),world=K.build(T,scene,{pixel:1});scene.updateMatrixWorld(true);
 const meshes=world.group.children.filter(o=>o.userData.wreckSolid);
 a.equal(meshes.length,K.solids.length);
 const v=new T.Vector3(),b=new T.Box3();
 for(const o of K.solids){
  const m=meshes.find(x=>x.userData.wreckSolid===o.id);a.ok(m);b.setFromObject(m);
  const minY=o.y0+Math.min(o.offset+o.slope*o.x0,o.offset+o.slope*o.x1),maxY=o.y1+Math.max(o.offset+o.slope*o.x0,o.offset+o.slope*o.x1);
  for(const [actual,expected] of [[b.min.x,o.x0],[b.max.x,o.x1],[b.min.z,o.z0],[b.max.z,o.z1],[b.min.y,minY],[b.max.y,maxY]])a.ok(Math.abs(actual-expected)<.00001,o.id);
  if(o.slope){const p=m.geometry.attributes.position;for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(m.matrixWorld);const y=v.y-o.offset-o.slope*v.x;a.ok(Math.abs(y-o.y0)<.00001||Math.abs(y-o.y1)<.00001);}}
 }
 const nop=()=>{},finite=(...v)=>a.ok(v.every(Number.isFinite)),grad=(...v)=>{finite(...v);return {addColorStop:nop}};
 const ctx={fillRect:finite,beginPath:nop,moveTo:finite,lineTo:finite,closePath:nop,stroke:nop,fill:nop,save:nop,restore:nop,clip:nop,rect:finite,translate:finite,createLinearGradient:grad,createRadialGradient:grad};
 const render=global.DeadRingerCpuRenderer.create(T,{getContext:()=>ctx});render.setSize(900,560);render.setViewport(0,0,900,560);
 const cam=new T.PerspectiveCamera(68,900/560,.1,330);
 for(const [x,y,z] of [[0,2,10],[0,2,0],[0,6,0],[10,4,0]]){cam.position.set(x,y,z);cam.lookAt(0,y-1,-7);render.render(scene,cam);a.ok(render.getStats().polygons>0&&render.getStats().polygons<=12000);}
 render.dispose();world.dispose();a.equal(scene.children.includes(world.group),false);
});
