// Sets the resume on real pages. The screen, the 3D sheet and the PDF all draw this same list, so what you see is what you download.
// Sizes are points (72 to the inch), measured from the top left corner of the page.
import { levels, direction, visualRuns } from './bidi.mjs'
import { facesOf } from './designs.mjs'

export const PAPER = { letter: [612, 792], a4: [595.28, 841.89] }
const tidy = s => (typeof s === 'string' ? s : '').normalize('NFC').replace(/[\p{Cc}\s]+/gu, ' ').trim()
const WIDE = /[\u1100-\u11ff\u2e80-\u9fff\uac00-\ud7ff\uf900-\ufaff\uff00-\uff60]/

/** fonts: name -> font from sfnt.mjs. Names a face asks for that are not loaded yet land in `want` (null: there is no such file), letters no font has land in `lost`. */
export function setter(fonts, faces) {
  const want = new Set, lost = new Set, memo = new Map
  // One font per word, so a word never mixes two kinds of letters.
  function font(face, word, base) {
    const arab = faces[face].at(-1); if (base === 'rtl' && !/\p{L}/u.test(word) && fonts[arab] && [...word].every(c => fonts[arab].has(c.codePointAt(0)))) return arab // numbers look like the letters around them
    const key = face + '\n' + word; if (memo.has(key)) return memo.get(key)
    const cps = [...word].filter(c => !/[\p{M}\p{Cf}]/u.test(c)).map(c => c.codePointAt(0)); let best = null, most = -1, ready = true
    for (const n of faces[face]) { const f = fonts[n]; if (f === null) continue; if (!f) { want.add(n); ready = false; continue } const k = cps.filter(f.has).length; if (k > most) { most = k; best = n } if (k === cps.length) break }
    if (ready && most < cps.length) for (const c of cps) if (!fonts[best].has(c)) lost.add(String.fromCodePoint(c))
    if (ready) memo.set(key, best); return best ?? faces[face].find(n => fonts[n])
  }

  /** Breaks one paragraph into lines. spans: [{ text, face, size, color, field, href }] */
  function lines(spans, width, base) {
    let text = ''; const at = []
    for (const s of spans) { const from = text.length; text += s.text; for (let i = from; i < text.length; i++) at.push(s) }
    if (!text) return []
    const lv = levels(text, base), use = Array(text.length), W = new Float64Array(text.length), sizes = Array(text.length)
    for (const m of text.matchAll(/\S+|\s+/g)) { let s = m.index; const e = s + m[0].length; for (let i = s + 1; i <= e; i++) if (i === e || at[i].face !== at[s].face) { const f = m[0].trim() ? font(at[s].face, text.slice(s, i), base) : use[s - 1]; use.fill(f, s, i); s = i } }
    for (let i = 0; i < use.length; i++) use[i] ??= use.slice(i).find(Boolean) ?? faces[at[i].face].find(n => fonts[n])
    const cut = (a, b) => use[a] !== use[b] || at[a] !== at[b] || lv[a] !== lv[b]
    for (let s = 0, i = 1; i <= text.length; i++) if (i === text.length || cut(i - 1, i)) { const g = fonts[use[s]].shape(text.slice(s, i), lv[s] & 1); g.glyphs.forEach((x, k) => { const next = g.glyphs[k + 1]?.x ?? g.width; W[s + x.i] += (next - x.x) * at[s].size }); s = i }
    const fits = (s, e) => { let w = 0, i = s; for (; i < e; i++) { w += W[i]; if (w > width + .01 && text[i] !== ' ') return i } return e }
    const out = []; let s = 0
    while (s < text.length) {
      while (text[s] === ' ') s++; if (s >= text.length) break
      let e = fits(s, text.length)
      if (e < text.length) { let b = e; while (b > s && !(text[b - 1] === ' ' || text[b] === ' ' || /[-–—\/]/.test(text[b - 1]) && /\p{L}/u.test(text[b]) || WIDE.test(text[b]))) b--; if (b > s) e = b; else { e = Math.max(e, s + 1); while (e < text.length && /[\p{M}\udc00-\udfff]/u.test(text[e])) e++ } }
      let t = e; while (text[t - 1] === ' ') t--
      const runs = []; let w = 0
      for (const r of visualRuns(text, s, t, lv, base === 'rtl' ? 1 : 0)) { const parts = []; for (let a = r.start, i = a + 1; i <= r.end; i++) if (i === r.end || cut(i - 1, i)) { parts.push([a, i]); a = i } if (r.level & 1) parts.reverse(); for (const [a, b] of parts) { const g = fonts[use[a]].shape(text.slice(a, b), r.level & 1); runs.push({ text: text.slice(a, b), font: use[a], rtl: !!(r.level & 1), at: a, dx: w, w: g.width * at[a].size, glyphs: g.glyphs, size: at[a].size, color: at[a].color, field: at[a].field, href: at[a].href }); w += g.width * at[a].size } }
      out.push({ w, runs, size: Math.max(...runs.map(r => r.size)) }); s = e
    }
    return out
  }
  return { lines, want, lost }
}

