#!/usr/bin/env node
'use strict';

// Actual Chromium, production HTTP server and Three.js scene. Controller devices
// are explicit navigator.getGamepads() fixtures, NOT physical Xbox hardware.
// Timing/state fixtures are declared per scenario; screenshots/video show the
// actual running application. No production source is modified by this harness.
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { createServer } = require('../server.js');

const root = path.resolve(__dirname, '..');
const output = path.join(root, 'artifacts', 'together-proof');
const phase = (process.env.TOGETHER_PHASE || '').replace(/[^a-z0-9_-]/gi, '');
const filter = process.env.TOGETHER_TEST_FILTER ? new RegExp(process.env.TOGETHER_TEST_FILTER, 'i') : null;
const reportPath = path.join(output, `together-results${phase ? '-' + phase : ''}.json`);
const SOLO_SAVE = 'dead_ringer_hadal_slice01_save_v3';
const COOP_SAVE = 'dead_ringer_hadal_together_save_v1';
const INPUT_SAVE = 'dead_ringer_hadal_input_v1';
const sha = value => crypto.createHash('sha256').update(value).digest('hex');
const git = args => {
  try { return execFileSync('git', args, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); }
  catch (_) { return null; }
};
function sourceHashes() {
  const paths = ['index.html', 'server.js', 'package.json', 'scripts/browser-together.cjs'];
  for (const directory of ['js', 'css', 'vendor', 'assets']) {
    const visit = relative => {
      for (const entry of fs.readdirSync(path.join(root, relative), { withFileTypes: true })) {
        const next = path.join(relative, entry.name);
        if (entry.isDirectory()) visit(next);
        else if (entry.isFile()) paths.push(next);
      }
    };
    if (fs.existsSync(path.join(root, directory))) visit(directory);
  }
  return Object.fromEntries(paths.sort().map(file => [file, sha(fs.readFileSync(path.join(root, file)))]));
}

fs.mkdirSync(output, { recursive: true });
const report = {
  project: 'DEAD RINGER: HADAL // TRENCH',
  startedAt: new Date().toISOString(), status: 'running', phase: phase || 'current', testFilter: filter?.source || null,
  scope: 'Actual production server and Chromium/WebGL; simulated gamepad hardware and automated keyboard/pointer input. Controlled time and world fixtures are identified per test. No physical controller, Bluetooth, native Godot or device certification.',
  source: { commit: git(['rev-parse', 'HEAD']), workingTree: git(['status', '--porcelain']), sha256: sourceHashes() },
  results: [], screenshots: [], media: null,
};
const writeReport = () => fs.writeFileSync(reportPath, JSON.stringify(report, null, 2) + '\n');
const server = createServer();
let browser, origin;

function installGamepadFixtures() {
  const pads = [0, 1].map(index => ({
    id: 'Xbox Wireless Controller — SIMULATED TEST DEVICE', index,
    connected: true, mapping: 'standard', timestamp: 0,
    axes: [0, 0, 0, 0],
    buttons: Array.from({ length: 17 }, () => ({ pressed: false, touched: false, value: 0 })),
  }));
  function announce(type, pad) {
    const event = new Event(type);
    Object.defineProperty(event, 'gamepad', { value: pad });
    window.dispatchEvent(event);
  }
  const device = index => {
    if (!pads[index]) pads[index] = {
      id: 'Xbox Wireless Controller — SIMULATED TEST DEVICE', index,
      connected: false, mapping: 'standard', timestamp: 0,
      axes: [0, 0, 0, 0],
      buttons: Array.from({ length: 17 }, () => ({ pressed: false, touched: false, value: 0 })),
    };
    return pads[index];
  };
  Object.defineProperty(navigator, 'getGamepads', {
    configurable: true, value: () => pads.map(pad => pad?.connected ? pad : null),
  });
  window.__togetherHardware = {
    axes(index, axes) {
      const pad = device(index); pad.axes = [...axes]; pad.timestamp = performance.now();
    },
    button(index, button, value) {
      const pad = device(index);
      pad.buttons[button] = { pressed: value > 0.5, touched: value > 0, value };
      pad.timestamp = performance.now();
    },
    neutral(index) {
      const list = index === undefined ? pads.filter(Boolean) : [device(index)];
      for (const pad of list) {
        pad.axes = [0, 0, 0, 0];
        pad.buttons = Array.from({ length: 17 }, () => ({ pressed: false, touched: false, value: 0 }));
        pad.timestamp = performance.now();
      }
    },
    connected(index, connected) {
      const pad = device(index); pad.connected = connected; pad.timestamp = performance.now();
      announce(connected ? 'gamepadconnected' : 'gamepaddisconnected', pad);
    },
  };
}

const closeEnough = (actual, expected, message, tolerance = 0.025) =>
  assert.ok(Math.abs(actual - expected) <= tolerance, `${message}: expected ${expected}, actual ${actual}`);
