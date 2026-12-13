'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),R=require('../js/dead-ringer-royale-rules.js');
function encounter(objects){
 const s=R.create({humans:2,seed:42});s.players.forEach(p=>p.alive=p.id===0||p.id===2);
 const human=s.players[0],bot=s.players[2];
 Object.assign(human,{x:0,z:-4,yaw:Math.PI});
 Object.assign(bot,{x:0,z:4,yaw:0,gun:0,ammo:12});
 s.objects=objects;return {s,human,bot};
}
test('AI holds fire and sidesteps a known innocent prop blocking the shot',()=>{
 const {s,human,bot}=encounter([{id:0,type:0,x:0,z:0}]);
 R.tick(s,[{actions:[]}],.05);
 a.equal(bot.ammo,12);a.equal(bot.shield,75);a.equal(human.shield,75);
 a.ok(Math.abs(bot.x)>.1);a.ok(!s.events.some(e=>e.type==='CAVITATION BACKLASH'));
});
test('AI still shoots visible rivals when the line of fire is clear',()=>{
 const {s,human,bot}=encounter([]);
 R.tick(s,[{actions:[]}],.05);
 a.equal(bot.ammo,11);a.equal(human.shield,58);a.equal(bot.shield,75);
});
test('AI may still trigger a newly spawned enemy ink clone',()=>{
 const {s,bot}=encounter([]);
 s.decoys=[{id:'test',owner:0,type:1,x:0,z:0,expire:12}];
 R.tick(s,[{actions:[]}],.05);
 a.equal(bot.ammo,11);a.equal(s.decoys.length,0);
 a.ok(s.events.some(e=>e.type==='DECOY TRIGGER'));a.ok(bot.reveal>0);
});
test('human false-prop backlash remains unchanged',()=>{
 const s=R.create({humans:2});s.players.slice(2).forEach(p=>p.alive=false);
 Object.assign(s.players[0],{x:0,z:4,yaw:0});Object.assign(s.players[1],{x:0,z:-4,yaw:Math.PI});
 s.objects=[{id:0,type:0,x:0,z:0}];
 R.tick(s,[{actions:['fire']},{actions:[]}],.05);
 a.equal(s.players[0].shield,71);a.equal(s.players[1].shield,75);
});
