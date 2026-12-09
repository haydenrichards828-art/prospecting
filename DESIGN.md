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
| Motion | speeds .1s, .15s, .2s, .25s, .3s; curves ease, ease-out, ease-in, cubic-bezier(.2,.8,.2,1); only transform, opacity, filter and colours move | tools/motion_check.js scores it out of 100 (HAY-62) |

## Stack

Static HTML, CSS and vanilla JavaScript on GitHub Pages, Supabase backend. No framework, no build step. Inter from Google Fonts.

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
