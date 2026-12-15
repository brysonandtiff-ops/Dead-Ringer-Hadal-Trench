/* HADAL ROYALE — browser vertical slice. Simulation independent of rendering. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.HadalRoyale=api;})(globalThis,function(){
  'use strict';
  const TAU=Math.PI*2, START_RADIUS=48, MAX_PLAYERS=8;
  const guns=Object.freeze([
    Object.freeze({name:'KESTREL-H9',damage:17,interval:.25,clip:12,range:38,noise:1.5,reload:1.1,cost:4}),
    Object.freeze({name:'CAVITATION SMG',damage:10,interval:.105,clip:25,range:24,noise:1.1,reload:1.35,cost:2}),
    Object.freeze({name:'RAIL-SPEARGUN',damage:42,interval:.85,clip:4,range:60,noise:3,reload:1.65,cost:12})
  ]);
  // V19 presentation only: profiles never participate in hit queries or input.
  const weaponFeedbackProfiles=Object.freeze([
    Object.freeze({recovery:.25,travel:.16,pitch:.17,flash:.09,drop:.14,twist:.34,soundStart:510,soundEnd:105,soundTime:.16,soundGain:.030}),
    Object.freeze({recovery:.13,travel:.09,pitch:.10,flash:.06,drop:.12,twist:.23,soundStart:780,soundEnd:260,soundTime:.085,soundGain:.020}),
    Object.freeze({recovery:.42,travel:.25,pitch:.27,flash:.14,drop:.20,twist:.46,soundStart:185,soundEnd:48,soundTime:.22,soundGain:.035})
  ]);
  const props=Object.freeze([
    Object.freeze({name:'NAVAL MINE',kind:'mine',color:0x535c59,anchor:'Armed disguise',breach:'65 damage / 6.5m'}),
    Object.freeze({name:'CORAL POD',kind:'coral',color:0x00efc7,anchor:'+6 shield/s',breach:'Ambush surge'}),
    Object.freeze({name:'SMOKER SPIRE',kind:'vent',color:0x3b4143,anchor:'Seabed lock',breach:'Steam burst + half dash cooldown'}),
    Object.freeze({name:'DIVING BELL',kind:'bell',color:0x8d6445,anchor:'+45 hull armour',breach:'Ambush surge'}),
    Object.freeze({name:'SHIP BELL',kind:'chime',color:0xbc9152,anchor:'Seabed lock',breach:'14m reveal'}),
    Object.freeze({name:'TELEMETRY BUOY',kind:'buoy',color:0x3c6570,anchor:'Disguised speed +14%',breach:'Ambush surge'})
  ]);
  // Preserve the original ten combat obstacles; four sector encounter formations
  // use the same authoritative collision and ray-query rectangles.
  const cover=Object.freeze([[-19,-12,5,10],[-9,-24,12,3],[18,-19,8,4],[28,-8,3,9],[-23,19,9,3],[-11,29,4,8],[17,23,11,4],[27,13,4,9],[-6,3,4,9],[8,-4,4,8],[-32,-23,7,3],[32,-20,4,6],[32,23,7,3],[-33,20,4,6]].map(Object.freeze));
  const sectors=Object.freeze([
    Object.freeze({id:'wreck',name:'SHIPWRECK GRAVEYARD',center:Object.freeze([-28,-30]),cover:10,color:0xa9784b}),
    Object.freeze({id:'lab',name:'ABYSSAL KELP LAB',center:Object.freeze([28,-30]),cover:11,color:0x00efc7}),
    Object.freeze({id:'rig',name:'SUNKEN OIL DERRICK',center:Object.freeze([28,30]),cover:12,color:0x00d6ff}),
    Object.freeze({id:'caldera',name:'HYDROTHERMAL CALDERA',center:Object.freeze([-28,30]),cover:13,color:0xfbbf24})
  ]);
  // Navigation guides are ground-only visual routes; not obstacles, loot or signals.
  const routes=Object.freeze([
    [[-28,-30],[0,-35],[28,-30]],
    [[28,-30],[36,-29],[38,-16],[38,16],[36,29],[28,30]],
    [[28,30],[0,36],[-12,37],[-28,30]],
    [[-28,30],[-38,28],[-39,14],[-39,-14],[-38,-28],[-28,-30]],
    [[-28,-30],[-18,-27],[-18,-20],[-10,-18],[0,0]],
    [[28,-30],[13,-30],[3,-17],[0,0]],
    [[28,30],[12,32],[6,13],[0,0]],
    [[-28,30],[-19,31],[-16,10],[-12,-4],[-7,-4],[0,0]]
  ].map(r=>Object.freeze(r.map(Object.freeze))));
  function sectorAt(x,z){if(Math.hypot(x,z)<10)return 'CONTAINMENT HEART';return sectors[z<0?(x<0?0:1):(x>=0?2:3)].name;}
  const pools=Object.freeze([[-17,-1,6],[14,6,5],[0,20,5],[4,-22,6]].map(Object.freeze));
  const num=x=>Number.isFinite(x)?x:0,clamp=(x,l,h)=>Math.max(l,Math.min(h,x));
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
  const heading=p=>({x:-Math.sin(p.yaw),z:-Math.cos(p.yaw)});
  const targetYaw=(p,q)=>Math.atan2(p.x-q.x,p.z-q.z);
  const angle=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
  function rng(seed){let n=seed>>>0;return ()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);}
  function isBlocked(x,z,r=.48){
    return Math.hypot(x,z)>START_RADIUS-r||cover.some(([cx,cz,w,d])=>Math.abs(x-cx)<w/2+r&&Math.abs(z-cz)<d/2+r);
  }
  function segment(a,b){
    let hit=1;
    for(const [x,z,w,d] of cover){
      let lo=0,hi=1;
      for(const [start,end,min,max] of [[a.x,b.x,x-w/2,x+w/2],[a.z,b.z,z-d/2,z+d/2]]){
        const dv=end-start;
        if(Math.abs(dv)<1e-9){if(start<min||start>max){lo=2;break;}}
        else {const u=(min-start)/dv,v=(max-start)/dv;lo=Math.max(lo,Math.min(u,v));hi=Math.min(hi,Math.max(u,v));}
      }
      if(lo<=hi&&hi>=0&&lo<=1)hit=Math.min(hit,Math.max(0,lo));
    }return hit;
  }
  // Optional finite match salvage on validated, existing navigation points.
  // No loot is a disguise object, bullet target, collision solid or saved item.
  const salvageKinds=Object.freeze({
    repair:Object.freeze({label:'HULL KIT',color:0xe5f1f2,amount:25,max:100,field:'hp'}),
    shield:Object.freeze({label:'SHIELD CELL',color:0x00d6ff,amount:25,max:75,field:'shield'}),
    pressure:Object.freeze({label:'PRESSURE REFILL',color:0x00efc7,amount:30,max:100,field:'pressure'}),
    regulator:Object.freeze({label:'REGULATOR',color:0xfbbf24,amount:1,max:2,field:'regulator'})
  });
  const salvageSites=Object.freeze([[0,'regulator'],[1,'regulator'],[2,'repair'],[5,'repair'],[3,'pressure'],[4,'pressure'],
    [6,'shield'],[7,'shield'],[9,'pressure'],[10,'shield'],[11,'shield'],[14,'regulator'],[15,'regulator'],[20,'repair']].map(Object.freeze));
  function createSalvage(arena){
    const items=salvageSites.map(([node,type],id)=>{
      const p=arena.nodes?.[node];
      if(!p||![p.x,p.y,p.z].every(Number.isFinite)||Math.hypot(p.x,p.z)>=arena.radius-1||
         arena.occupied(p.x,p.y,p.z)||!arena.canWalk(p,p)||
         arena.props.some(q=>Math.hypot(q.x-p.x,(q.y||0)-p.y,q.z-p.z)<1.25))throw Error('Invalid salvage site '+node);
      return {id,type,x:p.x,y:p.y,z:p.z,claimedBy:null,expired:false};
    });
    return items;
  }
  function salvageAvailable(s,item){
    return item.claimedBy===null&&!item.expired&&Math.hypot(item.x,item.z)<=s.radius&&!s.arena.evacuate(item,s.radius);
  }
  function salvageEligible(p,item){
    if(!p.alive||p.disguise!==null||p.anchored||!p.salvage)return false;
    const k=salvageKinds[item.type];
    return (k.field==='regulator'?p.salvage.regulator:p[k.field])<k.max-1e-6;
  }
  function reachableSalvage(s,p,item,range){
    return salvageAvailable(s,item)&&Math.abs(p.y-item.y)<=.25&&s.arena.distance(p,item)<=range&&s.arena.sight(p,item);
  }
  function nearbySalvage(s,p,range=6){
    if(!s.salvage||!p.alive||p.disguise!==null||p.anchored)return null;
    return s.salvage.filter(o=>salvageEligible(p,o)&&reachableSalvage(s,p,o,range))
      .sort((a,b)=>s.arena.distance(p,a)-s.arena.distance(p,b)||a.id-b.id)[0]||null;
  }
  function collectSalvage(s){
    if(!s.salvage)return;
    for(const item of s.salvage){
      if(item.claimedBy!==null||item.expired)continue;
      if(!salvageAvailable(s,item)){item.expired=true;continue;}
      if(s.time<s.arena.grace)continue;
      const winner=s.players.filter(p=>salvageEligible(p,item)&&Math.hypot(p.x,p.z)<=s.radius&&
        reachableSalvage(s,p,item,1.15)&&s.arena.canWalk(p,item))
        .sort((a,b)=>s.arena.distance(a,item)-s.arena.distance(b,item)||a.id-b.id)[0];
      if(!winner)continue;
      const k=salvageKinds[item.type],owner=k.field==='regulator'?winner.salvage:winner;
      owner[k.field]=clamp(owner[k.field]+k.amount,0,k.max);
      item.claimedBy=winner.id;winner.salvage.collected++;
      winner.salvage.last=k.label+(item.type==='regulator'?' L'+winner.salvage.regulator:'');
      winner.salvage.until=s.time+3;
      event(s,'SALVAGE',winner.id,null,winner.salvage.last);
    }
  }
  // Derived, finite presentation state. All motion returns to the existing rest pose.
  function weaponFeedbackPose(p){
    if(!p.weaponFeedback)return null;
    const g=guns[p.gun],f=weaponFeedbackProfiles[p.gun];
    const remaining=clamp(num(p.weaponFeedback.shot),0,f.recovery);
    const kick=(remaining/f.recovery)**2;
    const progress=p.reload>0?clamp(1-p.reload/g.reload,0,1):0;
    const ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
    const reload=p.reload>0?ease(progress/.26)*ease((1-progress)/.30):0;
    const seat=reload*Math.sin(Math.PI*clamp((progress-.30)/.45,0,1));
    return {kick,travel:f.travel*kick,pitch:f.pitch*kick,
      flash:remaining>0&&f.recovery-remaining<f.flash&&p.reload<=0,
      reload,drop:f.drop*reload,twist:f.twist*reload+seat*.06};
  }
  function weaponCue(p){
    if(!p.weaponFeedback||!p.alive||p.disguise!==null)return {kind:'',text:''};
    const f=p.weaponFeedback,g=guns[p.gun];
    if(p.reload>0)return {kind:'reload',text:'RELOAD '+Math.floor(100*clamp(1-p.reload/g.reload,0,1))+'%'};
    if(f.impactLeft>0&&f.impact)return {kind:f.impact==='BACKLASH'||f.impact==='DECOY'?'warn':'confirm',text:f.impact};
    if(p.ammo<=0)return {kind:'warn',text:'EMPTY - RELOAD'};
    if(p.pressure<g.cost)return {kind:'warn',text:'LOW PRESSURE'};
    return {kind:'',text:''};
  }
  function create({humans=1,seed=42,loadouts=[0,0],arena=null,tactical=false,tacticalProfile='veteran',salvage=false,weaponFeedback=false}={}){
    tactical=tactical===true&&arena?.highGround===true;
    tacticalProfile=tacticalProfile==='standard'?'standard':'veteran';
    humans=humans===2?2:1;
    const random=rng(seed),objects=[];
    if(arena)arena.props.forEach((p,id)=>objects.push({...p,id,type:id%6}));
    else for(let j=0;j<6;j++)for(let i=0;i<3;i++){
      const a=(j*3+i)/18*TAU+.17,r=11+i*9;
      let x=Math.sin(a)*r,z=Math.cos(a)*r;
      if(isBlocked(x,z,1.2)){x=Math.sin(a+.28)*r;z=Math.cos(a+.28)*r;}
      if(!isBlocked(x,z,1.2))objects.push({id:objects.length,type:j,x,z});
    }
    const players=Array.from({length:MAX_PLAYERS},(_,id)=>{
      const a=id/MAX_PLAYERS*TAU;const x=arena?arena.spawns[id].x:Math.sin(a)*40,z=arena?arena.spawns[id].z:Math.cos(a)*40;
      const gun=id<humans?clamp(Math.floor(num(loadouts[id])),0,2):Math.floor(random()*3);
      return {id,human:id<humans,x,z,...(arena?{y:arena.spawns[id].y}:{}),yaw:targetYaw({x,z},{x:0,z:0}),hp:100,shield:75,pressure:100,armor:0,armorGranted:false,gun,ammo:guns[gun].clip,alive:true,
        kills:0,disguise:null,anchored:false,anchorTime:0,surge:0,reveal:0,shot:0,reload:0,melee:0,sonar:0,dash:0,clone:0,morph:0,ripple:0,fx:0,moving:false,think:0,goal:null};
    });
    if(tactical)for(const p of players){
      p.combatMotion={phase:0,speed:0,slope:0,strafe:0,fire:0,hurt:0,aimPitch:0,dash:0};
      if(!p.human)p.tactics={intent:'deploy',goal:null,planAt:0,memory:null,reactAt:0,retreatUntil:0,retreatReady:0,attackReady:0};
    }
    weaponFeedback=weaponFeedback===true&&tactical;
    if(weaponFeedback)for(const p of players)p.weaponFeedback={shot:0,impact:'',impactLeft:0};
    const loot=salvage===true&&tactical?createSalvage(arena):null;
    if(loot)for(const p of players)p.salvage={collected:0,regulator:0,last:'',until:0};
    return {players,objects,decoys:[],events:[],tracers:[],ripples:[],humans,time:0,radius:arena?arena.radius:START_RADIUS,phase:'running',winner:null,beacon:{active:false,owner:null,hold:0},random,...(arena?{arena}: {}),...(tactical?{tactical:true,tacticalProfile}: {}),...(loot?{salvage:loot}:{}),...(weaponFeedback?{weaponFeedback:true}:{})};
  }
  function event(s,type,player,other,detail=''){
    s.events.push({type,player,other,detail,time:s.time});if(s.events.length>24)s.events.shift();
  }
  function reveal(p,t){p.reveal=Math.max(p.reveal,t);}
  function damage(s,p,n,source){
    if(!p.alive||n<=0||s.arena&&s.time<s.arena.grace)return;
    if(p.combatMotion)p.combatMotion.hurt=.28;
    const armor=Math.min(p.armor,n);p.armor-=armor;n-=armor;
    const shield=Math.min(p.shield,n);p.shield-=shield;n-=shield;p.hp=clamp(p.hp-n,0,100);
    if(p.hp<=0){p.alive=false;p.disguise=null;p.anchored=false;if(source&&source!==p){source.kills++;event(s,'ELIMINATED',source.id,p.id);}else event(s,'PRESSURE LOSS',p.id,null);}
  }
  function move(p,dx,dz){
    const n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.3));for(let k=0;k<n;k++){
      if(!isBlocked(p.x+dx/n,p.z))p.x+=dx/n;
      if(!isBlocked(p.x,p.z+dz/n))p.z+=dz/n;
    }
  }
  const distanceBetween=(s,a,b)=>s.arena?s.arena.distance(a,b):distance(a,b);
  const visibleBetween=(s,a,b)=>s.arena?s.arena.sight(a,b):segment(a,b)===1;
  function movePlayer(s,p,dx,dz){return s.arena?s.arena.move(p,dx,dz):move(p,dx,dz);}
  function canStep(s,p,dx,dz,r=.48){
    if(!s.arena)return !isBlocked(p.x+dx,p.z+dz,r);
    const next={x:p.x,y:p.y,z:p.z};s.arena.move(next,dx,dz);
    return Math.hypot(next.x-p.x-dx,next.z-p.z-dz)<.08;
  }
  function inPool(s,p){return s.arena?s.arena.inPool(p):pools.some(([x,z,r])=>Math.hypot(p.x-x,p.z-z)<r);}
  function navTarget(s,p,target,routePlanner=null){
    if(!s.arena)return target;
    const old=p.navigation;
    if(s.arena.highGround&&old?.path[old.index]){
      const remaining=s.arena.distance(p,old.path[old.index]);
      if(old.progressIndex!==old.index||!Number.isFinite(old.progressAt)||remaining<old.progressDistance-.15){
        old.progressIndex=old.index;old.progressDistance=remaining;old.progressAt=s.time;
      }
    }
    const stalled=s.arena.highGround&&old&&s.time-old.progressAt>3;
    if(!old||s.arena.distance(old.goal,target)>1.5||s.time>=old.retryAt&&(!s.arena.highGround||!old.path.length||old.index>=old.path.length||stalled)){
      const goal={x:target.x,y:target.y||0,z:target.z};
      p.navigation={goal,path:routePlanner?routePlanner(p,goal):s.arena.route(p,goal),index:0,retryAt:s.time+1.5};
    }
    const nav=p.navigation;
    while(nav.index<nav.path.length&&s.arena.distance(p,nav.path[nav.index])<.45)nav.index++;
    // Fail closed rather than walk at a disconnected target; retry on next plan.
    return nav.path[nav.index]||p;
  }
  function ripple(s,p,small){s.ripples.push({x:p.x,z:p.z,...(s.arena?{y:p.y}:{}),life:.9,small:!!small});if(s.ripples.length>32)s.ripples.shift();}
  function breach(s,p){
    if(p.disguise===null)return;
    const type=p.disguise,armed=p.anchored&&p.anchorTime>=.8;
    p.disguise=null;p.anchored=false;p.anchorTime=0;p.armor=0;p.armorGranted=false;p.morph=1.5;
    if(armed)p.surge=2.2;
    reveal(p,1.5);event(s,'BREACH',p.id,null,props[type].name);
    if(type===0&&armed){for(const q of s.players)if(q!==p&&q.alive&&distanceBetween(s,p,q)<=6.5&&visibleBetween(s,p,q))damage(s,q,65,p);s.ripples.push({x:p.x,z:p.z,...(s.arena?{y:p.y}:{}),life:.9,blast:true,small:false});}
    if(type===2){p.dash*=.5;for(const q of s.players)if(q!==p&&q.alive&&distanceBetween(s,p,q)<=3.5&&visibleBetween(s,p,q)){damage(s,q,16,p);reveal(q,2);}}
    if(type===4)for(const q of s.players)if(q!==p&&q.alive&&distanceBetween(s,p,q)<=14)reveal(q,2.5);
  }
  function morph(s,p){
    if(p.morph>0)return;
    if(p.disguise!==null){breach(s,p);return;}
    const target=s.objects.filter(o=>distanceBetween(s,p,o)<=6.8&&visibleBetween(s,p,o)).sort((a,b)=>distanceBetween(s,p,a)-distanceBetween(s,p,b))[0];
    if(!target||p.pressure<12)return;
    p.disguise=target.type;p.armorGranted=false;p.pressure-=12;p.anchored=false;p.anchorTime=0;p.morph=.65;event(s,'MORPH',p.id,null,props[target.type].name);
  }
  function visibleTarget(s,p,q){return q.alive&&q!==p&&(q.disguise===null||q.reveal>0||q.moving&&distanceBetween(s,p,q)<10)&&visibleBetween(s,p,q);}
  // Rival movement coordination is a reservation of destinations, NOT a team,
  // shared target memory, damage immunity or access to concealed opponents.
  function tacticalPerceive(s,p){
    const t=p.tactics,forward=heading(p);
    const visible=s.time<s.arena.grace?[]:s.players.filter(q=>{
      if(!visibleTarget(s,p,q))return false;
      const d=distanceBetween(s,p,q);
      const dx=q.x-p.x,dz=q.z-p.z,h=Math.hypot(dx,dz);
      return d<=40&&(d<7||h<.01||(dx*forward.x+dz*forward.z)/h>=-.15);
    }).sort((a,b)=>distanceBetween(s,p,a)-distanceBetween(s,p,b)||a.id-b.id);
    const q=visible[0];
    if(q){
      if(t.memory?.id!==q.id||s.time-t.memory.seenAt>.8){
        const standard=s.tacticalProfile==='standard';
        t.reactAt=s.time+(standard?.85+(p.id%7)*.11:.24+(p.id%3)*.09);
      }
      t.memory={id:q.id,x:q.x,y:q.y,z:q.z,seenAt:s.time};
    }else if(t.memory&&s.time-t.memory.seenAt>4)t.memory=null;
    return q||null;
  }
  // When retreating, try reachable graph entries that lead away from the
  // remembered threat instead of blindly entering the nearest graph node.
  function tacticalRoute(a,p,goal,threat){
    let best=a.route(p,goal);
    if(!threat)return best;
    const range=a.distance(p,threat);
    const cost=path=>{
      if(!path.length)return Infinity;
      let prev=p,length=0;
      for(const node of path){length+=a.distance(prev,node);prev=node;}
      const first=path.find(node=>a.distance(p,node)>.6);
      return length+(first?Math.max(0,range-a.distance(first,threat))*9:0);
    };
    const first=best.find(node=>a.distance(p,node)>.6);
    if(first&&a.distance(first,threat)>=range-.4)return best;
    let score=cost(best),tries=0;
    const entries=a.nodes.filter(n=>a.distance(n,p)>.6&&a.distance(n,threat)>=range-.1)
      .sort((x,y)=>a.distance(x,p)+a.distance(x,goal)-a.distance(y,p)-a.distance(y,goal));
    for(const entry of entries){
      if(!a.canWalk(p,entry))continue;
      if(++tries>3)break;
      const tail=a.route(entry,goal);
      if(!tail.length)continue;
      const path=[entry,...tail],value=cost(path);
      if(value<score){score=value;best=path;}
    }
    return best;
  }
  function chooseTacticalGoal(s,p,intent,threat){
    const a=s.arena,late=s.radius<=20;
    // Only this rival's observed or short-lived last-seen position informs cover scores.
    // Other rivals' planned destinations are used solely to spread traffic.
    const reserved=s.players.filter(q=>q!==p&&q.alive&&!q.human&&q.tactics?.goal).map(q=>q.tactics.goal);
    const candidates=a.nodes.filter(n=>Math.hypot(n.x,n.z)<=s.radius-2&&(!late||n.y===0)&&(intent!=='climb'||n.y>=11.85));
    const scored=candidates.map((n,i)=>{
      const travel=a.distance(p,n);
      const crowd=reserved.reduce((v,q)=>v+(a.distance(n,q)<2?1:0),0);
      const covered=threat&&!a.sight(n,threat);
      const range=threat?a.distance(n,threat):0;
      let value=-travel*.17-crowd*16;
      if(intent==='retreat'||intent==='reload'){
        value+=(covered?19:0)+Math.min(range,25)*.48-travel*.55-Math.abs(n.y-p.y)*.45;
        if(travel<1)value-=8;
      }else if(intent==='flank'||intent==='search'){
        value+=(threat&&a.aimReachable(n,threat,guns[p.gun].range)?11:0);
        value-=Math.abs(range-11)*.35;
        if(threat){
          const dx=p.x-threat.x,dz=p.z-threat.z,ex=n.x-threat.x,ez=n.z-threat.z;
          const denom=Math.hypot(dx,dz)*Math.hypot(ex,ez);
          const lateral=denom>1e-6?Math.abs(dx*ez-dz*ex)/denom:0;
          value+=lateral*7;
        }
        if(travel<1)value-=8;
      }else {
        // Distinct lanes and a subset of high-ground seekers distribute the opening.
        value+=(p.id%3===0&&!late?n.y*1.5:p.id%3===1&&n.y===4?8:n.y===0?5:0);
        value-=Math.abs(i-(p.id*5)%Math.max(1,candidates.length))*.15;
        if(travel<1)value-=12;
      }
      return {n,value,i};
    }).sort((a,b)=>b.value-a.value||a.i-b.i);
    // Compare actual walkable route lengths rather than straight-line distance
    // through decks. Only a bounded number of candidates are path-tested.
    let best=null,bestValue=-Infinity;
    for(const c of scored.slice(0,5)){
      const path=intent==='retreat'||intent==='reload'?tacticalRoute(a,p,c.n,threat):a.route(p,c.n);if(!path.length)continue;
      let prev=p,cost=0;for(const node of path){cost+=a.distance(prev,node);prev=node;}
      let value=c.value-Math.max(0,cost-a.distance(p,c.n))*(intent==='retreat'||intent==='reload'?.75:.27);
      if(threat&&(intent==='retreat'||intent==='reload')){
        const first=path.find(node=>a.distance(p,node)>.6);
        // A retreat must not prefer a distant cover position whose first leg
        // takes the diver back toward the opponent.
        if(first)value-=Math.max(0,a.distance(p,threat)-a.distance(first,threat))*5;
      }
      if(value>bestValue){bestValue=value;best=c.n;}
    }
    return best;
  }
  function tacticalBot(s,p,dt){
    const a=s.arena,t=p.tactics,q=tacticalPerceive(s,p),threat=q||t.memory;
    const evacuating=a.evacuate(p,s.radius)||Math.hypot(p.x,p.z)>s.radius-3;
    const deployment=s.time<a.grace,gun=guns[p.gun],actions=[];
    if(!deployment&&!evacuating&&q&&(p.hp<=45||p.shield<=16||p.pressure<gun.cost+5)&&s.time>=t.retreatReady){
      t.retreatUntil=s.time+3;t.retreatReady=s.time+7;
    }
    const needReload=p.reload>0||p.ammo===0||p.ammo<=Math.max(1,Math.floor(gun.clip*.15))&&!q;
    const climbing=p.id%3===0&&s.radius>20&&p.y<11.85&&p.hp>60&&p.shield>20&&(!q||a.distance(p,q)>12);
    let intent=evacuating?'evacuate':deployment?'deploy':s.time<t.retreatUntil?'retreat':needReload?'reload':climbing?'climb':
      q&&a.aimReachable(p,q,gun.range)&&a.distance(p,q)<=Math.min(gun.range,p.y>=11?40:17)?(p.y>=11.85?'ambush':'defend'):
      q?'flank':threat?'search':'patrol';
    // Keep a planned flank until reached or its short decision window expires.
    if((intent==='ambush'||intent==='defend')&&t.intent==='flank'&&t.goal&&s.time<t.planAt&&a.distance(p,t.goal)>.6)intent='flank';
    // A blocked prop line should cause an actual reposition, not repeated backlash.
    if((intent==='ambush'||intent==='defend')&&q){
      const facingError=Math.abs(angle(p.yaw,targetYaw(p,q)));
      if(facingError<.12&&firstHit(s,p,gun.range,.78).best?.kind==='prop')intent='flank';
    }
    const changed=t.intent!==intent;
    if(changed){t.intent=intent;t.planAt=0;}
    if(needReload&&p.reload<=0)actions.push('reload');
    if(p.anchored&&(evacuating||intent!=='ambush'&&intent!=='defend'))actions.push('morph');
    // Existing cooldowns and prop rules remain authoritative; a disguise is never forced.
    if(!deployment&&!evacuating&&!q&&intent==='patrol'&&!p.sonar&&p.pressure>=30&&s.time>=t.planAt&&p.id%3===0)actions.push('sonar');
    if(!deployment&&!evacuating&&!q&&(intent==='search'||intent==='patrol')&&p.disguise===null&&!p.morph&&p.pressure>=32&&s.time>=t.planAt&&p.id%3===1&&
       s.objects.some(o=>a.distance(p,o)<=6.8&&a.sight(p,o)))actions.push('morph');
    if(intent==='ambush'||intent==='defend'){
      t.goal=null;p.navigation=null;
      const err=angle(p.yaw,targetYaw(p,q)),range=a.distance(p,q);
      const hit=Math.abs(err)<.08?firstHit(s,p,gun.range,.78):null;
      const standard=s.tacticalProfile==='standard',canAttack=s.time>=t.reactAt&&(!standard||s.time>=t.attackReady);
      const blade=canAttack&&range<2.5&&Math.abs(err)<.3&&a.aimReachable(p,q,2.6,true)&&(!standard||!p.melee);
      if(canAttack&&(!standard||!blade)&&hit?.best?.kind==='player'&&hit.best.entity===q&&!p.reload&&p.ammo>0&&p.pressure>=gun.cost)actions.push('fire');
      if(blade)actions.push('melee');
      const f=heading(p),sign=p.id%2?1:-1;
      const side=range<5&&canStep(s,p,-f.z*sign*.7,f.x*sign*.7)?sign*.35:0;
      return {forward:0,strafe:p.anchored?0:side,turn:clamp(err/(Math.max(dt,.001)*2.7),-1,1),actions};
    }
    if(!changed&&(intent==='retreat'||intent==='reload')&&t.goal&&a.distance(p,t.goal)<.65&&(!threat||!a.sight(p,threat))){
      if(p.ammo<gun.clip&&!p.reload)actions.push('reload');
      return {forward:0,strafe:0,turn:0,actions};
    }
    if(evacuating){
      if(changed||!t.goal)t.goal={x:0,y:0,z:0};
    }else if(changed||s.time>=t.planAt||t.goal&&(Math.hypot(t.goal.x,t.goal.z)>s.radius-1||s.radius<=20&&t.goal.y>0)){
      const old=t.goal;
      const keepClimb=intent==='climb'&&old&&old.y>=11.85&&Math.hypot(old.x,old.z)<=s.radius-2;
      t.goal=keepClimb?old:chooseTacticalGoal(s,p,intent,threat);
      t.planAt=s.time+(intent==='deploy'||intent==='patrol'?6:intent==='climb'?8:2.2)+(p.id%3)*.25;
      if(!t.goal||!old||a.distance(old,t.goal)>.45)p.navigation=null;
    }
    if(!t.goal)return {forward:0,strafe:0,turn:0,actions};
    const target=navTarget(s,p,t.goal,(intent==='retreat'||intent==='reload')?(from,to)=>tacticalRoute(a,from,to,threat):null);
    const err=angle(p.yaw,targetYaw(p,target));
    const remaining=Math.hypot(target.x-p.x,target.z-p.z);
    // Slow only for physically nearby traffic in front on the same support level.
    // All rivals may still fight one another; there is no global teammate exemption.
    const f=heading(p);
    const traffic=s.players.some(q=>q!==p&&q.alive&&Math.abs(q.y-p.y)<.7&&distance(p,q)<1.25&&
      (q.x-p.x)*f.x+(q.z-p.z)*f.z>.1&&a.sight(p,q));
    const cap=traffic?.45:1;
    return {forward:p.anchored||target===p||Math.abs(err)>.10?0:Math.min(cap,remaining/(6*Math.max(dt,.001))),
      strafe:0,turn:clamp(err/(Math.max(dt,.001)*2.7),-1,1),actions};
  }
  function bot(s,p,dt){
    if(s.tactical)return tacticalBot(s,p,dt);
    p.think=Math.max(0,p.think-dt);
    const qs=s.arena&&s.time<s.arena.grace?[]:s.players.filter(q=>visibleTarget(s,p,q)).sort((a,b)=>distanceBetween(s,p,a)-distanceBetween(s,p,b));
    const q=qs[0],evacuating=!!s.arena?.evacuate?.(p,s.radius),danger=Math.hypot(p.x,p.z)>s.radius-3||evacuating;
    if(!p.goal||p.think<=0){p.think=s.arena?(s.arena.highGround?12:4)+s.random()*2:.7+s.random()*.5;if(s.arena)p.goal=s.arena.goal(s.random,s.radius);else{const a=s.random()*TAU,r=Math.max(2,s.radius*.65*s.random());p.goal={x:Math.sin(a)*r,z:Math.cos(a)*r};}}
    if(evacuating)p.goal={x:0,y:0,z:0};
    const near=q&&!danger&&distanceBetween(s,p,q)<guns[p.gun].range&&(!s.arena||s.arena.aimReachable(p,q,guns[p.gun].range));
    let target=danger?{x:0,y:0,z:0}:q||p.goal;
    // Close combat aims directly; travelling bots follow the validated multilevel graph.
    const routing=!!s.arena&&(danger||!near||distanceBetween(s,p,q)>=13);
    if(routing)target=navTarget(s,p,target);
    const preciseRoute=routing&&s.arena.highGround;
    const err=angle(p.yaw,targetYaw(p,target));
    const actions=[];
    if(p.ammo===0)actions.push('reload');
    // Use the same hit query as combat. A known world prop in the shot path
    // should trigger a reposition, not a repeated self-damaging burst.
    const sight=near&&Math.abs(err)<.08?firstHit(s,p,guns[p.gun].range,.78):null;
    const propObstructs=sight?.best?.kind==='prop';
    if(near&&Math.abs(err)<.08&&!propObstructs&&(!s.arena||sight?.best?.kind==='player'||sight?.best?.kind==='clone')&&!p.reload&&p.pressure>=guns[p.gun].cost)actions.push('fire');
    if(q&&distanceBetween(s,p,q)<2.5&&Math.abs(err)<.4)actions.push('melee');
    if(!near&&!danger&&p.disguise===null&&p.think<.06&&s.random()<.12)actions.push('morph');
    if(p.disguise!==null&&!p.anchored&&!near&&!danger)actions.push('anchor');
    if(p.anchored&&(near||danger||p.think<.06&&s.random()<.2))actions.push('morph');
    if(danger&&!preciseRoute&&p.dash===0&&Math.abs(err)<.2)actions.push('dash');
    if(!q&&!p.sonar&&p.think<.06&&s.random()<.1)actions.push('sonar');
    const stuck=!p.anchored&&!near&&!danger&&!canStep(s,p,heading(p).x,heading(p).z,.7);
    const f=heading(p),preferred=p.id%2?-1:1;
    const sidestep=sign=>canStep(s,p,-f.z*sign*1.1,f.x*sign*1.1,.48);
    const evade=sidestep(preferred)?preferred:sidestep(-preferred)?-preferred:0;
    if(preciseRoute){
      // Follow the validated route instead of strafing, dashing or orbiting
      // a junction. A slow final step avoids crossing a narrow ramp portal.
      const distanceToNode=Math.hypot(target.x-p.x,target.z-p.z);
      return {forward:p.anchored||target===p||Math.abs(err)>.10?0:Math.min(1,distanceToNode/(6*Math.max(dt,.001))),strafe:0,turn:clamp(err/(Math.max(dt,.001)*2.7),-1,1),actions};
    }
    return {forward:p.anchored||propObstructs||near&&distanceBetween(s,p,q)<13||s.arena&&target===p?0:Math.abs(err)<.8?1:.15,strafe:stuck||propObstructs?evade*.8:near?Math.sin(s.time*1.7+p.id)*.5:0,turn:clamp(err/(Math.max(dt,.001)*2.7),-1,1),actions};
  }
  function zForward(p){return p.z+heading(p).z;}
  function firstHit(s,p,range,halfWidth,melee=false){
    if(s.arena)return s.arena.firstHit(s,p,range,halfWidth,melee);
    const f=heading(p),end={x:p.x+f.x*range,z:p.z+f.z*range};let t=segment(p,end),best=null;
    const objects=[...s.players.filter(q=>q!==p&&q.alive).map(q=>({entity:q,kind:'player'})),...s.objects.map(q=>({entity:q,kind:'prop'})),...s.decoys.filter(q=>q.owner!==p.id).map(q=>({entity:q,kind:'clone'}))];
    for(const {entity:q,kind} of objects){
      const dx=q.x-p.x,dz=q.z-p.z,along=dx*f.x+dz*f.z,side=Math.abs(dx*f.z-dz*f.x);
      if(along>.18&&along/range<t&&side<=halfWidth){t=along/range;best={entity:q,kind};}
    }
    return {best,ex:p.x+(end.x-p.x)*t,ez:p.z+(end.z-p.z)*t};
  }
  function attack(s,p,melee){
    if(s.arena&&s.time<s.arena.grace)return;
    const paced=s.tacticalProfile==='standard'&&!p.human&&p.tactics;
    if(paced&&s.time<p.tactics.attackReady)return;
    const g=guns[p.gun];
    if(melee?p.melee>0:p.shot>0||p.reload>0||p.ammo<=0||p.pressure<g.cost)return;
    if(p.disguise!==null)breach(s,p);
    if(!p.alive)return;
    const mult=p.surge>0?1.45:1;
    if(melee){
      if(p.melee>0)return;
      p.melee=.7;p.fx=.2;if(paced)p.tactics.attackReady=s.time+1.35+(p.id%3)*.12;
      const {best}=firstHit(s,p,2.6,1.1,true);
      if(best?.kind==='player')damage(s,best.entity,30*mult*(best.entity.disguise!==null?1.6:1),p);
      if(best?.kind==='clone'){s.decoys=s.decoys.filter(d=>d!==best.entity);reveal(p,2);}
      event(s,'BLADE',p.id,best?.entity?.id??null);return;
    }
    if(p.shot>0||p.reload>0||p.ammo<=0||p.pressure<g.cost)return;
    p.shot=g.interval;if(paced)p.tactics.attackReady=s.time+Math.max(g.interval,1.35)+(p.id%3)*.12;p.ammo--;p.pressure-=g.cost;p.fx=.12;reveal(p,g.noise);
    if(inPool(s,p))ripple(s,p,false);
    const hit=firstHit(s,p,g.range,.78);
    if(p.combatMotion){p.combatMotion.fire=.12;p.combatMotion.aimPitch=clamp(Math.atan2((hit.ey??p.y+1.35)-(p.y+1.35),Math.hypot(hit.ex-p.x,hit.ez-p.z)),-.611,.611);}
    s.tracers.push({owner:p.id,x:p.x,z:p.z,ex:hit.ex,ez:hit.ez,...(s.arena?{y:p.y+1.35,ey:hit.ey}:{}),life:.13});
    const feedback=p.weaponFeedback;
    if(feedback){feedback.shot=weaponFeedbackProfiles[p.gun].recovery;feedback.impact='';feedback.impactLeft=0;}
    if(hit.best?.kind==='player'){
      const q=hit.best.entity,before=feedback?{hp:q.hp,shield:q.shield,armor:q.armor}:null;
      damage(s,q,g.damage*mult,p);
      // Confirm only resource loss from the authoritative damage path, never predicted aim.
      if(before&&feedback){
        feedback.impact=!q.alive&&q.hp<before.hp?'ELIMINATED':q.hp<before.hp?'HULL HIT':q.shield<before.shield?'SHIELD HIT':q.armor<before.armor?'ARMOUR HIT':'';
      }
    }
    else if(hit.best?.kind==='prop'){p.shield=Math.max(0,p.shield-4);event(s,'CAVITATION BACKLASH',p.id,null);if(feedback)feedback.impact='BACKLASH';}
    else if(hit.best?.kind==='clone'){s.decoys=s.decoys.filter(d=>d!==hit.best.entity);reveal(p,3);event(s,'DECOY TRIGGER',p.id,hit.best.entity.owner);if(feedback)feedback.impact='DECOY';}
    if(feedback&&feedback.impact)feedback.impactLeft=.38;
    event(s,'FIRE',p.id,null);
  }
  function tick(s,inputs=[],dt=.016){
    if(s.phase!=='running')return;
    dt=clamp(num(dt),0,.05);if(!dt)return;s.time+=dt;
    const startRadius=s.arena?s.arena.radius:START_RADIUS;s.radius=startRadius-(startRadius-8)*clamp((s.time-20)/160,0,1);
    s.ripples=s.ripples.map(r=>({...r,life:r.life-dt})).filter(r=>r.life>0);
    s.tracers=s.tracers.map(r=>({...r,life:r.life-dt})).filter(r=>r.life>0).slice(-32);
    s.decoys=s.decoys.filter(d=>d.expire>s.time);
    const frames=s.players.map(p=>p.human?(inputs[p.id]||{}):p.alive?bot(s,p,dt):{});
    for(const p of s.players){
      if(!p.alive)continue;
      for(const k of ['surge','reveal','shot','melee','sonar','dash','clone','morph','ripple','fx'])p[k]=Math.max(0,p[k]-dt);
      if(p.weaponFeedback){
        const v=p.weaponFeedback;
        v.shot=Math.max(0,v.shot-dt);v.impactLeft=Math.max(0,v.impactLeft-dt);
        if(!v.impactLeft)v.impact='';
      }
      if(p.reload>0){p.reload=Math.max(0,p.reload-dt);if(!p.reload)p.ammo=guns[p.gun].clip;}
      p.pressure=clamp(p.pressure+dt*(p.anchored?10:5+(s.salvage?p.salvage.regulator*.75:0)),0,100);
      if(Math.hypot(p.x,p.z)>s.radius){damage(s,p,dt*(s.time>160?30:12),null);if(!p.alive)continue;}
      const input=frames[p.id],acts=new Set(Array.isArray(input.actions)?input.actions:[]);
      const motion=p.combatMotion,before=motion?{x:p.x,y:p.y,z:p.z}:null;
      if(motion)for(const k of ['fire','hurt','dash'])motion[k]=Math.max(0,motion[k]-dt);
      if(acts.has('morph'))morph(s,p);
      if(acts.has('anchor')&&p.disguise!==null){
        p.anchored=!p.anchored;p.anchorTime=0;if(p.anchored&&p.disguise===3&&!p.armorGranted){p.armor=45;p.armorGranted=true;}else if(!p.anchored)p.armor=0;
      }
      if(p.anchored){p.anchorTime+=dt;if(p.disguise===1)p.shield=clamp(p.shield+6*dt,0,75);}
      if(!p.anchored)p.yaw=(p.yaw+clamp(num(input.turn),-1,1)*2.7*dt+clamp(num(input.look),-.5,.5))%TAU;
      const x=clamp(num(input.strafe),-1,1),z=clamp(num(input.forward),-1,1),f=heading(p),m=Math.max(1,Math.hypot(x,z));
      p.moving=!p.anchored&&Math.hypot(x,z)>.05;
      if(p.moving){const speed=(p.disguise!==null?4:6)*(p.disguise===5?1.14:1);movePlayer(s,p,(f.x*z-f.z*x)*speed*dt/m,(f.z*z+f.x*x)*speed*dt/m);}
      if(acts.has('dash')&&!p.dash&&p.pressure>=20){if(p.disguise!==null)breach(s,p);p.pressure-=20;p.dash=4;movePlayer(s,p,f.x*4.5,f.z*4.5);if(motion)motion.dash=.20;reveal(p,1.8);}
      if(acts.has('sonar')&&!p.sonar&&p.pressure>=15){p.pressure-=15;p.sonar=9;reveal(p,1.5);for(const q of s.players)if(q!==p&&q.alive&&distanceBetween(s,p,q)<=36)reveal(q,1.2);event(s,'SONAR',p.id,null);}
      if(acts.has('clone')&&!p.clone&&p.pressure>=18&&p.disguise!==null){
        const d={id:s.time+':'+p.id,owner:p.id,type:p.disguise,x:p.x+f.x*1.6,z:p.z+f.z*1.6,expire:s.time+12};const spot=s.arena?s.arena.stand(p,d.x,d.z,.7):null;if(s.arena?!!spot:!isBlocked(d.x,d.z,.7)){if(spot)d.y=spot.y;p.pressure-=18;p.clone=12;s.decoys.push(d);event(s,'INK CLONE',p.id,null);}
      }
      if(acts.has('reload')&&!p.reload&&p.ammo<guns[p.gun].clip)p.reload=guns[p.gun].reload;
      if(inPool(s,p)&&!p.ripple&&(p.moving||p.disguise!==null)){ripple(s,p,!p.moving);p.ripple=p.moving?.4:2.2;}
      if(acts.has('melee'))attack(s,p,true);
      if(acts.has('fire'))attack(s,p,false);
      if(motion){
        const dx=p.x-before.x,dz=p.z-before.z,d=Math.hypot(dx,dz);
        motion.speed=clamp(d/(6*dt),0,1);
        motion.slope=d>1e-5?clamp((p.y-before.y)/d,-1,1):0;
        motion.strafe=d>1e-5?clamp((-f.z*dx+f.x*dz)/d,-1,1):0;
        // Phase comes from actual travelled distance, not held input against a wall.
        motion.phase=(motion.phase+Math.min(d,6*dt)*1.65)%TAU;
        p.moving=d>1e-5;
      }
    }
    // Resolve after all movement/combat, so array order is not a first-claim advantage.
    collectSalvage(s);
    const alive=s.players.filter(p=>p.alive);
    s.beacon.active=s.radius<=12;
    const contestants=s.beacon.active?alive.filter(p=>s.arena?s.arena.extraction(p):Math.hypot(p.x,p.z)<=3):[];
    if(contestants.length===1){const id=contestants[0].id;if(s.beacon.owner!==id){s.beacon.owner=id;s.beacon.hold=0;}s.beacon.hold+=dt;}
    else {s.beacon.owner=null;s.beacon.hold=0;}
    if(s.beacon.hold>=4){s.phase='ended';s.winner=s.beacon.owner;event(s,'EXTRACTION',s.winner,null);return;}
    if(alive.length<=1||!alive.some(p=>p.human)||s.time>=240){
      s.phase='ended';s.winner=alive.length===1?alive[0].id:s.time>=240&&alive.length?alive.slice().sort((a,b)=>b.hp+b.shield-a.hp-a.shield||b.kills-a.kills||a.id-b.id)[0].id:null;event(s,'MATCH END',s.winner,null);
    }
  }
  return Object.freeze({guns,props,cover,pools,sectors,routes,sectorAt,START_RADIUS,MAX_PLAYERS,create,tick,isBlocked,segment,heading,distance,distanceBetween,visibleBetween,firstHit,salvageKinds,salvageAvailable,nearbySalvage,weaponFeedbackProfiles,weaponFeedbackPose,weaponCue});
});
