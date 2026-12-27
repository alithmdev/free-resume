import test from 'node:test'
import assert from 'node:assert/strict'
import { cleanShelf, versions, openVersion, newVersion, dropVersion, MOST } from '../src/shelf.mjs'
const one = x => ({ resume: { name: String(x.resume?.name ?? '') }, look: { design: String(x.look?.design ?? 'bold') } }), doc = () => ({ resume: { name: 'Mira' }, look: { design: 'bold' }, job: null, shelf: [] }), names = d => versions(d).map(v => v.n + v.title + (v.open ? '*' : ''))

test('A version is a copy that leaves the others alone', () => {
  const a = doc(), b = newVersion(a, { title: 'Cook', ad: 'We need a cook' }); b.resume.name = 'Mira C.'
  assert.equal(a.resume.name, 'Mira'); assert.deepEqual(names(b), ['0', '1Cook*'])
  const main = openVersion(b, 0); assert.equal(main.resume.name, 'Mira'); assert.equal(main.job, null); assert.equal(openVersion(main, 1).resume.name, 'Mira C.')
  assert.deepEqual(names(newVersion(main, { title: 'Baker' })), ['0', '1Cook', '2Baker*']); assert.equal(openVersion(main, 77), main)
})
test('Removing a version leads back to the main resume, and the main one stays', () => {
  const d = newVersion(newVersion(doc(), { title: 'Cook' }), { title: 'Baker' }); assert.deepEqual(names(dropVersion(d)), ['0*', '1Cook']); assert.equal(dropVersion(doc()).job, null)
  const old = dropVersion(openVersion(d, 1)); assert.deepEqual(names(old), ['0*', '2Baker']); assert.deepEqual(names(newVersion(old, { title: 'New' })), ['0', '2Baker', '3New*'])
})
test('Old saves have no versions, damaged ones lose nothing readable', () => {
  assert.deepEqual(cleanShelf({ resume: {} }, one), { job: null, shelf: [] })
  for (const bad of [{ job: 'x', shelf: 'y' }, { job: { n: -1 }, shelf: [null, 5] }, { job: [], shelf: {} }]) assert.deepEqual(cleanShelf(bad, one), { job: null, shelf: [] })
  const twice = cleanShelf({ job: null, shelf: [{ resume: { name: 'A' }, job: null }, { resume: { name: 'B' }, job: { n: 1 } }, { resume: { name: 'C' }, job: { n: 1, title: 'T' } }] }, one); assert.deepEqual(twice.shelf.map(x => x.resume.name), ['A', 'B', 'C']); assert.equal(new Set(twice.shelf.map(x => x.job.n)).size, 3)
  const alone = cleanShelf({ resume: { name: 'D' }, job: { n: 4, title: 'x'.repeat(999), ad: 'a\u0000b' }, shelf: [] }, one); assert.equal(alone.shelf[0].job, null); assert.equal(alone.shelf[0].resume.name, 'D'); assert.equal(alone.job.title.length, 200); assert.equal(alone.job.ad, 'a b')
})
test('There is an end to it', () => { let d = doc(); for (let i = 0; i < MOST + 5; i++) d = newVersion(d, { title: 'J' + i }); assert.equal(d.shelf.length, MOST) })
