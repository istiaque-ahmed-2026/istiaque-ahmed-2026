"""Show the two newest Zero Days Code videos in README.md. Shorts and live streams are skipped."""
import base64
import json
import re
import sys
import xml.etree.ElementTree as ET
from datetime import datetime
from html import escape
from pathlib import Path

from certificates import draw, fetch

ROOT = Path(__file__).resolve().parents[1]
README = ROOT / 'README.md'
CARDS = ROOT / 'assets/v5'
CHANNEL = 'UChwWRD1sNtxCV0RG2gePamg'
DATA = CARDS / 'videos.json'  # The portfolio website reads this file.
START, END = '<!-- videos:start -->', '<!-- videos:end -->'
NS = {'a': 'http://www.w3.org/2005/Atom', 'yt': 'http://www.youtube.com/xml/schemas/2015'}
THEMES = {
    'dark': dict(bg='#0b1222', ink='#f4f7ff', mut='#9fb0cf', line='#263552', acc='#f7c93e'),
    'light': dict(bg='#f3f7fe', ink='#111a2e', mut='#50607d', line='#c3d1ea', acc='#eab000'),
}


def latest(feed, count=2):
    videos = []
    for entry in ET.fromstring(feed).iterfind('a:entry', NS):
        video, title = entry.findtext('yt:videoId', '', NS), entry.findtext('a:title', '', NS)
        link = entry.find("a:link[@rel='alternate']", NS).get('href', '')
        if re.fullmatch(r'[\w-]{11}', video) and '/shorts/' not in link and not re.search(r'\blive\b', title, re.I):
            videos.append((entry.findtext('a:published', '', NS), video, title))
    return sorted(videos, reverse=True)[:count]


def card(theme, label, published, title, image):
    c, day = THEMES[theme], datetime.fromisoformat(published.replace('Z', '+00:00'))
    when = f"{day.day} {'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split()[day.month - 1]} {day.year}"
    # The source image is 640 x 480 with black bars above and below the 16:9 picture.
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 410 300" width="410" height="300" role="img"><title>{escape(title)}</title>'
            f'<defs><clipPath id="f"><rect width="410" height="300" rx="16"/></clipPath><clipPath id="t"><rect width="410" height="230"/></clipPath></defs>'
            f'<g clip-path="url(#f)"><rect width="410" height="300" fill="{c["bg"]}"/><g clip-path="url(#t)">'
            f'<image href="data:image/jpeg;base64,{image}" y="-38.6" width="410" height="307.5"/></g></g>'
            f'<circle cx="38" cy="265" r="17" fill="{c["acc"]}"/><path d="M33.500 257.500v15l12-7.500z" fill="#15130a"/>'
            + draw(68, 261, label, 17, 'display', c['ink']) + draw(68, 281, when, 14, 'mid', c['mut'])
            + f'<path d="M374 270l9-9m-7.500 0h7.500v7.500" fill="none" stroke="{c["acc"]}" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round"/>'
            f'<rect x=".75" y=".75" width="408.500" height="298.500" rx="15.500" fill="none" stroke="{c["line"]}" stroke-width="1.500"/></svg>')


def main():
    try:
        videos = latest(fetch(f'https://www.youtube.com/feeds/videos.xml?channel_id={CHANNEL}'))
        images = [fetch(f'https://i.ytimg.com/vi/{video}/sddefault.jpg') for _, video, _ in videos]
    except (OSError, ET.ParseError) as error:
        print(f'::warning::Kept the current videos: {error}')
        return
    if len(videos) < 2 or any(image[:3] != b'\xff\xd8\xff' for image in images):
        print('::warning::Kept the current videos: fewer than two usable videos in the feed')
        return
    lines, keep = [], set()
    for label, (published, video, title), image in zip(('Latest video', 'Previous video'), videos, images):
        for theme in THEMES:
            path = CARDS / f'video-{video}-{theme}.svg'
            path.write_text(card(theme, label, published, title, base64.b64encode(image).decode()), encoding='utf-8')
            keep.add(path)
        base = f'assets/v5/video-{video}'
        lines.append(f'<a href="https://www.youtube.com/watch?v={video}"><picture><source media="(prefers-color-scheme: dark)" srcset="{base}-dark.svg">'
                     f'<img src="{base}-light.svg" alt="{escape(" ".join(title.split()), quote=True)}" width="410"></picture></a>')
    for old in CARDS.glob('video-*.svg'):
        if old not in keep:
            old.unlink()
    text = README.read_text(encoding='utf-8')
    before, rest = text.split(START)
    after = rest.split(END)[1]
    README.write_text(f'{before}{START}\n<p align="center">\n' + '\n'.join(lines) + f'\n</p>\n{END}{after}', encoding='utf-8')
    data = [{'id': video, 'title': ' '.join(title.split()), 'published': published} for published, video, title in videos]
    DATA.write_text(json.dumps(data, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    print('Showing', ', '.join(video for _, video, _ in videos))


if __name__ == '__main__':
    sys.exit(main())
