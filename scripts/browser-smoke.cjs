#!/usr/bin/env node
'use strict';

// A real Chromium/WebGL smoke test of the local browser game. Input comes from
// Playwright/CDP, not physical devices. This does not verify Godot or gamepads.
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const root = path.resolve(__dirname, '..');
const output = path.join(root, 'artifacts', 'dead-ringer-proof');
const started = new Date();
const results = [];
const browserErrors = [];
const networkErrors = [];
const externalRequests = [];
const observations = {};
const capturedScreenshots = [];
const sourcePaths = [
  'index.html', 'js/dead-ringer.js', 'css/dead-ringer.css',
  'css/tailwind-3.4.17.min.css', 'vendor/three-r128.min.js',
  'assets/dead-ringer-hadal-trench-concept.jpg', 'scripts/browser-smoke.cjs'
];
const sourceHashes = Object.fromEntries(sourcePaths.filter(file => fs.existsSync(path.join(root, file)))
  .map(file => [file, crypto.createHash('sha256').update(fs.readFileSync(path.join(root, file))).digest('hex')]));
const git = args => {
  try { return execFileSync('git', args, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); }
  catch (_) { return null; }
};
const source = { baselineCommit: git(['rev-parse', 'HEAD']), workingTree: git(['status', '--porcelain']), sha256: sourceHashes };

fs.mkdirSync(output, { recursive: true });

// Exercise the production server and game together on an ephemeral loopback port.
const { createServer } = require('../server.js');
const server = createServer();

async function check(name, run) {
  const start = Date.now();
  try {
    const detail = await run();
    results.push({ name, status: 'pass', durationMs: Date.now() - start, ...(detail === undefined ? {} : { detail }) });
    process.stdout.write(`PASS ${name}\n`);
  } catch (error) {
    results.push({ name, status: 'fail', durationMs: Date.now() - start, error: error.message });
    throw error;
  }
}

async function ready(page, origin) {
  page.on('pageerror', error => browserErrors.push({ page: page.url(), message: error.message }));
  page.on('console', message => { if (message.type() === 'error') browserErrors.push({ page: page.url(), message: message.text() }); });
  page.on('requestfailed', request => networkErrors.push({ url: request.url(), error: request.failure()?.errorText }));
  page.on('response', response => { if (response.status() >= 400) networkErrors.push({ url: response.url(), status: response.status() }); });
  await page.route('**/*', route => {
    const url = route.request().url();
    if (url.startsWith(origin + '/') || url.startsWith('data:') || url.startsWith('blob:')) return route.continue();
    externalRequests.push(url);
    return route.abort('blockedbyclient');
  });
  await page.goto(origin, { waitUntil: 'load' });
  await page.waitForFunction(() => typeof renderer !== 'undefined' && renderer && renderer.info.render.calls > 0, null, { timeout: 15000 });
}

async function moveForward(page, targetZ) {
  await page.keyboard.down('w');
  try { await page.waitForFunction(z => game.z < z, targetZ, { timeout: 6000 }); }
  finally { await page.keyboard.up('w'); }
}

