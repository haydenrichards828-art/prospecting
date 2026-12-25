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
| Press a control | Lights at once. Nothing changes size | 0 |
| Menu, picker, tooltip opens | Solid in 60ms while it springs from 98% out of its button | spring 1500, 100 |
| Menu, picker closes | Draws back towards its button while still solid, then dissolves. Opened again halfway, it turns round | spring 2500, 100 |
| Menu gets shorter or longer as you type in it | Its box glides to the new height; the rows are already right | spring 20000, 500 |
| Pop up in the middle | 98% to 100% with a fade, and back | 200ms |
| A page on a phone | Slides in from the right and follows your finger back out | 280ms in, 220ms out |
| Pop up on a phone | Comes up from the bottom edge, follows your finger, closes when pulled down | 200ms |
| Folded, the mouse touches the left edge | The whole menu slides over the icons and the page as one solid piece. Leaves the moment the mouse does | spring 900, 60 |
| Sidebar folds or opens | Icons stay exactly still, words fade, everything moves on one spring | spring 420, 38 |
| Panel beside the page (a person from Stock) | The page moves over with it, as one piece | spring 1000, 40, mass .1 |
| Panel over the page | 20px in with a fade, and back | spring 10000, 600, mass 20 |
| Something added or removed (note, tag, task, step, fact) | The rows under it slide over it or off it like a drawer, so words never overlap | spring 2000, 100 |
| Someone turns up in a list by themselves | The rows part, then the new one is uncovered. Only once your hands have been still for 300ms | 300ms |
| Board card dropped | Flies to its slot, or home, even if the slot is still settling | 200ms |
| Message at the bottom | Slides up its own height; up to three stack, wait while you point at them, and can be pushed away | 400ms |
| A list that goes on | Fades at the edge where there's more, sharp where it ends; the scrolling itself drives it | none |
| Checklist bar | Fills | 600ms |
| Person or deal deleted | Turns red and leaves, then the gap closes (Hayden, 14 Dec) | 300ms, then the spring |
| Undo | The gap opens and the row glows green | 800ms glow |
| Task ticked | The circle fills, the tick draws (Hayden, 14 Dec: "very well done"), the row leaves after a beat | 560ms hold |
| Message sent | The bubble rises from the box you typed in | 180ms |
| Copied | The icon is a green tick for a moment: nothing else says it worked | 1.4s |

The springs are Linear's own numbers, read out of Linear. How close we are is scored: [motion-vs-linear.md](motion-vs-linear.md).

## What never moves

On a computer: opening or changing page (a phone slides them, because the slide shows that a swipe goes back: docs/design/phone.md). Everywhere: Opening a person, or stepping to the next. Logging a call. Numbers you read going up (a count of what's waiting does roll: touches.md). A new sort. Icons
under the pointer. Details that load a moment after a page opens: they are simply there.

`tools/micro_check.js` (step 17c of `tools/check.sh`) opens every screen and fails if any of these move.

## Cut on 24 Dec, and why

- **Bin lid, Send and plus wiggling on hover.** The highlight already says you're on the button.
- **Stats numbers counting up and blocks filling in.** 300ms where the one thing you came to read couldn't be read.
- **Ticks drawing themselves on checklists.** The box filling green says it. Kept on tasks, where Hayden asked for it.
- **The slide, fade and glow on Undo together.** Three effects for one event; the green glow does the job.
- **"Sent to ..." over the message box.** The bubble is the answer, and it covered where you type next.
- **Brought back on 25 Dec because Hayden picked them:** waiting counts rolling, Stats bars sliding. See [touches.md](touches.md).
- Tried and thrown out the same day: counts rolling in the sidebar and on Calls, a shake on a wrong price, reasons to call
  dropping in one by one, search boxes sliding out of their button, a list dimming when sorted or unfolded.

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

- `ref={out.pop}` (or `sheet`, `shade`, `ask`, `pill`, `panel`, `page`): fades when React removes it. A form or question: use `Sheet` (`ui/box.tsx`), which
  is also the phone version. A message: `toast('words', { label: 'Undo', run })`, and say what it's about, because they stack.
- `{...edge(stylex.props(...))}` on anything that scrolls. `--eg` is the gap between its rows, `--e` what it sits on.
- `ref={flow}` on a list or a stack of sections: things added, removed or moved, as above. Give rows stable keys (use
  `flatMap`, not nested arrays, or React rebuilds every row and nothing can be followed). `data-scene="..."` on a parent
  says when it's showing a different person, so nothing glides between two people.
- `mo.pop`, `mo.sheet`, `mo.ask`, `mo.shade`, `mo.panel`: the way in, as styles.
- Hover and press are automatic (`app/src/base.css`). Every `:hover` is wrapped for a mouse by the build
  (`app/vite.config.ts`), because a phone leaves the last thing tapped lit.
- Only opacity, translate, scale and clip-path. Never width, height, top or left. Three exceptions, all Linear's too: a menu's height as you type, the panel that
  moves the page over, and the sidebar's width, because
  what's on the right of the board has to stay still while the left moves. Computers only; every screen but Card drops holds 60 frames a
  second doing it, and there the map takes its new size once instead of on every frame (`v2fold`).
- Reduced motion keeps the fades and drops the movement.

## Why no animation library

Measured, gzipped: Motion 58 to 60KB, GSAP with Flip 37KB, anime.js 15KB, AutoAnimate 4KB (it checks every list every
two seconds and watches every row). Motion's own 3KB version is a thin cover over the browser's animation API. Prospect
already has Base UI for how menus and pop ups behave, so it uses that plus the browser's API directly: 230 lines, nothing
to download.

## Measured against Linear (Hayden's recordings, 24 Dec, 9:16 and 9:19pm)

Both filmed at 60 frames a second on his screen: Prospect's Filters against Linear's Display options, three goes each.

| | Linear | Prospect before | Prospect now |
|---|---|---|---|
| Opening, first frame seen | 27% solid, 98.3% size | about 90% solid: a snap | builds the same way |
| Solid by | about 65ms | 1 frame | about 70ms |
| Closing | shrinks to 98% while still solid, then 50%, 18%, 7%, gone at 170ms | a flat fade with no movement, 40% gone in the first frame | same shape, 170ms |

The lesson: an article said Linear's pop ups arrive at once, so the first version did too. On his screen they don't. Measure the
real thing before copying a description of it.

## Where the rules come from

- Linear's own stylesheet: highlights in at 0s and out over .15s, speeds .1, .25 and .35s, no transitions on list items
  (performance.dev breakdown of Linear).
- Emil Kowalski's standards: nothing on actions done 100 times a day, pop ups grow from their button, under 300ms, hover only
  for a mouse. (His shrink on press came out on 24 Dec: Linear's buttons don't.)
- WCAG 2.3.3: a fade is not motion; a slide or a scale is.
- Speeds themselves are convention. No study sets a best one.
