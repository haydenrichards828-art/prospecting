// Search sends exactly what the current app sends (13 Dec, the Linear rebuild): a name, a unit address (two reads, the
// unit and the building), and Make lead from a home found. Both apps on one fake server; op aside.
//   PW=... node tools/with_server.js node tools/search_requests.js
const { chromium } = require(process.env.PW || 'playwright');
const SB = /hywtghpfhhvbygunokca\.supabase\.co/;
const WRITES = /^(search|make_lead)$/;
const P = { id: 5, street_address: '3/12 Spinks Rd', suburb: 'Corrimal', owner_name: 'Tony Lee', phone: '0491570159' };
const reply = a => a === 'search' ? { leads: [], props: [P], listings: [] } : a === 'make_lead' ? { lead_id: 77 } : a === 'addresses' ? { same: true } : a === 'leads' ? { leads: [], listings: [], more: [] } : { ok: true, rows: [] };
(async () => { const b = await chromium.launch(); let bad = 0;
  async function run(app, steps) {
    const c = await b.newContext({ viewport: { width: 1440, height: 900 } });
    await c.addInitScript(() => { localStorage.setItem('dp_token', 't'); localStorage.setItem('dp_live', '{"topic":"t","key":"k"}'); });
    await c.routeWebSocket(/realtime/, () => {});
    const sent = [];
    await c.route(SB, r => { let j = {}; try { j = JSON.parse(r.request().postData() || '{}'); } catch {} if (WRITES.test(j.action || '')) { const { op, ...rest } = j; sent.push(rest); }
      r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(reply(j.action)) }); });
    await c.route(/^https?:\/\/(?!localhost)(?!hywtghpfhhvbygunokca)/, r => r.abort());
    const p = await c.newPage(), old = app === 'old';
    await p.goto(old ? 'http://localhost:8765/index.html?old=1' : 'http://localhost:8765/v2/index.html?tab=leads'); await p.waitForTimeout(2500);
    for (const [k, v] of steps) {
      if (k === 'type') await p.fill(old ? '#hq' : 'input[aria-label="Search everything"]', v);
      else if (k === 'open') await p.click(old ? '.srow:has-text("Tony Lee")' : 'main button:has-text("Tony Lee")');
      else if (k === 'make') await p.click(old ? '#sheet button:has-text("Make lead")' : '[role=dialog] button:has-text("Make lead")');
      await p.waitForTimeout(900); }
    await p.waitForTimeout(600); await c.close(); return sent.sort((x, y) => JSON.stringify(x).localeCompare(JSON.stringify(y))); }
  const CASES = [
    ['a name', [['type', 'tony lee']]],
    ['a unit address', [['type', '3/12 spinks rd']]],
    ['make lead from a home found', [['type', 'tony lee'], ['open'], ['make']]],
  ];
  for (const [name, steps] of CASES) {
    const [o, n] = await Promise.all([run('old', steps).catch(e => ['ERR ' + e.message.split('\n')[0]]), run('v2', steps).catch(e => ['ERR ' + e.message.split('\n')[0]])]);
    const same = JSON.stringify(o) === JSON.stringify(n) && o.length > 0;
    console.log(`  ${same ? 'ok  ' : 'FAIL'} ${name}: ${o.length ? o.map(x => x.action ? x.action + (x.q ? ' ' + x.q : '') : x).join(', ') : 'nothing sent'}`);
    if (!same) { bad++; console.log('       current: ' + JSON.stringify(o) + '\n       new:     ' + JSON.stringify(n)); } }
  await b.close(); console.log(bad ? `   ${bad} search case(s) differ` : '   every search case sends the same as the current app'); process.exit(bad ? 1 : 0); })();
