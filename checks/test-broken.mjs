// A thousand broken files, made by damaging good ones. None may crash the reader, hang it or make it say something else than what it knows. node checks/test-broken.mjs [how many]
import fs from 'node:fs'; import { linesOf } from '../src/file.mjs'; import { readResume } from '../src/read.mjs'
const D = 'out/old/', files = fs.readdirSync(D).filter(f => /\.(pdf|docx|rtf|txt)$/.test(f)).map(f => [f, fs.readFileSync(D + f)]); if (!files.length) throw Error('Run checks/old-resumes.mjs first')
let s = 7; const rnd = n => (s = (s * 1103515245 + 12345) & 0x7fffffff) % n, N = +process.argv[2] || 1000, bad = []; let slow = [0, ''], read = 0
for (let i = 0; i < N; i++) {
  const [f, b] = files[i % files.length]; let u = Uint8Array.from(b); const how = rnd(5)
  if (how === 0) u = u.slice(0, rnd(u.length)); else if (how === 1) for (let k = 0; k < 30; k++) u[rnd(u.length)] = rnd(256); else if (how === 2) u = u.slice(rnd(u.length)); else if (how === 3) { const a = rnd(u.length); u.copyWithin(rnd(u.length), a, a + rnd(4000)) } else u.fill(rnd(256), rnd(u.length), rnd(u.length))
  const t = Date.now(); try { const x = await linesOf(u, f); if (!Array.isArray(x.lines)) bad.push(f + ' gave no list'); const { resume } = readResume(x.lines); if (x.lines.length) read++; if (typeof resume.name !== 'string') bad.push(f + ' broke the resume') } catch (e) { bad.push(`${f} way ${how}: ${e.message}`) } const ms = Date.now() - t; if (ms > slow[0]) slow = [ms, f]
}
const kinds = [...new Set(bad)]; console.log(kinds.length || slow[0] > 4000 ? 'FAIL' : 'ok  ', `${N} broken files: ${read} still gave text, slowest ${slow[0]} ms (${slow[1]})`, kinds.slice(0, 6)); process.exit(kinds.length || slow[0] > 4000 ? 1 : 0)
