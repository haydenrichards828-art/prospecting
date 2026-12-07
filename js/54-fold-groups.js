// ---------- Fold up groups (HAY-45) ----------
// The group bars on Leads, Appraisals and Listings (Overdue, Today, Next 7 days, Later, No date) open and close
// with a tap, so the list looks less busy. Overdue, Today and the top group start open, the rest start closed; each choice is
// remembered on this device. The bar keeps its count and gets a chevron that turns when open.
(function(){
const KEY = 'fold45', OPEN0 = { Overdue: 1, Today: 1 };
let st = {}; try { st = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch {}
const name = bar => (bar.querySelector('b') || {}).textContent || '';
const key = bar => (bar.classList.contains('gh44') ? S.pst || 'pipe' : 'leads') + ':' + name(bar);   // each page remembers its own
const isOpen = bar => { const k = key(bar); return k in st ? !!st[k] : !!OPEN0[name(bar)] || !bar.parentElement.querySelector('.lgb3, .gh44') || bar.parentElement.querySelector('.lgb3, .gh44') === bar; };   // the top group starts open too
const BAR = '.ltab3 .lgb3, .ltab3 .lt3.gh44';
function fold(bar){ const open = isOpen(bar);
  bar.classList.add('f45'); bar.classList.toggle('shut45', !open); bar.setAttribute('role', 'button'); bar.tabIndex = 0; bar.setAttribute('aria-expanded', open);
  if (!bar.querySelector('.cv45')) (bar.classList.contains('gh44') ? bar.firstElementChild : bar).insertAdjacentHTML('beforeend', `<span class="cv45" aria-hidden="true">${ic2('chev', 16)}</span>`);
  for (let r = bar.nextElementSibling; r && !r.matches('.lgb3, .gh44'); r = r.nextElementSibling) r.classList.toggle('hid45', !open); }
const all = () => document.querySelectorAll(BAR).forEach(fold);
function tap(bar){ st[key(bar)] = isOpen(bar) ? 0 : 1; try { localStorage.setItem(KEY, JSON.stringify(st)); } catch {} fold(bar); }
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest(BAR); if (b) tap(b); });
document.addEventListener('keydown', e => { if (e.key !== 'Enter' && e.key !== ' ') return; const b = e.target.closest && e.target.closest(BAR); if (b){ e.preventDefault(); tap(b); } });
// the lists are redrawn often and by several files, so fold whatever group bars appear
let q = 0; const later = () => { if (q) return; q = requestAnimationFrame(() => { q = 0; all(); }); };
new MutationObserver(later).observe(document.body, { childList: true, subtree: true });
document.addEventListener('DOMContentLoaded', later);
})();
