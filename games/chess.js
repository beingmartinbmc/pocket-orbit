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
// Local vector silhouettes stay legible on platforms without chess glyphs.
const crowns = {
  k: 'M-13 -4Q-28 -20 -15 -20Q-7 -20 0 -11Q7 -20 15 -20Q28 -20 13 -4Z M-3 -12V-21H-8V-26H-3V-31H3V-26H8V-21H3V-12Z',
  q: 'M-14 -4L-21 -21L-10 -13L-11 -26L-4 -14L0 -28L5 -14L11 -26L10 -13L21 -21L14 -4Z',
  b: 'M-11 -4Q-23 -14 0 -27Q4 -25 7 -22L-1 -12L10 -19Q18 -10 11 -4Z',
  n: 'M-18 17Q-21 -3 -13 -16Q-9 -23 3 -24L9 -29L10 -19L22 -5L17 3L6 -2L4 1L15 17Z',
  r: 'M-14 -4L-19 -10V-24H-11V-17H-5V-24H5V-17H11V-24H19V-10L14 -4Z',
  p: 'M-6 -3A11 11 0 1 1 6 -3Z'
}
export default function chess({c, rect, dot, label, status, end, effect}, solo) {
  let s=initial(), selected=-1, options=[], previous=[], promote=-1
  const seen = new Map()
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
    const capture = s.board[to]!=='.' || (s.board[selected].toLowerCase()==='p' && to===s.ep)
    previous = [selected,to]
    s = move(s,selected,to,choice)
    selected = promote = -1
    options = []
    effect?.(check(s,s.turn) ? 'check' : capture ? 'capture' : 'chess')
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
  function pieceAt(piece,x,y,size=1) {
    const p = piece.toLowerCase(), white = side(piece)===1
    const ink = white ? '#552f23' : '#0c1125'
    const gold = white ? '#bb782c' : '#ffcc66'
    c.save()
    c.translate(x,y)
    c.scale(size,size)
    if (p==='p') c.scale(.88,.88)
    const body = c.createLinearGradient(-21,0,21,0)
    const stops = white ? ['#d8913e','#fff1bf','#fffef2','#f9d688','#c5802d'] : ['#162039','#4c617e','#252f50','#10162e','#353664']
    stops.forEach((color,i)=>body.addColorStop(i/4,color))
    c.lineJoin='round'
    function carve(path) {
      const shape = new Path2D(path)
      c.strokeStyle=ink
      c.lineWidth=3
      c.stroke(shape)
      c.fillStyle=body
      c.fill(shape)
    }
    c.beginPath()
    c.ellipse(1,25,25,6,0,0,Math.PI*2)
    c.fillStyle='#151d2f55'
    c.fill()
    if (p!=='n') carve('M-17 17Q-8 8 -10 -3H10Q8 8 17 17Z')
    carve(crowns[p])
    if (p==='n') {
      dot(8,-14,2.1,gold)
      for (let i=0;i<3;i++) rect(-17-i,-8+i*6,7,2,gold,1)
    } else {
      rect(-14,-5,28,6,ink,3)
      rect(-13,-4,26,3,gold,2)
    }
    if (p==='q') for (const i of [-2,-1,0,1,2]) dot(i*10,-28+i*i*1.7,2.7,gold)
    if (p==='b') dot(0,-27,3.5,gold)
    if (p==='p') dot(-4,-18,2.4,'#ffffffb0')
    carve('M-22 25V21L-17 16H17L22 21V25Z')
    rect(-18,17,36,2,gold,1)
    c.restore()
  }
  function draw() {
    const checked = check(s,s.turn)
    s.board.forEach((piece,i) => {
      const x = i%8*75, y = row(i)*75
      const dark = (i+row(i))%2
      const finish = c.createLinearGradient(x,y,x+45,y+75)
      finish.addColorStop(0,dark?'#448888':'#fff4d3')
      finish.addColorStop(1,dark?'#21575e':'#e8bc87')
      rect(x,y,75,75,finish)
      rect(x,y,75,2,'#ffffff24')
      rect(x,y+73,75,2,'#321f3c26')
      if (previous.includes(i)) rect(x,y,75,75,'#f7db52a6')
      if (i===selected) rect(x,y,75,75,'#c4f65a')
      if (checked && piece===(s.turn===1?'K':'k')) rect(x,y,75,75,'#ed5264')
      const axis = dark ? '#ffeed8' : '#286165'
      if (i%8===0) label(8-row(i),8,y+10,16,axis)
      if (row(i)===7) label('abcdefgh'[i%8],x+67,y+65,16,axis)
      if (options.includes(i)) {
        dot(x+37.5,y+37.5,piece==='.'?12:35,'#123c4bb5')
        dot(x+37.5,y+37.5,piece==='.'?7:32,piece==='.'?'#adfb8e':'#f77e66')
      }
      if (piece!=='.') pieceAt(piece,x+37.5,y+37.5)
    })
    if (cursor>=0) {
      const x=cursor%8*75, y=row(cursor)*75
      c.strokeStyle='#482975'
      c.lineWidth=5
      c.strokeRect(x+3,y+3,69,69)
    }
    if (promote>=0) {
      rect(0,0,600,600,'#11142dbb')
      label('Choose a piece',300,212,37)
      rect(58,238,484,124,'#fbf4d6',12)
      rect(60+option*120,240,120,120,'#bbff6e',12)
      ;[...'qrbn'].forEach((p,i)=>pieceAt(s.turn===1?p.toUpperCase():p,120+i*120,300,1.4))
    }
  }
  function think() {
    const [from,to] = chooseMove(s)
    selected = from
    play(to)
  }
  return { tap, key, draw, botTurn:()=>s.turn===-1, think }
}
