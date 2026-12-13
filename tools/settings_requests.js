// Settings sends exactly what the current app sends (13 Dec, the Linear rebuild): list and targets, when people come
// back, rebuild the list, a template saved and deleted, Google Sheets import, bring someone back, a better call order.
// Both apps on one fake server; op aside.   PW=... node tools/with_server.js node tools/settings_requests.js
const { chromium } = require(process.env.PW || 'playwright');
const SB = /hywtghpfhhvbygunokca\.supabase\.co/;
const WRITES = /^(settings|regenerate|save_template|delete_template|import_leads_sheet|restore_removed|approve_version|reject_version)$/;
const SET = { seller_list_size: 800, landlord_list_size: 200, control_pct: 0.2, require_dncr_wash: true, quiet_start: '08:00:00', quiet_end: '20:00:00', daily_target: 100, target_rate: 3 };
const TPL = { rows: [{ id: 7, name: 'Appraisal confirmation', body: 'Hi {first_name}, see you {appt_date}. Marlowe', default_delay: 'now' }, { id: 8, name: 'Call back', body: 'Hi {first_name}, I will call you {callback_date}.', default_delay: '1w' }] };
const reply = a => a === 'overview' ? { settings: SET, versions: [{ version: 7, approved: false, notes: 'current weights 3.1 per 100 answered, proposed 3.6' }] }
  : a === 'today' ? { today_calls: 0, settings: SET, holidays: [] } : a === 'templates' ? TPL : a === 'regenerate' ? { rows: 12 } : a === 'import_leads_sheet' ? { added: 2, skipped: 1 }
  : a === 'removed_list' ? { rows: [{ ref: 'p:5', owner_name: 'Tony Lee', reason: 'reported: sold', street_address: '3 Demo St', suburb: 'Bulli', until: null }] } : { ok: true, rows: [] };
(async () => { const b = await chromium.launch(); let bad = 0;
  async function run(app, steps) {
    const c = await b.newContext({ viewport: { width: 1440, height: 900 } });
    await c.addInitScript(() => { localStorage.setItem('dp_token', 't'); localStorage.setItem('dp_live', '{"topic":"t","key":"k"}'); localStorage.removeItem('dp_calls'); });
    await c.routeWebSocket(/realtime/, () => {});
    const sent = [];
    await c.route(SB, r => { let j = {}; try { j = JSON.parse(r.request().postData() || '{}'); } catch {} if (WRITES.test(j.action || '')) { const { op, ...rest } = j; sent.push(rest); }
      r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(reply(j.action)) }); });
    await c.route(/^https?:\/\/(?!localhost)(?!hywtghpfhhvbygunokca)/, r => r.abort());
    const p = await c.newPage(), old = app === 'old', dlg = old ? '#sheet' : '[role=dialog]';
    await p.goto(old ? 'http://localhost:8765/index.html?old=1' : 'http://localhost:8765/v2/index.html?tab=settings'); await p.waitForTimeout(2500);
    if (old) { await p.evaluate(() => go('settings')); await p.waitForTimeout(1500); }
    for (const [k, v, w] of steps) {
      if (k === 'row') await p.click(old ? `#main .r2:has-text("${v}")` : `main button:has-text("${v}"), [role=main] button:has-text("${v}"), button:has-text("${v}") >> nth=0`);
      else if (k === 'fill') await p.fill(old ? v : w, '120');
      else if (k === 'fillv') await p.fill(old ? v[0] : v[1], w);
      else if (k === 'btn') await p.click(`${dlg} button:text-is("${v}")`);
      else if (k === 'ok') await p.click(old ? `#askyes` : `button:text-is("${v}") >> nth=-1`);
      else if (k === 'tpl') await p.click(old ? '#sheet .tr32 >> nth=0' : '[role=dialog] button:has-text("Appraisal confirmation")');
      else if (k === 'top') await p.click(`button:text-is("${v}")`);
      await p.waitForTimeout(600); }
    await p.waitForTimeout(800); await c.close(); return sent; }
  const CASES = [
    ['calls per day 120', [['row', 'Daily target'], ['fill', '#s7', '[role=dialog] label:has-text("Calls per day") input'], ['btn', 'Save']]],
    ['missed call comes back after 120 days', [['row', 'When people come back'], ['fill', '#r_noanswer_gap_days', '[role=dialog] input[aria-label="Missed call, days"]'], ['btn', 'Save']]],
    ['rebuild today\'s list', [['row', "Rebuild today's list"], ['ok', 'Rebuild']]],
    ['template renamed', [['row', 'Message templates'], ['tpl'], ['fillv', ['#tn7', '[role=dialog] input[aria-label=Name]'], 'Appraisal booked'], ['btn', 'Save']]],
    ['template deleted', [['row', 'Message templates'], ['tpl'], ['btn', 'Delete'], ['ok', 'Delete']]],
    ['Google Sheets import', [['row', 'Import leads from Google Sheets'], ['fillv', ['#gs_url', '[role=dialog] input[aria-label="Sheet link"]'], 'https://docs.google.com/spreadsheets/d/abc'], ['btn', 'Import leads']]],
    ['bring someone back', [['row', 'Taken off the list'], ['btn', 'Bring back']]],
  ];
  // A better call order to approve: the current app never shows it, because js/06 puts it after the Settings heading,
  // which a later change took away (a current app bug). The new app shows it at the top and sends what index.html meant.
  const V2ONLY = [['use the better call order', [['top', 'Use it']], [{ action: 'approve_version', version: 7 }]], ['not now on the better call order', [['top', 'Not now']], [{ action: 'reject_version', version: 7 }]]];
  for (const [name, steps] of CASES) {
    const [o, n] = await Promise.all([run('old', steps).catch(e => ['ERR ' + e.message.split('\n')[0]]), run('v2', steps).catch(e => ['ERR ' + e.message.split('\n')[0]])]);
    // the new app sends only the settings that changed (13 Dec: a blank box once saved the list size as 0), so a
    // settings save matches when every value it sends is the same as the current app's
    const sub = (a, b) => a.length === b.length && a.every((x, i) => x && b[i] && x.action === 'settings' && b[i].action === 'settings' && Object.keys(b[i].values || {}).length > 0 && Object.entries(b[i].values).every(([k, v]) => JSON.stringify(x.values?.[k]) === JSON.stringify(v)));
    const same = (JSON.stringify(o) === JSON.stringify(n) || sub(o, n)) && o.length > 0;
    console.log(`  ${same ? 'ok  ' : 'FAIL'} ${name}: ${o.length ? o.map(x => x.action || x).join(', ') : 'nothing sent'}`);
    if (!same) { bad++; console.log('       current: ' + JSON.stringify(o) + '\n       new:     ' + JSON.stringify(n)); } }
  for (const [name, steps, want] of V2ONLY) { const n = await run('v2', steps).catch(() => []), same = JSON.stringify(n) === JSON.stringify(want);
    console.log(`  ${same ? 'ok  ' : 'FAIL'} ${name} (new app only, current app bug): ${n.map(x => x.action).join(', ') || 'nothing sent'}`); if (!same) bad++; }
  await b.close(); console.log(bad ? `   ${bad} settings case(s) differ` : '   every settings case sends the same as the current app'); process.exit(bad ? 1 : 0); })();
