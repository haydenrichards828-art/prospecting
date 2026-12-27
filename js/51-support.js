// ---------- Support (6 Dec) ----------
// One tab for help: report a problem (with a screenshot) straight to Hayden, short how to guides for each screen,
// what's new in plain words, and quick fixes plus keyboard shortcuts. Reports go to the support function, which saves
// them and, once LINEAR_API_KEY is set in Supabase, also files them in Linear (HAY team) without an Area label.
// What's new: add a line at the top of NEWS43 whenever something people will notice changes.
(function(){
const SUPPORT43 = API.replace(/\/api$/, '/support');
P2.image = 'M3 5h18v14H3zM21 15l-5-5L5 19M10 9.5a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0';
if (!P2.trash) P2.trash = 'M4 7h16M10 11v6M14 11v6M5 7l1 12a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2l1-12M9 7V4h6v3';
if (!P2.bell) P2.bell = 'M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.9 1.9 0 0 0 3.4 0';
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
  { date: '21 to 27 Dec 2026', title: 'Prospect rebuilt for your phone',
    intro: ['Every screen on the phone has been rebuilt to suit one hand. The main button sits above your thumb, people and homes slide in as their own page, and a swipe from the left edge takes you back.',
      'This week also brings a proper Sold screen, a search in the card drop list, and a Next button that names who you will see next in Leads.'],
    items: [
    { title: 'Work the whole day from your phone', img: ['phone-app-d', 'phone-app-p'], dp: true,
      text: 'The phone version now shows one panel at a time with tabs along the bottom, so calling, logging a result and moving on all happen without zooming or scrolling sideways.',
      points: [['Pages slide in', 'Opening a person, home, chat or task slides a page over the list, and a swipe from the left edge goes back one step.'],
        ['Sheets from the bottom', 'Menus rise from the bottom of the screen and pull down to close, so they are always within reach of your thumb.'],
        ['Typing stays in view', 'The keyboard no longer covers the box you are typing in or zooms the page.'],
        ['Always up to date', 'A new version of Prospect shows up as soon as you open the app.']],
      find: 'Open Prospect on your phone, then Calls', go: 'calls' },
    { title: 'See every recent sale in one place', img: ['sold-screen-d', 'sold-screen-p'], dp: true,
      text: 'Sold now lists your own clients first, then the office\'s sales from the last three months, each with its price and the day it really sold. Calling the neighbours after a sale is one press away.',
      find: 'Pipeline, then Sold', go: 'pipeline' },
    { title: 'Find any street in the card drop list', img: ['drops-search-d', 'drops-search-p'], dp: true,
      text: 'The card drop list now reads as one column, with each house on its own line under its street. Type a street, suburb or address and the list narrows as you type, so you can tick off a street the moment you finish it.',
      points: [['Counts that stay in view', 'The suburb and street stay at the top while you scroll, with how many are left to drop.'],
        ['Tick a whole street', 'Use Tick all on a street once every letterbox has a card.']],
      find: 'Card drops, then List', go: 'drops' },
    { title: 'Step through leads in order', img: ['lead-next-d', 'lead-next-p'], dp: true,
      text: 'When you open a lead, the list keeps its order while you step through, and the Next button names the person after this one. You always know who is coming before you move on.',
      find: 'Pipeline, Leads, then open a lead', go: 'leads' }],
    small: [
      ['Calls', 'A call nobody answered no longer counts as speaking to the owner.', 'fix'],
      ['Calls', 'Calls left without a result now say so, so none slip through unlogged.'],
      ['Calls', 'Addresses show in full on phones instead of being cut short.', 'fix'],
      ['Calls', 'Booked call backs has moved out of the Calls sidebar and still opens from Settings.'],
      ['Card drops', 'The letterbox list opens twice as fast.'],
      ['Card drops', 'The print button is gone from the list, and the download button is still there.'],
      ['Pipeline', 'A home saved in the suburb next door still finds its sale.', 'fix'],
      ['Pipeline', 'Going back from a home on the board takes you to the board again.', 'fix'],
      ['Pipeline', 'A photo opened big now shows the block with its lot lines, and you can switch between street and aerial.'],
      ['Everywhere', 'Tab from Pipeline now steps through Leads, Appraisals, Listings and Sold instead of skipping them.', 'fix'],
      ['Support', 'The guide list in How to and Reference can be hidden with the panel button or the L key, and stays how you left it.']] },
  { date: '7 to 13 Dec 2026', title: 'Card drops around any home',
    intro: ['Card drops can now start from a single home. After a sale, or in the week of an open home, Prospect plans a walk around that address, counts the letterboxes and puts the nearest streets first.',
      'This week also adds filters for properties, notes with photos and files, an Integrations page in Settings, and leads that show what to do next without opening them.'],
    items: [
    { title: 'Plan a walk around a home', img: ['walk-home-d', 'walk-home-p'], dp: true,
      text: 'Plan a walk now starts with a choice between Around a home and A suburb. Around a home is built for the days after a sale, when the neighbours are most curious about what their place is worth.',
      points: [['Recent sales and open homes', 'Dignam sales from the last 90 days and this week\'s open homes are listed, newest first.'],
        ['Any address', 'Type an address to plan a drop around a home that isn\'t listed.'],
        ['Choose the distance', 'Slide from 100 metres to 1 kilometre and watch the letterbox count change before you set out.'],
        ['Nearest streets first', 'The walk starts at the home and works outward, so the closest neighbours always get a card.']],
      find: 'Card drops, then Plan a walk', go: 'drops' },
    { title: 'See how big a suburb walk is', img: ['walk-suburb-d', 'walk-suburb-p'], dp: true,
      text: 'When you pick A suburb, each suburb now shows how many streets and letterboxes its walk covers, so you can choose one that fits the time you have before you leave.',
      find: 'Card drops, Plan a walk, then A suburb', go: 'drops' },
    { title: 'Filter properties', img: ['filters-d', 'filters-p'], dp: true,
      text: 'Properties has a filter button, the funnel at the top, so you can match a buyer\'s brief without scrolling the whole list.',
      points: [['Price and size', 'Set a price range, land size, and the number of beds, baths and cars.'],
        ['Features', 'Pick must haves like a pool, views, a garage or single level.'],
        ['Words', 'Search any word, such as a street, waterfront or an agent\'s name.'],
        ['Sort', 'Sort by agent or newest from the same place.']],
      find: 'Pipeline, Leads, then Properties', go: 'leads' },
    { title: 'Leads tell you what to do next', img: ['leads-d', 'leads-p'], dp: true,
      text: 'Each lead now shows its next step and when it\'s due, your last note, and a green call button. Leads are grouped into Overdue, Today, Next 7 days and Later, so you can work down the list without opening each one.',
      find: 'Pipeline, then Leads', go: 'leads' },
    { title: 'Add photos, files and links to notes', img: ['lead-notes-d', 'lead-notes-p'], dp: true,
      text: 'Notes on a lead now take photos, PDFs and links you can tap, so a contract or a snap of the kitchen stays with the person. Use the paper clip in the note box to attach one.',
      points: [['Edit a note', 'Tap the pencil to fix a note, and it takes today\'s date.'],
        ['Delete with Undo', 'A deleted note goes straight away, with Undo if you change your mind.']],
      find: 'Pipeline, Leads, then open a lead', go: 'leads' },
    { title: 'Connect your calendar, email and phone', img: ['integrations-d', 'integrations-p'], dp: true,
      text: 'Settings has a new Integrations page that gathers every connection in one place. Turn on your calendar for appraisals and follow ups, set the work email Hand over opens in, and bring website enquiries in as leads.',
      find: 'Settings, then Integrations', go: 'settings' }],
    small: [
      ['Data', 'Sales from the last four weeks were missing and are now in, so call lists and card drops know about every recent sale.', 'fix'],
      ['Calls', 'The first call tip and the Undo on Skip are gone from the call screen.'],
      ['Calls', 'Booking an appraisal drops down a time wheel, like on an iPhone, instead of a pop up.'],
      ['Calls', 'On a phone, pull the call list down to refresh it.'],
      ['Calls', 'On Android the phone gives a small buzz when a call is logged, and a longer one for a Lead or an Appraisal.'],
      ['Calls', 'Tap the aerial photo on the call screen to see the block, with its lot lines, land size, zoning and whether it could be split.'],
      ['Card drops', 'Slide your finger along a street on the map to mark it dropped, and slide back to undo it.'],
      ['Leads', 'Changes to a lead show at once and save even with no signal, then appear on your other devices within a second.'],
      ['Leads', 'Booking an appraisal from a lead sets its status, the next step and a follow up on the day, and adds a note with the time.'],
      ['Leads', 'Hand over opens an email in your own mail app with everything about the lead already written in.'],
      ['Pipeline', 'Homes under offer show an amber Under offer tag.'],
      ['Support', 'How to has 17 guides, each with a video that runs the whole task from start to finish.'],
      ['Everywhere', 'A refresh brings you back to the exact screen, person and chat you were on.'],
      ['Leads', 'A second phone number on a person is kept as its own number.', 'fix'],
      ['Calls', 'The call list shows again after it went missing for some people.', 'fix'],
      ['Everywhere', 'Listing photos load again.', 'fix']] },
  { date: '30 Nov to 6 Dec 2026', title: 'Support and handovers',
    intro: ['When a lead needs another team, you can now hand it over with everything they need to pick it up. The new Support tab puts help, quick fixes and a direct line to Hayden in one place.',
      'The call screen was also rebuilt so the person and the home sit side by side, with the street\'s sales right there while you talk.'],
    items: [
    { title: 'Hand a lead to another team', img: ['handover-d', 'handover-p'], dp: true,
      text: 'Some leads need someone else, like a buyer who has to sell first. Hand them over from the lead\'s ⋯ menu and the right team gets a brief that is already filled in.',
      points: [['Pick why', 'Choose a reason and Prospect picks the team and who is next up.'],
        ['The brief fills itself in', 'Suburbs, size and budget come from the lead. Check them, then add a note or files.'],
        ['Stay in the loop', 'Tick the box to be told when they take it.']],
      find: 'Pipeline, Leads, open a lead, then ⋯ and Hand over', go: 'leads' },
    { title: 'A Support tab', img: ['support-d', 'support-p'], dp: true,
      text: 'Support brings help into the app. Report a problem, an idea or a question with a screenshot and it goes straight to Hayden, with his replies shown beside it.',
      points: [['How to', 'Short guides with a video for each part of the app.'], ['Quick fixes', 'One line answers for the problems that come up most.'], ['What\'s new', 'This changelog, updated every week.']],
      find: 'Support, at the bottom of the side bar', go: 'support' },
    { title: 'The call screen, rebuilt', img: ['call-screen-d', 'call-screen-p'], dp: true,
      text: 'The person is on the left and the home on the right, so everything you need while talking is on one screen. Beds, baths and cars sit under the photo, with the home\'s sales history and the street\'s recent sales below it, and iD4me sits beside the number.',
      find: 'Calls, then Start calling', go: 'calls' },
    { title: 'See where you are up to', img: ['calls-list-d', 'calls-list-p'], dp: true,
      text: 'The Calls list shows each person\'s last result, or New, and the reason they are on the list, so you know where you are up to before you start calling.',
      find: 'Calls, then List', go: 'calls' },
    { title: 'Appraisals sorted by when', img: ['appraisals-d', 'appraisals-p'], dp: true,
      text: 'Appraisals and Listings are grouped into Overdue, Today and Next 7 days, like Leads, with a red dot on anything overdue.',
      find: 'Pipeline, then Appraisals', go: 'pipeline' }],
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
    'Open Calls. The first person on today\'s list is ready. On a computer, Enter starts at the top.',
    'Tap the number to ring them (C on a computer).',
    'Type notes while you talk. They save with the result.',
    'Tap what happened: No answer, Not selling, Call back, Lead or Appraisal (keys 1 to 5). It saves and the next person comes up.',
    'Not selling works the same way as No answer.',
    'Skip (S) moves on without saving anything. More (M) has the rarer choices.']],
  ['Book a call back', 'calls', [
    'On the call screen, tap Call back (3).',
    'Pick when to ring them: tomorrow, next week or in 3 months.',
    'It\'s saved and the next person comes up. They come back on your list at that time.',
    'For any other time, tap Call back, then Pick a day and time, then Save call back.',
    'See and change every call back under Settings, Booked call backs.']],
  ['Log a lead', 'calls', [
    'When they might sell, tap Lead (4).',
    'They\'re added to Leads with a follow up in a week.',
    'Tap Timeframe and pick one.',
    'Tap Motivation, type the reason and tap Save. Their price works the same way.',
    'Add a note about the call.',
    'Change the follow up if you need to, then close it and keep calling.']],
  ['Book an appraisal', 'calls', [
    'When they want a price, tap Appraisal (5).',
    'A time wheel drops down: spin the day, hour and minutes, then tap Book. No time books it without one.',
    'A confirmation text is ready. Check it and pick when to send it: now, tomorrow or next week.',
    'Tap Open in Messages to send it. The appraisal is booked and the next person comes up.',
    'Your appraisals are under Pipeline, Appraisals.']],
  ['After an appraisal', 'pipeline', [
    'Open Pipeline, then Appraisals.',
    'Tap how it went: Lost, Another agency, No decision or Listed with us.',
    'Check it and confirm, for example Yes, listed.',
    'A listing moves to Listings.']],
  ['Text someone', 'calls', [
    'On the call screen, tap More, then Text them.',
    'Pick a message, or write your own.',
    'Send it with WhatsApp, or Copy it into your texts.',
    'Send a template later picks a time for it. Refer them sends them to a broker, conveyancer or agent you work with.']],
  ['Wrong number or person', 'calls', [
    'Wrong person, or they\'ve moved? Tap More, then Something is wrong.',
    'Pick what is wrong: sold, rented, listed, or names wrong.',
    'They come off the list until it\'s fixed, and the next person comes up.',
    'No number, or a dead one? Tap iD4me to copy the address and look them up. Copy the number there and it fills itself in when you come back.',
    'If iD4me ever shows a holding page, close that tab and tap iD4me again.']],
  ['Do not call', 'calls', [
    'Only when they ask. Tap More, then Do not call.',
    'Tap Do not call again to confirm. The number never comes back on any list.',
    'Took someone off by mistake? Settings, Taken off the list, then Bring back.']],
  ['Call lists', 'calls', [
    'On Calls, tap List to see every call sheet.',
    'Pick a sheet, like Landlords. Each person shows their last result, or New.',
    'Tap Start calling to work through it.',
    'New call sheet makes one around an address or from open home enquiries.']],
  ['Follow up leads', 'pipeline', [
    'Open Pipeline, then Leads. Overdue follow ups are at the top with a red dot.',
    'Tap a lead to open it. Call them from there.',
    'Add a note after you talk.',
    'Pick the next follow up. The lead moves down the list.',
    'The ⋯ menu has the rest: status, edit, what they want to buy, refer and hand over.']],
  ['Hand over a lead', 'pipeline', [
    'Open the lead, tap ⋯, then Hand over to another team.',
    'Pick why, for example Needs to buy first. The right team and who is next up are chosen for you.',
    'The brief is filled in from the lead. Check it and add a note or files.',
    'Tap Hand to buyer team (or whichever team it shows).',
    'It shows in their team queue under Messages, Handovers. Handed out shows the ones you passed on, and you are told when each is taken.']],
  ['Match buyers to homes', 'pipeline', [
    'Open Pipeline, Leads, then Properties.',
    'Green means a buyer lead matches that home. Ring them about it.',
    'Tap the funnel at the top to match a buyer\'s brief.',
    'Pick price, beds, features or any words, then show the homes.']],
  ['Plan a card drop walk', 'drops', [
    'Open Card drops and tap Plan a walk.',
    'Around a home uses a recent sale, an open home or any address. A suburb plans a whole suburb.',
    'Slide to choose how far to go. The letterbox count updates.',
    'Tap Plan the walk.',
    'Start at the green pin. Tap Dropped on each street as you finish it.']],
  ['Messages', 'messages', [
    'Open Messages. Needs you has what needs a reply, newest at the top.',
    'Tap a chat to open it.',
    'Type your reply and send it.',
    'Tap the tick to mark it done.',
    'Texts arrive at your delivery times, so calls are not interrupted. Until your phone is connected you see example messages; tap Carry on in the blue box to finish connecting.']],
  ['Find anyone', 'calls', [
    'Type a name, number or address in Search everything at the top.',
    'Results come as you type, the exact home first. Tap one to open it.',
    'You can ring them straight away.']],
  ['Undo something', 'calls', [
    'Tapped the wrong result? Look for Undo at the bottom.',
    'Tap Undo within a few seconds to put it back.',
    'You\'re back on the same person. Deleted leads go to the bin first and can be brought back.']],
  ['Report a problem', 'support', [
    'Open Support, then Report a problem.',
    'Say what went wrong, and add detail if it helps.',
    'Drop in a screenshot, and set where it happened.',
    'Send it. Hayden\'s replies show beside your report.']]];

