import assert from 'node:assert/strict'
import test from 'node:test'
import { blank, check, clean, load, save, toHtml, toText } from '../src/core.mjs'

const sample = () => ({
  name: 'Mira Cloudfern',
  headline: 'Map editor',
  email: 'mira@example.com',
  phone: '',
  location: 'Willow Bay',
  website: 'https://example.com/mira',
  summary: 'I make maps easier to read.\nMy work includes walking guides.',
  work: [{
    role: 'Map editor', company: 'Paper Grove', location: 'Willow Bay',
    start: '2023-04', end: 'Present',
    bullets: ['Edited 18 walking guides.', 'Tested routes with volunteers.'],
  }],
  education: [{
    degree: 'Diploma in design', school: 'Pebble College', location: 'Fern Hill',
    start: '2020', end: '2022', bullets: ['Studied type and layout.'],
  }],
  skills: ['Cartography', 'Proofreading'],
  projects: [{
    name: 'Pocket trails', link: 'https://example.org/trails',
    description: 'A folding guide to local paths.', bullets: ['Drew 12 maps.'],
  }],
  custom: [{ title: 'Volunteering', items: ['Ran a map reading workshop.'] }],
})

test('blank makes independent, empty forms', () => {
  const a = blank(), b = blank()
  assert.deepEqual(a, {
    name: '', headline: '', email: '', phone: '', location: '', website: '', summary: '',
    work: [], education: [], skills: [], projects: [], custom: [],
  })
  a.work.push({ role: 'Guide' })
  a.skills.push('Drawing')
  assert.deepEqual(b, blank())
  assert.notEqual(a.projects, b.projects)
  assert.notEqual(a.education, b.education)
  assert.notEqual(a.custom, b.custom)
})

test('empty and odd inputs are safe to use', () => {
  for (const input of [undefined, null, {}, [], 17, false, Symbol('odd'), 1n, 'text', Object.create(null)]) {
    assert.deepEqual(clean(input), blank())
    assert.equal(toText(input), '')
    assert.doesNotMatch(toHtml(input), /<h[123]\b|<ul\b|<li\b/)
    assert.deepEqual(load(save(input)), blank())
    assert.ok(check(input).some(s => /contact/i.test(s)))
  }
  const tricky = { get name() { throw new Error('Do not run this getter') }, skills: [null, {}, 4] }
  assert.deepEqual(clean(tricky), blank())
  const revoked = Proxy.revocable({}, {})
  revoked.revoke()
  assert.deepEqual(clean(revoked.proxy), blank())
})

test('null in every field, including every nested field', () => {
  const nulls = obj => Object.fromEntries(Object.keys(obj).map(key => [key, null]))
  const r = sample()
  assert.deepEqual(clean(nulls(r)), blank())
  const nested = { ...nulls(r), skills: [null] }
  for (const field of ['work', 'education', 'projects', 'custom']) {
    nested[field] = [null, nulls(r[field][0])]
  }
  assert.deepEqual(clean(nested), blank())
  assert.equal(toText(nested), '')
  assert.doesNotMatch(toHtml(nested), /null|undefined/)
})

test('clean trims text, normalizes line breaks, drops empty rows and keeps partial entries', () => {
  const r = {
    name: '  Mira\t Cloudfern  ', summary: ' First line \r\n \n Second line\u2028 Last line ',
    skills: ['  Maps ', '\n', null, 'Editing  '],
    work: [{}, { role: '  ', bullets: ['   '] }, { company: ' Grove ', bullets: ['', '  Made maps  '] }],
    education: [false, { degree: ' Diploma ' }],
    projects: [{ description: ' One\rTwo ' }, {}],
    custom: [{ title: ' ', items: [] }, { items: ['  An award  ', ''] }],
    unknown: 'not part of a resume',
  }
  const before = structuredClone(r), result = clean(r)
  assert.equal(result.name, 'Mira Cloudfern')
  assert.equal(result.summary, 'First line\nSecond line\nLast line')
  assert.deepEqual(result.skills, ['Maps', 'Editing'])
  assert.deepEqual(result.work, [{ role: '', company: 'Grove', location: '', start: '', end: '', bullets: ['Made maps'] }])
  assert.deepEqual(result.education, [{ degree: 'Diploma', school: '', location: '', start: '', end: '', bullets: [] }])
  assert.deepEqual(result.projects, [{ name: '', link: '', description: 'One\nTwo', bullets: [] }])
  assert.deepEqual(result.custom, [{ title: '', items: ['An award'] }])
  assert.ok(!Object.hasOwn(result, 'unknown'))
  assert.deepEqual(result, clean(result))
  assert.deepEqual(r, before)
})

