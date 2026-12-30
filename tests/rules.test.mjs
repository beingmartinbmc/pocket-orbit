import test from 'node:test'
import assert from 'node:assert/strict'
import { initial, legal, move, result, chooseMove } from '../games/chess.js'
import { moves, choosePawn } from '../games/ludo.js'
import bloom from '../games/bloom.js'
import switchback from '../games/switchback.js'
import dash from '../games/dash.js'
import hop from '../games/hop.js'
import starbreak from '../games/starbreak.js'
import sugar from '../games/sugar.js'

test('chess move counts from the opening', () => {
  function count(s, depth) {
    if (!depth) return 1
    let n=0
    s.board.forEach((_,i) => {
      for (const to of legal(s,i)) n+=count(move(s,i,to),depth-1)
    })
    return n
  }
  assert.equal(count(initial(),3),8902)
})

test('computer finds immediate mate and never plays for the other side', () => {
  let s=initial()
  for (const [a,b] of [[53,45],[12,28],[54,38]]) s=move(s,a,b)
  const reply=chooseMove(s)
  assert.deepEqual(reply,[3,39])
  assert.match(result(move(s,...reply)),/Black wins/)
})

test('en passant, castling and promotion', () => {
  let s=initial()
  for (const [a,b] of [[52,36],[8,16],[36,28],[11,27]]) s=move(s,a,b)
  assert.ok(legal(s,28).includes(19))
  assert.equal(move(s,28,19).board[27],'.')
  s=initial()
  s.board.fill('.',61,63)
  assert.ok(legal(s,60).includes(62))
  assert.equal(move(s,60,62).board[61],'R')
  s.board[8]='P'
  s.board[0]='.'
  assert.equal(move(s,8,0,'n').board[0],'N')
})

test('Ludo requires six to enter and an exact finish', () => {
  assert.deepEqual(moves([-1,10,55,56],2),[1])
  assert.deepEqual(moves([-1,10,55,56],6),[0,1])
  assert.equal(choosePawn([10,20,55,56],[1,2,3,4],1),2)
  assert.equal(choosePawn([10,20,-1,-1],[40,-1,-1,-1],4),0)
})

function simulate(create) {
  let ended='', status='', score=0
  const noop=()=>{}
  const api={keys:new Set(),tone:noop,score:value=>score=value,status:text=>status=text,end:text=>ended=text}
  const game=create(api)
  return {game, tick(seconds) {
    for(let i=0;i<seconds*60 && !ended;i++) game.update(1/60)
    return {ended,score,status}
  }}
}

test('matching fruit merges, a bad candy swap costs no moves', t => {
  t.mock.method(Math,'random',()=>.01)
  const fruit=simulate(bloom)
  fruit.game.tap(250)
  fruit.tick(1)
  fruit.game.tap(250)
  assert.equal(fruit.tick(1).score,10)
  const sweets=simulate(sugar)
  sweets.game.tap(48,48)
  sweets.game.tap(120,48)
  assert.match(sweets.tick(.5).status,/24 moves/)
})

test('arcade games advance, collisions end runs and the fox can jump', t => {
  t.mock.method(Math,'random',()=>.5)
  const race=simulate(switchback)
  race.game.tap()
  assert.match(race.tick(3).ended,/Crash/)
  assert.match(simulate(dash).tick(4).ended,/Game over/)
  const fox=simulate(hop)
  fox.game.key(' ')
  assert.equal(fox.tick(.5).ended,'')
  assert.ok(simulate(starbreak).tick(2).score>0)
})
