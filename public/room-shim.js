/* Thay thế capability "room" của Claude bằng WebSocket thật tới server.js */
(function () {
  if (window.claude) return; // đang chạy trong Claude thì dùng bản gốc
  const URL_WS = window.HH_WS || ((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/ws');
  function join(name) {
    return new Promise((resolve, reject) => {
      let worldv = null, capL = [], endL = [], hostP = null, cfgv = null, cl = [], ws, me = null, peers = new Map(), hs = {}, pl = [], pres = {}, pend = {}, st = null,
        dead = false, joined = false, tries = 0, fl = { j: [], l: [], u: [] }, ft = null;
      const list = () => [...peers.values()];
      const mk = (id, p, isMe) => ({ peer: id, by: null, isMe, sameTab: isMe, kind: 'viewer', guest: false, presence: p || {}, updatedAt: Date.now() });
      const flush = () => { ft = null; const c = { peers: list(), joined: fl.j, left: fl.l, updated: fl.u }; fl = { j: [], l: [], u: [] }; pl.slice().forEach(f => { try { f(c); } catch (e) { console.error(e); } }); };
      const note = (k, p) => { fl[k].push(p); if (!ft) ft = setTimeout(flush, 0); };
      const send = o => { if (ws && ws.readyState === 1) ws.send(JSON.stringify(o)); };
      const flushPres = () => { st = null; if (Object.keys(pend).length) { send({ t: 'pres', patch: pend }); pend = {}; } };
      function connect() {
        ws = new WebSocket(URL_WS);
        ws.onopen = () => send({ t: 'join', room: name });
        ws.onmessage = e => {
          let m; try { m = JSON.parse(e.data); } catch (x) { return; }
          if (m.t === 'welcome') {
            tries = 0; me = m.peer; hostP = m.host; cfgv = m.cfg; worldv = m.world; peers = new Map();
            const mp = mk(me, Object.assign({}, pres), true); peers.set(me, mp); note('j', mp);
            m.peers.forEach(p => { const q = mk(p.peer, p.presence, false); peers.set(p.peer, q); note('j', q); });
            if (Object.keys(pres).length) { pend = Object.assign({}, pres); flushPres(); }
            if (!joined) { joined = true; resolve(api); }
          } else if (m.t === 'joined') { const p = mk(m.peer, m.presence, false); peers.set(m.peer, p); note('j', p); }
          else if (m.t === 'pres') {
            const o = peers.get(m.peer); if (!o) return; const np = Object.assign({}, o.presence);
            for (const k in m.patch) { if (m.patch[k] === null) delete np[k]; else np[k] = m.patch[k]; }
            const p = Object.assign({}, o, { presence: np, updatedAt: Date.now() }); peers.set(m.peer, p); note('u', p);
          } else if (m.t === 'left') { const o = peers.get(m.peer); if (o) { peers.delete(m.peer); note('l', o); } }
          else if (m.t === 'ev') { (hs[m.topic] || []).slice().forEach(f => f({ peer: m.peer, by: null, isMe: false, sameTab: false, kind: 'viewer', guest: false, topic: m.topic, data: m.data })); }
          else if (m.t === 'cap') { worldv = Object.assign({ downed: [] }, worldv, { cap: m.d }); capL.slice().forEach(f => f(m.d)); } else if (m.t === 'capend') { worldv = Object.assign({ downed: [] }, worldv, { cap: null }); worldv.downed = (worldv.downed || []).filter(x => x.v !== m.d.v).concat([m.d]); endL.slice().forEach(f => f(m.d)); } else if (m.t === 'cfg') { cfgv = m.cfg; cl.slice().forEach(f => f(cfgv)); } else if (m.t === 'host') { hostP = m.peer; } else if (m.t === 'err' && !joined) { dead = true; reject({ code: 'not_permitted', message: m.c }); }
        };
        ws.onclose = () => { if (dead) return; if (!joined) { reject({ code: 'upstream_error', message: 'closed' }); return; } if (tries++ < 8) setTimeout(connect, Math.min(5000, 500 * tries)); };
        ws.onerror = () => {};
      }
      const api = {
        name,
        world: () => worldv, cap(d) { send({ t: 'cap', d }); }, capEnd(d) { send({ t: 'capend', d }); }, wreset() { send({ t: 'wreset' }); }, onCap(f) { capL.push(f); }, onCapEnd(f) { endL.push(f); },
        host: () => hostP, cfg: () => cfgv, setCfg(d) { send({ t: 'cfg', d }); },
        onCfg(f) { cl.push(f); return () => { cl = cl.filter(x => x !== f); }; },
        emit(t, d) { send({ t: 'ev', topic: t, data: d }); return Promise.resolve(); },
        on(t, f) { (hs[t] = hs[t] || []).push(f); return () => { hs[t] = (hs[t] || []).filter(x => x !== f); }; },
        presence(patch) {
          for (const k in patch) { if (patch[k] === null) delete pres[k]; else pres[k] = patch[k]; pend[k] = patch[k]; }
          const o = me && peers.get(me); if (o) peers.set(me, Object.assign({}, o, { presence: Object.assign({}, pres) }));
          if (!st) st = setTimeout(flushPres, 33); return Promise.resolve();
        },
        peers: list,
        onPeers(f) { pl.push(f); return () => { pl = pl.filter(x => x !== f); }; },
        connected: () => !!ws && ws.readyState === 1,
        onConnection() { return () => {}; },
        leave() { dead = true; try { ws.close(); } catch (x) {} return Promise.resolve(); }
      };
      setTimeout(() => { if (!joined) { dead = true; try { ws.close(); } catch (x) {} reject({ code: 'upstream_error', message: 'timeout' }); } }, 10000);
      connect();
    });
  }
  window.claude = { use: async n => (n === 'room' ? { join, connected: () => true } : null) };
})();
