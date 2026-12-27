import test from 'node:test'
import assert from 'node:assert/strict'
import { direction, levels, mirror, visualRuns } from '../src/bidi.mjs'

function checkLevels(text, expected, base = 'auto') {
  const actual = levels(text, base)
  assert.ok(actual instanceof Uint8Array)
  assert.deepEqual([...actual], expected, text)
}

// Show the physical character order for examples without combining marks.
function visual(text, base = 'auto') {
  const baseLevel = (base === 'auto' ? direction(text) : base) === 'rtl' ? 1 : 0
  const runs = visualRuns(text, 0, text.length, levels(text, base), baseLevel)
  return runs.map(({ start, end, level }) => {
    const part = text.slice(start, end)
    return level & 1 ? Array.from(part).reverse().map(mirror).join('') : part
  }).join('')
}

test('first strong character and default direction', () => {
  for (const text of ['', '123', '١٢٣ • ۴۵', '… 12 Latin', 'Ελληνικά', 'Кириллица']) {
    assert.equal(direction(text), 'ltr', text)
  }
  for (const text of ['123 نص', '• עברית', '۱۲۳ فارسی', '۔۔۔ اردو', '\u064eس', '🙂 א']) {
    assert.equal(direction(text), 'rtl', text)
  }
  assert.equal(direction('\u200eس'), 'ltr')
  assert.equal(direction('\u200fA'), 'rtl')
  assert.equal(direction('\u061cA'), 'rtl')
  assert.equal(direction('\u202b123\u202c A'), 'ltr')
})

test('empty text', () => {
  checkLevels('', [])
  assert.deepEqual(visualRuns('', 0, 0, levels(''), 0), [])
  assert.deepEqual(visualRuns('abc', 2, 2, levels('abc'), 0), [])
})

// Each expected string lists characters from the left edge of the line to the right.
const lines = [
  ['plain English', 'plain English'],
  ['نص عربي', 'يبرع صن'],
  ['نص with English هنا', 'انه with English صن'],
  ['use نص عربي here', 'use يبرع صن here'],
  ['نص +000-12-34 هنا', 'انه 34-12-000+ صن'],
  ['نص 01/2030 – 02/2031 هنا', 'انه 02/2031 – 01/2030 صن'],
  ['نص 2001–2004', '2004–2001 صن'],
  ['نص 12.3/45:67 هنا', 'انه 12.3/45:67 صن'],
  ['cost $20 + 10%', 'cost $20 + 10%'],
  ['نص 10% و $20', '20$ و %10 صن'],
  ['س ABC €20 10% ص', 'ص ABC €20 10% س'],
  ['א $12 34% ב', 'ב 34% $12 א'],
  ['א +12-34 ב', 'ב 12-34+ א'],
  ['نص ١٢٣٫٤٥٪ هنا', 'انه ٪١٢٣٫٤٥ صن'],
  ['س ١٢،٣٤ ص', 'ص ١٢،٣٤ س'],
  ['نص https://demo.invalid/x-7 هنا', 'انه https://demo.invalid/x-7 صن'],
  ['A (نص B) C', 'A (صن B) C'],
  ['س (A نص) ص', 'ص (صن A) س'],
  ['س A (B) C ص', 'ص A (B) C س'],
  ['A س [ص] ب Z', 'A ب [ص] س Z'],
  ['س «abc» ص', 'ص «abc» س'],
  ['س • A:12 ص', 'ص A:12 • س'],
  ['نص ABC   ', '   ABC صن'],
  ['123 ...', '123 ...'],
]

for (const [input, expected] of lines) {
  test(`visual order of ${JSON.stringify(input)}`, () => {
    assert.equal(visual(input), expected)
  })
}

