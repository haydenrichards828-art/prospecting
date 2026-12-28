// Open home calls and call sheets send exactly what the current app sends (13 Dec, the Linear rebuild): a result in the
// dial mode (after the Undo time), the open home time, a buyer lead made from an enquiry, enquiries imported from pasted
// rows, and a call sheet around an address. Both apps on one fake server; op aside.
//   PW=... node tools/with_server.js node tools/openhome_requests.js
const NEW = process.env.LOOK === 'new';   // LOOK=new runs the same jobs on the new screens
const { chromium } = require(process.env.PW || 'playwright');
const SB = /hywtghpfhhvbygunokca\.supabase\.co/;
const WRITES = /^(econtact|elist_set|econtact_lead|elist_import|area_list|area_zoned)$/;
const EL = [{ id: 1, listing_id: 11, title: '14 Hill View Cl', address: '14 Hill View Cl', suburb: 'Tarrawanna', open_at: null, archived: false, total: 3, done: 0, coming: 0, maybe: 0 }];
const EC = ['Priya Shah', 'Tom Walsh', 'Kate Nguyen'].map((n, i) => ({ id: i + 1, list_id: 1, name: n, phone: '04' + (12345670 + i * 1111), email: null, enquired_on: `2026-11-${10 + i}`, crm_note: 'Wants the contract', outcome: null, attempts: 0, note: null, lead_id: null, dnc: false }));
const pts = []; for (let i = 0; i < 50; i++) pts.push([-34.3375 + i * 1e-4, 150.9196, i * 20, i % 2 ? 'R2' : 'R3']);
const reply = a => a === 'elists' ? { rows: EL } : a === 'elist' ? { rows: EC } : a === 'econtact_lead' ? { lead_id: 77 } : a === 'elist_import' ? { list_id: 2, added: 2, merged: 0, skipped: 0 }
  : a === 'search' ? { props: [{ id: 5, street_address: '12 Waterloo St', suburb: 'Bulli' }], leads: [], listings: [] } : a === 'area_preview' ? { lat: -34.3375, lng: 150.9196, addr: '12 Waterloo Street, Bulli', pts }
  : a === 'area_list' ? { ok: true, name: 'Around 12 Waterloo St', n: 40 } : a === 'leads' ? { leads: [], listings: [], more: [] } : a === 'list' ? { rows: [] } : a === 'today' ? { today_calls: 0, settings: {}, holidays: [] } : { ok: true, rows: [] };
