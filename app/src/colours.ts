// Colours Hayden can change himself (11 Dec): the six result tints and the main blue. Defaults match the live app (WN);
// changes are kept on this device and shared with the old version, and Copy gives the codes to make them everyone's.
export const COLOURS = [
  ['tna', 'No answer, No decision', '#530088'], ['tns', 'Not selling, Lost', '#8d1c13'], ['tcb', 'Call back', '#8d4300'],
  ['tld', 'Lead', '#1a2f90'], ['tap', 'Appraisal, Listed, Sold', '#1e5724'], ['tgr', 'Other agency, Withdrawn', '#3e3630'], ['accent', 'Main blue', '#2563eb'],
] as const;
export const KEY = 'p_colours';
export function saved(): Record<string, string> { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { return {}; } }
export function applyColours(over = saved()) {
  const r = document.documentElement.style;
  for (const [k, , d] of COLOURS) { const v = over[k] || d; r.setProperty(k === 'accent' ? '--p-accent' : '--' + k, v); }
}
export function setColour(k: string, v: string) { const o = saved(); o[k] = v; try { localStorage.setItem(KEY, JSON.stringify(o)); } catch {} applyColours(o); }
export function resetColours() { try { localStorage.removeItem(KEY); } catch {} applyColours({}); }
