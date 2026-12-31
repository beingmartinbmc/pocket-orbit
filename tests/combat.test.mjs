import test from 'node:test'
import assert from 'node:assert/strict'
import mecha from '../games/mecha.js'
import jungle from '../games/jungle.js'
import patrol from '../games/patrol.js'
import fuse from '../games/fuse.js'

function play(create,held=[],act=()=>{}){
  const sounds=[]
  let result='',points=0
  const game=create({keys:new Set(held),effect:e=>sounds.push(e),status(){},score:s=>points=s,
    end:(message,s)=>{result=message; points=s}})
  for(let frame=0;frame<3600 && !result;frame++){
    act(frame,game)
    game.update(1/60)
  }
  return {result,points,sounds}
}

test('all four arenas punish idling and respond to the first canvas tap',()=>{
  for(const [game,loss,sound] of [[mecha,/Knocked out/,'pass'],[jungle,/Mission failed/,'gun'],
    [patrol,/Hull breached/,'gun'],[fuse,/Singed/,'drop']]){
    assert.match(play(game).result,loss)
    const {sounds}=play(game,[],(frame,g)=>{if(frame===0)g.tap()})
    assert.equal(sounds[0],sound)
  }
})

test('guard stores a counter and timed uppercuts can win three bouts',()=>{
  const guard=play(mecha,['ArrowDown'])
  assert.ok(guard.sounds.includes('power'))
  assert.ok(!guard.sounds.includes('hurt'))
  const run=play(mecha,['ArrowRight'],(frame,g)=>{if(frame%50===0)g.key('ArrowUp')})
  assert.match(run.result,/Arena champion/)
  assert.equal(run.sounds.filter(s=>s==='cheer').length,3)
})

test('fire alone cannot clear jungle barriers, but timed jumps reach the relay',()=>{
  const drive=['ArrowRight',' ']
  assert.match(play(jungle,drive).result,/Mission failed/)
  const fences=[680,1110,1520,1840,2350,2670,3050,3500,3810,4210,4560]
  // Jump 85 units before each fence, starting at x=80 and moving at 193 units/s.
  const jumps=new Set(fences.map(x=>Math.round((x-165)/193*60)))
  const run=play(jungle,drive,(frame,g)=>{if(jumps.has(frame))g.key('ArrowUp')})
  assert.match(run.result,/Relay online/)
  assert.equal(run.sounds.filter(s=>s==='explosion').length,16)
})

test('patrol needs a change of aim to stop each wave’s flanking tanks',()=>{
  assert.match(play(patrol,[' ']).result,/Hull breached/)
  const run=play(patrol,[' '],(frame,g)=>{if([340,790,1200].includes(frame))g.swipe('ArrowRight')})
  assert.match(run.result,/Sector secured/)
  assert.equal(run.sounds.filter(s=>s==='explosion').length,12)
})

test('a stationary raccoon gets singed, a running loop beats all three bots',()=>{
  const trapped=play(fuse,[],(frame,g)=>{if(frame===0)g.key(' ')})
  assert.match(trapped.result,/Singed/)
  assert.equal(trapped.sounds.filter(s=>s==='explosion').length,1)
  const turns='rrrrrrddlllllluu'
  const run=play(fuse,[],(frame,g)=>{
    if(frame%18)return
    const step=frame/18
    g.swipe({r:'ArrowRight',l:'ArrowLeft',u:'ArrowUp',d:'ArrowDown'}[turns[step%turns.length]])
    if(step%7===0)g.tap()
  })
  assert.match(run.result,/Last one standing/)
  assert.equal(run.sounds.filter(s=>s==='pop').length,3)
  assert.ok(run.points>2500)
})
