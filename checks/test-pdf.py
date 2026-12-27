# Opens every PDF from test-pdf.mjs in two readers (Google's PDFium, which Chrome and Edge use, and Xpdf), reads the text back in order and compares the look with the screen.
import json, glob, os, re, subprocess, sys, unicodedata, io
from concurrent.futures import ThreadPoolExecutor
import pypdfium2 as pdfium, pypdf
from PIL import Image, ImageChops, ImageStat, ImageFilter
L = 'checks/local.json'; exe = (json.load(open(L)) if os.path.exists(L) else {}).get('pdftotext') or 'pdftotext'; bad = 0  # Xpdf or Poppler
RTL = re.compile('[\u0590-\u08ff]')
flat = lambda s: re.sub(r'[\s\u200e\u200f\u202a-\u202e\u2066-\u2069\ufeff\ufffe\u0002]+', '', unicodedata.normalize('NFKC', s))
def words(r):
    t = lambda s: s
    yield r['name']; yield r['headline']; yield r['email']; yield r['location']; yield re.sub(r'^https?://', '', r['website']); yield r['summary']
    for k, a, b in (('work', 'role', 'company'), ('education', 'degree', 'school')):
        for j in r[k]:
            yield j[a]; yield ('near', j['start']); yield ('near', j['end']); yield j[b]; yield from j['bullets']
    yield from r['skills']
    for p in r['projects']: yield p['name']; yield p['link']; yield p['description']
def inorder(r, text):
    if RTL.search(r['name']): # readers put accents and punctuation next to Arabic in slightly different places: compare words
        have = [flat(w) for w in re.findall(r'[\w@./-]+', re.sub(r'\p{Mn}'.replace(r'\p{Mn}', '[\u064b-\u0652]'), '', unicodedata.normalize('NFKC', re.sub('[\u200e\u200f\u202a-\u202e]', '', text))))]; have = [w.strip('.') for w in have]
        want = [w.strip('.') for x in words(r) for w in re.findall(r'[\w@./-]+', re.sub('[\u064b-\u0652]', '', x[1] if isinstance(x, tuple) else x))]
        return [w for w in want if w and w not in have]
    text = flat(text); at = 0; miss = []
    heads = [flat(j[a]) for k, a in (('work', 'role'), ('education', 'degree')) for j in r[k]]
    for w in words(r):
        if isinstance(w, tuple): # the dates stand at the other end of the line; some readers give them after the job, but always before the next one
            w = flat(w[1]); e = min([i for i in (text.find(h, at) for h in heads) if i >= 0] or [len(text)])
            if w and w not in text[at:e]: miss.append('date ' + w)
            continue
        w = flat(w)
        if not w: continue
        i = text.find(w, at)
        if i < 0: miss.append(w[:40] + (' (out of order)' if w in text else ''))
        else: at = i + len(w)
    return miss
def one(f):
    n = os.path.basename(f)[:-4]; m = json.load(open(f[:-4] + '.json', encoding='utf8')); out = []
    pop = subprocess.run([exe, '-enc', 'UTF-8', f, '-'], capture_output=True).stdout.decode('utf8'); d = pdfium.PdfDocument(f); goog = ''.join(p.get_textpage().get_text_range() for p in d)
    for who, t in (('xpdf', pop), ('pdfium', goog)):
        x = inorder(m['resume'], t); 
        if x: out.append(f'{who} misses {x[:4]}')
    r = pypdf.PdfReader(f, strict=True)
    if len(r.pages) != m['pages'] or len(d) != m['pages']: out.append('page count')
    if m['over']: out.append('text outside the page')
    a = d[0].render(scale=1.4).to_pil().convert('L'); b = Image.open(f[:-4] + '.png').convert('L'); a = a.crop((0, 0) + b.size); soft = lambda i: i.filter(ImageFilter.GaussianBlur(1.6)); diff = ImageStat.Stat(ImageChops.difference(soft(a), soft(b))); peak = ImageChops.difference(soft(a), soft(b)).getextrema()[1]
    if n != 'only-name' and (diff.mean[0] > 1.7 or peak > 90): out.append(f'does not look like the screen: {diff.mean[0]:.2f}, worst spot {peak}')
    return n, out, f'{diff.mean[0]:.2f}/{peak}'
fs = [f for f in sorted(glob.glob('out/*.pdf'))]
for n, out, look in map(one, fs): bad += bool(out); print(('ok   ' if not out else 'BAD  ') + n.ljust(16), 'screen vs PDF', look, '; '.join(out))
sys.exit(bool(bad))
