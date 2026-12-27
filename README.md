# Free Resume

**Version 0.2.** **Use it here: [alithm.dev/resume](https://alithm.dev/resume/)**, or [**install it**](https://github.com/alithmdev/free-resume/releases/latest) on Windows, Mac or Linux. In English.

<img src="docs/app.webp" width="960" alt="Typing a name puts it on a floating sheet of paper. Scrolling turns the sheet from design to design. It flies into the editor, fills up, changes its design, and ends on a board of job applications.">

Type your name and the page is there. Write on one side, see the finished page on the other, download a PDF with real text. No account, no payment at the download, and your resume isn't uploaded. It is saved in your own browser, or in the app on your own computer.

## Install it

The same app in its own window. It works without internet, and it asks you where to save each file. Take the file for your computer from the [latest release](https://github.com/alithmdev/free-resume/releases/latest):

<img src="docs/desktop.png" width="720" alt="The installed app on Windows with a made-up resume">

| Your computer | File |
|---|---|
| Windows 10 or 11, 64-bit | `Free-Resume-…-Windows.exe` |
| Mac with macOS 13.3 or newer, Apple or Intel (tried on macOS 15) | `Free-Resume-…-Mac.dmg` |
| Linux, 64-bit | `Free-Resume-…-Linux.deb` for Ubuntu 22.04, Debian 12 and newer, `Free-Resume-…-Linux.rpm` for Fedora |

**Your computer will warn you.** The files aren't signed, because a certificate costs money every year. So Windows says it doesn't know who made this, and a Mac refuses to open it at first. That warning is right to be careful. Leave your protection on. If you don't want to go past it, use [the website](https://alithm.dev/resume/), it's the same app.

You can check that a file is really ours. Its sum has to be the one in `SHA256SUMS.txt` next to it:

```powershell
Get-FileHash Free-Resume-0.2.0-Windows.exe
```

Or ask GitHub if the file was built from this code: `gh attestation verify Free-Resume-0.2.0-Windows.exe --repo alithmdev/free-resume`

The app and the website each keep their own resume. To move one over, save a backup file here and open it there.

## What works now

- The real page while you type. Click a line on the page and you are in its field.
- Six designs, all in one column so the programs companies use can read them. Colors, your own color, five other fonts, letter size and spacing by hand, US Letter and A4
- "Make it one page" finds the largest letters and spacing that fit. If it can't fit at a size people can read, it tells you how many lines are too many
- One-click PDF: real letters you can select and search, tagged headings, working links, usually under 50 KB
- Word file with real styles, for sites that ask for one, and plain text to copy into forms
- A cover letter with the same head and design as your resume. It can start from your resume, in your own words. PDF, Word and text
- A version for every job, with its own letter: paste the ad, see which of its words your resume doesn't have, change the copy, and the main one stays as it is
- A board for your applications: saved, sent, interview, answer. It counts the days and keeps a copy of exactly what you sent
- Opens your old resume (PDF, Word or plain text) and fills in the fields, on your device. Lines that fit nowhere are shown to you
- Saves while you type, undo and redo, two open tabs stay in step, a backup file to move to another device
- Works without internet once you have used it, and can be put on the home screen like an app
- A page for every design and one for cover letters. Start there and the app opens with it
- Laptop and phone, down to a 320 pixel screen
- Accents, Greek and Cyrillic

<img src="docs/board.jpg" width="720" alt="The board with six made-up jobs, each with its own small page">

<img src="docs/letter.jpg" width="720" alt="A cover letter started from the resume, in the same design">

<img src="docs/designs.jpg" width="720" alt="The six designs with the same made-up resume">

<img src="docs/phone-write.jpg" width="260" alt="The writing side on a phone"> <img src="docs/phone-page.jpg" width="260" alt="The finished page on a phone">

## What comes next

- [ ] Spanish, then Portuguese and German

## What it can't do yet

- Scripts other than Latin, Greek and Cyrillic. The app tells you which letters it can't print.
- The app itself speaks English only.
- The website is tested in Microsoft Edge only. Safari and Firefox haven't been checked.
- The installed app doesn't update itself. New versions are on the release page.

## Run it

Needs [Node.js](https://nodejs.org) 22 or newer.

```bash
npm install
npm run build
npm start
```

Then open http://localhost:4190. The only package is esbuild, which puts the files together. The app itself uses none.

`npm test` runs the inner tests. `node checks/all.mjs` runs every check in a real browser, one at a time, so `npm start` has to be running. The checks look for Edge on Windows and Chrome elsewhere.

## How it's put together

| File | What it does |
|---|---|
| `src/layout.mjs`, `src/designs.mjs` | One layout for screen, 3D sheet and PDF, so what you see is what you get |
| `src/sfnt.mjs`, `src/bidi.mjs` | Reads the fonts, joins letters, sorts out mixed directions |
| `src/pdf.mjs` | Writes the PDF |
| `src/file.mjs`, `src/read.mjs` | Gets the text out of a PDF or Word file and sorts it into fields |
| `src/word.mjs`, `src/take.mjs` | The Word file and the plain text |
| `src/store.mjs` | Saving, undo, two tabs, a full disk, backup files |
| `src/sheet.js` | The sheet of paper in 3D, in plain WebGL |
| `src/app.js` | The editor |
| `src/front.mjs`, `pages.mjs` | The front pages and the sheet that turns while you scroll |
| `policy.mjs` | What a page may do in the browser: only our own code, no other address |
| `desktop/` | The installed app: a window around the same pages, made with [Tauri](https://tauri.app). It can do one thing more, open the save window |
| `.github/workflows/desktop.yml` | Builds the installers on GitHub's machines and tries them there |
| `src/words/` | Every word of the app and the pages |

## Licenses

The code is under the [MIT license](LICENSE). The fonts are cut down to the letters a resume needs, renamed, and stay under the SIL Open Font License: Lora, Crimson Pro, Instrument Sans, Work Sans, Bricolage Grotesque, Gloock, Outfit and Liberation Sans. Their licenses are in [`fonts/licenses`](fonts/licenses).

Made by [Alithm](https://alithm.dev). Something broken? [Open an issue](https://github.com/alithmdev/free-resume/issues), with a made-up resume please, not your own.
