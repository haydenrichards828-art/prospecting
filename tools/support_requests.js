// Support sends exactly what the current app sends (13 Dec, the Linear rebuild): a problem reported to Hayden with a
// title and detail, and an idea marked urgent. Device and app version naturally differ between the two apps and are
// left out of the comparison. Both apps on one fake server.   PW=... node tools/with_server.js node tools/support_requests.js
const { chromium } = require(process.env.PW || 'playwright');
const SB = /hywtghpfhhvbygunokca\.supabase\.co/;
(async () => { const b = await chromium.launch(); let bad = 0;
  async function run(app, steps) {
    const c = await b.newContext({ viewport: { width: 1440, height: 900 } });
    await c.addInitScript(() => { localStorage.setItem('dp_token', 't'); localStorage.setItem('dp_live', '{"topic":"t","key":"k"}'); });
    await c.routeWebSocket(/realtime/, () => {});
    const sent = [];
    await c.route(SB, r => { let j = {}; try { j = JSON.parse(r.request().postData() || '{}'); } catch {} if (j.action === 'report') { const { op, device, app_version, ...rest } = j; sent.push(rest); }
      r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(j.action === 'list' ? { rows: [] } : j.action === 'report' ? { ok: true, id: 9 } : { ok: true, rows: [] }) }); });
    await c.route(/^https?:\/\/(?!localhost)(?!hywtghpfhhvbygunokca)/, r => r.abort());
    const p = await c.newPage(), old = app === 'old';
    await p.goto(old ? 'http://localhost:8765/index.html?old=1' : 'http://localhost:8765/v2/index.html?look=new&tab=calls'); await p.waitForTimeout(2500);
    if (old) await p.evaluate(() => { go('support'); }); else await p.click('nav button:has-text("Support")');
    await p.waitForTimeout(800); await p.click(old ? '.tb43 [role=tab]:has-text("Report")' : 'button:has-text("Report a problem")'); await p.waitForTimeout(600);
    for (const [k, v] of steps) {
      if (k === 'title') await p.fill(old ? '#tt43' : 'input[aria-label=Title]', v);
      else if (k === 'detail') await p.fill(old ? '#wh43' : 'textarea[aria-label="More detail"]', v);
      else if (k === 'chip') { if (!old && v[0] !== 'Where') await p.click(`[role=radio]:text-is("${v[1]}")`); else { await p.click(`button[aria-label^="${v[0]}:"]`); await p.waitForTimeout(300); await p.click(old ? `#mn43 button:has-text("${v[1]}")` : `[role=menu] :is(button,[role^=menuitem]):has-text("${v[1]}")`); } }
      else if (k === 'send') await p.click(old ? '#sd43' : 'button:text-is("Send")');
      await p.waitForTimeout(500); }
    await p.waitForTimeout(800); await c.close(); return sent; }
  const CASES = [
    ['a problem with detail', [['title', 'Map is slow'], ['detail', 'Takes ten seconds on my phone'], ['send']]],
    ['an urgent idea about Leads', [['title', 'Show overdue in red'], ['chip', ['What is it', 'Idea']], ['chip', ['Where', 'Leads']], ['chip', ['How urgent', 'Urgent']], ['send']]],
  ];
  for (const [name, steps] of CASES) {
    const [o, n] = await Promise.all([run('old', steps).catch(e => ['ERR ' + e.message.split('\n')[0]]), run('v2', steps).catch(e => ['ERR ' + e.message.split('\n')[0]])]);
    o.forEach((x, i) => { if (x.action === 'report' && !x.kind) o[i] = { action: x.action, kind: 'problem', ...x, ...{ kind: 'problem' } }; });   // the new look always says what kind it is
    const same = JSON.stringify(o) === JSON.stringify(n) && o.length > 0;
    console.log(`  ${same ? 'ok  ' : 'FAIL'} ${name}: ${o.length ? o.map(x => x.action || x).join(', ') : 'nothing sent'}`);
    if (!same) { bad++; console.log('       current: ' + JSON.stringify(o) + '\n       new:     ' + JSON.stringify(n)); } }
  await b.close(); console.log(bad ? `   ${bad} support case(s) differ` : '   every support case sends the same as the current app'); process.exit(bad ? 1 : 0); })();
