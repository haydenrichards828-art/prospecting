// The planned walk, shared by the top bar and the side list (no map code, so the top bar stays light).
export type Step = { kind: 'turn'; text: string; d: string } | { kind: 'stop'; i: number; street: string; n: number };
export type Walk = { sub: string; km: number; mins: number; steps: Step[]; routed: boolean; stops: { a: number[]; b: number[] }[] };
export const W: { walk: Walk | null; busy: boolean } = { walk: null, busy: false };
const subs = new Set<() => void>();
export const onWalk = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
export const tell = () => subs.forEach(f => f());
