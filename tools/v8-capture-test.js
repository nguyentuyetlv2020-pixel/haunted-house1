// V8: cảnh quái vật bắt người — mô hình hàm/răng, các pha animation 3D, camera/tối dần, hạ gục và ĐỒNG BỘ CẢ PHÒNG qua server.
// Chạy nguyên script game (THREE dạng bộ ghi có phép biến đổi cây xương thật) + server.js + shim; 2, 4 và 8 người chơi.
const { mkEnv } = require('./env.js');
let bad = 0; const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) { bad++; process.exitCode = 1; } };
const sleep = ms => new Promise(r => setTimeout(r, ms));
// ============ A) MÔ HÌNH & RIG HÀM ============
const A = mkEnv({ rec: true }); A.R('lose=function(){};start()');
const g = A.R('(()=>{const C=mkChar("granny");return {rows:C.teeth.rows,n:C.teeth.n,upL:C.teeth.u.parent===C.lips,lowL:C.teeth.l.parent===C.B.jaw,jawParent:C.B.jaw.parent===C.B.head,lie:!!C.lie&&C.B.hips.parent===C.lie}})()');
ok(g.rows === 3 && g.n >= 48 && g.upL && g.lowL && g.jawParent && g.lie, `hàm dưới là khớp riêng gắn vào đầu; ${g.n} răng nhọn xếp ${g.rows} lớp, răng trên gắn vào môi, răng dưới gắn vào hàm dưới`);
const mouth = A.R(`(()=>{const C=Gr;C.bkT=999;C.blk=0;let t=0;const seq=[['cap_grab',.45],['cap_hold',1.3],['cap_end',.8]],out=[];for(const [an,d] of seq){for(let i=0;i<d*60;i++){t+=1/60;charTick(C,1/60,t,{an,v:0,aim:0,chat:an==='cap_hold'});if(i===Math.floor(d*60)-1)out.push({an,jaw:C.B.jaw.rotation.x,slide:C.B.jaw.position.z-C.jz0,drop:C.jy0-C.B.jaw.position.y,mi:C.mIn.scale.y,brow:C.B.brL.rotation.z,lid:C.B.lidL.rotation.x,head:C.B.head.rotation.x,sh:C.B.shL.rotation.x,el:C.B.elL.rotation.x})}}return out})()`);
const [grab, hold, end] = mouth;
ok(hold.jaw > .8 && hold.slide > .04 && hold.drop > .02 && hold.mi > 2.5, `giai đoạn giữ: hàm dưới há ${hold.jaw.toFixed(2)} rad, trượt ra trước ${(hold.slide * 100).toFixed(0)} cm và tụt xuống ${(hold.drop * 100).toFixed(0)} cm (hàm "tháo khớp"), khoang miệng giãn ×${hold.mi.toFixed(1)}`);
ok(hold.brow < -.4 && hold.lid < -.8 && hold.sh < -1.8 && hold.el > -.5, `mặt đổi biểu cảm: lông mày cau (${hold.brow.toFixed(2)}), mắt mở trừng; hai tay giơ lên giữ (vai ${hold.sh.toFixed(2)} rad, khuỷu co)`);
ok(grab.sh < -1.3 && end.jaw < hold.jaw && end.head < hold.head + .2, `có hoạt ảnh vồ (tay duỗi ${grab.sh.toFixed(2)} rad) và hoạt ảnh kết thúc riêng (hàm khép lại ${hold.jaw.toFixed(2)} → ${end.jaw.toFixed(2)}, ngửa đầu gầm)`);
// ============ B) MỘT NGƯỜI CHƠI: toàn bộ pha ============
const S = mkEnv({ rec: true }); S.R('lose=function(){};start();var SF=[];var _s=sfx;sfx=function(k,x,z){SF.push(k);_s(k,x,z)};var ENDED=0;var _e=endGame;endGame=function(w){ENDED++;_e(w)}');
S.R('lose=function(){if(P.dead||P.out||CAPA)return;capBegin(NET?MYP:"me")}'); S.R('Gr.f=1;Gr.x=P.x+3;Gr.z=P.z;Gr.s="chase";Gr.last=[P.x,P.z];Gr.lf=1');
const tl = []; let maxShx = 0, maxShz = 0, maxCdy = 0, dkAtHoldEnd = 0, started = null, frames = 0;
for (let i = 0; i < 600; i++) { S.R('upd(1/30)'); frames++; const c = S.R('CAPA?{ph:CAPA.ph,t:CAPA.t}:null'); if (c) { if (started === null) started = i; if (!tl.length || tl[tl.length - 1][0] !== c.ph) tl.push([c.ph, +c.t.toFixed(2)]); maxShx = Math.max(maxShx, Math.abs(S.R('P.shx')), Math.abs(S.R('P.shy'))); maxShz = Math.max(maxShz, Math.abs(S.R('P.shz'))); maxCdy = Math.max(maxCdy, S.R('P.cdy')); if (c.t < 2.6 && c.t > 2.55) dkAtHoldEnd = S.R('DK'); } else if (started !== null && S.R('ENDED') > 0) break; }
ok(tl.map(x => x[0]).join('>') === 'grab>lift>hold>drop>end' && tl[1][1] <= .5 && tl[2][1] <= 1.4 && tl[3][1] <= 2.7 && tl[4][1] <= 3.2, `kịch bản bắt người: ${tl.map(x => x[0] + '@' + x[1] + 's').join(' → ')}`);
ok(maxShx <= .031 && maxShz <= .02, `rung camera có giới hạn: lệch tối đa ${maxShx.toFixed(3)} rad (≤ 0,031), nghiêng ${maxShz.toFixed(3)} rad`);
ok(maxCdy > .35 && dkAtHoldEnd >= .8 && S.R('DK') === 1, `camera người bị bắt được nâng lên ${maxCdy.toFixed(2)} m, màn hình tối dần: ${dkAtHoldEnd.toFixed(2)} lúc cuối giai đoạn giữ → ${S.R('DK')} khi hạ gục`);
ok(S.R('SF.filter(s=>s==="roar").length') === 1 && S.R('SF.filter(s=>s==="growl").length') >= 2 && S.R('SF.filter(s=>s==="thud").length') === 1, 'âm thanh riêng khi bị bắt: 1 tiếng gầm lúc vồ, tiếng gầm trầm khi giữ và khi kết thúc, 1 tiếng đổ xuống — không lặp');
ok(S.R('ENDED') === 1 && S.R('CAPA') === null && S.R('P.capme') === 0, `chơi đơn: sau ${(frames / 30).toFixed(1)} giây cảnh bắt kết thúc đúng 1 lần → màn hình thua cuộc (không tắt đột ngột)`);
// ============ C) NHIỀU NGƯỜI CHƠI ============
async function room(N, name) {
  const envs = []; for (let i = 0; i < N; i++) { const e = mkEnv({ rec: true, net: true }); e.R('lose=function(){}'); e.R(`$('on').value='P${i}'`); envs.push(e); }
  await envs[0].R(`connect('${name}',1,'co')`); for (let i = 1; i < N; i++) await envs[i].R(`connect('${name}',0,'co')`); await sleep(150 + N * 15);
  envs[0].R("NET.seed=8888;NR.presence({gs:NET.seed,gm:NET.mode,gd:diff});start()"); await sleep(300 + N * 30);
  for (const e of envs) e.R('var SF=[]; var _s=sfx; sfx=function(k,x,z){SF.push(k);_s(k,x,z)}');
  const tk = async (n, skip) => { for (let i = 0; i < n; i++) { envs.forEach((e, k) => { if (!skip || !skip.includes(k)) e.R('upd(1/30)'); }); await sleep(3); } await sleep(60); envs.forEach((e, k) => { if (!skip || !skip.includes(k)) e.R('upd(1/30)'); }); };
  return { envs, tk, H: envs[0] };
}
async function scenario(N) {
  const { envs, tk, H } = await room(N, 'cap' + N); await tk(20);
  const victim = envs[1].R('MYP'); envs.forEach((e, k) => e.R(`P.x=${7 + k * .3};P.z=35;Gr.x=0;Gr.z=0`));
  H.R(`var VR=RP['${victim}']`); const rv = H.R('({x:VR.x,z:VR.z,f:VR.f})'); H.R('Gr.f=' + rv.f + ';Gr.x=' + (rv.x + 3) + ';Gr.z=' + rv.z + ';Gr.s="patrol"'); await tk(15);
  H.R(`capBegin('${victim}')`); await tk(4);
  const ids = envs.map(e => e.R('CAPA&&CAPA.id')), vs = envs.map(e => e.R('CAPA&&CAPA.v'));
  ok(ids.every(x => x && x === ids[0]) && vs.every(x => x === victim), `${N} người: server xác nhận và phát cho cả ${N} máy — cùng mã sự kiện "${ids[0]}", cùng nạn nhân, cùng quái vật (ID người chơi + vị trí + hướng)`);
  H.R('NR.cap(wire(CAPA))'); H.R("ev({t:'cap',c:wire(CAPA)})"); await tk(2); await tk(60);
  const mid = envs.map((e, k) => k === 1 ? null : e.R(`(()=>{const r=RP['${victim}'];const C=r&&r.C;return C?{x:C.g.position.x,y:C.g.position.y,z:C.g.position.z,an:C.ak,ph:CAPA&&CAPA.ph,jaw:Gr.B.jaw.rotation.x,vis:C.g.visible}:null})()`)).filter(Boolean);
  const maxD = Math.max(...mid.map(a => Math.hypot(a.x - mid[0].x, a.y - mid[0].y, a.z - mid[0].z)));
  ok(mid.length === N - 1 && mid.every(a => a.an === 'grabbed' && a.ph === 'hold' && a.jaw > .75 && a.vis), `giữa cảnh bắt (giây thứ 2): ${N - 1} máy quan sát cùng thấy nạn nhân bị nâng ở tư thế vùng vẫy và hàm quái vật há rộng; vị trí nạn nhân lệch giữa các máy tối đa ${(maxD * 100).toFixed(1)} cm`);
  ok(envs[1].R('P.dead') > 0 && envs[1].R('P.capme') === 1 && envs[1].R('DK') > .3, 'người bị bắt thấy cảnh theo góc nhìn của mình (camera nâng lên, màn hình tối dần), đồng đội thấy từ góc nhìn của họ');
  if (N === 4) { await tk(40, [2]); await tk(6); const t0 = H.R('CAPA&&CAPA.t'), t2 = envs[2].R('CAPA&&CAPA.t'); ok(t0 !== null && t2 !== null && Math.abs(t0 - t2) < .4, `mạng chậm: máy số 3 bị treo ~1,3 giây rồi tự đồng bộ lại đúng pha của chủ phòng (lệch ${(Math.abs((t0 || 0) - (t2 || 0)) * 1000).toFixed(0)} ms)`); }
  for (let i = 0; i < 200 && H.R('CAPA') !== null; i++) await tk(1);
  const endRoar = envs.map(e => e.R('SF.filter(s=>s==="roar").length')), endSeen = envs.map(e => e.R('CAPSEEN.size')); await tk(15);
  const fin = envs.map((e, k) => k === 1 ? null : e.R(`(()=>{const r=RP['${victim}'];const C=r&&r.C;return C?{x:C.g.position.x,y:C.g.position.y,z:C.g.position.z,lie:C.lie.rotation.x,vis:C.g.visible,an:C.ak,dead:r.dead,capv:r.capv,capa:CAPA}:null})()`)).filter(Boolean);
  const maxF = Math.max(...fin.map(a => Math.hypot(a.x - fin[0].x, a.y - fin[0].y, a.z - fin[0].z)));
  ok(fin.every(a => a.capa === null && a.vis && a.dead && !a.capv && Math.abs(a.lie + Math.PI / 2) < .05 && a.an === 'down' && a.y > .1 && a.y < .35) && maxF < .05, `sau cảnh bắt: cả ${N - 1} máy cùng thấy nhân vật nằm bất động tại cùng vị trí (lệch ${(maxF * 100).toFixed(1)} cm), không xuyên sàn (y=${fin[0].y.toFixed(2)}), không bay lên, quái vật quay lại tuần tra`);
  ok(endRoar.every(n => n === 1) && endSeen.every(n => n === 1) && H.R('Gr.s') === 'patrol', 'không phát animation trùng: mỗi máy có đúng 1 tiếng gầm và 1 sự kiện dù đã gửi lặp hai lần (server + kênh sự kiện loại bản trùng)');
  return { envs, tk, H, victim };
}
(async () => {
  for (const N of [2, 4, 8]) { const r = await scenario(N);
    if (N === 2) { const late = mkEnv({ rec: true, net: true }); late.R('lose=function(){}'); late.R("$('on').value='Late'"); await late.R("connect('cap2',0,'co')"); await sleep(300); for (let i = 0; i < 10; i++) { late.R('upd(1/30)'); await sleep(4); }
      const lv = late.R(`(()=>{const r=RP['${r.victim}'];return r?{x:r.down&&r.down.x,z:r.down&&r.down.z,dead:r.dead}:null})()`), ref = r.H.R(`({x:RP['${r.victim}'].down.x,z:RP['${r.victim}'].down.z})`);
      ok(lv && lv.dead && Math.abs(lv.x - ref.x) < .02 && Math.abs(lv.z - ref.z) < .02 && late.R('started'), 'người vào giữa trận (sau khi cảnh bắt đã xong): nhận trạng thái thế giới từ server — thấy nhân vật bị hạ gục nằm đúng vị trí'); }
    if (N === 4) { const { envs, tk, H } = await room(4, 'cap4b'); await tk(15); const v = envs[1].R('MYP'); H.R(`var VR2=RP['${v}'];Gr.f=VR2.f;Gr.x=VR2.x+3;Gr.z=VR2.z`); H.R(`capBegin('${v}')`); await tk(50); envs[1].R('NR.leave()'); let err = null; try { await tk(120, [1]); } catch (e) { err = e; }
      ok(!err && [0, 2, 3].every(k => envs[k].R('CAPA') === null) && H.R('Gr.s') === 'patrol', 'người bị bắt mất kết nối giữa cảnh: cảnh kết thúc gọn ở các máy còn lại, không lỗi, quái vật quay lại tuần tra'); } }
  console.log(bad ? `\n${bad} kiểm tra THẤT BẠI` : '\nV8 CAPTURE TEST ĐẠT'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
