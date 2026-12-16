# The device copy (sync engine), 14 Dec 2026

Why: Hayden wants every screen to feel instant, Linear style. Linear keeps your data on the device, so a screen is a read from
memory, and every change shows before the server has answered. Prospect now works the same way.

## How it works

1. **A saved copy on the device.** `app/src/sync.ts` keeps each part of the app's data in the browser's IndexedDB (the
   `prospect` database, keys starting `v2:`): leads and people, the pipeline, tasks, messages, Stats, text templates,
   Settings' list numbers, booked call backs, open home lists. The call list and Card drops already had their own copies.
2. **Read before the first draw.** `main.tsx` reads the saved copies into memory (at most about a third of a second) before
   the app draws, so every screen opens with its data already there.
3. **The server behind it.** Each screen still asks the server every time it opens (and when the app comes back into view
   after a minute away). The answer replaces the copy and is saved. The server always wins.
4. **A head start.** `app/src/preload.ts`: a few seconds after opening, every other screen's data and code is read in the
   background, one at a time, so the first visit to a tab is instant too. Skipped on Save Data or a 2G connection.
5. **Changes show first.** Lead edits, notes, stages, tasks, call results and deletes change on screen straight away and save
   behind the scenes. A delete slides out at once while the server is asked; if the server says no, it slides back in.
6. **Changes waiting for signal.** If a lead edit, a stage move, a typed note or a task step (ticked, given to someone, steps
   edited) can't reach the server (no signal, or the server briefly
   down: 502/503/504), it stays on screen, is kept on the device (`localStorage dp_outbox`) and is sent again by itself: when
   the phone is back online, when the app is opened, and every 30 seconds. It keeps the same op key, so it can never save
   twice. A pill at the top right says "1 change waiting for signal" (tap it to try now). If the server refuses it, it is
   dropped, the screen is read again and a message says which change didn't save. Call results are not queued: with no
   signal they are put back and you're asked to tap again, as before, because the call list depends on them. A note with a
   photo or file still needs signal, because the file has to upload.
7. **Live updates.** The database pings open copies of the app when leads, notes or the pipeline change (`live_ping`
   triggers, `app/src/realtime.ts`), and each part reads itself again. Tasks too (`live_tasks`, applied 14 Dec).

## Safety

- The copy belongs to a sign in. Signing out, changing the password or a different sign in wipes every `v2:` key first.
- Nothing about saving changed: every change goes through the same server functions and checks as before.
- `tools/sync_check.js` (step 17b of `tools/check.sh`) runs the real app against a pretend server that is slow, down, or says
  no, and checks all of the above, including that a different sign in never sees the last one's copy.

## Switching it off

- **Everyone, no rebuild:** edit `app/public/sync.json` (served as `v2/sync.json`) to `{ "off": ["leads"] }` for one part,
  or `{ "off": ["all"] }` for everything, and push. Parts: `leads`, `pipe`, `boards`, `inbox`, `stats`, `templates`,
  `overview`, `health`, `booked`, `elists`. Each open reads it in the background: the part is wiped from the device at once
  and never read from it again. Remove the entry to turn it back on.
- **One device:** `localStorage.setItem('dp_nosync', '1')` in the browser console.

## Measured

- Server reads before (last day of logs): about 0.4 seconds typical, 1 in 10 over 2 seconds, plus phone signal.
- Opening again with a 4 second server: leads on screen in about 0.2 seconds (`tools/sync_check.js`).
- Opening with no signal at all: the saved copy in about 0.2 seconds, no error screen.
