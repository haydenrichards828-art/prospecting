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

Applied 30 Nov at 12:40: `05_delete_undo_value.sql` (`delete_lead`, `delete_pipeline`, `restore_trash`, `set_value`). Delete, Undo and Value were tested and rolled back.

The new write actions go to their own small server function, `supabase/functions/edits`. It's deployed and handles `set_value`, `set_tags`, `delete_lead`, `delete_pipeline` and `restore_trash`.

Every house on the card drop map (applied 30 Nov): `houses_pack()` packs every home with a map position in the patch (81,266) into `app_cache` 'houses'.
`refresh_drops_cache` rebuilds it and only bumps the version when a home was added or moved. `house_info(id)` gives the popup address.
The app fetches the pack through the `edits` function (`houses`, `house`) and keeps it in IndexedDB.

House shapes (applied 30 Nov): `buildings` holds Overture Maps building outlines for the patch (release 2026-11-18.0, 119,022 pieces, 109,951 buildings; ODbL, credited on the map).
They were loaded by the `buildings-import` function, driven from SQL with pg_net (`buildings_import` table lists the tile batches).
`buildings_match()` links each home to the building its map point sits in, or to the nearest house sized building within 20 m. That covers 77,989 of 81,266 homes.
It also sets the street number shown. `buildings_cells(cells)` serves shapes and numbers per 0.01 degree square through the `edits` function (`blds`).
To refresh from a newer Overture release: run the import again, then `select buildings_match();`.
The house number font (Noto Sans Medium, SIL Open Font License) is in `fonts/`.

House shapes as map tiles (applied 30 Nov, later): `bld_tile(z,x,y)` builds a vector tile with layers b (outlines; at zoom 15 also n = number and p = home ids) and h (homes with no building).
The `tiles-build` function stores every zoom 14 and 15 tile of the patch (1,466 tiles) as public files in the `maptiles` storage bucket under `b1/`.
The `tiles_build` table lists the batches. The map loads them like Google Maps, square by square, and the browser keeps them.
After `buildings_match()` or a new building import, rebuild the tiles under a new folder (b2) and change `b1` in js/16-glmap.js.

29 Dec 2026: 43 suburbs added since then had no links, so `buildings_match()` was run again (122,045 of 133,997 homes) and the tiles rebuilt under `b2/`. The next rebuild goes in `b3/`; change the folder in `app/src/drops/map.ts` and `js/16-glmap.js`. Run it again whenever suburbs are added. Helensburgh, Otford, Stanwell Park and Stanwell Tops sit north of the imported shapes, so they have none.
