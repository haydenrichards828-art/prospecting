// ---------- Pipeline board: columns side by side with the next one peeking in (30 Nov) ----------
// When the four columns (Leads, Appraisals, Listings, Sold) don't fit across, the board slides sideways one column at a time,
// like Trello on a phone or the board view on a fold phone. The edge of the next column shows at the right (and the previous
// at the left once you've moved). Tap an edge, or swipe, to move one column over.
(function(){
const PEEK = 16, MINW = 290;
function setup(){
  const bd = document.querySelector('#main .bd3'); if (!bd) return;
  const cols = [...bd.querySelectorAll(':scope > .bc3')], W = bd.clientWidth; if (!cols.length || !W) return;
  if (cols.length * MINW <= W){ bd.classList.remove('car25'); bd.style.removeProperty('--cw25'); return; }   // everything fits: plain board
  const k = Math.max(1, Math.floor((W - 2 * PEEK) / MINW));
  bd.classList.add('car25'); bd.style.setProperty('--cw25', ((W - 2 * PEEK) / k) + 'px'); bd.style.setProperty('--pk25', PEEK + 'px');
  if (!bd.dataset.c25){ bd.dataset.c25 = '1';
    bd.addEventListener('scroll', () => { clearTimeout(bd._t25); bd._t25 = setTimeout(() => mark(bd), 60); }, { passive: true });
    // a tap on a column that is only half on screen slides it in, instead of opening what was under the finger
    bd.addEventListener('click', e => { const c = e.target.closest('.bc3'); if (!c || !(c.classList.contains('pkl25') || c.classList.contains('pkr25'))) return;
      e.preventDefault(); e.stopPropagation(); go25(bd, cols.indexOf(c)); }, true);
    if (S.bcol25) bd.scrollLeft = Math.max(0, cols[Math.min(S.bcol25, cols.length - 1)].offsetLeft - PEEK);
  }
  mark(bd);
}
function go25(bd, i){ const cols = [...bd.querySelectorAll(':scope > .bc3')], c = cols[Math.max(0, Math.min(i, cols.length - 1))]; if (!c) return;
  bd.scrollTo({ left: Math.max(0, c.offsetLeft - (i ? PEEK : 0)), behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }
// which columns are only partly on screen (they get the edge look and slide in when tapped)
function mark(bd){ const r = bd.getBoundingClientRect(); let first = -1;
  [...bd.querySelectorAll(':scope > .bc3')].forEach((c, i) => { const q = c.getBoundingClientRect(), L = q.left < r.left - 2 && q.right > r.left + 2, R = q.right > r.right + 2 && q.left < r.right - 2;
    c.classList.toggle('pkl25', L); c.classList.toggle('pkr25', R);
    if (L || R) c.style.setProperty('--vis25', Math.round(L ? q.right - r.left : r.right - q.left) + 'px'); if (!L && !R && first < 0 && q.left >= r.left - 2) first = i; });
  if (first >= 0) S.bcol25 = first; }
window.board3 = (function(o){ return async function(...a){ const r = await o.apply(this, a); try { setup(); } catch (e) { console.error(e); } return r; }; })(window.board3);
let rt = 0; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { if (S.tab === 'pipeline' && S.pst === 'board') setup(); }, 120); });
})();
