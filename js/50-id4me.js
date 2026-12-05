// iD4me, faster (5 Dec, HAY-7, Hayden: "i dont want to have to log in every single time. we need a faster way of verifying").
// 1. One iD4me tab, reused. The old button opened with noopener, which makes a brand new tab every tap. Now every tap
//    goes back to the same iD4me tab (still logged in, still on its search page) and only opens a fresh one if it was closed.
// 2. The number fills itself in. Copy the number on iD4me, come back, and it is already in the box with Save ready.
//    Works where the browser lets a page read what you copied (Chrome, Edge, Android); elsewhere you paste as before.
// Still one home at a time by hand: no bulk checking through their website. Logging in stays on iD4me (we never hold the password).
let id4trip50 = null;   // { addr, at } while a lookup is under way
function id4open50(){
  let w = null; try { w = window.open('', 'id4me2'); } catch {}   // new name: a tab left on the old wrong address (id4me.com.au) is not reused
  if (!w) { window.open(ID4ME8, '_blank'); return; }
  try { if (!w.location.href || w.location.href === 'about:blank') w.location.href = ID4ME8; } catch { /* already on iD4me */ }
  try { w.focus(); } catch {}
}
function id4trip50start(addr){ id4trip50 = { addr: (addr || '').trim(), at: Date.now() }; }
// Coming back from iD4me: if what was copied looks like a phone number, put it in the box
async function id4back50(){
  const t = id4trip50; if (!t || Date.now() - t.at > 20 * 60e3) return;
  const f = $('#ec_phone'); if (!f || !navigator.clipboard?.readText) return;
  let s = ''; try { s = (await navigator.clipboard.readText() || '').trim(); } catch { return; }
  if (!s || s === t.addr || s.length > 40) return;
  const d = s.replace(/\D/g, '').replace(/^61(\d{9})$/, '0$1');
  if (!/^0[2-478]\d{8}$/.test(d) || phoneProblem(s)) return;
  if (f.value.replace(/\D/g, '') === d) return;
  f.value = fmtPh2(d); f.classList.remove('bad2'); f.classList.add('id4fill50'); setTimeout(() => f.classList.remove('id4fill50'), 1600);
  id4trip50 = null; $('#ec_go')?.focus(); toast('Number filled in from iD4me. Tap Save');
}
window.addEventListener('focus', () => setTimeout(id4back50, 150));
document.addEventListener('visibilitychange', () => { if (!document.hidden) setTimeout(id4back50, 150); });

// Needs a number list
window.nnId8 = async function(id){ id4open50(); const r = (S.nn8rows || []).find(x => x.property_id === id);
  await nnCopy8(id); id4trip50start(r ? [r.street_address, r.suburb].filter(Boolean).join(', ') : ''); nnAdd8(id);
  toast('Address copied. Copy the number on iD4me and it fills in here'); };
// Call screen (old number)
window.id4me38 = async function(pid){ id4open50(); const r = queue().find(x => x.property_id === pid);
  await copyAddr(pid); id4trip50start(r ? [r.street_address, r.suburb].filter(Boolean).join(', ') : '');
  S.ecFrom = null; S.ecFromSearch = false; editContact2(pid);
  setTimeout(() => { const f = $('#ec_phone'); if (f){ f.focus(); f.select(); } }, 80);
  toast('Address copied. Copy the number on iD4me and it fills in here'); };
