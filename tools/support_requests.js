// Support sends exactly what the current app sends (13 Dec, the Linear rebuild): a problem reported to Hayden with a
// title and detail, and an idea marked urgent. Device and app version naturally differ between the two apps and are
// left out of the comparison. The new look is a messaging page (29 Dec): one box, no "how urgent", and it asks for a chat,
// so those are evened out, and what follows (another message, a reply arriving, a failed send) is checked on its own below. Both apps on one fake server.   PW=... node tools/with_server.js node tools/support_requests.js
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
      if (k === 'title') await p.fill(old ? '#tt43' : 'textarea[aria-label=Message]', v);
      else if (k === 'detail') { if (old) await p.fill('#wh43', v); else await p.fill('textarea[aria-label=Message]', await p.inputValue('textarea[aria-label=Message]') + '\n\n' + v); }
      else if (k === 'chip' && !old && v[0] === 'How urgent') continue;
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
    for (const x of [...o, ...n]) { delete x.how_bad; delete x.chat; }
    const same = JSON.stringify(o) === JSON.stringify(n) && o.length > 0;
    console.log(`  ${same ? 'ok  ' : 'FAIL'} ${name}: ${o.length ? o.map(x => x.action || x).join(', ') : 'nothing sent'}`);
    if (!same) { bad++; console.log('       current: ' + JSON.stringify(o) + '\n       new:     ' + JSON.stringify(n)); } }
  // the conversation itself, against a server that remembers
  { const c = await b.newContext({ viewport: { width: 1200, height: 675 } }), rows = [], calls = []; let fail = false, mid = 0;
    await c.addInitScript(() => { localStorage.setItem('dp_token', 't'); localStorage.setItem('dp_live', '{"topic":"t","key":"k"}'); }); await c.routeWebSocket(/realtime/, () => {});
    await c.route(SB, r => { let j = {}; try { j = JSON.parse(r.request().postData() || '{}'); } catch {} const at = new Date().toISOString(), sup = /\/support/.test(r.request().url()); let out = { ok: true, rows: [] };
      if (sup) { calls.push(j); if (fail && j.action !== 'list') return r.fulfill({ status: 500, contentType: 'application/json', body: '{"error":"Down"}' });
        if (j.action === 'report') { rows.unshift({ id: 9, at, kind: j.kind, screen: j.screen, what: j.what, status: 'new', has_shot: !!j.shot, msgs: [{ id: ++mid, at, who: 'app', body: 'What did you press' }] }); out = { ok: true, id: 9, at }; }
        if (j.action === 'say') { rows[0].msgs.push({ id: ++mid, at, who: 'me', body: j.what, has_shot: !!j.shot }); out = { ok: true, id: mid, at }; } if (j.action === 'list') out = { rows }; }
      r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(out) }); });
    await c.route(/^https?:\/\/(?!localhost)(?!hywtghpfhhvbygunokca)/, r => r.abort());
    const p = await c.newPage(), ok = (n, v) => { console.log(`  ${v ? 'ok  ' : 'FAIL'} ${n}`); if (!v) bad++; }, box = p.locator('textarea[aria-label=Message]'), press = () => p.click('button:text-is("Send")');
    await p.goto('http://localhost:8765/v2/index.html?look=new&tab=support'); await p.waitForTimeout(2500); await p.click('button:has-text("Report a problem")'); await p.waitForTimeout(500);
    ok('Send is off with nothing written', await p.isDisabled('button:text-is("Send")'));
    fail = true; await box.fill('It broke'); await press(); await p.waitForTimeout(500); ok('a new message that fails keeps the words', await box.inputValue() === 'It broke'); fail = false;
    await box.press('Enter'); await p.waitForTimeout(700); ok('Enter sends it and opens the conversation', rows.length === 1 && await p.locator('.nk-m').count() === 2);
    fail = true; await box.fill('I pressed Log'); await press(); await p.waitForTimeout(500); ok('an answer that fails keeps the words', await box.inputValue() === 'I pressed Log' && await p.locator('.nk-m').count() === 2); fail = false;
    await press(); await p.waitForTimeout(600); ok('the answer goes on the same report', calls.some(x => x.action === 'say' && x.id === 9 && x.what === 'I pressed Log') && await p.locator('.nk-m').count() === 3 && await box.inputValue() === '');
    await box.press('Shift+Enter'); ok('Shift and Enter makes a new line', await box.inputValue() === '\n'); await box.fill('');
    await p.click('.nk-new'); rows[0].msgs.push({ id: ++mid, at: new Date().toISOString(), who: 'team', body: '<b>Fixed</b> now' }); await p.waitForTimeout(21000);
    ok('a reply shows up by itself, marked new', await p.locator('.nk-r [data-new]').count() === 1); await p.click('.nk-r button'); await p.waitForTimeout(500);
    ok('opening it clears the mark, and the reply is plain text', await p.locator('.nk-r [data-new]').count() === 0 && (await p.locator('.nk-b').last().textContent()) === '<b>Fixed</b> now');
    await c.close(); }
  await b.close(); console.log(bad ? `   ${bad} support case(s) differ` : '   every support case sends the same as the current app'); process.exit(bad ? 1 : 0); })();
