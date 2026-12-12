import{o as e}from"./rolldown-runtime-C0FnF6B9.js";import{n as t,t as n}from"./jsx-runtime-CKeovgl0.js";import{B as r,E as i,H as a,V as o,a as s,h as c,m as l,r as u,s as d,t as f,z as p}from"./api-B-lfM0Fp.js";import{t as m}from"./x-CaVwPSu2.js";import{t as h}from"./chevron-up-CDC78rLf.js";import{i as g,n as _}from"./socket-BXaA3Qvk.js";import{l as v,m as y,p as b,u as ee}from"./dressUpAvatar-Drujmc-_.js";import{Bn as x,Cn as S,Ct as C,D as w,E as T,Gn as E,In as D,Ir as O,Sr as k,ft as A,gt as j,ht as M,j as N,vn as P,vr as F}from"./index-BEFJwxSq.js";import{t as te}from"./AiExplainTrigger-CU6ss9S3.js";import{t as I}from"./injectGameConfig-T9xd22zp.js";import{t as L}from"./injectAnswerBridge-DjIAzOrD.js";var R=e(t(),1),z=n();function B(){let e=``;for(let t=0;t<6;t++)e+=`ABCDEFGHJKLMNPQRSTUVWXYZ23456789`[Math.floor(Math.random()*32)];return e}function V({gameId:e,gameName:t,gameCode:n,visible:r,mode:i,onModeSelected:a,onInviteAccepted:s,onGameJoined:c,onClose:l}){let[d,f]=(0,R.useState)(`mode`),[p,h]=(0,R.useState)(``),[_,v]=(0,R.useState)([]),[y,b]=(0,R.useState)(!1),[ee,S]=(0,R.useState)(null),[w,T]=(0,R.useState)(null),[E,A]=(0,R.useState)(n||``),[j,M]=(0,R.useState)(``),[N,P]=(0,R.useState)(``),[te,I]=(0,R.useState)(null),L=(0,R.useRef)(null),V=(0,R.useRef)(null);(0,R.useEffect)(()=>{r&&d===`mode`&&setTimeout(()=>{},100)},[r,d]),(0,R.useEffect)(()=>{r&&d===`search`&&setTimeout(()=>V.current?.focus(),100)},[r,d]),(0,R.useEffect)(()=>{r||(f(`mode`),h(``),v([]),S(null),T(null),P(``),I(null))},[r]),(0,R.useEffect)(()=>{if(!r)return;let e=t=>{I(t),S(`accepted`),e?.(t)},t=e=>{e.ok?(I({acceptedByName:e.hostUserId,gameId:e.gameId}),t?.(e)):P(e.error||`Mã phòng không hợp lệ`)};return g.on(C.GAME_INVITE_ACCEPTED,e),g.on(C.GAME_JOINED,t),()=>{g.off(C.GAME_INVITE_ACCEPTED,e),g.off(C.GAME_JOINED,t)}},[r,s,c]);let ne=(0,R.useCallback)(async e=>{if(!e||e.length<2){v([]);return}b(!0);try{let t=await o.searchDirectory(e);v(t||[])}catch{v([])}finally{b(!1)}},[]),H=e=>{if(h(e),clearTimeout(L.current),e.length<2){v([]);return}L.current=setTimeout(()=>ne(e),300)},U=async n=>{let r=E||B();E||A(r),T(n),S(`waiting`);try{await u(`/game-invites`,{method:`POST`,body:{toUserId:n.id,gameId:e,gameName:t,gameCode:r}})}catch(e){console.error(`[CoopInvite] game-invites API error:`,e.message)}if(g.connected)g.emit(C.GAME_INVITE_SEND,{toUserId:n.id,gameId:e,gameName:t,gameCode:r});else{try{g.connect()}catch{}setTimeout(()=>{g.connected&&g.emit(C.GAME_INVITE_SEND,{toUserId:n.id,gameId:e,gameName:t,gameCode:r})},500)}},W=()=>{let e=j.trim().toUpperCase();if(!e||e.length<4){P(`Vui lòng nhập mã phòng hợp lệ`);return}P(``),g.emit(C.GAME_JOIN_BY_CODE,{code:e})};return r?(0,z.jsx)(`div`,{className:`fixed inset-0 z-[9999] bg-black/85 backdrop-blur-md flex items-center justify-center font-[Segoe_UI,sans-serif] text-white animate-[fadeIn_0.3s_ease]`,children:(0,z.jsxs)(`div`,{className:`bg-[#1e2a4a] rounded-[20px] p-8 max-w-[420px] w-[90%] text-center shadow-[0_20px_60px_rgba(0,0,0,0.5)] animate-[slideUp_0.3s_ease]`,children:[d===`mode`&&(0,z.jsxs)(z.Fragment,{children:[(0,z.jsxs)(`h2`,{className:`text-[1.5rem] font-bold mb-2 inline-flex items-center gap-2`,children:[(0,z.jsx)(k,{className:`w-6 h-6`}),` Chọn chế độ chơi`]}),(0,z.jsx)(`p`,{className:`text-[0.9rem] opacity-70 mb-5`,children:t}),(0,z.jsxs)(`div`,{className:`flex gap-3 mb-5`,children:[(0,z.jsxs)(`button`,{onClick:()=>{a?.(`solo`)},className:`flex-1 py-3.5 px-3 rounded-[14px] border-2 border-white/15 bg-white/5 text-white cursor-pointer transition-all hover:border-[#4ecdc4] hover:bg-[#4ecdc4]/10 hover:-translate-y-0.5`,children:[(0,z.jsx)(O,{className:`w-6 h-6 mx-auto mb-1.5`}),`Chơi với máy`]}),(0,z.jsxs)(`button`,{onClick:()=>f(`search`),className:`flex-1 py-3.5 px-3 rounded-[14px] border-2 border-white/15 bg-white/5 text-white cursor-pointer transition-all hover:border-[#4ecdc4] hover:bg-[#4ecdc4]/10 hover:-translate-y-0.5`,children:[(0,z.jsx)(x,{className:`w-6 h-6 mx-auto mb-1.5`}),`Chơi với người`]})]}),(0,z.jsx)(`button`,{onClick:()=>f(`join-code`),className:`w-full py-2.5 rounded-[10px] border border-white/20 bg-transparent text-white/70 cursor-pointer text-[0.85rem] hover:text-white hover:border-white/40 transition`,children:(0,z.jsxs)(`span`,{className:`inline-flex items-center gap-1.5`,children:[(0,z.jsx)(F,{className:`w-3.5 h-3.5`}),` Nhập mã phòng`]})})]}),d===`search`&&(0,z.jsxs)(z.Fragment,{children:[(0,z.jsxs)(`h2`,{className:`text-[1.5rem] font-bold mb-2 inline-flex items-center gap-2`,children:[(0,z.jsx)(x,{className:`w-6 h-6`}),` Tìm người chơi`]}),(0,z.jsx)(`p`,{className:`text-[0.9rem] opacity-70 mb-4`,children:`Nhập tên để tìm và mời bạn cùng chơi`}),(0,z.jsx)(D,{ref:V,type:`text`,placeholder:`Tìm kiếm người chơi...`,value:p,onChange:H,variant:`dark`,className:`py-2.5 px-3.5 rounded-[10px] text-[0.9rem] mb-3 focus:border-[#4ecdc4]`}),(0,z.jsxs)(`div`,{className:`max-h-[200px] overflow-y-auto text-left mb-3`,children:[y&&(0,z.jsxs)(`div`,{className:`text-center py-3 opacity-50`,children:[(0,z.jsx)(`span`,{className:`inline-block w-4 h-4 border-2 border-white/30 border-t-[#4ecdc4] rounded-full animate-spin mr-1.5`}),`Đang tìm...`]}),!y&&_.length===0&&p.length>=2&&(0,z.jsx)(`div`,{className:`text-center py-3 opacity-50 text-[0.85rem]`,children:`Không tìm thấy`}),_.map(e=>(0,z.jsxs)(`div`,{className:`flex items-center gap-2.5 py-2.5 px-3 rounded-[10px] cursor-pointer transition hover:bg-white/8 mb-1`,children:[(0,z.jsx)(`div`,{className:`w-9 h-9 rounded-full bg-gradient-to-br from-[#ff6b6b] to-[#4ecdc4] flex items-center justify-center font-bold text-[0.85rem] shrink-0`,children:(e.name||e.username||`?`)[0].toUpperCase()}),(0,z.jsxs)(`div`,{className:`text-left flex-1 min-w-0`,children:[(0,z.jsx)(`div`,{className:`text-[0.9rem] font-semibold truncate`,children:e.name||e.username}),(0,z.jsxs)(`div`,{className:`text-[0.75rem] opacity-50`,children:[`@`,e.username||``]})]}),(0,z.jsx)(`button`,{onClick:t=>{t.stopPropagation(),U(e)},className:`py-1.5 px-3.5 rounded-lg border-none bg-[#4ecdc4] text-[#1a1a2e] font-bold text-[0.8rem] cursor-pointer shrink-0 hover:brightness-110`,children:`Mời chơi`})]},e.id))]}),(0,z.jsx)(`button`,{onClick:()=>{f(`mode`),h(``),v([])},className:`py-2 px-4 rounded-lg border border-white/20 bg-transparent text-white/70 cursor-pointer text-[0.85rem] hover:text-white hover:border-white/40 transition`,children:`← Quay lại`})]}),d===`join-code`&&(0,z.jsxs)(z.Fragment,{children:[(0,z.jsxs)(`h2`,{className:`text-[1.5rem] font-bold mb-2 inline-flex items-center gap-2`,children:[(0,z.jsx)(F,{className:`w-6 h-6`}),` Nhập mã phòng`]}),(0,z.jsx)(`p`,{className:`text-[0.9rem] opacity-70 mb-4`,children:`Nhập mã 6 ký tự từ bạn bè để vào phòng`}),(0,z.jsx)(D,{type:`text`,maxLength:6,placeholder:`MÃ PHÒNG`,value:j,onChange:e=>M(e.toUpperCase()),onKeyDown:e=>e.key===`Enter`&&W(),variant:`dark`,className:`py-3.5 border-2 font-mono text-[1.5rem] font-bold text-center tracking-[8px] uppercase focus:border-[#4ecdc4]`}),N&&(0,z.jsx)(`div`,{className:`text-[#e94560] text-[0.85rem] mt-2 min-h-[1.2em]`,children:N}),(0,z.jsx)(`button`,{onClick:W,className:`w-full mt-4 py-3 rounded-[10px] font-bold text-[0.95rem] border-2 border-[#f4b942] bg-[#f4b942] text-white cursor-pointer transition hover:brightness-110 active:scale-95`,children:`Vào phòng`}),(0,z.jsx)(`button`,{onClick:()=>{f(`mode`),M(``),P(``)},className:`w-full mt-2 py-2 rounded-[10px] font-semibold text-[0.85rem] bg-transparent text-white/60 border-2 border-white/15 cursor-pointer transition hover:text-white hover:border-white/30`,children:`← Quay lại`})]}),ee===`waiting`&&(0,z.jsxs)(`div`,{className:`mt-4 p-3 rounded-[10px] bg-white/5 border-l-[3px] border-[#f4b942] text-[0.85rem]`,children:[(0,z.jsx)(`span`,{className:`inline-block w-4 h-4 border-2 border-white/30 border-t-[#4ecdc4] rounded-full animate-spin mr-1.5`}),`Đang chờ `,w?.name||w?.username,` chấp nhận...`,E&&(0,z.jsxs)(`div`,{className:`mt-2`,children:[`Mã phòng: `,(0,z.jsx)(`span`,{className:`font-mono font-bold tracking-wider`,children:E})]}),(0,z.jsx)(`button`,{onClick:()=>{S(null),T(null),f(`search`)},className:`mt-3 py-2 px-4 rounded-lg border border-white/20 bg-transparent text-white/70 cursor-pointer text-[0.85rem] hover:text-white hover:border-white/40 transition`,children:`← Hủy và tìm người khác`})]}),ee===`accepted`&&(0,z.jsx)(`div`,{className:`mt-4 p-3 rounded-[10px] bg-white/5 border-l-[3px] border-[#4ecdc4] text-[0.85rem]`,children:(0,z.jsxs)(`span`,{className:`inline-flex items-center gap-1.5`,children:[(0,z.jsx)(k,{className:`w-4 h-4`}),` `,te?.acceptedByName||`Bạn`,` đã tham gia!`]})}),(0,z.jsx)(`button`,{onClick:l,className:`mt-4 py-2 px-4 rounded-lg border border-white/20 bg-transparent text-white/50 cursor-pointer text-[0.85rem] hover:text-white hover:border-white/40 transition`,children:(0,z.jsxs)(`span`,{className:`inline-flex items-center gap-1`,children:[(0,z.jsx)(m,{className:`w-3.5 h-3.5`}),` Đóng`]})})]})}):null}function ne({coins:e=null,hearts:t=100,gameName:n=`Trò chơi`,petMessage:r,onQuit:i}){let[a,o]=(0,R.useState)(!0),s=typeof e==`number`,c=A(s?e:0);return(0,z.jsxs)(`div`,{className:`relative z-20 shrink-0 px-2.5 py-1.5 flex items-center justify-between gap-2`,children:[(0,z.jsxs)(`div`,{className:`flex items-center gap-2 min-w-0 shrink-0`,children:[(0,z.jsxs)(`button`,{onClick:i,className:`shrink-0 flex items-center gap-1.5 bg-white/95 backdrop-blur rounded-full pl-2 pr-3 py-1.5 shadow-[0_6px_16px_rgba(15,60,120,.16)] text-slate-600 hover:text-rose-500 transition active:scale-95`,title:`Thoát game`,children:[(0,z.jsx)(`span`,{className:`w-6 h-6 rounded-full bg-gradient-to-br from-emerald-400 to-green-600 text-white flex items-center justify-center`,children:(0,z.jsx)(S,{className:`w-3.5 h-3.5`})}),(0,z.jsx)(`span`,{className:`text-[11px] font-extrabold max-w-[120px] truncate`,children:`Thoát`})]}),(0,z.jsxs)(`span`,{className:`hidden sm:flex items-center gap-1.5 bg-white/95 backdrop-blur rounded-full px-3 py-1.5 shadow-[0_6px_16px_rgba(15,60,120,.16)] text-slate-600`,children:[(0,z.jsx)(k,{className:`w-4 h-4 text-sky-500`}),(0,z.jsx)(`span`,{className:`text-[11px] font-extrabold max-w-[160px] truncate`,children:n})]})]}),(0,z.jsxs)(`div`,{className:`flex items-center gap-1.5 min-w-0`,children:[(0,z.jsxs)(`div`,{className:`items-center gap-1.5 ${a?`flex`:`hidden`}`,children:[(0,z.jsxs)(H,{children:[(0,z.jsx)(`span`,{className:`w-5 h-5 rounded-full bg-gradient-to-br from-amber-400 to-orange-500 text-white flex items-center justify-center shadow-sm`,children:(0,z.jsx)(E,{className:`w-3 h-3`,fill:`currentColor`})}),(0,z.jsx)(`span`,{className:`font-extrabold text-slate-700 text-xs`,"aria-label":s?void 0:`Đang tải số xu`,children:s?e.toLocaleString():`…`})]}),(0,z.jsxs)(H,{wide:!0,children:[(0,z.jsx)(`span`,{className:`w-5 h-5 rounded-full bg-gradient-to-br from-amber-300 to-yellow-500 text-white flex items-center justify-center shadow-sm`,children:(0,z.jsx)(E,{className:`w-3 h-3`,fill:`currentColor`})}),(0,z.jsx)(`span`,{className:`font-extrabold text-slate-700 text-xs whitespace-nowrap`,children:s?`Lv ${c.level}`:`Lv …`}),(0,z.jsx)(`span`,{className:`w-14 h-1.5 rounded-full bg-slate-100 overflow-hidden`,children:(0,z.jsx)(`span`,{className:`block h-full rounded-full bg-gradient-to-r from-emerald-400 to-green-500`,style:{width:`${c.percent??0}%`}})})]}),(0,z.jsxs)(H,{children:[(0,z.jsx)(`span`,{className:`text-xs leading-none`,children:`❤️`}),(0,z.jsx)(`span`,{className:`font-extrabold text-slate-700 text-xs`,children:t})]}),(0,z.jsx)(`button`,{onClick:()=>o(!1),className:`w-7 h-7 rounded-full bg-white/95 backdrop-blur shadow-[0_6px_16px_rgba(15,60,120,.16)] text-slate-400 hover:text-slate-600 flex items-center justify-center`,"aria-label":`Ẩn thanh trạng thái`,children:(0,z.jsx)(h,{className:`w-4 h-4`})})]}),!a&&(0,z.jsx)(`button`,{onClick:()=>o(!0),className:`w-7 h-7 rounded-full bg-white/95 backdrop-blur shadow-[0_6px_16px_rgba(15,60,120,.16)] text-slate-400 hover:text-slate-600 flex items-center justify-center`,"aria-label":`Hiện thanh trạng thái`,children:(0,z.jsx)(P,{className:`w-4 h-4`})}),(0,z.jsxs)(`div`,{className:`hidden min-[480px]:flex items-center gap-1.5 shrink-0`,children:[(0,z.jsx)(`span`,{className:`hidden lg:block max-w-[180px] [&>div]:truncate [&>div]:py-1`,children:(0,z.jsx)(T,{message:r,compact:!0})}),(0,z.jsx)(`div`,{className:`w-9 h-9 rounded-full bg-white shadow-[0_6px_16px_rgba(15,60,120,.16)] flex items-center justify-center ring-2 ring-amber-300 shrink-0`,children:(0,z.jsx)(w,{size:27,bounce:!0})})]})]})]})}function H({children:e,wide:t=!1}){return(0,z.jsx)(`span`,{className:`flex items-center gap-1.5 bg-white/95 backdrop-blur rounded-full px-2.5 py-1.5 shadow-[0_6px_16px_rgba(15,60,120,.16)] `,children:e})}var U=`/* eslint-disable */
/**
 * dressUpBridge.js — lớp lưu trữ cho 2 game tạo avatar
 *
 * Nguyên tắc: CLIENT LÀ NGUỒN CHÍNH.
 *   1. Mọi thay đổi → ghi localStorage NGAY (chơi offline vẫn nhớ).
 *   2. Đồng thời bắn postMessage \`outfit-save\` lên frame cha để frame cha
 *      gọi PUT /api/auth/me với body { avatar, pet }.
 *   3. Frame cha trả \`outfit-saved\`; game cập nhật nhãn trạng thái.
 *
 * Không gọi /api/avatar/* ở đây — avatar của 2 game này độc lập với hệ
 * avatarLoadout (code + inventory) sẵn có của app.
 *
 * API:
 *   EG_OUTFIT.get(scope)          scope = 'pet' | 'avatar' → { value, updatedAt } | null
 *   EG_OUTFIT.set(scope, value)   sanitize → lưu local → hẹn giờ đồng bộ
 *   EG_OUTFIT.status(msg, kind)   cập nhật nhãn #egSync (kind: 'ok'|'err'|'wait')
 *   EG_OUTFIT.bind()              gắn listener init + outfit-saved (tự gọi 1 lần)
 *
 * Sự kiện DOM:
 *   window.addEventListener('eg-outfit', e => {
 *     // e.detail = { scope, value, source: 'local' | 'server' }
 *   });
 *
 * Hợp đồng với frame cha (/api/auth/me):
 *   gửi  { scope, value }                 value = object phẳng (đã sanitize)
 *   nhận { ok, scope, value, updatedAt }  value = object phẳng + updatedAt
 *   init  data.avatar / data.pet          object phẳng + updatedAt
 */
(function (root) {
  'use strict';

  var PREFIX = 'eg-outfit-';
  var VERSION = 'v1';
  var SYNC_DELAY = 700;

  var _timers = {};
  var _pending = {};

  /**
   * id tài khoản đang chơi (frame cha gửi trong message \`init\`), '' khi là khách.
   * Box nào mang owner khác thì coi như không tồn tại — đăng xuất rồi đăng nhập
   * bằng hồ sơ khác sẽ không thấy avatar của người dùng trước, và quan trọng hơn
   * là không đẩy ngược bộ đồ của người khác lên hồ sơ mới.
   */
  var _owner = '';

  function boxOwner(box) { return box && box.owner != null ? String(box.owner) : ''; }
  function ownedHere(box) { var o = boxOwner(box); return !o || o === _owner; }

  function storeKey(scope) { return PREFIX + scope + '-' + VERSION; }

  function sanitize(scope, value) {
    var D = root.EG_DRESSUP;
    if (!D) return null;
    try { return scope === 'pet' ? D.sanitizePet(value) : D.sanitizeKid(value); }
    catch (e) { return null; }
  }

  /* ── localStorage (mem fallback khi bị chặn) ───────────────────────── */

  var _mem = {};
  function lsRead(scope) {
    try {
      var raw = localStorage.getItem(storeKey(scope));
      if (raw) return raw;
    } catch (e) { /* bị chặn */ }
    return _mem[scope] || null;
  }
  function lsWrite(scope, value) {
    var raw = JSON.stringify(value);
    _mem[scope] = raw;
    try { localStorage.setItem(storeKey(scope), raw); } catch (e) { /* dùng mem */ }
  }

  /* ── đọc / ghi ─────────────────────────────────────────────────────── */

  function get(scope) {
    var raw = lsRead(scope);
    if (!raw) return null;
    try {
      var box = JSON.parse(raw);
      if (!ownedHere(box)) return null;
      var clean = sanitize(scope, box && box.value);
      if (!clean) return null;
      return { value: clean, updatedAt: (box && box.updatedAt) || null };
    } catch (e) { return null; }
  }

  function emit(scope, value, source) {
    try {
      root.dispatchEvent(new CustomEvent('eg-outfit', { detail: { scope: scope, value: value, source: source } }));
    } catch (e) { /* ignore */ }
  }

  /**
   * @param {string} scope  'pet' | 'avatar'
   * @param {object} value  state thô, tự sanitize
   * @param {{updatedAt?:string, fromServer?:boolean}} [opts]
   */
  function set(scope, value, opts) {
    var clean = sanitize(scope, value);
    if (!clean) return null;
    var fromServer = !!(opts && opts.fromServer);
    var stamp = (opts && opts.updatedAt) || new Date().toISOString();
    lsWrite(scope, { v: 1, value: clean, updatedAt: stamp, owner: _owner });
    /* Nội dung lấy từ hồ sơ thì không đẩy ngược lại, tránh ping-pong vô hạn. */
    if (!fromServer) scheduleSync(scope, stamp);
    emit(scope, clean, fromServer ? 'server' : 'local');
    return clean;
  }

  function clear(scope) {
    delete _mem[scope];
    try { localStorage.removeItem(storeKey(scope)); } catch (e) { /* ignore */ }
  }

  /* ── đồng bộ lên profile ───────────────────────────────────────────── */

  function post(type, data) {
    try {
      if (root.parent && root.parent !== root) root.parent.postMessage({ type: type, data: data }, '*');
    } catch (e) { /* ignore */ }
  }

  function scheduleSync(scope, updatedAt) {
    if (_timers[scope]) clearTimeout(_timers[scope]);
    _timers[scope] = setTimeout(function () { sync(scope, updatedAt); }, SYNC_DELAY);
  }

  function sync(scope, updatedAt) {
    var box = get(scope);
    if (!box) return;
    _pending[scope] = true;
    status('⏳ Đang lưu vào hồ sơ…', 'wait');
    post('outfit-save', { scope: scope, value: box.value, updatedAt: updatedAt || box.updatedAt });
  }

  /** Đẩy ngay, không chờ debounce (dùng khi game đóng / rời trang). */
  function syncNow(scope) {
    if (_timers[scope]) { clearTimeout(_timers[scope]); _timers[scope] = null; }
    var box = get(scope);
    if (box) sync(scope, box.updatedAt);
  }

  function syncAllNow() { syncNow('avatar'); syncNow('pet'); }

  /* ── nhãn trạng thái ───────────────────────────────────────────────── */

  function status(text, kind) {
    var el = document.getElementById('egSync');
    if (!el) return;
    el.textContent = text || '';
    el.dataset.kind = kind || '';
    el.hidden = !text;
  }

  /* ── nhận init + kết quả từ frame cha ──────────────────────────────── */

  /**
   * Gắn listener init + outfit-saved. Game bắt sự kiện \`eg-outfit\` để vẽ lại khi
   * hồ sơ trên server có bản mới hơn bản đang có trên máy.
   *   addEventListener('eg-outfit', e => { if (e.detail.scope === 'pet') redraw(); })
   */
  function bind() {
    root.addEventListener('message', function (e) {
      var msg = e.data;
      if (!msg || typeof msg !== 'object') return;

      if (msg.type === 'init') {
        var d = msg.data || {};
        _owner = d.userId == null ? '' : String(d.userId);
        /* d.pet / d.avatar là object phẳng + updatedAt, đúng như trả về của GET
           /api/auth/me. Hồ sơ trên server mới hơn bản local thì thắng. */
        ['pet', 'avatar'].forEach(function (scope) {
          var server = d[scope];
          if (!server || typeof server !== 'object') return;
          var mine = get(scope);
          var mineTs = mine && mine.updatedAt ? Date.parse(mine.updatedAt) : 0;
          var srvTs = server.updatedAt ? Date.parse(server.updatedAt) : 0;
          if (!mine || srvTs >= mineTs) set(scope, server, { updatedAt: server.updatedAt, fromServer: true });
        });
        return;
      }

      if (msg.type === 'outfit-saved') {
        var r = msg.data || {};
        if (r.ok) {
          if (r.value && r.scope) lsWrite(r.scope, { v: 1, value: sanitize(r.scope, r.value) || r.value, updatedAt: r.updatedAt || null, owner: _owner });
          status('✔ Đã lưu vào hồ sơ', 'ok');
        } else {
          status('⚠ Đã lưu trên máy, chưa lên được hồ sơ', 'err');
        }
      }
    });
  }

  root.EG_OUTFIT = {
    get: get,
    set: set,
    clear: clear,
    status: status,
    bind: bind,
    sync: syncNow,
    syncAll: syncAllNow
  };

  bind();
})(typeof window !== 'undefined' ? window : globalThis);`,W=`<!-- EG_DRESSUP_START -->`,G=`<!-- EG_DRESSUP_END -->`;function K(){return[W,`<script>`,`/* --- thân rồng (từ src/games/_shared/lib/dressUpDragon.js) --- */`,y.trim(),`/* --- dữ liệu SVG dùng chung (inject từ src/games/_shared/lib/dressUpAvatarData.js) --- */`,b.trim(),`/* --- lớp lưu trữ client + đồng bộ hồ sơ (inject từ src/games/_shared/lib/dressUpBridge.js) --- */`,U.trim(),`<\/script>`,G].join(`
`)}function re(e){if(!e||typeof e!=`string`)return e;let t=e.indexOf(W),n=e.indexOf(G);return t===-1||n===-1||n<t?e:e.slice(0,t)+e.slice(n+23)}function ie(e){if(!e||typeof e!=`string`||!e.includes(`EG_DRESSUP_HOST`))return e;let t=re(e),n=K(),r=t.match(/<head[^>]*>/i);if(r){let e=r.index+r[0].length;return t.slice(0,e)+`
`+n+`
`+t.slice(e)}return n+`
`+t}function q({htmlContent:e,game:t,questions:n,players:m,playerName:h,playMode:y,onFinish:b,onQuit:x,onStateUpdate:S,userAuth:w,coopSessionId:T,coopOpponent:E,onCoopReady:D,gameKey:O,gameConfig:k}){let A=(0,R.useRef)(null),[P,F]=(0,R.useState)(!1),[B,H]=(0,R.useState)(y||`solo`),[U,W]=(0,R.useState)(E||null),[G,K]=(0,R.useState)(()=>typeof w?.user?.coins==`number`?w.user.coins:w?.user?null:0),[re,q]=(0,R.useState)(`Chúc bạn chơi vui vẻ!`),[ae,oe]=(0,R.useState)(!1),J=(0,R.useRef)([]),se=(0,R.useRef)(null),Y=t?._id?.toString()||t?.id,X=t?.name||`Trò chơi`,Z=t?.code||``,[Q,ce]=(0,R.useState)(null),le=(0,R.useCallback)((e,t,r)=>{if(e==null)return;let i=String(e),a=J.current,o=a.findIndex(e=>e.questionId===i),s={questionId:i,value:t??null,timeSpent:typeof r==`number`?r:void 0};o>=0?a[o]=s:a.push(s);let c=(n||[]).find(e=>String(e?.id)===i);ce({questionId:i,value:s.value,content:c?.content||c?.question||null})},[n]),ue=(0,R.useMemo)(()=>{if(!e)return e;let t=O?I(e,{key:O,config:k}):e;return ie(L(t))},[e,O,k]);(0,R.useEffect)(()=>{!g.connected&&w?.user&&g.connect()},[w?.user]);let de=(0,R.useCallback)(async()=>{let e=A.current;if(!e?.contentWindow)return;J.current=[],se.current=r(`play`),ce(null);let l=(m||[]).map(e=>typeof e==`string`?e:e?.name).filter(Boolean),u=typeof w?.user?.coins==`number`?w.user.coins:0,d=typeof w?.user?.stars==`number`?w.user.stars:0,p=3,g=null,_=null,b=null,x=null,S=null,C=null,E=null;try{if(Y){let e=await c.getGame(Y);e?.loadout&&(b=e.loadout),e&&(e.level>1||e.gameState)&&(E={level:Number(e.level)||1,progress:Number(e.progress)||0,gamesPlayed:Number(e.gamesPlayed)||0,state:e.gameState||null,lastPlayedAt:e.lastPlayedAt||null})}}catch{}if(w?.user){try{let e=await s.getGameToken();g=e?.token||null,_=e?.userId||w.user?.id}catch{}try{let e=await a.get();typeof e?.coins==`number`&&(u=e.coins),typeof e?.stars==`number`&&(d=e.stars),K(u);try{let e=await M.getTasks(`DAILY`),t=(e?.tasks||[]).find(e=>e.code===`SPIN_WHEEL`);t&&(p=e.spinsLeft??Math.max(0,t.target-(t.progress||0)))}catch{}try{S=(await o.getProfile())?.avatar||null,C=(await i.get().catch(()=>null))?.look||null}catch{}try{let e=ee(S,C,{serverIsTruth:!0}),t=v(`avatar`,e.avatar.value).replace(/^<svg[^>]*>/,``).replace(/<\/svg>$/,``);t&&(x=t)}catch{}}catch{K(u)}}let D=B||y||`solo`;e.contentWindow.postMessage({type:`init`,data:{gameId:Y,playerName:h||`Player`,players:l,questions:n||[],apiBase:f,playMode:D,questionsTotal:n?.length||0,userCoins:u,coins:u,userStars:d,stars:d,spinsLeft:p,authToken:g,userId:_,loadout:b,avatarSvg:x,avatar:S,pet:C,gameName:X,gameCode:Z,sessionId:T||null,opponent:U||null,gameKey:O||null,gameConfig:k||null,gameMode:t?.gameMode||`quiz`,savedProgress:E,loggedIn:!!w?.user}},`*`)},[t,h,n,m,y,w,B,T,U,O,k]),$=(0,R.useCallback)(e=>{let t=A.current;t?.contentWindow&&t.contentWindow.postMessage(e,`*`)},[]),fe=(0,R.useCallback)(async e=>{try{let t=await o.searchDirectory(e);$({type:`search-results`,data:{users:t||[]}})}catch(e){console.error(`[HtmlGameLoader] Search error:`,e),$({type:`search-results`,data:{users:[]}})}},[$]),pe=(0,R.useCallback)(async e=>{if(!e)return;let{toUserId:t,gameName:n,gameCode:r}=e,i={toUserId:t,gameId:Y,gameName:n||X,gameCode:r||Z};try{await u(`/game-invites`,{method:`POST`,body:i})}catch(e){console.error(`[HtmlGameLoader] game-invites API error:`,e.message)}if(g.connected)g.emit(C.GAME_INVITE_SEND,i);else{try{g.connect()}catch{}setTimeout(()=>{g.connected&&g.emit(C.GAME_INVITE_SEND,i)},500)}$({type:`invite-sent`,data:{ok:!0,toUserId:t}})},[Y,X,Z,$]),me=(0,R.useCallback)(e=>{if(!e)return;let t=U?.sessionId||T;t?(g.connected||g.connect(),g.emit(C.COOP_MOVE,{sessionId:t,move:e})):g.emit(C.GAME_MOVE,{gameId:Y,...e})},[Y,U,T]),he=(0,R.useCallback)(e=>{if(!e)return;let t=U?.sessionId||T;t&&g.emit(C.XO_MOVE,{sessionId:t,row:e.row,col:e.col})},[U,T]),ge=(0,R.useCallback)(()=>{let e=U?.sessionId||T;e&&g.emit(C.XO_REMATCH,{sessionId:e})},[U,T]),_e=(0,R.useCallback)(e=>{e&&(!g.connected&&w?.user&&g.connect(),g.emit(C.GAME_JOIN_BY_CODE,{code:e.code}),setTimeout(()=>{!g.connected&&w?.user&&g.emit(C.GAME_JOIN_BY_CODE,{code:e.code})},1500))},[w?.user]),ve=(0,R.useCallback)(async e=>{try{let t=await d.list();$({type:`classes-data`,requestId:e,data:{classrooms:t||[]}})}catch(t){console.error(`[HtmlGameLoader] request-classes error:`,t),$({type:`classes-data`,requestId:e,data:{error:`Không thể tải danh sách lớp học`,classrooms:[]}})}},[$]),ye=(0,R.useCallback)(async(e,t)=>{try{let n=await d.getStudents(e);$({type:`students-data`,requestId:t,data:{students:n||[]}})}catch(e){console.error(`[HtmlGameLoader] request-students error:`,e),$({type:`students-data`,requestId:t,data:{error:`Không thể tải danh sách học sinh`,students:[]}})}},[$]);(0,R.useEffect)(()=>{let e=e=>{if(e.source!==A.current?.contentWindow)return;let t=e.data;if(!(!t||typeof t!=`object`)){if(t.source===`game`&&t.type){let e=Y||t.data?.gameId;j(t.type,{gameId:e,...t.data}).catch(()=>{});return}if(t.type===`ready`||t.type===`bridge-ready`)de();else if(t.type===`show-coop-panel`)F(!0);else if(t.type===`answer`||t.type===`answer-recorded`){let e=t.data||{};le(e.questionId??e.id,e.value??e.answer,e.timeSpent)}else if(t.type===`answers`){let e=Array.isArray(t.data?.answers)?t.data.answers:[];for(let t of e)le(t?.questionId,t?.value,t?.timeSpent)}else if(t.type===`save-progress`){let e=t.data||{};if(!Y||!w?.user)$({type:`progress-saved`,data:{ok:!1,reason:`not-logged-in`}});else{let t={};e.level!=null&&(t.level=Math.max(1,Math.floor(Number(e.level)||1))),e.progress!=null&&(t.progress=Math.max(0,Math.min(1,Number(e.progress)||0))),e.experience!=null&&(t.experience=Math.max(0,Math.floor(Number(e.experience)||0))),e.state!==void 0&&(t.gameState=e.state),c.upsertGame(Y,t).then(()=>$({type:`progress-saved`,data:{ok:!0,level:t.level}})).catch(e=>{console.error(`[HtmlGameLoader] Lưu tiến độ lỗi:`,e),$({type:`progress-saved`,data:{ok:!1,reason:e.message}})})}}else if(t.type===`get-progress`)!Y||!w?.user?$({type:`progress`,data:null}):c.getGame(Y).then(e=>$({type:`progress`,data:e?{level:Number(e.level)||1,progress:Number(e.progress)||0,state:e.gameState||null}:null})).catch(()=>$({type:`progress`,data:null}));else if(t.type===`add-coins`){let e=t.data?.amount||0;e>0&&w?.user&&l.rewardCoins(e).then(t=>{$({type:`coins-added`,data:{success:!0,coins:t?.coins??0}}),K(t?.coins??0),q(`🎉 Tuyệt vời! +${e} coin`),N(Math.min(10,e),{correct:1}),S?.({coins:t?.coins??0})}).catch(()=>{$({type:`coins-added`,data:{success:!1}})})}else if(t.type===`spin-wheel`)w?.user&&j(`SPIN`,{}).then(e=>{let t=e?.completedTasks?.find(e=>e.code===`SPIN_WHEEL`),n=t?Math.max(0,3-(t.progress||0)):void 0;$({type:`spin-tracked`,data:{success:!0,spinsLeft:n}})}).catch(()=>{$({type:`spin-tracked`,data:{success:!1}})});else if(t.type===`exchange-stars`)w?.user&&a.exchange(`starToCoin`).then(e=>{$({type:`exchange-stars-result`,data:{success:!0,coins:e.coins||0,stars:e.stars||0,exchanged:e.gained||0}}),e.coins&&S?.({coins:e.coins})}).catch(()=>{$({type:`exchange-stars-result`,data:{success:!1}})});else if(t.type===`save-loadout`){let e=t.data?.loadout;e&&Y&&w?.user&&c.upsertGame(Y,{loadout:e}).catch(()=>{})}else if(t.type===`outfit-save`){let e=t.data||{};if(!w?.user)$({type:`outfit-saved`,data:{ok:!1,scope:e.scope,reason:`not-logged-in`}});else{let t=e.scope===`pet`?`pet`:`avatar`,n={[t]:e.value};u(`/auth/me`,{method:`PUT`,body:n}).then(n=>{let r=n?.[t];$({type:`outfit-saved`,data:{ok:!0,scope:t,value:r??e.value,updatedAt:r?.updatedAt??null}})}).catch(e=>{console.error(`[HtmlGameLoader] Lưu avatar lỗi:`,e),$({type:`outfit-saved`,data:{ok:!1,scope:t,reason:e.message}})})}}else if(t.type===`game-over`){let e=t.data||{},r=Array.isArray(e.answers)&&e.answers.length>0?e.answers:J.current,i=e.totalQuestions||r.length||0,a=e.correct??0,o=i>0?Math.round(a/i*100):0;q(i>0&&a/i>=.8?`🌟 Giỏi quá! Tui tự hào về bạn!`:`💪 Khéo lắm! Hẹn gặp lại nha~`),w?.user&&i>0&&o>=80&&p.add(1).catch(e=>console.error(`[Ticket] Failed to add ticket:`,e)),b?.({score:e.score||0,correct:a,totalQuestions:i,timeUsed:e.timeUsed||0,coinReward:e.coinReward||0,studentId:e.studentId||null,studentName:e.studentName||null,answers:r,playId:se.current,questionIds:(n||[]).map(e=>e?.id).filter(Boolean)})}else t.type===`state-update`?S?.(t.data):t.type===`quit`?x?.():t.type===`hide-hud`?oe(!0):t.type===`search-user`?fe(t.data?.query):t.type===`invite-user`?pe(t.data):t.type===`game-move`?me(t.data):t.type===`xo-move`?he(t.data):t.type===`xo-rematch`?ge():t.type===`join-by-code`?_e(t.data):t.type===`request-classes`?ve(t.requestId):t.type===`request-students`&&ye(t.data?.classId,t.requestId)}};return window.addEventListener(`message`,e),()=>window.removeEventListener(`message`,e)},[de,b,x,S,fe,pe,me,he,ge,_e,ve,ye,w,$,Y,le,n,$]),(0,R.useEffect)(()=>{let e=e=>{if(e?.kind===`coop-joined`){e.started&&e.startMove&&$({type:`opponent-move`,data:{...e.startMove,sessionId:e.sessionId,replayed:!0}});return}e?.kind!==`coop-join-denied`&&$({type:`opponent-move`,data:e})},t=e=>{W(e),H(`multiplayer`),$({type:`invite-accepted`,data:e}),$({type:`multiplayer-start`,data:{opponent:e,sessionId:e.sessionId}}),$({type:`init`,data:{gameId:Y,playerName:h||`Player`,playMode:`multiplayer`,gameName:X,gameCode:Z,sessionId:e.sessionId,opponent:e}})},n=e=>{e.ok?(W({acceptedByName:e.hostUserId}),H(`multiplayer`),$({type:`game-joined`,data:e}),$({type:`init`,data:{gameId:e.gameId||Y,playerName:h||`Player`,playMode:`multiplayer`,gameName:X,gameCode:Z,sessionId:e.sessionId,opponent:{acceptedBy:e.hostUserId}}})):$({type:`game-joined`,data:e})},r=e=>{if(T&&e?.sessionId!==T)return;let t=e?.players?.find(e=>e.name&&e.name!==h);t&&(W(n=>{if(n?.acceptedByName===t.name)return n;let r={...n||{},acceptedBy:t.userId,acceptedByName:t.name,sessionId:e.sessionId};return $({type:`invite-accepted`,data:r}),$({type:`multiplayer-start`,data:{opponent:r,sessionId:e.sessionId}}),r}),H(`multiplayer`))};g.on(C.SESSION_PRESENCE,r),g.on(C.GAME_MOVE,e),g.on(C.COOP_MOVE,e),g.on(C.GAME_INVITE_ACCEPTED,t),g.on(C.GAME_JOINED,n);let i=e=>$({type:`xo-sync`,data:e}),a=e=>$({type:`xo-move-result`,data:e}),o=e=>$({type:`xo-result`,data:e});return g.on(C.XO_SYNC,i),g.on(C.XO_MOVE_RESULT,a),g.on(C.XO_RESULT,o),()=>{g.off(C.SESSION_PRESENCE,r),g.off(C.GAME_MOVE,e),g.off(C.COOP_MOVE,e),g.off(C.GAME_INVITE_ACCEPTED,t),g.off(C.GAME_JOINED,n),g.off(C.XO_SYNC,i),g.off(C.XO_MOVE_RESULT,a),g.off(C.XO_RESULT,o)}},[$,Y,h,X,Z,T]),(0,R.useEffect)(()=>{let e=U?.sessionId||T;if(!e)return;let t=()=>g.emit(C.XO_SYNC_REQUEST,{sessionId:e});return t(),g.on(`connect`,t),()=>g.off(`connect`,t)},[U,T]),(0,R.useEffect)(()=>{let e=U?.sessionId||T;e&&_(e,!0)},[U,T]),(0,R.useEffect)(()=>{T&&E&&(W(E),H(`multiplayer`),$({type:`invite-accepted`,data:E}),$({type:`multiplayer-start`,data:{opponent:E,sessionId:T}}),$({type:`init`,data:{gameId:Y,playerName:h||`Player`,playMode:`multiplayer`,gameName:X,gameCode:Z,sessionId:T,opponent:E}}))},[T,E]);let be=(0,R.useCallback)(e=>{e===`solo`&&(F(!1),H(`solo`),$({type:`mode-selected`,data:{mode:`solo`}})),H(e)},[$]),xe=(0,R.useCallback)(e=>{F(!1),W(e),H(`multiplayer`),$({type:`invite-accepted`,data:e}),$({type:`multiplayer-start`,data:{opponent:e,sessionId:e.sessionId}}),D?.(e)},[$,D]),Se=(0,R.useCallback)(e=>{F(!1),H(`multiplayer`),$({type:`game-joined`,data:e}),D?.(e)},[$,D]);return(0,R.useEffect)(()=>{let e=A.current;if(!e)return;let t=()=>{};return e.addEventListener(`load`,t),()=>e.removeEventListener(`load`,t)},[e]),ue?(0,z.jsxs)(`div`,{className:`absolute inset-0 flex flex-col bg-paper`,children:[!ae&&(0,z.jsx)(ne,{coins:G,gameName:X,petMessage:re,onQuit:x}),(0,z.jsx)(`iframe`,{ref:A,srcDoc:ue,sandbox:`allow-scripts allow-same-origin allow-modals allow-pointer-lock`,className:`flex-1 min-h-0 w-full border-0`,title:t?.title||`Game`}),(0,z.jsx)(V,{gameId:Y,gameName:X,gameCode:Z,visible:P,mode:B,onModeSelected:be,onInviteAccepted:xe,onGameJoined:Se,onClose:()=>F(!1)}),Q&&!ae&&(0,z.jsx)(te,{gameId:Y,questionId:Q.questionId,answer:Q.value,questionText:Q.content,label:`🤖`,className:`fixed bottom-24 right-4 z-40 w-12 h-12 p-0 rounded-full text-xl
                     bg-ink text-paper border-0 shadow-xl hover:bg-ink2`})]}):(0,z.jsx)(`div`,{className:`absolute inset-0 flex items-center justify-center bg-paper`,children:(0,z.jsx)(`p`,{className:`text-sm text-[#8A7C63]`,children:`Đang tải game...`})})}export{q as default};