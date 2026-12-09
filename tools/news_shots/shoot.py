"""Changelog screenshots: renders the DEMO (made up people only) at 1440x900, 2x, dark.
Usage: python3 -I tools/news_shots/shoot.py PLAN.json OUTDIR [names...]
PLAN.json is [[name, js_to_run_in_page, clip_js_or_null], ...]. Steps run in order on one page,
so a modal left open by one step shows in the next: reload with a separate run if needed.
Needs: pip install playwright (Chrome at /usr/bin/google-chrome or `playwright install chromium`),
and `npm i --prefix /tmp/libs leaflet@1.9.4 leaflet.heat@0.2.0 maplibre-gl@4.7.1 qrcode-generator@1.4.4`
because the page's CDN scripts are served from there. Map tiles cannot load, so maps render blank:
prefer screens without a map, or crop to the panel beside it."""
import asyncio, sys, json, os, functools, threading, http.server
from playwright.async_api import async_playwright
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
LIB = '/tmp/libs/node_modules/'
MAP = {'leaflet@1.9.4/dist/': 'leaflet/dist/', 'leaflet.heat@0.2.0/dist/': 'leaflet.heat/dist/',
       'maplibre-gl@4.7.1/dist/': 'maplibre-gl/dist/', 'qrcode-generator@1.4.4/': 'qrcode-generator/'}
PORT = 8765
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
    return await r.abort()
def serve():
    h = functools.partial(http.server.SimpleHTTPRequestHandler, directory=ROOT)
    h.log_message = lambda *a: None
    try: http.server.ThreadingHTTPServer(('127.0.0.1', PORT), h).serve_forever()
    except OSError: pass  # already running
async def main(plan, out, which):
    threading.Thread(target=serve, daemon=True).start()
    os.makedirs(out, exist_ok=True)
    exe = '/usr/bin/google-chrome' if os.path.exists('/usr/bin/google-chrome') else None
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=exe, args=['--no-sandbox'])
        ctx = await b.new_context(viewport={'width': 1440, 'height': 900}, device_scale_factor=2, color_scheme='dark')
        await ctx.route('**/*', route)
        pg = await ctx.new_page()
        pg.on('pageerror', lambda e: print('ERR', str(e)[:160]))
        await pg.goto(f'http://127.0.0.1:{PORT}/index.html#demo'); await pg.wait_for_timeout(5000)
        for name, js, clip_js in json.load(open(plan)):
            if which and name not in which: continue
            await pg.evaluate("async()=>{" + js + "}"); await pg.wait_for_timeout(2500)
            await pg.evaluate(HIDE); await pg.wait_for_timeout(300)
            clip = await pg.evaluate("()=>{" + clip_js + "}") if clip_js else None
            await pg.screenshot(path=os.path.join(out, name + '.png'), clip=clip); print(name, clip)
        await b.close()
if __name__ == '__main__': asyncio.run(main(sys.argv[1], sys.argv[2], sys.argv[3:]))
