import test from 'node:test'
import assert from 'node:assert/strict'
import { deflateSync, deflateRawSync } from 'node:zlib'
import { linesOf } from '../src/file.mjs'
import { readResume } from '../src/read.mjs'

const bin = s => Buffer.from(s, 'latin1')
const utf = s => Buffer.from(s, 'utf8')
const concat = (...chunks) => Buffer.concat(chunks.map(x => typeof x === 'string' ? bin(x) : x))
const texts = result => result.lines.map(x => x.text)

function stream(data, extra = '') {
  if (typeof data === 'string') data = bin(data)
  return concat(`<< /Length ${data.length} ${extra} >>\nstream\n`, data, '\nendstream')
}

function pdf(objects, trailer = '') {
  const parts = [bin('%PDF-1.7\n%\xe2\xe3\xcf\xd3\n')]
  const offsets = [0]
  let length = parts[0].length
  for (const [index, value] of objects.entries()) {
    offsets.push(length)
    const part = concat(`${index + 1} 0 obj\n`, value, '\nendobj\n')
    length += part.length
    parts.push(part)
  }
  const rows = offsets.slice(1).map(x => String(x).padStart(10, '0') + ' 00000 n \n').join('')
  parts.push(bin(`xref\n0 ${offsets.length}\n0000000000 65535 f \n${rows}` +
    `trailer\n<< /Size ${offsets.length} /Root 1 0 R ${trailer} >>\nstartxref\n${length}\n%%EOF\n`))
  return Buffer.concat(parts)
}

const catalog = '<< /Type /Catalog /Pages 2 0 R >>'
const pages = '<< /Type /Pages /Kids [3 0 R] /Count 1 /MediaBox [0 0 612 792] /Resources << /Font << /F 4 0 R >> >> >>'
const page = '<< /Type /Page /Parent 2 0 R /Contents 5 0 R >>'
const font = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>'
const single = (content, face = font, extra = []) => pdf([
  catalog, pages, page, face, typeof content === 'string' ? stream(content) : content, ...extra,
])
const show = (text, x = 45, y = 740, size = 12) =>
  `BT /F ${size} Tf 1 0 0 1 ${x} ${y} Tm (${text}) Tj ET\n`

function withObjectStream(hybrid = false) {
  const parts = [bin('%PDF-1.7\n')]
  const offsets = new Map()
  function add(id, data) {
    offsets.set(id, parts.reduce((n, x) => n + x.length, 0))
    parts.push(concat(`${id} 0 obj\n`, data, '\nendobj\n'))
  }
  const header = `1 0 2 ${catalog.length + 1} 3 ${catalog.length + pages.length + 2} `
  const packed = bin(header + catalog + ' ' + pages + ' ' + page)
  add(4, font)
  add(5, stream(show('Packed resume')))
  add(6, stream(deflateSync(packed), `/Type /ObjStm /N 3 /First ${header.length} /Filter /FlateDecode`))
  const at = parts.reduce((n, x) => n + x.length, 0)
  const rows = Buffer.alloc(8 * 7)
  for (let id = 0; id < 8; id++) {
    const pos = id * 7
    const compressed = id >= 1 && id <= 3
    rows[pos] = id === 0 ? 0 : compressed ? 2 : 1
    rows.writeUInt32BE(compressed ? 6 : id === 7 ? at : offsets.get(id) || 0, pos + 1)
    rows.writeUInt16BE(compressed ? id - 1 : id === 0 ? 65535 : 0, pos + 5)
  }
  add(7, stream(deflateSync(rows), '/Type /XRef /Root 1 0 R /Size 8 /W [1 4 2] /Filter /FlateDecode'))
  let start = at
  if (hybrid) {
    start = parts.reduce((n, x) => n + x.length, 0)
    const table = [4, 5, 6, 7].map(id => String(offsets.get(id)).padStart(10, '0') + ' 00000 n \n').join('')
    parts.push(bin(`xref\n0 1\n0000000000 65535 f \n4 4\n${table}` +
      `trailer\n<< /Size 8 /Root 1 0 R /XRefStm ${at} >>\n`))
  }
  parts.push(bin(`startxref\n${start}\n%%EOF\n`))
  return Buffer.concat(parts)
}

function crc32(data) {
  let crc = 0xffffffff
  for (const b of data) {
    crc ^= b
    for (let i = 0; i < 8; i++) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0)
  }
  return (crc ^ 0xffffffff) >>> 0
}

