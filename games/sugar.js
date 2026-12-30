const colors = ['#ff448f','#55edff','#ffd449','#92ee46','#ba83ff','#ff8140']
const directions = { ArrowLeft:-1, ArrowRight:1, ArrowUp:-8, ArrowDown:8 }
const px = i => 48+i%8*72
const py = i => 48+Math.floor(i/8)*72
const randomSweet = () => Math.floor(Math.random()*colors.length)
const adjacent = (i,j) => j>=0 && j<64 && Math.abs(px(i)-px(j))+Math.abs(py(i)-py(j))===72
function cell(x,y) {
  if (x<12 || y<12 || x>=588 || y>=588) return -1
  return Math.floor((y-12)/72)*8+Math.floor((x-12)/72)
}
function swap(board,i,j) {
  ;[board[i],board[j]] = [board[j],board[i]]
}
function matches(board) {
  const clear = new Set()
  for (let i=0;i<64;i++) {
    for (const d of [1,8]) {
      if (d===1 && i%8>5) continue
      if (board[i]===board[i+d] && board[i]===board[i+2*d]) {
        clear.add(i).add(i+d).add(i+2*d)
      }
    }
  }
  return clear
}
function findMove(board) {
  for (let i=0;i<64;i++) {
    for (const j of [i+1,i+8]) {
      if (!adjacent(i,j) || board[i]===board[j]) continue
      swap(board,i,j)
      const valid = matches(board).size>0
      swap(board,i,j)
      if (valid) return [i,j]
    }
  }
}
function fill(board) {
  for (let i=0;i<64;i++) {
    let sweet = randomSweet()
    while ((i%8>=2 && board[i-1]===sweet && board[i-2]===sweet) ||
      (i>=16 && board[i-8]===sweet && board[i-16]===sweet)) {
      sweet = (sweet+1)%colors.length
    }
    board[i] = sweet
  }
  // Guarantee one opening even when random generation produces a dead board.
  if (!findMove(board)) {
    for (let i=0;i<64;i++) board[i] = (i%8+Math.floor(i/8))%colors.length
    board[2] = board[9] = 0
  }
}

