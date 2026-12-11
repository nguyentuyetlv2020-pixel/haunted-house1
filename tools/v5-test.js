// V5: kiểm thử bản đồ 3 tầng, cầu thang (hình học + vật lý), liên thông, định tuyến AI qua tầng — dùng đúng mã trong public/index.html
const fs = require('fs'), vm = require('vm'), path = require('path');
const html = fs.readFileSync(path.join(__dirname, '../public/index.html'), 'utf8');
const fn = n => { const i = html.indexOf('function ' + n + '('); if (i < 0) throw Error('thiếu ' + n); let d = 0, k = html.indexOf('{', i); for (; k < html.length; k++) { if (html[k] === '{') d++; else if (html[k] === '}' && --d === 0) break; } return html.slice(i, k + 1); };
const line = p => { const i = html.indexOf(p); if (i < 0) throw Error('thiếu ' + p); return html.slice(i, html.indexOf('\n', i)); };
const data = html.slice(html.indexOf('/*MAPDATA*/'), html.indexOf('/*ENDMAPDATA*/')).replace(/\bconst /g, 'var ');
const ctx = vm.createContext({ Math, console }); const run = e => vm.runInContext(e, ctx);
run(`var T=2,H=3,R=20,C=36,T0=0,BAD={},SMAP={},CF=1,doors={},inter=[],wards=[],FS=[],Gr={x:0,z:0,f:1,y:0,path:[],pause:0,yaw:0,s:'patrol'};var ang=a=>Math.atan2(Math.sin(a),Math.cos(a));` + data + `;var M=FL[1];function openDoor(d,v){d.target=v}
for(let f=0;f<FLN;f++){FS[f]={doors:{},inter:[],wards:[]};for(let r=0;r<R;r++)for(let c=0;c<C;c++){const ch=FL[f][r][c];if('DLGX'.includes(ch))FS[f].doors[r+','+c]={x:c*T+1,z:r*T+1,f,open:0,target:0,locked:ch==='L'||ch==='G',secret:ch==='X',t:ch}}}`);
run(line('const onF=').replace(/^const /, 'var ') + '\n' + line('const blocked=').replace(/^const /, 'var '));
['useFloor', 'initST', 'entY', 'route', 'wpOK', 'solid', 'pass', 'los', 'bfs', 'nearestPass', 'unstick', 'follow'].forEach(n => run(fn(n))); run('initST();useFloor(1)');
let bad = 0; const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) { bad++; process.exitCode = 1; } };
const FL = run('FL'), ST = run('ST'), WP = run('WP'), LS0 = run('LS0'), SW = run('SW'), ROOMS = run('ROOMS'), CELLAR = run('CELLAR'), FH = run('FH'), T = 2;
const ch = (f, r, c) => (FL[f][r] || '')[c];

