// Phone sweep for the new version (13 Dec, rebuild plan step "phone layout, second pass"): every screen at 390 by 844 as a
// touch phone, demo data. Fails on: the page scrolling sideways, a control past the screen edge, words cut off inside a
// button or tag, a tap target under 44px tall in the bottom tabs. Screens where a list is meant to scroll up and down are
// fine; the check is about things that don't fit across. Saves a screenshot per screen to the folder given (default /tmp/ph).
// Usage: PW=/path/to/playwright node tools/with_server.js node tools/v2_phone.js [/tmp/ph]
const { chromium } = require(process.env.PW || 'playwright');
const out = process.argv[2] || '/tmp/ph';
const TABS = ['calls', 'leads', 'board', 'appraisal', 'listed', 'sold', 'stock', 'messages', 'drops', 'stats', 'settings', 'support'];
(async () => { const b = await chromium.launch(); let bad = 0;
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  await c.route(/supabase\.co|maps\.six|nager|arcgis|openfreemap|tile|unpkg/, r => r.abort());
  // plus a person opened full screen from Leads and from Appraisals (the deal on top)
  for (const t of [...TABS, 'leads+person', 'appraisal+person']) { const p = await c.newPage(); await p.goto(`http://localhost:8765/v2/index.html?tab=${t.split('+')[0]}&demo=1`); await p.waitForTimeout(1800);
    if (t.endsWith('+person')) { await p.locator('main button:has(b)').first().click().catch(() => {}); await p.waitForTimeout(900); }
    const r = await p.evaluate(() => { const W = innerWidth, vis = e => { const s = getComputedStyle(e); const q = e.getBoundingClientRect(); return s.visibility !== 'hidden' && s.display !== 'none' && q.width > 0 && q.height > 0; };
      const inScroller = e => { for (let x = e.parentElement; x; x = x.parentElement) { const o = getComputedStyle(x).overflowX; if ((o === 'auto' || o === 'scroll') && x.scrollWidth > x.clientWidth) return true; } return false; };
      const side = document.documentElement.scrollWidth > W + 1;
      const past = [...document.querySelectorAll('button,a,input,select,[role=tab]')].filter(vis).filter(e => { const q = e.getBoundingClientRect(); return (q.right > W + 1 || q.left < -1) && !inScroller(e); }).map(e => (e.getAttribute('aria-label') || e.innerText || e.tagName).trim().slice(0, 30));
      const cut = [...document.querySelectorAll('button, [class*=tag], em')].filter(vis).filter(e => e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).textOverflow !== 'ellipsis' && !getComputedStyle(e).overflowX.match(/auto|scroll/) && e.innerText.trim()).map(e => e.innerText.trim().slice(0, 30));
      const tabs = [...document.querySelectorAll('nav[aria-label] button, footer button')].filter(vis).filter(e => e.getBoundingClientRect().bottom > innerHeight - 120 && e.getBoundingClientRect().height < 44).map(e => (e.getAttribute('aria-label') || e.innerText).trim().slice(0, 20));
      return { side, past: [...new Set(past)].slice(0, 6), cut: [...new Set(cut)].slice(0, 6), tabs: [...new Set(tabs)].slice(0, 6) }; });
    await p.screenshot({ path: `${out}/${t.replace('+', '_')}.png` });
    const probs = [r.side && 'page scrolls sideways', r.past.length && 'past the edge: ' + r.past.join(', '), r.cut.length && 'cut off: ' + r.cut.join(', '), r.tabs.length && 'small bottom tabs: ' + r.tabs.join(', ')].filter(Boolean);
    console.log((probs.length ? '  FAIL ' : '  ok   ') + t + (probs.length ? ': ' + probs.join('; ') : '')); if (probs.length) bad++; await p.close(); }
  await b.close(); console.log(bad ? `${bad} screen(s) don't fit a phone` : '   every screen fits a phone'); process.exit(bad ? 1 : 0); })();
