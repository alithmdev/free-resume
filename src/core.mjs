// A resume stays on this device. The same functions run in Node and in a browser.
// Text limits count Unicode characters. Lists have a maximum length and an item shape.

const MAX_BYTES = 200_000
const VERSION = 1
const dated = { location: 160, start: 40, end: 40, bullets: [50, 1000] }
const shape = {
  name: 160, headline: 200, email: 320, phone: 60, location: 160, website: 1000, summary: 4000,
  work: [60, { role: 200, company: 200, ...dated }],
  education: [60, { degree: 200, school: 200, ...dated }],
  skills: [150, 160],
  projects: [60, { name: 200, link: 1000, description: 2000, bullets: [50, 1000] }],
  custom: [20, { title: 160, items: [100, 1000] }],
}

export const LATER = new Set(['headline'])

const record = x => x !== null && typeof x === 'object' && !Array.isArray(x)
const own = (x, key) => Object.getOwnPropertyDescriptor(x, key)?.value
const invalid = () => { throw new Error('This is not a resume in the expected format') }
const tooLarge = () => { throw new Error('The resume file must be 200 KB or smaller') }
const bytes = text => new TextEncoder().encode(text).length

function tidy(text, limit, multiline) {
  const s = text.replace(/[\u0000-\u0009\u000b\u000c\u000e-\u001f\u007f-\u009f]+/g, ' ').trim()
  const clipped = Array.from(s.slice(0, limit * 2)).slice(0, limit).join('')
  return clipped.split(/[\r\n\u2028\u2029]+/).map(line => line.trim().replace(/\s+/gu, ' '))
    .filter(Boolean).join(multiline ? '\n' : ' ')
}

// Only keys from the shape are ever copied. Never merge imported objects into another object.
// Forms can be incomplete. Saved files must have every field with its expected type.
function read(value, rule, strict, key = '') {
  if (typeof rule === 'number') {
    if (typeof value !== 'string') {
      if (strict) invalid()
      return ''
    }
    return tidy(value, rule, key === 'summary' || key === 'description')
  }
  if (Array.isArray(rule)) {
    const [limit, itemRule] = rule
    if (!Array.isArray(value)) {
      if (strict) invalid()
      return []
    }
    if (strict && value.length > limit) invalid()
    const out = [], count = Math.min(value.length, limit)
    for (let i = 0; i < count; i++) {
      const item = read(own(value, i), itemRule, strict)
      if (typeof item === 'string' ? item : Object.values(item).some(x => x.length)) out.push(item)
    }
    return out
  }
  if (!record(value)) {
    if (strict) invalid()
    value = {}
  }
  const out = {}
  for (const [field, fieldRule] of Object.entries(rule)) {
    const given = own(value, field) // a field that came later is missing in an older file
    out[field] = read(given, fieldRule, strict && !(given === undefined && LATER.has(field)), field)
  }
  return out
}

/** A new, independent form with empty strings and empty lists. */
export const blank = () => read({}, shape, false)

/** Trim form values, keep the known fields and drop empty entries without changing the input. */
export function clean(resume) {
  try { return read(resume, shape, false) } catch { return blank() }
}

/** JSON for a local file. A file we save must also fit through load. */
export function save(resume) {
  const text = JSON.stringify({ version: VERSION, resume: clean(resume) })
  if (text.length > MAX_BYTES || bytes(text) > MAX_BYTES) tooLarge()
  return text
}

export function load(text) {
  if (typeof text !== 'string') invalid()
  if (text.length > MAX_BYTES || bytes(text) > MAX_BYTES) tooLarge()
  let file
  try { file = JSON.parse(text) } catch { invalid() }
  if (!record(file) || own(file, 'version') !== VERSION) invalid()
  return read(own(file, 'resume'), shape, true)
}

const link = (text, href = text) => text && { text, href }
const words = part => typeof part === 'string' ? part : part.text
const dates = row => [row.start, row.end].filter(Boolean).join(' – ')

