// Dead and clashing code in the js/ patch files (HAY-80, 9 Dec).
// The app is index.html plus numbered files that each patch the ones before. Three things go wrong quietly:
//   1. two files share a number (load order then depends on the name, and a new file can land between them)
//   2. two scripts declare the same global name (the later one silently replaces the earlier)
//   3. a later file sets window.f to a brand new function that never calls the old one, so every earlier
//      version of f is dead code that still looks live (people edit it and nothing changes)
// Known cases that are still needed (the old one is kept under another name, or only part is replaced) are in
// tools/dead_code.ok as "name file". Anything new fails the check: delete the old version, or add it to the ok list.
// Usage: PW=/path/to/playwright node tools/dead_code.js   (uses the parser that ships with Playwright)
const fs = require('fs'), path = require('path');
const pw = path.dirname(require.resolve(process.env.PW || 'playwright'));
const { babelParse, traverse } = require(path.join(pw, 'lib/transform/babelBundle.js'));
const root = path.join(__dirname, '..'); process.chdir(root);
const html = fs.readFileSync('index.html', 'utf8');
let bad = 0;

// 1. file numbers
const files = fs.readdirSync('js').filter(f => f.endsWith('.js')), nums = {};
for (const f of files) (nums[f.split('-')[0]] = nums[f.split('-')[0]] || []).push(f);
for (const [n, fs2] of Object.entries(nums)) if (fs2.length > 1){ console.log(`X two files numbered ${n}: ${fs2.join(', ')}`); bad++; }
const loaded = [...html.matchAll(/<script src="(js\/[^"?]+)/g)].map(m => m[1]);
for (const f of files) if (!loaded.includes('js/' + f)){ console.log(`X js/${f} is never loaded by index.html`); bad++; }
const order = loaded.map(f => f.slice(3));
if (order.join() !== [...order].sort().join()){ console.log('X index.html does not load js/ in number order'); bad++; }

// scripts in the order the browser runs them
const scripts = []; const re = /<script(?:\s+src="([^"]+)")?[^>]*>([\s\S]*?)<\/script>/g; let m;
while ((m = re.exec(html))){
  if (m[1]){ if (m[1].startsWith('js/')){ const f = m[1].split('?')[0]; scripts.push([f, fs.readFileSync(f, 'utf8')]); } }
  else scripts.push([`index.html@${html.slice(0, m.index).split('\n').length}`, m[2]]); }

// 2 and 3
const decl = {}, defs = {};
for (const [f, src] of scripts){
  let ast; try { ast = babelParse(src, 'x.js', false); } catch (e){ console.log(`X ${f} does not parse: ${e.message}`); bad++; continue; }
  const where = n => f.startsWith('index.html@') ? `index.html:${+f.split('@')[1] + n.loc.start.line - 1}` : `${f}:${n.loc.start.line}`;
  for (const n of ast.program.body){
    const names = n.type === 'FunctionDeclaration' || n.type === 'ClassDeclaration' ? [n.id.name]
      : n.type === 'VariableDeclaration' ? n.declarations.filter(d => d.id.type === 'Identifier').map(d => d.id.name) : [];
    for (const x of names){ (decl[x] = decl[x] || []).push(where(n)); if (n.type === 'FunctionDeclaration') (defs[x] = defs[x] || []).push({ at: where(n), file: f.split('@')[0], full: true }); } }
  traverse(ast, { AssignmentExpression(p){ const l = p.node.left;
    if (l.type !== 'MemberExpression' || l.computed || l.object.name !== 'window' || !l.property.name) return;
    const x = l.property.name; let uses = false;
    p.get('right').traverse({ Identifier(q){ if (q.node.name === x) uses = true; } });
    if (p.node.right.type === 'Identifier' && p.node.right.name === x) uses = true;
    (defs[x] = defs[x] || []).push({ at: where(p.node), file: f.split('@')[0], full: !uses }); } });
}
for (const [x, at] of Object.entries(decl)) if (at.length > 1){ console.log(`X global ${x} declared twice: ${at.join(', ')}`); bad++; }

const ok = new Set(fs.existsSync('tools/dead_code.ok') ? fs.readFileSync('tools/dead_code.ok', 'utf8').split('\n').map(l => l.replace(/#.*/, '').trim()).filter(Boolean) : []);
let dead = 0;
for (const [x, d] of Object.entries(defs)){
  let last = -1; d.forEach((e, i) => { if (i > 0 && e.full) last = i; });
  for (const e of d.slice(0, Math.max(0, last))){
    if (ok.has(`${x} ${e.file}`)) continue;
    console.log(`X ${x} at ${e.at} is replaced by ${d[last].at}; delete the old one, or list it in tools/dead_code.ok if the new one still calls it`); dead++; bad++; } }
console.log(bad ? `${bad} problems (${dead} dead versions)` : 'No dead or clashing code.');
process.exit(bad ? 1 : 0);
