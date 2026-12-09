"""Unpack a map pack downloaded from a real browser into the screenshot cache:
python3 -I tools/news_shots/unpack_maps.py pack.bin
A pack is 4 bytes of header length, a JSON list of [url, type, size], then the bytes, in order.
See shoot.py: fetch the URLs in its misses.txt in a browser that can reach the map servers, save them
as a pack, unpack, and render again (vector maps take three rounds: style, then tiles, then fonts)."""
import sys, json, struct, hashlib, os
d=open(sys.argv[1],'rb').read(); n=struct.unpack('>I',d[:4])[0]; head=json.loads(d[4:4+n]); o=4+n
C=os.environ.get('NEWS_CACHE','/tmp/news_cache'); os.makedirs(C,exist_ok=True)
for u,t,l in head:
    f=os.path.join(C,hashlib.sha1(u.encode()).hexdigest()); open(f,'wb').write(d[o:o+l]); open(f+'.type','w').write(t); o+=l
print(len(head),'cached')
