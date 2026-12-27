// One resume, and a version of it for every job somebody goes for. The open one is doc.resume with doc.look and doc.job, the others wait in doc.shelf.
// The main resume has no job (null). Versions never change each other.
export const MOST = 60
const text = (v, max) => typeof v === 'string' ? Array.from(v.replace(/[\u0000-\u0008\u000b-\u001f\u007f-\u009f]+/g, ' ')).slice(0, max).join('') : ''
export const cleanJob = j => j !== null && typeof j === 'object' && Number.isSafeInteger(j.n) && j.n > 0 ? { n: j.n, title: text(j.title, 200), company: text(j.company, 200), ad: text(j.ad, 20000) } : null

/** Gives { job, shelf } of anything that was saved. one(x) cleans { resume, look }. Every version keeps a number of its own, and there is one main resume. */
export function cleanShelf(d, one) {
  const job = cleanJob(d.job ?? null), used = new Set([job?.n ?? 0]), shelf = []
  for (const x of Array.isArray(d.shelf) ? d.shelf.slice(0, MOST) : []) {
    if (x === null || typeof x !== 'object') continue; const j = cleanJob(x.job ?? null); let n = j?.n ?? 0
    if (used.has(n)) { n = Math.max(...used) + 1; shelf.push({ ...one(x), job: { ...(j ?? { title: '', company: '', ad: '' }), n } }) } else shelf.push({ ...one(x), job: j }); used.add(n)
  }
  // Without a main one the open version would be the only way back.
  if (job && !used.has(0)) shelf.unshift({ ...one(d), job: null })
  return { job, shelf }
}
const put = d => ({ resume: d.resume, look: d.look, job: d.job }), at = x => x.job?.n ?? 0
/** The main one and all versions, in the order they were made. */
export const versions = doc => [put(doc), ...doc.shelf].sort((a, b) => at(a) - at(b)).map(x => ({ n: at(x), title: x.job?.title ?? '', company: x.job?.company ?? '', open: at(x) === at(doc) }))
export function openVersion(doc, n) { const x = doc.shelf.find(x => at(x) === n); return x ? { ...x, shelf: [...doc.shelf.filter(y => y !== x), put(doc)] } : doc }
/** A copy of the open one, for this job. */
export function newVersion(doc, { title = '', company = '', ad = '' }) { if (doc.shelf.length >= MOST) return doc; const n = Math.max(at(doc), ...doc.shelf.map(at)) + 1; return { resume: structuredClone(doc.resume), look: structuredClone(doc.look), job: cleanJob({ n, title, company, ad }), shelf: [...doc.shelf, put(doc)] } }
/** Without the open version, back on the main one. The main one stays. */
export function dropVersion(doc) { if (!doc.job) return doc; const { shelf } = openVersion(doc, 0), next = openVersion(doc, 0); return { ...next, shelf: shelf.filter(x => at(x) !== doc.job.n) } }
