// 15 Dec (Linear, Behind the Product): the small things, checked by what they do rather than how they look.
// Menus grow out of the button that opened it (and touch it, above or below); the tag picker never moves a tag while it
// is open; tooltips wait on the first and show at once along a row, hide on a click, Escape or touch, and never use the
// browser's own hover text; reduced motion keeps fades and drops movement; the sidebar arrow turns, the bin lid lifts
// and Copy turns into a tick. Run: node tools/with_server.js node tools/micro_check.js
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
    const st = p.locator('aside button[aria-label^="Stage:"]').first(), sb = await st.boundingBox(); await st.click(); await p.waitForTimeout(250);
    const m = await p.evaluate(() => { const e = document.querySelector('[role="menu"]'), r = e.getBoundingClientRect(); return { top: r.top, bottom: r.bottom, left: r.left, o: getComputedStyle(e).transformOrigin }; });
    const [ox, oy] = m.o.split(' ').map(parseFloat);
    ok(near(m.top, sb.y + sb.height + 4) && oy >= -4 && oy <= 0 && near(m.left + ox, sb.x, 3), `a menu opening below touches its button and grows from the top corner beside it (origin ${m.o})`);
    await p.keyboard.press('Escape'); await p.mouse.click(5, 5); await p.waitForTimeout(200);
    // the same button moved to the bottom of the screen: the menu opens upwards, pinned to the button
    await st.evaluate(e => { e.style.position = 'fixed'; e.style.bottom = '12px'; e.style.left = '600px'; e.style.zIndex = '5'; }); const sb2 = await st.boundingBox();
    await st.click(); await p.waitForTimeout(250);
    const u = await p.evaluate(() => { const e = document.querySelector('[role="menu"]'), r = e.getBoundingClientRect(); return { bottom: r.bottom, height: r.height, o: getComputedStyle(e).transformOrigin }; });
    ok(near(u.bottom, sb2.y - 4) && parseFloat(u.o.split(' ')[1]) >= u.height - 1 && parseFloat(u.o.split(' ')[1]) <= u.height + 4, `a menu opening above touches its button and grows upwards from its bottom corner (origin ${u.o})`);
    await c.close(); }
  { const { c, p } = await open(b); await p.goto(URL.replace('tab=leads', 'tab=stock')); await p.waitForTimeout(1500);
    const f = p.locator('button[aria-label^="Filter"], button:has-text("Filter")').first(), fb = await f.boundingBox(); await f.click(); await p.waitForTimeout(250);
    const d = await p.evaluate(() => { const e = document.querySelector('[role="dialog"][aria-label="Filters"]'); if (!e) return null; const r = e.getBoundingClientRect(); return { right: r.right, left: r.left, w: r.width, o: getComputedStyle(e).transformOrigin }; });
    ok(d && near(d.right, fb.x + fb.width, 2) && near(parseFloat(d.o), d.w, 2), `a picker lined up with the right of its button grows from its right corner${d ? ` (origin ${d.o})` : ''}`);
    await c.close(); }

  // ---- the tag picker keeps its order while open ----
  { const { c, p } = await open(b); await panel(p);
    const tagBtn = p.locator('aside button[aria-label="Add a tag"], aside button[aria-label^="Tags"]').first(); await tagBtn.click(); await p.waitForTimeout(250);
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
    await p.locator('aside button[aria-label="Add a tag"], aside button[aria-label^="Tags"], aside button[aria-label^="Tag"]').first().click().catch(() => {}); await p.waitForTimeout(250);
    const r3 = await rows(), firstOff = r3.findIndex(x => !x.on), at = r3.findIndex(x => x.t === r0[pickI].t);
    ok(at >= 0 && (firstOff === -1 || at < firstOff), 'opened again, the ticked tag sits with the other ticked ones at the top');
    await c.close(); }

  // ---- tooltips ----
  { const { c, p } = await open(b); await panel(p);
    ok(await p.$$eval('[title]', x => x.filter(e => !e.closest('svg')).length) === 0, 'no browser hover text anywhere on the screen');
    const unnamed = await p.$$eval('button', bs => bs.filter(b => b.offsetParent && !(b.getAttribute('aria-label') || b.textContent.trim() || b.getAttribute('aria-labelledby'))).length);
    ok(unnamed === 0, `every button has a name a screen reader can read (${unnamed} without)`);
    const a = await box(p, 'aside button[aria-label="Full screen"]'), b2 = await box(p, 'aside button[aria-label="Edit their details"]');
    await p.mouse.move(5, 300); await p.waitForTimeout(800);
    await p.mouse.move(a.x + a.width / 2, a.y + a.height / 2); await p.waitForTimeout(150);
    const t0 = await tip(p); await p.waitForTimeout(450); const t1 = await tip(p);
    ok(!t0.on && t1.on && t1.text === 'Full screen', 'the first tooltip waits a moment, then shows (icon button, short wait)');
    ok(t1.r.top >= a.y + a.height && t1.r.top - (a.y + a.height) <= 10, 'it sits just under its button');
    await p.mouse.move(b2.x + b2.width / 2, b2.y + b2.height / 2); await p.waitForTimeout(40); const t2 = await tip(p);
    ok(t2.on && t2.text === 'Edit their details', 'moving to the next button shows its tooltip at once');
    await p.mouse.down(); await p.mouse.up(); await p.waitForTimeout(80); const t3 = await tip(p);
    ok(!t3.on, 'a click hides it'); await c.close(); }
  { const { c, p } = await open(b); await panel(p); const a = await box(p, 'aside button[aria-label="Full screen"]');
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
    await p.locator('aside button[aria-label^="Stage:"]').first().click(); await p.waitForTimeout(30);
    const k = await p.evaluate(() => { const a = document.querySelector('[role="menu"]').getAnimations()[0]; return a ? a.effect.getKeyframes().map(f => Object.keys(f).filter(x => !['offset', 'easing', 'composite', 'computedOffset'].includes(x)).join(',')) : []; });
    ok(k.length > 0 && !k.join().includes('transform'), `with reduced motion a menu only fades in (${k.join(' | ') || 'no animation'})`);
    await c.close(); }

  // ---- motion that explains a change ----
  { const { c, p } = await open(b); await panel(p);
    const del = p.locator('aside button[aria-label="Delete note"]').first(); if (await del.count()) { await del.hover(); await p.waitForTimeout(350);
      const tf = await del.evaluate(e => { const l = e.querySelector('.ic-lid'); return l ? getComputedStyle(l).transform : 'none'; });
      ok(tf !== 'none', 'hovering Delete lifts the bin lid'); } else ok(false, 'found a Delete button with a bin');
    const mini = p.locator('button[aria-label="Icons only"]'); await mini.click(); await p.waitForTimeout(450);
    const rot = await p.locator('button[aria-label="Show the sidebar"] span').first().evaluate(e => getComputedStyle(e).transform);
    ok(rot.startsWith('matrix(-1'), `folding the sidebar turns its arrow round (${rot})`);
    await p.locator('button[aria-label="Show the sidebar"]').click(); await c.close(); }
  { const { c, p } = await open(b); await c.grantPermissions(['clipboard-read', 'clipboard-write']).catch(() => {});
    await p.goto(URL.replace('tab=leads', 'tab=calls')); await p.waitForTimeout(1800);
    const cp = p.locator('button:has(svg[data-ic="copy"])').first();
    if (await cp.count()) { await cp.click(); await p.waitForTimeout(150); ok(await cp.locator('svg[data-ic="copy"]').evaluate(e => e.classList.contains('ic-done')), 'Copy turns into a tick once it has copied');
      await p.waitForTimeout(1500); ok(!(await cp.locator('svg[data-ic="copy"]').evaluate(e => e.classList.contains('ic-done'))), 'and back to Copy a moment later'); }
    else ok(false, 'found the copy address button on the call screen');
    await c.close(); }

  await b.close();
  console.log(bad ? `   ${bad} problem${bad > 1 ? 's' : ''}` : '   every small thing behaves'); process.exit(bad ? 1 : 0);
})();
