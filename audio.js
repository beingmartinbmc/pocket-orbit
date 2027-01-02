// Local Web Audio effects. A gesture unlocks the context even on deep-linked games.
function arcadeSound(enabled, notify) {
  let context, output, noise, engine, previousType
  let warned = false
  const Audio = window.AudioContext || window.webkitAudioContext
  function blocked() {
    if (!warned) notify('Audio could not start. Tap the speaker off and back on to retry.')
    warned = true
  }
  function unlock() {
    if (!enabled) return
    if (!Audio) return blocked()
    if (context?.state === 'closed') release()
    if (!context) {
      // WebKit can mute an ambient Web Audio graph with the iPhone ringer.
      // Select the media route before opening the device on a game gesture.
      if (navigator.audioSession) {
        const session = navigator.audioSession
        try {
          previousType = session.type
          session.type = 'playback'
        } catch { previousType = undefined }
      }
      try { context = new Audio() }
      catch { release(); return blocked() }
      output = context.createGain()
      output.gain.value = .72
      output.connect(context.destination)
      noise = context.createBuffer(1, context.sampleRate, context.sampleRate)
      const samples = noise.getChannelData(0)
      for (let i=0; i<samples.length; i++) samples[i] = Math.random()*2-1
    }
    if (context.state !== 'running') {
      const pending = context
      pending.resume().catch(() => {
        if (pending === context && pending.state !== 'running') blocked()
      })
    }
  }
  const active = new Set()
  function play(source, at, duration) {
    active.add(source)
    source.onended = () => active.delete(source)
    source.start(at)
    if (duration) source.stop(at+duration)
  }
  function stop() {
    for (const source of active) source.stop()
    active.clear()
    engine = null
  }
  function release() {
    stop()
    if (context && context.state !== 'closed') context.close().catch(()=>{})
    context = output = noise = undefined
    if (previousType !== undefined) {
      try { navigator.audioSession.type = previousType }
      catch { /* Some embedded browsers only allow changes during a tap. */ }
      previousType = undefined
    }
  }
  function motorOff() {
    if (!engine) return
    for (const part of engine.parts) part.stop()
    engine = null
  }
  function toggle(on) {
    enabled = on
    warned = false
    if (on) unlock()
    else release()
  }
  // Sweeping filtered noise makes wind, impacts and other non-pitched sounds.
  function effect(name) {
    if (!enabled || !context) return
    const now = context.currentTime
    function sweep(type, from, to, duration, volume, delay=0, attack=.006) {
      const at = now+delay
      const level = context.createGain()
      level.gain.setValueAtTime(0,at)
      level.gain.linearRampToValueAtTime(volume,at+attack)
      level.gain.exponentialRampToValueAtTime(.0001,at+duration)
      level.connect(output)
      let source, pitch
      if (type==='noise') {
        source=context.createBufferSource()
        source.buffer=noise
        const filter=context.createBiquadFilter()
        filter.type='bandpass'
        filter.Q.value=.85
        source.connect(filter).connect(level)
        pitch=filter.frequency
      } else {
        source=context.createOscillator()
        source.type=type
        source.connect(level)
        pitch=source.frequency
      }
      pitch.setValueAtTime(from,at)
      pitch.exponentialRampToValueAtTime(to,at+duration)
      play(source,at,duration+.01)
    }
    const wind = (...args) => sweep('noise',...args)
    const ping = (...args) => sweep('sine',...args)
    const chip = (...args) => sweep('square',...args)
    switch (name) {
      case 'rail': wind(260,2500,.42,.34,0,.14); wind(2200,160,.6,.42,.22,.1); break
      case 'slide': wind(3300,420,.28,.32); wind(410,100,.2,.17,.06); break
      case 'bat': wind(3900,300,.12,.51); ping(350,145,.13,.31); ping(990,820,.08,.13); break
      case 'harvest': wind(1600,160,.36,.38); ping(410,1750,.4,.3); ping(770,2240,.4,.18,.09); break
      case 'flap': wind(900,3400,.12,.26); sweep('triangle',590,920,.105,.14); break
      case 'sling': sweep('triangle',270,740,.13,.25); wind(3200,450,.27,.36,.04); break
      case 'timber': wind(3700,480,.17,.48); ping(215,90,.12,.26); wind(1800,700,.09,.29,.07); break
      case 'chomp': chip(510,205,.08,.08); ping(240,460,.1,.17,.06); break
      case 'bell': ping(1650,1590,.6,.19); ping(2220,2210,.49,.12,.08); break
      case 'shutter': wind(5100,640,.07,.7); wind(3300,900,.1,.55,.085); ping(425,100,.08,.24); break
      case 'flipper': wind(1600,320,.07,.31); ping(280,85,.09,.23); break
      case 'bumper': chip(420,780,.06,.07); ping(1180,920,.25,.18); break
      case 'laser': sweep('sawtooth',1100,110,.14,.055); break
      case 'warp':
        wind(220,5600,.68,.55,0,.24)
        wind(4400,190,.62,.42,.22,.07)
        sweep('triangle',90,840,.46,.13,0,.1)
        break
      case 'pass': wind(2200,110,.38,.4,0,.08); break
      case 'explosion': case 'crash':
        wind(2400,80,.69,.8)
        ping(155,34,.49,.44)
        if (name==='crash') wind(4600,700,.45,.42,.14)
        break
      case 'jump': chip(290,1030,.19,.085); break
      case 'coin': ping(940,1170,.09,.21); ping(1450,1650,.18,.14,.055); break
      case 'stomp': chip(175,50,.15,.14); wind(750,180,.13,.35); break
      case 'hurt': sweep('sawtooth',330,42,.33,.15); break
      case 'power': sweep('triangle',240,1620,.45,.32); break
      case 'drop': ping(220,72,.16,.34); wind(450,150,.15,.32); break
      case 'merge': ping(270,1320,.26,.31); ping(490,1450,.19,.15,.085); break
      case 'pop': ping(540,1900,.11,.24); ping(810,2250,.12,.2,.045); wind(3250,1100,.07,.17); break
      case 'invalid': sweep('triangle',180,105,.13,.26); break
      case 'dice':
        for (let i=0;i<6;i++) {
          wind(3500,880,.065,.4,i*.046)
          ping(560+(i%3)*145,250,.045,.17,i*.046)
        }
        break
      case 'pawn': ping(735,360,.12,.24); break
      case 'capture': wind(1600,320,.18,.5); ping(355,110,.16,.34); break
      case 'chess': wind(2300,790,.09,.53); ping(390,245,.084,.29); break
      case 'check': ping(690,650,.38,.21); ping(1400,1380,.3,.13); break
      case 'gun': wind(5300,210,.38,.75); ping(230,48,.22,.31); break
      case 'step': wind(1250,200,.075,.21); ping(115,65,.068,.095); break
      case 'throw': wind(300,2900,.25,.45,0,.075); wind(2100,400,.35,.32,.07); break
      case 'cheer': wind(700,1450,.95,.39,0,.2); wind(1300,660,.92,.32,.25,.13); break
      case 'on': ping(500,880,.14,.2); break
    }
  }
  function motor(speed) {
    if (!enabled || !context) return
    const now = context.currentTime
    if (!engine) {
      const intake = context.createBiquadFilter()
      intake.type='lowpass'
      const level = context.createGain()
      level.gain.setValueAtTime(0,now)
      level.gain.linearRampToValueAtTime(.19,now+.18)
      intake.connect(level).connect(output)
      const parts = ['sawtooth','triangle'].map(type => {
        const part = context.createOscillator()
        part.type = type
        part.frequency.value = 45
        part.connect(intake)
        play(part,now)
        return part
      })
      engine = { parts, intake, started:now }
    }
    // Rise through the rev range, then dip briefly at each gear change.
    const gear = Math.max(0, Math.min(.999,speed))*4
    const throttle = 1-Math.exp(-3*(now-engine.started))
    const rpm = 44 + throttle*(25 + 52*(gear%1) + 6*Math.floor(gear)) + 2*Math.sin(now*14)
    engine.intake.frequency.setTargetAtTime(rpm*5,now,.045)
    engine.parts[0].frequency.setTargetAtTime(rpm,now,.055)
    engine.parts[1].frequency.setTargetAtTime(rpm*2.025,now,.055)
  }
  return { effect, motor, motorOff, unlock, stop, release, toggle }
}
