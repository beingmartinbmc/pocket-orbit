const $ = selector => document.querySelector(selector)
const paths = {
  pad: 'M7 6h10q3 0 4 5l1 6q-1 5-5 1l-2-2H9l-2 2q-4 4-5-1l1-6q1-5 4-5ZM6 11h4m-2-2v4m7-1h.1M18 10h.1',
  heart: 'M12 21 3.6 13a6 6 0 0 1 8.4-8 6 6 0 0 1 8.4 8Z',
  plane: 'm2 14 8 1 9-11q4-3 2 2l-6 8 2 7-2 1-4-6-5 3v2l-1 1-1-4-3-3z',
  left: 'm14 6-6 6 6 6', right: 'm10 6 6 6-6 6', play: 'M5 3v18l16-9z',
  volume: 'M3 9v6h4l5 4V5L7 9zm12 0q3 3 0 6m3-9q6 6 0 12',
  mute: 'M3 9v6h4l5 4V5L7 9zm13 1 5 5m0-5-5 5',
  star: 'M10 1h4v5h2v2h7v4h-3v3h-2v3h2v5h-4v-2h-2v-2h-4v2H8v2H4v-5h2v-3H4v-3H1V8h7V6h2Z',
  alien: 'M5 3h2v2H5zm12 0h2v2h-2zM7 5h2v2H7zm8 0h2v2h-2zM5 7h14v2h2v2h2v7h-2v-5h-2v5H5v-5H3v5H1v-7h2V9h2zm2 4v3h2v-3zm8 0v3h2v-3zM5 18h3v2H5zm11 0h3v2h-3z',
  download: 'M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4', check: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM7.5 12l3 3 6-6',
  close: 'm6 6 12 12M6 18 18 6', pause: 'M8 5v14m8-14v14',
  reset: 'M3 11a9 9 0 1 1 2 7M3 4v7h7', arrow: 'M5 12h14m-6-6 6 6-6 6'
}
function icon(name) {
  const solid = ['star','play','alien'].includes(name)
  return '<svg aria-hidden="true" viewBox="0 0 24 24" class="' + (name === 'check' ? 'ready' : '') +
    '" fill-rule="evenodd" stroke-linejoin="round" stroke-linecap="round" ' +
    (solid ? 'fill="currentColor"' : 'fill="none" stroke="currentColor" stroke-width="2"') +
    '><path d="' + paths[name] + '"/></svg>'
}
document.querySelectorAll('[data-icon]').forEach(el => el.innerHTML = icon(el.dataset.icon))
$('#offline').setAttribute('aria-label', 'Play offline')

function read(key, fallback) {
  try { return JSON.parse(localStorage.getItem(cachePrefix + key)) ?? fallback }
  catch { return fallback }
}
function write(key, value) {
  try { localStorage.setItem(cachePrefix + key, JSON.stringify(value)) }
  catch { notify('Storage unavailable. Changes will last for this visit only.') }
}
let toastTimer
function notify(message) {
  clearTimeout(toastTimer)
  $('#toast').textContent = message
  $('#toast').hidden = false
  toastTimer = setTimeout(() => $('#toast').hidden = true, 4000)
}
let sound = read('sound', true)
const audio = arcadeSound(sound, notify)
for (const type of ['pointerdown','pointerup','touchend','keydown','click']) {
  window.addEventListener(type, event => {
    if ($('#player').hidden || $('#downloads').open) return
    if (type === 'pointerdown' && event.pointerType !== 'mouse') return
    if (event.target.closest?.('canvas, #controls, #start, #reset, #leave') ||
        (type === 'keydown' && event.key === 'Escape')) audio.unlock()
  }, { capture:true, passive:true })
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) audio.release()
})
window.addEventListener('pagehide', audio.release)
function renderSound() {
  for (const button of [$('#sound'), $('#game-sound')]) {
    button.innerHTML = icon(sound ? 'volume' : 'mute')
    button.setAttribute('aria-pressed', sound)
    button.title = sound ? 'Mute sound' : 'Enable sound'
  }
}
$('#sound').onclick = $('#game-sound').onclick = () => {
  sound = !sound
  write('sound', sound)
  renderSound()
  audio.toggle(sound)
  if (sound) {
    audio.effect('on')
    if ($('#player').hidden) setTimeout(() => {
      if ($('#player').hidden) audio.release()
    }, 350)
  }
}
renderSound()

