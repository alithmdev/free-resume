// The board: every job somebody goes for, where it stands, and since when. Only words and dates here, app.js draws the pages.
import { esc } from './draw.js'
export const STATES = ['saved', 'sent', 'talk', 'yes', 'no']
export const COLUMNS = [['saved', ['saved']], ['sent', ['sent']], ['talk', ['talk']], ['answer', ['yes', 'no']]]
/** Which day belongs to a state: an interview and an answer have days of their own. */
export const dayOf = state => state === 'yes' || state === 'no' ? 'answer' : state === 'saved' ? '' : state
/** Today on this person's calendar, as 2026-12-27. */
export const today = (d = new Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
/** Days from a to b. */
export const between = (a, b) => Math.round((Date.parse(b + 'T00:00Z') - Date.parse(a + 'T00:00Z')) / 864e5)
/** One line about where a job stands. W: the words, now: today. */
export function line(job, W, now) {
  const B = W.board, k = dayOf(job.state), day = k && job.days[k]; if (!k) return B.not; if (!day) return k === 'talk' ? B.set : B.states[job.state]
  const n = between(day, now), date = new Date(day + 'T00:00Z').toLocaleDateString(W.locale, { month: 'short', day: 'numeric', timeZone: 'UTC', ...(Math.abs(n) > 300 ? { year: 'numeric' } : {}) })
  return B.line[k](date, n < 0 ? B.in(-n) : B.ago(n), n, job.state)
}
/** Sent two weeks ago or more, and nothing since. */
export const quiet = (job, now) => job.state === 'sent' && !!job.days.sent && between(job.days.sent, now) >= 14
/** The jobs of a column: interviews with the next one first, everything else with the newest first. */
export const inColumn = (jobs, states) => jobs.filter(j => states.includes(j.job.state)).sort((a, b) => states[0] === 'talk' ? (a.job.days.talk || '9').localeCompare(b.job.days.talk || '9') : (b.job.days[dayOf(b.job.state)] ?? '').localeCompare(a.job.days[dayOf(a.job.state)] ?? '') || b.job.n - a.job.n)
export const stand = (job, W) => { const B = W.board, k = dayOf(job.state); return `<div class="stand"><label class="well"><span>${B.where}</span><select data-state="${job.n}">${STATES.map(s => `<option value="${s}"${s === job.state ? ' selected' : ''}>${B.states[s]}</option>`).join('')}</select></label>${k ? `<label class="well"><span>${B.day[k]}</span><input type="date" data-day="${job.n}" value="${job.days[k]}" max="2099-12-31"></label>` : ''}</div>` }
export const kept = (x, W, changed) => x.job.sent ? `<p class="kept"><button type="button" class="bare" data-kept="${x.job.n}">${W.board.kept}</button>${x.job.sent.letter.body.some(t => t.trim()) ? ` <button type="button" class="bare" data-kept="${x.job.n}" data-letter>${W.board.keptLetter}</button>` : ''}${changed ? `<small>${W.board.changed}</small>` : ''}</p>` : ''
export function html(jobs, W, now, name, changed) {
  const B = W.board
  return `<header><h1 tabindex="-1">${B.h}</h1><div class="adds"><button type="button" class="sun" data-do="boardAdd">${B.add}</button><button type="button" class="glass" data-do="boardClose">${B.back}</button></div></header><div class="cols">${COLUMNS.map(([k, states]) => {
    const L = inColumn(jobs, states); return `<section class="col${L.length ? '' : ' none'}" data-col="${k}" aria-label="${B.cols[k]}"><h2>${B.cols[k]}<b>${L.length}</b></h2>${L.map(x => { const [a, b] = [x.job.company.trim(), x.job.title.trim()]; return `<article class="job${x.job.state === 'no' ? ' over' : ''}" draggable="true" data-job="${x.job.n}"><button type="button" class="visit" data-go="${x.job.n}"><i class="thumb"></i><span><strong>${esc(name(x.job))}</strong>${a && b ? `<em>${esc(b)}</em>` : ''}<small${quiet(x.job, now) ? ' class="wait"' : ''}>${esc(line(x.job, W, now))}</small></span></button>${x.job.note.trim() ? `<p class="told">${esc(x.job.note.trim())}</p>` : ''}${stand(x.job, W)}${kept(x, W, changed(x))}</article>` }).join('') || `<p class="hint">${B.hints[k]}</p>`}</section>` }).join('')}</div>`
}