test('text and list limits keep whole Unicode characters and wrap very long words', () => {
  const word = '𠮷'.repeat(20_000)
  const result = clean({
    name: word, summary: word,
    work: Array.from({ length: 100 }, () => ({ role: 'Editor', bullets: [word] })),
    skills: Array(200).fill('Writing'),
  })
  assert.equal(result.name, '𠮷'.repeat(160))
  assert.equal(result.summary, '𠮷'.repeat(4000))
  assert.equal(result.work.length, 60)
  assert.equal(result.work[0].bullets[0], '𠮷'.repeat(1000))
  assert.equal(result.skills.length, 150)
  const html = toHtml({ summary: word })
  assert.match(html, /overflow-wrap:\s*anywhere/)
  assert.ok(html.includes(result.summary))
  assert.ok(!html.includes('\ufffd'))
  assert.ok(check({ summary: word }).some(s => s.includes('220')))
})

test('the page has real headings and lists in reading order', () => {
  const html = toHtml(sample())
  const expected = [
    'Mira Cloudfern', 'mira@example.com', 'Summary', 'I make maps easier to read.',
    'Work experience', 'Map editor', 'Paper Grove', '2023-04 – Present', 'Edited 18 walking guides.',
    'Education', 'Diploma in design', 'Pebble College', 'Skills', 'Cartography',
    'Projects', 'Pocket trails', 'A folding guide to local paths.', 'Volunteering', 'Ran a map reading workshop.',
  ]
  let last = -1
  for (const value of expected) {
    const at = html.indexOf(value, last + 1)
    assert.ok(at > last, value)
    last = at
  }
  assert.equal((html.match(/<h1\b/g) || []).length, 1)
  assert.equal((html.match(/<h2\b/g) || []).length, 6)
  assert.equal((html.match(/<h3\b/g) || []).length, 3)
  assert.equal((html.match(/<li\b/g) || []).length, 7)
  assert.doesNotMatch(html, /<table\b|<img\b|<svg\b|column-count|display:\s*(grid|flex)/i)
  assert.match(html, /href="mailto:mira@example\.com"/)
  assert.match(html, /href="https:\/\/example\.org\/trails"/)
})

test('plain text has the same content and order without markup', () => {
  assert.equal(toText(sample()), [
    'Mira Cloudfern',
    'Map editor',
    'mira@example.com | Willow Bay | https://example.com/mira',
    '',
    'Summary',
    'I make maps easier to read.',
    'My work includes walking guides.',
    '',
    'Work experience',
    'Map editor | Paper Grove',
    'Willow Bay | 2023-04 – Present',
    '- Edited 18 walking guides.',
    '- Tested routes with volunteers.',
    '',
    'Education',
    'Diploma in design | Pebble College',
    'Fern Hill | 2020 – 2022',
    '- Studied type and layout.',
    '',
    'Skills',
    '- Cartography',
    '- Proofreading',
    '',
    'Projects',
    'Pocket trails',
    'https://example.org/trails',
    'A folding guide to local paths.',
    '- Drew 12 maps.',
    '',
    'Volunteering',
    '- Ran a map reading workshop.',
  ].join('\n'))
  assert.equal(toText({ custom: [{ items: ['An award'] }] }), 'Additional information\n- An award')
  assert.equal(toText({ name: '  Mira Cloudfern  ' }), 'Mira Cloudfern')
})

test('script tags, quotes and markup stay text in every section', () => {
  const attack = `</script><script>alert("x")</script><img src=x onerror='bad'>&`
  const r = {
    name: attack, email: attack, phone: attack, location: attack, website: attack, summary: attack,
    work: [{ company: attack, role: attack, location: attack, start: attack, end: attack, bullets: [attack] }],
    education: [{ school: attack, degree: attack, bullets: [attack] }],
    skills: [attack],
    projects: [{ name: attack, link: attack, description: attack, bullets: [attack] }],
    custom: [{ title: attack, items: [attack] }],
  }
  const html = toHtml(r), text = toText(r)
  assert.doesNotMatch(html, /<\/?script\b|<img\b|<a\b/i)
  assert.ok(html.includes('&lt;/script&gt;&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;'))
  assert.ok(html.includes('onerror=&#39;bad&#39;&gt;&amp;'))
  assert.equal(html.split('&lt;img').length - 1, text.split('<img').length - 1)
  assert.ok(text.includes(attack))
  assert.deepEqual(load(save(r)), clean(r))
})

