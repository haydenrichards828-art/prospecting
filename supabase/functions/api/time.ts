export const TZ = "Australia/Sydney";

export function sydParts(d: Date) {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-AU", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23", weekday: "short" }).formatToParts(d).map((x) => [x.type, x.value]));
  return { y: +p.year, m: +p.month, d: +p.day, h: +p.hour, mi: +p.minute, wd: p.weekday as string };
}
export function fromSydney(y: number, m: number, d: number, h: number, mi: number) {
  let t = Date.UTC(y, m - 1, d, h, mi);
  for (let i = 0; i < 2; i++) { const p = sydParts(new Date(t)); t += Date.UTC(y, m - 1, d, h, mi) - Date.UTC(p.y, p.m - 1, p.d, p.h, p.mi); }
  return new Date(t);
}
export function addDays(dt: Date, n: number) { const p = sydParts(dt); return fromSydney(p.y, p.m, p.d + n, p.h, p.mi); }
export function quietAdjust(dt: Date, start: string, end: string, holidays: Set<string> = new Set()) {
  const [sh, sm] = start.split(":").map(Number), [eh, em] = end.split(":").map(Number);
  for (let i = 0; i < 8; i++) {
    const p = sydParts(dt), mins = p.h * 60 + p.mi;
    const key = `${p.y}-${String(p.m).padStart(2, "0")}-${String(p.d).padStart(2, "0")}`;
    if (p.wd === "Sun" || holidays.has(key)) { dt = fromSydney(p.y, p.m, p.d + 1, sh, sm); continue; }
    if (mins < sh * 60 + sm) return fromSydney(p.y, p.m, p.d, sh, sm);
    if (mins >= eh * 60 + em) { dt = fromSydney(p.y, p.m, p.d + 1, sh, sm); continue; }
    return dt;
  }
  return dt;
}
export function sendTime(choice: string, custom?: string) {
  const now = new Date(), p = sydParts(now);
  switch (choice) {
    case "1h": return new Date(now.getTime() + 3600e3);
    case "tomorrow_8am": return fromSydney(p.y, p.m, p.d + 1, 8, 0);
    case "24h": return new Date(now.getTime() + 86400e3);
    case "1w": return addDays(now, 7);
    case "custom": return custom ? new Date(custom) : now;
    default: return now;
  }
}

// NSW public holidays from the free Nager.Date API; falls back to none if unreachable.
// Remembered for 12 hours so the call list doesn't wait on the holiday website every time it opens.
// HAY-40: both years are asked for at once (was one after the other), callers arriving together share one fetch,
// and when the website is down that is remembered for 10 minutes instead of every tap waiting up to 6 seconds.
let holCache: { at: number; ttl: number; v: Set<string> } | null = null;
let holLoading: Promise<Set<string>> | null = null;
export function nswHolidays(): Promise<Set<string>> {
  if (holCache && Date.now() - holCache.at < holCache.ttl) return Promise.resolve(holCache.v);
  if (!holLoading) holLoading = fetchHolidays().then((v) => {
    holCache = v.size ? { at: Date.now(), ttl: 12 * 3600_000, v } : { at: Date.now(), ttl: 10 * 60_000, v: holCache?.v ?? v };
    holLoading = null; return holCache.v;
  });
  return holLoading;
}
async function fetchHolidays(): Promise<Set<string>> {
  const out = new Set<string>();
  const y = new Date().getUTCFullYear();
  await Promise.all([y, y + 1].map(async (yr) => {
    try {
      const r = await fetch(`https://date.nager.at/api/v3/PublicHolidays/${yr}/AU`, { signal: AbortSignal.timeout(3000) });
      if (!r.ok) return;
      for (const h of await r.json() as { date: string; global: boolean; counties: string[] | null; types: string[] }[]) {
        if ((h.global || (h.counties ?? []).includes("AU-NSW")) && (h.types ?? ["Public"]).includes("Public")) out.add(h.date);
      }
    } catch { /* ignore */ }
  }));
  return out;
}
