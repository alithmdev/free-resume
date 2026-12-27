// One long resume changed 38 times in a row by real clicks and keys, then six cases on their own and eight for the extras. After every step the whole resume is compared: what is stored, what stands in the form and what is drawn on the page. node checks/test-long.mjs
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { edge, sleep, catchFiles, HERE, seed } from './edge.mjs'; import { linesOf } from '../src/file.mjs'
const tally = { pass: 0, fail: 0, none: 0 }, copy = structuredClone, R = 'Intake & filing — café records.'
const job = (id, role, company, start, end, ...bullets) => ({ id, role, company, start, end, bullets }), school = (id, degree, end) => ({ id, degree, school: 'School A', end }), project = (id, name, description) => ({ id, name, description })
const F = () => ({ name: 'Candidate A', email: 'a@example.com', summary: 'Intake and filing.', work: [job('J1', 'Role A', 'North', 'Mar 2024', 'Present', 'Checked forms.', 'Routed mail.', 'Checked forms.'), job('J2', 'Role B', 'North', 'Jan 2023', 'Feb 2025', 'Checked forms.', 'Filed notes.'), job('J3', 'Role C', 'East', 'Jun 2021', 'Dec 2022', 'Logged calls.', 'Filed slips.'), job('J4', 'Role C', 'East', 'Jun 2021', 'Nov 2022', 'Logged calls.', 'Filed slips.'), job('J5', 'Role D', 'West', 'Sep 2019', 'May 2021', 'Sorted labels.', 'Routed mail.'), job('J6', 'Role E', 'South', 'Jun 2018', 'Aug 2020', 'Sorted mail.', 'Filed notes.')], education: [school('E1', 'Certificate A', '2020'), school('E2', 'Certificate A', '2021')], projects: [project('P1', 'Desk log', 'Tracked calls.'), project('P2', 'Desk log', 'Tracked mail.'), project('P3', 'Desk map', 'Mapped bins.')] })
const LISTS = ['work', 'education', 'projects'], BLANK = { work: { role: '', company: '', location: '', start: '', end: '', bullets: [] }, education: { degree: '', school: '', location: '', start: '', end: '', bullets: [] }, projects: { name: '', link: '', description: '', bullets: [] } }
const whole = X => ({ name: X.name, headline: '', email: X.email, phone: '', location: '', website: '', summary: X.summary, skills: [], custom: [], ...Object.fromEntries(LISTS.map(k => [k, X[k].map(({ id, ...x }) => ({ ...BLANK[k], ...x }))])) }), sorted = v => Array.isArray(v) ? v.map(sorted) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map(k => [k, sorted(v[k])])) : v, same = (a, b) => JSON.stringify(sorted(a)) === JSON.stringify(sorted(b))
// Every text once and nothing else: take each expected text out of what is printed, only headings and separators may be left. And the order inside each list.
function printed(text, X) {
  text = ' ' + text.replace(/\s+/g, ' ') + ' '; const L = [X.name, X.email, X.summary, ...X.work.flatMap(j => [j.role, j.company, j.start, j.end, ...j.bullets]), ...X.education.flatMap(s => [s.degree, s.school, s.end]), ...X.projects.flatMap(p => [p.name, p.description])].filter(Boolean); let rest = text
  for (const t of [...L].sort((a, b) => b.length - a.length)) { const i = rest.indexOf(t); if (i < 0) return `"${t.slice(0, 60)}" is not printed often enough`; rest = rest.slice(0, i) + ' ' + rest.slice(i + t.length) }
  rest = rest.replace(/Work experience|Experience|Summary|Education|Projects|Work/gi, '').replace(/[\s·•▪|,–—\-]+/g, ''); if (rest) return 'printed but not expected: ' + rest.slice(0, 80)
  for (const [k, f] of [['work', j => [j.role, j.company, ...j.bullets]], ['education', s => [s.degree, s.end]], ['projects', p => [p.name, p.description]]]) { let at = 0; if (k !== 'work' && X[k].length) at = text.search(k === 'education' ? /Education/i : /Projects/i); for (const t of X[k].flatMap(f)) { const i = text.indexOf(t, at); if (i < 0) return `"${t}" is out of order`; at = i + t.length } }
  return ''
}
const e = await edge(), key = async (p, k, code, modifiers = 0, commands) => { await p.send('Input.dispatchKeyEvent', { type: 'keyDown', key: k, code: k.length === 1 ? 'Key' + k.toUpperCase() : k, windowsVirtualKeyCode: code, modifiers, commands }); await p.send('Input.dispatchKeyEvent', { type: 'keyUp', key: k, windowsVirtualKeyCode: code, modifiers }) }
// One page somebody works in, with X, what should be there now.
class Desk {
  constructor(p, X) { this.p = p; this.X = X }
  static async open(X, typed) { const p = await e.page(1440, 900, { awake: true }), d = new Desk(p, X); await catchFiles(p); await p.send('Page.navigate', { url: HERE }); await p.until('!!window.app'); await p.js(typed ? 'localStorage.clear()' : seed(whole(X))); await p.js('window.__old=1'); await p.send('Page.reload'); await p.until(`!window.__old&&!!window.app${typed ? '' : '?.shown'}`, 20000); await sleep(900); return d }
  async click(css, times = 1) { for (let n = 0; n < times; n++) { const at = await this.p.js(`(()=>{const x=document.querySelector(${JSON.stringify(css)});if(!x)return null;x.scrollIntoView({block:'center',behavior:'instant'});const r=x.getBoundingClientRect(),X=r.left+r.width/2,Y=r.top+r.height/2,o=document.elementFromPoint(X,Y);return{X,Y,free:x===o||x.contains(o)||!!o?.closest('label')?.contains(x)}})()`); if (!at?.free) throw Error((at ? 'something lies over ' : 'there is no ') + css); for (const type of ['mousePressed', 'mouseReleased']) await this.p.send('Input.dispatchMouseEvent', { type, x: at.X, y: at.Y, button: 'left', clickCount: 1 }); await sleep(60) } }
  i(k, id) { return this.X[k].findIndex(x => x.id === id) } it(k, id) { return this.X[k][this.i(k, id)] }
  async show(k, id) { const c = `details[data-k=${k}][data-i="${this.i(k, id)}"]`; if (!await this.p.js(`document.querySelector('${c}').open`)) { await this.click(c + ' summary'); await sleep(120) } return c }
  async write(f, text) { const c = `#form [data-f="${f}"]`; await this.click(c); await key(this.p, 'a', 65, 2, ['selectAll']); if (text) await this.p.send('Input.insertText', { text }); else await key(this.p, 'Backspace', 8) }
  async set(k, id, f, text) { await this.show(k, id); await this.write(`${k}.${this.i(k, id)}.${f}`, text); this.it(k, id)[f] = text }
  // Bullets stand one per line: change, take out or put in exactly one line.
  async line(id, n, text, how = 'change') { await this.show('work', id); const f = `work.${this.i('work', id)}.bullets`, L = this.it('work', id).bullets, at = L.slice(0, n).join('\n').length + (n ? 1 : 0), end = at + (L[n]?.length ?? 0); await this.click(`#form [data-f="${f}"]`); let [a, b, t] = [at, end, text]
    if (how === 'in') { if (n < L.length) { b = a; t = text + '\n' } else { a = b = L.join('\n').length; t = (L.length ? '\n' : '') + text } L.splice(n, 0, text) } else if (how === 'out') { [a, b] = n ? [at - 1, end] : [0, Math.min(end + 1, L.join('\n').length)]; t = ''; L.splice(n, 1) } else L[n] = text
    await this.p.js(`document.activeElement.setSelectionRange(${a},${b})`); if (t) await this.p.send('Input.insertText', { text: t }); else await key(this.p, 'Backspace', 8) }
  async move(k, id, to) { await this.show(k, id); for (let i = this.i(k, id); i !== to; i += Math.sign(to - i)) { await this.click(`details[data-k=${k}][data-i="${i}"] [data-move="${Math.sign(to - i)}"]`); await sleep(80) } const L = this.X[k], [x] = L.splice(this.i(k, id), 1); L.splice(to, 0, x) }
  async remove(k, id) { const c = await this.show(k, id); await this.click(c + ' [data-remove]'); this.X[k].splice(this.i(k, id), 1); await sleep(120) }
  async add(k, x) { const { id, ...v } = x; await this.click(`[data-add=${k}]`); await sleep(150); this.X[k].push({ ...copy(x), ...Object.fromEntries(Object.keys(v).map(f => [f, Array.isArray(v[f]) ? [] : ''])) }); for (const [f, t] of Object.entries(v)) if (Array.isArray(t)) for (const [n, b] of t.entries()) await this.line(id, n, b, 'in'); else if (t) await this.set(k, id, f, t) }
  async wrong(X = this.X) { await sleep(350); const want = whole(X), { p } = this, got = await p.js('app.doc.resume'); if (!same(got, want)) { const k = Object.keys(want).find(k => !same(got[k], want[k])); return `stored ${k}: ${JSON.stringify(got[k])?.slice(0, 300)}` }
    const bad = await p.js(`(()=>{const w=${JSON.stringify(want)};return[...document.querySelectorAll('#form [data-f]')].filter(x=>{const v=x.dataset.f.split('.').reduce((o,k)=>o?.[k],w);return x.value!==(Array.isArray(v)?v.join(x.dataset.commas===undefined?'\\n':','):v)}).map(x=>x.dataset.f+': '+x.value)})()`); if (bad.length) return 'form ' + bad.join(' | ').slice(0, 300)
    let s = ''; for (let i = 0; i < 12; i++) { s = printed(await p.js(`[...document.querySelectorAll('#pages text')].map(t=>t.textContent).join(' ')`), X); if (!s) break; await sleep(150) } return s && 'page: ' + s }
  async pdf() { await this.p.js('given.length=0'); await this.click('#get'); await this.p.until(`given.some(f=>f.name.endsWith('.pdf'))`, 15000); const d = new Uint8Array(Buffer.from(await this.p.js(`given.find(f=>f.name.endsWith('.pdf')).data`), 'base64')); await sleep(400); return d }
}
const read = async b => { const L = await linesOf(b, 'x.pdf'); return (L.lines ?? L).map(l => l.text.replace(/\t/g, ' ')).join(' ') }
async function t(n, what, f) { let why; try { why = await f() } catch (x) { why = x.message.slice(0, 300) } if (why === null) { tally.none++; return console.log(`--   ${n} ${what}`) } if (n !== '50b') why ? tally.fail++ : tally.pass++; if (why) process.exitCode = 1; console.log(`${why ? 'FAIL' : 'ok  '} ${n} ${what}${why ? ': ' + why : ''}`) }
const all = steps => async () => { await steps(); return d.wrong() }

