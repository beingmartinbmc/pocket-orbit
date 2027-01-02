const palette={k:'#25314e',w:'#fffef4',r:'#dc294b',p:'#fa6692',h:'#ffb3c4',g:'#148456',
  l:'#71c73c',y:'#ffe047',o:'#f58026',b:'#1376be',t:'#1ac4d0',v:'#8242b7',a:'#c783eb'}
const symbols=[
  // Lantern, bamboo, butterfly, pearl, koi, panda and lotus.
  ['....kkk....','...kyyyk...','..krrrrrk..','.krpryrprk.','.krpryrprk.','.krryyyrrk.','.krpryrprk.','..krrrrrk..','...kyyyk...','....rrr....','....r.r....'],
  ['....gg.....','....ll...gg','gg..gl..gl.','.lg.gl.gg..','..ggggg....','....ll.....','....gl..llg','.gg.gl.gg..','..ggggg....','....ll.....','....gg.....'],
  ['.k.......k.','kkk.k.k.kkk','kaak.k.kaak','kvavkkkvavk','.kvvkkkvvk.','..kkkykkk..','.kavkkkvak.','.kav.k.vak.','..kk...kk..','..v.....v..','...........'],
  ['....bbb....','..bbtttbb..','.btwwwtttb.','.btwwttttb.','btwtttttttb','btttttttbtb','bttttttbbtb','.btttbbbtb.','.bbbbbbbbb.','..bbtttbb..','....bbb....'],
  ['.......r...','......rrr..','r...roooor.','rr.rooyoorr','roroyyyowkr','.royyyyyorr','roroyyyoorr','rr.roooorr.','r...rrror..','......rr...','...........'],
  ['.kkk...kkk.','kkkkkkkkkkk','kkwwwwwwwkk','.kwwwwwwwk.','kwkkwwwkkwk','kkwkkwkkwkk','kwkkwwwkkwk','kwwwwkwwwwk','.kwwkkkwwk.','..kkwwwkk..','....kkk....'],
  ['.....p.....','....php....','.p..php..p.','.phpphpphp.','.phhhphhhp.','..pphhhpp..','p..pphpp..p','hppppppppph','.phpyyyphp.','..ppppppp..','..ggggggg..'],
  // Coin, mountain, fan, cherries and pagoda.
  ['....ooo....','..ooyyyoo..','.oywwwyyyo.','.oyoooooyo.','oyoowwwooyo','oyoowwwooyo','oyoowwwooyo','.oyoooooyo.','.oyyyyyyyo.','..ooyyyoo..','....ooo....'],
  ['.......rrr.','...b...ryr.','..bwb..rrr.','..bwb......','.bwwwbb....','.btwtbwb...','bttttbwwb..','btbbbtbwtb.','bbbbttttttb','.ggggggggg.','...........'],
  ['...kkkkk...','.kktttttkk.','kttwtwtwttk','ktwtwtwtwtk','.ktwtwtwtk.','..kootook..','...kokok...','....kok....','....kyk....','.....k.....','.....o.....'],
  ['.......gg..','..lll.gg...','...lggg....','...g.g.....','..g...g....','.rrr...rrr.','rwhrr.rwhrr','rprrr.rprrr','rrrrr.rrrrr','.rrr...rrr.','...........'],
  ['.....y.....','....oro....','...orrro...','.kkrrrrrkk.','...ryryr...','..orrrrro..','kkrrrrrrrkk','..ryryryr..','..ryrrryr..','.rrrrrrrrr.','kkkkkkkkkkk']
]

const cols=8, rows=7
const point=i=>[i%cols,Math.floor(i/cols)]
const X=x=>Math.min(583,Math.max(17,69+x*66))
const Y=y=>Math.min(580,Math.max(77,127+y*66))