// ---------- quick fixes and shortcuts ----------
// quick fixes (9 Dec, HAY-63 round 2). Built like the troubleshooters in Slack, Zoom and Apple support: check first,
// then fix in one tap, then a way out. A status strip at the top checks the version and the connection by itself;
// each problem row ends in a button that does the fix (reload, open the screen, test the line, close pop ups);
// the last row hands over to Report. Keys are grouped by when you use them, the way Linear's shortcut sheet is.
P2.refresh = 'M21 12a9 9 0 1 1-2.64-6.36M21 3v6h-6';
P2.wifi = 'M5 12.5a10 10 0 0 1 14 0M8.5 16a5 5 0 0 1 7 0M2 9a15 15 0 0 1 20 0M12 20h.01';
if (!P2.check) P2.check = 'M5 12l5 5L20 7';
// [key, title, one line, icon, colour, button icon, button word, what it does]
const FIX43 = [
  ['upd', 'Looks old after an update', 'Reload to get the newest version.', 'refresh', '#2563eb', 'refresh', 'Reload', 'location.reload()'],
  ['id4', 'iD4me shows a holding page', 'Close that tab, then tap iD4me again.', 'ext', '#dc2626', 'phone', 'Calls', "go('calls')"],
  ['msg', 'Messages shows examples', 'Tap Carry on at the top of Messages.', 'msg', '#0891b2', 'msg', 'Messages', "go('messages')"],
  ['net', 'Can\'t reach the server', 'Check your signal. Nothing is lost.', 'wifi', '#d97706', 'wifi', 'Test', 'su63net(this)'],
  ['pop', 'Something is stuck on screen', 'Press Escape, or tap the X.', 'x', '#94a3b8', 'x', 'Close all', 'su63close(this)']];
// call screen keys in three groups; results carry their outcome colour
const KEYG43 = [
  ['Log the result', OUT2.map(o => [o.key, o.lab, o.bg])],
  ['On a call', [['C', 'Ring the number'], ['N', 'Type a note'], ['T', 'Send a text'], ['A', 'Copy the address'], ['M', 'More'], ['S', 'Skip']]],
  ['Anywhere', [['Enter', 'Start calling'], ['Esc', 'Close a pop up']]]];

