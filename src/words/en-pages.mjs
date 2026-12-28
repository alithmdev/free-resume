// The words of the front pages, in English. Another language is another file like this one. The made-up person is Mira, she never existed.
export const SAMPLE = {
  resume: { name: 'Mira Cloudfern', headline: 'Map editor and field researcher', email: 'mira@example.com', phone: '', location: 'Willow Bay, Oregon', website: 'example.com/mira', summary: 'I turn rough survey notes into maps people can follow on a rainy day. Ten years between print and digital, most of it on walking and transit guides.',
    work: [{ role: 'Senior map editor', company: 'Paper Grove Press', location: 'Willow Bay', start: 'Apr 2021', end: 'Present', bullets: ['Lead a team of four that ships 18 walking guides a year, all on schedule since 2022.', 'Cut correction rounds from five to two by testing every route with volunteers first.', 'Moved the archive of 3,400 plates to vector files that print shops can use directly.'] }, { role: 'Cartographer', company: 'Harbor Transit Office', location: 'Fern Hill', start: 'Jun 2016', end: 'Mar 2021', bullets: ['Redrew the night network map. Calls to the help line about it fell by a third in one season.', 'Wrote the style guide the office still uses.'] }],
    education: [{ degree: 'BA in Geography', school: 'Pebble College', location: 'Fern Hill', start: '2012', end: '2016', bullets: ['Thesis on reading maps in low light.'] }], skills: ['Cartography', 'QGIS', 'Illustrator', 'Proofreading', 'Field surveys', 'Spanish'], projects: [{ name: 'Pocket trails', link: '', description: 'A folding guide to twelve local paths, printed on one sheet.', bullets: [] }], custom: [] },
  letter: { date: '', to: ['Kim Vale', 'Acorn Maps'], subject: 'Map editor', hello: 'Dear Kim Vale,', body: ['Your river atlas got me through three wet weeks in Fern Hill. I would like to help make the next one.', 'At Paper Grove Press I lead a team of four. We ship 18 walking guides a year, and since we test every route with volunteers first, corrections went from five rounds to two.', 'Your ad asks for someone who has worked with transit data. I redrew the night network map for the Harbor Transit Office, and calls to their help line about it fell by a third in one season.', 'I can talk any weekday after noon. Thank you for reading.'], bye: '' },
  job: 'Transit map designer',
}
const free = 'No account, no card at the download, and what you write stays on this device.'
export default {
  nav: { label: 'Pages', designs: 'Designs', letter: 'Cover letter', letters: 'cover letters', help: 'Help', privacy: 'Privacy', code: 'The code', app: 'Resume', get: 'Get the app' }, more: 'See the six designs',
  see: n => `More about ${n}`, start: n => `Start with ${n}`, mine: n => `See my resume in ${n}`, startLetter: 'Write a letter', mineLetter: 'Go to my letter', begin: 'Start my resume', put: n => `Your resume is now in ${n}.`, others: 'The other designs', picture: n => `The ${n} resume design with a made-up person`,
  stops: {
    classic: ['Classic', 'Centered name, thin lines, a book face. For places where a quiet page is the right page: law, schools, offices.'],
    bold: ['Bold', 'Your name on a full band of color. You see it from across the room, and the rest stays calm.'],
    press: ['Press', 'Set like a newspaper, with big narrow headlines. For people who write, edit or design.'],
    margin: ['Margin', 'Headings stand in the margin, the text keeps one clean edge. Easy to skim, even when there is a lot of it.'],
    stripe: ['Stripe', 'One strip of color down the side, and a line of the same color under each heading. Friendly, but not loud.'],
    compact: ['Compact', 'Small letters and tight lines. For long careers that have to fit on one page.'],
    letter: ['A letter to match', 'Same name on top, same design. It can start from your resume, and each job keeps a letter of its own.'],
    job: ['One for every job', 'Paste the ad. You get a copy to change for that job, and you see which of its words are missing from your resume. The main one stays as it is.'],
  },
  home: {
    paper: 'What you get', items: [
      ['Your old resume, brought in', 'Open a PDF or a Word file and the fields fill in. Lines that fit nowhere are shown to you, nothing gets lost quietly.'],
      ['A PDF with real letters', 'You can select and search the text. Everything is in one column with real headings, so the programs companies use can read it.'],
      ['Word and plain text too', 'For the sites that insist on Word, and for forms where you paste.'],
      ['One page, if you want it', 'One switch finds the largest letters and spacing that still fit. If it can\'t work, it says how many lines are too many.'],
      ['A board for your jobs', 'Saved, sent, interview, answer. It counts the days and keeps a copy of exactly what you sent.'],
      ['Works without internet', 'After you have used it once, it opens on a train too. You can put it on your home screen.'],
    ],
    asks: 'Fair questions', qa: [
      ['Is it really free?', 'Yes. There is no price in it anywhere, no trial and no mark on your page. You can read the code yourself.'],
      ['Who sees my resume?', 'Nobody, until you send it. It is saved in your own browser and there is no copy with us.'],
      ['Will it get past the sorting programs?', 'It gives them what they can read: real letters, one column, normal headings. What a company does with it after that, nobody can promise.'],
      ['What can\'t it do?', 'It has no photos, it won\'t write the text for you, and it can\'t print every alphabet. Latin, Greek and Cyrillic letters work. If one is missing, it tells you.'],
    ],
  },
  designs: {
    classic: { h1: 'Classic.<br> The quiet one.', title: 'Classic resume template, free | Alithm', about: 'A classic resume template with a centered name and thin lines. Type your name, fill it in, download a PDF or Word file. Free, no account.', say: `A resume template with nothing to prove. ${free}`, good: 'Law, schools, public offices, banks, and any place that would frown at color.', look: 'A centered name, a serif face you know from books, and a thin line under each heading.', watch: 'It is the plainest of the six. If your work is about how things look, take Press or Bold.' },
    bold: { h1: 'Bold.<br> Hard to miss.', title: 'Bold resume template with color, free | Alithm', about: 'A modern resume template with a full band of color on top. Type your name, fill it in, download a PDF or Word file. Free, no account.', say: `A resume template that is easy to find again in a pile. ${free}`, good: 'Sales, shops, startups, a first job, and everybody whose page should be remembered.', look: 'A band of color from edge to edge with your name in it, big headings, and dates in the same color.', watch: 'On a printer that is low on ink the band looks tired. Send the PDF, or pick black.' },
    press: { h1: 'Press.<br> Front page news.', title: 'Editorial resume template, free | Alithm', about: 'A resume template set like a newspaper, with large serif headlines. Type your name, fill it in, download a PDF or Word file. Free, no account.', say: `A resume template with the look of a good newspaper. ${free}`, good: 'Writers, editors, designers, teachers, museums, and everybody who works with words.', look: 'A heavy line on top, headlines in a strong serif, and a light line above each part.', watch: 'The headlines take room. With a very long career, Compact fits more.' },
    margin: { h1: 'Margin.<br> Easy to skim.', title: 'Clean resume template with side headings, free | Alithm', about: 'A clean resume template with headings in the margin. Type your name, fill it in, download a PDF or Word file. Free, no account.', say: `A resume template with one clean edge to read along. ${free}`, good: 'Engineers, nurses, project leads, and pages with many short parts.', look: 'Headings stand on the left by themselves, and all the text starts on one line next to them.', watch: 'The lines are a bit shorter than in the others, so the same text runs a little longer.' },
    stripe: { h1: 'Stripe.<br> A bit of color.', title: 'Modern resume template with a color stripe, free | Alithm', about: 'A modern resume template with one stripe of color down the side. Type your name, fill it in, download a PDF or Word file. Free, no account.', say: `A resume template with one strip of color, and that's enough. ${free}`, good: 'Trades, care, food, travel, marketing, and offices that are not too stiff.', look: 'A stripe down the left edge, your name in the same color, and a strong line under each heading.', watch: 'Printers that leave a white edge cut into the stripe. In the PDF it runs to the edge.' },
    compact: { h1: 'Compact.<br> Fits a lot.', title: 'One-page resume template, compact and free | Alithm', about: 'A compact one-page resume template for long careers. Type your name, fill it in, download a PDF or Word file. Free, no account.', say: `A resume template for people with more than one page can hold. ${free}`, good: 'Long careers, technical work, research, and everybody who was told to keep it to one page.', look: 'Small clear letters, tight lines, and a pale bar behind each heading so you still find your way.', watch: 'With only one or two jobs the page looks empty. Bold or Classic fill it better.' },
    parts: ['Good for', 'How it looks', 'When to take another one'], colors: 'Four colors come with it, or pick your own. Letters, spacing and font can be changed by hand, on US Letter or A4.', turn: ['In your color', 'These four come with it. If yours is another one, pick it, and it stays dark enough to read.'], letter: ['With its letter', 'The cover letter gets the same top and the same look.'],
  },
  letter: {
    h1: 'A cover letter<br> that matches.', title: 'Free cover letter template that matches your resume | Alithm', about: 'Write a cover letter in six designs that match your resume. It can start from your resume. PDF, Word or text, free, no account.', say: `A cover letter template that already knows your resume. ${free}`,
    stops: [['It starts from your resume', 'One tap puts your job, one line you are proud of and how to reach you on the page. Then you make it sound like you.', 'classic'], ['One for each job', 'A letter that could go to anybody convinces nobody. Every job version keeps its own.', 'stripe'], ['In all six designs', 'Change the design and both pages change, the resume and the letter.', 'press']],
    paper: 'What goes into a cover letter', items: [['Why this place', 'One or two sentences that could only be about them. If it also fits another company, it says nothing.'], ['One thing you did', 'Take the line from your resume that is closest to what they need, and tell it like you would tell a friend. A number helps.'], ['Something from the ad', 'Pick one thing they ask for and show where you have done it before.'], ['When you can talk', 'Say it, say thank you, and stop. Half a page is plenty.']],
    asks: 'Fair questions', qa: [['How long should it be?', 'Three or four short paragraphs. The app shows the real page, so you see right away when it gets long.'], ['Who do I write to?', 'A name is best. If the ad has none, "Dear hiring manager," is fine, and the app puts it there for you.'], ['Do I need a letter at all?', 'If they ask for one, yes. If they don\'t, a good one doesn\'t hurt and a copied one does.'], ['Does the app write it for me?', 'No. It puts your own lines in order as a start. The rest is yours, and people can tell.']],
  },
  // For the program to install. The files are the ones of this release, a newer release changes `version` and the sizes.
  get: {
    title: 'Free resume app for Windows, Mac and Linux | Alithm', about: 'Install the free Alithm resume app on Windows, Mac or Linux. It works without internet and your resume stays on your computer. No account.', h1: 'Get the app',
    say: 'The resume app in its own window. It works without internet, and it asks you where to save each file.', version: '0.2.0', button: 'Download', note: 'Version 0.2.0, December 28, 2026. Free, no account.',
    files: [['Windows', 'Windows 10 or 11, 64-bit', 'Windows.exe', '4.4 MB'], ['Mac', 'macOS 13.3 or newer, Apple or Intel', 'Mac.dmg', '5.7 MB'], ['Ubuntu and Debian', 'Ubuntu 22.04, Debian 12 or newer, 64-bit', 'Linux.deb', '3 MB'], ['Fedora', '64-bit', 'Linux.rpm', '3 MB']],
    parts: [
      ['Your computer will warn you', ['The files aren\'t signed, because a certificate costs money every year. So Windows says it doesn\'t know who made this, and a Mac refuses to open it at first.', 'That warning is right to be careful, so leave your protection on. If you don\'t want to go past it, stay on this website. You can do everything here too.']],
      ['Is the file really ours?', ['Next to the files on GitHub is a list of their sums, so you can compare. The files were built by GitHub from the public code.', 'All files and sums']],
      ['Good to know', ['The app and this website each keep their own resume. To bring yours along, press "Save a backup file" here and open that file in the app.', 'The app doesn\'t update itself. This website is always the newest version, and right now it reads old resumes better than the app does.', 'We tried it on Windows by saving a real PDF. On Mac and Ubuntu we installed and opened it, on Fedora we only installed it. If something is off, tell us on GitHub.']],
      ['On a phone', ['There is no phone app. Open this website on your phone and put it on your home screen, then it works without internet too.']],
    ],
  },
  help: {
    title: 'Help | Resume', about: 'How to use the free Alithm resume app: start, bring in an old resume, fit one page, move to another device.', h1: 'Help',
    parts: [
      ['Start', ['Type your name and press Start. Write on one side, the page on the other side is the real one.', 'Click a line on the page and you land in its field. On a phone, switch between Write and Page at the bottom.']],
      ['Bring in an old resume', ['Choose "Open your old resume", or drop the file on the page. PDF, Word (.docx), RTF and plain text work.', 'A scanned page is a picture and has no letters in it, so it can\'t be read. Lines that fit nowhere are shown to you, and you decide.']],
      ['Get it on one page', ['Open Style and switch on "Keep it on one page". It makes the letters and spacing smaller, but never too small to read. If that isn\'t enough, it says how many lines have to go.']],
      ['Make one for a job', ['Press "Make a version for a job" and paste the ad. You get a copy to change, with a letter of its own. Your main resume stays as it is.', 'After the download, press "I sent it". The board then counts the days and keeps a copy of what went out.']],
      ['Move it to another device', ['At the end of the writing side, press "Save a backup file". Open that file in the app on the other device. Everything comes along, also the versions for your jobs.', 'On an iPhone, the app on the home screen may not see what you wrote in Safari. The backup file brings it over.']],
      ['The download does nothing', ['Instagram, TikTok and Facebook open links in a small browser of their own, and that one can\'t save files. Open the page in Safari, Chrome or Edge.']],
      ['My resume is gone', ['It lives in the browser you wrote it in. Look in the same browser on the same device. Private windows forget everything when they close, and clearing the browser clears the resume. A backup file brings it back.']],
      ['Something is broken', ['Tell us on GitHub what you did and what happened. Leave your resume out of it, everybody can read that page.']],
    ],
  },
  privacy: {
    title: 'Privacy | Resume', about: 'What the free Alithm resume app keeps, where it keeps it, and what it never sends.', h1: 'Privacy',
    parts: [
      ['The short version', ['Your resume never comes to us. The app runs in your browser, and what you write stays there until you download or send it yourself.']],
      ['What is kept on your device', ['Your resume, letters, job ads and notes, so they are there next time. The app itself, so it opens without internet. If you clear the data of this site in your browser, all of that is gone.', 'If you share a computer, others who use the same browser can open it. When you are done, save a backup file, then clear the data of this site in the browser. "Start over" only empties the page you have open.']],
      ['What we don\'t have', ['No account, no email address, no cookies, no ads and no counting of what you do in the app.']],
      ['What a server always sees', ['To send you the page, a server has to know the address your device has on the internet. That is true for every website. It never gets what you write.']],
      ['When you open it from Instagram or TikTok', ['Their small browser can\'t save files. So the app can put your resume into the link itself, behind the # sign, for you to open in your real browser. Browsers don\'t send that part to a server. But whoever has that link has your resume, so don\'t share it.']],
      ['Check it yourself', ['The whole code is public.']],
    ],
  },
}
