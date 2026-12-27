import { LATER, load } from './core.mjs'

const APP = 'alithm-resume'
const VERSION = 1
const MAX_BYTES = 4_000_000
const HISTORY = 200
const COPIES = 5
const JOIN_MS = 1200

const record = x => x !== null && typeof x === 'object' && !Array.isArray(x)
const own = (x, key) => Object.getOwnPropertyDescriptor(x, key)?.value
const randomId = () => globalThis.crypto.getRandomValues(new Uint32Array(4)).join('-')
const invalid = () => { throw new Error('This is not a backup from this app') }
const newer = () => { throw new Error('This backup was made by a newer version of this app') }
const quota = error => error?.name === 'QuotaExceededError' ||
  error?.name === 'NS_ERROR_DOM_QUOTA_REACHED' || error?.code === 22 || error?.code === 1014

function parse(text) {
  return JSON.parse(text, (key, value) => {
    if (key === '__proto__' || key === 'constructor' || key === 'prototype') return undefined
    return value
  })
}

const copy = value => parse(JSON.stringify(value))

function equal(a, b) {
  if (a === b) return true
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return false
  if (Array.isArray(a) !== Array.isArray(b)) return false
  const keys = Object.keys(a)
  return keys.length === Object.keys(b).length &&
    keys.every(key => Object.hasOwn(b, key) && equal(a[key], b[key]))
}

function empty(value) {
  if (typeof value === 'string') return !value.trim()
  if (value && typeof value === 'object') return Object.values(value).every(empty)
  return value == null
}

function combine(first, rest) {
  const out = []
  for (const item of [...first, ...rest]) {
    if (empty([item.doc.resume, item.doc.letter, item.doc.shelf]) || out.some(other => equal(other.doc, item.doc))) continue
    out.push(item)
    if (out.length === COPIES) break
  }
  return out
}

function matches(value, example) {
  if (Array.isArray(example)) return Array.isArray(value)
  if (record(example)) return record(value)
  if (example === null) return value === null
  return typeof value === typeof example
}

