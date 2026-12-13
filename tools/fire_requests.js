// Events out to Slack, Zapier and Notion (js/76 fire) go out the same from the new version: with Zapier on, an appraisal
// dragged back to Leads makes the lead (make_lead), then fires lead_added with the same name, phone and address.
// Also checks the new version's Send a test (the current app's button runs the wrong test, js/76 defines int76test twice).
//   PW=... node tools/with_server.js node tools/fire_requests.js
const { chromium } = require(process.env.PW || 'playwright');
const SB = /hywtghpfhhvbygunokca\.supabase\.co/;
const LIST = { calendar: { on: false }, leadform: { on: false }, workmail: { addr: null }, zapier: { on: true, url: 'https://hooks.zapier.com/x', events: ['lead_added'] }, slack: { on: false }, notion: { on: false } };
(async () => { const b = await chromium.launch(); let bad = 0;
  const d0 = await b.newPage(); await d0.route(/^https?:\/\/(?!localhost)/, r => r.abort()); await d0.goto('http://localhost:8765/index.html?old=1#demo'); await d0.waitForTimeout(1500);
  const data = await d0.evaluate(() => ({ leads: demoApi('leads', {}), pipe: demoApi('pipeline', {}) })); await d0.close();
  const reply = (a, integ) => integ ? (a === 'test' ? { ok: true } : LIST) : a === 'leads' ? data.leads : a === 'pipeline' ? data.pipe : a === 'make_lead' ? { lead_id: 50 } : { ok: true, rows: [] };
  async function ctx(sent) { const c = await b.newContext({ viewport: { width: 1440, height: 900 } });
    await c.addInitScript(() => { localStorage.setItem('dp_token', 't'); localStorage.removeItem('dp_sort83'); localStorage.setItem('dp_live', '{"topic":"t","key":"k"}'); });
    await c.routeWebSocket(/realtime/, () => {});
    await c.route(SB, r => { const integ = /\/integrations$/.test(r.request().url()); let j = {}; try { j = JSON.parse(r.request().postData() || '{}'); } catch {}
      if (/^(make_lead|fire|test)$/.test(j.action || '')) { const { op, ...rest } = j; sent.push(rest); }
      r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(reply(j.action, integ)) }); });
    await c.route(/^https?:\/\/(?!localhost)(?!hywtghpfhhvbygunokca)/, r => r.abort()); return c; }
  async function drag(app) { const sent = [], c = await ctx(sent), p = await c.newPage();
    if (app === 'old') { await p.goto('http://localhost:8765/index.html?old=1'); await p.waitForTimeout(2500); await p.evaluate(() => sideGo('board')); } else await p.goto('http://localhost:8765/v2/index.html?tab=board');
    await p.waitForTimeout(4500);   // the integrations list loads 4 seconds after opening
    const col = k => app === 'old' ? `#main .bd3 .bc3.${k}` : `section[data-col=${k}]`, card = app === 'old' ? `${col('ap')} .cd3:has-text("Helen Marsh")` : `${col('ap')} [role=button]:has-text("Helen Marsh")`;
    const a = await p.locator(card).first().boundingBox(), t = await p.locator(col('ld')).first().boundingBox();
    await p.mouse.move(a.x + 60, a.y + a.height / 2); await p.mouse.down();
    for (let i = 1; i <= 12; i++) await p.mouse.move(a.x + 60 + (t.x + 120 - a.x - 60) * i / 12, a.y + a.height / 2 + (t.y + 200 - a.y - a.height / 2) * i / 12);
    await p.waitForTimeout(150); await p.mouse.up(); await p.waitForTimeout(2000); await c.close(); return sent; }
  const [o, n] = await Promise.all([drag('old'), drag('v2')]);
  // the event and what was made must match; the person's details may be filled in only by the new version (the current app
  // looks the owner up in its leads before the new lead exists, so it sends nulls; the new version finds them)
  const shape = xs => JSON.stringify(xs.map(x => x.action === 'fire' ? { action: x.action, event: x.event } : x));
  const same = shape(o) === shape(n) && o.some(x => x.action === 'fire');
  console.log(`  ${same ? 'ok  ' : 'FAIL'} a lead made with Zapier on: ${o.map(x => x.action).join(', ') || 'nothing sent'}, new version sends ${JSON.stringify((n.find(x => x.action === 'fire') || {}).data)}`);
  if (!same) { bad++; console.log('       current: ' + JSON.stringify(o) + '\n       new:     ' + JSON.stringify(n)); }
  // Send a test, new version only
  const sent = [], c = await ctx(sent), p = await c.newPage(); await p.goto('http://localhost:8765/v2/index.html?tab=settings'); await p.waitForTimeout(2000);
  await p.click('button:has-text("Integrations") >> nth=-1'); await p.waitForTimeout(800); await p.click('button:has-text("Zapier") >> nth=0'); await p.click('[role=dialog] button:text-is("Send a test")'); await p.waitForTimeout(800); await c.close();
  const ok = JSON.stringify(sent) === JSON.stringify([{ action: 'test', kind: 'zapier' }]);
  console.log(`  ${ok ? 'ok  ' : 'FAIL'} Send a test (new version only): ${JSON.stringify(sent)}`); if (!ok) bad++;
  await b.close(); console.log(bad ? `   ${bad} event case(s) differ` : '   events go out the same as the current app'); process.exit(bad ? 1 : 0); })();
