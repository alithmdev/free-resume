// An old resume, from file to fields. Sent only when somebody opens a file.
import { linesOf } from './file.mjs'
import { readResume } from './read.mjs'
export async function oldResume(bytes, name) {
  const { kind, lines, trouble } = await linesOf(bytes, name)
  const { resume, left } = trouble ? { resume: null, left: [] } : readResume(lines)
  // A heading in capitals gets the same look as the others. Short words may be initials, they stay.
  for (const c of resume?.custom ?? []) if (c.title === c.title.toUpperCase()) c.title = c.title.replace(/\p{L}{4,}/gu, (w, i) => i ? w.toLowerCase() : w[0] + w.slice(1).toLowerCase())
  return { kind, trouble, resume, left: left.map(x => x.text ?? x) }
}
