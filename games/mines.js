const near=Array.from({length:81},(_,i)=>{
  const cells=[]
  for (let y=Math.floor(i/9)-1;y<=Math.floor(i/9)+1;y++) {
    for (let x=i%9-1;x<=i%9+1;x++) {
      const j=y*9+x
      if (x>=0 && x<9 && y>=0 && y<9 && i!==j) cells.push(j)
    }
  }
  return cells
})
const inks=['','#285594','#176846','#bb3746','#482977','#722e47','#195854','#141b39','#88532b']
const flag=['..wwww.','..wrrrr','..wrrr.','..wrrrr','..w....','..w....','.bbb...','bbbbb..']
const mine=['...k...','.kgggk.','.gwggg.','kgggggk','.ggggg.','.kgggk.','...k...']
const palette={w:'#fff5d1',b:'#233649',r:'#ff4652',k:'#17223e',g:'#45445c'}

// Reuse the same flood for first-click openings and later zeroes.
function uncover(first,counts,open,flags) {
  const queue=[first]
  for (const i of queue) {
    if (open.has(i) || flags.has(i)) continue
    open.add(i)
    if (!counts[i]) queue.push(...near[i])
  }
}
function field(first) {
  const pool=near.map((_,i)=>i).filter(i=>i!==first && !near[first].includes(i))
  // Prefer layouts that can be completed with local number deductions.
  for (let attempt=0;attempt<30;attempt++) {
    for (let i=0;i<10;i++) {
      const j=i+Math.floor(Math.random()*(pool.length-i))
      ;[pool[i],pool[j]]=[pool[j],pool[i]]
    }
    const mines=new Set(pool.slice(0,10))
    const counts=near.map((ns,i)=>mines.has(i)?-1:ns.filter(n=>mines.has(n)).length)
    const open=new Set(), flags=new Set()
    uncover(first,counts,open,flags)
    let previous
    do {
      previous=open.size+flags.size
      for (const i of open) {
        const unknown=near[i].filter(n=>!flags.has(n) && !open.has(n))
        const left=counts[i]-near[i].filter(n=>flags.has(n)).length
        if (left===0) for (const n of unknown) uncover(n,counts,open,flags)
        else if (left===unknown.length) for (const n of unknown) flags.add(n)
      }
    } while (previous<open.size+flags.size)
    if (open.size===71 || attempt===29) return counts
  }
}
export default function mines({rect,sky,sprite,label,status,effect,score,end}) {
  let cursor=40, marking=false, counts, hit=-1, time=0, pulse=0
  const open=new Set(), flags=new Set()
  function report() {
    status((marking?'Flag':'Dig')+' · '+(10-flags.size)+' flags left · '+open.size+'/71 safe')
  }
  report()
  function select(i,mark) {
    cursor=i
    if (open.has(i)) return
    if (mark) {
      if (flags.has(i)) flags.delete(i)
      else if (flags.size<10) flags.add(i)
      else return effect('invalid')
      effect('pawn')
    } else if (!flags.has(i)) {
      counts ??= field(i)
      if (counts[i]===-1) {
        hit=i
        effect('explosion')
        return end('Mine hit · '+open.size*10,open.size*10)
      }
      uncover(i,counts,open,flags)
      pulse=.28
      effect('drop')
      score(open.size*10)
      if (open.size===71) {
        const points=710+Math.max(0,300-Math.floor(time))
        effect('cheer')
        report()
        return end('Camp clear · '+points,points)
      }
    }
    report()
  }
  function tap(x,y) {
    if (y<68) {
      if (x>350) {
        marking=x>477
        effect('pawn')
        report()
      }
      return
    }
    const col=Math.floor((x-39)/58), row=Math.floor((y-68)/58)
    if (col>=0 && col<9 && row<9) select(row*9+col,marking)
  }
  function key(k) {
    if (k==='Enter' || k===' ') select(cursor,k==='Enter')
    if (k==='ArrowLeft' && cursor%9) cursor--
    if (k==='ArrowRight' && cursor%9<8) cursor++
    if (k==='ArrowDown' && cursor<72) cursor+=9
    if (k==='ArrowUp' && cursor>=9) cursor-=9
  }
  function update(dt) {
    if (counts) time+=dt
    pulse=Math.max(0,pulse-dt)
  }
  function draw() {
    sky('#1a3745','#225f59','#11293a')
    for (const x of [14,585]) {
      for (let i=0;i<9;i++) {
        const y=93+i*59
        for (let j=0;j<4;j++) rect(x-4-j*3,y+7*j,8+j*6,8,i%2?'#183c3b':'#38816b')
        rect(x-3,y+29,6,9,'#5b4538')
      }
    }
    rect(37,10,290,47,'#0d2433',10)
    sprite(flag,palette,68,32,4)
    label(10-flags.size,106,34,34,'#fff3c8')
    rect(146,18,2,29,'#41686a')
    label(Math.floor(time)+' s',236,34,32,'#b9ffe1')
    for (const [x,title,active] of [[352,'DIG',!marking],[479,'FLAG',marking]]) {
      rect(x,10,117,48,'#112238',10)
      rect(x,10,117,43,active?'#ffd56a':'#41626a',10)
      label(title,x+58,32,30,active?'#4d3036':'#fff5d8')
    }
    rect(32,61,536,537,'#112535',10)
    for (let i=0;i<81;i++) {
      const x=39+i%9*58,y=68+Math.floor(i/9)*58
      if (open.has(i)) {
        rect(x,y,56,56,(i%2?'#e7c893':'#f0daa9'),4)
        if (counts[i]) label(counts[i],x+28,y+30,47,inks[counts[i]])
        else {
          rect(x+9+(i*17)%26,y+12,6,4,'#c4a478')
          rect(x+24,y+38,4,4,'#d7b382')
        }
      } else {
        rect(x,y,56,56,'#235357',6)
        rect(x,y,56,49,i%2?'#6eb96d':'#7ac978',6)
        rect(x+4,y+3,48,5,'#b0e58b',2)
        for (let j=0;j<3;j++) rect(x+8+(i*13+j*19)%39,y+31+j*5,7,5,'#41996a')
        if (hit>=0 && counts[i]===-1) {
          rect(x,y,56,56,i===hit?'#ff5e56':'#feb657',4)
          sprite(mine,palette,x+28,y+28,6)
        } else if (flags.has(i)) sprite(flag,palette,x+28,y+26,5)
      }
      if (cursor===i) {
        const ink=marking?'#ffdb69':'#fff9dd'
        if (pulse>0) rect(x,y,56,56,'#ffffff64',4)
        for (const dx of [0,1]) for (const dy of [0,1]) {
          rect(x+dx*40,y+dy*52,16,4,ink)
          rect(x+dx*52,y+dy*40,4,16,ink)
        }
      }
    }
  }
  return {draw,update,tap,key}
}
