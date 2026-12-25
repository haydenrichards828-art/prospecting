// 15 Dec (Linear, Behind the Product): the small things, checked by what they do rather than how they look.
// Menus grow out of the button that opened it (and touch it, above or below); the tag picker never moves a tag while it
// is open; tooltips wait on the first and show at once along a row, hide on a click, Escape or touch, and never use the
// browser's own hover text; reduced motion keeps fades and drops movement; Copy turns into a tick.
// 24 Dec (Hayden: quality, "not for the sake of it"): motion only ever answers something you did. Opening a page, changing
// page, stepping through people, logging a call and sorting move nothing; the sidebar slides with its icons still; pop ups leave softly; every
// control answers a press; nothing runs longer than it should. Rules in docs/design/motion.md.
// Run: node tools/with_server.js node tools/micro_check.js
const { chromium } = require(process.env.PW || 'playwright');
const URL = 'http://localhost:8765/v2/index.html?tab=leads&demo=1';
let bad = 0; const ok = (c, m) => { console.log((c ? '  ok   ' : '  X    ') + m); if (!c) bad++; };
const near = (a, b, d = 2) => Math.abs(a - b) <= d;

async function open(b, o = {}) {
  const c = await b.newContext({ viewport: { width: 1280, height: 760 }, ...o }), p = await c.newPage();
  p.on('pageerror', e => { console.log('  X    page error: ' + e.message); bad++; });
  await p.goto(URL); await p.waitForTimeout(1500); return { c, p };
}
const panel = async p => { await p.getByText('Grace Holloway').first().click(); await p.waitForTimeout(700); };
const tip = p => p.evaluate(() => { const t = document.getElementById('tip'); if (!t) return null; const r = t.getBoundingClientRect(); return { on: getComputedStyle(t).display !== 'none', text: t.textContent, r: { top: r.top, bottom: r.bottom, left: r.left, right: r.right } }; });
const box = async (p, sel) => p.locator(sel).first().boundingBox();