const light = h => [1, 3, 5].reduce((s, i, k) => { const v = parseInt(h.slice(i, i + 2), 16) / 255; return s + [.2126, .7152, .0722][k] * (v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4) }, 0)
// A color somebody picked is darkened until white letters on it, and it on white, can be read.
export function readable(h) { while (1.05 / (light(h) + .05) < 4.5) h = '#' + [1, 3, 5].map(i => Math.floor(parseInt(h.slice(i, i + 2), 16) * .94).toString(16).padStart(2, '0')).join(''); return h }
const HEX = /^#[0-9a-f]{6}$/i

/** The largest letters and spacing that fit on one page, as { size, space } in percent. over: lines too many when even the smallest don't fit. */
export function fitOne(resume, look, designs, fonts) {
  const D = designs[look.design], least = Math.min(100, Math.ceil(900 / D.base)), at = t => ({ size: Math.round(100 - (100 - least) * t ** 1.4), space: Math.round(100 - 42 * t) }), pages = t => setPages(resume, { ...look, ...at(t) }, designs, fonts), one = t => pages(t).pages.length === 1
  if (one(0)) return { ...at(0), over: 0 }
  const p = pages(1); if (p.pages.length > 1) return { ...at(1), over: Math.max(1, Math.ceil(p.pages.slice(1).reduce((s, L, i, all) => s + (i < all.length - 1 ? p.room : p.end) - p.top, 0) / (D.base * least / 100 * 1.35))) }
  let a = 0, b = 1; for (let i = 0; i < 6; i++) { const m = (a + b) / 2; one(m) ? b = m : a = m } return { ...at(b), over: 0 }
}

