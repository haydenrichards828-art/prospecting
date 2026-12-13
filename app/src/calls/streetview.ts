// Street View (js/04 svGet): a photo of the front of the house from Google, through our server so the key stays
// private. Off for the rest of the visit if the server says it's switched off or out of quota.
import { API, isDemo } from '../live';
const SV = API.replace(/\/api$/, '/streetview'), cache: Record<string, Promise<{ url: string; date: string } | null>> = {};
let off = false;
export function svGet(pid: number, size: 'big' | 'small' = 'big') { const k = pid + ':' + size; if (k in cache) return cache[k]; if (off || isDemo()) return Promise.resolve(null);
  cache[k] = (async () => { try { const r = await fetch(`${SV}?pid=${pid}&size=${size}&v=3`, { headers: { 'x-session': localStorage.getItem('dp_token') || '' } });
    if (r.status === 503 || r.status === 429) { off = true; return null; } if (r.status === 401) { delete cache[k]; return null; } if (!r.ok) return null;
    const url = URL.createObjectURL(await r.blob()), im = new Image(); im.src = url; await im.decode().catch(() => {}); return { url, date: r.headers.get('X-Pano-Date') || '' }; }
    catch { delete cache[k]; return null; } })();
  return cache[k]; }
const MONS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const svDate = (d: string) => d.replace(/^(\d{4})-(\d{2})$/, (_, y, mo) => MONS[+mo - 1] + ' ' + y);
