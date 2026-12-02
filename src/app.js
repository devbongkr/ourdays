'use strict';
(() => {
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const enc = new TextEncoder(), dec = new TextDecoder();
const b64u = u => btoa(String.fromCharCode(...new Uint8Array(u))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const ub64 = s => { s = s.replace(/-/g,'+').replace(/_/g,'/'); while (s.length % 4) s += '='; return Uint8Array.from(atob(s), c => c.charCodeAt(0)); };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const LS = 'od:';
const st = { get(k,d){ try{ const v = localStorage.getItem(LS+k); return v == null ? d : JSON.parse(v); }catch(e){ return d; } }, set(k,v){ localStorage.setItem(LS+k, JSON.stringify(v)); }, del(k){ localStorage.removeItem(LS+k); } };
const THEMES = {cherry:['체리 팝','#fff6f7'], lavender:['버터 라벤더','#f7f5ff'], cobalt:['코발트 라임','#f4f7ff'], classic:['클래식','#f4eee6']};
function applyTheme(t){ if (!THEMES[t]) t = 'cherry'; document.documentElement.dataset.theme = t; const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = t === 'classic' ? '#14110f' : '#0b0b10'; }
applyTheme(st.get('theme', 'cherry'));
const MAX_TRY = 3, LOCK_MS = 60*60*1000, IDLE_MS = 10*60*1000;
const ic = {
  check:'<svg viewBox="0 0 24 24"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>',
  lock:'<svg viewBox="0 0 24 24"><rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/></svg>',
  car:'<svg viewBox="0 0 24 24"><path d="M5 16V11l2-5h10l2 5v5M3 16h18v3H3zM7.5 16v3M16.5 16v3M5 11h14"/></svg>',
  heart:'<svg viewBox="0 0 24 24"><path d="M12 20.5 4.4 13.2a4.9 4.9 0 0 1 6.9-6.9l.7.7.7-.7a4.9 4.9 0 0 1 6.9 6.9z"/></svg>'
};

const IC = {
  taxi:'<svg viewBox="0 0 32 32"><path class="du" d="M6 21v-5l2.6-6.2A2 2 0 0 1 10.4 8.5h11.2a2 2 0 0 1 1.8 1.3L26 16v5z"/><path d="M6 21v-5l2.6-6.2A2 2 0 0 1 10.4 8.5h11.2a2 2 0 0 1 1.8 1.3L26 16v5M4.5 21h23v3.5h-23zM9 24.5v2M23 24.5v2M6 16h20M13 5.5h6v3h-6z"/><circle cx="10" cy="19" r=".8"/><circle cx="22" cy="19" r=".8"/></svg>',
  hotel:'<svg viewBox="0 0 32 32"><path class="du" d="M7 22a9 9 0 0 1 18 0z"/><path d="M7 22a9 9 0 0 1 18 0M5 22h22v3H5zM16 13v-2.5M14 10.5h4"/></svg>',
  food:'<svg viewBox="0 0 32 32"><path class="du" d="M7.5 24.5 24.5 7.5a3.5 3.5 0 0 1 0 5L12.5 24.5a3.5 3.5 0 0 1-5 0z"/><path d="M7.5 24.5 24.5 7.5a3.5 3.5 0 0 1 0 5L12.5 24.5a3.5 3.5 0 0 1-5 0zM12 17l2 2M15.5 13.5l2 2M19 10l2 2"/></svg>',
  museum:'<svg viewBox="0 0 32 32"><path class="du" d="M5 12 16 5.5 27 12z"/><path d="M5 12 16 5.5 27 12zM7 12v10M12.5 12v10M19.5 12v10M25 12v10M4.5 22h23v3h-23z"/></svg>',
  cafe:'<svg viewBox="0 0 32 32"><path class="du" d="M7 13h15v5a7 7 0 0 1-7 7h-1a7 7 0 0 1-7-7z"/><path d="M7 13h15v5a7 7 0 0 1-7 7h-1a7 7 0 0 1-7-7zM22 15h1.5a3 3 0 0 1 0 6H21"/><circle cx="10.5" cy="9" r="2"/><circle cx="18.5" cy="9" r="2"/><path d="M12 7.5a5 5 0 0 1 5 0"/></svg>',
  photo:'<svg viewBox="0 0 32 32"><path class="du" d="M5 10h22v15H5z"/><path d="M5 10h22v15H5zM9 10V7.5h5V10M21.5 13.5h2"/><circle cx="16" cy="17.5" r="4.5"/><circle cx="16" cy="17.5" r="1.8"/></svg>',
  dinner:'<svg viewBox="0 0 32 32"><path class="du" d="M7.5 6h7l-.4 5a3.1 3.1 0 0 1-6.2 0zM17.5 6h7l-.4 5a3.1 3.1 0 0 1-6.2 0z"/><path d="M7.5 6h7l-.4 5a3.1 3.1 0 0 1-6.2 0zM11 14v10M8 24.5h6M17.5 6h7l-.4 5a3.1 3.1 0 0 1-6.2 0zM21 14v10M18 24.5h6M15.5 4l1-1.5M13.5 3.5 13 2"/></svg>',
  cake:'<svg viewBox="0 0 32 32"><path class="du" d="M6 17h20v8H6z"/><path d="M6 17h20v8H6zM4.5 25h23M6 20.5c2 1.5 3.3 1.5 5 0s3.3-1.5 5 0 3.3 1.5 5 0 3.3-1.5 5 0M11 17v-4M16 17v-4M21 17v-4"/><path d="M11 10.5c-.8-.8-.8-2 0-3 .8 1 .8 2.2 0 3zM16 10.5c-.8-.8-.8-2 0-3 .8 1 .8 2.2 0 3zM21 10.5c-.8-.8-.8-2 0-3 .8 1 .8 2.2 0 3z"/></svg>',
  gift:'<svg viewBox="0 0 32 32"><path class="du" d="M5 9h22v15H5z"/><path d="M5 9h22v15H5zM5 9l11 8.5L27 9"/><path d="M16 21.5c-2.6-1.8-3.6-3.5-2.4-4.6.8-.7 1.8-.3 2.4.4.6-.7 1.6-1.1 2.4-.4 1.2 1.1.2 2.8-2.4 4.6z" class="fl"/></svg>',
  movie:'<svg viewBox="0 0 32 32"><path class="du" d="M5 12h22v13H5z"/><path d="M5 12h22v13H5zM5 12l20.5-5.5.7 2.6L6 14.5M10.5 10.5l2.4 2M16.5 9l2.4 2"/><path d="m14 16.5 5 2.5-5 2.5z" class="fl"/></svg>',
  game:'<svg viewBox="0 0 32 32"><path class="du" d="M7 11.5 16 7l9 4.5v9.5L16 25.5 7 21z"/><path d="M7 11.5 16 7l9 4.5v9.5L16 25.5 7 21zM7 11.5l9 4.5 9-4.5M16 16v9.5"/><circle cx="16" cy="11.3" r=".9" class="fl"/><circle cx="11" cy="17" r=".9" class="fl"/><circle cx="12.5" cy="20.5" r=".9" class="fl"/><circle cx="20" cy="18.5" r=".9" class="fl"/></svg>'
};
const MOTIF = {
  quiz:'<svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="44"/><circle cx="60" cy="60" r="34" stroke-dasharray="2 5"/><path d="M50 50a10 10 0 1 1 14 9c-3 1.5-4 3.5-4 6.5"/><circle cx="60" cy="74" r="1.6" class="fl"/></svg>',
  cards:'<svg viewBox="0 0 120 120"><rect x="34" y="28" width="44" height="62" rx="6" transform="rotate(-12 56 59)"/><rect x="42" y="30" width="44" height="62" rx="6" transform="rotate(8 64 61)"/><path d="M64 54a6 6 0 0 1 9 7l-9 8-9-8a6 6 0 0 1 9-7z" class="fl"/></svg>',
  awards:'<svg viewBox="0 0 120 120"><path d="M40 30h40v14a20 20 0 0 1-40 0zM40 36H30a10 10 0 0 0 12 14M80 36h10a10 10 0 0 1-12 14M60 64v14M48 90h24M52 78h16v12H52z"/><path d="m60 38 3 6 6.5 1-4.7 4.6 1.1 6.4-5.9-3.1-5.9 3.1 1.1-6.4-4.7-4.6 6.5-1z" class="fl"/></svg>',
  bucket:'<svg viewBox="0 0 120 120"><path d="M24 40h72v48H24z"/><path d="M24 40l36 28 36-28"/><circle cx="60" cy="68" r="11" class="fl"/><path d="M60 73c-3-2-4.2-4-2.8-5.2.9-.8 2.1-.4 2.8.5.7-.9 1.9-1.3 2.8-.5 1.4 1.2.2 3.2-2.8 5.2z" class="cut"/></svg>'
};
let KEY = null, D = null, META = null, ROOM_PENDING = null;
const URLS = {};

/* ================= SECURITY ================= */
// 1) 초대 링크의 #k=… (저장소에 없는 비밀값)을 기기에 보관하고 주소창에서 즉시 지움
(function takeInvite(){
  const m = location.hash.match(/k=([A-Za-z0-9_-]{20,})/);
  if (m) { st.set('pep', m[1]); history.replaceState(null, '', location.pathname); }
})();
window.addEventListener('hashchange', () => { if (/k=/.test(location.hash)) location.reload(); });
async function derive(pin){
  const base = await crypto.subtle.importKey('raw', enc.encode(pin), 'PBKDF2', false, ['deriveBits']);
  const bits = new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2', salt: ub64(META.salt), iterations: META.iter, hash:'SHA-256'}, base, 512));
  ROOM_PENDING = b64u(bits.slice(32));
  return crypto.subtle.importKey('raw', bits.slice(0,32), {name:'AES-GCM'}, false, ['encrypt','decrypt']);
}
async function open(buf){ const u = new Uint8Array(buf); return crypto.subtle.decrypt({name:'AES-GCM', iv:u.slice(0,12)}, KEY, u.slice(12)); }
async function fetchOpen(p){ const r = await fetch(p, {cache:'no-cache', credentials:'omit', referrerPolicy:'no-referrer'}); if (!r.ok) throw new Error(p); return open(await r.arrayBuffer()); }
function photo(id, kind){ const k = id + kind; if (!URLS[k]) URLS[k] = fetchOpen('p/' + id + kind + '.bin').then(b => URL.createObjectURL(new Blob([b], {type:'image/jpeg'}))); return URLS[k]; }
function wipe(){ Object.values(URLS).forEach(p => p.then(u => URL.revokeObjectURL(u)).catch(()=>{})); for (const k in URLS) delete URLS[k]; KEY = null; D = null; }
function lockNow(){ wipe(); location.replace(location.pathname); }
// 10분 동안 화면을 떠나 있으면 자동으로 잠금 (메모리의 사진·키 삭제)
let hiddenAt = 0;
document.addEventListener('visibilitychange', () => { if (document.hidden) hiddenAt = Date.now(); else if (KEY && hiddenAt && Date.now() - hiddenAt > IDLE_MS) lockNow(); });
document.addEventListener('contextmenu', e => { if (e.target.closest('img,.im,.lyr,.hero')) e.preventDefault(); });

/* ================= LOCK SCREEN ================= */
let pin = '';
function lockState(){ return st.get('guard', {fails:0, until:0}); }
function renderLockMsg(){
  const g = lockState(), left = g.until - Date.now();
  if (left > 0) {
    $('#pad').classList.add('locked');
    const m = Math.ceil(left/60000);
    $('#lockErr').textContent = `${MAX_TRY}번 틀려서 잠겼어요 · ${m}분 뒤 다시`;
    setTimeout(renderLockMsg, 15000);
    return true;
  }
  if (g.until) st.set('guard', {fails:0, until:0});
  $('#pad').classList.remove('locked');
  return false;
}
function dots(){ $$('#pin i').forEach((d,i) => d.classList.toggle('on', i < pin.length)); }
async function tryPin(){
  if (renderLockMsg()) { pin=''; dots(); return; }
  $('#lockErr').textContent = '여는 중…'; $('#pad').classList.add('busy');
  try {
    KEY = await derive(pin);
    const b = await fetchOpen('data.bin');
    D = JSON.parse(dec.decode(b));
    st.set('guard', {fails:0, until:0}); $('#lockErr').textContent = ''; $('#pad').classList.remove('busy');
    $('#pin').classList.add('ok');
    setTimeout(() => st.get('me') ? intro() : whoAmI(intro), 260);
  } catch (e) {
    KEY = null; $('#pad').classList.remove('busy');
    const g = lockState(); g.fails = (g.fails||0) + 1;
    if (g.fails >= MAX_TRY) { g.until = Date.now() + LOCK_MS; g.fails = 0; }
    st.set('guard', g);
    $('#pin').classList.remove('bad'); void $('#pin').offsetWidth; $('#pin').classList.add('bad');
    if (navigator.vibrate) navigator.vibrate(120);
    pin = ''; dots();
    if (!renderLockMsg()) $('#lockErr').textContent = `다시 눌러주세요 · ${MAX_TRY - g.fails}번 남음`;
  }
}
async function boot(){
  META = await (await fetch('meta.json', {cache:'no-cache'})).json();
  renderLockMsg();
  $('#pad').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || $('#pad').classList.contains('locked')) return;
    const k = b.dataset.k;
    if (k === 'del') pin = pin.slice(0,-1); else if (pin.length < 4) pin += k;
    dots(); if (pin.length === 4) setTimeout(tryPin, 120);
  });
  document.addEventListener('keydown', e => { if ($('#lock').classList.contains('hidden')) return; if (/^\d$/.test(e.key) && pin.length < 4){ pin += e.key; dots(); if (pin.length===4) setTimeout(tryPin,120);} if (e.key==='Backspace'){ pin = pin.slice(0,-1); dots(); } });
}
boot();

/* ================= HELPERS ================= */
const names = () => st.get('names', D.names);
const startStr = () => D.start;
const mid = s => new Date(s + 'T00:00:00');
function dayNum(d = new Date()){ const s = mid(startStr()); const t = new Date(d.getFullYear(), d.getMonth(), d.getDate()); return Math.round((t - s)/864e5) + 1; }
function dateOf(n){ const s = mid(startStr()); s.setDate(s.getDate() + n - 1); return s; }
const fmt = d => `${d.getFullYear()}.${String(d.getMonth()+1).padStart(2,'0')}.${String(d.getDate()).padStart(2,'0')}`;
const wk = d => '일월화수목금토'[d.getDay()];
const pdate = s => s.replace(/-/g,'.');
const josa = (w, a, b) => { const c = (w||'').charCodeAt((w||'').length-1); return c >= 0xAC00 && c <= 0xD7A3 && (c - 0xAC00) % 28 ? a : b; };
const photoDay = p => dayNum(new Date(p.date + 'T12:00:00'));
const caps = () => st.get('caps', {});
const toMin = t => { const [h,m] = t.split(':').map(Number); return h*60+m; };
function toast(m){ const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(t._t); t._t = setTimeout(() => t.classList.remove('on'), 1900); }
function burst(){ const c = document.createElement('div'); c.className = 'burst'; const col = ['#d9776f','#f3d5cc','#c8a575','#fffdf9','#7d8f86']; for (let i=0;i<60;i++){ const e = document.createElement('i'); e.style.left = Math.random()*100+'%'; e.style.background = col[i%col.length]; e.style.animationDelay = Math.random()*.7+'s'; e.style.transform = `rotate(${Math.random()*360}deg)`; c.appendChild(e);} document.body.appendChild(c); setTimeout(() => c.remove(), 3500); }
function countUp(el, to){ const t0 = performance.now(), dur = 1400; const f = t => { const p = Math.min(1,(t-t0)/dur), e = 1-Math.pow(1-p,4); el.textContent = Math.round(to*e).toLocaleString(); if (p<1) requestAnimationFrame(f); }; requestAnimationFrame(f); }
function bg(el, id, kind='t'){ return photo(id, kind).then(u => { el.style.backgroundImage = `url(${u})`; el.classList.add('ld'); }).catch(() => { delete URLS[id+kind]; return photo(id, kind).then(u => { el.style.backgroundImage = `url(${u})`; el.classList.add('ld'); }).catch(() => el.classList.add('err')); }); }
// 사진 불러오기 큐: 화면 순서대로 동시에 3장씩 (iOS 사파리에서 IntersectionObserver·다단 레이아웃 문제를 피함)
const LQ = []; let LQrun = 0;
function pump(){ while (LQrun < 3 && LQ.length) { const el = LQ.shift(); if (!el.isConnected || el.classList.contains('ld')) continue; LQrun++; bg(el, el.dataset.p, el.dataset.k || 't').finally(() => { LQrun--; pump(); }); } }
const lazy = sel => { $$(sel).forEach(el => { if (!el.classList.contains('ld')) LQ.push(el); }); pump(); };

/* ================= START ================= */
function start(){
  $('#lock').classList.add('hidden'); $('#app').classList.remove('hidden');
  renderHome(); renderDay(); renderQuiz(); renderCards(); renderAwards(); renderBucket(); renderAlbum(); renderWish(); renderMini(); renderEvents(); renderLetters(); renderRank();
  $$('#dock button').forEach(b => b.onclick = () => { haptic(); go(b.dataset.t); });
  $$('[data-go]').forEach(b => b.onclick = () => { if (b.dataset.pane) { switchTab(b.dataset.go); openScreen(b.dataset.pane); } else go(b.dataset.go); });
  $('#scBack').onclick = () => { haptic(); popLayer('screen'); };
  renderHub();
  $('#btnSettings').onclick = settings;
  ROOM = ROOM_PENDING; startSync();
  setInterval(() => { renderSpot(); markStory(); }, 60000);
}
let tabGuard = false;
function go(t, fromBack){ if (curScreen && !fromBack) popLayer('screen'); $$('.tab').forEach(s => s.classList.toggle('on', s.id === 't-'+t)); $$('#dock button').forEach(b => b.classList.toggle('on', b.dataset.t === t)); scrollTo({top:0}); if (t !== 'home' && !fromBack && !history.state) history.pushState({tab:1}, ''); if (t === 'play') renderHub(); }
function pane(p){ openScreen(p); }


/* ================= NAV LAYERS (뒤로가기 = 화면 닫기) ================= */
const LAYERS = []; let ignorePop = 0;
function pushLayer(name, close){ LAYERS.push({name, close}); history.pushState({od: LAYERS.length}, ''); }
function popLayer(name){ // 코드에서 닫을 때
  const i = LAYERS.map(l => l.name).lastIndexOf(name); if (i < 0) return;
  const [l] = LAYERS.splice(i, 1); l.close(); ignorePop++; history.back();
}
window.addEventListener('popstate', () => {
  if (ignorePop) { ignorePop--; return; }
  const l = LAYERS.pop();
  if (l) { l.close(); return; }
  if (!$('#t-home').classList.contains('on') && !$('#app').classList.contains('hidden')) { go('home', true); }
});
const haptic = (ms = 8) => { try { navigator.vibrate && navigator.vibrate(ms); } catch(e) {} };
const SCREEN_T = {quiz:'커플 퀴즈', cards:'질문 카드', awards:'1000일 어워즈', bucket:'다음 1000일', mini:'미니게임', rank:'랭킹', events:'이벤트', letters:'타임캡슐'};
let curScreen = null;
function openScreen(p){
  const el = $('#screen'), pn = $('#p-'+p); if (!pn) return;
  if (curScreen && curScreen !== p) { const old = $('#p-'+curScreen); old.classList.remove('on'); $('#paneStore').appendChild(old); }
  if (!curScreen) pushLayer('screen', closeScreenDom);
  curScreen = p; $('#scTitle').textContent = SCREEN_T[p] || ''; $('#scBody').appendChild(pn); pn.classList.add('on');
  el.classList.remove('hidden','out'); $('#scBody').scrollTop = 0; document.body.classList.add('noscroll');
  ({quiz:renderQuiz, cards:renderCards, awards:renderAwards, bucket:renderBucket, mini:renderMini, rank:renderRank, events:renderEvents, letters:renderLetters})[p]();
}
function switchTab(t){ $$('.tab').forEach(s => s.classList.toggle('on', s.id === 't-'+t)); $$('#dock button').forEach(b => b.classList.toggle('on', b.dataset.t === t)); }
function closeScreenDom(){ const el = $('#screen'); el.classList.add('out'); document.body.classList.remove('noscroll'); setTimeout(() => { if (!curScreen) return; $('#paneStore').appendChild($('#p-'+curScreen)); $('#p-'+curScreen).classList.remove('on'); curScreen = null; el.classList.add('hidden'); el.classList.remove('out'); renderHub(); }, 260); }
const focusLater = el => { if (!el) return; setTimeout(() => { if (el.isConnected && el.offsetParent && el.closest('#screen:not(.hidden), #sheet:not(.hidden), #gameOv:not(.hidden)')) el.focus({preventScroll:true}); }, 60); };

