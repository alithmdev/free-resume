import { blank, clean } from './core.mjs'

const headings = {
  title: [
    'resume', 'cv', 'curriculum vitae', 'currículum', 'hoja de vida',
    'lebenslauf', 'السيرة الذاتية', 'سيرة ذاتية',
  ],
  contact: [
    'contact', 'contact information', 'contact details', 'contact info', 'contact me', 'get in touch',
    'details', 'personal details', 'personal information', 'personal info',
    'contacto', 'datos personales', 'coordonnées', 'kontakt', 'kontaktdaten',
    'معلومات الاتصال', 'بيانات الاتصال', 'المعلومات الشخصية',
  ],
  summary: [
    'summary', 'professional summary', 'career summary', 'personal statement',
    'profile', 'professional profile', 'about', 'about me', 'objective', 'career objective',
    'resumen', 'resumen profesional', 'perfil', 'perfil profesional', 'sobre mí', 'objetivo',
    'profil', 'profil professionnel', 'à propos', 'à propos de moi', 'objectif',
    'kurzprofil', 'über mich', 'zusammenfassung', 'berufsziel',
    'نبذة', 'نبذة عني', 'نبذة شخصية', 'نبذة مهنية', 'الملخص', 'الملخص المهني', 'الهدف الوظيفي',
  ],
  work: [
    'work', 'experience', 'work experience', 'professional experience', 'employment',
    'employment history', 'work history', 'career history', 'relevant experience',
    'experiencia', 'experiencia laboral', 'experiencia profesional', 'historial laboral',
    'expérience', 'expériences', 'expérience professionnelle', 'expériences professionnelles',
    'parcours professionnel', 'berufserfahrung', 'berufliche erfahrung', 'beruflicher werdegang',
    'الخبرة', 'الخبرات', 'الخبرة العملية', 'الخبرات العملية', 'الخبرة المهنية',
    'الخبرات المهنية', 'التاريخ الوظيفي',
  ],
  education: [
    'education', 'education and training', 'academic background', 'qualifications',
    'educación', 'formación', 'formación académica', 'estudios',
    'formation', 'formations', 'formation académique', 'études', 'parcours académique',
    'ausbildung', 'bildung', 'schulbildung', 'studium', 'bildungsweg',
    'التعليم', 'الدراسة', 'التعليم والتدريب', 'المؤهلات', 'المؤهلات العلمية', 'التحصيل العلمي',
  ],
  skills: [
    'skills', 'technical skills', 'core skills', 'key skills', 'competencies',
    'core competencies', 'skills and abilities', 'tools', 'technologies',
    'habilidades', 'habilidades técnicas', 'competencias', 'aptitudes',
    'compétences', 'compétences techniques', 'savoir-faire',
    'kenntnisse', 'fähigkeiten', 'kompetenzen', 'fachkenntnisse',
    'المهارات', 'المهارات التقنية', 'المهارات الفنية', 'اللغات', 'مهارات',
  ],
  projects: [
    'projects', 'selected projects', 'personal projects', 'portfolio',
    'proyectos', 'proyectos destacados', 'projets', 'projets personnels',
    'projekte', 'ausgewählte projekte', 'المشاريع', 'المشروعات', 'مشاريع',
  ],
  custom: [
    'languages', 'idiomas', 'langues', 'sprachen', 'licenses', 'licenses and certifications',
    'awards', 'honors', 'honours', 'achievements', 'publications', 'interests',
    'hobbies', 'certifications', 'certificates', 'volunteering', 'volunteer experience',
    'references', 'additional information', 'training', 'courses',
    'premios', 'certificaciones', 'voluntariado', 'intereses', 'referencias',
    'distinctions', 'centres d’intérêt', 'bénévolat', 'références',
    'zertifikate', 'auszeichnungen', 'interessen', 'ehrenamt', 'referenzen',
    'الشهادات', 'الدورات', 'الجوائز', 'الاهتمامات', 'العمل التطوعي', 'المراجع',
  ],
}

const key = text => text.normalize('NFKD').toLowerCase()
  .replace(/[\p{M}\s.:：ـ]/gu, '')

const sections = new Map()
for (const [kind, words] of Object.entries(headings)) {
  for (const word of words) sections.set(key(word), kind)
}

