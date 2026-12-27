import test from 'node:test'
import assert from 'node:assert/strict'
import { blank, clean as cleanResume, save } from '../src/core.mjs'
import { openStore } from '../src/store.mjs'

const bytes = text => new TextEncoder().encode(text).length
const blankDoc = () => ({ resume: blank(), look: 'plain' })
const named = (name, look = 'plain') => ({ resume: { ...blank(), name }, look })
const clean = doc => ({
  resume: cleanResume(doc.resume),
  look: doc.look === 'compact' ? 'compact' : 'plain',
})
const entry = (doc, rev = 1, tab = 'alpha', savedAt = 100) =>
  JSON.stringify({ version: 1, rev, tab, savedAt, doc })
const file = doc => JSON.stringify({ app: 'alithm-resume', version: 1, savedAt: 100, doc })

class Storage {
  data = new Map()
  limit = Infinity
  throws = ''
  writes = []

  getItem(key) {
    if (this.throws === 'all') throw new Error('Storage disabled')
    return this.data.get(key) ?? null
  }

  setItem(key, value) {
    if (this.throws === 'all' || this.throws === 'set') throw new Error('Storage disabled')
    const next = new Map(this.data)
    next.set(key, value)
    let size = 0
    for (const [name, text] of next) size += bytes(name) + bytes(text)
    if (size > this.limit) throw new DOMException('No space', 'QuotaExceededError')
    this.data = next
    this.writes.push({ key, newValue: value })
  }

  removeItem(key) {
    if (this.throws === 'all') throw new Error('Storage disabled')
    this.data.delete(key)
    this.writes.push({ key, newValue: null })
  }

  event(key = 'resume') {
    return { key, newValue: this.getItem(key) }
  }

  read(key = 'resume') {
    return JSON.parse(this.getItem(key))
  }
}

function open(storage, options = {}) {
  return openStore({ storage, clean, blankDoc, now: () => 100, tab: 'alpha', ...options })
}

test('a fresh store saves synchronously and cleans the document on reopening', () => {
  const storage = new Storage()
  let calls = 0
  const checked = doc => {
    calls++
    return clean(doc)
  }
  const store = open(storage, { clean: checked })
  assert.deepEqual(store.doc, blankDoc())
  assert.equal(store.state, 'saved')
  assert.equal(store.canUndo, false)
  assert.equal(store.canRedo, false)
  assert.equal(storage.getItem('resume'), null)

  store.change(named('  Zimi  ', 'compact'))
  assert.deepEqual(storage.read(), {
    version: 1, rev: 1, tab: 'alpha', savedAt: 100, doc: named('  Zimi  ', 'compact'),
  })
  store.change(named('  Zimi   Veko  ', 'compact'))
  assert.equal(store.doc.resume.name, '  Zimi   Veko  ')
  assert.equal(calls, 0)
  assert.equal(storage.read().rev, 2)

  const reopened = open(storage, { clean: checked, tab: 'beta' })
  assert.deepEqual(reopened.doc, named('Zimi Veko', 'compact'))
  assert.equal(calls, 1)
  assert.equal(reopened.canUndo, false)
  reopened.change(named('Nubo'))
  assert.equal(storage.read().rev, 3)
  assert.deepEqual(reopened.kept(), [])
})

test('the default tab identifiers are independent', () => {
  const storage = new Storage()
  const a = openStore({ storage, clean, blankDoc })
  const b = openStore({ storage, clean, blankDoc })
  a.change(named('Zimi'))
  const first = storage.read().tab
  b.change(named('Nubo'))
  assert.equal(typeof first, 'string')
  assert.ok(first.length)
  assert.notEqual(storage.read().tab, first)
})

test('callers cannot mutate saved documents or history through shared references', () => {
  const store = open(new Storage())
  const value = named('Zimi')
  value.resume.skills.push('Drawing')
  store.change(value)
  value.resume.name = 'Nubo'
  value.resume.skills.push('Painting')
  const visible = store.doc
  visible.resume.skills.length = 0
  assert.equal(store.doc.resume.name, 'Zimi')
  assert.deepEqual(store.doc.resume.skills, ['Drawing'])
  store.change(named('Veko'))
  store.undo()
  assert.equal(store.doc.resume.name, 'Zimi')
  assert.deepEqual(store.doc.resume.skills, ['Drawing'])
})

