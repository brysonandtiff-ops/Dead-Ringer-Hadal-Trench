'use strict';

const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const os = require('node:os');
const http = require('node:http');
const { once } = require('node:events');
const { createServer } = require('../server.js');

let fixtureRoot, server, port, symlinkUnavailable;
function request(url, method = 'GET') {
  return new Promise((resolve, reject) => {
    const req = http.request({ hostname: '127.0.0.1', port, path: url, method }, res => {
      const chunks = [];
      res.on('data', chunk => chunks.push(chunk));
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: Buffer.concat(chunks) }));
    });
    req.on('error', reject);
    req.end();
  });
}

before(async () => {
  fixtureRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'dead-ringer-http-'));
  const publicRoot = path.join(fixtureRoot, 'public');
  for (const dir of ['assets', 'css', 'js', 'vendor', '.git', 'docs']) {
    await fs.mkdir(path.join(publicRoot, dir), { recursive: true });
  }
  await Promise.all([
    fs.writeFile(path.join(publicRoot, 'index.html'), '<title>DEAD RINGER test fixture</title>'),
    fs.writeFile(path.join(publicRoot, 'css/dead-ringer.css'), 'body{background:#04070d}'),
    fs.writeFile(path.join(publicRoot, 'js/dead-ringer.js'), 'window.gameLoaded = true;'),
    fs.writeFile(path.join(publicRoot, 'vendor/three-r128.min.js'), 'window.THREE = {};'),
    fs.writeFile(path.join(publicRoot, 'assets/concept.jpg'), Buffer.from([0xff, 0xd8, 0xff, 0xe0])),
    fs.writeFile(path.join(publicRoot, 'assets/.private.jpg'), 'private asset'),
    fs.writeFile(path.join(publicRoot, '.git/config'), 'private configuration'),
    fs.writeFile(path.join(publicRoot, 'server.js'), 'private server source'),
    fs.writeFile(path.join(publicRoot, 'package.json'), '{"private":true}'),
    fs.writeFile(path.join(publicRoot, 'docs/README.md'), 'private notes'),
    fs.writeFile(path.join(fixtureRoot, 'outside.js'), 'outside secret'),
  ]);
  try {
    await fs.symlink(path.join(fixtureRoot, 'outside.js'), path.join(publicRoot, 'assets/outside.js'));
    await fs.symlink(path.join(publicRoot, 'server.js'), path.join(publicRoot, 'assets/internal.js'));
  } catch (error) {
    if (!['EPERM', 'EACCES', 'ENOSYS'].includes(error.code)) throw error;
    symlinkUnavailable = `This host cannot create test symlinks (${error.code}).`;
  }
  server = createServer({ root: publicRoot });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  port = server.address().port;
});

after(async () => {
  if (server) await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
  if (fixtureRoot) await fs.rm(fixtureRoot, { recursive: true, force: true });
});

test('root and explicit entry point support query strings', async () => {
  for (const url of ['/', '/?preview=1', '/index.html', '/index.html?preview=1']) {
    const response = await request(url);
    assert.equal(response.status, 200, url);
    assert.equal(response.body.toString(), '<title>DEAD RINGER test fixture</title>');
    assert.equal(response.headers['content-type'], 'text/html; charset=utf-8');
  }
});

test('browser assets have correct types and binary bytes remain intact', async () => {
  const cases = [
    ['/css/dead-ringer.css?v=1', 'text/css; charset=utf-8'],
    ['/js/dead-ringer.js', 'text/javascript; charset=utf-8'],
    ['/vendor/three-r128.min.js', 'text/javascript; charset=utf-8'],
    ['/assets/concept.jpg', 'image/jpeg'],
  ];
  for (const [url, type] of cases) {
    const response = await request(url);
    assert.equal(response.status, 200, url);
    assert.equal(response.headers['content-type'], type);
    assert.equal(Number(response.headers['content-length']), response.body.length);
    assert.equal(response.headers['x-content-type-options'], 'nosniff');
  }
  assert.deepEqual((await request('/assets/concept.jpg')).body, Buffer.from([0xff, 0xd8, 0xff, 0xe0]));
});

test('HEAD returns GET headers without a response body', async () => {
  const get = await request('/js/dead-ringer.js');
  const head = await request('/js/dead-ringer.js', 'HEAD');
  assert.equal(head.status, 200);
  assert.equal(head.body.length, 0);
  assert.equal(head.headers['content-length'], get.headers['content-length']);
  assert.equal((await request('/missing.js', 'HEAD')).body.length, 0);
});

test('write methods are rejected and do not change the served page', async () => {
  const before = (await request('/')).body;
  for (const method of ['POST', 'PUT', 'PATCH', 'DELETE']) {
    const response = await request('/', method);
    assert.equal(response.status, 405);
    assert.equal(response.headers.allow, 'GET, HEAD');
  }
  assert.deepEqual((await request('/')).body, before);
});

test('repository metadata, tooling and documentation are never served', async () => {
  for (const url of ['/.git/config', '/server.js', '/package.json', '/docs/README.md', '/assets/.private.jpg']) {
    const response = await request(url);
    assert.equal(response.status, 404, url);
    assert.equal(response.body.toString(), 'Not Found');
  }
});

test('raw and encoded traversal cannot read private files', async () => {
  for (const url of ['/../server.js', '/assets/../server.js', '/assets/%2e%2e/server.js',
    '/assets/%2e%2e%2fserver.js', '/%2egit/config', '//.git/config', '/assets/%252e%252e/server.js']) {
    assert.equal((await request(url)).status, 404, url);
  }
});

test('symlinks cannot expose files outside or private files inside the checkout', async t => {
  if (symlinkUnavailable) {
    t.skip(symlinkUnavailable);
    return;
  }
  for (const url of ['/assets/outside.js', '/assets/internal.js']) {
    const response = await request(url);
    assert.equal(response.status, 404, url);
    assert.equal(response.body.toString(), 'Not Found');
  }
});

test('malformed escapes and dangerous separators fail cleanly', async () => {
  for (const url of ['/%GG', '/assets/%00.jpg', '/assets/%5c..%5cserver.js']) {
    assert.equal((await request(url)).status, 400, url);
  }
  assert.equal((await request('/')).status, 200, 'Server stays alive after malformed paths.');
});

test('missing files and directory requests return a small 404', async () => {
  for (const url of ['/assets/missing.jpg', '/assets/', '/js', '/js/']) {
    const response = await request(url);
    assert.equal(response.status, 404, url);
    assert.equal(response.body.toString(), 'Not Found');
  }
});
