# The new screens (28 Dec 2026)

Calls, Leads, Appraisals, Listings, Sold, Lost, the Board and the person page, in the look Hayden shaped over 73 versions of a test page on 27 and 28 Dec. On for everyone since 28 Dec; off only when `dp_look2` is `old` (Settings, New screens, or `?look=old`). Code is in `app/src/next/`. The old screens stay behind that switch until he says so. `tools/with_server.js` opens the old look for the older checks; `LOOK=new` in front of one runs it on the new look.

## Where things live
| File | What |
|---|---|
| `next/look.ts` | The old and new switch, the list menu and the list beside a person |
| `next/next.css` | Every size and shade. Colours only from the theme (`--p-n1` to `--p-n4`, and `Soft`, `On`, `Ic` for result buttons) |
| `next/parts.tsx` | Row, Groups, Timeline, NoteBar, Results, FactRows, House, Ask, LeadTags |
| `next/Person.tsx` | Page (the frame of every person and call), Head, Side, NextPerson, NextDeal |
| `next/Bar.tsx` | The top bar, the pipeline's list menu, Wrap |
| `next/filter.ts` | Each list's own filter |

Screens keep their logic. `LeadPanel`, `DealPanel`, `DealBlock`, `CallOne`, `CallList`, `Rail`, `Board` and `SoldList` do the work as before and hand it to the new layout. Never write a second way to save something.

## Numbers
| | Computer | Phone |
|---|---|---|
| Text | 14, line 20 (19 in rows, 22 in history). A name and a phone number are 20 | 16, buttons 14. Same 20 |
| Weights | 600 for names, headings, buttons and values that matter. 500 for chips and facts. 400 for the rest | same |
| Top bar | 48 | 52 plus the clock |
| Group heading | 32 | 36 |
| List row | 48, grows with its words | stacks, photo full height |
| Board card | 46, photo 44 wide | 53 |
| Call button and its neighbours | 48 | 52 |
| Chips | 24 | 36 |
| Fact row | 32 | 44 |
| Result buttons | 56 on one line, 68 stacked under 660 wide | 76 stacked, always in reach |
| Notes bar | 54, grows to 220 | same |
| Edge padding | 20 in the middle, 16 in the right panel | 16 |
| Right panel | 30% of the window, 304 to 400. Photo 16:9 | full width |
| List menu and side list | 240 | the menu covers the page |

Shades, darkest first: side bar, page `bg`, rows and panels `n1`, headings and grey buttons `n2`, chips and edges `n3`, lines between rows `n4`. Words: `text1`, `text2`, `text3`. One blue, `accent`, for the phone number only (and Start calling).

Result buttons: colour turned right down at rest (`oklch(.31 .062 hue)`), light words, icon lighter again; full colour when pointed at or open.

## Measured (30 Dec, `tools/ux_measure.js`, at 1200 by 675)
Consistency: text sizes, button heights and button looks in use. Simplicity: words, boxes, bold share. Usability: 16 jobs (done, clicks, keystroke level time, answer time), contrast 4.5, 24px targets, half hidden buttons at 7 window sizes, unnamed buttons.
- Computer text is 14. 20 for a name or number, 22 for a Stats number, 10 for initials. No 12, 13 or 16, Settings and its pop ups included (`--t-sm` is 14 on a computer, set in App.tsx).
- Button heights: 24 tag, 32 small, 36 page, 48 beside the number, 56 results. No others.
- Bold is for names, headings and the one main button. Buttons beside the number, results and who a task is for are not bold.
- Tried and taken out: narrower name and tag columns in lists. Long addresses wrapped and every row grew.

## A list row
Photo, name over short address, first tag and "+N", their note over when you last spoke, then the phone. Pressing the tags opens the tag list without opening the person. Pressing the phone opens them and rings, with the same hours check. Sold and Lost add the price or result and the date.

## A person or a call
Who, the number, dots, Text or iD4me, Next or Skip. Tags. Anything that needs an answer ("How did the appraisal go?", a duplicate). History. Notes. Results. On the right: photo with the other photo in its corner, rooms, then facts.

## The menu and the list
They share one 240 column and are never side by side (Hayden, 28 Dec). With the list showing, the title's menu slides in from the left over it, and slides back out the same way. With neither, it slides in and pushes the page. Same movement for both, 0.22s. The list button swaps back to the list. The side bar has no Pipeline pop up in the new look: with icons only, Pipeline opens the list you were last on, and a second press opens the board.

