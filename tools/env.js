// Môi trường chạy NGUYÊN script public/index.html trong Node: DOM giả, âm thanh giả, THREE dạng bộ ghi (đếm mesh/tam giác thật),
// WebSocket nối vào server.js (thư viện ws được thay bằng bản trong bộ nhớ).
const fs = require('fs'), vm = require('vm'), path = require('path'), Module = require('module'), E = require('events');
const html = fs.readFileSync(path.join(__dirname, '../public/index.html'), 'utf8'), shim = fs.readFileSync(path.join(__dirname, '../public/room-shim.js'), 'utf8');
const code = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].pop()[1];
function any() { const st = {}; return new Proxy(function () { }, { get: (t, k) => { if (k === 'then') return undefined; if (k in st) return st[k]; if (k === Symbol.toPrimitive) return () => 0; if (k === 'length') return 0; return st[k] = any(); }, set: (t, k, v) => (st[k] = v, true), apply: () => any(), construct: () => any() }); }
const rayState = { hits: null };
function mkRec() {
  const v3 = () => ({ x: 0, y: 0, z: 0, set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; }, copy(o) { Object.assign(this, { x: o.x, y: o.y, z: o.z }); return this; }, lerp() { return this; }, setScalar(s) { this.x = this.y = this.z = s; return this; }, multiplyScalar(s) { this.x *= s; this.y *= s; this.z *= s; return this; }, addScaledVector(v, s) { this.x += v.x * s; this.y += v.y * s; this.z += v.z * s; return this; } });
  class N { constructor() { this.children = []; this.parent = null; this.visible = true; this.position = v3(); this.rotation = v3(); this.scale = Object.assign(v3(), { x: 1, y: 1, z: 1 }); this.userData = {}; } add(...o) { o.forEach(c => { c.parent = this; this.children.push(c); }); } remove(...o) { o.forEach(c => { this.children = this.children.filter(x => x !== c); c.parent = null; }); } traverse(f) { f(this); this.children.forEach(c => c.traverse && c.traverse(f)); } getWorldDirection(v) { v.x = 0; v.y = 0; v.z = -1; return v; } getWorldPosition(v) { let q = [0, 0, 0]; for (let n = this; n; n = n.parent) { const s = n.scale, r = n.rotation; q = [q[0] * s.x, q[1] * s.y, q[2] * s.z]; let c = Math.cos(r.z), sn = Math.sin(r.z); q = [q[0] * c - q[1] * sn, q[0] * sn + q[1] * c, q[2]]; c = Math.cos(r.y); sn = Math.sin(r.y); q = [q[0] * c + q[2] * sn, q[1], -q[0] * sn + q[2] * c]; c = Math.cos(r.x); sn = Math.sin(r.x); q = [q[0], q[1] * c - q[2] * sn, q[1] * sn + q[2] * c]; q = [q[0] + n.position.x, q[1] + n.position.y, q[2] + n.position.z]; } v.x = q[0]; v.y = q[1]; v.z = q[2]; return v; } updateMatrixWorld() { } lookAt() { } }
  class Group extends N { } class Mesh extends N { constructor(g, m) { super(); this.geometry = g; this.material = m; this.isMesh = true; } } class IMesh extends Mesh { constructor(g, m, n) { super(g, m); this.count = n; this.isInst = true; } setMatrixAt() { } }
  const cyl = (rt, rb, h, s) => s * (rt > 0 && rb > 0 ? 2 : 1) + s * ((rt > 0 ? 1 : 0) + (rb > 0 ? 1 : 0));
  const G = (type, tri) => class { constructor(...a) { this.type = type; this.args = a; this.tris = tri(...a); } dispose() { } };
  class BG { constructor() { this.attributes = {}; this.type = 'Buffer'; } setAttribute(n, a) { this.attributes[n] = a; } setIndex(i) { this.index = i; this.tris = i.length / 3; } dispose() { } }
  const T = { Group, Mesh, InstancedMesh: IMesh, Scene: class extends N { }, Object3D: N, BufferGeometry: BG, Float32BufferAttribute: class { constructor(a, n) { this.array = a; this.itemSize = n; } },
    BoxGeometry: G('Box', () => 12), SphereGeometry: G('Sphere', (r, w = 8, h = 6, ps = 0, pl = Math.PI * 2, ts = 0, tl = Math.PI) => Math.max(2, Math.round(2 * w * (h - 1) * (pl / (Math.PI * 2)) * (tl / Math.PI)))), CylinderGeometry: G('Cyl', cyl), ConeGeometry: G('Cone', (r, h, s) => cyl(0, r, h, s)), TorusGeometry: G('Torus', (R, r, ts, rs) => 2 * ts * rs),
    MeshStandardMaterial: class { constructor(o) { this.o = o || {}; } dispose() { } }, MeshBasicMaterial: class { constructor(o) { this.o = o || {}; } dispose() { } }, Matrix4: class { makeTranslation() { return this; } }, Vector3: class { constructor(x = 0, y = 0, z = 0) { Object.assign(this, v3(), { x, y, z }); } },
    Color: class { constructor(c) { this.v = c || 0; } setHSL(h) { this.v = (h * 0xffffff) | 0; return this; } getHex() { return this.v | 0; } }, Raycaster: class { constructor() { this.ray = { direction: { x: 0, y: 0, z: -1 } }; } setFromCamera() { } intersectObjects(l) { return rayState.hits ? rayState.hits(l) : []; } },
    PerspectiveCamera: class extends N { updateProjectionMatrix() { } }, SpotLight: class extends N { constructor() { super(); this.target = new N(); this.shadow = { mapSize: { set() { } } }; } }, PointLight: class extends N { }, AmbientLight: class extends N { }, DirectionalLight: class extends N { }, FogExp2: class { }, CanvasTexture: class { dispose() { } }, THREE_REC: true, __ray: rayState };
  return new Proxy(T, { get: (t, k) => k in t ? t[k] : any() });
}
function stripDom(shared) {
  const els = {}, el = () => ({ style: {}, classList: { add() { }, remove() { }, contains() { return false; } }, firstChild: { style: {} }, children: [], appendChild() { }, removeChild() { }, addEventListener() { }, getBoundingClientRect: () => ({ left: 0, top: 0, width: 110, height: 110 }), focus() { }, blur() { }, getContext: () => any(), textContent: '', value: '', innerHTML: '', scrollTop: 0, dataset: {} });
  return { getElementById: id => els[id] = els[id] || el(), createElement: () => el(), createTextNode: () => el(), querySelectorAll: () => [], addEventListener() { }, body: { prepend() { }, innerHTML: '' }, pointerLockElement: null, exitPointerLock() { }, _els: els };
}
let wss = null;
function useServer() {
  if (wss) return wss;
  class MockWSS extends E { constructor() { super(); this.clients = new Set(); global.__wss = this; } }
  const orig = Module._load; Module._load = function (r, ...a) { return r === 'ws' ? { WebSocketServer: MockWSS } : orig.call(this, r, ...a); }; process.env.PORT = 0; require('../server.js'); wss = global.__wss; return wss;
}
class FakeWS { constructor() { const s = new E(); s.readyState = 1; s.ping = () => { }; this.s = s; this.readyState = 1; s.send = m => setTimeout(() => this.onmessage && this.onmessage({ data: m }), 0); setTimeout(() => { wss.emit('connection', s); this.onopen && this.onopen(); }, 0); } send(m) { this.s.emit('message', m); } close() { this.readyState = 3; this.s.emit('close'); this.onclose && this.onclose(); } }
function mkEnv(o) {
  o = o || {}; const doc = stripDom(), THREE = o.rec ? mkRec() : new Proxy({}, { get: (t, k) => k === 'Raycaster' ? class { setFromCamera() { } intersectObjects() { return []; } } : any() });
  const g = { console, Math, Date, Object, JSON, Set, Map, Array, Promise, setTimeout, clearTimeout, setInterval: () => 0, document: doc, innerWidth: 800, innerHeight: 600, devicePixelRatio: 1, matchMedia: () => ({ matches: false }), requestAnimationFrame() { }, addEventListener() { }, THREE, AudioContext: any(), navigator: {} };
  if (o.net) { useServer(); g.WebSocket = FakeWS; g.location = { protocol: 'http:', host: 'x' }; }
  const ctx = vm.createContext(g); ctx.window = ctx; if (o.net) vm.runInContext(shim, ctx); vm.runInContext(code, ctx);
  return { ctx, doc, R: e => vm.runInContext(e, ctx), THREE };
}
module.exports = { mkEnv, any, html, code };