// Any two-bend route has a horizontal or vertical middle segment. Include the
// empty border outside the grid, and prefer fewer bends, then shorter paths.
export function link(board,a,b) {
  if (a===b || board[a]==null || board[a]!==board[b]) return
  const from=point(a), to=point(b)
  const [ax,ay]=from,[bx,by]=to
  let best, distance=Infinity
  function check(c,d) {
    const path=[from,c,d,to].filter(([x,y],i,p)=>!i || x!==p[i-1][0] || y!==p[i-1][1])
    if (best && best.length<path.length) return
    let steps=0
    for (let i=1;i<path.length;i++) {
      let [x,y]=path[i-1]
      const [tx,ty]=path[i]
      while (x!==tx || y!==ty) {
        x+=Math.sign(tx-x)
        y+=Math.sign(ty-y)
        steps++
        if (i===path.length-1 && x===tx && y===ty) break
        if (x>=0 && x<cols && y>=0 && y<rows && board[y*cols+x]!=null) return
      }
    }
    if (!best || path.length<best.length || steps<distance) {
      distance=steps
      best=path
    }
  }
  for (let x=-1;x<=cols;x++) check([x,ay],[x,by])
  for (let y=-1;y<=rows;y++) check([ax,y],[bx,y])
  return best
}

function findPair(board) {
  for (let i=0;i<board.length;i++) {
    if (board[i]==null) continue
    for (let j=i+1;j<board.length;j++) if (link(board,i,j)) return [i,j]
  }
}

function shuffle(board) {
  const slots=board.flatMap((v,i)=>v==null?[]:[i])
  function swap(i,j) { [board[i],board[j]]=[board[j],board[i]] }
  for (let n=slots.length-1;n>0;n--) swap(slots[n],slots[Math.floor(Math.random()*(n+1))])
  const pair=findPair(board)
  if (pair) return pair
  // The first two occupied cells share a clear row or a path via the left edge.
  const [a,b]=slots
  swap(b,slots.find(i=>i!==a && board[i]===board[a]))
  return [a,b]
}

