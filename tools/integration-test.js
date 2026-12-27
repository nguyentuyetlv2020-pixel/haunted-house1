// Tích hợp: server.js (ws được giả lập trong bộ nhớ) + public/room-shim.js + các hàm mạng THẬT trong public/index.html
// (connect, onPeers, onEv, chat, độ khó, bẫy/giải cứu) chạy trên 4 "người chơi" ảo. Không dùng mạng/trình duyệt thật.
const fs = require('fs'), vm = require('vm'), path = require('path'), Module = require('module'), E = require('events');
const html = fs.readFileSync(path.join(__dirname, '../public/index.html'), 'utf8'), shim = fs.readFileSync(path.join(__dirname, '../public/room-shim.js'), 'utf8');
class MockWSS extends E { constructor() { super(); this.clients = new Set(); global.__wss = this; } }
const orig = Module._load; Module._load = function (r, ...a) { return r === 'ws' ? { WebSocketServer: MockWSS } : orig.call(this, r, ...a); };
process.env.PORT = 0; require('../server.js'); const wss = global.__wss;
class FakeWS { constructor() { const s = new E(); s.readyState = 1; s.ping = () => {}; this.s = s; this.readyState = 1; s.send = m => setTimeout(() => this.onmessage && this.onmessage({ data: m }), 0); setTimeout(() => { wss.emit('connection', s); this.onopen && this.onopen(); }, 0); } send(m) { this.s.emit('message', m); } close() { this.readyState = 3; this.s.emit('close'); this.onclose && this.onclose(); } }
function fn(name) { const i = html.indexOf('function ' + name + '('); if (i < 0) throw Error('thiếu ' + name); let d = 0, k = html.indexOf('{', i); for (; k < html.length; k++) { if (html[k] === '{') d++; else if (html[k] === '}' && --d === 0) break; } return html.slice(html.slice(i - 6, i) === 'async ' ? i - 6 : i, k + 1); }
function line(p) { const i = html.indexOf(p); if (i < 0) throw Error('thiếu ' + p); return html.slice(i, html.indexOf('\n', i)); }
// rpUpdate (làm mượt vị trí bằng THREE) không chạy ở đây; thay bằng việc đặt thẳng vị trí đích
const sync = p => p.run("Object.values(RP).forEach(r=>{if(r.tx!==undefined){r.x=r.tx;r.z=r.tz}})");
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function player(nm) {
  const ctx = vm.createContext({ console, setTimeout, clearTimeout, Math, Date, Object, JSON, Set, WebSocket: FakeWS, location: { protocol: 'http:', host: 'x' }, document: { querySelectorAll: () => [] } }); ctx.window = ctx;
  vm.runInContext(shim, ctx);
  vm.runInContext(`var CAPA=null,DOWNED={},HCAP=null;function capStart(){} function capEndEv(){} function capFinish(){}
var QUEST=['brass','gate','silver','fuse'],T0=0,SEL=null,ITK=['brass','gate','silver','fuse','bat','bottle','lockpick','pliers','tin'],ITM=[],OBJ=[],NET=null,NR=null,RP={},MYP,started=false,startCalls=0,menuCalls=0,diff=1,wards=[],inv={brass:0,gate:0,fuse:0,bat:0,bottle:0},NM={},inter=[],doors={},traps=[],TID=0,TG=null,FG=[{add(){}},{add(){}},{add(){}}],FS=[0,1,2].map(()=>({doors:{},inter:[],wards:[]})),LS=[[0,0,1,0],[0,0,1,1]],SWL=[{m:{material:{color:{setHex(){}}}},li:0,x:0,z:0,f:1}],seen=new Set(),cc=0,says=[],chats=[],sys=[],T0=0,mob=false,nt=0,nc=0,ended=null,E={},AC={resume(){}},scene={add(){},remove(){}},T=2,
Gr={x:0,z:0,f:1,s:'patrol'},P={x:0,z:0,f:1,yaw:0,hid:null,dead:0,out:0,trap:null,ep:0,light:1,bat:50,crouch:0};
var $=id=>E[id]=E[id]||{style:{},classList:{add(){},remove(){},contains(){return false}},firstChild:{style:{}},textContent:'',value:''};
class O{constructor(){this.position={set(){}};this.rotation={x:0,y:0,z:0}}add(){}} var THREE=new Proxy({},{get:()=>O});
function show(){} function aud(){} function say(m){says.push(m)} function nz(){} function tn(){} function invUI(){} function pickFx(){} function oneAnim(){} function sfx(){} function noiseL(){} function endGame(w){ended=w} function lose(){}
function chatAdd(n,t,s){chats.push([n,t,s])} function chatSys(t){sys.push(t)} function start(){started=true;startCalls++} function toMenu(){menuCalls++}`, ctx);
  ['const DF=', 'const DM=', 'const TR=', 'const myName=', 'const ev=d=>', 'const PL=', 'const nearTrapped=', 'const trapSnd='].forEach(p => vm.runInContext(line(p).replace(/^const /, 'var '), ctx));
  ['dInfo', 'selD', 'connect', 'onPeers', 'onEv', 'chatIn', 'chatSend', 'okTrap', 'addTrap', 'spring', 'trapMe', 'trapStep', 'trapPress', 'freeMe', 'assist', 'trapEv', 'netTick', 'setSw', 'rmItem', 'openDoor', 'noise', 'takeItem', 'objState', 'applyObj'].forEach(n => vm.runInContext(fn(n), ctx));
  vm.runInContext(`$('on').value=${JSON.stringify(nm)}`, ctx);
  return { c: ctx, run: e => vm.runInContext(e, ctx), get: e => vm.runInContext(e, ctx) };
}
let bad = 0; const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) { bad++; process.exitCode = 1; } };
(async () => {
  const H = await player('Huy'), C = await player('Chi'), D = await player('Dung'), X = await player('Xa');
  H.run('selD(3,1)'); await H.run("connect('room1',1,'co')"); await sleep(30);
  await C.run("connect('room1',0,'co')"); await D.run("connect('room1',0,'co')"); await X.run("connect('other',1,'co')"); await sleep(120);
  ok(C.get('diff') === 3 && D.get('diff') === 3, 'người vào sau nhận độ khó Nightmare do chủ phòng chọn (qua server)');
  C.run('NR.setCfg(0)'); await sleep(80); ok(H.get('diff') === 3 && C.get('diff') === 3, 'người không phải chủ phòng đổi độ khó: bị server từ chối');
  H.run('selD(0)'); await sleep(80); ok(C.get('diff') === 0 && D.get('diff') === 0, 'chủ phòng đổi độ khó: cả phòng cập nhật'); H.run('selD(3)'); await sleep(80);
  ok(X.get('diff') === 1 && X.get('!!NET.host') === true, 'phòng khác không bị ảnh hưởng');
  D.run("NR.presence({gs:999,gm:'co',gd:0})"); await sleep(80); ok(C.get('startCalls') === 0, 'người không phải chủ phòng giả lệnh bắt đầu: bị bỏ qua');
  D.run('NR.presence({gs:null})');
  H.run("NET.seed=777;NR.presence({gs:NET.seed,gm:NET.mode,gd:diff});started=true;NET.t0=Date.now()-5000"); await sleep(120);
  ok(C.get('startCalls') === 1 && D.get('startCalls') === 1 && C.get('NET.seed') === 777 && D.get('diff') === 3, 'chủ phòng bắt đầu: mọi người chơi khởi động cùng seed và độ khó');
  ok(X.get('startCalls') === 0, 'phòng khác không bị kéo vào ván');
  ['C', 'D'].forEach(k => ({ C, D })[k].run('NET.t0=Date.now()-5000'));
  // chat
  C.run("$('ci').value='xin chào';chatSend()"); await sleep(80);
  ok(H.get('chats').some(m => m[1] === 'xin chào' && m[0] === 'Chi') && D.get('chats').some(m => m[1] === 'xin chào'), 'chat hai chiều trong phòng, đúng tên người gửi');
  ok(C.get("chats.filter(m=>m[1]==='xin chào').length") === 1, 'người gửi không nhận lại tin của mình (không lặp)');
  C.run("NR.emit('ev',{t:'chat',m:'dup',i:'x1'});NR.emit('ev',{t:'chat',m:'dup',i:'x1'})"); await sleep(80); ok(H.get("chats.filter(m=>m[1]==='dup').length") === 1, 'tin trùng id chỉ hiển thị một lần');
  ok(X.get('chats.length') === 0, 'phòng khác không nhận tin chat');
  // bẫy: chủ phòng đặt → mọi máy có bẫy
  H.run("addTrap(++TID,11,17,1);ev({t:'tp',id:TID,x:11,z:17,f:1})"); await sleep(80);
  ok(C.get('traps.length') === 1 && D.get('traps.length') === 1 && C.get('traps[0].id') === H.get('traps[0].id'), 'bẫy do chủ phòng đặt xuất hiện trên mọi máy cùng id');
  C.run('P.x=11.2;P.z=17;netTick(1)'); D.run('P.x=12;P.z=17;netTick(1)'); H.run('P.x=-50;P.z=-50'); await sleep(120);
  sync(H); sync(D); H.run('trapStep(1/30)'); await sleep(100);
  ok(C.get('!!P.trap') && H.get("traps[0].st") === 's' && D.get("traps[0].st") === 's', 'chủ phòng thấy Chi giẫm bẫy → bẫy sập trên mọi máy, Chi bị giữ');
  C.run('trapPress();netTick(1)'); await sleep(120); sync(D);
  ok(D.run('!!nearTrapped()') && D.get('assist()') === 1, 'Dung đứng gần thấy Chi đang kẹt và gửi hỗ trợ'); await sleep(80);
  const want = C.get('TR[diff][0]') + .12; ok(Math.abs(C.get('P.ep') - want) < 1e-6, 'Chi nhận đúng tiến trình hỗ trợ từ Dung (' + C.get('P.ep').toFixed(2) + ' = lần nhấn + 0,12)');
  for (let i = 0; i < 12; i++) C.run('trapPress()'); C.run('trapStep(1/30)'); await sleep(100);
  ok(!C.get('!!P.trap') && H.get('traps[0].st') === 'u' && D.get('traps[0].st') === 'u', 'Chi thoát bẫy: trạng thái "đã dùng" đồng bộ cho cả phòng');
  // V5: công tắc đèn, cửa bí mật, vật phẩm và bẫy theo tầng
  H.run('setSw(0,1,1)'); await sleep(80); ok(C.get('LS[0][3]') === 1 && D.get('LS[0][3]') === 1, 'bật công tắc đèn: trạng thái đèn đồng bộ cho cả phòng');
  for (const p of [H, C, D]) p.run("FS[0].doors['12,4']={x:9,z:25,f:0,open:0,target:0,locked:false,secret:true,t:'X'};FS[1].doors['12,4']={x:9,z:25,f:1,open:0,target:0,locked:false,secret:false,t:'D'}");
  H.run("openDoor(FS[0].doors['12,4'],1,'p')"); await sleep(80);
  ok(C.get("FS[0].doors['12,4'].target") === 1 && C.get("FS[0].doors['12,4'].secret") === 0 && C.get("FS[1].doors['12,4'].target") === 0, 'mở cửa bí mật ở tầng hầm: đồng bộ đúng tầng, lộ bí mật cho mọi người, không ảnh hưởng cửa cùng tọa độ ở tầng 1');
  for (const p of [H, D]) p.run("(()=>{const o={userData:{id:5,t:'bottle',f:2,m:{parent:null},h:null}};o.userData.h=o;FS[2].inter.push(o)})()");
  C.run("NR.emit('ev',{t:'i',id:5,f:2})"); await sleep(80); ok(D.get('FS[2].inter.length') === 0 && D.get('inv.bottle') === 1 && H.get('FS[2].inter.length') === 0, 'nhặt vật phẩm ở tầng 2: biến mất trên mọi máy, túi đồ chung được cập nhật');
  H.run("addTrap(++TID,31,17,2);ev({t:'tp',id:TID,x:31,z:17,f:2})"); await sleep(80); ok(C.get('traps[traps.length-1].f') === 2 && D.get('traps[traps.length-1].f') === 2, 'bẫy đặt ở tầng 2 xuất hiện đúng tầng trên mọi máy');
  C.run('P.x=31.2;P.z=17;P.f=1;netTick(1)'); await sleep(100); sync(H); H.run('P.x=-50;P.z=-50;P.f=1;trapStep(1/30)'); await sleep(60);
  ok(H.get('traps[traps.length-1].st') === 'a', 'người chơi ở tầng 1 đứng đúng vị trí bẫy tầng 2: không bị bẫy');
  C.run('P.f=2;netTick(1)'); await sleep(100); sync(H); H.run('trapStep(1/30)'); await sleep(100);
  ok(H.get('traps[traps.length-1].st') === 's' && C.get('!!P.trap'), 'chuyển lên tầng 2: bẫy sập, người chơi bị giữ (chủ phòng quyết định)');
  C.run('P.trap=null;netTick(1)');
  // rời phòng
  D.run('NR.leave()'); await sleep(100); ok(H.get('sys').some(s => /Dung.*rời phòng/.test(s)), 'thông báo "rời phòng" cho những người còn lại');
  const hid = H.get('MYP'); H.run('NR.leave()'); await sleep(150);
  ok(C.get('NR.host()') === C.get('MYP'), 'chủ phòng thoát: server chuyển quyền chủ phòng cho người còn lại');
  await sleep(1700); ok(C.get('menuCalls') >= 1 && C.get('says').includes('Chủ phòng đã rời'), 'máy khách báo "Chủ phòng đã rời" và thoát về menu');
  console.log(bad ? `\n${bad} kiểm tra THẤT BẠI` : '\nINTEGRATION TEST ĐẠT'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
