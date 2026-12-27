import test from 'node:test'
import assert from 'node:assert/strict'
import { cleanJob, newVersion, openVersion, moveJob, setDay, setJob, changedSince, jobs } from '../src/shelf.mjs'
import { line, quiet, inColumn, between, today, html } from '../src/board.mjs'
import W from '../src/words/en.mjs'
const base = () => ({ resume: { name: 'Mira' }, letter: { body: [''] }, look: { design: 'bold' }, job: null, shelf: [] }), NOW = '2026-12-27', job = (d, n) => jobs(d).find(x => x.job.n === n).job, two = () => newVersion(newVersion(base(), { title: 'Cook' }), { company: 'Fern' })

test('Moving a job sets its day and keeps what was sent, open or not', () => {
  for (const d of [two(), openVersion(two(), 0)]) for (const n of [1, 2]) {
    const s = moveJob(d, n, 'sent', NOW); assert.equal(job(s, n).days.sent, NOW); assert.deepEqual(job(s, n).sent, { resume: { name: 'Mira' }, letter: { body: [''] }, look: { design: 'bold' } }); assert.equal(job(s, 3 - n).state, 'saved'); assert.equal(job(d, n).state, 'saved')
    const t = moveJob(s, n, 'talk', '2026-12-30'); assert.equal(job(t, n).days.talk, ''); assert.equal(job(t, n).days.sent, NOW); const y = moveJob(t, n, 'no', '2027-01-02'); assert.equal(job(y, n).days.answer, '2027-01-02'); assert.equal(job(moveJob(y, n, 'yes', '2027-02-02'), n).days.answer, '2027-01-02')
    assert.deepEqual(job(moveJob(y, n, 'saved', NOW), n), job(d, n)); assert.equal(job(setDay(s, n, '2026-12-01'), n).days.sent, '2026-12-01'); assert.equal(job(setDay(s, n, 'soon'), n).days.sent, '')
  }
})
test('What was sent stays, whatever is changed later', () => {
  const s = moveJob(two(), 2, 'sent', NOW); assert.equal(changedSince(s), false); const later = { ...s, resume: { name: 'Mira C.' } }; assert.equal(changedSince(later), true); assert.equal(later.job.sent.resume.name, 'Mira'); assert.equal(newVersion(later, { title: 'New' }).job.sent, null)
})
test('Damaged jobs become plain ones', () => {
  const one = x => ({ resume: x.resume ?? {}, letter: {}, look: {} }), j = cleanJob({ n: 1, state: 'constructor', days: { sent: '2026-13-45', talk: 7, answer: '2026-12-01' }, sent: 'x', note: 5 }, one)
  assert.deepEqual(j, { n: 1, title: '', company: '', ad: '', link: '', note: '', state: 'saved', days: { sent: '', talk: '', answer: '2026-12-01' }, sent: null }); assert.equal(cleanJob({ n: 2, days: null }).state, 'saved')
})
test('Days in words', () => {
  const at = (state, days) => line({ state, days: { sent: '', talk: '', answer: '', ...days } }, W, NOW)
  assert.equal(at('saved'), 'Not sent yet'); assert.equal(at('sent', { sent: NOW }), 'Sent Dec 27, today'); assert.equal(at('sent', { sent: '2026-12-26' }), 'Sent Dec 26, yesterday'); assert.equal(at('sent', { sent: '2026-12-13' }), 'Sent Dec 13. 14 days without an answer')
  assert.equal(at('talk'), 'Which day is it?'); assert.equal(at('talk', { talk: '2026-12-28' }), 'Interview Dec 28, tomorrow'); assert.equal(at('talk', { talk: '2027-01-05' }), 'Interview Jan 5, in 9 days'); assert.equal(at('talk', { talk: '2026-12-20' }), 'Interview was Dec 20, 7 days ago'); assert.equal(at('no', { answer: '2026-12-20' }), 'No on Dec 20'); assert.equal(at('yes', {}), 'A yes')
  assert.equal(between('2026-03-28', '2026-03-30'), 2); assert.equal(today(new Date(2027, 0, 5, 0, 30)), '2027-01-05'); assert.equal(quiet({ state: 'sent', days: { sent: '2026-12-13' } }, NOW), true); assert.equal(quiet({ state: 'talk', days: { sent: '2026-12-01' } }, NOW), false)
})
test('The next interview is on top, and names are written as text', () => {
  const L = [['a', '2027-01-09'], ['b', ''], ['c', '2027-01-02']].map(([note, talk], i) => ({ job: { ...cleanJob({ n: i + 1, state: 'talk', note, company: '<img src=x>' }), days: { sent: '', talk, answer: '' } } }))
  assert.deepEqual(inColumn(L, ['talk']).map(x => x.job.note), ['c', 'a', 'b']); assert.ok(!html(L, W, NOW, j => j.company, () => false).includes('<img')); assert.equal(setJob(two(), 1, 'note', 'x').shelf.find(x => x.job?.n === 1).job.note, 'x')
})
