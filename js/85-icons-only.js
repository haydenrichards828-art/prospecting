// Icons instead of words on buttons (HAY-92, Hayden: "replace with just a symbol, reduce the words used in buttons").
// Skip, More, Add, Google Maps, Text, Hand over, Photo or file, Dropped and Scheduled texts are now drawn as icons
// where they are built (each keeps an aria-label and a title, so hovering still names it). This file does the two that
// come from older code: the card drop Map / List switch, and + Tag on a lead (a tag icon).
// Call results keep their words: five similar buttons in the call loop, where a wrong tap costs a call.
(function(){
  P2.map92 = 'M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15M15 6v15';
  P2.list92 = 'M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01';
  const icons = () => document.querySelectorAll('.seg').forEach(g => {
    const bs = [...g.querySelectorAll(':scope > button')];
    if (bs.length !== 2 || bs[0].textContent.trim() !== 'Map' || bs[1].textContent.trim() !== 'List') return;
    g.classList.add('seg92');
    bs.forEach((b, i) => { const w = i ? 'List' : 'Map'; b.innerHTML = ic2(i ? 'list92' : 'map92', 20) + `<span class="w92">${w}</span>`; b.setAttribute('aria-label', w); b.title = w; }); });
  window.drawDrops = (function(o){ return function(...a){ const r = o.apply(this, a); try { icons(); } catch (e){ console.error(e); } return r; }; })(window.drawDrops);
})();
