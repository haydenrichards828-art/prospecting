// Reads a Google Sheet shared as "anyone with the link" and turns its lead tabs into rows for the leads table.
export function sheetId(url: string) {
  const m = String(url).match(/\/spreadsheets\/d\/([a-zA-Z0-9_-]{20,})/);
  return m ? m[1] : null;
}

export function parseCSV(text: string): string[][] {
  const rows: string[][] = []; let row: string[] = [], cell = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; continue; }
    if (c === '"') q = true; else if (c === ",") { row.push(cell); cell = ""; }
    else if (c === "\n") { row.push(cell); rows.push(row); row = []; cell = ""; }
    else if (c !== "\r") cell += c;
  }
  if (cell !== "" || row.length) { row.push(cell); rows.push(row); }
  return rows;
}

const MON: Record<string, number> = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };
// "12-Nov-26", "12/11/2026", "2026-11-12" -> "2026-11-12"
export function sheetDate(v: string): string | null {
  const s = String(v ?? "").trim(); if (!s) return null;
  let m = s.match(/^(\d{1,2})[-\s/]([A-Za-z]{3})[A-Za-z]*[-\s/](\d{2,4})$/);
  if (m) { const y = +m[3] < 100 ? 2000 + +m[3] : +m[3], mo = MON[m[2].toLowerCase()]; if (mo) return `${y}-${String(mo).padStart(2, "0")}-${m[1].padStart(2, "0")}`; }
  m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})$/);
  if (m) { const y = +m[3] < 100 ? 2000 + +m[3] : +m[3]; return `${y}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`; }
  m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  return m ? `${m[1]}-${m[2]}-${m[3]}` : null;
}

const pick = (h: string[], r: string[], ...names: string[]) => {
  for (const n of names) { const i = h.findIndex((x) => x.trim().toLowerCase() === n.toLowerCase()); if (i >= 0 && (r[i] ?? "").trim()) return r[i].trim(); }
  return null;
};

export type LeadRow = { name: string | null; phone: string | null; address: string | null; suburb: string | null; last_contact: string | null; note: string | null;
  rp_link: string | null; motivation: string | null; follow_up: string | null; timeframe: string | null; temperature: string | null; next_action: string | null;
  status: string; source: string | null; lead_type: string };

export async function readLeadSheet(url: string, tabs = ["Master Leads", "Appraisal", "Listed"]): Promise<LeadRow[]> {
  const id = sheetId(url); if (!id) throw new Error("That doesn't look like a Google Sheets link");
  const out: LeadRow[] = []; const seen = new Set<string>(); let readAny = false;
  for (const tab of tabs) {
    const r = await fetch(`https://docs.google.com/spreadsheets/d/${id}/gviz/tq?tqx=out:csv&sheet=${encodeURIComponent(tab)}`, { signal: AbortSignal.timeout(30_000) });
    if (!r.ok) continue;
    const text = await r.text();
    if (/<html/i.test(text.slice(0, 200))) throw new Error("The sheet isn't shared. Set it to 'Anyone with the link can view'.");
    const rows = parseCSV(text); if (!rows.length) continue;
    const h = rows[0]; if (!h.some((x) => /name/i.test(x))) continue; // a missing tab comes back as the first sheet; skip unless it has a name column
    readAny = true;
    for (const r2 of rows.slice(1)) {
      let name = pick(h, r2, "Name", "Lead Name"); const phone = pick(h, r2, "Phone"); let address = pick(h, r2, "Property Address", "Address");
      if (!name && !phone && !address) continue;
      if (name && name.toLowerCase() === "unknown") name = null;
      if (address && /^n\/?a$/i.test(address)) address = null;
      const key = `${name}|${phone}|${address}`; if (seen.has(key)) continue; seen.add(key);
      const rp = pick(h, r2, "RP Data Link");
      const note = pick(h, r2, "Conversation / Notes", "Notes");
      out.push({ name, phone, address, suburb: pick(h, r2, "Suburb"), last_contact: sheetDate(pick(h, r2, "Last Contact") ?? ""), note,
        rp_link: rp && /^https?:/.test(rp) ? rp : null, motivation: pick(h, r2, "Motivation / Situation") ?? (rp && !/^https?:/.test(rp) ? rp : null),
        follow_up: sheetDate(pick(h, r2, "Follow Up", "Next Follow Up", "Next Follow-Up") ?? ""), timeframe: pick(h, r2, "Timeframe"), temperature: pick(h, r2, "Temperature"),
        next_action: pick(h, r2, "Next Action"), status: pick(h, r2, "Status") ?? "Lead", source: pick(h, r2, "Lead Source") ?? (note === "Card Drop" ? "Letterbox Drop" : null),
        lead_type: tab === "Appraisal" && name ? "Past Appraisal" : "Potential Vendor" });
    }
  }
  if (!readAny) throw new Error("Couldn't find a tab with a Name column in that sheet");
  return out;
}
