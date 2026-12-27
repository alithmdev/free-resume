import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'
import { setPages, fitOne, readable, PAPER } from '../src/layout.mjs'; import { DESIGNS, FONTS, facesOf } from '../src/designs.mjs'; import { openFont } from '../src/sfnt.mjs'; import en from '../src/words/en.mjs'
const fonts = Object.fromEntries(fs.readdirSync('fonts').filter(f => f.endsWith('.ttf')).map(f => [f.slice(0, -4), openFont(new Uint8Array(fs.readFileSync('fonts/' + f)), f.slice(0, -4))]))
const job = i => ({ role: 'Job ' + i, company: 'Paper Grove Press', location: 'Willow Bay', start: '2020', end: '2024', bullets: ['Led a team of four that shipped 18 walking guides a year.', 'Cut correction rounds from five to two.'] })
const resume = n => ({ name: 'Mira Cloudfern', headline: 'Map editor', email: 'mira@example.com', phone: '', location: 'Willow Bay', website: '', summary: 'I turn rough notes into maps.', work: Array.from({ length: n }, (_, i) => job(i)), education: [], skills: ['QGIS', 'Spanish'], projects: [], custom: [] })
const words = p => p.pages.flat().filter(t => !t.box && !t.bullet).map(t => t.text).join(' ').replace(/[\s·|,–]+/g, ' ')

test('Six designs, every word in each, all inside the page', () => {
  assert.equal(Object.keys(DESIGNS).length, 6)
  for (const design of Object.keys(DESIGNS)) for (const paper of Object.keys(PAPER)) for (const font of ['', ...Object.keys(FONTS)]) {
    const p = setPages(resume(9), { design, paper, font }, DESIGNS, fonts), text = words(p); assert.deepEqual([p.want, p.lost], [[], []])
    for (const w of ['Mira Cloudfern', 'Work experience', 'Job 0', 'Job 8', 'mira@example.com', 'QGIS']) assert.ok(text.includes(w), `${design} ${font}: ${w}`)
    for (const t of p.pages.flat()) if (!t.box) assert.ok(t.x >= 24 && t.x + t.w <= p.w - 24 && t.y <= p.h - 20, `${design} ${paper} ${font}: ${t.text}`)
  }
})
test('One page: fits when it can, says how much is over when it cannot', () => {
  for (const design of Object.keys(DESIGNS)) {
    const look = { design, paper: 'letter' }; assert.deepEqual(fitOne(resume(1), look, DESIGNS, fonts), { size: 100, space: 100, over: 0 })
    let n = 1; while (setPages(resume(n), look, DESIGNS, fonts).pages.length === 1) n++
    const f = fitOne(resume(n), look, DESIGNS, fonts); assert.equal(f.over, 0); assert.ok(f.size >= 78 && f.space < 100); assert.equal(setPages(resume(n), { ...look, ...f }, DESIGNS, fonts).pages.length, 1)
    const far = fitOne(resume(30), look, DESIGNS, fonts); assert.ok(far.over > 20); assert.ok(DESIGNS[design].base * far.size / 100 >= 8.95, design)
  }
})
test('A color somebody picks always stays readable', () => { assert.equal(readable('#161a22'), '#161a22'); for (const c of ['#ffffff', '#ffcc00', '#00ff00']) assert.notEqual(readable(c), c); assert.match(readable('#ffffff'), /^#[0-9a-f]{6}$/) })
test('Every design, color and font has a word', () => { for (const [k, D] of Object.entries(DESIGNS)) { assert.ok(en.look.designs[k]); for (const c of Object.keys(D.colors)) assert.ok(en.look.colors[c], c) } for (const f of Object.keys(FONTS)) { assert.ok(en.look.fonts[f]); for (const D of Object.values(DESIGNS)) for (const L of Object.values(facesOf(D, f))) for (const n of L) assert.ok(fonts[n], n) } })
