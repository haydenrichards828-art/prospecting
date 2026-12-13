// Messages sends exactly what the current app sends (13 Dec, the Linear rebuild): a reply in a chat (send), Mark done
// (done), and on Scheduled texts, Cancel (cancel_message) and Send (mark_sent). Both apps on one fake server; op aside.
//   PW=... node tools/with_server.js node tools/messages_requests.js
const { chromium } = require(process.env.PW || 'playwright');
const SB = /hywtghpfhhvbygunokca\.supabase\.co/;
const WRITES = /^(send|done|cancel_message|mark_sent)$/;
const ago = d => new Date(Date.now() - d * 864e5).toISOString();
const LOAD = { connected: true, quiet: false, done: {}, prefs: {}, names: {},
  chats: [{ guid: 'c1', is_group: false, name: 'Sarah Kim', members: ['+61491570156'], service: 'iMessage' }],
  msgs: [{ chat_guid: 'c1', guid: 'm1', from_me: false, body: 'Is Thursday at 4 still ok?', at: ago(2) }] };
const ROWS = { rows: [{ id: 5, status: 'scheduled', send_at: ago(-1), body: 'Hi Tony, see you Thursday. Marlowe', properties: { owner_name: 'Tony Lee', phone: '0491570159', house_number: '3', street: 'Demo St', suburb: 'Bulli' } },
  { id: 6, status: 'ready', send_at: ago(0), body: 'Hi Jo, thanks for today. Marlowe', properties: { owner_name: 'Jo Smith', phone: '0491570160', house_number: '9', street: 'Sample Ave', suburb: 'Thirroul' } }] };
const reply = a => a === 'load' ? LOAD : a === 'messages' ? ROWS : a === 'templates' ? { rows: [] } : { ok: true, rows: [] };
(async () => { const b = await chromium.launch(); let bad = 0;
  async function run(app, steps) {
    const c = await b.newContext({ viewport: { width: 1440, height: 900 } });
    await c.addInitScript(() => { localStorage.setItem('dp_token', 't'); localStorage.setItem('dp_live', '{"topic":"t","key":"k"}'); localStorage.setItem('dp_msgset', '{"deliver":"live"}');
      document.addEventListener('click', e => { if (e.target.closest && e.target.closest('a[href^="sms:"]')) e.preventDefault(); }, true); });
    await c.routeWebSocket(/realtime/, () => {});
    const sent = [];
    await c.route(SB, r => { let j = {}; try { j = JSON.parse(r.request().postData() || '{}'); } catch {} if (WRITES.test(j.action || '')) { const { op, ...rest } = j; sent.push(rest); }
      r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(reply(j.action)) }); });
    await c.route(/^https?:\/\/(?!localhost)(?!hywtghpfhhvbygunokca)/, r => r.abort());
    const p = await c.newPage(), old = app === 'old';
    await p.goto(old ? 'http://localhost:8765/index.html?old=1' : 'http://localhost:8765/v2/index.html?tab=messages'); await p.waitForTimeout(2500);
    if (old) { await p.evaluate(() => go('messages')); await p.waitForTimeout(1200); }
    for (const [k, v] of steps) {
      if (k === 'open') { if (old) await p.evaluate(() => open15('c1')); else await p.click('nav[aria-label=Chats] button:has-text("Sarah Kim")'); }
      else if (k === 'type') { await p.fill(old ? '#ib15d' : 'textarea[aria-label="Message to Sarah Kim"]', v); if (old) await p.evaluate(x => draft15(x), v); }
      else if (k === 'send') await p.click(old ? '.sd15' : 'button[aria-label=Send]');
      else if (k === 'done') await p.click(old ? 'button[title="Mark done"]' : 'button[aria-label="Mark done"]');
      else if (k === 'sched') { if (old) await p.evaluate(() => { S.msgOld = 1; go('messages'); }); else await p.click('button:has-text("Scheduled texts")'); }
      else if (k === 'cancel') await p.locator('button:text-is("Cancel")').first().click();
      else if (k === 'smssend') await p.locator('a[href^="sms:"]').first().click();
      await p.waitForTimeout(600); }
    await p.waitForTimeout(2000); await c.close(); return sent; }
  const CASES = [
    ['reply in a chat', [['open'], ['type', 'Yes, still 4pm. See you then'], ['send']]],
    ['mark a chat done', [['open'], ['done']]],
    ['cancel a scheduled text', [['sched'], ['cancel']]],
  ];
  // Send on a ready scheduled text: the current app never marks it sent, because js/09's sms: catcher takes the tap first and
  // opens Send info instead (a current app bug). The new app opens Messages and marks it sent, as index.html meant to.
  const V2ONLY = [['send a ready text', [['sched'], ['smssend']], [{ action: 'mark_sent', id: 6 }]]];
  for (const [name, steps] of CASES) {
    const [o, n] = await Promise.all([run('old', steps), run('v2', steps)]);
    const same = JSON.stringify(o) === JSON.stringify(n) && o.length > 0;
    console.log(`  ${same ? 'ok  ' : 'FAIL'} ${name}: ${o.length ? o.map(x => x.action).join(', ') : 'nothing sent'}`);
    if (!same) { bad++; console.log('       current: ' + JSON.stringify(o) + '\n       new:     ' + JSON.stringify(n)); } }
  for (const [name, steps, want] of V2ONLY) { const n = await run('v2', steps), same = JSON.stringify(n) === JSON.stringify(want);
    console.log(`  ${same ? 'ok  ' : 'FAIL'} ${name} (new app only, current app bug): ${n.map(x => x.action).join(', ') || 'nothing sent'}`); if (!same) bad++; }
  await b.close(); console.log(bad ? `   ${bad} messages case(s) differ` : '   every messages case sends the same as the current app'); process.exit(bad ? 1 : 0); })();
