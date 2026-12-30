
# Hayden's UI taste

A picture of what Hayden tends to like, built from his real decisions on the Prospect call screen and four rounds of side by side quizzes (Dec 2026). It is not a rulebook. A quiz pick only means it was the best of three options shown; most picks still need improving. Use this to point choices in his direction, then aim to do better than the examples. If a better idea goes against it, build it and show him alongside.

Hayden is not a designer. He describes problems in plain words and expects you to supply the design. He judges by looking, so show him real screenshots or side by side options, never long explanations.

**Before designing any screen, read `docs/design/library.md`:** arrangements, shades, colours, parts, motion, references and what he has turned down.

## Hard rules (Hayden said "hard rule"; never break these)
- Negative choices on the left, positive on the right. In any row of choices, Lost, Cancel, Delete, Withdrawn, Another agency, No answer and Not selling sit left of Save, Listed with us, Sold, Book, Confirm and the like (11 Dec). The pipeline results come from PNEXT in js/03-leads-pipeline-settings.js in that order. The gallery measures it (order) and step 14 fails any screen that breaks it.

## Read this first: the 7 Dec correction wins (written 11 Dec)
After the quizzes Hayden found the app had too much colour and text that was too big. He wants screens mellow like the Settings tab. Where anything below says "bold" or "full colour", this wins:
- Rows sit flat on the page with a line under each (like Settings), not lighter boxes on a darker page. No background behind a foreground.
- Icon tiles are dark with the icon in colour. A full colour tile or button is only for the one main action on a view, and for call results and status.
- Build every screen from the kit: kit.css, drawn live at kit.html. Use its k- classes instead of writing new looks. If a screen needs a part the kit does not have, add it to the kit first.
- Before and after: run `NOPOP=1 node tools/with_server.js node tools/gallery.js /tmp/g` and `node tools/taste_gate.js /tmp/g`. No screen may get worse (more sentences, outlines, rounded corners, emptier or more colourful).

## The big three references: Linear, HubSpot, Attio (Hayden, 29 Dec)
Use these three first for any screen. Hayden has Linear; he won't make accounts for the other two, so work from their public pages. Look at the pictures, don't go by memory. Copy how they organise things, never their logos, colours or artwork. Hayden's own picks win where they differ (dark, square edges, no counts beside titles, no "..." cutting text off).
- **Linear**: calm, spacing, motion, lists. Pictures in docs/design/linear.
- **HubSpot**: the person page and calling. Name alone on its line, then ONE quiet line of facts (type, job, email, stage). One filled button, Call; the rest are outlines. "4 of 25" with arrows to move through people. Details are a small grey label over a plain value, not bold.
  https://knowledge.hubspot.com/records/understand-the-default-record-layout (new layout, Sept 2026)
  https://knowledge.hubspot.com/records/work-with-records (the older layout)
  https://product.hubspot.com/blog/rethinking-hubspots-record-design-with-usability-in-mind (why they cut icons, colour and gaps; April 2021)
- **Attio**: facts and history. Name and actions top left, facts under them as a grey label and a plain value on one line, activity on the right with Upcoming first, automatic events folded away. Colour only on tags, dates that are due and one button.
  https://attio.com/changelog/2026/record-page-redesign (person page, May 2026)
  https://attio.com/help/reference/managing-your-data/views/create-and-manage-kanban-views (board)
  https://attio.com/help/reference/managing-your-data/views/create-and-manage-table-views (list)
  https://www.saasframe.io/saas/attio (more screens)
- On 27 Dec Hayden said no to Attio and Linear pictures for the CALL screen and yes to Close.com and Quo. That still stands for how the call screen looks unless he says otherwise.

