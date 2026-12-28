// Live updates between devices (js/95-live.js): a change to leads, notes or the pipeline on any device makes the
// database send a signal on a channel only signed in copies of the app know the name of. The signal carries no data,
// just which part changed ("leads" or "pipe"); each open copy reads that part again. Nothing is redrawn while someone is
// typing or has a sheet open, and not while this copy's own changes are still waiting to go. Plain WebSocket
// (Supabase Realtime, Phoenix protocol). Reconnects by itself; after any gap it reads everything once.
import { isDemo, send } from './live';
import { pending } from './pipe';

const HOST = 'wss://hywtghpfhhvbygunokca.supabase.co/realtime/v1/websocket';
let ws: WebSocket | null = null, cfg: { topic: string; key: string } | null = null, ref = 0, beat = 0, wait = 1000, retry = 0, joined = false, gap = false, started = false;
const timers: Record<string, number> = {};
type Part = 'leads' | 'pipe' | 'boards';
let onPull: (t: Part) => void = () => {};

async function config() { if (cfg) return cfg;
  try { const c = JSON.parse(localStorage.getItem('dp_live') || 'null'); if (c && c.topic && c.key) return cfg = c; } catch { /* none */ }
  const r = await send('live', {}); if (!r || !r.topic || !r.key) throw new Error('no live');
  cfg = { topic: r.topic, key: r.key }; try { localStorage.setItem('dp_live', JSON.stringify(cfg)); } catch { /* private */ } return cfg; }
const put = (m: unknown) => { try { if (ws && ws.readyState === 1) ws.send(JSON.stringify(m)); } catch { /* closed */ } };
async function connect() {
  if (!localStorage.getItem('dp_token') || (ws && ws.readyState <= 1) || document.visibilityState === 'hidden') return;
  let c: { topic: string; key: string }; try { c = await config(); } catch { return later(); }
  try { ws = new WebSocket(`${HOST}?apikey=${encodeURIComponent(c.key)}&vsn=1.0.0`); } catch { return later(); }
  ws.onopen = () => { const r = String(++ref);
    put({ topic: 'realtime:' + c.topic, event: 'phx_join', payload: { config: { broadcast: { self: false, ack: false }, presence: { key: '' }, private: false } }, ref: r, join_ref: r });
    clearInterval(beat); beat = window.setInterval(() => put({ topic: 'phoenix', event: 'heartbeat', payload: {}, ref: String(++ref) }), 25000); };
  ws.onmessage = e => { let m: { event?: string; topic?: string; payload?: { status?: string; event?: string; payload?: { t?: string } } }; try { m = JSON.parse(e.data); } catch { return; }
    if (m.event === 'phx_reply' && m.topic === 'realtime:' + c.topic) {
      if (m.payload && m.payload.status === 'ok') { wait = 1000; if (!joined && gap) { dispatchEvent(new Event('v2msgs')); pull('leads'); pull('pipe'); pull('boards'); } joined = true; gap = false; }
      else { cfg = null; try { localStorage.removeItem('dp_live'); } catch { /* private */ } try { ws?.close(); } catch { /* closed */ } }
      return; }
    if (m.event === 'broadcast' && m.payload && m.payload.event === 'change') { const t = m.payload.payload && m.payload.payload.t; if (t === 'msgs') dispatchEvent(new Event('v2msgs')); else if (t === 'leads' || t === 'pipe' || t === 'boards') pull(t); } };
  ws.onclose = () => { clearInterval(beat); if (joined) gap = true; joined = false; ws = null; later(); };
  ws.onerror = () => { try { ws?.close(); } catch { /* closed */ } }; }
function later() { clearTimeout(retry); retry = window.setTimeout(connect, wait); wait = Math.min(wait * 2, 60000); }
const busy = () => /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || '') || !!document.querySelector('[role=dialog]:not(.toast),[role=menu]');
function pull(t: Part) { clearTimeout(timers[t]);
  timers[t] = window.setTimeout(() => { if (pending()) return; if (busy()) { timers[t] = window.setTimeout(() => pull(t), 1500); return; } onPull(t); }, 350); }

export function startLive(f: (t: Part) => void) { onPull = f; if (started || isDemo()) return; started = true;
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { if (!ws) { gap = true; wait = 1000; connect(); } } else if (ws) { try { ws.close(); } catch { /* closed */ } } });
  addEventListener('online', () => { wait = 1000; if (!ws) connect(); });
  window.setTimeout(connect, 2500); }
export const stopLive = () => { try { localStorage.removeItem('dp_live'); } catch { /* private */ } cfg = null; try { ws?.close(); } catch { /* closed */ } };
