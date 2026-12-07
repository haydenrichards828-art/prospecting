// Do Not Call Register wash, run daily by cron.
// Checks every phone number the app could put on a list against the register using the ACMA real time
// washing service (SOAP, WashNumbers), so no number is called more than 30 days after its last check.
// Needs three Supabase secrets, set by the account holder (never typed into chat):
//   DNCR_TELEMARKETER_ID, DNCR_PASSWORD, and DNCR_WASH_USER_ID (only for a wash only sub account).
// Until they exist the function does nothing. Once every callable number has a check from the last
// 30 days, it switches on settings.require_dncr_wash so the list only ever uses checked numbers.
// Body: {} for the daily run, {"test":true} to check the login and balance only.
import { createClient } from "npm:@supabase/supabase-js@2";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const URL_ = "https://www.donotcall.gov.au/dncrtelem/rtw/washing.cfc";
const TID = Deno.env.get("DNCR_TELEMARKETER_ID") ?? "";
const WID = Deno.env.get("DNCR_WASH_USER_ID") ?? "";
const PW = Deno.env.get("DNCR_PASSWORD") ?? "";
const BATCH = 200;      // ACMA recommends up to 200 numbers a call
const DAILY_MAX = 3000; // about 10k numbers a month at most
const RECHECK_DAYS = 25; // recheck before the 30 day limit

let cronKey: string | null = null;
async function cronOk(req: Request) {
  if (!cronKey) { const { data } = await db.from("app_secrets").select("value").eq("name", "cron_key").maybeSingle(); cronKey = data?.value ?? null; }
  return !!cronKey && req.headers.get("x-cron-key") === cronKey;
}
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const unesc = (s: string) => s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&");
const digits = (s: string) => s.replace(/\D/g, "");

