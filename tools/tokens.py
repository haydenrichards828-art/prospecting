#!/usr/bin/env python3
"""Snap Prospect's styles to one standard set of values.

Text sizes  -> 12 13 14 16 20 28 44
Weights     -> 400 600 700
Corners     -> 4 (controls, cards) 8 (sheets, panels) and round (dots, pills)
Control heights (buttons, fields, switches) -> 24 32 36 44 56
Near-duplicate text colours merged into the palette.
Spacing (padding, margin, gap) -> 2 4 6 8 10 12 14 16 18 20 24 32 40  (odd and in between values snapped, 5 Dec, HAY-18)
Icon sizes -> 14 16 20 24 32
Surfaces and borders -> near duplicate greys merged into the neutral tokens (--base --panel --sub --rowbg --line2 --hair --btn #363e4b #3a4250 #636b79)

Run: python3 tools/tokens.py            (report what would change)
     python3 tools/tokens.py --write    (rewrite v2.css, index.html, v2.js)
Run tools/tokens.py again after big changes to keep the set tight.
"""
import re, sys

FS = [12, 13, 14, 16, 20, 28, 44]
FS_MAP = {10: 12, 11: 12, 15: 14, 17: 16, 18: 20, 19: 20, 21: 20, 22: 20, 23: 20,
          24: 28, 25: 28, 26: 28, 27: 28, 30: 28, 32: 28, 34: 28, 36: 44, 38: 44, 40: 44, 42: 44, 48: 44, 52: 44, 54: 44, 56: 44, 64: 44}
FW_MAP = {'100': '400', '200': '400', '300': '400', '500': '600', '800': '700', '900': '700'}
HEIGHTS = [24, 32, 36, 44, 56]
# Text colours: t1 #f2f4f7, t2 #a3acb9, t3 #858e9c, accent #93c0ff, green #7ee2a8, amber #ffc864, red #ff9aa6, purple #d4c4fd, teal #5eead4
COLOURS = {'#9ba4b2': '#a3acb9', '#34d399': '#7ee2a8', '#99f6e4': '#5eead4', '#9aa3ad': '#a3acb9', '#9ca3af': '#a3acb9',
           '#9aa4b1': '#a3acb9', '#9aa6b8': '#a3acb9', '#b8c0cc': '#a3acb9', '#8b94a1': '#858e9c', '#8b94a3': '#858e9c', '#6b7480': '#858e9c',
           '#e6e9ee': '#f2f4f7', '#e6eaf0': '#f2f4f7', '#dfe5ee': '#f2f4f7', '#e6edf3': '#f2f4f7', '#c9d1db': '#f2f4f7',
           '#bfdbfe': '#93c0ff', '#cfe1ff': '#93c0ff', '#c9b6ff': '#d4c4fd', '#c4b5fd': '#d4c4fd', '#5ee08f': '#7ee2a8',
           # second pass (HAY-18 follow up): colours only seen in states the demo does not show
           '#8b95a5': '#858e9c', '#7d8593': '#858e9c', '#6b7380': '#858e9c', '#8f98a6': '#858e9c',
           '#c9cfd8': '#f2f4f7', '#d5dae1': '#f2f4f7', '#c9d1dd': '#f2f4f7', '#fde2b4': '#f2f4f7',
           '#cfe0ff': '#93c0ff', '#c3dbff': '#93c0ff', '#b9d6ff': '#93c0ff', '#93b4f5': '#93c0ff', '#8fb8ff': '#93c0ff', '#8fb4ee': '#93c0ff',
           '#7fb0ff': '#93c0ff', '#6ea8ff': '#93c0ff', '#6aa5ff': '#93c0ff',
           '#ff8a8a': '#ff9aa6', '#f2a0aa': '#ff9aa6', '#fbbf6a': '#ffc864', '#fbbf24': '#ffc864', '#f5b453': '#ffc864',
           '#b7f0d2': '#7ee2a8', '#6ee7a0': '#7ee2a8',
           # third pass (HAY-18, every screen and pop up): near duplicate surface and border greys
           '#14181e': '#171b21', '#161a20': '#171b21', '#161b22': '#171b21', '#1c2129': '#1a1f26', '#1b2029': '#1a1f26', '#1a1f27': '#1a1f26',
           '#1d222a': '#1a1f26', '#272d37': '#2a303a', '#232933': '#232831', '#222832': '#232831', '#323a46': '#363e4b', '#2a3340': '#2a303a',
           '#2c333e': '#2c333d', '#636d7e': '#636b79',
           # one accent tint (#162544) and one strong accent tint (#1e3a8a), one purple and one green tag tint
           '#1f3563': '#1e3a8a', '#16223a': '#162544', '#16233a': '#162544', '#111a2e': '#162544', '#3b82f61f': '#162544', '#1d4ed8': '#2563eb',
           '#2a1f45': '#2e1f4d', '#15301f': '#13301f', '#0f2e22': '#13301f', '#262c36': '#262c35', '#303845': '#2c333d', '#3a4350': '#3a4250', '#2c4a7a': '#2a4a7a'}
