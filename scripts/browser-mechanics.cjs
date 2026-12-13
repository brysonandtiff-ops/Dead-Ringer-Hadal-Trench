#!/usr/bin/env node
'use strict';

// Controlled browser integration scenarios, NOT an input-driven playthrough.
// The real app, WebGL renderer and production HTTP server run in Chromium.
// Tests place explicit player/bot fixtures while the Design tab is paused and
// use a controlled browser clock. Actions use visible buttons or keyboard input.
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { createServer } = require('../server.js');

const root = path.resolve(__dirname, '..');
const output = path.resolve(root, process.env.DEAD_RINGER_PROOF_DIR || 'artifacts/dead-ringer-proof/mechanics');
const appFile = path.join(root, 'js/dead-ringer.js');
const hash = file => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const appHashBefore = hash(appFile);
const startedAt = new Date().toISOString();
const sourceCommit = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim();
const results = [], screenshots = [];
const server = createServer();
fs.mkdirSync(output, { recursive: true });
let browser, origin, environment;

const closeEnough = (actual, expected, message, tolerance = 0.000001) =>
  assert.ok(Math.abs(actual - expected) <= tolerance, `${message}: expected ${expected}, actual ${actual}`);

async function press(page, selector) {
  const button = page.locator(selector);
  assert.equal(await button.isVisible(), true, `${selector} must be visible before clicking`);
  // The deterministic clock pauses animation callbacks, so skip animation-stability
  // waiting. This remains a Chromium pointer click on the visible public button.
  await button.click({ force: true, timeout: 3000 });
}

async function setup(page, fn, arg) {
  await press(page, '#tab-btn-design');
  await page.evaluate(fn, arg);
  await page.evaluate(() => {
    // Keep the explicitly positioned fixture meshes consistent with their state.
    playerGroup.position.set(game.x, game.y, game.z);
    rivalBots.forEach(bot => {
      bot.group.position.set(bot.x, getSeabedElevation(bot.x, bot.z), bot.z);
      bot.group.visible = bot.alive;
      bot.propMesh.visible = bot.isDisguised;
      bot.humanMesh.visible = !bot.isDisguised;
    });
  });
  await press(page, '#tab-btn-play');
}

async function advance(page, milliseconds) {
  const before = await page.evaluate(() => lastTs);
  await page.clock.runFor(milliseconds);
  const after = await page.evaluate(() => lastTs);
  return (after - before) / 1000;
}

async function waitForIdle(page) {
  for (let i = 0; i < 150; i++) {
    if (await page.evaluate(() => !busy)) return;
    await new Promise(resolve => setTimeout(resolve, 20));
  }
  throw new Error('Save/restore did not become idle within 3 seconds of wall time.');
}

async function capture(page, filename) {
  await advance(page, 16);
  await page.screenshot({ path: path.join(output, filename) });
  screenshots.push({ file: filename, label: 'Actual Chromium screenshot of a controlled integration fixture; not a natural playthrough.' });
}

async function scenario(name, fixtureDescription, run) {
  const started = Date.now();
  const errors = [];
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  const page = await context.newPage();
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  await page.route('**/*', route => {
    const url = route.request().url();
    return url.startsWith(origin + '/') || url.startsWith('data:') || url.startsWith('blob:')
      ? route.continue() : route.abort('blockedbyclient');
  });
  try {
    await page.clock.install({ time: new Date('2026-12-13T00:00:00Z') });
    await page.goto(origin, { waitUntil: 'load' });
    await page.waitForFunction(() => typeof renderer !== 'undefined' && renderer?.info.render.calls > 0);
    if (!environment.actualWebGL) {
      environment.actualWebGL = await page.evaluate(() => {
        const gl = renderer.getContext();
        const debug = gl.getExtension('WEBGL_debug_renderer_info');
        return { threeRevision: THREE.REVISION, calls: renderer.info.render.calls,
          renderer: debug ? gl.getParameter(debug.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER) };
      });
    }
    await page.clock.pauseAt(new Date('2026-12-13T01:00:00Z'));
    await page.locator('#tier-select').selectOption('FOLD_SAFE');
    await press(page, '#btn-audio-toggle');
    await setup(page, () => {
      Object.assign(game, initialState, { x: 40, y: 0, z: 40, shield: 10, keys: {}, joyX: 0, joyY: 0 });
      playerGroup.position.set(game.x, game.y, game.z);
      rivalBots.forEach((bot, i) => {
        Object.assign(bot, { x: -50, z: -50 + i * 8, hp: 90, alive: true, isDisguised: true,
          exposedTimer: 0, tellTimer: 0, phase: 0, shootCd: 9999 });
        bot.group.position.set(bot.x, 0, bot.z);
        bot.group.visible = true;
        bot.propMesh.visible = true;
        bot.humanMesh.visible = false;
      });
      lastTs = performance.now();
    });
    const detail = await run(page);
    assert.deepEqual(errors, [], 'Unexpected browser errors in controlled scenario');
    results.push({ name, status: 'pass', fixtureDescription, durationMs: Date.now() - started, detail });
    console.log(`PASS ${name}`);
  } catch (error) {
    const filename = `failure-${results.length + 1}.png`;
    try { await page.screenshot({ path: path.join(output, filename) }); screenshots.push({ file: filename, label: 'Failure capture of controlled integration fixture.' }); } catch (_) {}
    results.push({ name, status: 'fail', fixtureDescription, durationMs: Date.now() - started,
      error: error.message, browserErrors: errors });
    console.error(`FAIL ${name}: ${error.message}`);
  } finally { await context.close(); }
}