async function advance(page, milliseconds = 64) {
  const before = await page.evaluate(() => lastTs);
  await page.clock.runFor(milliseconds);
  const after = await page.evaluate(() => lastTs);
  return (after - before) / 1000;
}
async function click(page, selector) {
  const item = page.locator(selector);
  assert.equal(await item.isVisible(), true, `${selector} must be visible before the public UI action`);
  await item.click({ force: true, timeout: 5000 });
}
async function blurControl(page) {
  await page.evaluate(() => document.activeElement?.blur());
}
async function neutral(page, milliseconds = 64) {
  await page.evaluate(() => window.__togetherHardware.neutral());
  await advance(page, milliseconds);
}
async function padAxes(page, index, axes) {
  await page.evaluate(({ index, axes }) => window.__togetherHardware.axes(index, axes), { index, axes });
}
async function padButton(page, index, button, value) {
  await page.evaluate(({ index, button, value }) => window.__togetherHardware.button(index, button, value), { index, button, value });
}
async function pressPad(page, index, button) {
  await padButton(page, index, button, 1);
  await advance(page, 32);
  await padButton(page, index, button, 0);
  await advance(page, 32);
}
async function pressKey(page, key) {
  await blurControl(page);
  await page.keyboard.down(key);
  await advance(page, 32);
  await page.keyboard.up(key);
  await advance(page, 32);
}
async function idle(page) {
  for (let i = 0; i < 150; i++) {
    if (await page.evaluate(() => !busy)) return;
    await new Promise(resolve => setTimeout(resolve, 20));
  }
  throw new Error('Save/restore remained busy for more than three seconds of wall time.');
}
async function actors(page) {
  return page.evaluate(() => players.map(player => ({
    id: player.id, joined: player.joined,
    x: player.state.x, z: player.state.z, yaw: player.state.yaw,
    hp: player.state.hp, shield: player.state.shield, ammo: player.state.ammo,
    isDisguised: player.state.isDisguised, propId: player.state.propId, isLocked: player.state.isLocked,
    fireCd: player.state.fireCd, reloadCd: player.state.reloadCd, meleeCd: player.state.meleeCd,
    decoyCd: player.state.decoyCd, sonarCd: player.state.sonarCd, dashCd: player.state.dashCd,
  })));
}
async function world(page) {
  return page.evaluate(() => ({ collapseRadius: game.collapseRadius, beaconProgress: game.beaconProgress,
    kills: game.kills, objectiveDone: game.objectiveDone }));
}
async function enableTogether(page) {
  if (!await page.evaluate(() => coopEnabled)) await click(page, '#btn-together');
  await advance(page, 64);
  assert.equal(await page.evaluate(() => coopEnabled), true);
}
async function openControls(page) {
  if (!await page.locator('#controls-dialog').isVisible()) await click(page, '#btn-controls');
}
async function closeControls(page) {
  if (await page.locator('#controls-dialog').isVisible()) await click(page, '#close-controls');
  await blurControl(page);
}
async function configure(page, p1 = 'pad:0', p2 = 'pad:1') {
  await enableTogether(page);
  await openControls(page);
  await page.locator('#input-p1').selectOption('none');
  await page.locator('#input-p2').selectOption('none');
  await page.locator('#input-p1').selectOption(p1);
  await page.locator('#input-p2').selectOption(p2);
  await closeControls(page);
  await neutral(page, 96);
  assert.equal(await page.locator('#input-p1').inputValue(), p1);
  assert.equal(await page.locator('#input-p2').inputValue(), p2);
  const states = await actors(page);
  assert.equal(states[0].joined, true, 'P1 must be an active actor');
  assert.equal(states[1].joined, true, 'P2 must be an active actor');
}
async function fixture(page, fn, arg) {
  await click(page, '#tab-btn-design');
  await page.evaluate(fn, arg);
  await click(page, '#tab-btn-play');
  await neutral(page, 32);
}
async function save(page, key = COOP_SAVE) {
  await click(page, '#btn-save-slice');
  await idle(page);
  const raw = await page.evaluate(key => localStorage.getItem(key), key);
  assert.ok(raw, `Save should write ${key}`);
  const envelope = JSON.parse(raw);
  assert.equal(envelope.digest, sha(JSON.stringify(envelope.payload)), 'Snapshot digest must independently match its payload');
  return { raw, envelope };
}
async function screenshot(page, filename, label) {
  await advance(page, 32);
  await page.screenshot({ path: path.join(output, filename), fullPage: true });
  report.screenshots.push({ file: filename, label });
}
async function ready(page) {
  await page.goto(origin, { waitUntil: 'load' });
  await page.waitForFunction(() => typeof renderer !== 'undefined' && renderer && renderer.info.render.calls > 0,
    null, { timeout: 15000 });
}
function monitor(page, errors, external) {
  page.on('pageerror', error => errors.push({ type: 'pageerror', message: error.message }));
  page.on('console', message => { if (message.type() === 'error') errors.push({ type: 'console', message: message.text() }); });
  page.on('response', response => { if (response.status() >= 400) errors.push({ type: 'http', url: response.url(), status: response.status() }); });
  page.on('requestfailed', request => errors.push({ type: 'requestfailed', url: request.url(), message: request.failure()?.errorText }));
  return page.route('**/*', route => {
    const url = route.request().url();
    if (url.startsWith(origin + '/') || url.startsWith('data:') || url.startsWith('blob:')) return route.continue();
    external.push(url);
    return route.abort('blockedbyclient');
  });
}
async function scenario(name, method, run) {
  if (filter && !filter.test(name)) return;
  const entry = { name, method, status: 'running', startedAt: new Date().toISOString() };
  const errors = [], external = [];
  let context, page;
  try {
    context = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
    await context.addInitScript(installGamepadFixtures);
    page = await context.newPage();
    await monitor(page, errors, external);
    await page.clock.install({ time: new Date('2026-12-13T00:00:00Z') });
    await ready(page);
    await page.clock.pauseAt(new Date('2026-12-13T01:00:00Z'));
    await neutral(page);
    const detail = await run(page);
    if (detail !== undefined) entry.detail = detail;
    assert.deepEqual(errors, [], 'No unexpected application or asset errors');
    assert.deepEqual(external, [], 'The local game must not need external requests');
    entry.status = 'pass';
    process.stdout.write(`PASS ${name}\n`);
  } catch (error) {
    entry.status = 'fail'; entry.error = error.message; entry.stack = error.stack;
    process.stdout.write(`FAIL ${name}: ${error.message}\n`);
    if (page && !page.isClosed()) {
      const filename = `${phase ? phase + '-' : ''}failure-${String(report.results.length + 1).padStart(2, '0')}.png`;
      try { await page.screenshot({ path: path.join(output, filename), fullPage: true }); entry.screenshot = filename; } catch (_) {}
      try { entry.visibleText = (await page.locator('body').innerText()).slice(0, 6000); } catch (_) {}
      try { entry.inputSnapshot = await page.evaluate(() => inputRouter.snapshot()); } catch (_) {}
      try { entry.actorSnapshot = await actors(page); } catch (_) {}
    }
  } finally {
    entry.errors = errors; entry.externalRequests = external; entry.finishedAt = new Date().toISOString();
    report.results.push(entry); writeReport();
    if (context) await context.close();
  }
}

