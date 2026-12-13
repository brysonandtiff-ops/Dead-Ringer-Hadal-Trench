'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const Input = require('../js/dead-ringer-input.js');

function pad(index, id = `controller-${index}`, mapping = 'standard') {
  return { index, id, mapping, connected: true, axes: [0, 0, 0, 0],
    buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) };
}
function press(device, index, value = true) { device.buttons[index] = { pressed: value, value: value ? 1 : 0 }; }
function router(options = {}) { return Input.create({ storage: null, eventTarget: null, ...options }); }
function joined(device, r, player = 0, devices = [device]) {
  assert.equal(r.assignGamepad(player, device.index, devices).ok, true);
  r.poll(devices); // Complete the neutral latch.
}
function blank(value) { assert.deepEqual(value, { strafe: 0, forward: 0, turn: 0, actions: [] }); }

test('default keyboard keeps movement, action edges and legacy arrows isolated', () => {
  const r = router();
  assert.deepEqual(r.keyDown('KeyQ'), { handled: true, player: 0, action: 'morph' });
  assert.equal(r.keyDown('KeyQ', { repeat: true }).action, null);
  r.keyDown('KeyW'); r.keyDown('ArrowLeft');
  const frame = r.poll([]);
  assert.equal(frame[0].forward, 1); assert.equal(frame[0].turn, 1); assert.deepEqual(frame[0].actions, []);
  blank(frame[1]);
  r.keyUp('KeyW'); r.keyUp('ArrowLeft'); r.keyUp('KeyQ');
  r.keyDown('ArrowUp'); assert.equal(r.poll([])[0].forward, 1);
  r.keyUp('ArrowUp'); assert.equal(r.keyDown('ShiftRight').action, 'dash');
});

test('keyboard and mouse ownership can move to either player without held input leakage', () => {
  const r = router();
  r.keyDown('KeyW'); r.keyDown('Space');
  r.assignKeyboard(1);
  r.poll([]).forEach(blank);
  assert.equal(r.keyDown('KeyF').player, 1);
  assert.equal(r.keyDown('KeyD').action, null);
  const frame = r.poll([]);
  blank(frame[0]); assert.equal(frame[1].strafe, 1);
  assert.equal(r.snapshot().slots[0].kind, 'none');
  r.assignKeyboard(0); r.poll([]).forEach(blank);
});

test('first standard Start claims P1, second claims P2, and join cannot trigger gameplay', () => {
  const events = [];
  const r = router({ onJoin: (player, info) => events.push([player, info.reason]) });
  const a = pad(0), b = pad(1);
  press(a, 9); press(a, 7); a.axes[0] = 1;
  r.poll([a, b]).forEach(blank);
  assert.equal(r.snapshot().slots[0].index, 0);
  assert.equal(events.length, 1);
  r.poll([a, b]); assert.equal(events.length, 1);
  press(a, 9, false); press(a, 7, false); a.axes[0] = 0;
  r.poll([a, b]);
  press(b, 9); r.poll([a, b]).forEach(blank);
  assert.equal(r.snapshot().slots[1].index, 1);
  assert.deepEqual(events.map(event => event[0]), [0, 1]);
  press(b, 9, false); r.poll([a, b]);
  assert.equal(r.snapshot().slots.every(slot => slot.neutralReady), true);
});

test('explicit keyboard selection makes a joining pad choose the other slot', () => {
  const r = router(); const a = pad(0);
  r.assignKeyboard(0); press(a, 9); r.poll([a]);
  assert.equal(r.snapshot().keyboardOwner, 0);
  assert.equal(r.snapshot().slots[1].index, 0);
  assert.equal(r.assignGamepad(0, 0, [a]).ok, false);
  assert.equal(r.snapshot().slots[0].kind, 'keyboard');
});

test('two controllers keep axes, held fire and discrete action edges independent', () => {
  const r = router(); const a = pad(0), b = pad(1); const devices = [a, b];
  joined(a, r, 0, devices); joined(b, r, 1, devices);
  a.axes[0] = 1; a.axes[2] = .59; b.axes[1] = -1;
  press(a, 7); press(b, 3);
  let frame = r.poll(devices);
  assert.equal(frame[0].strafe, 1); assert.ok(Math.abs(frame[0].turn + .5) < 1e-9);
  assert.deepEqual(frame[0].actions, ['fire']); assert.equal(frame[1].forward, 1); assert.deepEqual(frame[1].actions, ['morph']);
  frame = r.poll(devices); assert.deepEqual(frame[0].actions, ['fire']); assert.deepEqual(frame[1].actions, []);
  press(b, 3, false); r.poll(devices); press(b, 3); assert.deepEqual(r.poll(devices)[1].actions, ['morph']);
});

