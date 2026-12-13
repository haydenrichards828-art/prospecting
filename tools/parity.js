// Parity list (13 Dec, Hayden: "how can we guarantee that you don't miss anything"). The rebuild must do everything the
// current app does, so this reads the current app (js/*.js and index.html) for every request it can send to the server,
// and the new version (app/src) for every request it sends, and checks them against docs/rebuild/parity.json:
//   v2       the new version does it (the check fails if app/src never sends it)
//   current  still done in the current app for now (with the screen it belongs to)
//   dropped  not carried over: only with Hayden's yes ("ok": "Hayden, date")
//   todo     not started
// It fails if the current app sends something the list doesn't mention, so a feature can't be left out by accident.
//   node tools/parity.js            check, and print what's left per screen
//   node tools/parity.js --add      add anything new to the list as todo (then sort it into a screen)
const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..');
const read = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? read(path.join(d, e.name)) : [path.join(d, e.name)]);
// what the server answers: every case "x" and every action === "x" in the edge functions
const server = new Set(read(path.join(root, 'supabase/functions')).filter(f => f.endsWith('.ts')).flatMap(f => {
  const t = fs.readFileSync(f, 'utf8'); return [...t.matchAll(/case "([a-z_0-9]+)"/g), ...t.matchAll(/(?:action|a) === "([a-z_0-9]+)"/g)].map(m => m[1]); }));
// what the current app sends
const old = {};
for (const f of [...fs.readdirSync(path.join(root, 'js')).filter(f => f.endsWith('.js')).map(f => 'js/' + f), 'index.html']) {
  const t = fs.readFileSync(path.join(root, f), 'utf8');
  // only the functions that call the server (api, api2, ib15, noteApi73, int76, the local call helpers, the delete bin), and
  // requests built by hand ({ action: 'x' }); a ternary like call(on ? 'on' : 'off') counts both
  const rx = /\b(?:api|api2|ib15|noteApi73|int76|call|bin|orig|o)\(\s*(?:[^,()'"`]{0,30}\?\s*)?['"`]([a-z][a-z_0-9]+)['"`](?:\s*:\s*['"`]([a-z][a-z_0-9]+)['"`])?|action:\s*['"`]([a-z][a-z_0-9]+)['"`]/g;
  for (const m of t.matchAll(rx)) for (const a of [m[1], m[2], m[3]]) if (a && server.has(a)) (old[a] = old[a] || new Set()).add(f); }
// what the new version sends
// only what it really sends: send('x', ...) or ib('x', ...) (the inbox function), change(id, 'x', ...), and the leads read (fetch with action: 'leads')
const v2 = new Set(read(path.join(root, 'app/src')).filter(f => /\.tsx?$/.test(f)).flatMap(f => [...fs.readFileSync(f, 'utf8').matchAll(/\b(?:send|ib|intDo|intCall)\(\s*['"]([a-z_0-9]+)['"]|\bchange\(\s*[^,]+,\s*['"]([a-z_0-9]+)['"]|action:\s*['"]([a-z_0-9]+)['"]/g)].map(m => m[1] || m[2] || m[3]).filter(a => server.has(a))));
const LIST = path.join(root, 'docs/rebuild/parity.json');
const list = fs.existsSync(LIST) ? JSON.parse(fs.readFileSync(LIST, 'utf8')) : {};
if (process.argv.includes('--add')) { for (const a of Object.keys(old).sort()) if (!list[a]) list[a] = { status: v2.has(a) ? 'v2' : 'todo', screen: '?', from: [...old[a]].join(', ') };
  fs.writeFileSync(LIST, JSON.stringify(Object.fromEntries(Object.entries(list).sort()), null, 1) + '\n'); }
let bad = 0; const say = m => { bad++; console.log('   X ' + m); };
for (const a of Object.keys(old)) if (!list[a]) say(`${a}: the current app sends it (${[...old[a]].join(', ')}) but parity.json doesn't list it`);
for (const [a, x] of Object.entries(list)) {
  if (x.status === 'v2' && !v2.has(a)) say(`${a}: marked v2 but the new version never sends it`);
  if (x.status === 'dropped' && !x.ok) say(`${a}: dropped without Hayden's yes`);
  if (!['v2', 'current', 'dropped', 'todo'].includes(x.status)) say(`${a}: unknown status ${x.status}`); }
const by = {}; for (const [a, x] of Object.entries(list)) (by[x.screen] = by[x.screen] || { v2: 0, current: 0, todo: 0, dropped: 0, left: [] }), by[x.screen][x.status]++, x.status !== 'v2' && x.status !== 'dropped' && by[x.screen].left.push(a);
const n = Object.values(list).filter(x => x.status === 'v2').length;
console.log(`   ${n} of ${Object.keys(list).length} server requests done in the new version`);
for (const [s, c] of Object.entries(by).sort()) console.log(`   ${s.padEnd(14)} ${c.v2} done, ${c.left.length} left${c.left.length ? ': ' + c.left.join(' ') : ''}`);
console.log(bad ? `   ${bad} parity problem${bad > 1 ? 's' : ''}` : '   the list covers everything the current app sends'); process.exit(bad ? 1 : 0);
