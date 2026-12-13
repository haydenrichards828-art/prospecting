// Boards store: one load of templates and workflows, changes sent to the boards function and swapped in from its answer.
import { useEffect, useState } from 'react';
import { isDemo, send, toast, type Raw } from '../live';
import type { Flow, Step, Tpl } from './logic';
const B: { tpls: Tpl[]; flows: Flow[]; loaded: boolean; error: string } = { tpls: [], flows: [], loaded: false, error: '' };
const subs = new Set<() => void>(), tell = () => subs.forEach(f => f());
const ago = (d: number) => new Date(Date.now() - d * 864e5).toISOString();
const DEMO_T: Tpl[] = [
  { id: 1, key: 'photos', name: 'Photos and floor plan', icon: 'camera', steps: [{ id: 'a', name: 'Book the photographer', who: 'Associate', waits: [] }, { id: 'b', name: 'Send the vendor the styling list', who: 'Agent', waits: [] }, { id: 'c', name: 'Photo day', who: 'Agent', waits: ['a', 'b'] }, { id: 'd', name: 'Floor plan drawn', who: 'Associate', waits: ['c'] }, { id: 'e', name: 'Vendor approves the photos', who: 'Agent', waits: ['c'] }, { id: 'f', name: 'Upload to the portals', who: 'Associate', waits: ['d', 'e'] }] },
  { id: 2, key: 'signboard', name: 'Signboard', icon: 'flag', steps: [{ id: 'a', name: 'Order the signboard', who: 'Associate', waits: [] }, { id: 'b', name: 'Vendor approves the board proof', who: 'Agent', waits: ['a'] }, { id: 'c', name: 'Board installed', who: 'Associate', waits: ['b'] }, { id: 'd', name: 'Sold sticker on the board', who: 'Associate', waits: ['c'] }] },
  { id: 3, key: 'openhome', name: 'Open home', icon: 'house', steps: [{ id: 'a', name: 'Agree the open home time with the vendor', who: 'Agent', waits: [] }, { id: 'b', name: 'List the time on the portals', who: 'Associate', waits: ['a'] }, { id: 'c', name: 'Print brochures and the sign in sheet', who: 'Associate', waits: ['a'] }, { id: 'd', name: 'Put out the A frame signs', who: 'Associate', waits: ['a'] }, { id: 'e', name: 'Run the open home', who: 'Agent', waits: ['b', 'c', 'd'] }, { id: 'f', name: 'Follow up everyone who came', who: 'Agent', waits: ['e'] }, { id: 'g', name: 'Send the vendor feedback', who: 'Agent', waits: ['e'] }] },
  { id: 4, key: 'task', name: 'Single task', icon: 'check', steps: [{ id: 'a', name: 'Task', who: '', waits: [] }] }];
const demoFlows = (): Flow[] => [
  { id: 11, name: 'Photos and floor plan', icon: 'camera', address: '12 Example St, Thirroul', steps: DEMO_T[0].steps.map(s => ({ ...s, ...(['a', 'b'].includes(s.id) ? { state: 'done', done_at: ago(2) } : {}) })), status: 'running', started_at: ago(4) },
  { id: 12, name: 'Open home', icon: 'house', address: '7 Sample Rd, Austinmer', steps: DEMO_T[2].steps.map(s => ({ ...s, ...(s.id === 'a' ? { state: 'done', done_at: ago(1) } : s.id === 'd' ? { state: 'stuck', reason: 'A frames are at the other office' } : {}) })), status: 'running', started_at: ago(2) },
  { id: 13, name: 'Signboard', icon: 'flag', address: '3 Demo Pl, Bulli', steps: DEMO_T[1].steps.map(s => ({ ...s })), status: 'running', started_at: ago(0) },
  { id: 14, name: 'Call the strata manager', icon: 'check', address: '2/5 Demo Ave, Woonona', steps: [{ id: 'a', name: 'Call the strata manager', who: 'Hayden', waits: [], state: 'done', done_at: ago(3) }], status: 'done', started_at: ago(5), done_at: ago(3) }];

