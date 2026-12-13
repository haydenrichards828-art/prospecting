// Workflows (13 Dec, from the workflow audit). A step's own state is only what someone did (done, skipped, stuck);
// waiting or ready comes from the steps it waits for. Rows: a step with nothing to wait for is row 1, every other
// step sits one row below the lowest row it waits for, so steps that can happen at once share a row.
export type Step = { id: string; name: string; who?: string; waits?: string[]; state?: string; note?: string; reason?: string; done_at?: string };
export type Flow = { id: number; name: string; icon: string; address?: string | null; property_id?: number | null; steps: Step[]; status: string; started_at: string; done_at?: string | null; updated_at?: string };
export type Tpl = { id: number; key: string; name: string; icon: string; steps: Step[] };
export type Look = 'done' | 'skipped' | 'stuck' | 'ready' | 'waiting';
export const finished = (s: Step) => s.state === 'done' || s.state === 'skipped';
export function look(s: Step, all: Step[]): Look {
  if (s.state === 'done' || s.state === 'skipped' || s.state === 'stuck') return s.state;
  return (s.waits || []).every(w => { const x = all.find(y => y.id === w); return !x || finished(x); }) ? 'ready' : 'waiting'; }
export function rows(steps: Step[]): Step[][] {
  const by = new Map(steps.map(s => [s.id, s])), lv = new Map<string, number>();
  const level = (s: Step, seen = new Set<string>()): number => { if (lv.has(s.id)) return lv.get(s.id)!; if (seen.has(s.id)) return 1; seen.add(s.id);
    const ws = (s.waits || []).map(w => by.get(w)).filter(Boolean) as Step[]; const n = ws.length ? 1 + Math.max(...ws.map(w => level(w, seen))) : 1; lv.set(s.id, n); return n; };
  const out: Step[][] = []; for (const s of steps) { const n = level(s); (out[n - 1] ||= []).push(s); } return out.filter(Boolean); }
export const progress = (f: Flow) => f.steps.filter(finished).length;
// what holds a workflow up: a stuck step first, then the ready ones
export const holding = (f: Flow) => { const st = f.steps.find(s => s.state === 'stuck'); if (st) return [st]; return f.steps.filter(s => look(s, f.steps) === 'ready'); };
export const newId = (steps: Step[]) => { let i = steps.length; while (steps.some(s => s.id === 's' + i)) i++; return 's' + i; };
