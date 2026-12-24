// Follow ups due (js/04 checkReminders, js/06 appraisal reminders, js/14 the corner button): checks on opening, every
// 5 minutes and when the app comes back. Follow ups due today or late, call backs due now, appraisals in the next day.
// Each item counts once a day (the current app's remind_seen_v1, shared); a small orange phone button with the count
// sits in the corner (not on Leads, where they already show), and tapping it opens the first due lead. With permission,
// the computer or phone also shows its own notification while the app is in the background.
import { mo, out } from './motion';
import * as stylex from '@stylexjs/stylex';
import { useEffect, useState } from 'react';
import { color, size, space } from '../tokens.stylex';
import { Icon } from './parts';
import { isDemo, todayKey, type Raw } from '../live';
import { people } from '../calls/logic';

const KEY = 'remind_seen_v1';
const seenGet = () => { try { const o = JSON.parse(localStorage.getItem(KEY) || '{}'); return o.d === todayKey() ? o : { d: todayKey(), k: {} }; } catch { return { d: todayKey(), k: {} }; } };
const seenSet = (o: Raw) => { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch { /* private */ } };
type Item = { k: string; title: string; sub: string; lead?: number };
function due(leads: Raw[], callbacks: Raw[], pipe: Raw[]): Item[] { const now = Date.now(), t = todayKey(), out: Item[] = [];
  leads.forEach(l => { if (l.follow_up && l.follow_up <= t && !/closed|do not contact|listing won/i.test(l.status || '')) out.push({ k: 'l' + l.id + ':' + l.follow_up, title: l.name || l.address || 'Lead', sub: l.follow_up < t ? 'Follow up late' : 'Follow up due today', lead: l.id }); });
  callbacks.forEach(c => { if (c.callback_at && new Date(c.callback_at).getTime() <= now + 5 * 60e3) out.push({ k: 'c' + c.property_id + ':' + c.callback_at, title: people(c.owner_name)[0] || c.street_address || 'Call back', sub: 'Call back' }); });
  pipe.forEach(x => { if (x.stage !== 'appraisal' || !x.appt_at) return; const tt = new Date(x.appt_at).getTime(); if (tt < now - 3600e3 || tt - now > 30 * 3600e3) return; out.push({ k: 'a' + x.property_id + ':' + x.appt_at, title: 'Appraisal', sub: [x.street_address, x.suburb].filter(Boolean).join(', ') }); });
  return out; }

export function Reminders({ leads, callbacks, pipe, hide, onOpen }: { leads: Raw[]; callbacks: Raw[]; pipe: Raw[]; hide: boolean; onOpen: (leadId: number | null) => void }) {
  const [items, setItems] = useState<Item[]>([]);
  useEffect(() => { if (isDemo()) return; const check = () => { const seen = seenGet(), now = Date.now(), fresh = due(leads, callbacks, pipe).filter(i => !(seen.k[i.k] > now)); if (!fresh.length) return;
      fresh.forEach(i => { seen.k[i.k] = now + 20 * 3600e3; }); seenSet(seen); setItems(x => [...x, ...fresh.filter(f => !x.some(y => y.k === f.k))]);
      try { if ('Notification' in window && Notification.permission === 'granted' && document.hidden) { const n = new Notification(fresh.length === 1 ? fresh[0].title : `${fresh.length} follow ups due`, { body: fresh.slice(0, 3).map(i => i.title + ': ' + i.sub).join('\n'), tag: 'prospect-remind' }); n.onclick = () => { window.focus(); n.close(); }; } } catch { /* not allowed */ } };
    const t0 = window.setTimeout(check, 4000), t = window.setInterval(check, 5 * 60e3), v = () => { if (!document.hidden) check(); };
    document.addEventListener('visibilitychange', v); return () => { clearTimeout(t0); clearInterval(t); document.removeEventListener('visibilitychange', v); }; }, [leads, callbacks, pipe]);
  if (!items.length || hide) return null;
  const n = items.length, first = items.find(i => i.lead != null);
  return <button ref={out.pill} {...stylex.props(s.btn, mo.ask)} aria-label={`${n} follow up${n === 1 ? '' : 's'} due, call them`} data-tip={`${n} follow up${n === 1 ? '' : 's'} due`} onClick={() => { setItems([]); onOpen(first ? first.lead! : null); }}><Icon name="phone" px={16} />{n}</button>;
}
const s = stylex.create({
  btn: { position: 'fixed', right: space.s5, bottom: { default: space.s5, '@media (max-width: 700px)': 'calc(66px + env(safe-area-inset-bottom))' }, zIndex: 30, height: '48px', paddingInline: space.s4, display: 'flex', alignItems: 'center', gap: space.s2, borderWidth: 0, backgroundColor: { default: color.later, ':hover': color.laterText }, color: color.onColour, fontSize: size.md, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' },
});