## Pop ups (28 Dec, Hayden picked number 2, "Small buttons")
Everything is in `app/src/next/pop.tsx`, `pop.css` and `cal.tsx`. Forms keep their own code: `In`, `Area`, `Sel`, `B`, `Foot` and `Two` are the plain input, textarea, select, button and divs, and only change inside a pop up on the new screens. The old look gets exactly what it had.
- **One of each.** Text 14. Rows 40, bars 48, cells 56, in from the edge 16. Forms 440 wide, lists and questions 360, a menu or list as wide as what opened it and touching it. Phone: 16 text, rows 48, up from the bottom.
- **Cells.** The label sits in the middle until there is something in it, then moves up; it never goes. Lines are the 1px gaps between cells. A blue line grows along the bottom while typing. Our own lists, never the browser's.
- **Second owner or number.** A plus symbol only, no word. Pressed, it becomes its own full cell with an x. Left empty, it goes.
- **Buttons.** Small, on their own, never joined: Delete far left in red words, then Cancel, then the blue one. A question is one line, who it is about, Cancel and the answer. Red only for taking something away.
- **Menus.** Every row lights the same grey, red ones too. A list inside a menu slides in, 0.22s.
- **Calendar.** Four quick days with their real date, months that scroll on, a time row. Appraisals have No time on the left. A call back has one Pick a day row, with 6 months to 5 years along the top (it used to be two rows that did the same thing).
- **Turned down:** a red slab behind Delete, joined full width buttons, Save in the title, a second owner box that is always there, a label floating at the top of an empty box, the words Owner and Number beside the plus.

## Checks
- `tools/next_requests.js`: 38 jobs done in both looks send the same thing
- `tools/next_check.js`: lists, menus, filters, keys, dragging, folding, phone
- `tools/next_popups.js`: the pop ups used by hand
- Then `tools/v2_colours.js`, `micro_check`, `snags`, `v2_phone`, `calls_requests`, `deal_requests`

No page wide `:has()` in the css: Safari rechecks the page on every key.

## Stock, open home lists and search (29 Dec)

- Stock: the list matches every other list; a home opens as a page with its buyers in the middle and the house on the right. A buyer opened from it gets their whole page, and Back returns to the home. `tools/next_stock.js`
- Open home lists are ordinary call lists now (`next/Buyers.tsx`): same rows, same Start calling in the top bar, same call page, list button and results along the bottom. `tools/next_buyers.js`
- Every search icon is the one box (`FindBox`, `.n-find`): it slides open to the left, and an x sits exactly where the icon was, to clear and close it.
- Two numbers: the buttons take a second line when they don't fit. They never run under the photo.
- 24px under the last row of every list.
- An Undo message at the bottom must never stop the number keys: checks for an open box use `[role=dialog]:not(.toast)`.
- Top bar, every screen: the name on the left; filter, search, add on the right, always in that order and in the same spots. A screen without a filter leaves its spot empty. Start calling sits left of them.
- Call sheet around an address: the address is the title, a dark map, room around it, one slider, no zoning. `calls/area.tsx`
- The list button (`tools/next_peek.js`): resting on it shows the list over the page, leaving hides it, pressing keeps it beside the page.
- A home in Stock: the house on the left with a big photo, its buyers on the right (Hayden turned down buyers in the middle).
- 29 Dec: the Messages tab is gone (no WhatsApp groups, and an iPhone cannot pass on every text). Scheduled texts and templates are in Settings. Texting happens in the real Messages app.

## People, homes and history (29 Dec)
- Nothing is left behind when someone becomes a lead: the database adds their list notes, wants, email and call results (`20261229_carry_everything...sql`). Neighbour lists are not called open home lists.
- Sold for and Sold on are typed in one box (`ui/soldsheet.tsx`), asked when a home moves to Sold. Typed wins over Dignam's list and the government.
- A changed address: the photo, rooms and maps follow the new home at once (`useNewHome`); their calls and the deal stay with the old one, and the new home's earlier owner's calls never show.
- History shows Appraised, Listed, Sold and Withdrawn from the deal's own dates (`dealEvents`).
- Two numbers: each shows its owner's initials, only when it is known whose it is.
- What they want to buy (`next/buyform.tsx`): one box of dropdowns, no scrolling, 18 presses for every answer. Surrounding areas is a tick that names the suburbs it adds (`suburbs.ts`, middles within 2.5 km) and is on for anyone new. Homes beside a named suburb match, after the ones in it.
- Sold and Purchased people come back to Leads the day their follow up is due, with their stage as the first chip, and leave when it is moved on (`get_leads`). They stay off the board's Leads column.
- Moved, Purchased, Not ready, Do not contact and back to a lead are written into history by the database (`lead_history`).
## Who owned it (30 Dec, `tools/who_owned_it.js`, `supabase/migrations/20261230_who_owned_it.sql`)
- Three things are kept apart: the person (notes, tags, wants, numbers), the house (rooms, sales, value) and the deal, which belongs to one person at one house (`pipeline.lead_id`). Never find a person or a deal by the house alone: `dealFor` in `pipe.ts`.
- When a sale is recorded or an address changes to another home, the person lets go of the old one (`home_people`: who, which home, when). Their price clears, the old home's name and number clear, call backs there stop. Still listed: nothing moves until it closes.
- They keep their appraisal, listing and sale in their history with the old address on it, and the calls from their time there. The next owner starts clean; earlier calls on the house say Previous owner and the name.
- Whoever we know at that address takes the home over once it has sold. Nobody known: the house has no owner until one is added. A second person at a home someone is still on is not linked: they may live together.
- Undoing a sale, or fixing an address within ten minutes, puts everything back and leaves no trace.
- A home for sale and its seller are linked both ways by the home itself, never by a close address (`stock/link.ts`). Matches open in Stock; Back returns to the person.

