#!/usr/bin/env node
'use strict';

// Genuine, normal-clock capture of the shipped browser game. This helper never
// installs Playwright clock control, changes actor/world state, or patches the
// renderer. Canvas capture excludes the DOM HUD; separate page screenshots show it.
// Do not run concurrently with the functional browser acceptance suites.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const root = path.resolve(__dirname, '../..');
const { createServer } = require(path.join(root, 'server.js'));
const { installGamepadFixtures } = require(path.join(root, 'scripts/browser-together.cjs'));

const EXPECTED_CORE = 'e8814cb926a04e2e555211093b8ed79d6c01ce92f782237a45d873e207c8f981';
const OUTPUT_ROOT = path.join(__dirname, 'canvas-capture');
const args = process.argv.slice(2);
const option = (name, fallback) => args.find(arg => arg.startsWith('--' + name + '='))?.split('=').slice(1).join('=') ?? fallback;
const mode = option('mode', 'pilot');
const validModes = ['pilot', 'solo', 'together', 'phone', 'all'];
const missionLimitMs = Math.max(30000, Math.min(600000, Number(option('mission-limit-ms', '240000')) || 240000));
const desktopWidth = Math.max(681, Math.min(1920, Number(option('width', '960')) || 960));
const desktopHeight = Math.max(400, Math.min(1200, Number(option('height', '600')) || 600));
const togetherMission = args.includes('--together-mission');
const hash = data => crypto.createHash('sha256').update(data).digest('hex');
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
const isoStamp = () => new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
const log = value => process.stdout.write(JSON.stringify(value) + '\n');
let lastLog = 0;