function zip(files) {
  const local = [], central = []
  let offset = 0
  for (const [path, content, method = 0, declared] of files) {
    const name = utf(path)
    const data = typeof content === 'string' ? utf(content) : content
    const compressed = method === 8 ? deflateRawSync(data) : data
    const crc = crc32(data)
    const header = Buffer.alloc(30)
    header.writeUInt32LE(0x04034b50)
    header.writeUInt16LE(20, 4)
    header.writeUInt16LE(method, 8)
    header.writeUInt32LE(crc, 14)
    header.writeUInt32LE(compressed.length, 18)
    header.writeUInt32LE(declared ?? data.length, 22)
    header.writeUInt16LE(name.length, 26)
    local.push(header, name, compressed)
    const entry = Buffer.alloc(46)
    entry.writeUInt32LE(0x02014b50)
    entry.writeUInt16LE(20, 4)
    header.copy(entry, 6, 4, 30)
    entry.writeUInt32LE(offset, 42)
    central.push(entry, name)
    offset += header.length + name.length + compressed.length
  }
  const directory = Buffer.concat(central)
  const end = Buffer.alloc(22)
  end.writeUInt32LE(0x06054b50)
  end.writeUInt16LE(files.length, 8)
  end.writeUInt16LE(files.length, 10)
  end.writeUInt32LE(directory.length, 12)
  end.writeUInt32LE(offset, 16)
  return Buffer.concat([...local, directory, end])
}

const documentXml = body =>
  `<w:document xmlns:w="urn:word" xmlns:mc="urn:compat" xmlns:r="urn:rels"><w:body>${body}</w:body></w:document>`
const run = text => `<w:r><w:t>${text}</w:t></w:r>`
const paragraph = text => `<w:p>${run(text)}</w:p>`

test('classic PDF, inherited resources, font size, bold and bullet', async () => {
  const face = font.replace('/Helvetica', '/Helvetica-Bold')
  const result = await linesOf(single(show('Mira Vale', 45, 740, 22) + show('\\225 Built tools', 45, 700), face), 'wrong.txt')
  assert.equal(result.kind, 'pdf')
  assert.equal(result.trouble, '')
  assert.equal(result.pages, 1)
  assert.deepEqual(result.lines[0], {
    text: 'Mira Vale', size: 22, bold: true, gap: 0, bullet: false, page: 1,
  })
  assert.equal(result.lines[1].text, 'Built tools')
  assert.equal(result.lines[1].bullet, true)
  assert.ok(result.lines[1].gap > 0)
})

test('cross-reference stream and compressed page objects', async () => {
  for (const hybrid of [false, true]) {
    const result = await linesOf(withObjectStream(hybrid))
    assert.equal(result.trouble, '')
    assert.deepEqual(texts(result), ['Packed resume'])
  }
})

test('damaged startxref and damaged individual offset are rebuilt', async () => {
  const source = single(show('Recovered text')).toString('latin1')
  for (const damaged of [
    source.replace(/startxref\n\d+/, 'startxref\n999999'),
    source.replace(/\d{10} 00000 n /, '0000000001 00000 n '),
  ]) {
    const result = await linesOf(bin(damaged))
    assert.equal(result.trouble, '')
    assert.deepEqual(texts(result), ['Recovered text'])
  }
})

test('incremental trailer follows Prev and uses the newest object', async () => {
  const initial = single(show('Before'))
  const prev = initial.toString('latin1').match(/startxref\n(\d+)/)[1]
  const replacement = concat('5 0 obj\n', stream(show('After')), '\nendobj\n')
  const update = `xref\n5 1\n${String(initial.length).padStart(10, '0')} 00000 n \n` +
    `trailer\n<< /Size 6 /Prev ${prev} >>\nstartxref\n${initial.length + replacement.length}\n%%EOF\n`
  assert.deepEqual(texts(await linesOf(concat(initial, replacement, update))), ['After'])
})

