// Integrations sends exactly what the current app sends (13 Dec, the Linear rebuild): Calendar turned on and off, which
// events go in it, the work email, Website enquiries on, Slack and Zapier connected (on, off, save and reset on the
// integrations function). Both apps on one fake server; op aside.
//   PW=... node tools/with_server.js node tools/integrations_requests.js
const { chromium } = require(process.env.PW || 'playwright');
const SB = /hywtghpfhhvbygunokca\.supabase\.co/;
const WRITES = /^(on|off|save|reset|test|fire)$/;
const OFF = { calendar: { on: false }, leadform: { on: false }, workmail: { addr: null }, slack: { on: false }, zapier: { on: false }, notion: { on: false }, linear: { on: true }, dncr: { on: false } };
const ON = { ...OFF, calendar: { on: true, url: 'https://x.invalid/cal?k=1', what: ['appraisals', 'callbacks'] }, leadform: { on: true, url: 'https://x.invalid/lead?k=1', source: 'Website' }, slack: { on: true, url: 'https://hooks.slack.com/a', events: ['sold'] } };
(async () => { const b = await chromium.launch(); let bad = 0;
  async function run(app, list, steps) {
    const c = await b.newContext({ viewport: { width: 1440, height: 900 } });
    await c.addInitScript(() => { localStorage.setItem('dp_token', 't'); localStorage.setItem('dp_live', '{"topic":"t","key":"k"}'); });
    await c.routeWebSocket(/realtime/, () => {});
    const sent = [];
    await c.route(SB, r => { const u = r.request().url(); let j = {}; try { j = JSON.parse(r.request().postData() || '{}'); } catch {}
      const integ = /\/integrations$/.test(u); if (integ && WRITES.test(j.action || '')) { const { op, ...rest } = j; sent.push(rest); }
      r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(integ ? list : j.action === 'leads' ? { leads: [], listings: [], more: [] } : { ok: true, rows: [] }) }); });
    await c.route(/^https?:\/\/(?!localhost)(?!hywtghpfhhvbygunokca)/, r => r.abort());
    const p = await c.newPage(), old = app === 'old';
    await p.goto(old ? 'http://localhost:8765/index.html?old=1' : 'http://localhost:8765/v2/index.html?tab=settings'); await p.waitForTimeout(2500);
    if (old) { await p.evaluate(() => { go('settings'); }); await p.waitForTimeout(800); await p.evaluate(() => set76('int')); }
    else await p.click('button:has-text("Integrations") >> nth=-1');
    await p.waitForTimeout(1200);
    for (const [k, v] of steps) {
      if (k === 'flip') await p.click(`[role=switch][aria-label="${v}"]`);
      else if (k === 'open') { if (old) await p.evaluate(e => (0, eval)(e), v[0]); else await p.click(`button:has-text("${v[1]}") >> nth=0`); }
      else if (k === 'what') await p.click(old ? `.wh76 .r2:has-text("${v}")` : `[role=dialog] [role=switch]:has-text("${v}")`);
      else if (k === 'fill') await p.fill(old ? v[0] : `[role=dialog] [aria-label="${v[1]}"]`, v[2]);
      else if (k === 'gmail') await p.click(old ? '.wk76 button[data-k=gmail]' : '[role=dialog] [role=radio]:has-text("Gmail")');
      else if (k === 'btn') await p.click(old ? `#ov button:text-is("${v}")` : `[role=dialog] button:text-is("${v}")`);
      await p.waitForTimeout(700); }
    await p.waitForTimeout(600); await c.close(); return sent; }
  const CASES = [
    ['turn Calendar on', OFF, [['flip', 'Calendar']]],
    ['turn Calendar off', ON, [['flip', 'Calendar']]],
    ['add lead follow ups to the calendar', ON, [['open', ['int76cal()', 'Calendar']], ['what', 'Lead follow ups']]],
    ['reset the calendar link', ON, [['open', ['int76cal()', 'Calendar']], ['btn', 'Reset link']]],
    ['save the work email', OFF, [['open', ['int76mail()', 'Work email']], ['fill', ['#wm76', 'Work email', 'hayden@dignam.com.au']], ['gmail'], ['btn', 'Save']]],
    ['turn Website enquiries on', OFF, [['flip', 'Website enquiries']]],
    ['connect Slack', OFF, [['open', ["int76hook('slack')", 'Slack']], ['fill', ['#hk76', 'Webhook address', 'https://hooks.slack.com/services/T1/B2/c3']], ['btn', 'Connect']]],
    ['turn Slack off', ON, [['open', ["int76hook('slack')", 'Slack']], ['btn', 'Turn off']]],
  ];
  for (const [name, list, steps] of CASES) {
    const [o, n] = await Promise.all([run('old', list, steps).catch(e => ['ERR ' + e.message.split('\n')[0]]), run('v2', list, steps).catch(e => ['ERR ' + e.message.split('\n')[0]])]);
    const same = JSON.stringify(o) === JSON.stringify(n) && o.length > 0;
    console.log(`  ${same ? 'ok  ' : 'FAIL'} ${name}: ${o.length ? o.map(x => x.action || x).join(', ') : 'nothing sent'}`);
    if (!same) { bad++; console.log('       current: ' + JSON.stringify(o) + '\n       new:     ' + JSON.stringify(n)); } }
  await b.close(); console.log(bad ? `   ${bad} integration case(s) differ` : '   every integration case sends the same as the current app'); process.exit(bad ? 1 : 0); })();