const role = /(?:^|[^\p{L}])(?:engineer|developer|designer|manager|director|lead|analyste?|consultant|architect|specialist|coordinator|assistant|associate|administrator|officer|intern|writer|editor|accountant|teacher|lecturer|nurse|technician|researcher|scientist|founder|supervisor|executive|programmer|recruiter|salesperson|owner|president|principal|captain|driver|mechanic|electrician|plumber|carpenter|welder|painter|operator|worker|helper|labou?rer|cook|baker|barista|bartender|waiter|waitress|server|host|hostess|cashier|clerk|receptionist|secretary|bookkeeper|representative|agent|guard|cleaner|caregiver|nanny|tutor|trainer|coach|instructor|librarian|lawyer|attorney|paralegal|pharmacist|dentist|therapist|paramedic|firefighter|photographer|illustrator|animator|translator|interpreter|journalist|cartographer|surveyor|planner|buyer|broker|banker|teller|economist|statistician|biologist|chemist|physicist|psychologist|volunteer|apprentice|trainee|fellow|ceo|cto|cfo|ingenier[oa]|desarrollador[a]?|diseñador[a]?|gerente|analista|consultor[a]?|profesor[a]?|asistente|ingénieur[e]?|développeur|développeuse|responsable|directeur|directrice|chef|technicien|entwickler(?:in)?|ingenieur(?:in)?|leiter(?:in)?|berater(?:in)?|mitarbeiter(?:in)?|مهندس[ة]?|مطور[ة]?|مدير[ة]?|مصمم[ة]?|محلل[ة]?|مساعد[ة]?|معلم[ة]?|محاسب[ة]?|باحث[ة]?|مستشار[ة]?)(?=$|[^\p{L}])/iu
const degree = /(?:^|[^\p{L}])(?:bachelor|master|doctorate|diploma|certificate|apprenticeship|associate|ph\.?d|[bm]\.?\s?(?:a|s|sc|eng|tech)|mba|grado|licenciatura|máster|doctorado|licence|maîtrise|doctorat|diplôme|diplom|abitur|بكالوريوس|ماجستير|دكتوراه|دبلوم)(?=$|[^\p{L}])/iu
const school = /university|college|institute|school|universidad|instituto|université|école|universität|hochschule|جامعة|كلية|معهد|مدرسة/iu

const month = [
  'jan(?:uary|vier|uar)?', 'feb(?:ruary|rero|ruar)?', 'févr(?:ier)?',
  'mar(?:ch|zo|s)?', 'märz', 'apr(?:il)?', 'abr(?:il)?', 'avr(?:il)?',
  'may(?:o)?', 'mai', 'jun(?:e|io|i)?', 'juin', 'jul(?:y|io|i)?', 'juil(?:let)?',
  'aug(?:ust)?', 'ago(?:sto)?', 'août', 'sep(?:t(?:ember|iembre|embre)?)?',
  'oct(?:ober|ubre|obre)?', 'okt(?:ober)?', 'nov(?:ember|iembre|embre)?',
  'dec(?:ember)?', 'dic(?:iembre)?', 'déc(?:embre)?', 'dez(?:ember)?', 'ene(?:ro)?',
  'spring', 'summer', 'fall', 'autumn', 'winter', 'primavera', 'verano', 'otoño',
  'invierno', 'printemps', 'été', 'automne', 'hiver', 'frühling', 'sommer', 'herbst',
  'يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس',
  'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر', 'صيف', 'شتاء', 'ربيع', 'خريف',
].join('|')

const year = String.raw`(?:19|20|١٩|٢٠|۱۹|۲۰)\p{Nd}{2}`
const now = 'present|current|now|today|presente|actualidad|actual|hoy|aujourd’hui|aujourd\'hui|présent|heute|aktuell|الآن|الحاضر|حتى الآن|حاليا|حالياً'
const stamp = String.raw`(?:${year}-(?:0[1-9]|1[0-2])|(?:(?:${month})\.?\s+(?:de\s+)?|\p{Nd}{1,2}\/)?${year}|${now})`
const datePattern = new RegExp(
  String.raw`(?<![\p{L}\p{N}])(${stamp})(?:\s*(?:[\p{Pd}−]|to|a|à|bis|إلى|حتى)\s*(${stamp}))?(?![\p{L}\p{N}])`, 'iu'
)

// Dates in a narrow column of their own, the end under the start: "2020 –⇥Nurse" over "Present⇥Bay Hospital".
const dateOver = new RegExp(String.raw`^(${stamp})(?:\s*[\p{Pd}−]?\t\s*|\s*[\p{Pd}−]\s+)(.+)$`, 'iu')
const dateUnder = new RegExp(String.raw`^[\p{Pd}−]?\s*(${stamp})\t\s*(.+)$`, 'iu')

