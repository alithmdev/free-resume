// The moving picture for the README. node checks/film.mjs, then python checks/film.py
import fs from 'node:fs'; import { edge, sleep, HERE, SAMPLE } from './edge.mjs'
fs.rmSync('shots/film', { recursive: true, force: true }); fs.mkdirSync('shots/film', { recursive: true })
const e = await edge(), p = await e.page(1200, 750); await p.send('Page.navigate', { url: HERE + '?motion=on' }); await p.until(`!!document.querySelector('#sheet.on')`); await sleep(1500)
const L = []; e.listeners.add(m => { if (m.method === 'Page.screencastFrame') { const f = `shots/film/${String(L.length).padStart(4, '0')}.jpg`; fs.writeFileSync(f, Buffer.from(m.params.data, 'base64')); L.push([f, m.params.metadata.timestamp]); p.send('Page.screencastFrameAck', { sessionId: m.params.sessionId }).catch(() => {}) } })
await p.send('Page.startScreencast', { format: 'jpeg', quality: 92, everyNthFrame: 2 }); await sleep(500)
const type = async (t, ms = 55) => { for (const c of t) { await p.send('Input.insertText', { text: c }); await sleep(ms) } }, at = f => p.js(`document.querySelector('#form [data-f="${f}"]').focus()`)
await p.js(`document.querySelector('#start input').focus()`); await type(SAMPLE.name, 75); await sleep(450); p.js(`document.querySelector('#start button').click()`); await sleep(2100)
await at('headline'); await type(SAMPLE.headline, 32); await at('email'); await type(SAMPLE.email, 28); await at('location'); await type(SAMPLE.location, 28); await sleep(250)
await p.js(`(()=>{const b=JSON.parse(app.store.backup());b.doc.resume=${JSON.stringify(SAMPLE)};b.doc.resume.phone='';app.store.openBackup(JSON.stringify(b))})()`); await sleep(1100)
await p.js(`document.querySelector('[data-design=classic]').click()`); await sleep(1700); await p.js(`document.querySelector('[data-color=green]').click()`); await sleep(800); await p.js(`document.querySelector('[data-design=bold]').click()`); await sleep(1800)
await p.send('Page.stopScreencast'); fs.writeFileSync('shots/film/times.json', JSON.stringify(L)); console.log(L.length, 'pictures,', (L.at(-1)[1] - L[0][1]).toFixed(1), 's', e.errors.join()); e.close(); process.exit()