// The starting resume, typed in from an empty page.
const start = F(); let d = await Desk.open({ ...start, work: [], education: [], projects: [] }, true), A, B, after21, after22, D1, D2
await d.click('#start input'); await d.p.send('Input.insertText', { text: start.name }); await d.click('#start button'); await d.p.until(`document.documentElement.classList.contains('has')&&!document.documentElement.classList.contains('go')`); await sleep(600)
await d.write('email', start.email); await d.write('summary', start.summary); for (const k of LISTS) for (const x of start[k]) await d.add(k, x); { const w = await d.wrong(); console.log(w ? 'FAIL the starting resume: ' + w : 'ok   the starting resume, typed in'); if (w) process.exitCode = 1 }

// The comparison has to notice what it is there for.
{ const X = d.X, off = [x => { x.work[1].bullets[0] = 'Checked form.' }, x => { x.work[0].bullets.reverse(); x.work[0].bullets[0] = 'Routed mail.'; x.work[0].bullets[1] = 'Checked forms.' }, x => { x.education.pop() }, x => { [x.work[2].end, x.work[3].end] = [x.work[3].end, x.work[2].end] }, x => { x.projects.push(project('P9', 'Desk', 'More.')) }], blind = []; for (const [i, f] of off.entries()) { const Y = copy(X); f(Y); if (!await d.wrong(Y)) blind.push(i) } const s = await read(await d.pdf()), Y = copy(X); Y.work[1].bullets[0] = 'Checked form.'; if (printed(s, X)) blind.push('pdf ' + printed(s, X)); if (!printed(s, Y)) blind.push('pdf blind'); if (!printed(s + ' Old words', X)) blind.push('extra'); console.log(blind.length ? 'FAIL the comparison misses ' + blind : 'ok   the comparison notices eight planted mistakes'); if (blind.length) process.exitCode = 1 }

