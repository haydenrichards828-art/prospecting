// ---------- Support (6 Dec) ----------
// One tab for help: report a problem (with a screenshot) straight to Hayden, short how to guides for each screen,
// what's new in plain words, and quick fixes plus keyboard shortcuts. Reports go to the support function, which saves
// them and, once LINEAR_API_KEY is set in Supabase, also files them in Linear (HAY team) without an Area label.
// What's new: add a line at the top of NEWS43 whenever something people will notice changes.
(function(){
const SUPPORT43 = API.replace(/\/api$/, '/support');
P2.image = 'M3 5h18v14H3zM21 15l-5-5L5 19M10 9.5a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0';
P2.help = 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3M12 17h.01';
NAVI.support = ['#0891b2', 'help'];

// ---------- what's new, newest first (Sydney dates) ----------
// What's new (9 Dec), laid out like Linear's changelog: one long timeline, newest first, one entry per week. The date
// sits on the left beside a thin line; the entry has a title, a short intro, a section per feature (title, words,
// screenshots) and the smaller changes folded away at the bottom, each tagged with the part of the app it touches.
// Every feature section must have at least one screenshot (Hayden, 9 Dec). A scheduled task adds or updates the week's entry every Sunday evening. Screenshots: media/news/<name>.webp, demo only.
// Shape: { date, title, intro, items: [{ title, text, img }], small: [[area, text, 'fix' for a fix, else an improvement]] }. Areas: see AREA43.
const AREA43 = { Calls: '#3b82f6', 'Card drops': '#f59e0b', Leads: '#22c55e', Pipeline: '#22c55e', Messages: '#a855f7', Search: '#06b6d4', Support: '#06b6d4', Data: '#94a3b8', Everywhere: '#94a3b8' };
const NEWS43 = [
  { date: '7 to 13 Dec 2026', title: 'Card drops around any home', intro: 'You can now plan a card drop around a single home, and filter properties the way buyers describe what they want.', items: [
    { title: 'Plan a walk around a home', text: 'Plan a walk now has Around a home. Pick a recent sale, an open home, or type any address, then slide to choose how far around it to go. Prospect counts the letterboxes and plans the walk, nearest streets first. Handy right after a sale or before an open home.', img: ['walk-home', 'walk-radius'] },
    { title: 'See how big a suburb walk is', text: 'When you pick a suburb to walk, each one shows how many streets and letterboxes it covers, so you can pick one that fits the time you have.', img: ['walk-suburb'] },
    { title: 'Filter properties', text: 'Properties has a Filters button. Narrow the list by type, price, land size, beds, baths, cars, features like a pool or views, or any word such as a street or an agent. Useful when a buyer tells you exactly what they want.', img: ['filters'] },
    { title: 'Leads tell you what to do next', text: 'Each lead shows the next step and your last note, with a call button right there, so you can work down the list without opening each one.', img: ['leads'] }],
    small: [
      ['Data', 'Sales from the last four weeks were missing and are now in, so call lists and card drops know about every recent sale.', 'fix'],
      ['Calls', 'The first call tip and the Undo on Skip are gone from the call screen.']] },
  { date: '30 Nov to 6 Dec 2026', title: 'Support and handovers', intro: 'Support and handovers arrived, and the call screen was rebuilt around the person and the home.', items: [
    { title: 'Hand a lead to another team', text: 'Pass a lead to another team from its ⋯ menu. It lands in their queue in Messages with the brief, a note and any files, and you are told when someone takes it.', img: ['handover'] },
    { title: 'A Support tab', text: 'Report a problem with a screenshot and it comes straight to Hayden. There are also how to guides, this changelog and quick fixes.', img: ['support'] },
    { title: 'The call screen, rebuilt', text: 'The person is on the left and the home on the right, with beds, baths and cars under the photo and iD4me beside the number.', img: ['call-screen'] },
    { title: 'See everyone\'s last result', text: 'The Calls list shows each person\'s last result, or New, so you can see where you are before you start calling.', img: ['calls-list'] },
    { title: 'Appraisals and listings sorted by when', text: 'Appraisals and Listings are grouped into Overdue, Today and Next 7 days, with a red dot on anything overdue.', img: ['appraisals'] }],
    small: [
      ['Calls', 'iD4me stays logged in, and a number you copy there fills itself in when you come back.'],
      ['Leads', 'Leads called today get a green Called tag with the time.'],
      ['Search', 'Search answers as you type and shows each home once, exact match first.'],
      ['Leads', 'You can delete a note on a lead.'],
      ['Pipeline', 'Someone who bought shows as a lead again if they come back.'],
      ['Everywhere', 'Prospect updates itself a few seconds after opening, so you never need a hard refresh.']] }];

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
  ['Wrong number or person', 'calls', [
    'Tap their name on the call screen to change or clear a wrong number.',
    'iD4me copies the address and opens iD4me in the same tab each time. Copy the number there and it fills itself in when you come back.',
    'If iD4me ever shows a holding page, close that tab and tap iD4me again.']],
  ['Pipeline', 'pipeline', [
    'They all live under Pipeline. Overdue people are at the top with a red dot.',
    'Tap a row to open the lead panel. The phone button rings them.',
    'The ⋯ menu has the rarer things: Status, Next step, Edit, What they want to buy, Send info, Refer and Hand over to another team.']],
  ['Hand over a lead', 'messages', [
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
    'Tap Plan a walk, then pick Around a home (a sale, an open home or any address) or A suburb. Prospect plans the walk for you.',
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
// quick fixes (9 Dec, HAY-63): one short line each, and an icon and colour per problem so they tell apart at a glance
P2.refresh = 'M21 12a9 9 0 1 1-2.64-6.36M21 3v6h-6';
P2.wifi = 'M5 12.5a10 10 0 0 1 14 0M8.5 16a5 5 0 0 1 7 0M2 9a15 15 0 0 1 20 0M12 20h.01';
const FIX43 = [
  ['Looks old after an update', 'Close Prospect and open it again. On a computer press Cmd Shift R, or Ctrl Shift R on Windows.', 'refresh', '#2563eb'],
  ['iD4me shows a holding page', 'Close that tab, then tap iD4me again in Prospect.', 'ext', '#dc2626'],
  ['Messages is empty or shows examples', 'Tap Carry on in the blue box at the top of Messages.', 'msg', '#0891b2'],
  ['Can\'t reach the server', 'Check your signal, then tap Try again. Nothing is lost.', 'wifi', '#d97706'],
  ['Something is stuck on screen', 'Press Escape, or tap the X on the pop up.', 'x', '#94a3b8']];
const KEYS43 = [['1 to 5', 'Log the result'], ['C', 'Ring the number'], ['N', 'Type a note'], ['S', 'Skip'], ['M', 'More'],
  ['T', 'Send a text'], ['A', 'Copy the address'], ['Enter', 'Start calling'], ['Esc', 'Close a pop up']];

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
/* Support, 7 Dec (2): calm like Settings. Dark tiles with coloured icons, small text, one blue main button, narrower page */
#main .su43{height:100%;min-height:0;display:flex;flex-direction:column;gap:12px;max-width:1100px}
#main .su43 button{min-height:0;font:inherit}
.su43 .vh43{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
.su43 .ti43{flex:none;width:32px;height:32px;display:flex;align-items:center;justify-content:center;background:var(--base,#14181e);color:color-mix(in srgb,var(--c,#2563eb) 70%,#fff);border-radius:2px}
.su43 .ti43.s{width:26px;height:26px}.su43 .ti43.l{width:32px;height:32px}.su43 .ti43.l svg{width:18px;height:18px}
/* tabs: a small switch, not a banner */
.su43 .tb43{flex:none;display:inline-flex;align-self:flex-start;gap:2px}
.su43 .tb43 button{height:36px;display:flex;align-items:center;gap:8px;padding:0 14px;border:0;border-radius:0!important;background:var(--btn,#2c333e);color:var(--t2);font-size:14px;font-weight:600;cursor:pointer;white-space:nowrap}
.su43 .tb43 button:hover{color:var(--t1)}
.su43 .tb43 button.on{background:#1e3a5f;color:#fff}
.su43 .tb43 .ti43{width:auto;height:auto;background:none!important;color:inherit}.su43 .tb43 .ti43 svg{width:15px;height:15px}
#main .su43 .tb43 button:first-child{border-radius:2px 0 0 2px!important}#main .su43 .tb43 button:last-child{border-radius:0 2px 2px 0!important}
.su43 .bd43{flex:1;min-height:0;overflow-y:auto}
/* search */
.su43 .sr43{flex:none;display:flex;align-items:center;gap:8px;height:40px;padding:0 12px;background:var(--sub,#1e232b);color:var(--t3);cursor:text}
.su43 .sr43 input{flex:1;min-width:0;height:38px;border:0;background:none;color:var(--t1);font:inherit;font-size:14px;outline:none;padding:0}
.su43 .sr43:focus-within{box-shadow:inset 0 0 0 2px #93c0ff}
.su43 .sr43 input:focus,.su43 .sr43 input:focus-visible{outline:none!important;box-shadow:none!important;border-radius:0}
/* how to */
.su43 .hw43{height:100%;min-height:0;display:grid;grid-template-columns:minmax(240px,320px) minmax(0,1fr);gap:12px}
.su43 .gc43{min-height:0;display:flex;flex-direction:column;gap:8px}
.su43 .gl43{flex:1;min-height:0;overflow-y:auto;display:flex;flex-direction:column;gap:0;border-top:1px solid var(--line2,#232831)}
.su43 .gr43{flex:none;width:100%;display:flex;align-items:center;gap:12px;min-height:50px;padding:8px 12px;border:0;border-radius:0!important;background:none;border-bottom:1px solid var(--line2,#232831);color:var(--t1);text-align:left;cursor:pointer}
.su43 .gr43:hover,.su43 .gr43.on{background:var(--sub,#1e232b)}.su43 .gr43.on b{color:#fff}
.su43 .gr43 .t{flex:1;min-width:0;display:flex;flex-direction:column}
.su43 .gr43 b{font-size:14px;line-height:19px;font-weight:600}.su43 .gr43 small{font-size:12px;line-height:16px;color:var(--t3)}
.su43 .gr43>svg:last-child{flex:none;width:16px;height:16px;color:var(--t3);transition:transform .15s}
.su43 .gd43{min-height:0;overflow-y:auto;display:flex;flex-direction:column;gap:0;padding-left:20px;border-left:1px solid var(--line2,#232831)}
.su43 .gh43{flex:none;display:flex;align-items:center;gap:12px;padding:4px 0 10px}
#main .su43 .gh43 h2{margin:0;font-size:17px;line-height:24px;font-weight:700}
.su43 .sp43s{flex:none;display:flex;align-items:flex-start;gap:12px;padding:12px 4px;background:none;border-bottom:1px solid var(--line2,#232831);font-size:14px;line-height:21px;color:var(--t1)}
.su43 .sp43s .n{flex:none;width:22px;height:22px;display:flex;align-items:center;justify-content:center;background:var(--base,#14181e);color:color-mix(in srgb,var(--c) 70%,#fff);font-size:12px;font-weight:700;border-radius:2px}
.su43 .gd43 .fl{display:none}
.su43 .vd43{display:block;width:100%;max-width:720px;aspect-ratio:1024/640;margin:0 0 8px;background:#000;border-radius:2px}
.su43 .st43b{flex:none;display:flex;align-items:center;gap:10px;width:100%;height:44px;margin-top:10px;padding:0 4px;border:0;border-radius:0!important;background:none;color:var(--t2);font-size:14px;font-weight:600;text-align:left;cursor:pointer}
.su43 .st43b:hover{color:var(--t1)}
.su43 .no43{padding:16px 14px;background:none;border-bottom:1px solid var(--line2,#232831);font-size:14px;font-weight:600;color:var(--t2)}
.su43 .ex43{display:flex;flex-direction:column;gap:0;padding-left:16px}
.su43 .ex43 .sp43s{padding:10px 12px}
/* report */
.su43 .rp43{display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,1fr);gap:12px;align-items:start}
.su43 .fm43,.su43 .rl43{display:flex;flex-direction:column;gap:8px}
.su43 .sg43{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:2px}
.su43 .sg43 button{height:52px;display:flex;align-items:center;justify-content:flex-start;gap:10px;padding:0 10px;border:0;border-left:3px solid transparent;border-radius:0!important;background:var(--sub,#1e232b);color:var(--t2);font-size:14px;font-weight:700;cursor:pointer;white-space:nowrap}
.su43 .sg43 .k{flex:none;width:32px;height:32px;display:flex;align-items:center;justify-content:center;background:var(--base,#14181e);color:var(--k);border-radius:2px}
.su43 .sg43 button svg{width:18px;height:18px}.su43 .sg43 button:hover{color:var(--t1)}
.su43 .sg43 button.on{background:#1e3a5f;color:#fff;border-left-color:var(--k)}.su43 .sg43 button.on .k{background:var(--k);color:#fff}
.su43 .fd43{width:100%;box-sizing:border-box;border:0;border-left:2px solid #2563eb;background:var(--sub,#1e232b);color:var(--t1);font:inherit;font-size:14px;outline:none}
.su43 select.fd43{height:40px;padding:0 12px;border-radius:0;border-left:0}
.su43 textarea.fd43{min-height:150px;padding:12px;resize:none;line-height:21px;display:block}
.su43 .fd43:focus{box-shadow:inset 0 0 0 2px #93c0ff}
.su43 .im43{display:flex;align-items:stretch;gap:2px;background:var(--sub,#1e232b)}
.su43 .im43 img{flex:1;min-width:0;max-height:160px;object-fit:contain;object-position:left;background:#000}
.su43 .im43 button{width:44px;border:0;background:var(--btn);color:#fca5a5;cursor:pointer;display:flex;align-items:center;justify-content:center}
.su43 .ac43{display:grid;grid-template-columns:1fr 1fr;gap:2px}
.su43 .ac43 button{height:40px;display:flex;align-items:center;justify-content:center;gap:8px;border:0;border-radius:0!important;font-size:14px;font-weight:600;cursor:pointer}
.su43 .ac43 .g{background:var(--btn);color:var(--t1)}.su43 .ac43 .g:hover{background:#343b47}
.su43 .ac43 .p{background:#2563eb;color:#fff}.su43 .ac43 .p:hover{background:#3b75f0}.su43 .ac43 .p.ok{background:#16a34a}
.su43 .dz43 textarea.fd43{box-shadow:inset 0 0 0 2px #93c0ff}
/* HAY-50 (7 Dec): the board fills the page. No 60px band at the bottom, thin even sides, no width cap, the video grows with the space */
@media (min-width:900px){#main.old.sup43{padding:12px 16px 0;overflow:hidden}.su43 .bd43{padding-bottom:12px}}
#main .su43{max-width:none}
.su43 .gd43{padding-left:16px}
.su43 .sw43{display:flex;flex-direction:column}
.su43 .vd43{max-width:none;width:min(100%,calc((100dvh - 330px) * 1.6))}
@media (min-width:1500px){.su43 .hw43{grid-template-columns:minmax(280px,360px) minmax(0,1fr)}
 .su43 .gd43{display:grid;grid-template-columns:minmax(0,1fr) minmax(300px,360px);grid-template-rows:auto 1fr;column-gap:16px;align-content:start}
 .su43 .gh43{grid-column:1/-1}.su43 .vd43{width:min(100%,calc((100dvh - 230px) * 1.6));margin:0}.su43 .sw43{min-height:0}.su43 .sw43 .sp43s:first-child{padding-top:4px}}
.su43 .hd43{flex:none;display:flex;align-items:center;gap:10px;padding:0 0 4px}
#main .su43 .hd43 h2{flex:1;margin:0;font-size:13px;line-height:20px;font-weight:600;color:var(--t2)}.su43 .hd43 i{font-style:normal;font-size:13px;font-weight:600;color:var(--t3)}
.su43 .rr43{padding:10px 12px 10px 10px;background:none;border-bottom:1px solid var(--line2,#232831);border-left:2px solid color-mix(in srgb,var(--k) 70%,#1e232b)}
.su43 .rr43 b{display:block;font-size:14px;line-height:20px;font-weight:600}
.su43 .rr43 .m{display:flex;gap:10px;margin-top:2px;font-size:12px;line-height:16px;color:var(--t3)}.su43 .rr43 .m em{font-style:normal;font-weight:600;color:color-mix(in srgb,var(--k) 70%,#fff)}
.su43 .rr43 .y{margin-top:8px;padding:8px 10px;background:var(--base,#14181e);font-size:13px;line-height:19px;color:var(--t1)}
.su43 .rr43 .y b{display:inline;color:#93c0ff;font-size:13px}
/* quick fixes and shortcuts */
/* quick fixes (HAY-63): flat rows like Settings, one column, flush to the tabs; keys under a grey section bar */
.su43 .fx43{display:flex;flex-direction:column}
.su43 .fr43{display:flex;gap:12px;align-items:center;min-height:56px;padding:10px 16px;box-sizing:border-box;border-bottom:1px solid #232831}
.su43 .fr43 b{display:block;font-size:14px;line-height:20px;font-weight:600;color:var(--t1)}.su43 .fr43 p{margin:1px 0 0;font-size:13px;line-height:18px;color:var(--t2)}
.su43 .sb43{padding:8px 16px;background:#1a1f26;border-bottom:1px solid #232831;font-size:12px;line-height:16px;font-weight:600;color:var(--t3)}
.su43 .ks43{display:grid;grid-template-columns:repeat(3,minmax(0,1fr))}
.su43 .kr43{display:flex;align-items:center;gap:12px;min-height:52px;padding:10px 16px;box-sizing:border-box;border-bottom:1px solid #232831;font-size:14px;line-height:20px;color:var(--t1)}
.su43 .kr43 kbd{display:flex;flex:none;width:52px;height:32px;padding:0;box-sizing:border-box;align-items:center;justify-content:center;background:var(--base,#14181e);color:#93c0ff;font:inherit;font-size:13px;font-weight:700;white-space:nowrap;border-radius:2px}
.su43 .sct43{margin-top:12px}
/* what's new */
#main .su43 .nw43{padding:16px 8px 120px}
#main .su43 .nd43{display:grid;grid-template-columns:230px minmax(0,700px);gap:0 40px;align-items:start}
#main .su43 .nl43{align-self:stretch;padding:34px 0 0}
#main .su43 .nl43>span{position:sticky;top:24px}
#main .su43 .nl43 span{display:flex;align-items:center;gap:10px;font-size:13px;color:#8a919c}
#main .su43 .nl43 i{flex:none;width:6px;height:6px;border-radius:50%;background:#4b5260}
#main .su43 .nl43.on i{background:#ef4444}
#main .su43 .nd43{background:linear-gradient(#20252d,#20252d) 2px 0/1px 100% no-repeat}
#main .su43 .nb43{padding:24px 0 96px}
#main .su43 .nb43 h1{margin:0 0 14px;font-size:30px;font-weight:600;line-height:1.2;letter-spacing:-.6px;color:#f7f8f8}
#main .su43 .ni43x{margin:0 0 8px;font-size:16px;line-height:1.7;color:#b4bcd0}
#main .su43 .na43{padding:36px 0 0}
#main .su43 .na43 h2{margin:0 0 12px;font-size:21px;font-weight:600;line-height:1.3;letter-spacing:-.3px;color:#f7f8f8}
#main .su43 .na43 p{margin:0;font-size:16px;line-height:1.7;color:#b4bcd0}
#main .su43 .ns43{display:flex;gap:14px;margin-top:20px;align-items:flex-start}
#main .su43 .ns43 img{flex:0 1 330px;min-width:0;height:auto;border-radius:10px;border:1px solid #2a2f37;box-shadow:0 8px 30px #0006}
#main .su43 .nf43{border-bottom:1px solid #1c2129}
#main .su43 .na43+.nf43{margin-top:40px;border-top:1px solid #1c2129}
#main .su43 .nf43 summary{display:flex;align-items:center;justify-content:space-between;padding:14px 0;font-size:15px;font-weight:600;color:#f7f8f8;cursor:pointer;list-style:none}
#main .su43 .nf43 summary::-webkit-details-marker{display:none}
#main .su43 .nf43 summary svg{color:#8a919c;transition:transform .15s}
#main .su43 .nf43[open] summary svg{transform:rotate(90deg)}
#main .su43 .nf43 ul{margin:0;padding:0 0 18px 18px;font-size:15px;line-height:1.65;color:#b4bcd0}
#main .su43 .nf43 li+li{margin-top:10px}
#main .su43 .nt43{display:inline-flex;align-items:center;gap:6px;margin-right:8px;padding:1px 8px;border:1px solid #2a2f37;border-radius:6px;font-size:12px;font-weight:500;color:#d0d6e0;vertical-align:1px;white-space:nowrap}
#main .su43 .nt43 i{width:6px;height:6px;border-radius:50%;background:var(--c)}
@media (max-width:899px){ #main .su43 .nw43{padding:4px 0 80px} #main .su43 .nd43{grid-template-columns:minmax(0,1fr);background:none}
 #main .su43 .nl43{padding:28px 0 0} #main .su43 .nl43>span{position:static} #main .su43 .nb43{padding:12px 0 48px} #main .su43 .nb43 h1{font-size:26px}
 #main .su43 .ns43 img{flex:1 1 0} }
.su43 .ni43{padding:10px 12px;background:none;border-bottom:1px solid var(--line2,#232831);font-size:14px;line-height:20px;color:var(--t1)}
@media (min-width:900px){.su43 .rp43{height:100%;align-items:stretch}.su43 .fm43{min-height:0}.su43 .fm43 textarea.fd43{flex:none;height:240px!important;min-height:120px}.su43 .rp43>.rl43{min-height:0;overflow-y:auto}}
/* 9 Dec (HAY-64, 2): the report fills the whole page on a computer. Taller kind tiles, the writing box grows to the
   bottom, a screenshot strip to click, paste or drop onto, one full width Send. Reports sit beside it under a grey bar. */
.su43 .dz43b{flex:none;display:flex;align-items:center;gap:12px;height:64px;padding:0 16px;border:0;border-radius:0!important;background:var(--sub,#1e232b);color:var(--t1);text-align:left;cursor:pointer}
.su43 .dz43b:hover{background:#252b34}.su43 .dz43b b{font-size:14px;font-weight:600}.su43 .dz43b small{font-size:13px;color:var(--t3)}
.su43 .dz43 .dz43b{box-shadow:inset 0 0 0 2px #93c0ff}
.su43 .ac43.one{grid-template-columns:1fr}
.su43 .rs43 .hd43{padding:8px 12px;background:#1a1f26;border-bottom:1px solid #232831}
#main .su43 .rs43 .hd43 h2{font-size:12px;line-height:16px;color:var(--t3)}.su43 .rs43 .hd43 i{font-size:12px}
.su43 .rs43{gap:0}.su43 .rs43>.rl43{gap:0}
.su43 .em43{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;padding:40px 16px;text-align:center}
.su43 .em43 b{font-size:14px;font-weight:600;color:var(--t1)}.su43 .em43 small{font-size:13px;color:var(--t3)}
@media (min-width:900px){
 .su43 .rp43{grid-template-columns:minmax(0,3fr) minmax(320px,2fr);gap:16px}
 .su43 .sg43 button{height:64px;padding:0 16px;gap:12px;font-size:15px}.su43 .sg43 .k{width:36px;height:36px}
 .su43 .fm43 textarea.fd43{flex:1 1 auto;height:auto!important;min-height:140px}
 .su43 .im43 img{max-height:220px;background:var(--sub,#1e232b)}
 .su43 .ac43 button{height:48px;font-size:15px}
 .su43 .rp43>.rs43{overflow:hidden}.su43 .rs43>#ls43{flex:1;min-height:0;overflow-y:auto}
 .su43 .em43{flex:1;height:100%;box-sizing:border-box}}
@media (max-width:899px){#main .su43 textarea.fd43{min-height:180px}}
/* 9 Dec (Hayden: "the only thing in Support that doesn't look good"): on a computer the report is a calm compose
   area, not a page filling box. A short heading, the three kinds as a compact segmented control, a writing box of
   a sensible height, a dashed screenshot drop area, then a hint and Send on one row. Reports sit beside it. */
@media (min-width:900px){
 #main .su43 .rp43{display:grid!important;grid-template-columns:minmax(0,780px) minmax(320px,440px)!important;gap:64px!important;height:auto!important;align-items:start!important;padding:12px 4px 40px}
 #main .su43 .fm43{display:flex;flex-direction:column;gap:14px;background:none!important;padding:0!important;border:0!important}
 #main .su43 .rh43 h2{margin:0 0 4px;font-size:22px;font-weight:700;line-height:1.3;color:#f2f4f7}
 #main .su43 .rh43 p{margin:0;font-size:14px;line-height:1.5;color:#8a919c}
 #main .su43 .sg43{display:inline-flex!important;align-self:flex-start;gap:4px!important;padding:4px!important;background:#171b21!important;border:1px solid #232831;border-radius:6px!important;grid-template-columns:none!important}
 #main .su43 .sg43 button{flex:none;height:38px!important;min-height:0!important;padding:0 14px 0 8px!important;gap:8px!important;font-size:14px!important;font-weight:600;background:none!important;border:0!important;border-radius:4px!important;box-shadow:none!important;color:#a3acb9!important}
 #main .su43 .sg43 button .k{width:26px!important;height:26px!important;border-radius:4px!important}
 #main .su43 .sg43 button:hover{background:#ffffff08!important;color:#f2f4f7!important}
 #main .su43 .sg43 button.on{background:color-mix(in srgb,var(--k) 22%,#171b21)!important;color:#fff!important}
 #main .su43 .fm43 textarea.fd43{flex:none!important;height:260px!important;min-height:160px!important;resize:vertical;padding:14px 16px!important;background:#171b21!important;border:1px solid #2a2f37!important;border-radius:6px!important;box-shadow:none!important;font-size:15px!important;line-height:1.6;color:#f2f4f7}
 #main .su43 .fm43 textarea.fd43:focus{border-color:#3b82f6!important;outline:none}
 #main .su43 .dz43b{justify-content:flex-start!important;height:auto!important;padding:14px 16px!important;gap:14px!important;background:none!important;border:1px dashed #3d4552!important;border-radius:6px!important;text-align:left!important}
 #main .su43 .dz43b:hover{background:#ffffff05!important;border-color:#4b5563!important}
 #main .su43 .dz43b>span{display:flex;flex-direction:column;gap:2px}
 #main .su43 .dz43 .dz43b{border-color:#3b82f6!important;box-shadow:none!important;background:#3b82f610!important}
 #main .su43 .im43{border-radius:6px;overflow:hidden;border:1px solid #2a2f37}
 #main .su43 .im43 img{max-height:220px!important}
 #main .su43 .ac43.one{display:flex!important;align-items:center;justify-content:space-between;gap:16px}
 #main .su43 .kh43{font-size:13px;color:#6b7280}
 #main .su43 .ac43 button.p{width:auto!important;height:42px!important;padding:0 22px!important;border-radius:6px!important;font-size:14px!important;font-weight:600}
 #main .su43 .rp43>.rs43{overflow:visible!important;background:none!important;border:0!important}
 #main .su43 .rs43 .hd43{display:flex;align-items:baseline;gap:8px;padding:6px 0 12px!important;background:none!important;border-bottom:1px solid #232831!important}
 #main .su43 .rs43 .hd43 h2{font-size:15px!important;line-height:1.3!important;font-weight:700;color:#f2f4f7!important}
 #main .su43 .rs43 .hd43 i{font-style:normal;font-size:13px!important;color:#8a919c}
 #main .su43 .rs43>#ls43{overflow:visible!important}
 #main .su43 .em43{display:grid!important;grid-template-columns:auto 1fr;column-gap:12px!important;row-gap:2px!important;align-items:center!important;justify-items:start;flex:none!important;height:auto!important;padding:16px 0!important;text-align:left!important}
 #main .su43 .em43>:first-child{grid-row:span 2} }
/* 7 Dec, minimal: one line per guide, plain icons (no tiles), no icon next to the guide title */
.su43 .gr43{min-height:44px!important;padding:6px 10px!important;gap:12px!important}
.su43 .gr43 small{display:none}.su43 .gr43 b{font-weight:500}.su43 .gr43.on b{font-weight:600}
.su43 .gr43 .ti43,.su43 .st43b .ti43{width:20px!important;height:20px!important;background:none!important}
.su43 .gh43 .ti43{display:none}.su43 .gh43{padding-top:0}
@media (prefers-reduced-motion:reduce){.su43 .gr43>svg:last-child{transition:none}}
@media (max-width:899px){
 #main .su43{gap:8px}.su43 .tb43{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));align-self:stretch}
 .su43 .tb43 button{flex-direction:column;justify-content:center;gap:2px;height:48px;padding:0 4px;font-size:12px}
 .su43 .hw43,.su43 .rp43{display:flex;flex-direction:column;gap:8px;height:auto}.su43 .rp43{gap:16px;align-items:stretch}
 .su43 .fr43{padding:10px 4px;align-items:flex-start}
 .su43 .gr43.on>svg:last-child{transform:rotate(90deg)}.su43 .sg43 button{height:48px;font-size:13px;gap:6px;padding:0 6px;justify-content:center}.su43 .sg43 .k{width:28px;height:28px}.su43 textarea.fd43{min-height:120px}
 .su43 .bd43{overflow:visible;flex:none}#main .su43{height:auto}
}
`; document.head.appendChild(s); })();
const st = () => (S.sup43 = S.sup43 || { tab: 'how', kind: 'problem', bad: 'annoying', screen: '', what: '', shot: null, q: '' });
function fromScreen(){ const t = S.sup43from || ''; return ({ calls: 'Calls', leads: 'Leads', drops: 'Card drops', messages: 'Messages', insights: 'Stats', settings: 'Settings' })[t]
  || (t === 'pipeline' ? ({ appraisal: 'Appraisals', listed: 'Listings', sold: 'Sold' })[S.pst] || 'Leads' : ''); }
const ago = iso => { const d = new Date(iso); return d.toLocaleDateString('en-AU', { day: 'numeric', month: 'short', timeZone: 'Australia/Sydney' }) + ', ' + d.toLocaleTimeString('en-AU', { hour: 'numeric', minute: '2-digit', timeZone: 'Australia/Sydney' }).replace(' ', '').toLowerCase(); };

// short screen recordings made in demo mode (made up people), one per guide, same order as HOW43
const GV43 = ['make-calls', 'call-back', 'wrong-number', 'pipeline', 'hand-over', 'messages', 'card-drops', 'find-anyone', 'undo', 'do-not-call'];
const GI43 = ['phone', 'clock', 'warn', 'house', 'users', 'msg', 'drop', 'search', 'back', 'ban'];
const GC43 = ['#2563eb', '#d97706', '#dc2626', '#16a34a', '#7c3aed', '#0891b2', '#db2777', '#4f46e5', '#64748b', '#b91c1c'];
// guides, plus matching quick fixes when searching
function hits43(q){ q = (q || '').toLowerCase().trim();
  const g = HOW43.map(([t, , steps], i) => ({ t, steps, ic: GI43[i] || 'help', c: GC43[i] || '#2563eb', v: GV43[i] })).filter(x => !q || (x.t + ' ' + x.steps.join(' ')).toLowerCase().includes(q));
  const f = q ? FIX43.filter(([t, x]) => (t + ' ' + x).toLowerCase().includes(q)).map(([t, x, ic, c]) => ({ t, steps: [x], ic, c })) : [];
  return g.concat(f); }
const tile = (ic, c, cls = '', n = 18) => `<span class="ti43 ${cls}" style="--c:${c}" aria-hidden="true">${ic2(ic, n)}</span>`;
const TABS43 = [['how', 'help', 'How to', 'How to'], ['report', 'send', 'Report a problem', 'Report'], ['fix', 'warn', 'Quick fixes', 'Fixes'], ['news', 'star', 'What\'s new', 'New']];
const vid43 = x => x.v ? `<video class="vd43" src="media/howto/${x.v}.mp4" controls muted playsinline loop preload="metadata" aria-label="Video: ${esc(x.t)}"></video>` : '';
const steps43 = x => x.steps.map((y, i) => `<div class="sp43s" style="--c:${x.c}"><span class="n">${i + 1}</span><span>${esc(y)}</span></div>`).join('');
const sub43 = x => x.steps.length === 1 ? 'Quick fix' : x.steps.length + ' steps';
const stuck43 = `<button class="st43b" onclick="su43ask()">${tile('send', '#dc2626', 's', 16)}Still stuck? Report it</button>`;
// the list of guides; on a phone the open one shows its steps under it
function list43(s){ const l = hits43(s.q), ph = !desk2(); if (!l.length) return `<div class="no43">No guide for that</div>${stuck43}`;
  const sel = ph ? l.find(x => x.t === s.gt) : (l.find(x => x.t === s.gt) || l[0]);
  return l.map(x => { const on = x === sel; return `<button class="gr43${on ? ' on' : ''}" style="--c:${x.c}" onclick="su43guide(${esc(JSON.stringify(x.t))})"${on ? ' aria-expanded="true"' : ph ? ' aria-expanded="false"' : ''}>${tile(x.ic, x.c)}<span class="t"><b>${esc(x.t)}</b><small>${sub43(x)}</small></span>${ic2('chev', 18)}</button>${ph && on ? `<div class="ex43">${vid43(x)}${steps43(x)}</div>` : ''}`; }).join(''); }
function detail43(s){ const l = hits43(s.q); if (!l.length) return ''; const x = l.find(y => y.t === s.gt) || l[0];
  return `<div class="gh43">${tile(x.ic, x.c, 'l', 26)}<h2>${esc(x.t)}</h2></div>${vid43(x)}<div class="sw43">${steps43(x)}<div class="fl"></div>${stuck43}</div>`; }
function howHTML(s){ const ph = !desk2();
  const search = `<label class="sr43">${ic2('search', 18)}<span class="vh43">Search the guides</span><input id="q43" type="search" placeholder="Search guides" value="${esc(s.q || '')}" oninput="su43find(this.value)" autocomplete="off"></label>`;
  return ph ? `<div class="hw43">${search}<div class="gl43" id="gl43">${list43(s)}</div>${stuck43}</div>`
    : `<div class="hw43"><div class="gc43">${search}<div class="gl43" id="gl43">${list43(s)}</div></div><div class="gd43" id="gd43">${detail43(s)}</div></div>`; }
function reportHTML(s){ if (!s.screen) s.screen = fromScreen();
  // 9 Dec (HAY-64): only Problem, Idea, Question. The screen is filled in from where she came from; no severity row.
  const seg = (key, v, l, ic, k) => `<button class="${s[key] === v ? 'on' : ''}" style="--k:${k}" aria-pressed="${s[key] === v}" onclick="su43set('${key}','${v}')"><span class="k">${ic2(ic, 18)}</span>${l}</button>`;
  const ph = s.kind === 'idea' ? 'Your idea' : s.kind === 'question' ? 'Your question' : 'What went wrong?';
  return `<div class="rp43"><div class="fm43" id="rf43">
    ${desk2() ? `<div class="rh43"><h2>Tell Hayden</h2><p>Something broken, an idea or a question. Replies show on the right.</p></div>` : ''}
    <div class="sg43" role="group" aria-label="What is it">${seg('kind', 'problem', 'Problem', 'warn', '#dc2626')}${seg('kind', 'idea', 'Idea', 'star', '#d97706')}${seg('kind', 'question', 'Question', 'help', '#2563eb')}</div>
    <label class="vh43" for="wh43">${ph}</label><textarea class="fd43" id="wh43" placeholder="${ph}" oninput="S.sup43.what=this.value;su43grow(this)" onkeydown="if((event.ctrlKey||event.metaKey)&&event.key==='Enter'){event.preventDefault();su43send()}">${esc(s.what)}</textarea>
    ${s.shot ? `<div class="im43"><img src="${s.shot}" alt="Your screenshot"><button onclick="S.sup43.shot=null;su43draw()" aria-label="Remove the screenshot" title="Remove">${ic2('x', 18)}</button></div>`
      : desk2() ? `<button class="dz43b" onclick="document.getElementById('fi43').click()">${tile('image', '#0891b2', '', 18)}<span><b>Add a screenshot</b><small>Click, paste or drop a picture here</small></span></button>` : ''}
    <div class="ac43${desk2() ? ' one' : ''}">${desk2() ? '<span class="kh43">Ctrl Enter to send</span>' : `<button class="g" onclick="document.getElementById('fi43').click()">${ic2('plus', 18)}${s.shot ? 'New screenshot' : 'Screenshot'}</button>`}<button class="p" id="sd43" onclick="su43send()">${ic2('send', 18)}Send to Hayden</button></div>
    <input type="file" id="fi43" accept="image/*" hidden onchange="su43file(this.files[0]);this.value=''"></div>
    <div class="rl43 rs43"><div class="hd43"><h2>Your reports</h2><i id="rc43"></i></div><div class="rl43" id="ls43"><div class="ni43">Loading…</div></div></div></div>`; }
function fixHTML(){ return `<div class="fx43">${FIX43.map(([t, x, ic, c]) => `<div class="fr43">${tile(ic, c)}<div><b>${esc(t)}</b><p>${esc(x)}</p></div></div>`).join('')}</div>
  ${desk2() ? `<div class="sct43"><div class="sb43">Call screen keys</div><div class="ks43">${KEYS43.map(([k, w]) => `<div class="kr43"><kbd>${esc(k)}</kbd><span>${esc(w)}</span></div>`).join('')}</div></div>` : ''}`; }
function newsHTML(){
  const shot = n => `<img src="media/news/${esc(n)}.webp" alt="" loading="lazy">`, tag = a => `<span class="nt43" style="--c:${AREA43[a] || '#94a3b8'}"><i></i>${esc(a)}</span>`;
  return `<div class="nw43">${NEWS43.map((w, i) => `<section class="nd43"><div class="nl43${i === 0 ? ' on' : ''}"><span><i></i>${esc(w.date)}</span></div><div class="nb43">
    <h1>${esc(w.title)}</h1><p class="ni43x">${esc(w.intro)}</p>
    ${w.items.map(it => `<article class="na43"><h2>${esc(it.title)}</h2><p>${esc(it.text)}</p>${it.img ? `<div class="ns43">${it.img.map(shot).join('')}</div>` : ''}</article>`).join('')}
    ${[['Improvements', w.small.filter(x => x[2] !== 'fix')], ['Fixes', w.small.filter(x => x[2] === 'fix')]].filter(g => g[1].length).map(([h, xs]) => `<details class="nf43"><summary>${h}${ic2('chev', 14)}</summary><ul>${xs.map(([a, x]) => `<li>${tag(a)}${esc(x)}</li>`).join('')}</ul></details>`).join('')}</div></section>`).join('')}</div>`; }

window.viewSupport = async function(){ const s = st(), m = $('#main'); if (!m) return; if (!TABS43.some(t => t[0] === s.tab)) s.tab = 'how'; const ph = !desk2();
  const body = s.tab === 'report' ? reportHTML(s) : s.tab === 'fix' ? fixHTML() : s.tab === 'news' ? newsHTML() : howHTML(s);
  m.classList.add('sup43'); m.innerHTML = `<div class="su43"><div class="tb43" role="tablist" aria-label="Support">${TABS43.map(([v, ic, l, sh]) => `<button role="tab" aria-selected="${s.tab === v}" class="${s.tab === v ? 'on' : ''}" onclick="su43set('tab','${v}')">${tile(ic, 'transparent', 's', 18)}<span>${ph ? sh : l}</span></button>`).join('')}</div><div class="bd43">${body}</div></div>`;
  try { localStorage.setItem('dp_news43', NEWS43[0].date); } catch {}
  const ta = document.getElementById('wh43'); if (ta) su43grow(ta);
  if (s.tab === 'report') listReports(); };
window.su43grow = ta => { if (desk2()) return; const min = desk2() ? 168 : 132; ta.style.height = 'auto'; ta.style.height = Math.max(min, Math.min(ta.scrollHeight, 420)) + 'px'; };
window.su43guide = t => { const s = st(); s.gt = !desk2() && s.gt === t ? null : t; const l = document.getElementById('gl43'), d = document.getElementById('gd43'), y = l ? l.scrollTop : 0;
  if (l) l.innerHTML = list43(s); if (d){ d.innerHTML = detail43(s); d.scrollTop = 0; } if (l) l.scrollTop = y; };
// search: the list updates in place so typing keeps its place
window.su43find = v => { const s = st(); s.q = v; if (s.tab !== 'how'){ s.tab = 'how'; su43draw(); const i = document.getElementById('q43'); if (i){ i.focus(); i.setSelectionRange(v.length, v.length); } return; }
  const l = hits43(v); if (l.length && !l.some(x => x.t === s.gt) && desk2()) s.gt = l[0].t;
  const g = document.getElementById('gl43'), d = document.getElementById('gd43'); if (g) g.innerHTML = list43(s); if (d) d.innerHTML = detail43(s); };
window.su43ask = () => { const s = st(); s.tab = 'report'; su43draw(); document.getElementById('wh43')?.focus(); };
window.su43draw = () => { if (S.tab === 'support') viewSupport(); };
window.su43set = (k, v) => { const s = st(); s.what = document.getElementById('wh43')?.value ?? s.what; s[k] = v; su43draw(); };
const STAT43 = { fixed: ['Fixed', '#16a34a'], seen: ['Seen', '#d97706'], new: ['Sent', '#2563eb'] };
async function listReports(){ const box = document.getElementById('ls43'); if (!box) return;
  try { const { rows } = await sup('list'); if (!document.getElementById('ls43')) return; const c = document.getElementById('rc43'); if (c) c.textContent = rows.length || '';
    box.innerHTML = rows.length ? rows.map(r => { const [w, k] = STAT43[r.status] || STAT43.new;
      return `<div class="rr43" style="--k:${k}"><b>${esc(r.what)}</b><div class="m"><em>${w}</em><span>${esc(r.screen || (r.kind === 'idea' ? 'Idea' : r.kind === 'question' ? 'Question' : 'Problem'))}</span><span>${ago(r.at)}</span></div>${r.reply ? `<div class="y"><b>Hayden</b> ${esc(r.reply)}</div>` : ''}</div>`; }).join('') : `<div class="em43">${tile('msg', '#2563eb', 'l', 22)}<b>Nothing sent yet</b><small>Replies from Hayden show here</small></div>`; }
  catch (e) { box.innerHTML = `<div class="ni43">${esc(e.message)}</div>`; } }
// a screenshot: shrunk to at most 1600 wide so it sends quickly
window.su43file = f => { if (!f || !/^image\//.test(f.type)) return toast('That is not a picture'); const u = URL.createObjectURL(f), img = new Image();
  img.onload = () => { const k = Math.min(1, 1600 / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(u); const s = st(); s.what = document.getElementById('wh43')?.value ?? s.what; s.shot = c.toDataURL('image/jpeg', 0.8); su43draw(); };
  img.onerror = () => { URL.revokeObjectURL(u); toast('That picture could not be opened'); }; img.src = u; };
window.su43send = async () => { const s = st(); s.what = (document.getElementById('wh43')?.value || '').trim(); s.screen = s.screen || fromScreen();
  if (s.what.length < 3) { document.getElementById('wh43')?.focus(); return toast(s.kind === 'problem' ? 'Write a line about what happened first' : 'Write a line first'); }
  const btn = document.getElementById('sd43'); if (btn){ btn.disabled = true; btn.textContent = 'Sending…'; }
  const ver = Math.max(0, ...[...document.querySelectorAll('script[src],link[href]')].map(e => +(((e.getAttribute('src') || e.getAttribute('href') || '').match(/\?v=(\d+)/) || [])[1] || 0)));
  try { await sup('report', { kind: s.kind, how_bad: null, screen: s.screen, what: s.what, shot: s.shot,
      device: `${desk2() ? 'Computer' : 'Phone'}, ${innerWidth}x${innerHeight}, ${navigator.userAgent.slice(0, 120)}`, app_version: String(ver) });
    S.sup43 = { tab: 'report', kind: 'problem', bad: 'annoying', screen: '', what: '', shot: null, q: s.q }; su43draw();
    const ok = document.getElementById('sd43'); if (ok){ ok.classList.add('ok'); ok.innerHTML = ic2('check', 18) + 'Sent'; setTimeout(() => { if (ok.isConnected){ ok.classList.remove('ok'); ok.innerHTML = ic2('send', 18) + 'Send to Hayden'; } }, 2500); } }
  catch (e) { if (btn){ btn.disabled = false; btn.innerHTML = ic2('send', 18) + 'Send to Hayden'; } toast(e.message + '. Your words are kept, try again.'); } };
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
