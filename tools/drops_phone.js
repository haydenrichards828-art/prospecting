// Card drops on a phone (30 Dec): Streets, Suburbs and Map are three separate pages. Does the jobs with a finger on three phones.
//   node tools/with_server.js node tools/drops_phone.js
const { chromium } = require(process.env.PW || 'playwright');
(async () => { const b = await chromium.launch(); let bad = 0; const ok = (n, v) => { if (!v) bad++; console.log(v ? '  ok  ' : '  FAIL', n); };
  for (const [w, h] of [[393, 852], [375, 667], [360, 740]]) { console.log(w + 'x' + h);
    const c = await b.newContext({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true }); await c.route(/^https?:\/\/(?!localhost)/, r => r.abort());
    const p = await c.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message)); const url = 'http://localhost:8765/v2/index.html?demo=1&look=new&tab=drops';
    await p.goto(url); await p.waitForSelector('.n-pd'); await p.waitForTimeout(600);
    const L = '.n-pdb > .n-dl:not([hidden])', tab = t => p.tap(`.n-pd [role=tab]:text-is("${t}")`), wait = n => p.waitForTimeout(n), top = () => p.evaluate(() => [...document.querySelectorAll('[data-page]')].pop()?.getAttribute('aria-label') || '');
    const at = () => p.evaluate(() => document.querySelector('.n-pd [role=tab][aria-selected=true]').textContent), map = () => p.evaluate(() => { const m = document.querySelector('[data-map]'); return m ? m.getBoundingClientRect().height : 0; }), lists = () => p.locator(L).count();
    // everything to press is on the screen, and nothing sits on the button at the bottom
    const fits = () => p.evaluate(() => { if (document.documentElement.scrollWidth > innerWidth + 1) return false; const f = [...document.querySelectorAll('.n-df button')].pop(); if (!f) return true; const r = f.getBoundingClientRect(), e = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return r.bottom <= innerHeight && (e === f || f.contains(e)); });
    ok('opens on Streets, with no map', await at() === 'Streets' && await lists() === 1 && !(await map())); ok('it all fits', await fits());
    await p.tap(`${L} .n-dr .n-hit`); await wait(500); const name = await top(); ok('a street opens its letterboxes', /Station St/.test(name) && await p.locator('[data-page] .n-lr').count() > 5); ok('it all fits', await fits());
    const row = p.locator('[data-page] .n-lr[aria-pressed=false]').first(), lab = (await row.getAttribute('aria-label')).split(',')[0]; const n0 = await p.locator('[data-page] .n-lr[aria-pressed=true]').count(); await row.tap(); await wait(300);
    ok('a letterbox ticks', await p.locator('[data-page] .n-lr[aria-pressed=true]').count() === n0 + 1); await p.tap('button:text-is("Undo")'); await wait(300); ok('and Undo unticks it', !!lab && await p.locator('[data-page] .n-lr[aria-pressed=true]').count() === n0);
    await p.goBack(); await wait(600); ok("the phone's back goes to the list", !(await top()) && await at() === 'Streets');
    await tab('Suburbs'); await wait(200); ok('Suburbs is a list too', await lists() === 1 && !(await map())); await p.tap(`${L} .n-dr .n-hit`); await wait(500); const sb = await top(); await p.tap('[data-page] .n-dr .n-hit'); await wait(500); ok('suburb, street, letterboxes', !!sb && (await top()).endsWith(sb));
    await p.goBack(); await wait(500); ok('back to the suburb', await top() === sb); await p.goBack(); await wait(500);
    await p.fill('input[aria-label^="Find a street"]', 'hobart'); await wait(300); ok('finds a street', await p.locator(`${L} .n-dr`).count() === 1); await p.fill('input[aria-label^="Find a street"]', 'zzz'); await wait(200); ok('or says no match', await p.locator(`${L} .n-none`).count() === 1); await p.fill('input[aria-label^="Find a street"]', '');
    await tab('Map'); await wait(900); ok('Map is the whole page, no list', await lists() === 0 && await map() > h * .6 - 60); ok('it all fits', await fits());
    await tab('Streets'); await p.tap(`${L} .n-dr .n-hit`); await wait(400); await p.tap('[data-page] [aria-label="Show on the map"]'); await wait(900); ok('a street shows on the map', !(await top()) && await at() === 'Map');
    await p.reload(); await p.waitForSelector('.n-pd'); await wait(800); ok('it opens where you were', await at() === 'Map');
    await p.tap('button:text-is("Plan a walk")'); await wait(400); await p.tap('[data-page] [role=tab]:text-is("A suburb")'); await p.tap('[data-page] .n-dr'); await p.waitForSelector('.n-wb', { timeout: 15000 }); await wait(500); ok('a suburb walk shows on the map', await at() === 'Map' && !(await top())); ok('it all fits', await fits());
    await p.tap('.n-wb button:text-is("Steps")'); await wait(400); ok('its steps are a page', await top() === 'Steps'); await p.tap('[data-page] .n-dr'); await wait(700); ok('a step goes to the map', !(await top()) && await at() === 'Map');
    await tab('Streets'); await wait(200); ok('the walk stays at the bottom of the lists', await p.locator('.n-wb').count() === 1); await p.tap('.n-wb button:text-is("Clear")'); await wait(300); ok('Clear ends it', await p.locator('.n-wb').count() === 0);
    await p.tap('button:text-is("Plan a walk")'); await wait(400); await p.tap('[data-page] .n-dr'); await wait(600); await p.tap('button:has-text("Plan the walk")'); await p.waitForSelector('.n-wb button:text-is("Steps")', { timeout: 15000 }); await wait(400); ok('a walk around a home', await at() === 'Map' && !(await top()) && await p.locator('.n-wb button').count() === 3);
    await p.tap('.n-wb button:text-is("Clear")'); await wait(300); await tab('Streets'); ok('Clear shows every street again', await p.locator(`${L} .n-dr`).count() > 5);
    ok('no errors', !errs.length); if (errs.length) console.log(errs.slice(0, 3)); await c.close(); }
  const c = await b.newContext({ viewport: { width: 1200, height: 675 } }); await c.route(/^https?:\/\/(?!localhost)/, r => r.abort()); const p = await c.newPage(); await p.goto('http://localhost:8765/v2/index.html?demo=1&look=new&tab=drops'); await p.waitForTimeout(1500);
  ok('a computer still has the list beside the map', await p.locator('[data-map]').count() === 1 && await p.locator('.n-ds .n-dr').count() > 5 && await p.locator('button[aria-label="List"]').count() === 1);
  await b.close(); console.log(bad ? bad + ' wrong' : 'all right'); process.exit(bad ? 1 : 0); })();
