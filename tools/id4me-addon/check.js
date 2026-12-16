// Prospect number check (16 Dec 2026). Runs only on id4me.me, in Hayden's own Chrome, signed in as him.
// Load the list Prospect makes (Settings, iD4me check, Download today's list), press Start, and it searches each address
// the normal way (type it, press Search, read the table), about one every 20 seconds. Every result is decided by fixed rules
// (no AI): an exact address match, then a matching name or email, then which record is newer. A results file is saved
// to Downloads every 50 people and at the end; Prospect imports it (Settings, iD4me check, Load results) for you to check.
// If iD4me signs you out it stops; sign back in and it carries on from where it was. Nothing is sent anywhere else.
(() => {
  if (window.__prospectCheck) return; window.__prospectCheck = true;
  const S = chrome.storage.local, sleep = ms => new Promise(r => setTimeout(r, ms));
  const get = () => new Promise(r => S.get(['list', 'i', 'out', 'running', 'saved'], v => r({ list: v.list || [], i: v.i || 0, out: v.out || {}, running: !!v.running, saved: v.saved || 0 })));
  const set = o => new Promise(r => S.set(o, r));

  // ---- the panel ----
  const box = document.createElement('div');
  box.style.cssText = 'position:fixed;right:16px;bottom:16px;z-index:2147483647;width:260px;background:#16181d;color:#f1f3f6;font:13px system-ui,sans-serif;padding:12px;border:1px solid #333a45;box-shadow:0 6px 20px rgba(0,0,0,.4)';
  box.innerHTML = `<b style="display:block;margin-bottom:6px">Prospect number check</b>
    <div data-k="st" style="color:#aab2bf;margin-bottom:8px">Load today's list from Prospect</div>
    <div style="display:flex;gap:4px;flex-wrap:wrap">
      <label style="background:#2b313b;padding:6px 8px;cursor:pointer">Load list<input type="file" accept=".json" hidden></label>
      <button data-k="go" style="background:#2563eb;color:#fff;border:0;padding:6px 10px;cursor:pointer">Start</button>
      <button data-k="save" style="background:#2b313b;color:#fff;border:0;padding:6px 8px;cursor:pointer">Save results</button></div>`;
  document.documentElement.appendChild(box);
  const st = box.querySelector('[data-k=st]'), go = box.querySelector('[data-k=go]');
  const say = (t, warn) => { st.textContent = t; st.style.color = warn ? '#f3a86b' : '#aab2bf'; };

  // ---- reading iD4me's results table ----
  const btn = t => [...document.querySelectorAll('button')].find(b => (b.getAttribute('aria-label') || b.textContent).trim() === t);
  const rows = () => [...document.querySelectorAll('[role=row]')].slice(1).map(r => { const c = [...r.querySelectorAll('[role=gridcell]')].map(x => x.innerText.trim());
    return { name: c[3] || '', addr: c[5] || '', mobile: c[7] || '', email: c[8] || '', landline: c[9] || '', collected: c[10] || '', listing: c[6] || '' }; }).filter(x => x.name || x.addr);
  const signedOut = () => /Something went wrong|Log In|Sign in/i.test(document.body.innerText.slice(0, 600)) && !document.querySelector('input[type=search]');
  async function search(q) {
    const inp = document.querySelector('input[type=search]'); if (!inp) throw new Error('no search box');
    btn('Clear')?.click(); await sleep(300);
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(inp, q); inp.dispatchEvent(new Event('input', { bubbles: true })); await sleep(300);
    const before = document.querySelectorAll('[role=row]')[1]?.innerText; btn('Search').click();
    for (let k = 0; k < 40; k++) { await sleep(500); if (signedOut()) throw new Error('signed out');
      const now = document.querySelectorAll('[role=row]')[1]?.innerText, done = /match(es)? for your search|No (results|matches)/i.test(document.body.innerText);
      if (done && now !== before && !document.querySelector('.MuiCircularProgress-root')) break;
      if (k > 12 && /No (results|matches)/i.test(document.body.innerText)) return []; }
    return rows();
  }

  // ---- the rules ----
  const norm = s => String(s || '').toLowerCase().replace(/\bunit\b/g, ' ').replace(/[\/,]+/g, ' ').replace(/\s+/g, ' ').trim();
  const digits = s => String(s || '').split('/')[0].replace(/\D/g, '');
  const day = s => { const d = new Date(s); return isNaN(+d) ? 0 : +d; };
  const TITLE = /^(mr|mrs|ms|miss|dr|and|the|unknown|estate|of|late)$/;
  const surnames = s => new Set(String(s || '').toLowerCase().replace(/\(.*?\)/g, ' ').split(/[&\/,+|]| and /).flatMap(p => { const w = p.split(/[\s.]+/).filter(x => x.length > 1 && !TITLE.test(x)); return w.length ? [w[w.length - 1]] : []; }));
  const theirs = r => { const [a, b] = r.name.split('\n'); return [a, b].filter(Boolean).map(x => x.trim().split(/\s+/).pop().toLowerCase()); };
  function sameHome(item, r) {
    const a = norm(r.addr), m = String(item.address).match(/^(?:(\w+)\s*\/\s*)?([\w-]+)\s+(.+)$/); if (!m) return false;
    const want = (m[1] ? m[1] + ' ' : '') + m[2].toLowerCase() + ' ', streetWord = m[3].toLowerCase().split(' ')[0];
    return a.startsWith(want) && a.includes(' ' + streetWord) && a.includes(String(item.suburb).toLowerCase());
  }
  function decide(item, found) {
    const mine = found.filter(r => sameHome(item, r)).map(r => ({ ...r, phone: digits(r.mobile) || digits(r.landline), at: day(r.collected) })).filter(r => r.phone);
    const base = { id: item.id, rank: item.rank, address: `${item.address}, ${item.suburb}`, owner: item.owner || '', phone: item.phone || '' };
    if (!mine.length) return { ...base, verdict: 'Not found' };
    const have = new Set([item.phone, item.phone2, item.phone3].map(digits).filter(Boolean)), sur = surnames([item.owner, item.owner2].join(' & '));
    const newest = [...mine].sort((a, b) => b.at - a.at), asof = day(item.contact_as_of), sold = day(item.last_sale_date);
    const extra = [...new Set(newest.map(r => r.phone))].filter(p => !have.has(p)).slice(0, 3).join(' ');
    if (mine.some(r => have.has(r.phone))) return { ...base, verdict: 'Same', extra };
    const same = newest.find(r => theirs(r).some(s => sur.has(s)) || (item.email && r.email.toLowerCase().includes(String(item.email).toLowerCase())));
    if (same && same.at >= asof) return { ...base, verdict: 'New number', new_name: item.owner || same.name.split('\n')[0], new_phone: same.phone, date: same.collected };
    const top = newest[0];
    if (top.at > Math.max(asof, sold)) {
      const rivals = new Set(newest.filter(r => r.at > Math.max(asof, sold) && new Date(r.at).getFullYear() === new Date(top.at).getFullYear()).map(r => theirs(r)[0]));
      return { ...base, verdict: rivals.size > 1 ? 'Unsure' : 'Different person', new_name: top.name.split('\n')[0], new_phone: top.phone, date: top.collected };
    }
    return { ...base, verdict: 'Keep Prospect', date: top.collected };
  }

  // ---- results file ----
  const COLS = ['id', 'rank', 'address', 'owner', 'phone', 'verdict', 'new_name', 'new_phone', 'date', 'extra'];
  const csv = out => [COLS.join(','), ...Object.values(out).sort((a, b) => a.rank - b.rank).map(r => COLS.map(k => `"${String(r[k] ?? '').replace(/"/g, '""')}"`).join(','))].join('\n');
  function save(out) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv(out)], { type: 'text/csv' }));
    a.download = `prospect-id4me-results-${new Date().toISOString().slice(0, 10)}.csv`; document.body.appendChild(a); a.click(); a.remove(); }

  // ---- running ----
  let busy = false;
  async function run() {
    if (busy) return; busy = true;
    try { for (;;) {
      const s = await get(); if (!s.running) break;
      if (s.i >= s.list.length) { await set({ running: false }); save(s.out); say(`Done: ${s.list.length} checked. Results saved to Downloads.`); break; }
      if (signedOut()) { say('iD4me signed you out. Sign back in and it carries on.', true); break; }
      const item = s.list[s.i]; say(`Checking ${s.i + 1} of ${s.list.length}: ${item.address}`);
      let found; try { found = await search(`${item.address} ${item.suburb}`);
        if (!found.length && /\//.test(item.address)) { const [u, rest] = item.address.split('/'); found = await search(`Unit ${u.trim()} ${rest.trim()} ${item.suburb}`); } }
      catch (e) { if (/signed out/.test(e.message)) { say('iD4me signed you out. Sign back in and it carries on.', true); break; } found = null; }
      if (found === null) { await sleep(3000); continue; }   // try that one again
      const out = { ...s.out, [item.id]: decide(item, found) }, i = s.i + 1;
      await set({ out, i }); if (i % 50 === 0 && i > s.saved) { save(out); await set({ saved: i }); }
      await sleep(1500);
    } } finally { busy = false; go.textContent = (await get()).running ? 'Pause' : 'Start'; }
  }
  box.querySelector('input[type=file]').addEventListener('change', async e => {
    const f = e.target.files[0]; if (!f) return;
    try { const list = JSON.parse(await f.text()).people; if (!Array.isArray(list) || !list.length) throw 0;
      await set({ list, i: 0, out: {}, saved: 0, running: false }); say(`${list.length} people loaded. Press Start.`); }
    catch { say("That isn't a Prospect list file.", true); } });
  go.addEventListener('click', async () => { const s = await get(); if (!s.list.length) return say('Load the list first.', true);
    await set({ running: !s.running }); go.textContent = s.running ? 'Start' : 'Pause'; if (!s.running) run(); else say(`Paused at ${s.i} of ${s.list.length}.`); });
  box.querySelector('[data-k=save]').addEventListener('click', async () => { const s = await get(); if (!Object.keys(s.out).length) return say('Nothing checked yet.', true); save(s.out); });
  get().then(s => { go.textContent = s.running ? 'Pause' : 'Start';
    if (s.list.length) say(s.running ? 'Carrying on…' : `${s.i} of ${s.list.length} checked.`);
    if (s.running) { if (!document.querySelector('input[type=search]') && !signedOut()) location.href = 'https://id4me.me/search'; else setTimeout(run, 1500); } });
})();
