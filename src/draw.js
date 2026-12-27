// Draws the pages of layout.mjs: as SVG on the screen, on a canvas for the 3D sheet.
export const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]), family = f => 'r-' + f.replace('/', '-')
const n = v => +v.toFixed(2), ghost = f => f?.startsWith('~')

export function svg(p, i, { plain = false, at = '', label = '' } = {}) {
  let s = `<svg viewBox="0 0 ${p.w} ${p.h}" ${label ? `role="img" aria-label="${esc(label)}"` : 'aria-hidden="true"'}>`, L = p.pages[i]
  for (const b of L) if (b.box) s += `<rect x="${b.x <= 0 ? -.6 : n(b.x)}" y="${b.y <= 0 ? -.6 : n(b.y)}" width="${b.x <= 0 ? n(b.w + 1.2) : n(b.w)}" height="${b.y <= 0 ? n(b.h + .6) : n(b.h)}" fill="${b.color}"/>`
  for (let k = 0; k < L.length;) {
    if (L[k].box) { k++; continue }
    const a = L[k], line = []; while (k < L.length && !L[k].box && L[k].id === a.id && L[k].y === a.y) line.push(L[k++])
    const f = (line.find(x => x.field) ?? a).field ?? '', x1 = Math.min(...line.map(x => x.x)), x2 = Math.max(...line.map(x => x.x + x.w))
    if (!plain) s += `<g data-go="${esc(f.replace('~', ''))}"${line.some(x => x.field === at) ? ' class="at"' : ''}><rect class="hit" x="${n(x1 - 4)}" y="${n(a.y - a.size * 1.02)}" width="${n(x2 - x1 + 8)}" height="${n(a.size * 1.36)}" rx="3"/>`
    for (const t of line) s += bar(t) ? `<rect x="${n(t.x)}" y="${n(t.y - t.size * .56)}" width="${n(t.w)}" height="${n(t.size * .5)}" rx="${n(t.size * .25)}" fill="${pale(t)}"/>`
      : `<text x="${n(t.x)}" y="${n(t.y)}" font-family="${family(t.font)}" font-size="${n(t.size)}" fill="${ghost(t.field) ? pale(t) : t.color}"${t.rtl ? ' direction="rtl" text-anchor="end" unicode-bidi="bidi-override"' : ''}${plain ? '' : ` data-f="${esc(t.field ?? '')}"`}>${esc(t.text)}</text>`
    if (!plain) s += '</g>'
  }
  return s + '</svg>'
}
// What is still to be written shows as pale bars. They are never part of the download.
const bar = t => ghost(t.field) && !t.field.endsWith('!'), pale = t => t.color === '#ffffff' ? '#ffffff52' : t.field.endsWith('!') ? '#b6bfd9' : '#e4e8f3'

export function paint(ctx, p, i, scale) {
  ctx.setTransform(scale, 0, 0, scale, 0, 0); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, p.w, p.h); ctx.textBaseline = 'alphabetic'; ctx.fontKerning = 'normal'; ctx.textRendering = 'geometricPrecision'
  for (const t of p.pages[i] ?? []) {
    if (t.box) { ctx.fillStyle = t.color; ctx.fillRect(t.x, t.y, t.w, t.h); continue }
    if (bar(t)) { ctx.fillStyle = pale(t); ctx.beginPath(); ctx.roundRect(t.x, t.y - t.size * .56, t.w, t.size * .5, t.size * .25); ctx.fill(); continue }
    ctx.fillStyle = ghost(t.field) ? pale(t) : t.color; ctx.font = `${t.size}px ${family(t.font)}`; ctx.direction = t.rtl ? 'rtl' : 'ltr'; ctx.textAlign = 'left'; ctx.fillText(t.text, t.x, t.y)
  }
}
