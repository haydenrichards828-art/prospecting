// Add a person sends exactly what the current app sends (13 Dec, the Linear rebuild). Both apps signed in to one fake
// server; the same form is filled the same way in each and the changes sent are compared word for word (op aside).
//   PW=... node tools/with_server.js node tools/add_requests.js [name]
const { chromium } = require(process.env.PW || 'playwright');
const SB = /hywtghpfhhvbygunokca\.supabase\.co/;
const WRITES = /^(add_person|save_lead|lead_note|set_tags|add_pipeline|set_stage|set_appt)$/;
(async () => { const b = await chromium.launch(); let bad = 0;
  const d0 = await b.newPage(); await d0.route(/^https?:\/\/(?!localhost)/, r => r.abort()); await d0.goto('http://localhost:8765/index.html?old=1#demo'); await d0.waitForTimeout(1500);
  const data = await d0.evaluate(() => ({ leads: demoApi('leads', {}), pipe: demoApi('pipeline', {}), list: demoApi('list', { type: 'seller' }), today: demoApi('today', {}), cb: demoApi('callbacks', {}) })); await d0.close();
  const reply = a => a === 'leads' ? data.leads : a === 'pipeline' ? data.pipe : a === 'list' ? data.list : a === 'today' ? data.today : a === 'callbacks' ? data.cb : a === 'save_lead' ? { id: 555 } : a === 'add_pipeline' ? { property_id: 900 } : a === 'search' ? { props: [], leads: [] } : { ok: true, rows: [] };
  async function run(app, c0) {
    const c = await b.newContext({ viewport: { width: 1440, height: 900 } });
    await c.addInitScript(() => { localStorage.setItem('dp_token', 't'); localStorage.setItem('dp_live', '{"topic":"t","key":"k"}'); localStorage.removeItem('dp_calls'); });
    await c.routeWebSocket(/realtime/, () => {});
    const sent = [];
    await c.route(SB, r => { let j = {}; try { j = JSON.parse(r.request().postData() || '{}'); } catch {} if (WRITES.test(j.action || '')) { const { op, ...rest } = j; sent.push(rest); }
      r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(reply(j.action)) }); });
    await c.route(/^https?:\/\/(?!localhost)(?!hywtghpfhhvbygunokca)/, r => r.abort());
    const p = await c.newPage(), old = app === 'old';
    await p.goto(old ? 'http://localhost:8765/index.html?old=1' : `http://localhost:8765/v2/index.html?tab=${c0.tab}`); await p.waitForTimeout(2500);
    if (old) await p.evaluate(k => AD16.open(k), c0.open); else await p.click('header button[aria-label="Add a person"]');
    await p.waitForTimeout(500);
    const F = { name: old ? '#ap_name' : '[role=dialog] input[aria-label="Name"]', phone: old ? '#ap_phone' : '[role=dialog] input[aria-label="Phone"]', addr: old ? '#ap_addr' : '[role=dialog] input[aria-label="Address"]',
      note: old ? '#ap_note' : '[role=dialog] textarea[aria-label="Notes"]', tag: old ? '#ad_tag' : '[role=dialog] input[aria-label="Tags"]', tf: old ? '#ad_tf' : '[role=dialog] select[aria-label="Timeframe"]', src: old ? '#ad_src' : '[role=dialog] select[aria-label="Source"]',
      max: old ? '#ad_max' : '[role=dialog] input[aria-label="Budget up to, like 900k"]', subq: old ? '#ad_subq' : '[role=dialog] input[aria-label="Suburbs they want"]', go: old ? '#ap_go' : '[role=dialog] button >> nth=-1' };
    const chip = async (grp, t) => { if (old) await p.click(`#${grp} button:text-is("${t}")`); else await p.click(`[role=dialog] [role=group] button:text-is("${t}")`); };
    for (const [k, v] of c0.steps) { await p.waitForTimeout(80);
      if (k === 'kind') { if (old) await p.evaluate(x => AD16.kind(x), v); else await p.click(`[role=tab] >> text="${{ sold: 'Sold', listed: 'Listing', appraisal: 'Appraisal' }[v]}"`); }
      else if (k === 'side') { if (old) await p.evaluate(x => AD16.side(x), v); else await p.click(`[role=group][aria-label="Selling or buying"] button:text-is("${{ buyer: 'Buying', both: 'Both' }[v]}")`); }
      else if (k === 'chip') await chip(v[0], v[1]);
      else if (k === 'sel') await p.selectOption(F[v[0]], v[1]);
      else if (k === 'tag') { await p.fill(F.tag, v); await p.press(F.tag, 'Enter'); }
      else if (k === 'sub') { await p.fill(F.subq, v); await p.waitForTimeout(150); await p.click(old ? `#ad_subhits button:text-is("${v}")` : `[role=dialog] button:text-is("${v}")`); }
      else if (k === 'go') { await p.click(F.go); await p.waitForTimeout(1200); }
      else await p.fill(F[k], v); }
    await c.close(); return sent; }
  const CASES = [
    ['to call in 6 months', { tab: 'calls', open: 'callback', steps: [['name', 'Ann Lee'], ['phone', '0491 570 111'], ['addr', '12 Smith St Thirroul'], ['chip', ['ad_when', '6 months']], ['note', 'Sold next door'], ['go']] }],
    ['seller lead with everything', { tab: 'leads', open: 'seller', steps: [['name', 'Bob Day'], ['phone', '0491570112'], ['addr', '4 Hill Rd, Bulli'], ['chip', ['ad_fu', '1 week']], ['sel', ['tf', '3–6 months']], ['sel', ['src', 'referral']], ['tag', 'VIP'], ['note', 'Wants to downsize'], ['go']] }],
    ['buyer lead', { tab: 'leads', open: 'seller', steps: [['side', 'buyer'], ['name', 'Cat Wu'], ['phone', '0491570113'], ['max', '900k'], ['sub', 'Thirroul'], ['chip', ['ad_beds', '3+']], ['go']] }],
    ['appraisal, no time', { tab: 'appraisal', open: 'appraisal', steps: [['name', 'Dan Fox'], ['addr', '9 Beach St Austinmer'], ['sel', ['src', 'card_drop']], ['go']] }],
    ['sold', { tab: 'listed', open: 'listed', steps: [['kind', 'sold'], ['name', 'Eve Ng'], ['addr', '3/15 Lawrence Hargrave Dr, Austinmer'], ['go']] }],
    ['no house number (refused, nothing sent)', { tab: 'appraisal', open: 'appraisal', steps: [['name', 'Fay Ho'], ['addr', 'Smith St Thirroul'], ['go']] }],
  ];
  const only = process.argv[2];
  for (const [name, c0] of CASES) { if (only && !name.includes(only)) continue;
    const [o, n] = await Promise.all([run('old', c0), run('v2', c0)]);
    const same = JSON.stringify(o) === JSON.stringify(n);
    console.log(`  ${same ? 'ok  ' : 'FAIL'} ${name}: ${o.length ? o.map(x => x.action).join(', ') : 'nothing sent'}`);
    if (!same) { bad++; console.log('       current: ' + JSON.stringify(o) + '\n       new:     ' + JSON.stringify(n)); } }
  await b.close(); console.log(bad ? `   ${bad} add case(s) differ` : '   every add case sends the same as the current app'); process.exit(bad ? 1 : 0); })();