function sourceIdentity() {
  const files = ['index.html', 'server.js', 'package.json'];
  for (const directory of ['js', 'css', 'vendor', 'assets']) {
    const visit = relative => {
      for (const entry of fs.readdirSync(path.join(root, relative), { withFileTypes: true })) {
        const next = path.join(relative, entry.name);
        if (entry.isDirectory()) visit(next);
        else if (entry.isFile()) files.push(next.split(path.sep).join('/'));
      }
    };
    visit(directory);
  }
  let commit = null;
  try { commit = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch (_) {}
  return { commit, sha256: Object.fromEntries(files.sort().map(file => [file, hash(fs.readFileSync(path.join(root, file)))])) };
}

function matchFunctionalReport(relative, minimum, source) {
  const reportPath = path.join(root, relative);
  const report = JSON.parse(fs.readFileSync(reportPath, 'utf8'));
  assert.ok(report.summary?.total >= minimum && report.summary?.passed === report.summary?.total && report.summary?.failed === 0,
    `${relative} does not yet contain the complete successful functional suite.`);
  assert.notEqual(report.source?.stableDuringRun, false, 'Functional source was unstable.');
  for (const [file, digest] of Object.entries(source.sha256)) {
    assert.equal(report.source?.sha256?.[file], digest, `Capture source differs from functional evidence: ${file}`);
    if (report.source.sha256AfterTests) assert.equal(report.source.sha256AfterTests[file], digest, `Functional end-source mismatch: ${file}`);
  }
  return { file: relative, fileSha256: hash(fs.readFileSync(reportPath)), functionalSummary: report.summary,
    overallStatus: report.status, note: 'Functional success is checked separately from any failed earlier media attempt.' };
}

async function bounded(promise, ms, label) {
  let timer;
  try { return await Promise.race([promise, new Promise((_, reject) => { timer = setTimeout(() => reject(new Error(label + ' timed out')), ms); })]); }
  finally { clearTimeout(timer); }
}

async function snapshot(page) {
  return bounded(page.evaluate(() => ({
    wallTime: Date.now(), performanceTime: performance.now(), elapsed: game.elapsed,
    x: game.x, z: game.z, yaw: game.yaw, hp: game.hp, shield: game.shield, ammo: game.ammo,
    cellCarrier: game.cellCarrier, cellRecovered: game.cellRecovered, objectiveDone: game.objectiveDone,
    beaconProgress: game.beaconProgress, failed: game.failed,
    forward: inputFrames[0]?.forward ?? null, strafe: inputFrames[0]?.strafe ?? null,
    renderFrame: renderer.info.render.frame, renderCalls: renderer.info.render.calls, renderTriangles: renderer.info.render.triangles,
    hasFocus: document.hasFocus(), hidden: document.hidden, visibility: document.visibilityState,
    activeElement: { tag: document.activeElement?.tagName, id: document.activeElement?.id || '' },
    graphics: document.getElementById('tier-select').value,
    canvas: { width: renderer.domElement.width, height: renderer.domElement.height },
    actors: activePlayers().map(a => ({ id: a.id, x: a.state.x, z: a.state.z, yaw: a.state.yaw,
      hp: a.state.hp, shield: a.state.shield, ammo: a.state.ammo, moving: a.moving })),
    input: inputRouter.snapshot(),
    audio: { muted: Sfx.muted, unavailable: Sfx.unavailable, contextState: Sfx.ctx?.state || null }
  })), 12000, 'Read-only runtime checkpoint');
}

async function checkpoint(page, report, label) {
  const state = await snapshot(page);
  const entry = { label, nodeWallTime: Date.now(), ...state };
  report.checkpoints.push(entry);
  fs.appendFileSync(report.checkpointPath, JSON.stringify(entry) + '\n');
  if (Date.now() - lastLog > 4500) {
    lastLog = Date.now();
    log({ mode: report.mode, label, wallSeconds: +((Date.now() - report.startedAt) / 1000).toFixed(1),
      gameSeconds: +state.elapsed.toFixed(2), x: +state.x.toFixed(2), z: +state.z.toFixed(2),
      forward: state.forward, frame: state.renderFrame, focus: state.hasFocus, visibility: state.visibility });
  }
  return state;
}

async function ready(page, origin) {
  await page.goto(origin, { waitUntil: 'networkidle', timeout: 30000 });
  await page.waitForFunction(() => typeof renderer !== 'undefined' && renderer && typeof inputRouter !== 'undefined' && inputRouter && players.length === 2,
    null, { timeout: 30000 });
  await page.bringToFront();
  await page.locator('#tier-select').selectOption('FOLD_SAFE');
  // Public center click initializes/resumes audio without firing or moving.
  await page.locator('#joy-zone').click();
  await page.locator('#three-canvas').focus();
  const first = await snapshot(page);
  await page.waitForFunction(frame => renderer.info.render.frame > frame, first.renderFrame, { timeout: 20000 });
}

async function fullPageScreenshot(page, report, label) {
  const file = path.join(report.directory, label + '.png');
  await page.screenshot({ path: file, fullPage: true, timeout: 15000 });
  report.screenshots.push({ file: path.relative(root, file), sha256: hash(fs.readFileSync(file)),
    scope: 'Genuine full-page browser screenshot, including DOM HUD and controls. No image generation or compositing.' });
}

async function beginCanvasRecording(page, report) {
  const file = path.join(report.directory, 'runtime.webm');
  fs.writeFileSync(file, Buffer.alloc(0));
  let expectedSequence = 0, bytesWritten = 0;
  await page.exposeBinding('__appendActualCanvasChunk', async (source, sequence, base64) => {
    assert.equal(source.page, page);
    assert.equal(sequence, expectedSequence++, 'MediaRecorder chunk order changed.');
    const chunk = Buffer.from(base64, 'base64');
    assert.ok(chunk.length < 8 * 1024 * 1024, 'Unexpectedly large recorder chunk.');
    bytesWritten += chunk.length;
    assert.ok(bytesWritten <= 96 * 1024 * 1024, 'Capture exceeds bounded evidence storage.');
    fs.appendFileSync(file, chunk);
  });
  const metadata = await page.evaluate(() => {
    const canvas = document.getElementById('three-canvas');
    if (!canvas || typeof canvas.captureStream !== 'function' || typeof MediaRecorder !== 'function') throw new Error('Native canvas capture/MediaRecorder is unavailable.');
    const stream = canvas.captureStream(10);
    const proof = { stream, recorder: null, queue: Promise.resolve(), sequence: 0, bytes: 0,
      errors: [], tappedConnections: 0, startedAt: Date.now(), startedPerformance: performance.now(),
      gameElapsedStart: game.elapsed, originalConnect: AudioNode.prototype.connect, audioDestination: null, audioReason: null };
    const context = Sfx.ctx;
    if (context && context.state === 'running' && !Sfx.unavailable && !Sfx.muted) {
      try {
        proof.audioDestination = context.createMediaStreamDestination();
        for (const track of proof.audioDestination.stream.getAudioTracks()) stream.addTrack(track);
        AudioNode.prototype.connect = function (target, ...args) {
          const result = proof.originalConnect.call(this, target, ...args);
          if (this.context === context && target === context.destination) {
            proof.originalConnect.call(this, proof.audioDestination); proof.tappedConnections++;
          }
          return result;
        };
      } catch (error) { proof.audioReason = error.message; }
    } else proof.audioReason = Sfx.unavailable ? 'Game reports audio unavailable.' : 'No running unmuted game audio context.';
    const withAudio = stream.getAudioTracks().length > 0;
    const formats = withAudio ? ['video/webm;codecs=vp8,opus', 'video/webm'] : ['video/webm;codecs=vp8', 'video/webm'];
    const mimeType = formats.find(type => MediaRecorder.isTypeSupported(type));
    if (!mimeType) { AudioNode.prototype.connect = proof.originalConnect; stream.getTracks().forEach(t => t.stop()); throw new Error('No supported native WebM recorder format.'); }
    const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 1000000, audioBitsPerSecond: 96000 });
    proof.recorder = recorder;
    recorder.ondataavailable = event => {
      if (!event.data.size) return;
      const blob = event.data;
      // Stream chunks to Node sequentially; never retain a full mission in browser RAM.
      proof.queue = proof.queue.then(async () => {
        const bytes = new Uint8Array(await blob.arrayBuffer()); let binary = '';
        for (let i = 0; i < bytes.length; i += 32768) binary += String.fromCharCode(...bytes.subarray(i, i + 32768));
        await window.__appendActualCanvasChunk(proof.sequence++, btoa(binary)); proof.bytes += bytes.length;
      }).catch(error => { proof.errors.push(error.message); });
    };
    recorder.onerror = event => proof.errors.push(event.error?.message || 'MediaRecorder error');
    window.__actualCanvasProof = proof;
    recorder.start(500);
    return { mimeType: recorder.mimeType, width: canvas.width, height: canvas.height, requestedCaptureFPS: 10,
      startedAt: proof.startedAt, startedPerformance: proof.startedPerformance, gameElapsedStart: proof.gameElapsedStart,
      audioIncluded: withAudio, audioReason: proof.audioReason, audioContextState: context?.state || null,
      method: 'Native WebGL canvas.captureStream + MediaRecorder. Real game Web Audio is tapped in parallel into the same MediaStream.',
      scope: 'Canvas-only video. DOM HUD/menus are absent; companion full-page screenshots show the complete interface.' };
  });
  report.recording = { ...metadata, file: path.relative(root, file) };
  return file;
}

