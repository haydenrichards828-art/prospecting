// Prospect kit (11 Dec 2026): the icon and colour dictionaries and the stage icon, shared by every screen. See kit.html.
// One meaning, one icon; one meaning, one colour. Use these instead of picking an icon or colour by eye.
(function(){
// What each icon means. The names are the app's own line drawings (P2 in js/01-base.js). Never use one for anything else.
const ICON = {
  call:'phone', no_answer:'na', not_selling:'x', call_back:'clock', lead:'lead', appraisal:'appr', skip:'skip',
  text:'msg', email:'at', card_drop:'mail', follow_up:'cal', note:'tag', value:'trend', address:'pin', home:'house',
  bed:'bed', bath:'bath', car:'car', land:'land', person:'user', team:'users', handover:'swap', search:'search',
  add:'plus', more:'more', open:'chev', back:'back', done:'check', problem:'warn', do_not_call:'ban', report:'flag',
  stats:'chart', settings:'gear', favourite:'star', hot:'fire', send:'send', view:'eye' };
// What each colour means. Results and stages are fixed (organisation standard); everything else is grey.
const COLOUR = {
  main:'#2563eb', selected:'#2563eb', overdue:'#ef4444', today:'#60a5fa', done:'#22c55e', waiting:'#f59e0b', danger:'#ef4444',
  no_answer:'#7C3AED', not_selling:'#c0354a', call_back:'#b45309', lead:'#2563eb', appraisal:'#15803d' };
const STAGE = { 'Lead':['#60a5fa',0], 'Appraisal Booked':['#f59e0b',.25], 'Appraisal':['#a78bfa',.5], 'Listed':['#22c55e',.75], 'Sold':['#14b8a6',1],
  'Not Ready':['#64748b','dash'], 'Listed Elsewhere':['#94a3b8','out'], 'Purchased':['#38bdf8','dot'], 'Do Not Contact':['#ef4444','ban'] };
const NAME = { 'Appraisal Booked':'Appraisal booked', 'Appraisal':'Appraisal done', 'Not Ready':'Not ready', 'Listed Elsewhere':'Listed elsewhere', 'Do Not Contact':'Do not contact' };
// A ring that fills as the deal moves: empty Lead, quarter Appraisal booked, half Appraisal done, three quarters Listed, full with a tick Sold.
function kStage(stage, size = 16){ const [c, p] = STAGE[stage] || STAGE.Lead; const s = (b) => `<svg class="k-st" width="${size}" height="${size}" viewBox="0 0 16 16" fill="none" stroke="${c}" stroke-width="1.6" stroke-linecap="round" role="img" aria-label="${NAME[stage] || stage}">${b}</svg>`;
  const ring = '<circle cx="8" cy="8" r="6.2"/>';
  if (p === 'dash') return s('<circle cx="8" cy="8" r="6.2" stroke-dasharray="2.4 2.2"/>');
  if (p === 'ban') return s(ring + '<path d="M3.8 3.8l8.4 8.4"/>');
  if (p === 'out') return s(ring + '<path d="M6.5 9.5L10.5 5.5M7.5 5.5h3v3"/>');
  if (p === 'dot') return s(ring + `<circle cx="8" cy="8" r="2.4" fill="${c}" stroke="none"/>`);
  if (p === 1) return s(`<circle cx="8" cy="8" r="7" fill="${c}" stroke="none"/><path d="M5.2 8.2l1.9 1.9 3.7-4" stroke="#0a0c0f" stroke-width="1.8"/>`);
  if (!p) return s(ring);
  const a = p * 2 * Math.PI, x = 8 + 3.6 * Math.sin(a), y = 8 - 3.6 * Math.cos(a);
  return s(ring + `<path d="M8 8V4.4A3.6 3.6 0 ${p > .5 ? 1 : 0} 1 ${x.toFixed(2)} ${y.toFixed(2)}z" fill="${c}" stroke="none"/>`); }
const kStageTag = (stage) => `<span class="k-stage">${kStage(stage)}${NAME[stage] || stage}</span>`;
window.KIT = { ICON, COLOUR, STAGE, NAME }; window.kStage = kStage; window.kStageTag = kStageTag;
})();
