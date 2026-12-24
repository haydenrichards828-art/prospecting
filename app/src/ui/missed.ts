// A form was sent with something missing or wrong: the cursor goes to that box, ready to type, on top of the message that says
// what's wrong (Hayden, 25 Dec: picked from Linear's list). Give it the box, or the name it goes by on screen.
// Called straight from the press that sent the form, or an iPhone won't bring its keyboard up.
export function toBox(b: Element | string | null | undefined) {
  const e = typeof b === 'string' ? [...document.querySelectorAll<HTMLInputElement>(`input[aria-label="${b}"],textarea[aria-label="${b}"]`)].filter(x => x.offsetWidth > 0 && !x.closest('[data-ghost]')).pop() : b as HTMLInputElement | null;
  if (!e) return; e.focus(); try { const n = e.value.length; e.setSelectionRange(n, n); } catch { /* a number or date box has no cursor to place */ } }
