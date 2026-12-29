// Tasks store: one load of templates and workflows. Every change goes to the boards function (the step rules live in
// the database) and the workflow comes back and is swapped in. The demo runs the same rules here, without a server.
import { remember } from '../undo';
import { useEffect, useState } from 'react';
import { isDemo, isNet, newOp, overlayFlows, queue, send, toast, type Raw } from '../live';
import { keep, snap } from '../sync';
import { finished, look, overdue, lateFlow, type Act, type Flow, type Step, type Tpl, type WFile } from './logic';

export const B: { tpls: Tpl[]; flows: Flow[]; loaded: boolean; error: string } = { tpls: [], flows: [], loaded: false, error: '' };
// 14 Dec, the device copy: workflows and templates are saved on every change and shown straight away next time
const subs = new Set<() => void>(), tell = () => { if (!isDemo() && B.loaded && !B.error) keep('boards', { tpls: B.tpls, flows: B.flows }); subs.forEach(f => f()); };
const fromDevice = () => { if (B.loaded || isDemo()) return; const c = snap<{ tpls: Tpl[]; flows: Flow[] }>('boards'); if (c) { B.tpls = c.tpls || []; B.flows = c.flows || []; B.loaded = true; } };
// a workflow to open, or a start to show, when the Tasks screen next appears (from a lead or deal panel)
export const PENDING: { open?: number; step?: string; start?: { address?: string; property_id?: number | null } } = {};
const now = () => new Date().toISOString(), ago = (d: number) => new Date(Date.now() - d * 864e5).toISOString();

