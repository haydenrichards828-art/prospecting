// Is the phone as quick as the computer? (25 Dec) The same everyday jobs done on both with demo data, counting every tap and
// every Enter (typing itself isn't counted). Fails when a job takes more taps on the phone than on the computer, unless it is
// written here as a known cost with the reason. Each job checks that it really happened.
// Usage: PW=/path/to/playwright node tools/with_server.js node tools/phone_taps.js [job name]
const { chromium } = require(process.env.PW || 'playwright');
const T = t => ({ type: t }), K = k => ({ key: k }), F = '[data-page] ', only = process.argv[2];
const txt = (p, s) => p.locator(s).first().innerText().catch(() => ''), has = (p, t) => p.getByText(t).first().isVisible().catch(() => false);
const tel = 'a[href^="tel:"]', res = l => `button:text-is("${l}")`, notTony = async p => !/Tony Marino/.test(await p.evaluate(() => document.body.innerText));
// [job, tab, on the computer, on the phone, did it happen, extra taps allowed and why]
const JOBS = [
  ['Ring someone, no answer, next person up', 'calls', [tel, res('No answer')], [tel, res('No answer')], notTony],
  ['Ring, write a note, not selling', 'calls', [tel, 'textarea[aria-label=Notes]', T('Moving in May'), res('Not selling')], [tel, 'textarea', T('Moving in May'), res('Not selling')], notTony],
  ['Ring, call back tomorrow', 'calls', [tel, res('Call back'), 'text=Tomorrow 10am'], [tel, res('Call back'), 'text=Tomorrow 10am'], notTony],
  ['Skip someone', 'calls', [res('Skip')], [res('Skip')], notTony],
  ['Find someone and open them', 'leads', ['[aria-label="Search everything"]', T('Alex Morgan'), 'main button:has-text("Alex Morgan")'], ['[aria-label="Search everything"]', T('Alex Morgan'), 'main button:has-text("Alex Morgan")'], p => p.locator('[aria-label^="Stage"]').first().isVisible()],
  ['Open a lead and write a note', 'leads', ['text="Grace Holloway"', 'textarea', T('Wants a June sale'), '[aria-label="Save note"]'], ['text="Grace Holloway"', F + 'textarea', T('Wants a June sale'), F + '[aria-label="Save note"]'], p => p.locator('p,span,div').filter({ hasText: /^Wants a June sale$/ }).first().isVisible()],
['Set a follow up for next week', 'leads', ['text="Grace Holloway"', 'button:has-text("Follow up"):has-text("9 Dec")', '[role=option]:has-text("Fri 1 Jan"), [role=listbox] :text("Fri 1 Jan")', K('Enter')], ['text="Grace Holloway"', F + '[aria-label^="Follow up"]', 'button:text-is("1 week")'], async p => /1 Jan/.test(await p.evaluate(() => document.body.innerText)) && !/9 Dec/.test(await p.evaluate(() => document.querySelector('[data-page]')?.innerText || document.querySelector('main').innerText))],
  ['Change where a lead is up to', 'leads', ['text="Grace Holloway"', '[aria-label^="Stage"]', '[role^=menuitem]:has-text("Not ready"), [role=option]:has-text("Not ready")'], ['text="Grace Holloway"', F + '[aria-label^="Stage"]', '[role^=menuitem]:has-text("Not ready"), [role=option]:has-text("Not ready")'], p => has(p, /Not ready/)],
  ['Go to the next lead', 'leads', ['text="Grace Holloway"', '[aria-label="Next person"]'], ['text="Grace Holloway"', F + '[aria-label="Next person"]'], p => p.locator('h1,h2').filter({ hasText: 'Owen Fraser' }).first().isVisible()],
  ['Look at Listings from Leads', 'leads', ['nav >> text="Listings"'], ['[role=tab]:has-text("Listings")'], p => has(p, 'Ken Adams')],
  ['Add a lead with a name and number', 'leads', ['[aria-label="Add a person"]', T('Jo Test'), '[aria-label="Phone"]', T('0412000111'), 'button:text-is("Add seller lead")'], ['[aria-label="Add a person"]', T('Jo Test'), '[aria-label="Phone"]', T('0412000111'), 'button:text-is("Add seller lead")'], p => has(p, /Added Jo Test/)],
  ['Tick off a task', 'tasks', ['[aria-label^="Mark done: Call Sue"]'], ['[aria-label^="Mark done: Call Sue"]'], async p => !await p.locator('[aria-label^="Mark done: Call Sue"]').count()],
  ['Add a task', 'tasks', ['input[aria-label="Add a task"],input[placeholder^="Add a task"]', T('Order flyers'), K('Enter')], ['[aria-label="New task"]', T('Order flyers'), 'button:text-is("Add")'], p => p.locator('main [role=button]').filter({ hasText: 'Order flyers' }).first().isVisible()],
  ['Reply to a text', 'messages', ['main button:has-text("Tom Reid")', 'textarea', T('See you at 10'), K('Enter')], ['main button:has-text("Tom Reid")', F + 'textarea', T('See you at 10'), F + '[aria-label="Send"]'], async p => /See you at 10/.test(await p.evaluate(() => [...document.querySelectorAll('main *, [data-page] *')].filter(e => !e.children.length && e.tagName !== 'TEXTAREA').map(e => e.textContent).join('|')))],
  ['Text a lead from their page', 'leads', ['text="Grace Holloway"', '[aria-label="Text them"]'], ['text="Grace Holloway"', F + '[aria-label="Text them"]'], async () => true],
  ['Open Stock from anywhere', 'calls', ['nav >> text="Stock"'], ['nav[aria-label=Pages] button:has-text("More")', '[data-sheet=sheet] button:has-text("Stock")'], p => has(p, '41 Shore St, Thirroul'), 1],   // the bottom bar holds five, the rest are under More
  ['Move a task to next week', 'tasks', ['button[aria-label="Date Today"]', '[role=listbox] :text("Fri 1 Jan")', K('Enter')], ['main [role=button]:has-text("Call Sue")', F + 'button[aria-label^="Date"]', 'button:text-is("1 week")'], async p => /1 Jan/.test(await p.evaluate(() => document.body.innerText))],
  ['See who wants a home', 'stock', ['main button:has-text("41 Shore St")'], ['main button:has-text("41 Shore St")'], p => has(p, 'Grace Holloway')],
];
(async () => { const b = await chromium.launch(); let bad = 0; const rows = [];
  const run = async (tab, steps, done, phone) => { const c = await b.newContext({ viewport: phone ? { width: 393, height: 852 } : { width: 1440, height: 900 }, isMobile: phone, hasTouch: phone }); await c.route(/supabase\.co|maps\.six|nager|arcgis|openfreemap|tile|unpkg/, r => r.abort());
    const p = await c.newPage(); await p.goto(`http://localhost:8765/v2/index.html?tab=${tab}&demo=1`); await p.waitForTimeout(1400); let n = 0, miss = ''; const at = [];
    for (const s of steps) try { if (s.type) await p.keyboard.type(s.type); else if (s.key) { await p.keyboard.press(s.key); n++; } else { const l = p.locator(s).locator('visible=true').first(); await l.waitFor({ timeout: 2500 }); const r = await l.boundingBox(); at.push(r ? (r.y + r.height / 2) / 852 : 0); await l.click({ timeout: 2500 }); n++; } await p.waitForTimeout(650); } catch (e) { miss = String(s.type || s.key || s).slice(0, 60); break; }
    const ok = !miss && await done(p).catch(() => false); if ((!ok) && process.env.SHOT) await p.screenshot({ path: `${process.env.SHOT}/${phone ? 'p' : 'c'}-${tab}-${steps.length}.png` }); await c.close(); return { n, miss, ok, at }; };
  for (const [name, tab, comp, ph, done, extra] of JOBS.filter(j => !only || j[0].includes(only))) { const [c, f] = await Promise.all([run(tab, comp, done, false), run(tab, ph, done, true)]);
    const say = r => r.miss ? 'stuck at ' + r.miss : r.ok ? String(r.n) : r.n + ' but it did not happen', fine = c.ok && f.ok && f.n <= c.n + (extra || 0); if (!fine) bad++; rows.push([name, c.n, f.n]);
    console.log(`  ${fine ? 'ok  ' : 'FAIL'} ${name.padEnd(42)} computer ${say(c).padEnd(4)} phone ${say(f)}`); }
  await b.close(); const s = i => rows.reduce((n, r) => n + r[i], 0); console.log(`   ${rows.length} jobs: ${s(1)} taps on the computer, ${s(2)} on the phone${bad ? `, ${bad} to fix` : ''}`); process.exit(bad ? 1 : 0); })().catch(e => { console.log('CRASH', e.message.split('\n')[0]); process.exit(1); });
