import test from 'node:test'
import assert from 'node:assert/strict'
import puffwing from '../games/puffwing.js'

function play(fps=60) {
  const run={sounds:[],points:0}
  const game=puffwing({
    status:s=>run.status=s, effect:s=>run.sounds.push(s), score:n=>run.points=n,
    end:s=>run.result=s
  })
  return Object.assign(run,game,{tick(seconds) {
    for(let i=0;i<Math.round(seconds*fps) && !run.result;i++) game.update(1/fps)
  }})
}

test('Puffwing waits for input, flaps on touch and falls without more lifts',()=>{
  const g=play()
  g.tick(10)
  assert.ok(g.status)
  assert.equal(g.result,undefined)
  g.tap()
  assert.deepEqual(g.sounds,['flap'])
  g.tick(.8)
  assert.equal(g.result,undefined)
  g.tick(.5)
  assert.match(g.result,/Flight over/)
})

test('Puffwing passes gates at different frame rates and caps the star chain at five',t=>{
  t.mock.method(Math,'random',()=>.5)
  for(const fps of [30,60,120]) {
    const g=play(fps)
    for(let i=0;i<23;i++) {
      g.key(i%2?' ':'ArrowUp')
      g.tick(.5)
    }
    assert.equal(g.result,undefined)
    assert.match(g.status,/6 gates/)
    assert.equal(g.points,6+1+2+3+4+5+5)
  }
})

test('Puffwing loses on the first column before crossing its center',()=>{
  const g=play()
  g.tap()
  g.tick(.5)
  g.tap()
  g.tick(.5)
  g.tap()
  g.tick(.75)
  assert.match(g.result,/Flight over/)
  assert.equal(g.points,0)
})

test('Puffwing keeps the gate point but restarts the bonus after missing a star',t=>{
  t.mock.method(Math,'random',()=>.5)
  const g=play()
  // Glide below the second star before climbing back to the center.
  for(const frames of [30,30,30,30,30,40,30,30,20,30,30,30]) {
    g.tap()
    g.tick(frames/60)
  }
  assert.equal(g.result,undefined)
  assert.equal(g.points,2+1+2)
  assert.equal(g.sounds.filter(sound=>sound==='coin').length,2)
})
