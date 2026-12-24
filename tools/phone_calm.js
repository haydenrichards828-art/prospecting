// How crowded is each phone screen? (25 Dec, Hayden: "too messy, too many components and not enough space, make it not feel
// squashed".) Counts what you can see before scrolling, on an iPhone sized screen, leaving out the tabs along the bottom:
//   press   things you can tap          box    filled or outlined blocks that stand out from what's behind them
//   line    hairlines and rules         mark   words and icons, each separate one
//   air     how much of the screen is plain background, in percent
// All of it adds up to "pieces". A list counts its first three rows only, because a long list isn't a crowded one.
//   node tools/with_server.js node tools/phone_calm.js [--json file] [--max file] [names...]
const { chromium } = require(process.env.PW || 'playwright'); const fs = require('fs'), STATES = require('./phone_states.js');
const a = process.argv.slice(2), opt = k => { const i = a.indexOf(k); return i < 0 ? null : a.splice(i, 2)[1]; }, json = opt('--json'), max = opt('--max');
const W = 393, H = 852, TOP = 59, BOT = 34;
const COUNT = () => {
  const vis = e => { const r = e.getBoundingClientRect(), c = getComputedStyle(e); return r.width > 1 && r.height > 1 && r.bottom > 2 && r.top < innerHeight - 2 && r.right > 2 && r.left < innerWidth - 2 && c.visibility !== 'hidden' && +c.opacity > 0.05; };
  // only the layer on top: a sheet, else the last page, else the app
  const root = [...document.querySelectorAll('[data-sheet="sheet"]')].pop() || [...document.querySelectorAll('[data-page]')].pop() || document.querySelector('#root');
  const nav = document.querySelector('nav[aria-label=Pages]'), out = { press: 0, box: 0, line: 0, mark: 0 };
  const bgOf = e => { for (let x = e; x; x = x.parentElement) { const b = getComputedStyle(x).backgroundColor, m = b.match(/[\d.]+/g); if (m && (m.length < 4 || +m[3] > 0.5)) return b; } return ''; };
  // the fourth row onwards of any list of alike rows is left out
  const skip = new Set(); for (const p of root.querySelectorAll('*')) { const by = {}; for (const c of p.children) { if (!vis(c)) continue; const r = c.getBoundingClientRect(); if (r.width < innerWidth * .6 || r.height < 34) continue; const k = c.tagName + c.className; (by[k] = by[k] || []).push(c); } for (const k in by) by[k].slice(3).forEach(c => skip.add(c)); }
  const dropped = e => { for (let x = e; x && x !== root; x = x.parentElement) if (skip.has(x)) return true; return !!nav && nav.contains(e); };
  const all = [...root.querySelectorAll('*')].filter(e => vis(e) && !dropped(e) && !e.closest('.maplibregl-map canvas'));
  for (const e of all) { const c = getComputedStyle(e), r = e.getBoundingClientRect();
    if (e.closest('svg') && e.tagName !== 'svg') continue;
    if (e.matches('button,a[href],input,textarea,select,[role=button],[role=tab],[role=slider],[role=checkbox]') && !e.parentElement.closest('button,a[href]')) out.press++;
    if (e.tagName === 'svg' || e.tagName === 'IMG') { out.mark++; continue; }
    if ([...e.childNodes].some(n => n.nodeType === 3 && n.data.trim()) || (e.matches('input,textarea') && (e.value || e.placeholder))) out.mark++;
    const m = c.backgroundColor.match(/[\d.]+/g), solid = m && (m.length < 4 || +m[3] > 0.05);
    if (e !== root && solid && r.height > 3 && r.width > 3 && e.parentElement && c.backgroundColor !== bgOf(e.parentElement)) out.box++;
    else if (e !== root && solid && (r.height <= 3 || r.width <= 3) && c.backgroundColor !== bgOf(e.parentElement)) out.line++;
    for (const s of ['Top', 'Bottom', 'Left', 'Right']) if (parseFloat(c['border' + s + 'Width']) > 0 && c['border' + s + 'Style'] !== 'none' && !/, 0\)$/.test(c['border' + s + 'Color'])) { out.line++; break; }
    if (/inset/.test(c.boxShadow)) out.line++;
    for (const ps of ['::before', '::after']) { const q = getComputedStyle(e, ps); if (q.content === 'none' || q.content === 'normal' || q.display === 'none') continue; const pm = q.backgroundColor.match(/[\d.]+/g); if (pm && (pm.length < 4 || +pm[3] > 0.05) && (parseFloat(q.height) <= 3 || parseFloat(q.width) <= 3)) out.line++; } }
  return out; };
(async () => { const b = await chromium.launch(), res = {}, lim = max ? JSON.parse(fs.readFileSync(max)) : null; let bad = 0;
  for (const [name, tab, steps] of STATES) { if (a.length && !a.includes(name)) continue;
    const c = await b.newContext({ viewport: { width: W, height: H }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 }), p = await c.newPage();
    const cdp = await c.newCDPSession(p); try { await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { top: TOP, bottom: BOT } }); } catch { /* older Chromium */ }
    await p.goto(`http://localhost:8765/v2/index.html?demo=1&tab=${tab}`); await p.waitForTimeout(1100);
    try { for (const s of steps) await s(p); } catch (e) { console.log('  -- ' + name + ': ' + e.message.split('\n')[0]); await c.close(); continue; }
    const n = await p.evaluate(COUNT), png = await p.screenshot(); void png; n.all = n.press + n.box + n.line + n.mark; res[name] = n;
    const over = lim && lim[name] && n.all > lim[name]; if (over) bad++;
    console.log(`${over ? '  FAIL' : '  '} ${name.padEnd(22)} ${String(n.all).padStart(4)}   press ${String(n.press).padStart(3)}  box ${String(n.box).padStart(3)}  line ${String(n.line).padStart(3)}  mark ${String(n.mark).padStart(3)}${over ? '   limit ' + lim[name] : ''}`); await c.close(); }
  const v = Object.values(res), sum = k => v.reduce((t, x) => t + x[k], 0); console.log(`\n   ${v.length} screens, ${(sum('all') / v.length).toFixed(1)} pieces each on average (${sum('press')} to press, ${sum('box')} boxes, ${sum('line')} lines, ${sum('mark')} words and icons)`);
  if (json) fs.writeFileSync(json, JSON.stringify(res)); await b.close(); if (bad) { console.log(`   ${bad} more crowded than their limit`); process.exit(1); } })();
