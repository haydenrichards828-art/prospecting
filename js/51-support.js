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

// ---------- styles (6 Dec redesign: search header, option cards and a two column panel; Get started and Contact Hayden on the phone) ----------
(function css(){ if (document.getElementById('css43')) return; const s = document.createElement('style'); s.id = 'css43'; s.textContent = `
.su43{height:100%;min-height:0;overflow-y:auto}
.su43 .vh43{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
.su43 .hr43{padding:40px 24px 32px;text-align:center}
.su43 .hr43 h1{margin:0;font-size:28px;line-height:36px;font-weight:700;color:var(--t1)}
.su43 .hr43 p{margin:8px auto 20px;max-width:460px;font-size:15px;line-height:22px;color:var(--t2)}
.su43 .sb43{display:flex;gap:8px;max-width:480px;margin:0 auto}
.su43 .sb43 input,.su43 .q43{flex:1;min-width:0;height:44px;padding:0 14px;border:1px solid var(--line2);border-radius:8px;background:var(--rowbg);color:var(--t1);font:inherit;font-size:16px;box-sizing:border-box}
.su43 .q43{width:100%;margin:0 0 12px}
.su43 .sb43 .b2{height:44px;padding:0 20px;gap:8px}
.su43 .cd43{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:16px;max-width:1080px;margin:0 auto;padding:0 24px}
.su43 .cd43 button{display:flex;flex-direction:column;align-items:flex-start;padding:20px;border:1px solid var(--line2);border-radius:8px;background:var(--panel);color:var(--t1);text-align:left;cursor:pointer;font:inherit}
.su43 .cd43 button:hover{border-color:var(--t3)}.su43 .cd43 button.on{border-color:var(--accT);box-shadow:inset 0 0 0 1px var(--accT)}
.su43 .it43{flex:none;width:40px;height:40px;border-radius:8px;background:color-mix(in srgb,var(--acc) 22%,#151a21);color:var(--accT);display:flex;align-items:center;justify-content:center}
.su43 .cd43 b{margin:16px 0 4px;font-size:16px;line-height:22px;font-weight:600}
.su43 .cd43 span.tx{font-size:14px;line-height:20px;color:var(--t2);flex:1}
.su43 .cd43 u{margin-top:16px;font-size:14px;font-weight:600;color:var(--t1);text-underline-offset:3px}
.su43 .pn43{display:grid;grid-template-columns:260px minmax(0,1fr);gap:48px;max-width:1080px;margin:24px auto 40px;padding:0 24px;box-sizing:border-box}
.su43 .pn43>div{min-width:0}
.su43 .pw43{max-width:1080px;margin:24px auto 40px;padding:0 24px;box-sizing:border-box}
.su43 .pw43>.pn43{margin:0;padding:24px;border:1px solid var(--line2);border-radius:8px;background:var(--panel)}
.su43 h2{margin:0 0 8px;font-size:20px;line-height:28px;font-weight:700}
.su43 .sp43{margin:0 0 16px;font-size:14px;line-height:20px;color:var(--t2)}
.su43 .lk43{display:inline;min-height:0;background:none;border:0;padding:0;color:var(--accT);font:inherit;font-size:14px;font-weight:600;cursor:pointer;text-decoration:underline;text-underline-offset:3px}
.su43 details{border-bottom:1px solid var(--line2)}.su43 details:last-child{border-bottom:0}
.su43 summary{display:flex;align-items:center;gap:14px;min-height:52px;padding:4px 0;font-size:15px;line-height:22px;font-weight:600;cursor:pointer;list-style:none}
.su43 summary::-webkit-details-marker{display:none}
.su43 summary .t{flex:1;min-width:0}
.su43 .pm43{flex:none;width:24px;height:24px;border-radius:999px;border:1px solid var(--line2);color:var(--t2);display:flex;align-items:center;justify-content:center}
.su43 details[open] .pm43{background:var(--acc);border-color:var(--acc);color:#fff}
.su43 details[open] .pm43 .v{display:none}
.su43 details ol,.su43 details ul.st{margin:0 0 16px;padding-left:20px;font-size:14px;line-height:22px;color:var(--t2)}
.su43 details li+li{margin-top:6px}
.su43 .ic43{flex:none;width:40px;height:40px;border-radius:999px;background:color-mix(in srgb,var(--acc) 22%,#151a21);color:var(--accT);display:flex;align-items:center;justify-content:center}
.su43 .lb43{display:block;margin:20px 0 8px;font-size:14px;font-weight:600;color:var(--t1)}
.su43 .ch43{display:flex;flex-wrap:wrap;gap:8px}
.su43 .ch43 button{height:36px;min-height:0;padding:0 14px;border:1px solid var(--line2);background:none;color:var(--t1);font-size:14px;font-weight:600;cursor:pointer}
.su43 .ch43 button.on{background:var(--acc);border-color:var(--acc);color:#fff}
.su43 select,.su43 textarea{width:100%;box-sizing:border-box;border:1px solid var(--line2);border-radius:8px;background:var(--rowbg);color:var(--t1);font:inherit;font-size:16px}
.su43 select{height:44px;padding:0 12px}
.su43 textarea{min-height:120px;padding:12px;resize:vertical;line-height:22px}
.su43 .sh43{display:flex;align-items:center;gap:12px;margin-top:12px;font-size:13px;line-height:18px;color:var(--t2)}
.su43 .sh43 .b2{flex:none}
.su43 .im43{display:flex;align-items:flex-start;gap:12px;margin-top:12px}.su43 .im43 img{max-width:240px;max-height:160px;border-radius:8px;border:1px solid var(--line2)}
.su43 .go43{margin-top:20px}.su43 .go43 .b2{min-width:180px;height:44px}
.su43 .dz43{outline:2px dashed var(--accT);outline-offset:8px;border-radius:8px}
.su43 .rw43{padding:14px 0;border-bottom:1px solid var(--line2)}.su43 .rw43:last-child{border-bottom:0}
.su43 .t43{display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-size:14px}.su43 .t43 small{color:var(--t3);font-size:13px}
.su43 .st43{margin-left:auto;padding:0 8px;border-radius:999px;background:var(--btn);font-size:12px;line-height:22px;font-weight:600;color:var(--t2)}
.su43 .st43.fx43{background:color-mix(in srgb,var(--ap) 20%,#151a21);color:var(--ok)}
.su43 .rw43 p{margin:6px 0 0;font-size:14px;line-height:20px;color:var(--t2)}.su43 .rw43 .rp43{color:var(--t1)}
.su43 .dy43{margin:20px 0 8px;font-size:14px;font-weight:700;color:var(--t1)}.su43 .dy43:first-child{margin-top:0}
.su43 ul.nw{margin:0;padding-left:20px;font-size:14px;line-height:22px;color:var(--t2)}.su43 ul.nw li+li{margin-top:6px}
.su43 .kb43{display:grid;grid-template-columns:auto 1fr;gap:10px 16px;align-items:center;font-size:14px;color:var(--t2)}
.su43 kbd{justify-self:start;padding:0 8px;border:1px solid var(--line2);border-radius:4px;background:var(--rowbg);font:inherit;font-size:13px;line-height:24px;font-weight:600;color:var(--t1)}
/* phone */
.su43 .ph43{padding:16px 16px 32px}
.su43 .sg43{display:flex;gap:4px;padding:4px;border-radius:12px;background:var(--rowbg);margin-bottom:20px}
.su43 .sg43 button{flex:1;height:40px;min-height:0;padding:0 8px;border:0;background:none;color:var(--t2);font-size:15px;font-weight:600;cursor:pointer}
.su43 .sg43 button.on{background:var(--acc);color:#fff}
.su43 .in43{margin:0 8px 16px;text-align:center;font-size:15px;line-height:22px;color:var(--t2)}
.su43 .ph43 summary{min-height:56px;font-size:16px;font-weight:500}
.su43 .ph43 details ol{padding-left:74px}
.su43 .ti43{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:20px 0}
.su43 .ti43 button{display:flex;flex-direction:column;align-items:center;gap:10px;padding:18px 8px;border:1px solid var(--line2);border-radius:8px;background:var(--panel);color:var(--t1);font:inherit;font-size:15px;font-weight:600;cursor:pointer}
.su43 .ft43{text-align:center;font-size:14px;color:var(--t2)}
.su43 .bk43{display:inline-flex;align-items:center;gap:6px;height:40px;min-height:0;margin:0 0 12px -4px;padding:0 8px;border:0;border-radius:8px;background:none;color:var(--t2);font:inherit;font-size:14px;font-weight:600;cursor:pointer}
.su43 .ph43 .go43 .b2{width:100%}
.su43 .ph43 .sh43{flex-direction:column;align-items:stretch;text-align:center}
.su43 .ph43 details[open] summary>svg:last-child{transform:rotate(90deg)}.su43 .ph43 summary>svg:last-child{flex:none;color:var(--t3)}
@media (min-width:900px) and (max-width:1199px){.su43 .hr43{padding:28px 24px 24px}.su43 .cd43{gap:12px}.su43 .cd43 button{padding:16px}.su43 .cd43 b{margin:12px 0 0;font-size:15px}.su43 .cd43 span.tx,.su43 .cd43 u{display:none}.su43 .pn43{grid-template-columns:1fr;gap:20px}}
`; document.head.appendChild(s); })();

