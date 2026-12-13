#!/usr/bin/env node
'use strict';

// Real Chromium integration checks. Fault injection is explicit in each result;
// it is used to exercise error handling, never to force gameplay success.
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { createServer } = require('../server.js');

const root = path.resolve(__dirname, '..');
const phase = (process.env.TEST_PHASE || 'baseline').replace(/[^a-z0-9_-]/gi, '');
const output = path.resolve(root, process.env.DEAD_RINGER_PROOF_DIR || 'artifacts/dead-ringer-proof/extended');
fs.mkdirSync(output, { recursive: true });
const reportFile = path.join(output, `extended-results-${phase}.json`);
const sha = value => crypto.createHash('sha256').update(value).digest('hex');
const sourceFiles = ['index.html', 'js/dead-ringer.js', 'server.js', 'css/dead-ringer.css',
  'css/tailwind-3.4.17.min.css', 'vendor/three-r128.min.js', 'scripts/browser-extended.cjs'];
let commit = null;
try { commit = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim(); } catch (_) {}
const report = {
  project: 'DEAD RINGER: HADAL // TRENCH', phase, startedAt: new Date().toISOString(), status: 'running',
  scope: 'Local production server plus real Chromium/WebGL. Automated inputs and explicitly labeled fault injection. No physical phone, controller, native Godot or network multiplayer claim.',
  source: { commit, sha256: Object.fromEntries(sourceFiles.map(file => [file, sha(fs.readFileSync(path.join(root, file)))])) },
  results: [],
};
const writeReport = () => fs.writeFileSync(reportFile, JSON.stringify(report, null, 2) + '\n');
const server = createServer();
let browser, origin;

function shortId(name) { return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 72); }
async function waitRendered(page) {
  await page.waitForFunction(() => typeof renderer !== 'undefined' && renderer && renderer.info.render.calls > 0, null, { timeout: 15000 });
}
async function moveForward(page, target) {
  await page.keyboard.down('w');
  try { await page.waitForFunction(z => game.z < z, target, { timeout: 12000 }); }
  finally { await page.keyboard.up('w'); }
}
async function position(page) { return page.evaluate(() => ({ x: game.x, z: game.z, objectiveDone: game.objectiveDone })); }
async function save(page) {
  await page.locator('#btn-save-slice').click();
  await page.waitForFunction(() => !busy && sliceLedger.SAVE, null, { timeout: 5000 });
  return page.evaluate(() => inMemorySaveEnvelope);
}
async function roundTrip(page, expected) {
  await page.locator('#btn-restart-slice').click();
  assert.deepEqual(await position(page), { x: 0, z: 14, objectiveDone: false });
  await page.locator('#btn-restore-slice').click();
  await page.waitForFunction(() => !busy && sliceLedger.RESTORE_PROGRESS, null, { timeout: 5000 });
  assert.deepEqual(await position(page), expected);
}

async function scenario(name, options, run) {
  if (typeof options === 'function') { run = options; options = {}; }
  const entry = { name, method: options.method || 'Public UI with read-only state assertions', status: 'running', startedAt: new Date().toISOString(), events: [], network: [] };
  const start = Date.now();
  let context, page;
  try {
    context = await browser.newContext({ viewport: { width: 1100, height: 720 }, deviceScaleFactor: 1, ...(options.context || {}) });
    if (options.init) await context.addInitScript(options.init);
    page = await context.newPage();
    page.setDefaultTimeout(6000);
    page.on('pageerror', error => entry.events.push({ type: 'unhandled-page-error', message: error.message,
      injected: error.message.includes('TEST_') }));
    page.on('console', message => {
      if (message.type() === 'error') entry.events.push({ type: 'console-error', message: message.text(),
        injected: message.text().includes('TEST_') });
    });
    page.on('response', response => { if (response.status() >= 400) entry.network.push({ url: response.url(), status: response.status() }); });
    page.on('requestfailed', request => entry.network.push({ url: request.url(), failure: request.failure()?.errorText }));
    await page.route('**/*', route => {
      const url = route.request().url();
      if (url.startsWith(origin + '/') || url.startsWith('data:') || url.startsWith('blob:')) return route.continue();
      entry.network.push({ url, external: true });
      return route.abort();
    });
    await page.goto(origin, { waitUntil: 'load' });
    if (!options.noWebGL) await waitRendered(page);
    const detail = await run(page, context, entry);
    if (detail !== undefined) entry.detail = detail;
    await page.evaluate(() => new Promise(resolve => setTimeout(resolve, 0)));
    const unacceptable = entry.events.filter(event => !(options.allowedConsoleMarker && event.type === 'console-error' && event.message.includes(options.allowedConsoleMarker)));
    assert.deepEqual(unacceptable, [], 'Unexpected browser error or injected error escaped application handling');
    assert.deepEqual(entry.network, [], 'Unexpected asset or external network failure');
    entry.status = 'pass';
  } catch (error) {
    entry.status = 'fail';
    entry.error = error.message;
    if (page && !page.isClosed()) {
      try {
        const file = `${phase}-${shortId(name)}.png`;
        await page.screenshot({ path: path.join(output, file), fullPage: true });
        entry.screenshot = file;
      } catch (captureError) { entry.captureError = captureError.message; }
      try { entry.visibleStatus = await page.locator('body').innerText(); } catch (_) {}
    }
  } finally {
    if (context) await context.close();
    entry.durationMs = Date.now() - start;
    report.results.push(entry);
    writeReport();
    process.stdout.write(`${entry.status.toUpperCase()} ${name}${entry.error ? ': ' + entry.error : ''}\n`);
  }
}

