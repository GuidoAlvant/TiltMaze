// Tilt Maze server: serves the game and pairs a phone controller with a game screen.
//
// One room = one game screen (the host) + one phone (the pad).
//   host -> {t:'host'}            server -> {t:'room', code}
//   pad  -> {t:'join', code}      server -> {t:'joined'} to the pad, {t:'peer', on:true} to the host
// After that every other message is relayed as-is to the other side.
// A new pad joining a room replaces the old one (handy when the phone reloads).

const http = require('http');
const fs = require('fs');
const path = require('path');
const { WebSocketServer } = require('ws');

const PORT = Number(process.env.PORT) || 8080;
const ROOT = __dirname;
// only the game pages are served; the rest of the repo (server code, tests) stays private
const FILES = new Set(['/index.html', '/pad.html', '/manifest.webmanifest',
  '/icons/apple-touch-icon-180.png', '/icons/icon-192.png', '/icons/icon-512.png', '/icons/icon-maskable-512.png']);
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no I, O, 0, 1
const CODE_LEN = 4;
const MAX_MSG = 512;

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.json': 'application/json',
  '.webmanifest': 'application/manifest+json',
};

function serveStatic(req, res) {
  let url;
  try { url = new URL(req.url, 'http://x'); } catch { res.writeHead(400).end(); return; }
  let p = decodeURIComponent(url.pathname);
  if (p === '/healthz') { res.writeHead(200, { 'content-type': 'text/plain' }).end('ok'); return; }
  if (p === '/') p = '/index.html';
  if (p === '/pad' || p === '/p') p = '/pad.html';
  if (!FILES.has(p)) { res.writeHead(404, { 'content-type': 'text/plain' }).end('Not found'); return; }
  const file = path.join(ROOT, p);
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404, { 'content-type': 'text/plain' }).end('Not found'); return; }
    res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream', 'cache-control': 'no-cache' });
    res.end(data);
  });
}

function createServer() {
  const rooms = new Map(); // code -> { host, pad }

  function newCode() {
    for (let i = 0; i < 1000; i++) {
      let c = '';
      for (let j = 0; j < CODE_LEN; j++) c += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
      if (!rooms.has(c)) return c;
    }
    throw new Error('no free room codes');
  }

  const send = (ws, obj) => { if (ws && ws.readyState === 1) ws.send(JSON.stringify(obj)); };

  const server = http.createServer(serveStatic);
  const wss = new WebSocketServer({ server, path: '/ws', maxPayload: MAX_MSG });

  wss.on('connection', ws => {
    ws.alive = true;
    ws.role = null;
    ws.room = null;
    ws.on('pong', () => { ws.alive = true; });

    ws.on('message', (data, isBinary) => {
      if (isBinary) return;
      const text = data.toString();

      // already paired: relay without parsing, so the hot path stays cheap
      if (ws.room) {
        const room = rooms.get(ws.room);
        if (!room) return;
        const other = ws.role === 'host' ? room.pad : room.host;
        if (other && other.readyState === 1) other.send(text);
        return;
      }

      let msg;
      try { msg = JSON.parse(text); } catch { return; }

      if (msg.t === 'host') {
        const code = newCode();
        rooms.set(code, { host: ws, pad: null });
        ws.role = 'host'; ws.room = code;
        send(ws, { t: 'room', code });
      } else if (msg.t === 'join') {
        const code = String(msg.code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
        const room = rooms.get(code);
        if (!room) { send(ws, { t: 'error', reason: 'no-room' }); return; }
        if (room.pad && room.pad !== ws) {
          send(room.pad, { t: 'replaced' });
          room.pad.room = null;
          room.pad.close(4000, 'replaced');
        }
        room.pad = ws;
        ws.role = 'pad'; ws.room = code;
        send(ws, { t: 'joined', code });
        send(room.host, { t: 'peer', on: true });
      }
    });

    ws.on('close', () => {
      const code = ws.room;
      if (!code) return;
      const room = rooms.get(code);
      if (!room) return;
      if (ws.role === 'host' && room.host === ws) {
        send(room.pad, { t: 'host-gone' });
        if (room.pad) room.pad.room = null;
        rooms.delete(code);
      } else if (ws.role === 'pad' && room.pad === ws) {
        room.pad = null;
        send(room.host, { t: 'peer', on: false });
      }
    });
  });

  // drop sockets that stopped answering (phone locked, Wi-Fi lost)
  const beat = setInterval(() => {
    for (const ws of wss.clients) {
      if (!ws.alive) { ws.terminate(); continue; }
      ws.alive = false;
      ws.ping();
    }
  }, 15000);
  wss.on('close', () => clearInterval(beat));

  return { server, wss, rooms };
}

if (require.main === module) {
  const { server } = createServer();
  server.listen(PORT, () => console.log(`Tilt Maze on http://localhost:${PORT}`));
}

module.exports = { createServer };
