'use strict';
(() => {
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const enc = new TextEncoder(), dec = new TextDecoder();
const b64u = u => btoa(String.fromCharCode(...new Uint8Array(u))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const ub64 = s => { s = s.replace(/-/g,'+').replace(/_/g,'/'); while (s.length % 4) s += '='; return Uint8Array.from(atob(s), c => c.charCodeAt(0)); };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const LS = 'od:';
const st = { get(k,d){ try{ const v = localStorage.getItem(LS+k); return v == null ? d : JSON.parse(v); }catch(e){ return d; } }, set(k,v){ localStorage.setItem(LS+k, JSON.stringify(v)); }, del(k){ localStorage.removeItem(LS+k); } };
const MAX_TRY = 3, LOCK_MS = 60*60*1000, IDLE_MS = 10*60*1000;
const ic = {
  check:'<svg viewBox="0 0 24 24"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>',
  lock:'<svg viewBox="0 0 24 24"><rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/></svg>',
  car:'<svg viewBox="0 0 24 24"><path d="M5 16V11l2-5h10l2 5v5M3 16h18v3H3zM7.5 16v3M16.5 16v3M5 11h14"/></svg>',
  heart:'<svg viewBox="0 0 24 24"><path d="M12 20.5 4.4 13.2a4.9 4.9 0 0 1 6.9-6.9l.7.7.7-.7a4.9 4.9 0 0 1 6.9 6.9z"/></svg>'
};
let KEY = null, D = null, META = null;
const URLS = {};

/* ================= SECURITY ================= */
// 1) 초대 링크의 #k=… (저장소에 없는 비밀값)을 기기에 보관하고 주소창에서 즉시 지움
(function takeInvite(){
  const m = location.hash.match(/k=([A-Za-z0-9_-]{20,})/);
  if (m) { st.set('pep', m[1]); history.replaceState(null, '', location.pathname); }
})();
window.addEventListener('hashchange', () => { if (/k=/.test(location.hash)) location.reload(); });
async function derive(pin){
  const pep = st.get('pep');
  const base = await crypto.subtle.importKey('raw', enc.encode(pin + '|' + pep), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({name:'PBKDF2', salt: ub64(META.salt), iterations: META.iter, hash:'SHA-256'}, base, {name:'AES-GCM', length:256}, false, ['decrypt']);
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
  try {
    KEY = await derive(pin);
    const b = await fetchOpen('data.bin');
    D = JSON.parse(dec.decode(b));
    st.set('guard', {fails:0, until:0});
    $('#pin').classList.add('ok');
    setTimeout(start, 260);
  } catch (e) {
    KEY = null;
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
  if (!st.get('pep')) { $('#lockIn').classList.add('hidden'); $('#noInvite').classList.remove('hidden'); return; }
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
const photoDay = p => dayNum(new Date(p.date + 'T12:00:00'));
const caps = () => st.get('caps', {});
const toMin = t => { const [h,m] = t.split(':').map(Number); return h*60+m; };
function toast(m){ const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(t._t); t._t = setTimeout(() => t.classList.remove('on'), 1900); }
function burst(){ const c = document.createElement('div'); c.className = 'burst'; const col = ['#d9776f','#f3d5cc','#c8a575','#fffdf9','#7d8f86']; for (let i=0;i<60;i++){ const e = document.createElement('i'); e.style.left = Math.random()*100+'%'; e.style.background = col[i%col.length]; e.style.animationDelay = Math.random()*.7+'s'; e.style.transform = `rotate(${Math.random()*360}deg)`; c.appendChild(e);} document.body.appendChild(c); setTimeout(() => c.remove(), 3500); }
function countUp(el, to){ const t0 = performance.now(), dur = 1400; const f = t => { const p = Math.min(1,(t-t0)/dur), e = 1-Math.pow(1-p,4); el.textContent = Math.round(to*e).toLocaleString(); if (p<1) requestAnimationFrame(f); }; requestAnimationFrame(f); }
function bg(el, id, kind='t'){ photo(id, kind).then(u => { el.style.backgroundImage = `url(${u})`; }); }
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting){ io.unobserve(e.target); bg(e.target, e.target.dataset.p, e.target.dataset.k || 't'); } }), {rootMargin:'400px'});
const lazy = sel => $$(sel).forEach(el => io.observe(el));

/* ================= START ================= */
function start(){
  $('#lock').classList.add('hidden'); $('#app').classList.remove('hidden');
  renderHome(); renderDay(); renderQuiz(); renderCards(); renderAwards(); renderBucket(); renderAlbum();
  $$('#dock button').forEach(b => b.onclick = () => go(b.dataset.t));
  $$('[data-go]').forEach(b => b.onclick = () => { go(b.dataset.go); if (b.dataset.pane) pane(b.dataset.pane); });
  $$('#chips button').forEach(b => b.onclick = () => pane(b.dataset.p));
  $('#btnSettings').onclick = settings;
  setInterval(() => { renderSpot(); markStory(); }, 60000);
}
function go(t){ $$('.tab').forEach(s => s.classList.toggle('on', s.id === 't-'+t)); $$('#dock button').forEach(b => b.classList.toggle('on', b.dataset.t === t)); scrollTo({top:0}); }
function pane(p){ $$('.pane').forEach(s => s.classList.toggle('on', s.id === 'p-'+p)); $$('#chips button').forEach(b => b.classList.toggle('on', b.dataset.p === p)); }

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
    el.innerHTML = `<p class="k">TODAY · 1000일</p><h3>천 번의 하루를 함께했어요</h3><p>${cur ? `지금은 <b class="ink">${esc(cur.name)}</b> 시간이에요.` : '오늘 하루는 1000일 탭의 순서대로 천천히.'}</p><div class="row"><button class="pill rose" id="spGo">오늘 일정</button><button class="pill soft" id="spPlay">같이 하기</button></div>`;
  } else if (n < 1000) {
    const d = dateOf(1000);
    el.innerHTML = `<p class="k">COMING · 1000일</p><div class="cd"><b>${1000-n}</b><span>일 남았어요</span></div><p>${fmt(d)} ${wk(d)}요일 · 용리단길에서 페어몬트까지, 하루 계획은 준비돼 있어요.</p><div class="row"><button class="pill" id="spGo">하루 일정 보기</button><button class="pill soft" id="spPlay">미리 할 일</button></div>`;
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
        <button class="head" data-tg><span class="ico">${emo[s.ico]||'✦'}</span><span><div class="nm">${esc(s.name)}</div><div class="ds">${esc(s.desc)}</div></span><span class="chk" data-ck>${ic.check}</span></button>
        <div class="body"><div class="inner">
          ${s.play ? `<h5>여기서 할 것</h5><ul class="todo">${s.play.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
          ${s.route ? `<h5>도는 순서</h5><ul class="todo">${s.route.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
          ${s.note ? `<p class="note">${esc(s.note)}</p>` : ''}
          <div class="acts">${s.map ? `<a class="pill soft" href="https://map.naver.com/p/search/${encodeURIComponent(s.map)}" target="_blank" rel="noopener noreferrer">지도</a>` : ''}${s.tel ? `<a class="pill soft" href="tel:${s.tel}">전화</a>` : ''}${s.link ? `<button class="pill rose" data-link="${s.link}">${esc(s.linkLabel)}</button>` : ''}</div>
        </div></div></div></li>`).join('');
  $$('#story .stop').forEach(li => {
    li.querySelector('[data-tg]').onclick = e => { if (e.target.closest('[data-ck]')) { const s = st.get('done',{}); s[li.dataset.i] = !s[li.dataset.i]; st.set('done', s); li.classList.toggle('done'); prog(); return; } li.classList.toggle('open'); };
    const l = li.querySelector('[data-link]'); if (l) l.onclick = () => { go('play'); pane(l.dataset.link); };
  });
  const mv = D.movies;
  $('#movies').innerHTML = `<p class="k">TONIGHT</p><h3>${esc(mv[0].t)}</h3><p>${esc(mv[0].d)}</p><div class="more">${mv.slice(1).map(m => `<span>${esc(m.t)}</span>`).join('')}</div>`;
  markStory(); prog();
}
function prog(){ const all = $$('#story .stop'), d = all.filter(x => x.classList.contains('done')).length; const p = Math.round(d/all.length*100); $('#dayBar').style.width = p + '%'; $('#dayPct').textContent = `${d}/${all.length}`; }
function markStory(){
  const cur = currentStop(), nc = $('#nowCard');
  $$('#story .stop').forEach(li => li.classList.toggle('cur', !!cur && li.dataset.t === cur.t));
  if (cur) { const li = $(`#story .stop[data-t="${cur.t}"]`); li && li.classList.add('open'); nc.classList.remove('hidden'); nc.innerHTML = `<p class="k">NOW · ${cur.t}</p><h3>${esc(cur.name)}</h3><p>${esc((cur.play||[])[0] || cur.desc)}</p>`; }
  else { nc.classList.add('hidden'); const f = $('#story .stop'); if (f && !$('#story .stop.open')) f.classList.add('open'); }
}

/* ================= QUIZ ================= */
function renderQuiz(){
  const [a,b] = names(), q = st.get('quiz', {i:0, r:{}}), N = D.quiz.length, box = $('#p-quiz');
  const sa = Object.values(q.r).filter(x => x==='A').length, sb = Object.values(q.r).filter(x => x==='B').length;
  const board = `<div class="board"><div class="p ${sa>sb?'lead':''}"><b>${sa}</b><span>${esc(a)}</span></div><span class="vs">vs</span><div class="p ${sb>sa?'lead':''}"><b>${sb}</b><span>${esc(b)}</span></div></div>`;
  if (q.i >= N) {
    box.innerHTML = board + `<div class="qbox result"><div class="trophy">${sa===sb?'🤝':'🏆'}</div><h3>${sa===sb ? '무승부!<br>벌칙은 둘 다' : `오늘 밤 벌칙은<br><span class="rose">${esc(sa<sb?a:b)}</span>`}</h3><p>${sa} : ${sb} · 호텔에서 리턴매치</p></div><div class="navrow"><button id="qBack">마지막 문제로</button><button id="qReset">처음부터 다시</button></div>`;
  } else {
    const sel = q.r[q.i];
    box.innerHTML = board + `<div class="qbox"><p class="no">QUESTION ${String(q.i+1).padStart(2,'0')}</p><h3>${esc(D.quiz[q.i])}</h3><span class="big">${q.i+1}</span></div>
      <div class="who"><button data-w="A" class="${sel==='A'?'sel':''}">${esc(a)}</button><button data-w="N" class="mid ${sel==='N'?'sel':''}">둘 다 땡</button><button data-w="B" class="${sel==='B'?'sel':''}">${esc(b)}</button></div>
      <div class="steps">${D.quiz.map((_,i) => `<i class="${i===q.i?'on':q.r[i]?'ok':''}"></i>`).join('')}</div>
      <div class="navrow"><button id="qBack">이전</button><button id="qSkip">${q.i===N-1?'결과 보기':'건너뛰기'}</button></div>`;
    $$('#p-quiz .who button').forEach(x => x.onclick = () => { $$('#p-quiz .who button').forEach(y => y.classList.toggle('sel', y===x)); q.r[q.i] = x.dataset.w; st.set('quiz', q); setTimeout(() => { q.i++; st.set('quiz', q); renderQuiz(); if (q.i>=N) burst(); }, 280); });
    $('#qSkip').onclick = () => { q.i++; st.set('quiz', q); renderQuiz(); };
  }
  $('#qBack').onclick = () => { q.i = Math.max(0, Math.min(q.i, N) - 1); st.set('quiz', q); renderQuiz(); };
  const r = $('#qReset'); if (r) r.onclick = () => { if (confirm('퀴즈 점수를 지우고 처음부터 할까요?')) { st.set('quiz', {i:0, r:{}}); renderQuiz(); } };
}

/* ================= CARDS ================= */
const allCards = () => D.cards.concat(st.get('myCards', []));
function renderCards(){
  const box = $('#p-cards'), c = st.get('cards', {seen:[], cur:null}), all = allCards();
  box.innerHTML = `<div class="deck" id="deck"><div class="dcard back2"><div class="face front"></div></div><div class="dcard back1"><div class="face front"></div></div>
    <div class="dcard" id="top"><div class="face front"><div class="orn">us</div><p>QUESTION CARD</p><small>눌러서 한 장 뽑기</small></div><div class="face backf"><div class="q">“</div><p class="no" id="cNo"></p><h3 id="cQ"></h3></div></div></div>
    <div class="deck-ft"><button class="pill" id="cNext">다음 카드</button><button class="pill soft" id="cAdd">질문 추가</button></div><p class="deck-left" id="cLeft"></p>`;
  const top = $('#top');
  const left = () => { const l = all.length - c.seen.length; $('#cLeft').textContent = l > 0 ? `남은 카드 ${l}장` : '모든 카드를 봤어요 · 다음을 누르면 다시 섞어요'; };
  const fill = () => { $('#cNo').textContent = `Q. ${String(c.cur+1).padStart(2,'0')}`; $('#cQ').textContent = all[c.cur]; };
  const draw = () => {
    let pool = all.map((_,i) => i).filter(i => !c.seen.includes(i)); if (!pool.length) { c.seen = []; pool = all.map((_,i) => i); }
    const pick = pool[Math.floor(Math.random()*pool.length)];
    if (top.classList.contains('flip')) { top.classList.add('out'); setTimeout(() => { top.style.transition='none'; top.classList.remove('out','flip'); void top.offsetWidth; top.style.transition=''; c.cur = pick; c.seen.push(pick); st.set('cards', c); fill(); left(); setTimeout(() => top.classList.add('flip'), 60); }, 450); }
    else { c.cur = pick; c.seen.push(pick); st.set('cards', c); fill(); left(); top.classList.add('flip'); }
  };
  top.onclick = () => { if (!top.classList.contains('flip')) draw(); };
  $('#cNext').onclick = draw;
  $('#cAdd').onclick = () => sheet(`<h3>우리만의 질문</h3><div class="field"><label>질문</label><input id="nq" maxlength="60" placeholder="예: 우리 다음 여행은 어디로?"></div><div class="sheet-acts"><button class="primary" id="nqOk">카드에 넣기</button></div>`, () => { $('#nq').focus(); $('#nqOk').onclick = () => { const v = $('#nq').value.trim(); if (!v) return; const m = st.get('myCards', []); m.push(v); st.set('myCards', m); closeSheet(); toast('카드에 넣었어요'); renderCards(); }; });
  if (c.cur != null && all[c.cur]) { fill(); top.classList.add('flip'); }
  left();
}

/* ================= AWARDS ================= */
const norm = s => (s||'').replace(/\s+/g,'').toLowerCase();
function renderAwards(){
  const [a,b] = names(), s = st.get('aw', {}), box = $('#p-awards');
  box.innerHTML = `<p class="bucket-intro">각자 답을 쓰고 가려두세요. 둘 다 가리면 동시에 공개, 같은 답이면 건배.</p>` + D.awards.map((w,i) => {
    const r = s[i] || {}, ready = r.lockA && r.lockB, open = ready && r.open, same = open && norm(r.A) === norm(r.B);
    const slot = (k, nm) => open ? `<div class="slot"><small>${esc(nm)}</small><div class="rv">${esc(r[k])}</div></div>`
      : r['lock'+k] ? `<div class="slot"><small>${esc(nm)}</small><div class="lockd">${ic.lock}가려둠<button class="un" data-un="${k}" data-i="${i}">고치기</button></div></div>`
      : `<div class="slot"><small>${esc(nm)}</small><textarea data-k="${k}" data-i="${i}" rows="2" placeholder="답 쓰기">${esc(r[k]||'')}</textarea><button class="mini" data-lock="${k}" data-i="${i}">가리기</button></div>`;
    return `<div class="award"><div class="ah"><span class="medal">${['I','II','III','IV','V','VI'][i]}</span><div><b>${esc(w.t)}</b><span>${esc(w.d)}</span></div></div><div class="two">${slot('A',a)}${slot('B',b)}</div>${ready && !open ? `<button class="reveal" data-open="${i}">동시에 공개</button>` : ''}${open ? `<p class="res">${same ? '🥂 같은 답, 건배!' : '다른 답 · 그 얘기 좀 해봐요'}</p>` : ''}</div>`;
  }).join('') + `<div class="navrow center"><button id="awReset">어워즈 초기화</button></div>`;
  const save = f => { const s = st.get('aw', {}); f(s); st.set('aw', s); };
  $$('#p-awards textarea').forEach(t => t.oninput = () => save(s => { (s[t.dataset.i] = s[t.dataset.i] || {})[t.dataset.k] = t.value; }));
  $$('#p-awards [data-lock]').forEach(x => x.onclick = () => { const s = st.get('aw', {}), r = s[x.dataset.i] = s[x.dataset.i] || {}; if (!(r[x.dataset.lock]||'').trim()) return toast('답을 먼저 써요'); r['lock'+x.dataset.lock] = true; st.set('aw', s); renderAwards(); });
  $$('#p-awards [data-un]').forEach(x => x.onclick = () => { save(s => { s[x.dataset.i]['lock'+x.dataset.un] = false; }); renderAwards(); });
  $$('#p-awards [data-open]').forEach(x => x.onclick = () => { const s = st.get('aw', {}), r = s[x.dataset.open]; r.open = true; st.set('aw', s); if (norm(r.A) === norm(r.B)) burst(); renderAwards(); });
  $('#awReset').onclick = () => { if (confirm('어워즈 답을 모두 지울까요?')) { st.del('aw'); renderAwards(); } };
}

/* ================= BUCKET ================= */
function renderBucket(){
  const [a,b] = names(), box = $('#p-bucket');
  const s = st.get('bk', {A:['','','','',''], B:['','','','',''], sA:false, sB:false, open:false, done:{}});
  if (s.open) {
    const sec = (k, nm) => `<div class="opened"><h4>${esc(nm)}의 다음 1000일</h4><ul>${s[k].map((x,i) => x.trim() ? `<li data-d="${k}${i}" class="${s.done[k+i]?'on':''}"><i>${ic.check}</i><span>${esc(x)}</span></li>` : '').join('')}</ul></div>`;
    box.innerHTML = `<p class="bucket-intro">이룬 건 눌러서 체크해요. 다음 기념일에 다시 열어봐요.</p>${sec('A',a)}${sec('B',b)}<button class="pill soft wide" id="bkCopy">텍스트로 복사해서 간직하기</button>`;
    $$('#p-bucket [data-d]').forEach(l => l.onclick = () => { s.done[l.dataset.d] = !s.done[l.dataset.d]; st.set('bk', s); l.classList.toggle('on'); });
    $('#bkCopy').onclick = async () => { const t = `우리의 다음 1000일 (${fmt(new Date())})\n\n[${a}]\n${s.A.filter(x=>x.trim()).map((x,i)=>`${i+1}. ${x}`).join('\n')}\n\n[${b}]\n${s.B.filter(x=>x.trim()).map((x,i)=>`${i+1}. ${x}`).join('\n')}`; try { await navigator.clipboard.writeText(t); toast('복사했어요'); } catch(e) { prompt('복사해서 간직해요', t); } };
    return;
  }
  const part = (k, nm) => s['s'+k]
    ? `<div class="env pop"><div class="wax">${ic.heart}</div><div class="lbl"><b>${esc(nm)}의 봉투</b><span>봉인됨 · 밤에 같이 열어요</span></div></div>`
    : `<div class="paper-note"><h4>${esc(nm)}의 다섯 가지</h4><ol>${s[k].map((x,i) => `<li><input data-k="${k}" data-i="${i}" value="${esc(x)}" maxlength="40" autocomplete="off"></li>`).join('')}</ol><button class="seal-btn" data-seal="${k}">봉투에 넣고 봉인</button></div>`;
  box.innerHTML = `<p class="bucket-intro">카페에서 각자 몰래 다섯 개. 봉인하면 상대는 볼 수 없어요. 밤에 케이크 앞에서 같이 열어요.</p>${part('A',a)}${part('B',b)}${s.sA && s.sB ? `<button class="open-btn" id="bkOpen">길게 눌러서 같이 열기</button>` : ''}`;
  $$('#p-bucket input').forEach(x => x.oninput = () => { s[x.dataset.k][x.dataset.i] = x.value; st.set('bk', s); });
  $$('#p-bucket [data-seal]').forEach(x => x.onclick = () => { const k = x.dataset.seal; if (!s[k].some(v => v.trim())) return toast('하나 이상 써요'); if (!confirm('봉인하면 열 때까지 볼 수 없어요. 봉인할까요?')) return; s['s'+k] = true; st.set('bk', s); renderBucket(); });
  const ob = $('#bkOpen');
  if (ob) { let t; const go1 = () => { ob.textContent = '열리는 중…'; t = setTimeout(() => { s.open = true; st.set('bk', s); burst(); renderBucket(); }, 900); }; const stop = () => { clearTimeout(t); ob.textContent = '길게 눌러서 같이 열기'; };
    ob.addEventListener('pointerdown', go1); ob.addEventListener('pointerup', stop); ob.addEventListener('pointerleave', stop); }
}

/* ================= ALBUM ================= */
function renderAlbum(){
  $('#albumSub').textContent = `${D.photos.length}장의 장면 · 길게 보면 더 좋아요`;
  const by = {}; D.photos.forEach(p => (by[p.date.slice(0,7)] = by[p.date.slice(0,7)] || []).push(p));
  $('#albumBody').innerHTML = Object.keys(by).sort().reverse().map(k => { const [y,m] = k.split('-'); const n = photoDay(by[k][0]);
    return `<div class="month"><h3>${+m}월<small>${y}</small></h3><span>${n>0?'D+'+n.toLocaleString():''}</span></div><div class="masonry">${by[k].map(p => `<button data-id="${p.id}"><div class="im" data-p="${p.id}" data-ar="${p.w}/${p.h}"></div>${caps()[p.id]?`<span>${esc(caps()[p.id])}</span>`:''}</button>`).join('')}</div>`; }).join('') + '<div class="sp20"></div>';
  $$('#albumBody [data-ar]').forEach(el => el.style.aspectRatio = el.dataset.ar);
  $$('#albumBody [data-id]').forEach(b => b.onclick = () => viewer(b.dataset.id));
  lazy('#albumBody .im');
  renderCompare();
}
function renderCompare(){
  const A = st.get('cmpA', D.photos[0].id), B = st.get('cmpB', D.photos[D.photos.length-1].id);
  const pa = D.photos.find(p => p.id===A), pb = D.photos.find(p => p.id===B);
  const el = $('#compare');
  el.innerHTML = `<div class="lyr" id="cB"></div><div class="lyr top" id="cA"></div><span class="tag l">그때 · ${pdate(pa.date)}</span><span class="tag r">지금 · ${pdate(pb.date)}</span><div class="handle" id="cH"><i>◀ ▶</i></div><div class="cap"><span>D+${photoDay(pa)}</span><span>D+${photoDay(pb).toLocaleString()}</span></div>`;
  el.insertAdjacentHTML('afterend', $('.cmp-hint') ? '' : '<p class="cmp-hint">가운데를 밀어서 그때와 지금을 비교해요 · 사진은 뷰어의 ⋯ 에서 바꿔요</p>');
  bg($('#cA'), A, 'f'); bg($('#cB'), B, 'f');
  const set = x => { const r = el.getBoundingClientRect(); const p = Math.max(0, Math.min(1, (x - r.left)/r.width)) * 100; $('#cA').style.clipPath = `inset(0 ${100-p}% 0 0)`; $('#cH').style.left = p + '%'; };
  let drag = false;
  el.onpointerdown = e => { drag = true; el.setPointerCapture(e.pointerId); set(e.clientX); };
  el.onpointermove = e => { if (drag) set(e.clientX); };
  el.onpointerup = el.onpointercancel = () => drag = false;
}

/* ================= VIEWER ================= */
let VI = 0;
function viewer(id){ VI = D.photos.findIndex(p => p.id === id); $('#viewer').classList.remove('hidden'); document.body.style.overflow = 'hidden'; showV(); }
async function showV(){
  const p = D.photos[VI], n = photoDay(p);
  $('#vDate').textContent = pdate(p.date); $('#vDay').textContent = n > 0 ? `D+${n.toLocaleString()}` : '';
  $('#vCap').value = caps()[p.id] || '';
  const img = $('#vImg'); img.style.opacity = .2;
  const u = await photo(p.id, 'f'); if (D.photos[VI].id === p.id) { img.src = u; img.style.opacity = 1; }
  [VI+1, VI-1].forEach(j => D.photos[j] && photo(D.photos[j].id, 'f'));
}
$('#vClose').onclick = () => { $('#viewer').classList.add('hidden'); document.body.style.overflow = ''; renderAlbum(); renderHome(); };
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
function sheet(html, after){ $('#sheetBox').innerHTML = html; $('#sheet').classList.remove('hidden'); after && after(); }
function closeSheet(){ $('#sheet').classList.add('hidden'); }
$('#sheet').onclick = e => { if (e.target.id === 'sheet') closeSheet(); };
function settings(){
  const [a,b] = names();
  sheet(`<h3>설정</h3><div class="field"><label>나</label><input id="s1" value="${esc(a)}" maxlength="10"></div><div class="field"><label>너</label><input id="s2" value="${esc(b)}" maxlength="10"></div>
    <div class="sheet-acts"><button class="primary" id="sOk">저장</button><button id="sLock">지금 잠그기</button><button class="danger" id="sReset">게임 기록 초기화</button><button class="danger" id="sForget">이 기기에서 초대 지우기</button></div>
    <p class="fine">사진과 내용은 암호화되어 있어 초대받은 기기에서 네 자리를 눌러야만 열려요. 10분 넘게 화면을 떠나 있으면 자동으로 잠겨요. 게임 기록은 이 기기에만 저장돼요.</p>`, () => {
    $('#sOk').onclick = () => { st.set('names', [$('#s1').value.trim() || a, $('#s2').value.trim() || b]); closeSheet(); renderHome(); renderQuiz(); renderAwards(); renderBucket(); toast('저장했어요'); };
    $('#sLock').onclick = lockNow;
    $('#sReset').onclick = () => { if (confirm('퀴즈·카드·어워즈·버킷리스트·체크 기록을 지울까요?')) { ['quiz','cards','aw','bk','done','prep'].forEach(k => st.del(k)); lockNow(); } };
    $('#sForget').onclick = () => { if (confirm('이 기기에서 초대를 지우면 초대 링크로 다시 열어야 해요. 지울까요?')) { localStorage.clear(); lockNow(); } };
  });
}
})();