const T = (id: number, key: string, name: string, icon: string, sort: number, steps: Step[]): Tpl => ({ id, key, name, icon, sort, steps });
const STAGES: Record<string, Record<string, string>> = {"listing": {"a": "Agreement", "b": "Preparation", "c": "Preparation", "d": "Preparation", "e": "Paperwork and copy", "f": "Paperwork and copy", "g": "Vendor approval", "h": "Launch", "i": "Marketing", "j": "Marketing"}, "appraisal": {"a": "Research", "b": "Research", "c": "Appraisal", "d": "Price opinion", "e": "Follow up"}, "photos": {"a": "Booking", "b": "Booking", "c": "Photo day", "d": "Finishing", "e": "Finishing", "f": "Upload"}, "signboard": {"a": "Order", "b": "Proof", "c": "Install", "d": "Sold"}, "openhome": {"a": "Agree the time", "b": "Getting ready", "c": "Getting ready", "d": "Getting ready", "e": "Open home", "f": "Follow up", "g": "Follow up"}};
const EXTRA: Record<string, Record<string, Partial<Step>>> = { listing: { c: { needs_date: true }, d: { checks: [{ id: 'c1', name: 'Pick the board size' }, { id: 'c2', name: 'Vendor approves the proof' }, { id: 'c3', name: 'Book the install' }] } }, photos: { c: { needs_date: true } }, openhome: { e: { needs_date: true } }, appraisal: { c: { needs_date: true } } };
const DEMO_T: Tpl[] = [
  T(5, 'listing', 'New listing to campaign live', 'star', 1, [{ id: 'a', name: 'Agency agreement signed', who: 'Agent', waits: [], needs_doc: true }, { id: 'b', name: 'Request the contract from the solicitor', who: 'Associate', waits: ['a'], due_days: 1 },
    { id: 'c', name: 'Book photos and floor plan', who: 'Associate', waits: ['a'], due_days: 2 }, { id: 'd', name: 'Order the signboard', who: 'Associate', waits: ['a'], due_days: 2 },
    { id: 'e', name: 'Contract of sale on file', who: 'Associate', waits: ['b'], needs_doc: true, note: 'NSW: the contract must be ready before the home is advertised' }, { id: 'f', name: 'Write the ad copy', who: 'Agent', waits: ['c'], due_days: 2 },
    { id: 'g', name: 'Vendor approves the ad and price', who: 'Agent', waits: ['f'], due_days: 2 }, { id: 'h', name: 'Campaign live on the portals', who: 'Associate', waits: ['e', 'g', 'd'], due_days: 1 },
    { id: 'i', name: 'Email the buyer database', who: 'Agent', waits: ['h'], due_days: 1 }, { id: 'j', name: 'Book the first open home', who: 'Agent', waits: ['h'], due_days: 2 }]),
  T(6, 'appraisal', 'Appraisal follow up', 'appr', 2, [{ id: 'a', name: 'Pull RP Data sales and owner history', who: 'Associate', waits: [], due_days: 1 }, { id: 'b', name: 'Prepare the appraisal pack', who: 'Associate', waits: [], needs_doc: true, due_days: 1 },
    { id: 'c', name: 'Appraisal', who: 'Agent', waits: ['a', 'b'] }, { id: 'd', name: 'Send the price opinion', who: 'Agent', waits: ['c'], needs_doc: true, due_days: 2 }, { id: 'e', name: 'Follow up call', who: 'Agent', waits: ['d'], due_days: 5 }]),
  T(1, 'photos', 'Photos and floor plan', 'camera', 10, [{ id: 'a', name: 'Book the photographer', who: 'Associate', waits: [], due_days: 2 }, { id: 'b', name: 'Send the vendor the styling list', who: 'Agent', waits: [], due_days: 2 },
    { id: 'c', name: 'Photo day', who: 'Agent', waits: ['a', 'b'] }, { id: 'd', name: 'Floor plan drawn', who: 'Associate', waits: ['c'], needs_doc: true, due_days: 3 },
    { id: 'e', name: 'Vendor approves the photos', who: 'Agent', waits: ['c'], due_days: 2 }, { id: 'f', name: 'Upload to the portals', who: 'Associate', waits: ['d', 'e'], due_days: 1 }]),
  T(2, 'signboard', 'Signboard', 'flag', 20, [{ id: 'a', name: 'Order the signboard', who: 'Associate', waits: [], due_days: 1 }, { id: 'b', name: 'Vendor approves the board proof', who: 'Agent', waits: ['a'], needs_doc: true, due_days: 2 },
    { id: 'c', name: 'Board installed', who: 'Associate', waits: ['b'], due_days: 5 }, { id: 'd', name: 'Sold sticker on the board', who: 'Associate', waits: ['c'] }]),
  T(3, 'openhome', 'Open home', 'house', 30, [{ id: 'a', name: 'Agree the open home time with the vendor', who: 'Agent', waits: [], due_days: 1 }, { id: 'b', name: 'List the time on the portals', who: 'Associate', waits: ['a'], due_days: 1 },
    { id: 'c', name: 'Print brochures and the sign in sheet', who: 'Associate', waits: ['a'] }, { id: 'd', name: 'Put out the A frame signs', who: 'Associate', waits: ['a'] },
    { id: 'e', name: 'Run the open home', who: 'Agent', waits: ['b', 'c', 'd'] }, { id: 'f', name: 'Follow up everyone who came', who: 'Agent', waits: ['e'], due_days: 1 }, { id: 'g', name: 'Send the vendor feedback', who: 'Agent', waits: ['e'], due_days: 1 }]),
  T(4, 'task', 'Single task', 'check', 90, [{ id: 'a', name: 'Task', who: '', waits: [] }])].map(t => ({ ...t, steps: t.steps.map(x => ({ ...x, ...(STAGES[t.key!]?.[x.id] ? { stage: STAGES[t.key!][x.id] } : {}), ...(EXTRA[t.key!]?.[x.id] || {}) })) }));

// the demo plays the database's rules (wf_fix, wf_step) so it behaves like the real thing
function fix(steps: Step[]): Step[] { return steps.map(s => { const open = (s.waits || []).every(w => { const x = steps.find(y => y.id === w); return !x || finished(x); });
  if (!finished(s) && open && !s.ready_at) return { ...s, ready_at: now() }; if (!finished(s) && !open) { const { ready_at: _r, ...r } = s; void _r; return r; } return s; }); }