const marker = /^(?:[•▪◦‣●·⁃]|\p{Pd}(?=\s))\s*/u
const pageNumber = /^(?:(?:page|página|seite|صفحة)\s*)?\p{Nd}{1,3}(?:\s*(?:\/|of|de|sur|von|من)\s*\p{Nd}{1,3})?$/iu
const divider = /[|•·;؛]|(?<!\p{Nd})[,،]|[,،](?!\p{Nd})|\s+at\s+|\s[\p{Pd}−]\s|[–—―]|\t|\s{2,}/iu
const linkSource = String.raw`(?:https?:\/\/|www\.)[^\s|•·]+|(?:[\p{L}\p{N}-]+\.)+(?:com|org|net|io|dev|me|co|edu|de|fr|es|uk|app|tech)(?:[/?#][^\s|•·]*)?`
const linkPattern = new RegExp(linkSource, 'iu')
const contacts = new RegExp(
  String.raw`[\p{L}\p{N}._%+-]+@[\p{L}\p{N}.-]+\.[\p{L}]{2,}|${linkSource}|(?<!\p{Nd})(?:\+?\p{Nd}|\(\p{Nd})[\p{Nd}(). /-]{5,38}\p{Nd}(?!\p{Nd})`, 'giu'
)
const contactLabel = /^(?:e-?mail|phone|tel(?:ephone)?|mobile|website|web|linkedin|github|correo(?: electrónico)?|teléfono|móvil|téléphone|tél|site|telefon|handy|هاتف|الهاتف|البريد الإلكتروني|الموقع الإلكتروني)(?:\s*[:：]\s*|\s+(?=[(+\p{Nd}]|\S+@|www\.|https?:))/iu
const placeLabel = /^(?:location|address|based in|ubicación|dirección|adresse|ville|wohnort|standort|العنوان|الموقع|المدينة)(?:\s*[:：]\s*|\s+(?=[^,،]{2,40}[,،]\s*\S))/iu
const nameLabel = /^(?:name|full name|nombre|nom|الاسم)\s*[:：]\s*/iu

function fits(text, limit) {
  return text.length <= limit || (text.length <= limit * 2 && Array.from(text).length <= limit)
}

function leave(row, text = row.raw) {
  if (text) row.left.push(text)
}

function prepare(lines) {
  const rows = [], firstPage = new Set()
  let page, first, position = 0, gap = false
  for (const value of Array.isArray(lines) ? lines : []) {
    const source = typeof value === 'string' ? { text: value } : value
    if (typeof source?.text !== 'string') continue
    // Dots or stars for how good somebody is say nothing in words.
    const raw = source.text.replace(/\s*[●○◦•★☆■□▪▫⬤◯](?:\s?[●○◦•★☆■□▪▫⬤◯]){2,}\s*$/u, '').trim()
    if (!raw) {
      gap = true
      continue
    }
    if (pageNumber.test(raw)) continue
    if (source.page != null && source.page !== page) {
      page = source.page
      first ??= page
      position = 0
    }
    if (page != null && position++ < 3 && !source.bullet && raw.length <= 320) {
      if (page === first) firstPage.add(raw)
      else if (firstPage.has(raw)) continue
    }
    const bullet = source.bullet === true || marker.test(raw)
    const text = bullet ? raw.replace(marker, '').trim() : raw
    const row = {
      raw, text, bullet, bold: source.bold === true, left: [],
      size: Number.isFinite(source.size) ? source.size : 0,
      gap: gap ? 1 : Number.isFinite(source.gap) ? source.gap : 0,
      fresh: source.fresh === true, full: source.full === true,
    }
    if (!text || raw.length > 4096) leave(row)
    const over = rows.at(-1), from = over && !over.bullet && over.text.match(dateOver), to = from && !bullet && text.match(dateUnder)
    if (to && !datePattern.test(from[2]) && !datePattern.test(to[2])) {
      over.text = `${from[2]}\t${from[1]} – ${to[1]}`
      row.text = to[2]
    }
    rows.push(row)
    gap = false
  }
  return rows
}

// Headings of one resume look alike. The ones we know show how the others look.
function styleOf(rows) {
  const known = rows.filter(r => !r.bullet && !['title', undefined].includes(sections.get(key(r.text.replace(/[:：]\s*$/u, '')))))
  if (known.length < 2 || known.some(r => Math.abs(r.size - known[0].size) > 0.6 || r.bold !== known[0].bold)) return null
  if (!known[0].size && known.some(r => r.text !== r.text.toUpperCase() || r.text === r.text.toLowerCase())) return null
  return { caps: !known[0].size, size: known[0].size, bold: known[0].bold, gap: Math.min(...known.slice(1).map(r => r.gap)) * 0.85 }
}

function heading(row, group, next, style) {
  const { text, bullet } = row
  if (bullet) return
  // A first and a last name in two big lines.
  if (group.kind === 'top' && group.rows.length === 1 && row.size >= 16 && Math.abs(row.size - group.rows[0].size) < 0.6) return
  const colon = text.search(/[:：]/u)
  const title = (colon < 0 ? text : text.slice(0, colon)).trim()
  if (!title || title.length > 160) return
  const rest = colon < 0 ? '' : text.slice(colon + 1).trim()
  let kind = sections.get(key(title))
  if (kind === 'title' && /résumé/iu.test(title) && group.rows.length) kind = 'summary'
  if (rest && /^(?:languages|idiomas|langues|sprachen)$/iu.test(title)) kind = 'skills'
  if (kind && (!rest || kind !== 'title')) return { kind, title, rest }
  if (rest || contactLabel.test(text) || placeLabel.test(text) || nameLabel.test(text)) return
  if (!group.rows.length || title.length > 80 || !/\p{L}/u.test(title)) return
  if (/[|@•·,،.!?]/u.test(title) || datePattern.test(title) || linkPattern.test(title)) return
  if (role.test(title) || degree.test(title) || school.test(title)) return
  const upper = title === title.toUpperCase() && title !== title.toLowerCase() && !(group.kind === 'skills' && /\p{N}/u.test(title))
  const alike = style && Math.abs(row.size - style.size) <= 0.6 && row.bold === style.bold && row.gap >= style.gap && row.gap >= 0.5 && (!style.caps || upper)
  if (style && !alike && !upper) return
  const formatted = alike || (row.bold && row.gap >= 0.5) || (row.size >= 13 && row.gap >= 0.5)
  if (colon < 0 && !upper && !formatted) return
  if (colon < 0 && group.kind === 'skills' && title.length <= 5 && !formatted) return
  if (colon < 0 && group.kind === 'top' && next && contactsIn(next.text)) return
  if (colon < 0 && ['work', 'education', 'projects'].includes(group.kind)) {
    if (next && !(alike && style.gap >= 0.85) && (next.bullet || datePattern.test(next.text) || linkPattern.test(next.text))) return
    if (!formatted && !group.rows.at(-1).bullet && !row.gap) return
  }
  return { kind: 'custom', title, rest: '' }
}

function groupsOf(rows) {
  let group = { kind: 'top', rows: [] }
  const groups = [group], style = styleOf(rows)
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i]
    if (row.left.length) continue
    const h = heading(row, group, rows[i + 1], style)
    if (!h) {
      group.rows.push(row)
      continue
    }
    if (h.kind === 'title') continue
    const kind = h.kind === 'contact' ? 'top' : h.kind
    if (kind !== group.kind || kind === 'custom') {
      group = { kind, title: h.title, header: row, rows: [] }
      groups.push(group)
    }
    if (h.rest) group.rows.push({ ...row, text: h.rest, raw: h.rest, bold: false })
  }
  return groups
}

