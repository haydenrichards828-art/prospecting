// Support (6 Dec): the Support tab in Prospect sends problems and ideas here.
// report: saves it in support_reports (screenshot included) and, if LINEAR_API_KEY is set in Supabase secrets,
//   also makes a Linear issue in the HAY team labelled "From the app" (9 Dec):
//   a Problem goes to Todo with Bug + User interface, so the Screens agent starts on it straight away, works on a
//   branch and waits for Hayden to comment "ship" before it goes live (see .github/lanes/common.md);
//   an Idea goes to Backlog with the Idea label (agents never pick those up); a Question goes to Backlog.
//   Hayden answers the person by commenting "Reply: …" on the issue; linear-hook copies it into the app.
// 29 Dec: a report is a conversation (support_messages). The report is its first message.
// say: another message on a report, from the person using the app. It is also put on the Linear issue as a comment that
//   starts with the robot emoji, so linear-hook starts no agent for it. Writing on a fixed or closed one opens it again.
// shot: one screenshot, asked for when its conversation is opened (they are big, so list only says there is one).
// list: the reports sent from this app, newest first, with their status, their messages and Hayden's last reply.
// Every action needs a signed in session (x-session), like the edits function.
import { createClient } from "npm:@supabase/supabase-js@2";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "content-type, x-session", "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Max-Age": "7200" };
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...cors, "Content-Type": "application/json" } });
const seen = new Map<string, number>();
const clip = (v: unknown, n: number) => String(v ?? "").trim().slice(0, n);

const picture = (v: unknown) => typeof v === "string" && v.startsWith("data:image/") && v.length <= 2_000_000 ? v : null;
const ask = (query: string, variables: Record<string, unknown>) => fetch("https://api.linear.app/graphql", { method: "POST",
  headers: { Authorization: Deno.env.get("LINEAR_API_KEY") ?? "", "Content-Type": "application/json" }, body: JSON.stringify({ query, variables }) }).then((x) => x.json());
async function comment(issue: string, body: string) {
  if (!Deno.env.get("LINEAR_API_KEY")) return;
  const id = (await ask(`query($id: String!){ issue(id:$id){ id } }`, { id: issue }))?.data?.issue?.id; if (!id) return;
  await ask(`mutation($i: CommentCreateInput!){ commentCreate(input:$i){ success } }`, { i: { issueId: id, body } });
}