await t('01', 'one of two equal bullets changed', all(() => d.line('J1', 2, 'Checked signed forms.')))
await t('02', 'a role renamed', all(() => d.set('work', 'J2', 'role', 'Role B2')))
await t('03', 'a job moved up', all(() => d.move('work', 'J2', 0)))
await t('04', 'a bullet changed after the move', all(() => d.line('J2', 1, 'Filed intake notes.')))
await t('05', 'the current job ends', all(() => d.set('work', 'J1', 'end', 'Apr 2025')))
await t('06', 'another job becomes the current one', all(() => d.set('work', 'J2', 'end', 'Present')))
await t('07', 'one of two twin jobs changed', all(() => d.line('J3', 1, 'Filed red slips.')))
await t('08', 'the other twin removed', all(() => d.remove('work', 'J4')))
await t('09', 'a job moved to the bottom', all(() => d.move('work', 'J3', 4)))
await t('10', 'a company renamed', all(() => d.set('work', 'J5', 'company', 'West Annex')))
await t('11', 'a job added that looks like the removed one', all(() => d.add('work', job('J7', 'Role C', 'East', 'Jun 2021', 'Nov 2022', 'Verified slips.'))))
await t('12', 'it moves up, over to Education and back', all(async () => { await d.move('work', 'J7', 2); await d.show('education', 'E1'); await d.show('work', 'J7') })); A = copy(d.X)
await t('13', 'a bullet to the top', all(async () => { await d.line('J1', 1, '', 'out'); await d.line('J1', 0, 'Routed mail.', 'in') }))
await t('14', 'the middle bullet changed', all(() => d.line('J1', 1, 'Checked paper forms.')))
await t('15', 'a bullet moved into another job', all(async () => { await d.line('J2', 1, 'Checked signed forms.', 'in'); await d.line('J1', 2, '', 'out') }))
await t('16', 'and changed there', all(() => d.line('J2', 1, 'Checked signed copies.')))
await t('17', 'the same bullet twice in one job', all(() => d.line('J6', 2, 'Filed notes.', 'in')))
await t('18', 'the first of the two changed', all(() => d.line('J6', 1, 'Filed night notes.')))
await t('19', 'the last one removed', all(() => d.line('J6', 2, '', 'out')))
await t('20', 'one of two projects with the same name changed', all(() => d.set('projects', 'P2', 'description', 'Tracked parcels.')))
await t('21', 'and moved up', all(() => d.move('projects', 'P2', 0))); after21 = copy(d.X)
await t('22', 'all projects removed', all(async () => { for (const id of ['P2', 'P1', 'P3']) await d.remove('projects', id); await d.show('work', 'J1') })); after22 = copy(d.X)
await t('23', 'a new project with an old name', all(() => d.add('projects', project('P4', 'Desk log', 'Tracked returns.'))))
await t('24', 'and a second one', all(async () => { await d.add('projects', project('P5', 'Desk map', 'Mapped shelves.')); await d.show('work', 'J2'); await d.show('projects', 'P5') })); B = copy(d.X)
const look = await d.p.js('app.doc.look.design')
await t('45', 'another design, nothing lost', all(() => d.click('#tools [data-design=stripe]')))
// The form has plain text fields, so the browser itself drops bold and italic. The clipboard of the computer isn't touched here.
await t('25', 'the summary replaced by a pasted line', all(async () => { await d.write('summary', R); d.X.summary = R }))
await t('46', 'back to the first design', all(() => d.click(`#tools [data-design=${look}]`)))
await t('26', 'the name changed, then straight to Education', all(async () => { await d.write('name', 'Candidate B'); d.X.name = 'Candidate B'; await d.show('education', 'E2') }))
await t('27', 'one of two equal schools changed', all(() => d.set('education', 'E2', 'degree', 'Certificate B')))
await t('28', 'and moved up', all(() => d.move('education', 'E2', 0)))
await t('29', 'three quick changes in three places', all(async () => { await d.set('projects', 'P4', 'description', 'Tracked exchanges.'); await d.line('J7', 0, 'Verified returns.'); await d.set('education', 'E1', 'end', '2019'); await d.show('projects', 'P4') }))
await t('30', 'a project renamed', all(() => d.set('projects', 'P5', 'name', 'Shelf map')))
await t('31', 'an email with a plus sign', all(async () => { await d.write('email', 'b+desk@example.com'); d.X.email = 'b+desk@example.com'; await d.show('work', 'J1') }))
await t('32', 'the current job ends again', all(() => d.set('work', 'J2', 'end', 'Jul 2026')))
await t('33', 'the other one is current again', all(() => d.set('work', 'J1', 'end', 'Present')))
await t('34', 'and moves to the top', all(() => d.move('work', 'J1', 0)))
await t('35', 'one word replaced', all(async () => { const f = await d.show('work', 'J2'), i = d.i('work', 'J2'), a = 'Checked forms.\nChecked '.length; await d.click(`${f} [data-f="work.${i}.bullets"]`); await d.p.js(`document.activeElement.setSelectionRange(${a},${a + 6})`); await d.p.send('Input.insertText', { text: 'final' }); d.it('work', 'J2').bullets[1] = 'Checked final copies.' }))
const X1 = copy(d.X); await t('36', 'the first PDF, no account and no payment', async () => { D1 = await d.pdf(); return printed(await read(D1), X1) })
await t('37', 'one more change and the second PDF at once', async () => { await d.line('J1', 0, 'Routed returns.'); D2 = await d.pdf(); return printed(await read(D2), d.X) || await d.wrong() })
await t('38', 'both PDFs opened again, line by line', async () => { fs.mkdirSync('shots', { recursive: true }); fs.writeFileSync('shots/long-1.pdf', D1); fs.writeFileSync('shots/long-2.pdf', D2); const [a, b] = [await read(fs.readFileSync('shots/long-1.pdf')), await read(fs.readFileSync('shots/long-2.pdf'))], n = (s, x) => s.split(x).length - 1; return printed(a, X1) || printed(b, d.X) || (n(a, 'Routed mail.') !== 2 || n(b, 'Routed mail.') !== 1 || n(b, 'Routed returns.') !== 1 ? 'the changed line is not there once' : '') })
await d.p.shot('shots/long.jpg'); await d.p.close()