function contactsIn(text) {
  if (text.length > 4096) return false
  contacts.lastIndex = 0
  return contacts.test(text)
}

function edges(text) {
  return text.trim().replace(/^[|•·,،;؛\p{Pd}−]|[|•·,،;؛\p{Pd}−]$/gu, '').trim()
}

function top(rows, resume, sure) {
  const candidates = [], intro = []
  const limits = { name: 160, email: 320, phone: 60, website: 1000, location: 160 }

  const bare = text => text.toLowerCase().replace(/^https?:\/\/|^www\.|\/$/g, '').replace(/^www\./, '')
  function set(row, field, text, confidence) {
    if (field === 'website' && resume.website && bare(text) === bare(resume.website)) return
    if (!resume[field] && fits(text, limits[field])) {
      resume[field] = text
      sure[field] = confidence
    } else leave(row, text)
  }

  let story = false
  for (const [index, row] of rows.entries()) {
    // An opening text without a heading.
    const words = row.text.split(/\s+/u).length, last = intro.at(-1)
    story = !row.bullet && !contactsIn(row.text) && (story ? row.gap < 0.7 && Math.abs(row.size - last.size) < 0.6 && row.bold === last.bold : !last && index > 0 && words > 8)
    if (story) {
      intro.push(row)
      continue
    }
    if (index >= 12 || row.bullet || row.text.length > 1000) {
      leave(row)
      continue
    }
    const shared = contactsIn(row.text)
    for (const piece of row.text.split(/[|•·\t]/u)) {
      const part = piece.trim().replace(contactLabel, '')
      if (!part) continue
      let offset = 0
      function candidate(value) {
        let text = edges(value)
        if (!text) return
        const named = nameLabel.test(text), located = placeLabel.test(text)
        text = text.replace(nameLabel, '').replace(placeLabel, '').trim()
        if (!text) return
        const words = text.split(/\s+/u).length
        const short = words <= 7 && fits(text, 160) && !/[!?;:]/u.test(text)
        const plausible = short && /\p{L}/u.test(text) && !/\p{N}/u.test(text)
        const job = role.test(text)
        const comma = /[,،]/u.test(text)
        const nameScore = named ? 100 : !plausible || located ? -1 :
          15 + Math.min(row.size, 32) + (row.bold ? 3 : 0) - index * 2 -
          (job ? 20 : 0) - (comma ? 10 : 0) - (words === 1 ? 3 : 0)
        const placeScore = located ? 100 : !short || named || job || !/\p{L}/u.test(text) ? -1 :
          (shared ? 10 : 0) + (comma ? 10 : 0) + (words <= 4 ? 4 : 0) - index
        candidates.push({ row, text, nameScore, placeScore, named, located })
      }
      contacts.lastIndex = 0
      for (const match of part.matchAll(contacts)) {
        const value = match[0]
        const field = value.includes('@') && !/^https?:/iu.test(value) ? 'email' :
          linkPattern.test(value) ? 'website' : 'phone'
        if (field === 'phone') {
          const digits = value.replace(/[^\p{Nd}]/gu, '').length
          const dates = value.match(datePattern)
          if (digits < 7 || digits > 17 || (dates && dates[0] === value)) continue
        }
        candidate(part.slice(offset, match.index))
        set(row, field, value, field === 'phone' ? 0.92 : 0.99)
        offset = match.index + value.length
      }
      candidate(part.slice(offset))
    }
  }

  function best(score, minimum) {
    let choice
    for (const item of candidates) {
      if (item.used || item[score] < minimum) continue
      if (!choice || item[score] > choice[score]) choice = item
    }
    return choice
  }

  const text = intro.map(r => r.text).join(' ')
  const tells = /[.!?](?:\s|$)/u.test(text) && text.split(/\s+/u).length > 14
  if (!tells) for (const row of intro) candidates.push({ row, text: row.text, nameScore: -1, placeScore: -1 })

  const name = !resume.name && best('nameScore', 0)
  if (name) {
    name.used = true
    const at = rows.indexOf(name.row), more = name.row.size >= 16 && name.text === name.row.text && candidates.find(c => !c.used && c.nameScore >= 0 && c.text === c.row.text &&
      Math.abs(rows.indexOf(c.row) - at) === 1 && Math.abs(c.row.size - name.row.size) < 0.6 && c.row.bold === name.row.bold)
    if (more) {
      more.used = true
      name.text = rows.indexOf(more.row) < at ? more.text + ' ' + name.text : name.text + ' ' + more.text
      if (rows.indexOf(more.row) > at) name.row = more.row
    }
    set(name.row, 'name', name.text, name.named || name.row.size >= 16 ? 0.95 : 0.8)
  }
  // Two words alone right under the name are what somebody does, not where.
  const under = name && rows[rows.indexOf(name.row) + 1]
  for (const c of candidates) if (c.row === under && c.text === under.text && !c.located && !/[,،]/u.test(c.text) && /\s/u.test(c.text) && !isRegion(c.text)) c.placeScore = -1
  const place = !resume.location && best('placeScore', 0)
  if (place) {
    place.used = true
    set(place.row, 'location', place.text, place.located ? 0.98 : place.placeScore >= 8 ? 0.85 : 0.6)
  }
  // What somebody does stands right under the name, alone on its line.
  const from = rows.indexOf(name?.row)
  const does = candidates.filter(c => !c.used && !c.located && c.row !== name?.row && !contactsIn(c.row.text) && rows.indexOf(c.row) > from &&
    rows.indexOf(c.row) <= from + 2 && /\p{L}/u.test(c.text) && !/[.!?]$/.test(c.row.text) && c.row.text.length <= 160 && c.text.split(/\s+/u).length <= 16)
  if (name && does.length && !resume.headline) {
    const { row } = does[0], text = row.text
    resume.headline = text
    sure.headline = role.test(text) ? 0.9 : 0.7
    for (const c of candidates) if (c.row === row) c.used = true
  }
  for (const item of candidates) {
    if (!item.used) leave(item.row, item.text)
  }
  return tells ? intro : []
}

