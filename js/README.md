# The new design, in load order

index.html is the original app. These files load after it, in number order, and change it by wrapping its functions
(`window.f=(function(orig){ ... })(window.f)`). A later file can wrap something from an earlier one, never the other
way round, so keep the order. tools/PATCHES.md lists every wrapper and what it is for.

| File | What is in it |
|---|---|
| 00-local.js | Local first (12 Dec): lead changes show at once and go to the server in order from a queue kept on the phone; with no signal they wait (a tile shows how many) and go when it is back, nothing undone or lost. Loads before every other file so it sits under all the api wrappers |
| 01-base.js | Icons, small helpers, why each person is on the list, photos, the page shell and sheets |
| 02-calls.js | The call screen, the call list and its keyboard keys |
| 03-leads-pipeline-settings.js | Leads, demo data, Appraisals and Listings, Settings, the phone number safeguard |
| 04-people-openhomes.js | Fixing names and numbers, open home call lists, Street View, two owners, reminders |
| 05-messages-sidebar.js | Send info and referrals, closing panels by clicking outside, the side bar |
| 06-fixes-20nov.js | The 20 Nov audit fixes and error and slowness tracking |
| 07-crm-callsheets.js | Leads as a table, the docked lead panel, the pipeline board, call sheets around a home |
| 08-card-drops.js | Card drops: toolbar, map, list, walks |
| 09-tracking-instant.js | Usability tracking, moving leads along, instant screens, one way to message someone |
| 10-feel.js | Micro animations and arrow keys |
| 11-tracking-review.js | Notes that save themselves, Escape and click outside to close, quick note phrases, faster first open |
| 12-needs-number-rail.js | Needs a number, quick notes in the note box, blue lists in the rail |
| 13-stats.js | The Stats page |
| 14-latest.js | No Save button on existing leads, typing without lag |
| 15-inbox.js | Messages: one inbox through BlueBubbles on the Mac, read and sent through the inbox function on the server (supabase/functions/inbox), group chats filtered to what needs her, delivery times, focus sessions, and their Settings. Looks like WhatsApp (6 Dec): round avatars, last message and time under each name, unread counts, All, Unread, Groups and Leads chips, search, chat bubbles with day chips, a floating message bar with send inside it and Enter to send on a computer |
| 41-teams.js | Handovers between teams (seller, buyer, sales, property management) inside Messages, Hand over on the lead menu, files the Linear way (drag, paste, /), and example messages while Messages is not connected. Preview: kept on this device until agents have logins |
| 42-standard.js | How people are sorted: the six field standard inside Add a person (a column on a computer, a row under Add on a phone) and in Settings (HAY-20) |
| 43-called.js | Leads called today: tapping Call on a lead marks it, and the Leads list shows a green Called tag with the time (HAY-22) |
| 44-address-book.js | Every address kept on the phone (names and numbers too), so search answers as you type with no wait on the server (HAY-10) |

