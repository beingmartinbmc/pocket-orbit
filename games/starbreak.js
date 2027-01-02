const ship = [
  '..........w..........',
  '.........wow.........',
  '.........wow.........',
  '.........ror.........',
  '........swwws........',
  '........wcccw........',
  '...o...swbwcws...o...',
  '...w...wwbcbbw...w...',
  '...w..swwbdbbws..w...',
  '...s.swwsdddswws.s...',
  '..swswowsbbbswowsws..',
  '..sowwoowwswwoowwos..',
  '.swwowwrswwwsrwwowws.',
  '.sowwsddowwwoddswwos.',
  'swwssddssoooossddssws',
  'sws.swwwssrsswwws.sws',
  'so..bdddb...bdddb..os',
  's...booyb...byoob...s',
  '....oywyo...oywyo....',
  '.....ywy.....ywy.....',
]
const saucer = [
  '.......ccccccc.......',
  '.....ccwbbbbbbc......',
  '....cwwbgggggbbc.....',
  '....cwbgggggggbc.....',
  '....cwbggkggkgbc.....',
  '....cbhggkggkghc.....',
  '....cbbghgggghbc.....',
  '..pppwwwwpppppppppp..',
  '.vvvvvvvvvvvvvvvvvvv.',
  'kkyyvvyvvyyvvyvvyvykk',
  'kvppvvvppvvvppvvvppvk',
  '.kkvvvvvvvvvvvvvvvkk.',
  '...kkkpppppppppkkk...',
  '......kkkiiiiikk.....',
]
const bug = [
  '...h.........h...',
  '...kg.......gk...',
  '....hgkkkkkgh....',
  '...kgggggggggk...',
  '..kgwwggggggggk..',
  '..kgwgggggggggk..',
  '.khgkkkgggkkkghk.',
  'kgggkwkkkkkwkgggk',
  'kghggkkgggkkgghgk',
  'khkhggggkgggghkhk',
  'kk.kkhghhhghkk.kk',
  '....kgkkkkkgk....',
  '...kgk.....kgk...',
]
const colors = {
  w:'#fffbe6', s:'#98a5e5', o:'#ff992e', r:'#f14833', y:'#ffff74',
  c:'#68f4ff', b:'#3578be', d:'#1d366d', k:'#10092d', g:'#c7ff51',
  h:'#3ebe63', p:'#e4afff', v:'#8353de', i:'#ff55b7'
}
const pink={...colors,g:'#ff80c4',h:'#e22b78'}
const ice={...colors,g:'#90fbff',h:'#3882e4'}
const clamp=(x,lo,hi)=>Math.max(lo,Math.min(x,hi))
const sin=Math.sin

