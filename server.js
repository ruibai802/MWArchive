#!/usr/bin/env node
/**
 * Minimal static server for Warship Armory.
 * Node 18+, no dependencies.
 *
 *   node server.js            start at http://127.0.0.1:4317
 *   node server.js --open     start and open the default browser
 *   PORT=8080 node server.js  choose a port
 */

'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const { exec, spawn } = require('child_process');

const ROOT = path.join(__dirname, 'public');
const PROJECT_ROOT = path.dirname(ROOT);
const HOST = '127.0.0.1';
const START_PORT = Number(process.env.PORT) || 4317;
const MAX_PORT = START_PORT + 20;
const SHOULD_OPEN = process.argv.includes('--open');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
};

const COMPRESSIBLE = new Set(['.html', '.css', '.js', '.json', '.svg', '.txt', '.map']);
const gzipCache = new Map();

/* --------------------------------------------------------------------------
   One-click sync
   -------------------------------------------------------------------------- */

const syncState = {
  running: false,
  stage: '空闲',
  message: '',
  progress: null,
  log: [],
  startedAt: null,
  finishedAt: null,
  ok: null,
  error: null,
  child: null,
};

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  });
  res.end(body);
}

function syncPayload() {
  return {
    running: syncState.running,
    stage: syncState.stage,
    message: syncState.message,
    progress: syncState.progress,
    startedAt: syncState.startedAt,
    finishedAt: syncState.finishedAt,
    ok: syncState.ok,
    error: syncState.error,
    log: syncState.log.slice(-24),
  };
}

function handleSyncLine(line) {
  const text = line.replace(/\r$/, '').trimEnd();
  if (!text) return;
  if (text.startsWith('##STAGE:')) {
    syncState.stage = text.slice(8).trim();
    syncState.progress = null;
    syncState.message = `正在处理：${syncState.stage}`;
    return;
  }
  if (text.startsWith('##ERROR:')) {
    syncState.error = text.slice(8).trim();
    return;
  }
  if (text === '##DONE') return;
  syncState.message = text;
  syncState.log.push(text);
  if (syncState.log.length > 80) syncState.log.shift();
  const match = text.match(/(\d+)\s*\/\s*(\d+)/);
  if (match) {
    syncState.progress = {
      current: Number(match[1]),
      total: Number(match[2]),
    };
  }
}