function append(row, list, text, count, limit, wrap = false) {
  if (!text) return
  if (wrap && list.length) {
    const joined = list.at(-1) + ' ' + text
    if (fits(joined, limit)) list[list.length - 1] = joined
    else leave(row, text)
  } else if (list.length < count && fits(text, limit)) list.push(text)
  else leave(row, text)
}

function paragraph(row, target, field, limit, text = row.text) {
  const joined = target[field] ? target[field] + (row.gap >= 1 ? '\n' : ' ') + text : text
  if (fits(joined, limit)) target[field] = joined
  else leave(row, text)
}

function dateParts(row) {
  const { text } = row
  const match = !row.bullet && text.match(datePattern)
  if (!match || (!match[2] && !/\p{Nd}/u.test(match[1]))) return { row, text }
  let before = text.slice(0, match.index).trim()
  let after = text.slice(match.index + match[0].length).trim()
  if (before.endsWith('(') && after.startsWith(')')) {
    before = before.slice(0, -1)
    after = after.slice(1)
  }
  before = edges(before)
  after = edges(after)
  if (!match[2] && before && after) return { row, text }
  return {
    row, text: [before, after].filter(Boolean).join(' | '),
    date: { start: match[1], end: match[2] || '' },
    leading: !before,
  }
}

function columns(text, count) {
  const out = []
  while (text && out.length + 1 < count) {
    const match = text.match(divider)
    if (!match) break
    const part = text.slice(0, match.index).trim()
    if (part) out.push(part)
    text = text.slice(match.index + match[0].length).trim()
  }
  if (text) out.push(text)
  return out
}

