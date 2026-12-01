// One way to write dates and times everywhere (1 Dec): "Tue 3 Dec" with no comma after the day, and "2pm" or "2:30pm"
// with no space and no ":00". The browser's Australian format gives "Tue, 3 Dec" and "2:00 pm", and different screens
// tidied that up differently, so the same date looked different from screen to screen.
(function(){
  const fix = s => typeof s !== 'string' ? s : s
    .replace(/\b(Mon|Tue|Wed|Thu|Fri|Sat|Sun|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday),\s/g, '$1 ')
    .replace(/\b(\d{1,2}):00\s?([ap]m)\b/gi, (m, h, a) => h + a.toLowerCase())
    .replace(/\b(\d{1,2}:\d\d)\s([ap]m)\b/gi, (m, t, a) => t + a.toLowerCase());
  for (const k of ['toLocaleDateString', 'toLocaleString', 'toLocaleTimeString']){
    const o = Date.prototype[k];
    Date.prototype[k] = function(loc, opt){ const r = o.call(this, loc, opt); return loc === undefined || /^en-AU/i.test(String(loc)) ? fix(r) : r; };
  }
})();
