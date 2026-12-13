#!/usr/bin/env node
'use strict';

// Acceptance tests of the approved Abyssal Hunters browser game. These execute
// the actual production scene. Boundary fixtures are explicitly named below.
// Real-device, native-engine and physical-controller certification are separate.
const assert = require('node:assert/strict');
const { createHarness, advance, click, blurControl, pressKey, idle, actors, world,
  fixture, save, touchHold, closeEnough, sha, SOLO_SAVE } = require('./browser-together.cjs');

async function quietFixture(page, extra) {
  await fixture(page, extra => {
    rivalBots.forEach((bot, i) => {
      Object.assign(bot, { x: 24 - i * 3, z: -27, hp: 100, alive: true,
        mode: 'stagger', staggerCd: 30, exposedTimer: 0, attackCd: 10 });
    });
    Object.assign(game, { x: 0, z: 10, yaw: 0, shield: 60, hp: 100, noiseTimer: 0,
      bracing: false, invuln: 0, failed: false, kills: 0, objectiveDone: false });
    if (extra) for (const [key, value] of Object.entries(extra)) game[key] = value;
  }, extra);
}
async function assertCurrentMatchesSave(page, payload) {
  const actual = await page.evaluate(expected => ({
    players: players.slice(0, expected.players.length).map((player, i) => Object.fromEntries(Object.keys(expected.players[i]).map(key => [key, player.state[key]]))),
    world: Object.fromEntries(Object.keys(expected.world).map(key => [key, game[key]])),
    bots: rivalBots.map((bot, i) => Object.fromEntries(Object.keys(expected.bots[i]).map(key => [key, bot[key]]))),
    decoys: decoys.map(beacon => Object.fromEntries(['owner', 'x', 'z', 'ttl'].map(key => [key, beacon[key]]))),
  }), payload);
  for (const field of ['players', 'world', 'bots', 'decoys']) assert.deepEqual(actual[field], payload[field], `${field} restore exactly`);
}

