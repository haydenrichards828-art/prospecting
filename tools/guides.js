// The guides in Support (new look): does each job for real in the demo, takes a picture before every press and notes where the
// press is. Writes media/guide/*.webp and app/src/support/guides.json. A step whose button is gone stops with FAIL, so a guide
// can never describe something that isn't there. Made up people only.
// Usage: node tools/with_server.js node tools/guides.js [guide ...]      Needs Playwright and python3 with Pillow.
const { chromium } = require(process.env.PW || 'playwright'), fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const ROOT = path.join(__dirname, '..'), TMP = '/tmp/guides', OUT = ROOT + '/media/guide'; fs.mkdirSync(TMP, { recursive: true });
const b = (name, o) => p => p.getByRole('button', { name, ...o }).first(), css = q => p => p.locator(q).first(), txt = (t, o) => p => p.getByText(t, o).first();
const more = p => p.locator('main button[aria-label="More"], button[aria-label="More"]').first(), item = t => p => p.locator('[role=menu], [role=dialog], [data-popup]').getByText(t, { exact: true }).first();
// [words, where, what to do there]   'look' points without pressing
const G = [
  ['Calls', [
    ['call', 'Make a call', 'calls', [['Press the number to ring them', css('a:has-text("0491 570"), button:has-text("0491 570")'), 'look'], ['Type what they say', css('textarea'), 'Wants to sell in autumn'], ['Press what happened. It saves and the next person comes up', p => b(/^Not selling/)(p).locator('..'), 'look']]],
    ['who', 'Choose who to call', 'calls', [['Press the list name at the top', b(/Choose a list/)], ['Pick a list, or make one with New call sheet', b(/^Suburbs/), 'look']]],
    ['back', 'Book a call back', 'calls', [['Press Call back', b(/^Call back$/)], ['Pick when. They come back up on that day', null, 'look']]],
    ['lead', 'Save someone as a lead', 'calls', [['Press Lead when they might sell', b(/^Lead$/)], ['They are saved, and the next person comes up', css('button:text-is("Undo")'), 'look'], ['Find them any time in Leads', b(/^Leads$/), 'look']]],
    ['appr', 'Book an appraisal', 'calls', [['Press Appraisal when they want a price', b(/^Appraisal$/)], ['Pick the day and time, then book it', null, 'look']]],
    ['text', 'Send a text', 'calls', [['Press the dots', more], ['Press Text them', item('Text them')], ['Pick a message, or write your own', null, 'look']]],
    ['wrong', 'Fix wrong details', 'calls', [['Press the dots', more], ['Press Something is wrong', item('Something is wrong')], ['Pick what is wrong. Each one says what happens next', null, 'look']]],
    ['stop', 'Stop calling someone', 'calls', [['Press the dots', more], ['Press Do not call. Only when they ask', item('Do not call')], ['Confirm it. The number never comes back on a list', null, 'look']]]]],
  ['Leads', [
    ['follow', 'Follow up a lead', 'leads', [['Press a person. Overdue ones are at the top', b(/^Grace Holloway/)], ['Press Follow up after you talk', b(/^Follow up$/)], ['Pick the next day', null, 'look']]],
    ['stage', 'Move someone along', 'leads', [['Press a person', b(/^Grace Holloway/)], ['Press where they are now', b(/^Stage: Lead/)], ['Pick where they are up to', null, 'look']]],
    ['share', 'Share with another agent', 'leads', [['Press a person', b(/^Grace Holloway/)], ['Press Share', b(/^Share/)], ['Pick who, and what you need', b(/^Who/), 'look'], ['Send it. A task reminds you to check on it', css('[role=dialog] button:text-is("Text")'), 'look']]]]],
  ['Stock', [['match', 'Find buyers for a home', 'stock', [['Press a home. The number shows buyers who suit it', b(/^3 Ocean Pde/)], ['Ring the people on the right', p => txt('Alex Morgan')(p).locator('xpath=ancestor::*[.//button][1]'), 'look']]]]],
  ['Card drops', [
    ['walk', 'Plan a walk', 'drops', [['Press Plan a walk', b('Plan a walk')], ['Start from a home, or press A suburb', b('A suburb', { exact: true })], ['Pick the suburb', css('.n-dl .n-dr')], ['Follow the streets in order', css('.n-dl .n-dr'), 'look']]],
    ['drop', 'Mark a street dropped', 'drops', [['Press the tick when you finish a street', css('.n-dt'), 'look'], ['Or press Mark dropped and drag along the map', b('Mark dropped'), 'look']]]]],
  ['Everywhere', [
    ['find', 'Find anyone', 'leads', [['Press search', css('.n-find:has([aria-label="Search everything"])')], ['Type a name, number or address', css('[aria-label="Search everything"]'), 'Grace'], ['Press the person', txt('Grace Holloway'), 'look']]],
    ['undo', 'Undo a mistake', 'calls', [['Pressed the wrong one?', b(/^No answer/)], ['Press Undo at the bottom within a few seconds', b(/^Undo/), 'look']]]]]];
