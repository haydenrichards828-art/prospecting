// The deal at the top of a person sends exactly what the current app sends (13 Dec, the Linear rebuild): the result
// buttons (with their questions and the 7 second Undo), No decision, where it came from, and How did it go?. Both apps
// signed in to one fake server with two deals that have a person on them; the changes sent are compared (op aside).
//   PW=... node tools/with_server.js node tools/deal_requests.js [name]
const { chromium } = require(process.env.PW || 'playwright');
const SB = /hywtghpfhhvbygunokca\.supabase\.co/;
const WRITES = /^(set_stage|save_lead|set_source|set_appraisal|lead_note|set_appt|make_lead|delete_pipeline)$/;
(async () => { const b = await chromium.launch(); let bad = 0;
  const d0 = await b.newPage(); await d0.route(/^https?:\/\/(?!localhost)/, r => r.abort()); await d0.goto('http://localhost:8765/index.html?old=1#demo'); await d0.waitForTimeout(1500);
  const data = await d0.evaluate(() => ({ leads: demoApi('leads', {}), pipe: demoApi('pipeline', {}) })); await d0.close();
  // Grace is the person on Rita Cole's appraisal (104, booked, no result yet); Owen on Ken Adams' listing (105); Nina on Graham Hughes' appraisal (101)
  const link = (lead, pid, status) => { const l = data.leads.leads.find(x => x.name === lead), x = data.pipe.rows.find(r => r.property_id === pid); l.property_id = pid; l.status = status; x.lead_id = l.id; x.lead_name = l.name; x.lead_phone = l.phone; };
  link('Grace Holloway', 104, 'Appraisal Booked'); link('Owen Fraser', 105, 'Listed'); link('Nina Patel', 101, 'Appraisal');
  const reply = a => a === 'leads' ? data.leads : a === 'pipeline' ? data.pipe : { ok: true, rows: [] };
  async function run(app, c0) {
    const c = await b.newContext({ viewport: { width: 1440, height: 900 } });
    await c.addInitScript(() => { localStorage.setItem('dp_token', 't'); localStorage.setItem('dp_live', '{"topic":"t","key":"k"}'); });
    await c.routeWebSocket(/realtime/, () => {});
    const sent = [];
    await c.route(SB, r => { let j = {}; try { j = JSON.parse(r.request().postData() || '{}'); } catch {} if (WRITES.test(j.action || '')) { const { op, ...rest } = j; sent.push(rest); }
      r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(reply(j.action)) }); });
    await c.route(/^https?:\/\/(?!localhost)(?!hywtghpfhhvbygunokca)/, r => r.abort());
    const p = await c.newPage(), old = app === 'old';
    if (old) { await p.goto('http://localhost:8765/index.html?old=1'); await p.waitForTimeout(2500); await p.evaluate(t => { S.pst = t; go('pipeline'); }, c0.tab); await p.waitForTimeout(1200); await p.evaluate(id => pipeSheet(id), c0.pid); }
    else { await p.goto(`http://localhost:8765/v2/index.html?tab=${c0.tab}`); await p.waitForTimeout(2500); await p.click(`main button:has-text("${c0.who}")`); }
    await p.waitForTimeout(900);
    const deal = old ? '#sheet .dl91' : 'aside section:has(> div > span:text-matches("^(Appraisal|Listing)$"))';
    for (const [k, v] of c0.steps) {
      if (k === 'result') await p.click(old ? `${deal} .a91:text-is("${v}")` : `button:text-is("${v}")`);
      else if (k === 'yes') { await p.waitForTimeout(400); await p.click(`button:text-is("${v}")`); }
      else if (k === 'source') { await p.click(old ? `${deal} .sr91` : 'button[data-tip="Came from"]'); await p.waitForTimeout(300); await p.click(old ? `#pop2 button:has-text("${v}"), .pk71 button:has-text("${v}")` : `[role=menu] button:text-is("${v}")`); }
      else if (k === 'tile') await p.click(old ? `${deal} .t91:has-text("${v}")` : `button:has-text("${v === 'Add the result' ? 'Our price' : v}")`);   // renamed (Hayden, 14 Dec)
      else if (k === 'fill') await p.fill(old ? v[0] : v[1], v[2]);
      else if (k === 'agent') await p.click(old ? `#ap_ag button:text-is("${v}")` : `[role=dialog] [aria-label="Other agents"] button:text-is("${v}")`);
      else if (k === 'save') await p.click(old ? '#ap_save' : '[role=dialog] button:text-is("Save")');
      else if (k === 'wait') await p.waitForTimeout(v);
      await p.waitForTimeout(400); }
    await p.waitForTimeout(1000); await c.close(); return sent; }
  const CASES = [
    ['appraisal: Lost (asks, then after the Undo time)', { tab: 'appraisal', pid: 104, who: 'Grace Holloway', steps: [['result', 'Lost'], ['yes', 'Yes, lost'], ['wait', 8000]] }],
    ['listing: Sold (asks, then after the Undo time)', { tab: 'listed', pid: 105, who: 'Owen Fraser', steps: [['result', 'Sold'], ['yes', 'Yes, sold'], ['wait', 8000]] }],
    ['appraisal: No decision', { tab: 'appraisal', pid: 104, who: 'Grace Holloway', steps: [['result', 'No decision']] }],
    // 'where it came from' is gone from the new version's deal block (Hayden, 14 Dec: confusing); the source is changed in Edit their details
    ['How did it go?', { tab: 'appraisal', pid: 101, who: 'Nina Patel', steps: [['tile', 'Add the result'], ['fill', ['#ap_low', '[role=dialog] input[aria-label="Our price from"]', '1.2m']], ['fill', ['#ap_high', '[role=dialog] input[aria-label="Our price to"]', '1.3m']],
      ['fill', ['#ap_hope', '[role=dialog] input[aria-label="They hope for"]', '1.45m']], ['fill', ['#ap_dec', '[role=dialog] input[aria-label="Deciding by"]', '2026-12-30']], ['save']] }],
  ];
  const only = process.argv[2];
  for (const [name, c0] of CASES) { if (only && !name.includes(only)) continue;
    const [o, n] = await Promise.all([run('old', c0), run('v2', c0)]);
    const same = JSON.stringify(o) === JSON.stringify(n);
    console.log(`  ${same ? 'ok  ' : 'FAIL'} ${name}: ${o.length ? o.map(x => x.action).join(', ') : 'nothing sent'}`);
    if (!same) { bad++; console.log('       current: ' + JSON.stringify(o) + '\n       new:     ' + JSON.stringify(n)); } }
  await b.close(); console.log(bad ? `   ${bad} deal case(s) differ` : '   every deal case sends the same as the current app'); process.exit(bad ? 1 : 0); })();
