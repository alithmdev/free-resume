import test from 'node:test'
import assert from 'node:assert/strict'
import { blank, clean } from '../src/core.mjs'
import { readResume } from '../src/read.mjs'

const phone = '+' + '1'.repeat(1) + ' (' + '5'.repeat(3) + ') ' +
  '5'.repeat(3) + '-' + '5'.repeat(4)
const mobile = '7'.repeat(3) + ' ' + '4'.repeat(3) + ' ' + '6'.repeat(4)

const job = (role, company, location, start, end, bullets = []) =>
  ({ role, company, location, start, end, bullets })
const study = (degree, school, location, start, end, bullets = []) =>
  ({ degree, school, location, start, end, bullets })
const project = (name, link, description, bullets = []) =>
  ({ name, link, description, bullets })

const examples = [
  {
    label: 'English with a large name, shared contact line and wrapped bullet',
    lines: [
      'Resume',
      { text: 'Mira Quill', size: 24, bold: true },
      `mira@example.com | ${phone} · Port Vale, UK • https://example.com/mira`,
      'S U M M A R Y',
      'I design tools for',
      'small libraries.',
      'WORK EXPERIENCE:',
      'Software Engineer at Copper Kite',
      'Port Vale, UK | Jan 2020 – Present',
      { text: 'Built a catalogue', bullet: true },
      'for mobile readers.',
      '• Trained librarians.',
      'Analyst | Paper Finch | Lake End | Summer 2019 to Dec 2019',
      '- Reviewed lending data.',
      'Education',
      'BSc Computing | Elm College | Port Vale',
      '2016–2019',
      'Skills',
      'JavaScript, CSS | HTML • SQL; Git',
      'Projects',
      'Shelf Map | https://example.com/shelf',
      'A map of local shelves.',
      '• Added search.',
      'Awards',
      'Copper Leaf Prize',
    ],
    skip: [0, 3, 6, 14, 17, 19],
    expected: {
      name: 'Mira Quill', email: 'mira@example.com', phone,
      location: 'Port Vale, UK', website: 'https://example.com/mira',
      summary: 'I design tools for small libraries.',
      work: [
        job('Software Engineer', 'Copper Kite', 'Port Vale, UK', 'Jan 2020', 'Present',
          ['Built a catalogue for mobile readers.', 'Trained librarians.']),
        job('Analyst', 'Paper Finch', 'Lake End', 'Summer 2019', 'Dec 2019',
          ['Reviewed lending data.']),
      ],
      education: [study('BSc Computing', 'Elm College', 'Port Vale', '2016', '2019')],
      skills: ['JavaScript', 'CSS', 'HTML', 'SQL', 'Git'],
      projects: [project('Shelf Map', 'https://example.com/shelf', 'A map of local shelves.',
        ['Added search.'])],
      custom: [{ title: 'Awards', items: ['Copper Leaf Prize'] }],
    },
  },
  {
    label: 'Spanish with dates first and company before role',
    lines: [
      'Currículum Vitae',
      'Lina Bruma | lina@example.com | Villa Nube',
      'PERFIL PROFESIONAL:',
      'Diseño productos accesibles.',
      'EXPERIENCIA LABORAL',
      '01/2020 — Presente',
      'Casa Ámbar, Diseñadora, Villa Nube',
      '• Preparé talleres.',
      '2018 - 2019',
      'Analista',
      'Taller Verde, Río Claro',
      'FORMACIÓN ACADÉMICA',
      '2014–2018',
      'Universidad del Lago | Grado en Diseño | Río Claro',
      'HABILIDADES',
      'Diseño; Investigación, Dibujo',
      'Idiomas: Español, Inglés',
      'PROYECTOS',
      'Mapa Azul',
      'https://example.com/azul',
      'Guía de rutas.',
      'VOLUNTARIADO',
      'Huerto de barrio',
    ],
    skip: [0, 2, 4, 11, 14, 17],
    prefixes: { 16: 'Idiomas:' },
    expected: {
      name: 'Lina Bruma', email: 'lina@example.com', location: 'Villa Nube',
      summary: 'Diseño productos accesibles.',
      work: [
        job('Diseñadora', 'Casa Ámbar', 'Villa Nube', '01/2020', 'Presente',
          ['Preparé talleres.']),
        job('Analista', 'Taller Verde', 'Río Claro', '2018', '2019'),
      ],
      education: [study('Grado en Diseño', 'Universidad del Lago', 'Río Claro', '2014', '2018')],
      skills: ['Diseño', 'Investigación', 'Dibujo', 'Español', 'Inglés'],
      projects: [project('Mapa Azul', 'https://example.com/azul', 'Guía de rutas.')],
      custom: [{ title: 'VOLUNTARIADO', items: ['Huerto de barrio'] }],
    },
  },
  {
    label: 'Arabic with Arabic digits, punctuation and a list from the source file',
    lines: [
      'السيرة الذاتية',
      { text: 'ريم غيمة', size: 22 },
      'reem@example.com • مدينة النور · https://example.com/reem',
      'نبذة عني:',
      'أعمل في تصميم الخدمات.',
      'الخبرات العملية',
      'دار الورق | مهندسة برمجيات | مدينة النور',
      '٢٠٢٠ — الآن',
      { text: 'طورت أدوات', bullet: true },
      'للمكتبات العامة.',
      'التعليم',
      'بكالوريوس الحاسوب، جامعة النهر، مدينة النور',
      '٢٠١٥ - ٢٠١٩',
      'المهارات',
      'التصميم، التحليل؛ الكتابة',
      'اللغات: العربية، الإنجليزية',
      'المشاريع',
      'دليل المدينة',
      'خريطة للخدمات.',
      'الجوائز',
      'جائزة الإبداع',
    ],
    skip: [0, 3, 5, 10, 13, 16],
    prefixes: { 15: 'اللغات:' },
    expected: {
      name: 'ريم غيمة', email: 'reem@example.com', location: 'مدينة النور',
      website: 'https://example.com/reem', summary: 'أعمل في تصميم الخدمات.',
      work: [job('مهندسة برمجيات', 'دار الورق', 'مدينة النور', '٢٠٢٠', 'الآن',
        ['طورت أدوات للمكتبات العامة.'])],
      education: [study('بكالوريوس الحاسوب', 'جامعة النهر', 'مدينة النور', '٢٠١٥', '٢٠١٩')],
      skills: ['التصميم', 'التحليل', 'الكتابة', 'العربية', 'الإنجليزية'],
      projects: [project('دليل المدينة', '', 'خريطة للخدمات.')],
      custom: [{ title: 'الجوائز', items: ['جائزة الإبداع'] }],
    },
  },
  {
    label: 'French with a contact before the name and two-line jobs',
    lines: [
      'noe@example.com',
      { text: 'Noé Plume', size: 20 },
      'Rive Bleue, France',
      'PROFIL',
      'Je crée des cartes.',
      'EXPÉRIENCE PROFESSIONNELLE',
      'Atelier Lune',
      'Développeur | Rive Bleue',
      'janvier 2021 à mars 2023',
      '• Créé une carte.',
      'Analyste — Studio Pin — Val Rose',
      '2019–2020',
      'FORMATION',
      'Licence en informatique',
      'Université du Pin, Val Rose',
      '2016 – 2019',
      'COMPÉTENCES',
      'Cartographie · Dessin',
      'DISTINCTIONS',
      'Prix du Pin',
    ],
    skip: [3, 5, 12, 16],
    expected: {
      name: 'Noé Plume', email: 'noe@example.com', location: 'Rive Bleue, France',
      summary: 'Je crée des cartes.',
      work: [
        job('Développeur', 'Atelier Lune', 'Rive Bleue', 'janvier 2021', 'mars 2023',
          ['Créé une carte.']),
        job('Analyste', 'Studio Pin', 'Val Rose', '2019', '2020'),
      ],
      education: [study('Licence en informatique', 'Université du Pin', 'Val Rose', '2016', '2019')],
      skills: ['Cartographie', 'Dessin'],
      custom: [{ title: 'DISTINCTIONS', items: ['Prix du Pin'] }],
    },
  },
  {
    label: 'German with wide spaces, dates on the same line and a single study year',
    lines: [
      'Lebenslauf',
      'Nela Fink',
      `nela@example.com | ${mobile} | Birkenort`,
      'Kurzprofil:',
      'Ich baue kleine Werkzeuge.',
      'B E R U F S E R F A H R U N G',
      'Entwicklerin    Wolkenhaus    Birkenort    2021 — Heute',
      '• Verbesserte die Suche.',
      'Ausbildung',
      'Hochschule Birke | Master Informatik | Birkenort',
      '2020',
      'Kenntnisse',
      'Java | Kotlin | SQL',
      'Interessen:',
      'Buchdruck',
      'Wandern',
    ],
    skip: [0, 3, 5, 8, 11],
    expected: {
      name: 'Nela Fink', email: 'nela@example.com', phone: mobile, location: 'Birkenort',
      summary: 'Ich baue kleine Werkzeuge.',
      work: [job('Entwicklerin', 'Wolkenhaus', 'Birkenort', '2021', 'Heute',
        ['Verbesserte die Suche.'])],
      education: [study('Master Informatik', 'Hochschule Birke', 'Birkenort', '', '2020')],
      skills: ['Java', 'Kotlin', 'SQL'],
      custom: [{ title: 'Interessen', items: ['Buchdruck', 'Wandern'] }],
    },
  },
  {
    label: 'Two pages with a repeated header, page numbers and a continuing bullet',
    lines: [
      { text: 'Ona Reed', page: 1, size: 19 },
      { text: 'ona@example.com', page: 1 },
      { text: 'Work history', page: 1 },
      { text: '2020 to Current | Manager | Lantern Works | Bay Town', page: 1 },
      { text: 'Organised an archive', page: 1, bullet: true },
      { text: 'Page 1 of 2', page: 1 },
      { text: 'Ona Reed', page: 2 },
      { text: 'ona@example.com', page: 2 },
      { text: 'of local stories.', page: 2 },
      { text: 'Reviewed submissions.', page: 2, bullet: true },
      { text: '2017–2019', page: 2 },
      { text: 'Assistant | Bright Shed', page: 2 },
      { text: 'Skills', page: 2 },
      { text: 'Editing', page: 2, bullet: true },
      { text: 'Planning', page: 2, bullet: true },
      { text: '2 / 2', page: 2 },
    ],
    skip: [2, 5, 6, 7, 12, 15],
    expected: {
      name: 'Ona Reed', email: 'ona@example.com',
      work: [
        job('Manager', 'Lantern Works', 'Bay Town', '2020', 'Current',
          ['Organised an archive of local stories.', 'Reviewed submissions.']),
        job('Assistant', 'Bright Shed', '', '2017', '2019'),
      ],
      skills: ['Editing', 'Planning'],
    },
  },
  {
    label: 'Projects with separate links and an unfamiliar section',
    lines: [
      'CV',
      'Tavi Moss',
      'tavi@example.com · www.example.com/tavi',
      'About me: I build puzzle tools.',
      'Selected projects',
      { text: 'Pocket Grid', bold: true },
      'https://example.com/grid',
      'A grid editor',
      'for small screens.',
      '- Added undo',
      'and redo.',
      { text: 'Light Box — A colour picker.', bold: true, gap: 1 },
      'https://example.com/box',
      '• Exported palettes.',
      'FIELD NOTES:',
      'Visited Cedar Bay.',
      'Collected samples.',
    ],
    skip: [0, 4],
    prefixes: { 3: 'About me:' },
    expected: {
      name: 'Tavi Moss', email: 'tavi@example.com', website: 'www.example.com/tavi',
      summary: 'I build puzzle tools.',
      projects: [
        project('Pocket Grid', 'https://example.com/grid', 'A grid editor for small screens.',
          ['Added undo and redo.']),
        project('Light Box', 'https://example.com/box', 'A colour picker.',
          ['Exported palettes.']),
      ],
      custom: [{ title: 'FIELD NOTES', items: ['Visited Cedar Bay.', 'Collected samples.'] }],
    },
  },
  {
    label: 'Ambiguous roles keep their order and unattached text stays available',
    lines: [
      'Pia Wren',
      'pia@example.com | East Mere',
      'This line has no obvious place in the header.',
      'Experience',
      'Navigator, Blue Bird, North Bank',
      '2018 − Now',
      '• Planned routes.',
      'Education',
      'Coastal Arts | Maple Academy',
      '2014 to 2017',
      '• Studied printmaking.',
      'Skills: Drawing; Maps',
      'Languages: English, Arabic',
      'Local Exhibitions:',
      'The Long Walk',
    ],
    skip: [3, 7],
    prefixes: { 11: 'Skills:', 12: 'Languages:' },
    expected: {
      name: 'Pia Wren', email: 'pia@example.com', location: 'East Mere',
      work: [job('Navigator', 'Blue Bird', 'North Bank', '2018', 'Now', ['Planned routes.'])],
      education: [study('Coastal Arts', 'Maple Academy', '', '2014', '2017',
        ['Studied printmaking.'])],
      skills: ['Drawing', 'Maps', 'English', 'Arabic'],
      custom: [{ title: 'Local Exhibitions', items: ['The Long Walk'] }],
    },
    left: ['This line has no obvious place in the header.'],
  },
]

