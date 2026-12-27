// Máy chủ: phục vụ file game (thư mục public/) + relay WebSocket cho multiplayer tại /ws
const http = require('http'), fs = require('fs'), path = require('path');
const { WebSocketServer } = require('ws');
const PORT = process.env.PORT || 3000;
const PUB = path.join(__dirname, 'public');
const AO = (process.env.ALLOWED_ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean);
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.ico': 'image/x-icon' };

const server = http.createServer((req, res) => {
  let p = decodeURIComponent((req.url || '/').split('?')[0]);
  if (p === '/healthz') { res.writeHead(200); return res.end('ok'); }
  if (p === '/') p = '/index.html';
  const f = path.join(PUB, p);
  if (!f.startsWith(PUB + path.sep)) { res.writeHead(403); return res.end(); }
  fs.readFile(f, (e, d) => {
    if (e) { res.writeHead(404); return res.end('Not found'); }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' });
    res.end(d);
  });
});

const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 8192, verifyClient: i => !AO.length || AO.includes(i.origin) });
const rooms = new Map(); let nid = 0;
const bc = (r, from, msg) => { const s = JSON.stringify(msg); for (const [k, v] of r) if (k !== from && v.ws.readyState === 1) v.ws.send(s); };
const KEY = /^[A-Za-z_][A-Za-z0-9_]{0,15}$/, ROOM = /^[a-z0-9][a-z0-9_.-]{0,47}$/, TOPIC = /^[a-z][a-z0-9_.-]{0,47}$/;

wss.on('connection', ws => {
  ws.alive = true; ws.on('pong', () => { ws.alive = true; });
  let room = null, id = null, tokens = 120, last = Date.now();
  ws.on('message', raw => {
    const now = Date.now(); tokens = Math.min(120, tokens + (now - last) / 1000 * 60); last = now;
    if (--tokens < 0) return;
    let m; try { m = JSON.parse(raw); } catch (e) { return; }
    if (!m || typeof m !== 'object') return;
    if (m.t === 'join' && !room) {
      const n = String(m.room || '');
      if (!ROOM.test(n)) return ws.send(JSON.stringify({ t: 'err', c: 'bad_room' }));
      let r = rooms.get(n); if (!r) { r = new Map(); r.cfg = { d: 1 }; rooms.set(n, r); }
      if (r.size >= 8) return ws.send(JSON.stringify({ t: 'err', c: 'full' }));
      id = Math.random().toString(36).slice(2, 8) + (++nid).toString(36); room = n;
      r.set(id, { ws, pres: {} }); if (!r.host) r.host = id;
      ws.send(JSON.stringify({ t: 'welcome', peer: id, host: r.host, cfg: r.cfg, world: r.world || { cap: null, downed: [] }, peers: [...r].filter(([k]) => k !== id).map(([k, v]) => ({ peer: k, presence: v.pres })) }));
      bc(r, id, { t: 'joined', peer: id, presence: {} });
      return;
    }
    if (!room) return;
    const r = rooms.get(room); if (!r) return;
    if (m.t === 'cfg') { if (id === r.host && Number.isInteger(m.d) && m.d >= 0 && m.d <= 3) { r.cfg = { d: m.d }; bc(r, null, { t: 'cfg', cfg: r.cfg }); } return; }
    if (m.t === 'cap' || m.t === 'capend' || m.t === 'wreset') {
      if (id !== r.host) return;
      if (m.t === 'wreset') { r.world = { cap: null, downed: [] }; r.capIds = new Set(); return; }
      r.world = r.world || { cap: null, downed: [] };
      const d = m.d; if (!d || typeof d !== 'object' || typeof d.id !== 'string' || d.id.length > 24) return;
      const clean = {}; for (const k of Object.keys(d).slice(0, 16)) { const v = d[k]; if (typeof v === 'number' || (typeof v === 'string' && v.length <= 24)) clean[k] = v; }
      if (m.t === 'cap') { r.capIds = r.capIds || new Set(); if (r.capIds.has(clean.id)) return; r.capIds.add(clean.id); clean.seq = (r.seq = (r.seq || 0) + 1); r.world.cap = clean; bc(r, null, { t: 'cap', d: clean }); }
      else { r.world.cap = null; r.world.downed = r.world.downed.filter(x => x.v !== clean.v).concat([clean]).slice(-32); bc(r, null, { t: 'capend', d: clean }); }
      return;
    }
    if (m.t === 'pres' && m.patch && typeof m.patch === 'object') {
      const me = r.get(id), patch = {};
      for (const k of Object.keys(m.patch).slice(0, 24)) {
        if (!KEY.test(k)) continue; const v = m.patch[k];
        if (v === null) { delete me.pres[k]; patch[k] = null; }
        else if (typeof v === 'number' || typeof v === 'string' || typeof v === 'boolean') { const w = typeof v === 'string' ? v.slice(0, 24) : v; me.pres[k] = w; patch[k] = w; }
      }
      bc(r, id, { t: 'pres', peer: id, patch });
    } else if (m.t === 'ev' && TOPIC.test(String(m.topic))) {
      if (m.data && m.data.t === 'chat' && String(m.data.m || '').length > 200) return;
      bc(r, id, { t: 'ev', peer: id, topic: m.topic, data: m.data });
    }
  });
  ws.on('close', () => {
    if (!room) return; const r = rooms.get(room); if (!r) return;
    r.delete(id); if (r.host === id) { r.host = r.keys().next().value || null; if (r.host) bc(r, null, { t: 'host', peer: r.host }); } bc(r, id, { t: 'left', peer: id }); if (!r.size) rooms.delete(room);
  });
});
setInterval(() => wss.clients.forEach(w => { if (!w.alive) return w.terminate(); w.alive = false; w.ping(); }), 30000);
server.listen(PORT, () => console.log('The Haunted House đang chạy tại cổng ' + PORT));