test('deadzone removes resting drift and diagonal stick output never exceeds unit length', () => {
  const r = router(); const a = pad(0); joined(a, r);
  a.axes = [.05, -.1, .17, 0]; blank(r.poll([a])[0]);
  a.axes = [1, 1, 0, 0]; const input = r.poll([a])[0];
  assert.ok(Math.abs(Math.hypot(input.strafe, input.forward) - 1) < 1e-9);
  assert.equal(r.setDeadzone(NaN).ok, false); assert.equal(r.setDeadzone(.99).ok, false);
});

test('neutral latch uses the same radial movement deadzone as active input', () => {
  const r = router(); const a = pad(0);
  a.axes = [.15, .15, 0, 0];
  r.assignGamepad(0, 0, [a]);
  blank(r.poll([a])[0]);
  assert.equal(r.snapshot().slots[0].neutralReady, false);
  a.axes = [0, 0, 0, 0]; blank(r.poll([a])[0]);
  assert.equal(r.snapshot().slots[0].neutralReady, true);
});

test('disconnect preserves ownership but reconnect needs explicit Start and neutral release', () => {
  const events = []; const joins = [];
  const r = router({ onDisconnect: (player, info) => events.push([player, info.reason]), onJoin: player => joins.push(player) });
  const a = pad(0); joined(a, r); a.axes[1] = -1; press(a, 7);
  assert.equal(r.poll([a])[0].forward, 1);
  blank(r.poll([])[0]); blank(r.poll([])[0]); assert.equal(events.length, 1);
  assert.equal(r.snapshot().slots[0].kind, 'gamepad');
  blank(r.poll([a])[0]); assert.equal(r.snapshot().slots[0].needsConfirmation, true);
  press(a, 9); blank(r.poll([a])[0]); assert.equal(joins.length, 2);
  press(a, 9, false); blank(r.poll([a])[0]); // Movement and fire are still held.
  a.axes[1] = 0; press(a, 7, false); blank(r.poll([a])[0]);
  a.axes[1] = -1; assert.equal(r.poll([a])[0].forward, 1);
});

test('index reuse with a different device cannot inherit gameplay ownership', () => {
  const r = router(); const a = pad(0, 'old'); joined(a, r);
  const replacement = pad(0, 'replacement'); replacement.axes[0] = 1; press(replacement, 0);
  blank(r.poll([replacement])[0]);
  assert.equal(r.snapshot().slots[0].id, 'old');
  assert.equal(r.snapshot().slots[0].needsConfirmation, true);
  press(replacement, 9); blank(r.poll([replacement])[0]);
  assert.equal(r.snapshot().slots[0].id, 'replacement');
  assert.equal(r.snapshot().slots[0].neutralReady, false);
});

test('explicit disconnect lifecycle handles identical ids and indexes between polls', () => {
  const r = router(); const a = pad(0, 'identical Xbox model'); joined(a, r);
  r.handleGamepadDisconnected(a);
  r.handleGamepadConnected(a);
  a.axes[0] = 1;
  blank(r.poll([a])[0]); assert.equal(r.snapshot().slots[0].needsConfirmation, true);
  press(a, 9); blank(r.poll([a])[0]);
  assert.equal(r.snapshot().slots[0].needsConfirmation, false);
});

test('inactive polls suppress actions yet still detect disconnection and rejoin', () => {
  const r = router(); const a = pad(0); joined(a, r);
  press(a, 3); r.poll([a], { active: false }).forEach(blank);
  r.poll([], { active: false });
  press(a, 9); r.poll([a], { active: false }).forEach(blank);
  assert.equal(r.snapshot().slots[0].needsConfirmation, false);
  press(a, 9, false); press(a, 3, false); r.poll([a]);
  press(a, 3); assert.deepEqual(r.poll([a])[0].actions, ['morph']);
  r.assignKeyboard(0); r.keyDown('KeyW'); r.poll([], { active: false }); r.poll([]).forEach(blank);
});

test('nonstandard controllers never autojoin and explicit assignment is labeled honestly', () => {
  const r = router(); const unusual = pad(0, 'generic device', '');
  press(unusual, 9); r.poll([unusual]);
  assert.equal(r.snapshot().slots[0].kind, 'keyboard');
  assert.equal(r.assignGamepad(0, 0, [unusual]).ok, true);
  assert.equal(r.snapshot().slots[0].requiresCustomBindings, true);
  assert.equal(r.snapshot().gamepads[0].standard, false);
});

