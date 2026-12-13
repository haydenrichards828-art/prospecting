// Integrations (js/76): what is on, read from the integrations server function, and the events sent out to Slack, Zapier
// and Notion as they happen. The page is screens/Integrations.tsx.
import { isDemo, send, onSent, type Raw } from './live';

const DEMO0 = () => ({ calendar: { on: false, url: null, what: ['appraisals', 'callbacks', 'followups'] }, leadform: { on: false, url: null, source: 'Website', week: 2 },
  workmail: { addr: null, kind: null }, linear: { on: true, last: new Date(Date.now() - 3600e3 * 7).toISOString(), ok: true }, dncr: { on: false } } as Raw);
let demo: Raw | null = null;
const fakeUrl = (k: string) => `https://example.invalid/integrations?${k === 'calendar' ? 'cal' : 'lead'}=demo${Math.random().toString(36).slice(2, 10)}`;
export const INT: { x: Raw | null; at: number; leads: () => Raw[] } = { x: null, at: 0, leads: () => [] };
const subs = new Set<() => void>(); export const onInt = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; }; const tell = () => subs.forEach(f => f());

export async function intCall(action: string, b: Raw = {}): Promise<Raw> {
  if (isDemo()) { await new Promise(r => setTimeout(r, 150)); const d = demo || (demo = DEMO0()), k = b.kind;
    if (action === 'on' || action === 'reset') d[k] = { ...d[k], on: true, url: fakeUrl(k) };
    if (action === 'off' && ['zapier', 'slack', 'notion'].includes(k)) d[k] = { on: false };
    else if (action === 'off') d[k] = k === 'workmail' ? { addr: null, kind: null } : { ...d[k], on: false, url: null };
    if (action === 'save') d[k] = { ...d[k], ...b.settings, ...(['zapier', 'slack', 'notion'].includes(k) ? { on: true, last: null } : {}) };
    if (action === 'test') return { ok: true };
    return JSON.parse(JSON.stringify(d)); }
  return send(action, b, { fn: 'integrations' }); }
// change something and keep what the server says is now on
export async function intDo(action: string, b: Raw = {}) { const x = await intCall(action, b); if (action !== 'test' && action !== 'fire') { INT.x = x; tell(); } return x; }
export async function intLoad() { try { INT.x = await intCall('list'); INT.at = Date.now(); } catch (e) { INT.x = { error: (e as Error).message }; } tell(); return INT.x; }

// events out as they happen; nothing waits on it (js/76 who76 and the api wrapper)
const who = (b: Raw) => { const pid = +b.property_id || 0, id = +b.id || +(b.lead && b.lead.id) || 0;
  const l = INT.leads().find(x => (id && x.id === id) || (pid && +x.property_id === pid)) || {};
  return { name: b.name || l.name || null, phone: b.phone || l.phone || null, address: [b.address || l.address, b.suburb || l.suburb].filter(Boolean).join(', ') || null } as Raw; };
const anyOn = () => { const x = INT.x || {}; return ['zapier', 'slack', 'notion'].some(k => x[k] && x[k].on); };
onSent((action, b) => { try { if (isDemo() || !anyOn()) return; let ev: string | null = null; const d = who(b);
  if (action === 'add_person' || action === 'make_lead' || action === 'econtact_lead') ev = 'lead_added';
  else if (action === 'set_appt' && b.appt_at) { ev = 'appraisal_booked'; d.when = new Date(b.appt_at).toLocaleString('en-AU', { timeZone: 'Australia/Sydney', weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }); }
  else if (action === 'set_stage' && b.stage === 'listed') ev = 'listing_won';
  else if (action === 'set_stage' && b.stage === 'sold') ev = 'sold';
  else if (action === 'lead_note' && typeof b.body === 'string' && b.body.trim()) { ev = 'note_added'; d.note = b.body.trim(); }
  if (ev) intCall('fire', { event: ev, data: d }).catch(() => {}); } catch { /* never in the way */ } });
// the current app loads this 4 seconds after opening, so events go out from the start
export function startInt() { if (!isDemo() && localStorage.getItem('dp_token')) setTimeout(() => { if (!INT.x) intLoad(); }, 4000); }
// how many are on, for the Settings row
export const intOnCount = (x: Raw | null, srv: Raw | null) => x && !x.error ? [x.calendar?.on, x.workmail?.addr, x.leadform?.on, srv?.phone, srv?.connected, x.linear?.on, x.dncr?.on].filter(Boolean).length + ' on' : '';