function startSync() {
  if (syncState.running) return false;
  Object.assign(syncState, {
    running: true,
    stage: '准备同步',
    message: '正在启动同步任务…',
    progress: null,
    log: [],
    startedAt: new Date().toISOString(),
    finishedAt: null,
    ok: null,
    error: null,
  });

  const child = spawn(process.execPath, [path.join(PROJECT_ROOT, 'scripts', 'sync.js')], {
    cwd: PROJECT_ROOT,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  syncState.child = child;

  let pending = '';
  const consume = (chunk) => {
    pending += chunk.toString('utf8');
    let index;
    while ((index = pending.indexOf('\n')) >= 0) {
      const line = pending.slice(0, index);
      pending = pending.slice(index + 1);
      handleSyncLine(line);
    }
  };

  child.stdout.on('data', consume);
  child.stderr.on('data', consume);
  child.on('error', (error) => {
    syncState.error = error.message;
    syncState.message = `同步失败：${error.message}`;
  });
  child.on('close', (code) => {
    if (pending.trim()) handleSyncLine(pending);
    syncState.running = false;
    syncState.child = null;
    syncState.finishedAt = new Date().toISOString();
    syncState.ok = code === 0 && !syncState.error;
    if (syncState.ok) {
      syncState.stage = '完成';
      syncState.message = '数据同步完成';
      syncState.progress = null;
    } else {
      syncState.error = syncState.error || `同步进程退出码 ${code}`;
      syncState.message = `同步失败：${syncState.error}`;
    }
  });
  return true;
}

function contentType(filePath) {
  return MIME[path.extname(filePath).toLowerCase()] || 'application/octet-stream';
}

function safePath(urlPath) {
  let pathname;
  try {
    pathname = decodeURIComponent(urlPath.split('?')[0]);
  } catch {
    return null;
  }
  if (pathname.includes('\0')) return null;

  const relative = pathname.replace(/^\/+/, '');
  const resolved = path.resolve(ROOT, relative);
  if (resolved !== ROOT && !resolved.startsWith(`${ROOT}${path.sep}`)) return null;
  return resolved;
}

function cacheControlFor(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  if (ext === '.html') return 'no-cache';
  if (ext === '.json') return 'no-cache';
  if (ext === '.js' || ext === '.css') return 'no-cache';
  if (['.jpg', '.jpeg', '.png', '.webp', '.avif', '.svg'].includes(ext)) return 'public, max-age=86400';
  return 'public, max-age=300';
}

function sendFile(req, res, filePath) {
  let stat;
  try {
    stat = fs.statSync(filePath);
  } catch {
    return send404(res);
  }

  if (stat.isDirectory()) {
    return sendFile(req, res, path.join(filePath, 'index.html'));
  }

  const ext = path.extname(filePath).toLowerCase();
  const acceptsGzip = /\bgzip\b/.test(req.headers['accept-encoding'] || '');
  const canCompress = acceptsGzip && COMPRESSIBLE.has(ext) && stat.size > 1024;
  const etag = `W/"${stat.size.toString(16)}-${Math.floor(stat.mtimeMs).toString(16)}"`;

  if (req.headers['if-none-match'] === etag) {
    res.writeHead(304, { ETag: etag });
    return res.end();
  }

  let body;
  let encoding = null;
  if (canCompress) {
    const cacheKey = `${filePath}:${stat.mtimeMs}`;
    body = gzipCache.get(cacheKey);
    if (!body) {
      body = zlib.gzipSync(fs.readFileSync(filePath), { level: 6 });
      if (gzipCache.size > 64) gzipCache.clear();
      gzipCache.set(cacheKey, body);
    }
    encoding = 'gzip';
  } else {
    body = fs.readFileSync(filePath);
  }

  const headers = {
    'Content-Type': contentType(filePath),
    'Content-Length': body.length,
    'Cache-Control': cacheControlFor(filePath),
    ETag: etag,
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Cross-Origin-Resource-Policy': 'same-origin',
  };
  if (encoding) headers['Content-Encoding'] = encoding;

  res.writeHead(200, headers);
  if (req.method === 'HEAD') return res.end();
  return res.end(body);
}

function send404(res) {
  const body = '<!doctype html><meta charset="utf-8"><title>404</title>' +
    '<body style="font-family:system-ui;background:#08131a;color:#e7f0f0;display:grid;place-items:center;min-height:100vh;margin:0">' +
    '<div style="text-align:center"><p style="letter-spacing:.2em;color:#67e8e2;font-size:12px">MW // ARCHIVE</p>' +
    '<h1 style="font-weight:500">404 · 页面不存在</h1><p><a style="color:#67e8e2" href="/">返回数据库</a></p></div>';
  res.writeHead(404, {
    'Content-Type': 'text/html; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  });
  res.end(body);
}

function createServer() {
  return http.createServer((req, res) => {
    const url = new URL(req.url || '/', `http://${req.headers.host || HOST}`);

    if (url.pathname === '/api/sync/status' && req.method === 'GET') {
      return sendJson(res, 200, syncPayload());
    }

    if (url.pathname === '/api/sync' && req.method === 'POST') {
      if (syncState.running) {
        return sendJson(res, 409, { started: false, ...syncPayload() });
      }
      const started = startSync();
      return sendJson(res, started ? 202 : 409, { started, ...syncPayload() });
    }

    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.writeHead(405, { Allow: 'GET, HEAD, POST' });
      return res.end('Method Not Allowed');
    }

    let filePath = safePath(req.url || '/');
    if (!filePath) return send404(res);

    try {
      const stat = fs.statSync(filePath);
      if (stat.isDirectory()) filePath = path.join(filePath, 'index.html');
    } catch {
      return send404(res);
    }

    return sendFile(req, res, filePath);
  });
}

function listen(port) {
  const server = createServer();
  server.on('error', (error) => {
    if (error.code === 'EADDRINUSE' && port < MAX_PORT) {
      listen(port + 1);
      return;
    }
    console.error(error);
    process.exitCode = 1;
  });
  server.listen(port, HOST, () => {
    const url = `http://${HOST}:${port}`;
    console.log('');
    console.log('  MW // ARCHIVE  ·  local Modern Warships database');
    console.log(`  ${url}`);
    console.log('');
    console.log('  Ctrl+C to stop the server.');
    console.log('');
    if (SHOULD_OPEN) {
      const command = process.platform === 'win32'
        ? `start "" "${url}"`
        : process.platform === 'darwin'
          ? `open "${url}"`
          : `xdg-open "${url}"`;
      exec(command, (error) => {
        if (error) console.log(`  Open ${url} in your browser.`);
      });
    }
  });

  const shutdown = () => {
    console.log('\n  Stopping Warship Armory server...');
    if (syncState.child) syncState.child.kill('SIGTERM');
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 1200).unref();
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

if (!fs.existsSync(path.join(ROOT, 'index.html'))) {
  console.error('public/index.html not found. Run this script from the project root.');
  process.exit(1);
}

listen(START_PORT);
