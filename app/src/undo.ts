// Ctrl Z (Cmd Z on a Mac) undoes the last thing you did, anywhere in the app (Hayden, 25 Dec: picked from Linear's list).
//
// Everything that offers Undo on a message at the bottom is kept here too, so the key and the button are the same thing.
// Changes to a person that had no Undo button (their price, their timeframe, a tag) can be undone by the key as well.
// The rule that keeps it safe: it only ever undoes the LAST thing. If the last thing can't be undone (an edited note, a
// file), the key says so; it never skips past it to something older. And nothing older than a minute is touched, because by then
// someone may have changed it again.
type Done = { run?: () => unknown; at: number; close?: () => void; soft?: boolean };
const KEEP = 60e3, list: Done[] = [];
let busy = false, said = 0, say: (m: string) => void = () => {};
export const undoing = () => busy;
export const saidSomething = () => { said++; };          // a message showed (live.ts toast)
export const onSay = (f: (m: string) => void) => { say = f; };

// something that can be undone. Returns the entry, so it can be dropped if the server refuses the change.
// message: it came with an Undo button, so what was noted a moment ago for the same press (soft, or a request that can't be undone) is the same thing
export function remember(run: () => unknown, message = false, soft = false): Done | null { if (busy) return null;
  const top = list[list.length - 1], ms = top ? Date.now() - top.at : 0; if (message && top && (top.run ? top.soft && ms < 1500 : ms < 10e3)) list.pop(); const d = { run, at: Date.now(), soft }; list.push(d); if (list.length > 30) list.shift(); return d; }
// something that can't: the key stops here
export function cant(): Done | null { if (busy) return null; const d = { at: Date.now() }; list.push(d); return d; }
export function drop(d: Done | null | undefined) { const i = d ? list.indexOf(d) : -1; if (i >= 0) list.splice(i, 1); }
// runs one entry, whichever way it was asked for
export async function undo(d: Done) { drop(d); d.close?.(); const n = said; busy = true; let p: unknown; try { p = d.run?.(); } finally { busy = false; } await p; return said !== n; }

export function undoLast() { const d = list[list.length - 1]; if (!d || Date.now() - d.at > KEEP) { list.length = 0; return say('Nothing to undo'); }
  if (!d.run) return say("That one can't be undone");
  undo(d).then(spoke => { if (!spoke) say('Undone'); }, () => {}); }

export function startUndo() { document.addEventListener('keydown', e => {
  if (e.key.toLowerCase() !== 'z' || !(e.metaKey || e.ctrlKey) || e.shiftKey || e.altKey || e.repeat) return;
  const t = e.target as HTMLElement | null; if (t?.closest?.('input:not([type=checkbox]):not([type=radio]):not([type=button]),textarea,select,[contenteditable=true]')) return;   // in a box you type in, it undoes your typing as always
  e.preventDefault(); undoLast(); }); }
