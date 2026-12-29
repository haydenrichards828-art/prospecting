// The small pictures of each screen on Report a problem (29 Dec), taken from the demo without the side menu.
// Run after a screen changes a lot:  node tools/with_server.js node tools/where_pics.js   Writes media/where/*.webp
const { chromium } = require(process.env.PW || 'playwright'), fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const OUT = path.join(__dirname, '..', 'media', 'where');
const S = [['calls', 'calls'], ['pipeline', 'board'], ['leads', 'leads'], ['appraisals', 'appraisal'], ['listings', 'listed'], ['stock', 'stock'], ['drops', 'drops'], ['tasks', 'tasks'], ['stats', 'stats'], ['settings', 'settings']];
(async () => { const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1100, height: 560 }, deviceScaleFactor: 1 }); fs.mkdirSync(OUT, { recursive: true });
  await p.route(/^https?:\/\/(?!localhost)/, r => r.abort());
  for (const [n, t] of S) { await p.goto(`http://localhost:8765/v2/index.html?demo=1&look=new&tab=${t}`); await p.waitForTimeout(2200);
    const x = await p.evaluate(() => Math.round(document.querySelector('main').getBoundingClientRect().left)), f = path.join(OUT, n + '.png');
    await p.screenshot({ path: f, clip: { x, y: 4, width: 1100 - x - 4, height: Math.round((1100 - x - 4) / 2) } });
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', f, '-vf', 'scale=640:-2:flags=lanczos', '-quality', '82', f.replace('.png', '.webp')]); fs.unlinkSync(f); }
  await b.close(); })();
