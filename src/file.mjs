const MAX_FILE = 15 * 1024 * 1024
const MAX_OUTPUT = 60 * 1024 * 1024
const MAX_LINES = 20_000
const MAX_PAGES = 60
const utf8 = new TextDecoder()
const western = new TextDecoder('windows-1252')
const roman = new TextDecoder('macintosh')
const byte = n => String.fromCharCode(n & 255)
const bytesOf = s => Uint8Array.from(s, c => c.charCodeAt(0))
const array = x => Array.isArray(x) ? x : []
const number = (x, fallback = 0) => Number.isFinite(x) ? x : fallback

function fail(reason = 'broken') {
  throw new Error(reason)
}

function binary(bytes) {
  let out = ''
  for (let i = 0; i < bytes.length; i += 8192) {
    out += String.fromCharCode(...bytes.subarray(i, i + 8192))
  }
  return out
}

function join(parts, length = parts.reduce((n, p) => n + p.length, 0)) {
  const out = new Uint8Array(length)
  let i = 0
  for (const part of parts) {
    out.set(part, i)
    i += part.length
  }
  return out
}

function budget() {
  let left = MAX_OUTPUT, steps = 4_000_000
  return {
    take(n) {
      if (!Number.isSafeInteger(n) || n < 0 || (left -= n) < 0) fail('large')
    },
    check(n) {
      if (!Number.isSafeInteger(n) || n < 0 || n > left) fail('large')
    },
    step(n = 1) {
      if ((steps -= n) < 0) fail('large')
    },
  }
}

async function inflate(data, limit, raw = false) {
  async function unpack(input, format) {
    const stream = new DecompressionStream(format)
    const writer = stream.writable.getWriter()
    const reader = stream.readable.getReader()
    const parts = []
    let length = 0, error = false
    const write = (async () => {
      try {
        for (let i = 0; i < input.length; i += 4096) {
          await writer.write(input.subarray(i, i + 4096))
        }
        await writer.close()
      } catch {
        error = true
      }
    })()
    try {
      for (;;) {
        const { done, value } = await reader.read()
        if (done) break
        limit.take(value.length)
        length += value.length
        parts.push(value)
      }
    } catch (e) {
      if (e.message === 'large') {
        await reader.cancel().catch(() => {})
        throw e
      }
      error = true
    }
    await write
    return { data: join(parts, length), error }
  }

  const first = await unpack(data, raw ? 'deflate-raw' : 'deflate')
  if (!first.error) return first.data
  if (!raw && data.length > 2) {
    const retry = await unpack(data.subarray(2, Math.max(2, data.length - 4)), 'deflate-raw')
    if (!retry.error || retry.data.length > first.data.length) return retry.data
    if (data.length > 6) {
      const partial = await unpack(data.subarray(2), 'deflate-raw')
      if (partial.data.length > first.data.length) return partial.data
    }
  }
  if (first.data.length && !raw) return first.data
  fail()
}

function output(kind) {
  const result = { kind, lines: [], pages: 0, trouble: '' }
  let chars = 0
  function add(text, size = 0, bold = false, gap = 0, bullet = false, page = 1, fresh = false, full = false) {
    if (page > MAX_PAGES || result.lines.length >= MAX_LINES) return
    result.pages = Math.max(result.pages, page)
    text = text.replace(/[\0-\x08\x0b-\x1f\x7f]/g, '').replace(/[\ufb00-\ufb06]/g, c => c.normalize('NFKC')).trim()
    const mark = text.match(/^(?:[•▪◦‣●·⁃○■◆►\uf0b7\uf0a7]|\p{Pd}(?=\s)|\*(?=\s))\s*/u)
    if (mark) {
      bullet = true
      text = text.slice(mark[0].length).trim()
    }
    if (!text) return
    if ((chars += text.length) > MAX_OUTPUT) fail('large')
    result.lines.push({
      text, size: Math.max(0, number(size)), bold: !!bold,
      gap: Math.max(0, number(gap)), bullet: !!bullet, page, ...fresh && { fresh }, ...full && { full },
    })
  }
  return { result, add }
}

function plain(text, out) {
  let gap = 0, page = 1, start = 0
  for (const match of text.matchAll(/\r\n|[\n\r\f\u2028\u2029]/g)) {
    const s = text.slice(start, match.index)
    if (s.trim()) {
      out.add(s, 0, false, gap, false, page)
      gap = 0
    } else gap++
    if (match[0] === '\f') {
      page++
      gap = 0
    }
    start = match.index + match[0].length
    if (page > MAX_PAGES || out.result.lines.length >= MAX_LINES) return
  }
  out.add(text.slice(start), 0, false, gap, false, page)
}

function rtf(source, out, limit) {
  const stack = []
  let state = { skip: false, bold: false, size: 0, uc: 1 }
  let text = '', bold = false, size = 0, gap = 0, page = 1, fallback = 0, bullet = false
  const ignored = new Set(('fonttbl colortbl stylesheet info pict object objdata filetbl ' +
    'listtable listoverridetable generator headerf footer footerf fldinst datastore xmlopen').split(' '))
  function append(s) {
    if (state.skip) return
    if (fallback) {
      fallback--
      return
    }
    text += s
    if (s.trim()) {
      bold ||= state.bold
      size = Math.max(size, state.size)
    }
  }
  function flush() {
    if (text.trim()) {
      out.add(text, size, bold, gap, bullet, page)
      gap = 0
    } else gap++
    text = ''
    size = 0
    bold = bullet = false
  }
  const control = /([a-zA-Z]+)(-?\d{1,10})? ?/y
  for (let i = 0; i < source.length && page <= MAX_PAGES && out.result.lines.length < MAX_LINES;) {
    const c = source[i++]
    if (c === '{') {
      if (stack.length >= 256) fail()
      stack.push(state)
      state = { ...state }
    } else if (c === '}') {
      state = stack.pop() || state
    } else if (c === '\\') {
      limit.step()
      control.lastIndex = i
      const m = control.exec(source)
      if (!m) {
        const symbol = source[i++]
        if (symbol === '*') state.skip = true
        else if (symbol === "'") {
          append(western.decode(Uint8Array.of(parseInt(source.slice(i, i + 2), 16))))
          i += 2
        } else if (symbol === '~') append(' ')
        else if (symbol === '_') append('-')
        else if ('{}\\'.includes(symbol)) append(symbol)
        continue
      }
      i = control.lastIndex
      const key = m[1], n = Number(m[2] ?? 1)
      if (key === 'bin') {
        i += Math.max(0, n)
        continue
      }
      if (ignored.has(key)) state.skip = true
      if (state.skip) continue
      if (key === 'par' || key === 'line' || key === 'row') flush()
      else if (key === 'page') {
        flush()
        page++
        gap = 0
      } else if (key === 'tab' || key === 'cell') append('\t')
      else if (key === 'b') state.bold = n !== 0
      else if (key === 'fs') state.size = n / 2
      else if (key === 'plain') state = { ...state, size: 0, bold: false }
      else if (key === 'uc') state.uc = Math.max(0, Math.min(n, 255))
      else if (key === 'u') {
        fallback = 0
        append(String.fromCharCode(n & 65535))
        fallback = state.uc
      } else if (key === 'bullet') append('•')
      else if (key === 'listtext' || key === 'pntext') {
        bullet = true
        state.skip = true
      } else if (key === 'emdash') append('—')
      else if (key === 'endash') append('–')
      else if (key === 'lquote' || key === 'rquote') append('’')
      else if (key === 'ldblquote' || key === 'rdblquote') append('"')
    } else if (c !== '\r' && c !== '\n') {
      append(western.decode(Uint8Array.of(c.charCodeAt(0))))
    }
  }
  flush()
}

function decodeText(bytes) {
  if (bytes[0] === 255 && bytes[1] === 254) return new TextDecoder('utf-16le').decode(bytes)
  if (bytes[0] === 254 && bytes[1] === 255) return new TextDecoder('utf-16be').decode(bytes)
  if (bytes.includes(0)) return null
  let controls = 0
  for (const b of bytes) {
    if (b < 32 && ![9, 10, 12, 13].includes(b)) controls++
  }
  if (controls > bytes.length / 100) return null
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes)
  } catch {
    return western.decode(bytes)
  }
}

export async function linesOf(bytes, name = '') {
  let kind = ''
  try {
    if (!(bytes instanceof Uint8Array)) fail('unknown')
    const head = binary(bytes.subarray(0, 16))
    if (head.startsWith('%PDF-')) kind = 'pdf'
    else if (head.startsWith('PK\x03\x04') || head.startsWith('PK\x05\x06')) kind = 'docx'
    else if (/^\{\\rtf\d/i.test(head)) kind = 'rtf'
    else if (head.startsWith('\xd0\xcf\x11\xe0\xa1\xb1\x1a\xe1')) {
      fail(bytes.length > MAX_FILE ? 'large' : 'old-word')
    }
    if (bytes.length > MAX_FILE) fail('large')
    if (!bytes.length) fail('unknown')
    const limit = budget()
    if (!kind) {
      if (/^(?:GIF8|\x89PNG|\xff\xd8\xff|RIFF|MZ\x90|\x1f\x8b|BZh|Rar!|7z\xbc\xaf)/.test(head)) fail('unknown')
      const text = decodeText(bytes)
      if (text == null) fail('unknown')
      kind = 'txt'
      const out = output(kind)
      plain(text, out)
      return out.result
    }
    const out = output(kind)
    if (kind === 'pdf') await pdf(bytes, out, limit)
    if (kind === 'docx') await word(bytes, out, limit)
    if (kind === 'rtf') rtf(binary(bytes), out, limit)
    return out.result
  } catch (e) {
    const trouble = ['unknown', 'old-word', 'locked', 'large'].includes(e?.message) ? e.message : 'broken'
    return { kind: trouble === 'unknown' ? '' : kind, lines: [], pages: 0, trouble }
  }
}

// ZIP and WordprocessingML

function zip(bytes, limit) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const u16 = i => view.getUint16(i, true)
  const u32 = i => view.getUint32(i, true)
  let end = bytes.length - 22
  const floor = Math.max(0, end - 65535)
  while (end >= floor && u32(end) !== 0x06054b50) end--
  if (end < floor || u16(end + 4) || u16(end + 6)) fail()
  const count = u16(end + 10), entries = new Map()
  let pos = u32(end + 16)
  if (pos + u32(end + 12) > end) fail()
  for (let i = 0; i < count; i++) {
    if (pos + 46 > end || u32(pos) !== 0x02014b50) fail()
    const length = u16(pos + 28)
    const path = utf8.decode(bytes.subarray(pos + 46, pos + 46 + length))
    const next = pos + 46 + length + u16(pos + 30) + u16(pos + 32)
    if (next > end) fail()
    if (/^word\/(?:document|styles|numbering|header\d*)\.xml$/.test(path) ||
        /^word\/_rels\/(?:document|header\d*)\.xml\.rels$/.test(path)) {
      entries.set(path, {
        flags: u16(pos + 8), method: u16(pos + 10), compressed: u32(pos + 20),
        length: u32(pos + 24), offset: u32(pos + 42),
      })
    }
    pos = next
  }
  const cache = new Map()
  async function read(path) {
    if (!entries.has(path)) return ''
    if (cache.has(path)) return cache.get(path)
    const e = entries.get(path), p = e.offset
    limit.check(e.length)
    if ((e.flags & 1) || u32(p) !== 0x04034b50) fail()
    const start = p + 30 + u16(p + 26) + u16(p + 28)
    if (start + e.compressed > end) fail()
    let data = bytes.subarray(start, start + e.compressed)
    if (e.method === 8) data = await inflate(data, limit, true)
    else if (e.method === 0) limit.take(data.length)
    else fail()
    if (data.length !== e.length) fail()
    const text = data[0] === 255 || data[0] === 254 ? decodeText(data) : utf8.decode(data)
    cache.set(path, text)
    return text
  }
  return { entries, read }
}

