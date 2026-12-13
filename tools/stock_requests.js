// Stock sends exactly what the current app sends (13 Dec, the Linear rebuild): a property added (save_listing) and a
// buyer taken off a home (save_lead with buy.no). Both apps on one fake server; op aside.
//   PW=... node tools/with_server.js node tools/stock_requests.js
const { chromium } = require(process.env.PW || 'playwright');
const SB = /hywtghpfhhvbygunokca\.supabase\.co/;
const WRITES = /^(save_listing|save_lead)$/;
const L = [{ id: 11, address: '14 Hill View Cl', suburb: 'Tarrawanna', price_text: 'Guide $1.45M', price_min: 1400000, price_max: 1450000, beds: 4, baths: 2, cars: 2, ptype: 'House', land: 620, description: 'Family home with double lock up garage and level yard.', src: { agent: 'Max Turner', associate: 'Ruby Lane' }, first_seen: new Date(Date.now() - 3 * 864e5).toISOString() }];
const LEADS = [{ id: 1, name: 'Sam Carter', phone: '0400 111 333', address: '12 Example St', suburb: 'Fairy Meadow', status: 'Lead', follow_up: '2026-12-20', lead_type: 'Buyer/Vendor', buy: { min: 1200000, max: 1500000, beds: 3, baths: 2, cars: 2, land: 550, types: ['House'], musts: ['Garage', 'Yard'], suburbs: ['Balgownie', 'Tarrawanna'] }, notes: [] }];
const reply = a => a === 'leads' ? { leads: LEADS, listings: L, more: [] } : a === 'save_listing' ? { id: 99 } : { ok: true, rows: [] };
(async () => { const b = await chromium.launch(); let bad = 0;
  async function run(app, steps) {
    const c = await b.newContext({ viewport: { width: 1440, height: 900 } });
    await c.addInitScript(() => { localStorage.setItem('dp_token', 't'); localStorage.setItem('dp_live', '{"topic":"t","key":"k"}'); localStorage.removeItem('lf44'); });
    await c.routeWebSocket(/realtime/, () => {});
    const sent = [];
    await c.route(SB, r => { let j = {}; try { j = JSON.parse(r.request().postData() || '{}'); } catch {} if (WRITES.test(j.action || '')) { const { op, ...rest } = j; sent.push(rest); }
      r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(reply(j.action)) }); });
    await c.route(/^https?:\/\/(?!localhost)(?!hywtghpfhhvbygunokca)/, r => r.abort());
    const p = await c.newPage(), old = app === 'old';
    await p.goto(old ? 'http://localhost:8765/index.html?old=1' : 'http://localhost:8765/v2/index.html?tab=stock'); await p.waitForTimeout(2500);
    if (old) { await p.evaluate(() => goProps68()); await p.waitForTimeout(1200); }
    for (const [k, v] of steps) {
      if (k === 'add') { if (old) await p.evaluate(() => openListing()); else await p.click('button[aria-label="Add a listing"]'); }
      else if (k === 'fill') { const [o, n, val] = v; await p.fill(old ? o : `[role=dialog] [aria-label="${n}"]`, val); }
      else if (k === 'type') { if (old) await p.selectOption('#t_ptype', v); else await p.selectOption('[role=dialog] select[aria-label=Type]', v); }
      else if (k === 'save') await p.click(old ? '#ls_go' : '[role=dialog] button:text-is("Save listing")');
      else if (k === 'open') await p.click(old ? '.lr31' : 'button:has-text("14 Hill View Cl")');
      else if (k === 'reject') await p.click('button[aria-label="Remove Sam Carter from this home"]');
      await p.waitForTimeout(600); }
    await p.waitForTimeout(800); await c.close(); return sent; }
  const CASES = [
    ['add a property', [['add'], ['fill', ['#t_address', 'Address', '5 Beach Rd']], ['fill', ['#t_suburb', 'Suburb', 'Austinmer']], ['fill', ['#t_price_min', 'Price from', '$1.2m']], ['type', 'House'], ['fill', ['#t_beds', 'Beds', '3']], ['save']]],
    ['take a buyer off a home', [['open'], ['reject']]],
  ];
  for (const [name, steps] of CASES) {
    const [o, n] = await Promise.all([run('old', steps).catch(e => ['ERR ' + e.message.split('\n')[0]]), run('v2', steps).catch(e => ['ERR ' + e.message.split('\n')[0]])]);
    const same = JSON.stringify(o) === JSON.stringify(n) && o.length > 0;
    console.log(`  ${same ? 'ok  ' : 'FAIL'} ${name}: ${o.length ? o.map(x => x.action || x).join(', ') : 'nothing sent'}`);
    if (!same) { bad++; console.log('       current: ' + JSON.stringify(o) + '\n       new:     ' + JSON.stringify(n)); } }
  await b.close(); console.log(bad ? `   ${bad} stock case(s) differ` : '   every stock case sends the same as the current app'); process.exit(bad ? 1 : 0); })();
