import test from 'node:test'
import assert from 'node:assert/strict'
import connect, {link} from '../games/connect.js'

function field(a,b,...blocks) {
  const board=Array(56).fill(null)
  board[a]=board[b]=0
  for (const i of blocks) board[i]=1
  return board
}

test('Tile Connect finds direct, one-corner and two-corner paths without crossing a tile',()=>{
  assert.deepEqual(link(field(9,12),9,12),[[1,1],[4,1]])
  assert.deepEqual(link(field(9,28,25),9,28),[[1,1],[4,1],[4,3]])
  assert.deepEqual(link(field(9,12,10,1),9,12),[[1,1],[1,2],[4,2],[4,1]])
})

test('Tile Connect can travel outside the board, but cannot tunnel through an enclosed tile',()=>{
  const full=Array(56).fill(2)
  full[1]=full[6]=0
  assert.deepEqual(link(full,1,6),[[1,0],[1,-1],[6,-1],[6,0]])
  assert.equal(link(field(9,18,1,8,10,17),9,18),undefined)
  assert.equal(link(full,1,1),undefined)
  assert.equal(link(full,1,0),undefined)
  assert.equal(link(field(9,18),2,3),undefined)
})

test('Tile Connect advances through three layouts and resumes at the next board',t=>{
  // Keep each initial horizontal pair together. Down shifts refill the bottom
  // row and left shifts refill the first columns after every connection.
  t.mock.method(Math,'random',()=>.999)
  let checkpoint,status,points
  const sounds=[]
  const api={effect:s=>sounds.push(s),score:p=>points=p,status:s=>status=s,
    read:()=>checkpoint,write:(key,v)=>{assert.equal(key,'connect-progress');checkpoint=v}}
  const g=connect(api)
  g.key('Enter')
  assert.equal(sounds[0],'bell')
  g.key(' ')
  g.key('ArrowRight')
  g.key(' ')
  assert.match(status,/27 pairs/)
  for (let i=0;i<40;i++) g.update(1/60)
  for (let board=1;board<=3;board++) {
    for (let p=board===1?1:0;p<28;p++) {
      const x=board===3?69:69+p%4*132
      const y=board===2?523:127+Math.floor(p/4)*66
      g.tap(x,y)
      g.tap(x+66,y)
      for (let i=0;i<40;i++) g.update(1/60)
    }
    assert.equal(checkpoint.stage,board+1)
    assert.equal(checkpoint.points,points)
    for (let i=0;i<90;i++) g.update(1/60)
    assert.ok(status.startsWith('Board '+(board+1)+' · 28 pairs'),status)
  }
  connect(api)
  assert.match(status,/Board 4 · 28 pairs/)
  assert.equal(sounds.filter(s=>s==='cheer').length,3)
})
