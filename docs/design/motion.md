# Motion in Prospect

24 Dec 2026. Hayden: "the microanimations are subpar, I want it to feel high quality like Linear", then "not for the
sake of it, this needs to be quality". This is the audit, the rules that came out of it, and what was cut.

## The one test

**Does it show you something a hard cut wouldn't?** Where a card went, that a press was felt, which person was just
deleted, that a gap closed and the next row is the same row as before. If the still picture says as much, there is no
animation. (Tversky, Morrison and Betrancourt 2002: animation showed no advantage over a still that carries the same
information.) Something done a hundred times a day needs a better reason than something done once.

## What moves, and what it tells you

| Moment | What happens | Time |
|---|---|---|
| Point at a control | Lights at once, fades when you leave | 0 in, 150ms out |
| Press a control | Lights. One standing alone also gives by about 4px; one joined to its neighbours keeps its size | 70ms in, 200ms back |
| Menu, picker, pop up opens | Grows from the button that opened it, solid inside 50ms | 160 to 180ms |
| Menu, picker, pop up closes | Fades. The app has already moved on, nothing waits for it | 150ms |
| Side panel | Slides 16px in, 12px out | 220ms, 150ms |
| Something added or removed (note, tag, task, step, fact) | The rows under it slide over it or off it like a drawer, so words never overlap | 220ms |
| Board card dropped | Flies to its slot, or home. If the app asks first, it waits where you let go until you answer | 160 to 260ms |
| Person or deal deleted | Turns red and leaves, then the gap closes | 300 + 220ms (was about 950) |
| Undo | The gap opens and the row glows green | 800ms glow |
| Task ticked | The circle fills, the tick draws (Hayden, 14 Dec: "very well done"), the row leaves after a beat | 560ms hold |
| Message sent | The bubble rises from the box you typed in | 180ms |
| Copied | The icon is a green tick for a moment: nothing else says it worked | 1.4s |

## What never moves

Opening or changing page. Opening a person, or stepping to the next. Logging a call. Numbers going up. A new sort. Folding
the sidebar. Icons under the pointer. Anything while typing. **Anything that arrives by itself**: details that load a moment
after a page opens, or a change from someone else's device, are simply there.

`tools/micro_check.js` (step 17c of `tools/check.sh`) opens every screen and fails if any of these move.

## Cut on 24 Dec, and why

- **Bin lid, Send and plus wiggling on hover.** The highlight already says you're on the button.
- **Stats numbers counting up and blocks filling in.** 300ms where the one thing you came to read couldn't be read.
- **Ticks drawing themselves on checklists.** The box filling green says it. Kept on tasks, where Hayden asked for it.
- **The slide, fade and glow on Undo together.** Three effects for one event; the green glow does the job.
- **"Sent to ..." over the message box.** The bubble is the answer, and it covered where you type next.
- Tried and thrown out the same day: counts rolling in the sidebar and on Calls, a shake on a wrong price, reasons to call
  dropping in one by one, search boxes sliding out of their button, a list dimming when sorted or unfolded, the board
  sliding as the sidebar folds.

## The numbers

Measured by pressing and pointing at every kind of control in the demo (119 kinds) and filming at a twentieth of the speed.

| | Before | After |
|---|---|---|
| Controls that don't answer a press | 104 of 119 | 4 (search box labels) |
| Highlights that switch off dead instead of fading | 83 | 7 |
| Pop ups that vanish in one frame when closed | 15 of 20 | 0 |
| Screens where something moves by itself on opening | not measured | 0 of 13 |

## How to use it

Everything is in `app/src/ui/motion.ts`; no part sets its own timings.

- `ref={out.pop}` (or `sheet`, `shade`, `ask`, `toast`, `pill`, `panel`, `page`): fades when React removes it.
- `ref={flow}` on a list or a stack of sections: things added, removed or moved, as above. Give rows stable keys (use
  `flatMap`, not nested arrays, or React rebuilds every row and nothing can be followed). `data-scene="..."` on a parent
  says when it's showing a different person, so nothing glides between two people.
- `mo.pop`, `mo.sheet`, `mo.shade`, `mo.toast`, `mo.panel`: the way in, as styles.
- Hover and press are automatic (`app/src/base.css`). Every `:hover` is wrapped for a mouse by the build
  (`app/vite.config.ts`), because a phone leaves the last thing tapped lit.
- Only opacity, translate, scale and clip-path. Never width, height, top or left.
- Reduced motion keeps the fades and drops the movement.

## Why no animation library

Measured, gzipped: Motion 58 to 60KB, GSAP with Flip 37KB, anime.js 15KB, AutoAnimate 4KB (it checks every list every
two seconds and watches every row). Motion's own 3KB version is a thin cover over the browser's animation API. Prospect
already has Base UI for how menus and pop ups behave, so it uses that plus the browser's API directly: 230 lines, nothing
to download.

## Where the rules come from

- Linear's own stylesheet: highlights in at 0s and out over .15s, speeds .1, .25 and .35s, no transitions on list items
  (performance.dev breakdown of Linear).
- Emil Kowalski's standards: nothing on actions done 100 times a day, press to .95 to .98, pop ups grow from their button,
  under 300ms, hover only for a mouse.
- WCAG 2.3.3: a fade is not motion; a slide or a scale is.
- Speeds themselves are convention. No study sets a best one.
