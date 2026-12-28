// QR codes (js/19): on a computer, sending a text shows a code that opens it on your phone ready to send, and phone
// setup shows a code that opens the steps on your phone with your link in. Apple and Android cameras both read these.
import * as stylex from '@stylexjs/stylex';
import { B, Foot, Bit } from '../next/pop';
import { useEffect, useState } from 'react';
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
export function SmsQRHost() {
  const [u, setU] = useState<string | null>(null);
  useEffect(() => { const f = (e: Event) => setU((e as CustomEvent).detail);
    const click = (e: MouseEvent) => { const a = (e.target as HTMLElement)?.closest?.('a[href^="sms:"]') as HTMLAnchorElement | null; if (!a || !desk()) return; e.preventDefault(); setU(a.getAttribute('href')); };
    addEventListener('v2smsqr', f); document.addEventListener('click', click, true); return () => { removeEventListener('v2smsqr', f); document.removeEventListener('click', click, true); }; }, []);
  if (!u) return null;
  const m = u.match(/^sms:([^?&]*)(?:[?&]+body=(.*))?$/i) || [], ph = decodeURIComponent(m[1] || ''), body = m[2] ? decodeURIComponent(m[2]) : '';
  return <Sheet title="Send it from your phone" onClose={() => setU(null)}>
    <Bit c="np-qr" {...stylex.props(s.wrap)}><QR text={`SMSTO:${intl(ph)}:${body}`} /></Bit>
    <Foot {...stylex.props(s.pair)}>
      {mac() && <B k="no" {...stylex.props(s.btn)} onClick={() => { location.href = u; }}>Open Messages on this Mac</B>}
      <B k="no" {...stylex.props(s.btn)} onClick={() => navigator.clipboard.writeText(body).then(() => toast('Text copied'), () => toast(body))}>Copy the text</B>
      <B k="go" {...stylex.props(s.btn, s.blue)} onClick={() => setU(null)}>Done</B></Foot>
  </Sheet>;
}
const s = stylex.create({
  wrap: { display: 'grid', placeItems: 'center', padding: space.s4, backgroundColor: color.surface },
  code: { width: '220px', height: '220px', backgroundColor: color.onColour, color: color.bg },
  pair: { display: 'flex', gap: '2px' },
  btn: { flex: '1 1 0', height: '44px', borderWidth: 0, backgroundColor: { default: color.raised2, ':hover': color.raised3 }, color: color.text1, fontSize: size.sm, fontWeight: 600, fontFamily: 'inherit', cursor: 'pointer' },
  blue: { backgroundColor: { default: color.accent, ':hover': color.accentHover }, color: color.onColour },
});