function demoSave(f: Flow, steps: Step[], act: Act[] = []): Flow { const st = fix(steps), all = st.length > 0 && st.every(finished);
  return { ...f, steps: st, status: f.status === 'archived' ? 'archived' : all ? 'done' : 'running', done_at: all ? (f.done_at || now()) : null, activity: [...(f.activity || []), ...act].slice(-300) }; }
const demoFlows = (): Flow[] => {
  const mk = (id: number, t: Tpl, address: string, days: number, done: string[], extra: Record<string, Partial<Step>> = {}): Flow => {
    const steps = t.steps.map(s => ({ ...s, ...(done.includes(s.id) ? { state: 'done', done_at: ago(days - 1) } : {}), ...(extra[s.id] || {}) }));
    return demoSave({ id, name: t.name, icon: t.icon, address, steps: [], status: 'running', started_at: ago(days), activity: [{ at: ago(days), what: 'started' }], files: [] }, steps,
      done.map(d => ({ at: ago(days - 1), what: 'done', step: t.steps.find(s => s.id === d)!.name }))); };
  const day = (n: number) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
  const l = mk(11, DEMO_T[0], '1 Example St, Thirroul', 4, ['a', 'c'], { a: { files: [{ path: '11/a/agreement.pdf', name: 'Agency agreement.pdf', type: 'application/pdf', size: 312e3, at: ago(3) }] }, b: { ready_at: ago(4) }, c: { date: day(-2), files: [{ path: '11/c/quote.pdf', name: 'Photographer quote.pdf', type: 'application/pdf', size: 184e3, at: ago(4) }, { path: '11/c/styling.docx', name: 'Styling list for the vendor.docx', size: 41e3, at: ago(4) },
    { path: '11/c/front.jpg', name: 'Front of house.jpg', type: 'image/jpeg', size: 2.4e6, at: ago(3) }, { path: '11/c/plan.pdf', name: 'Floor plan draft 2.pdf', type: 'application/pdf', size: 1.1e6, at: ago(3) }, { path: '11/c/invoice.xlsx', name: 'Photo invoice.xlsx', size: 22e3, at: ago(2) }] }, d: { state: 'doing', checks: [{ id: 'c1', name: 'Pick the board size', done: true }, { id: 'c2', name: 'Vendor approves the proof' }, { id: 'c3', name: 'Book the install' }] }, f: { state: 'doing' } });
  const o = mk(12, DEMO_T[4], '7 Sample Rd, Austinmer', 2, ['a'], { d: { state: 'stuck', reason: 'A frames are at the other office' }, b: { who: 'Priya' }, e: { date: day(3) } });
  const s = mk(13, DEMO_T[3], '3 Demo Pl, Bulli', 1, []);
  const a = mk(14, DEMO_T[1], '22 Sample Rd, Woonona', 3, ['a'], { b: { ready_at: ago(3) }, c: { date: day(4) } });
  const d = mk(15, DEMO_T[5], '2/5 Demo Ave, Woonona', 5, []); const dd = demoSave(d, [{ id: 'a', name: 'Call the strata manager', who: 'Hayden', waits: [], state: 'done', done_at: ago(3) }]);
  const t1 = demoSave({ ...d, id: 16, address: null, started_at: ago(1) }, [{ id: 'a', name: 'Call Sue back about the strata report', who: 'Agent', waits: [], date: day(1) }]);
  return [l, o, s, a, { ...dd, name: 'Call the strata manager', icon: 'check' }, { ...t1, name: 'Call Sue back about the strata report', icon: 'check' }]; };

