#!/usr/bin/env node
'use strict';

// Real production server + Chromium/WebGL. Gamepads are explicitly simulated
// navigator.getGamepads() fixtures; this does not certify physical controllers.
// Historical pre-redesign runs remain under artifacts/together-proof/baseline-20
// and in Git. This harness targets the approved ABYSSAL HUNTERS runtime.
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { createServer } = require('../server.js');
const root = path.resolve(__dirname, '..');
const SOLO_SAVE = 'dead_ringer_abyssal_hunters_solo_v1';
const COOP_SAVE = 'dead_ringer_abyssal_hunters_together_v1';
const LEGACY_SOLO_SAVE = 'dead_ringer_hadal_slice01_save_v3';
const LEGACY_COOP_SAVE = 'dead_ringer_hadal_together_save_v1';
const INPUT_SAVE = 'dead_ringer_hadal_input_v1';
const WORLD_FIELDS = ['collapseRadius', 'beaconProgress', 'kills', 'objectiveDone', 'cellCarrier', 'cellX', 'cellZ', 'cellRecovered', 'failed', 'elapsed'];
const sha = value => crypto.createHash('sha256').update(value).digest('hex');
const git = args => {
  try { return execFileSync('git', args, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); }
  catch (_) { return null; }
};
function sourceHashes() {
  const paths = ['index.html', 'server.js', 'package.json', 'scripts/browser-together.cjs', 'scripts/browser-hunters.cjs', 'scripts/verify-dead-ringer.cjs'];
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
  return Object.fromEntries(paths.filter(file => fs.existsSync(path.join(root, file))).sort()
    .map(file => [file, sha(fs.readFileSync(path.join(root, file)))]));
}

function installGamepadFixtures() {
  const makePad = index => ({
    id: 'Xbox Wireless Controller — SIMULATED TEST DEVICE', index,
    connected: true, mapping: 'standard', timestamp: 0, axes: [0, 0, 0, 0],
    buttons: Array.from({ length: 17 }, () => ({ pressed: false, touched: false, value: 0 })),
  });
  const pads = [makePad(0), makePad(1)];
  const device = index => {
    if (!pads[index]) { pads[index] = makePad(index); pads[index].connected = false; }
    return pads[index];
  };
  Object.defineProperty(navigator, 'getGamepads', {
    configurable: true, value: () => pads.map(pad => pad?.connected ? pad : null),
  });
  window.__togetherHardware = {
    axes(index, axes) { const pad = device(index); pad.axes = [...axes]; pad.timestamp = performance.now(); },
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
      const event = new Event(connected ? 'gamepadconnected' : 'gamepaddisconnected');
      Object.defineProperty(event, 'gamepad', { value: pad }); window.dispatchEvent(event);
    },
  };
}
const closeEnough = (actual, expected, message, tolerance = 0.025) =>
  assert.ok(Number.isFinite(actual) && Math.abs(actual - expected) <= tolerance, `${message}: expected ${expected}, actual ${actual}`);
async function advance(page, milliseconds = 64) {
  const before = await page.evaluate(() => lastTs);
  await page.clock.runFor(milliseconds);
  const after = await page.evaluate(() => lastTs);
  return (after - before) / 1000;
}
async function click(page, selector) {
  const item = page.locator(selector);
  assert.equal(await item.isVisible(), true, `${selector} must be visible before the public UI action`);
  assert.equal(await item.isEnabled(), true, `${selector} must be enabled`);
  let box = await item.boundingBox();
  const viewport = page.viewportSize();
  assert.ok(box && box.width > 0 && box.height > 0, `${selector} needs a real hit area`);
  if (box.x < 0 || box.y < 0 || box.x + box.width > viewport.width || box.y + box.height > viewport.height) {
    await item.evaluate(element => element.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' }));
    box = await item.boundingBox();
  }
  const point = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  const reachable = await page.evaluate(({ selector, point }) => {
    const target = document.querySelector(selector), hit = document.elementFromPoint(point.x, point.y);
    return Boolean(target && hit && (target === hit || target.contains(hit)));
  }, { selector, point });
  assert.equal(reachable, true, `${selector} must be unobstructed at its actual click position`);
  // The browser clock is paused deliberately. A coordinate click avoids a
  // Playwright scroll/stability wait that otherwise waits for a frozen RAF;
  // visibility, enabled state and the real hit target are still asserted.
  await page.mouse.click(point.x, point.y);
}
async function blurControl(page) { await page.locator('#three-canvas').focus(); }
async function neutral(page, milliseconds = 64) {
  await page.evaluate(() => window.__togetherHardware.neutral());
  await advance(page, milliseconds);
}
async function inputReady(page) {
  // Clearing controls intentionally disarms controllers. Wait for the actual
  // router neutral handshake rather than guessing a fixed delay after a dialog.
  await page.evaluate(() => window.__togetherHardware.neutral());
  let latest;
  for (let attempt = 0; attempt < 30; attempt++) {
    await advance(page, 32);
    latest = await page.evaluate(() => inputRouter.snapshot());
    const slots = latest.slots.filter(slot => slot.kind === 'gamepad' && slot.connected && !slot.needsConfirmation);
    if (slots.every(slot => slot.neutralReady)) {
      await advance(page, 32);
      const confirmed = await page.evaluate(() => inputRouter.snapshot());
      if (confirmed.slots.filter(slot => slot.kind === 'gamepad' && slot.connected && !slot.needsConfirmation).every(slot => slot.neutralReady)) return confirmed;
    }
  }
  throw new Error(`Controller assignment did not become neutral-ready: ${JSON.stringify(latest)}`);
}
async function padAxes(page, index, axes) {
  await page.evaluate(({ index, axes }) => window.__togetherHardware.axes(index, axes), { index, axes });
}
async function padButton(page, index, button, value) {
  await page.evaluate(({ index, button, value }) => window.__togetherHardware.button(index, button, value), { index, button, value });
}
async function pressPad(page, index, button) {
  await padButton(page, index, button, 1); await advance(page, 32);
  await padButton(page, index, button, 0); await advance(page, 32);
}
async function pressKey(page, key) {
  await blurControl(page); await page.keyboard.down(key); await advance(page, 32);
  await page.keyboard.up(key); await advance(page, 32);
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
    hp: player.state.hp, shield: player.state.shield, ammo: player.state.ammo, magMax: player.state.magMax,
    bracing: player.state.bracing, surgeCd: player.state.surgeCd, noiseTimer: player.state.noiseTimer,
    fireCd: player.state.fireCd, reloadCd: player.state.reloadCd, meleeCd: player.state.meleeCd,
    decoyCd: player.state.decoyCd, sonarCd: player.state.sonarCd, dashCd: player.state.dashCd,
  })));
}
async function world(page) {
  return page.evaluate(fields => Object.fromEntries(fields.map(field => [field, game[field]])), WORLD_FIELDS);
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
  if (await page.locator('#controls-dialog').isVisible()) {
    await page.evaluate(() => {
      window.__proofControlsClosed = false;
      document.getElementById('controls-dialog').addEventListener('close', () => { window.__proofControlsClosed = true; }, { once: true });
    });
    await click(page, '#close-controls');
    let closed = false;
    for (let attempt = 0; attempt < 20; attempt++) {
      await advance(page, 16);
      closed = await page.evaluate(() => !document.getElementById('controls-dialog').open && window.__proofControlsClosed);
      if (closed) break;
    }
    assert.equal(closed, true, 'Native controls close event must finish before inputs are re-armed');
  }
  await blurControl(page);
}
async function configure(page, p1 = 'pad:0', p2 = 'pad:1') {
  await enableTogether(page); await openControls(page);
  await page.locator('#input-p1').selectOption('none'); await page.locator('#input-p2').selectOption('none');
  await page.locator('#input-p1').selectOption(p1); await page.locator('#input-p2').selectOption(p2);
  await closeControls(page); const input = await inputReady(page);
  assert.equal(await page.locator('#input-p1').inputValue(), p1);
  assert.equal(await page.locator('#input-p2').inputValue(), p2);
  const states = await actors(page);
  assert.equal(states[0].joined, true, 'P1 must be an active actor');
  assert.equal(states[1].joined, true, 'P2 must be an active actor');
  return input;
}
async function fixture(page, fn, arg) {
  await click(page, '#tab-btn-design'); await page.evaluate(fn, arg);
  await click(page, '#tab-btn-play'); await inputReady(page);
}
async function save(page, key = COOP_SAVE) {
  await click(page, '#btn-save-slice'); await idle(page);
  const raw = await page.evaluate(key => localStorage.getItem(key), key);
  assert.ok(raw, `Save should write ${key}`);
  const envelope = JSON.parse(raw);
  assert.equal(envelope.digest, sha(JSON.stringify(envelope.payload)), 'Snapshot digest must independently match its payload');
  return { raw, envelope };
}
async function ready(page, origin) {
  await page.goto(origin, { waitUntil: 'load' });
  await page.waitForFunction(() => typeof renderer !== 'undefined' && renderer && renderer.info.render.calls > 0,
    null, { timeout: 15000 });
}
async function touchHold(page, milliseconds, controlled = true) {
  const zone = await page.locator('#joy-zone').boundingBox();
  assert.ok(zone && zone.width > 0, 'Touch joystick must have a usable hit area');
  const x = zone.x + zone.width / 2, y = zone.y + zone.height / 2;
  const cdp = await page.context().newCDPSession(page);
  try {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y, id: 0 }] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y - Math.min(38, zone.height * 0.3), id: 0 }] });
    if (controlled) await advance(page, milliseconds); else await page.waitForTimeout(milliseconds);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    if (controlled) await advance(page, 32);
  } finally { await cdp.detach(); }
}

