// Reads a TrueType font: which glyph a letter is, how wide, kerning, Arabic joining, accents. Enough for a page of text, not a full shaper.
// The same file draws the letters on the screen, measures the lines and goes into the PDF, so all three agree.

const MARK = /\p{M}/u, SKIP = /[\u00ad\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufe00-\ufe0f\ufeff]/u
const MIRROR = new Map([...'()[]{}<>«»‹›'].map((c, i, a) => [c, a[i ^ 1]]))

export function openFont(bytes, name = '') {
  const d = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength), u16 = o => d.getUint16(o), i16 = o => d.getInt16(o), u32 = o => d.getUint32(o)
  const T = {}
  for (let i = 0, n = u16(4); i < n; i++) { const o = 12 + i * 16; T[String.fromCharCode(...bytes.subarray(o, o + 4))] = [u32(o + 8), u32(o + 12)] }
  const upm = u16(T.head[0] + 18), long = i16(T.head[0] + 50), count = u16(T.maxp[0] + 4), hm = u16(T.hhea[0] + 34), hmtx = T.hmtx[0]
  const adv = g => u16(hmtx + 4 * Math.min(g, hm - 1))
  const box = [36, 38, 40, 42].map(o => i16(T.head[0] + o) / upm), cap = T['OS/2'] && u16(T['OS/2'][0]) > 1 ? i16(T['OS/2'][0] + 88) / upm : .7

  const map = new Map
  { let best = 0; const c = T.cmap[0]
    for (let i = 0, n = u16(c + 2); i < n; i++) { const o = c + u32(c + 4 + i * 8 + 4), f = u16(o); if (f === 12) { best = o; break } if (f === 4) best ||= o }
    if (u16(best) === 12) for (let i = 0, n = u32(best + 12); i < n; i++) { const o = best + 16 + i * 12; for (let k = u32(o), e = u32(o + 4), g = u32(o + 8); k <= e; k++, g++) map.set(k, g) }
    else { const n = u16(best + 6) / 2, end = best + 14, start = end + n * 2 + 2, delta = start + n * 2, range = delta + n * 2
      for (let i = 0; i < n; i++) for (let k = u16(start + i * 2), e = u16(end + i * 2), r = u16(range + i * 2); k <= e && k < 0xffff; k++) {
        const g = r ? u16(range + i * 2 + r + (k - u16(start + i * 2)) * 2) : k; if (g || !r) { const id = (g + u16(delta + i * 2)) & 0xffff; if (id) map.set(k, id) } } } }

  // The tables with rules: coverage lists, classes, and which rules belong to which feature.
  const coverage = o => { const m = new Map, n = u16(o + 2); if (u16(o) === 1) for (let i = 0; i < n; i++) m.set(u16(o + 4 + i * 2), i); else for (let i = 0; i < n; i++) { const r = o + 4 + i * 6; for (let g = u16(r), k = u16(r + 4); g <= u16(r + 2); g++) m.set(g, k++) } return m }
  const classes = o => { const m = new Map; if (u16(o) === 1) for (let i = 0, g = u16(o + 2), n = u16(o + 4); i < n; i++) m.set(g + i, u16(o + 6 + i * 2)); else for (let i = 0, n = u16(o + 2); i < n; i++) { const r = o + 4 + i * 6; for (let g = u16(r); g <= u16(r + 2); g++) m.set(g, u16(r + 4)) } return m }
  const rules = (table, tag, ext) => {
    if (!T[table]) return []; const t = T[table][0], F = t + u16(t + 6), L = t + u16(t + 8), ids = new Set
    for (let i = 0, n = u16(F); i < n; i++) { const r = F + 2 + i * 6; if (String.fromCharCode(...bytes.subarray(r, r + 4)) !== tag) continue; const f = F + u16(r + 4); for (let k = 0, c = u16(f + 2); k < c; k++) ids.add(u16(f + 4 + k * 2)) }
    return [...ids].sort((a, b) => a - b).map(id => { const l = L + u16(L + 2 + id * 2), type = u16(l); return Array.from({ length: u16(l + 4) }, (_, k) => { const s = l + u16(l + 6 + k * 2); return type === ext ? [u16(s + 2), s + u32(s + 4)] : [type, s] }) })
  }

  const pairs = rules('GPOS', 'kern', 9).map(l => l.filter(([t]) => t === 2).map(([, s]) => {
    const f1 = u16(s + 4), f2 = u16(s + 6), bits = f => { let n = 0; for (; f; f &= f - 1) n++; return n * 2 }, at = 2 * !!(f1 & 1) + 2 * !!(f1 & 2), size = bits(f1) + bits(f2), cov = coverage(s + u16(s + 2)); if (!(f1 & 4)) return () => undefined
    if (u16(s) === 1) { const sets = new Map; for (const [g, i] of cov) { const o = s + u16(s + 10 + i * 2), m = new Map; for (let k = 0, n = u16(o); k < n; k++) { const r = o + 2 + k * (2 + size); m.set(u16(r), i16(r + 2 + at)) } sets.set(g, m) } return (a, b) => sets.get(a)?.get(b) }
    const c1 = classes(s + u16(s + 8)), c2 = classes(s + u16(s + 10)), n2 = u16(s + 14); return (a, b) => cov.has(a) ? i16(s + 16 + ((c1.get(a) ?? 0) * n2 + (c2.get(b) ?? 0)) * size + at) : undefined
  }))
  const kern = (a, b) => { let k = 0; for (const l of pairs) for (const f of l) { const v = f(a, b); if (v !== undefined) { k += v; break } } return k }

  const single = tag => { const m = new Map; for (const l of rules('GSUB', tag, 7)) for (const [t, s] of l) if (t === 1) for (const [g, i] of coverage(s + u16(s + 2))) m.set(g, u16(s) === 1 ? (g + i16(s + 4)) & 0xffff : u16(s + 6 + i * 2)); return m }
  const forms = { isol: single('isol'), init: single('init'), medi: single('medi'), fina: single('fina') }
  const joins = new Map // first glyph: [[rest, result], ...]
  for (const l of rules('GSUB', 'rlig', 7)) for (const [t, s] of l) if (t === 4) for (const [g, i] of coverage(s + u16(s + 2))) { const o = s + u16(s + 6 + i * 2), L = joins.get(g) ?? []; for (let k = 0, n = u16(o); k < n; k++) { const r = o + u16(o + 2 + k * 2); L.push([Array.from({ length: u16(r + 2) - 1 }, (_, j) => u16(r + 4 + j * 2)), u16(r)]) } joins.set(g, L) }
  const anchor = o => [i16(o + 2), i16(o + 4)], attach = []
  for (const l of rules('GPOS', 'mark', 9)) for (const [t, s] of l) if (t === 4) attach.push({ marks: coverage(s + u16(s + 2)), bases: coverage(s + u16(s + 4)), n: u16(s + 6), M: s + u16(s + 8), B: s + u16(s + 10) })
  const place = (base, mark) => { for (const a of attach) { const m = a.marks.get(mark), b = a.bases.get(base); if (m === undefined || b === undefined) continue; const c = u16(a.M + 2 + m * 4), o = u16(a.B + 2 + (b * a.n + c) * 2); if (!o) continue; const p = anchor(a.B + o), q = anchor(a.M + u16(a.M + 4 + m * 4)); return [p[0] - q[0], p[1] - q[1]] } }

  /** Glyphs of one run from left to right: { g, x, y, i, n } with x and y in ems, i and n the letters of the text they stand for. */
  function shape(text, rtl = false) {
    const L = []
    for (let i = 0; i < text.length;) {
      const c = String.fromCodePoint(text.codePointAt(i)), n = c.length, last = L.at(-1)
      if (SKIP.test(c)) { if (last) last.n += n; if (c === '\u200d' && last) last.zwj = true; if (c === '\u200c' && last) last.stop = true }
      else L.push({ g: map.get((rtl && MIRROR.get(c) || c).codePointAt(0)) ?? 0, i, n, mark: MARK.test(c) })
      i += n
    }
    if (forms.fina.size) {
      const B = L.filter(x => !x.mark), right = x => x && forms.fina.has(x.g) || x?.g === map.get(0x640), left = x => x && !x.stop && (forms.init.has(x.g) || x.g === map.get(0x640) || x.zwj), on = B.map((x, k) => left(x) && right(B[k + 1]))
      B.forEach((x, k) => { const a = on[k - 1], b = on[k]; x.form = a && b ? 'medi' : a ? 'fina' : b ? 'init' : 'isol' }); for (const x of B) x.g = forms[x.form].get(x.g) ?? x.g
      for (let k = 0; k < B.length; k++) for (const [rest, g] of joins.get(B[k].g) ?? []) if (rest.every((r, j) => B[k + 1 + j]?.g === r)) { const z = B[k + rest.length]; B[k].g = g; B[k].n = z.i + z.n - B[k].i; B[k].lig = true; for (const x of B.splice(k + 1, rest.length)) L.splice(L.indexOf(x), 1); break }
    }
    const groups = []; for (const x of L) x.mark && groups.length ? groups.at(-1).push(x) : groups.push([x]); if (rtl) groups.reverse()
    const out = []; let x = 0, before = null
    for (const [b, ...marks] of groups) {
      if (before !== null && !rtl) x += kern(before, b.g)
      const w = b.mark ? 0 : adv(b.g); if (!rtl) out.push({ g: b.g, x: x / upm, y: 0, i: b.i, n: b.n })
      for (const m of marks) { const p = place(b.g, m.g) ?? (adv(m.g) ? [(w - adv(m.g)) / 2, 0] : [w, 0]); out.push({ g: m.g, x: (x + p[0]) / upm, y: p[1] / upm, i: m.i, n: m.n }) }
      // Two letters drawn as one (lam and alef): an empty glyph stands for the second, so every reader finds them in the right order.
      if (rtl) { if (b.lig && b.n > 1) out.push({ g: map.get(32) ?? 0, x: x / upm - .01, y: 0, i: b.i + 1, n: b.n - 1, still: true }, { g: b.g, x: x / upm, y: 0, i: b.i, n: 1 }); else out.push({ g: b.g, x: x / upm, y: 0, i: b.i, n: b.n }) }
      x += w; before = b.g
    }
    return { glyphs: out, width: x / upm }
  }

  /** A smaller copy of the font with only these glyphs. The numbers of the glyphs stay the same. */
  function cut(used) {
    const loca = g => long ? u32(T.loca[0] + g * 4) : u16(T.loca[0] + g * 2) * 2, keep = new Set([0, ...used]), G = T.glyf[0]
    for (const g of keep) { const o = G + loca(g); if (loca(g + 1) > loca(g) && i16(o) < 0) for (let p = o + 10, f = 32; f & 32;) { f = u16(p); keep.add(u16(p + 2)); p += 4 + (f & 1 ? 4 : 2) + (f & 8 ? 2 : f & 64 ? 4 : f & 128 ? 8 : 0) } }
    const last = Math.max(...keep) + 1, size = [...keep].reduce((s, g) => s + (loca(g + 1) - loca(g) + 3 & ~3), 0), glyf = new Uint8Array(Math.max(4, size)), L = new DataView(new ArrayBuffer((last + 1) * 4)); let at = 0
    for (let g = 0; g < last; g++) { L.setUint32(g * 4, at); if (keep.has(g)) { glyf.set(bytes.subarray(G + loca(g), G + loca(g + 1)), at); at += loca(g + 1) - loca(g) + 3 & ~3 } } L.setUint32(last * 4, at)
    const copy = t => bytes.slice(T[t][0], T[t][0] + T[t][1]), head = copy('head'), hhea = copy('hhea'), maxp = copy('maxp'), W = new DataView(new ArrayBuffer(last * 4))
    new DataView(head.buffer).setInt16(50, 1); new DataView(head.buffer).setUint32(8, 0); new DataView(maxp.buffer).setUint16(4, last); new DataView(hhea.buffer).setUint16(34, last)
    for (let g = 0; g < last; g++) { W.setUint16(g * 4, adv(g)); W.setInt16(g * 4 + 2, g < hm ? i16(hmtx + g * 4 + 2) : i16(hmtx + hm * 4 + (g - hm) * 2)) }
    const parts = Object.entries({ glyf, head, hhea, hmtx: new Uint8Array(W.buffer), loca: new Uint8Array(L.buffer), maxp }), sum = a => { let s = 0; for (let i = 0; i < a.length; i += 4) s = s + ((a[i] << 24 | (a[i + 1] ?? 0) << 16 | (a[i + 2] ?? 0) << 8 | (a[i + 3] ?? 0)) >>> 0) >>> 0; return s }
    const out = new Uint8Array(12 + parts.length * 16 + parts.reduce((s, [, a]) => s + (a.length + 3 & ~3), 0)), o = new DataView(out.buffer); o.setUint32(0, 0x10000); o.setUint16(4, parts.length); o.setUint16(6, 64); o.setUint16(8, 2); o.setUint16(10, parts.length * 16 - 64)
    let p = 12 + parts.length * 16; parts.forEach(([t, a], i) => { const r = 12 + i * 16; for (let k = 0; k < 4; k++) out[r + k] = t.charCodeAt(k); o.setUint32(r + 4, sum(a)); o.setUint32(r + 8, p); o.setUint32(r + 12, a.length); out.set(a, p); p += a.length + 3 & ~3 })
    return out
  }
  return { name, bytes, box, cap, up: i16(T.hhea[0] + 4) / upm, down: i16(T.hhea[0] + 6) / upm, has: cp => map.has(cp), width: g => adv(g) / upm, shape, cut, count }
}
