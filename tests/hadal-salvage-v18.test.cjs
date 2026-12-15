'use strict';
const {test}=require('node:test'),a=require('node:assert/strict');
const R=require('../js/dead-ringer-royale-rules.js'),K=require('../js/dead-ringer-wreck.js'),A=K.highGroundArena;
const setup=(more={})=>R.create({humans:2,seed:42,arena:A,tactical:true,tacticalProfile:'standard',salvage:true,...more});
const pose=(p,x,y,z)=>Object.assign(p,{x,y,z,yaw:0,disguise:null,anchored:false});
const at=(p,item)=>pose(p,item.x,item.y,item.z);
const tick=(s,inputs=[{},{}],n=1)=>{for(let i=0;i<n;i++)R.tick(s,inputs,.05);};
function pair(){
 const s=setup();s.players.slice(2).forEach(p=>p.alive=false);
 s.time=6;pose(s.players[0],0,0,19);pose(s.players[1],0,0,-19);return s;
}
const item=(s,type,y)=>s.salvage.find(o=>o.type===type&&(y===undefined||o.y===y));
test('salvage is explicit high-ground tactical match-only, uses 14 supported route sites, and preserves original objects/loadout/random stream',()=>{
 const classic=setup({salvage:false}),s=setup();
 a.equal(classic.salvage,undefined);a.equal(R.create({salvage:true}).salvage,undefined);
 a.equal(R.create({arena:K.combatArena,tactical:true,salvage:true}).salvage,undefined);
 a.equal(R.create({arena:A,tactical:false,salvage:true}).salvage,undefined);
 a.equal(K.init(R.create({salvage:true}),{highGround:true}).salvage,undefined);
 a.deepEqual(s.objects,classic.objects);a.equal(s.random(),classic.random());
 a.deepEqual(s.players.map(({salvage,...p})=>p),classic.players);
 a.equal(s.salvage.length,14);a.equal(new Set(s.salvage.map(o=>o.id)).size,14);
 a.equal(new Set(s.salvage.map(o=>[o.x,o.y,o.z].join(':'))).size,14);
 a.deepEqual([...new Set(s.salvage.map(o=>o.y))].sort((a,b)=>a-b),[0,4,12]);
 for(const o of s.salvage){
  a.ok(A.nodes.some(n=>n.x===o.x&&n.y===o.y&&n.z===o.z));
  a.ok(!A.occupied(o.x,o.y,o.z));a.ok(A.canWalk(o,o));
  a.ok(A.route(A.nodes[0],o).length>0);
  a.equal(o.claimedBy,null);a.equal(o.expired,false);
  a.ok(s.objects.every(p=>A.distance(p,o)>=1.25));
 }
 const again=setup();a.deepEqual(again.salvage,s.salvage);a.deepEqual(again.players.map(p=>p.salvage),s.players.map(p=>p.salvage));
 a.ok(Object.isFrozen(R.salvageKinds));a.ok(Object.values(R.salvageKinds).every(Object.isFrozen));
});
test('deployment grace, alive/undisguised eligibility and full supplies prevent pickup, then actual collection is one-shot',()=>{
 const s=pair(),p=s.players[0],o=item(s,'repair',0);s.time=0;at(p,o);p.hp=50;
 tick(s);a.equal(o.claimedBy,null);a.equal(p.hp,50);
 s.time=6;p.hp=100;tick(s);a.equal(o.claimedBy,null);
 p.hp=60;p.disguise=1;tick(s);a.equal(o.claimedBy,null);a.equal(p.hp,60);
 p.disguise=null;p.anchored=true;tick(s);a.equal(o.claimedBy,null);p.anchored=false;
 tick(s);a.equal(o.claimedBy,p.id);a.equal(p.hp,85);a.equal(p.salvage.collected,1);
 a.equal(p.salvage.last,'HULL KIT');a.ok(p.salvage.until>s.time);
 p.hp=40;tick(s,[],4);a.equal(p.hp,40);a.equal(p.salvage.collected,1);
 a.equal(s.events.filter(e=>e.type==='SALVAGE').length,1);
});
test('resources cap at original maxima; hull, shield, pressure and regulator effects never change weapons or damage',()=>{
 for(const type of ['repair','shield','pressure']){
  const s=pair(),p=s.players[0],o=item(s,type,0),k=R.salvageKinds[type],q=s.players[1];
  at(p,o);p[k.field]=k.max-5;const gun=p.gun,ammo=p.ammo,other=q[k.field];tick(s);
  a.equal(o.claimedBy,p.id);a.equal(p[k.field],k.max);a.equal(p.gun,gun);a.equal(p.ammo,ammo);
  a.equal(q[k.field],other);a.equal(p.salvage.collected,1);a.equal(q.salvage.collected,0);
 }
});
test('nearest eligible diver wins a contested cache; equal distances break by stable id, not duplicate grants',()=>{
 for(const tied of [false,true]){
  const s=pair(),o=item(s,'regulator',0),[p,q]=s.players;
  pose(p,o.x-.8,o.y,o.z);pose(q,o.x+(tied?.8:.3),o.y,o.z);
  tick(s);const expected=tied?p:q,other=tied?q:p;
  a.equal(o.claimedBy,expected.id);a.equal(expected.salvage.regulator,1);a.equal(other.salvage.regulator,0);
  a.equal(expected.salvage.collected,1);a.equal(other.salvage.collected,0);
  tick(s,[],6);a.equal(s.events.filter(e=>e.type==='SALVAGE').length,1);
 }
});
test('height, actual arena visibility and continuous walk checks prohibit cross-floor and obstructed collection',()=>{
 const s=pair(),p=s.players[0],o=item(s,'repair',12);p.hp=50;
 pose(p,o.x,0,o.z);tick(s);a.equal(o.claimedBy,null);a.equal(p.hp,50);
 a.ok(!R.nearbySalvage(s,p,20)||R.nearbySalvage(s,p,20).y===0);
 at(p,o);s.arena={...A,sight:()=>false};tick(s);a.equal(o.claimedBy,null);
 s.arena={...A,canWalk:()=>false};tick(s);a.equal(o.claimedBy,null);
 s.arena=A;tick(s);a.equal(o.claimedBy,p.id);a.equal(p.hp,75);
});
test('regulators are independently owned, cap at level two, and increase only passive nonanchored pressure recovery',()=>{
 const s=pair(),[p,q]=s.players,regs=s.salvage.filter(o=>o.type==='regulator');
 at(p,regs[0]);tick(s);at(p,regs[1]);tick(s);
 a.equal(p.salvage.regulator,2);a.equal(q.salvage.regulator,0);
 at(p,regs[2]);tick(s);a.equal(regs[2].claimedBy,null);a.equal(p.salvage.regulator,2);
 at(q,regs[2]);tick(s);a.equal(regs[2].claimedBy,q.id);a.equal(q.salvage.regulator,1);
 pose(p,0,0,17);pose(q,0,0,-17);p.pressure=q.pressure=20;
 tick(s,[],20);a.ok(Math.abs(p.pressure-26.5)<1e-8);a.ok(Math.abs(q.pressure-25.75)<1e-8);
 p.anchored=true;q.anchored=true;p.pressure=q.pressure=20;tick(s,[],20);
 a.ok(Math.abs(p.pressure-30)<1e-8&&Math.abs(q.pressure-30)<1e-8);
 const next=setup();a.ok(next.players.every(x=>x.salvage.regulator===0&&x.salvage.collected===0));a.ok(next.salvage.every(x=>x.claimedBy===null));
});
test('AI rivals can collect under the same rules and do not transfer their equipment to humans',()=>{
 const s=setup({humans:1}),p=s.players[0],bot=s.players[1],o=item(s,'regulator',0);
 s.players.slice(2).forEach(q=>q.alive=false);s.time=6;
 pose(p,0,0,-19);at(bot,o);bot.tactics.reactAt=99;tick(s,[{}]);
 a.equal(o.claimedBy,bot.id);a.equal(bot.salvage.regulator,1);a.equal(p.salvage.regulator,0);
});
test('contracting storm expires inaccessible caches, ended matches do not grant anything, and no loot alters collision or prop rays',()=>{
 const s=pair(),p=s.players[0],o=item(s,'regulator',12);s.time=61;at(p,o);tick(s);
 a.equal(o.expired,true);a.equal(o.claimedBy,null);a.ok(!R.salvageAvailable(s,o));
 const ended=pair(),q=ended.players[0],n=item(ended,'regulator',0);at(q,n);ended.phase='ended';tick(ended);
 a.equal(n.claimedBy,null);a.equal(q.salvage.regulator,0);
 const classic=pair(),enabled=pair();delete classic.salvage;
 pose(classic.players[0],0,0,18);pose(enabled.players[0],0,0,18);
 const hit=x=>{const h=R.firstHit(x,x.players[0],38,.78);return [h.best?.kind,h.best?.entity?.id,h.ex,h.ey,h.ez];};
 a.deepEqual(hit(classic),hit(enabled));
 a.equal(R.guns[0].damage,17);
});