const entities = new Map([
  ['amp', '&'], ['lt', '<'], ['gt', '>'], ['quot', '"'], ['apos', "'"],
])

function unescapeXml(s) {
  return s.replace(/&(amp|lt|gt|quot|apos|#\d{1,8}|#x[\da-fA-F]{1,6});/g, (all, key) => {
    if (entities.has(key)) return entities.get(key)
    const n = key[1] === 'x' ? parseInt(key.slice(2), 16) : Number(key.slice(1))
    return n <= 0x10ffff && !(n >= 0xd800 && n <= 0xdfff) ? String.fromCodePoint(n) : '\ufffd'
  })
}

const local = s => s.slice(s.lastIndexOf(':') + 1)

function xml(source, limit) {
  const root = { tag: '', a: Object.create(null), children: [] }
  const stack = [root]
  let i = 0, skip = 0
  const attr = /([^\s=/>]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g
  while (i < source.length) {
    limit.step()
    const open = source.indexOf('<', i)
    if (open < 0) break
    const parent = stack.at(-1)
    if (!skip && open > i && (parent.tag === 't' || parent.tag === 'instrText')) {
      parent.text = (parent.text || '') + unescapeXml(source.slice(i, open))
    }
    if (source.startsWith('<!--', open) || source.startsWith('<![CDATA[', open)) {
      const comment = source.startsWith('<!--', open)
      const end = source.indexOf(comment ? '-->' : ']]>', open + 4)
      if (end < 0) break
      if (!comment && !skip && parent.tag === 't') {
        parent.text = (parent.text || '') + source.slice(open + 9, end)
      }
      i = end + 3
      continue
    }
    let end = open + 1, quote = ''
    for (; end < source.length; end++) {
      const c = source[end]
      if (quote) {
        if (c === quote) quote = ''
      } else if (c === "'" || c === '"') quote = c
      else if (c === '>') break
    }
    if (end >= source.length) break
    const token = source.slice(open + 1, end).trim()
    i = end + 1
    if (!token || token[0] === '!' || token[0] === '?') continue
    if (token[0] === '/') {
      if (skip) skip--
      else if (stack.length > 1) stack.pop()
      continue
    }
    const single = token.endsWith('/')
    const tag = local(token.match(/^[^\s/>]+/)?.[0] || '')
    if (skip || ['Fallback', 'del', 'moveFrom', 'delText', 'pPrChange', 'rPrChange'].includes(tag)) {
      if (!single) skip++
      continue
    }
    if (stack.length > 128 || token.length > 100_000) fail()
    const node = { tag, a: Object.create(null), children: [] }
    attr.lastIndex = 0
    for (const m of token.matchAll(attr)) {
      limit.step()
      node.a[local(m[1])] = unescapeXml(m[2] ?? m[3])
    }
    parent.children.push(node)
    if (!single) stack.push(node)
  }
  return root
}

const child = (node, tag) => node?.children.find(x => x.tag === tag)
const val = (node, tag) => child(node, tag)?.a.val
const enabled = node => node && !/^(?:0|false|off|no)$/i.test(node.a.val || '')

function* descendants(node, tag) {
  for (const x of node.children) {
    if (x.tag === tag) yield x
    yield* descendants(x, tag)
  }
}

function properties(node) {
  const style = {}
  if (!node) return style
  const run = child(node, 'rPr') || node
  const para = child(node, 'pPr') || node
  const b = child(run, 'b') || child(run, 'bCs')
  const size = Number(val(run, 'sz') ?? val(run, 'szCs'))
  if (b) style.bold = enabled(b)
  if (size > 0 && size < 4000) style.size = size / 2
  const num = child(para, 'numPr')
  if (num) {
    if (val(num, 'numId') != null) style.num = val(num, 'numId')
    if (val(num, 'ilvl') != null) style.level = val(num, 'ilvl')
  }
  const spacing = child(para, 'spacing')
  if (spacing?.a.before != null) style.before = number(+spacing.a.before)
  if (spacing?.a.after != null) style.after = number(+spacing.a.after)
  if (child(para, 'pageBreakBefore')) style.pageBreak = enabled(child(para, 'pageBreakBefore'))
  return style
}

function wordStyles(root, limit) {
  const defaults = child(child(root, 'styles'), 'docDefaults')
  const base = {
    ...properties(child(defaults, 'rPrDefault')),
    ...properties(child(defaults, 'pPrDefault')),
  }
  const definitions = new Map(), resolved = new Map()
  let normal = ''
  for (const style of descendants(root, 'style')) {
    definitions.set(style.a.styleId, style)
    if (style.a.type === 'paragraph' && /^(1|true|on)$/.test(style.a.default)) normal = style.a.styleId
  }
  function get(id, visiting = new Set()) {
    if (!id || !definitions.has(id) || visiting.has(id) || visiting.size >= 64) return {}
    if (resolved.has(id)) return resolved.get(id)
    limit.step()
    visiting.add(id)
    const node = definitions.get(id)
    const style = { ...get(val(node, 'basedOn'), visiting), ...properties(node) }
    resolved.set(id, style)
    return style
  }
  return { base, normal, get }
}

function numbering(root) {
  const abstract = new Map(), nums = new Map()
  for (const def of descendants(root, 'abstractNum')) {
    const levels = new Map()
    for (const level of def.children.filter(x => x.tag === 'lvl')) {
      levels.set(level.a.ilvl || '0', val(level, 'numFmt') || 'bullet')
    }
    abstract.set(def.a.abstractNumId, levels)
  }
  for (const num of descendants(root, 'num')) {
    const levels = new Map(abstract.get(val(num, 'abstractNumId')))
    for (const override of num.children.filter(x => x.tag === 'lvlOverride')) {
      const format = val(child(override, 'lvl'), 'numFmt')
      if (format) levels.set(override.a.ilvl || '0', format)
    }
    nums.set(num.a.numId, levels)
  }
  return style => !!style.num && style.num !== '0' &&
    nums.get(style.num)?.get(style.level || '0') !== 'none'
}

async function word(bytes, out, limit) {
  const archive = zip(bytes, limit)
  if (!archive.entries.has('word/document.xml')) fail('unknown')
  const load = async path => xml(await archive.read(path), limit)
  const styles = wordStyles(await load('word/styles.xml'), limit)
  const listed = numbering(await load('word/numbering.xml'))
  let page = 1, blank = 0, after = 0
  const full = () => page > MAX_PAGES || out.result.lines.length >= MAX_LINES

  async function part(path) {
    const root = await load(path)
    if (path === 'word/document.xml' && !child(root, 'document')) fail()
    const rels = await load(path.replace('word/', 'word/_rels/') + '.rels')
    const links = new Map()
    for (const rel of descendants(rels, 'Relationship')) {
      const target = rel.a.Target || ''
      if (/^(?:mailto:|https?:\/\/)/i.test(target) && !/[\0-\x1f]/.test(target)) {
        links.set(rel.a.Id, target.replace(/^mailto:/i, '').split('?subject=')[0])
      }
    }

    function walk(node) {
      if (full()) return
      if (node.tag === 'p') paragraph(node)
      else for (const c of node.children) walk(c)
    }

    function paragraph(p) {
      const pp = child(p, 'pPr')
      const style = {
        ...styles.base, ...styles.get(val(pp, 'pStyle') || styles.normal),
        ...properties(pp),
      }
      if (style.pageBreak && out.result.lines.length) {
        page++
        blank = after = 0
      }
      let text = '', size = 0, bold = false, bullet = listed(style)
      let first = true, emitted = false
      function flush(force = false) {
        if (text.trim()) {
          const gap = first ? blank + Math.max(after, style.before || 0) / (20 * (size || style.size || 12)) : 0
          out.add(text, size || style.size, bold, gap, bullet, page)
          blank = 0
          first = bullet = false
          emitted = true
        } else if (force) blank++
        text = ''
        size = 0
        bold = false
      }
      function append(s, run) {
        if (!s) return
        if (text.length + s.length > MAX_OUTPUT) fail('large')
        text += s
        if (s.trim()) {
          size = Math.max(size, run.size || 0)
          bold ||= !!run.bold
        }
      }
      function visit(node, run) {
        if (full()) return
        limit.step()
        switch (node.tag) {
          case 'pPr': case 'rPr': case 'instrText': return
          case 'p':
            flush()
            paragraph(node)
            emitted = true
            return
          case 'r': {
            const rp = child(node, 'rPr')
            run = { ...style, ...styles.get(val(rp, 'rStyle')), ...properties(rp) }
            if (enabled(child(rp, 'vanish'))) return
            break
          }
          case 't': append(node.text, run); return
          case 'tab': append('\t', run); return
          case 'noBreakHyphen': append('-', run); return
          case 'sym': {
            const code = parseInt(node.a.char, 16)
            if (Number.isFinite(code)) append(String.fromCharCode(code), run)
            return
          }
          case 'br': case 'cr': case 'lastRenderedPageBreak':
            flush(true)
            if (node.a.type === 'page' || node.tag === 'lastRenderedPageBreak') {
              page++
              blank = after = 0
            }
            return
          case 'hyperlink': {
            const start = text.length
            for (const c of node.children) visit(c, run)
            const target = links.get(node.a.id)
            if (target) {
              const shown = text.slice(start).toLowerCase()
              const address = target.replace(/^https?:\/\//i, '').replace(/\/$/, '').toLowerCase()
              if (!shown.includes(address)) append((text && !/\s$/.test(text) ? ' ' : '') + target, run)
            }
            return
          }
        }
        for (const c of node.children) visit(c, run)
      }
      for (const c of p.children) visit(c, style)
      flush()
      if (!emitted) blank++
      after = style.after || 0
    }
    walk(root)
  }

  const headers = [...archive.entries.keys()].filter(x => /^word\/header\d*\.xml$/.test(x)).sort()
  for (const path of headers) {
    if (full()) break
    await part(path)
  }
  if (!full()) await part('word/document.xml')
  out.result.pages = Math.min(page, MAX_PAGES)
}

// PDF token reader. Strings retain their original bytes until a font decodes them.

const white = c => c === '\0' || c === '\t' || c === '\n' || c === '\f' || c === '\r' || c === ' '
const delimiter = c => !c || white(c) || '()<>[]{}/%'.includes(c)
const ref = x => x && typeof x === 'object' && Number.isInteger(x.ref)
const str = x => x && typeof x === 'object' && typeof x.str === 'string'
const dict = x => x && typeof x === 'object' && Object.getPrototypeOf(x) === null
const nameOf = x => typeof x === 'string' && x[0] === '/' ? x.slice(1) : ''

function hexBytes(s) {
  let out = '', high = -1
  for (let i = 0; i < s.length; i++) {
    const n = parseInt(s[i], 16)
    if (!Number.isFinite(n)) continue
    if (high < 0) high = n
    else {
      out += byte(high * 16 + n)
      high = -1
    }
  }
  if (high >= 0) out += byte(high * 16)
  return out
}

class Parser {
  constructor(source, limit, pos = 0) {
    this.s = source
    this.i = pos
    this.limit = limit
  }

  skip() {
    const s = this.s
    while (this.i < s.length) {
      if (white(s[this.i])) this.i++
      else if (s[this.i] === '%') {
        while (this.i < s.length && s[this.i] !== '\r' && s[this.i] !== '\n') this.i++
      } else break
    }
  }

  word() {
    this.skip()
    const start = this.i
    while (this.i < this.s.length && !delimiter(this.s[this.i])) this.i++
    return this.s.slice(start, this.i)
  }

  value(depth = 0, references = true) {
    this.limit.step()
    if (depth > 64) fail()
    this.skip()
    const s = this.s
    if (this.i >= s.length) return undefined
    const c = s[this.i++]
    if (c === '/') {
      const start = this.i
      while (this.i < s.length && !delimiter(s[this.i])) this.i++
      return '/' + s.slice(start, this.i).replace(/#([\da-fA-F]{2})/g, (_, n) => byte(parseInt(n, 16)))
    }
    if (c === '(') {
      let out = '', nesting = 1
      while (this.i < s.length) {
        let x = s[this.i++]
        if (x === '\\') {
          if (this.i >= s.length) break
          x = s[this.i++]
          if (x === '\r' || x === '\n') {
            if (x === '\r' && s[this.i] === '\n') this.i++
            continue
          }
          if (x >= '0' && x <= '7') {
            let octal = x
            for (let k = 0; k < 2 && /[0-7]/.test(s[this.i]); k++) octal += s[this.i++]
            x = byte(parseInt(octal, 8))
          } else x = ({ n: '\n', r: '\r', t: '\t', b: '\b', f: '\f' })[x] ?? x
        } else if (x === '(') nesting++
        else if (x === ')' && --nesting === 0) return { str: out }
        else if (x === '\r') {
          if (s[this.i] === '\n') this.i++
          x = '\n'
        }
        out += x
      }
      fail()
    }
    if (c === '<' && s[this.i] !== '<') {
      const end = s.indexOf('>', this.i)
      if (end < 0) fail()
      const value = hexBytes(s.slice(this.i, end))
      this.i = end + 1
      return { str: value }
    }
    if (c === '<') {
      this.i++
      const out = Object.create(null)
      for (;;) {
        this.skip()
        if (s.startsWith('>>', this.i)) {
          this.i += 2
          return out
        }
        if (s[this.i] !== '/') fail()
        const key = this.value(depth + 1, false)
        const value = this.value(depth + 1, references)
        if (value === undefined) fail()
        out[key.slice(1)] = value
      }
    }
    if (c === '[') {
      const out = []
      for (;;) {
        this.skip()
        if (s[this.i] === ']') {
          this.i++
          return out
        }
        const value = this.value(depth + 1, references)
        if (value === undefined || out.length >= 500_000) fail()
        out.push(value)
      }
    }
    if (delimiter(c)) return c
    this.i--
    const token = this.word()
    if (/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(token)) {
      const n = Number(token)
      if (!Number.isFinite(n)) fail()
      if (references && Number.isSafeInteger(n) && n >= 0) {
        const saved = this.i
        this.skip()
        if (s[this.i] >= '0' && s[this.i] <= '9') {
          const generation = this.word()
          if (/^\d{1,5}$/.test(generation) && this.word() === 'R') return { ref: n, gen: +generation }
        }
        this.i = saved
      }
      return n
    }
    if (token === 'true') return true
    if (token === 'false') return false
    if (token === 'null') return null
    return token
  }
}

function indirect(s, offset, limit) {
  if (!Number.isSafeInteger(offset) || offset < 0 || offset >= s.length) fail()
  const p = new Parser(s, limit, offset)
  const id = p.word(), generation = p.word()
  if (!/^\d{1,10}$/.test(id) || !/^\d{1,5}$/.test(generation) || p.word() !== 'obj') fail()
  const value = p.value()
  if (value === undefined) fail()
  const item = { id: +id, gen: +generation, value }
  p.skip()
  if (dict(value) && s.startsWith('stream', p.i)) {
    p.i += 6
    while (s[p.i] === ' ' || s[p.i] === '\t') p.i++
    if (s[p.i] === '\r') p.i++
    if (s[p.i] === '\n') p.i++
    const start = p.i
    let end = start + number(value.Length, -1)
    if (end < start || !/^[\r\n]{0,2}endstream/.test(s.slice(end, end + 12))) {
      end = s.indexOf('endstream', start)
      if (end < 0) fail()
      if (s[end - 1] === '\n') end--
      if (s[end - 1] === '\r') end--
    }
    item.start = start
    item.end = end
    p.i = s.indexOf('endstream', end) + 9
  }
  p.skip()
  item.next = p.i + (s.startsWith('endobj', p.i) ? 6 : 0)
  return item
}

function predictor(data, options) {
  const pred = number(options?.Predictor, 1)
  if (pred <= 1) return data
  const colors = number(options.Colors, 1), bits = number(options.BitsPerComponent, 8)
  const columns = number(options.Columns, 1)
  if (![1, 2, 4, 8, 16].includes(bits) || !Number.isSafeInteger(columns) ||
      !Number.isSafeInteger(colors) || columns < 1 || colors < 1 || colors > 256) fail()
  const width = Math.ceil(columns * colors * bits / 8)
  if (!Number.isSafeInteger(width) || width > MAX_OUTPUT) fail('large')
  if (pred === 2) {
    const mask = (1 << bits) - 1
    for (let start = 0; start + width <= data.length; start += width) {
      const prev = new Uint32Array(colors)
      for (let j = 0; j < columns * colors; j++) {
        const i = start + Math.floor(j * bits / 8)
        const shift = 8 - bits - (j * bits % 8)
        const raw = bits === 16 ? data[i] * 256 + data[i + 1] : (data[i] >> shift) & mask
        const value = (raw + prev[j % colors]) & mask
        prev[j % colors] = value
        if (bits === 16) {
          data[i] = value >> 8
          data[i + 1] = value
        } else data[i] = (data[i] & ~(mask << shift)) | (value << shift)
      }
    }
    return data
  }
  if (pred < 10 || pred > 15) fail()
  const pixel = Math.ceil(colors * bits / 8)
  let read = 0, write = 0
  while (read < data.length) {
    const mode = data[read++]
    if (mode > 4) fail()
    const row = write
    for (let x = 0; x < width && read < data.length; x++) {
      const a = x >= pixel ? data[write - pixel] : 0
      const b = row >= width ? data[write - width] : 0
      const c = row >= width && x >= pixel ? data[write - width - pixel] : 0
      let add = 0
      if (mode === 1) add = a
      if (mode === 2) add = b
      if (mode === 3) add = (a + b) >> 1
      if (mode === 4) {
        const p = a + b - c
        const da = Math.abs(p - a), db = Math.abs(p - b), dc = Math.abs(p - c)
        add = da <= db && da <= dc ? a : db <= dc ? b : c
      }
      data[write++] = data[read++] + add
    }
  }
  return data.subarray(0, write)
}

function expand(data, filter, options, limit) {
  const chunks = []
  let chunk = new Uint8Array(8192), used = 0, total = 0
  function put(value) {
    if (used === chunk.length) {
      limit.take(used)
      chunks.push(chunk)
      total += used
      chunk = new Uint8Array(8192)
      used = 0
    }
    chunk[used++] = value
  }
  if (filter === 'ASCIIHexDecode' || filter === 'AHx') {
    let high = -1
    for (const b of data) {
      if (b === 62) break
      const n = parseInt(byte(b), 16)
      if (!Number.isFinite(n)) continue
      if (high < 0) high = n
      else {
        put(high * 16 + n)
        high = -1
      }
    }
    if (high >= 0) put(high * 16)
  } else if (filter === 'ASCII85Decode' || filter === 'A85') {
    let count = 0, value = 0
    function emit(n) {
      for (let i = 0; i < n; i++) put(value >>> (24 - 8 * i))
      value = count = 0
    }
    for (let i = data[0] === 60 && data[1] === 126 ? 2 : 0; i < data.length; i++) {
      const b = data[i]
      if (b === 126) break
      if (b === 122 && !count) {
        emit(4)
        continue
      }
      if (b < 33 || b > 117) continue
      value = value * 85 + b - 33
      if (++count === 5) emit(4)
    }
    if (count > 1) {
      const n = count - 1
      while (count++ < 5) value = value * 85 + 84
      emit(n)
    }
  } else if (filter === 'RunLengthDecode' || filter === 'RL') {
    for (let i = 0; i < data.length;) {
      const b = data[i++]
      if (b === 128) break
      if (b < 128) {
        for (let n = 0; n <= b && i < data.length; n++) put(data[i++])
      } else {
        if (i >= data.length) break
        const value = data[i++]
        for (let n = 0; n < 257 - b; n++) put(value)
      }
    }
  } else if (filter === 'LZWDecode' || filter === 'LZW') {
    const table = Array.from({ length: 256 }, (_, i) => byte(i))
    let bit = 0, width = 9, next = 258, previous = ''
    const early = options?.EarlyChange === 0 ? 0 : 1
    while (bit + width <= data.length * 8) {
      let code = 0
      for (let i = 0; i < width; i++, bit++) {
        code = code * 2 + ((data[bit >> 3] >> (7 - bit % 8)) & 1)
      }
      if (code === 257) break
      if (code === 256) {
        width = 9
        next = 258
        previous = ''
        continue
      }
      const entry = code < next ? table[code] : code === next && previous ? previous + previous[0] : ''
      if (!entry) break
      for (let i = 0; i < entry.length; i++) put(entry.charCodeAt(i))
      if (previous && next < 4096) {
        table[next++] = previous + entry[0]
        if (next + early === 1 << width && width < 12) width++
      }
      previous = entry
    }
  } else fail()
  limit.take(used)
  chunks.push(chunk.subarray(0, used))
  return join(chunks, total + used)
}

async function filters(data, d, limit) {
  const names = Array.isArray(d.Filter) ? d.Filter : d.Filter ? [d.Filter] : []
  const params = Array.isArray(d.DecodeParms) ? d.DecodeParms : [d.DecodeParms]
  if (names.length > 12) fail()
  for (const [i, name] of names.entries()) {
    const filter = nameOf(name), options = params[i]
    if (filter === 'Crypt') continue
    if (filter === 'FlateDecode' || filter === 'Fl') data = await inflate(data, limit)
    else data = expand(data, filter, options, limit)
    if (['FlateDecode', 'Fl', 'LZWDecode', 'LZW'].includes(filter)) data = predictor(data, options)
  }
  return data
}

// Standard PDF security handler, revisions 2 through 4, empty user password only.

const padding = bytesOf(hexBytes('28bf4e5e4e758a4164004e56fffa01082e2e00b6d0683e802f0ca9fe6453697a'))
const md5Table = Array.from({ length: 64 }, (_, i) => Math.floor(Math.abs(Math.sin(i + 1)) * 2 ** 32))
const shifts = [7, 12, 17, 22, 5, 9, 14, 20, 4, 11, 16, 23, 6, 10, 15, 21]

function md5(input) {
  const data = new Uint8Array(Math.ceil((input.length + 9) / 64) * 64)
  data.set(input)
  data[input.length] = 128
  const view = new DataView(data.buffer)
  view.setUint32(data.length - 8, input.length * 8, true)
  view.setUint32(data.length - 4, Math.floor(input.length / 2 ** 29), true)
  let a0 = 0x67452301, b0 = 0xefcdab89, c0 = 0x98badcfe, d0 = 0x10325476
  for (let offset = 0; offset < data.length; offset += 64) {
    let a = a0, b = b0, c = c0, d = d0
    for (let i = 0; i < 64; i++) {
      const round = i >> 4
      const f = round === 0 ? (b & c) | (~b & d) :
        round === 1 ? (d & b) | (~d & c) :
        round === 2 ? b ^ c ^ d : c ^ (b | ~d)
      const index = [i, 5 * i + 1, 3 * i + 5, 7 * i][round] % 16
      const x = (a + f + md5Table[i] + view.getUint32(offset + index * 4, true)) | 0
      const n = shifts[round * 4 + (i % 4)]
      const next = (b + ((x << n) | (x >>> (32 - n)))) | 0
      a = d
      d = c
      c = b
      b = next
    }
    a0 = (a0 + a) | 0
    b0 = (b0 + b) | 0
    c0 = (c0 + c) | 0
    d0 = (d0 + d) | 0
  }
  const result = new Uint8Array(16)
  const out = new DataView(result.buffer)
  ;[a0, b0, c0, d0].forEach((x, i) => out.setUint32(i * 4, x, true))
  return result
}

function rc4(key, input) {
  const table = Uint8Array.from({ length: 256 }, (_, i) => i)
  let j = 0
  for (let i = 0; i < 256; i++) {
    j = (j + table[i] + key[i % key.length]) & 255
    const t = table[i]
    table[i] = table[j]
    table[j] = t
  }
  const out = new Uint8Array(input.length)
  j = 0
  for (let k = 0; k < input.length; k++) {
    const i = (k + 1) & 255
    j = (j + table[i]) & 255
    const t = table[i]
    table[i] = table[j]
    table[j] = t
    out[k] = input[k] ^ table[(table[i] + table[j]) & 255]
  }
  return out
}

function security(d, id) {
  if (!dict(d) || d.Filter !== '/Standard' || ![2, 3, 4].includes(d.R) ||
      !str(d.O) || !str(d.U) || !str(id) || d.O.str.length !== 32 ||
      id.str.length > 1024 || !Number.isInteger(d.P)) fail('locked')
  const length = d.R === 2 ? 5 : number(d.Length, 40) / 8
  if (!Number.isInteger(length) || length < 5 || length > 16) fail('locked')
  const permissions = new Uint8Array(4)
  new DataView(permissions.buffer).setInt32(0, d.P, true)
  const parts = [padding, bytesOf(d.O.str), permissions, bytesOf(id.str)]
  if (d.R === 4 && d.EncryptMetadata === false) parts.push(Uint8Array.of(255, 255, 255, 255))
  let hash = md5(join(parts))
  if (d.R >= 3) {
    for (let i = 0; i < 50; i++) hash = md5(hash.subarray(0, length))
  }
  const key = hash.slice(0, length)
  let check = d.R === 2 ? rc4(key, padding) : rc4(key, md5(join([padding, bytesOf(id.str)])))
  if (d.R >= 3) {
    for (let i = 1; i <= 19; i++) check = rc4(key.map(x => x ^ i), check)
  }
  if (binary(check) !== d.U.str.slice(0, check.length)) fail('locked')

  return async (item, data, string = false) => {
    let method = '/V2'
    if (d.R === 4) {
      const selected = (string ? d.StrF : d.StmF) || '/Identity'
      if (selected === '/Identity') return data
      method = d.CF?.[nameOf(selected)]?.CFM
    }
    if (method === '/None') return data
    if (method !== '/V2' && method !== '/AESV2') fail('locked')
    const salt = Uint8Array.of(item.id, item.id >> 8, item.id >> 16, item.gen, item.gen >> 8)
    const seed = [key, salt]
    if (method === '/AESV2') seed.push(bytesOf('sAlT'))
    const objectKey = md5(join(seed)).slice(0, Math.min(length + 5, 16))
    if (method === '/V2') return rc4(objectKey, data)
    if (data.length < 32 || data.length % 16 || !globalThis.crypto?.subtle) fail('locked')
    try {
      const aes = await globalThis.crypto.subtle.importKey('raw', objectKey, 'AES-CBC', false, ['decrypt'])
      const plain = await globalThis.crypto.subtle.decrypt(
        { name: 'AES-CBC', iv: data.slice(0, 16) }, aes, data.slice(16)
      )
      return new Uint8Array(plain)
    } catch {
      fail('locked')
    }
  }
}

async function pdfObjects(bytes, limit) {
  const s = binary(bytes)
  const entries = new Map(), objects = new Map(), decoded = new Map(), groups = new Set()
  const trailer = Object.create(null), visited = new Set()
  let decrypt, rebuilt = false

  function remember(d) {
    for (const key of ['Root', 'Encrypt', 'ID', 'Info', 'Size']) {
      if (Object.hasOwn(d, key) && !Object.hasOwn(trailer, key)) trailer[key] = d[key]
    }
  }

  function put(id, entry, replaceFree = false) {
    if (!Number.isSafeInteger(id) || id < 0) fail()
    if (!entries.has(id) || (replaceFree && entries.get(id).type === 0)) entries.set(id, entry)
  }

  async function section(offset, hybrid = false) {
    if (visited.has(offset)) return
    if (visited.size >= 128 || !Number.isSafeInteger(offset) || offset < 0 || offset >= s.length) fail()
    visited.add(offset)
    const p = new Parser(s, limit, offset)
    p.skip()
    let d
    if (s.startsWith('xref', p.i)) {
      p.i += 4
      for (;;) {
        const first = p.word()
        if (first === 'trailer') break
        const count = p.word()
        if (!/^\d{1,10}$/.test(first) || !/^\d{1,7}$/.test(count) || +count > 500_000) fail()
        for (let i = 0; i < +count; i++) {
          limit.step()
          const at = p.word(), gen = p.word(), flag = p.word()
          if (!/^\d{1,12}$/.test(at) || !/^\d{1,5}$/.test(gen) || !['n', 'f'].includes(flag)) fail()
          put(+first + i, { type: flag === 'n' ? 1 : 0, at: +at, gen: +gen })
        }
      }
      d = p.value()
      if (!dict(d)) fail()
      remember(d)
      if (Number.isInteger(d.XRefStm)) await section(d.XRefStm, true)
    } else {
      const item = indirect(s, offset, limit)
      d = item.value
      if (d?.Type !== '/XRef' || item.start == null) fail()
      remember(d)
      const widths = array(d.W)
      if (widths.length !== 3 || widths.some(x => !Number.isInteger(x) || x < 0 || x > 8)) fail()
      const width = widths[0] + widths[1] + widths[2]
      if (!width) fail()
      const indexes = d.Index || [0, d.Size]
      if (!Array.isArray(indexes) || indexes.length % 2) fail()
      const data = await filters(bytes.subarray(item.start, item.end), d, limit)
      let pos = 0
      function field(n) {
        let value = 0
        for (let i = 0; i < n; i++) value = value * 256 + data[pos++]
        if (!Number.isSafeInteger(value)) fail()
        return value
      }
      for (let i = 0; i < indexes.length; i += 2) {
        const first = indexes[i], count = indexes[i + 1]
        if (!Number.isSafeInteger(first) || !Number.isSafeInteger(count) ||
            count < 0 || pos + count * width > data.length) fail()
        for (let j = 0; j < count; j++) {
          limit.step()
          const type = widths[0] ? field(widths[0]) : 1
          const at = field(widths[1]), gen = field(widths[2])
          put(first + j, { type, at, gen }, hybrid)
        }
      }
    }
    if (Number.isInteger(d.Prev)) await section(d.Prev)
  }

  function rebuild() {
    if (rebuilt) return
    rebuilt = true
    const pattern = /(?:^|[\s\0])(\d{1,10})[\t \r\n]+(\d{1,5})[\t \r\n]+obj\b/g
    let m
    while ((m = pattern.exec(s))) {
      limit.step()
      const at = m.index + (/\d/.test(m[0][0]) ? 0 : 1)
      try {
        const item = indirect(s, at, limit)
        entries.set(item.id, { type: 1, at, gen: item.gen })
        if (item.value?.Type === '/XRef') remember(item.value)
        if (item.value?.Type === '/Catalog' && !trailer.Root) trailer.Root = { ref: item.id, gen: item.gen }
        if (item.next > pattern.lastIndex) pattern.lastIndex = item.next
      } catch (e) {
        if (e.message === 'large') throw e
        pattern.lastIndex = Math.max(pattern.lastIndex, at + 1)
      }
    }
    const last = s.lastIndexOf('trailer')
    if (last >= 0) {
      try {
        const d = new Parser(s, limit, last + 7).value()
        if (dict(d)) remember(d)
      } catch (e) {
        if (e.message === 'large') throw e
      }
    }
  }

  const start = s.lastIndexOf('startxref')
  try {
    if (start < 0) fail()
    const p = new Parser(s, limit, start + 9)
    const offset = p.word()
    if (!/^\d{1,12}$/.test(offset)) fail()
    await section(+offset)
    if (!trailer.Root) rebuild()
  } catch (e) {
    if (e.message === 'large') throw e
    rebuild()
  }

  async function stream(item, active = new Set()) {
    if (!item || item.start == null) return new Uint8Array()
    if (decoded.has(item.id)) return decoded.get(item.id)
    const d = item.value
    let data = bytes.subarray(item.start, item.end)
    if (decrypt && d.Type !== '/XRef' && !(d.Type === '/Metadata' && encryption?.EncryptMetadata === false)) {
      data = await decrypt(item, data)
    }
    const filter = await resolve(d.Filter, active)
    let params = await resolve(d.DecodeParms, active)
    if (Array.isArray(params)) {
      const list = []
      for (const x of params) list.push(await resolve(x, active))
      params = list
    }
    if (!filter) limit.take(data.length)
    data = await filters(data, { Filter: filter, DecodeParms: params }, limit)
    decoded.set(item.id, data)
    return data
  }

  async function unpackGroup(id, active) {
    if (groups.has(id)) return
    groups.add(id)
    const item = await get(id, active)
    const d = item?.value
    if (d?.Type !== '/ObjStm' || !Number.isSafeInteger(d.N) || d.N < 0 || d.N > 100_000 ||
        !Number.isSafeInteger(d.First) || d.First < 0) fail()
    const source = binary(await stream(item, active))
    if (d.First > source.length) fail()
    const header = new Parser(source, limit)
    const members = []
    for (let i = 0; i < d.N; i++) {
      limit.step()
      const key = header.word(), offset = header.word()
      if (!/^\d{1,10}$/.test(key) || !/^\d{1,10}$/.test(offset)) fail()
      members.push([+key, d.First + +offset])
    }
    for (const [index, [key, offset]] of members.entries()) {
      if (offset >= source.length) continue
      const entry = entries.get(key)
      if (entry && !(entry.type === 2 && entry.at === id && entry.gen === index)) continue
      if (!entry) entries.set(key, { type: 2, at: id, gen: index })
      objects.set(key, { id: key, gen: 0, value: new Parser(source, limit, offset).value() })
    }
  }

  async function get(id, active = new Set()) {
    limit.step()
    if (objects.has(id)) return objects.get(id)
    if (active.has(id) || active.size >= 64) return
    active = new Set(active)
    active.add(id)
    let entry = entries.get(id)
    if (!entry && !rebuilt) {
      rebuild()
      entry = entries.get(id)
    }
    if (!entry || !entry.type) return
    if (entry.type === 2) {
      await unpackGroup(entry.at, active)
      return objects.get(id)
    }
    if (entry.type !== 1) return
    let item
    try {
      item = indirect(s, entry.at, limit)
      if (item.id !== id) fail()
    } catch (e) {
      if (e.message === 'large' || rebuilt) throw e
      rebuild()
      entry = entries.get(id)
      if (entry?.type !== 1) return
      item = indirect(s, entry.at, limit)
      if (item.id !== id) fail()
    }
    objects.set(id, item)
    return item
  }

  async function resolve(value, active = new Set()) {
    const seen = new Set()
    while (ref(value)) {
      if (seen.has(value.ref) || seen.size >= 64) return
      seen.add(value.ref)
      value = (await get(value.ref, active))?.value
    }
    return value
  }

  let encryption
  if (trailer.Encrypt) {
    encryption = await resolve(trailer.Encrypt)
    decrypt = security(encryption, array(trailer.ID)[0])
  }

  if (rebuilt) {
    for (const [id, entry] of entries) {
      if (entry.type !== 1) continue
      const head = s.slice(entry.at, entry.at + 512)
      if (!/\/Type\s*\/ObjStm\b/.test(head)) continue
      try {
        await unpackGroup(id, new Set())
      } catch (e) {
        if (e.message === 'large' || e.message === 'locked') throw e
      }
    }
  }

  let root = await resolve(trailer.Root)
  if (!root?.Pages) {
    rebuild()
    for (const [id, entry] of entries) {
      if (entry.type === 0) continue
      try {
        const value = (await get(id))?.value
        if (value?.Type === '/Catalog') {
          root = value
          break
        }
      } catch (e) {
        if (e.message === 'large' || e.message === 'locked') throw e
      }
    }
  }
  if (!root?.Pages) fail()
  return { get, resolve, stream, root }
}

// Font encodings and character maps

const glyphs = new Map(Object.entries({
  space: ' ', nonbreakingspace: ' ', nbspace: ' ', hyphen: '-', minus: '−',
  period: '.', comma: ',', colon: ':', semicolon: ';', slash: '/', backslash: '\\',
  parenleft: '(', parenright: ')', bracketleft: '[', bracketright: ']',
  braceleft: '{', braceright: '}', quotedbl: '"', quotesingle: "'", grave: '`',
  quoteleft: '‘', quoteright: '’', quotedblleft: '“', quotedblright: '”',
  quotesinglbase: '‚', quotedblbase: '„', guillemotleft: '«', guillemotright: '»',
  guilsinglleft: '‹', guilsinglright: '›', endash: '–', emdash: '—',
  bullet: '•', periodcentered: '·', middot: '·', ellipsis: '…', dagger: '†',
  daggerdbl: '‡', at: '@', ampersand: '&', asterisk: '*', numbersign: '#',
  dollar: '$', percent: '%', plus: '+', equal: '=', less: '<', greater: '>',
  underscore: '_', bar: '|', asciitilde: '~', asciicircum: '^', exclam: '!',
  question: '?', questiondown: '¿', exclamdown: '¡', copyright: '©',
  registered: '®', trademark: '™', Euro: '€', sterling: '£', yen: '¥',
  cent: '¢', currency: '¤', section: '§', paragraph: '¶', degree: '°',
  plusminus: '±', multiply: '×', divide: '÷', fraction: '⁄', florin: 'ƒ',
  fi: 'fi', fl: 'fl', ff: 'ff', ffi: 'ffi', ffl: 'ffl', dotlessi: 'ı',
  AE: 'Æ', ae: 'æ', OE: 'Œ', oe: 'œ', Oslash: 'Ø', oslash: 'ø',
  Lslash: 'Ł', lslash: 'ł', germandbls: 'ß', Thorn: 'Þ', thorn: 'þ',
  Eth: 'Ð', eth: 'ð', ordmasculine: 'º', ordfeminine: 'ª',
  acute: '´', dieresis: '¨', cedilla: '¸', macron: '¯', ring: '˚',
  tilde: '˜', circumflex: 'ˆ', caron: 'ˇ', breve: '˘', dotaccent: '˙',
  hungarumlaut: '˝', ogonek: '˛', perthousand: '‰', brokenbar: '¦',
  logicalnot: '¬', mu: 'µ', onehalf: '½', onequarter: '¼', threequarters: '¾',
  onesuperior: '¹', twosuperior: '²', threesuperior: '³',
}))
'zero one two three four five six seven eight nine'.split(' ').forEach((x, i) => glyphs.set(x, String(i)))

const accents = new Map(Object.entries({
  grave: '\u0300', acute: '\u0301', circumflex: '\u0302', tilde: '\u0303',
  macron: '\u0304', breve: '\u0306', dotaccent: '\u0307', dieresis: '\u0308',
  ring: '\u030a', hungarumlaut: '\u030b', caron: '\u030c', cedilla: '\u0327',
  ogonek: '\u0328', commaaccent: '\u0326',
}))

function glyph(name) {
  name = name.split('.')[0]
  if (name.length === 1) return name
  if (glyphs.has(name)) return glyphs.get(name)
  if (name.includes('_')) return name.split('_').map(glyph).join('')
  if (/^uni(?:[\da-fA-F]{4})+$/.test(name)) {
    let s = ''
    for (let i = 3; i < name.length; i += 4) s += String.fromCharCode(parseInt(name.slice(i, i + 4), 16))
    return s
  }
  if (/^u[\da-fA-F]{4,6}$/.test(name)) {
    const n = parseInt(name.slice(1), 16)
    if (n <= 0x10ffff) return String.fromCodePoint(n)
  }
  if (accents.has(name.slice(1))) return (name[0] + accents.get(name.slice(1))).normalize('NFC')
  return ''
}

const standard = Array.from({ length: 256 }, (_, i) => i >= 32 && i <= 126 ? byte(i) : '')
standard[39] = '’'
standard[96] = '‘'
for (const [first, names] of [
  [161, 'exclamdown cent sterling fraction yen florin section currency quotesingle quotedblleft guillemotleft guilsinglleft guilsinglright fi fl'],
  [177, 'endash dagger daggerdbl periodcentered . paragraph bullet quotesinglbase quotedblbase quotedblright guillemotright ellipsis perthousand . questiondown'],
  [193, 'grave acute circumflex tilde macron breve dotaccent dieresis . ring cedilla . hungarumlaut ogonek caron emdash'],
  [225, 'AE . ordfeminine . . . . Lslash Oslash OE ordmasculine'],
  [241, 'ae . . . dotlessi . . lslash oslash oe germandbls'],
]) {
  names.split(' ').forEach((name, i) => { if (name !== '.') standard[first + i] = glyph(name) })
}

function code(s) {
  let n = 0
  for (let i = 0; i < s.length; i++) n = n * 256 + s.charCodeAt(i)
  return n
}

function unicode(s) {
  if (s.length === 1) return s
  let out = ''
  for (let i = 0; i + 1 < s.length; i += 2) {
    out += String.fromCharCode(s.charCodeAt(i) * 256 + s.charCodeAt(i + 1))
  }
  return out.replace(/^\ufeff/, '')
}

function cmap(data, limit) {
  const p = new Parser(binary(data), limit)
  const map = new Map(), ranges = [[], [], []]
  let mode = '', lastSize = 1
  for (;;) {
    const token = p.value(0, false)
    if (token === undefined) break
    if (typeof token === 'string') {
      if (['begincodespacerange', 'beginbfchar', 'beginbfrange'].includes(token)) mode = token
      else if (token.startsWith('end')) mode = ''
      continue
    }
    if (!mode || !str(token)) continue
    const second = p.value(0, false)
    if (!str(second)) continue
    const length = token.str.length
    if (length < 1 || length > 2) continue
    lastSize = length
    const first = code(token.str), key = length * 65536 + first
    if (mode === 'begincodespacerange') {
      if (ranges[length].length >= 512) fail()
      ranges[length].push([first, code(second.str)])
    } else if (mode === 'beginbfchar') {
      if (second.str.length <= 1024) map.set(key, unicode(second.str))
    } else {
      const dest = p.value(0, false)
      const count = code(second.str) - first + 1
      if (count < 1 || count > 65536) continue
      limit.step(count)
      if (str(dest) && dest.str.length <= 1024) {
        const current = bytesOf(dest.str)
        for (let j = 0; j < count; j++) {
          if (map.size > 131072) fail('large')
          map.set(key + j, unicode(binary(current)))
          for (let k = current.length - 1; k >= 0; k--) {
            current[k]++
            if (current[k]) break
          }
        }
      } else if (Array.isArray(dest)) {
        for (let j = 0; j < Math.min(count, dest.length); j++) {
          if (str(dest[j]) && dest[j].str.length <= 1024) map.set(key + j, unicode(dest[j].str))
        }
      }
    }
  }
  return { map, ranges, lastSize }
}

async function fontOf(raw, db, limit) {
  const d = await db.resolve(raw) || Object.create(null)
  const descendants = await db.resolve(d.DescendantFonts)
  const face = await db.resolve(array(descendants)[0]) || d
  const descriptor = await db.resolve(face.FontDescriptor) || {}
  const encoding = await db.resolve(d.Encoding)
  const base = nameOf(encoding?.BaseEncoding || encoding)
  const identity = base === 'Identity-H' || base === 'Identity-V'
  const label = [d.BaseFont, face.BaseFont, descriptor.FontName].map(nameOf).join(' ')
  const bold = /bold|black|heavy|demi|semibold/i.test(label) ||
    !!(number(descriptor.Flags) & 0x40000) || number(descriptor.FontWeight) >= 600
  const differences = new Map()
  let index = 0
  for (const x of array(await db.resolve(encoding?.Differences))) {
    if (Number.isInteger(x)) index = x
    else if (typeof x === 'string') differences.set(index++, glyph(nameOf(x)))
  }
  const widths = array(await db.resolve(d.Widths))
  const first = number(d.FirstChar)
  const cid = new Map()
  const w = array(await db.resolve(face.W))
  for (let i = 0; i < w.length;) {
    const start = w[i++], end = await db.resolve(w[i++])
    if (!Number.isInteger(start)) break
    if (Array.isArray(end)) {
      limit.step(end.length)
      end.forEach((value, j) => cid.set(start + j, value))
    } else {
      const width = w[i++]
      if (!Number.isInteger(end) || end < start || end - start > 65535) break
      limit.step(end - start + 1)
      for (let j = start; j <= end; j++) cid.set(j, width)
    }
  }
  const fallback = number(descriptor.MissingWidth, number(face.DW, face !== d ? 1000 : 500))
  let mapping
  if (ref(d.ToUnicode)) {
    const item = await db.get(d.ToUnicode.ref)
    if (item?.start != null) mapping = cmap(await db.stream(item), limit)
  }
  const table = Array.from({ length: 256 }, (_, i) => {
    if (differences.has(i)) return differences.get(i)
    if (base === 'MacRomanEncoding') return roman.decode(Uint8Array.of(i))
    if (base === 'StandardEncoding' || (!base && d.Subtype === '/Type1')) return standard[i]
    if (i === 160) return ' '
    if (i === 173) return '-'
    if ([127, 129, 141, 143, 144, 157].includes(i)) return '•'
    if (/Symbol|ZapfDingbats/i.test(label) && [108, 110, 183, 216].includes(i)) return '•'
    return western.decode(Uint8Array.of(i))
  })
  function* read(s) {
    for (let i = 0; i < s.length;) {
      let n = s.charCodeAt(i), length = 1
      if (mapping) {
        const pair = n * 256 + s.charCodeAt(i + 1)
        const one = mapping.ranges[1].some(([a, b]) => n >= a && n <= b)
        const two = mapping.ranges[2].some(([a, b]) => pair >= a && pair <= b)
        if (i + 1 < s.length && !one && (two ||
            (!mapping.ranges[1].length && !mapping.ranges[2].length &&
             (mapping.map.has(131072 + pair) || (mapping.lastSize === 2 && !mapping.map.has(65536 + n)))))) {
          n = pair
          length = 2
        }
      } else if (identity && i + 1 < s.length) {
        n = n * 256 + s.charCodeAt(i + 1)
        length = 2
      }
      i += length
      const text = mapping?.map.get(length * 65536 + n) ?? (identity || length === 2 ? '' : table[n] || '')
      const width = number(cid.get(n), number(widths[n - first], fallback))
      yield { text, width, space: n === 32 && length === 1 }
    }
  }
  return { read, bold }
}

const identityMatrix = [1, 0, 0, 1, 0, 0]
const matrix = x => Array.isArray(x) && x.length === 6 && x.every(Number.isFinite) ? x : identityMatrix

function multiply(a, b) {
  return [
    a[0] * b[0] + a[2] * b[1],
    a[1] * b[0] + a[3] * b[1],
    a[0] * b[2] + a[2] * b[3],
    a[1] * b[2] + a[3] * b[3],
    a[0] * b[4] + a[2] * b[5] + a[4],
    a[1] * b[4] + a[3] * b[5] + a[5],
  ]
}

const move = (m, x, y) => multiply(m, [1, 0, 0, 1, x, y])
const distance = (x, y) => Math.hypot(x, y)

async function pagePieces(page, inherited, db, fonts, limit) {
  const pieces = [], dots = [], seen = new Set(), active = new Set()
  let box = await db.resolve(inherited.CropBox || inherited.MediaBox)
  if (!Array.isArray(box) || box.length !== 4 || !box.every(Number.isFinite)) box = [0, 0, 612, 792]
  const [x0, y0, x1, y1] = box
  const width = x1 - x0, height = y1 - y0
  const rotation = ((number(await db.resolve(inherited.Rotate)) % 360) + 360) % 360
  const transform = rotation === 90 ? [0, 1, 1, 0, -y0, -x0] :
    rotation === 180 ? [-1, 0, 0, 1, x1, -y0] :
    rotation === 270 ? [0, -1, -1, 0, y1, x1] : [1, 0, 0, -1, -x0, y1]
  const pageWidth = rotation % 180 ? height : width
  const pageHeight = rotation % 180 ? width : height

  async function font(resources, key) {
    const family = await db.resolve(resources?.Font)
    const raw = family?.[key]
    const id = ref(raw) ? raw.ref : raw
    if (!fonts.has(id)) fonts.set(id, await fontOf(raw, db, limit))
    return fonts.get(id)
  }

  function store(text, start, end, size, bold) {
    if (!text.trim() || ![...start, ...end, size].every(Number.isFinite)) return
    const x = Math.min(start[4], end[4]), right = Math.max(start[4], end[4])
    const y = start[5]
    if (right < 0 || x > pageWidth || y < 0 || y > pageHeight || size <= 0 || size > 10000) return
    const key = `${Math.round(start[4] * 2)},${Math.round(y * 2)},${text}`
    if (seen.has(key)) return
    seen.add(key)
    if (pieces.length >= 150_000) fail('large')
    pieces.push({ text, x, right, y, size, bold })
  }

  async function execute(source, resources, initial, depth) {
    const p = new Parser(source, limit)
    const stack = [], args = []
    let state = { ...initial }
    let tm = identityMatrix, line = tm, inText = false, shape = null
    function down(x, y) {
      line = move(line, x, y)
      tm = line
    }
    function show(value) {
      if (!inText || !str(value) || !state.font || !state.size) return
      const full = multiply(transform, multiply(state.ctm, tm))
      const size = Math.abs(state.size) * distance(full[2], full[3])
      let text = '', advance = 0
      for (const ch of state.font.read(value.str)) {
        limit.step()
        if (text.length + ch.text.length > 1_000_000) fail('large')
        text += ch.text
        advance += (ch.width * state.size / 1000 + state.char + (ch.space ? state.word : 0)) * state.scale
      }
      const start = move(full, 0, state.rise)
      const end = move(full, advance, state.rise)
      if (state.render !== 3 && state.render !== 7) store(text, start, end, size, state.font.bold)
      tm = move(tm, advance, 0)
    }
    for (;;) {
      const op = p.value(0, false)
      if (op === undefined) break
      if (typeof op !== 'string' || op.startsWith('/')) {
        if (args.length < 1024) args.push(op)
        continue
      }
      const a = args
      const n = index => number(a[index])
      switch (op) {
        case 'q':
          if (stack.length >= 128) fail()
          stack.push({ ...state })
          break
        case 'Q':
          state = stack.pop() || state
          break
        case 'cm':
          if (a.length === 6) state.ctm = multiply(state.ctm, matrix(a.slice()))
          break
        // The dot of a list, drawn as a small round shape.
        case 'm': case 'l': case 'c': case 'v': case 'y': {
          shape ??= { round: 0, straight: 0, points: [] }
          if (op === 'l') shape.straight++
          else if (op !== 'm') shape.round++
          if (shape.points.length < 130) for (let i = 0; i + 1 < a.length; i += 2) shape.points.push(move(multiply(transform, state.ctm), n(i), n(i + 1)).slice(4))
          break
        }
        case 're': shape = { round: 0, straight: 9, points: [] }; break
        case 'n': shape = null; break
        case 'f': case 'F': case 'f*': case 'b': case 'b*': case 'B': case 'B*': case 's': case 'S': {
          if (shape && shape.round > 1 && shape.round < 40 && shape.straight < 2 && dots.length < 5000) {
            const xs = shape.points.map(q => q[0]), ys = shape.points.map(q => q[1]), w = Math.max(...xs) - Math.min(...xs), h = Math.max(...ys) - Math.min(...ys)
            if (w > 1 && w < 9 && h > w * 0.7 && h < w * 1.4) dots.push({ x: Math.min(...xs) + w / 2, y: Math.min(...ys) + h / 2 })
          }
          shape = null
          break
        }
        case 'BT':
          inText = true
          tm = line = identityMatrix
          break
        case 'ET': inText = false; break
        case 'Tf':
          state.font = await font(resources, nameOf(a[0]))
          state.size = n(1)
          break
        case 'Td': down(n(0), n(1)); break
        case 'TD':
          state.leading = -n(1)
          down(n(0), n(1))
          break
        case 'Tm': tm = line = matrix(a.slice()); break
        case 'T*': down(0, -state.leading); break
        case 'Tj': show(a[0]); break
        case 'TJ':
          for (const part of array(a[0])) {
            if (typeof part === 'number') tm = move(tm, -part * state.size * state.scale / 1000, 0)
            else show(part)
          }
          break
        case "'":
          down(0, -state.leading)
          show(a[0])
          break
        case '"':
          state.word = n(0)
          state.char = n(1)
          down(0, -state.leading)
          show(a[2])
          break
        case 'Tc': state.char = n(0); break
        case 'Tw': state.word = n(0); break
        case 'Tz': state.scale = n(0) / 100; break
        case 'TL': state.leading = n(0); break
        case 'Ts': state.rise = n(0); break
        case 'Tr': state.render = n(0); break
        case 'Do': {
          if (depth >= 8) break
          const forms = await db.resolve(resources?.XObject)
          const target = forms?.[nameOf(a[0])]
          if (!ref(target) || active.has(target.ref)) break
          const item = await db.get(target.ref)
          const d = item?.value
          if (d?.Subtype !== '/Form') break
          active.add(target.ref)
          try {
            const nested = await db.resolve(d.Resources) || resources
            const ctm = multiply(state.ctm, matrix(await db.resolve(d.Matrix)))
            await execute(binary(await db.stream(item)), nested, { ...state, ctm }, depth + 1)
          } finally {
            active.delete(target.ref)
          }
          break
        }
        case 'BI': {
          const end = /[\x00\t\n\f\r ]EI(?=[\x00\t\n\f\r ]|$)/g
          end.lastIndex = p.i
          const match = end.exec(source)
          p.i = match ? end.lastIndex : source.length
          break
        }
      }
      args.length = 0
    }
  }

  const resources = await db.resolve(inherited.Resources)
  let contents = page.Contents
  if (ref(contents)) {
    const value = await db.resolve(contents)
    if (Array.isArray(value)) contents = value
  }
  const streams = []
  let length = 0
  for (const target of Array.isArray(contents) ? contents : [contents]) {
    if (!ref(target)) continue
    const item = await db.get(target.ref)
    if (!item || item.start == null) fail()
    const data = await db.stream(item)
    if ((length += data.length + 1) > MAX_OUTPUT) fail('large')
    streams.push(binary(data))
  }
  await execute(streams.join('\n'), resources, {
    ctm: identityMatrix, size: 0, scale: 1, char: 0, word: 0, rise: 0, leading: 0, render: 0,
  }, 0)
  return { pieces, pageWidth, dots }
}

function logical(text) {
  if (!/[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufeff]/u.test(text)) return text
  const rtl = text.match(/[\p{Script=Arabic}\p{Script=Hebrew}]/gu)?.length || 0
  const latin = text.match(/\p{Script=Latin}/gu)?.length || 0
  if (rtl < latin && !/^[\u0590-\u08ff]/u.test(text)) return text
  const units = text.match(/[\p{Script=Latin}\p{N}]+(?:[.@:/+_-][\p{Script=Latin}\p{N}]+)*|[^\p{M}]\p{M}*|\p{M}+/gu) || []
  const mirror = new Map([['(', ')'], [')', '('], ['[', ']'], [']', '[']])
  return units.reverse().map(x => mirror.get(x) || x).join('')
}

function dateOnly(s) {
  if (s.length > 100) return false
  return /(?:19|20|١٩|٢٠|۱۹|۲۰)\p{Nd}{2}/u.test(s) &&
    /^(?:[\p{N}\s./(),\p{Pd}−]|(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]{0,7}|present|current|now|today|to|until|heute|bis|الآن|حتى|الحاضر)+$/iu.test(s.trim())
}

function layout({ pieces, pageWidth, dots = [] }, page, out, limit) {
  pieces.sort((a, b) => a.y - b.y || a.x - b.x)
  const rows = []
  for (const piece of pieces) {
    let row = rows.at(-1)
    if (!row || Math.abs(piece.y - row.y) > Math.max(piece.size, row.size) / 3) {
      row = { y: piece.y, size: piece.size, parts: [] }
      rows.push(row)
    }
    row.size = Math.max(row.size, piece.size)
    row.parts.push(piece)
  }
  const blocks = []
  // A place where many lines begin after a gap is the edge of a column, also when the gap is small.
  const begins = new Map()
  for (const row of rows) {
    row.parts.sort((a, b) => a.x - b.x)
    row.parts.forEach((p, i) => { if (!i || p.x - row.parts[i - 1].right > p.size) begins.set(Math.round(p.x), (begins.get(Math.round(p.x)) || 0) + 1) })
  }
  const column = x => [-1, 0, 1].reduce((n, d) => n + (begins.get(Math.round(x) + d) || 0), 0) > 4
  for (const row of rows) {
    let block
    // S P A C E D  O U T headings: every letter stands alone, only a wider gap is the end of a word.
    const lone = p => p && Array.from(p.text).length === 1 && /\p{L}|\p{N}|[&-]/u.test(p.text), gaps = []
    for (let i = 1; i < row.parts.length; i++) if (lone(row.parts[i]) && lone(row.parts[i - 1])) gaps.push(row.parts[i].x - row.parts[i - 1].right)
    const usual = gaps.length > 2 ? gaps.sort((a, b) => a - b)[gaps.length >> 1] : 0
    let before
    for (const part of row.parts) {
      const size = Math.max(part.size, block?.size || 0)
      const space = part.x - (block?.right ?? part.x)
      if (!block || space > 2 * size || (space > 1.2 * size && column(part.x))) {
        block = { ...part, y: row.y, row }
        blocks.push(block)
      } else {
        const wide = usual > size * 0.2 && lone(part) && lone(before) ? usual * 1.5 : size * 0.2
        if (space > wide && !/\s$/.test(block.text) && !/^\s/.test(part.text)) block.text += ' '
        block.text += part.text
        block.right = Math.max(block.right, part.right)
        block.bold ||= part.bold
        block.size = size
      }
      before = part
    }
  }
  if (!blocks.length) return
  if (dots.length) for (const b of blocks) b.dot = dots.some(d => d.x < b.x && b.x - d.x < 3 * b.size && b.y - d.y > -0.1 * b.size && b.y - d.y < 0.7 * b.size)
  const dotted = new Set(blocks.filter(b => b.dot).map(b => Math.round(b.x)))
  let split = 0, best = -Infinity
  const rowsCount = rows.length
  if (rowsCount >= 3 && blocks.length >= 5 && pageWidth > 0) {
    for (let i = 15; i <= 85; i += 2) {
      const x = pageWidth * i / 100
      let left = 0, right = 0, crossing = 0, dates = 0, paired = 0
      let leftEdge = 0, rightEdge = pageWidth, previous
      let alignedMin = Infinity, alignedMax = -Infinity
      let leftTop = Infinity, rightTop = Infinity, leftBottom = -Infinity, rightBottom = -Infinity
      for (const b of blocks) {
        limit.step()
        if (b.right <= x) {
          left++
          leftTop = Math.min(leftTop, b.y)
          leftBottom = Math.max(leftBottom, b.y)
          leftEdge = Math.max(leftEdge, b.right)
          previous = b.row
        } else if (b.x >= x) {
          right++
          if (dateOnly(b.text)) dates++
          rightTop = Math.min(rightTop, b.y)
          rightBottom = Math.max(rightBottom, b.y)
          rightEdge = Math.min(rightEdge, b.x)
          alignedMin = Math.min(alignedMin, b.right)
          alignedMax = Math.max(alignedMax, b.right)
          if (previous === b.row) paired++
        } else crossing++
      }
      // Places and dates pushed to the right end of their lines are not a column.
      if (paired >= right * 0.7 && alignedMax - alignedMin < 4) continue
      if (left < 2 || right - dates < 2 || crossing > rowsCount * 0.2) continue
      if (rightEdge - leftEdge < Math.max(12, pageWidth * 0.025)) continue
      const overlap = Math.min(leftBottom, rightBottom) - Math.max(leftTop, rightTop)
      if (overlap <= 0 && paired < 2) continue
      const score = Math.min(left, right - dates) * 4 + paired - crossing * 8 +
        (rightEdge - leftEdge) / pageWidth - Math.abs(x - (leftEdge + rightEdge) / 2) / pageWidth
      if (score > best) {
        best = score
        split = (leftEdge + rightEdge) / 2
      }
    }
  }

  // `side`: a second column, it starts something new. `base`: where the text begins when dates stand left of it.
  function emit(list, side = false, base = null, wide = pageWidth - Math.min(...blocks.map(b => b.x))) {
    let previous, line
    // Many programs draw the dot of a list as a circle, not as a letter. Then only the indent shows that it is a list.
    const starts = new Map(), first = new Set(), beside = [], runs = new Map()
    const dated = new Set()
    let edge = -Infinity, run, above
    for (const b of list) {
      edge = Math.max(edge, b.right)
      const x = Math.round(b.x)
      if (first.has(b.row)) {
        if (dated.has(b.row)) beside.push(x)
        dated.delete(b.row)
        continue
      }
      first.add(b.row)
      if (dateOnly(b.text)) dated.add(b.row)
      if (!run || b.y - above.y > 1.9 * Math.max(b.size, above.size) || b.y < above.y) run = new Map()
      above = b
      runs.set(b.row, run)
      const place = run.get(x) ?? run.set(x, { lines: 0, small: 0 }).get(x)
      place.lines++
      if (!/^[\p{Lu}\p{N}]/u.test(b.text.trim())) place.small++
      starts.set(x, (starts.get(x) || 0) + 1)
    }
    const near = x => [-1, 0, 1].reduce((n, d) => n + (starts.get(Math.round(x) + d) || 0), 0)
    if (beside.length > 1) base ??= Math.min(...beside)
    // Four lines or more in one block, at one place, and each begins like a sentence: none of them is the rest of another.
    const apart = b => { const p = runs.get(b.row)?.get(Math.round(b.x)); return !!p && p.lines > 3 && !p.small }
    const margin = base ?? Math.min(...[...starts.keys()].filter(x => near(x) > 1))
    function item(now, before) {
      if (now.dot) return true
      if ([-1, 0, 1].some(d => dotted.has(Math.round(now.x) + d)) && !now.bold && before && Math.abs(before.x - now.x) <= 2) return false
      const indent = now.x - margin
      if (!(indent >= 6 && indent <= 72) || near(now.x) < 2 || now.bold) return false
      if (!before || Math.abs(before.x - now.x) > 2) return !!before && before.x < now.x
      if (open.test(before.text.trim())) return false
      return apart(now) || room(now, before)
    }
    // The first word would have fit on the line above, so somebody began a new line on purpose.
    const open = /(?:^|[\s])(?:and|or|of|the|a|an|in|on|at|to|for|by|with|from|as|&)$|[,/&\p{Pd}]$/iu
    function room(now, before) {
      const word = now.text.trimStart().split(/\s/)[0].length + 1
      return before.right + (now.right - now.x) * word / Math.max(now.text.length, 1) < (/^[\p{Lu}\p{N}]/u.test(now.text.trim()) && !open.test(before.text.trim()) ? Math.max(edge, wide) : edge) - 2
    }
    function flush() {
      if (!line) return
      const gap = previous ? Math.max(0, (line.y - previous.y) / Math.max(line.size, previous.size, 1) - 1.2) : side ? 1 : 0
      const fresh = !!previous && Math.abs(previous.x - line.x) <= 2 && /^[\p{Lu}\p{N}]/u.test(line.text.trim()) && !open.test(previous.text.trim()) && !([-1, 0, 1].some(d => dotted.has(Math.round(line.x) + d)) && !line.dot) && (apart(line) || room(line, previous))
      const full = !!previous && !fresh && Math.abs(previous.x - line.x) <= 2 && !room(line, previous)
      out.add(logical(line.text.trim()), Math.round(line.size * 100) / 100, line.bold, gap, item(line, previous), page, fresh, full)
      previous = line
    }
    for (const b of list) {
      if (!line || line.row !== b.row) {
        flush()
        line = { ...b }
      } else {
        line.text = line.text.trimEnd() + '\t' + b.text.trimStart()
        line.right = Math.max(line.right, b.right)
        line.size = Math.max(line.size, b.size)
        line.bold ||= b.bold
      }
    }
    flush()
  }

  if (!split) {
    emit(blocks)
    return
  }
  const left = [], right = [], top = []
  const lines = blocks.filter(b => b.x >= split && !dateOnly(b.text)), stands = b => lines.filter(o => Math.abs(o.x - b.x) < 2).length > 2
  const leftRows = new Set(blocks.filter(b => b.right <= split).map(b => b.row))
  let firstColumnY = Infinity
  for (const b of blocks) {
    if (b.right <= split || b.x >= split) firstColumnY = Math.min(firstColumnY, b.y)
  }
  for (const b of blocks) {
    if (b.x < split && b.right > split && b.y < firstColumnY) top.push(b)
    else if (b.x >= split && !(dateOnly(b.text) && leftRows.has(b.row) && !stands(b))) right.push(b)
    else left.push(b)
  }
  // Headings or dates in the margin, each beside its own text: that is one page read from top to bottom, not two columns.
  const beside = right.length ? Math.min(...right.map(b => b.y)) : Infinity
  const start = Math.min(...right.map(b => b.x)), notes = left.filter(b => b.y >= beside - b.size * 3)
  const counts = new Map()
  for (const b of right) counts.set(b.size, (counts.get(b.size) || 0) + 1)
  const body = [...counts].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 0
  const heading = b => (b.bold || b.size > body * 1.04 || b.text === b.text.toUpperCase()) && b.text.trim().split(/\s+/).length <= 5
  if (notes.length > 1 && notes.length * 2 <= right.length && Math.max(...notes.map(b => b.x)) - Math.min(...notes.map(b => b.x)) < 3 &&
      notes.every(b => heading(b) || dateOnly(b.text)) &&
      notes.every((b, i) => { const next = notes[i + 1]; return right.some(r => r.y >= b.y - b.size / 2 && (!next || r.y < next.y - b.size / 2)) })) {
    const own = new Set(notes)
    emit(blocks.filter(b => !own.has(b)).concat(notes.map(b => dateOnly(b.text) ? b : { ...b, x: start, row: { y: b.y } }))
      .sort((a, b) => Math.abs(a.y - b.y) > Math.max(a.size, b.size) / 3 ? a.y - b.y : own.has(b) - own.has(a) || (b.row.parts ? 0 : 1) - (a.row.parts ? 0 : 1) || a.x - b.x), false, Math.round(start))
    return
  }
  function dimensions(list) {
    let min = Infinity, max = -Infinity, size = 0
    for (const b of list) {
      min = Math.min(min, b.x)
      max = Math.max(max, b.right)
      size = Math.max(size, b.size)
    }
    return { width: max - min, size }
  }
  const l = dimensions(left), r = dimensions(right)
  const rightFirst = r.width > l.width * 1.15 && l.size < r.size ||
    l.width > r.width * 1.15 && r.size > l.size
  emit(top)
  const show = (list, side) => emit(list, side, null, list === left ? split : undefined)
  show(rightFirst ? right : left, false)
  show(rightFirst ? left : right, true)
}

async function pdf(bytes, out, limit) {
  const db = await pdfObjects(bytes, limit)
  const visited = new Set(), fonts = new Map()
  let cycle = false
  async function walk(raw, inherited, depth) {
    if (out.result.pages >= MAX_PAGES || out.result.lines.length >= MAX_LINES) return
    limit.step()
    if (depth > 64) {
      cycle = true
      return
    }
    const node = await db.resolve(raw)
    if (!dict(node)) return
    if (visited.has(node)) {
      cycle = true
      return
    }
    visited.add(node)
    const current = { ...inherited }
    for (const key of ['Resources', 'MediaBox', 'CropBox', 'Rotate']) {
      if (node[key] != null) current[key] = node[key]
    }
    const kids = await db.resolve(node.Kids)
    if (Array.isArray(kids)) {
      for (const kid of kids) {
        if (out.result.pages >= MAX_PAGES || out.result.lines.length >= MAX_LINES) break
        await walk(kid, current, depth + 1)
      }
    } else if (node.Type === '/Page' || node.Contents) {
      const page = ++out.result.pages
      const pieces = await pagePieces(node, current, db, fonts, limit)
      layout(pieces, page, out, limit)
    }
  }
  await walk(db.root.Pages, {}, 0)
  if (!out.result.pages) fail()
  if (!out.result.lines.length) out.result.trouble = cycle ? 'broken' : 'picture'
}
