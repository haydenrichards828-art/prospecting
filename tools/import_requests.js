// Import a file sends exactly what the current app sends (13 Dec, the Linear rebuild): a CSV, two files at once, a file
// picked as probate notices, and a CRM contact report saved as text (with a Do Not Call contact kept off). Both apps on
// one fake server; op aside. Test files are made in /tmp/imp.
//   PW=... node tools/with_server.js node tools/import_requests.js
const { chromium } = require(process.env.PW || 'playwright');
const fs = require('fs');
const SB = /hywtghpfhhvbygunokca\.supabase\.co/;
const D = '/tmp/imp'; fs.mkdirSync(D, { recursive: true });
fs.writeFileSync(D + '/a.csv', 'Address,Owner,Mobile,Bedrooms,Last Sale Date,Sale Price\n"12 Ocean St, Thirroul NSW 2515",Jane Smith,0412 345 678,3,12/03/2009,"$650,000"\n"3/40 Park Rd, Bulli NSW 2516",Bob Lee,0400 111 222,2,1 Feb 2015,480000\n');
fs.writeFileSync(D + '/b.csv', 'Street Number,Street Name,Suburb,Owner Name,Phone\n7,Moore St,Austinmer,Ann Ray,0411 222 333\n9,Moore St,Austinmer,Tim Ray,\n');
fs.writeFileSync(D + '/crm.txt', 'Jane Smith Status: Active [Address]: 12 Ocean Street, Thirroul, NSW 2515 [M]: 0412 345 678 Contact Classes: Owner Last Modified: 1 Dec 2026\nBob Lee Status: Active [Address]: 5 Park Road, Bulli, NSW 2516 [M]: 0400 999 888 Do Not Call Contact Classes: Owner Last Modified: 2 Dec 2026\n');
(async () => { const b = await chromium.launch(); let bad = 0;
  async function run(app, kind, files) {
    const c = await b.newContext({ viewport: { width: 1440, height: 900 } });
    await c.addInitScript(() => { localStorage.setItem('dp_token', 't'); localStorage.setItem('dp_live', '{"topic":"t","key":"k"}'); });
    await c.routeWebSocket(/realtime/, () => {});
    const sent = [];
    await c.route(SB, r => { let j = {}; try { j = JSON.parse(r.request().postData() || '{}'); } catch {} if (j.action === 'import') { const { op, ...rest } = j; sent.push(rest); }
      r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(j.action === 'import' ? { imported: (j.rows || []).length } : j.action === 'leads' ? { leads: [], listings: [], more: [] } : { ok: true, rows: [] }) }); });
    await c.route(/^https?:\/\/(?!localhost)(?!hywtghpfhhvbygunokca)/, r => r.abort());
    const p = await c.newPage(), old = app === 'old';
    await p.goto(old ? 'http://localhost:8765/index.html?old=1' : 'http://localhost:8765/v2/index.html?tab=settings'); await p.waitForTimeout(2500);
    if (old) { await p.evaluate(() => { go('settings'); }); await p.waitForTimeout(600); await p.evaluate(() => setImport()); } else await p.click('button:has-text("Import a file")');
    await p.waitForTimeout(500);
    if (kind) await p.selectOption(old ? '#ik' : 'select[aria-label="What is it?"]', kind);
    await p.setInputFiles(old ? '#if' : 'input[aria-label=Files]', files.map(f => D + '/' + f)); await p.waitForTimeout(1200);
    await p.click(old ? '#sheet .wide2b' : '[role=dialog] button:text-is("Import")'); await p.waitForTimeout(1500);
    await c.close(); return sent; }
  const CASES = [['a CSV', null, ['a.csv']], ['two files at once', null, ['a.csv', 'b.csv']], ['probate notices', 'probate', ['b.csv']], ['a CRM report saved as text', null, ['crm.txt']]];
  for (const [name, kind, files] of CASES) {
    const [o, n] = await Promise.all([run('old', kind, files).catch(e => ['ERR ' + e.message.split('\n')[0]]), run('v2', kind, files).catch(e => ['ERR ' + e.message.split('\n')[0]])]);
    const same = JSON.stringify(o) === JSON.stringify(n) && o.length > 0;
    console.log(`  ${same ? 'ok  ' : 'FAIL'} ${name}: ${o.length ? o.map(x => (x.kind || '') + ' ' + ((x.rows || []).length) + ' rows').join(', ') : 'nothing sent'}`);
    if (!same) { bad++; console.log('       current: ' + JSON.stringify(o).slice(0, 900) + '\n       new:     ' + JSON.stringify(n).slice(0, 900)); } }
  await b.close(); console.log(bad ? `   ${bad} import case(s) differ` : '   every import sends the same as the current app'); process.exit(bad ? 1 : 0); })();
