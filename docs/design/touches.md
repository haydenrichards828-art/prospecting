# The small touches (25 Dec 2026)

Hayden, 25 Dec: quality "is not only timing, Linear has 1000s of these little features". He was shown 23 from Linear's
changelog and code that Prospect didn't have, and picked 22. **Skipped: an unread count on the browser tab. Don't add it.**

`node tools/with_server.js node tools/touches.js` checks every one by using the app (step 17e of `tools/check.sh`).

| Touch | Where | Code |
|---|---|---|
| Half typed messages and notes kept, two weeks, on this device | Messages, notes | `ui/keep.ts` useDraft |
| Lists stay where you left them, folded groups too | Every list | `ui/keep.ts` useKept, useStay |
| The row you came from is lit, then fades | Every list, phones too | `ui/leave.ts` cameBack |
| Ctrl Z undoes the last thing | Everywhere | `undo.ts` |
| Space to peek, right click menu | Leads, board, Appraisals, Listings, Sold | `ui/rowtools.tsx` |
| Pick several (Shift or Ctrl click), then act on all | Leads | `ui/picked.ts`, `ui/rowtools.tsx` |
| The list moves while you drag | Board | `ui/drag.ts` |
| Point at a time, see the real date | Leads, person, notes, Messages | `live.ts` onDay |
| Unread numbers roll, the first one pops in | Sidebar, tabs, Messages, picked bar | `ui/count.tsx` |
| Old follow ups change colour: amber from 55 days, red from 120 | Leads, person, peek | `live.ts` ageOf |
| Loading blocks have a sweep of light | Every loading block | `base.css` .sweep |
| Stats bars slide | Stats | `screens/Stats.tsx` |
| Search marks the letters that match | Search, board, Tasks, Messages | `ui/marked.tsx` |
| Photos show straight away | Notes on a person | `notefiles.ts`, `ui/notes.tsx` |
| Miss a box and the cursor goes there | Every form | `ui/missed.ts` |
| Tips go when you type | Everywhere | `ui/tips.ts` |
| Folded sidebar slides out at the left edge (160px wide open, 48px folded; 26 Dec: 216 was too wide) | Computers | `ui/parts.tsx` Frame |
| A new lead glows where it lands | Leads, board | `ui/leave.ts` arrived |
| A button stays lit while its menu is open | Every menu | `ui/motion.ts` useLit |
| Number keys pick from a menu | Every menu | `ui/parts.tsx` byNumber |

## Checked against Linear itself (25 Dec, filmed frame by frame in Hayden's own Linear)

- Peek: stays in one spot on the right while you move down the list, and only the words change. In from 30px to the right,
  out 20px. Picked bar: rises 15px. Both fade over 140ms and use one spring (550, 32): 5% too far, then settle (`mo.look`, `mo.bar`).
- Menus and folding groups: already the same. The row under the mouse lights at once.
- Couldn't be filmed there: how the picked bar leaves (ours goes back the way it came).
- The menu at the left edge, measured in his Linear on 25 Dec after his recording ("not good enough, a bit slow"). Theirs is a separate
  panel, solid throughout, that only slides: 0.25s wait at the edge, 90% out 0.19s later, and it starts leaving the moment the mouse does.
  Ours is now the same shape but quicker: 0.05s wait, 90% out 0.13s later (spring 900, 60). Before, the icons strip itself got wider, so
  words faded in on top of each other, and on the way out its background went first. Never animate the strip for this.

## Rules that keep them safe

- Ctrl Z only ever undoes the last thing, within a minute. If that can't be undone it says so; it never skips to something
  older. In a box you type in, it undoes your typing. A new kind of change needs `remember(...)` or a place in FINAL (`live.ts`).
- What you can do to a person lives in `ui/leadacts.ts`, so their page, the right click menu and the picked bar send the same requests.
- Moving someone from a list doesn't count as speaking to them. On their own page it does, as in the current app (`lead_note`
  sets last_contact to today), and undoing that move can't put the old date back.
- No screen says these keys exist (Hayden: no hints on screen).
