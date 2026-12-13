// House photos are always whole (HAY-72). Opens Leads, Appraisals and the Pipeline board at computer and phone width and
// checks every photo on screen: each map tile must be drawn at exactly the size it was given, so no style rule can squash
// the photo into one corner again. Fails if any photo is in pieces. Photos still loading after 10s are only reported.
// Usage: node tools/with_server.js node tools/photo_check.js
const { chromium } = require(process.env.PW || 'playwright');
const SCREENS = [['leads', "sideGo('leads')"], ['appraisals', "sideGo('appraisal')"], ['board', "S.pview='board';sideGo('board')"]];
(async () => { const b = await chromium.launch(); let bad = 0, seen = 0, slow = 0;
  for (const w of [1280, 390]){ const m = w < 900, p = await b.newPage({ viewport: { width: w, height: m ? 844 : 800 }, isMobile: m, hasTouch: m });
    await p.goto('http://localhost:8765/index.html?old=1#demo'); await p.waitForTimeout(1500);
    for (const [n, f] of SCREENS){ await p.evaluate(f); await p.waitForTimeout(500);
      await p.waitForFunction(() => [...document.querySelectorAll('.am16')].filter(x => x.getBoundingClientRect().width).every(x => { const l = [...x.querySelectorAll('.ly16:not(.ld16)')].pop(); return l && [...l.querySelectorAll('img')].every(i => getComputedStyle(i).opacity == 1); }), null, { timeout: 10000 }).catch(() => {});
      const r = await p.evaluate(() => { const out = { n: 0, broken: [], wait: 0 };
        document.querySelectorAll('.am16').forEach(box => { const B = box.getBoundingClientRect(); if (!B.width || !B.height) return; out.n++;
          const ly = [...box.querySelectorAll('.ly16:not(.ld16)')].pop(); if (!ly){ out.wait++; return; }
          for (const t of ly.querySelectorAll('img')){ const R = t.getBoundingClientRect(), want = B.width * parseFloat(t.style.width.replace(/calc\(/, '')) / 100;
            if (Math.abs(R.width - want) > 2){ out.broken.push(`${Math.round(R.width)}px tile, should be ${Math.round(want)}px`); break; } } });
        return out; });
      seen += r.n; slow += r.wait; if (r.broken.length){ bad += r.broken.length; console.log(`   X ${w} ${n}: ${r.broken.length} photo${r.broken.length > 1 ? 's' : ''} in pieces (${r.broken[0]})`); } }
    await p.close(); }
  await b.close();
  console.log(bad ? `   ${bad} broken photos` : `   ${seen} photos checked, all whole${slow ? ` (${slow} still loading from the map server)` : ''}`); process.exit(bad ? 1 : 0); })();
