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
// A rainbow has no match color. Every other special still matches its original sweet.
function runs(board) {
  const lines=[]
  for (const step of [1,8]) {
    for (let i=0;i<64;i++) {
      const color=board[i].color
      if (color<0 || (adjacent(i,i-step) && board[i-step].color===color)) continue
      const cells=[i]
      for (let j=i+step;adjacent(j-step,j) && board[j].color===color;j+=step) cells.push(j)
      if (cells.length>=3) lines.push(cells)
    }
  }
  return lines
}
const combo = (a,b) => a.power==='rainbow' || b.power==='rainbow' || !!(a.power && b.power)

// Resolve a swapped board without mutating it. New specials survive the current wave.
export function resolve(board, pair=[]) {
  const clear=new Set(), created=new Map(), bursts=[]
  const [i,j]=pair, a=board[i], b=board[j]
  const combined=pair.length && combo(a,b)
  function blast(at,kind,radius=1) {
    bursts.push({at,kind,radius})
    if (kind==='rainbow') {
      const counts=colors.map(()=>0)
      for (const sweet of board) if (sweet.color>=0) counts[sweet.color]++
      const chosen=counts.indexOf(Math.max(...counts))
      board.forEach(({color},n)=>{if (color===chosen) clear.add(n)})
      return
    }
    board.forEach((_,n)=>{
      const x=Math.abs(n%8-at%8), y=Math.abs((n>>3)-(at>>3))
      if (kind==='row' && !y || kind==='column' && !x ||
          kind==='wrap' && Math.max(x,y)<=radius ||
          kind==='cross' && Math.min(x,y)<radius) clear.add(n)
    })
  }
  if (combined) {
    clear.add(i).add(j)
    if (a.power==='rainbow' || b.power==='rainbow') {
      const other=a.power==='rainbow'?b:a
      bursts.push({at:j,kind:'rainbow',radius:1})
      board.forEach((sweet,n)=>{
        if (other.power==='rainbow') clear.add(n)
        else if (sweet.color===other.color) {
          clear.add(n)
          if (other.power && (pair.includes(n) || !sweet.power)) blast(n,other.power)
        }
      })
    } else if (a.power==='wrap' && b.power==='wrap') blast(j,'wrap',2)
    else blast(j,'cross',a.power==='wrap' || b.power==='wrap'?2:1)
  } else {
    const lines=runs(board)
    for (const line of lines) for (const n of line) clear.add(n)
    // Merge intersecting lines into one shape, with five in a line taking priority.
    while (lines.length) {
      let longest=lines.pop(), crossing
      const group=new Set(longest)
      for (let k=lines.length-1;k>=0;k--) {
        const intersection=lines[k].find(n=>group.has(n))
        if (intersection===undefined) continue
        crossing=intersection
        const [line]=lines.splice(k,1)
        for (const n of line) group.add(n)
        if (line.length>longest.length) longest=line
        k=lines.length
      }
      if (crossing===undefined && longest.length<4) continue
      let power=longest[1]-longest[0]===1?'row':'column'
      if (longest.length>=5) power='rainbow'
      else if (crossing!==undefined) power='wrap'
      const moved=[j,i].find(n=>longest.includes(n))
      const at=power==='wrap'?crossing:moved ?? longest[Math.floor(longest.length/2)]
      created.set(at,{color:power==='rainbow'?-1:board[at].color,power})
    }
  }
  // Set iteration visits new additions once, so overlapping blasts chain without loops.
  for (const n of clear) {
    if (board[n].power && !(combined && pair.includes(n))) blast(n,board[n].power)
  }
  for (const n of created.keys()) clear.delete(n)
  return {clear,created,bursts}
}

