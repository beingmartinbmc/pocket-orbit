const sizes = [19, 25, 31, 38, 47, 58, 73, 93]
const colors = ['#fd4254','#6c8cff','#c069ee','#ffe257','#fe9127','#ff91a5','#bddf42','#44cb72']
const left = 34, right = 465, floor = 555, line = 108
const pick = () => Math.floor(Math.random()*4)
const clamp = (x,r) => Math.max(left+r, Math.min(right-r,x))

export default function bloom({ c, rect, dot, sky, label, keys, tone, status, score, end }) {
  const pile = [], bursts = []
  let current = pick(), next = pick(), aimX = 250, wait = 0, danger = 0, points = 0
  status('Score 0 · Grow a watermelon')

  function aim(x) { aimX = clamp(x,sizes[current]) }
  function drop(x = aimX) {
    if (wait>0) return
    aim(x)
    pile.push({ x:aimX, y:55, vx:0, vy:80, r:sizes[current], tier:current, age:0 })
    tone(370,180)
    current = next
    next = pick()
    aim(aimX)
    wait = .42
  }
  function merge(a,b) {
    const tier = a.tier+1
    a.x = clamp((a.x+b.x)/2,sizes[tier])
    a.y = Math.min(floor-sizes[tier],(a.y+b.y)/2)
    Object.assign(a,{ tier, r:sizes[tier], age:0, vx:(a.vx+b.vx)/3, vy:-95 })
    const gain = 5 * 2**tier
    points += gain
    score(points)
    status('Score ' + points + ' · Grow a watermelon')
    bursts.push({ x:a.x, y:a.y, t:0, gain, r:a.r })
    tone(250+50*tier,510+95*tier,.18)
    if (tier===sizes.length-1) end('Watermelon! · '+points,points)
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
    for (let pass=0; pass<3; pass++) {
      for (let i=0; i<pile.length; i++) {
        const a = pile[i]
        for (let j=pile.length-1; j>i; j--) {
          const b = pile[j], dx = b.x-a.x, dy = b.y-a.y, sum = a.r+b.r
          if (dx*dx+dy*dy >= sum*sum) continue
          if (a.tier===b.tier) {
            pile.splice(j,1)
            merge(a,b)
            if (a.tier===sizes.length-1) return true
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
    if (danger>1) {
      end('Basket full · '+points,points)
      return true
    }
  }
  function update(dt) {
    aim(aimX + (Number(keys.has('ArrowRight'))-Number(keys.has('ArrowLeft')))*dt*355)
    wait -= dt
    for (const b of bursts) b.t += dt
    while (bursts[0]?.t>.6) bursts.shift()
    const steps = Math.ceil(dt*120)
    for (let n=0; n<steps; n++) if (step(dt/steps)) break
  }
  function fruit(x,y,r,tier) {
    c.save()
    c.translate(x,y)
    c.scale(r/40,r/40)
    dot(0,0,40,'#43224c')
    dot(0,0,37,colors[tier])
    dot(0,0,37,'#5c16483b')
    dot(0,-4,33,colors[tier])
    if (tier===7) {
      for (let i=-2;i<=2;i++) {
        rect(i*11-3,-23,6,46,'#14764b',3)
        rect(i*9-3,-31,6,62,'#14764b',3)
      }
    }
    if (tier===1) {
      for (let i=-1;i<=1;i++) dot(i*8,-32+Math.abs(i)*3,6,'#493b95')
    } else {
      c.fillStyle = '#228447'
      c.beginPath()
      c.ellipse(7,-35,13,6,-.48,0,Math.PI*2)
      c.fill()
    }
    dot(-18,-19,7,'#ffffff97')
    dot(-25,-10,3,'#fff')
    for (const side of [-1,1]) {
      dot(side*13,0,5,'#2a1538')
      dot(side*13+1,-2,1.8,'#fff')
      dot(side*22,9,5,'#fb526e9e')
    }
    c.lineWidth = 3
    c.strokeStyle = '#311535'
    c.beginPath()
    c.arc(0,7,6,0,Math.PI)
    c.stroke()
    c.restore()
  }
  function draw() {
    sky('#54c3f8','#ffefae','#ffbd6f')
    for (const [x,y] of [[50,95],[342,136],[147,264],[550,52]]) {
      dot(x,y,29,'#fffaed')
      rect(x-53,y-6,114,25,'#fffaed',13)
    }
    for (let i=0;i<7;i++) dot(i*105,535-(i%3)*40,122,i%2?'#67bf81':'#99da77')
    rect(21,94,457,476,'#693838',19)
    rect(26,99,447,466,'#ffb366',14)
    rect(left,104,right-left,floor-104,'#fff3cf',8)
    for (let x=left;x<right-6;x+=15) rect(x,line,8,4,danger?'#fb2051':'#c88c65')
    if (wait<=0) {
      for (let y=100;y<floor;y+=14) dot(aimX,y,2.5,'#663c6e50')
      fruit(aimX,55,sizes[current],current)
    }
    for (const a of pile) fruit(a.x,a.y,a.r,a.tier)
    rect(487,18,101,122,'#332150',16)
    label('NEXT',538,42,26,'#ffe997')
    fruit(538,92,Math.min(sizes[next],32),next)
    rect(501,159,73,407,'#fff7de',28)
    for (let i=0;i<sizes.length;i++) fruit(538,188+i*49,15+i*1.5,i)
    if (danger) rect(left,96,(right-left)*danger,9,'#ff315d')
    for (const b of bursts) {
      c.globalAlpha = 1-b.t/.6
      for (let i=0;i<9;i++) {
        const radius = b.r+65*b.t
        dot(b.x+Math.cos(i*.7)*radius,b.y+Math.sin(i*.7)*radius,5,'#ffac34')
      }
      label('+'+b.gain,b.x,b.y-b.r-80*b.t,34,'#5b226a')
    }
  }
  return { update, draw, aim, tap:drop, key(k) {
    if (k===' ' || k==='Enter') drop()
    if (k==='ArrowLeft' || k==='ArrowRight') aim(aimX+(k==='ArrowLeft'?-10:10))
  }}
}
