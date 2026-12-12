import { useEffect, useState } from 'react';
import { Frame, Brand, NavItem, Grow, HeadButton } from './ui/parts';
import { LeadsList, LeadPanel, dueCount } from './screens/Leads';
import { LEADS } from './data';
import { PipelineList, PersonPanel } from './screens/Pipeline';
import { DEALS } from './data';
import { Buttons } from './screens/Buttons';
import { CallScreen } from './screens/Calls';
import { ColourEditor } from './screens/ColourEditor';
import { applyColours } from './colours';
import { applyTheme, PRESETS } from './theme';

type Tab = 'calls' | 'leads' | 'appraisal' | 'listed' | 'sold';
const TITLE: Record<Tab, string> = { calls: 'Calls', leads: 'Leads', appraisal: 'Appraisals', listed: 'Listings', sold: 'Sold' };

export default function App() {
  const q = new URLSearchParams(location.search);
  const [tab, setTab] = useState<Tab>((q.get('tab') as Tab) || 'calls');
  const [theme, setTheme] = useState(q.get('theme') || 'cool');
  const first = (t: Tab) => t === 'leads' ? null : DEALS.find(d => d.stage === t)?.id ?? null;
  const [open, setOpen] = useState<number | null>(first(tab));
  useEffect(() => { applyColours(); }, [theme]);
  const [edit, setEdit] = useState(false);
  const go = (t: Tab) => { setTab(t); setOpen(first(t)); };
  const d = DEALS.find(x => x.id === open), lead = tab === 'leads' ? LEADS.find(x => x.id === open) : undefined;
  if (q.get('view') === 'buttons') return <Buttons />;
  return <Frame title={TITLE[tab]}
    actions={tab === 'leads' && <><HeadButton icon="phone" label={`Call ${dueCount()} due`} main /><HeadButton icon="filter" label="Filter" /></>}
    side={<><Brand />
      <NavItem icon="phone" label="Calls" on={tab === 'calls'} onClick={() => go('calls')} />
      <NavItem icon="appr" label="Pipeline" />
      <NavItem label="Leads" sub on={tab === 'leads'} onClick={() => go('leads')} />
      <NavItem label="Appraisals" sub on={tab === 'appraisal'} onClick={() => go('appraisal')} />
      <NavItem label="Listings" sub on={tab === 'listed'} onClick={() => go('listed')} />
      <NavItem label="Sold" sub on={tab === 'sold'} onClick={() => go('sold')} />
      <NavItem icon="house" label="Stock" /><NavItem icon="mail" label="Card drops" /><NavItem icon="msg" label="Messages" /><NavItem icon="chart" label="Stats" />
      <Grow />
      <NavItem icon="gear" label="Colours" onClick={() => setEdit(!edit)} />
      <NavItem icon="back" label="Old version" onClick={() => { location.href = '../index.html' + (new URLSearchParams(location.search).get('demo') ? '#demo' : ''); }} />
    </>}
    panel={tab === 'leads' ? lead && <LeadPanel l={lead} onClose={() => setOpen(null)} /> : tab !== 'calls' && d && <PersonPanel d={d} onClose={() => setOpen(null)} />}>
    {edit && <ColourEditor onClose={() => setEdit(false)} />}
    {tab === 'calls' ? <CallScreen /> : tab === 'leads' ? <LeadsList open={open} setOpen={setOpen} /> : <PipelineList stage={tab} open={open} setOpen={setOpen} />}
  </Frame>;
}