test('typing joins consecutive steps using the previous keystroke and a strict time limit', () => {
  let time = 0
  const storage = new Storage()
  const store = open(storage, { now: () => time })
  store.change(named('Z'), 'name')
  time = 1199
  store.change(named('Zi'), 'name')
  time = 2398
  store.change(named('Zim'), 'name')
  time = 3598
  store.change(named('Zimi'), 'name')
  store.undo()
  assert.equal(store.doc.resume.name, 'Zim')
  assert.equal(storage.read().doc.resume.name, 'Zim')
  store.undo()
  assert.deepEqual(store.doc, blankDoc())
  assert.equal(store.canUndo, false)
  assert.equal(store.canRedo, true)
  store.redo()
  assert.equal(store.doc.resume.name, 'Zim')
  store.redo()
  assert.equal(storage.read().doc.resume.name, 'Zimi')
  assert.equal(storage.read().rev, 8)
  assert.equal(store.canRedo, false)
  store.redo()
  assert.equal(storage.read().rev, 8)
})

test('different labels, missing labels, undo and replacement break typing groups', () => {
  const store = open(new Storage())
  store.change(named('Z'), 'name')
  store.change(named('Zi'), 'summary')
  store.change(named('Zim'), 'name')
  store.change(named('Zimi'))
  store.change(named('Veko'))
  store.undo()
  assert.equal(store.doc.resume.name, 'Zimi')
  store.undo()
  assert.equal(store.doc.resume.name, 'Zim')
  store.undo()
  assert.equal(store.doc.resume.name, 'Zi')
  store.change(named('Nubo'), 'summary')
  assert.equal(store.canRedo, false)
  store.undo()
  assert.equal(store.doc.resume.name, 'Zi')
  store.redo()
  store.replace(named('Veko'), 'file')
  store.change(named('Vekon'), 'summary')
  store.undo()
  assert.equal(store.doc.resume.name, 'Veko')
  store.undo()
  assert.equal(store.doc.resume.name, 'Nubo')
})

test('undo history stops at 200 steps and a new branch drops redo', () => {
  const store = open(new Storage())
  for (let i = 1; i <= 205; i++) store.change(named('Zimi ' + i))
  for (let i = 0; i < 200; i++) store.undo()
  assert.equal(store.doc.resume.name, 'Zimi 5')
  assert.equal(store.canUndo, false)
  store.undo()
  assert.equal(store.doc.resume.name, 'Zimi 5')
  for (let i = 0; i < 200; i++) store.redo()
  assert.equal(store.doc.resume.name, 'Zimi 205')
  store.undo()
  store.change(named('Veko'))
  assert.equal(store.canRedo, false)
  store.redo()
  assert.equal(store.doc.resume.name, 'Veko')
})

test('subscriptions report document actions and unsubscribe cleanly', () => {
  const storage = new Storage()
  const store = open(storage)
  const reasons = []
  const unsubscribe = store.subscribe(reason => reasons.push(reason))
  store.undo()
  store.change(named('Zimi'))
  store.undo()
  store.redo()
  store.replace(named('Veko'), 'file')
  const other = open(storage, { tab: 'beta' })
  other.change(named('Nubo'))
  store.heard(storage.event())
  unsubscribe()
  store.change(named('Zimi'))
  assert.deepEqual(reasons, ['change', 'undo', 'redo', 'replace', 'other-tab'])
})

test('missing or inaccessible storage leaves editing and history working', () => {
  const disabled = new Storage()
  disabled.throws = 'all'
  for (const storage of [undefined, null, disabled]) {
    const store = open(storage)
    assert.equal(store.state, 'off')
    store.change(named('Zimi'))
    store.replace(named('Veko'), 'start over')
    assert.equal(store.kept()[0].doc.resume.name, 'Zimi')
    store.undo()
    assert.equal(store.doc.resume.name, 'Zimi')
    store.redo()
    assert.equal(store.doc.resume.name, 'Veko')
    assert.equal(store.state, 'off')
    assert.equal(JSON.parse(store.backup()).doc.resume.name, 'Veko')
  }
})

test('read failures recover on the next change without overwriting an unseen document silently', () => {
  const storage = new Storage()
  storage.setItem('resume', entry(named('Zimi'), 8, 'beta'))
  storage.throws = 'all'
  const store = open(storage)
  store.change(named('Veko'))
  assert.equal(store.state, 'off')
  storage.throws = ''
  store.change(named('Nubo'))
  assert.equal(store.state, 'saved')
  assert.equal(storage.read().rev, 9)
  assert.equal(store.kept()[0].doc.resume.name, 'Zimi')
})

