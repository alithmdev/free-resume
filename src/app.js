import { blank, clean } from './core.mjs'
import { cleanShelf, versions, openVersion, newVersion, dropVersion, jobs, moveJob, setDay, changedSince, MOST } from './shelf.mjs'
import * as Board from './board.mjs'
import { blankLetter, cleanLetter, letterPage, draftLetter, written } from './letter.mjs'
import { openStore } from './store.mjs'
import W from 'words'
import { setPages, fitOne, readable, PAPER } from './layout.mjs'
import { DESIGNS, FONTS, facesOf } from './designs.mjs'
import { openFont } from './sfnt.mjs'
import { toPdf } from './pdf.mjs'
import { svg, paint, esc, family } from './draw.js'
import { makeSheet } from './sheet.js'

// Parts that are only sent when somebody needs them.
const PARTS = document.currentScript.dataset.parts.split(' '), part = n => import(new URL(PARTS.find(f => f.startsWith(n + '-')), TOP).href)
// Front pages lie one or two folders deeper. The address changes when the writing starts, so everything is fetched from the top folder.
const TOP = new URL(document.documentElement.dataset.top ?? './', location.href).href
const root = document.documentElement, $ = s => document.querySelector(s), KEY = 'alithm.resume', small = matchMedia('(max-width:999px)'), calm = root.classList.contains('calm')
const wait = ms => new Promise(r => setTimeout(r, ms)), clamp = (v, a, b) => Math.min(b, Math.max(a, v)), ease = t => t < .5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2, mix = (a, b, t) => a + (b - a) * t

/* What is written, kept on this device */
const here = /^en-(US|CA|PH)|^es-(MX|CO|CL)/.test(navigator.language) ? 'letter' : 'a4'
const blankDoc = () => ({ resume: blank(), letter: blankLetter(), look: { design: 'bold', paper: here, colors: Object.fromEntries(Object.entries(DESIGNS).map(([k, d]) => [k, Object.keys(d.colors)[0]])), font: '', size: 100, space: 100, one: false }, job: null, shelf: [] })
const HEX = /^#[0-9a-f]{6}$/, SIZE = [84, 124], SPACE = [58, 150], whole = (v, [a, b]) => Number.isFinite(v) ? Math.round(clamp(v, a, b)) : 100
const cleanOne = d => { const b = blankDoc().look, l = d.look ?? {}, c = l.colors ?? {}; return { resume: clean(d.resume), letter: cleanLetter(d.letter), look: { design: typeof l.design === 'string' && Object.hasOwn(DESIGNS, l.design) ? l.design : b.design, paper: typeof l.paper === 'string' && Object.hasOwn(PAPER, l.paper) ? l.paper : b.paper, colors: Object.fromEntries(Object.keys(DESIGNS).map(k => [k, typeof c[k] === 'string' && (Object.hasOwn(DESIGNS[k].colors, c[k]) || HEX.test(c[k])) ? c[k] : b.colors[k]])), font: typeof l.font === 'string' && Object.hasOwn(FONTS, l.font) ? l.font : '', size: whole(l.size, SIZE), space: whole(l.space, SPACE), one: l.one === true } } }
const cleanDoc = d => ({ ...cleanOne(d), ...cleanShelf(d, cleanOne) })
let storage = null; try { storage = localStorage; storage.getItem(KEY) } catch { storage = { getItem() { throw Error('off') }, setItem() { throw Error('off') }, removeItem() {} } }
const store = openStore({ storage, key: KEY, clean: cleanDoc, blankDoc })
let doc = store.doc
// Which of the two is on the desk: the resume or its cover letter.
let sheetOf = 'resume'; try { if (sessionStorage.sheet === 'letter' && document.documentElement.classList.contains('has')) sheetOf = 'letter' } catch { /* off */ }
const onLetter = () => sheetOf === 'letter'
addEventListener('storage', e => store.heard(e))

/* Fonts: one file each for the screen, the lines and the PDF */
const fonts = {}, coming = {}
const getFont = n => coming[n] ??= fetch(`${TOP}fonts/${n}.ttf`).then(async r => { if (r.status === 404) return void (fonts[n] = null); if (!r.ok) throw Error(n); const b = new Uint8Array(await r.arrayBuffer()), face = new FontFace(family(n), b); await face.load(); document.fonts.add(face); fonts[n] = openFont(b, n) }).catch(() => { delete coming[n]; throw Error('font ' + n) })
const first = (d, font = doc.look.font) => [...new Set(Object.values(facesOf(DESIGNS[d], font)).map(f => f[0]))]

