// One resume, and a version of it for every job somebody goes for. The open one is doc.resume with doc.letter, doc.look and doc.job, the others wait in doc.shelf.
// The main resume has no job (null). Versions never change each other.
import { STATES, dayOf } from './board.mjs'
export const MOST = 60
const text = (v, max) => typeof v === 'string' ? Array.from(v.replace(/[\u0000-\u0008\u000b-\u001f\u007f-\u009f]+/g, ' ')).slice(0, max).join('') : ''
const day = v => typeof v === 'string' && /^\d{4}-\d\d-\d\d$/.test(v) && !Number.isNaN(Date.parse(v)) ? v : ''
/** state: saved, sent, talk, yes or no. days: when it was sent, when the interview is, when the answer came. sent: the resume, letter and look as they were when it went out. */
export const cleanJob = (j, one) => { if (j === null || typeof j !== 'object' || !Number.isSafeInteger(j.n) || j.n < 1) return null; const d = j.days ?? {}
  return { n: j.n, title: text(j.title, 200), company: text(j.company, 200), ad: text(j.ad, 20000), link: text(j.link, 2000), note: text(j.note, 4000), state: STATES.includes(j.state) ? j.state : 'saved', days: { sent: day(d.sent), talk: day(d.talk), answer: day(d.answer) }, sent: one && j.sent !== null && typeof j.sent === 'object' ? one(j.sent) : null } }

/** Gives { job, shelf } of anything that was saved. one(x) cleans { resume, letter, look }. Every version keeps a number of its own, and there is one main resume. */
export function cleanShelf(d, one) {
  const job = cleanJob(d.job ?? null, one), used = new Set([job?.n ?? 0]), shelf = []
  for (const x of Array.isArray(d.shelf) ? d.shelf.slice(0, MOST) : []) {
    if (x === null || typeof x !== 'object') continue; const j = cleanJob(x.job ?? null, one); let n = j?.n ?? 0
    if (used.has(n)) { n = Math.max(...used) + 1; shelf.push({ ...one(x), job: j ? { ...j, n } : cleanJob({ n }) }) } else shelf.push({ ...one(x), job: j }); used.add(n)
  }
  // Without a main one the open version would be the only way back.
  if (job && !used.has(0)) shelf.unshift({ ...one(d), job: null })
  return { job, shelf }
}
const put = ({ shelf, ...d }) => d, at = x => x.job?.n ?? 0
/** The main one and all versions, in the order they were made. */
export const versions = doc => [put(doc), ...doc.shelf].sort((a, b) => at(a) - at(b)).map(x => ({ n: at(x), title: x.job?.title ?? '', company: x.job?.company ?? '', open: at(x) === at(doc) }))
export function openVersion(doc, n) { const x = doc.shelf.find(x => at(x) === n); return x ? { ...x, shelf: [...doc.shelf.filter(y => y !== x), put(doc)] } : doc }
/** All versions that are for a job. */
export const jobs = doc => [put(doc), ...doc.shelf].filter(x => x.job)
/** The document with something changed in one job, open or not. f gets the version and gives its new job. */
const change = (doc, n, f) => doc.job?.n === n ? { ...doc, job: f(doc) } : { ...doc, shelf: doc.shelf.map(x => x.job?.n === n ? { ...x, job: f(x) } : x) }
/** Moves a job. What goes out is kept as it was on that day, so later changes don't hide what the company has. Back on saved, nothing went out. */
export const moveJob = (doc, n, state, now) => change(doc, n, ({ resume, letter, look, job }) => {
  if (state === job.state) return job; if (state === 'saved') return { ...job, state, days: { sent: '', talk: '', answer: '' }, sent: null }
  const k = dayOf(state), days = { ...job.days }; if (k !== 'talk' && !days[k]) days[k] = now; if (k !== 'answer') days.answer = ''; if (k === 'sent') days.talk = ''
  return { ...job, state, days, sent: job.sent ?? structuredClone({ resume, letter, look }) }
})
export const setDay = (doc, n, value) => change(doc, n, ({ job }) => ({ ...job, days: { ...job.days, [dayOf(job.state)]: day(value) } }))
export const setJob = (doc, n, k, value) => change(doc, n, ({ job }) => ({ ...job, [k]: value }))
/** Was something changed after it went out? */
export const changedSince = x => !!x.job?.sent && ['resume', 'letter', 'look'].some(k => JSON.stringify(x[k]) !== JSON.stringify(x.job.sent[k]))
/** A copy of the open one, for this job. */
export function newVersion(doc, { title = '', company = '', ad = '' }) { if (doc.shelf.length >= MOST) return doc; const n = Math.max(at(doc), ...doc.shelf.map(at)) + 1; return { ...structuredClone(put(doc)), job: cleanJob({ n, title, company, ad }), shelf: [...doc.shelf, put(doc)] } }
/** Without the open version, back on the main one. The main one stays. */
export function dropVersion(doc) { if (!doc.job) return doc; const { shelf } = openVersion(doc, 0), next = openVersion(doc, 0); return { ...next, shelf: shelf.filter(x => at(x) !== doc.job.n) } }
