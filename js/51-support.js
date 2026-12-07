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
  ['7 Dec', [
    'Call screen: no first call tip, Skip has no Undo, and the home side is tidier with one row per sale.',
  ]],
  ['6 Dec', [
    'Call screen: left is the person, right is the home. Beds, baths and cars sit under the photo, result buttons share the phone colours, and phones get iD4me beside the number.',
    'The Calls list shows a coloured tile with each person\'s last result (or New) instead of the empty house box, and the call button is solid green.',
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
.su43 .sb43{display:flex;gap:8px;max-width:480px;margin:0 auto}
.su43 .sb43 input,.su43 .q43{flex:1;min-width:0;height:44px;padding:0 14px;border:1px solid var(--line2);border-radius:8px;background:var(--rowbg);color:var(--t1);font:inherit;font-size:16px;box-sizing:border-box}
.su43 .q43{width:100%;margin:0 0 12px}
.su43 .sb43 .b2{height:44px;padding:0 20px;gap:8px}
.su43 .it43{flex:none;width:40px;height:40px;border-radius:8px;background:color-mix(in srgb,var(--acc) 22%,#151a21);color:var(--accT);display:flex;align-items:center;justify-content:center}#main .su43 h2{margin:0 0 8px;font-size:20px;line-height:28px;font-weight:700}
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
.su43 kbd{display:inline-block;justify-self:start;padding:0 8px;border:1px solid var(--line2);border-radius:4px;background:var(--rowbg);font:inherit;font-size:13px;line-height:24px;font-weight:600;color:var(--t1)}
/* phone */
.su43 .ph43{padding:16px 16px 32px}
.su43 .sg43{display:flex;gap:4px;padding:4px;border-radius:12px;background:var(--rowbg);margin-bottom:20px}
.su43 .sg43 button{flex:1;height:40px;min-height:0;padding:0 8px;border:0;background:none;color:var(--t2);font-size:15px;font-weight:600;cursor:pointer}
.su43 .sg43 button.on{background:var(--acc);color:#fff}
.su43 .in43{margin:0 8px 16px;text-align:center;font-size:15px;line-height:22px;color:var(--t2)}
.su43 .ph43 summary{min-height:56px;font-size:16px;font-weight:500}
.su43 .ph43 details ol{padding-left:74px}
.su43 .ft43{text-align:center;font-size:14px;color:var(--t2)}
.su43 .bk43{display:inline-flex;align-items:center;gap:6px;height:40px;min-height:0;margin:0 0 12px -4px;padding:0 8px;border:0;border-radius:8px;background:none;color:var(--t2);font:inherit;font-size:14px;font-weight:600;cursor:pointer}
.su43 .ph43 .go43 .b2{width:100%}
.su43 .ph43 .sh43{flex-direction:column;align-items:stretch;text-align:center}
.su43 .ph43 details[open] summary>svg:last-child{transform:rotate(90deg)}.su43 .ph43 summary>svg:last-child{flex:none;color:var(--t3)}

/* 7 Dec tidy: one compact tab row instead of four big cards, equal width option buttons, Screenshot and Send on one line */
.su43 .sb43 input{height:40px}.su43 .sb43 .b2{height:40px;min-height:0;padding:0 16px;gap:8px}
#main .su43 .sb43h{margin:24px 0 4px;font-size:16px;line-height:22px}
.su43 .lb43{margin:16px 0 8px}
.su43 .fr43{display:grid;grid-template-columns:1fr;gap:0 16px}.su43 .fr43 .lb43{margin-top:16px}.su43 .fr43>div:first-child .lb43{margin-top:0}
.su43 .sgm43{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
.su43 .sgm43 button{height:40px;min-height:0;padding:0 8px;border:1px solid var(--line2);background:none;color:var(--t1);font-size:14px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.su43 .sgm43 button:hover{border-color:var(--t3)}
.su43 .sgm43 button.on{background:var(--acc);border-color:var(--acc);color:#fff}
.su43 textarea{min-height:104px}
.su43 .hn43{margin:8px 0 0;font-size:13px;line-height:18px;color:var(--t3)}
.su43 .ac43{display:flex;justify-content:flex-end;gap:8px;margin-top:16px}
.su43 .ac43 .b2{height:44px;min-height:0;padding:0 16px;gap:8px;display:inline-flex;align-items:center;justify-content:center}
#main .su43 .mh43{margin:24px 0 4px;font-size:14px;line-height:20px;color:var(--t2);font-weight:600}
.su43 .mr43{width:100%;display:flex;align-items:center;gap:14px;min-height:56px;padding:4px 0;border:0;border-bottom:1px solid var(--line2);background:none;color:var(--t1);font:inherit;font-size:16px;font-weight:500;text-align:left;cursor:pointer}
.su43 .mr43:last-of-type{border-bottom:0}.su43 .mr43 .t{flex:1}.su43 .mr43>svg:last-child{color:var(--t3)}
.su43 .ph43 .sg43{margin-bottom:16px}
.su43 .ph43 .ac43{display:grid;grid-template-columns:1fr 1.6fr}

/* 7 Dec computer layout: fills the screen like an app */
.su43 .dk43{height:100%;min-height:0;display:flex;flex-direction:column}
.su43 .tp43{flex:none;display:flex;align-items:center;gap:32px;padding:20px 24px;border-bottom:1px solid var(--line2);background:linear-gradient(90deg,color-mix(in srgb,var(--acc) 14%,var(--panel)),var(--panel) 60%)}
.su43 .tp43>div{flex:1;min-width:0}.su43 .tp43 h1{margin:0;font-size:24px;line-height:32px;font-weight:700}.su43 .tp43 p{margin:4px 0 0;font-size:14px;line-height:20px;color:var(--t2)}
.su43 .tp43 .sb43{flex:0 1 520px;margin:0}
.su43 .gr43{flex:1;min-height:0;display:grid;grid-template-columns:260px minmax(0,1fr) 340px}
.su43 .nv43,.su43 .mn43,.su43 .rr43{min-height:0;overflow-y:auto}
.su43 .nv43{display:flex;flex-direction:column;gap:4px;padding:16px 12px;border-right:1px solid var(--line2)}
.su43 .nv43>button{flex:none;display:flex;align-items:center;gap:12px;min-height:56px;padding:8px 12px;border:0;background:none;color:var(--t1);font:inherit;text-align:left;cursor:pointer}
.su43 .nv43>button:hover{background:var(--sub)}.su43 .nv43>button.on{background:var(--btn)}
.su43 .nv43 .t,.su43 .gl43 .t{flex:1;min-width:0;display:flex;flex-direction:column}
.su43 .nv43 b,.su43 .gl43 b{font-size:14px;line-height:20px;font-weight:600}.su43 .nv43 small,.su43 .gl43 small{font-size:12px;line-height:18px;color:var(--t3)}
.su43 .nv43 .it43{width:36px;height:36px}
.su43 .cc43{margin-top:auto;padding:16px;border-radius:8px;border:1px solid var(--line2);background:var(--panel)}
.su43 .cc43 b{display:block;font-size:14px;line-height:20px}.su43 .cc43 p{margin:4px 0 12px;font-size:13px;line-height:18px;color:var(--t2)}
.su43 .cc43 .b2{width:100%;height:40px;min-height:0;gap:8px;display:flex;align-items:center;justify-content:center}
.su43 .mn43{padding:20px 24px 24px;display:flex;flex-direction:column}
.su43 .mh43d{flex:none;margin-bottom:16px}#main .su43 .mh43d h2{margin:0}.su43 .mh43d .sp43{margin:4px 0 0}
.su43 .fill43{flex:1;min-height:0;display:flex;flex-direction:column}
.su43 .md43{flex:1;min-height:0;display:grid;grid-template-columns:minmax(220px,280px) minmax(0,1fr);border:1px solid var(--line2);border-radius:8px;background:var(--panel);overflow:hidden}
.su43 .gl43{min-height:0;overflow-y:auto;padding:8px;border-right:1px solid var(--line2);display:flex;flex-direction:column;gap:2px}
.su43 .gl43 button{flex:none;display:flex;align-items:center;gap:12px;min-height:56px;padding:8px 10px;border:0;background:none;color:var(--t1);font:inherit;text-align:left;cursor:pointer}
.su43 .gl43 button:hover{background:var(--sub)}.su43 .gl43 button.on{background:var(--btn)}
.su43 .gl43 .ic43{width:32px;height:32px}
.su43 .gd43{min-height:0;overflow-y:auto;padding:24px 28px;display:flex;flex-direction:column}
.su43 .gh43{display:flex;align-items:center;gap:16px;margin-bottom:20px}#main .su43 .gh43 h2{margin:0}.su43 .gh43 .sp43{margin:2px 0 0}
.su43 .it43.lg{width:52px;height:52px;border-radius:12px}
.su43 .sl43{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:8px}
.su43 .sl43 li{display:flex;align-items:flex-start;gap:14px;padding:14px 16px;border-radius:8px;background:var(--rowbg);font-size:15px;line-height:22px;color:var(--t1)}
.su43 .n43{flex:none;width:24px;height:24px;border-radius:999px;background:var(--acc);color:#fff;font-size:13px;line-height:24px;font-weight:700;text-align:center}
.su43 .gf43{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:auto;padding-top:20px;font-size:14px;color:var(--t2)}
.su43 .gf43 .b2{height:40px;min-height:0;gap:8px;display:inline-flex;align-items:center}
.su43 .em43{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:40px;border:1px dashed var(--line2);border-radius:8px}#main .su43 .em43 h2{margin:16px 0 4px}
.su43 .rg43{display:grid;grid-template-columns:minmax(0,1fr) minmax(280px,340px);gap:16px;align-items:start}.su43 .sv43{max-height:100%;overflow-y:auto}
.su43 .fm43{padding:24px;border:1px solid var(--line2);border-radius:8px;background:var(--panel);max-width:860px}
.su43 .fg43{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
.su43 .fc43{display:flex;gap:14px;padding:16px;border:1px solid var(--line2);border-radius:8px;background:var(--panel)}
.su43 .fc43 b{display:block;font-size:15px;line-height:22px}.su43 .fc43 p{margin:4px 0 0;font-size:14px;line-height:20px;color:var(--t2)}
.su43 .kc43{margin-top:16px;padding:20px;border:1px solid var(--line2);border-radius:8px;background:var(--panel)}#main .su43 .kc43 h2{font-size:16px;margin:0}.su43 .kc43 .sp43{margin:4px 0 16px}
.su43 .kc43 .kb43{grid-template-columns:auto 1fr auto 1fr}
.su43 .tl43{display:flex;flex-direction:column}
.su43 .tn43{display:flex;gap:16px;position:relative;padding-bottom:16px}
.su43 .tn43::before{content:"";position:absolute;left:5px;top:16px;bottom:0;width:2px;background:var(--line2)}.su43 .tn43:last-child::before{display:none}
.su43 .dt43{flex:none;width:12px;height:12px;margin-top:16px;border-radius:999px;background:var(--line2)}.su43 .dt43.on{background:var(--acc)}
.su43 .tc43{flex:1;padding:14px 18px;border:1px solid var(--line2);border-radius:8px;background:var(--panel)}
.su43 .tc43 b{display:flex;align-items:center;gap:8px;margin-bottom:8px;font-size:15px}.su43 .tc43 i{font-style:normal;padding:0 8px;border-radius:999px;background:color-mix(in srgb,var(--acc) 22%,#151a21);color:var(--accT);font-size:12px;line-height:20px}
.su43 .rr43{padding:16px;border-left:1px solid var(--line2);display:flex;flex-direction:column;gap:16px}
.su43 .rc43{padding:16px;border:1px solid var(--line2);border-radius:8px;background:var(--panel)}#main .su43 .rc43 h2{font-size:16px;line-height:22px;margin:0 0 8px}
.su43 .rr43 .rw43{padding:10px 0}.su43 .rr43 .rw43 p{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
@media (min-width:900px) and (max-width:1499px){.su43 .gr43{grid-template-columns:240px minmax(0,1fr)}}
@media (min-width:900px) and (max-width:1279px){.su43 .gr43{grid-template-columns:220px minmax(0,1fr)}.su43 .fg43{grid-template-columns:1fr}.su43 .kc43 .kb43{grid-template-columns:auto 1fr}.su43 .tp43 p{display:none}}
@media (min-width:900px) and (max-width:1100px){.su43 .md43{grid-template-columns:200px minmax(0,1fr)}.su43 .nv43 small{display:none}}
`; document.head.appendChild(s); })();

const st = () => (S.sup43 = S.sup43 || { tab: 'how', kind: 'problem', bad: 'annoying', screen: '', what: '', shot: null, q: '' });
const SCREENS = ['Calls', 'Leads', 'Appraisals', 'Listings', 'Sold', 'Card drops', 'Messages', 'Stats', 'Settings', 'Something else'];
function fromScreen(){ const t = S.sup43from || ''; return ({ calls: 'Calls', leads: 'Leads', drops: 'Card drops', messages: 'Messages', insights: 'Stats', settings: 'Settings' })[t]
  || (t === 'pipeline' ? ({ appraisal: 'Appraisals', listed: 'Listings', sold: 'Sold' })[S.pst] || 'Leads' : ''); }
const ago = iso => { const d = new Date(iso); return d.toLocaleDateString('en-AU', { day: 'numeric', month: 'short', timeZone: 'Australia/Sydney' }) + ', ' + d.toLocaleTimeString('en-AU', { hour: 'numeric', minute: '2-digit', timeZone: 'Australia/Sydney' }).replace(' ', '').toLowerCase(); };

const GI43 = ['phone', 'clock', 'warn', 'house', 'users', 'msg', 'drop', 'search', 'back', 'ban'];
const pm43 = `<span class="pm43" aria-hidden="true"><svg width="12" height="12" viewBox="0 0 12 12"><path d="M2 6h8" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path class="v" d="M6 2v8" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></span>`;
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
function formBody(s, side){ const opt = (key, v, l) => `<button class="${s[key] === v ? 'on' : ''}" aria-pressed="${s[key] === v}" onclick="su43set('${key}','${v}')">${l}</button>`;
  if (!s.screen) s.screen = fromScreen(); const ph = !desk2();
  const sent = `<h2 class="sb43h">Sent before</h2><div id="ls43"><p class="sp43">Loading…</p></div>`;
  return `<div id="rf43"><div class="fr43"><div><span class="lb43">What is it</span><div class="sgm43" role="group" aria-label="What is it">${opt('kind', 'problem', 'Problem')}${opt('kind', 'idea', 'Idea')}${opt('kind', 'question', 'Question')}</div></div>
    ${s.kind === 'problem' ? `<div><span class="lb43">How bad</span><div class="sgm43" role="group" aria-label="How bad">${opt('bad', 'stuck', 'Blocking me')}${opt('bad', 'annoying', 'Slows me down')}${opt('bad', 'small', 'Small thing')}</div></div>` : ''}</div>
    <label class="lb43" for="sc43">Which screen</label><select id="sc43" onchange="S.sup43.screen=this.value"><option value="">Pick one</option>${SCREENS.map(x => `<option${s.screen === x ? ' selected' : ''}>${x}</option>`).join('')}</select>
    <label class="lb43" for="wh43">${s.kind === 'idea' ? 'Your idea' : s.kind === 'question' ? 'Your question' : 'Explain the problem'}</label>
    <textarea id="wh43" oninput="S.sup43.what=this.value" placeholder="${s.kind === 'problem' ? 'What happened, and what you expected' : ''}">${esc(s.what)}</textarea>
    <p class="hn43">${ph ? 'Screenshot the problem first, then add it here.' : 'Paste a screenshot into the box, or add one. Cmd Shift 4 on a Mac, Windows Shift S on Windows.'}</p>
    ${s.shot ? `<div class="im43"><img src="${s.shot}" alt="Your screenshot"><button class="b2" onclick="S.sup43.shot=null;su43draw()" aria-label="Remove the screenshot">Remove</button></div>` : ''}
    <div class="ac43"><button class="b2" onclick="document.getElementById('fi43').click()">${ic2('plus', 16)}${s.shot ? 'Change screenshot' : 'Screenshot'}</button><button class="b2 pri" id="sd43" onclick="su43send()">${ic2('send', 16)}Send to Hayden</button>
      <input type="file" id="fi43" accept="image/*" hidden onchange="su43file(this.files[0]);this.value=''"></div>
    ${side ? '' : sent}</div>`; }
const INFO43 = { how: ['How to', 'Short steps for the everyday jobs. Open one to see the steps.'], report: ['Tell Hayden', 'Anything wrong, confusing or missing goes straight to him. His answer shows under Sent before.'],
  fix: ['Quick fixes', 'Try these first. If it is still wrong, tell Hayden.'], news: ['What\'s new', 'Recent changes, newest first.'] };
const TABS43 = [['how', 'help', 'How to', `${HOW43.length} short guides`], ['report', 'send', 'Report a problem', 'Straight to Hayden'], ['fix', 'check', 'Quick fixes', `${FIX43.length} common hiccups`], ['news', 'star', 'What\'s new', `Updated ${NEWS43[0][0]}`]];
// computer: header band with search, sections down the left, the work in the middle, your reports and what's new on the right
function guideDetail(x, n){ return `<div class="gd43"><div class="gh43"><span class="it43 lg">${ic2(x.ic, 24)}</span><div><h2>${esc(x.t)}</h2><p class="sp43">${x.steps.length === 1 ? 'Quick fix' : x.steps.length + ' steps'}</p></div></div>
  <ol class="sl43">${x.steps.map((y, i) => `<li><span class="n43">${i + 1}</span><span>${esc(y)}</span></li>`).join('')}</ol>
  <div class="gf43"><span>Still stuck after this?</span><button class="b2" onclick="su43ask()">${ic2('send', 16)}Tell Hayden</button></div></div>`; }
function howDesk(s){ const l = hits43(s.q); if (!l.length) return `<div class="em43"><span class="it43 lg">${ic2('search', 24)}</span><h2>No guide for that yet</h2><p class="sp43">Tell Hayden what you were trying to do and he'll write one.</p><button class="b2 pri" onclick="su43ask()">Tell Hayden</button></div>`;
  const sel = l.find(x => x.t === s.gt) || l[0];
  return `<div class="md43"><div class="gl43" role="list">${l.map(x => `<button role="listitem" class="${x === sel ? 'on' : ''}" onclick="S.sup43.gt=${esc(JSON.stringify(x.t))};su43draw()"${x === sel ? ' aria-current="true"' : ''}><span class="ic43">${ic2(x.ic, 18)}</span><span class="t"><b>${esc(x.t)}</b><small>${x.steps.length === 1 ? 'Quick fix' : x.steps.length + ' steps'}</small></span></button>`).join('')}</div>${guideDetail(sel)}</div>`; }
function fixDesk(){ return `<div class="fg43">${FIX43.map(([t, x]) => `<div class="fc43"><span class="it43">${ic2('warn', 18)}</span><div><b>${esc(t)}</b><p>${esc(x)}</p></div></div>`).join('')}</div>
  <div class="kc43"><h2>Keyboard shortcuts on the call screen</h2><p class="sp43">They work when you are not typing in a box.</p><div class="kb43">${KEYS43.map(([k, w]) => `<kbd>${esc(k)}</kbd><span>${esc(w)}</span>`).join('')}</div></div>`; }
function newsDesk(){ return `<div class="tl43">${NEWS43.map(([d, items], i) => `<div class="tn43"><span class="dt43${i === 0 ? ' on' : ''}"></span><div class="tc43"><b>${d}${i === 0 ? ' <i>Latest</i>' : ''}</b><ul class="nw">${items.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div></div>`).join('')}</div>`; }
function deskHTML(s){ const [h, d] = INFO43[s.tab], rep = s.tab === 'report', rail = innerWidth >= 1500;
  const two = !rail && innerWidth >= 1200;
  const body = rep ? (two ? `<div class="rg43"><div class="fm43">${formBody(s, 1)}</div><div class="rc43 sv43"><h2>Sent before</h2><div id="ls43"><p class="sp43">Loading…</p></div></div></div>` : `<div class="fm43">${formBody(s, rail)}</div>`) : s.tab === 'fix' ? fixDesk() : s.tab === 'news' ? newsDesk() : `<div id="hw43" class="fill43">${howDesk(s)}</div>`;
  const latest = NEWS43[0];
  return `<div class="dk43"><header class="tp43"><div><h1>How can we help?</h1><p>Guides, quick fixes and a straight line to Hayden.</p></div>
    <form class="sb43" role="search" onsubmit="event.preventDefault();su43find(this.q.value,1)"><label class="vh43" for="q43">Search the guides</label><input id="q43" name="q" type="search" placeholder="Search the guides, for example call back" value="${esc(s.q || '')}" oninput="su43find(this.value)" autocomplete="off"><button class="b2 pri">${ic2('search', 16)}Search</button></form></header>
    <div class="gr43"><nav class="nv43" aria-label="Support">${TABS43.map(([v, ic, t, sub]) => `<button class="${s.tab === v ? 'on' : ''}" onclick="su43set('tab','${v}')"${s.tab === v ? ' aria-current="page"' : ''}><span class="it43">${ic2(ic, 18)}</span><span class="t"><b>${t}</b><small>${sub}</small></span></button>`).join('')}
      <div class="cc43"><b>Something not right?</b><p>Tell Hayden in a minute. Add a screenshot if you can.</p><button class="b2 pri" onclick="su43ask()">${ic2('send', 16)}Report a problem</button></div></nav>
     <section class="mn43" id="pn43"><div class="mh43d"><h2>${h}</h2><p class="sp43">${d}</p></div>${body}</section>
     ${rail ? `<aside class="rr43" aria-label="Your reports and what's new"><div class="rc43"><h2>Your reports</h2><div id="ls43"><p class="sp43">Loading…</p></div></div>
      <div class="rc43"><h2>What's new</h2><p class="sp43" style="margin-bottom:8px">${latest[0]}</p><ul class="nw">${latest[1].slice(0, 4).map(x => `<li>${esc(x)}</li>`).join('')}</ul>${s.tab !== 'news' ? `<button class="lk43" style="margin-top:12px" onclick="su43set('tab','news')">See everything new</button>` : ''}</div></aside>` : ''}</div></div>`; }
function phoneHTML(s){ const con = s.tab === 'report';
  let body;
  if (con) body = `<p class="in43">Something wrong, confusing or missing? Tell Hayden. His answer shows under Sent before.</p>${formBody(s, 0)}`;
  else if (s.tab === 'fix' || s.tab === 'news') body = `<button class="bk43" onclick="su43set('tab','how')">${ic2('back', 18)}Get started</button><h2>${INFO43[s.tab][0]}</h2><p class="sp43">${INFO43[s.tab][1]}</p>${s.tab === 'fix' ? fixBody(1) : newsBody()}`;
  else body = `<label class="vh43" for="q43">Search the guides</label><input id="q43" class="q43" type="search" placeholder="Search the guides" value="${esc(s.q || '')}" oninput="su43find(this.value)" autocomplete="off">
    <div id="hw43">${howBody(s, 1)}</div>
    <h2 class="mh43">More help</h2>
    <button class="mr43" onclick="su43set('tab','fix')"><span class="ic43">${ic2('check', 18)}</span><span class="t">Quick fixes</span>${ic2('chev', 18)}</button>
    <button class="mr43" onclick="su43set('tab','news')"><span class="ic43">${ic2('star', 18)}</span><span class="t">What's new</span>${ic2('chev', 18)}</button>
    <p class="ft43">Still stuck? <button class="lk43" onclick="su43ask()">Contact Hayden</button></p>`;
  return `<div class="ph43"><div class="sg43" role="group" aria-label="Support"><button class="${con ? '' : 'on'}" aria-pressed="${!con}" onclick="su43set('tab','how')">Get started</button><button class="${con ? 'on' : ''}" aria-pressed="${con}" onclick="su43set('tab','report')">Contact Hayden</button></div>${body}</div>`; }
window.viewSupport = async function(){ const s = st(), m = $('#main'); if (!m) return; if (!INFO43[s.tab]) s.tab = 'how';
  m.innerHTML = `<div class="su43">${desk2() ? deskHTML(s) : phoneHTML(s)}</div>`;
  try { localStorage.setItem('dp_news43', NEWS43[0][0]); } catch {}
  if (s.tab === 'report' || (desk2() && innerWidth >= 1500)) listReports(); };
// search: the guide list updates in place so typing keeps its place; from another card it switches to the guides
window.su43find = (v, jump) => { const s = st(); s.q = v;
  if (s.tab !== 'how'){ s.tab = 'how'; su43draw(); const i = document.getElementById('q43'); if (i){ i.focus(); i.setSelectionRange(v.length, v.length); } }
  else { const box = document.getElementById('hw43'); if (box) box.innerHTML = desk2() ? howDesk(s) : howBody(s, 1); }
  if (jump && !desk2()) document.getElementById('hw43')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
window.su43ask = () => { const s = st(); s.tab = 'report'; if (s.kind === 'problem' && !s.what) s.kind = 'question'; su43draw(); document.getElementById('wh43')?.focus(); };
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
