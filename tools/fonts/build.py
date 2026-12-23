"""Cut the two open-licensed fonts down to the characters the game uses.

    python3 tools/fonts/build.py path/to/ChironGoRoundTC[wght].ttf path/to/LXGWWenKai-Medium.ttf
Both are SIL Open Font License; see assets/FONTS.md.
"""
import glob
import os
import re
import sys

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
text = ''.join(open(f, encoding='utf8').read() for f in glob.glob(os.path.join(root, 'src', '**', '*.js'), recursive=True))
i18n = ''.join(open(os.path.join(root, 'src', 'ui', f), encoding='utf8').read() for f in ('i18n.js', 'tale.js', 'words.js', '../town/words.js', '../town/sayings.js', '../town/map.js', '../town/today.js'))
ascii_ = ''.join(chr(c) for c in range(32, 127)) + '’‘“”…–—−×·°，。、：；？！（）《》「」'
chars = set(re.sub(r'[\x00-\x7f]', '', text)) | set(ascii_)
chars = {c for c in chars if ord(c) < 0x1F000 and ord(c) not in range(0x2B00, 0x2C00)}


def simplified_marks(f):
    """the face is drawn for Hong Kong, where commas sit mid-square; move them to where Simplified Chinese wants them"""
    cmap, glyf, em = f.getBestCmap(), f['glyf'], f['head'].unitsPerEm
    for ch, low in (('，', True), ('。', True), ('、', True), ('：', False), ('；', False), ('！', False), ('？', False)):
        g = glyf[cmap[ord(ch)]] if ord(ch) in cmap else None
        if not g or g.numberOfContours <= 0:
            continue
        dx = int(em * .09) - g.xMin
        dy = int(-em * (.10 if ch == '，' else .06)) - g.yMin if low else 0
        g.coordinates.translate((dx, dy))
        g.recalcBounds(glyf)
        f['hmtx'][cmap[ord(ch)]] = (f['hmtx'][cmap[ord(ch)]][0], g.xMin)


def cut(src, out, keep, axis=None):
    f = TTFont(src)
    if axis:
        simplified_marks(f)
    o = subset.Options()
    o.flavor = 'woff2'
    o.layout_features = ['kern', 'tnum', 'palt', 'ccmp', 'locl']
    o.drop_tables += ['DSIG', 'MATH', 'STAT']
    s = subset.Subsetter(o)
    s.populate(unicodes=[ord(c) for c in keep])
    s.subset(f)
    if axis:
        f = instancer.instantiateVariableFont(f, {'wght': axis})
    f.flavor = 'woff2'
    f.save(out)
    print(os.path.basename(out), len(keep), 'characters', os.path.getsize(out) // 1024, 'KB')


cut(sys.argv[1], os.path.join(root, 'assets', 'round.woff2'), chars, (500, 700, 900))
hand = set(re.sub(r'[\x00-\x7f]', '', i18n)) | set(ascii_)
cut(sys.argv[2], os.path.join(root, 'assets', 'hand.woff2'), hand)
