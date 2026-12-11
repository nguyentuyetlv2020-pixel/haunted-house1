// Kiểm thử headless logic bẫy/giải cứu lấy trực tiếp từ public/index.html (THREE và âm thanh được giả lập)
const fs = require('fs'), vm = require('vm');
const src = fs.readFileSync(__dirname + '/../public/index.html', 'utf8');
function fn(name) { const i = src.indexOf('function ' + name + '('); if (i < 0) throw Error('thiếu ' + name); let d = 0, k = src.indexOf('{', i); for (; k < src.length; k++) { if (src[k] === '{') d++; else if (src[k] === '}' && --d === 0) break; } return src.slice(i, k + 1); }
function line(prefix) { const i = src.indexOf(prefix); if (i < 0) throw Error('thiếu ' + prefix); return src.slice(i, src.indexOf('\n', i)); }
const a = src.indexOf('/*MAPDATA*/'), b = src.indexOf('/*ENDMAPDATA*/');
const ctx = vm.createContext({ Math, console });
vm.runInContext(src.slice(a, b).replace(/\bconst /g, 'var ') + ';var M=FL[1];', ctx);
vm.runInContext(`var T=2,diff=1,T0=0,mob=false,traps=[],TID=0,TG=null,MYP='me',RP={},NET=null,evs=[],says=[],alerts=[],FG=[{add(){}},{add(){}},{add(){}}];
class O{constructor(){this.position={set(){}};this.rotation={x:0,y:0,z:0};this.children=[]}add(...a){this.children.push(...a)}}
var THREE=new Proxy({},{get:()=>O}),scene={add(){}};
function ev(d){evs.push(d)} function nz(){} function tn(){} function say(m){says.push(m)} function show(){} var $=()=>({firstChild:{style:{}}});
function noiseL(x,z,r,f){alerts.push([x,z,r,f])}
var Gr={x:0,z:0,f:1,s:'patrol',tc:undefined};
var P={x:0,z:0,f:1,hid:null,dead:0,trap:null,ep:0};`, ctx);
vm.runInContext(line('const TR=') + '\n' + line('const trapSnd=') + '\n' + line('const nearTrapped=') + '\n' + line('const PL=') + ';', ctx);
['okTrap', 'addTrap', 'trapTick', 'placeTrapP', 'trapMe', 'spring', 'trapStep', 'trapPress', 'freeMe', 'assist', 'trapEv'].forEach(n => vm.runInContext(fn(n), ctx));
const TRV = vm.runInContext('TR', ctx);
let bad = 0; const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) { bad++; process.exitCode = 1; } };
const floor = []; for (let r = 0; r < ctx.M.length; r++) for (let c = 0; c < ctx.M[r].length; c++) if (ctx.M[r][c] === '.') floor.push([c * 2 + 1, r * 2 + 1]);
let seed = 7; const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;

// A) AI đặt bẫy: hợp lệ, giới hạn số lượng, không sát cửa, cách nhau
ctx.P.x = -50; ctx.P.z = -50; ctx.diff = 1;
for (let i = 0; i < 4000; i++) { const f = floor[rnd() * floor.length | 0]; ctx.Gr.x = f[0]; ctx.Gr.z = f[1]; ctx.Gr.tc = 0; ctx.trapTick(1); }
const arm = ctx.traps.filter(t => t.st === 'a');
ok(arm.length > 0 && arm.length <= 4, `Normal: đặt ${arm.length} bẫy (tối đa 4)`);
ok(arm.every(t => ctx.M[Math.floor(t.z / 2)][Math.floor(t.x / 2)] === '.'), 'mọi bẫy nằm trên ô sàn hợp lệ (không tường/cửa/đồ nội thất)');
ok(arm.every(t => ![[1, 0], [-1, 0], [0, 1], [0, -1]].some(([x, y]) => 'DLG'.includes(ctx.M[Math.floor(t.z / 2) + x][Math.floor(t.x / 2) + y]))), 'không đặt sát cửa (không chặn lối bắt buộc)');
ok(arm.every((t, i) => arm.every((u, j) => i === j || Math.hypot(t.x - u.x, t.z - u.z) >= 4)), 'các bẫy cách nhau ít nhất 4 đơn vị');
for (const d of [0, 3]) { ctx.traps.length = 0; ctx.diff = d; for (let i = 0; i < 4000; i++) { const f = floor[rnd() * floor.length | 0]; ctx.Gr.x = f[0]; ctx.Gr.z = f[1]; ctx.Gr.tc = 0; ctx.trapTick(1); } console.log(`     độ khó ${d}: ${ctx.traps.length} bẫy (tối đa ${TRV[d][2]})`); if (ctx.traps.length > TRV[d][2]) { bad++; process.exitCode = 1; } }
ctx.diff = 1; ctx.traps.length = 0;