export function openStore({ storage, key = 'resume', now = Date.now, tab = randomId(), clean, blankDoc }) {
  const keptKey = key + '.kept'
  const blank = blankDoc()
  const past = [], future = [], listeners = new Set()
  let doc = copy(blank), state = 'saved', rev = 0, known = null
  let pending = [], cached = [], lastLabel = '', lastTime = 0

  function notify(reason) {
    for (const fn of listeners) fn(reason)
  }

  function setState(next) {
    if (next === state) return
    state = next
    notify('state')
  }

  function readDoc(value) {
    if (!record(value) || !record(own(value, 'resume')) ||
        !matches(own(value, 'look'), blank.look)) invalid()
    for (const [field, example] of Object.entries(blank.resume)) {
      const given = own(value.resume, field)
      if (!(given === undefined && LATER.has(field)) && !matches(given, example)) invalid() // missing: from an older version, clean() fills it in
    }
    const result = clean(value)
    if (!record(result) || !record(own(result, 'resume')) || !Object.hasOwn(result, 'look')) invalid()
    return copy(result)
  }

  function readRecord(text) {
    try {
      const item = parse(text)
      if (!record(item) || own(item, 'version') !== VERSION ||
          !Number.isSafeInteger(own(item, 'rev')) || item.rev < 0 ||
          typeof own(item, 'tab') !== 'string' || !item.tab ||
          !Number.isFinite(own(item, 'savedAt'))) return null
      return { rev: item.rev, tab: item.tab, savedAt: item.savedAt, doc: readDoc(own(item, 'doc')) }
    } catch {
      return null
    }
  }

  function readCopies() {
    const text = storage.getItem(keptKey)
    let items
    try { items = parse(text) } catch { items = [] }
    const out = []
    if (Array.isArray(items)) {
      for (const item of items) {
        if (!record(item) || !Number.isFinite(own(item, 'savedAt')) ||
            typeof own(item, 'why') !== 'string') continue
        try {
          out.push({ savedAt: item.savedAt, why: item.why, doc: readDoc(own(item, 'doc')) })
        } catch {
          continue
        }
      }
    }
    cached = combine(out, [])
    return cached
  }

  function kept() {
    try { readCopies() } catch { setState('off') }
    return copy(combine(pending, cached))
  }

  function keep(previous, why, savedAt) {
    if (empty([previous.resume, previous.letter, previous.shelf]) || equal(previous, doc)) return
    pending = combine([{ savedAt, why, doc: previous }], pending)
  }

  function fitCopies(items) {
    const list = items.slice()
    while (list.length) {
      try {
        storage.setItem(keptKey, JSON.stringify(list))
        cached = list
        return list
      } catch (error) {
        if (!quota(error)) throw error
        list.pop()
      }
    }
    storage.removeItem(keptKey)
    cached = []
    return cached
  }

  // Never remove the current record to make room for its replacement.
  function put(name, text) {
    let copies
    for (;;) {
      try {
        storage.setItem(name, text)
        return
      } catch (error) {
        if (!quota(error)) throw error
        copies ??= readCopies()
        if (!copies.length) throw error
        copies = fitCopies(copies.slice(0, -1))
      }
    }
  }

  function preserveBroken(text) {
    const base = key + '.broken'
    let name = base, index = 0
    for (;;) {
      const previous = storage.getItem(name)
      if (previous === text) return
      if (previous === null) {
        put(name, text)
        return
      }
      name = base + '.' + ++index
    }
  }

  function start() {
    try {
      const text = storage.getItem(key)
      if (text === null) return
      const item = readRecord(text)
      if (item) {
        doc = item.doc
        rev = item.rev
      } else {
        preserveBroken(text)
      }
      known = text
    } catch (error) {
      setState(quota(error) ? 'full' : 'off')
    }
  }

  function write(savedAt) {
    let result = 'saved'
    try {
      const text = storage.getItem(key)
      let latest = rev
      if (text !== null && text !== known) {
        const other = readRecord(text)
        if (!other) {
          preserveBroken(text)
        } else {
          latest = Math.max(latest, other.rev)
          if (other.tab !== tab) keep(other.doc, 'other-tab', other.savedAt)
        }
      }

      const wanted = pending.length ? combine(pending, readCopies()) : []
      const count = wanted.length ? fitCopies(wanted).length : 0
      pending = []
      const next = JSON.stringify({ version: VERSION, rev: latest + 1, tab, savedAt, doc })
      put(key, next)
      known = next
      rev = latest + 1

      // A smaller replacement can leave room for copies that did not fit before.
      if (count < wanted.length) fitCopies(wanted)
    } catch (error) {
      result = quota(error) ? 'full' : 'off'
    }
    setState(result)
  }

  function remember() {
    past.push(doc)
    if (past.length > HISTORY) past.shift()
    future.length = 0
    lastLabel = ''
  }

  function change(next, label = '') {
    const value = copy(next), time = now()
    const elapsed = time - lastTime
    if (!label || label !== lastLabel || elapsed < 0 || elapsed >= JOIN_MS) remember()
    doc = value
    lastLabel = label
    lastTime = time
    write(time)
    notify('change')
  }

  function move(from, to, reason) {
    if (!from.length) return
    to.push(doc)
    doc = from.pop()
    lastLabel = ''
    write(now())
    notify(reason)
  }

  function replace(next, why = 'replace') {
    const value = copy(next), previous = doc, time = now()
    remember()
    doc = value
    keep(previous, why, time)
    write(time)
    notify('replace')
  }

  function heard(event) {
    if (!event) return
    if (event.key !== key && !(event.key === null && event.newValue === null)) return
    const text = event.newValue
    if (text === null) {
      write(now())
      return
    }
    if (typeof text !== 'string' || text === known) return
    const item = readRecord(text)
    if (!item || item.tab === tab || item.rev < rev) return
    if (item.rev === rev) {
      // Two writers can read the same revision before either finishes saving.
      try {
        if (storage.getItem(key) !== text) return
      } catch {
        setState('off')
        return
      }
    }
    remember()
    doc = item.doc
    rev = item.rev
    known = text
    setState('saved')
    notify('other-tab')
  }

  function backup(value = doc) {
    return JSON.stringify({ app: APP, version: VERSION, savedAt: now(), doc: value })
  }

  function openBackup(text) {
    if (typeof text !== 'string') invalid()
    if (text.length > MAX_BYTES || new TextEncoder().encode(text).length > MAX_BYTES) {
      throw new Error('The backup file must be 4,000 KB or smaller')
    }
    let file
    try { file = parse(text) } catch { invalid() }
    if (!record(file)) invalid()
    const app = own(file, 'app'), version = own(file, 'version')
    if (app !== undefined && app !== APP) invalid()
    if (Number.isInteger(version) && version > VERSION) newer()
    if (version !== VERSION) invalid()

    let value
    try {
      if (app === APP) {
        if (!Number.isFinite(own(file, 'savedAt'))) invalid()
        value = readDoc(own(file, 'doc'))
      } else {
        value = readDoc({ resume: load(text), look: copy(blank.look) })
      }
    } catch {
      invalid()
    }
    replace(value, 'backup')
  }

  start()
  return {
    get doc() { return copy(doc) },
    get state() { return state },
    get canUndo() { return past.length > 0 },
    get canRedo() { return future.length > 0 },
    change,
    undo() { move(past, future, 'undo') },
    redo() { move(future, past, 'redo') },
    subscribe(fn) {
      listeners.add(fn)
      return () => listeners.delete(fn)
    },
    heard,
    replace,
    kept,
    backup,
    openBackup,
  }
}