test('explicit paragraph direction and independent paragraphs', () => {
  checkLevels('123', [0, 0, 0], 'ltr')
  checkLevels('123', [2, 2, 2], 'rtl')
  checkLevels('abc', [2, 2, 2], 'rtl')
  checkLevels('س a', [1, 0, 0], 'ltr')
  checkLevels('a س', [2, 1, 1], 'rtl')
  checkLevels('س\nA\n١', [1, 1, 0, 0, 2])
  assert.equal(visual('ABC نص', 'rtl'), 'صن ABC')
  assert.equal(visual('نص ABC', 'ltr'), 'صن ABC')
})

test('Arabic and Hebrew give different contexts to European numbers', () => {
  checkLevels('س12-34', [1, 2, 2, 1, 2, 2])
  checkLevels('א12-34', [1, 2, 2, 2, 2, 2])
  checkLevels('א12+34', [1, 2, 2, 2, 2, 2])
  checkLevels('س12,34', [1, 2, 2, 2, 2, 2])
  checkLevels('س12:34', [1, 2, 2, 2, 2, 2])
  checkLevels('س12/34', [1, 2, 2, 2, 2, 2])
  checkLevels('س12−34', [1, 2, 2, 1, 2, 2])
  checkLevels('א12−34', [1, 2, 2, 2, 2, 2])
  checkLevels('س A12', [1, 1, 2, 2, 2])
})

test('Arabic-Indic and extended Arabic-Indic digits', () => {
  checkLevels('١٢٣', [2, 2, 2], 'ltr')
  checkLevels('۱۲۳', [0, 0, 0], 'ltr')
  checkLevels('س۱۲۳', [1, 2, 2, 2])
  checkLevels('١٢٫٣٤', [2, 2, 2, 2, 2])
  checkLevels('١٢٬٣٤٥', [2, 2, 2, 2, 2, 2])
  checkLevels('A١-٢B', [0, 2, 1, 2, 0])
})

test('currency and percent are absorbed only by European numbers', () => {
  checkLevels('A$$12%%', [0, 0, 0, 0, 0, 0, 0])
  checkLevels('א$$12%%', [1, 2, 2, 2, 2, 2, 2])
  checkLevels('س$$12%%', [1, 1, 1, 2, 2, 1, 1])
  checkLevels('س€١٢٪', [1, 1, 2, 2, 1])
  checkLevels('א£12%', [1, 2, 2, 2, 2])
})

test('marks inherit their preceding type and remain in the shaping run', () => {
  const text = 'نَصّ 12'
  checkLevels(text, [1, 1, 1, 1, 1, 2, 2])
  const runs = visualRuns(text, 0, text.length, levels(text), 1)
  assert.deepEqual(runs, [
    { start: 5, end: 7, level: 2 },
    { start: 0, end: 5, level: 1 },
  ])
  assert.equal(text.slice(runs[1].start, runs[1].end), 'نَصّ ')
  checkLevels('\u0301a', [1, 2], 'rtl')
  checkLevels('א\u05b01', [1, 1, 2])
  checkLevels('ا\u065112-3', [1, 1, 2, 2, 1, 2])
  checkLevels('1\u0301+2', [2, 2, 2, 2], 'rtl')
})

test('paired brackets use enclosed and preceding strong characters', () => {
  checkLevels('A (א) B', [0, 0, 0, 1, 0, 0, 0])
  checkLevels('ס (abc) צ', [1, 1, 1, 2, 2, 2, 1, 1, 1])
  checkLevels('A א [ב] Z', [0, 0, 1, 1, 1, 1, 1, 0, 0])
  checkLevels('aא([ב]c)ד', [0, 1, 0, 0, 1, 0, 0, 0, 1])
  checkLevels('aא(\u0301ב)\u0301z', [0, 1, 1, 1, 1, 1, 1, 0])
  checkLevels('aא〈ב〉z', [0, 1, 1, 1, 1, 0])
  checkLevels('aא<ב>c', [0, 1, 1, 1, 0, 0])
  checkLevels('aא(12)z', [0, 1, 1, 2, 2, 1, 0])
})