/* The pages */
const filled = o => Object.values(o).some(v => Array.isArray(v) ? v.some(x => x.trim()) : v.trim())
// While there is no job or school yet, pale bars show what goes where. They are not in the download.
const G = W.ghost
const contacts = ['email', 'phone', 'location']
function lay(d, ghosts = true, letter = onLetter()) {
  const r = structuredClone(d.resume), look = { ...d.look, color: d.look.colors[d.look.design], names: W.heads }, pale = ghosts && (letter ? !written(d.letter) : !r.work.some(filled) && !r.education.some(filled)), made = new Set
  if (letter) { look.letter = letterPage(d.letter, W.letter, r.name); if (pale) { look.letter.body = W.letter.ghost; made.add('letter.body') } }
  if (pale) {
    if (!r.name.trim()) { r.name = G.name; made.add('name') } if (!r.headline.trim()) { r.headline = G.headline; made.add('headline') }
    for (const k of contacts) if (!r[k].trim()) { r[k] = G[k]; made.add(k) }
    if (!r.summary.trim()) { r.summary = G.summary; made.add('summary') } r.work = G.jobs.map(([role, company]) => ({ role, company, location: '', start: '2020', end: '2024', bullets: G.bullets })); made.add('work'); r.education = [{ degree: G.school[0], school: G.school[1], location: '', start: '2016', end: '2020', bullets: [] }]; made.add('education'); if (!r.skills.some(s => s.trim())) { r.skills = G.skills; made.add('skills') }
  }
  let over = 0; if (look.one) { const f = fitOne(r, look, DESIGNS, fonts); if (pale) f.over = 0; Object.assign(look, f); over = f.over }
  const p = Object.assign(setPages(r, look, DESIGNS, fonts), { size: look.size, space: look.space, over })
  if (pale) for (const L of p.pages) for (const t of L) if (t.field && (made.has(t.field.split('.')[0]) || made.has('letter.body') && t.field.startsWith('letter.body'))) t.field = '~' + t.field + (t.field === 'name' || p.tree[t.id].tag === 'H2' ? '!' : '')
  if (pale) p.pages.length = 1
  return p
}
let shown = null, at = '', timer = 0, wanted = ''
const ready = d => first(d.look.design).every(n => fonts[n])
function show() {
  if (!ready(doc)) return void Promise.all(first(doc.look.design).map(getFont)).then(show, () => toast(W.say.letters, W.say.again, show))
  const p = lay(doc); shown = p; if (p.want.length) Promise.allSettled(p.want.map(getFont)).then(r => r.some(x => x.status === 'fulfilled') && show())
  const box = $('#pages'); box.style.setProperty('--ratio', p.w / p.h); while (box.children.length > p.pages.length) box.lastChild.remove(); while (box.children.length < p.pages.length) box.insertAdjacentHTML('beforeend', '<div class="page"></div>')
  p.pages.forEach((_, i) => { const s = svg(p, i, { at, label: W.look.page(i + 1, p.pages.length) }); if (box.children[i].was !== s) { box.children[i].innerHTML = s; box.children[i].was = s } }); clearTimeout(timer); timer = setTimeout(thumbs, 260); pageCount(p); if (!root.classList.contains('has')) float.face()
  const lost = [...new Set(p.lost)].filter(c => c.trim()); if (lost.length && lost.join('') !== show.lost) { show.lost = lost.join(''); toast(W.say.lost(lost.length, lost.slice(0, 6).join(' '))) }
}
// More than one page: say so where it shows, with the way out next to it.
function pageCount(p) { const c = $('#count'), n = p.pages.length, small = p.size < 92; c.hidden = !(n > 1 || p.over); if (!c.hidden) c.innerHTML = p.over ? `<span>${esc(W.look.over(p.over))}</span>` : `<span>${esc(W.look.pages(n))}</span><button type="button" data-do="one">${esc(W.look.make)}</button>`; if (!$('#style').hidden) numbers(p) }
function thumbs() {
  for (const d of Object.keys(DESIGNS)) { const t = $(`#tools [data-design=${d}] .thumb`); if (!t) continue; if (first(d).every(n => fonts[n])) t.innerHTML = svg(lay({ ...doc, look: { ...doc.look, design: d } }), 0, { plain: true }); else Promise.all(first(d).map(getFont)).then(thumbs, () => {}) }
  if (shown) $('#mini').innerHTML = `<i class="thumb">${svg(shown, 0, { plain: true })}</i>`
}
const now = () => { const l = doc.look, c = l.colors[l.design]; return DESIGNS[l.design].colors[c] ?? readable(c) }
// Colors and fonts are put on here and not written into the page, so the page can forbid every inline style.
const dress = box => { for (const e of box.querySelectorAll('[data-tint]')) e.style.setProperty('--c', e.dataset.tint); for (const e of box.querySelectorAll('[data-face]')) e.style.fontFamily = e.dataset.face }
function tools() {
  const l = doc.look; $('#tools').innerHTML = Object.keys(DESIGNS).map(k => `<button type="button" class="look" data-design="${k}" title="${W.look.designs[k]}" aria-label="${W.look.designs[k]}" aria-pressed="${k === l.design}"><i class="thumb"></i></button>`).join('') + `<hr><button type="button" class="how" data-do="style" aria-expanded="${!$('#style').hidden}" aria-controls="style"><i data-tint="${now()}"></i><b>${W.look.style}</b></button>`; dress($('#tools'))
  if (!$('#style').hidden) panel()
}
// Font, color, letters and spacing by hand.
const slide = (k, [a, b]) => `<label class="slide"><span>${W.look[k]}</span><input type="range" data-slide="${k}" min="${a}" max="${b}" step="1"><output></output></label>`, picks = (h, L) => `<div class="pick" role="group" aria-label="${h}"><span>${h}</span><div>${L}</div></div>`
function panel() {
  const l = doc.look, D = DESIGNS[l.design], c = l.colors[l.design], own = !D.colors[c], f = document.activeElement?.closest?.('#style') && document.activeElement, back = f && ['slide', 'font', 'color', 'paper', 'do'].filter(k => k in f.dataset).map(k => `[data-${k}="${f.dataset[k]}"]`)[0]
  const slid = $('#style .pick>div')?.scrollLeft ?? 0; $('#style').innerHTML = picks(W.look.font, Object.entries(W.look.fonts).map(([k, t]) => `<button type="button" data-font="${k}" aria-pressed="${k === l.font}" data-face="${family(FONTS[k]?.bold[0] ?? facesOf(D).bold[0])}">${t}</button>`).join(''))
    + picks(W.look.color, Object.entries(D.colors).map(([k, v]) => `<button type="button" class="dot" data-color="${k}" aria-label="${W.look.colors[k]}" title="${W.look.colors[k]}" aria-pressed="${k === c}" data-tint="${v}"><i></i></button>`).join('') + `<label class="dot own${own ? ' on' : ''}" title="${W.look.own}" data-tint="${own ? now() : 'transparent'}"><input type="color" data-own aria-label="${W.look.own}" value="${now()}"><i></i></label>`)
    + slide('size', SIZE) + slide('space', SPACE)
    + `<label class="one"><input type="checkbox" data-one${l.one ? ' checked' : ''}><i></i><b>${W.look.one}</b></label><p id="fit" hidden></p>`; dress($('#style'))
    + `<div class="end"><div class="pick" role="group" aria-label="${W.look.paper}"><div>${['letter', 'a4'].map(k => `<button type="button" data-paper="${k}" aria-pressed="${k === l.paper}">${W.look[k]}</button>`).join('')}</div></div><button type="button" class="bare" data-do="plainLook">${W.look.reset}</button></div>`
  $('#style .pick>div').scrollLeft = slid; if (shown) numbers(shown); if (back) $('#style ' + back)?.focus()
}
function numbers(p) {
  for (const k of ['size', 'space']) { const t = $(`[data-slide=${k}]`); if (!t) return; if (document.activeElement !== t || doc.look.one) t.value = p[k]; t.nextElementSibling.textContent = p[k] + '%'; t.style.setProperty('--at', (t.value - t.min) / (t.max - t.min)) }
  const f = $('#fit'), text = p.over ? W.look.over(p.over) : doc.look.one && p.size < 92 ? W.look.small : ''; f.hidden = !text; f.textContent = text
}
function relook(f, label = 'look') { const next = structuredClone(doc); f(next.look); put(next, label) }
function openStyle(on) {
  const b = $('#style'); if (b.hidden === !on) return; b.hidden = !on; $('[data-do=style]').setAttribute('aria-expanded', on); if (!on) return; panel(); if ($('[data-do=style]').matches(':focus-visible')) b.querySelector('button').focus()
  Promise.allSettled(Object.values(FONTS).map(F => getFont(F.bold[0])))
}
$('#style').addEventListener('input', e => { const t = e.target; if (t.dataset.slide) { relook(l => { if (l.one) { l.size = shown.size; l.space = shown.space; l.one = false; $('[data-one]').checked = false } l[t.dataset.slide] = +t.value }, 'slide ' + t.dataset.slide); numbers(shown) } else if ('own' in t.dataset) { relook(l => l.colors[l.design] = t.value.toLowerCase(), 'color'); const d = t.parentElement; d.style.setProperty('--c', now()); d.classList.add('on'); for (const b of document.querySelectorAll('#style [data-color]')) b.setAttribute('aria-pressed', false); $('.how i').style.setProperty('--c', now()) } })
$('#style').addEventListener('change', e => { if ('one' in e.target.dataset) { relook(l => l.one = e.target.checked, ''); numbers(shown) } else if ('own' in e.target.dataset) { relook(l => l.colors[l.design] = readable(e.target.value.toLowerCase()), 'color'); tools() } })
$('#style').addEventListener('click', async e => {
  const { font, color, paper } = e.target.closest('button')?.dataset ?? {}; if (font !== undefined) { try { await Promise.all(first(doc.look.design, font).map(getFont)) } catch { return toast(W.say.letters) } relook(l => l.font = font, '') } else if (color) relook(l => l.colors[l.design] = color, 'color'); else if (paper) relook(l => l.paper = paper, ''); else return; tools(); thumbs()
})
document.addEventListener('pointerdown', e => { if (!e.target.closest('#style,.how')) openStyle(false) })
addEventListener('keydown', e => { if (e.key === 'Escape' && onBoard() && !$('#ask').open) leave(); else if (e.key === 'Escape' && !$('#ways').hidden) { openWays(false); $('#more').focus() } else if (e.key === 'Escape' && !$('#style').hidden) { openStyle(false); $('.how').focus() } })

