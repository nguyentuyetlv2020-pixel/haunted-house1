// V6: kiểm thử nhân vật 3D (hình học thật, xương, khuôn mặt), animation, avatar multiplayer và chi phí.
// THREE được thay bằng bộ ghi hình học (đếm mesh/tam giác, giữ cây xương); KHÔNG kiểm tra hình ảnh thật/GPU.
const fs = require('fs'), vm = require('vm'), path = require('path'), Module = require('module'), E = require('events');
const html = fs.readFileSync(path.join(__dirname, '../public/index.html'), 'utf8'), shim = fs.readFileSync(path.join(__dirname, '../public/room-shim.js'), 'utf8');
const fn = n => { const i = html.indexOf('function ' + n + '('); if (i < 0) throw Error('thiếu ' + n); let d = 0, k = html.indexOf('{', i); for (; k < html.length; k++) { if (html[k] === '{') d++; else if (html[k] === '}' && --d === 0) break; } return html.slice(html.slice(i - 6, i) === 'async ' ? i - 6 : i, k + 1); };
const line = p => { const i = html.indexOf(p); if (i < 0) throw Error('thiếu ' + p); return html.slice(i, html.indexOf('\n', i)); };
const data = html.slice(html.indexOf('/*MAPDATA*/'), html.indexOf('/*ENDMAPDATA*/')).replace(/\bconst /g, 'var ');
let bad = 0; const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) { bad++; process.exitCode = 1; } };
// ---- bộ ghi THREE
function mkTHREE() {
  class N { constructor() { this.children = []; this.parent = null; this.visible = true; const v = { x: 0, y: 0, z: 0, set(x, y, z) { this.x = x; this.y = y; this.z = z; } }; this.position = Object.assign({}, v); this.rotation = Object.assign({}, v); this.scale = Object.assign({}, v, { x: 1, y: 1, z: 1 }); } add(...o) { o.forEach(c => { c.parent = this; this.children.push(c); }); } remove(...o) { o.forEach(c => { this.children = this.children.filter(x => x !== c); c.parent = null; }); } }
  class Group extends N { } class Mesh extends N { constructor(g, m) { super(); this.geometry = g; this.material = m; this.isMesh = true; } }
  const cyl = (rt, rb, h, s) => s * (rt > 0 && rb > 0 ? 2 : 1) + s * ((rt > 0 ? 1 : 0) + (rb > 0 ? 1 : 0));
  const G = (type, tri) => class { constructor(...a) { this.type = type; this.args = a; this.tris = tri(...a); } };
  const T = { Group, Mesh, Object3D: N,
    BoxGeometry: G('Box', () => 12), SphereGeometry: G('Sphere', (r, w = 8, h = 6, ps = 0, pl = Math.PI * 2, ts = 0, tl = Math.PI) => Math.max(2, Math.round(2 * w * (h - 1) * (pl / (Math.PI * 2)) * (tl / Math.PI)))), CylinderGeometry: G('Cylinder', cyl), ConeGeometry: G('Cone', (r, h, s) => cyl(0, r, h, s)),
    MeshStandardMaterial: class { constructor(o) { this.o = o; } }, BufferGeometry: class { setAttribute() { } setIndex(i) { this.tris = i.length / 3; this.type = 'Buffer'; } dispose() { } }, Float32BufferAttribute: class { }, Color: class { setHSL(h, s, l) { this.v = (h * 0xffffff) | 0; return this; } getHex() { return this.v | 0; } } };
  return T;
}
function mkCtx(qiv) {
  const THREE = mkTHREE(), ctx = vm.createContext({ Math, console, Date, Object, JSON, Set, Promise, setTimeout, clearTimeout, THREE, WebSocket: undefined });
  vm.runInContext(`function QL(){return 1} var T=2,R=20,C=36,qi=${qiv},T0=0,SMAP={},CF=1,hb=0,Gr={x:0,z:0,f:1,s:'patrol'},P={x:0,z:0,f:1},LP=P,RP={},scene={add(){}},ang=a=>Math.atan2(Math.sin(a),Math.cos(a));function nz(){} function tn(){} function wardOpen(){} function setCharHeld(){} var ITK=['brass','gate','silver','fuse','bat','bottle','lockpick','pliers','tin'];` + data + ';', ctx);
  vm.runInContext(line('const Q=['), ctx); vm.runInContext(html.slice(html.indexOf('/*KIT*/'), html.indexOf('/*ENDKIT*/')).replace(/\bconst /g, 'var '), ctx); vm.runInContext(line('const CG=').replace(/^const /, 'var '), ctx);
  ['const cg=', 'const EX=', 'const gait='].forEach(p => vm.runInContext(line(p).replace(/^const /, 'var '), ctx));
  ['mkChar', 'legIK', 'charPose', 'exprFor', 'charTick', 'initST', 'entY', 'ensureAvatar', 'rpUpdate'].forEach(n => vm.runInContext(fn(n), ctx)); vm.runInContext('initST()', ctx);
  return ctx;
}
const stats = (g) => { let meshes = 0, tris = 0, vis = 0, types = new Set(), bad = []; (function w(o, par) { if (o.isMesh) { meshes++; tris += o.geometry.tris; if (o.visible) vis++; types.add(o.geometry.type); if (!['Box', 'Sphere', 'Cylinder', 'Cone', 'Buffer'].includes(o.geometry.type)) bad.push(o.geometry.type); if (o.material && (o.material.o || {}).map) bad.push('map'); } o.children.forEach(c => w(c)); })(g); return { meshes, tris, types: [...types], bad }; };

