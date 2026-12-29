// Linear webhook relay.
// Issue ready (Todo, an Area label, no assignee, no delegate, not an Idea) -> start the lane job for that issue.
// New comment by Hayden (does not START with the robot emoji) -> start a follow-up job that reads it and acts (approve, answer or fix).
// Two apps (8 Dec): HAY-n issues go to the Prospect repo (lanes screens, database, server);
// FT-n issues go to the ForceTrack repo (lanes app and guarded).
// 8 Dec (later): ForceTrack "Back end" goes to the App lane. Only "Data" (the database, payments) stays Guarded,
// because Hayden: a revert undoes everything else, so it ships through the fast lane.
// 9 Dec: reports sent from the app's Support tab (support_reports.linear_id = the HAY issue).
//   A comment by Hayden that starts with "Reply:" is copied into the app as his reply to that person, and starts no agent.
//   29 Dec: each reply is its own message in the app's conversation (support_messages), and so is each change of status.
//   The issue's status is mirrored into the app: In Progress or In Review = Seen, Done = Fixed, Canceled or Duplicate = Closed.
// Two Linear webhooks sign deliveries: "Prospect agents" (Hayden team) with LINEAR_WEBHOOK_SECRET and
// "ForceTrack agents" (ForceTrack team) with LINEAR_WEBHOOK_SECRET_FT. A FT issue is only accepted with the FT secret.
// Secrets (set by Hayden in Supabase, never in code): LINEAR_WEBHOOK_SECRET, LINEAR_WEBHOOK_SECRET_FT, GITHUB_DISPATCH_TOKEN
import { createClient } from "npm:@supabase/supabase-js@2";
const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const APPS: Record<string, { repo: string; secret: string; lanes: Record<string, string> }> = {
  HAY: { repo: "haydenrichards828-art/prospecting", secret: "LINEAR_WEBHOOK_SECRET", lanes: { "User interface": "screens", "User experience": "screens", "Algorithm": "database", "Data": "database", "Back end": "server" } },
  FT: { repo: "haydenrichards828-art/forgedfitnesspt", secret: "LINEAR_WEBHOOK_SECRET_FT", lanes: { "User interface": "app", "User experience": "app", "Algorithm": "app", "Back end": "app", "Data": "guarded" } },
};
const appOf = (id: string) => { const m = /^([A-Z]+)-\d+$/.exec(id || ""); return m && APPS[m[1]] ? APPS[m[1]] : null; };
const seen = new Map<string, number>();
async function hmacHex(secret: string, body: string) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(body));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
// HAY-32: secrets are compared in constant time, so response timing gives nothing away
function same(a: string, b: string) {
  const x = new TextEncoder().encode(a), y = new TextEncoder().encode(b);
  let d = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i++) d |= (x[i] ?? 0) ^ (y[i] ?? 0);
  return d === 0;
}
const log = (ok: boolean, detail: string) => db.from("run_log").insert({ job: "linear_hook", ok, detail: detail.slice(0, 500) });