/* The writing side */
const holder = d => f => f.startsWith('letter.') ? [d, f] : [d.resume, f]
const get = f => { const [o, p] = holder(doc)(f); return p.split('.').reduce((o, k) => o?.[k], o) }
const well = (f, label, o = {}) => `<label class="well${o.all ? ' all' : o.wide ? ' wide' : ''}"><span>${label}</span>${o.rows ? `<textarea dir="auto" data-f="${f}" rows="${o.rows}" spellcheck="true"${o.lines ? ' data-lines' : ''}${o.commas ? ' data-commas' : ''}>${esc(o.lines ? get(f).join('\n') : o.commas ? get(f).join(',') : get(f))}</textarea>` : `<input dir="auto" data-f="${f}" value="${esc(get(f))}"${o.as ?? ''}>`}</label>`
const T = W.form, dates = p => well(p + '.start', T.from, { as: ` placeholder="${T.fromLike}"` }) + well(p + '.end', T.to, { as: ` placeholder="${T.toLike}"` }) + well(p + '.location', T.place, { all: 1 }), many = (p, k, rows) => well(`${p}.${k}`, T[p.split('.')[0]][k], { rows, lines: 1, all: 1 })
const LISTS = {
  work: { none: { role: '', company: '', location: '', start: '', end: '', bullets: [] }, title: j => [j.role, j.company], form: p => well(p + '.role', T.work.role, { as: ' autocomplete="off" autocapitalize="words"' }) + well(p + '.company', T.work.company) + dates(p) + many(p, 'bullets', 4) },
  education: { none: { degree: '', school: '', location: '', start: '', end: '', bullets: [] }, title: j => [j.degree, j.school], form: p => well(p + '.degree', T.education.degree) + well(p + '.school', T.education.school) + dates(p) + many(p, 'bullets', 2) },
  projects: { none: { name: '', link: '', description: '', bullets: [] }, title: j => [j.name, ''], form: p => well(p + '.name', T.projects.name) + well(p + '.link', T.projects.link, { as: ' type="url" inputmode="url"' }) + well(p + '.description', T.projects.description, { rows: 2, all: 1 }) + many(p, 'bullets', 2) },
  custom: { none: { title: '', items: [] }, title: j => [j.title, ''], form: p => well(p + '.title', T.custom.title, { all: 1 }) + many(p, 'items', 3) },
}
const open = {}
const nothingYet = () => !doc.resume.work.some(filled) && !doc.resume.education.some(filled)
const cap = (k, i) => { const j = doc.resume[k][i], [a, b] = LISTS[k].title(j).map(s => s.trim()); return `<strong>${esc(a || b || T.fresh)}</strong><small>${esc(a && b ? b : '')}</small>` }
const listed = k => { const L = doc.resume[k], S = LISTS[k]; return L.map((_, i) => `<details data-k="${k}" data-i="${i}"${open[k] === i ? ' open' : ''}><summary>${cap(k, i)}</summary><div class="f">${S.form(`${k}.${i}`)}</div><div class="row"><button type="button" data-move="-1"${i ? '' : ' disabled'}>${T.up}</button><button type="button" data-move="1"${i < L.length - 1 ? '' : ' disabled'}>${T.down}</button><button type="button" class="last" data-remove>${T.remove}</button></div></details>`).join('') }
function form() {
  vers()
  const f = document.activeElement?.dataset?.f, sel = f && [document.activeElement.selectionStart, document.activeElement.selectionEnd], top = $('#write').scrollTop, more = ['projects', 'custom']
  const you = (h, say = '') => `<section><h2>${h}</h2>${say && `<p class="note">${say}</p>`}<div class="f">${well('name', T.name, { all: 1, as: ' autocomplete="name" autocapitalize="words" spellcheck="false"' })}${well('headline', T.headline, { all: 1 })}${well('email', T.email, { wide: 1, as: ' type="email" autocomplete="email" autocapitalize="off" spellcheck="false"' })}${well('phone', T.phone, { as: ' type="tel" autocomplete="tel"' })}${well('location', T.location, { as: ' autocomplete="address-level2"' })}${well('website', T.website, { wide: 1, as: ' inputmode="url" autocapitalize="off" autocomplete="url" spellcheck="false"' })}</div></section>`, safe = `<h2>${T.safe}</h2><p>${T.safeSay}</p><div class="adds"><button type="button" class="add" data-do="backup">${T.backup}</button><button type="button" class="add" data-do="open">${T.open}</button><button type="button" class="add" data-do="clear">${T.clear}</button></div><p class="links"><a href="${TOP}help/">${W.page.help}</a><a href="${TOP}privacy/">${W.page.privacy}</a></p></section>`, X = W.letter
  $('#form').innerHTML = onLetter() ? `<section><h2>${X.h}</h2>${written(doc.letter) || nothingYet() ? '' : `<div class="adds before"><button type="button" data-do="draftLetter">${X.draft}</button></div>`}<div class="f">${well('letter.body', X.body, { rows: 9, lines: 1, all: 1 })}${well('letter.to', X.to, { rows: 2, lines: 1, all: 1 })}${well('letter.hello', X.greet, { all: 1, as: ` placeholder="${esc(X.hello)}"` })}${well('letter.subject', X.subject, { all: 1 })}${well('letter.date', X.date, { wide: 1, as: ` placeholder="${esc(X.today(new Date))}"` })}${well('letter.bye', X.end, { wide: 1, as: ` placeholder="${esc(X.bye)}"` })}</div></section>
${you(X.head, X.same)}<section class="tail">${safe}` : `${you(T.you)}
<section><h2>${T.summary}</h2>${well('summary', T.summaryIn, { rows: 3 })}</section>
${['work', 'education'].map(k => `<section><h2>${T[k].h}</h2>${listed(k)}<button type="button" class="add" data-add="${k}">${T[k].add}</button></section>`).join('')}
<section><h2>${T.skills}</h2>${well('skills', T.skillsIn, { rows: 2, commas: 1 })}</section>
${more.filter(k => doc.resume[k].length).map(k => `<section><h2>${T[k].h}</h2>${listed(k)}<button type="button" class="add" data-add="${k}">${T[k].add}</button></section>`).join('')}
<section class="tail">${more.some(k => !doc.resume[k].length) ? `<div class="adds more">${more.filter(k => !doc.resume[k].length).map(k => `<button type="button" class="add" data-add="${k}">${T[k].add}</button>`).join('')}</div>` : ''}${safe}`
  for (const t of document.querySelectorAll('#form textarea')) grow(t); $('#write').scrollTop = top
  if (f) { const el = $(`#form [data-f="${f}"]`); if (el) { el.focus({ preventScroll: true }); try { el.setSelectionRange(Math.min(sel[0], el.value.length), Math.min(sel[1], el.value.length)) } catch { /* an email field has no caret to set */ } } }
}
const grow = CSS.supports('field-sizing', 'content') ? () => {} : t => { t.style.height = 0; t.style.height = t.scrollHeight + 'px' }
function status() { $('#saved').innerHTML = store.state === 'saved' ? filled(doc.resume.work[0] ?? {}) || doc.resume.name.trim() ? `${W.saved[0]}<span> ${W.saved[1]}</span>` : '' : W.notSaved; $('[data-do=undo]').disabled = !store.canUndo; $('[data-do=redo]').disabled = !store.canRedo
  const a = $('#alarm'); a.hidden = store.state === 'saved'; if (!a.hidden) a.innerHTML = `${store.state === 'full' ? W.full : W.off} ${W.keepOpen}<br><button type="button" data-do="backup">${T.backup}</button>` }
function put(next, label) { doc = next; store.change(doc, label) }
function edit(f, v) { const next = structuredClone(doc), [o, p] = holder(next)(f), k = p.split('.'), last = k.pop(); k.reduce((o, x) => o[x], o)[last] = v; put(next, f) }
store.subscribe(why => { if (why === 'state') return status(); if (why !== 'change') { const was = doc; doc = store.doc; const same = k => JSON.stringify(was[k]) === JSON.stringify(doc[k]); if (/undo|redo/.test(why) && same('job') && same('resume') !== same('letter')) sheet_(same('resume') ? 'letter' : 'resume')
   form(); tools(); board(); if (FRONT !== undefined && root.classList.contains('new')) { N.value = doc.resume.name } else if (!openFile.busy || root.classList.contains('has')) { root.classList.toggle('new', false); root.classList.toggle('has', true) } } status(); show(); if (why === 'other-tab') toast(W.say.otherTab) })

