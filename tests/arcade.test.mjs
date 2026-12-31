import test from 'node:test'
import assert from 'node:assert/strict'
import coil from '../games/coil.js'
import cheese from '../games/cheese.js'
import snap from '../games/snap.js'
import pinball from '../games/pinball.js'

function play(create, fps=60) {
  const run={ keys:new Set(), sounds:[], points:0 }
  const game=create({
    keys:run.keys, effect:s=>run.sounds.push(s), status:s=>run.status=s,
    score:p=>run.points=p, end:(s,p)=>{ run.result=s; run.points=p }
  })
  return Object.assign(run,game,{tick(seconds) {
    for (let i=0;i<seconds*fps && !run.result;i++) game.update(1/fps)
  }})
}

test('Coil Quest rejects a reversal and only wraps through the two gates', t=>{
  t.mock.method(Math,'random',()=>0)
  const g=play(coil)
  g.swipe('ArrowRight')
  g.key('ArrowLeft')
  g.tick(2.5)
  assert.equal(g.points,100)
  assert.equal(g.result,undefined)
  g.key('ArrowUp')
  g.tick(3)
  assert.match(g.result,/Coiled up/)
  const h=play(coil)
  h.key('ArrowUp')
  h.key('ArrowRight')
  h.tick(3)
  assert.match(h.result,/Coiled up/)
})

test('Cheese Chase limits bells, freezes cats and scores cheese once',()=>{
  const g=play(cheese)
  g.key(' ')
  g.tap()
  g.swipe('ArrowRight')
  g.tick(.5)
  assert.equal(g.points,100)
  g.key('ArrowLeft')
  g.tick(2)
  assert.equal(g.points,200)
  assert.match(g.status,/3 lives/)
  g.tick(1)
  g.key(' ')
  g.tick(3.2)
  g.tap()
  assert.equal(g.sounds.filter(s=>s==='bell').length,2)
})

test('Sky Snap counts consecutive hits, limits the shutter and ends on film or time',()=>{
  const g=play(snap)
  g.tap(150,119)
  g.tap(445,268)
  assert.equal(g.points,100)
  g.tick(.3)
  g.tap(409,275)
  assert.equal(g.points,300)
  for(let i=0;i<4;i++) { g.tick(.3); g.tap(20,550) }
  assert.match(g.result,/Out of film/)
  const idle=play(snap)
  idle.tick(26)
  assert.match(idle.result,/Sunset/)
})

test('Orbit Pinball lights bumpers and drains all three balls between idle flippers',()=>{
  for (const fps of [25,30,60,90,120,144]) {
    const g=play(pinball,fps)
    for (let n=0;n<3;n++) {
      assert.equal(g.result,undefined)
      g.tap(100)
      g.tick(20)
    }
    assert.match(g.result,/Final score/)
    assert.ok(g.points>0)
    assert.ok(g.sounds.includes('bumper'))
    assert.equal(g.sounds.filter(s=>s==='hurt').length,3)
  }
})
