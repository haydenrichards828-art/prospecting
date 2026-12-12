// Leads (stress test, 12 Dec), built only from the shared parts and Hayden's foundation picks: one line rows 32 high
// as blocks 2px apart, a coloured left edge for when each lead is due, coloured tag blocks, short even width numbers.
// The list never scrolls: each open group shows as many people as fit, the most urgent group first, and the arrow
// under a group shows the rest (the only time it may scroll). Overdue and Today start open, the rest folded.
import { useLayoutEffect, useRef, useState } from 'react';
import { LEADS, type Lead } from '../data';
import { GroupBar, LeadHead, LeadRow, MoreArrow, Panel, PanelTop, Section, Facts, Notes, Empty, type LeadRowData } from '../ui/parts';

type G = Lead['group'];
const GROUPS: [G, string | undefined, boolean][] = [['Overdue', 'var(--p-late)', true], ['Today', 'var(--p-accent)', false], ['Next 7 days', undefined, false], ['Later', undefined, false]];
const ROW = 34, BAR = 34, ARROW = 22, HEAD = 28;   // heights with their 2px gaps

const rowData = (l: Lead): LeadRowData => ({
  name: l.name, tag: l.role === 'Seller' ? 'seller' : l.role === 'Buyer' ? 'buyer' : 'both', tagLabel: l.role, about: l.about,
  next: l.next, when: l.when, tone: l.group === 'Overdue' ? 'late' : l.group === 'Today' ? 'today' : undefined, noteAt: l.noteAt, note: l.note });

// how many rows each group shows so the whole list fits in h pixels
function fit(h: number, groups: { g: G; n: number; open: boolean; all: boolean }[]) {
  const take = groups.map(x => (x.open ? (x.all ? x.n : Math.min(1, x.n)) : 0));
  const cost = () => HEAD + groups.reduce((s, x, i) => s + BAR + take[i] * ROW + (x.open && x.n > 1 && (x.all || take[i] < x.n) ? ARROW : 0), 0);
  groups.forEach((x, i) => { if (!x.open || x.all) return; while (take[i] < x.n){ take[i]++; if (cost() > h){ take[i]--; break; } } });
  return take; }

export function LeadPanel({ l, onClose }: { l: Lead; onClose: () => void }) {
  return <Panel>
    <PanelTop name={l.name} role={l.role} status="Lead" statusColor="var(--p-accentText)" address={`${l.address}, ${l.suburb}`} spoke={l.spoke} phone={l.phone} followUp={l.followUp} onClose={onClose} />
    <Section title="What we know"><Facts items={[{ icon: 'clock', label: 'Timeframe', value: l.timeframe }, { icon: 'flag', label: 'Motivation', value: l.motivation }, { icon: 'trend', label: 'Their price', value: l.theirPrice }, { icon: 'house', label: 'Wants to buy', value: l.wants }]} /></Section>
    <Section title="Notes"><Notes at={l.noteAt} body={l.note} /></Section>
  </Panel>;
}

export function LeadsList({ open, setOpen }: { open: number | null; setOpen: (id: number | null) => void }) {
  const ref = useRef<HTMLDivElement>(null), [h, setH] = useState(600);
  const [shut, setShut] = useState<Record<string, boolean>>({ 'Next 7 days': true, Later: true });
  const [all, setAll] = useState<Record<string, boolean>>({});
  useLayoutEffect(() => { const el = ref.current?.parentElement; if (!el) return;
    const ro = new ResizeObserver(() => setH(el.clientHeight)); ro.observe(el); setH(el.clientHeight); return () => ro.disconnect(); }, []);
  const wide = open === null;
  const groups = GROUPS.map(([g]) => { const rows = LEADS.filter(l => l.group === g); return { g, rows, n: rows.length, open: !shut[g], all: !!all[g] }; }).filter(x => x.n);
  if (!groups.length) return <Empty line="No leads yet" action="Add a lead" />;
  const take = fit(h, groups);
  return <div ref={ref}>
    <LeadHead wide={wide} />
    {groups.map((x, i) => { const [, edge, hot] = GROUPS.find(y => y[0] === x.g)!;
      return <div key={x.g}>
        <GroupBar name={x.g} n={x.n} edge={edge} hot={hot} shut={!x.open} onToggle={() => setShut({ ...shut, [x.g]: x.open })} />
        {x.open && x.rows.slice(0, take[i]).map(l => <LeadRow key={l.id} d={rowData(l)} edge={edge} wide={wide} on={open === l.id} onClick={() => setOpen(open === l.id ? null : l.id)} />)}
        {x.open && x.n > 1 && (x.all || take[i] < x.n) && <MoreArrow open={x.all} hidden={x.n - take[i]} onClick={() => setAll({ ...all, [x.g]: !x.all })} />}
      </div>; })}
  </div>;
}

export const dueCount = () => LEADS.filter(l => l.group === 'Overdue' || l.group === 'Today').length;