async function morphAtRealProp(page, id, shield = 10) {
  await setup(page, ({ id, shield }) => {
    const prop = worldProps.find(item => item.propId === id);
    Object.assign(game, { x: prop.x, z: prop.z + 0.25, y: prop.y, yaw: 0, shield });
    playerGroup.position.set(game.x, game.y, game.z);
    lastTs = performance.now();
  }, { id, shield });
  await press(page, '#act-morph');
}

async function main() {
  let fatalError;
  try {
    const lookupPaths = [root, process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES].filter(Boolean);
    const playwright = require(require.resolve('playwright', { paths: lookupPaths }));
    const executable = process.env.CHROMIUM_EXECUTABLE_PATH || playwright.chromium.executablePath();
    browser = await playwright.chromium.launch({ executablePath: executable, headless: true,
      args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
    environment = { browser: await browser.version(), executable, node: process.version,
      renderer: 'Headless Chromium software WebGL / SwiftShader', graphicsPreset: 'FOLD_SAFE',
      clock: 'Playwright controlled Date/performance/requestAnimationFrame clock',
      input: 'Visible public buttons via Chromium pointer clicks; keyboard for movement',
      fixturePolicy: 'Player/bot positions and boundary states are deliberately assigned on the paused Design tab.',
      audioTested: false, physicalDeviceTested: false, controllerTested: false, nativeGodotTested: false };
    await new Promise((resolve, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', resolve); });
    origin = `http://127.0.0.1:${server.address().port}`;

    // Independent expectations from the supplied game design and COMBAT_SYSTEM.md.
    const props = [
      { id: 'naval_mine', shield: 35, speed: 0.90 },
      { id: 'coral_pod', shield: 20, speed: 0.96 },
      { id: 'diving_bell', shield: 45, speed: 0.85 },
      { id: 'vent_chimney', shield: 30, speed: 0.92 },
      { id: 'ship_bell', shield: 25, speed: 0.95 },
      { id: 'bathy_buoy', shield: 15, speed: 1.14 },
    ];
    for (const prop of props) {
      await scenario(`${prop.id}: morph shield, movement multiplier and defined power`,
        `Start next to a real ${prop.id} world prop with 10 shield; rivals placed away except explicit range fixtures.`, async page => {
        await morphAtRealProp(page, prop.id);
        const morphed = await page.evaluate(() => ({ id: game.propId, disguised: game.isDisguised, shield: game.shield, z: game.z }));
        assert.equal(morphed.id, prop.id);
        assert.equal(morphed.disguised, true);
        assert.equal(morphed.shield, 10 + prop.shield);
        await page.keyboard.down('w');
        const elapsed = await advance(page, 240);
        await page.keyboard.up('w');
        const moved = await page.evaluate(() => game.z);
        closeEnough(morphed.z - moved, 8.3 * prop.speed * elapsed, `${prop.id} movement distance`);
        const detail = { shieldGain: prop.shield, movementMultiplier: prop.speed, simulationSeconds: elapsed, distance: morphed.z - moved };

        if (prop.id === 'naval_mine') {
          await setup(page, () => {
            rivalBots[0].x = game.x + 6; rivalBots[0].z = game.z;
            rivalBots[1].x = game.x + 7; rivalBots[1].z = game.z;
          });
          await press(page, '#act-morph');
          const state = await page.evaluate(() => ({ nearHp: rivalBots[0].hp, farHp: rivalBots[1].hp, blasts: blasts.length, disguised: game.isDisguised, ambush: game.ambushTimer }));
          assert.deepEqual(state, { nearHp: 25, farHp: 90, blasts: 1, disguised: false, ambush: 2.2 });
          detail.breach = { damageAt6Units: 65, damageAt7Units: 0, ...state };
        } else if (prop.id === 'coral_pod') {
          await press(page, '#act-lock');
          const before = await page.evaluate(() => game.shield);
          const seconds = await advance(page, 1000);
          const after = await page.evaluate(() => game.shield);
          closeEnough(after - before, 6 * seconds, 'Anchored coral regeneration');
          await setup(page, () => { game.shield = 99; });
          await advance(page, 1000);
          assert.equal(await page.evaluate(() => game.shield), 100);
          detail.power = { shieldPerSecond: 6, measuredIncrease: after - before, seconds, cap: 100 };
          await capture(page, 'coral-anchored-controlled.png');
        } else if (prop.id === 'vent_chimney') {
          await press(page, '#act-dash');
          assert.equal(await page.evaluate(() => game.dashCd), 4.5);
          await advance(page, 1000);
          const before = await page.evaluate(() => game.dashCd);
          await press(page, '#act-morph');
          const after = await page.evaluate(() => game.dashCd);
          closeEnough(after, before / 2, 'Smoker breach halves remaining dash cooldown');
          detail.power = { before, after, fractionRemaining: 0.5 };
        } else if (prop.id === 'ship_bell') {
          await setup(page, () => {
            rivalBots[0].x = game.x + 13; rivalBots[0].z = game.z;
            rivalBots[1].x = game.x + 15; rivalBots[1].z = game.z;
          });
          await press(page, '#act-morph');
          const state = await page.evaluate(() => ({ near: rivalBots[0].exposedTimer, far: rivalBots[1].exposedTimer }));
          assert.deepEqual(state, { near: 2.5, far: 0 });
          detail.power = { revealAt13Units: true, revealAt15Units: false, ...state };
        } else {
          detail.power = prop.id === 'diving_bell' ? '45 extra pressure shield, verified above' : '1.14× disguised movement, verified above';
        }
        return detail;
      });
    }

    await scenario('Harpoon base damage, fire cooldown and reload', 'One human rival with 90 HP is placed 10 units directly in front of a stationary diver.', async page => {
      await setup(page, () => { Object.assign(game, { x: 0, z: 0, yaw: 0 }); Object.assign(rivalBots[0], { x: 0, z: -10, hp: 90, isDisguised: false }); });
      await press(page, '#act-fire');
      assert.equal(await page.evaluate(() => rivalBots[0].hp), 66);
      assert.equal(await page.evaluate(() => game.ammo), 27);
      assert.equal(await page.evaluate(() => game.fireCd), 0.14);
      await press(page, '#act-fire');
      assert.equal(await page.evaluate(() => rivalBots[0].hp), 66, 'Immediate second shot must be blocked');
      await advance(page, 160);
      await press(page, '#act-fire');
      assert.equal(await page.evaluate(() => rivalBots[0].hp), 42);
      await press(page, '#act-reload');
      assert.equal(await page.evaluate(() => game.reloadCd), 1.25);
      await advance(page, 1280);
      assert.equal(await page.evaluate(() => game.ammo), 28);
      assert.equal(await page.evaluate(() => game.reloadCd), 0);
      return { baseDamage: 24, fireCooldownSeconds: 0.14, reloadSeconds: 1.25, finalMagazine: 28 };
    });

    await scenario('Harpoon ambush gains 45% rounded damage', 'Diver morphs at a real diving bell; a 90 HP human rival is placed 10 units ahead before the public Fire action.', async page => {
      await morphAtRealProp(page, 'diving_bell');
      await setup(page, () => { Object.assign(rivalBots[0], { x: game.x, z: game.z - 10, hp: 90, isDisguised: false }); });
      await press(page, '#act-fire');
      const state = await page.evaluate(() => ({ hp: rivalBots[0].hp, disguised: game.isDisguised, ammo: game.ammo }));
      assert.deepEqual(state, { hp: 55, disguised: false, ammo: 27 });
      return { baseDamage: 24, multiplier: 1.45, roundedDamage: 35, ...state };
    });

    for (const [mimic, expectedDamage] of [[false, 48], [true, 77]]) {
      await scenario(`Blade against ${mimic ? 'mimic' : 'human'} uses expected damage`, 'A 90 HP rival is placed 2 units away; time is paused so the mimic cannot independently break disguise before the attack.', async page => {
        await setup(page, mimic => { Object.assign(game, { x: 0, z: 0 }); Object.assign(rivalBots[0], { x: 2, z: 0, hp: 90, isDisguised: mimic }); }, mimic);
        await press(page, '#act-melee');
        const state = await page.evaluate(() => ({ hp: rivalBots[0].hp, mimic: rivalBots[0].isDisguised, cooldown: game.meleeCd }));
        assert.equal(state.hp, 90 - expectedDamage);
        assert.equal(state.mimic, false);
        assert.equal(state.cooldown, 0.42);
        return { baseDamage: 48, multiplier: mimic ? 1.6 : 1, expectedDamage, ...state };
      });
    }

    await scenario('Elimination increments kills and completes the objective once', 'One human rival is placed in the harpoon line with 24 HP.', async page => {
      await setup(page, () => { Object.assign(game, { x: 0, z: 0, yaw: 0 }); Object.assign(rivalBots[0], { x: 0, z: -10, hp: 24, isDisguised: false }); });
      await press(page, '#act-fire');
      const state = await page.evaluate(() => ({ hp: rivalBots[0].hp, alive: rivalBots[0].alive, visible: rivalBots[0].group.visible, kills: game.kills, objective: game.objectiveDone, ledger: sliceLedger.COMPLETE_OBJECTIVE }));
      assert.deepEqual(state, { hp: 0, alive: false, visible: false, kills: 1, objective: true, ledger: true });
      await advance(page, 160);
      await press(page, '#act-fire');
      assert.equal(await page.evaluate(() => game.kills), 1);
      return state;
    });

    await scenario('False prop shot charges exactly four shield', 'Diver is placed directly behind the real eastern naval mine; all rivals are out of the shot line.', async page => {
      await setup(page, () => { Object.assign(game, { x: 11.5, z: 10.5, yaw: 0, shield: 50 }); });
      await press(page, '#act-fire');
      const state = await page.evaluate(() => ({ shield: game.shield, hp: game.hp, ammo: game.ammo, toast: document.getElementById('hud-toast').textContent }));
      assert.equal(state.shield, 46);
      assert.equal(state.hp, 100);
      assert.equal(state.ammo, 27);
      assert.match(state.toast, /FALSE VESSEL/);
      return { shieldTax: 4, ...state };
    });

    await scenario('Sonar range, clone/dash/melee cooldowns and expiry boundaries', 'Rival mimics are placed at 35 and 37 units. Later cooldown/clone timers are explicitly placed 0.1 seconds before expiry.', async page => {
      await setup(page, () => { Object.assign(rivalBots[0], { x: 40, z: 5 }); Object.assign(rivalBots[1], { x: 40, z: 3 }); });
      await press(page, '#act-sonar');
      assert.deepEqual(await page.evaluate(() => [rivalBots[0].exposedTimer, rivalBots[1].exposedTimer]), [3.4, 0]);
      assert.equal(await page.evaluate(() => game.sonarCd), 11);
      await press(page, '#act-decoy');
      await press(page, '#act-decoy');
      assert.equal(await page.evaluate(() => decoys.length), 1);
      assert.equal(await page.evaluate(() => decoys[0].ttl), 12);
      assert.equal(await page.evaluate(() => game.decoyCd), 9);
      const before = await page.evaluate(() => game.z);
      await press(page, '#act-dash');
      await press(page, '#act-dash');
      closeEnough(before - await page.evaluate(() => game.z), 7.8, 'Dash must trigger only once during cooldown');
      assert.equal(await page.evaluate(() => game.dashCd), 4.5);
      await press(page, '#act-melee');
      assert.equal(await page.evaluate(() => game.meleeCd), 0.42);
      const seconds = await advance(page, 1000);
      const state = await page.evaluate(() => ({ sonar: game.sonarCd, clone: game.decoyCd, dash: game.dashCd, melee: game.meleeCd, ttl: decoys[0].ttl }));
      closeEnough(state.sonar, 11 - seconds, 'Sonar countdown');
      closeEnough(state.clone, 9 - seconds, 'Clone cooldown countdown');
      closeEnough(state.dash, 4.5 - seconds, 'Dash cooldown countdown');
      closeEnough(state.ttl, 12 - seconds, 'Clone lifetime countdown');
      assert.equal(state.melee, 0);
      await setup(page, () => { game.sonarCd = game.decoyCd = game.dashCd = game.meleeCd = 0.1; decoys[0].ttl = 0.1; });
      await advance(page, 200);
      assert.deepEqual(await page.evaluate(() => [game.sonarCd, game.decoyCd, game.dashCd, game.meleeCd, decoys.length]), [0, 0, 0, 0, 0]);
      return { sonarRange: 36, revealedAt35: true, revealedAt37: false, cloneCooldown: 9, cloneLife: 12, dashCooldown: 4.5, dashDistance: 7.8, measuredSeconds: seconds, afterOneSecond: state, expiryBoundaryPassed: true };
    });

    await scenario('Tidepool movement and gunfire create reveals', 'Diver starts at the center of a real tidepool; public W movement and Fire cause ripples.', async page => {
      await setup(page, () => { Object.assign(game, { x: -6.5, z: 2.5, yaw: 0 }); });
      await page.keyboard.down('w');
      await advance(page, 400);
      await page.keyboard.up('w');
      assert.equal(await page.evaluate(() => ripples.length > 0 && game.tidepoolWakeTimer > 0), true);
      await press(page, '#act-fire');
      const state = await page.evaluate(() => ({ wake: game.tidepoolWakeTimer, ripples: ripples.length, x: game.x, z: game.z }));
      assert.equal(state.wake, 1.6);
      assert.ok(state.ripples >= 2);
      return state;
    });

    await scenario('A tidepool mimic emits its tell at the 2.2-second boundary', 'One stationary mimic is placed in the western tidepool; diver is far away and all tell timers start at zero.', async page => {
      await setup(page, () => { Object.assign(rivalBots[0], { x: -7.8, z: -12.5, tellTimer: 0, isDisguised: true }); });
      const firstSeconds = await advance(page, 2176);
      assert.ok(firstSeconds < 2.2);
      assert.equal(await page.evaluate(() => ripples.length), 0);
      await advance(page, 64);
      const state = await page.evaluate(() => ({ ripples: ripples.length, timer: rivalBots[0].tellTimer, disguised: rivalBots[0].isDisguised }));
      assert.equal(state.ripples, 1);
      assert.ok(state.timer < 0.1);
      assert.equal(state.disguised, true);
      return { threshold: 2.2, firstSeconds, ...state };
    });

    await scenario('Shipwreck ramp interpolates height and deck reaches 3.4 units', 'Diver begins at the documented ramp foot (-17.2, -1.5); keyboard W walks up and S returns down.', async page => {
      await setup(page, () => { Object.assign(game, { x: -17.2, z: -1.5, y: 0, yaw: 0 }); });
      await page.keyboard.down('w');
      await advance(page, 500);
      const ramp = await page.evaluate(() => ({ z: game.z, y: game.y }));
      assert.ok(ramp.y > 0 && ramp.y < 3.4);
      closeEnough(ramp.y, (-1.5 - ramp.z) * 3.4 / 7, 'Ramp elevation');
      await advance(page, 500);
      await page.keyboard.up('w');
      const deck = await page.evaluate(() => ({ z: game.z, y: game.y }));
      assert.ok(deck.z < -8.5);
      assert.equal(deck.y, 3.4);
      await capture(page, 'shipwreck-deck-controlled.png');
      await page.keyboard.down('s');
      await advance(page, 1100);
      await page.keyboard.up('s');
      assert.equal(await page.evaluate(() => game.y), 0);
      return { ramp, deck, returnedToSeabed: true, nativeThreeTierWorldClaimed: false };
    });

    await scenario('Ocean-wall damage drains health at five per second and stops at training floor', 'Diver is placed outside a radius-30 wall with 100 HP and 50 shield; rivals are far away. Second fixture starts at 10.1 HP.', async page => {
      await setup(page, () => { Object.assign(game, { x: 40, z: 40, hp: 100, shield: 50, collapseRadius: 30 }); });
      const seconds = await advance(page, 1000);
      const state = await page.evaluate(() => ({ hp: game.hp, shield: game.shield, radius: game.collapseRadius }));
      closeEnough(100 - state.hp, 5 * seconds, 'Storm damage');
      assert.equal(state.shield, 50);
      assert.equal(state.radius, 30);
      await setup(page, () => { game.hp = 10.1; });
      await advance(page, 1000);
      assert.equal(await page.evaluate(() => game.hp), 10);
      return { damagePerSecond: 5, measuredSeconds: seconds, ...state, floor: 10, deathFlowImplemented: false };
    });

    await scenario('Save/restart/restore preserves disguise, dead rival and active clone', 'A 24 HP rival is placed ahead of a real diving-bell prop. Public actions eliminate it, morph/anchor, create a clone, save, restart and restore.', async page => {
      await setup(page, () => { const p = worldProps.find(item => item.propId === 'diving_bell'); Object.assign(game, { x: p.x, z: p.z + 0.25, y: p.y, yaw: 0 }); Object.assign(rivalBots[0], { x: game.x, z: game.z - 10, hp: 24, isDisguised: false }); });
      await press(page, '#act-fire');
      await press(page, '#act-morph');
      await press(page, '#act-lock');
      await press(page, '#act-decoy');
      await press(page, '#btn-save-slice');
      await waitForIdle(page);
      const saved = await page.evaluate(() => JSON.parse(localStorage.getItem(SAVE_KEY)));
      assert.equal(saved.schema_version, 3);
      assert.equal(saved.digest, crypto.createHash('sha256').update(JSON.stringify(saved.payload)).digest('hex'));
      assert.equal(saved.payload.propId, 'diving_bell');
      assert.equal(saved.payload.isDisguised, true);
      assert.equal(saved.payload.isLocked, true);
      assert.equal(saved.payload.kills, 1);
      assert.equal(saved.payload.bots[0].alive, false);
      assert.equal(saved.payload.clones.length, 1);
      assert.equal(saved.payload.clones[0].pid, 'diving_bell');
      await press(page, '#btn-restart-slice');
      assert.deepEqual(await page.evaluate(() => ({ disguise: game.isDisguised, kills: game.kills, livingBots: rivalBots.filter(bot => bot.alive).length, clones: decoys.length })), { disguise: false, kills: 0, livingBots: 4, clones: 0 });
      await press(page, '#btn-restore-slice');
      await waitForIdle(page);
      const restored = await page.evaluate(() => ({ x: game.x, z: game.z, prop: game.propId, disguise: game.isDisguised, anchor: game.isLocked,
        kills: game.kills, deadBot: !rivalBots[0].alive, deadBotVisible: rivalBots[0].group.visible,
        clone: { pid: decoys[0]?.pid, x: decoys[0]?.x, z: decoys[0]?.z, ttl: decoys[0]?.ttl }, recovery: sliceLedger.RESTORE_PROGRESS }));
      assert.equal(restored.x, saved.payload.x);
      assert.equal(restored.z, saved.payload.z);
      assert.equal(restored.prop, 'diving_bell');
      assert.equal(restored.disguise, true);
      assert.equal(restored.anchor, true);
      assert.equal(restored.kills, 1);
      assert.equal(restored.deadBot, true);
      assert.equal(restored.deadBotVisible, false);
      assert.deepEqual(restored.clone, saved.payload.clones[0]);
      assert.equal(restored.recovery, true);
      await capture(page, 'restored-disguise-clone-controlled.png');
      return { schema: 3, digest: saved.digest, restored, ledgerIsNotReleaseCertificate: true };
    });
  } catch (error) { fatalError = error; console.error(error.stack || error); }
  finally {
    if (browser) await browser.close();
    if (server.listening) await new Promise(resolve => server.close(resolve));
    const appHashAfter = hash(appFile);
    const stableSource = appHashBefore === appHashAfter;
    const failed = results.filter(item => item.status === 'fail').length;
    const report = { project: 'DEAD RINGER: HADAL // TRENCH', startedAt, finishedAt: new Date().toISOString(),
      status: fatalError || failed || !stableSource ? 'fail' : 'pass',
      evidenceClass: 'Controlled browser scenario integration tests with synthetic timing and explicit world/player/bot fixtures; not input-driven end-to-end or physical-device proof.',
      source: { commit: sourceCommit, appSha256Before: appHashBefore, appSha256After: appHashAfter, stableDuringRun: stableSource, harnessSha256: hash(__filename) },
      environment, passed: results.length - failed, failed, results, screenshots,
      ...(fatalError ? { fatalError: fatalError.message } : {}) };
    fs.writeFileSync(path.join(output, 'mechanics-results.json'), JSON.stringify(report, null, 2) + '\n');
    console.log(`${report.status.toUpperCase()}: ${report.passed}/${results.length} controlled mechanics scenarios; stable source: ${stableSource}`);
    if (report.status !== 'pass') process.exitCode = 1;
  }
}

main().catch(error => { console.error(error.stack || error); process.exitCode = 1; });