async function captureShowcase() {
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1,
    recordVideo: { dir: output, size: { width: 1280, height: 800 } } });
  await context.addInitScript(installGamepadFixtures);
  const page = await context.newPage();
  const errors = [], external = [];
  await monitor(page, errors, external);
  const video = page.video();
  try {
    await ready(page);
    await page.locator('#btn-together').click();
    await page.locator('#btn-controls').click();
    await page.locator('#input-p1').selectOption('none');
    await page.locator('#input-p2').selectOption('none');
    await page.locator('#input-p1').selectOption('pad:0');
    await page.locator('#input-p2').selectOption('pad:1');
    await page.waitForTimeout(700);
    await page.locator('#close-controls').click();
    await page.evaluate(() => window.__togetherHardware.neutral());
    await page.waitForTimeout(250);
    await padAxes(page, 0, [-0.3, -0.8, 0, 0]);
    await padAxes(page, 1, [0.3, -0.8, 0, 0]);
    await page.waitForTimeout(1200);
    await page.evaluate(() => window.__togetherHardware.neutral());
    await page.waitForTimeout(500);
    await padAxes(page, 0, [0, 0, -0.5, 0]);
    await padAxes(page, 1, [0, 0, 0.5, 0]);
    await page.waitForTimeout(650);
    await page.evaluate(() => window.__togetherHardware.neutral());
    await page.waitForTimeout(300);
    await padButton(page, 0, 7, 1); await padButton(page, 1, 7, 1);
    await page.waitForTimeout(650);
    await page.evaluate(() => window.__togetherHardware.neutral());
    await page.waitForTimeout(300);
    await padButton(page, 0, 4, 1); await padButton(page, 1, 5, 1);
    await page.waitForTimeout(100);
    await page.evaluate(() => window.__togetherHardware.neutral());
    await page.waitForTimeout(1000);
    const filename = 'dead-ringer-together.png';
    await page.screenshot({ path: path.join(output, filename), fullPage: true });
    report.screenshots.push({ file: filename, label: 'Actual two-player Chromium runtime; simulated gamepad hardware; normal running clock and no player/world position fixtures.' });
    await page.locator('#btn-controls').click();
    await page.locator('#input-p2').selectOption('keyboard');
    await page.waitForTimeout(700);
    await page.locator('#close-controls').click();
    await page.evaluate(() => { window.__togetherHardware.neutral(); document.activeElement?.blur(); });
    await page.waitForTimeout(200);
    await page.keyboard.down('w'); await padAxes(page, 0, [0, 0.6, 0, 0]);
    await page.waitForTimeout(850);
    await page.keyboard.up('w'); await page.evaluate(() => window.__togetherHardware.neutral());
    await page.waitForTimeout(1000);
    assert.deepEqual(errors, [], 'Showcase must have no application/asset errors');
    assert.deepEqual(external, [], 'Showcase must not make external requests');
    assert.equal(await page.evaluate(() => coopEnabled && players.every(p => p.joined)), true);
  } finally { await context.close(); }
  const rawPath = await video.path();
  const destination = path.join(output, 'dead-ringer-together.webm');
  if (rawPath !== destination) fs.renameSync(rawPath, destination);
  assert.ok(fs.statSync(destination).size > 0, 'Captured video must contain bytes');
  return { status: 'captured', video: 'dead-ringer-together.webm', bytes: fs.statSync(destination).size,
    sha256: sha(fs.readFileSync(destination)), audioCaptured: false,
    scope: 'Actual normal-clock two-player browser gameplay via public assignment UI and simulated gamepad hardware, then keyboard P2 plus simulated controller P1. No generated gameplay, physical controllers or direct actor/world position changes.' };
}

