import { lazy, Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { isPhone } from './ui/stack';
import { useSupportNew } from './support/send';
import { bootGap, forget, keepVisit, visitChanged } from './ui/visit';
import { toTop } from './ui/keep';
import { Frame, Brand, NavItem, Grow, MiniToggle, BottomTabs, MoreSheet, PanelPop, StepCtx, useNarrow } from './ui/parts';
import { BarButton, Tabs } from './ui/phone';
import { MateHost } from './next/share';
import { D as shareData } from './share';
import { LeadsList, LeadPanel, LeadFilterButton, leadOrder, showAdded } from './screens/Leads';
import { RowTools } from './ui/rowtools';
import { arrived, cameBack } from './ui/leave';
import { PersonPage, Stepper, RailToggle, loadHome, type StepItem } from './screens/PersonPage';
import { useLeads, whenDrained, isDemo, type Raw } from './live';
import type { Lead } from './data';
import { Empty, Skeleton } from './ui/parts';
import { Toaster } from './ui/toaster';
import { PipelineList, DealPanel, pipeOrder, pipeGroup } from './screens/Pipeline';
import { SoldList } from './screens/Sold';
import { useSales } from './sold';
import { Board, type Pick } from './screens/Board';
import { AddHost, openAdd } from './ui/addperson';
import { TextHost } from './ui/textsheet';
import { SoldHost } from './ui/soldsheet';
import { LaterHost, openLater } from './ui/later';
import { refreshCalls, useCalls, callsStart } from './calls/store';
import { Reminders } from './ui/reminders';
import { known } from './calls/openhomes';
import { startLive, stopLive } from './realtime';
import { loadPipe, usePipe, pName } from './pipe';
import { Buttons } from './screens/Buttons';
import { CallsScreen, CallProgress } from './screens/Calls';
import { useNav, setNav, startTodayPoll } from './calls/store';
import { ScheduledTexts } from './screens/Messages';
import { tabFocus } from './messages/store';
import { PhoneView, hasPhonePage } from './screens/PhoneView';
import { SettingsScreen } from './screens/Settings';
import { StatsScreen } from './screens/Stats';
import { SupportScreen } from './screens/Support';
import { SignIn, needsSignIn } from './screens/SignIn';
import { StockScreen, StockFilterButton, openStock } from './screens/Stock';
import { SearchBox, SearchResults } from './screens/Search';
import { ColourEditor } from './screens/ColourEditor';
import { DropsBar } from './drops/bar';
import { WhoseButton } from './tasks/who';
import { INT, startInt } from './integrations';
import { WorkmailHost } from './screens/Integrations';
import { SmsQRHost } from './ui/qr';
import { useBoards, loadBoards, PENDING, alerts as taskAlertCount } from './tasks/store';
const TasksScreen = lazy(() => import('./screens/Tasks').then(m => ({ default: m.TasksScreen })));
const DropsScreen = lazy(() => import('./screens/Drops').then(m => ({ default: m.DropsScreen })));
import { applyColours } from './colours';
import { preloadAll } from './preload';
import { Waiting } from './ui/waiting';
import './next/next.css';
import { isNext, useNext } from './next/look';
import { countF, dealFits, useF } from './next/filter';
import { NextBar, PipeMenu, Wrap } from './next/Bar';
import { NextList, StepKeys } from './next/Person';

type Tab = 'calls' | 'board' | 'leads' | 'appraisal' | 'listed' | 'sold' | 'lost' | 'messages' | 'settings' | 'stats' | 'stock' | 'support' | 'drops' | 'tasks' | 'phone';
const TITLE: Record<Tab, string> = { calls: 'Calls', board: 'Pipeline', leads: 'Leads', appraisal: 'Appraisals', listed: 'Listings', sold: 'Sold', lost: 'Lost', messages: 'Scheduled texts', settings: 'Settings', stats: 'Stats', stock: 'Stock', support: 'Support', drops: 'Card drops', tasks: 'Tasks', phone: 'Phone' };

// who was open on each screen, for the hour (ui/visit.ts)
type Spot = { p: Pick; back: Tab | null };
const PIPE: Tab[] = ['board', 'leads', 'appraisal', 'listed', 'sold', 'lost'];
const V: { tab: Tab | null; spots: Partial<Record<Tab, Spot>>; pipe: Tab; sq: string } = { tab: null, spots: {}, pipe: 'board', sq: '' };
let lapse: ((g: number) => void) | null = null;
keepVisit('app', { get: () => V, set: (v: Partial<typeof V>) => { Object.assign(V, v); }, reset: g => { const s = V.tab && V.spots[V.tab]; if (s?.back) V.tab = s.back; V.spots = {}; V.sq = ''; if (g === 2) { V.tab = 'calls'; V.pipe = 'board'; } lapse?.(g); } });

export default function App() {
  const q = new URLSearchParams(location.search);
  // a reload stays on the screen you were on (Hayden, 14 Dec): the tab lives in the address and in this browser
  const [tab, setTab] = useState<Tab>(() => { let t = q.get('tab'); if (bootGap && V.tab) t = V.tab; if (!t) try { t = localStorage.getItem('dp_tab'); } catch { /* */ } return t && t in TITLE && (t !== 'phone' || (hasPhonePage() && !isPhone())) ? t as Tab : 'calls'; });
  // the phone's back steps through history and brings back that entry's address, so the tab is written in again after it
  const tabNow = useRef(tab); tabNow.current = tab;
  useEffect(() => { const f = () => { try { const u = new URL(location.href); if (u.searchParams.get('tab') !== tabNow.current) { u.searchParams.set('tab', tabNow.current); history.replaceState(history.state, '', u); } } catch { /* */ } }; addEventListener('popstate', f); return () => removeEventListener('popstate', f); }, []);
  useEffect(() => { try { localStorage.setItem('dp_tab', tab); const u = new URL(location.href); if (u.searchParams.get('tab') !== tab) { u.searchParams.set('tab', tab); history.replaceState(history.state, '', u); } } catch { /* */ } }, [tab]);
  useEffect(() => { applyColours(); }, []);
  useEffect(() => { const f = () => setEdit(true); addEventListener('v2colours', f); return () => removeEventListener('v2colours', f); }, []);
  const [more, setMore] = useState(false), [edit, setEdit] = useState(false), [sq, setSq] = useState(() => V.tab === tab ? V.sq : ''), prevTab = useRef<Tab>('calls');
  const searching = !!sq.trim();
  // what is open beside the list: a person (lead) and, from the pipeline, the deal they were opened from
  const [pick, setPick] = useState<Pick>(() => V.tab === tab ? V.spots[tab]?.p || {} : {});
  const pipeAt = useRef<Tab>(V.pipe); if (PIPE.includes(tab)) pipeAt.current = tab;   // Pipeline on a phone goes back to the view you left
  // back at the list: whoever you just had open is lit for a moment, so you never have to find your place again (Hayden, 25 Dec)
  const lastPick = useRef<{ p: Pick; tab: Tab }>({ p: {}, tab });
  useLayoutEffect(() => { const w = lastPick.current; lastPick.current = { p: pick, tab }; if (w.tab !== tab || pick.lead || pick.deal || !(w.p.lead || w.p.deal) || !['leads', 'appraisal', 'listed', 'sold', 'lost'].includes(tab)) return;
    cameBack(tab === 'leads' ? [`lead-${w.p.lead}`] : [!!w.p.deal && `deal-${w.p.deal}`, !!w.p.lead && `lead-${w.p.lead}`]); }, [pick, tab]);
  // HAY-147 (Hayden, 25 Dec): someone opened from the board goes back to the board, not to the Leads list it opened in
  const backTo = useRef<Tab | null>(V.tab === tab ? V.spots[tab]?.back || null : null);
  useEffect(() => { V.tab = tab; V.pipe = pipeAt.current; V.sq = sq; if (pick.lead || pick.deal) V.spots[tab] = { p: pick, back: backTo.current }; else delete V.spots[tab]; visitChanged(); }, [tab, pick, sq]);
  useEffect(() => { lapse = () => { backTo.current = null; pipeAt.current = V.pipe; setPick({}); setSq(''); if (V.tab) setTab(V.tab); }; return () => { lapse = null; }; }, []);
  const go = (t: Tab) => { backTo.current = null; if (t === 'support') prevTab.current = tab; tabFocus(t); setTab(t); setPick({}); setSq(''); };
  // pressed in the menu: a screen comes back as you left it, and the one you're already on goes to its start
  const press = (t: Tab) => { if (t === tab && !sq.trim()) { go(t); forget(t); toTop(); if (t === 'calls') callsStart(); return; } const s = t === tab ? undefined : V.spots[t]; go(t); if (s) { backTo.current = s.back; setPick(s.p); } };
  useEffect(() => { const f = (e: Event) => go((e as CustomEvent).detail); addEventListener('v2tab', f); return () => removeEventListener('v2tab', f); }, []);
  useEffect(() => { const f = () => setSq(''); addEventListener('v2clearsearch', f); return () => removeEventListener('v2clearsearch', f); }, []);
  const [pShut, setPShut] = useState(() => { try { return localStorage.getItem('dp_pshut') === '1'; } catch { return false; } });
  useBoards(); const taskAlerts = taskAlertCount(), supNew = useSupportNew(isNext());
  useEffect(() => { const f = () => { setPick({}); go('tasks'); }; addEventListener('v2gotasks', f); return () => removeEventListener('v2gotasks', f); });
  const leads = useLeads(), cnav = useNav(), pipe = usePipe(), cnavCalls = useCalls();
  // on a call: anyone from a call list, or on the new screens a buyer from an open home list too
  const buyers = isNext() && cnav.elist != null, inCall = buyers ? cnav.ohd != null : cnav.view === 'call', outCall = () => setNav(buyers ? { ohd: null } : { view: 'list' });
  const allLeads = useMemo(() => leads.all(), [leads.data, leads.more]);   // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { const t = startTodayPoll(); return () => clearInterval(t); }, []);
  useEffect(() => { known.listings = leads.listings; }, [leads.listings]);
  useEffect(() => { INT.leads = () => [...(leads.data || []), ...leads.more].map(l => leads.raw(l.id) || l) as Raw[]; });
  useEffect(() => { startInt(); }, []);
  useEffect(() => { startLive(t => { if (t === 'leads') leads.refresh(); else if (t === 'boards') loadBoards(); else loadPipe(); }); whenDrained(() => { lref.current.refresh(); loadPipe(); loadBoards(); }); });
  // 14 Dec: once the app is open, every other screen's data and code is read in the background (see preload.ts)
  const lref = useRef(leads); lref.current = leads;
  useEffect(() => { if (leads.data) preloadAll(() => ({ leads: [...(lref.current.data || []), ...lref.current.more] as unknown as Raw[], rows: cnavCalls.rows || [] })); }, [!!leads.data]);   // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { const f = (e: Event) => { const d = (e as CustomEvent).detail; if (d && typeof d === 'object') { toLead(d.id); backTo.current = d.back; } else toLead(d); }; addEventListener('v2lead', f); return () => removeEventListener('v2lead', f); });
  // a home for sale, opened from a person: Back returns to them
  useEffect(() => { const f = (e: Event) => { const id = (e as CustomEvent).detail as number, t = tab, p = pick, b = backTo.current; openStock(id, () => { tabFocus(t); setTab(t); setPick(p); backTo.current = b; }); setSq(''); tabFocus('stock'); setTab('stock'); setPick({}); }; addEventListener('v2stock', f); return () => removeEventListener('v2stock', f); });
  const toLead = (id: number) => { backTo.current = null; leads.refresh(); setSq(''); setTab('leads'); setPick({ lead: id }); };
  const who = (id?: number | null) => id == null ? undefined : (leads.data || []).find(x => x.id === id) || leads.more.find(x => x.id === id);
  const lead = tab === 'calls' || tab === 'messages' || tab === 'settings' || tab === 'stats' || tab === 'support' || tab === 'drops' || tab === 'tasks' || tab === 'phone' ? undefined : who(pick.lead), dealRow = !lead && pick.deal ? pipe.find(x => x.property_id === pick.deal) : undefined;
  const close = () => { const b = backTo.current; backTo.current = null; setPick({}); if (b) { tabFocus(b); setTab(b); } };
  // 17 Dec (board A): on a computer a person opened from Leads, Appraisals, Listings or Sold fills the screen, the house beside them
  useSales(tab === 'sold');   // the arrows go through Sold in the order it really sold
  const narrow = useNarrow(), paged = !narrow && !searching && (lead || dealRow) && (['leads', 'appraisal', 'listed', 'sold', 'lost'].includes(tab) || (isNext() && tab === 'stock'));   // new screens: a buyer opened from a home gets their whole page, and Back returns to the home
  // 24 Dec: a phone opens them as a page over the list, and its arrows step through the same order
  // a person open full screen on a computer: Backspace or Escape goes back to where you came from (HAY-147)
  useEffect(() => { if (!paged) return; const k = (e: KeyboardEvent) => { if ((e.key === 'Backspace' || e.key === 'Escape') && !e.metaKey && !e.ctrlKey && !e.altKey && !(e.target as HTMLElement).closest?.('input,textarea,select,[contenteditable=true],[contenteditable=""],[role=dialog],[role=menu]')) { e.preventDefault(); close(); } };
    addEventListener('keydown', k); return () => removeEventListener('keydown', k); });
  const inList = !searching && !!(lead || dealRow) && ['leads', 'appraisal', 'listed', 'sold', 'lost'].includes(tab), stepping = paged || (narrow && inList);
  const next = useNext(); useF();
  // a computer has one size for everything you read, 14 (30 Dec): the 13s in Settings, its pop ups and a task's panel follow
  useLayoutEffect(() => { const r = document.documentElement.style; if (next && !narrow) r.setProperty('--t-sm', '14px'); else r.removeProperty('--t-sm'); }, [next, narrow]);
  const live: [Pick, StepItem][] = !stepping || tab === 'stock' ? [] : tab === 'leads' ? leadOrder(leads.data || []).map(l => [{ lead: l.id }, { name: l.name, sub: [l.address, l.suburb].filter(Boolean).join(', '), group: l.group, late: l.group === 'Overdue' }])
    : pipeOrder(pipe, tab).filter(x => !next || !countF(tab) || dealFits(tab, x, who(leads.all().find(l => x.lead_id ? l.id === x.lead_id : l.property_id === x.property_id)?.id ?? x.lead_id))).map(x => { const all = leads.all(), w = (x.lead_id && all.find(l => l.id === x.lead_id)) || (x.lead_id ? undefined : all.find(l => l.property_id === x.property_id)) || (x.lead_id && leads.more.find(l => l.id === x.lead_id)), g = pipeGroup(x);
      return [w ? { lead: w.id, deal: x.property_id } : { deal: x.property_id }, { name: pName(x) || 'Owner unknown', sub: [x.street_address, x.suburb].filter(Boolean).join(', '), group: g, late: g === 'Overdue' }]; });
  // HAY-148 (Hayden, 25 Dec: "how do we make it easier to move through leads"): the order is held from the moment you open someone
  // until you go back to the list. Setting a follow up used to move them to another group mid step, so Next jumped to a
  // different part of the list. Anyone added meanwhile shows on the list once you're back; anyone deleted is skipped.
  const keyOf = (o: Pick) => tab === 'leads' ? 'l' + o.lead : 'd' + o.deal, curKey = keyOf(pick), held = useRef<{ tab: Tab; keys: string[] } | null>(null);
  if (!stepping) held.current = null; else if (!held.current || held.current.tab !== tab || (!held.current.keys.includes(curKey) && live.some(([o]) => keyOf(o) === curKey))) held.current = { tab, keys: live.map(([o]) => keyOf(o)) };
  const byKey = new Map(live.map(x => [keyOf(x[0]), x] as const)), was = useRef(new Map<string, [Pick, StepItem]>());
  for (const [k, v] of byKey) was.current.set(k, v);
  const still = (k: string) => byKey.has(k) || k === curKey || (k[0] === 'l' ? !!who(+k.slice(1)) : pipe.some(x => 'd' + x.property_id === k));
  const steps = (held.current?.keys || []).filter(still).map(k => byKey.get(k) || was.current.get(k)!).filter(Boolean);
  const order: Pick[] = steps.map(x => x[0]);
  // names for the jump list, with the group they're in (Overdue, Today...)
  const stepItems: StepItem[] | undefined = !paged ? undefined : steps.map(x => x[1]);
  const at = order.findIndex(o => keyOf(o) === curKey);
  const pagePid: number | null = dealRow?.property_id ?? (lead ? (leads.raw(lead.id)?.property_id ?? (pick.deal || null)) : null);
  useEffect(() => { if (!paged || at < 0) return; for (const o of [order[at + 1], order[at - 1]]) { const pid = o?.deal ?? (o?.lead ? leads.raw(o.lead)?.property_id : null); if (pid && !isDemo()) loadHome(pid); } }, [paged, at]);   // eslint-disable-line react-hooks/exhaustive-deps
  if (q.get('view') === 'buttons') return <Buttons />;
  if (needsSignIn() || leads.signedOut) return <SignIn />;
  const leadsGate = (node: ReactNode) => leads.data ? node : leads.signedOut ? <Empty line="Signed out" action="Sign in" onClick={() => { try { localStorage.removeItem('dp_token'); } catch { /* private */ } location.reload(); }} /> : leads.error ? <Empty line={leads.error} action="Retry" onClick={() => location.reload()} /> : <Skeleton rows={8} />;
  // phones: tabs along the bottom (the Messages tab went on 29 Dec; Stock took its place)
  const pipeTabs: Tab[] = ['board', 'leads', 'appraisal', 'listed', 'sold', 'lost'], main: Tab[] = ['calls', 'stock', 'tasks', ...pipeTabs];
  const bottom = <>{narrow && <Waiting strip />}<BottomTabs items={[
    { icon: 'phone', label: 'Calls', on: tab === 'calls' && !more, onClick: () => press('calls') },
    { icon: 'board', label: 'Pipeline', on: pipeTabs.includes(tab) && !more, onClick: () => press(pipeTabs.includes(tab) ? 'board' : pipeAt.current) },
    { icon: 'check', label: 'Tasks', on: tab === 'tasks' && !more, count: taskAlerts, onClick: () => press('tasks') },
    { icon: 'house', label: 'Stock', on: tab === 'stock' && !more, onClick: () => press('stock') },
    { icon: 'more', label: 'More', on: more || !main.includes(tab), onClick: () => setMore(true) }]} /></>;
  const moreItems = [{ icon: 'letterbox', label: 'Card drops', t: 'drops' }, { icon: 'chart', label: 'Stats', t: 'stats' }, { icon: 'help', label: 'Support', t: 'support' }, { icon: 'gear', label: 'Settings', t: 'settings' }]
    .map(x => ({ icon: x.icon, label: x.label, on: tab === x.t, onClick: () => press(x.t as Tab) }))
    .concat(next ? [] : [{ icon: 'eye', label: 'Colours', on: false, onClick: () => setEdit(true) }, { icon: 'back', label: 'Old version', on: false, onClick: () => { location.href = '../index.html?old=1' + (new URLSearchParams(location.search).get('demo') ? '#demo' : ''); } }]);
  // the pipeline's five views, one tap apart on a phone (they were behind More)
  const sub = !narrow ? undefined : pipeTabs.includes(tab) ? <Tabs label="Pipeline" at={tab} onPick={t => press(t)} items={[{ v: 'board', label: 'Board' }, { v: 'leads', label: 'Leads' }, { v: 'appraisal', label: 'Appraisals' }, { v: 'listed', label: 'Listings' }, { v: 'sold', label: 'Sold' }] as { v: Tab; label: string }[]} /> : tab === 'drops' ? <DropsBar /> : undefined;
  // the new look's screens (28 Dec, next/): the same top bar on all of them, in place of the old one
  const pmenu = <PipeMenu tab={tab} store={leads} onGo={t => press(t as Tab)} />;
  const newBar = next;   // every screen, one top bar (Hayden, 29 Dec: "we need to standardise what shows up here")

  const addLabel = tab === 'tasks' ? 'New workflow' : tab === 'stock' ? 'Add a listing' : undefined, onAdd = narrow && tab === 'calls' && inCall && !next ? undefined : () => tab === 'stock' ? dispatchEvent(new Event('v2addlisting')) : tab === 'tasks' ? dispatchEvent(new Event('v2startflow')) : openAdd(tab === 'calls' ? { kind: 'callback' } : tab === 'appraisal' ? { kind: 'appraisal' } : tab === 'listed' ? { kind: 'listed' } : tab === 'sold' ? { kind: 'sold' } : { kind: 'lead', side: 'seller' });
  return <NextList.Provider value={next && paged && stepItems ? { items: stepItems, at, onGo: k => setPick(order[k]) } : null}><StepCtx.Provider value={narrow && inList && at >= 0 ? { i: at, n: order.length, name: TITLE[backTo.current || tab], onGo: k => setPick(order[k]) } : null}><Frame bar={tab === 'phone' && !searching ? () => null : newBar ? find => <NextBar tab={paged && backTo.current ? backTo.current : tab} name={TITLE[tab]} add={onAdd && { label: addLabel || 'Add a person', go: onAdd }} extra={tab === 'stock' ? <StockFilterButton /> : tab === 'drops' ? <DropsBar /> : tab === 'tasks' ? <WhoseButton /> : undefined} store={leads} open={!!paged || (tab === 'calls' && inCall && !narrow)} onBack={tab === 'stock' && paged ? close : undefined} search={find} /> : undefined} scene={searching || paged ? '' : tab} sub={sub} title={searching ? 'Search' : narrow && pipeTabs.includes(tab) ? 'Pipeline' : paged && backTo.current ? TITLE[backTo.current] : TITLE[tab]} bottom={bottom} searching={searching} search={<SearchBox q={sq} setQ={setSq} next={isNext() && !narrow} />} addLabel={addLabel} onAdd={onAdd} lead={paged && (stepItems?.length || 0) > 1 ? <RailToggle /> : undefined} onBack={paged ? close : !searching && tab === 'calls' && inCall ? outCall : undefined}
    actions={searching ? null : paged ? <Stepper i={at} n={order.length} items={stepItems} onGo={k => setPick(order[k])} /> : tab === 'stock' ? <StockFilterButton /> : tab === 'drops' ? (narrow ? null : <DropsBar />) : tab === 'leads' ? <LeadFilterButton leads={leads.data || []} /> : tab === 'calls' ? <><CallProgress />{narrow && inCall && !buyers && <BarButton last icon="more" px={22} label="More" onClick={() => dispatchEvent(new Event('v2callmore'))} />}</> : null}
    side={<><Brand />
      <NavItem icon="phone" label="Calls" on={tab === 'calls'} onClick={() => press('calls')} />
      <NavItem icon="board" label="Pipeline" on={tab === 'board' || (pShut && ['leads', 'appraisal', 'listed', 'sold', 'lost'].includes(tab))} onClick={() => press(pShut && !pipeTabs.includes(tab) ? pipeAt.current : 'board')} shut={pShut} onToggle={() => { setPShut(!pShut); try { localStorage.setItem('dp_pshut', pShut ? '' : '1'); } catch { /* */ } }}
        kidOn={next && pipeTabs.includes(tab)} onMini={next ? () => press(pipeTabs.includes(tab) ? 'board' : pipeAt.current) : undefined}   /* icons only: the lists are behind the page's title now, so no pop up; it opens the one you were last on (Hayden, 28 Dec) */
        fly={next ? undefined : [{ icon: 'users', label: 'Leads', on: tab === 'leads', onClick: () => press('leads') }, { icon: 'appr', label: 'Appraisals', on: tab === 'appraisal', onClick: () => press('appraisal') }, { icon: 'house', label: 'Listings', on: tab === 'listed', onClick: () => press('listed') }, { icon: 'check', label: 'Sold', on: tab === 'sold', onClick: () => press('sold') }]} />
      {!pShut && <NavItem label="Leads" sub on={tab === 'leads'} onClick={() => press('leads')} />}
      {!pShut && <NavItem label="Appraisals" sub on={tab === 'appraisal'} onClick={() => press('appraisal')} />}
      {!pShut && <NavItem label="Listings" sub on={tab === 'listed'} onClick={() => press('listed')} />}
      {!pShut && <NavItem label="Sold" sub on={tab === 'sold'} onClick={() => press('sold')} />}
      <NavItem icon="house" label="Stock" on={tab === 'stock'} onClick={() => press('stock')} /><NavItem icon="letterbox" label="Card drops" on={tab === 'drops'} onClick={() => press('drops')} /><NavItem icon="check" label="Tasks" on={tab === 'tasks'} count={taskAlerts} onClick={() => press('tasks')} /><NavItem icon="chart" label="Stats" on={tab === 'stats'} onClick={() => press('stats')} />
      <Grow />
      {hasPhonePage() && <NavItem icon="mobile" label="Phone" on={tab === 'phone'} onClick={() => press('phone')} />}
      <NavItem icon="help" label="Support" on={tab === 'support'} count={supNew} onClick={() => press('support')} />
      <NavItem icon="gear" label="Settings" on={tab === 'settings'} onClick={() => press('settings')} />
      <MiniToggle />
    </>}
    panel={paged ? undefined : tab === 'board' && (lead || dealRow) ? <PanelPop.Provider value={close}>{lead ? <LeadPanel l={lead} store={leads} ctx={pick.deal} onClose={close} onOpen={id => setPick({ lead: id })} /> : dealRow ? <DealPanel x={dealRow} store={leads} onClose={close} onLead={toLead} /> : null}</PanelPop.Provider> : lead ? <LeadPanel l={lead} store={leads} ctx={pick.deal} onClose={close} onOpen={id => setPick({ lead: id })} /> : dealRow && tab !== 'calls' ? <DealPanel x={dealRow} store={leads} onClose={close} onLead={toLead} /> : undefined}>
    {edit && <ColourEditor onClose={() => setEdit(false)} />}
    {more && <MoreSheet items={moreItems} onClose={() => setMore(false)} />}
    <MateHost /><AddHost allTags={[...new Set((leads.data || []).flatMap(x => x.tags || []))].sort()} onOpenLead={toLead}
      onDone={(w, r) => { if (w === 'callback') return refreshCalls(); if (r.demo) leads.put(r.demo as Lead); leads.refresh(); if (w === 'lead') { if (r.id) showAdded(r.id); } else { loadPipe(); if (r.property_id) arrived([`deal-${r.property_id}`]); } }} />
    <RowTools store={leads} scene={paged || searching ? '' : tab} />
    <SoldHost />
    <TextHost listings={leads.listings} onLater={pid => openLater(pid)} />
    <LaterHost />
    <WorkmailHost /><SmsQRHost who={ph => { const d = ph.replace(/\D/g, '').slice(-9); return d.length < 8 ? undefined : shareData.people.find(p => String(p.phone || '').replace(/\D/g, '').endsWith(d))?.name || leads.all().find(l => String(l.phone || '').replace(/\D/g, '').includes(d))?.name; }}
      homes={() => leads.listings.map(x => ({ address: x.address, suburb: x.suburb, url: x.url, photo: x.photo }))} />
    <Reminders leads={allLeads} callbacks={cnavCalls.callbacks} pipe={pipe} hide={tab === 'phone' || tab === 'leads' || (narrow && (tab === 'calls' || (tab === 'drops' && next)))} onOpen={id => { setSq(''); setTab('leads'); setPick(id != null ? { lead: id } : {}); }} />
    <Toaster />
    {!narrow && <Waiting />}
    {searching ? <SearchResults q={sq} store={leads} onLead={toLead} onListing={id => { openStock(id); go('stock'); }} onTask={(id, step) => { PENDING.open = id; PENDING.step = step; go('tasks'); setTimeout(() => dispatchEvent(new Event('v2taskspending')), 50); }} />
      : tab === 'calls' ? <CallsScreen onLead={toLead} />
      : tab === 'stock' && !paged ? leadsGate(<StockScreen store={leads} onLead={(id, home) => { if (isNext() && !narrow) openStock(home); setPick({ lead: id }); }} />)
      : tab === 'phone' ? <PhoneView />
      : tab === 'stats' ? <StatsScreen />
      : tab === 'tasks' ? <Suspense fallback={<Skeleton rows={6} />}><TasksScreen /></Suspense>
      : tab === 'drops' ? <Suspense fallback={<Skeleton rows={8} />}><DropsScreen /></Suspense>
      : tab === 'support' ? <SupportScreen from={TITLE[prevTab.current] || 'Calls'} onGo={t => go(t as Tab)} />
      : tab === 'settings' ? <SettingsScreen onGo={to => { if (to === 'booked') { go('calls'); setNav({ view: 'list' }); setTimeout(() => dispatchEvent(new Event('v2booked')), 300); } else { go('messages'); } }} />
      : tab === 'messages' ? <ScheduledTexts onBack={() => go('settings')} />
      : paged && next ? <Wrap menu={pmenu}><StepKeys i={at} n={order.length} onGo={k => setPick(order[k])} />{lead ? <LeadPanel key="lead" page l={lead} store={leads} ctx={pick.deal} onClose={close} onOpen={id => setPick({ lead: id })} /> : dealRow ? <DealPanel key={dealRow.property_id} page x={dealRow} store={leads} onClose={close} onLead={toLead} /> : null}</Wrap>
      : next && pipeTabs.includes(tab) ? leadsGate(<Wrap menu={pmenu}>{tab === 'board' ? <Board store={leads} pick={pick} setPick={setPick} onGo={t => { go(t); backTo.current = 'board'; }} /> : tab === 'leads' ? <LeadsList store={leads} leads={leads.data || []} open={pick.lead ?? null} setOpen={id => setPick(id == null ? {} : { lead: id })} /> : tab === 'sold' ? <SoldList store={leads} pick={pick} setPick={setPick} /> : <PipelineList stage={tab as 'appraisal'} store={leads} pick={pick} setPick={setPick} />}</Wrap>)
      : paged ? <div data-person="" style={{ height: '100%' }}><PersonPage list={stepItems} at={at} onGo={k => setPick(order[k])} pid={pagePid ?? (isDemo() && lead ? 900 + lead.id : null)} where={dealRow || (lead ? { street_address: lead.address, suburb: lead.suburb } : undefined)}>
          {lead ? <LeadPanel page l={lead} store={leads} ctx={pick.deal} onClose={close} onOpen={id => setPick({ lead: id })} /> : dealRow ? <DealPanel page x={dealRow} store={leads} onClose={close} onLead={toLead} /> : null}</PersonPage></div>
      : tab === 'board' ? leadsGate(<Board store={leads} pick={pick} setPick={setPick} onGo={t => { go(t); backTo.current = 'board'; }} />)
      : tab === 'leads' ? leadsGate(<LeadsList store={leads} leads={leads.data || []} open={pick.lead ?? null} setOpen={id => setPick(id == null ? {} : { lead: id })} />)
      : tab === 'sold' ? leadsGate(<SoldList store={leads} pick={pick} setPick={setPick} />)
      : leadsGate(<PipelineList stage={tab as 'appraisal'} store={leads} pick={pick} setPick={setPick} />)}
  </Frame></StepCtx.Provider></NextList.Provider>;
}
