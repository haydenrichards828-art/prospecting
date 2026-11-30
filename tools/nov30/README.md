# 30 Nov changes

Applied to the live database on 30 Nov:

- `01_schema.sql`: tags on leads, `property_values` (a home's value set by hand), `trash` (the bin for deleted leads and pipeline entries), `listings.locked` and `listings.src`.
- `02_functions.sql`, first half:
  - `get_leads` now returns every lead. Open ones are in `leads`; the rest are in `more`, so Open never says "Lead not found".
  - `get_pipeline` returns the lead's own name and number (`lead_name`, `lead_phone`) and the home's value.
  - `sync_listings` keeps fields changed by hand until Dignam changes that same field on its website.
  - `make_area_campaign` orders radius lists nearest first, and existing active lists were re-ordered.
- `get_list` and `merge_property` were patched in place to carry the value (see `04_get_list_value.sql` and `03_merge_values.sql`).
- The `listings_lock_edits` trigger records which listing fields were changed by hand.

Not applied yet:
- `05_delete_undo_value.sql` (`delete_lead`, `delete_pipeline`, `restore_trash`, `set_value`). The Supabase confirm prompt was cancelled by the client each time. Until it runs, Delete and Value in the app say "This needs the last database update".

To apply it, paste the file into the Supabase SQL editor and run it, or approve it from a client that shows the prompt.

The new write actions go to their own small server function, `supabase/functions/edits`. It's deployed and handles `set_value`, `set_tags`, `delete_lead`, `delete_pipeline` and `restore_trash`.

Every house on the card drop map (applied 30 Nov): `houses_pack()` packs every home with a map position in the patch (81,266) into `app_cache` 'houses'.
`refresh_drops_cache` rebuilds it and only bumps the version when a home was added or moved. `house_info(id)` gives the popup address.
The app fetches the pack through the `edits` function (`houses`, `house`) and keeps it in IndexedDB.