/* ================= PLAY HUB ================= */
function renderHub(){
  const box = $('#hub'); if (!box) return; const [a,b] = names();
  const q = st.get('quiz', {i:0, r:{}}), qN = QZ().length, qi = Math.min(q.i||0, qN);
  const awI = Math.min(st.get('awI', 0), D.awards.length), c2 = st.get('cards2', {n:0}), bk = st.get('bk', {});
  const bkS = bk.stage === 'list' ? '리스트 완성' : bk.open ? '공개 중' : (bk.sA && bk.sB) ? '봉투 2개 도착' : (bk.sA || bk.sB) ? '봉투 1개 봉인됨' : '아직 안 씀';
  const sc = st.get('scores', {log:[]}).log || [], wa = sc.filter(x => x.w==='A').length, wb = sc.filter(x => x.w==='B').length;
  const nextEv = eventList()[0], lt = letters(), ltOpen = lt.filter(l => l.openAt <= isoToday()).length;
  const tile = (p, cls, title, sub, prog) => `<button class="hub-t ${cls}" data-s="${p}"><span class="motif" data-m="${p}"></span><b>${title}</b><em>${sub}</em>${prog != null ? `<i class="hub-p"><i data-w="${prog}"></i></i>` : ''}</button>`;
  box.innerHTML = `<h2 class="hub-h">오늘 같이</h2><div class="hub-grid">
      ${tile('quiz','g1','커플 퀴즈', qi >= qN ? '결과 보기' : `${qi}/${qN} 진행`, qi/qN*100)}
      ${tile('cards','g2','질문 카드', c2.n ? `${c2.n}장 나눴어요` : '한 장씩 뽑기', null)}
      ${tile('awards','g3','1000일 어워즈', awI >= D.awards.length ? '결과 보기' : `${awI}/${D.awards.length} 부문`, awI/D.awards.length*100)}
      ${tile('bucket','g4','다음 1000일', bkS, null)}
    </div>
    <h2 class="hub-h">우리 사진 대결 <small>각자 폰으로</small></h2><div class="hub-row">
      ${[['zoomGame','확대 사진'],['puzzleGame','사진 퍼즐'],['whenGame','언제였을까'],['memoryGame','짝 맞추기 (한 폰)']].map(([g,t],i) => `<button class="hub-pg" data-g="${g}"><span class="pgc-im" data-pp="${i}"></span><b>${t}</b></button>`).join('')}
    </div>
    <h2 class="hub-h">미니게임</h2><div class="hub-list">
      ${[['balance','밸런스 게임','각자 폰으로 몰래 고르고 동시에 공개'],['tele','이심전심','각자 폰으로 쓰고 같은 답이면 성공'],['ten','10초 맞추기','각자 폰으로 도전, 더 가까운 사람 승'],['finger','누가 할래?','한 화면에 둘이 손가락 올리기'],['roulette','돌림판','뭐 먹지 · 벌칙 · 데이트 · 포즈']].map(([g,t,d]) => `<button class="hub-li" data-g="${g}"><span class="hl-ic ${g}"></span><span><b>${t}</b><em>${d}</em></span><i>›</i></button>`).join('')}
    </div>
    <h2 class="hub-h">기록</h2><div class="hub-list">
      <button class="hub-li" data-s="rank"><span class="hl-ic rank"></span><span><b>랭킹</b><em>${esc(a)} ${wa}승 · ${esc(b)} ${wb}승</em></span><i>›</i></button>
      <button class="hub-li" data-s="events"><span class="hl-ic events"></span><span><b>이벤트</b><em>${nextEv ? `${esc(nextEv.t)} ${nextEv.dd===0?'오늘':'D-'+nextEv.dd}` : ''}</em></span><i>›</i></button>
      <button class="hub-li" data-s="letters"><span class="hl-ic letters"></span><span><b>타임캡슐</b><em>${lt.length ? `편지 ${lt.length}통${ltOpen ? ` · ${ltOpen}통 열림` : ''}` : '열리는 날을 정해 편지 묻어두기'}</em></span><i>›</i></button>
    </div>`;
  $$('#hub .motif').forEach(m => m.innerHTML = MOTIF[m.dataset.m] || '');
  $$('#hub .hub-p i').forEach(i => i.style.width = i.dataset.w + '%');
  const pp = shuffle(D.photos); $$('#hub .pgc-im').forEach((el,i) => bg(el, pp[i].id, 't'));
  const G = {finger, roulette, memoryGame, balance:() => startDuel('balance'), tele:() => startDuel('tele'), ten:() => startDuel('ten'), zoomGame:() => startDuel('zoom'), puzzleGame:() => startDuel('puzzle'), whenGame:() => startDuel('when')};
  $$('#hub [data-s]').forEach(x => x.onclick = () => { haptic(); openScreen(x.dataset.s); });
  $$('#hub [data-g]').forEach(x => x.onclick = () => { haptic(); G[x.dataset.g](); });
}

/* ================= HOME ================= */
let slideT = null;
function renderHome(){
  const [a,b] = names();
  $('#heroNames').innerHTML = `${esc(a)}<b>&amp;</b>${esc(b)}`;
  countUp($('#heroDay'), dayNum());
  $('#heroSince').textContent = `${fmt(mid(startStr()))} — 오늘까지`;
  $('#footSince').textContent = pdate(startStr());
  const picks = st.get('heroSet', D.heroSet);
  $('#slides').innerHTML = picks.map(id => `<img data-id="${id}" alt="">`).join('');
  $('#heroDots').innerHTML = picks.map(() => '<i></i>').join('');
  const imgs = $$('#slides img'), ds = $$('#heroDots i');
  imgs.forEach(im => photo(im.dataset.id, 'f').then(u => im.src = u));
  let i = 0; const show = () => { imgs.forEach((im,j) => im.classList.toggle('on', j===i)); ds.forEach((d,j) => d.classList.toggle('on', j===i)); i = (i+1) % imgs.length; };
  clearInterval(slideT); show(); slideT = setInterval(show, 6000);
  $$('.motif').forEach(m => m.innerHTML = MOTIF[m.dataset.m]);
  renderSpot();
  const n = dayNum(), list = [];
  for (let k=100;k<=5000;k+=100) list.push({n:k, l:`${k.toLocaleString()}일`});
  for (let y=1;y<=10;y++) list.push({n:365*y+1, l:`${y}주년`});
  $('#miles').innerHTML = list.filter(x => x.n >= n).sort((x,y) => x.n-y.n).slice(0,3).map(x => { const d = dateOf(x.n); return `<div class="mile"><em>${fmt(d).slice(2)} ${wk(d)}</em><b>${x.l}</b><span>${x.n===n?'오늘':'D-'+(x.n-n)}</span></div>`; }).join('');
  const ps = D.photos.slice().reverse();
  $('#lane').innerHTML = ps.map(p => `<button class="polar" data-id="${p.id}"><div class="im" data-p="${p.id}"></div><span>${esc(caps()[p.id] || pdate(p.date).slice(2))}</span></button>`).join('');
  $$('#lane .polar').forEach(b => b.onclick = () => viewer(b.dataset.id));
  lazy('#lane .im');
}
function renderSpot(){
  const n = dayNum(), el = $('#spot');
  if (n === 1000) {
    const cur = currentStop();
    el.innerHTML = `<p class="k">오늘이 1000일</p><h3>천 번의 하루를 함께했어요</h3><p>${cur ? `지금은 <b class="ink">${esc(cur.name)}</b> 시간이에요.` : '오늘 하루는 1000일 탭의 순서대로 천천히.'}</p><div class="row"><button class="pill rose" id="spGo">오늘 일정</button><button class="pill soft" id="spPlay">같이 하기</button></div>`;
  } else if (n < 1000) {
    const d = dateOf(1000);
    const pc = Math.min(1, n/1000), C = 2*Math.PI*44;
    el.innerHTML = `<div class="ring"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="44" class="tr"/><circle cx="50" cy="50" r="44" class="pg" stroke-dasharray="${C}" stroke-dashoffset="${C*(1-pc)}"/></svg><span>${Math.round(pc*1000)/10}%</span></div><p class="k">1000일까지</p><div class="cd"><b>${1000-n}</b><span>일 남았어요</span></div><p>${fmt(d)} ${wk(d)}요일 · 용리단길에서 페어몬트까지, 하루 계획은 준비돼 있어요.</p><div class="row"><button class="pill" id="spGo">하루 일정 보기</button><button class="pill soft" id="spPlay">미리 할 일</button></div>`;
  } else {
    const q = D.cards[(n*7) % D.cards.length];
    el.innerHTML = `<p class="k">오늘의 질문 · D+${n.toLocaleString()}</p><h3>${esc(q)}</h3><p>매일 하나씩 바뀌어요. 오늘 밤 서로에게 물어봐요.</p>`;
  }
  const g = $('#spGo'), p = $('#spPlay');
  if (g) g.onclick = () => go('day');
  if (p) p.onclick = () => { if (n < 1000) { go('day'); $('#prepWrap').classList.add('open'); } else go('play'); };
}

