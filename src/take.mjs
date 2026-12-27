// The other downloads: Word and plain text. Sent only when somebody asks for one.
import { DESIGNS } from './designs.mjs'
import { readable } from './layout.mjs'
import { toWord, toText } from './word.mjs'

// Word sets the page with the fonts of the reader's computer, so each design gets the closest one that is on nearly every computer.
const FONT = { crisp: 'Calibri', open: 'Calibri', plain: 'Arial', book: 'Cambria', novel: 'Georgia' }, OWN = { classic: 'Georgia', bold: 'Calibri', press: 'Cambria', margin: 'Calibri', stripe: 'Calibri', compact: 'Arial' }
const INK = '#161a22', SOFT = '#4a5162'
const LOOKS = {
  classic: c => ({ name: { size: 30, bold: false, align: 'center', color: c }, headline: { size: 12.5, italic: true, align: 'center', color: SOFT }, contact: { size: 9.6, align: 'center', color: SOFT }, head: { size: 12.6, color: c, before: 14, after: 5, line: { size: .75, color: c === INK ? '#9aa1b1' : c, side: 'bottom' } }, place: { italic: true, color: SOFT }, dates: { italic: true, color: SOFT } }),
  bold: c => ({ band: c, name: { size: 44, color: '#ffffff' }, headline: { size: 15, color: '#ffffff' }, contact: { size: 9.8, color: '#ffffff' }, head: { size: 17, color: c, before: 18, after: 3 }, role: { size: 12 }, place: { color: SOFT }, dates: { bold: true, color: c }, bullet: { color: c } }),
  press: c => ({ name: { size: 42, color: INK }, headline: { size: 17, italic: true, color: c }, contact: { size: 10.8, color: SOFT }, head: { size: 17, color: INK, before: 16, after: 4, line: { size: .75, color: INK, side: 'top' } }, role: { size: 12.6 }, place: { italic: true, color: SOFT }, dates: { color: INK } }),
  margin: c => ({ name: { size: 32, bold: false, color: INK }, headline: { size: 11.5, color: c }, contact: { size: 9.4, color: SOFT }, head: { size: 11, color: c, before: 16, after: 3, line: { size: .5, color: '#ccd2df', side: 'top' } }, place: { color: SOFT }, dates: { color: c }, bullet: { color: c } }),
  stripe: c => ({ name: { size: 40, color: c }, headline: { size: 14, color: INK }, contact: { size: 9.6, color: SOFT }, head: { size: 14.5, color: INK, before: 18, after: 5, line: { size: 2, color: c, side: 'bottom' } }, role: { size: 11.4 }, place: { color: SOFT }, dates: { bold: true, color: INK }, bullet: { color: c } }),
  compact: c => ({ name: { size: 22, color: INK }, headline: { size: 11, color: INK }, contact: { size: 9.2, color: SOFT }, head: { size: 10.4, color: c, before: 11, after: 5, fill: '#' + [1, 3, 5].map(i => Math.round(255 - (255 - parseInt(c.slice(i, i + 2), 16)) * .11).toString(16).padStart(2, '0')).join('') }, role: { size: 9.8, before: 6 }, place: { color: SOFT }, dates: { color: SOFT } }),
}
export function wordLook(look, letter) {
  const D = DESIGNS[look.design], base = letter ? Math.max(D.base + .4, 10.8) : D.base, picked = look.colors[look.design], color = D.colors[picked] ?? readable(picked), font = FONT[look.font] ?? OWN[look.design], Z = look.size / 100, G = look.space / 100, L = LOOKS[look.design](color), snug = Math.min(1.25, Math.max(.7, G))
  const o = { paper: look.paper, margin: { top: D.margin.top * snug, bottom: D.margin.bottom * snug, side: D.margin.side }, text: { font, size: base, lead: base * (1 + .4 * G) * Z, color: INK }, ...L }
  o.role = { size: D.base + .6, before: 8, color: INK, ...o.role }; if (letter) o.role.size = Math.max(o.role.size, base); o.place = { size: D.base, ...o.place }; o.bullet = { indent: 14, before: 1.5, color: INK, ...o.bullet }
  for (const k of ['text', 'name', 'headline', 'contact', 'head', 'role', 'place']) o[k].size = Math.round(o[k].size * Z * 2) / 2
  for (const [k, f] of [['head', 'before'], ['head', 'after'], ['role', 'before'], ['bullet', 'before']]) o[k][f] *= G * Z
  return o
}
export const word = (doc, names, lang) => toWord(doc.resume, { ...wordLook(doc.look, doc.sheet), names, lang, letter: doc.sheet })
export const text = (doc, names, lang) => toText(doc.resume, { names, lang, letter: doc.sheet, crlf: /Win/.test(globalThis.navigator?.platform ?? '') })
