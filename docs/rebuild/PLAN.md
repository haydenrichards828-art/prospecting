# Rebuilding Prospect the way Linear rebuilt Linear (started 11 Dec 2026)

Hayden's call (11 Dec): rebuild the look **and** the code, behind a switch, and show colour options. Every feature keeps working exactly as it does now; the current app stays live for Marlowe until Hayden says the new one is ready.

## Where it stands (13 Dec, evening)

Every screen is rebuilt and the new version is what opens. Nothing in it hands off to the current app any more except the
Old version switch (Settings and the side bar). Notes further down that say "still in the current app" or "opened by a link"
were true when written and have since been rebuilt: the add forms, a deal with nobody on it, Text them, Refer, names and
numbers, iD4me, the Street View photo, open home lists, call sheets, Integrations and Import a file. tools/parity.js: 99 of
the current app's 102 requests are sent by the new version; the other 3 can't be reached in the current app either.

Removed with Hayden's yes: Needs a number (13 Dec), from both versions and from the daily list (settings.nophone_list_size 0).

Fixed tonight, and now checked: the call list came back empty because the api's once() keeps a copy of each answer to a
request with an op key, and a large gzip answer was saved as an empty copy. Reads no longer carry the key (READS in
app/src/live.ts); tools/fallbacks.js check 5 fakes the replay copies and fails on the old code. Still to do on the server:
once() should skip answers it can't read (Content-Encoding set) rather than save an empty copy. That needs an api deploy.

Phone, second pass (13 Dec): tools/v2_phone.js sweeps all 12 screens plus a person opened from Leads and from
Appraisals at 390 by 844; all fit. Pipeline lists on a phone are the name and next step.

Left:
1. Marlowe on the new version for a few days of real calling; anything she reports fixed within days.
2. The server once() fix above.
3. After a couple of weeks with no problems: remove the Old version switch and retire the current app.
4. A weekly small fixes sweep (screenshots at phone and laptop sizes), Linear's Quality Wednesdays.

## What we copy from Linear
| Linear did | Prospect does |
|---|---|
| Theme from three inputs (base, accent, contrast) in LCH, 98 variables down to 3 | `app/src/theme.ts`: every colour is generated from base, accent and contrast |
| StyleX, styling contracts, no styling at a distance (fixed their post redesign regressions) | `app/` is React + StyleX. Parts own their look (`app/src/ui/parts.tsx`); screens pass data, never styles. Colours only from `tokens.stylex.ts` |
| Concept first, then stress tests on the main views | Concept: Appraisals, Listings and Sold with the person panel (done). Stress tests next: Calls (call screen), Leads, Board, Messages, Stats, Settings |
| Behaviour definitions for the main parts | One section per part below, written before each screen is built |
| Feature flag and a one click toggle between old and new | The new app lives at `/v2/`; a switch in the current app and in the new one (Current app) |
| Dimmer sidebar, fewer icons and dividers, warmer grey | Sidebar one step dimmer than the page; colour options cool (today) and warm, Hayden picks |
| Ship in steps, dogfood, then roll out | Screen by screen: Hayden uses each one, then Marlowe gets the switch, then the new app becomes the default |

