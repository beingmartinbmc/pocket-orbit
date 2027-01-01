import test from 'node:test'
import assert from 'node:assert/strict'
import siege from '../games/acorn.js'

function play(fps=60) {
  const run={keys:new Set(),sounds:[],points:0}
  const game=siege({
    keys:run.keys,effect:s=>run.sounds.push(s),status:s=>run.status=s,score:n=>run.points=n,
    end:(s,n)=>{run.result=s; run.points=n}
  })
  return Object.assign(run,game,{tick(seconds) {
    for(let i=0;i<Math.round(seconds*fps) && !run.result;i++) game.update(1/fps)
  }})
}

test('pulling the sling previews a shot, releasing breaks a support and drops a beetle',()=>{
  const g=play()
  g.aim(148,407)
  g.aim(92,462)
  g.tick(1)
  assert.deepEqual(g.sounds,[])
  g.tap(92,462)
  assert.equal(g.sounds[0],'sling')
  g.tick(2)
  assert.match(g.status,/1 bot · 290 pts/)
})

test('an early burst uses one acorn, and retry restores the current fort and score',()=>{
  const g=play()
  g.tap(443,390)
  g.tick(2)
  g.tap(545,486)
  g.tick(4)
  const checkpoint=g.status
  assert.match(checkpoint,/Fort 2 .*3 bots/)
  for(let i=0;i<3;i++) {
    g.key(' ')
    g.tick(.1)
    g.key(' ')
    g.tick(2)
  }
  assert.equal(g.sounds.filter(s=>s==='explosion').length,3)
  assert.equal(g.sounds.at(-1),'hurt')
  g.key(' ')
  assert.equal(g.status,checkpoint)
  g.tap(341,438)
  g.tick(2)
  assert.match(g.status,/Fort 2 .*2 bots/)
})

test('all eight forts can be cleared without timed bursts at different frame rates',()=>{
  const shots=[
    [[443,480],[545,486]],
    [[341,438],[443,342],[545,438]],
    [[341,390],[443,438],[545,390]],
    [[341,294],[341,366],[341,222]],
    [[341,390],[341,318],[341,246]],
    [[341,294],[341,246]],
    [[341,318],[341,270],[341,198]],
    [[341,342],[341,294],[392,270]]
  ]
  for(const fps of [25,30,60,90,120,144]) {
    const g=play(fps)
    shots.forEach((fort,i)=>{
      assert.ok(g.status.startsWith('Fort '+(i+1)+' / 8'),g.status)
      for (const [x,y] of fort) { g.tap(x,y); g.tick(4) }
    })
    assert.ok(g.sounds.includes('explosion'),'a red keg exploded')
    assert.match(g.result,/Grove saved/)
    assert.equal(g.points,8220)
  }
})