d = await Desk.open(F()); await t('39', 'two equal schools, the second changed', all(async () => { await d.set('education', 'E1', 'end', '2021'); await d.show('work', 'J1'); await d.set('education', 'E2', 'degree', 'Certificate Z') })); await d.p.close()
d = await Desk.open(copy(A)); await t('40', 'the only bullet removed, a new one later', all(async () => { await d.line('J7', 0, '', 'out'); await d.show('education', 'E1'); await d.line('J7', 0, 'Verified totals.', 'in') })); await d.p.close()
d = await Desk.open(copy(after22)); await t('41', 'a PDF without projects', async () => { const s = await read(await d.pdf()); return /project|desk/i.test(s) ? 'projects are printed' : printed(s, d.X) }); await d.p.close()
d = await Desk.open(F()); await t('42', 'half an email, then the rest', all(async () => { await d.write('email', 'a@'); await d.show('education', 'E1'); d.X.email = 'a@'; const w = await d.wrong(); if (w) throw Error('half: ' + w); await d.write('email', 'a@example.com'); d.X.email = 'a@example.com' })); await d.p.close()
d = await Desk.open(F()); await t('43', 'a long pasted summary', all(async () => { const s = ['Start.', ...Array(8).fill(R), 'End.'].join(' '); await d.write('summary', s); await d.show('work', 'J1'); d.X.summary = s })); await d.p.close()
d = await Desk.open(F()); await t('44', 'nothing written leaves the device', async () => { const sent = [], f = m => { if (/^Network\.(requestWillBeSent|webSocketFrameSent|webSocketCreated)/.test(m.method ?? '')) sent.push(JSON.stringify(m.params)) }; e.listeners.add(f); await d.p.send('Network.enable'); await d.p.js('window.__old=1'); await d.p.send('Page.reload'); await d.p.until('!window.__old&&!!window.app?.shown', 20000); await sleep(900); await d.write('summary', 'Local check Q7M.'); d.X.summary = 'Local check Q7M.'; await d.line('J2', 0, 'Local line V9K.'); const w = printed(await read(await d.pdf()), d.X) || await d.wrong(); await sleep(1500); const all = sent.length, out = sent.filter(s => /Q7M|V9K/.test(s)); await d.p.js(`fetch('/',{method:'POST',body:'Q7M'}).catch(()=>{})`); await sleep(500); e.listeners.delete(f); console.log(`     ${all} requests looked at, and one sent on purpose`); return w || (!all || !/Q7M/.test(sent.slice(all).join()) ? 'the check itself sees nothing' : '') || (out.length ? 'sent: ' + out[0].slice(0, 200) : '') }); await d.p.close()