const region = new Set()
try {
  const names = new Intl.DisplayNames('en', { type: 'region' })
  for (let a = 65; a < 91; a++) for (let b = 65; b < 91; b++) {
    const code = String.fromCharCode(a, b), name = names.of(code)
    if (name !== code) region.add(name.toLowerCase())
  }
} catch { /* an old browser: only the states below count */ }
for (const s of ('alabama alaska arizona arkansas california colorado connecticut delaware florida georgia hawaii idaho illinois indiana iowa kansas kentucky ' +
  'louisiana maine maryland massachusetts michigan minnesota mississippi missouri montana nebraska nevada new-hampshire new-jersey new-mexico new-york ' +
  'north-carolina north-dakota ohio oklahoma oregon pennsylvania rhode-island south-carolina south-dakota tennessee texas utah vermont virginia washington ' +
  'west-virginia wisconsin wyoming usa uk').split(' ')) region.add(s.replace('-', ' '))
const isRegion = text => region.has(text.toLowerCase()) || /^[A-Z]{2}$/.test(text)
const company = /^(?:inc|llc|llp|ltd|co|corp|gmbh|ag|s\.?a|pllc|jr|sr)\.?$/i
const commas = text => text.split(/\s*[,،]\s*/u).filter(Boolean).reduce((out, part) => {
  if (out.length && company.test(part)) out[out.length - 1] += ', ' + part
  else out.push(part)
  return out
}, [])

const organisation = /(?:^|[^\p{L}])(?:hospital|clinic|school|university|college|institute|academy|group|company|studio|services?|agency|bank|store|garage|restaurant|hotel|center|centre|partners|solutions|systems|labs?|foundation|inc|llc|ltd|corp|gmbh)(?=$|[^\p{L}])/iu

// Two lines, "Nurse, emergency" over "Bay Hospital, Dunmere, Texas" or "Teacher, grades 6 to 8, Hill School" over "Dunmere, Texas":
// what stands on the second line tells which comma on the first one belongs to the job.
function twoLines([first, second]) {
  if (!second || !/[,،]/u.test(first.text) || /[|•·\t–—]|\s-\s|\s{2,}/u.test(first.text)) return null
  const one = commas(first.text), dots = second.text.split(/\s*[|•·]\s*|\s{2,}|\t/u).map(edges).filter(Boolean)
  const two = dots.length > 1 ? [dots[0], dots.slice(1).join(', ')] : commas(second.text)
  const place = dots.length < 2 && !organisation.test(second.text) && (two.length === 1 || (two.length === 2 && isRegion(two[1])))
  if (place) return one.length < 3 ? null : [{ row: first.row, text: one.slice(0, -1).join(', ') }, { row: first.row, text: one.at(-1) }, second]
  return [first, { row: second.row, text: two[0] }, { row: second.row, text: two.slice(1).join(', ') }].filter(part => part.text)
}

