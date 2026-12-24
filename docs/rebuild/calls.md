# Calls: what the current app does (inventory for the rebuild, 13 Dec)

Read from index.html (queue, grp, record, outcome, callbackPicks, quickCallback, markShown/markDial, pace), js/01-base.js
(reasonOf, whyRows, histRows, callGroups, timeline, officeEntries, callCards2, photo2, aerialUrl, svUrl),
js/02-calls.js (drawCall2, drawList2, act2, skip2, moreSheet2, dncSheet2, callbackSheet2, pickSheet2, copyAddr, open2,
startSub, keys) and the modules that wrap them: 04 (Street View fill, two owners and two numbers, Listed asks first, tap the
name to edit, 3 months and Months or years from now in the call back sheet), 06 (appraisal opens the booking sheet, no
outcome tracking), 10 (next person fades in, the hit button flashes), 12 (quick notes inside the note box), 14 (saved call
id kept on the row so Change result works later; reasons sorted strong first, unknown facts hidden), 23 (Value tile and
valueSet23), 28 (rooms under the address, sales newest first with counts, Sold on their street via street_update,
Other units via building_sales, first contact line), 50 (iD4me), 52 (layout: number with iD4me beside it, reason tiles with
strength dots, headings with icon tiles, one row per sale, Bought in the facts strip, Skip with no Undo, work_event skip),
75 (appraisal booking sheet), 91 (their tags beside the name when they are already a person), 93 (beds baths cars as one
joined block, Skip word).

## Call screen (one person)
- Name (first person in owner_name; "Deceased estate" for probate in the list), second owner "& First" and "Second owner:"
  line, "Also on file" for more people. Tap the name: edit names and numbers (editContact2).
- Address with copy button (copies "street, suburb", toast "Copied: ..."). Rooms line (beds, baths, cars when known).
- Number button: tel: link, outside calling hours asks first (hoursOk), stamps the dial time (markDial). Probate with no
  solicitor: "Add solicitor's number". No phone: "No phone number yet". Second number with initials. iD4me button beside it.
- Called today box with Change result (undoToday) when the row already has today's outcome.
- Reason tiles (whyRows, max 4, strong first, strength dots; Note tiles plain).
- Notes box (kept per person until logged, sent with the outcome), quick notes along its bottom edge.
- Results: No answer 1, Not selling 2, Call back 3, Lead 4, Appraisal 5. Skip S, More M. Keys: C call, N note, T text,
  A copy address, Enter on the list starts calling, Esc closes.
- Right: photo (NSW aerial, Street View when none, zoom on click, Google Maps link, imagery credit), facts strip (Value
  with set_value, Bought, Land value, Block, Rent guide, building work, rental, heritage), History (call back note, your
  calls grouped (No answer x3), Dignam office notes, newest first, count over 3, "No calls or Dignam notes yet. This is the
  first contact."), Sales (every sale newest first with rise and years held, agency; withdrawn/expired), Sold on their
  street (street_update, same address merged), Other units (building_sales for units).
- Progress in the header: today's calls of the daily target, appraisals.

## Results
- outcome request: {property_id, outcome, callback_at, notes, appt_at, list_type, t_shown, t_dial, t_back, mode}.
  Toast "<Label> saved" with Undo (undo_outcome {call_id}). Screen updates first, put back if it fails.
- Appraisal: booking sheet first (time), then the outcome with appt_at, then the message sheet (openMessage).
- Lead: the outcome returns lead_id, then the new lead opens.
- Call back: sheet with Tomorrow 10am, Tomorrow 5pm (4pm Sat), Next week, In 3 months, Pick a day and time, Months or
  years from now (3 m, 6 m, 1, 2, 3, 5 years). Keys 1 to 4.
- Listed (from More) asks "Mark as Listed with Dignam?". Do not call asks in its own sheet.
- Autodial: in dialer mode with autodial on, No answer and Not selling dial the next person straight away.

## More sheet
Text them (textSheet2), Listed with us, Something is wrong (wrongSheet2: report_issue kinds sold, on_market,
dignam_listed, rented, rented_dignam, recent_buyer, wrong_names, wrong_reason, other; skips them with the rule toast),
Do not call (dncSheet2).

## List
Rail: Sellers / Landlords / Solicitors switch, Call backs (Booked call backs left the rail, HAY-141; Settings opens it), Lists (call sheets,
open homes, Needs a number), suburbs with counts. Main: Start calling (n left), rows: photo, name, street, why, Bought,
last contact (today, yours, Dignam), Called today divider. Click a row: call that person within its group.

## Status in the new version (13 Dec)
Built (app/src/screens/Calls.tsx, app/src/calls/): the call screen and the list with the rail, every result, the call
back sheets, appraisal time wheel, Lead opens the new lead, Skip, Undo, Called today with Change result, More (Listed,
Something is wrong, Do not call), keys, calling hours check, auto dial, two numbers, second owner, photo zoom, Google Maps,
Value, facts, history, sales, their street, other units, Booked call backs, progress, today's counts every minute, the
list kept on the device (dp_calls). tools/calls_requests.js: 10 cases send the same as the current app.
(13 Dec evening: all of these are now rebuilt in the new version, see PLAN.md "Where it stands".) Opened in the current app by link until rebuilt: Text them, Add solicitor's number, edit names and numbers (tap the name),
New call sheet, Add a person, an open home list (Buyers). Still only in the current app: iD4me, the message sheet after an
Appraisal (comes with Messages), the paid Street View photo, the first open of the day in one trip (/boot; the new version
reads list, today and callbacks separately, same result), the app wide usage log (uxPush).

## Still to read when building those parts
textSheet2, wrongSheet2, editContact2, undoToday, apptSheet2 (js/75), iD4me (js/50), svFill/svGet, drawProg, upcomingCB,
call sheets in the rail (js/07, 22), Needs a number (js/12), open homes dialler (js/65), what-is-wrong (js/58),
the app wide usage log (uxPush, UX.q).
