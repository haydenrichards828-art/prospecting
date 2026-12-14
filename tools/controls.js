// Control inventory (13 Dec): every button, link and box a person can use on a screen of the current app, so the rebuild
// can't quietly lose one. Opens each screen in demo mode in both apps, lists the controls by their label, and checks
// docs/rebuild/controls.json says where each current control went:
//   "v2: <label in the new version>"  the new version has it (checked: that label must exist there)
//   "current"                          still only in the current app for now
//   "dropped: <Hayden, date>"          gone with Hayden's yes
// Labels that hold data (names, prices, dates) are reduced to a shape, so the list is about controls, not people.
//   PW=... node tools/with_server.js node tools/controls.js [--add]
const { chromium } = require(process.env.PW || 'playwright'); const fs = require('fs'), path = require('path');
const LIST = path.join(__dirname, '../docs/rebuild/controls.json');
// a row about a person (a name, then a role, an address with a comma) is one kind of control however many there are
const NAME = /^[A-Z][a-z]+(?: [A-Z][a-z']+)+/;
const shape = t => { t = t.replace(/\s+/g, ' ').trim(); if (NAME.test(t) && (/ (Seller|Buyer|Buying|Investor|Past|Other)\b/.test(t) || /\d|,/.test(t))) return '<person row>';
  if (/^[A-Z][a-z]+ [A-Z][a-z']+$/.test(t)) return '<person name>'; return t.replace(/\s+/g, ' ').trim().replace(/\$[\d.,]+[mk]?/gi, '$#').replace(/\b\d[\d\s:]*\b/g, '#').replace(/\b(Mon|Tue|Wed|Thu|Fri|Sat|Sun)\b.*$/, '<day>').slice(0, 50); };
// the screens, opened the same way in both apps (old: in its demo; v2: ?tab=...&demo=1)
const SCREENS = {
  'Leads list': { old: async p => { await p.evaluate(() => sideGo('leads')); }, v2: 'leads' },
  'Lead panel': { old: async p => { await p.evaluate(() => sideGo('leads')); await p.waitForTimeout(500); await p.evaluate(() => openLead((S.leads || []).find(l => l.name === 'Nina Patel').id)); },
    v2: 'leads', v2open: async p => { await p.click('main button:has-text("Nina Patel")'); } },
  // not rebuilt yet: listed so its work starts from the full list (the new version has no board, so every control is "?")
  'Board': { old: async p => { await p.evaluate(() => sideGo('board')); }, v2: 'board' },
  'Call screen': { old: async p => { await p.evaluate(() => setView('call')); }, v2: 'calls', v2open: async p => { await p.evaluate(() => { localStorage.setItem('dp_view', 'call'); }); await p.reload(); await p.waitForTimeout(1200); } },
  'Add person': { old: async p => { await p.evaluate(() => AD16.open('seller')); }, oldScope: '#sheet', v2: 'leads', v2open: async p => { await p.click('header button[aria-label="Add a person"]'); }, v2Scope: '[role=dialog]' },
  'Appraisals list': { old: async p => { await p.evaluate(() => { S.pst = 'appraisal'; go('pipeline'); }); }, v2: 'appraisal' },
  'Listings list': { old: async p => { await p.evaluate(() => { S.pst = 'listed'; go('pipeline'); }); }, v2: 'listed' },
  'Call list': { old: async p => { await p.evaluate(() => setView('list')); }, v2: 'calls', v2open: async p => { await p.evaluate(() => { localStorage.setItem('dp_view', 'list'); }); await p.reload(); await p.waitForTimeout(1200); } },
};
async function grab(p, scope) { return p.evaluate(sc => { const root = sc ? document.querySelector(sc) : document;
  if (!root) return [];
  return [...root.querySelectorAll('button, a[href], input, select, textarea, [role=button], [onclick]')].filter(e => e.offsetParent || e.getClientRects().length)
    .map(e => (e.getAttribute('aria-label') || e.getAttribute('title') || e.getAttribute('data-tip') || e.getAttribute('placeholder') || e.innerText || e.value || e.tagName).trim()).filter(Boolean); }, scope); }
(async () => { const b = await chromium.launch(); const out = {};
  for (const [name, s] of Object.entries(SCREENS)) {
    const o = await b.newPage({ viewport: { width: 1440, height: 900 } }); await o.route(/^https?:\/\/(?!localhost)/, r => r.abort());
    await o.goto('http://localhost:8765/index.html?old=1#demo'); await o.waitForTimeout(1800); await s.old(o); await o.waitForTimeout(900);
    const oldC = [...new Set((await grab(o, s.oldScope || (name === 'Lead panel' ? '#sheet' : '#main'))).map(shape))]; await o.close();
    const n = await b.newPage({ viewport: { width: 1440, height: 900 } }); await n.route(/^https?:\/\/(?!localhost)/, r => r.abort());
    await n.goto(`http://localhost:8765/v2/index.html?tab=${s.v2}&demo=1`); await n.waitForTimeout(1200); if (s.v2open) { await s.v2open(n); await n.waitForTimeout(500); }
    const newC = [...new Set((await grab(n, s.v2Scope || (name === 'Lead panel' ? 'aside' : 'main'))).map(shape))]; await n.close();
    out[name] = { oldC, newC }; }
  await b.close();
  const list = fs.existsSync(LIST) ? JSON.parse(fs.readFileSync(LIST, 'utf8')) : {}; let bad = 0, todo = 0;
  for (const [name, { oldC, newC }] of Object.entries(out)) { const m = list[name] = list[name] || {};
    for (const c of oldC) { if (!(c in m)) { if (process.argv.includes('--add')) m[c] = newC.includes(c) ? 'v2: ' + c : '?'; else { bad++; console.log(`   X ${name}: "${c}" isn't in controls.json`); } } }
    for (const [c, v] of Object.entries(m)) { if (v === '?') todo++;
      if (v.startsWith('v2: ') && !newC.includes(v.slice(4))) { bad++; console.log(`   X ${name}: "${c}" is meant to be "${v.slice(4)}" in the new version, which has no such control`); }
      if (v.startsWith('dropped') && !/Hayden/.test(v)) { bad++; console.log(`   X ${name}: "${c}" dropped without Hayden's yes`); } }
    console.log(`   ${name}: ${oldC.length} controls in the current app, ${Object.values(m).filter(v => v.startsWith('v2')).length} matched, ${Object.values(m).filter(v => v === '?').length} to sort`);
    if (process.argv.includes('--show')) console.log('     new version has: ' + newC.join(' | ')); }
  if (process.argv.includes('--add')) fs.writeFileSync(LIST, JSON.stringify(list, null, 1) + '\n');
  console.log(bad ? `   ${bad} control problem${bad > 1 ? 's' : ''}` : todo ? `   ${todo} controls still to sort` : '   every control is accounted for'); process.exit(bad ? 1 : 0); })();
