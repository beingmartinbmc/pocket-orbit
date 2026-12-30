// Run against a project subpath, including offline deep links in a fresh tab.
const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const url = process.argv[2] || 'http://127.0.0.1:4178/pocket-orbit/'
const ids = ['starbreak','chess','ludo','bloom','sugar','switchback','dash','hop']

async function verify(browser) {
  const context = await browser.newContext({viewport:{width:390,height:844},hasTouch:true})
  const errors = []
  context.on('page', page => {
    page.on('pageerror', error => errors.push(error.message))
    page.setDefaultTimeout(12000)
  })
  const page = await context.newPage()
  await page.goto(url)
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null)
  await page.waitForFunction(() => document.querySelector('#progress').textContent.startsWith('0 of 8'))
  assert.equal(await page.locator('article').count(),8)
  await page.tap('#play')
  await page.waitForSelector('#stored.ready')
  await page.waitForSelector('#start')
  await page.tap('#start')
  await page.tap('#pause')
  assert.equal(await page.textContent('#message'),'Paused')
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
  await fresh.waitForFunction(() => document.querySelectorAll('.file button.ready').length===8)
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
    if (id==='chess') {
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
      await tap(300,380)
      await tab.keyboard.press('ArrowRight')
      await tab.waitForTimeout(160)
      await tab.tap('#pause')
      assert.equal(await tab.textContent('#message'),'Paused')
      await tab.tap('#start')
    }
    assert.equal(await tab.evaluate(() => document.body.scrollWidth <= innerWidth),true,id)
    console.log('Offline play passed:', id)
    await tab.close()
  }
  assert.deepEqual(errors,[])
  await context.close()
}
;(async()=>{
  const browser=await chromium.launch()
  try { await verify(browser) } finally { await browser.close() }
})()
