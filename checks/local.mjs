// Where things are on your computer, if they aren't in the usual place: checks/local.json, not in git.
// { "browser": "", "python": "", "pdftotext": "", "esbuild": "", "fonts": { "ofl": "", "liberation": "", "arabic": "" } }
import fs from 'node:fs'
const f = new URL('local.json', import.meta.url)
export const local = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : {}
