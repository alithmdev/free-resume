// The front pages: while somebody scrolls, the one sheet turns over from design to design. Sent only on those pages.
import { SAMPLE } from 'pages'
import { paint } from './draw.js'
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), soft = t => t * t * (3 - 2 * t), mix = (a, b, t) => a + (b - a) * t, quarter = Math.PI / 2

/** open: the part that scrolls. own(): the document of somebody who has been here before, or null. sheet(doc, letter): its page. Gives what the 3D sheet has to be right now. */
export function story({ open, look, own, page, ready, name }) {
  const first = open.querySelector('.first'), stops = [...open.querySelectorAll('.stop')], paper = open.querySelector('.paper'), hero = document.documentElement.dataset.front ?? '', at = [hero, ...stops.map(s => s.dataset.face)], left = [0, ...stops.map(s => 'left' in s.dataset ? 1 : 0)], kept = new Map; let sight = 0
  // A face is a design, with a color, a letter or a job: bold, bold/green, letter:press, job:margin.
  const doc = face => {
    const [, kind = '', design, color] = face.match(/^(?:(letter|job):)?(\w+)(?:\/(\w+))?$/), mine = own(), r = structuredClone(mine && kind !== 'job' ? mine.resume : SAMPLE.resume), l = structuredClone(look()); l.design = design; if (color) l.colors = { ...l.colors, [design]: color }
    const n = name(); if (n && !mine) r.name = n; if (kind === 'job') r.headline = SAMPLE.job; return [{ resume: r, letter: SAMPLE.letter, look: { ...l, font: '', size: 100, space: 100, one: true } }, kind === 'letter']
  }
  const wide = () => Math.min(1500, Math.min(innerHeight * .8 * .77, 620) * Math.min(devicePixelRatio || 1, 2) * 1.35)
  /** The picture for a face, painted once. Nothing while its letters are still coming. */
  const picture = face => {
    const key = face + '|' + name() + '|' + Math.round(wide()); let c = kept.get(key); if (c) { kept.delete(key); kept.set(key, c); return c } const [d, letter] = doc(face); if (!ready(d)) return null
    const p = page(d, letter), s = wide() / p.w; c = document.createElement('canvas'); c.width = Math.round(p.w * s); c.height = Math.round(p.h * s); paint(c.getContext('2d'), p, 0, s); c.key = key; c.ratio = p.w / p.h; kept.set(key, c); if (kept.size > 4) kept.delete(kept.keys().next().value); return c
  }
  // Text is only there while its turn is on: on a phone it would run across the sheet.
  const words = () => { const h = innerHeight; for (const s of stops) { const b = s.firstElementChild, r = s.getBoundingClientRect(), d = Math.abs((r.top + r.height / 2) / h - .5), o = clamp(1.9 - d * 3.6, 0, 1); b.style.opacity = o; b.style.visibility = o ? '' : 'hidden' } }
  const where = () => { const h = innerHeight, mids = [first, ...stops].map(s => { const r = s.getBoundingClientRect(); return r.top + r.height / 2 - h / 2 }); let i = mids.findLastIndex(m => m <= 1); if (i < 0) i = 0; const gap = i < mids.length - 1 ? mids[i + 1] - mids[i] : h; return clamp(i - mids[i] / gap, 0, mids.length - 1) + (i === mids.length - 1 ? clamp(-mids[i] / h, 0, 2) : 0) }
  sight = where(); words(); open.addEventListener('scroll', words, { passive: true }); addEventListener('resize', words)
  return {
    hero, get sight() { return sight }, picture,
    /** base: the turn of the sheet at rest. quick: no smoothing. */
    now(base, quick) {
      const to = where(), last = at.length - 1; sight = quick || Math.abs(to - sight) > 2.5 ? to : sight + (to - sight) * .16; if (Math.abs(to - sight) < .001) sight = to
      const i = Math.min(Math.floor(sight), last), f = i === last ? 0 : soft(clamp((sight - i - .18) / .64, 0, 1)), j = Math.min(i + 1, last), turn = k => left[k] ? -base * .9 : base, half = f < .5
      // Turning like a leaf: away until only the edge shows, there the next page takes over.
      const same = at[i] === at[j], y = same ? mix(turn(i), turn(j), f) : half ? mix(turn(i), -quarter, soft(f * 2)) : mix(quarter, turn(j), soft(f * 2 - 1))
      return { face: at[half ? i : j], next: at[j], prev: at[Math.max(0, i - 1)], y, side: mix(left[i], left[j], f), stop: clamp(sight, 0, 1), away: Math.max(0, sight - last), lift: same ? 0 : Math.sin(f * Math.PI), still: sight === to, hidden: paper.getBoundingClientRect().top < -20 }
    },
  }
}