async function endCanvasRecording(page, report, file) {
  const end = await bounded(page.evaluate(async () => {
    const proof = window.__actualCanvasProof;
    if (!proof) return null;
    try {
      if (proof.recorder.state !== 'inactive') await new Promise((resolve, reject) => {
        const timeout = setTimeout(() => reject(new Error('Recorder stop event timed out')), 8000);
        proof.recorder.addEventListener('stop', () => { clearTimeout(timeout); resolve(); }, { once: true });
        proof.recorder.stop();
      });
      await proof.queue;
      return { stoppedAt: Date.now(), stoppedPerformance: performance.now(), gameElapsedEnd: game.elapsed,
        chunks: proof.sequence, bytes: proof.bytes, tappedConnections: proof.tappedConnections, recorderErrors: proof.errors };
    } finally {
      AudioNode.prototype.connect = proof.originalConnect;
      proof.stream.getTracks().forEach(track => track.stop());
      proof.audioDestination?.disconnect();
    }
  }), 16000, 'Native recorder finalization');
  Object.assign(report.recording, end, { bytesOnDisk: fs.statSync(file).size, sha256: hash(fs.readFileSync(file)) });
  assert.ok(end && end.chunks > 0 && end.bytes > 1000, 'Recorder did not produce genuine media bytes.');
  assert.deepEqual(end.recorderErrors, []);
  if (report.recording.audioIncluded) assert.ok(end.tappedConnections > 0, 'Audio was included but no actual game sound was generated during capture.');
  try {
    const metadata = execFileSync('/usr/bin/ffprobe', ['-v', 'error', '-show_entries', 'format=duration:stream=index,codec_name,codec_type,width,height,avg_frame_rate', '-of', 'json', file],
      { encoding: 'utf8', timeout: 15000 });
    report.recording.mediaProbe = JSON.parse(metadata);
    const video = report.recording.mediaProbe.streams?.find(s => s.codec_type === 'video');
    assert.ok(video && video.width > 0 && video.height > 0, 'ffprobe did not identify a video stream.');
    if (report.recording.audioIncluded) assert.ok(report.recording.mediaProbe.streams.some(s => s.codec_type === 'audio'));
  } catch (error) { report.recording.probeError = error.message; throw error; }
}

