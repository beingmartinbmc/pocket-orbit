// Towers read from the ground up. Wood and powder kegs support the beetles.
const forts = [
  ['', '', 'wwb', '', 'b'],
  ['wb', '', 'wwwb', '', 'wb'],
  ['ssb', 'wp', 'wb', 'wp', 'ssb'],
  ['ss', 'wb', 'ssswb', '', 'wwb'],
  ['sb', 'wwwb', 'p', 'wwwb', 'sb'],
  ['ss', 'wwb', 'sssb', 'wwb', 'ss'],
  ['wwb', 'ssp', 'sssswb', 'ssp', 'wwb'],
  ['ssb', 'wwwwb', 'sssp', 'wwwwb', 'ssb']
]
const forkX=148, forkY=407, floor=510, gravity=860
const limit=(v,lo,hi)=>Math.max(lo,Math.min(hi,v))
const acorn=['.....kk..','....kgk..','..kkkkk..','.khhhhdk.','khhdhdddk','kkkkkkkkk','.kygggdk.','.kygggdk.','..kggdk..','...kkk...']
const beetle=['..k.....k..','...kkkkk...','..khhppvk..','.khpppvvvk.','kpkkkkkkkvk','kkttkkttkkk','.kttkkttkk.','kkvvvvvvvkk','..kkkkkkk..','.kk.....kk.']
const chipmunk=[
  '..............kk...kk..',
  '...kkkk......kghk.kggk.',
  '..khhhgk.....kgggkggdk.',
  '.khgggdkk...kddghgggdk.',
  'khgddggdk..kdgghhgggggk',
  'kggdddgdk..khgggggwkggk',
  'kgdgkkggk..kdggghhwkkhk',
  'kgdgk.kgk..kddghhhhhhkk',
  'kdggk..dk...khhhhhhkkk.',
  '.kdggkkk..kkkttttttk...',
  '..kddggkkkttkgghhggk...',
  '...kkgggggkkggdhhkgdk..',
  '.....kkkkkdggddhhkkk...',
  '.........kdggddhhk.....',
  '.........kkggggkkk.....',
  '........kddgggkggdk....',
  '........kkkkkkkkkkk....'
]
const ink='#301b35', colors={k:ink,g:'#e87b30',h:'#ffdfa1',d:'#98432a',t:'#64ffed',v:'#6e37ae',p:'#b567ef',w:'#fff',y:'#ffd73d'}

