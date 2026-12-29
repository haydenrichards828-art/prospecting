// Workflows (13 Dec, from the workflow audit). A step's own state is only what someone did (done, skipped, stuck);
// waiting or ready comes from the steps it waits for. Rows: a step with nothing to wait for is row 1, every other
// step sits one row below the lowest row it waits for, so steps that can happen at once share a row.
export type WFile = { path: string; name: string; type?: string; size?: number; at?: string; url?: string };
export type Step = { id: string; name: string; who?: string; waits?: string[]; state?: string; note?: string; reason?: string; done_at?: string; ready_at?: string;
  needs_doc?: boolean; due_days?: number; files?: WFile[]; stage?: string; checks?: Check[]; needs_date?: boolean; date?: string };
// small items inside a step (Hayden, 13 Dec): ticking them fills the step's circle
export type Check = { id: string; name: string; done?: boolean };
export type Act = { at: string; what: string; step?: string; detail?: string };
export type Flow = { id: number; name: string; icon: string; address?: string | null; property_id?: number | null; template_id?: number | null; steps: Step[]; status: string;
  started_at: string; done_at?: string | null; updated_at?: string; activity?: Act[]; files?: WFile[];
  lead_id?: number | null; listing_id?: number | null; about?: string | null };   // the person or home it's about, set when it came from Share or an @
export type Tpl = { id: number; key?: string | null; name: string; icon: string; steps: Step[]; sort?: number };
// what a step looks like now: needsfile is a ready step that can't be ticked until a file is on it
export type Look = 'done' | 'skipped' | 'stuck' | 'doing' | 'ready' | 'needsfile' | 'waiting';
export const finished = (s: Step) => s.state === 'done' || s.state === 'skipped';
export function look(s: Step, all: Step[]): Look {
  if (s.state === 'done' || s.state === 'skipped' || s.state === 'stuck') return s.state;
  const open = (s.waits || []).every(w => { const x = all.find(y => y.id === w); return !x || finished(x); });
  if (!open) return 'waiting';
  if (s.state === 'doing') return 'doing';
  return s.needs_doc && !(s.files || []).length ? 'needsfile' : 'ready'; }
export const isReady = (k: Look) => k === 'ready' || k === 'needsfile' || k === 'doing';
// how full a step's circle is: done is full; a checklist fills it as items are ticked; doing with no checklist is half
export function fill(s: Step, all: Step[]): number { const k = look(s, all); if (k === 'done') return 1; if (k === 'waiting' || k === 'skipped') return 0;
  const c = s.checks || []; if (c.length) { const n = c.filter(x => x.done).length / c.length; return k === 'doing' ? Math.max(0.5, Math.min(n, 0.9)) : Math.min(n, 0.9); }
  return k === 'doing' ? 0.5 : 0; }
export function rows(steps: Step[]): Step[][] {
  const by = new Map(steps.map(s => [s.id, s])), lv = new Map<string, number>();
  const level = (s: Step, seen = new Set<string>()): number => { if (lv.has(s.id)) return lv.get(s.id)!; if (seen.has(s.id)) return 1; seen.add(s.id);
    const ws = (s.waits || []).map(w => by.get(w)).filter(Boolean) as Step[]; const n = ws.length ? 1 + Math.max(...ws.map(w => level(w, seen))) : 1; lv.set(s.id, n); return n; };
  const out: Step[][] = []; for (const s of steps) { const n = level(s); (out[n - 1] ||= []).push(s); } return out.filter(Boolean); }
