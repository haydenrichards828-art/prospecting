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

## 25 Dec: the computer's panels, one at a time

Hayden on the version above: "too messy, too many components and not enough space". A stripped back version (plain words, no
tiles, icons or colour) went live for an hour: "this is a lot worse". What he wants: "it has to look like the desktop version
but theres too much stuff in a small space".

So the tiles, icons, colours and order are the computer's, and nothing is taken out. What changes is how much is up at once.
The computer's left panel is already about as wide as a phone, and it looks calm there; the phone was crammed because three
panels were stacked on one screen. Now each panel has the screen to itself, behind one joined bar (`Tabs`):

| Screen | The bar |
|---|---|
| A call | Call, House, History. Call is the left panel in the same order: number, why, last thing said, notes, results, skip |
| A person | Person, Appraisal or Listing (it opens there from those lists), Matches, House, History |
| A buyer from an open home | Call, Notes, Invite text |
| A home for sale | Buyers, Details |

The house photo sits beside the name, where the computer has it. Tap it for House. Every main panel fits an iPhone with no
scrolling (393 by 852); on the smallest ones (375 by 667) Person scrolls a little. Zoho did the same with its CRM: the phone
page follows the web one, with the panels as tabs. Google's layout guide says the same: one panel when it's narrow.

**Never simplify the phone by dropping the look.** If a screen is crammed, split it by panel.

## 25 Dec, afternoon: calm like Linear's phone app

Hayden on the panels: "still too busy, look at linear in terms of spacing and visual cohesion". Linear was measured on his own
workspace at phone size and on its App Store screens: colour covers 0.3% of a screen, only in small icons, and there isn't one
solid coloured block. A call here had 14.5% and five blocks. Nothing was taken out; these rules decide how it looks on a phone:

1. **One bright button.** Blue is the main thing you'd press (the number, Call 6 people, Save), at the bottom, always in the same place.
2. **Icons keep their colour and lose their solid tile.** Results, headings, sheets, workflows, reasons on card drops.
3. **What's chosen:** a page or filter word gets a quiet grey block (`raised`), the others have none. In a form or filter sheet,
   where you must see what's picked, it's the dark blue (`accentSoft`). Never the bright blue.
4. **Facts that belong together are one block** with 1px lines inside. What isn't known is grey, never blue.
5. **Entries (notes, calls, sales) have an 8px dot**, not a coloured edge. The edge stays on the board and Stats.
6. **Group words** (Overdue, Urgent, Calling) are plain grey words, 44px, no bar behind them.
7. **Spacing:** 16 from the edge, 16 between blocks, 24 between groups, 8 from a heading to its block, rows 48 or 64.
8. **At most three icons along the top.** The rest is behind the dots: a call has Text them, Listed with us, Something is wrong,
   Do not call; a person has Edit, Send info, Hand over, Refer.
9. A buyer's call is laid out like any call: Text, the number, Skip along the bottom.

| Colour on the screen | Before | Now |
|---|---|---|
| A call | 14.5%, 5 blocks | 4.2%, 1 block |
| A buyer's call | 13.9%, 5 | 2.7%, 1 |
| A person | 6.8%, 5 | 4.8%, 1 |
| An appraisal | 15.2%, 4 | 4.7%, 1 |
| Messages | 9.6%, 7 | 0.7%, 0 |
| Leads | 1.3%, 2 | 0.1%, 0 |

What's left is the one blue button. The computer version doesn't change: every one of these is inside the phone's media query.

## 29 Dec: the new screens on a phone, first Calls and people

30 Dec, one step at a time (Hayden: "too many components ... keep all the features", he picked this from three): the bottom of a call or a person
first has only Skip or Next, the number and Result. Ringing or Result swaps in the notes and results; the phone beside the notes brings the number
back. iD4me, Text and Share are under the dots. The @, clip and save only show while a note is typed. With no number, the blue button is iD4me.
A page that reloads within 15 minutes of ringing opens on the notes. Do the same elsewhere: show what's needed now, the rest one tap away.

30 Dec: a call and a person have no top bar while the house shows (Hayden: "this is taking too much space"). The photo goes to the top of the screen,
the arrow and the dots sit on it in dark squares, and the bar comes back with the person's name once it has scrolled past. The list's name and
0 / 100 are on the list itself.

Hayden: "it needs to deeply reflect the desktop design and be completely frictionless", with Linear as the reference. Linear's own
app was opened on a pretend Android phone and measured (420 dpi): list rows 48dp in one line, inbox rows 94dp, 13 rows to a
screen, menus 50 to 52dp a row, one bar at the bottom, and an issue has its title in the bar, its facts in one strip that stays,
what happened scrolling under it and the comment box pinned at the bottom. Here before: 3.5 people to a screen, and on a call the
house was last, half under the results.