test('setItem failures preserve the last good record and state changes are reported once', () => {
  const storage = new Storage()
  const store = open(storage)
  store.change(named('Zimi'))
  const good = storage.getItem('resume')
  const states = []
  store.subscribe(reason => {
    if (reason === 'state') states.push(store.state)
  })
  storage.throws = 'set'
  store.change(named('Veko'))
  store.change(named('Nubo'))
  assert.equal(store.state, 'off')
  assert.equal(storage.getItem('resume'), good)
  assert.equal(store.doc.resume.name, 'Nubo')
  storage.throws = ''
  store.undo()
  assert.equal(store.state, 'saved')
  assert.equal(storage.read().doc.resume.name, 'Veko')
  assert.deepEqual(states, ['off', 'saved'])
})

test('a full store keeps the last good record and retries changes, undo and redo', () => {
  const storage = new Storage()
  const store = open(storage)
  store.change(named('Zimi'))
  const good = storage.getItem('resume')
  storage.limit = bytes('resume') + bytes(good)
  store.change(named('Veko'.repeat(30)))
  assert.equal(store.state, 'full')
  assert.equal(storage.getItem('resume'), good)
  assert.equal(store.doc.resume.name, 'Veko'.repeat(30))
  store.undo()
  assert.equal(store.state, 'saved')
  assert.equal(storage.read().doc.resume.name, 'Zimi')
  store.redo()
  assert.equal(store.state, 'full')
  storage.limit = Infinity
  store.change(named('Nubo'))
  assert.equal(store.state, 'saved')
  assert.equal(storage.read().doc.resume.name, 'Nubo')
  assert.ok(!storage.writes.some(event => event.key === 'resume' && event.newValue === null))
})

test('replacement keeps five distinct nonempty documents, newest first', () => {
  const storage = new Storage()
  let time = 0
  const store = open(storage, { now: () => ++time })
  store.replace(named('Zimi 1'), 'first')
  assert.deepEqual(store.kept(), [])
  for (let i = 2; i <= 7; i++) store.replace(named('Zimi ' + i), 'file ' + i)
  const kept = store.kept()
  assert.deepEqual(kept.map(item => item.doc.resume.name),
    ['Zimi 6', 'Zimi 5', 'Zimi 4', 'Zimi 3', 'Zimi 2'])
  assert.deepEqual(kept[0], { savedAt: 7, why: 'file 7', doc: named('Zimi 6') })
  kept[0].doc.resume.name = 'Veko'
  assert.equal(store.kept()[0].doc.resume.name, 'Zimi 6')
  store.replace(named('Zimi 7'), 'same')
  assert.equal(store.kept()[0].doc.resume.name, 'Zimi 6')
  store.replace(named('Zimi 5'), 'restore')
  store.replace(blankDoc(), 'start over')
  assert.deepEqual(store.kept().map(item => item.doc.resume.name),
    ['Zimi 5', 'Zimi 7', 'Zimi 6', 'Zimi 4', 'Zimi 3'])
  assert.deepEqual(open(storage).kept(), store.kept())
  store.undo()
  assert.equal(store.doc.resume.name, 'Zimi 5')
})

test('empty forms and equal documents with reordered keys do not create copies', () => {
  const store = open(new Storage())
  store.change(named('   ', 'compact'))
  store.replace(named('Zimi'), 'file')
  const reordered = { look: 'plain', resume: { ...blank(), name: 'Zimi' } }
  store.replace(reordered, 'same')
  assert.deepEqual(store.kept(), [])
  store.replace(named('Zimi', 'compact'), 'layout')
  assert.equal(store.kept().length, 1)
})

test('quota pressure discards the oldest copies before the current document', () => {
  const storage = new Storage()
  const store = open(storage)
  store.change(named('Zimi'))
  store.replace(named('Veko'), 'first')
  store.replace(named('Nubo'), 'second')
  const newest = storage.read('resume.kept')[0]
  const next = named('Z'.repeat(150))
  const text = entry(next, 4)
  storage.limit = bytes('resume') + bytes(text) +
    bytes('resume.kept') + bytes(JSON.stringify([newest]))
  store.change(next)
  assert.equal(store.state, 'saved')
  assert.deepEqual(storage.read().doc, next)
  assert.deepEqual(store.kept(), [newest])

  storage.limit = bytes('resume') + bytes(entry(next, 5))
  store.change(next)
  assert.equal(store.state, 'saved')
  assert.deepEqual(store.kept(), [])
  assert.equal(storage.getItem('resume.kept'), null)
  assert.deepEqual(storage.read().doc, next)
})

