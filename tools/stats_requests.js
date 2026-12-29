// Stats asks the server for exactly what the current app asks for (13 Dec, the Linear rebuild): this week, every call
// ever (best time to call), then Month. Both apps on one fake server.   PW=... node tools/with_server.js node tools/stats_requests.js
const { chromium } = require(process.env.PW || 'playwright');
const SB = /hywtghpfhhvbygunokca\.supabase\.co/;
(async () => { const b = await chromium.launch();
  async function run(app) {
    const c = await b.newContext({ viewport: { width: 1440, height: 900 } });
    await c.addInitScript(() => { localStorage.setItem('dp_token', 't'); localStorage.setItem('dp_live', '{"topic":"t","key":"k"}'); localStorage.setItem('dp_st9', 'week'); });
    await c.routeWebSocket(/realtime/, () => {});
    const sent = [];
    await c.route(SB, r => { let j = {}; try { j = JSON.parse(r.request().postData() || '{}'); } catch {} if (j.action === 'stats') sent.push(JSON.stringify({ from: j.from, to: j.to }));
      r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(j.action === 'stats' ? { calls: 0, goal: 500, mix: {}, time: {}, heat: [], heat_calls: 0, suburbs: [] } : { ok: true, rows: [] }) }); });
    await c.route(/^https?:\/\/(?!localhost)(?!hywtghpfhhvbygunokca)/, r => r.abort());
    const p = await c.newPage(), old = app === 'old';
    await p.goto(old ? 'http://localhost:8765/index.html?old=1' : 'http://localhost:8765/v2/index.html?look=new&tab=stats'); await p.waitForTimeout(2500);
    if (old) { await p.evaluate(() => go('insights')); await p.waitForTimeout(1200); }
    await p.click('button[role=tab]:text-is("Month")'); await p.waitForTimeout(1000);
    await c.close(); return [...new Set(sent)].sort(); }
  const [o, n] = await Promise.all([run('old'), run('v2')]), same = JSON.stringify(o) === JSON.stringify(n) && o.length > 0;
  console.log(`  ${same ? 'ok  ' : 'FAIL'} week, every call ever, then month: ${o.length} stats reads`); if (!same) console.log('       current: ' + o.join(' ') + '\n       new:     ' + n.join(' '));
  await b.close(); console.log(same ? '   Stats reads the same as the current app' : '   Stats reads differ'); process.exit(same ? 0 : 1); })();