SP = [2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 24, 32, 40]
SP_MAP = {1: 2, 3: 4, 5: 4, 7: 6, 9: 8, 11: 10, 13: 12, 15: 16, 17: 16, 19: 20, 21: 20, 22: 24, 23: 24, 25: 24, 26: 24, 27: 24, 28: 24, 30: 32, 34: 32, 36: 40, 38: 40}
ICONS = {12: 14, 13: 14, 15: 16, 17: 16, 18: 20, 19: 20, 21: 24, 22: 24, 26: 24, 28: 32, 30: 32}
SPACE_RE = re.compile(r'((?<![-\w])(?:padding|margin|gap|row-gap|column-gap)(?:-(?:top|bottom|left|right|inline|block)(?:-(?:start|end))?)?:\s*)([^;}"\'!]+)')


def snap_space_val(val):
    out = []
    for tok in val.split(' '):
        mm = re.fullmatch(r'(-?)(\d+(?:\.\d+)?)px', tok)
        if not mm: out.append(tok); continue
        v = float(mm.group(2)); r = int(round(v))
        new = SP_MAP.get(r, r) if 0 < v <= 40 else v
        if v != int(v) and r in SP: new = r
        if new != v: changes['spacing'] = changes.get('spacing', 0) + 1
        out.append(f'{mm.group(1)}{int(new) if float(new) == int(new) else new}px')
    return ' '.join(out)


def space_pass(src):
    return SPACE_RE.sub(lambda m: m.group(1) + snap_space_val(m.group(2)), src)


def icon_pass(src):
    # ic2('name', 18) and i15('name', 18) calls, and svg width or height in style rules
    def ic(m):
        v = int(m.group(2)); n = ICONS.get(v, v)
        if n != v: changes['icons'] = changes.get('icons', 0) + 1
        return f'{m.group(1)}{n}'
    src = re.sub(r'(\b(?:ic2|i15)\((?:[^(),]|\([^()]*\))+,\s*)(\d+)\b', ic, src)
    def sv(m):
        body = re.sub(r'((?<![-\w])(?:width|height):\s*)(\d+)(px)', lambda mm: mm.group(1) + str(ICONS.get(int(mm.group(2)), int(mm.group(2)))) + mm.group(3), m.group(2))
        if body != m.group(2): changes['icons'] = changes.get('icons', 0) + 1
        return m.group(1) + body + '}'
    return re.sub(r'([^{}]*\bsvg\b[^{}]*\{)([^{}]*)\}', sv, src)
CONTROL = re.compile(r'button|\.b2\b|input|select|\.seg|\.vseg|\.ib[23]?\b|\.cl3?\b|\.tsearch|\.num2|\.ends2|\.fqb2|\.dfb|\.mctl5|\.vbk5|\.bs5|\.ad3|\.pri\b|\.ghost')

changes = {'font-size': 0, 'font-weight': 0, 'border-radius': 0, 'height': 0, 'colour': 0}


def snap_fs(m):
    v = float(m.group(2)); iv = int(round(v))
    if iv in FS and v == iv: return m.group(0)
    new = FS_MAP.get(iv) or min(FS, key=lambda f: abs(f - v))
    changes['font-size'] += 1
    return f'{m.group(1)}{new}px'


