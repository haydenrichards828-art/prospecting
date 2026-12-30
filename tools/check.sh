#!/usr/bin/env bash
# One check before pushing a change to Prospect.
#   bash tools/check.sh baseline   before editing: saves screenshots of every screen
#   bash tools/check.sh            after editing: code valid, no new style name clashes, screens compared, design numbers
set -u; cd "$(dirname "$0")/.."; BASE=/tmp/prospect-baseline; NOW=/tmp/prospect-now; ok=1
W="node tools/with_server.js"   # the app is served only while each check runs
if [ "${1:-}" = baseline ]; then rm -rf "$BASE"; $W node tools/screens.js "$BASE"; exit; fi
echo "1. Code is valid";      for f in js/*.js; do node --check "$f" || ok=0; done; echo "   js ok"
echo "2. Style name clashes"; python3 tools/class_clash.py | tail -2 || ok=0
echo "3. Every screen";       rm -rf "$NOW"; $W node tools/screens.js "$NOW" $( [ -d "$BASE" ] && echo "$BASE" ) || ok=0
echo "4. Design numbers";     $W node tools/design_check.js 2>/dev/null | grep -E "distinct|fails|under 24|cut off|score" | sed 's/ rgb.*//'
echo "5. Main jobs: taps, typing, screens, response"; $W node tools/tasks.js | sed 's/^/   /' || ok=0
echo "6. Nothing cut off";       $W node tools/clip_check.js | tail -12 | sed 's/^/   /'; [ ${PIPESTATUS[0]} -eq 0 ] || ok=0
echo "8. Typing stays fast on Safari"; bad=$(grep -o '[^{}]*:has([^{]*{' v2.css | grep -v -E '^\s*(\.toast\.show|\.p6h):has' ); if [ -n "$bad" ]; then echo "   X :has() rules make Safari recheck the page on every key (24 Nov, about 450ms a key). Use a body class from js/14-latest.js instead:"; echo "$bad" | sed 's/^/     /'; ok=0; else echo "   no page wide :has() rules"; fi
echo "9. Fits short screens";  $W node tools/size_check.js || ok=0
echo "10. Motion score (HAY-62, keep it at 100)"; $W node tools/motion_check.js | tail -12 | sed 's/^/   /'
echo "11. No dead or clashing code (HAY-80)"; node tools/dead_code.js | tail -8 | sed 's/^/   /'; [ ${PIPESTATUS[0]} -eq 0 ] || ok=0
echo "12. House photos whole (HAY-72)"; $W node tools/photo_check.js || ok=0
echo "14. Taste: no screen worse than docs/design/taste-baseline.json (kit.html, .github/lanes/taste.md)"; rm -rf /tmp/taste-now; NOPOP=1 $W node tools/gallery.js /tmp/taste-now >/dev/null 2>&1; node tools/taste_gate.js /tmp/taste-now || ok=0
echo "15. Rebuild colours: only from app/src/theme.ts"; node tools/v2_colours.js || ok=0
echo "16. Rebuild alignment: page edge 16px in, words in a block 12px in, sidebar in one line (tools/v2_align.js)"; $W node tools/v2_align.js || ok=0
echo "13. Changed files have new version numbers (HAY-72: an old saved copy kept a fixed bug on phones)"
for f in $(git diff --name-only origin/main -- v2.css 'js/*.js' 2>/dev/null; git ls-files --others --exclude-standard -- 'js/*.js'); do
  [ -f "$f" ] || continue; was=$(git show origin/main:index.html 2>/dev/null | grep -o "$f?v=[0-9]*"); now=$(grep -o "$f?v=[0-9]*" index.html)
  if [ -z "$now" ]; then [ "$f" = js/README.md ] || { echo "   X $f is not loaded by index.html"; ok=0; }; elif [ "$was" = "$now" ]; then echo "   X $f changed but index.html still loads $now"; ok=0; fi; done; echo "   checked"
