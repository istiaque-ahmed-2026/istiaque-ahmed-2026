"""Build the certificate cards and the Certificates section of README.md, latest added first.

Certificates live in certifications/credentials.json. New files from the shared Drive
folder are added too. The portfolio lists that folder at CERTIFICATES_URL. Any PDF or image
works; a name like "Title - Issuer.pdf" or "2027-02-10 - Title - Issuer.pdf" gives the best card.
"""
import base64
import hashlib
import json
import os
import re
import sys
from datetime import date, datetime, timezone
from html import escape
from pathlib import Path
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / 'certifications/credentials.json'
IMAGES = ROOT / 'certifications/images'
CARDS = ROOT / 'assets/v5/certificates'
README = ROOT / 'README.md'
START, END = '<!-- certificates:start -->', '<!-- certificates:end -->'
VISIBLE = 6
FILE = re.compile(r'(.+)\.(?:pdf|png|jpe?g|webp)', re.I)
DATED = re.compile(r'(\d{4}-\d{2}-\d{2})\s+-\s+(.+)')
# Words that say nothing about which certificate a file is.
PLAIN = set('certificate certificates cert certification of completion participation img image photo picture scan scanned '
            'screenshot whatsapp at am pm document doc file download final copy new untitled istiaque ahmed rohit'.split())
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
    value = entry['issuedDate'] or entry['added']
    year, number = value.split('-')[:2]
    label = f"{'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split()[int(number) - 1]} {year}"
    return label if entry['issuedDate'] else f'Added {label}'


def card(entry, theme):
    c, w, h = THEMES[theme], 276, 296
    image = base64.b64encode((IMAGES / f"{entry['certificateImage']}-card.jpg").read_bytes()).decode()
    rows = wrap(entry['title'], 16, 'display', w - 32, 2)
    y = 225 + 20 * len(rows)
    body = ''.join(draw(16, 225 + i * 20, row, 16, 'display', c['ink']) for i, row in enumerate(rows))
    if entry['issuer']:
        body += draw(16, y, wrap(entry['issuer'], 13, 'mid', w - 32, 1)[0], 13, 'mid', c['mut'])
        y += 18
    body += draw(16, y, month(entry), 13, 'mid', c['acc'])
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}" role="img">'
            f'<title>{escape(entry["title"])}</title><defs><linearGradient id="bg" x2=".6" y2="1"><stop stop-color="{c["bg0"]}"/>'
            f'<stop offset="1" stop-color="{c["bg1"]}"/></linearGradient><clipPath id="p"><rect x="12" y="12" width="252" height="186" rx="8"/></clipPath></defs>'
            f'<rect x=".75" y=".75" width="{w - 1.5}" height="{h - 1.5}" rx="13" fill="url(#bg)" stroke="{c["line"]}" stroke-width="1.5"/>'
            f'<g clip-path="url(#p)"><rect x="12" y="12" width="252" height="186" fill="#fff"/>'
            f'<image href="data:image/jpeg;base64,{image}" x="12" y="12" width="252" height="186"/></g>{body}</svg>')


def fetch(url):
    with urlopen(Request(url, headers={'User-Agent': 'Mozilla/5.0'}), timeout=40) as response:
        return response.read()


def describe(name, folder):
    """Return (issued date or None, title, issuer) for a file name."""
    stem, issued = ' '.join(FILE.fullmatch(name)[1].split()), None
    dated = DATED.fullmatch(stem)
    if dated:
        try:
            issued, stem = date.fromisoformat(dated[1]).isoformat(), dated[2]
        except ValueError:
            stem = dated[2]
    title, issuer = stem.rsplit(' - ', 1) if ' - ' in stem else (stem, '')
    if not issuer and ' ' not in title:
        title = re.sub(r'[-_]+', ' ', title)
    title = re.sub(r'^(?:\d{6,}\s*)?(?:certificate\s+(?:of\s+)?)?', '', title, flags=re.I).strip(' -_')
    words = [w for w in re.findall(r'[^\W\d_]+', title.casefold()) if len(w) > 1 and w not in PLAIN]
    if not words:
        title = folder or 'Certificate'
    return issued, title[0].upper() + title[1:120], issuer.strip()[:80]


def thumbnail(item, size):
    data = fetch(f'https://lh3.googleusercontent.com/d/{item}=w{size}-rj')
    if data[:3] != b'\xff\xd8\xff':
        raise ValueError('Drive did not return a JPEG')
    return data


def sync(entries, url):
    known = {e['sourceKey']: e for e in entries if e.get('sourceKey')}
    for file in json.loads(fetch(url)):
        item, name = file['id'], file['name']
        if not re.fullmatch(r'[\w-]{10,}', item) or not FILE.fullmatch(name):
            continue
        key = hashlib.sha256(item.encode()).hexdigest()[:16]
        issued, title, issuer = describe(name, file.get('folder'))
        if key in known:
            # Renaming the file in Drive renames a certificate that was added from there.
            if known[key].get('auto'):
                known[key].update(title=title, issuer=issuer, issuedDate=issued)
            continue
        try:
            full, small = thumbnail(item, 1600), thumbnail(item, 640)
        except (ValueError, OSError) as error:
            print(f'::warning::One certificate is not ready yet, trying again next time: {error}')
            continue
        slug = f"{re.sub(r'[^a-z0-9]+', '-', title.lower()).strip('-')[:50] or 'certificate'}-{key[:6]}"
        (IMAGES / f'{slug}.jpg').write_bytes(full)
        (IMAGES / f'{slug}-card.jpg').write_bytes(small)
        # A listed certificate that had no image gets this one instead of a second entry.
        plain = lambda text: re.sub(r'\W+', '', text).casefold()
        entry = next((e for e in entries if not e['certificateImage'] and plain(e['title']) == plain(title)), None)
        if entry is None:
            entry = dict(title=title, issuer=issuer, issuedDate=issued, category='Certificates', credentialUrl=None, auto=True)
            entries.append(entry)
        entry.update(issuedDate=issued or entry['issuedDate'], certificateImage=slug, sourceKey=key,
                     added=datetime.now(timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'))
        known[key] = entry
        print('Added', title)


def section(entries):
    shown = [e for e in entries if e['certificateImage']]
    rest = [e for e in entries if not e['certificateImage']]

    def cards(items):
        def one(e):
            base = f"assets/v5/certificates/{e['certificateImage']}"
            alt = escape(', '.join(filter(None, [e['title'], e['issuer'], month(e)])), quote=True)
            return (f'<a href="certifications/images/{e["certificateImage"]}.jpg"><picture><source media="(prefers-color-scheme: dark)" '
                    f'srcset="{base}-dark.svg"><img src="{base}-light.svg" alt="{alt}" width="276"></picture></a>')
        return '<p align="center">\n' + '\n'.join(map(one, items)) + '\n</p>'

    def cell(text):
        return re.sub(r'([\\|*_`\[\]])', r'\\\1', escape(text, quote=False))

    out = ['Latest first. Select a certificate to see it full size.', cards(shown[:VISIBLE])]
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
    url = os.environ.get('CERTIFICATES_URL', '').strip()
    if url:
        try:
            sync(entries, url)
        except (OSError, ValueError, KeyError, TypeError) as error:
            print(f'::warning::Could not read the certificate folder: {error}')
    # Certificates added from Drive come first, the latest on top. The rest follow by issue date.
    entries.sort(key=lambda e: (e.get('added') or '', e['issuedDate'] or ''), reverse=True)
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
