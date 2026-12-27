const paragraphBreak = /[\n\r\u001c-\u001e\u0085\u2029]/u
const segmentBreak = /[\t\v\u001f]/u
const whitespace = /[ \f\u1680\u2000-\u200a\u2028\u205f\u3000]/u
const ignored = /[\u0000-\u0008\u000e-\u001b\u007f-\u0084\u0086-\u009f\u00ad\u200b-\u200d\u202a-\u202e\u2060-\u206f\ufeff]/u

const brackets = '()[]{}༺༻༼༽᚛᚜⁅⁆⁽⁾₍₎⌈⌉⌊⌋〈〉❨❩❪❫❬❭❮❯❰❱❲❳❴❵⟅⟆⟦⟧⟨⟩⟪⟫⟬⟭⟮⟯' +
  '⦃⦄⦅⦆⦇⦈⦉⦊⦋⦌⦍⦐⦏⦎⦑⦒⦓⦔⦕⦖⦗⦘⧘⧙⧚⧛⧼⧽⸢⸣⸤⸥⸦⸧⸨⸩⹕⹖⹗⹘⹙⹚⹛⹜' +
  '〈〉《》「」『』【】〔〕〖〗〘〙〚〛﹙﹚﹛﹜﹝﹞（）［］｛｝｟｠｢｣'
const mirrors = brackets + '<>«»‹›﹤﹥＜＞'

export function mirror(char) {
  const i = char.length === 1 ? mirrors.indexOf(char) : -1
  return i < 0 ? char : mirrors[i ^ 1]
}