async function main() {
  let browser, desktopContext, mobileContext, desktop, mobile;
  let desktopVideo, videoPath, failure = null;
  let origin;
  try {
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    origin = `http://127.0.0.1:${server.address().port}`;
    const lookupPaths = [root, process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES].filter(Boolean);
    let playwright;
    try { playwright = require(require.resolve('playwright', { paths: lookupPaths })); }
    catch (_) { throw new Error('Playwright is unavailable. Install the project test dependency or set CODEX_PRIMARY_RUNTIME_NODE_MODULES to an existing runtime; this test does not download dependencies.'); }
    const candidates = [playwright.chromium.executablePath(), '/usr/lib/chromium/chromium',
      '/usr/bin/chromium-browser', '/usr/bin/google-chrome', '/opt/google/chrome/chrome'];
    const executable = process.env.CHROMIUM_EXECUTABLE_PATH || candidates.find(file => fs.existsSync(file));
    if (!executable) {
      const error = new Error('No installed Chromium binary is available. The test has not run any gameplay checks. Install Playwright Chromium in an authorized environment or set CHROMIUM_EXECUTABLE_PATH to an existing browser binary.');
      error.code = 'BROWSER_RUNTIME_UNAVAILABLE';
      observations.environment = { node: process.version, host: process.platform, searchedExecutables: candidates,
        browserStarted: false, nativeGodotTested: false, physicalPhoneTested: false, physicalGamepadsTested: false };
      throw error;
    }
    browser = await playwright.chromium.launch({ executablePath: executable, headless: true,
      args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
    observations.environment = { browser: await browser.version(), executable, node: process.version,
      host: process.platform, automatedInput: 'Playwright keyboard/mouse and CDP touch events',
      rendering: 'Headless Chromium with software WebGL (SwiftShader); not a physical GPU/device test',
      nativeGodotTested: false, physicalPhoneTested: false, physicalGamepadsTested: false, localCoopTested: false };
    desktopContext = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1,
      recordVideo: { dir: path.join(output, 'video'), size: { width: 1280, height: 800 } } });
    desktop = await desktopContext.newPage();
    desktopVideo = desktop.video();

    await check('Desktop starts the actual Three.js WebGL scene without external requests', async () => {
      await ready(desktop, origin);
      assert.match(await desktop.title(), /DEAD RINGER: HADAL \/\/ TRENCH/);
      const state = await desktop.evaluate(() => {
        const gl = renderer.getContext();
        const extension = gl.getExtension('WEBGL_debug_renderer_info');
        return { revision: THREE.REVISION, calls: renderer.info.render.calls, triangles: renderer.info.render.triangles,
          renderer: extension ? gl.getParameter(extension.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER),
          props: worldProps.length, tidepools: tidepools.length, rivals: rivalBots.length,
          stages: Object.keys(sliceLedger).filter(key => sliceLedger[key]) };
      });
      assert.equal(state.revision, '128');
      assert.equal(state.props, 12);
      assert.equal(state.tidepools, 5);
      assert.equal(state.rivals, 4);
      assert.ok(state.calls > 0 && state.triangles > 0);
      assert.deepEqual(state.stages, ['START_GAME', 'ENTER_LEVEL']);
      observations.webgl = state;
      await desktop.screenshot({ path: path.join(output, 'dead-ringer-desktop.png') });
      capturedScreenshots.push('dead-ringer-desktop.png');
      return state;
    });

    await check('Keyboard movement, mine morph, anchor and movement release work', async () => {
      const start = await desktop.evaluate(() => ({ x: game.x, z: game.z }));
      await moveForward(desktop, 4.5);
      await desktop.keyboard.press('q');
      assert.equal(await desktop.evaluate(() => game.isDisguised && game.propId === 'naval_mine'), true);
      await desktop.keyboard.press('l');
      assert.equal(await desktop.evaluate(() => game.isLocked), true);
      const anchoredZ = await desktop.evaluate(() => game.z);
      await moveForward(desktop, anchoredZ - 0.5);
      assert.equal(await desktop.evaluate(() => game.isLocked), false);
      return { from: start, to: await desktop.evaluate(() => ({ x: game.x, z: game.z, prop: game.propId })) };
    });

    await check('Mine breach, harpoon ammunition and reload respond to public controls', async () => {
      await desktop.keyboard.press('q');
      assert.equal(await desktop.evaluate(() => !game.isDisguised && blasts.length > 0 && game.ambushTimer > 0), true);
      const ammo = await desktop.evaluate(() => game.ammo);
      await desktop.locator('#act-fire').click();
      assert.equal(await desktop.evaluate(() => game.ammo), ammo - 1);
      await desktop.keyboard.press('r');
      await desktop.waitForFunction(() => game.reloadCd === 0 && game.ammo === 28, null, { timeout: 4000 });
      const audio = await desktop.evaluate(() => Sfx.ctx?.state || 'unavailable');
      assert.equal(audio, 'running');
      return { magazine: 28, mineBreachVisual: true, reloaded: true, webAudioContext: audio,
        audioLimitation: 'AudioContext execution only; playback capture and audible quality not verified' };
    });

    await check('Sonar, ink clone, blade and jet-dash controls perform their actions', async () => {
      await desktop.locator('#act-sonar').click();
      assert.equal(await desktop.evaluate(() => game.sonarCd > 0 && rivalBots.some(bot => bot.exposedTimer > 0)), true);
      await desktop.locator('#act-decoy').click();
      assert.equal(await desktop.evaluate(() => decoys.length), 1);
      await desktop.locator('#act-melee').click();
      assert.equal(await desktop.evaluate(() => game.meleeCd > 0), true);
      const before = await desktop.evaluate(() => game.z);
      await desktop.keyboard.press('Shift');
      const after = await desktop.evaluate(() => game.z);
      assert.ok(Math.abs(before - after - 7.8) < 0.01, `Dash distance was ${before - after}`);
      return { dashMetres: before - after, sonarRevealsMimics: true, decoyCount: 1 };
    });

    await check('The player reaches and captures the telemetry beacon through keyboard movement', async () => {
      await moveForward(desktop, -17.0);
      await desktop.waitForFunction(() => game.beaconProgress === 100 && game.objectiveDone, null, { timeout: 6000 });
      assert.equal(await desktop.evaluate(() => sliceLedger.COMPLETE_OBJECTIVE), true);
      return await desktop.evaluate(() => ({ position: { x: game.x, z: game.z }, beacon: game.beaconProgress, objective: game.objectiveDone }));
    });

    let saved;
    await check('Save writes a valid schema 3 snapshot with independently verified SHA-256', async () => {
      await desktop.locator('#btn-save-slice').click();
      await desktop.waitForFunction(() => !busy && sliceLedger.SAVE && localStorage.getItem(SAVE_KEY));
      saved = await desktop.evaluate(() => JSON.parse(localStorage.getItem(SAVE_KEY)));
      assert.equal(saved.schema_version, 3);
      assert.equal(saved.payload.art, 'HADAL_TRENCH');
      const expectedDigest = crypto.createHash('sha256').update(JSON.stringify(saved.payload)).digest('hex');
      assert.equal(saved.digest, expectedDigest);
      assert.equal(saved.payload.bots.length, 4);
      assert.equal(saved.payload.ledger.COMPLETE_OBJECTIVE, true);
      return { schema: saved.schema_version, digest: saved.digest, player: { x: saved.payload.x, z: saved.payload.z }, bots: 4 };
    });

    await check('Restart resets the round; Restore recovers saved progress and all nine slice stages', async () => {
      await desktop.locator('#btn-restart-slice').click();
      const restarted = await desktop.evaluate(() => ({ x: game.x, z: game.z, objective: game.objectiveDone, beacon: game.beaconProgress }));
      assert.deepEqual(restarted, { x: 0, z: 14, objective: false, beacon: 0 });
      await desktop.locator('#btn-restore-slice').click();
      await desktop.waitForFunction(() => !busy && sliceLedger.RESTORE_PROGRESS);
      const restored = await desktop.evaluate(() => ({ x: game.x, z: game.z, objective: game.objectiveDone,
        beacon: game.beaconProgress, stages: Object.values(sliceLedger).filter(Boolean).length }));
      assert.equal(restored.x, saved.payload.x);
      assert.equal(restored.z, saved.payload.z);
      assert.equal(restored.beacon, 100);
      assert.equal(restored.objective, true);
      assert.equal(restored.stages, 9);
      await desktop.screenshot({ path: path.join(output, 'dead-ringer-restored.png') });
      capturedScreenshots.push('dead-ringer-restored.png');
      return { restarted, restored };
    });

    await check('A corrupted save is refused without resetting the current player position', async () => {
      // Explicit storage fault injection. All restore actions still use the UI.
      await desktop.evaluate(envelope => localStorage.setItem(SAVE_KEY, JSON.stringify({ ...envelope, digest: 'invalid-digest' })), saved);
      const before = await desktop.evaluate(() => ({ x: game.x, z: game.z, objective: game.objectiveDone }));
      await desktop.locator('#btn-restore-slice').click();
      await desktop.waitForFunction(() => !busy && document.getElementById('hud-toast').textContent.startsWith('Invalid save.'));
      assert.deepEqual(await desktop.evaluate(() => ({ x: game.x, z: game.z, objective: game.objectiveDone })), before);
      await desktop.evaluate(envelope => localStorage.setItem(SAVE_KEY, JSON.stringify(envelope)), saved);
      return { faultInjection: 'Incorrect stored digest', currentPositionPreserved: true };
    });

    await check('Changing tabs cancels held movement and returning does not leave the player drifting', async () => {
      await desktop.keyboard.down('w');
      await desktop.locator('#tab-btn-design').click();
      await desktop.keyboard.up('w');
      const paused = await desktop.evaluate(() => game.z);
      await desktop.waitForTimeout(300);
      assert.equal(await desktop.evaluate(() => game.z), paused);
      await desktop.locator('#tab-btn-repo').click();
      assert.match(await desktop.locator('#view-repo').innerText(), /six excerpts|reference|missing/i);
      await desktop.locator('#tab-btn-play').click();
      await desktop.waitForTimeout(300);
      assert.equal(await desktop.evaluate(() => game.z), paused);
      return { pausedZ: paused, stoppedOnReturn: true };
    });

    await desktopContext.close();
    desktopContext = null;
    const rawVideo = await desktopVideo.path();
    videoPath = path.join(output, 'dead-ringer-gameplay.webm');
    fs.renameSync(rawVideo, videoPath);
    try { fs.rmdirSync(path.dirname(rawVideo)); } catch (_) {}

    mobileContext = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
    mobile = await mobileContext.newPage();
    await check('Phone-size viewport renders with the Fold tier and no horizontal overflow', async () => {
      await ready(mobile, origin);
      assert.equal(await mobile.locator('#tier-select').inputValue(), 'FOLD_SAFE');
      const layout = await mobile.evaluate(() => ({ viewportWidth: innerWidth, documentWidth: document.documentElement.scrollWidth,
        canvas: { width: renderer.domElement.width, height: renderer.domElement.height } }));
      assert.ok(layout.documentWidth <= layout.viewportWidth + 1, `Horizontal overflow: ${JSON.stringify(layout)}`);
      assert.ok(layout.canvas.width > 0 && layout.canvas.height > 0);
      return layout;
    });

    await check('Chromium touch input moves the joystick, morphs, anchors and releases cleanly', async () => {
      await mobile.locator('#joy-zone').scrollIntoViewIfNeeded();
      const bounds = await mobile.locator('#joy-zone').boundingBox();
      const touch = { x: bounds.x + bounds.width / 2, y: bounds.y + bounds.height / 2 - 28, id: 1, radiusX: 5, radiusY: 5, force: 1 };
      const cdp = await mobileContext.newCDPSession(mobile);
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [touch] });
      try { await mobile.waitForFunction(() => game.z < 4.8, null, { timeout: 6000 }); }
      finally { await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); }
      const stoppedZ = await mobile.evaluate(() => game.z);
      assert.equal(await mobile.evaluate(() => game.joyX === 0 && game.joyY === 0), true);
      await mobile.locator('#act-morph').tap();
      assert.equal(await mobile.evaluate(() => game.isDisguised && game.propId === 'naval_mine'), true);
      await mobile.locator('#act-lock').tap();
      assert.equal(await mobile.evaluate(() => game.isLocked), true);
      await mobile.locator('#act-sonar').tap();
      assert.equal(await mobile.evaluate(() => game.sonarCd > 0), true);
      await mobile.waitForTimeout(250);
      assert.equal(await mobile.evaluate(() => game.z), stoppedZ);
      await mobile.screenshot({ path: path.join(output, 'dead-ringer-phone.png'), fullPage: true });
      capturedScreenshots.push('dead-ringer-phone.png');
      await cdp.detach();
      return { input: 'CDP synthetic touch delivered by Chromium', stoppedZ, mineMorph: true, anchor: true };
    });

    await check('Both browser sessions finish without application or asset errors', async () => {
      assert.deepEqual(browserErrors, []);
      assert.deepEqual(networkErrors, []);
      assert.deepEqual(externalRequests, []);
      return { browserErrors: 0, failedRequests: 0, externalRequests: 0 };
    });
  } catch (error) {
    failure = error;
    process.stderr.write(`${error.stack || error}\n`);
    for (const [label, page] of [['desktop', desktop], ['phone', mobile]]) {
      if (page && !page.isClosed()) { try { await page.screenshot({ path: path.join(output, `failure-${label}.png`), fullPage: true }); } catch (_) {} }
    }
  } finally {
    if (desktopContext) { try { await desktopContext.close(); } catch (_) {} }
    if (mobileContext) { try { await mobileContext.close(); } catch (_) {} }
    if (!videoPath && desktopVideo) {
      try { const raw = await desktopVideo.path(); videoPath = path.join(output, 'dead-ringer-gameplay.webm'); fs.renameSync(raw, videoPath); } catch (_) {}
    }
    if (browser) { try { await browser.close(); } catch (_) {} }
    await new Promise(resolve => server.close(resolve));
    const report = { project: 'DEAD RINGER: HADAL // TRENCH', startedAt: started.toISOString(), finishedAt: new Date().toISOString(),
      status: failure?.code === 'BROWSER_RUNTIME_UNAVAILABLE' ? 'blocked' : failure ? 'fail' : 'pass', scope: 'Local browser application; no deployment, native engine, physical device, controller or multiplayer verification',
      source, results, observations, browserErrors, networkErrors, externalRequests,
      screenshots: capturedScreenshots,
      video: videoPath && fs.existsSync(videoPath) ? path.basename(videoPath) : null,
      ...(failure ? { error: failure.message } : {}) };
    fs.writeFileSync(path.join(output, 'browser-results.json'), JSON.stringify(report, null, 2) + '\n');
    process.stdout.write(`${report.status.toUpperCase()}: ${results.filter(result => result.status === 'pass').length}/${results.length} checks. Evidence: ${output}\n`);
    if (failure) process.exitCode = report.status === 'blocked' ? 2 : 1;
  }
}

main().catch(error => { process.stderr.write(`${error.stack || error}\n`); process.exitCode = 1; });
