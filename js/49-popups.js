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
    // a question that cannot be undone gets the red button, like Do not call
    const yes = sb.querySelector('#askyes'); if (yes && /^(Delete|Remove|Do not call|Turn off|Cancel call back|Reset)/.test(yes.textContent.trim())) yes.classList.add('dan49');
  }

  // The foot of the pop up: Cancel buttons go, the main button is full width and sticks to the bottom.
  function foot(s){
    const sb = s.querySelector(':scope>.sb2'); if (!sb || sb.querySelector('.ft49')) return;
    sb.querySelectorAll('button').forEach(b => { if (b.textContent.trim() === 'Cancel' && !b.closest('.r2,.g2,.mm6s,.later2,.ad16,.tl32')) b.classList.add('cx49'); });
    const box = sb.children.length === 1 && sb.firstElementChild.classList.contains('msg2') ? sb.firstElementChild : sb;
    let last = box.lastElementChild;
    while (last && (last.classList.contains('cx49') || last.hidden)) last = last.previousElementSibling;
    if (!last) return;
    const btns = el => [...el.children].filter(c => !c.classList.contains('cx49'));
    if (last.matches('button.b2,button.primary')){
      // a main button straight after a Cancel or another plain button: keep them together in the foot
      const f = document.createElement('div'); f.className = 'ft49'; last.before(f); f.appendChild(last);
      const prev = f.previousElementSibling; if (prev && prev.matches('button.b2') && !prev.classList.contains('cx49') && !prev.matches(MAIN)) f.prepend(prev);
    } else if (last.matches('div') && btns(last).length && btns(last).every(c => c.matches('button')) && btns(last).some(c => c.matches(MAIN))) {
      last.classList.add('ft49');
    }
  }

  function tidy(){ const s = sh(); if (!s || s.classList.contains('lsheet')) return; frame(s); foot(s); }

  // Every pop up writes #sheet in one go; tidy it before it is painted.
  const s = sh(); if (s) new MutationObserver(tidy).observe(s, { childList: true });
})();