function createHarness(name) {
  const prefix = name === 'hunters' ? 'HUNTERS' : 'TOGETHER';
  const phase = (process.env[`${prefix}_PHASE`] || '').replace(/[^a-z0-9_-]/gi, '');
  const filter = process.env[`${prefix}_TEST_FILTER`] ? new RegExp(process.env[`${prefix}_TEST_FILTER`], 'i') : null;
  const output = path.join(root, 'artifacts', name === 'hunters' ? 'hunters-proof' : 'together-proof/hunters');
  const reportPath = path.join(output, `${name}-results${phase ? '-' + phase : ''}.json`);
  fs.mkdirSync(output, { recursive: true });
  const report = {
    project: 'DEAD RINGER: HADAL // TRENCH — ABYSSAL HUNTERS', suite: name,
    startedAt: new Date().toISOString(), status: 'running', phase: phase || 'current', testFilter: filter?.source || null,
    scope: 'Actual production server and Chromium/WebGL; simulated gamepad hardware and automated keyboard/pointer/touch input. Controlled time and world fixtures are identified per test. No physical controller, Bluetooth, native engine or physical device certification.',
    source: { commit: git(['rev-parse', 'HEAD']), workingTree: git(['status', '--porcelain']), sha256: sourceHashes() },
    results: [], screenshots: [], media: null,
  };
  const writeReport = () => fs.writeFileSync(reportPath, JSON.stringify(report, null, 2) + '\n');
  const server = createServer();
  let browser, origin, launchBrowser;
  async function monitor(page, errors, external) {
    page.on('pageerror', error => errors.push({ type: 'pageerror', message: error.message }));
    page.on('console', message => { if (message.type() === 'error') errors.push({ type: 'console', message: message.text() }); });
    page.on('response', response => { if (response.status() >= 400) errors.push({ type: 'http', url: response.url(), status: response.status() }); });
    page.on('requestfailed', request => errors.push({ type: 'requestfailed', url: request.url(), message: request.failure()?.errorText }));
    await page.route('**/*', route => {
      const url = route.request().url();
      if (url.startsWith(origin + '/') || url.startsWith('data:') || url.startsWith('blob:')) return route.continue();
      external.push(url); return route.abort('blockedbyclient');
    });
  }
  async function screenshot(page, filename, label) {
    await advance(page, 32);
    const file = `${phase ? phase + '-' : ''}${filename}`;
    await page.screenshot({ path: path.join(output, file), fullPage: true });
    report.screenshots.push({ file, label, sha256: sha(fs.readFileSync(path.join(output, file))) });
  }
  async function scenario(title, method, test, options = {}) {
    if (filter && !filter.test(title)) return;
    const entry = { name: title, method, status: 'running', startedAt: new Date().toISOString() };
    const errors = [], external = [];
    let context, page;
    try {
      if (!browser || !browser.isConnected()) browser = await launchBrowser();
      context = await browser.newContext({ viewport: options.viewport || { width: 1280, height: 800 },
        deviceScaleFactor: 1, hasTouch: Boolean(options.mobile), isMobile: Boolean(options.mobile) });
      await context.addInitScript(installGamepadFixtures);
      if (options.init) await context.addInitScript(options.init);
      page = await context.newPage(); await monitor(page, errors, external);
      await page.clock.install({ time: new Date('2026-12-13T00:00:00Z') });
      if (options.noWebGL) await page.goto(origin, { waitUntil: 'load' }); else await ready(page, origin);
      if (!options.noWebGL && !options.keepPreset) await page.locator('#tier-select').selectOption('FOLD_SAFE');
      if (name === 'together' && !options.noWebGL) {
        await page.evaluate(() => {
          const render = renderer.render;
          renderer.render = function (...args) {
            const result = render.apply(this, args);
            // Complete the actual draw before the controlled clock submits the
            // next one. This changes no game state, input, dt or runFor duration.
            this.getContext().finish();
            return result;
          };
        });
        entry.renderSynchronization = 'Real WebGL finish after each view render; controlled tests only. Normal-clock recordings do not install this hook.';
      }
      entry.graphics = options.noWebGL ? { unavailable: true, injected: true } : await page.evaluate(() => ({
        tier: document.getElementById('tier-select').value, pixelRatio: renderer.getPixelRatio(), shadows: renderer.shadowMap.enabled,
      }));
      const clockNow = await page.evaluate(() => Date.now());
      // Allow a browser/host round-trip before pausing. Jumping the controlled
      // clock runs one capped game step; it does not simulate a minute of play.
      await page.clock.pauseAt(new Date(clockNow + 60000));
      if (!options.noWebGL) await inputReady(page);
      const detail = await test(page); if (detail !== undefined) entry.detail = detail;
      const expectedErrors = options.expectedConsole ? errors.filter(error => error.type === 'console' && options.expectedConsole.test(error.message)) : [];
      if (expectedErrors.length) entry.expectedErrors = expectedErrors;
      assert.deepEqual(errors.filter(error => !expectedErrors.includes(error)), [], 'No unexpected application or asset errors');
      assert.deepEqual(external, [], 'The local game must not need external requests');
      entry.status = 'pass'; process.stdout.write(`PASS ${title}\n`);
    } catch (error) {
      entry.status = 'fail'; entry.error = error.message; entry.stack = error.stack;
      process.stdout.write(`FAIL ${title}: ${error.message}\n`);
      if (page && !page.isClosed()) {
        const file = `${phase ? phase + '-' : ''}failure-${String(report.results.length + 1).padStart(2, '0')}.png`;
        try { await page.screenshot({ path: path.join(output, file), fullPage: true }); entry.screenshot = file; } catch (_) {}
        try { entry.visibleText = (await page.locator('body').innerText()).slice(0, 7000); } catch (_) {}
        try { entry.inputSnapshot = await page.evaluate(() => inputRouter.snapshot()); } catch (_) {}
        try { entry.inputTrace = await page.evaluate(() => window.__proofInputTrace || []); } catch (_) {}
        try { entry.actorSnapshot = await actors(page); entry.worldSnapshot = await world(page); } catch (_) {}
      }
    } finally {
      entry.errors = errors; entry.externalRequests = external; entry.finishedAt = new Date().toISOString();
      report.results.push(entry); writeReport();
      if (context) await context.close().catch(error => { entry.contextCloseError = error.message; });
      if (name === 'together' && browser) {
        await browser.close().catch(error => { entry.browserCloseError = error.message; });
        browser = null;
      }
    }
  }
  async function startAudioCapture(page) {
    await page.locator('#joy-zone').click();
    return page.evaluate(() => {
      const context = typeof Sfx !== 'undefined' ? Sfx.ctx : null;
      if (!context || !window.MediaRecorder || !MediaRecorder.isTypeSupported('audio/webm;codecs=opus')) {
        return { available: false, reason: 'The runtime Web Audio output cannot be captured in this browser.' };
      }
      const destination = context.createMediaStreamDestination();
      const nativeConnect = AudioNode.prototype.connect;
      const recorder = new MediaRecorder(destination.stream, { mimeType: 'audio/webm;codecs=opus' });
      const proof = { recorder, chunks: [], destination, nativeConnect, startedAt: Date.now(), tappedConnections: 0 };
      AudioNode.prototype.connect = function (target, ...args) {
        const value = nativeConnect.call(this, target, ...args);
        if (this.context === context && target === context.destination) {
          nativeConnect.call(this, destination); proof.tappedConnections += 1;
        }
        return value;
      };
      recorder.ondataavailable = event => { if (event.data.size) proof.chunks.push(event.data); };
      recorder.start(250); window.__huntersAudioProof = proof;
      return { available: true, startedAt: proof.startedAt, contextState: context.state,
        method: 'Parallel MediaStreamDestination tap of real game Web Audio output' };
    });
  }
  async function finishAudioCapture(page, initial, filename) {
    assert.equal(initial.available, true, initial.reason || 'Web Audio capture must be available');
    const recorded = await page.evaluate(async () => {
      const proof = window.__huntersAudioProof;
      await new Promise(resolve => { proof.recorder.addEventListener('stop', resolve, { once: true }); proof.recorder.stop(); });
      AudioNode.prototype.connect = proof.nativeConnect;
      const bytes = new Uint8Array(await new Blob(proof.chunks, { type: 'audio/webm;codecs=opus' }).arrayBuffer());
      let binary = ''; for (let i = 0; i < bytes.length; i += 32768) binary += String.fromCharCode(...bytes.subarray(i, i + 32768));
      return { base64: btoa(binary), bytes: bytes.length, startedAt: proof.startedAt, stoppedAt: Date.now(), tappedConnections: proof.tappedConnections };
    });
    fs.writeFileSync(path.join(output, filename), Buffer.from(recorded.base64, 'base64'));
    const { base64, ...metadata } = recorded;
    assert.ok(recorded.tappedConnections > 0 && recorded.bytes > 1000, 'Actual game output connections must produce recorded audio bytes');
    return { ...initial, ...metadata, file: filename, sha256: sha(fs.readFileSync(path.join(output, filename))),
      scope: 'Actual game-generated Web Audio; physical-speaker quality is unverified.' };
  }
  async function captureShowcase(together) {
    const capture = async mobile => {
      const suffix = mobile ? 'phone' : 'desktop';
      const stem = `${name}-${suffix}${phase ? '-' + phase : ''}`;
      const viewport = mobile ? { width: 390, height: 844 } : { width: 1280, height: 800 };
      const context = await browser.newContext({ viewport, deviceScaleFactor: 1, hasTouch: mobile, isMobile: mobile,
        recordVideo: { dir: output, size: viewport } });
      await context.addInitScript(installGamepadFixtures);
      const videoStartedAt = Date.now();
      const page = await context.newPage(); const video = page.video(); const errors = [], external = [];
      const events = []; let audio;
      const note = async label => events.push({ label, wallTime: Date.now(), actors: await actors(page), world: await world(page) });
      const realNeutral = async () => {
        await page.evaluate(() => window.__togetherHardware.neutral());
        await blurControl(page);
        await page.waitForFunction(() => inputRouter.snapshot().slots.filter(s => s.kind === 'gamepad' && s.connected && !s.needsConfirmation).every(s => s.neutralReady));
      };
      const realButton = async (index, button) => {
        await padButton(page, index, button, 1); await page.waitForTimeout(100);
        await padButton(page, index, button, 0); await page.waitForTimeout(250);
      };
      const controllerTravel = async (targetX, targetZ, stopForCell = false) => {
        const deadline = Date.now() + 45000;
        try {
          while (Date.now() < deadline) {
            const current = await page.evaluate(() => ({ x: game.x, z: game.z, yaw: game.yaw, hp: game.hp, failed: game.failed, carrier: game.cellCarrier }));
            assert.ok(!current.failed && current.hp > 0, 'The recorded hunter must survive the actual mission');
            const dx = targetX - current.x, dz = targetZ - current.z, distance = Math.hypot(dx, dz);
            if (stopForCell ? current.carrier === 0 : distance < 1.5) return;
            const forward = (-Math.sin(current.yaw) * dx - Math.cos(current.yaw) * dz) / Math.max(distance, 1);
            const strafe = (Math.cos(current.yaw) * dx - Math.sin(current.yaw) * dz) / Math.max(distance, 1);
            await padAxes(page, 0, [strafe, -forward, 0, 0]); await page.waitForTimeout(100);
          }
          throw new Error('Recorded controller traversal did not reach the real mission target within 45 seconds.');
        } finally { await page.evaluate(() => window.__togetherHardware.neutral()); }
      };
      try {
        await monitor(page, errors, external); await ready(page, origin);
        audio = await startAudioCapture(page);
        if (together) {
          await page.locator('#btn-together').click(); await page.locator('#btn-controls').click();
          await page.locator('#input-p1').selectOption('none'); await page.locator('#input-p2').selectOption('none');
          await page.locator('#input-p1').selectOption(mobile ? 'keyboard' : 'pad:0');
          await page.locator('#input-p2').selectOption(mobile ? 'pad:0' : 'pad:1');
          await page.waitForTimeout(400); await page.locator('#close-controls').click(); await realNeutral();
        }
        await note('Live scene ready; recording uses normal time and public input only.');
        if (mobile) {
          const before = (await actors(page))[0];
          if (together) await padAxes(page, 0, [0.4, -0.6, 0, 0]);
          await touchHold(page, 1600, false); await page.evaluate(() => window.__togetherHardware.neutral());
          const after = (await actors(page))[0];
          assert.ok(Math.hypot(after.x - before.x, after.z - before.z) > 0.5, 'Showcase touch joystick must actually move the player');
          await page.locator('#act-sonar').tap(); await page.waitForTimeout(700);
          await page.locator('#act-fire').tap(); await page.waitForTimeout(400);
          await page.locator('#act-morph').tap(); await page.waitForTimeout(700);
          await page.locator('#act-decoy').tap(); await page.waitForTimeout(1200);
          await touchHold(page, 1100, false); await page.waitForTimeout(800);
        } else if (together) {
          await padAxes(page, 0, [-0.3, -0.8, 0, 0]); await padAxes(page, 1, [0.3, -0.8, 0, 0]);
          await page.waitForTimeout(1600); await realNeutral(); await note('Two simulated controllers moved two actual actors.');
          await realButton(0, 4); await realButton(1, 5);
          await padButton(page, 0, 7, 1); await padButton(page, 1, 7, 1); await page.waitForTimeout(900); await realNeutral();
          await realButton(0, 3); await realButton(1, 12); await page.waitForTimeout(700);
          await page.locator('#btn-controls').click(); await page.locator('#input-p2').selectOption('keyboard');
          await page.waitForTimeout(400); await page.locator('#close-controls').click(); await realNeutral();
          await page.keyboard.down('w'); await padAxes(page, 0, [0, 0.6, 0, 0]);
          await page.waitForTimeout(1000); await page.keyboard.up('w'); await realNeutral();
          await page.keyboard.press('q'); await page.waitForTimeout(700); await note('Keyboard P2 and simulated controller P1 retained independent ownership.');
        } else {
          await blurControl(page); await page.keyboard.down('w');
          await page.waitForFunction(() => game.z < 3, null, { timeout: 12000 }); await page.keyboard.up('w');
          await page.keyboard.press('f'); await page.waitForTimeout(700);
          await page.keyboard.down('Space'); await page.waitForTimeout(850); await page.keyboard.up('Space');
          await page.keyboard.press('q'); await page.waitForTimeout(700);
          await page.keyboard.press('e'); await page.waitForTimeout(600);
          await page.keyboard.press('l'); await page.waitForTimeout(800);
          await page.keyboard.press('Shift'); await page.waitForTimeout(800);
        }
        if (!mobile) {
          await note('Starting ordinary-input relay recovery and extraction.');
          if (together) {
            await controllerTravel(0, -18, true);
            assert.equal((await world(page)).cellCarrier, 0);
            await note('P1 recovered the cell through actual movement.');
            await controllerTravel(0, 14);
          } else {
            await blurControl(page); await page.keyboard.down('w');
            try { await page.waitForFunction(() => game.cellCarrier === 0 || game.failed, null, { timeout: 45000 }); }
            finally { await page.keyboard.up('w'); }
            assert.equal((await world(page)).cellCarrier, 0, 'Solo recording must actually recover the relay cell');
            await note('Solo hunter recovered the cell through actual movement.');
            await page.keyboard.down('s'); await page.keyboard.down('Space');
            try { await page.waitForFunction(() => game.z > 12.5 || game.failed, null, { timeout: 45000 }); }
            finally { await page.keyboard.up('s'); await page.keyboard.up('Space'); }
          }
          await page.waitForFunction(() => game.objectiveDone || game.failed, null, { timeout: 30000 });
          assert.equal((await world(page)).objectiveDone, true, 'Continuous desktop recording must finish the real extraction');
          await note('Extraction completed in genuine continuous gameplay.');
          await page.waitForTimeout(1500);
        }
        await note('Continuous gameplay interactions finished.');
        const file = `${stem}.png`;
        await page.screenshot({ path: path.join(output, file), fullPage: true });
        report.screenshots.push({ file, label: `Actual ${mobile ? 'emulated phone' : 'desktop'} ${together ? 'two-player' : 'Solo'} runtime. Normal time; automated inputs; gamepads simulated; no direct actor/world fixtures.`, sha256: sha(fs.readFileSync(path.join(output, file))) });
        audio = await finishAudioCapture(page, audio, `${stem}-audio.webm`);
        assert.deepEqual(errors, [], 'Showcase must have no application/asset errors');
        assert.deepEqual(external, [], 'Showcase must not make external requests');
      } finally { await context.close(); }
      const rawPath = await video.path(), filename = `${stem}.webm`, destination = path.join(output, filename);
      if (rawPath !== destination) fs.renameSync(rawPath, destination);
      assert.ok(fs.statSync(destination).size > 1000, 'Real recording must contain video bytes');
      return { viewport, video: filename, bytes: fs.statSync(destination).size, sha256: sha(fs.readFileSync(destination)),
        videoStartedAt, audio, audioOffsetMs: Math.max(0, audio.startedAt - videoStartedAt),
        synchronization: 'Approximate wall-clock offset between Playwright video start and independent real Web Audio capture.', missionCompleted: !mobile, events,
        scope: 'Continuous real browser recording. Normal clock, public keyboard/pointer/touch inputs and explicitly simulated controllers. No generated frames or direct actor/world changes.' };
    };
    return { status: 'captured', desktop: await capture(false), phone: await capture(true), physicalDeviceTested: false };
  }
  async function execute(runScenarios) {
    try {
      const lookup = [root, process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES].filter(Boolean);
      const playwright = require(require.resolve('playwright', { paths: lookup }));
      const executable = process.env.CHROMIUM_EXECUTABLE_PATH || '/tmp/chromium';
      launchBrowser = () => playwright.chromium.launch({ executablePath: executable, headless: true,
        args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-dev-shm-usage'] });
      browser = await launchBrowser();
      report.environment = { browser: await browser.version(), executable, node: process.version, platform: process.platform,
        rendering: 'Chromium software WebGL / SwiftShader', input: 'Simulated standard gamepads; Playwright keyboard/pointer and CDP touch',
        functionalGraphics: 'Supported Low (FOLD_SAFE) preset selected through the public UI; initial visual, portrait and preset checks retain their startup preset. Desktop recordings use Balanced; phone recordings use the automatic phone preset.',
        isolation: name === 'together' ? 'Fresh Chromium process per scenario; real WebGL completion after each controlled view draw. No game timing or input assertions changed.' : 'Fresh browser context per scenario.',
        physicalControllersTested: false, bluetoothTested: false, physicalDeviceTested: false, nativeEngineTested: false };
      await new Promise((resolve, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', resolve); });
      origin = `http://127.0.0.1:${server.address().port}`;
      await runScenarios();
      report.summary = { total: report.results.length, passed: report.results.filter(r => r.status === 'pass').length,
        failed: report.results.filter(r => r.status === 'fail').length };
      assert.ok(report.summary.total > 0, 'The requested filter must execute at least one real scenario');
      report.source.sha256AfterTests = sourceHashes();
      assert.deepEqual(report.source.sha256AfterTests, report.source.sha256, 'Source changed while the browser tests ran');
      if (report.summary.failed === 0 && !filter && process.env.DEAD_RINGER_SKIP_CAPTURE !== '1') {
        try {
          if (browser) await browser.close();
          browser = await launchBrowser();
          report.media = await captureShowcase(name === 'together');
        }
        catch (error) { report.media = { status: 'failed', error: error.stack || error.message }; }
      } else report.media = { status: 'not-attempted', reason: filter ? 'Focused diagnostic run.' : report.summary.failed ? 'Repair functional failures before recording a successful showcase.' : 'Capture was explicitly disabled for this functional run.' };
      report.source.sha256After = sourceHashes();
      report.source.stableDuringRun = JSON.stringify(report.source.sha256) === JSON.stringify(report.source.sha256After);
      assert.equal(report.source.stableDuringRun, true, 'Source changed during the suite or media capture');
      report.status = report.summary.failed ? 'fail' : filter || report.media.status === 'captured' ? 'pass' : 'partial';
      process.exitCode = report.status === 'pass' ? 0 : report.status === 'partial' ? 2 : 1;
    } catch (error) {
      report.status = 'blocked'; report.error = error.stack || error.message;
      process.stderr.write(`${report.error}\n`); process.exitCode = 2;
    } finally {
      report.finishedAt = new Date().toISOString(); writeReport();
      if (browser) await browser.close(); if (server.listening) await new Promise(resolve => server.close(resolve));
      process.stdout.write(`${name} browser result: ${report.status}; ${JSON.stringify(report.summary || {})}\n`);
    }
    return report;
  }
  return { report, output, scenario, screenshot, execute };
}

async function runTogether() {
  const h = createHarness('together');
  const inputMethod = 'Public UI and simulated standard gamepads; controlled browser clock; read-only gameplay assertions.';
  const worldMethod = `${inputMethod} Explicit actor/bot/world boundary fixtures while the Design tab is paused.`;
  await h.execute(async () => {
    await h.scenario('Together creates two separate rendered hunter operators cameras and state', inputMethod, async page => {
      await configure(page);
      const actual = await page.evaluate(() => ({
        count: players.length, ids: players.map(p => p.id), joined: players.map(p => p.joined),
        separateStates: players[0].state !== players[1].state,
        separateGroups: players[0].group !== players[1].group,
        separateCameras: players[0].camera !== players[1].camera,
        inScene: players.every(p => p.group?.parent === scene && p.group.visible),
        noPropForm: players.every(p => !('isDisguised' in p.state) && !('propId' in p.state) && !('isLocked' in p.state)),
        renderCalls: renderer.info.render.calls,
      }));
      assert.equal(actual.count, 2); assert.deepEqual(actual.ids, [0, 1]); assert.deepEqual(actual.joined, [true, true]);
      assert.equal(actual.separateStates && actual.separateGroups && actual.separateCameras && actual.inScene && actual.noPropForm, true);
      assert.ok(actual.renderCalls > 0);
      await page.evaluate(() => {
        const original = renderer.render; window.__proofRender = { original, cameras: [] };
        renderer.render = function (sceneArg, cameraArg) {
          window.__proofRender.cameras.push(players.findIndex(p => p.camera === cameraArg));
          return original.call(this, sceneArg, cameraArg);
        };
      });
      await advance(page, 32);
      const cameras = await page.evaluate(() => {
        const observation = window.__proofRender; renderer.render = observation.original; delete window.__proofRender;
        return [...new Set(observation.cameras)].sort();
      });
      assert.deepEqual(cameras, [0, 1], 'Both actual cameras must render');
      assert.equal(await page.evaluate(() => inputRouter.snapshot().keyboardOwner), null);
      const pointerBefore = await actors(page);
      const box = await page.locator('#three-canvas').boundingBox();
      await page.mouse.move(box.x + box.width * 0.4, box.y + box.height * 0.5);
      await page.mouse.down(); await page.mouse.move(box.x + box.width * 0.4 + 40, box.y + box.height * 0.5); await page.mouse.up();
      await pressKey(page, 'Space'); const pointerAfter = await actors(page);
      for (const id of [0, 1]) {
        assert.equal(pointerAfter[id].ammo, pointerBefore[id].ammo, 'No keyboard owner means pointer/key fire is rejected');
        closeEnough(pointerAfter[id].yaw, pointerBefore[id].yaw, 'No keyboard owner means pointer aim is rejected', 0.000001);
      }
      await h.screenshot(page, 'together-two-operators.png', 'Actual redesigned two-player scene; simulated controller hardware and controlled time.');
      return { ...actual, cameras };
    }, { keepPreset: true });
    await h.scenario('Two controllers move and aim two actors independently at the same time', inputMethod, async page => {
      await configure(page); const before = await actors(page);
      await padAxes(page, 0, [0, -0.8, -0.4, 0]); await padAxes(page, 1, [0, 0.8, 0.4, 0]);
      await advance(page, 400); await neutral(page); const after = await actors(page);
      assert.ok(after[0].z < before[0].z - 0.5); assert.ok(after[1].z > before[1].z + 0.5);
      assert.ok(after[0].yaw > before[0].yaw); assert.ok(after[1].yaw < before[1].yaw); return { before, after };
    });
    for (const keyboardPlayer of [0, 1]) {
      await h.scenario(`Keyboard/mouse P${keyboardPlayer + 1} and controller P${2 - keyboardPlayer} retain assigned ownership`, inputMethod, async page => {
        await configure(page, keyboardPlayer === 0 ? 'keyboard' : 'pad:0', keyboardPlayer === 1 ? 'keyboard' : 'pad:0');
        const before = await actors(page);
        await page.keyboard.down('w'); await padAxes(page, 0, [0, 0.8, 0, 0]); await advance(page, 350);
        await page.keyboard.up('w'); await neutral(page); const after = await actors(page);
        assert.ok(after[keyboardPlayer].z < before[keyboardPlayer].z - 0.5);
        assert.ok(after[1 - keyboardPlayer].z > before[1 - keyboardPlayer].z + 0.5);
        await pressKey(page, 'Space'); const shot = await actors(page);
        assert.equal(shot[keyboardPlayer].ammo, after[keyboardPlayer].ammo - 1);
        assert.equal(shot[1 - keyboardPlayer].ammo, after[1 - keyboardPlayer].ammo);
        const canvas = await page.locator('#three-canvas').boundingBox();
        const x = canvas.x + canvas.width * (keyboardPlayer === 0 ? 0.25 : 0.75), y = canvas.y + canvas.height * 0.55;
        await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + 30, y, { steps: 4 });
        await page.mouse.up(); await advance(page, 32); const aimed = await actors(page);
        assert.ok(Math.abs(aimed[keyboardPlayer].yaw - shot[keyboardPlayer].yaw) > 0.01, 'Mouse drag must aim its assigned actor');
        closeEnough(aimed[1 - keyboardPlayer].yaw, shot[1 - keyboardPlayer].yaw, 'Mouse must not aim the other actor', 0.000001);
      });
    }
    await h.scenario('Controller deadzone prevents drift and retains proportional analog movement', inputMethod, async page => {
      await configure(page); const start = await actors(page);
      await padAxes(page, 0, [0.1, -0.1, 0.1, 0]); await advance(page, 240); const quiet = await actors(page);
      for (const field of ['x', 'z', 'yaw']) closeEnough(quiet[0][field], start[0][field], `Deadzone ${field}`, 0.000001);
      await padAxes(page, 0, [0, -0.4, 0, 0]); const beforeSlow = await actors(page); await advance(page, 240);
      const afterSlow = await actors(page); await neutral(page);
      await padAxes(page, 0, [0, -1, 0, 0]); const beforeFast = await actors(page); await advance(page, 240);
      const afterFast = await actors(page); await neutral(page);
      const slow = beforeSlow[0].z - afterSlow[0].z, fast = beforeFast[0].z - afterFast[0].z;
      assert.ok(slow > 0 && fast > slow * 1.8, `Partial stick must be slower: ${slow} vs ${fast}`); return { slow, fast };
    });
    await h.scenario('Firing and reloading modify only the owning player magazine', inputMethod, async page => {
      await configure(page); const before = await actors(page); await pressPad(page, 0, 7); const shot = await actors(page);
      assert.equal(shot[0].ammo, before[0].ammo - 1); assert.equal(shot[1].ammo, before[1].ammo);
      await pressPad(page, 0, 2); const reload = await actors(page);
      assert.ok(reload[0].reloadCd > 0); assert.equal(reload[1].reloadCd, 0);
      await advance(page, 1800); const loaded = await actors(page);
      assert.equal(loaded[0].ammo, loaded[0].magMax); assert.equal(loaded[1].ammo, before[1].ammo);
      await pressPad(page, 1, 7); const other = await actors(page);
      assert.equal(other[0].ammo, loaded[0].ammo); assert.equal(other[1].ammo, before[1].ammo - 1);
    });
    await h.scenario('Pressure Surge and Brace belong to each operator without any prop transformation', worldMethod, async page => {
      await configure(page); await fixture(page, () => {
        players.forEach(p => { p.state.shield = 60; p.state.noiseTimer = 10; }); rivalBots.forEach(b => { b.mode = 'stagger'; b.staggerCd = 30; });
      });
      const before = await actors(page); await pressPad(page, 0, 3); let current = await actors(page);
      assert.ok(current[0].surgeCd > 0 && current[0].shield < before[0].shield);
      assert.equal(current[1].surgeCd, 0); assert.equal(current[1].shield, before[1].shield);
      await pressPad(page, 0, 12); current = await actors(page);
      assert.equal(current[0].bracing, true); assert.equal(current[1].bracing, false);
      await pressPad(page, 1, 3); await pressPad(page, 1, 12); current = await actors(page);
      assert.equal(current.every(p => p.bracing && p.surgeCd > 0), true);
      await padAxes(page, 0, [0, -1, 0, 0]); await advance(page, 160); await neutral(page); current = await actors(page);
      assert.equal(current[0].bracing, false, 'Moving cancels only P1 Brace'); assert.equal(current[1].bracing, true);
      assert.equal(await page.evaluate(() => players.every(p => !('propId' in p.state) && !('isDisguised' in p.state))), true);
    });
    await h.scenario('Ability cooldowns and Echo Beacon ownership remain with the acting operator', inputMethod, async page => {
      await configure(page); await pressPad(page, 0, 5); await pressPad(page, 0, 4); await pressPad(page, 0, 0); await pressPad(page, 0, 1);
      const current = await actors(page);
      for (const field of ['decoyCd', 'sonarCd', 'dashCd', 'meleeCd']) {
        assert.ok(current[0][field] > 0, `P1 ${field}`); assert.equal(current[1][field], 0, `P2 ${field} unaffected`);
      }
      assert.deepEqual(await page.evaluate(() => decoys.map(d => d.owner)), [0]);
      await pressPad(page, 1, 5); assert.deepEqual((await page.evaluate(() => decoys.map(d => d.owner))).sort(), [0, 1]);
    });
    await h.scenario('Fresh Menu presses join two simulated controllers without triggering gameplay', inputMethod, async page => {
      const before = await actors(page), startWorld = await world(page);
      await advance(page, 160); assert.ok((await world(page)).elapsed > startWorld.elapsed, 'Unassigned P2 must not freeze the running world');
      await neutral(page); await pressPad(page, 0, 9); await inputReady(page); await pressPad(page, 1, 9); await inputReady(page);
      assert.equal(await page.locator('#input-p1').inputValue(), 'pad:0'); assert.equal(await page.locator('#input-p2').inputValue(), 'pad:1');
      const after = await actors(page); assert.equal(after.every(p => p.joined), true); assert.equal(await page.evaluate(() => coopEnabled), true, 'Second Menu join enables Together');
      assert.deepEqual(after.map(p => p.ammo), before.map(p => p.ammo)); assert.deepEqual(after.map(p => p.dashCd), [0, 0]);
    });
    await h.scenario('Disconnect clears held input and freezes both actors and shared simulation', inputMethod, async page => {
      await configure(page); await padAxes(page, 0, [0, -1, 0, 0]); await advance(page, 160);
      await page.evaluate(() => window.__togetherHardware.connected(0, false)); await advance(page, 32);
      const before = { actors: await actors(page), world: await world(page) };
      await padAxes(page, 1, [0, -1, 0, 0]); await advance(page, 500);
      assert.deepEqual({ actors: await actors(page), world: await world(page) }, before);
      assert.match(await page.locator('body').innerText(), /disconnect|reconnect|rejoin|controller.*lost|waiting/i);
    });
    await h.scenario('Rejoin with a changed controller index retains player ownership and the round', inputMethod, async page => {
      await configure(page); await padAxes(page, 0, [0, -1, 0, 0]); await advance(page, 160); await neutral(page);
      await page.evaluate(() => window.__togetherHardware.connected(0, false)); await advance(page, 32); const frozen = await actors(page);
      await page.evaluate(() => window.__togetherHardware.connected(2, true)); await neutral(page);
      await pressPad(page, 2, 9); await inputReady(page);
      assert.equal(await page.locator('#input-p1').inputValue(), 'pad:2'); assert.equal(await page.locator('#input-p2').inputValue(), 'pad:1');
      const restored = await actors(page);
      closeEnough(restored[0].x, frozen[0].x, 'Rejoin P1 x'); closeEnough(restored[0].z, frozen[0].z, 'Rejoin P1 z');
      await padAxes(page, 2, [0, -1, 0, 0]); await advance(page, 200); await neutral(page); const moved = await actors(page);
      assert.ok(moved[0].z < restored[0].z - 0.5); closeEnough(moved[1].z, restored[1].z, 'P2 retains original controller');
    });
    await h.scenario('Per-player keyboard remapping persists and routes to the selected operator', inputMethod, async page => {
      await configure(page, 'pad:0', 'keyboard'); await openControls(page); await page.locator('#controls-player').selectOption('1');
      await page.locator('#remap-action').selectOption('fire'); await page.locator('#remap-key').fill('KeyJ');
      await click(page, '#apply-key'); await closeControls(page); await inputReady(page);
      let before = await actors(page); await pressKey(page, 'j'); let after = await actors(page);
      assert.equal(after[1].ammo, before[1].ammo - 1); assert.equal(after[0].ammo, before[0].ammo);
      const settings = await page.evaluate(key => JSON.parse(localStorage.getItem(key)), INPUT_SAVE);
      assert.equal(settings.keys[1].fire, 'KeyJ'); assert.equal(settings.keys[0].fire, 'Space');
      await page.reload({ waitUntil: 'load' }); await advance(page, 64); await configure(page, 'pad:0', 'keyboard');
      before = await actors(page); await pressKey(page, 'j'); after = await actors(page);
      assert.equal(after[1].ammo, before[1].ammo - 1); assert.equal(after[0].ammo, before[0].ammo);
    });
    await h.scenario('Per-player controller remapping retains the other map and reset restores selected defaults', inputMethod, async page => {
      const trace = async label => page.evaluate(label => {
        window.__proofInputTrace ||= []; window.__proofInputTrace.push({ label, state: inputRouter.snapshot(), selectedPlayer: document.getElementById('controls-player').value,
          selectedAction: document.getElementById('remap-action').value, selectedButton: document.getElementById('remap-button').value });
      }, label);
      await configure(page); await openControls(page); await page.locator('#controls-player').selectOption('1');
      await page.locator('#remap-action').selectOption('fire'); await page.locator('#remap-button').selectOption('6'); await trace('Before Apply');
      await click(page, '#apply-button'); await trace('After Apply');
      assert.equal(await page.evaluate(() => inputRouter.snapshot().bindings.buttons[1].fire), 6, 'Apply must store the new P2 button before closing');
      await closeControls(page); await inputReady(page); await trace('Closed and neutral-ready');
      const before = await actors(page); await pressPad(page, 1, 7);
      assert.equal((await actors(page))[1].ammo, before[1].ammo, 'Old P2 button must no longer fire');
      await pressPad(page, 1, 6); let after = await actors(page); await trace('New button pressed');
      assert.equal(after[1].ammo, before[1].ammo - 1, 'New P2 button 6 must fire'); assert.equal(after[0].ammo, before[0].ammo);
      await pressPad(page, 0, 7); after = await actors(page); assert.equal(after[0].ammo, before[0].ammo - 1, 'P1 button 7 remains intact');
      await openControls(page); await page.locator('#controls-player').selectOption('1'); await click(page, '#reset-bindings');
      await closeControls(page); await inputReady(page); await advance(page, 250); await trace('P2 defaults reset');
      const resetBefore = await actors(page); await pressPad(page, 1, 7);
      assert.equal((await actors(page))[1].ammo, resetBefore[1].ammo - 1, 'Reset P2 button 7 must fire');
      return { trace: await page.evaluate(() => window.__proofInputTrace) };
    });
    await h.scenario('Reference-tab pause and blur clear both operators held inputs', inputMethod, async page => {
      await configure(page, 'keyboard', 'pad:0'); await page.keyboard.down('w'); await padAxes(page, 0, [0, -1, 0, 0]); await advance(page, 160);
      await click(page, '#tab-btn-design'); const pausedActors = await actors(page), pausedWorld = await world(page);
      await advance(page, 400); assert.deepEqual(await actors(page), pausedActors); assert.deepEqual(await world(page), pausedWorld);
      await page.keyboard.up('w'); await page.evaluate(() => window.__togetherHardware.neutral());
      await click(page, '#tab-btn-play'); await inputReady(page); const resumed = await actors(page); await advance(page, 200); const still = await actors(page);
      for (const i of [0, 1]) closeEnough(still[i].z, resumed[i].z, `P${i + 1} no tab-return drift`);
      await page.keyboard.down('w'); await padAxes(page, 0, [0, -1, 0, 0]); await advance(page, 80);
      await page.evaluate(() => window.dispatchEvent(new Event('blur'))); await page.keyboard.up('w');
      await page.evaluate(() => window.__togetherHardware.neutral()); await advance(page, 32); const blurred = await actors(page); await advance(page, 200);
      const final = await actors(page); for (const i of [0, 1]) closeEnough(final[i].z, blurred[i].z, `P${i + 1} no blur-return drift`);
    });
    await h.scenario('Portrait resizing stacks usable views and keeps canvas and camera dimensions aligned', inputMethod, async page => {
      await configure(page); await page.setViewportSize({ width: 390, height: 844 }); await advance(page, 96);
      const actual = await page.evaluate(() => {
        const canvas = document.getElementById('three-canvas'), wrap = canvas.parentElement;
        return { width: canvas.clientWidth, height: canvas.clientHeight, wrapWidth: wrap.clientWidth, wrapHeight: wrap.clientHeight,
          aspects: players.map(p => p.camera.aspect), horizontalOverflow: document.documentElement.scrollWidth > innerWidth + 1,
          rendered: renderer.info.render.calls > 0 };
      });
      assert.ok(actual.width > 0 && actual.height > 0); assert.equal(actual.rendered, true); assert.equal(actual.horizontalOverflow, false);
      closeEnough(actual.width, actual.wrapWidth, 'Canvas CSS width follows the resized wrapper', 1);
      for (const aspect of actual.aspects) closeEnough(aspect, actual.width / (actual.height / 2), 'Stacked viewport aspect', 0.03);
      await h.screenshot(page, 'together-portrait.png', 'Actual portrait split view; emulated viewport, simulated controllers, no physical phone.'); return actual;
    }, { keepPreset: true });
    await h.scenario('Shared time and carrier extraction advance once per frame with two operators', worldMethod, async page => {
      await configure(page); await fixture(page, () => {
        rivalBots.forEach(b => { b.mode = 'stagger'; b.staggerCd = 30; });
        Object.assign(game, { beaconProgress: 0, objectiveDone: false, cellCarrier: 0, cellRecovered: true, failed: false });
        Object.assign(players[0].state, { x: -1, z: 14 }); Object.assign(players[1].state, { x: 1, z: 14 });
      });
      const before = await world(page), elapsed = await advance(page, 800), after = await world(page);
      closeEnough(after.elapsed - before.elapsed, elapsed, 'World time uses one shared update', 0.02);
      closeEnough(after.collapseRadius, before.collapseRadius - 0.08 * elapsed, 'Shared pressure front advances once per frame', 0.005);
      closeEnough(after.beaconProgress, Math.min(100, before.beaconProgress + 100 / 3 * elapsed), 'Extraction is not doubled by P2', 0.05);
      assert.equal(after.objectiveDone, false); return { elapsedSeconds: elapsed, before, after };
    });
    await h.scenario('New Solo and Together slots preserve incompatible legacy save bytes', `${inputMethod} Explicit old-format storage fixtures; no automatic conversion claim.`, async page => {
      const legacy = { [LEGACY_SOLO_SAVE]: '{"schema_version":3,"legacy":"original prop save retained"}',
        [LEGACY_COOP_SAVE]: '{"schema_version":1,"legacy":"original Together save retained"}' };
      await page.evaluate(legacy => { for (const [key, value] of Object.entries(legacy)) localStorage.setItem(key, value); }, legacy);
      const before = { actors: await actors(page), world: await world(page) };
      await click(page, '#btn-restore-slice'); await idle(page);
      assert.deepEqual({ actors: await actors(page), world: await world(page) }, before, 'Legacy slots must not be interpreted as Hunter state');
      const solo = await save(page, SOLO_SAVE); assert.equal(solo.envelope.schema_version, 1); assert.equal(solo.envelope.payload.art, 'ABYSSAL_HUNTERS');
      assert.equal(solo.envelope.payload.mode, 'SOLO'); await configure(page); const together = await save(page);
      assert.equal(together.envelope.schema_version, 1); assert.equal(together.envelope.payload.mode, 'TOGETHER');
      for (const [key, value] of Object.entries(legacy)) assert.equal(await page.evaluate(key => localStorage.getItem(key), key), value);
      assert.equal(await page.evaluate(key => localStorage.getItem(key), SOLO_SAVE), solo.raw, 'Together save must leave current Solo slot unchanged');
      return { legacyBytesPreserved: true, soloKey: SOLO_SAVE, togetherKey: COOP_SAVE, schema: 1 };
    });
    await h.scenario('Together save restart and restore preserve both actors world hunters and owned beacons', worldMethod, async page => {
      await configure(page); await fixture(page, () => {
        Object.assign(players[0].state, { x: 2, z: 11, yaw: 0.2, hp: 86, shield: 29, ammo: 21 });
        Object.assign(players[1].state, { x: 7, z: 12, yaw: -0.4, hp: 74, shield: 31, ammo: 17 });
        rivalBots.forEach((bot, i) => { bot.x = 25 - i * 2; bot.z = -25; bot.mode = 'stagger'; bot.staggerCd = 20; bot.alive = i !== 0; bot.hp = i === 0 ? 0 : 100; });
        Object.assign(game, { kills: 1, objectiveDone: false, beaconProgress: 33, cellCarrier: 1, cellRecovered: true, failed: false });
      });
      await pressPad(page, 0, 5); await pressPad(page, 1, 5); const { envelope } = await save(page), expected = envelope.payload;
      assert.equal(expected.players.length, 2); assert.deepEqual(expected.decoys.map(d => d.owner).sort(), [0, 1]);
      await click(page, '#btn-restart-slice'); await idle(page); assert.notDeepEqual(await world(page), expected.world);
      await click(page, '#btn-restore-slice'); await idle(page);
      const actual = await page.evaluate(expected => ({
        players: players.slice(0, expected.players.length).map((p, i) => Object.fromEntries(Object.keys(expected.players[i]).map(key => [key, p.state[key]]))),
        world: Object.fromEntries(Object.keys(expected.world).map(key => [key, game[key]])),
        bots: rivalBots.map((b, i) => Object.fromEntries(Object.keys(expected.bots[i]).map(key => [key, b[key]]))),
        decoys: decoys.map(d => Object.fromEntries(['owner', 'x', 'z', 'ttl'].map(key => [key, d[key]]))),
      }), expected);
      assert.deepEqual(actual.players, expected.players); assert.deepEqual(actual.world, expected.world);
      assert.deepEqual(actual.bots, expected.bots); assert.deepEqual(actual.decoys, expected.decoys);
    });
    await h.scenario('Malformed schema invalid actor and wrong digest cannot replace a Together round', `${inputMethod} Explicit hostile storage envelopes only.`, async page => {
      await configure(page); await padAxes(page, 1, [0, -1, 0, 0]); await advance(page, 120); await neutral(page);
      const { envelope } = await save(page); const before = { actors: await actors(page), world: await world(page) };
      const badSchema = structuredClone(envelope); badSchema.schema_version = 999;
      const badPlayer = structuredClone(envelope); badPlayer.payload.players[1].hp = 999; badPlayer.digest = sha(JSON.stringify(badPlayer.payload));
      const badDigest = structuredClone(envelope); badDigest.digest = '0'.repeat(64);
      for (const [label, raw] of [['malformed', '{broken'], ['schema', JSON.stringify(badSchema)], ['player', JSON.stringify(badPlayer)], ['digest', JSON.stringify(badDigest)]]) {
        await page.evaluate(({ key, raw }) => localStorage.setItem(key, raw), { key: COOP_SAVE, raw }); await click(page, '#btn-restore-slice'); await idle(page);
        assert.deepEqual({ actors: await actors(page), world: await world(page) }, before, `${label} corruption preserves the entire round`);
        assert.match(await page.locator('#hud-toast').innerText(), /invalid|no.*save|verify|unreadable|corrupt/i);
      }
    });
    await h.scenario('Returning to Solo removes the second active view and keeps exclusive keyboard ownership', inputMethod, async page => {
      await configure(page, 'keyboard', 'pad:0'); await click(page, '#btn-together'); await advance(page, 64);
      assert.equal(await page.evaluate(() => coopEnabled), false); assert.equal(await page.evaluate(() => players[1].joined), false);
      const before = await actors(page); await padAxes(page, 0, [0, -1, 0, 0]); await padButton(page, 0, 7, 1); await advance(page, 200); await neutral(page);
      const ignored = await actors(page); closeEnough(ignored[0].z, before[0].z, 'P2 device cannot move Solo'); assert.equal(ignored[0].ammo, before[0].ammo);
      await page.keyboard.down('w'); await advance(page, 200); await page.keyboard.up('w'); await advance(page, 32);
      assert.ok((await actors(page))[0].z < before[0].z - 0.5);
      await configure(page, 'none', 'keyboard'); await click(page, '#btn-together'); await advance(page, 64);
      const input = await page.evaluate(() => inputRouter.snapshot());
      assert.equal(input.keyboardOwner, 0, 'Solo reassigns the keyboard from P2 when P1 had no input');
      assert.equal(input.slots[0].kind, 'keyboard');
      const fallback = (await actors(page))[0]; await pressKey(page, 'Space');
      assert.equal((await actors(page))[0].ammo, fallback.ammo - 1, 'Fallback keyboard remains playable');
    });
    await h.scenario('Extra world fields cannot mask an invalid player in a correctly hashed Together save', `${inputMethod} Hostile world and actor fields with independently valid SHA-256.`, async page => {
      await configure(page); const { envelope } = await save(page), before = { actors: await actors(page), world: await world(page) };
      const corrupt = structuredClone(envelope); corrupt.payload.players[1].hp = 'bad'; corrupt.payload.players[1].x = 999;
      corrupt.payload.world.hp = 50; corrupt.payload.world.x = 0; corrupt.digest = sha(JSON.stringify(corrupt.payload));
      await page.evaluate(({ key, raw }) => localStorage.setItem(key, raw), { key: COOP_SAVE, raw: JSON.stringify(corrupt) });
      await click(page, '#btn-restore-slice'); await idle(page);
      assert.deepEqual({ actors: await actors(page), world: await world(page) }, before, 'Extra world properties must not admit corrupt actors');
      assert.match(await page.locator('#hud-toast').innerText(), /invalid|verify|unreadable|corrupt/i);
    });
    await h.scenario('P2 can carry and extract the cell while a non-carrier cannot finish from the platform', worldMethod, async page => {
      await configure(page); await fixture(page, () => {
        rivalBots.forEach(b => { b.mode = 'stagger'; b.staggerCd = 30; });
        Object.assign(players[0].state, { x: 0, z: 14 }); Object.assign(players[1].state, { x: 0, z: -15.1 });
        Object.assign(game, { cellCarrier: -1, cellX: 0, cellZ: -18, cellRecovered: false, beaconProgress: 0, objectiveDone: false });
      });
      await padAxes(page, 1, [0, -1, 0, 0]); await advance(page, 160); await neutral(page);
      assert.equal((await world(page)).cellCarrier, 1); await advance(page, 400);
      assert.equal((await world(page)).beaconProgress, 0, 'P1 standing on extraction cannot finish while P2 carries the cell elsewhere');
      await fixture(page, () => { Object.assign(players[1].state, { x: 1, z: 14 }); });
      await advance(page, 3100); assert.equal((await world(page)).objectiveDone, true);
      assert.equal(await page.evaluate(() => players[0].state.objectiveDone && players[1].state.objectiveDone), true);
    });
    await h.scenario('A downed carrier drops the cell and a nearby standing partner revives them', `${worldMethod} Lethal production damage is injected to exercise the downed-player boundary.`, async page => {
      await configure(page); await fixture(page, () => {
        rivalBots.forEach(b => { b.mode = 'stagger'; b.staggerCd = 30; });
        Object.assign(players[0].state, { x: -1, z: 10 });
        Object.assign(players[1].state, { x: 1, z: 10, hp: 5, shield: 0, invuln: 0 });
        Object.assign(game, { cellCarrier: 1, cellRecovered: true, cellX: 1, cellZ: 10, beaconProgress: 0 });
      });
      const dropped = await page.evaluate(() => {
        hurtActor(players[1], 24, { x: 1, z: 9 });
        return { hp: players[1].state.hp, carrier: game.cellCarrier, cellX: game.cellX, cellZ: game.cellZ };
      });
      assert.equal(dropped.hp, 0); assert.equal(dropped.carrier, -1); assert.equal(dropped.cellX, 1); assert.equal(dropped.cellZ, 10);
      await advance(page, 2700); const revived = (await actors(page))[1];
      assert.equal(revived.hp, 50); assert.ok(revived.shield >= 15); assert.equal((await world(page)).failed, false);
      assert.equal((await world(page)).cellCarrier, 0, 'The living partner can recover the dropped cell');
      assert.equal(await page.evaluate(() => players[1].operator.rotation.z), 0, 'Revived operator stands in the actual scene');
      return { dropped, revived };
    });
    await h.scenario('Forged beacon ownership cannot restore into another player slot', `${inputMethod} A correctly hashed envelope contains an out-of-range beacon owner.`, async page => {
      await configure(page); const { envelope } = await save(page), before = { actors: await actors(page), world: await world(page) };
      const corrupt = structuredClone(envelope); corrupt.payload.decoys = [{ owner: 2, x: 0, z: 10, ttl: 5 }];
      corrupt.digest = sha(JSON.stringify(corrupt.payload));
      await page.evaluate(({ key, raw }) => localStorage.setItem(key, raw), { key: COOP_SAVE, raw: JSON.stringify(corrupt) });
      await click(page, '#btn-restore-slice'); await idle(page);
      assert.deepEqual({ actors: await actors(page), world: await world(page) }, before);
      assert.equal(await page.evaluate(() => decoys.length), 0); assert.match(await page.locator('#hud-toast').innerText(), /invalid|corrupt/i);
    });
  });
}
module.exports = { createHarness, installGamepadFixtures, advance, click, blurControl, neutral, inputReady, padAxes, padButton, pressPad, pressKey,
  idle, actors, world, enableTogether, openControls, closeControls, configure, fixture, save, touchHold, closeEnough, sha,
  SOLO_SAVE, COOP_SAVE, LEGACY_SOLO_SAVE, LEGACY_COOP_SAVE, INPUT_SAVE, WORLD_FIELDS };
if (require.main === module) runTogether();