1. **A person or a call** (`next/Person.tsx` PhoneMan, used by every one of them): the house first (148px, 104 on a short phone)
   with its rooms on it, the name, tags in one line that slides, then the number and two or three buttons. Those and the two tabs
   stay when it scrolls, and the name moves into the bar. History is one tab, House (a call) or Details (a lead) the other; tap or
   swipe. Notes and results are pinned at the bottom, notes above results, as on the computer. The dots are in the bar.
2. **A call is a page over its list**, like a lead is over Leads: no tabs under the results to hit by mistake, and a swipe right
   shows the list.
3. **A row in a list is three lines and always 78px** (`parts.tsx` Row): name and what kind, where, then when and what was said,
   fading at the edge. Tags are changed on the person, not in the list: a tap on a row always opens it.
4. **While a note is typed** the house, number and tabs step aside so what was said last can be read; the results stay on the
   keyboard, so a note and its result are one flow.
5. The number shrinks to fit its button; nothing in that row wraps unless there are two numbers.

People on a screen: about 3 and a half before, about 8 now. House on a call: a scroll before, first thing now. 21 everyday jobs
(`tools/phone_jobs.js`) work on three phone sizes. The old layout wasn't timed with the same test. These take one tap more than they
did: another tab, another list, the filter or search from inside a call; the previous person (under the dots); a tag from the list.

## The rules

1. **One thing at a time.** A phone never shows two panes. Something you open is a page over the one you were on
   (`PhonePage`), and everything that was a pop up comes from the bottom (`BottomSheet`), by your thumb.
2. **The main action is pinned at the bottom.** Call on a person, Call N people on a list, the results on a call. What you
   read is at the top, what you press is at the bottom.
3. **Three ways back, always all three:** the arrow, a swipe right from anywhere, the phone's own back. A sheet: the X, pull
   it down, tap outside, or back.
4. **16px in from the edge. 52px bars. 60px rows of two lines.** Flat rows with a hairline between them; group names stay at
   the top while their rows scroll under. Filled blocks are for things you press or type in, not for every row.
5. **Icons in bars have no box.** The bar is a title and up to four plain icons, 44px each.
6. **Anything you tap is 44px, or has 44px around it** (`data-hit`). 40 is the least the check allows.
7. **Names 15px, the rest 13, never under 11. Boxes you type in 16px**, or an iPhone zooms the page and stays zoomed.
8. **No hover on a phone, so nothing may rely on it.** An empty cell says what it's for in a word (Price, Timeframe) where the
   computer shows a plus and a tip.
9. **No number beside a group's title** unless it's folded, when you can't see what's in it.
10. **A sheet sits one step lighter than the page,** and so does everything on it, so a box to type in is still a box.

## What it's made of

Nothing new was installed. Base UI's Drawer (already in the app) does the sheets.

| File | What |
|---|---|
| `app/src/ui/phone.tsx` | PhonePage, BottomSheet, PhoneMenu, Tabs, PRow, PGroup, Dial, BarButton, GrowNote. A screen never sizes or places these itself |
| `app/src/ui/stack.ts` | Back, swiping, the keyboard |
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

## The Phone page

29 Dec, Hayden: "I hate working on my phone so could you make a phone in the app". Phone in the computer's menu is the app itself
in a phone sized frame: iPhone, a small one, a large one, with made up people or the real ones. In that frame the mouse is a
finger (a drag scrolls, swipes and pulls work, nothing lights up under it), the clock and the bottom bar take their space, a
keyboard comes up when you type, and it keeps its own place. Real people are real: a result pressed there is saved. It only
shows on a computer that has opened `v2/?phonepage=1` once, so other people never see it. It isn't Safari: the last look is
still on a real iPhone. `screens/PhoneView.tsx`, `ui/framed.ts`, checked by `tools/phone_page.js`.

## Checking it

`tools/v2_phone.js` opens all 66 phone screens, pages and sheets listed in `tools/phone_states.js` and fails on anything too
small, under the clock, cut off or zooming. `tools/phone_moves.js` uses a real finger: swipes, pulls, the back button, the
keyboard, search and tasks. Both are in `tools/check.sh` (18b, 18c). Add a line to `phone_states.js` with every new screen.

It can't be tested here on a real iPhone. The keyboard and the swipe from the very edge are the two things to try on one.

## Read for this

Linear's phone app (docs/design/linear 50 to 52) and its write up of the new tab bar; Emil Kowalski on making web apps feel
native; Apple's 44 point rule and bottom sheets; Base UI Drawer; Google's modern web guidance on going back
(stack-drill-down).
