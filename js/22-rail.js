// ---------- Call list side panel as dropdowns (30 Nov) ----------
const SHOW_NN22 = false;   // Needs a number in the rail: hidden 11 Dec, everything behind it is kept
// One list down the left: Call backs and Needs a number on top, then Radius lists, Buyers and Suburbs as dropdowns,
// then Solicitors and Landlords, each one group. Booked call backs and finished open homes are gone from the panel.
// On a phone the panel is one button showing the list you're on; tapping it opens the same list in a sheet.
(function(){
P2.scale = 'M16 16l3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1zM2 16l3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1zM7 21h10M12 3v18M3 7h2c2 0 5-1 7-2 2 1 5 2 7 2h2';
P2.key = 'M11.4 11.6L21 2m-3 3l3 3m-6-0l2.5 2.5M2.5 15.5a5 5 0 1 0 10 0a5 5 0 1 0 -10 0';

const LL = 'Landlords';
const isLL = () => (S.rowsType || S.type) === 'landlord';
// Landlords are one group, not split by suburb
window.grp = (function(o){ return function(r){ if (r && !r.campaign && !r.callback && isLL()) return LL; return o(r); }; })(window.grp);

// Each list is kept once loaded, so the panel can count sellers while on landlords and the other way round
window.refreshCalls = (function(o){ return async function(...a){ const r = await o(...a);
  if (S.rowsType === 'seller') S.rows22s = S.rows; else if (S.rowsType === 'landlord') S.rows22l = S.rows;
  other22(); return r; }; })(window.refreshCalls);
let otherAt = 0;
async function other22(){ if (Date.now() - otherAt < 5 * 60e3) return; otherAt = Date.now();
  const want = S.rowsType === 'landlord' ? 'seller' : 'landlord';
  try { const r = await api('list', { type: want }); if (want === 'seller') S.rows22s = r.rows || []; else S.rows22l = r.rows || [];
    if (S.tab === 'calls' && S.view === 'list') paint22(); } catch { otherAt = 0; } }

const OPEN_KEY = 'dp_r22';
function opened(){ try { return JSON.parse(localStorage.getItem(OPEN_KEY) || '{}') || {}; } catch { return {}; } }
window.r22toggle = function(k){ const o = opened(), cur = isOpen(k); o[k] = !cur; try { localStorage.setItem(OPEN_KEY, JSON.stringify(o)); } catch {} S.r22o = o; paint22(); if (S.r22sheet) sheet22(); };
function isOpen(k){ const o = S.r22o || (S.r22o = opened()); if (k in o) return !!o[k]; return active().sec === k; }

// which list is showing now
function active(){
  if (S.ohSel) return { key: 'oh:' + S.ohSel, sec: /^Neighbours, /.test(((S.el || []).find(x => x.id === S.ohSel) || {}).title || '') ? 'radius' : 'buyers' };
  if (S.nn8) return { key: 'nn' };
  if (S.lsub === 'Call backs') return { key: 'cb' };
  if (isLL()) return { key: 'll' };
  if (S.lsub === SOL_GROUP) return { key: 'sol' };
  const camp = new Set((S.rows || []).map(r => r.campaign).filter(Boolean));
  return { key: 'g:' + S.lsub, sec: camp.has(S.lsub) ? 'radius' : 'suburbs' };
}

function data22(){
  const sel = S.rowsType === 'seller' ? S.rows : (S.rows22s || []), lls = S.rowsType === 'landlord' ? S.rows : S.rows22l;
  const left = r => !r.today_outcome && !S.skipped.has(r.property_id);
  const camps = [], subs = [];
  const cmp = new Map(), sb = new Map();
  for (const r of sel || []){
    if (r.campaign){ const c = cmp.get(r.campaign) || { name: r.campaign, n: 0 }; if (left(r)) c.n++; cmp.set(r.campaign, c); continue; }
    if ((r.signals || []).includes('probate')) continue;
    const k = r.suburb || 'Suburb unknown', s = sb.get(k) || { name: k, n: 0, best: 1e9 }; if (left(r)) s.n++; s.best = Math.min(s.best, r.rank ?? 1e9); sb.set(k, s);
  }
  cmp.forEach(v => camps.push(v)); sb.forEach(v => subs.push(v));
  subs.sort((a, b) => a.best - b.best || a.name.localeCompare(b.name));
  const sol = (sel || []).filter(r => !r.campaign && (r.signals || []).includes('probate') && left(r)).length;
  const cbs = (S.callbacks || []).filter(c => !c.done);
  const buyers = (S.el || []).filter(x => !x.archived && !/^Neighbours, /.test(x.title || '')), nbs = (S.el || []).filter(x => !x.archived && /^Neighbours, /.test(x.title || ''));
  return { camps, subs, sol, ll: lls ? lls.filter(r => !r.callback && left(r)).length : null, cb: cbs.length, nn: (S.nn8rows || []).length, buyers, nbs };
}

const cnt = n => n == null ? '' : `<span class="c22">${n}</span>`;
// a radius list is always shown as just its address: older lists were named "Near ...", newer ones "Around ..." (2 Dec)
window.campName = n => String(n || '').replace(/^(around|near)\s+/i, '');
// why these people are on the list, shown under the list you are on (1 Dec)
const WHY22 = { cb: 'Asked you to ring back', nn: 'Add a number to call them', sol: 'Deceased estates', ll: 'Owners who rent it out' };
const why22 = (k, icon) => WHY22[k] || (k.startsWith('oh:') ? (/^Neighbours, /.test(((S.el || []).find(x => 'oh:' + x.id === k) || {}).title || '') ? 'Neighbours of this home' : 'Enquired on this home') : k.startsWith('g:') ? (icon === 'pin' ? 'Homes near this one' : '') : '');
function row(k, label, n, icon, cls){ const on = active().key === k, w = on ? why22(k, icon) : '';
  return `<button class="i22${on ? ' on' : ''}${w ? ' w22' : ''}${cls ? ' ' + cls : ''}" data-k="${esc(k)}"${on ? ' aria-current="true"' : ''} title="${esc(label)}">${icon ? ic2(icon, 16) : ''}<em>${esc(label)}${w ? `<small>${esc(w)}</small>` : ''}</em>${cnt(n)}</button>`; }
function sec(k, label, total, kids, empty){ const o = isOpen(k), on = active().sec === k;
  return `<button class="s22${o ? ' open' : ''}${on ? ' on' : ''}" data-t="${k}" aria-expanded="${o}"${on ? ' aria-current="true"' : ''}>${ic2('chev', 14)}<em>${label}</em>${cnt(total)}</button>` +
    (o ? `<div class="k22">${kids.length ? kids.join('') : `<p class="e22">${empty}</p>`}</div>` : ''); }
// Suburbs (HAY-15): a Find a suburb box always sits on top, then the eight likeliest suburbs with people left plus the one
// you are on. Typing searches every suburb, so there is no "More suburbs" step and the list never gets long.
const TOP22 = 8;
function subs22(all){ const cur = active().key, q = (S.subQ22 || '').trim().toLowerCase();
  const box = all.length > TOP22 ? [`<input class="sq22" type="search" placeholder="Find a suburb" value="${esc(S.subQ22 || '')}" aria-label="Find a suburb" autocomplete="off">`] : [];
  if (q){ const list = all.filter(x => x.name.toLowerCase().includes(q));
    return box.concat(list.length ? list.map(x => row('g:' + x.name, x.name, x.n)) : [`<p class="e22">No suburb matches</p>`]); }
  const top = all.filter(x => x.n > 0).slice(0, TOP22), on = all.find(x => 'g:' + x.name === cur);
  if (on && !top.includes(on)) top.push(on);
  return box.concat(top.map(x => row('g:' + x.name, x.name, x.n))); }
// HAY-90 (10 Dec): a list with nobody left to call is hidden, unless it is the one you are on
const has22 = (n, k) => n !== 0 || active().key === k || active().sec === k;
function tree22(){ const d = data22(), sum = a => a.reduce((t, x) => t + x.n, 0);
  const camps = d.camps.filter(c => has22(c.n, 'g:' + c.name)), buyers = d.buyers.filter(x => has22(Math.max(0, (x.total || 0) - (x.done || 0)), 'oh:' + x.id)), nbs = d.nbs.filter(x => has22(Math.max(0, (x.total || 0) - (x.done || 0)), 'oh:' + x.id));
  return (d.cb ? row('cb', 'Call backs', (S.callbacks || []).filter(c => !c.done && !c.today_outcome).length, 'clock', 'l22') : '') +
    (SHOW_NN22 && d.nn ? row('nn', 'Needs a number', d.nn, 'phone', 'l22') : '') +   // hidden 11 Dec (Hayden); set SHOW_NN22 true to bring it back
    `<div class="g22">` +
    (has22(sum(camps) + nbs.length, 'radius') ? sec('radius', 'Radius lists', sum(camps) + nbs.reduce((t, x) => t + Math.max(0, (x.total || 0) - (x.done || 0)), 0), [...nbs.map(x => row('oh:' + x.id, shortAddr(x.address || x.title.replace(/^Neighbours, /, '')), Math.max(0, (x.total || 0) - (x.done || 0)), 'pin')), ...camps.map(c => row('g:' + c.name, campName(c.name), c.n, 'pin'))], 'None yet. Make one with New call sheet.') : '') +
    (has22(buyers.length, 'buyers') ? sec('buyers', 'Buyers', buyers.reduce((t, x) => t + Math.max(0, (x.total || 0) - (x.done || 0)), 0), buyers.map(x => row('oh:' + x.id, shortAddr(x.address || x.title), Math.max(0, (x.total || 0) - (x.done || 0)), 'house')), 'No open home lists. Import one with New call sheet.') : '') +
    (has22(sum(d.subs), 'suburbs') ? sec('suburbs', 'Suburbs', sum(d.subs), subs22(d.subs)) : '') +
    (has22(d.sol, 'sol') ? row('sol', 'Solicitors', d.sol, 'scale', 't22') : '') + (has22(d.ll, 'll') ? row('ll', 'Landlords', d.ll, 'key', 't22') : '') + `</div>`; }

// what a tap does
window.r22go = function(k){
  const sheet = S.r22sheet; if (sheet){ S.r22sheet = false; closeOv(); }
  if (k === 'nn'){ S.ohSel = null; return nnGo8(); }
  if (k.startsWith('oh:')){ const id = +k.slice(3); S.nn8 = false; S.ohSel = id; return openEList(id); }
  S.nn8 = false; S.ohSel = null;
  if (k === 'cb'){ S.lsub = 'Call backs'; return drawList(); }
  const toType = t => { S.type = t; const cached = t === 'seller' ? S.rows22s : S.rows22l; if (cached){ S.rows = cached; S.rowsType = t; } render(); };
  if (k === 'sol'){ S.lsub = SOL_GROUP; S.focusSub = null; return S.type === 'seller' ? drawList() : toType('seller'); }
  if (k === 'll'){ S.lsub = LL; S.focusSub = null; return S.type === 'landlord' ? drawList() : toType('landlord'); }
  if (k.startsWith('g:')){ S.subQ22 = ''; S.lsub = k.slice(2); S.focusSub = null; return S.type === 'seller' ? drawList() : toType('seller'); }
};
function label22(){ const a = active().key, d = data22();
  if (a === 'cb') return ['Call backs', d.cb]; if (a === 'nn') return ['Needs a number', d.nn]; if (a === 'sol') return ['Solicitors', d.sol]; if (a === 'll') return ['Landlords', d.ll];
  if (a.startsWith('oh:')){ const x = (S.el || []).find(y => y.id === +a.slice(3)); return [x ? shortAddr(x.address || x.title) : 'Open home', x ? Math.max(0, x.total - x.done) : null]; }
  const g = a.slice(2), c = d.camps.find(x => x.name === g), s = d.subs.find(x => x.name === g); return [c ? campName(g) : g, (c || s || {}).n]; }

// redraw just the list tree in place (rail or sheet), keeping the filter box focused while typing
function redraw22(el, focus){ el.innerHTML = tree22(); const q = el.querySelector('.sq22');
  if (q){ q.oninput = () => { S.subQ22 = q.value; const pos = q.selectionStart; redraw22(el, true); const n = el.querySelector('.sq22'); if (n){ n.focus(); try { n.setSelectionRange(pos, pos); } catch {} } };
    if (focus && matchMedia('(hover:hover)').matches) q.focus(); } }
function wire(el){ setTimeout(() => { const q = el.querySelector('.sq22'); if (q && !q.oninput) q.oninput = () => { S.subQ22 = q.value; const pos = q.selectionStart; redraw22(el, true); const n = el.querySelector('.sq22'); if (n){ n.focus(); try { n.setSelectionRange(pos, pos); } catch {} } }; }); el.onclick = e => { const t = e.target.closest('[data-t]'); if (t){ e.stopPropagation();
    return r22toggle(t.dataset.t); }
  if (e.target.closest('.sq22')) return;
  const b = e.target.closest('[data-k]'); if (b) r22go(b.dataset.k); }; }
function sheet22(){ S.r22sheet = true; openSheet2('Pick a list', `<div class="r22 r22s">${tree22()}</div>`); const w = document.querySelector('#sheet .r22s'); if (w) wire(w); }
window.r22pick = sheet22;

function paint22(){
  const rail = document.querySelector('#main .rail2'); if (!rail) return;
  rail.dataset.t14 = '1'; rail.classList.add('rail22');
  const acts = `<div class="a22"><button class="ncs5" onclick="newSheet5()">${ic2('plus', 16)}<em class="rn5">New call sheet</em></button><button class="ad22" onclick="addPerson2()" aria-label="Add a person" title="Add a person">${ic2('lead', 20)}</button></div>`;
  const [lab, n] = label22();
  rail.innerHTML = acts + `<button class="p22" onclick="r22pick()" aria-haspopup="dialog">${ic2('menu', 16)}<em>${esc(lab || 'Pick a list')}</em>${cnt(n)}${ic2('down', 16)}</button><div class="r22 r22d">${tree22()}</div>`;
  const t = rail.querySelector('.r22d'); if (t) wire(t);
  document.querySelectorAll('#main .lh2 .lt4').forEach(x => x.remove()); document.querySelectorAll('#main .lh2.lh4').forEach(x => { if (!x.children.length) x.remove(); });
}
window.drawList2 = (function(o){ return function(...a){ const r = o.apply(this, a); try { paint22(); } catch (e) { console.error(e); } return r; }; })(window.drawList2);
})();