for (const example of examples) {
  test(example.label, () => {
    const source = structuredClone(example.lines)
    const { resume, left, sure } = readResume(example.lines)
    assert.deepEqual(resume, { ...blank(), ...example.expected })
    assert.deepEqual(resume, clean(resume))
    assert.deepEqual(left, example.left ?? [])
    assert.deepEqual(example.lines, source)
    const filled = Object.keys(resume).filter(field => resume[field].length)
    assert.deepEqual(Object.keys(sure).sort(), filled.sort())
    for (const number of Object.values(sure)) {
      assert.ok(Number.isFinite(number) && number >= 0 && number <= 1)
    }
  })
}

function words(value) {
  if (typeof value === 'string') return value.match(/[\p{L}\p{M}\p{N}]+/gu) ?? []
  return Object.values(value).flatMap(words)
}

test('all source words survive exactly once across the eight layouts', () => {
  for (const example of examples) {
    const input = example.lines.flatMap((line, i) => {
      if (example.skip.includes(i)) return []
      let text = typeof line === 'string' ? line : line.text
      const prefix = example.prefixes?.[i]
      if (prefix) {
        assert.ok(text.startsWith(prefix))
        text = text.slice(prefix.length)
      }
      text = text.replace(/\s(?:at|to|à)\s/gu, ' ')
      return words(text)
    })
    const { resume, left } = readResume(example.lines)
    assert.deepEqual(words([resume, left]).sort(), input.sort(), example.label)
  }
})

