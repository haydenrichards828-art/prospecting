# Prospect's motion scored against Linear

Hayden, 24 Dec: "use linear as a 100/100 measure ... dont bias the scoring to get us higher than we deserve that is cheating."

These rules were written and committed **before** Prospect was measured. `tools/motion_vs_linear.js` applies them; nobody's
opinion goes into a score. If a rule turns out to be wrong it's changed in its own commit with the reason, and both the old
and the new score are given.

## What Linear is

Read from Linear itself on 24 Dec 2026, signed in to Hayden's own workspace: its stylesheet, the settings in its code, and two
screen recordings of his. Nothing in Linear was changed. Articles about Linear were not used: they disagree with each other
and with the app.

| Moment | What Linear does |
|---|---|
| Highlight | In at 0s, out over .15s |
| Press | Colour only, at once. Nothing shrinks |
| Menu, picker, tooltip opens | Spring (tension 1500, friction 100) from 98% size; opacity aims for 200%, so it is solid halfway |
| Menu closes | Spring (2500, 100) back to 98%; opacity falls from 200%, so it stays solid for the first half |
| Menu changes height as you type | Its height springs (20000, 500) |
| Pop up in the middle | 98% to 100% with a fade, 200ms, both ways |
| Pop up on a phone | Comes up from the bottom edge, 200ms, and can be dragged down to close |
| A section folds or opens | Height springs (2000, 100) |
| Something added to or taken from a short list | Height and opacity spring (2000, 100) |
| Your own edit in a long list | There at once |
| A row arriving by itself in a long list | Rows slide apart over 300ms, the new one is uncovered and fades in; only when you haven't pressed anything for 300ms |
| Side panel over the page | 20px sideways with a fade, spring (10000, 600, mass 20) |
| Side panel that pushes the page | The page slides across with it, spring (1000, 40, mass .1) |
| Controls that show when you point at a row | In at once, out over .15s |
| Less motion turned on | Nothing slides or grows |
| Sidebar folds | Width springs (stiffness 420, damping 38) |
| Board card dropped | Flies to its place, 200ms |
| Message at the bottom | Slides up its whole height and fades, .4s, goes the same way, stacks with an 8px gap, can be swiped away |
| Switch | Knob stretches across, .1s; colour .15s |
| Tick box | At once |
| Progress ring | .6s |
| Edge of something that scrolls | Fades out where there's more, driven by the scrolling itself |
| Changing page, next item | At once |

## How a moment is scored, out of 5

1. **There.** Something moves where Linear moves something, over at least two frames in between.
2. **Same idea.** The same things change (opacity, size, position, height) by a similar amount, within half as much again. Half
   the mark if only some do, or if Prospect adds movement Linear doesn't have.
3. **Same length.** 95% done within a quarter of Linear's time. Half the mark within a half.
4. **Same curve.** Laid over Linear's own curve, frame by frame, the average gap is under 6%. Half the mark under 12%.
5. **Holds up.** Turned round halfway it carries on from where it is (nothing jumps more than a fifth in one frame), and no
   frame takes longer than 25ms. Half a mark each. (Fast springs cover a fifth in a frame anyway, so it's the step at the turn,
   over and above the biggest step in a normal run.)

If Linear moves something and Prospect just cuts, it's 0 for the whole moment. (Tightened on 24 Dec before anything was built: a hard
cut was picking up a mark for changing the right thing, which is more than it deserves. On the starting run it costs 2.4 points: 62.5, not 64.9.)

Where Linear does nothing, on purpose, it's 5 if Prospect does nothing and 0 if it moves.

Each moment counts 3 if it happens all day (highlight, press, menus, changing page, next person), 2 if many times a day, 1 if
now and then. The score is points earned over points possible, out of 100. Linear is 100 by definition.

Every moment is played three times from a fresh page and the middle result counts, so one lucky or unlucky frame doesn't. The
scorer tests itself first: Linear's own curves have to get full marks, a hard cut none, and the right move at half speed less.

**Not scored**, because Linear's side couldn't be measured fairly: folding a long group in a list, how content appears once it
has loaded, how a tooltip leaves.

**Your calls.** Where Hayden has asked for something different from Linear it still scores what the rules give it, and the
report says how many points that costs.

## Scores

| When | Score | What it was |
|---|---|---|
| 24 Dec, before | **62.5** | Everything as it was live that evening, after two rounds of motion work |
