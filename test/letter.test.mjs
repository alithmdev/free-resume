import test from 'node:test'
import assert from 'node:assert/strict'
import { blankLetter, cleanLetter, letterPage, draftLetter } from '../src/letter.mjs'
import words from '../src/words/en.mjs'
import { toText } from '../src/word.mjs'
import { blank } from '../src/core.mjs'
const W = words.letter, day = () => new Date(2026, 0, 5)
test('Damaged and missing letters become empty ones, readable parts stay', () => {
  for (const x of [undefined, null, 5, 'a', []]) assert.deepEqual(cleanLetter(x), blankLetter())
  assert.deepEqual(cleanLetter({ body: ['One\u0000', 4, ' ', 'Two'], to: 'x', hello: ' Hi, ', extra: 1 }), { ...blankLetter(), body: ['One', 'Two'], hello: 'Hi,' })
  assert.equal(cleanLetter({ body: Array(200).fill('x'.repeat(9000)) }).body.length, 60)
})
test('Only the text has to be written: date, greeting and goodbye are there by themselves', () => {
  const p = letterPage({ ...blankLetter(), body: ['One'] }, W, 'Ona Reed', day()); assert.equal(p.date, 'January 5, 2026'); assert.equal(p.hello, W.hello); assert.equal(p.bye, W.bye)
  const t = toText({ ...blank(), name: 'Ona Reed', email: 'ona@example.com' }, { letter: { ...p, to: ['Kim Vale', 'Acorn Maps'], subject: 'Map editor' } }); assert.equal(t, `Ona Reed\nona@example.com\n\nJanuary 5, 2026\n\nKim Vale\nAcorn Maps\n\nMap editor\n\n${W.hello}\n\nOne\n\n${W.bye}\nOna Reed\n`)
})
test('A first draft uses only words that are in the resume or the job', () => {
  const r = { ...blank(), email: 'ona@example.com', work: [{ role: 'Cook', company: 'Copper Ladle', location: '', start: '2020', end: 'Present', bullets: ['Cut waste by a fifth'] }] }, d = draftLetter(r, { title: 'Head cook', company: 'Juniper' }, W).join('\n')
  for (const x of ['Head cook', 'Juniper', 'Copper Ladle', 'Cut waste by a fifth.', 'ona@example.com']) assert.ok(d.includes(x), x); assert.ok(!/undefined|\bnull\b| {2}|\.\./.test(d), d)
  for (const job of [null, { title: 'Cook' }, { company: 'Juniper' }]) for (const work of [[], [{ ...r.work[0], company: '' }], [{ ...r.work[0], role: '', end: '2021', bullets: [] }]]) assert.ok(!/undefined|null| {2}| \./.test(draftLetter({ ...blank(), work }, job, W).join('\n')))
})
