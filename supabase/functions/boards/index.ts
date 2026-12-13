// Boards (13 Dec, from the workflow audit): workflows for the whole agency. A template is a set of steps, each naming
// who does it and which steps it waits for; starting one copies its steps, so later template edits never change running
// work. The step rules live in the database (wf_step, wf_save, wf_file, wf_reassign_all) so they are the same however a
// change arrives: a step can't be done before what it waits for, a "needs a file" step can't be done without one,
// reopening a step pulls back the steps after it, and a workflow finishes itself when its last step is done.
// Files go in the private workflow-files store; the browser gets one time links. Every action needs a signed in session.
import { createClient } from "npm:@supabase/supabase-js@2";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const BUCKET = "workflow-files";
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "content-type, x-session", "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Max-Age": "7200" };
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...cors, "Content-Type": "application/json" } });
const seen = new Map<string, number>();
type Step = { id: string; name: string; who?: string; waits?: string[]; state?: string; note?: string; reason?: string; done_at?: string; ready_at?: string; needs_doc?: boolean; due_days?: number; files?: unknown[]; stage?: string; checks?: unknown[]; needs_date?: boolean; date?: string };
const txt = (v: unknown, n: number) => String(v ?? "").trim().replace(/\s+/g, " ").slice(0, n);
const TYPES: Record<string, string> = { "application/pdf": "pdf", "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/heic": "heic", "image/heif": "heif",
  "application/msword": "doc", "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "docx", "application/vnd.ms-excel": "xls",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": "xlsx", "text/plain": "txt" };