async function holdAndObserve(page, report, key, milliseconds, label) {
  const started = Date.now();
  await page.locator('#three-canvas').focus(); await page.keyboard.down(key);
  try { while (Date.now() - started < milliseconds) { await pause(500); await checkpoint(page, report, label); } }
  finally { await page.keyboard.up(key).catch(() => {}); }
}

async function pilot(page, report) {
  report.scope = 'Normal-clock diagnostic pilot: hold W for8seconds, release, then use Sonar and harpoon. No mission-completion claim.';
  const before = await checkpoint(page, report, 'Pilot before W');
  await holdAndObserve(page, report, 'w', 8000, 'Pilot W held');
  await page.keyboard.press('f'); await pause(600); await page.keyboard.press('Space'); await pause(1000);
  const after = await checkpoint(page, report, 'Pilot after release and actions');
  const wall = (after.wallTime - before.wallTime) / 1000;
  report.pilot = { wallSeconds: wall, simulatedGameSeconds: after.elapsed - before.elapsed,
    gameSecondsPerWallSecond: (after.elapsed - before.elapsed) / Math.max(.001, wall),
    renderFrames: after.renderFrame - before.renderFrame,
    renderCallsPerWallSecond: (after.renderFrame - before.renderFrame) / Math.max(.001, wall),
    travelledMetres: Math.hypot(after.x - before.x, after.z - before.z),
    seenForwardInput: report.checkpoints.some(c => c.forward > .5),
    note: 'renderer.info.render.frame counts renderer.render invocations; Together has two invocations per displayed frame.' };
  assert.ok(report.pilot.travelledMetres > .2, 'Pilot W input did not move the actual hunter.');
  assert.ok(report.pilot.renderFrames > 1, 'Pilot did not observe advancing render frames.');
  assert.ok(report.pilot.seenForwardInput, 'Pilot never observed routed forward input.');
}

async function neutralGamepads(page) {
  await page.evaluate(() => window.__togetherHardware.neutral());
  await page.waitForFunction(() => inputRouter.snapshot().slots.filter(s => s.kind === 'gamepad' && s.connected && !s.needsConfirmation).every(s => s.neutralReady),
    null, { timeout: 20000 });
}

async function padPress(page, index, button) {
  const before = await page.evaluate(({ index, button }) => {
    const routing = inputRouter.snapshot(), slot = routing.slots.find(s => s.kind === 'gamepad' && s.index === index);
    const action = Object.entries(routing.bindings.buttons[slot.player]).find(([, value]) => value === button)?.[0];
    const field = { fire: 'ammo', morph: 'surgeCd', anchor: 'bracing', clone: 'decoyCd', sonar: 'sonarCd', melee: 'meleeCd', dash: 'dashCd', reload: 'reloadCd' }[action];
    return { player: slot.player, action, field, value: players[slot.player].state[field] };
  }, { index, button });
  assert.ok(before.field, 'Controller button has no mapped gameplay action.');
  await page.evaluate(({ index, button }) => window.__togetherHardware.button(index, button, 1), { index, button });
  try {
    await page.waitForFunction(before => {
      const current = players[before.player].state[before.field];
      return before.action === 'fire' ? current < before.value : before.action === 'anchor' ? current !== before.value : current > before.value;
    }, before, { timeout: 12000, polling: 100 });
    await pause(350);
  } finally { await page.evaluate(({ index, button }) => window.__togetherHardware.button(index, button, 0), { index, button }); }
}

async function configureTogether(page) {
  await page.locator('#btn-together').click();
  await page.locator('#btn-controls').click();
  await page.locator('#input-p1').selectOption('keyboard');
  await page.locator('#input-p2').selectOption('pad:0');
  await page.locator('#close-controls').click();
  await page.waitForFunction(() => !document.getElementById('controls-dialog').open);
  await page.locator('#three-canvas').focus();
  await neutralGamepads(page);
}

