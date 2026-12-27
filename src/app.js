import { blank, clean } from './core.mjs'
import { openStore } from './store.mjs'
import { setPages, PAPER } from './layout.mjs'
import { DESIGNS } from './designs.mjs'
import { openFont } from './sfnt.mjs'
import { toPdf } from './pdf.mjs'
import { svg, paint, esc, family } from './draw.js'
import { makeSheet } from './sheet.js'

const root = document.documentElement, $ = s => document.querySelector(s), KEY = 'alithm.resume', small = matchMedia('(max-width:999px)'), calm = root.classList.contains('calm')
const wait = ms => new Promise(r => setTimeout(r, ms)), clamp = (v, a, b) => Math.min(b, Math.max(a, v)), ease = t => t < .5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2, mix = (a, b, t) => a + (b - a) * t

/* What is written, kept on this device */
const here = /^en-(US|CA|PH)|^es-(MX|CO|CL)/.test(navigator.language) ? 'letter' : 'a4'
const blankDoc = () => ({ resume: blank(), look: { design: 'bold', paper: here, colors: { classic: 'ink', bold: 'blue' } } })
const cleanDoc = d => { const b = blankDoc().look, l = d.look ?? {}, c = l.colors ?? {}; return { resume: clean(d.resume), look: { design: DESIGNS[l.design] ? l.design : b.design, paper: PAPER[l.paper] ? l.paper : b.paper, colors: Object.fromEntries(Object.keys(DESIGNS).map(k => [k, DESIGNS[k].colors[c[k]] ? c[k] : b.colors[k]])) } } }
let storage = null; try { storage = localStorage; storage.getItem(KEY) } catch { storage = { getItem() { throw Error('off') }, setItem() { throw Error('off') }, removeItem() {} } }
const store = openStore({ storage, key: KEY, clean: cleanDoc, blankDoc })
let doc = store.doc
addEventListener('storage', e => store.heard(e))

/* Fonts: one file each for the screen, the lines and the PDF */
const fonts = {}, coming = {}
const getFont = n => coming[n] ??= fetch(`fonts/${n}.ttf`).then(async r => { if (r.status === 404) return void (fonts[n] = null); if (!r.ok) throw Error(n); const b = new Uint8Array(await r.arrayBuffer()), face = new FontFace(family(n), b); await face.load(); document.fonts.add(face); fonts[n] = openFont(b, n) }).catch(() => { delete coming[n]; throw Error('font ' + n) })
const first = d => [...new Set(Object.values(DESIGNS[d].faces).map(f => f[0]))]

