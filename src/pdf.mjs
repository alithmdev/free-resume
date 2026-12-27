// Writes the pages from layout.mjs as a PDF: real letters, a reading order, headings, links, only the letters that are used.
const enc = new TextEncoder, num = n => +n.toFixed(3) + '', hex = (n, k = 4) => n.toString(16).toUpperCase().padStart(k, '0')
const utf16 = s => { let o = ''; for (let i = 0; i < s.length; i++) o += hex(s.charCodeAt(i)); return o }
const rgb = c => [1, 3, 5].map(i => num(parseInt(c.slice(i, i + 2), 16) / 255)).join(' ')
async function pack(bytes) { // the same packing as a zip file; every browser since 2023 has it, an older one gets a bigger file
  if (typeof CompressionStream === 'undefined') return null
  return new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer())
}

export async function toPdf({ pages, w, h, tree, rtl }, fonts, { title = 'Resume', author = '', lang = 'en', now = new Date } = {}) {
  const objects = [null], add = body => objects.push(body) - 1, hold = () => add(null), set = (id, body) => { objects[id] = body }
  const stream = async (bytes, dict = '') => { bytes = typeof bytes === 'string' ? enc.encode(bytes) : bytes; const z = await pack(bytes), b = z ?? bytes; return { dict: `<<${dict}${z ? '/Filter/FlateDecode' : ''}/Length ${b.length}>>`, bytes: b } }
  const catalog = hold(), root = hold(), struct = hold(), doc = hold(), parents = hold()

  // Every glyph gets one meaning. A glyph that stands for two different texts gets a second number, so copied text is always right.
  const used = new Map
  const code = (name, g, text) => { let u = used.get(name); if (!u) used.set(name, u = { id: hold(), short: 'F' + used.size, gids: new Set, codes: new Map, list: [0], texts: [''] }); u.gids.add(g); const k = g + '\n' + text; let c = u.codes.get(k); if (c === undefined) { c = u.list.length; u.list.push(g); u.texts.push(text); u.codes.set(k, c) } return c }

  const parts = tree.map(() => ({ kids: [], pages: new Set })), pageIds = pages.map(hold), numbers = []
  for (const [p, items] of pages.entries()) {
    let s = '', mc = 0; const marks = [], links = []
    for (const b of items) if (b.box) s += `/Artifact BMC ${rgb(b.color)} rg ${num(b.x)} ${num(h - b.y - b.h)} ${num(b.w)} ${num(b.h)} re f EMC\n`
    const texts = items.filter(i => !i.box); let open = null
    for (const it of texts) { // right-to-left runs go in from left to right, as other programs write them; readers turn them around
      if (open !== it.id) { if (open !== null) s += 'ET EMC\n'; s += `/${tree[it.id].tag} <</MCID ${mc}>> BDC BT\n`; parts[it.id].kids.push([pageIds[p], mc]); marks.push(it.id); mc++; open = it.id }
      const u = fonts[it.font]
      let run = '', from = it.x, x = it.x; const y = h - it.y, k = it.size
      const c0 = code(it.font, 0, ''), F = used.get(it.font).short; s += `/${F} ${num(k)} Tf ${rgb(it.color)} rg `
      const flush = () => { if (run) { s += `[<${run}>] TJ `; run = '' } }
      let level = null
      for (const g of it.glyphs) {
        const gx = it.x + g.x * k, gy = y + g.y * k, c = code(it.font, g.g, it.text.slice(g.i, g.i + g.n)), off = (gx - x) / k * 1000
        if (level !== gy) { flush(); s += `1 0 0 1 ${num(gx)} ${num(gy)} Tm `; level = gy } else if (Math.abs(off) > .4) run += `> ${num(-off)} <`
        run += hex(c); x = gx + u.width(g.g) * k // the reader moves on by the width of the glyph
      }
      flush(); s += '\n'
      if (it.href) { const l = links.at(-1); if (l && l.href === it.href && Math.abs(l.y - it.y) < 1) l.x2 = it.x + it.w; else links.push({ href: it.href, x: it.x, x2: it.x + it.w, y: it.y, k, id: it.id }) }
    }
    if (open !== null) s += 'ET EMC\n'
    const annots = links.map(l => { const id = hold(); parts[l.id].links = [...parts[l.id].links ?? [], [pageIds[p], id]]; return Object.assign(l, { ref: id }) })
    const content = add(await stream(s)); set(pageIds[p], { page: [content, annots, p] }); numbers.push([p, marks])
    for (const l of annots) set(l.ref, `<</Type/Annot/Subtype/Link/F 4/Border[0 0 0]/Rect[${num(l.x)} ${num(h - l.y - l.k * .25)} ${num(l.x2)} ${num(h - l.y + l.k * .8)}]/Contents ${str(l.href)}/A<</S/URI/URI(${l.href.replace(/[^\x21-\x7e]/gu, encodeURIComponent).replace(/[\\()]/g, '\\$&')})>>/StructParent @${l.ref}@>>`)
  }

  for (const [name, u] of used) {
    const f = fonts[name], file = add(await stream(f.cut(u.gids), '')), ps = 'RESUME+' + name.replace(/-b$/, '-Bold').replace(/-i$/, '-Italic').replace(/[^A-Za-z0-9-]/g, ''), map = new Uint8Array(u.list.length * 2); u.list.forEach((g, c) => { map[c * 2] = g >> 8; map[c * 2 + 1] = g & 255 })
    const desc = add(`<</Type/FontDescriptor/FontName/${ps}/Flags 4/FontBBox[${f.box.map(v => Math.round(v * 1000)).join(' ')}]/ItalicAngle ${/-i$/.test(name) ? -12 : 0}/Ascent ${Math.round(f.up * 1000)}/Descent ${Math.round(f.down * 1000)}/CapHeight ${Math.round(f.cap * 1000)}/StemV 80/FontFile2 ${file} 0 R>>`)
    const cid = add(`<</Type/Font/Subtype/CIDFontType2/BaseFont/${ps}/CIDSystemInfo<</Registry(Adobe)/Ordering(Identity)/Supplement 0>>/FontDescriptor ${desc} 0 R/DW 0/W[0[${u.list.map(g => num(f.width(g) * 1000)).join(' ')}]]/CIDToGIDMap ${add(await stream(map))} 0 R>>`)
    const rows = u.texts.map((t, c) => [c, t]).filter(([, t]) => t), chunks = []; for (let i = 0; i < rows.length; i += 100) chunks.push(rows.slice(i, i + 100))
    const uni = add(await stream(`/CIDInit /ProcSet findresource begin 12 dict begin begincmap /CIDSystemInfo <</Registry (Adobe) /Ordering (UCS) /Supplement 0>> def /CMapName /Adobe-Identity-UCS def /CMapType 2 def 1 begincodespacerange <0000> <FFFF> endcodespacerange\n${chunks.map(c => `${c.length} beginbfchar\n${c.map(([a, t]) => `<${hex(a)}> <${utf16(t)}>`).join('\n')}\nendbfchar`).join('\n')}\nendcmap CMapName currentdict /CMap defineresource pop end end`))
    set(u.id, `<</Type/Font/Subtype/Type0/BaseFont/${ps}/Encoding/Identity-H/DescendantFonts[${cid} 0 R]/ToUnicode ${uni} 0 R>>`)
  }

  // The tree of headings, paragraphs and lists, for screen readers and for programs that read resumes.
  const top = [], refs = []; let list = null, L = null
  tree.forEach((t, i) => {
    const p = parts[i]; if (!p.kids.length) return; const id = hold(); refs[i] = id
    const kid = ([pg, m]) => `<</Type/MCR/Pg ${pg} 0 R/MCID ${m}>>`, link = ([pg, a]) => { const l = add(`<</S/Link/P ${id} 0 R/K<</Type/OBJR/Obj ${a} 0 R/Pg ${pg} 0 R>>>>`); numbers.push([a, l]); return l + ' 0 R' }
    const kids = p.kids.map(kid).join('') + (p.links ?? []).map(link).join(' ')
    if (t.tag === 'LI') { if (list !== t.list) { list = t.list; L = { id: hold(), kids: [] }; top.push(L.id) } L.kids.push(id); const b = add(`<</S/LBody/P ${id} 0 R/K[${kids}]>>`); refs[i] = b; set(id, `<</S/LI/P ${L.id} 0 R/K[${b} 0 R]>>`); set(L.id, `<</S/L/P ${doc} 0 R/K[${L.kids.map(k => k + ' 0 R').join(' ')}]>>`) }
    else { list = null; top.push(id); set(id, `<</S/${t.tag}/P ${doc} 0 R/K[${kids}]>>`) }
  })
  const key = new Map; let next = pages.length; for (const [a] of numbers.slice(pages.length)) key.set(a, next++)
  set(parents, `<</Nums[${numbers.map(([a, v], i) => i < pages.length ? `${a}[${v.map(x => refs[x] + ' 0 R').join(' ')}]` : `${key.get(a)} ${v} 0 R`).join(' ')}]>>`)
  set(doc, `<</S/Document/P ${struct} 0 R/K[${top.map(k => k + ' 0 R').join(' ')}]>>`); set(struct, `<</Type/StructTreeRoot/K ${doc} 0 R/ParentTree ${parents} 0 R/ParentTreeNextKey ${next}>>`)
  const res = `/Resources<</Font<<${[...used.values()].map(u => `/${u.short} ${u.id} 0 R`).join('')}>>>>`
  for (const id of pageIds) { const [content, annots, p] = objects[id].page; set(id, `<</Type/Page/Parent ${root} 0 R/MediaBox[0 0 ${num(w)} ${num(h)}]${res}/Contents ${content} 0 R/StructParents ${p}/Tabs/S${annots.length ? `/Annots[${annots.map(a => a.ref + ' 0 R').join(' ')}]` : ''}>>`) }
  set(root, `<</Type/Pages/Count ${pages.length}/Kids[${pageIds.map(p => p + ' 0 R').join(' ')}]>>`)
  set(catalog, `<</Type/Catalog/Pages ${root} 0 R/StructTreeRoot ${struct} 0 R/MarkInfo<</Marked true>>/Lang(${lang})/ViewerPreferences<</DisplayDocTitle true${rtl ? '/Direction/R2L' : ''}>>>>`)
  const stamp = now.toISOString().replace(/[-:T]/g, '').slice(0, 14), info = add(`<</Title ${str(title)}/Author ${str(author)}/Creator(Alithm)/CreationDate(D:${stamp}Z)>>`)

  const out = []; let at = 0; const push = x => { const b = typeof x === 'string' ? enc.encode(x) : x; out.push(b); at += b.length }, where = []
  push('%PDF-1.7\n'); push(new Uint8Array([37, 226, 227, 207, 211, 10]))
  for (let i = 1; i < objects.length; i++) { const o = objects[i]; where[i] = at; push(`${i} 0 obj\n`); if (typeof o === 'string') push(o.replace(/@(\d+)@/g, (_, a) => key.get(+a))); else { push(o.dict + '\nstream\n'); push(o.bytes); push('\nendstream') } push('\nendobj\n') }
  const xref = at; push(`xref\n0 ${objects.length}\n0000000000 65535 f \n${where.slice(1).map(o => String(o).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<</Size ${objects.length}/Root ${catalog} 0 R/Info ${info} 0 R>>\nstartxref\n${xref}\n%%EOF\n`)
  const all = new Uint8Array(at); let p = 0; for (const b of out) { all.set(b, p); p += b.length } return all
}
const str = s => /^[\x20-\x7e]*$/.test(s) ? `(${s.replace(/[\\()]/g, '\\$&')})` : `<FEFF${utf16(s)}>`
