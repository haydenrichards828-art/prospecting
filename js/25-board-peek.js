// ---------- Pipeline board: columns side by side with the next one peeking in (30 Nov) ----------
// When the four columns (Leads, Appraisals, Listings, Sold) don't fit across, the board slides sideways one column at a time,
// like Trello on a phone or the board view on a fold phone. The edge of the next column shows at the right (and the previous
// at the left once you've moved). Tap an edge, or swipe, to move one column over.
(function(){
const PEEK = 16, MINW = 290;
function setup(){
  const bd = document.querySelector('#main .bd3'); if (!bd) return;
  const cols = [...bd.querySelectorAll(':scope > .bc3')], W = bd.clientWidth; if (!cols.length || !W) return;
  if (cols.length * MINW <= W){ bd.classList.remove('car25'); bd.style.removeProperty('--cw25'); place(bd); return; }   // everything fits: plain board
  const k = Math.max(1, Math.floor((W - 2 * PEEK) / MINW));
  bd.classList.add('car25'); bd.style.setProperty('--cw25', ((W - 2 * PEEK) / k) + 'px'); bd.style.setProperty('--pk25', PEEK + 'px');
  if (!bd.dataset.c25){ bd.dataset.c25 = '1';
    bd.addEventListener('scroll', () => { if (bd._anim25 || performance.now() - (bd._end25 || 0) < 120) return; moving(bd); clearTimeout(bd._t25); bd._t25 = setTimeout(() => { if (!bd._anim25) mark(bd); }, 80); }, { passive: true });
    // a tap on a column that is only half on screen slides it in, instead of opening what was under the finger
    bd.addEventListener('click', e => { const c = e.target.closest('.bc3'); if (!c || !(c.classList.contains('pkl25') || c.classList.contains('pkr25'))) return;
      e.preventDefault(); e.stopPropagation(); go25(bd, cols.indexOf(c)); }, true);
    if (S.bcol25) bd.scrollLeft = Math.max(0, x25(bd, cols[Math.min(S.bcol25, cols.length - 1)]) - PEEK);
  }
  mark(bd);
}
// a column's position inside the board's scroll area (offsetLeft is wrong here: it counts the sidebar on a computer)
function x25(bd, c){ return bd.scrollLeft + c.getBoundingClientRect().left - bd.getBoundingClientRect().left; }
function go25(bd, i){ const cols = [...bd.querySelectorAll(':scope > .bc3')], c = cols[Math.max(0, Math.min(i, cols.length - 1))]; if (!c) return;
  const to = Math.max(0, Math.min(bd.scrollWidth - bd.clientWidth, x25(bd, c) - (i ? PEEK : 0))), from = bd.scrollLeft, d = to - from;
  cancelAnimationFrame(bd._raf25); bd._anim25 = 0;
  if (!d) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches){ bd.scrollLeft = to; return; }
  // the next column visibly glides into place: 300ms, ease out cubic, so you can follow it rather than see a jump. Snapping is paused so it can't fight the slide.
  const T = 300, t0 = performance.now(); bd.style.scrollSnapType = 'none'; bd._anim25 = 1; moving(bd);
  const step = now => { const k = Math.min(1, (now - t0) / T), e = 1 - Math.pow(1 - k, 3);
    bd.scrollLeft = from + d * e;
    if (k < 1 && Math.abs(d * (1 - e)) >= 1) bd._raf25 = requestAnimationFrame(step); else { bd.scrollLeft = to; bd.style.scrollSnapType = ''; bd._anim25 = 0; bd._end25 = performance.now(); mark(bd); } };
  bd._raf25 = requestAnimationFrame(step); }
// which columns are only partly on screen (they get the edge look and slide in when tapped)
function mark(bd){ const r = bd.getBoundingClientRect(); let first = -1;
  [...bd.querySelectorAll(':scope > .bc3')].forEach((c, i) => { const q = c.getBoundingClientRect(), L = q.left < r.left - 2 && q.right > r.left + 2, R = q.right > r.right + 2 && q.left < r.right - 2;
    c.classList.toggle('pkl25', L); c.classList.toggle('pkr25', R);
    if (L || R) c.style.setProperty('--vis25', Math.round(L ? q.right - r.left : r.right - q.left) + 'px'); if (!L && !R && first < 0 && q.left >= r.left - 2) first = i; });
  if (first >= 0) S.bcol25 = first; bd.classList.remove('mv25'); place(bd); }
// while the board is moving, every column shows in full and the tabs fade out; they come back where they belong once it lands
function moving(bd){ if (bd.classList.contains('mv25')) return; bd.classList.add('mv25'); ['l', 'r'].forEach(x => { const t = document.getElementById('tab25' + x); if (t) t.classList.add('mv'); }); }
// the tabs: fixed to the screen edges, running the full height of the visible board area whatever the column lengths
function tab(side){ let t = document.getElementById('tab25' + side);
  if (!t){ t = document.createElement('button'); t.id = 'tab25' + side; t.type = 'button'; t.className = 'tab25 ' + side;
    t.setAttribute('aria-label', side === 'l' ? 'Previous column' : 'Next column');
    t.addEventListener('click', () => { const bd = document.querySelector('#main .bd3.car25'); if (!bd) return;
      const cols = [...bd.querySelectorAll(':scope > .bc3')], i = cols.findIndex(c => c.classList.contains(side === 'l' ? 'pkl25' : 'pkr25')); if (i >= 0) go25(bd, i); });
    document.body.appendChild(t); }
  return t; }
function place(bd){
  const on = bd && bd.isConnected && bd.classList.contains('car25') && S.tab === 'pipeline';
  ['l', 'r'].forEach(side => { const t = tab(side), has = on && bd.querySelector(':scope > .bc3.' + (side === 'l' ? 'pkl25' : 'pkr25'));
    t.hidden = !has; if (!has) return;
    const r = bd.getBoundingClientRect(), nav = document.getElementById('tb2'), nb = nav && nav.offsetParent ? nav.getBoundingClientRect().top : innerHeight;
    const main = document.getElementById('main'), mb = main ? Math.min(main.getBoundingClientRect().bottom, nb) : nb;
    const top = Math.max(r.top, main ? main.getBoundingClientRect().top : 0) + 6, bot = mb - 6;
    t.style.top = top + 'px'; t.style.height = Math.max(40, bot - top) + 'px';
    // sit right against the column you are looking at, not at the board's outer edge
    const pk = bd.querySelector(':scope > .bc3.' + (side === 'l' ? 'pkl25' : 'pkr25')), nx = side === 'l' ? pk.nextElementSibling : pk;
    const x = nx ? nx.getBoundingClientRect().left : (side === 'l' ? r.left + 16 : r.right);
    // fill the whole strip between the screen edge and that column (it is wider than 16px at the very ends of the board)
    const w = Math.min(2 * PEEK + 2, Math.max(16, side === 'l' ? x - r.left : r.right - x));
    t.style.left = (side === 'l' ? r.left : r.right - w) + 'px'; t.style.width = w + 'px'; t.classList.remove('mv');
    t.classList.toggle('ld', !!bd.querySelector(':scope > .bc3.ld.' + (side === 'l' ? 'pkl25' : 'pkr25'))); });
}
new MutationObserver(() => place(document.querySelector('#main .bd3'))).observe(document.getElementById('main') || document.body, { childList: true, subtree: true });
addEventListener('scroll', e => { const bd = document.querySelector('#main .bd3'); if (bd && e.target !== bd && !bd.classList.contains('mv25')) place(bd); }, { passive: true, capture: true });
window.board3 = (function(o){ return async function(...a){ const r = await o.apply(this, a); try { setup(); } catch (e) { console.error(e); } return r; }; })(window.board3);
let rt = 0; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { if (S.tab === 'pipeline' && S.pst === 'board') setup(); }, 120); });
})();
