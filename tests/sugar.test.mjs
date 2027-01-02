import test from 'node:test'
import assert from 'node:assert/strict'
import sugar, { resolve } from '../games/sugar.js'

// A diagonal pattern has no incidental matches. The last color only occurs in our runs.
function board(...cells) {
  return Array.from({length:64},(_,i)=>({color:cells.includes(i)?5:(i%8+(i>>3))%5}))
}

test('four in a line creates an oriented stripe at the moved candy and five creates a rainbow',()=>{
  for (const [step,power] of [[1,'row'],[8,'column']]) {
    const cells=[9,9+step,9+2*step,9+3*step]
    const four=resolve(board(...cells),[1,9])
    assert.deepEqual(four.created.get(9),{color:5,power})
    assert.deepEqual(four.clear,new Set(cells.slice(1)))
    const five=resolve(board(...cells,9+4*step))
    assert.deepEqual(five.created.get(cells[2]),{color:-1,power:'rainbow'})
    assert.equal(five.clear.size,4)
  }
  assert.equal(resolve(board(6,7,8,9)).clear.size,0)
})

test('T and L create wraps at the intersection; an existing wrap clears its neighbors',()=>{
  for (const cells of [[17,18,19,26,34],[18,19,20,26,34]]) {
    const wave=resolve(board(...cells))
    assert.equal(wave.created.get(18).power,'wrap')
    assert.equal(wave.clear.size,4)
  }
  const sweets=board(0,1,2)
  sweets[0].power='wrap'
  assert.deepEqual(resolve(sweets).clear,new Set([0,1,2,8,9]))
})

test('a matched stripe triggers every overlapping power only once',()=>{
  const sweets=board(16,17,18)
  sweets[17].power='row'
  sweets[22].power='column'
  sweets[46].power='wrap'
  const wave=resolve(sweets)
  assert.deepEqual(wave.bursts.map(b=>b.kind),['row','column','wrap'])
  assert.equal(wave.clear.size,21)
  assert.ok(wave.clear.has(55))
})

test('special pairs combine without needing a regular match',()=>{
  for (const [a,b,size] of [['row','row',15],['wrap','column',39],['wrap','wrap',25]]) {
    const sweets=board()
    sweets[27].power=a
    sweets[28].power=b
    assert.equal(resolve(sweets,[27,28]).clear.size,size)
  }
})

test('rainbows collect one color, spread a paired power or clear the whole board',()=>{
  const sweets=board(9,10,28)
  sweets[27]={power:'rainbow',color:-1}
  assert.deepEqual(resolve(sweets,[27,28]).clear,new Set([9,10,27,28]))
  sweets[28].power='column'
  assert.equal(resolve(sweets,[28,27]).clear.size,25)
  sweets[28]={power:'rainbow',color:-1}
  assert.equal(resolve(sweets,[27,28]).clear.size,64)
})

test('a swipe uses one move through the entire cascade and the next level survives a restart',t=>{
  t.mock.method(Math,'random',()=>.01)
  let status,checkpoint
  const sounds=[]
  const api={status:s=>status=s,score(){},end:()=>assert.fail('level ended prematurely'),
    effect:s=>sounds.push(s),read:()=>checkpoint,
    write:(k,v)=>{assert.equal(k,'sugar-progress');checkpoint=v}}
  const g=sugar(api)
  g.swipe('ArrowRight',264,264)
  for (let i=0;i<12;i++) g.update(1/60)
  assert.match(status,/390 .*23 moves/)
  assert.equal(sounds[0],'power')
  for (let i=0;i<480;i++) g.update(1/60)
  assert.equal(checkpoint.level,2)
  assert.ok(checkpoint.bank>=1500)
  assert.match(status,/Level 2 .*24 moves/)
  sugar(api)
  assert.match(status,/Level 2 .*24 moves/)
})