test('Flate PNG and TIFF predictors', async () => {
  const raw = bin(show('Predictor'))
  for (const predictor of [12, 2]) {
    const encoded = predictor === 12 ? concat(Buffer.of(2), raw) : Buffer.from(raw)
    if (predictor === 2) {
      for (let i = encoded.length - 1; i > 0; i--) encoded[i] -= encoded[i - 1]
    }
    const content = stream(deflateSync(encoded),
      `/Filter /FlateDecode /DecodeParms << /Predictor ${predictor} /Columns ${raw.length} >>`)
    assert.deepEqual(texts(await linesOf(single(content))), ['Predictor'])
  }
})

test('bad zlib checksum retries the raw payload', async () => {
  const data = deflateSync(bin(show('Still readable')))
  data[data.length - 1] ^= 1
  const result = await linesOf(single(stream(data, '/Filter /FlateDecode')))
  assert.deepEqual(texts(result), ['Still readable'])
})

test('ASCIIHex, ASCII85, RunLength and LZW content filters', async () => {
  const content = bin(show('Filter'))
  let ascii85 = ''
  for (let offset = 0; offset < content.length; offset += 4) {
    const group = Buffer.alloc(4)
    const count = content.copy(group, 0, offset, offset + 4)
    let n = group.readUInt32BE(), digits = ''
    for (let i = 0; i < 5; i++) {
      digits = String.fromCharCode(33 + n % 85) + digits
      n = Math.floor(n / 85)
    }
    ascii85 += digits.slice(0, count + 1)
  }
  const codes = [256, ...content, 257]
  const bits = codes.map(x => x.toString(2).padStart(9, '0')).join('')
  const lzw = Buffer.alloc(Math.ceil(bits.length / 8))
  for (let i = 0; i < bits.length; i++) lzw[i >> 3] |= Number(bits[i]) << (7 - i % 8)
  for (const [filter, data] of [
    ['ASCIIHexDecode', bin(content.toString('hex') + '>')],
    ['ASCII85Decode', bin(ascii85 + '~>')],
    ['RunLengthDecode', concat(Buffer.of(content.length - 1), content, Buffer.of(128))],
    ['LZWDecode', lzw],
  ]) {
    const result = await linesOf(single(stream(data, `/Filter /${filter}`)))
    assert.deepEqual(texts(result), ['Filter'], filter)
  }
})

test('two-byte ToUnicode, array ranges, sequential ranges, ligature and surrogate pair', async () => {
  const map = `
    1 begincodespacerange <0000> <ffff> endcodespacerange
    2 beginbfchar <0001> <004d> <0002> <00660069> endbfchar
    2 beginbfrange
      <0003> <0004> [<0061> <D83DDE80>]
      <0005> <0006> <0041>
    endbfrange`
  const face = '<< /Type /Font /Subtype /Type0 /Encoding /Identity-H /ToUnicode 6 0 R >>'
  const content = 'BT /F 12 Tf 45 740 Td <000100020003000400050006> Tj ET'
  const result = await linesOf(single(content, face, [stream(map)]))
  assert.deepEqual(texts(result), ['Mfia🚀AB'])
  const unmapped = await linesOf(single(content, face.replace('/ToUnicode 6 0 R', '')))
  assert.equal(unmapped.trouble, 'picture')
})

test('Differences and TJ preserve word and tab gaps', async () => {
  const face = `<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica
    /Encoding << /BaseEncoding /WinAnsiEncoding /Differences [65 /Aacute /uni0066 /u1F680] >>
    /FirstChar 65 /Widths [500 500 500] >>`
  const content = 'BT /F 10 Tf 45 740 Td [(A) -300 (B) -2300 (C)] TJ ET'
  assert.deepEqual(texts(await linesOf(single(content, face))), ['Á f\t🚀'])
})

test('graphics state, text operators and duplicate drawing', async () => {
  const content = `
    q 1 0 0 1 20 0 cm
    BT /F 12 Tf 18 TL 0 Tc 0 Tw 100 Tz 0 Ts 25 740 Td
    (First) Tj (Second) ' 0 0 (Third) " 0 -18 TD (Fourth) Tj T* (Fifth) Tj ET Q
    ${show('First')}
    ${show('Off page', 900, 400)}`
  const result = await linesOf(single(content))
  assert.deepEqual(texts(result), ['First', 'Second', 'Third', 'Fourth', 'Fifth'])
})

