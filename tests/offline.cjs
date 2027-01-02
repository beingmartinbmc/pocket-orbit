// Run against a project subpath, including offline deep links in a fresh tab.
const { chromium, webkit } = require('playwright')
const engine = process.argv.includes('--webkit') ? webkit : chromium
const assert = require('node:assert/strict')
const url = process.argv.slice(2).find(arg => arg !== '--webkit') || 'http://127.0.0.1:4178/pocket-orbit/'
const classics = ['mecha','jungle','patrol','fuse','dirt','karts','strikers','six',
  'gems','cove','mines','brick','coil','cheese','snap','pinball']
const ids = ['starbreak','chess','ludo','bloom','sugar','switchback','meet','hop','acorn','puffwing','metro','relic','xiangqi','gomoku','connect',...classics]

async function pause(page) {
  await page.tap('#pause')
  // Touch delivery can finish before the browser dispatches the button click.
  await page.getByRole('heading',{name:'Paused',exact:true}).waitFor({state:'visible'})
}

async function verify(browser) {
  const context = await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
  // Observe samples at the real Web Audio output, even on a headless runner.
  await context.addInitScript(() => {
    // Where the iPhone audio session API is missing, simulate it to check routing
    // as well as the waveform, which can be nonzero on a silent phone.
    if (!navigator.audioSession) {
      Object.defineProperty(navigator, 'audioSession', { value: { type: 'auto' } })
    }
    const connect = AudioNode.prototype.connect
    AudioNode.prototype.connect = function (target, ...args) {
      if (target === this.context.destination) {
        window.routeAtStartup = navigator.audioSession.type
        const meter = this.context.createAnalyser()
        meter.fftSize = 8192
        connect.call(this, meter)
        const data = new Float32Array(meter.fftSize)
        window.hasSound = () => {
          // A closed graph retains the analyser's last buffer, even after output stops.
          if (meter.context.state !== 'running') return false
          meter.getFloatTimeDomainData(data)
          return data.some(sample => Math.abs(sample) > .001)
        }
        setInterval(() => { if (window.hasSound()) window.heardSound = true },25)
      }
      return connect.call(this, target, ...args)
    }
  })
  const errors = []
  context.on('page', page => {
    page.on('pageerror', error => errors.push(error.message))
    page.setDefaultTimeout(12000)
  })
  const page = await context.newPage()
  await page.goto(url)
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null)
  await page.waitForFunction(n => document.querySelector('#progress').textContent.startsWith('0 of '+n+' '),ids.length)
  assert.equal(await page.locator('article').count(),ids.length)
  await page.tap('#filters button:text-is("’90s")')
  const filtered = await page.locator('article a').evaluateAll(links=>links.map(link=>link.hash.slice(1)))
  assert.deepEqual(new Set(filtered),new Set(classics))
  await page.tap('#filters button:text-is("Chinese")')
  assert.equal(await page.locator('article').count(),3)
  await page.tap('#filters button:text-is("All")')
  assert.equal(await page.getAttribute('#play','href'),'#metro')
  await page.tap('#next')
  assert.equal(await page.getAttribute('#play','href'),'#relic')
  await page.tap('#next')
  assert.equal(await page.getAttribute('#play','href'),'#starbreak')
  assert.equal(await page.getAttribute('#sound','aria-pressed'),'true')
  await page.setViewportSize({width:768,height:1024})
  assert.equal(await page.evaluate(()=>document.body.scrollWidth <= 768),true,'tablet carousel fits')
  await page.setViewportSize({width:390,height:844})
  await page.tap('#play')
  await page.waitForSelector('#stored.ready')
  await page.waitForSelector('#start')
  await page.tap('#start')
  assert.equal(await page.evaluate(() => window.routeAtStartup), 'playback')
  await pause(page)
  assert.equal(await page.evaluate(() => navigator.audioSession.type), 'auto')
  await page.close()
  await context.setOffline(true)
  const fresh = await context.newPage()
  await fresh.goto(url+'#starbreak')
  await fresh.waitForSelector('#start')
  await fresh.waitForSelector('#stored.ready')
  await fresh.tap('#back')
  await fresh.tap('article a[href="#chess"]')
  await fresh.waitForSelector('#retry')
  assert.equal(await fresh.isVisible('#modes'),false)
  await context.setOffline(false)
  await fresh.tap('#back')
  await fresh.tap('#offline')
  await fresh.tap('#save-all')
  await fresh.waitForFunction(n => document.querySelectorAll('.file button.ready').length===n,ids.length)
  await fresh.close()
  await context.setOffline(true)
  for (const id of ids) {
    const tab = await context.newPage()
    await tab.goto(url+'#'+id)
    await tab.waitForSelector('#stored.ready')
    await tab.waitForFunction(() => !['Loading…',''].includes(document.querySelector('#status').textContent))
    assert.equal(await tab.isVisible('#retry'),false,id)
    if (await tab.isVisible('#start')) await tab.tap('#start')
    const board = await tab.locator('canvas').boundingBox()
    async function tap(x,y) {
      await tab.touchscreen.tap(board.x+board.width*x/600,board.y+board.height*y/600)
    }
    async function swipe(x,y,dx,dy) {
      const pos=(x,y)=>({x:board.x+board.width*x/600, y:board.y+board.height*y/600})
      const from=pos(x,y), to=pos(x+dx,y+dy)
      if (engine===chromium) {
        const session=await context.newCDPSession(tab)
        const touch=(type,touchPoints)=>session.send('Input.dispatchTouchEvent',{type,touchPoints})
        await touch('touchStart',[from])
        await touch('touchMove',[to])
        if (id==='relic') await tab.waitForFunction(()=>window.heardSound)
        await touch('touchEnd',[])
        await session.detach()
      } else {
        await tab.mouse.move(from.x,from.y)
        await tab.mouse.down()
        await tab.mouse.move(to.x,to.y,{steps:3})
        await tab.mouse.up()
      }
    }
    if (id==='xiangqi' || id==='gomoku') {
      const move=async()=>{
        if (id==='xiangqi') { await tap(300,387); await tap(300,329) }
        else await tap(300,300)
      }
      await move()
      await tab.waitForFunction(()=>document.querySelector('#status').textContent.startsWith('Computer'))
      await tab.waitForFunction(s=>document.querySelector('#status').textContent===s,id==='xiangqi'?'Red to move':'Black to move')
      await tab.tap('#duo')
      await move()
      assert.equal(await tab.textContent('#status'),id==='xiangqi'?'Black to move':'White to move')
    } else if (id==='chess') {
      await tap(338,488)
      await tap(338,338)
      await tab.waitForFunction(() => document.querySelector('#status').textContent.includes('Computer'))
      await tab.waitForFunction(() => document.querySelector('#status').textContent==='White to move')
      await tab.tap('#duo')
      await tap(338,488)
      await tap(338,338)
      assert.equal(await tab.textContent('#status'),'Black to move')
    } else if (id==='ludo') {
      await tab.evaluate(() => { Math.random = () => 0.1 })
      await tap(300,560)
      await tab.waitForFunction(() => document.querySelector('#status').textContent.startsWith('Computer rolled'))
      await tab.tap('#duo')
      await tap(300,560)
      assert.match(await tab.textContent('#status'),/Blue/)
    } else {
      if (id==='metro' || id==='relic') {
        await swipe(300,390,0,-150)
        await swipe(300,230,0,140)
        await swipe(285,320,140,0)
        await swipe(370,320,-140,0)
        if (id==='metro') {
          await swipe(285,320,140,0)
          // The first barrier at 46 m catches anyone still in the middle lane.
          await tab.waitForFunction(()=>parseInt(document.querySelector('#status').textContent)>=50)
        } else {
          await swipe(300,390,0,-150)
          await tab.waitForFunction(()=>document.querySelector('#status').textContent.startsWith('Gate 2 · Slide · 3 HP'))
        }
      } else if (id==='connect') {
        await tap(511,33)
        assert.match(await tab.textContent('#status'),/gold pair/)
      } else if (id==='six') {
        await tab.tap('#controls button:text-is("Mode")')
        assert.match(await tab.textContent('#status'),/Nets/)
        await swipe(390,335,-116,0)
        await tab.waitForFunction(()=>document.querySelector('#status').textContent.includes(' off 1 ball'))
      } else if (id==='bloom') {
        await tap(538,97)
        await tap(170,220)
        await tap(280,240)
      } else if (id==='acorn') {
        // Hit the bottom support so a surviving crate cannot clip the second shot.
        await tap(443,480)
        await tab.waitForFunction(() => document.querySelector('#status').textContent.includes('1 bot'))
        await tap(545,486)
        await tab.waitForFunction(() => document.querySelector('#status').textContent.startsWith('Fort 2'))
      } else if (id==='puffwing') {
        await tap(190,275)
      } else if (classics.includes(id)) {
        await tab.keyboard.press('Space')
        await tab.waitForFunction(() => window.heardSound)
        await tap(300,320)
      } else if (id==='meet') {
        await tap(120,180)
        await tap(120,565)
        assert.match(await tab.textContent('#status'), /100 m sprint/)
      } else if (id==='sugar') {
        await swipe(264,264,72,0)
        // A blast starts before the pieces finish falling. Wait for the board to
        // settle so the next tap is a separate gesture on mobile Chromium.
        await tab.waitForFunction(()=>document.querySelector('#status').textContent.includes('23 moves · Blast!'))
        await tab.waitForFunction(()=>/23 moves( · New board)?$|^Level 2 /.test(document.querySelector('#status').textContent))
      } else if (id==='switchback') {
        await tab.waitForFunction(() => window.hasSound?.())
        await tab.tap('#sound')
        assert.equal(await tab.evaluate(() => navigator.audioSession.type), 'auto')
        await tab.waitForTimeout(280)
        assert.equal(await tab.evaluate(() => window.hasSound()),false,'mute stops engine')
        await tab.setViewportSize({width:844,height:390})
        await tab.tap('#game-sound')
        assert.equal(await tab.evaluate(() => navigator.audioSession.type), 'playback')
        await tab.waitForFunction(() => window.hasSound?.())
      } else {
        await tap(300,380)
        await tab.keyboard.press('ArrowRight')
      }
      await tab.waitForFunction(() => window.heardSound)
      await pause(tab)
      await tab.waitForTimeout(260)
      assert.equal(await tab.evaluate(() => window.hasSound()),false,'pause stops sound')
      await tab.tap('#start')
      assert.equal(await tab.evaluate(() => navigator.audioSession.type), 'playback')
      if (id==='switchback') await tab.waitForFunction(() => window.hasSound?.())
    }
    await tab.waitForFunction(() => window.heardSound)
    assert.equal(await tab.evaluate(() => document.body.scrollWidth <= innerWidth),true,id)
    console.log('Offline play and sound passed:', id)
    await tab.close()
  }
  assert.deepEqual(errors,[])
  await context.close()
}
;(async()=>{
  const browser=await engine.launch()
  try { await verify(browser) } finally { await browser.close() }
})()
