// Shapes that resumes from other programs come in. Whole files are tried by checks/switch.mjs.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readResume } from '../src/read.mjs'
import { doubts } from '../src/old.mjs'

const head = [{ text: 'Ada Birch', size: 24, bold: true }, { text: 'ada@example.com', size: 10 }]
const H = text => ({ text, size: 14, bold: true, gap: 1 }), L = (text, o = {}) => ({ text, size: 10, gap: 0, ...o })

test('dates stacked in their own column belong to the job beside them', () => {
  const { resume } = readResume([...head, H('Work History'), L('2020-03 -\tOffice Manager', { bold: true }), L('Present\tBirchwood Clinic'), L('Runs the front desk', { bullet: true })])
  assert.deepEqual(resume.work, [{ role: 'Office Manager', company: 'Birchwood Clinic', location: '', start: '2020-03', end: 'Present', bullets: ['Runs the front desk'] }])
})
test('"now" inside a sentence is not a date', () => {
  const { resume } = readResume([...head, H('Experience'), L('Nurse', { bold: true }), L('Hill Hospital | 2020 - Present'), L('Wrote the list that three units use', { fresh: true }), L('now')])
  assert.equal(resume.work.length, 1)
  assert.deepEqual(resume.work[0].bullets, ['Wrote the list that three units use now'])
})
test('dots for how good somebody is are left out of the skills', () => {
  assert.deepEqual(readResume([...head, H('Skills'), L('Excel\t●●●○○'), L('SAP ★★★★☆'), L('OSHA 30')]).resume.skills, ['Excel', 'SAP', 'OSHA 30'])
})
test('a name on two big lines and an opening text without a heading', () => {
  const { resume } = readResume([{ text: 'RAFAEL', size: 40, bold: true }, { text: 'QUINTERO', size: 40, bold: true }, L('rafa@example.com'), L('Designer for small food brands. I draw labels, menus and signs that people can read from far away.')])
  assert.equal(resume.name, 'RAFAEL QUINTERO')
  assert.match(resume.summary, /^Designer for small.*far away\.$/)
})
test('what to look at: missing fields and guesses, and nothing on a complete resume', () => {
  const job = { role: 'Nurse', company: 'Hill Hospital', location: '', start: '2020', end: '', bullets: [] }, r = { name: 'Ada Birch', headline: '', email: 'ada@example.com', phone: '1', location: 'Dover, OH', work: [job], education: [] }
  assert.deepEqual(doubts(r, { name: 0.95, location: 0.85 }), [])
  assert.deepEqual(doubts({ ...r, phone: '', work: [{ ...job, start: '' }] }, { name: 0.95, location: 0.6 }), [['phone', 'missing'], ['location', 'guess'], ['work.0.start', 'missing', 'Hill Hospital']])
})