/* The pages */
const filled = o => Object.values(o).some(v => Array.isArray(v) ? v.some(x => x.trim()) : v.trim())
// While there is no job or school yet, pale bars show what goes where. They are not in the download.
const G = { headline: 'What you do', summary: 'Two or three lines about what you do well and what you want to do next, in your own words, short enough to read in a few seconds', skills: ['Something', 'Another thing', 'A language', 'A program', 'One more'], job: (a, b) => ({ role: a, company: b, location: '', start: '2020', end: '2024', bullets: ['One thing you did there that somebody noticed or counted', 'Another one, with a number when you have it', 'A third if it says something new'] }), school: { degree: 'What you studied', school: 'Where', location: '', start: '2016', end: '2020', bullets: [] } }
const contacts = ['email', 'phone', 'location']
function lay(d, ghosts = true) {
  const r = structuredClone(d.resume), look = { ...d.look, color: d.look.colors[d.look.design] }, pale = ghosts && !r.work.some(filled) && !r.education.some(filled), made = new Set
  if (pale) {
    if (!r.name.trim()) { r.name = 'Your name'; made.add('name') } if (!r.headline.trim()) { r.headline = G.headline; made.add('headline') }
    for (const k of contacts) if (!r[k].trim()) { r[k] = k === 'email' ? 'Email address' : k === 'phone' ? 'Phone number' : 'Where you live'; made.add(k) }
    if (!r.summary.trim()) { r.summary = G.summary; made.add('summary') } r.work = [G.job('What you did', 'Where you did it'), G.job('The job before', 'The place')]; made.add('work'); r.education = [G.school]; made.add('education'); if (!r.skills.some(s => s.trim())) { r.skills = G.skills; made.add('skills') }
  }
  const p = setPages(r, look, DESIGNS, fonts)
  if (pale) for (const L of p.pages) for (const t of L) if (t.field && made.has(t.field.split('.')[0])) t.field = '~' + t.field + (t.field === 'name' || p.tree[t.id].tag === 'H2' ? '!' : '')
  if (pale) p.pages.length = 1
  return p
}
let shown = null, at = '', timer = 0
const ready = d => first(d.look.design).every(n => fonts[n])
function show() {
  if (!ready(doc)) return void Promise.all(first(doc.look.design).map(getFont)).then(show, () => toast('The letters for this design did not load. Check your connection.', 'Try again', show))
  const p = lay(doc); shown = p; if (p.want.length) Promise.allSettled(p.want.map(getFont)).then(r => r.some(x => x.status === 'fulfilled') && show())
  const box = $('#pages'); box.style.setProperty('--ratio', p.w / p.h); while (box.children.length > p.pages.length) box.lastChild.remove(); while (box.children.length < p.pages.length) box.insertAdjacentHTML('beforeend', '<div class="page"></div>')
  p.pages.forEach((_, i) => { const s = svg(p, i, { at }); if (box.children[i].was !== s) { box.children[i].innerHTML = s; box.children[i].was = s } }); clearTimeout(timer); timer = setTimeout(thumbs, 260); if (!root.classList.contains('has')) float.face()
  const lost = [...new Set(p.lost)].filter(c => c.trim()); if (lost.length && lost.join('') !== show.lost) { show.lost = lost.join(''); toast(`This app can't print ${lost.length > 4 ? 'these letters' : lost.length > 1 ? 'the letters' : 'the letter'} yet: ${lost.slice(0, 6).join(' ')}${lost.length > 6 ? ' and more' : ''}. They would be missing in the PDF.`) }
}
function thumbs() {
  for (const d of Object.keys(DESIGNS)) { const t = $(`#tools [data-design=${d}] .thumb`); if (!t) continue; if (first(d).every(n => fonts[n])) t.innerHTML = svg(lay({ ...doc, look: { ...doc.look, design: d } }), 0, { plain: true }); else Promise.all(first(d).map(getFont)).then(thumbs, () => {}) }
  if (shown) $('#mini').innerHTML = `<i class="thumb">${svg(shown, 0, { plain: true })}</i>`
}
function tools() {
  const l = doc.look; $('#tools').innerHTML = Object.entries(DESIGNS).map(([k, d]) => `<button type="button" class="look" data-design="${k}" aria-pressed="${k === l.design}"><i class="thumb"></i><b>${d.name}</b></button>`).join('') + '<hr>' + Object.entries(DESIGNS[l.design].colors).map(([k, c]) => `<button type="button" class="dot" data-color="${k}" aria-label="Color ${k}" aria-pressed="${k === l.colors[l.design]}" style="--c:${c}"><i></i></button>`).join('') + '<hr>' + [['letter', 'Letter'], ['a4', 'A4']].map(([k, t]) => `<button type="button" class="paper" data-paper="${k}" aria-pressed="${k === l.paper}">${t}</button>`).join('')
}

