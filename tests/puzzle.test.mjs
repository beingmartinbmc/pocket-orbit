import test from 'node:test'
import assert from 'node:assert/strict'
import gems from '../games/gems.js'
import cove from '../games/cove.js'
import mines from '../games/mines.js'
import brick from '../games/brick.js'

function play(create) {
  const effects=[]
  const run={effects,points:0}
  const game=create({
    keys:new Set(), effect:name=>effects.push(name), score:n=>run.points=n,
    status:s=>run.status=s, end:s=>run.result=s
  })
  return Object.assign(run,game,{
    tick(seconds) {
      for (let frame=0;frame<seconds*60 && !run.result;frame++) game.update(1/60)
    }
  })
}

test('Gem Drop clears clusters and carries points into the next vault', t=>{
  t.mock.method(Math,'random',()=>0)
  const g=play(gems)
  g.key(' ')
  assert.equal(g.points,0)
  g.swipe('ArrowDown')
  g.tick(.3)
  assert.equal(g.points,60)
  for (let i=0;i<26 && !g.result;i++) { g.key(' '); g.tick(.3) }
  assert.equal(g.result,undefined)
  assert.match(g.status,/Vault 2/)
  assert.ok(g.points>=720)
})

test('Bubble Cove ignores extra launches in flight and pops a connected reef', t=>{
  t.mock.method(Math,'random',()=>0)
  const g=play(cove)
  g.aim(80,320)
  g.tap()
  g.key(' ')
  assert.equal(g.effects.filter(x=>x==='throw').length,1)
  g.tick(2)
  assert.match(g.result,/Reef clear/)
  assert.equal(g.points,560)
})

test('Mine Camp protects flagged squares and the first dig, including its neighbors', t=>{
  t.mock.method(Math,'random',()=>.25)
  const g=play(mines)
  g.key('Enter')
  g.key(' ')
  assert.match(g.status,/9 flags left · 0\/71 safe/)
  g.key('Enter')
  g.tap(300,329)
  assert.ok(g.points>=90)
  assert.ok(!g.effects.includes('explosion'))
})

test('Mine Camp awards a clean sweep for exposing every safe tile', t=>{
  t.mock.method(Math,'random',()=>0)
  const g=play(mines)
  g.key(' ')
  assert.match(g.result,/Camp clear/)
  assert.equal(g.points,710)
})

test('Brick Pulse waits for a serve, breaks bricks and ends after three misses', ()=>{
  const g=play(brick)
  g.tick(2)
  assert.equal(g.points,0)
  for (let i=0;i<3;i++) {
    if (i) g.tap()
    else g.key(' ')
    g.tick(1)
    assert.ok(g.points>0)
    g.aim(80)
    g.tick(2)
    g.aim(300)
  }
  assert.match(g.result,/Out of balls/)
  assert.equal(g.effects.filter(x=>x==='hurt').length,3)
})
