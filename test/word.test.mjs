import test from 'node:test'
import assert from 'node:assert/strict'
import { inflateRawSync, crc32 } from 'node:zlib'
import { blank } from '../src/core.mjs'
import { toWord, toText } from '../src/word.mjs'

const decoder = new TextDecoder('utf-8', { fatal: true })

function unzip(bytes) {
  assert.ok(bytes instanceof Uint8Array)
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const short = offset => view.getUint16(offset, true)
  const long = offset => view.getUint32(offset, true)
  const end = bytes.length - 22
  assert.equal(long(end), 0x06054b50)
  const count = short(end + 10)
  assert.equal(short(end + 8), count)
  let index = long(end + 16)
  assert.equal(index + long(end + 12), end)
  const files = new Map()
  let next = 0
  for (let i = 0; i < count; i++) {
    assert.equal(long(index), 0x02014b50)
    const offset = long(index + 42)
    assert.equal(offset, next)
    assert.equal(long(offset), 0x04034b50)
    assert.equal(short(offset + 6), 0x0800)
    assert.equal(short(offset + 10), 0)
    assert.equal(short(offset + 12), 0x21)
    const method = short(offset + 8)
    assert.ok(method === 0 || method === 8)
    assert.equal(short(index + 10), method)
    const length = short(offset + 26)
    const name = decoder.decode(bytes.subarray(offset + 30, offset + 30 + length))
    assert.equal(short(index + 28), length)
    assert.equal(decoder.decode(bytes.subarray(index + 46, index + 46 + length)), name)
    const start = offset + 30 + length + short(offset + 28)
    next = start + long(offset + 18)
    const packed = bytes.subarray(start, next)
    const raw = method === 8 ? inflateRawSync(packed) : packed
    assert.equal(raw.length, long(offset + 22))
    assert.equal(raw.length, long(index + 24))
    assert.equal(packed.length, long(index + 20))
    assert.equal(crc32(raw), long(offset + 14))
    assert.equal(crc32(raw), long(index + 16))
    assert.ok(!files.has(name))
    files.set(name, decoder.decode(raw))
    index += 46 + length + short(index + 30) + short(index + 32)
  }
  assert.equal(next, long(end + 16))
  assert.equal(index, end)
  return files
}