test('form Matrix, inherited font and recursive form reference', async () => {
  const resources = pages.replace('/Font << /F 4 0 R >>', '/Font << /F 4 0 R >> /XObject << /Box 6 0 R >>')
  const form = stream(show('Box text', 0, 0) + '/Box Do',
    '/Type /XObject /Subtype /Form /BBox [0 0 200 100] /Matrix [1 0 0 1 45 710]')
  const result = await linesOf(pdf([catalog, resources, page, font, stream('/Box Do'), form]))
  assert.deepEqual(texts(result), ['Box text'])
})

test('two real columns read down each column, with the larger heading first', async () => {
  const source = [
    show('Skills', 40, 740, 14), show('Mira Vale', 260, 740, 22),
    show('Editing', 40, 710), show('Work experience', 260, 710, 14),
    show('Research', 40, 680), show('Technical Writer at Cedar Studio', 260, 680),
    show('Writing', 40, 650), show('Created a practical style guide', 260, 650),
  ].join('')
  const result = await linesOf(single(source))
  assert.deepEqual(texts(result), [
    'Mira Vale', 'Work experience', 'Technical Writer at Cedar Studio',
    'Created a practical style guide', 'Skills', 'Editing', 'Research', 'Writing',
  ])
})

test('narrow name column keeps priority and right-hand dates stay attached', async () => {
  const columns = [
    show('Mira Vale', 35, 740, 23), show('Professional experience', 250, 740, 14),
    show('Skills', 35, 710), show('Writer at Cedar Studio', 250, 710),
    show('Editing', 35, 680), show('Published an editorial guide', 250, 680),
  ].join('')
  assert.deepEqual(texts(await linesOf(single(columns))).slice(0, 3), ['Mira Vale', 'Skills', 'Editing'])
  const dated = [
    show('Writer', 40, 720), show('2020 - 2022', 450, 720),
    show('Editor', 40, 690), show('2022 - Present', 450, 690),
    show('Other details', 40, 660),
  ].join('')
  assert.deepEqual(texts(await linesOf(single(dated))), [
    'Writer\t2020 - 2022', 'Editor\t2022 - Present', 'Other details',
  ])
})

test('rotated page and visually stored Hebrew with Latin and numbers', async () => {
  const face = '<< /Type /Font /Subtype /Type0 /Encoding /Identity-H /ToUnicode 6 0 R >>'
  const map = `1 begincodespacerange <0000> <ffff> endcodespacerange
    1 beginbfrange <0000> <007f> <0000> endbfrange
    1 beginbfrange <05d0> <05ea> <05d0> endbfrange`
  const source = '2024 SQL םולש'
  const hex = [...source].map(c => c.charCodeAt(0).toString(16).padStart(4, '0')).join('')
  const content = `BT /F 12 Tf 0 1 -1 0 50 100 Tm <${hex}> Tj ET`
  const result = await linesOf(pdf([
    catalog, pages, page.replace('/Contents', '/Rotate 90 /Contents'), face, stream(content), stream(map),
  ]))
  assert.deepEqual(texts(result), ['שלום SQL 2024'])
})

test('picture PDF, locked PDF, page loop and cut-off input', async () => {
  const scan = await linesOf(single('q 100 0 0 100 0 0 cm Q'))
  assert.equal(scan.pages, 1)
  assert.equal(scan.trouble, 'picture')
  const locked = pdf([catalog, pages, page, font, stream(''), '<< /Filter /Standard /R 6 >>'], '/Encrypt 6 0 R')
  assert.equal((await linesOf(locked)).trouble, 'locked')
  const loop = pdf([catalog, '<< /Type /Pages /Count 1 /Kids [2 0 R] >>'])
  assert.equal((await linesOf(loop)).trouble, 'broken')
  const cut = single(show('Cut')).subarray(0, 75)
  assert.equal((await linesOf(cut)).trouble, 'broken')
})