// clean steps from the browser: names given, ids unique, waits only on steps that exist, no loops. With keep, the
// state, files and dates come from the saved copy, never from the browser.
function clean(raw: unknown, keep?: Map<string, Step>): Step[] {
  const list: Step[] = (Array.isArray(raw) ? raw : []).slice(0, 60).map((s: Record<string, unknown>, i: number) => {
    const id = txt(s?.id, 12) || "s" + i, old = keep?.get(id), dd = Number(s?.due_days);
    const st: Step = { id, name: txt(s?.name, 120), who: txt(s?.who, 40), waits: Array.isArray(s?.waits) ? (s.waits as unknown[]).map(w => txt(w, 12)) : [] };
    if (s?.needs_doc === true) st.needs_doc = true;
    if (Number.isFinite(dd) && dd > 0) st.due_days = Math.min(365, Math.round(dd));
    const note = txt(s?.note, 500); if (note) st.note = note;
    const stage = txt(s?.stage, 40); if (stage) st.stage = stage;
    if (s?.needs_date === true) st.needs_date = true;
    const date = txt(s?.date, 16); if (/^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2})?$/.test(date)) st.date = date;
    if (Array.isArray(s?.checks)) { const c = (s.checks as Record<string, unknown>[]).slice(0, 30).map(x => ({ id: txt(x?.id, 20), name: txt(x?.name, 120), ...(x?.done === true ? { done: true } : {}) })).filter(x => x.id && x.name); if (c.length) st.checks = c; }
    if (old) for (const k of ["state", "reason", "done_at", "ready_at", "files"] as const) if (old[k] !== undefined) (st as Record<string, unknown>)[k] = old[k];
    return st;
  }).filter(s => s.name);
  const ids = new Set<string>(); for (const s of list) { while (ids.has(s.id)) s.id += "x"; ids.add(s.id); }
  for (const s of list) s.waits = [...new Set(s.waits!.filter(w => ids.has(w) && w !== s.id))];
  const by = new Map(list.map(s => [s.id, s])), mark = new Map<string, number>();
  const walk = (id: string) => { if (mark.get(id) === 2) return; mark.set(id, 1);
    for (const w of [...by.get(id)!.waits!]) { if (mark.get(w) === 1) by.get(id)!.waits = by.get(id)!.waits!.filter(x => x !== w); else walk(w); }
    mark.set(id, 2); };
  for (const s of list) walk(s.id);
  return list;
}
async function rpc(fn: string, args: Record<string, unknown>) {
  const { data, error } = await db.rpc(fn, args);
  if (error) throw new Error(/does not exist/.test(error.message) ? "This needs the last database update" : error.message);
  return data;
}
const one = async (id: number) => { const { data, error } = await db.from("workflows").select("*").eq("id", id).maybeSingle(); if (error) throw new Error(error.message); if (!data) throw new Error("That workflow has gone"); return data; };

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  try {
    const token = req.headers.get("x-session") ?? "";
    const hit = seen.get(token);
    if (!token || !(hit && hit > Date.now())) {
      const { data: ok } = await db.rpc("auth_check", { p_token: token });
      if (!token || !ok) { seen.delete(token); return json({ error: "Not signed in" }, 401); }
      seen.set(token, Date.now() + 60_000); if (seen.size > 50) seen.clear();
    }
    const b = await req.json(), id = Number(b.id), step = b.step == null || b.step === "" ? null : txt(b.step, 12);
    const wf = (data: unknown) => json({ ok: true, workflow: data });
    switch (b.action) {
      case "boards": {
        const since = new Date(Date.now() - 30 * 864e5).toISOString();
        const [t, w] = await Promise.all([
          db.from("workflow_templates").select("id,key,name,icon,steps,sort").eq("archived", false).order("sort").order("id"),
          db.from("workflows").select("*").or(`status.eq.running,and(status.eq.done,done_at.gte.${since})`).order("started_at", { ascending: false }).limit(300)]);
        if (t.error || w.error) throw new Error((t.error || w.error)!.message);
        return json({ templates: t.data, workflows: w.data });
      }
      case "start": {
        let steps: Step[], name = txt(b.name, 120), icon = txt(b.icon, 20) || "check", tid: number | null = null;
        if (b.template_id) { const { data: t, error } = await db.from("workflow_templates").select("*").eq("id", Number(b.template_id)).single(); if (error) throw new Error("That template has gone");
          steps = clean(b.steps ?? t.steps); name = name || t.name; icon = t.icon; tid = t.id; }
        else steps = clean(b.steps);
        if (!steps.length || !name) return json({ error: "Give it a name and at least one step" }, 400);
        return wf(await rpc("wf_start", { p_template: tid, p_name: name, p_icon: icon, p_address: txt(b.address, 160), p_property: Number(b.property_id) || null, p_steps: steps }));
      }
      case "step":
        if (!step) return json({ error: "No step given" }, 400);
        return wf(await rpc("wf_step", { p_id: id, p_step: step, p_state: b.state == null ? null : txt(b.state, 10), p_reason: b.reason == null ? null : String(b.reason),
          p_who: b.who == null ? null : String(b.who), p_note: b.note == null ? null : String(b.note) }));
      case "set_steps": {   // add, rename, reorder or relink steps; what has happened to each step stays as it was
        const row = await one(id), steps = clean(b.steps, new Map((row.steps as Step[]).map(s => [s.id, s])));
        if (!steps.length) return json({ error: "Keep at least one step" }, 400);
        return wf(await rpc("wf_save", { p_id: id, p_steps: steps, p_act: [{ at: new Date().toISOString(), what: "steps changed" }], p_name: b.name == null ? null : txt(b.name, 120) }));
      }
      case "archive": {
        const { error } = await db.from("workflows").update({ status: b.undo ? "running" : "archived", updated_at: new Date().toISOString() }).eq("id", id); if (error) throw new Error(error.message);
        if (b.undo) return wf(await rpc("wf_save", { p_id: id, p_steps: (await one(id)).steps, p_act: [{ at: new Date().toISOString(), what: "brought back" }] }));
        return json({ ok: true });
      }
      case "upload_url": {
        await one(id);
        const ext = TYPES[String(b.type ?? "")] || (/\.(pdf|jpe?g|png|webp|heic|docx?|xlsx?|txt)$/i.exec(String(b.name ?? ""))?.[1]?.toLowerCase());
        if (!ext) return json({ error: "Photos, PDFs, Word and Excel files only" }, 400);
        const path = `${id}/${step || "wf"}/${Date.now().toString(36)}-${crypto.randomUUID().slice(0, 8)}.${ext}`;
        const { data, error } = await db.storage.from(BUCKET).createSignedUploadUrl(path); if (error) throw error;
        return json({ path, url: data.signedUrl });
      }
      case "file_add": {
        const path = txt(b.path, 200);
        if (!path.startsWith(`${id}/${step || "wf"}/`)) return json({ error: "That file isn't for this workflow" }, 400);
        const file = { path, name: txt(b.name, 120) || "File", type: txt(b.type, 100), size: Number(b.size) || 0, at: new Date().toISOString() };
        return wf(await rpc("wf_file", { p_id: id, p_step: step, p_file: file, p_remove: null }));
      }
      case "file_remove": {
        const path = txt(b.path, 200);
        if (!path.startsWith(`${id}/`)) return json({ error: "That file isn't for this workflow" }, 400);
        const out = await rpc("wf_file", { p_id: id, p_step: step, p_file: { name: txt(b.name, 120) }, p_remove: path });
        await db.storage.from(BUCKET).remove([path]);
        return wf(out);
      }
      case "file_url": {
        const path = txt(b.path, 200), wid = Number(path.split("/")[0]);
        if (!Number.isFinite(wid) || wid <= 0) return json({ error: "No file given" }, 400);
        await one(wid);
        const { data, error } = await db.storage.from(BUCKET).createSignedUrl(path, 600, b.download ? { download: txt(b.name, 120) || true } : undefined); if (error) throw error;
        return json({ url: data.signedUrl });
      }
      case "tpl_save": {
        const name = txt(b.name, 80), steps = clean(b.steps).map(({ id, name, who, waits, needs_doc, due_days, note, stage, checks, needs_date }) => ({ id, name, who, waits, ...(needs_doc ? { needs_doc } : {}), ...(due_days ? { due_days } : {}), ...(note ? { note } : {}), ...(stage ? { stage } : {}), ...(checks ? { checks } : {}), ...(needs_date ? { needs_date } : {}) }));
        if (!name || !steps.length) return json({ error: "Give the template a name and at least one step" }, 400);
        const row = { name, icon: txt(b.icon, 20) || "check", steps, updated_at: new Date().toISOString() };
        const q = b.id ? db.from("workflow_templates").update(row).eq("id", Number(b.id)) : db.from("workflow_templates").insert({ ...row, sort: 50 });
        const { data, error } = await q.select("id,key,name,icon,steps,sort").single(); if (error) throw new Error(error.message);
        return json({ ok: true, template: data });
      }
      case "tpl_archive": {
        const { error } = await db.from("workflow_templates").update({ archived: !b.undo, updated_at: new Date().toISOString() }).eq("id", id); if (error) throw new Error(error.message);
        return json({ ok: true });
      }
      case "reassign_all": {
        const from = txt(b.from, 40), to = txt(b.to, 40);
        if (!from || !to) return json({ error: "Say who from and who to" }, 400);
        return json({ ok: true, moved: await rpc("wf_reassign_all", { p_from: from, p_to: to }) });
      }
      default: return json({ error: "Unknown action" }, 400);
    }
  } catch (e) { return json({ error: (e as Error).message }, 500); }
});
