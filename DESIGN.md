# Prospect design case study

Written 20 November 2026. This is the reference every design change is checked against.

## Product

Prospect is a calling and pipeline tool for one real estate prospector (Marlowe, Dignam Real Estate, Bulli), used on a desktop and a phone.

- Most frequent actions: log a call result (No answer, Not selling, Call back, Lead, Appraisal), follow up a lead, book a person on a call sheet.
- Highest risk action: marking someone Do not call, and any stage change in the pipeline (Listed, Sold).
- Most valuable action: booking an appraisal.
- Returning user arrives on: the Calls screen, next person ready.
- Rhythm: Monday and Tuesday cold calling (about 100 calls a day), Thursday and Friday call sheets for Saturday open homes.

## Decisions the owner has already made (do not reverse without asking)

1. Dark theme throughout.
2. Professional, not soft or colourful: neutral surfaces, colour only where it means something.
3. Result buttons stay full colour (purple, red, amber, blue, green).
4. Reason boxes on the call screen stay coloured, one colour per kind of reason.
5. Logo: white house in a blue speech bubble.
6. Desktop: collapsible, draggable left sidebar with a Pipeline group (Leads, Appraisals, Listings). Phone: bottom bar.
7. Simplicity first: extras live behind a three dot menu; one primary button per view; progressive disclosure.
8. No photos in lists (Street View cost); photo only on the person being called.
9. Page titles are plain titles, not menus. Pipeline pages are titled Appraisals and Listings.
10. No red notification dots. No overnight job warnings in the app.
11. App copy: plain words, no dashes.
12. Accent stays the current blue, #2563eb (decided 20 November).
13. Dark mode only, no light theme (decided 20 November).
14. Keep today's density; refine it, do not make it more spacious (decided 20 November).

## Foundations as measured (grep, 20 November)

| Foundation | In use now | Notes |
| --- | --- | --- |
| Font sizes | 24 distinct (8px to 44px), incl. 9.5, 12.5, 13.5, 14.5 | 13px used 109 times, 14px 77, 15px 51 |
| Font weights | 400, 500, 600, 700, 800 | Inter loaded only to 700, so 800 is synthesised |
| Colours | 114 distinct hex values | #3b82f6 hard coded 16 times although the token is now #2563eb |
| Radii | 18 distinct (3px to 999px) | |
| Padding values | 154 distinct | |
| Gaps | 15 distinct (1px to 24px) | |
| Control heights | 30, 32, 34, 36, 38, 40, 42, 44, 46 | nine heights for buttons and inputs |
| !important | 428 | sign of layered overrides fighting each other |
| Button classes | b2, pri, primary, ghost, sec, iconbtn, ib2, ib3, lact, cbk, go4, cl3, qc2 and more | at least 13 button looks |
| Overlays | openSheet2 (41 uses), raw #sheet innerHTML (10), uiAsk (15), confirm (2) | four dialog systems |
| Icons | Tabler icon font (101 uses) and custom inline SVG ic2 (74) | two icon sets |
| Breakpoints | 899, 900, 901, 1000, 1250, 760, 640, 600, 380, height 700 | ten breakpoints |
| Code structure | index.html (old UI) with v2.js layered on top through 59 function wrappers | |
| Motion | new version: docs/design/motion.md (all of it lives in app/src/ui/motion.ts). Old version: speeds .1s to .3s, only transform, opacity, filter and colours move | new: tools/micro_check.js; old: tools/motion_check.js scores it out of 100 (HAY-62) |

## Stack

Static HTML, CSS and vanilla JavaScript on GitHub Pages, Supabase backend. No framework, no build step. Inter from Google Fonts. (11 Dec 2026: a rebuild in React and StyleX has started in `app/`, built into `v2/`, behind a switch; see docs/rebuild/PLAN.md. Until it replaces this app, this paragraph describes the live app.)

## Design system and mockups (20 November)

The tokens, brand book and twelve components live in the Prospect design system: https://claude.ai/artifact/BKsy6wTh6ryg6mxrrmSQY7
Mockups of the call screen, Leads list and lead panel, desktop and phone: https://claude.ai/artifact/YMTPfxcFYqWLVgfmQvA5KS
Both are proposals for approval. The app has not been changed to match them yet.

## Standard set (5 December, HAY-18)

Every screen and pop up uses only these. `node tools/with_server.js node tools/design_check.js` opens all 91 screens, pop ups and states (call results, toast, map panels, folded sidebar) at desktop and phone width and scores how close the app is (add `-v` to see where any odd value is used). `python3 tools/tokens.py --write` snaps stray values back.

