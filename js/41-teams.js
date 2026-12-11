// ---------- Teams and handovers, and example messages (5 Dec) ----------
// The office is four teams. A lead can be handed from one team to another with the reason, a short brief, a note and files,
// and it lands in the other team's queue inside Messages. Anyone in that team can take it, send it back, or ask a question.
// This is a preview: the other agents are made up until they have Prospect logins, and handovers are kept on this device only.
// Files work the way Linear does it: drag onto the page, paste into a note, or type / and pick Attach files. Photos show inline,
// everything else is a small box with its name and size. Files stay on this device for now (uploads come with logins).
// Messages that are not connected yet show example chats, clearly marked, so the screen can be tried before connecting.
(function(){
const TM = [
  { id: 'seller', name: 'Seller prospecting', short: 'seller team', c: '#2563eb', people: ['Marlowe', 'Hayden'], does: 'Finds owners who might sell and gets them to an appraisal.' },
  { id: 'buyer', name: 'Buyer prospecting', short: 'buyer team', c: '#0d9488', people: ['Kate', 'Ben'], does: 'Looks after buyers and matches them to listings and off market homes.' },
  { id: 'sales', name: 'Sales agents', short: 'sales agents', c: '#15803d', people: ['Adam', 'Josh'], does: 'Appraise, list and sell. Own the vendor once the appraisal is booked.' },
  { id: 'pm', name: 'Property management', short: 'property team', c: '#db2777', people: ['Priya', 'Tom'], does: 'Rentals, landlords and tenants. Knows when leases end.' }];
const team = id => TM.find(t => t.id === id);
const teamOf = p => (TM.find(t => t.people.includes(p)) || {}).id || null;
const PEOPLE = TM.flatMap(t => t.people);
// why a lead is handed over, which team that goes to, and the brief that goes with it
const WHY = {
  buy: { t: 'Needs to buy first', team: 'buyer', f: ['where', 'size', 'budget', 'moving'] },
  appr: { t: 'Ready for an appraisal', team: 'sales', f: ['when', 'why'] },
  rent: { t: 'Wants to rent it out', team: 'pm', f: ['rent', 'free'] },
  sell: { t: 'Has a home to sell first', team: 'seller', f: ['addr', 'value'] },
  other: { t: 'Something else', team: null, f: [] },
  miss: { t: 'Missed out on a listing', team: 'buyer', f: ['offered', 'want', 'budget'] },
  land: { t: 'Landlord thinking of selling', team: 'seller', f: ['lease', 'tenant', 'rentnow'] },
  portal: { t: 'Portal enquiry', team: 'buyer', f: ['listing', 'said'] } };
const PICK = ['buy', 'appr', 'rent', 'sell', 'other'];
const agoT = t => { const a = ago(t); return a === 'just now' ? a : a + ' ago'; };
const LBL = { where: 'Suburbs', size: 'Size', budget: 'Budget', moving: 'When they want to move', when: 'Best time to ring', why: 'Why they might sell', rent: 'Rent they hope for',
  free: 'Free from', addr: 'Their address', value: 'What they think it is worth', offered: 'What they offered', want: 'What they want next', lease: 'Lease ends', tenant: 'Tenant',
  rentnow: 'Rent now', listing: 'Asked about', said: 'They wrote' };
const ROUTES = [['seller', 'buyer', 'Wants to sell but must buy first', 'Suburbs, size, budget, when they want to move. Their sale waits on it.'],
  ['buyer', 'seller', 'Buyer has a home to sell first', 'Their address and what they think it is worth.'],
  ['seller', 'sales', 'Appraisal booked', 'Why they might sell, best time to ring, every call so far.'],
  ['sales', 'buyer', 'Missed out on a listing', 'What they offered and what they want next.'],
  ['sales', 'pm', 'Owner wants to rent it out instead', 'Rent they hope for and when it is free.'],
  ['pm', 'seller', 'Landlord thinking of selling', 'Lease end date, tenant staying or going, rent now.']];

// ---------- saved on this device ----------
const KEY = 'dp_tm1', B = {}, CF = {};   // B: files picked this session (opened from memory), CF: files waiting in a note box
// example photos and documents, drawn on the device so every example file opens
function hash(t){ let x = 0; for (const c of String(t)) x = (x * 31 + c.charCodeAt(0)) >>> 0; return x; }
function photo(id, w){ try { const c = document.createElement('canvas'), h = Math.round(w * 0.66), g = c.getContext('2d'), k = hash(id);
  const pick = a => a[k % a.length], wall = pick(['#e8e1d3', '#d9d4cc', '#f1ece2', '#cfd8dc', '#e6d5c3']), roof = pick(['#7a4b3a', '#4a5560', '#8a5a44', '#5b4636']);
  c.width = w; c.height = h; g.fillStyle = pick(['#9cc3e6', '#a9cbe8', '#8fb8de']); g.fillRect(0, 0, w, h * 0.62); g.fillStyle = pick(['#6f9a5b', '#7aa463', '#5f8c50']); g.fillRect(0, h * 0.62, w, h);
  const x0 = w * 0.24, x1 = w * 0.76, top = h * 0.36, bot = h * 0.78; g.fillStyle = wall; g.fillRect(x0, top, x1 - x0, bot - top);
  g.fillStyle = roof; g.beginPath(); g.moveTo(x0 - w * 0.04, top + 4); g.lineTo(w / 2, h * 0.12); g.lineTo(x1 + w * 0.04, top + 4); g.closePath(); g.fill();
  g.fillStyle = '#4a5a6a'; g.fillRect(w * 0.46, h * 0.55, w * 0.08, bot - h * 0.55); g.fillStyle = '#bcd7ef'; g.fillRect(w * 0.3, h * 0.45, w * 0.1, h * 0.1); g.fillRect(w * 0.6, h * 0.45, w * 0.1, h * 0.1);
  return c.toDataURL('image/jpeg', 0.78); } catch { return null; } }
function pdf(title, lines){ const esc2 = t => String(t).replace(/[\\()]/g, m => '\\' + m);
  let body = `BT /F1 20 Tf 60 770 Td (${esc2(title)}) Tj /F1 12 Tf`; lines.forEach(l => { body += ` 0 -24 Td (${esc2(l)}) Tj`; }); body += ' ET';
  const objs = ['<</Type/Catalog/Pages 2 0 R>>', '<</Type/Pages/Kids[3 0 R]/Count 1>>', '<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Contents 4 0 R/Resources<</Font<</F1 5 0 R>>>>>>',
    `<</Length ${body.length}>>\nstream\n${body}\nendstream`, '<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>'];
  let out = '%PDF-1.4\n', offs = []; objs.forEach((o, i) => { offs.push(out.length); out += `${i + 1} 0 obj\n${o}\nendobj\n`; });
  const x = out.length; out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n` + offs.map(o => String(o).padStart(10, '0') + ' 00000 n \n').join('') + `trailer\n<</Size ${objs.length + 1}/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`;
  return new Blob([out], { type: 'application/pdf' }); }
function seed(){ const n = Date.now(), m = 60e3, h = 60 * m;
  const f = (id, name, size, type) => { const o = { id, name, size, type, ex: 1 }; if (/^image\//.test(type)) o.thumb = photo(id, 360); return o; };
  const PDF = 'application/pdf', JPG = 'image/jpeg';
  return [
    { id: 'hx1', person: 'Peter Walsh', addr: '12 Lachlan St, Bulli', phone: '0438 220 615', from: 'Marlowe', fromTeam: 'seller', toTeam: 'buyer', to: 'Kate', why: 'buy',
      brief: { where: 'Austinmer, Thirroul', size: '3 bed or more', budget: 'Up to $1.4m, pre approved', moving: 'By March' },
      note: "Won't list Lachlan St until they find something. Jo loves the Austinmer end, close to the school. Pre approval attached.",
      files: [f('fx1', 'Pre approval, Westpac.pdf', 184e3, PDF), f('fx2', 'Appraisal notes 1 Dec.pdf', 96e3, PDF)],
      keep: 'keeps selling 12 Lachlan St, appraised at $1.15m to $1.2m', at: n - 70 * m, state: 'waiting', thread: [] },
    { id: 'hx2', person: 'Chloe and Sam Park', addr: 'Renting in Woonona', phone: '0412 330 118', from: 'Adam', fromTeam: 'sales', toTeam: 'buyer', to: 'Ben', why: 'miss',
      brief: { offered: '$1.28m on 9 Point St', want: 'Similar, Thirroul or Austinmer', budget: 'Up to $1.3m' }, note: 'Lovely couple, missed out by $15k. Keen to move fast.',
      files: [], at: n - 25 * m, state: 'waiting', thread: [] },
    { id: 'hx3', person: 'Dev Patel', addr: '', phone: '0400 118 552', from: 'realestate.com.au', fromTeam: null, toTeam: 'buyer', to: 'Kate', why: 'portal',
      brief: { listing: '22 Railway St, Thirroul', said: 'Is there a contract I can see? First home buyer.' }, note: '', files: [], at: n - 6 * m, state: 'waiting', thread: [] },
    { id: 'hx4', person: 'Helen Moore', addr: '5 Sea St, Austinmer', phone: '0421 554 090', from: 'Priya', fromTeam: 'pm', toTeam: 'seller', to: 'Marlowe', why: 'land',
      brief: { lease: 'Ends 14 March', tenant: 'Leaving at the end of the lease', rentnow: '$780 a week' },
      note: 'Helen asked what it might sell for now the tenants are going. She has two other rentals with us, so go gently.',
      files: [f('fx3', 'Lease, 5 Sea St.pdf', 420e3, PDF), f('fx9', '5 Sea St front.jpg', 260e3, JPG)], keep: 'keeps managing 5 Sea St until the lease ends', at: n - 40 * m, state: 'waiting', thread: [] },
    { id: 'hx5', person: 'Janet Roberts', addr: '9 Point St, Thirroul', phone: '0418 702 551', from: 'Marlowe', fromTeam: 'seller', toTeam: 'sales', to: 'Adam', why: 'appr',
      brief: { when: 'Weekday mornings', why: 'Downsizing, the kids have left' }, note: 'Wants Adam to ring, she met him at an open home.', files: [],
      at: n - 26 * h, state: 'taken', by: 'Adam', takenAt: n - 25 * h,
      thread: [{ who: 'Adam', text: 'Booked the appraisal for Tue 10am. @Marlowe thanks, she was lovely on the phone.', at: n - 3 * h, files: [f('fx4', 'Front of 9 Point St.jpg', 230e3, JPG)] }] },
    { id: 'hx6', person: 'Graham Lee', addr: '31 Princes Hwy, Corrimal', phone: '0433 901 227', from: 'Marlowe', fromTeam: 'seller', toTeam: 'buyer', to: 'Ben', why: 'buy',
      brief: { where: 'Corrimal', size: '2 bed', budget: 'Up to $850k', moving: 'Not sure' }, note: 'Might want to buy before he sells.', files: [],
      at: n - 50 * h, state: 'back', by: 'Ben', backAt: n - 5 * h, backWhy: "Not for our team. He's renting now and not buying yet. Back to you for the sale.", thread: [] },
    { id: 'hx7', person: 'Rob and Lisa Chen', addr: 'Buying in Austinmer', phone: '0415 662 308', from: 'Kate', fromTeam: 'buyer', toTeam: 'seller', to: 'Hayden', why: 'sell',
      brief: { addr: '7 Organ St, Thirroul', value: 'They hope $1.6m' }, note: 'They have made an offer on 8 Moore St subject to selling Organ St. Need an appraisal this week if we can.',
      files: [f('fx5', 'Offer, 8 Moore St.pdf', 150e3, PDF)], keep: 'keeps their purchase of 8 Moore St', at: n - 15 * m, state: 'waiting', thread: [] },
    { id: 'hx8', person: 'Nick Bauer', addr: '14 Hill View Cl, Tarrawanna', phone: '0427 190 664', from: 'Josh', fromTeam: 'sales', toTeam: 'pm', to: 'Priya', why: 'rent',
      brief: { rent: 'About $800 a week', free: 'Mid January' }, note: 'Decided not to sell for now, wants it rented instead.', files: [],
      at: n - 30 * h, state: 'taken', by: 'Priya', takenAt: n - 28 * h,
      thread: [{ who: 'Priya', text: 'Rent appraisal done, $820 to $850 a week. @Josh he is happy and signing on Monday.', at: n - 4 * h, files: [f('fx6', '14 Hill View Cl.jpg', 280e3, JPG), f('fx7', 'Rental appraisal, Hill View Cl.pdf', 210e3, PDF)] },
        { who: 'Josh', text: 'Legend, thanks Priya.', at: n - 3.5 * h, files: [] }] },
    { id: 'hx9', person: 'Mary O\'Neill', addr: '3 Moore St, Austinmer', phone: '0402 118 744', from: 'Hayden', fromTeam: 'seller', toTeam: 'sales', to: 'Josh', why: 'appr',
      brief: { when: 'After 3pm', why: 'Moving closer to her daughter in Sydney' }, note: 'Owned 27 years. Wants a straight answer on price.', files: [],
      at: n - 74 * h, state: 'done', by: 'Josh', takenAt: n - 73 * h, thread: [{ who: 'Josh', text: 'Appraisal done Thursday, she is listing with us in February.', at: n - 26 * h, files: [] }] },
    { id: 'hx10', person: 'Tom Fraser', addr: '22 Lawrence Hargrave Dr, Austinmer', phone: '0431 554 210', from: 'Marlowe', fromTeam: 'seller', toTeam: 'pm', to: 'Tom', why: 'rent',
      brief: { rent: 'Not sure, wants a figure', free: 'February' }, note: 'Moving to Brisbane for work for two years, would rather rent than sell.', files: [],
      keep: 'keeps their side and follows this', at: n - 3 * h, state: 'waiting', thread: [] },
    { id: 'hx11', person: 'Ellie Watts', addr: '18 Farrell Rd, Bulli', phone: '0409 776 312', from: 'Marlowe', fromTeam: 'seller', toTeam: 'buyer', to: 'Kate', why: 'buy',
      brief: { where: 'Thirroul or Bulli', size: '2 bed with a yard', budget: 'Up to $1m', moving: 'Before Easter' }, note: 'Downsizing from Farrell Rd. Has a dog, needs a yard.', files: [],
      keep: 'keeps selling 18 Farrell Rd', at: n - 52 * h, state: 'taken', by: 'Kate', takenAt: n - 51 * h,
      thread: [{ who: 'Kate', text: '@Marlowe does she need to sell Farrell Rd before she buys, or has she got finance sorted?', at: n - 2 * h, files: [] }] },
    { id: 'hx12', person: 'Sue Patterson', addr: '40 Park Rd, Bulli', phone: '0420 334 981', from: 'Tom', fromTeam: 'pm', toTeam: 'seller', to: 'Hayden', why: 'land',
      brief: { lease: 'Ends 30 April', tenant: 'Staying, would like to buy it', rentnow: '$690 a week' }, note: 'The tenant asked if Sue would sell to them. Worth a chat with both.',
      files: [f('fx8', 'Lease, 40 Park Rd.pdf', 390e3, PDF)], keep: 'keeps managing 40 Park Rd', at: n - 20 * h, state: 'taken', by: 'Hayden', takenAt: n - 19 * h,
      thread: [{ who: 'Hayden', text: 'Spoke to Sue, she is open to it. Meeting both on Wednesday. @Tom can you send me the bond details?', at: n - 6 * h, files: [] }] },
    { id: 'hx13', person: 'Jack Liu', addr: '', phone: '0433 220 987', from: 'domain.com.au', fromTeam: null, toTeam: 'buyer', to: 'Ben', why: 'portal',
      brief: { listing: '8 Moore St, Austinmer', said: 'Can I inspect before Saturday? Cash buyer.' }, note: '', files: [], at: n - 2 * m, state: 'waiting', thread: [] }]; }
function st(){ if (S.teams41) return S.teams41; let o = null; try { o = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch {}
  if (!o || !Array.isArray(o.hos)) o = { v: 2, as: 'Marlowe', hos: seed(), seen: {} };
  else if (o.v !== 2) o = { v: 2, as: o.as || 'Marlowe', hos: o.hos.filter(h => !/^hx/.test(h.id)).concat(seed()), seen: {} };   // more examples (5 Dec), handovers you made stay
  o.seen = o.seen || {}; S.teams41 = o; return o; }
function save(){ try { localStorage.setItem(KEY, JSON.stringify(S.teams41)); } catch { toast('This device is out of room. Remove some example files.'); } }
const me = () => st().as, myTeam = () => teamOf(me());
const ho = id => st().hos.find(h => h.id === id);
const seenK = h => me() + ':' + h.id;
const ago = t => { const m = Math.max(0, Math.round((Date.now() - t) / 60e3)); if (m < 1) return 'just now'; if (m < 60) return m + 'm'; const h = Math.floor(m / 60);
  if (h < 24) return h + 'h' + (m % 60 ? ' ' + (m % 60) + 'm' : ''); const d = Math.round(h / 24); return d + (d === 1 ? ' day' : ' days'); };
const size = b => !b ? '' : b < 1e3 ? b + ' B' : b < 1e6 ? Math.round(b / 1e3) + ' KB' : (Math.round(b / 1e5) / 10) + ' MB';
const kind = f => { const x = (String(f.name).split('.').pop() || '').toUpperCase(); return /^image\//.test(f.type) ? (x === 'JPEG' ? 'JPG' : x.slice(0, 4) || 'IMG') : x.slice(0, 4) || 'FILE'; };
const ini = n => String(n || '?').split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase();
const dot = id => `<i class="dt41" style="background:${(team(id) || {}).c || '#636b79'}"></i>`;
const fromTxt = h => h.fromTeam ? `${h.from}, ${team(h.fromTeam).short}` : `From ${h.from}`;
// what each person in a team already has waiting, so the next one goes to whoever has fewest
function nextUp(tid){ const t = team(tid); if (!t) return null; const c = p => st().hos.filter(h => h.state === 'waiting' && h.to === p).length;
  return t.people.slice().sort((a, b) => c(a) - c(b))[0]; }
function ib(){ S.ib = S.ib || { view: 'needs', sel: null, all: false, open: { c: true }, draft: '', done: DEMO ? JSON.parse(ls15('dp_ibdone') || '{}') : {} }; return S.ib; }
function goView(v, extra){ const i = ib(); i.view = v; Object.assign(i, extra || {}); if (S.tab === 'messages') render(); else go('messages'); }
window.ho41open = id => { const h = ho(id); if (!h) return toast('That handover is gone'); closeOv(); goView('ho', { ho: id }); };
window.tm41go = (v, t) => goView(v, t ? { team: t } : {});
window.as41 = p => { st().as = p; save(); const i = ib(); if (i.view === 'tq') i.team = teamOf(p); toast('Viewing as ' + p); render(); };

// ---------- what needs this person ----------
function needs(){ const s = st(), p = me(), t = myTeam(), out = [];
  s.hos.forEach(h => { const seen = +(s.seen[seenK(h)] || 0);
    if (h.state === 'waiting' && h.toTeam === t && h.from !== p) out.push({ h, k: h.to === p ? 'Handed to you' : 'Handed to your team', at: h.at, x: `${fromTxt(h)}. ${WHY[h.why].t}` });
    if (h.from === p && h.state === 'back' && h.backAt > seen) out.push({ h, k: 'Sent back', at: h.backAt, x: `${h.by}: ${h.backWhy}` });
    if (h.from === p && h.state === 'taken' && h.takenAt > seen) out.push({ h, k: 'Taken', at: h.takenAt, x: `${h.by} has it now` });
    h.thread.forEach(n => { if (n.who && n.who !== p && n.at > seen && new RegExp('@' + p + '\\b', 'i').test(n.text || '')) out.push({ h, k: 'Mentioned you', at: n.at, x: `${n.who}: ${n.text}` }); }); });
  const one = {}; out.forEach(x => { if (!one[x.h.id] || x.at > one[x.h.id].at) one[x.h.id] = x; }); return Object.values(one).sort((a, b) => b.at - a.at); }
const queue = tid => st().hos.filter(h => h.toTeam === tid && h.state === 'waiting').sort((a, b) => a.at - b.at);

// ---------- styles ----------
(function css(){ if (document.getElementById('css41')) return; const s = document.createElement('style'); s.id = 'css41'; s.textContent = `
.dt41{display:inline-block;width:8px;height:8px;border-radius:999px;flex:none}
.ex41{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px 16px;padding:8px 24px;background:#1a1f26;border-bottom:1px solid #2c333d;font-size:13px;line-height:18px;color:var(--t2)}
.ex41 b{color:var(--t1)}.ex41 div{display:flex;gap:12px;align-items:center}
.il>.ex41{margin:0 2px 10px;padding:10px 12px;border:1px solid #2c333d;border-radius:8px}
.two41{display:flex;gap:4px}.two41 .rw{flex:1 1 0;min-width:0;padding:0 8px;gap:8px}.two41 .rw .nm{overflow:visible}
@media (min-width:900px){.two41 .rw svg{display:none}.two41 .rw{font-size:13px}}
.as41{display:flex;align-items:center;gap:8px;white-space:nowrap;font-size:12px;font-weight:600;color:var(--t3)}
.tb41{padding:10px 24px;border-bottom:1px solid var(--line2);background:var(--panel)}.tb41 .seg{display:inline-flex;max-width:100%;overflow-x:auto}
.as41 select{height:32px;min-height:0;border-radius:4px;background:#1a1f26;border:1px solid #2c333d;color:var(--t1);font-size:13px;padding:0 6px}
.ms41{flex:1;min-height:0;overflow-y:auto;padding:20px 24px;display:flex;flex-direction:column;gap:14px}
.pv41{font-size:12px;line-height:16px;color:var(--t3)}
.q41{width:100%;display:flex;flex-direction:column;align-items:stretch;gap:4px;padding:14px 24px;border:0;border-bottom:1px solid var(--line2);border-radius:0;background:none;color:var(--t1);text-align:left;cursor:pointer}
.q41:hover{background:var(--sub)}
.ms41.ls41{padding:0;gap:0}.ls41>.pv41,.ls41>.note,.ls41>.ev41,.ls41>.lh41s{padding:14px 24px;margin:0}.ls41>.lh41s{font-size:13px;font-weight:600;color:var(--t2);border-bottom:1px solid var(--line2)}
.ib15 .ms .act{margin:0;padding:14px 24px;border:0;border-bottom:1px solid var(--line2);border-radius:0;background:none}.ib15 .ms .act:hover{background:var(--sub)}.q41 .r41{display:flex;align-items:center;gap:8px}.q41 b{font-size:14px}.q41 .w41{margin-left:auto;font-size:12px;font-weight:600;color:var(--t3);white-space:nowrap}
.q41 .w41.lt41{color:var(--warn)}.q41 .x41{font-size:13px;line-height:18px;color:var(--t2)}
.chp41{display:inline-flex;align-items:center;height:22px;padding:0 8px;border-radius:4px;background:#2a303a;font-size:12px;font-weight:600;color:var(--t2);white-space:nowrap}
.chp41.ok41{color:var(--good)}.chp41.bk41{color:var(--bad)}
.bf41{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:0;margin:0 -24px;border-top:1px solid var(--line2);border-bottom:1px solid var(--line2)}
.bf41 div{padding:10px 24px;min-width:0;border-left:1px solid var(--line2)}.bf41 div:first-child{border-left:0}.bf41 dt{font-size:12px;font-weight:600;color:var(--t3)}.bf41 dd{margin:2px 0 0;font-size:14px;overflow-wrap:anywhere}
.ev41{display:flex;gap:10px;font-size:13px;line-height:18px;color:var(--t2)}.ev41 .dt41{margin-top:4px}.ev41 .tm41{margin-left:auto;font-size:12px;color:var(--t3);white-space:nowrap;padding-left:12px}
.nt41{display:flex;gap:10px}.nt41 .av41{flex:0 0 28px;height:28px;border-radius:999px;background:#2a303a;color:#fff;font-size:12px;font-weight:700;display:flex;align-items:center;justify-content:center}
.nt41 .bd41{flex:1;min-width:0;padding:2px 0 0}
.nt41 .hd41{font-size:12px;font-weight:600;color:var(--t3);margin-bottom:2px}.nt41 .tx41{font-size:14px;line-height:20px;white-space:pre-wrap;overflow-wrap:anywhere}
.mn41{color:var(--accT);font-weight:600}
.fs41{display:flex;flex-wrap:wrap;gap:8px;margin-top:8px}.fs41:empty{display:none}
.fl41{display:inline-flex;align-items:center;gap:8px;height:32px;max-width:100%;padding:0 10px;border-radius:4px;border:1px solid #2c333d;background:#2a303a;color:var(--t1);font-size:13px;cursor:pointer}
.fl41 .k41{flex:none;min-width:28px;height:20px;padding:0 4px;border-radius:4px;background:#1a1f26;color:var(--t2);font-size:12px;font-weight:600;line-height:20px;text-align:center}
.fl41 .n41{min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.fl41 .z41{font-size:12px;color:var(--t2);flex:none}
.fl41 .rm41{flex:none;width:24px;height:24px;margin-right:-6px;border:0;border-radius:4px;background:none;color:var(--t2);cursor:pointer;padding:0;display:flex;align-items:center;justify-content:center}
.im41{position:relative;width:132px;height:92px;border-radius:8px;overflow:hidden;border:1px solid #2c333d;background:#2a303a;cursor:pointer;padding:0}
.im41 img{width:100%;height:100%;object-fit:cover;display:block}.im41 span{position:absolute;left:0;right:0;bottom:0;padding:4px 6px;background:color-mix(in srgb,var(--base) 88%,transparent);color:#fff;font-size:12px;text-align:left;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.cp41{position:relative;padding:4px 24px 18px}.cp41 .bx41{border:1px solid #636b79;border-radius:4px;background:#1a1f26}
.cp41 textarea,.ta41{display:block;width:100%;box-sizing:border-box;resize:none;padding:12px 14px;border:0;background:transparent;color:var(--t1);font:inherit;font-size:14px;min-height:60px;outline:none}
.ta41{border:1px solid #636b79;border-radius:8px;background:#1a1f26;min-height:64px}
.cp41 .fs41{margin:0;padding:0 10px 8px}
.cb41{display:flex;gap:8px;align-items:center;padding:6px 8px 6px 10px;border-top:1px solid var(--line2)}.cb41 span{font-size:12px;color:var(--t3);flex:1;min-width:0}
.ib41{height:32px;padding:0 10px;border-radius:8px;border:1px solid #636b79;background:transparent;color:var(--t1);font-size:13px;font-weight:600;cursor:pointer;display:inline-flex;align-items:center;gap:6px}
.mu41{position:absolute;left:24px;bottom:100%;margin-bottom:4px;width:260px;padding:6px;border-radius:8px;background:#1a1f26;border:1px solid #2c333d;box-shadow:0 8px 24px rgba(0,0,0,.45);z-index:3}
.mu41 button{display:flex;align-items:center;gap:10px;width:100%;padding:8px;border:0;border-radius:4px;background:none;color:var(--t1);font-size:14px;text-align:left;cursor:pointer}
.mu41 button:hover,.mu41 button.on{background:#162544}.mu41 small{margin-left:auto;font-size:12px;color:var(--t2)}
.dz41{outline:2px dashed var(--accT);outline-offset:-8px}
.dz41::after{content:attr(data-dz41);position:absolute;inset:8px;display:flex;align-items:center;justify-content:center;border-radius:8px;background:rgba(22,37,68,.92);color:#f2f4f7;font-size:20px;font-weight:700;z-index:20;pointer-events:none}
.tc41{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:0;border-bottom:1px solid var(--line2)}
.tc41 button{display:flex;flex-direction:column;align-items:flex-start;justify-content:flex-start;gap:8px;padding:16px 24px;border:0;border-right:1px solid var(--line2);border-radius:0;background:none;color:var(--t1);text-align:left;cursor:pointer;min-width:0}
.tc41 button:last-child{border-right:0}.tc41 button:hover{background:var(--sub)}.tc41 b{display:flex;align-items:center;gap:8px;font-size:14px}.tc41 p{margin:0;font-size:13px;line-height:18px;color:var(--t2)}.tc41 small{font-size:12px;font-weight:600;color:var(--t3)}
.rt41{border-bottom:1px solid var(--line2)}
.rt41 div{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1.1fr) minmax(0,1.4fr) minmax(0,2fr);gap:12px;align-items:center;padding:10px 24px;border-top:1px solid var(--line2);font-size:13px;line-height:18px}
.rt41 div:first-child{border-top:0;font-size:12px;font-weight:600;color:var(--t3)}.rt41 span{display:flex;align-items:center;gap:6px;min-width:0}.rt41 .g41{color:var(--t2)}
.h41 h3{margin:0;padding:18px 24px 10px;font-size:14px}
.tl41{display:flex;flex-wrap:wrap;align-items:center;gap:10px;margin-top:12px;font-size:14px;line-height:20px}
.tl41 b+select,.tl41 span+select+select{margin-left:auto}
.tl41 select{height:36px;min-height:0;width:auto;max-width:100%;border-radius:8px;background:#2a303a;border:1px solid #636b79;color:var(--t1);font-size:13px;padding:0 8px}
.ck41{display:flex!important;flex-direction:row!important;gap:10px;align-items:center;margin-top:12px;font-size:14px;line-height:20px;font-weight:400;color:var(--t1);cursor:pointer}.ck41 input{width:24px!important;height:24px!important;min-height:0!important;margin:2px 0 0!important;accent-color:var(--acc);flex:none}
.af41{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-top:8px}.af41 span{font-size:12px;color:var(--t3)}
.lh41{display:flex;align-items:center;gap:8px;width:100%;margin:8px 0 0;padding:8px 10px;border-radius:8px;border:1px solid var(--line2);background:#1a1f26;color:var(--t1);font-size:13px;text-align:left;cursor:pointer}
.lh41 em{margin-left:auto;font-style:normal;font-size:12px;font-weight:600;color:var(--accT);white-space:nowrap}
.ib15 .ic{position:relative}
@media (min-width:900px){.ib15 .il .sec{margin-top:10px}.ib15 .il .sec>button{height:24px}.ib15.t41{grid-template-rows:minmax(0,1fr)}.ib15.t41 .ic{min-height:0}}
.ib15 .bf41{display:grid;flex-direction:row;gap:0}.ib15 .bf41 dd{margin:2px 0 0}
.wc41{display:flex;flex-wrap:wrap;gap:8px}.wc41 button{display:inline-flex;align-items:center;gap:6px;height:36px;padding:0 8px 0 10px;font-size:13px!important;border-radius:8px;border:1px solid var(--line2);background:var(--rowbg);color:var(--t1);font-size:14px;font-weight:600;cursor:pointer}
.wc41 button.on{border-color:#2563eb;background:#162544}.wc41 .kb2{min-width:20px;height:20px;font-size:12px;padding:0 4px}
.hs41{scroll-margin-top:96px;position:relative;margin:12px 0;padding:14px 0 16px;border-top:1px solid #2c333d;border-bottom:1px solid #2c333d}
.hh41b{display:flex;align-items:center;gap:12px}.hh41b b{font-size:16px;flex:1;min-width:0}
.hb41{display:flex;gap:8px;margin-top:14px}.hb41 .b2{flex:1}
.lb41{max-width:100%;max-height:70vh;display:block;margin:0 auto;border-radius:8px}
@media (max-width:899px){.ms41{padding:16px}.bf41{margin:0 -16px}.bf41 div{padding:10px 16px}.q41,.ib15 .ms .act{padding:14px 16px}.tc41 button,.rt41 div,.h41 h3,.ls41>.pv41,.ls41>.note,.ls41>.ev41,.ls41>.lh41s{padding-left:16px;padding-right:16px}.cp41{padding:4px 16px 16px}.rt41 div{grid-template-columns:1fr 1fr}.rt41 div:first-child{display:none}.rt41 .w2x41{grid-column:1/-1}}
`; document.head.appendChild(s); })();

// ---------- files ----------
const fileInput = (() => { const i = document.createElement('input'); i.type = 'file'; i.multiple = true; i.hidden = true; i.id = 'fi41';
  i.addEventListener('change', () => { const t = S.tm41t; if (t && i.files.length) addFiles(i.files, t); i.value = ''; i.removeAttribute('capture'); i.accept = ''; });
  document.body.appendChild(i); return i; })();
window.pick41 = (where, photo) => { S.tm41t = where; if (photo){ fileInput.accept = 'image/*'; fileInput.setAttribute('capture', 'environment'); } fileInput.click(); };
function thumb(f){ return new Promise(res => { const img = new Image(), u = URL.createObjectURL(f);
  img.onload = () => { const k = Math.min(1, 360 / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(img.width * k)); c.height = Math.max(1, Math.round(img.height * k));
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(u); res(c.toDataURL('image/jpeg', 0.72)); };
  img.onerror = () => { URL.revokeObjectURL(u); res(null); }; img.src = u; }); }
// where: 'sheet' (the hand over sheet) or a handover id (the note box on that handover)
async function addFiles(list, where){ const arr = where === 'sheet' ? (S.tm41d && S.tm41d.files) : (CF[where] = CF[where] || []); if (!arr) return;
  let n = 0; for (const file of [...list]){ if (file.size > 25e6){ toast(`${file.name} is over 25 MB`); continue; }
    const o = { id: 'f' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), name: file.name || 'Pasted image.png', size: file.size, type: file.type || '', by: me(), at: Date.now() };
    if (/^image\//.test(o.type)) o.thumb = await thumb(file); B[o.id] = URL.createObjectURL(file); arr.push(o); n++; }
  if (where === 'sheet') drawSheetFiles(); else drawComposerFiles(where);
  if (n) toast(n === 1 ? 'File added' : n + ' files added'); }
function fileHTML(f, rm){ const img = /^image\//.test(f.type);
  if (img && (f.thumb || B[f.id]) && !rm) return `<button class="im41" onclick="file41('${f.id}')" aria-label="Open ${esc(f.name)}"><img src="${esc(f.thumb || B[f.id])}" alt=""><span>${esc(f.name)}</span></button>`;
  return `<span class="fl41" role="button" tabindex="0" onclick="file41('${f.id}')" onkeydown="if(event.key==='Enter')file41('${f.id}')"><span class="k41">${esc(kind(f))}</span><span class="n41">${esc(f.name)}</span><span class="z41">${size(f.size)}</span>${rm ? `<button class="rm41" onclick="event.stopPropagation();${rm}" aria-label="Remove ${esc(f.name)}">${ic2('x', 14)}</button>` : ''}</span>`; }
function allFiles(){ const out = []; st().hos.forEach(h => { (h.files || []).forEach(f => out.push(f)); h.thread.forEach(n => (n.files || []).forEach(f => out.push(f))); });
  (S.tm41d?.files || []).forEach(f => out.push(f)); Object.values(CF).forEach(a => a.forEach(f => out.push(f))); return out; }
window.file41 = id => { const f = allFiles().find(x => x.id === id); if (!f) return;
  if (f.ex){ if (/^image\//.test(f.type)) return openSheet2(esc(f.name), `<img class="lb41" src="${esc(photo(f.id, 1200) || '')}" alt="${esc(f.name)}"><p class="hint2" style="margin-top:10px">An example photo.</p>`);
    const u = URL.createObjectURL(pdf(f.name.replace(/\.pdf$/i, ''), ['An example document so you can see how files open in Prospect.', 'It is made up, nothing in it is real.', 'Real files open just like this once uploads are switched on.']));
    return window.open(u, '_blank', 'noopener'); }
  if (B[id] && !/^image\//.test(f.type)) return window.open(B[id], '_blank', 'noopener');
  const src = B[id] || f.thumb;
  if (src && /^image\//.test(f.type)) return openSheet2(esc(f.name), `<img class="lb41" src="${esc(src)}" alt="${esc(f.name)}">${B[id] ? '' : '<p class="hint2" style="margin-top:10px">A small copy is kept on this device. The full photo opens here once uploads are switched on.</p>'}`);
  toast('This file was added on another visit. Files open here once uploads are switched on'); };
window.unfile41 = (where, id) => { const arr = where === 'sheet' ? S.tm41d.files : CF[where]; const i = arr.findIndex(f => f.id === id); if (i >= 0) arr.splice(i, 1);
  if (where === 'sheet') drawSheetFiles(); else drawComposerFiles(where); };
function drawSheetFiles(){ const b = document.getElementById('hfl41'); if (b) b.innerHTML = S.tm41d.files.map(f => fileHTML(f, `unfile41('sheet','${f.id}')`)).join(''); }
function drawComposerFiles(id){ const b = document.getElementById('cf41'); if (b) b.innerHTML = (CF[id] || []).map(f => fileHTML(f, `unfile41('${id}','${f.id}')`)).join(''); }
// drag files onto the hand over sheet or an open handover
function dropTarget(){ const f = document.getElementById('hs41'); if (f && S.tm41d) return { el: f, where: 'sheet', what: S.tm41d.person || 'this handover' };
  if (S.tab === 'messages' && S.ib?.view === 'ho' && !$('#ov').classList.contains('show')){ const el = document.querySelector('#main .ib15 .ic'), h = ho(S.ib.ho); if (el && h) return { el, where: h.id, what: h.person }; }
  return null; }
const hasFiles = e => [...(e.dataTransfer?.types || [])].includes('Files');
let depth = 0; const clearDz = () => { depth = 0; document.querySelectorAll('.dz41').forEach(x => x.classList.remove('dz41')); };
document.addEventListener('dragenter', e => { if (!hasFiles(e)) return; const t = dropTarget(); if (!t) return; depth++; t.el.dataset.dz41 = 'Drop to add to ' + t.what; t.el.classList.add('dz41'); });
document.addEventListener('dragleave', e => { if (!hasFiles(e) || !depth) return; if (--depth <= 0) clearDz(); });
document.addEventListener('dragover', e => { if (hasFiles(e) && dropTarget()) e.preventDefault(); });
document.addEventListener('drop', e => { const t = dropTarget(); clearDz(); if (!t || !hasFiles(e)) return; e.preventDefault(); addFiles(e.dataTransfer.files, t.where); });
document.addEventListener('paste', e => { const a = document.activeElement, fs = [...(e.clipboardData?.files || [])]; if (!fs.length || !a) return;
  const where = a.id === 'hn41' ? 'sheet' : a.id === 'cn41' ? S.ib?.ho : null; if (!where) return; e.preventDefault(); addFiles(fs, where); });

// ---------- text with @names ----------
const withTags = t => esc(t).replace(/@([A-Za-z]+)/g, (x, n) => PEOPLE.some(p => p.toLowerCase() === n.toLowerCase()) ? `<span class="mn41">${x}</span>` : x);

// ---------- the hand over sheet ----------
// Hand over is an email (Hayden, 9 Dec: "send the handover through email ... like any other email where when you are
// filling it the dropdown of all the emails in contacts appears"). Tapping Hand over opens a new email in the phone's or
// computer's own mail app with everything we know written in, To left empty, so the mail app's own address book suggests
// who it goes to as they type. Notes go in whole, oldest first, never cut short. The long form (handForm41) stays for
// the Handovers page.
window.hand41 = leadId => { const l = (S.leads || []).find(x => x.id === leadId); if (!l) return toast('Open the lead first');
  const b = l.buy || {}, money2 = v => typeof money === 'function' ? money(v) : '$' + v;
  const st = (typeof LST2 !== 'undefined' && (LST2.find(x => x[0] === (l.status || 'Lead')) || [])[1]) || l.status || 'Lead';
  const TFN = { 'Now': 'Now', '0–1 month': '0–1 month', '1–3 months': '1–3 months', '3–6 months': '3–6 months', '6–12 months': '6–12 months', '12+ months': '12+ months', 'Unknown': 'Unknown' };
  const addr = [l.address, l.suburb].filter(Boolean).join(', ');
  const wants = [(b.suburbs || []).join(', '), b.beds ? b.beds + '+ bed' : '', b.max ? (b.min ? money2(b.min) + ' to ' : 'up to ') + money2(b.max) : b.min ? 'from ' + money2(b.min) : ''].filter(Boolean).join(', ');
  const line = (k, v) => v ? `${k}: ${v}` : '';
  const day = t => { try { return new Date(t).toLocaleDateString('en-AU', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Australia/Sydney' }); } catch { return ''; } };
  const notes = (Array.isArray(l.notes) ? l.notes.slice() : []).sort((x, y) => String(x.at).localeCompare(String(y.at)))
    .map(n => { const t = (n.body || n.text || '').trim(); return t ? (n.at ? day(n.at) + ': ' : '') + t : ''; }).filter(Boolean);
  const facts = [line('Phone', l.phone ? fmtPh2(l.phone) : ''), line('Email', l.email), line('Address', addr), line('Status', st),
    line('When they want to move', TFN[l.timeframe] || l.timeframe), line('Why they would sell', l.motivation),
    line('Price they hope for', l.expect_price ? money2(+l.expect_price) : ''), line('Wants to buy', wants),
    line('Lead type', l.lead_type), line('Source', l.source), line('Tags', (l.tags || []).join(', '))].filter(Boolean);
  const body = [`Hi,`, ``, `Handing over ${leadTitle(l)}.`, ``, ...facts, ...(notes.length ? [``, `Notes:`, ...notes] : []), ``, `Thanks`].join('\n');
  const subject = `Handover: ${leadTitle(l)}${addr ? ', ' + addr : ''}`;
  workMail41(subject, body); };
// Always from the work mailbox (Hayden, 9 Dec: a plain email link opened Marlowe's personal email). Each person saves
// their work address once, and whether work runs on Outlook (Microsoft 365) or Gmail (Google Workspace). Hand over then
// opens that work mailbox's own new email page, so its address book fills in To. On a phone with Outlook, the Outlook
// app opens. Saved on this device; "Change" on the note that shows lets them fix it.
const WK = 'workmail41';
const wk = () => { try { return JSON.parse(localStorage.getItem(WK) || 'null'); } catch { return null; } };
window.mailGo41 = u => { if (/^https:/.test(u)){ const w = window.open(u, '_blank', 'noopener'); if (!w) location.href = u; } else location.href = u; };
window.workMail41 = (subject, body) => { const c = wk(); if (!c || !c.addr) return workSetup41(() => workMail41(subject, body));
  const su = encodeURIComponent(subject), bo = encodeURIComponent(body), phone = matchMedia('(pointer:coarse)').matches && /iPhone|iPad|Android/i.test(navigator.userAgent);
  let u;
  if (c.kind === 'gmail') u = `https://mail.google.com/mail/?view=cm&fs=1&authuser=${encodeURIComponent(c.addr)}&su=${su}&body=${bo}`;
  else if (phone){ u = `ms-outlook://compose?subject=${su}&body=${bo}`;
    const web = `https://outlook.office.com/mail/deeplink/compose?subject=${su}&body=${bo}`;
    setTimeout(() => { if (document.visibilityState === 'visible') mailGo41(web); }, 1600); }   // no Outlook app: the web page
  else u = `https://outlook.office.com/mail/deeplink/compose?subject=${su}&body=${bo}`;
  mailGo41(u);
  toast2(`Opening ${c.kind === 'gmail' ? 'Gmail' : 'Outlook'} as ${c.addr}`, 'Change', () => workSetup41()); };
window.workSetup41 = done => { document.getElementById('wk41')?.remove(); const c = wk() || {};
  const at = document.querySelector('#sheet .ho70') || document.querySelector('#sheet .lhead') || document.body, r = at.getBoundingClientRect();
  const el = document.createElement('div'); el.id = 'wk41'; el.className = 'pk71 wk41' + (innerWidth < 600 ? ' bs71' : ''); el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Your work email');
  if (innerWidth >= 600){ const w = 320; el.style.width = w + 'px'; el.style.left = Math.max(8, Math.min(r.right - w, innerWidth - w - 8)) + 'px'; el.style.top = (r.bottom + 6) + 'px'; }
  el.innerHTML = `<div class="wb41"><b>Send handovers from your work email</b><p>Asked once. Handovers always open in this mailbox, never a personal one.</p>
    <input id="wka41" type="email" inputmode="email" autocomplete="email" placeholder="you@dignam.com.au" value="${esc(c.addr || '')}">
    <div class="wt41"><button data-k="outlook" class="${c.kind !== 'gmail' ? 'on' : ''}">Outlook</button><button data-k="gmail" class="${c.kind === 'gmail' ? 'on' : ''}">Gmail</button></div>
    <div class="wf41"><button class="wx41">Cancel</button><button class="wo41">Save</button></div></div>`;
  document.body.append(el);
  let kind = c.kind || 'outlook'; const inp = el.querySelector('#wka41'); inp.focus();
  el.querySelectorAll('.wt41 button').forEach(b => b.onclick = () => { kind = b.dataset.k; el.querySelectorAll('.wt41 button').forEach(x => x.classList.toggle('on', x === b)); });
  const shut = () => { el.remove(); removeEventListener('keydown', key, true); document.removeEventListener('pointerdown', out, true); };
  const ok = () => { const a = inp.value.trim(); if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(a)){ inp.focus(); inp.classList.add('bad2'); return; }
    try { localStorage.setItem(WK, JSON.stringify({ addr: a, kind })); } catch {}
    if (window.int76 && !DEMO) int76('save', { kind: 'workmail', settings: { addr: a, kind } }).then(x => { S.int76 = x; }).catch(() => {});   // so every device has it (Settings, Integrations)
    shut(); if (done) done(); else toast('Saved. Handovers open in ' + a); };
  const key = e => { if (e.key === 'Escape'){ e.preventDefault(); e.stopImmediatePropagation(); shut(); } if (e.key === 'Enter' && el.contains(e.target)){ e.preventDefault(); ok(); } };
  const out = e => { if (!el.contains(e.target)) shut(); };
  el.querySelector('.wo41').onclick = ok; el.querySelector('.wx41').onclick = shut;
  addEventListener('keydown', key, true); setTimeout(() => document.addEventListener('pointerdown', out, true), 0); };
window.handForm41 = (leadId, ex) => { const l = (S.leads || []).find(x => x.id === leadId); if (!l) return toast('Open the lead first');
  const b = l.buy || {}, lastNote = (Array.isArray(l.notes) && l.notes.length ? (l.notes[0].body || l.notes[0].text || '') : (typeof l.notes === 'string' ? l.notes : '')) || '';
  const addr = [l.address, l.suburb].filter(Boolean).join(', ');
  const why = ex || (/buyer/i.test(l.lead_type || '') && !/vendor/i.test(l.lead_type || '') ? 'sell' : 'buy');
  S.tm41d = { leadId, person: leadTitle(l), addr, phone: l.phone || '', why, team: WHY[why].team, to: '', files: [], tell: true,
    pre: { where: (b.suburbs || []).join(', ') || l.suburb || '', size: b.beds ? b.beds + ' bed or more' : '', budget: b.max ? 'Up to ' + money(b.max) : b.min ? 'From ' + money(b.min) : '',
      why: lastNote.slice(0, 140), addr }, vals: {} };
  // the form opens inside the lead panel, on the same surface, not as a box over a dimmed page
  const open = document.querySelector('#ov.show #sheet.lsheet') && S.ol && S.ol.id === leadId;
  if (open) drawSheet(); else { openLead(leadId); setTimeout(drawSheet, 320); } };
// where the form sits in the lead panel: top of the left column when it is split, else under the header
function slot(){ const sh = document.querySelector('#sheet.lsheet'); if (!sh) return null; let s = document.getElementById('hs41'); if (s) return s;
  s = document.createElement('section'); s.id = 'hs41'; s.className = 'hs41'; s.setAttribute('aria-label', 'Hand over');
  const col = sh.querySelector('.lc29.l'); if (col) col.prepend(s);
  else { const at = [...sh.querySelectorAll(':scope > .lh41')].pop() || sh.querySelector(':scope > .tg23') || sh.querySelector(':scope > .laddr') || sh.querySelector(':scope > .lhead'); at ? at.after(s) : sh.prepend(s); }
  return s; }
window.handX41 = () => { document.getElementById('hs41')?.remove(); S.tm41d = null; S.sheetKeys = S.tm41k || null; S.tm41k = null; };
function drawSheet(){ const d = S.tm41d, w = WHY[d.why], tid = d.why === 'other' ? (d.team || TM.find(t => t.id !== myTeam()).id) : w.team; d.team = tid;
  const t = team(tid), nx = nextUp(tid), note = document.getElementById('hn41')?.value ?? d.note ?? '';
  const choices = PICK.map((k, i) => `<button class="${d.why === k ? 'on' : ''}" aria-pressed="${d.why === k}" onclick="why41('${k}')">${WHY[k].t}<span class="kb2 hide-phone">${i + 1}</span></button>`).join('');
  const fields = w.f.map(k => `<label><span>${LBL[k]}</span><input id="hv41_${k}" value="${esc(d.vals[k] ?? d.pre[k] ?? '')}" oninput="S.tm41d.vals['${k}']=this.value"></label>`).join('');
  const sameTeam = tid === myTeam();
  const box = slot(); if (!box) return toast('Open the lead first');
  const first = !box.innerHTML;
  box.innerHTML = `<div class="hh41b"><b>Hand over ${esc(d.person)}</b></div>
    <div class="sth2" style="margin-top:4px">Why</div><div class="wc41">${choices}</div>
    <div class="tl41">${dot(tid)}<span>Goes to</span>${d.why === 'other' ? `<select aria-label="Team" onchange="S.tm41d.team=this.value;S.tm41d.to='';drawSheet41()">${TM.map(x => `<option value="${x.id}"${x.id === tid ? ' selected' : ''}>${x.name}</option>`).join('')}</select>` : `<b>${t.name}</b>`}
      <select aria-label="Who in the team" onchange="S.tm41d.to=this.value;drawSheet41()"><option value="">${nx ? nx + ', next up' : 'Anyone'}</option>${t.people.filter(p => p !== nx).map(p => `<option${d.to === p ? ' selected' : ''}>${p}</option>`).join('')}<option value="*"${d.to === '*' ? ' selected' : ''}>Anyone in the team</option></select></div>
    ${sameTeam ? `<p class="hint2" style="margin-top:8px">That is your own team. It goes to their queue all the same.</p>` : ''}
    ${fields ? `<div class="sth2">Goes with it${d.why === 'buy' || d.why === 'appr' ? ', filled in from the lead. Fix anything wrong' : ''}</div><div class="fg2">${fields}</div>` : ''}
    <label class="sth2" for="hn41" style="display:block;margin-top:12px">Note for ${esc(d.to && d.to !== '*' ? d.to : nx || t.short)}</label>
    <textarea id="hn41" class="ta41" placeholder="Anything they should know before they ring" oninput="S.tm41d.note=this.value">${esc(note)}</textarea>
    <div class="af41"><button class="ib41" onclick="pick41('sheet')">${clip}Add files</button><span>or drop them here, or paste a screenshot into the note</span></div>
    <div class="fs41" id="hfl41"></div>
    <label class="ck41"><input type="checkbox" id="htl41" ${d.tell ? 'checked' : ''} onchange="S.tm41d.tell=this.checked"><span>Tell me when they take it. I keep my side and follow theirs.</span></label>
    <div class="hb41"><button class="b2" onclick="handX41()">Cancel</button><button class="b2 pri" onclick="handGo41()">Hand to ${esc(t.short)}</button></div>`;
  drawSheetFiles();
  if (first){ S.tm41k = S.sheetKeys; box.scrollIntoView({ block: 'start', behavior: 'smooth' }); }
  S.sheetKeys = Object.assign({}, S.tm41k || {}, Object.fromEntries(PICK.map((k, i) => [String(i + 1), () => why41(k)]))); }
const clip = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.5l-8.5 8.5a5 5 0 0 1-7-7l9-9a3.5 3.5 0 0 1 5 5l-9 9a2 2 0 0 1-3-3l8.5-8.5"/></svg>`;
window.drawSheet41 = drawSheet;
window.why41 = k => { const d = S.tm41d; d.note = document.getElementById('hn41')?.value ?? d.note; d.why = k; d.to = ''; if (WHY[k].team) d.team = WHY[k].team; drawSheet(); };
window.handGo41 = () => { const d = S.tm41d, w = WHY[d.why], tid = d.team; if (!tid) return toast('Pick a team');
  const brief = {}; w.f.forEach(k => { const v = (document.getElementById('hv41_' + k)?.value || '').trim(); if (v) brief[k] = v; });
  const note = (document.getElementById('hn41')?.value || '').trim();
  if (!note && !Object.keys(brief).length && !d.files.length) return toast('Add a line for them first, so they know why');
  const nx = nextUp(tid), to = d.to === '*' ? null : (d.to || nx);
  const h = { id: 'h' + Date.now().toString(36), person: d.person, addr: d.addr, phone: d.phone, leadId: d.leadId, from: me(), fromTeam: myTeam(), toTeam: tid, to, why: d.why,
    brief, note, files: d.files.slice(), keep: d.tell ? 'keeps their side' + (d.addr ? ' of ' + d.addr : '') + ' and follows this' : '', at: Date.now(), state: 'waiting', thread: [], tell: d.tell };
  st().hos.unshift(h); save(); handX41(); if (d.leadId && document.querySelector('#ov.show #sheet.lsheet')) openLead(d.leadId);
  toast2(`Handed to the ${team(tid).short}${to ? '. ' + to + ' is next' : ''}`, 'View', () => ho41open(h.id)); };

// ---------- inside Messages ----------
function leftRows(){ const i = S.ib || {}, q = queue(myTeam()).length, on = ['tq', 'tout', 'teams', 'ho'].includes(i.view);
  return `<button class="rw${on ? ' on' : ''}${q ? ' b' : ''}" onclick="tm41go('tq')">${ic2('users', 16)}<span class="nm">Handovers</span>${q && !focus15() ? `<span class="bd">${q}</span>` : ''}</button>`; }
// the top of every handover page: who you are viewing as, then the three lists
function top(active, sub){ const q = queue(myTeam()).length, tab = (v, t, n) => `<button class="${active === v ? 'on' : ''}" onclick="tm41go('${v}')"${active === v ? ' aria-current="page"' : ''}>${t}${n ? ` (${n})` : ''}</button>`;
  return `<div class="hd"><div>${back()}<h2>Handovers</h2><p>${sub}</p></div>
    <label class="as41">Viewing as<select onchange="as41(this.value)">${TM.map(t => `<optgroup label="${t.name}">${t.people.map(p => `<option${p === me() ? ' selected' : ''}>${p}</option>`).join('')}</optgroup>`).join('')}</select></label></div>
    <div class="tb41"><div class="seg" role="group" aria-label="Handovers">${tab('tq', 'Team queue', q)}${tab('tout', 'Handed out')}${tab('teams', 'All teams')}</div></div>`; }
function back(){ return desk2() ? '' : `<button class="ln" style="font-size:14px;margin-bottom:6px" onclick="S.ib.view='needs';render()">Back</button>`; }
function card(h, extra){ const late = h.state === 'waiting' && Date.now() - h.at > 3600e3;
  return `<button class="q41" onclick="ho41open('${h.id}')"><span class="r41"><b>${esc(h.person)}</b>${extra || ''}<span class="w41${late ? ' lt41' : ''}">${h.state === 'waiting' ? 'waiting ' + ago(h.at) : agoT(h.at)}</span></span>
    <span class="x41">${esc(fromTxt(h))}. ${esc(WHY[h.why].t)}${Object.values(h.brief || {}).length ? ': ' + esc(Object.values(h.brief).slice(0, 3).join(', ')) : ''}</span></button>`; }
function stateChip(h){ return h.state === 'waiting' ? `<span class="chp41">Waiting ${ago(h.at)}</span>` : h.state === 'taken' ? `<span class="chp41 ok41">${esc(h.by)} has it</span>`
  : h.state === 'back' ? `<span class="chp41 bk41">Sent back</span>` : `<span class="chp41">Done</span>`; }
function midQueue(){ const tid = S.ib.team || myTeam(), t = team(tid), q = queue(tid), taken = st().hos.filter(h => h.toTeam === tid && h.state === 'taken').slice(0, 5);
  return `${top(tid === myTeam() ? 'tq' : 'teams', `Leads passed to the ${esc(t.short)}. Oldest first, anyone in the team can take one.`)}
    <div class="ms41 ls41">${tid !== myTeam() ? `<div class="ev41">${dot(tid)}<span>Looking at the ${esc(t.short)} queue.</span><button class="ln" style="margin-left:auto" onclick="tm41go('tq','${myTeam()}')">Back to my team</button></div>` : ''}${q.length ? q.map(h => card(h, h.to && h.to === me() ? '<span class="chp41">Suggested for you</span>' : '')).join('') : `<p class="note" style="margin-top:32px">Nothing waiting for ${esc(t.short)}.</p>`}
    ${taken.length ? `<div class="lh41s">Taken lately</div>${taken.map(h => card(h, stateChip(h))).join('')}` : ''}
    <p class="pv41">Preview with example people. To hand a lead over, open it, tap ⋯ and pick Hand over to another team.</p></div>`; }
function midOut(){ const mine = st().hos.filter(h => h.from === me());
  return `${top('tout', 'Everything you have passed to another team and where it is up to.')}
    <div class="ms41 ls41">${mine.length ? mine.map(h => card(h, stateChip(h))).join('') : `<p class="note" style="margin-top:32px">Nothing handed out yet. Open a lead, tap ⋯ and pick Hand over to another team.</p>`}</div>`; }
function midTeams(){ return `${top('teams', 'Each team has its own queue. Work moves between them with a reason, a short brief and the files.')}
    <div class="ms41"><div class="tc41">${TM.map(t => { const n = queue(t.id).length; return `<button onclick="tm41go('tq','${t.id}')"><b>${dot(t.id)}${t.name}</b><p>${t.does}</p><small>${t.people.join(', ')}</small><small style="${n && queue(t.id).some(h => Date.now() - h.at > 3600e3) ? 'color:var(--warn)' : ''}">${n ? n + ' waiting' : 'Nothing waiting'}</small></button>`; }).join('')}</div>
    <div class="h41"><h3>Usual handovers</h3><div class="rt41"><div><span>From</span><span>To</span><span>When</span><span>Goes with it, filled in for them</span></div>
    ${ROUTES.map(([a, b, w, g]) => `<div><span>${dot(a)}${team(a).name}</span><span>${dot(b)}${team(b).name}</span><span class="w2x41">${w}</span><span class="g41 w2x41">${g}</span></div>`).join('')}</div></div>
    <p class="pv41">Preview: the other agents are examples until they have their own Prospect logins. Handovers and files you add are kept on this device only. Switch who you are viewing as at the top to see the other side. <button class="ln" onclick="reset41()">Reset the examples</button></p></div>`; }
function midHo(h){ const p = me(), inTeam = teamOf(p) === h.toTeam, nx = h.to || nextUp(h.toTeam), t = team(h.toTeam);
  const acts = h.state === 'waiting' && inTeam && h.from !== p ? `<button class="ob" onclick="ask41('${h.id}')">Ask ${esc(h.fromTeam ? h.from : 'the office')}</button><button class="ob" onclick="back41('${h.id}')">Send back</button><button class="b2 pri" style="height:36px" onclick="take41('${h.id}')">Take it</button>`
    : h.state === 'taken' && h.by === p ? `<button class="ob" onclick="done41('${h.id}')">Mark done</button>`
    : h.state === 'back' && h.from === p ? (h.leadId ? `<button class="ob" onclick="again41('${h.id}')">Hand over again</button>` : '') + `<button class="ob" onclick="done41('${h.id}')">Close it</button>` : '';
  const status = h.state === 'waiting' ? `Waiting for the ${t.short}${nx ? ', ' + nx + ' is next' : ''}.${Date.now() - h.at > 3600e3 ? ' Over an hour, so their team lead has been told.' : ''}`
    : h.state === 'taken' ? `${h.by} took it ${agoT(h.takenAt)}.` : h.state === 'back' ? `${h.by} sent it back ${agoT(h.backAt)}.` : 'Done.';
  const brief = Object.entries(h.brief || {}); const ev = (c, txt, at) => `<div class="ev41">${dot(c)}<span>${txt}</span><span class="tm41">${clock15(at)}</span></div>`;
  const note = (who, txt, at, files, team41) => `<div class="nt41"><span class="av41" aria-hidden="true">${esc(ini(who))}</span><div class="bd41"><div class="hd41">${esc(who)}${team41 ? ', ' + esc(team(team41)?.short || '') : ''}, ${clock15(at)}</div>${txt ? `<div class="tx41">${withTags(txt)}</div>` : ''}<div class="fs41">${(files || []).map(f => fileHTML(f)).join('')}</div></div></div>`;
  const draft = (S.tm41c || {})[h.id] || '';
  return `<div class="hd"><div>${back()}<h2>${esc(h.person)}</h2><p>${esc([h.addr, WHY[h.why].t].filter(Boolean).join('. '))}</p></div><div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">${stateChip(h)}${acts}</div></div>
   <div class="ms41" id="ms41">
    ${ev(h.fromTeam || h.toTeam, `${h.fromTeam ? esc(h.from) + ' handed this to the ' : 'Came in from ' + esc(h.from) + ' to the '}${esc(t.short)}. ${esc(status)}`, h.at)}
    ${brief.length ? `<dl class="bf41">${brief.map(([k, v]) => `<div><dt>${esc(LBL[k] || k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>` : ''}
    ${h.note || (h.files || []).length ? note(h.from, h.note, h.at, h.files, h.fromTeam) : ''}
    ${h.keep ? `<div class="ev41">${dot(h.fromTeam)}<span>${esc(h.from)} ${esc(h.keep)}.</span></div>` : ''}
    ${h.state === 'back' ? ev(h.toTeam, `${esc(h.by)} sent it back: ${esc(h.backWhy)}`, h.backAt) : ''}
    ${h.state !== 'waiting' && h.takenAt ? ev(h.toTeam, `${esc(h.by)} took it`, h.takenAt) : ''}
    ${h.thread.map(n => n.ev ? ev(h.toTeam, esc(n.text), n.at) : note(n.who, n.text, n.at, n.files, teamOf(n.who))).join('')}
   </div>
   <div class="cp41"><div class="mu41" id="mu41" hidden></div><div class="bx41"><textarea id="cn41" aria-label="Note on ${esc(h.person)}" placeholder="Note to the team. Type @ to tag someone, / to attach a file" oninput="cin41(this)" onkeydown="ckey41(event)">${esc(draft)}</textarea>
    <div class="fs41" id="cf41"></div>
    <div class="cb41"><button class="ib41" onclick="pick41('${h.id}')" aria-label="Attach files">${clip}<span class="hide-phone">Attach</span></button><span>Drop files anywhere here, or paste a screenshot</span><button class="b2 pri" style="height:36px" onclick="post41('${h.id}')">${ic2('send', 16)}Post</button></div></div></div>`; }
function sideHo(h){ const t = team(h.toTeam), ppl = [[h.from, h.fromTeam, h.fromTeam ? 'handed it over' : 'portal enquiry'], [h.by || h.to || nextUp(h.toTeam), h.toTeam, h.state === 'back' ? 'sent it back' : h.state === 'done' ? 'had it' : h.by ? 'has it' : 'next up']];
  const files = [...(h.files || []), ...h.thread.flatMap(n => n.files || [])];
  return `<aside class="ip" aria-label="About this handover"><dl>
    <div><dt>People on ${esc(h.person.split(' ')[0])}</dt><dd>${ppl.filter(x => x[0]).map(([p, tm, w]) => `<div style="display:flex;align-items:center;gap:8px;margin-top:6px">${dot(tm)}<span>${esc(p)}</span><span style="margin-left:auto;font-size:12px;color:var(--t3)">${w}</span></div>`).join('')}</dd></div>
    ${h.phone ? `<div><dt>Phone</dt><dd><a href="tel:${esc(String(h.phone).replace(/\D/g, ''))}" style="color:var(--accT);display:inline-flex;align-items:center;min-height:28px">${esc(h.phone)}</a></dd></div>` : ''}
    <div><dt>Files</dt><dd>${files.length ? `<div class="fs41" style="flex-direction:column;align-items:flex-start">${files.map(f => fileHTML(f)).join('')}</div>` : '<span style="color:var(--t3);font-size:13px">None yet. Drop one onto the page.</span>'}</dd></div>
    ${h.leadId ? `<div><dt>Lead</dt><dd><button class="ln" onclick="openLead(${+h.leadId})">Open the lead</button></dd></div>` : ''}</dl>
    <p class="pv41" style="margin-top:20px">Everyone in the ${esc(t.short)} sees this, and ${esc(h.from)} follows it.</p></aside>`; }

// actions
const markSeen = h => { st().seen[seenK(h)] = Date.now(); save(); };
window.take41 = id => { const h = ho(id); h.state = 'taken'; h.by = me(); h.takenAt = Date.now(); save(); toast(`${h.person} is yours. ${h.fromTeam ? h.from + ' has been told.' : ''}`); render(); };
window.done41 = id => { const h = ho(id); h.state = 'done'; markSeen(h); save(); toast('Done'); S.ib.view = h.from === me() ? 'tout' : 'tq'; render(); };
window.ask41 = id => { const h = ho(id), ta = document.getElementById('cn41'); if (!ta) return; ta.value = `@${h.from} `; S.tm41c = S.tm41c || {}; S.tm41c[id] = ta.value; ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); };
window.again41 = id => { const h = ho(id); h.state = 'done'; save(); hand41(h.leadId); };
// closing the lead panel drops a half filled hand over
window.closeOv = (function(o){ return function(...a){ if (S.tm41d){ S.tm41d = null; S.tm41k = null; } return o.apply(this, a); }; })(window.closeOv);
window.back41 = id => { const h = ho(id), R = ['Not for our team', 'Already working with them', "Couldn't reach them", 'Something else'];
  openSheet2(`Send ${esc(h.person)} back`, `<p class="hint2">It goes back to ${esc(h.from)} with your reason.</p><div class="later2" id="bk41">${R.map((r, i) => `<button class="${i === 0 ? 'on' : ''}" onclick="pickOne(this,'#bk41')"><b>${r}</b></button>`).join('')}</div>
    <label class="sth2" for="bkn41" style="display:block">A line for ${esc(h.from)}</label><textarea id="bkn41" class="ta41" placeholder="So they know what to do next"></textarea>
    <button class="b2 pri wide2b" onclick="backGo41('${id}')">Send back to ${esc(h.from)}</button>`); };
window.backGo41 = id => { const h = ho(id), why = document.querySelector('#bk41 .on b')?.textContent || '', line = (document.getElementById('bkn41')?.value || '').trim();
  h.state = 'back'; h.by = me(); h.backAt = Date.now(); h.backWhy = [why, line].filter(Boolean).join('. '); save(); closeOv(); toast(`Sent back to ${h.from}`); S.ib.view = 'tq'; render(); };
window.post41 = id => { const h = ho(id), ta = document.getElementById('cn41'), txt = (ta?.value || '').trim(), fs = CF[id] || [];
  if (!txt && !fs.length) return toast('Write a note or add a file first');
  h.thread.push({ who: me(), text: txt, at: Date.now(), files: fs.slice() }); CF[id] = []; if (S.tm41c) S.tm41c[id] = ''; markSeen(h); save();
  const tags = PEOPLE.filter(p => p !== me() && new RegExp('@' + p + '\\b', 'i').test(txt)); toast(tags.length ? `Posted. ${tags.join(' and ')} will see it in Needs you` : 'Posted'); render(); };
window.reset41 = async () => { if (!(await uiAsk('Put the example handovers back as they started? Handovers you made go too.', { ok: 'Reset' }))) return;
  const as = st().as; S.teams41 = { v: 2, as, hos: seed(), seen: {} }; save(); toast('Examples reset'); render(); };
// the note box: @ to tag someone, / to attach, Ctrl Shift U to attach
window.cin41 = ta => { S.tm41c = S.tm41c || {}; S.tm41c[S.ib.ho] = ta.value; const mu = document.getElementById('mu41'); if (!mu) return;
  const v = ta.value.slice(0, ta.selectionStart), at = v.match(/(?:^|\s)@([A-Za-z]*)$/), sl = /^\/\w*$/.test(ta.value.trim()) && ta.value.trim() === v.trim();
  let items = [];
  if (at) items = PEOPLE.filter(p => p !== me() && p.toLowerCase().startsWith(at[1].toLowerCase())).map(p => `<button onmousedown="event.preventDefault();tag41('${p}')">${dot(teamOf(p))}${p}<small>${team(teamOf(p)).short}</small></button>`);
  else if (sl) items = [`<button onmousedown="event.preventDefault();slash41()">${clip}Attach files<small>Ctrl Shift U</small></button>`, `<button onmousedown="event.preventDefault();slash41(1)">${ic2('eye', 16)}Take a photo<small>phone</small></button>`];
  mu.innerHTML = items.join(''); mu.hidden = !items.length; mu.firstElementChild?.classList.add('on'); };
window.ckey41 = e => { const mu = document.getElementById('mu41');
  if (e.key.toLowerCase() === 'u' && (e.ctrlKey || e.metaKey) && e.shiftKey){ e.preventDefault(); return pick41(S.ib.ho); }
  if (mu && !mu.hidden && (e.key === 'Enter' || e.key === 'Tab')){ e.preventDefault(); mu.querySelector('.on')?.dispatchEvent(new MouseEvent('mousedown')); return; }
  if (mu && !mu.hidden && e.key === 'Escape'){ e.stopPropagation(); mu.hidden = true; return; }
  if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)){ e.preventDefault(); post41(S.ib.ho); } };
window.tag41 = p => { const ta = document.getElementById('cn41'), i = ta.selectionStart, v = ta.value, a = v.slice(0, i).replace(/@([A-Za-z]*)$/, '@' + p + ' ');
  ta.value = a + v.slice(i); ta.focus(); ta.setSelectionRange(a.length, a.length); cin41(ta); };
window.slash41 = photo => { const ta = document.getElementById('cn41'); ta.value = ''; cin41(ta); pick41(S.ib.ho, photo); };

// ---------- wiring into Messages ----------
// not connected: example chats, clearly marked, nothing sends
window.load15 = (function(o){ return async function(...a){ const r = await o.apply(this, a);
  if (r && r === S.ib.exTh && ls15('dp_ibex') !== 'off') return r;   // the cached examples
  // connected but no real chats yet (a phone half set up) counts as not connected: show the examples
  if (DEMO || (r && r.length)){ if (S.ib){ S.ib.ex = 0; S.ib.exTh = null; } return r; }
  if (ls15('dp_ibex') === 'off'){ S.ib.ex = 0; return r; }
  S.ib.ex = 1; S.ib.exTh = S.ib.exTh || demo15().concat(moreChats()); S.ib.th = S.ib.exTh; return S.ib.th; }; })(window.load15);
// more example chats while Messages is not connected: a team group, vendors, a portal buyer, an urgent text and a code
function moreChats(){ const d = new Date(), at = (h, m, back = 0) => { const x = new Date(d); x.setDate(x.getDate() - back); x.setHours(h, m, 0, 0); return Math.min(x.getTime(), Date.now() - 60e3); };
  const msg = (who, text, a, o) => Object.assign({ who, text, at: a, mine: who === 'me' }, o || {});
  const lead = (name, address, stage, next, phone) => ({ name, address, stage, next, phone, ok: 'Yes, on the call' });
  return [
    { id: 'gx4', group: true, name: 'Seller team', members: '3 people', msgs: [
      msg('Hayden', 'Morning, I will take the Thirroul streets today, you have Bulli?', at(7, 55)), msg('me', 'Yep Bulli and Woonona', at(8, 2)),
      msg('Hayden', '@Marlowe Priya handed Helen Moore to our team, she is in your queue', at(9, 12)), msg('Hayden', 'Coffee?', at(9, 40))] },
    { id: 'gx5', group: true, name: 'Buyer team', members: '4 people', msgs: [
      msg('Kate', 'Peter Walsh loved 8 Moore St, likely offer Monday', at(9, 5)), msg('Ben', 'Nice. I have the Parks at 11', at(9, 9)),
      msg('Kate', '@Marlowe heads up, if Peter buys Moore St you can list Lachlan St the same week', at(9, 14), { replyMine: '' })] },
    { id: 'px6', name: 'Mark and Ann Doyle', kind: 'lead', via: 'iMessage', lead: lead('Mark and Ann Doyle', '9 Point St, Thirroul', 'Listed', 'Weekly update Fri', '0412 554 870'),
      msgs: [msg('me', 'Hi Mark and Ann, 4 groups through on Saturday and one couple asked for a second look. Marlowe', at(16, 30, 2)), msg('Mark and Ann Doyle', 'Thanks Marlowe. Any feedback on price from the second look?', at(8, 40))] },
    { id: 'px7', name: 'Ben Walsh', kind: 'lead', via: 'SMS', lead: lead('Ben Walsh', 'Buyer, enquired on 9 Point St', 'Lead', 'Ring back today', '0400 221 908'),
      msgs: [msg('Ben Walsh', 'Hi, is 9 Point St still available? Could I have a look Saturday?', at(10, 2))] },
    { id: 'px8', name: 'Janet Roberts', kind: 'lead', via: 'SMS', lead: lead('Janet Roberts', '9 Point St, Thirroul', 'Appraisal booked', 'Tue 10am with Adam', '0418 702 551'),
      msgs: [msg('Janet Roberts', 'Running late, be there at 10:15 sorry', Date.now() - 4 * 60e3)] },
    { id: 'px9', name: 'Adam', kind: 'agent', via: 'iMessage', msgs: [msg('Adam', 'Thanks for the Janet Roberts handover, booked her in for Tuesday', at(15, 5, 1)), msg('Adam', 'Can you send me your notes on her before 10?', at(9, 30))] },
    { id: 'ax1', name: 'Westpac', kind: 'auto', via: 'SMS', msgs: [msg('Westpac', 'Your Westpac code is 482193. Never share it.', at(8, 15))] }]; }
window.ib15 = (function(o){ return async function(action, body){ if (S.ib?.ex && ['send', 'done', 'sync', 'phone_sent'].includes(action)) return {}; return o(action, body); }; })(window.ib15);
window.send15 = (function(o){ return async function(...a){ if (!S.ib?.ex) return o.apply(this, a);
  const txt = (S.ib.draft || '').trim(); if (!txt || (txt[0] === '/' && !txt.includes(' '))) return toast('Write a message first');
  const th = (S.ib.th || []).find(t => t.id === S.ib.sel); if (!th) return;
  th.msgs.push({ who: 'me', mine: true, text: txt, at: Date.now() }); S.ib.draft = ''; done15(th.id); toast('Example only, nothing was sent'); }; })(window.send15);
window.ex41 = on => { ls15('dp_ibex', on ? 'on' : 'off'); if (S.ib){ S.ib.th = null; S.ib.at = 0; S.ib.view = 'needs'; S.ib.sel = null; } render(); };

window.view15 = (function(o){ return async function(...a){ const fa = document.activeElement, foc = fa?.id === 'cn41' ? fa.selectionStart : null; const i = S.ib, mine = i && ['tq', 'tout', 'teams', 'ho'].includes(i.view);
  if (mine && i.view === 'ho' && !ho(i.ho)) i.view = 'needs';
  const keep = mine ? i.view : null; if (mine) i.view = 'needs';
  let r; try { r = await o.apply(this, a); } finally { if (keep) S.ib.view = keep; }
  if (S.tab !== 'messages' || S.msgOld) return r;
  const m = $('#main'); if (!m) return r;
  let left = m.querySelector('.ib15 .il');
  // not connected and examples hidden: the setup page gets a way to the examples and the teams
  const e = m.querySelector('.empty15');
  if (e && !keep){ if (!e.querySelector('.ex41b')) e.insertAdjacentHTML('beforeend', `<p class="sm19 ex41b"><button class="lnk2" onclick="ex41(1)">See example messages first</button> · <button class="lnk2" onclick="tm41go('teams')">Handovers between teams</button></p>`); return r; }
  if (!left){ m.innerHTML = `<div class="ib15 noside"><div class="il"><button class="rw" onclick="S.ib.view='needs';render()">${ic2('back', 16)}<span class="nm">Messages</span></button></div><section class="ic"></section></div>`; left = m.querySelector('.ib15 .il'); }
  const wrap = m.querySelector('.ib15');
  // left: the examples note, then the teams rows under Needs you
  // examples hidden and no real chats yet: a way to bring them back, so the list is never just empty
  if (!DEMO && S.ib && !S.ib.ex && Array.isArray(S.ib.th) && !S.ib.th.length && !left.querySelector('.ex41b'))
    left.insertAdjacentHTML('beforeend', `<p class="sm19 ex41b" style="padding:12px 10px;margin:0">No texts yet. They show here once your phone is connected. <button class="lnk2" onclick="ex41(1)">Show example messages</button></p>`);
  if (S.ib?.ex && !keep && !m.querySelector('.ex41')){ const html = `<div class="ex41"><span><b>Example messages.</b> Made up chats so you can see how Messages works. Nothing here is real and nothing sends.</span><div><button class="sm" onclick="phoneSetup()">Connect my phone</button><button class="ln" onclick="ex41(0)">Hide examples</button></div></div>`;
    const ic0 = wrap.querySelector('.ic'); if (desk2() && ic0) ic0.insertAdjacentHTML('afterbegin', html); else left.insertAdjacentHTML('afterbegin', html); }
  // two renders can finish on the same page, so each change is made once only
  const done = left.dataset.t41 === '1'; left.dataset.t41 = '1';
  const needsBtn = [...left.querySelectorAll('.rw')].find(b => /Needs you/.test(b.textContent));
  if (done){} else if (needsBtn){ const pair = document.createElement('div'); pair.className = 'two41'; needsBtn.replaceWith(pair); pair.append(needsBtn); pair.insertAdjacentHTML('beforeend', leftRows()); }
  else left.insertAdjacentHTML('beforeend', leftRows());
  // on a computer, Scheduled texts moves from the bottom of the list to the top bar, so the list fits short screens
  if (!done && desk2()){ const sch = [...left.querySelectorAll('.sec')].find(x => /Scheduled texts/.test(x.textContent)), hd = !keep && wrap.querySelector('.ic .hd');
    if (sch && hd){ sch.remove(); const at = hd.querySelector(':scope > div:last-child:not(:first-child)');
      const btn = `<button class="ob" title="Scheduled texts" aria-label="Scheduled texts" onclick="S.msgOld=1;render()">${ic2('clock', 18)}</button>`;
      if (at) at.insertAdjacentHTML('beforeend', btn); else hd.insertAdjacentHTML('beforeend', btn); } }
  const nd = needs();
  if (needsBtn && !done){ if (keep) needsBtn.classList.remove('on');
    const bd = needsBtn.querySelector('.bd'), n = (bd ? +bd.textContent : 0) + nd.length;
    if (n && !focus15()){ if (bd) bd.textContent = n; else needsBtn.insertAdjacentHTML('beforeend', `<span class="bd">${n}</span>`); } }
  const ic = wrap.querySelector('.ic');
  if (!keep){
    // Needs you: handovers and mentions for this person sit on top of the messages
    const ms = ic?.querySelector('.ms'); if (ms && S.ib.view === 'needs') ms.style.padding = '0';
    if (ms && S.ib.view === 'needs' && nd.length && !ms.dataset.t41){ ms.dataset.t41 = '1';
      ms.querySelectorAll('.note').forEach(x => { if (/All caught up/.test(x.textContent)) x.remove(); });
      ms.insertAdjacentHTML('afterbegin', nd.map(x => `<button class="act" onclick="ho41open('${x.h.id}')">${avw15(x.h.person)}<span style="min-width:0;flex:1"><span><b>${esc(x.h.person)}</b><span class="w">${clock15(x.at)}</span><span class="k" style="margin-left:8px">${esc(x.k)}</span></span><span class="x">${esc(x.x)}</span></span></button>`).join('')); }
    return r; }
  wrap.classList.add('chat', 't41');
  wrap.querySelector('aside.ip')?.remove();
  if (keep === 'ho'){ const h = ho(S.ib.ho); markSeen(h); ic.innerHTML = midHo(h); ic.setAttribute('aria-label', 'Handover'); wrap.insertAdjacentHTML('beforeend', sideHo(h)); wrap.classList.remove('noside');
    drawComposerFiles(h.id); const sc = document.getElementById('ms41'); if (sc) sc.scrollTop = sc.scrollHeight;
    if (foc != null){ const ta = document.getElementById('cn41'); if (ta){ ta.focus(); ta.setSelectionRange(foc, foc); } } }
  else { wrap.classList.add('noside'); ic.innerHTML = keep === 'tq' ? midQueue() : keep === 'tout' ? midOut() : midTeams(); ic.setAttribute('aria-label', 'Teams'); }
  return r; }; })(window.view15);

// ---------- on the lead ----------
window.openLead = (function(o){ return function(id, ...a){ const r = o.call(this, id, ...a); const sh = document.getElementById('sheet'); if (!sh || !id) return r;
  const menu = sh.querySelector('#lmenu2'); if (menu && !menu.querySelector('.lm41')){
    const btn = `<button class="lm41" onclick="document.getElementById('lmenu2').hidden=true;hand41(${+id})">${ic2('users', 16)}<span>Hand over to another team</span></button>`;
    const del = menu.querySelector('.lm23d'); if (del) (del.previousElementSibling?.tagName === 'HR' ? del.previousElementSibling : del).insertAdjacentHTML('beforebegin', btn); else menu.insertAdjacentHTML('beforeend', btn); }
  const hs = st().hos.filter(h => h.leadId === id && h.state !== 'done');
  if (hs.length && !sh.querySelector('.lh41')){ const at = sh.querySelector('.tg23') || sh.querySelector('.lhead');
    at?.insertAdjacentHTML('afterend', hs.map(h => `<button class="lh41" onclick="ho41open('${h.id}')">${dot(h.toTeam)}<span>Handed to the ${esc(team(h.toTeam).short)}: ${h.state === 'taken' ? esc(h.by) + ' has it' : h.state === 'back' ? 'sent back' : 'waiting ' + ago(h.at)}</span><em>Open</em></button>`).join('')); }
  return r; }; })(window.openLead);
})();