// B) người chơi giẫm bẫy
ctx.addTrap(100, 11, 17, 1); const t = ctx.traps[0]; ctx.P.x = 11.3; ctx.P.z = 17; ctx.alerts.length = 0; ctx.evs.length = 0;
ctx.trapStep(1 / 30);
ok(t.st === 's' && ctx.P.trap === t, 'giẫm lên bẫy: bẫy sập, người chơi bị giữ');
ok(ctx.alerts.length === 1 && ctx.alerts[0][2] >= 99, 'bà lão được báo vị trí bẫy (chuyển sang điều tra)');
ok(ctx.evs.some(e => e.t === 'ts' && e.id === 100), 'sự kiện bẫy sập được phát cho các máy khác');
// C) thoát bẫy: không nhấn thì tụt, nhấn liên tục thì thoát
for (let i = 0; i < 6; i++) ctx.trapPress(); const before = ctx.P.ep;
for (let i = 0; i < 60; i++) ctx.trapStep(1 / 30); ok(ctx.P.ep < before && ctx.P.trap, `không nhấn: tiến trình tụt (${before.toFixed(2)} → ${ctx.P.ep.toFixed(2)}) và vẫn bị giữ`);
let secs = 0; while (ctx.P.trap && secs < 10) { for (let k = 0; k < 6; k++) { ctx.trapPress(); } for (let i = 0; i < 30; i++) ctx.trapStep(1 / 30); secs++; if (secs > 0 && !ctx.P.trap) break; }
ok(!ctx.P.trap && t.st === 'u' && ctx.evs.some(e => e.t === 'tf'), `nhấn liên tục: thoát bẫy sau ~${secs}s, bẫy chuyển trạng thái đã dùng`);
// E,F) đã kẹt / đang trốn thì không kích hoạt thêm
ctx.addTrap(101, 11, 17, 1); ctx.P.hid = {}; ctx.trapStep(1 / 30); ok(ctx.traps[1].st === 'a', 'người đang trốn trong tủ không kích hoạt bẫy'); ctx.P.hid = null;
// H) máy khách không tự quyết định bẫy
ctx.NET = { host: false }; ctx.trapStep(1 / 30); ok(ctx.traps[1].st === 'a', 'máy khách (không phải chủ phòng) không tự kích hoạt bẫy'); ctx.NET = null;
// D) đồng đội hỗ trợ
ctx.P.gran = undefined; ctx.NET = { host: true, role: 'r' }; ctx.RP = { v: { peer: 'v', role: 'r', tr: 200, ep: 0, dead: 0, x: ctx.P.x + 1, z: ctx.P.z, f: 1 } };
ctx.evs.length = 0; ok(ctx.assist() === 1 && ctx.evs[0].t === 'tr' && ctx.evs[0].id === 200, 'đồng đội ở gần nhấn E: gửi hỗ trợ gỡ bẫy');
ctx.RP.v.x += 5; ok(ctx.assist() === 0, 'đứng xa thì không hỗ trợ được');
ctx.addTrap(300, 5, 5, 1); ctx.trapMe(ctx.traps[ctx.traps.length - 1]); ctx.trapEv({ t: 'tr', id: 300, v: .12 }); ctx.trapEv({ t: 'tr', id: 999, v: .5 });
ok(Math.abs(ctx.P.ep - .12) < 1e-9, 'nạn nhân nhận hỗ trợ đúng bẫy của mình, bỏ qua bẫy khác');
// G) nạn nhân là người chơi từ xa (chủ phòng quyết định)
ctx.P.trap = null; ctx.P.x = -50; ctx.P.z = -50; ctx.RP = { w: { peer: 'w', role: 'r', dead: 0, hid: null, tr: 0, x: 21, z: 17, f: 1 } }; ctx.addTrap(400, 21, 17, 1); ctx.evs.length = 0; ctx.trapStep(1 / 30);
ok(ctx.RP.w.tr === 400 && ctx.evs.some(e => e.t === 'ts' && e.p === 'w'), 'người chơi từ xa giẫm bẫy: chủ phòng phát sự kiện đúng người');
// V5: bẫy theo tầng
ctx.RP = {}; ctx.NET = null; ctx.P.trap = null; ctx.P.hid = null; ctx.P.f = 1; ctx.P.x = 21; ctx.P.z = 17; ctx.addTrap(500, 21, 17, 2); ctx.trapStep(1 / 30);
ok(ctx.traps.find(x => x.id === 500).st === 'a' && !ctx.P.trap, 'bẫy ở tầng 2 không kích hoạt người chơi đứng cùng vị trí x,z nhưng ở tầng 1');
ctx.P.f = 2; ctx.trapStep(1 / 30); ok(ctx.traps.find(x => x.id === 500).st === 's' && ctx.P.trap && ctx.alerts[ctx.alerts.length - 1][3] === 2, 'cùng tầng 2: bẫy sập và bà lão được báo đúng tầng');
ctx.P.trap = null; ctx.P.f = 1; ctx.Gr.f = 2; ctx.traps.length = 0; for (let i = 0; i < 3000; i++) { const f = floor[rnd() * floor.length | 0]; ctx.Gr.x = f[0]; ctx.Gr.z = f[1]; ctx.Gr.tc = 0; ctx.trapTick(1); } ok(ctx.traps.length > 0 && ctx.traps.every(x => x.f === 2), 'bà lão ở tầng 2 đặt bẫy đúng tầng 2');
console.log(bad ? `\n${bad} kiểm tra THẤT BẠI` : '\nTẤT CẢ KIỂM TRA BẪY ĐẠT');