async function realMission(page, report) {
  report.scope = 'Continuous normal-clock mission attempt using ordinary keyboard inputs: recover relay cell, return to extraction, remain for the actual3-second objective. Success is claimed only if objectiveDone becomes true.';
  const deadline = Date.now() + missionLimitMs;
  let phase = 'recover', abilityUsed = false, lastProgressAt = Date.now(), lastState;
  await page.locator('#three-canvas').focus();
  await page.keyboard.press('f'); await page.keyboard.press('e');
  await page.keyboard.down('w'); await page.keyboard.down('Space');
  try {
    while (Date.now() < deadline) {
      await pause(700);
      const state = await checkpoint(page, report, 'Ordinary-input mission: ' + phase);
      assert.ok(!state.failed && state.hp > 0, 'Hunter was downed during the genuine recorded attempt.');
      if (lastState && (Math.hypot(state.x - lastState.x, state.z - lastState.z) > .02 || state.beaconProgress > lastState.beaconProgress)) lastProgressAt = Date.now();
      lastState = state;
      if (Date.now() - lastProgressAt > 45000 && phase !== 'extract') throw new Error('No observable mission movement for45seconds; preserving the failed attempt.');
      if (phase === 'recover' && !abilityUsed && state.z < 0) { await page.keyboard.press('q'); abilityUsed = true; }
      if (phase === 'recover' && state.cellCarrier === 0) {
        await page.keyboard.up('w'); await page.keyboard.down('s'); phase = 'return';
        await checkpoint(page, report, 'Power cell genuinely recovered');
      }
      if (phase === 'return' && state.z >= 12) {
        await page.keyboard.up('s'); phase = 'extract';
        await page.keyboard.press('e'); await page.keyboard.press('l');
      }
      if (state.objectiveDone) {
        report.mission = { completed: true, actualCarrier: state.cellCarrier, extractionProgress: state.beaconProgress,
          gameElapsed: state.elapsed, wallTime: Date.now(), input: 'Keyboard W/S, held Space, F/E/Q/L. No actor or mission state assignment.' };
        await pause(1000); return;
      }
    }
    throw new Error(`Real mission did not finish within${missionLimitMs / 1000}wall seconds.`);
  } finally {
    for (const key of ['w', 's', 'Space']) await page.keyboard.up(key).catch(() => {});
  }
}

async function togetherDemo(page, report) {
  report.scope = 'Normal-clock Together interaction demonstration: independent keyboard P1 and explicitly simulated standard controller P2, movement, Sonar, echo beacon, harpoon and Brace. No full-mission claim.';
  const before = await checkpoint(page, report, 'Together before input');
  await page.locator('#three-canvas').focus();
  await page.keyboard.down('w');
  await page.evaluate(() => window.__togetherHardware.axes(0, [.2, -.8, 0, 0]));
  const started = Date.now();
  try {
    while (Date.now() - started < 8500) { await pause(700); await checkpoint(page, report, 'Two independent inputs held'); }
  } finally { await page.keyboard.up('w'); await page.evaluate(() => window.__togetherHardware.neutral()); }
  await page.keyboard.press('f'); await padPress(page, 0, 5);
  const ammoBefore = (await snapshot(page)).actors.map(a => a.ammo);
  await page.keyboard.down('Space'); await page.evaluate(() => window.__togetherHardware.button(0, 7, 1));
  try {
    await page.waitForFunction(ammo => players[0].state.ammo < ammo[0] && players[1].state.ammo < ammo[1], ammoBefore, { timeout: 12000, polling: 100 });
    await pause(650);
  } finally { await page.keyboard.up('Space'); await page.evaluate(() => window.__togetherHardware.button(0, 7, 0)); }
  await page.keyboard.press('q'); await padPress(page, 0, 12); await pause(1300);
  const after = await checkpoint(page, report, 'Together after independent actions');
  const moved = id => Math.hypot(after.actors[id].x - before.actors[id].x, after.actors[id].z - before.actors[id].z);
  assert.ok(moved(0) > .2 && moved(1) > .2, 'Both real actors must move from their separately owned inputs.');
  report.interactions = { p1Travelled: moved(0), p2Travelled: moved(1),
    p1Input: 'Playwright keyboard', p2Input: 'Explicit navigator.getGamepads standard-controller fixture', physicalGamepadTested: false };
}

