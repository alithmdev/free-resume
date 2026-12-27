// Runs before the first paint: somebody who has a resume here goes straight to it, everybody else sees the first page.
{ const r = document.documentElement; let has = false, view = 'write', ask = /[?&]motion=(on|off)/.exec(location.search)?.[1]
  try { has = !!localStorage.getItem('alithm.resume') || location.hash.startsWith('#r='); view = sessionStorage.view || view ; ask ? localStorage.setItem('alithm.motion', ask) : ask = localStorage.getItem('alithm.motion') } catch { /* storage is off */ }
  // Animations switched off on this device: nothing moves by itself, only when you do something.
  const calm = ask ? ask === 'off' : matchMedia('(prefers-reduced-motion:reduce)').matches
  // A front page stays a front page. Somebody who has a resume here can put it into that design.
  const front = 'front' in r.dataset
  r.className = `${has && !front ? 'has' : 'new'}${has && front ? ' back' : ''} view-${front ? 'write' : view}${calm ? ' calm' : ''}` }