function dated(rows, list, study) {
  const main = study ? 'degree' : 'role', other = study ? 'school' : 'company'
  const clue = study ? degree : role
  const parts = rows.map(dateParts)
  const entries = []
  let entry

  function finish() {
    if (entry) entries.push(entry)
    entry = null
  }

  const place = (entry) => entry.fields.findIndex(part => clue.test(part.text))

  // One resume keeps one order. An entry whose role we don't know follows the others.
  function usual(count) {
    const seen = entries.filter(e => e.fields.length === count).map(place).filter(i => i >= 0)
    return seen.length && seen.every(i => i === seen[0]) ? seen[0] : -1
  }

  function build(entry) {
    if (list.length >= 60) {
      for (const row of entry.rows) leave(row)
      return
    }
    const item = { [main]: '', [other]: '', location: '', start: '', end: '', bullets: [] }
    const whole = entry.heads.length === 2 && twoLines(entry.heads)
    const fields = whole || entry.fields.slice()
    const known = whole ? 0 : place(entry), index = known < 0 ? usual(fields.length) : known
    if (index > 0) fields.unshift(...fields.splice(index, 1))
    else if (index < 0 && study && fields.length > 1 && school.test(fields[0].text) &&
      !school.test(fields[1].text)) {
      fields.unshift(fields.splice(1, 1)[0])
    }
    // "Nurse, ICU" under the name of the hospital: what comes after the comma belongs to the job, a place would be a region.
    if (!whole && index === 1 && fields.length === 3 && entry.heads.length === 2 && fields[0].row === fields[2].row && fields[1].row !== fields[2].row &&
      !/[|•·\t]/u.test(entry.heads[1].text) && !/[,،]/u.test(fields[2].text) && !isRegion(fields[2].text)) fields[0] = { ...fields[0], text: `${fields[0].text}, ${fields.pop().text}` }
    for (const [i, part] of fields.entries()) {
      const field = [main, other, 'location'][i]
      if (fits(part.text, field === 'location' ? 160 : 200)) item[field] = part.text
      else leave(part.row, part.text)
    }
    if (entry.date) {
      if (study && !entry.date.end) entry.date = { start: '', end: entry.date.start }
      for (const field of ['start', 'end']) {
        const text = entry.date[field]
        if (fits(text, 40)) item[field] = text
        else leave(entry.dateRow, text)
      }
    }
    for (const part of entry.details) {
      if (whole && part.head) continue
      append(part.row, item.bullets, part.text, 50, 1000, part.wrap)
    }
    if (Object.values(item).some(value => value.length)) list.push(item)
  }

  for (let i = 0; i < parts.length; i++) {
    const part = parts[i], next = parts[i + 1], later = parts[i + 2]
    const { row, text, date } = part
    if (row.bullet && !entry) {
      leave(row)
      continue
    }
    const words = text.split(/\s+/u), small = words.slice(1).filter(w => /^[\p{Ll}\p{N}]/u.test(w)).length
    const sentence = !date && (/[.!?。؟]$/u.test(text) || words.length > 12 || (words.length > 5 && small * 2 >= words.length && !/[|\t•·–—]/u.test(text)))
    const signal = !sentence && clue.test(text)
    const divided = !sentence && divider.test(text)
    const nextDate = next?.date && (!next.text || !next.leading)
    const twoLines = next && !next.row.bullet && !next.date && later?.date &&
      (signal || clue.test(next.text)) && !later.text
    const headingLike = signal || divided || row.bold || row.gap >= 1
    let start = !entry
    if (entry && !row.bullet) {
      const full = entry.fields.length >= 2
      const hasMain = entry.fields.some(field => clue.test(field.text))
      if (date && entry.date) start = true
      else if (entry.details.length) {
        start = !!(date && text) || (!date && (
          (headingLike && (signal || divided || nextDate || twoLines)) ||
          (!entry.leading && (nextDate || twoLines))
        ))
      } else if (!date && full) {
        start = !!((entry.date && (nextDate || twoLines || (signal && hasMain))) ||
          (signal && hasMain && divided))
      }
    }
    if (start) {
      finish()
      entry = { rows: [], fields: [], heads: [], details: [], leading: !!(date && part.leading) }
    }
    entry.rows.push(row)
    if (date) {
      entry.date = date
      entry.dateRow = row
    }
    if (!text) continue
    // After the job and the company a longer line is what somebody did, not where.
    const told = entry.fields.length === 2 && entry.heads.length > 1 && !date && row.fresh && (sentence || (!divided && words.length > 4))
    // A long title that goes on in the next line.
    const head = entry.heads.at(-1)
    if ((row.full || (next && !next.row.bold && row.gap + 0.15 < next.row.gap)) && row.bold && head?.row.bold && head.row === entry.rows.at(-2) && !date && !entry.date && !entry.details.length && !divided && head.text === entry.fields.at(-1)?.text) {
      head.text = entry.fields.at(-1).text = head.text + ' ' + text
      continue
    }
    if (row.bullet || told || entry.details.length || entry.fields.length === 3) {
      const head = !!date && !row.bullet && !entry.details.length && entry.heads.length === 1
      if (head) entry.heads.push({ row, text })
      entry.details.push({ row, text, head, wrap: !row.bullet && !row.fresh && row.gap < 1 && entry.details.length > 0 })
    } else {
      entry.heads.push({ row, text })
      for (const value of columns(text, 3 - entry.fields.length).map(edges).filter(Boolean)) {
        entry.fields.push({ row, text: value })
      }
    }
  }
  finish()
  for (const one of entries) build(one)
}