## Sharing with other agents (29 Dec)
- **Share** sits beside Text on a person and beside the price on a Stock home. It replaced Another team in the three dots. Who, What for, by when, what goes in, the message, then Text, WhatsApp or Email. `next/share.tsx` is the look, `share.ts` the words and saving, `tools/next_share.js` the check.
- One request (`share_save`) makes the task, the "With Adam" tag and the line in the history. The message app opens in the same press. Undo takes it all back.
- Take over: the person stays on the list under With other agents, no follow up of our own, until Take back. Their earlier follow up comes back, or tomorrow if that has passed.
- Outside our office: needs the tick that the person said yes, and notes are left out until turned on. A group chat never gets a name, number or address. No link to Prospect in any message while this is in beta.
- **@** in a note or a new task offers our office only. The day is read from the words (today, tomorrow, a weekday, next week), otherwise tomorrow. No strip above the notes about it: the name and the day light up as they are typed, and the message after says if it could not be sent.
- Lines Prospect writes itself keep their message behind See message, and can be deleted but not edited.
- Agents came from the names on Dignam's listings, with no numbers. The first share asks for one and keeps it.
- What they want to buy: Price is one typed box (`readRange`: 900k to 1.2m, up to 1.1m, from 800k). No Land.
- A home in Stock (29 Dec, second pass): photos have room round them and 8 between, one big and two small, with how many more. Beds, baths, cars, land, type and days on one line, no boxes. Agents as two cards with their faces (`.n-ags`, the photo is a full length portrait, so it is zoomed to the head).
- Every ready made text on a computer opens in one box (`TextBox` in `ui/qr.tsx`): the message as a bubble you can type over, the home's photo under it, the code beside it. No "What the text says" anywhere. On a phone Text goes straight to Messages. `pitch` puts the home on its own lines and the link last.
- Stock list: buyers are a grey people icon and "4 buyers" as one piece, like the beds and baths beside it. Not a chip, and not a coloured number apart from its word (Hayden: worse). Only a real price is bold; Off market and Price on request are grey, Under offer has an amber dot. A buyer beside a home is a name and one grey line, all rows the same: money and bedrooms, or where they look. The rest is in the tip (icons, amber and three lines looked bad).
- The page you are on: its icon fills in with the logo's blue (not the pale accent), white words, no box; icons that are only lines have a solid drawing (`SOLID` in `ui/parts.tsx`), the same in the sidebar and the phone tabs. Pipeline lights with whichever of its lists is open.
- What they want to buy has no pop up (Hayden, 29 Dec): Suburbs, Budget, Beds Baths Cars on one row, Type and Must have, all in Buying (`BuyRows` in `next/buyform.tsx`). A list opens from its row; several ticks save once, on close.

## Card drops (29 Dec 2026)
- Top bar: how many (Top 1000), Map or List, Filters, search, plus. No Download. Filters came out on 29 Dec and Hayden asked for it straight back: keep it.
- One blue button on the page: Plan a walk, at the foot of the list. The map has 16px of room round it, with Mark dropped (was Highlight) and Full screen on it.
- Moving the map: close by it slides; further away the old picture stays up until the new place has loaded, then fades across. Never fly over blank squares.
- Streets are the same rows as every list: name, one grey line, letterboxes as an icon and number, a grey tick that turns green under the mouse.
- A picked street shows the houses themselves in blue with the number in white, never circles. Flats show first to last, 1-17/42. Green once dropped. A number only shows when it fits.
- Phone (30 Dec, Hayden: "the maps and the list should be completely separate"): three tabs, each the whole page. Streets (best first, opens here), Suburbs (best first, with the search), Map. A street or a suburb opens as a page of its letterboxes to tick, with a map button. Plan a walk is the same button at the foot of all three; while a walk is on, its name, how far, Clear, Change and Steps take its place. The map gets ready out of sight so its tab opens at once. The orange follow ups button stays off this screen, it covered Plan a walk.
- List: suburbs on the left as a quiet menu (no lines, no icons, on the dark), a 24px gap, then that suburb's streets as the one bordered list. Two lists side by side must never look the same. Press a street for its houses; a street with one house is that house. Green only when dropped. On the phone, suburbs first, then streets.