// ---------- talking to the server ----------
async function sup(action, body){
  if (DEMO){ await new Promise(r => setTimeout(r, 120)); const D = window.__sup43 || (window.__sup43 = { rows: [
      { id: 2, at: new Date(Date.now() - 864e5).toISOString(), kind: 'problem', how_bad: 'annoying', screen: 'Calls', what: 'iD4me opened a holding page', status: 'fixed', reply: 'Fixed, it opens id4me.me now. Thanks!', replied_at: new Date(Date.now() - 80e6).toISOString() },
      { id: 1, at: new Date(Date.now() - 3 * 864e5).toISOString(), kind: 'idea', screen: 'Leads', what: 'Could overdue leads be a red dot?', status: 'fixed', reply: 'Done.' },
      { id: 3, at: new Date(Date.now() - 2 * 36e5).toISOString(), kind: 'problem', how_bad: 'normal', screen: 'Card drops', what: 'Map is slow to load on my phone', status: 'seen' },
      { id: 4, at: new Date(Date.now() - 20 * 6e4).toISOString(), kind: 'question', how_bad: 'low', screen: 'Messages', what: 'Can texts go out on weekends?', status: 'new' }].sort((a, b) => b.at.localeCompare(a.at)) });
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
#main .su43 .tb43 button:first-child{border-radius:2px!important}#main .su43 .tb43 button:last-child{border-radius:2px!important}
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
.su43 .gr43>svg:last-child{flex:none;width:16px;height:16px;color:var(--t3);transition:transform .15s ease-out}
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
/* quick fixes (HAY-63 round 2): status strip, flat rows with a fix button each, a way out, keys in three groups */
.su43 .fq63{display:flex;flex-direction:column}
.su43 .fs63{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:2px;margin-bottom:8px}
.su43 .fc63{display:flex;align-items:center;gap:10px;height:44px;padding:0 10px 0 9px;box-sizing:border-box;background:var(--sub,#1e232b);border:0;border-left:3px solid #15803d;color:var(--t1);font:inherit;text-align:left;min-width:0}
.su43 .fc63.bad{border-left-color:#c0354a}.su43 .fc63.nil{border-left-color:#3a414c}
.su43 .fc63.up{border-left-color:#2563eb;cursor:pointer}.su43 .fc63.up:hover{background:#1e3a5f}
.su43 .fc63 b{flex:1;min-width:0;font-size:14px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.su43 .fc63 i{flex:none;display:flex;color:#7ee2a8}.su43 .fc63.bad i{color:#ff9aa6}.su43 .fc63.up i{color:#93c0ff}
.su43 .fx43{display:flex;flex-direction:column}
.su43 .fr43{display:flex;gap:12px;align-items:center;min-height:54px;padding:8px 12px 8px 16px;box-sizing:border-box;border-bottom:1px solid #232831}
.su43 .fr43 .t{flex:1;min-width:0}
.su43 .fr43 b{display:block;font-size:14px;line-height:20px;font-weight:600;color:var(--t1)}.su43 .fr43 p{margin:1px 0 0;font-size:13px;line-height:18px;color:var(--t2)}
#main .su43 .fb63,#main .su43 .fp63{flex:none;display:flex;align-items:center;justify-content:center;gap:8px;height:36px;min-width:112px;padding:0 14px;border:0;border-radius:2px;background:var(--btn,#2c333e);color:var(--t1);font-size:14px;font-weight:600;cursor:pointer;white-space:nowrap;transition:background .15s}
#main .su43 .fb63:hover{background:#363e4a}#main .su43 .fb63 svg{color:var(--t2)}
#main .su43 .fb63.ok{background:#15803d}#main .su43 .fb63.no{background:#c0354a}#main .su43 .fb63.ok svg,#main .su43 .fb63.no svg{color:#fff}
#main .su43 .fp63{background:#2563eb;color:#fff}#main .su43 .fp63:hover{background:#1d4ed8}
.su43 .out63{border-bottom:0}
.su43 .sb43{padding:8px 16px;background:#1a1f26;border-bottom:1px solid #232831;font-size:12px;line-height:16px;font-weight:600;color:var(--t3)}
.su43 .kg63{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:0 24px;padding:4px 16px 0}
.su43 .kg63 h3{margin:8px 0 0;font-size:12px;line-height:16px;font-weight:600;color:var(--t3)}
.su43 .kr43{display:flex;align-items:center;gap:12px;min-height:34px;border-bottom:1px solid #232831;font-size:14px;line-height:20px;color:var(--t1)}
.su43 .kr43 kbd{display:flex;flex:none;min-width:30px;height:26px;padding:0 8px;box-sizing:border-box;align-items:center;justify-content:center;background:#2a303a;box-shadow:inset 0 -2px 0 #14181e;color:var(--t1);font:inherit;font-size:13px;font-weight:700;white-space:nowrap;border-radius:2px}
.su43 .kr43 kbd.oc{background:var(--k);color:#fff;box-shadow:inset 0 -2px 0 rgba(0,0,0,.3)}
.su43 .sct43{margin-top:8px}
@media (max-width:899px){.su43 .fs63{grid-template-columns:1fr 1fr}.su43 #fc63_v{display:none}
 #main .su43 .fb63{min-width:44px;width:44px;height:40px;padding:0}#main .su43 .fb63 svg{color:var(--t1)}
 .su43 .fr43{padding-left:12px;padding-right:0}#main .su43 .fp63{height:40px;padding:0 12px;min-width:0}}
/* what's new */
#main .su43 .nw43{padding:16px 8px 120px}
#main .su43 .nd43{display:grid;grid-template-columns:230px minmax(0,700px);gap:0 40px;align-items:start}
#main .su43 .nl43{align-self:stretch;padding:34px 0 0}
#main .su43 .nl43>span{position:sticky;top:24px}
#main .su43 .nl43 span{display:flex;align-items:center;gap:10px;font-size:13px;color:#8a919c}
#main .su43 .nl43 i{flex:none;width:6px;height:6px;border-radius:50%;background:#4b5260}
#main .su43 .nl43.on i{background:#ef4444}
#main .su43 .nd43{background:linear-gradient(#20252d,#20252d) 2px 0/1px 100% no-repeat}
#main .su43 .nb43{padding:32px 0 104px}
#main .su43 .nd43+.nd43{border-top:1px solid #1c2129}
#main .su43 .nd43+.nd43 .nl43{padding-top:42px}
#main .su43 .nb43 h1{margin:0;font-size:28px;font-weight:600;line-height:1.2;letter-spacing:-.02em;color:#f7f8f8}
#main .su43 .ni43x{margin:24px 0 0;font-size:16px;line-height:1.7;color:#b4bcd0}
#main .su43 .na43{padding:40px 0 0}
#main .su43 .nb43>.na43:nth-of-type(1){padding-top:20px}
#main .su43 .na43 h2{margin:0 0 10px;font-size:20px;font-weight:600;line-height:1.3;letter-spacing:-.01em;color:#f7f8f8}
#main .su43 .na43 p{margin:0;font-size:16px;line-height:1.7;color:#b4bcd0}
#main .su43 .ns43{display:flex;gap:14px;margin-top:20px;align-items:flex-start}
#main .su43 .ns43 img{flex:0 1 330px;min-width:0;height:auto;border-radius:10px;border:1px solid #2a2f37;box-shadow:0 8px 30px #0006}
#main .su43 .st43{position:relative;aspect-ratio:16/9;overflow:hidden;display:flex;justify-content:center;align-items:flex-start;gap:20px;margin-top:22px;padding:7% 6% 0;box-sizing:border-box;border:1px solid #20252d;border-radius:12px;background:radial-gradient(120% 95% at 50% 0%,#1b2638 0%,#141922 55%,#0f1217 100%)}
#main .su43 .st43 img{flex:0 1 auto;width:38%;max-width:300px;height:auto;border-radius:10px;border:1px solid #2c333d;box-shadow:0 18px 50px rgba(0,0,0,.55)}
#main .su43 .st43.n1 img{width:46%;max-width:340px}
#main .su43 .ns43{display:none}
#main .su43 .st43.n1 img{width:var(--w,92%);max-width:none}
#main .su43 .st43.strip{aspect-ratio:auto;padding:6% 5%;align-items:center}
#main .su43 .st43.strip img{width:var(--w,100%);max-width:none}
#main .su43 .st43.wide{padding:5% 4% 0}
#main .su43 .st43.wide img{width:var(--w,100%)!important;max-width:none!important}
#main .su43 .st43.dp{display:block;padding:0!important;aspect-ratio:16/9!important}
#main .su43 .st43.dp img{position:absolute;max-width:none!important;height:auto}
#main .su43 .st43.dp img:first-child{left:5%;top:8%;width:74%!important}
#main .su43 .st43.dp img:last-child{right:5%;top:13%;width:19%!important;border-radius:16px;border:1px solid #3a4250;box-shadow:0 0 0 5px #0c0f14,0 0 0 6px #2c333d,0 24px 60px rgba(0,0,0,.7)}
#main .su43 .ni43x+.ni43x{margin-top:14px}
#main .su43 .pt43{margin:14px 0 0;padding-left:20px;font-size:16px;line-height:1.65;color:#b4bcd0}
#main .su43 .pt43 li+li{margin-top:8px}
#main .su43 .pt43 b{font-weight:600;color:#f7f8f8}
#main .su43 .ny43{margin:14px 0 0!important;font-size:15px!important;color:#8a919c!important}
#main .su43 .ny43 button{min-height:0!important;height:auto;padding:0!important;margin-left:6px;background:none!important;border:0!important;color:#93c0ff!important;font:inherit!important;font-weight:600!important;cursor:pointer;text-decoration:underline;text-underline-offset:3px}

#main .su43 .nf43 summary>span{margin-left:8px;margin-right:auto;font-weight:400;color:#8a919c}
#main .su43 .nf43 li .na{margin-right:8px;font-weight:600;color:#8a919c}
#main .su43 .nf43{border-bottom:1px solid #1c2129}
#main .su43 .na43+.nf43{margin-top:40px;border-top:1px solid #1c2129}
#main .su43 .nf43 summary{display:flex;align-items:center;justify-content:space-between;padding:14px 0;font-size:15px;font-weight:600;color:#f7f8f8;cursor:pointer;list-style:none}
#main .su43 .nf43 summary::-webkit-details-marker{display:none}
#main .su43 .nf43 summary svg{color:#8a919c;transition:transform .15s ease-out}
#main .su43 .nf43[open] summary svg{transform:rotate(90deg)}
#main .su43 .nf43 ul{margin:0;padding:0 0 18px 18px;font-size:15px;line-height:1.65;color:#b4bcd0}
#main .su43 .nf43 li+li{margin-top:10px}
#main .su43 .nt43{display:inline-flex;align-items:center;gap:6px;margin-right:8px;padding:1px 8px;border:1px solid #2a2f37;border-radius:6px;font-size:12px;font-weight:500;color:#d0d6e0;vertical-align:1px;white-space:nowrap}
#main .su43 .nt43 i{width:6px;height:6px;border-radius:50%;background:var(--c)}
@media (max-width:899px){ #main .su43 .nw43{padding:4px 0 80px} #main .su43 .nd43{grid-template-columns:minmax(0,1fr);background:none}
 #main .su43 .nl43{padding:28px 0 0} #main .su43 .nl43>span{position:static} #main .su43 .nb43{padding:12px 0 48px} #main .su43 .nb43 h1{font-size:26px}
 #main .su43 .ns43 img{flex:1 1 0} #main .su43 .st43{aspect-ratio:4/3;gap:12px;padding:8% 5% 0} #main .su43 .st43 img{width:44%} #main .su43 .st43.n1 img{width:60%} #main .su43 .nd43+.nd43 .nl43{padding-top:28px} }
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
/* 9 Dec, option C: the line above the form and the side sheet it opens */
#main .su43 .rp43{grid-template-columns:minmax(0,780px)!important}
.su43 .rb43:empty{display:none}
.su43 .rl43b{display:inline-flex;align-items:center;gap:8px;height:40px;min-height:0!important;padding:0 14px!important;background:#1c2129!important;border:1px solid #363e4b!important;border-radius:8px!important;color:#a3acb9!important;font-size:14px!important;cursor:pointer;max-width:100%}
.su43 .rl43b b{font-weight:600;color:#f2f4f7}.su43 .rl43b span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.su43 .rl43b.on{background:#162544!important;border-color:#2a4580!important}.su43 .rl43b.on>svg:first-child{color:#93c0ff}
.su43 .rl43b:hover{border-color:#636d7e!important}
.sh43{position:fixed;inset:0;z-index:60;background:rgba(0,0,0,0);transition:background .15s}
.sh43.in{background:rgba(0,0,0,.35)}
.sp43{position:absolute;top:0;right:0;bottom:0;width:min(480px,100%);display:flex;flex-direction:column;background:#171b21;border-left:1px solid #363e4b;box-shadow:0 16px 48px rgba(0,0,0,.55);transform:translateX(24px);opacity:0;transition:transform .2s ease-out,opacity .2s ease-out}
.sh43.in .sp43{transform:none;opacity:1}
@media (prefers-reduced-motion:reduce){.sp43{transform:none;transition:opacity .2s}}
.sph43{display:flex;align-items:center;justify-content:space-between;padding:16px 20px;border-bottom:1px solid #363e4b}
.sph43 h2{margin:0;font-size:20px;line-height:26px;font-weight:700;color:#f2f4f7}
.sph43 .x{width:40px;height:40px;min-height:0!important;display:grid;place-items:center;padding:0!important;background:none!important;border:0!important;color:#a3acb9!important}
.spb43{flex:1;min-height:0;overflow-y:auto;padding:8px 20px 32px}
.th43{display:flex;flex-direction:column;gap:10px;padding:20px 0;border-bottom:1px solid #232831}
.thm43{display:flex;align-items:center;gap:10px;font-size:13px}.thm43 .tk{padding:2px 8px;border-radius:6px;color:#fff;font-size:12px;font-weight:600}.thm43 .ts{font-weight:600}.thm43 .tw{color:#858e9c}
.bu43{display:flex;flex-direction:column;align-items:flex-start;gap:4px}.bu43.me{align-items:flex-end}
.bu43 p{margin:0;max-width:85%;padding:10px 14px;border-radius:12px;background:#272d37;color:#f2f4f7;font-size:14px;line-height:20px;white-space:pre-wrap;overflow-wrap:anywhere}
.bu43.me p{background:#2563eb;color:#fff}
.bu43 small{font-size:12px;color:#858e9c}
.tn43{margin:0;font-size:13px;color:#858e9c}
/* 9 Dec (Hayden): the report on a computer is a chat style composer on the left and a panel on the right that shows
   quick fixes until something is sent, then the reports as short conversations. */
@media (min-width:900px){
 #main .su43 .rp43.cv43{display:grid!important;grid-template-columns:minmax(0,1fr) minmax(320px,420px)!important;gap:48px!important;height:auto!important;align-items:start!important;padding:12px 4px 40px}
 #main .su43 .cv43 .rt43{margin:0;font-size:22px;line-height:28px;font-weight:700;color:#f2f4f7}
 #main .su43 .cb43{display:flex;flex-direction:column;background:#1c2129;border:1px solid #363e4b;border-radius:12px}
 #main .su43 .cb43:focus-within{border-color:#3b82f6}
 #main .su43 .cb43 textarea.fd43{height:300px!important;min-height:160px!important;resize:none!important;padding:16px 18px 8px!important;background:none!important;border:0!important;border-radius:12px 12px 0 0!important;box-shadow:none!important;outline:none}
 #main .su43 .cb43 .im43{margin:4px 16px 0;align-self:flex-start;border-radius:8px}
 #main .su43 .cb43 .im43 img{max-height:160px!important}
 #main .su43 .cbt43{display:flex;align-items:center;justify-content:space-between;padding:8px 10px 10px}
 #main .su43 .ci43{width:40px;height:40px;min-height:0!important;display:grid;place-items:center;padding:0!important;background:none!important;border:0!important;border-radius:8px!important;color:#a3acb9!important}
 #main .su43 .ci43:hover{background:#272d37!important;color:#f2f4f7!important}
 #main .su43 .cs43{width:40px;height:40px;min-height:0!important;display:grid;place-items:center;padding:0!important;background:#2563eb!important;border:0!important;border-radius:50%!important;color:#fff!important}
 #main .su43 .cs43:hover{background:#1d4ed8!important}#main .su43 .cs43.busy{opacity:.6}#main .su43 .cs43.ok{background:#15803d!important}
 #main .su43 .rs43x{display:flex;flex-direction:column;padding-top:4px}
 #main .su43 .rs43x h2{margin:0 0 4px;font-size:16px;line-height:22px;font-weight:700;color:#f2f4f7}
 #main .su43 .rs43x h2 span{font-weight:400;color:#858e9c;margin-left:4px}
 #main .su43 .rsub43{margin:0 0 8px;font-size:13px;color:#858e9c}
 #main .su43 .qf43{display:flex;align-items:flex-start;gap:12px;padding:12px 0;border-bottom:1px solid #232831}
 #main .su43 .qf43 b{display:block;font-size:14px;line-height:20px;font-weight:600;color:#f2f4f7}
 #main .su43 .qf43 small{display:block;font-size:13px;line-height:18px;color:#a3acb9}
 #main .su43 .rs43x .th43{padding:16px 0}
 #main .su43 .th43.new .ts::after{content:' · New reply';color:#93c0ff}
 #main .su43 .rlst43{display:flex;flex-direction:column;margin:8px 0 0;border-top:1px solid #232831}
 #main .su43 .ri43{display:flex;align-items:center;gap:12px;width:100%;min-height:60px!important;padding:10px 8px!important;background:none!important;border:0!important;border-bottom:1px solid #232831!important;border-radius:0!important;text-align:left;color:#f2f4f7!important;cursor:pointer}
 #main .su43 .ri43:hover{background:#ffffff08!important}
 #main .su43 .ri43 .kd{flex:none;width:8px;height:8px;border-radius:50%}
 #main .su43 .ri43 .tx{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}
 #main .su43 .ri43 b{font-size:14px;line-height:20px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
 #main .su43 .ri43 small{display:flex;gap:8px;font-size:13px;line-height:18px;color:#a3acb9;white-space:nowrap;overflow:hidden}
 #main .su43 .ri43 small em{font-style:normal;font-weight:600}#main .su43 .ri43 small .nr{color:#93c0ff}
 #main .su43 .ri43 small span{overflow:hidden;text-overflow:ellipsis}
 #main .su43 .ri43 .ud{flex:none;width:8px;height:8px;border-radius:50%;background:#3b82f6}
 #main .su43 .ri43>svg{flex:none;color:#636d7e}
 #main .su43 .bk43{align-self:flex-start;display:inline-flex;align-items:center;gap:6px;height:32px;min-height:0!important;padding:0 10px 0 6px!important;margin-bottom:4px;background:none!important;border:0!important;border-radius:6px!important;color:#93c0ff!important;font-size:14px!important;font-weight:600}
 #main .su43 .bk43:hover{background:#ffffff08!important}
 #main .su43 .qfb43{margin-top:32px}
 #main .su43 .rp43.cv43{height:100%!important;grid-template-rows:minmax(0,1fr);align-items:stretch!important;padding-bottom:16px!important;box-sizing:border-box}
 #main .su43 .bd43:has(>.cv43){overflow:hidden!important;display:flex;flex-direction:column}
 #main .su43 .bd43:has(>.cv43)>.cv43{flex:1;min-height:0}
 #main .su43 .cv43 .fm43{display:flex;flex-direction:column;gap:14px;min-height:0;height:100%}
 #main .su43 .cv43 .cb43{flex:1;min-height:360px}
 #main .su43 .cv43 .cb43 textarea.fd43{flex:1 1 auto!important;height:auto!important;min-height:120px!important}
 #main .su43 .cv43 .rs43x{min-height:0;overflow-y:auto;padding-right:4px}
 #main .su43 .at43{padding:0 16px}
 #main .su43 .dr43{display:flex;align-items:center;justify-content:center;gap:10px;width:100%;height:56px;min-height:0!important;padding:0 16px!important;background:none!important;border:1px dashed #363e4b!important;border-radius:8px!important;color:#858e9c!important;font-size:13px!important;cursor:pointer;transition:border-color .12s,color .12s,background .12s}
 #main .su43 .dr43:hover{border-color:#636d7e!important;color:#d0d6e0!important}
 #main .su43 .dr43 u{text-decoration:underline;text-underline-offset:2px;color:#93c0ff}
 #main .su43 .dz43 .dr43{height:120px;border-color:#3b82f6!important;background:#3b82f614!important;color:#93c0ff!important}
 #main .su43 .dz43 .cb43{border-color:#3b82f6}
 #main .su43 .fr43x{display:flex;align-items:center;gap:12px;padding:8px 8px 8px 8px;background:#171b21;border:1px solid #2a2f37;border-radius:8px}
 #main .su43 .fr43x img{width:44px;height:44px;object-fit:cover;border-radius:6px;border:1px solid #2a2f37}
 #main .su43 .fr43x .fn{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}
 #main .su43 .fr43x .fn b{font-size:14px;font-weight:600;color:#f2f4f7;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
 #main .su43 .fr43x .fn small{font-size:12px;color:#858e9c}
 #main .su43 .fr43x .rm{width:36px;height:36px;min-height:0!important;display:grid;place-items:center;padding:0!important;background:none!important;border:0!important;border-radius:6px!important;color:#858e9c!important}
 #main .su43 .fr43x .rm:hover{background:#3a1820!important;color:#ff9aa6!important}
 #main .su43 .cv43 .cbt43{padding:12px 12px 12px 16px}
 #main .su43 .cv43 .chs43{padding:0}
 #main .su43 .cb43 .tt43{height:auto!important;min-height:0!important;padding:18px 18px 4px!important;background:none!important;border:0!important;box-shadow:none!important;outline:none;font-size:20px!important;line-height:28px;font-weight:600;color:#f2f4f7}
 #main .su43 .cb43 .tt43::placeholder{color:#636d7e}
 #main .su43 .cb43 textarea.fd43{height:200px!important;padding:6px 18px 8px!important;border-radius:0!important;font-size:15px!important}
 #main .su43 .chs43{display:flex;flex-wrap:wrap;gap:6px;padding:4px 16px 0}
 #main .su43 .ch43{display:inline-flex;align-items:center;gap:6px;height:32px;min-height:0!important;padding:0 12px 0 10px!important;background:#272d37!important;border:1px solid #363e4b!important;border-radius:999px!important;color:#d0d6e0;font-size:13px!important;font-weight:500;cursor:pointer}
 #main .su43 .ch43 span{color:#d0d6e0}#main .su43 .ch43.nil span{color:#858e9c}
 #main .su43 .ch43:hover{background:#323a46!important}
 .cd43{display:inline-block;width:9px;height:9px;border-radius:50%;margin:0 3px}
 #main .su43 .rg43{display:flex;align-items:center;gap:8px;margin-top:14px;padding:8px 10px;background:#171b21;border-radius:6px;font-size:13px}
 #main .su43 .rg43 b{font-weight:600;color:#f2f4f7}#main .su43 .rg43 span{color:#858e9c}
 #main .su43 .ri43{gap:10px;min-height:44px!important;padding:8px 10px!important}
 #main .su43 .ri43>svg:first-child{flex:none}
 #main .su43 .ri43 .rm{flex:none;display:flex;gap:10px;font-size:12px;color:#858e9c;white-space:nowrap}
 #main .su43 .ri43 .rm em{font-style:normal;color:#a3acb9}
 #main .su43 .ri43 small.nr{color:#93c0ff}
 #main .su43 .thm43 .ts{display:inline-flex;align-items:center;gap:6px} }
.mn43{position:fixed;z-index:70;width:240px;padding:6px;background:#1c2129;border:1px solid #363e4b;border-radius:10px;box-shadow:0 8px 24px rgba(0,0,0,.45);font-family:inherit}
.mn43 .mh43{padding:6px 10px 8px;font-size:12px;font-weight:600;color:#858e9c}
.mn43 button{display:flex;align-items:center;gap:10px;width:100%;height:36px;padding:0 10px;background:none;border:0;border-radius:6px;color:#f2f4f7;font:500 14px/1 inherit;text-align:left;cursor:pointer}
.mn43 button:hover,.mn43 button:focus-visible{background:#272d37;outline:none}
.mn43 .mi{display:grid;place-items:center;width:18px}.mn43 .ml{flex:1}.mn43 button>svg{color:#93c0ff}
/* 9 Dec: polished status cards on Quick fixes */
#main .su43 .fs63{gap:12px;margin-bottom:16px}
#main .su43 .fc63{height:68px;padding:0 14px;gap:12px;background:#171b21;border:1px solid #232831;border-left:1px solid #232831;border-radius:10px}
#main .su43 .fc63 .ti43{width:36px;height:36px;border-radius:8px}
#main .su43 .fv63{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}
#main .su43 .fv63 small{font-size:12px;line-height:16px;font-weight:600;color:#858e9c}
#main .su43 .fv63 b{font-size:15px;line-height:20px;font-weight:600;color:#f2f4f7;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#main .su43 .pl63{flex:none;display:inline-flex;align-items:center;gap:4px;height:24px;padding:0 9px 0 7px;border-radius:999px;font-style:normal;font-size:12px;font-weight:600;background:#14532d66;color:#7ee2a8}
#main .su43 .fc63.bad .pl63{background:#4c0f1a99;color:#ff9aa6}
#main .su43 .fc63.up{border-color:#2a4580}#main .su43 .fc63.up .pl63{background:#16254499;color:#93c0ff}
#main .su43 .fc63.up:hover{background:#162544}
/* 7 Dec, minimal: one line per guide, plain icons (no tiles), no icon next to the guide title */
.su43 .gr43{min-height:44px!important;padding:6px 10px!important;gap:12px!important}
.su43 .gr43 small{display:none}.su43 .gr43 b{font-weight:500}.su43 .gr43.on b{font-weight:600}
.su43 .gr43 .ti43,.su43 .st43b .ti43{width:20px!important;height:20px!important;background:none!important}
.su43 .gh43 .ti43{display:none}.su43 .gh43{padding-top:0}
/* HAY-69 (9 Dec, Hayden: "thinner, maximise space"): a narrower guide column and shorter rows, so the video and steps get the room */
.su43 .gr43{min-height:36px!important;padding:4px 10px!important;gap:10px!important}
.su43 .sr43{height:36px}.su43 .sr43 input{height:34px}
.su43 .gc43{gap:6px}.su43 .sr43,.su43 .gl43{margin:0!important}.su43 .gr43 b{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
@media (min-width:900px){#main .su43{gap:8px}.su43 .hw43{grid-template-columns:256px minmax(0,1fr);gap:0}.su43 .gd43{padding-left:16px}}
@media (min-width:1500px){.su43 .hw43{grid-template-columns:280px minmax(0,1fr)}}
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
const GV43 = ['make-calls', 'call-back', 'log-a-lead', 'book-appraisal', 'appraisal-result', 'text-them', 'wrong-number', 'do-not-call', 'call-lists', 'pipeline', 'hand-over', 'buyers', 'plan-walk', 'messages', 'find-anyone', 'undo', 'report'];
const GI43 = ['phone', 'clock', 'lead', 'appr', 'star', 'msg', 'warn', 'ban', 'menu', 'house', 'users', 'filter', 'pin', 'msg', 'search', 'back', 'send'];
const GC43 = ['#2563eb', '#d97706', '#6366f1', '#16a34a', '#0d9488', '#0891b2', '#dc2626', '#b91c1c', '#3b82f6', '#16a34a', '#7c3aed', '#ca8a04', '#db2777', '#0891b2', '#4f46e5', '#64748b', '#e11d48'];
// guides, plus matching quick fixes when searching
function hits43(q){ q = (q || '').toLowerCase().trim();
  const g = HOW43.map(([t, , steps], i) => ({ t, steps, ic: GI43[i] || 'help', c: GC43[i] || '#2563eb', v: GV43[i] })).filter(x => !q || (x.t + ' ' + x.steps.join(' ')).toLowerCase().includes(q));
  const f = q ? FIX43.filter(([, t, x]) => (t + ' ' + x).toLowerCase().includes(q)).map(([, t, x, ic, c]) => ({ t, steps: [x], ic, c })) : [];
  return g.concat(f); }
const tile = (ic, c, cls = '', n = 18) => `<span class="ti43 ${cls}" style="--c:${c}" aria-hidden="true">${ic2(ic, n)}</span>`;
const TABS43 = [['how', 'help', 'How to', 'How to'], ['report', 'send', 'Report a problem', 'Report'], ['fix', 'warn', 'Quick fixes', 'Fixes'], ['news', 'star', 'What\'s new', 'New']]; window.TABS43 = TABS43;
const vid43 = x => x.v ? `<video class="vd43" src="media/howto/${x.v}.mp4" controls controlslist="nodownload noplaybackrate noremoteplayback" disablepictureinpicture disableremoteplayback muted playsinline loop preload="metadata" aria-label="Video: ${esc(x.t)}"></video>` : '';
const steps43 = x => x.steps.map((y, i) => `<div class="sp43s" style="--c:${x.c}"><span class="n">${i + 1}</span><span>${esc(y)}</span></div>`).join('');
const sub43 = x => x.steps.length === 1 ? 'Quick fix' : x.steps.length + ' steps';
const stuck43 = `<button class="st43b" onclick="su43ask()">${tile('send', '#dc2626', 's', 16)}Still stuck? Report it</button>`;
// the list of guides; on a phone the open one shows its steps under it
function list43(s){ const l = hits43(s.q), ph = !desk2(); if (!l.length) return `<div class="no43">No guide for that</div>${stuck43}`;
  const sel = ph ? l.find(x => x.t === s.gt) : (l.find(x => x.t === s.gt) || l[0]);
  return l.map(x => { const on = x === sel; return `<button class="gr43${on ? ' on' : ''}" style="--c:${x.c}" onclick="su43guide(${esc(JSON.stringify(x.t))})"${on ? ' aria-expanded="true"' : ph ? ' aria-expanded="false"' : ''}>${tile(x.ic, x.c)}<span class="t"><b>${esc(x.t)}</b><small>${sub43(x)}</small></span>${ic2('chev', 16)}</button>${ph && on ? `<div class="ex43">${vid43(x)}${steps43(x)}</div>` : ''}`; }).join(''); }
function detail43(s){ const l = hits43(s.q); if (!l.length) return ''; const x = l.find(y => y.t === s.gt) || l[0];
  return `<div class="gh43">${tile(x.ic, x.c, 'l', 26)}<h2>${esc(x.t)}</h2></div>${vid43(x)}<div class="sw43">${steps43(x)}<div class="fl"></div>${stuck43}</div>`; }
function howHTML(s){ const ph = !desk2();
  const search = `<label class="sr43">${ic2('search', 16)}<span class="vh43">Search the guides</span><input id="q43" type="search" placeholder="Search guides" value="${esc(s.q || '')}" oninput="su43find(this.value)" autocomplete="off"></label>`;
  return ph ? `<div class="hw43">${search}<div class="gl43" id="gl43">${list43(s)}</div>${stuck43}</div>`
    : `<div class="hw43"><div class="gc43">${search}<div class="gl43" id="gl43">${list43(s)}</div></div><div class="gd43" id="gd43">${detail43(s)}</div></div>`; }
// 9 Dec (Hayden: "like Linear"): the report is built like a Linear new issue. A title, more detail, then chips for
// what it is, where in the app, and how urgent, each opening a small menu. Urgency becomes the Linear priority.
const BARS43 = n => `<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">${[0, 1, 2].map(i => `<rect x="${2 + i * 4.5}" y="${10 - i * 3.5}" width="3" height="${4 + i * 3.5}" rx="1" fill="${i < n ? 'currentColor' : '#4b5260'}"/>`).join('')}</svg>`;
const URG43 = `<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><rect x="1" y="1" width="14" height="14" rx="3" fill="#f97316"/><path d="M8 4v5M8 11.5v.5" stroke="#fff" stroke-width="2" stroke-linecap="round"/></svg>`;
const dot43 = c => `<i class="cd43" style="background:${c}"></i>`;
const CHIP43 = [
  { key: 'kind', label: 'What is it', opts: [['problem', 'Problem', ic2('warn', 16), '#f87171'], ['idea', 'Idea', ic2('star', 16), '#fbbf24'], ['question', 'Question', ic2('help', 16), '#93c0ff']] },
  { key: 'screen', label: 'Where', opts: [['Calls', 'Calls', dot43('#3b82f6')], ['Leads', 'Leads', dot43('#22c55e')], ['Appraisals', 'Appraisals', dot43('#16a34a')], ['Listings', 'Listings', dot43('#0d9488')], ['Card drops', 'Card drops', dot43('#f59e0b')], ['Messages', 'Messages', dot43('#a855f7')], ['Stats', 'Stats', dot43('#06b6d4')], ['Settings', 'Settings', dot43('#94a3b8')], ['Something else', 'Something else', dot43('#636d7e')]] },
  { key: 'urg', label: 'How urgent', opts: [['low', 'Can wait', BARS43(1)], ['normal', 'Normal', BARS43(2)], ['urgent', 'Urgent', URG43]] }];
const chipVal43 = (c, s) => c.key === 'urg' ? (s.urg || 'normal') : c.key === 'screen' ? (s.screen || '') : s[c.key];
function chip43(c, s){ const v = chipVal43(c, s), o = c.opts.find(x => x[0] === v);
  return `<button class="ch43${o ? '' : ' nil'}" aria-haspopup="menu" aria-label="${c.label}: ${o ? o[1] : 'not set'}" onclick="su43menu('${c.key}',this)" style="${o && o[3] ? `color:${o[3]}` : ''}">${o ? o[2] : dot43('#636d7e')}<span>${o ? o[1] : c.key === 'screen' ? 'Where' : c.label}</span></button>`; }
window.su43menu = (key, btn) => { const was = document.getElementById('mn43') && mn43btn === btn; su43menuClose(); if (was) return;   // tapping the chip again closes it (HAY-103)
  mn43btn = btn; const c = CHIP43.find(x => x.key === key), s = st(), v = chipVal43(c, s), r = btn.getBoundingClientRect();
  const m = document.createElement('div'); m.id = 'mn43'; m.className = 'mn43'; m.setAttribute('role', 'menu'); m.style.left = Math.min(r.left, innerWidth - 248) + 'px'; m.style.top = (r.bottom + 6) + 'px';
  m.innerHTML = `<div class="mh43">${c.label}</div>` + c.opts.map(o => `<button role="menuitemradio" aria-checked="${o[0] === v}" onclick="su43chose('${key}','${o[0].replace(/'/g, '')}')"><span class="mi">${o[2]}</span><span class="ml">${o[1]}</span>${o[0] === v ? ic2('check', 16) : ''}</button>`).join('');
  document.body.appendChild(m);
  // opens upwards, above the chip (Hayden, 9 Dec: the chips sit at the bottom of the box); below only if there is no room above
  const h = m.offsetHeight; if (r.top - h - 6 >= 8) m.style.top = (r.top - h - 6) + 'px';
  const b = m.querySelector('[aria-checked="true"]') || m.querySelector('button'); b?.focus();
  m.addEventListener('keydown', e => { const bs = [...m.querySelectorAll('button')], i = bs.indexOf(document.activeElement);
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp'){ e.preventDefault(); bs[(i + (e.key === 'ArrowDown' ? 1 : bs.length - 1)) % bs.length].focus(); } });
  setTimeout(() => document.addEventListener('pointerdown', su43menuOut, true), 0); };
let mn43btn = null;
function su43menuOut(e){ if (!e.target.closest('#mn43') && !(mn43btn && mn43btn.contains(e.target))) su43menuClose(); }
window.su43menuClose = () => { document.getElementById('mn43')?.remove(); document.removeEventListener('pointerdown', su43menuOut, true); };
window.su43chose = (key, v) => { su43menuClose(); const s = st(); s.title = document.getElementById('tt43')?.value ?? s.title; s.what = document.getElementById('wh43')?.value ?? s.what; s[key] = v; su43draw(); };
document.addEventListener('keydown', e => { if (e.key === 'Escape' && document.getElementById('mn43')){ e.stopPropagation(); su43menuClose(); } }, true);
// Linear style status icons for the list of reports
const SI43 = {
  new: '<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6" fill="none" stroke="#858e9c" stroke-width="1.6" stroke-dasharray="2.2 2"/></svg>',
  seen: '<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6" fill="none" stroke="#f59e0b" stroke-width="1.6"/><path d="M8 4a4 4 0 0 1 0 8z" fill="#f59e0b"/></svg>',
  fixed: '<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="7" fill="#22c55e"/><path d="M5 8.2l2 2 4-4.2" fill="none" stroke="#0f1217" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  closed: '<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="7" fill="#636d7e"/><path d="M5.5 5.5l5 5M10.5 5.5l-5 5" stroke="#0f1217" stroke-width="1.8" stroke-linecap="round"/></svg>' };
const GROUP43 = [['seen', 'In progress'], ['new', 'Waiting'], ['fixed', 'Fixed'], ['closed', 'Closed']];
function reportHTML(s){ if (!s.screen) s.screen = fromScreen();
  // 9 Dec (HAY-64): only Problem, Idea, Question. The screen is filled in from where she came from; no severity row.
  const seg = (key, v, l, ic, k) => `<button class="${s[key] === v ? 'on' : ''}" style="--k:${k}" aria-pressed="${s[key] === v}" onclick="su43set('${key}','${v}')"><span class="k">${ic2(ic, 18)}</span>${l}</button>`;
  const ph = s.kind === 'idea' ? 'Your idea' : s.kind === 'question' ? 'Your question' : 'What went wrong?';
  const file = `<input type="file" id="fi43" accept="image/*" hidden onchange="su43file(this.files[0]);this.value=''">`;
  const kinds = `<div class="sg43" role="group" aria-label="What is it">${seg('kind', 'problem', 'Problem', 'warn', '#dc2626')}${seg('kind', 'idea', 'Idea', 'star', '#d97706')}${seg('kind', 'question', 'Question', 'help', '#2563eb')}</div>`;
  const area = `<label class="vh43" for="wh43">${ph}</label><textarea class="fd43" id="wh43" placeholder="${ph}" oninput="S.sup43.what=this.value;su43grow(this)" onkeydown="if((event.ctrlKey||event.metaKey)&&event.key==='Enter'){event.preventDefault();su43send()}">${esc(s.what)}</textarea>`;
  const pic = s.shot ? `<div class="im43"><img src="${s.shot}" alt="Your screenshot"><button onclick="S.sup43.shot=null;su43draw()" aria-label="Remove the screenshot" title="Remove">${ic2('x', 16)}</button></div>` : '';
  // 9 Dec (Hayden): on a computer, one composer box like a chat. The screenshot is an icon inside it (paste or drop
  // still work anywhere), Send is a round blue up arrow. The right side shows quick fixes until something is sent,
  // then the reports themselves as short conversations.
  // 9 Dec (Hayden): the box runs to the bottom of the screen. The chips sit on the bottom row beside Send. A screenshot
  // goes in through a quiet drop strip at the foot of the box (drop, paste or browse); once added it shows as a file
  // row with a small preview, its name and size, and a bin.
  const kb = n => n > 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB';
  const att = s.shot
    ? `<div class="fr43x"><img src="${s.shot}" alt=""><span class="fn"><b>${esc(s.shotName || 'Screenshot')}</b><small>${kb(s.shotSize || s.shot.length * 0.75)}</small></span><button class="rm" onclick="S.sup43.shot=null;su43draw()" aria-label="Remove the screenshot" title="Remove">${ic2('trash', 18)}</button></div>`
    : `<button class="dr43" onclick="document.getElementById('fi43').click()"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V4M7 9l5-5 5 5M4 15v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4"/></svg><span>Drop a screenshot here, paste it, or <u>browse</u></span></button>`;
  if (desk2()) return `<div class="rp43 cv43"><div class="fm43" id="rf43">
    <div class="cb43"><label class="vh43" for="tt43">Title</label><input id="tt43" class="tt43" placeholder="${s.kind === 'idea' ? 'Your idea in a few words' : s.kind === 'question' ? 'Your question' : 'What went wrong?'}" value="${esc(s.title || '')}" autocomplete="off" oninput="S.sup43.title=this.value" onkeydown="if(event.key==='Enter'){event.preventDefault();(event.ctrlKey||event.metaKey)?su43send():document.getElementById('wh43').focus()}">
    <label class="vh43" for="wh43">More detail</label><textarea class="fd43" id="wh43" placeholder="Add more detail…" oninput="S.sup43.what=this.value" onkeydown="if((event.ctrlKey||event.metaKey)&&event.key==='Enter'){event.preventDefault();su43send()}">${esc(s.what)}</textarea>
    <div class="at43">${att}</div>
    <div class="cbt43"><div class="chs43">${CHIP43.map(c => chip43(c, s)).join('')}</div><button class="cs43" id="sd43" onclick="su43send()" aria-label="Send to Hayden" title="Send (Ctrl Enter)">${ARROW43}</button></div></div>
    ${file}</div><aside class="rs43x" id="rs43" aria-live="polite"></aside></div>`;
  return `<div class="rp43"><div class="fm43" id="rf43">
    <div id="rb43" class="rb43"></div>
    ${kinds}${area}${pic}
    <div class="ac43"><button class="g" onclick="document.getElementById('fi43').click()">${ic2('plus', 16)}${s.shot ? 'New screenshot' : 'Screenshot'}</button><button class="p" id="sd43" onclick="su43send()">${ic2('send', 16)}Send to Hayden</button></div>
    ${file}</div>
    </div>`; }
const ver63 = () => Math.max(0, ...[...document.querySelectorAll('script[src],link[href]')].map(e => +(((e.getAttribute('src') || e.getAttribute('href') || '').match(/\?v=(\d+)/) || [])[1] || 0)));
// 9 Dec: the three status cards: a caption over the value, a status pill on the right
const CAP63 = { ver: 'App', net: 'Connection', v: 'Build' };
const cell63 = (k, ic, c, v, on) => `<div class="fc63${on === false ? ' bad' : on == null ? ' nil' : ''}" id="fc63_${k}">${tile(ic, c, 's', 16)}<span class="fv63"><small>${CAP63[k] || ''}</small><b>${v}</b></span>${on == null ? '' : `<i class="pl63">${ic2(on ? 'check' : 'x', 12)}${on ? 'OK' : 'Check'}</i>`}</div>`;
function fixHTML(){ const ph = !desk2();
  return `<div class="fq63">
    <div class="fs63" aria-live="polite">${cell63('ver', 'refresh', '#2563eb', 'Checking…')}${cell63('net', 'wifi', '#d97706', navigator.onLine ? 'Online' : 'Offline', navigator.onLine)}${cell63('v', 'star', '#94a3b8', 'Version ' + ver63())}</div>
    <div class="fx43">${FIX43.map(([k, t, x, ic, c, bi, bw, fn]) => `<div class="fr43">${tile(ic, c)}<div class="t"><b>${esc(t)}</b><p>${esc(x)}</p></div><button class="fb63" data-k="${k}" onclick="${fn}" aria-label="${esc(bw)}" title="${esc(bw)}">${ic2(bi, 16)}${ph ? '' : `<span>${esc(bw)}</span>`}</button></div>`).join('')}
    </div>
    ${ph ? '' : `<div class="sct43"><div class="sb43">Call screen keys</div><div class="kg63">${KEYG43.map(([h, ks]) => `<section><h3>${h}</h3>${ks.map(([k, w, c]) => `<div class="kr43"${c ? ` style="--k:${c}"` : ''}><kbd${c ? ' class="oc"' : ''}>${esc(k)}</kbd><span>${esc(w)}</span></div>`).join('')}</section>`).join('')}</div></div>`}</div>`; }
// status strip: is this the newest version? (the live page lists newer file numbers when an update is out)
async function check63(){ const el = document.getElementById('fc63_ver'); if (!el) return; const mine = ver63(); let live = mine;
  if (!DEMO) try { const t = await (await fetch('index.html?vc=' + Date.now(), { cache: 'no-store' })).text(); live = Math.max(0, ...[...t.matchAll(/\?v=(\d+)/g)].map(m => +m[1])); } catch { live = 0; }
  const e = document.getElementById('fc63_ver'); if (!e) return;
  e.outerHTML = live > mine ? `<button class="fc63 up" id="fc63_ver" onclick="location.reload()">${tile('refresh', '#2563eb', 's', 16)}<span class="fv63"><small>App</small><b>Update ready</b></span><i class="pl63">${ic2('refresh', 12)}Reload</i></button>`
    : cell63('ver', 'refresh', '#2563eb', live ? 'Up to date' : 'Not checked', live ? true : false); }
// Test: one small request; the button turns green or red, the strip follows
window.su63net = async b => { b.disabled = true; b.classList.remove('ok', 'no'); const w = b.innerHTML; b.innerHTML = ic2('wifi', 16) + (desk2() ? '<span>Testing…</span>' : '');
  const t0 = performance.now(); let ok = navigator.onLine;
  if (ok) try { if (DEMO) await new Promise(r => setTimeout(r, 300)); else await fetch('manifest.webmanifest?vc=' + Date.now(), { cache: 'no-store' }); } catch { ok = false; }
  const ms = Math.round(performance.now() - t0), word = ok ? (ms > 1500 ? 'Slow' : 'Online') : 'Offline';
  b.disabled = false; b.classList.add(ok ? 'ok' : 'no'); b.innerHTML = ic2(ok ? 'check' : 'x', 16) + (desk2() ? `<span>${word}</span>` : '');
  const c = document.getElementById('fc63_net'); if (c) c.outerHTML = cell63('net', 'wifi', '#d97706', word, ok && ms <= 1500);
  setTimeout(() => { if (b.isConnected){ b.classList.remove('ok', 'no'); b.innerHTML = w; } }, 4000); };
// Close all: shuts any sheet, pop up or overlay left open
window.su63close = b => { try { closeOv(); } catch {} document.querySelectorAll('.sh43,.upd6').forEach(x => x.remove());
  b.classList.add('ok'); b.innerHTML = ic2('check', 16) + (desk2() ? '<span>Closed</span>' : ''); setTimeout(() => { if (b.isConnected){ b.classList.remove('ok'); b.innerHTML = ic2('x', 16) + (desk2() ? '<span>Close all</span>' : ''); } }, 2500); };
function newsHTML(){
  // Linear style (9 Dec): title, a 16:9 stage with the first feature's screenshots, an intro of one or two
  // paragraphs, then each feature: heading, a paragraph, bold lead in points, where to find it, and its screenshots.
  const stage = it => `<div class="st43 n${it.img.length}${it.strip ? ' strip' : ''}${it.wide ? ' wide' : ''}${it.dp ? ' dp' : ''}"${it.w ? ` style="--w:${it.w}%"` : ''}>${it.img.map(n => `<img src="media/news/${esc(n)}.webp" alt="" loading="lazy">`).join('')}</div>`;
  const body = it => `<p>${esc(it.text)}</p>${it.points ? `<ul class="pt43">${it.points.map(([b, t]) => `<li><b>${esc(b)}.</b> ${esc(t)}</li>`).join('')}</ul>` : ''}${it.find ? `<p class="ny43">Try it: ${esc(it.find)}.${it.go ? ` <button onclick="go('${it.go}')">Open ${esc(it.find.split(',')[0])}</button>` : ''}</p>` : ''}`;
  return `<div class="nw43">${NEWS43.map((w, i) => { const [hero, ...rest] = w.items, intro = [].concat(w.intro);
    return `<section class="nd43" id="wk43_${i}"><div class="nl43${i === 0 ? ' on' : ''}"><span><i></i>${esc(w.date)}</span></div><div class="nb43">
    <h1>${esc(w.title)}</h1>${hero && hero.img ? stage(hero) : ''}${intro.map(p => `<p class="ni43x">${esc(p)}</p>`).join('')}
    ${hero ? `<article class="na43"><h2>${esc(hero.title)}</h2>${body(hero)}</article>` : ''}
    ${rest.map(it => `<article class="na43"><h2>${esc(it.title)}</h2>${body(it)}${it.img ? stage(it) : ''}</article>`).join('')}
    ${[['Improvements', w.small.filter(x => x[2] !== 'fix')], ['Fixes', w.small.filter(x => x[2] === 'fix')]].filter(g => g[1].length).map(([h, xs]) => `<details class="nf43"><summary>${h}<span>${xs.length}</span>${ic2('chev', 14)}</summary><ul>${xs.map(([a, x]) => `<li><span class="na">${esc(a)}</span>${esc(x)}</li>`).join('')}</ul></details>`).join('')}</div></section>`; }).join('')}</div>`; }

window.viewSupport = async function(){ const s = st(), m = $('#main'); if (!m) return; if (!TABS43.some(t => t[0] === s.tab)) s.tab = 'how'; const ph = !desk2();
  const body = s.tab === 'report' ? reportHTML(s) : s.tab === 'fix' ? fixHTML() : s.tab === 'news' ? newsHTML() : howHTML(s);
  m.classList.add('sup43'); m.innerHTML = `<div class="su43"><div class="tb43" role="tablist" aria-label="Support">${TABS43.map(([v, ic, l, sh]) => `<button role="tab" aria-selected="${s.tab === v}" class="${s.tab === v ? 'on' : ''}" onclick="su43set('tab','${v}')">${tile(ic, 'transparent', 's', 18)}<span>${ph ? sh : l}</span></button>`).join('')}</div><div class="bd43">${body}</div></div>`;
  try { localStorage.setItem('dp_news43', NEWS43[0].date); } catch {}
  const ta = document.getElementById('wh43'); if (ta) su43grow(ta);
  if (s.tab === 'report') listReports(); if (s.tab === 'fix') check63(); };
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
const STAT43 = { fixed: ['Fixed', '#22c55e'], seen: ['Seen', '#f59e0b'], new: ['Sent', '#93c0ff'], closed: ['Closed', '#858e9c'] };
// Option C (9 Dec, Hayden picked it from four): nothing about past reports shows until one is sent. Then one line sits
// above the form: "Hayden replied to …" in blue while a reply is unread, else a quiet "Sent to Hayden · N". It opens a
// side sheet with each report as a short conversation: what you sent, then Hayden's reply. Opening it marks replies read.
const seenKey43 = r => `${r.id}:${r.replied_at || (r.reply || '').length}`;
const seen43 = () => { try { return new Set(JSON.parse(localStorage.getItem('dp_sup_seen') || '[]')); } catch { return new Set(); } };
const short43 = (t, n = 44) => { t = String(t || '').replace(/\s+/g, ' ').trim(); return t.length > n ? t.slice(0, n - 1).trimEnd() + '…' : t; };
async function listReports(){ if (!document.getElementById('rb43') && !document.getElementById('rs43')) return;
  try { const { rows } = await sup('list'); st().rows = rows; drawLine43(); drawSide43(); if (document.getElementById('sh43')) su43open(); }
  catch (e) { box.innerHTML = ''; } }
function drawLine43(){ const box = document.getElementById('rb43'), rows = st().rows || []; if (!box) return;
  if (!rows.length){ box.innerHTML = ''; return; }
  const seen = seen43(), unread = rows.filter(r => r.reply && !seen.has(seenKey43(r)));
  box.innerHTML = unread.length
    ? `<button class="rl43b on" onclick="su43open()">${ic2('bell', 16)}<b>Hayden replied</b><span>to ${unread.length === 1 ? `“${esc(short43(unread[0].what))}”` : `${unread.length} reports`}</span>${ic2('chev', 16)}</button>`
    : `<button class="rl43b" onclick="su43open()">${ic2('msg', 16)}<b>Sent to Hayden</b><span>${rows.length}</span>${ic2('chev', 16)}</button>`; }
const KIND43 = { problem: ['Problem', '#c0354a'], idea: ['Idea', '#b45309'], question: ['Question', '#2563eb'] };
const when43 = t => t ? new Date(t).toLocaleString('en-AU', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', timeZone: 'Australia/Sydney' }) : '';
const thread43 = (r, unread) => { const [kl, kc] = KIND43[r.kind] || KIND43.problem, [sw, sc] = STAT43[r.status] || STAT43.new;
  return `<section class="th43${unread ? ' new' : ''}"><div class="thm43"><span class="tk" style="background:${kc}">${kl}</span><span class="ts" style="color:${sc}">${SI43[r.status] || SI43.new}${sw}</span>${r.screen ? `<span class="tw">${esc(r.screen)}</span>` : ''}</div>
    <div class="bu43 me"><p>${esc(r.what)}</p><small>You, ${when43(r.at)}</small></div>
    ${r.reply ? `<div class="bu43"><p>${esc(r.reply)}</p><small>Hayden${r.replied_at ? ', ' + when43(r.replied_at) : ''}</small></div>` : `<p class="tn43">Hayden hasn't replied yet.</p>`}</section>`; };
// the right side on a computer (9 Dec): a list of every report, one row each, newest first; tapping one opens its
// own conversation in the panel with a back arrow. Quick fixes sit below the list (alone until something is sent).
const fixes43 = () => `<h2>Quick fixes</h2><p class="rsub43">Most problems clear up with one of these.</p>${FIX43.map(f => `<div class="qf43">${tile(f[3], f[4], 's', 16)}<div><b>${esc(f[1])}</b><small>${esc(f[2])}</small></div></div>`).join('')}`;
window.su43pick = id => { st().open = id; drawSide43(); };
function drawSide43(){ const box = document.getElementById('rs43'); if (!box) return; const s = st(), rows = s.rows || [];
  if (!rows.length){ box.innerHTML = fixes43(); return; }
  const seen = seen43(), unread = r => r.reply && !seen.has(seenKey43(r)), open = rows.find(r => r.id === s.open);
  if (open){ box.innerHTML = `<button class="bk43 bka" onclick="su43pick(null)" aria-label="All reports">${ic2('back', 20)}</button>${thread43(open, false)}`;
    if (open.reply) try { seen.add(seenKey43(open)); localStorage.setItem('dp_sup_seen', JSON.stringify([...seen].slice(-200))); } catch {}
    drawLine43(); return; }
  const day = t => new Date(t).toLocaleDateString('en-AU', { day: 'numeric', month: 'short', timeZone: 'Australia/Sydney' });
  const row = r => { const u = unread(r), first = String(r.what || '').split('\n')[0];
    return `<button class="ri43${u ? ' new' : ''}" onclick="su43pick(${+r.id})">${SI43[r.status] || SI43.new}<span class="tx"><b>${esc(short43(first, 64))}</b>${u ? '<small class="nr">New reply from Hayden</small>' : r.reply ? `<small>Hayden: ${esc(short43(r.reply, 48))}</small>` : ''}</span>${u ? '<i class="ud" aria-label="New reply"></i>' : ''}<span class="rm">${r.screen ? `<em>${esc(r.screen)}</em>` : ''}${day(r.at)}</span></button>`; };
  box.innerHTML = `<h2>Your reports <span>${rows.length}</span></h2>${GROUP43.map(([k, l]) => { const g = rows.filter(r => (STAT43[r.status] ? r.status : 'new') === k); return g.length ? `<div class="rg43">${SI43[k]}<b>${l}</b><span>${g.length}</span></div>${g.map(row).join('')}` : ''; }).join('')}<div class="qfb43">${fixes43()}</div>`; }
window.su43open = () => { const rows = st().rows || []; let sh = document.getElementById('sh43');
  if (!sh){ sh = document.createElement('div'); sh.id = 'sh43'; sh.className = 'sh43'; sh.setAttribute('role', 'dialog'); sh.setAttribute('aria-modal', 'true'); sh.setAttribute('aria-label', 'Sent to Hayden'); document.body.appendChild(sh);
    sh.addEventListener('click', e => { if (e.target === sh) su43close(); }); }
  sh.innerHTML = `<div class="sp43"><div class="sph43"><h2>Sent to Hayden</h2><button class="x" onclick="su43close()" aria-label="Close">${ic2('x', 18)}</button></div><div class="spb43">${rows.map(r => { return thread43(r, false); }).join('')}</div></div>`;
  try { const s = seen43(); rows.forEach(r => r.reply && s.add(seenKey43(r))); localStorage.setItem('dp_sup_seen', JSON.stringify([...s].slice(-200))); } catch {}
  drawLine43(); requestAnimationFrame(() => sh.classList.add('in')); sh.querySelector('.x')?.focus(); };
window.su43close = () => { const sh = document.getElementById('sh43'); if (!sh) return; sh.classList.remove('in'); setTimeout(() => sh.remove(), 160); document.querySelector('.rl43b')?.focus(); };
document.addEventListener('keydown', e => { if (e.key === 'Escape' && document.getElementById('sh43')){ e.stopPropagation(); su43close(); } }, true);
// a screenshot: shrunk to at most 1600 wide so it sends quickly
window.su43file = f => { if (!f || !/^image\//.test(f.type)) return toast('That is not a picture'); const u = URL.createObjectURL(f), img = new Image();
  img.onload = () => { const k = Math.min(1, 1600 / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(u); const s = st(); s.what = document.getElementById('wh43')?.value ?? s.what; s.title = document.getElementById('tt43')?.value ?? s.title; s.shot = c.toDataURL('image/jpeg', 0.8); s.shotName = (f.name && !/^image\.(png|jpe?g)$/i.test(f.name)) ? f.name : 'Pasted screenshot'; s.shotSize = Math.round(s.shot.length * 0.75); su43draw(); };
  img.onerror = () => { URL.revokeObjectURL(u); toast('That picture could not be opened'); }; img.src = u; };
const ARROW43 = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7"/></svg>';
window.su43send = async () => { const s = st(); s.what = (document.getElementById('wh43')?.value || '').trim(); s.screen = s.screen || fromScreen();
  const tt = document.getElementById('tt43'); if (tt){ s.title = tt.value.trim(); }
  const text = tt ? [s.title, s.what].filter(Boolean).join('\n\n') : s.what;
  if (text.length < 3) { (tt || document.getElementById('wh43'))?.focus(); return toast(s.kind === 'problem' ? 'Write a line about what happened first' : 'Write a line first'); }
  const btn = document.getElementById('sd43'); if (btn){ btn.disabled = true; if (btn.classList.contains('cs43')) btn.classList.add('busy'); else btn.textContent = 'Sending…'; }
  const ver = Math.max(0, ...[...document.querySelectorAll('script[src],link[href]')].map(e => +(((e.getAttribute('src') || e.getAttribute('href') || '').match(/\?v=(\d+)/) || [])[1] || 0)));
  try { await sup('report', { kind: s.kind, how_bad: tt ? (s.urg || 'normal') : null, screen: s.screen, what: text, shot: s.shot,
      device: `${desk2() ? 'Computer' : 'Phone'}, ${innerWidth}x${innerHeight}, ${navigator.userAgent.slice(0, 120)}`, app_version: String(ver) });
    S.sup43 = { tab: 'report', kind: 'problem', bad: 'annoying', screen: '', what: '', shot: null, q: s.q, rows: s.rows }; su43draw();
    const ok = document.getElementById('sd43'); if (ok){ ok.classList.add('ok'); ok.innerHTML = ok.classList.contains('cs43') ? ic2('check', 20) : ic2('check', 16) + 'Sent'; setTimeout(() => { if (ok.isConnected){ ok.classList.remove('ok'); ok.innerHTML = ok.classList.contains('cs43') ? ARROW43 : ic2('send', 16) + 'Send to Hayden'; } }, 2500); } }
  catch (e) { if (btn){ btn.disabled = false; btn.classList.remove('busy'); btn.innerHTML = btn.classList.contains('cs43') ? ARROW43 : ic2('send', 16) + 'Send to Hayden'; } toast(e.message + '. Your words are kept, try again.'); } };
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