function projects(rows, list) {
  let project, overflow = false
  for (const row of rows) {
    const match = !row.bullet && row.text.match(linkPattern)
    const link = match ? match[0] : ''
    const text = match ? [edges(row.text.slice(0, match.index)),
      edges(row.text.slice(match.index + link.length))].filter(Boolean).join(' ') : row.text
    const starts = !row.bullet && (!project || (text && (
      row.bold || row.gap >= 1 || link || (project.bullets.length && row.size >= 12)
    )))
    if (starts) {
      overflow = list.length >= 60
      project = { name: '', link: '', description: '', bullets: [] }
      if (!overflow) list.push(project)
    }
    if (!project || overflow) {
      leave(row)
      continue
    }
    if (link) {
      if (!project.link && fits(link, 1000)) project.link = link
      else leave(row, link)
    }
    if (!text) continue
    if (row.bullet || (project.bullets.length && !starts)) {
      append(row, project.bullets, text, 50, 1000, !row.bullet)
    } else if (!project.name) {
      const split = text.match(/\s[|–—-]\s/u)
      const name = split ? text.slice(0, split.index).trim() : text
      if (fits(name, 200)) project.name = name
      else leave(row, name)
      if (split) paragraph(row, project, 'description', 2000, text.slice(split.index + split[0].length).trim())
    } else paragraph(row, project, 'description', 2000, text)
  }
}

function custom(group, list) {
  if (list.length >= 20 || !fits(group.title, 160)) {
    leave(group.header, group.title)
    for (const row of group.rows) leave(row)
    return
  }
  const section = { title: group.title, items: [] }
  let bullet = false
  for (const row of group.rows) {
    const wrap = bullet && !row.bullet && row.gap < 1
    append(row, section.items, row.text, 100, 1000, wrap)
    bullet = row.bullet || wrap
  }
  list.push(section)
}

export function readResume(lines) {
  const resume = blank(), sure = {}
  const rows = prepare(lines), groups = groupsOf(rows), intro = []
  // "Training" with dates is the education of somebody who has no other.
  if (!groups.some(g => g.kind === 'education')) {
    const g = groups.find(g => g.kind === 'custom' && /^(?:training|apprenticeship|studies|schooling)$/iu.test(g.title) && g.rows.some(r => r.text.match(datePattern)?.[2]))
    if (g) g.kind = 'education'
  }
  for (const group of groups) {
    const { kind, rows: body } = group
    if (kind === 'top') intro.push(...top(body, resume, sure))
    else if (kind === 'summary') {
      for (const row of body) paragraph(row, resume, 'summary', 4000)
    } else if (kind === 'work' || kind === 'education') {
      dated(body, resume[kind], kind === 'education')
    } else if (kind === 'skills') {
      for (const row of body) {
        for (const part of row.text.split(/[,،|•·;؛▪●]/u)) {
          append(row, resume.skills, part.trim(), 150, 160)
        }
      }
    } else if (kind === 'projects') projects(body, resume.projects)
    else if (kind === 'custom') custom(group, resume.custom)
  }
  for (const row of intro) {
    if (groups.some(g => g.kind === 'summary')) leave(row)
    else paragraph(row, resume, 'summary', 4000)
  }
  const result = clean(resume)
  for (const [field, value] of Object.entries(result)) {
    if (!value.length || sure[field] != null) continue
    if (field === 'work' || field === 'education') {
      const complete = value.filter(item => item.start && (item.role || item.degree)).length
      sure[field] = 0.65 + 0.25 * complete / value.length
    } else {
      sure[field] = { summary: 0.9, skills: 0.95, projects: 0.8, custom: 0.75 }[field]
    }
  }
  return { resume: result, left: rows.flatMap(row => row.left), sure }
}