async function main() {
  try {
    await new Promise((resolve, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', resolve); });
    origin = `http://127.0.0.1:${server.address().port}`;
    const playwright = require(require.resolve('playwright', { paths: [root, process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES].filter(Boolean) }));
    const executable = process.env.CHROMIUM_EXECUTABLE_PATH || '/tmp/chromium';
    browser = await playwright.chromium.launch({ executablePath: executable, headless: true,
      args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
    report.environment = { browser: await browser.version(), executable, node: process.version, platform: process.platform,
      hardware: 'Software WebGL in Chromium; no physical device', videoCaptured: false };

    await scenario('Restore without any saved snapshot leaves the round intact', async page => {
      await moveForward(page, 12);
      const before = await position(page);
      await page.locator('#btn-restore-slice').click();
      await page.waitForFunction(() => !busy && /No readable save/.test(document.getElementById('hud-toast').textContent));
      assert.deepEqual(await position(page), before);
      return { preserved: before, message: await page.locator('#hud-toast').innerText() };
    });

    await scenario('Save survives a real page reload and restores its position', async page => {
      await moveForward(page, 11);
      const expected = await position(page);
      const envelope = await save(page);
      assert.equal(envelope.digest, sha(JSON.stringify(envelope.payload)));
      await page.locator('#btn-restart-slice').click();
      await page.reload({ waitUntil: 'load' });
      await waitRendered(page);
      assert.equal(await page.evaluate(() => inMemorySaveEnvelope), null);
      await page.locator('#btn-restore-slice').click();
      await page.waitForFunction(() => !busy && sliceLedger.RESTORE_PROGRESS);
      assert.deepEqual(await position(page), expected);
      return { persistedDigest: envelope.digest, restored: expected, actualPageReload: true };
    });

    await scenario('Denied storage supports session recovery and warns that refresh loses it', {
      method: 'Injected Storage SecurityError; public Save, Restart, Restore, and real Reload',
      init: () => {
        Storage.prototype.getItem = function () { throw new DOMException('TEST_STORAGE_DENIED', 'SecurityError'); };
        Storage.prototype.setItem = function () { throw new DOMException('TEST_STORAGE_DENIED', 'SecurityError'); };
      },
    }, async page => {
      await moveForward(page, 11);
      const expected = await position(page);
      await save(page);
      assert.match(await page.locator('#hud-toast').innerText(), /Session save only.*Keep this page open/i);
      assert.equal(await page.evaluate(() => memoryOnly), true);
      await roundTrip(page, expected);
      await page.reload({ waitUntil: 'load' });
      await waitRendered(page);
      await page.locator('#btn-restore-slice').click();
      await page.waitForFunction(() => !busy && /No readable save/.test(document.getElementById('hud-toast').textContent));
      assert.deepEqual(await position(page), { x: 0, z: 14, objectiveDone: false });
      return { sessionRestore: true, refreshLostSessionSave: true, warningAccurate: true };
    });

    for (const kind of ['malformed-json', 'unsupported-schema', 'invalid-field-with-valid-hash']) {
      await scenario(`Restore rejects ${kind} without changing the round`, {
        method: 'Explicit persisted-save fault injection followed by public Restore',
      }, async page => {
        await moveForward(page, 11);
        const expected = await position(page);
        const envelope = await save(page);
        let raw;
        if (kind === 'malformed-json') raw = '{"broken":';
        else if (kind === 'unsupported-schema') raw = JSON.stringify({ ...envelope, schema_version: 999 });
        else {
          envelope.payload.hp = 101;
          envelope.digest = sha(JSON.stringify(envelope.payload));
          raw = JSON.stringify(envelope);
        }
        await page.evaluate(value => localStorage.setItem(SAVE_KEY, value), raw);
        await page.locator('#btn-restore-slice').click();
        const expectedMessage = kind === 'malformed-json' ? 'No readable save' : 'Invalid save';
        await page.waitForFunction(prefix => !busy && document.getElementById('hud-toast').textContent.startsWith(prefix), expectedMessage);
        assert.deepEqual(await position(page), expected);
        return { fault: kind, positionPreserved: true, message: await page.locator('#hud-toast').innerText() };
      });
    }

    await scenario('Restart and Restore cannot interrupt an in-flight Save', {
      method: 'Digest completion held by test promise; Save, Restart and Restore clicked through UI',
    }, async page => {
      await moveForward(page, 11);
      const expected = await position(page);
      await page.evaluate(() => {
        const original = crypto.subtle.digest.bind(crypto.subtle);
        window.__testOriginalDigest = original;
        let release;
        const gate = new Promise(resolve => { release = resolve; });
        window.__testReleaseDigest = release;
        crypto.subtle.digest = (...args) => gate.then(() => original(...args));
      });
      await page.locator('#btn-save-slice').click();
      assert.equal(await page.evaluate(() => busy), true);
      await page.locator('#btn-restart-slice').click();
      await page.locator('#btn-restore-slice').click();
      assert.deepEqual(await position(page), expected);
      assert.equal(await page.evaluate(() => busy), true);
      await page.evaluate(() => { window.__testReleaseDigest(); });
      await page.waitForFunction(() => !busy && sliceLedger.SAVE);
      await page.evaluate(() => { crypto.subtle.digest = window.__testOriginalDigest; });
      await roundTrip(page, expected);
      return { overlappingActionsIgnored: true, recoveredAfterSave: true };
    });

    await scenario('Desktop startup applies the selected Balanced tier at DPR 2', {
      context: { viewport: { width: 1000, height: 650 }, deviceScaleFactor: 2 },
    }, async page => {
      const actual = await page.evaluate(() => ({ selected: document.getElementById('tier-select').value,
        devicePixelRatio, pixelRatio: renderer.getPixelRatio(), shadows: renderer.shadowMap.enabled, fog: scene.fog.density }));
      assert.equal(actual.selected, 'PC_BALANCED');
      assert.equal(actual.pixelRatio, 1.25, 'Balanced is selected, so initial render ratio must be capped at 1.25');
      assert.equal(actual.shadows, true);
      return actual;
    });

    await scenario('All four graphics tier selections update resolution shadows and fog', {
      context: { viewport: { width: 1000, height: 650 }, deviceScaleFactor: 2 },
    }, async page => {
      const values = [ ['FOLD_SAFE', .85, false, .0082], ['PC_BALANCED', 1.25, true, .0082],
        ['PC_HIGH', 1.75, true, .0082], ['HORIZON_ULTRA', 2, true, .0065] ];
      const observed = [];
      for (const [tier, ratio, shadows, fog] of values) {
        await page.locator('#tier-select').selectOption(tier);
        const actual = await page.evaluate(() => ({ ratio: renderer.getPixelRatio(), shadows: renderer.shadowMap.enabled, fog: scene.fog.density }));
        assert.deepEqual(actual, { ratio, shadows, fog });
        observed.push({ tier, ...actual });
      }
      return observed;
    });

    await scenario('Audio mute and unmute update the public control and synthesizer state', async page => {
      await page.locator('#act-sonar').click();
      await page.waitForFunction(() => Sfx.ctx?.state === 'running');
      await page.locator('#btn-audio-toggle').click();
      assert.equal(await page.locator('#btn-audio-toggle').innerText(), 'MUTED');
      assert.equal(await page.evaluate(() => Sfx.muted), true);
      await page.locator('#btn-audio-toggle').click();
      assert.equal(await page.locator('#btn-audio-toggle').innerText(), 'SFX ON');
      assert.equal(await page.evaluate(() => Sfx.muted), false);
      return { audioContext: 'running', mute: true, unmute: true, waveformCoverage: 'Recorded separately by the main gameplay capture' };
    });

    await scenario('Mouse drag aims without firing and a separate canvas click shoots', async page => {
      const box = await page.locator('#three-canvas').boundingBox();
      const x = box.x + box.width * .6, y = box.y + box.height * .55;
      const before = await page.evaluate(() => ({ yaw: game.yaw, ammo: game.ammo }));
      await page.mouse.move(x, y);
      await page.mouse.down();
      await page.mouse.move(x + 45, y, { steps: 5 });
      await page.mouse.up();
      const aimed = await page.evaluate(() => ({ yaw: game.yaw, ammo: game.ammo }));
      assert.ok(Math.abs(aimed.yaw - before.yaw + 45 * .0075) < .002);
      assert.equal(aimed.ammo, before.ammo);
      await page.mouse.click(x, y);
      assert.equal(await page.evaluate(() => game.ammo), before.ammo - 1);
      return { yawChange: aimed.yaw - before.yaw, dragDidNotFire: true, clickConsumedOneRound: true };
    });

    await scenario('Blur cancels a held movement key without leaving drift', {
      method: 'Real keyboard movement followed by an explicitly dispatched browser blur boundary event',
    }, async page => {
      await page.keyboard.down('w');
      await page.waitForFunction(() => game.z < 12, null, { timeout: 12000 });
      await page.evaluate(() => window.dispatchEvent(new Event('blur')));
      const before = await position(page);
      assert.equal(await page.evaluate(() => Object.keys(game.keys).length), 0);
      await page.waitForTimeout(300);
      assert.deepEqual(await position(page), before);
      await page.keyboard.up('w');
      return { stopped: before, inputBoundary: 'Synthetic blur, not physical OS focus testing' };
    });

    await scenario('Resize keeps the canvas and camera aligned across portrait and landscape', async page => {
      const observed = [];
      for (const viewport of [{ width: 390, height: 844 }, { width: 844, height: 390 }, { width: 1100, height: 720 }]) {
        await page.setViewportSize(viewport);
        await page.waitForFunction(() => {
          const box = document.getElementById('viewport-wrap');
          return Math.abs(camera.aspect - box.clientWidth / box.clientHeight) < .0001;
        });
        const dimensions = await page.evaluate(() => ({ width: innerWidth, documentWidth: document.documentElement.scrollWidth,
          canvasWidth: renderer.domElement.width, canvasHeight: renderer.domElement.height, cameraAspect: camera.aspect }));
        assert.ok(dimensions.documentWidth <= dimensions.width + 1, 'Page must not overflow horizontally');
        assert.ok(dimensions.canvasWidth > 0 && dimensions.canvasHeight > 0);
        observed.push(dimensions);
      }
      return observed;
    });

    await scenario('Two touch contacts can move and aim independently and cancel safely', {
      context: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true },
      method: 'Chromium CDP touch events delivered as two contacts, then touchCancel',
    }, async (page, context) => {
      await page.locator('#joy-zone').scrollIntoViewIfNeeded();
      const joy = await page.locator('#joy-zone').boundingBox();
      const canvas = await page.locator('#three-canvas').boundingBox();
      const move = { id: 1, x: joy.x + joy.width / 2, y: joy.y + joy.height / 2 - 26, radiusX: 4, radiusY: 4, force: 1 };
      const aim = { id: 2, x: canvas.x + canvas.width * .65, y: canvas.y + canvas.height * .5, radiusX: 4, radiusY: 4, force: 1 };
      const cdp = await context.newCDPSession(page);
      const before = await page.evaluate(() => ({ x: game.x, z: game.z, yaw: game.yaw, ammo: game.ammo }));
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [move] });
      await page.waitForFunction(() => game.z < 13, null, { timeout: 12000 });
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [move, aim] });
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [move, { ...aim, x: aim.x + 35 }] });
      await page.waitForFunction(yaw => Math.abs(game.yaw - yaw) > .1, before.yaw);
      assert.ok(await page.evaluate(() => game.joyY < -.5), 'Aim contact must not replace the joystick');
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] });
      const cancelled = await page.evaluate(() => ({ x: game.x, z: game.z, yaw: game.yaw, ammo: game.ammo, joyX: game.joyX, joyY: game.joyY }));
      assert.equal(cancelled.joyX, 0);
      assert.equal(cancelled.joyY, 0);
      assert.equal(cancelled.ammo, before.ammo, 'Cancelled aim drag must not fire');
      await page.waitForTimeout(300);
      assert.deepEqual(await page.evaluate(() => ({ x: game.x, z: game.z })), { x: cancelled.x, z: cancelled.z });
      await cdp.detach();
      return { before, cancelled, movementAndAimIndependent: true };
    });

    await scenario('Graphics initialization failure leaves a usable documented fallback', {
      noWebGL: true, allowedConsoleMarker: 'TEST_WEBGL_CONTEXT_UNAVAILABLE',
      method: 'Before load, replace WebGLRenderer constructor with a deterministic context-unavailable exception',
      init: () => document.addEventListener('DOMContentLoaded', () => {
        THREE.WebGLRenderer = function () { throw new Error('TEST_WEBGL_CONTEXT_UNAVAILABLE'); };
      }, { once: true }),
    }, async (page, context, entry) => {
      assert.match(await page.locator('#viewport-wrap').innerText(), /3D graphics could not start/i);
      await page.locator('#tab-btn-design').click();
      assert.equal(await page.locator('#view-design').isVisible(), true);
      await page.locator('#tab-btn-repo').click();
      assert.equal(await page.locator('#view-repo').isVisible(), true);
      const escaped = entry.events.filter(event => event.type === 'unhandled-page-error');
      assert.deepEqual(escaped, [], 'Graphics fallback must not cause secondary uncaught errors while binding missing controls');
      return { fallbackMessage: true, navigationUsable: true };
    });

    await scenario('Digest rejection during Restore reports failure and preserves the current round', {
      method: 'Save through UI, restart, then inject a rejecting crypto digest before public Restore',
    }, async (page, context, entry) => {
      await moveForward(page, 11);
      await save(page);
      await page.locator('#btn-restart-slice').click();
      await page.evaluate(() => { crypto.subtle.digest = () => Promise.reject(new Error('TEST_DIGEST_REJECTION')); });
      const before = await position(page);
      await page.locator('#btn-restore-slice').click();
      await page.waitForFunction(() => !busy);
      await page.waitForTimeout(100);
      const message = await page.locator('#hud-toast').innerText();
      assert.deepEqual(await position(page), before);
      assert.match(message, /restore.*(failed|unavailable|could not)|could not.*(restore|verify)|verification.*(failed|unavailable)/i,
        'Restore digest failure needs a truthful user-facing failure message');
      assert.deepEqual(entry.events.filter(event => event.type === 'unhandled-page-error'), [], 'Digest rejection must be caught by the app');
      return { before, preserved: true, message };
    });

    await scenario('Denied clipboard and failed copy fallback do not report success', {
      method: 'Inject rejected clipboard.writeText and false execCommand(copy), then use Copy Selected File',
    }, async page => {
      await page.evaluate(() => {
        window.__testClipboardCalls = { modern: 0, fallback: 0 };
        Object.defineProperty(navigator, 'clipboard', { configurable: true, value: {
          writeText: () => { window.__testClipboardCalls.modern++; return Promise.reject(new DOMException('TEST_CLIPBOARD_DENIED', 'NotAllowedError')); },
        } });
        const original = document.execCommand.bind(document);
        document.execCommand = (command, ...args) => {
          if (command === 'copy') { window.__testClipboardCalls.fallback++; return false; }
          return original(command, ...args);
        };
      });
      await page.locator('#tab-btn-repo').click();
      await page.locator('#btn-copy-code').click();
      await page.waitForFunction(() => window.__testClipboardCalls.fallback > 0);
      const message = await page.locator('#repo-copy-status').innerText();
      assert.doesNotMatch(message, /COPIED TO CLIPBOARD|copied.*[✓✔]/i, 'A failed clipboard operation must not claim success');
      assert.match(message, /fail|could not|unable|unavailable|manual|select/i, 'Copy failure needs an actionable message');
      return { attempts: await page.evaluate(() => window.__testClipboardCalls), message };
    });

    report.status = report.results.some(result => result.status === 'fail') ? 'fail' : 'pass';
  } catch (error) {
    report.status = 'blocked';
    report.error = error.stack || error.message;
    process.stderr.write(`${report.error}\n`);
  } finally {
    if (browser) await browser.close();
    await new Promise(resolve => server.close(resolve));
    report.finishedAt = new Date().toISOString();
    report.summary = { total: report.results.length, passed: report.results.filter(result => result.status === 'pass').length,
      failed: report.results.filter(result => result.status === 'fail').length };
    writeReport();
    process.stdout.write(`${report.status.toUpperCase()} ${JSON.stringify(report.summary)} ${reportFile}\n`);
    if (report.status !== 'pass') process.exitCode = report.status === 'blocked' ? 2 : 1;
  }
}

main().catch(error => { process.stderr.write(`${error.stack || error}\n`); process.exitCode = 1; });