// ---------- A) bản đồ ----------
ok(FL.length === 3 && FL.every(m => m.length === 20 && m.every(r => r.length === 36 && /^[#.BWUDLGXS]+$/.test(r))), '3 tầng, mỗi tầng 36×20, chỉ dùng ký tự hợp lệ');
ok(FL.every((m, f) => m[0] === '#'.repeat(36) && m[19] === '#'.repeat(36) && m.every((r, i) => r[0] === '#' && (r[35] === '#' || (f === 1 && i === 8 && r[35] === 'G')))), 'viền ngoài kín ở cả 3 tầng (chỉ có cổng chính G ở tầng 1)');
ok(ST.length === 2 && ST.every(s => s.n === 3), '2 cầu thang: hầm↔tầng 1 và tầng 1↔tầng 2');
for (const s of ST) {
  const tl = k => [s.r + k * s.dr, s.c + k * s.dc], side = k => [[tl(k)[0] + s.dc, tl(k)[1] + s.dr], [tl(k)[0] - s.dc, tl(k)[1] - s.dr]];
  let g = true;
  for (let k = 0; k < 3; k++) { const [r, c] = tl(k); if (ch(s.lo, r, c) !== 'S' || ch(s.hi, r, c) !== 'S') g = false; for (const f of [s.lo, s.hi]) for (const [rr, cc] of side(k)) if (ch(f, rr, cc) !== '#') g = false; }
  const [er, ec] = [s.r - s.dr, s.c - s.dc], [lr, lc] = [s.r + 3 * s.dr, s.c + 3 * s.dc];
  ok(g && ch(s.lo, er, ec) === '.' && ch(s.hi, lr, lc) === '.' && ch(s.lo, lr, lc) === '#' && ch(s.hi, er, ec) === '#', `cầu thang tầng ${s.lo}→${s.hi}: lối vào/ra đúng, tường hai bên và hai đầu kín trên cả hai tầng`);
}
ok(WP.every(w => ch(w[2], Math.floor(w[1] / T), Math.floor(w[0] / T)) === '.'), `${WP.length} điểm tuần tra đều nằm trên ô sàn`);
ok(LS0.every(l => ch(l[2], Math.floor(l[1] / T), Math.floor(l[0] / T)) !== '#'), `${LS0.length} nguồn sáng không nằm trong tường`);
ok(SW.every(([f, r, c, dr, dc, li]) => ch(f, r, c) === '.' && ch(f, r + dr, c + dc) === '#' && LS0[li][2] === f && Math.hypot(LS0[li][0] - (c * 2 + 1), LS0[li][1] - (r * 2 + 1)) < 16), `${SW.length} công tắc đèn: đứng trên sàn, gắn vào tường, điều khiển đèn cùng tầng`);
let hid = 0, hidOK = 0, doorOK = true, doors = 0;
FL.forEach((m, f) => m.forEach((row, r) => [...row].forEach((x, c) => {
  if ('WU'.includes(x)) { hid++; if ([[0, 1], [0, -1], [1, 0], [-1, 0]].some(([a, b]) => ch(f, r + a, c + b) === '.')) hidOK++; }
  if ('DLX'.includes(x)) { doors++; const hz = ch(f, r, c - 1) === '#', a = hz ? [[r - 1, c], [r + 1, c]] : [[r, c - 1], [r, c + 1]]; if (!a.every(([rr, cc]) => ch(f, rr, cc) === '.')) { doorOK = false; console.log('   cửa lỗi', f, r, c); } }
})));
ok(hid > 10 && hid === hidOK, `${hid} chỗ trốn (tủ/giường) đều có ô đứng phía trước`); ok(doorOK, `${doors} cửa thường/khóa/bí mật đều có lối đi hai bên`);
const tilesOf = ([f, a, b, c, d]) => { let n = 0; for (let r = a; r <= b; r++)for (let k = c; k <= d; k++)if (ch(f, r, k) === '.') n++; return n; };
ok(ROOMS.every(r => tilesOf(r) > 4) && tilesOf(CELLAR) > 4, `${ROOMS.length} phòng có thể đặt vật phẩm đều có ô trống`);
ok(new Set(ROOMS.map(r => r[0])).size === 3, 'vật phẩm có thể xuất hiện ở cả 3 tầng');

// ---------- B) liên thông ----------
function flood(haveL) {
  const seen = new Set(), q = [[1, 17, 3]]; seen.add('1,17,3'); const okc = x => '.DXS'.includes(x) || (haveL && x === 'L');
  while (q.length) {
    const [f, r, c] = q.pop(), nb = [[f, r + 1, c], [f, r - 1, c], [f, r, c + 1], [f, r, c - 1]];
    if (ch(f, r, c) === 'S') for (const s of ST) if (s.lo === f || s.hi === f) { const k = [0, 1, 2].some(i => s.r + i * s.dr === r && s.c + i * s.dc === c); if (k) nb.push([s.lo === f ? s.hi : s.lo, r, c]); }
    for (const n of nb) { const k = n.join(','); if (!seen.has(k) && okc(ch(...n))) { seen.add(k); q.push(n); } }
  }
  return seen;
}
const a0 = flood(false), a1 = flood(true); const unr0 = [], unr1 = [];
FL.forEach((m, f) => m.forEach((row, r) => [...row].forEach((x, c) => { if (x === '.' && !a0.has([f, r, c].join(','))) unr0.push([f, r, c]); if (x === '.' && !a1.has([f, r, c].join(','))) unr1.push([f, r, c]); })));
ok(unr0.every(([f, r, c]) => f === 1 && r >= 11 && r <= 18 && c >= 24 && c <= 28) && unr0.length === tilesOf(CELLAR), `không có chìa: chỉ hầm khóa (${tilesOf(CELLAR)} ô) là không vào được; còn ${unr0.length} ô`);
if (unr1.length) console.log('   ô không tới được:', JSON.stringify(unr1.slice(0, 12)));
ok(unr1.length === 0, 'có chìa đồng: mọi ô sàn ở cả 3 tầng đều đến được từ điểm xuất phát');
ok(a0.has('1,8,34'), 'cổng chính (tầng 1) đến được mà không cần mở hầm khóa');

// ---------- C) vật lý cầu thang ----------
for (const s of ST) for (const dir of ['lên', 'xuống']) {
  const up = dir === 'lên', a = up ? s.entry : s.land, b = up ? s.land : s.entry, e = { x: a[0], z: a[1], f: up ? s.lo : s.hi, y: 0 }; run('useFloor(' + e.f + ')'); ctx.e = e; run('entY(e)');
  const ux = Math.sign(b[0] - a[0]), uz = Math.sign(b[1] - a[1]); let ys = [e.y], fs = [e.f], blk = 0, steps = 0;
  while (Math.hypot(b[0] - e.x, b[1] - e.z) > .05 && steps < 600) { const st = Math.min(2.9 / 30, Math.hypot(b[0] - e.x, b[1] - e.z)), nx = e.x + ux * st, nz = e.z + uz * st; run('useFloor(' + e.f + ')'); if (run(`blocked(${nx},${nz})`)) { blk++; break; } e.x = nx; e.z = nz; run('entY(e)'); ys.push(e.y); fs.push(e.f); steps++; }
  const dy = ys.slice(1).map((y, i) => y - ys[i]), mono = up ? dy.every(d => d >= -1e-9) : dy.every(d => d <= 1e-9), flips = fs.slice(1).filter((f, i) => f !== fs[i]).length;
  ok(blk === 0 && mono && Math.max(...dy.map(Math.abs)) < .2 && flips === 1 && e.f === (up ? s.hi : s.lo) && Math.abs(e.y - ((up ? s.hi : s.lo) - 1) * FH) < .02, `đi ${dir} cầu thang ${s.lo}↔${s.hi}: liên tục (${steps} bước, bước cao tối đa ${Math.max(...dy.map(Math.abs)).toFixed(2)}), không bị chặn, đổi tầng đúng 1 lần, tới nơi đúng độ cao`);
  const pr = s.dc ? [0, 1] : [1, 0]; let side = true; for (let k = 0; k < 3; k++) { const [x, z] = s.tiles[k]; for (const sg of [1, -1]) for (const f of [s.lo, s.hi]) { run('useFloor(' + f + ')'); if (!run(`blocked(${x + pr[0] * sg * 1.05},${z + pr[1] * sg * 1.05})`)) side = false; } }
  if (up) { ok(side, `cầu thang ${s.lo}↔${s.hi}: không thể đi xuyên tường hai bên (cả hai tầng)`); run('useFloor(' + s.lo + ')'); const bl = run(`blocked(${s.tiles[2][0] + s.dc * 1.3},${s.tiles[2][1] + s.dr * 1.3})`); run('useFloor(' + s.hi + ')'); const bh = run(`blocked(${s.tiles[0][0] - s.dc * 1.3},${s.tiles[0][1] - s.dr * 1.3})`); ok(bl && bh, `cầu thang ${s.lo}↔${s.hi}: hai đầu kín (không rơi khỏi bản đồ / không bước vào khoảng trống)`); }
}
ctx.e = { x: 13, z: 37, f: 2, y: 0 }; run('entY(e)'); ok(ctx.e.f === 1 && ctx.e.y < FH * .3, 'đứng ở chân cầu thang nhưng ghi tầng trên: tự đưa về tầng dưới (không đứng lơ lửng)');

// ---------- D) AI định tuyến qua tầng ----------
let seed = 99; const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296; const tg = WP.filter(w => !w[3]);
let okN = 0, tsum = 0, tr = 0, un = 0; const N = 80, dt = 1 / 30, G = ctx.Gr;
for (let i = 0; i < N; i++) {
  FL.forEach((m, f) => { for (const k in ctx.FS[f].doors) { const d = ctx.FS[f].doors[k]; if (d.t === 'D') d.open = d.target = 0; } });
  const s = tg[rnd() * tg.length | 0], t = tg[rnd() * tg.length | 0]; Object.assign(G, { x: s[0], z: s[1], f: s[2], path: [], pause: 0, un: 0, sk: 0, wt: 0, wx: 0, wz: 0 }); ctx.BAD = {}; run('T0=0;entY(Gr)');
  let T0 = 0, f0 = G.f, done = false;
  while (T0 < 240) { run('useFloor(Gr.f)'); if (!G.path.length) { if (G.f === t[2] && Math.hypot(G.x - t[0], G.z - t[1]) < .8) { done = true; break; } G.path = run(`route(${t[0]},${t[1]},${t[2]})`); if (!G.path.length) break; } run('follow(1/30,1.8)'); if (G.f !== f0) { tr++; f0 = G.f; } for (const f in ctx.FS) for (const k in ctx.FS[f].doors) { const d = ctx.FS[f].doors[k]; d.open += Math.sign(d.target - d.open) * Math.min(Math.abs(d.target - d.open), dt * 2.2); } T0 += dt; ctx.T0 += dt; }
  if (done) { okN++; tsum += T0; } un += G.un | 0;
}
ok(okN === N, `AI đi từ điểm tuần tra bất kỳ đến điểm bất kỳ ở tầng khác: ${okN}/${N} chuyến, TB ${(tsum / Math.max(okN, 1)).toFixed(0)}s, ${tr} lần đổi tầng, kích hoạt chống kẹt ${un} lần`);
console.log(bad ? `\n${bad} kiểm tra THẤT BẠI` : '\nV5 TEST ĐẠT'); process.exit(bad ? 1 : 0);
