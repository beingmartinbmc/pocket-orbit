import test from 'node:test'
import assert from 'node:assert/strict'
import xiangqi,{initial,legal,move,check,result,chooseMove} from '../games/xiangqi.js'

function position(pieces,turn=1) {
  const board=Array(90).fill('.')
  Object.assign(board,{3:'k',85:'K'},pieces)
  return {board,turn}
}
const moves=(s,i)=>legal(s,i).sort((a,b)=>a-b)

test('Xiangqi has 44 opening moves and 1920 reply sequences',()=>{
  function count(s,depth){
    if(!depth)return 1
    let n=0
    s.board.forEach((_,from)=>{
      for(const to of legal(s,from))n+=count(move(s,from,to),depth-1)
    })
    return n
  }
  assert.equal(count(initial(),1),44)
  assert.equal(count(initial(),2),1920)
})

test('Xiangqi keeps the palace, file and horse leg rules',()=>{
  assert.deepEqual(moves(position({}),85),[76,86])
  assert.deepEqual(moves(position({84:'A'}),84),[76])
  assert.deepEqual(moves(position({82:'H',73:'P'}),82),[75])
  assert.deepEqual(moves(position({82:'H'}),82),[63,65,75])
  const blocked=position({3:'.',4:'k',58:'R'})
  assert.equal(check(blocked),false)
  assert.ok(!legal(blocked,58).includes(57))
  assert.equal(check(move(blocked,58,57),1),true)
  assert.equal(check(move(blocked,58,57),-1),true)
})

test('Xiangqi elephants cannot cross or leap a blocker, soldiers gain sideways moves',()=>{
  assert.deepEqual(moves(position({47:'E'}),47),[63,67])
  assert.deepEqual(moves(position({83:'E',73:'H'}),83),[67])
  assert.deepEqual(moves(position({46:'P'}),46),[37])
  assert.deepEqual(moves(position({37:'P'}),37),[28,36,38])
  const black=position({52:'p'},-1)
  assert.deepEqual(moves(black,52),[51,53,61])
})

test('Xiangqi cannons need exactly one intervening piece to capture',()=>{
  const s=position({63:'C',45:'P',27:'h',9:'r'})
  const options=legal(s,63)
  assert.ok(options.includes(54) && options.includes(27))
  for(const n of [45,36,9])assert.ok(!options.includes(n))
  s.board[45]='.'
  assert.ok(!legal(s,63).includes(27))
  assert.ok(legal(s,63).includes(9))
})

test('Xiangqi awards both mate and stalemate to the attacker, and the bot finds mate',()=>{
  const s=position({3:'.',4:'k',21:'R',22:'P',23:'R'})
  assert.equal(result({...s,turn:-1}),'Red wins by stalemate')
  assert.equal(result(move(s,22,13)),'Red wins by checkmate')
  assert.match(result(move(s,...chooseMove(s))),/Red wins/)
})

function game(solo){
  const run={}
  const g=xiangqi({status:s=>run.status=s,end:s=>run.ended=s,effect:s=>run.sound=s},solo)
  return Object.assign(run,g)
}

test('Xiangqi supports keyboard moves, computer replies, and a local draw on third occurrence',()=>{
  const g=game(true)
  g.key(' ')
  assert.match(g.status,/Red Soldier/)
  g.key('ArrowUp')
  g.key('Enter')
  assert.ok(g.botTurn())
  assert.equal(g.status,'Computer thinking…')
  g.think()
  assert.equal(g.botTurn(),false)
  assert.equal(g.status,'Red to move')
  const local=game(false)
  for(let i=0;i<2;i++) {
    for(const square of [82,63,1,18,63,82,18,1])
      local.tap(48+63*(square%9),39+58*Math.floor(square/9))
    if(!i)assert.equal(local.ended,undefined)
  }
  assert.equal(local.ended,'Draw · Repetition')
})
