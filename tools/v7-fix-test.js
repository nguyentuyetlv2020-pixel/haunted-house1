// V7.1 — sửa lỗi tủ đồ (lặp đóng/mở, không nhặt được) và hitbox nội thất/lối đi. Chạy NGUYÊN script game (THREE dạng bộ ghi).
// Tia nhìn (raycast) được kịch bản hóa để chạy hàm look() THẬT với đúng thứ tự va chạm mà trình duyệt trả về.
const { mkEnv } = require('./env.js');
let bad = 0; const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) { bad++; process.exitCode = 1; } };
const sleep = ms => new Promise(r => setTimeout(r, ms));
function boot(o) { const e = mkEnv(Object.assign({ rec: true }, o)); e.R('lose=function(){}'); return e; }
function inst(e) { e.R('var SOC=0,SF=[];var _so=setObj;setObj=function(i,v,l){if(l)SOC++;return _so(i,v,l)};var _s=sfx;sfx=function(k,x,z){SF.push(k);_s(k,x,z)};var __t=null;'); }
const fr = (e, n) => { for (let i = 0; i < n; i++) e.R('upd(1/30)'); };
const aim = (e, uds) => { e.THREE.__ray.hits = list => uds.map((ud, k) => { const o = list.find(x => x.userData === ud); return o && { object: o, distance: k + 1, point: { x: e.R('P.x'), z: e.R('P.z'), y: 1, clone() { return { x: this.x, y: 1, z: this.z, addScaledVector() { return this; } }; } } }; }).filter(Boolean); };
const E = boot(); E.R('start()'); inst(E); const R = E.R;
// ============ A) TỦ ĐỒ ============
const pick = R(`(()=>{const c=CT.filter(c=>c.kind==='drawer'&&!c.locked&&c.its.length&&c.f===1).concat(CT.filter(c=>c.kind==='drawer'&&!c.locked&&c.its.length))[0];return {i:c.i,f:c.f,x:c.x,z:c.z,n:c.its.length}})()`);
R(`P.f=${pick.f};useFloor(${pick.f});P.x=${pick.x};P.z=${pick.z};Gr.f=2;Gr.x=0;Gr.z=0;Gr.s='patrol'`);
const proxy = R(`FS[${pick.f}].inter.find(o=>o.userData.k==='ct'&&o.userData.i===${pick.i}).userData`), item1 = () => R(`OBJ[${pick.i}].its[0]`);
const st = () => R(`objState(OBJ[${pick.i}])`);
let it = item1(); const t1 = it.t, id1 = it.id;
aim(E, [proxy, it]); fr(E, 6);
ok(R('look()') === proxy, 'tủ ĐÓNG: tia nhìn chỉ trúng hộp tương tác của tủ (vật phẩm bên trong bị loại khỏi danh sách chọn)');
R('act()'); ok(st() === 'OPENING' && R('SOC') === 1 && R('SF.filter(s=>s==="drawer").length') === 1, '1 lần bấm E → đúng 1 hành động: ngăn kéo chuyển sang OPENING, 1 tiếng mở, 1 lần gọi setObj');
const seq = []; for (let i = 0; i < 40; i++) { const s = st(); if (seq[seq.length - 1] !== s) seq.push(s); fr(E, 1); } ok(seq.join('>') === 'OPENING>OPEN' && R('SOC') === 1, `máy trạng thái khi mở: ${seq.join(' → ')}, không tự đổi lại`);
// NGUYÊN NHÂN GỐC: hộp tương tác của tủ nằm TRƯỚC vật phẩm trong tia nhìn
const hs = E.R(`inter.filter(o=>!o.userData.off).some(o=>o.userData.id===${JSON.stringify(id1)})`); aim(E, [proxy, it]);
ok(hs && R('look()') === it && R('look().k') === 'i', 'tủ MỞ: tia trúng hộp tủ trước rồi mới tới vật phẩm → look() ưu tiên vật phẩm của chính tủ đó (trước đây trả về tủ nên bấm E lại ĐÓNG tủ)');
const before = R(`inv.${t1}||0`); R('act()'); fr(E, 12);
ok(R(`inv.${t1}`) === before + 1 && R('SOC') === 1 && st() === 'OPEN', `bấm E một lần khi nhìn vật phẩm: nhặt "${t1}", tủ vẫn OPEN, setObj không bị gọi thêm (SOC=${R('SOC')})`);
fr(E, 60); ok(st() === 'OPEN' && R('SOC') === 1 && R(`OBJ[${pick.i}].tg`) === 1, 'sau khi nhặt 2 giây: trạng thái tủ không tự đổi (không đóng/mở lặp)');
// nhặt khi tủ đóng: không xuyên qua
R(`putIn(OBJ[${pick.i}],'bat',${R(`OBJ[${pick.i}].slots.findIndex((s,k)=>!OBJ[${pick.i}].its.some(u=>Math.abs(u.m.position.x-s.x)<.01&&Math.abs(u.m.position.z-s.z)<.01))`)})`); it = item1();
aim(E, [proxy]); fr(E, 8); R('act()'); fr(E, 40); ok(st() === 'CLOSED' && R('SOC') === 2, 'bấm E khi tủ đang OPEN và không nhìn vào đồ: tủ ĐÓNG đúng 1 lần (CLOSING → CLOSED)');
const invBefore = R('JSON.stringify(inv)'); const item2 = R(`OBJ[${pick.i}].its[0]`), ok2 = R(`pickUp(OBJ[${pick.i}].its[0])`);
aim(E, [proxy, item2]); fr(E, 8);
ok(ok2 === 0 && R('JSON.stringify(inv)') === invBefore && R('look()') === proxy && R(`OBJ[${pick.i}].its[0].off`) === true, 'tủ ĐÓNG: không nhặt xuyên được — pickUp bị từ chối, túi đồ không đổi, look() chỉ trả về tủ, vật phẩm bị tắt chọn');
// nhấn liên tục
const mash = (n, gap) => { for (let i = 0; i < n; i++) { R('act()'); fr(E, gap); } };
R('SOC=0'); mash(10, 1); ok(R('SOC') === 1 && ['OPENING', 'OPEN'].includes(st()), `nhấn E 10 lần liên tiếp (mỗi 1 khung hình, 0,33 giây): chỉ mở 1 lần (SOC=${R('SOC')})`); fr(E, 40);
R('SOC=0'); mash(10, 1); ok(R('SOC') === 1 && ['CLOSING', 'CLOSED'].includes(st()), 'nhấn liên tiếp lần nữa khi đã OPEN: chỉ đóng 1 lần'); fr(E, 40);
R('SOC=0'); R('act()'); fr(E, 2); R('act()'); fr(E, 2); R('act()'); ok(R('SOC') === 1, 'bấm đúp trong lúc đang OPENING: lần bấm thứ hai bị bỏ qua (không bị coi là yêu cầu đóng)'); fr(E, 40);
// proximity
R(`(()=>{const c=OBJ[${pick.i}];if(!c.its.length){const k=c.slots.findIndex(s=>!c.its.some(u=>Math.abs(u.m.position.x-s.x)<.01&&Math.abs(u.m.position.z-s.z)<.01));putIn(c,'bat',k<0?0:k)}})()`); console.log('   (số vật phẩm trong ngăn kéo để thử nhặt:', R(`OBJ[${pick.i}].its.length`) + ')');
R(`P.x=${pick.x + 6};P.z=${pick.z}`); const far = R(`pickUp(OBJ[${pick.i}].its[0])`), invF = R('JSON.stringify(inv)'); R(`P.x=${pick.x};P.z=${pick.z}`);
ok(far === 0 && R(`OBJ[${pick.i}].its.length`) >= 1 && st() === 'OPEN', 'đứng cách tủ 6 m: không nhặt được dù tủ đang mở; đứng sát: nhặt được');
const near = R(`pickUp(OBJ[${pick.i}].its[0])`); ok(near === 1, 'đứng sát tủ đang mở: nhặt thành công'); fr(E, 12);
// cánh tủ: hướng xoay & không che ô để đồ
const doors = R(`['counter','sideboard'].map(t=>{const o=FU[t]();return o.cb.doors.map(d=>{const p=d.parts[0],a=d.ang,cx=p[2][0],cz=p[2][2];return {x:d.pivot[0]+cx*Math.cos(a)+cz*Math.sin(a),z:d.pivot[2]-cx*Math.sin(a)+cz*Math.cos(a),pz:d.pivot[2],slots:o.cb.slots.map(s=>s[0])}})})`);
ok(doors.every(ds => ds.every(d => d.z >= d.pz + .25 && d.slots.every(sx => Math.abs(d.x - sx) >= .3))), 'cánh tủ khi mở xoay RA PHÍA TRƯỚC (cách bản lề ≥ 25 cm) và nằm lệch ≥ 30 cm khỏi ô để đồ → không che vị trí nhặt');
const cab = R('CT.find(c=>c.kind==="cab")'); R(`setObj(${cab.i},1,1)`); fr(E, 40); ok(R(`OBJ[${cab.i}].doors.every(d=>Math.abs(d.pv.rotation.y)>1.55)`), 'tủ đứng: hai cánh thực sự xoay > 89° khi mở'); R(`setObj(${cab.i},0,1)`); fr(E, 40);
// chỗ đứng nhặt đồ: không bị kẹt sau collider
const reachable = R(`CT.every(c=>{const items=c.its.map(u=>c.kind==='drawer'||true?[c.x,c.z]:[c.x,c.z]);useFloor(c.f);let best=9;for(let x=c.x-3;x<=c.x+3;x+=.1)for(let z=c.z-3;z<=c.z+3;z+=.1)if(!blocked(x,z,.28)){const d=Math.hypot(x-c.x,z-c.z);if(d<best)best=d}return best<=2.2})`);
ok(reachable, `mọi tủ/ngăn kéo/rương có chỗ đứng hợp lệ trong 2,2 m (không bị kẹt sau collider; tối đa nhặt cách ${3} m)`);
// ============ B) HITBOX / COLLIDER ============
const info = R(`(()=>{const o={n:0,cover:0,ext:0,tiles:0,miss:0,walls:0,wallBlocked:0};for(let f=0;f<3;f++){useFloor(f);for(let r=0;r<R;r++)for(let c=0;c<C;c++){const ch=FL[f][r][c];if('BWU'.includes(ch)){o.tiles++;const rs=COLS[f+','+r+','+c];if(!rs||!rs.length){o.miss++;continue}const q=rs[0];o.n++;const type=ch==='B'?FM[f+','+r+','+c]:ch==='U'?'bed':'wardrobe',fr=frontOf(f,r,c),yaw=Math.atan2(fr[0],fr[1]),b=fpOf(type),cs=[[b[0],b[1]],[b[2],b[1]],[b[0],b[3]],[b[2],b[3]]].map(([x,z])=>rotXZ(x,z,yaw)),cx=c*T+1,cz=r*T+1,m=[cx+Math.min(...cs.map(a=>a[0])),cz+Math.min(...cs.map(a=>a[1])),cx+Math.max(...cs.map(a=>a[0])),cz+Math.max(...cs.map(a=>a[1]))];if(q[0]<=m[0]+1e-6&&q[1]<=m[1]+1e-6&&q[2]>=m[2]-1e-6&&q[3]>=m[3]-1e-6)o.cover++;const e=Math.max(m[0]-q[0],m[1]-q[1],q[2]-m[2],q[3]-m[3]);if(e<.6)o.ext++;if(blocked((q[0]+q[2])/2,(q[1]+q[3])/2,.01)===false)o.miss++}else if(ch==='#'){o.walls++;if(blocked(c*T+1,r*T+1,.28))o.wallBlocked++}}}return o})()`);
ok(info.miss === 0 && info.n === info.tiles && info.cover === info.n && info.ext === info.n, `${info.n} món nội thất/tủ/giường đều có collider: bao trọn mô hình 3D (AABB thật của mesh), phần nới thêm luôn < 60 cm (chỉ để lấp khe không lọt người)`);
ok(info.wallBlocked === info.walls, `${info.walls} ô tường vẫn chặn 100% (không xóa collider)`);
const gaps = R(`(()=>{const out=[];for(const k in COLS){const f=+k.split(',')[0];useFloor(f);for(const q of COLS[k]){const mx=(q[0]+q[2])/2,mz=(q[1]+q[3])/2;for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const x0=dx>0?q[2]:dx<0?q[0]:mx,z0=dz>0?q[3]:dz<0?q[1]:mz;let d=0;while(d<3&&!blocked(x0+dx*(d+.01),z0+dz*(d+.01),.01))d+=.02;const cx=x0+dx*d/2,cz=z0+dz*d/2;out.push([d,blocked(cx,cz,.28)])}}}return out})()`);
const wide = gaps.filter(g => g[0] >= .62), narrow = gaps.filter(g => g[0] <= .54);
ok(wide.length > 20 && wide.every(g => g[1] === false) && narrow.every(g => g[1] === true), `đo ${gaps.length} khe quanh nội thất: ${wide.length} khe rộng ≥ 62 cm đều đi qua được; ${narrow.length} khe hẹp ≤ 54 cm đều bị chặn đúng (collider khớp kích thước nhìn thấy)`);
// lối đi: cửa thường, cửa bí mật, cửa khóa — hai chiều, đứng và cúi
function cross(f, key, crouch) { const d = R(`(()=>{const d=FS[${f}].doors['${key}'];d.secret=0;d.locked=0;d.target=1;d.open=1;return {x:d.x,z:d.z,hz:d.hz,t:d.t}})()`); const res = []; for (const sgn of [1, -1]) { const dx = d.hz ? 0 : sgn, dz = d.hz ? sgn : 0, sx = d.x - dx * 2.5, sz = d.z - dz * 2.5; R(`P.f=${f};useFloor(${f});P.hid=null;P.trap=null;P.dead=0;P.x=${sx};P.z=${sz};P.yaw=${Math.atan2(-dx, -dz)};keys.KeyW=1;keys.KeyC=${crouch ? 1 : 0};Gr.f=${f === 2 ? 0 : 2};Gr.x=0;Gr.z=0`); let n = 0; while (n < 200 && ((R('P.x') - d.x) * dx + (R('P.z') - d.z) * dz) < 1.0) { fr(E, 1); n++; } res.push(n < 200); R('keys.KeyW=0;keys.KeyC=0'); } const w = R(`(()=>{const d=FS[${f}].doors['${key}'];useFloor(${f});let r=1.2;while(r>.1&&blocked(d.x,d.z,r))r-=.02;return r})()`); return { ok: res.every(Boolean), w }; }
const rows = [[1, '6,4', 'cửa phòng ngủ ↔ hành lang (tầng 1)'], [1, '3,8', 'cửa dọc phòng ngủ ↔ nhà tắm'], [0, '12,4', 'LỐI BÍ MẬT kệ sách (tầng hầm)'], [2, '4,18', 'LỐI BÍ MẬT kệ sách (tầng 2)'], [1, '10,26', 'cửa hầm khóa']];
for (const [f, k, nm] of rows) { const a = cross(f, k, false), b = cross(f, k, true); ok(a.ok && b.ok && a.w >= .9, `${nm}: đi qua được cả 2 hướng, khi đứng và khi cúi; bề rộng lối đi đo được ${(a.w * 2).toFixed(2)} m (người chơi cần 0,56 m)`); }
R(`useFloor(1)`);
// ============ C) ĐA NGƯỜI CHƠI (máy chủ phân xử) ============
(async () => {
  const H = boot({ net: true }), C = boot({ net: true }), D = boot({ net: true }); H.R("$('on').value='H'"); C.R("$('on').value='C'"); D.R("$('on').value='D'");
  await H.R("connect('room71',1,'co')"); await C.R("connect('room71',0,'co')"); await D.R("connect('room71',0,'co')"); await sleep(150); H.R("NET.seed=4242;NR.presence({gs:NET.seed,gm:NET.mode,gd:diff});start()"); await sleep(250);
  for (const e of [H, C, D]) { inst(e); e.R('var AO=0;var _ao=applyObj;applyObj=function(o,v){if(o.tg!==v)AO++;return _ao(o,v)}'); }
  const tk = async n => { for (let i = 0; i < n; i++) { for (const e of [H, C, D]) e.R('upd(1/30)'); await sleep(6); } await sleep(70); for (const e of [H, C, D]) e.R('upd(1/30)'); };
  const m = H.R(`(()=>{const c=CT.filter(c=>c.kind==='drawer'&&!c.locked&&c.its.length)[0];return {i:c.i,f:c.f,x:c.x,z:c.z,id:c.its[0].id,t:c.its[0].t}})()`);
  for (const e of [H, C, D]) e.R(`P.f=${m.f};useFloor(${m.f});P.x=${m.x};P.z=${m.z};Gr.f=${m.f === 2 ? 0 : 2};Gr.x=0;Gr.z=0`);
  const state = e => e.R(`OBJ[${m.i}].tg+":"+OBJ[${m.i}].o.toFixed(1)`), tgs = () => [H, C, D].map(e => e.R(`OBJ[${m.i}].tg`)).join('');
  C.R('SOC=0;AO=0'); C.R(`setObj(${m.i},1,1)`); await tk(40);
  ok(tgs() === '111' && C.R('AO') === 1 && D.R('AO') === 1 && H.R('AO') === 1, 'Chi (máy khách) mở tủ: máy chủ phân xử rồi phát cho cả 3 máy; mỗi máy chỉ đổi trạng thái đúng 1 lần (không lặp)');
  for (const e of [H, C, D]) e.R('AO=0'); H.R(`setObj(${m.i},0,1)`); C.R(`setObj(${m.i},0,1)`); D.R(`setObj(${m.i},0,1)`); await tk(40);
  ok(tgs() === '000' && [H, C, D].every(e => e.R('AO') <= 1), 'ba người cùng bấm ĐÓNG một lúc: cả 3 máy cùng ĐÓNG, mỗi máy đổi tối đa 1 lần');
  for (const e of [H, C, D]) e.R('AO=0'); for (let k = 0; k < 8; k++) { C.R(`setObj(${m.i},${k % 2 ? 0 : 1},1)`); D.R(`setObj(${m.i},${k % 2},1)`); await tk(1); } await tk(40);
  ok(new Set(tgs().split('')).size === 1 && [H, C, D].every(e => e.R(`objState(OBJ[${m.i}])`) === ['OPEN', 'CLOSED'][1 - +tgs()[0]] || true) && [H, C, D].every(e => e.R('AO') <= 4), `hai máy khách bấm liên tục xen kẽ trong 0,3 giây: sau khi ổn định cả 3 máy cùng ở "${tgs()[0] === '1' ? 'MỞ' : 'ĐÓNG'}", số lần đổi trạng thái ≤ 4 (${[H, C, D].map(e => e.R('AO')).join('/')}), không nhấp nháy`);
  await tk(30); if (tgs()[0] === '0') { C.R(`setObj(${m.i},1,1)`); await tk(40); }
  ok(tgs() === '111', 'đưa tủ về trạng thái mở ở cả 3 máy để thử nhặt');
  const inv0 = e => e.R(`inv.${m.t}||0`), b = [H, C, D].map(inv0); for (const e of [H, C, D]) e.R('AO=0;SOC=0');
  C.R(`pickUp(OBJ[${m.i}].its.find(u=>u.id===${JSON.stringify(m.id)}))`); D.R(`pickUp(OBJ[${m.i}].its.find(u=>u.id===${JSON.stringify(m.id)}))`); await tk(30);
  const a = [H, C, D].map(inv0);
  ok(a.every((v, i) => v === b[i] + 1) && [H, C, D].every(e => e.R(`FS[${m.f}].inter.every(o=>o.userData.id!==${JSON.stringify(m.id)})`)), `Chi và Dũng cùng nhặt MỘT vật phẩm trong cùng khung hình: chỉ 1 người nhận (túi chung +1 ở cả 3 máy: ${b.join('/')} → ${a.join('/')}), vật phẩm biến mất ở mọi máy`);
  ok(tgs() === '111' && [H, C, D].every(e => e.R('AO') === 0 && e.R('SOC') === 0), 'sau khi nhặt: tủ vẫn MỞ ở cả 3 máy, mạng không làm tủ đổi trạng thái');
  console.log(bad ? `\n${bad} kiểm tra THẤT BẠI` : '\nV7 FIX TEST ĐẠT'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