let fresh = false, going: Promise<void> | null = null;
export function loadBoards(): Promise<void> { return going || (going = loadBoards0().finally(() => { going = null; })); }   // one read at a time
async function loadBoards0() {
  fromDevice();
  if (isDemo()) { if (!B.loaded) { B.tpls = DEMO_T; B.flows = demoFlows(); B.loaded = true; } return tell(); }
  try { const r = await send('boards', {}, { fn: 'boards' }); B.tpls = r.templates || []; B.flows = overlayFlows(r.workflows || []); B.loaded = true; B.error = ''; fresh = true; }
  catch (e) { if (!B.loaded) { B.error = (e as Error).message; B.loaded = true; } }   // a saved copy on screen stays put
  tell(); }
let poll = 0;
export function useBoards() { const [, t] = useState(0);
  fromDevice();
  useEffect(() => { const f = () => t(n => n + 1); subs.add(f); if (!fresh) loadBoards();
    if (!poll) poll = window.setInterval(() => { if (document.visibilityState === 'visible' && !isDemo()) loadBoards(); }, 60e3);
    return () => { subs.delete(f); }; }, []);
  return B; }
// overdue and stuck steps and late workflows, for the red count beside Tasks in the sidebar
export const alerts = () => B.flows.filter(f => f.status === 'running').reduce((n, f) => n + f.steps.filter(s => s.state === 'stuck' || overdue(s, f.steps)).length + (lateFlow(f) ? 1 : 0), 0);

export const putFlow = (w?: Flow) => { if (w) put(w); else tell(); };
// the demo's copy of a task the server makes in share_save
export const localTask = (name: string, who: string, date?: string | null, lead_id?: number, about?: string) => put(demoSave({ id: Date.now() + Math.round(Math.random() * 999), name, icon: 'check', steps: [], status: 'running', started_at: now(), activity: [], files: [], lead_id, about }, [{ id: 'a', name, who, waits: [], ...(date ? { date } : {}) }]));
const put = (w: Flow) => { const i = B.flows.findIndex(x => x.id === w.id); B.flows = i >= 0 ? B.flows.map(x => x.id === w.id ? w : x) : [w, ...B.flows]; tell(); };
async function call(action: string, body: Raw): Promise<Flow | null> {
  const op = newOp();
  try { const r = await send(action, body, { fn: 'boards', op }); if (r.workflow) put(r.workflow as Flow); return r.workflow || null; }
  catch (e) {
    // 16 Dec: a step ticked or edited with no signal stays as it is on screen and sends itself once signal is back (same key, never twice)
    const f = B.flows.find(x => x.id === body.id);
    if (isNet(e) && f && (action === 'step' || action === 'set_steps')) { queue({ action, body, op, fn: 'boards', flow: f.id, snap: f as unknown as Raw, label: f.name || 'A task' }); toast('No signal. Saved on this device, it will send when you are back online'); return f; }
    toast((e as Error).message); loadBoards(); return null; } }

export async function startFlow(t: Tpl, opt: { name?: string; address?: string; property_id?: number | null; steps?: Step[] }): Promise<Flow | null> {
  const steps = (opt.steps || t.steps).map(({ state: _s, done_at: _d, ready_at: _r, files: _f, reason: _re, ...s }) => s);
  if (isDemo()) { const f = demoSave({ id: Date.now(), name: opt.name || t.name, icon: t.icon, address: opt.address || null, property_id: opt.property_id || null, template_id: t.id, steps: [], status: 'running', started_at: now(), activity: [{ at: now(), what: 'started' }], files: [] }, steps); put(f); remember(() => archiveFlow(B.flows.find(y => y.id === f.id) || f)); return f; }
  const made = await call('start', { template_id: t.id, name: opt.name || '', address: opt.address || '', property_id: opt.property_id || null, steps }); if (made) remember(() => archiveFlow(B.flows.find(y => y.id === made.id) || made)); return made; }

