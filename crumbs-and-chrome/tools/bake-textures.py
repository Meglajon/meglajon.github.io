"""Paints every slow texture once and saves it to images/textures as WebP.

    pip install playwright && playwright install chromium
    python3 tools/bake-textures.py            (add --chrome /path/to/chrome to use your own)
"""
import argparse, base64, functools, http.server, pathlib, threading
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
args = argparse.ArgumentParser(); args.add_argument('--chrome'); args = args.parse_args()

class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *_): pass

server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=ROOT))
threading.Thread(target=server.serve_forever, daemon=True).start()

PAINT = """async () => {
  const paint = await import('/js/render/paint.js'), { SURFACE, ROAD, DECK, FLOOR } = await import('/js/render/textures.js'), { PICTURES } = await import('/js/render/art.js');
  for (const set of [SURFACE, ROAD, DECK, FLOOR, PICTURES]) for (const one of Object.values(set)) (one.map || one)();
  const out = {};
  for (const [name, make] of paint.recipes) out[name] = make().toDataURL('image/webp', 0.86).split(',')[1];
  return out;
}"""
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=args.chrome, args=['--no-sandbox']); page = browser.new_page()
    page.goto(f'http://127.0.0.1:{server.server_port}/README.md')
    folder = ROOT / 'images' / 'textures'; folder.mkdir(parents=True, exist_ok=True); total = 0
    for name, data in page.evaluate(PAINT).items():
        raw = base64.b64decode(data); (folder / f'{name}.webp').write_bytes(raw); total += len(raw)
    print(f'{len(list(folder.iterdir()))} textures, {total / 1024:.0f} KB'); browser.close()
