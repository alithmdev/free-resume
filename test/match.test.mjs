import test from 'node:test'
import assert from 'node:assert/strict'
import { compare, EN } from '../src/match.mjs'

const all = result => [...result.has, ...result.missing]
const names = entries => entries.map(entry => entry.word.toLowerCase())

function check(result, present, missing, absent = []) {
  assert.equal(result.enough, true)
  for (const word of present) {
    assert.ok(names(result.has).includes(word.toLowerCase()), `Expected present ${word}`)
  }
  for (const word of missing) {
    assert.ok(names(result.missing).includes(word.toLowerCase()), `Expected missing ${word}`)
  }
  for (const word of [
    'the', 'team', 'you will', 'opportunity', 'equal', 'benefits',
    'competitive', 'years', 'Monday', '401(k)', ...absent,
  ]) {
    assert.ok(!names(all(result)).includes(word.toLowerCase()), `Unexpected ${word}`)
  }
}

test('mechanic, variants and the first matching field', () => {
  const ad = `Automotive Mechanic
Copper Finch Motors is hiring a skilled Automotive Mechanic.
Location: Amberford
Requirements:
Experience with brake repair, engine diagnostics, oil changes and hand tools.
You will inspect vehicles and complete work orders for each customer.
ASE certification required. Two years of experience preferred.
Benefits:
Competitive pay, dental insurance and paid holidays.`
  const result = compare(ad, {
    summary: 'Completed oil changes and brake repairs.',
    skills: ['Hand tools', 'Oil changes'],
    work: [{ bullets: ['Performed engine diagnostics'] }],
  })
  check(result, ['brake repair', 'oil changes', 'hand tools', 'engine diagnostics'],
    ['ASE certification', 'work orders'], ['Copper', 'Finch', 'Motors', 'Amberford'])
  assert.equal(result.title, 'Automotive Mechanic')
  assert.equal(result.has.find(e => e.word === 'oil changes').where, 'summary')
  assert.equal(result.has.find(e => e.word === 'engine diagnostics').where, 'work.0.bullets.0')
})

test('warehouse, certification, links and punctuation', () => {
  const ad = `Job title: Warehouse Associate
Company: Lantern Ridge Supply
Must have:
Forklift, pallet jack, inventory control, OSHA 10 and RF scanner.
You will be responsible for picking and packing orders and preparing shipments.
Experience with loading and unloading is preferred for this position.
Apply at https://lantern-ridge.example/jobs/JavaScript
Benefits: Free lunches and competitive wages.`
  const result = compare(ad, {
    skills: ['Forklifts', 'Inventory-control', 'RF scanning', 'OSHA-10'],
    work: [{ bullets: ['Picked and packed orders'] }],
  })
  check(result, ['Forklift', 'inventory control', 'RF scanner', 'OSHA 10'],
    ['pallet jack', 'loading and unloading'],
    ['Lantern', 'Ridge', 'JavaScript', 'https', 'lunches'])
  assert.equal(result.title, 'Warehouse Associate')
  assert.equal(result.has.find(e => e.word === 'RF scanner').where, 'skills.2')
  assert.equal(result.missing.find(e => e.word === 'pallet jack').near, 'Forklifts')
})

test('nursing, exact certificate aliases and care phrases', () => {
  const ad = `Position: Registered Nurse
Qualifications:
Active RN license, BLS, CPR and wound care.
What you'll do:
Provide patient care, monitor vital signs and maintain accurate clinical documentation.
Experience with medication administration and patient education is essential.
We offer a friendly working environment for our employees.`
  const result = compare(ad, {
    education: [{ degree: 'Registered Nurse' }],
    custom: [{ title: 'Certificates', items: ['Basic Life Support'] }],
    work: [{ bullets: ['Provided patient-care and recorded vital signs'] }],
  })
  check(result, ['Registered Nurse', 'BLS', 'patient care', 'vital signs'],
    ['CPR', 'wound care', 'medication administration'], ['patient', 'care'])
  assert.equal(result.title, 'Registered Nurse')
  assert.equal(result.has.find(e => e.word === 'BLS').where, 'custom.0.items.0')
  assert.equal(result.missing.find(e => e.word === 'CPR').near, 'Basic Life Support')
})

test('office assistant, spelling variants and near words', () => {
  const ad = `Office Assistant
At Mistvale Paper, we are looking for an Office Assistant.
Skills:
Proficient in MS Excel, Google Docs and accounts payable.
Duties:
Coordinate appointment scheduling and maintain accurate records.
You will handle data entry and help with calendar management every day.
Knowledge of bookkeeping is preferred.
Equal opportunity employer.`
  const result = compare(ad, {
    skills: ['Excel', 'Bookkeeping', 'Data-entry'],
    projects: [{ description: 'Managed appointment scheduling' }],
  })
  check(result, ['MS Excel', 'data entry', 'appointment scheduling', 'bookkeeping'],
    ['accounts payable', 'Google Docs', 'calendar management'],
    ['Mistvale', 'Paper', 'accounts', 'payable'])
  assert.equal(result.title, 'Office Assistant')
  assert.equal(result.missing.find(e => e.word === 'accounts payable').near, 'Bookkeeping')
  assert.equal(result.has.find(e => e.word === 'appointment scheduling').where,
    'projects.0.description')
})