export default function connect({c,sky,dot,rect,label,sprite,effect,status,score,read,write}) {
  const saved=read?.('connect-progress')
  let stage=saved?.stage || 1, points=saved?.points || 0
  let board, remaining, pair, selected, cursor, path, mode, streak, last, bonus
  let time=0, age=0, phase='idle', tip=0, notice='', shifts=[]
  function report(extra='') {
    status('Board '+stage+' · '+remaining+' pairs · '+points+' pts'+extra)
  }
  function begin() {
    remaining=cols*rows/2
    mode=(stage-1)%3
    const types=Math.min(symbols.length,6+stage)
    board=Array.from({length:cols*rows},(_,i)=>Math.floor(i/2)%types)
    pair=shuffle(board)
    selected=cursor=-1
    tip=streak=0
    phase='idle'
    notice=''
    report()
  }
  begin()

  function hint() {
    if (phase!=='idle') return
    tip=3
    selected=-1
    streak=0
    effect('bell')
    report(' · Try the gold pair')
  }
  function choose(i) {
    if (phase!=='idle' || board[i]==null) return
    tip=0
    notice=''
    if (selected<0 || selected===i) {
      selected=selected===i?-1:i
      effect('pawn')
      report()
      return
    }
    path=link(board,selected,i)
    if (!path) {
      report(board[selected]===board[i]?' · Path blocked':' · Match the symbols')
      selected=i
      effect('invalid')
      return
    }
    streak=time-last<4?Math.min(5,streak+1):1
    last=time
    bonus=(100+25*(path.length-2))*streak
    points+=bonus
    score(points)
    remaining--
    if (!remaining) write?.('connect-progress',{stage:stage+1,points})
    phase='flash'
    age=0
    effect(streak>2?'power':'merge')
    report()
  }

  function removePair() {
    for (const [x,y] of [path[0],path.at(-1)]) board[y*cols+x]=null
    selected=-1
    path=null
    age=0
    if (!remaining) {
      phase='won'
      effect('cheer')
      return
    }
    // Compact toward the active edge, recording offsets for the short slide.
    shifts=[]
    if (mode) {
      const down=mode===1
      const step=down?-cols:1
      for (let lane=0;lane<(down?cols:rows);lane++) {
        let dest=down?lane+(rows-1)*cols:lane*cols
        for (let i=dest;down?i>=0:i<(lane+1)*cols;i+=step) {
          if (board[i]==null) continue
          if (dest!==i) {
            shifts[dest]=(i-dest)/step
            board[dest]=board[i]
            board[i]=null
          }
          dest+=step
        }
      }
    }
    phase=shifts.length?'slide':'idle'
    pair=findPair(board)
    if (!pair) {
      pair=shuffle(board)
      phase='idle'
      notice='Reshuffled'
      effect('dice')
      report(' · Reshuffled')
    }
  }

  function key(k) {
    if (phase!=='idle') return
    if (k==='Enter') return hint()
    if (cursor<0) cursor=board.findIndex(v=>v!=null)
    if (k===' ') choose(cursor)
    if (k==='ArrowLeft' && cursor%cols) cursor--
    if (k==='ArrowRight' && cursor%cols<cols-1) cursor++
    if (k==='ArrowUp' && cursor>=cols) cursor-=cols
    if (k==='ArrowDown' && cursor<board.length-cols) cursor+=cols
  }
  function tap(x,y) {
    if (x>=437 && y<70) return hint()
    const col=Math.floor((x-36)/66), row=Math.floor((y-94)/66)
    cursor=-1
    if (col>=0 && col<cols && row>=0 && row<rows) choose(row*cols+col)
  }
  function update(dt) {
    age+=dt
    time+=dt
    if (tip>0 && (tip-=dt)<=0) report()
    if (phase==='flash' && age>.3) removePair()
    else if (phase==='slide' && age>.19) phase='idle'
    else if (phase==='won' && age>1.3) { stage++; begin() }
  }
  function draw() {
    sky('#154747','#156758','#103038')
    rect(10,69,580,521,'#092f36',22)
    rect(13,72,574,515,'#238370',20)
    rect(17,76,566,507,'#0d504a',16)
    for (let i=0;i<board.length;i++) rect(X(i%cols)-29,Y(Math.floor(i/cols))-31,58,61,'#134440',8)
    for (let i=0;i<board.length;i++) {
      const [u,v]=point(i)
      let x=X(u), y=Y(v)
      if (board[i]!=null) {
        const shift=phase==='slide' && shifts[i]?66*shifts[i]*(1-age/.19)**2:0
        if (mode===1) y-=shift
        else x+=shift
        const lit=selected===i || tip>0 && pair.includes(i)
        if (lit) dot(x,y,38+Math.sin(time*8)*2,'#fff28679')
        rect(x-31,y-32,62,65,'#052f33',9)
        rect(x-29,y-31,58,62,lit?'#e28124':'#46b69a',8)
        rect(x-29,y-31,58,56,lit?'#ffdc5b':'#ffefc5',8)
        rect(x-25,y-29,50,4,lit?'#fff9a5':'#fffcf6',3)
        rect(x-24,y+20,48,4,lit?'#ffad2c':'#eaca92',3)
        sprite(symbols[board[i]],palette,x,y-3,4)
      }
      if (cursor===i) for (const d of [-1,1]) for (const s of [-1,1]) {
        rect(x+d*31,y+s*31,-d*15,-s*4,'#95feff')
        rect(x+d*31,y+s*31,-d*4,-s*15,'#95feff')
      }
    }
    if (path) {
      c.lineJoin='round'
      c.lineCap='round'
      c.beginPath()
      for (const [x,y] of path) c.lineTo(X(x),Y(y))
      for (const [w,color] of [[16,'#fddc4966'],[8,'#ffaa28'],[4,'#fffed5']]) {
        c.lineWidth=w
        c.strokeStyle=color
        c.stroke()
      }
      for (const [x,y] of path) dot(X(x),Y(y),6,'#fffafa')
      const [x,y]=path.at(-1)
      label('+'+bonus,X(x),Y(y)-age*70-6,36,'#31263a')
      label('+'+bonus,X(x),Y(y)-age*70-9,36,'#fff8ac')
    }
    rect(15,11,410,48,'#092e36',13)
    label('BOARD '+stage,92,36,29,'#ffe99b')
    label(['STILL','FALL ↓','FLOW ←'][mode],239,36,26,'#a0f8dc')
    label('×'+(time-last<4?streak:0),370,36,29,'#fff5d2')
    rect(438,11,147,49,'#a86624',12)
    rect(438,9,147,45,'#ffda76',12)
    label('HINT',511,33,33,'#423039')
    if (phase==='won' || (notice && age<.8)) {
      rect(109,270,382,84,'#072732ef',16)
      label(phase==='won'?'Board '+stage+' clear!':notice,300,314,44,'#ffeb8d')
    }
  }
  return {draw,update,tap,key}
}
