# The phone version

24 Dec 2026. Hayden: "we need to really work on the mobile version of the app, it looks horrible. I want my software to be
and feel high quality like Linear." Every phone screen, page, sheet and menu was photographed and measured, the best phone
apps and guides were read, and the phone version was rebuilt from its frame up. This is what was wrong, the rules that came
out of it, and how to keep it that way.

## What was wrong

It was the computer version squeezed. Measured as an iPhone (393 by 852, with the clock and home bar taking their space):

| | Before | After |
|---|---|---|
| Screens with words or buttons under the iPhone's clock | 32 of 32 | 0 |
| Buttons too small for a thumb | 288 of 769 | 0 of 948 |
| Boxes that make an iPhone zoom in when you tap them | 64 | 0 |
| Phone's back button | left the app | goes back one step |
| Swipe to go back, pull a sheet down | no | yes |

By eye: the call list was crushed beside a 240px sidebar, titles read "Card d...", a person closed with an X in the corner,
pop ups opened in the middle, Messages had two headers, and Support scrolled inside a scroll.

## Round two, 25 Dec: too much on every screen

Hayden, after using round one: "The mobile version looks too messy. We have too many components and not enough space. You
need to work on making it not feel squashed", and "its usability is not as good as desktop". Round one fixed fit, not
crowding. So everything you can see before scrolling was counted (things to press, filled boxes, lines, words and icons;
`tools/phone_calm.js`), and the everyday jobs were done on both with the taps counted (`tools/phone_taps.js`).

| | 24 Dec | 25 Dec |
|---|---|---|
| Pieces on a screen, average of the 57 in both | 54 | 37 |
| Calls | 89 | 30 |
| A person | 101 | 50 |
| Stats | 141 | 51 |
| Filled boxes, average | 14.7 | 7.1 |
| Lines, average | 3.5 | 0.9 |
| Taps for 18 everyday jobs, computer 40 | not counted | 40 |

Only one job takes a tap more than the computer: Stock (and what else is under More), because the bar at the bottom holds
five. One takes a tap less: a follow up, which has the usual days as buttons over the date wheel.

What went: the board (a phone can't show four columns; swipe between the four lists instead), the + on pages with nothing to
add, tiles behind icons, lines under rows, empty boxes for things not known yet, and results before you've rung anyone.

## The rules

0. **Take away before you arrange.** Words sit straight on the page. A filled block is only something you press or type in.
   What isn't known isn't shown: it waits behind one "Add details". One main button; the rest is behind the three dots. One
   thing on the right of a row. `tools/phone_calm.json` holds each screen's limit, and going over it fails the check.

1. **One thing at a time.** A phone never shows two panes. Something you open is a page over the one you were on
   (`PhonePage`), and everything that was a pop up comes from the bottom (`BottomSheet`), by your thumb.
2. **The main action is pinned at the bottom.** Call on a person, the results on a call. A call has two halves: before it, who
   they are and Call; after it (or after Result), the note and how it went. It stays there if you leave the app to ring. What you
   read is at the top, what you press is at the bottom.
3. **Three ways back, always all three:** the arrow, a swipe right from anywhere, the phone's own back. A sheet: the X, pull
   it down, tap outside, or back.
4. **16px in from the edge. 52px bars. 68px rows of two lines,** with space between them and no lines. Group names are plain
   grey words, red when late, and stay at the top while their rows scroll under.
5. **Icons in bars have no box.** The bar is a title and up to four plain icons, 44px each.
6. **Anything you tap is 44px, or has 44px around it** (`data-hit`). 40 is the least the check allows.
7. **Names 16px, the rest 14, small labels 12, never under 11. A page's own title is 26 to 28. Boxes you type in 16px**, or an iPhone zooms the page and stays zoomed.
8. **No hover on a phone, so nothing may rely on it.** A choice on a page is a word on the left and its value on the right
   (`Detail`); in a sheet it's a word with chips under it (`Choices`). Tabs are bare words, underlined when chosen.
9. **No number beside a group's title** unless it's folded, when you can't see what's in it.
10. **A sheet sits one step lighter than the page,** and so does everything on it, so a box to type in is still a box.

## What it's made of

Nothing new was installed. Base UI's Drawer (already in the app) does the sheets.

| File | What |
|---|---|
| `app/src/ui/phone.tsx` | PhonePage, BottomSheet, PhoneMenu, Tabs, PRow, PGroup, Details and Detail, Choices and Choice, Big, Beside, ResultGrid, Dial, BarButton, GrowNote. A screen never sizes or places these itself |
| `app/src/ui/stack.ts` | Back, swiping, swiping between lists (`swipeSides`), the keyboard |
| `app/src/base.css`, "phones" | Text sizes, no page bounce, 16px boxes, the 44px space |

- **Menus and pickers need nothing.** `Menu`, `Anchored`, `Sheet`, `Modal`, `Pop` and `Side` turn into sheets or pages on a
  phone by themselves.
- **Back.** Each open page or sheet is a step in the browser's history (`useLayer`), so the phone's back closes the top one.
- **The keyboard.** An iPhone slides the page up behind its keyboard instead of making it shorter, so what you're typing in
  can end up hidden. The app is made as tall as what you can see (`--app`), and anything marked `data-kb-hide` (the tabs, the
  call button) steps aside while you type. Android does it by itself (`interactive-widget=resizes-content`).
- **On the home screen** it opens full screen, with its own icon and a dark bar.

## Motion

A page slides in from the right in 280ms and leaves in 220; a sheet rises and leaves in 200, Linear's own speed and curve. The computer version
opens a page with no movement at all (docs/design/motion.md), and a phone is the exception for a reason: the slide is what
tells you that swiping right will take you back. A page your finger has already dragged away isn't animated a second time.
With reduced motion on, both just appear.

## Checking it

`tools/v2_phone.js` opens all 75 phone screens, pages and sheets listed in `tools/phone_states.js` and fails on anything too
small, under the clock, cut off or zooming. `tools/phone_moves.js` uses a real finger: swipes, pulls, the back button, the
keyboard, search and tasks. `tools/phone_calm.js` fails when a screen gets more crowded than its limit, and
`tools/phone_taps.js` when a job takes more taps than on the computer. All four are in `tools/check.sh` (18b to 18e). Add a line to `phone_states.js` with every new screen.

It can't be tested here on a real iPhone. The keyboard and the swipe from the very edge are the two things to try on one.

## Read for this

Linear's phone app (docs/design/linear 50 to 52) and its write up of the new tab bar; Emil Kowalski on making web apps feel
native; Apple's 44 point rule and bottom sheets; Base UI Drawer; Google's modern web guidance on going back
(stack-drill-down).