/* ================= DAY ================= */
const emo = {taxi:'🚕',hotel:'🏨',food:'🥖',museum:'🏛️',cafe:'🧸',photo:'📸',dinner:'🥂',cake:'🎂',gift:'💌',movie:'🎬',game:'🎲'};
function currentStop(){ const now = new Date(); if (dayNum(now) !== 1000) return null; const m = now.getHours()*60 + now.getMinutes(); let c = null; D.schedule.filter(s => !s.move).forEach(s => { if (toMin(s.t) <= m) c = s; }); return c; }
function renderDay(){
  const d = dateOf(1000);
  $('#daySub').textContent = `${fmt(d)} ${wk(d)}요일 · 용리단길 → 페어몬트 앰배서더`;
  const pr = st.get('prep', {});
  $('#prepList').innerHTML = D.prep.map((p,i) => `<li data-i="${i}" class="${pr[i]?'on':''}"><span class="w">${esc(p.w)}</span><span class="t">${esc(p.t)}</span><span class="c">${ic.check}</span></li>`).join('');
  const upd = () => { const s = st.get('prep',{}); const c = D.prep.filter((_,i) => s[i]).length; $('#prepCount').textContent = `${c}/${D.prep.length}`; };
  $$('#prepList li').forEach(li => li.onclick = () => { const s = st.get('prep',{}); s[li.dataset.i] = !s[li.dataset.i]; st.set('prep', s); li.classList.toggle('on'); upd(); });
  upd();
  $('#prepToggle').onclick = () => $('#prepWrap').classList.toggle('open');
  const dn = st.get('done', {});
  $('#story').innerHTML = D.schedule.map((s,i) => s.move
    ? `<li class="move">${ic.car}${esc(s.t)} · ${esc(s.name)}</li>`
    : `<li class="stop ${dn[i]?'done':''}" data-i="${i}" data-t="${s.t}"><span class="tm">${s.t}</span><div class="card">
        <button class="head" data-tg><span class="ico">${IC[s.ico]||''}</span><span><div class="nm">${esc(s.name)}</div><div class="ds">${esc(s.desc)}</div></span><span class="chk" data-ck>${ic.check}</span></button>
        <div class="body"><div class="inner">
          ${s.play ? `<h5>여기서 할 것</h5><ul class="todo">${s.play.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
          ${s.route ? `<h5>도는 순서</h5><ul class="todo">${s.route.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
          ${s.note ? `<p class="note">${esc(s.note)}</p>` : ''}
          <div class="acts">${s.map ? `<a class="pill soft" href="https://map.naver.com/p/search/${encodeURIComponent(s.map)}" target="_blank" rel="noopener noreferrer">지도</a>` : ''}${s.tel ? `<a class="pill soft" href="tel:${s.tel}">전화</a>` : ''}${s.link ? `<button class="pill rose" data-link="${s.link}">${esc(s.linkLabel)}</button>` : ''}</div>
        </div></div></div></li>`).join('');
  $$('#story .stop').forEach(li => {
    li.querySelector('[data-tg]').onclick = e => { if (e.target.closest('[data-ck]')) { const s = st.get('done',{}); s[li.dataset.i] = !s[li.dataset.i]; st.set('done', s); li.classList.toggle('done'); prog(); return; } li.classList.toggle('open'); };
    const l = li.querySelector('[data-link]'); if (l) l.onclick = () => { switchTab('play'); openScreen(l.dataset.link); };
  });
  const mv = D.movies;
  $('#movies').innerHTML = `<p class="k">오늘 밤 영화</p><h3>${esc(mv[0].t)}</h3><p>${esc(mv[0].d)}</p><div class="more">${mv.slice(1).map(m => `<span>${esc(m.t)}</span>`).join('')}</div>`;
  markStory(); prog();
}
function prog(){ const all = $$('#story .stop'), d = all.filter(x => x.classList.contains('done')).length; const p = Math.round(d/all.length*100); $('#dayBar').style.width = p + '%'; $('#dayPct').textContent = `${d}/${all.length}`; }
function markStory(){
  const cur = currentStop(), nc = $('#nowCard');
  $$('#story .stop').forEach(li => li.classList.toggle('cur', !!cur && li.dataset.t === cur.t));
  if (cur) { const li = $(`#story .stop[data-t="${cur.t}"]`); li && li.classList.add('open'); nc.classList.remove('hidden'); nc.innerHTML = `<p class="k">지금 · ${cur.t}</p><h3>${esc(cur.name)}</h3><p>${esc((cur.play||[])[0] || cur.desc)}</p>`; }
  else { nc.classList.add('hidden'); const f = $('#story .stop'); if (f && !$('#story .stop.open')) f.classList.add('open'); }
}

/* ================= QUIZ (fast flow) ================= */
const QZ = () => st.get('quizSet', null) || D.quiz;
function newQuizSet(){ const pool = (D.quizPool || D.quiz).slice(); for (let i = pool.length-1; i > 0; i--) { const j = Math.floor(Math.random()*(i+1)); [pool[i],pool[j]] = [pool[j],pool[i]]; } st.set('quizSet', pool.slice(0,10)); }
// 번갈아 맞히기: 짝수 문제는 B가, 홀수 문제는 A가 답함. 입력 → 엔터 → 맞았어? ⭕/❌ → 자동 다음
function quizWho(i){ return i % 2 === 0 ? 'B' : 'A'; }
function renderQuiz(){
  const [a,b] = names(), q = st.get('quiz', {i:0, r:{}, ans:{}}), N = QZ().length, box = $('#p-quiz');
  q.ans = q.ans || {};
  const sa = Object.values(q.r).filter(x => x==='A').length, sb = Object.values(q.r).filter(x => x==='B').length;
  const nm = k => k === 'A' ? a : b;
  const board = `<div class="board mini-board"><div class="p ${sa>sb?'lead':''}"><b id="scA">${sa}</b><span>${esc(a)}</span></div><div class="dots-run">${QZ().map((_,i) => `<i class="${i===q.i?'on':q.r[i]==='N'?'x':q.r[i]?'ok':''}"></i>`).join('')}</div><div class="p ${sb>sa?'lead':''}"><b id="scB">${sb}</b><span>${esc(b)}</span></div></div>`;
  if (q.i >= N) {
    const tie = sa === sb, loser = sa < sb ? 'A' : 'B'; if (!q.rec) { q.rec = 1; st.set('quiz', q); recordGame('quiz', sa, sb); }
    box.innerHTML = board + `<div class="flow-card result"><div class="trophy">${tie?'🤝':'🏆'}</div><h3>${tie ? '무승부!<br>벌칙은 둘 다' : `오늘 밤 벌칙은<br><span class="rose">${esc(nm(loser))}</span>`}</h3><p>${sa} : ${sb}</p>${tie ? '' : `<button class="pill rose" id="lwIssue">${esc(nm(loser))}에게 소원권 받기</button>`}</div>
      <div class="recap">${QZ().map((t,i) => `<div class="rc ${q.r[i]==='N'?'x':q.r[i]?'ok':''}"><small>Q${i+1} · ${esc(nm(quizWho(i)))}</small><p>${esc(t)}</p><b>${esc(q.ans[i] || '—')}</b></div>`).join('')}</div>
      <div class="navrow center"><button id="qReset">새 문제로 한 판 더</button></div>`;
    if (!tie) bindLoser(loser, '퀴즈 승자 소원 하나');
    $('#qReset').onclick = () => { newQuizSet(); st.set('quiz', {i:0, r:{}, ans:{}, gen: Date.now()}); renderQuiz(); };
    return;
  }
  const who = quizWho(q.i), asker = who === 'A' ? 'B' : 'A';
  box.innerHTML = board + `<div class="flow-card q-card" id="qCard"><p class="q-who"><b>${esc(nm(asker))}</b>${josa(nm(asker),'이','가')} 묻고 <b>${esc(nm(who))}</b>${josa(nm(who),'이','가')} 맞혀요</p><span class="q-no">${String(q.i+1).padStart(2,'0')}</span><h3>${esc(QZ()[q.i])}</h3>
     <form class="quick" id="qForm" autocomplete="off"><input id="qIn" maxlength="30" placeholder="${esc(nm(who))}의 답" value="${esc(q.ans[q.i]||'')}" enterkeyhint="done"><button aria-label="입력"><svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button></form>
     <div class="judge hidden" id="judge"><p>${esc(nm(asker))}, 맞았어?</p><div><button class="j-o" data-j="1">맞았어</button><button class="j-x" data-j="0">땡</button></div></div></div>
    <div class="navrow"><button id="qBack">이전</button><button id="qSkip">말로 하고 넘기기</button></div>`;
  const myQ = me(), isAns = myQ === who || window.qProxy, isAsk = myQ === asker || window.qProxy;
  const inp = $('#qIn');
  const showJudge = () => { const v = inp.value.trim(); q.ans[q.i] = v; st.set('quiz', q); $('#qForm').classList.add('done'); $('#judge').classList.remove('hidden'); inp.blur(); };
  $('#qForm').onsubmit = e => { e.preventDefault(); showJudge(); };
  if (q.ans[q.i]) { showJudge(); if (!isAsk) { $('#judge').innerHTML = `<p>${esc(nm(asker))}${josa(nm(asker),'이','가')} 채점 중…</p><div class="typing"><i></i><i></i><i></i></div>`; } }
  else if (!isAns) { $('#qForm').outerHTML = `<div class="wait-row"><div class="typing"><i></i><i></i><i></i></div><span>${esc(nm(who))}${josa(nm(who),'이','가')} 답 쓰는 중</span></div><button class="link-btn" id="qProxy">옆에 있으면 여기서 대신 쓰기</button>`; $('#qProxy').onclick = () => { window.qProxy = true; renderQuiz(); }; }
  else focusLater(inp);
  const next = ok => { window.qProxy = false; q.r[q.i] = ok ? who : 'N'; q.i++; st.set('quiz', q); const c = $('#qCard'); c.classList.add(ok ? 'fly-ok' : 'fly-x'); if (ok) { const el = $('#sc'+who); el.textContent = +el.textContent + 1; el.parentElement.classList.add('pop'); }
    setTimeout(() => { renderQuiz(); if (q.i >= N) burst(); }, 380); };
  $$('#judge [data-j]').forEach(x => x.onclick = () => next(x.dataset.j === '1'));
  $('#qSkip').onclick = () => { $('#judge').classList.remove('hidden'); $('#qForm').classList.add('done'); };
  $('#qBack').onclick = () => { if (!q.i) return; q.i--; delete q.r[q.i]; st.set('quiz', q); renderQuiz(); };
}

/* ================= CARDS (30분 플레이) ================= */
const DECKS = {
  '추억': ['나를 처음 봤을 때 첫인상은 어땠어?','"아, 이 사람이다" 싶었던 순간은 언제야?','1000일 중에 제일 다시 돌아가고 싶은 하루는?','우리가 제일 많이 웃었던 날은 언제였을까?','처음 손잡았던 날 기억나? 그때 무슨 생각했어?','우리 첫 여행에서 제일 기억에 남는 장면은?','나한테 처음 반한 포인트는 뭐야?','사귀기 전에 나 때문에 설렜던 순간 있어?','우리가 처음 싸웠던 날 기억나? 지금 생각하면?','내가 해준 것 중에 아직도 기억나는 작은 일은?','같이 먹은 음식 중에 최고의 한 끼는?','우리 사진 중에 제일 좋아하는 사진은?','연애 초반의 나와 지금의 나, 뭐가 달라졌어?','나랑 있을 때 제일 편했던 순간은?','우리만 아는 웃긴 사건 하나 꺼내봐','처음 우리 집 근처에 왔던 날 기억나?','비 오는 날 우리 데이트 중에 기억나는 거 있어?','내가 처음 울었던 걸 본 날 기억나?','우리 첫 기념일에 뭐 했는지 기억나?','같이 본 것 중에 제일 좋았던 풍경은?'],
  '설렘': ['요즘 나한테 제일 설렜던 순간은?','나만 아는 너의 귀여운 모습은?','내가 어떤 옷 입었을 때 제일 좋아?','나를 한 단어로 표현하면?','나한테 들었던 말 중에 제일 좋았던 말은?','내 목소리가 제일 좋을 때는 언제야?','지금 나한테 해주고 싶은 말 한마디','나랑 데이트하기 전날 무슨 생각해?','내가 제일 멋있어 보였던 순간은?','우리 커플을 노래 제목으로 표현하면?','나한테 한 번 더 듣고 싶은 말이 있다면?','오늘 내 모습 중에 제일 좋은 점은?','내 습관 중에 은근 좋아하는 거 있어?','나 생각하면 떠오르는 색깔은?','내가 연락했을 때 제일 기분 좋은 타이밍은?','나랑 걷는 거 좋아? 어디 걷는 게 제일 좋아?','내 사진 중에 몰래 저장해둔 거 있어?','내가 어떻게 불러줄 때 제일 좋아?'],
  '솔직': ['말은 못 했지만 고마웠던 순간이 있어?','나한테 서운했는데 말 못 했던 적 있어?','나한테 바라는 거 딱 하나만 말해봐','우리가 더 잘 맞으려면 뭘 하면 좋을까?','싸울 때 내가 어떻게 해주면 빨리 풀려?','요즘 제일 힘든 거 하나만 말해줄래?','내가 고쳤으면 하는 작은 습관 하나','내가 몰라줘서 아쉬웠던 노력이 있어?','나 때문에 생긴 너의 새로운 습관이나 취향은?','나랑 있으면서 포기한 거 있어?','요즘 나한테 제일 고마운 건?','혼자만의 시간이 필요할 땐 어떻게 말해줄래?','우리 연애에서 꼭 지키고 싶은 규칙 하나','내가 제일 미안했던 날은 언제였어?','나한테 질투 났던 적 있어?','내가 너를 위로해줬던 말 중에 기억나는 거 있어?'],
  '미래': ['10년 뒤 우리는 어떤 하루를 보내고 있을까?','같이 살게 되면 꼭 하고 싶은 것은?','우리 집 인테리어 하나만 정한다면?','같이 키우고 싶은 반려동물은?','5년 안에 같이 가고 싶은 나라는?','나이 들어서 같이 하고 싶은 취미는?','우리 둘이 가게를 낸다면 무슨 가게?','내년 이맘때 우리는 뭐 하고 있을까?','우리만의 기념일 전통 하나 만든다면?','언젠가 같이 배우고 싶은 것은?','은퇴하면 어디서 살고 싶어?','2000일에는 뭐 하고 싶어?','같이 꼭 보고 싶은 공연이나 경기는?','우리 둘만의 여행 루틴을 만든다면?'],
  '취향': ['무인도에 딱 하나 가져간다면?','평생 한 가지 음식만 먹는다면?','초능력 하나 가질 수 있다면?','다시 태어나면 뭘로 태어나고 싶어?','제일 좋아하는 계절과 이유는?','최근에 빠진 노래 하나 들려줘','인생 영화 하나만 고른다면?','돈 걱정 없으면 하루를 어떻게 보낼래?','스트레스 풀리는 나만의 방법은?','요즘 갖고 싶은 거 하나','어릴 때 꿈은 뭐였어?','제일 자신 있는 요리는?','혼자 가장 하고 싶은 여행지는?','아침형이야 저녁형이야? 이유는?','제일 좋아하는 냄새는?','최고의 비 오는 날 메뉴는?'],
  '상상': ['우리가 처음부터 친구였다면 어땠을까?','하루 동안 서로 몸이 바뀌면 뭐 할래?','타임머신이 있다면 우리 언제로 갈래?','내가 연예인이라면 어떤 장르일 것 같아?','우리 연애가 드라마라면 제목은?','좀비 세상에서 우리 역할은?','내가 동물이라면 뭘 것 같아?','우리 커플 굿즈를 만든다면?','1억이 생기면 우리 뭐 할까?','나를 게임 캐릭터로 만들면 스킬은?','우리가 고등학교 같은 반이었다면?','내가 갑자기 투명인간이 되면 제일 먼저 뭐 할 것 같아?','우리 둘이 예능에 나간다면 무슨 프로?'],
  '웃긴': ['내 흑역사 중에 아는 거 하나 말해봐','내 잠버릇 중에 제일 웃긴 거','내가 제일 웃겼던 말실수는?','나 따라하기 1개 해봐','내가 제일 못생기게 나온 사진은?','내가 술 마시면 어떻게 돼?','우리 둘 중에 누가 더 길치야? 증거는?','내가 제일 이상하게 먹는 음식 조합은?','내 성대모사 해봐','내가 제일 쓸데없이 진지했던 순간은?'],
  '연애관': ['좋은 연애는 뭐라고 생각해?','연인 사이에 꼭 필요한 한 가지는?','기념일은 어떻게 챙기는 게 좋아?','연락은 얼마나 자주가 딱 좋아?','싸운 날 꼭 지키고 싶은 거 있어?','서로의 친구들과는 어떻게 지내고 싶어?','오래 사귀어도 지키고 싶은 설렘 하나','우리 연애에서 제일 잘하고 있는 점은?','사랑한다는 걸 제일 잘 느끼는 순간은?','우리 커플 규칙을 3개 만든다면?']
};
const MISSIONS = ['10초 동안 눈 마주치기 (웃으면 다시)','서로 칭찬 3개씩 번갈아 말하기','지금 바로 셀카 한 장 찍기','상대 손 잡고 우리 노래 한 소절','상대가 고른 이모티콘으로만 대화 1분','서로의 첫인상 성대모사 하기','지금 상대에게 소원권 1장 발급하기','"사랑해"를 3가지 말투로 말하기','상대의 좋은 점 5초 안에 3개','오늘 데이트 베스트 순간 하나씩','서로 별명 새로 지어주기','30초 동안 꼭 안아주기','상대 얼굴 10초 보고 그리기','서로 오늘 사진 한 장씩 골라 서로에게 보내기','상대 장점으로 삼행시 짓기','둘이 같은 포즈로 사진 찍기','서로 손 사진 찍기','눈 감고 상대 손 찾기','상대가 좋아하는 노래 1절 같이 듣기','"고마워" 이유 붙여서 3번 말하기','다음 데이트 장소 지금 정하기','상대 머리 쓰다듬어주기 10초','폰 내려놓고 1분 동안 대화만 하기','서로에게 한 줄 편지 쓰기 (메모장)','같이 하트 만들고 사진 찍기'];
const deckCards = cat => cat === '전체' ? Object.entries(DECKS).flatMap(([c,l]) => l.map(q => ({c, q}))).concat(st.get('myCards', []).map(q => ({c:'우리', q})))
  : cat === '우리' ? st.get('myCards', []).map(q => ({c:'우리', q})) : (DECKS[cat] || []).map(q => ({c:cat, q}));
const allCards = () => deckCards('전체').map(x => x.q);
function renderCards(){
  const [a,b] = names(), box = $('#p-cards');
  const c = st.get('cards2', {cat:'전체', seen:{}, cur:null, n:0, m:0, pass:3, first:'B', mission:null});
  const cats = ['전체', ...Object.keys(DECKS), ...(st.get('myCards', []).length ? ['우리'] : [])];
  const list = deckCards(c.cat); c.seen[c.cat] = c.seen[c.cat] || [];
  const nm = k => k === 'A' ? a : b;
  box.innerHTML = `<div class="deck-cats" id="dCats">${cats.map(k => `<button data-c="${k}" class="${k===c.cat?'on':''}">${k}<em>${deckCards(k).length}</em></button>`).join('')}</div>
    <div class="play-stat"><span><b>${c.n}</b>장 나눴어요</span><span><b>${c.m}</b>개 미션</span><span>패스 <b>${c.pass}</b></span></div>
    <div class="deck" id="deck"><div class="dcard back2"><div class="face front"></div></div><div class="dcard back1"><div class="face front"></div></div>
      <div class="dcard" id="top"><div class="face front"><div class="orn">?</div><p>질문 카드</p><small>눌러서 한 장 뽑기</small></div><div class="face backf" id="cBack"><span class="c-tag" id="cTag"></span><p class="no" id="cNo"></p><h3 id="cQ"></h3><p class="c-first" id="cFirst"></p></div></div></div>
    <div class="ans-row hidden" id="ansRow">
      <form class="quick sm" data-k="A" autocomplete="off"><span>${esc(a)}</span><input maxlength="80" placeholder="한 줄 대답" enterkeyhint="next"><button type="button" class="star" data-star="A" aria-label="명대사">★</button></form>
      <form class="quick sm" data-k="B" autocomplete="off"><span>${esc(b)}</span><input maxlength="80" placeholder="한 줄 대답" enterkeyhint="done"><button type="button" class="star" data-star="B" aria-label="명대사">★</button></form>
    </div>
    <div class="mission-act hidden" id="misAct"><button class="pill rose" id="misDone">했어요!</button><button class="pill soft" id="misSkip">다음에</button></div>
    <div class="deck-ft"><button class="pill" id="cNext">다음 카드 →</button><button class="pill soft" id="cPass">패스</button><button class="pill soft sq" id="cAdd" aria-label="질문 추가">+</button></div>
    <p class="deck-left" id="cLeft"></p>
    <div class="deck-links"><button class="link-btn" id="cLog">우리의 대답 (${Object.keys(st.get('cardLog', {})).length})</button><button class="link-btn" id="cStar">명대사 (${st.get('stars', []).length})</button><button class="link-btn" id="cReset">새로 시작</button></div>`;
  const top = $('#top'), save = () => st.set('cards2', c);
  const left = () => { const l = list.length - c.seen[c.cat].length; $('#cLeft').textContent = !list.length ? '이 카테고리에 카드가 없어요' : l > 0 ? `${c.cat} 남은 카드 ${l}장 · 카드를 옆으로 밀어도 넘어가요` : `${c.cat} 카드를 다 봤어요 · 다음을 누르면 다시 섞어요`; };
  const showQ = () => {
    $('#cBack').classList.toggle('mis', !!c.mission);
    if (c.mission) { $('#cTag').textContent = '미션'; $('#cNo').textContent = '둘이 같이'; $('#cQ').textContent = c.mission; $('#cFirst').textContent = ''; $('#ansRow').classList.add('hidden'); $('#misAct').classList.remove('hidden'); return; }
    const it = c.cur; if (!it) return;
    $('#cTag').textContent = it.c; $('#cNo').textContent = `No. ${String(c.n).padStart(2,'0')}`; $('#cQ').textContent = it.q;
    $('#cFirst').textContent = `${nm(c.first)}${josa(nm(c.first),'이','가')} 먼저 대답해요`;
    $('#misAct').classList.add('hidden'); $('#ansRow').classList.remove('hidden');
    const L = st.get('cardLog', {})[it.q] || {}; const S = st.get('stars', []);
    const order = c.first === 'A' ? ['A','B'] : ['B','A'];
    const rows = $$('#ansRow form'); order.forEach((k,i) => { const f = rows.find(r => r.dataset.k === k); $('#ansRow').appendChild(f); });
    $$('#ansRow form').forEach(f => { const v = L[f.dataset.k] || ''; f.querySelector('input').value = v; f.classList.toggle('saved', !!v); f.querySelector('.star').classList.toggle('on', S.some(s => s.q === it.q && s.k === f.dataset.k)); });
  };
  const flipTo = fn => { if (top.classList.contains('flip')) { top.classList.add('out'); setTimeout(() => { top.style.transition = 'none'; top.classList.remove('out','flip'); void top.offsetWidth; top.style.transition = ''; fn(); showQ(); setTimeout(() => top.classList.add('flip'), 40); }, 360); } else { fn(); showQ(); top.classList.add('flip'); } };
  const draw = (counted = true) => {
    if (!list.length) return toast('카드가 없어요');
    flipTo(() => {
      if (counted && c.n > 0 && c.n % 6 === 0 && !c.mission && c.lastMis !== c.n) { c.mission = MISSIONS[Math.floor(Math.random()*MISSIONS.length)]; c.lastMis = c.n; save(); return; }
      c.mission = null;
      let pool = list.filter(x => !c.seen[c.cat].includes(x.q)); if (!pool.length) { c.seen[c.cat] = []; pool = list; }
      const pick = pool[Math.floor(Math.random()*pool.length)];
      c.cur = pick; c.seen[c.cat].push(pick.q); if (counted) { c.n++; c.first = c.first === 'A' ? 'B' : 'A'; } save();
    });
    setTimeout(() => { const s = $('.play-stat'); if (s) s.innerHTML = `<span><b>${c.n}</b>장 나눴어요</span><span><b>${c.m}</b>개 미션</span><span>패스 <b>${c.pass}</b></span>`; }, 400);
  };
  top.onclick = () => { if (!top.classList.contains('flip')) draw(); };
  window.__cardDraw = () => { const L = st.get('cardLog', {})[c.cur && c.cur.q] || {}; if (c.cur && L.A && L.B && !c.mission) draw(); };
  let x0 = null; top.addEventListener('touchstart', e => x0 = e.touches[0].clientX, {passive:true}); top.addEventListener('touchend', e => { if (x0 != null && Math.abs(e.changedTouches[0].clientX - x0) > 50 && top.classList.contains('flip')) draw(); x0 = null; });
  $$('#dCats button').forEach(x => x.onclick = () => { c.cat = x.dataset.c; c.mission = null; c.cur = null; save(); renderCards(); });
  $$('#ansRow form').forEach(f => f.onsubmit = e => { e.preventDefault(); if (!c.cur) return; const v = f.querySelector('input').value.trim(); const L = st.get('cardLog', {}); const k = c.cur.q; L[k] = L[k] || {}; L[k][f.dataset.k] = v; L[k].t = Date.now(); st.set('cardLog', L); f.classList.toggle('saved', !!v);
    const fs2 = $$('#ansRow form'), idx = fs2.indexOf(f), nxt = fs2[idx+1]; const both = L[k].A && L[k].B;
    if (both) { f.querySelector('input').blur(); const otherOn = Date.now() - (lastSeen[other(me())]||0) < 70000; if (me() === 'A' || !otherOn) setTimeout(() => draw(), 350); } else if (nxt && !nxt.querySelector('input').value) nxt.querySelector('input').focus(); else { f.querySelector('input').blur(); toast('상대 대답을 기다려요'); } });
  $$('#ansRow .star').forEach(s => s.onclick = () => { if (!c.cur) return; const k = s.dataset.star, inp = s.parentElement.querySelector('input'), v = inp.value.trim(); if (!v) return toast('대답을 먼저 써요'); let S = st.get('stars', []); const ex = S.findIndex(x => x.q === c.cur.q && x.k === k); if (ex >= 0) { S.splice(ex,1); s.classList.remove('on'); } else { S.push({q:c.cur.q, k, a:v, t:Date.now()}); s.classList.add('on'); toast('명대사로 저장했어요'); } st.set('stars', S); });
  $('#misDone').onclick = () => { c.m++; c.mission = null; save(); burst(); draw(false); };
  $('#misSkip').onclick = () => { c.mission = null; save(); draw(false); };
  $('#cNext').onclick = () => draw();
  $('#cPass').onclick = () => { if (!top.classList.contains('flip') || c.mission) return draw(); if (c.pass <= 0) return toast('패스를 다 썼어요'); c.pass--; save(); toast(`패스! 남은 패스 ${c.pass}`); draw(false); };
  $('#cAdd').onclick = () => sheet(`<h3>우리만의 질문</h3><form id="nqF" class="quick" autocomplete="off"><input id="nq" maxlength="60" placeholder="예: 우리 다음 여행은 어디로?"><button aria-label="추가"><svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg></button></form><p class="fine">'우리' 카테고리에 모여요</p>`, () => { $('#nq').focus(); $('#nqF').onsubmit = e => { e.preventDefault(); const v = $('#nq').value.trim(); if (!v) return; const m = st.get('myCards', []); m.push(v); st.set('myCards', m); closeSheet(); toast('카드에 넣었어요'); renderCards(); }; });
  $('#cLog').onclick = () => { const L = st.get('cardLog', {}); const ks = Object.keys(L).sort((x,y) => (L[y].t||0) - (L[x].t||0));
    sheet(`<h3>우리의 대답</h3>${ks.length ? ks.map(k => `<div class="log"><p>${esc(k)}</p>${L[k].A?`<div><small>${esc(a)}</small><b>${esc(L[k].A)}</b></div>`:''}${L[k].B?`<div><small>${esc(b)}</small><b>${esc(L[k].B)}</b></div>`:''}</div>`).join('') : '<p class="fine">아직 남긴 대답이 없어요</p>'}`); };
  $('#cStar').onclick = () => { const S = st.get('stars', []).slice().reverse();
    sheet(`<h3>오늘의 명대사</h3>${S.length ? S.map(s => `<div class="quote"><b>“${esc(s.a)}”</b><span>${esc(nm(s.k))} · ${esc(s.q)}</span></div>`).join('') : '<p class="fine">대답 옆 ★을 누르면 여기에 모여요</p>'}`); };
  $('#cReset').onclick = () => { if (!confirm('카드 진행(장수·패스·미션)을 새로 시작할까요? 대답 기록은 남아요')) return; st.set('cards2', {cat:c.cat, seen:{}, cur:null, n:0, m:0, pass:3, first:'B', mission:null}); renderCards(); };
  if (c.mission || (c.cur && c.cur.q)) { showQ(); top.classList.add('flip'); }
  left();
}

/* ================= AWARDS (fast flow) ================= */
const norm = s => (s||'').replace(/\s+/g,'').toLowerCase();
const ROMAN = ['I','II','III','IV','V','VI','VII','VIII','IX','X','XI','XII'];
function renderAwards(){
  const [a,b] = names(), box = $('#p-awards'), s = st.get('aw', {}), N = D.awards.length;
  let i = st.get('awI', 0);
  const nm = k => k === 'A' ? a : b;
  if (i >= N) {
    const same = D.awards.filter((_,k) => s[k] && norm(s[k].A) === norm(s[k].B)).length;
    box.innerHTML = `<div class="flow-card result"><div class="trophy">🥂</div><h3>1000일 어워즈</h3><p>${N}개 부문 중 ${same}개 같은 답</p></div>
      <div class="recap">${D.awards.map((w,k) => { const r = s[k] || {}; const m = norm(r.A) === norm(r.B) && r.A; return `<div class="rc aw-rc ${m?'ok':''}"><small>${esc(w.t)}</small><div class="two-ans"><span><em>${esc(a)}</em>${esc(r.A||'—')}</span><span><em>${esc(b)}</em>${esc(r.B||'—')}</span></div></div>`; }).join('')}</div>
      <div class="navrow center"><button id="awReset">처음부터 다시</button></div>`;
    $('#awReset').onclick = () => { st.set('aw', {gen: Date.now()}); st.set('awI', 0); renderAwards(); };
    return;
  }
  const w = D.awards[i], r = s[i] = s[i] || {};
  const mine = me(), oth = other(mine);
  const stage = !r[mine] ? mine : !r[oth] ? (window.awProxy ? oth : 'W') : 'R';
  if (stage === 'W') {
    box.innerHTML = `<div class="aw-steps">${D.awards.map((_,k) => `<i class="${k===i?'on':k<i?'ok':''}"></i>`).join('')}</div><div class="flow-card pass"><span class="medal big">${ROMAN[i]}</span><p>${esc(w.t)}</p><h3>${esc(nm(oth))}${josa(nm(oth),'이','가')} 쓰는 중…</h3><div class="typing"><i></i><i></i><i></i></div><button class="link-btn" id="awProxy">옆에 있으면 여기서 대신 쓰기</button></div>`;
    $('#awProxy').onclick = () => { window.awProxy = true; renderAwards(); };
    return;
  }
  const head = `<div class="aw-steps">${D.awards.map((_,k) => `<i class="${k===i?'on':k<i?'ok':''}"></i>`).join('')}</div>`;
  if (stage === 'R') {
    const same = norm(r.A) === norm(r.B);
    box.innerHTML = head + `<div class="flow-card aw-card reveal-in"><span class="medal big">${ROMAN[i]}</span><h3>${esc(w.t)}</h3><p class="sub">${esc(w.d)}</p>
      <div class="reveal2"><div class="rv-l"><small>${esc(a)}</small><b>${esc(r.A)}</b></div><div class="rv-r"><small>${esc(b)}</small><b>${esc(r.B)}</b></div></div>
      <p class="res">${same ? '같은 답, 건배!' : '다른 답 · 왜 그건지 얘기해요'}</p><button class="pill" id="awNext">${i === N-1 ? '결과 보기' : '다음 부문 →'}</button></div>`;
    if (same) burst();
    $('#awNext').onclick = () => { window.awProxy = false; st.set('awI', i+1); renderAwards(); };
    return;
  }
  const otherK = stage === 'A' ? 'B' : 'A';
  box.innerHTML = head + `<div class="flow-card aw-card"><span class="medal big">${ROMAN[i]}</span><h3>${esc(w.t)}</h3><p class="sub">${esc(w.d)}</p>
    <p class="q-who"><b>${esc(nm(stage))}</b> 차례 · ${esc(nm(otherK))}${josa(nm(otherK),'은','는')} 보지 않기</p>
    <form class="quick" id="awF" autocomplete="off"><input id="awIn" maxlength="30" placeholder="${esc(nm(stage))}의 수상작" enterkeyhint="done"><button aria-label="입력"><svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button></form></div>
    <div class="navrow"><button id="awBack">${i ? '이전 부문' : ''}</button><button id="awSkipAll">결과로</button></div>`;
  focusLater($('#awIn'));
  $('#awF').onsubmit = e => { e.preventDefault(); const v = $('#awIn').value.trim(); if (!v) return; r[stage] = v; st.set('aw', s); $('#awIn').blur();
    window.awProxy = false; renderAwards(); };
  $('#awBack').onclick = () => { if (i) { st.set('awI', i-1); renderAwards(); } };
  $('#awSkipAll').onclick = () => { st.set('awI', N); renderAwards(); };
}

/* ================= NEXT 1000 (30분 플레이) ================= */
const IDEA_CATS = {
  '여행': ['제주도 한 달 살기','일본 소도시 기차 여행','바다 보이는 숙소에서 일출 보기','캠핑카 타고 1박','유럽 크리스마스 마켓','국내 섬 투어','부모님 모시고 여행','오로라 보러 가기','벚꽃 시즌 경주','겨울 온천 여행','해외에서 생일 보내기','기차 타고 부산 당일치기'],
  '도전': ['같이 10km 마라톤 완주','스쿠버다이빙 자격증','번지점프 or 스카이다이빙','둘이 영상 브이로그 10편','커플 바디프로필','등산 명산 5곳','서핑 배우기','하루에 만 보 한 달 챌린지','둘이 요리 대회 열기','밤새 영화 마라톤'],
  '일상': ['매주 일요일 브런치 데이트','한 달에 한 번 편지 쓰기','같이 운동 루틴 만들기','동네 단골집 만들기','폰 없이 하루 보내기','같이 책 읽고 얘기하기','같이 장 보고 요리하기','매일 잠들기 전 통화 5분','주말 아침 산책'],
  '기념': ['매년 같은 장소에서 사진 찍기','1주년마다 타임캡슐 편지','커플링 맞추기','우리만의 기념일 만들기','100일마다 작은 선물 교환','2000일 파티 열기','우리 사진으로 앨범 만들기'],
  '배움': ['같이 요리 클래스','커플 댄스 배우기','도자기 원데이 클래스','외국어 하나 같이 공부','악기 배워서 합주','와인 공부','필름카메라 배우기','꽃꽂이 원데이 클래스'],
  '함께': ['같이 살 집 구하기','반려식물 키우기','양가 가족 모임','둘이 모은 돈으로 큰 선물','봉사활동 같이 하기','둘만의 플레이리스트 100곡','같이 적금 들기','친구들 초대해서 집들이']
};
const WHEN = [['soon','이번 계절'],['year','1년 안에'],['k','1000일 안에'],['some','언젠가']];
const fuzzy = (x,y) => { const n = s => s.replace(/[^가-힣a-z0-9]/gi,''); const A = n(x), B = n(y); if (!A || !B) return false; if (A.includes(B) || B.includes(A)) return true; const bg = s => new Set([...Array(Math.max(0,s.length-1))].map((_,i) => s.slice(i,i+2))); const ba = bg(A), bb = bg(B); let k = 0; ba.forEach(v => { if (bb.has(v)) k++; }); return k >= 2 && k / Math.min(ba.size, bb.size) >= .5; };
function renderBucket(){
  const [a,b] = names(), box = $('#p-bucket');
  const s = st.get('bk', {A:[], B:[], sA:false, sB:false, open:false, done:{}});
  ['A','B'].forEach(k => { s[k] = (s[k]||[]).filter(x => x && x.trim()); });
  const nm = k => k === 'A' ? a : b, save = () => st.set('bk', s), MAX = 7, stampMe = k => { s['m'+k] = Date.now(); };
  const env = k => `<div class="env sm pop"><div class="wax">${ic.heart}</div><div class="lbl"><b>${esc(nm(k))}의 봉투</b><span>${s[k].length}개 봉인됨</span></div></div>`;

  // 4) 완성된 우리 리스트
  if (s.stage === 'list') {
    const it = s.items, done = it.filter(x => x.done).length;
    const grp = WHEN.map(([w,l]) => ({w, l, xs: it.map((x,i) => ({...x, i})).filter(x => x.when === w).sort((p,q) => (q.votes||0) - (p.votes||0))})).filter(g => g.xs.length);
    box.innerHTML = `<div class="bk-head"><div><h3>우리의 다음 1000일</h3></div><div class="bk-prog"><b>${done}</b>/${it.length}</div></div>
      <div class="progress"><div class="bar"><i id="bkBar"></i></div></div>
      <button class="pill wide rose" id="bkPick">첫 번째로 할 것 뽑기</button>
      ${grp.map(g => `<h4 class="sh4">${g.l}</h4><ul class="our-list">${g.xs.map(x => `<li data-i="${x.i}" class="${x.done?'on':''}"><i>${ic.check}</i><span>${esc(x.t)}</span>${x.both?'<em class="both">둘 다</em>':''}${x.votes?`<em class="v">♥${x.votes}</em>`:''}</li>`).join('')}</ul>`).join('')}
      <div class="deck-links"><button class="link-btn" id="bkCopy">텍스트로 간직하기</button><button class="link-btn" id="bkBack">우선순위 다시 정하기</button><button class="link-btn" id="bkNew">새로 쓰기</button></div>`;
    $('#bkBar').style.width = (it.length ? done/it.length*100 : 0) + '%';
    $$('.our-list li').forEach(li => li.onclick = () => { const x = s.items[li.dataset.i]; x.done = !x.done; x.doneAt = x.done ? Date.now() : 0; save(); if (x.done) burst(); renderBucket(); });
    $('#bkPick').onclick = () => { const pool = s.items.filter(x => !x.done); if (!pool.length) return toast('다 이뤘어요!'); const btn = $('#bkPick'); let k = 0; const spin = setInterval(() => { btn.textContent = pool[k++ % pool.length].t; }, 80); setTimeout(() => { clearInterval(spin); const w = pool.sort((p,q) => (q.votes||0)-(p.votes||0) + (Math.random()-.5)*2)[0]; btn.textContent = `→ ${w.t}`; burst(); }, 1800); };
    $('#bkCopy').onclick = async () => { const t = `우리의 다음 1000일 (${fmt(new Date())})\n\n` + grp.map(g => `[${g.l}]\n` + g.xs.map(x => `${x.done?'✔':'·'} ${x.t}`).join('\n')).join('\n\n'); try { await navigator.clipboard.writeText(t); toast('복사했어요'); } catch(e) { prompt('복사해서 간직해요', t); } };
    $('#bkBack').onclick = () => { s.stage = 'vote'; save(); renderBucket(); };
    $('#bkNew').onclick = () => { if (!confirm('지금 리스트를 지우고 새로 쓸까요?')) return; st.set('bk', {A:[], B:[], sA:false, sB:false, open:false, done:{}, gen: Date.now()}); renderBucket(); };
    return;
  }
  // 3) 언제 할지
  if (s.stage === 'when') {
    const i = s.items.findIndex(x => !x.when);
    if (i < 0) { s.stage = 'list'; save(); burst(); return renderBucket(); }
    const x = s.items[i];
    box.innerHTML = `<div class="aw-steps">${s.items.map((y,k) => `<i class="${k===i?'on':y.when?'ok':''}"></i>`).join('')}</div>
      <div class="flow-card when-card"><p class="q-who">${i+1} / ${s.items.length} · 언제 할까?</p><h3>${esc(x.t)}</h3><div class="when-btns">${WHEN.map(([w,l]) => `<button data-w="${w}">${l}</button>`).join('')}</div></div>
      <div class="navrow"><button id="wBack">${i ? '이전' : ''}</button><button id="wAll">나머지는 '언젠가'로</button></div>`;
    $$('.when-btns button').forEach(btn => btn.onclick = () => { x.when = btn.dataset.w; save(); $('.when-card').classList.add('fly-ok'); setTimeout(renderBucket, 300); });
    $('#wBack').onclick = () => { if (i) { s.items[i-1].when = ''; save(); renderBucket(); } };
    $('#wAll').onclick = () => { s.items.forEach(y => { if (!y.when) y.when = 'some'; }); save(); renderBucket(); };
    return;
  }
  // 2) 둘이 하트로 고르기
  if (s.stage === 'vote') {
    box.innerHTML = `<div class="flow-card"><p class="q-who">합친 리스트 ${s.items.length}개 · 하고 싶은 것에 각자 하트</p><h3>제일 먼저 하고 싶은 건?</h3>
      <ul class="vote-list">${s.items.map((x,i) => `<li><span>${esc(x.t)}${x.both?'<em class="both">둘 다 씀</em>':''}<small>${x.from==='AB'?'':esc(nm(x.from))}</small></span><button data-v="A" data-i="${i}" class="${x.vA?'on':''} ${me()!=='A'?'ro':''}">${esc(a.slice(0,2))}♥</button><button data-v="B" data-i="${i}" class="${x.vB?'on':''} ${me()!=='B'?'ro':''}">${esc(b.slice(0,2))}♥</button></li>`).join('')}</ul>
      <button class="pill wide" id="vNext">언제 할지 정하기 →</button></div>`;
    $$('.vote-list button').forEach(btn => btn.onclick = () => { if (btn.dataset.v !== me()) return toast('내 하트만 누를 수 있어요'); const x = s.items[btn.dataset.i], k = 'v' + btn.dataset.v; x[k] = !x[k]; s['mv'+btn.dataset.v] = Date.now(); x.votes = (x.vA?1:0) + (x.vB?1:0) + (x.both?1:0); save(); btn.classList.toggle('on', x[k]); if (x.vA && x.vB) toast('둘 다 하트!'); });
    $('#vNext').onclick = () => { s.items.sort((p,q) => (q.votes||0) - (p.votes||0)); s.items.forEach(x => x.when = x.when || ''); s.stage = 'when'; save(); renderBucket(); };
    return;
  }
  // 1) 번갈아 하나씩 공개
  if (s.open) {
    const seq = []; for (let i = 0; i < Math.max(s.A.length, s.B.length); i++) { if (s.A[i]) seq.push(['A', s.A[i]]); if (s.B[i]) seq.push(['B', s.B[i]]); }
    s.rev = s.rev || 0;
    const shown = seq.slice(0, s.rev);
    const matches = []; s.A.forEach(x => s.B.forEach(y => { if (fuzzy(x,y)) matches.push([x,y]); }));
    box.innerHTML = `<p class="bucket-intro center">한 장씩 번갈아 열어요 · ${s.rev}/${seq.length}</p>
      <div class="reveal-list">${shown.map(([k,t], i) => { const m = matches.some(([x,y]) => x===t || y===t); return `<div class="rv-item ${k} ${m?'match':''} ${i===s.rev-1?'new':''}"><small>${esc(nm(k))}</small><b>${esc(t)}</b>${m?'<em>둘 다 썼어요!</em>':''}</div>`; }).join('')}</div>
      ${s.rev < seq.length ? `<button class="open-btn" id="rvNext">${esc(nm(seq[s.rev][0]))}의 다음 소원 열기</button>` : `<div class="flow-card result"><div class="trophy">💞</div><h3>${matches.length ? `${matches.length}개가 통했어요` : '서로 다른 꿈이 가득'}</h3><p>이제 둘이 합쳐서 우선순위를 정해요</p><button class="pill rose" id="toVote">우리 리스트 만들기 →</button></div>`}`;
    if (s.rev && matches.some(([x,y]) => x === seq[s.rev-1][1] || y === seq[s.rev-1][1])) burst();
    const rn = $('#rvNext'); if (rn) rn.onclick = () => { s.rev++; save(); renderBucket(); setTimeout(() => { const l = $('.rv-item.new'); l && l.scrollIntoView({behavior:'smooth', block:'center'}); }, 50); };
    const tv = $('#toVote'); if (tv) tv.onclick = () => { const items = []; const usedB = new Set();
      s.A.forEach(x => { const mi = s.B.findIndex((y,j) => !usedB.has(j) && fuzzy(x,y)); if (mi >= 0) { usedB.add(mi); items.push({t:x, from:'AB', both:true, votes:1}); } else items.push({t:x, from:'A', votes:0}); });
      s.B.forEach((y,j) => { if (!usedB.has(j)) items.push({t:y, from:'B', votes:0}); });
      s.items = items; s.stage = 'vote'; save(); renderBucket(); };
    return;
  }
  // 0) 각자 몰래 쓰기
  const mineB = me(), othB = other(mineB);
  let cur = !s['s'+mineB] ? mineB : !s['s'+othB] ? (window.bkProxy ? othB : 'W') : null;
  if (cur === 'W') {
    box.innerHTML = `<div class="env-pair one">${env(mineB)}</div><div class="flow-card pass"><p>내 봉투는 봉인했어요</p><h3>${esc(nm(othB))}${josa(nm(othB),'이','가')} 쓰는 중…</h3><div class="typing"><i></i><i></i><i></i></div><button class="link-btn" id="bkProxy">옆에 있으면 여기서 대신 쓰기</button></div>`;
    $('#bkProxy').onclick = () => { window.bkProxy = true; renderBucket(); };
    return;
  }
  if (!cur) {
    box.innerHTML = `<div class="env-pair">${env('A')}${env('B')}</div><p class="bucket-intro center">밤에 호텔에서 같이 열어요</p><button class="open-btn" id="bkOpen">길게 눌러서 같이 열기</button>`;
    const ob = $('#bkOpen'); let t; const go1 = () => { ob.classList.add('hold'); ob.textContent = '열리는 중…'; t = setTimeout(() => { s.open = true; s.rev = 0; save(); burst(); renderBucket(); }, 900); }; const stop = () => { clearTimeout(t); ob.classList.remove('hold'); ob.textContent = '길게 눌러서 같이 열기'; };
    ob.addEventListener('pointerdown', go1); ob.addEventListener('pointerup', stop); ob.addEventListener('pointerleave', stop);
    return;
  }
  const otherK = cur === 'A' ? 'B' : 'A', list = s[cur], icat = s.icat || '여행';
  box.innerHTML = `<div class="flow-card bk-card"><p class="q-who"><b>${esc(nm(cur))}</b>의 다음 1000일 · ${esc(nm(otherK))}${josa(nm(otherK),'은','는')} 보지 않기</p>
     <h3>같이 하고 싶은 것 ${list.length}/${MAX}</h3>
     <ul class="chips-list">${list.map((x,i) => `<li><span>${esc(x)}</span><button data-rm="${i}" aria-label="빼기">×</button></li>`).join('')}</ul>
     ${list.length < MAX ? `<form class="quick" id="bkF" autocomplete="off"><input id="bkIn" maxlength="40" placeholder="직접 쓰거나 아래에서 골라요" enterkeyhint="next"><button aria-label="추가"><svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg></button></form>
       <div class="idea-box"><div class="idea-cats">${Object.keys(IDEA_CATS).map(k => `<button data-ic="${k}" class="${k===icat?'on':''}">${k}</button>`).join('')}<button data-ic="?" class="dice">🎲</button></div>
       <div class="ideas">${IDEA_CATS[icat].filter(x => !list.includes(x)).map(x => `<button data-add="${esc(x)}">+ ${esc(x)}</button>`).join('')}</div></div>` : ''}
     <button class="seal-btn" id="bkSeal" ${list.length ? '' : 'disabled'}>봉투에 넣고 봉인 (${list.length}개)</button></div>`;
  const inp = $('#bkIn'); focusLater(inp);
  const add = v => { if (!v || list.length >= MAX) return; list.push(v); stampMe(cur); save(); renderBucket(); };
  const f = $('#bkF'); if (f) f.onsubmit = e => { e.preventDefault(); add(inp.value.trim()); };
  $$('#p-bucket [data-add]').forEach(x => x.onclick = () => add(x.dataset.add));
  $$('#p-bucket [data-ic]').forEach(x => x.onclick = () => { if (x.dataset.ic === '?') { const all = Object.values(IDEA_CATS).flat().filter(y => !list.includes(y)); inp.value = all[Math.floor(Math.random()*all.length)]; inp.focus(); return; } s.icat = x.dataset.ic; save(); renderBucket(); });
  $$('#p-bucket [data-rm]').forEach(x => x.onclick = () => { list.splice(+x.dataset.rm, 1); stampMe(cur); save(); renderBucket(); });
  $('#bkSeal').onclick = () => { if (!list.length) return; s['s'+cur] = true; stampMe(cur); window.bkProxy = false; save(); const c = $('.bk-card'); c.classList.add('seal-out'); setTimeout(renderBucket, 420); toast(`${nm(cur)}의 봉투를 봉인했어요`); };
}

/* ================= WISH COUPONS ================= */
const WISH_IDEAS = ['하루 종일 내 편 들어주기','먹고 싶은 거 무조건 사주기','설거지 면제권','30분 어깨 마사지','데이트 코스 내 맘대로','한 번 무조건 용서','사진 100장 찍어주기','드라이브 가고 싶은 곳으로'];
const wishes = () => st.get('wishes', []);
const saveWishes = w => st.set('wishes', w);
let WF = 'live';
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2,7);
const dstr = t => { const d = new Date(t); return `${d.getFullYear()}.${String(d.getMonth()+1).padStart(2,'0')}.${String(d.getDate()).padStart(2,'0')}`; };
function wishState(w){ if (w.used) return 'used'; if (w.exp && new Date(w.exp+'T23:59:59') < new Date()) return 'exp'; return 'live'; }
function couponHTML(w, i){
  const [a,b] = names(), from = w.from==='A'?a:b, to = w.from==='A'?b:a, stt = wishState(w);
  const serial = String(i+1).padStart(3,'0');
  return `<article class="coupon ${stt}" data-id="${w.id}">
    <div class="cp-l"><p class="cp-k">소원권 ${serial}</p><h3>${esc(w.title)}</h3>${w.note?`<p class="cp-n">${esc(w.note)}</p>`:''}
      <p class="cp-m"><b>${esc(from)}</b> → <b>${esc(to)}</b> · ${dstr(w.created)}${w.exp?` · ~${pdate(w.exp)}`:''}</p>
      ${w.used?`<p class="cp-u">${dstr(w.usedAt)} 사용${w.usedNote?` · ${esc(w.usedNote)}`:''}</p>`:''}</div>
    <div class="cp-r"><span class="cp-to">${esc(to)}의</span><b>소원</b><em>${stt==='used'?'USED':stt==='exp'?'만료':'1회'}</em></div>
    ${w.used?'<span class="stamp">사용완료</span>':''}</article>`;
}
function renderWish(){
  const [a,b] = names(), all = wishes();
  const live = all.filter(w => wishState(w)==='live');
  const own = k => live.filter(w => (w.from==='A'?'B':'A')===k).length;
  $('#wallet').innerHTML = `<div class="wal"><span>${me()==='A'?'내':esc(a)} 지갑</span><b>${own('A')}</b><em>장</em></div><div class="wal"><span>${me()==='B'?'내':esc(b)} 지갑</span><b>${own('B')}</b><em>장</em></div><div class="wal mute"><span>함께 쓴</span><b>${all.filter(w=>w.used).length}</b><em>장</em></div>`;
  const list = all.map((w,i) => ({w,i})).filter(({w}) => WF==='all' || (WF==='used' ? wishState(w)!=='live' : wishState(w)==='live')).reverse();
  $('#coupons').innerHTML = list.length ? list.map(({w,i}) => couponHTML(w,i)).join('') : `<div class="empty"><div class="empty-ic">${MOTIF.bucket}</div><b>${WF==='used'?'아직 쓴 소원권이 없어요':'소원권이 비어 있어요'}</b><p>위 버튼으로 첫 소원권을 만들어 보세요</p></div>`;
  $$('#coupons .coupon').forEach(c => c.onclick = () => wishDetail(c.dataset.id));
  $('#wishHome').innerHTML = live.length ? `<div class="wh-row">${live.slice(-2).reverse().map(w => `<button class="wh" data-id="${w.id}"><em>${esc((w.from==='A'?b:a))}의 소원권</em><b>${esc(w.title)}</b></button>`).join('')}</div>` : `<button class="wh empty-wh" id="whNew"><em>아직 소원권이 없어요</em><b>첫 소원권 만들기 +</b></button>`;
  $$('#wishHome .wh[data-id]').forEach(x => x.onclick = () => { go('wish'); wishDetail(x.dataset.id); });
  const wn = $('#whNew'); if (wn) wn.onclick = () => { go('wish'); wishNew(); };
}
$$('#wchips button').forEach(b => b.onclick = () => { WF = b.dataset.f; $$('#wchips button').forEach(x => x.classList.toggle('on', x===b)); renderWish(); });
function wishNew(){
  const [a,b] = names();
  sheet(`<h3>소원권 만들기</h3>
    <div class="field"><label>누가 주는 소원권?</label><div class="seg2" id="wFrom"><button data-v="A" class="${me()==='A'?'on':''}">${esc(a)} → ${esc(b)}</button><button data-v="B" class="${me()==='B'?'on':''}">${esc(b)} → ${esc(a)}</button></div></div>
    <div class="field"><label>소원</label><input id="wT" maxlength="30" placeholder="예: 하루 종일 내 편 들어주기"></div>
    <div class="ideas" id="wIdeas">${WISH_IDEAS.map(x => `<button>${esc(x)}</button>`).join('')}</div>
    <div class="field"><label>한 줄 메모 (선택)</label><input id="wN" maxlength="40" placeholder="예: 1000일 기념으로"></div>
    <div class="field"><label>유효기간 (선택)</label><input id="wE" type="date"></div>
    <div class="sheet-acts"><button class="primary" id="wOk">발급하기</button></div>`, () => {
    let from = me();
    $$('#wFrom button').forEach(x => x.onclick = () => { from = x.dataset.v; $$('#wFrom button').forEach(y => y.classList.toggle('on', y===x)); });
    $$('#wIdeas button').forEach(x => x.onclick = () => { $('#wT').value = x.textContent; });
    $('#wOk').onclick = () => { const t = $('#wT').value.trim(); if (!t) return toast('소원을 적어주세요');
      const w = wishes(); w.push({id:uid(), from, title:t, note:$('#wN').value.trim(), exp:$('#wE').value||'', created:Date.now(), used:false, mod:Date.now()}); saveWishes(w);
      closeSheet(); WF='live'; $$('#wchips button').forEach(x => x.classList.toggle('on', x.dataset.f==='live')); renderWish(); burst(); toast('소원권을 발급했어요'); };
  });
}
$('#wNew').onclick = wishNew;
function wishDetail(id){
  const all = wishes(), i = all.findIndex(w => w.id===id), w = all[i]; if (!w) return;
  const stt = wishState(w);
  sheet(`<div class="cp-big">${couponHTML(w,i)}</div>
    ${stt==='live' ? `<div class="field"><label>어떻게 썼는지 (선택)</label><input id="uN" maxlength="40" placeholder="예: 성수 떡볶이 사줌"></div><div class="sheet-acts"><button class="primary" id="uOk">지금 사용하기</button><button class="danger" id="uDel">소원권 지우기</button></div>`
      : `<div class="sheet-acts">${w.used?'<button id="uUndo">사용 취소</button>':''}<button class="danger" id="uDel">소원권 지우기</button></div>`}`, () => {
    const u = $('#uOk'); if (u) u.onclick = () => { if (!confirm(`'${w.title}' 소원권을 사용할까요?`)) return; const a = wishes(); const x = a.find(v => v.id===id); x.used = true; x.usedAt = Date.now(); x.usedNote = $('#uN').value.trim(); x.mod = Date.now(); saveWishes(a); renderWish(); const big = $('.cp-big .coupon'); big.classList.add('used'); big.insertAdjacentHTML('beforeend','<span class="stamp hit">사용완료</span>'); setTimeout(closeSheet, 1200); toast('소원 이뤄주기 시작!'); };
    const un = $('#uUndo'); if (un) un.onclick = () => { const a = wishes(); const x = a.find(v => v.id===id); x.used = false; x.usedAt = 0; x.mod = Date.now(); saveWishes(a); closeSheet(); renderWish(); };
    $('#uDel').onclick = () => { if (!confirm('이 소원권을 지울까요?')) return; const a = wishes().map(v => v.id===id ? {...v, del:true, mod:Date.now()} : v); saveWishes(a.filter(v => !v.del)); const t = st.get('wishDel', []); t.push(id); st.set('wishDel', t); closeSheet(); renderWish(); };
  });
}
// 기기 간 맞추기: 같은 암호로 암호화된 코드를 복사 → 다른 기기에 붙여넣기 (서버 없이)
async function sealText(obj){ const iv = crypto.getRandomValues(new Uint8Array(12)); const ct = new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM', iv}, KEY, enc.encode(JSON.stringify(obj)))); const o = new Uint8Array(12+ct.length); o.set(iv); o.set(ct,12); return 'OD1.' + b64u(o); }
async function openText(code){ const u = ub64(code.trim().replace(/^OD1\./,'')); const pt = await crypto.subtle.decrypt({name:'AES-GCM', iv:u.slice(0,12)}, KEY, u.slice(12)); return JSON.parse(dec.decode(pt)); }
$('#wSync').onclick = () => sheet(`<h3>다른 기기와 맞추기</h3><p class="fine top">이 기기의 소원권·타임캡슐·생일을 암호화된 코드로 복사해서, 다른 기기의 같은 화면에 붙여넣으면 합쳐져요. 코드는 우리 암호 없이는 읽을 수 없어요.</p>
  <div class="sheet-acts"><button class="primary" id="sxOut">내 소원권 코드 복사</button></div>
  <div class="field mt16"><label>받은 코드 붙여넣기</label><input id="sxIn" placeholder="OD1.…" autocomplete="off"></div>
  <div class="sheet-acts"><button id="sxGo">합치기</button></div>`, () => {
  $('#sxOut').onclick = async () => { const code = await sealText({w:wishes(), d:st.get('wishDel', []), l:letters(), b:bdays()}); try { await navigator.clipboard.writeText(code); toast('코드를 복사했어요 · 카톡으로 보내요'); } catch(e) { prompt('복사해서 보내요', code); } };
  $('#sxGo').onclick = async () => { try { const o = await openText($('#sxIn').value); const dels = new Set([...st.get('wishDel', []), ...(o.d||[])]); const m = new Map(); [...wishes(), ...(o.w||[])].forEach(w => { const c = m.get(w.id); if (!c || (w.mod||0) > (c.mod||0)) m.set(w.id, w); }); const merged = [...m.values()].filter(w => !dels.has(w.id)).sort((x,y) => x.created - y.created); saveWishes(merged); st.set('wishDel', [...dels]); const lm = new Map(); [...letters(), ...(o.l||[])].forEach(x => lm.set(x.id, x)); st.set('letters', [...lm.values()].filter(x => !dels.has(x.id))); if (o.b && (o.b.A||o.b.B)) st.set('bdays', {A: bdays().A || o.b.A, B: bdays().B || o.b.B}); renderLetters(); renderEvents(); closeSheet(); renderWish(); toast(`합쳤어요 · 모두 ${merged.length}장`); } catch(e) { toast('코드가 맞지 않아요'); } };
});



/* ================= WHO AM I ================= */
function whoAmI(next){
  const [a,b] = names();
  let el = $('#whoAmI'); if (!el) { el = document.createElement('section'); el.id = 'whoAmI'; el.className = 'who-am-i'; document.body.appendChild(el); }
  el.innerHTML = `<div class="aurora"><i></i><i></i><i></i></div><div class="who-in"><h1 class="lock-title">누구예요?</h1><p class="lock-sub">이 폰을 쓰는 사람을 골라주세요<br>한 번만 고르면 이 폰은 기억해요</p>
    <div class="who-pick"><button data-w="A"><span class="av">${esc(a.slice(-2))}</span><b>${esc(a)}</b></button><button data-w="B"><span class="av b">${esc(b.slice(-2))}</span><b>${esc(b)}</b></button></div></div>`;
  $('#lock').classList.add('hidden'); el.classList.remove('hidden');
  $$('#whoAmI [data-w]').forEach(x => x.onclick = () => { st.set('me', x.dataset.w); x.classList.add('on'); setTimeout(() => { el.classList.add('hidden'); next(); }, 380); });
}
const me = () => st.get('me', 'A');
const other = k => k === 'A' ? 'B' : 'A';

/* ================= INTRO (envelope) ================= */
function intro(){
  $('#lock').classList.add('hidden');
  const el = $('#intro'); el.classList.remove('hidden');
  const [a,b] = names(); const lv = D.love || ['민교야, 사랑해'];
  const me = st.get('me', 'A');
  $('#eLove').textContent = me === 'B' ? lv[0] : (st.get('loveA') || `${a}${josa(a,'아','야')}, 오늘도 고마워`);
  $('#eSub').textContent = me === 'B' ? `D+${dayNum().toLocaleString()} · ${a}${josa(a,'이가','가')}` : `D+${dayNum().toLocaleString()} · ${b}${josa(b,'이가','가')}`;
  photo(st.get('heroSet', D.heroSet)[0], 'f').then(u => { $('#ePhoto').style.backgroundImage = `url(${u})`; });
  start();
  let opened = false, closing = false;
  const finish = () => { if (closing) return; closing = true; el.classList.add('done'); setTimeout(() => { el.className = 'intro hidden'; }, 650); countUp($('#heroDay'), dayNum()); };
  const openIt = () => { if (opened) return finish(); opened = true; $('#introHint').textContent = ''; el.classList.add('open'); setTimeout(() => el.classList.add('rise'), 700); setTimeout(() => el.classList.add('zoom'), 3300); setTimeout(finish, 4000); };
  el.onclick = openIt;
  setTimeout(() => { if (!opened) openIt(); }, 2400);
}

/* ================= MINI GAMES ================= */
const BAL = ['평생 여름 vs 평생 겨울','연락 자주 vs 만나면 진하게','바다 여행 vs 산 여행','깻잎 떼주기 OK vs 절대 NO','기념일은 이벤트 vs 편하게 맛집','아침형 데이트 vs 밤형 데이트','싸우면 바로 풀기 vs 하루 생각하고 풀기','짜장 vs 짬뽕','집 데이트 vs 밖 데이트','깜짝 선물 vs 갖고 싶은 거 말해서 받기','사진 많이 찍기 vs 눈으로 담기','10년 뒤 서울 vs 바닷가 마을','부먹 vs 찍먹','민초 vs 반민초','영화관 vs 집에서 OTT','계획 여행 vs 즉흥 여행','강아지 vs 고양이','카톡 길게 vs 전화 짧게','데이트 비용 번갈아 vs 통장 같이','연인의 이성 친구 OK vs 싫어','매일 1시간 통화 vs 주말에 하루 종일','달달한 디저트 vs 매운 음식','캠핑 vs 호캉스','커플템 대놓고 vs 은근히','첫눈 오는 날 만나기 vs 따뜻한 집에서 영상통화','놀이공원 vs 전시회','편지 받기 vs 꽃 받기','먼저 연락하는 쪽 vs 기다리는 쪽','10년 전으로 vs 10년 후로','눈치 빠른 연인 vs 솔직한 연인','하루 종일 같이 vs 반나절 꽉 차게','노래방 vs 보드게임 카페','추억 사진 다시 보기 vs 새 사진 찍기','생일에 여행 vs 생일에 파티','둘만의 비밀 많이 vs 비밀 없이'];
const TELE = ['우리 첫 데이트 하면 떠오르는 한 단어','지금 제일 먹고 싶은 음식','우리 커플을 동물로 하면?','다음 여행지','상대의 매력 한 단어','올해 우리의 노래','우리 둘의 별명 하나','지금 가고 싶은 동네','우리 집 반려동물 이름','둘이 같이 먹은 최고의 디저트','상대가 제일 많이 하는 말','우리 커플 색깔','오늘 데이트 한 단어 요약','다음 기념일 선물','상대를 과일로 하면?','우리 연애를 날씨로 하면?','둘이 제일 자주 간 곳','상대의 최애 간식','우리에게 어울리는 영화 장르','지금 기분 한 단어','상대가 제일 귀여울 때','둘이 같이 배우고 싶은 것','상대의 최애 음료','우리 연애 키워드 하나','지금 제일 하고 싶은 데이트'];
const RL = {'오늘 뭐 먹지':['떡볶이','파스타','초밥','삼겹살','마라탕','버거','쌀국수','치킨'],'오늘의 벌칙':['애교 3종','업어주기 30초','노래 한 소절','설거지','음료 쏘기','칭찬 10개'],'데이트 정하기':['한강 산책','영화','전시','카페 투어','보드게임 카페','드라이브'],'사진 포즈':['볼 뽀뽀','하트 만들기','등 맞대기','서로 가리키기','점프샷','손잡고 뒷모습']};
function overlay(html){
  let o = $('#gameOv'); if (!o) { o = document.createElement('div'); o.id = 'gameOv'; o.className = 'game-ov hidden'; document.body.appendChild(o); }
  o.innerHTML = `<button class="glass-btn ov-x" id="ovX" aria-label="닫기"><svg viewBox="0 0 24 24"><path d="M18 6 6 18M6 6l12 12"/></svg></button><div class="ov-in">${html}</div>`;
  const wasOpen = !o.classList.contains('hidden');
  o.classList.remove('hidden'); document.body.classList.add('noscroll');
  if (!wasOpen) pushLayer('game', () => { o.classList.add('hidden'); o.innerHTML = ''; if (!curScreen) document.body.classList.remove('noscroll'); renderHub(); });
  $('#ovX').onclick = () => popLayer('game');
  return o;
}
function renderMini(){
  $('#p-mini').innerHTML = `
  <h4 class="sh4">우리 사진으로</h4>
  <div class="photo-games">
   <button class="pgc" data-g="zoomGame"><span class="pgc-im" data-pp="0"></span><b>확대 사진 맞히기</b><em>엄청 확대된 부분, 어떤 사진일까</em></button>
   <button class="pgc" data-g="puzzleGame"><span class="pgc-im" data-pp="1"></span><b>사진 퍼즐</b><em>3×3 조각 맞추기 기록 대결</em></button>
   <button class="pgc" data-g="memoryGame"><span class="pgc-im" data-pp="2"></span><b>같은 사진 찾기</b><em>번갈아 뒤집는 짝 맞추기</em></button>
   <button class="pgc" data-g="whenGame"><span class="pgc-im" data-pp="3"></span><b>언제였을까?</b><em>사진 보고 그때 맞히기</em></button>
  </div>
  <h4 class="sh4">둘이 바로</h4>
  <div class="minis">
   <button class="mini m1" data-g="finger"><span class="mn">01</span><b>누가 할래?</b><em>둘 다 손가락을 올리면 한 명이 뽑혀요</em></button>
   <button class="mini m2" data-g="roulette"><span class="mn">02</span><b>돌림판</b><em>뭐 먹지 · 벌칙 · 데이트</em></button>
   <button class="mini m3" data-g="balance"><span class="mn">03</span><b>밸런스 게임</b><em>몰래 고르고 동시에 공개</em></button>
   <button class="mini m4" data-g="tele"><span class="mn">04</span><b>이심전심</b><em>같은 답을 쓰면 성공</em></button>
   <button class="mini m5" data-g="ten"><span class="mn">05</span><b>10초 맞추기</b><em>숫자가 사라져도 정확히 10초</em></button>
  </div>`;
  const G = {finger, roulette, balance, tele, ten, zoomGame, puzzleGame, memoryGame, whenGame};
  const pp = shuffle(D.photos); $$('#p-mini .pgc-im').forEach((el,i) => bg(el, pp[i].id, 't'));
  $$('#p-mini .pgc').forEach(b => b.onclick = () => G[b.dataset.g]());
  $$('#p-mini .mini').forEach(b => b.onclick = () => G[b.dataset.g]());
}
function loserWish(name){ return `<button class="pill rose" id="lwIssue">${esc(name)}에게 소원권 받기</button>`; }
function bindLoser(loserKey, title){ const b = $('#lwIssue'); if (!b) return; b.onclick = () => { const w = wishes(); w.push({id:uid(), from:loserKey, title, note:'미니게임 승리', exp:'', created:Date.now(), used:false, mod:Date.now()}); saveWishes(w); renderWish(); toast('소원권을 발급했어요'); b.disabled = true; b.textContent = '발급 완료'; }; }
function finger(){
  overlay(`<div class="fg" id="fg"><p class="fg-t">둘 다 화면에 손가락을 올려요</p><p class="fg-s">2초 뒤에 한 명이 뽑혀요</p></div>`);
  const fg = $('#fg'), dots = new Map(); let timer = null, done = false;
  const draw = () => { $$('#fg .fd').forEach(d => d.remove()); dots.forEach(p => { const d = document.createElement('i'); d.className = 'fd' + (p.win ? ' win' : '') + (p.lose ? ' lose' : ''); d.style.left = p.x + 'px'; d.style.top = p.y + 'px'; fg.appendChild(d); }); };
  const arm = () => { clearTimeout(timer); if (done) return; if (dots.size >= 2) { $('.fg-t').textContent = '두근두근…'; timer = setTimeout(() => { done = true; const ids = [...dots.keys()]; const w = ids[Math.floor(Math.random()*ids.length)]; dots.forEach((p,id) => { p.win = id === w; p.lose = id !== w; }); draw(); $('.fg-t').textContent = '당첨!'; $('.fg-s').textContent = '빛나는 손가락이 할 차례 · 손을 모두 떼고 다시 터치하면 한 판 더'; if (navigator.vibrate) navigator.vibrate([60,40,120]); }, 2000); } else $('.fg-t').textContent = '둘 다 화면에 손가락을 올려요'; };
  fg.addEventListener('touchstart', e => { e.preventDefault(); if (done && dots.size === 0) { done = false; $('.fg-s').textContent = '2초 뒤에 한 명이 뽑혀요'; } [...e.changedTouches].forEach(t => dots.set(t.identifier, {x:t.clientX, y:t.clientY})); draw(); arm(); }, {passive:false});
  fg.addEventListener('touchmove', e => { e.preventDefault(); [...e.changedTouches].forEach(t => { const p = dots.get(t.identifier); if (p) { p.x = t.clientX; p.y = t.clientY; } }); draw(); }, {passive:false});
  const end = e => { [...e.changedTouches].forEach(t => { if (!done) dots.delete(t.identifier); }); if (done && e.touches.length === 0) dots.clear(); draw(); arm(); };
  fg.addEventListener('touchend', end); fg.addEventListener('touchcancel', end);
  if (!('ontouchstart' in window)) fg.addEventListener('click', () => { const [a,b] = names(); const w = Math.random() < .5 ? a : b; $('.fg-t').textContent = `${w} 당첨!`; $('.fg-s').textContent = '휴대폰에서는 둘이 손가락으로 해요'; });
}
function roulette(){
  const keys = Object.keys(RL); let cur = keys[0], rot = 0, spinning = false;
  overlay(`<div class="rl"><div class="seg2 rl-tabs" id="rlTabs">${keys.map((k,i) => `<button data-k="${k}" class="${i?'':'on'}">${k}</button>`).join('')}</div><div class="wheel-wrap"><div class="pointer"></div><svg class="wheel" id="wheel" viewBox="-100 -100 200 200"></svg><button class="spin" id="spin">돌려</button></div><p class="rl-res" id="rlRes">가운데를 눌러 돌려요</p><div class="field"><label>항목 고치기 (쉼표로 구분)</label><input id="rlItems" autocomplete="off"></div></div>`);
  const cols = ['#c96a5f','#efe2d0','#1e1916','#cba97a','#8c9c8e','#f1d3c9','#3d3430','#e2c7a6'], dark = ['#c96a5f','#1e1916','#8c9c8e','#3d3430'];
  const items = () => st.get('rl:'+cur, RL[cur]);
  const drawW = () => { const it = items(), n = it.length, a = 2*Math.PI/n; let svg = '';
    it.forEach((x,i) => { const a0 = i*a - Math.PI/2, a1 = a0 + a, am = a0 + a/2; const c = cols[i % cols.length];
      svg += `<path d="M0 0L${(95*Math.cos(a0)).toFixed(2)} ${(95*Math.sin(a0)).toFixed(2)}A95 95 0 0 1 ${(95*Math.cos(a1)).toFixed(2)} ${(95*Math.sin(a1)).toFixed(2)}Z" fill="${c}"/>`;
      const tx = (60*Math.cos(am)).toFixed(2), ty = (60*Math.sin(am)).toFixed(2);
      svg += `<text x="${tx}" y="${ty}" transform="rotate(${(am*180/Math.PI).toFixed(1)} ${tx} ${ty})" fill="${dark.includes(c)?'#fff':'#1e1916'}" font-size="${n>7?9:10.5}" font-weight="700" text-anchor="middle" dominant-baseline="middle">${esc(x)}</text>`; });
    $('#wheel').innerHTML = svg + '<circle r="95" fill="none" stroke="#fffcf7" stroke-width="4"/>'; $('#rlItems').value = it.join(', '); };
  drawW();
  $$('#rlTabs button').forEach(b => b.onclick = () => { cur = b.dataset.k; $$('#rlTabs button').forEach(x => x.classList.toggle('on', x === b)); $('#rlRes').textContent = '가운데를 눌러 돌려요'; drawW(); });
  $('#rlItems').onchange = () => { const v = $('#rlItems').value.split(',').map(x => x.trim()).filter(Boolean).slice(0,10); if (v.length >= 2) { st.set('rl:'+cur, v); drawW(); } else toast('두 개 이상 넣어요'); };
  $('#spin').onclick = () => { if (spinning) return; spinning = true; const it = items(), n = it.length, k = Math.floor(Math.random()*n);
    const target = 360 - (k + .5) * 360/n; rot += 360*6 + ((target - rot % 360) + 360) % 360; $('#wheel').style.transform = `rotate(${rot}deg)`; $('#rlRes').textContent = '…';
    setTimeout(() => { $('#rlRes').innerHTML = `<b>${esc(it[k])}</b>`; burst(); spinning = false; }, 4300); };
}
function balance(){
  const [a,b] = names(); let i = Math.floor(Math.random()*BAL.length), pa = null, pb = null; const score = st.get('balScore', {m:0, t:0});
  overlay(`<div class="bal" id="bal"></div>`);
  const render = () => { const [l,r] = BAL[i].split(' vs ');
    if (pa == null || pb == null) { const who = pa == null ? a : b;
      $('#bal').innerHTML = `<p class="bal-k">${esc(who)} 차례 · 상대는 눈 감기</p><div class="bal-q"><button data-v="0">${esc(l)}</button><span>vs</span><button data-v="1">${esc(r)}</button></div><p class="bal-s">지금까지 ${score.t}번 중 ${score.m}번 통했어요</p>`;
      $$('#bal [data-v]').forEach(x => x.onclick = () => { if (pa == null) { pa = +x.dataset.v; $('#bal').innerHTML = `<div class="bal-cover"><p>${esc(b)}에게 넘겨주세요</p><button class="pill" id="balNext">받았어</button></div>`; $('#balNext').onclick = render; } else { pb = +x.dataset.v; render(); } });
    } else { const same = pa === pb; score.t++; if (same) score.m++; st.set('balScore', score); if (same) burst();
      $('#bal').innerHTML = `<p class="bal-k">${same ? '통했다!' : '다르네?'}</p><div class="bal-r"><div><small>${esc(a)}</small><b>${esc([l,r][pa])}</b></div><div><small>${esc(b)}</small><b>${esc([l,r][pb])}</b></div></div><p class="bal-s">${same ? '역시 우리' : '왜 그걸 골랐는지 말해봐요'} · 누적 ${score.m}/${score.t}</p><button class="pill" id="balAgain">다음 문제</button>`;
      $('#balAgain').onclick = () => { i = (i+1) % BAL.length; pa = pb = null; render(); }; } };
  render();
}
function tele(){
  const [a,b] = names(); let i = Math.floor(Math.random()*TELE.length), A = null;
  overlay(`<div class="bal" id="tl"></div>`);
  const ask = (who, cb) => { $('#tl').innerHTML = `<p class="bal-k">${esc(who)} · 몰래 쓰기</p><h3 class="tl-q">${esc(TELE[i])}</h3><input id="tlIn" class="tl-in" maxlength="20" autocomplete="off" placeholder="한 단어로"><button class="pill" id="tlOk">가리고 넘기기</button>`; $('#tlOk').onclick = () => { const v = $('#tlIn').value.trim(); if (!v) return; cb(v); }; };
  const run = () => ask(a, v => { A = v; $('#tl').innerHTML = `<div class="bal-cover"><p>${esc(b)}에게 넘겨주세요</p><button class="pill" id="tlN">받았어</button></div>`;
    $('#tlN').onclick = () => ask(b, v2 => { const same = norm(A) === norm(v2); if (same) burst();
      $('#tl').innerHTML = `<p class="bal-k">${same ? '이심전심!' : '아깝다'}</p><h3 class="tl-q">${esc(TELE[i])}</h3><div class="bal-r"><div><small>${esc(a)}</small><b>${esc(A)}</b></div><div><small>${esc(b)}</small><b>${esc(v2)}</b></div></div><button class="pill" id="tlAgain">다음 문제</button>`;
      $('#tlAgain').onclick = () => { i = (i+1) % TELE.length; run(); }; }); });
  run();
}
function ten(){
  const [a,b] = names(); const res = {}; let who = 'A', t0 = 0, raf = 0;
  overlay(`<div class="ten" id="ten"></div>`);
  const render = () => {
    if (who === 'END') { const da = Math.abs(res.A-10), db = Math.abs(res.B-10); if (!res.rec) { res.rec = 1; recordGame('ten', da, db); } const win = da === db ? null : (da < db ? 'A' : 'B'), lose = win === 'A' ? 'B' : 'A';
      $('#ten').innerHTML = `<p class="bal-k">${win ? `${esc(win==='A'?a:b)} 승리!` : '무승부'}</p><div class="bal-r"><div><small>${esc(a)}</small><b>${res.A.toFixed(2)}초</b></div><div><small>${esc(b)}</small><b>${res.B.toFixed(2)}초</b></div></div>${win ? loserWish(lose==='A'?a:b) : ''}<button class="pill soft" id="tenAgain">한 판 더</button>`;
      if (win) { burst(); bindLoser(lose, '10초 게임 승자 소원 하나'); } $('#tenAgain').onclick = () => { who = 'A'; delete res.A; delete res.B; res.rec = 0; render(); }; return; }
    const nm = who === 'A' ? a : b;
    $('#ten').innerHTML = `<p class="bal-k">${esc(nm)} 차례</p><div class="ten-clock" id="tc">0.00</div><p class="bal-s">3초가 지나면 숫자가 사라져요. 정확히 10초에 멈춰요</p><button class="ten-btn" id="tb">시작</button>`;
    let running = false;
    $('#tb').onclick = () => { if (!running) { running = true; t0 = performance.now(); $('#tb').textContent = '멈춰!'; $('#tb').classList.add('go'); const tick = () => { const s = (performance.now()-t0)/1000; $('#tc').textContent = s < 3 ? s.toFixed(2) : '?.??'; raf = requestAnimationFrame(tick); }; tick(); }
      else { cancelAnimationFrame(raf); const s = (performance.now()-t0)/1000; res[who] = s; $('#tc').textContent = s.toFixed(2); $('#tb').classList.remove('go'); $('#tb').textContent = who === 'A' ? `${b} 차례로` : '결과 보기'; $('#tb').onclick = () => { who = who === 'A' ? 'B' : 'END'; render(); }; } };
  };
  render();
}


/* ================= PHOTO GAMES ================= */
const shuffle = a => { a = a.slice(); for (let i = a.length-1; i > 0; i--) { const j = Math.floor(Math.random()*(i+1)); [a[i],a[j]] = [a[j],a[i]]; } return a; };
const ym = d => `${d.slice(2,4)}년 ${+d.slice(5,7)}월`;
function scoreBar(sc){ const [a,b] = names(); return `<div class="pg-score"><div class="${sc.turn==='A'?'on':''}"><small>${esc(a)}</small><b>${sc.A}</b></div><span>vs</span><div class="${sc.turn==='B'?'on':''}"><small>${esc(b)}</small><b>${sc.B}</b></div></div>`; }
function pgEnd(sc, title){ const [a,b] = names(); const win = sc.A === sc.B ? null : (sc.A > sc.B ? 'A' : 'B'); const lose = win === 'A' ? 'B' : 'A';
  return `<div class="bal pg-end"><p class="bal-k">${esc(title)}</p><div class="trophy">${win ? '🏆' : '🤝'}</div><h3 class="tl-q">${win ? `${esc(win==='A'?a:b)} 승리!` : '무승부!'}</h3><div class="bal-r"><div><small>${esc(a)}</small><b>${sc.A}점</b></div><div><small>${esc(b)}</small><b>${sc.B}점</b></div></div>${win ? loserWish(lose==='A'?a:b) : ''}<button class="pill soft" id="pgAgain">한 판 더</button></div>`;
}

// 1) 확대 사진 맞히기: 아주 크게 확대된 부분을 보고 어떤 사진인지 고르기. 빨리 맞힐수록 높은 점수
function zoomGame(){
  const sc = {A:0, B:0, turn:'A', round:0}, R = 6; let timer = null;
  overlay(`<div class="pg" id="pg" data-g="zoom"></div>`); const alive = () => { const e = document.getElementById("pg"); return e && e.dataset.g === "zoom" && !document.getElementById("gameOv").classList.contains("hidden"); };
  const nm = k => names()[k==='A'?0:1];
  const round = () => {
    clearInterval(timer); if (!alive()) return;
    if (sc.round >= R) { recordGame('zoom', sc.A, sc.B); $('#pg').innerHTML = pgEnd(sc, '확대 사진 맞히기'); if (sc.A !== sc.B) { burst(); bindLoser(sc.A > sc.B ? 'B' : 'A', '사진 게임 승자 소원 하나'); } $('#pgAgain').onclick = zoomGame; return; }
    const pool = shuffle(D.photos), ans = pool[0], opts = shuffle(pool.slice(0,4));
    const fx = 15 + Math.random()*70, fy = 15 + Math.random()*70; const zooms = [1100, 700, 420, 240, 130]; let z = 0;
    $('#pg').innerHTML = `${scoreBar(sc)}<p class="bal-k">${sc.round+1}/${R} · ${esc(nm(sc.turn))} 차례</p>
      <div class="zoom-view"><div class="zv" id="zv"></div><div class="zv-pts" id="zvPts">5점</div><div class="zv-bar"><i id="zvBar"></i></div></div>
      <p class="pg-hint">어떤 사진의 일부일까?</p><div class="zoom-opts">${opts.map(o => `<button data-id="${o.id}"><span class="im" data-p="${o.id}"></span></button>`).join('')}</div>`;
    const zv = $('#zv'); photo(ans.id, 'f').then(u => { zv.style.backgroundImage = `url(${u})`; });
    const setZ = () => { zv.style.backgroundSize = zooms[z] + '%'; zv.style.backgroundPosition = `${fx}% ${fy}%`; $('#zvPts').textContent = `${5-z}점`; $('#zvBar').style.width = ((5-z)/5*100) + '%'; };
    setZ(); timer = setInterval(() => { if (!alive()) return clearInterval(timer); if (z < zooms.length-1) { z++; setZ(); } }, 2600);
    $$('#pg .zoom-opts .im').forEach(el => bg(el, el.dataset.p, 't'));
    $$('#pg .zoom-opts button').forEach(b => b.onclick = () => { clearInterval(timer); const ok = b.dataset.id === ans.id; const pts = ok ? 5 - z : 0; sc[sc.turn] += pts;
      zv.style.backgroundSize = '100%'; zv.style.backgroundPosition = 'center'; zv.classList.add('reveal');
      $$('#pg .zoom-opts button').forEach(x => x.classList.add(x.dataset.id === ans.id ? 'right' : (x === b ? 'wrong' : 'dim')));
      $('#zvPts').textContent = ok ? `+${pts}점!` : '땡!'; $('#zvPts').classList.add(ok ? 'ok' : 'x'); if (ok) burst();
      setTimeout(() => { sc.turn = sc.turn === 'A' ? 'B' : 'A'; sc.round++; round(); }, 1600); });
  };
  round();
}

// 2) 사진 퍼즐: 3x3 조각을 두 개씩 눌러 바꾸기. 둘 다 해보고 더 빠른 사람이 승리
function puzzleGame(){
  const N = 3; let pic = null, order = [], sel = null, t0 = 0, tick = null, moves = 0; const res = {};
  overlay(`<div class="pg" id="pg" data-g="puzzle"></div>`); const alive = () => { const e = document.getElementById("pg"); return e && e.dataset.g === "puzzle" && !document.getElementById("gameOv").classList.contains("hidden"); };
  const [a,b] = names(); let who = 'A';
  const start = () => {
    pic = shuffle(D.photos.filter(p => p.h >= p.w))[0] || D.photos[0];
    order = shuffle([...Array(N*N).keys()]); if (order.every((v,i) => v === i)) order.reverse(); sel = null; moves = 0;
    $('#pg').innerHTML = `<p class="bal-k">${esc(who==='A'?a:b)} 차례 · 두 조각을 눌러 자리 바꾸기</p><div class="pz-time"><b id="pzT">0.0</b>초 · <span id="pzM">0</span>번</div>
      <div class="puzzle" id="pz">${order.map((v,i) => `<button data-i="${i}"></button>`).join('')}</div><button class="link-btn" id="pzPeek">원본 살짝 보기</button>`;
    photo(pic.id, 'f').then(u => { $$('#pz button').forEach((el,i) => { el.style.backgroundImage = `url(${u})`; }); paint(); });
    t0 = performance.now(); clearInterval(tick); tick = setInterval(() => { if (!alive()) return clearInterval(tick); const e = $('#pzT'); if (e) e.textContent = ((performance.now()-t0)/1000).toFixed(1); }, 100);
    $$('#pz button').forEach(el => el.onclick = () => { const i = +el.dataset.i; if (sel == null) { sel = i; el.classList.add('sel'); return; } if (sel === i) { sel = null; el.classList.remove('sel'); return; }
      [order[sel], order[i]] = [order[i], order[sel]]; moves++; $('#pzM').textContent = moves; $$('#pz button').forEach(x => x.classList.remove('sel')); sel = null; paint();
      if (order.every((v,k) => v === k)) { clearInterval(tick); const tm = (performance.now()-t0)/1000; res[who] = tm; $('#pz').classList.add('done'); burst();
        setTimeout(() => { if (!alive()) return; if (who === 'A') { who = 'B'; $('#pg').innerHTML = `<div class="bal-cover"><p>${esc(a)} ${tm.toFixed(1)}초!</p><button class="pill" id="pzNext">${esc(b)} 차례</button></div>`; $('#pzNext').onclick = start; }
          else { recordGame('puzzle', res.A, res.B); const win = res.A === res.B ? null : (res.A < res.B ? 'A' : 'B'); const best = st.get('puzBest', 0); const mn = Math.min(res.A, res.B); if (!best || mn < best) st.set('puzBest', +mn.toFixed(1));
            $('#pg').innerHTML = `<div class="bal pg-end"><p class="bal-k">사진 퍼즐</p><div class="trophy">🧩</div><h3 class="tl-q">${win ? `${esc(win==='A'?a:b)} 승리!` : '무승부!'}</h3><div class="bal-r"><div><small>${esc(a)}</small><b>${res.A.toFixed(1)}초</b></div><div><small>${esc(b)}</small><b>${res.B.toFixed(1)}초</b></div></div><p class="bal-s">우리 최고 기록 ${st.get('puzBest')}초</p>${win ? loserWish(win==='A'?b:a) : ''}<button class="pill soft" id="pgAgain">한 판 더</button></div>`;
            if (win) bindLoser(win==='A'?'B':'A', '퍼즐 승자 소원 하나'); $('#pgAgain').onclick = puzzleGame; } }, 900); } });
    $('#pzPeek').onclick = () => { $('#pz').classList.add('peek'); setTimeout(() => $('#pz').classList.remove('peek'), 1200); t0 -= 3000; };
  };
  const paint = () => $$('#pz button').forEach((el,i) => { const v = order[i], x = v % N, y = Math.floor(v / N); el.style.backgroundSize = `${N*100}% ${N*100}%`; el.style.backgroundPosition = `${x/(N-1)*100}% ${y/(N-1)*100}%`; el.classList.toggle('ok', v === i); });
  start();
}

// 3) 같은 사진 찾기: 사진 카드 짝 맞추기, 맞히면 한 번 더
function memoryGame(){
  const sc = {A:0, B:0, turn:'A'}; overlay(`<div class="pg" id="pg" data-g="memory"></div>`); const alive = () => { const e = document.getElementById("pg"); return e && e.dataset.g === "memory" && !document.getElementById("gameOv").classList.contains("hidden"); };
  const picks = shuffle(D.photos).slice(0,8), cards = shuffle([...picks, ...picks].map((p,i) => ({id:p.id, k:i})));
  let open = [], lock = false, found = 0;
  $('#pg').innerHTML = `<div id="memSc">${scoreBar(sc)}</div><div class="memory" id="mem">${cards.map((c,i) => `<button data-i="${i}"><span class="back">us</span><span class="front im" data-p="${c.id}"></span></button>`).join('')}</div>`;
  $$('#mem .front').forEach(el => bg(el, el.dataset.p, 't'));
  $$('#mem button').forEach(b => b.onclick = () => { if (lock || b.classList.contains('flip')) return; b.classList.add('flip'); open.push(b);
    if (open.length === 2) { lock = true; const [x,y] = open, same = cards[x.dataset.i].id === cards[y.dataset.i].id;
      setTimeout(() => { if (!alive()) return; if (same) { x.classList.add('got'); y.classList.add('got'); sc[sc.turn]++; found++; } else { x.classList.remove('flip'); y.classList.remove('flip'); sc.turn = sc.turn === 'A' ? 'B' : 'A'; }
        open = []; lock = false; $('#memSc').innerHTML = scoreBar(sc);
        if (found === picks.length) { recordGame('memory', sc.A, sc.B); setTimeout(() => { $('#pg').innerHTML = pgEnd(sc, '같은 사진 찾기'); if (sc.A !== sc.B) { burst(); bindLoser(sc.A > sc.B ? 'B' : 'A', '짝 맞추기 승자 소원 하나'); } $('#pgAgain').onclick = memoryGame; }, 600); } }, same ? 450 : 900); } });
}

// 4) 언제였을까: 사진을 보고 언제 찍었는지 맞히기
function whenGame(){
  const sc = {A:0, B:0, turn:'A', round:0}, R = 6; overlay(`<div class="pg" id="pg" data-g="when"></div>`); const alive = () => { const e = document.getElementById("pg"); return e && e.dataset.g === "when" && !document.getElementById("gameOv").classList.contains("hidden"); };
  const months = [...new Set(D.photos.map(p => p.date.slice(0,7)))];
  const nm = k => names()[k==='A'?0:1];
  const round = () => {
    if (!alive()) return;
    if (sc.round >= R) { recordGame('when', sc.A, sc.B); $('#pg').innerHTML = pgEnd(sc, '언제였을까?'); if (sc.A !== sc.B) { burst(); bindLoser(sc.A > sc.B ? 'B' : 'A', '추억 퀴즈 승자 소원 하나'); } $('#pgAgain').onclick = whenGame; return; }
    const p = shuffle(D.photos)[0], right = p.date.slice(0,7);
    const near = months.filter(m => m !== right).sort((x,y) => Math.abs(new Date(x) - new Date(right)) - Math.abs(new Date(y) - new Date(right)));
    const opts = shuffle([right, ...shuffle(near.slice(0,6)).slice(0,3)]);
    $('#pg').innerHTML = `${scoreBar(sc)}<p class="bal-k">${sc.round+1}/${R} · ${esc(nm(sc.turn))} 차례</p><div class="when-photo" id="wp"></div><p class="pg-hint">이 사진, 언제였을까?</p><div class="when-opts">${opts.map(o => `<button data-m="${o}">${ym(o+'-01')}</button>`).join('')}</div>`;
    photo(p.id, 'f').then(u => { $('#wp').style.backgroundImage = `url(${u})`; });
    $$('#pg .when-opts button').forEach(b => b.onclick = () => { const ok = b.dataset.m === right; if (ok) { sc[sc.turn] += 2; burst(); }
      $$('#pg .when-opts button').forEach(x => x.classList.add(x.dataset.m === right ? 'right' : (x === b ? 'wrong' : 'dim')));
      $('#wp').insertAdjacentHTML('beforeend', `<span class="wp-tag">${pdate(p.date)} · D+${photoDay(p).toLocaleString()}${caps()[p.id] ? ' · ' + esc(caps()[p.id]) : ''}</span>`);
      setTimeout(() => { sc.turn = sc.turn === 'A' ? 'B' : 'A'; sc.round++; round(); }, 1700); });
  };
  round();
}


/* ================= RANKING ================= */
const GAMES = {quiz:['커플 퀴즈','점'], zoom:['확대 사진 맞히기','점'], puzzle:['사진 퍼즐','초',true], memory:['같은 사진 찾기','쌍'], when:['언제였을까?','점'], ten:['10초 맞추기','초 차이',true]};
function recordGame(g, A, B){
  const lower = !!(GAMES[g] && GAMES[g][2]); const w = A === B ? null : ((lower ? A < B : A > B) ? 'A' : 'B');
  const s = st.get('scores', {log:[], best:{}}); s.log = s.log || []; s.best = s.best || {};
  s.log.push({g, A:+(+A).toFixed(2), B:+(+B).toFixed(2), w, t:Date.now()}); if (s.log.length > 300) s.log = s.log.slice(-300);
  const b = s.best[g] = s.best[g] || {}; ['A','B'].forEach(k => { const v = k === 'A' ? A : B; if (b[k] == null || (lower ? v < b[k] : v > b[k])) b[k] = +(+v).toFixed(2); });
  st.set('scores', s); renderRank();
}
function renderRank(){
  const box = $('#p-rank'); if (!box) return;
  const [a,b] = names(), s = st.get('scores', {log:[], best:{}}), log = s.log || [];
  const wins = k => log.filter(x => x.w === k).length, wa = wins('A'), wb = wins('B'), lead = wa === wb ? null : (wa > wb ? 'A' : 'B');
  const nm = k => k === 'A' ? a : b;
  const month = new Date().toISOString().slice(0,7), mlog = log.filter(x => new Date(x.t).toISOString().slice(0,7) === month);
  const mw = k => mlog.filter(x => x.w === k).length, mvp = mlog.length ? (mw('A') === mw('B') ? null : (mw('A') > mw('B') ? 'A' : 'B')) : null;
  box.innerHTML = `<div class="rank-hero"><div class="rh ${lead==='A'?'lead':''}"><span class="crown">${lead==='A'?'👑':''}</span><b>${wa}</b><small>${esc(a)}</small></div><div class="rh-mid"><p>통산 승리</p><em>${log.length}판</em></div><div class="rh ${lead==='B'?'lead':''}"><span class="crown">${lead==='B'?'👑':''}</span><b>${wb}</b><small>${esc(b)}</small></div></div>
    <div class="mvp">${new Date().getMonth()+1}월 MVP · <b>${mvp ? esc(nm(mvp)) : (mlog.length ? '공동 1위' : '아직 없음')}</b><span>${mw('A')} : ${mw('B')}</span></div>
    <h4 class="sh4">게임별 기록</h4>
    <div class="rank-games">${Object.entries(GAMES).map(([g,[t,u,lower]]) => { const gl = log.filter(x => x.g === g), ga = gl.filter(x => x.w==='A').length, gb = gl.filter(x => x.w==='B').length, bs = (s.best||{})[g] || {};
      const champ = ga === gb ? null : (ga > gb ? 'A' : 'B'); const fmtv = v => v == null ? '—' : (Number.isInteger(v) ? v : v.toFixed(lower ? 2 : 1)) + u;
      return `<div class="rg"><div class="rg-h"><b>${t}</b>${champ ? `<em>${esc(nm(champ))} 우세</em>` : ''}</div><div class="rg-bar"><i class="a" data-w="${gl.length ? ga/gl.length*100 : 50}"></i><i class="b" data-w="${gl.length ? gb/gl.length*100 : 50}"></i></div>
        <div class="rg-row"><span>${esc(a)} <b>${ga}승</b> · 최고 ${fmtv(bs.A)}</span><span>${esc(b)} <b>${gb}승</b> · 최고 ${fmtv(bs.B)}</span></div></div>`; }).join('')}</div>
    <h4 class="sh4">최근 대결</h4>
    <ul class="rank-log">${log.slice(-15).reverse().map(x => `<li><span class="g">${(GAMES[x.g]||['?'])[0]}</span><span class="sc"><b class="${x.w==='A'?'w':''}">${x.A}</b> : <b class="${x.w==='B'?'w':''}">${x.B}</b></span><span class="t">${x.w ? esc(nm(x.w)) + ' 승' : '무승부'} · ${dstr(x.t).slice(5)}</span></li>`).join('') || '<li class="empty-l">아직 대결 기록이 없어요. 미니게임을 해보세요!</li>'}</ul>
    <div class="navrow center"><button id="rkReset">기록 초기화</button></div>`;
  $$('#p-rank .rg-bar i').forEach(i => i.style.width = i.dataset.w + '%');
  $('#rkReset').onclick = () => { if (confirm('랭킹 기록을 모두 지울까요? 두 폰 모두에서 지워져요')) { st.set('scores', {log:[], best:{}}); renderRank(); } };
}


/* ================= DUEL: 각자 폰으로 하는 대결 ================= */
const DUEL_G = {balance:{t:'밸런스 게임', n:5}, tele:{t:'이심전심', n:5}, zoom:{t:'확대 사진 맞히기', n:5}, when:{t:'언제였을까?', n:5}, puzzle:{t:'사진 퍼즐', n:1}, ten:{t:'10초 맞추기', n:1}};
const rngOf = seed => { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
const sshuffle = (arr, rnd) => { const a = arr.slice(); for (let i = a.length-1; i > 0; i--) { const j = Math.floor(rnd()*(i+1)); [a[i],a[j]] = [a[j],a[i]]; } return a; };
const duel = () => st.get('duel', null);
const dstate = k => { const d = duel(), x = st.get('duel'+k, null); return d && x && x.id === d.id ? x : null; };
let duelOpen = false, duelTimer = null, duelRoundT0 = 0;
function startDuel(g){
  const d = {id: uid(), g, seed: Math.floor(Math.random()*1e9), by: me(), at: Date.now()};
  st.set('duel', d); st.set('duel'+me(), {id: d.id, r: [], done: false}); openDuel();
}
function joinDuel(){ const d = duel(); if (!d) return; if (!dstate(me())) st.set('duel'+me(), {id: d.id, r: [], done: false}); hideInvite(); openDuel(); }
function duelPlan(d){
  const rnd = rngOf(d.seed), n = DUEL_G[d.g].n;
  if (d.g === 'balance') return sshuffle(BAL, rnd).slice(0, n);
  if (d.g === 'tele') return sshuffle(TELE, rnd).slice(0, n);
  if (d.g === 'zoom') return [...Array(n)].map(() => { const pool = sshuffle(D.photos, rnd); return {ans: pool[0].id, opts: sshuffle(pool.slice(0,4).map(p => p.id), rnd), fx: 15 + rnd()*70, fy: 15 + rnd()*70}; });
  if (d.g === 'when') { const months = [...new Set(D.photos.map(p => p.date.slice(0,7)))]; return [...Array(n)].map(() => { const p = sshuffle(D.photos, rnd)[0], right = p.date.slice(0,7); const near = months.filter(m => m !== right).sort((x,y) => Math.abs(new Date(x) - new Date(right)) - Math.abs(new Date(y) - new Date(right))); return {id: p.id, right, opts: sshuffle([right, ...sshuffle(near.slice(0,6), rnd).slice(0,3)], rnd)}; }); }
  if (d.g === 'puzzle') { const pic = sshuffle(D.photos.filter(p => p.h >= p.w), rnd)[0] || D.photos[0]; let order = sshuffle([...Array(9).keys()], rnd); if (order.every((v,i) => v === i)) order.reverse(); return [{pic: pic.id, order}]; }
  return [{}];
}
function saveMine(fn){ const k = me(), x = dstate(k) || {id: duel().id, r: [], done: false}; fn(x); st.set('duel'+k, x); }
function duelHead(d){ const [a,b] = names(), n = DUEL_G[d.g].n; const pr = k => { const x = dstate(k); return !x ? '참여 전' : x.done ? '완료' : `${x.r.filter(v => v != null).length}/${n}`; };
  return `<div class="duel-head"><b>${DUEL_G[d.g].t}</b><div class="dh-row"><span class="${me()==='A'?'me':''}">${esc(a)} · ${pr('A')}</span><span class="${me()==='B'?'me':''}">${esc(b)} · ${pr('B')}</span></div></div>`; }
function openDuel(){
  const d = duel(); if (!d) return;
  overlay(`<div class="pg" id="pg" data-g="duel-${d.id}"></div>`); duelOpen = true;
  const o = $('#gameOv'); const obs = new MutationObserver(() => { if (o.classList.contains('hidden')) { duelOpen = false; clearInterval(duelTimer); obs.disconnect(); } }); obs.observe(o, {attributes: true, attributeFilter: ['class']});
  renderDuel();
}
function renderDuel(){
  const d = duel(), box = $('#pg'); if (!d || !box || box.dataset.g !== 'duel-'+d.id) return;
  clearInterval(duelTimer);
  const [a,b] = names(), nm = k => k === 'A' ? a : b, mine = dstate(me()) || {r: []}, oth = dstate(other(me())), plan = duelPlan(d), n = plan.length;
  const i = mine.r.findIndex(v => v == null) >= 0 ? mine.r.findIndex(v => v == null) : mine.r.length;
  if (!mine.done && i < n) return duelRound(d, plan, i, box);
  // 내 차례 끝 → 결과/대기
  const both = oth && oth.done, A = dstate('A'), B = dstate('B');
  if (!both) { box.innerHTML = duelHead(d) + `<div class="flow-card pass"><p>내 기록은 저장했어요</p><h3>${esc(nm(other(me())))}${josa(nm(other(me())),'을','를')} 기다리는 중…</h3><div class="typing"><i></i><i></i><i></i></div><p class="hint">상대 폰에 대결 알림이 떠요</p></div>${duelTable(d, plan, A, B, false)}`; return; }
  const score = x => d.g === 'puzzle' || d.g === 'ten' ? +(x.r[0]||0) : x.r.reduce((s,v) => s + (+v||0), 0);
  let res = '';
  if (d.g === 'balance' || d.g === 'tele') { const m = plan.filter((_,k) => d.g === 'balance' ? A.r[k] === B.r[k] : norm(A.r[k]) === norm(B.r[k])).length; res = `<div class="trophy">${m >= Math.ceil(n/2) ? '💞' : '🙃'}</div><h3 class="tl-q">${n}개 중 ${m}개 통했어요</h3>`; if (m === n) burst(); }
  else { const sa = score(A), sb = score(B), lower = d.g === 'puzzle' || d.g === 'ten'; const win = sa === sb ? null : ((lower ? sa < sb : sa > sb) ? 'A' : 'B');
    const unit = d.g === 'puzzle' ? '초' : d.g === 'ten' ? '초 차이' : '점';
    res = `<div class="trophy">${win ? '🏆' : '🤝'}</div><h3 class="tl-q">${win ? `${esc(nm(win))} 승리!` : '무승부!'}</h3><div class="bal-r"><div><small>${esc(a)}</small><b>${lower ? sa.toFixed(2) : sa}${unit}</b></div><div><small>${esc(b)}</small><b>${lower ? sb.toFixed(2) : sb}${unit}</b></div></div>${win ? loserWish(nm(win === 'A' ? 'B' : 'A')) : ''}`;
    const my = dstate(me()), ot = dstate(other(me()));
    if (!st.get('duelRec', {})[d.id] && (my.doneAt||0) >= (ot.doneAt||0)) { const rc = st.get('duelRec', {}); rc[d.id] = 1; rawSet('duelRec', rc); recordGame(d.g, sa, sb); }
    if (win) { setTimeout(() => bindLoser(win === 'A' ? 'B' : 'A', `${DUEL_G[d.g].t} 승자 소원 하나`), 0); if (win === me()) burst(); } }
  box.innerHTML = duelHead(d) + `<div class="bal pg-end">${res}</div>${duelTable(d, plan, A, B, true)}<button class="pill soft" id="duelAgain">한 판 더</button>`;
  $('#duelAgain').onclick = () => startDuel(d.g);
}
function duelTable(d, plan, A, B, open){
  if (d.g === 'puzzle' || d.g === 'ten' || !A && !B) return '';
  const [a,b] = names();
  const cell = (x, k) => { const v = x && x.r[k]; if (v == null) return '<i class="q">?</i>'; if (!open) return x === dstate(me()) ? fmtAns(d, plan[k], v) : '<i class="q">✓</i>'; return fmtAns(d, plan[k], v); };
  return `<div class="duel-tbl"><div class="dt-h"><span></span><b>${esc(a)}</b><b>${esc(b)}</b></div>${plan.map((p,k) => { const m = open && A && B && A.r[k] != null && B.r[k] != null && (d.g === 'tele' ? norm(A.r[k]) === norm(B.r[k]) : A.r[k] === B.r[k]); return `<div class="dt-r ${m ? 'm' : ''}"><span>${esc(d.g === 'balance' || d.g === 'tele' ? (typeof p === 'string' ? p : '') : `${k+1}라운드`)}</span><em>${cell(A,k)}</em><em>${cell(B,k)}</em></div>`; }).join('')}</div>`;
}
function fmtAns(d, p, v){ if (d.g === 'balance') return esc(p.split(' vs ')[v]); if (d.g === 'tele') return esc(v); return `${v}점`; }
function finishMine(){ saveMine(x => { x.done = true; x.doneAt = Date.now(); }); }
function duelRound(d, plan, i, box){
  const p = plan[i], n = plan.length;
  const answer = v => { saveMine(x => { x.r[i] = v; if (x.r.filter(y => y != null).length >= n) { x.done = true; x.doneAt = Date.now(); } }); setTimeout(renderDuel, d.g === 'zoom' || d.g === 'when' ? 1300 : 250); };
  if (d.g === 'balance') { const [l,r] = p.split(' vs ');
    box.innerHTML = duelHead(d) + `<p class="bal-k">${i+1}/${n} · 몰래 골라요</p><div class="bal-q"><button data-v="0">${esc(l)}</button><span>vs</span><button data-v="1">${esc(r)}</button></div><p class="hint">둘 다 고르면 결과가 공개돼요</p>`;
    $$('#pg .bal-q [data-v]').forEach(x => x.onclick = () => { haptic(); x.classList.add('picked'); answer(+x.dataset.v); }); return; }
  if (d.g === 'tele') {
    box.innerHTML = duelHead(d) + `<p class="bal-k">${i+1}/${n} · 같은 답을 노려요</p><h3 class="tl-q">${esc(p)}</h3><form class="quick" id="tlF" autocomplete="off"><input id="tlIn" maxlength="20" placeholder="한 단어로" enterkeyhint="done"><button aria-label="입력"><svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button></form>`;
    focusLater($('#tlIn')); $('#tlF').onsubmit = e => { e.preventDefault(); const v = $('#tlIn').value.trim(); if (!v) return; $('#tlIn').blur(); answer(v); }; return; }
  if (d.g === 'zoom') { const zooms = [1100, 700, 420, 240, 130]; let z = 0;
    box.innerHTML = duelHead(d) + `<p class="bal-k">${i+1}/${n}</p><div class="zoom-view"><div class="zv" id="zv"></div><div class="zv-pts" id="zvPts">5점</div><div class="zv-bar"><i id="zvBar"></i></div></div><p class="pg-hint">어떤 사진의 일부일까? 빨리 맞힐수록 높은 점수</p><div class="zoom-opts">${p.opts.map(id => `<button data-id="${id}"><span class="im" data-p="${id}"></span></button>`).join('')}</div>`;
    const zv = $('#zv'); photo(p.ans, 'f').then(u => { zv.style.backgroundImage = `url(${u})`; });
    const setZ = () => { zv.style.backgroundSize = zooms[z] + '%'; zv.style.backgroundPosition = `${p.fx}% ${p.fy}%`; $('#zvPts').textContent = `${5-z}점`; $('#zvBar').style.width = ((5-z)/5*100) + '%'; };
    setZ(); duelTimer = setInterval(() => { if (!$('#zv')) return clearInterval(duelTimer); if (z < zooms.length-1) { z++; setZ(); } }, 2600);
    $$('#pg .zoom-opts .im').forEach(el => bg(el, el.dataset.p, 't'));
    $$('#pg .zoom-opts button').forEach(btn => btn.onclick = () => { if (box.dataset.lock) return; box.dataset.lock = 1; clearInterval(duelTimer); const ok = btn.dataset.id === p.ans, pts = ok ? 5 - z : 0;
      zv.style.backgroundSize = '100%'; zv.style.backgroundPosition = 'center'; $$('#pg .zoom-opts button').forEach(x => x.classList.add(x.dataset.id === p.ans ? 'right' : (x === btn ? 'wrong' : 'dim')));
      $('#zvPts').textContent = ok ? `+${pts}점!` : '땡!'; $('#zvPts').classList.add(ok ? 'ok' : 'x'); if (ok) burst(); delete box.dataset.lock; answer(pts); }); return; }
  if (d.g === 'when') {
    box.innerHTML = duelHead(d) + `<p class="bal-k">${i+1}/${n}</p><div class="when-photo" id="wp"></div><p class="pg-hint">이 사진, 언제였을까?</p><div class="when-opts">${p.opts.map(o => `<button data-m="${o}">${ym(o+'-01')}</button>`).join('')}</div>`;
    photo(p.id, 'f').then(u => { const w = $('#wp'); if (w) w.style.backgroundImage = `url(${u})`; });
    $$('#pg .when-opts button').forEach(btn => btn.onclick = () => { if (box.dataset.lock) return; box.dataset.lock = 1; const ok = btn.dataset.m === p.right; if (ok) burst();
      $$('#pg .when-opts button').forEach(x => x.classList.add(x.dataset.m === p.right ? 'right' : (x === btn ? 'wrong' : 'dim')));
      const ph = D.photos.find(x => x.id === p.id); $('#wp').insertAdjacentHTML('beforeend', `<span class="wp-tag">${pdate(ph.date)} · D+${photoDay(ph).toLocaleString()}</span>`); delete box.dataset.lock; answer(ok ? 2 : 0); }); return; }
  if (d.g === 'puzzle') { const order = p.order.slice(); let sel = null, moves = 0; const t0 = performance.now();
    box.innerHTML = duelHead(d) + `<p class="bal-k">두 조각을 눌러 자리 바꾸기 · 같은 퍼즐로 기록 대결</p><div class="pz-time"><b id="pzT">0.0</b>초 · <span id="pzM">0</span>번</div><div class="puzzle" id="pz">${order.map((_,k) => `<button data-i="${k}"></button>`).join('')}</div>`;
    const paint = () => $$('#pz button').forEach((el,k) => { const v = order[k], x = v % 3, y = Math.floor(v / 3); el.style.backgroundSize = '300% 300%'; el.style.backgroundPosition = `${x*50}% ${y*50}%`; el.classList.toggle('ok', v === k); });
    photo(p.pic, 'f').then(u => { $$('#pz button').forEach(el => el.style.backgroundImage = `url(${u})`); paint(); });
    duelTimer = setInterval(() => { const e = $('#pzT'); if (!e) return clearInterval(duelTimer); e.textContent = ((performance.now()-t0)/1000).toFixed(1); }, 100);
    $$('#pz button').forEach(el => el.onclick = () => { const k = +el.dataset.i; if (sel == null) { sel = k; el.classList.add('sel'); return; } if (sel === k) { sel = null; el.classList.remove('sel'); return; }
      [order[sel], order[k]] = [order[k], order[sel]]; moves++; $('#pzM').textContent = moves; $$('#pz button').forEach(x => x.classList.remove('sel')); sel = null; paint();
      if (order.every((v,j) => v === j)) { clearInterval(duelTimer); const tm = (performance.now()-t0)/1000; $('#pz').classList.add('done'); burst(); setTimeout(() => answer(+tm.toFixed(2)), 700); } }); return; }
  if (d.g === 'ten') { let t0 = 0, raf = 0, running = false;
    box.innerHTML = duelHead(d) + `<p class="bal-k">숫자가 사라져도 정확히 10초</p><div class="ten-clock" id="tc">0.00</div><button class="ten-btn" id="tb">시작</button>`;
    $('#tb').onclick = () => { if (!running) { running = true; t0 = performance.now(); $('#tb').textContent = '멈춰!'; $('#tb').classList.add('go'); const tick = () => { const s2 = (performance.now()-t0)/1000; const c = $('#tc'); if (!c) return; c.textContent = s2 < 3 ? s2.toFixed(2) : '?.??'; raf = requestAnimationFrame(tick); }; tick(); }
      else { cancelAnimationFrame(raf); const s2 = (performance.now()-t0)/1000; $('#tc').textContent = s2.toFixed(2); $('#tb').disabled = true; answer(+Math.abs(s2 - 10).toFixed(2)); } }; return; }
}
// 초대 알림: 상대가 대결을 시작하면 내 폰 위에 뜸
function showInvite(){ const d = duel(); if (!d || d.by === me() || dstate(me()) || Date.now() - d.at > 30*60*1000 || duelOpen) return hideInvite();
  let el = $('#duelInvite'); if (!el) { el = document.createElement('div'); el.id = 'duelInvite'; el.className = 'duel-invite'; document.body.appendChild(el); }
  const [a,b] = names(), by = d.by === 'A' ? a : b;
  el.innerHTML = `<div><b>${esc(by)}${josa(by,'이','가')} ${DUEL_G[d.g].t} 대결 신청!</b><span>각자 폰으로 같이 해요</span></div><button class="pill rose" id="diJoin">참여</button><button class="di-x" id="diX" aria-label="닫기">×</button>`;
  el.classList.add('on'); haptic(30); $('#diJoin').onclick = joinDuel; $('#diX').onclick = () => { el.classList.remove('on'); el.dataset.dismiss = d.id; };
  if (el.dataset.dismiss === d.id) el.classList.remove('on'); }
function hideInvite(){ const el = $('#duelInvite'); if (el) el.classList.remove('on'); }
function onDuelUpdate(){ if (duelOpen) { const box = $('#pg'); const d = duel(); if (box && d && box.dataset.g !== 'duel-'+d.id && d.by !== me()) { showInvite(); return; } if (!box || !box.querySelector('.zoom-view,.puzzle,#tc,#tlIn,.bal-q,.when-opts') || dstate(me())?.done) renderDuel(); else { const h = box.querySelector('.duel-head'); if (h && d) h.outerHTML = duelHead(d); } } else showInvite(); }

/* ================= EVENTS ================= */
function bdays(){ return st.get('bdays', D.bdays || {A:'', B:''}); }
function eventList(){
  const [a,b] = names(), now = new Date(), today = new Date(now.getFullYear(), now.getMonth(), now.getDate()), out = [];
  const nextMD = md => { const [m,d] = md.split('-').map(Number); let x = new Date(today.getFullYear(), m-1, d); if (x < today) x = new Date(today.getFullYear()+1, m-1, d); return x; };
  const n = dayNum(), nh = Math.max(100, Math.ceil(n/100)*100);
  out.push({id:'d'+nh, kind:'day', t:`${nh.toLocaleString()}일`, date:dateOf(nh), theme:'rose'});
  const sm = mid(startStr()); let yrs = today.getFullYear() - sm.getFullYear(); let ad = new Date(sm); ad.setFullYear(sm.getFullYear()+yrs); if (ad < today) { yrs++; ad = new Date(sm); ad.setFullYear(sm.getFullYear()+yrs); }
  if (yrs > 0) out.push({id:'y'+yrs, kind:'year', t:`${yrs}주년`, date:ad, theme:'gold'});
  [['xmas','크리스마스','12-25','green'],['newyear','새해','01-01','night'],['valentine','발렌타인데이','02-14','rose'],['white','화이트데이','03-14','sky'],['pepero','빼빼로데이','11-11','gold']].forEach(([id,t,md,th]) => out.push({id, kind:id, t, date:nextMD(md), theme:th}));
  const bd = bdays(), by = D.byear || {}; const bt = (k, nm, md) => { const dt = nextMD(md); const age = by[k] ? dt.getFullYear() - by[k] : 0; return {id:'bd'+k, kind:'bday', who:k, t: age ? `${nm} ${age}번째 생일` : `${nm} 생일`, date:dt, theme: k==='A'?'sky':'rose'}; }; if (bd.A) out.push(bt('A', a, bd.A)); if (bd.B) out.push(bt('B', b, bd.B));
  return out.map(e => ({...e, dd: Math.round((e.date - today)/864e5)})).sort((x,y) => x.dd - y.dd);
}
const EVP = {
  day:{sub:'백 일마다 오는 우리 날', mis:['지난 100일 사진 중 베스트 1장씩 고르기','100일 동안 제일 고마웠던 순간 말하기','다음 100일 작은 약속 하나','소원권 1장씩 주고받기'], q:['지난 100일 중 제일 좋았던 하루는?','요즘 나한테 제일 고마운 건?','다음 100일 안에 꼭 같이 하고 싶은 건?'], w:['다음 데이트 코스 내 맘대로']},
  year:{sub:'처음 만난 날, 다시 그날', mis:['처음 만난 장소 다시 가보기','1년 전 오늘 사진 찾아보기','서로에게 상장 하나씩 수여','올해의 우리 노래 정하기'], q:['처음 만났을 때 나 어땠어?','1년 동안 제일 많이 변한 우리 모습은?','내년 이맘때 우리는 뭐 하고 있을까?'], w:['기념일 하루 종일 내 맘대로']},
  xmas:{sub:'트리 앞에서 한 장', mis:['트리 앞에서 같은 포즈로 사진','1만 원 선물 교환','캐롤 한 곡 같이 부르기','내년 크리스마스 계획 적기'], q:['어릴 때 받은 최고의 선물은?','올해 산타에게 받고 싶은 건?','우리 크리스마스 전통 하나 만든다면?'], w:['따뜻한 음료 배달권','크리스마스 영화 고르기권']},
  newyear:{sub:'새해 첫 소원은 같이', mis:['올해 목표 3개씩 적기','새해 첫 사진 남기기','연말에 열릴 타임캡슐 편지 쓰기','떡국 같이 먹기'], q:['작년 우리 베스트 모먼트는?','올해 서로에게 바라는 한 가지는?','올해 같이 배우고 싶은 건?'], w:['올해 첫 소원 들어주기']},
  valentine:{sub:'달달한 하루', mis:['초콜릿 하나씩 직접 고르기','손편지 세 줄','서로의 사랑스러운 점 5개','둘만의 디저트 데이트'], q:['내가 제일 설렜던 순간은?','나만 아는 너의 귀여운 모습은?','우리 사랑을 맛으로 하면?'], w:['디저트 무제한권']},
  white:{sub:'답장하는 날', mis:['사탕 꽃다발 or 작은 선물','발렌타인 답장 편지','같이 산책 30분','오늘의 커플 사진'], q:['요즘 나한테 하고 싶은 말은?','내 어떤 말에 제일 힘이 났어?','올봄에 같이 가고 싶은 곳은?'], w:['봄 데이트 코스 지정권']},
  pepero:{sub:'과자 하나, 웃음 하나', mis:['빼빼로 게임 (짧게 남기기)','서로 다른 맛 골라 교환','놀이공원 데이트 계획 세우기'], q:['내가 좋아하는 과자 맞혀봐','우리 둘을 과자로 하면?'], w:['간식 심부름권']},
  bday:{sub:'오늘의 주인공', mis:['자정에 제일 먼저 축하하기','생일 케이크 + 초','주인공 소원권 3장 발급','1년 전 생일 사진 다시 보기'], q:['올해 생일 소원은?','올해의 나에게 한마디','작년 생일 이후 제일 행복했던 순간은?'], w:['생일 주인공 무엇이든 1회','하루 종일 공주/왕자 대접']}
};
function renderEvents(){
  const ev = eventList();
  const card = e => `<button class="ev ev-${e.theme}" data-id="${e.id}"><em>${e.dd === 0 ? '오늘' : 'D-' + e.dd}</em><b>${esc(e.t)}</b><span>${fmt(e.date).slice(2)} ${wk(e.date)}</span></button>`;
  $('#evLane').innerHTML = ev.slice(0,6).map(card).join('');
  $('#p-events').innerHTML = `${bdays().A && bdays().B ? '' : '<p class="hint">설정에서 생일을 넣으면 생일도 떠요</p>'}<div class="ev-grid">${ev.map(card).join('')}</div>`;
  $$('.ev').forEach(b => b.onclick = () => eventDetail(b.dataset.id));
}
function eventDetail(id){
  const e = eventList().find(x => x.id === id); if (!e) return; const pk = EVP[e.kind] || EVP.day;
  const key = 'ev:' + e.id + ':' + e.date.getFullYear(); const done = st.get(key, {});
  sheet(`<div class="ev-hero ev-${e.theme}"><em>${e.dd === 0 ? 'TODAY' : 'D-' + e.dd}</em><h3>${esc(e.t)}</h3><p>${fmt(e.date)} ${wk(e.date)}요일 · ${esc(pk.sub)}</p></div>
    <h4 class="sh4">미션</h4><ul class="ev-mis">${pk.mis.map((m,i) => `<li data-i="${i}" class="${done[i]?'on':''}"><i>${ic.check}</i><span>${esc(m)}</span></li>`).join('')}</ul>
    <h4 class="sh4">그날 나눌 질문</h4><div class="ev-q">${pk.q.map(q => `<p>${esc(q)}</p>`).join('')}</div>
    <h4 class="sh4">추천 소원권</h4><div class="ideas">${pk.w.map(w => `<button data-w="${esc(w)}">+ ${esc(w)}</button>`).join('')}</div>
    <div class="sheet-acts"><button class="primary" id="evLetter">이 날 열리는 타임캡슐 편지 쓰기</button></div>`, () => {
    $$('.ev-mis li').forEach(li => li.onclick = () => { const d = st.get(key, {}); d[li.dataset.i] = !d[li.dataset.i]; st.set(key, d); li.classList.toggle('on'); if (pk.mis.every((_,i) => st.get(key, {})[i])) burst(); });
    $$('#sheetBox .ideas [data-w]').forEach(x => x.onclick = () => { const w = wishes(); w.push({id:uid(), from: e.who ? (e.who === 'A' ? 'B' : 'A') : 'A', title:x.dataset.w, note:e.t, exp:'', created:Date.now(), used:false, mod:Date.now()}); saveWishes(w); renderWish(); x.disabled = true; x.textContent = '발급 완료'; toast('소원권 지갑에 넣었어요'); });
    $('#evLetter').onclick = () => letterNew(e.date, e.t);
  });
}

/* ================= TIME CAPSULE ================= */
const letters = () => st.get('letters', []);
const isoToday = () => fmt(new Date()).replace(/\./g, '-');
function renderLetters(){
  const [a,b] = names(), ls = letters().slice().sort((x,y) => x.openAt.localeCompare(y.openAt)), today = isoToday();
  $('#p-letters').innerHTML = `<p class="hint">열리는 날 전에는 쓴 사람도 못 읽어요</p>
   <button class="pill wide" id="lNew">편지 쓰기</button>
   <div class="letters">${ls.length ? ls.map(l => { const open = l.openAt <= today; const dd = Math.round((mid(l.openAt) - mid(today))/864e5);
     return `<button class="letter ${open?'open':''}" data-id="${l.id}"><div class="lt-env">${open ? ic.heart : ic.lock}</div><div><b>${esc(l.from==='A'?a:b)} → ${esc(l.from==='A'?b:a)}</b><span>${open ? `${pdate(l.openAt)} 열림 · 눌러서 읽기` : `${pdate(l.openAt)}에 열려요 · D-${dd}`}</span>${l.tag ? `<em>${esc(l.tag)}</em>` : ''}</div></button>`; }).join('') : `<div class="empty"><b>아직 묻어둔 편지가 없어요</b><p>다음 기념일에 열릴 편지를 써 보세요</p></div>`}</div>`;
  $('#lNew').onclick = () => letterNew();
  $$('.letter').forEach(x => x.onclick = () => letterRead(x.dataset.id));
}
function letterNew(date, tag){
  const [a,b] = names(); const nextH = fmt(dateOf(Math.ceil((dayNum()+1)/100)*100)).replace(/\./g,'-'); let def = date ? fmt(date).replace(/\./g,'-') : nextH; if (def <= isoToday()) def = nextH;
  sheet(`<h3>타임캡슐 편지</h3><div class="field"><label>누가 누구에게</label><div class="seg2" id="lFrom"><button data-v="A" class="${me()==='A'?'on':''}">${esc(a)} → ${esc(b)}</button><button data-v="B" class="${me()==='B'?'on':''}">${esc(b)} → ${esc(a)}</button></div></div>
   <div class="field"><label>열리는 날</label><input id="lDate" type="date" value="${def}"></div>
   <div class="field"><label>편지</label><textarea id="lBody" class="ta" rows="7" maxlength="1500" placeholder="그날의 너에게…"></textarea></div>
   <div class="sheet-acts"><button class="primary" id="lOk">봉인하기</button></div><p class="fine">봉인하면 열리는 날까지 아무도 읽을 수 없어요. 쓴 사람도요.</p>`, () => {
    let from = me(); $$('#lFrom button').forEach(x => x.onclick = () => { from = x.dataset.v; $$('#lFrom button').forEach(y => y.classList.toggle('on', y === x)); });
    $('#lOk').onclick = async () => { const body = $('#lBody').value.trim(), d = $('#lDate').value; if (!body || !d) return toast('날짜와 편지를 써주세요'); if (d <= isoToday()) return toast('내일 이후로 골라주세요');
      const sealed = await sealText({body}); const l = letters(); l.push({id:uid(), from, openAt:d, tag:tag || '', body:sealed, created:Date.now(), mod:Date.now()}); st.set('letters', l);
      closeSheet(); switchTab('play'); openScreen('letters'); renderLetters(); toast('편지를 묻어뒀어요'); };
  });
}
async function letterRead(id){
  const [a,b] = names(), l = letters().find(x => x.id === id), today = isoToday(); if (!l) return;
  if (l.openAt > today) { const dd = Math.round((mid(l.openAt) - mid(today))/864e5); return toast(`아직이에요 · ${dd}일 뒤에 열려요`); }
  let body = ''; try { body = (await openText(l.body)).body; } catch(e) { body = '(이 편지를 열 수 없어요)'; }
  sheet(`<div class="paper-letter"><p class="pl-to">To. ${esc(l.from==='A'?b:a)}</p><div class="pl-body">${esc(body).replace(/\n/g,'<br>')}</div><p class="pl-from">${dstr(l.created)}, ${esc(l.from==='A'?a:b)}${josa(l.from==='A'?a:b,'이가','가')}</p></div><div class="sheet-acts"><button class="danger" id="lDel">편지 지우기</button></div>`, () => {
    $('#lDel').onclick = () => { if (!confirm('이 편지를 지울까요?')) return; st.set('letters', letters().filter(x => x.id !== id)); const t = st.get('wishDel', []); t.push(id); st.set('wishDel', t); closeSheet(); renderLetters(); };
  });
}


/* ================= SYNC (두 폰 실시간 연동) ================= */
// 모든 내용은 우리 암호로 암호화해서 올라가요. 저장소(Firebase)에는 읽을 수 없는 문자열만 남아요.
const FB = 'https://lovechan-a737f-default-rtdb.asia-southeast1.firebasedatabase.app';
const SYNC_KEYS = new Set(['duel','duelA','duelB','quizSet','scores','puzBest','wishes','wishDel','letters','cardLog','stars','bk','aw','awI','quiz','done','prep','myCards','bdays','names','cards2','balScore','loveA']);
const syncable = k => SYNC_KEYS.has(k) || k.startsWith('ev:') || k.startsWith('rl:');
const fbKey = k => k.replace(/[.#$\[\]\/]/g, '_');
let ROOM = null, ES = null, syncOn = false; const pushT = {}; const pending = new Set();
const tKey = k => '_t:' + k;
const rawSet = st.set.bind(st);
st.set = (k, v) => { rawSet(k, v); if (syncOn && syncable(k)) { const t = Date.now(); rawSet(tKey(k), t); clearTimeout(pushT[k]); pushT[k] = setTimeout(() => push(k), 250); } };
async function push(k){ try { const t = st.get(tKey(k), Date.now()); const body = await sealText({k, v: st.get(k), t, by: me()}); await fetch(`${FB}/od/${ROOM}/kv/${encodeURIComponent(fbKey(k))}.json`, {method:'PUT', body: JSON.stringify(body)}); } catch(e) {} }
function mergeVal(k, local, remote, lt = 0, rt = 0){
  const L = local || {}, R = remote || {};
  if (k === 'aw' || k === 'quiz' || k === 'bk') { if ((R.gen||0) !== (L.gen||0)) return (R.gen||0) > (L.gen||0) ? remote : local; }
  if (k === 'aw') { const o = {gen: R.gen || L.gen}; new Set([...Object.keys(L), ...Object.keys(R)].filter(x => x !== 'gen')).forEach(i => { const l = L[i] || {}, r = R[i] || {}; o[i] = {}; ['A','B'].forEach(p => { const v = r[p] || l[p]; if (v) o[i][p] = v; }); }); return o; }
  if (k === 'quiz') { const base = rt >= lt ? {...R} : {...L}; base.ans = {...(L.ans||{}), ...(R.ans||{})}; base.r = {...(L.r||{}), ...(R.r||{})}; base.i = Math.max(L.i||0, R.i||0); if (L.rec || R.rec) base.rec = 1; return base; }
  if (k === 'bk') { const base = JSON.parse(JSON.stringify(rt >= lt ? R : L));
    ['A','B'].forEach(p => { const src = (R['m'+p]||0) >= (L['m'+p]||0) ? R : L; base[p] = src[p] || []; base['s'+p] = !!src['s'+p]; base['m'+p] = src['m'+p] || 0;
      const vs = (R['mv'+p]||0) >= (L['mv'+p]||0) ? R : L; if (base.items && vs.items && vs.items.length === base.items.length) { base.items.forEach((x,i) => { x['v'+p] = !!vs.items[i]['v'+p]; x.votes = (x.vA?1:0) + (x.vB?1:0) + (x.both?1:0); }); base['mv'+p] = vs['mv'+p] || 0; } });
    if (L.open || R.open) { base.open = true; base.rev = Math.max(L.rev||0, R.rev||0); }
    return base; }
  if (k === 'wishes' || k === 'letters') { const m = new Map(); [...(local||[]), ...(remote||[])].forEach(x => { const c = m.get(x.id); if (!c || (x.mod||0) > (c.mod||0)) m.set(x.id, x); }); const dels = new Set(st.get('wishDel', [])); return [...m.values()].filter(x => !dels.has(x.id)).sort((a,b) => (a.created||0) - (b.created||0)); }
  if (k === 'wishDel' || k === 'myCards') return [...new Set([...(local||[]), ...(remote||[])])];
  if (k === 'cardLog') { const o = {...(local||{})}; Object.entries(remote||{}).forEach(([q,r]) => { const l = o[q] || {}; o[q] = (r.t||0) >= (l.t||0) ? {...l, ...r} : {...r, ...l}; }); return o; }
  if (k === 'stars') { const m = new Map(); [...(local||[]), ...(remote||[])].forEach(x => m.set(x.q + '|' + x.k, x)); return [...m.values()]; }
  return remote;
}
const sstr = v => JSON.stringify(v, (k, x) => x && typeof x === 'object' && !Array.isArray(x) ? Object.keys(x).sort().reduce((o, kk) => (o[kk] = x[kk], o), {}) : x);
async function applyRemote(fk, sealed){
  if (typeof sealed !== 'string') return;
  let o; try { o = await openText(sealed); } catch(e) { return; }
  const k = o.k, lt = st.get(tKey(k), 0), MERGE = ['wishes','letters','cardLog','stars','wishDel','myCards','aw','quiz','bk'];
  const cur = st.get(k);
  if (sstr(cur) === sstr(o.v)) { if (o.t > lt) rawSet(tKey(k), o.t); return; }
  if (!MERGE.includes(k)) { if (o.t > lt) { rawSet(k, o.v); rawSet(tKey(k), o.t); refreshFor(k); } else if (o.t < lt) push(k); return; }
  const merged = mergeVal(k, cur, o.v, lt, o.t);
  rawSet(k, merged);
  if (sstr(merged) !== sstr(o.v)) { rawSet(tKey(k), Math.max(Date.now(), o.t + 1, lt + 1)); push(k); } else rawSet(tKey(k), Math.max(o.t, lt));
  refreshFor(k);
  if (k === 'cardLog' && curScreen === 'cards') { const otherOn = Date.now() - (lastSeen[other(me())]||0) < 70000; if (me() === 'A' || !otherOn) setTimeout(() => window.__cardDraw && window.__cardDraw(), 400); }
}
const REFRESH = {duel:'duel', duelA:'duel', duelB:'duel', quizSet:'quiz', scores:'rank', wishes:'wish', wishDel:'wish', letters:'letters', cardLog:'cards', stars:'cards', cards2:'cards', myCards:'cards', bk:'bucket', aw:'awards', awI:'awards', quiz:'quiz', done:'day', prep:'day', bdays:'events', names:'all'};
const RENDER = {duel:() => onDuelUpdate(), rank:() => renderRank(), wish:() => renderWish(), letters:() => renderLetters(), cards:() => renderCards(), bucket:() => renderBucket(), awards:() => renderAwards(), quiz:() => renderQuiz(), day:() => renderDay(), events:() => renderEvents(), all:() => { renderHome(); renderQuiz(); renderAwards(); renderBucket(); renderWish(); }};
const PANE_OF = {cards:'#p-cards', bucket:'#p-bucket', awards:'#p-awards', quiz:'#p-quiz', letters:'#p-letters', wish:'#t-wish', day:'#t-day'};
function refreshFor(k){ const r = REFRESH[k]; if (!r) return; const pane = PANE_OF[r] && $(PANE_OF[r]); const ae = document.activeElement;
  if (pane && ae && pane.contains(ae) && /INPUT|TEXTAREA/.test(ae.tagName) && ae.value) { pending.add(r); return; }
  RENDER[r](); }
document.addEventListener('focusout', () => setTimeout(() => { if (/INPUT|TEXTAREA/.test((document.activeElement||{}).tagName||'')) return; pending.forEach(r => RENDER[r]()); pending.clear(); }, 50));
let lastSeen = {};
async function presenceBeat(){ if (!syncOn || document.hidden) return; try { await fetch(`${FB}/od/${ROOM}/p/${me()}.json`, {method:'PUT', body: JSON.stringify(await sealText({t: Date.now()}))}); } catch(e) {} }
async function onPresence(k, sealed){ if (typeof sealed !== 'string') return; try { const o = await openText(sealed); lastSeen[k] = o.t; showPresence(); } catch(e) {} }
function showPresence(){ const o = other(me()), t = lastSeen[o] || 0, on = Date.now() - t < 70000; const [a,b] = names(); const el = $('#presence'); if (!el) return;
  el.classList.toggle('on', on); el.innerHTML = on ? `<i></i>${esc(o==='A'?a:b)}도 보고 있어요` : (t ? `<i></i>${esc(o==='A'?a:b)} ${ago(t)}` : ''); }
const ago = t => { const m = Math.round((Date.now()-t)/60000); return m < 60 ? `${m}분 전 접속` : m < 1440 ? `${Math.round(m/60)}시간 전 접속` : `${Math.round(m/1440)}일 전 접속`; };
function startSync(){
  if (!ROOM || syncOn) return; syncOn = true;
  ES = new EventSource(`${FB}/od/${ROOM}.json`);
  const handle = async (ev) => { let d; try { d = JSON.parse(ev.data); } catch(e) { return; } const {path, data} = d;
    if (path === '/') { const kv = (data && data.kv) || {}, p = (data && data.p) || {};
      for (const [fk, v] of Object.entries(kv)) await applyRemote(fk, v);
      Object.entries(p).forEach(([k,v]) => onPresence(k, v));
      // 처음 연결: 내 기기에만 있는 기록은 올리기
      Object.keys(localStorage).filter(x => x.startsWith(LS) && !x.startsWith(LS+'_t:')).map(x => x.slice(LS.length)).filter(syncable).forEach(k => { if (!kv[fbKey(k)]) { if (!st.get(tKey(k))) rawSet(tKey(k), Date.now()); push(k); } });
      return; }
    const parts = path.split('/').filter(Boolean);
    if (parts[0] === 'kv') { if (parts.length === 2) await applyRemote(parts[1], data); else if (parts.length === 1 && data) for (const [fk, v] of Object.entries(data)) await applyRemote(fk, v); }
    if (parts[0] === 'p') { if (parts.length === 2) onPresence(parts[1], data); else if (data) Object.entries(data).forEach(([k,v]) => onPresence(k, v)); } };
  ES.addEventListener('put', handle); ES.addEventListener('patch', handle);
  ES.onerror = () => { const el = $('#presence'); if (el && !el.classList.contains('on')) el.textContent = ''; };
  presenceBeat(); setInterval(presenceBeat, 25000); setInterval(showPresence, 30000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) presenceBeat(); });
}

/* ================= ALBUM ================= */
function renderAlbum(){
  $('#albumSub').textContent = `${D.photos.length}장의 장면 · 눌러서 크게 봐요`;
  const by = {}; D.photos.forEach(p => (by[p.date.slice(0,7)] = by[p.date.slice(0,7)] || []).push(p));
  const tile = p => `<button data-id="${p.id}"><div class="im" data-p="${p.id}" data-r="${(p.h/p.w*100).toFixed(2)}"></div>${caps()[p.id]?`<span>${esc(caps()[p.id])}</span>`:''}</button>`;
  $('#albumBody').innerHTML = Object.keys(by).sort().reverse().map(k => { const [y,m] = k.split('-'); const n = photoDay(by[k][0]);
    const cols = [[],[]], hh = [0,0]; by[k].forEach(p => { const c = hh[0] <= hh[1] ? 0 : 1; cols[c].push(p); hh[c] += p.h/p.w; });
    return `<div class="month"><h3>${+m}월<small>${y}</small></h3><span>${n>0?'D+'+n.toLocaleString():''}</span></div><div class="masonry2"><div>${cols[0].map(tile).join('')}</div><div>${cols[1].map(tile).join('')}</div></div>`; }).join('') + '<div class="sp20"></div>';
  $$('#albumBody [data-r]').forEach(el => el.style.paddingTop = el.dataset.r + '%');
  $$('#albumBody [data-id]').forEach(b => b.onclick = () => viewer(b.dataset.id));
  lazy('#albumBody .im');
  renderCompare();
}
function renderCompare(){
  const A = st.get('cmpA', D.photos[0].id), B = st.get('cmpB', D.photos[D.photos.length-1].id);
  const pa = D.photos.find(p => p.id===A), pb = D.photos.find(p => p.id===B);
  const el = $('#compare');
  el.innerHTML = `<div class="lyr" id="cB"></div><div class="lyr top" id="cA"></div><span class="tag l">그때 · ${pdate(pa.date)}</span><span class="tag r">지금 · ${pdate(pb.date)}</span><div class="handle" id="cH"><i>◀ ▶</i></div><div class="cap"><span>D+${photoDay(pa)}</span><span>D+${photoDay(pb).toLocaleString()}</span></div>`;
  el.insertAdjacentHTML('afterend', $('.cmp-hint') ? '' : '<p class="cmp-hint">밀어서 비교 · 사진은 크게 보기에서 바꿔요</p>');
  bg($('#cA'), A, 'f'); bg($('#cB'), B, 'f');
  const set = x => { const r = el.getBoundingClientRect(); const p = Math.max(0, Math.min(1, (x - r.left)/r.width)) * 100; $('#cA').style.clipPath = `inset(0 ${100-p}% 0 0)`; $('#cH').style.left = p + '%'; };
  let drag = false;
  el.onpointerdown = e => { drag = true; el.setPointerCapture(e.pointerId); set(e.clientX); };
  el.onpointermove = e => { if (drag) set(e.clientX); };
  el.onpointerup = el.onpointercancel = () => drag = false;
}

/* ================= VIEWER ================= */
let VI = 0;
function viewer(id){ VI = D.photos.findIndex(p => p.id === id); $('#viewer').classList.remove('hidden'); document.body.classList.add('noscroll'); pushLayer('viewer', () => { $('#viewer').classList.add('hidden'); if (!curScreen) document.body.classList.remove('noscroll'); renderAlbum(); renderHome(); }); showV(); }
async function showV(){
  const p = D.photos[VI], n = photoDay(p);
  $('#vDate').textContent = pdate(p.date); $('#vDay').textContent = n > 0 ? `D+${n.toLocaleString()}` : '';
  $('#vCap').value = caps()[p.id] || '';
  const img = $('#vImg'); img.style.opacity = .2;
  const u = await photo(p.id, 'f'); if (D.photos[VI].id === p.id) { img.src = u; img.style.opacity = 1; }
  [VI+1, VI-1].forEach(j => D.photos[j] && photo(D.photos[j].id, 'f'));
}
$('#vClose').onclick = () => popLayer('viewer');
$('#vCap').oninput = () => { const c = caps(); c[D.photos[VI].id] = $('#vCap').value; st.set('caps', c); };
$('#vMore').onclick = () => sheet(`<h3>이 사진으로</h3><div class="sheet-acts"><button data-a="A">'그때' 비교 사진으로</button><button data-a="B">'지금' 비교 사진으로</button><button data-a="H">첫 화면 슬라이드에 넣기</button><button data-a="R">첫 화면 슬라이드에서 빼기</button></div>`, () => {
  $$('#sheetBox [data-a]').forEach(b => b.onclick = () => { const id = D.photos[VI].id, a = b.dataset.a;
    if (a==='A') st.set('cmpA', id); if (a==='B') st.set('cmpB', id);
    if (a==='H' || a==='R') { let h = st.get('heroSet', D.heroSet).filter(x => x !== id); if (a==='H') h.unshift(id); if (!h.length) return toast('한 장은 남겨둬요'); st.set('heroSet', h.slice(0,6)); }
    closeSheet(); toast('바꿨어요'); });
});
(() => { const s = $('#vStage'); let x0 = null, y0 = null;
  s.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, {passive:true});
  s.addEventListener('touchend', e => { if (x0 == null) return; const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; x0 = null;
    if (dy > 90 && Math.abs(dx) < 60) return $('#vClose').click();
    if (Math.abs(dx) < 40) return; VI = (VI + (dx < 0 ? 1 : -1) + D.photos.length) % D.photos.length; showV(); });
  s.addEventListener('click', e => { if (e.pointerType === 'touch') return; const r = s.getBoundingClientRect(); VI = (VI + (e.clientX > r.left + r.width/2 ? 1 : -1) + D.photos.length) % D.photos.length; showV(); });
})();

/* ================= SHEET / SETTINGS ================= */
function sheet(html, after){ const open = !$('#sheet').classList.contains('hidden'); $('#sheetBox').innerHTML = html; $('#sheet').classList.remove('hidden'); if (!open) pushLayer('sheet', () => $('#sheet').classList.add('hidden')); after && after(); }
function closeSheet(){ if (!$('#sheet').classList.contains('hidden')) popLayer('sheet'); }
$('#sheet').onclick = e => { if (e.target.id === 'sheet') closeSheet(); };
(() => { const bx = $('#sheetBox'); let y0 = null, dy = 0; bx.addEventListener('touchstart', e => { if (bx.scrollTop > 0) return; y0 = e.touches[0].clientY; dy = 0; }, {passive:true});
  bx.addEventListener('touchmove', e => { if (y0 == null) return; dy = Math.max(0, e.touches[0].clientY - y0); bx.style.transform = `translateY(${dy}px)`; }, {passive:true});
  bx.addEventListener('touchend', () => { if (y0 == null) return; bx.style.transform = ''; if (dy > 110) closeSheet(); y0 = null; }); })();
function settings(){
  const [a,b] = names();
  sheet(`<h3>설정</h3><div class="field"><label>이 폰은</label><div class="seg2" id="meSeg"><button data-v="A" class="${me()==='A'?'on':''}">${esc(a)}</button><button data-v="B" class="${me()==='B'?'on':''}">${esc(b)}</button></div></div><div class="field"><label>색 테마</label><div class="themes" id="thm">${Object.entries(THEMES).map(([k,v]) => `<button data-t="${k}" class="${(st.get('theme','cherry'))===k?'on':''}"><span class="sw ${k}"><i></i><i></i><i></i><i></i></span>${v[0]}</button>`).join('')}</div></div><div class="field"><label>나</label><input id="s1" value="${esc(a)}" maxlength="10"></div><div class="field"><label>너</label><input id="s2" value="${esc(b)}" maxlength="10"></div><div class="two-f"><div class="field"><label>${esc(a)} 생일</label><input id="b1" placeholder="MM-DD" value="${bdays().A||''}" maxlength="5" inputmode="numeric"></div><div class="field"><label>${esc(b)} 생일</label><input id="b2" placeholder="MM-DD" value="${bdays().B||''}" maxlength="5" inputmode="numeric"></div></div>
    <div class="sheet-acts"><button class="primary" id="sOk">저장</button><button id="sLock">지금 잠그기</button><button class="danger" id="sReset">게임 기록 초기화</button><button class="danger" id="sForget">이 기기 기록 모두 지우기</button></div>
    <p class="fine">사진과 내용은 암호화되어 있어 네 자리를 눌러야만 열려요. 3번 틀리면 1시간 동안 잠겨요. 10분 넘게 화면을 떠나 있으면 자동으로 잠겨요. 게임 기록은 이 기기에만 저장돼요.</p>`, () => {
    $$('#meSeg button').forEach(x => x.onclick = () => { st.set('me', x.dataset.v); $$('#meSeg button').forEach(y => y.classList.toggle('on', y===x)); renderWish(); toast(`이 폰은 ${x.textContent}`); });
    $$('#thm button').forEach(x => x.onclick = () => { st.set('theme', x.dataset.t); applyTheme(x.dataset.t); $$('#thm button').forEach(y => y.classList.toggle('on', y===x)); });
    $('#sOk').onclick = () => { st.set('names', [$('#s1').value.trim() || a, $('#s2').value.trim() || b]); const ok = v => /^\d{2}-\d{2}$/.test(v) ? v : ''; st.set('bdays', {A: ok($('#b1').value.trim()), B: ok($('#b2').value.trim())}); renderEvents(); closeSheet(); renderHome(); renderQuiz(); renderAwards(); renderBucket(); renderWish(); toast('저장했어요'); };
    $('#sLock').onclick = lockNow;
    $('#sReset').onclick = () => { if (confirm('퀴즈·카드·어워즈·버킷리스트·체크 기록을 지울까요?')) { ['quiz','cards','cards2','aw','awI','bk','done','prep','stars'].forEach(k => st.del(k)); lockNow(); } };
    $('#sForget').onclick = () => { if (confirm('이 기기의 기록을 모두 지울까요? (소원권·편지 포함)')) { localStorage.clear(); lockNow(); } };
  });
}
})();
