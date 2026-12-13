// The board's moves send exactly what the current app sends (13 Dec, the Linear rebuild). Both apps run signed in against
// the same fake server holding the current demo's people and deals, the same card is dragged to the same column in each,
// and the changes each app sends are compared word for word (the op key aside). Reads are not compared.
//   PW=... node tools/with_server.js node tools/board_requests.js
const { chromium } = require(process.env.PW || 'playwright');
const SB = /hywtghpfhhvbygunokca\.supabase\.co/;
const WRITES = /^(set_stage|add_pipeline|make_lead|lead_note|save_lead|set_value)$/;
(async () => { const b = await chromium.launch(); let bad = 0;
  // the current demo's data, with two homes linked so every kind of move happens: Grace has a home not on the board yet,
  // Owen is the person on Ken's listing
  const d0 = await b.newPage(); await d0.route(/^https?:\/\/(?!localhost)/, r => r.abort()); await d0.goto('http://localhost:8765/index.html?old=1#demo'); await d0.waitForTimeout(1500);
  const data = await d0.evaluate(() => ({ leads: demoApi('leads', {}), pipe: demoApi('pipeline', {}) })); await d0.close();
  data.leads.leads.find(l => l.name === 'Grace Holloway').property_id = 201;
  data.leads.leads.find(l => l.name === 'Owen Fraser').property_id = 105;
  data.pipe.rows.find(x => x.property_id === 105).lead_id = data.leads.leads.find(l => l.name === 'Owen Fraser').id;
  const reply = a => a === 'leads' ? data.leads : a === 'pipeline' ? data.pipe : a === 'add_pipeline' ? { property_id: 900 } : a === 'make_lead' ? { lead_id: 50 } : { ok: true, rows: [] };

  async function run(app, move) {
    const c = await b.newContext({ viewport: { width: 1440, height: 900 } }); await c.addInitScript(() => { localStorage.setItem('dp_token', 't'); localStorage.removeItem('dp_sort83'); localStorage.setItem('dp_live', '{"topic":"test","key":"test"}'); });
    await c.routeWebSocket(/realtime/, () => {});   // the live updates socket goes nowhere (and its config is set above, so no 'live' read flushes the Undo queue)
    const sent = []; let left = false;
    await c.route(SB, r => { let j = {}; try { j = JSON.parse(r.request().postData() || '{}'); } catch {}
      if (!left && WRITES.test(j.action || '')) { const { op, ...rest } = j; sent.push(rest); }
      r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(reply(j.action)) }); });
    await c.route(/^https?:\/\/(?!localhost)(?!hywtghpfhhvbygunokca)/, r => r.abort());
    const p = await c.newPage(); p.on('framenavigated', f => { if (f === p.mainFrame() && app === 'v2' && !left && !/\/v2\//.test(f.url())) left = f.url(); });
    if (app === 'old') { await p.goto('http://localhost:8765/index.html?old=1'); await p.waitForTimeout(2500); await p.evaluate(() => sideGo('board')); }
    else await p.goto('http://localhost:8765/v2/index.html?tab=board');
    await p.waitForTimeout(2000);
    const col = k => app === 'old' ? `#main .bd3 .bc3.${k}` : `section[data-col=${k}]`;
    const card = (k, name) => app === 'old' ? `${col(k)} .cd3:has-text("${name}")` : `${col(k)} [role=button]:has-text("${name}")`;
    const a = await p.locator(card(move.from, move.who)).first().boundingBox(), t = await p.locator(col(move.to)).first().boundingBox();
    await p.mouse.move(a.x + 60, a.y + a.height / 2); await p.mouse.down();
    for (let i = 1; i <= 12; i++) await p.mouse.move(a.x + 60 + (t.x + 120 - a.x - 60) * i / 12, a.y + a.height / 2 + (t.y + 200 - a.y - a.height / 2) * i / 12);
    await p.waitForTimeout(150); await p.mouse.up(); await p.waitForTimeout(700);
    if (move.yes) await p.click(`button:has-text("${move.yes}")`).catch(() => {});
    if (move.undo) { await p.waitForTimeout(400); await p.click('button:has-text("Undo")', { timeout: 3000 }).catch(e => console.log('   (' + app + ' had no Undo: ' + e.message.split('\n')[0] + ')')); }
    await p.waitForTimeout(move.wait || 1200);
    const url = left || p.url(), form = app === 'v2' ? await p.isVisible('[role=dialog] >> text="Move to Appraisals"').catch(() => false) : null; await c.close(); return { sent, url, form }; }

  const MOVES = [
    { name: 'a lead with an address to Appraisals (adds the home)', who: 'Nina Patel', from: 'ld', to: 'ap' },
    { name: 'a lead whose home is not on the board to Listings (asks, then sends at once)', who: 'Grace Holloway', from: 'ld', to: 'ls', yes: 'Yes, listed' },
    { name: 'a lead whose home is listed to Appraisals (sent after the Undo time)', who: 'Owen Fraser', from: 'ld', to: 'ap', wait: 8500 },
    { name: 'an appraisal to Listings (asks, sent after the Undo time)', who: 'Rita Cole', from: 'ap', to: 'ls', yes: 'Yes, listed', wait: 8500 },
    { name: 'a listing to Appraisals, then Undo (nothing sent)', who: 'Wendy Park', from: 'ls', to: 'ap', undo: true, wait: 8500 },
    { name: 'an appraisal with nobody on it to Leads (makes the lead)', who: 'Helen Marsh', from: 'ap', to: 'ld' },
    { name: 'a lead with no address to Appraisals (opens the form, nothing sent)', who: 'Jo Smith', from: 'ld', to: 'ap' },
  ];
  const only = process.argv[2];
  for (const m of MOVES) { if (only && !m.who.includes(only)) continue;
    const [o, n] = await Promise.all([run('old', m), run('v2', m)]);
    const same = JSON.stringify(o.sent) === JSON.stringify(n.sent);
    console.log(`  ${same ? 'ok  ' : 'FAIL'} ${m.name}: ${o.sent.length ? o.sent.map(x => x.action).join(', ') : 'nothing sent'}`);
    if (!same) { bad++; console.log('       current: ' + JSON.stringify(o.sent) + '\n       new:     ' + JSON.stringify(n.sent)); }
    if (m.who === 'Jo Smith' && !n.form) { bad++; console.log('  FAIL the new version should open the move form for Jo Smith'); } }
  await b.close(); console.log(bad ? `   ${bad} board move(s) differ` : '   every board move sends the same as the current app'); process.exit(bad ? 1 : 0); })();
