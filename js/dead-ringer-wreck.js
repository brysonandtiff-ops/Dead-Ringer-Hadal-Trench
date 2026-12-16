/* P02 / HADAL-ROYALE-WORLD-ART-V1. Reversible traversal prototype.
 * Same coordinates drive solid collision, floor support, camera rays and meshes.
 * Preview remains non-combat; optional Wreck Royale shares its solids and support geometry. No save migration, network or native-engine claims. */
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
 // Three lower compartments connected by 3.6m clear doorways and 2.8m headroom.
 const rooms=Object.freeze([
  Object.freeze({id:'cargo',name:'CARGO HOLD',z0:2.6,z1:7}),
  Object.freeze({id:'engineering',name:'ENGINEERING BAY',z0:-2.6,z1:2.6}),
  Object.freeze({id:'control',name:'CONTROL ROOM',z0:-7,z1:-2.6})
 ]);
 const pools=Object.freeze([Object.freeze([-16,-5,3.6]),Object.freeze([16,5,3.6])]);
 for(const z of [-2.6,2.6]){
  solids.push(box('bulkhead-left-'+z,-4.21,-1.8,z-.16,z+.16,0,3.75,'bulkhead'));
  solids.push(box('bulkhead-right-'+z,1.8,4.21,z-.16,z+.16,0,3.75,'bulkhead'));
  solids.push(box('portal-header-'+z,-1.8,1.8,z-.16,z+.16,2.8,3.75,'bulkhead'));
 }
 for(const sign of [-1,1]){
  const x=sign*3.18;
  solids.push(box('cargo-bank-'+sign,x-.68,x+.68,4.05,5.65,0,1.45,'cargo'));
  solids.push(box('engine-bank-'+sign,x-.68,x+.68,-.9,.9,0,2.15,'machine'));
  solids.push(box('control-bank-'+sign,x-.68,x+.68,-5.8,-4.1,0,1.2,'machine'));
  // Deck cargo stays clear of both ramp portals and the central crossover.
  solids.push(box('deck-cargo-'+sign,x-.60,x+.60,-5.6,-4.0,DECK,DECK+1.4,'cargo'));
 }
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
 // V14 is a separate layout. V10/V13 solids, supports and routes remain immutable.
 const HIGH=12,HIGH_END=17.6,HIGH_OUTER=20.6,HIGH_SOUTH=3.2,HIGH_NORTH=6.2,BRIDGE_SOUTH=8,BRIDGE_NORTH=11;
 const added=[],highRamps=[],landings=[];
 const add=(...args)=>{const b=box(...args);added.push(b);return b;};
 for(const sign of [-1,1]){
  const name=sign<0?'west':'east';
  const a=sign<0?-HIGH_END:4.6,b=sign<0?-4.6:HIGH_END;
  const slope=sign*(HIGH-DECK)/(HIGH_END-4.6),rise=DECK-Math.abs(slope)*4.6;
  const ramp=add('high-'+name+'-ramp',a,b,HIGH_SOUTH,HIGH_NORTH,-.25,0,'deck',slope,rise,true);
  highRamps.push(ramp);
  // Retain the original deck rail except for the two real upper-ramp portals.
  const x=sign*4.46;
  add('high-'+name+'-deck-rail-before',x-.10,x+.10,1.8,HIGH_SOUTH,DECK,DECK+1,'rail');
  add('high-'+name+'-deck-rail-after',x-.10,x+.10,HIGH_NORTH,7,DECK,DECK+1,'rail');
  for(const z of [HIGH_SOUTH+.08,HIGH_NORTH-.08])add('high-'+name+'-ramp-rail-'+z,a,b,z-.08,z+.08,0,.95,'rail',slope,rise);
  const lo=sign<0?-HIGH_OUTER:HIGH_END,hi=sign<0?-HIGH_END:HIGH_OUTER;
  landings.push(add('high-'+name+'-platform',lo,hi,HIGH_SOUTH,BRIDGE_NORTH,-.35,0,'deck',0,HIGH,true));
  const outer=sign*(HIGH_OUTER-.10),inner=sign*(HIGH_END+.10);
  add('high-'+name+'-outer-rail',outer-.10,outer+.10,HIGH_SOUTH,BRIDGE_NORTH,HIGH,HIGH+1,'rail');
  add('high-'+name+'-inner-rail',inner-.10,inner+.10,HIGH_NORTH,BRIDGE_SOUTH,HIGH,HIGH+1,'rail');
  for(const z of [HIGH_SOUTH+.08,BRIDGE_NORTH-.08])add('high-'+name+'-platform-end-'+z,lo,hi,z-.08,z+.08,HIGH,HIGH+1,'rail');
  // Structural pylons are real cover and remain outside the central aisle.
  const px=sign*19.4;
  add('high-'+name+'-pylon',px-.25,px+.25,9.1,9.7,0,HIGH-.35,'machine');
 }
 const bridge=add('high-bridge',-HIGH_END,HIGH_END,BRIDGE_SOUTH,BRIDGE_NORTH,-.35,0,'deck',0,HIGH,true);
 for(const z of [BRIDGE_SOUTH+.08,BRIDGE_NORTH-.08])add('high-bridge-rail-'+z,-HIGH_END,HIGH_END,z-.08,z+.08,HIGH,HIGH+1,'rail');
 for(const x of [-7,7])add('high-bridge-pylon-'+x,x-.22,x+.22,10.55,10.99,0,HIGH-.35,'machine');
 const highSupports=Object.freeze([...supports,...highRamps,...landings,bridge]);
 const highSolids=Object.freeze([...solids.filter(o=>!o.id.startsWith('side-rail-')||o.z0!==1.8),...added]);
 const clamp=(v,l,h)=>Math.max(l,Math.min(h,v));
 const finite=v=>Number.isFinite(v)?v:0;
 const within=(o,x,z,r=0)=>x>o.x0-r-EPS&&x<o.x1+r+EPS&&z>o.z0-r-EPS&&z<o.z1+r+EPS;
 const offset=(o,x)=>o.offset+o.slope*x;
 const top=(o,x)=>o.y1+offset(o,x);
 function makeSpace(solids,supports){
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
 return Object.freeze({occupied,supportAt,move,segment});
 }
 const baseSpace=makeSpace(solids,supports),highSpace=makeSpace(highSolids,highSupports);
 const {occupied,supportAt,move,segment}=baseSpace;
 function roomAt(p){
  if(p.y>.15||Math.abs(p.x)>=4.1||Math.abs(p.z)>=7)return null;
  return rooms.find(r=>p.z>=r.z0&&p.z<=r.z1)||null;
 }
 function poolAt(x,z){return pools.find(([a,b,r])=>Math.hypot(x-a,z-b)<r)||null;}
 function location(p,highGround=false){
  if(highGround&&p.y>=HIGH-.15)return 'HIGH CATWALK';
  if(highGround&&p.y>DECK+.15)return 'HIGH ACCESS RAMP';
  if(p.y>=DECK-.15)return highGround?'MID DECK':'UPPER DECK';
  if(p.y>.18)return 'ACCESS RAMP';
  if(Math.abs(p.x)<4.1&&Math.abs(p.z)<7)return 'LOWER WRECK INTERIOR';
  return 'SEABED APPROACH';
 }
 function init(s,{highGround=false}={}){
  if(highGround)s.highGroundTraining=true;
  s.training=true;s.objects=[];s.events=[];s.tracers=[];s.ripples=[];s.decoys=[];s.radius=RADIUS;s.time=0;s.wreckSplashes=[];
  s.players.forEach((p,i)=>{
   p.alive=i<s.humans;p.x=i===0?-1.1:1.1;p.y=0;p.z=11;p.yaw=0;p.moving=false;
   p.disguise=null;p.anchored=false;p.fx=0;p.reveal=0;p.surge=0;
   p.visits={south:false,interior:false,north:false,deck:false,returned:false,...(highGround?{upper:false,bridge:false,returnedHigh:false}:{})};p.nextSplash=0;
   if(highGround)p.highEntrySide=0;
  });
  return s;
 }
 function tick(s,inputs,dt){
  dt=clamp(finite(dt),0,.05);s.time+=dt;
  // Preview-only water interaction; never creates Royale tells, damage or resource changes.
  s.wreckSplashes=s.wreckSplashes.filter(v=>s.time-v.start<.65);

  for(const p of s.players.slice(0,s.humans)){
   const input=inputs[p.id]||{},v=p.visits;
   p.yaw=(p.yaw+clamp(finite(input.turn),-1,1)*2.7*dt+clamp(finite(input.look),-.5,.5))%(Math.PI*2);
   const f={x:-Math.sin(p.yaw),z:-Math.cos(p.yaw)},a=clamp(finite(input.strafe),-1,1),b=clamp(finite(input.forward),-1,1),m=Math.max(1,Math.hypot(a,b));
   p.moving=(s.highGroundTraining?highSpace.move:move)(p,(f.x*b-f.z*a)*4.5*dt/m,(f.z*b+f.x*a)*4.5*dt/m);
   if(p.y<.15&&Math.abs(p.x)<3.8&&p.z>=6.5&&p.z<=8.5)v.south=true;
   if(p.moving&&p.y<.15&&poolAt(p.x,p.z)&&s.time>=p.nextSplash){
    s.wreckSplashes.push({x:p.x,z:p.z,start:s.time,id:p.id});p.nextSplash=s.time+.28;
    if(s.wreckSplashes.length>12)s.wreckSplashes.shift();
   }
   if(v.south&&p.y<.15&&Math.abs(p.x)<3.8&&Math.abs(p.z)<5)v.interior=true;
   if(v.interior&&p.y<.15&&Math.abs(p.x)<3.8&&p.z<-7.5)v.north=true;
   if(v.north&&p.y>=3.85&&Math.abs(p.x)<4.2&&Math.abs(p.z)<6.5)v.deck=true;
   if(v.deck&&p.y<.1&&Math.abs(p.x)>12.9)v.returned=true;
   if(s.highGroundTraining){
    if(!v.upper&&p.y>=HIGH-.15&&Math.abs(p.x)>HIGH_END+.4){v.upper=true;p.highEntrySide=Math.sign(p.x);}
    if(v.upper&&p.y>=HIGH-.15&&Math.abs(p.x)>HIGH_END+.4&&Math.sign(p.x)!==p.highEntrySide)v.bridge=true;
    if(v.bridge&&p.y<.1&&Math.abs(p.x)>12.9)v.returnedHigh=true;
   }
  }
 }
 // Optional combat arena: reuse the exact preview support/collision geometry.
 // The ordinary 96m Royale and non-combat traversal are untouched.
 const point=(x,y,z)=>Object.freeze({x,y,z});
 const nodes=Object.freeze([point(0,0,10),point(0,0,-10),point(-14,0,10),point(14,0,10),
  point(-14,0,-10),point(14,0,-10),point(-14,0,0),point(14,0,0),point(0,0,0),
  point(0,DECK,0),point(0,DECK,-5),point(0,DECK,5)]);
 const links=Object.freeze([[0,2],[0,3],[1,4],[1,5],[2,6],[6,4],[3,7],[7,5],[0,8],[8,1],[6,9],[7,9],[9,10],[9,11]].map(Object.freeze));
 const levelDistance=(a,b)=>Math.hypot(a.x-b.x,(a.y||0)-(b.y||0),a.z-b.z);
 const eye=p=>({x:p.x,y:(p.y||0)+1.35,z:p.z});
 const spawnPoints=Object.freeze(Array.from({length:8},(_,i)=>point(Math.sin(i*Math.PI/4)*19,0,Math.cos(i*Math.PI/4)*19)));
 const propPoints=Object.freeze([point(-8,0,7),point(8,0,-7),point(0,0,-12),point(-16,0,-5),point(16,0,5),point(0,0,12),
  point(-1.4,DECK,3.5),point(1.4,DECK,-2.4),point(-18,0,-7),point(18,0,7),point(-10,0,-12),point(10,0,12)]);
 function makeArena(space,nodes,links,propPoints,highGround=false){
 const {occupied,supportAt,move,segment}=space;
 const clearSight=(a,b)=>segment(eye(a),eye(b))===1;
 function aimReachable(a,b,range,melee=false){
  const dy=Math.abs((a.y||0)-(b.y||0)),horizontal=Math.hypot(a.x-b.x,a.z-b.z);
  return levelDistance(a,b)<=range&&(melee?dy<=.65:dy<=horizontal*.70021)&&clearSight(a,b);
 }
 const stand=(p,x,z,r=FOOT)=>{
  // Clone placement follows continuous walkable support and cannot jump through a hull wall.
  const probe={x:p.x,y:p.y||0,z:p.z};move(probe,x-p.x,z-p.z);
  if(Math.hypot(probe.x-x,probe.z-z)>.04)return null;
  const v=supportAt(probe,x,z);
  return v&&!occupied(x,v.y,z,v.surface,r)?{x,y:v.y,z}:null;
 };
 function canWalk(a,b){
  const p={x:a.x,y:a.y||0,z:a.z};
  move(p,b.x-p.x,b.z-p.z);
  return levelDistance(p,b)<.08;
 }
 function route(a,b){
  if(canWalk(a,b))return [{x:b.x,y:b.y||0,z:b.z}];
  const near=(p,reverse)=>nodes.map((n,i)=>({n,i,d:levelDistance(p,n)})).sort((x,y)=>x.d-y.d||x.i-y.i)
   .find(v=>reverse?canWalk(v.n,p):canWalk(p,v.n));
  const start=near(a,false),end=near(b,true);
  if(!start||!end)return [];
  const costs=nodes.map(()=>Infinity),prev=nodes.map(()=>-1),done=new Set();
  costs[start.i]=0;
  for(let k=0;k<nodes.length;k++){
   let i=-1;for(let j=0;j<nodes.length;j++)if(!done.has(j)&&(i<0||costs[j]<costs[i]))i=j;
   if(i<0||!Number.isFinite(costs[i]))break;
   done.add(i);if(i===end.i)break;
   for(const [u,v] of links){const j=u===i?v:v===i?u:-1;if(j<0||done.has(j))continue;
    const n=costs[i]+levelDistance(nodes[i],nodes[j]);if(n<costs[j]){costs[j]=n;prev[j]=i;}
   }
  }
  if(!Number.isFinite(costs[end.i]))return [];
  const path=[];for(let i=end.i;i!==-1;i=prev[i]){path.push(nodes[i]);if(i===start.i)break;}
  return [...path.reverse(),{x:b.x,y:b.y||0,z:b.z}];
 }
 function combatHit(s,p,range,width,melee=false){
  const f={x:-Math.sin(p.yaw),z:-Math.cos(p.yaw)},a=eye(p);
  const end={x:a.x+f.x*range,y:a.y,z:a.z+f.z*range},wall=segment(a,end);
  let best=null,nearest=Infinity,impact={x:a.x+(end.x-a.x)*wall,y:a.y,z:a.z+(end.z-a.z)*wall};
  const candidates=[...s.players.filter(q=>q!==p&&q.alive).map(q=>({entity:q,kind:'player'})),
   ...s.objects.map(q=>({entity:q,kind:'prop'})),...s.decoys.filter(q=>q.owner!==p.id).map(q=>({entity:q,kind:'clone'}))];
  for(const item of candidates){
   const q=item.entity,b=eye(q),dx=q.x-p.x,dz=q.z-p.z,dy=b.y-a.y,along=dx*f.x+dz*f.z,side=Math.abs(dx*f.z-dz*f.x);
   // Horizontal aim stays player-controlled; vertical assist is bounded to 35 degrees.
   // A direct 3D sightline is mandatory, so neither bullets nor blades cross floors.
   if(along<=.18||along>=nearest||side>width||!aimReachable(p,q,range,melee))continue;
   nearest=along;best=item;impact=b;
  }
  return {best,ex:impact.x,ey:impact.y,ez:impact.z};
 }
 return Object.freeze({id:highGround?'wreck-high-royale':'wreck-royale',radius:RADIUS,grace:4,spawns:spawnPoints,props:propPoints,nodes,links,move,stand,canWalk,route,segment,occupied,supportAt,highGround,
  distance:levelDistance,sight:clearSight,aimReachable,firstHit:combatHit,
  inPool:p=>(p.y||0)<.15&&!!poolAt(p.x,p.z),
  extraction:p=>(p.y||0)<.15&&Math.hypot(p.x,p.z)<=3,
  goal(random,radius){const safe=nodes.filter(n=>Math.hypot(n.x,n.z)<radius-2&&(radius>12||n.y===0)&&(!highGround||radius>20||n.y===0));return safe[Math.floor(random()*safe.length)]||nodes[8];},
  evacuate(p,radius){return highGround&&p.y>.15&&radius<=20;}
 });
 }
 const combatArena=makeArena(baseSpace,nodes,links,propPoints);
 const highNodes=Object.freeze([...nodes,point(3.3,DECK,4.7),point(-3.3,DECK,4.7),
  point(19.1,HIGH,4.7),point(-19.1,HIGH,4.7),point(19.1,HIGH,9.5),point(-19.1,HIGH,9.5),
  point(16.8,HIGH,9.5),point(-16.8,HIGH,9.5),point(0,HIGH,9.5)]);
 const highLinks=Object.freeze([...links,...[[9,12],[9,13],[11,12],[11,13],[12,14],[13,15],[14,16],[15,17],[16,18],[17,19],[18,20],[19,20]].map(Object.freeze)]);
 const highProps=Object.freeze([...propPoints,point(19.1,HIGH,7.1),point(-19.1,HIGH,7.1),point(-9,HIGH,9.5),point(9,HIGH,9.5)]);
 const highGroundArena=makeArena(highSpace,highNodes,highLinks,highProps,true);
 // Visual-only shore cross-section. The water footprint and collision stay fixed.
 // Both the native Three.js path and CPU compatibility use these same vertices.
 function shoreRadius(r,a,band){
  const noise=.5+.5*Math.sin(a*5+.8*Math.sin(a*9));
  return band===0?r*.985:band===1?r+.26+.23*noise:r+.68+.43*noise+.10*Math.sin(a*13);
 }
 const FOAM_PERIOD=8,FOAM_SEGMENTS=24;
 function shoreFoam(x,z,r,time,out){
  const phase=(time%FOAM_PERIOD)/FOAM_PERIOD*Math.PI*2;
  for(let i=0;i<FOAM_SEGMENTS;i++){
   const a=i/FOAM_SEGMENTS*Math.PI*2,b=a+.13+.035*Math.sin(i*2.1);
   const radial=t=>r*(.91+.035*Math.sin(t*7-phase*2)+.018*Math.sin(t*13+phase));
   for(const [k,angle] of [[0,a],[1,b]]){
    const rr=radial(angle),n=(i*2+k)*3;
    out[n]=x+Math.cos(angle)*rr;out[n+1]=.061+.012*Math.sin(angle*5-phase);out[n+2]=z+Math.sin(angle)*rr;
   }
  }
  return out;
 }
 // Existing fixtures only: slow illumination, not flashing hazard signals.
 const LIGHT_PERIOD=12;
 function cinematicLight(time,index=0){
  const t=Number.isFinite(time)?time:0,phase=((t%LIGHT_PERIOD+LIGHT_PERIOD)%LIGHT_PERIOD)/LIGHT_PERIOD*Math.PI*2;
  return 1.22+.16*Math.sin(phase+index*Math.PI*2/3);
 }
 // This is the game's scene-owned background/fog setting, not a postprocess.
 // The caller resets the original palette whenever it leaves the high-ground mode.
 function applyCinematicAtmosphere(scene,enabled,depthPass=false){
  if(scene.background?.isColor)scene.background.setHex(enabled?(depthPass===true?0x061827:0x07121e):0x04070d);
  if(scene.fog?.isFogExp2){scene.fog.color.setHex(enabled?0x102a38:0x081721);scene.fog.density=enabled?.008:.009;}
 }
 function build(T,scene,config,{competitive=false,highGround=false,visualPass=false,cinematicPass=false,depthPass=false,architecturePass=false,basaltPass=false,wetLightPass=false}={}){
  visualPass=visualPass===true&&highGround===true;
  cinematicPass=cinematicPass===true&&visualPass;
  depthPass=depthPass===true&&cinematicPass;
  architecturePass=architecturePass===true&&depthPass;
  basaltPass=basaltPass===true&&architecturePass;
  wetLightPass=wetLightPass===true&&basaltPass;
  const group=new T.Group();group.name=highGround?'Hadal V14 / 12m high ground':'Hadal Wreck V10 / compartment and coast preview';scene.add(group);
  if(cinematicPass)group.userData.v17Atmosphere=true;
  if(depthPass)group.userData.v191Atmosphere=true;
  if(architecturePass)group.userData.v193Architecture=true;
  if(basaltPass)group.userData.v194Basalt=true;
  if(wetLightPass)group.userData.v195WetLight=true;
  const tidal=globalThis.DeadRingerTidal||(typeof module==='object'&&module.exports?require('./dead-ringer-tidal.js'):null);
  if(!tidal)throw Error('Existing tidal source missing');
  const detail=Math.max(0,Math.min(3,config.detail||0));
  const geometries=new Set(),materials=new Set(),textures=new Set();
  const mat=(color,roughness=.65,emissive=0)=>{const m=new T.MeshStandardMaterial({color:new T.Color(color).convertSRGBToLinear(),roughness,metalness:.42,emissive:new T.Color(emissive).convertSRGBToLinear(),emissiveIntensity:emissive?.65:0});materials.add(m);return m;};
  const style={deck:mat(0x52666d,.44),hull:mat(0x795143,.62),rib:mat(0x354e56,.47),rail:mat(0x9e7748,.52),
    bulkhead:mat(0x475e66,.48),cargo:mat(0x725441,.63),machine:mat(0x36545a,.44)};
  const dark=mat(0x1c303b,.75),amber=mat(0xc38a41,.4,0xe9a842),cyan=mat(0x388b96,.4,0x21a9b5),rock=mat(0x293943,.77);
  const brass=mat(0xb4925d,.45),oxidized=mat(0x815143,.72),wet=mat(0x324951,.30);
  if(visualPass){
   // Restrained copper corrosion, cool painted steel and nonmetallic wet basalt.
   const colors={deck:0x627780,hull:0x885a46,rib:0x415964,rail:0x8d754f,bulkhead:0x57747e,cargo:0x85604a,machine:0x416970};
   for(const [key,value] of Object.entries(colors)){
    style[key].color.setHex(value).convertSRGBToLinear();
    style[key].metalness=['deck','rib','bulkhead','machine'].includes(key)?.68:.32;
    style[key].roughness=['deck','machine'].includes(key)?.35:.59;
   }
   rock.color.setHex(0x34454c).convertSRGBToLinear();rock.metalness=.02;rock.roughness=.58;
  }
  if(depthPass){
   // Distinguish cold structural steel, copper hull/cargo and darker wet seabed.
   // Leave emissive route lamps, actors, water footprints and light positions alone.
   const colors={deck:0x5b7980,hull:0x996347,rib:0x35515d,rail:0x8d754f,bulkhead:0x496b76,cargo:0x95664c,machine:0x345c65};
   for(const [key,value] of Object.entries(colors)){
    const m=style[key];
    if(key!=='rail'){m.color.setHex(value).convertSRGBToLinear();m.userData.v191Environment=true;}
    if(key==='deck'||key==='machine')m.roughness=.29;
    if(key==='hull'||key==='cargo')m.roughness=.68;
   }
   for(const [m,c,r] of [[rock,0x293c44,.48],[wet,0x345c62,.26],[dark,0x192b37,.72],[oxidized,0x9a6746,.68]]){
    m.color.setHex(c).convertSRGBToLinear();m.roughness=r;m.userData.v191Environment=true;
   }
  }
  // Small deterministic material maps: baked-like panel seams, oxidation and mineral grain.
  function surfaceMap(kind,size=128){
   const data=new Uint8Array(size*size*4);
   const noise=(x,y)=>{let n=Math.imul(x+43,374761393)^Math.imul(y+71,668265263);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967296;};
   for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const u=x/size*Math.PI*2,v=y/size*Math.PI*2,n=noise(x,y),fold=Math.sin(u*4+1.5*Math.sin(v*3))*.5+.5;
    const seam=x<2||y<2||x===size-1||y===size-1,edge=x<5||y<5||x>size-6||y>size-6;
    let value=kind==='rock'?112+fold*42+n*28:162+fold*36+n*25;
    if(seam&&kind!=='rock')value*=.50;else if(edge&&kind!=='rock')value*=1.07;
    let patina=0;
    if(visualPass){
     // Layered periodic pits, vertical water streaks, fractured grain and fastener heads.
     const patch=.5+.5*Math.sin(u*3+Math.sin(v*2)*1.9)*Math.cos(v*5+Math.sin(u*7));patina=patch;
     const streak=Math.pow(.5+.5*Math.sin(u*13+Math.sin(v*2)*.45),8);
     const scratch=Math.pow(.5+.5*Math.sin(u*37+v*2.0),18);
     const pit=Math.pow(.5+.5*Math.sin(u*11+v*17+Math.sin(v*3)*2),7);
     value+=kind==='rock'?patch*32-pit*25+n*13:patch*28-streak*29-pit*16+scratch*18;
     if(kind!=='rock'){
      const inset=Math.min(Math.abs(x-size*.08),Math.abs(x-size*.92)),end=Math.min(Math.abs(y-size*.08),Math.abs(y-size*.92));
      if(Math.hypot(inset,end)<size*.019)value=210+n*24;
     }
     value=Math.max(18,Math.min(240,value));
    }
    const k=(y*size+x)*4;
    // Bounded chromatic patina in the existing texture allocation; periodic
    // material variation, not new geometry or a screen-space noise overlay.
    if(depthPass){
     const channels=kind==='rust'?[1.13,.66+.23*patina,.51+.27*patina]:kind==='rock'?[.83+.13*patina,.96+.10*patina,1.04+.13*patina]:[.85+.15*patina,.96+.08*patina,1.02+.10*patina];
     for(let c=0;c<3;c++)data[k+c]=Math.min(255,Math.max(0,value*channels[c]));
    }else{
     data[k]=Math.min(255,value*(kind==='rust'?1.08:1));
     data[k+1]=Math.min(255,value*(kind==='rust'?.81:1));
     data[k+2]=Math.min(255,value*(kind==='rust'?.69:1.04));
    }
    data[k+3]=255;
   }
   const tex=new T.DataTexture(data,size,size,T.RGBAFormat);tex.encoding=T.sRGBEncoding;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.generateMipmaps=true;tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter;tex.needsUpdate=true;textures.add(tex);return tex;
  }
  const steelMap=surfaceMap('steel',detail>1?256:128),rustMap=surfaceMap('rust'),rockMap=surfaceMap('rock');
  for(const [key,m] of Object.entries(style)){m.map=['hull','cargo','rail'].includes(key)?rustMap:steelMap;if(detail>=2){m.bumpMap=m.map;m.bumpScale=.035;}}
  rock.map=rockMap;rockMap.repeat.set(26,26);
  if(visualPass){
   // Linear roughness/relief data; never use an sRGB map as physical roughness.
   function relief(tex,rockSurface){
    const input=tex.image.data,data=new Uint8Array(input.length);
    for(let i=0;i<input.length;i+=4){
     const q=Math.max(45,Math.min(225,rockSurface?242-input[i]*.65:220-input[i]*.60));
     data[i]=data[i+1]=data[i+2]=Math.round(q);data[i+3]=255;
    }
    const t=new T.DataTexture(data,tex.image.width,tex.image.height,T.RGBAFormat);
    t.encoding=T.LinearEncoding;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.copy(tex.repeat);
    t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.needsUpdate=true;textures.add(t);return t;
   }
   const steelRelief=relief(steelMap,false),rustRelief=relief(rustMap,false),rockRelief=relief(rockMap,true);
   for(const m of Object.values(style)){
    m.roughnessMap=m.map===rustMap?rustRelief:steelRelief;
    if(detail>=2){m.bumpMap=m.roughnessMap;m.bumpScale=.025;}
   }
   rock.roughnessMap=rockRelief;if(detail>=2){rock.bumpMap=rockRelief;rock.bumpScale=.045;}
  }

  // CPU-only baked-style bounce on the existing lower-room surfaces. Share
  // texture data with V16; the WebGL path uses the original PBR surfaces and
  // its existing point lights. No new geometry or texture allocation.
  const warmStyles=new Map();
  function surfaceMaterial(o){
   if(!cinematicPass||o.support||o.slope||o.y1+o.offset>3.75||o.x0<-4.61||o.x1>4.61||
      !['bulkhead','cargo','machine','rib'].includes(o.style))return style[o.style];
   if(!warmStyles.has(o.style)){
    const m=style[o.style].clone();m.userData.v17WarmBounce=.062;materials.add(m);warmStyles.set(o.style,m);
   }
   return warmStyles.get(o.style);
  }
  const lamp=cinematicPass?amber.clone():amber;
  if(cinematicPass){lamp.userData.v17Lamp=true;materials.add(lamp);}
  const unit=new T.BoxGeometry(1,1,1);geometries.add(unit);
  function mesh(g,m,x,y,z,sx=1,sy=1,sz=1){const o=new T.Mesh(g,m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);group.add(o);return o;}
  function solidMesh(o){
   const material=surfaceMaterial(o);let m;
   if(!o.slope)m=mesh(unit,material,(o.x0+o.x1)/2,(o.y0+o.y1)/2+o.offset,(o.z0+o.z1)/2,o.x1-o.x0,o.y1-o.y0,o.z1-o.z0);
   else{
    const g=new T.BoxGeometry(o.x1-o.x0,o.y1-o.y0,o.z1-o.z0);
    const x=(o.x0+o.x1)/2,y=(o.y0+o.y1)/2,z=(o.z0+o.z1)/2,p=g.attributes.position;
    for(let i=0;i<p.count;i++){const X=p.getX(i)+x;p.setXYZ(i,X,p.getY(i)+y+offset(o,X),p.getZ(i)+z);}
    g.computeVertexNormals();g.computeBoundingSphere();g.type='BufferGeometry';geometries.add(g);m=mesh(g,material,0,0,0);
   }
   m.name=o.id;m.userData.wreckSolid=o.id;
   if(visualPass)m.userData.v16Surface=o.style;
   if(['bulkhead','hull','machine','cargo'].includes(o.style))m.userData.surface='industrial-cover';
   m.castShadow=true;m.receiveShadow=true;return m;
  }
  (highGround?highSolids:solids).forEach(solidMesh);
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
  if(highGround){
   for(const r of highRamps)for(let x=r.x0+.7;x<r.x1-.3;x+=1.4)mesh(unit,amber,x,top(r,x)+.015,4.7,.18,.014,1.4);
   for(let x=-HIGH_END+.7;x<HIGH_END;x+=2.2)mesh(unit,cyan,x,HIGH+.014,9.5,.16,.014,1.2);
  }
  // Interior plating, door frame trims and equipment screens. Surface relief
  // is kept within 3cm of the authoritative solid faces.
  const cylinder=new T.CylinderGeometry(1,1,1,10);geometries.add(cylinder);
  const plate=(m,x,y,z,sx,sy,sz)=>{const o=mesh(unit,m,x,y,z,sx,sy,sz);o.userData.wreckDressing=true;return o;};
  function pipe(m,a,b,r){
   const A=new T.Vector3(...a),B=new T.Vector3(...b),v=B.clone().sub(A),mid=A.clone().add(B).multiplyScalar(.5);
   const o=mesh(cylinder,m,mid.x,mid.y,mid.z,r,v.length(),r);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());o.userData.wreckDressing=true;return o;
  }
  // Each room has a distinct surface and warm doorframe.
  for(const z of [-2.6,2.6])for(const face of [-1,1]){
   for(const sign of [-1,1]){
    plate(brass,sign*1.85,1.40,z+face*.171,.10,2.76,.022);
    plate(amber,sign*2.0,2.4,z+face*.172,.10,.28,.024);
   }
   plate(brass,0,2.85,z+face*.171,3.6,.10,.022);
   plate(amber,0,3.12,z+face*.172,.72,.10,.024);
  }
  // Layered portal casing uses the existing unit box and material palette.
  // Every piece is attached to one authoritative bulkhead face, with <=24mm
  // visual relief; it cannot change the door opening or collision space.
  if(architecturePass){
   // Reuse the active interior materials (including the existing warm bounce).
   const steelTrim=group.children.find(o=>o.userData.wreckSolid==='rib--1--5').material;
   const headerTrim=group.children.find(o=>o.userData.wreckSolid==='engine-bank--1').material;
   for(const solid of highSolids.filter(o=>o.id.startsWith('bulkhead-')||o.id.startsWith('portal-header-'))){
    const header=solid.id.startsWith('portal-header-');
    const left=solid.x0<0;
    const x=header?0:left?solid.x1-.94:solid.x0+.94;
    for(const side of [-1,1]){
     const z=side<0?solid.z0-.012:solid.z1+.012;
     // Broad angled braces read as load-bearing framing rather than thin
     // surface lines. Centre the side braces on the parent face to avoid
     // painter-order hiding at the principal approach camera.
     const o=plate(header?headerTrim:steelTrim,x,header?3.46:1.875,z,header?3.38:1.0,header?.54:3.15,.024);
     if(!header)o.rotation.z=left?-.18:.18;
     o.name='v193-casing-'+solid.id+'-'+side;
     o.userData.v193TrimSolid=solid.id;
     o.userData.v16Surface=header?'machine':'rib';
    }
   }
  }
  for(const sign of [-1,1]){
   const x=sign*3.18,face=x-sign*.68;
   // Cargo steel straps and machinery gauges face the navigable central aisle.
   for(const z of [4.32,5.38])plate(brass,face-sign*.012,.74,z,.024,1.4,.11);
   for(const z of [-.54,0,.54]){
    plate(dark,face-sign*.011,1.30,z,.022,1.18,.30);
    plate(cyan,face-sign*.024,1.74,z,.024,.13,.21);
   }
   plate(dark,face-sign*.012,.87,-4.94,.024,.38,1.35);
   for(const z of [-5.42,-4.94,-4.46])plate(cyan,face-sign*.024,.88,z,.024,.22,.38);
   // Services above head clearance; contained close to ceiling/walls.
   pipe(oxidized,[sign*4.04,3.30,-6.8],[sign*4.04,3.30,6.8],.09);
   pipe(brass,[sign*3.79,3.48,-6.8],[sign*3.79,3.48,6.8],.055);
   for(const z of [-6,-3,0,3,6]){
    plate(brass,sign*4.18,2.95,z,.03,.24,.30);
    plate(dark,sign*4.61,2.1,z,.035,3.0,.32);
   }
   for(const z of [-5.35,-4.27]){
    plate(brass,sign*3.18,DECK+1.39,z,1.18,.022,.12);
    plate(dark,sign*3.18,DECK+.65,-4.0,1.17,.26,.022);
   }
  }
  for(let z=-6.5;z<=6.5;z+=1){
   // Individual flush plates avoid a giant painter-sorted floor over the actor.
   plate(Math.round(z+6.5)%2===0?wet:dark,0,.003,z,7.9,.006,.94);
   plate(brass,0,.009,z,.06,.008,.55);
  }
  // Existing V8 optical water shaders in the wreck preview, no duplicated simulation.
  const poolMat=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{time:{value:0}},vertexShader:tidal.poolVertex,fragmentShader:tidal.poolFragment});materials.add(poolMat);
  for(const [x,z,r] of pools){
   const g=tidal.disk(T,r,[48,64,80,96][detail],[6,10,14,18][detail]);geometries.add(g);
   const o=mesh(g,poolMat,x,.033,z);o.rotation.x=-Math.PI/2;o.userData.wreckWater=true;
  }
  // Thin wet shoreline bands, entirely on the existing seabed and outside
  // the authoritative water footprint. They are surface dressing, not new terrain.
  const shoreFoams=[];
  if(visualPass){
   const edgeMat=mat(0x3d5a5a,.30),bankMat=mat(0x293e45,.64);
   edgeMat.metalness=bankMat.metalness=0;
   if(depthPass){edgeMat.userData.v191Environment=true;bankMat.userData.v191Environment=true;}
   edgeMat.map=bankMat.map=rockMap;edgeMat.roughnessMap=bankMat.roughnessMap=rock.roughnessMap;
   for(const [x,z,r] of pools){
    const n=32;
    for(let band=0;band<2;band++){
     const vertices=[],uv=[],indices=[];
     for(let i=0;i<=n;i++){
      const a=i/n*Math.PI*2;
      for(const ring of [band,band+1]){
       const rr=shoreRadius(r,a,ring),xx=Math.cos(a)*rr,zz=Math.sin(a)*rr;
       vertices.push(xx,0,zz);uv.push(xx*.12,zz*.12);
      }
     }
     for(let i=0;i<n;i++){const a=i*2,b=a+1,c=a+2,d=a+3;indices.push(a,c,b,b,c,d);}
     const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
     g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();g.computeBoundingSphere();geometries.add(g);
     const o=mesh(g,band===0?edgeMat:bankMat,x,-.012+band*.001,z);
     o.userData.v16Shore=true;o.userData.shoreBand=band;o.receiveShadow=true;
    }
    const g=new T.BufferGeometry(),data=new Float32Array(FOAM_SEGMENTS*6);
    shoreFoam(x,z,r,0,data);g.setAttribute('position',new T.BufferAttribute(data,3));geometries.add(g);
    const m=new T.LineBasicMaterial({color:0x92cbc5,transparent:true,opacity:.52,depthWrite:false});materials.add(m);
    const o=new T.LineSegments(g,m);o.frustumCulled=false;o.userData.v16Foam=true;o.userData.strokeWidth=1.1;group.add(o);shoreFoams.push({o,x,z,r});
   }
  }
  // Scenic ocean wall is not a competitive shrinking storm in this training mode.
  const wallMat=new T.ShaderMaterial({side:T.DoubleSide,transparent:true,depthWrite:false,uniforms:{time:{value:0},radius:{value:29}},vertexShader:tidal.wallVertex,fragmentShader:depthPass?tidal.depthWallFragment:tidal.wallFragment});materials.add(wallMat);
  const wallGeo=new T.CylinderGeometry(1,1,200,config.segments||64,[8,16,24,32][detail],true);geometries.add(wallGeo);
  const wall=mesh(wallGeo,wallMat,0,100,0,29,1,29);wall.renderOrder=4;wall.userData.wreckScenicWall=true;
  // Effect marker only, not a new collision volume. Extraction is at seabed level.
  let extraction=null;
  if(competitive){
   wall.scale.set(RADIUS,1,RADIUS);wallMat.uniforms.radius.value=RADIUS;
   const g=new T.TorusGeometry(2.7,.035,6,48);geometries.add(g);
   const m=new T.MeshBasicMaterial({color:0x00efc7,transparent:true,opacity:.9});materials.add(m);
   extraction=mesh(g,m,0,.085,0);extraction.rotation.x=-Math.PI/2;extraction.visible=false;extraction.userData.wreckExtraction=true;
  }
  // Reusable bounded splash lines; their state is visual-only and comes from actual movement.
  const splashes=[];
  for(let i=0;i<12;i++){
   const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(6*6),3));geometries.add(g);
   const m=new T.LineBasicMaterial({color:0x9ac7cf,transparent:true,opacity:0,depthWrite:false});materials.add(m);
   const o=new T.LineSegments(g,m);o.visible=false;o.frustumCulled=false;o.userData.strokeWidth=1.1;o.userData.wreckSplash=true;group.add(o);splashes.push(o);
  }
  // Bounded distant silhouette dressing outside the playable circle.
  const stone=new T.DodecahedronGeometry(1,0);geometries.add(stone);
  // Reshape the existing scenic bank, never the authoritative playable floor.
  // Same 24 rocks, shared geometry, triangle count and wet basalt material.
  if(basaltPass){
   const p=stone.attributes.position;
   for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    const r=1+.12*Math.sin(7*x+4*z)+.08*Math.cos(5*z-3*y);
    // Asymmetric fractured shoulders, slightly flattened cap.
    p.setXYZ(i,x*r+.16*y,Math.min(.84,y)*(1+.08*Math.sin(6*x-3*z)),z*r-.11*y);
   }
   p.needsUpdate=true;stone.computeVertexNormals();stone.computeBoundingBox();stone.computeBoundingSphere();
  }
  for(let i=0;i<24;i++){const a=i/24*Math.PI*2,rr=26.8+.45*Math.sin(i*2.3),size=1.2+.32*(i%3);
   const o=mesh(stone,rock,Math.sin(a)*rr,.62,Math.cos(a)*rr,size,1.1+(i%3)*.4,size);o.rotation.set(i*.12,i*.8,i*.07);o.userData.wreckScenicRock=true;
   if(basaltPass){
    const radius=26.5+.23*Math.sin(i*1.9);
    // Alternating shelves and taller fractured stacks. Fit every transformed
    // vertex inside a non-playable annulus and seat the foot on the seabed.
    o.position.set(Math.sin(a)*radius,0,Math.cos(a)*radius);
    o.scale.set(1.35+.48*(.5+.5*Math.sin(i*2.1)),1.25+1.65*(.5+.5*Math.sin(i*1.37+.8)),.88+.48*(.5+.5*Math.cos(i*2.7)));
    o.rotation.set(.09*Math.sin(i*2.3),a+.55*Math.sin(i*1.6),.11*Math.cos(i*1.7));
    const p=stone.attributes.position,point=new T.Vector3();
    let horizontal=0,lowest=Infinity;
    for(let k=0;k<p.count;k++){
     point.fromBufferAttribute(p,k).multiply(o.scale).applyQuaternion(o.quaternion);
     horizontal=Math.max(horizontal,Math.hypot(point.x,point.z));lowest=Math.min(lowest,point.y);
    }
    const fit=Math.min(1,Math.min(radius-RADIUS-.10,28.95-radius)/Math.max(.001,horizontal));
    o.scale.multiplyScalar(fit);o.position.y=-lowest*fit-.025;
    o.userData.v194Basalt=true;
    if(wetLightPass)o.userData.v195WetRock=true;
   }
  }
  const roomLights=[];
  for(const z of [-4.9,0,4.9]){
   const l=new T.PointLight(0xffb458,.9,7.5,2);l.position.set(0,3.25,z);group.add(l);
   if(cinematicPass){l.userData.v17RoomLight=true;roomLights.push(l);}
   plate(lamp,0,3.71,z,1.4,.08,.26);
  }
  function updateLighting(time){
   if(!cinematicPass)return;
   for(let i=0;i<roomLights.length;i++)roomLights[i].intensity=cinematicLight(time,i);
   // Route/hazard lamps still use the original constant amber material.
   const energy=(cinematicLight(time)-1.06)/.32;
   lamp.emissiveIntensity=.77+.07*energy;
   for(const m of warmStyles.values())m.userData.v17WarmBounce=.054+.014*energy;
  }
  updateLighting(0);
  // Batch only static decorative fittings. Authoritative collision prisms retain
  // their own identities and exact geometry; CPU projection still visits each instance.
  const batches=new Map();
  for(const o of group.children.filter(x=>x.userData.wreckDressing)){
   const key=o.geometry.uuid+':'+o.material.uuid+(o.userData.v193TrimSolid?':portal-casing':'');
   if(!batches.has(key))batches.set(key,[]);batches.get(key).push(o);
  }
  for(const items of batches.values()){
   const first=items[0],inst=new T.InstancedMesh(first.geometry,first.material,items.length);
   inst.name='Wreck static fittings';inst.userData.wreckDressing=true;inst.frustumCulled=false;
   if(first.userData.v193TrimSolid){
    inst.name='V19.3 portal casing';
    inst.userData.v193TrimSolids=items.map(o=>o.userData.v193TrimSolid);
    inst.userData.v193TrimNames=items.map(o=>o.name);
    inst.userData.v16Surface=first.userData.v16Surface;
   }
   items.forEach((o,i)=>{o.updateMatrix();inst.setMatrixAt(i,o.matrix);group.remove(o);});
   inst.instanceMatrix.needsUpdate=true;group.add(inst);
  }
  function update(time,radius,beacon,training){
   updateLighting(time);
   poolMat.uniforms.time.value=time;wallMat.uniforms.time.value=time;
   for(const {o,x,z,r} of shoreFoams){
    const a=o.geometry.attributes.position;shoreFoam(x,z,r,time,a.array);a.needsUpdate=true;
   }
   if(competitive){wallMat.uniforms.radius.value=radius;wall.scale.set(radius,1,radius);extraction.visible=!!beacon;}
   const events=training?.wreckSplashes||[];
   for(let i=0;i<splashes.length;i++){
    const o=splashes[i],e=events[i];o.visible=!!e;if(!e)continue;
    const t=Math.max(0,Math.min(.65,time-e.start)),a=o.geometry.attributes.position;
    o.material.opacity=.65*(1-t/.65);
    for(let j=0;j<6;j++){
     const angle=j*Math.PI/3+e.id*.73,dx=Math.cos(angle),dz=Math.sin(angle),r=.08+.95*t,h=Math.max(.035,.05+1.4*t-2.2*t*t);
     a.setXYZ(j*2,e.x+dx*r,.04,e.z+dz*r);a.setXYZ(j*2+1,e.x+dx*(r+.12),h,e.z+dz*(r+.12));
    }
    a.needsUpdate=true;
   }
  }
  return {group,config,visualPass,cinematicPass,depthPass,architecturePass,basaltPass,wetLightPass,update,dispose(){scene.remove(group);geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());textures.forEach(t=>t.dispose());}};

 }
 return Object.freeze({RADIUS,DECK,FOOT,HEIGHT,solids,supports,rooms,pools,roomAt,poolAt,occupied,supportAt,move,segment,location,init,tick,build,combatArena,HIGH,highSolids,highSupports,highGroundArena,shoreRadius,shoreFoam,FOAM_PERIOD,FOAM_SEGMENTS,cinematicLight,LIGHT_PERIOD,applyCinematicAtmosphere});
});
