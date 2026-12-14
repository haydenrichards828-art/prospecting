// The call screen logs exactly what the current app logs (13 Dec, the Linear rebuild). Both apps run signed in against
// one fake server holding the current demo's call list; the same keys and buttons are pressed in each, and the changes
// each one sends are compared word for word. The timing stamps (t_shown, t_dial, t_back) are compared by whether they
// are set, since the two runs happen a moment apart; the op key is left out.
//   PW=... node tools/with_server.js node tools/calls_requests.js [name]
const { chromium } = require(process.env.PW || 'playwright');
const SB = /hywtghpfhhvbygunokca\.supabase\.co/;
const WRITES = /^(outcome|undo_outcome|work_event|report_issue|set_value|save_contact|regenerate)$/;
(async () => { const b = await chromium.launch(); let bad = 0;
  const d0 = await b.newPage(); await d0.route(/^https?:\/\/(?!localhost)/, r => r.abort()); await d0.goto('http://localhost:8765/index.html?old=1#demo'); await d0.waitForTimeout(1500);
  const data = await d0.evaluate(() => ({ list: demoApi('list', { type: 'seller' }), ll: demoApi('list', { type: 'landlord' }), today: demoApi('today', {}), cb: demoApi('callbacks', {}), el: demoApi('elists', {}) })); await d0.close();
  const reply = (a, j) => a === 'list' ? (j.type === 'landlord' ? data.ll : data.list) : a === 'today' ? data.today : a === 'callbacks' ? data.cb : a === 'elists' ? data.el : a === 'outcome' ? { id: 777, lead_id: j.outcome === 'lead' ? 9001 : undefined } : a === 'live' ? { topic: 't', key: 'k' } : { ok: true, rows: [] };

  async function run(app, steps) {
    const c = await b.newContext({ viewport: { width: 1440, height: 900 } });
    await c.addInitScript(() => { localStorage.setItem('dp_token', 't'); localStorage.setItem('dp_view', 'call'); localStorage.setItem('dp_live', '{"topic":"t","key":"k"}'); localStorage.removeItem('dp_calls'); });
    await c.routeWebSocket(/realtime/, () => {});
    const sent = [];
    await c.route(SB, r => { let j = {}; try { j = JSON.parse(r.request().postData() || '{}'); } catch {}
      if (WRITES.test(j.action || '')) { const { op, t_shown, t_dial, t_back, ms, ...rest } = j; sent.push({ ...rest, ...(j.action === 'outcome' ? { t_shown: !!t_shown, t_dial: !!t_dial, t_back: !!t_back } : {}), ...(j.action === 'work_event' ? { ms: typeof ms } : {}) }); }
      r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(reply(j.action, j)) }); });
    await c.route(/^https?:\/\/(?!localhost)(?!hywtghpfhhvbygunokca)/, r => r.abort());
    const p = await c.newPage();
    await p.goto(app === 'old' ? 'http://localhost:8765/index.html?old=1' : 'http://localhost:8765/v2/index.html?tab=calls'); await p.waitForTimeout(2500);
    if (app === 'old') await p.evaluate(() => { if (S.view !== 'call') setView('call'); }); await p.waitForTimeout(500);
    const who = await p.evaluate(app => (app === 'old' ? document.querySelector('#main .nm2') : document.querySelector('main h1 + div h1, main [class] h1:not(:first-child)') || [...document.querySelectorAll('main h1')].pop())?.textContent || '', app);
    for (const s of steps) await s(p, app);
    await p.waitForTimeout(900); await c.close(); return { sent, who }; }
  const key = k => async p => { await p.keyboard.press(k); await p.waitForTimeout(500); };
  const click = t => async p => { await p.click(`text="${t}"`, { timeout: 3000 }); await p.waitForTimeout(500); };
  const note = t => async (p, app) => { await p.fill(app === 'old' ? '#note2' : 'textarea[aria-label="Notes"]', t); await p.waitForTimeout(200); };
  const CASES = [
    ['no answer (key 1)', [key('1')]],
    ['not selling with a note', [note('Said maybe next year'), key('Escape'), key('2')]],
    ['call back, tomorrow 10am', [key('3'), click('Tomorrow 10am')]],
    ['call back in 6 months', [key('3'), click('Months or years from now'), click('6 months')]],
    ['lead', [key('4')]],
    ['appraisal booked with no time', [key('5'), click('No time')]],
    ['skip', [key('s')]],
    ['no answer, then Undo', [key('1'), async p => { await p.click('button:has-text("Undo")'); await p.waitForTimeout(500); }]],
    ['something is wrong: already sold', [key('m'), click('Something is wrong'), async (p, app) => { await p.click(app === 'old' ? '#sheet button:has-text("sold")' : 'text="Already sold"'); await p.waitForTimeout(500); }]],
    ['do not call', [key('m'), async (p, app) => { await p.click(app === 'old' ? '#sheet button:has-text("Do not call")' : '[role=dialog] button:has-text("Do not call")'); await p.waitForTimeout(400); await p.click(app === 'old' ? '#sheet button.dan' : '[role=dialog] button:has-text("Do not call") >> nth=-1'); await p.waitForTimeout(500); }]],
    ['fix the name and number', [async (p, app) => { if (app === 'old') await p.evaluate(() => editContact2(queue()[0].property_id)); else await p.click('h1[data-tip="Tap to edit names and numbers"]'); await p.waitForTimeout(500);
      await p.fill(app === 'old' ? '#ec_name' : '[role=dialog] input[aria-label=Name]', 'Margaret Collins-Smith'); await p.fill(app === 'old' ? '#ec_phone' : '[role=dialog] input[aria-label=Phone]', '0491 570 999');
      await p.click(app === 'old' ? '#ec_go' : '[role=dialog] button:text-is("Save")'); await p.waitForTimeout(600); }]],
  ];
  const only = process.argv[2];
  for (const [name, steps] of CASES) { if (only && !name.includes(only)) continue;
    const [o, n] = await Promise.all([run('old', steps), run('v2', steps)]);
    const same = JSON.stringify(o.sent) === JSON.stringify(n.sent);
    console.log(`  ${same ? 'ok  ' : 'FAIL'} ${name}: ${o.sent.length ? o.sent.map(x => x.action + (x.outcome ? ' ' + x.outcome : x.kind ? ' ' + x.kind : '')).join(', ') : 'nothing sent'}`);
    if (!same) { bad++; console.log('       current: ' + JSON.stringify(o.sent) + '\n       new:     ' + JSON.stringify(n.sent)); } }
  await b.close(); console.log(bad ? `   ${bad} call case(s) differ` : '   every call case sends the same as the current app'); process.exit(bad ? 1 : 0); })();
