// Pipeline board drag (1 Dec). The browser's own drag showed a see through copy that jumped to one side of the pointer.
// Now the card lifts exactly where you grab it and follows the mouse or finger one to one.
// Mouse: press and move. Touch: press and hold for a moment, then move (a quick swipe still scrolls).
// Drop on another column to move it there; let go anywhere else and it slides back home.
// Hold it over an edge tab on a narrow screen and the board slides to the next column.
(function(){
  const KIND = c => ['ap', 'ls', 'sd'].find(k => c.classList.contains(k)) || 'ld';
  const HOLD = 300, EDGE = 450;
  let st = null, skip = 0;

  function info(cd){
    const m = (cd.querySelector('.cn3')?.getAttribute('onclick') || '').match(/\((\d+)\)/), col = cd.closest('.bc3');
    return m && col && !col.classList.contains('pkl25') && !col.classList.contains('pkr25') ? { kind: KIND(col), id: +m[1] } : null; }

  document.addEventListener('pointerdown', e => {
    if (st || (e.pointerType === 'mouse' && e.button !== 0)) return;
    const cd = e.target.closest && e.target.closest('#main .bd3 .cd3'); if (!cd || e.target.closest('.cb3')) return;
    const i = info(cd); if (!i) return;
    st = { cd, ...i, pid: e.pointerId, touch: e.pointerType !== 'mouse', x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, live: false };
    if (st.touch){ cd.classList.add('hold26'); st.timer = setTimeout(() => { if (st && !st.live) lift(); }, HOLD); }
  }, true);

  document.addEventListener('pointermove', e => {
    if (!st || e.pointerId !== st.pid) return;
    st.x = e.clientX; st.y = e.clientY;
    const far = Math.hypot(st.x - st.x0, st.y - st.y0);
    if (!st.live){ if (st.touch ? far > 10 : far > 5) st.touch ? reset() : lift(); return; }
    e.preventDefault(); frame();
  }, { passive: false, capture: true });

  // once a card is lifted the page must not scroll under the finger
  document.addEventListener('touchmove', e => { if (st && st.live) e.preventDefault(); }, { passive: false });
  // no image dragging, text callouts or long press menus on board cards
  document.addEventListener('dragstart', e => { if (e.target.closest && e.target.closest('.bd3')) e.preventDefault(); }, true);
  document.addEventListener('contextmenu', e => { if (st) e.preventDefault(); }, true);
  // the release after a drag is not a tap on the card
  document.addEventListener('click', e => { if (skip && performance.now() - skip < 400){ e.preventDefault(); e.stopPropagation(); } skip = 0; }, true);

  document.addEventListener('pointerup', e => {
    if (!st || e.pointerId !== st.pid) return;
    if (!st.live) return reset();
    e.preventDefault(); skip = performance.now(); drop();
  }, true);
  document.addEventListener('pointercancel', e => { if (st && e.pointerId === st.pid) st.live ? back() : reset(); }, true);
  addEventListener('blur', () => { if (st) st.live ? back() : reset(); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && st && st.live) back(); });

  function reset(){ if (!st) return; clearTimeout(st.timer); st.cd.classList.remove('hold26'); st = null; }

  function lift(){
    const s = st, r = s.cd.getBoundingClientRect();
    s.live = true; s.r = r; clearTimeout(s.timer); s.cd.classList.remove('hold26');
    getSelection()?.removeAllRanges();
    // the copy sits exactly over the card, in a wrapper that carries the board's card styles
    const w = document.createElement('div'); w.className = 'bd3 dgw26'; w.setAttribute('aria-hidden', 'true');
    w.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;--cdh:${r.height}px`;
    const g = s.cd.cloneNode(true); g.removeAttribute('id'); g.querySelectorAll('[id]').forEach(x => x.removeAttribute('id'));
    w.appendChild(g); document.body.appendChild(w); s.w = w; s.g = g;
    s.cd.classList.add('src26'); document.body.classList.add('dragging3', 'drag26');
    if (s.touch) navigator.vibrate?.(8);
    requestAnimationFrame(() => g.classList.add('up26'));
    frame(); }

  function frame(){
    if (!st || st.raf) return;
    st.raf = requestAnimationFrame(() => { const s = st; if (!s || !s.live) return; s.raf = 0;
      s.w.style.transform = `translate3d(${s.x - s.x0}px,${s.y - s.y0}px,0)`;
      target(s); edge(s); }); }

  // the column under the pointer lights up if the card can go there
  function target(s){
    const el = document.elementFromPoint(s.x, s.y), c = el && el.closest('#main .bd3 .bc3');
    const ok = c && !c.classList.contains('pkl25') && !c.classList.contains('pkr25') && KIND(c) !== s.kind ? c : null;
    if (ok === s.over) return;
    s.over?.classList.remove('over'); s.over = ok; ok?.classList.add('over'); }

  // holding the card over an edge tab slides the board one column, and again if you keep holding
  function edge(s){
    const t = ['tab25l', 'tab25r'].map(x => document.getElementById(x)).find(t => { if (!t || t.hidden) return false;
      const r = t.getBoundingClientRect(); return s.x >= r.left - 12 && s.x <= r.right + 12 && s.y >= r.top && s.y <= r.bottom; });
    if (t !== s.edgeEl){ clearTimeout(s.edgeT); s.edgeEl = t; if (t) s.edgeT = setTimeout(function go(){ if (st !== s || s.edgeEl !== t) return; t.click(); s.edgeT = setTimeout(go, EDGE + 300); }, EDGE); } }

  function done(s, ms){ clearTimeout(s.edgeT); s.over?.classList.remove('over');
    setTimeout(() => { s.w.remove(); s.cd.classList.remove('src26'); document.body.classList.remove('dragging3', 'drag26'); }, ms);
    st = null; }

  function drop(){
    const s = st, t = s.over;
    if (!t) return back();
    // it settles where it was let go, then the board moves it into its new column
    s.g.classList.remove('up26'); s.g.classList.add('in26');
    const col = KIND(t); done(s, 170);
    drop3({ preventDefault(){}, dataTransfer: { getData: () => JSON.stringify({ kind: s.kind, id: s.id }) } }, col); }

  function back(){
    const s = st; if (!s) return;
    if (!s.live) return reset();
    const r = s.cd.getBoundingClientRect(), home = r.width ? r : s.r;
    s.w.classList.add('back26'); s.g.classList.remove('up26');
    s.w.style.transform = `translate3d(${home.left - s.r.left}px,${home.top - s.r.top}px,0)`;
    done(s, 220); }
})();
