// The device copy and changes waiting for signal (14 Dec, the sync engine), against a pretend server this script controls.
// The demo can't test this (it never talks to a server), so the real app runs signed in with every request answered here:
// slow, down, or saying no, on demand.
//  1. First open on a new device waits for the server (nothing saved yet).
//  2. Opening again shows the saved copy at once, even with a server that takes 4 seconds.
//  3. Opening with no signal at all still shows the saved copy, and no error screen.
//  4. A change with no signal stays on screen, is kept on the device, and the pill says it is waiting.
//  5. Closing and opening the app with the change still waiting: still on screen, still waiting.
//  6. Signal back: it sends by itself with the same op key (so it can never save twice), the pill goes.
//  7. Deleting someone: gone at once, before the server has answered.
//  8. The server refusing a delete: the person comes back and it says so.
//  9. A different sign in never sees the last person's saved copy.
// 10. The off switch (v2/sync.json): a part listed there is never read from the device.
const { chromium } = require(process.env.PW || 'playwright');
const SB = /hywtghpfhhvbygunokca\.supabase\.co/;
const URL0 = 'http://localhost:8765/v2/index.html?tab=leads';
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const b = await chromium.launch(); let bad = 0; const say = (ok, m) => { console.log((ok ? '  ok   ' : '  FAIL ') + m); if (!ok) bad++; };
  const o = await b.newPage(); await o.route(/maps\.six|nager|arcgis/, r => r.abort()); await o.goto('http://localhost:8765/index.html?old=1#demo'); await o.waitForTimeout(1500);
  const data = await o.evaluate(() => demoApi('leads', {})), pipe = await o.evaluate(() => demoApi('pipeline', {})); await o.close();
  const name = (data.leads.find(l => l.name && !(l.name || '').includes('&')) || data.leads[0]).name;
  const S = { delay: 0, down: false, refuse: new Set(), slow: {}, sent: [] };
  const c = await b.newContext();
  await c.addInitScript(() => { if (!localStorage.getItem('dp_token')) localStorage.setItem('dp_token', 'session-one'); });
  await c.route(/maps\.six|nager|arcgis|streetview/, r => r.abort());
  await c.route(SB, async r => { let q = {}; try { q = JSON.parse(r.request().postData() || '{}'); } catch { /* none */ }
    if (S.down) return r.abort().catch(() => {});
    S.sent.push(q); await sleep(S.slow[q.action] ?? S.delay);
    if (S.down) return r.abort().catch(() => {});
    if (S.refuse.has(q.action)) return r.fulfill({ status: 400, contentType: 'application/json', body: '{"error":"Not allowed"}' }).catch(() => {});
    const body = q.action === 'leads' ? data : q.action === 'pipeline' ? pipe : q.action === 'list' ? { rows: [] } : q.action === 'today' ? { today_calls: 0, holidays: [] }
      : q.action === 'delete_lead' ? { ok: true, trash_id: 99 } : { ok: true, rows: [] };
    r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) }).catch(() => {}); });
  const p = await c.newPage();
  const seen = async (ms = 6000) => { const t0 = Date.now(); for (;;) { if (await p.locator(`main button:has-text("${name}")`).count()) return Date.now() - t0; if (Date.now() - t0 > ms) return -1; await sleep(25); } };
  const open = async () => { const t0 = Date.now(); await p.goto(URL0, { waitUntil: 'commit' }); const t = await seen(); return t < 0 ? -1 : Date.now() - t0; };
  const text = () => p.evaluate(() => document.body.innerText);

  // 1. new device
  S.delay = 600; const t1 = await open();
  say(t1 >= 600, `first open on a new device waits for the server (${t1}ms)`);
  await p.waitForTimeout(800);   // the copy is saved
  // 2. again, slow server
  S.delay = 4000; const t2 = await open();
  say(t2 >= 0 && t2 < 1500, `opening again shows the saved copy at once with a 4 second server (${t2}ms, the server alone takes 4000ms)`);
  // 3. no signal at all
  S.delay = 0; S.down = true; const t3 = await open(); await p.waitForTimeout(800); const tx3 = await text();
  say(t3 >= 0 && !/reach the server|Retry/.test(tx3), `opening with no signal shows the saved copy and no error screen (${t3}ms)`);
  // 4. a change with no signal
  await p.click(`main button:has-text("${name}")`); await p.click('aside button[aria-label^="Stage"]'); await p.click('[role=menu] >> text=Not ready'); await p.waitForTimeout(700);
  const chip4 = await p.innerText('aside button[aria-label^="Stage"]'), q4 = await p.evaluate(() => JSON.parse(localStorage.getItem('dp_outbox') || '[]')), tx4 = await text();
  say(/Not ready/.test(chip4) && q4.length === 1 && /waiting for signal/.test(tx4), `a change with no signal stays on screen, is kept on the device and the pill says so (${q4.length} waiting)`);
  const op = q4[0] && q4[0].op;
  // 5. reopen with it still waiting
  await p.waitForTimeout(600); await open(); await p.waitForTimeout(600);
  await p.click(`main button:has-text("${name}")`); await p.waitForTimeout(400);
  const chip5 = await p.innerText('aside button[aria-label^="Stage"]'), q5 = await p.evaluate(() => JSON.parse(localStorage.getItem('dp_outbox') || '[]'));
  say(/Not ready/.test(chip5) && q5.length === 1, 'closed and opened again: the change is still on screen and still waiting');
  // 6. signal back
  S.down = false; S.sent = []; await p.evaluate(() => dispatchEvent(new Event('online'))); await p.waitForTimeout(1500);
  const q6 = await p.evaluate(() => JSON.parse(localStorage.getItem('dp_outbox') || '[]')), went = S.sent.filter(x => x.op === op), tx6 = await text();
  say(q6.length === 0 && went.length === 1 && !/waiting for signal/.test(tx6), `signal back: sent by itself once with the same key, the pill is gone (${went.length} sent)`);
  // 6b. a typed note with no signal (16 Dec)
  S.down = true; const nb = p.locator('aside textarea, aside [placeholder="Add a note"]').first(); await nb.click(); await nb.fill('Offline note check'); await p.keyboard.press('Control+Enter'); await p.waitForTimeout(300); await p.mouse.click(5, 5); await p.waitForTimeout(800);
  const q6b = await p.evaluate(() => JSON.parse(localStorage.getItem('dp_outbox') || '[]')), tx6b = await text(), nop = (q6b.find(w => /note/.test(w.action)) || {}).op;
  say(!!nop && /Offline note check/.test(tx6b), `a note typed with no signal shows and waits on the device (${q6b.map(w => w.action).join(',')} waiting, shown ${/Offline note check/.test(tx6b)})`);
  S.down = false; S.sent = []; await p.evaluate(() => dispatchEvent(new Event('online'))); await p.waitForTimeout(1500);
  say(S.sent.filter(x => x.op === nop).length === 1, 'and sends once when signal is back');
  // 7. delete is instant
  await p.keyboard.press('Escape'); await open(); await p.waitForTimeout(500);
  const row = async () => p.evaluate(n => { const b = [...document.querySelectorAll('main [data-row^="lead-"]')].find(e => e.innerText.includes(n)); return b ? b.getBoundingClientRect().height : 0; }, name);
  await p.click(`main button:has-text("${name}")`); await p.waitForTimeout(400);
  S.slow.delete_lead = 3000;
  const editBtn = p.locator('aside button[aria-label^="Edit"]').first(); if (await editBtn.count()) await editBtn.click(); await p.waitForTimeout(300);
  await p.click('button:has-text("Delete")'); await p.click('button:has-text("Tap again")');
  await p.waitForTimeout(1600); const h7 = await row();
  say(h7 < 2, `deleting someone: gone at once, before the 3 second server answered (row height ${Math.round(h7)}px after 1.6s)`);
  await p.waitForTimeout(2500);
  // 8. a refused delete comes back
  S.slow.delete_lead = 1500; S.refuse.add('delete_lead'); await open(); await p.waitForTimeout(500);
  await p.click(`main button:has-text("${name}")`); await p.waitForTimeout(400); if (await editBtn.count()) await editBtn.click(); await p.waitForTimeout(300);
  await p.click('button:has-text("Delete")'); await p.click('button:has-text("Tap again")'); await p.waitForTimeout(3500);
  const h8 = await row(), tx8 = await text();
  say(h8 > 20 && /Couldn't delete/.test(tx8), `the server refusing a delete: the person comes back and it says so (row height ${Math.round(h8)}px)`);
  S.refuse.delete('delete_lead'); S.slow = {};
  // 9. a different sign in
  await p.evaluate(() => localStorage.setItem('dp_token', 'session-two')); S.down = true; await open(); await p.waitForTimeout(1000); const tx9 = await text();
  say(!tx9.includes(name), 'a different sign in never sees the last saved copy');
  // 10. the off switch
  await p.evaluate(() => localStorage.setItem('dp_token', 'session-one')); S.down = false; await open(); await p.waitForTimeout(1200);   // a copy for this session again
  await c.route('**/v2/sync.json', r => r.fulfill({ status: 200, contentType: 'application/json', body: '{"off":["leads"]}' }));
  await open(); await p.waitForTimeout(1200);   // reads the switch
  S.down = true; await open(); await p.waitForTimeout(1000); const tx10 = await text();
  say(!tx10.includes(name), 'the off switch: leads switched off are never read from the device');
  await c.close(); await b.close();
  console.log(bad ? `\n${bad} failed` : '\n   the device copy is safe'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
