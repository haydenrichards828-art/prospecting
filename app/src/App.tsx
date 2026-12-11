import { useEffect, useState } from 'react';
import { Frame, Brand, NavItem, Grow } from './ui/parts';
import { PipelineList, PersonPanel } from './screens/Pipeline';
import { DEALS } from './data';
import { Buttons } from './screens/Buttons';
import { CallScreen } from './screens/Calls';
import { ColourEditor } from './screens/ColourEditor';
import { applyColours } from './colours';
import { applyTheme, PRESETS } from './theme';

type Tab = 'calls' | 'appraisal' | 'listed' | 'sold';
const TITLE: Record<Tab, string> = { calls: 'Calls', appraisal: 'Appraisals', listed: 'Listings', sold: 'Sold' };

export default function App() {
  const q = new URLSearchParams(location.search);
  const [tab, setTab] = useState<Tab>((q.get('tab') as Tab) || 'calls');
  const [theme, setTheme] = useState(q.get('theme') || 'cool');
  const first = (t: Tab) => DEALS.find(d => d.stage === t)?.id ?? null;
  const [open, setOpen] = useState<number | null>(first(tab));
  useEffect(() => { applyTheme(PRESETS[theme] || PRESETS.cool); applyColours(); }, [theme]);
  const [edit, setEdit] = useState(false);
  const go = (t: Tab) => { setTab(t); setOpen(first(t)); };
  const d = DEALS.find(x => x.id === open);
  if (q.get('view') === 'buttons') return <Buttons />;
  return <Frame title={TITLE[tab]}
    side={<><Brand />
      <NavItem icon="phone" label="Calls" on={tab === 'calls'} onClick={() => go('calls')} />
      <NavItem icon="appr" label="Pipeline" />
      <NavItem label="Leads" sub />
      <NavItem label="Appraisals" sub on={tab === 'appraisal'} onClick={() => go('appraisal')} />
      <NavItem label="Listings" sub on={tab === 'listed'} onClick={() => go('listed')} />
      <NavItem label="Sold" sub on={tab === 'sold'} onClick={() => go('sold')} />
      <NavItem icon="house" label="Stock" /><NavItem icon="mail" label="Card drops" /><NavItem icon="msg" label="Messages" /><NavItem icon="chart" label="Stats" />
      <Grow />
      <NavItem icon="gear" label="Colours" onClick={() => setEdit(!edit)} />
      <NavItem icon="back" label="Old version" onClick={() => { location.href = '../index.html' + (new URLSearchParams(location.search).get('demo') ? '#demo' : ''); }} />
    </>}
    panel={tab !== 'calls' && d && <PersonPanel d={d} onClose={() => setOpen(null)} />}>
    {edit && <ColourEditor onClose={() => setEdit(false)} />}
    {tab === 'calls' ? <CallScreen /> : <PipelineList stage={tab} open={open} setOpen={setOpen} />}
  </Frame>;
}