test('Word styles inherit defaults, paragraph and character styles', async () => {
  const styles = `<w:styles xmlns:w="urn:word">
    <w:docDefaults><w:rPrDefault><w:rPr><w:sz w:val="22"/></w:rPr></w:rPrDefault></w:docDefaults>
    <w:style w:styleId="Base"><w:rPr><w:b/><w:sz w:val="32"/></w:rPr></w:style>
    <w:style w:styleId="Title"><w:basedOn w:val="Base"/></w:style>
    <w:style w:styleId="Small"><w:rPr><w:sz w:val="18"/><w:b w:val="0"/></w:rPr></w:style>
  </w:styles>`
  const body = `<w:p><w:pPr><w:pStyle w:val="Title"/></w:pPr>${run('Mira Vale')}</w:p>
    ${paragraph('Default size')}
    <w:p><w:r><w:rPr><w:rStyle w:val="Small"/></w:rPr><w:t>Small type</w:t></w:r></w:p>`
  const result = await linesOf(zip([
    ['word/document.xml', documentXml(body), 8],
    ['word/styles.xml', styles],
  ]), 'wrong.pdf')
  assert.equal(result.kind, 'docx')
  assert.equal(result.trouble, '')
  assert.deepEqual(result.lines.map(x => [x.text, x.size, x.bold]), [
    ['Mira Vale', 16, true], ['Default size', 11, false], ['Small type', 9, false],
  ])
})

test('Word lists, table order, tabs, breaks, headers and revisions', async () => {
  const numbering = `<w:numbering xmlns:w="urn:word">
    <w:abstractNum w:abstractNumId="2"><w:lvl w:ilvl="0"><w:numFmt w:val="bullet"/></w:lvl></w:abstractNum>
    <w:num w:numId="7"><w:abstractNumId w:val="2"/></w:num>
  </w:numbering>`
  const body = `<w:p><w:pPr><w:numPr><w:numId w:val="7"/></w:numPr></w:pPr>${run('List item')}</w:p>
    <w:tbl><w:tr><w:tc>${paragraph('A')}</w:tc><w:tc>${paragraph('B')}</w:tc></w:tr>
    <w:tr><w:tc>${paragraph('C')}</w:tc><w:tc>${paragraph('D')}</w:tc></w:tr></w:tbl>
    <w:p><w:del>${run('Deleted')}</w:del><w:ins>${run('Inserted')}</w:ins></w:p>
    <w:p><w:r><w:t>Left</w:t><w:tab/><w:t>Right</w:t><w:br/><w:t>Next line</w:t>
    <w:br w:type="page"/><w:t>Second page</w:t></w:r></w:p>`
  const result = await linesOf(zip([
    ['word/document.xml', documentXml(body)],
    ['word/numbering.xml', numbering, 8],
    ['word/header1.xml', `<w:hdr xmlns:w="urn:word">${paragraph('Header')}</w:hdr>`, 8],
  ]))
  assert.deepEqual(texts(result), [
    'Header', 'List item', 'A', 'B', 'C', 'D', 'Inserted', 'Left\tRight', 'Next line', 'Second page',
  ])
  assert.equal(result.lines[1].bullet, true)
  assert.equal(result.pages, 2)
  assert.equal(result.lines.at(-1).page, 2)
})

test('Word text box appears once, fallback and untrusted entities are skipped', async () => {
  const box = `<w:txbxContent>${paragraph('Only once')}</w:txbxContent>`
  const body = `<w:p><w:r><mc:AlternateContent><mc:Choice><w:drawing>${box}</w:drawing></mc:Choice>
    <mc:Fallback><w:pict>${box}</w:pict></mc:Fallback></mc:AlternateContent></w:r></w:p>
    ${paragraph('A &amp; B &#x2014; &#67; &untrusted;')}`
  const result = await linesOf(zip([['word/document.xml', documentXml(body), 8]]))
  assert.deepEqual(texts(result), ['Only once', 'A & B — C &untrusted;'])
})

test('Word hyperlinks keep visible labels and add safe hidden destinations', async () => {
  const body = `<w:p><w:hyperlink r:id="r1">${run('Email')}</w:hyperlink></w:p>
    <w:p><w:hyperlink r:id="r2">${run('example.com')}</w:hyperlink></w:p>
    <w:p><w:hyperlink r:id="r3">${run('Portfolio')}</w:hyperlink></w:p>
    <w:p><w:hyperlink r:id="r4">${run('Plain label')}</w:hyperlink></w:p>`
  const rels = `<Relationships>
    <Relationship Id="r1" Target="mailto:mira@example.com"/>
    <Relationship Id="r2" Target="https://example.com/"/>
    <Relationship Id="r3" Target="https://example.com/work"/>
    <Relationship Id="r4" Target="javascript:ignored"/>
  </Relationships>`
  const result = await linesOf(zip([
    ['word/document.xml', documentXml(body), 8],
    ['word/_rels/document.xml.rels', rels],
  ]))
  assert.deepEqual(texts(result), [
    'Email mira@example.com', 'example.com', 'Portfolio https://example.com/work', 'Plain label',
  ])
})