/* The writing side */
const get = f => f.split('.').reduce((o, k) => o?.[k], doc.resume)
const well = (f, label, o = {}) => `<label class="well${o.all ? ' all' : o.wide ? ' wide' : ''}"><span>${label}</span>${o.rows ? `<textarea dir="auto" data-f="${f}" rows="${o.rows}" spellcheck="true"${o.lines ? ' data-lines' : ''}${o.commas ? ' data-commas' : ''}>${esc(o.lines ? get(f).join('\n') : o.commas ? get(f).join(',') : get(f))}</textarea>` : `<input dir="auto" data-f="${f}" value="${esc(get(f))}"${o.as ?? ''}>`}</label>`
const LISTS = {
  work: { h: 'Work', add: 'Add a job', none: { role: '', company: '', location: '', start: '', end: '', bullets: [] }, title: j => [j.role, j.company], form: p => well(p + '.role', 'What you did there', { as: ' autocomplete="off" autocapitalize="words"' }) + well(p + '.company', 'Company') + well(p + '.start', 'From', { as: ' placeholder="Mar 2023"' }) + well(p + '.end', 'To', { as: ' placeholder="Present"' }) + well(p + '.location', 'Place', { all: 1 }) + well(p + '.bullets', 'What came of it, one per line', { rows: 4, lines: 1, all: 1 }) },
  education: { h: 'Education', add: 'Add a school', none: { degree: '', school: '', location: '', start: '', end: '', bullets: [] }, title: j => [j.degree, j.school], form: p => well(p + '.degree', 'What you studied') + well(p + '.school', 'School') + well(p + '.start', 'From') + well(p + '.end', 'To') + well(p + '.location', 'Place', { all: 1 }) + well(p + '.bullets', 'Worth adding, one per line', { rows: 2, lines: 1, all: 1 }) },
  projects: { h: 'Projects', add: 'Add a project', none: { name: '', link: '', description: '', bullets: [] }, title: j => [j.name, ''], form: p => well(p + '.name', 'Project') + well(p + '.link', 'Link', { as: ' type="url" inputmode="url"' }) + well(p + '.description', 'What it is', { rows: 2, all: 1 }) + well(p + '.bullets', 'What came of it, one per line', { rows: 2, lines: 1, all: 1 }) },
  custom: { h: 'Your own section', add: 'Add a section of your own', none: { title: '', items: [] }, title: j => [j.title, ''], form: p => well(p + '.title', 'Heading, like Languages or Volunteering', { all: 1 }) + well(p + '.items', 'One per line', { rows: 3, lines: 1, all: 1 }) },
}
const open = {}
const cap = (k, i) => { const j = doc.resume[k][i], [a, b] = LISTS[k].title(j).map(s => s.trim()); return `<strong>${esc(a || b || 'New')}</strong><small>${esc(a && b ? b : '')}</small>` }
const listed = k => { const L = doc.resume[k], S = LISTS[k]; return L.map((_, i) => `<details data-k="${k}" data-i="${i}"${open[k] === i ? ' open' : ''}><summary>${cap(k, i)}</summary><div class="f">${S.form(`${k}.${i}`)}</div><div class="row"><button type="button" data-move="-1"${i ? '' : ' disabled'}>Move up</button><button type="button" data-move="1"${i < L.length - 1 ? '' : ' disabled'}>Move down</button><button type="button" class="last" data-remove>Remove</button></div></details>`).join('') }
function form() {
  const f = document.activeElement?.dataset?.f, sel = f && [document.activeElement.selectionStart, document.activeElement.selectionEnd], top = $('#write').scrollTop, more = ['projects', 'custom']
  $('#form').innerHTML = `<section><h2>You</h2><div class="f">${well('name', 'Name', { all: 1, as: ' autocomplete="name" autocapitalize="words" spellcheck="false"' })}${well('headline', 'What you do, in a few words', { all: 1 })}${well('email', 'Email', { wide: 1, as: ' type="email" autocomplete="email" autocapitalize="off" spellcheck="false"' })}${well('phone', 'Phone', { as: ' type="tel" autocomplete="tel"' })}${well('location', 'City', { as: ' autocomplete="address-level2"' })}${well('website', 'Website or profile', { wide: 1, as: ' inputmode="url" autocapitalize="off" autocomplete="url" spellcheck="false"' })}</div></section>
<section><h2>Summary</h2>${well('summary', 'Two or three lines, or leave it out', { rows: 3 })}</section>
${['work', 'education'].map(k => `<section><h2>${LISTS[k].h}</h2>${listed(k)}<button type="button" class="add" data-add="${k}">${LISTS[k].add}</button></section>`).join('')}
<section><h2>Skills</h2>${well('skills', 'With a comma in between', { rows: 2, commas: 1 })}</section>
${more.filter(k => doc.resume[k].length).map(k => `<section><h2>${k === 'custom' ? 'Your own sections' : LISTS[k].h}</h2>${listed(k)}<button type="button" class="add" data-add="${k}">${LISTS[k].add}</button></section>`).join('')}
<section class="tail">${more.some(k => !doc.resume[k].length) ? `<div class="adds" style="margin-bottom:30px">${more.filter(k => !doc.resume[k].length).map(k => `<button type="button" class="add" data-add="${k}">${LISTS[k].add}</button>`).join('')}</div>` : ''}<h2>Keep it safe</h2><p>Your resume is saved in this browser and nowhere else. A backup file brings it to another device, or back if the browser is cleared.</p><div class="adds"><button type="button" class="add" data-do="backup">Save a backup file</button><button type="button" class="add" data-do="open">Open a backup or an old resume</button><button type="button" class="add" data-do="clear">Start over</button></div></section>`
  for (const t of document.querySelectorAll('#form textarea')) grow(t); $('#write').scrollTop = top
  if (f) { const el = $(`#form [data-f="${f}"]`); if (el) { el.focus({ preventScroll: true }); try { el.setSelectionRange(Math.min(sel[0], el.value.length), Math.min(sel[1], el.value.length)) } catch { /* an email field has no caret to set */ } } }
}
const grow = CSS.supports('field-sizing', 'content') ? () => {} : t => { t.style.height = 0; t.style.height = t.scrollHeight + 'px' }
function status() { $('#saved').innerHTML = store.state === 'saved' ? filled(doc.resume.work[0] ?? {}) || doc.resume.name.trim() ? 'Saved<span> on this device</span>' : '' : 'Not saved'; $('[data-do=undo]').disabled = !store.canUndo; $('[data-do=redo]').disabled = !store.canRedo
  const a = $('#alarm'); a.hidden = store.state === 'saved'; if (!a.hidden) a.innerHTML = `${store.state === 'full' ? 'This browser has no room left, so your last changes are not saved.' : 'This browser does not let the app save anything. That happens in private windows.'} Keep this page open and save a backup file.<br><button type="button" data-do="backup">Save a backup file</button>` }
