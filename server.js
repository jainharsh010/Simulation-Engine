'use strict';

const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');

const HOST = process.env.HOST || '0.0.0.0';
const PORT = Number(process.env.PORT) || 3000;
const PUBLIC_DIR = path.join(__dirname, 'public');

const CONTENT_TYPES = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.ico': 'image/x-icon',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.webp': 'image/webp'
};

function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'Cache-Control': 'no-store'
  });
  res.end(body);
}

function sendFile(res, filePath) {
  const ext = path.extname(filePath).toLowerCase();
  const stream = fs.createReadStream(filePath);

  stream.on('error', () => {
    sendJson(res, 500, { error: 'Unable to read file.' });
  });

  res.writeHead(200, {
    'Content-Type': CONTENT_TYPES[ext] || 'application/octet-stream',
    'Cache-Control': ext === '.html' ? 'no-store' : 'public, max-age=300'
  });

  stream.pipe(res);
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];

    req.on('data', (chunk) => {
      chunks.push(chunk);

      const size = chunks.reduce((total, item) => total + item.length, 0);
      if (size > 1024 * 1024) {
        reject(new Error('Request body too large.'));
        req.destroy();
      }
    });

    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf8');
        resolve(raw ? JSON.parse(raw) : {});
      } catch (error) {
        reject(new Error('Invalid JSON body.'));
      }
    });

    req.on('error', reject);
  });
}

async function proxyAnthropic(payload, apiKey) {
  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01'
    },
    body: JSON.stringify(payload)
  });

  const data = await response.json();

  if (!response.ok) {
    const message = data?.error?.message || 'Anthropic request failed.';
    const error = new Error(message);
    error.statusCode = response.status;
    throw error;
  }

  return data;
}

async function handleChat(req, res) {
  try {
    const body = await readJsonBody(req);
    const apiKey = process.env.ANTHROPIC_API_KEY || body.apiKey;

    if (!apiKey) {
      return sendJson(res, 400, {
        error: 'Missing Anthropic API key. Add one in the UI or set ANTHROPIC_API_KEY.'
      });
    }

    const payload = {
      model: body.model || 'claude-sonnet-4-20250514',
      max_tokens: Number(body.max_tokens) || 1000,
      system: body.system || '',
      messages: Array.isArray(body.messages) ? body.messages : []
    };

    const data = await proxyAnthropic(payload, apiKey);
    return sendJson(res, 200, data);
  } catch (error) {
    return sendJson(res, error.statusCode || 500, {
      error: error.message || 'Unable to process chat request.'
    });
  }
}

function resolvePublicPath(urlPathname) {
  const requestedPath = urlPathname === '/' ? '/index.html' : urlPathname;
  const normalizedPath = path.normalize(requestedPath).replace(/^(\.\.[/\\])+/, '');
  const resolvedPath = path.join(PUBLIC_DIR, normalizedPath);

  if (!resolvedPath.startsWith(PUBLIC_DIR)) {
    return null;
  }

  return resolvedPath;
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);

  if (req.method === 'GET' && url.pathname === '/api/health') {
    return sendJson(res, 200, {
      ok: true,
      app: 'PARSE by Harsh',
      mode: process.env.ANTHROPIC_API_KEY ? 'server-key' : 'client-key'
    });
  }

  if (req.method === 'POST' && url.pathname === '/api/chat') {
    return handleChat(req, res);
  }

  if (req.method !== 'GET' && req.method !== 'HEAD') {
    return sendJson(res, 405, { error: 'Method not allowed.' });
  }

  const filePath = resolvePublicPath(url.pathname);
  if (!filePath) {
    return sendJson(res, 400, { error: 'Invalid path.' });
  }

  fs.stat(filePath, (error, stats) => {
    if (error || !stats.isFile()) {
      return sendJson(res, 404, { error: 'Not found.' });
    }

    if (req.method === 'HEAD') {
      res.writeHead(200, {
        'Content-Type': CONTENT_TYPES[path.extname(filePath).toLowerCase()] || 'application/octet-stream'
      });
      return res.end();
    }

    return sendFile(res, filePath);
  });
});

server.listen(PORT, HOST, () => {
  console.log(`PARSE by Harsh running at http://localhost:${PORT}`);
});
