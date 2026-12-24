// How the phone version moves (24 Dec): with a real finger on a real page. Swiping a page away, pulling a sheet down, the
// phone's own back, the keyboard, search and tasks. What each should do is in docs/design/phone.md.
// Usage: PW=/path/to/playwright node tools/with_server.js node tools/phone_moves.js
const { chromium } = require(process.env.PW || 'playwright');
(async () => { const b = await chromium.launch(); let bad = 0; const ok = (n, v, x = '') => { console.log((v ? '  ok   ' : '  FAIL ') + n + ' ' + x); if (!v) bad++; };
  const open = async (tab, o = {}) => { const c = await b.newContext({ viewport: { width: o.w || 393, height: o.h || 852 }, isMobile: true, hasTouch: true, reducedMotion: o.rm ? 'reduce' : 'no-preference' }); await c.route(/supabase\.co|maps\.six|nager|arcgis|openfreemap|tile|unpkg/, r => r.abort());
    const p = await c.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message)); await p.goto('about:blank'); await p.goto(`http://localhost:8765/v2/index.html?tab=${tab}&demo=1`); await p.waitForTimeout(1400); p.cdp = await c.newCDPSession(p); return p; };
  const swipe = async (p, x1, y1, x2, y2, ms = 160, end = true) => { const n = 10; await p.cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x1, y: y1 }] });
    for (let i = 1; i <= n; i++) { await p.cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x1 + (x2 - x1) * i / n, y: y1 + (y2 - y1) * i / n }] }); await p.waitForTimeout(ms / n); }
    if (end) await p.cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); };
  const pages = p => p.locator('[data-page]').count(), sheets = p => p.locator('[data-sheet=sheet]').count();
  const name = p => p.getByText('Grace Holloway', { exact: true }).first();
  let p = await open('leads');
  await name(p).click(); await p.waitForTimeout(500); ok('person opens as a page', await pages(p) === 1);
  await swipe(p, 120, 420, 340, 430); await p.waitForTimeout(500); ok('swipe right leaves it', await pages(p) === 0);
  await name(p).click(); await p.waitForTimeout(500); await swipe(p, 120, 420, 170, 424, 500); await p.waitForTimeout(500); ok('a short slow drag stays', await pages(p) === 1, await p.locator('[data-page]').first().evaluate(e => getComputedStyle(e).transform));
  await swipe(p, 200, 600, 210, 300); await p.waitForTimeout(400); ok('scrolling does not leave', await pages(p) === 1, 'scroll ' + await p.locator('[data-page-body]').evaluate(e => e.scrollTop));
  await p.goBack(); await p.waitForTimeout(500); ok('phone back leaves the person', await pages(p) === 0 && /v2/.test(p.url()));
  // sheet in a page
  await name(p).click(); await p.waitForTimeout(500); await p.locator('[data-page] button[aria-label^="Stage"]').first().click(); await p.waitForTimeout(500); ok('stage menu is a sheet', await sheets(p) === 1);
  await p.goBack(); await p.waitForTimeout(500); ok('back shuts only the sheet', await sheets(p) === 0 && await pages(p) === 1);
  await p.locator('[data-page] button[aria-label^="Stage"]').first().click(); await p.waitForTimeout(500); const bx = await p.locator('[data-sheet=sheet]').boundingBox();
  await swipe(p, 200, bx.y + 8, 200, bx.y + 260, 120); await p.waitForTimeout(600); ok('pull the sheet down shuts it', await sheets(p) === 0 && await pages(p) === 1);
  await p.locator('[data-page] button[aria-label^="Stage"]').first().click(); await p.waitForTimeout(500); await p.touchscreen.tap(200, 60); await p.waitForTimeout(600); ok('tap outside shuts it', await sheets(p) === 0 && await pages(p) === 1);
  await p.goBack(); await p.waitForTimeout(500); ok('then back leaves the person', await pages(p) === 0); 
  // tabs then reload
  await p.locator('nav[aria-label=Pages] button:has-text("Messages")').click(); await p.waitForTimeout(400); await p.reload(); await p.waitForTimeout(1400); ok('reload stays on the tab', /Messages/.test(await p.locator('header h1').first().innerText()), p.url().split('?')[1]);
  ok('no errors', !p.errs.length, p.errs.join('|')); await p.context().close();
  // calls: back goes to the list, nested sheets
  p = await open('calls'); await p.getByText('Result', { exact: true }).first().click(); await p.waitForTimeout(500); ok('Result shows how it went', await p.locator('button:has-text("Not selling")').isVisible()); await p.reload(); await p.waitForTimeout(1400); ok('and still does after leaving the app', await p.locator('button:has-text("Not selling")').isVisible());
  await p.getByText('Call back', { exact: true }).first().click(); await p.waitForTimeout(500); await p.getByText('Pick a day and time').click(); await p.waitForTimeout(500); const t1 = await p.locator('[data-sheet=sheet]').last().innerText(); await p.goBack(); await p.waitForTimeout(500);
  const t2 = await sheets(p) ? await p.locator('[data-sheet=sheet]').last().innerText() : 'none'; ok('back in a second sheet returns to the first', /Tomorrow 10am/.test(t2), t2.split('\n')[0]);
  await p.goBack(); await p.waitForTimeout(500); ok('back again shuts it', await sheets(p) === 0); await p.goBack(); await p.waitForTimeout(500); ok('back from a call goes to its list', await pages(p) === 1); await p.goBack(); await p.waitForTimeout(500); ok('then to all the lists', await pages(p) === 0 && await p.locator('nav[aria-label=Lists]').count() === 1);
  await p.locator('nav[aria-label=Lists] button:has-text("Buyers")').click(); await p.locator('nav[aria-label=Lists] button:has-text("Hill View")').click(); await p.waitForTimeout(500); await p.getByText('Tom Walsh').click(); await p.waitForTimeout(500); ok('open home dial over its list', await pages(p) === 2);
  await p.locator('[data-page]').last().getByText('Result', { exact: true }).click(); await p.waitForTimeout(400); await p.locator('[data-page] button:has-text("Maybe")').click(); await p.waitForTimeout(500); ok('a result moves to the next person', await pages(p) === 2, await p.locator('[data-page] h1').last().innerText()); await swipe(p, 60, 300, 330, 300); await p.waitForTimeout(500); ok('swipe back to the list', await pages(p) === 1, 'pages ' + await pages(p)); 
  ok('no errors', !p.errs.length, p.errs.join('|')); await p.context().close();
  // keyboard: pretend the keyboard is up
  p = await open('messages'); await p.locator('main button:has-text("Tom Reid")').click(); await p.waitForTimeout(500); await p.locator('[data-page] textarea').focus();
  await p.evaluate(() => { Object.defineProperty(visualViewport, 'height', { value: 510, configurable: true }); visualViewport.dispatchEvent(new Event('resize')); }); await p.waitForTimeout(400);
  const r = await p.locator('[data-page] textarea').boundingBox(); ok('the message box sits on the keyboard', r.y + r.height <= 510 && r.y > 380, `box ends ${Math.round(r.y + r.height)} of 510`); ok('no errors', !p.errs.length, p.errs.join('|')); await p.context().close();
  p = await open('calls'); await p.getByText('Result', { exact: true }).first().click(); await p.waitForTimeout(500); await p.locator('textarea[aria-label="Add a note"]').focus(); await p.evaluate(() => { Object.defineProperty(visualViewport, 'height', { value: 510, configurable: true }); visualViewport.dispatchEvent(new Event('resize')); }); await p.waitForTimeout(400);
  const r2 = await p.locator('textarea[aria-label="Add a note"]').boundingBox(), r3 = await p.locator('button:has-text("Lead")').first().boundingBox(); ok('notes and results both show while typing', r2.y > 0 && r3 && r3.y + r3.height <= 511, `${Math.round(r2.y)} ${r3 && Math.round(r3.y + r3.height)}`);
  await p.evaluate(() => { Object.defineProperty(visualViewport, 'height', { value: 852, configurable: true }); visualViewport.dispatchEvent(new Event('resize')); }); await p.waitForTimeout(400); ok('the tabs come back after', await p.locator('nav[aria-label=Pages]').isVisible()); await p.context().close();
  // tasks
  p = await open('tasks'); await p.locator('main [role=button]:has-text("Request the contract")').first().click(); await p.waitForTimeout(500); ok('a task opens as a page', await pages(p) === 1); await p.locator('[data-page] button:has-text("Example St")').first().click(); await p.waitForTimeout(500); ok('its workflow opens over it', await pages(p) === 2);
  await p.goBack(); await p.waitForTimeout(500); ok('back to the task', await pages(p) === 1); await p.goBack(); await p.waitForTimeout(500); ok('back to the list', await pages(p) === 0);
  await p.locator('[aria-label="Mark done: Prepare the appraisal pack"]').first().click(); await p.waitForTimeout(700); ok('ticking works from the list', !(await pages(p))); ok('no errors', !p.errs.length, p.errs.join('|')); await p.context().close();
  // search
  p = await open('leads'); await p.locator('[aria-label="Search everything"]').first().click(); await p.waitForTimeout(150); ok('search has the keyboard', await p.evaluate(() => document.activeElement?.getAttribute('aria-label')) === 'Search everything'); await p.keyboard.type('signboard'); await p.waitForTimeout(900); ok('search finds tasks', await p.locator('main button:has-text("Order the signboard")').count() > 0);
  await p.locator('main button:has-text("Order the signboard")').first().click(); await p.waitForTimeout(900); ok('and opens the task', await pages(p) === 1 && /signboard/.test(await p.locator('[data-page] textarea').first().inputValue()));
  await p.goBack(); await p.waitForTimeout(400); await p.locator('[aria-label="Search everything"]').first().click(); await p.waitForTimeout(200); await p.goBack(); await p.waitForTimeout(400); ok('back leaves the search', await p.locator('input[aria-label="Search everything"]').count() === 0); ok('no errors', !p.errs.length, p.errs.join('|')); await p.context().close();
  // sideways between the four lists
  p = await open('leads'); const at = () => p.locator('[role=tab][aria-selected=true]').first().innerText(); await swipe(p, 330, 420, 90, 430); await p.waitForTimeout(600); ok('swipe left goes to Appraisals', await at() === 'Appraisals', await at());
  await swipe(p, 330, 420, 90, 430); await p.waitForTimeout(600); ok('again goes to Listings', await at() === 'Listings', await at()); await swipe(p, 90, 420, 330, 430); await p.waitForTimeout(600); ok('swipe right comes back', await at() === 'Appraisals', await at());
  await swipe(p, 200, 600, 215, 300); await p.waitForTimeout(500); ok('scrolling stays on the list', await at() === 'Appraisals', await at()); ok('no errors', !p.errs.length, p.errs.join('|')); await p.context().close();
  // reduced motion
  p = await open('leads', { rm: true }); await name(p).click(); await p.waitForTimeout(60); ok('reduced motion: no slide', /none|matrix\(1, 0, 0, 1, 0, 0\)/.test(await p.locator('[data-page]').evaluate(e => getComputedStyle(e).transform))); await p.context().close();
  await b.close(); console.log(bad ? `   ${bad} thing(s) don't move as they should` : '   the phone version moves as it should'); process.exit(bad ? 1 : 0); })().catch(e => { console.log('CRASH', e.message.split('\n').slice(0, 4).join(' ')); process.exit(1); });
