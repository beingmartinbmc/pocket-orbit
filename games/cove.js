const colors=['#ff537c','#ffbd33','#8ee347','#b184ff']
const deep=['#a42262','#c34f24','#218563','#5936bd']
const pos=i=>[48+i%11*48+Math.floor(i/11)%2*24,62+Math.floor(i/11)*42]
const spots=Array.from({length:121},(_,i)=>pos(i))
const ceiling=Array.from({length:11},(_,i)=>i)
const neighbors=spots.map(([x,y])=>spots.flatMap(([a,b],i)=>{
  const d=(x-a)**2+(y-b)**2
  return d>0 && d<2500?[i]:[]
}))
const fish=['..yyyy...o','oyywwyy.oo','oykyyyyyyo','oyyyoyy.oo','..ooo....o']
const pick=values=>values[Math.floor(Math.random()*values.length)]

export default function cove({rect,dot,sky,label,sprite,keys,effect,status,score,end}) {
  const reef=new Map(), drift=[]
  for (let row=0;row<5;row++) {
    for (let x=0;x<11;x++) {
      const i=row*11+x
      reef.set(i,x%2?reef.get(i-1):Math.floor(Math.random()*4))
    }
  }
  const choose=()=>pick([...reef.values()])
  let color=choose(), next=choose(), shots=35, points=0, angle=0, shot, time=0
  function report() { status(points+' points · '+shots+' shots · '+reef.size+' bubbles') }
  report()
  function launch() {
    if (shot) return
    shot={x:300,y:535,dx:Math.sin(angle),dy:-Math.cos(angle)}
    shots--
    effect('throw')
    report()
  }
  function adjust(a) { angle=Math.max(-1.22,Math.min(1.22,a)) }
  function aim(x,y) { adjust(Math.atan2(x-300,Math.max(30,535-y))) }
  function key(k) {
    if (k===' ' || k==='Enter') launch()
    if (k==='ArrowLeft' || k==='ArrowRight') adjust(angle+(k==='ArrowLeft'?-.032:.032))
  }
  function flood(seed,same) {
    const group=new Set(seed)
    for (const i of group) {
      for (const n of neighbors[i]) {
        if (reef.has(n) && (!same || reef.get(n)===color)) group.add(n)
      }
    }
    return group
  }
  function remove(i) {
    const [x,y]=spots[i]
    drift.push({x,y,t:0,color:reef.get(i)})
    reef.delete(i)
  }
  function settle(hit) {
    const pool=hit===undefined ? ceiling : neighbors[hit]
    let target, closest=Infinity
    for (const i of pool) {
      const [x,y]=spots[i], d=(shot.x-x)**2+(shot.y-y)**2
      if (!reef.has(i) && d<closest) {target=i; closest=d}
    }
    shot=null
    if (target===undefined) {
      effect('hurt')
      return end('Reef full · '+points,points)
    }
    reef.set(target,color)
    const cluster=flood([target],true)
    if (cluster.size>=3) {
      for (const i of cluster) remove(i)
      const rooted=flood([...reef.keys()].filter(i=>i<11),false)
      points+=cluster.size*10+(reef.size-rooted.size)*20
      for (const i of reef.keys()) if (!rooted.has(i)) remove(i)
      effect('pop')
      score(points)
    } else effect('drop')
    report()
    if (!reef.size) {
      effect('cheer')
      return end('Reef clear · '+points,points)
    }
    if (!shots || [...reef.keys()].some(i=>i>=110)) {
      effect('hurt')
      return end((shots?'Reef full':'Out of shots')+' · '+points,points)
    }
    color=[...reef.values()].includes(next)?next:choose()
    next=choose()
  }
  // Short steps keep the fast projectile from skipping a bubble on slower displays.
  function advance(p,d) {
    p.x+=p.dx*d
    p.y+=p.dy*d
    if (p.x<48 || p.x>552) {
      p.x=p.x<48?96-p.x:1104-p.x
      p.dx*=-1
    }
    for (const i of reef.keys()) {
      const [x,y]=spots[i]
      if ((p.x-x)**2+(p.y-y)**2<46**2) return i
    }
  }
  function update(dt) {
    time+=dt
    adjust(angle+(Number(keys.has('ArrowRight'))-Number(keys.has('ArrowLeft')))*dt*1.7)
    let left=dt*680
    while (shot && left>0) {
      const hit=advance(shot,Math.min(left,5))
      if (hit!==undefined || shot.y<=62) settle(hit)
      left-=5
    }
    for (const b of drift) b.t+=dt
    while (drift[0]?.t>.45) drift.shift()
  }
  function bubble(x,y,t,r=22) {
    dot(x,y+1,r+1.5,'#12345b')
    dot(x,y,r,deep[t])
    dot(x,y-2,r-2,colors[t])
    dot(x-3,y-6,r*.62,'#ffffff36')
    dot(x-8,y-10,4,'#fff')
    dot(x-12,y-4,2,'#fff')
    if (t===0) dot(x+1,y+1,5,deep[t])
    if (t===1) rect(x-4,y-3,9,9,deep[t])
    if (t===2) {
      rect(x-6,y,13,4,deep[t])
      rect(x-1,y-5,4,14,deep[t])
    }
    if (t===3) for (const dx of [-4,3]) rect(x+dx,y-4,4,11,deep[t])
  }
  function draw() {
    sky('#33d9ec','#1983cc','#152461')
    for (let i=0;i<20;i++) {
      const x=i*109%550+25,y=605-(time*21+i*43)%630
      dot(x,y,6,'#aaffff44')
      dot(x-2,y-2,1.5,'#d0f9ff')
    }
    for (let i=0;i<3;i++) {
      const x=670-(time*31+i*216)%750
      sprite(fish,{y:'#ffce64',o:'#fb8053',w:'#fffbd6',k:'#201d4c'},x,370+i*37+8*Math.sin(i+time*2),4)
    }
    for (const x of [12,588]) {
      rect(x-8,37,16,450,'#0a497f',6)
      rect(x-4,38,8,448,'#75eaf88a',4)
    }
    rect(10,27,580,10,'#c1ffff',5)
    for (let i=0;i<22;i++) {
      const x=i*29,h=15+i*47%50
      rect(x,600-h,11,h,'#15a8a3')
      rect(x-7,608-h,25,12,'#35d5b7')
      rect(x-1,593-h,13,12,'#49ecd4')
      dot(x,611,28,'#e7bb7d')
      if (i%2) rect(x-4,588,10,4,'#fff4c6')
    }
    for (let x=34;x<570;x+=18) rect(x,466,10,3,'#fcac9d99')
    for (const [i,t] of reef) bubble(...spots[i],t)
    for (const b of drift) {
      for (let j=0;j<6;j++) {
        const r=22+b.t*84
        dot(b.x+r*Math.cos(j*1.047),b.y+r*Math.sin(j*1.047)+190*b.t*b.t,6-12*b.t,colors[b.color])
      }
    }
    if (!shot) {
      const guide={x:300,y:535,dx:Math.sin(angle),dy:-Math.cos(angle)}
      for (let i=0;i<250;i++) {
        if (advance(guide,5)!==undefined || guide.y<62) break
        if (i%4===0) dot(guide.x,guide.y,3,'#efffffca')
      }
    }
    rect(245,551,110,32,'#162448',11)
    rect(250,552,100,9,'#ffbb55',4)
    dot(300,535,35,'#12183d')
    dot(300,535,31,'#ff9d53')
    dot(300,535,26,'#46307a')
    if (shot) bubble(shot.x,shot.y,color)
    else bubble(300,535,color)
    rect(373,509,130,52,'#10214bcd',14)
    label('NEXT',410,537,24,'#cff5ff')
    bubble(471,535,next,19)
    rect(79,509,125,52,'#10214bcd',14)
    label(shots+' LEFT',141,537,26,'#fff5b9')
  }
  return {draw,update,key,aim,tap:launch,controls:{ArrowLeft:'←',' ':'Fire',ArrowRight:'→'}}
}
