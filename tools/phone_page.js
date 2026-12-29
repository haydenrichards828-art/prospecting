// The Phone page: the app in a phone on a computer (app/src/screens/PhoneView.tsx, app/src/ui/framed.ts). Opens it at Hayden's
// screen size and uses the phone with a mouse: taps, scrolls by dragging, swipes back, types.   Pictures: SHOTS=folder
//   node tools/with_server.js node tools/phone_page.js
const { chromium } = require(process.env.PW || 'playwright');
(async () => { const b = await chromium.launch(); let bad = 0; const ok = (n, v, x = '') => { console.log(`  ${v ? 'ok  ' : 'FAIL'} ${n}${v ? '' : '  ' + JSON.stringify(x)}`); if (!v) bad++; };
  const c = await b.newContext({ viewport: { width: 1200, height: 675 }, deviceScaleFactor: 1.6 }); await c.route(/^https?:\/\/(?!localhost)/, r => r.abort());
  const p = await c.newPage(), errs = [], w = (n = 500) => p.waitForTimeout(n), shot = async n => { if (process.env.SHOTS) await p.screenshot({ path: `${process.env.SHOTS}/${n}.png` }); }; p.setDefaultTimeout(5000); p.on('pageerror', e => errs.push(e.message));
  const U = 'http://localhost:8765/v2/index.html?demo=1&look=new&tab=leads';
  await p.goto(U); await w(1500); ok('not in the menu unless this computer has turned it on', !(await p.locator('nav button:has-text("Phone")').count()));
  await p.goto(U + '&phonepage=1'); await w(1500); await p.locator('nav button:has-text("Phone")').first().click(); await w(3000); await shot('1');
  const F = () => p.frames().find(f => /[?&]phone=/.test(f.url())), T = s => p.frameLocator('iframe').locator(s), tabs = n => T(`nav[aria-label=Pages] button:has-text("${n}")`);
  ok('it opens the phone version', await tabs('Pipeline').count() === 1); ok('with made up people', /demo=1/.test(F().url()));
  const over = await p.evaluate(() => { const r = document.querySelector('.n-phn-c').getBoundingClientRect(); return [r.top >= 0, r.bottom <= innerHeight, document.documentElement.scrollHeight <= innerHeight]; }); ok('the whole phone fits the screen', over.every(Boolean), over);
  ok('nothing lights up as the mouse passes', await F().evaluate(() => { const f = o => [...o.cssRules].some(r => (r instanceof CSSMediaRule && /hover:\s*hover/.test(r.conditionText)) || (r.cssRules && !(r instanceof CSSStyleRule) && r instanceof CSSGroupingRule && f(r))); return ![...document.styleSheets].some(f); }));
  ok('the clock has its space', await F().evaluate(() => { const h = document.querySelector('main header'), t = [...h.querySelectorAll('button,h1')].map(e => e.getBoundingClientRect().top); return Math.min(...t) >= 55; }));
  if (await T('[data-page] [aria-label=Back]').count()) { await T('[data-page] [aria-label=Back]').click(); await w(700); }
  await tabs('Pipeline').click(); await w(900); await T('button:has-text("Leads")').first().click(); await w(900); await shot('2');
  ok('the page around it stayed put', /tab=phone/.test(p.url())); 
  const box = await p.locator('iframe').boundingBox(), at = (x, y) => [box.x + box.width * x, box.y + box.height * y], drag = async (a, z, n = 12, ms = 12) => { await p.mouse.move(...a); await p.mouse.down(); for (let i = 1; i <= n; i++) { await p.mouse.move(a[0] + (z[0] - a[0]) * i / n, a[1] + (z[1] - a[1]) * i / n); await w(ms); } await p.mouse.up(); };
  const top = () => F().evaluate(() => Math.max(0, ...[...document.querySelectorAll('main *')].map(e => e.scrollTop))), long = await F().evaluate(() => [...document.querySelectorAll('main *')].some(e => e.scrollHeight > e.clientHeight + 60 && /auto|scroll/.test(getComputedStyle(e).overflowY)));
  await drag(at(.5, .7), at(.5, .35)); await w(700); ok('a drag scrolls the list', !long || await top() > 40, await top()); ok('and opens nobody', !(await T('[data-page-body]').count()));
  await T('main button[aria-label^="Owen Fraser"]').first().click(); await w(900); await shot('3'); const open = () => T('[data-page-body]').count(); ok('a tap opens someone', await open() > 0);
  await drag(at(.15, .5), at(.9, .5), 10, 8); await w(900); ok('a swipe right goes back', await open() === 0, await open());
  await T('button[aria-label="Search everything"]').first().click(); await w(700); await shot('4'); ok('typing brings the keyboard up', await p.locator('.n-phn-k').count() === 1);
  const inView = await F().evaluate(() => { const r = document.activeElement.getBoundingClientRect(); return document.activeElement.tagName === 'INPUT' && r.bottom <= innerHeight; }); ok('and the box is above it', inView);
  await T('button:has-text("Cancel")').first().click(); await w(500); ok('and it goes away after', await p.locator('.n-phn-k').count() === 0);
  await tabs('Tasks').click(); await w(600); await p.locator('nav button:has-text("Leads")').first().click(); await w(900); ok('its place is its own', /tab=leads/.test(p.url()) && await p.evaluate(() => localStorage.dp_tab === 'leads' && localStorage['dp_tab@phone'] === 'tasks'), await p.evaluate(() => [localStorage.dp_tab, localStorage['dp_tab@phone']]));
  await p.locator('nav button:has-text("Phone")').first().click(); await w(2500); await p.getByRole('radio', { name: 'Small' }).click(); await w(2500); await shot('5'); ok('a smaller phone', await F().evaluate(() => innerWidth) === 375);
  ok('and it opens where it was', /tab=tasks/.test(F().url()), F().url()); ok('no errors', !errs.length, errs.slice(0, 3));
  await b.close(); console.log(bad ? `${bad} wrong` : 'all right'); process.exit(bad ? 1 : 0); })();
