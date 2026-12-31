import test from 'node:test'
import assert from 'node:assert/strict'
import dirt from '../games/dirt.js'
import karts from '../games/karts.js'
import strikers from '../games/strikers.js'
import six from '../games/six.js'

function play(create) {
  const keys=new Set(), sounds=[]
  const run={keys,sounds,status:'',ended:''}
  run.game=create({
    keys,
    effect:name=>sounds.push(name),
    motor:v=>assert.ok(v>=0 && v<=1),
    status:text=>run.status=text,
    end:(message,points)=>{run.ended=message; run.points=points}
  })
  assert.ok(run.status, "The preview needs a status before the first update")
  run.step=(frames=1)=>{
    for(let i=0;i<frames && !run.ended;i++) run.game.update(1/60)
  }
  return run
}

test('Dirt Rivals rewards ten clean jumps and ends the race after three crashes',()=>{
  const rider=play(dirt), idle=play(dirt)
  const jumps=[78,243,428,652,788,1022,1198,1348,1562,1685]
  for(let i=0;i<1800 && !rider.ended;i++) {
    if(parseInt(rider.status)>=jumps[0]) {
      rider.game.tap()
      jumps.shift()
    }
    rider.step()
  }
  assert.match(rider.ended,/Victory/)
  assert.equal(rider.sounds.filter(s=>s==='coin').length,10)
  idle.step(1200)
  assert.match(idle.ended,/Wipeout/)
  assert.equal(idle.sounds.filter(s=>s==='crash').length,3)
})

test('Turbo Karts has boost cooldown, recharge and a two-lap finish',()=>{
  const kart=play(karts)
  kart.game.key(' ')
  kart.step(60)
  kart.game.tap()
  assert.equal(kart.sounds.filter(s=>s==='power').length,1)
  kart.step(300)
  kart.game.tap()
  assert.equal(kart.sounds.filter(s=>s==='power').length,2)
  kart.step(4000)
  assert.match(kart.status,/Lap 2/)
  assert.match(kart.ended,/place|Champion/)
  assert.ok(kart.points>=1000 && kart.points<=4000)
})

test('Street Strikers scores a kickoff goal and the computer can win unopposed',()=>{
  const player=play(strikers)
  player.game.key(' ')
  player.step(60)
  assert.match(player.status,/You 1/)
  assert.ok(player.sounds.includes('cheer'))
  for(let i=0;i<50 && !player.ended;i++) {
    player.game.key(' ')
    player.step(20)
  }
  assert.match(player.ended,/Victory.*3 –/)
  const idle=play(strikers)
  idle.step(1800)
  assert.match(idle.ended,/Defeat.*0 – 3/)
})

test('Six Hit allows a four-six chase, ignores repeat swings and counts wickets',()=>{
  const batter=play(six)
  for(const frames of [99,91,103,80]){
    batter.step(frames)
    batter.game.tap()
    batter.game.key(' ')
    batter.step(72)
  }
  assert.match(batter.ended,/Chase won.*24\/0/)
  assert.equal(batter.points,24)
  const idle=play(six)
  idle.step(700)
  assert.match(idle.ended,/All out.*0\/3/)
})
