// Every check with one command: node checks/all.mjs. Needs the app at localhost:4190 (node serve.mjs). Prints only what is wrong and one line per check.
import fs from 'node:fs'; import { spawn, execFileSync } from 'node:child_process'; import { local } from './local.mjs'; import { AT_ONCE, edge, sleep } from './edge.mjs'
const t0 = Date.now(), // These need a normal browser: a private profile has no home screen, no clipboard and no downloads of its own.
  ALONE = /take|save|offline|break/, run = a => new Promise(r => { const p = spawn(process.execPath, a, { env: { ...process.env, SHARED: ALONE.test(a[0]) ? '' : process.env.SHARED ?? '' } }); let s = ''; p.stdout.on('data', d => s += d); p.stderr.on('data', d => s += d); p.on('close', code => r([code, s])) }); let wrong = 0
// Words that must never be public stand in checks/local.json as "private": [...]. That file is not in the repository.
const hits = []; for (const f of execFileSync('git', ['ls-files', '-co', '--exclude-standard'], { encoding: 'utf8' }).trim().split('\n')) { const s = fs.readFileSync(f, 'latin1').toLowerCase().replaceAll('process.env.localappdata', ''); for (const w of [...(local.private ?? []), 'c:\\users\\', 'c:/users/', '/home/']) if (s.includes(w.toLowerCase()) && f !== 'checks/all.mjs') hits.push(f) }
console.log(hits.length ? 'FAIL private words in ' + [...new Set(hits)].join(', ') : `ok   no private words${local.private ? '' : ' (no list in checks/local.json)'}`); wrong += hits.length
await run(['build.mjs']); const tests = fs.readdirSync('test').filter(f => f.endsWith('.test.mjs')).map(f => 'test/' + f)
// One check at a time in one browser, with a rest in between: REST=20 waits 20 seconds.
const fresh = async (n = 4) => { delete process.env.SHARED; for (;;) try { return await edge() } catch (x) { if (!--n) throw x; await sleep(15000) } }, alive = () => fetch(browser.url.replace(/^ws(.*?)\/devtools.*/, 'http$1/json/version')).then(r => r.ok, () => false)
let browser = await fresh(); const rest = +(process.env.REST ?? 0) * 1000; process.env.SHARED = browser.url
const groups = [[['--test', ...tests], ['checks/test-broken.mjs']], [['checks/test-people.mjs'], ['checks/test-take.mjs']], [['checks/test-break.mjs'], ['checks/test-jobs.mjs']], [['checks/test-save.mjs'], ['checks/test-old.mjs']], [['checks/test-sizes.mjs'], ['checks/test-letter.mjs']], [['checks/test-front.mjs'], ['checks/test-keys.mjs']], [['checks/test-safe.mjs'], ['checks/test-long.mjs']], [['checks/test-get.mjs']], [['checks/test-board.mjs'], ['checks/test-offline.mjs']]]
// Names behind the command run only those: node checks/all.mjs break old
const only = process.argv.slice(2), todo = groups.map(g => g.filter(a => !only.length || only.some(o => a[0].includes(o)))).filter(g => g.length)
for (const g of AT_ONCE > 1 ? todo : todo.flat().map(a => [a])) {
  await Promise.all(g.map(async a => { if (AT_ONCE === 1 && ALONE.test(a[0])) { browser.close(); await sleep(500) } let [code, s] = await run(a) // it brings its own browser, so the other one closes first
    // When the laptop is short of memory the browser goes away in the middle. That says nothing about the app, so the check runs again in a new one.
    if (code && !ALONE.test(a[0]) && !await alive()) { console.log(`     the browser went away during ${a[0].replace('checks/', '')}, once more in a new one`); await sleep(rest); browser = await fresh(); process.env.SHARED = browser.url;[code, s] = await run(a) }
    const fails = s.split('\n').filter(l => /^(FAIL|✖|\s+\.(pdf|docx|txt) )/.test(l)); if (code) wrong++; console.log(`${code ? 'FAIL' : 'ok  '} ${a[0] === '--test' ? 'unit tests, ' + (s.match(/pass (\d+)/)?.[1]) + ' pass' : a[0].replace('checks/', '')}`); if (code) console.log((fails.length ? fails : s.split('\n').slice(-6)).join('\n')) })); await sleep(rest); if (!await alive()) { browser = await fresh(); process.env.SHARED = browser.url } }
browser.close()
console.log(wrong ? 'NOT READY' : 'ALL GOOD', Math.round((Date.now() - t0) / 1000) + ' s'); process.exit(wrong ? 1 : 0)
