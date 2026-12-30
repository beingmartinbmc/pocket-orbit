const ship = [
  '.......w.......',
  '......wow......',
  '......wow......',
  '.....wwwww.....',
  '.....wbbbw.....',
  '..o.wwbcbww.o..',
  '..w.wscccsw.w..',
  '.wwwwsbbbswwww.',
  '.wowwwssswwwow.',
  'oowwswwwwwswwoo',
  'wwssoosssoossww',
  'ss.rrr...rrr.ss',
  '...oyo...oyo...',
  '....y.....y....',
]
const saucer = [
  '.....ccccccc.....',
  '....cwwbbbbbc....',
  '...cwbgggggbbc...',
  '...cbgggggggbc...',
  '...cbgkgkgkgbc...',
  '...cbggkkkggbc...',
  '..wwpppppppppww..',
  '.ppvvvvvvvvvvvpp.',
  'vvooyvoyooyvyoovv',
  'kkvvvvvvvvvvvvvkk',
  '..kkkpppppppkkk..',
  '.....kkkkkkk.....',
]
const bug = [
  '..g.....g..',
  '...g...g...',
  '..ggggggg..',
  '.ggwwggggg.',
  'ggkkgggkkgg',
  'ggggkkkgggg',
  'g.ggggggg.g',
  'g.g.....g.g',
  '.gg.....gg.',
]
const colors = {
  w:'#fffbe6', s:'#97a2d9', o:'#ff8625', r:'#f33c33', y:'#ffff74',
  c:'#76fbff', b:'#3464b5', k:'#180f42', g:'#befe4e', p:'#dbafff', v:'#8253cc'
}
const pink = {...colors, g:'#ff6fa9'}
const clamp = (x, lo, hi) => Math.max(lo, Math.min(x,hi))