function put(next, label) { doc = next; store.change(doc, label) }
function edit(f, v) { const next = structuredClone(doc), k = f.split('.'), last = k.pop(); k.reduce((o, x) => o[x], next.resume)[last] = v; put(next, f) }
store.subscribe(why => { if (why === 'state') return status(); if (why !== 'change') { doc = store.doc; form(); tools(); if (!openFile.busy || root.classList.contains('has')) { root.classList.toggle('new', false); root.classList.toggle('has', true) } } status(); show(); if (why === 'other-tab') toast('Changed in your other tab, and here too.') })

const F = $('#form')
F.addEventListener('input', e => { const t = e.target, f = t.dataset.f; if (!f) return; grow(t); edit(f, 'lines' in t.dataset ? t.value.split('\n') : 'commas' in t.dataset ? t.value.replace(/\n+/g, ', ').split(',') : t.value); const d = t.closest('details'); if (d) d.querySelector('summary').innerHTML = cap(d.dataset.k, +d.dataset.i) })
const line = t => 'lines' in t.dataset ? `${t.dataset.f}.${t.value.slice(0, t.selectionStart).split('\n').length - 1}` : t.dataset.f
const light = () => { const t = document.activeElement, f = t?.dataset?.f && t.closest('#form') ? line(t) : ''; if (f === at) return; at = f; for (const g of document.querySelectorAll('#pages g')) g.classList.toggle('at', !!f && [...g.querySelectorAll('text')].some(x => x.dataset.f === f)) }
document.addEventListener('selectionchange', light); F.addEventListener('focusin', light); F.addEventListener('focusout', () => setTimeout(light))
F.addEventListener('toggle', e => { const d = e.target; if (d.tagName !== 'DETAILS') return; const k = d.dataset.k, i = +d.dataset.i; if (d.open) { open[k] = i; for (const x of F.querySelectorAll(`details[data-k=${k}][open]`)) if (x !== d) x.open = false; d.querySelectorAll('textarea').forEach(grow) } else if (open[k] === i) delete open[k] }, true)
F.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const next = structuredClone(doc)
  if (b.dataset.add) { const k = b.dataset.add; next.resume[k].push(structuredClone(LISTS[k].none)); open[k] = next.resume[k].length - 1; put(next, ''); form(); const d = F.querySelector(`details[data-k=${k}][data-i="${open[k]}"]`); d.querySelector('input').focus({ preventScroll: true }); d.scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' }) }
  const d = b.closest('details'); if (!d) return; const k = d.dataset.k, i = +d.dataset.i, L = next.resume[k]
  if (b.dataset.move) { const j = i + +b.dataset.move;[L[i], L[j]] = [L[j], L[i]]; open[k] = j; put(next, ''); form() }
  if ('remove' in b.dataset) { L.splice(i, 1); delete open[k]; put(next, ''); form(); toast('Removed.', 'Undo', () => store.undo()) }
})
// A line on the page leads to its field.
$('#pages').addEventListener('click', e => {
  let f = (e.target.closest('text')?.dataset.f || e.target.closest('g')?.dataset.go || '').replace(/[~!]/g, ''); if (!f) return; let [k, i] = f.split('.'), n = null
  if (LISTS[k] && !doc.resume[k].length) return view('write'), F.querySelector(`[data-add=${k}]`).click()
  if (LISTS[k]) { i = +(i ?? 0); open[k] = i; const m = f.match(/^(.+\.(?:bullets|items))\.(\d+)$/); if (m) { f = m[1]; n = +m[2] } else if (f === k) f = F.querySelector(`details[data-k=${k}] [data-f]`).dataset.f; const d = F.querySelector(`details[data-k=${k}][data-i="${i}"]`); if (d) d.open = true }
  view('write'); const t = F.querySelector(`[data-f="${f}"]`); if (!t) return; t.focus({ preventScroll: true }); if (n !== null) { const L = t.value.split('\n'), a = L.slice(0, n).join('\n').length + (n ? 1 : 0); t.setSelectionRange(a, a + L[n].length) } t.scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' }); light()
})

