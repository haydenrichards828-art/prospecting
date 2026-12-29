# How long Prospect remembers things (built 29 Dec 2026)

## Before: no rule, each part was done on its own
| Thing | Kept until |
|---|---|
| The screen you're on | for good, in the browser |
| Whose tasks, Stats period, the Stock filter, the suburb and Top N on Card drops | for good |
| Call list or suburb, filters on Calls and Pipeline, place in a list, folded groups | the app is reloaded, so days if it is never closed |
| An open person or home | gone the moment you change screen |
| Half typed words | two weeks |

## The rules (`app/src/ui/visit.ts`, checked by `tools/visit_check.js`)
1. Away under an hour: everything as it was, reload included. Going to another screen and back counts too: the open person or home is still there.
2. Away over an hour, same day: same screen and same call list. The open person, search and filters are cleared and the list starts at the top.
3. A new day: opens on Calls with the day's first list. Whose tasks goes back to Everyone, Stats to Week.
4. Never cleared: words half typed, a call with no result yet, anything not saved, settings, colours, side menu.
5. Pressing the side menu item you are already in goes to its start.
6. A filter that is on always shows, with one press to clear it.
"Away" is time since the last press, key, scroll or mouse move on that device, not since the app was hidden.

Details: nothing is cleared while a box is half typed or a pop up is open. A Card drops walk stays all day. On a new day Card drops also goes back to All. A new screen that has something to remember uses `useVisit` in place of `useState`, or `keepVisit`. Never give it its own localStorage rule.

## Why
- Android core app quality: used minutes ago, restore as closely as possible; longer, restore or start from home. No number given.
- Nielsen Norman Group, saving scroll position: roughly 30 to 60 minutes after the last action, then start at the top.
- Apple, launching: restore where people left off.
- Linear: opens on a set home view after closing or logging out.
- Our own record (13 Nov to 29 Dec, breaks over 5 minutes, 369): 278 were under an hour. In every length of break, 59 to 71% had moved to another screen within a minute, so our data does not pick a time by itself. Mixed people and devices, a lot of it testing.
