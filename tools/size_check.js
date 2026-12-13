// Every main screen at the laptop and phone sizes people really use, including short ones (a 1280 screen at 150% with the
// bookmarks bar is about 1280x550). Fails if any screen scrolls when it shouldn't. Lists that are meant to scroll
// (the street list on Card drops) are left out.
// Usage: PW=/path/to/playwright node tools/with_server.js node tools/size_check.js
const { chromium } = require(process.env.PW || 'playwright');
const SIZES = [[1280, 550], [1280, 600], [1366, 620], [1440, 700], [1536, 730], [1024, 600], [1920, 1080], [390, 844]];
const SCREENS = [['call', "go('calls');S.view='call';render()"], ['list', "go('calls');S.view='list';render()"], ['leads', "go('leads')"], ['board', "S.pview='board';sideGo('board')"], ['msgs', "go('messages')"], ['stats', "go('stats')"]];  // Settings is a long list and scrolls by design
// the chat list and the messages in a chat scroll by design, like WhatsApp (6 Dec)
// on the call screen History and Sales (with their street) scroll inside themselves; the screen itself never does (HAY-57)
// board columns each scroll on their own by design (Hayden, 11 Dec: "make all of the columns scrollable")
const MEANT = /^(\.bc3|\.calls2|\.sales2|\.dside|\.ls30|\.sl28|\.tl32|\.il |\.ms |\.ms41 |#ms15 |#ms41 )/;
(async () => { const b = await chromium.launch(); let bad = 0;
  for (const [w, h] of SIZES){ const m = w < 900; const p = await b.newPage({ viewport: { width: w, height: h }, isMobile: m, hasTouch: m });
    await p.goto('http://localhost:8765/index.html?old=1#demo'); await p.waitForTimeout(2000);
    for (const [n, f] of SCREENS){ await p.evaluate(f); await p.waitForTimeout(700);
      const o = await p.evaluate(phone => { const out = []; document.querySelectorAll('#app *').forEach(e => { const cs = getComputedStyle(e); if (!/(auto|scroll)/.test(cs.overflowY)) return; const d = e.scrollHeight - e.clientHeight; if (d > 0 && e.clientHeight > 0) out.push((e.id ? '#' + e.id : '.' + String(e.className).split(' ')[0]) + ' ' + d); }); return out; }, m);
      // on a phone the page itself scrolls by design; only part screens that scroll count there
      const real = o.filter(x => !MEANT.test(x) && !(m && /^(#main|\.pg2|\.v2main)/.test(x)));
      if (real.length){ bad++; console.log(`   X ${w}x${h} ${n}: ${real.join(', ')}`); } }
    await p.close(); }
  console.log(bad ? `   ${bad} screen${bad > 1 ? 's' : ''} scroll` : `   every screen fits at ${SIZES.length} sizes`); process.exit(bad ? 1 : 0); })();