| Foundation | Standard |
| --- | --- |
| Text sizes | 12 13 14 16 20 28 (44 for big numbers) |
| Text colours | #f2f4f7 #a3acb9 #858e9c white, accent #93c0ff, green #7ee2a8, amber #ffc864, red #ff9aa6, purple #d4c4fd, teal #5eead4 |
| Weights | 400 600 700 |
| Corners | 4px controls and cards, 8px sheets and panels, round for dots and pills |
| Control heights | 24 32 36 44 56 |
| Spacing | 2 4 6 8 10 12 14 16 18 20 24 32 40 |
| Icon sizes | 14 16 20 24 32 |
| Surfaces | #0a0c0f #111419 #171b21 #1a1f26 #262c35 #2a303a #363e4b #3a4250, accent #2563eb, accent tints #162544 and #1e3a8a, scrim (base at 88%), result tints: colour 20% over #151a21 |
| Borders | #232831 #262c35 #2c333d #363e4b #636b79, accent #2563eb and #2a4a7a, result borders: colour 55% over #151a21 |
| Fonts | Inter, JetBrains Mono only for keyboard keys |
| Shadows | inset bottom hairline, inset 1px outline, lift 0 8px 24px, search focus ring |

Fourth pass (5 December): the toast is dark like everything else (#2a303a, blue Undo); maps use Inter, not the map library's Helvetica; map panels use the lift shadow and hug their content on phones; a lone last option in a two column pop up spans both columns so it never wraps.

Fifth pass (5 December): a home photo that has not loaded shows the grey house placeholder everywhere; a home with no number keeps the call button's square (dashed, phone with a slash) instead of loose text; the map error sits in the middle of the map with its icon; Card drops Map and List fill the width on phones; Appraisals, Listed and Sold rows line up with their tabs on phones.

Sixth pass (6 December): Messages uses the app palette (green tint for your bubbles, chips, counts and tags; avatars in the five result colours; blue send button; no bubble shadows; names 16, rows 14, message box 16 so iPhones do not zoom); the phone Messages list no longer runs off the right edge; red Delete buttons use the red result style (tint, red edge, light red text); three border greys only (#232831 lines, #2c333d controls, #636b79 inputs); #262c35 backgrounds and #2a4a7a edges merged into #2a303a and the blue result edge; switches turn blue when on; the selected lead has a full blue outline. Score 7.5 to 9.8 on desktop, 7.8 to 9.8 on phone.

Seventh pass (9 December): joined bar segments use plain 2px corners (no half rounded ends); the last 8px corners on small things (search call button, chat bubbles, day chip, Handover box, Health rows) are 4px, sheets and panels keep 8px; odd gaps 1 3 5 9 11 snapped to 0 2 4 8 12 (fact strips on the call screen now have 2px joins); 18px icons are 16 (20 in tiles); Messages search and header buttons are 36 high; the phone call button is at most 56 high; one red (#ff9aa6) and one green (#7ee2a8) for text; chat bubbles use the accent tint #162544. Kept on purpose: the 34px phone number on a computer, the outcome bar tints and the 36px Handovers circle. The design check no longer counts drawings over 64px as icons. Score 7.4 to 8.6.

## Design engagement (11 December)

Hayden: "the functionality is getting really good but the design needs help". Every screen and pop up was photographed and measured on 11 Dec (pictures and numbers in docs/design/2026-12-11, contact sheets sheet-d* computer, sheet-p* phone, sheet-pop* pop ups).

### The real problem: drift, not single screens

Several agents restyle screens at the same time, each inventing its own parts. Measured, not guessed:

| Measure | 20 Nov | 6 Dec | 9 Dec | 11 Dec | How |
| --- | --- | --- | --- | --- | --- |
| Consistency score | | 9.8 | 8.6 | 6.3 | tools/design_check.js |
| `!important` | 428 | | | 3,596 | grep over v2.css, index.html, js |
| Button classes | 13+ | | | 153 | distinct `<button class=` |
| Tab and choice bar styles | | | | 16 | seg2, tb43, tb41, tb23, sg9, sg58 ... |
| Backgrounds / border colours / text sizes | | | | 32 / 15 / 11 | design_check (standard 16 / 8 / 7) |

A fixed screen drifts again the next day unless every agent builds from the same parts and a check stops a screen getting worse. So the set up comes first:

- **The kit**: kit.css, drawn live at kit.html (also on the live site at /kit.html). Fourteen parts modelled on Settings, the screen Hayden named as the look to match: icon tile, page tabs, choice bar, row, group label, section heading, buttons (main, secondary, danger, done), text box, search, fact strip, count and tag, empty, error, loading.
- **The gallery**: `node tools/with_server.js node tools/gallery.js <folder>` photographs all 95 screens and pop ups at 1440 and 390 wide and scores each against the taste file: full colour share, sentences, outline boxes, rounded corners, empty share, text sizes, scroll. index.html in the folder is a contact sheet for before and after.
- **The taste gate**: tools/check.sh step 14 runs the gallery and `tools/taste_gate.js`, which fails if any screen gets worse than docs/design/taste-baseline.json. A new baseline is saved only after Hayden has seen the screenshots.
- **The lane rules**: .github/lanes/screens.md and taste.md now point every screen agent at the kit and the gate, and taste.md opens with the 7 Dec correction (mellow like Settings) so it no longer contradicts itself.

### Principles Prospect is judged by

1. The call loop is sacred: nothing adds a tap or a line of reading between one call and the next.
2. One kit, every screen: a part that exists in kit.css is never redrawn by hand.
3. Flat and mellow: rows flat on the page, dark tiles with coloured icons, colour only for the main action, call results and status.
4. Labels and data only: no sentences on screens (Hayden's minimal text law).
5. Space earns its place: no empty boxes; an empty screen is one bold line and one blue button.

### What is wrong, ranked (authority in brackets)

Critical
1. Drift (measured, above). Fix: the kit and the gate, then move screens onto the kit one at a time.

High
2. Desktop pipeline lists are mostly empty: Sold 95%, Listings 92%, Appraisals 91%, Search 85% of the main area holds nothing; a few rows sit at the top of a dark void (measured by the gallery; taste: maximum use of space). Fix to show Hayden side by side: list with the first person's panel open beside it, as Leads does, or a two column board. **Done 11 Dec (Hayden's picks):** the first person opens beside the list when you arrive (1200 wide and up), rows are one line (stage ring and name, address, note, next) with the result buttons left to the panel, and group labels on every list are quiet bars with a coloured edge and a count (js/93-pipe-list.js). Appraisals empty 91 to 80, Listings 92 to 85, Sold 95 to 91 in the thin demo. Search still to do.
3. Grey house placeholder boxes on every Calls list and call sheet row, phone Appraisals and Listings rows, and the call screen photo (taste: "placeholder icons that carry no information" is a listed dislike; decision 8: no photos in lists). Fix: rows lose the empty square; the call screen shows the fact strip instead of a blank photo.
4. Sentences on screens: Teams 15, Handed out 11, Handovers 10, Handover 8, Stock 6 on a computer; Settings ("A better call order is ready. Tested on past calls..."), Card drops ("Zooming may stutter on this computer..."), Group chats, Focus and Connect your Mac pop ups (owner rule: minimal text law). Fix: delete the lines, keep labels.
5. Sixteen tab and choice bar styles: Support uses outlined pills, Messages uses small chips, Stats a grey segmented bar, Pipeline a joined bar (measured; taste: one joined tab bar). Fix: k-tabs and k-seg everywhere.
6. The call screen notes box is an empty box filling half the left column on a computer (taste: large empty boxes). Call loop, so show options first: notes start at three lines and grow, the space goes to history and their street.

Medium
7. Pop up forms use outlined inputs (#636b79 border 948 times) instead of the dark field with a blue edge (taste). Fix: k-field in every sheet.
8. Stats: a large grid of empty dots for a week with 9 calls; the year view becomes stripes (measured empty; taste). Fix: progress as filled blocks only up to the target, bars for results.
9. Messages handover screens: small chip tabs, a Back text link with a gap on phones, wordy rows. Fix: k-tabs, k-row, labels only.
10. Too many values: 11 text sizes (standard 7), 32 backgrounds (16), 15 border colours (8) (measured). Fixed as screens move onto the kit, not by snapping old CSS.

Low
11. Support What's new uses outlined, rounded image frames (gallery: outlines 3, round 3).

### Order of work

One screen at a time, before and after screenshots, Hayden picks between options where taste is open:
1. Pipeline lists on a computer (Appraisals, Listings, Sold, Search): biggest empty space, no risk to the call loop.
2. Messages handover screens: sentences and tabs.
3. Calls list and call sheet rows: placeholder boxes.
4. Pop up forms: kit fields.
5. The call screen: options side by side first, because it is the call loop.
6. Stats.

The 20 percent that does 80 percent: the kit and the gate (stops drift on every screen at once), deleting sentences (owner rule, cheap, every screen), one tab bar (seen on almost every screen), removing placeholder boxes (on the most used lists).

### The kit, second pass (11 December, evening)

Hayden named Linear as the reference ("amazing UI and animations, very thoughtful") and asked for screens that are recognisable without words, polished, and not looking made by AI. Added:

- **Linear screenshots**: the 53 from the 4 Dec audit are in docs/design/linear. What Prospect takes from them and what it keeps of Hayden's own picks is in .github/lanes/taste.md, "Linear is the reference".
- **Icon dictionary** (kit.js `KIT.ICON`): 37 meanings, each with exactly one of the app's icons. Two clashes found and fixed: handover now has two arrows (was the team icon) and email an @ (was the card drop envelope); both added to P2 in js/01-base.js.
- **Colour dictionary** (`KIT.COLOUR`): main and selected blue, overdue and danger red, today light blue, done green, waiting amber, the five call result colours, and the nine stage colours from the organisation standard. Everything else is grey.
- **Stage icon**: removed 11 Dec. Hayden saw the ring on the pipeline rows and said get rid of it. Don't show a stage as an icon.
- **States**: hover, pressed (scales to 0.97), keyboard focus ring, disabled, busy (a slow spinner, about 2 seconds a turn, the speed that feels shortest to wait for), done (green with a tick).
- **Motion** (24 Dec, Hayden: "use linear as a 100/100 measure", and never for the sake of it): an animation has to show something a hard cut wouldn't. Every speed and spring is Linear's own, read out of Linear: highlights in at once and out over 150ms, nothing shrinks when pressed, menus on its spring, pop ups 200ms (up from the bottom edge on a phone, pulled down to close), messages stack, lists fade at the edge where there's more. Nothing moves on logging a call, changing page, stepping through people or sorting; by itself, only a list making room for someone new. Scored 96.5 against Linear's 100, from 63.2: docs/design/motion-vs-linear.md. Rules: docs/design/motion.md.
- **New parts**: chip, menu (key on the right, tick on the current choice), toast with one action, selection bar.
- **Never list**: on kit.html and in taste.md.
- **New gallery measures**: AI look (gradients, soft shadows under in-page things, ALL CAPS, arrows on links), loose edges (text lining up with nothing), off grid spacing, icon sizes. The gate fails on any rise. First findings: the call screen's empty photo box is a gradient placeholder and uses 7 icon sizes; Add a person (pipeline) has 32 loose edges; Stats 27.

### Making improvements stick

Design audits usually fail for five reasons: the list is long and nothing on it gets finished; fixes drift back as other changes land; every choice becomes an argument; the redesign is too big to ship; nobody can tell whether it got better. Prospect's answer to each:

| Why audits fail | What Prospect does |
| --- | --- |
| Nothing gets finished | One screen at a time, each finished and pushed the same day, with before and after screenshots |
| Fixes drift back | The kit (agents build from it) and the gate (check.sh step 14 fails when a screen gets worse) |
| Arguments over taste | Hayden picks between two real options; his pick is final; the taste file records it |
| Too big to ship | No big redesign: small changes behind the same check, each easy to undo |
| No proof | The gallery's numbers before and after, and the consistency score, on every change |

Nightly check (added 11 Dec, Hayden: "wait for me"): .github/workflows/taste.yml runs the gallery and the gate at 9pm Sydney; if any screen got worse, tools/taste_report.js opens one Linear issue in HAY with no Area label (or comments on the open one), listing the screens, tonight's averages and the day's commits. It catches regressions from agents that skipped check.sh.

### Hard rule: negatives left, positives right (11 December)
Hayden: "make the negative buttons on the left side and positives on the right make that a hard rule." In any row of choices, Lost, Cancel, Delete, Withdrawn, Another agency, No answer and Not selling sit left of Save, Listed with us, Sold, Book, Confirm. PNEXT (js/03) is in that order, so the deal results read Lost, Another agency, Listed with us and Withdrawn, Sold. The gallery counts any row that breaks it (`order`) and the taste gate fails it with no baseline allowance. On 11 Dec all 191 screens and pop ups passed after the deal bar was turned round.