/* A version per job: its own copy, and which words of the ad it doesn't have */
let adding = false, draft = '', wordsTimer = 0, wordsRun = 0
const J = W.jobs, jobWell = (f, label, rows) => `<label class="well all"><span>${label}</span>${rows ? `<textarea dir="auto" data-j="${f}" rows="${rows}">${esc(doc.job[f])}</textarea>` : `<input dir="auto" data-j="${f}" value="${esc(doc.job[f])}" autocomplete="off">`}</label>`, named = v => v.n ? v.company.trim() || v.title.trim() || J.nameless(v.n) : J.main
function sheet_(kind) { sheetOf = kind; at = ''; try { sessionStorage.sheet = kind } catch { /* off */ } }
function turn(next) { for (const k in open) delete open[k]; adding = false; put(next, ''); form(); tools(); thumbs(); $('#write').scrollTop = 0 }
function vers() {
  const V = versions(doc), f = document.activeElement?.closest?.('#vers') && document.activeElement.dataset.j
  $('#vers').innerHTML = `<div class="which" role="group" aria-label="${W.letter.which}">${Object.entries(W.letter.kinds).map(([k, t]) => `<button type="button" data-sheet="${k}" aria-pressed="${k === sheetOf}">${t}</button>`).join('')}</div><div class="tabs" role="group" aria-label="${J.all}">${V.length > 1 ? V.map(v => `<button type="button" data-version="${v.n}" aria-pressed="${v.open}">${esc(named(v))}</button>`).join('') : ''}${adding ? '' : `<button type="button" class="add" data-do="forJob">${V.length > 1 ? J.another : J.first}</button>`}</div>${V.length > 1 ? `<button type="button" class="bare all" data-do="board">${W.board.open(V.length - 1)}</button>` : ''}`
    + (adding ? `<div class="card"><h2>${J.h}</h2><p>${J.say}</p><label class="well all"><span>${J.paste}</span><textarea dir="auto" data-draft rows="7">${esc(draft)}</textarea></label><div class="adds"><button type="button" data-do="makeVersion">${J.make}</button><button type="button" class="add" data-do="noJob">${W.say.notNow}</button></div></div>`
      : doc.job ? `<div class="card"><div class="f">${jobWell('title', J.title)}${jobWell('company', J.company)}</div>${Board.stand(doc.job, W)}${Board.kept(doc, W, changedSince(doc))}${onLetter() ? '' : '<div id="words" aria-live="polite"></div>'}<details><summary><strong>${J.ad}</strong></summary>${jobWell('ad', J.paste, 7)}</details><details><summary><strong>${W.board.notes}</strong></summary>${jobWell('note', W.board.note, 3)}${jobWell('link', W.board.link)}</details><button type="button" class="bare" data-do="dropVersion">${J.drop}</button></div>` : '')
  $('#vers [aria-pressed=true]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' }); if (f) $(`#vers [data-j=${f}]`)?.focus({ preventScroll: true }); words()
}
async function words() {
  const box = $('#words'); if (!box) return; const run = ++wordsRun; if (!doc.job.ad.trim()) return void (box.innerHTML = ''); let r; try { r = (await part('match')).compare(doc.job.ad, doc.resume) } catch { return void (box.innerHTML = `<p>${J.offline}</p>`) } if (run !== wordsRun || !box.isConnected) return
  box.innerHTML = !r.enough ? `<p>${J.little}</p>` : (r.missing.length ? `<h3>${J.missing}</h3><p>${J.tap}</p><div class="chips">${r.missing.map(x => `<button type="button" data-word="${esc(x.word)}">${esc(x.word)}${x.near ? `<small>${esc(J.near(x.near))}</small>` : ''}</button>`).join('')}</div>` : `<h3>${J.none}</h3>`) + (r.has.length ? `<p class="got"><b>${J.has}</b> ${esc(r.has.map(x => x.word).join(', '))}</p>` : '')
}
const soon = () => { clearTimeout(wordsTimer); if (doc.job) wordsTimer = setTimeout(words, 350) }
$('#vers').addEventListener('input', e => { const t = e.target; if ('draft' in t.dataset) return void (draft = t.value); const f = t.dataset.j; if (!f) return; if (!Object.hasOwn(doc.job ?? {}, f)) return; const next = structuredClone(doc); next.job[f] = t.value; put(next, 'job.' + f); if (f === 'ad') soon(); else $('#vers [aria-pressed=true]').textContent = named(versions(doc).find(v => v.open)) })
$('#vers').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const { version, word, sheet: kind } = b.dataset
  if (kind && kind !== sheetOf) { sheet_(kind); form(); show(); thumbs(); $(`#vers [data-sheet=${kind}]`).focus({ preventScroll: true }) }
  if (version) { if (+version !== (doc.job?.n ?? 0) || adding) turn(openVersion(doc, +version)); $(`#vers [data-version="${version}"]`)?.focus({ preventScroll: true }) }
  if (word) { const next = structuredClone(doc); next.resume.skills = [...next.resume.skills.map(s => s.trim()).filter(Boolean), word]; put(next, ''); form(); toast(J.added(word), W.say.undo, () => store.undo()) }
})

