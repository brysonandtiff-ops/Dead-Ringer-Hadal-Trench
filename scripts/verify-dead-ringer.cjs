'use strict';

// Source and packaging checks only: these do not certify gameplay or real devices.
const assert = require('node:assert/strict');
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
  'js/dead-ringer-input.js',
  'css/tailwind-3.4.17.min.css',
  'js/dead-ringer.js',
  'vendor/three-r128.min.js',
  'assets/dead-ringer-hadal-trench-concept.jpg',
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

for (const relativePath of ['server.js', 'test_suite.js', 'scripts/verify-dead-ringer.cjs', 'tests/server.test.cjs', 'tests/input-router.test.cjs', 'js/dead-ringer-input.js', 'js/dead-ringer.js', 'vendor/three-r128.min.js']) {
  const result = spawnSync(process.execPath, ['--check', path.join(root, relativePath)], { encoding: 'utf8' });
  assert.equal(result.status, 0, `${relativePath}: ${result.stderr || result.error || 'syntax check failed'}`);
}

const manifest = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
assert.equal(manifest.name, 'dead-ringer-hadal-trench');
assert.equal(Object.keys(manifest.dependencies || {}).length, 0, 'Runtime dependencies must stay bundled.');
console.log('PASS — Dead Ringer title, local asset links, package identity and JavaScript syntax.');
console.log('This check does not verify WebGL rendering, gameplay, audio output or physical devices.');
