'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

// Execute the shipped validator without renderer or browser substitutes.
// These checks prove data validation only; browser behavior has its own suite.
const context = vm.createContext({window:{},performance:{now:()=>0}});
vm.runInContext(fs.readFileSync(path.join(__dirname,'../js/dead-ringer.js'),'utf8'), context);
function snapshot(mode='TOGETHER') {
  return JSON.parse(vm.runInContext(`JSON.stringify({
    art:'ABYSSAL_HUNTERS', mode:${JSON.stringify(mode)}, world:{...WORLD_DEFAULTS},
    players:Array.from({length:${mode==='TOGETHER'?2:1}},(_,id)=>({...ACTOR_DEFAULTS,x:id?3.5:0})),
    ledger:{...sliceLedger},
    bots:BOT_SPAWNS.map(([x,z],id)=>({x,z,yaw:0,hp:100,alive:true,mode:'patrol',phase:id,
      attackCd:1.5,staggerCd:0,exposedTimer:0,targetX:x,targetZ:z,windup:0,chargeTime:0,chargeHit:false})),
    decoys:[]
  })`,context));
}
function valid(payload) {
  context.fixture=payload;
  return vm.runInContext('validSnapshot(fixture)',context);
}
test('new Solo and Together envelopes accept independent hunter states',()=>{
  assert.equal(valid(snapshot('SOLO')),true);
  const p=snapshot();p.players[1].x=12;p.players[1].ammo=3;
  assert.equal(valid(p),true);
});
test('world properties cannot mask an invalid hunter during validation',()=>{
  for(const [field,invalid,mask] of [['hp','bad',50],['x',999,0]]) {
    const p=snapshot();p.players[1][field]=invalid;p.world[field]=mask;
    assert.equal(valid(p),false);
    delete p.world[field];assert.equal(valid(p),false);
  }
});
test('unknown fields and incomplete world/player schemas are rejected',()=>{
  for(const change of [p=>p.players[0].propId='obsolete',p=>delete p.world.cellX,p=>p.world.hp=100,p=>delete p.players[1].surgeCd,p=>p.untrusted=true]) {
    const p=snapshot();change(p);assert.equal(valid(p),false);
  }
});
test('nonfinite numbers, invalid ranges and type coercion cannot enter hunter state',()=>{
  for(const [field,value] of [['hp',Infinity],['shield',NaN],['ammo',3.5],['ammo','5'],['x',31],['z',-33],['bracing',1],['surgeCd',-1]]) {
    const p=snapshot();p.players[1][field]=value;assert.equal(valid(p),false,field);
  }
});
test('cell carrier and extraction state must refer to a living active hunter',()=>{
  const p=snapshot('SOLO');p.world.cellRecovered=true;p.world.cellCarrier=1;
  assert.equal(valid(p),false);p.world.cellCarrier=0;assert.equal(valid(p),true);
  p.players[0].hp=0;assert.equal(valid(p),false);
  const win=snapshot();win.world.objectiveDone=true;win.ledger.COMPLETE_OBJECTIVE=true;
  assert.equal(valid(win),false);win.world.cellRecovered=true;win.world.beaconProgress=100;
  assert.equal(valid(win),true);win.world.failed=true;assert.equal(valid(win),false);
});
test('predator death, health, mode and shared kill count stay consistent',()=>{
  const p=snapshot();p.bots[0].alive=false;p.bots[0].hp=0;
  assert.equal(valid(p),false);p.world.kills=1;assert.equal(valid(p),true);
  p.bots[0].hp=20;assert.equal(valid(p),false);p.bots[0].hp=0;
  p.bots[1].mode='unknown';assert.equal(valid(p),false);
});
test('echo beacons enforce player ownership, lifetime and per-player limits',()=>{
  const p=snapshot();p.decoys=[{owner:1,x:2,z:4,ttl:12}];assert.equal(valid(p),true);
  p.decoys[0].owner=2;assert.equal(valid(p),false);p.decoys[0].owner=1;
  p.decoys[0].ttl=0;assert.equal(valid(p),false);p.decoys[0].ttl=13;assert.equal(valid(p),false);
  p.decoys=Array.from({length:3},()=>({owner:0,x:2,z:4,ttl:8}));assert.equal(valid(p),false);
});
test('legacy prop envelopes are not interpreted as the hunter save schema',()=>{
  const p=snapshot();p.art='HADAL_TRENCH';assert.equal(valid(p),false);
  const q=snapshot();q.mode='PVP';assert.equal(valid(q),false);
});
