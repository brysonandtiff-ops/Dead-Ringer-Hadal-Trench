/* P02 / HADAL-ROYALE-WORLD-ART-V1. Reversible traversal prototype.
 * Same coordinates drive solid collision, floor support, camera rays and meshes.
 * No competitive combat, save migration, network or native-engine claims. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.DeadRingerWreck=api;})(globalThis,function(){
 'use strict';
 const RADIUS=24,DECK=4,FOOT=.36,HEIGHT=1.82,STEP=.23,EPS=1e-6;
 const box=(id,x0,x1,z0,z1,y0,y1,style,slope=0,offset=0,support=false)=>Object.freeze({id,x0,x1,z0,z1,y0,y1,style,slope,offset,support});
 const deck=box('upper-deck',-4.6,4.6,-7,7,-.25,0,'deck',0,DECK,true);
 const ramps=[
  box('east-ramp',4.6,13,-1.8,1.8,-.18,0,'deck',-DECK/8.4,DECK*13/8.4,true),
  box('west-ramp',-13,-4.6,-1.8,1.8,-.18,0,'deck',DECK/8.4,DECK*13/8.4,true)
 ];
 const solids=[deck,...ramps];
 for(const sign of [-1,1]){
  const x=sign*4.4;
  solids.push(box('lower-hull-'+sign,x-.19,x+.19,-7,7,0,3.75,'hull'));
  // Lower compartments remain open end-to-end; side ribs define the hull.
  for(const z of [-5,-1,3,6])solids.push(box('rib-'+sign+'-'+z,x-sign*.28-.16,x-sign*.28+.16,z-.15,z+.15,0,3.75,'rib'));
  // Rail around upper deck, leaving the exact two ramp portals open.
  for(const [z0,z1] of [[-7,-1.8],[1.8,7]])solids.push(box('side-rail-'+sign+'-'+z0,sign*4.46-.10,sign*4.46+.10,z0,z1,DECK,DECK+1,'rail'));
  const z=sign*6.9;
  solids.push(box('end-rail-'+sign,-4.6,4.6,z-.10,z+.10,DECK,DECK+1,'rail'));
 }
 for(const ramp of ramps)for(const sign of [-1,1]){
  const z=sign*1.72;
  solids.push(box(ramp.id+'-rail-'+sign,ramp.x0,ramp.x1,z-.08,z+.08,0,.92,'rail',ramp.slope,ramp.offset));
 }
 Object.freeze(solids);Object.freeze(ramps);
 const supports=Object.freeze([deck,...ramps]);
 const clamp=(v,l,h)=>Math.max(l,Math.min(h,v));
 const finite=v=>Number.isFinite(v)?v:0;
 const within=(o,x,z,r=0)=>x>o.x0-r-EPS&&x<o.x1+r+EPS&&z>o.z0-r-EPS&&z<o.z1+r+EPS;
 const offset=(o,x)=>o.offset+o.slope*x;
 const top=(o,x)=>o.y1+offset(o,x);
 function occupied(x,y,z,standingOn=null,r=FOOT,height=HEIGHT){
  if(![x,y,z].every(Number.isFinite)||Math.hypot(x,z)>RADIUS-r||y< -EPS)return true;
  for(const o of solids){
   if(o===standingOn||!within(o,x,z,r))continue;
   const h=offset(o,clamp(x,o.x0,o.x1)),low=o.y0+h,high=o.y1+h;
   // Walkable adjacent surfaces meet at the same height; the footprint may span their seam.
   if(o.support&&Math.abs(y-high)<=STEP+EPS)continue;
   if(y+height>low+EPS&&y<high-EPS)return true;
  }
  return false;
 }
 function supportAt(p,x,z){
  const candidates=[{y:0,surface:null},...supports.filter(o=>within(o,x,z)).map(o=>({y:top(o,x),surface:o}))];
  // Height continuity: do not teleport through a floor or fall off a deck.
  candidates.sort((a,b)=>b.y-a.y);
  for(const v of candidates)if(Math.abs(v.y-p.y)<=STEP+EPS&&!occupied(x,v.y,z,v.surface))return v;
  return null;
 }
 function move(p,dx,dz){
  if(![p.x,p.y,p.z,dx,dz].every(Number.isFinite))return false;
  const n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.12));let moved=false;
  for(let i=0;i<n;i++){
   const a=supportAt(p,p.x+dx/n,p.z);
   if(a){p.x+=dx/n;p.y=a.y;moved=moved||Math.abs(dx)>EPS;}
   const b=supportAt(p,p.x,p.z+dz/n);
   if(b){p.z+=dz/n;p.y=b.y;moved=moved||Math.abs(dz)>EPS;}
  }
  return moved;
 }
 // Segment/prism intersection in the prism's affine (x,y - slope*x,z) space.
 // The exact same volume is rendered below. Returns fraction to first contact.
 function segment(a,b){
  if(![a.x,a.y,a.z,b.x,b.y,b.z].every(Number.isFinite))return 0;
  let hit=1;
  for(const o of solids){
   let lo=0,hi=1;
   for(const [u,v,mn,mx] of [[a.x,b.x,o.x0,o.x1],[a.z,b.z,o.z0,o.z1],[a.y-offset(o,a.x),b.y-offset(o,b.x),o.y0,o.y1]]){
    const d=v-u;
    if(Math.abs(d)<EPS){if(u<mn||u>mx){lo=2;break;}}
    else {const t0=(mn-u)/d,t1=(mx-u)/d;lo=Math.max(lo,Math.min(t0,t1));hi=Math.min(hi,Math.max(t0,t1));}
   }
   if(lo<=hi&&hi>=0&&lo<=1)hit=Math.min(hit,Math.max(0,lo));
  }
  return hit;
 }
 function location(p){
  if(p.y>=DECK-.15)return 'UPPER DECK';
  if(p.y>.18)return 'ACCESS RAMP';
  if(Math.abs(p.x)<4.1&&Math.abs(p.z)<7)return 'LOWER WRECK INTERIOR';
  return 'SEABED APPROACH';
 }
 function init(s){
  s.training=true;s.objects=[];s.events=[];s.tracers=[];s.ripples=[];s.decoys=[];s.radius=RADIUS;s.time=0;
  s.players.forEach((p,i)=>{
   p.alive=i<s.humans;p.x=i===0?-1.1:1.1;p.y=0;p.z=11;p.yaw=0;p.moving=false;
   p.disguise=null;p.anchored=false;p.fx=0;p.reveal=0;p.surge=0;
   p.visits={south:false,interior:false,north:false,deck:false,returned:false};
  });
  return s;
 }
 function tick(s,inputs,dt){
  dt=clamp(finite(dt),0,.05);s.time+=dt;
  for(const p of s.players.slice(0,s.humans)){
   const input=inputs[p.id]||{},v=p.visits;
   p.yaw=(p.yaw+clamp(finite(input.turn),-1,1)*2.7*dt+clamp(finite(input.look),-.5,.5))%(Math.PI*2);
   const f={x:-Math.sin(p.yaw),z:-Math.cos(p.yaw)},a=clamp(finite(input.strafe),-1,1),b=clamp(finite(input.forward),-1,1),m=Math.max(1,Math.hypot(a,b));
   p.moving=move(p,(f.x*b-f.z*a)*4.5*dt/m,(f.z*b+f.x*a)*4.5*dt/m);
   if(p.y<.15&&Math.abs(p.x)<3.8&&p.z>=6.5&&p.z<=8.5)v.south=true;
   if(v.south&&p.y<.15&&Math.abs(p.x)<3.8&&Math.abs(p.z)<5)v.interior=true;
   if(v.interior&&p.y<.15&&Math.abs(p.x)<3.8&&p.z<-7.5)v.north=true;
   if(v.north&&p.y>=3.85&&Math.abs(p.x)<4.2&&Math.abs(p.z)<6.5)v.deck=true;
   if(v.deck&&p.y<.1&&Math.abs(p.x)>12.9)v.returned=true;
  }
 }
 function build(T,scene,config){
  const group=new T.Group();group.name='Hadal enterable wreck greybox V9';scene.add(group);
  const geometries=new Set(),materials=new Set(),textures=new Set();
  const mat=(color,roughness=.65,emissive=0)=>{const m=new T.MeshStandardMaterial({color:new T.Color(color).convertSRGBToLinear(),roughness,metalness:.42,emissive:new T.Color(emissive).convertSRGBToLinear(),emissiveIntensity:emissive?.65:0});materials.add(m);return m;};
  const style={deck:mat(0x53636b,.52),hull:mat(0x634739,.7),rib:mat(0x34434a,.5),rail:mat(0xaa8556,.55)};
  const dark=mat(0x21323a,.82),amber=mat(0xc38a41,.4,0xe9a842),cyan=mat(0x388b96,.4,0x21a9b5),rock=mat(0x202a34,.82);
  const unit=new T.BoxGeometry(1,1,1);geometries.add(unit);
  function mesh(g,m,x,y,z,sx=1,sy=1,sz=1){const o=new T.Mesh(g,m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);group.add(o);return o;}
  function solidMesh(o){
   let m;
   if(!o.slope)m=mesh(unit,style[o.style],(o.x0+o.x1)/2,(o.y0+o.y1)/2+o.offset,(o.z0+o.z1)/2,o.x1-o.x0,o.y1-o.y0,o.z1-o.z0);
   else{
    const g=new T.BoxGeometry(o.x1-o.x0,o.y1-o.y0,o.z1-o.z0);
    const x=(o.x0+o.x1)/2,y=(o.y0+o.y1)/2,z=(o.z0+o.z1)/2,p=g.attributes.position;
    for(let i=0;i<p.count;i++){const X=p.getX(i)+x;p.setXYZ(i,X,p.getY(i)+y+offset(o,X),p.getZ(i)+z);}
    g.computeVertexNormals();g.computeBoundingSphere();g.type='BufferGeometry';geometries.add(g);m=mesh(g,style[o.style],0,0,0);
   }
   m.name=o.id;m.userData.wreckSolid=o.id;m.castShadow=true;m.receiveShadow=true;return m;
  }
  solids.forEach(solidMesh);
  const floor=new T.PlaneGeometry(108,108);geometries.add(floor);const f=mesh(floor,rock,0,-.025,0);f.rotation.x=-Math.PI/2;f.receiveShadow=true;
  // Flush strips, ribs and amber beacons. They are visual surface details, not fake collision obstacles.
  for(const sign of [-1,1]){
   for(let z=-6;z<=6;z+=2){
    mesh(unit,amber,sign*4.19,2.68,z,.04,.12,.68);
    mesh(unit,dark,sign*4.61,1.45,z,.04,2.7,.18);
    mesh(unit,cyan,sign*4.45,4.72,z,.05,.09,.46);
   }
   mesh(unit,amber,sign*4.0,3.70,6.8,.30,.10,.30);
   mesh(unit,amber,sign*4.0,3.70,-6.8,.30,.10,.30);
   for(let x=5;x<13;x+=1.1){const r=sign>0?ramps[0]:ramps[1],X=x*sign;mesh(unit,cyan,X,top(r,X)+.008,0,.16,.016,.90);}
  }
  for(let z=-6;z<=6;z+=1.4){mesh(unit,dark,0,DECK+.007,z,7.9,.014,.055);mesh(unit,amber,0,.009,z,.10,.018,.42);}
  // Bounded distant silhouette dressing outside the playable circle.
  const stone=new T.DodecahedronGeometry(1,0);geometries.add(stone);
  for(let i=0;i<18;i++){const a=i/18*Math.PI*2,rr=26+i%3;mesh(stone,rock,Math.sin(a)*rr,.65,Math.cos(a)*rr,1.5+(i%3),1+(i%2),1.7);}
  for(const z of [-4,4]){const l=new T.PointLight(0xffb458,.72,8,2);l.position.set(0,2.9,z);group.add(l);}
  return {group,config,update(){},dispose(){scene.remove(group);geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());textures.forEach(t=>t.dispose());}};
 }
 return Object.freeze({RADIUS,DECK,FOOT,HEIGHT,solids,supports,occupied,supportAt,move,segment,location,init,tick,build});
});
