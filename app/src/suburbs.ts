// The suburbs we work, with the middle of each (the average of its homes in the database, 29 Dec 2026), for "Surrounding areas" on
// a buyer: the ones whose middle is within 2.5 km, or the nearest two where the suburbs are spread out. Distance, not borders.
const M: Record<string, [number, number]> = {
  'Minnamurra': [-34.6262, 150.8537], 'Dunmore': [-34.5931, 150.8465], 'Yellow Rock Ridge': [-34.5926, 150.7493], 'Shell Cove': [-34.5917, 150.8601], 'Albion Park': [-34.5827, 150.7759],
  'Flinders': [-34.5807, 150.8463], 'Tullimbar': [-34.5786, 150.7556], 'Shellharbour': [-34.5776, 150.8629], 'Blackbutt': [-34.5706, 150.8339], 'Albion Park Rail': [-34.5661, 150.8003],
  'Shellharbour City Centre': [-34.5655, 150.8340], 'Calderwood': [-34.5645, 150.7473], 'Barrack Heights': [-34.5634, 150.8543], 'Barrack Point': [-34.5627, 150.8693], 'Oak Flats': [-34.5619, 150.8212],
  'Warilla': [-34.5516, 150.8580], 'Mount Warrigal': [-34.5500, 150.8428], 'Lake Illawarra': [-34.5432, 150.8602], 'Haywards Bay': [-34.5417, 150.7902], 'Yallah': [-34.5413, 150.7797],
  'Marshall Mount': [-34.5401, 150.7397], 'Windang': [-34.5288, 150.8703], 'Avondale': [-34.5117, 150.7769], 'Koonawarra': [-34.5050, 150.8065], 'Dapto': [-34.5028, 150.7942],
  'Primbee': [-34.5027, 150.8795], 'Huntley': [-34.5016, 150.7486], 'Kanahooka': [-34.4954, 150.8174], 'Horsley': [-34.4891, 150.7720], 'Warrawong': [-34.4860, 150.8809],
  'Port Kembla': [-34.4855, 150.9009], 'Lake Heights': [-34.4837, 150.8676], 'Brownsville': [-34.4832, 150.8061], 'Berkeley': [-34.4765, 150.8480], 'Wongawilli': [-34.4755, 150.7636],
  'Stream Hill': [-34.4734, 150.7818], 'Cringila': [-34.4716, 150.8718], 'Kembla Grange': [-34.4692, 150.8141], 'Farmborough Heights': [-34.4573, 150.8201], 'Unanderra': [-34.4554, 150.8403],
  'Cordeaux Heights': [-34.4445, 150.8308], 'Mount Saint Thomas': [-34.4411, 150.8719], 'Coniston': [-34.4371, 150.8816], 'Figtree': [-34.4332, 150.8523], 'Mount Kembla': [-34.4318, 150.8215],
  'Mangerton': [-34.4313, 150.8730], 'Wollongong': [-34.4242, 150.8932], 'West Wollongong': [-34.4237, 150.8682], 'Mount Keira': [-34.4151, 150.8581], 'Gwynneville': [-34.4140, 150.8827],
  'Keiraville': [-34.4132, 150.8713], 'North Wollongong': [-34.4116, 150.8954], 'Mount Ousley': [-34.4007, 150.8820], 'Mount Pleasant': [-34.3959, 150.8694], 'Fairy Meadow': [-34.3936, 150.8933],
  'Balgownie': [-34.3879, 150.8766], 'Towradgi': [-34.3843, 150.9041], 'Fernhill': [-34.3838, 150.8889], 'Tarrawanna': [-34.3787, 150.8882], 'East Corrimal': [-34.3762, 150.9116],
  'Corrimal': [-34.3703, 150.8975], 'Bellambi': [-34.3678, 150.9139], 'Russell Vale': [-34.3584, 150.9023], 'Woonona': [-34.3468, 150.9077], 'Bulli': [-34.3325, 150.9147],
  'Thirroul': [-34.3162, 150.9188], 'Austinmer': [-34.3057, 150.9313], 'Coledale': [-34.2900, 150.9439], 'Bargo': [-34.2879, 150.5814], 'Wombarra': [-34.2774, 150.9527],
  'Scarborough': [-34.2705, 150.9593], 'Clifton': [-34.2602, 150.9687], 'Wilton': [-34.2456, 150.7116], 'Coalcliff': [-34.2448, 150.9764], 'Stanwell Park': [-34.2281, 150.9865],
  'Stanwell Tops': [-34.2197, 150.9782], 'Otford': [-34.2127, 151.0017], 'Helensburgh': [-34.1905, 150.9833],
};
export const SUBURBS = Object.keys(M).sort((a, b) => a.localeCompare(b));
const low = new Map(SUBURBS.map(s => [s.toLowerCase(), s])), ALSO: Record<string, string> = { 'corrimal east': 'East Corrimal', 'mt ousley': 'Mount Ousley', 'mt keira': 'Mount Keira', 'mt pleasant': 'Mount Pleasant', 'mt kembla': 'Mount Kembla', 'mt saint thomas': 'Mount Saint Thomas', 'mount st thomas': 'Mount Saint Thomas', 'mt st thomas': 'Mount Saint Thomas', 'mt warrigal': 'Mount Warrigal' };
// the proper name of what was typed or saved; older ones hold two in one ("North Wollongong, Fairy Meadow")
export const subName = (s: string) => { const k = s.trim().replace(/\s+/g, ' ').toLowerCase(); return low.get(k) || ALSO[k] || k.replace(/\b\w/g, c => c.toUpperCase()); };
export const subList = (a?: string[]) => [...new Set((a || []).flatMap(x => String(x).split(/\s*[,;/]\s*/)).filter(x => x.trim()).map(subName))];
const km = (a: [number, number], b: [number, number]) => Math.hypot((a[0] - b[0]) * 111.32, (a[1] - b[1]) * 111.32 * Math.cos(a[0] * Math.PI / 180));
export function around(s: string): string[] { const at = M[subName(s)]; if (!at) return []; const all = SUBURBS.filter(x => x !== subName(s)).map(x => [x, km(at, M[x])] as const).sort((a, b) => a[1] - b[1]), near = all.filter(x => x[1] <= 2.5);
  return (near.length >= 2 ? near : all.slice(0, 2).filter(x => x[1] <= 6)).map(x => x[0]); }
// where a home sits for someone: 0 in a suburb they named (or they named none), 1 beside one and they take those, 2 elsewhere
export function whereFor(b: { suburbs?: string[]; near?: boolean }, suburb: unknown): 0 | 1 | 2 { const own = subList(b.suburbs), s = subName(String(suburb || '')); return !own.length || own.includes(s) ? 0 : b.near && own.some(o => around(o).includes(s)) ? 1 : 2; }