/** resume, look { design, paper, color, font, size, space, names }, designs from designs.mjs, fonts. Gives { pages: [items], w, h, want, lost, tree }. */
export function setPages(resume, look, designs, fonts) {
  const D = designs[look.design] ?? Object.values(designs)[0], [w, h] = PAPER[look.paper] ?? PAPER.letter, set = setter(fonts, facesOf(D, look.font)), color = D.colors[look.color] ?? (HEX.test(look.color) ? readable(look.color) : Object.values(D.colors)[0]), Z = (look.size ?? 100) / 100, G = (look.space ?? 100) / 100
  const all = [resume.name, resume.headline, resume.summary, ...resume.work.map(j => j.role)].map(tidy).filter(Boolean).join(' '), rtl = direction(all) === 'rtl', flow = [], tree = []
  const snug = Math.min(1.25, Math.max(.7, G)), m = { ...D.margin, top: D.margin.top * snug, bottom: D.margin.bottom * snug }, left = m.side, width = w - m.side * 2; let block = 0

  // A design calls this for every paragraph. mark: a bullet.
  function put(spans, o = {}) {
    spans = spans.map(s => ({ ...s, text: s.raw ? s.text : tidy(s.text) })).filter(s => s.text); if (!spans.length) return
    o = { ...o, size: o.size * Z, before: (o.before ?? 0) * G * Z, after: (o.after ?? 0) * G * Z }
    for (const s of spans) { s.color ??= '#161a22'; s.size = s.size ? s.size * Z : o.size; s.face ??= o.face }
    const text = spans.map(s => s.text).join(''), dir = /\p{L}/u.test(text) ? direction(text) : rtl ? 'rtl' : 'ltr', flip = dir === 'rtl' || o.align === 'end', inset = o.indent ?? 0, id = block++
    const room = width - inset, L = set.lines(spans, room, dir), lead = 1 + ((o.lead ?? 1.38) - 1) * Math.min(1.5, .35 + G * .65)
    tree[id] = { tag: o.tag ?? 'P', list: o.mark ? o.list : undefined }
    L.forEach((l, i) => {
      const H = o.size * lead, y = H * .5 + o.size * .33, items = [], x = o.align === 'center' ? left + (width - l.w) / 2 : flip ? left + width - inset - l.w : left + inset
      if (!i && o.mark) { const b = set.lines([{ ...o.mark, size: (o.mark.size ?? 0) * Z || o.size, face: o.mark.face ?? o.face }], 99, dir)[0]; for (const r of b.runs) items.push({ ...r, x: flip ? left + width - (o.markAt ?? 0) - b.w : left + (o.markAt ?? 0), y, id, field: spans[0].field, bullet: true }) }
      for (const r of l.runs) items.push({ ...r, x: x + r.dx, y, id })
      // A line never stands alone: headings stay with what follows, the first two and the last two lines of a paragraph stay together.
      flow.push({ h: H, before: i ? 0 : o.before ?? 0, after: i === L.length - 1 ? o.after ?? 0 : 0, items, rule: !i && o.rule, fill: o.fill, under: i === L.length - 1 && o.under, keep: i < L.length - 1 ? i === 0 || i === L.length - 2 : !!o.keep })
    })
  }
  const top = D.draw({ r: resume, letter: look.letter, put, tidy, color, width, w, rtl, names: look.names ?? {}, measure: (text, face, size) => { const l = set.lines([{ text: tidy(text), face, size }], 1e6, 'ltr')[0]; return l ? l.w * Z : 0 }, head: () => flow.splice(0) })

  const pages = []; let page, y, last, used
  const rect = (x, y, w, h, c) => page.push({ box: true, x, y, w, h, color: c }), start = () => { pages.push(page = []); used = false; y = m.top; last = 0; if (D.page) for (const b of D.page({ w, h, color })) rect(...b) }
  start()
  if (top) { // the block of color some designs start with
    const H = top.lines.reduce((s, l) => s + l.h + l.before + l.after, top.pad[0] + top.pad[1]); rect(0, 0, w, H, top.color); y = top.pad[0]
    for (const l of top.lines) { y += l.before; for (const it of l.items) page.push({ ...it, y: it.y + y }); y += l.h + l.after } y = H + top.gap; last = 0; used = true
  }
  for (let i = 0; i < flow.length;) {
    let e = i; while (flow[e].keep && e < flow.length - 1) e++
    const group = flow.slice(i, e + 1), need = group.reduce((s, l, k) => s + l.h + (k ? Math.max(l.before, group[k - 1].after) : Math.max(l.before, last)), 0), tall = need > h - m.top - m.bottom
    if (y + need > h - m.bottom + .5 && (used && !tall)) start()
    for (const l of group) {
      if (tall && y + l.h > h - m.bottom) start()
      if (y > m.top || used) y += Math.max(l.before, last); if (l.rule) rect(left + (rtl ? width - (l.rule.w ?? width) : 0), y - l.rule.up * G * Z, l.rule.w ?? width, l.rule.h, l.rule.color)
      used = true; if (l.fill) rect(left - l.fill.x, y - l.fill.y * G, width + l.fill.x * 2, l.h + l.fill.y * 2 * G, l.fill.color)
      for (const it of l.items) page.push({ ...it, y: it.y + y }); y += l.h; if (l.under) rect(left, y + l.under.down * G * Z, width, l.under.h, l.under.color); last = l.after
    }
    i = e + 1
  }
  return { pages, w, h, want: [...set.want], lost: [...set.lost], tree, rtl, end: y, room: h - m.bottom, top: m.top }
}
