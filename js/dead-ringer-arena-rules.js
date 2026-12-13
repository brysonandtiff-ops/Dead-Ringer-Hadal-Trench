/* Pressure War: deterministic local competitive arena rules. */
(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;else root.PressureWar=api;
})(globalThis,function(){
  'use strict';
  const guns=Object.freeze([
    Object.freeze({name:'NEEDLE RIFLE',damage:15,cost:5,clip:12,interval:.24,range:23,noise:1.4,reload:1.0}),
    Object.freeze({name:'BREAKER CANNON',damage:38,cost:22,clip:3,interval:.83,range:17,noise:3.5,reload:1.6}),
    Object.freeze({name:'ECHO REPEATER',damage:22,cost:11,clip:7,interval:.46,range:26,noise:2.5,reload:1.25})
  ]);
  const cover=Object.freeze([[-6,0,3,8],[6,0,3,8],[-3,-7,4,2],[3,7,4,2]].map(Object.freeze));
  const vents=Object.freeze([[-11,0],[11,0],[0,0]].map(Object.freeze));
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const num=(v)=>Number.isFinite(v)?v:0;
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
  const forward=a=>({x:-Math.sin(a.yaw),z:-Math.cos(a.yaw)});
  function player(id){return {id,x:id===0?0:0,z:id===0?13:-13,yaw:id===0?0:Math.PI,hp:100,pressure:100,gun:0,ammo:guns.map(g=>g.clip),cooldown:0,reload:0,swap:0,guard:0,revealed:0,sonar:0,dash:0,moving:false,fx:0};}
  function create(){return {players:[player(0),player(1)],score:[0,0],round:1,time:0,limit:90,radius:16,phase:'playing',winner:null,reason:'',shots:[]};}
  function blocked(x,z,r=.48){
    return Math.abs(x)>15.5-r||Math.abs(z)>15.5-r||cover.some(([cx,cz,w,d])=>Math.abs(x-cx)<w/2+r&&Math.abs(z-cz)<d/2+r);
  }
  function move(p,x,z){
    const steps=Math.max(1,Math.ceil(Math.hypot(x,z)/.2));
    for(let i=0;i<steps;i++){
      if(!blocked(p.x+x/steps,p.z))p.x+=x/steps;
      if(!blocked(p.x,p.z+z/steps))p.z+=z/steps;
    }
  }
  // Segment/rectangle intersection, shared by all gun types.
  function obstruction(a,b){
    for(const [x,z,w,d] of cover){
      let lo=0,hi=1;
      for(const [start,end,min,max] of [[a.x,b.x,x-w/2,x+w/2],[a.z,b.z,z-d/2,z+d/2]]){
        const dv=end-start;
        if(Math.abs(dv)<1e-9){if(start<min||start>max){lo=2;break;}}
        else {const u=(min-start)/dv,v=(max-start)/dv;lo=Math.max(lo,Math.min(u,v));hi=Math.min(hi,Math.max(u,v));}
      }
      if(lo<=hi&&hi>=0&&lo<=1)return true;
    }
    return false;
  }
  function shotTarget(p,q,g){
    const dx=q.x-p.x,dz=q.z-p.z,f=forward(p),along=dx*f.x+dz*f.z;
    return along>0&&along<=g.range&&Math.abs(dx*f.z-dz*f.x)<=.78&&!obstruction(p,q);
  }
  function canGuard(p,attacker){
    const f=forward(p),dx=attacker.x-p.x,dz=attacker.z-p.z;
    return p.guard>0&&dx*f.x+dz*f.z>=Math.hypot(dx,dz)*.5;
  }
  function nextRound(s){
    if(s.phase!=='round-over')return false;
    s.round++;s.players=[player(0),player(1)];s.time=0;s.radius=16;s.phase='playing';s.winner=null;s.reason='';s.shots=[];return true;
  }
  function finish(s,w,reason){
    s.winner=w;s.reason=reason;
    if(w!==null)s.score[w]++;
    s.phase=s.score.some(v=>v>=3)?'match-over':'round-over';
  }
  function tick(s,inputs,dt){
    if(s.phase!=='playing')return;
    dt=clamp(num(dt),0,.05);if(!dt)return;
    s.time+=dt;s.radius=16-10*clamp((s.time-30)/50,0,1);
    s.shots=s.shots.map(v=>({...v,life:v.life-dt})).filter(v=>v.life>0);
    const damage=[0,0];
    for(const p of s.players){
      const i=inputs[p.id]||{},acts=new Set(Array.isArray(i.actions)?i.actions:[]);
      for(const k of ['cooldown','swap','guard','revealed','sonar','dash','fx'])p[k]=Math.max(0,p[k]-dt);
      if(p.reload>0){p.reload=Math.max(0,p.reload-dt);if(p.reload===0)p.ammo[p.gun]=guns[p.gun].clip;}
      p.yaw=(p.yaw+clamp(num(i.turn),-1,1)*2.6*dt+clamp(num(i.look),-.5,.5))%(Math.PI*2);
      const f=forward(p),sx=clamp(num(i.strafe),-1,1),sz=clamp(num(i.forward),-1,1),m=Math.max(1,Math.hypot(sx,sz));
      p.moving=Math.hypot(sx,sz)>.01;
      const speed=p.guard>0?2.9:5.7;
      move(p,(f.x*sz-f.z*sx)*dt*speed/m,(f.z*sz+f.x*sx)*dt*speed/m);
      if(acts.has('morph')&&!p.swap&&!p.reload){p.gun=(p.gun+1)%guns.length;p.swap=.55;p.cooldown=Math.max(p.cooldown,.4);}
      if(acts.has('reload')&&!p.reload&&p.ammo[p.gun]<guns[p.gun].clip){p.reload=guns[p.gun].reload;}
      if(acts.has('anchor')&&!p.guard&&p.pressure>=15){p.pressure-=15;p.guard=1.35;}
      if(acts.has('dash')&&!p.dash&&p.pressure>=20){p.pressure-=20;p.dash=3;move(p,f.x*3.1,f.z*3.1);p.revealed=Math.max(p.revealed,1.5);}
      if(acts.has('sonar')&&!p.sonar&&p.pressure>=12){p.pressure-=12;p.sonar=6;p.revealed=Math.max(p.revealed,2);s.players[1-p.id].revealed=Math.max(s.players[1-p.id].revealed,2);}
      if(Math.hypot(p.x,p.z)>s.radius)damage[p.id]+=18*dt;
    }
    for(const p of s.players){
      const q=s.players[1-p.id],i=inputs[p.id]||{},acts=new Set(Array.isArray(i.actions)?i.actions:[]),g=guns[p.gun];
      const vent=vents.some(([x,z])=>Math.hypot(p.x-x,p.z-z)<1.8&&Math.hypot(q.x-x,q.z-z)>=1.8);
      p.pressure=clamp(p.pressure+dt*(vent?24:p.revealed>0?3:8),0,100);
      if(acts.has('fire')&&!p.cooldown&&!p.reload&&!p.swap&&p.ammo[p.gun]>0&&p.pressure>=g.cost){
        p.pressure-=g.cost;p.ammo[p.gun]--;p.cooldown=g.interval;p.revealed=Math.max(p.revealed,g.noise);p.fx=.12;
        const hit=shotTarget(p,q,g),f=forward(p);
        const end=hit?{x:q.x,z:q.z}:{x:p.x+f.x*g.range,z:p.z+f.z*g.range};
        // Stop the visible tracer at first cover, even when the ray misses.
        let t=1;if(obstruction(p,end)){let lo=0,hi=1;for(let n=0;n<12;n++){const mid=(lo+hi)/2;if(obstruction(p,{x:p.x+(end.x-p.x)*mid,z:p.z+(end.z-p.z)*mid}))hi=mid;else lo=mid;}t=lo;}
        s.shots.push({owner:p.id,x:p.x,z:p.z,ex:p.x+(end.x-p.x)*t,ez:p.z+(end.z-p.z)*t,life:.12,hit});
        if(hit)damage[q.id]+=g.damage*(canGuard(q,p)?.3:1);
        if(p.gun===2&&hit)q.revealed=Math.max(q.revealed,3);
      }
    }
    for(const p of s.players)p.hp=clamp(p.hp-damage[p.id],0,100);
    const a=s.players[0].hp,b=s.players[1].hp;
    if(a<=0||b<=0)finish(s,a<=0&&b<=0?null:a<=0?1:0,'HULL BREACH');
    else if(s.time>=s.limit)finish(s,Math.abs(a-b)<.001?null:a>b?0:1,'TIME LIMIT');
  }
  return Object.freeze({guns,cover,vents,create,nextRound,tick,blocked,obstruction,shotTarget});
});