// ---------- A) hình học 3D thật ----------
const src6 = fn('mkChar');
ok(!/Sprite|TextureLoader|ImageLoader|CanvasTexture|PlaneGeometry|\.map\b|map:|<img|Image\(/.test(src6), 'mã dựng nhân vật không dùng ảnh/sprite/texture/mặt phẳng — chỉ hình học 3D (Box, Sphere, Cylinder, Cone)');
const ctxs = {}, res = {};
for (const qv of [0, 1, 2, 3]) { const c = mkCtx(qv); ctxs[qv] = c; for (const k of ['granny', 'human']) { const ch = vm.runInContext(`mkChar('${k}',.37)`, c); res[qv + k] = { ch, ...stats(ch.g) }; } }
const G3 = res['3granny'], H3 = res['3human'];
ok(G3.bad.length === 0 && H3.bad.length === 0 && G3.meshes > 40 && H3.meshes > 40, `bà lão ${G3.meshes} mesh / ${G3.tris} tam giác; người chơi ${H3.meshes} mesh / ${H3.tris} tam giác — toàn hình học 3D`);
const need = ['hips', 'spine', 'chest', 'neck', 'head', 'shL', 'shR', 'elL', 'elR', 'wrL', 'wrR', 'hipL', 'hipR', 'knL', 'knR', 'anL', 'anR', 'eyeL', 'eyeR', 'lidL', 'lidR', 'brL', 'brR', 'jaw', 'lips'];
const chain = (C, a, b) => { let o = C.B[a], n = 0; while (o && o !== C.B[b]) { o = o.parent; n++ } return o === C.B[b]; };
for (const k of ['granny', 'human']) { const C = res['3' + k].ch; ok(need.every(n => C.B[n]) && chain(C, 'head', 'hips') && chain(C, 'wrL', 'chest') && chain(C, 'anR', 'hips') && chain(C, 'eyeL', 'head') && chain(C, 'jaw', 'head'), `${k}: bộ xương đủ (hông→cột sống→ngực→cổ→đầu, vai→khuỷu→cổ tay, hông→gối→cổ chân) và các bộ phận mặt gắn vào đầu`); }
ok(res['3granny'].ch.det.length > 10 && res['0granny'].meshes < res['3granny'].meshes && res['0human'].tris < res['3human'].tris, `đồ họa thấp giảm chi tiết: bà lão ${res['0granny'].meshes}→${res['3granny'].meshes} mesh, người chơi ${res['0human'].tris}→${res['3human'].tris} tam giác`);
const gi = res['3granny'].ch, hi = res['3human'].ch; gi.det.forEach(o => o.visible = false);
const farMeshes = stats(gi.g); ok(farMeshes.meshes - (() => { let n = 0; (function w(o) { if (o.isMesh && !o.visible) n++; o.children.forEach(w) })(gi.g); return n })() < G3.meshes * .7, 'LOD xa: ẩn bớt chi tiết (ngón tay, tai, răng, tóc mai) còn dưới 70% số mesh hiển thị');
ok(G3.tris < 3500 && H3.tris < 3000, `ngân sách đa giác: bà lão ${G3.tris} < 3500, người chơi ${H3.tris} < 3000`);
ok(CGshare(ctxs[3]), 'hình học/vật liệu được dùng chung giữa các nhân vật (bộ nhớ đệm)');
function CGshare(c) { const a = vm.runInContext(`mkChar('human',.1)`, c), b = vm.runInContext(`mkChar('human',.2)`, c); return a.B.head.children[0].geometry === b.B.head.children[0].geometry; }

// ---------- B) animation ----------
const c3 = ctxs[3]; c3.R = e => vm.runInContext(e, c3);
function rig(kind) { c3.kindTmp = kind; return vm.runInContext(`mkChar(kindTmp,.4)`, c3); }
function footInfo(C) { const B = C.B, h = B.hips.position.y, o = [];for (const n of ['L', 'R']) { const th = -B['hip' + n].rotation.x, k = B['kn' + n].rotation.x; o.push({ ha: h - (C.T1 * Math.cos(th) + C.T2 * Math.cos(th - k)), zf: C.T1 * Math.sin(th) + C.T2 * Math.sin(th - k) }); } return o; }
c3.tick = (C, dt, t, inp) => { c3.Ctmp = C; c3.inp = inp; c3.dtt = dt; c3.tt = t; vm.runInContext('charTick(Ctmp,dtt,tt,inp)', c3); };
function walkTest(kind, an, v, crouch) {
  const C = rig(kind), dt = 1 / 60; let t = 0, prev = null, sum = 0, n = 0, minH = 1e9, floatMax = 0;
  for (let i = 0; i < 60 * 8; i++) { t += dt; c3.tick(C, dt, t, { an, v, crouch }); const f = footInfo(C), lo = f[0].ha <= f[1].ha ? 0 : 1; minH = Math.min(minH, f[0].ha, f[1].ha); if (i > 120) { floatMax = Math.max(floatMax, Math.min(f[0].ha, f[1].ha) - .07); if (prev && prev.lo === lo) { sum += -(f[lo].zf - prev.zf) / dt; n++; } } prev = { lo, zf: f[lo].zf }; }
  return { ratio: sum / n / v, pen: .07 - minH, floatMax, C };
}
for (const [k, an, v, cr, nm] of [['human', 'walk', 2.9, 0, 'người chơi đi bộ'], ['human', 'run', 5, 0, 'người chơi chạy'], ['human', 'walk', 1.5, 1, 'người chơi cúi đi'], ['granny', 'walk', 1.6, 0, 'bà lão đi tuần'], ['granny', 'run', 3.6, 0, 'bà lão đuổi']]) {
  const r = walkTest(k, an, v, cr); ok(r.ratio > .75 && r.ratio < 1.3 && r.pen < .01 && r.floatMax < .02, `${nm}: không trượt chân (tốc độ bàn chân/tốc độ thân = ${r.ratio.toFixed(2)}), không chìm sàn (${(r.pen * 100).toFixed(1)}cm), không lơ lửng (${(r.floatMax * 100).toFixed(1)}cm)`); }
// biên độ & trạng thái
function swing(kind, an, v, crouch) { const C = rig(kind); let mn = 9, mx = -9, t = 0; for (let i = 0; i < 480; i++) { t += 1 / 60; c3.tick(C, 1 / 60, t, { an, v, crouch }); if (i > 200) { const a = C.B.hipL.rotation.x; mn = Math.min(mn, a); mx = Math.max(mx, a); } } return mx - mn; }
const sIdle = swing('human', 'idle', 0), sWalk = swing('human', 'walk', 2.9), sRun = swing('human', 'run', 5);
ok(sIdle < .05 && sWalk > .7 && sRun > sWalk * 1.4, `idle đứng yên (${sIdle.toFixed(2)}), đi bộ (${sWalk.toFixed(2)}) và chạy (${sRun.toFixed(2)}) khác nhau rõ rệt`);
function pose(kind, an, T, extra) { const C = rig(kind); let t = 0; for (let i = 0; i < T * 60; i++) { t += 1 / 60; c3.tick(C, 1 / 60, t, Object.assign({ an, v: 0 }, extra)); } return C; }
const stand = pose('human', 'idle', 1), crouch = pose('human', 'idle', 1, { crouch: true }), caught = pose('human', 'caught', 1.5), hide = pose('human', 'hide', 1), trapd = pose('human', 'trapped', 1);
ok(crouch.B.hips.position.y < stand.B.hips.position.y - .2 && caught.B.hips.position.y < stand.B.hips.position.y - .5, `cúi (hông ${crouch.B.hips.position.y.toFixed(2)}) và bị bắt/quỳ (${caught.B.hips.position.y.toFixed(2)}) thấp hơn đứng (${stand.B.hips.position.y.toFixed(2)})`);
ok(hide.B.elL.rotation.x < -1.4 && Math.abs(trapd.B.spine.rotation.z) + Math.abs(trapd.B.head.rotation.y) > 0, 'tư thế trốn (co tay) và kẹt bẫy (vùng vẫy) hoạt động');
function oneShot(kind, k) { const C = rig(kind); let t = 0, mx = 0, base = 0; for (let i = 0; i < 30; i++) { t += 1 / 60; c3.tick(C, 1 / 60, t, { an: 'idle', v: 0 }); } base = C.B.shR.rotation.x; const sp0 = C.B.spine.rotation.x; let r = 0, sp = 0; for (let i = 0; i < 150; i++) { t += 1 / 60; c3.tick(C, 1 / 60, t, { an: 'idle', v: 0, one: i === 0 ? k : null }); r = Math.max(r, Math.abs(C.B.shR.rotation.x - base)); sp = Math.max(sp, C.B.spine.rotation.x - sp0); } return { r, sp, end: Math.abs(C.B.shR.rotation.x - base), done: C.one === null }; }
const od = oneShot('human', 'door'), op = oneShot('human', 'pick');
ok(od.r > .9 && od.done && od.end < .2, `mở cửa: tay phải đưa ra (${od.r.toFixed(2)} rad) rồi trở về tư thế cũ`); ok(op.sp > .4 && op.done, `nhặt đồ: cúi người (${op.sp.toFixed(2)} rad) rồi đứng lên`);
const gd = oneShot('granny', 'detect'), gt = oneShot('granny', 'trap'), gc = oneShot('granny', 'catch'); ok(gd.r > .8 && gt.sp > .3 && gc.r > .5 && gd.done && gt.done && gc.done, 'bà lão: phát hiện (giơ tay), đặt bẫy (cúi), bắt người (vồ) chạy đúng rồi kết thúc');
// chuyển trạng thái mượt
function maxDelta(kind, a1, v1, a2, v2) { const C = rig(kind); let t = 0, prev = null, mx = 0; for (let i = 0; i < 240; i++) { t += 1 / 60; const an = i < 90 ? a1 : a2, v = i < 90 ? v1 : v2; const vr = i < 90 ? v1 : v1 + (v2 - v1) * Math.min(1, (i - 90) / 18); c3.tick(C, 1 / 60, t, { an, v: vr }); const cur = JSON.stringify(C.pose); const o = JSON.parse(cur); if (prev) for (const k in o) mx = Math.max(mx, Math.abs(o[k] - prev[k])); prev = o; } return mx; }
const base = Math.max(maxDelta('human', 'run', 5, 'run', 5), maxDelta('granny', 'run', 3.6, 'run', 3.6), maxDelta('human', 'walk', 2.9, 'walk', 2.9)), md = Math.max(maxDelta('human', 'idle', 0, 'run', 5), maxDelta('human', 'run', 5, 'idle', 0), maxDelta('granny', 'walk', 1.6, 'detect', 0), maxDelta('granny', 'idle', 0, 'catch', 0), maxDelta('human', 'walk', 2.9, 'caught', 0));
ok(md <= base * 1.3 + .05, `chuyển trạng thái mượt: khớp đổi tối đa ${md.toFixed(2)} rad/khung hình khi chuyển, không vượt nhịp chạy bình thường (${base.toFixed(2)})`);
ok(['human', 'granny'].every(k => { const C = rig(k); let t = 0; for (const an of ['idle', 'walk', 'run', 'search', 'detect', 'trap', 'catch', 'caught', 'hide', 'trapped']) for (let i = 0; i < 120; i++) { t += 1 / 60; c3.tick(C, 1 / 60, t, { an, v: an === 'run' ? 5 : 2, yawv: 2, aim: .5 }); } return Object.values(C.pose).every(Number.isFinite) && [C.B.hips.position.y, C.B.head.rotation.y].every(Number.isFinite); }), 'mọi animation chạy liên tục không sinh NaN');
ok(['human', 'granny'].every(k => { const C = rig(k); c3.tick(C, 1 / 60, 1, { an: 'run', v: 5 }); return C.g.position.x === 0 && C.g.position.z === 0 && C.g.rotation.y === 0; }), 'animation không dịch chuyển gốc nhân vật (vị trí/va chạm vẫn do vật lý game quyết định → không xuyên tường/cầu thang)');
// quay người
const tr = (() => { const C = rig('human'); let t = 0, mx = 0, hy = 0; for (let i = 0; i < 120; i++) { t += 1 / 60; c3.tick(C, 1 / 60, t, { an: 'idle', v: 0, yawv: 2 }); if (i > 40) { mx = Math.max(mx, Math.abs(C.B.hipL.rotation.x)); hy = Math.max(hy, Math.abs(C.B.head.rotation.y)); } } return { mx, hy }; })();
ok(tr.mx > .1 && tr.hy > .2, `quay người tại chỗ: chân bước (${tr.mx.toFixed(2)}) và đầu dẫn hướng (${tr.hy.toFixed(2)})`);
// khuôn mặt
function face(kind, an, extra) { const C = pose(kind, an, 1.5, extra); return { mo: C.B.jaw.rotation.x, br: C.B.brL.rotation.z, lid: C.B.lidL.rotation.x, mw: C.lips.scale.x, pu: C.ir.L.scale.x, C }; }
const fN = face('human', 'idle'), fS = face('human', 'run', { v: 5, fear: true }), fP = face('human', 'trapped'), fA = face('granny', 'run', { v: 3.6 }), fC = face('granny', 'detect'), fM = face('granny', 'idle');
ok(fN.mo < .05 && fS.br > .25 && fP.mo > .35 && fS.lid < fN.lid, `người chơi: bình thường → sợ hãi (mày ${fS.br.toFixed(2)}) → hoảng loạn (miệng ${fP.mo.toFixed(2)}, mắt mở to)`);
ok(fA.br < -.4 && fC.mo > .45 && fM.br < 0 && fC.pu < fM.pu, `bà lão: mặt đáng sợ (mày cau ${fA.br.toFixed(2)}), khi phát hiện há miệng hét (${fC.mo.toFixed(2)}), đồng tử co lại`);
let minLid = 9, maxLid = -9; { const C = rig('human'); let t = 0; for (let i = 0; i < 60 * 9; i++) { t += 1 / 60; c3.tick(C, 1 / 60, t, { an: 'idle', v: 0 }); if (i > 30) { minLid = Math.min(minLid, C.B.lidL.rotation.x); maxLid = Math.max(maxLid, C.B.lidL.rotation.x); } } }
ok(maxLid - minLid > 1.2, `chớp mắt tự nhiên: mi mắt đóng/mở trong 9 giây (biên độ ${(maxLid - minLid).toFixed(2)} rad)`);
const aim = (() => { const C = rig('granny'); let t = 0; for (let i = 0; i < 90; i++) { t += 1 / 60; c3.tick(C, 1 / 60, t, { an: 'run', v: 3, aim: 1 }); } return { hy: C.B.head.rotation.y, ey: C.B.eyeL.rotation.y }; })();
ok(aim.hy > .5 && aim.ey > .3, `đầu và mắt quay theo mục tiêu (đầu ${aim.hy.toFixed(2)}, mắt ${aim.ey.toFixed(2)} rad)`);

// ---------- C) avatar trong multiplayer (rpUpdate) ----------
const cm = mkCtx(3); const rp = e => vm.runInContext(e, cm);
rp(`RP.a={peer:'abc',role:'r',x:20,z:20,tx:20,tz:20,yaw:0,ty:0,f:1,hid:null,crouch:0,light:0,dead:0,tr:0}; P.x=22;P.z=20;`);
function drive(fnx, sec) { const out = []; for (let i = 0; i < sec * 60; i++) { fnx(i); rp('rpUpdate(1/60);T0+=1/60'); out.push(rp('RP.a.C?JSON.stringify({an:RP.a.C.pose.tl,v:RP.a.v,vis:RP.a.C.g.visible,one:RP.a.C.one}):null')); } return JSON.parse(out[out.length - 1]); }
const ctr = { x: 20 }; const moveAt = sp => i => { ctr.x += sp / 60; cm.nx = ctr.x; rp('RP.a.tx=nx'); };
let s1 = drive(moveAt(0), 1); const stillSwing = (() => { let mn = 9, mx = -9; for (let i = 0; i < 60; i++) { rp('rpUpdate(1/60);T0+=1/60'); const a = rp('RP.a.C.B.hipL.rotation.x'); mn = Math.min(mn, a); mx = Math.max(mx, a); } return mx - mn; })();
let mn = 9, mx = -9; for (let i = 0; i < 240; i++) { moveAt(2.9)(i); rp('rpUpdate(1/60);T0+=1/60'); if (i > 90) { const a = rp('RP.a.C.B.hipL.rotation.x'); mn = Math.min(mn, a); mx = Math.max(mx, a); } }
const walkSw = mx - mn, vWalk = rp('RP.a.v'); mn = 9; mx = -9; for (let i = 0; i < 240; i++) { moveAt(5)(i); rp('rpUpdate(1/60);T0+=1/60'); if (i > 90) { const a = rp('RP.a.C.B.hipL.rotation.x'); mn = Math.min(mn, a); mx = Math.max(mx, a); } }
const runSw = mx - mn, vRun = rp('RP.a.v');
ok(stillSwing < .05 && walkSw > .7 && runSw > walkSw * 1.3 && Math.abs(vWalk - 2.9) < .5 && Math.abs(vRun - 5) < .6, `avatar người chơi khác: đứng yên (${stillSwing.toFixed(2)}) → đi (${walkSw.toFixed(2)}) → chạy (${runSw.toFixed(2)}); tốc độ suy ra từ vị trí nhận được (${vRun.toFixed(1)} u/s)`);
rp(`RP.a.hid={};`); for (let i = 0; i < 20; i++) rp('rpUpdate(1/60);T0+=1/60'); const v0 = rp('RP.a.C.g.visible'); for (let i = 0; i < 40; i++) rp('rpUpdate(1/60);T0+=1/60'); const v1 = rp('RP.a.C.g.visible'); rp('RP.a.hid=null');
ok(v0 === true && v1 === false, 'trốn vào tủ: nhân vật co người (animation trốn) rồi mới biến mất sau 0,5 giây');
rp(`RP.a.one='door'`); rp('rpUpdate(1/60)'); ok(rp('RP.a.C.one') === 'door' && rp('RP.a.one') === null, 'sự kiện mở cửa từ máy khác: avatar phát animation mở cửa đúng một lần');
rp(`RP.a.tr=5`); for (let i = 0; i < 60; i++) rp('rpUpdate(1/60);T0+=1/60'); const tp = rp('RP.a.C.B.hips.position.y'); rp('RP.a.tr=0;RP.a.dead=1'); for (let i = 0; i < 90; i++) rp('rpUpdate(1/60);T0+=1/60'); const cp = rp('RP.a.C.lie.rotation.x') < -1.4 ? 0 : 9;
ok(tp < 1.0 && cp < .5 && rp('RP.a.C.g.visible') === true, `kẹt bẫy (hông ${tp.toFixed(2)}) và bị bắt (quỳ, hông ${cp.toFixed(2)}): avatar đổi pose và vẫn hiển thị`);
rp('RP.a.dead=0;RP.a.f=0'); rp('P.f=2'); rp('rpUpdate(1/60)'); ok(rp('RP.a.C.g.visible') === false, 'người chơi ở tầng cách xa 2 tầng: ẩn avatar (tiết kiệm vẽ)'); rp('P.f=1;RP.a.f=1');

// ---------- D) chi phí với nhiều người ----------
{ const c = mkCtx(2); const rr = e => vm.runInContext(e, c); let tri = 0, mesh = 0; rr(`for(let i=0;i<7;i++)RP['p'+i]={peer:'peer'+i,role:'r',x:10+i*2,z:20,tx:10+i*2,tz:20,yaw:0,ty:0,f:1,hid:null,crouch:0,light:i%2,dead:0,tr:0};`);
  const t0 = process.hrtime.bigint(); for (let i = 0; i < 3000; i++) { rr('for(const k in RP){RP[k].tx+=.04;RP[k].tz+=.01}'); rr('rpUpdate(1/60);T0+=1/60'); } const ms = Number(process.hrtime.bigint() - t0) / 1e6 / 3000;
  for (let i = 0; i < 7; i++) { const st = stats(rr(`RP.p${i}.C.g`)); tri += st.tris; mesh += st.meshes; } const gst = stats(vm.runInContext(`mkChar('granny')`, c).g); tri += gst.tris; mesh += gst.meshes;
  ok(tri < 24000 && mesh < 450, `8 người chơi + bà lão (đồ họa Medium): ${mesh} mesh, ${tri} tam giác (ngân sách 450 mesh / 24.000 tam giác)`);
  ok(ms < 1.5, `CPU cập nhật 7 avatar: ${ms.toFixed(3)} ms/khung hình trong Node (chỉ là chỉ báo, không phải đo GPU/điện thoại)`); }

// ---------- E) đầu-cuối qua server + shim ----------
class MockWSS extends E { constructor() { super(); this.clients = new Set(); global.__wss = this; } }
const orig = Module._load; Module._load = function (r, ...a) { return r === 'ws' ? { WebSocketServer: MockWSS } : orig.call(this, r, ...a); }; process.env.PORT = 0; require('../server.js'); const wss = global.__wss;
class FakeWS { constructor() { const s = new E(); s.readyState = 1; s.ping = () => { }; this.s = s; this.readyState = 1; s.send = m => setTimeout(() => this.onmessage && this.onmessage({ data: m }), 0); setTimeout(() => { wss.emit('connection', s); this.onopen && this.onopen(); }, 0); } send(m) { this.s.emit('message', m); } close() { this.readyState = 3; this.s.emit('close'); this.onclose && this.onclose(); } }
const sleep = ms => new Promise(r => setTimeout(r, ms));
function player(nm) {
  const ctx = mkCtx(3); ctx.WebSocket = FakeWS; ctx.location = { protocol: 'http:', host: 'x' }; ctx.document = { querySelectorAll: () => [] }; ctx.window = ctx; vm.runInContext(shim, ctx);
  vm.runInContext(`var SEL=null,NET=null,NR=null,MYP,started=true,diff=1,wards=[],inv={},NM={},inter=[],doors={},traps=[],TID=0,FG=[{add(){}},{add(){}},{add(){}}],FS=[0,1,2].map(()=>({doors:{},inter:[],wards:[]})),LS=[[0,0,1,0]],SWL=[],seen=new Set(),says=[],chats=[],sys=[],nt=0,nc=0,ended=null,E2={},AC={resume(){}};
P={x:0,z:0,f:1,yaw:0,hid:null,dead:0,out:0,trap:null,ep:0,light:1,bat:50,crouch:0};
var $=id=>E2[id]=E2[id]||{style:{},classList:{add(){},remove(){},contains(){return false}},firstChild:{style:{}},textContent:'',value:''};
var CAPA=null,DOWNED={},HCAP=null;function capStart(){} function capEndEv(){} function capFinish(){} function show(){} function aud(){} function say(m){says.push(m)} function invUI(){} function noiseL(){} function endGame(w){ended=w} function lose(){} function chatAdd(){} function chatSys(){} function start(){} function toMenu(){} function setSw(){} function rmItem(){} function trapEv(){} function chatIn(){}`, ctx);
  vm.runInContext('var ev=d=>{NR&&NR.emit("ev",d).catch(()=>{})},myName=()=>' + JSON.stringify(nm) + ';', ctx);
  ['const DF=', 'const DM=', 'const PL='].forEach(p => vm.runInContext(line(p).replace(/^const /, 'var '), ctx));
  ['dInfo', 'selD', 'connect', 'onPeers', 'onEv', 'netTick'].forEach(n => vm.runInContext(fn(n), ctx));
  return { run: e => vm.runInContext(e, ctx), get: e => vm.runInContext(e, ctx) };
}
(async () => {
  const H = player('Huy'), C = player('Chi'); await H.run("connect('room6',1,'co')"); await C.run("connect('room6',0,'co')"); await sleep(120);
  const step = async (n, pre) => { for (let i = 0; i < n; i++) { pre(i); C.run('netTick(1)'); await sleep(8); H.run('rpUpdate(1/60);T0+=1/60'); } };
  const key = () => H.get("(()=>{const r=Object.values(RP)[0];return r&&r.C?r.v:-1})()"); const sw = (async () => { })();
  let xx = 20; await step(60, () => { C.run(`P.x=${xx};P.z=20`); });
  let mn = 9, mx = -9; const meas = async (sp, n) => { mn = 9; mx = -9; for (let i = 0; i < n; i++) { xx += sp / 60; C.run(`P.x=${xx};P.z=20;P.yaw=1.2`); C.run('netTick(1)'); await sleep(6); H.run('rpUpdate(1/60);T0+=1/60'); await sleep(0); if (i > n / 2) { const a = H.get('Object.values(RP)[0].C.B.hipL.rotation.x'); mn = Math.min(mn, a); mx = Math.max(mx, a); } } return mx - mn; };
  const sI = await (async () => { mn = 9; mx = -9; for (let i = 0; i < 60; i++) { C.run('netTick(1)'); await sleep(5); H.run('rpUpdate(1/60);T0+=1/60'); const a = H.get('Object.values(RP)[0].C.B.hipL.rotation.x'); mn = Math.min(mn, a); mx = Math.max(mx, a); } return mx - mn; })();
  const sW = await meas(2.9, 160), sR = await meas(5, 160);
  const rem = H.get('(()=>{const r=Object.values(RP)[0];return {v:r.v,yaw:r.yaw,tx:r.tx}})()');
  ok(sI < .08 && sW > .6 && sR > sW * 1.25, `multiplayer đầu-cuối (server+shim): Chi đứng (${sI.toFixed(2)}) → đi (${sW.toFixed(2)}) → chạy (${sR.toFixed(2)}); máy Huy thấy avatar chuyển động đúng, hướng nhìn ${rem.yaw.toFixed(2)} rad`);
  C.run("NR.emit('ev',{t:'an',k:'door'})"); await sleep(60); H.run('rpUpdate(1/60)'); ok(H.get("Object.values(RP)[0].C.one") === 'door', 'sự kiện animation mở cửa đi qua server tới máy khác');
  C.run('P.crouch=1;P.x=' + xx + ';netTick(1)'); await sleep(60); ok(H.get('Object.values(RP)[0].crouch') === 1, 'trạng thái cúi người đồng bộ');
  C.run('P.trap={id:1};P.ep=.3;netTick(1)'); await sleep(60); ok(H.get('Object.values(RP)[0].tr') === 1, 'trạng thái kẹt bẫy đồng bộ tới avatar'); C.run('P.trap=null;P.crouch=0;P.x=' + xx);
  console.log(bad ? `\n${bad} kiểm tra THẤT BẠI` : '\nV6 TEST ĐẠT'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
