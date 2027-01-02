import test from 'node:test'
import assert from 'node:assert/strict'
import metro from '../games/metro.js'

function play(fps=60) {
  const run={sounds:[],points:0}
  const game=metro({
    effect:s=>run.sounds.push(s),status:s=>run.status=s,score:n=>run.points=n,
    end:(message,n)=>{run.end=message; run.points=n}
  })
  function reach(distance) {
    for(let i=0;i<fps*30 && parseInt(run.status)<distance && !run.end;i++) game.update(1/fps)
    assert.ok(run.end || parseInt(run.status)>=distance)
  }
  return Object.assign(run,game,{reach})
}

test('Metro Dash can jump, dive, roll and switch lanes on consecutive swipes',()=>{
  for(const fps of [25,60,120]) {
    const g=play(fps)
    g.reach(40)
    g.swipe('ArrowUp')
    g.reach(70)
    g.swipe('ArrowDown')
    g.reach(84)
    g.swipe('ArrowRight')
    g.reach(112)
    assert.equal(g.end,undefined)
    for(const s of ['coin','jump','slide','power','rail']) assert.ok(g.sounds.includes(s))
    assert.ok(g.points>112)
  }
})

test('ignoring barriers crashes, a jump does not clear a train, and a shield absorbs one hit',()=>{
  const idle=play()
  idle.reach(50)
  assert.match(idle.end,/46 m/)
  for(const shield of [false,true]) {
    const g=play()
    g.reach(40)
    g.tap()
    g.reach(70)
    g.key('ArrowDown')
    if(shield) {
      g.reach(85)
      g.key('ArrowRight')
      g.reach(96)
      g.key('ArrowLeft')
    }
    g.reach(100)
    g.key(' ')
    g.reach(113)
    if(shield) {
      assert.equal(g.end,undefined)
      assert.ok(g.sounds.includes('hurt'))
    } else assert.match(g.end,/106 m/)
  }
})

test('the magnet pulls coins across rails and play continues beyond 3 km',t=>{
  // Keep the gold path on the right while the other lanes fill with signs.
  t.mock.method(Math,'random',()=>.9)
  const g=play()
  g.swipe('ArrowRight')
  g.reach(140)
  assert.equal(g.sounds.filter(s=>s==='power').length,2)
  g.swipe('ArrowLeft')
  g.reach(145)
  const before=g.sounds.filter(s=>s==='coin').length
  g.reach(151)
  assert.ok(g.sounds.filter(s=>s==='coin').length>before)
  g.swipe('ArrowRight')
  for(let d=300;d<3400;d+=300) g.reach(d)
  assert.equal(g.end,undefined)
  assert.ok(g.points>3300)
})
