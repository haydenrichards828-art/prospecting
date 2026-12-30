# Design library

30 Dec 2026. Hayden: "add more libraries to your memory: a component library, shading, colour, micro animation, general
research of potentials. I think we're hitting some sort of wall." One place to look before designing any screen.

**How to use it.** Read "Pick three" and the screen's own part, make three versions that really differ (each from a
different idea below), then drop any he has turned down before. Add what he picks and what he rejects, with the date.
Labels: **[have]** in Prospect now. **[idea]** never shown to Hayden. **[no]** he turned it down. Ideas are Claude's
opinion unless a source is named. Nothing here is a decision; his picks and `.github/lanes/taste.md` win.

## 1. Pick three (so options don't all look the same)
Change the *arrangement*, not the shade or the corner. Pick from three different rows.

| Way to arrange a screen | Good for | Costs |
|---|---|---|
| One thing at a time, the rest a tap away [have: phone call] | Doing the same job over and over | Extra tap to compare |
| Big number or photo on top, plain rows under | Knowing where you stand in a second | Less fits |
| List only, everything opens in a sheet from the bottom | Scanning lots of people | You lose sight of the list |
| Grouped by when (Today, This week, Later) | Tasks, follow ups | A person can seem to be in the wrong place |
| Grouped by where (street, suburb) | Card drops, Stock, open homes | Useless when you know the name |
| Sorted by who needs you most, one clear next step each | Start of the day | He must trust the order |
| Timeline down one side | A person's or a home's story | Slow to find one fact |
| Photo grid | Stock | Few per screen, needs good photos |

## 2. Shading library
Real values, worked out from `theme.ts` (cool preset). Contrast is against the words on it; 4.5 is the pass for normal text.

| Step | Colour | Job | text1 | text2 | text3 |
|---|---|---|---|---|---|
| side | #171717 | Side bar | 15.9 | 8.8 | 6.1 |
| bg | #1b1b1b | Page | 15.2 | 8.5 | 5.8 |
| n1 | #252525 | Rows, panels | 13.6 | 7.6 | 5.2 |
| n2 | #303030 | Headings, grey buttons | 11.7 | 6.5 | 4.5 |
| n3 | #3c3c3c | Chips, edges | 9.8 | 5.4 | **3.7 fails** |
| n4 | #4a4a4a | Lines between rows | 7.8 | **4.4 fails** | **3.0 fails** |
| selected | #232844 | Open row | 12.7 | 7.1 | 4.9 |

- Rule from the table: on a chip (n3) use text1 or text2, never text3. On n4 only text1.
- Each step is only 1.12 to 1.20 brighter than the last, so two steps side by side barely show. To separate two areas use a line (n4 on n1 is 1.73) or jump two steps. Don't stack three shades hoping it reads.
- Radix gives every step one job: 1 to 2 page, 3 to 5 a control at rest, pointed at, pressed; 6 to 8 edges from quiet to strong; 9 to 10 solid; 11 to 12 words. Ours match, except there is no separate pressed step and controls share their edge with chips. [idea] a pressed step between n3 and n4.
- [no] gradients and 3D shine ("very 2006"), Linear's own palette, blue tinted greys, lighter boxes floating on a darker page, shading over the end of a list.

## 3. Colour library
| Meaning | Full | At rest | Words | Icon |
|---|---|---|---|---|
| Main blue, lead | #344398 | #252e50 | #e4ebff | #afc1ff |
| Win | #285300 | #223715 | #e3f0dc | #a5d48b |
| Later | #7c3f06 | #48270d | #fce6d9 | #fcb17e |
| Bad | #7b1f06 | #4b241a | #ffe5de | #ffac97 |
| Nothing | #68227d | #3d2645 | #f4e5f9 | #e1aef3 |
| No result | #3d2b1a | #462908 | #fae7d7 | #f6b576 |
| Can't make it | #0b5c66 | #00383e | #d5f1f6 | #5fd8e9 |
| Late | #dc2626 | #4b231f | #ffe4e0 | #ffaba0 |
| Done | #16a34a | #16391e | #def1e1 | #90d89d |
| Warn | #d97706 | #47270c | #fbe7d8 | #fab27b |

- Never write these into a component; use the theme names (`tools/v2_colours.js` checks). The table is for looking.
- Later, Bad, No result and Warn are close to each other at rest. Never let colour alone tell them apart: keep the icon.
- How much: a calm screen is greys plus one blue thing. If more than about three colours show at once, make the rest grey icons. [idea] measure it: share of coloured pixels per screen in `tools/ux_measure.js`.
- [idea] Photos are the colour. On Stock and people let the house be the only colourful thing in a row.

## 4. Component library
Use the one we have. A new part needs a reason written here.

| Need | Use [have] | Other ways worth trying [idea] |
|---|---|---|
| Person in a list | `Row` in next/parts | Two lines at one fixed height; one next step on the right in place of tags |
| Home in a list | `StockList` | Photo 72 wide with address, price, one state; or a photo grid |
| Group title | `Groups`, `GroupBar` | Sticks to the top while its rows scroll under |
| Top of a person | `Head` | Attio moved name, key facts and main actions together at the top left in May 2026 |
| Facts | `FactRows` | Four that matter, then "All details", with a search in it (Attio does this) |
| Story | `Timeline` | Fold runs of small events into one line (Attio folds automatic ones) |
| Pop up | `next/pop.tsx` | None. Settled 28 Dec |
| Phone page | `PhonePage`, `InBar`, `InFoot` | None. Settled |
| Switch views | `Tabs`, `Seg` | Swipe between tabs with the finger |
| Quick action on a phone row | none | Swipe: one way rings, the other sets a follow up. ServiceNow allows up to three a side; use one each. Must also be reachable by a button |
| Empty | `Empty` | One bold line, one blue button |
| Waiting | `Skeleton` | None |