export default function siege({c,rect,dot,sky,label,sprite,keys,status,score,effect,end}) {
  let stage=0, points=0, bank=0, time=0, ammo, blocks, shot, burst, particles=[]
  let speed, angle, phase, delay, pulling
  const targets=()=>blocks.filter(b=>b.kind==='b').length
  function report() {
    const left=targets()
    status('Fort '+(stage+1)+' / '+forts.length+' · '+left+(left===1?' bot':' bots')+' · '+points+' pts')
  }
  function loadFort() {
    blocks=forts[stage].flatMap((tower,i)=>[...tower].map((kind,j)=>({
      kind, x:341+i*51, y:floor-24-j*48, vy:0
    })))
    ammo=stage<3?3:4
    points=bank
    phase='ready'
    speed=531
    angle=.85
    pulling=false
    report()
  }
  loadFort()

  // Pull behind the fork, or point ahead to solve a short ballistic arc.
  function aim(x,y) {
    if (phase!=='ready') return
    const dx=x-forkX, dy=y-forkY
    pulling=dx<0
    if (pulling && Math.hypot(dx,dy)<14) return
    const t=.27+dx/475
    const vx=pulling ? -dx*6 : dx/t
    const vy=pulling ? dy*6 : gravity*t/2-dy/t
    angle=limit(Math.atan2(vy,vx),.06,1.38)
    speed=limit(Math.hypot(vx,vy),210,715)
  }
  function position(t) {
    return {x:forkX+speed*Math.cos(angle)*t,y:forkY-speed*Math.sin(angle)*t+gravity*t*t/2}
  }
  function impact({x,y}) {
    return y>=floor-12 || x>615 || blocks.some(b=>Math.hypot(
      Math.max(0,Math.abs(x-b.x)-24),Math.max(0,Math.abs(y-b.y)-24))<=12)
  }
  function breakBlock(b) {
    if (b.broken || b.kind==='s') return
    b.broken=true
    points+=b.kind==='b'?250:40
    for (let i=0;i<10;i++) {
      const r=i*2.4
      particles.push({x:b.x,y:b.y,vx:Math.sin(r)*146,vy:Math.cos(r)*150-115,age:0,
        color:i%2?'#fff49d':b.kind==='b'?'#cda1ff':'#bb5530'})
    }
    if (b.kind==='p') {
      effect('explosion')
      for (const other of blocks) if (Math.hypot(other.x-b.x,other.y-b.y)<100) breakBlock(other)
    }
  }
  function explode(radius) {
    const {x,y}=shot
    burst={x,y,radius,age:0}
    shot=null
    phase='settling'
    delay=.62
    for (const b of blocks) if (Math.hypot(b.x-x,b.y-y)<radius) breakBlock(b)
    effect(radius>50?'explosion':'timber')
  }
  function fire() {
    if (phase==='retry') return loadFort()
    if (shot) return explode(78)
    if (phase!=='ready') return
    pulling=false
    shot={...position(0),age:0,elapsed:0}
    ammo--
    phase='flight'
    effect('sling')
  }
  function tap(x,y) {
    if (phase==='ready') {
      if (Math.hypot(x-forkX,y-forkY)<14) { pulling=false; return }
      aim(x,y)
    }
    fire()
  }
  function steer(k,scale) {
    if (phase!=='ready') return
    pulling=false
    angle=limit(angle+scale*.04*((k==='ArrowUp')-(k==='ArrowDown')),.06,1.38)
    speed=limit(speed+scale*14*((k==='ArrowRight')-(k==='ArrowLeft')),210,715)
  }

  // Resolve from the bottom of each column so unsupported crates can cascade.
  function settle(dt) {
    const top=new Map()
    let falling=false
    for (const b of blocks) {
      if (b.broken) continue
      const support=top.get(b.x)
      const rest=support ? support.y-48 : floor-24
      b.vy+=gravity*dt
      b.y+=b.vy*dt
      if (b.y>=rest) {
        b.y=rest
        if (b.vy>205) {
          breakBlock(b)
          effect('timber')
        }
        b.vy=0
      } else falling=true
      if (!b.broken) top.set(b.x,b)
    }
    blocks=blocks.filter(b=>!b.broken)
    if (falling || delay>0) return
    if (!targets()) {
      points+=ammo*150
      bank=points
      effect('cheer')
      phase='cleared'
      delay=1.15
    } else if (ammo) phase='ready'
    else { phase='retry'; effect('hurt') }
    score(points)
    report()
  }
  function update(dt) {
    time+=dt
    for (const p of particles) {
      p.x+=p.vx*dt
      p.vy+=gravity*dt
      p.y+=p.vy*dt
      p.age+=dt
    }
    particles=particles.filter(p=>p.age<.55 && p.y<floor)
    if (burst && (burst.age+=dt)>.32) burst=null
    if (phase==='ready') {
      for (const k of keys) if (k.startsWith('Arrow')) steer(k,dt*17)
    } else if (shot) {
      // Sample the same collision points on both slow and fast displays.
      shot.elapsed+=dt
      while (shot && shot.age+1/120<=shot.elapsed) {
        shot.age+=1/120
        Object.assign(shot,position(shot.age))
        if (impact(shot)) explode(47)
      }
    } else if (phase==='settling') {
      delay-=dt
      settle(dt)
    } else if (phase==='cleared' && (delay-=dt)<=0) {
      if (stage===forts.length-1) return end('Grove saved · '+points+' pts',points)
      stage++
      loadFort()
    }
  }
function line(x,y,a,b,width,color) {
    c.strokeStyle=color
    c.lineWidth=width
    c.lineCap='round'
    c.beginPath()
    c.moveTo(x,y)
    c.lineTo(a,b)
    c.stroke()
  }

  function grove() {
    sky('#7e4792','#ff8381','#ffcb79','#ffe1ac')
    dot(344,224,78,'#ffda8860')
    dot(344,224,63,'#fff1ac')
    for (let i=0;i<8;i++) {
      const x=(time*6+i*137)%800-160, y=84+i*23
      rect(x,y,134,6,'#ffdf9c55')
      rect(x+36,y-6,63,6,'#ffdf9c55')
    }
    for (let x=0;x<600;x+=6) {
      const h=304+38*Math.sin(x*.029)+12*Math.sin(x*.083)
      rect(x,h,6,520-h,'#c77789')
      const hill=366+25*Math.sin(x*.019)+14*Math.sin(x*.042)
      rect(x,hill,6,520-hill,'#905585')
    }
    for (let i=0;i<26;i++) {
      const x=i*24,y=460-12*Math.cos(i*4)
      rect(x-6,y-33,12,101,'#6d3c61')
      for (let j=0;j<5;j++) rect(x-j*6-5,y-75+j*20,10+j*12,25,'#754477')
    }
    for (const side of [1,-1]) {
      const x=side===1?10:604
      line(x,503,x,196,49,'#602945')
      line(x,290,x+side*79,185,24,'#602945')
      for (let i=0;i<13;i++) {
        const a=x+side*(i*37%136), b=112+Math.sin(i*7)*42-i*6+ (side===1?28:0)
        dot(a,b+18,57,'#ac3545')
        dot(a,b,51,i%3?'#ec5630':'#ed7824')
        dot(a-6,b-9,38,i%3?'#ff8a2e':'#ffc13b')
      }
    }
    for (let i=0;i<80;i++) {
      const x=i*149%600, y=60+(i*73)%141
      if (x<165 || x>470) {
        rect(x,y,10,6,i%2?'#ffcf4b':'#de4525')
        rect(x+3,y-5,5,5,'#ffa32d')
      }
      if (i<12) {
        const a=(x+time*26+Math.sin(time*3+i)*12)%600, b=(i*179+time*47)%520
        rect(a,b,11,5,'#eb6d27')
        rect(a+4,b-3,4,8,'#ffc34a')
      }
    }
    rect(0,floor,600,90,'#492338')
    for (let x=0;x<600;x+=20) {
      rect(x,floor+8,20,12+8*Math.sin(x),'#af4931')
      rect(x,floor,20,7,'#ffb62b')
      rect(x,floor-3,13,6,'#ffdf57')
    }
  }

  function block({x,y,kind}) {
    if (kind==='b') {
      sprite(beetle,colors,x,y+Math.sin(time*4+x)*2,4)
      return
    }
    const stone=kind==='s', wood=kind==='w'
    rect(x-24,y-24,48,48,ink,4)
    rect(x-21,y-21,42,42,stone?'#79749b':wood?'#a35329':'#e43547',3)
    rect(x-20,y-20,40,5,stone?'#c7bedb':wood?'#ffdb80':'#ff9890')
    if (wood) {
      rect(x-16,y-14,32,31,'#76391e')
      for (const d of [-1,1]) line(x-15,y+d*15,x+15,y-d*15,6,'#eda14a')
      for (const a of [-18,16]) rect(x+a,y-16,3,35,'#ffbd59')
    } else if (stone) {
      rect(x-11,y-8,21,20,'#544a70',3)
      rect(x-7,y-4,13,12,'#9088ad')
    } else {
      rect(x-21,y-16,42,5,ink)
      rect(x-21,y+12,42,5,ink)
      label('!',x,y+2,33,'#ffec8e')
    }
  }

  function draw() {
    grove()
    for (const b of blocks) block(b)
    for (const p of particles) rect(p.x,p.y,7,7,p.color)
    if (burst) {
      const r=burst.radius*burst.age/.32
      c.save()
      c.globalAlpha=1-burst.age/.32
      dot(burst.x,burst.y,r+5,'#ff953c')
      dot(burst.x,burst.y,r,'#fffaba')
      c.restore()
    }
    sprite(chipmunk,colors,67,476+2*Math.sin(time*5),4)
    for (const [a,b,w] of [[forkX,505,21],[forkX-22,400,16],[forkX+22,400,16]]) {
      line(a,b,forkX,450,w+5,ink)
      line(a,b,forkX,450,w,'#a2532a')
      line(a-2,b,forkX-2,450,5,'#efa44b')
    }
    const ready=phase==='ready'
    const pull=pulling?speed/6:0
    const x=forkX-pull*Math.cos(angle),y=forkY+pull*Math.sin(angle)
    for (const sign of [-1,1]) {
      line(forkX+sign*22,407,x,y,10,ink)
      line(forkX+sign*22,407,x,y,5,'#f94755')
    }
    if (ready) {
      for (let i=1;i<39;i++) {
        const p=position(i*.047)
        if (impact(p)) break
        dot(p.x,p.y,5,'#4a264694')
        dot(p.x,p.y,3,'#fffabd')
      }
      sprite(acorn,colors,x,y,4)
    }
    if (shot) {
      for (let i=1;i<=7 && shot.age>i*.019;i++) {
        const p=position(shot.age-i*.019)
        dot(p.x,p.y,9-i,'#fff4b9bb')
      }
      c.save()
      c.translate(shot.x,shot.y)
      c.rotate(shot.age*10)
      sprite(acorn,colors,0,0,4)
      c.restore()
    }
    rect(0,0,600,60,'#321d3aef')
    label('FORT  '+(stage+1)+' / '+forts.length,96,32,32,'#ffe09a')
    for (let i=0;i<ammo;i++) sprite(acorn,colors,300+(i-(ammo-1)/2)*36,29,3)
    label(points+' PTS',498,32,32)
    if (ready) {
      label('POWER',80,558,27,'#ffdc81')
      rect(137,549,124,16,'#29142c',5)
      rect(137,549,124*speed/715,16,'#ffb437',5)
      label(Math.round(angle*180/Math.PI)+'°',305,558,29)
      label('Drag sling or tap target',465,558,25,'#ffeab2')
    } else {
      const note=shot?'Tap again to burst!':phase==='cleared'?'Fort clear!   +'+ammo*150+' bonus':
        phase==='retry'?'Tap to retry this fort':'•   •   •'
      label(note,300,559,34,'#ffe8a8')
    }
  }
  return {draw,update,aim,tap,key(k){ if (k===' ') fire(); else steer(k,1) },
    controls:{ArrowLeft:'−',ArrowRight:'+',ArrowUp:'↑',ArrowDown:'↓',' ':'Fire'}}
}