async function phoneDemo(page, report) {
  report.scope = 'Normal-clock emulated phone touch interaction demonstration, with native canvas video and real game audio if available. This is not a physical-phone or full-mission test.';
  const before = await checkpoint(page, report, 'Phone before touch');
  const session = await page.context().newCDPSession(page);
  const zone = await page.locator('#joy-zone').boundingBox();
  assert.ok(zone, 'Touch joystick has no visible bounds.');
  const x = zone.x + zone.width / 2, y = zone.y + zone.height / 2;
  await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ id: 1, x, y, radiusX: 5, radiusY: 5, force: 1 }] });
  await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ id: 1, x, y: y - 28, radiusX: 5, radiusY: 5, force: 1 }] });
  const start = Date.now();
  try { while (Date.now() - start < 6500) { await pause(650); await checkpoint(page, report, 'Phone touch joystick held'); } }
  finally { await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }).catch(() => {}); }
  for (const selector of ['#act-sonar', '#act-fire', '#act-morph', '#act-decoy']) {
    await page.locator(selector).tap(); await pause(1000);
  }
  await pause(1200);
  const after = await checkpoint(page, report, 'Phone after touch actions');
  report.interactions = { travelledMetres: Math.hypot(after.x - before.x, after.z - before.z),
    input: 'CDP synthetic touch and Playwright taps on actual UI', physicalPhoneTested: false };
  assert.ok(report.interactions.travelledMetres > .2, 'Actual touch movement did not move the hunter.');
  await session.detach();
}