export default function sugar({ c, rect, dot, label, effect, status, score, end }) {
  const board = [], fall = Array(64).fill(0)
  fill(board)
  let hint = findMove(board), cursor = -1, selected = -1, pair, clear = new Set()
  let moves = 24, points = 0, chain = 0, time = 0, phase = 'idle'
  function report(extra='') {
    status(points.toLocaleString() + ' / 1,500 · ' + moves + ' moves' + extra)
  }
  report()
  function attempt(i,j) {
    if (phase!=='idle' || i<0 || !adjacent(i,j)) return
    selected = cursor = -1
    pair = [i,j]
    time = 0
    chain = 0
    phase = 'swap'
  }
  function choose(i) {
    if (phase!=='idle' || i<0) return
    time = 0
    if (selected>=0 && adjacent(selected,i)) attempt(selected,i)
    else selected = selected===i ? -1 : i
  }
  function key(k) {
    if (phase!=='idle') return
    if (cursor<0) cursor = 27
    if (k===' ' || k==='Enter') choose(cursor)
    else if (adjacent(cursor,cursor+directions[k])) cursor += directions[k]
    time = 0
  }
  function pop() {
    chain++
    points += clear.size*10*chain
    score(points)
    effect?.('pop')
    report(chain>1 ? ' · ×'+chain : '')
    phase = 'pop'
  }
  function refill() {
    for (let x=0;x<8;x++) {
      let dest = x+56
      for (let i=dest;i>=0;i-=8) {
        if (clear.has(i)) continue
        board[dest] = board[i]
        fall[dest] = py(dest)-py(i)
        dest -= 8
      }
      const distance = py(dest)+24
      for (;dest>=0;dest-=8) {
        board[dest] = randomSweet()
        fall[dest] = distance
      }
    }
    clear.clear()
    phase = 'fall'
  }
  function update(dt) {
    time += dt
    if (phase==='swap' && time>=.15) {
      time = 0
      swap(board,...pair)
      clear = matches(board)
      if (!clear.size) {
        phase = 'reverse'
        effect?.('invalid')
      } else {
        moves--
        pop()
      }
    } else if (phase==='reverse' && time>=.15) {
      swap(board,...pair)
      phase = 'idle'
      time = 0
    } else if (phase==='pop' && time>=.21) {
      refill()
      time = 0
    } else if (phase==='fall' && time>=.25) {
      time = 0
      clear = matches(board)
      if (clear.size) return pop()
      if (points>=1500 || !moves) return end((points>=1500 ? 'Sweet victory! · ' : 'Out of moves · ')+points,points)
      hint = findMove(board)
      if (!hint) {
        fill(board)
        hint = findMove(board)
        report(' · New board')
      } else report()
      phase = 'idle'
    }
  }
  const dark = ['#c41659','#0372cb','#eb7200','#22952c','#7123cc','#cb271a']
  const bright = ['#ffb0cb','#c7ffff','#ffffad','#edff95','#efc2ff','#ffde77']
  const shapes = [
    'M-25 0A25 25 0 1 0 25 0A25 25 0 1 0 -25 0Z',
    'M-26 -7L-14 -22H14L26 -7L0 25Z',
    'M0 -27L8 -11L27 -8L14 5L17 23L0 15L-17 23L-14 5L-27 -8L-8 -11Z',
    'M-20 -7Q-20 -22 -6 -22H6Q21 -22 21 -7V7Q21 22 6 22H-6Q-20 22 -20 7Z',
    'M-23 -1C-12 -16 26 -9 26 3C26 19 -2 23 -18 15Q-30 10 -23 -1Z',
    'M0 -26C36 3 22 23 0 23C-22 23 -36 3 0 -26Z'
  ]
  const candyArt = []
  // Reuse six small, high-resolution sprites while animating all 64 cells.
  function paint(t) {
    const image = document.createElement('canvas')
    image.width = image.height = 144
    const g = image.getContext('2d')
    g.setTransform(2,0,0,2,72,72)
    if (t===4) {
      g.rotate(-.78)
      g.translate(0,-5)
    }
    const shape = new Path2D(shapes[t])
    const glaze = g.createLinearGradient(0,-24,0,26)
    glaze.addColorStop(0,bright[t])
    glaze.addColorStop(.45,colors[t])
    glaze.addColorStop(.82,dark[t])
    glaze.addColorStop(1,colors[t])
    g.lineJoin='round'
    g.lineCap='round'
    g.strokeStyle='#220f42'
    g.lineWidth=7
    g.translate(0,3)
    g.stroke(shape)
    g.translate(0,-3)
    g.strokeStyle=dark[t]
    g.lineWidth=5
    g.stroke(shape)
    g.fillStyle=glaze
    g.fill(shape)
    g.clip(shape)
    g.strokeStyle='#ffffff7d'
    g.lineWidth=2.5
    g.stroke(shape)
    if (t===0) {
      g.strokeStyle='#fff1c8'
      g.lineWidth=5
      g.beginPath()
      for (let i=0;i<110;i++) g.lineTo(.23*i*Math.cos(i*.12),.23*i*Math.sin(i*.12))
      g.stroke()
    } else if (t===1) {
      g.fillStyle='#ffffff6b'
      g.fill(new Path2D('M-26 -7H26L12 -18H-10Z M-15 -7L0 25L-4 -7Z'))
      g.fillStyle='#1f63c962'
      g.fill(new Path2D('M13 -7L0 25L26 -7Z'))
    } else if (t===2) {
      g.fillStyle='#fff8a4'
      g.fill(new Path2D('M0 -27L-7 -11L0 0L7 -11Z M-27 -8L-14 5L0 0Z M27 -8L14 5L0 0Z'))
    } else if (t===3 || t===4) {
      g.save()
      g.rotate(.55)
      g.fillStyle='#fffede91'
      for (let i=-2;i<=2;i++) g.fillRect(i*16-4,-35,7,70)
      g.restore()
    }
    g.fillStyle='#fff4'
    g.beginPath()
    g.ellipse(-6,-14,22,12,-.25,0,Math.PI*2)
    g.fill()
    g.fillStyle='#fffc'
    g.beginPath()
    g.ellipse(-9,t===4?1:-10,7,3,-.42,0,Math.PI*2)
    g.fill()
    return image
  }
  function draw() {
    rect(0,0,600,600,'#ff8ac8')
    rect(4,4,592,592,'#82369f',14)
    rect(9,9,582,582,'#2e144f',12)
    for (let i=0;i<64;i++) {
      let color = (Math.floor(i/8)+i)%2 ? '#482464' : '#592d79'
      if (phase==='idle' && time>5 && hint.includes(i)) color = '#aa5da8'
      if (i===cursor) color = '#26acc5'
      if (i===selected) color = '#ffda57'
      rect(px(i)-35,py(i)-35,70,70,color,11)
      rect(px(i)-32,py(i)-34,64,5,'#ffbffd22',3)
      rect(px(i)-32,py(i)+29,64,5,'#230d512b',3)
    }
    for (let i=0;i<64;i++) {
      let x = px(i), y = py(i), size = 1
      if (phase==='idle' && time>5 && hint.includes(i)) size+=.06*Math.sin(time*6)
      if (phase==='fall') y -= (1-(time/.25)**2)*fall[i]
      if ((phase==='swap' || phase==='reverse') && pair.includes(i)) {
        const other = pair[0]===i ? pair[1] : pair[0]
        x += (px(other)-x)*time/.15
        y += (py(other)-y)*time/.15
      }
      if (phase==='pop' && clear.has(i)) {
        size = 1-time/.21
        for (let j=0;j<6;j++) {
          const r = 22+time*95
          dot(x+Math.cos(j*1.05)*r,y+Math.sin(j*1.05)*r,5*size,colors[board[i]])
        }
      }
      const t = board[i]
      candyArt[t] ??= paint(t)
      c.drawImage(candyArt[t],x-36*size,y-36*size,72*size,72*size)
    }
    if (phase==='pop') {
      const i = [...clear][Math.floor(clear.size/2)]
      const bonus='+'+clear.size*10*chain
      label(bonus,px(i),py(i)-time*65+3,40,'#481542')
      label(bonus,px(i),py(i)-time*65,40,'#fff8ce')
    }
  }
  return { draw, update, key,
    tap(x,y) { cursor = -1; choose(cell(x,y)) },
    swipe(dir,x,y) {
      const i = cell(x,y)
      attempt(i,i+directions[dir])
    }
  }
}
