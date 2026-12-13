/* Dead Ringer: Hadal // Trench — two-player local input ownership. */
(function (root, factory) {
  const api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.DeadRingerInput = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (root) {
  'use strict';

  const ACTIONS = Object.freeze(['fire', 'morph', 'anchor', 'melee', 'clone', 'sonar', 'dash', 'reload']);
  const COMMANDS = Object.freeze(['forward', 'backward', 'left', 'right', 'turnLeft', 'turnRight', ...ACTIONS]);
  const STORAGE_KEY = 'dead_ringer_hadal_input_v1';
  const DEFAULT_BUTTONS = Object.freeze({ fire: 7, morph: 3, anchor: 12, melee: 1, clone: 5, sonar: 4, dash: 0, reload: 2 });
  const DEFAULT_KEYS = Object.freeze({ forward: 'KeyW', backward: 'KeyS', left: 'KeyA', right: 'KeyD',
    turnLeft: 'ArrowLeft', turnRight: 'ArrowRight', fire: 'Space', morph: 'KeyQ', anchor: 'KeyL',
    melee: 'KeyV', clone: 'KeyE', sonar: 'KeyF', dash: 'ShiftLeft', reload: 'KeyR' });
  const validPlayer = player => player === 0 || player === 1;
  const validButton = index => Number.isInteger(index) && index >= 0 && index < 32 && index !== 9;
  const validCode = code => typeof code === 'string' && /^(Key[A-Z]|Digit[0-9]|Arrow(Up|Down|Left|Right)|Space|Shift(Left|Right)|Bracket(Left|Right)|Semicolon|Quote|Comma|Period|Slash|Backslash|Minus|Equal|Backquote|Numpad[0-9]|Numpad(Add|Subtract|Multiply|Divide|Decimal))$/.test(code);
  const copy = object => JSON.parse(JSON.stringify(object));
  const emptyInput = () => ({ strafe: 0, forward: 0, turn: 0, actions: [] });
  const down = button => typeof button === 'number' ? button > .5 : !!button && (button.pressed === true || Number.isFinite(button.value) && button.value > .5);
  const axis = value => Number.isFinite(value) ? Math.max(-1, Math.min(1, value)) : 0;

  function validMap(map, names, validate) {
    return !!map && typeof map === 'object' && !Array.isArray(map) && Object.keys(map).length === names.length &&
      names.every(name => Object.prototype.hasOwnProperty.call(map, name) && validate(map[name])) &&
      new Set(names.map(name => map[name])).size === names.length;
  }

  function create(options) {
    options = options || {};
    let storage = null;
    try { storage = Object.prototype.hasOwnProperty.call(options, 'storage') ? options.storage : root.localStorage; } catch (_) {}
    let persistent = !!storage;
    let buttons = [{ ...DEFAULT_BUTTONS }, { ...DEFAULT_BUTTONS }];
    let keys = [{ ...DEFAULT_KEYS }, { ...DEFAULT_KEYS }];
    let deadzone = .18;
    let lastError = null;
    let defaultKeyboard = true;
    let keyboardOwner = 0;
    const heldKeys = new Set();
    const records = new Map();
    let available = new Map();
    const slots = [makeSlot(0, 'keyboard'), makeSlot(1, 'none')];
    const eventTarget = Object.prototype.hasOwnProperty.call(options, 'eventTarget') ? options.eventTarget : root;

    function makeSlot(player, kind) {
      return { player, kind, index: null, id: null, mapping: null, connected: kind === 'keyboard',
        needsConfirmation: false, neutralReady: kind === 'keyboard', requiresCustomBindings: false, previousButtons: [] };
    }

    try {
      const raw = storage && storage.getItem(STORAGE_KEY);
      if (raw) {
        const saved = JSON.parse(raw);
        if (saved && saved.schema_version === 1 && Array.isArray(saved.buttons) && saved.buttons.length === 2 &&
            saved.buttons.every(map => validMap(map, ACTIONS, validButton)) && Array.isArray(saved.keys) && saved.keys.length === 2 &&
            saved.keys.every(map => validMap(map, COMMANDS, validCode)) && Number.isFinite(saved.deadzone) && saved.deadzone >= .05 && saved.deadzone <= .4) {
          buttons = saved.buttons.map(map => ({ ...map }));
          keys = saved.keys.map(map => ({ ...map }));
          deadzone = saved.deadzone;
        }
      }
    } catch (_) { persistent = false; }

    function snapshot() {
      return {
        keyboardOwner,
        slots: slots.map(slot => {
          const { previousButtons, ...publicSlot } = slot;
          return { ...publicSlot };
        }),
        gamepads: Array.from(available.values()).map(pad => ({ index: pad.index, id: pad.id, mapping: pad.mapping,
          standard: pad.mapping === 'standard', connected: true,
          assignedPlayer: slots.find(slot => slot.kind === 'gamepad' && slot.index === pad.index && slot.id === pad.id)?.player ?? null })),
        bindings: { buttons: copy(buttons), keys: copy(keys), deadzone },
        lastError,
        storage: { persistent },
      };
    }
    function changed() { if (typeof options.onChange === 'function') options.onChange(snapshot()); }
    function fail(error) { lastError = error; changed(); return { ok: false, error }; }
    function success() { lastError = null; changed(); return { ok: true }; }
    function persist() {
      if (!storage) { persistent = false; return; }
      try { storage.setItem(STORAGE_KEY, JSON.stringify({ schema_version: 1, buttons, keys, deadzone })); persistent = true; }
      catch (_) { persistent = false; }
    }
    function clear() {
      heldKeys.clear();
      for (const slot of slots) if (slot.kind === 'gamepad') { slot.neutralReady = false; slot.previousButtons = []; }
    }
    function readPads() {
      try {
        return typeof options.getGamepads === 'function' ? options.getGamepads() :
          typeof root.navigator?.getGamepads === 'function' ? root.navigator.getGamepads() : [];
      } catch (_) {
        lastError = 'Controller access is unavailable. Use keyboard or allow controller access in the browser.';
        return [];
      }
    }
    function normalizePads(pads) {
      const next = new Map();
      let list;
      try { list = Array.from(pads || []); } catch (_) { return next; }
      for (const pad of list) {
        if (!pad || pad.connected === false || !Number.isInteger(pad.index) || pad.index < 0) continue;
        try {
          next.set(pad.index, { index: pad.index, id: String(pad.id || '').slice(0, 256), mapping: String(pad.mapping || ''),
            buttons: Array.from(pad.buttons || []).slice(0, 32).map(down), axes: Array.from(pad.axes || []).slice(0, 16).map(axis) });
        } catch (_) {}
      }
      return next;
    }
    function markDisconnected(slot, reason) {
      const first = slot.connected || !slot.needsConfirmation;
      slot.connected = false;
      slot.needsConfirmation = true;
      slot.neutralReady = false;
      slot.previousButtons = [];
      if (first && typeof options.onDisconnect === 'function') options.onDisconnect(slot.player, { index: slot.index, id: slot.id, reason });
      return first;
    }
    function observe(pads) {
      const next = normalizePads(pads);
      let didChange = false;
      for (const slot of slots) {
        if (slot.kind !== 'gamepad') continue;
        const pad = next.get(slot.index);
        if (!pad || pad.id !== slot.id || pad.mapping !== slot.mapping) {
          didChange = markDisconnected(slot, pad ? 'device-replaced' : 'disconnected') || didChange;
        } else if (!slot.connected) {
          // Physical presence is restored, but Menu/Start or explicit reassignment
          // still has to confirm ownership before any gameplay is allowed.
          slot.connected = true;
          didChange = true;
        }
      }
      for (const [index, record] of records) {
        const pad = next.get(index);
        if (!pad || pad.id !== record.id || pad.mapping !== record.mapping) records.delete(index);
      }
      for (const [index, pad] of next) {
        if (!records.has(index)) records.set(index, { id: pad.id, mapping: pad.mapping, startDown: false });
      }
      if (next.size !== available.size || Array.from(next.values()).some(pad => {
        const previous = available.get(pad.index);
        return !previous || previous.id !== pad.id || previous.mapping !== pad.mapping;
      })) didChange = true;
      available = next;
      if (didChange) changed();
    }

    function assignKeyboard(player) {
      if (!validPlayer(player)) return fail('Choose player 1 or player 2.');
      defaultKeyboard = false;
      clear();
      if (keyboardOwner !== null && keyboardOwner !== player) slots[keyboardOwner] = makeSlot(keyboardOwner, 'none');
      keyboardOwner = player;
      slots[player] = makeSlot(player, 'keyboard');
      success();
      if (typeof options.onJoin === 'function') options.onJoin(player, { source: 'keyboard', reason: 'keyboard-assigned' });
      return { ok: true };
    }
    function assignPad(player, pad, reason) {
      const occupied = slots.find(slot => slot.player !== player && slot.kind === 'gamepad' && slot.index === pad.index && slot.id === pad.id);
      if (occupied) return fail(`This controller already belongs to player ${occupied.player + 1}.`);
      defaultKeyboard = false;
      if (keyboardOwner === player) { keyboardOwner = null; heldKeys.clear(); }
      slots[player] = { ...makeSlot(player, 'gamepad'), index: pad.index, id: pad.id, mapping: pad.mapping,
        connected: true, needsConfirmation: false, neutralReady: false, requiresCustomBindings: pad.mapping !== 'standard' };
      success();
      if (typeof options.onJoin === 'function') options.onJoin(player, { source: 'gamepad', index: pad.index, id: pad.id,
        mapping: pad.mapping, reason, requiresCustomBindings: pad.mapping !== 'standard' });
      return { ok: true };
    }
    function assignGamepad(player, index, pads) {
      if (!validPlayer(player)) return fail('Choose player 1 or player 2.');
      observe(pads === undefined ? readPads() : pads);
      const pad = available.get(index);
      if (!pad) return fail('That controller is not connected. Press a controller button and try again.');
      return assignPad(player, pad, 'manual-assignment');
    }
    function release(player) {
      if (!validPlayer(player)) return fail('Choose player 1 or player 2.');
      defaultKeyboard = false;
      if (keyboardOwner === player) { keyboardOwner = null; heldKeys.clear(); }
      slots[player] = makeSlot(player, 'none');
      return success();
    }
    function handleGamepadDisconnected(padOrIndex) {
      const index = typeof padOrIndex === 'number' ? padOrIndex : padOrIndex?.index;
      const id = typeof padOrIndex === 'object' && padOrIndex ? String(padOrIndex.id || '') : null;
      for (const slot of slots) if (slot.kind === 'gamepad' && slot.index === index && (id === null || slot.id === id)) markDisconnected(slot, 'disconnect-event');
      records.delete(index);
      available.delete(index);
      changed();
    }
    function handleGamepadConnected(pad) {
      if (!pad || !Number.isInteger(pad.index)) return;
      // An actual connection event is a new connection generation, even when
      // two identical controllers reuse the same index and model string.
      for (const slot of slots) if (slot.kind === 'gamepad' && slot.index === pad.index && slot.connected) markDisconnected(slot, 'new-connection');
      records.delete(pad.index);
      changed();
    }
    const connectedListener = event => handleGamepadConnected(event.gamepad);
    const disconnectedListener = event => handleGamepadDisconnected(event.gamepad);
    if (typeof eventTarget?.addEventListener === 'function') {
      eventTarget.addEventListener('gamepadconnected', connectedListener);
      eventTarget.addEventListener('gamepaddisconnected', disconnectedListener);
    }

    function getKeyAction(player, code) {
      if (!validPlayer(player)) return null;
      const bindings = keys[player];
      for (const command of COMMANDS) if (bindings[command] === code) return command;
      if (code === 'ArrowUp' && bindings.forward === 'KeyW') return 'forward';
      if (code === 'ArrowDown' && bindings.backward === 'KeyS') return 'backward';
      if (code === 'ShiftRight' && bindings.dash === 'ShiftLeft') return 'dash';
      return null;
    }
    function keyDown(code, event) {
      if (keyboardOwner === null) return { handled: false, player: null, action: null };
      const command = getKeyAction(keyboardOwner, code);
      if (!command) return { handled: false, player: keyboardOwner, action: null };
      const wasHeld = heldKeys.has(code);
      heldKeys.add(code);
      const action = ACTIONS.includes(command) && (!wasHeld || command === 'fire' && event?.repeat) ? command : null;
      return { handled: true, player: keyboardOwner, action };
    }
    function keyUp(code) {
      const wasHeld = heldKeys.delete(code);
      return { handled: wasHeld || keyboardOwner !== null && !!getKeyAction(keyboardOwner, code), player: keyboardOwner, action: null };
    }
    function remapButton(player, actionName, index) {
      if (!validPlayer(player) || !ACTIONS.includes(actionName) || !validButton(index)) return fail('Choose an action and controller button 0–31. Menu/Start (9) is reserved for joining.');
      const slot = slots[player];
      const device = slot.kind === 'gamepad' && available.get(slot.index);
      if (device && device.id === slot.id && index >= device.buttons.length) return fail('That button is not present on the assigned controller.');
      const map = buttons[player];
      const previous = map[actionName];
      const conflict = ACTIONS.find(name => name !== actionName && map[name] === index);
      if (conflict) map[conflict] = previous;
      map[actionName] = index;
      clear(); persist();
      return success();
    }
    function remapKey(player, actionName, code) {
      if (!validPlayer(player) || !COMMANDS.includes(actionName) || !validCode(code)) return fail('Choose a supported movement/action key. Escape, Tab and browser shortcut keys are reserved.');
      const map = keys[player];
      const previous = map[actionName];
      const conflict = COMMANDS.find(name => name !== actionName && map[name] === code);
      if (conflict) map[conflict] = previous;
      map[actionName] = code;
      clear(); persist();
      return success();
    }
    function reset(player) {
      if (player !== undefined && !validPlayer(player)) return fail('Choose player 1 or player 2.');
      for (const index of player === undefined ? [0, 1] : [player]) { buttons[index] = { ...DEFAULT_BUTTONS }; keys[index] = { ...DEFAULT_KEYS }; }
      if (player === undefined) deadzone = .18;
      clear(); persist();
      return success();
    }
    function setDeadzone(value) {
      if (!Number.isFinite(value) || value < .05 || value > .4) return fail('Controller deadzone must be between 0.05 and 0.40.');
      deadzone = value;
      clear(); persist();
      return success();
    }
    function signedAxis(value) {
      const magnitude = Math.abs(value);
      return magnitude <= deadzone ? 0 : Math.sign(value) * (magnitude - deadzone) / (1 - deadzone);
    }
    function neutral(pad) {
      return !pad.buttons.some(Boolean) && Math.hypot(pad.axes[0] || 0, pad.axes[1] || 0) <= deadzone &&
        !pad.axes.slice(2).some(value => Math.abs(value) > deadzone);
    }
    function handleStart(pad) {
      const owner = slots.find(slot => slot.kind === 'gamepad' && slot.index === pad.index && slot.id === pad.id);
      if (owner) {
        if (owner.needsConfirmation) return assignPad(owner.player, pad, 'rejoin-confirmed');
        if (typeof options.onMenu === 'function') options.onMenu(owner.player);
        return;
      }
      if (pad.mapping !== 'standard') return;
      const pending = slots.filter(slot => slot.kind === 'gamepad' && slot.needsConfirmation);
      const reserved = pending.find(slot => slot.index === pad.index && slot.id === pad.id) ||
        pending.find(slot => slot.id === pad.id) || pending[0];
      if (reserved) return assignPad(reserved.player, pad, 'rejoin-confirmed');
      if (defaultKeyboard && keyboardOwner === 0 && slots[1].kind === 'none') return assignPad(0, pad, 'controller-join');
      const free = slots.find(slot => slot.kind === 'none');
      if (free) return assignPad(free.player, pad, 'controller-join');
      fail('Both player slots already have controls. Release or change a player input first.');
    }
    function poll(pads, state) {
      state = state || {};
      const active = state.active !== false;
      observe(pads === undefined ? readPads() : pads);
      for (const pad of available.values()) {
        const record = records.get(pad.index);
        const pressed = !!pad.buttons[9];
        if (pressed && !record.startDown) handleStart(pad);
        record.startDown = pressed;
      }
      const output = [emptyInput(), emptyInput()];
      if (!active) { clear(); return output; }
      if (keyboardOwner !== null) {
        const commands = new Set(Array.from(heldKeys, code => getKeyAction(keyboardOwner, code)));
        const input = output[keyboardOwner];
        input.strafe = Number(commands.has('right')) - Number(commands.has('left'));
        input.forward = Number(commands.has('forward')) - Number(commands.has('backward'));
        input.turn = Number(commands.has('turnLeft')) - Number(commands.has('turnRight'));
        if (commands.has('fire')) input.actions.push('fire');
      }
      for (const slot of slots) {
        if (slot.kind !== 'gamepad' || !slot.connected || slot.needsConfirmation) continue;
        const pad = available.get(slot.index);
        if (!pad || pad.id !== slot.id) continue;
        if (!slot.neutralReady) {
          if (neutral(pad)) { slot.neutralReady = true; slot.previousButtons = pad.buttons.slice(); changed(); }
          continue;
        }
        const input = output[slot.player];
        const x = pad.axes[0] || 0, y = pad.axes[1] || 0;
        const length = Math.hypot(x, y);
        if (length > deadzone) {
          const strength = (Math.min(1, length) - deadzone) / (1 - deadzone);
          input.strafe = x / length * strength || 0;
          input.forward = -y / length * strength || 0;
        }
        input.turn = -signedAxis(pad.axes[2] || 0) || 0;
        for (const name of ACTIONS) {
          const index = buttons[slot.player][name];
          if (pad.buttons[index] && (name === 'fire' || !slot.previousButtons[index])) input.actions.push(name);
        }
        slot.previousButtons = pad.buttons.slice();
      }
      return output;
    }
    function destroy() {
      clear();
      if (typeof eventTarget?.removeEventListener === 'function') {
        eventTarget.removeEventListener('gamepadconnected', connectedListener);
        eventTarget.removeEventListener('gamepaddisconnected', disconnectedListener);
      }
    }
    return { poll, keyDown, keyUp, getKeyAction, assignKeyboard, assignGamepad, release, clear, reset, resetBindings: reset,
      remapButton, remapKey, setDeadzone, snapshot, handleGamepadConnected, handleGamepadDisconnected, destroy };
  }

  return Object.freeze({ create, ACTIONS, COMMANDS, DEFAULT_BUTTONS, DEFAULT_KEYS, STORAGE_KEY });
});