test('a smaller replacement can free enough space for its own recovery copy', () => {
  const storage = new Storage()
  const store = open(storage)
  const previous = named('Z'.repeat(150))
  store.change(previous)
  const recovery = [{ savedAt: 100, why: 'reset', doc: previous }]
  storage.limit = bytes('resume') + bytes(entry(blankDoc(), 2)) +
    bytes('resume.kept') + bytes(JSON.stringify(recovery))
  store.replace(blankDoc(), 'reset')
  assert.equal(store.state, 'saved')
  assert.deepEqual(storage.read().doc, blankDoc())
  assert.deepEqual(store.kept(), recovery)
})

test('another tab takes over with an undo step and no write back', () => {
  const storage = new Storage()
  const a = open(storage)
  const b = open(storage, { tab: 'beta' })
  a.change(named('Zimi'), 'name')
  b.heard(storage.event())
  assert.deepEqual(b.doc, named('Zimi'))
  b.change(named('  Veko  '), 'name')
  const event = storage.event()
  const count = storage.writes.length
  a.heard(event)
  a.heard(event)
  assert.deepEqual(a.doc, named('Veko'))
  assert.equal(storage.writes.length, count)
  a.undo()
  assert.deepEqual(a.doc, named('Zimi'))
  assert.equal(storage.read().rev, 3)
  assert.deepEqual(a.kept(), [])
  b.heard(storage.event())
  assert.deepEqual(b.doc, named('Zimi'))
  b.undo()
  assert.deepEqual(b.doc, named('  Veko  '))
})

test('same-time writes preserve the unheard record first and delayed events cannot roll back edits', () => {
  const storage = new Storage()
  const a = open(storage)
  const b = open(storage, { tab: 'beta' })
  a.change(named('Zimi'))
  const first = storage.event()
  b.change(named('Veko'))
  const second = storage.event()
  assert.equal(storage.read().rev, 2)
  assert.deepEqual(b.kept(), [{ savedAt: 100, why: 'other-tab', doc: named('Zimi') }])
  assert.deepEqual(storage.writes.map(event => event.key), ['resume', 'resume.kept', 'resume'])
  b.heard(first)
  assert.deepEqual(b.doc, named('Veko'))
  a.heard(second)
  a.change(named('Nubo'))
  const third = storage.event()
  b.heard(third)
  b.heard(first)
  a.heard(second)
  assert.deepEqual(a.doc, named('Nubo'))
  assert.deepEqual(b.doc, named('Nubo'))
  assert.equal(storage.read().rev, 3)
  assert.equal(a.kept().length, 1)
  b.undo()
  assert.deepEqual(b.doc, named('Veko'))
})

test('out-of-order events and tied revisions respect the record still in storage', () => {
  const storage = new Storage()
  const a = open(storage)
  const b = open(storage, { tab: 'beta' })
  a.change(named('Zimi'))
  const first = storage.event()
  a.change(named('Veko'))
  const second = storage.event()
  b.heard(second)
  b.heard(first)
  assert.deepEqual(b.doc, named('Veko'))
  const tied = entry(named('Nubo'), 2, 'gamma')
  b.heard({ key: 'resume', newValue: tied })
  assert.deepEqual(b.doc, named('Veko'))
  storage.setItem('resume', tied)
  b.heard(storage.event())
  assert.deepEqual(b.doc, named('Nubo'))
  b.heard(second)
  assert.deepEqual(b.doc, named('Nubo'))
  b.undo()
  assert.deepEqual(b.doc, named('Veko'))
  assert.equal(storage.read().rev, 3)
})