def snap_fw(m):
    v = m.group(2)
    if v in FW_MAP:
        changes['font-weight'] += 1
        return m.group(1) + FW_MAP[v]
    return m.group(0)


def snap_radius_val(val):
    out = []
    for tok in val.split():
        mm = re.fullmatch(r'(\d+(?:\.\d+)?)px', tok)
        if not mm: out.append(tok); continue
        v = float(mm.group(1))
        if v == 0 or v >= 100: out.append(tok); continue
        new = 4 if v <= 6 else 8
        if v != new: changes['border-radius'] += 1
        out.append(f'{new}px')
    return ' '.join(out)


def snap_h(v):
    v = float(v)
    if v < 20 or v > 64: return None
    return min(HEIGHTS, key=lambda h: (abs(h - v), h))


def css_pass(css):
    css = re.sub(r'(font-size:\s*)(\d+(?:\.\d+)?)px', snap_fs, css)
    css = re.sub(r'(font-weight:\s*)(\d00)\b', snap_fw, css)
    css = re.sub(r'(border-radius:\s*)([^;}!]+)', lambda m: m.group(1) + snap_radius_val(m.group(2)), css)
    def rule(m):
        sel, body = m.group(1), m.group(2)
        if not CONTROL.search(sel): return m.group(0)
        def hh(mm):
            n = snap_h(mm.group(2))
            if n is None or float(mm.group(2)) == n: return mm.group(0)
            changes['height'] += 1
            return f'{mm.group(1)}{n}px'
        body = re.sub(r'((?<![-\w])(?:min-)?height:\s*)(\d+(?:\.\d+)?)px', hh, body)
        return sel + '{' + body + '}'
    css = re.sub(r'([^{}@]+)\{([^{}]*)\}', rule, css)
    for a, b in COLOURS.items():
        n = len(re.findall(re.escape(a)+'(?![0-9a-fA-F])', css, re.I)); changes['colour'] += n
        css = re.sub(re.escape(a)+'(?![0-9a-fA-F])', b, css, flags=re.I)
    return icon_pass(space_pass(css))


def inline_pass(src):
    # style="..." attributes inside JS template strings and HTML: sizes, weights, corners, colours
    def st(m):
        s = m.group(2)
        s = re.sub(r'(font-size:\s*)(\d+(?:\.\d+)?)px', snap_fs, s)
        s = re.sub(r'(font-weight:\s*)(\d00)\b', snap_fw, s)
        s = re.sub(r'(border-radius:\s*)([^;"]+)', lambda mm: mm.group(1) + snap_radius_val(mm.group(2)), s)
        for a, b in COLOURS.items(): s = re.sub(re.escape(a)+'(?![0-9a-fA-F])', b, s, flags=re.I)
        return m.group(1) + s + m.group(3)
    return re.sub(r'(style=["\'])([^"\']*)(["\'])', st, src)


def colour_all(src):
    for a, b in COLOURS.items():
        n = len(re.findall(re.escape(a)+'(?![0-9a-fA-F])', src, re.I)); changes['colour'] += n
        src = re.sub(re.escape(a)+'(?![0-9a-fA-F])', b, src, flags=re.I)
    return src


def main():
    write = '--write' in sys.argv
    css = open('v2.css').read(); new_css = css_pass(css)
    html = open('index.html').read()
    new_html = re.sub(r'(<style(?![^>]*id="icons")[^>]*>)(.*?)(</style>)', lambda m: m.group(1) + css_pass(m.group(2)) + m.group(3), html, flags=re.S)
    new_html = icon_pass(space_pass(colour_all(inline_pass(new_html))))
    jsf = sorted(__import__('os').listdir('js')); js = {f: open('js/'+f).read() for f in jsf}; new_js = {f: icon_pass(space_pass(colour_all(inline_pass(t)))) for f, t in js.items()}
    print(changes)
    if write:
        open('v2.css', 'w').write(new_css); open('index.html', 'w').write(new_html); [open('js/'+f, 'w').write(t) for f, t in new_js.items()]
        print('written')


if __name__ == '__main__':
    main()