/* The sheet in 3D */
let sheet = null; const canvas = $('#sheet'), pic = document.createElement('canvas')
const pose = (o = {}) => Object.assign(sheet.S, { turn: [0, 0, 0], zoom: 1, wave: 0, bend: 0, roll: 1e5, lit: 1, alpha: 1 }, o)
function take(p, w) { const s = Math.min(2200, w * Math.min(devicePixelRatio || 1, 2) * 1.35) / p.w; pic.width = Math.round(p.w * s); pic.height = Math.round(p.h * s); paint(pic.getContext('2d'), p, 0, s); sheet.face(pic) }
const run = (ms, f) => new Promise(done => { const t0 = performance.now(); const go = t => { const k = clamp((t - t0) / ms, 0, 1); f(k); sheet.draw(); k < 1 ? requestAnimationFrame(go) : done() }; requestAnimationFrame(go) })
const float = { on: false, x: 0, y: 0, px: 0, py: 0, came: 0,
  home() { const w = innerWidth, h = innerHeight, tall = w < 1000 && h > 480, r = shown ? shown.w / shown.h : .77; if (tall) { const room = $('#start').getBoundingClientRect().top - 66, H = clamp(room * .92, 120, 560); return { H, mid: [w * .5, 58 + room * .48], floor: 58 + room * .97, turn: [.16, -.42, .05] } } const H = Math.min(h * .80, w * .43 / r); return { H, mid: [w * .735, h * .455], floor: h * .885, turn: [.10, -.52, .045] } },
  face() { if (!sheet || !shown) return; const { H } = this.home(); take(shown, H * shown.w / shown.h); if (!this.on) { this.on = true; this.t0 = performance.now(); canvas.classList.add('on'); requestAnimationFrame(t => this.tick(t)) } else if (calm) this.tick(0) },
  tick(t) { if (!this.on) return; const a = calm ? 1 : clamp((t - this.t0) / 1300, 0, 1), k = 1 - (1 - a) ** 4, q = this.home(), s = calm ? 0 : t / 1000; if (!calm) this.x += (this.px - this.x) * .06, this.y += (this.py - this.y) * .06
    pose({ size: [q.H * shown.w / shown.h, q.H], mid: [q.mid[0] + (1 - k) * 120, q.mid[1] + Math.sin(s * .8) * 6 + (1 - k) * 160], turn: [q.turn[0] + this.y * .10 + (1 - k) * .7, q.turn[1] + this.x * .22 + Math.sin(s * .5) * .035 - (1 - k) * .6, q.turn[2] + Math.sin(s * .37) * .012], wave: 1, bend: .55, time: s * 1.1, alpha: Math.min(1, a * 3) }); sheet.draw(); $('#glow').style.transform = `translate(${sheet.S.mid[0]}px,${q.floor}px) scale(${q.H * .0095 * k},${q.H * .0016 * k})`; $('#sky i').style.transform = `translate(${-this.x * 9}px,${-this.y * 6}px)`; if (!calm) requestAnimationFrame(t => this.tick(t)) },
}
addEventListener('pointermove', e => { float.px = e.clientX / innerWidth * 2 - 1; float.py = e.clientY / innerHeight * 2 - 1 }, { passive: true })
const rectOf = el => { const r = el.getBoundingClientRect(); return { size: [r.width, r.height], mid: [r.left + r.width / 2, r.top + r.height / 2] } }
const startable = () => root.classList.contains('new')
async function start(filled) {
  root.classList.add('go'); const from = sheet && !sheet.lost && float.on ? structuredClone(sheet.S) : null; float.on = false; root.classList.replace('new', 'has'); form(); show()
  if (from) {
    const to = rectOf(small.matches ? $('#mini') : $('#pages').firstElementChild); if (small.matches) to.size = [27, 35]; $('#desk').classList.add('fly')
    await run(small.matches ? 800 : 1150, k => { const e = ease(k), up = Math.sin(k * Math.PI); pose({ size: [0, 1].map(i => mix(from.size[i], to.size[i], e)), mid: [mix(from.mid[0], to.mid[0], e), mix(from.mid[1], to.mid[1], e) - up * 30], turn: from.turn.map((v, i) => mix(v, 0, e) + (i === 1 ? up * .25 : 0)), wave: mix(1, 0, e), bend: mix(.55, 0, e) + up * .5, time: from.time + k, lit: 1 - ease(clamp(k * 2 - 1, 0, 1)), alpha: small.matches ? clamp((1 - k) * 8, 0, 1) : 1 }) })
    $('#desk').classList.remove('fly'); await wait(40); canvas.classList.remove('on')
  }
  if (!small.matches && !filled) F.querySelector('[data-f=headline]').focus({ preventScroll: true }); await wait(500); root.classList.remove('go')
}
async function peel(change) {
  const el = $('#pages').firstElementChild, on = sheet && !sheet.lost && shown && el && !peel.busy && (!small.matches || root.classList.contains('view-page')); if (!on) return change()
  peel.busy = true; try {
    const r = rectOf(el), w = r.size[0], h = r.size[1]; take(shown, w); pose({ ...r, dir: [.86, .51], rad: w * .11, roll: 1e5, lit: 0 }); sheet.draw(); canvas.classList.add('on'); await change(); const D = (w * .86 + h * .51) / 2
    await run(760, k => { const e = ease(k); pose({ ...r, dir: [.86, .51], rad: w * mix(.07, .16, e), roll: mix(D, -D - w * .55, e), lit: Math.min(1, k * 5), alpha: clamp((1 - k) * 5, 0, 1), mid: [r.mid[0] - e * e * w * .25, r.mid[1] - e * e * h * .1] }) })
  } finally { canvas.classList.remove('on'); peel.busy = false }
}