test('irrelevant, own and broken events are ignored and clearing restores the document', () => {
  const storage = new Storage()
  const store = open(storage, { key: 'draft' })
  store.change(named('Zimi'))
  const reasons = []
  store.subscribe(reason => reasons.push(reason))
  const other = entry(named('Veko'), 8, 'beta')
  store.heard({ key: 'resume', newValue: other })
  store.heard({ key: 'draft.kept', newValue: null })
  store.heard({ key: 'draft', newValue: entry(named('Veko'), 9) })
  store.heard({ key: 'draft', newValue: '{' })
  store.heard({ key: 'draft', newValue: 'null' })
  store.heard({ key: 'draft', newValue: entry({ resume: 1 }, 9, 'beta') })
  assert.deepEqual(store.doc, named('Zimi'))
  assert.deepEqual(reasons, [])
  assert.equal(storage.writes.length, 1)
  storage.removeItem('draft')
  store.heard({ key: 'draft', newValue: null })
  assert.deepEqual(storage.read('draft').doc, named('Zimi'))
  assert.equal(storage.read('draft').rev, 2)
  storage.data.clear()
  store.heard({ key: null, newValue: null })
  assert.deepEqual(storage.read('draft').doc, named('Zimi'))
  assert.equal(storage.getItem('resume'), null)
  store.replace(blankDoc(), 'reset')
  assert.equal(storage.read('draft.kept')[0].why, 'reset')
})

test('backups retain typed text and opening either format cleans and replaces in one step', () => {
  const storage = new Storage()
  const store = open(storage)
  store.change(named('  Zimi   Veko  ', 'compact'))
  const text = store.backup()
  assert.deepEqual(JSON.parse(text), {
    app: 'alithm-resume', version: 1, savedAt: 100, doc: named('  Zimi   Veko  ', 'compact'),
  })
  store.change(named('Nubo'))
  const reasons = []
  store.subscribe(reason => reasons.push(reason))
  store.openBackup(text)
  assert.deepEqual(store.doc, named('Zimi Veko', 'compact'))
  assert.deepEqual(storage.read().doc, store.doc)
  assert.equal(store.kept()[0].doc.resume.name, 'Nubo')
  assert.deepEqual(reasons, ['replace'])
  store.undo()
  assert.deepEqual(store.doc, named('Nubo'))
  store.redo()
  store.openBackup(save(named('  Veko  ').resume))
  assert.deepEqual(store.doc, named('Veko'))
  store.undo()
  assert.deepEqual(store.doc, named('Zimi Veko', 'compact'))
})

test('refused backups leave the document, history, storage and subscribers untouched', () => {
  const storage = new Storage()
  const store = open(storage)
  store.change(named('Zimi'))
  store.change(named('Veko'))
  store.undo()
  const before = new Map(storage.data)
  const reasons = []
  store.subscribe(reason => reasons.push(reason))
  const invalid = { message: 'This is not a backup from this app' }
  const newer = { message: 'This backup was made by a newer version of this app' }
  for (const text of [
    null, {}, '{', 'null', '[]', '{}', 'true',
    JSON.stringify({ app: 'elsewhere', version: 1, doc: named('Nubo') }),
    JSON.stringify({ version: 1, resume: { name: 'Nubo' } }),
    JSON.stringify({ version: 1, resume: { ...blank(), skills: [3] } }),
    JSON.stringify({ app: 'alithm-resume', version: 1, doc: named('Nubo') }),
    JSON.stringify({ app: 'alithm-resume', version: '1', savedAt: 5, doc: named('Nubo') }),
    file(null), file({}), file({ resume: {}, look: 'plain' }),
    file({ resume: blank() }), file({ resume: [], look: 'plain' }),
    file({ ...named('Nubo'), look: [] }),
  ]) assert.throws(() => store.openBackup(text), invalid)

  assert.throws(() => store.openBackup('{"app":"alithm-resume","version":2}'), newer)
  assert.throws(() => store.openBackup('{"version":2,"resume":{}}'), newer)
  assert.deepEqual(store.doc, named('Zimi'))
  assert.equal(store.canUndo, true)
  assert.equal(store.canRedo, true)
  assert.deepEqual(storage.data, before)
  assert.deepEqual(reasons, [])
})

test('the backup limit counts UTF-8 bytes and accepts exactly 4,000 KB', () => {
  const store = open(new Storage())
  store.change(named('Zimi'))
  const text = file(named('Veko'))
  const padded = text + ' '.repeat(4_000_000 - bytes(text))
  assert.throws(() => store.openBackup(padded + ' '), /4,000 KB/)
  const wide = file(named('界'.repeat(1400000)))
  assert.ok(wide.length < 4_000_000)
  assert.throws(() => store.openBackup(wide), /4,000 KB/)
  assert.deepEqual(store.doc, named('Zimi'))
  store.openBackup(padded)
  assert.deepEqual(store.doc, named('Veko'))
})

