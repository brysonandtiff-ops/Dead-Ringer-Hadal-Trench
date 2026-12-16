'use strict';

// Compatibility entry point for local verification. Prefer npm run verify.
const { spawnSync } = require('node:child_process');
const path = require('node:path');

for (const args of [
  [path.join(__dirname, 'scripts/verify-dead-ringer.cjs')],
  ['--test', path.join(__dirname, 'tests/server.test.cjs'), path.join(__dirname, 'tests/input-router.test.cjs'), path.join(__dirname, 'tests/hunters-state.test.cjs'), path.join(__dirname, 'tests/pressure-war.test.cjs'), path.join(__dirname, 'tests/hadal-royale.test.cjs'), path.join(__dirname, 'tests/hadal-basin-world.test.cjs'), path.join(__dirname, 'tests/hadal-visual-v2.test.cjs'), path.join(__dirname, 'tests/hadal-visual-v3.test.cjs'), path.join(__dirname, 'tests/hadal-graphics.test.cjs'), path.join(__dirname, 'tests/hadal-environment-v5.test.cjs'), path.join(__dirname, 'tests/hadal-gameplay-team.test.cjs'), path.join(__dirname, 'tests/hadal-static-model-export.test.cjs'), path.join(__dirname, 'tests/hadal-tides-v7.test.cjs'), path.join(__dirname, 'tests/hadal-water-v8.test.cjs'), path.join(__dirname, 'tests/hadal-wreck-v9.test.cjs'), path.join(__dirname, 'tests/hadal-capture.test.cjs'), path.join(__dirname, 'tests/hadal-wreck-v10.test.cjs'), path.join(__dirname, 'tests/hadal-wreck-royale.test.cjs'), path.join(__dirname, 'tests/hadal-high-ground.test.cjs'), path.join(__dirname, 'tests/hadal-tactical-v15.test.cjs'), path.join(__dirname, 'tests/hadal-tactical-balance.test.cjs'), path.join(__dirname, 'tests/hadal-visual-v16.test.cjs'), path.join(__dirname, 'tests/hadal-lighting-v17.test.cjs'), path.join(__dirname, 'tests/hadal-salvage-v18.test.cjs'), path.join(__dirname, 'tests/hadal-weapon-feel-v19.test.cjs'), path.join(__dirname, 'tests/hadal-abyssal-depth-v191.test.cjs'), path.join(__dirname, 'tests/hadal-surface-texture-v192.test.cjs'), path.join(__dirname, 'tests/hadal-architecture-v193.test.cjs'), path.join(__dirname, 'tests/hadal-basalt-v194.test.cjs'), path.join(__dirname, 'tests/hadal-wet-light-v195.test.cjs')],
]) {
  const result = spawnSync(process.execPath, args, { cwd: __dirname, stdio: 'inherit' });
  if (result.error || result.status !== 0) process.exit(result.status || 1);
}
