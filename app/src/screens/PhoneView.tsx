// The Phone page (Hayden, 29 Dec): Prospect as it is on a phone, on a computer, so nobody has to test on a real one. It is the
// app itself in a frame (ui/framed.ts makes that frame act like a phone). Only on a computer that has opened ?phonepage=1.
import { useEffect, useRef, useState } from 'react';
import { Icon } from '../ui/parts';
const K = 'dp_phonepage';
try { if (new URLSearchParams(location.search).get('phonepage') === '1') localStorage.setItem(K, '{}'); } catch { /* private */ }
const saved = (): { size?: string; real?: boolean } | null => { try { return JSON.parse(localStorage.getItem(K) || 'null'); } catch { return null; } };
export const hasPhonePage = () => !!saved();

// width, height, and what the clock and the bar at the bottom take
const SIZES: Record<string, [number, number, number, number]> = { iPhone: [393, 852, 59, 34], Small: [375, 667, 20, 0], Large: [440, 956, 62, 34] };
const ROWS = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'];

export function PhoneView() {
  const [set, setSet] = useState(() => { const s = saved() || {}; return { size: SIZES[s.size || ''] ? s.size! : 'iPhone', real: !!s.real }; }), [n, again] = useState(0), [keys, setKeys] = useState(false), [fit, setFit] = useState(1);
  const room = useRef<HTMLDivElement>(null), app = useRef<HTMLIFrameElement>(null), [w, h, up, down] = SIZES[set.size], kb = keys ? (h > 700 ? 336 : 260) : 0;
  const put = (x: Partial<typeof set>) => { const v = { ...set, ...x }; setSet(v); setKeys(false); try { localStorage.setItem(K, JSON.stringify(v)); } catch { /* private */ } };
  useEffect(() => { const el = room.current!; const f = () => setFit(Math.min(1, (el.clientHeight - 24) / (h + 20), (el.clientWidth - 260) / (w + 20))); f(); const o = new ResizeObserver(f); o.observe(el); return () => o.disconnect(); }, [w, h]);
  useEffect(() => { const f = (e: MessageEvent) => { if (e.source === app.current?.contentWindow && typeof e.data?.phoneKeys === 'boolean') setKeys(e.data.phoneKeys); }; addEventListener('message', f); return () => removeEventListener('message', f); }, []);
  const [now, setNow] = useState(() => new Date()); useEffect(() => { const t = setInterval(() => setNow(new Date()), 10e3); return () => clearInterval(t); }, []);
  const pick = (label: string, items: [string, boolean, () => void][]) => <div role="radiogroup" aria-label={label}>{items.map(([t, on, go]) => <button key={t} role="radio" aria-checked={on} onClick={go}>{t}</button>)}</div>;
  return <div className="n-phn" ref={room}>
    <div className="n-phn-b" style={{ width: (w + 20) * fit, height: (h + 20) * fit }}><div className="n-phn-c" style={{ width: w, height: h, transform: `scale(${fit})`, borderRadius: up > 30 ? 54 : 8 }}>
      <iframe key={`${set.size}${set.real}${n}`} ref={app} title="Prospect on a phone" src={`./index.html?phone=${up}-${down}&look=new${set.real ? '' : '&demo=1'}`} style={{ height: h - kb }} />
      <div className="n-phn-t" style={{ height: up }}><b>{now.toLocaleTimeString('en-AU', { hour: 'numeric', minute: '2-digit', hour12: true }).replace(/\s?[ap]m/i, '')}</b>{up > 30 && <i />}<b><svg width="25" height="12" viewBox="0 0 25 12" aria-hidden="true"><rect x=".5" y=".5" width="21" height="11" rx="3.5" fill="none" stroke="currentColor" opacity=".5" /><rect x="2" y="2" width="15" height="8" rx="2" fill="currentColor" /><path d="M23 4v4" stroke="currentColor" strokeWidth="1.5" opacity=".5" /></svg></b></div>
      {keys ? <div className="n-phn-k" style={{ height: kb }} aria-hidden="true" onPointerDown={e => e.preventDefault()} onMouseDown={e => e.preventDefault()}>{ROWS.map(r => <p key={r}>{[...r].map(c => <span key={c}>{c}</span>)}</p>)}<p><span className="n-phn-s" /></p></div> : null}
      {down ? <u /> : null}</div></div>
    <div className="n-phn-o">
      {pick('Size', Object.keys(SIZES).map(s => [s, set.size === s, () => put({ size: s })]))}
      {pick('People', [['Made up people', !set.real, () => put({ real: false })], ['Real people', set.real, () => put({ real: true })]])}
      <div><button onClick={() => { setKeys(false); again(n + 1); }}><Icon name="refresh" px={16} />Start again</button></div>
    </div>
  </div>; }
