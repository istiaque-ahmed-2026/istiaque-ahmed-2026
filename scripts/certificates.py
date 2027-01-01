"""Build the certificate cards and the Certificates section of README.md, newest first.

Certificates live in certifications/credentials.json. When DRIVE_FOLDER_ID is set, new
files in that shared folder are added too, if they are named like:
    2027-02-10 - Certificate title - Issuer.pdf
"""
import base64
import hashlib
import json
import os
import re
import sys
from datetime import date
from html import escape, unescape
from pathlib import Path
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / 'certifications/credentials.json'
IMAGES = ROOT / 'certifications/images'
CARDS = ROOT / 'assets/v5/certificates'
README = ROOT / 'README.md'
START, END = '<!-- certificates:start -->', '<!-- certificates:end -->'
VISIBLE = 6
NAME = re.compile(r'(\d{4}-\d{2}-\d{2}) - (.+) - (.+?)(?:\.(?:pdf|png|jpe?g|webp))?$', re.I)
GLYPHS = json.loads((ROOT / 'scripts/glyphs.json').read_text())
THEMES = {
    'dark': dict(bg0='#16181d', bg1='#08090b', ink='#f6f3ea', mut='#a7aab1', line='#2b2f37', acc='#f7c93e'),
    'light': dict(bg0='#fffdf8', bg1='#f1ecdd', ink='#17181b', mut='#5a5b60', line='#d9d2bf', acc='#805d00'),
}


def width(text, size, font):
    return sum(GLYPHS[font].get(ch, [0.6])[0] for ch in text) * size


def draw(x, y, text, size, font, fill):
    if any(ch not in GLYPHS[font] for ch in text):
        weight = 700 if font == 'display' else 500
        return (f'<text x="{x}" y="{y}" fill="{fill}" font-size="{size}" font-weight="{weight}" '
                f'font-family="Noto Sans Bengali,Segoe UI,sans-serif">{escape(text)}</text>')
    out = ''
    for ch in text:
        advance, path = GLYPHS[font][ch]
        if path:
            out += f'<path transform="translate({x:.1f} {y}) scale({size / 100})" d="{path}"/>'
        x += advance * size
    return f'<g fill="{fill}">{out}</g>'


def wrap(text, size, font, limit, lines):
    rows, row = [], ''
    for word in text.split():
        trial = f'{row} {word}'.strip()
        if row and width(trial, size, font) > limit:
            rows.append(row)
            row = word
        else:
            row = trial
    rows.append(row)
    if len(rows) > lines:
        rows = rows[:lines]
        while width(rows[-1] + '...', size, font) > limit:
            rows[-1] = rows[-1][:-1].rstrip()
        rows[-1] += '...'
    return rows


def month(entry):
    year, number = entry['issuedDate'].split('-')[:2]
    return f"{'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split()[int(number) - 1]} {year}"


def card(entry, theme):
    c, w, h = THEMES[theme], 276, 296
    image = base64.b64encode((IMAGES / f"{entry['certificateImage']}-card.jpg").read_bytes()).decode()
    rows = wrap(entry['title'], 16, 'display', w - 32, 2)
    y = 225 + 20 * len(rows)
    body = ''.join(draw(16, 225 + i * 20, row, 16, 'display', c['ink']) for i, row in enumerate(rows))
    body += draw(16, y, wrap(entry['issuer'], 13, 'mid', w - 32, 1)[0], 13, 'mid', c['mut'])
    body += draw(16, y + 18, month(entry), 13, 'mid', c['acc'])
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}" role="img">'
            f'<title>{escape(entry["title"])}</title><defs><linearGradient id="bg" x2=".6" y2="1"><stop stop-color="{c["bg0"]}"/>'
            f'<stop offset="1" stop-color="{c["bg1"]}"/></linearGradient><clipPath id="p"><rect x="12" y="12" width="252" height="186" rx="8"/></clipPath></defs>'
            f'<rect x=".75" y=".75" width="{w - 1.5}" height="{h - 1.5}" rx="13" fill="url(#bg)" stroke="{c["line"]}" stroke-width="1.5"/>'
            f'<g clip-path="url(#p)"><rect x="12" y="12" width="252" height="186" fill="#fff"/>'
            f'<image href="data:image/jpeg;base64,{image}" x="12" y="12" width="252" height="186"/></g>{body}</svg>')


def fetch(url):
    with urlopen(Request(url, headers={'User-Agent': 'Mozilla/5.0'}), timeout=40) as response:
        return response.read()