async function dispatch(kind: string, issue: string, key: string) {
  const app = appOf(issue); if (!app) return new Response("ignored");
  if (Date.now() - (seen.get(key) ?? 0) < 10 * 60e3) return new Response("already started");
  const token = Deno.env.get("GITHUB_DISPATCH_TOKEN");
  if (!token) { await log(false, `${issue}: GITHUB_DISPATCH_TOKEN missing`); return new Response("not set up"); }
  seen.set(key, Date.now());
  const r = await fetch(`https://api.github.com/repos/${app.repo}/dispatches`, { method: "POST",
    headers: { Authorization: `Bearer ${token}`, Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28", "User-Agent": "prospect-linear-hook" },
    body: JSON.stringify({ event_type: `lane-${kind}`, client_payload: { issue } }) });
  await log(r.ok, `${issue} -> ${kind}: ${r.status} ${r.ok ? "" : (await r.text()).slice(0, 200)}`);
  if (!r.ok) seen.delete(key);
  return new Response(r.ok ? "started" : "start failed", { status: r.ok ? 200 : 502 });
}

// 9 Dec: app reports. Only HAY issues have them.
const STATUS: Record<string, string> = { "In Progress": "seen", "In Review": "seen", "Done": "fixed", "Canceled": "closed", "Duplicate": "closed" };
async function syncReport(issue: string, state: string) {
  const status = STATUS[state]; if (!status || !issue.startsWith("HAY-")) return;
  const { data } = await db.from("support_reports").select("id, status").eq("linear_id", issue).limit(1);
  const r = data?.[0]; if (!r || r.status === status) return;
  await db.from("support_reports").update({ status }).eq("id", r.id);
  await db.from("support_messages").insert({ report_id: r.id, who: "status", body: status });
  await log(true, `${issue}: app report ${r.id} now ${status}`);
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return new Response("ok");
  const body = await req.text();
  const sig = req.headers.get("linear-signature") ?? "";
  // which webhook signed it decides which app it may start
  let signedBy = "";
  for (const [k, a] of Object.entries(APPS)) { const s = Deno.env.get(a.secret); if (s && same(await hmacHex(s, body), sig)) { signedBy = k; break; } }
  if (!signedBy) { await log(false, "bad signature"); return new Response("bad signature", { status: 401 }); }
  let p: any; try { p = JSON.parse(body); } catch { return new Response("bad json", { status: 400 }); }
  // HAY-32: a copied old delivery cannot be replayed (Linear signs webhookTimestamp inside the body)
  if (typeof p.webhookTimestamp === "number" && Math.abs(Date.now() - p.webhookTimestamp) > 5 * 60e3) { await log(false, "stale delivery"); return new Response("stale", { status: 401 }); }
  const d = p.data;
  if (!d) return new Response("ignored");
  const mine = (id: string) => { const a = appOf(id); return a && a === APPS[signedBy] ? a : null; };

  if (p.type === "Comment" && p.action === "create") {
    const text: string = (d.body ?? "").trim();
    const issue: string = d.issue?.identifier ?? "";
    // agent comments START with the robot emoji; Hayden's comments may mention it anywhere else
    if (text.startsWith("\u{1F916}") || d.botActor || !mine(issue)) return new Response("ignored");
    if (/lane started$/i.test(text)) return new Response("ignored");
    // 9 Dec: "Reply: …" on an app report goes to the person in the app, and starts no agent
    const m = /^reply\s*:\s*([\s\S]+)$/i.exec(text);
    if (m && issue.startsWith("HAY-")) {
      const { data } = await db.from("support_reports").select("id").eq("linear_id", issue).limit(1);
      const r = data?.[0];
      if (r) {
        await db.from("support_reports").update({ reply: m[1].trim().slice(0, 2000), replied_at: new Date().toISOString() }).eq("id", r.id);
        await db.from("support_messages").insert({ report_id: r.id, who: "team", body: m[1].trim().slice(0, 4000) });
        await log(true, `${issue}: reply sent to app report ${r.id}`);
        return new Response("replied");
      }
      await log(false, `${issue}: Reply comment but no app report has this issue`);
      return new Response("no report");
    }
    return dispatch("followup", issue, `c:${d.id}`);
  }

  if (p.type !== "Issue") return new Response("ignored");
  const app = mine(d.identifier ?? "");
  if (!app) return new Response("ignored");
  try { await syncReport(d.identifier ?? "", d.state?.name ?? ""); } catch (e) { await log(false, `${d.identifier}: report sync ${(e as Error).message}`); }
  const labels: string[] = (d.labels ?? []).map((l: any) => l.name);
  const lane = labels.map((l) => app.lanes[l]).find(Boolean);
  const ready = (d.state?.name ?? "") === "Todo" && !d.assigneeId && !d.delegateId && !labels.includes("Idea") && !!lane;
  if (!ready) return new Response("not ready");
  // keyed by issue AND lane, so a hand over to another lane starts straight away
  return dispatch(lane!, d.identifier, `i:${d.id}:${lane}`);
});