/* Buttons */
function view(v) { root.classList.remove('view-write', 'view-page'); root.classList.add('view-' + v); try { sessionStorage.view = v } catch { /* off */ } for (const b of document.querySelectorAll('[data-view]')) b.setAttribute('aria-pressed', b.dataset.view === v) }
$('#tools').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const { design, color, paper } = b.dataset, next = structuredClone(doc), l = next.look; if (design) { if (design === l.design) return; l.design = design } if (color) l.colors[l.design] = color; if (paper) l.paper = paper
  const go = async () => { if (design) await Promise.all(first(design).map(getFont)); put(next, color ? 'color' : ''); tools(); show(); thumbs() }; (design ? peel(go) : go()).catch?.(() => toast('That design did not load. Check your connection and try again.'))
})
const giving = (bytes, type, name) => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([bytes], { type })); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000) }
const called = end => { const n = doc.resume.name.normalize('NFC').trim().replace(/[\\/:*?"<>|\p{Cc}]+/gu, ' ').trim().replace(/\s+/g, '-').slice(0, 60); return (n ? n + '-' : '') + end }
// Instagram, TikTok and the like open links in a browser of their own that can't save files.
const app = /Instagram/.test(navigator.userAgent) ? 'Instagram' : /FBAN|FBAV/.test(navigator.userAgent) ? 'Facebook' : /TikTok|musical_ly|Bytedance/i.test(navigator.userAgent) ? 'TikTok' : ''
async function pdfBytes() { let p; for (let i = 0; i < 4; i++) { await Promise.all(first(doc.look.design).map(getFont)); p = lay(doc, false); if (!p.want.length) break; await Promise.allSettled(p.want.map(getFont)) } const n = doc.resume.name.trim(); return { lost: p.lost, bytes: await toPdf(p, fonts, { title: n ? `${n}, resume` : 'Resume', author: n, lang: p.rtl ? 'ar' : 'en' }) } }
const zip = async (b, way) => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(way)).arrayBuffer()), b64 = b => btoa(Array.from(b, c => String.fromCharCode(c)).join('')).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
const DO = {
  async pdf(b) {
    if (!filled({ ...doc.resume, work: [], education: [], projects: [], custom: [] }) && !doc.resume.work.some(filled)) return toast('Write your name first, then there is something to download.')
    b.disabled = true; try {
      const { bytes, lost } = await pdfBytes(), name = called('Resume.pdf'), file = new File([bytes], name, { type: 'application/pdf' })
      if (app) { if (navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file] }); return } catch (e) { if (e.name === 'AbortError') return } } return carry() }
      giving(bytes, 'application/pdf', name); toast(`${name}, ${Math.max(1, Math.round(bytes.length / 1024))} KB. It's in your downloads.${lost.length ? ` Left out: ${lost.slice(0, 4).join(' ')}` : ''}`)
    } catch (e) { console.error(e); toast('The PDF could not be made. Your writing is safe.', 'Try again', () => DO.pdf(b)) } finally { b.disabled = false }
  },
  undo() { store.undo() }, redo() { store.redo() },
  backup() { giving(store.backup(), 'application/json', called('resume-backup.json')) },
  open() { $('#file').click() },
  clear() { ask('Start over?', 'The page becomes empty. Undo brings this one back.', 'Start over', () => { for (const k in open) delete open[k]; store.replace({ ...blankDoc(), look: doc.look }, 'start over'); toast('Empty page.', 'Undo', () => store.undo()) }) },
}
async function carry() { const t = store.backup(); try { history.replaceState(null, '', '#r=' + b64(await zip(t, new CompressionStream('deflate-raw')))) } catch { /* then without */ } ask(`${app} can't save files`, 'Tap the three dots at the top and choose to open this page in your browser. Your resume comes along, and the download works there.', 'OK', () => {}) }
function ask(h, p, yes, f) { const d = $('#ask'); d.innerHTML = `<h2>${esc(h)}</h2><p>${esc(p)}</p><form method="dialog" class="adds"><button value="yes">${esc(yes)}</button>${yes === 'OK' ? '' : '<button class="add" value="no">Not now</button>'}</form>`; d.returnValue = ''; d.onclose = () => d.returnValue === 'yes' && f(); d.showModal() }
let toastTimer; function toast(text, act, f) { const t = $('#toast'); t.innerHTML = `<span>${esc(text)}</span>${act ? `<button type="button">${esc(act)}</button>` : ''}`; if (act) t.lastChild.onclick = () => { t.classList.remove('on'); f() }; t.classList.add('on'); clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('on'), act ? 9000 : 5500) }
document.addEventListener('click', e => { const b = e.target.closest('[data-do],[data-view]'); if (!b) return; if (b.dataset.view) { view(b.dataset.view); if (b.dataset.view === 'page') document.activeElement?.blur() } else DO[b.dataset.do](b) })
addEventListener('keydown', e => { if (!(e.ctrlKey || e.metaKey) || e.altKey || !root.classList.contains('has')) return; const k = e.key.toLowerCase(); if (k === 'z') { e.preventDefault(); e.shiftKey ? store.redo() : store.undo() } else if (k === 'y') { e.preventDefault(); store.redo() } else if (k === 's') { e.preventDefault(); toast(store.state === 'saved' ? 'Already saved. It saves itself while you type.' : 'This browser does not save. Take a backup file.') } })
const oldName = document.currentScript.dataset.old, TROUBLE = {
  locked: 'This PDF asks for a password. Save a copy without one, then open that.', picture: "This PDF is a picture, so there are no letters in it to read. The Word file or the first PDF works.",
  'old-word': 'This is an old Word file. Open it in Word, save it as .docx, then open that.', large: 'This file is too large. A resume can have up to 15 MB.', broken: 'This file is damaged and could not be read.', unknown: 'This kind of file does not work here. PDF, Word (.docx) and plain text do.' }
