const side = p => !p || p === '.' ? 0 : p === p.toUpperCase() ? 1 : -1
const name = turn => turn === 1 ? 'White' : 'Black'
const row = i => Math.floor(i / 8)
const inside = (x,y) => x>=0 && x<8 && y>=0 && y<8
const diagonal = [[1,1],[1,-1],[-1,1],[-1,-1]]
const straight = [[1,0],[0,1],[-1,0],[0,-1]]
const directions = [...straight,...diagonal]
const jumps = [[1,2],[1,-2],[-1,2],[-1,-2],[2,1],[2,-1],[-2,1],[-2,-1]]
export function initial() {
  return { board:[...'rnbqkbnrpppppppp' + '.'.repeat(32) + 'PPPPPPPPRNBQKBNR'], turn:1, rights:[0,7,56,63], ep:-1, clock:0 }
}
function targets({board, ep}, from, attack = false) {
  const piece = board[from], who = side(piece), type = piece.toLowerCase()
  const x = from%8, y = row(from), result = []
  if (type === 'p') {
    for (const f of [x-1,x+1]) {
      const dest = (y-who)*8+f
      if (inside(f,y-who) && (attack || side(board[dest]) === -who || dest === ep)) result.push(dest)
    }
    if (!attack && board[from-8*who] === '.') {
      result.push(from-8*who)
      if (y === (who===1 ? 6 : 1) && board[from-16*who] === '.') result.push(from-16*who)
    }
    return result
  }
  const offsets = { n:jumps, b:diagonal, r:straight, k:directions, q:directions }[type]
  for (const [dx,dy] of offsets) {
    for (let a=x+dx,b=y+dy; inside(a,b); a+=dx,b+=dy) {
      const dest = b*8+a
      if (side(board[dest]) !== who) result.push(dest)
      if (board[dest] !== '.' || type==='n' || type==='k') break
    }
  }
  return result
}
function check(s, who) {
  const king = s.board.indexOf(who===1 ? 'K' : 'k')
  return s.board.some((p,i) => side(p) === -who && targets(s,i,true).includes(king))
}
export function move(s, from, to, promotion='q') {
  const board = s.board.slice(), piece = board[from], pawn = piece.toLowerCase()==='p'
  const king = piece.toLowerCase()==='k'
  if (pawn && to===s.ep) board[to+8*s.turn] = '.'
  if (king && Math.abs(to-from)===2) {
    const rook = to>from ? from+3 : from-4
    board[(from+to)/2] = board[rook]
    board[rook] = '.'
  }
  board[from] = '.'
  board[to] = pawn && (to<8 || to>=56) ? (s.turn===1 ? promotion.toUpperCase() : promotion) : piece
  return { board, turn:-s.turn, rights:s.rights.filter(i => i!==to && i!==from && !(king && row(i)===row(from))),
    ep:pawn && Math.abs(to-from)===16 ? (from+to)/2 : -1,
    clock:pawn || s.board[to]!=='.' ? 0 : s.clock+1 }
}
export function legal(s, from) {
  if (side(s.board[from]) !== s.turn) return []
  const choices = targets(s,from)
  if (s.board[from].toLowerCase()==='k' && !check(s,s.turn)) {
    for (const rook of s.rights.filter(i => row(i)===row(from))) {
      const dir = Math.sign(rook-from)
      const path = s.board.slice(Math.min(rook,from)+1,Math.max(rook,from))
      if (path.every(p=>p==='.') && !check(move(s,from,from+dir),s.turn)) choices.push(from+2*dir)
    }
  }
  return choices.filter(to => !check(move(s,from,to),s.turn))
}
export function result(s) {
  if (!s.board.some((_,i) => legal(s,i).length)) return check(s,s.turn) ? name(-s.turn)+' wins by mate' : 'Stalemate'
  const pieces = s.board.join('').toLowerCase().replace(/[.k]/g,'')
  if (!pieces || /^[bn]$/.test(pieces)) return 'Draw · Material'
  if (/^b+$/.test(pieces)) {
    const colors = new Set(s.board.flatMap((p,i) => p.toLowerCase()==='b' ? [(row(i)+i)%2] : []))
    if (colors.size===1) return 'Draw · Material'
  }
  if (s.clock>=100) return 'Draw · 50 moves'
}
const value = {p:100,n:310,b:330,r:500,q:900,k:0,'.':0}
function evaluate(s) {
  let total = 0
  s.board.forEach((piece,i) => {
    if (piece==='.') return
    const p = piece.toLowerCase(), color = side(piece)
    const center = 7-Math.abs(i%8-3.5)-Math.abs(row(i)-3.5)
    let bonus = center * (p==='n' || p==='b' ? 6 : 1)
    if (p==='p') bonus += 7*(color===1 ? 6-row(i) : row(i)) + 2*center
    if (p==='k') bonus = [2,6,58,62].includes(i) ? 35 : -center*3
    total += color * (value[p]+bonus)
  })
  return total*s.turn
}
// Negamax with alpha-beta pruning. Order captures first to limit work on phones.
export function chooseMove(position, depth=3) {
  let choice
  function search(s, remaining, alpha, beta) {
    if (!remaining) return evaluate(s)
    const moves = []
    s.board.forEach((_,i) => {
      for (const to of legal(s,i)) {
        const gain = value[s.board[to].toLowerCase()]
        moves.push({ from:i, to, gain })
      }
    })
    if (!moves.length) return check(s,s.turn) ? -100000-remaining : 0
    moves.sort((a,b) => b.gain-a.gain)
    for (const {from,to} of moves) {
      const score = -search(move(s,from,to),remaining-1,-beta,-alpha)
      if (score>alpha) {
        alpha=score
        if (remaining===depth) choice=[from,to]
      }
      if (alpha>=beta) break
    }
    return alpha
  }
  search(position, depth, -Infinity, Infinity)
  return choice
}
export default function chess({rect, dot, label, status, end, tone}, solo) {
  let s=initial(), selected=-1, options=[], previous=[], promote=-1
  const seen = new Map()
  const glyphs = { k:'♚',q:'♛',r:'♜',b:'♝',n:'♞',p:'♟' }
  function announce() {
    const canPass = s.ep>=0 && s.board.some((p,i) => p.toLowerCase()==='p' && legal(s,i).includes(s.ep))
    const key = [s.board.join(''),s.turn,s.rights,canPass?s.ep:-1].join('/')
    seen.set(key, (seen.get(key)||0)+1)
    const message = result(s) || (seen.get(key)>=3 && 'Draw · Repetition')
    status(message || (solo && s.turn===-1 ? 'Computer thinking…' : name(s.turn)+' to move')+(check(s,s.turn)?' · Check':''))
    if (message) end(message)
  }
  announce()
  function play(to, choice) {
    previous = [selected,to]
    s = move(s,selected,to,choice)
    selected = promote = -1
    options = []
    tone(300,200)
    announce()
  }
  function tap(x,y) {
    if (promote>=0) {
      if (y>=240 && y<360 && x>=60 && x<540) play(promote,'qrbn'[Math.floor((x-60)/120)])
      return
    }
    const i = Math.floor(x/75)+8*Math.floor(y/75)
    if (options.includes(i)) {
      if (s.board[selected].toLowerCase()==='p' && (i<8 || i>=56)) {
        promote=i
        status('Choose your promotion')
      } else play(i)
    } else {
      selected = selected===i || side(s.board[i])!==s.turn ? -1 : i
      options = legal(s,selected)
    }
  }
  let cursor=-1, option=0
  function key(k) {
    const select=k==='Enter'||k===' '
    if (promote>=0) {
      if (select) play(promote,'qrbn'[option])
      else option=(option+(k==='ArrowLeft'?3:1))%4
      return
    }
    if (cursor<0) cursor=s.turn===1?52:12
    if (select) tap(cursor%8*75+37,row(cursor)*75+37)
    else {
      const dx=Number(k==='ArrowRight')-Number(k==='ArrowLeft')
      const dy=Number(k==='ArrowDown')-Number(k==='ArrowUp')
      if (inside(cursor%8+dx,row(cursor)+dy)) cursor+=dx+8*dy
    }
  }
  function draw() {
    s.board.forEach((piece,i) => {
      const x = i%8*75, y = row(i)*75
      let color = (i+row(i))%2 ? '#657ab1' : '#c5d7f5'
      if (previous.includes(i)) color = '#a6c68a'
      if (i===selected) color = '#c1ff55'
      rect(x,y,75,75,color)
      if (options.includes(i)) dot(x+37.5,y+37.5,piece==='.'?10:35,'#224b78a3')
      if (piece!=='.') {
        const symbol = glyphs[piece.toLowerCase()]
        label(symbol,x+37,y+42,64,'#172042','Georgia, serif')
        if (side(piece)===1) label(symbol,x+37,y+39,61,'#fffdf6','Georgia, serif')
      }
    })
    if (cursor>=0) {
      const x=cursor%8*75, y=row(cursor)*75
      for (const offset of [0,70]) {
        rect(x+offset,y,5,75,'#5e0d83')
        rect(x,y+offset,75,5,'#5e0d83')
      }
    }
    if (promote>=0) {
      rect(0,0,600,600,'#11142dbb')
      rect(60,240,480,120,'#fbf4d6',12)
      rect(60+option*120,240,120,120,'#bbff6e',12)
      ;[...'qrbn'].forEach((p,i)=>label(glyphs[p],120+i*120,300,75,'#172042','Georgia, serif'))
    }
  }
  function think() {
    const [from,to] = chooseMove(s)
    selected = from
    play(to)
  }
  return { tap, key, draw, botTurn:()=>s.turn===-1, think }
}
