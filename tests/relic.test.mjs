import test from 'node:test'
import assert from 'node:assert/strict'
import relic from '../games/relic.js'

function play(fps=60){
  const run={sounds:[]}
  const game=relic({effect:s=>run.sounds.push(s),score:n=>run.points=n,
    status:s=>run.status=s,end:s=>run.result=s})
  function advance(){
    const old=run.status
    for(let i=0;i<3*fps && !run.result && old===run.status;i++)game.update(1/fps)
    assert.ok(run.result || old!==run.status)
  }
  return Object.assign(run,game,{advance})
}

test('Relic Rush gives three chances and ends on the third missed obstacle',()=>{
  const g=play()
  g.advance()
  g.advance()
  assert.match(g.status,/Left · 1 HP/)
  g.advance()
  assert.match(g.result,/Run over/)
})

test('Relic Rush buffers corrections and trades a fork reward for health or five gems',()=>{
  for(const direction of ['Left','Right']){
    const g=play()
    g.tap()
    assert.equal(g.sounds[0],'jump')
    g.advance()
    g.advance() // missed branch
    g.key('ArrowRight')
    g.swipe('ArrowLeft')
    g.advance()
    g.key('ArrowRight')
    g.advance()
    assert.match(g.status,/Fork · 2 HP/)
    g.swipe('Arrow'+direction)
    g.advance()
    assert.match(g.status,direction==='Left'?/3 HP/:/2 HP/)
    assert.equal(g.points,150+(direction==='Left'?3:8)*25)
  }
})

test('Relic Rush continues past 100 gates at varied refresh rates',t=>{
  t.mock.method(Math,'random',()=>.47)
  for(const fps of [30,60,120]) {
    const g=play(fps)
    for(let i=0;i<110;i++) {
      const kind=g.status.split(' · ')[1]
      g.swipe('Arrow'+({Jump:'Up',Slide:'Down',Fork:'Right'}[kind]||kind))
      g.advance()
    }
    assert.match(g.status,/Gate 111 .*3 HP/)
    assert.equal(g.result,undefined)
    assert.equal(g.points,3300+(110+22*4)*25)
  }
})
