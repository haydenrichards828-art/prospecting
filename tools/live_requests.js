// Live updates read the same as the current app (13 Dec, the Linear rebuild): the realtime channel says leads changed,
// then pipe changed, and each app reads that part again. Both apps against one fake server and one fake channel.
//   PW=... node tools/with_server.js node tools/live_requests.js
const { chromium } = require(process.env.PW || 'playwright');
const SB = /hywtghpfhhvbygunokca\.supabase\.co/;
(async () => { const b = await chromium.launch();
  async function run(app) {
    const c = await b.newContext({ viewport: { width: 1440, height: 900 } });
    await c.addInitScript(() => { localStorage.setItem('dp_token', 't'); localStorage.setItem('dp_live', '{"topic":"t","key":"k"}'); });
    let sock = null; await c.routeWebSocket(/realtime/, ws => { sock = ws; ws.onMessage(m => { const x = JSON.parse(m); if (x.event === 'phx_join') ws.send(JSON.stringify({ event: 'phx_reply', topic: x.topic, payload: { status: 'ok' }, ref: x.ref })); }); });
    let log = [], on = false;
    await c.route(SB, r => { let j = {}; try { j = JSON.parse(r.request().postData() || '{}'); } catch {} if (on && /^(leads|pipeline)$/.test(j.action)) log.push(j.action);
      r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(j.action === 'leads' ? { leads: [], listings: [], more: [] } : { ok: true, rows: [] }) }); });
    await c.route(/^https?:\/\/(?!localhost)(?!hywtghpfhhvbygunokca)/, r => r.abort());
    const p = await c.newPage(); await p.goto(app === 'old' ? 'http://localhost:8765/index.html?old=1' : 'http://localhost:8765/v2/index.html?tab=leads');
    await p.waitForTimeout(4500); if (app === 'old') { await p.evaluate(() => go('leads')); await p.waitForTimeout(800); }
    on = true; const bc = t => sock && sock.send(JSON.stringify({ event: 'broadcast', topic: 'realtime:t', payload: { event: 'change', payload: { t } } }));
    bc('leads'); await p.waitForTimeout(1500); bc('pipe'); await p.waitForTimeout(1500);
    await c.close(); return [...new Set(log)].sort(); }
  const [o, n] = await Promise.all([run('old'), run('v2')]), same = JSON.stringify(o) === JSON.stringify(n) && o.length > 0;
  console.log(`  ${same ? 'ok  ' : 'FAIL'} leads then pipe changed: ${o.join(', ') || 'nothing read'}`); if (!same) console.log('       current: ' + o + '\n       new:     ' + n);
  await b.close(); console.log(same ? '   live updates read the same as the current app' : '   live updates differ'); process.exit(same ? 0 : 1); })();
