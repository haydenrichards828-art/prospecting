// ---------- Pop ups, one layout (HAY-19, 5 Dec) ----------
// Every pop up is drawn the same way, so each one feels familiar:
//   1. a title bar: title on the left, X on the right (a back arrow first when there is a step before), a line under it
//   2. the body
//   3. one main button, full width, at the very bottom, that stays in view when the pop up scrolls
// No Cancel buttons: the X, Escape and tapping outside already cancel. Older pop ups that drew their own heading
// (questions from uiAsk, Send a message, the old call back picker, Where did this one come from) get the same title bar.
// The lead panel (#sheet.lsheet) has its own layout and is left alone.
(function(){
  const MAIN = '.b2.pri,.b2.dan,button.primary,.wide2b';
  const sh = () => document.getElementById('sheet');

  // "Delete Sam? Their notes go too." -> ["Delete Sam?", "Their notes go too."]; "Note (saved later)" -> ["Note", "Saved later"];
  // "Quick notes, one per line" -> ["Quick notes", "One per line"]; "Outside hours. Only call if..." -> ["Outside hours", "Only call if..."]
  const cap = x => x.charAt(0).toUpperCase() + x.slice(1);
  function split(m){
    let r = m.match(/^([^(]+?)\s*\(([^)]+)\)\s*(.*)$/); if (r) return [r[1] + r[3], cap(r[2])];
    r = m.match(/^(.+?[?.])\s+(.+)$/); if (r) return [r[1].replace(/\.$/, ''), r[2]];
    r = m.match(/^([^,]{6,30}),\s+(.+)$/); if (r && !/\d/.test(r[1])) return [r[1], cap(r[2])];
    return [m, ''];
  }

  // Older pop ups: <h3>Question</h3> then the body. Move the body into .sb2 (moving keeps the click handlers) and add the bar.
  function frame(s){
    if (s.querySelector(':scope>.sh2')) return;
    const h = s.querySelector(':scope>h3') || s.querySelector(':scope>.msg2>h3'); if (!h) return;
    const title = h.innerHTML; h.remove();
    const sb = document.createElement('div'); sb.className = 'sb2';
    while (s.firstChild) sb.appendChild(s.firstChild);
    s.classList.add('v2s');
    s.insertAdjacentHTML('afterbegin', `<div class="grab2"><i></i></div><div class="sh2"><span></span><b>${title}</b><button onclick="requestClose8()" aria-label="Close">${ic2('x', 20)}</button></div>`);
    s.appendChild(sb);
    // A question keeps the bar short: the question itself in the bar, the rest underneath ("Delete Sam? | Their notes go too.")
    const [t, rest] = split(h.textContent.trim());
    if (rest){ s.querySelector(':scope>.sh2>b').textContent = t; sb.insertAdjacentHTML('afterbegin', `<p class="q49">${esc(rest)}</p>`); }
    // a question that cannot be undone gets the red button, like Do not call
    const yes = sb.querySelector('#askyes'); if (yes && /^(Delete|Remove|Do not call|Turn off|Cancel call back|Reset)/.test(yes.textContent.trim())) yes.classList.add('dan49');
  }

  // The foot of the pop up: Cancel and Back buttons go, the main button is full width and sticks to the bottom.
  // The buttons can sit at the end of a form wrapper (.ad16, .te32), so look into the last block too.
  const vis = e => !e.hidden && !e.classList.contains('cx49') && e.tagName !== 'DATALIST' && e.tagName !== 'INPUT';
  const lastVis = el => { let c = el.lastElementChild; while (c && !vis(c)) c = c.previousElementSibling; return c; };
  const LIST = '.g2,.r2,.mm6s,.later2,.ad16 .kd16,.ch16,.seg2,.fl2,label,.ls21b,.ldrows4';
  function foot(s){
    const sb = s.querySelector(':scope>.sb2'); if (!sb || sb.querySelector('.ft49')) return;
    const bar = s.querySelector(':scope>.sh2');
    sb.querySelectorAll('button').forEach(b => { const t = b.textContent.trim();
      if ((t === 'Cancel' || t === 'Back') && !b.closest('.r2,.g2,.mm6s,.later2,.ad16 .kd16,.tl32,.cbk2,.ls21b,.gc19')){
        b.classList.add('cx49');
        // Cancel or Back that goes to the pop up before this one: the bar gets the back arrow instead
        const go = b.getAttribute('onclick') || '';
        if (go && !/closeOv|requestClose/.test(go) && bar && bar.firstElementChild && bar.firstElementChild.tagName === 'SPAN'){
          const a = document.createElement('button'); a.setAttribute('aria-label', 'Back'); a.innerHTML = ic2('back', 20); a.onclick = () => b.click(); bar.firstElementChild.replaceWith(a); } } });
    let box = sb.children.length === 1 && sb.firstElementChild.classList.contains('msg2') ? sb.firstElementChild : sb, last;
    for (let d = 0; d < 3; d++){
      last = lastVis(box); if (!last) return;
      if (last.matches('button') || last.matches(LIST)) break;
      if (last.tagName === 'DIV' && ![...last.children].filter(vis).every(c => c.matches('button'))) { box = last; continue; }
      break;
    }
    if (!last) return;
    const btns = el => [...el.children].filter(vis);
    if (last.matches('button.b2,button.primary')){
      const f = document.createElement('div'); f.className = 'ft49'; last.before(f); f.appendChild(last);
      const prev = f.previousElementSibling; if (prev && prev.matches('button.b2') && vis(prev) && !prev.matches(MAIN)) f.prepend(prev);
    } else if (last.matches('div') && btns(last).length && btns(last).every(c => c.matches('button')) && btns(last).some(c => c.matches(MAIN))) {
      last.classList.add('ft49');
    }
  }

  function tidy(){ const s = sh(); if (!s || s.classList.contains('lsheet')) return; frame(s); foot(s); }

  // Every pop up writes #sheet in one go; tidy it before it is painted.
  const s = sh(); if (s) new MutationObserver(tidy).observe(s, { childList: true });
})();

// Solicitor for a deceased estate: was two browser prompt boxes, now the same pop up as everything else
window.addSolicitor = function(id){
  openSheet2('Solicitor', `<div class="ap2"><label class="fl2">Firm<input id="so_firm" autocomplete="off"></label>
    <label class="fl2">Office phone<input id="so_ph" inputmode="tel" autocomplete="off"></label></div>
    <button class="b2 pri" onclick="saveSol49(${+id})">Save</button>`);
  setTimeout(() => $('#so_firm')?.focus(), 50); };
window.saveSol49 = async function(id){ const firm = $('#so_firm').value.trim(), phone = $('#so_ph').value.trim();
  if (!firm) return $('#so_firm').focus(); if (!phone) return $('#so_ph').focus();
  try { await api('set_solicitor', { property_id: id, firm, phone }); closeOv(); toast('Solicitor saved'); await refreshCalls(); paintCalls(); } catch(e){ toast(e.message); } };
