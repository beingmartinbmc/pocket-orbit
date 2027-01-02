import test from 'node:test'
import assert from 'node:assert/strict'
import gomoku, {chooseStone, winningLine} from '../games/gomoku.js'

function start(solo) {
  const state={sounds:[]}
  const game=gomoku({
    status:s=>state.message=s,effect:s=>state.sounds.push(s),end:s=>state.result=s
  },solo)
  return Object.assign(state,game)
}

test('freestyle Gomoku detects all axes and overlines without row wrapping',()=>{
  for(const step of [1,15,14,16]) {
    const board=new Int8Array(225)
    const row=Array.from({length:6},(_,i)=>112+(i-2)*step)
    for(const i of row) board[i]=1
    assert.deepEqual(winningLine(board,112),row)
  }
  const wrap=new Int8Array(225)
  wrap.fill(1,12,17)
  assert.equal(winningLine(wrap,14),undefined)
})

test('computer takes a winning gap before blocking, blocks threats and creates open fours',()=>{
  const board=new Int8Array(225)
  board[0]=board[1]=board[2]=board[3]=1
  board[110]=board[111]=board[113]=board[114]=2
  assert.equal(chooseStone(board),112)
  board[114]=0
  assert.equal(chooseStone(board),4)
  board.fill(0)
  board[111]=board[112]=board[113]=2
  const before=board.slice()
  assert.ok([110,114].includes(chooseStone(board)))
  assert.deepEqual(board,before)
})

test('solo replies once after center placement, cursor stays on occupied intersection',()=>{
  const g=start(true)
  assert.equal(g.message,'Black to move')
  g.key('Enter')
  assert.equal(g.message,'Computer to move')
  assert.equal(g.botTurn(),true)
  g.think()
  assert.equal(g.message,'Black to move')
  g.key('Enter')
  assert.equal(g.botTurn(),false)
  g.tap(34,34)
  assert.equal(g.botTurn(),true)
})

test('local opponents can use both outer rows, repeat taps cost no turn and win stops play',()=>{
  const g=start(false)
  g.tap(17,17)
  g.tap(34,34)
  assert.equal(g.message,'White to move')
  for(let i=1;i<=4;i++){
    g.tap(34+38*i,582)
    g.tap(34+38*i,35)
  }
  assert.equal(g.result,'Black wins!')
  assert.equal(g.sounds.at(-1),'cheer')
  assert.equal(g.botTurn(),false)
})