export default function starbreak({c,rect,dot,sky,sprite,label,keys,tone,status,end,score}) {
  let x=300, y=520, lives=3, points=0, wave=0, time=0, shields=0, fire=0, counter=0, delay=0
  const stars = Array.from({ length:115 }, () => [Math.random()*600, Math.random()*600, 1+Math.floor(Math.random()*3)])
  let enemies=[], lasers=[], plasma=[], sparks=[]
  function nextWave() {
    wave++
    counter=1.1
    const rows = wave < 3 ? 2 : 3
    const cols = wave===1 ? 5 : 6
    for (let row=0; row<rows; row++) {
      for (let col=0; col<cols; col++) {
        const ufo = row===0 && (col+wave)%2===0
        const base = 300+(col-(cols-1)/2)*82
        const height = 88+row*68
        enemies.push({x:base,y:height,base,height,row,ufo,hp:ufo?2:1,hit:0})
      }
    }
  }
  nextWave()
  function burst(px,py) {
    for (let i=0; i<23; i++) {
      const a = Math.random()*Math.PI*2, speed=45+Math.random()*165
      sparks.push({ x:px, y:py, vx:Math.cos(a)*speed, vy:Math.sin(a)*speed, life:.15+Math.random()*.23 })
    }
  }
  function aim(px,py) {
    x=clamp(px,31,569)
    y=clamp(py-36,331,561)
  }
  function update(dt) {
    time+=dt
    shields-=dt
    fire-=dt
    counter-=dt
    x=clamp(x+dt*380*(keys.has('ArrowRight')-keys.has('ArrowLeft')),31,569)
    y=clamp(y+dt*380*(keys.has('ArrowDown')-keys.has('ArrowUp')),331,561)
    for (const p of sparks) {
      p.x+=p.vx*dt
      p.y+=p.vy*dt
      p.life-=dt
    }
    sparks=sparks.filter(p=>p.life>0)
    if (!enemies.length) {
      delay-=dt
      if (delay>0) return
      if (wave===5) return end('Orbit secured! · '+points,points)
      nextWave()
    }
    for (const e of enemies) {
      e.hit-=dt
      e.x=e.base+56*Math.sin(time*(.95+.15*wave)+e.row)
      e.y=e.height+12*Math.sin(time*2+e.base)
    }
    if (fire<=0) {
      lasers.push({x,y:y-26})
      fire+=.16
    }
    if (counter<=0) {
      const e=enemies[Math.floor(Math.random()*enemies.length)]
      const vx=clamp((x-e.x)*.42,-105,105)
      for (const bias of e.ufo ? [-55,0,55] : [0]) {
        plasma.push({x:e.x, y:e.y+18, vx:vx+bias})
      }
      counter=.99-wave*.12
    }
    for (const shot of lasers) {
      shot.y-=dt*590
      const i=enemies.findIndex(e=>Math.abs(e.x-shot.x)<(e.ufo?34:23) && Math.abs(e.y-shot.y)<24)
      if (i<0) continue
      shot.y=-1
      const e=enemies[i]
      e.hit=.11
      tone(820,130,.09)
      if (--e.hp>0) continue
      burst(e.x,e.y)
      enemies.splice(i,1)
      points+=e.ufo?250:100
      score(points)
    }
    lasers=lasers.filter(s=>s.y>0)
    if (!enemies.length) {
      delay=1.15
      plasma=[]
      lasers=[]
      tone(400,1250,.45)
    }
    for (const p of plasma) {
      p.x+=dt*p.vx
      p.y+=dt*(155+wave*23)
      if (shields<=0 && Math.abs(x-p.x)<19 && Math.abs(y-p.y)<20) {
        shields=1.6
        p.y=620
        tone(190,42,.25)
        burst(x,y)
        if (--lives===0) return end('Ship lost · '+points,points)
      }
    }
    plasma=plasma.filter(p=>p.y<612)
  }
  function draw() {
    sky('#0d072e','#251350','#392577','#121032')
    c.save()
    c.translate(113,295)
    c.rotate(-.33)
    c.scale(1,.20)
    dot(0,0,140,'#e18ef845')
    dot(0,0,114,'#27175d')
    c.restore()
    dot(113,295,78,'#623e9c')
    dot(104,303,68,'#492f88')
    dot(94,311,55,'#342671')
    for (const [sx,sy,r] of stars) {
      const y0=(sy+time*r*28)%600
      rect(sx,y0,r,r,r===3?'#fafcff':'#939bf1')
      if (r===3) {
        rect(sx-3,y0+1,9,1,'#c7f9ff')
        rect(sx+1,y0-3,1,9,'#c7f9ff')
      }
    }
    for (const e of enemies) {
      sprite(e.ufo?saucer:bug, e.hit>0||e.row===2?pink:colors,e.x,e.y,4)
      if (e.hit>0) dot(e.x,e.y,19,'#fffbd88a')
    }
    for (const p of plasma) {
      dot(p.x,p.y,13,'#ff268566')
      dot(p.x,p.y,8,'#ff3689')
      dot(p.x,p.y,4,'#fff6ec')
    }
    for (const s of lasers) {
      rect(s.x-5,s.y,10,23,'#26f5ff70')
      rect(s.x-2,s.y,4,17,'#a9ffff')
    }
    if (shields>0) dot(x,y,39,'#80ecff66')
    rect(x-18,y+23,4,6+Math.sin(time*38)*5,colors.o)
    rect(x+14,y+23,4,6+Math.sin(time*38)*5,colors.o)
    sprite(ship,colors,x,y,4)
    for (const p of sparks) {
      const size=6+15*p.life
      rect(p.x-size/2,p.y-size/2,size,size,p.life>.2?'#fff988':p.life>.1?'#ff8b2d':'#f43c54')
    }
    rect(0,0,600,42,'#090920da')
    label('WAVE '+wave+' / 5',80,23,26,'#c4fa5c')
    label(points.toString().padStart(6,'0'),300,23,31)
    for (let i=0;i<3;i++) {
      rect(477+i*35,16,28,11,i<lives?'#68f5fc':'#383256',2)
    }
    if (delay>0) label('WAVE CLEAR',300,300,48,'#c4fa5c')
    status('Wave '+wave+' of 5 · '+points+' points · '+(lives===1 ? '1 shield' : lives+' shields'))
  }
  return { update, draw, aim, controls:{ArrowLeft:'←', ArrowRight:'→'} }
}
