// Alignment in the new version (Hayden, 12 Dec: "what about alignment"). Two rules, measured on the screens built so far:
//   1 everything on a page starts 16px from its edge (title, column headings, group bars, rows; the person panel likewise)
//   2 words inside a filled block start 12px in; sidebar sub items line up with their parent's words
// Fails when a left edge is off by a pixel or more. Usage: PW=/path/to/playwright node tools/with_server.js node tools/v2_align.js
const { chromium } = require(process.env.PW || 'playwright');
(async () => { const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 816 } }); let bad = 0;
  const tx = () => p.evaluate(() => { window.__tx = el => { if (!el) return null; const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, { acceptNode: n => n.textContent.trim() ? 1 : 2 }); const n = w.nextNode(); if (!n) return null; const r = document.createRange(); r.selectNodeContents(n); return Math.round(r.getBoundingClientRect().left); }; });
  const same = (name, xs) => { const v = Object.values(xs).filter(x => x !== null); const ok = v.length > 1 && v.every(x => x === v[0]);
    if (!ok){ bad++; console.log(`   X ${name}: ${Object.entries(xs).map(([k, x]) => k + ' ' + x).join(', ')}`); } };
  for (const tab of ['leads', 'appraisal']){
    await p.goto(`http://localhost:8765/v2/index.html?tab=${tab}&demo=1`); await p.waitForTimeout(900); await tx();
    if (tab === 'leads'){ await p.click('main button:has-text("Nina Patel")'); await p.waitForTimeout(300); }
    const m = await p.evaluate(() => { const main = document.querySelector('main'), aside = document.querySelector('aside'), f = (root, sel, t) => [...root.querySelectorAll(sel)].find(x => t(x.textContent.trim()));
      const ml = Math.round(main.getBoundingClientRect().left), al = aside ? Math.round(aside.getBoundingClientRect().left) : null;
      return { ml, al,
        page: { title: __tx(main.querySelector('h1')), heading: __tx(main.querySelector('[class] > span')), group: __tx(main.querySelector('button[aria-expanded]')), row: __tx(main.querySelector('button[aria-expanded] ~ button, button[aria-expanded] + button')) },
        panel: aside && { name: __tx(aside.querySelector('h2')), section: __tx(f(aside, 'section span', t => t === 'What we know' || t === 'Appraisal')), note: (() => { const ns = [...aside.querySelectorAll('section')].find(x => x.textContent.trim().startsWith('Notes')); return ns ? __tx(f(ns, 'span', t => t.length > 20)) : null; })() },
        inBlock: aside && { box: __tx(f(aside, 'div', t => t === 'Add a note')) },
        side: { brand: __tx(document.querySelector('nav div')), item: __tx(f(document, 'nav button', t => t === 'Calls')), sub: __tx(f(document, 'nav button', t => t === 'Leads')) } }; });
    same(`${tab}: page edge (16px in)`, { edge: m.ml + 16, ...m.page });
    if (m.panel){ same(`${tab}: panel edge (16px in)`, { edge: m.al + 16, ...m.panel }); same(`${tab}: words inside a block (12px in)`, { edge: m.al + 28, ...m.inBlock }); }
    same(`${tab}: sidebar`, m.side); }
  console.log(bad ? `   ${bad} alignment problem${bad > 1 ? 's' : ''}` : '   everything lines up'); await b.close(); process.exit(bad ? 1 : 0); })();