async function linear(r: { id: number; kind: string; how_bad: string; screen: string; what: string; device: string; app_version: string; shot: boolean }) {
  const key = Deno.env.get("LINEAR_API_KEY");
  if (!key) { await db.from("run_log").insert({ job: "support_linear", ok: false, detail: `report ${r.id}: LINEAR_API_KEY is not set in Supabase secrets` }); return null; }
  const q = (query: string, variables: Record<string, unknown> = {}) => fetch("https://api.linear.app/graphql", { method: "POST",
    headers: { Authorization: key, "Content-Type": "application/json" }, body: JSON.stringify({ query, variables }) }).then((x) => x.json());
  const t = await q(`{ teams(filter:{key:{eq:"HAY"}}){ nodes{ id } } }`); const teamId = t?.data?.teams?.nodes?.[0]?.id; if (!teamId) return null;
  const kind = r.kind === "idea" ? "Idea" : r.kind === "question" ? "Question" : "Problem";
  const title = `${kind} from the app: ${r.what.split("\n")[0].slice(0, 70)}`;
  const description = [`**${kind}${r.how_bad ? ", " + r.how_bad : ""}** on **${r.screen || "unknown screen"}**`, "", r.what, "",
    r.shot ? `A screenshot was attached. It is saved in Supabase, support_reports id ${r.id}.` : "", `Device: ${r.device || "unknown"}. App version ${r.app_version || "unknown"}.`].join("\n");
  // label and status ids in the HAY team (not secrets)
  const L = { app: "a4862558-c7f4-4955-b082-40bd5d92e1d5", bug: "4da8f62d-bf2e-41de-b271-49baf8f515df", ui: "73ce485f-37b5-4791-a804-d7470d5fb304", idea: "e10c7553-a48e-4345-b04d-485d9cddf9b6" };
  const S = { todo: "36dda61c-bc42-47a0-b162-5121026198b9", backlog: "460c252e-5e80-48e2-91e3-d2cda4cd6f40" };
  const labelIds = r.kind === "idea" ? [L.app, L.idea] : r.kind === "question" ? [L.app] : [L.app, L.bug, L.ui];
  const stateId = r.kind === "problem" ? S.todo : S.backlog;
  // how urgent, chosen in the app (9 Dec) -> Linear priority: Urgent = High, Normal = Medium, Can wait = Low
  const PRI: Record<string, number> = { urgent: 2, normal: 3, low: 4 };
  const full = description + `\n\nApp report ${r.id}. Answer the person by commenting a line that starts with Reply: and it shows in their app.`;
  const c = await q(`mutation($i: IssueCreateInput!){ issueCreate(input:$i){ issue{ identifier } } }`, { i: { teamId, title, description: full, labelIds, stateId, ...(PRI[r.how_bad] ? { priority: PRI[r.how_bad] } : {}) } });
  const id = c?.data?.issueCreate?.issue?.identifier ?? null;
  await db.from("run_log").insert({ job: "support_linear", ok: !!id, detail: id ? `report ${r.id} -> ${id}` : `report ${r.id}: ${JSON.stringify(c?.errors ?? c).slice(0, 300)}` });
  return id;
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
    const b = await req.json();
    if (b.action === "report") {
      const what = clip(b.what, 4000); if (what.length < 3) return json({ error: "Write a line about what happened first" }, 400);
      const shot = picture(b.shot);
      const row = { kind: ["problem", "idea", "question"].includes(b.kind) ? b.kind : "problem", how_bad: clip(b.how_bad, 20) || null, screen: clip(b.screen, 60) || null,
        what, shot, device: clip(b.device, 200) || null, app_version: clip(b.app_version, 20) || null };
      const { data, error } = await db.from("support_reports").insert(row).select("id, at").single();
      if (error) throw new Error(error.message);
      let issue: string | null = null;
      try { issue = await linear({ ...row, id: data.id, how_bad: row.how_bad ?? "", screen: row.screen ?? "", device: row.device ?? "", app_version: row.app_version ?? "", shot: !!shot }); } catch { issue = null; }
      if (issue) await db.from("support_reports").update({ linear_id: issue }).eq("id", data.id);
      // the one thing worth asking: what they pressed is the most useful part of a report and the part people leave out
      if (b.chat && row.kind === "problem") await db.from("support_messages").insert({ report_id: data.id, who: "app", body: shot ? "What did you press just before it happened?" : "What did you press just before it happened? A screenshot helps too." });
      return json({ ok: true, id: data.id, at: data.at, issue });
    }
    if (b.action === "say") {
      const id = Number(b.id), what = clip(b.what, 4000), shot = picture(b.shot); if (!Number.isInteger(id)) return json({ error: "Unknown report" }, 400);
      if (!what && !shot) return json({ error: "Write a message first" }, 400);
      const { data: r } = await db.from("support_reports").select("id, status, linear_id").eq("id", id).maybeSingle(); if (!r) return json({ error: "That report is gone" }, 404);
      const again = r.status === "fixed" || r.status === "closed";
      const { data, error } = await db.from("support_messages").insert({ report_id: id, who: "me", body: what, shot }).select("id, at").single();
      if (error) throw new Error(error.message);
      if (again) { await db.from("support_reports").update({ status: "new" }).eq("id", id); await db.from("support_messages").insert({ report_id: id, who: "status", body: "new" }); }
      if (r.linear_id) try { await comment(r.linear_id, `\u{1F916} From the app${again ? ", not fixed yet" : ""}: ${what || "a screenshot"}${shot ? `\n\nA screenshot is saved in Supabase, support_messages id ${data.id}.` : ""}`); } catch { /* the message is saved either way */ }
      return json({ ok: true, id: data.id, at: data.at });
    }
    if (b.action === "shot") {
      const m = Number(b.msg), id = Number(b.id); if (!Number.isInteger(m ? m : id)) return json({ error: "Unknown picture" }, 400);
      const { data, error } = await (m ? db.from("support_messages").select("shot").eq("id", m) : db.from("support_reports").select("shot").eq("id", id)).maybeSingle();
      if (error) throw new Error(error.message);
      return json({ shot: data?.shot ?? null });
    }
    if (b.action === "list") {
      const { data, error } = await db.from("support_reports").select("id, at, kind, how_bad, screen, what, status, reply, replied_at, linear_id, has_shot").order("at", { ascending: false }).limit(30);
      if (error) throw new Error(error.message);
      const ids = (data ?? []).map((x) => x.id), by: Record<number, unknown[]> = {};
      if (ids.length) {
        const { data: ms, error: e2 } = await db.from("support_messages").select("id, report_id, at, who, body, has_shot").in("report_id", ids).order("id").limit(1000);
        if (e2) throw new Error(e2.message);
        for (const m of ms ?? []) (by[m.report_id] ??= []).push(m);
      }
      return json({ rows: (data ?? []).map((x) => ({ ...x, msgs: by[x.id] ?? [] })) });
    }
    return json({ error: "Unknown action" }, 400);
  } catch (e) {
    return json({ error: (e as Error).message }, 500);
  }
});