const byId = id => games.find(g => g.id === id)
const favorites = new Set(read('favorites', []))
let category = 'All', featured = 0
const highlights = ['metro', 'relic', 'starbreak', 'acorn', 'puffwing', 'mecha', 'karts', 'cove', 'hop']
function heart(button, game) {
  button.innerHTML = icon('heart')
  button.dataset.game = game.id
  button.setAttribute('aria-label', 'Favorite ' + game.name)
  button.setAttribute('aria-pressed', favorites.has(game.id))
  button.onclick = () => {
    if (favorites.has(game.id)) favorites.delete(game.id)
    else favorites.add(game.id)
    write('favorites', [...favorites])
    document.querySelectorAll('[data-game="' + game.id + '"]').forEach(el => el.setAttribute('aria-pressed', favorites.has(game.id)))
    if (location.hash === '#favorites') renderCards()
  }
}
function feature(index) {
  featured = (index + highlights.length) % highlights.length
  const game = byId(highlights[featured])
  $('#cover').src = 'assets/' + (game.id === 'starbreak' ? 'hero' : game.id) + '.webp'
  $('#cover').classList.toggle('alt', game.id !== 'starbreak')
  $('.feature h1').textContent = game.name
  $('.feature h1').classList.toggle('long', game.name.length > 10)
  $('.feature p').textContent = game.intro
  $('#play').href = '#' + game.id
  heart($('.feature .heart'), game)
  Array.from($('#dots').children).forEach((b, i) => b.toggleAttribute('aria-current', i === featured))
}
highlights.forEach((id,i) => {
  const button = document.createElement('button')
  button.setAttribute('aria-label', 'Feature ' + byId(id).name)
  button.onclick = () => feature(i)
  $('#dots').append(button)
})
$('#prev').onclick = () => feature(featured - 1)
$('#next').onclick = () => feature(featured + 1)
feature(0)

for (const genre of ['All', '’90s', 'Chinese', 'Action', 'Sports', 'Racing', 'Puzzle', 'Board']) {
  const button = document.createElement('button')
  button.textContent = genre
  button.onclick = () => { category = genre; renderCards() }
  $('#filters').append(button)
}
function renderCards() {
  const fav = location.hash === '#favorites'
  $('#hero').hidden = fav
  $('#heading').textContent = fav ? 'Favorites' : category === '’90s' ? '’90s arcade' : category === 'Chinese' ? 'Chinese games' : 'All games'
  for (const button of $('#filters').children) button.setAttribute('aria-pressed', button.textContent === category)
  $('#cards').replaceChildren()
  for (const game of games) {
    if (fav && !favorites.has(game.id)) continue
    if (category === '’90s' && !game.retro || category === 'Chinese' && !game.chinese) continue
    if (!['All','’90s','Chinese'].includes(category) && game.genre !== category) continue
    const card = document.createElement('article')
    card.innerHTML = '<a href="#' + game.id + '"><img alt="" src="assets/' + game.id +
      '.webp"><div class="meta"><div><b>' + game.name + '</b><small>' + game.type +
      '</small></div><span class="mark" data-id="' + game.id + '"></span></div></a><button class="heart"></button>'
    heart(card.querySelector('button'), game)
    $('#cards').append(card)
  }
  $('#empty').hidden = !!$('#cards').childElementCount
  $('#empty').textContent = category === 'All' ? 'Tap a heart to add a game to your favorites.' : 'No favorites in this collection yet.'
  updateOffline()
}