test('mirroring is symmetric and leaves ordinary characters alone', () => {
  for (const [a, b] of ['()', '[]', '{}', '<>', '«»', '‹›', '〈〉', '⟨⟩', '（）']) {
    assert.equal(mirror(a), b)
    assert.equal(mirror(b), a)
  }
  for (const c of ['a', 'س', '1', '•', '🙂', '']) assert.equal(mirror(c), c)
})

test('surrogate pairs share one level', () => {
  checkLevels('س🙂ص', [1, 1, 1, 1])
  checkLevels('س𐐀ص', [1, 2, 2, 1])
  checkLevels('A🙂B', [0, 0, 0, 0])
  checkLevels('س𝟙ص', [1, 2, 2, 1])
  assert.deepEqual(visualRuns('س𐐀ص', 0, 4, levels('س𐐀ص'), 1), [
    { start: 3, end: 4, level: 1 },
    { start: 1, end: 3, level: 2 },
    { start: 0, end: 1, level: 1 },
  ])
})

test('ignored controls do not interrupt number resolution', () => {
  checkLevels('א1\u202b-\u202c2', [1, 2, 2, 2, 2, 2])
  checkLevels('س\u200d12', [1, 1, 2, 2])
  checkLevels('\u2067A\u2069', [0, 0, 0])
  checkLevels('\u202a\u202c', [1, 1], 'rtl')
})

test('L1 resets trailing spaces of a wrapped line without changing paragraph levels', () => {
  const text = 'س A  B ص'
  const all = levels(text)
  const saved = all.slice()
  const expected = [
    { start: 3, end: 5, level: 1 },
    { start: 2, end: 3, level: 2 },
  ]
  assert.deepEqual([...all], [1, 1, 2, 2, 2, 2, 1, 1])
  assert.deepEqual(visualRuns(text, 2, 5, all, 1), expected)
  assert.deepEqual(visualRuns(text, 2, 5, all.slice(2, 5), 1), expected)
  assert.deepEqual(all, saved)

  const other = 'X س   ص Z'
  assert.deepEqual(visualRuns(other, 2, 6, levels(other), 0), [
    { start: 2, end: 3, level: 1 },
    { start: 3, end: 6, level: 0 },
  ])
})

test('L1 resets segment separators and preceding whitespace', () => {
  const text = 'Aא \tבZ'
  checkLevels(text, [0, 1, 1, 1, 1, 0])
  assert.deepEqual(visualRuns(text, 0, text.length, levels(text), 0), [
    { start: 0, end: 1, level: 0 },
    { start: 1, end: 2, level: 1 },
    { start: 2, end: 4, level: 0 },
    { start: 4, end: 5, level: 1 },
    { start: 5, end: 6, level: 0 },
  ])
})

test('every possible short line covers each code unit exactly once', () => {
  function check(text, remaining) {
    const boundaries = [0]
    for (const c of text) boundaries.push(boundaries.at(-1) + c.length)
    for (const baseLevel of [0, 1]) {
      const all = levels(text, baseLevel ? 'rtl' : 'ltr')
      assert.equal(all.length, text.length)
      for (const start of boundaries) {
        for (const end of boundaries) {
          if (start > end) continue
          const seen = new Uint8Array(text.length)
          const runs = visualRuns(text, start, end, all, baseLevel)
          for (const run of runs) {
            assert.ok(start <= run.start && run.start < run.end && run.end <= end)
            assert.ok(boundaries.includes(run.start) && boundaries.includes(run.end))
            assert.ok(Number.isInteger(run.level) && run.level >= 0 && run.level <= 2)
            for (let i = run.start; i < run.end; i++) seen[i]++
          }
          for (let i = 0; i < text.length; i++) {
            assert.equal(seen[i], i >= start && i < end ? 1 : 0)
          }
        }
      }
    }
    if (remaining) {
      for (const c of ['a', 'س', '1', ' ', '(', ')', '🙂']) check(text + c, remaining - 1)
    }
  }
  check('', 4)
})
