// Leads (stress test, 12 Dec), built only from the shared parts and Hayden's foundation picks: one line rows 32 high
// as blocks 2px apart, a coloured left edge for when each lead is due, coloured tag blocks, short even width numbers.
// Each group bar folds and unfolds its group (Overdue and Today start open); a long list scrolls (Hayden, 12 Dec:
// the fit to screen arrows under each group were janky, back to the original).
import { useState } from 'react';
import { type Lead } from '../data';
import { BuyStrip, GroupBar, LeadHead, LeadRow, Panel, PanelTop, Section, Facts, Notes, Empty, type LeadRowData } from '../ui/parts';

type G = Lead['group'];
const GROUPS: [G, string | undefined, boolean][] = [['Overdue', 'var(--p-late)', true], ['Today', 'var(--p-accent)', false], ['Next 7 days', undefined, false], ['Later', undefined, false], ['No date', undefined, false]];

const rowData = (l: Lead): LeadRowData => ({
  name: l.name, tag: l.role === 'Seller' ? 'seller' : l.role === 'Buyer' ? 'buyer' : l.role === 'Buying and selling' ? 'both' : 'plain', tagLabel: l.role, tags: l.tags, photo: l.photo, status: l.status, send: l.send,
  place: [l.address, l.suburb].filter(Boolean).join(', '), about: l.about, meta: [l.timeframe, l.spoke].filter(Boolean).join(' · '),
  next: l.next, when: l.when, tone: l.group === 'Overdue' ? 'late' : l.group === 'Today' ? 'today' : undefined, noteAt: l.noteAt, note: l.note });

export function LeadPanel({ l, onClose }: { l: Lead; onClose: () => void }) {
  return <Panel>
    <PanelTop name={l.name} role={l.role} status="Lead" statusColor="var(--p-accentText)" address={[l.address, l.suburb].filter(Boolean).join(", ")} spoke={l.spoke} phone={l.phone} followUp={l.followUp} onClose={onClose} />
    <Section title="What we know"><Facts items={[{ icon: 'clock', label: 'Timeframe', value: l.timeframe }, { icon: 'flag', label: 'Motivation', value: l.motivation }, { icon: 'trend', label: 'Their price', value: l.theirPrice }, { icon: 'house', label: 'Wants to buy', value: l.wants }]} /></Section>
    {l.buy && <Section title="Looking to buy"><BuyStrip b={l.buy} /></Section>}
    <Section title="Notes"><Notes at={l.noteAt} body={l.note} list={l.notes} /></Section>
  </Panel>;
}

export function LeadsList({ leads, open, setOpen }: { leads: Lead[]; open: number | null; setOpen: (id: number | null) => void }) {
  const [shut, setShut] = useState<Record<string, boolean>>({ 'Next 7 days': true, Later: true, 'No date': true });
  const wide = open === null;
  const groups = GROUPS.map(([g]) => { const rows = leads.filter(l => l.group === g); return { g, rows, n: rows.length, open: !shut[g] }; }).filter(x => x.n);
  if (!groups.length) return <Empty line="No leads yet" action="Add a lead" />;
  return <div>
    <LeadHead wide={wide} />
    {groups.map(x => { const [, edge, hot] = GROUPS.find(y => y[0] === x.g)!;
      return <div key={x.g}>
        <GroupBar name={x.g} n={x.n} edge={edge} hot={hot} shut={!x.open} onToggle={() => setShut({ ...shut, [x.g]: x.open })} />
        {x.open && x.rows.map(l => <LeadRow key={l.id} d={rowData(l)} edge={edge} wide={wide} on={open === l.id} onClick={() => setOpen(open === l.id ? null : l.id)} />)}
      </div>; })}
  </div>;
}

