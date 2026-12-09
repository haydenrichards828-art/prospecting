"""Save shots for the changelog: python3 -I tools/news_shots/to_webp.py OUTDIR name [name...]
Writes media/news/<name>-hd.webp at most 2000px wide, quality 82."""
import sys, os
from PIL import Image
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
src = sys.argv[1]
for n in sys.argv[2:]:
    im = Image.open(os.path.join(src, n + '.png')).convert('RGB')
    if im.width > 2000: im = im.resize((2000, round(im.height * 2000 / im.width)), Image.LANCZOS)
    f = os.path.join(ROOT, 'media/news', n + '-hd.webp'); im.save(f, 'WEBP', quality=82, method=6)
    print(f, im.size, os.path.getsize(f) // 1024, 'KB')