test('line cook, ampersand and food safety', () => {
  const ad = `Line Cook
Requirements:
Experience with food prep, food safety, knife skills and grilling.
ServSafe required. Prepare meals using recipes and follow sanitation procedures.
Responsibilities:
Maintain temperature logs, manage stock rotation and help with dishwashing.
Monday through Friday with occasional weekend shifts.`
  const result = compare(ad, {
    skills: ['Food preparation', 'Food-safety', 'Grilling', 'ServSafe'],
    work: [{ bullets: ['Managed stock rotation'] }],
  })
  check(result, ['food prep', 'food safety', 'grilling', 'ServSafe', 'stock rotation'],
    ['knife skills', 'temperature logs', 'dishwashing'], ['food', 'prep'])
  assert.equal(result.title, 'Line Cook')

  const extra = compare('Skills: Shipping & receiving, pick and pack.', {
    skills: ['Shipping and receiving', 'Pick & pack'],
  })
  assert.deepEqual(names(extra.has).sort(), ['pick and pack', 'shipping & receiving'])
})

test('teacher, British spellings and inflected words', () => {
  const ad = `Primary Teacher
Qualifications:
Experience with classroom management, lesson planning and behaviour management.
Strong organisational skills and knowledge of mathematics are required.
What you'll do:
Develop a curriculum and use differentiated instruction to support student learning.
You will communicate with parents and provide student assessment.`
  const result = compare(ad, {
    summary: 'Classroom management and behavior management',
    skills: ['Lesson plans', 'Organizational skills', 'Math', 'Student assessments'],
  })
  check(result, ['classroom management', 'lesson planning', 'behaviour management',
    'organisational skills', 'mathematics', 'student assessment'],
  ['differentiated instruction'], ['classroom', 'management'])
  assert.equal(result.title, 'Primary Teacher')
})

test('sales, repeated ad blocks and aliases', () => {
  const block = `Skills:
Experience with Salesforce, cold calling, lead generation and B2B.
You will negotiate contracts and maintain customer relationships.
Knowledge of CRM and sales forecasting is required for the position.`
  const ad = `Sales Representative
${block}
${block}
Benefits:
Competitive salary and paid vacation.
Visit www.example.com/Excel`
  const result = compare(ad, {
    work: [{ bullets: ['Cold-called prospects', 'Lead generation and Salesforce'] }],
    skills: ['B2B', 'CRM'],
  })
  check(result, ['Salesforce', 'lead generation', 'B2B', 'CRM'],
    ['sales forecasting'], ['Excel', 'vacation', 'www'])
  assert.equal(result.title, 'Sales Representative')
  assert.equal(result.has.find(e => e.word === 'Salesforce').count, 2)
  assert.equal(all(result).filter(e => e.word === 'Salesforce').length, 1)
})

test('software, distinct languages, punctuation and case', () => {
  const ad = `Senior Software Engineer
Required skills:
Proficient in JavaScript, Java, C++, .NET, Node.js and Python.
Knowledge of SQL, Git, R, C and Go.
You will develop web applications and write unit tests for new features.
Experience with Docker and Kubernetes is preferred.`
  const result = compare(ad, {
    skills: ['JS', 'C++', 'dotnet', 'NodeJS', 'Python', 'Git', 'SQL'],
    summary: 'Ready to go. Used a lower case r and c.',
  })
  check(result, ['JavaScript', 'C++', '.NET', 'Node.js', 'Python', 'Git', 'SQL'],
    ['Java', 'R', 'C', 'Go', 'Docker', 'Kubernetes'], ['Node', 'NET'])
  assert.equal(result.title, 'Senior Software Engineer')
  const languages = compare('Skills: Java, JavaScript, C, C++, R, Go.', {
    skills: ['JavaScript', 'C++', 'R', 'Go'],
  })
  assert.deepEqual(names(languages.missing).sort(), ['c', 'java'])
  assert.deepEqual(names(languages.has).sort(), ['c++', 'go', 'javascript', 'r'])
})

test('a phrase takes precedence over isolated components', () => {
  const result = compare(`Requirements:
Project management, project management and project management.
You will coordinate schedules and prepare regular updates for stakeholders.
Experience with project planning and project management is required.`, {
    skills: ['Project-management'],
  })
  assert.equal(result.has.find(e => e.word === 'Project management').count, 4)
  assert.ok(!names(all(result)).includes('project'))
  assert.ok(!names(all(result)).includes('management'))
})

test('a component can stand alone often enough to be useful', () => {
  const result = compare(`Skills:
Inventory control and inventory management.
Inventory is checked in the morning.
Inventory is tracked through the afternoon.
Inventory is reconciled before closing.`, { skills: ['Inventory'] })
  assert.ok(names(result.has).includes('inventory'))
  assert.ok(names(result.missing).includes('inventory control'))
  assert.ok(names(result.missing).includes('inventory management'))
})

