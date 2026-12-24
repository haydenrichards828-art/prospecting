// The silent workflow tracking (app/src/track.ts) records in the new app, and never records names or numbers.
// Added 24 Dec after it went quiet for ten days unnoticed: the old app had it, the new one didn't. Demo mode keeps
// what would be sent in window.__ux, so this presses things and reads it back.
const { chromium } = require(process.env.PW || 'playwright');
const bad = []; const ok = (c, m) => { console.log((c ? '  ok ' : '  X  ') + m); if (!c) bad.push(m); };
(async () => { const b = await chromium.launch(), c = await b.newContext({ viewport: { width: 1280, height: 760 } });
  await c.route(u => !/localhost/.test(u.hostname), r => r.abort()); const p = await c.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8765/v2/index.html?tab=leads&demo=1'); await p.waitForTimeout(1500);
  await p.getByText('Grace Holloway').first().click(); await p.waitForTimeout(400);
  await p.locator('button[aria-haspopup]').first().click().catch(() => {}); await p.waitForTimeout(300); await p.keyboard.press('Escape'); await p.waitForTimeout(300);
  await p.mouse.click(700, 745); await p.waitForTimeout(800);
  for (let i = 0; i < 3; i++) await p.mouse.click(640, 200); await p.waitForTimeout(800);
  await p.keyboard.press('Escape'); await p.waitForTimeout(300); await p.keyboard.press('Escape'); await p.waitForTimeout(300);
  await p.locator('nav button, aside button').filter({ hasText: 'Settings' }).first().click(); await p.waitForTimeout(900);
  await p.locator('main button').filter({ hasText: 'List size' }).first().click(); await p.waitForTimeout(600); await p.keyboard.press('Escape'); await p.waitForTimeout(900);
  const ev = await p.evaluate(async () => { document.dispatchEvent(new Event('visibilitychange')); await new Promise(r => setTimeout(r, 15500)); return window.__ux || []; });
  const k = new Set(ev.map(e => e.k));
  for (const want of ['show', 'click', 'key', 'view', 'abandon', 'resp']) ok(k.has(want), `records ${want}`);
  ok(ev.every(e => typeof e.t === 'number' && e.s), 'every event has a time and a screen');
  const leaks = ev.filter(e => /\d{2,}|\b[A-Z][a-z]+\s+[A-Z][a-z]+/.test(String(e.g || '') + String(e.s || '')));
  ok(!leaks.length, 'no names or numbers in what is recorded' + (leaks.length ? ': ' + leaks.slice(0, 3).map(e => e.g).join(' | ') : ''));
  ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs[0] : ''));
  await b.close(); console.log(bad.length ? `\n${bad.length} problem(s)` : '\n   tracking records, and keeps nothing personal'); process.exit(bad.length ? 1 : 0); })();