echo "7. Version numbers";    grep -o '\(js/[0-9a-z-]*\.js\|v2\.css\)?v=[0-9]*' index.html | sed 's/.*?//' | sort | uniq -c
echo "17. Backup paths hold: demo sends nothing, expired sign in, server down, refused change, no signal, server replay copies (tools/fallbacks.js)"; $W node tools/fallbacks.js || ok=0
echo "18. No database change file wipes linked tables (truncate, cascade, drop table need Hayden's yes and an ALLOW line)"
for f in supabase/migrations/*.sql; do grep -qiE "^--.*ALLOW-DESTRUCTIVE" "$f" && continue; if grep -vE "^\s*--" "$f" | grep -qiE "truncate|on delete cascade|drop table|\bcascade\b"; then echo "   X $f"; ok=0; fi; done; echo "   checked"
echo "17b. The device copy: instant on reopening, works with no signal, changes wait for signal and send once, instant delete, sign in and off switch (tools/sync_check.js)"; $W node tools/sync_check.js || ok=0
echo "17c. The small things: menus grow out of their button, the tag picker never jumps, tooltips wait then follow along, reduced motion, icons (tools/micro_check.js)"; $W node tools/micro_check.js || ok=0
echo "17d. Silent tracking records in the new app and keeps nothing personal (tools/ux_check.js)"; $W node tools/ux_check.js || ok=0
echo "17e. The 22 small touches, each used (tools/touches.js, docs/design/touches.md)"; $W node tools/touches.js || ok=0
echo "17f. Snags found doing the everyday jobs (tools/snags.js)"; $W node tools/snags.js || ok=0
echo "17h. What is remembered and for how long (tools/visit_check.js, docs/memory-rules.md)"; $W node tools/visit_check.js || ok=0
echo "17g. Sold: real dates, prices and photos (tools/sold_check.js)"; $W node tools/sold_check.js || ok=0
echo "18b. The phone version: every screen, sheet and menu fits, clears the clock, and every button suits a thumb (tools/v2_phone.js)"; $W node tools/v2_phone.js || ok=0
echo "18d. The Phone page: the app in a phone on a computer, used with a mouse (tools/phone_page.js)"; $W node tools/phone_page.js || ok=0
echo "18e. Everyday jobs on the phone, with a finger, on three sizes (tools/phone_jobs.js)"; $W node tools/phone_jobs.js || ok=0
echo "18c. How the phone version moves: swipe back, pull a sheet down, the phone's back, the keyboard (tools/phone_moves.js)"; $W node tools/phone_moves.js || ok=0
echo "19. Rebuild parity: every request the current app sends is done, still current, or dropped with Hayden's yes (tools/parity.js)"; node tools/parity.js || ok=0
echo "20. Rebuild controls: every button on the rebuilt screens is matched in the new version (tools/controls.js)"; $W node tools/controls.js || ok=0
echo "21. Board moves: each drag sends exactly what the current app sends, Undo included (tools/board_requests.js)"; $W node tools/board_requests.js || ok=0
echo "22. Call screen: each result, Skip, Undo and More sends exactly what the current app sends (tools/calls_requests.js)"; $W node tools/calls_requests.js || ok=0
echo "23. Add a person: every kind sends exactly what the current app sends (tools/add_requests.js)"; $W node tools/add_requests.js || ok=0
echo "24. The deal on a person: results, No decision, source and How did it go? send what the current app sends (tools/deal_requests.js)"; $W node tools/deal_requests.js || ok=0
echo "25. Text them, Refer and the message after an appraisal send what the current app sends (tools/text_requests.js)"; $W node tools/text_requests.js || ok=0
echo "26. Messages sends what the current app sends: reply, Mark done, scheduled texts (tools/messages_requests.js)"; $W node tools/messages_requests.js || ok=0
echo "27. Settings sends what the current app sends (tools/settings_requests.js)"; $W node tools/settings_requests.js || ok=0
echo "28. Stats reads what the current app reads (tools/stats_requests.js)"; $W node tools/stats_requests.js || ok=0
echo "29. Stock sends what the current app sends (tools/stock_requests.js)"; $W node tools/stock_requests.js || ok=0
echo "30. Search sends what the current app sends (tools/search_requests.js)"; $W node tools/search_requests.js || ok=0
echo "31. Support sends what the current app sends (tools/support_requests.js)"; $W node tools/support_requests.js || ok=0
echo "32. Open homes and call sheets send what the current app sends (tools/openhome_requests.js)"; $W node tools/openhome_requests.js || ok=0
echo "33. Live updates read what the current app reads (tools/live_requests.js)"; $W node tools/live_requests.js || ok=0
echo "34. Card drops send what the current app sends (tools/drops_requests.js)"; $W node tools/drops_requests.js || ok=0
echo "34b. Card drops on a phone: three pages (tools/drops_phone.js)"; $W node tools/drops_phone.js || ok=0
echo "34c. Two owners of one home stay two people; homes and sellers linked both ways (tools/who_owned_it.js)"; $W node tools/who_owned_it.js || ok=0
echo "35. Integrations send what the current app sends (tools/integrations_requests.js)"; $W node tools/integrations_requests.js || ok=0
echo "36. Events go out to Slack, Zapier and Notion as in the current app (tools/fire_requests.js)"; $W node tools/fire_requests.js || ok=0
echo "37. Import a file sends what the current app sends (tools/import_requests.js)"; $W node tools/import_requests.js || ok=0
[ $ok = 1 ] && echo "All checks passed." || { echo "Something failed above."; exit 1; }
