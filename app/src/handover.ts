// Hand over to another team: the same email the current app writes (js/41-teams.js hand41 and workMail41), opened in the
// work mailbox saved on this device (shared with the current app). No work mailbox saved yet: the current app sets it up.
import type { Raw } from './live';
import { toast } from './live';
import { INT, intLoad } from './integrations';
const LST: Record<string, string> = { Lead: 'Lead', 'Appraisal Booked': 'Appraisal booked', Appraisal: 'Appraisal done', Listed: 'Listed', Sold: 'Sold', Purchased: 'Purchased', 'Listed Elsewhere': 'Listed elsewhere', 'Not Ready': 'Not ready', 'Do Not Contact': 'Do not contact' };
const money = (v: number) => '$' + (v >= 1e6 ? Math.round(v / 1e4) / 100 + 'm' : Math.round(v / 1e3) + 'k');
const fmtPh = (p: string) => { const d = String(p).replace(/\D/g, ''); return d.length === 10 && d[0] === '0' ? `${d.slice(0, 4)} ${d.slice(4, 7)} ${d.slice(7)}` : p; };

export async function handOver(l: Raw) {
  const b = l.buy || {}, title = l.name || l.address || (l.phone ? fmtPh(l.phone) : '') || 'Unnamed lead';
  const addr = [l.address, l.suburb].filter(Boolean).join(', ');
  const wants = [(b.suburbs || []).join(', '), b.beds ? b.beds + '+ bed' : '', b.max ? (b.min ? money(b.min) + ' to ' : 'up to ') + money(b.max) : b.min ? 'from ' + money(b.min) : ''].filter(Boolean).join(', ');
  const line = (k: string, v?: string) => v ? `${k}: ${v}` : '';
  const day = (t: string) => { try { return new Date(t).toLocaleDateString('en-AU', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Australia/Sydney' }); } catch { return ''; } };
  const notes = (Array.isArray(l.notes) ? l.notes.slice() : []).sort((x: Raw, y: Raw) => String(x.at).localeCompare(String(y.at)))
    .map((n: Raw) => { const t = (n.body || n.text || '').trim(); return t ? (n.at ? day(n.at) + ': ' : '') + t : ''; }).filter(Boolean);
  const facts = [line('Phone', l.phone ? fmtPh(l.phone) : ''), line('Email', l.email), line('Address', addr), line('Status', LST[l.status || 'Lead'] || l.status),
    line('When they want to move', l.timeframe), line('Why they would sell', l.motivation), line('Price they hope for', l.expect_price ? money(+l.expect_price) : ''),
    line('Wants to buy', wants), line('Lead type', l.lead_type), line('Source', l.source), line('Tags', (l.tags || []).join(', '))].filter(Boolean);
  const body = ['Hi,', '', `Handing over ${title}.`, '', ...facts, ...(notes.length ? ['', 'Notes:', ...notes] : []), '', 'Thanks'].join('\n');
  const subject = `Handover: ${title}${addr ? ', ' + addr : ''}`;
  let c: Raw | null = null; try { c = JSON.parse(localStorage.getItem('workmail41') || 'null'); } catch { /* none */ }
  if (!c || !c.addr) { const x = INT.x && !INT.x.error ? INT.x : await intLoad(), w = x && x.workmail;   // saved on another device (js/76)
    if (w && w.addr) { c = { addr: w.addr, kind: w.kind || 'outlook' }; try { localStorage.setItem('workmail41', JSON.stringify(c)); } catch { /* private */ } } }
  if (!c || !c.addr) { dispatchEvent(new CustomEvent('v2workmail', { detail: () => handOver(l) })); return; }
  const su = encodeURIComponent(subject), bo = encodeURIComponent(body), phone = matchMedia('(pointer:coarse)').matches && /iPhone|iPad|Android/i.test(navigator.userAgent);
  const go = (u: string) => { if (/^https:/.test(u)) { const w = window.open(u, '_blank', 'noopener'); if (!w) location.href = u; } else location.href = u; };
  if (c.kind === 'gmail') go(`https://mail.google.com/mail/?view=cm&fs=1&authuser=${encodeURIComponent(c.addr)}&su=${su}&body=${bo}`);
  else if (phone) { go(`ms-outlook://compose?subject=${su}&body=${bo}`); setTimeout(() => { if (document.visibilityState === 'visible') go(`https://outlook.office.com/mail/deeplink/compose?subject=${su}&body=${bo}`); }, 1600); }
  else go(`https://outlook.office.com/mail/deeplink/compose?subject=${su}&body=${bo}`);
  toast(`Opening ${c.kind === 'gmail' ? 'Gmail' : 'Outlook'} as ${c.addr}`, { label: 'Change', run: () => dispatchEvent(new CustomEvent('v2workmail')) });
}
