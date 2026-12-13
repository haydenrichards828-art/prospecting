// Text them and Refer send exactly what the current app sends (13 Dec, the Linear rebuild): from the call screen, a
// written text copied (log_send), and a referral saved (save_referral). Both apps on one fake server; op aside.
//   PW=... node tools/with_server.js node tools/text_requests.js
const { chromium } = require(process.env.PW || 'playwright');
const SB = /hywtghpfhhvbygunokca\.supabase\.co/;
const WRITES = /^(log_send|save_referral|save_partner|schedule_message)$/;
(async () => { const b = await chromium.launch(); let bad = 0;
  const d0 = await b.newPage(); await d0.route(/^https?:\/\/(?!localhost)/, r => r.abort()); await d0.goto('http://localhost:8765/index.html?old=1#demo'); await d0.waitForTimeout(1500);
  const data = await d0.evaluate(() => ({ list: demoApi('list', { type: 'seller' }), today: demoApi('today', {}), cb: demoApi('callbacks', {}) })); await d0.close();
  const partners = { partners: [{ id: 1, name: 'Sarah Lee', business: 'Coast Mortgage Co', kind: 'finance', phone: '0400222333' }], referrals: [] };
  const reply = a => a === 'list' ? data.list : a === 'today' ? data.today : a === 'callbacks' ? data.cb : a === 'referrals' ? partners : a === 'templates' ? { rows: [{ id: 7, name: 'Appraisal confirmation', body: 'Hi {first_name}, see you {appt_date}. Marlowe', default_delay: 'now' }, { id: 8, name: 'Call back', body: 'Hi {first_name}, I will call you {callback_date}.', default_delay: '1w' }] } : a === 'preview_message' ? { body: 'Hi Tony, see you soon. Marlowe', phone: '0491570159' } : a === 'outcome' ? { id: 777 } : { ok: true, rows: [] };
  async function run(app, steps) {
    const c = await b.newContext({ viewport: { width: 1440, height: 900 }, permissions: ['clipboard-read', 'clipboard-write'] });
    await c.addInitScript(() => { localStorage.setItem('dp_token', 't'); localStorage.setItem('dp_view', 'call'); localStorage.setItem('dp_live', '{"topic":"t","key":"k"}'); localStorage.removeItem('dp_calls'); });
    await c.routeWebSocket(/realtime/, () => {});
    const sent = [];
    await c.route(SB, r => { let j = {}; try { j = JSON.parse(r.request().postData() || '{}'); } catch {} if (WRITES.test(j.action || '')) { const { op, ...rest } = j; sent.push(rest); }
      r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(reply(j.action)) }); });
    await c.route(/^https?:\/\/(?!localhost)(?!hywtghpfhhvbygunokca)/, r => r.abort());
    const p = await c.newPage(), old = app === 'old';
    await p.goto(old ? 'http://localhost:8765/index.html?old=1' : 'http://localhost:8765/v2/index.html?tab=calls'); await p.waitForTimeout(2500);
    if (old) await p.evaluate(() => { if (S.view !== 'call') setView('call'); }); await p.waitForTimeout(400);
    if (steps[0] && steps[0][0] !== 'appr') { await p.keyboard.press('t'); await p.waitForTimeout(600); }
    for (const [k, v] of steps) {
      if (k === 'opt') await p.click(old ? `#sheet .later2 button:has-text("${v}")` : `[role=dialog] button:text-is("${v}")`);
      else if (k === 'btn') await p.click(old ? `#sheet button:text-is("${v}")` : `[role=dialog] button:text-is("${v}")`);
      else if (k === 'refer') await p.click(old ? '#sheet .r2:has-text("Refer them")' : '[role=dialog] button:has-text("Refer them")');
      else if (k === 'partner') await p.click(old ? `#sheet .rfp:has-text("${v}")` : `[role=dialog] button:has-text("${v}")`);
      else if (k === 'appr') { await p.keyboard.press('5'); await p.waitForTimeout(400); await p.click('text="No time"'); await p.waitForTimeout(1500); }
      else if (k === 'when') await p.click(old ? `#mw button:text-is("${v}")` : `[role=dialog] [aria-label="When"] button:text-is("${v}")`);
      else if (k === 'sendmsg') await p.click(old ? '#msend' : '[role=dialog] button:has-text("Send ")');
      else if (k === 'note') await p.fill(old ? '#rf_note' : '[role=dialog] textarea[aria-label="Note for them"]', v);
      else if (k === 'ok') await p.check(old ? '#rf_ok' : '[role=dialog] input[type=checkbox]');
      await p.waitForTimeout(500); }
    await p.waitForTimeout(700); await c.close(); return sent; }
  const CASES = [
    ['just checking in, copied', [['opt', 'Just checking in'], ['btn', 'Copy']]],
    ['offer an appraisal, copied', [['opt', 'Offer a free appraisal'], ['btn', 'Copy']]],
    ['after an appraisal: the confirmation sent tomorrow', [['appr'], ['when', 'Tomorrow'], ['sendmsg']]],
    ['refer to Sarah Lee', [['refer'], ['partner', 'Sarah Lee'], ['note', 'Needs pre approval'], ['ok'], ['btn', 'Save referral']]],
  ];
  for (const [name, steps] of CASES) {
    const [o, n] = await Promise.all([run('old', steps), run('v2', steps)]);
    const same = JSON.stringify(o) === JSON.stringify(n);
    console.log(`  ${same ? 'ok  ' : 'FAIL'} ${name}: ${o.length ? o.map(x => x.action).join(', ') : 'nothing sent'}`);
    if (!same) { bad++; console.log('       current: ' + JSON.stringify(o) + '\n       new:     ' + JSON.stringify(n)); } }
  await b.close(); console.log(bad ? `   ${bad} text case(s) differ` : '   every text case sends the same as the current app'); process.exit(bad ? 1 : 0); })();
