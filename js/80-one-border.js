// One border only (11 Dec, Hayden: "make sure we never have this issue again").
// A text field with no border of its own sits inside a box that already has one, like the Support report box, the
// search bar or a message composer. When it gets focus it never draws its own ring; the box around it lights up
// instead, so there is always exactly one highlighted border and keyboard users still see where they are.
// Applies to every field in the app, now and later, with no per screen CSS needed.
(function(){
  const bare = el => { const c = getComputedStyle(el); return parseFloat(c.borderTopWidth) === 0 && parseFloat(c.borderBottomWidth) === 0; };
  const boxOf = el => { let p = el.parentElement;
    for (let i = 0; p && i < 5 && p !== document.body; i++, p = p.parentElement){ const c = getComputedStyle(p); if (parseFloat(c.borderTopWidth) > 0 && c.borderTopStyle !== 'none') return p; }
    return null; };
  document.addEventListener('focusin', e => { const t = e.target;
    if (!t.matches || !t.matches('input:not([type=checkbox]):not([type=radio]):not([type=range]),textarea,[contenteditable="true"]') || !bare(t)) return;
    t.classList.add('nf80'); const b = boxOf(t); if (b) b.classList.add('fw80');
    t.addEventListener('focusout', () => { t.classList.remove('nf80'); b && b.classList.remove('fw80'); }, { once: true }); }, true);
})();