## Stats (29 Dec 2026, second version, after research)
- First version (a bar row for each result) was "taking up too much space and is not that great". A row and a bar for five numbers is five times the room they need.
- The numbers are the original joined boxes with a coloured left edge: Sold, Appraisal, Lead, Answered, No answer, Calls. A plain strip with arrows and Listings was tried; Hayden preferred the original.
- Appraisal and Sold are the real ones from the pipeline, whatever they came from, not only from calls.
- The page always fits the screen it is on: Best time to call takes whatever height is left. Check at 1200 by 675 (Hayden's Mac), not only 1440 by 900.
- Cubes are one single field across the page, coloured by result, filled towards the goal. Splitting them into a block per day was tried and Hayden asked for the original back.
- Then Best time to call, Phone time as one split bar, Appraisals by suburb. Fits one screen.
- Sources: Linear's dashboard practices (few charts, each number beside a comparison, dense if looked at daily), Stephen Few (one screen, context for every number), Close (results in one strip), Quo (hours by day grid).

## Support (29 Dec 2026)
- Guides, What's new and one blue button, Report a problem. Nothing else: Quick fixes, Shortcuts and Reference came out (Hayden: "make it just guides, what's new, and report a problem").
- A short list floating in an empty page reads as low quality. Every section fills the page with something worth looking at.
- Guides: a quiet menu, one picture of the app as it is now with the press ringed, steps in a row under it with a line that fills. No videos: they showed the old app for weeks and nobody noticed.
- `node tools/with_server.js node tools/guides.js` retakes every picture by doing each job in the demo. Run it after changing a screen; a step whose button has gone stops with FAIL.
- What's new uses the same menu and page.
- Report a problem is a messaging page (Hayden: "it should be more like a messaging system"). Conversations on the left, one big box for a new one, then bubbles: yours blue on the right, Hayden's on the left.
- Ask for as little as possible up front. What it is and where you were are already filled in. No "how urgent": developers in the Bettenburg study ranked it last. What they pressed just before is ranked first and is what people leave out, so Prospect asks that one thing after a problem is sent.
- Say plainly what state it's in: not seen yet, being looked at, fixed. Never say "seen" unless something said so. Support in the menu shows a number when Hayden has replied.
- A reply comes from a Linear comment starting "Reply:" (linear-hook). It needs LINEAR_API_KEY in Supabase secrets, or reports are only saved.
- Picked always beats hover: make the picked rule stronger with an attribute (`[aria-checked=true][role]`), never by naming :hover in it, because rules with :hover are left out on phones, or a press looks like nothing happened until the mouse moves away (Hayden, 29 Dec). The new message row has icons, no boxes: picked is a solid blue icon and a bold white word. Send is the only box.
- One press, one moment: everything that changes fades in the same .12s, old and new together (both icons are stacked and swap opacity). Nothing changes weight or width when it's picked, so nothing beside it moves.
- New message fills the page: the list on the left only appears once there are messages, the box takes the full width, and the screen is picked from small pictures (`tools/where_pics.js`), not a menu. The phone keeps the menu.

## Tasks (29 Dec 2026)
- Nothing but tasks (Hayden: "just have tasks, we need to make this as simple as possible to use"). One list: urgent first, then by date, then the rest. No headings, no counts, no row of names, no Workflows section.
- A workflow still runs underneath. Its steps are tasks like any other and come up when it's their turn; the workflow is one press away at the top of the task. Steps that are still waiting don't show.
- Pressing a task opens the task, not the workflow. Whose tasks is one word in the top bar (`tasks/who.tsx`), with Hand these over in the same menu. Done is folded at the bottom.
- A date is a plain word, red once it has gone.

## Settings (29 Dec 2026)
- Leave the layout alone: one column, grouped rows, the small dark tile with a coloured icon, the value and an arrow. It is Hayden's favourite screen (13 Dec: "no, one column"). A menu on the left with the group on the right was tried on 29 Dec and thrown out the same night ("this is shit, use the same layout").
- Before redesigning a screen, read the note at the top of its file. This one already said so.
