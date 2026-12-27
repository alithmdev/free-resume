// The cover letter: { date, to[], subject, hello, body[], bye }. An empty date is today, an empty greeting or goodbye gets the usual one, so only the text itself has to be written.
const SHAPE = { date: 120, to: [8, 200], subject: 200, hello: 200, body: [60, 4000], bye: 200 }
const text = (v, max) => typeof v === 'string' ? Array.from(v.replace(/[\u0000-\u001f\u007f-\u009f\u2028\u2029]+/g, ' ')).slice(0, max).join('').trim() : ''
export const blankLetter = () => ({ date: '', to: [], subject: '', hello: '', body: [], bye: '' })
export function cleanLetter(l) {
  const out = blankLetter(); if (l === null || typeof l !== 'object') return out
  for (const [k, rule] of Object.entries(SHAPE)) out[k] = Array.isArray(rule) ? (Array.isArray(l[k]) ? l[k].slice(0, rule[0]).map(x => text(x, rule[1])).filter(Boolean) : []) : text(l[k], rule)
  return out
}
export const written = l => l.body.some(x => x.trim())
/** What stands on the page. W: words.letter, name: who signs. */
export const letterPage = (l, W, name, now = new Date) => ({ date: l.date.trim() || W.today(now), to: l.to, subject: l.subject, hello: l.hello.trim() || W.hello, body: l.body, bye: l.bye.trim() || W.bye, name })
/** A first draft made only of what the person wrote already. Nothing in it is invented. */
export function draftLetter(resume, job, W) {
  const t = s => (s ?? '').trim(), title = t(job?.title), company = t(job?.company), work = resume.work.find(j => t(j.role) || t(j.company)), school = resume.education.find(s => t(s.degree) || t(s.school)), did = work?.bullets.map(t).find(Boolean), full = s => /[.!?]$/.test(s) ? s : s + '.'
  const middle = work ? [W.job(t(work.role), t(work.company), !t(work.end) || /^(present|now|today|current)$/i.test(t(work.end))), did ? W.did(full(did)) : ''] : school ? [W.school(t(school.degree), t(school.school))] : []
  return [W.apply(title, company), middle.filter(Boolean).join(' '), t(resume.summary) ? full(t(resume.summary).replace(/\s*\n\s*/g, ' ')) : '', W.talk(t(resume.email), t(resume.phone))].filter(Boolean)
}
