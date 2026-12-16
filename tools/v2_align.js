// Alignment in the new version (Hayden, 12 Dec: "what about alignment"). Two rules, measured on the screens built so far:
//   1 everything on a page starts 16px from its edge (title, column headings, group bars, rows; the person panel likewise)
//   2 words inside a filled block start 12px in; sidebar sub items line up with their parent's words
// Fails when a left edge is off by a pixel or more. Usage: PW=/path/to/playwright node tools/with_server.js node tools/v2_align.js
const { chromium } = require(process.env.PW || 'playwright');
(async () => { const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 816 } }); let bad = 0;
  const tx = () => p.evaluate(() => { window.__tx = el => { if (!el) return null; const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, { acceptNode: n => n.textContent.trim() ? 1 : 2 }); const n = w.nextNode(); if (!n) return null; const r = document.createRange(); r.selectNodeContents(n); return Math.round(r.getBoundingClientRect().left); };
    // where the words start inside a box you type in (13 Dec): its left edge plus its border and padding
    // 16 Dec: a heading that starts with an icon tile starts at the tile, not the words after it (the tile is what lines up)
    window.__lead = el => { if (!el) return null; const xs = [...el.querySelectorAll('*')].map(x => x.getBoundingClientRect()).filter(r => r.width > 0 && r.height > 0).map(r => r.left); const t = window.__tx(el); if (t !== null) xs.push(t); return xs.length ? Math.round(Math.min(...xs)) : null; };
    window.__in = el => { if (!el) return null; const c = getComputedStyle(el); return Math.round(el.getBoundingClientRect().left + parseFloat(c.borderLeftWidth) + parseFloat(c.paddingLeft)); }; });
  const same = (name, xs) => { const v = Object.values(xs).filter(x => x !== null); const ok = v.length > 1 && v.every(x => x === v[0]);
    if (!ok){ bad++; console.log(`   X ${name}: ${Object.entries(xs).map(([k, x]) => k + ' ' + x).join(', ')}`); } };
  for (const tab of ['leads', 'appraisal']){
    await p.goto(`http://localhost:8765/v2/index.html?tab=${tab}&demo=1`); await p.waitForTimeout(900); await tx();
    if (tab === 'leads'){ await p.click('main button:has-text("Nina Patel")'); await p.waitForTimeout(300); }
    const m = await p.evaluate(() => { const main = document.querySelector('main'), aside = document.querySelector('aside'), f = (root, sel, t) => [...root.querySelectorAll(sel)].find(x => t(x.textContent.trim()));
      // 16 Dec: measured from inside the frame's 1px line, where the space starts
      const ml = Math.round(main.getBoundingClientRect().left + main.clientLeft), al = aside ? Math.round(aside.getBoundingClientRect().left + aside.clientLeft) : null;
      return { ml, al,
        page: { title: __tx(main.querySelector('h1')), heading: __tx(main.querySelector('[class] > span')), group: __tx(main.querySelector('button[aria-expanded]')), row: __tx(main.querySelector('button[aria-expanded] ~ button, button[aria-expanded] + button')) },
        panel: aside && { name: __tx(aside.querySelector('h2')), section: __lead(f(aside, 'section > div, section > span', t => /^(Selling|What we know|Appraisal)/.test(t))) },
        // notes are blocks since 13 Dec: their words, and the add a note box's words, sit 12px in like every block
        inBlock: aside && { note: (() => { const ns = [...aside.querySelectorAll('section')].find(x => x.textContent.trim().startsWith('Notes')); return ns ? __tx(f(ns, 'span', t => t.length > 20 && !t.includes('\n'))) : null; })(),
          box: __in(aside.querySelector('textarea[aria-label="Add a note"], textarea[aria-label="What did they say?"]')) ?? __tx(f(aside, 'div', t => t === 'Add a note')) },
        side: { brand: __tx(document.querySelector('nav div')), item: __tx(f(document, 'nav button', t => t === 'Calls')), sub: __tx(f(document, 'nav button', t => t === 'Leads')) } }; });
    same(`${tab}: page edge (16px in)`, { edge: m.ml + 16, ...m.page });
    if (m.panel){ same(`${tab}: panel edge (16px in)`, { edge: m.al + 16, ...m.panel }); if (Object.values(m.inBlock).some(x => x !== null)) same(`${tab}: words inside a block (12px in)`, { edge: m.al + 28, ...m.inBlock }); }
    same(`${tab}: sidebar`, m.side); }
  // the board (13 Dec): the page title, the first column's name and its first card's photo all start 16px in; a column's
  // name and its cards' photos line up inside every column, and the search box's icon sits with them
  { await p.goto('http://localhost:8765/v2/index.html?tab=board&demo=1'); await p.waitForTimeout(900); await tx();
    await p.click('section[data-col=ap] button[aria-label="Find an appraisal"]'); await p.waitForTimeout(200);
    const m = await p.evaluate(() => { const main = document.querySelector('main'), ml = Math.round(main.getBoundingClientRect().left + main.clientLeft), L = el => el ? Math.round(el.getBoundingClientRect().left) : null;
      const cols = [...main.querySelectorAll("section[data-col]")].map(c => ({ edge: L(c) + c.clientLeft + 16, name: __lead(c.querySelector('div > button')), photo: L(c.querySelector('[role=button] img')) ?? __tx(c.querySelector('[role=button] span span')), open: __lead(c.querySelector('label') && c.querySelector('div > button')) })); // HAY-111: the title stays 16px in while searching
      return { ml, title: __tx(main.querySelector('h1')), cols }; });
    same('board: page edge (16px in)', { edge: m.ml + 16, title: m.title, column: m.cols[0].name, card: m.cols[0].photo });
    m.cols.forEach((c, i) => same(`board: column ${i + 1} (16px in)`, c)); }
  console.log(bad ? `   ${bad} alignment problem${bad > 1 ? 's' : ''}` : '   everything lines up'); await b.close(); process.exit(bad ? 1 : 0); })();
