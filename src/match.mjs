const list = text => text.split('|').map(s => s.trim()).filter(Boolean)
const set = text => new Set(text.trim().split(/\s+/))

export const EN = {
  stop: set(`
    a an the and or but nor so yet if then than that this these those there here
    it its itself we our ours us you your yours yourself they their them he she
    his her who whom whose which what when where why how all any both each every
    either neither some other another such more most less many much few several
    no not only also even very just as at by for from in into of on onto over
    through to under up upon with without within about between across around
    during after before per via including include includes included like plus
    is are was were be being been am do does did doing have has had having
    will shall would should can could may might must need needs needed able
    ability abilities required require requires requiring requirement requirements
    preferred prefer preference minimum maximum essential desired desirable
    ideal ideally successful strong excellent good great outstanding exceptional
    high highly solid proven demonstrated demonstrate effective effectively
    relevant previous prior related similar equivalent basic advanced working
    knowledge understanding experience experienced experiences expertise
    proficiency proficient familiar familiarity skilled skills skill background
    qualification qualifications responsibility responsibilities duties duty
    candidate candidates applicant applicants employee employees employer
    employment job jobs position positions opening openings role roles career
    careers opportunity opportunities team teams member members join joining
    company business organization organisation workplace environment culture
    people person individual individuals professional professionals
    looking seeking hiring hire apply application applications resume cover
    letter send submit contact visit website click read learn find see
    please today now new exciting growing fast paced friendly motivated
    passionate dedicated dynamic positive self detail oriented driven
    make making take taking help helping work works worked perform performing
    provide providing provides ensure ensuring maintain maintaining responsible
    support supporting assist assisting manage managing handle handling
    deliver delivering meet meeting follow following use using used based
    various different wide range related tasks task activities daily day days
    year years yr yrs month months week weeks hour hours time full part
    temporary permanent contract regular flexible availability available
    shift shifts schedule schedules weekend weekends evening evenings nights
    monday tuesday wednesday thursday friday saturday sunday mon tue wed thu fri
    january february march april june july august september october november december
    salary salaries pay paid hourly wage wages rate rates compensation competitive
    bonus bonuses benefits benefit package packages insurance dental vision health
    medical retirement vacation holiday holidays leave sick pto plan plans
    equal diversity inclusion inclusive disability disabilities veteran status
    race religion gender sex age origin protected discrimination law laws
    regardless orientation identity color colour national reasonable accommodation
    local federal state location locations city remote hybrid onsite office
    address usa united states inc llc ltd corp corporation group limited
    relocation travel reliable transportation transportation dependable
    current valid active willingness willing able necessary additional
    information details description overview summary key core main general
    specific standards level levels area areas site sites place end start
    starting available immediately open right fit value values mission why
    want wants offer offers offering receive enjoy exciting together better
    best success difference build building bring get go come become take
    across well independently closely directly reports report reporting
    other assigned needed etc e g i ii iii iv amp www com net org
    bachelor's associate degree diploma school college university education
    certification certifications certified certificate certificates license
    licenses licence licences training completion completed accredited
  `),

  skills: list(`
    remote sensing|GIS|ArcGIS=ArcGIS Pro|QGIS|PostGIS|cartography|surveying|HIPAA|Dentrix|
    Excel=MS Excel=Microsoft Excel|Word=MS Word=Microsoft Word|
    PowerPoint=MS PowerPoint=Microsoft PowerPoint|
    Microsoft Office=MS Office=Office 365=Microsoft 365=M365|
    Outlook=Microsoft Outlook|Google Workspace=G Suite|Google Sheets|
    Google Docs|Google Drive|Google Calendar|Google Slides|SharePoint|
    OneDrive|Teams=Microsoft Teams|Zoom|Slack|Access=Microsoft Access|
    data entry|data analysis|data management|data collection|data processing|
    typing|touch typing|filing|record keeping=recordkeeping|document control|
    document management|calendar management|appointment scheduling|
    scheduling|travel arrangements|meeting coordination|minute taking|
    transcription|reception|receptionist|administrative support|
    office administration|office management|office equipment|mail handling|
    spreadsheets|pivot tables|VLOOKUP|XLOOKUP|macros|Power Query|
    Power BI|Tableau|report writing|technical writing|proofreading|
    editing|research|project management|project planning|time management|
    budget management|vendor management|procurement|purchasing|
    purchase orders|contract management|quality assurance=QA|
    quality control=QC|process improvement|Lean|Six Sigma|PMP|
    leadership|supervision|team leadership|team building|mentoring|
    coaching|onboarding|recruitment=recruiting|human resources=HR|
    employee relations|conflict resolution|problem solving|
    communication|written communication|verbal communication|
    public speaking|presentation skills|attention to detail|
    multitasking|organization skills=organizational skills|
    English|Spanish|French|German|Arabic|Mandarin|Portuguese|
    bilingual|translation|interpretation|ASL=American Sign Language|

    forklift=forklift truck|forklift operation|forklift certification|
    pallet jack|electric pallet jack|reach truck|order picker|
    cherry picker|RF scanner=RF scanning|barcode scanner|scanning|
    inventory|inventory management|inventory control|stock control|
    cycle counting=cycle counts|stocking|restocking|replenishment|
    picking|packing|order picking|order packing|order fulfillment|
    pick and pack|shipping|receiving|shipping and receiving|
    loading|unloading|loading and unloading|material handling|
    warehouse management|warehousing|logistics|supply chain|
    distribution|dispatch=dispatching|freight|palletizing|
    packaging|assembly|production|manufacturing|machine operation|
    maintenance|preventive maintenance=preventative maintenance|
    equipment maintenance|inspection|safety|workplace safety|
    OSHA|OSHA 10|OSHA 30|PPE|hazmat=hazardous materials|
    lockout tagout=LOTO|GMP|5S|WMS=warehouse management system|
    ERP|SAP|Oracle|NetSuite|CDL=commercial driver's license|
    CDL Class A=Class A CDL=CDL A|CDL Class B=Class B CDL=CDL B|
    driver's license=drivers license=driver license|driving|
    delivery|delivery driving|route planning|route optimization|
    truck driving|box truck|tractor trailer|flatbed|DOT|
    DOT compliance|pre trip inspection|vehicle inspection|
    defensive driving|GPS|ELD|air brakes|clean driving record|

    welding|MIG welding|TIG welding|stick welding|fabrication|
    metal fabrication|soldering|brazing|machining|CNC|CNC machining|
    lathe|milling|grinding|drilling|blueprint reading|blueprints|
    technical drawings|schematics|calipers|micrometers|measurement|
    hand tools|power tools|tooling|hydraulics|pneumatics|
    electrical|electrical systems|electrical wiring|wiring|
    troubleshooting|diagnostics|repair|installation|construction|
    carpentry|framing|drywall|painting|plumbing|pipe fitting|
    roofing|flooring|concrete|masonry|tile|landscaping|
    HVAC|HVAC systems|refrigeration|EPA 608|electrician|
    multimeter|PLC|AutoCAD|Revit|estimating|scaffolding|
    heavy equipment|excavator|skid steer|mechanic|automotive repair|
    auto repair|automotive diagnostics|engine repair|engine diagnostics|
    diesel|diesel engines|oil changes|brakes|brake repair|
    brake systems|suspension|steering|transmission|wheel alignment|
    tire rotation|tire repair|tire mounting|battery testing|
    vehicle maintenance|OBD II=OBD2|ASE|ASE certification|
    service advisor|work orders|parts inventory|

    cooking|food preparation=food prep|meal preparation=meal prep|
    food safety|food handling|food service|food storage|
    food handler=food handlers|food handler card|ServSafe|
    HACCP|sanitation|sanitizing|kitchen safety|knife skills|
    line cook|prep cook|grilling|grill|frying|baking|saute=sauté|
    plating|portion control|menu planning|recipes|dishwashing|
    temperature control|temperature logs|cross contamination|
    allergens|FIFO|stock rotation|catering|bartending|barista|
    espresso|table service|restaurant service|customer service|
    customer support|customer relations|customer experience|
    customer satisfaction|customer retention|cash handling|
    cash register|cash management|cashier|POS=point of sale|
    Square|Clover|Toast|Shopify|retail|retail sales|
    merchandising|visual merchandising|product knowledge|
    loss prevention|returns|refunds|transactions|upselling|
    cross selling|complaint resolution|front desk|hospitality|
    housekeeping|cleaning|deep cleaning|commercial cleaning|
    janitorial|disinfection|infection control|laundry|
    vacuuming|mopping|floor care|floor maintenance|dusting|
    waste disposal|chemical handling|restroom cleaning|

    patient care|direct patient care|patient safety|patient education|
    patient assessment|patient monitoring|vital signs|blood pressure|
    medication administration|medication management|wound care|
    nursing|registered nurse=RN|licensed practical nurse=LPN|
    nursing assistant=CNA=certified nursing assistant|BSN|ADN|
    CPR|BLS=basic life support|ACLS|PALS|first aid|AED|
    HIPAA|EHR=electronic health records|EMR=electronic medical records|
    Epic|Cerner|charting|clinical documentation|medical terminology|
    medical billing|medical coding|ICD 10|phlebotomy|venipuncture|
    IV therapy|triage|care planning|care coordination|case management|
    bedside care|acute care|critical care|long term care|home care|
    home health|elder care|dementia care|personal care|caregiving|
    mobility assistance|bathing|feeding|ADLs|mental health|
    behavioral health|social work|counseling|de escalation|
    pediatrics|geriatrics|ICU|emergency care|sterilization|

    teaching|tutoring|lesson planning=lesson plans|curriculum development|
    curriculum design|classroom management|student assessment|
    student engagement|student support|differentiated instruction|
    special education|early childhood education|child development|
    child care=childcare|IEP|behavior management|literacy|phonics|
    reading comprehension|mathematics=math=maths|science|ESL|ELL|
    instructional design|educational technology|Google Classroom|
    Canvas|Moodle|LMS|parent communication|grading|assessment|

    sales|sales management|inside sales|outside sales|B2B|B2C|
    lead generation|prospecting|cold calling|outbound calls|
    inbound calls|telemarketing|appointment setting|negotiation|
    closing|account management|relationship management|
    client relations|client retention|business development|
    sales pipeline|pipeline management|sales targets|sales goals|
    sales forecasting|CRM|Salesforce|HubSpot|Zendesk|Intercom|
    marketing|digital marketing|email marketing|social media|
    content creation|copywriting|SEO|SEM|Google Analytics|
    Google Ads|market research|campaign management|branding|
    e commerce|bookkeeping|accounting|accounts payable=AP|
    accounts receivable=AR|invoicing|billing|payroll|
    reconciliation|bank reconciliation|general ledger|journal entries|
    financial reporting|financial analysis|financial statements|
    budgeting|forecasting|tax preparation|auditing|GAAP|CPA|
    QuickBooks|Xero|Sage|expense reports|cost control|
    credit analysis|collections|risk management|compliance|

    graphic design|web design|visual design|product design|
    UX=user experience|UI=user interface|UX design|UI design|
    user research|wireframing|prototyping|typography|illustration|
    photography|video editing|motion graphics|Figma|Sketch|
    Adobe Creative Suite=Adobe Creative Cloud|
    Photoshop=Adobe Photoshop|Illustrator=Adobe Illustrator|
    InDesign=Adobe InDesign|Premiere Pro|After Effects|Canva|
    Blender|SolidWorks|CAD|3D modeling|

    software development|software engineering|web development|
    front end|back end|full stack|programming|coding|
    Python|Java|JavaScript=JS|TypeScript=TS|C|C++|C#|Go=Golang|
    R|Rust|Ruby|PHP|Swift|Kotlin|Scala|Perl|Dart|MATLAB|
    HTML=HTML5|CSS=CSS3|Sass|SQL|NoSQL|MySQL|
    PostgreSQL=Postgres|SQLite|MongoDB|Redis|SQL Server|
    Node.js=NodeJS|React=React.js=ReactJS|Angular|Vue.js=VueJS=Vue|
    Next.js=NextJS|Express.js=ExpressJS|Django|Flask|FastAPI|
    Spring Boot|.NET=dotnet|ASP.NET|.NET Core|Ruby on Rails|
    REST=RESTful|REST API=RESTful API|API|GraphQL|JSON|XML|
    Git|GitHub|GitLab|Bitbucket|Linux|Unix|Windows|macOS|
    Bash|PowerShell|Docker|Kubernetes=K8s|Terraform|Ansible|
    AWS=Amazon Web Services|Azure=Microsoft Azure|
    GCP=Google Cloud Platform=Google Cloud|cloud computing|
    CI/CD=continuous integration|DevOps|microservices|
    Agile|Scrum|Kanban|Jira|Confluence|unit testing|
    integration testing|automated testing|test automation|
    Selenium|Jest|Playwright|debugging|code review|
    data science|data engineering|machine learning|
    artificial intelligence=AI|deep learning|NLP|TensorFlow|
    PyTorch|pandas|NumPy|Spark|Databricks|Snowflake|
    ETL|data visualization|cybersecurity|networking|
    network security|technical support|help desk|IT support|
    Active Directory|Windows Server|TCP/IP|DNS|VPN|CompTIA|
    Android|iOS|React Native|Flutter|WordPress
  `),

  near: [
    ['accounts payable', 'accounts receivable', 'bookkeeping', 'accounting', 'invoicing'],
    ['Excel', 'Google Sheets', 'spreadsheets'],
    ['Word', 'Google Docs'],
    ['PowerPoint', 'Google Slides'],
    ['QuickBooks', 'Xero', 'Sage'],
    ['Salesforce', 'HubSpot', 'CRM'],
    ['forklift', 'pallet jack', 'reach truck', 'order picker'],
    ['inventory control', 'inventory management', 'stock control'],
    ['customer service', 'customer support', 'customer relations'],
    ['patient care', 'caregiving', 'personal care', 'home care'],
    ['CPR', 'BLS', 'first aid'],
    ['EHR', 'EMR'],
    ['teaching', 'tutoring'],
    ['food safety', 'food handling', 'ServSafe'],
    ['welding', 'MIG welding', 'TIG welding'],
    ['automotive repair', 'vehicle maintenance', 'engine repair'],
    ['Photoshop', 'Illustrator', 'Canva'],
    ['AWS', 'Azure', 'GCP'],
    ['MySQL', 'PostgreSQL', 'SQL Server', 'SQLite'],
    ['React', 'Angular', 'Vue.js'],
    ['Docker', 'Kubernetes'],
    ['project management', 'project planning'],
  ],

  exactCase: new Set(['C', 'R', 'Go']),
  ambiguous: set(`
    word access teams square toast sage epic sketch canvas lean spring
    rest react express angular rust swift go r c reading returns closing
    assembly production delivery research inspection safety communication
    leadership english windows networking assessment support maintenance
    scheduling cleaning cooking inventory sales marketing teaching driving
    installation repair electrical construction compliance retail office
  `),
  joiners: set('and or & with in of using including plus'),
  conjunction: 'and',
  spellings: list(`
    colour=color|labour=labor|behaviour=behavior|favour=favor|
    honour=honor|neighbour=neighbor|flavour=flavor|centre=center|
    metre=meter|litre=liter|theatre=theater|licence=license|
    defence=defense|practise=practice|programme=program|
    catalogue=catalog|dialogue=dialog|analogue=analog|
    tyre=tire|aluminium=aluminum|aeroplane=airplane|
    paediatric=pediatric|paediatrics=pediatrics|anaesthesia=anesthesia|
    ageing=aging|grey=gray|enquiry=inquiry|cheque=check|
    manoeuvre=maneuver|maths=math|analyse=analyze|
    organisation=organization|optimisation=optimization|
    modelling=modeling|counselling=counseling|travelling=traveling|
    labelled=labeled|labelling=labeling|fulfilment=fulfillment|
    skilful=skillful|judgement=judgment|acknowledgement=acknowledgment
  `),
  irregular: list(`
    drove=drive|driven=drive|wrote=write|written=write|
    taught=teach|built=build|sold=sell|led=lead|ran=run|
    made=make|kept=keep|paid=pay|spoke=speak|spoken=speak|
    dealt=deal|sent=send|took=take|taken=take|bought=buy|
    analyses=analysis|processes=process|businesses=business|
    children=child|people=person|knives=knife|shelves=shelf
  `),
  keep: set(`
    analysis business process access success address glass class press
    sales news series status basis gas css js ts aws ios macos dns
    logistics mathematics physics economics graphics electronics
    diagnostics operations systems windows canvas postgres express
    server power flower water other number customer computer user
    teacher manager driver designer engineer developer nurse
    service care ware warehouse case base site office
  `),
  strongHeading: /^(?:(?:minimum|preferred|required|key|core|technical|essential|desired|basic|additional|your|job|main|professional)\s+)*(?:requirements?|qualifications?|skills?(?: and qualifications)?|must[- ]haves?|responsibilities|duties(?: and responsibilities)?|experience|what (?:you['’]ll do|you will do|you bring|you need|we need|we['’]re looking for|we are looking for)|who you are|what it takes|day[- ]to[- ]day)\s*(?:[:–—-]\s*|$)/i,
  weakHeading: /^(?:(?:our|employee|company|total|salary|pay|compensation|perks)(?:\s+and)?\s+)?(?:benefits?(?: and perks)?|perks|compensation(?: and benefits)?|pay(?: and benefits)?|salary|rewards|about (?:us|the company|our company)|who we are|why (?:us|join us|work (?:here|with us))|what we offer|what['’]s in it for you|equal (?:employment )?opportunity|eeo|diversity and inclusion|how to apply|application process|legal|disclaimer)\b/i,
  aboutHeading: /^(?:about|who we are|why)\b/i,
  addressed: /\b(?:you will|you['’]ll|you have|you are|must (?:be|have)|we need|we are looking for|we['’]re looking for)\b/i,
  after: /^(?:skills?|experience|certifications?|certified|licen[sc]e|proficiency|knowledge)$/i,
  neutralHeading: /^(?:job description|description|overview|summary|the role|about the (?:role|job|position)|position summary|job summary|the opportunity)\s*(?:[:–—-]\s*|$)/i,
  boilerplate: /\b(?:equal (?:employment )?opportunity|affirmative action|without regard to|reasonable accommodations?|protected (?:status|class)|all qualified applicants|discriminate against|401\s*\(?k\)?|paid time off|health insurance|dental insurance|competitive (?:salary|pay|compensation)|background checks?|drug screening)\b/i,
  metadata: /^(?:company|employer|location|job location|city|address|department|job type|employment type|salary range|pay range|work schedule|hours|contact|posted|job id|requisition|reports to)\s*[:–—-]/i,
  intro: /\b(?:experience (?:with|in|using)|knowledge of|proficient in|proficiency in|familiar(?:ity)? with|expertise in|skilled in|competent in|ability to|must (?:have|know|use)|hands[- ]on experience (?:with|in))\s*:?\s*/i,
  company: /\b(?:at|join|about)\s+([A-Z][\w'’-]*(?:\s+(?:[A-Z][\w'’-]*|&)){0,3})(?=\s+(?:is|are|has|offers|seeks|in|as|we|and|to)\b|[,.:!]|$)/g,
  companyEnding: /\b(?:[A-Z][\w'’-]*\s+){1,4}(?:Inc|LLC|Ltd|Corp|Corporation|Company|Group|Industries|Solutions|Services)\b/g,
  hiringCompany: /^(?:[A-Z][\w'’.-]*\s+){1,5}(?:is (?:hiring|seeking|looking)|seeks|has an opening)\b/,
  titleLabel: /^(?:job title|position|role|title)\s*[:–—-]\s*(.+)$/i,
  hiring: /\b(?:hiring|seeking|looking for)\s+(?:an?\s+)(?:experienced\s+|skilled\s+|qualified\s+)?(.+)/i,
  titleEnd: /\s+(?:at|in|for|to|with|who|that|and you|based|needed|wanted|is|will|on|from|must|responsible|reporting|working|you|our|we)\b|\s*[|,;:!()\n]|\s+[–—-]\s+|\.(?:\s|$)/i,
  role: /\b(?:assistant|coordinator|administrator|specialist|clerk|receptionist|manager|director|supervisor|lead|leader|associate|representative|agent|consultant|executive|analyst|engineer|developer|programmer|designer|architect|technician|mechanic|electrician|plumber|carpenter|welder|operator|driver|dispatcher|picker|packer|worker|laborer|labourer|handler|installer|machinist|cook|chef|baker|server|barista|cashier|cleaner|housekeeper|janitor|custodian|nurse|RN|LPN|CNA|caregiver|aide|therapist|teacher|educator|tutor|instructor|accountant|bookkeeper|auditor|officer|salesperson|pharmacist|scientist|intern|trainee|apprentice|attendant|foreman|estimator|writer|editor|strategist|recruiter|trainer|support|sales|staff)(?:\s+(?:I{1,3}|IV|[1-4]|[A-Z]{2,5}))?$/i,
  badTitle: /\b(?:we|you|our|your|join|apply|seeking|looking|hiring|welcome|opportunity|experience|requirements?|qualifications?|benefits?|responsibilities|company|team|about|work|urgent|wanted|needed|must|will|are|the|this|have|be|can|offer)\b/i,
  fillerLine: /^(?:apply now|join our team|we['’]re hiring|now hiring|careers?|job posting|job opening|full[- ]time|part[- ]time)$/i,
}

const tokenPattern = /(?:\.[\p{L}][\p{L}\p{N}]*|[\p{L}\p{N}]+(?:[.'’][\p{L}\p{N}]+)*)(?:\+\+|#)?|&/gu
const joinable = /^[ \t\p{Pd}]*$/u
// Piece by piece, so a very long piece without a space can't make the search slow.
const links = /^\W*(?:https?:\/\/|www\.)|[^@]@[^@]+\.|^\W*(?:[\w-]+\.)+(?:com|org|edu|gov|net|co|io|dev|jobs|careers|biz|info)(?:\W|$)/i
const plain = text => text.replace(/\S+/g, w => w.length > 200 || links.test(w) ? ' ' : w)
const compiled = new WeakMap()

function pairs(rows) {
  return new Map(rows.map(row => row.split('=')))
}

function compile(words) {
  if (compiled.has(words)) return compiled.get(words)
  const spelling = pairs(words.spellings)
  const irregular = pairs(words.irregular)
  const aliases = new Map()
  const cases = new Map([...words.exactCase].map(s => [s.toLowerCase(), s]))
  const near = new Map()
  const roots = new Map()

  function root(value) {
    const cached = roots.get(value)
    if (cached !== undefined) return cached
    let s = value.replace(/[’']/g, '')
    s = irregular.get(s) || spelling.get(s) || s
    s = s.replace(/isation(al)?(s?)$/, 'ization$1$2')
      .replace(/ise(d|s|r|rs)?$/, 'ize$1').replace(/ising$/, 'izing')
    if (s.length > 3 && !words.keep.has(s) && /^[a-z]+$/.test(s)) {
      if (/ies$/.test(s) && s.length > 4) s = s.slice(0, -3) + 'y'
      else if (/(?:ches|shes|xes|zes|sses)$/.test(s)) s = s.slice(0, -2)
      else if (/[^sui]s$/.test(s)) s = s.slice(0, -1)
      s = spelling.get(s) || irregular.get(s) || s
      if (!words.keep.has(s)) {
        if (s.length > 6 && s.endsWith('ment')) s = s.slice(0, -4)
        else if (s.length > 5 && s.endsWith('ing')) s = s.slice(0, -3)
        else if (s.length > 4 && s.endsWith('ied')) s = s.slice(0, -3) + 'y'
        else if (s.length > 4 && /(?:ed|er)$/.test(s)) s = s.slice(0, -2)
        if (/([bdgmnprt])\1$/.test(s)) s = s.slice(0, -1)
      }
    }
    if (s.length > 3 && /[^aeiou]e$/.test(s)) s = s.slice(0, -1)
    if (roots.size < 12000 && value.length < 64) roots.set(value, s)
    return s
  }

  function normalize(raw) {
    if (raw === '&') return words.conjunction
    const value = raw.toLowerCase()
    const exact = cases.get(value)
    if (exact && raw !== exact) return '!' + value
    return root(value)
  }

  function key(text) {
    return (text.match(tokenPattern) || []).map(normalize).join('')
  }

  for (const row of words.skills) {
    const variants = row.split('=')
    const id = key(variants[0])
    if (!id) continue
    for (const variant of variants) {
      aliases.set(key(variant), id)
      const flat = variant.replace(/[\s\p{Pd}]/gu, '')
      aliases.set(key(flat), id)
    }
  }
  for (const group of words.near) {
    const ids = group.map(s => aliases.get(key(s)) || key(s))
    for (const id of ids) {
      if (!near.has(id)) near.set(id, new Set())
      for (const other of ids) if (other !== id) near.get(id).add(other)
    }
  }
  const data = { words, normalize, aliases, near, key, cases }
  compiled.set(words, data)
  return data
}

function tokens(text, data) {
  const out = []
  let end = 0
  tokenPattern.lastIndex = 0
  for (let m; (m = tokenPattern.exec(text));) {
    const raw = m[0], start = m.index
    const gap = text.slice(end, start)
    end = start + raw.length
    if (raw.length > 64) {
      out.push({ raw: '', key: '', start, end, linked: false, lower: '' })
      continue
    }
    out.push({
      raw, start, end, lower: raw.toLowerCase(),
      key: data.normalize(raw),
      linked: out.length > 0 && joinable.test(gap),
    })
  }
  return out
}

function titleOf(lines, words) {
  let first = ''
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    if (line.length > 500) continue
    const label = line.match(words.titleLabel)
    const hire = line.match(words.hiring)
    if (!label && !hire && (i > 3 || first)) continue
    if (!label && !hire && (words.fillerLine.test(line) || words.metadata.test(line))) continue
    const source = label?.[1] || hire?.[1] || line
    const value = source.split(words.titleEnd, 1)[0].trim().replace(/[.!]+$/, '')
    if (!value || value.length > 90 || value.split(/\s+/).length > 9) continue
    if (!/\p{L}/u.test(value) || words.badTitle.test(value)) continue
    if (label || hire) {
      if (label || words.role.test(value)) return value
    } else if (words.role.test(value) && !/[?!]/.test(line)) {
      first = value
    }
  }
  return first
}

function excludedNames(lines, words) {
  const names = new Set()
  function add(text) {
    for (const part of text.match(tokenPattern) || []) names.add(part.toLowerCase())
  }
  for (const line of lines) {
    if (line.length > 600) continue
    if (words.metadata.test(line)) {
      add(line.replace(words.metadata, ''))
      continue
    }
    const employer = line.match(words.hiringCompany)
    if (employer) add(employer[0].replace(/\s+(?:is|seeks|has)\b.*/, ''))
    for (const m of line.matchAll(words.companyEnding)) add(m[0])
    for (const m of line.matchAll(words.company)) add(m[1])
  }
  return names
}

function fields(value, visit) {
  const seen = new WeakSet()
  let remaining = 200000
  function walk(item, path, depth) {
    if (remaining <= 0 || depth > 8) return
    if (typeof item === 'string') {
      const text = item.slice(0, remaining)
      remaining -= text.length
      if (text) visit(text, path)
      return
    }
    if (!item || typeof item !== 'object' || seen.has(item)) return
    seen.add(item)
    for (const key of Object.keys(item)) {
      if (remaining <= 0) break
      const entry = Object.getOwnPropertyDescriptor(item, key)?.value
      walk(entry, path ? path + '.' + key : key, depth + 1)
    }
  }
  walk(value, '', 0)
}

function findInResume(resume, wanted, data) {
  const found = new Map()
  if (!wanted.size) return found
  fields(resume, (text, path) => {
    if (found.size === wanted.size) return
    const parts = tokens(text, data)
    for (let i = 0; i < parts.length; i++) {
      let key = ''
      for (let j = i; j < parts.length && j < i + 3; j++) {
        const part = parts[j]
        if (!part.key || (j !== i && !part.linked)) break
        key += part.key
        const id = data.aliases.get(key) || key
        if (wanted.has(id) && !found.has(id)) {
          found.set(id, {
            where: path,
            word: text.slice(parts[i].start, part.end),
          })
        }
      }
    }
  })
  return found
}

function collect(lines, data) {
  const { words, aliases } = data
  const names = excludedNames(lines, words)
  const entries = new Map()
  const seenLines = new Map()
  let section = 0, total = 0, order = 0

  function record(id, text, known, weight, parts, repeated, phrase) {
    let entry = entries.get(id)
    if (!entry) {
      entry = {
        id, word: text, known, count: 0, independent: 0, weight: 0,
        order: order++, parts, phrase, covered: 0,
      }
      entries.set(id, entry)
    }
    entry.count++
    if (!repeated) entry.independent++
    entry.weight = Math.max(entry.weight, weight)
  }

  for (let line of lines) {
    if (words.metadata.test(line) || words.fillerLine.test(line)) continue
    const strong = line.match(words.strongHeading)
    const neutral = line.match(words.neutralHeading)
    if (strong) {
      section = 1
      line = line.slice(strong[0].length)
    } else if (words.weakHeading.test(line)) {
      // "About us: we fix cars." is one line, a heading alone covers what follows.
      const inline = /:\s*\S/.test(line) && words.aboutHeading.test(line)
      section = inline ? 0 : words.aboutHeading.test(line) ? -2 : -1
      continue
    } else if (neutral) {
      section = 0
      line = line.slice(neutral[0].length)
    }
    if (section === -2 && words.addressed.test(line)) section = 0
    if (!line || section < 0) continue

    const signature = section + '|' + line.toLowerCase()
    const repeated = seenLines.has(signature)
    if (repeated) {
      const previous = seenLines.get(signature)
      for (const entry of previous) entry.count++
      continue
    }
    const additions = []
    seenLines.set(signature, additions)

    for (const sentence of line.split(/(?:[!?;]+|\.(?=\s|$))\s*/u)) {
      if (!sentence || words.boilerplate.test(sentence)) continue
      const parts = tokens(sentence, data)
      total += parts.filter(p => /\p{L}/u.test(p.raw)).length
      const intro = sentence.match(words.intro)
      const start = intro ? intro.index + intro[0].length : -1
      const listed = start >= 0 || (section > 0 && /[,|•]/.test(sentence))
      // In "ArcGIS, QGIS and Blorp" one known tool vouches for its neighbors.
      const edge = i => i < 0 || i >= parts.length || words.joiners.has(parts[i].lower)
      const cut = i => i <= 0 || i >= parts.length || edge(i - 1) || /[,;:/()|]/.test(sentence.slice(parts[i - 1].end, parts[i].start))
      const commas = (sentence.match(/,/g) || []).length
      let vouched = false
      const occupied = new Uint8Array(parts.length)
      const available = new Uint8Array(parts.length)

      function add(id, i, j, known, weight) {
        const text = sentence.slice(parts[i].start, parts[j].end)
        const children = []
        for (let k = i; k <= j; k++) {
          const key = parts[k].key
          children.push(aliases.get(key) || key)
        }
        record(id, text, known, weight, children, false, j > i)
        additions.push(entries.get(id))
      }

      for (let i = 0; i < parts.length; i++) {
        const p = parts[i]
        if (!p.key || p.key.startsWith('!')) continue
        let key = '', best = '', last = i
        for (let j = i; j < parts.length && j < i + 3; j++) {
          if (!parts[j].key || (j > i && !parts[j].linked)) break
          key += parts[j].key
          const id = aliases.get(key)
          if (id) {
            best = id
            last = j
          }
        }
        if (!best) continue
        const single = last === i
        const context = start >= 0 && p.start >= start
        const capitals = /[A-Z]/.test(p.raw) && (i > 0 || /^[A-Z]{2}/.test(p.raw))
        if (single && names.has(p.lower) && !context && !section) continue
        if (single && words.ambiguous.has(p.lower) && !context && !section &&
            !capitals && parts.length > 5 && !listed) continue
        if (single && words.stop.has(p.lower) && !context && !section &&
            !data.cases.has(p.lower)) continue
        if (single && p.lower.length <= 2 && !/[A-Z]/.test(p.raw)) continue
        const weight = 7 + section * 3 + (context ? 4 : 0) +
          (capitals ? 1 : 0) + (last - i) * 2
        add(best, i, last, true, weight)
        if (commas > 1) vouched = true
        occupied.fill(1, i, last + 1)
        i = last
      }

      for (let i = 0; i < parts.length; i++) {
        const p = parts[i]
        if (occupied[i] || !p.key || p.key.startsWith('!') ||
            p.raw.length < 3 || p.raw.length > 35 || !/\p{L}/u.test(p.raw) ||
            words.stop.has(p.lower) || names.has(p.lower) ||
            /^\d/.test(p.raw) || /(?:https?|www)\b/i.test(p.raw)) continue
        available[i] = 1
      }

      for (let i = 0; i < parts.length; i++) {
        if (!available[i]) continue
        const p = parts[i]
        const context = start >= 0 && p.start >= start
        const capitals = /[a-z][A-Z]|[A-Z]{2}|[.+#]/.test(p.raw) ||
          (i > 0 && /^[A-Z]/.test(p.raw))
        const compact = parts.length <= 4
        const shouted = /[a-z][A-Z]|^[A-Z]{3,}/.test(p.raw) && sentence !== sentence.toUpperCase()
        const before = parts[i + 1]?.linked && words.after.test(parts[i + 1].lower)
        const vouch = n => vouched && cut(i) && (cut(i + n) || edge(i + n))
        const weight = section * 2 + (context ? 4 : 0) + (before ? 6 : 0) +
          (shouted ? 6 : capitals ? 2 : 0) + (compact || listed ? 1 : 0)
        add(p.key, i, i, false, weight + (vouch(1) ? 6 : 0))

        let key = p.key
        for (let j = i + 1; j < parts.length && j < i + 3; j++) {
          if (!available[j] || !parts[j].linked) break
          key += parts[j].key
          const startOfItem = i === 0 || !available[i - 1] || !p.linked
          const endOfItem = j + 1 === parts.length || !available[j + 1] ||
            !parts[j + 1].linked
          const item = startOfItem && endOfItem && (context || listed || compact)
          const kind = !before && parts[j + 1]?.linked && words.after.test(parts[j + 1].lower)
          add(key, i, j, false, weight + (kind ? 7 : 0) + (item ? 3 : 0) + (vouch(j - i + 1) ? 8 : 0) + (j - i))
        }
      }
    }
  }

  const ranked = []
  for (const entry of entries.values()) {
    const { known, independent, weight, phrase } = entry
    if (!known && !(
      (independent >= 2 && (weight >= 2 || independent >= 3)) ||
      (phrase ? weight >= 9 : weight >= 6)
    )) continue
    entry.priority = weight + Math.min(8, (independent - 1) * 3) +
      (known ? 3 : 0) + (phrase ? 2 : 0)
    ranked.push(entry)
  }
  ranked.sort((a, b) => b.priority - a.priority || a.order - b.order)

  const phrases = ranked.filter(e => e.phrase)
    .sort((a, b) => b.parts.length - a.parts.length || b.priority - a.priority)
  for (const entry of phrases) {
    if (entry.covered && entry.count - entry.covered < 2) continue
    for (let i = 0; i < entry.parts.length; i++) {
      let key = ''
      for (let j = i; j < entry.parts.length; j++) {
        key += entry.parts[j]
        if (i === 0 && j === entry.parts.length - 1) continue
        const child = entries.get(aliases.get(key) || key)
        if (child && child !== entry) {
          // Known phrases consumed their components during the first pass.
          child.covered += entry.known ? 0 : entry.count
          if (entry.known && child.independent < 2) child.covered = child.count
        }
      }
    }
  }
  return {
    total,
    ranked: ranked.filter(e => !e.covered || e.count - e.covered >= 2),
  }
}

export function compare(ad, resume, options = {}) {
  const empty = { missing: [], has: [], title: '', enough: false }
  try {
    if (typeof ad !== 'string' || !ad.trim()) return empty
    const { max = 24, words = EN } = options || {}
    const limit = Number.isFinite(max) ? Math.max(0, Math.floor(max)) : 24
    // What stands under Skills in the resume counts as known, whatever it is.
    const base = compile(words), aliases = new Map(base.aliases), data = { ...base, aliases }
    for (const skill of Array.isArray(resume?.skills) ? resume.skills.slice(0, 150) : []) {
      const id = typeof skill === 'string' && skill.length < 60 ? base.key(skill) : ''
      if (id && !aliases.has(id)) aliases.set(id, id)
    }
    const lines = plain(ad.slice(0, 60000))
      .split(/[\r\n\u2028\u2029•●▪◦]+/u)
      .map(line => line.trim().replace(/^(?:[-–—*#]+\s*|\d{1,3}[.)]\s+)/, '').trim())
      .filter(Boolean)
    const title = titleOf(lines, words)
    const { total, ranked } = collect(lines, data)
    const selected = ranked.slice(0, limit)
    const wanted = new Set()
    for (const { id } of selected) {
      wanted.add(id)
      for (const other of data.near.get(id) || []) wanted.add(other)
    }
    const found = findInResume(resume, wanted, data)
    const missing = [], has = []
    for (const { id, word, count } of selected) {
      const hit = found.get(id)
      if (hit) {
        has.push({ word, count, where: hit.where })
      } else {
        let near = ''
        for (const other of data.near.get(id) || []) {
          if (found.has(other)) {
            near = found.get(other).word
            break
          }
        }
        missing.push({ word, count, near })
      }
    }
    return { missing, has, title, enough: total >= 25 && ranked.length > 0 }
  } catch {
    return empty
  }
}
