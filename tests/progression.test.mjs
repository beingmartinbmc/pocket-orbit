import test from 'node:test'
import assert from 'node:assert/strict'
import bloom from '../games/bloom.js'
import six from '../games/six.js'
import switchback from '../games/switchback.js'
import brick from '../games/brick.js'
import starbreak from '../games/starbreak.js'

function play(create,storage={},extra={}) {
  const run={sounds:[],points:0}
  const game=create({
    keys:new Set(),effect:s=>run.sounds.push(s),status:s=>run.status=s,
    score:n=>run.points=n, end:(s,n,action)=>{run.ended=s;run.action=action},
    read:(key,fallback)=>storage[key]??fallback,write:(key,value)=>storage[key]=value,...extra
  })
  return Object.assign(run,game,{step(frames) {
    for(let i=0;i<frames&&!run.ended;i++) game.update(1/60)
  }})
}

test('Six Hit records a win immediately and resumes with the next target',()=>{
  const storage={}, g=play(six,storage)
  for (const frames of [99,91,103,80]) {
    g.step(frames)
    g.tap()
    if(!storage['six-match']) g.step(72)
  }
  assert.equal(storage['six-match'],2)
  g.key('Enter')
  g.step(72)
  assert.equal(g.action,'Next match')
  assert.match(play(six,storage).status,/Match 2 .*Need 26/)
})

test('Six Hit lets you recover from an early swing, drive, block and practice after two overs',()=>{
  const g=play(six)
  g.tap()
  g.step(99)
  g.swipe('ArrowRight')
  assert.match(g.status,/4\/0/)
  g.step(72+74)
  g.swipe('ArrowDown')
  assert.match(g.status,/4\/0 .*off 10/)
  g.key('Enter')
  g.step(60*42)
  assert.equal(g.ended,undefined)
  assert.match(g.status,/Nets · 0 runs off (1[3-9]|[2-9]\d) balls/)
})

test('Fruit Bloom accepts a quick second drop and limits swaps to one per fruit',t=>{
  t.mock.method(Math,'random',()=>.01)
  const g=play(bloom)
  g.tap(538,97)
  g.key('ArrowUp')
  assert.deepEqual(g.sounds,['pawn','invalid'])
  g.tap(180)
  g.step(3)
  g.tap(180)
  g.step(120)
  assert.equal(g.points,10)
  assert.equal(g.sounds.filter(s=>s==='drop').length,2)
})

test('Fruit Bloom harvests the watermelon and continues to accept fruit',t=>{
  t.mock.method(Math,'random',()=>.92)
  const g=play(bloom)
  for(let i=0;i<34;i++) { g.tap(250); g.step(70) }
  assert.equal(g.ended,undefined)
  assert.ok(g.sounds.includes('harvest'))
  assert.ok(g.sounds.lastIndexOf('merge')>g.sounds.indexOf('harvest'))
})

test('Switchback awards and saves multiple 3 km checkpoints',t=>{
  t.mock.method(Math,'random',()=>0)
  const g=play(switchback)
  g.step(120*60)
  assert.equal(g.ended,undefined)
  assert.ok(g.points>=6000)
  assert.equal(g.sounds.filter(s=>s==='cheer').length,2)
})

test('Starbreak recharges the ship and keeps spawning waves after wave five',t=>{
  t.mock.method(Math,'random',()=>.9)
  const g=play(starbreak)
  // Sweep back and forth near the bottom of the screen as the ship fires.
  for(let i=0;i<2500&&!g.ended;i++) {
    g.aim(50+Math.abs(i*8%1000-500),585)
    g.step(1)
  }
  assert.equal(g.ended,undefined)
  assert.ok(g.sounds.includes('power'))
  assert.equal(g.sounds.filter(s=>s==='warp').length,6)
})

test('Brick Pulse starts a new grid after the first 40 bricks',()=>{
  // Follow the rendered ball, varying the contact angle across the paddle.
  let x=0,y=0
  const noop=()=>{}
  const g=play(brick,{},{
    rect:noop,label:noop,sky:noop,
    dot(a,b,r,color){ if(color==='#7df5ff'){x=a;y=b} }
  })
  g.tap()
  for(let i=0;i<18000&&!g.ended&&!g.status.includes('Level 2');i++) {
    if(y>465) g.aim(x+Math.sin(i*.003)*21)
    g.update(1/30)
    g.draw()
  }
  assert.match(g.status,/Level 2 .*1200 pts/)
  assert.equal(g.ended,undefined)
})