(async () => {
  const b = await chromium.launch();

  // ---- menus grow out of their button ----
  { const { c, p } = await open(b); await panel(p);
    const st = p.locator('button[aria-label^="Stage:"]').first(), sb = await st.boundingBox(); await st.click(); await p.waitForTimeout(250);
    const m = await p.evaluate(() => { const e = document.querySelector('[role="menu"]'), r = e.getBoundingClientRect(); return { top: r.top, bottom: r.bottom, left: r.left, o: getComputedStyle(e).transformOrigin }; });
    const [ox, oy] = m.o.split(' ').map(parseFloat);
    ok(near(m.top, sb.y + sb.height + 4) && oy >= -4 && oy <= 0 && near(m.left + ox, sb.x, 3), `a menu opening below touches its button and grows from the top corner beside it (origin ${m.o})`);
    await p.keyboard.press('Escape'); await p.mouse.click(5, 5); await p.waitForTimeout(200);
    // the same button moved to the bottom of the screen: the menu opens upwards, pinned to the button
    await st.evaluate(e => { e.style.position = 'fixed'; e.style.bottom = '12px'; e.style.left = '600px'; e.style.zIndex = '5'; }); const sb2 = await st.boundingBox();
    await st.click(); await p.waitForTimeout(250);
    const u = await p.evaluate(() => { const e = document.querySelector('[role="menu"]'), r = e.getBoundingClientRect(); return { bottom: r.bottom, height: r.height, o: getComputedStyle(e).transformOrigin }; });
    ok(near(u.bottom, sb2.y - 4) && parseFloat(u.o.split(' ')[1]) >= u.height - 1 && parseFloat(u.o.split(' ')[1]) <= u.height + 6, `a menu opening above touches its button and grows upwards from its bottom corner (origin ${u.o})`);
    await c.close(); }
  { const { c, p } = await open(b); await p.goto(URL.replace('tab=leads', 'tab=stock')); await p.waitForTimeout(1500);
    const f = p.locator('button[aria-label^="Filter"], button:has-text("Filter")').first(), fb = await f.boundingBox(); await f.click(); await p.waitForTimeout(250);
    const d = await p.evaluate(() => { const e = document.querySelector('[role="dialog"][aria-label="Filters"]'); if (!e) return null; const r = e.getBoundingClientRect(); return { right: r.right, left: r.left, w: r.width, o: getComputedStyle(e).transformOrigin }; });
    ok(d && near(d.right, fb.x + fb.width, 2) && near(parseFloat(d.o), d.w, 2), `a picker lined up with the right of its button grows from its right corner${d ? ` (origin ${d.o})` : ''}`);
    await c.close(); }

  // ---- the tag picker keeps its order while open ----
  { const { c, p } = await open(b); await panel(p);
    const tagBtn = p.locator('button[aria-label="Add a tag"], button[aria-label^="Tags"]').first(); await tagBtn.click(); await p.waitForTimeout(250);
    const rows = () => p.$$eval('[role="dialog"][aria-label="Tags"] [role="option"]', o => o.map(x => ({ t: x.textContent.trim(), on: x.getAttribute('aria-selected') === 'true', y: Math.round(x.getBoundingClientRect().top) })));
    const r0 = await rows(), pickI = r0.findIndex((x, i) => i >= 1 && !x.on);
    ok(r0.length >= 2 && pickI > 0, `the picker lists the tags (${r0.length})`);
    await p.locator('[role="dialog"][aria-label="Tags"] [role="option"]').nth(pickI).click(); await p.waitForTimeout(250);
    const r1 = await rows();
    ok(JSON.stringify(r1.map(x => [x.t, x.y])) === JSON.stringify(r0.map(x => [x.t, x.y])), `ticking "${r0[pickI].t}" moves nothing in the list`);
    await p.locator('[role="dialog"][aria-label="Tags"] [role="option"]').nth(pickI).click(); await p.waitForTimeout(250);
    const r2 = await rows(); ok(JSON.stringify(r2.map(x => [x.t, x.y])) === JSON.stringify(r0.map(x => [x.t, x.y])), 'unticking it moves nothing either');
    await p.locator('[role="dialog"][aria-label="Tags"] [role="option"]').nth(pickI).click(); await p.waitForTimeout(250);
    await p.keyboard.press('Escape'); await p.waitForTimeout(250);
    await p.locator('button[aria-label="Add a tag"], button[aria-label^="Tags"], button[aria-label^="Tag"]').first().click().catch(() => {}); await p.waitForTimeout(250);
    const r3 = await rows(), firstOff = r3.findIndex(x => !x.on), at = r3.findIndex(x => x.t === r0[pickI].t);
    ok(at >= 0 && (firstOff === -1 || at < firstOff), 'opened again, the ticked tag sits with the other ticked ones at the top');
    await c.close(); }

  // ---- tooltips ----
  { const { c, p } = await open(b); await panel(p);
    ok(await p.$$eval('[title]', x => x.filter(e => !e.closest('svg')).length) === 0, 'no browser hover text anywhere on the screen');
    const unnamed = await p.$$eval('button', bs => bs.filter(b => b.offsetParent && !(b.getAttribute('aria-label') || b.textContent.trim() || b.getAttribute('aria-labelledby'))).length);
    ok(unnamed === 0, `every button has a name a screen reader can read (${unnamed} without)`);
    const a = await box(p, 'button[aria-label^="Previous person"]'), b2 = await box(p, 'button[aria-label^="Next person"]');
    await p.mouse.move(5, 300); await p.waitForTimeout(800);
    await p.mouse.move(a.x + a.width / 2, a.y + a.height / 2); await p.waitForTimeout(150);
    const t0 = await tip(p); await p.waitForTimeout(450); const t1 = await tip(p);
    ok(!t0.on && t1.on && t1.text === 'Previous (K)', 'the first tooltip waits a moment, then shows (icon button, short wait)');
    ok(t1.r.top >= a.y + a.height && t1.r.top - (a.y + a.height) <= 10, 'it sits just under its button');
    await p.mouse.move(b2.x + b2.width / 2, b2.y + b2.height / 2); await p.waitForTimeout(40); const t2 = await tip(p);
    ok(t2.on && t2.text === 'Next (J)', 'moving to the next button shows its tooltip at once');
    await p.mouse.down(); await p.mouse.up(); await p.waitForTimeout(80); const t3 = await tip(p);
    ok(!t3.on, 'a click hides it'); await c.close(); }
  { const { c, p } = await open(b); await panel(p); const a = await box(p, 'button[aria-label^="Previous person"]');
    await p.mouse.move(5, 300); await p.waitForTimeout(800);
    await p.mouse.move(a.x + a.width / 2, a.y + a.height / 2); await p.waitForTimeout(700); ok((await tip(p)).on, 'hover again later: shows again');
    await p.keyboard.press('Escape'); await p.waitForTimeout(60); ok(!(await tip(p)).on, 'Escape hides it');
    await p.mouse.move(5, 300); await p.waitForTimeout(900);
    await p.mouse.move(a.x + a.width / 2, a.y + a.height / 2); await p.waitForTimeout(150); ok(!(await tip(p)).on, 'after a pause away from the buttons, the first one waits again');
    await c.close(); }
  { const { c, p } = await open(b, { hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });
    const t = p.locator('button[data-tip]').first(); if (await t.count()) { await t.tap().catch(() => {}); await p.waitForTimeout(900); }
    ok(!(await tip(p))?.on, 'a tap on a phone never shows a tooltip'); await c.close(); }

  // ---- reduced motion: fades stay, movement goes ----
  { const { c, p } = await open(b, { reducedMotion: 'reduce' }); await panel(p);
    await p.locator('button[aria-label^="Stage:"]').first().click(); await p.waitForTimeout(30);
    const k = await p.evaluate(() => { const a = document.querySelector('[role="menu"]').getAnimations()[0]; return a ? a.effect.getKeyframes().map(f => Object.keys(f).filter(x => !['offset', 'easing', 'composite', 'computedOffset'].includes(x)).join(',')) : []; });
    ok(k.length > 0 && !k.join().includes('transform'), `with reduced motion a menu only fades in (${k.join(' | ') || 'no animation'})`);
    await c.close(); }

  // ---- motion only answers what you did (docs/design/motion.md) ----
  const record = () => { window.__m = []; const a = Element.prototype.animate; Element.prototype.animate = function (k, o) { if ([].concat(k).some(f => (f.translate && f.translate !== '0 0') || (f.transform && f.transform !== 'none') || f.clipPath)) window.__m.push((this.innerText || this.tagName).slice(0, 30).replace(/\n/g, ' ')); return a.call(this, k, o); }; }, watch = c => c.addInitScript(record);
  const moved = async (p, f, ms = 700) => { await p.evaluate(() => { window.__m = []; }); await f(); await p.waitForTimeout(ms); return p.evaluate(() => window.__m); };
  { const c = await b.newContext({ viewport: { width: 1280, height: 760 } }); await watch(c); const p = await c.newPage(), by = [];
    for (const t of ['calls', 'board', 'leads', 'appraisal', 'listed', 'sold', 'messages', 'stats', 'stock', 'support', 'tasks', 'settings', 'drops']) { await p.goto(URL.replace('tab=leads', 'tab=' + t)); await p.waitForTimeout(1500); const m = await p.evaluate(() => window.__m); if (m.length) by.push(t + ': ' + m[0]); }
    ok(!by.length, `no screen moves by itself as it opens${by.length ? ' (' + by.join(', ') + ')' : ''}`);
    await p.goto(URL); await p.waitForTimeout(1500); const pages = [];
    for (const n of ['Tasks', 'Stock', 'Stats', 'Calls']) { const m = await moved(p, () => p.locator('nav button', { hasText: n }).first().click()); if (m.length) pages.push(n + ': ' + m[0]); }
    ok(!pages.length, `changing page moves nothing${pages.length ? ' (' + pages.join(', ') + ')' : ''}`);
    const start = p.getByText('Start calling').first(); if (await start.count()) await start.click(); await p.waitForTimeout(700); const calls = [];
    for (const n of ['No answer', 'Not selling', 'Skip']) { const m = await moved(p, () => p.locator(`button:has-text("${n}")`).first().click()); if (m.length) calls.push(n + ': ' + m[0]); }
    ok(!calls.length, `logging a call moves nothing${calls.length ? ' (' + calls.join(', ') + ')' : ''}`);
    await p.goto(URL); await p.waitForTimeout(1500); const quiet = [...await moved(p, () => panel(p)), ...await moved(p, () => p.keyboard.press('j'))];
    ok(!quiet.length, `opening a person and the next person move nothing${quiet.length ? ' (' + quiet[0] + ')' : ''}`);
    await p.goto(URL.replace('tab=leads', 'tab=board')); await p.waitForTimeout(1500); await p.locator('button[aria-label^="Sort:"]').first().click(); await p.waitForTimeout(300);
    const sort = await moved(p, () => p.getByText('Name A to Z').first().click()); ok(!sort.length, 'a new sort is there at once');
    await c.close(); }
  { const { c, p } = await open(b); await p.goto(URL.replace('tab=leads', 'tab=settings')); await p.waitForTimeout(1500);   // Hayden's recording, 24 Dec: the sidebar snapped, and clicking its arrow picked up the page's title in blue
    const at = () => p.evaluate(() => ({ w: Math.round(document.querySelector('nav').getBoundingClientRect().width), ic: [...document.querySelectorAll('nav button')].filter(x => /Calls|Support|Settings/.test(x.getAttribute('aria-label') || x.textContent)).map(x => Math.round(x.querySelector('svg').getBoundingClientRect().left)).join(), add: Math.round(document.querySelector('header button:last-of-type').getBoundingClientRect().right) }));
    const a = await at(); await p.locator('button[aria-label="Icons only"]').click(); await p.waitForTimeout(60); const m = await at(); await p.waitForTimeout(400); const z = await at();
    ok(a.w > m.w && m.w > z.w, `the sidebar slides shut (${a.w}, ${m.w}, ${z.w}px)`); ok(a.ic === m.ic && m.ic === z.ic, 'its icons stay exactly where they were'); ok(a.add === m.add && m.add === z.add, 'and the right of the page stays put');
    await p.locator('nav button[aria-label="Show the sidebar"]').dblclick(); ok(await p.evaluate(() => getSelection().toString()) === '', 'clicking it twice quickly selects no words'); await c.close(); }
  { const { c, p } = await open(b); await p.evaluate(record); await panel(p); await p.mouse.move(5, 300);
    const soft = async (n, sel, shut) => { await p.locator(sel).first().click(); await p.waitForTimeout(300); await shut(); await p.waitForTimeout(40); const g = await p.evaluate(() => document.querySelectorAll('[data-ghost]').length); await p.waitForTimeout(400); const l = await p.evaluate(() => document.querySelectorAll('[data-ghost]').length); ok(g > 0 && l === 0, `${n} fades out when it closes, and nothing is left behind`); };
    await soft('a menu', 'button[aria-label^="Stage:"]', () => p.keyboard.press('Escape')); await soft('a pop up', 'button[aria-label="Add a person"]', () => p.keyboard.press('Escape'));
    const bins = p.locator('button[aria-label="Delete note"]'), n0 = await bins.count(); const m = await moved(p, () => bins.first().click(), 400); ok(n0 > 0 && m.length > 0, 'deleting a note closes the gap instead of jumping');
    const long = await p.evaluate(() => document.getAnimations().filter(a => a.playState === 'running').map(a => { const t = a.effect.getComputedTiming(); return t.iterations === Infinity ? 0 : t.delay + t.duration; }).filter(x => x > 900)); ok(!long.length, 'nothing runs longer than it should');
    const still = p.locator('button', { hasText: 'Follow up' }).first(), r = await still.boundingBox(); await p.mouse.move(r.x + 10, r.y + 8); await p.mouse.down(); await p.waitForTimeout(30); ok(await still.evaluate((e, w) => e.hasAttribute('data-press') && Math.abs(e.getBoundingClientRect().width - w) < 0.5, r.width), 'a press shows on the button straight away, and it stays the same size'); await p.mouse.up(); await c.close(); }
  { const { c, p } = await open(b); await c.grantPermissions(['clipboard-read', 'clipboard-write']).catch(() => {});
    await p.goto(URL.replace('tab=leads', 'tab=calls')); await p.waitForTimeout(1800);
    const cp = p.locator('button:has(svg[data-ic="copy"])').first();
    if (await cp.count()) { await cp.click(); await p.waitForTimeout(150); ok(await cp.locator('svg[data-ic="copy"]').evaluate(e => e.classList.contains('ic-done')), 'Copy turns into a tick once it has copied');
      await p.waitForTimeout(1500); ok(!(await cp.locator('svg[data-ic="copy"]').evaluate(e => e.classList.contains('ic-done'))), 'and back to Copy a moment later'); }
    else ok(false, 'found the copy address button on the call screen');
    await c.close(); }

  // 24 Dec, the rest of what Linear does (docs/design/motion-vs-linear.md; tools/motion_vs_linear.js scores it frame by frame)
  { const { c, p } = await open(b, { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }); await p.locator('button[aria-label="Add a person"]').first().tap(); await p.waitForTimeout(600);
    const sheet = p.locator('[data-sheet="sheet"]').first(), r = await sheet.boundingBox(); ok(near(r.y + r.height, 844) && near(r.width, 390), 'on a phone a pop up sits on the bottom edge');
    const t = await c.newCDPSession(p), T = (type, y) => t.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: 160, y }] }); const pull = async d => { await T('touchStart', r.y + 14); for (let i = 1; i <= 20; i++) { await T('touchMove', r.y + 14 + d * i / 20); await p.waitForTimeout(12); } await p.waitForTimeout(150); await T('touchEnd'); await p.waitForTimeout(500); };
    await pull(80); ok(await p.locator('[data-sheet="sheet"]:visible').count() === 1 && near((await sheet.boundingBox()).y, r.y), 'pulled a little and let go, it goes back up'); await pull(r.height * 0.7); ok(!(await p.locator('[data-sheet="sheet"]:visible').count()), 'pulled right down, it closes'); await c.close(); }
  { const { c, p } = await open(b); await p.goto(URL.replace('tab=leads', 'tab=tasks')); await p.waitForTimeout(1500); await p.locator('button[aria-label^="Mark done"]').nth(0).click(); await p.waitForTimeout(700); await p.locator('button[aria-label^="Mark done"]').nth(1).click(); await p.waitForTimeout(700);
    const m = await p.locator('[data-sheet="toast"]').evaluateAll(e => e.map(x => ({ t: x.innerText.split('\n')[0], y: x.getBoundingClientRect().top, h: x.offsetHeight }))); ok(m.length === 2 && near(Math.abs(m[0].y - m[1].y), m[0].h + 8) && m[0].t !== m[1].t, `two messages stack, each saying what it's about (${m.map(x => x.t).join(' / ')})`);
    await p.locator('[data-sheet="toast"]').last().hover(); await p.waitForTimeout(6500); ok(await p.locator('[data-sheet="toast"]').count() === 2, 'they wait while you point at them'); await p.mouse.move(5, 5); await p.waitForTimeout(7000); ok(await p.locator('[data-sheet="toast"]').count() === 0, 'and go once you leave'); await c.close(); }
  { const { c, p } = await open(b); await p.goto(URL.replace('tab=leads', 'tab=board')); await p.waitForTimeout(1500); const col = p.locator('[data-fit]').first(), end = w => col.evaluate((e, w) => +getComputedStyle(e, w).opacity, w);
    const a = [await end('::before'), await end('::after')]; await col.evaluate(e => e.scrollTo(0, 60)); await p.waitForTimeout(120); const m = [await end('::before'), await end('::after')]; await col.evaluate(e => e.scrollTo(0, 1e5)); await p.waitForTimeout(120); const z = [await end('::before'), await end('::after')];
    ok(a[0] === 0 && a[1] === 1 && m[0] === 1 && m[1] === 1 && z[0] === 1 && z[1] === 0, `a list fades at the edge where there's more, and only there (${[a, m, z].map(x => x.map(n => +n.toFixed(2)).join('/')).join(', ')})`); await c.close(); }

  await b.close();
  console.log(bad ? `   ${bad} problem${bad > 1 ? 's' : ''}` : '   every small thing behaves'); process.exit(bad ? 1 : 0);
})();