const st = () => (S.sup43 = S.sup43 || { tab: 'how', kind: 'problem', bad: 'annoying', screen: '', what: '', shot: null, q: '' });
const SCREENS = ['Calls', 'Leads', 'Appraisals', 'Listings', 'Sold', 'Card drops', 'Messages', 'Stats', 'Settings', 'Something else'];
function fromScreen(){ const t = S.sup43from || ''; return ({ calls: 'Calls', leads: 'Leads', drops: 'Card drops', messages: 'Messages', insights: 'Stats', settings: 'Settings' })[t]
  || (t === 'pipeline' ? ({ appraisal: 'Appraisals', listed: 'Listings', sold: 'Sold' })[S.pst] || 'Leads' : ''); }
const ago = iso => { const d = new Date(iso); return d.toLocaleDateString('en-AU', { day: 'numeric', month: 'short', timeZone: 'Australia/Sydney' }) + ', ' + d.toLocaleTimeString('en-AU', { hour: 'numeric', minute: '2-digit', timeZone: 'Australia/Sydney' }).replace(' ', '').toLowerCase(); };

const GI43 = ['phone', 'clock', 'warn', 'house', 'users', 'msg', 'drop', 'search', 'back', 'ban'];
const pm43 = `<span class="pm43" aria-hidden="true"><svg width="12" height="12" viewBox="0 0 12 12"><path d="M2 6h8" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path class="v" d="M6 2v8" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></span>`;
const CARDS43 = [['how', 'help', 'How to', 'Short steps for calls, the pipeline, Messages and card drops.', 'Read the guides'],
  ['report', 'send', 'Report a problem', 'Something wrong, confusing or missing? It goes straight to Hayden.', 'Tell Hayden'],
  ['fix', 'check', 'Quick fixes', 'The common hiccups and how to sort them yourself.', 'See the fixes'],
  ['news', 'star', 'What\'s new', 'What changed this week, in plain words.', 'See what\'s new']];
