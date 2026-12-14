// Never leave an issue hanging (14 Dec, Hayden: "the linear work has completely stopped").
// Runs after every agent job. If the agent ended without reporting back on the issue, this posts its last words,
// and for a lane job still sitting In Progress it tries once more (back to Todo, which starts a fresh agent);
// a second silent end moves it to Backlog with the reason, so nothing sits In Progress with nobody on it.
import fs from 'node:fs';
const KEY = process.env.LINEAR_API_KEY, ISSUE = process.env.ISSUE, LANE = process.env.LANE, START = Date.parse(process.env.STARTED || '') || Date.now() - 50 * 60e3;
const gql = async (query, variables = {}) => { const r = await fetch('https://api.linear.app/graphql', { method: 'POST', headers: { Authorization: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ query, variables }) }); const j = await r.json(); if (j.errors) throw new Error(JSON.stringify(j.errors)); return j.data; };
let last = '';
try { const out = JSON.parse(fs.readFileSync('/home/runner/work/_temp/claude-execution-output.json', 'utf8')); const res = out.filter(x => x.type === 'result').pop(); last = String(res?.result || '').trim(); } catch { /* no output */ }
console.log('Agent last words:', last.slice(0, 2000) || '(none)');
const d = await gql(`query($id:String!){ issue(id:$id){ id state{ name } team{ states{ nodes{ id name } } } comments(last:20){ nodes{ body createdAt } } } }`, { id: ISSUE });
const is = d.issue, mine = is.comments.nodes.filter(c => Date.parse(c.createdAt) >= START && c.body.startsWith('🤖') && !/lane started$/.test(c.body.trim()));
if (mine.length) { console.log('The agent reported back; nothing to do.'); process.exit(0); }
const said = last ? `Its last words: ${last.slice(0, 1200)}` : 'It gave no reason.';
const comment = b => gql(`mutation($id:String!,$b:String!){ commentCreate(input:{ issueId:$id, body:$b }){ success } }`, { id: is.id, b });
const move = name => { const s = is.team.states.nodes.find(x => x.name === name); return s && gql(`mutation($id:String!,$s:String!){ issueUpdate(id:$id, input:{ stateId:$s }){ success } }`, { id: is.id, s: s.id }); };
if (LANE === 'lane-followup' || is.state.name !== 'In Progress') { await comment(`🤖 The agent finished without reporting back. ${said}`); process.exit(0); }
const tried = is.comments.nodes.some(c => c.body.startsWith('🤖 The agent stopped without reporting back'));
if (!tried) { await comment(`🤖 The agent stopped without reporting back, so a fresh one is starting. ${said}`); await move('Todo'); }
else { await comment(`🤖 The agent stopped twice without reporting back. ${said}\n\nMoved to Backlog. Comment retry to try again.`); await move('Backlog'); }