New work goes in a new numbered file (or the end of 14) rather than in the middle of an older one.
| 46-delete-note.js | Delete a note on a lead: a bin on each note in the lead panel, a quick confirm on the note, then delete_lead_note on the server (HAY-31) |
| 47-purchased.js | Purchased: a lead status for someone who has bought; they leave Leads and the call list; added again later, they come back as a Lead (HAY-24) |
| 48-listing-agents.js | Properties: each home shows its listing agent, associate and days on the market; By agent groups them by agent then associate, Newest is one list (HAY-26) |
| 49-popups.js | Pop ups, one layout: title bar with X on every pop up, questions split into a short title and one line under it, no Cancel or Back buttons (Back becomes the arrow in the bar), one full width main button that stays at the bottom, solicitor form instead of browser prompts (HAY-19) |
| 50-id4me.js | iD4me, faster: one iD4me tab reused so you stay logged in, and a number copied there fills itself into the number box (HAY-7) |
| 51-support.js | Support tab: report a problem with a screenshot (support function, table support_reports, Linear if LINEAR_API_KEY is set), how to guides, what's new (add a line to NEWS43 for every change people will notice), quick fixes and shortcuts |
| 53-calls-list.js | Calls list (HAY-38): a coloured result tile where the house box was, no call button per row (the list is an overview; one blue Start calling bar opens the calling page, in 02-calls.js), brighter lines under each name, and on a computer the list menu joins the side bar as one panel |
| 55-property-filters.js | Properties filters (HAY-44): a Filters button beside By agent and Newest opens a box with type, price, beds, baths, cars, land size, features (read from the description) and words; chosen filters show as blue chips with an x; kept on this device |
| 57-leads.js | Leads list and lead panel (HAY-39): no empty house boxes, a coloured edge for when each lead is due, Next (when and what) and Last note columns with a green call square, "1 home to send" instead of "1 new match", red dots spelled out ("2 days late"), Properties tags in words; in the lead panel What we know is one joined block with icons, Text is solid grey, Add a tag and Edit wants live in the More menu |
| 58-what-is-wrong.js | What is wrong? (HAY-55): one line per answer, a coloured icon tile and a short tag for how long they are off the list (red Never, orange 2 years, yellow 3 months, teal Landlord list, blue Tomorrow); no sentence on top |
| 63-stay.js | Reload keeps the exact spot (HAY-65): page, sub page, the person on the call screen, an open lead, the Messages chat and scroll come back after a refresh (this window, or this device for 2 hours) |
| 64-alive.js | Small moments (HAY-62): result buttons push in, Stats numbers count up and the blocks fill in, the calls today count bumps, a phone pop up follows your finger down to close, copy address turns into a green tick, lists rise in row by row when opened |
| 68-under-offer.js | Under offer: an amber tag beside the address in Properties and an amber strip on the property page for homes Dignam shows as Under Offer or Under Contract (src.under_offer, HAY-70) |
| 74-lead-size.js | Lead panel size (HAY-73): on a computer drag the left edge of the lead panel beside Leads to make it wider or narrower; drag far enough and it fills everything right of the side bar; a button beside X does full screen and back; double click the edge for 460px; kept on this device |
| 75-appt-drop.js | Appraisal time (HAY-77): an iPhone style time wheel that drops down under the button instead of a pop up: day, hour, :00 :15 :30 :45 and AM/PM (follows the hour); spins with a finger, mouse wheel or trackpad, click a row to jump; one blue Book button and No time beside it; used by the call screen, the lead panel and Appraisals |
| 77-fresh.js | Always the newest version: a few seconds after opening, checks the live page once and reloads once if it lists newer files. Loads last so it sees every file (was 42-fresh.js, which shared its number with 42-standard.js) |

Every file has its own number. tools/dead_code.js (step 11 of tools/check.sh) fails when two files share a number, two scripts declare the same global, or a new window.f replaces an older one without calling it (delete the old one instead of leaving it behind) (HAY-80).
| 80-one-border.js | One border only: a borderless field never draws its own focus ring, the box around it lights up. Do not add per screen focus CSS for fields inside a bordered box |
| 83-buzz-pull.js | Phone buzz by result (light for everyday results, double for a Lead, longer for an Appraisal, Listed or Sold; record() calls buzz62), the page switch rises in (CSS on .pg54), and pull down to refresh the phone call list (HAY-62) |
| 84-filter-icon.js | Filter as one funnel tile (HAY-91): on Leads and Properties the Filter button leaves its row above the list and sits in the header next to Add (phone) or before search (computer), no words, blue with a count when on; the card drop map filter is a funnel too |
| 85-icons-only.js | Icons instead of words (HAY-92): Skip, More, Add, Google Maps, Text, Hand over, Photo or file, Dropped, Scheduled texts, Map and List, and Tag are icon only, each with an aria-label and a hover title; the words stay for screen readers (.w92). Call results keep their words |

**Minimal text (Hayden, 11 Dec, a law):** labels only. No explanation lines, hints or helper sentences on any screen.
| 94-fit.js | Lists that fit (12 Dec): on a computer Leads, Appraisals and Listings show as many people per group as fit the screen, Overdue first, with the call screen's small arrow under a group for the rest; opening a group is the only time the list scrolls |
| 95-live.js | Live updates between devices (12 Dec): a change to leads, notes or the pipeline anywhere sends a signal with no data in it on a channel only a signed in app knows; each open copy reads that part again and redraws within about a second. Waits while someone is typing; leaves the call list alone |
