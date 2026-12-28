// Writes the front pages: the first screen of the app with other words, another design on the sheet, and what there is to know below. build.mjs calls it.
import { DESIGNS } from './src/designs.mjs'
const GIT = 'https://github.com/alithmdev/free-resume', esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'), names = Object.keys(DESIGNS)
// The installed app has the same pages, only not the one to install it.
export const pagesOf = (W, P, inApp = false) => {
  const label = k => W.look.designs[k], N = P.nav, pic = (k, top) => `<img src="${top}pictures/${k}.webp" width="306" height="396" alt="${esc(P.picture(label(k)))}" loading="lazy">`
  const nav = (top, on) => `<nav aria-label="${N.label}">${[['templates/bold/', N.designs, 'designs'], ['cover-letter/', N.letter, 'letter'], ['help/', N.help, 'help'], ...inApp ? [] : [['app/', N.get, 'get']]].map(([u, t, k]) => `<a href="${top}${u}"${k === 'get' ? ' class="get"' : ''}${k === on ? ' aria-current="page"' : ''}>${t}</a>`).join('')}</nav>`
  const stop = ([h, p], face, more = '', side = '') => `<section class="stop" data-face="${face}"${side}><div><h2>${h}</h2><p>${p}</p>${more}</div></section>`
  const go = (face, text, mine = '') => `<button type="button" data-begin="${face}"${mine ? ` class="fresh"` : ''}>${text}</button>${mine ? `<button type="button" data-begin="${face}" class="known">${mine}</button>` : ''}`
  const list = L => `<dl>${L.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>`, asks = (h, L) => `<h2>${h}</h2><div class="qa">${L.map(([a, b]) => `<details><summary><strong>${a}</strong></summary><p>${b}</p></details>`).join('')}</div>`
  const row = (top, but) => `<h2>${but ? P.others : N.designs}</h2><div class="shelf">${names.filter(k => k !== but).map(k => `<a href="${top}templates/${k}/">${pic(k, top)}<b>${label(k)}</b></a>`).join('')}</div>`
  const foot = top => `<footer><p>${names.map(k => `<a href="${top}templates/${k}/">${label(k)}</a>`).join('')}</p><p><a href="${top}./">${N.app}</a><a href="${top}cover-letter/">${N.letter}</a>${inApp ? '' : `<a href="${top}app/">${N.get}</a>`}<a href="${top}help/">${N.help}</a><a href="${top}privacy/">${N.privacy}</a><a href="${GIT}">${N.code}</a><a href="https://alithm.dev/">Alithm</a></p></footer>`
  const paper = (inner, top) => `<div class="paper"><div class="in">${inner}${foot(top)}</div></div>`, act = (...L) => `<p class="acts">${L.join('')}</p>`
  const home = names.map(k => stop(P.stops[k], k, act(go(k, P.start(label(k))), `<a href="templates/${k}/">${P.see(label(k))}</a>`))).join('\n') + stop(P.stops.letter, 'letter:press', act(go('letter:press', P.startLetter), `<a href="cover-letter/">${P.see(N.letters)}</a>`), ' data-left') + stop(P.stops.job, 'job:margin/plum', act(go('', P.begin)))
  const H = P.home, out = [{ path: '', top: './', front: null, words: {}, nav: nav('./'), tale: home + paper(`<h2>${H.paper}</h2>${list(H.items)}${asks(H.asks, H.qa)}`, './') }]
  for (const k of names) {
    const D = P.designs, d = D[k], top = '../../', C = Object.keys(DESIGNS[k].colors)
    out.push({ path: `templates/${k}/`, top, front: k, words: { title: d.title, about: d.about, h1: d.h1, say: d.say }, nav: nav(top, 'designs'), mine: P.mine(label(k)), picture: `pictures/${k}.webp`,
      tale: C.slice(1, 4).map((c, i) => stop(i ? [W.look.colors[c], ''] : [D.turn[0], D.turn[1]], `${k}/${c}`, i === 2 ? act(go(`${k}/${c}`, P.start(label(k)), P.mine(label(k)))) : '')).join('\n') + stop(D.letter, `letter:${k}`, act(go(`letter:${k}`, P.startLetter, P.mineLetter)), ' data-left')
        + paper(list([[D.parts[0], d.good], [D.parts[1], d.look], [D.parts[2], d.watch]]) + `<p class="plus">${D.colors}</p>` + row(top, k), top) })
  }
  const L = P.letter; out.push({ path: 'cover-letter/', top: '../', front: 'letter:bold', words: { title: L.title, about: L.about, h1: L.h1, say: L.say }, nav: nav('../', 'letter'), mine: P.mineLetter, picture: 'pictures/letter.webp',
    tale: L.stops.map(([h, p, k], i) => stop([h, p], `letter:${k}`, i === 2 ? act(go(`letter:${k}`, P.startLetter, P.mineLetter)) : '')).join('\n') + paper(`<h2>${L.paper}</h2>${list(L.items)}${asks(L.asks, L.qa)}${row('../')}`, '../') })
  const read = ['help', 'privacy'].map(k => ({ path: k + '/', top: '../', words: P[k], nav: nav('../', k), body: `<h1>${P[k].h1}</h1>${P[k].parts.map(([h, L]) => `<section><h2>${h}</h2>${L.map(p => `<p>${p}</p>`).join('')}</section>`).join('')}`.replace('The whole code is public.', `<a href="${GIT}">The whole code is public.</a>`).replace('Tell us on GitHub', `<a href="${GIT}/issues">Tell us on GitHub</a>`) + foot('../') }))
  const A = P.get, at = `${GIT}/releases/download/v${A.version}/Free-Resume-${A.version}-`, part = ([h, L]) => `<section><h2>${h}</h2>${L.map(p => `<p>${p}</p>`).join('')}</section>`
  if (!inApp) read.push({ path: 'app/', top: '../', words: A, nav: nav('../', 'get'), body: `<h1>${A.h1}</h1><p class="plus">${A.say}</p><ul class="files">${A.files.map(([n, t, f, mb]) => `<li><div><b>${n}</b><span>${t}</span></div><a href="${at}${f}" aria-label="${esc(`${A.button}, ${n}, ${mb}`)}">${A.button}<small>${mb}</small></a></li>`).join('')}</ul><p class="tiny">${A.note}</p>${A.parts.map(part).join('')}`.replace('All files and sums', `<a href="${GIT}/releases/tag/v${A.version}">All files and sums</a>`).replace('tell us on GitHub', `<a href="${GIT}/issues">tell us on GitHub</a>`) + foot('../') })
  return { fronts: out, reads: read }
}