// Spaces and separators behave as ON until L1, which uses the original text.
function bidiClass(c) {
  if (/[a-zA-Z]/.test(c)) return 'L'
  if (c === ' ') return 'ON'
  if (/[0-9\u00b2\u00b3\u00b9\u06f0-\u06f9\u2070\u2074-\u2079\u2080-\u2089\uff10-\uff19\u{1d7ce}-\u{1d7ff}]/u.test(c)) return 'EN'
  if (/[\u0600-\u0605\u0660-\u0669\u066b\u066c\u06dd\u0890\u0891\u08e2]/u.test(c)) return 'AN'
  if (/[+\-\u207a\u207b\u208a\u208b\u2212\ufb29\ufe62\ufe63\uff0b\uff0d]/u.test(c)) return 'ES'
  if (/[,./:\u00a0\u060c\u202f\ufe50\ufe52\ufe55\uff0c\uff0e\uff0f\uff1a]/u.test(c)) return 'CS'
  if (c === '\u060b' || c === '\ufdfc') return 'AL'
  if (/[\p{Sc}#%\u00b0\u00b1\u0609\u060a\u066a\u2030\u2031\u2213\ufe5f\ufe6a\uff03\uff05]/u.test(c)) return 'ET'
  if (ignored.test(c)) return 'BN'
  if (/[\p{Mn}\p{Me}]/u.test(c)) return 'NSM'
  if (c === '\u200e') return 'L'
  if (/[\u0590-\u05ff\u07c0-\u085f\u200f\ufb1d-\ufb4f]/u.test(c)) return 'R'
  if (/[\u0606\u0607\u060e\u060f\u06de\u06e9\ufd3e\ufd3f]/u.test(c)) return 'ON'
  if (/[\u0600-\u07bf\u0860-\u08ff\ufb50-\ufd3d\ufd50-\ufdfc\ufe70-\ufefc\u{10ec0}-\u{10eff}\u{1ee00}-\u{1eebb}]/u.test(c)) return 'AL'
  if (/[\p{L}\p{Nl}\p{Nd}\p{Mc}]/u.test(c)) return 'L'
  return 'ON'
}

export function direction(text) {
  for (const c of text) {
    const t = bidiClass(c)
    if (t === 'L') return 'ltr'
    if (t === 'R' || t === 'AL') return 'rtl'
  }
  return 'ltr'
}

function weak(types, embedding) {
  // W1–W3. Keep the preceding strong type before changing AL to R.
  let previous = embedding, strong = embedding
  for (let i = 0; i < types.length; i++) {
    const t = types[i] === 'NSM' ? previous : types[i]
    previous = t
    if (t === 'L' || t === 'R' || t === 'AL') strong = t
    types[i] = t === 'AL' ? 'R' : t === 'EN' && strong === 'AL' ? 'AN' : t
  }

  // W4
  for (let i = 1; i + 1 < types.length; i++) {
    const t = types[i], left = types[i - 1]
    if (left !== types[i + 1]) continue
    if (left === 'EN' && (t === 'ES' || t === 'CS') || left === 'AN' && t === 'CS') {
      types[i] = left
    }
  }

  // W5
  for (let i = 0; i < types.length;) {
    if (types[i] !== 'ET') {
      i++
      continue
    }
    let end = i + 1
    while (types[end] === 'ET') end++
    if (types[i - 1] === 'EN' || types[end] === 'EN') types.fill('EN', i, end)
    i = end
  }

  // W6–W7
  strong = embedding
  for (let i = 0; i < types.length; i++) {
    const t = types[i]
    if (t === 'L' || t === 'R') strong = t
    else if (t === 'ES' || t === 'ET' || t === 'CS') types[i] = 'ON'
    else if (t === 'EN' && strong === 'L') types[i] = 'L'
  }
}

const side = t => t === 'L' ? 'L' : 'R'

function paired(text, offsets, original, types, embedding) {
  const stack = [], ends = []
  for (let i = 0; i < types.length; i++) {
    if (types[i] !== 'ON') continue
    const c = text[offsets[i]]
    const k = brackets.indexOf(c === '〈' ? '〈' : c === '〉' ? '〉' : c)
    if (k < 0) continue
    if (!(k & 1)) {
      if (stack.length === 63) break
      stack.push({ at: i, close: k + 1 })
    } else {
      for (let j = stack.length - 1; j >= 0; j--) {
        if (stack[j].close !== k) continue
        ends[stack[j].at] = i
        stack.length = j
        break
      }
    }
  }
  if (!ends.length) return

  // N0 processes pairs in opening order. Numbers count as R.
  let before = embedding
  for (let i = 0; i < types.length; i++) {
    const end = ends[i]
    if (end !== undefined) {
      let inside
      for (let j = i + 1; j < end; j++) {
        if (types[j] === 'ON') continue
        inside = side(types[j])
        if (inside === embedding) break
      }
      if (inside) {
        const resolved = inside === embedding ? embedding : before
        for (const at of [i, end]) {
          types[at] = resolved
          for (let j = at + 1; original[j] === 'NSM'; j++) types[j] = resolved
        }
      }
    }
    if (types[i] !== 'ON') before = side(types[i])
  }
}

function neutrals(types, embedding) {
  for (let i = 0; i < types.length;) {
    if (types[i] !== 'ON') {
      i++
      continue
    }
    let end = i + 1
    while (types[end] === 'ON') end++
    const left = i ? side(types[i - 1]) : embedding
    const right = end < types.length ? side(types[end]) : embedding
    types.fill(left === right ? left : embedding, i, end)
    i = end
  }
}

export function levels(text, base = 'auto') {
  const out = new Uint8Array(text.length)
  let start = 0
  for (const paragraph of text.split(paragraphBreak)) {
    const rtl = (base === 'auto' ? direction(paragraph) : base) === 'rtl'
    const embedding = rtl ? 'R' : 'L', baseLevel = rtl ? 1 : 0
    const original = [], offsets = []
    let pos = start
    for (const c of paragraph) {
      const t = bidiClass(c)
      if (t !== 'BN') {
        original.push(t)
        offsets.push(pos)
      }
      pos += c.length
    }
    offsets.push(pos)

    const types = original.slice()
    weak(types, embedding)
    paired(text, offsets, original, types, embedding)
    neutrals(types, embedding)

    // I1–I2. Ignored controls inherit the preceding level or the paragraph level.
    out.fill(baseLevel, start, offsets[0])
    for (let i = 0; i < types.length; i++) {
      const t = types[i]
      const level = t === 'R' ? 1 : t === 'L' ? baseLevel * 2 : 2
      for (let j = offsets[i]; j < offsets[i + 1]; j++) out[j] = level
    }
    if (pos < text.length) out[pos] = baseLevel
    start = pos + 1
  }
  return out
}

export function visualRuns(text, start, end, lineLevels, baseLevel) {
  const offset = lineLevels.length === end - start ? 0 : start
  const line = lineLevels.slice(offset, offset + end - start)

  // L1
  let trailing = true
  for (let i = line.length - 1; i >= 0; i--) {
    const c = text[start + i]
    if (paragraphBreak.test(c) || segmentBreak.test(c)) trailing = true
    else if (trailing && !whitespace.test(c) && !ignored.test(c)) trailing = false
    if (trailing) line[i] = baseLevel
  }

  const runs = []
  let highest = 0, lowestOdd = Infinity
  for (let i = 0; i < line.length;) {
    const level = line[i]
    let j = i + 1
    while (line[j] === level) j++
    runs.push({ start: start + i, end: start + j, level })
    highest = Math.max(highest, level)
    if (level & 1) lowestOdd = Math.min(lowestOdd, level)
    i = j
  }

  // L2 reverses the runs. Shaping handles the order within each run.
  for (let level = highest; level >= lowestOdd; level--) {
    for (let i = 0; i < runs.length;) {
      if (runs[i].level < level) {
        i++
        continue
      }
      let j = i + 1
      while (j < runs.length && runs[j].level >= level) j++
      for (let a = i, b = j - 1; a < b; a++, b--) {
        [runs[a], runs[b]] = [runs[b], runs[a]]
      }
      i = j
    }
  }
  return runs
}
