// Kiểm thử headless lớp điều hướng của bà lão (bfs/follow/unstick) lấy trực tiếp từ public/index.html
const fs = require('fs'), vm = require('vm');
const src = fs.readFileSync(__dirname + '/../public/index.html', 'utf8');
function fn(name) { const i = src.indexOf('function ' + name + '('); if (i < 0) throw Error('thiếu ' + name); let d = 0, k = src.indexOf('{', i); for (; k < src.length; k++) { if (src[k] === '{') d++; else if (src[k] === '}' && --d === 0) break; } return src.slice(i, k + 1); }
const a = src.indexOf('/*MAPDATA*/'), b = src.indexOf('/*ENDMAPDATA*/');
const ctx = vm.createContext({ Math, console });
vm.runInContext(src.slice(a, b).replace(/\bconst /g, 'var ') + ';var M=FL[1];', ctx);
vm.runInContext(`var T=2,R=20,C=36,doors={},BAD={},T0=0,CF=1,SMAP={},Gr={x:0,z:0,f:1,y:0,path:[],pause:0,yaw:0,s:'patrol'};
var ang=a=>Math.atan2(Math.sin(a),Math.cos(a)); function openDoor(d,v){d.target=v}
for(let r=0;r<R;r++)for(let c=0;c<C;c++){const ch=M[r][c];if('DLG'.includes(ch))doors[r+','+c]={x:c*T+1,z:r*T+1,open:0,target:0,locked:ch!=='D',t:ch}}`, ctx);
['solid', 'pass', 'bfs', 'nearestPass', 'unstick', 'follow', 'entY', 'initST'].forEach(n => vm.runInContext(fn(n), ctx)); vm.runInContext('initST()', ctx);
const oldBfs = fn('bfs').replace(/if\(p\.length>1&&[^;]*;/, '').replace('function bfs(', 'function bfsOld(');
vm.runInContext(oldBfs, ctx);
let seed = 12345; const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
const WP = ctx.WP.filter(w => w[2] === 1 && !w[3]), dt = 1 / 30, G = ctx.Gr;
const stepDoors = () => { for (const k in ctx.doors) { const d = ctx.doors[k]; d.open += Math.sign(d.target - d.open) * Math.min(Math.abs(d.target - d.open), dt * 2.2); } };
const openAll = () => { for (const k in ctx.doors) { const d = ctx.doors[k]; if (!d.locked) d.target = d.open = 1; } };
const closeAll = () => { for (const k in ctx.doors) { const d = ctx.doors[k]; if (!d.locked) d.target = d.open = 0; } };

// 1) PATROL: 300 chuyến đi giữa các điểm tuần tra, có người chơi đóng cửa ngẫu nhiên
let ok = 0, fail = 0, un = 0, tsum = 0;
for (let i = 0; i < 300; i++) {
  closeAll(); ctx.BAD = {}; ctx.T0 = 0; G.un = 0; G.sk = 0; G.pause = 0;
  const s = WP[rnd() * WP.length | 0], t = WP[rnd() * WP.length | 0]; G.x = s[0]; G.z = s[1];
  G.path = ctx.bfs(G.x, G.z, t[0], t[1]); let T = 0, done = false;
  while (T < 90) {
    T += dt; ctx.T0 += dt; stepDoors();
    if (Math.floor(T / dt) % 90 === 0) { const ks = Object.keys(ctx.doors), d = ctx.doors[ks[rnd() * ks.length | 0]]; if (!d.locked && d.open > .9 && Math.hypot(G.x - d.x, G.z - d.z) > 1.5) { d.target = 0; d.open = 0; } }
    ctx.follow(dt, 1.6);
    if (!G.path.length) { if (Math.hypot(G.x - t[0], G.z - t[1]) < .5) { done = true; break; } G.path = ctx.bfs(G.x, G.z, t[0], t[1]); if (!G.path.length) break; }
  }
  if (done) { ok++; tsum += T; } else fail++; un += G.un | 0;
}
console.log(`PATROL: ${ok}/300 chuyến đến nơi, ${fail} thất bại, trung bình ${(tsum / Math.max(ok, 1)).toFixed(1)}s, unstick kích hoạt ${un} lần`);

// 2) CHASE: bà lão đuổi mục tiêu đang chạy; so sánh logic cũ (repath mỗi 0.3s từ tâm ô) và mới
function chase(mode) {
  let caught = 0, tsum = 0, rev = 0, N = 120;
  for (let i = 0; i < N; i++) {
    openAll(); ctx.BAD = {}; ctx.T0 = 0; G.un = 0; G.sk = 0; G.pause = 0; G.path = [];
    const s = WP[rnd() * WP.length | 0], t1 = WP[rnd() * WP.length | 0], t2 = WP[rnd() * WP.length | 0];
    const tg = { x: t1[0], z: t1[1], path: ctx.bfs(t1[0], t1[1], t2[0], t2[1]) };
    G.x = s[0]; G.z = s[1]; let T = 0, rp = 0, lk = '', got = false;
    while (T < 40) {
      T += dt; ctx.T0 += dt; rp -= dt;
      if (tg.path.length) { const [px, pz] = tg.path[0], d = Math.hypot(px - tg.x, pz - tg.z); if (d < .2) tg.path.shift(); else { const s2 = Math.min(d, 2.9 * dt); tg.x += (px - tg.x) / d * s2; tg.z += (pz - tg.z) / d * s2; } }
      else { const w = WP[rnd() * WP.length | 0]; tg.path = ctx.bfs(tg.x, tg.z, w[0], w[1]); }
      if (rp <= 0) { rp = .3; const k = Math.floor(tg.x / 2) + ',' + Math.floor(tg.z / 2); if (mode === 'old') G.path = ctx.bfsOld(G.x, G.z, tg.x, tg.z); else if (k !== lk || !G.path.length) { lk = k; G.path = ctx.bfs(G.x, G.z, tg.x, tg.z); } }
      ctx.follow(dt, 3.6);
      if (Math.hypot(G.x - tg.x, G.z - tg.z) < 1.25) { got = true; break; }
    }
    if (got) { caught++; tsum += T; }
  }
  return `${caught}/${N} bắt được, thời gian trung bình ${(tsum / Math.max(caught, 1)).toFixed(1)}s`;
}
console.log('CHASE (cũ):', chase('old'));
console.log('CHASE (mới):', chase('new'));
// 3) Cưỡng bức kẹt: ghim bà lão tại chỗ (tốc độ 0) và kiểm tra phát hiện + phục hồi
closeAll(); openAll(); ctx.BAD = {}; ctx.T0 = 0; G.un = 0; G.sk = 0; G.pause = 0; G.wt = 0; G.wx = 0; G.wz = 0; G.s = 'patrol'; G.x = 9; G.z = 17;
G.path = ctx.bfs(G.x, G.z, 61, 17); const before = G.path.length;
for (let t = 0; t < 3; t += dt) { ctx.T0 += dt; ctx.follow(dt, 0); }
console.log(`STUCK: phát hiện kẹt ${G.un} lần, ô bị tạm tránh: ${Object.keys(ctx.BAD).length}, đường cũ được xóa để AI tính lại: ${G.path.length === 0 ? 'có' : 'không'} (trước: ${before} điểm)`);
if (!(G.un >= 1)) { console.error('NAV TEST: không phát hiện kẹt'); process.exit(1); }
if (fail > 0) { console.error('NAV TEST: có chuyến thất bại'); process.exit(1); }
