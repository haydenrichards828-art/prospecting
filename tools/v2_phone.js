// The phone check (13 Dec, rebuilt 24 Dec): every screen, page, sheet and menu (tools/phone_states.js), as an iPhone with the
// clock and the home bar taking their space, demo data. Rules from docs/design/phone.md. Fails when:
//   a button is too small for a thumb (under 40px either way, counting the space around it that also works)
//   words are under 11px, or under the clock
//   a box to type in would make an iPhone zoom in (under 16px)
//   something goes past the edge, is cut off, or the page slides sideways
//   a screen can't be reached any more
// Usage: PW=/path/to/playwright node tools/with_server.js node tools/v2_phone.js [folder for pictures] [names, comma separated]
//   VW=360 VH=640 tries another size of phone.
const { chromium } = require(process.env.PW || 'playwright'), fs = require('fs');
const out = process.argv[2] && process.argv[2] !== '-' ? process.argv[2] : null, only = process.argv[3] ? process.argv[3].split(',') : null;
const W = +(process.env.VW || 393), H = +(process.env.VH || 852), TOP = H > 800 ? 59 : 20, BOT = H > 800 ? 34 : 0, S = require('./phone_states.js');
const scan = ([TOP, BOT]) => { const W = innerWidth, H = innerHeight;
  const vis = e => { const s = getComputedStyle(e), r = e.getBoundingClientRect(); return s.visibility !== 'hidden' && s.display !== 'none' && +s.opacity > 0.05 && r.width > 1 && r.height > 1 && r.bottom > 0 && r.top < H && r.right > 0 && r.left < W; };
  const name = e => (e.getAttribute('aria-label') || e.innerText || e.placeholder || e.tagName).trim().replace(/\s+/g, ' ').slice(0, 26);
  const CT = 'button,a[href],input,select,textarea,[role=button],[role=tab],[role=switch],[role=menuitem],[role=option]';
  const hit = (x, y) => { const t = document.elementFromPoint(x, y); return t && t.closest(CT); };
  const top = e => { const r = e.getBoundingClientRect(), x = Math.min(W - 1, Math.max(0, r.left + r.width / 2)), y = Math.min(H - 1, Math.max(0, r.top + r.height / 2)); const t = document.elementFromPoint(x, y); return t && (e === t || e.contains(t) || t.contains(e)); };
  const ctr = [...document.querySelectorAll(CT)].filter(e => vis(e) && top(e) && !e.closest('.maplibregl-map') && !e.disabled);
  // half scrolled out of its list: not a small button, just a cut one
  const half = (e, r) => { for (let x = e.parentElement; x; x = x.parentElement) if (/auto|scroll/.test(getComputedStyle(x).overflowY + getComputedStyle(x).overflowX)) { const q = x.getBoundingClientRect(); if (r.top < q.top - 1 || r.bottom > q.bottom + 1 || r.left < q.left - 1 || r.right > q.right + 1) return true; } return false; };
  const small = [];
  for (const e of ctr) { if (e.closest('[role=listbox]')) continue; const r = e.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2; if (cy < 0 || cy > H || (r.height < 20 && r.top <= 1)) continue; if (cy > H - 24 || r.top < 0 || half(e, r) || hit(cx, cy) !== e) continue;
    let up = 0, dn = 0, lf = 0, rt = 0; while (up < 30 && hit(cx, cy - up - 1) === e) up++; while (dn < 30 && hit(cx, cy + dn + 1) === e) dn++; while (lf < 30 && hit(cx - lf - 1, cy) === e) lf++; while (rt < 30 && hit(cx + rt + 1, cy) === e) rt++;
    const w = lf + rt + 1, h = up + dn + 1; if (Math.min(w, h) < 40) small.push(`${name(e)} ${w}x${h}`); }
  const txt = []; const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n; const clock = new Set(), tiny = new Set(), sizes = new Set();
  while ((n = tw.nextNode())) { if (!n.textContent.trim()) continue; const p = n.parentElement; if (!p || !vis(p) || p.closest('script,style,option,[data-ghost],.maplibregl-map')) continue; const g = document.createRange(); g.selectNodeContents(n); const r = g.getBoundingClientRect(); if (!r.width || r.top > H || r.bottom < 0) continue; const x = Math.max(1, Math.min(W - 1, r.left + Math.min(4, r.width / 2))), y = r.top + r.height / 2; const t = document.elementFromPoint(x, y); if (!t || !(t === p || t.contains(p) || p.contains(t))) continue;
    const fs = parseFloat(getComputedStyle(p).fontSize); sizes.add(fs); if (fs < 11) tiny.add(n.textContent.trim().slice(0, 16) + ' ' + fs); if (r.top < TOP - 1) clock.add(n.textContent.trim().slice(0, 18)); txt.push([Math.round(r.left), Math.round(r.top), n.textContent.trim().slice(0, 14)]); }
  for (const e of ctr) if (e.getBoundingClientRect().top + e.getBoundingClientRect().height / 2 < TOP - 1) clock.add(name(e));
  const lines = new Map(); for (const [x, y, t] of txt) { const k = [...lines.keys()].find(k => Math.abs(k - y) < 9); if (k === undefined) lines.set(y, [x, t]); else if (lines.get(k)[0] > x) lines.set(k, [x, t]); }
  const edges = {}; for (const [x, t] of lines.values()) if (x < 80) (edges[x] ||= []).push(t);
  const zoom = [...document.querySelectorAll('input,textarea,select')].filter(e => vis(e) && !/checkbox|radio|range|file/.test(e.type) && parseFloat(getComputedStyle(e).fontSize) < 16).map(name);
  const scr = [...document.querySelectorAll('*')].filter(e => vis(e) && /auto|scroll/.test(getComputedStyle(e).overflowY) && e.scrollHeight > e.clientHeight + 1 && e.clientHeight > 40);
  const nested = scr.filter(e => scr.some(o => o !== e && o.contains(e))).length;
  const inX = e => { for (let x = e.parentElement; x; x = x.parentElement) { const s = getComputedStyle(x); if (/auto|scroll/.test(s.overflowX) && x.scrollWidth > x.clientWidth + 1) return true; } return false; };
  const cut = ctr.filter(e => { const r = e.getBoundingClientRect(); return (r.right > W + 1 || r.left < -1) && !inX(e); }).map(name);
  const clip = [...document.querySelectorAll('button,b,span,h1,h2')].filter(e => vis(e) && e.children.length === 0 && e.textContent.trim() && getComputedStyle(e).overflowX === 'hidden' && getComputedStyle(e).textOverflow !== 'ellipsis' && e.scrollWidth > e.clientWidth + 1).map(name);
  return { small, tiny: [...tiny], clock: [...clock], edges, zoom, nested, side: document.documentElement.scrollWidth > W + 1, cut: [...new Set(cut)], clip, sizes: [...sizes].sort((a, b) => a - b), n: ctr.length }; };
