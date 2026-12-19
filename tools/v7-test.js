// V7: nội thất, đồ vật tương tác, túi đồ, dụng cụ, âm thanh/AI, đa người chơi. Chạy NGUYÊN script game (THREE dạng bộ ghi, server.js + shim thật).
const { mkEnv } = require('./env.js');
let bad = 0; const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) { bad++; process.exitCode = 1; } };
const sleep = ms => new Promise(r => setTimeout(r, ms));
function world() { const e = mkEnv({ rec: true }); const R = e.R; R('lose=function(){}'); R('start()'); R('var __t=null;look=function(){return __t};var NZ=[],SF=[];var _n=noiseL;noiseL=function(x,z,r,f){NZ.push([x,z,r,f]);_n(x,z,r,f)};var _s=sfx;sfx=function(k,x,z){SF.push(k);_s(k,x,z)}'); return e; }
const E1 = world(), R = E1.R;
const frames = (n, e) => { for (let i = 0; i < n; i++) (e || E1).R('upd(1/30)'); };
const target = (f, pred) => R(`(()=>{const h=FS[${f}].inter.find(o=>${pred});return h&&h.userData})()`);
const act = (u, e) => { (e || E1).ctx.__t = u; (e || E1).R('act()'); frames(8, e); };
// ---------- 1) ngôi nhà ----------
const FLs = R('FL'), FM = R('FM'), ROOMS = R('ROOMS'), CELLAR = R('CELLAR');
const bTiles = []; FLs.forEach((m, f) => m.forEach((row, r) => [...row].forEach((c, k) => { if (c === 'B') bTiles.push(f + ',' + r + ',' + k); })));
ok(bTiles.length > 90 && bTiles.every(k => FM[k]), `${bTiles.length} ô nội thất đều có mô hình riêng (${[...new Set(Object.values(FM))].length} loại: ${[...new Set(Object.values(FM))].join(', ')})`);
const rooms = [...ROOMS, CELLAR].map(([f, r0, r1, c0, c1]) => { const ty = {}; let wd = 0, bd = 0; for (let r = r0; r <= r1; r++)for (let c = c0; c <= c1; c++) { const k = f + ',' + r + ',' + c; if (FM[k]) ty[FM[k]] = (ty[FM[k]] || 0) + 1; const ch = FLs[f][r][c]; if (ch === 'W') wd++; if (ch === 'U') bd++; } return { f, sig: JSON.stringify([Object.entries(ty).sort(), wd, bd]), n: Object.keys(ty).length + wd + bd }; });
ok(rooms.every(x => x.n > 0) && new Set(rooms.map(x => x.sig)).size >= rooms.length - 1, `${rooms.length} phòng đều có nội thất và mỗi phòng một bộ đồ riêng (${new Set(rooms.map(x => x.sig)).size} cấu hình khác nhau)`);
const objs = R('OBJ.map(o=>({t:o.t,kind:o.kind,f:o.f,i:o.i,x:o.x,z:o.z}))'), cts = objs.filter(o => o.t === 'ct'), wins = objs.filter(o => o.t === 'win');
ok(cts.length >= 18 && wins.length === 10 && new Set(cts.map(c => c.kind)).size === 3, `${cts.length} ngăn kéo/tủ/rương mở được (${['drawer', 'cab', 'chest'].map(k => k + ':' + cts.filter(c => c.kind === k).length).join(', ')}) và ${wins.length} cửa sổ mở được, trên cả 3 tầng`);
// liên thông (đồ tương tác phải đứng tới được)
function flood() { const seen = new Set(['1,17,3']), q = [[1, 17, 3]], ST = R('ST'); while (q.length) { const [f, r, c] = q.pop(), nb = [[f, r + 1, c], [f, r - 1, c], [f, r, c + 1], [f, r, c - 1]]; if (FLs[f][r][c] === 'S') for (const s of ST) if (s.lo === f || s.hi === f) if ([0, 1, 2].some(i => s.r + i * s.dr === r && s.c + i * s.dc === c)) nb.push([s.lo === f ? s.hi : s.lo, r, c]); for (const n of nb) { const ch = (FLs[n[0]][n[1]] || '')[n[2]]; if (ch && '.DXSL'.includes(ch) && !seen.has(n.join(','))) { seen.add(n.join(',')); q.push(n); } } } return seen; }
const reach = flood(), front = (f, r, c) => [[0, 1], [0, -1], [1, 0], [-1, 0]].some(([a, b]) => FLs[f][r + a] && FLs[f][r + a][c + b] === '.' && reach.has([f, r + a, c + b].join(',')));
ok(cts.every(o => front(o.f, Math.floor(o.z / 2), Math.floor(o.x / 2))) && R('FS.flatMap(q=>q.wards).map(w=>[w.f,Math.floor(w.z/2),Math.floor(w.x/2)])').every(([f, r, c]) => front(f, r, c)) && wins.every(o => { const r = Math.floor(o.z / 2), c = Math.floor(o.x / 2); return [[0, 0], [0, -1], [0, 1], [-1, 0], [1, 0]].some(([a, b]) => reach.has([o.f, r + a, c + b].join(','))); }), 'mọi tủ, ngăn kéo, rương, tủ quần áo, giường và cửa sổ đều có chỗ đứng tới được (kể cả qua cầu thang và lối bí mật)');
// ---------- 2) mở/đóng, trốn ----------
const ct0 = cts.find(c => c.kind === 'drawer' && c.f === 1), u0 = target(1, `o.userData.k==='ct'&&o.userData.i===${ct0.i}`);
act(u0); frames(40); const open1 = R(`OBJ[${ct0.i}].o`), tray = R(`(()=>{const o=OBJ[${ct0.i}];return [o.tray.position.z-o.pos[2],o.out[2]]})()`);
ok(open1 > .95 && Math.abs(tray[0] - tray[1]) < .03, `ngăn kéo: mở bằng E, trượt ra ${tray[0].toFixed(2)} m (đích ${tray[1]} m) với animation mượt`);
act(u0); frames(40); ok(R(`OBJ[${ct0.i}].o`) < .05 && R(`OBJ[${ct0.i}].tray.position.z-OBJ[${ct0.i}].pos[2]`) < .03, 'ngăn kéo đóng lại hoàn toàn');
const cb0 = cts.find(c => c.kind === 'cab'); act(target(cb0.f, `o.userData.k==='ct'&&o.userData.i===${cb0.i}`)); frames(40); ok(R(`OBJ[${cb0.i}].doors.every(d=>Math.abs(d.pv.rotation.y)>1.5)`), 'tủ bếp/tủ đựng đồ: hai cánh cửa mở ra (xoay bản lề > 85°)'); act(target(cb0.f, `o.userData.k==='ct'&&o.userData.i===${cb0.i}`)); frames(40);
const w0 = wins[0]; act(target(w0.f, `o.userData.k==='ct'&&o.userData.i===${w0.i}`)); frames(40); ok(R(`OBJ[${w0.i}].o`) > .95 && R(`Math.abs(OBJ[${w0.i}].pv.rotation.y)`) > 1.3 && R('SF.includes("win")'), 'cửa sổ mở ra (cánh xoay > 75°) kèm âm thanh gió'); act(target(w0.f, `o.userData.k==='ct'&&o.userData.i===${w0.i}`)); frames(40);
// trốn trong tủ quần áo và dưới giường
for (const [bed, name] of [[false, 'tủ quần áo'], [true, 'gầm giường']]) { const wu = R(`(()=>{const w=FS[1].wards.find(w=>w.bed===${bed});return w.m.userData})()`); R('P.cd=0'); frames(10); E1.ctx.__t = wu; R('act()'); const hidden = R('!!P.hid&&P.hid.bed===' + bed); let mx = 0; for (let i = 0; i < 30; i++) { frames(1); mx = Math.max(mx, R(`FS[1].wards.find(w=>w.bed===${bed}).o`)); } const dBack = R(`FS[1].wards.find(w=>w.bed===${bed}).o`); R('P.cd=0'); frames(10); E1.ctx.__t = wu; R('act()'); frames(8); ok(hidden && R('P.hid') === null && (bed || mx > .8) && (bed || dBack < .05), `${name}: trốn vào được${bed ? '' : ` (cánh tủ mở tối đa ${mx.toFixed(2)} rồi đóng lại ${dBack.toFixed(2)})`}, bấm E để thoát`); }
// ---------- 3) vật phẩm & túi đồ ----------
const items = R('FS.flatMap(q=>q.inter).filter(o=>o.userData.k==="i").map(o=>o.userData)').length;
ok(items === 19, `${items} vật phẩm trên 3 tầng; ${R('ITK.length')} loại: ${R('ITK').map(k => k + '×' + R(`FS.flatMap(q=>q.inter).filter(o=>o.userData.k==="i"&&o.userData.t==="${k}").length`)).join(', ')}`);
ok(R('FS.flatMap(q=>q.inter).filter(o=>o.userData.k==="i"&&o.userData.off).length')>=4 && R('FS.flatMap(q=>q.inter).filter(o=>o.userData.k==="i"&&o.userData.off).every(o=>!!o.userData.ct)'), 'vật phẩm đặt trong tủ/ngăn kéo/rương đều ở trạng thái "chưa nhặt được" khi mới vào game');
// nhặt một vật phẩm trong ngăn kéo sau khi mở
const dw = R(`(()=>{const o=CT.find(c=>c.kind==='drawer'&&c.its.length&&!c.locked);return o?{i:o.i,f:o.f,id:o.its[0].id,t:o.its[0].t}:null})()`);
const dpos = R(`(()=>{const o=OBJ[${dw.i}];return [o.x,o.z]})()`); R(`P.f=${dw.f};useFloor(${dw.f});P.x=${dpos[0]};P.z=${dpos[1]}`); const pickable = () => R(`inter.filter(o=>!o.userData.off).some(o=>o.userData.id===${JSON.stringify(dw.id)})`); const closedPickable = pickable(), closedOff = R(`FS[${dw.f}].inter.find(o=>o.userData.id===${JSON.stringify(dw.id)}).userData.off`);
act(target(dw.f, `o.userData.k==='ct'&&o.userData.i===${dw.i}`)); frames(40); const openPickable = pickable(); const before = R(`inv.${dw.t}||0`);
ok(closedOff === true && closedPickable === false && openPickable === true, 'ngăn kéo ĐÓNG: vật phẩm bên trong không nằm trong danh sách có thể chọn (không nhặt xuyên được); sau khi MỞ: nhặt được');
act(target(dw.f, `o.userData.k==='ct'&&o.userData.i===${dw.i}`)); frames(40); ok(R(`inter.filter(o=>!o.userData.off).some(o=>o.userData.id===${JSON.stringify(dw.id)})`) === false, 'đóng ngăn kéo lại: vật phẩm bên trong lại không nhặt được');
act(target(dw.f, `o.userData.k==='ct'&&o.userData.i===${dw.i}`)); frames(40);
R(`P.f=${dw.f};useFloor(${dw.f})`); act(target(dw.f, `o.userData.id===${JSON.stringify(dw.id)}`)); frames(12);
ok(R(`inv.${dw.t}`) === before + 1 && R(`SEL`) === dw.t && R(`FS[${dw.f}].inter.every(o=>o.userData.id!==${JSON.stringify(dw.id)})`) && R('FX.length') === 0, `nhặt "${dw.t}" trong ngăn kéo vừa mở: vào túi, được chọn cầm trên tay, biến mất khỏi ngăn (hiệu ứng bay về tay xong sau 0,25 s)`);
ok(R('!!VM.held&&VM.held.parent===VM.R&&VM.held.children.length>=1&&Number.isFinite(VM.held.position.z)'), 'vật phẩm hiện đúng trên tay người chơi (gắn vào bàn tay phải, có hình khối thật)');
// giới hạn túi
R("inv=newInv();SEL=null"); R('P.f=1;useFloor(1)'); let accepted = 0; for (let i = 0; i < 9; i++) { R(`spawn('bottle',P.x+1,P.z,1,{id:'t${i}'})`); const ud = target(1, `o.userData.id==='t${i}'`); R('__t=null'); act(ud); accepted = R('inv.bottle'); }
ok(accepted === 6 && R('invN()') === 6, `túi chỉ mang tối đa 6 món thường (nhặt 9 chai → giữ ${accepted})`);
R(`spawn('brass',P.x+1,P.z,1,{id:'q1'})`); act(target(1, `o.userData.id==='q1'`)); ok(R('inv.brass') === 1 && R('invN()') === 6, 'đồ nhiệm vụ (chìa khóa) luôn nhặt được dù túi đã đầy, không chiếm chỗ');
// sử dụng
R('inv=newInv();inv.bat=2;inv.tin=1;inv.lockpick=1;inv.pliers=1;SEL="bat";P.bat=10;invUI()'); R('useItem("bat")'); ok(R('P.bat') === 70 && R('inv.bat') === 1, 'dùng pin: nạp +60% cho đèn pin và trừ 1 pin trong túi'); R('P.bat=100;useItem("bat")'); ok(R('inv.bat') === 1, 'pin còn đầy thì không phí pin');
R('useItem("tin")'); ok(R('inv.tin') === 0 && R('inv.bat') === 3, 'dùng hộp thiếc: mở ra được thêm 2 pin');
R('P.trap={id:1};P.ep=0;useItem("pliers")'); const ep1 = R('P.ep'); R('useItem("pliers")'); ok(Math.abs(ep1 - .6) < 1e-9 && R('inv.pliers') === 0 && R('P.ep') === 1, 'kìm cắt bẫy: +60% tiến trình mỗi lần dùng, hết sau 2 lần'); R('P.trap=null');
const lockedL = R(`(()=>{const d=Object.values(FS[1].doors).find(d=>d.t==='L');return d&&d.locked})()`); R('NZ.length=0;inv.brass=0;inv.lockpick=1'); const ld = R(`Object.values(FS[1].doors).find(d=>d.t==='L').pv&&1`); const lu = R(`(()=>{const h=FS[1].inter.find(o=>o.userData.k==='d'&&o.userData.d.t==='L');return h.userData})()`); act(lu);
ok(lockedL && !R(`Object.values(FS[1].doors).find(d=>d.t==='L').locked`) && R('inv.lockpick') === 0 && R('NZ.some(n=>n[2]===11)') && R('SF.includes("snip")'), 'bộ mở khóa: mở cửa hầm khóa khi không có chìa (ồn: AI nghe trong bán kính 11 m) và bị dùng hết');
R('inv.bottle=2;SEL="bottle"'); R('P.x=15;P.z=35;P.f=1;P.st=0;useFloor(1);P.yaw=Math.PI/2'); const nb = R('FS[1].inter.length'); R('dropSel()'); const dropped = R('FS[1].inter.length') === nb + 1 && R('inv.bottle') === 1; const di = R('(()=>{const h=FS[1].inter.filter(o=>o.userData.k==="i").pop();return {id:h.userData.id,x:h.position.x,z:h.position.z}})()');
act(target(1, `o.userData.id===${JSON.stringify(di.id)}`)); ok(dropped && R('inv.bottle') === 2 && /^d/.test(di.id), 'đặt vật phẩm xuống sàn (Q) rồi nhặt lại đúng chiếc đó');
R('inv.bottle=1;SEL="bottle"'); R('throwIt()'); ok(R('inv.bottle') === 0 && R('projs.length') === 1, 'ném chai tiêu hao đúng 1 chai (vật phẩm thật, không phải nút giả)');
// rương khóa
const chest = R('(()=>{const c=CT.find(c=>c.locked);return {i:c.i,f:c.f,its:c.its.map(u=>u.t)}})()'); R(`inv=newInv();P.f=${chest.f};useFloor(${chest.f})`); const cu = target(chest.f, `o.userData.k==='ct'&&o.userData.i===${chest.i}`); act(cu); const stay = R(`OBJ[${chest.i}].locked`); R('inv.silver=1'); act(cu); frames(50);
ok(!!stay && !R(`OBJ[${chest.i}].locked`) && R(`OBJ[${chest.i}].o`) > .95 && R('inv.silver') === 0 && chest.its.slice().sort().join() === 'bat,bat,lockpick,pliers', 'rương bí mật: khóa khi chưa có chìa; chìa khóa bạc mở nắp; bên trong có bộ mở khóa, kìm, 2 pin');
// ---------- 4) âm thanh, AI, va chạm ----------
const dr = cts.find(c => c.kind === 'drawer' && c.f === 1); R(`Gr.f=1;Gr.x=${dr.x + 3};Gr.z=${dr.z + 3};Gr.s="patrol";Gr.path=[];NZ.length=0;SF.length=0;P.f=1;useFloor(1);P.x=${dr.x};P.z=${dr.z + 1}`); R(`OBJ[${dr.i}].tg=0;OBJ[${dr.i}].o=0`); R('setObj(' + dr.i + ',1,1)');
ok(R('SF.includes("drawer")') && R('NZ.some(n=>n[2]===6&&n[3]===1)') && R('Gr.s') === 'sus', 'mở ngăn kéo phát tiếng động: âm thanh ngăn kéo + AI cùng tầng nghe thấy và đi kiểm tra');
R(`Gr.s="patrol";Gr.f=2;Gr.x=${dr.x + 3};Gr.z=${dr.z + 3};NZ.length=0`); R('setObj(' + dr.i + ',0,1)'); ok(R('Gr.s') === 'patrol', 'AI cách 2 tầng không nghe thấy tiếng ngăn kéo (suy giảm theo tầng)');
const hear = (gf, dist, r) => { R(`Gr.s="patrol";Gr.f=${gf};Gr.x=${dr.x + dist};Gr.z=${dr.z};P.f=1;useFloor(1)`); R(`noise(${dr.x},${dr.z},${r})`); return R('Gr.s') === 'sus'; };
ok(hear(1, 10, 11) && !hear(2, 10, 11) && !hear(2, 0, 6) && hear(2, 0, 11) && !hear(1, 8, 6), 'tiếng động theo khoảng cách và tầng: cùng tầng nghe tới 11 m; khác 1 tầng bị trừ ~8 m (tiếng nhỏ không lọt, tiếng lớn ở sát thì nghe)');
// va chạm nội thất & AI
let blockedOK = true; for (const k of bTiles.filter(k => k.startsWith('1,')).slice(0, 8)) { const [f, r, c] = k.split(',').map(Number), fr = [[0, 1], [0, -1], [1, 0], [-1, 0]].find(([a, b]) => FLs[1][r + a][c + b] === '.'); if (!fr) continue; const sx = (c + fr[1] * 1.25) * 2 + 1, sz = (r + fr[0] * 1.25) * 2 + 1, yaw = Math.atan2(fr[1], fr[0]); R(`P.f=1;useFloor(1);P.hid=null;P.trap=null;P.dead=0;P.x=${sx};P.z=${sz};P.yaw=${yaw};keys.KeyW=1;Gr.f=2;Gr.x=0;Gr.z=0`); frames(90); const t = [Math.floor(R('P.z') / 2), Math.floor(R('P.x') / 2)]; if ('#WUB'.includes(FLs[1][t[0]][t[1]])) blockedOK = false; R('keys.KeyW=0'); }
ok(blockedOK, 'người chơi đi thẳng vào 8 món nội thất khác nhau: bị chặn lại, không xuyên vào trong');
R('P.x=7;P.z=35;P.f=1;useFloor(1);keys.KeyW=0;Gr.f=1;Gr.x=61;Gr.z=7;Gr.s="patrol";Gr.path=[];P.dead=0'); let inside = 0; for (let i = 0; i < 4500; i++) { R('upd(1/30)'); const g = R('[Gr.f,Math.floor(Gr.z/2),Math.floor(Gr.x/2)]'); if ('#WUB'.includes((FLs[g[0]][g[1]] || '')[g[2]] || '#')) inside++; }
ok(inside === 0, `AI tuần tra 150 giây qua các tầng: 0 khung hình nằm trong tường/tủ/đồ nội thất (kiểm tra ${4500} khung)`);
// ---------- 5) đa người chơi ----------
(async () => {
  const H = mkEnv({ rec: true, net: true }), C = mkEnv({ rec: true, net: true }); for (const e of [H, C]) { e.R('lose=function(){}'); } H.R("$('on').value='Huy'"); C.R("$('on').value='Chi'");
  await H.R("connect('room7',1,'co')"); await C.R("connect('room7',0,'co')"); await sleep(120); H.R("NET.seed=7777;NR.presence({gs:NET.seed,gm:NET.mode,gd:diff});start()"); await sleep(200);
  for (const e of [H, C]) e.R('var __t=null;look=function(){return __t}');
  const sig = e => e.R('FS.flatMap(q=>q.inter).filter(o=>o.userData.k==="i").map(o=>[o.userData.id,o.userData.t,o.userData.f,+o.position.x.toFixed(2),+o.position.z.toFixed(2)].join()).sort().join("|")');
  ok(!!C.R('started') && sig(H) === sig(C) && sig(H).split('|').length === 19 && H.R('OBJ.length') === C.R('OBJ.length'), 'hai máy cùng seed dựng CÙNG một ngôi nhà: 19 vật phẩm đúng vị trí/tầng, cùng số tủ/cửa sổ');
  const tk = async n => { for (let i = 0; i < n; i++) { H.R('upd(1/30)'); C.R('upd(1/30)'); await sleep(6); } await sleep(70); H.R('upd(1/30)'); C.R('upd(1/30)'); };
  const i0 = H.R(`CT.find(c=>c.kind==='drawer'&&c.its.length&&!c.locked).i`), f0 = H.R(`OBJ[${i0}].f`);
  const cpos = H.R(`(()=>{const o=OBJ[${i0}];return [o.x,o.z]})()`); for (const e of [C, H]) e.R(`P.f=${f0};useFloor(${f0});P.x=${cpos[0]};P.z=${cpos[1]}`); C.R(`setObj(${i0},1,1)`); await tk(30); ok(H.R(`OBJ[${i0}].tg`) === 1 && H.R(`OBJ[${i0}].o`) > .9, 'Chi mở ngăn kéo → máy Huy thấy ngăn kéo mở ra (đồng bộ trạng thái + animation)');
  H.R(`setObj(${i0},0,1)`); C.R(`setObj(${i0},0,1)`); await tk(30); ok(H.R(`OBJ[${i0}].tg`) === 0 && C.R(`OBJ[${i0}].tg`) === 0 && C.R(`OBJ[${i0}].o`) < .1, 'hai người cùng đóng một ngăn kéo: hai máy cùng ở trạng thái đóng');
  H.R(`setObj(${i0},1,1)`); C.R(`setObj(${i0},1,1)`); await tk(20); ok(H.R(`OBJ[${i0}].tg`) === 1 && C.R(`OBJ[${i0}].tg`) === 1, 'hai người cùng mở một ngăn kéo: không lệch trạng thái');
  const it = H.R(`(()=>{const u=OBJ[${i0}].its[0];return {id:u.id,t:u.t}})()`), idq = JSON.stringify(it.id); H.R(`inv=newInv();inv.${it.t}=0`);
  H.ctx.__t = H.R(`FS[${f0}].inter.find(o=>o.userData.id===${idq}).userData`); H.R('act()'); await tk(10);
  ok(C.R(`FS[${f0}].inter.every(o=>o.userData.id!==${idq})`) && C.R(`inv.${it.t}`) === 1 && H.R(`inv.${it.t}`) === 1, `Huy nhặt "${it.t}" trong ngăn kéo → biến mất ở máy Chi, túi đồ chung của hai máy cùng ${C.R(`inv.${it.t}`)} món`);
  C.R(`SEL="${it.t}";invUI();netTick(1)`); await sleep(100); await tk(6); ok(H.R('Object.values(RP)[0].hd') === C.R(`ITK.indexOf("${it.t}")`) && H.R('Object.values(RP)[0].C&&Object.values(RP)[0].C.hk') === it.t, `Chi cầm "${it.t}" → máy Huy thấy avatar của Chi cầm đúng mô hình đó trên tay`);
  C.R('P.x=7;P.z=33;P.f=1;useFloor(1);P.st=0;P.yaw=0;dropSel()'); await tk(10); const dropId = C.R('FS[1].inter.filter(o=>o.userData.k==="i"&&/^d/.test(o.userData.id)).pop().userData.id');
  ok(H.R(`FS[1].inter.some(o=>o.userData.id===${JSON.stringify(dropId)})`) && H.R(`inv.${it.t}`) === 0 && C.R(`inv.${it.t}`) === 0, 'Chi đặt vật phẩm xuống sàn → xuất hiện ở máy Huy cùng mã, túi chung của hai máy cùng giảm');
  H.R('inv.tin=1;inv.bat=0;SEL="tin"'); C.R('inv.tin=1;inv.bat=0'); C.R('P.bat=100;useItem("tin")'); await tk(5); ok(H.R('inv.tin') === 0 && H.R('inv.bat') === 2 && C.R('inv.bat') === 2, 'Chi mở hộp thiếc → túi chung của Huy cũng mất hộp và có thêm 2 pin');
  const wi = C.R('FS[1].wards.findIndex(w=>!w.bed)'); C.R(`P.f=1;useFloor(1);P.hid=FS[1].wards[${wi}];wardOpen(P.hid)`); await tk(10); ok(H.R(`Object.values(RP)[0].hid===FS[1].wards[${wi}]`) && H.R(`FS[1].wards[${wi}].o`) > 0, 'Chi chui vào tủ quần áo → máy Huy thấy Chi ở đúng tủ và cánh tủ mở ra');
  C.R('P.hid=null');
  console.log(bad ? `\n${bad} kiểm tra THẤT BẠI` : '\nV7 TEST ĐẠT'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
