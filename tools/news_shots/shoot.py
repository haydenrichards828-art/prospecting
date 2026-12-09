"""Changelog screenshots: renders the DEMO (made up people only) at 1440x900, 2x, dark.
Usage: python3 -I tools/news_shots/shoot.py PLAN.json OUTDIR [--phone] [names...]
--phone renders at 390x844, 3x (an iPhone screen) instead of 1440x900, 2x.
In plan JS, cl('Text') clicks the first visible button or link whose text starts with Text, and w(ms) waits.
Outside requests (map tiles, fonts) are served from NEWS_CACHE (default /tmp/news_cache, files named by
sha1 of the URL) and every miss is listed in OUTDIR/misses.txt, so maps can be filled in by fetching those
URLs some other way (for example from a real browser) into the cache and running again.
PLAN.json is [[name, js_to_run_in_page, clip_js_or_null], ...]. Each shot starts on a freshly loaded demo page.
Needs: pip install playwright (Chrome at /usr/bin/google-chrome or `playwright install chromium`),
and `npm i --prefix /tmp/libs leaflet@1.9.4 leaflet.heat@0.2.0 maplibre-gl@4.7.1 qrcode-generator@1.4.4`
because the page's CDN scripts are served from there. Map tiles cannot load, so maps render blank:
prefer screens without a map, or crop to the panel beside it."""
import asyncio, sys, json, os, functools, threading, http.server, hashlib, mimetypes
from playwright.async_api import async_playwright
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
LIB = '/tmp/libs/node_modules/'
MAP = {'leaflet@1.9.4/dist/': 'leaflet/dist/', 'leaflet.heat@0.2.0/dist/': 'leaflet.heat/dist/',
       'maplibre-gl@4.7.1/dist/': 'maplibre-gl/dist/', 'qrcode-generator@1.4.4/': 'qrcode-generator/'}
PORT = 8765
CACHE = os.environ.get('NEWS_CACHE', '/tmp/news_cache')
MISSES = set()
HELP = "window.w=ms=>new Promise(r=>setTimeout(r,ms));window.cl=t=>{const b=[...document.querySelectorAll('button,a,[onclick],[role=tab]')].find(e=>e.offsetParent&&(e.innerText||e.getAttribute('aria-label')||'').trim().startsWith(t));if(b)b.click();return !!b}"
HIDE = """(()=>{const el=[...document.querySelectorAll('body *')].find(e=>e.children.length<4&&/^Demo, made up people/.test(e.innerText||''));if(el)el.style.display='none';window.scrollTo(0,0)})()"""
async def route(r):
    u = r.request.url
    if u.startswith(f'http://127.0.0.1:{PORT}'): return await r.continue_()
    if 'unpkg.com/' in u:
        p = u.split('unpkg.com/')[1].split('?')[0]
        for k, v in MAP.items():
            if p.startswith(k):
                f = LIB + v + p[len(k):]
                if os.path.exists(f):
                    ct = 'text/css' if f.endswith('.css') else 'application/javascript'
                    return await r.fulfill(status=200, body=open(f, 'rb').read(), headers={'content-type': ct})
    f = os.path.join(CACHE, hashlib.sha1(u.encode()).hexdigest())
    if os.path.exists(f):
        ct = open(f + '.type').read() if os.path.exists(f + '.type') else (mimetypes.guess_type(u.split('?')[0])[0] or 'application/octet-stream')
        return await r.fulfill(status=200, body=open(f, 'rb').read(), headers={'content-type': ct, 'access-control-allow-origin': '*'})
    if not u.startswith('data:'): MISSES.add(u)
    return await r.abort()
def serve():
    h = functools.partial(http.server.SimpleHTTPRequestHandler, directory=ROOT)
    h.log_message = lambda *a: None
    try: http.server.ThreadingHTTPServer(('127.0.0.1', PORT), h).serve_forever()
    except OSError: pass  # already running
async def main(plan, out, which, phone=False):
    threading.Thread(target=serve, daemon=True).start()
    os.makedirs(out, exist_ok=True)
    exe = '/usr/bin/google-chrome' if os.path.exists('/usr/bin/google-chrome') else None
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=exe, args=['--no-sandbox'])
        vp = dict(viewport={'width': 390, 'height': 844}, device_scale_factor=3, is_mobile=True, has_touch=True) if phone else dict(viewport={'width': 1440, 'height': 900}, device_scale_factor=2)
        for name, js, clip_js in json.load(open(plan)):
            if which and name not in which: continue
            ctx = await b.new_context(color_scheme='dark', **vp)  # fresh storage per shot, so no state carries over
            await ctx.route('**/*', route); await ctx.add_init_script(HELP)
            pg = await ctx.new_page(); pg.on('pageerror', lambda e: print('ERR', str(e)[:160]))
            await pg.goto(f'http://127.0.0.1:{PORT}/index.html?shot={name}#demo'); await pg.wait_for_timeout(7000)  # fresh page per shot
            await pg.evaluate("async()=>{" + js + "}"); await pg.wait_for_timeout(2500)
            await pg.evaluate(HIDE); await pg.wait_for_timeout(300)
            clip = await pg.evaluate("()=>{" + clip_js + "}") if clip_js else None
            await pg.screenshot(path=os.path.join(out, name + '.png'), clip=clip); print(name, clip); await ctx.close()
        await b.close()
    open(os.path.join(out, 'misses.txt'), 'w').write('\n'.join(sorted(MISSES)))
    print(len(MISSES), 'outside requests missed')
if __name__ == '__main__':
    a = sys.argv[3:]; asyncio.run(main(sys.argv[1], sys.argv[2], [x for x in a if x != '--phone'], '--phone' in a))
