// Restore test (24 Nov). Takes the newest nightly backup, puts every table back into a scratch area (schema restore_test),
// checks each table came back with the right number of rows, and compares the rows with the live data, then deletes the scratch area.
// 9 Dec: a column an older backup does not have takes the live column default (only the backup's own keys are inserted),
// and note_files_index is checked against the note photo copies in backups/note-files/<path> instead of being restored.
// Nothing live is touched. Runs monthly by schedule and writes the result to run_log (job restore_test). Cron key only.
import { createClient } from "npm:@supabase/supabase-js@2";
import postgres from "npm:postgres@3.4.5";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { "Content-Type": "application/json" } });
const DIGNAM = `'{"agency_id":"00000000-0000-4000-8000-000000000001"}'::jsonb`;
// backup entries that are a slice of a table rather than a whole table
const VIRTUAL: Record<string, string> = {
  properties_contacts: "select id, owner_name, phone, owner2_name, phone2, contact_as_of, contact_locked, crm_flag from public.properties",
  messages_settings: "select prefs, done from public.ib_state",
};

Deno.serve(async (req) => {
  const { data: k } = await db.from("app_secrets").select("value").eq("name", "cron_key").maybeSingle();
  if (!k?.value || req.headers.get("x-cron-key") !== k.value) return json({ error: "Forbidden" }, 403);
  const sql = postgres(Deno.env.get("SUPABASE_DB_URL")!, { max: 1, prepare: false, idle_timeout: 5 });
  const report: Record<string, unknown>[] = [];
  let name = "";
  try {
    const { data: files, error: le } = await db.storage.from("backups").list("", { limit: 1000 });
    if (le) throw new Error(le.message);
    name = (files ?? []).map((f) => f.name).filter((n) => /^prospect-\d{4}-\d{2}-\d{2}\.json\.gz$/.test(n)).sort().pop() ?? "";
    if (!name) throw new Error("no backup files found");
    const { data: blob, error: de } = await db.storage.from("backups").download(name);
    if (de || !blob) throw new Error("could not download " + name + ": " + (de?.message ?? "empty"));
    const text = await new Response(blob.stream().pipeThrough(new DecompressionStream("gzip"))).text();
    const b = JSON.parse(text) as { made_at: string; counts: Record<string, number>; tables: Record<string, unknown[]> };

    await sql`drop schema if exists restore_test cascade`;
    await sql`create schema restore_test`;
    for (const [t, rows] of Object.entries(b.tables)) {
      if (t === "note_files_index") {
        // not a table: each listed photo must be in backups at note-files/<path> with the same size
        const idx = rows as { path: string; size: number }[];
        const kept = await sql`select substr(name, 12) as path, coalesce((metadata->>'size')::bigint, 0)::bigint as size
          from storage.objects where bucket_id = 'backups' and name like 'note-files/%'`;
        const have = new Map(kept.map((o) => [o.path as string, Number(o.size)]));
        const found = idx.filter((o) => have.get(o.path) === Number(o.size)).length;
        const expected = b.counts[t] ?? idx.length;
        report.push({ table: "note_files", expected, restored: found, ok: found === expected });
        continue;
      }
      const live = VIRTUAL[t] ? `(${VIRTUAL[t]}) l` : `public."${t}" l`;
      try {
        if (VIRTUAL[t]) await sql.unsafe(`create table restore_test."${t}" as ${VIRTUAL[t]} limit 0`);
        else await sql.unsafe(`create table restore_test."${t}" (like public."${t}" including defaults)`);
        // Only the columns the backup rows have are inserted, so a column added since the backup takes its live default.
        // Backups made before 26 Nov have no agency_id, so those rows are given Dignam's (a row's own agency_id always wins)
        const keys = new Set<string>(["agency_id"]);
        for (const r of rows as Record<string, unknown>[]) for (const c of Object.keys(r ?? {})) keys.add(c);
        const colRows = await sql`select column_name from information_schema.columns where table_schema = 'restore_test' and table_name = ${t}`;
        const cols = colRows.map((c) => c.column_name as string).filter((c) => keys.has(c)).map((c) => `"${c.replace(/"/g, '""')}"`).join(", ");
        if (cols && (rows as unknown[]).length) await sql.unsafe(`insert into restore_test."${t}" (${cols}) select ${cols} from jsonb_populate_recordset(null::restore_test."${t}", (select coalesce(jsonb_agg(${DIGNAM} || r), '[]'::jsonb) from jsonb_array_elements($1::text::jsonb) r))`, [JSON.stringify(rows)]);
        const [{ n }] = await sql.unsafe(`select count(*)::int n from restore_test."${t}"`);
        // rows in the backup that are exactly the same in the live data today (anything changed since the backup will differ)
        const [{ same }] = await sql.unsafe(`select count(*)::int same from (select md5(to_jsonb(r)::text) h from restore_test."${t}" r intersect all select md5(to_jsonb(l)::text) from ${live}) x`);
        const [{ now }] = await sql.unsafe(`select count(*)::int now from ${live}`);
        report.push({ table: t, expected: b.counts[t] ?? rows.length, restored: n, identical_now: same, live_now: now, ok: n === (b.counts[t] ?? rows.length) });
      } catch (e) {
        report.push({ table: t, expected: b.counts[t] ?? rows.length, restored: 0, ok: false, error: (e as Error).message.slice(0, 200) });
      }
    }
    await sql`drop schema if exists restore_test cascade`;
    const bad = report.filter((r) => !r.ok);
    const tabs = report.filter((r) => r.table !== "note_files"), nf = report.find((r) => r.table === "note_files");
    const total = tabs.reduce((a, r) => a + Number(r.restored || 0), 0);
    await db.from("run_log").insert({ job: "restore_test", ok: !bad.length,
      detail: `${name}: ${tabs.length} tables, ${total} rows restored${nf ? `, ${nf.restored} of ${nf.expected} note files` : ""}${bad.length ? `; failed: ${bad.map((r) => r.table).join(", ")}` : ", all match their counts"}` });
    return json({ ok: !bad.length, name, made_at: b.made_at, report });
  } catch (e) {
    await sql`drop schema if exists restore_test cascade`.catch(() => {});
    await db.from("run_log").insert({ job: "restore_test", ok: false, detail: `${name}: ${(e as Error).message}`.slice(0, 300) });
    return json({ error: (e as Error).message, report }, 500);
  } finally { await sql.end({ timeout: 5 }); }
});