/* The board: all jobs side by side */
const onBoard = () => root.classList.contains('jobs'), BD = $('#board')
function board() {
  if (!onBoard()) return; const L = jobs(doc), f = BD.contains(document.activeElement) && document.activeElement, back = f && ['state', 'day', 'go', 'kept', 'do'].filter(k => k in f.dataset).map(k => `[data-${k}="${f.dataset[k]}"]`)[0], top = BD.scrollTop
  BD.innerHTML = Board.html(L, W, Board.today(), j => named(j), changedSince); BD.scrollTop = top; if (back) (BD.querySelector(back) ?? BD.querySelector('h1')).focus({ preventScroll: true })
  for (const x of L) { const box = BD.querySelector(`[data-job="${x.job.n}"] .thumb`), d = x.look.design, fs = Object.values(facesOf(DESIGNS[d], x.look.font)).map(f => f[0]), draw = () => { if (box.isConnected) box.innerHTML = svg(lay(x, true, false), 0, { plain: true }) }; fs.every(n => fonts[n]) ? draw() : Promise.all(fs.map(getFont)).then(draw, () => {}) }
}
function showBoard(on) { if (on === onBoard()) return; root.classList.toggle('jobs', on); BD.hidden = !on; $('#edit').inert = on; if (on) { openWays(false); openStyle(false); board(); BD.classList.add('in'); setTimeout(() => BD.classList.remove('in'), 900); BD.scrollTop = 0; BD.querySelector('h1').focus({ preventScroll: true }) } else { BD.innerHTML = ''; vers(); $('#vers .all')?.focus({ preventScroll: true }) } }
// The back button of the browser closes the board, and a reload stays on it.
const path = () => location.href.split(/[?#]/)[0]; let placed = path()
addEventListener('popstate', e => { if (path() !== placed) return location.reload(); showBoard(!!e.state?.jobs && jobs(doc).length > 0) })
const leave = () => { showBoard(false); if (history.state?.jobs) history.back() }
const go = (n, state) => { const was = jobs(doc).find(x => x.job.n === n); if (!was || was.job.state === state) return; put(moveJob(doc, n, state, Board.today()), ''); onBoard() ? board() : vers(); toast(W.board.moved(named(was.job), W.board.states[state], state !== 'saved' && !was.job.sent), W.say.undo, () => store.undo()) }
document.addEventListener('change', e => { const { state, day } = e.target.dataset; if (state) go(+state, e.target.value); else if (day) { put(setDay(doc, +day, e.target.value), 'day' + day); const s = e.target.closest('.job')?.querySelector('small'), x = s && jobs(doc).find(x => x.job.n === +day); if (x) { s.textContent = Board.line(x.job, W, Board.today()); s.classList.toggle('wait', Board.quiet(x.job, Board.today())) } } })
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-kept],[data-go]'); if (!b) return; if (b.dataset.go) { const n = +b.dataset.go; leave(); if (n !== doc.job?.n) turn(openVersion(doc, n)); return void $(`#vers [data-version="${n}"]`)?.focus({ preventScroll: true }) }
  const x = jobs(doc).find(x => x.job.n === +b.dataset.kept), letter = 'letter' in b.dataset, d = { ...x.job.sent, job: x.job }; try { const { bytes } = await pdfBytes(d, letter), name = called((letter ? W.file.letter : W.file).pdf, d); const got = await hand(bytes, 'application/pdf', name); if (got) toast(desk ? W.say.kept(got) : W.board.gave(name)) } catch (e) { console.error(e); toast(W.say.pdfFail) }
})
let held = 0; const col = e => held ? e.target.closest?.('.col') : null, mark = c => { for (const x of BD.querySelectorAll('.col')) x.classList.toggle('over', x === c) }
BD.addEventListener('dragstart', e => { const j = e.target.closest?.('.job'); if (!j) return; held = +j.dataset.job; e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', j.querySelector('strong').textContent); requestAnimationFrame(() => j.classList.add('held')) })
BD.addEventListener('dragover', e => { const c = col(e); mark(c); if (c) { e.preventDefault(); e.dataTransfer.dropEffect = 'move' } })
BD.addEventListener('drop', e => { const c = col(e); if (!c) return; e.preventDefault(); const was = jobs(doc).find(x => x.job.n === held)?.job.state, k = c.dataset.col; held = 0; mark(); go(+BD.querySelector('.held')?.dataset.job, k === 'answer' ? was === 'no' ? 'no' : 'yes' : k) })
BD.addEventListener('dragend', () => { held = 0; mark(); BD.querySelector('.held')?.classList.remove('held') })

const F = $('#form')
F.addEventListener('input', e => { const t = e.target, f = t.dataset.f; if (!f) return; grow(t); edit(f, 'lines' in t.dataset ? t.value.split('\n') : 'commas' in t.dataset ? t.value.replace(/\n+/g, ', ').split(',') : t.value); const d = t.closest('details'); if (d) d.querySelector('summary').innerHTML = cap(d.dataset.k, +d.dataset.i); soon() })
const line = t => 'lines' in t.dataset ? `${t.dataset.f}.${t.value.slice(0, t.selectionStart).split('\n').length - 1}` : t.dataset.f
const light = () => { const t = document.activeElement, f = t?.dataset?.f && t.closest('#form') ? line(t) : ''; if (f === at) return; at = f; for (const g of document.querySelectorAll('#pages g')) g.classList.toggle('at', !!f && [...g.querySelectorAll('text')].some(x => x.dataset.f === f)) }
document.addEventListener('selectionchange', light); F.addEventListener('focusin', light); F.addEventListener('focusout', () => setTimeout(light))
F.addEventListener('toggle', e => { const d = e.target; if (d.tagName !== 'DETAILS') return; const k = d.dataset.k, i = +d.dataset.i; if (d.open) { open[k] = i; for (const x of F.querySelectorAll(`details[data-k=${k}][open]`)) if (x !== d) x.open = false; d.querySelectorAll('textarea').forEach(grow) } else if (open[k] === i) delete open[k] }, true)
F.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const next = structuredClone(doc)
  if (b.dataset.add) { const k = b.dataset.add; next.resume[k].push(structuredClone(LISTS[k].none)); open[k] = next.resume[k].length - 1; put(next, ''); form(); const d = F.querySelector(`details[data-k=${k}][data-i="${open[k]}"]`); d.querySelector('input').focus({ preventScroll: true }); d.scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' }) }
  const d = b.closest('details'); if (!d) return; const k = d.dataset.k, i = +d.dataset.i, L = next.resume[k]
  if (b.dataset.move) { const j = i + +b.dataset.move;[L[i], L[j]] = [L[j], L[i]]; open[k] = j; put(next, ''); form() }
  if ('remove' in b.dataset) { L.splice(i, 1); delete open[k]; put(next, ''); form(); toast(W.say.removed, W.say.undo, () => store.undo()) }
})
// A line on the page leads to its field.
$('#pages').addEventListener('click', e => { const f = (e.target.closest('text')?.dataset.f || e.target.closest('g')?.dataset.go || '').replace(/[~!]/g, ''); if (f) lead(f) })
function lead(f) {
  let [k, i] = f.split('.'), n = null; const own = f.match(/^(letter\.(?:body|to))\.(\d+)$/); if (own) { f = own[1]; n = +own[2] }
  if (LISTS[k] && !doc.resume[k].length) return view('write'), F.querySelector(`[data-add=${k}]`).click()
  if (LISTS[k]) { i = +(i ?? 0); open[k] = i; const m = f.match(/^(.+\.(?:bullets|items))\.(\d+)$/); if (m) { f = m[1]; n = +m[2] } else if (f === k) f = F.querySelector(`details[data-k=${k}] [data-f]`).dataset.f; const d = F.querySelector(`details[data-k=${k}][data-i="${i}"]`); if (d) d.open = true }
  view('write'); const t = F.querySelector(`[data-f="${f}"]`); if (!t) return; t.focus({ preventScroll: true }); if (n !== null) { const L = t.value.split('\n'), a = L.slice(0, n).join('\n').length + (n ? 1 : 0); t.setSelectionRange(a, a + (L[n]?.length ?? 0)) } t.scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' }); light()
}

/* The sheet in 3D */
let sheet = null; const canvas = $('#sheet'), pic = document.createElement('canvas')
const pose = (o = {}) => Object.assign(sheet.S, { turn: [0, 0, 0], zoom: 1, wave: 0, bend: 0, roll: 1e5, lit: 1, alpha: 1 }, o)
function take(p, w) { const s = Math.min(2200, w * Math.min(devicePixelRatio || 1, 2) * 1.35) / p.w; pic.width = Math.round(p.w * s); pic.height = Math.round(p.h * s); paint(pic.getContext('2d'), p, 0, s); sheet.face(pic) }
const run = (ms, f) => new Promise(done => { const t0 = performance.now(); const go = t => { const k = clamp((t - t0) / ms, 0, 1); f(k); sheet.draw(); k < 1 ? requestAnimationFrame(go) : done() }; requestAnimationFrame(go) })
const float = { on: false, x: 0, y: 0, px: 0, py: 0, came: 0,
  home() { const w = innerWidth, h = innerHeight, tall = w < 1000 && h > 480, r = shown ? shown.w / shown.h : .77; if (tall) { const room = $('#start').getBoundingClientRect().top + $('#open').scrollTop - 66, H = clamp(room * .92, 120, 560); return { H, mid: [w * .5, 58 + room * .48], floor: 58 + room * .97, turn: [.16, -.42, .05] } } const H = Math.min(h * .80, w * .43 / r); return { H, mid: [w * .735, h * .455], floor: h * .885, turn: [.10, -.52, .045] } },
  // The same place while scrolling: on a phone the words get the lower part.
  place(S) { const q = this.home(); if (!S) return q; const w = innerWidth, h = innerHeight, tall = w < 1000 && h > 480; if (tall) { const low = h < 620, H = h * (low ? .38 : .47); q.H = mix(q.H, H, S.stop); q.mid = [w * .5, mix(q.mid[1], h * (low ? .235 : .30), S.stop)]; q.floor = mix(q.floor, h * (low ? .45 : .56), S.stop) } else q.mid[0] = mix(q.mid[0], w * .265, S.side); const up = S.away * h; q.mid[1] -= up; q.floor -= up; return q },
  face() { if (!sheet || !shown) return; const { H } = this.home(); this.worn = ''; if (!tale) take(shown, H * shown.w / shown.h); else if (!this.wear(tale.hero && tale.now(0, true).face)) return; if (!this.on) { this.on = true; this.t0 = performance.now(); canvas.classList.add('on'); requestAnimationFrame(t => this.tick(t)) } else if (calm) this.tick(0) },
  // Puts on the page this moment needs. False while its letters are on the way, then it comes back by itself.
  wear(face) { if (!face) { if (this.worn !== '-') { this.worn = '-'; take(shown, this.home().H * shown.w / shown.h) } return true } const c = tale.picture(face); if (!c) { letters(face).then(() => this.on ? calm && this.tick(0) : this.face()); return this.worn !== '' } if (this.worn !== c.key) { this.worn = c.key; sheet.face(c) } return true },
  tick(t) { if (!this.on) return; const a = calm ? 1 : clamp((t - this.t0) / 1300, 0, 1), k = 1 - (1 - a) ** 4, S = tale?.now(this.home().turn[1], calm), q = this.place(S), s = calm ? 0 : t / 1000; if (!calm) this.x += (this.px - this.x) * .06, this.y += (this.py - this.y) * .06
    if (S) { this.wear(S.face); q.turn[1] = S.y; q.mid[1] -= S.lift * q.H * .03; if ((S.still || S.lift < .02) && !this.ahead) { this.ahead = setTimeout(() => { this.ahead = 0; if (this.on && tale) { const f = [S.next, S.prev].find(f => f && !tale.picture(f)); if (f) letters(f) } }, S.still ? 350 : 60) } }
    pose({ size: [q.H * shown.w / shown.h, q.H], mid: [q.mid[0] + (1 - k) * 120, q.mid[1] + Math.sin(s * .8) * 6 + (1 - k) * 160], turn: [q.turn[0] + this.y * .10 + (1 - k) * .7, q.turn[1] + this.x * .22 + Math.sin(s * .5) * .035 - (1 - k) * .6, q.turn[2] + Math.sin(s * .37) * .012], wave: 1, bend: .55, time: s * 1.1, alpha: Math.min(1, a * 3), lit: S ? 1 - S.side * .72 : 1 }); sheet.draw(); $('#glow').style.transform = `translate(${sheet.S.mid[0]}px,${q.floor}px) scale(${q.H * .0095 * k},${q.H * .0016 * k})`; $('#sky i').style.transform = `translate(${-this.x * 9}px,${-this.y * 6}px)`; $('#glow').style.opacity = canvas.style.opacity = S?.hidden ? 0 : ''; if (!calm) requestAnimationFrame(t => this.tick(t)) },
}
// The front pages: the story that turns the sheet while somebody scrolls.
let tale = null; const FRONT = root.dataset.front, letters = f => Promise.all(first(f.match(/(\w+)(?:\/\w+)?$/)[1], '').map(getFont)).catch(() => {})
async function tell() { if (tale || !root.classList.contains('new')) return; const { story } = await part('front'); if (tale || !root.classList.contains('new')) return; tale = story({ open: $('#open'), look: () => doc.look, own: () => root.classList.contains('back') && !nothingYet() ? doc : null, page: (d, letter) => lay(d, false, letter), ready: d => first(d.look.design, '').every(n => fonts[n]), name: () => doc.resume.name.trim() }); float.face() }
if (FRONT !== undefined) tell(); else { $('#open').addEventListener('scroll', tell, { once: true, passive: true }); $('#open').addEventListener('pointermove', tell, { once: true, passive: true }) }
$('#open').addEventListener('scroll', () => calm && float.on && float.tick(0), { passive: true })
addEventListener('pointermove', e => { float.px = e.clientX / innerWidth * 2 - 1; float.py = e.clientY / innerHeight * 2 - 1 }, { passive: true })
const rectOf = el => { const r = el.getBoundingClientRect(); return { size: [r.width, r.height], mid: [r.left + r.width / 2, r.top + r.height / 2] } }
const startable = () => root.classList.contains('new')
async function start(filled) {
  root.classList.add('go'); const from = sheet && !sheet.lost && float.on ? structuredClone(sheet.S) : null; float.on = false; if (from) { canvas.style.opacity = ''; if (tale) take(shown, sheet.S.size[0]) } tale = null; root.classList.remove('back'); root.classList.replace('new', 'has'); if (path() !== TOP) { history.pushState(null, '', TOP + location.search); placed = TOP } form(); show()
  if (from) {
    const to = rectOf(small.matches ? $('#mini') : $('#pages').firstElementChild); if (small.matches) to.size = [27, 35]; $('#desk').classList.add('fly')
    await run(small.matches ? 800 : 1150, k => { const e = ease(k), up = Math.sin(k * Math.PI); pose({ size: [0, 1].map(i => mix(from.size[i], to.size[i], e)), mid: [mix(from.mid[0], to.mid[0], e), mix(from.mid[1], to.mid[1], e) - up * 30], turn: from.turn.map((v, i) => mix(v, 0, e) + (i === 1 ? up * .25 : 0)), wave: mix(1, 0, e), bend: mix(.55, 0, e) + up * .5, time: from.time + k, lit: 1 - ease(clamp(k * 2 - 1, 0, 1)), alpha: small.matches ? clamp((1 - k) * 8, 0, 1) : 1 }) })
    $('#desk').classList.remove('fly'); await wait(40); canvas.classList.remove('on')
  }
  if (!small.matches && !filled && !F.contains(document.activeElement)) F.querySelector(onLetter() ? '[data-f="letter.body"]' : doc.resume.name.trim() ? '[data-f=headline]' : '[data-f=name]').focus({ preventScroll: true }); await wait(500); root.classList.remove('go'); stay()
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
  const design = e.target.closest('button')?.dataset.design; if (!design || design === (wanted || doc.look.design)) return; wanted = design
  const go = async () => { try { await Promise.all(first(design).map(getFont)) } finally { if (wanted !== design) return; wanted = '' } if (design !== doc.look.design) relook(l => l.design = design, ''); tools(); show(); thumbs() }; peel(go).catch(() => toast(W.say.design))
})
const giving = (bytes, type, name) => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([bytes], { type })); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000) }
const called = (end, d = doc) => { const n = d.resume.name.normalize('NFC').trim().replace(/[\\/:*?"<>|\p{Cc}]+/gu, ' ').trim().replace(/\s+/g, '-').slice(0, 60); const at = (d.job?.company ?? '').normalize('NFC').replace(/[^\p{L}\p{N}]+/gu, ' ').trim().replace(/ /g, '-').slice(0, 40); return (n ? n + '-' : '') + (at ? at + '-' : '') + end }
// Instagram, TikTok and the like open links in a browser of their own that can't save files.
const app = /Instagram/.test(navigator.userAgent) ? 'Instagram' : /FBAN|FBAV/.test(navigator.userAgent) ? 'Facebook' : /TikTok|musical_ly|Bytedance/i.test(navigator.userAgent) ? 'TikTok' : ''
async function pdfBytes(d = doc, letter = onLetter()) { let p; for (let i = 0; i < 4; i++) { await Promise.all(first(d.look.design, d.look.font).map(getFont)); p = lay(d, false, letter); if (!p.want.length) break; await Promise.allSettled(p.want.map(getFont)) } const n = d.resume.name.trim(); return { lost: p.lost, bytes: await toPdf(p, fonts, { title: letter ? W.file.letterTitle(n) : W.file.title(n), author: n, lang: W.lang }) } }
const zip = async (b, way) => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(way)).arrayBuffer()), b64 = b => btoa(Array.from(b, c => String.fromCharCode(c)).join('')).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
const nothing = () => onLetter() ? !written(doc.letter) && (toast(W.letter.nothing), true) : !filled({ ...doc.resume, work: [], education: [], projects: [], custom: [] }) && !doc.resume.work.some(filled) && (toast(W.say.nothing), true)
function openWays(on) { const b = $('#ways'); if (b.hidden === !on) return; b.innerHTML = W.ways.map(([k, h, p]) => `<button type="button" data-do="${k}"><b>${h}</b><span>${p}</span></button>`).join(''); b.hidden = !on; $('#more').setAttribute('aria-expanded', on) }
document.addEventListener('pointerdown', e => { if (!e.target.closest('#give')) openWays(false) })
const TYPE = { word: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', text: 'text/plain;charset=utf-8' }
// A file: straight to the downloads, or through the share sheet where an app's own browser can't save.
// In the installed app the window asks where to put it, and desk.save says how it was named. Nothing comes back when the window was closed.
const desk = window.__TAURI_INTERNALS__ && { save: (bytes, name) => window.__TAURI_INTERNALS__.invoke('save_file', typeof bytes === 'string' ? new TextEncoder().encode(bytes) : bytes, { headers: { name: encodeURIComponent(name) } }) }
async function hand(bytes, type, name) { if (desk) return desk.save(bytes, name); if (app) { const file = new File([bytes], name, { type }); if (navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file] }); return false } catch (e) { if (e.name === 'AbortError') return false } } carry(); return false } giving(bytes, type, name); return true }
const ends = k => (onLetter() ? W.file.letter : W.file)[k]
async function save(kind) { openWays(false); if (nothing()) return; const l = { ...doc, look: { ...doc.look, size: shown.size, space: shown.space }, sheet: onLetter() ? letterPage(doc.letter, W.letter, doc.resume.name) : null }; try { const bytes = await (await part('take'))[kind](l, W.heads, W.locale), name = called(ends(kind)); const got = await hand(bytes, TYPE[kind], name); if (got) toast(desk ? W.say.kept(got) : kind === 'word' ? W.say.gotWord(name) : W.say.gotText(name)) } catch (e) { console.error(e); toast(W.say.takeFail, W.say.again, () => save(kind)) } }
const DO = {
  more() { openWays($('#ways').hidden) }, word: () => save('word'), text: () => save('text'),
  async copy() { openWays(false); if (nothing()) return; const t = part('take').then(m => m.text({ ...doc, sheet: onLetter() ? letterPage(doc.letter, W.letter, doc.resume.name) : null }, W.heads, W.locale)); try { if (window.ClipboardItem) await navigator.clipboard.write([new ClipboardItem({ 'text/plain': t.then(x => new Blob([x], { type: 'text/plain' })) })]); else await navigator.clipboard.writeText(await t); toast(W.say.copied) } catch { save('text') } },
  async pdf(b) {
    openWays(false); if (nothing()) return; b = $('#get')
    b.disabled = true; try {
      const { bytes, lost } = await pdfBytes(), name = called(ends('pdf'))
      const got = await hand(bytes, 'application/pdf', name); if (got) toast((desk ? W.say.keptPdf : W.say.got)(desk ? got : name, Math.max(1, Math.round(bytes.length / 1024)), lost.slice(0, 4).join(' ')), ...doc.job?.state === 'saved' ? [W.board.sentIt, () => go(doc.job.n, 'sent')] : [])
    } catch (e) { console.error(e); toast(W.say.pdfFail, W.say.again, () => DO.pdf(b)) } finally { b.disabled = false }
  },
  draftLetter() { const next = structuredClone(doc); next.letter.body = draftLetter(doc.resume, doc.job, W.letter); put(next, ''); form(); toast(W.letter.drafted, W.say.undo, () => store.undo()) },
  forJob() { adding = true; vers(); $('#vers textarea').focus() }, noJob() { adding = false; vers() },
  async makeVersion(b) {
    if (!draft.trim()) return $('#vers textarea').focus(); b.disabled = true; let title = ''; try { title = (await part('match')).compare(draft, doc.resume).title } catch { /* the name can be typed */ }
    if (doc.shelf.length >= MOST) return toast(W.jobs.full); adding = false; turn(newVersion(doc, { title, ad: draft.trim() })); draft = ''
  },
  board() { history.pushState({ jobs: 1 }, ''); showBoard(true) }, boardClose: () => leave(), boardAdd() { leave(); view('write'); DO.forJob() },
  dropVersion() { turn(dropVersion(doc)); toast(W.jobs.gone, W.say.undo, () => store.undo()) },
  undo() { store.undo() }, redo() { store.redo() },
  async backup() { const name = called(W.file.backup), text = store.backup(); if (!desk) return giving(text, 'application/json', name); try { const got = await desk.save(text, name); if (got) toast(W.say.kept(got)) } catch (e) { console.error(e); toast(W.say.takeFail) } },
  open() { $('#file').click() },
  style() { openStyle($('#style').hidden) },
  one() { relook(l => l.one = true, ''); tools() },
  plainLook() { const D = blankDoc().look; relook(l => { l.colors[l.design] = D.colors[l.design]; Object.assign(l, { font: '', size: 100, space: 100, one: false }) }, ''); Promise.all(first(doc.look.design).map(getFont)).then(() => { show(); tools(); thumbs() }, () => {}) },
  clear() { ask(...W.say.clear, () => { for (const k in open) delete open[k]; store.replace(onLetter() ? { ...doc, letter: blankLetter() } : { ...doc, resume: blank() }, 'start over'); if (!onLetter()) lookOver(null); toast(W.say.empty, W.say.undo, () => store.undo()) }) },
}
async function carry() { const t = store.backup({ ...doc, job: null, shelf: [] }); try { history.replaceState(null, '', '#r=' + b64(await zip(t, new CompressionStream('deflate-raw')))) } catch { /* then without */ } ask(...W.say.inApp(app), W.say.ok, () => {}) }
function ask(h, p, yes, f) { const d = $('#ask'); d.innerHTML = `<h2>${esc(h)}</h2><p>${esc(p)}</p><form method="dialog" class="adds"><button value="yes">${esc(yes)}</button>${yes === W.say.ok ? '' : `<button class="add" value="no">${W.say.notNow}</button>`}</form>`; d.returnValue = ''; d.onclose = () => d.returnValue === 'yes' && f(); d.showModal() }
let toastTimer; function toast(text, act, f) { const t = $('#toast'); t.innerHTML = `<span>${esc(text)}</span>${act ? `<button type="button">${esc(act)}</button>` : ''}`; if (act) t.lastChild.onclick = () => { t.classList.remove('on'); f() }; t.classList.add('on'); clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('on'), act ? 9000 : 5500) }
document.addEventListener('click', e => { const b = e.target.closest('[data-do],[data-view]'); if (!b) return; if (b.dataset.view) { view(b.dataset.view); if (b.dataset.view === 'page') document.activeElement?.blur() } else DO[b.dataset.do](b) })
addEventListener('keydown', e => { if (!(e.ctrlKey || e.metaKey) || e.altKey || !root.classList.contains('has')) return; const k = e.key.toLowerCase(); if (k === 'z') { e.preventDefault(); e.shiftKey ? store.redo() : store.undo() } else if (k === 'y') { e.preventDefault(); store.redo() } else if (k === 's') { e.preventDefault(); toast(store.state === 'saved' ? W.say.saved : W.say.unsaved) } })
const WHY = [[/not a backup|expected format/, W.old.notOurs], [/newer version/, W.old.newer], [/import|fetch|load/i, W.old.part], [/KB or smaller/, W.old.large]]
async function openFile(f) {
  if (!f) return; if (openFile.busy) { openFile.next = f; return } openFile.busy = true // a second file waits until the first one has landed
  try {
    const bytes = f.size > 15 * 1024 * 1024 ? null : new Uint8Array(await f.arrayBuffer()); if (!bytes) return toast(W.old.large); const fresh = !root.classList.contains('has'), head = new TextDecoder().decode(bytes.subarray(0, 40)).trim()
    if (head[0] === '{' && !head.startsWith('{\\rtf')) { if (f.size > 4e6) throw Error('This is not a backup from this app'); const fly = fresh && startable(); store.openBackup(new TextDecoder().decode(bytes)); leftOver([]); lookOver(null); if (fly) { await wait(calm ? 200 : 700); await start(true) } else if (!fresh) toast(W.old.backup, W.say.undo, () => store.undo()); return }
    const slow = setTimeout(() => toast(W.old.reading), 250); let x; try { const { oldResume } = await part('old'); x = await oldResume(bytes, f.name) } finally { clearTimeout(slow) }
    if (x.trouble) return toast(W.old[x.trouble]); if (!filled({ ...x.resume, work: [], education: [], projects: [], custom: [] }) && !x.resume.work.length && !x.left.length) return toast(W.old.none)
    for (const k in open) delete open[k]; const fly = fresh && startable(); sheet_('resume'); store.replace({ ...doc, resume: x.resume }, 'old resume'); leftOver(x.left); lookOver({ came: [x.resume.work.length, x.resume.education.length, x.resume.skills.length], list: x.look, seen: [] }); if (fly) { await wait(calm ? 200 : 700); await begin(FRONT ?? '', true) }
    toast(x.left.length ? W.old.doneLeft : W.old.done, fresh ? '' : W.say.undo, () => { leftOver([]); lookOver(null); store.undo() })
  } catch (x) { toast(WHY.find(([t]) => t.test(x.message))?.[1] ?? W.old.broken) } finally { openFile.busy = false; const n = openFile.next; openFile.next = null; if (n) openFile(n) }
}
$('#file').addEventListener('change', e => { const f = e.target.files[0]; e.target.value = ''; openFile(f) })
// Drop a file anywhere.
let over; const files = e => [...e.dataTransfer?.types ?? []].includes('Files')
addEventListener('dragover', e => { if (!files(e)) return; e.preventDefault(); $('#drop').classList.add('on'); clearTimeout(over); over = setTimeout(() => $('#drop').classList.remove('on'), 160) })
addEventListener('drop', e => { if (!files(e)) return; e.preventDefault(); clearTimeout(over); $('#drop').classList.remove('on'); openFile(e.dataTransfer.files[0]) })
// After an old resume was opened: what came over, and what to look at. [field, what is wrong, where]
let look = null; try { look = JSON.parse(sessionStorage.look ?? 'null') } catch { /* off */ }
function lookOver(L = look) {
  look = L; try { L ? sessionStorage.look = JSON.stringify(L) : delete sessionStorage.look } catch { /* off */ } const b = $('#check'); b.hidden = !L; if (!L) return b.innerHTML = ''
  const name = f => { const [k, , x] = f.split('.'), F = W.form; return x ? ({ start: F.from, end: F.to, location: F.place })[x] ?? F[k][x] : F[k] }, value = f => f.split('.').reduce((o, k) => o?.[k], doc.resume)
  b.innerHTML = `<b>${W.old.came(...L.came)}</b><p>${W.old.look(L.list.length, left.length)}</p><ul>${L.list.map(([f, why, at], i) => `<li><button type="button" data-look="${i}"${L.seen.includes(i) ? ' class="seen"' : ''}><b dir="auto">${esc(name(f))}${at ? ` · ${esc(at)}` : ''}</b><span dir="auto">${W.old[why]}${why === 'guess' ? `: ${esc(value(f) ?? '')}` : ''}</span></button></li>`).join('')}</ul><div class="adds"><button type="button" class="add" data-look="good">${W.old.good}</button></div>`
}
$('#check').addEventListener('click', e => { const i = e.target.closest('[data-look]')?.dataset.look; if (i === undefined) return; if (i === 'good') return lookOver(null); look.seen.push(+i); const f = look.list[i][0]; lookOver(); lead(f) })
// Lines of the old resume that fit nowhere are shown until somebody decides. Nothing disappears quietly.
let left = []; try { left = JSON.parse(sessionStorage.left ?? '[]') } catch { /* off */ }
function leftOver(L = left) { left = L; try { sessionStorage.left = JSON.stringify(L) } catch { /* off */ } const b = $('#left'); b.hidden = !L.length; b.innerHTML = L.length ? `<b>${W.old.left(L.length)}</b><ul>${L.map(t => `<li dir="auto">${esc(t)}</li>`).join('')}</ul><div class="adds"><button type="button" data-left="keep">${W.old.keep}</button><button type="button" class="add" data-left="drop">${W.old.drop}</button></div>` : '' }
$('#left').addEventListener('click', e => { const b = e.target.closest('[data-left]'); if (!b) return; const was = left; if (b.dataset.left === 'keep') { const next = structuredClone(doc); next.resume.custom.push({ title: W.old.more, items: was.slice(0, 100) }); open.custom = next.resume.custom.length - 1; put(next, ''); form() } leftOver([]); toast(b.dataset.left === 'keep' ? W.old.kept : W.old.dropped, W.say.undo, () => { if (b.dataset.left === 'keep') store.undo(); leftOver(was) }) })
// "Start with Bold" on a front page: the design, or the letter, is in the app when it opens.
async function begin(face, still) { const letter = /^letter/.test(face), design = face.match(/(\w+)(?:\/\w+)?$/)?.[1]; if (letter) sheet_('letter'); else if (face) sheet_('resume'); const old = root.classList.contains('back') && !nothingYet(); if (design && !(letter && old)) { relook(l => l.design = design, ''); await letters(design); tools() } show(); await start(still); if (old && design && !letter) toast(W.board.put(W.look.designs[design]), W.say.undo, () => store.undo()) }
$('#open').addEventListener('click', e => { const b = e.target.closest('[data-begin]'); if (b) begin(b.dataset.begin) })
const N = $('#start input'); N.value = root.classList.contains('back') ? doc.resume.name : ''; N.addEventListener('input', () => { const next = structuredClone(doc); next.resume.name = N.value; put(next, 'name') })
$('#start').addEventListener('submit', e => { e.preventDefault(); if (!N.value.trim()) return N.focus(); FRONT === undefined ? start() : begin(FRONT) })
// On a phone the keyboard takes half the screen, so the bar steps aside while you write.
const typing = () => root.classList.toggle('typing', small.matches && !!document.activeElement?.matches?.('#form input,#form textarea')); document.addEventListener('focusin', typing); document.addEventListener('focusout', () => setTimeout(typing, 80))