d = await Desk.open(F()); await t('47', 'Undo after a wrong paste', all(async () => { await d.line('J1', 2, 'Wrong bullet.'); await sleep(300); await d.click('[data-do=undo]'); d.X = F() }))
await t('48', 'Redo, then Undo', async () => { await d.click('[data-do=redo]'); await sleep(200); const X = F(); X.work[0].bullets[2] = 'Wrong bullet.'; const w = await d.wrong(X); if (w) return 'redo: ' + w; await d.click('[data-do=undo]'); return d.wrong() }); await d.p.close()
d = await Desk.open(F()); await t('49', 'a removed job comes back to its place', all(async () => { await d.remove('work', 'J4'); await d.click('#toast button'); d.X = F() })); await d.p.close()
await t('50', 'no button removes all projects at once, so there is nothing to undo at once', () => null)
d = await Desk.open(copy(after21)); await t('50b', 'instead: three removed one by one, three times Undo', all(async () => { for (const id of ['P2', 'P1', 'P3']) await d.remove('projects', id); await d.click('[data-do=undo]', 3); d.X = copy(after21) })); await d.p.close()
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'resume-long-')), again = async (d, name) => { await d.p.js('given.length=0'); await d.click('[data-do=backup]'); await d.p.until(`given.some(f=>f.name.endsWith('.json'))`, 15000); const f = path.join(dir, name); fs.writeFileSync(f, Buffer.from(await d.p.js(`given.find(f=>f.name.endsWith('.json')).data`), 'base64')); const X = d.X; await d.p.close(); const n = await Desk.open(X, true), { root } = await n.p.send('DOM.getDocument'), { nodeId } = await n.p.send('DOM.querySelector', { nodeId: root.nodeId, selector: '#file' }); if (await n.p.js('app.doc.resume.name')) throw Error('the new page is not empty'); await n.p.send('DOM.setFileInputFiles', { nodeId, files: [f] }); await n.p.until(`!!app.doc.resume.name&&document.documentElement.classList.contains('has')&&!document.documentElement.classList.contains('go')`); await sleep(500); return n }
d = await Desk.open(copy(B)); await t('51', 'saved as a backup, opened on an empty page', all(async () => { d = await again(d, 'one.json') }))
await t('52', 'changed, saved and opened again', all(async () => { await d.line('J2', 1, 'Checked saved copies.'); await d.remove('projects', 'P5'); d = await again(d, 'two.json') }))
console.log(`${tally.pass} passed, ${tally.fail} failed, ${tally.none} does not apply${e.errors.length ? ', errors: ' + e.errors.join(' | ').slice(0, 300) : ''}`); if (e.errors.length) process.exitCode = 1; e.close(); process.exit()
