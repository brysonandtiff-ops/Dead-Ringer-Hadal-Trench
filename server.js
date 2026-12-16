'use strict';

// DEAD RINGER: HADAL // TRENCH — local, zero-dependency static game server.
const http = require('node:http');
const fs = require('node:fs/promises');
const path = require('node:path');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
};
const PUBLIC_PAGES = new Set(['index.html', 'arena.html', 'royale.html']);
const PUBLIC_DIRECTORIES = new Set(['assets', 'css', 'js', 'vendor']);

function sendError(req, res, status, message) {
  res.writeHead(status, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end(req.method === 'HEAD' ? undefined : message);
}

function createServer({ root = __dirname } = {}) {
  const documentRoot = path.resolve(root);

  return http.createServer(async (req, res) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('Cache-Control', 'no-store');

    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.setHeader('Allow', 'GET, HEAD');
      sendError(req, res, 405, 'Method Not Allowed');
      return;
    }

    let requestPath;
    try {
      // Decode before checking path segments; URL normalization could conceal ../.
      requestPath = decodeURIComponent((req.url || '').split('?')[0]);
    } catch {
      sendError(req, res, 400, 'Bad Request');
      return;
    }
    if (!requestPath.startsWith('/') || /[\\\u0000-\u001f\u007f]/.test(requestPath)) {
      sendError(req, res, 400, 'Bad Request');
      return;
    }

    const parts = requestPath.split('/').slice(1);
    if (parts.some(part => part.startsWith('.') || part === '')) {
      if (requestPath !== '/') {
        sendError(req, res, 404, 'Not Found');
        return;
      }
    }
    const relativePath = requestPath === '/' ? 'index.html' : parts.join('/');
    const extension = path.extname(relativePath).toLowerCase();
    if (!PUBLIC_PAGES.has(relativePath) &&
        (!PUBLIC_DIRECTORIES.has(parts[0]) || !MIME_TYPES[extension] || extension === '.html')) {
      sendError(req, res, 404, 'Not Found');
      return;
    }

    try {
      // A symlink in a public directory must not expose files outside this checkout.
      const [realRoot, realFile] = await Promise.all([
        fs.realpath(documentRoot),
        fs.realpath(path.join(documentRoot, relativePath)),
      ]);
      const resolvedRelative = path.relative(realRoot, realFile);
      if (resolvedRelative.startsWith('..' + path.sep) || resolvedRelative === '..' ||
          path.isAbsolute(resolvedRelative)) {
        sendError(req, res, 404, 'Not Found');
        return;
      }
      // Also prohibit a public symlink into private files inside the checkout.
      const resolvedParts = resolvedRelative.split(path.sep);
      if (!PUBLIC_PAGES.has(resolvedRelative) &&
          (!PUBLIC_DIRECTORIES.has(resolvedParts[0]) ||
           resolvedParts.some(part => part.startsWith('.')) ||
           !MIME_TYPES[path.extname(realFile).toLowerCase()] ||
           path.extname(realFile).toLowerCase() === '.html')) {
        sendError(req, res, 404, 'Not Found');
        return;
      }
      const stat = await fs.stat(realFile);
      if (!stat.isFile()) {
        sendError(req, res, 404, 'Not Found');
        return;
      }
      const content = await fs.readFile(realFile);
      res.writeHead(200, {
        'Content-Type': MIME_TYPES[extension],
        'Content-Length': content.length,
      });
      res.end(req.method === 'HEAD' ? undefined : content);
    } catch (error) {
      const missing = ['ENOENT', 'ENOTDIR', 'EACCES', 'EISDIR', 'ELOOP'].includes(error.code);
      sendError(req, res, missing ? 404 : 500, missing ? 'Not Found' : 'Server Error');
    }
  });
}

if (require.main === module) {
  const port = process.env.PORT === undefined ? 8080 : Number(process.env.PORT);
  const host = process.env.HOST || '127.0.0.1';
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    console.error('PORT must be an integer from 1 to 65535.');
    process.exitCode = 1;
  } else {
    const server = createServer();
    server.once('error', error => {
      console.error(`Dead Ringer server could not start: ${error.message}`);
      process.exitCode = 1;
    });
    server.listen(port, host, () => {
      console.log(`DEAD RINGER: HADAL // TRENCH — http://${host}:${port}`);
    });
  }
}

module.exports = { createServer };
