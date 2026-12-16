'use strict';

// Source and packaging checks only: these do not certify gameplay or real devices.
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const root = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
assert.match(html, /<title>DEAD RINGER: HADAL \/\/ TRENCH/);
assert.doesNotMatch(html, /\b(?:HYPERSTRIKE|AETHERIA)\b/i, 'The active entry point must use the new game identity.');

const expectedAssets = new Set([
  'css/dead-ringer.css',
  'css/dead-ringer-together.css',
  'css/dead-ringer-hunters.css',
  'js/dead-ringer-input.js',
  'js/dead-ringer-world.js',
  'css/tailwind-3.4.17.min.css',
  'js/dead-ringer.js',
  'vendor/three-r128.min.js',
  'assets/dead-ringer-abyssal-hunters-concept.png',
]);
const references = [...html.matchAll(/\b(?:src|href)\s*=\s*["']([^"']+)["']/g)].map(match => match[1]);
for (const reference of references) {
  if (reference.startsWith('#') || reference.startsWith('data:')) continue;
  assert.doesNotMatch(reference, /^(?:[a-z]+:|\/\/)/i, `Runtime assets must stay local: ${reference}`);
  const pathname = reference.split(/[?#]/)[0].replace(/^\.\//, '').replace(/^\//, '');
  const resolved = path.resolve(root, pathname);
  assert.ok(resolved.startsWith(root + path.sep), `Asset escapes the repository: ${reference}`);
  assert.ok(fs.statSync(resolved).isFile(), `Missing linked asset: ${reference}`);
  expectedAssets.delete(pathname);
}
assert.equal(expectedAssets.size, 0, `Required assets are not linked: ${[...expectedAssets].join(', ')}`);

// The owner approved a new active direction; keep the original migration art
// intact as historical provenance without requiring it in the current UI.
const reference = JSON.parse(fs.readFileSync(path.join(root, 'docs/REFERENCE_MANIFEST.json'), 'utf8'));
const originalArt = reference.parts_at_extraction.find(part => part.path === 'assets/dead-ringer-hadal-trench-concept.jpg');
assert.ok(originalArt, 'The original concept must remain documented in the extraction manifest.');
assert.equal(crypto.createHash('sha256').update(fs.readFileSync(path.join(root, originalArt.path))).digest('hex'), originalArt.sha256,
  'The historical owner-supplied concept bytes must remain unchanged.');
assert.match(html, /ABYSSAL HUNTERS/);
const runtime = fs.readFileSync(path.join(root, 'js/dead-ringer.js'), 'utf8');
assert.doesNotMatch(runtime, /\b(?:isDisguised|propId|worldProps)\b/, 'The active Hunter runtime must not retain the removed prop-form mechanic.');

for (const relativePath of ['server.js', 'test_suite.js', 'scripts/verify-dead-ringer.cjs', 'scripts/browser-hunters.cjs', 'scripts/browser-together.cjs', 'tests/server.test.cjs', 'tests/input-router.test.cjs', 'js/dead-ringer-input.js', 'js/dead-ringer-world.js', 'js/dead-ringer.js', 'vendor/three-r128.min.js']) {
  const result = spawnSync(process.execPath, ['--check', path.join(root, relativePath)], { encoding: 'utf8' });
  assert.equal(result.status, 0, `${relativePath}: ${result.stderr || result.error || 'syntax check failed'}`);
}

// Pressure War is a separately allowlisted page using bundled assets only.
const arena = fs.readFileSync(path.join(root, 'arena.html'), 'utf8');
assert.match(arena, /PRESSURE WAR/);
for (const m of arena.matchAll(/\b(?:src|href)\s*=\s*["']([^"']+)["']/g)) {
  const resolved = path.resolve(root, m[1]);
  assert.ok(resolved.startsWith(root + path.sep) && fs.statSync(resolved).isFile(), 'Invalid arena asset: ' + m[1]);
}
for (const file of ['js/dead-ringer-arena-rules.js', 'js/dead-ringer-arena.js', 'tests/pressure-war.test.cjs']) {
  assert.equal(spawnSync(process.execPath, ['--check', path.join(root, file)], {encoding:'utf8'}).status, 0, file);
}

// The owner-approved Royale world reference is not a runtime asset or achieved quality.
const royaleArt = JSON.parse(fs.readFileSync(path.join(root, 'docs/HADAL_ROYALE_ART_BASELINE.json'), 'utf8'));
assert.equal(royaleArt.id, 'HADAL-ROYALE-WORLD-ART-V1');
assert.equal(royaleArt.status, 'OWNER_APPROVED_TARGET_NOT_RUNTIME_CERTIFIED');
assert.equal(royaleArt.reference.path, 'docs/references/dead-ringer-royale-world-baseline-v1.png');
assert.equal(royaleArt.reference.sha256, 'a1f53204d51a8ceff76e08ba59df554fd0fb9ee46c64c1745399a572c468775f');
assert.equal(royaleArt.reference.immutable, true);
const royaleArtBytes = fs.readFileSync(path.join(root, royaleArt.reference.path));
assert.equal(royaleArtBytes.length, 3537142);
assert.equal(royaleArtBytes.readUInt32BE(16), 1672);
assert.equal(royaleArtBytes.readUInt32BE(20), 941);
assert.equal(crypto.createHash('sha256').update(royaleArtBytes).digest('hex'), royaleArt.reference.sha256, 'Approved Royale art reference bytes must remain unchanged.');
assert.equal(crypto.createHash('sha256').update(fs.readFileSync(path.join(root, 'assets/dead-ringer-abyssal-hunters-concept.png'))).digest('hex'),
  '21d4f032fc2e8e5f7dcec9648af093688131a1dc8fcb1c924797245fca365856', 'Original mission art reference must remain unchanged.');
assert.ok(fs.existsSync(path.join(root, 'docs/HADAL_ROYALE_ART_BASELINE.md')));
console.log('PASS — immutable Royale world-art reference and original mission art (not runtime certification).');

// Verify the project ownership snapshot; this is not worker readiness or certification.
const studioAreas = JSON.parse(fs.readFileSync(path.join(root, 'docs/HADAL_ROYALE_TEAM_ASSIGNMENTS.json'), 'utf8'));
assert.equal(studioAreas.baseline_id, royaleArt.id);
assert.equal(studioAreas.assignment_status, 'OWNERSHIP_ASSIGNED_NOT_DISPATCHED');
assert.equal(studioAreas.work_order, 'docs/WORK_ORDER.md');
assert.equal(studioAreas.professional_seats.length, 82);
assert.equal(studioAreas.catalog_roles.length, 214);
assert.equal(new Set(studioAreas.catalog_roles.map(x => x.department)).size, 18);
const studioRoleIds = new Set(studioAreas.professional_seats.map(x => x.role_id));
assert.equal(studioRoleIds.size, 82);
assert.equal(new Set(studioAreas.catalog_roles.map(x => x.department + ':' + x.role)).size, 214);
assert.equal(Object.keys(studioAreas.areas).length, 15);
assert.equal(studioAreas.coordination.active_work_order_only, true);
assert.equal(studioAreas.coordination.one_write_lease_per_file, true);
assert.equal(studioAreas.coordination.release_authorized, false);
for (const row of [...studioAreas.professional_seats, ...studioAreas.catalog_roles]) {
  assert.equal(row.execution_status, 'NOT_DISPATCHED');
  assert.ok(Object.hasOwn(studioAreas.areas, row.area));
}
assert.equal(new Set([...studioAreas.professional_seats, ...studioAreas.catalog_roles].map(x => x.area)).size, 15);
for (const [key, area] of Object.entries(studioAreas.areas)) {
  assert.ok(studioRoleIds.has(area.accountable_role), 'Unregistered area owner: ' + key);
  assert.ok(area.deliverable && area.acceptance && area.write_boundary);
  for (const dep of area.depends_on) assert.ok(Object.hasOwn(studioAreas.areas, dep));
}
function verifyAreaDependencies(key, ancestors = new Set()) {
  assert.ok(!ancestors.has(key), 'Studio area dependency cycle: ' + key);
  const next = new Set([...ancestors, key]);
  for (const dep of studioAreas.areas[key].depends_on) verifyAreaDependencies(dep, next);
}
for (const key of Object.keys(studioAreas.areas)) verifyAreaDependencies(key);
assert.ok(studioAreas.areas.P13.depends_on.includes('P12'));
assert.ok(studioAreas.areas.P11.readiness.includes('NO_SERVICE_AUTHORITY'));
console.log('PASS — studio ownership snapshot: 82 production seats, 214 overlapping catalogue roles, 15 acyclic areas; not dispatched.');

// Hadal Royale uses only the bundled renderer, rules, art and input modules.
const royale = fs.readFileSync(path.join(root, 'royale.html'), 'utf8');
assert.match(royale, /LAST SIGNAL STANDING/);
for (const m of royale.matchAll(/\b(?:src|href)\s*=\s*["']([^"']+)["']/g)) {
  const resolved = path.resolve(root, m[1]);
  assert.ok(resolved.startsWith(root + path.sep) && fs.statSync(resolved).isFile(), 'Invalid royale asset: ' + m[1]);
}
for (const file of ['js/dead-ringer-basin-world.js', 'js/dead-ringer-royale-rules.js', 'js/dead-ringer-royale.js', 'tests/hadal-royale.test.cjs', 'tests/hadal-basin-world.test.cjs', 'js/dead-ringer-royale-art.js', 'js/dead-ringer-cpu-renderer.js', 'tests/hadal-visual-v3.test.cjs', 'js/dead-ringer-graphics.js', 'tests/hadal-graphics.test.cjs', 'js/dead-ringer-environment-quality.js', 'tests/hadal-environment-v5.test.cjs', 'tests/hadal-gameplay-team.test.cjs', 'tests/hadal-static-model-export.test.cjs', 'scripts/export-hadal-static-models.cjs', 'js/dead-ringer-tidal.js', 'tests/hadal-tides-v7.test.cjs', 'tests/hadal-water-v8.test.cjs', 'js/dead-ringer-wreck.js', 'tests/hadal-wreck-v9.test.cjs', 'js/dead-ringer-capture.js', 'tests/hadal-capture.test.cjs', 'tests/hadal-wreck-v10.test.cjs', 'tests/hadal-wreck-royale.test.cjs', 'tests/hadal-high-ground.test.cjs', 'tests/hadal-tactical-v15.test.cjs', 'tests/hadal-tactical-balance.test.cjs', 'tests/hadal-visual-v16.test.cjs', 'tests/hadal-lighting-v17.test.cjs', 'tests/hadal-salvage-v18.test.cjs', 'tests/hadal-weapon-feel-v19.test.cjs', 'tests/hadal-abyssal-depth-v191.test.cjs', 'tests/hadal-surface-texture-v192.test.cjs', 'tests/hadal-architecture-v193.test.cjs', 'tests/hadal-basalt-v194.test.cjs', 'tests/hadal-wet-light-v195.test.cjs']) {
  assert.equal(spawnSync(process.execPath, ['--check', path.join(root, file)], {encoding:'utf8'}).status, 0, file);
}

const manifest = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
assert.equal(manifest.name, 'dead-ringer-hadal-trench');
assert.equal(Object.keys(manifest.dependencies || {}).length, 0, 'Runtime dependencies must stay bundled.');
console.log('PASS — Abyssal Hunters identity, local assets, preserved historical artwork, package identity and JavaScript syntax.');
console.log('This check does not verify WebGL rendering, gameplay, audio output or physical devices.');