export async function stepAct(f: Flow, step: string, change: { state?: string; reason?: string; who?: string; note?: string }) {
  const s0 = f.steps.find(x => x.id === step); if (!s0) return;
  if (change.state === 'done' && s0.needs_doc && !(s0.files || []).length) return toast('Attach the file first');
  // Ctrl Z puts back just what this changed (undo.ts)
  const back = { ...(change.state ? { state: s0.state || 'open', ...(s0.state === 'stuck' ? { reason: s0.reason } : {}) } : {}), ...(change.who !== undefined ? { who: s0.who || '' } : {}), ...(change.note !== undefined ? { note: s0.note || '' } : {}) };
  remember(() => { const nf = B.flows.find(y => y.id === f.id); if (nf) return stepAct(nf, step, back); }, false, true);
  {   // shown straight away the way the database will save it; the server's copy replaces it
    const steps = f.steps.map(x => ({ ...x })), s = steps.find(x => x.id === step)!, st = change.state, act: Act[] = [];
    if (st === 'open') { delete s.state; delete s.done_at; delete s.reason; let more = true; while (more) { more = false; for (const x of steps) if (finished(x) && (x.waits || []).some(w => !finished(steps.find(y => y.id === w)!))) { delete x.state; delete x.done_at; more = true; } } }
    else if (st) { s.state = st; if (st === 'stuck') { s.reason = change.reason || 'No reason given'; delete s.done_at; } else if (st === 'doing') { delete s.reason; delete s.done_at; } else { delete s.reason; s.done_at = now(); } }
    if (st) act.push({ at: now(), what: st === 'open' ? 'reopened' : st, step: s.name, ...(st === 'stuck' ? { detail: s.reason } : {}) });
    if (change.who !== undefined && change.who !== (s.who || '')) { s.who = change.who; act.push({ at: now(), what: 'given to', step: s.name, detail: change.who || 'anyone' }); }
    if (change.note !== undefined) { if (change.note) s.note = change.note; else delete s.note; }
    put(demoSave(f, steps, act)); }
  if (!isDemo()) await call('step', { id: f.id, step, ...change }); }

export async function setSteps(f: Flow, steps: Step[], name?: string) { const was = f.steps, wasName = f.name;
  remember(() => { const nf = B.flows.find(y => y.id === f.id); if (nf) return setSteps(nf, was.map(x => { const y = nf.steps.find(z => z.id === x.id); return y ? { ...x, state: y.state, done_at: y.done_at, reason: y.reason, files: y.files } : x; }), name ? wasName : undefined); }, false, true);
  put(demoSave({ ...f, name: name || f.name }, steps, [{ at: now(), what: 'steps changed' }]));
  if (!isDemo()) await call('set_steps', { id: f.id, steps: steps.map(({ id, name, who, waits, needs_doc, due_days, note, stage, checks, needs_date, date }) => ({ id, name, who, waits, needs_doc, due_days, note, stage, checks, needs_date, date })), name }); }

export async function archiveFlow(f: Flow, undo = false) {
  put({ ...f, status: undo ? (f.steps.every(finished) ? 'done' : 'running') : 'archived' });
  if (isDemo()) return;
  try { await send('archive', { id: f.id, undo }, { fn: 'boards' }); if (undo) loadBoards(); } catch (e) { toast((e as Error).message); loadBoards(); } }

// files: a one time link from the boards function, the file goes straight into the private store, then onto the step
export async function addFile(f0: Flow, step: string | null, file: File) {
  const f = B.flows.find(y => y.id === f0.id) || f0;   // the latest copy, so several files added in a row all stay
  if (file.size > 25e6) return toast('That file is over 25 MB');
  if (isDemo()) { const wf: WFile = { path: `${f.id}/${step || 'wf'}/${Date.now()}`, name: file.name, type: file.type, size: file.size, at: now(), url: URL.createObjectURL(file) };
    const steps = step ? f.steps.map(s => s.id === step ? { ...s, files: [...(s.files || []), wf] } : s) : f.steps;
    put(demoSave({ ...f, files: step ? f.files : [...(f.files || []), wf] }, steps, [{ at: now(), what: 'file added', step: f.steps.find(s => s.id === step)?.name, detail: file.name }])); return; }
  try { const u = await send('upload_url', { id: f.id, step, type: file.type, name: file.name }, { fn: 'boards' });
    let r: Response; try { r = await fetch(u.url, { method: 'PUT', headers: { 'Content-Type': file.type || 'application/octet-stream', 'x-upsert': 'false' }, body: file }); }
    catch { throw new Error("Can't reach the server. Check your signal."); }
    if (!r.ok) throw new Error('The upload did not go through');
    await call('file_add', { id: f.id, step, path: u.path, name: file.name, type: file.type, size: file.size }); toast('File added'); }
  catch (e) { toast((e as Error).message); } }