test('unlisted words can come through with strong context and repetition', () => {
  const result = compare(`Requirements:
Experience with FluxWeave, PrismLathe and thermal mapping.
FluxWeave is used for daily calibration.
Knowledge of thermal mapping is required for every inspection.
PrismLathe is our primary tool for production.`, {
    skills: ['FluxWeave', 'thermal-mapping'],
  })
  check(result, ['FluxWeave', 'thermal mapping'], ['PrismLathe'])
})

test('benefits and legal sections contribute nothing', () => {
  const result = compare(`Benefits
Enjoy a competitive salary, paid vacation, dental insurance and flexible hours.
Our employees get free Python lessons, Excel courses and a free forklift rental.
Equal opportunity
We are an equal opportunity employer and welcome all qualified applicants.`, {
    skills: ['Excel'],
  })
  assert.deepEqual(result, { missing: [], has: [], title: '', enough: false })
})

test('short input, empty input and unclear titles', () => {
  const short = compare('Skills: Excel and Python', { skills: ['Excel'] })
  assert.equal(short.enough, false)
  assert.equal(short.title, '')
  assert.deepEqual(names(short.has), ['excel'])
  assert.deepEqual(names(short.missing), ['python'])
  assert.equal(compare('Come make a difference with us today!', {}).title, '')
  assert.equal(compare('We are hiring a Line Cook to join our kitchen.', {}).title, 'Line Cook')
  for (const value of [null, undefined, 42, {}, [], '', '   ']) {
    assert.deepEqual(compare(value, null), {
      missing: [], has: [], title: '', enough: false,
    })
  }
})

test('limits, custom vocabulary and deterministic results', () => {
  const ad = `Skills:
Experience with Python, Java, Docker, SQL, Git, Figma and Excel.
You will work closely with our design and development professionals.
Knowledge of customer service is preferred.`
  const resume = { skills: ['Python', 'Git', 'Figma'] }
  const first = compare(ad, resume, { max: 4 })
  assert.equal(all(first).length, 4)
  assert.deepEqual(first, compare(ad, resume, { max: 4 }))
  assert.equal(all(compare(ad, resume, { max: 0 })).length, 0)
  const words = { ...EN, skills: [...EN.skills, 'Quartz Loom=QLoom'] }
  const custom = compare('Skills: Quartz Loom', { skills: ['QLoom'] }, { words })
  assert.deepEqual(names(custom.has), ['quartz loom'])
})

test('hostile text, long resumes and cyclic or unusual input stay bounded',
  { timeout: 2000 }, () => {
    const resume = {
      summary: 'x'.repeat(4000),
      work: Array.from({ length: 20 }, () => ({
        bullets: Array.from({ length: 10 }, () => 'Prepared monthly records. '.repeat(35)),
      })),
      skills: ['Python'],
    }
    const ad = ('Requirements:\nExperience with Python, Excel, Node.js and forklift.\n' +
      'You will prepare records and check inventory before loading shipments.\n')
      .repeat(500).slice(0, 60000)
    const start = performance.now()
    const result = compare(ad, resume)
    const elapsed = performance.now() - start
    assert.ok(names(result.has).includes('python'))
    assert.ok(elapsed < 1000, `Long comparison took ${elapsed.toFixed(1)} ms`)
    assert.deepEqual(result, compare(ad, resume))

    const cyclic = { skills: ['Python'] }
    cyclic.self = cyclic
    Object.defineProperty(cyclic, 'bad', {
      enumerable: true,
      get() { throw new Error('Unexpected getter access') },
    })
    const from = performance.now()
    for (const hostile of [
      'a'.repeat(60000),
      '.'.repeat(60000),
      'A.'.repeat(30000),
      '-'.repeat(60000),
      '\u0000\ud800'.repeat(30000),
      'http://'.repeat(8000),
      '1 '.repeat(30000),
      'a@'.repeat(30000),
    ]) {
      assert.doesNotThrow(() => compare(hostile, cyclic, null))
    }
    assert.ok(performance.now() - from < 1500, 'hostile text is slow')
    assert.equal(compare('Skills: Python', cyclic).has[0].where, 'skills.0')
  })

test('running text without headings, a company line first, tools nobody listed', () => {
  const office = compare(`Office Coordinator
About us: Lakeside Dental is a busy practice in Fern Hill.
You will greet patients, answer phones, verify insurance and keep our records tidy. You have experience with Microsoft Office, Dentrix, data entry and customer service. Spanish a plus. HIPAA knowledge required.`, { skills: ['Spanish'] })
  check(office, ['Spanish'], ['Microsoft Office', 'Dentrix', 'HIPAA', 'data entry'], ['Lakeside', 'Fern'])
  const maps = compare(`We need someone with strong cartography skills, ArcGIS Pro, QGIS, Python, PostGIS and SQL. You will design maps and present findings to people in the office every month. Remote sensing experience is a bonus.`, { skills: ['Cartography', 'QGIS'] })
  check(maps, ['cartography', 'QGIS'], ['PostGIS', 'Python', 'Remote sensing'])
})