export async function loadBoards() {
  if (isDemo()) { if (!B.loaded) { B.tpls = DEMO_T; B.flows = demoFlows(); B.loaded = true; } return tell(); }
  try { const r = await send('boards', {}, { fn: 'boards' }); B.tpls = r.templates || []; B.flows = r.workflows || []; B.loaded = true; B.error = ''; }
  catch (e) { B.error = (e as Error).message; B.loaded = true; }
  tell(); }
export function useBoards() { const [, t] = useState(0); useEffect(() => { const f = () => t(n => n + 1); subs.add(f); if (!B.loaded) loadBoards(); return () => { subs.delete(f); }; }, []); return B; }
const put = (w: Flow) => { const i = B.flows.findIndex(x => x.id === w.id); if (i >= 0) B.flows[i] = w; else B.flows.unshift(w); B.flows = [...B.flows]; tell(); };
const demoSave = (f: Flow) => { const all = f.steps.length > 0 && f.steps.every(s => s.state === 'done' || s.state === 'skipped'); put({ ...f, status: f.status === 'archived' ? 'archived' : all ? 'done' : 'running', done_at: all ? (f.done_at || new Date().toISOString()) : null }); };
async function call(action: string, body: Raw): Promise<Flow | null> {
  try { const r = await send(action, body, { fn: 'boards' }); if (r.workflow) put(r.workflow as Flow); return r.workflow || null; }
  catch (e) { toast((e as Error).message); loadBoards(); return null; } }
export async function startFlow(t: Tpl, name: string, address: string, steps?: Step[]): Promise<Flow | null> {
  if (isDemo()) { const f: Flow = { id: Date.now(), name: name || t.name, icon: t.icon, address: address || null, steps: (steps || t.steps).map(s => ({ ...s, state: undefined })), status: 'running', started_at: new Date().toISOString() }; put(f); return f; }
  return call('start', { template_id: t.id, name, address, ...(steps ? { steps } : {}) }); }
export async function stepAct(f: Flow, step: string, change: { state?: string; reason?: string; who?: string; note?: string }) {
  if (isDemo()) { const steps = f.steps.map(s => ({ ...s })), s = steps.find(x => x.id === step)!; const st = change.state;
    if (st === 'open') { delete s.state; delete s.done_at; delete s.reason; for (const x of steps) if ((x.waits || []).includes(step)) { delete x.state; delete x.done_at; } }
    else if (st) { s.state = st; if (st === 'stuck') s.reason = change.reason || 'No reason given'; else { delete s.reason; s.done_at = new Date().toISOString(); } }
    if (change.who !== undefined) s.who = change.who; if (change.note !== undefined) s.note = change.note || undefined;
    return demoSave({ ...f, steps }); }
  // shown straight away, then swapped for the server's copy
  const steps = f.steps.map(s => s.id === step ? { ...s, ...(change.state && change.state !== 'open' ? { state: change.state } : {}), ...(change.state === 'open' ? { state: undefined } : {}), ...(change.who !== undefined ? { who: change.who } : {}) } : s);
  put({ ...f, steps }); await call('step', { id: f.id, step, ...change }); }
export async function setSteps(f: Flow, steps: Step[], name?: string) { if (isDemo()) return demoSave({ ...f, steps, name: name || f.name }); put({ ...f, steps }); await call('set_steps', { id: f.id, steps, name }); }
export async function archiveFlow(f: Flow, undo = false) {
  if (isDemo()) { put({ ...f, status: undo ? 'running' : 'archived' }); if (undo) demoSave({ ...f, status: 'running' }); return; }
  put({ ...f, status: undo ? 'running' : 'archived' });
  try { await send('archive', { id: f.id, undo }, { fn: 'boards' }); if (undo) loadBoards(); } catch (e) { toast((e as Error).message); loadBoards(); } }
