'use strict';
const {test}=require('node:test'),a=require('node:assert/strict');
const R=require('../js/dead-ringer-royale-rules.js'),K=require('../js/dead-ringer-wreck.js'),A=K.highGroundArena;
const point=(x,y,z,yaw=0)=>({x,y,z,yaw});
const tick=(s,frames=[{},{}],n=1)=>{for(let i=0;i<n;i++)R.tick(s,frames,.05);};
function duel(profile,humans=1,near=false){
 const s=R.create({arena:A,tactical:true,tacticalProfile:profile,humans,seed:9});
 s.players.slice(2).forEach(p=>p.alive=false);s.objects=[];s.time=6;
 Object.assign(s.players[0],point(near?1:6,12,9.5,Math.PI/2),{gun:0,ammo:12});
 Object.assign(s.players[1],point(near?-1:-6,12,9.5,-Math.PI/2),{gun:0,ammo:12});return s;
}
test('Standard and Veteran are explicit tactical profiles; malformed values default to unchanged Veteran and legacy modes do not adopt a profile',()=>{
 a.equal(R.create({arena:A,tactical:true,tacticalProfile:'standard'}).tacticalProfile,'standard');
 a.equal(R.create({arena:A,tactical:true}).tacticalProfile,'veteran');
 a.equal(R.create({arena:A,tactical:true,tacticalProfile:'invalid'}).tacticalProfile,'veteran');
 a.equal(R.create({arena:K.combatArena,tactical:true,tacticalProfile:'standard'}).tacticalProfile,undefined);
 a.equal(R.create({tacticalProfile:'standard'}).tacticalProfile,undefined);
 a.equal(K.init(R.create(),{highGround:true}).tacticalProfile,undefined);
});
test('Standard rival reaction delay and actual attack pacing are longer; each valid hit still has original weapon damage',()=>{
 const s=duel('standard'),q=s.players[0],p=s.players[1];
 tick(s);a.ok(p.tactics.reactAt-s.time>=.85);a.equal(p.ammo,12);
 tick(s,[{}],14);a.equal(p.ammo,12);
 tick(s,[{}],7);a.equal(p.ammo,11);a.equal(q.shield,58);
 const attackReady=p.tactics.attackReady;
 a.ok(attackReady-s.time>.9);
 tick(s,[{}],15);a.equal(p.ammo,11);a.equal(q.shield,58);
 tick(s,[{}],20);a.equal(p.ammo,10);a.equal(q.shield,41);
 const v=duel('veteran');tick(v,[{}],10);a.equal(v.players[1].ammo,11);a.equal(v.players[0].shield,58);
});
test('human weapon cooldown, damage and ammo are identical across profiles',()=>{
 for(const profile of ['standard','veteran']){
  const s=duel(profile,2),p=s.players[0],q=s.players[1];
  tick(s,[{actions:['fire']},{}]);a.equal(q.shield,58);a.equal(p.ammo,11);a.equal(p.shot,.25);
  tick(s,[{actions:['fire']},{}],2);a.equal(p.ammo,11);a.equal(q.shield,58);
  tick(s,[{actions:['fire']},{}],4);a.equal(p.ammo,10);a.equal(q.shield,41);
 }
});
test('Standard melee and gun attacks share the same rival cooldown, not a simultaneous burst',()=>{
 const s=duel('standard',1,true),q=s.players[0],p=s.players[1];
 tick(s,[{}],24);a.equal(p.ammo,12);a.equal(q.shield,45);
 a.ok(p.tactics.attackReady>s.time);a.equal(s.events.filter(e=>e.type==='BLADE'&&e.player===1).length,1);
 tick(s,[{}],12);a.equal(q.shield,45);a.equal(p.ammo,12);
});
test('Standard remains a free-for-all with valid upper attacks and no special player immunity',()=>{
 const s=R.create({arena:A,tactical:true,tacticalProfile:'standard',humans:1,seed:3});s.time=6;s.objects=[];
 for(const p of s.players)p.alive=[0,2,3].includes(p.id);
 Object.assign(s.players[0],point(0,0,-19),{disguise:1});
 Object.assign(s.players[2],point(-6,12,9.5,-Math.PI/2),{gun:0,ammo:12});
 Object.assign(s.players[3],point(6,12,9.5,Math.PI/2),{gun:0,ammo:12});
 tick(s,[{}],28);a.ok(s.players[2].shield<75&&s.players[3].shield<75);
 a.equal(s.players[0].shield,75);
});
test('matched scripted opening survives at least ten simulated seconds under Standard for the five measured seeds',()=>{
 for(const seed of [1,42,77,123,2026]){
  const s=R.create({arena:A,tactical:true,tacticalProfile:'standard',humans:1,seed});
  for(let i=0;i<201;i++){
   R.tick(s,[{forward:s.time<1.4?1:0,actions:i===82?['fire']:[]}],.05);
   a.equal(A.occupied(s.players[0].x,s.players[0].y,s.players[0].z),false);
  }
  a.ok(s.players[0].alive&&s.players[0].hp+s.players[0].shield>=80,String(seed));
 }
});