test('empty, invalid and name-only inputs', () => {
  for (const lines of [null, undefined, [], [null, {}, 42, '', '   ', { text: null }]]) {
    assert.deepEqual(readResume(lines), { resume: blank(), left: [], sure: {} })
  }
  const result = readResume([null, 'Curriculum Vitae', 'Zila Rain'])
  assert.deepEqual(result.resume, { ...blank(), name: 'Zila Rain' })
  assert.deepEqual(result.left, [])
  assert.ok(result.sure.name > 0)
})

test('labels, separate contact lines and extra profile links', () => {
  const result = readResume([
    'Name: Ari Fern',
    'Email: ari@example.com',
    `Phone: ${phone}`,
    'Location: Green Port',
    'Website: https://example.com/ari',
    'https://example.com/other',
  ])
  assert.deepEqual(result.resume, {
    ...blank(), name: 'Ari Fern', email: 'ari@example.com', phone,
    location: 'Green Port', website: 'https://example.com/ari',
  })
  assert.deepEqual(result.left, ['https://example.com/other'])
})

test('oversized input and field overflow remain available', () => {
  const long = 'x'.repeat(100_000)
  const skill = '🌱'.repeat(161)
  const detail = 'a'.repeat(1001)
  const result = readResume([
    'Nori Rain', long, 'Skills', skill, 'Drawing',
    'Experience', 'Designer | Green Kite', '2020–Present',
    { text: detail, bullet: true },
  ])
  assert.equal(result.resume.name, 'Nori Rain')
  assert.deepEqual(result.resume.skills, ['Drawing'])
  assert.deepEqual(result.resume.work, [job('Designer', 'Green Kite', '', '2020', 'Present')])
  assert.deepEqual(result.left, [long, skill, detail])
})