// guides, plus matching quick fixes when searching
function hits43(q){ q = (q || '').toLowerCase().trim();
  const g = HOW43.map(([t, , steps], i) => ({ t, steps, ic: GI43[i] || 'help' })).filter(x => !q || (x.t + ' ' + x.steps.join(' ')).toLowerCase().includes(q));
  const f = q ? FIX43.filter(([t, x]) => (t + ' ' + x).toLowerCase().includes(q)).map(([t, x]) => ({ t, steps: [x], ic: 'check' })) : [];
  return g.concat(f); }
function acc43(list, phone, openFirst){ return list.map((x, i) => `<details${openFirst && i === 0 ? ' open' : ''}><summary>${phone ? `<span class="ic43">${ic2(x.ic, 18)}</span>` : ''}<span class="t">${esc(x.t)}</span>${phone ? ic2('chev', 18) : pm43}</summary><ol>${x.steps.map(y => `<li>${esc(y)}</li>`).join('')}</ol></details>`).join(''); }
function howBody(s, phone){ const q = (s.q || '').trim(), l = hits43(q);
  return l.length ? acc43(l, phone, !!q) : `<p class="sp43">No guide for that yet. <button class="lk43" onclick="su43ask()">Ask Hayden</button></p>`; }
function fixBody(phone){ return acc43(FIX43.map(([t, x]) => ({ t, steps: [x], ic: 'check' })), phone)
  + (desk2() ? `<h2 style="margin-top:32px">Keyboard shortcuts on the call screen</h2><p class="sp43">They work when you are not typing in a box.</p><div class="kb43">${KEYS43.map(([k, w]) => `<kbd>${esc(k)}</kbd><span>${esc(w)}</span>`).join('')}</div>` : ''); }
