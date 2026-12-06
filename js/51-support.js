// ---------- Support (6 Dec) ----------
// One tab for help: report a problem (with a screenshot) straight to Hayden, short how to guides for each screen,
// what's new in plain words, and quick fixes plus keyboard shortcuts. Reports go to the support function, which saves
// them and, once LINEAR_API_KEY is set in Supabase, also files them in Linear (HAY team) without an Area label.
// What's new: add a line at the top of NEWS43 whenever something people will notice changes.
(function(){
const SUPPORT43 = API.replace(/\/api$/, '/support');
P2.help = 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3M12 17h.01';
NAVI.support = ['#0891b2', 'help'];

// ---------- what's new, newest first (Sydney dates) ----------
const NEWS43 = [
  ['6 Dec', [
    'A Support tab: report a problem with a screenshot, how to guides, what is new and quick fixes.',
    'The call screen is tidier: reasons are plain rows, iD4me and Wrong number are plain text buttons, and each sale on the street is one line.',
    'Prospect now updates itself a few seconds after opening, so changes show without a hard refresh.',
    'The card drop map is sharper and quicker.']],
  ['5 Dec', [
    'Handovers: pass a lead to another team from its ⋯ menu. It lands in their queue in Messages with the brief, a note and files.',
    'Example messages show in Messages until your phone is connected, so you can see how it works.',
    'iD4me opens the real iD4me site, reuses the same tab so you stay logged in, and a number you copy there fills itself in.',
    'Leads called today get a green Called tag with the time.',
    'Search answers as you type and shows each home once, exact match first.',
    'Delete a note on a lead with the bin beside it.',
    'Purchased is gone as its own tab. Someone who bought shows as a lead again if they come back.',
    'Every pop up has the same title bar, and every button on a phone is big enough for a thumb.']],
  ['4 Dec', [
    'Appraisals and Listings look like Leads: grouped Overdue, Today and Next 7 days, with a red dot on overdue.',
    'Wrong number and Wrong person live in one place, right under the number on the call screen.',
    'Lots of phone fixes: nothing covers Skip and More, lists go edge to edge, headers fit on one row.']],
  ['2 Dec', [
    'Leads sit under Pipeline. The lead panel is slimmer, with the address beside the name.',
    'The folded side bar is thinner, and notes on Leads show in full.']]];

// ---------- how to ----------
const HOW43 = [
  ['Make calls', 'calls', [
    'Open Calls and tap a person on the list, or press Enter to start at the top.',
    'Tap the number to ring them, or press C on a computer.',
    'Type notes while you talk. They save with the result.',
    'Tap what happened: No answer, Not selling, Call back, Lead or Appraisal (keys 1 to 5). The next person comes up straight away.',
    'Skip (S) moves on without logging anything. More (M) has the rarer choices.']],
  ['Book a call back', 'calls', [
    'Tap Call back (3) and pick a time.',
    'They come back on your list at that time, and under follow ups until then.']],
  ['Wrong number, wrong person or no number', 'calls', [
    'Under the number: Wrong number (no such number) or Wrong person (someone else answers). Either takes that number off the home, and a second number moves up if there is one. Undo shows for a few seconds.',
    'iD4me copies the address and opens iD4me in the same tab each time. Copy the number there and it fills itself in when you come back.',
    'If iD4me ever shows a holding page, close that tab and tap iD4me again.']],
  ['Leads, Appraisals, Listings and Sold', 'pipeline', [
    'They all live under Pipeline. Overdue people are at the top with a red dot.',
    'Tap a row to open the lead panel. The phone button rings them.',
    'The ⋯ menu has the rarer things: Status, Next step, Edit, What they want to buy, Send info, Refer and Hand over to another team.']],
  ['Hand a lead to another team', 'messages', [
    'Open the lead, tap ⋯ and pick Hand over to another team.',
    'Pick why (for example Needs to buy first). The right team is chosen and the brief is filled in from the lead. Check it.',
    'Add a note and any files (drag them on or paste a screenshot), then tap Hand to.',
    'It shows in their queue under Messages, Handovers. You are told when someone takes it. For now this is a preview kept on one device.']],
  ['Messages', 'messages', [
    'Needs you has the texts and handovers that need you, newest at the top.',
    'Texts arrive at your delivery times, so calls are not interrupted. Urgent ones like running late show straight away.',
    'Focus keeps everything quiet for a set time.',
    'Until your phone is connected you see example messages. Tap Carry on in the blue box to finish connecting.']],
  ['Card drops', 'drops', [
    'Card drops shows homes on a map, or as a list with Map and List at the top.',
    'Tap Plan a walk and pick the suburb. Prospect plans the walk for you.',
    'Filters, top left on the map, narrow down which homes show.']],
  ['Find anyone', 'calls', [
    'Type a name, a phone number or an address in Search everything at the top.',
    'Results come as you type, the exact home first.']],
  ['Undo something', 'calls', [
    'After most actions a bar with Undo shows for a few seconds. Tap Undo to put it back.',
    'Deleted leads go to the bin first and can be brought back.']],
  ['Do not call', 'calls', [
    'Do not call means this number is never listed again. Use it only when they ask.',
    'It is in More on the call screen (M). Anyone taken off by mistake can be brought back from Settings, Taken off the list.']]];

// ---------- quick fixes and shortcuts ----------
const FIX43 = [
  ['Prospect looks the same after an update', 'It updates itself a few seconds after opening. If it still looks old, hard refresh: Cmd Shift R on a Mac, Ctrl Shift R on Windows. On a phone close the app fully and open it again.'],
  ['iD4me shows a holding page or a security warning', 'Close that tab, then tap iD4me again in Prospect. It opens the real iD4me site.'],
  ['Messages is empty or shows examples', 'Your phone is not connected yet. Tap Carry on in the blue box at the top of Messages.'],
  ['It says it can\'t reach the server', 'Check your signal or wifi, then tap Try again. Nothing you typed is lost.'],
  ['Something is stuck on screen', 'Press Escape on a computer, or tap the X at the top of the pop up.']];
const KEYS43 = [['1 to 5', 'No answer, Not selling, Call back, Lead, Appraisal'], ['C', 'Ring the number'], ['N', 'Type a note'], ['S', 'Skip'], ['M', 'More'],
  ['T', 'Send a text'], ['A', 'Copy the address'], ['Enter', 'Start calling from the list'], ['Escape', 'Close a pop up']];

// ---------- talking to the server ----------
async function sup(action, body){
  if (DEMO){ await new Promise(r => setTimeout(r, 120)); const D = window.__sup43 || (window.__sup43 = { rows: [
      { id: 2, at: new Date(Date.now() - 864e5).toISOString(), kind: 'problem', how_bad: 'annoying', screen: 'Calls', what: 'iD4me opened a holding page', status: 'fixed', reply: 'Fixed, it opens id4me.me now. Thanks!', replied_at: new Date(Date.now() - 80e6).toISOString() },
      { id: 1, at: new Date(Date.now() - 3 * 864e5).toISOString(), kind: 'idea', screen: 'Leads', what: 'Could overdue leads be a red dot?', status: 'fixed', reply: 'Done.' }] });
    if (action === 'list') return { rows: D.rows };
    if (action === 'report'){ const row = { id: D.rows.length + 1, at: new Date().toISOString(), status: 'new', ...body, shot: undefined }; D.rows.unshift(row); return { ok: true, id: row.id, at: row.at }; } }
  let r; try { r = await fetch(SUPPORT43, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-session': S.token || '' }, body: JSON.stringify({ action, ...body }) }); }
  catch { throw new Error("Can't reach the server. Check your signal."); }
  const j = await r.json().catch(() => ({ error: 'Server error' })); if (!r.ok) throw new Error(j.error || 'Something went wrong'); return j; }

// ---------- styles ----------
(function css(){ if (document.getElementById('css43')) return; const s = document.createElement('style'); s.id = 'css43'; s.textContent = `
.su43{display:flex;flex-direction:column;min-height:0;height:100%}
.su43 .tb43{display:flex;gap:4px;padding:12px 24px;border-bottom:1px solid var(--line2);overflow-x:auto}
.su43 .tb43 button{flex:none;height:36px;padding:0 12px;border:0;border-radius:4px;background:none;color:var(--t2);font-size:14px;font-weight:600;cursor:pointer;white-space:nowrap}
.su43 .tb43 button.on{background:var(--accent-bg,#162544);color:var(--accT,#93c0ff)}
.su43 .bd43{flex:1;min-height:0;overflow-y:auto}
.su43 .in43{max-width:760px;padding:20px 24px 40px}
.su43 h2{margin:0 0 4px;font-size:20px;line-height:26px;font-weight:700}
.su43 .sp43{margin:0 0 16px;font-size:14px;line-height:20px;color:var(--t2)}
.su43 .lb43{display:block;margin:16px 0 8px;font-size:13px;font-weight:600;color:var(--t2)}
.su43 .ch43{display:flex;flex-wrap:wrap;gap:8px}
.su43 .ch43 button{height:36px;padding:0 12px;border-radius:4px;border:1px solid var(--line2);background:none;color:var(--t1);font-size:14px;font-weight:600;cursor:pointer}
.su43 .ch43 button.on{border-color:var(--accT,#93c0ff);background:var(--accent-bg,#162544)}
.su43 select,.su43 textarea{width:100%;box-sizing:border-box;border:1px solid #636d7e;border-radius:4px;background:#1c2129;color:var(--t1);font:inherit;font-size:14px}
.su43 select{height:44px;padding:0 10px}
.su43 textarea{min-height:120px;padding:12px;resize:vertical;line-height:20px}
.su43 .sh43{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin-top:12px}
.su43 .sh43 span{font-size:13px;line-height:18px;color:var(--t2);flex:1;min-width:200px}
.su43 .im43{position:relative;margin-top:12px;display:inline-block}
.su43 .im43 img{display:block;max-width:100%;max-height:220px;border-radius:4px;border:1px solid var(--line2)}
.su43 .im43 button{position:absolute;top:6px;right:6px}
.su43 .go43{margin-top:20px;display:flex;gap:12px;align-items:center}
.su43 .dz43{outline:2px dashed var(--accT,#93c0ff);outline-offset:4px}
.su43 .rw43{padding:14px 0;border-top:1px solid var(--line2)}.su43 .rw43:last-child{border-bottom:1px solid var(--line2)}
.su43 .rw43 .t43{display:flex;gap:8px;align-items:baseline;flex-wrap:wrap}
.su43 .rw43 b{font-size:14px}.su43 .rw43 small{font-size:12px;color:var(--t3)}
.su43 .rw43 p{margin:4px 0 0;font-size:14px;line-height:20px;color:var(--t1);white-space:pre-wrap;overflow-wrap:anywhere}
.su43 .rw43 .rp43{margin-top:8px;padding-left:12px;border-left:2px solid var(--accT,#93c0ff);color:var(--t2)}
.su43 .st43{font-size:12px;font-weight:600;color:var(--t2)}.su43 .st43.fx43{color:var(--good,#7ee2a8)}.su43 .st43.nw43{color:var(--accT,#93c0ff)}
.su43 details{border-top:1px solid var(--line2)}.su43 details:last-of-type{border-bottom:1px solid var(--line2)}
.su43 summary{display:flex;align-items:center;min-height:48px;font-size:16px;font-weight:600;cursor:pointer;list-style:none}
.su43 summary::-webkit-details-marker{display:none}
.su43 summary::after{content:'+';margin-left:auto;font-size:20px;color:var(--t3)}.su43 details[open] summary::after{content:'\\2212'}
.su43 ol{margin:0 0 16px;padding-left:22px;font-size:14px;line-height:22px;color:var(--t1)}.su43 ol li{margin:4px 0}
.su43 .q43{width:100%;height:44px;box-sizing:border-box;border:1px solid #636d7e;border-radius:4px;background:#1c2129;color:var(--t1);font:inherit;font-size:14px;padding:0 12px;margin-bottom:12px}
.su43 .dy43{margin:20px 0 6px;font-size:13px;font-weight:600;color:var(--t2)}.su43 .dy43:first-child{margin-top:0}
.su43 ul{margin:0;padding-left:20px;font-size:14px;line-height:22px}.su43 ul li{margin:4px 0}
.su43 .kb43{display:grid;grid-template-columns:120px 1fr;border-top:1px solid var(--line2)}
.su43 .kb43>*{padding:10px 0;border-bottom:1px solid var(--line2);font-size:14px}
.su43 .kb43 kbd{font:inherit;font-weight:600;color:var(--t1)}
@media (max-width:899px){.su43 .tb43{padding:8px 12px}.su43 .in43{padding:16px}}
`; document.head.appendChild(s); })();

// ---------- the page ----------
const st = () => (S.sup43 = S.sup43 || { tab: 'report', kind: 'problem', bad: 'annoying', screen: '', what: '', shot: null, q: '' });
const SCREENS = ['Calls', 'Leads', 'Appraisals', 'Listings', 'Sold', 'Card drops', 'Messages', 'Stats', 'Settings', 'Something else'];
function fromScreen(){ const t = S.sup43from || ''; return ({ calls: 'Calls', leads: 'Leads', drops: 'Card drops', messages: 'Messages', insights: 'Stats', settings: 'Settings' })[t]
  || (t === 'pipeline' ? ({ appraisal: 'Appraisals', listed: 'Listings', sold: 'Sold' })[S.pst] || 'Leads' : ''); }
const ago = iso => { const d = new Date(iso); return d.toLocaleDateString('en-AU', { day: 'numeric', month: 'short', timeZone: 'Australia/Sydney' }) + ', ' + d.toLocaleTimeString('en-AU', { hour: 'numeric', minute: '2-digit', timeZone: 'Australia/Sydney' }).replace(' ', '').toLowerCase(); };

function reportHTML(s){ const k = (v, l) => `<button class="${s.kind === v ? 'on' : ''}" aria-pressed="${s.kind === v}" onclick="su43set('kind','${v}')">${l}</button>`;
  const b = (v, l) => `<button class="${s.bad === v ? 'on' : ''}" aria-pressed="${s.bad === v}" onclick="su43set('bad','${v}')">${l}</button>`;
  if (!s.screen) s.screen = fromScreen();
  return `<div class="in43" id="rf43"><h2>Tell Hayden</h2><p class="sp43">Anything wrong, confusing or missing. It goes straight to Hayden, and his answer shows below.</p>
    <span class="lb43">What is it</span><div class="ch43">${k('problem', 'Something is wrong')}${k('idea', 'An idea')}${k('question', 'A question')}</div>
    ${s.kind === 'problem' ? `<span class="lb43">How bad</span><div class="ch43">${b('stuck', 'I can\'t carry on')}${b('annoying', 'It slows me down')}${b('small', 'Small thing')}</div>` : ''}
    <label class="lb43" for="sc43">Which screen</label><select id="sc43" onchange="S.sup43.screen=this.value"><option value="">Pick one</option>${SCREENS.map(x => `<option${s.screen === x ? ' selected' : ''}>${x}</option>`).join('')}</select>
    <label class="lb43" for="wh43">${s.kind === 'idea' ? 'Your idea' : s.kind === 'question' ? 'Your question' : 'What happened, and what you expected'}</label>
    <textarea id="wh43" oninput="S.sup43.what=this.value" placeholder="${s.kind === 'problem' ? 'For example: I tapped iD4me and it opened a holding page' : ''}">${esc(s.what)}</textarea>
    <div class="sh43"><button class="b2" onclick="document.getElementById('fi43').click()">${s.shot ? 'Change the screenshot' : 'Add a screenshot'}</button>
      <span>${desk2() ? 'Or paste one into the box above. Take one with Cmd Shift 4 on a Mac, or Windows Shift S on Windows.' : 'Take a screenshot, then tap Add a screenshot.'}</span>
      <input type="file" id="fi43" accept="image/*" hidden onchange="su43file(this.files[0]);this.value=''"></div>
    ${s.shot ? `<div class="im43"><img src="${s.shot}" alt="Your screenshot"><button class="b2" onclick="S.sup43.shot=null;su43draw()" aria-label="Remove the screenshot">Remove</button></div>` : ''}
    <div class="go43"><button class="b2 pri" id="sd43" onclick="su43send()">Send to Hayden</button></div>
    <span class="lb43" style="margin-top:32px">Sent before</span><div id="ls43"><p class="sp43">Loading…</p></div></div>`; }
function howHTML(s){ const q = (s.q || '').toLowerCase().trim(), hits = HOW43.filter(([t, , steps]) => !q || (t + ' ' + steps.join(' ')).toLowerCase().includes(q));
  return `<div class="in43"><h2>How to</h2><p class="sp43">Short steps for each part of Prospect.</p>
    <input class="q43" type="search" placeholder="Find a guide, for example call back" value="${esc(s.q || '')}" oninput="S.sup43.q=this.value;su43how()" aria-label="Find a guide">
    <div id="hw43">${hits.length ? hits.map(([t, , steps], i) => `<details${q && i === 0 ? ' open' : ''}><summary>${esc(t)}</summary><ol>${steps.map(x => `<li>${esc(x)}</li>`).join('')}</ol></details>`).join('')
      : `<p class="sp43">No guide for that yet. <button class="lnk2" onclick="su43set('tab','report');S.sup43.kind='question'">Ask Hayden</button></p>`}</div></div>`; }
function newsHTML(){ return `<div class="in43"><h2>What's new</h2><p class="sp43">Recent changes, newest first.</p>${NEWS43.map(([d, items]) => `<div class="dy43">${d}</div><ul>${items.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`).join('')}</div>`; }
function fixHTML(){ return `<div class="in43"><h2>Quick fixes</h2><p class="sp43">Try these first. If it is still wrong, tell Hayden.</p>
    ${FIX43.map(([t, f]) => `<details><summary>${esc(t)}</summary><ol><li>${esc(f)}</li></ol></details>`).join('')}
    ${desk2() ? `<h2 style="margin-top:32px">Keyboard shortcuts on the call screen</h2><p class="sp43">They work when you are not typing in a box.</p><div class="kb43">${KEYS43.map(([k, w]) => `<kbd>${esc(k)}</kbd><span>${esc(w)}</span>`).join('')}</div>` : ''}</div>`; }

window.viewSupport = async function(){ const s = st(), m = $('#main'); if (!m) return;
  const tab = (v, l) => `<button class="${s.tab === v ? 'on' : ''}" onclick="su43set('tab','${v}')"${s.tab === v ? ' aria-current="page"' : ''}>${l}</button>`;
  m.innerHTML = `<div class="su43"><div class="tb43" role="group" aria-label="Support">${tab('report', desk2() ? 'Report a problem' : 'Report')}${tab('how', 'How to')}${tab('news', 'What\'s new')}${tab('fix', desk2() ? 'Quick fixes' : 'Fixes')}</div>
    <div class="bd43">${s.tab === 'how' ? howHTML(s) : s.tab === 'news' ? newsHTML() : s.tab === 'fix' ? fixHTML() : reportHTML(s)}</div></div>`;
  try { localStorage.setItem('dp_news43', NEWS43[0][0]); } catch {}
  if (s.tab === 'report') listReports(); };
window.su43draw = () => { if (S.tab === 'support') viewSupport(); };
window.su43set = (k, v) => { const s = st(); s.what = document.getElementById('wh43')?.value ?? s.what; s[k] = v; su43draw(); };
window.su43how = () => { const box = document.getElementById('hw43'); if (!box) return; const tmp = document.createElement('div'); tmp.innerHTML = howHTML(st()); box.innerHTML = tmp.querySelector('#hw43').innerHTML; };
async function listReports(){ const box = document.getElementById('ls43'); if (!box) return;
  try { const { rows } = await sup('list'); if (!document.getElementById('ls43')) return;
    box.innerHTML = rows.length ? rows.map(r => `<div class="rw43"><div class="t43"><b>${esc(r.kind === 'idea' ? 'Idea' : r.kind === 'question' ? 'Question' : 'Problem')}${r.screen ? ', ' + esc(r.screen) : ''}</b><small>${ago(r.at)}</small>
        <span class="st43 ${r.status === 'fixed' ? 'fx43' : r.status === 'new' ? 'nw43' : ''}">${r.status === 'fixed' ? 'Fixed' : r.status === 'seen' ? 'Hayden has seen it' : 'Sent'}</span></div>
        <p>${esc(r.what)}</p>${r.reply ? `<p class="rp43">Hayden: ${esc(r.reply)}</p>` : ''}</div>`).join('') : '<p class="sp43">Nothing sent yet.</p>'; }
  catch (e) { box.innerHTML = `<p class="sp43">${esc(e.message)}</p>`; } }
// a screenshot: shrunk to at most 1600 wide so it sends quickly
window.su43file = f => { if (!f || !/^image\//.test(f.type)) return toast('That is not a picture'); const u = URL.createObjectURL(f), img = new Image();
  img.onload = () => { const k = Math.min(1, 1600 / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(u); const s = st(); s.what = document.getElementById('wh43')?.value ?? s.what; s.shot = c.toDataURL('image/jpeg', 0.8); su43draw(); toast('Screenshot added'); };
  img.onerror = () => { URL.revokeObjectURL(u); toast('That picture could not be opened'); }; img.src = u; };
window.su43send = async () => { const s = st(); s.what = (document.getElementById('wh43')?.value || '').trim(); s.screen = document.getElementById('sc43')?.value || s.screen;
  if (s.what.length < 3) { document.getElementById('wh43')?.focus(); return toast(s.kind === 'problem' ? 'Write a line about what happened first' : 'Write a line first'); }
  const btn = document.getElementById('sd43'); if (btn){ btn.disabled = true; btn.textContent = 'Sending…'; }
  const ver = Math.max(0, ...[...document.querySelectorAll('script[src],link[href]')].map(e => +(((e.getAttribute('src') || e.getAttribute('href') || '').match(/\?v=(\d+)/) || [])[1] || 0)));
  try { await sup('report', { kind: s.kind, how_bad: s.kind === 'problem' ? s.bad : null, screen: s.screen, what: s.what, shot: s.shot,
      device: `${desk2() ? 'Computer' : 'Phone'}, ${innerWidth}x${innerHeight}, ${navigator.userAgent.slice(0, 120)}`, app_version: String(ver) });
    S.sup43 = { tab: 'report', kind: 'problem', bad: 'annoying', screen: '', what: '', shot: null, q: s.q }; su43draw(); toast('Sent to Hayden. Thank you'); }
  catch (e) { if (btn){ btn.disabled = false; btn.textContent = 'Send to Hayden'; } toast(e.message + '. Your words are kept, try again.'); } };
// paste or drop a screenshot onto the form
document.addEventListener('paste', e => { if (S.tab !== 'support' || st().tab !== 'report') return; const f = [...(e.clipboardData?.files || [])].find(x => /^image\//.test(x.type)); if (!f) return; e.preventDefault(); su43file(f); });
document.addEventListener('dragover', e => { if (S.tab === 'support' && document.getElementById('rf43') && [...(e.dataTransfer?.types || [])].includes('Files')){ e.preventDefault(); document.getElementById('rf43').classList.add('dz43'); } });
document.addEventListener('dragleave', e => { if (!e.relatedTarget) document.getElementById('rf43')?.classList.remove('dz43'); });
document.addEventListener('drop', e => { const f = document.getElementById('rf43'); if (S.tab !== 'support' || !f) return; f.classList.remove('dz43'); const x = [...(e.dataTransfer?.files || [])].find(y => /^image\//.test(y.type)); if (x){ e.preventDefault(); su43file(x); } });

// ---------- wiring: a tab name, a side bar item above Settings, a row in More on the phone ----------
window.tabName = (function(o){ return function(){ return !S.searching && S.tab === 'support' ? 'Support' : o(); }; })(window.tabName);
window.go = (function(o){ return function(t, ...a){ if (t === 'support' && S.tab !== 'support') S.sup43from = S.tab; return o.call(this, t, ...a); }; })(window.go);
window.sideHTML = (function(o){ return function(...a){ const h = o.apply(this, a); const on = S.tab === 'support' && !S.searching;
  const item = `<button class="si2${on ? ' on' : ''}" onclick="sideGo('support')" title="Support"${on ? ' aria-current="page"' : ''}>${ic2('help', 20)}<span class="sl">Support</span></button>`;
  return h.replace('<div class="sf2">', '<div class="sf2">' + item); }; })(window.sideHTML);
window.tbMore2 = (function(o){ return function(...a){ const r = o.apply(this, a); const g = document.querySelector('#sheet .g2');
  if (g && !g.querySelector('.su43r')) g.insertAdjacentHTML('beforeend', `<div class="su43r">${row2(NAVI.support[0], 'help', 'Support', 'Report a problem, how to, what\'s new', chev2(), "closeOv();go('support')")}</div>`); return r; }; })(window.tbMore2);
})();