## Order of work
1. **Foundation**: colours (done 11 Dec), then in order: type, sizes and spacing, icons, sidebar and top bar, states. Each is chosen by Hayden from side by side options before any screen is rebuilt.
   - Type (12 Dec, Hayden picked B): four sizes only, 20 / 14 / 13 / 12. Headings weight 600 at -0.02em. In `size` in tokens.stylex.ts.
   - Sizes and spacing (12 Dec, Hayden picked A Compact): rows 32, buttons and inputs 40, gaps between sections 12. In `box` in tokens.stylex.ts.
   - Icons (12 Dec, Hayden picked A Tiles): heading icons sit in a 20px coloured square with a white 13px line icon; fact icons are plain grey line icons. One line icon set, stroke 2.
   - Sidebar and top bar (12 Dec, Hayden picked C Mixed): sidebar one step darker than the page, no divider lines, icons kept on every item. Top bar: blue at first, then the same colour as the page (Hayden, 12 Dec: the blue didn't look nice), with no Call N due button (useless).
   - States (12 Dec, Hayden's mix): normal solid grey; hover a thin grey outline; pressed turns solid blue; selected solid blue; keyboard focus a light blue ring inside; disabled hollow with an outline and faint text.
   - Corners (12 Dec, Hayden picked A Square): no rounding anywhere.
   - Depth (12 Dec, Hayden picked A Blocks): areas are separated by darker filled blocks 2px apart, never by lines.
   - Empty, loading, error (12 Dec, Hayden picked A Plain): empty is one short bold line plus one blue button; loading is grey blocks in the shape of the content; error is a solid red bar with a few words and Retry.
   - Motion (12 Dec, Hayden picked Smooth; 24 Dec, like Linear and never for the sake of it): Linear's own springs and speeds; the only thing that moves on its own is a list making room for someone new. Rules: docs/design/motion.md, score: docs/design/motion-vs-linear.md.
   - Filters (12 Dec, Hayden picked C): one Filter button beside search that opens a menu; it shows how many filters are on ("Filter · 2").
   - Tags on a person (12 Dec, Hayden not sure; set to A Coloured blocks to match his taste for bold meaning colours, change if he dislikes it).
   - Numbers (12 Dec, Hayden picked C Short): every digit the same width, and prices shortened ($1.33m, $925k).
   - Phone menu (12 Dec, Hayden picked A): five tabs at the bottom (Calls, Leads, Pipeline, Board, More).
   - Foundation complete 12 Dec.
   - Alignment (12 Dec, Hayden: "what about alignment"): everything on a page starts 16px from its edge (title, column headings, group bars, rows, and the same inside the person panel); words inside a filled block start 12px in; sidebar sub items line up with their parent's words; every control in a row is the same height and centred. tools/v2_align.js (check.sh step 16) measures it.
   - Foundation applied to the shared parts (12 Dec): top bar the same colour as the page, its buttons solid grey and the main one (Add) blue, sidebar a step darker with no line, lists and the person panel as blocks 2px apart with no lines, square corners everywhere, tags as solid colour blocks.
3. Stress tests, progress: Calls and the pipeline lists (11 Dec), Leads (12 Dec: one line rows 32 high, groups fit the screen with the arrow under a group, person panel beside the list, about 40 made up people). Board, Calls, Add person, Pipeline and the deal, Messages, Settings, Stats, Stock, Sign in, Search, Support, Open homes and call sheets, live updates and Card drops (13 Dec) rebuilt and checked against the current app. Card drops: the MapLibre map with pins, heat, streets by tier, house shapes from the map tile files, appraisals, listings and recent sales, the best streets or suburbs with a tick, Plan a walk (a suburb, or around a just sold home, an open home or any address), the checklist with the suburb finder, Top N, download and print. Integrations and Import a file (13 Dec) too. Phone layout, first pass (13 Dec): tabs along the bottom (Calls, Pipeline, Messages, More with a grid of everything else), search behind an icon, the person full screen, the call screen as Call and House panes, Leads rows as name and next step, Messages as the chats or one chat with a back button. Switched over (13 Dec, Hayden: "switch it but make it easy to change"): opening Prospect now goes to the new version. To go back for everyone, change PROSPECT_MAIN to "old" near the top of index.html and push. One device: Old version in the new app keeps that device on the current app; New version there moves it back. Links with ?lead=, ?add=, ?call=, ?tab= and so on still open in the current app. Tests open the current app with ?old=1.
4. Real data, progress: Leads reads the real leads (12 Dec, app/src/live.ts) with the current app's rules ported as they are: groups by follow up, role and Not ready tags, homes to send, About by role, timeframe and last spoke, next and how late, last note or No notes yet, aerial photo, Hot first in each group. Checked field by field against the current Leads on the same data. Since 13 Dec the lead panel writes too, each action sending exactly what the current app sends (checked request by request against a fake server): stage, Hand over and Refer (Refer opens the current app's sheet), edit details and delete with Undo, notes (add, edit, delete with Undo, photos and files, links and numbers tappable), follow up and appraisal on the current app's time wheel, tags, role, What we know and Looking to buy editing, matching Dignam homes (same homes and order as the current app), full screen and a resizable panel, Call and Text. Still in the current app: Refer, the message templates behind Text, and the deal sheet for a home already in the pipeline. Changes made with no signal are put back with a message rather than queued; the offline queue comes with the general writes step.
2. **Data**: the new app talks to the same Supabase `api` with the same sign in (`dp_token`), and has a demo mode with the same made up people.
3. **Stress tests**: build each main screen once in the new parts, with demo data, before wiring it: Calls, Leads, Board, Messages, Stats, Settings, Support, Card drops, Stock.
4. **Wire screen by screen**, each with a feature checklist taken from the current app's code, and a check that every action still works.
5. **Switch** in the current app's Settings; Hayden first, then Marlowe.
6. **Default** the new app; the old one stays reachable for a while, then retires.

## How nothing gets missed (13 Dec, Hayden: "how can we guarantee that you don't miss anything")

Three lists that a program makes and checks, so it doesn't rely on memory:
1. docs/rebuild/parity.json (tools/parity.js): every request the current app can send to the server, by screen, each marked
   v2 (the new version sends it), current (still done in the current app), dropped (only with Hayden's yes) or todo. The check
   fails when the current app sends something the list doesn't mention, or when something marked v2 isn't sent.
2. docs/rebuild/controls.json (tools/controls.js): every button, link and box on each rebuilt screen of the current app, and
   which control in the new version does its job. Fails when a current control has no match.
3. Request tests: each action done in both apps sends the same thing, field by field. The board's is tools/board_requests.js
   (check 21): both apps signed in to one fake server, the same card dragged to the same column, the requests compared.
What the lists can't see: controls behind a menu, or only shown in a state the demo doesn't reach (a lead with duplicates, a
tag bar when no demo lead has tags). Each screen's work starts by reading its current code for those, and adds them by hand.
Board (13 Dec): built (app/src/screens/Board.tsx). Leads, Appraisals and Listings, every card, each column scrolls; search,
sort (same saved choice as the current app) and add per column; drag between columns with the same 7 second Undo. All 17
controls matched, 7 drag cases send the same as the current app. Still in the current app, opened by a link: the add forms
(?add=lead|appraisal|listed), a deal with nobody on it (?home=ID), the move form for a lead with no address (&do=move-...),
and the narrow screen edge tabs (comes with the phone layout).
Calls (13 Dec): built, see docs/rebuild/calls.md for what is done and what still opens the current app.
Add person (13 Dec): built (app/src/ui/addperson.tsx). Opens from the top bar +, the board's column adds, the call
list, Booked call backs and a board move with no address. tools/add_requests.js (check 23): 6 cases match.
Pipeline lists and the deal (13 Dec): Appraisals, Listings and Sold read the real pipeline, grouped by when they are due,
the first opening beside the list on a wide screen. A person opened from a deal shows the deal at the top (tiles per
stage, results with their questions and Undo, No decision, From source, How did it go?, Our estimate). A deal with nobody
on it has its own panel (Make a lead, Delete with Undo). A lead moved to a deal stage with no house goes through the same
add or move form. tools/deal_requests.js (check 24): 5 cases match.
Only real decisions go to Hayden: database changes, dropping anything, and design choices his taste profile doesn't settle
(build the best guess, show him).

## Rules for any builder
- Design and code change only; nothing added to or removed from what the app can do.
- Hard rule: negatives left, positives right. No sentences on screens. Hayden's taste (`.github/lanes/taste.md`) wins over Linear's.
- No raw colours, sizes or `!important` in `app/src`; add a token or a part instead.
- Build: `cd app && npm install && npm run build` writes `../v2`. Commit both.

## The colour scheme (11 Dec)
Like Linear: three settings (base, accent, contrast) make every grey, border and text shade, and a short list of meaning colours does the rest: nothing happened, bad, call back, lead, win, other, plus late, done and warning. Each meaning colour is one value; its lighter shade for words and icons is worked out from it. All of it lives in `app/src/theme.ts`. `tools/v2_colours.js` (step 15 of tools/check.sh) fails if any other file in `app/src` writes a colour.
