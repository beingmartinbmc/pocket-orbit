const palettes = [
  ['#f44186','#ffadce','#912866'], ['#10d7df','#a4ffff','#2467b8'],
  ['#ffba34','#ffff99','#c94c41'], ['#8be52e','#e7ff75','#2e8e6c']
]
const glyph = [['.xx.','xxxx','xxxx','.xx.'],['.xx.','x..x','x..x','.xx.'],['.xx.','xxxx','.xx.','.xx.'],['x..x','.xx.','.xx.','x..x']]
const pieces = [[[0,0],[0,1],[1,1]], [[0,0],[1,0],[2,0]], [[0,0],[1,0]]]
const width = 8, rows = 12, unit = 45
const range = n => Math.floor(Math.random()*n)
function roll() {
  const base = range(4)
  return pieces[range(pieces.length)].map(([x,y],i)=>[x,y,i===1 ? range(4) : base])
}

export default function gems({rect, dot, sky, label, sprite, score, effect, status, end}) {
  const cells = Array.from({length:rows},()=>Array(width).fill(-1))
  cells[rows-2]=[0,2,-1,-1,-1,-1,3,0]
  cells[rows-1]=[0,1,1,-1,-1,2,2,3]
  let shape = roll(), next = roll(), col = 3, row = 0, elapsed = 0, fall = 0
  let level=1, points = 0, cleared = 0, combo = 0, flash = 0, burst = []
  function report() {
    status('Vault '+level+' · '+points+' pts · '+Math.min(72,cleared)+'/72 gems'+(combo>1?' · ×'+combo:''))
  }
  report()
  function fits(x,y,form=shape) {
    return form.every(([dx,dy])=>cells[y+dy]?.[x+dx]===-1)
  }
  function landing() {
    let y = row
    while (fits(col,y+1)) y++
    return y
  }
  // Each gem settles independently. A single placement can start a chain.
  function collapse() {
    for (let x=0;x<width;x++) {
      let to=rows-1
      for (let y=rows-1;y>=0;y--) if (cells[y][x]!==-1) cells[to--][x]=cells[y][x]
      while (to>=0) cells[to--][x]=-1
    }
    const seen = new Set()
    cells.forEach((line,y)=>line.forEach((color,x)=>{
      if (color===-1 || seen.has(y*width+x)) return
      const group=[[x,y,color]]
      seen.add(y*width+x)
      for (const [a,b] of group) {
        for (const [u,v] of [[a-1,b],[a+1,b],[a,b-1],[a,b+1]]) {
          if (cells[v]?.[u]!==color || seen.has(v*width+u)) continue
          seen.add(v*width+u)
          group.push([u,v,color])
        }
      }
      if (group.length>=4) burst.push(...group)
    }))
    if (burst.length) {
      flash=.24
      points+=burst.length*10*++combo
      cleared+=burst.length
      score(points)
      effect('merge')
      report()
      return
    }
    if (cleared>=72) {
      level++
      cleared-=72
      for (const line of cells) line.fill(-1)
      effect('power')
      report()
    }
    shape=next
    next=roll()
    col=3
    row=0
    fall=0
    if (!fits(col,row)) { effect('hurt'); end('Well full · '+points,points) }
  }
  function place() {
    for (const [x,y,t] of shape) cells[row+y][col+x]=t
    combo=0
    effect('drop')
    collapse()
    report()
  }
  function key(k) {
    if (burst.length) return
    if (k==='ArrowDown' || k===' ' || k==='Enter') {
      row=landing()
      return place()
    }
    if (k==='ArrowUp') {
      const bottom=Math.max(...shape.map(p=>p[1]))
      const rotated=shape.map(([x,y,t])=>[bottom-y,x,t])
      for (const nudge of [0,-1,-2,1]) {
        if (fits(col+nudge,row,rotated)) {
          col+=nudge
          shape=rotated
          effect('pawn')
          break
        }
      }
    } else {
      const n=col+(k==='ArrowLeft'?-1:1)
      if (fits(n,row)) col=n
    }
  }
  function update(dt) {
    elapsed+=dt
    if (burst.length) {
      flash-=dt
      if (flash<=0) {
        for (const [x,y] of burst) cells[y][x]=-1
        burst=[]
        collapse()
      }
    } else if ((fall+=dt)>.84-Math.min(level-1,6)*.04-Math.min(cleared,72)*.006) {
      fall=0
      if (fits(col,row+1)) row++
      else place()
    }
  }
  function tile(x,y,t,size=42) {
    const [color,light,shade]=palettes[t]
    const u=size/14
    rect(x,y,size,size,shade,6)
    rect(x+u,y+u,size-2*u,size-3*u,color,4)
    rect(x+2*u,y+u,10*u,2*u,light)
    rect(x+u,y+3*u,2*u,6*u,light)
    rect(x+3*u,y+11*u,8*u,u,shade)
    sprite(glyph[t],{x:shade},x+7.5*u,y+7*u,u*1.5)
    rect(x+u,y+u,2*u,2*u,'#fff')
  }
  function draw() {
    sky('#130e39','#4a2169','#af538f')
    for (let i=0;i<66;i++) {
      const x=i*107%600,y=i*i*37%600
      dot(x,y,1.3+Math.sin(elapsed*2+i),'#fff4cc')
    }
    for (let i=0;i<20;i++) {
      const h=30+i*37%100
      rect(i*34,600-h,34,h,i%2?'#26194d':'#36165e')
      rect(i*34,600-h,34,6,'#9e56c8')
    }
    rect(24,19,382,566,'#160f36',15)
    rect(27,21,376,558,'#9d74d5',13)
    rect(31,25,368,550,'#33205f',9)
    cells.forEach((line,y)=>line.forEach((t,x)=>{
      const px=36+x*unit,py=31+y*unit
      rect(px,py,43,43,(x+y)%2?'#1d1840':'#171236',4)
      if (t!==-1) tile(px,py,t)
    }))
    if (!burst.length) {
      const floor=landing()
      for (const [x,y,t] of shape) {
        const px=36+(col+x)*unit,py=31+(floor+y)*unit
        rect(px,py,42,42,palettes[t][0]+'a8',7)
        rect(px+3,py+3,36,36,'#211841',6)
        tile(px,31+(row+y)*unit,t)
      }
    }
    for (const [x,y] of burst) {
      const r=flash*83
      dot(57+x*unit,52+y*unit,r,'#fffddc')
    }
    rect(422,33,158,176,'#180f37',13)
    label('NEXT',501,62,30,'#d5beff')
    const half=next.some(p=>p[1])?19:0
    for (const [x,y,t] of next) tile(501+(x-next.length/2)*38+half,122+y*38-half,t,35)
    rect(422,228,158,157,'#180f37',13)
    label('VAULT '+level,501,257,27,'#d5beff')
    label(Math.min(72,cleared)+' / 72',501,308,43,'#fff6ae')
    rect(437,345,128,15,'#47326a',6)
    if (cleared) rect(437,345,128*Math.min(1,cleared/72),15,'#72ecab',6)
    sprite(['.....yyy.....','....y...y....','....y...y....','..yyyyyyyyy..','.ypbpbybpbyy.','ypbpbpybpbpby','yyyyyyyyyyyyy','ybpbpyyybpbpy','yyyyyykyyyyyy','yppppyyyppppy','ypbpbpbpbpbpy','yyyyyyyyyyyyy'],
      {y:'#ffd453',b:'#511967',p:'#bb4ca4',k:'#2e114e'},501,470+3*Math.sin(elapsed*3),9)
    label(points+' PTS',501,561,32,'#fff7bb')
  }
  return {update,draw,key,tap:()=>key('ArrowUp'),swipe:key,
    controls:{ArrowLeft:'←',ArrowUp:'Rotate',ArrowRight:'→',' ':'Drop'}}
}
