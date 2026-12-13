// iD4me (js/50, HAY-7): one iD4me tab, reused, so you stay logged in. The address is copied on the way out; copy the
// number on iD4me and, coming back, it fills the phone box by itself (where the browser lets a page read the clipboard).
// One home at a time by hand: no bulk checking through their website, and we never hold the iD4me password.
import { toast } from '../live';
import { phoneProblem } from '../ui/addperson';
export const ID4ME = 'https://id4me.me/';
let trip: { addr: string; at: number } | null = null;
export async function copyText(t: string) {
  try { await navigator.clipboard.writeText(t); } catch { const ta = document.createElement('textarea'); ta.value = t; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); } catch { /* old browser */ } ta.remove(); } }
export async function openId4me(addr: string) {
  let w: Window | null = null; try { w = window.open('', 'id4me2'); } catch { /* blocked */ }
  if (!w) window.open(ID4ME, '_blank');
  else { try { if (!w.location.href || w.location.href === 'about:blank') w.location.href = ID4ME; } catch { /* already on iD4me */ } try { w.focus(); } catch { /* */ } }
  await copyText(addr); trip = { addr: addr.trim(), at: Date.now() };
  toast('Address copied. Copy the number on iD4me and it fills in here'); }
// called when the page comes back into view with a phone box open: a phone number on the clipboard is handed over
export async function numberFromId4me(): Promise<string | null> {
  const t = trip; if (!t || Date.now() - t.at > 20 * 60e3 || !navigator.clipboard?.readText) return null;
  let s = ''; try { s = ((await navigator.clipboard.readText()) || '').trim(); } catch { return null; }
  if (!s || s === t.addr || s.length > 40) return null;
  const d = s.replace(/\D/g, '').replace(/^61(\d{9})$/, '0$1');
  if (!/^0[2-478]\d{8}$/.test(d) || phoneProblem(s)) return null;
  trip = null; return d; }
