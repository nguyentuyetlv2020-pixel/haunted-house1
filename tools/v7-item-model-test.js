// V7: kiểm thử MODEL 3D vật phẩm và nội thất — chạy trực tiếp bộ dựng mesh trong public/index.html (không dùng ảnh).
const fs = require('fs'), vm = require('vm'), path = require('path');
const html = fs.readFileSync(path.join(__dirname, '../public/index.html'), 'utf8');
const kit = html.slice(html.indexOf('/*KIT*/'), html.indexOf('/*ENDKIT*/'));
let bad = 0; const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) { bad++; process.exitCode = 1; } };
const ctx = vm.createContext({ Math, console }); vm.runInContext(kit.replace(/\bconst /g, 'var '), ctx);
const run = e => vm.runInContext(e, ctx);
function bbox(data) { let mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9], tris = 0, verts = 0, nan = 0; data.forEach(d => { for (let k = 0; k < d.p.length; k += 3) for (let a = 0; a < 3; a++) { const v = d.p[k + a]; if (!Number.isFinite(v)) nan++; mn[a] = Math.min(mn[a], v); mx[a] = Math.max(mx[a], v); } tris += d.i.length / 3; verts += d.p.length / 3; nan += d.n.filter(v => !Number.isFinite(v)).length; }); return { mn, mx, size: mx.map((v, i) => v - mn[i]), tris, verts, nan }; }
function winding(data) { let good = 0, tot = 0, unit = true; data.forEach(d => { for (let k = 0; k < d.i.length; k += 3) { const [a, b, c] = [d.i[k], d.i[k + 1], d.i[k + 2]], P = i => [d.p[i * 3], d.p[i * 3 + 1], d.p[i * 3 + 2]], N = i => [d.n[i * 3], d.n[i * 3 + 1], d.n[i * 3 + 2]], pa = P(a), pb = P(b), pc = P(c), u = pb.map((v, i) => v - pa[i]), w = pc.map((v, i) => v - pa[i]), cr = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...cr); if (l < 1e-9) continue; const n = [0, 1, 2].map(i => N(a)[i] + N(b)[i] + N(c)[i]); tot++; if (cr[0] * n[0] + cr[1] * n[1] + cr[2] * n[2] > 0) good++; } for (let k = 0; k < d.n.length; k += 3) if (Math.abs(Math.hypot(d.n[k], d.n[k + 1], d.n[k + 2]) - 1) > 1e-3) unit = false; }); return { frac: good / Math.max(tot, 1), unit }; }
const itemInfo = {}; for (const k of run('ITK')) { const d = run(`itemData('${k}',1)`); itemInfo[k] = { d, ...bbox(d), ...winding(d), mats: d.filter(x => x.i.length).length, parts: run(`IT['${k}'].parts().length`) }; }
// ---- 1) mesh thật
const kinds = Object.keys(itemInfo);
ok(!/Sprite|TextureLoader|ImageLoader|CanvasTexture|PlaneGeometry|<img|Image\(|billboard|\bmap\s*:/i.test(kit), 'bộ dựng vật phẩm/nội thất không dùng ảnh, sprite, billboard hay texture ảnh — chỉ đỉnh/chỉ số do mã tạo ra');
ok(kinds.length >= 9 && kinds.every(k => itemInfo[k].verts > 50 && itemInfo[k].tris > 90 && itemInfo[k].nan === 0 && /"[cst]"/.test(JSON.stringify(run(`IT['${k}'].parts().map(p=>p[0])`)))), `${kinds.length} loại vật phẩm, mỗi loại là mesh 3D thật (${kinds.map(k => k + ':' + itemInfo[k].tris + ' tam giác').join(', ')})`);
ok(kinds.every(k => itemInfo[k].frac > .98 && itemInfo[k].unit), 'mọi mặt tam giác quay ra ngoài đúng chiều (≥98%) và pháp tuyến chuẩn hóa — mô hình không bị lộn mặt khi xoay mọi góc');
ok(kinds.every(k => itemInfo[k].size[1] > .015 && itemInfo[k].size[0] > .04 && itemInfo[k].size.every(v => v < .45) && itemInfo[k].parts >= 4), 'kích thước từng vật phẩm hợp lý (4–45 cm) và gồm ≥ 4 chi tiết riêng, không phải một khối hộp');
// ---- 2) khác biệt hình dáng/màu/chất liệu
const sig = k => { const d = itemInfo[k]; const col = {}; d.d.forEach(g => { for (let i = 0; i < g.c.length; i += 3) { const key = [g.c[i], g.c[i + 1], g.c[i + 2]].map(v => v.toFixed(2)).join(','); col[key] = (col[key] || 0) + 1; } }); return JSON.stringify([d.size.map(v => +v.toFixed(2)), d.tris, Object.keys(col).sort().slice(0, 6)]); };
const sigs = kinds.map(sig); ok(new Set(sigs).size === kinds.length, 'mỗi vật phẩm có hình dáng, kích thước và bảng màu riêng (không dùng chung một hình)');
ok(itemInfo.brass.d[1].i.length > 0 && itemInfo.gate.d[1].i.length > 0 && itemInfo.silver.d[1].i.length > 0 && itemInfo.bottle.d[2].i.length > 0 && itemInfo.fuse.d[2].i.length > 0 && itemInfo.bat.d[1].i.length > 0 && itemInfo.bat.d[0].i.length > 0, 'chất liệu đúng loại: chìa khóa bằng kim loại, chai/cầu chì bằng thủy tinh trong suốt, pin có thân nhựa + đầu kim loại');
const cmp = (a, b) => itemInfo[a].size[0] < itemInfo[b].size[0]; ok(cmp('silver', 'gate') && cmp('brass', 'gate'), 'chìa khóa cổng to hơn chìa khóa đồng/bạc (nhận biết được bằng mắt)');
// ---- 3) tay cầm
const hold = run('ITH'); ok(kinds.every(k => hold[k] && hold[k][0].every(Number.isFinite)), 'mỗi vật phẩm có tư thế cầm trên tay (vị trí/góc xoay)');
// ---- 4) nội thất
const fu = {}; for (const k of Object.keys(run('FU'))) { const o = run(`FU['${k}']()`), d = run(`mold(FU['${k}']().s,1)`), b = bbox(d); fu[k] = { o, d, ...b, ...winding(d) }; }
const fk = Object.keys(fu);
ok(fk.length >= 22, `${fk.length} loại nội thất khác nhau: ${fk.join(', ')}`);
ok(fk.every(k => fu[k].nan === 0 && fu[k].tris > 50 && fu[k].frac > .98), 'mọi nội thất là mesh hợp lệ, mặt quay ra ngoài đúng chiều');
ok(fk.every(k => fu[k].size[0] <= 2.0 && fu[k].size[2] <= 2.0 && fu[k].mn[1] > -.05), 'nội thất nằm gọn trong ô 2×2 m và không chìm dưới sàn');
ok(new Set(fk.map(k => JSON.stringify([fu[k].size.map(v => +v.toFixed(1)), fu[k].tris]))).size >= fk.length - 2, 'các loại nội thất có hình dáng khác nhau');
ok(['dresser', 'desk', 'counter', 'sideboard', 'chest', 'wardrobe'].every(k => fu[k].o.dr || fu[k].o.cb || fu[k].o.ch || fu[k].o.wd), 'tủ/ngăn kéo/rương/tủ quần áo có bộ phận mở được (ngăn trượt, cánh cửa, nắp)');
// ngăn kéo: khay chứa nằm trong thân khi đóng, đồ vật đặt trong khay không lệch ra ngoài
for (const k of ['dresser', 'desk']) { const o = fu[k].o.dr, tray = bbox(run(`mold(${JSON.stringify(o.parts)},1)`)), bodyB = fu[k]; const inside = o.slots.every(s => { const x = o.pos[0] + s[0], z = o.pos[2] + s[2]; return Math.abs(x) < bodyB.size[0] / 2 && Math.abs(z) < bodyB.size[2] / 2; }); ok(inside && tray.size[2] > .4 && o.out[2] > .3, `${k}: ngăn kéo trượt ra ${o.out[2]} m, đồ trong ngăn nằm trong thân tủ khi đóng`); }
// ---- 5) chi phí
const tot = [...kinds.map(k => itemInfo[k].tris), ...fk.map(k => fu[k].tris)]; ok(Math.max(...kinds.map(k => itemInfo[k].tris)) < 700 && Math.max(...fk.map(k => fu[k].tris)) < 3200, `ngân sách đa giác: vật phẩm ≤ ${Math.max(...kinds.map(k => itemInfo[k].tris))} tam giác, nội thất ≤ ${Math.max(...fk.map(k => fu[k].tris))} tam giác`);
const lo = run(`mold(IT.bottle.parts(),.5)`), hiq = run(`mold(IT.bottle.parts(),1)`); ok(bbox(lo).tris < bbox(hiq).tris, `đồ họa thấp giảm đa giác (chai: ${bbox(hiq).tris} → ${bbox(lo).tris} tam giác)`);
const merged = run(`mold([].concat(...[0,1,2,3,4,5].map(i=>PLACE(FU.crate().s,i*2,0,0,i*.3))),1)`); ok(merged.reduce((a, d) => a + (d.i.length ? 1 : 0), 0) <= 3, 'nhiều món nội thất gộp thành tối đa 3 draw call (theo chất liệu) thay vì mỗi chi tiết một draw call');
// ---------- 6) vật phẩm trong thế giới thật (chạy nguyên game với bộ ghi THREE) ----------
const { mkEnv } = require('./env.js');
function stat(q) { const e = mkEnv({ rec: true }); e.R(`qi=${q}`); e.R('lose=function(){};start()'); let calls = 0, tris = 0, meshes = 0; (function w(o) { if (o.isMesh) { meshes++; if (o.visible !== false && !(o.material && o.material.o && o.material.o.visible === false)) { calls++; tris += o.isInst ? ((o.geometry && o.geometry.tris) || 12) * 0 + 12 * (o.count || 1) : (o.geometry && o.geometry.tris) || 0; } } o.children.forEach(w); })(e.R('scene')); return { e, calls, tris, meshes }; }
const lowS = stat(0), highS = stat(3), E = highS.e, R7 = E.R;
const FLs = R7('FL'), FMm = R7('FM');
const its = R7('FS.flatMap(q=>q.inter).filter(o=>o.userData.k==="i").map(o=>({id:o.userData.id,t:o.userData.t,f:o.userData.f,off:o.userData.off,ct:!!o.userData.ct,spin:ITM.includes(o.userData),x:o.userData.m.position.x,y:o.userData.m.position.y,z:o.userData.m.position.z,py:o.userData.m.parent&&o.userData.m.parent.position.y,lift:itemLift(o.userData.t)}))');
const floorIt = its.filter(i => i.spin), topIt = its.filter(i => !i.spin && !i.ct), contIt = its.filter(i => i.ct);
ok(its.length === 19 && floorIt.length + topIt.length + contIt.length === 19, `19 vật phẩm: ${floorIt.length} trên sàn, ${topIt.length} trên bàn/mặt tủ, ${contIt.length} trong tủ/ngăn kéo/rương`);
ok(floorIt.every(i => '.'.includes(FLs[i.f][Math.floor(i.z / 2)][Math.floor(i.x / 2)]) && i.y >= i.lift - 1e-6 && i.y < .3), 'vật phẩm trên sàn: nằm trên ô sàn trống (không trong tường/đồ nội thất), chạm sàn, không chìm xuống dưới sàn');
ok(topIt.every(i => FMm[i.f + ',' + Math.floor(i.z / 2) + ',' + Math.floor(i.x / 2)] && i.y > .7 && i.y < 1.2), `vật phẩm trên bàn/bệ: đặt đúng trên mặt của món nội thất (cao 0,7–1,2 m): ${topIt.map(i => FMm[i.f + ',' + Math.floor(i.z / 2) + ',' + Math.floor(i.x / 2)]).join(', ') || 'không có trong lần dựng này'}`);
ok(contIt.every(i => i.off && Math.abs(i.x) < 1 && Math.abs(i.z) < .7 && i.y > -.2 && i.y < 1.2), 'vật phẩm trong tủ/ngăn kéo/rương: nằm trong thân đồ nội thất (tọa độ cục bộ hợp lệ), tắt chọn khi đóng');
const heldOK = R7('ITK.every(k=>{SEL=null;inv=newInv();inv[k]=1;SEL=k;HELD=null;setHeld(k);return !!VM.held&&VM.held.parent===VM.R&&VM.held.children.length>=1&&[VM.held.position.x,VM.held.position.y,VM.held.position.z].every(Number.isFinite)})');
ok(heldOK, 'cầm trên tay (góc nhìn thứ nhất): cả 9 loại vật phẩm gắn vào bàn tay phải đúng vị trí');
const avOK = R7(`(()=>{const C=mkChar('human',.3);return ITK.every(k=>{setCharHeld(C,k);return !!C.hg&&C.hg.parent===C.B.wrR&&C.hg.children.length>=1})})()`); ok(avOK, 'cầm trên tay (góc nhìn thứ ba): avatar người chơi khác cầm đúng mô hình trong bàn tay phải');
R7('inv=newInv();SEL=null;P.f=1;useFloor(1);spawn("bat",P.x+1,P.z,1,{id:"fx1",spin:true})'); const hx = R7('FS[1].inter.find(o=>o.userData.id==="fx1").userData'); E.ctx.hx = hx; R7('var __t=null;look=function(){return hx};act()'); const fxStart = R7('FX.length'); for (let i = 0; i < 12; i++) R7('upd(1/30)'); ok(fxStart === 1 && R7('FX.length') === 0 && R7('inv.bat') === 1, 'hiệu ứng nhặt: vật phẩm bay về phía tay trong 0,25 giây rồi biến mất, túi đồ được cập nhật');
console.log(`   (số liệu: đồ họa thấp ${lowS.calls} draw call / ${lowS.tris} tam giác; cao ${highS.calls} draw call / ${highS.tris} tam giác; ${highS.meshes} mesh gồm cả vùng chọn vô hình)`);
ok(lowS.calls < highS.calls && lowS.tris < highS.tris && highS.calls < 520 && lowS.calls < 450, `hiệu năng: đồ họa Very Low ít draw call/đa giác hơn High (${lowS.calls} < ${highS.calls}); toàn ngôi nhà 3 tầng dưới 520 draw call (nội thất gộp theo tầng)`);
console.log(bad ? `\n${bad} kiểm tra THẤT BẠI` : '\nV7 ITEM MODEL TEST ĐẠT'); process.exit(bad ? 1 : 0);