async function openFile(f) {
  if (!f || openFile.busy) return; openFile.busy = true
  try {
    const bytes = f.size > 15 * 1024 * 1024 ? null : new Uint8Array(await f.arrayBuffer()); if (!bytes) return toast(TROUBLE.large); const fresh = !root.classList.contains('has'), head = new TextDecoder().decode(bytes.subarray(0, 40)).trim()
    if (head[0] === '{' && !head.startsWith('{\\rtf')) { if (f.size > 1e6) throw Error('This is not a backup from this app'); const fly = fresh && startable(); store.openBackup(new TextDecoder().decode(bytes)); leftOver([]); if (fly) { await wait(calm ? 200 : 700); await start(true) } else if (!fresh) toast('Backup opened.', 'Undo', () => store.undo()); return }
    const slow = setTimeout(() => toast('Reading your resume.'), 250); let x; try { const { oldResume } = await import(new URL(oldName, document.baseURI).href); x = await oldResume(bytes, f.name) } finally { clearTimeout(slow) }
    if (x.trouble) return toast(TROUBLE[x.trouble]); if (!filled({ ...x.resume, work: [], education: [], projects: [], custom: [] }) && !x.resume.work.length && !x.left.length) return toast('There was no text in this file.')
    for (const k in open) delete open[k]; const fly = fresh && startable(); store.replace({ resume: x.resume, look: doc.look }, 'old resume'); leftOver(x.left); if (fly) { await wait(calm ? 200 : 700); await start(true) }
    toast(x.left.length ? 'Your resume is in. A few lines found no place, they are at the top.' : 'Your resume is in. Read it over once.', fresh ? '' : 'Undo', () => { leftOver([]); store.undo() })
  } catch (x) { toast(/import|fetch|load/i.test(x.message) ? 'The part that reads files did not load. Check your connection and try again.' : x.message + '.') } finally { openFile.busy = false }
}
$('#file').addEventListener('change', e => { const f = e.target.files[0]; e.target.value = ''; openFile(f) })
// Drop a file anywhere.
let over; const files = e => [...e.dataTransfer?.types ?? []].includes('Files')
addEventListener('dragover', e => { if (!files(e)) return; e.preventDefault(); $('#drop').classList.add('on'); clearTimeout(over); over = setTimeout(() => $('#drop').classList.remove('on'), 160) })
addEventListener('drop', e => { if (!files(e)) return; e.preventDefault(); clearTimeout(over); $('#drop').classList.remove('on'); openFile(e.dataTransfer.files[0]) })
// Lines of the old resume that fit nowhere are shown until somebody decides. Nothing disappears quietly.
let left = []; try { left = JSON.parse(sessionStorage.left ?? '[]') } catch { /* off */ }
function leftOver(L = left) { left = L; try { sessionStorage.left = JSON.stringify(L) } catch { /* off */ } const b = $('#left'); b.hidden = !L.length; b.innerHTML = L.length ? `<b>${L.length === 1 ? 'This line' : `These ${L.length} lines`} from your old resume found no place</b><ul>${L.map(t => `<li dir="auto">${esc(t)}</li>`).join('')}</ul><div class="adds"><button type="button" data-left="keep">Keep in a section</button><button type="button" class="add" data-left="drop">Leave out</button></div>` : '' }
$('#left').addEventListener('click', e => { const b = e.target.closest('[data-left]'); if (!b) return; const was = left; if (b.dataset.left === 'keep') { const next = structuredClone(doc); next.resume.custom.push({ title: 'More', items: was.slice(0, 100) }); open.custom = next.resume.custom.length - 1; put(next, ''); form() } leftOver([]); toast(b.dataset.left === 'keep' ? 'They are in a section called More, at the end.' : 'Left out.', 'Undo', () => { if (b.dataset.left === 'keep') store.undo(); leftOver(was) }) })
const N = $('#start input'); N.addEventListener('input', () => { const next = structuredClone(doc); next.resume.name = N.value; put(next, 'name') })
$('#start').addEventListener('submit', e => { e.preventDefault(); if (!N.value.trim()) return N.focus(); start() })
// On a phone the keyboard takes half the screen, so the bar steps aside while you write.
const typing = () => root.classList.toggle('typing', small.matches && !!document.activeElement?.matches?.('#form input,#form textarea')); document.addEventListener('focusin', typing); document.addEventListener('focusout', () => setTimeout(typing, 80))

async function arrive() { const m = location.hash.match(/^#r=([\w-]+)$/); if (!m) return; history.replaceState(null, '', location.pathname + location.search); try { const t = new TextDecoder().decode(await zip(Uint8Array.from(atob(m[1].replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)), new DecompressionStream('deflate-raw'))); if (JSON.stringify(cleanDoc(JSON.parse(t).doc)) !== JSON.stringify(doc)) store.openBackup(t); toast('Your resume came along. Download it here.') } catch { toast('The resume in this link could not be read.'); if (!doc.resume.name) root.classList.replace('has', 'new') } }
// Starting the 3D holds everything up for a moment, so the first frame goes first.
requestAnimationFrame(() => setTimeout(() => { sheet = makeSheet(canvas); if (root.classList.contains('new')) float.face() }, root.classList.contains('new') ? 0 : 400))
leftOver(); tools(); form(); status(); view(root.classList.contains('view-page') ? 'page' : 'write'); show(); arrive()
let sized; addEventListener('resize', () => { clearTimeout(sized); sized = setTimeout(() => float.on && float.face(), 120) })
window.app = { store, lay, pdfBytes, fonts, get doc() { return doc }, get shown() { return shown } }
