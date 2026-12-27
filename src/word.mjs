import { clean } from './core.mjs'

const encoder = new TextEncoder()
const declaration = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
const office = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'
const packaging = 'http://schemas.openxmlformats.org/package/2006/relationships'
const word = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main'
const separator = '  ·  '
const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }

function validText(value) {
  return typeof value === 'string'
    ? value.replace(/[^\u0009\u000a\u000d\u0020-\ud7ff\ue000-\ufffd\u{10000}-\u{10ffff}]/gu, '')
    : ''
}

const escape = value => validText(value).replace(/[&<>"']/g, c => entities[c])
const string = (value, fallback) => validText(value).trim() || fallback
const color = (value, fallback) => typeof value === 'string' && /^#[a-f\d]{6}$/i.test(value)
  ? value.slice(1).toUpperCase() : fallback
const number = (value, fallback, min = 0, max = 1584) =>
  Number.isFinite(value) ? Math.max(min, Math.min(max, value)) : fallback
const twips = points => Math.round(points * 20)
const flag = (value, fallback = false) => typeof value === 'boolean' ? value : fallback
const align = value => value === 'center' ? 'center' : 'left'

function language(value) {
  try {
    return typeof value === 'string' ? Intl.getCanonicalLocales(value)[0] || 'en-US' : 'en-US'
  } catch {
    return 'en-US'
  }
}

function options(look) {
  const l = look ?? {}
  const font = string(l.text?.font, 'Arial')
  const size = number(l.text?.size, 11, 1, 400)
  const ink = color(l.text?.color, '222222')
  const band = color(l.band, '')
  const front = band ? 'FFFFFF' : ink
  const a4 = l.paper === 'a4'
  const width = a4 ? 11906 : 12240
  const height = a4 ? 16838 : 15840
  const margin = {
    top: twips(number(l.margin?.top, 48, 0, height / 40 - 1)),
    bottom: twips(number(l.margin?.bottom, 48, 0, height / 40 - 1)),
    side: twips(number(l.margin?.side, 54, 0, width / 40 - 1)),
  }
  const face = (part, defaultSize, defaultColor = ink) => ({
    font: string(part?.font, font),
    size: number(part?.size, defaultSize, 1, 400),
    color: color(part?.color, defaultColor),
  })
  const line = l.head?.line
  return {
    lang: language(l.lang),
    crlf: l.crlf === true,
    width, height, margin, band,
    text: { font, size, color: ink, lead: number(l.text?.lead, size * 1.25, 1) },
    name: {
      ...face(l.name, 24, front),
      bold: flag(l.name?.bold, true), align: align(l.name?.align),
    },
    headline: {
      ...face(l.headline, 13, front),
      italic: flag(l.headline?.italic), align: align(l.headline?.align),
    },
    contact: { ...face(l.contact, 10, front), align: align(l.contact?.align) },
    head: {
      ...face(l.head, 13),
      bold: flag(l.head?.bold, true), upper: flag(l.head?.upper),
      before: number(l.head?.before, 12), after: number(l.head?.after, 4),
      fill: color(l.head?.fill, ''),
      line: line && typeof line === 'object' ? {
        side: line.side === 'top' ? 'top' : 'bottom',
        size: number(line.size, 0.75, 0.25, 12),
        color: color(line.color, '999999'),
      } : null,
    },
    role: {
      ...face(l.role, size + 0.5),
      bold: flag(l.role?.bold, true), before: number(l.role?.before, 8),
    },
    place: { ...face(l.place, size), italic: flag(l.place?.italic) },
    dates: {
      color: color(l.dates?.color, ink),
      bold: flag(l.dates?.bold), italic: flag(l.dates?.italic),
    },
    bullet: {
      color: color(l.bullet?.color, ink),
      indent: number(l.bullet?.indent, 18, 0, width / 20),
      before: number(l.bullet?.before, 2),
    },
    letter: l.letter && typeof l.letter === 'object' ? {
      ...Object.fromEntries(['date', 'subject', 'hello', 'bye', 'name'].map(k => [k, string(l.letter[k], '')])),
      ...Object.fromEntries(['to', 'body'].map(k => [k, (Array.isArray(l.letter[k]) ? l.letter[k] : []).map(x => string(x, '')).filter(Boolean)])),
    } : null,
    names: {
      summary: string(l.names?.summary, 'Summary'),
      work: string(l.names?.work, 'Work experience'),
      education: string(l.names?.education, 'Education'),
      skills: string(l.names?.skills, 'Skills'),
      projects: string(l.names?.projects, 'Projects'),
      more: string(l.names?.more, 'Additional information'),
    },
  }
}

function target(value, email = false) {
  if (!value || value !== validText(value) || /[\s<>"'\\]/u.test(value)) return ''
  if (email) {
    if (!/^[\p{L}\p{N}._+-]+@[\p{L}\p{N}-]+(?:\.[\p{L}\p{N}-]+)+$/u.test(value)) return ''
    if (value.startsWith('.') || value.includes('..') || value.includes('.@')) return ''
    return 'mailto:' + encodeURIComponent(value).replace(/%40/g, '@').replace(/%2B/g, '+')
  }
  if (!/^https?:\/\//i.test(value)) return ''
  try {
    const url = new URL(value)
    if (!url.hostname || !['http:', 'https:'].includes(url.protocol)) return ''
    return url.href
  } catch {
    return ''
  }
}

function part(value, style = '', href = '') {
  const text = validText(value).trim()
  return text ? { text, style, href } : null
}

const bare = /^[^\s@/:]+\.[^\s@/:]{2,}(?:\/\S*)?$/u
function link(value, email = false) {
  if (email) return part(value, '', target(value, true))
  const text = validText(value).trim()
  return part(text.replace(/^https?:\/\/(?:www\.)?|\/$/gi, ''), '', target(bare.test(text) ? 'https://' + text : text))
}

function joined(parts, glue = separator) {
  const result = []
  for (const item of parts.filter(Boolean)) {
    if (result.length) result.push({ text: glue })
    result.push(item)
  }
  return result
}

// Both downloads use the same sections, entries and paragraphs.
function content(r, o) {
  const groups = []
  const paragraph = (style, ...parts) => {
    const runs = parts.filter(Boolean)
    return runs.length ? { style, runs } : null
  }
  const lines = text => text.split('\n').map(line => paragraph('Normal', part(line)))
  const bullets = items => items.map(item => paragraph('ListBullet', part(item)))
  function group(rows) {
    const entries = rows.map(row => row.filter(Boolean)).filter(row => row.length)
    if (entries.length) groups.push(entries)
  }
  function section(title, rows) {
    const entries = rows.map(row => row.filter(Boolean)).filter(row => row.length)
    if (!entries.length) return
    entries[0].unshift(paragraph('Heading1', part(title)))
    groups.push(entries)
  }
  function dated(row, title, organization) {
    const first = part(title)
    const company = part(organization)
    const dates = [...new Set([row.start, row.end].map(s => validText(s).trim()))].filter(Boolean).join(' – ')
    return [
      paragraph('Heading2', first || company),
      paragraph('Place', ...joined([
        first && company, part(row.location), part(dates, 'Dates'),
      ])),
      ...bullets(row.bullets),
    ]
  }

  group([[
    paragraph('Title', part(r.name)),
    paragraph('Subtitle', part(r.headline)),
    paragraph('Contact', ...joined([
      link(r.email, true), part(r.phone), part(r.location), link(r.website),
    ])),
  ]])
  if (o.letter) {
    const l = o.letter, tight = L => L.map((x, i) => paragraph(i < L.length - 1 ? 'Normal' : 'Letter', part(x)))
    group([[paragraph('LetterDate', part(l.date))], tight(l.to), [paragraph('Heading2', part(l.subject))], [paragraph('Letter', part(l.hello))],
      ...l.body.map(x => [paragraph('Letter', part(x))]), [paragraph('LetterEnd', part(l.bye)), paragraph('LetterName', part(l.name))]])
    return groups
  }
  section(o.names.summary, [lines(r.summary)])
  section(o.names.work, r.work.map(row => dated(row, row.role, row.company)))
  section(o.names.education, r.education.map(row => dated(row, row.degree, row.school)))
  section(o.names.skills, [[paragraph('Normal', ...joined(r.skills.map(s => part(s)), ', '))]])
  section(o.names.projects, r.projects.map(project => [
    paragraph('Heading2', part(project.name)),
    paragraph('Normal', link(project.link)),
    ...lines(project.description),
    ...bullets(project.bullets),
  ]))
  for (const custom of r.custom) {
    section(string(custom.title, o.names.more), [bullets(custom.items)])
  }
  return groups
}

export function toText(resume, look) {
  const r = clean(resume)
  const o = options(look)
  const newline = o.crlf ? '\r\n' : '\n'
  const entries = content(r, o).flat()
  const text = entries.map(entry => entry.map(({ style, runs }) => {
    const line = runs.map(run => run.text).join('')
    if (style === 'Heading1') return line.toLocaleUpperCase(o.lang)
    return style === 'ListBullet' ? '- ' + line : line
  }).join(newline)).join(newline + newline)
  return text + newline
}

function runProperties(face) {
  const font = escape(face.font)
  const size = Math.round(face.size * 2)
  return `<w:rFonts w:ascii="${font}" w:hAnsi="${font}" w:eastAsia="${font}" w:cs="${font}"/>`
    + (face.bold ? '<w:b/><w:bCs/>' : '')
    + (face.italic ? '<w:i/><w:iCs/>' : '')
    + (face.upper ? '<w:caps/>' : '')
    + `<w:color w:val="${face.color}"/><w:sz w:val="${size}"/><w:szCs w:val="${size}"/>`
}

const shading = fill => fill ? `<w:shd w:val="clear" w:color="auto" w:fill="${fill}"/>` : ''
const spacing = (before, after, extra = '') =>
  `<w:spacing w:before="${twips(before)}" w:after="${twips(after)}"${extra}/>`

function styles(o) {
  const keep = '<w:keepNext/><w:keepLines/>'
  const h = o.head
  const border = h.line
    ? `<w:pBdr><w:${h.line.side} w:val="single" w:sz="${Math.round(h.line.size * 8)}" w:space="2" w:color="${h.line.color}"/></w:pBdr>`
    : ''
  const paragraph = (id, name, properties, face) =>
    `<w:style w:type="paragraph"${id === 'Normal' ? ' w:default="1"' : ''} w:styleId="${id}">`
    + `<w:name w:val="${name}"/>`
    + (id === 'Normal' ? '' : '<w:basedOn w:val="Normal"/>')
    + '<w:next w:val="Normal"/><w:qFormat/>'
    + `<w:pPr>${properties}</w:pPr><w:rPr>${runProperties(face)}</w:rPr></w:style>`
  const front = (face, after) => {
    const indent = o.band
      ? `<w:ind w:left="${-o.margin.side}" w:right="${-o.margin.side}" w:firstLine="${face.align === 'left' ? o.margin.side : 0}"/>`
      : ''
    // The same border on all three lines makes them one block, and lets the color reach the top of the paper.
    const edge = side => `<w:${side} w:val="single" w:sz="96" w:space="${side === 'top' ? 24 : 6}" w:color="${o.band}"/>`
    return keep + (o.band ? `<w:pBdr>${edge('top')}${edge('bottom')}</w:pBdr>` : '') + shading(o.band) + spacing(0, after, ' w:line="260" w:lineRule="auto"')
      + indent + `<w:jc w:val="${face.align}"/>`
  }
  const dates = o.dates
  return declaration + `<w:styles xmlns:w="${word}">`
    + '<w:docDefaults><w:rPrDefault><w:rPr>'
    + `<w:lang w:val="${escape(o.lang)}"/></w:rPr></w:rPrDefault>`
    + '<w:pPrDefault><w:pPr><w:widowControl/></w:pPr></w:pPrDefault></w:docDefaults>'
    + paragraph('Normal', 'Normal',
      '<w:widowControl/>' + spacing(0, 3, ` w:line="${twips(o.text.lead)}" w:lineRule="atLeast"`), o.text)
    + (o.letter ? [['Letter', 0, 9], ['LetterDate', o.band ? 26 : 22, 12], ['LetterEnd', 8, 6], ['LetterName', 0, 0]].map(([id, before, after]) => paragraph(id, id.replace(/(?<=r)(?=[A-Z])/, ' '),
      (id === 'LetterEnd' ? keep : '<w:widowControl/>') + spacing(before, after, ` w:line="${twips(o.text.lead * 1.06)}" w:lineRule="atLeast"`), id === 'LetterName' ? { ...o.text, bold: true } : o.text)).join('') : '')
    + paragraph('Title', 'Title', front(o.name, 3), o.name)
    + paragraph('Subtitle', 'Subtitle', front(o.headline, 3), o.headline)
    + paragraph('Contact', 'Contact', front(o.contact, 5), o.contact)
    + paragraph('Heading1', 'heading 1',
      keep + border + shading(h.fill) + spacing(h.before, h.after)
      + '<w:outlineLvl w:val="0"/>', h)
    + paragraph('Heading2', 'heading 2',
      keep + spacing(o.role.before, o.letter ? 8 : 2) + '<w:outlineLvl w:val="1"/>', o.role)
    + paragraph('Place', 'Place', spacing(0, 2), o.place)
    + paragraph('ListBullet', 'List Bullet',
      '<w:keepLines/><w:numPr><w:ilvl w:val="0"/><w:numId w:val="1"/></w:numPr>'
      + spacing(o.bullet.before, 0), o.text)
    + '<w:style w:type="character" w:default="1" w:styleId="DefaultParagraphFont">'
    + '<w:name w:val="Default Paragraph Font"/><w:semiHidden/></w:style>'
    + '<w:style w:type="character" w:styleId="Dates"><w:name w:val="Dates"/>'
    + '<w:basedOn w:val="DefaultParagraphFont"/><w:rPr>'
    + `<w:b w:val="${dates.bold ? 1 : 0}"/><w:i w:val="${dates.italic ? 1 : 0}"/>`
    + `<w:color w:val="${dates.color}"/></w:rPr></w:style>`
    + '<w:style w:type="character" w:styleId="Hyperlink"><w:name w:val="Hyperlink"/>'
    + '<w:basedOn w:val="DefaultParagraphFont"/><w:rPr><w:u w:val="none"/></w:rPr></w:style>'
    + '</w:styles>'
}

function numbering(o) {
  const indent = twips(o.bullet.indent)
  const hanging = Math.min(indent, 240)
  return declaration + `<w:numbering xmlns:w="${word}">`
    + '<w:abstractNum w:abstractNumId="0"><w:multiLevelType w:val="singleLevel"/>'
    + '<w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="bullet"/>'
    + '<w:pStyle w:val="ListBullet"/><w:suff w:val="tab"/><w:lvlText w:val="•"/>'
    + '<w:lvlJc w:val="left"/><w:pPr>'
    + `<w:tabs><w:tab w:val="num" w:pos="${indent}"/></w:tabs>`
    + `<w:ind w:left="${indent}" w:hanging="${hanging}"/></w:pPr>`
    + `<w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial"/><w:color w:val="${o.bullet.color}"/></w:rPr>`
    + '</w:lvl></w:abstractNum><w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num>'
    + '</w:numbering>'
}

function relationships(items) {
  return declaration + `<Relationships xmlns="${packaging}">`
    + items.map(({ type, path, external }, i) =>
      `<Relationship Id="rId${i + 1}" Type="${type}" Target="${escape(path)}"${external ? ' TargetMode="External"' : ''}/>`
    ).join('') + '</Relationships>'
}

function documentXml(groups, o, relations) {
  const links = new Map()
  function run({ text, style, href }) {
    const id = href ? 'Hyperlink' : style
    const properties = id ? `<w:rPr><w:rStyle w:val="${id}"/></w:rPr>` : ''
    const preserve = /^\s|\s$| {2}/u.test(text) ? ' xml:space="preserve"' : ''
    const body = `<w:r>${properties}<w:t${preserve}>${escape(text)}</w:t></w:r>`
    if (!href) return body
    if (!links.has(href)) {
      relations.push({ type: office + '/hyperlink', path: href, external: true })
      links.set(href, 'rId' + relations.length)
    }
    return `<w:hyperlink r:id="${links.get(href)}">${body}</w:hyperlink>`
  }
  const m = o.margin
  const page = (top, kind = '') => `<w:sectPr>${kind}<w:pgSz w:w="${o.width}" w:h="${o.height}"/>`
    + `<w:pgMar w:top="${top}" w:right="${m.side}" w:bottom="${m.bottom}" w:left="${m.side}" w:header="0" w:footer="0" w:gutter="0"/></w:sectPr>`
  // The block of color starts at the edge of the first page; the pages after it keep their margin.
  const all = groups.flat(2), front = o.band ? all.findLastIndex(p => ['Title', 'Subtitle', 'Contact'].includes(p.style)) : -1, split = front >= 0 && front < all.length - 1
  const paragraphs = all.map(({ style, runs }, i) =>
    `<w:p><w:pPr><w:pStyle w:val="${style}"/>${split && i === front ? page(0) : ''}</w:pPr>${runs.map(run).join('')}</w:p>`
  ).join('')
  return declaration + `<w:document xmlns:w="${word}" xmlns:r="${office}"><w:body>`
    + (paragraphs || '<w:p/>')
    + page(front >= 0 && !split ? 0 : m.top, split ? '<w:type w:val="continuous"/>' : '') + '</w:body></w:document>'
}

function properties(name, kind) {
  const author = escape(name)
  return declaration
    + '<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties"'
    + ' xmlns:dc="http://purl.org/dc/elements/1.1/">'
    + `<dc:title>${author ? author + ', ' + kind : kind}</dc:title>`
    + `<dc:creator>${author}</dc:creator></cp:coreProperties>`
}

function contentTypes() {
  const prefix = 'application/vnd.openxmlformats-officedocument.'
  return declaration + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
    + '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'
    + '<Default Extension="xml" ContentType="application/xml"/>'
    + `<Override PartName="/word/document.xml" ContentType="${prefix}wordprocessingml.document.main+xml"/>`
    + `<Override PartName="/word/styles.xml" ContentType="${prefix}wordprocessingml.styles+xml"/>`
    + `<Override PartName="/word/numbering.xml" ContentType="${prefix}wordprocessingml.numbering+xml"/>`
    + '<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>'
    + `<Override PartName="/docProps/app.xml" ContentType="${prefix}extended-properties+xml"/>`
    + '</Types>'
}

export async function toWord(resume, look) {
  const r = clean(resume)
  const o = options(look)
  const relations = [
    { type: office + '/styles', path: 'styles.xml' },
    { type: office + '/numbering', path: 'numbering.xml' },
  ]
  const document = documentXml(content(r, o), o, relations)
  return zip([
    ['[Content_Types].xml', contentTypes()],
    ['_rels/.rels', relationships([
      { type: office + '/officeDocument', path: 'word/document.xml' },
      { type: packaging + '/metadata/core-properties', path: 'docProps/core.xml' },
      { type: office + '/extended-properties', path: 'docProps/app.xml' },
    ])],
    ['word/document.xml', document],
    ['word/_rels/document.xml.rels', relationships(relations)],
    ['word/styles.xml', styles(o)],
    ['word/numbering.xml', numbering(o)],
    ['docProps/core.xml', properties(validText(r.name).trim(), o.letter ? 'cover letter' : 'resume')],
    ['docProps/app.xml', declaration
      + '<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties">'
      + '<Application>Alithm</Application></Properties>'],
  ])
}

const crcTable = Uint32Array.from({ length: 256 }, (_, n) => {
  for (let i = 0; i < 8; i++) n = (n >>> 1) ^ (n & 1 ? 0xedb88320 : 0)
  return n
})

function crc32(bytes) {
  let crc = 0xffffffff
  for (const byte of bytes) crc = (crc >>> 8) ^ crcTable[(crc ^ byte) & 255]
  return (crc ^ 0xffffffff) >>> 0
}

async function compress(bytes) {
  if (typeof CompressionStream === 'function') {
    try {
      const stream = new Blob([bytes]).stream().pipeThrough(new CompressionStream('deflate-raw'))
      return { method: 8, data: new Uint8Array(await new Response(stream).arrayBuffer()) }
    } catch {
      // Some browsers support deflate with a wrapper only.
    }
  }
  return { method: 0, data: bytes }
}

function concat(chunks) {
  const result = new Uint8Array(chunks.reduce((sum, chunk) => sum + chunk.length, 0))
  let offset = 0
  for (const chunk of chunks) {
    result.set(chunk, offset)
    offset += chunk.length
  }
  return result
}

function header(length) {
  const bytes = new Uint8Array(length)
  const view = new DataView(bytes.buffer)
  return {
    bytes,
    short: (offset, value) => view.setUint16(offset, value, true),
    long: (offset, value) => view.setUint32(offset, value, true),
  }
}

async function zip(files) {
  const local = [], central = []
  let offset = 0
  for (const [path, xml] of files) {
    const name = encoder.encode(path)
    const raw = encoder.encode(xml)
    const { method, data } = await compress(raw)
    const crc = crc32(raw)
    const entry = header(30)
    entry.long(0, 0x04034b50)
    entry.short(4, 20)
    entry.short(6, 0x0800)
    entry.short(8, method)
    entry.short(12, 0x0021) // 1980-01-01, midnight
    entry.long(14, crc)
    entry.long(18, data.length)
    entry.long(22, raw.length)
    entry.short(26, name.length)
    local.push(entry.bytes, name, data)

    const index = header(46)
    index.long(0, 0x02014b50)
    index.short(4, 20)
    index.bytes.set(entry.bytes.subarray(4, 30), 6)
    index.long(42, offset)
    central.push(index.bytes, name)
    offset += entry.bytes.length + name.length + data.length
  }
  const directory = concat(central)
  const end = header(22)
  end.long(0, 0x06054b50)
  end.short(8, files.length)
  end.short(10, files.length)
  end.long(12, directory.length)
  end.long(16, offset)
  return concat([...local, directory, end.bytes])
}
