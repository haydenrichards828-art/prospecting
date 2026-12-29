// Card drops sends exactly what the current app sends (13 Dec, the Linear rebuild): the addresses (drops) and every house
// (houses) on opening, a street ticked from the best list, Undo, a house ticked on the checklist and Tick all on a street
// (mark_dropped). Both apps on one fake server; op aside. The current checklist sends undo null for a house not yet
// dropped (the server reads it as false), so null counts as false here.
//   PW=... node tools/with_server.js node tools/drops_requests.js
const { chromium } = require(process.env.PW || 'playwright');
const SB = /hywtghpfhhvbygunokca\.supabase\.co/;
const WRITES = /^(drops|houses|mark_dropped)$/;
const ST = [['Ocean St', 'Woonona', -34.35, 150.91, 60], ['Park Rd', 'Bulli', -34.33, 150.92, 50], ['Moore St', 'Austinmer', -34.31, 150.93, 40]];
const rows = [], streets = [];
ST.forEach(([st, sub, la, lo, sc], j) => { const ids = []; for (let i = 0; i < 4; i++) { const id = 100 * (j + 1) + i; ids.push(id); rows.push({ id, unit: null, house_number: String(2 + i * 2), street: st, suburb: sub, lat: la + i * 0.0003, lng: lo + i * 0.0003, score: sc - i, reasons: ['Owned 12 yrs'], dropped_at: null }); }
  streets.push({ street: st, suburb: sub, avg: sc, adj: sc, n: 4, known: 4, ids, paths: [[[lo, la], [lo + 0.001, la + 0.001]]] }); });
const reply = a => a === 'drops' ? { version: 'v1', rows, streets, dropped: [] } : a === 'leads' ? { leads: [], listings: [], more: [] } : a === 'houses' ? { same: true } : { ok: true, rows: [] };
(async () => { const b = await chromium.launch(); let bad = 0;
  async function run(app, steps) {
    const c = await b.newContext({ viewport: { width: 1440, height: 900 } });
    await c.addInitScript(() => { localStorage.setItem('dp_token', 't'); localStorage.setItem('dp_live', '{"topic":"t","key":"k"}'); localStorage.removeItem('dp_dtop'); indexedDB.deleteDatabase('prospect'); });
    await c.routeWebSocket(/realtime/, () => {});
    const sent = [];
    await c.route(SB, r => { let j = {}; try { j = JSON.parse(r.request().postData() || '{}'); } catch {} if (WRITES.test(j.action || '')) { const { op, ...rest } = j; if (rest.undo === null) rest.undo = false; sent.push(rest); }
      r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(reply(j.action)) }); });
    await c.route(/^https?:\/\/(?!localhost)(?!hywtghpfhhvbygunokca)/, r => r.abort());
    const p = await c.newPage(), old = app === 'old';
    await p.goto(old ? 'http://localhost:8765/index.html?old=1' : 'http://localhost:8765/v2/index.html?look=new&tab=drops'); await p.waitForTimeout(2500);
    if (old) { await p.evaluate(() => go('drops')); await p.waitForTimeout(1500); }
    for (const [k, v] of steps) {
      if (k === 'best') await p.click(old ? '.bsd14 >> nth=0' : 'button[aria-label="Mark Ocean St, Woonona dropped"]');
      else if (k === 'undo') await p.click(old ? '#undo' : 'button:text-is("Undo")');
      else if (k === 'list') { if (old) await p.evaluate(() => { S.dview = 'list'; drawDrops(); }); else await p.click('button[aria-label="List"]'); }
      else if (k === 'sub') { if (!old) await p.click(`button[aria-label="Show ${v}"]`); }
      else if (k === 'street') { if (!old) await p.click(`button[aria-label="Houses on ${v}"]`); }
      else if (k === 'house') await p.click(old ? `.dr16:has-text("${v}")` : `button[aria-pressed][aria-label^="${v},"]`);
      else if (k === 'all') await p.click(old ? `.ds16:has-text("${v}") button:has-text("Tick all")` : `button[aria-label="Tick all on ${v}"]`);
      await p.waitForTimeout(700); }
    await p.waitForTimeout(800); await c.close(); return sent; }
  const CASES = [
    ['open card drops', []],
    ['tick a street in the best list', [['best']]],
    ['tick a street, then Undo', [['best'], ['undo']]],
    ['tick one house on the checklist', [['list'], ['sub', 'Bulli'], ['street', 'Park Rd'], ['house', '4 Park Rd']]],
    ['Tick all on a street', [['list'], ['sub', 'Austinmer'], ['all', 'Moore St']]],
  ];
  for (const [name, steps] of CASES) {
    const [o, n] = await Promise.all([run('old', steps).catch(e => ['ERR ' + e.message.split('\n')[0]]), run('v2', steps).catch(e => ['ERR ' + e.message.split('\n')[0]])]);
    const same = JSON.stringify(o) === JSON.stringify(n) && o.length > 0;
    console.log(`  ${same ? 'ok  ' : 'FAIL'} ${name}: ${o.length ? o.map(x => x.action || x).join(', ') : 'nothing sent'}`);
    if (!same) { bad++; console.log('       current: ' + JSON.stringify(o) + '\n       new:     ' + JSON.stringify(n)); } }
  await b.close(); console.log(bad ? `   ${bad} card drop case(s) differ` : '   every card drop case sends the same as the current app'); process.exit(bad ? 1 : 0); })();
