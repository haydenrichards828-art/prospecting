// Two owners of one home stay two people, and a home for sale and its seller are linked both ways (30 Dec, Hayden: "we would have to show that
// they're different people"). Anna sold 9 Test St and moved to 5 New Rd; Bella bought 9 Test St. The database side is tested in
// supabase/migrations/20261230_who_owned_it.sql's own rolled back run.
//   PW=... node tools/with_server.js node tools/who_owned_it.js
const { chromium } = require(process.env.PW || 'playwright');
const SB = /hywtghpfhhvbygunokca\.supabase\.co/;
const READS = /^(leads|share_data|pipeline|list|today|callbacks|elists|elist|home|live|settings|boards|templates|threads|unread|upcoming_callbacks|dupes|seen_matches|street_update|building_sales|sold|sales|listings|links|note_links|status|phone_status|me|holidays|streetview|stats|partners|referrals|preview_message|list_leads|overview|ux|log|track|search|book|contacts|version|switches|flags|files|photo|sv|note_files|sign|inbox|get|calllog|load|list_boards|addresses|houses|drops)$/;
(async () => { const b = await chromium.launch(); let bad = 0;
  const d0 = await b.newPage(); await d0.route(/^https?:\/\/(?!localhost)/, r => r.abort()); await d0.goto('http://localhost:8765/index.html?old=1#demo'); await d0.waitForTimeout(1500);
  const data = await d0.evaluate(() => ({ leads: demoApi('leads', {}), pipe: demoApi('pipeline', {}), list: demoApi('list', { type: 'seller' }), ll: demoApi('list', { type: 'landlord' }), today: demoApi('today', {}), cb: demoApi('callbacks', {}), el: demoApi('elists', {}) })); await d0.close();
  const ago = d => new Date(Date.now() - d * 864e5).toISOString(), P = { status: 'Lead', tags: [], notes: [], follow_up: '2030-01-01', updated_at: ago(1), created_at: ago(90), lead_type: 'Potential Vendor' };
  const calls = [{ id: 1, at: ago(60), outcome: 'lead', notes: 'Anna said she might sell' }], late = { id: 2, at: ago(2), outcome: 'no_answer', notes: 'Rang Bella' };
  const sale = { property_id: 901, stage: 'sold', lead_id: 71, lead_name: 'Anna Old', street_address: '9 Test St', suburb: 'Thirroul', sold_at: ago(20), sold_on: ago(20).slice(0, 10), sold_price: 1450000, appraised_on: ago(50).slice(0, 10), appr_low: 1400000, appr_high: 1400000, listed_at: ago(40), updated_at: ago(20) };
  const list = { property_id: 903, stage: 'listed', lead_id: 73, lead_name: 'Cal Seller', lead_phone: '0491570006', street_address: '4 Sale Ave', suburb: 'Bulli', listed_at: ago(9), updated_at: ago(9) };
  const L = { id: 555, ext_id: '9', address: '4 Sale Ave', suburb: 'Bulli', price_text: '$1,200,000', price_min: 1200000, price_max: 1200000, beds: 3, baths: 2, cars: 1, ptype: 'House', status: 'for_sale', url: 'https://example.com/x', property_id: 903, first_seen: ago(9), last_seen: ago(0), src: {} };
  data.leads = { closed: 1, listings: [L], more: [{ ...P, id: 71, name: 'Anna Old', phone: '0491570001', status: 'Sold', address: '5 New Rd', suburb: 'Bulli', property_id: 902, notes: [{ id: 1, at: ago(19), body: 'Moved from 9 Test St, Thirroul to 5 New Rd, Bulli' }, { id: 2, at: ago(55), body: 'Anna private note' }],
      homes: [{ property_id: 901, address: '9 Test St', suburb: 'Thirroul', left_at: ago(20), why: 'sold', deal: sale, calls }] }, { ...P, id: 73, name: 'Cal Seller', phone: '0491570006', status: 'Listed', address: '4 Sale Ave', suburb: 'Bulli', property_id: 903 }],
    leads: [{ ...P, id: 72, name: 'Bella New', phone: '0491570002', address: '9 Test St', suburb: 'Thirroul', property_id: 901, notes: [{ id: 3, at: ago(3), body: 'Bella own note' }] },
      { ...P, id: 74, name: 'Dee Buyer', phone: '0491570003', lead_type: 'Buyer', buy: { min: 1000000, max: 1500000, beds: 3, suburbs: ['Bulli'] } }] };
  data.pipe = { rows: [sale, list] };
  const HOMES = { 901: { property_id: 901, street_address: '9 Test St', suburb: 'Thirroul', owner_name: 'Bella New', phone: '0491570002', bedrooms: 3, history: [late, ...calls], sales: [{ d: ago(20).slice(0, 10), price: 1450000 }, { d: '2010-05-01', price: 500000 }], prev: [{ lead_id: 71, name: 'Anna Old', owner: true, left_at: ago(20) }] },
    902: { property_id: 902, street_address: '5 New Rd', suburb: 'Bulli', bedrooms: 4, history: [], sales: [{ d: '2015-01-01', price: 700000 }] }, 903: { property_id: 903, street_address: '4 Sale Ave', suburb: 'Bulli', bedrooms: 3, history: [], sales: [] } };
  const reply0 = (a, j) => a === 'leads' ? data.leads : a === 'pipeline' ? data.pipe : a === 'list' ? (j.type === 'landlord' ? data.ll : data.list) : a === 'today' ? data.today : a === 'callbacks' ? data.cb : a === 'elists' ? data.el : a === 'outcome' ? { id: 777 } : a === 'live' ? { topic: 't', key: 'k' } : { ok: true, id: 555, trash_id: 9, rows: [] };
  const reply = (a, j) => a === 'home' ? { row: HOMES[j.id] || null } : reply0(a, j);
  const say = (ok, t) => { if (!ok) bad++; console.log((ok ? '  ok   ' : '  FAIL ') + t); };
  for (const [name, vp] of [['computer', { width: 1200, height: 675 }], ['phone', { width: 390, height: 844 }]]) { console.log(name); const phone = name === 'phone', c = await b.newContext({ viewport: vp, hasTouch: phone, isMobile: phone }), look = 'new', c0 = { tab: 'leads' }, sent = [], errs = [];
    await c.addInitScript(([l, v]) => { localStorage.setItem('dp_token', 't'); localStorage.setItem('dp_look2', l); if (!sessionStorage.v) { localStorage.setItem('dp_view', v); sessionStorage.v = 1; } localStorage.setItem('dp_live', '{"topic":"t","key":"k"}'); }, [look, c0.view || 'call']);
    await c.routeWebSocket(/realtime/, () => {}); 
    await c.route(SB, r => { let j = {}; try { j = JSON.parse(r.request().postData() || '{}'); } catch {} if (j.action && !READS.test(j.action)) { const { op, t_shown, t_dial, t_back, ms, ...rest } = j; sent.push(rest); } r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(reply(j.action, j)) }); });
    await c.route(/^https?:\/\/(?!localhost)(?!hywtghpfhhvbygunokca)/, r => r.abort());
    const p = await c.newPage(); p.setDefaultTimeout(5000); p.on('pageerror', e => errs.push(e.message));
    const open = async (id, back) => { await p.evaluate(d => dispatchEvent(new CustomEvent('v2lead', { detail: d })), id); await p.waitForTimeout(900); }, text = async () => (await p.locator('.n-page, .n-pp').first().innerText()).replace(/\s+/g, ' ');
    const hist = async () => { return (await p.locator('.n-hist').first().innerText()).replace(/\s+/g, ' '); };
    try { await p.goto('http://localhost:8765/v2/index.html?tab=leads'); await p.waitForTimeout(2500);
      await open(71); let h = await hist();
      say(/Moved .{3,12} From 9 Test St/.test(h) && h.includes('Anna private note'), 'Anna keeps her notes and shows where she moved from');
      say(/Sold for \$1[.,]45/.test(h) && /Appraised at/.test(h) && h.includes('9 Test St, Thirroul'), 'Anna keeps her appraisal and sale, with the old address on them');
      say(h.includes('Anna said she might sell') && !h.includes('Rang Bella'), "Anna has her own calls and none of Bella's");
      if (process.env.OUT) await p.screenshot({ path: `${process.env.OUT}/${name}-anna.png` });
      await open(72); h = await hist();
      say(h.includes('Bella own note') && !h.includes('Anna private note'), "Bella has her own notes, not Anna's");
      say(!/Appraised at/.test(h), "Anna's appraisal is not shown as Bella's");
      say(/Previous owner, Anna Old/.test(h) && (h.match(/Previous owner/g) || []).length === 1, 'the call before she bought says Previous owner, Anna Old, and hers does not');
      say(/2010/.test(h), "the house keeps its own sales");
      if (process.env.OUT) await p.screenshot({ path: `${process.env.OUT}/${name}-bella.png` });
      const details = async () => { if (phone) { await p.locator('[role=tab]:has-text("Details")').click(); await p.waitForTimeout(500); } };
      const title = async () => (await p.locator('.n-nm:visible, h1:visible').first().innerText()).trim();
      await open(73); await details(); await p.locator('.n-info button:has-text("In Stock"), .n-pv button:has-text("In Stock"), button:has-text("4 Sale Ave"):visible').last().click(); await p.waitForTimeout(800);
      say(/4 Sale Ave/.test(await p.locator('main, body').first().innerText()) && await p.locator('button:has-text("Owner"):visible, .n-fx :text("Owner"):visible').count() > 0, "a seller's page opens their home in Stock, which shows its owner");
      if (process.env.OUT) await p.screenshot({ path: `${process.env.OUT}/${name}-home.png` });
      await p.locator('button:has-text("Cal Seller"):visible').last().click(); await p.waitForTimeout(900); say(/Cal Seller/.test(await text()), 'the owner on a home opens the seller');
      await open(74); await details(); await p.locator('button:has-text("Matches"):visible').last().click(); await p.waitForTimeout(500); await p.locator('[role=dialog] button:has-text("4 Sale Ave"), .n-pop button').first().click(); await p.waitForTimeout(400);
      if (process.env.OUT) await p.screenshot({ path: `${process.env.OUT}/${name}-match.png` });
      say(await p.locator('.n-ha a:text-is("Website")').count() === 1, "Dignam's page is still one press away"); await p.locator('.n-ha button:text-is("Open")').click(); await p.waitForTimeout(800);
      say(await p.locator('text=Cal Seller').count() > 0, 'a matching home opens in Stock');
      if (phone) await p.goBack(); else await p.keyboard.press('Escape'); await p.waitForTimeout(900); say(/Dee Buyer/.test(await p.locator('body').innerText()), 'Back returns to the person');
    } catch (e) { say(false, 'STEP ' + e.message.split('\n').slice(0, 3).join(' ')); if (process.env.OUT) await p.screenshot({ path: `${process.env.OUT}/${name}-fail.png` }); }
    say(!errs.length, 'no errors ' + errs.slice(0, 2).join(' | ')); await c.close(); }
  await b.close(); console.log(bad ? bad + ' failed' : 'All passed'); process.exit(bad ? 1 : 0); })();
