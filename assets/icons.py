# The pictures for the home screen: python assets/icons.py (needs Pillow). Same mark as the icon in src/index.src.html.
from PIL import Image, ImageDraw
def icon(size, corner, scale):
    S = size * 4; im = Image.new('RGBA', (S, S), (0, 0, 0, 0)); d = ImageDraw.Draw(im); u = S / 64; p = lambda x, y: ((32 + (x - 32) * scale) * u, (32 + (y - 32) * scale) * u); w = 6 * scale * u
    d.rounded_rectangle([0, 0, S - 1, S - 1], corner * u, fill='#2747ff')
    def dot(x, y, r, c): a, b = p(x, y); r *= scale * u; d.ellipse([a - r, b - r, a + r, b + r], fill=c)
    for L in ([(17, 47), (32, 17), (47, 47)], [(23.5, 37), (40.5, 37)]):
        d.line([p(*q) for q in L], fill='white', width=round(w), joint='curve')
        for q in L: dot(*q, 3, 'white')
    dot(51, 16, 5, '#ffb300'); return im.resize((size, size), Image.LANCZOS)
for name, a in {'icon-192': (192, 16, 1), 'icon-512': (512, 16, 1), 'icon-full': (512, 0, .72), 'icon-apple': (180, 0, .86)}.items():
    im = icon(*a); (im.convert('RGB') if a[1] == 0 else im).save(f'assets/{name}.png', optimize=True)
