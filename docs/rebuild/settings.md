# Settings: what the current app does and where it is in the new version (13 Dec)

Hayden's favourite screen: kept the same, grouped rows with a small dark tile and a coloured icon, value and chevron
on the right, a switch for Auto dial. One column like now (Hayden, 13 Dec), so Settings scrolls like the Leads list.
app/src/screens/Settings.tsx. tools/settings_requests.js (check 27).

| Row | Current app | New version |
|---|---|---|
| Auto dial next | toggleAuto, dp_autodial | built |
| Booked call backs | upcomingCB | opens the Calls Booked sheet |
| Taken off the list | removedSheet: removed_list, restore_removed | built |
| Daily target, List size, Texting hours | setTargets: settings | built |
| When people come back | setReturn: settings, 7 rules | built |
| List health | js/33: list_health | built |
| Rebuild today's list | regen2: regenerate | built |
| Connect your phone, Connect your Mac, When messages are delivered, Group chats | js/19, js/15 | built (Messages sheets) |
| Message templates | js/32: templates, save_template, delete_template | built |
| Scheduled and sent texts | go('messages') old view | opens Messages, Scheduled texts |
| Integrations | js/76: list, on, off, save, test, fire | opens the current app (?tab=settings&do=integrations) |
| Import a file | setImport: CSV, PDF, Excel parsers, import | opens the current app (?tab=settings&do=import) |
| Import leads from Google Sheets | import_leads_sheet | built |
| Change password, Sign out | change_password, logout | built |
| A better call order (approve_version, reject_version) | js/06 banner, never shows now (its anchor .ph2 is gone) | built, top of Settings |