def drive_files(folder, depth=0):
    page = fetch(f'https://drive.google.com/embeddedfolderview?id={folder}').decode('utf-8', 'replace')
    found = re.findall(r'id="entry-([\w-]+)".*?<a href="([^"]+)".*?flip-entry-title">(.*?)</div>', page, re.S)
    for item, link, title in found:
        if '/folders/' in link:
            if depth < 2:
                yield from drive_files(item, depth + 1)
        else:
            yield item, unescape(title).strip()


def thumbnail(item, size):
    data = fetch(f'https://lh3.googleusercontent.com/d/{item}=w{size}-rj')
    if data[:3] != b'\xff\xd8\xff':
        raise ValueError('Drive did not return a JPEG')
    return data


def sync(entries, folder):
    known = {e.get('sourceKey') for e in entries}
    for item, title in drive_files(folder):
        match = NAME.fullmatch(title)
        key = hashlib.sha256(item.encode()).hexdigest()[:16]
        if not match or key in known:
            continue
        try:
            issued, name, issuer = match.groups()
            date.fromisoformat(issued)
            slug = f"{issued}-{re.sub(r'[^a-z0-9]+', '-', name.lower()).strip('-')[:50] or key}"
            full, small = thumbnail(item, 1600), thumbnail(item, 640)
        except (ValueError, OSError) as error:
            print(f'::warning::Skipped one certificate: {error}')
            continue
        (IMAGES / f'{slug}.jpg').write_bytes(full)
        (IMAGES / f'{slug}-card.jpg').write_bytes(small)
        # A listed certificate that had no image gets this one instead of a second entry.
        plain = lambda text: re.sub(r'\W+', '', text).casefold()
        entry = next((e for e in entries if not e['certificateImage'] and plain(e['title']) == plain(name)), None)
        if entry is None:
            entry = dict(title=name, issuer=issuer, category='Certificates', credentialUrl=None)
            entries.append(entry)
        entry.update(issuedDate=issued, certificateImage=slug, sourceKey=key)
        known.add(key)
        print('Added', name)


def section(entries):
    shown = [e for e in entries if e['certificateImage']]
    rest = [e for e in entries if not e['certificateImage']]

    def cards(items):
        def one(e):
            base = f"assets/v5/certificates/{e['certificateImage']}"
            alt = escape(f"{e['title']}, {e['issuer']}, {month(e)}", quote=True)
            return (f'<a href="certifications/images/{e["certificateImage"]}.jpg"><picture><source media="(prefers-color-scheme: dark)" '
                    f'srcset="{base}-dark.svg"><img src="{base}-light.svg" alt="{alt}" width="276"></picture></a>')
        return '<p align="center">\n' + '\n'.join(map(one, items)) + '\n</p>'

    def cell(text):
        return re.sub(r'([\\|*_`\[\]])', r'\\\1', escape(text, quote=False))

    out = ['Newest first. Select a certificate to see it full size.', cards(shown[:VISIBLE])]
    more = []
    if shown[VISIBLE:]:
        more.append(cards(shown[VISIBLE:]))
    if rest:
        rows = '\n'.join(f"| {cell(e['title'])} | {cell(e['issuer'])} | {month(e)} |" for e in rest)
        more.append('These are self-reported, without an image here yet.\n\n| Certificate | Issuer | Issued |\n| --- | --- | --- |\n' + rows)
    if more:
        count = len(entries) - min(len(shown), VISIBLE)
        out.append(f'<details>\n<summary><strong>View {count} more certificates</strong></summary>\n\n' + '\n\n'.join(more) + '\n\n</details>')
    return '\n\n'.join(out)


def main():
    entries = json.loads(DATA.read_text(encoding='utf-8'))
    folder = os.environ.get('DRIVE_FOLDER_ID', '').strip()
    if folder:
        try:
            sync(entries, folder)
        except OSError as error:
            print(f'::warning::Could not read the certificate folder: {error}')
    entries.sort(key=lambda e: e['issuedDate'], reverse=True)
    CARDS.mkdir(parents=True, exist_ok=True)
    for entry in entries:
        if entry['certificateImage']:
            for theme in THEMES:
                (CARDS / f"{entry['certificateImage']}-{theme}.svg").write_text(card(entry, theme), encoding='utf-8')
    text = README.read_text(encoding='utf-8')
    before, rest = text.split(START)
    after = rest.split(END)[1]
    README.write_text(f'{before}{START}\n{section(entries)}\n{END}{after}', encoding='utf-8')
    DATA.write_text(json.dumps(entries, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')


if __name__ == '__main__':
    sys.exit(main())