function findMove(board) {
  let hint
  for (let i=0;i<64;i++) {
    for (const j of [i+1,i+8]) {
      if (!adjacent(i,j)) continue
      if (combo(board[i],board[j])) return [i,j]
      if (hint || board[i].color===board[j].color) continue
      swap(board,i,j)
      if (runs(board).length) hint=[i,j]
      swap(board,i,j)
    }
  }
  return hint
}
function fill(board) {
  for (let i=0;i<64;i++) {
    let color=randomSweet()
    while ((i%8>=2 && board[i-1].color===color && board[i-2].color===color) ||
      (i>=16 && board[i-8].color===color && board[i-16].color===color)) {
      color=(color+1)%colors.length
    }
    board[i]={color}
  }
  // The opening pair also guarantees a move on a reshuffled board.
  board[27].power='row'
  board[28].power='wrap'
}

export default function sugar({ c, rect, dot, label, effect, status, score, end, read, write }) {
  const board = [], fall = Array(64).fill(0)
  const progress=read?.('sugar-progress',null)
  let level=progress?.level || 1, bank=progress?.bank || 0
  let hint, cursor, selected, pair, clear, bursts, created
  let moves, target, points, chain, time, phase
  function report(extra='') {
    status('Level '+level+' · '+points.toLocaleString()+' / '+target.toLocaleString()+' · '+moves+' moves'+extra)
  }
  function begin() {
    fill(board)
    hint=findMove(board)
    cursor=selected=-1
    target=1500+Math.min(10,level-1)*50
    moves=24
    points=time=0
    phase='idle'
    report()
  }
  begin()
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
    points+=clear.size*10*chain
    score(bank+points)
    effect?.(bursts.length?'power':created.size?'merge':'pop')
    const kind=created.values().next().value?.power
    const name={row:'Stripe',column:'Stripe',wrap:'Wrap',rainbow:'Rainbow'}[kind]
    report(bursts.length?' · Blast!':name?' · '+name+'!':chain>1?' · ×'+chain:'')
    phase='pop'
  }
  function refill() {
    for (const [at,candy] of created) board[at]=candy
    for (let x=0;x<8;x++) {
      let dest=x+56
      for (let i=dest;i>=0;i-=8) {
        if (clear.has(i)) continue
        board[dest]=board[i]
        fall[dest]=py(dest)-py(i)
        dest-=8
      }
      const distance=py(dest)+24
      for (;dest>=0;dest-=8) {
        // Avoid runaway refills on long chains, even with a repeating random source.
        let color=randomSweet()
        if (chain>=6) {
          while ((dest<48 && board[dest+8].color===color && board[dest+16].color===color) ||
            (x>=2 && board[dest-1].color===color && board[dest-2].color===color)) color=(color+1)%colors.length
        }
        board[dest]={color}
        fall[dest]=distance
      }
    }
    phase='fall'
  }
  function update(dt) {
    time+=dt
    if (phase==='swap' && time>=.15) {
      time=0
      swap(board,...pair)
      ;({clear,created,bursts}=resolve(board,pair))
      if (!clear.size) {
        phase='reverse'
        effect?.('invalid')
      } else {
        moves--
        pop()
      }
    } else if (phase==='reverse' && time>=.15) {
      swap(board,...pair)
      phase='idle'
      time=0
    } else if (phase==='pop' && time>=.32) {
      refill()
      time=0
    } else if (phase==='fall' && time>=.25) {
      time=0
      ;({clear,created,bursts}=resolve(board))
      if (clear.size) return pop()
      if (points>=target) {
        bank+=points
        effect?.('cheer')
        phase='won'
        write?.('sugar-progress',{level:level+1,bank})
        return
      }
      if (!moves) return end('Out of moves · Retry level '+level,bank+points)
      hint=findMove(board)
      if (!hint) {
        fill(board)
        hint=findMove(board)
        report(' · New board')
      } else report()
      phase='idle'
    } else if (phase==='won' && time>=1.4) {
      level++
      begin()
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
  function powerArt(power,x,y,size) {
    c.save()
    c.translate(x,y)
    c.scale(size,size)
    if (power==='rainbow') {
      dot(0,1,31,'#260e49')
      dot(0,0,29,'#fff8ce')
      dot(0,0,26,'#39085c')
      for (let i=0;i<6;i++) {
        const a=i*Math.PI/3+time*.8
        dot(Math.cos(a)*18,Math.sin(a)*18,6,colors[i])
        dot(Math.cos(a)*18-1,Math.sin(a)*18-2,2,'#fff')
      }
      label('★',0,2,21,'#fffad2','sans-serif')
    } else if (power==='wrap') {
      rect(-7,-27,14,54,'#792951',3)
      rect(-27,-7,54,14,'#792951',3)
      rect(-4,-26,8,52,'#ffe26b',2)
      rect(-26,-4,52,8,'#ffe26b',2)
      for (const side of [-1,1]) {
        dot(side*9,-20,10,'#742554')
        dot(side*9,-20,7,'#ffde57')
        dot(side*9,-20,3,'#de7051')
      }
      dot(0,-15,6,'#fff8e6')
      dot(0,0,6,'#fff')
    } else {
      if (power==='column') c.rotate(Math.PI/2)
      for (const offset of [-8,0,8]) {
        rect(-20,offset-3,40,6,'#592352',2)
        rect(-20,offset-2,40,4,'#fff',2)
      }
      for (const side of [-1,1]) {
        for (let i=0;i<4;i++) rect(side*(20+i*3)-2,-10+i*2.5,4,20-i*5,i===3?'#fff8ac':'#fff')
      }
    }
    c.restore()
  }
  function blastArt() {
    c.save()
    c.globalAlpha=.85*(1-time/.32)
    for (const {at,kind,radius} of bursts) {
      const x=px(at), y=py(at)
      for (let offset=1-radius;offset<radius;offset++) {
        if (kind==='row' || kind==='cross') rect(12,y-6+offset*72,576,12,'#fffb9d',5)
        if (kind==='column' || kind==='cross') rect(x-6+offset*72,12,12,576,'#c4fffe',5)
      }
      if (kind==='wrap' || kind==='rainbow') {
        c.strokeStyle=kind==='wrap'?'#ffcd6b':'#fff9e8'
        c.lineWidth=8
        c.beginPath()
        c.arc(x,y,12+time*255*radius,0,2*Math.PI)
        c.stroke()
      }
    }
    c.restore()
  }
  function draw() {
    rect(0,0,600,600,'#ff8ac8')
    rect(4,4,592,592,'#82369f',14)
    rect(9,9,582,582,'#2e144f',12)
    for (let i=0;i<64;i++) {
      let color = (Math.floor(i/8)+i)%2 ? '#482464' : '#592d79'
      if (board[i].power) color='#854a94'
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
        size = 1-time/.32
        for (let j=0;j<6;j++) {
          const r = 22+time*95
          dot(x+Math.cos(j*1.05)*r,y+Math.sin(j*1.05)*r,5*size,colors[board[i].color] || '#ffd846')
        }
      }
      const t = Math.max(0,board[i].color)
      candyArt[t] ??= paint(t)
      c.drawImage(candyArt[t],x-36*size,y-36*size,72*size,72*size)
      if (board[i].power) powerArt(board[i].power,x,y,size)
    }
    if (phase==='won') {
      rect(0,0,600,600,'#200b359c')
      rect(98,216,404,166,'#491a6e',24)
      label('Level '+level+' clear!',300,270,53,'#fff9ae')
      label('Next up · Level '+(level+1),300,328,34)
    }
    if (phase==='pop') {
      blastArt()
      const i = [...clear][Math.floor(clear.size/2)]
      const bonus=(bursts.length>1?'Combo!  ':'')+'+'+clear.size*10*chain
      const x=Math.max(135,Math.min(465,px(i))), y=Math.max(28,py(i)-time*65)
      label(bonus,x,y+3,40,'#481542')
      label(bonus,x,y,40,'#fff8ce')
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