## Linear is the reference (11 Dec)
Hayden named Linear as the app to learn from: "amazing UI and animations, very thoughtful". 53 screenshots of it are in docs/design/linear (list 16, record page 21, inbox 04, board 18, pickers 38, command menu 25, settings 41, empty 10, toast 40, selection bar 47, phone 50 to 52). Take from it:
- No stage icon. Hayden rejected the stage ring (a circle that fills as the deal moves, like Linear's status circles) on 11 Dec. Don't take Linear's status circles.
- Mostly grey, colour only where it means something (kit.js KIT.COLOUR). One icon per meaning (KIT.ICON).
- Rows on one line where they fit, with the details lined up in columns from row to row.
- The same toolbar in the same place on every list; group labels with a count and a +.
- Menus with the key on the right and a tick on the current choice; small toasts with one action; a selection bar when rows are ticked.
- Motion that is fast and quiet. Nothing animates on actions done a hundred times a day, and nothing animates for the sake of it (Hayden, 24 Dec): it has to show something a hard cut wouldn't. In the new version use app/src/ui/motion.ts and follow docs/design/motion.md; in the old one, kit.css motion tokens.
Keep Hayden's own picks where Linear differs: square edges, blue for the current tab, rows flat on the page rather than inside a raised panel.

## Never (the look of an app made by AI)
Gradients or glow, soft shadows under things that are not pop ups, rows of identical cards with an icon in a circle and a line of text, big rounded corners, ALL CAPS labels, arrows on links, helper sentences, things fading in for show, generic words ("Get started", "Need help?"), everything centred. tools/gallery.js counts these as "AI look" and the gate fails a screen that adds one.

## The overall feel (strong, consistent across every round)
- Solid filled blocks, not outlines. Separate things with dark filled areas, not borders or lines.
- Joined, segmented bars: groups of buttons, tabs, choices and strips sit side by side with thin 2px gaps, like one connected control.
- Square edges. Very little rounding; only the outer ends of a joined group may round slightly.
- Colour coded icon tiles to carry meaning instead of words, in two levels by priority: important or main actions get a FULL colour tile with a white icon; everyday or secondary ones get a DARK tile with the icon in colour (like the Settings list: dark square, orange/red/green icon). Use the priority to decide which.
- A thick coloured left edge on a row to show status.
- Bold, saturated colour where colour means something. He rejected a muted, "tasteful" version outright.
- As few words as possible. An icon, a colour or a number beats a label. Never explanatory sentences on screen.
- Maximum use of space: no wasted padding, gutters or empty areas; content fills or grows into space.
- Symmetry: buttons in a row are equal size.

## Colour and surfaces
- Dark theme, background in the mid dark range (around #171b21), not near black, not light grey.
- Accent blue #2563eb for the one main action, selected tabs and choices.
- Outcome and status colours stay full strength.
- Secondary buttons are solid grey and clearly visible, never invisible text buttons.
- Text must be easy to read; faint small grey text is disliked.

## Components (picks, strongest first)
- Rows in lists: dark filled blocks 2px apart, coloured left edge for status, bold name, one small line under at most. A call list row joins the name block to a coloured square call button.
- Group labels in a list: solid coloured bar with group name and count, joined to its rows.
- Page navigation in a screen: a joined tab bar with the current page filled blue, instead of a big title.
- Top bar: one dark filled strip with the page name, search as an icon tile on the right.
- Choosing one option: joined segmented bar, chosen segment filled blue.
- On or off: a button that fills blue with an icon when on (not a switch or tick box).
- Small buttons: icon only coloured tiles, each its own colour, with an accessible label.
- Main buttons: filled blue, bold label.
- Text boxes: dark filled, no border, blue left edge, placeholder inside instead of a label. Notes starts small and grows as she types.
- Search: dark filled box with a search icon, no border.
- Number tiles: coloured icon tile plus big number with its total at the same size ("42/100"), thick segmented bar under.
- Key fact strip: joined dark cells, each a small coloured icon tile plus the bold value, no labels.
- Reasons to call: stacked dark rows, coloured left edge, coloured icon, few words.
- Progress: a row of small square blocks filling in.
- Bar charts: horizontal bars with a short label on the left.
- Dates: small calendar tile (coloured month strip, big day number).
- Prices: short and bold ("$1.43m").
- Phone number: inside the big blue button with a phone icon.
- Outcome buttons (call results): joined full colour bar; icon only was preferred over words. Keep accessible labels and consider words for new users.
- After an action: the button itself turns solid green with a tick and a few words ("Booked Sat 10am"). No separate toast.
- Errors: solid red filled bar, icon and two or three words.
- Dangerous actions (Do not call): hold to confirm on a solid red button.
- Loading: grey placeholder blocks in the shape of the content.
- More menu: a grid of icon tiles.
- Pop ups: centred box on a computer; on a phone, up from the bottom edge and pulled down to close (24 Dec, as the old app and Linear do).
- Map markers: coloured icon tiles with a white outline. Map or list toggle: joined icon only buttons.
- House photo in a list: small square thumbnail, flush. Big photo: square corners, flush to the panel edges, joined to a strip under it.
- Count on a menu item: red number pill.
- Selected sidebar item: soft blue background with blue text and icon.
- Messages: her own messages as blue filled bubbles.
- Empty screen: one short bold line plus one blue action button.
- Section headings: bold white title with a small coloured icon tile in front.
- Names: big and bold; two names on one record are the same size.

## Dislikes (clear)
- Muted or desaturated colour schemes.
- Large empty boxes or empty space.
- Floating rounded cards, cards on cards, a background behind a foreground.
- Keyboard hint letters on buttons and helper links.
- Placeholder icons that carry no information (empty grey house boxes).
- Labels that repeat the obvious; walls of text.
- Anything that adds taps or reading to the call loop.

## Still open (no clear preference; choose to fit the feel above and show him)
Menu position, filters, tags on a person, big name style, overall text weight, panel separation, stats layout, settings rows, photo treatment, undo, number font, list spacing, person marker, pipeline column headers (all three shown were rejected).

## How to work with him on UI
- Show, don't tell: screenshots, or two or three options side by side at real size, with "not sure" and "none of these" allowed.
- Change one screen at a time so any change is easy to undo.
- Before handing back, compare your screenshots against this profile and fix clear misses.
- Never let a UI change slow the call loop: calling, typing a note and logging a result.

## Calm by default (7 Dec, Hayden: "too colourful, text too big, make it mellow like the Settings tab")
- The Settings tab is the reference screen. Most screens should feel like it: dark rows, dark icon tiles with the icon in colour, 14px text (12 to 13px for the second line), small page headings (about 17px).
- Full colour fills are for the ONE main action on a screen (Send, Call). Not for tabs, not for list icons, not for step numbers.
- Tabs are a small joined switch (about 36px tall), sized to their words, not a full width banner. Chosen tab is soft blue (#1e3a5f), not bright blue.
- Keep pages narrow enough to read (about 1100px max) instead of stretching everything edge to edge.
- No "background and foreground": rows sit flat on the page, split by thin 1px lines, instead of lighter boxes sitting on a darker page. Only inputs (search, notes) get a fill. The chosen row gets a soft fill.
