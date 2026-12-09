// Notes on a lead (9 Dec, Hayden). Kept apart from the main api so that big file does not have to be redeployed for
// note work. Signed in the same way as the api (x-session). Every action checks the lead, so a stray id can't touch
// another lead's notes or files.
//  edit_lead_note  change a note's words. The note takes today's date (Hayden: "people build upon old notes, could we
//                  have old notes updated with new dates when changed"), so the newest thinking shows as newest
//  upload_url      a one time link to put a photo or PDF straight into the private note-files bucket
//  add_note        a new note with words, files, or both (a photo on its own is a note)
//  attach          add files to an existing note; the note takes today's date too
//  unattach        take one file off a note (kept in storage so Undo works)
//  files           every file on a lead's notes, as signed links that last a day
import { createClient } from "npm:@supabase/supabase-js@2";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "content-type, x-session", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...cors, "Content-Type": "application/json" } });
const seen = new Map<string, number>();
const BUCKET = "note-files";
const TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/heic": "heic", "image/heif": "heif", "image/gif": "gif", "application/pdf": "pdf" };
type F = { path: string; name: string; type: string };

// files sent back by the browser must be ones uploaded for this lead
function cleanFiles(lid: number, fs: unknown): F[] {
  if (!Array.isArray(fs)) return [];
  return fs.slice(0, 10).map((f) => ({ path: String(f?.path ?? ""), name: String(f?.name ?? "").slice(0, 120) || "file", type: String(f?.type ?? "") }))
    .filter((f) => f.path.startsWith(lid + "/") && !f.path.includes("..") && TYPES[f.type]);
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  try {
    const token = req.headers.get("x-session") ?? "";
    if (!token) return json({ error: "Not signed in" }, 401);
    if (!((seen.get(token) ?? 0) > Date.now())) {
      const { data } = await db.rpc("auth_check", { p_token: token });
      if (!data) return json({ error: "Not signed in" }, 401);
      seen.set(token, Date.now() + 60_000); if (seen.size > 50) seen.clear();
    }
    const b = await req.json().catch(() => null);
    if (!b || typeof b !== "object") return json({ error: "Bad request" }, 400);
    const lid = Number(b.lead_id), nid = Number(b.id);
    if (!Number.isInteger(lid) || lid <= 0) return json({ error: "Missing lead" }, 400);
    const now = new Date().toISOString();

    if (b.action === "edit_lead_note") {
      const body = typeof b.body === "string" ? b.body.trim().slice(0, 4000) : "";
      if (!Number.isInteger(nid) || nid <= 0) return json({ error: "Missing note" }, 400);
      const { data: cur } = await db.from("lead_notes").select("files").eq("id", nid).eq("lead_id", lid).maybeSingle();
      if (!cur) return json({ error: "That note is gone" }, 404);
      if (!body && !(cur.files ?? []).length) return json({ error: "A note can't be empty. Delete it instead" }, 400);
      const { error } = await db.from("lead_notes").update({ body, created_at: now }).eq("id", nid).eq("lead_id", lid);
      if (error) throw error;
      return json({ ok: true, at: now });
    }

    // everything below needs the lead to exist
    const { data: lead } = await db.from("leads").select("id").eq("id", lid).maybeSingle();
    if (!lead) return json({ error: "That lead is gone" }, 404);

    if (b.action === "upload_url") {
      const type = String(b.type ?? ""), ext = TYPES[type];
      if (!ext) return json({ error: "Only photos and PDFs can go on a note" }, 400);
      const path = `${lid}/${Date.now().toString(36)}-${crypto.randomUUID().slice(0, 8)}.${ext}`;
      const { data, error } = await db.storage.from(BUCKET).createSignedUploadUrl(path);
      if (error) throw error;
      return json({ path, token: data.token, url: data.signedUrl });
    }
    if (b.action === "add_note") {
      const body = typeof b.body === "string" ? b.body.trim().slice(0, 4000) : "", files = cleanFiles(lid, b.files);
      if (!body && !files.length) return json({ error: "Nothing to save" }, 400);
      // Undo after a delete puts the note back with its old date
      const at = typeof b.at === "string" && !isNaN(Date.parse(b.at)) && Date.parse(b.at) <= Date.now() ? new Date(b.at).toISOString() : now;
      const { data, error } = await db.from("lead_notes").insert({ lead_id: lid, body, files, created_at: at }).select("id, created_at").single();
      if (error) throw error;
      return json({ ok: true, id: data.id, at: data.created_at });
    }
    if (b.action === "attach" || b.action === "unattach") {
      if (!Number.isInteger(nid) || nid <= 0) return json({ error: "Missing note" }, 400);
      const { data: cur } = await db.from("lead_notes").select("files, body").eq("id", nid).eq("lead_id", lid).maybeSingle();
      if (!cur) return json({ error: "That note is gone" }, 404);
      const had: F[] = Array.isArray(cur.files) ? cur.files : [];
      if (b.action === "attach") {
        const add = cleanFiles(lid, b.files); if (!add.length) return json({ error: "Nothing to add" }, 400);
        const { error } = await db.from("lead_notes").update(b.keep_date ? { files: [...had, ...add].slice(0, 20) } : { files: [...had, ...add].slice(0, 20), created_at: now }).eq("id", nid).eq("lead_id", lid);
        if (error) throw error;
        return json({ ok: true, at: now });
      }
      const path = String(b.path ?? ""), left = had.filter((f) => f.path !== path);
      if (left.length === had.length) return json({ ok: true });
      if (!left.length && !String(cur.body ?? "").trim()) return json({ error: "That's the only thing on the note. Delete the note instead" }, 400);
      const { error } = await db.from("lead_notes").update({ files: left }).eq("id", nid).eq("lead_id", lid);
      if (error) throw error;
      // the file stays in storage so Undo can put it back
      return json({ ok: true });
    }
    if (b.action === "files") {
      const { data, error } = await db.from("lead_notes").select("id, files").eq("lead_id", lid);
      if (error) throw error;
      const rows = (data ?? []).filter((r) => Array.isArray(r.files) && r.files.length);
      const paths = rows.flatMap((r) => (r.files as F[]).map((f) => f.path));
      const urls = new Map<string, string>();
      if (paths.length) {
        const { data: s } = await db.storage.from(BUCKET).createSignedUrls(paths, 86400);
        (s ?? []).forEach((x) => { if (x.path && x.signedUrl) urls.set(x.path, x.signedUrl); });
      }
      return json({ notes: rows.map((r) => ({ id: r.id, files: (r.files as F[]).map((f) => ({ ...f, url: urls.get(f.path) || "" })) })) });
    }
    return json({ error: "Unknown action" }, 400);
  } catch (e) {
    return json({ error: e instanceof Error ? e.message : String(e) }, 500);
  }
});
