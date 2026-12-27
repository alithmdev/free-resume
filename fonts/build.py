# Makes the font files the app sends: only the letters a resume needs, no hinting, no ligatures, so the screen and the PDF set every line the same way.
# python fonts/build.py   Needs fontTools, and the folders with the original fonts in checks/local.json. The sources are open fonts (OFL). Names are changed because "Lora" is a reserved name.
import json, os, sys
from fontTools import subset
from fontTools.ttLib import TTFont
H = os.path.dirname(os.path.abspath(__file__)) + '/'
L = json.load(open(H + '../checks/local.json'))['fonts']; C, P, W = L['ofl'], L['liberation'], L['arabic']
r = lambda *a: [c for x, y in a for c in range(x, y + 1)]
SIGNS = r((0x20, 0x7e), (0xa0, 0xff), (0x2010, 0x2027), (0x2030, 0x203a), (0x20a0, 0x20bf), (0x2190, 0x2193)) + [0x2116, 0x2122, 0x2212, 0x2248, 0x2264, 0x2265, 0x2044, 0x25cf, 0x25e6]
LATIN = SIGNS + r((0x100, 0x24f), (0x2b0, 0x36f), (0x1e00, 0x1eff))
MORE = SIGNS + r((0x100, 0x17f), (0x370, 0x3ff), (0x400, 0x52f))
ARAB = r((0x20, 0x7e), (0x5b0, 0x5f4), (0x600, 0x6ff), (0x750, 0x77f), (0xa0, 0xbf), (0x2010, 0x2027), (0x2030, 0x203a)) + [0x200c, 0x200d, 0x20ac]
JOBS = [('serif', C + 'Lora-Regular.ttf', LATIN + r((0x400, 0x52f))), ('serif-b', C + 'Lora-Bold.ttf', LATIN + r((0x400, 0x52f))), ('serif-i', C + 'Lora-Italic.ttf', LATIN + r((0x400, 0x52f))),
        ('sans', C + 'InstrumentSans-Regular.ttf', LATIN), ('sans-b', C + 'InstrumentSans-Bold.ttf', LATIN), ('big', C + 'BricolageGrotesque-Bold.ttf', LATIN),
        ('viet', C + 'WorkSans-Regular.ttf', LATIN), ('viet-b', C + 'WorkSans-Bold.ttf', LATIN),
        ('more', P + 'LiberationSans-Regular.ttf', MORE), ('more-b', P + 'LiberationSans-Bold.ttf', MORE),
        # Arabic: a stand-in for building only, not ours to share, so it isn't in git. An open font takes its place.
        ('local/arab', W + 'arial.ttf', ARAB), ('local/arab-b', W + 'arialbd.ttf', ARAB)]
os.makedirs(H + 'local', exist_ok=True)
for name, src, chars in JOBS:
    o = subset.Options(); o.hinting = False; o.layout_features = ['kern', 'mark', 'isol', 'init', 'medi', 'fina', 'rlig']; o.name_IDs = [0, 1, 2, 4, 6, 13, 14]; o.notdef_outline = True; o.glyph_names = False; o.legacy_kern = False
    o.drop_tables += ['DSIG', 'STAT', 'MATH', 'meta', 'PCLT', 'VDMX', 'hdmx', 'LTSH', 'JSTF']
    f = TTFont(src); s = subset.Subsetter(o); s.populate(unicodes=chars); s.subset(f)
    n = 'AlithmResume-' + name.split('/')[-1]
    for x in list(f['name'].names):
        if x.nameID in (1, 4, 6): x.string = n
    f.save(H + name + '.ttf'); c = f.getBestCmap(); print(f'{name:14}{os.path.getsize(H + name + ".ttf") // 1024:5} KB {len(c):5} letters')