test('only web and mail links become anchors, and attributes are escaped', () => {
  for (const bad of [
    'javascript:alert(1)', 'JaVaScRiPt:alert(1)', 'java\nscript:alert(1)',
    'data:text/html,<script>bad</script>', 'file:///resume', '//example.com',
    'ftp://example.com', 'https://', 'mailto:', 'mailto:mira@example.com%0aBcc:copy@example.com',
  ]) {
    const html = toHtml({ website: bad, projects: [{ link: bad }] })
    assert.doesNotMatch(html, /<a\b/i, bad)
  }
  for (const good of ['http://example.com', 'HTTPS://example.org/work', 'mailto:mira@example.com']) {
    assert.ok(toHtml({ website: good }).includes(`href="${good}"`))
  }
  const url = `https://example.com/?q="map"&a='one'`
  const html = toHtml({ website: url })
  assert.ok(html.includes('href="https://example.com/?q=&quot;map&quot;&amp;a=&#39;one&#39;"'))
  assert.equal(toText({ website: url }), url)
  const tricky = toHtml({ website: 'https://example.com/" onclick="bad' })
  assert.ok(!tricky.includes('" onclick="'))
})

test('right-to-left text survives printing, pasting and saving', () => {
  const r = { name: 'سما غيمة', summary: 'أصمم خرائط سهلة القراءة.', skills: ['تحرير النصوص', 'رسم الخرائط'] }
  const html = toHtml(r)
  assert.ok(html.includes('<h1 dir="auto">سما غيمة</h1>'))
  assert.ok(html.includes('<li dir="auto">رسم الخرائط</li>'))
  assert.ok(toText(r).includes(r.summary))
  assert.deepEqual(load(save(r)), clean(r))
})

test('both looks and paper sizes have print CSS and safe defaults', () => {
  for (const look of ['plain', 'compact']) {
    for (const paper of ['letter', 'a4']) {
      const html = toHtml(sample(), { look, paper })
      assert.ok(html.includes(`class="resume ${look}"`))
      assert.ok(html.includes(`@page { size: ${paper === 'a4' ? 'A4' : 'letter'};`))
      assert.ok(html.includes(`max-width: ${paper === 'a4' ? '210mm' : '8.5in'}`))
      assert.match(html, /@media print/)
      assert.match(html, /page-break-after:\s*avoid/)
      assert.match(html, /break-after:\s*avoid-page/)
    }
  }
  const defaults = toHtml({})
  assert.equal(toHtml({}, null), defaults)
  assert.equal(toHtml({}, { look: '"><script>bad</script>', paper: 'A4; } body { display:none' }), defaults)
  assert.match(defaults, /class="resume plain"/)
  assert.match(defaults, /size: letter/)
})

test('save and load round trip the cleaned resume with a version number', () => {
  const r = sample()
  r.name = '   Mira Cloudfern   '
  r.skills.push('', '  Drawing  ')
  const saved = save(r)
  assert.equal(JSON.parse(saved).version, 1)
  assert.deepEqual(load(saved), clean(r))
  assert.equal(save(load(saved)), saved)
  assert.deepEqual(load(save(blank())), blank())
})

test('load refuses broken JSON, unknown versions and wrong field types', () => {
  for (const bad of [null, {}, 42, '', '{', 'null', '[]', '{}', '{"version":1}', '{"version":1,"resume":{}}']) {
    assert.throws(() => load(bad), Error)
  }
  const file = JSON.parse(save(sample()))
  for (const version of [0, 2, '1', null]) {
    assert.throws(() => load(JSON.stringify({ ...file, version })), Error)
  }
  for (const change of [
    { name: null }, { email: [] }, { work: 'Guide' }, { work: [null] },
    { work: [{ ...file.resume.work[0], bullets: [42] }] },
    { education: [{}] }, { skills: [{}] }, { projects: [false] },
    { custom: [{ title: 'Other', items: 'text' }] },
    { skills: Array(151).fill('Writing') },
  ]) {
    assert.throws(() => load(JSON.stringify({ ...file, resume: { ...file.resume, ...change } })), Error)
  }
})

test('unknown and prototype keys never enter the resume or change other objects', () => {
  const file = JSON.parse(save(sample()))
  const extra = JSON.parse('{"__proto__":{"resumePolluted":true},"constructor":{"prototype":{"resumePolluted":true}},"prototype":{"resumePolluted":true},"extra":42}')
  const dirty = {
    ...file, ...extra,
    resume: {
      ...file.resume, ...extra,
      work: [{ ...file.resume.work[0], ...extra }],
      custom: [{ ...file.resume.custom[0], ...extra }],
    },
  }
  const result = load(JSON.stringify(dirty))
  assert.deepEqual(result, sample())
  assert.equal(Object.getPrototypeOf(result), Object.prototype)
  assert.equal(Object.getPrototypeOf(result.work[0]), Object.prototype)
  assert.equal({}.resumePolluted, undefined)
  assert.equal(Object.hasOwn(result, '__proto__'), false)
  assert.equal(Object.hasOwn(result.work[0], 'constructor'), false)
  const inherited = Object.create({ name: 'Inherited', work: sample().work })
  assert.deepEqual(clean(inherited), blank())
})