(async () => { const b = await chromium.launch(); let bad = 0, ix = 0, n = 0; if (out) fs.mkdirSync(out, { recursive: true }); const list = S.filter(s => !only || only.includes(s[0])), rows = [];
  const work = async () => { while (ix < list.length) { const [name, tab, steps] = list[ix++]; const c = await b.newContext({ viewport: { width: W, height: H }, isMobile: true, hasTouch: true, deviceScaleFactor: out ? 2 : 1 }); await c.route(/supabase\.co|maps\.six|nager|arcgis|openfreemap|tile|unpkg/, r => r.abort());
    const p = await c.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message.slice(0, 90))); const cdp = await c.newCDPSession(p); await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { top: TOP, topMax: TOP, bottom: BOT, bottomMax: BOT, left: 0, right: 0 } });
    await p.goto(`http://localhost:8765/v2/index.html?tab=${tab}&demo=1`); await p.waitForTimeout(1500); let miss = ''; for (const s of steps) try { await s(p); } catch (e) { miss = e.message.split('\n')[0].slice(0, 80); break; }
    rows.push([name, await p.evaluate(scan, [TOP, BOT]), miss, errs]); if (out) await p.screenshot({ path: `${out}/${name}.png` }); await c.close(); } };
  await Promise.all([work(), work()]); await b.close();
  for (const [name, r, miss, errs] of rows.sort((x, y) => x[0].localeCompare(y[0]))) { n += r.n; const say = (w, xs) => xs.length && `${w}: ${xs.slice(0, 5).join(', ')}`;
    const probs = [miss && `can't get there (${miss})`, errs.length && 'error: ' + errs[0], r.side && 'the page slides sideways', say('too small for a thumb', r.small), say('tiny words', r.tiny), say('under the clock', r.clock), say('an iPhone would zoom in on', r.zoom), say('past the edge', r.cut), say('cut off', r.clip)].filter(Boolean);
    if (probs.length) { bad++; console.log(`  FAIL ${name}: ${probs.join('; ')}`); } }
  console.log(bad ? `   ${bad} of ${rows.length} phone screens have a problem` : `   all ${rows.length} phone screens fit: ${n} controls, every one big enough for a thumb`); process.exit(bad ? 1 : 0); })();