test('a throwing cleaner rejects imports, ignores bad events and skips damaged kept copies', () => {
  const storage = new Storage()
  const checked = doc => {
    if (doc.resume.name === 'Nubo') throw new Error('Bad document')
    return clean(doc)
  }
  const store = open(storage, { clean: checked })
  store.change(named('Zimi'))
  assert.throws(() => store.openBackup(file(named('Nubo'))),
    { message: 'This is not a backup from this app' })
  store.heard({ key: 'resume', newValue: entry(named('Nubo'), 2, 'beta') })
  assert.deepEqual(store.doc, named('Zimi'))
  storage.setItem('resume.kept', JSON.stringify([
    { savedAt: 2, why: 'file', doc: named('Nubo') },
    { savedAt: 1, why: 'reset', doc: named('  Veko  ') },
    null,
    { savedAt: 3, why: 1, doc: named('Zimi') },
  ]))
  assert.deepEqual(store.kept(), [{ savedAt: 1, why: 'reset', doc: named('Veko') }])
  storage.setItem('resume.kept', '{')
  assert.deepEqual(store.kept(), [])
})

test('broken records are archived verbatim and never removed by later saves', () => {
  for (const text of [
    '', '{', 'null', '[]', '{}', entry(null), entry({ resume: {}, look: 'plain' }),
    entry(named('Zimi'), -1), entry(named('Zimi'), 1, ''),
    JSON.stringify({ version: 2, rev: 1, tab: 'beta', savedAt: 3, doc: named('Zimi') }),
  ]) {
    const storage = new Storage()
    storage.setItem('draft', text)
    const store = open(storage, { key: 'draft' })
    assert.deepEqual(store.doc, blankDoc())
    assert.equal(storage.getItem('draft.broken'), text)
    store.change(named('Veko'))
    store.replace(blankDoc(), 'reset')
    assert.equal(storage.getItem('draft.broken'), text)
    assert.deepEqual(storage.read('draft').doc, blankDoc())
  }
})

test('a failed archive leaves the original recoverable and retries before overwriting it', () => {
  const storage = new Storage()
  const text = entry(named('Nubo'))
  storage.setItem('resume', text)
  storage.throws = 'set'
  const store = open(storage, { clean() { throw new Error('Bad document') } })
  assert.deepEqual(store.doc, blankDoc())
  assert.equal(store.state, 'off')
  store.change(named('Zimi'))
  assert.equal(storage.getItem('resume'), text)
  storage.throws = ''
  store.change(named('Veko'))
  assert.equal(storage.getItem('resume.broken'), text)
  assert.deepEqual(storage.read().doc, named('Veko'))
  storage.setItem('resume', '{')
  open(storage)
  assert.equal(storage.getItem('resume.broken'), text)
  assert.equal(storage.getItem('resume.broken.1'), '{')
})

test('dangerous keys are stripped before cleaning storage, events, copies and files', () => {
  const storage = new Storage()
  const poison = text => text.replace('"resume":{',
    '"resume":{"__proto__":{"polluted":true},"constructor":{"prototype":{"polluted":true}},' +
    '"prototype":{"polluted":true},')
  const checked = doc => {
    for (const key of ['__proto__', 'constructor', 'prototype']) {
      assert.equal(Object.hasOwn(doc.resume, key), false)
    }
    return clean(doc)
  }
  storage.setItem('resume', poison(entry(named('Zimi'))))
  const store = open(storage, { clean: checked })
  assert.deepEqual(store.doc, named('Zimi'))
  store.heard({ key: 'resume', newValue: poison(entry(named('Veko'), 2, 'beta')) })
  assert.deepEqual(store.doc, named('Veko'))
  storage.setItem('resume.kept', poison(JSON.stringify([
    { savedAt: 1, why: 'file', doc: named('Nubo') },
  ])))
  assert.deepEqual(store.kept()[0].doc, named('Nubo'))
  store.openBackup(poison(file(named('Zimi'))))
  assert.deepEqual(store.doc, named('Zimi'))
  store.openBackup(poison(save(named('Veko').resume)))
  assert.deepEqual(store.doc, named('Veko'))
  assert.equal(Object.prototype.polluted, undefined)
  assert.equal({}.polluted, undefined)
  assert.equal(Object.hasOwn(store.doc.resume, '__proto__'), false)
})