(async () => { const only = process.argv.slice(2), br = await chromium.launch(), out = []; let bad = 0;
  const old = fs.existsSync(ROOT + '/app/src/support/guides.json') ? JSON.parse(fs.readFileSync(ROOT + '/app/src/support/guides.json')) : [];
  for (const [area, gs] of G) { const list = []; out.push([area, list]);
    for (const [id, title, tab, steps] of gs) { if (only.length && !only.includes(id)) { const o = old.flatMap(x => x[1]).find(x => x.id === id); if (o) list.push(o); continue; }
      const p = await br.newPage({ viewport: { width: 1300, height: 731 }, deviceScaleFactor: 1.5 }); p.setDefaultTimeout(4000); await p.route(/^https?:\/\/(?!localhost)/, r => r.abort());
      await p.goto('http://localhost:8765/v2/index.html?demo=1&look=new&tab=' + tab); await p.waitForTimeout(1700); const S = [];
      for (let i = 0; i < steps.length; i++) { const [words, where, act] = steps[i]; let box = null;
        try { await p.waitForTimeout(500); const el = where && where(p); if (el) { await el.waitFor({ state: 'visible' }); await p.mouse.move(2, 2); await p.waitForTimeout(150); }
          else { const d = p.locator('[role=dialog]:visible, [role=menu]:visible').last(); if (!(await d.count())) { const n = p.locator('.np:visible, [data-popup]:visible').last(); if (await n.count()) box = await n.boundingBox(); } else box = await d.boundingBox(); }   // no button named: the box that opened
          if (el) box = await el.boundingBox(); await p.screenshot({ path: `${TMP}/${id}-${i + 1}.png` });
          if (el && act !== 'look') { if (act) await el.fill(act); else await el.click(); } }
        catch (e) { bad++; console.log(`  FAIL ${id} step ${i + 1}: ${e.message.split('\n')[0]}`); break; }
        S.push([words, ...(box ? [box.x, box.y, box.width, box.height].map(Math.round) : [])]); }
      list.push({ id, t: title, s: S }); await p.close(); console.log(`  ok   ${id} ${S.length} steps`, S.map(x => x.length > 1 ? '' : 'no box').join('')); } }
  await br.close(); if (bad) { console.log(`   ${bad} guides need fixing, nothing written`); }
  execFileSync('python3', ['-c', `import glob,os
from PIL import Image
for f in glob.glob('${TMP}/*.png'): Image.open(f).convert('RGB').save('${OUT}/'+os.path.basename(f)[:-4]+'.webp',quality=82,method=6)`]);
  if (!bad) fs.writeFileSync(ROOT + '/app/src/support/guides.json', JSON.stringify(out)); process.exit(bad ? 1 : 0); })();