test('two thousand lines retain every skill beyond the form limit', () => {
  const items = Array.from({ length: 1998 }, (_, i) => `Skill ${i}`)
  const result = readResume(['Sola Brook', 'Skills', ...items])
  assert.deepEqual(result.resume.skills, items.slice(0, 150))
  assert.deepEqual(result.left, items.slice(150))
  assert.deepEqual([...result.resume.skills, ...result.left], items)
})

test('summary and dated entry limits do not silently clip content', () => {
  const paragraph = 'w'.repeat(3999)
  const jobs = Array.from({ length: 62 }, (_, i) => `Designer | Studio ${i} | 2020–2021`)
  const result = readResume(['Kira Mist', 'Summary', paragraph, 'More words.', 'Work', ...jobs])
  assert.equal(result.resume.summary, paragraph)
  assert.equal(result.resume.work.length, 60)
  assert.deepEqual(result.left, ['More words.', ...jobs.slice(60)])
})

test('Commas inside a job or a degree stay there when the second line shows where the employer stands', () => {
  const read = lines => readResume(['Ona Reed', 'ona@example.com', '', ...lines]).resume
  const work = (...lines) => { const { role, company, location, bullets } = read(['Work experience', ...lines]).work[0]; return [role, company, location, bullets.length] }
  assert.deepEqual(work('Nurse, emergency', 'Bay Hospital, Port Vale, Texas · 2020 – Present', '- Triage'), ['Nurse, emergency', 'Bay Hospital', 'Port Vale, Texas', 1])
  assert.deepEqual(work('Teacher, grades 6 to 8, Hill School', '2018 – Present, Port Vale, Texas', '- Five classes'), ['Teacher, grades 6 to 8', 'Hill School', 'Port Vale, Texas', 1])
  assert.deepEqual(work('Mechanic, Pine Garage', 'Port Vale, Ohio · 2019 – 2021', '- Brakes'), ['Mechanic', 'Pine Garage', 'Port Vale, Ohio', 1])
  assert.deepEqual(work('Manager, Copper Kite, Inc., Port Vale', '2019 – 2021', '- Orders').slice(0, 1), ['Manager'])
  assert.deepEqual(read(['Education', 'BSc, Biology', 'Birch College, Port Vale, Texas · 2012 – 2016']).education.map(e => [e.degree, e.school, e.location]), [['BSc, Biology', 'Birch College', 'Port Vale, Texas']])
})

test('Unknown headings are found by looking like the known ones, and entries are not', () => {
  const head = text => ({ text, size: 11, bold: true, gap: 1.5 }), entry = text => ({ text, size: 10.5, bold: true, gap: .8 }), body = text => ({ text, size: 10, bold: false, gap: .2 })
  const { resume } = readResume([{ text: 'Ona Reed', size: 24, bold: true, gap: 0 }, body('ona@example.com'), head('Skills'), body('Maps, Drawing'), head('Projects'), entry('Tideline'), body('Tide tables.'), entry('Inkpot'), body('Handwriting to text.'), head('Helping out'), { ...body('Food pantry, since 2024'), bullet: true }])
  assert.deepEqual(resume.projects.map(p => p.name), ['Tideline', 'Inkpot'])
  assert.deepEqual(resume.custom, [{ title: 'Helping out', items: ['Food pantry, since 2024'] }])
})
