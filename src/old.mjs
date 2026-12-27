// An old resume, from file to fields. Sent only when somebody opens a file.
import { linesOf } from './file.mjs'
import { readResume } from './read.mjs'
// What somebody should look at: fields we guessed, and fields we would expect and didn't find. [field, what is wrong, whose job or school it is]
export function doubts(r, sure) {
  const L = [], long = (t, n) => t.split(/\s+/).length > n
  for (const k of ['name', 'email', 'phone']) if (!r[k]) L.push([k, 'missing'])
  for (const k of ['name', 'headline', 'location']) if (r[k] && (sure[k] ?? 1) < 0.8) L.push([k, 'guess'])
  for (const [list, main, other, least] of [['work', 'role', 'company', 'start'], ['education', 'degree', 'school', 'end']]) r[list].forEach((x, i) => {
    const at = x[other] || x[main]
    for (const k of [main, other, least]) if (!x[k]) L.push([`${list}.${i}.${k}`, 'missing', at])
    if (long(x[main], 9)) L.push([`${list}.${i}.${main}`, 'guess', at]); else if (long(x[other], 7)) L.push([`${list}.${i}.${other}`, 'guess', at])
    if (x.location && (long(x.location, 5) || !/[,،]/.test(x.location) && long(x.location, 2))) L.push([`${list}.${i}.location`, 'guess', at])
  })
  return L.slice(0, 12)
}
export async function oldResume(bytes, name) {
  const { kind, lines, trouble } = await linesOf(bytes, name)
  const { resume, left, sure } = trouble ? { resume: null, left: [], sure: {} } : readResume(lines)
  // A heading in capitals gets the same look as the others. Short words may be initials, they stay.
  for (const c of resume?.custom ?? []) if (c.title === c.title.toUpperCase()) c.title = c.title.replace(/\p{L}{4,}/gu, (w, i) => i ? w.toLowerCase() : w[0] + w.slice(1).toLowerCase())
  return { kind, trouble, resume, look: resume ? doubts(resume, sure) : [], left: left.map(x => x.text ?? x) }
}
