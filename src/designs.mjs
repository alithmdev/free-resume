// The designs. Each one is one column with real headings, so the programs companies use to sort resumes can read it.
const INK = '#161a22', SOFT = '#4a5162'
const has = (o, t) => Object.values(o).some(v => Array.isArray(v) ? v.some(x => t(x)) : t(v))
const join = (parts, sep) => parts.filter(p => p.text).flatMap((p, i) => i ? [{ ...p, text: sep, raw: true, href: undefined, field: undefined, ...sep.style }, p] : [p])
const url = s => /^https?:\/\//i.test(s) ? s : 'https://' + s
const web = s => /^(https?:\/\/)?[^\s@\/]+\.[^\s@]{2,}$/i.test(s) ? url(s) : undefined
const mail = s => /^[^\s@<>"?:&#]+@[^\s@<>"?:&#]+$/u.test(s) ? 'mailto:' + s : undefined

const contact = (r, t) => [{ text: t(r.email), field: 'email', href: mail(t(r.email)) }, { text: t(r.phone), field: 'phone' }, { text: t(r.location), field: 'location' }, { text: t(r.website).replace(/^https?:\/\/(www\.)?|\/$/gi, ''), field: 'website', href: web(t(r.website)) }]
// In a right-to-left resume the email and the website get a line of their own: some readers scramble them there.
const rows = ({ r, tidy: t, rtl }) => { const L = contact(r, t).filter(s => s.text); return rtl ? [L.filter(s => !s.href && s.field !== 'phone'), L.filter(s => s.href || s.field === 'phone')].filter(x => x.length) : [L] }
const when = (r, t) => [...new Set([t(r.start), t(r.end)])].filter(Boolean).join(' – ')

// The parts in reading order. S says how a design sets each kind of line.
function body({ r, letter: l, put, tidy: t, names }, S) {
  if (l) { // a cover letter: the same head, then a letter
    const T = { ...S.text, size: Math.max(S.text.size + .4, 10.8), lead: 1.5, indent: 0, after: 0 }, line = (text, k, o) => put([{ text, field: 'letter.' + k }], { ...T, ...o }), to = l.to.map((x, i) => [x, i]).filter(([x]) => t(x))
    line(l.date, 'date', { before: 24, after: 12 }); to.forEach(([x, i], n) => line(x, 'to.' + i, { after: n < to.length - 1 ? 0 : 14, keep: n < to.length - 1 }))
    put([{ text: l.subject, field: 'letter.subject', ...S.role, size: Math.max(S.role.size ?? S.entry.size ?? 0, T.size) }], { ...S.entry, indent: 0, before: 4, after: 8, tag: 'H2', keep: true }); line(l.hello, 'hello', { after: 8, keep: true })
    l.body.forEach((x, i) => line(x, 'body.' + i, { after: 8 })); line(l.bye, 'bye', { before: 14, after: 6, keep: true }); put([{ text: l.name, field: 'name' }], { ...T, face: S.entry.face }); return
  }
  const paragraphs = (text, field) => (text ?? '').split('\n').forEach(x => put([{ text: x, field }], S.text))
  const bullets = (L, path) => { const list = {}; (L ?? []).forEach((x, i) => put([{ text: x, field: `${path}.${i}` }], { ...S.item, tag: 'LI', list })) }
  const entry = (row, path, a, b, keys) => {
    // Dates stay in the line. At the right edge some programs read them as a column of their own, far away from the job.
    const place = t(row.location), dates = when(row, t), after = row.bullets?.some(t), comma = { text: S.rtl ? '، ' : ', ', raw: true }, D = { text: dates, field: `${path}.start`, ...S.dates }, B = { text: a ? b : '', field: `${path}.${keys[1]}`, ...S.place }, P = { text: place, field: `${path}.location`, ...S.place }
    const up = S.beside ? [B] : [], low = (S.beside ? [D, P] : [B, P, D]).filter(s => s.text)
    put([{ text: a || b, field: `${path}.${a ? keys[0] : keys[1]}`, ...S.role }, ...up.filter(s => s.text).flatMap(s => [{ ...comma, ...S.role }, { ...s, ...S.beside }])], { ...S.entry, tag: 'H3', keep: after || !!low.length })
    if (low.length) put(low.flatMap((s, i) => [...i ? [s === D ? { text: '   ·   ', raw: true, ...S.place } : { ...comma, ...low[i - 1] === D ? S.dates : S.place }] : [], s]), { ...S.line, keep: after })
    bullets(row.bullets, path + '.bullets')
  }
  const head = (text, field) => put([{ text, field, ...S.title }], { ...S.head, tag: 'H2', keep: true }), full = L => (L ?? []).map((x, i) => [x, i]).filter(([x]) => typeof x === 'string' ? t(x) : has(x, t))
  const N = { ...OWN, ...names }
  if (t(r.summary)) { head(N.summary, 'summary'); paragraphs(r.summary, 'summary') }
  const work = full(r.work); if (work.length) { head(N.work, 'work'); for (const [j, i] of work) entry(j, `work.${i}`, t(j.role), t(j.company), ['role', 'company']) }
  const study = full(r.education); if (study.length) { head(N.education, 'education'); for (const [j, i] of study) entry(j, `education.${i}`, t(j.degree), t(j.school), ['degree', 'school']) }
  const skills = full(r.skills); if (skills.length) { head(N.skills, 'skills'); put(skills.flatMap(([x, i], k) => [...k ? [{ text: S.rtl ? '، ' : ', ', raw: true, field: 'skills' }] : [], { text: t(x), field: 'skills' }]), S.text) }
  const made = full(r.projects); if (made.length) { head(N.projects, 'projects'); for (const [p, i] of made) {
    const path = `projects.${i}`, l = t(p.link), desc = t(p.description), rest = desc || p.bullets?.some(t); put([{ text: t(p.name) || l, field: t(p.name) ? `${path}.name` : `${path}.link`, ...S.role }], { ...S.entry, tag: 'H3', keep: !!(rest || l && t(p.name)) })
    if (l && t(p.name)) put([{ text: l, field: `${path}.link`, href: web(l), ...S.place }], { ...S.line, keep: !!rest }); paragraphs(p.description, `${path}.description`); bullets(p.bullets, path + '.bullets') } }
  for (const [c, i] of full(r.custom)) { head(t(c.title) || N.more, `custom.${i}.title`); bullets(c.items, `custom.${i}.items`) }
}
const OWN = { summary: 'Summary', work: 'Work experience', education: 'Education', skills: 'Skills', projects: 'Projects', more: 'More' }

// Fonts to choose from. Every design has its own; one of these can take over.
export const FONTS = {
  crisp: { text: ['sans', 'viet', 'more'], bold: ['sans-b', 'viet-b', 'more-b'] },
  open: { text: ['viet', 'more'], bold: ['viet-b', 'more-b'] },
  plain: { text: ['more', 'viet'], bold: ['more-b', 'viet-b'] },
  book: { text: ['crim', 'serif', 'more'], bold: ['crim-b', 'serif-b', 'more-b'], soft: ['crim-i', 'serif-i', 'more'] },
  novel: { text: ['serif', 'more'], bold: ['serif-b', 'more-b'], soft: ['serif-i', 'more'] },
}
export function facesOf(D, font) { const F = FONTS[font]; return F ? Object.fromEntries(Object.keys(D.faces).map(k => [k, k === 'text' ? F.text : k === 'soft' ? F.soft ?? F.text : F.bold])) : D.faces }

export const DESIGNS = {
  classic: {
    base: 10.4, margin: { top: 50, bottom: 50, side: 58 },
    faces: { text: ['serif', 'more'], bold: ['serif-b', 'more-b'], soft: ['serif-i', 'more'] },
    colors: { ink: '#161a22', blue: '#1f3fd1', wine: '#8a1c3b', green: '#0f5f4a' },
    draw(c) {
      const { r, put, tidy: t, color, width, measure } = c, line = { h: .75, color: color === INK ? '#9aa1b1' : color }
      const name = t(r.name), size = Math.max(22, Math.min(31, 31 * width / Math.max(1, measure(name, 'text', 31))))
      put([{ text: name, field: 'name', color }], { face: 'text', size, lead: 1.16, align: 'center', tag: 'H1', after: 1, keep: true })
      put([{ text: r.headline, field: 'headline', face: 'soft', color: SOFT }], { face: 'soft', size: 12.5, lead: 1.35, align: 'center', after: 3, keep: true })
      for (const L of rows(c)) put(join(L, '   ·   ').map(s => ({ ...s, color: SOFT })), { face: 'text', size: 9.6, lead: 1.5, align: 'center', after: 4 })
      body(c, { rtl: c.rtl, text: { face: 'text', size: 10.4, lead: 1.46, after: 2 }, item: { face: 'text', size: 10.4, lead: 1.42, indent: 14, mark: { text: '•', color }, markAt: 3, before: 1.5 }, entry: { face: 'bold', size: 11, lead: 1.4, before: 8 }, role: {}, beside: { face: 'text', color: INK }, dates: { face: 'soft', color: SOFT }, place: { face: 'soft', color: SOFT }, line: { face: 'soft', size: 10.4, lead: 1.35, after: 1.5 }, title: { color }, head: { face: 'bold', size: 12.6, lead: 1.35, before: 15, after: 5, under: { down: 1, ...line } } })
    },
  },
  bold: {
    base: 10.4, margin: { top: 46, bottom: 46, side: 46 },
    faces: { text: ['sans', 'viet', 'more'], bold: ['sans-b', 'viet-b', 'more-b'], big: ['big', 'viet-b', 'more-b'] },
    colors: { blue: '#2036c9', ink: '#161a22', wine: '#8a1c3b', green: '#0b5a47' },
    draw(c) {
      const { r, put, tidy: t, color, width, measure, head } = c, name = t(r.name), size = Math.max(30, Math.min(58, 58 * width / Math.max(1, measure(name, 'big', 58)))), white = '#ffffff'
      put([{ text: name, field: 'name', color: white }], { face: 'big', size, lead: 1.0, tag: 'H1', after: 5 })
      put([{ text: r.headline, field: 'headline', color: white }], { face: 'text', size: 15, lead: 1.3, after: 5 })
      rows(c).forEach((L, i) => put(join(L.map(s => ({ ...s, color: white })), '   ·   '), { face: 'text', size: 9.8, lead: 1.5, before: i ? 0 : 5, align: c.rtl ? 'end' : '' }))
      const lines = head()
      body(c, { rtl: c.rtl, text: { face: 'text', size: 10.4, lead: 1.46, after: 2 }, item: { face: 'text', size: 10.4, lead: 1.42, indent: 13, mark: { text: '•', color, face: 'bold' }, markAt: 0, before: 2 }, entry: { face: 'bold', size: 12, lead: 1.35, before: 10 }, role: {}, dates: { face: 'bold', size: 10, color }, place: { color: SOFT }, line: { face: 'text', size: 10.4, lead: 1.4, after: 2 }, title: { color }, head: { face: 'big', size: 17, lead: 1.2, before: 20, after: 3 } })
      return { lines, color, pad: [40, lines.length ? 24 : 60], gap: 4 }
    },
  },
  press: {
    base: 11.4, margin: { top: 54, bottom: 50, side: 62 },
    faces: { text: ['crim', 'serif', 'more'], bold: ['crim-b', 'serif-b', 'more-b'], soft: ['crim-i', 'serif-i', 'more'], big: ['gloock', 'serif-b', 'more-b'] },
    colors: { ink: '#161a22', red: '#a3231f', blue: '#1b3a8f', green: '#17553f' },
    draw(c) {
      const { r, put, tidy: t, color, width, measure } = c, name = t(r.name), size = Math.max(28, Math.min(50, 50 * width / Math.max(1, measure(name, 'big', 50))))
      put([{ text: name, field: 'name', color: INK }], { face: 'big', size, lead: 1.02, tag: 'H1', after: 3, keep: true, rule: { up: 12, h: 4, color } })
      put([{ text: r.headline, field: 'headline', color }], { face: 'soft', size: 17, lead: 1.25, after: 6, keep: true })
      for (const L of rows(c)) put(join(L, '   ·   ').map(s => ({ ...s, color: SOFT })), { face: 'text', size: 10.8, lead: 1.45, after: 2 })
      body(c, { rtl: c.rtl, text: { face: 'text', size: 11.4, lead: 1.36, after: 2 }, item: { face: 'text', size: 11.4, lead: 1.34, indent: 14, mark: { text: '–', color: SOFT }, markAt: 1, before: 1.5 }, entry: { face: 'bold', size: 12.6, lead: 1.3, before: 9 }, role: {}, dates: { color: INK }, place: { face: 'soft', color: SOFT }, line: { face: 'text', size: 11.4, lead: 1.3, after: 2 }, title: { color: INK }, head: { face: 'big', size: 17, lead: 1.2, before: 22, after: 4, rule: { up: 9, h: .75, color: '#161a22' } } })
    },
  },
  margin: {
    base: 9.8, margin: { top: 56, bottom: 52, side: 52 },
    faces: { text: ['viet', 'more'], bold: ['viet-b', 'more-b'] },
    colors: { green: '#0b6b4f', blue: '#1f49d8', plum: '#7a2a78', ink: '#161a22' },
    draw(c) {
      const { r, put, tidy: t, color, width, measure } = c, in_ = 96, name = t(r.name), size = Math.max(22, Math.min(34, 34 * width / Math.max(1, measure(name, 'text', 34))))
      put([{ text: name, field: 'name', color: INK }], { face: 'text', size, lead: 1.1, tag: 'H1', after: 3, keep: true })
      put([{ text: r.headline, field: 'headline', color }], { face: 'bold', size: 11.5, lead: 1.4, after: 3, keep: true })
      for (const L of rows(c)) put(join(L, '     ').map(s => ({ ...s, color: SOFT })), { face: 'text', size: 9.2, lead: 1.5, after: 8 })
      body(c, { rtl: c.rtl, text: { face: 'text', size: 9.8, lead: 1.5, indent: in_, after: 2 }, item: { face: 'text', size: 9.8, lead: 1.46, indent: in_ + 12, mark: { text: '•', color }, markAt: in_, before: 2 }, entry: { face: 'bold', size: 10.6, lead: 1.4, indent: in_, before: 11 }, role: {}, dates: { color }, place: { color: SOFT }, line: { face: 'text', size: 9.8, lead: 1.4, indent: in_, after: 2 }, title: { color }, head: { face: 'bold', size: 10.6, lead: 1.4, before: 20, after: 0, rule: { up: 8, h: .6, color: '#ccd2df' } } })
    },
  },
  stripe: {
    base: 9.9, margin: { top: 48, bottom: 48, side: 58 },
    faces: { text: ['sans', 'viet', 'more'], bold: ['sans-b', 'viet-b', 'more-b'], big: ['outfit-b', 'viet-b', 'more-b'] },
    colors: { orange: '#b8450a', blue: '#1a46d2', teal: '#0c6470', ink: '#161a22' },
    page: ({ h, color }) => [[0, 0, 22, h, color]],
    draw(c) {
      const { r, put, tidy: t, color, width, measure } = c, name = t(r.name), size = Math.max(26, Math.min(44, 44 * width / Math.max(1, measure(name, 'big', 44))))
      put([{ text: name, field: 'name', color }], { face: 'big', size, lead: 1, tag: 'H1', after: 4, keep: true })
      put([{ text: r.headline, field: 'headline', color: INK }], { face: 'text', size: 14, lead: 1.3, after: 4, keep: true })
      for (const L of rows(c)) put(join(L, '   |   ').map(s => ({ ...s, color: SOFT })), { face: 'text', size: 9.6, lead: 1.5, after: 2 })
      body(c, { rtl: c.rtl, text: { face: 'text', size: 9.9, lead: 1.46, after: 2 }, item: { face: 'text', size: 9.9, lead: 1.42, indent: 13, mark: { text: '•', color }, markAt: 1, before: 2 }, entry: { face: 'bold', size: 11.4, lead: 1.35, before: 10 }, role: {}, beside: { face: 'text', color: INK }, dates: { face: 'bold', size: 9.6, color: INK }, place: { color: SOFT }, line: { face: 'text', size: 9.9, lead: 1.4, after: 2 }, title: { color: INK }, head: { face: 'big', size: 14.5, lead: 1.2, before: 20, after: 8, under: { down: 2, h: 2, color } } })
    },
  },
  compact: {
    base: 9.4, margin: { top: 36, bottom: 34, side: 44 },
    faces: { text: ['more', 'viet'], bold: ['more-b', 'viet-b'] },
    colors: { blue: '#23408f', ink: '#161a22', green: '#22573f', wine: '#7c2036' },
    draw(c) {
      const { r, put, tidy: t, color, width, measure } = c, name = t(r.name), size = Math.max(18, Math.min(23, 23 * width / Math.max(1, measure(name, 'bold', 23)))), pale = '#' + [1, 3, 5].map(i => Math.round(255 - (255 - parseInt(color.slice(i, i + 2), 16)) * .11).toString(16).padStart(2, '0')).join('')
      put([{ text: name, field: 'name', color: INK }], { face: 'bold', size, lead: 1.15, tag: 'H1', after: 1, keep: true })
      put([{ text: r.headline, field: 'headline', color: INK }], { face: 'text', size: 11, lead: 1.35, after: 1, keep: true })
      for (const L of rows(c)) put(join(L, '  ·  ').map(s => ({ ...s, color: SOFT })), { face: 'text', size: 9.2, lead: 1.45, after: 2 })
      body(c, { rtl: c.rtl, text: { face: 'text', size: 9.4, lead: 1.36, after: 1 }, item: { face: 'text', size: 9.4, lead: 1.34, indent: 11, mark: { text: '•', color: INK }, markAt: 1, before: 1 }, entry: { face: 'bold', size: 9.8, lead: 1.35, before: 6 }, role: {}, beside: { face: 'text', color: INK }, dates: { color: SOFT }, place: { color: SOFT }, line: { face: 'text', size: 9.4, lead: 1.3, after: 1 }, title: { color }, head: { face: 'bold', size: 10.4, lead: 1.3, before: 13, after: 5, fill: { x: 7, y: 2.5, color: pale } } })
    },
  },
}