async function runHunters() {
  const h = createHarness('hunters');
  const uiMethod = 'Real Chromium/WebGL, public keyboard/pointer UI, controlled browser clock, read-only assertions.';
  const fixtureMethod = `${uiMethod} Explicit actor/bot/world boundary fixtures while the reference tab is paused.`;
  await h.execute(async () => {
    await h.scenario('Hunter station loads actual visible operator predator rigs and the relay objective', uiMethod, async page => {
      const actual = await page.evaluate(() => {
        const gl = renderer.getContext(), extension = gl.getExtension('WEBGL_debug_renderer_info');
        const inScene = object => { for (let node = object; node; node = node.parent) if (node === scene) return true; return false; };
        return { title: document.title, revision: THREE.REVISION, renderCalls: renderer.info.render.calls,
          triangles: renderer.info.render.triangles,
          renderer: extension ? gl.getParameter(extension.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER),
          predators: rivalBots.map(bot => ({ alive: bot.alive, visible: bot.group.visible, inScene: bot.group.parent === scene,
            children: bot.group.children.length, mode: bot.mode, hasDisguise: 'isDisguised' in bot })),
          operator: { inScene: players[0].group.parent === scene, visible: players[0].group.visible, meshes: players[0].operator.children.length },
          noPropPlayer: !('propId' in game) && !('isDisguised' in game) && !('isLocked' in game),
          relayVisible: world.powerCell.visible && inScene(world.powerCell),
          extractionVisible: world.extractionRing.visible && inScene(world.extractionRing),
          colliders: world.colliders.length, cellCarrier: game.cellCarrier, cellRecovered: game.cellRecovered,
          initialStages: Object.keys(sliceLedger).filter(key => sliceLedger[key]) };
      });
      assert.match(actual.title, /DEAD RINGER.*HADAL/i); assert.equal(actual.revision, '128');
      assert.ok(actual.renderCalls > 0 && actual.triangles > 0 && actual.colliders > 0);
      assert.equal(actual.predators.length, 4);
      assert.equal(actual.predators.every(bot => bot.alive && bot.visible && bot.inScene && bot.children > 0 && !bot.hasDisguise), true);
      assert.equal(actual.operator.inScene && actual.operator.visible && actual.operator.meshes > 0 && actual.noPropPlayer, true);
      assert.equal(actual.relayVisible && actual.extractionVisible, true);
      assert.equal(actual.cellCarrier, -1); assert.equal(actual.cellRecovered, false);
      assert.deepEqual(actual.initialStages, ['START_GAME', 'ENTER_LEVEL']);
      await h.screenshot(page, 'hunters-initial-scene.png', 'Actual owner-approved redesign in Chromium/SwiftShader; no generated runtime imagery.');
      return actual;
    }, { keepPreset: true });
    await h.scenario('Keyboard movement pointer aim and the follow camera respond in the real scene', uiMethod, async page => {
      const before = (await actors(page))[0]; await blurControl(page);
      await page.keyboard.down('w'); const elapsed = await advance(page, 400); await page.keyboard.up('w'); await advance(page, 32);
      const after = (await actors(page))[0]; closeEnough(before.z - after.z, 7.5 * elapsed, 'Unburdened forward speed', 0.05);
      const canvas = await page.locator('#three-canvas').boundingBox(), x = canvas.x + canvas.width * 0.5, y = canvas.y + canvas.height * 0.6;
      await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + 40, y, { steps: 4 }); await page.mouse.up(); await advance(page, 32);
      const aimed = (await actors(page))[0]; assert.ok(Math.abs(aimed.yaw - after.yaw) > 0.1);
      const camera = await page.evaluate(() => ({ x: players[0].camera.position.x, z: players[0].camera.position.z }));
      assert.ok(Math.hypot(camera.x - aimed.x, camera.z - aimed.z) > 5, 'Actual third-person camera follows the actor');
      return { before, after, aimed, camera, elapsed };
    });
    await h.scenario('Harpoon hits normal and exposed weak points consumes ammo and reloads', fixtureMethod, async page => {
      await quietFixture(page); await fixture(page, () => {
        Object.assign(rivalBots[0], { x: 0, z: 2, hp: 100, mode: 'stagger', staggerCd: 30, exposedTimer: 0 });
      });
      const before = (await actors(page))[0]; await pressKey(page, 'Space');
      assert.equal(await page.evaluate(() => rivalBots[0].hp), 76, 'Normal harpoon hit deals 24 damage');
      assert.equal((await actors(page))[0].ammo, before.ammo - 1);
      await advance(page, 200); await pressKey(page, 'Space');
      assert.equal(await page.evaluate(() => rivalBots[0].hp), 52, 'A second ordinary hit remains 24 damage without automatic exposure');
      await pressKey(page, 'f'); await advance(page, 200); await pressKey(page, 'Space');
      assert.equal(await page.evaluate(() => rivalBots[0].hp), 16, 'Sonar-exposed harpoon hit deals 36 damage');
      await pressKey(page, 'r'); assert.ok((await actors(page))[0].reloadCd > 0);
      await advance(page, 1400); const loaded = (await actors(page))[0]; assert.equal(loaded.ammo, loaded.magMax); assert.equal(loaded.reloadCd, 0);
      return { consecutiveNormalDamage: [24, 24], exposedDamage: 36, magazine: loaded.magMax };
    });
    await h.scenario('Blade strikes a close frontal predator quietly and leaves a rear predator unharmed', fixtureMethod, async page => {
      await quietFixture(page); await fixture(page, () => {
        Object.assign(rivalBots[0], { x: 0, z: 8, hp: 100, exposedTimer: 0 });
        Object.assign(rivalBots[1], { x: 0, z: 12, hp: 100, exposedTimer: 0 });
      });
      await pressKey(page, 'v'); const actual = await page.evaluate(() => ({ front: rivalBots[0].hp, rear: rivalBots[1].hp, noise: game.noiseTimer, cooldown: game.meleeCd }));
      assert.equal(actual.front, 55); assert.equal(actual.rear, 100); assert.equal(actual.noise, 0); assert.ok(actual.cooldown > 0);
      return actual;
    });
    await h.scenario('Pressure Surge consumes pressure staggers frontal threats and respects its cooldown', fixtureMethod, async page => {
      await quietFixture(page, { noiseTimer: 10 }); await fixture(page, () => {
        Object.assign(rivalBots[0], { x: 0, z: 6, hp: 100, exposedTimer: 0 });
        Object.assign(rivalBots[1], { x: 0, z: 14, hp: 100, exposedTimer: 0 });
      });
      const before = (await actors(page))[0]; await pressKey(page, 'q'); const after = (await actors(page))[0];
      closeEnough(after.shield, before.shield - 20, 'Surge spends 20 pressure', 0.000001); assert.ok(after.surgeCd > 5.8);
      const threats = await page.evaluate(() => rivalBots.slice(0, 2).map(b => ({ hp: b.hp, staggerCd: b.staggerCd, exposedTimer: b.exposedTimer, mode: b.mode })));
      assert.equal(threats[0].hp, 88); assert.equal(threats[0].mode, 'stagger'); assert.ok(threats[0].staggerCd > 1.3 && threats[0].exposedTimer > 3.3);
      assert.equal(threats[1].hp, 100); assert.equal(threats[1].exposedTimer, 0);
      await pressKey(page, 'q'); assert.equal((await actors(page))[0].shield, after.shield, 'Cooldown prevents a second spend');
      assert.equal(await page.evaluate(() => sliceLedger.USE_PRIMARY_MECHANIC), true);
      return { before, after, threats };
    });
    await h.scenario('Brace reduces frontal damage drains pressure and releases on movement', `${fixtureMethod} Deterministic damage enters the production hurtActor function with labelled front/rear source coordinates.`, async page => {
      await quietFixture(page, { noiseTimer: 10 }); await pressKey(page, 'l'); assert.equal((await actors(page))[0].bracing, true);
      const damage = await page.evaluate(() => {
        const frontBefore = game.shield; game.invuln = 0; hurtActor(players[0], 24, { x: game.x, z: game.z - 5 }); const frontAfter = game.shield;
        game.invuln = 0; const rearBefore = game.shield; hurtActor(players[0], 24, { x: game.x, z: game.z + 5 });
        return { front: frontBefore - frontAfter, rear: rearBefore - game.shield };
      });
      assert.equal(damage.front, 6); assert.equal(damage.rear, 24);
      const before = (await actors(page))[0]; const elapsed = await advance(page, 400); const after = (await actors(page))[0];
      closeEnough(before.shield - after.shield, elapsed * 6, 'Brace pressure drain', 0.02);
      await page.keyboard.down('w'); await advance(page, 160); await page.keyboard.up('w'); await advance(page, 32);
      assert.equal((await actors(page))[0].bracing, false); return { damage, drainSeconds: elapsed };
    });
    await h.scenario('Echo Beacons are owned runtime objects that lure predators and expire', `${fixtureMethod} A short remaining TTL fixture verifies expiry without waiting twelve seconds.`, async page => {
      await quietFixture(page); await fixture(page, () => { Object.assign(rivalBots[0], { x: 8, z: 3, mode: 'patrol', staggerCd: 0, attackCd: 10 }); });
      await pressKey(page, 'e'); await advance(page, 64);
      const actual = await page.evaluate(() => ({ beacons: decoys.map(d => ({ owner: d.owner, x: d.x, z: d.z, ttl: d.ttl, inScene: d.mesh.parent === scene })),
        predator: { mode: rivalBots[0].mode, targetX: rivalBots[0].targetX, targetZ: rivalBots[0].targetZ }, cooldown: game.decoyCd }));
      assert.equal(actual.beacons.length, 1); assert.equal(actual.beacons[0].owner, 0); assert.equal(actual.beacons[0].inScene, true);
      assert.ok(actual.beacons[0].ttl > 11 && actual.beacons[0].ttl <= 12 && actual.cooldown > 8);
      assert.equal(actual.predator.mode, 'investigate'); closeEnough(actual.predator.targetX, actual.beacons[0].x, 'Lure target x'); closeEnough(actual.predator.targetZ, actual.beacons[0].z, 'Lure target z');
      await pressKey(page, 'e'); assert.equal(await page.evaluate(() => decoys.length), 1, 'Cooldown prevents duplicate beacons');
      await fixture(page, () => { decoys[0].ttl = 0.1; }); await advance(page, 160);
      assert.equal(await page.evaluate(() => decoys.length), 0); return actual;
    });
    await h.scenario('Sonar reveals nearby predators creates noise and respects range and cooldown', fixtureMethod, async page => {
      await quietFixture(page, { z: 14 }); await fixture(page, () => {
        Object.assign(rivalBots[0], { x: 0, z: -15, exposedTimer: 0 }); Object.assign(rivalBots[1], { x: -28, z: -29, exposedTimer: 0 });
      });
      await pressKey(page, 'f'); const actual = await page.evaluate(() => ({ near: rivalBots[0].exposedTimer, far: rivalBots[1].exposedTimer,
        noise: game.noiseTimer, cooldown: game.sonarCd, ring: players[0].sonarRing.visible, wave: game.sonarWave }));
      assert.ok(actual.near > 3.8); assert.equal(actual.far, 0); assert.ok(actual.noise > 3.3 && actual.cooldown > 10.8 && actual.wave > 0); assert.equal(actual.ring, true);
      await pressKey(page, 'f'); assert.ok((await actors(page))[0].sonarCd < actual.cooldown, 'Repeated press does not reset the active cooldown');
      return actual;
    });
    await h.scenario('Jet-dash moves the operator but cannot cross an actual station wall', fixtureMethod, async page => {
      await quietFixture(page, { z: 14 }); const before = (await actors(page))[0]; await pressKey(page, 'Shift'); const after = (await actors(page))[0];
      closeEnough(before.z - after.z, 7.8, 'Open-lane dash distance', 0.05); assert.ok(after.dashCd > 4.3);
      const wall = await page.evaluate(() => world.colliders.find(c => Math.abs(c.x) < 27 && c.z + c.d / 2 + 2 < 23 && c.z - c.d / 2 - 2 > -31 && c.d < 8));
      assert.ok(wall, 'Runtime station must expose an interior wall suitable for collision acceptance');
      await fixture(page, wall => { Object.assign(game, { x: wall.x, z: wall.z + wall.d / 2 + 2, yaw: 0, dashCd: 0 }); }, wall);
      await pressKey(page, 'Shift'); const stopped = (await actors(page))[0];
      assert.ok(stopped.z >= wall.z + wall.d / 2 + 0.59, `Dash must stop before the solid footprint: ${JSON.stringify({ wall, stopped })}`);
      return { before, after, wall, stopped };
    });
    await h.scenario('Solid station walls block harpoon damage as well as movement', fixtureMethod, async page => {
      await quietFixture(page); const wall = await page.evaluate(() => world.colliders.find(c => Math.abs(c.x) < 27 && c.z + c.d / 2 + 2 < 23 && c.z - c.d / 2 - 2 > -31 && c.d < 8));
      assert.ok(wall); await fixture(page, wall => {
        Object.assign(game, { x: wall.x, z: wall.z + wall.d / 2 + 2, yaw: 0 });
        Object.assign(rivalBots[0], { x: wall.x, z: wall.z - wall.d / 2 - 2, hp: 100, exposedTimer: 0 });
      }, wall);
      const ammo = (await actors(page))[0].ammo; await pressKey(page, 'Space');
      assert.equal((await actors(page))[0].ammo, ammo - 1); assert.equal(await page.evaluate(() => rivalBots[0].hp), 100, 'Visible wall blocks the shot');
      return { wall };
    });
    await h.scenario('Echo Stalker visibly telegraphs charges damages and recovers through the live update loop', fixtureMethod, async page => {
      await quietFixture(page); await fixture(page, () => { Object.assign(rivalBots[0], { x: 0, z: 5, mode: 'investigate', staggerCd: 0, attackCd: 0, targetX: 0, targetZ: 10, windup: 0 }); });
      const start = (await actors(page))[0], samples = [];
      // Recovery can last only one rendered update before investigation resumes.
      // Observe each controlled frame so the assertion does not miss that state.
      for (let step = 0; step < 115; step++) {
        samples.push(await page.evaluate(() => ({ mode: rivalBots[0].mode, windup: rivalBots[0].windup, z: rivalBots[0].z, hp: game.hp, shield: game.shield })));
        if (samples.some(sample => sample.mode === 'recover')) break;
        await advance(page, 16);
      }
      const modes = [...new Set(samples.map(sample => sample.mode))];
      for (const mode of ['telegraph', 'charge', 'recover']) assert.ok(modes.includes(mode), `Live state sequence includes ${mode}: ${modes}`);
      assert.ok(samples.some(sample => sample.shield < start.shield - 10 || sample.hp < start.hp));
      assert.ok(samples.find(sample => sample.mode === 'telegraph').windup > 0); return { modes, samples };
    });
    await h.scenario('Kills alone do not win and the recovered relay cell completes a three-second extraction', fixtureMethod, async page => {
      await quietFixture(page, { z: -15.1 }); await fixture(page, () => {
        rivalBots.forEach(bot => { bot.hp = 0; bot.alive = false; bot.group.visible = false; });
        Object.assign(game, { kills: 4, cellCarrier: -1, cellX: 0, cellZ: -18, cellRecovered: false, beaconProgress: 0, objectiveDone: false });
      });
      assert.equal((await world(page)).objectiveDone, false, 'Eliminating all threats does not complete the mission');
      assert.equal((await world(page)).cellCarrier, -1); await page.keyboard.down('w'); await advance(page, 160); await page.keyboard.up('w'); await advance(page, 32);
      let current = await world(page); assert.equal(current.cellCarrier, 0); assert.equal(current.cellRecovered, true);
      assert.equal(await page.evaluate(() => sliceLedger.INTERACT), true);
      await fixture(page, () => { Object.assign(game, { x: 0, z: 14, beaconProgress: 0 }); });
      const before = await world(page), elapsed = await advance(page, 2400); current = await world(page);
      closeEnough(current.beaconProgress, before.beaconProgress + elapsed * 100 / 3, 'Extraction rate', 0.05); assert.equal(current.objectiveDone, false);
      await advance(page, 1000); current = await world(page); assert.equal(current.objectiveDone, true); assert.equal(current.beaconProgress, 100);
      assert.equal(await page.evaluate(() => sliceLedger.COMPLETE_OBJECTIVE), true); assert.match(await page.locator('#hud-toast').innerText(), /EXTRACTION COMPLETE/i);
      return { carrier: 0, killsDidNotWin: true, extractionSeconds: 3, finished: current };
    });
    await h.scenario('A downed Solo hunter loses the mission and Restart creates a usable fresh round', `${fixtureMethod} A deterministic lethal production damage call covers the loss boundary.`, async page => {
      await quietFixture(page, { hp: 5, shield: 0 });
      await page.evaluate(() => { game.invuln = 0; hurtActor(players[0], 24, { x: game.x, z: game.z - 1 }); }); await advance(page, 64);
      assert.equal((await actors(page))[0].hp, 0, 'No artificial health floor'); assert.equal((await world(page)).failed, true);
      const ammo = (await actors(page))[0].ammo; await pressKey(page, 'Space'); assert.equal((await actors(page))[0].ammo, ammo, 'Downed hunter cannot fire');
      await click(page, '#btn-restart-slice'); await idle(page); const restarted = (await actors(page))[0];
      assert.equal(restarted.hp, 100); assert.equal((await world(page)).failed, false); assert.equal((await world(page)).cellCarrier, -1);
      await pressKey(page, 'Space'); assert.equal((await actors(page))[0].ammo, restarted.ammo - 1);
    });
    await h.scenario('Hunter Solo snapshot restores actor mission predators and owned beacons exactly', fixtureMethod, async page => {
      await quietFixture(page, { x: 2, z: 11, yaw: 0.2, hp: 83, shield: 29, ammo: 19 });
      await pressKey(page, 'e'); const saved = await save(page, SOLO_SAVE), payload = saved.envelope.payload;
      assert.equal(saved.envelope.schema_version, 1); assert.equal(payload.art, 'ABYSSAL_HUNTERS'); assert.equal(payload.mode, 'SOLO');
      assert.equal(payload.players.length, 1); assert.equal(payload.decoys.length, 1); assert.equal(payload.decoys[0].owner, 0);
      await click(page, '#btn-restart-slice'); await idle(page); assert.notDeepEqual((await actors(page))[0].ammo, payload.players[0].ammo);
      await click(page, '#btn-restore-slice'); await idle(page); await assertCurrentMatchesSave(page, payload);
      assert.equal(await page.evaluate(() => sliceLedger.RESTORE_PROGRESS && sliceLedger.RESTART), true);
      return { schema: 1, key: SOLO_SAVE, digest: saved.envelope.digest };
    });
    await h.scenario('Solo corrupt envelopes and unavailable digest verification leave current state unchanged', `${uiMethod} Corrupt storage data and a rejected crypto.subtle.digest promise are explicit fault fixtures.`, async page => {
      const { envelope } = await save(page, SOLO_SAVE); const before = { actors: await actors(page), world: await world(page) };
      const bad = structuredClone(envelope); bad.payload.players[0].shield = 'bad'; bad.digest = sha(JSON.stringify(bad.payload));
      await page.evaluate(({ key, value }) => localStorage.setItem(key, value), { key: SOLO_SAVE, value: JSON.stringify(bad) });
      await click(page, '#btn-restore-slice'); await idle(page); assert.deepEqual({ actors: await actors(page), world: await world(page) }, before);
      assert.match(await page.locator('#hud-toast').innerText(), /invalid|corrupt/i);
      await page.evaluate(({ key, value }) => {
        localStorage.setItem(key, value); window.__proofNativeDigest = crypto.subtle.digest;
        crypto.subtle.digest = () => Promise.reject(new Error('Intentional digest rejection fixture'));
      }, { key: SOLO_SAVE, value: JSON.stringify(envelope) });
      try {
        await click(page, '#btn-restore-slice'); await idle(page); assert.deepEqual({ actors: await actors(page), world: await world(page) }, before);
        assert.equal(await page.evaluate(() => busy), false); assert.match(await page.locator('#hud-toast').innerText(), /could not verify|unchanged|try.*again/i);
      } finally { await page.evaluate(() => { crypto.subtle.digest = window.__proofNativeDigest; delete window.__proofNativeDigest; }); }
      await click(page, '#btn-restore-slice'); await idle(page); await assertCurrentMatchesSave(page, envelope.payload);
    });
    await h.scenario('Blocked persistent storage reports a session-only save and restores it within the page', `${uiMethod} Storage.setItem intentionally throws; this verifies labelled in-memory recovery only.`, async page => {
      await pressKey(page, 'Space'); const before = (await actors(page))[0];
      await click(page, '#btn-save-slice'); await idle(page); assert.match(await page.locator('#hud-toast').innerText(), /session save only|keep.*page open/i);
      const saved = await page.evaluate(() => readSave()); assert.equal(saved.schema_version, 1); assert.equal(saved.payload.players[0].ammo, before.ammo);
      await click(page, '#btn-restart-slice'); await idle(page); await click(page, '#btn-restore-slice'); await idle(page);
      await assertCurrentMatchesSave(page, saved.payload); return { persistent: false, sessionRecovery: true };
    }, { init: () => { Storage.prototype.setItem = function () { throw new DOMException('Intentional denied storage fixture', 'QuotaExceededError'); }; } });
    await h.scenario('Phone viewport supports actual touch movement and action buttons without page overflow', `${uiMethod} CDP touch input on an emulated 390×844 viewport; not a physical phone.`, async page => {
      const before = (await actors(page))[0]; await touchHold(page, 320); const after = (await actors(page))[0]; assert.ok(after.z < before.z - 0.5);
      await page.locator('#act-fire').tap(); await advance(page, 32); assert.equal((await actors(page))[0].ammo, after.ammo - 1);
      await page.locator('#act-sonar').tap(); await advance(page, 32); assert.ok((await actors(page))[0].sonarCd > 0);
      const layout = await page.evaluate(() => ({ viewport: innerWidth, scroll: document.documentElement.scrollWidth,
        canvasWidth: document.getElementById('three-canvas').clientWidth, aspect: players[0].camera.aspect,
        canvasHeight: document.getElementById('three-canvas').clientHeight }));
      assert.ok(layout.scroll <= layout.viewport + 1); closeEnough(layout.aspect, layout.canvasWidth / layout.canvasHeight, 'Phone camera aspect', 0.02);
      await h.screenshot(page, 'hunters-phone-touch.png', 'Actual touch-controlled browser runtime at phone dimensions; no physical-device claim.'); return { before, after, layout };
    }, { mobile: true, viewport: { width: 390, height: 844 } });
    await h.scenario('Graphics presets and audio mute controls change the actual renderer and Web Audio state', uiMethod, async page => {
      await page.locator('#tier-select').selectOption('FOLD_SAFE'); await advance(page, 32);
      assert.equal(await page.evaluate(() => renderer.shadowMap.enabled), false); assert.ok(await page.evaluate(() => renderer.getPixelRatio() <= 0.85));
      await page.locator('#tier-select').selectOption('PC_BALANCED'); await advance(page, 32); assert.equal(await page.evaluate(() => renderer.shadowMap.enabled), true);
      await pressKey(page, 'Space'); assert.equal(await page.evaluate(() => Sfx.ctx?.state), 'running');
      await click(page, '#btn-audio-toggle'); assert.equal(await page.evaluate(() => Sfx.muted), true); assert.match(await page.locator('#btn-audio-toggle').innerText(), /MUTED/);
      await click(page, '#btn-audio-toggle'); assert.equal(await page.evaluate(() => Sfx.muted), false);
      return { presets: ['FOLD_SAFE', 'PC_BALANCED'], context: 'running', physicalSpeakerTested: false };
    }, { keepPreset: true });
    await h.scenario('Injected audio construction synthesis and resume failures keep gameplay alive and allow retry', `${uiMethod} Test-only AudioContext faults; these are not observed physical-audio failures.`, async page => {
      const initial = (await actors(page))[0], timeBefore = (await world(page)).elapsed;
      await pressKey(page, 'Space'); assert.equal((await actors(page))[0].ammo, initial.ammo - 1);
      assert.equal(await page.evaluate(() => Sfx.unavailable), true);
      assert.match(await page.locator('#btn-audio-toggle').innerText(), /AUDIO UNAVAILABLE/);
      await page.keyboard.down('w'); await advance(page, 160); await page.keyboard.up('w');
      assert.ok((await actors(page))[0].z < initial.z - 0.5); assert.ok((await world(page)).elapsed > timeBefore);
      await page.evaluate(() => { window.__proofAudioFault.constructor = false; });
      await click(page, '#btn-audio-toggle'); await advance(page, 64);
      assert.equal(await page.evaluate(() => Sfx.unavailable), false); assert.equal(await page.evaluate(() => Sfx.ctx.state), 'running');
      assert.match(await page.locator('#btn-audio-toggle').innerText(), /SFX ON/);
      await page.evaluate(() => { window.__proofAudioFault.synthesis = true; }); await advance(page, 200);
      const beforeSynthesis = (await actors(page))[0]; await pressKey(page, 'Space');
      assert.equal((await actors(page))[0].ammo, beforeSynthesis.ammo - 1); assert.equal(await page.evaluate(() => Sfx.unavailable), true);
      await page.evaluate(() => { window.__proofAudioFault.synthesis = false; }); await click(page, '#btn-audio-toggle'); await advance(page, 64);
      assert.equal(await page.evaluate(() => Sfx.unavailable), false);
      await page.evaluate(async () => {
        await Sfx.ctx.suspend(); window.__proofResume = Sfx.ctx.resume;
        Sfx.ctx.resume = () => Promise.reject(new Error('Intentional audio resume proof fixture'));
      });
      await advance(page, 200); const beforeResume = (await actors(page))[0]; await pressKey(page, 'Space');
      assert.equal((await actors(page))[0].ammo, beforeResume.ammo - 1); assert.equal(await page.evaluate(() => Sfx.unavailable), true);
      await page.evaluate(() => { Sfx.ctx.resume = window.__proofResume; delete window.__proofResume; });
      await click(page, '#btn-audio-toggle'); await advance(page, 64);
      assert.equal(await page.evaluate(() => Sfx.unavailable), false); assert.equal(await page.evaluate(() => Sfx.ctx.state), 'running');
      return { injectedFailures: ['AudioContext constructor', 'oscillator creation', 'resume promise'], actionsContinued: true, retryContext: 'running', physicalAudioFailureObserved: false };
    }, { init: () => {
      const NativeAudioContext = window.AudioContext || window.webkitAudioContext;
      window.__proofAudioFault = { constructor: true, synthesis: false };
      function FaultingAudioContext(...args) {
        if (window.__proofAudioFault.constructor) throw new Error('Intentional audio constructor proof fixture');
        const context = new NativeAudioContext(...args), createOscillator = context.createOscillator.bind(context);
        context.createOscillator = function (...values) {
          if (window.__proofAudioFault.synthesis) throw new Error('Intentional audio synthesis proof fixture');
          return createOscillator(...values);
        };
        return context;
      }
      FaultingAudioContext.prototype = NativeAudioContext.prototype;
      window.AudioContext = FaultingAudioContext;
    } });
    await h.scenario('Field guide navigation pauses gameplay and clipboard denial reports honest recovery', `${uiMethod} Clipboard API and fallback intentionally deny copying.`, async page => {
      const before = await world(page); await click(page, '#tab-btn-repo'); await advance(page, 500); assert.deepEqual(await world(page), before);
      const names = await page.locator('#repo-file-list button').allTextContents(); assert.ok(names.length >= 4);
      for (let index = 0; index < names.length; index++) {
        await click(page, `#repo-file-list button:nth-child(${index + 1})`);
        assert.ok((await page.locator('#repo-code-preview').innerText()).length > 50);
      }
      await page.evaluate(() => {
        Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: () => Promise.reject(new Error('Intentional clipboard denial fixture')) } });
        document.execCommand = () => false;
      });
      await click(page, '#btn-copy-code'); await advance(page, 32); assert.match(await page.locator('#repo-copy-status').innerText(), /copy failed|manually/i);
      await click(page, '#tab-btn-play'); await advance(page, 64); assert.ok((await world(page)).elapsed > before.elapsed);
      return { guideSections: names, deniedCopyReported: true };
    });
    await h.scenario('Keyboard buttons activate natively and Escape pauses the mission without firing', uiMethod, async page => {
      const before = (await actors(page))[0];
      await page.locator('#btn-controls').focus(); await page.keyboard.press('Space'); await advance(page, 32);
      assert.equal(await page.locator('#controls-dialog').isVisible(), true);
      assert.equal((await actors(page))[0].ammo, before.ammo, 'Space on a focused UI button must not fire the harpoon');
      const paused = await world(page); await advance(page, 200); assert.deepEqual(await world(page), paused);
      await page.keyboard.press('Escape'); await advance(page, 32); assert.equal(await page.locator('#controls-dialog').isVisible(), false);
      await blurControl(page); await page.keyboard.press('Escape'); await advance(page, 32);
      assert.equal(await page.locator('#controls-dialog').isVisible(), true, 'Escape from game focus opens the pause/controls dialog');
      await page.keyboard.press('Escape'); await advance(page, 32);
      await page.locator('#btn-audio-toggle').focus(); await page.keyboard.press('Enter');
      assert.equal(await page.evaluate(() => Sfx.muted), true); assert.equal((await actors(page))[0].ammo, before.ammo);
    });
    await h.scenario('Unavailable WebGL shows a useful fallback and keeps reference navigation usable', 'Intentional WebGL creation failure in a real browser; no rendering success claim for this case.', async page => {
      assert.match(await page.locator('#viewport-wrap').innerText(), /3D graphics could not start|WebGL/i);
      assert.equal(await page.evaluate(() => renderer), null); await click(page, '#tab-btn-repo');
      assert.ok((await page.locator('#repo-code-preview').innerText()).length > 50);
      assert.equal(await page.evaluate(() => localStorage.getItem(SAVE_KEY)), null);
    }, { noWebGL: true, expectedConsole: /Intentional unavailable WebGL fixture/, init: () => {
      const original = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (type, ...args) {
        if (String(type).includes('webgl')) throw new Error('Intentional unavailable WebGL fixture');
        return original.call(this, type, ...args);
      };
    } });
  });
}
if (require.main === module) runHunters();
module.exports = { runHunters };
