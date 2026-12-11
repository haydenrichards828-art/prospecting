// Appraisals, Listings and Sold: one line rows in due groups, the first person open beside the list (Hayden's picks, 11 Dec).
import { DEALS, type Deal } from '../data';
import { ColHead, GroupBar, Row, Panel, PanelTop, Section, Facts, Results, Notes, type Fact, type Result, type Scheme } from '../ui/parts';

const GROUPS: [Deal['group'], string | undefined, boolean][] = [['Overdue', 'var(--p-red)', true], ['Today', 'var(--p-accent)', false], ['Next 7 days', undefined, false], ['Later', undefined, false], ['No date', undefined, false]];
const STATUS: Record<string, string> = { 'Appraisal booked': 'var(--p-amber)', 'Appraisal done': 'var(--p-violet)', Listed: 'var(--p-green)', Sold: 'var(--p-teal)' };

function dealFacts(d: Deal): { title: string; facts: Fact[]; results: Result[] } {
  if (d.stage === 'appraisal' && !d.ourPrice) return { title: 'Appraisal', results: [{ label: 'Lost', kind: 'bad' }, { label: 'Other agency', kind: 'none' }, { label: 'No decision', kind: 'none' }, { label: 'Listed with us', kind: 'win' }],
    facts: [{ icon: 'cal', label: d.late ? 'Booked' : 'Booked, in 2 days', value: d.booked }, d.late ? { icon: 'chart', label: 'Result', value: 'Add the result', tone: 'bad' } : { icon: 'trend', label: 'Our estimate', value: d.estimate }] };
  if (d.stage === 'appraisal') return { title: 'Appraisal', results: [{ label: 'Lost', kind: 'bad' }, { label: 'Other agency', kind: 'none' }, { label: 'No decision', kind: 'none' }, { label: 'Listed with us', kind: 'win' }],
    facts: [{ icon: 'chart', label: 'Our price', value: d.ourPrice }, { icon: 'trend', label: 'Gap', value: d.gap, tone: d.gapBad ? 'bad' : undefined }, { icon: 'users', label: 'Up against', value: d.rivals }, { icon: 'flag', label: 'Deciding by', value: d.decideBy }] };
  if (d.stage === 'listed') return { title: 'Listing', results: [{ label: 'Withdrawn', kind: 'none' }, { label: 'Sold', kind: 'win' }],
    facts: [{ icon: 'star', label: 'On market', value: d.onMarket }, { icon: 'phone', label: 'Last spoke', value: d.lastSpoke, tone: d.lastSpokeLate ? 'bad' : undefined }] };
  return { title: 'Sold', results: [], facts: [{ icon: 'tag', label: 'Sold', value: d.soldOn }, { icon: 'star', label: 'On market', value: d.onMarket }] };
}

export function PersonPanel({ d, onClose, scheme }: { d: Deal; onClose: () => void; scheme?: Scheme }) {
  const x = dealFacts(d);
  return <Panel>
    <PanelTop name={d.name} role={d.role} status={d.status} statusColor={STATUS[d.status] || 'var(--p-text3)'} address={`${d.address}, ${d.suburb}`} spoke={d.spoke} phone={d.phone} followUp={d.followUp} onClose={onClose} />
    <Section title={x.title} aside="From calls"><div><Facts items={x.facts} joined={x.results.length > 0} />{x.results.length > 0 && <Results items={x.results} scheme={scheme} />}</div></Section>
    <Section title="What we know"><Facts items={[{ icon: 'clock', label: 'Timeframe', value: d.timeframe }, { icon: 'flag', label: 'Motivation', value: d.motivation }, { icon: 'trend', label: 'Their price', value: d.theirPrice }, { icon: 'house', label: 'Wants to buy', value: d.wants }]} /></Section>
    <Section title="Notes"><Notes at={d.noteAt} body={d.note} /></Section>
  </Panel>;
}

export function PipelineList({ stage, open, setOpen }: { stage: Deal['stage']; open: number | null; setOpen: (id: number | null) => void }) {
  const deals = DEALS.filter(d => d.stage === stage);
  const what = stage === 'appraisal' ? 'Appraisal' : stage === 'listed' ? 'Listing' : 'Sale';
  return <div>
    <ColHead cols={[what, 'Address', stage === 'sold' ? 'Sold' : 'Next']} />
    {GROUPS.map(([g, edge, hot]) => { const rows = deals.filter(d => d.group === g); if (!rows.length) return null;
      return <div key={g}><GroupBar name={g} n={rows.length} edge={edge} hot={hot} />
        {rows.map(d => <Row key={d.id} name={d.name} place={`${d.address}, ${d.suburb}`} next={d.next} when={d.nextWhen} late={g === 'Overdue'} on={open === d.id} onClick={() => setOpen(d.id)} />)}</div>; })}
  </div>;
}
