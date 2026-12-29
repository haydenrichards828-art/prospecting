// Whose tasks (29 Dec, Hayden: "just have tasks, as simple as possible"): one word in the top bar in place of a row of
// boxes. Pick a person and the list is theirs; from there the lot can be handed to someone else.
import { useEffect, useState } from 'react';
import { Icon, Menu } from '../ui/parts';
import { toast } from '../live';
import { useBoards, reassignAll } from './store';
import { finished } from './logic';
import { keepVisit } from '../ui/visit';

const KEY = 'dp_twho', EV = 'v2twho';
const get = () => { try { return localStorage.getItem(KEY) || ''; } catch { return ''; } };
export const setWhose = (v: string) => { try { localStorage.setItem(KEY, v); } catch { /* private */ } dispatchEvent(new Event(EV)); };
keepVisit('whose', { get: () => 0, set: () => {}, reset: g => { if (g === 2) setWhose(''); } });
export function useWhose() { const [v, set] = useState(get); useEffect(() => { const f = () => set(get()); addEventListener(EV, f); return () => removeEventListener(EV, f); }, []); return v; }

export function WhoseButton() { const B = useBoards(), who = useWhose(), [at, setAt] = useState<HTMLElement | null>(null), [hand, setHand] = useState<HTMLElement | null>(null);
  const names = [...new Set(B.flows.filter(f => f.status === 'running').flatMap(f => f.steps.filter(s => !finished(s)).map(s => (s.who || '').trim() || 'Anyone')))].sort((a, b) => +(a === 'Anyone') - +(b === 'Anyone') || a.localeCompare(b));
  if (names.length < 2 && !who) return null;
  const list = who && !names.includes(who) ? [...names, who] : names;
  return <><button className="n-dtop" aria-haspopup="menu" aria-label={`Whose tasks: ${who || 'Everyone'}. Change`} onClick={e => setAt(e.currentTarget)}>{who || 'Everyone'}<Icon name="down" px={16} /></button>
    {at && <Menu at={at} items={[{ v: '', label: 'Everyone', on: !who }, ...list.map(n => ({ v: n, label: n, on: n === who })), ...(who && who !== 'Anyone' ? [{ v: '*', label: 'Hand these over' }] : [])]} onClose={() => setAt(null)} onPick={v => { const el = at; setAt(null); if (v === '*') return void setTimeout(() => setHand(el), 0); setWhose(v); }} />}
    {hand && <Menu at={hand} items={[...new Set([...names, 'Agent', 'Associate'])].filter(n => n !== who && n !== 'Anyone').map(n => ({ v: n, label: n }))} onClose={() => setHand(null)} onPick={async to => { setHand(null); const n = await reassignAll(who, to); toast(`${n} task${n === 1 ? '' : 's'} handed to ${to}`); setWhose(to); }} />}</>; }