(async () => {
  try {
    const lookup = [root, process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES].filter(Boolean);
    const playwright = require(require.resolve('playwright', { paths: lookup }));
    const executable = process.env.CHROMIUM_EXECUTABLE_PATH || '/tmp/chromium';
    browser = await playwright.chromium.launch({ executablePath: executable, headless: true,
      args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-dev-shm-usage'] });
    report.environment = { browser: await browser.version(), executable, node: process.version, platform: process.platform,
      rendering: 'Chromium software WebGL / SwiftShader', input: 'Simulated standard-mapping gamepads; Playwright keyboard and pointer',
      physicalControllersTested: false, bluetoothTested: false, physicalDeviceTested: false, nativeGodotTested: false };
    await new Promise((resolve, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', resolve); });
    origin = `http://127.0.0.1:${server.address().port}`;
    const inputMethod = 'Public assignment/remapping UI and simulated standard gamepads; controlled browser clock; read-only gameplay assertions.';
    const worldMethod = `${inputMethod} Explicit player/bot/world boundary fixtures while the Design tab is paused.`;

    await scenario('Together mode creates two separate rendered actors, cameras and state', inputMethod, async page => {
      await configure(page);
      const actual = await page.evaluate(() => ({
        count: players.length, ids: players.map(p => p.id), joined: players.map(p => p.joined),
        separateStates: players[0].state !== players[1].state,
        separateGroups: players[0].group !== players[1].group,
        separateCameras: players[0].camera !== players[1].camera,
        inScene: players.every(p => p.group?.parent === scene && p.group.visible),
        renderCalls: renderer.info.render.calls,
      }));
      assert.equal(actual.count, 2); assert.deepEqual(actual.ids, [0, 1]);
      assert.deepEqual(actual.joined, [true, true]);
      assert.equal(actual.separateStates && actual.separateGroups && actual.separateCameras && actual.inScene, true);
      assert.ok(actual.renderCalls > 0);
      await page.evaluate(() => {
        const original = renderer.render;
        window.__togetherRenderObservation = { original, cameras: [] };
        renderer.render = function (sceneArg, cameraArg) {
          window.__togetherRenderObservation.cameras.push(players.findIndex(p => p.camera === cameraArg));
          return original.call(this, sceneArg, cameraArg);
        };
      });
      await advance(page, 32);
      const renderedCameras = await page.evaluate(() => {
        const observation = window.__togetherRenderObservation;
        renderer.render = observation.original;
        delete window.__togetherRenderObservation;
        return [...new Set(observation.cameras)].sort();
      });
      assert.deepEqual(renderedCameras, [0, 1], 'Both real player cameras must be submitted to the actual renderer');
      await screenshot(page, 'together-two-actors.png', 'Actual two-actor scene; simulated controllers and controlled clock.');
      return { ...actual, renderedCameras };
    });

    await scenario('Two controllers move and aim two actors independently at the same time', inputMethod, async page => {
      await configure(page); const before = await actors(page);
      await padAxes(page, 0, [0, -0.8, -0.4, 0]);
      await padAxes(page, 1, [0, 0.8, 0.4, 0]);
      await advance(page, 400); await neutral(page);
      const after = await actors(page);
      assert.ok(after[0].z < before[0].z - 0.5); assert.ok(after[1].z > before[1].z + 0.5);
      assert.ok(after[0].yaw > before[0].yaw); assert.ok(after[1].yaw < before[1].yaw);
      return { before, after };
    });

    for (const keyboardPlayer of [0, 1]) {
      await scenario(`Keyboard/mouse P${keyboardPlayer + 1} and controller P${2 - keyboardPlayer} route to the assigned players`, inputMethod, async page => {
        await configure(page, keyboardPlayer === 0 ? 'keyboard' : 'pad:0', keyboardPlayer === 1 ? 'keyboard' : 'pad:0');
        const before = await actors(page);
        await page.keyboard.down('w'); await padAxes(page, 0, [0, 0.8, 0, 0]);
        await advance(page, 350); await page.keyboard.up('w'); await neutral(page);
        const after = await actors(page);
        assert.ok(after[keyboardPlayer].z < before[keyboardPlayer].z - 0.5);
        assert.ok(after[1 - keyboardPlayer].z > before[1 - keyboardPlayer].z + 0.5);
        const ammo = after.map(p => p.ammo); await pressKey(page, 'Space');
        const shot = await actors(page);
        assert.equal(shot[keyboardPlayer].ammo, ammo[keyboardPlayer] - 1);
        assert.equal(shot[1 - keyboardPlayer].ammo, ammo[1 - keyboardPlayer]);
        const canvas = await page.locator('#three-canvas').boundingBox();
        const x = canvas.x + canvas.width * (keyboardPlayer === 0 ? 0.25 : 0.75);
        const y = canvas.y + canvas.height * 0.55;
        await page.mouse.move(x, y); await page.mouse.down();
        await page.mouse.move(x + 30, y, { steps: 4 }); await page.mouse.up(); await advance(page, 32);
        const aimed = await actors(page);
        assert.ok(Math.abs(aimed[keyboardPlayer].yaw - shot[keyboardPlayer].yaw) > 0.01, 'Mouse drag aims its assigned keyboard player');
        closeEnough(aimed[1 - keyboardPlayer].yaw, shot[1 - keyboardPlayer].yaw, 'Mouse must not aim the other actor', 0.000001);
      });
    }

    await scenario('Controller deadzone prevents drift and analog movement retains partial magnitude', inputMethod, async page => {
      await configure(page); const start = await actors(page);
      await padAxes(page, 0, [0.1, -0.1, 0.1, 0]); await advance(page, 240);
      const deadzone = await actors(page);
      closeEnough(deadzone[0].x, start[0].x, 'Deadzone x', 0.000001);
      closeEnough(deadzone[0].z, start[0].z, 'Deadzone z', 0.000001);
      closeEnough(deadzone[0].yaw, start[0].yaw, 'Deadzone aim', 0.000001);
      await padAxes(page, 0, [0, -0.4, 0, 0]); const beforeSlow = await actors(page);
      await advance(page, 240); const afterSlow = await actors(page); await neutral(page);
      await padAxes(page, 0, [0, -1, 0, 0]); const beforeFast = await actors(page);
      await advance(page, 240); const afterFast = await actors(page); await neutral(page);
      const slow = beforeSlow[0].z - afterSlow[0].z, fast = beforeFast[0].z - afterFast[0].z;
      assert.ok(slow > 0 && fast > slow * 1.8, `Partial stick must be slower than full stick: ${slow} vs ${fast}`);
      return { slowDistance: slow, fullDistance: fast };
    });

    await scenario('Firing and reloading consume and refill only the owning player ammunition', inputMethod, async page => {
      await configure(page); const before = await actors(page);
      await pressPad(page, 0, 7); const shot = await actors(page);
      assert.equal(shot[0].ammo, before[0].ammo - 1); assert.equal(shot[1].ammo, before[1].ammo);
      await pressPad(page, 0, 2); const reloading = await actors(page);
      assert.ok(reloading[0].reloadCd > 0); assert.equal(reloading[1].reloadCd, 0);
      await advance(page, 1400); const loaded = await actors(page);
      assert.equal(loaded[0].ammo, 28); assert.equal(loaded[1].ammo, before[1].ammo);
      await pressPad(page, 1, 7); const other = await actors(page);
      assert.equal(other[0].ammo, 28); assert.equal(other[1].ammo, before[1].ammo - 1);
    });

    await scenario('Each player can morph and anchor without replacing the other disguise', worldMethod, async page => {
      await configure(page);
      await fixture(page, () => {
        for (const [i, id] of ['naval_mine', 'coral_pod'].entries()) {
          const prop = worldProps.find(p => p.propId === id);
          Object.assign(players[i].state, { x: prop.x, z: prop.z, shield: 0 });
        }
        rivalBots.forEach(b => { b.x = 55; b.z = 55; b.isDisguised = true; });
      });
      await pressPad(page, 0, 3); await pressPad(page, 1, 3);
      let states = await actors(page);
      assert.equal(states[0].propId, 'naval_mine'); assert.equal(states[1].propId, 'coral_pod');
      assert.equal(states.every(p => p.isDisguised), true);
      await pressPad(page, 0, 12); await pressPad(page, 1, 12);
      states = await actors(page); assert.equal(states.every(p => p.isLocked), true);
      await pressPad(page, 0, 7); states = await actors(page);
      assert.equal(states[0].isDisguised, false); assert.equal(states[1].isDisguised, true);
      assert.equal(states[1].isLocked, true);
    });

    await scenario('Ability cooldowns and clone ownership stay with the acting player', inputMethod, async page => {
      await configure(page);
      await pressPad(page, 0, 5); await pressPad(page, 0, 4); await pressPad(page, 0, 0); await pressPad(page, 0, 1);
      let states = await actors(page);
      for (const field of ['decoyCd', 'sonarCd', 'dashCd', 'meleeCd']) {
        assert.ok(states[0][field] > 0, `P1 ${field} active`); assert.equal(states[1][field], 0, `P2 ${field} unaffected`);
      }
      assert.deepEqual(await page.evaluate(() => decoys.map(c => c.owner)), [0]);
      await pressPad(page, 1, 5);
      assert.deepEqual((await page.evaluate(() => decoys.map(c => c.owner))).sort(), [0, 1]);
    });

    await scenario('Fresh Start presses join two controllers without also triggering gameplay', inputMethod, async page => {
      await enableTogether(page); const before = await actors(page);
      await neutral(page); await pressPad(page, 0, 9); await neutral(page);
      await pressPad(page, 1, 9); await neutral(page);
      assert.equal(await page.locator('#input-p1').inputValue(), 'pad:0');
      assert.equal(await page.locator('#input-p2').inputValue(), 'pad:1');
      const after = await actors(page); assert.equal(after.every(p => p.joined), true);
      assert.deepEqual(after.map(p => p.ammo), before.map(p => p.ammo));
      assert.deepEqual(after.map(p => p.dashCd), [0, 0]);
    });

    await scenario('Disconnect clears held input and freezes both actors and shared simulation', inputMethod, async page => {
      await configure(page); await padAxes(page, 0, [0, -1, 0, 0]); await advance(page, 160);
      await page.evaluate(() => window.__togetherHardware.connected(0, false)); await advance(page, 32);
      const before = { actors: await actors(page), world: await world(page) };
      await padAxes(page, 1, [0, -1, 0, 0]); await advance(page, 500);
      const after = { actors: await actors(page), world: await world(page) };
      assert.deepEqual(after, before, 'Disconnected assigned controller must pause the whole simulation');
      assert.match(await page.locator('body').innerText(), /disconnect|reconnect|rejoin|controller.*lost|waiting/i);
    });

    await scenario('Rejoin with a changed controller index preserves the slot and round', inputMethod, async page => {
      await configure(page); await padAxes(page, 0, [0, -1, 0, 0]); await advance(page, 160); await neutral(page);
      await page.evaluate(() => window.__togetherHardware.connected(0, false)); await advance(page, 32);
      const frozen = await actors(page);
      await page.evaluate(() => window.__togetherHardware.connected(2, true)); await neutral(page);
      await pressPad(page, 2, 9); await neutral(page);
      assert.equal(await page.locator('#input-p1').inputValue(), 'pad:2', 'Rejoining controller must reclaim P1, not swap P2');
      assert.equal(await page.locator('#input-p2').inputValue(), 'pad:1');
      const restored = await actors(page);
      closeEnough(restored[0].x, frozen[0].x, 'Rejoin preserves P1 x');
      closeEnough(restored[0].z, frozen[0].z, 'Rejoin preserves P1 z');
      await padAxes(page, 2, [0, -1, 0, 0]); await advance(page, 200); await neutral(page);
      const moved = await actors(page); assert.ok(moved[0].z < restored[0].z - 0.5);
      closeEnough(moved[1].z, restored[1].z, 'P2 remains owned by its original controller');
    });

    await scenario('Per-player keyboard remapping routes actions and persists across page reload', inputMethod, async page => {
      await configure(page, 'pad:0', 'keyboard');
      await openControls(page); await page.locator('#controls-player').selectOption('1');
      await page.locator('#remap-action').selectOption('fire'); await page.locator('#remap-key').fill('KeyJ');
      await click(page, '#apply-key'); await closeControls(page); await neutral(page);
      let before = await actors(page); await pressKey(page, 'j'); let after = await actors(page);
      assert.equal(after[1].ammo, before[1].ammo - 1); assert.equal(after[0].ammo, before[0].ammo);
      const settings = await page.evaluate(key => JSON.parse(localStorage.getItem(key)), INPUT_SAVE);
      assert.equal(settings.keys[1].fire, 'KeyJ'); assert.equal(settings.keys[0].fire, 'Space');
      await page.reload({ waitUntil: 'load' }); await advance(page, 64); await configure(page, 'pad:0', 'keyboard');
      before = await actors(page); await pressKey(page, 'j'); after = await actors(page);
      assert.equal(after[1].ammo, before[1].ammo - 1); assert.equal(after[0].ammo, before[0].ammo);
    });

    await scenario('Per-player controller remapping leaves the other mapping intact and defaults can be restored', inputMethod, async page => {
      await configure(page); await openControls(page); await page.locator('#controls-player').selectOption('1');
      await page.locator('#remap-action').selectOption('fire'); await page.locator('#remap-button').selectOption('6');
      await click(page, '#apply-button'); await closeControls(page); await neutral(page);
      const before = await actors(page); await pressPad(page, 1, 7);
      assert.equal((await actors(page))[1].ammo, before[1].ammo, 'Old P2 fire binding must no longer fire');
      await pressPad(page, 1, 6); let after = await actors(page);
      assert.equal(after[1].ammo, before[1].ammo - 1, 'New P2 fire binding button 6 must fire');
      assert.equal(after[0].ammo, before[0].ammo, 'P2 remap must not fire P1');
      await pressPad(page, 0, 7); after = await actors(page);
      assert.equal(after[0].ammo, before[0].ammo - 1, 'P1 default button 7 must remain intact');
      await openControls(page); await click(page, '#reset-bindings'); await closeControls(page); await neutral(page, 200);
      const resetBefore = await actors(page); await pressPad(page, 1, 7);
      assert.equal((await actors(page))[1].ammo, resetBefore[1].ammo - 1, 'Reset P2 default button 7 must fire again');
    });

    await scenario('Reference-tab pause and blur clear both players held inputs', inputMethod, async page => {
      await configure(page, 'keyboard', 'pad:0');
      await page.keyboard.down('w'); await padAxes(page, 0, [0, -1, 0, 0]); await advance(page, 160);
      await click(page, '#tab-btn-design'); const pausedActors = await actors(page), pausedWorld = await world(page);
      await advance(page, 400); assert.deepEqual(await actors(page), pausedActors); assert.deepEqual(await world(page), pausedWorld);
      await page.keyboard.up('w'); await page.evaluate(() => window.__togetherHardware.neutral());
      await click(page, '#tab-btn-play'); await neutral(page); const resumed = await actors(page);
      await advance(page, 200); const still = await actors(page);
      for (const i of [0, 1]) closeEnough(still[i].z, resumed[i].z, `P${i + 1} has no tab-return drift`);
      await page.keyboard.down('w'); await padAxes(page, 0, [0, -1, 0, 0]); await advance(page, 80);
      await page.evaluate(() => window.dispatchEvent(new Event('blur')));
      await page.keyboard.up('w'); await page.evaluate(() => window.__togetherHardware.neutral());
      await advance(page, 32); const blurred = await actors(page); await advance(page, 200);
      const final = await actors(page); for (const i of [0, 1]) closeEnough(final[i].z, blurred[i].z, `P${i + 1} has no blur-return drift`);
    });

    await scenario('Portrait resizing stacks two usable views and keeps both camera aspects correct', inputMethod, async page => {
      await configure(page); await page.setViewportSize({ width: 390, height: 844 }); await advance(page, 96);
      const actual = await page.evaluate(() => {
        const canvas = document.getElementById('three-canvas');
        return { width: canvas.clientWidth, height: canvas.clientHeight, aspects: players.map(p => p.camera.aspect),
          horizontalOverflow: document.documentElement.scrollWidth > innerWidth + 1, rendered: renderer.info.render.calls > 0 };
      });
      assert.ok(actual.width > 0 && actual.height > 0); assert.equal(actual.rendered, true);
      assert.equal(actual.horizontalOverflow, false);
      for (const aspect of actual.aspects) closeEnough(aspect, actual.width / (actual.height / 2), 'Stacked viewport aspect', 0.03);
      await screenshot(page, 'together-portrait.png', 'Actual portrait two-player browser render; simulated controllers, no physical phone.');
      return actual;
    });

    await scenario('Storm and team beacon advance once per frame with two players', worldMethod, async page => {
      await configure(page);
      await fixture(page, () => {
        Object.assign(game, { collapseRadius: 94, beaconProgress: 0, objectiveDone: false });
        Object.assign(players[0].state, { x: 0, z: 14 }); Object.assign(players[1].state, { x: 6, z: 14 });
        rivalBots.forEach(b => { b.x = 55; b.z = 55; b.isDisguised = true; });
      });
      const before = await world(page); const elapsed = await advance(page, 800); const after = await world(page);
      closeEnough(after.collapseRadius, before.collapseRadius - 0.42 * elapsed, 'Storm has one shared time step', 0.015);
      await fixture(page, () => {
        Object.assign(game, { beaconProgress: 0, objectiveDone: false }); sliceLedger.COMPLETE_OBJECTIVE = false;
        Object.assign(players[0].state, { x: -1, z: -18 }); Object.assign(players[1].state, { x: 1, z: -18 });
      });
      const beaconBefore = (await world(page)).beaconProgress; const captureElapsed = await advance(page, 800);
      const captureAfter = (await world(page)).beaconProgress;
      closeEnough(captureAfter, Math.min(100, beaconBefore + 34 * captureElapsed), 'Team capture preserves one shared rate', 0.05);
      return { stormElapsedSeconds: elapsed, captureElapsedSeconds: captureElapsed };
    });

    await scenario('Legacy schema 3 restores and remains untouched by Together saves', `${inputMethod} Explicit legacy v3 storage fixture; no game state mutation.`, async page => {
      const payload = await page.evaluate(() => ({
        art: 'HADAL_TRENCH', x: 2, z: 13, yaw: 0.25, hp: 83, shield: 27, ammo: 19, magMax: 28,
        reloadCd: 0, fireCd: 0, meleeCd: 0, decoyCd: 0, sonarCd: 0, dashCd: 0,
        isDisguised: false, propId: '', isLocked: false, stillTime: 0, ambushTimer: 0,
        tidepoolWakeTimer: 0, rippleStepAccum: 0, collapseRadius: 94, beaconProgress: 0, kills: 0, objectiveDone: false,
        ledger: Object.fromEntries(SLICE_STAGES.map(stage => [stage.id, ['START_GAME', 'ENTER_LEVEL', 'SAVE'].includes(stage.id)])),
        bots: rivalBots.map(bot => Object.fromEntries(['x', 'z', 'hp', 'alive', 'isDisguised', 'exposedTimer', 'tellTimer', 'phase', 'shootCd'].map(key => [key, bot[key]]))),
        clones: [],
      }));
      const raw = JSON.stringify({ schema_version: 3, digest: sha(JSON.stringify(payload)), payload });
      await page.evaluate(({ key, raw }) => localStorage.setItem(key, raw), { key: SOLO_SAVE, raw });
      await click(page, '#btn-restore-slice'); await idle(page);
      let current = (await actors(page))[0];
      for (const field of ['x', 'z', 'yaw', 'hp', 'shield', 'ammo']) assert.equal(current[field], payload[field]);
      await configure(page); await pressPad(page, 1, 7); const together = await save(page);
      assert.equal(together.envelope.schema_version, 1); assert.equal(together.envelope.payload.mode, 'TOGETHER');
      assert.equal(await page.evaluate(key => localStorage.getItem(key), SOLO_SAVE), raw);
      await click(page, '#btn-together'); await advance(page, 32);
      assert.equal(await page.evaluate(() => coopEnabled), false);
      await click(page, '#btn-restore-slice'); await idle(page); current = (await actors(page))[0];
      for (const field of ['x', 'z', 'yaw', 'hp', 'shield', 'ammo']) assert.equal(current[field], payload[field]);
      return { legacySchema: 3, togetherSchema: together.envelope.schema_version, legacyBytesPreserved: true };
    });

    await scenario('Together save restart and restore preserve both players world rivals and owned clones', worldMethod, async page => {
      await configure(page);
      await fixture(page, () => {
        Object.assign(players[0].state, { x: 2, z: 11, yaw: 0.2, hp: 86, shield: 29, ammo: 21 });
        Object.assign(players[1].state, { x: 7, z: 12, yaw: -0.4, hp: 74, shield: 31, ammo: 17 });
        rivalBots.forEach((bot, i) => { bot.x = 50; bot.z = 50; bot.isDisguised = true; bot.alive = i !== 0; bot.hp = i === 0 ? 0 : 100; });
        Object.assign(game, { kills: 1, objectiveDone: true, beaconProgress: 67, collapseRadius: 80 });
        sliceLedger.COMPLETE_OBJECTIVE = true;
      });
      await pressPad(page, 0, 5); await pressPad(page, 1, 5);
      const { envelope } = await save(page); const expected = envelope.payload;
      assert.equal(expected.players.length, 2); assert.deepEqual(expected.clones.map(c => c.owner).sort(), [0, 1]);
      await click(page, '#btn-restart-slice'); await idle(page);
      assert.notDeepEqual(await world(page), expected.world);
      await click(page, '#btn-restore-slice'); await idle(page);
      const actual = await page.evaluate(expected => ({
        players: players.map((player, i) => Object.fromEntries(Object.keys(expected.players[i]).map(key => [key, player.state[key]]))),
        world: Object.fromEntries(Object.keys(expected.world).map(key => [key, game[key]])),
        bots: rivalBots.map((bot, i) => Object.fromEntries(Object.keys(expected.bots[i]).map(key => [key, bot[key]]))),
        clones: decoys.map(clone => Object.fromEntries(['owner', 'pid', 'x', 'z', 'ttl'].map(key => [key, clone[key]]))),
      }), expected);
      assert.deepEqual(actual.players, expected.players); assert.deepEqual(actual.world, expected.world);
      assert.deepEqual(actual.bots, expected.bots); assert.deepEqual(actual.clones, expected.clones);
    });

    await scenario('Malformed schema invalid-player and digest-corrupt Together saves cannot replace the round', `${inputMethod} Explicit corruption of the saved storage envelope, not live state.`, async page => {
      await configure(page); await padAxes(page, 1, [0, -1, 0, 0]); await advance(page, 120); await neutral(page);
      const { envelope } = await save(page); const before = { actors: await actors(page), world: await world(page) };
      const wrongSchema = structuredClone(envelope); wrongSchema.schema_version = 999;
      const invalidPlayer = structuredClone(envelope); invalidPlayer.payload.players[1].hp = 999;
      invalidPlayer.digest = sha(JSON.stringify(invalidPlayer.payload));
      const wrongDigest = structuredClone(envelope); wrongDigest.digest = '0'.repeat(64);
      for (const [name, raw] of [['malformed', '{broken'], ['schema', JSON.stringify(wrongSchema)], ['player', JSON.stringify(invalidPlayer)], ['digest', JSON.stringify(wrongDigest)]]) {
        await page.evaluate(({ key, raw }) => localStorage.setItem(key, raw), { key: COOP_SAVE, raw });
        await click(page, '#btn-restore-slice'); await idle(page);
        assert.deepEqual({ actors: await actors(page), world: await world(page) }, before, `${name} corruption must retain both actors and world`);
        assert.match(await page.locator('#hud-toast').innerText(), /invalid|no.*save|verify|unreadable/i);
      }
    });

    await scenario('Returning to Solo removes the second active view and preserves exclusive keyboard control', inputMethod, async page => {
      await configure(page, 'keyboard', 'pad:0');
      await click(page, '#btn-together'); await advance(page, 64);
      assert.equal(await page.evaluate(() => coopEnabled), false);
      assert.equal(await page.evaluate(() => players[1].joined), false);
      const before = await actors(page); await padAxes(page, 0, [0, -1, 0, 0]); await padButton(page, 0, 7, 1);
      await advance(page, 200); await neutral(page); const padIgnored = await actors(page);
      closeEnough(padIgnored[0].z, before[0].z, 'P2 device cannot move Solo player');
      assert.equal(padIgnored[0].ammo, before[0].ammo, 'P2 device cannot fire Solo weapon');
      await page.keyboard.down('w'); await advance(page, 200); await page.keyboard.up('w'); await advance(page, 32);
      assert.ok((await actors(page))[0].z < before[0].z - 0.5);
    });

    await scenario('Extra world fields cannot mask an invalid player in a correctly hashed Together save', `${inputMethod} Explicit hostile storage-envelope fixture with a valid independently calculated SHA-256.`, async page => {
      await configure(page);
      const { envelope } = await save(page);
      const before = { actors: await actors(page), world: await world(page) };
      const corrupt = structuredClone(envelope);
      corrupt.payload.players[1].hp = 'bad';
      corrupt.payload.players[1].x = 999;
      corrupt.payload.world.hp = 50;
      corrupt.payload.world.x = 0;
      corrupt.digest = sha(JSON.stringify(corrupt.payload));
      await page.evaluate(({ key, raw }) => localStorage.setItem(key, raw), { key: COOP_SAVE, raw: JSON.stringify(corrupt) });
      await click(page, '#btn-restore-slice'); await idle(page);
      assert.deepEqual({ actors: await actors(page), world: await world(page) }, before,
        'World properties must not override player validation and admit a corrupt actor');
      assert.match(await page.locator('#hud-toast').innerText(), /invalid|verify|unreadable/i);
    });

    report.summary = { total: report.results.length, passed: report.results.filter(r => r.status === 'pass').length,
      failed: report.results.filter(r => r.status === 'fail').length };
    report.source.sha256After = sourceHashes();
    report.source.stableDuringRun = JSON.stringify(report.source.sha256) === JSON.stringify(report.source.sha256After);
    assert.equal(report.source.stableDuringRun, true, 'Source changed while the browser suite was running');
    if (report.summary.failed === 0 && !filter) {
      try { report.media = await captureShowcase(); }
      catch (error) { report.media = { status: 'failed', error: error.message }; }
    } else report.media = { status: 'not-attempted', reason: filter ? 'Focused diagnostic run; no full-suite showcase claim.' : 'Repair functional failures before recording a successful showcase.' };
    report.status = report.summary.failed ? 'fail' : filter || report.media.status === 'captured' ? 'pass' : 'partial';
    process.exitCode = report.status === 'pass' ? 0 : report.status === 'partial' ? 2 : 1;
  } catch (error) {
    report.status = 'blocked'; report.error = error.stack || error.message;
    process.stderr.write(`${report.error}\n`); process.exitCode = 2;
  } finally {
    report.finishedAt = new Date().toISOString(); writeReport();
    if (browser) await browser.close();
    if (server.listening) await new Promise(resolve => server.close(resolve));
    process.stdout.write(`Together browser result: ${report.status}; ${JSON.stringify(report.summary || {})}\n`);
  }
})();