// One reading order for the printed page, pasted text and writing hints.
function blocks(r) {
  const out = []
  function add(tag, ...parts) {
    parts = parts.filter(Boolean)
    if (parts.length) out.push({ tag, parts })
  }
  const paragraphs = text => text.split('\n').forEach(line => add('p', line))
  const email = /^[^\s@<>"?:&#]+@[^\s@<>"?:&#]+$/u.test(r.email) ? link(r.email, 'mailto:' + r.email) : r.email
  add('h1', r.name)
  add('p', r.headline)
  add('p', email, r.phone, r.location, link(r.website))

  if (r.summary) {
    add('h2', 'Summary')
    paragraphs(r.summary)
  }
  if (r.work.length) add('h2', 'Work experience')
  for (const job of r.work) {
    add('h3', job.role, job.company)
    add('p', job.location, dates(job))
    add('ul', ...job.bullets)
  }
  if (r.education.length) add('h2', 'Education')
  for (const study of r.education) {
    add('h3', study.degree, study.school)
    add('p', study.location, dates(study))
    add('ul', ...study.bullets)
  }
  if (r.skills.length) {
    add('h2', 'Skills')
    add('ul', ...r.skills)
  }
  if (r.projects.length) add('h2', 'Projects')
  for (const project of r.projects) {
    add('h3', project.name)
    add('p', link(project.link))
    paragraphs(project.description)
    add('ul', ...project.bullets)
  }
  for (const section of r.custom) {
    add('h2', section.title || 'Additional information')
    add('ul', ...section.items)
  }
  return out
}

function lines({ tag, parts }) {
  const text = parts.map(words)
  return tag === 'ul' ? text : [text.join(' | ')]
}

/** Plain text for a form or a text editor. Links keep their visible addresses. */
export function toText(resume) {
  return blocks(clean(resume)).map(block => {
    const text = lines(block)
    if (block.tag === 'ul') return text.map(s => '- ' + s).join('\n')
    return (block.tag === 'h2' ? '\n' : '') + text[0]
  }).join('\n').trim()
}

const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }
const escape = text => text.replace(/[&<>"']/g, c => entities[c])

function safeLink(href) {
  if (!/^(?:https?:\/\/|mailto:)/i.test(href)) return false
  try {
    const u = new URL(href)
    if (u.protocol === 'mailto:') return !!u.pathname && !/%0[ad]/i.test(href)
    return (u.protocol === 'http:' || u.protocol === 'https:') && !!u.hostname
  } catch { return false }
}

function htmlPart(part) {
  const text = escape(words(part))
  if (typeof part === 'string' || !safeLink(part.href)) return text
  return `<a href="${escape(part.href)}" rel="noreferrer">${text}</a>`
}

function htmlBlock({ tag, parts }) {
  if (tag === 'ul') {
    const items = parts.map(s => `<li dir="auto">${htmlPart(s)}</li>`).join('\n')
    return `<ul dir="auto">\n${items}\n</ul>`
  }
  return `<${tag} dir="auto">${parts.map(htmlPart).join(' | ')}</${tag}>`
}

function styles(paper) {
  const a4 = paper === 'a4'
  return `<style>
@page { size: ${a4 ? 'A4' : 'letter'}; margin: 16mm; }
.resume {
  box-sizing: border-box;
  color: #171717;
  background: white;
  font: 11pt/1.4 Arial, Helvetica, sans-serif;
  overflow-wrap: anywhere;
  text-align: start;
}
.resume h1, .resume h2, .resume h3 {
  line-height: 1.2;
  page-break-after: avoid;
  break-after: avoid-page;
  page-break-inside: avoid;
  break-inside: avoid;
}
.resume h1 { font-size: 24pt; margin: 0 0 4pt; }
.resume h2 { font-size: 14pt; margin: 14pt 0 5pt; padding-bottom: 2pt; border-bottom: 1px solid #999; }
.resume h3 { font-size: 11.5pt; margin: 9pt 0 2pt; }
.resume p, .resume ul { margin: 3pt 0; }
.resume ul { padding-inline-start: 1.5em; }
.resume li { margin: 2pt 0; }
.resume p, .resume li { orphans: 2; widows: 2; }
.resume a { color: inherit; text-decoration: underline; }
.resume.compact { font-size: 10pt; line-height: 1.25; }
.resume.compact h1 { font-size: 20pt; }
.resume.compact h2 { font-size: 12pt; margin: 9pt 0 3pt; border: 0; padding: 0; }
.resume.compact h3 { font-size: 10.5pt; margin: 6pt 0 1pt; }
.resume.compact p, .resume.compact ul, .resume.compact li { margin: 1pt 0; }
@media screen {
  .resume {
    width: 100%;
    max-width: ${a4 ? '210mm' : '8.5in'};
    min-height: ${a4 ? '297mm' : '11in'};
    margin: 0 auto;
    padding: min(16mm, 5%);
  }
}
@media print {
  .resume { width: auto; margin: 0; padding: 0; }
  .resume a { text-decoration: none; }
}
</style>`
}

/** A page fragment for preview and browser printing. Options are look (plain or compact) and paper (letter or a4). */
export function toHtml(resume, options = {}) {
  const look = options?.look === 'compact' ? 'compact' : 'plain'
  const body = blocks(clean(resume)).map(htmlBlock).join('\n')
  return `${styles(options?.paper)}\n<article class="resume ${look}" dir="auto">\n${body}\n</article>`
}

// Use calendar parts, never the device's date parser. An end year can mean the end of that year.
const months = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']
function dateKey(text, end) {
  let year, month, day
  const iso = text.match(/^(\d{4})(?:[-/](\d{1,2})(?:[-/](\d{1,2}))?)?$/)
  const named = text.match(/^([a-z]{3,9})\.?\s+(\d{4})$/i)
  const numeric = text.match(/^(\d{1,2})\/(\d{4})$/)
  if (iso) {
    year = +iso[1]
    month = iso[2] ? +iso[2] : end ? 12 : 1
    day = iso[3] ? +iso[3] : end ? 31 : 1
  } else if (named || numeric) {
    year = +(named || numeric)[2]
    month = named ? months.indexOf(named[1].slice(0, 3).toLowerCase()) + 1 : +numeric[1]
    day = end ? 31 : 1
  } else return NaN
  if (month < 1 || month > 12 || day < 1 || day > 31) return NaN
  return year * 10000 + month * 100 + day
}

const placeholder = /\b(?:todo|tbd|placeholder|lorem ipsum|your (?:full )?name|your email|insert here|xxx+)\b|\[[^\]\n]{1,100}\]|\{\{[^}\n]{1,100}\}\}/iu