async function arrive() { const m = location.hash.match(/^#r=([\w-]+)$/); if (!m) return; history.replaceState(null, '', location.pathname + location.search); try { const t = new TextDecoder().decode(await zip(Uint8Array.from(atob(m[1].replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)), new DecompressionStream('deflate-raw'))); if (JSON.stringify(cleanDoc(JSON.parse(t).doc)) !== JSON.stringify(doc)) { const { job, shelf } = doc; store.openBackup(t); if (shelf.length) turn({ ...store.doc, job, shelf }) } toast(W.say.came) } catch { toast(W.say.cameBroken); if (!doc.resume.name) root.classList.replace('has', 'new') } }
// Starting the 3D holds everything up for a moment, so the first frame goes first.
requestAnimationFrame(() => setTimeout(() => { sheet = makeSheet(canvas); if (root.classList.contains('new')) float.face() }, root.classList.contains('new') ? 0 : 400))
// Kept on the device for days without internet, once somebody really writes here. Firefox would ask a question first, so it is left alone there.
let staying = false; function stay() { if (desk || staying || !root.classList.contains('has')) return; staying = true; setTimeout(() => { navigator.serviceWorker?.register(TOP + 'sw.js').catch(() => {}); if (!/Firefox/.test(navigator.userAgent)) navigator.storage?.persist?.().catch(() => {}) }, 2500) }
leftOver(); lookOver(); tools(); form(); status(); view(root.classList.contains('view-page') ? 'page' : 'write'); show(); arrive(); if (history.state?.jobs && jobs(doc).length) showBoard(true); stay()
let sized; addEventListener('resize', () => { clearTimeout(sized); sized = setTimeout(() => float.on && float.face(), 120) })
window.app = { wears: () => float.worn, store, lay, pdfBytes, fonts, get doc() { return doc }, get shown() { return shown } }
