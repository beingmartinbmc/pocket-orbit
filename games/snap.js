const mallard = ['...........gggg..','..........gghkgg.','..........gggggyy','..w.......wgggyy.', 'k..bbbbb..wwrr...', '.kkkkbbbbbrrr....','..wssssssrrr.....','...wwwwwww.......','....y..y.........']
const plumage = { g:'#12866d',h:'#fff',k:'#172535',y:'#ffc436',r:'#954427',s:'#b5bbc5',w:'#fff5da',b:'#3374a2' }

export default function snap({ c, rect, sky, dot, label, sprite, keys, effect, status, score, end }) {
  let round=1, film=6, hits=0, streak=0, points=0, time=0, left=25, flash=0, reward=0
  let x=300, y=250
  const flock=[{x:150},{x:445},{x:290}]
  function fly(b,i) {
    b.v=(i===1?-1:1)*(79+round*27+i*13)
    b.y=119+i*112+Math.sin(time*(i+1)*1.7+i)*44
  }
  flock.forEach(fly)
  function report() { status('Round '+round+' / 3 · '+hits+' / 4 photos · '+points+' pts') }
  report()
  function aim(a,b) { x=a; y=b }
  function tap(a,b) {
    if (flash>.11) return
    aim(a,b)
    effect('shutter')
    flash=.32
    film--
    const bird=flock.find(b=>Math.hypot((b.x-x)*.79,b.y-y)<45)
    if (bird) {
      hits++
      reward=100*++streak
      points+=reward
      score(points)
      bird.x=bird.v>0?-66:666
    } else { reward=streak=0 }
    if (hits===4) {
      if (round===3) { effect('cheer'); return end('Album complete · '+points+' pts',points) }
      round++
      film=6
      hits=0
      left=25
      effect('power')
    } else if (!film) return end('Out of film · '+points+' pts',points)
    report()
  }

  function update(dt) {
    time+=dt
    left-=dt
    if (left<=0) return end('Sunset · '+points+' pts',points)
    flash=Math.max(0,flash-dt)
    x=Math.max(0,Math.min(600,x+dt*430*(keys.has('ArrowRight')-keys.has('ArrowLeft'))))
    y=Math.max(0,Math.min(600,y+dt*430*(keys.has('ArrowDown')-keys.has('ArrowUp'))))
    flock.forEach((b,i)=>{
      fly(b,i)
      b.x+=dt*b.v
      if (b.x>664) b.x=-63
      if (b.x < -64) b.x=663
    })
  }

  function draw() {
    sky('#472c8e','#ed6485','#ffbc48','#ff9960','#612980')
    for (let i=0;i<15;i++) {
      const a=((i*227+time*7)%840)-140, b=76+(i*83)%230
      rect(a,b,112,6,'#ffcd9960')
      rect(a+28,b-7,57,7,'#ffcd9960')
    }
    dot(397,383,87,'#ffef9270')
    dot(397,383,70,'#fff6ab')
    for (let i=0;i<120;i++) {
      const h=52+Math.sin(i*.09)*23+Math.sin(i*.33)*6
      rect(i*5,451-h,5,h,'#ab4a68')
      rect(i*5,484-h,5,h,'#693560')
    }
    for (let i=0;i<28;i++) {
      const a=i*22, h=35+Math.abs(392-a)*.18+Math.sin(i*8)*21
      for (let j=1;j<=8;j++) rect(a-3*j,452-h+j*h/9,6*j,h/7,'#38245a')
    }
    rect(0,454,600,4,'#ffda76')
    for (let i=0;i<75;i++) {
      const a=397+Math.sin(i*317+time)*(.65*i+16)
      rect(a-25,458+2*i,42+Math.cos(i)*19,2,'#ffdf77aa')
      rect(i*73%600,458+i*59%140,28,3,'#ffbc747a')
    }
    for (let i=0;i<36;i++) {
      const a=i%2?i*5:595-i*5,b=465+(i*67%130)
      rect(a,b,4,600-b,'#251c44')
      rect(a-4,b-32,12,36,'#442345',5)
      rect(a-2,b-30,3,21,'#c45850')
    }
    flock.forEach((b,i)=>{
      c.save()
      c.translate(b.x,b.y)
      if (b.v<0) c.scale(-1,1)
      sprite(mallard,plumage,0,0,5)
      const wing=Math.sin(time*14+i)
      for (let j=0;j<7;j++) {
        rect(-14-j*2,Math.round(-6+j*6*wing),26-j*2,8,j<3?'#f7e0b8':j<5?'#965332':'#392744')
      }
      c.restore()
    })
    for (const k of [-1,1]) for (const l of [-1,1]) {
      rect(x+53*k,y+39*l,-19*k,4*l,'#fff')
      rect(x+53*k,y+39*l,4*k,-17*l,'#fff')
    }
    dot(x,y,4,'#fff')
    dot(x,y,2,'#272339')
    if (flash) {
      if (flash>.265) rect(0,0,600,600,'#fff6')
      label(reward?'+'+reward:'Miss',Math.min(550,Math.max(50,x)),Math.max(72,y-64),35,'#fff')
    }
    rect(0,0,600,53,'#22183ccb')
    label('ROUND  '+round,99,27,30,'#ffdf8d')
    label(hits+' / 4  PHOTOS',300,27,30)
    label(Math.ceil(left)+'s',522,27,31,'#fff1af')
    rect(158,525,284,56,'#22183ce6',9)
    label('FILM',204,555,27)
    for (let i=0;i<6;i++) {
      rect(248+i*30,540,24,27,i<film?'#ffdb72':'#463956',3)
      rect(253+i*30,547,14,13,'#291b49')
    }
  }
  return { draw,update,aim,tap,key(k){ if (k===' ') tap(x,y) },
    controls:{ArrowLeft:'←', ArrowUp:'↑', ArrowDown:'↓', ArrowRight:'→', ' ':'Snap'} }
}