let cache, saved = new Set(), busy = false, offlineError = ''
const support = 'serviceWorker' in navigator && 'caches' in window
async function initialize() {
  try {
    if (!support) throw Error()
    const registration = await navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' })
    if (!registration.active) {
      await Promise.race([
        navigator.serviceWorker.ready,
        new Promise((_, reject) => setTimeout(reject, 15000))
      ])
    }
    cache = await caches.open(cacheName)
    await checkSaved()
  } catch {
    offlineError = 'Offline storage unavailable. Try a regular browser tab on HTTPS or localhost.'
    updateOffline()
  }
}
async function checkSaved() {
  if (!cache) return
  const paths = new Set((await cache.keys()).map(r => r.url))
  const has = path => paths.has(new URL(path, location.href).href)
  let complete = shell.every(has)
  if (!complete && navigator.onLine) {
    try {
      await cache.addAll(shell.filter(path => !has(path)))
      complete = true
    } catch { /* Keep existing games playable until a connection is available. */ }
  }
  saved = new Set(complete ? games.filter(g => has(gameFile(g.id))).map(g => g.id) : [])
  offlineError = complete ? '' : 'Arcade files missing. Reconnect and reload to repair.'
  updateOffline()
}
function updateOffline() {
  document.querySelectorAll('.mark').forEach(mark => {
    const ready = saved.has(mark.dataset.id)
    mark.innerHTML = icon(ready ? 'check' : 'arrow')
    mark.title = ready ? 'Ready offline' : navigator.onLine ? 'Play' : 'Connect to save this game'
    mark.closest('article').classList.toggle('unavailable', !ready && !navigator.onLine)
  })
  const ready = saved.has(location.hash.slice(1))
  $('#stored').classList.toggle('ready', ready)
  $('#stored').innerHTML = ready ? icon('check') + 'Ready offline' : icon('plane') + 'Offline options'
  for (const button of $('#files').querySelectorAll('button')) {
    const done = saved.has(button.dataset.id)
    button.disabled = busy || done || !cache
    button.classList.toggle('ready', done)
    button.innerHTML = done ? icon('check') + 'Ready offline' : icon('download') + 'Save'
  }
  $('#progress').textContent = offlineError || (cache ? saved.size + ' of ' + games.length + ' games ready offline' : 'Preparing offline storage…')
  $('#save-all').disabled = !cache || busy || saved.size === games.length
  $('#save-all').textContent = busy ? 'Saving…' : saved.size === games.length ? 'All games ready offline' : 'Save all games'
}
async function save(list) {
  await initialized
  if (!cache) return
  busy = true
  updateOffline()
  try {
    const missing = list.filter(g => !saved.has(g.id))
    if (missing.length) await cache.addAll(missing.map(g => gameFile(g.id)))
    await checkSaved()
  } catch {
    offlineError = 'Could not save. Check your connection and free space, then try again.'
  } finally {
    busy = false
    updateOffline()
  }
}
for (const game of games) {
  const file = document.createElement('div')
  file.className = 'file'
  file.innerHTML = '<img src="assets/' + game.id + '.webp" alt="">' + game.name + '<button data-id="' + game.id + '" aria-label="Save ' + game.name + '"></button>'
  file.querySelector('button').onclick = () => save([game])
  $('#files').append(file)
}
$('#save-all').onclick = () => save(games)
$('#close').onclick = () => $('#downloads').close()
$('#offline').onclick = $('#stored').onclick = () => {
  session?.pause()
  $('#downloads').showModal()
  checkSaved()
}
window.addEventListener('beforeinstallprompt', event => {
  event.preventDefault()
  $('#install').hidden = false
  $('#install').onclick = async () => {
    await event.prompt()
    $('#install').hidden = true
  }
})
let initialized = initialize()
$('#retry').onclick = () => location.reload()

let session, routeId = 0, scroll = 0
async function route() {
  const current = ++routeId
  if (location.hash === '#dash') history.replaceState(null, '', '#meet')
  const game = byId(location.hash.slice(1))
  session?.destroy()
  session = null
  for (const a of document.querySelectorAll('nav a')) {
    const active = a.hash === (location.hash === '#favorites' ? '#favorites' : '#arcade')
    if (active) a.setAttribute('aria-current', 'page')
    else a.removeAttribute('aria-current')
  }
  document.title = (game?.name || 'Arcade') + ' · Pocket Orbit'
  if (!game) {
    const returning = !$('#player').hidden
    $('#player').hidden = true
    $('#library').hidden = false
    if (!returning) category = 'All'
    $('#back').href = location.hash === '#favorites' ? '#favorites' : '#arcade'
    renderCards()
    window.scrollTo(0, returning ? scroll : 0)
    return
  }
  scroll = window.scrollY
  $('#player').hidden = false
  $('#library').hidden = true
  window.scrollTo(0, 0)
  $('#title').textContent = game.name
  $('#instructions').textContent = game.help
  $('#status').textContent = 'Loading…'
  $('#controls').replaceChildren()
  $('#best').textContent = ''
  $('#overlay').hidden = true
  $('#retry').hidden = $('#pause').hidden = $('#reset').hidden = $('#modes').hidden = true
  updateOffline()
  save([game])
  try {
    const [{ mount }, { default: create }] = await Promise.all([import('./engine.js'), import(gameFile(game.id))])
    if (current === routeId) session = mount(game, create, { $, audio, read, write })
  } catch (error) {
    if (current !== routeId) return
    console.warn('Unable to open this game', error)
    $('#retry').hidden = false
    $('#status').textContent = 'Game unavailable. Connect to the internet and try again.'
    $('#pause').hidden = $('#reset').hidden = true
  }
}
window.addEventListener('hashchange', route)
window.addEventListener('online', () => {
  if (!cache) initialized = initialize()
  const game = byId(location.hash.slice(1))
  if (game) save([game])
  else checkSaved()
})
window.addEventListener('offline', () => {
  updateOffline()
  notify(saved.size + ' games ready offline')
})
route()