export async function removeFile(f0: Flow, step: string | null, file: WFile) {
  const f = B.flows.find(y => y.id === f0.id) || f0;
  const steps = step ? f.steps.map(s => s.id === step ? { ...s, files: (s.files || []).filter(x => x.path !== file.path) } : s) : f.steps;
  put(demoSave({ ...f, files: step ? f.files : (f.files || []).filter(x => x.path !== file.path) }, steps, [{ at: now(), what: 'file removed', detail: file.name }]));
  if (!isDemo()) await call('file_remove', { id: f.id, step, path: file.path, name: file.name }); }
export async function openFile(file: WFile) {
  if (file.url) return window.open(file.url, '_blank', 'noopener');
  if (isDemo()) return toast('Files open in the real app');
  const w = window.open('', '_blank');
  try { const r = await send('file_url', { path: file.path, name: file.name }, { fn: 'boards' }); if (w) w.location.href = r.url; else location.href = r.url; }
  catch (e) { w?.close(); toast((e as Error).message); } }

export async function saveTpl(t: Partial<Tpl> & { name: string; icon: string; steps: Step[] }): Promise<Tpl | null> {
  const steps = t.steps.map(({ id, name, who, waits, needs_doc, due_days, note, stage, checks, needs_date, date }) => ({ id, name, who, waits, needs_doc, due_days, note, stage, checks, needs_date, date }));
  if (isDemo()) { const x: Tpl = { id: t.id || Date.now(), key: t.key, name: t.name, icon: t.icon, steps, sort: t.sort ?? 50 }; B.tpls = t.id ? B.tpls.map(y => y.id === t.id ? x : y) : [...B.tpls, x]; tell(); return x; }
  try { const r = await send('tpl_save', { id: t.id, name: t.name, icon: t.icon, steps }, { fn: 'boards' }); const x = r.template as Tpl;
    B.tpls = t.id ? B.tpls.map(y => y.id === t.id ? x : y) : [...B.tpls, x]; tell(); return x; }
  catch (e) { toast((e as Error).message); return null; } }
export async function archiveTpl(t: Tpl, undo = false) {
  B.tpls = undo ? [...B.tpls, t].sort((a, b) => (a.sort ?? 50) - (b.sort ?? 50)) : B.tpls.filter(x => x.id !== t.id); tell();
  if (!isDemo()) try { await send('tpl_archive', { id: t.id, undo }, { fn: 'boards' }); } catch (e) { toast((e as Error).message); loadBoards(); } }
export async function reassignAll(from: string, to: string) {
  let n = 0; const low = from.trim().toLowerCase();
  for (const f of B.flows.filter(x => x.status === 'running')) { const steps = f.steps.map(s => !finished(s) && (s.who || '').trim().toLowerCase() === low ? (n++, { ...s, who: to.trim() }) : s);
    if (steps.some((s, i) => s !== f.steps[i])) put(demoSave(f, steps, [{ at: now(), what: 'given to', detail: `${to.trim()} (from ${from.trim()})` }])); }
  if (!isDemo()) try { await send('reassign_all', { from, to }, { fn: 'boards' }); } catch (e) { toast((e as Error).message); loadBoards(); }
  return n; }
export const lookOf = look;