function checkXml(xml) {
  assert.doesNotMatch(xml, /[^\u0009\u000a\u000d\u0020-\ud7ff\ue000-\ufffd\u{10000}-\u{10ffff}]/u)
  assert.doesNotMatch(xml, /&(?!(?:amp|lt|gt|quot|apos|#\d+|#x[\da-fA-F]+);)|\]\]>/)
  const declaration = /^<\?xml version="1\.0" encoding="UTF-8" standalone="yes"\?>/
  assert.match(xml, declaration)
  let pos = xml.match(declaration)[0].length
  let roots = 0
  const stack = []
  const token = /<\/?([A-Za-z_][\w.:-]*)([^<>]*)>|[^<]+/gy
  const attr = /\s+([A-Za-z_][\w.:-]*)="[^"<]*"/gy
  while (pos < xml.length) {
    token.lastIndex = pos
    const match = token.exec(xml)
    assert.ok(match, `Invalid XML at ${pos}`)
    pos = token.lastIndex
    const [whole, name, tail] = match
    if (!name) {
      if (!stack.length) assert.equal(whole.trim(), '')
      continue
    }
    if (whole.startsWith('</')) {
      assert.equal(tail.trim(), '')
      assert.equal(stack.pop(), name)
      continue
    }
    if (!stack.length) roots++
    const attributes = new Set()
    attr.lastIndex = 0
    let consumed = 0
    let item
    while ((item = attr.exec(tail))) {
      assert.ok(!attributes.has(item[1]))
      attributes.add(item[1])
      consumed = attr.lastIndex
    }
    const rest = tail.slice(consumed).trim()
    assert.ok(rest === '' || rest === '/', `Invalid attributes on ${name}`)
    if (rest !== '/') stack.push(name)
  }
  assert.equal(roots, 1)
  assert.deepEqual(stack, [])
}

function paragraphs(xml) {
  const entities = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" }
  return Array.from(xml.matchAll(/<w:p>(.*?)<\/w:p>/gs), ([, body]) => {
    const style = body.match(/<w:pStyle w:val="([^"]+)"/)?.[1]
    const text = Array.from(body.matchAll(/<w:t(?: [^>]*)?>(.*?)<\/w:t>/gs), match => match[1])
      .join('').replace(/&(amp|lt|gt|quot|apos);/g, (_, key) => entities[key])
    return [style, text]
  })
}

const person = {
  name: 'Mira Fern',
  headline: 'Garden designer',
  email: 'mira+garden@example.com',
  location: 'West Grove',
  website: 'https://example.com/mira?a=fern&b=leaf',
  summary: 'Designs quiet gardens.\nGrows native plants.',
  work: [
    {
      role: 'Designer', company: 'Fern Studio', location: 'Elm Park',
      start: '2021', end: 'Present', bullets: ['Planned a courtyard.', 'Led workshops.'],
    },
    { role: 'Assistant', company: 'Willow Works', end: '2020' },
  ],
  education: [{
    degree: 'Landscape design', school: 'Grove College', location: 'Oak Hill',
    start: '2015', end: '2018', bullets: ['Studied woodland gardens.'],
  }],
  skills: ['Planting', 'Drawing'],
  projects: [{
    name: 'Pocket garden', link: 'https://example.com/garden',
    description: 'A small garden.\nOpen to visitors.', bullets: ['Added a pond.'],
  }],
  custom: [
    { title: 'Awards', items: ['Green Leaf'] },
    { items: ['Volunteer guide'] },
    { title: 'Empty section', items: [] },
  ],
}

const expected = [
  ['Title', 'Mira Fern'],
  ['Subtitle', 'Garden designer'],
  ['Contact', 'mira+garden@example.com  ·  West Grove  ·  example.com/mira?a=fern&b=leaf'],
  ['Heading1', 'Summary'],
  ['Normal', 'Designs quiet gardens.'],
  ['Normal', 'Grows native plants.'],
  ['Heading1', 'Work experience'],
  ['Heading2', 'Designer'],
  ['Place', 'Fern Studio  ·  Elm Park  ·  2021 – Present'],
  ['ListBullet', 'Planned a courtyard.'],
  ['ListBullet', 'Led workshops.'],
  ['Heading2', 'Assistant'],
  ['Place', 'Willow Works  ·  2020'],
  ['Heading1', 'Education'],
  ['Heading2', 'Landscape design'],
  ['Place', 'Grove College  ·  Oak Hill  ·  2015 – 2018'],
  ['ListBullet', 'Studied woodland gardens.'],
  ['Heading1', 'Skills'],
  ['Normal', 'Planting, Drawing'],
  ['Heading1', 'Projects'],
  ['Heading2', 'Pocket garden'],
  ['Normal', 'example.com/garden'],
  ['Normal', 'A small garden.'],
  ['Normal', 'Open to visitors.'],
  ['ListBullet', 'Added a pond.'],
  ['Heading1', 'Awards'],
  ['ListBullet', 'Green Leaf'],
  ['Heading1', 'Additional information'],
  ['ListBullet', 'Volunteer guide'],
]

test('Word package has readable parts, ordered paragraphs and stable bytes', async () => {
  const first = await toWord(person)
  assert.deepEqual(await toWord(person), first)
  const files = unzip(first)
  assert.deepEqual([...files.keys()], [
    '[Content_Types].xml', '_rels/.rels', 'word/document.xml',
    'word/_rels/document.xml.rels', 'word/styles.xml', 'word/numbering.xml',
    'docProps/core.xml', 'docProps/app.xml',
  ])
  for (const xml of files.values()) checkXml(xml)
  const doc = files.get('word/document.xml')
  assert.deepEqual(paragraphs(doc), expected)
  assert.match(doc, /<w:t xml:space="preserve">  ·  <\/w:t>/)
  assert.doesNotMatch(doc, /<w:(?:tbl|txbxContent|headerReference|footerReference|fldSimple|instrText|drawing)\b/)
  assert.doesNotMatch(doc, /<w:(?:rFonts|color|sz|b|i)\b/)
  assert.match(files.get('_rels/.rels'), /officeDocument" Target="word\/document.xml"/)
  assert.match(files.get('[Content_Types].xml'), /wordprocessingml\.document\.main\+xml/)
  const core = files.get('docProps/core.xml')
  assert.match(core, /<dc:title>Mira Fern, resume<\/dc:title>/)
  assert.match(core, /<dc:creator>Mira Fern<\/dc:creator>/)
  assert.doesNotMatch(core, /created|modified/i)
  assert.match(files.get('docProps/app.xml'), /<Application>Alithm<\/Application>/)
})

test('paragraph styles, character styles and real bullet numbering', async () => {
  const files = unzip(await toWord(person, {
    text: { font: 'Example & Co', size: 10, lead: 14, color: '#123456' },
    name: { size: 26, align: 'center', bold: true },
    headline: { italic: true },
    contact: { color: '#efffff' },
    band: '#203040',
    head: {
      upper: true, before: 15, after: 6, fill: '#eeeeee',
      line: { size: 1.5, color: '#654321', side: 'top' },
    },
    role: { before: 7, bold: true },
    place: { italic: true },
    dates: { bold: true, italic: true, color: '#345678' },
    bullet: { indent: 20, before: 3, color: '#abcdef' },
  }))
  const styles = files.get('word/styles.xml')
  checkXml(styles)
  for (const id of ['Normal', 'Title', 'Subtitle', 'Contact', 'Heading1', 'Heading2', 'Place', 'ListBullet', 'Dates', 'Hyperlink']) {
    assert.ok(styles.includes(`w:styleId="${id}"`))
  }
  const style = id => styles.match(new RegExp(`w:styleId="${id}">(.*?)</w:style>`, 's'))[1]
  assert.match(style('Normal'), /Example &amp; Co/)
  assert.match(style('Normal'), /w:line="280"/)
  assert.match(style('Normal'), /<w:widowControl\/>/)
  assert.match(style('Title'), /w:val="52"/)
  assert.match(style('Title'), /<w:jc w:val="center"/)
  for (const id of ['Title', 'Subtitle', 'Contact']) {
    assert.match(style(id), /w:fill="203040"/)
    assert.match(style(id), /w:left="-1080" w:right="-1080"/)
  }
  for (const id of ['Heading1', 'Heading2']) assert.match(style(id), /<w:keepNext\/>/)
  assert.match(style('Heading1'), /<w:top w:val="single" w:sz="12" w:space="2" w:color="654321"/)
  assert.match(style('Heading1'), /w:fill="EEEEEE"/)
  assert.match(style('Heading1'), /<w:caps\/>/)
  assert.match(style('Heading1'), /w:before="300" w:after="120"/)
  assert.match(style('Heading2'), /w:before="140"/)
  assert.match(style('Place'), /<w:i\/>/)
  assert.match(style('Dates'), /w:val="345678"/)
  assert.match(files.get('word/document.xml'), /<w:rStyle w:val="Dates"/)
  assert.match(style('ListBullet'), /<w:keepLines\/>/)
  assert.match(style('ListBullet'), /<w:numId w:val="1"/)
  assert.match(style('ListBullet'), /w:before="60"/)
  const numbering = files.get('word/numbering.xml')
  assert.match(numbering, /<w:numFmt w:val="bullet"/)
  assert.match(numbering, /<w:lvlText w:val="•"/)
  assert.match(numbering, /<w:num w:numId="1"><w:abstractNumId w:val="0"/)
  assert.match(numbering, /w:left="400"/)
  assert.match(numbering, /w:val="ABCDEF"/)
  assert.match(files.get('word/_rels/document.xml.rels'), /numbering" Target="numbering.xml"/)
})

test('external relationships allow web addresses and plain email only', async () => {
  const files = unzip(await toWord(person))
  const rels = files.get('word/_rels/document.xml.rels')
  const doc = files.get('word/document.xml')
  assert.match(rels, /Target="mailto:mira\+garden@example\.com"/)
  assert.match(rels, /Target="https:\/\/example\.com\/mira\?a=fern&amp;b=leaf"/)
  assert.match(rels, /Target="https:\/\/example\.com\/garden"/)
  assert.equal((rels.match(/TargetMode="External"/g) || []).length, 3)
  const ids = [...doc.matchAll(/<w:hyperlink r:id="(rId\d+)"/g)]
  assert.equal(ids.length, 3)
  for (const [, id] of ids) {
    assert.ok(rels.includes(`Id="${id}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink"`))
  }
  const refused = [
    'javascript:alert(1)', 'https://example.com/"bad"', "https://example.com/'bad'",
    'https://example.com/a b', 'file:///garden', 'mailto:mira@example.com',
    'https://', 'data:text/plain,garden', 'https://example.com/\\bad',
  ]
  for (const value of refused) {
    const bad = unzip(await toWord({ website: value, projects: [{ link: value }] }))
    assert.doesNotMatch(bad.get('word/_rels/document.xml.rels'), /TargetMode="External"/)
    assert.doesNotMatch(bad.get('word/document.xml'), /<w:hyperlink/)
    assert.equal(paragraphs(bad.get('word/document.xml'))[0]?.[1] ?? '', value.replace(/^https?:\/\//, ''))
  }
  for (const email of ['mira fern@example.com', 'mira"@example.com', 'mira@example.com?subject=x', 'mira%0a@example.com']) {
    const bad = unzip(await toWord({ email }))
    assert.doesNotMatch(bad.get('word/_rels/document.xml.rels'), /TargetMode="External"/)
  }
  const http = unzip(await toWord({ website: 'http://example.com/fern' }))
  assert.match(http.get('word/_rels/document.xml.rels'), /Target="http:\/\/example.com\/fern"/)
})

test('hostile text stays text, invalid XML characters disappear and emoji survive', async () => {
  const value = 'Fern ]]> & <leaf> "green" \'oak\' 🌿\ud800!\udfff\ufffe\uffff'
  const visible = 'Fern ]]> & <leaf> "green" \'oak\' 🌿!'
  const resume = {
    name: value, summary: 'left\u0000\u0007right\n' + value,
    work: [{ role: value, bullets: [value] }],
    custom: [{ title: value, items: [value] }],
  }
  const files = unzip(await toWord(resume, {
    text: { font: 'A" & <B>\ud800' },
    names: { summary: 'About & <me>' },
  }))
  for (const xml of files.values()) checkXml(xml)
  const doc = files.get('word/document.xml')
  assert.match(doc, /\]\]&gt; &amp; &lt;leaf&gt;/)
  assert.equal(paragraphs(doc)[0][1], visible)
  assert.equal(paragraphs(doc)[1][1], 'About & <me>')
  assert.equal(paragraphs(doc)[2][1], 'left right')
  assert.equal(paragraphs(doc).at(-1)[1], visible)
  assert.match(files.get('docProps/core.xml'), /🌿!/)
  assert.match(files.get('word/styles.xml'), /A&quot; &amp; &lt;B&gt;/)
  assert.ok(toText(resume).includes(visible))
  assert.doesNotMatch(toText(resume), /[\ud800-\udfff\ufffe\uffff]/u)
})

test('empty, partial and malformed forms omit empty sections', async () => {
  for (const resume of [
    blank(), null, undefined, 42, { name: {}, work: 'wrong' },
    { custom: [{ title: 'Unused', items: [] }], skills: ['', '  '] },
    { summary: '\ud800', work: [{ company: '\ufffe' }] },
  ]) {
    const files = unzip(await toWord(resume, null))
    for (const xml of files.values()) checkXml(xml)
    assert.deepEqual(paragraphs(files.get('word/document.xml')), [])
    assert.equal(toText(resume), '\n')
  }
  const company = { work: [{ company: 'Fern Studio' }] }
  const files = unzip(await toWord(company))
  assert.deepEqual(paragraphs(files.get('word/document.xml')), [
    ['Heading1', 'Work experience'], ['Heading2', 'Fern Studio'],
  ])
  assert.equal(toText(company), 'WORK EXPERIENCE\nFern Studio\n')
  assert.equal(toText({ education: [{ school: 'Grove College', start: '2018' }] }),
    'EDUCATION\nGrove College\n2018\n')
  assert.equal(toText({ work: [{ bullets: ['Planted trees.'] }] }),
    'WORK EXPERIENCE\n- Planted trees.\n')
  const odd = { lang: 'bad locale!', text: { size: NaN, font: 3 }, margin: { top: Infinity } }
  assert.equal(toText(company, odd), 'WORK EXPERIENCE\nFern Studio\n')
  for (const xml of unzip(await toWord(company, odd)).values()) checkXml(xml)
})

test('sixty jobs retain every entry and the input stays unchanged', async () => {
  const resume = {
    work: Array.from({ length: 60 }, (_, i) => ({
      role: `Gardener ${i + 1}`, company: 'Fern Studio',
      bullets: [`Designed garden ${i + 1}.`, 'Planted trees.'],
    })),
  }
  const before = structuredClone(resume)
  const files = unzip(await toWord(resume))
  const doc = files.get('word/document.xml')
  checkXml(doc)
  const rows = paragraphs(doc)
  assert.equal(rows.filter(([style]) => style === 'Heading2').length, 60)
  assert.equal(rows.filter(([style]) => style === 'ListBullet').length, 120)
  assert.equal(rows[1][1], 'Gardener 1')
  assert.equal(rows.at(-4)[1], 'Gardener 60')
  assert.equal(rows.at(-2)[1], 'Designed garden 60.')
  assert.equal((toText(resume).match(/^Gardener /gm) || []).length, 60)
  assert.deepEqual(resume, before)
})

test('Letter and A4 dimensions and point margins are written in twips', async () => {
  for (const [paper, width, height] of [
    ['letter', 12240, 15840], ['a4', 11906, 16838],
  ]) {
    const files = unzip(await toWord(person, {
      paper, margin: { top: 36, bottom: 42.5, side: 50 },
    }))
    const doc = files.get('word/document.xml')
    assert.ok(doc.includes(`<w:pgSz w:w="${width}" w:h="${height}"/>`))
    assert.match(doc, /<w:pgMar w:top="720" w:right="1000" w:bottom="850" w:left="1000"/)
    assert.match(doc, /<\/w:sectPr><\/w:body><\/w:document>$/)
  }
})

test('plain text preserves reading order, typed lines, entry spacing and visible links', () => {
  const expectedText = [
    'Mira Fern',
    'Garden designer',
    'mira+garden@example.com  ·  West Grove  ·  example.com/mira?a=fern&b=leaf',
    '',
    'SUMMARY',
    'Designs quiet gardens.',
    'Grows native plants.',
    '',
    'WORK EXPERIENCE',
    'Designer',
    'Fern Studio  ·  Elm Park  ·  2021 – Present',
    '- Planned a courtyard.',
    '- Led workshops.',
    '',
    'Assistant',
    'Willow Works  ·  2020',
    '',
    'EDUCATION',
    'Landscape design',
    'Grove College  ·  Oak Hill  ·  2015 – 2018',
    '- Studied woodland gardens.',
    '',
    'SKILLS',
    'Planting, Drawing',
    '',
    'PROJECTS',
    'Pocket garden',
    'example.com/garden',
    'A small garden.',
    'Open to visitors.',
    '- Added a pond.',
    '',
    'AWARDS',
    '- Green Leaf',
    '',
    'ADDITIONAL INFORMATION',
    '- Volunteer guide',
    '',
  ]
  assert.equal(toText(person), expectedText.join('\n'))
  assert.equal(toText(person, { crlf: true }), expectedText.join('\r\n'))
  assert.equal(toText(blank(), { crlf: true }), '\r\n')
  assert.equal(toText({ summary: 'One\nTwo', custom: [{ items: ['Oak'] }] }, {
    lang: 'tr-TR', names: { summary: 'bilgi', more: 'diğer' },
  }), 'BİLGİ\nOne\nTwo\n\nDİĞER\n- Oak\n')
  const long = 'garden '.repeat(100).trim()
  assert.equal(toText({ summary: long }), `SUMMARY\n${long}\n`)
})

test('stored ZIP fallback works without CompressionStream', async t => {
  t.mock.property(globalThis, 'CompressionStream', undefined)
  const bytes = await toWord(person)
  assert.equal(new DataView(bytes.buffer, bytes.byteOffset).getUint16(8, true), 0)
  const files = unzip(bytes)
  assert.deepEqual(paragraphs(files.get('word/document.xml')), expected)
})
