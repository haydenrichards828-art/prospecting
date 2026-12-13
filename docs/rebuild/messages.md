# Messages: what the current app does (inventory for the rebuild, 13 Dec)

## Text them / Send info (js/05 sendInfo, swPick, swSend; js/18 WhatsApp; js/06 back to the lead; js/19 phone wrap)
Opened from the call screen More (Text them, key T), the lead panel (Send info), a deal (Text them). Title "Text <name>".
Choices (2 columns): Homes that suit them (a buyer's top 3 matches), Recent sales on their street (street_update),
One of our listings (pick from listings), Just checking in, Offer a free appraisal, then up to 4 templates ({first_name}).
Message box; buttons Text (sms link, only in calling hours and with a phone; canText6), WhatsApp (wa.me link), Email (when
an email), Copy. Every send logs log_send {channel, kind:'info', body, person_name, phone, email, lead_id, property_id} to
the extra function. From the call screen: Send a template later (openMessage). Refer them (referSheet).
Greeting: "Hi <first>, it's Marlowe from Dignam."

## Refer (js/05 referSheet, partnerSheet, savePartner, saveRef)
referrals (extra): partners and referrals. Pick who to, or Add someone new (name, business, phone, email, what they do:
finance, conveyancing, agent, buyers_agent, property_management, trades, other; save_partner). Note, agreed to be passed
on (required), Save referral (save_referral). Then: Text or Email the partner the details.

## Template message later (index.html openMessage): after an Appraisal result, or from Text them on a call
templates; pick a template (appraisal or call back one first), extra fields for {appt_date} and {callback_date},
preview_message, the message can be edited for this person only, When: Now, Tomorrow, Next week, Pick a time;
schedule_message. Status in Scheduled texts.

## Scheduled texts (index.html viewMessages): messages list with status; Send (sms link then mark_sent); Cancel
(cancel_message).

## Messages inbox (js/15-inbox.js, the inbox function)
load (chats, msgs, names, prefs, done, connected, mode, phone, quiet, synced_at, hook_ok, hook_url, last_hook), sync when
quiet and stale (10 min), send {chat, text}, done {chat}, prefs {prefs}, setup {url, pass}, disconnect.
Settings on the device under dp_msgset (shared): deliver (hourly 8 to 6, three set times, live), times, urgent through,
focusLen, autoFocus on the call list, focusUrgent, group rules (tag, name, reply, @all, words), names, words, per group
mode (only when it needs me, every message, never). Messages held back until the next delivery time unless urgent
(a lead writing cancel, reschedule, can't make, running late). Focus: no new messages until it ends.
Screen: left Chats (focus line and End), search, chips All, Unread (count), Groups, Leads; Needs you (count); rows with
avatar, name, time, preview (You: / sender:), muted icon, unread count; Scheduled texts link. Handovers row (js/41).
Middle: Needs you list (who, group and time, why) or the chat: day chips, bubbles, group hidden "n messages hidden,
show", "n more at the next delivery", header with Call, group bell (cycles the mode), Mark done; composer: + or / opens
templates (plus Running late, On it), Enter sends on a computer, Send. Right: a lead's details (address, next step,
phone, OK to message) with Call and Open lead. Refresh every minute. Demo: example chats.
Not connected: connect the phone (js/19: iPhone shortcut or Android Message487; phone_setup {kind}, phone_off, watch for
the first message) or a Mac (BlueBubbles: setup, disconnect, webhook address).
Settings section: Connect your Mac, When messages are delivered, Group chats, Focus.

## Handovers (js/41-teams.js): a preview kept on the device with made up agents; hand over by email (done in the new
version, handover.ts); the Handovers queue inside Messages is still current.

## Status (13 Dec)
Built: Text them (app/src/ui/textsheet.tsx), Refer and Someone you refer to, the template message sheet after an
Appraisal and from Text them (app/src/ui/later.tsx). tools/text_requests.js (check 25): 4 cases match.
Inbox built (app/src/messages/store.ts, app/src/screens/Messages.tsx, app/src/messages/settings.tsx): chats list, Needs
you, chat, composer with templates, lead card, Scheduled texts, Connect your phone, Connect your Mac, delivery times and
group chat settings sheets (opened from Settings once that screen is rebuilt), auto focus on the call list. Styled like
iMessage and WhatsApp at Hayden's ask (13 Dec): round bubbles and avatars, pill type box, contact card on the right.
tools/messages_requests.js (check 26): reply, Mark done, Cancel match; Send on a ready scheduled text marks it sent in
the new app only (in the current app js/09's sms: catcher opens Send info first, a bug). Focus sheet not ported: nothing
in the current app opens it. Still current only: realtime 'live' updates, the Handovers queue, templates in Settings.