async function captureOne(kind) {
  const startedAt = Date.now();
  const directory = path.join(OUTPUT_ROOT, kind + '-' + isoStamp());
  fs.mkdirSync(directory, { recursive: true });
  fs.copyFileSync(__filename, path.join(directory, 'capture-helper-source.cjs'));
  const report = { mode: kind, startedAt, status: 'running', directory, checkpointPath: path.join(directory, 'checkpoints.jsonl'),
    source: sourceIdentity(), functionalEvidence: [], checkpoints: [], screenshots: [], errors: [], externalRequests: [],
    captureTool: { file: path.relative(root, __filename), sha256: hash(fs.readFileSync(__filename)), fixtureFunctionSha256: hash(installGamepadFixtures.toString()) },
    constraints: { normalClock: true, directGameplayStateChanges: false, rendererModified: false,
      generatedFrames: false, physicalDeviceTested: false, nativeEngineTested: false, fullPageVideo: false } };
  const reportPath = path.join(directory, 'capture.json');
  const write = () => fs.writeFileSync(reportPath, JSON.stringify(report, null, 2) + '\n');
  let browser, context, page, server, file, recorderFinished = false;
  try {
    assert.equal(report.source.sha256['js/dead-ringer.js'], EXPECTED_CORE, 'Production core changed; obtain matching successful functional evidence before recording.');
    report.functionalEvidence.push(matchFunctionalReport('artifacts/hunters-proof/hunters-results.json', 22, report.source));
    if (kind === 'together') report.functionalEvidence.push(matchFunctionalReport('artifacts/together-proof/hunters/together-results.json', 24, report.source));
    write();
    const playwright = require(require.resolve('playwright', { paths: [root, process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES].filter(Boolean) }));
    const executable = process.env.CHROMIUM_EXECUTABLE_PATH || '/tmp/chromium';
    browser = await playwright.chromium.launch({ executablePath: executable, headless: true,
      args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
    server = createServer();
    await new Promise((resolve, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', resolve); });
    const origin = `http://127.0.0.1:${server.address().port}`;
    const mobile = kind === 'phone';
    const viewport = mobile ? { width: 390, height: 844 } : { width: desktopWidth, height: desktopHeight };
    context = await browser.newContext({ viewport, deviceScaleFactor: 1, isMobile: mobile, hasTouch: mobile });
    if (kind === 'together') await context.addInitScript(installGamepadFixtures);
    page = await context.newPage();
    page.on('pageerror', error => report.errors.push({ type: 'pageerror', message: error.message }));
    page.on('crash', () => report.errors.push({ type: 'crash', message: 'Chromium target crashed.' }));
    page.on('console', event => { if (event.type() === 'error') report.errors.push({ type: 'console', message: event.text() }); });
    page.on('request', request => { const url = request.url(); if (/^https?:/.test(url) && !url.startsWith(origin + '/')) report.externalRequests.push(url); });
    await ready(page, origin);
    if (kind === 'together') await configureTogether(page);
    report.environment = { browser: await browser.version(), executable, viewport, node: process.version, platform: process.platform,
      deviceScaleFactor: 1, graphicsPreset: 'FOLD_SAFE (Low), selected through public UI',
      rendering: 'Chromium WebGL / software SwiftShader', capture: 'Native canvas stream; no Playwright recordVideo',
      input: kind === 'together' ? 'Keyboard and explicitly simulated standard controller' : mobile ? 'Synthetic touch on emulated phone' : 'Playwright keyboard/pointer',
      clock: 'Unmodified browser requestAnimationFrame, performance.now and wall time.' };
    await checkpoint(page, report, 'Ready');
    await fullPageScreenshot(page, report, 'page-before');
    file = await beginCanvasRecording(page, report); write();
    if (kind === 'pilot') await pilot(page, report);
    else if (kind === 'solo') await realMission(page, report);
    else if (kind === 'together' && togetherMission) {
      await togetherDemo(page, report);
      const introduction = report.scope;
      await realMission(page, report);
      report.scope = introduction.replace('No full-mission claim.', '') + ' Followed continuously by actual relay recovery, return and completed shared extraction using ordinary inputs.';
    }
    else if (kind === 'together') await togetherDemo(page, report);
    else await phoneDemo(page, report);
    await endCanvasRecording(page, report, file); recorderFinished = true;
    await fullPageScreenshot(page, report, 'page-after');
    await checkpoint(page, report, 'Finished');
    assert.deepEqual(report.errors, [], 'Capture produced browser/application errors.');
    assert.deepEqual(report.externalRequests, [], 'Capture loaded an external dependency.');
    report.source.sha256After = sourceIdentity().sha256;
    assert.deepEqual(report.source.sha256After, report.source.sha256, 'Production source changed during capture.');
    report.source.stableDuringRun = true;
    report.status = 'captured';
  } catch (error) {
    report.status = 'failed'; report.failure = error.stack || String(error);
    if (page && !page.isClosed() && file && !recorderFinished) {
      try { await endCanvasRecording(page, report, file); recorderFinished = true; }
      catch (recordingError) { report.finalizationFailure = recordingError.message; }
    }
    if (file && fs.existsSync(file)) report.partialMedia = { file: path.relative(root, file), bytes: fs.statSync(file).size,
      scope: 'Preserved actual failed attempt. It is not claimed as a completed successful demonstration.' };
  } finally {
    if (context) await bounded(context.close().catch(() => {}), 15000, 'Context cleanup').catch(error => { report.cleanupError = error.message; });
    if (browser) await bounded(browser.close().catch(() => {}), 15000, 'Browser cleanup').catch(error => { report.cleanupError = error.message; });
    if (server) { server.closeAllConnections?.(); await new Promise(resolve => server.close(resolve)); }
    report.finishedAt = Date.now(); report.wallSeconds = (report.finishedAt - startedAt) / 1000;
    write();
  }
  log({ mode: kind, status: report.status, report: path.relative(root, reportPath), video: report.recording?.file,
    failure: report.failure?.split('\n')[0], pilot: report.pilot });
  return report;
}

async function main() {
  if (args.includes('--help')) {
    process.stdout.write('Usage: node artifacts/hunters-proof/capture-real-missions.cjs --mode=pilot|solo|together|phone|all [--together-mission] [--mission-limit-ms=240000] [--width=960] [--height=600]\nDefault is an8-second normal-clock W-held pilot. Run only after QA releases its browser session. No Playwright clock or recordVideo pipeline is used.\n');
    return;
  }
  assert.ok(validModes.includes(mode), 'Unknown capture mode.');
  fs.mkdirSync(OUTPUT_ROOT, { recursive: true });
  const modes = mode === 'all' ? ['pilot', 'solo', 'together', 'phone'] : [mode];
  const index = { startedAt: Date.now(), requestedMode: mode, results: [] };
  for (const kind of modes) {
    const report = await captureOne(kind);
    index.results.push({ mode: kind, status: report.status, report: path.relative(root, path.join(report.directory, 'capture.json')),
      video: report.recording?.file, missionCompleted: report.mission?.completed || false });
    fs.writeFileSync(path.join(OUTPUT_ROOT, 'latest-index.json'), JSON.stringify(index, null, 2) + '\n');
    if (report.status !== 'captured') { process.exitCode = 1; break; }
  }
}

module.exports = { captureOne, sourceIdentity, matchFunctionalReport };
if (require.main === module) main().catch(error => { process.stderr.write(error.stack + '\n'); process.exitCode = 1; });
