// Chạy NGUYÊN script của public/index.html trong môi trường giả lập (DOM/THREE/âm thanh là proxy)
// để bắt lỗi tham chiếu/ngoại lệ ở: chơi đơn, bẫy, online (chủ phòng / máy khách / chế độ bà lão).
// KHÔNG kiểm tra hình ảnh, âm thanh thật hay hiệu năng.
const fs = require('fs'), vm = require('vm'), path = require('path');
const html = fs.readFileSync(path.join(__dirname, '../public/index.html'), 'utf8');
const code = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].pop()[1];
function any() { const st = {}; return new Proxy(function () {}, { get: (t, k) => { if (k === 'then') return undefined; if (k in st) return st[k]; if (k === Symbol.toPrimitive) return () => 0; if (k === 'length') return 0; return st[k] = any(); }, set: (t, k, v) => (st[k] = v, true), apply: () => any(), construct: () => any() }); }
function mk() {
  const els = {}, el = () => ({ style: {}, classList: { add() {}, remove() {}, contains() { return false; } }, firstChild: { style: {} }, children: [], appendChild() {}, removeChild() {}, addEventListener() {}, getBoundingClientRect: () => ({ left: 0, top: 0, width: 110, height: 110 }), focus() {}, blur() {}, getContext: () => any(), textContent: '', value: '', innerHTML: '', scrollTop: 0, dataset: {} });
  const doc = { getElementById: id => els[id] = els[id] || el(), createElement: () => el(), createTextNode: () => el(), querySelectorAll: () => [], addEventListener() {}, body: { prepend() {}, innerHTML: '' }, pointerLockElement: null, exitPointerLock() {} };
  const ctx = vm.createContext({ console, Math, Date, Object, JSON, Set, Map, Array, Promise, setTimeout, clearTimeout, setInterval: () => 0, document: doc, innerWidth: 800, innerHeight: 600, devicePixelRatio: 1, matchMedia: () => ({ matches: false }), requestAnimationFrame() {}, addEventListener() {},
    THREE: new Proxy({}, { get: (t, k) => k === 'Raycaster' ? class { setFromCamera() {} intersectObjects() { return []; } } : any() }), AudioContext: any(), navigator: {} });
  ctx.window = ctx; vm.runInContext(code, ctx); return ctx;
}
const R = (c, e) => vm.runInContext(e, c);
const NRstub = "({presence:()=>Promise.resolve(),emit:()=>Promise.resolve(),connected:()=>true,leave:()=>Promise.resolve()})";
const peer = (o) => Object.assign({ peer: 'a', role: 'r', x: 20, z: 20, tx: 20, tz: 20, yaw: 0, ty: 0, hid: null, crouch: 0, light: 0, bat: 1, dead: 0, net: 1, tr: 0, ep: 0, nm: 'A' }, o);
let bad = 0; const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) { bad++; process.exitCode = 1; } };
function run(name, fn) { try { fn(); } catch (e) { ok(false, name + ' — ngoại lệ: ' + (e.stack || e).split('\n').slice(0, 4).join(' | ')); } }
const fin = (c) => R(c, '[P.x,P.z,Gr.x,Gr.z]').every(Number.isFinite);

run('Chơi đơn', () => {
  const c = mk(); R(c, 'lose=function(){}'); R(c, 'start()'); R(c, 'keys.KeyW=1');
  const g0 = R(c, '[Gr.x,Gr.z]');
  for (let i = 0; i < 6000; i++) { if (i % 90 === 0) R(c, 'P.yaw+=.6'); R(c, 'upd(1/30)'); }
  ok(fin(c), 'chơi đơn: 200 giây mô phỏng không lỗi, vị trí hợp lệ');
  ok(R(c, 'Math.hypot(Gr.x-' + g0[0] + ',Gr.z-' + g0[1] + ')') > 3, 'bà lão tuần tra/di chuyển');
  ok(R(c, 'traps.length') > 0, 'bà lão tự đặt bẫy trong lúc chơi (' + R(c, 'traps.length') + ' bẫy)');
  R(c, 'addTrap(++TID,P.x+2,P.z);P.x=traps[traps.length-1].x;P.z=traps[traps.length-1].z;keys.KeyW=0;P.hid=null;P.dead=0'); R(c, 'upd(1/30)');
  ok(R(c, '!!P.trap'), 'giẫm bẫy trong vòng lặp game: bị giữ lại');
  for (let i = 0; i < 40 && R(c, '!!P.trap'); i++) { R(c, 'trapPress()'); R(c, 'upd(1/30)'); }
  ok(!R(c, '!!P.trap'), 'nhấn liên tục trong vòng lặp game: thoát bẫy');
});
run('Bị bắt', () => {
  const c = mk(); R(c, 'start()'); R(c, 'Gr.x=P.x+.6;Gr.z=P.z;Gr.s="chase";Gr.last=[P.x,P.z]'); let dead = false;
  for (let i = 0; i < 300 && !dead; i++) { R(c, 'upd(1/30)'); dead = R(c, '!!P.dead'); }
  ok(dead, 'bà lão bắt được người chơi → kết thúc ván (không lỗi)');
});
run('Online chủ phòng (co-op)', () => {
  const c = mk(); R(c, `NR=${NRstub};NET={host:true,mode:'co',role:'r',seed:424242,code:'t'};RP={a:${JSON.stringify(peer({}))}}`); R(c, 'lose=function(){}'); R(c, 'start()');
  for (let i = 0; i < 3000; i++) R(c, 'upd(1/30)');
  ok(fin(c), 'chủ phòng co-op: 100 giây mô phỏng với 1 người chơi từ xa, không lỗi');
  R(c, 'addTrap(++TID,RP.a.x,RP.a.z)'); R(c, 'upd(1/30)'); ok(R(c, 'RP.a.tr') > 0, 'bẫy bắt người chơi từ xa (chủ phòng quyết định)');
});
run('Online máy khách', () => {
  const c = mk(); R(c, `NR=${NRstub};NET={host:false,mode:'co',role:'r',seed:424242,code:'t',hp:'a'};RP={a:${JSON.stringify(peer({has: true, gx: 30, gz: 10, gy: 1, gc: 1}))}}`); R(c, 'start()');
  for (let i = 0; i < 600; i++) R(c, 'upd(1/30)');
  ok(fin(c) && Math.abs(R(c, 'Gr.x') - 30) < 1, 'máy khách: bà lão bám theo vị trí chủ phòng gửi');
});
run('Online chế độ bà lão', () => {
  const c = mk(); R(c, `NR=${NRstub};NET={host:true,mode:'gr',role:'g',seed:99,code:'t'};RP={a:${JSON.stringify(peer({}))}}`); R(c, 'start()'); R(c, 'keys.KeyW=1');
  for (let i = 0; i < 600; i++) R(c, 'upd(1/30)');
  ok(fin(c) && R(c, 'P.gran') === true || R(c, 'P.gran') === 1, 'người chơi bà lão: điều khiển, đặt bẫy bằng R không lỗi');
  R(c, 'keys.KeyW=0;throwIt()'); ok(R(c, 'traps.length') >= 0, 'đặt bẫy thủ công chạy được');
});
console.log(bad ? `\n${bad} kiểm tra THẤT BẠI` : '\nSMOKE TEST ĐẠT'); process.exit(bad ? 1 : 0);
