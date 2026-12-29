// QR codes (js/19): on a computer, sending a text shows a code that opens it on your phone ready to send, and phone
// setup shows a code that opens the steps on your phone with your link in. Apple and Android cameras both read these.
import * as stylex from '@stylexjs/stylex';
import { B, Foot, Bit } from '../next/pop';
import { useDeferredValue, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { isNext } from '../next/look';
import { fmtPh } from '../phone';
import qrcode from 'qrcode-generator';
import { color, size, space } from '../tokens.stylex';
import { Sheet } from './parts';
import { toast } from '../live';

export const desk = () => !matchMedia('(pointer:coarse)').matches && !/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent);
const mac = () => /Macintosh/.test(navigator.userAgent);
export function qrSvg(text: string, px = 6) { const q = qrcode(0, 'L'); q.addData(text, 'Byte'); q.make(); return q.createSvgTag({ cellSize: px, margin: 3, scalable: true }); }
const intl = (p: string) => { const d = String(p || '').replace(/[^\d+]/g, ''); return d.startsWith('+') ? d : /^0\d{9}$/.test(d) ? '+61' + d.slice(1) : d; };
export const QR = ({ text }: { text: string }) => <div {...stylex.props(s.code)} role="img" aria-label="QR code" dangerouslySetInnerHTML={{ __html: qrSvg(text) }} />;

// every sms link in the app goes through here: on a phone it opens Messages, on a computer it shows the code
export function sendSms(u: string) { if (!desk()) { location.href = u; return; } dispatchEvent(new CustomEvent('v2smsqr', { detail: u })); }
type Home = { address?: string; suburb?: string; url?: string; photo?: string | null; price?: string };
export function SmsQRHost({ who, homes }: { who?: (phone: string) => string | undefined; homes?: () => Home[] }) {
  const [u, setU] = useState<string | null>(null);
  useEffect(() => { const f = (e: Event) => setU((e as CustomEvent).detail);
    const click = (e: MouseEvent) => { const a = (e.target as HTMLElement)?.closest?.('a[href^="sms:"]') as HTMLAnchorElement | null; if (!a || !desk()) return; e.preventDefault(); setU(a.getAttribute('href')); };
    addEventListener('v2smsqr', f); document.addEventListener('click', click, true); return () => { removeEventListener('v2smsqr', f); document.removeEventListener('click', click, true); }; }, []);
  if (!u) return null;
  const m = u.match(/^sms:([^?&]*)(?:[?&]+body=(.*))?$/i) || [], ph = decodeURIComponent(m[1] || ''), body = m[2] ? decodeURIComponent(m[2]) : '';
  return isNext() ? <TextBox key={u} ph={ph} start={body} name={who?.(ph)} homes={homes?.() || []} onClose={() => setU(null)} /> : <Sheet title="Send it from your phone" onClose={() => setU(null)}>
    <Bit c="np-qr" {...stylex.props(s.wrap)}><QR text={`SMSTO:${intl(ph)}:${body}`} /></Bit>
    <Foot {...stylex.props(s.pair)}>
      {mac() && <B k="no" {...stylex.props(s.btn)} onClick={() => { location.href = u; }}>Open Messages on this Mac</B>}
      <B k="no" {...stylex.props(s.btn)} onClick={() => navigator.clipboard.writeText(body).then(() => toast('Text copied'), () => toast(body))}>Copy the text</B>
      <B k="go" {...stylex.props(s.btn, s.blue)} onClick={() => setU(null)}>Done</B></Foot>
  </Sheet>;
}
// Every ready made text on a computer (Hayden, 29 Dec): the message as they'll get it, typed over right there, with the home's photo
// under it, and the code to send it from the phone beside it. The code follows the words.
function TextBox({ ph, start, name, homes, onClose }: { ph: string; start: string; name?: string; homes: Home[]; onClose: () => void }) {
  const [t, setT] = useState(start), box = useRef<HTMLTextAreaElement>(null), slow = useDeferredValue(t), home = homes.find(h => h.url && t.includes(h.url)) || homes.find(h => h.address && t.includes(h.address)), [ok, setOk] = useState(true);
  useLayoutEffect(() => { const b = box.current; if (!b) return; const fit = () => { b.style.setProperty('height', '0', 'important'); b.style.setProperty('height', b.scrollHeight + 'px', 'important'); }; fit(); let w = b.offsetWidth; const o = new ResizeObserver(() => { if (b.offsetWidth !== w) { w = b.offsetWidth; fit(); } }); o.observe(b); const id = requestAnimationFrame(fit); return () => { o.disconnect(); cancelAnimationFrame(id); }; }, [t]);
  useEffect(() => { if (!start) box.current?.focus(); }, [start]);
  return <Sheet title={`Text ${name || fmtPh(ph) || 'them'}`} w={640} onClose={onClose}>
    <div className="np-tx"><div className="np-txm"><label className="np-bub"><textarea ref={box} rows={1} value={t} aria-label="Message" placeholder="Message" onChange={e => setT(e.target.value)} />
        {home && ok && home.photo && <span className="np-prev"><img src={home.photo} alt="" onError={() => setOk(false)} /><span><b>{[home.address, home.suburb].filter(Boolean).join(', ')}</b><small>dignam.com.au</small></span></span>}</label></div>
      <div className="np-txq"><QR text={`SMSTO:${intl(ph)}:${slow}`} /><b>Scan to send</b><small>{fmtPh(ph) || ph}</small></div></div>
    <Foot>{mac() && <B k="no" onClick={() => { location.href = `sms:${ph}?body=${encodeURIComponent(t)}`; }}>Open Messages</B>}<B k="no" onClick={() => navigator.clipboard.writeText(t).then(() => toast('Copied'), () => toast(t))}>Copy</B><B onClick={onClose}>Done</B></Foot></Sheet>; }
const s = stylex.create({
  wrap: { display: 'grid', placeItems: 'center', padding: space.s4, backgroundColor: color.surface },
  code: { width: '220px', height: '220px', backgroundColor: color.onColour, color: color.bg },
  pair: { display: 'flex', gap: '2px' },
  btn: { flex: '1 1 0', height: '44px', borderWidth: 0, backgroundColor: { default: color.raised2, ':hover': color.raised3 }, color: color.text1, fontSize: size.sm, fontWeight: 600, fontFamily: 'inherit', cursor: 'pointer' },
  blue: { backgroundColor: { default: color.accent, ':hover': color.accentHover }, color: color.onColour },
});
