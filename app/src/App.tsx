import { useEffect, useState } from 'react';
import { Frame, Brand, NavItem, Grow } from './ui/parts';
import { PipelineList, PersonPanel } from './screens/Pipeline';
import { DEALS } from './data';
import { Buttons } from './screens/Buttons';
import { applyTheme, PRESETS } from './theme';

type Tab = 'appraisal' | 'listed' | 'sold';
const TITLE: Record<Tab, string> = { appraisal: 'Appraisals', listed: 'Listings', sold: 'Sold' };

export default function App() {
  const q = new URLSearchParams(location.search);
  const [tab, setTab] = useState<Tab>((q.get('tab') as Tab) || 'appraisal');
  const [theme, setTheme] = useState(q.get('theme') || 'cool');
  const first = (t: Tab) => DEALS.find(d => d.stage === t)?.id ?? null;
  const [open, setOpen] = useState<number | null>(first(tab));
  useEffect(() => { applyTheme(PRESETS[theme] || PRESETS.cool); }, [theme]);
  const go = (t: Tab) => { setTab(t); setOpen(first(t)); };
  const d = DEALS.find(x => x.id === open);
  if (q.get('view') === 'buttons') return <Buttons />;
  return <Frame title={TITLE[tab]}
    side={<><Brand />
      <NavItem icon="phone" label="Calls" />
      <NavItem icon="appr" label="Pipeline" />
      <NavItem label="Leads" sub />
      <NavItem label="Appraisals" sub on={tab === 'appraisal'} onClick={() => go('appraisal')} />
      <NavItem label="Listings" sub on={tab === 'listed'} onClick={() => go('listed')} />
      <NavItem label="Sold" sub on={tab === 'sold'} onClick={() => go('sold')} />
      <NavItem icon="house" label="Stock" /><NavItem icon="mail" label="Card drops" /><NavItem icon="msg" label="Messages" /><NavItem icon="chart" label="Stats" />
      <Grow />
      <NavItem icon="gear" label={theme === 'cool' ? 'Colour: cool' : 'Colour: warm'} onClick={() => setTheme(theme === 'cool' ? 'warm' : 'cool')} />
      <NavItem icon="back" label="Current app" onClick={() => { location.href = '../'; }} />
    </>}
    panel={d && <PersonPanel d={d} onClose={() => setOpen(null)} />}>
    <PipelineList stage={tab} open={open} setOpen={setOpen} />
  </Frame>;
}
