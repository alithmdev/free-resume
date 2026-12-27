// Every word of the app in English. A new language is a copy of this file. {curly} names in index.src.html come from `page`.
const s = (n, one, many) => n === 1 ? one : many
export default {
  lang: 'en', locale: 'en-US',
  page: {
    title: 'Resume | Alithm', about: 'Write your resume, see the real page while you type, download the PDF. Free to the end, no account.',
    h1: 'Your resume.<br> Free to the end.', say: 'Type your name and the page is there. No account, no card at the download, and what you write stays on this device.', name: 'Your name', start: 'Start',
    old: 'Open your old resume', oldNote: 'PDF or Word, or a backup file', drop: 'Let go to open it',
    writing: 'Your resume', undo: 'Undo', redo: 'Redo', looks: 'How the page looks', write: 'Write', sheet: 'Page', pdf: 'Download<span> PDF</span>', ways: 'Other ways to take it',
  },
  // Headings printed on the resume itself.
  heads: { summary: 'Summary', work: 'Work experience', education: 'Education', skills: 'Skills', projects: 'Projects', more: 'More' },
  // Pale bars on an empty page, only their length shows.
  ghost: {
    name: 'Your name', headline: 'What you do', email: 'Email address', phone: 'Phone number', location: 'Where you live', summary: 'Two or three lines about what you do well and what you want to do next, in your own words, short enough to read in a few seconds',
    skills: ['Something', 'Another thing', 'A language', 'A program', 'One more'], jobs: [['What you did', 'Where you did it'], ['The job before', 'The place']], bullets: ['One thing you did there that somebody noticed or counted', 'Another one, with a number when you have it', 'A third if it says something new'], school: ['What you studied', 'Where'],
  },
  form: {
    you: 'You', name: 'Name', headline: 'What you do, in a few words', email: 'Email', phone: 'Phone', location: 'City', website: 'Website or profile',
    summary: 'Summary', summaryIn: 'Two or three lines, or leave it out', skills: 'Skills', skillsIn: 'With a comma in between',
    from: 'From', to: 'To', place: 'Place', fromLike: 'Mar 2023', toLike: 'Present', fresh: 'New', up: 'Move up', down: 'Move down', remove: 'Remove',
    work: { h: 'Work', add: 'Add a job', role: 'What you did there', company: 'Company', bullets: 'What came of it, one per line' },
    education: { h: 'Education', add: 'Add a school', degree: 'What you studied', school: 'School', bullets: 'Worth adding, one per line' },
    projects: { h: 'Projects', add: 'Add a project', name: 'Project', link: 'Link', description: 'What it is', bullets: 'What came of it, one per line' },
    custom: { h: 'Your own sections', add: 'Add a section of your own', title: 'Heading, like Languages or Volunteering', items: 'One per line' },
    safe: 'Keep it safe', safeSay: 'Your resume is saved in this browser and nowhere else. A backup file brings it to another device, or back if the browser is cleared.', backup: 'Save a backup file', open: 'Open a backup or an old resume', clear: 'Start over',
  },
  jobs: {
    all: 'Your versions', main: 'Main resume', nameless: n => `Job ${n}`, first: 'Make a version for a job', another: 'Another job',
    h: 'A version for one job', say: 'Paste the ad. You get a copy of your resume to change for this job, and you see which words of the ad it doesn\'t have. The one you have now stays as it is.',
    paste: 'The job ad', make: 'Make the version', title: 'Job', company: 'Company', ad: 'The job ad', drop: 'Remove this version',
    missing: 'In the ad, not in your resume', tap: 'Tap one to add it to your skills. Only the ones that are true.', near: w => `you wrote ${w}`, none: 'Every word we looked for is in your resume.', has: 'Already there:',
    little: 'There is too little text in this ad to compare.', offline: 'The part that compares did not load. Check your connection.', full: 'That is the most versions there can be. Remove an old one first.',
    gone: 'Version removed. This is your main resume.', added: w => `${w} is in your skills now.`,
  },
  letter: {
    kinds: { resume: 'Resume', letter: 'Cover letter' }, which: 'What you write', h: 'Cover letter',
    today: d => d.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }), hello: 'Dear hiring manager,', bye: 'Sincerely,',
    body: 'Your letter. Every line break starts a paragraph', to: 'Who it goes to, one line each', subject: 'Subject, or leave it out', greet: 'Greeting', end: 'Goodbye', date: 'Date',
    draft: 'Start it from my resume', drafted: 'A first draft from your own words. Change it until it sounds like you.', head: 'The top of the page', same: 'The same as on your resume. Change it here and it changes there.',
    nothing: 'Write the letter first, then there is something to download.', ghost: ['Why this job, in a sentence or two that could only be about this one and not about every other job out there', 'Something you did that shows you can do it, with a number when you have one, told the way you would tell a friend who asks about your work', 'When you can talk, and a thank you'],
    apply: (title, company) => title ? `I'm applying for the ${title} job${company ? ` at ${company}` : ''}.` : company ? `I'm applying for a job at ${company}.` : `I'm applying for the job you posted.`,
    job: (role, company, now) => role && company ? (now ? `I work at ${company} as ${role}.` : `My last job was at ${company} as ${role}.`) : now ? `I work ${company ? 'at ' + company : 'now. My job: ' + role}.` : `My last job: ${role || company}.`, did: s => `One line from my resume: ${s}`,
    school: (degree, school) => `I studied ${[degree, school].filter(Boolean).join(', ')}.`, talk: (email, phone) => `I'd be glad to talk.${email || phone ? ` You can reach me at ${[email, phone].filter(Boolean).join(' or ')}.` : ''} Thank you for reading.`,
  },
  look: {
    designs: { classic: 'Classic', bold: 'Bold', press: 'Press', margin: 'Margin', stripe: 'Stripe', compact: 'Compact' },
    colors: { ink: 'Black', blue: 'Blue', wine: 'Wine', green: 'Green', red: 'Red', plum: 'Plum', orange: 'Orange', teal: 'Teal' },
    fonts: { '': 'Its own', crisp: 'Crisp', open: 'Open', plain: 'Plain', book: 'Book', novel: 'Novel' },
    style: 'Style', font: 'Font', color: 'Color', own: 'Pick your own color', size: 'Letters', space: 'Spacing', paper: 'Paper', letter: 'Letter', a4: 'A4', one: 'Keep it on one page', reset: 'Back to how it was made', done: 'Done',
    pages: n => `${n} pages`, make: 'Make it one page', over: n => `Too much for one page. About ${n} ${s(n, 'line has', 'lines have')} to go.`,
    small: 'It fits, but the letters are small now. Cutting a few lines would look better.', page: (i, n) => `Page ${i} of ${n}`,
  },
  saved: ['Saved', 'on this device'], notSaved: 'Not saved',
  full: 'This browser has no room left, so your last changes are not saved.', off: 'This browser does not let the app save anything. That happens in private windows.', keepOpen: 'Keep this page open and save a backup file.',
  say: {
    undo: 'Undo', again: 'Try again', ok: 'OK', notNow: 'Not now', removed: 'Removed.', otherTab: 'Changed in your other tab, and here too.', saved: 'Already saved. It saves itself while you type.', unsaved: 'This browser does not save. Take a backup file.',
    letters: 'The letters for this design did not load. Check your connection.', design: 'That design did not load. Check your connection and try again.',
    lost: (n, L) => `This app can't print ${n > 4 ? 'these letters' : s(n, 'the letter', 'the letters')} yet: ${L}${n > 6 ? ' and more' : ''}. They would be missing in the PDF.`,
    nothing: 'Write your name first, then there is something to download.', got: (name, kb, lost) => `${name}, ${kb} KB. It's in your downloads.${lost ? ` Left out: ${lost}` : ''}`, pdfFail: 'The PDF could not be made. Your writing is safe.',
    gotWord: name => `${name} is in your downloads. Word uses its own fonts, so look it over once.`, gotText: name => `${name} is in your downloads.`, copied: 'All of it is copied. Paste it where you need it.', takeFail: 'That did not work. Your writing is safe.',
    clear: ['Start over?', 'The page becomes empty. Undo brings this one back.', 'Start over'], empty: 'Empty page.',
    inApp: app => [`${app} can't save files`, 'Tap the three dots at the top and choose to open this page in your browser. Your resume comes along, and the download works there.'], came: 'Your resume came along. Download it here.', cameBroken: 'The resume in this link could not be read.',
  },
  ways: [['pdf', 'PDF', 'Looks exactly like this page. Send this one.'], ['word', 'Word', 'For sites that ask for Word, or to edit there.'], ['copy', 'Copy the text', 'For forms that want it pasted in.'], ['text', 'Text file', 'Only words, no design.']],
  file: { word: 'Resume.docx', text: 'Resume.txt', pdf: 'Resume.pdf', backup: 'resume-backup.json', letter: { pdf: 'Cover-Letter.pdf', word: 'Cover-Letter.docx', text: 'Cover-Letter.txt' }, letterTitle: name => name ? `${name}, cover letter` : 'Cover letter', title: name => name ? `${name}, resume` : 'Resume' },
  old: {
    reading: 'Reading your resume.', none: 'There was no text in this file.', done: 'Your resume is in. Read it over once.', doneLeft: 'Your resume is in. A few lines found no place, they are at the top.', backup: 'Backup opened.', part: 'The part that reads files did not load. Check your connection and try again.',
    left: n => `${s(n, 'This line', `These ${n} lines`)} from your old resume found no place`, keep: 'Keep in a section', drop: 'Leave out', more: 'More', kept: 'They are in a section called More, at the end.', dropped: 'Left out.',
    locked: 'This PDF asks for a password. Save a copy without one, then open that.', picture: 'This PDF is a picture, so there are no letters in it to read. The Word file or the first PDF works.', 'old-word': 'This is an old Word file. Open it in Word, save it as .docx, then open that.',
    large: 'This file is too large. A resume can have up to 15 MB.', broken: 'This file is damaged and could not be read.', unknown: 'This kind of file does not work here. PDF, Word (.docx) and plain text do.',
    notOurs: 'This is not a backup from this app.', newer: 'This backup was made by a newer version of this app.',
  },
}
