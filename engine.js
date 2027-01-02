// Every game draws on a 600-unit square, regardless of screen density.
export function mount(game, create, { $, audio, read, write }) {
  const canvas = $('canvas'), c = canvas.getContext('2d')
  c.setTransform(2, 0, 0, 2, 0, 0)
  canvas.setAttribute('aria-label', game.name + ' game board')
  const events = new AbortController()
  const on = (target, name, fn) => target.addEventListener(name, fn, { signal: events.signal })
  const keys = new Set(), fresh = new Map()
  const record = 'best-' + game.id
  let solo = game.genre === 'Board', botTimer
  $('#modes').hidden = !solo
  function setMode(value) {
    if (solo === value) return
    solo = value
    reset()
  }
  $('#solo').onclick = () => setMode(true)
  $('#duo').onclick = () => setMode(false)
  let best = read(record, 0), state, phase, frame, last, gesture

  function rect(x, y, w, h, color, radius = 0) {
    c.fillStyle = color
    if (!radius) return c.fillRect(x, y, w, h)
    c.beginPath()
    c.roundRect(x, y, w, h, radius)
    c.fill()
  }
  function dot(x, y, r, color) {
    c.fillStyle = color
    c.beginPath()
    c.arc(x, y, r, 0, 2 * Math.PI)
    c.fill()
  }
  function label(text, x, y, size, color = '#fff', font = 'Jersey, monospace') {
    c.font = size + 'px ' + font
    c.fillStyle = color
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillText(text, x, y)
  }
  function sky(...colors) {
    const gradient = c.createLinearGradient(0,0,0,600)
    colors.forEach((color,i) => gradient.addColorStop(i / (colors.length - 1), color))
    rect(0,0,600,600,gradient)
  }
  function sprite(rows, palette, x, y, unit) {
    const left = Math.round(x - unit * rows[0].length / 2)
    const top = Math.round(y - unit * rows.length / 2)
    rows.forEach((row,j) => {
      for (let i=0; i<row.length; i++) {
        if (palette[row[i]]) rect(left + i*unit, top + j*unit, unit, unit, palette[row[i]])
      }
    })
  }
  function status(text) {
    if ($('#status').textContent !== text) $('#status').textContent = text
  }
  function score(points) {
    if (points > best) {
      best = points
      write(record, best)
    }
    $('#best').textContent = 'Personal best · ' + best.toLocaleString()
  }
  function show(mode, text, action) {
    cancelAnimationFrame(frame)
    if (mode !== 'ended') audio.release()
    keys.clear()
    fresh.clear()
    gesture = null
    phase = mode
    $('#overlay').hidden = false
    $('#message').textContent = text
    $('#start').textContent = action
    $('#pause').disabled = true
    $('#start').focus({ preventScroll: true })
  }
  function end(text, points, action = 'Play again') {
    if (points !== undefined) score(points)
    audio.motorOff()
    show('ended', text, action)
  }
  const api = { c, rect, dot, label, sky, sprite, keys, effect:audio.effect, motor:audio.motor, status, score, end, read, write }
  function draw() {
    c.save()
    state.draw()
    c.restore()
    if (solo) scheduleBot()
  }
  function scheduleBot() {
    clearTimeout(botTimer)
    if (phase === 'running' && solo && state.botTurn?.()) {
      botTimer = setTimeout(() => {
        if (phase !== 'running') return
        state.think()
        draw()
      }, 490)
    }
  }
  function tick(t) {
    if (phase !== 'running') return
    // Slow frames still advance the game clock. Keep each collision step under
    // 40 ms and cap catch-up at 100 ms so a long stall cannot skip a hazard.
    const elapsed = Math.max(0, Math.min((t - last) / 1000, .1))
    last = t
    const steps = Math.ceil(elapsed / .04)
    for (let i=0; i<steps && phase==='running'; i++) {
      state.update(elapsed/steps)
      // A short tap can begin and end between frames. Let movement see it once.
      for (const [k,held] of fresh) if (!held) keys.delete(k)
      fresh.clear()
    }
    draw()
    if (phase === 'running') frame = requestAnimationFrame(tick)
  }
  function run() {
    phase = 'running'
    $('#overlay').hidden = true
    $('#pause').disabled = false
    canvas.focus({ preventScroll:true })
    if (game.id === 'starbreak') audio.effect('warp')
    last = performance.now()
    if (state.update) frame = requestAnimationFrame(tick)
    else scheduleBot()
  }
  function pause() {
    if (phase === 'running') show('paused', 'Paused', 'Resume')
  }
  function reset(preview = false) {
    audio.stop()
    cancelAnimationFrame(frame)
    keys.clear()
    fresh.clear()
    gesture = null
    phase = 'loading'
    $('#solo').setAttribute('aria-pressed', solo)
    $('#duo').setAttribute('aria-pressed', !solo)
    state = create(api, solo)
    draw()
    $('#leave').textContent = 'Back to arcade'
    $('#reset').hidden = false
    $('#pause').hidden = !state.update
    if (game.genre !== 'Board' && game.id !== 'meet') score(0)
    if (preview && game.live) show('ready', game.name, 'Start game')
    else run()
  }
  $('#pause').onclick = pause
  $('#reset').onclick = () => {
    if (phase === 'ended' || phase === 'ready') return reset()
    if (phase === 'reset') return
    show('reset', 'Restart game?', 'Restart')
    $('#leave').textContent = 'Cancel'
  }
  $('#leave').onclick = e => {
    if (phase === 'reset') {
      e.preventDefault()
      $('#leave').textContent = 'Back to arcade'
      run()
    }
  }
  $('#start').onclick = () => {
    $('#leave').textContent = 'Back to arcade'
    if (phase === 'ended' || phase === 'reset') reset()
    else run()
  }
  function press(key) {
    if (phase !== 'running') return
    if (solo && state.botTurn?.()) return
    if (state.update) fresh.set(key,true)
    keys.add(key)
    state.key?.(key)
    if (!state.update) draw()
  }
  function release(key) {
    if (fresh.has(key)) fresh.set(key,false)
    else keys.delete(key)
  }
  reset(true)
  for (const [key, text] of Object.entries(state.controls || {})) {
    const b = document.createElement('button')
    b.textContent = text
    b.setAttribute('aria-label', /[a-z]/i.test(text) ? text : key)
    b.onpointerdown = event => {
      event.preventDefault()
      canvas.focus({ preventScroll:true })
      b.setPointerCapture(event.pointerId)
      press(key)
    }
    b.onlostpointercapture = () => release(key)
    b.onclick = event => { if (!event.detail) { press(key); release(key) } }
    $('#controls').append(b)
  }
  on(window, 'keydown', e => {
    if ($('#downloads').open || e.altKey || e.ctrlKey || e.metaKey) return
    if (e.key === 'Escape') {
      if (phase === 'paused') run()
      else pause()
      return
    }
    if (!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' ','Enter'].includes(e.key)) return
    if (phase !== 'running' || (e.target !== canvas && [' ','Enter'].includes(e.key))) return
    e.preventDefault()
    if (!e.repeat) press(e.key)
  })
  on(window, 'keyup', e => release(e.key))
  on(window, 'blur', () => { keys.clear(); fresh.clear(); if (game.live) pause() })
  on(document, 'visibilitychange', () => { if (document.hidden && state.update) pause() })
  function point(event) {
    const bounds = canvas.getBoundingClientRect()
    return [(event.clientX - bounds.left) * 600 / bounds.width, (event.clientY - bounds.top) * 600 / bounds.height]
  }
  on(canvas, 'pointerdown', e => {
    if (!e.isPrimary || phase !== 'running') return
    canvas.focus({ preventScroll:true })
    if (solo && state.botTurn?.()) return
    canvas.setPointerCapture(e.pointerId)
    gesture = point(e)
    state.aim?.(...gesture)
  })
  function swipe(x,y) {
    const dx=x-gesture[0], dy=y-gesture[1]
    if (!state.swipe || Math.max(Math.abs(dx),Math.abs(dy))<24) return false
    const dir = Math.abs(dx)>Math.abs(dy) ? (dx<0?'Left':'Right') : (dy<0?'Up':'Down')
    state.swipe('Arrow'+dir, ...gesture)
    gesture = null
    return true
  }
  on(canvas, 'pointermove', e => {
    if (!e.isPrimary || !gesture) return
    const [x,y] = point(e)
    // Runners need the action as soon as the thumb moves, even before lift-off.
    if (state.instantSwipe && swipe(x,y)) return
    state.aim?.(x,y)
  })
  on(canvas, 'pointercancel', e => { if (e.isPrimary) gesture = null })
  on(canvas, 'pointerup', e => {
    if (!gesture || !e.isPrimary || phase !== 'running' || (solo && state.botTurn?.())) return
    const [x,y] = point(e)
    if (!swipe(x,y) && x>=0 && y>=0 && x<600 && y<600) state.tap?.(x,y)
    gesture = null
    if (!state.update) draw()
  })
  return { pause, destroy() {
    audio.release()
    events.abort()
    for (const id of ['solo','duo','pause','reset','start','leave']) $('#'+id).onclick = null
    clearTimeout(botTimer)
    cancelAnimationFrame(frame)
    $('#leave').textContent = 'Back to arcade'
    c.clearRect(0,0,600,600)
  }}
}
