// ---------- Every address on the phone, so search answers as you type (HAY-10, 5 Dec) ----------
// The server's "addresses" action sends every home once (names and numbers included, Hayden's choice). It is kept on the
// device and only sent again when a home, name or number changes. Search then finds homes with no trip to the server.
// Leads and listings still come from the server afterwards, so nothing that was found before goes missing.
(function(){
const KEY = 'addrbook';
let book = null, checking = null, checkedAt = 0, last = { q: '', idx: null };

// rows: [id, unit, number, street index, suburb index, owner, phone, owner 2, phone 2]
function build(c){
  const st = c.streets || [], sb = c.suburbs || [], rows = c.rows || [], n = rows.length;
  const hay = new Array(n), byNo = new Map(), digits = p => { const d = String(p || '').replace(/\D/g, ''); return d ? d + (d.startsWith('61') ? ' 0' + d.slice(2) : '') : ''; };
  for (let i = 0; i < n; i++){ const r = rows[i], street = st[r[3]] || '', a = (r[1] ? r[1] + '/' : '') + r[2] + ' ' + street;
    hay[i] = (a + ' ' + nw7(street).join(' ') + ' ' + (sb[r[4]] || '') + ' ' + (r[5] || '') + ' ' + (r[7] || '')).toLowerCase() + ' ' + digits(r[6]) + ' ' + digits(r[8]);
    const no = String(r[2] || '').toLowerCase(); let l = byNo.get(no); if (!l) byNo.set(no, l = []); l.push(i); }
  book = { version: c.version, st, sb, rows, hay, byNo }; last = { q: '', idx: null };
}
function prop(i){ const r = book.rows[i];
  return { id: r[0], street_address: (r[1] ? r[1] + '/' : '') + r[2] + ' ' + (book.st[r[3]] || ''), suburb: book.sb[r[4]] || '', owner_name: r[5] || null, phone: r[6] || null, owner2_name: r[7] || null, phone2: r[8] || null, is_lead: leadPids().has(r[0]) }; }
let lpSrc = null, lpSet = new Set();
function leadPids(){ if (lpSrc !== S.leads){ lpSrc = S.leads; lpSet = new Set((S.leads || []).map(l => l.property_id).filter(Boolean)); } return lpSet; }

// Homes that match what was typed. An address ("9/18 spinks rd") gets the whole building, the rest the first 30.
function findHomes(q){
  const A = addrQ7(q);
  if (A){ const out = []; for (const i of book.byNo.get(A.no) || []){ const p = prop(i); if (addrScore7(A, p.street_address, p.suburb) !== null) out.push(p); } return out; }
  const w = sWords(q); if (!w.length) return [];
  const key = w.join(' '), from = last.idx && last.q && key.startsWith(last.q) ? last.idx : null, hit = [];
  const hasW = (h, x) => h.includes(x) || (ABR7[x] && h.includes(ABR7[x]));
  if (from){ for (const i of from) if (w.every(x => hasW(book.hay[i], x))) hit.push(i); }
  else { const H = book.hay; for (let i = 0; i < H.length; i++) if (w.every(x => hasW(H[i], x))) hit.push(i); }
  last = { q: key, idx: hit };
  return hit.slice(0, 30).map(prop);
}
function localRes(q){ const w = sWords(q), hit = (...xs) => sHit(w, sHay(...xs));
  return { leads: (S.leads || []).filter(l => hit(l.name, l.phone, l.address, l.suburb)).slice(0, 20), props: findHomes(q), listings: (S.listings || []).filter(t => hit(t.address, t.suburb)).slice(0, 10), local: true }; }
window.addrBookReady43 = () => !!book;
window.addrFind43 = q => book ? localRes(q) : null;

// load the copy on the device, then ask the server only for what changed
function check(){
  if (checking || !S.token || Date.now() - checkedAt < 5 * 60e3) return checking;
  checking = (async () => {
    if (!book){ const c = await idbGet(KEY); if (c && c.version && !book) build(c); }
    const r = await api('addresses', { have: book ? book.version : null, contacts: true });
    if (r && !r.same && r.rows){ build(r); idbSet(KEY, { version: r.version, streets: r.streets, suburbs: r.suburbs, rows: r.rows }); }
    checkedAt = Date.now();
  })().catch(() => {}).finally(() => { checking = null; });
  return checking; }
window.addrCheck43 = check;
const soon = () => setTimeout(() => (window.requestIdleCallback || (f => f()))(() => check()), 2500);
if (document.readyState === 'complete') soon(); else addEventListener('load', soon);
window.login = (function(o){ return async function(...a){ const r = await o.apply(this, a); soon(); return r; }; })(window.login);
document.addEventListener('focusin', e => { if (e.target && (e.target.id === 'hq' || e.target.id === 'hq2')) check(); });

// Search: answer from the device at once (handed to the search as its remembered answer, so it skips the server).
// Leads and listings are filled in from the server once typing pauses.
let fillT = null;
window.hSearch = (function(o){ return function(v){
  const q = String(v || '').trim(); clearTimeout(fillT);
  if (!book || !q) return o(v);
  const res = localRes(q); SC2.set(q.toLowerCase(), res); o(v);
  fillT = setTimeout(async () => { let r; try { r = await searchApi7(q); } catch { return; }
    if (!S.searching || S.sq.trim() !== q) return;
    const ids = new Set(res.leads.map(l => l.id)), more = (r.leads || []).filter(l => !ids.has(l.id));
    const tids = new Set(res.listings.map(t => t.id)), moreT = (r.listings || []).filter(t => !tids.has(t.id));
    if (more.length || moreT.length){ const full = { ...res, leads: [...res.leads, ...more], listings: [...res.listings, ...moreT] }; SC2.set(q.toLowerCase(), full); runSearch(q, full); } }, 350); }; })(window.hSearch);

// Demo: a made up address book from the call list plus a few thousand homes
if (DEMO) window.api = (function(o){ return async function(action, body = {}, ...a){
  if (action !== 'addresses') return o(action, body, ...a);
  const sts = [['Moore St','Austinmer'],['Lawrence Hargrave Dr','Austinmer'],['Station St','Thirroul'],['Raymond Rd','Thirroul'],['Park Rd','Bulli'],['Hobart St','Bulli'],['Ocean St','Woonona'],['Railway St','Corrimal'],['Princes Hwy','Fairy Meadow'],['Smith St','Wollongong'],['Spinks Rd','Corrimal']];
  const names = ['John Smith','Mary Nguyen','Peter Brown','Lisa Chen','David Wilson','Karen Taylor','Mark Jones','Susan Lee','',''];
  const streets = sts.map(s => s[0]), suburbs = [...new Set(sts.map(s => s[1]))], rows = [];
  (S.rows || []).forEach(r => { const m = String(r.street_address || '').match(/^(\S+)\s+(.*)$/); if (!m) return; let si = streets.indexOf(m[2]); if (si < 0){ si = streets.length; streets.push(m[2]); } let bi = suburbs.indexOf(r.suburb); if (bi < 0){ bi = suburbs.length; suburbs.push(r.suburb); }
    rows.push([r.property_id, '', m[1], si, bi, r.owner_name || '', r.phone || '']); });
  for (let i = 0; i < 4000; i++){ const s = i % sts.length, no = String(i % 160 + 1), unit = s === 10 && i % 3 ? String(i % 9 + 1) : '', nm = names[(i + Math.floor(i / 1760) * 3) % names.length];
    rows.push([900000 + i, unit, no, s, suburbs.indexOf(sts[s][1]), nm, nm ? '04' + String(20000000 + i * 4793).slice(0, 8) : '']); }
  await new Promise(r => setTimeout(r, 150));
  return { version: 'demo' + rows.length, count: rows.length, streets, suburbs, rows }; }; })(window.api);
})();