(async () => { const b = await chromium.launch(); let bad = 0;
  async function run(app, steps) {
    const c = await b.newContext({ viewport: { width: 1440, height: 900 } });
    await c.addInitScript(() => { localStorage.setItem('dp_token', 't'); localStorage.setItem('dp_live', '{"topic":"t","key":"k"}'); localStorage.setItem('dp_view', 'list'); localStorage.removeItem('dp_calls'); localStorage.setItem('dp_r22', '{"buyers":true}'); });
    await c.routeWebSocket(/realtime/, () => {});
    const sent = [];
    await c.route(SB, r => { let j = {}; try { j = JSON.parse(r.request().postData() || '{}'); } catch {} if (WRITES.test(j.action || '')) { const { op, ...rest } = j; sent.push(rest); }
      r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(reply(j.action)) }); });
    await c.route(/^https?:\/\/(?!localhost)(?!hywtghpfhhvbygunokca)/, r => r.abort());
    const p = await c.newPage(), old = app === 'old';
    await p.goto(old ? 'http://localhost:8765/index.html?old=1' : 'http://localhost:8765/v2/index.html?tab=calls'); await p.waitForTimeout(2500);
    for (const [k, v] of steps) {
      if (k === 'list') { if (old) { await p.evaluate(() => { S.view = 'list'; S.ohSel = 1; openEList(1); }); } else { if (NEW) { await p.click('.n-ttl'); await p.waitForTimeout(400); const g = p.locator('.n-pk button:has-text("14 Hill View")'); if (!await g.count()) await p.click('.n-pk button:has-text("Buyers")'); await p.waitForTimeout(300); await g.click(); } else await p.click('nav[aria-label=Lists] button:has-text("14 Hill View")'); } }
      else if (k === 'dial') { if (old) await p.evaluate(() => ohDial65()); else await p.click(NEW ? '.n-go' : 'button:has-text("Start calling")'); }
      else if (k === 'key') await p.keyboard.press(v);
      else if (k === 'wait') await p.waitForTimeout(v);
      else if (k === 'time') { if (old) { await p.evaluate(() => elSettings(1)); await p.waitForTimeout(400); await p.fill('#el_open', '2026-12-20T11:00'); await p.click('#sheet button:has-text("Save time")'); }
        else { await p.click('button[aria-label="List settings"]'); await p.waitForTimeout(400); if (NEW) { await p.click('.np-pick'); await p.waitForTimeout(400); await p.locator('.np-cal button:not([disabled])', { hasText: /^15$/ }).last().click(); await p.waitForTimeout(300); const g = p.locator('.np-cal .np-go'); if (await g.count()) await g.click(); await p.waitForTimeout(300); } else await p.fill('[role=dialog] input[type=datetime-local]', '2026-12-20T11:00'); await p.click('[role=dialog] button:has-text("Save time")'); } }
      else if (k === 'lead') { if (old) { await p.evaluate(() => eMore(1)); await p.waitForTimeout(300); await p.click('#sheet .r2:has-text("Make a buyer lead")'); } else { await p.keyboard.press('m'); await p.waitForTimeout(300); await p.click(NEW ? '[role=menu] >> text=Make a buyer lead' : '[role=dialog] button:has-text("Make a buyer lead")'); } }
      else if (k === 'import') { if (old) { await p.evaluate(() => importSheet()); await p.waitForTimeout(300); await p.fill('#im_addr', '7 Lake Rd'); await p.fill('#im_paste', v); await p.evaluate(() => impParse($('#im_paste').value)); await p.click('#im_go'); }
        else { if (NEW) { await p.click('.n-ttl'); await p.waitForTimeout(400); } await p.click('button:has-text("New call sheet")'); await p.waitForTimeout(300); await p.click('[role=dialog] button:has-text("Open home enquiries")'); await p.waitForTimeout(300); await p.fill('[role=dialog] input[aria-label=Property]', '7 Lake Rd'); await p.fill('[role=dialog] textarea', v); await p.click('[role=dialog] button:text-is("Import")'); } }
      else if (k === 'area') { if (old) { await p.evaluate(() => areaSheet(5)); await p.waitForTimeout(1200); await p.click('#ar3go'); }
        else { if (NEW) { await p.click('.n-ttl'); await p.waitForTimeout(400); } await p.click('button:has-text("New call sheet")'); await p.waitForTimeout(300); await p.click('[role=dialog] button:has-text("Around an address")'); await p.fill('[role=dialog] input[type=search]', 'waterloo'); await p.waitForTimeout(900); await p.click('[role=dialog] button:has-text("Waterloo")'); await p.waitForTimeout(1200); await p.click('[role=dialog] button:has-text("Make call sheet")'); } }
      await p.waitForTimeout(700); }
    await p.waitForTimeout(800); await c.close(); return sent; }
  const CASES = [
    ['coming, after the Undo time', [['list'], ['dial'], ['key', '5'], ['wait', 7600]]],
    ['set the open home time', [['list'], ['time']]],
    ['make a buyer lead', [['list'], ['dial'], ['lead']]],
    ['import pasted enquiries', [['import', 'Name\tMobile\tEmail\nJo Smith\t0412 345 678\tjo@x.com\nSam Lee\t0413 111 222\t']]],
    ['call sheet around an address', [['area']]],
  ];
  for (const [name, steps] of CASES) {
    const [o, n] = await Promise.all([run('old', steps).catch(e => ['ERR ' + e.message.split('\n')[0]]), run('v2', steps).catch(e => ['ERR ' + e.message.split('\n')[0]])]);
    // the new date box picks another day, so there only the shape is compared
    const T = x => NEW && /open home time/.test(name) ? JSON.stringify(x).replace(/\d{4}-\d\d-\d\dT[\d:.]+Z/, 'time') : JSON.stringify(x), same = T(o) === T(n) && o.length > 0;
    console.log(`  ${same ? 'ok  ' : 'FAIL'} ${name}: ${o.length ? o.map(x => x.action || x).join(', ') : 'nothing sent'}`);
    if (!same) { bad++; console.log('       current: ' + JSON.stringify(o) + '\n       new:     ' + JSON.stringify(n)); } }
  await b.close(); console.log(bad ? `   ${bad} open home case(s) differ` : '   every open home case sends the same as the current app'); process.exit(bad ? 1 : 0); })();
