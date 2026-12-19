#!/usr/bin/env python3
"""Read-only build prerequisites. Never edits business code."""
import json
from pathlib import Path
import re
import struct

ROOT = Path(__file__).resolve().parents[1]

def load(name):
    return json.loads((ROOT / name).read_text(encoding='utf-8-sig'))

config = load('entry/src/main/config.json')
assert config['app']['bundleName'] == 'com.hcbiu.liubai'
assert config['app']['version'] == {'code': 1, 'name': '0.1.0'}
assert config['module']['deviceType'] == ['liteWearable']
expected = ['pages/' + p + '/' + p for p in ['index', 'read', 'edit', 'menu', 'history', 'day', 'trash']]
assert config['module']['js'][0]['pages'] == expected
for page in expected:
    for suffix in ['.js', '.hml', '.css']:
        name = ROOT / ('entry/src/main/js/MainAbility/' + page + suffix)
        assert name.is_file() and name.stat().st_size > 0, 'Missing page source: ' + str(name)
for icon, size in [('icon.png', 48), ('icon_small.png', 32)]:
    data = (ROOT / 'entry/src/main/resources/base/media' / icon).read_bytes()
    assert data[:8] == b'\x89PNG\r\n\x1a\n'
    assert struct.unpack('>II', data[16:24]) == (size, size)
profile = load('build-profile.json5')['app']['products'][0]
assert profile['compileSdkVersion'] == profile['targetSdkVersion'] == '6.1.1(24)'
assert profile['compatibleSdkVersion'] == '4.0.0(10)'
assert load('oh-package.json5')['modelVersion'] == '6.1.1'
assert load('hvigor/hvigor-config.json5')['modelVersion'] == '6.1.1'
assert load('entry/build-profile.json5')['apiType'] == 'faMode'

# Image decode budget (docs/SKILL-huawei-lite-watch-development.md section 7):
# decoded size is estimated as width * height * 4 bytes per RGBA image.
MAX_IMAGE_DECODED = 1024 * 1024
MAX_PAGE_DECODED = 1024 * 1024
MAX_TOTAL_DECODED = 4 * 1024 * 1024
MAIN = ROOT / 'entry/src/main/js/MainAbility'

def png_size(path):
    data = path.read_bytes()
    assert data[:8] == b'\x89PNG\r\n\x1a\n', 'Not a PNG: ' + str(path)
    assert data[12:16] == b'IHDR', 'Missing IHDR: ' + str(path)
    w, h = struct.unpack('>II', data[16:24])
    assert w > 0 and h > 0, 'Zero-sized PNG: ' + str(path)
    return w, h, w * h * 4

images = {}
for path in sorted((ROOT / 'entry/src/main').rglob('*.png')):
    images[path] = png_size(path)
largest = max(images.values(), key=lambda x: x[2])
assert largest[2] <= MAX_IMAGE_DECODED, 'Image over decode budget: %r' % (largest,)
total_decoded = sum(x[2] for x in images.values())
assert total_decoded <= MAX_TOTAL_DECODED, 'Total decoded image pool over budget: %d' % total_decoded

def uri_bytes(uri):
    path = MAIN / uri.lstrip('/')
    assert path in images, 'Page image reference missing: ' + uri
    return images[path][2]

page_peaks = {}
for page in ['index', 'read', 'edit', 'menu', 'history', 'day', 'trash']:
    text = ''
    for f in sorted((MAIN / 'pages' / page).iterdir()):
        text += f.read_text(encoding='utf-8')
    refs = set(m.group(0) for m in re.finditer(r'/common/[A-Za-z0-9_./-]+\.png', text))
    if '/common/icons/' in text and ('r.icon' in text or 'c.icon' in text):
        for path in images:
            if '/common/icons/' in path.as_posix():
                refs.add('/' + path.relative_to(MAIN).as_posix())
    if 'typeImage' in text:
        for i in range(4):
            refs.add('/common/keyboard/common/key%d.png' % i)
    # Keyboard sheets are swapped one at a time by type; count only the largest sheet.
    sheets = set(r for r in refs if re.match(r'/common/keyboard/common/[0-3]\.png$', r))
    decoded = sum(uri_bytes(r) for r in refs if r not in sheets)
    if sheets:
        decoded += max(uri_bytes(r) for r in sheets)
    assert decoded <= MAX_PAGE_DECODED, 'Page image decode budget exceeded: %s %d' % (page, decoded)
    page_peaks[page] = decoded
peak_page = max(page_peaks.items(), key=lambda x: x[1])
print('PASS source prerequisites: 7 page triples, identity/version, 48/32 PNG, FA CLT settings, '
      'image decode budget max=%d page=%s:%d total=%d' % (largest[2], peak_page[0], peak_page[1], total_decoded))