export const rowOf = (steps: Step[]) => { const m = new Map<string, number>(); rows(steps).forEach((r, i) => r.forEach(s => m.set(s.id, i + 1))); return m; };
export const progress = (f: Flow) => f.steps.filter(finished).length;
// one date per task, never per step (HAY-114, Hayden 16 Dec: no "call everybody by" dates, only when the open home is,
// so nobody feels rushed). The date sits on the step marked Needs a date, else on a single task's one step, else on the last step.
export const dateOf = (d: string) => new Date(d.length > 10 ? d : d + 'T12:00:00');
export const dueAt = (s: Step) => s.date ? new Date(s.date.length > 10 ? s.date : s.date + 'T23:59:00').getTime() : null;
export const dateStep = (steps: Step[]): Step | undefined => steps.find(x => x.needs_date) || steps.find(x => x.date) || steps[steps.length - 1];
export const taskDate = (f: Flow): string | undefined => { const x = dateStep(f.steps); return x?.date || f.steps.find(y => y.date)?.date; };
// late is only ever the whole task: its date has gone and the dated step isn't done
export const lateFlow = (f: Flow) => { const x = dateStep(f.steps), d = x && dueAt(x); return f.status === 'running' && !!x && !!d && !finished(x) && d < Date.now(); };
export const stageName = (r: Step[], i: number) => r.find(x => x.stage)?.stage || `Stage ${i + 1}`;
// a step is late only when it is the whole task (a single task); a workflow is late as one (lateFlow)
export const overdue = (s: Step, all: Step[]) => { const d = dueAt(s); return all.length === 1 && !!d && isReady(look(s, all)) && d < Date.now(); };
// whole days from today to a date: 0 today, 1 tomorrow, below 0 already gone
export const dayGap = (t: Date) => { const a = new Date(t), b = new Date(); a.setHours(0, 0, 0, 0); b.setHours(0, 0, 0, 0); return Math.round((+a - +b) / 864e5); };
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export function dueText(s: Step) { const d = dueAt(s); if (!d) return ''; const day = new Date(d), today = new Date(); today.setHours(0, 0, 0, 0);
  const n = Math.round((new Date(day).setHours(0, 0, 0, 0) - +today) / 864e5);
  return n < 0 ? 'Overdue' : n === 0 ? 'due today' : n === 1 ? 'due tomorrow' : n < 7 ? 'due ' + DAYS[day.getDay()] : 'due ' + day.getDate() + ' ' + day.toLocaleString('en-AU', { month: 'short' }); }
// what holds a workflow up: a stuck step first, then the ready ones
export const holding = (f: Flow) => { const st = f.steps.filter(s => s.state === 'stuck'); if (st.length) return st; return f.steps.filter(s => isReady(look(s, f.steps))); };
export const newId = (steps: Step[]) => { let i = steps.length; while (steps.some(s => s.id === 's' + i)) i++; return 's' + i; };
export const ago = (d?: string | null) => { if (!d) return ''; const n = Math.floor((Date.now() - +new Date(d)) / 864e5); return n <= 0 ? 'today' : n === 1 ? 'yesterday' : n + ' days ago'; };
export const when = (d?: string | null) => { if (!d) return ''; const t = new Date(d), n = Math.floor((Date.now() - +t) / 864e5);
  const hm = t.toLocaleTimeString('en-AU', { hour: 'numeric', minute: '2-digit' }).replace(' ', '').toLowerCase();
  return n <= 0 && t.getDate() === new Date().getDate() ? hm : t.getDate() + ' ' + t.toLocaleString('en-AU', { month: 'short' }) + ' ' + hm; };
export const dayOf = (f: Flow) => Math.max(1, Math.ceil((Date.now() - +new Date(f.started_at)) / 864e5));
export const initials = (n: string) => n.split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]!.toUpperCase()).join('') || '?';
// every person steps are given to, busiest first
export function people(flows: Flow[]) { const m = new Map<string, { who: string; ready: number; overdue: number; stuck: number }>();
  for (const f of flows) if (f.status === 'running') for (const s of f.steps) { const who = (s.who || '').trim(); if (!who || finished(s)) continue; const k = who.toLowerCase();
    const p = m.get(k) || { who, ready: 0, overdue: 0, stuck: 0 }; const lk = look(s, f.steps);
    if (lk === 'stuck') p.stuck++; else if (isReady(lk)) { if (overdue(s, f.steps)) p.overdue++; else p.ready++; } m.set(k, p); }
  return [...m.values()].sort((a, b) => (b.stuck + b.overdue) - (a.stuck + a.overdue) || b.ready - a.ready || a.who.localeCompare(b.who)); }
export const ACT: Record<string, string> = { doing: 'Started', open: 'Reopened', started: 'Started', done: 'Done', skipped: 'Skipped', stuck: 'Urgent', reopened: 'Reopened', 'given to': 'Given to', 'file added': 'File added',
  'file removed': 'File removed', 'steps changed': 'Steps changed', 'brought back': 'Brought back' };
export const ICONS = ['star', 'camera', 'flag', 'house', 'appr', 'trend', 'key', 'check', 'cal', 'mail', 'phone', 'users'];

// stages decide the order (Hayden, 14 Dec: no Blocked by): every step in a stage waits for every step in the stage before,
// and takes that stage's name. Used after a step or a stage is dragged somewhere new.
export type Stage = { name?: string; steps: Step[] };
export const stagesOf = (steps: Step[]): Stage[] => rows(steps).map(r => ({ name: r.find(x => x.stage)?.stage, steps: r }));
export function fromStages(gs: Stage[]): Step[] { const out: Step[] = [], live = gs.filter(g => g.steps.length);
  live.forEach((g, i) => { const prev = i ? live[i - 1].steps.map(x => x.id) : []; for (const x of g.steps) out.push({ ...x, waits: prev, stage: g.name || undefined }); }); return out; }