export default function starbreak({c,rect,dot,sky,sprite,label,keys,effect,status,end,score}) {
  let x=300, y=520, lives=3, points=0, wave=0, time=0, shields=0, fire=0, counter=0, delay=0
  const stars=Array.from({length:145},()=>[Math.random()*640,Math.random()*600,1+Math.floor(Math.random()*3)])
  let enemies=[], lasers=[], plasma=[], sparks=[], blasts=[]
  function nextWave() {
    if (wave && wave%5===0) {
      lives=Math.min(3,lives+1)
      shields=2
      effect?.('power')
    }
    wave++
    fire=0
    counter=1.1
    const rows=wave<3?2:3
    const cols=wave===1 || wave>5 && wave%3===1?5:6
    for (let row=0;row<rows;row++) {
      for (let col=0;col<cols;col++) {
        const ufo=row===0 && (col+wave)%2===0
        const base=300+(col-(cols-1)/2)*82
        const height=88+row*68
        enemies.push({x:base,y:height,base,height,row,ufo,hp:ufo?2:1,hit:0})
      }
    }
  }
  nextWave()
  function burst(px,py,bonus) {
    blasts.push({x:px,y:py,t:0,bonus})
    for (let i=0;i<21;i++) {
      const a=Math.random()*Math.PI*2, speed=60+Math.random()*200
      sparks.push({x:px,y:py,vx:Math.cos(a)*speed,vy:sin(a)*speed,life:.15+Math.random()*.23})
    }
  }
  let lastX=x, lastY=y, lastPass=0
  function aim(px,py) {
    x=clamp(px,33,567)
    y=clamp(py-36,275,561)
  }
  function update(dt) {
    time+=dt
    shields-=dt
    fire-=dt
    counter-=dt
    x=clamp(x+dt*380*(keys.has('ArrowRight')-keys.has('ArrowLeft')),33,567)
    y=clamp(y+dt*380*(keys.has('ArrowDown')-keys.has('ArrowUp')),275,561)
    if (time-lastPass>.48 && Math.hypot(x-lastX,y-lastY)>115) {
      effect?.('pass')
      lastX=x
      lastY=y
      lastPass=time
    }
    for (const p of sparks) {
      p.x+=p.vx*dt
      p.y+=p.vy*dt
      p.life-=dt
    }
    sparks=sparks.filter(p=>p.life>0)
    for (const b of blasts) b.t+=dt
    blasts=blasts.filter(b=>b.t<.55)
    if (!enemies.length) {
      delay-=dt
      if (delay>0) return
      nextWave()
    }
    for (const e of enemies) {
      e.hit-=dt
      e.x=e.base+56*sin(time*(.95+.15*Math.min(wave,9))+e.row)
      e.y=e.height+12*sin(time*2+e.base)
    }
    if (fire<=0) {
      lasers.push({x,y:y-26})
      fire+=.16
      effect?.('laser')
    }
    if (counter<=0) {
      const e=enemies[Math.floor(Math.random()*enemies.length)]
      const vx=clamp((x-e.x)*.42,-105,105)
      for (const bias of e.ufo?[-55,0,55]:[0]) {
        plasma.push({x:e.x,y:e.y+18,vx:vx+bias})
      }
      counter=Math.max(.32,.99-wave*.12)
    }
    for (const shot of lasers) {
      shot.y-=dt*590
      const i=enemies.findIndex(e=>Math.abs(e.x-shot.x)<(e.ufo?34:23) && Math.abs(e.y-shot.y)<24)
      if (i<0) continue
      shot.y=-1
      const e=enemies[i]
      e.hit=.11
      if (--e.hp>0) continue
      const bonus=e.ufo?250:100
      burst(e.x,e.y,bonus)
      effect?.('explosion')
      enemies.splice(i,1)
      points+=bonus
      score(points)
    }
    lasers=lasers.filter(s=>s.y>0)
    if (!enemies.length) {
      delay=1.15
      plasma=[]
      lasers=[]
      effect?.('warp')
    }
    for (const p of plasma) {
      p.x+=dt*p.vx
      p.y+=dt*(155+Math.min(wave,8)*23)
      if (shields<=0 && Math.abs(x-p.x)<19 && Math.abs(y-p.y)<20) {
        shields=1.6
        p.y=620
        effect?.('hurt')
        burst(x,y)
        if (--lives===0) return end('Ship lost · '+points,points)
      }
    }
    plasma=plasma.filter(p=>p.y<612)
  }
  function planet() {
    c.save()
    c.translate(111+(300-x)*.043,304+10*sin(time*.23))
    c.rotate(-.34)
    c.save()
    c.scale(1,.18)
    dot(0,0,175,'#b073d977')
    dot(0,0,157,'#352768')
    dot(0,0,153,'#e574ca')
    dot(0,0,144,'#312661')
    c.restore()
    dot(0,0,101,'#a757eb24')
    dot(0,0,95,'#b44ee037')
    dot(0,0,91,'#b067f7')
    const bands=['#6f428f','#8f4aba','#bd60ba','#cc71ba','#693d98','#542f8f']
    for (let j=-22;j<22;j++) {
      const w=Math.sqrt(89*89-(4*j+2)**2)
      const shade=Math.floor(3+1.42*sin(j*.44)+1.16*sin(j*.86))
      rect(-w,4*j,w*2,4,bands[shade])
      const shadow=clamp(.62-j*.039,0,1.95)
      rect(-w,4*j,w*shadow,4,'#20154dab')
      rect(-w,4*j,w*shadow*.72,4,'#130e4691')
    }
    for (let a=0;a<=Math.PI;a+=.026) {
      const r=Math.cos(a), s=sin(a)
      rect(169*r-3,28*s,6,3,'#bc7fde')
      rect(151*r-3,24*s,6,4,'#d492e2')
    }
    c.restore()
  }
  function backdrop() {
    sky('#060522','#151044','#301665','#18103e','#080822')
    c.save()
    c.translate(300+(300-x)*.022,299)
    c.rotate(-.64)
    for (let n=0;n<125;n++) {
      const px=n*8-490, py=31*sin(n*.13)+14*sin(n*.35)
      const size=70+28*sin(n*6)+18*sin(n*.6)
      rect(px,py-size,8,size*2,'#583fa832')
      rect(px,py-size*.56,8,size*1.12,'#8c46e23a')
      rect(px,py+4*sin(n*6),8,size*.2,'#c662fe26')
      rect(px+3,py+103*sin(n*4),4,4,'#b363ef88')
    }
    c.restore()
    for (const [sx,sy,r] of stars) {
      const px=(sx+(300-x)*r*.025+640)%640-20
      const py=(sy+time*r*19)%600
      rect(px,py,r,r,r===3?'#f0f5ff':'#aba0f1')
      if (r===3) {
        rect(px-3,py+1,9,1,'#a6caff')
        rect(px+1,py-3,1,9,'#a6caff')
      }
    }
    planet()
    for (let i=0;i<7;i++) {
      const px=(i%2===0?575:28)+43*sin(2.5*i+time*.15)
      const py=(i*173+time*48)%720-60
      const size=12+i*4
      for (let j=-5;j<5;j++) {
        const w=size*(1.08-j*j*.031+sin(j*7+i)*.16)
        const top=py+j*size*.2
        rect(px-w,top,2*w,size*.21,'#0f0a31')
        rect(px-w,top,w*.37,size*.21,'#644694')
        rect(px-w*.76,top,w*(.45+sin(j+i)*.26),size*.21,'#372763')
      }
    }
  }
  function drawEnemy(e) {
    const palette=e.hit>0?pink:e.row===2?pink:e.row===1&&wave>2?ice:colors
    if (e.ufo) {
      dot(e.x,e.y+17,14+2*sin(time*8),'#e968ff60')
      sprite(saucer,palette,e.x,e.y,3)
      rect(e.x+18*sin(time*6)-3,e.y+5,6,4,'#fff')
    } else {
      const flap=sin(time*9+e.base)
      for (const sign of [-1,1]) {
        rect(e.x+sign*21-2,e.y+8,5,10+flap*5,palette.h)
        rect(e.x+sign*23-2,e.y+15+flap*5,6,5,palette.g)
      }
      sprite(bug,palette,e.x,e.y,3)
    }
    if (e.hit>0) dot(e.x,e.y,19,'#fffbd8a8')
  }
  function draw() {
    backdrop()
    for (const e of enemies) drawEnemy(e)
    for (const s of lasers) {
      rect(s.x-6,s.y,12,27,'#18bed862',5)
      rect(s.x-3,s.y,6,24,'#18eaff')
      rect(s.x-1.5,s.y,3,18,'#f2ffff')
    }
    if (shields>0) {
      dot(x,y,43,'#8dfcffbd')
      dot(x,y,40,'#2d7fda')
      dot(x,y,36,'#122673')
    }
    for (const sign of [-1,1]) {
      const dx=x+sign*15, h=16+7*sin(time*38+sign)
      dot(dx,y+26,19,'#fb7e3655')
      rect(dx-6,y+23,12,h,'#ff542e')
      rect(dx-4,y+25,8,h*.8,'#ffca34')
      rect(dx-2,y+25,4,h*.63,'#ffffdd')
    }
    sprite(ship,colors,x,y,3)
    for (const p of sparks) {
      const size=4+13*p.life
      rect(p.x-size/2,p.y-size/2,size,size,p.life>.2?'#fff988':p.life>.1?'#ff8b2d':'#f43c54')
    }
    for (const b of blasts) {
      if (b.t<.22) {
        const radius=12+98*b.t
        dot(b.x,b.y,radius,'#ff552d99')
        dot(b.x,b.y,radius*.67,'#ffb62c')
        dot(b.x,b.y,radius*.45,'#fffab4')
      }
      if (b.bonus) label('+'+b.bonus,b.x,b.y-27-40*b.t,23,'#fffac6')
    }
    for (const p of plasma) {
      rect(p.x-4,p.y-21,8,22,'#ff367873')
      dot(p.x,p.y,14,'#ff268568')
      dot(p.x,p.y,10,'#8d014e')
      dot(p.x,p.y,8,'#ff3076')
      dot(p.x,p.y,5,'#fff9ca')
    }
    rect(0,0,600,44,'#090920ef')
    rect(0,43,600,1,'#4f468e')
    label('WAVE '+wave,80,23,26,'#c4fa5c')
    label(points.toString().padStart(6,'0'),300,23,31)
    for (let i=0;i<3;i++) {
      const px=474+i*35
      const color=i<lives?'#68f5fc':'#383256'
      rect(px,13,23,13,color)
      rect(px+4,26,15,4,color)
      rect(px+8,30,7,4,color)
      rect(px+4,16,15,7,i<lives?'#468aca':'#201d40')
    }
    if (delay>0) {
      rect(139,262,322,70,'#0b0929de',12)
      label('WAVE CLEAR',300,300,48,'#c4fa5c')
    }
    status('Wave '+wave+' · '+points+' points · '+(lives===1?'1 shield':lives+' shields'))
  }
  return {update,draw,aim,controls:{ArrowLeft:'←',ArrowUp:'↑',ArrowDown:'↓',ArrowRight:'→'}}
}
