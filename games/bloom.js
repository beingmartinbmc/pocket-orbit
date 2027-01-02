const sizes = [19, 25, 31, 38, 47, 58, 73, 93]
const colors = ['#fd4254','#6c8cff','#c069ee','#ffe257','#fe9127','#ff91a5','#bddf42','#44cb72']
const left = 34, right = 465, floor = 555, line = 108
const pick = () => Math.floor(Math.random()*4)
const clamp = (x,r) => Math.max(left+r, Math.min(right-r,x))

export default function bloom({ c, rect, dot, sky, label, keys, effect, status, score, end }) {
  const pile = [], bursts = []
  let current = pick(), next = pick(), aimX = 250, wait = 0, danger = 0, points = 0
  let queued, swapped=false, harvests=0, chain=0, combo=0
  function report() {
    status('Score '+points+' · '+(harvests?'Melons '+harvests:'Grow a watermelon')+(chain>1?' · ×'+chain:''))
  }
  report()

  function aim(x) { aimX = clamp(x,sizes[current]) }
  function drop(x = aimX) {
    aim(x)
    if (wait>0) {
      queued=aimX
      return
    }
    // A slight roll keeps unequal fruit from balancing vertically forever.
    pile.push({ x:aimX, y:55, vx:aimX>250?-6:6, vy:80, r:sizes[current], tier:current, age:0 })
    effect?.('drop')
    current = next
    next = pick()
    aim(aimX)
    swapped=false
    wait=.32
  }
  function merge(a,b) {
    const tier = a.tier+1
    a.x = clamp((a.x+b.x)/2,sizes[tier])
    a.y = Math.min(floor-sizes[tier],(a.y+b.y)/2)
    Object.assign(a,{ tier, r:sizes[tier], age:0, vx:(a.vx+b.vx)/3, vy:-95 })
    chain=combo>0?chain+1:1
    combo=.78
    if (tier===sizes.length-1) harvests++
    const gain = 5 * 2**tier * chain
    points += gain
    score(points)
    report()
    bursts.push({ x:a.x, y:a.y, t:0, gain, r:a.r })
    effect?.(tier===sizes.length-1?'harvest':'merge')
  }

  // Resolve overlap in inverse proportion to the area of each fruit.
  function step(dt) {
    for (const a of pile) {
      a.age += dt
      a.vy += 1120*dt
      a.x += a.vx*dt
      a.y += a.vy*dt
      a.vx *= .994
    }
    // Leave the ripe melon on display briefly, then free space for the next crop.
    for (let i=pile.length-1;i>=0;i--) {
      if (pile[i].tier===sizes.length-1 && pile[i].age>.85) pile.splice(i,1)
    }
    for (let pass=0; pass<3; pass++) {
      for (let i=0; i<pile.length; i++) {
        const a = pile[i]
        for (let j=pile.length-1; j>i; j--) {
          const b = pile[j], dx = b.x-a.x, dy = b.y-a.y, sum = a.r+b.r
          if (dx*dx+dy*dy >= sum*sum) continue
          if (a.tier===b.tier && a.tier<sizes.length-1) {
            pile.splice(j,1)
            merge(a,b)
            continue
          }
          const dist = Math.hypot(dx,dy), nx = dist ? dx/dist : 1, ny = dist ? dy/dist : 0
          const share = b.r*b.r / (a.r*a.r+b.r*b.r)
          const impulse = 1.12*Math.min(0,(b.vx-a.vx)*nx+(b.vy-a.vy)*ny)
          a.x -= nx*(sum-dist)*share
          a.y -= ny*(sum-dist)*share
          b.x += nx*(sum-dist)*(1-share)
          b.y += ny*(sum-dist)*(1-share)
          a.vx += impulse*nx*share
          a.vy += impulse*ny*share
          b.vx -= impulse*nx*(1-share)
          b.vy -= impulse*ny*(1-share)
        }
        if (a.x!==clamp(a.x,a.r)) a.vx *= -.25
        a.x = clamp(a.x,a.r)
        if (a.y+a.r>floor) {
          a.y = floor-a.r
          a.vy *= -.18
          a.vx *= .92
        }
      }
    }
    danger = pile.some(a=>a.age>.7 && a.y-a.r<line) ? danger+dt : 0
    if (danger>1.8) {
      end('Basket full · '+points,points)
      return true
    }
  }
  function update(dt) {
    aim(aimX + (Number(keys.has('ArrowRight'))-Number(keys.has('ArrowLeft')))*dt*355)
    wait -= dt
    if (wait<=0 && queued!==undefined) {
      drop(queued)
      queued=undefined
    }
    if (combo>0 && (combo-=dt)<=0) { chain=0; report() }
    for (const b of bursts) b.t += dt
    while (bursts[0]?.t>.6) bursts.shift()
    const steps = Math.ceil(dt*120)
    for (let n=0; n<steps; n++) if (step(dt/steps)) break
  }
  function oval(x,y,w,h,color,angle=0) {
    c.beginPath()
    c.ellipse(x,y,w,h,angle,0,Math.PI*2)
    c.fillStyle=color
    c.fill()
  }
  function fruit(x,y,r,tier) {
    c.save()
    c.translate(x,y)
    c.scale(r/40,r/40)
    const skin = c.createRadialGradient(-15,-20,1,0,0,40)
    skin.addColorStop(0,'#fff5d7')
    skin.addColorStop(.34,colors[tier])
    skin.addColorStop(.76,colors[tier])
    skin.addColorStop(1,['#aa1156','#2943a3','#86167c','#db820f','#c63618','#ce3961','#75a21c','#006f56'][tier])
    dot(0,0,40,'#422141')
    dot(0,0,37,skin)
    if (tier===7) {
      c.strokeStyle='#037053'
      c.lineWidth=4
      for (let i=-2;i<=2;i++) {
        c.beginPath()
        c.moveTo(i*7,-30)
        c.quadraticCurveTo(i*20,0,i*7,30)
        c.stroke()
      }
      oval(0,6,28,18,'#87dc7a')
    }
    if (tier===1) {
      for (let i=-1;i<=1;i++) oval(i*9,-32,4,7,'#493b95',i*.64)
    } else {
      rect(-3,-45,6,13,'#562b35',3)
      oval(9,-38,14,7,'#147b46',-.43)
      oval(9,-41,11,3,'#9ce54d',-.43)
    }
    if (tier===3 || tier===4 || tier===6) {
      for (const x of [-14,-6,3,12]) dot(x,27-Math.abs(x)/4,2,'#9c51275e')
    }
    oval(-19,-20,10,5,'#fffeeece',-.68)
    dot(-27,-8,2.5,'#fff')
    const ink='#341736'
    c.lineWidth=3.2
    c.lineCap='round'
    c.strokeStyle=ink
    for (const side of [-1,1]) {
      const x=side*13
      if ((tier===2 && side===1) || tier===5) {
        c.beginPath()
        c.arc(x,2,5,Math.PI,Math.PI*2)
        c.stroke()
      } else {
        oval(x,0,5,6.5,ink)
        dot(x-1,-2,2,'#fff')
      }
      oval(side*22,9,6,3.8,'#ff5076af')
    }
    if (tier%2) {
      oval(0,9,7,6,ink)
      oval(0,12,4,2.5,'#ff84a3')
    } else {
      c.beginPath()
      c.arc(0,6,5,0,Math.PI)
      c.stroke()
    }
    c.restore()
  }
  function garden() {
    sky('#35c4f5','#b8f2ee','#ffeea5')
    dot(67,54,46,'#fff9b162')
    dot(67,54,36,'#ffe87c')
    dot(64,50,31,'#fff6b4')
    for (const [x,y] of [[44,100],[387,85],[140,199],[540,138]]) {
      for (const i of [-1,0,1]) dot(x+i*31,y,30-Math.abs(i)*10,'#fffcf1')
      rect(x-63,y,126,20,'#fffcf1',10)
    }
    for (let i=0;i<6;i++) {
      oval(i*118,516,148,236-i%3*39,'#7ccabc')
      oval(i*121,532,159,178-i%3*40,'#aadc67')
      oval(i*128,588,129,126-i%3*34,'#3bb572')
    }
    for (let i=0;i<18;i++) {
      const x=12+i*34,y=578+Math.sin(i*6.7)*10
      oval(x,y,21,42,i%2?'#0e8765':'#227453',i%2?.8:-.8)
      if (i%3===1) {
        for (let j=0;j<5;j++) dot(x+10*Math.cos(j*1.257),y+10*Math.sin(j*1.257),7,'#fffce4')
        dot(x,y,6,'#ffbd32')
      }
    }
    rect(19,94,461,476,'#86423e',20)
    rect(24,98,451,466,'#ffc26a',16)
    rect(28,100,443,458,'#fff2c0',12)
    rect(left,104,right-left,floor-104,'#9ee4ed',8)
    c.save()
    c.beginPath()
    c.roundRect(left,104,right-left,floor-104,8)
    c.clip()
    for (let i=0;i<6;i++) {
      oval(i*111,520,126,217-i%3*49,'#8dd6b6')
      oval(i*96,550,115,139-i%3*37,'#b4dc74')
    }
    rect(left,104,right-left,floor-104,'#fffce6a8')
    for (const [x,y] of [[102,198],[365,278],[312,385],[130,466],[254,214]]) {
      rect(x-2,y-8,4,16,'#ffffffcc',2)
      rect(x-8,y-2,16,4,'#ffffffcc',2)
    }
    rect(41,129,7,123,'#ffffffa1',4)
    rect(41,264,7,22,'#ffffffa1',4)
    rect(450,410,7,127,'#ffffffa1',4)
    c.restore()
    rect(15,94,469,12,'#86423e',6)
    rect(18,95,463,8,'#ffdc81',4)
    rect(21,95,455,3,'#fff9d9',2)
    rect(487,18,101,126,'#322147',18)
    rect(490,20,95,119,'#553265',15)
    rect(490,20,95,36,'#fff4b2',14)
    label(swapped?'NEXT':'SWAP',538,39,25,'#4a2148')
    rect(495,155,85,417,'#442944',32)
    rect(498,158,79,409,'#fff6cd',29)
    for (let i=0;i<sizes.length;i++) {
      const y=187+i*49
      dot(538,y,23,'#ffcf8d')
      fruit(538,y,16+i*1.25,i)
    }
  }
  function draw() {
    garden()
    for (let x=left;x<right-6;x+=15) rect(x,line,8,4,danger?'#fb2051':'#c88c65')
    const target=queued??aimX
    for (let y=100;y<floor;y+=14) dot(target,y,2.5,'#663c6e60')
    c.globalAlpha=wait>0?.55:1
    fruit(target,55,sizes[current],current)
    c.globalAlpha=1
    for (const a of pile) {
      if (a.tier===sizes.length-1) {
        dot(a.x,a.y,a.r+6,'#ffe27eb0')
        c.globalAlpha=Math.min(1,(.85-a.age)*5)
      }
      fruit(a.x,a.y,a.r,a.tier)
      c.globalAlpha=1
    }
    fruit(538,97,Math.min(sizes[next],32),next)
    if (danger) rect(left,96,(right-left)*Math.min(1,danger/1.8),9,'#ff315d')
    if (swapped) rect(506,132,65,5,'#ffb470',2)
    for (const b of bursts) {
      c.globalAlpha = 1-b.t/.6
      for (let i=0;i<9;i++) {
        const radius = b.r+65*b.t
        dot(b.x+Math.cos(i*.7)*radius,b.y+Math.sin(i*.7)*radius,5,'#ffac34')
      }
      label('+'+b.gain,b.x,b.y-b.r-80*b.t,34,'#5b226a')
    }
  }
  function key(k) {
    if (k==='ArrowUp') {
      if (swapped || queued!==undefined) return effect?.('invalid')
      ;[current,next]=[next,current]
      swapped=true
      aim(aimX)
      effect?.('pawn')
    }
    if (k===' ' || k==='Enter') drop()
    if (k==='ArrowLeft' || k==='ArrowRight') aim(aimX+(k==='ArrowLeft'?-10:10))
  }
  return {update,draw,key,
    aim(x,y) { if (x<487 || y>155) aim(x) },
    tap(x,y) { if (x>=487 && y<=155) key('ArrowUp'); else drop(x) },
    controls:{ ArrowLeft:'←', ArrowUp:'Swap', ' ':'Drop', ArrowRight:'→' }}
}