test('remaps swap conflicts, remain per player, and reserve Start for recovery', () => {
  const r = router();
  assert.equal(r.remapButton(1, 'morph', 7).ok, true);
  const maps = r.snapshot().bindings.buttons;
  assert.equal(maps[1].morph, 7); assert.equal(maps[1].fire, 3); assert.equal(maps[0].fire, 7);
  assert.equal(r.remapButton(1, 'fire', 9).ok, false);
  assert.equal(r.remapKey(1, 'fire', 'KeyW').ok, true);
  const keyboard = r.snapshot().bindings.keys;
  assert.equal(keyboard[1].fire, 'KeyW'); assert.equal(keyboard[1].forward, 'Space');
  assert.equal(keyboard[0].forward, 'KeyW');
  assert.equal(r.remapKey(0, 'morph', 'Escape').ok, false);
  r.assignKeyboard(1); assert.equal(r.keyDown('KeyW').action, 'fire');
  r.keyUp('KeyW'); r.keyDown('Space'); assert.equal(r.poll([])[1].forward, 1);
  r.reset(1); assert.equal(r.snapshot().bindings.keys[1].forward, 'KeyW');
});

test('connected-device remapping cannot select a button that the device lacks', () => {
  const r = router(); const a = pad(0); joined(a, r);
  assert.equal(r.remapButton(0, 'fire', 31).ok, false);
  assert.equal(r.snapshot().bindings.buttons[0].fire, 7);
  assert.equal(r.remapButton(0, 'fire', 6).ok, true);
});

test('remapping a former alias does not execute both commands', () => {
  const r = router();
  r.remapKey(0, 'fire', 'ArrowUp');
  assert.equal(r.getKeyAction(0, 'ArrowUp'), 'fire');
  assert.equal(r.keyDown('ArrowUp').action, 'fire');
  assert.equal(r.poll([])[0].forward, 0);
});

test('settings persist with validation and a denied or corrupt store remains usable', () => {
  const values = new Map();
  const storage = { getItem: key => values.get(key) || null, setItem: (key, value) => values.set(key, value) };
  const first = router({ storage }); first.remapKey(1, 'sonar', 'KeyG'); first.remapButton(0, 'morph', 6);
  const restored = router({ storage });
  assert.equal(restored.snapshot().bindings.keys[1].sonar, 'KeyG'); assert.equal(restored.snapshot().bindings.buttons[0].morph, 6);
  const stored = JSON.parse(values.get(Input.STORAGE_KEY)); stored.buttons[0].fire = 9;
  values.set(Input.STORAGE_KEY, JSON.stringify(stored));
  assert.equal(router({ storage }).snapshot().bindings.buttons[0].fire, 7);
  values.set(Input.STORAGE_KEY, '{broken'); assert.equal(router({ storage }).snapshot().bindings.keys[1].sonar, 'KeyF');
  const denied = router({ storage: { getItem() { throw Error('denied'); }, setItem() { throw Error('denied'); } } });
  assert.equal(denied.remapKey(0, 'fire', 'KeyG').ok, true);
  assert.equal(denied.snapshot().storage.persistent, false);
  assert.equal(denied.keyDown('KeyG').action, 'fire');
});

test('actual Gamepad API seam handles sparse pads and unavailable access safely', () => {
  const a = pad(3); let current = [null, null, null, a];
  const r = router({ getGamepads: () => current });
  press(a, 9); r.poll(); assert.equal(r.snapshot().slots[0].index, 3);
  press(a, 9, false); r.poll(); a.axes[1] = -1; assert.equal(r.poll()[0].forward, 1);
  current = []; r.poll(); assert.equal(r.snapshot().slots[0].needsConfirmation, true);
  const blocked = router({ getGamepads() { throw Error('permission denied'); } });
  blocked.poll().forEach(blank); assert.match(blocked.snapshot().lastError, /unavailable/);
});

test('snapshot mutations cannot change live mappings and release clears held input', () => {
  const r = router(); const state = r.snapshot(); state.bindings.keys[0].morph = 'KeyZ';
  assert.equal(r.getKeyAction(0, 'KeyQ'), 'morph');
  r.keyDown('Space'); r.release(0); r.poll([]).forEach(blank);
  assert.equal(r.keyDown('KeyW').handled, false);
  assert.equal(r.assignKeyboard(8).ok, false);
  assert.equal(r.snapshot().slots.every(slot => slot.kind === 'none'), true);
});
