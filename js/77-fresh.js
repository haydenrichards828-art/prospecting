// Always the newest version (6 Dec, Hayden: "nothing has changed" after an update was live). Loads last so it sees every file.
// The offline copy can hand over yesterday's page when the network is slow. A few seconds after opening, this checks
// the live page once; if it lists newer files, it reloads once so changes show without a hard refresh.
(function(){
  const top = t => Math.max(0, ...[...String(t).matchAll(/\?v=(\d+)/g)].map(m => +m[1]));   // newest file version listed
  const mine = top([...document.querySelectorAll('script[src],link[href]')].map(e => e.getAttribute('src') || e.getAttribute('href')).join(' '));
  if (!mine || location.hash.includes('demo')) return;
  setTimeout(async () => {
    try {
      const html = await (await fetch('index.html', { cache: 'no-store' })).text();
      const live = top(html);
      if (live && +live > +mine && sessionStorage.getItem('dp_fresh') !== String(live)){ sessionStorage.setItem('dp_fresh', String(live));
        if (!document.querySelector('textarea:focus, input:focus')) location.reload(); }
    } catch {}
  }, 4000);
})();