test('ZIP bounds, declared bomb, actual bomb, oversized file and unrelated archive', async () => {
  const declared = zip([['word/document.xml', '<x/>', 8, 61 * 1024 * 1024]])
  assert.equal((await linesOf(declared)).trouble, 'large')
  const expanded = Buffer.alloc(60 * 1024 * 1024 + 1, 65)
  const bomb = zip([['word/document.xml', expanded, 8, 12]])
  assert.equal((await linesOf(bomb)).trouble, 'large')
  assert.equal((await linesOf(new Uint8Array(15 * 1024 * 1024 + 1))).trouble, 'large')
  assert.equal((await linesOf(zip([['misc.txt', 'other']]))).trouble, 'unknown')
  assert.equal((await linesOf(bin('PK\x03\x04cut'))).trouble, 'broken')
})

test('UTF-8, marked UTF-16 in both orders and Windows-1252', async () => {
  const source = 'Renée Vale\r\n\r\n• Édition'
  const little = Buffer.from('\ufeff' + source, 'utf16le')
  const big = Buffer.from(little).swap16()
  const encoded = [utf(source), little, big, bin('Ren\xe9e Vale\r\n\r\n\x95 \xc9dition')]
  for (const bytes of encoded) {
    const result = await linesOf(bytes, 'misleading.docx')
    assert.equal(result.kind, 'txt')
    assert.equal(result.trouble, '')
    assert.deepEqual(texts(result), ['Renée Vale', 'Édition'])
    assert.equal(result.lines[1].gap, 1)
    assert.equal(result.lines[1].bullet, true)
  }
})

test('RTF removes destinations and formatting while retaining text', async () => {
  const data = bin(String.raw`{\rtf1\ansi{\fonttbl{\f0 Hidden font;}}\b\fs36 Mira Vale\b0\par\fs22 R\'e9sum\'e9\par\bullet\tab Editing\par\u233?}`)
  const result = await linesOf(data)
  assert.equal(result.kind, 'rtf')
  assert.deepEqual(texts(result), ['Mira Vale', 'Résumé', 'Editing', 'é'])
  assert.equal(result.lines[0].size, 18)
  assert.equal(result.lines[0].bold, true)
  assert.equal(result.lines[2].bullet, true)
})

test('legacy Word and unknown binary formats', async () => {
  const old = Buffer.from('d0cf11e0a1b11ae1', 'hex')
  assert.equal((await linesOf(old)).trouble, 'old-word')
  for (const data of [Buffer.of(0, 1, 2, 255), bin('\x89PNG\r\n\x1a\n'), Buffer.alloc(0), null]) {
    const result = await linesOf(data)
    assert.equal(result.kind, '')
    assert.equal(result.trouble, 'unknown')
  }
})

test('line and page limits', async () => {
  const long = await linesOf(utf('Line\n'.repeat(20_100)))
  assert.equal(long.lines.length, 20_000)
  const many = await linesOf(utf('Page\f'.repeat(80)))
  assert.equal(many.pages, 60)
  assert.equal(many.lines.length, 60)
})

test('a made-up PDF resume passes through readResume', async () => {
  const source = [
    show('Mira Vale', 45, 750, 24),
    show('mira@example.com', 45, 720),
    show('Work experience', 45, 675, 16),
    show('Technical Writer | Cedar Studio', 45, 650),
    show('2021 - Present', 45, 630),
    show('\\225 Wrote product guides', 45, 610),
    show('Skills', 45, 565, 16),
    show('Editing, Research, SQL', 45, 540),
  ].join('')
  const result = await linesOf(single(source))
  assert.equal(result.trouble, '')
  const { resume } = readResume(result.lines)
  assert.equal(resume.name, 'Mira Vale')
  assert.equal(resume.email, 'mira@example.com')
  assert.equal(resume.work.length, 1)
  assert.equal(resume.work[0].role, 'Technical Writer')
  assert.equal(resume.work[0].company, 'Cedar Studio')
  assert.equal(resume.work[0].start, '2021')
  assert.equal(resume.work[0].end, 'Present')
  assert.deepEqual(resume.work[0].bullets, ['Wrote product guides'])
  assert.deepEqual(resume.skills, ['Editing', 'Research', 'SQL'])
})