function newsBody(){ return NEWS43.map(([d, items]) => `<div class="dy43">${d}</div><ul class="nw">${items.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`).join(''); }
function formBody(s){ const k = (v, l) => `<button class="${s.kind === v ? 'on' : ''}" aria-pressed="${s.kind === v}" onclick="su43set('kind','${v}')">${l}</button>`;
  const b = (v, l) => `<button class="${s.bad === v ? 'on' : ''}" aria-pressed="${s.bad === v}" onclick="su43set('bad','${v}')">${l}</button>`;
  if (!s.screen) s.screen = fromScreen();
  return `<div id="rf43"><span class="lb43" style="margin-top:0">What is it</span><div class="ch43">${k('problem', 'Something is wrong')}${k('idea', 'An idea')}${k('question', 'A question')}</div>
    ${s.kind === 'problem' ? `<span class="lb43">How bad</span><div class="ch43">${b('stuck', 'I can\'t carry on')}${b('annoying', 'It slows me down')}${b('small', 'Small thing')}</div>` : ''}
    <label class="lb43" for="sc43">Which screen</label><select id="sc43" onchange="S.sup43.screen=this.value"><option value="">Pick one</option>${SCREENS.map(x => `<option${s.screen === x ? ' selected' : ''}>${x}</option>`).join('')}</select>
    <label class="lb43" for="wh43">${s.kind === 'idea' ? 'Your idea' : s.kind === 'question' ? 'Your question' : 'Explain the problem'}</label>
    <textarea id="wh43" oninput="S.sup43.what=this.value" placeholder="${s.kind === 'problem' ? 'What happened, and what you expected' : ''}">${esc(s.what)}</textarea>
    <div class="sh43"><button class="b2" onclick="document.getElementById('fi43').click()">${s.shot ? 'Change the screenshot' : 'Add a screenshot'}</button>
      <span>${desk2() ? 'Or paste one into the box. Cmd Shift 4 on a Mac, Windows Shift S on Windows.' : 'Take a screenshot first, then tap Add a screenshot.'}</span>
      <input type="file" id="fi43" accept="image/*" hidden onchange="su43file(this.files[0]);this.value=''"></div>
    ${s.shot ? `<div class="im43"><img src="${s.shot}" alt="Your screenshot"><button class="b2" onclick="S.sup43.shot=null;su43draw()" aria-label="Remove the screenshot">Remove</button></div>` : ''}
    <div class="go43"><button class="b2 pri" id="sd43" onclick="su43send()">Send to Hayden</button></div>
    <h2 style="margin-top:32px;font-size:16px">Sent before</h2><div id="ls43"><p class="sp43">Loading…</p></div></div>`; }
const INFO43 = { how: ['How to', 'Short steps for the everyday jobs. Open one to see the steps.'], report: ['Tell Hayden', 'Anything wrong, confusing or missing. Add a screenshot if you can. His answer shows under Sent before.'],
  fix: ['Quick fixes', 'Try these first. If it is still wrong, tell Hayden.'], news: ['What\'s new', 'Recent changes, newest first.'] };
