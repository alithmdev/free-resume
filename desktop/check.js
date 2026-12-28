// Only in the check build (see Cargo.toml): goes through the app like a person would, saves every kind of file and writes down what happened.
if (location.pathname === '/' || location.pathname.endsWith('/index.html')) addEventListener('load', async () => {
  const report = { errors: [], agent: navigator.userAgent, step: 'start' }, wait = ms => new Promise(r => setTimeout(r, ms)), $ = s => document.querySelector(s)
  const until = async (f, what, most = 20000) => { report.step = what; for (const t = Date.now(); Date.now() - t < most;) { if (f()) return true; await wait(80) } throw Error('waited too long for ' + what) }
  const put = r => window.__TAURI_INTERNALS__.invoke('save_file', new TextEncoder().encode(JSON.stringify(r, null, 1)), { headers: { name: 'report.json' } })
  addEventListener('error', e => report.errors.push(String(e.message))); addEventListener('unhandledrejection', e => report.errors.push('promise: ' + (e.reason?.message ?? e.reason)))
  addEventListener('securitypolicyviolation', e => report.errors.push(`rules: ${e.violatedDirective} ${e.blockedURI}`)); const error = console.error; console.error = (...a) => { report.errors.push(a.map(x => x?.message ?? x).join(' ')); error(...a) }
  const said = async () => { const t = $('#toast')?.innerText ?? ''; await wait(150); return t }
  try {
    await until(() => window.app, 'the app')
    if (localStorage.checked) { await until(() => app.shown, 'the page after a restart'); report.kept = app.doc.resume.name; report.before = JSON.parse(localStorage.checked); report.fonts = Object.keys(app.fonts).length; report.webgl = !!document.createElement('canvas').getContext('webgl2')
      // Old resumes, read by the engine this computer has: a PDF, then the PDF again with a Word file right behind it, faster than the first one can land.
      const give = (i, name) => { const d = new DataTransfer(); d.items.add(new File([new Uint8Array(window.__OLD[i])], name)); $('#file').files = d.files; $('#file').dispatchEvent(new Event('change')) }, seen = () => { const r = app.doc.resume; return { name: r.name, jobs: r.work.length, schools: r.education.length, skills: r.skills.length, said: $('#check').innerText.replace(/\s+/g, ' ') } }
      give(0, 'old.pdf'); await until(() => app.doc.resume.name === 'Priya Raman' && !$('#check').hidden, 'an old PDF'); await wait(600); report.pdf = seen()
      give(0, 'old.pdf'); give(1, 'old.docx'); await until(() => app.doc.resume.name === 'Denise Okafor' && !$('#check').hidden, 'a Word file right behind a PDF'); await wait(900); report.word = seen(); report.done = true; await put(report); return }
    report.sheet = await until(() => $('#sheet.on'), 'the sheet', 9000).catch(() => false); await wait(800)
    const n = $('#start input'); n.value = 'Mira Cloudfern'; n.dispatchEvent(new Event('input', { bubbles: true })); $('#start button').click(); await until(() => document.documentElement.classList.contains('has') && !document.documentElement.classList.contains('go') && app.shown, 'the editor')
    const b = JSON.parse(app.store.backup()); Object.assign(b.doc.resume, { headline: 'Map editor', email: 'mira@example.com', location: 'Willow Bay', summary: 'I turn rough survey notes into maps people can follow on a rainy day. Żółć, Ελλάδα, Карта.', skills: ['Cartography', 'QGIS'] }); app.store.openBackup(JSON.stringify(b)); await wait(1500)
    report.said = []; for (const press of ['#get', 'word', 'text', 'backup']) { report.step = 'saving ' + press; const was = $('#toast')?.innerText; if (press === '#get') $('#get').click(); else { if (press !== 'backup') { $('[data-do=more]').click(); await wait(200) } $(`[data-do=${press}]`).click() } await until(() => /Saved as/.test($('#toast')?.innerText ?? '') && $('#toast').innerText !== was, 'the word that ' + press + ' is saved'); report.said.push(await said()) }
    $('[data-sheet=letter]').click(); await wait(700); const t = $('[data-f="letter.body"]'); t.value = 'Dear reader, this is the letter.'; t.dispatchEvent(new Event('input', { bubbles: true })); await wait(700); $('#get').click(); await until(() => /Saved as .*Letter/.test($('#toast').innerText), 'the letter'); report.said.push(await said()); $('[data-sheet=resume]').click(); await wait(1200)
    localStorage.checked = JSON.stringify(report); location.reload()
  } catch (e) { report.failed = `${report.step}: ${e.message}`; await put(report) }
})