**Outside kits to borrow behaviour from (not looks):** Base UI (already ours: menus, dialogs, focus), Ariakit and React Aria
(keyboard and screen reader behaviour), shadcn/ui and 21st.dev (ready arrangements to look at), vaul (how a sheet follows a finger).
Adding one to the app costs size and a second style: copy the behaviour, don't install.

## 5. Micro animation library
Springs and times already in `ui/motion.ts`, what moves and never moves in `motion.md`. This is the menu for new ones.

First ask how often it's seen (Emil Kowalski's table): over 100 a day, nothing. Tens a day, almost nothing. Now and then,
normal. Rare, can be special. Logging a call is over 100 a day, so it stays still.

| Moment | Usual time | Prospect |
|---|---|---|
| Press | 100 to 160ms | Lights at once [have]. Shrinking to 97% is his standard; ours never changes size on purpose |
| Small pop over | 125 to 200 | 150ish [have] |
| Dropdown | 150 to 250 | Spring from its button [have] |
| Sheet or panel | 200 to 500 | 200 to 440 [have] |
| Out | quicker than in | [have] |
| Several things arriving | 30 to 80 apart | [no] everything fades together, .12s |

Never `ease-in`, never from size 0, only fade and move, keep fades when reduced motion is on.

Rare moments that could carry more [idea], none built:
- Listing won or sold: once, on the person's page. Happens a few times a month, so it can be special.
- Finishing the call list or the day's follow ups.
- A row swiped on the phone: the action's colour fills behind it and locks with a tick.
- Photo in a Stock row grows into the photo on the home's page (shows where it went).
- A street finished on Card drops: its houses fill along the street.

## 6. Screen by screen: what's left and three starts for each
**Phone Stock.** (a) Photo rows as tall as people rows, opens with the photo on top. (b) Photo grid, two across. (c) Next open home big on top, the rest rows under.

**Phone Stats.** Phone dashboards should be a simpler companion, not the computer's squeezed (ArcGIS guidance). (a) Three big numbers, each opens its own page. (b) Today against goal only, week and month behind one bar. (c) Plain rows: name, number, small bar. Keep the cubes for calls (his pick).

**Phone Tasks.** (a) Grouped Today, This week, Later. (b) One at a time like a call. (c) By person.

**Start of the day (doesn't exist).** HubSpot's phone app added a sales home in August 2026: the day's meetings, tasks and follow ups in order, each with a one tap next step. Closest to what Prospect is for. Ask first: he keeps cutting extra screens and wants Tasks just tasks.

## 7. References
| Where | For | Cost, as found 30 Dec 2026 |
|---|---|---|
| `docs/design/linear` | 53 Linear screens, 3 phone | Ours |
| Mobbin | Largest set of real app screens and flows. Has a Claude connector | Small free plan, paid monthly |
| Refero | Real web and iPhone screens, plain word search | Free part is about 3% |
| Page Flows | Films of whole jobs, Android too | Paid, 3 day trial |
| 60fps | Phone motion | Not checked |
| Close, Quo | He said yes to both for calling | Public pictures |
| Attio and HubSpot help pages and update notes | What changed and why | Free |

He said no to these for the call screen: Attio, Front, Clay, Mercury, Huly, Linear, Superlist, Folk, Wise. Later he named Linear, HubSpot and Attio as the big three overall. Mobbin itself says its screens show how products are designed, not that a design works.

## 8. Already turned down (check before showing)
Shiny buttons. Joined full width buttons in pop ups. Box behind an icon when pointed at. Gaps between columns. Floating
sections. Suggestion strips. Counts beside titles. "..." and hidden words. Plain words with no icons. Many squares. Muted
colour. Dark olive green fill. Stage ring on rows. Match cards. Follow up column. Solid red Delete. Fades at list ends.

## 9. What a library can't fix
More references give more ideas, not better judgement about this app. Three things nobody has seen yet: an agent other than
Hayden using it, a full day of real calls on it, and it on a real iPhone. Each will show faults no reference can.

## Sources
- Steps of a colour scale: https://www.radix-ui.com/colors/docs/palette-composition/understanding-the-scale
- Motion: https://github.com/emilkowalski/skills (review-animations/STANDARDS.md), https://emilkowal.ski/ui/you-dont-need-animations
- Attio person page: https://attio.com/changelog/2026/record-page-redesign
- HubSpot phone app: https://community.hubspot.com/t/august-2026-product-updates/157733
- Linear phone app: https://linear.app/now/linear-liquid-glass
- Phone dashboards: https://enterprise.arcgis.com/en/dashboards/11.1/reference/dashboards-on-your-smartphone.htm
- Swipes: https://horizon.servicenow.com/native-mobile/components/mobile-component-swipe-actions
- Screen libraries: https://mobbin.com/compare/best-mobbin-alternatives (written by Mobbin), https://21st.dev/blog/mobbin-alternatives