function deskHTML(s){ const [h, d] = INFO43[s.tab];
  const body = s.tab === 'report' ? formBody(s) : s.tab === 'fix' ? fixBody(0) : s.tab === 'news' ? newsBody() : `<div id="hw43">${howBody(s, 0)}</div>`;
  return `<div class="hr43"><h1>How can we help?</h1><p>Search the guides, or tell Hayden what's wrong and he'll sort it.</p>
    <form class="sb43" role="search" onsubmit="event.preventDefault();su43find(this.q.value,1)"><label class="vh43" for="q43">Search the guides</label><input id="q43" name="q" type="search" placeholder="For example call back" value="${esc(s.q || '')}" oninput="su43find(this.value)" autocomplete="off"><button class="b2 pri">${ic2('search', 18)}Search</button></form></div>
    <div class="cd43">${CARDS43.map(([v, ic, t, x, l]) => `<button class="${s.tab === v ? 'on' : ''}" onclick="su43set('tab','${v}')"${s.tab === v ? ' aria-current="true"' : ''}><span class="it43">${ic2(ic, 20)}</span><b>${t}</b><span class="tx">${x}</span><u>${l}</u></button>`).join('')}</div>
    <div class="pw43" id="pn43"><div class="pn43"><div><h2>${h}</h2><p class="sp43">${d}</p>${s.tab !== 'report' ? `<p class="sp43">Still stuck? <button class="lk43" onclick="su43ask()">Tell Hayden</button></p>` : ''}</div><div>${body}</div></div></div>`; }
function phoneHTML(s){ const con = s.tab === 'report';
  let body;
  if (con) body = `<p class="in43">Something wrong, confusing or missing? Tell Hayden and he'll sort it. His answer shows under Sent before.</p>${formBody(s)}`;
  else if (s.tab === 'fix' || s.tab === 'news') body = `<button class="bk43" onclick="su43set('tab','how')">${ic2('back', 18)}Get started</button><h2>${INFO43[s.tab][0]}</h2><p class="sp43">${INFO43[s.tab][1]}</p>${s.tab === 'fix' ? fixBody(1) : newsBody()}`;
  else body = `<p class="in43">New to Prospect? These cover the everyday jobs. Tap one to see the steps.</p>
    <label class="vh43" for="q43">Search the guides</label><input id="q43" class="q43" type="search" placeholder="Search the guides" value="${esc(s.q || '')}" oninput="su43find(this.value)" autocomplete="off">
    <div id="hw43">${howBody(s, 1)}</div>
    <div class="ti43"><button onclick="su43set('tab','fix')"><span class="ic43">${ic2('check', 18)}</span>Quick fixes</button><button onclick="su43set('tab','news')"><span class="ic43">${ic2('star', 18)}</span>What's new</button></div>
    <p class="ft43">Still stuck? <button class="lk43" onclick="su43ask()">Contact Hayden</button></p>`;
  return `<div class="ph43"><div class="sg43" role="group" aria-label="Support"><button class="${con ? '' : 'on'}" aria-pressed="${!con}" onclick="su43set('tab','how')">Get started</button><button class="${con ? 'on' : ''}" aria-pressed="${con}" onclick="su43set('tab','report')">Contact Hayden</button></div>${body}</div>`; }

window.viewSupport = async function(){ const s = st(), m = $('#main'); if (!m) return; if (!INFO43[s.tab]) s.tab = 'how';
  m.innerHTML = `<div class="su43">${desk2() ? deskHTML(s) : phoneHTML(s)}</div>`;
  try { localStorage.setItem('dp_news43', NEWS43[0][0]); } catch {}
  if (s.tab === 'report') listReports(); };
// search: the guide list updates in place so typing keeps its place; from another card it switches to the guides
window.su43find = (v, jump) => { const s = st(); s.q = v;
  if (s.tab !== 'how'){ s.tab = 'how'; su43draw(); const i = document.getElementById('q43'); if (i){ i.focus(); i.setSelectionRange(v.length, v.length); } }
  else { const box = document.getElementById('hw43'); if (box) box.innerHTML = howBody(s, !desk2()); }
  if (jump) document.getElementById('pn43')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
window.su43ask = () => { const s = st(); s.tab = 'report'; if (s.kind === 'problem' && !s.what) s.kind = 'question'; su43draw(); (desk2() ? document.getElementById('pn43') : null)?.scrollIntoView({ block: 'start' }); };
window.su43draw = () => { if (S.tab === 'support') viewSupport(); };
window.su43set = (k, v) => { const s = st(); s.what = document.getElementById('wh43')?.value ?? s.what; s[k] = v; su43draw(); };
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
