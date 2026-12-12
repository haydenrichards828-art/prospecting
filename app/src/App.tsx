import { useEffect, useState } from 'react';
import { Frame, Brand, NavItem, Grow, HeadButton } from './ui/parts';
import { LeadsList, LeadPanel } from './screens/Leads';
import { useLeads, onToast, type Act } from './live';
import { Empty, Skeleton, Toast } from './ui/parts';
import { PipelineList, PersonPanel } from './screens/Pipeline';
import { Board, type Pick } from './screens/Board';
import { AddHost, openAdd } from './ui/addperson';
import { refreshCalls } from './calls/store';
import { loadPipe } from './pipe';
import { DEALS } from './data';
import { Buttons } from './screens/Buttons';
import { CallsScreen, CallProgress } from './screens/Calls';
import { useNav, setNav, startTodayPoll } from './calls/store';
import { ColourEditor } from './screens/ColourEditor';
import { applyColours } from './colours';
import { applyTheme, PRESETS } from './theme';

type Tab = 'calls' | 'board' | 'leads' | 'appraisal' | 'listed' | 'sold';
const TITLE: Record<Tab, string> = { calls: 'Calls', board: 'Pipeline', leads: 'Leads', appraisal: 'Appraisals', listed: 'Listings', sold: 'Sold' };

export default function App() {
  const q = new URLSearchParams(location.search);
  const [tab, setTab] = useState<Tab>((q.get('tab') as Tab) || 'calls');
  const [theme, setTheme] = useState(q.get('theme') || 'cool');
  const [msg, setMsg] = useState<{ m: string; a?: Act } | null>(null);
  useEffect(() => { let t = 0; onToast((m, a) => { setMsg({ m, a }); clearTimeout(t); t = window.setTimeout(() => setMsg(null), a ? 6000 : 3000); }); }, []);
  const first = (t: Tab) => t === 'leads' || t === 'board' ? null : DEALS.find(d => d.stage === t)?.id ?? null;
  const [open, setOpen] = useState<number | null>(first(tab));
  useEffect(() => { applyColours(); }, [theme]);
  const [edit, setEdit] = useState(false);
  const [pick, setPick] = useState<Pick>({});
  const go = (t: Tab) => { setTab(t); setOpen(first(t)); setPick({}); };
  const leads = useLeads(), cnav = useNav();
  useEffect(() => { const t = startTodayPoll(); return () => clearInterval(t); }, []);
  const toLead = (id: number) => { leads.refresh(); setTab('leads'); setOpen(id); };
  const who = (id?: number | null) => id == null ? undefined : (leads.data || []).find(x => x.id === id) || leads.more.find(x => x.id === id);
  const d = DEALS.find(x => x.id === (tab === 'board' ? pick.deal : open)), lead = tab === 'leads' ? who(open) : tab === 'board' ? who(pick.lead) : undefined;
  if (q.get('view') === 'buttons') return <Buttons />;
  return <Frame title={TITLE[tab]} onAdd={() => openAdd(tab === 'calls' ? { kind: 'callback' } : tab === 'appraisal' ? { kind: 'appraisal' } : tab === 'listed' ? { kind: 'listed' } : tab === 'sold' ? { kind: 'sold' } : { kind: 'lead', side: 'seller' })} onBack={tab === 'calls' && cnav.view === 'call' ? () => setNav({ view: 'list' }) : undefined}
    actions={tab === 'leads' ? <HeadButton icon="filter" label="Filter" /> : tab === 'calls' ? <CallProgress /> : null}
    side={<><Brand />
      <NavItem icon="phone" label="Calls" on={tab === 'calls'} onClick={() => go('calls')} />
      <NavItem icon="appr" label="Pipeline" on={tab === 'board'} onClick={() => go('board')} />
      <NavItem label="Leads" sub on={tab === 'leads'} onClick={() => go('leads')} />
      <NavItem label="Appraisals" sub on={tab === 'appraisal'} onClick={() => go('appraisal')} />
      <NavItem label="Listings" sub on={tab === 'listed'} onClick={() => go('listed')} />
      <NavItem label="Sold" sub on={tab === 'sold'} onClick={() => go('sold')} />
      <NavItem icon="house" label="Stock" /><NavItem icon="mail" label="Card drops" /><NavItem icon="msg" label="Messages" /><NavItem icon="chart" label="Stats" />
      <Grow />
      <NavItem icon="gear" label="Colours" onClick={() => setEdit(!edit)} />
      <NavItem icon="back" label="Old version" onClick={() => { location.href = '../index.html' + (new URLSearchParams(location.search).get('demo') ? '#demo' : ''); }} />
    </>}
    panel={lead ? <LeadPanel l={lead} store={leads} onClose={() => { setOpen(null); setPick({}); }} /> : tab !== 'calls' && tab !== 'leads' && d && <PersonPanel d={d} onClose={() => { setOpen(null); setPick({}); }} />}>
    {edit && <ColourEditor onClose={() => setEdit(false)} />}
    <AddHost allTags={[...new Set((leads.data || []).flatMap(x => x.tags || []))].sort()} onOpenLead={toLead}
      onDone={w => { if (w === 'callback') refreshCalls(); else { leads.refresh(); if (w !== 'lead') loadPipe(); } }} />
    {msg && <Toast text={msg.m} act={msg.a} onDone={() => setMsg(null)} />}
    {tab === 'calls' ? <CallsScreen onLead={toLead} /> : tab === 'board' ? (leads.data ? <Board store={leads} pick={pick} setPick={setPick} onGo={go} /> : leads.signedOut ? <Empty line="Signed out" action="Sign in" onClick={() => { location.href = '../index.html'; }} /> : leads.error ? <Empty line={leads.error} action="Retry" onClick={() => location.reload()} /> : <Skeleton rows={8} />) : tab === 'leads' ? (leads.data ? <LeadsList leads={leads.data} open={open} setOpen={setOpen} /> : leads.signedOut ? <Empty line="Signed out" action="Sign in" onClick={() => { location.href = '../index.html'; }} /> : leads.error ? <Empty line={leads.error} action="Retry" onClick={() => location.reload()} /> : <Skeleton rows={8} />) : <PipelineList stage={tab} open={open} setOpen={setOpen} />}
  </Frame>;
}