function envelope(op: string, extra: string) {
  return `<?xml version="1.0" encoding="utf-8"?>
<soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/" xmlns:xsd="http://www.w3.org/2001/XMLSchema"
 xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xmlns:soapenc="http://schemas.xmlsoap.org/soap/encoding/" xmlns:rtw="http://rtw.dncrtelem">
<soapenv:Body><rtw:${op} soapenv:encodingStyle="http://schemas.xmlsoap.org/soap/encoding/">
<TelemarketerId xsi:type="xsd:string">${esc(TID)}</TelemarketerId>
<WashOnlyUserId xsi:type="xsd:string">${esc(WID)}</WashOnlyUserId>
<TelemarketerPassword xsi:type="xsd:string">${esc(PW)}</TelemarketerPassword>${extra}
</rtw:${op}></soapenv:Body></soapenv:Envelope>`;
}
async function call(op: string, extra = "") {
  const r = await fetch(URL_, { method: "POST", headers: { "Content-Type": "text/xml; charset=utf-8", SOAPAction: '""' }, body: envelope(op, extra) });
  const t = await r.text();
  if (!r.ok) throw new Error(`Register returned ${r.status}: ${unesc(t).replace(/\s+/g, " ").slice(0, 200)}`);
  return unesc(t);
}
// The answer is an XML document. Read it as a sequence of our numbers and Y, N or I answers and pair them
// only if they strictly alternate (number then answer, or answer then number). Anything else is an error
// and nothing is saved, so a misread can never mark a registered number as clear.
function readResults(xml: string, sent: string[]) {
  const want = new Map(sent.map((p) => [digits(p), p]));
  const toks: { k: "n" | "r"; v: string }[] = [];
  const re = /(?<!\d)(\d{8,12})(?!\d)|(?:>|=\s*["'])\s*([YNI])\s*(?:<|["'])/g;
  for (const m of xml.replace(/\s+/g, " ").matchAll(re)) {
    if (m[1]) { if (want.has(m[1])) toks.push({ k: "n", v: want.get(m[1])! }); }
    else toks.push({ k: "r", v: m[2] });
  }
  const out = new Map<string, string>();
  if (toks.length !== sent.length * 2) return out;
  const first = toks[0]?.k;
  for (let i = 0; i < toks.length; i += 2) {
    const a = toks[i], b = toks[i + 1];
    if (a.k !== first || b.k === first) return new Map();
    const [num, res] = a.k === "n" ? [a.v, b.v] : [b.v, a.v];
    if (out.has(num)) return new Map();
    out.set(num, res);
  }
  return out;
}
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

Deno.serve(async (req) => {
  if (!(await cronOk(req))) return new Response("Forbidden", { status: 403 });
  const body = await req.json().catch(() => ({}));
  // HAY-40: a skipped run is logged, so it is visible that no number has been checked (it used to stop without a trace)
  if (!TID || !PW) {
    await db.from("run_log").insert({ job: "dncr_wash", ok: false, detail: "Skipped: the Do Not Call Register account details are not set in Supabase secrets, so no numbers were checked" });
    return new Response(JSON.stringify({ ok: true, skipped: "Do Not Call Register account details not set yet" }), { headers: { "Content-Type": "application/json" } });
  }
  try {
    if (body.test) {
      const xml = await call("GetAccountBalance");
      await db.from("run_log").insert({ job: "dncr_wash", ok: true, detail: `Login works. Balance reply: ${xml.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().slice(0, 160)}` });
      return new Response(JSON.stringify({ ok: true, reply: xml.slice(0, 2000) }), { headers: { "Content-Type": "application/json" } });
    }
    const { data: due, error } = await db.rpc("dncr_due", { p_days: RECHECK_DAYS, p_limit: DAILY_MAX });
    if (error) throw new Error(error.message);
    const phones: string[] = (due ?? []).map((x: { phone: string }) => x.phone);
    let reg = 0, clear = 0, bad = 0, missing = 0, sample = "";
    for (let i = 0; i < phones.length; i += BATCH) {
      const batch = phones.slice(i, i + BATCH);
      const ref = String(Date.now()).slice(-12) + String(i / BATCH).padStart(3, "0");
      const items = batch.map((p) => `<item xsi:type="xsd:string">${esc(p)}</item>`).join("");
      const xml = await call("WashNumbers", `
<ClientReferenceId xsi:type="xsd:string">${ref}</ClientReferenceId>
<NumbersToWash xsi:type="soapenc:Array" soapenc:arrayType="xsd:anyType[${batch.length}]">${items}</NumbersToWash>`);
      if (!sample) sample = xml.replace(/\s+/g, " ").slice(0, 600);
      const res = readResults(xml, batch);
      if (!res.size) throw new Error(`Could not read the register's answer. Start of reply: ${sample}`);
      // invalid numbers are stored as blocked too, so they are never called and not rechecked every day
      const rows = [...res.entries()].map(([phone, v]) => ({ phone, registered: v !== "N", washed_at: new Date().toISOString() }));
      for (const [, v] of res) v === "Y" ? reg++ : v === "N" ? clear++ : bad++;
      missing += batch.length - res.size;
      if (rows.length) { const { error: e2 } = await db.from("dncr").upsert(rows, { onConflict: "phone" }); if (e2) throw new Error(e2.message); }
      await sleep(400);
    }
    const { data: left } = await db.rpc("dncr_due", { p_days: 30, p_limit: 1 });
    let switched = "";
    if (phones.length && !(left ?? []).length) {
      const { data: s } = await db.from("settings").select("require_dncr_wash").eq("id", 1).single();
      if (!s?.require_dncr_wash) { await db.from("settings").update({ require_dncr_wash: true }).eq("id", 1); switched = " Every number is now checked, so lists only use checked numbers from here."; }
    }
    const detail = phones.length ? `${phones.length} numbers checked: ${clear} clear, ${reg} on the register${bad ? `, ${bad} invalid (blocked)` : ""}${missing ? `, ${missing} unread` : ""}.${switched}` : "Nothing due for a check.";
    await db.from("run_log").insert({ job: "dncr_wash", ok: true, detail });
    return new Response(JSON.stringify({ ok: true, detail }), { headers: { "Content-Type": "application/json" } });
  } catch (e) {
    await db.from("run_log").insert({ job: "dncr_wash", ok: false, detail: (e as Error).message.slice(0, 500) });
    return new Response(JSON.stringify({ ok: false, error: (e as Error).message }), { status: 500, headers: { "Content-Type": "application/json" } });
  }
});
