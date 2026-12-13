// Boards (13 Dec, from the workflow audit): running workflows for the whole agency. A template is a set of steps, each
// naming who does it and which steps it waits for; starting one copies its steps, so later template edits never
// change running work. A step's own state is only what someone did to it (done, skipped, stuck); waiting or ready is
// worked out from the steps it waits for, so nothing can get out of step. Every action needs a signed in session.
import { createClient } from "npm:@supabase/supabase-js@2";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "content-type, x-session", "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Max-Age": "7200" };
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...cors, "Content-Type": "application/json" } });
const seen = new Map<string, number>();
type Step = { id: string; name: string; who?: string; waits?: string[]; state?: string; note?: string; reason?: string; done_at?: string };
const txt = (v: unknown, n: number) => String(v ?? "").trim().replace(/\s+/g, " ").slice(0, n);
const finished = (s: Step) => s.state === "done" || s.state === "skipped";

// clean steps: names given, ids unique, waits only on steps that exist, and no loops
function clean(raw: unknown): Step[] {
  const list = (Array.isArray(raw) ? raw : []).slice(0, 60).map((s: Record<string, unknown>, i: number) => ({
    id: txt(s?.id, 12) || "s" + i, name: txt(s?.name, 120), who: txt(s?.who, 40), waits: Array.isArray(s?.waits) ? (s.waits as unknown[]).map(w => txt(w, 12)) : [],
    ...(s?.state ? { state: txt(s.state, 10) } : {}), ...(s?.note ? { note: txt(s.note, 500) } : {}), ...(s?.reason ? { reason: txt(s.reason, 200) } : {}), ...(s?.done_at ? { done_at: txt(s.done_at, 40) } : {}),
  })).filter(s => s.name);
  const ids = new Set<string>(); for (const s of list) { while (ids.has(s.id)) s.id += "x"; ids.add(s.id); }
  for (const s of list) s.waits = [...new Set(s.waits!.filter(w => ids.has(w) && w !== s.id))];
  const by = new Map(list.map(s => [s.id, s])), state = new Map<string, number>();
  const loop = (id: string): boolean => { if (state.get(id) === 1) return true; if (state.get(id) === 2) return false; state.set(id, 1);
    for (const w of by.get(id)!.waits!) if (loop(w)) { by.get(id)!.waits = by.get(id)!.waits!.filter(x => x !== w); } state.set(id, 2); return false; };
  for (const s of list) loop(s.id);
  return list;
}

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
    const b = await req.json(), id = Number(b.id);
    const get = async () => { const { data, error } = await db.from("workflows").select("*").eq("id", id).maybeSingle(); if (error) throw new Error(error.message); if (!data) throw new Error("That workflow has gone"); return data; };
    const save = async (row: Record<string, unknown>, steps: Step[]) => {
      const all = steps.length > 0 && steps.every(finished), status = row.status === "archived" ? "archived" : all ? "done" : "running";
      const { data, error } = await db.from("workflows").update({ steps, status, done_at: all ? (row.done_at ?? new Date().toISOString()) : null, updated_at: new Date().toISOString() }).eq("id", row.id).select("*").single();
      if (error) throw new Error(error.message); return json({ ok: true, workflow: data });
    };
    switch (b.action) {
      case "boards": {
        const since = new Date(Date.now() - 30 * 864e5).toISOString();
        const [t, w] = await Promise.all([
          db.from("workflow_templates").select("id,key,name,icon,steps").eq("archived", false).order("id"),
          db.from("workflows").select("*").or(`status.eq.running,and(status.eq.done,done_at.gte.${since})`).order("started_at", { ascending: false }).limit(300)]);
        if (t.error || w.error) throw new Error((t.error || w.error)!.message);
        return json({ templates: t.data, workflows: w.data });
      }
      case "start": {
        let steps: Step[], name = txt(b.name, 120), icon = "check", tid: number | null = null;
        if (b.template_id) { const { data: t, error } = await db.from("workflow_templates").select("*").eq("id", Number(b.template_id)).single(); if (error) throw new Error("That template has gone");
          steps = clean(b.steps ?? t.steps).map(s => ({ ...s, state: undefined })); name = name || t.name; icon = t.icon; tid = t.id; }
        else steps = clean(b.steps);
        if (!steps.length || !name) return json({ error: "Give it a name and at least one step" }, 400);
        const { data, error } = await db.from("workflows").insert({ template_id: tid, name, icon, address: txt(b.address, 160) || null, property_id: Number(b.property_id) || null, steps }).select("*").single();
        if (error) throw new Error(error.message); return json({ ok: true, workflow: data });
      }
      case "step": {   // done, skipped, stuck (with a reason) or open again; who and note change on their own
        const row = await get(), steps = row.steps as Step[], s = steps.find(x => x.id === txt(b.step, 12));
        if (!s) return json({ error: "That step has gone" }, 400);
        if (b.state !== undefined) { const st = txt(b.state, 10);
          if (!["done", "skipped", "stuck", "open"].includes(st)) return json({ error: "Unknown step state" }, 400);
          if ((st === "done" || st === "skipped") && (s.waits || []).some(w => !finished(steps.find(x => x.id === w)!))) return json({ error: "That step is still waiting on another" }, 400);
          if (st === "open") { delete s.state; delete s.done_at; delete s.reason; }
          else { s.state = st; if (st === "stuck") s.reason = txt(b.reason, 200) || "No reason given"; else { delete s.reason; s.done_at = new Date().toISOString(); } }
          if (st === "open") for (const x of steps) if ((x.waits || []).includes(s.id) && finished(x)) { delete x.state; delete x.done_at; }   // reopening pulls the steps after it back
        }
        if (b.who !== undefined) s.who = txt(b.who, 40);
        if (b.note !== undefined) { const n = txt(b.note, 500); if (n) s.note = n; else delete s.note; }
        return save(row, steps);
      }
      case "set_steps": { const row = await get(), old = new Map((row.steps as Step[]).map(s => [s.id, s]));
        const steps = clean(b.steps).map(s => ({ ...s, state: old.get(s.id)?.state, done_at: old.get(s.id)?.done_at, reason: old.get(s.id)?.reason }));
        if (!steps.length) return json({ error: "Keep at least one step" }, 400);
        if (b.name !== undefined) { const n = txt(b.name, 120); if (n) row.name = n; }
        const { error } = await db.from("workflows").update({ name: row.name }).eq("id", row.id); if (error) throw new Error(error.message);
        return save(row, steps); }
      case "archive": { const { error } = await db.from("workflows").update({ status: b.undo ? "running" : "archived", updated_at: new Date().toISOString() }).eq("id", id); if (error) throw new Error(error.message);
        if (b.undo) return save(await get(), (await get()).steps); return json({ ok: true }); }
      default: return json({ error: "Unknown action" }, 400);
    }
  } catch (e) { return json({ error: (e as Error).message }, 500); }
});