/** A rough reading-length estimate and a few things to review before printing. */
export function check(resume) {
  const r = clean(resume), hints = []
  if (!r.email && !r.phone && !r.website) hints.push('Add a way to contact you, such as an email address.')
  if (r.work.some(job => !job.start || !job.end)) hints.push('Add dates to each job. Use “Present” for a current job.')
  if ([...r.work, ...r.education].some(row => dateKey(row.start, false) > dateKey(row.end, true))) {
    hints.push('Check the dates. A start date comes after an end date.')
  }

  const starts = new Map()
  let rows = 0, long = false, unfinished = false
  for (const block of blocks(r)) {
    const heading = block.tag.startsWith('h')
    if (heading) rows += block.tag === 'h3' ? 1 : 2
    for (const line of lines(block)) {
      const length = Array.from(line).length
      rows += Math.max(1, Math.ceil(length / (heading ? 55 : 82)))
      if (length > 220) long = true
      if (placeholder.test(line)) unfinished = true
      if (!heading) {
        const first = line.match(/^[^\p{L}\p{N}]*([\p{L}][\p{L}\p{M}'’-]*)/u)
        if (first) {
          const word = first[1].toLowerCase()
          starts.set(word, (starts.get(word) || 0) + 1)
        }
      }
    }
  }
  if (long) hints.push('Shorten a line that runs over 220 characters.')
  if (rows > 88) hints.push('This may take more than two pages. Check the print preview.')
  if ([...starts.values()].some(count => count >= 3)) hints.push('Several lines start with the same word. Try varying their openings.')
  if (unfinished) hints.push('Replace any unfinished placeholder text.')
  return hints
}
