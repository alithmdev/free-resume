# Changes

## 0.2.1, December 28, 2026

- A second file opened while the first one is still landing on the page waits its turn. Before, it was dropped without a word
- The website has a page to get the app for Windows, Mac and Linux
- After you open an old resume, the app says what came over and names the fields it guessed or didn't find. One tap leads to each
- Old resumes are read much better: dates in a column of their own, a side column on the right, loose text boxes, spaced-out headings, a name on two lines, list dots that are drawn and not typed, skill ratings
- A check with five made-up people in five common layouts, 25 files, every field compared
- A check that changes one long resume 38 times in a row with real clicks and keys and compares all of it after every step, down to the PDF

## 0.2.0, December 28, 2026

- An app to install on Windows, Mac and Linux, built from the same code on GitHub's machines. It works without internet and asks you where to save each file
- A check on all three systems: the app goes through itself, saves every kind of file, and each file is read back
- Fixed: opening Style with the keyboard left you outside of the panel. A screen reader now skips the small design pictures and icons, the buttons around them have names
- A check that walks through the whole app with the keyboard alone
- Online at [alithm.dev/resume](https://alithm.dev/resume/)
- The pages carry strict rules for the browser: only our own code and styles run, and nothing may be sent to another address
- A check that opens a resume, a backup and job ads full of attack code. Nothing of it gets into the page
- Fixed: after an update the copy for days without internet could keep an old picture or font

## 0.1.0, December 27, 2026

The first release. Not online yet, it runs on your own computer.

- Front pages: scroll and the sheet turns from design to design. A page for each design, one for cover letters, help and privacy
- Fixed: after a reload, the back button of the browser could change the address and not the page
- Opens and works without internet after the first use, and can be put on the home screen. A new version only fetches what changed
- A board of all your jobs with days, notes and a copy of what was sent. After a download one tap marks the job as sent
- Cover letters in all six designs, one per job version, as PDF, Word and text
- Fixed: on a phone, messages sat at the top of the screen as a tall block; "Start over" showed a piece of code on its second button
- A version per job: paste the ad, get a copy of your own and the words of the ad it doesn't have
- Ten made-up people from ten jobs write their resume in the app and get every word back from PDF, Word and text
- Old resumes with headings or dates in the margin are read in the right order, and commas inside a job title or a degree stay there
- Fixed: typing right after Start could land in the wrong field; tapping a design and quickly back again was ignored; a made-up backup file could keep the app from opening
- Word download with real styles in the look of each design, plain text to copy or save
- Four more designs: Press, Margin, Stripe and Compact
- Font, your own color, letter size and spacing by hand
- Make it one page
- All words of the app are in one file, `src/words/en.mjs`, ready for other languages
- Open an old resume: PDF, Word, RTF or plain text, or drop the file on the page
- First working piece: editor with the live page, two designs, saving with undo, PDF download
