// Every check with one command: node checks/all.mjs. Needs the app at localhost:4190 (node serve.mjs). Prints only what is wrong and one line per check.
import fs from 'node:fs'; import { spawn, execFileSync } from 'node:child_process'; import { local } from './local.mjs'; import { AT_ONCE, edge, sleep } from './edge.mjs'
const t0 = Date.now(), // These need a normal browser: a private profile has no home screen, no clipboard and no downloads of its own.
  ALONE = /take|save|offline/, run = a => new Promise(r => { const p = spawn(process.execPath, a, { env: { ...process.env, SHARED: ALONE.test(a[0]) ? '' : process.env.SHARED ?? '' } }); let s = ''; p.stdout.on('data', d => s += d); p.stderr.on('data', d => s += d); p.on('close', code => r([code, s])) }); let wrong = 0
// Words that must never be public stand in checks/local.json as "private": [...]. That file is not in the repository.
const hits = []; for (const f of execFileSync('git', ['ls-files', '-co', '--exclude-standard'], { encoding: 'utf8' }).trim().split('\n')) { const s = fs.readFileSync(f, 'latin1').toLowerCase(); for (const w of [...(local.private ?? []), 'c:\\users\\', 'c:/users/', '/home/']) if (s.includes(w.toLowerCase()) && f !== 'checks/all.mjs') hits.push(f) }
console.log(hits.length ? 'FAIL private words in ' + [...new Set(hits)].join(', ') : `ok   no private words${local.private ? '' : ' (no list in checks/local.json)'}`); wrong += hits.length
await run(['build.mjs']); const tests = fs.readdirSync('test').filter(f => f.endsWith('.test.mjs')).map(f => 'test/' + f)
// One check at a time in one browser, with a rest in between: REST=20 waits 20 seconds.
const browser = await edge(), rest = +(process.env.REST ?? 0) * 1000; process.env.SHARED = browser.url
const groups = [[['--test', ...tests], ['checks/test-broken.mjs']], [['checks/test-people.mjs'], ['checks/test-take.mjs']], [['checks/test-break.mjs'], ['checks/test-jobs.mjs']], [['checks/test-save.mjs'], ['checks/test-old.mjs']], [['checks/test-sizes.mjs'], ['checks/test-letter.mjs']], [['checks/test-front.mjs']], [['checks/test-safe.mjs']], [['checks/test-board.mjs'], ['checks/test-offline.mjs']]]
for (const g of AT_ONCE > 1 ? groups : groups.flat().map(a => [a])) { await Promise.all(g.map(async a => { const [code, s] = await run(a), fails = s.split('\n').filter(l => /^(FAIL|✖|\s+\.(pdf|docx|txt) )/.test(l)); if (code) wrong++; console.log(`${code ? 'FAIL' : 'ok  '} ${a[0] === '--test' ? 'unit tests, ' + (s.match(/pass (\d+)/)?.[1]) + ' pass' : a[0].replace('checks/', '')}`); if (code) console.log((fails.length ? fails : s.split('\n').slice(-6)).join('\n')) })); await sleep(rest) }
browser.close()
console.log(wrong ? 'NOT READY' : 'ALL GOOD', Math.round((Date.now() - t0) / 1000) + ' s'); process.exit(wrong ? 1 : 0)