test('the file limit counts UTF-8 bytes, including ignored keys and spaces', () => {
  const saved = save(blank())
  const exact = saved + ' '.repeat(200_000 - Buffer.byteLength(saved))
  assert.equal(Buffer.byteLength(exact), 200_000)
  assert.deepEqual(load(exact), blank())
  assert.throws(() => load(exact + ' '), /200 KB/)
  const wide = JSON.stringify({ ...JSON.parse(saved), extra: '界'.repeat(70_000) })
  assert.ok(wide.length < 200_000 && Buffer.byteLength(wide) > 200_000)
  assert.throws(() => load(wide), /200 KB/)
  const huge = { work: Array.from({ length: 30 }, () => ({ bullets: Array(10).fill('x'.repeat(1000)) })) }
  assert.throws(() => save(huge), /200 KB/)
})

test('thirty jobs stay in order and get a page-length hint', () => {
  const work = Array.from({ length: 30 }, (_, i) => ({
    role: `Guide ${i + 1}`, company: `Grove ${i + 1}`,
    start: String(1990 + i), end: String(1991 + i),
    bullets: [`Edited guide ${i + 1}.`],
  }))
  const r = { email: 'mira@example.com', work }
  assert.equal(clean(r).work.length, 30)
  assert.equal(load(save(r)).work.length, 30)
  assert.equal((toHtml(r).match(/<h3\b/g) || []).length, 30)
  assert.ok(toText(r).indexOf('Guide 1 |') < toText(r).indexOf('Guide 30 |'))
  const hints = check(r)
  assert.ok(hints.some(s => /two pages/i.test(s)))
  assert.ok(hints.some(s => /same word/i.test(s)))
  assert.ok(!hints.some(s => /contact|dates/i.test(s)))
})

test('check gives plain hints for missing contact, missing dates and reversed dates', () => {
  assert.deepEqual(check(sample()), [])
  assert.ok(check({}).some(s => /contact/i.test(s)))
  for (const job of [{ role: 'Guide' }, { role: 'Guide', start: '2022' }, { role: 'Guide', end: '2023' }]) {
    assert.ok(check({ work: [job] }).some(s => /dates to each job/i.test(s)))
  }
  for (const [start, end] of [
    ['2025', '2024'], ['2024-11', '2024-02'], ['2024-02-12', '2024-02-11'],
    ['October 2023', 'Mar 2023'], ['12/2022', '01/2022'],
  ]) {
    for (const field of ['work', 'education']) {
      assert.ok(check({ [field]: [{ start, end }] }).some(s => /after an end date/i.test(s)), `${start} to ${end}`)
    }
  }
  for (const [start, end] of [
    ['2023', 'Present'], ['2022', '2022'], ['2024-11', '2024'], ['2023-01', '2023-02'], ['Spring', 'Autumn'],
  ]) {
    assert.ok(!check({ work: [{ start, end }] }).some(s => /after an end date/i.test(s)))
  }
})

test('check counts characters, repeated opening words and unfinished placeholders', () => {
  assert.ok(!check({ summary: '𠮷'.repeat(220) }).some(s => s.includes('220')))
  assert.ok(check({ summary: '𠮷'.repeat(221) }).some(s => s.includes('220')))
  const bullets = ['Made a guide.', 'made a map.', 'Made a poster.']
  assert.ok(check({ work: [{ bullets }] }).some(s => /same word/i.test(s)))
  assert.ok(!check({ work: [{ bullets: bullets.slice(0, 2) }] }).some(s => /same word/i.test(s)))
  assert.ok(check({ summary: 'كتبت دليلاً\nكتبت مقالاً\nكتبت تقريراً' }).some(s => /same word/i.test(s)))
  for (const text of ['TODO', 'Your name', 'Lorem ipsum', '[Company]', '{{job title}}', 'TBD']) {
    assert.ok(check({ projects: [{ description: text }] }).some(s => /placeholder/i.test(s)), text)
  }
  const hints = check({ name: '<img src=x>', summary: '[Add summary]' })
  assert.ok(hints.every(s => typeof s === 'string' && s.length < 100 && !s.includes('<')))
})
