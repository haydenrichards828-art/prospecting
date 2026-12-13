// The backup paths, not just the main one (13 Dec, from Linear's March 2026 incident: the "off" path skipped a check
// silently). 1. Demo mode in both versions never sends anything to the real server. 2. The new version with an expired
// sign in shows "Signed out", never demo data passed off as real and never a blank screen. 3. A refused change in the new
// version is put back and says so. 4. The current app with no signal keeps the change and queues it. 5. Reads never carry the
// replay key, so a large answer is never swapped for the server's empty copy.
const { chromium } = require(process.env.PW || 'playwright');
const SB = /hywtghpfhhvbygunokca\.supabase\.co/;
(async () => { const b = await chromium.launch(); let bad = 0; const say = (ok, m) => { console.log((ok ? '  ok   ' : '  FAIL ') + m); if (!ok) bad++; };
  // 1. demo sends nothing
  for (const [name, url] of [['current app demo', 'http://localhost:8765/index.html?old=1#demo'], ['new version demo', 'http://localhost:8765/v2/index.html?tab=leads&demo=1'], ['new version calls demo', 'http://localhost:8765/v2/index.html?tab=calls&demo=1'], ['new version board demo', 'http://localhost:8765/v2/index.html?tab=board&demo=1']]) {
    const c = await b.newContext(); const p = await c.newPage(); const hits = [];
    await c.route(SB, r => { hits.push(r.request().url()); r.abort(); }); await c.route(/maps\.six|nager/, r => r.abort());
    await p.goto(url); await p.waitForTimeout(2500);
    if (name.startsWith('current')) { await p.evaluate(() => { go('leads'); }); await p.waitForTimeout(800); }
    say(hits.length === 0, `${name}: ${hits.length} calls to the real server`); await c.close(); }
  // 2. expired sign in
  { const c = await b.newContext(); await c.addInitScript(() => localStorage.setItem('dp_token', 'expired')); const p = await c.newPage();
    await c.route(SB, r => r.fulfill({ status: 401, contentType: 'application/json', body: '{"error":"Not signed in"}' }));
    await p.goto('http://localhost:8765/v2/index.html?tab=leads'); await p.waitForTimeout(1500);
    const t = await p.evaluate(() => document.body.innerText || '');   // 13 Dec: an expired sign in goes straight to the sign in page
    say((/Signed out/.test(t) || /Sign in/.test(t) ) && !/Nina Patel|Grace Holloway/.test(t), 'new version, expired sign in: shows Signed out or the sign in page, no demo people'); await c.close(); }
  // 2b. server down
  { const c = await b.newContext(); await c.addInitScript(() => localStorage.setItem('dp_token', 't')); const p = await c.newPage();
    await c.route(SB, r => r.abort()); await p.goto('http://localhost:8765/v2/index.html?tab=leads'); await p.waitForTimeout(1500);
    const t = await p.evaluate(() => document.querySelector('main')?.innerText || '');
    say(/reach the server/i.test(t) && /Retry/.test(t) && !/Nina Patel/.test(t), 'new version, server unreachable: says so with Retry, no demo people'); await c.close(); }
  // 3. refused change put back
  { const c = await b.newContext(); await c.addInitScript(() => localStorage.setItem('dp_token', 't')); const p = await c.newPage();
    const o = await b.newPage(); await o.goto('http://localhost:8765/index.html?old=1#demo'); await o.waitForTimeout(1500); const data = await o.evaluate(() => demoApi('leads', {})); await o.close();
    await c.route(SB, async r => { const a = JSON.parse(r.request().postData()).action; r.fulfill(a === 'leads' ? { status: 200, contentType: 'application/json', body: JSON.stringify(data) } : { status: 400, contentType: 'application/json', body: '{"error":"No"}' }); });
    await c.route(/maps\.six/, r => r.abort());
    await p.goto('http://localhost:8765/v2/index.html?tab=leads'); await p.waitForTimeout(1500);
    await p.click('main button:has-text("Nina Patel")'); await p.click('aside button[aria-label^="Stage"]'); await p.click('[role=menu] >> text=Not ready'); await p.waitForTimeout(700);
    const chip = await p.innerText('aside button[aria-label^="Stage"]'), msg = await p.evaluate(() => document.querySelector('[role=status]')?.innerText || '');
    say(chip.includes('Lead') && /Didn't save/.test(msg), 'new version, refused change: put back and says Didn\'t save'); await c.close(); }
  // 4. current app offline: queued, not lost
  { const p = await b.newPage(); await p.goto('http://localhost:8765/index.html?old=1#demo'); await p.waitForTimeout(1500);
    const r = await p.evaluate(async () => { window.__offline = true; go('leads'); const id = S.leads[0].id; await api('lead_note', { id, body: 'offline test note' }); return { queued: window.local0 ? local0.count() : -1 }; });
    say(r.queued >= 1, `current app offline: change kept in the queue (${r.queued} waiting)`); await p.close(); }
  // 5. the server's replay copy (13 Dec: the call list came back empty). The api keeps a copy of every answer to a request
  // with an op key and a large compressed answer saved as an empty copy, so reads must never carry one. This fake
  // server answers every op'd request with what that copy was, and the call list must still show people.
  { const c = await b.newContext(); await c.addInitScript(() => localStorage.setItem('dp_token', 't')); const p = await c.newPage();
    const rows = require('../app/src/calls/demo.json').rows, sent = [];
    await c.route(SB, r => { let q = {}; try { q = JSON.parse(r.request().postData() || '{}'); } catch { /* none */ } sent.push(q.action + (q.op ? ' op' : ''));
      const body = q.op ? { ok: true, op_ok: true } : q.action === 'list' ? { rows: q.type === 'landlord' ? [] : rows } : q.action === 'today' ? { today_calls: 0, today_appraisals: 0, holidays: [] }
        : q.action === 'leads' ? { leads: [], more: [], listings: [] } : { rows: [] };
      r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) }); });
    await c.route(/maps\.six|nager|arcgis/, r => r.abort());
    await p.goto('http://localhost:8765/v2/index.html?tab=calls'); await p.waitForTimeout(2500);
    const t = await p.evaluate(() => document.querySelector('main')?.innerText || ''), reads = sent.filter(x => / op$/.test(x) && /^(list|leads|drops|today|callbacks|elists|overview|pipeline) /.test(x));
    say(!/Nobody left|No list yet/.test(t) && t.includes(rows[0].owner_name.split(' ')[0]) && !reads.length, `new version, server replay copies: call list shows people, no read carries an op key${reads.length ? ' (' + reads.join(', ') + ')' : ''}`); await c.close(); }
  await b.close(); console.log(bad ? `${bad} backup path(s) failing` : '   every backup path holds'); process.exit(bad ? 1 : 0); })();
