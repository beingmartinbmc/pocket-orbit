const rails = [
  [38,154,125,65],[125,65,475,65],[475,65,562,154],
  [38,154,38,425],[562,154,562,425],
  [38,425,166,502],[562,425,434,502],
  [100,334,157,415],[500,334,443,415]
]
const pegs = [[184,172],[416,172],[300,279],[299,128],[119,262],[481,262]]

export default function pinball({ c,sky,rect,dot,label,effect,status,score,end,keys }) {
  let x=524, y=361, vx=0, vy=0, launched=false, points=0, balls=3, time=0
  const glow=pegs.map(()=>0), lit=new Set()
  const bats=[{x:166,sign:1,key:'ArrowLeft',lift:0},{x:434,sign:-1,key:'ArrowRight',lift:0}]
  const tip = bat => [bat.x+bat.sign*96,545-95*bat.lift]
  function report() { status(points+' pts · '+balls+(balls===1?' ball · ':' balls · ')+lit.size+' / 6 stars') }
  report()

  function key(k) {
    if (k===' ' && !launched) {
      launched=true
      vx=-122-balls*12
      vy=-894
      effect('throw')
    }
    for (const bat of bats) if (bat.key===k || k===' ' && y>400) {
      bat.until=time+.135
      effect('flipper')
    }
  }

  // Resolve the ball against the nearest point on a rail or moving flipper.
  function bounce(a,b,d,e,r,up=0) {
    const t=Math.max(0,Math.min(1,((x-a)*(d-a)+(y-b)*(e-b))/((d-a)**2+(e-b)**2)))
    const dx=x-a-(d-a)*t, dy=y-b-(e-b)*t
    const dist=Math.hypot(dx,dy)
    if (dist>=r || !dist) return
    const nx=dx/dist, ny=dy/dist
    x+=nx*(r-dist)
    y+=ny*(r-dist)
    const approach=vx*nx+(vy+up*t)*ny
    if (approach>=0) return
    vx-=1.72*approach*nx
    vy-=1.72*approach*ny
    if (!up && approach < -250) effect('pawn')
  }

  function step(dt) {
    time+=dt
    if (launched) {
      vy+=920*dt
      x+=vx*dt
      y+=vy*dt
      for (const rail of rails) bounce(...rail,19)
      pegs.forEach(([a,b],i)=>{
        const dx=x-a, dy=y-b, dist=Math.hypot(dx,dy)
        const r=i<3?46:35
        if (!dist || dist>=r) return
        x=a+r*dx/dist
        y=b+r*dy/dist
        if (vx*dx+vy*dy>=0) return
        const force=1.75*(vx*dx+vy*dy)/dist-210
        vx-=force*dx/dist
        vy-=force*dy/dist
        if (glow[i]>time) return
        glow[i]=time+.14
        lit.add(i)
        points+=100
        if (lit.size===pegs.length) {
          points+=1500
          lit.clear()
          effect('power')
        } else effect('bumper')
        score(points)
        report()
      })
    }
    for (const bat of bats) {
      const up=keys.has(bat.key) || bat.until>time
      const prev=bat.lift
      bat.lift=Math.max(0,Math.min(1,prev+(up?13:-8)*dt))
      if (launched) bounce(bat.x,502,...tip(bat),24,Math.max(0,bat.lift-prev)*52/dt)
    }
    const scale=Math.min(1,1060/Math.hypot(vx,vy))
    vx*=scale
    vy*=scale
    if (y>615) {
      effect('hurt')
      launched=false
      x=524
      y=361
      balls--
      report()
      if (!balls) end('Final score · '+points,points)
    }
  }
  function update(dt) {
    const steps=Math.ceil(dt*240)
    for (let i=0;i<steps && balls;i++) step(dt/steps)
  }

  function line(a,b,d,e,w,color) {
    c.strokeStyle=color
    c.lineWidth=w
    c.lineCap='round'
    c.beginPath()
    c.moveTo(a,b)
    c.lineTo(d,e)
    c.stroke()
  }
  function draw() {
    sky('#171047','#382072','#110926')
    for (let i=0;i<105;i++) dot(i*113%599,70+(i*47%521),i%4===1?1.7:.8,'#fffacf94')
    for (let i=0;i<6;i++) {
      c.beginPath()
      c.ellipse(300,259,115+i*20,58+i*11,-.54,0,Math.PI*2)
      c.strokeStyle='#6843a6'
      c.lineWidth=2
      c.stroke()
    }
    for (const rail of rails) {
      line(...rail,24,'#151333')
      line(...rail,16,'#3849ce')
      line(...rail,8,'#5bf4fe')
      line(...rail,3,'white')
    }
    pegs.forEach(([a,b],i)=>{
      const r=i<3?34:23, color=lit.has(i)?'#ffce37':'#fa398c'
      dot(a,b+6,r+6,'#140827')
      dot(a,b,r+7,glow[i]>time?'#fff':'#ff50bf42')
      dot(a,b,r,color)
      dot(a,b,r-4,'#722077')
      dot(a,b-3,r-8,color)
      label('★',a,b-2,r+4,'#fffde8','sans-serif')
    })
    label('STAR BONUS',300,380,34,'#ffd464')
    label('LIGHT ALL SIX',300,408,23,'#e8c4fb')
    for (const bat of bats) {
      const end=tip(bat)
      line(bat.x,502,...end,34,'#16112e')
      line(bat.x,502,...end,26,'#ff347c')
      line(bat.x,502,...end,15,'#fff8b6')
      dot(bat.x,502,10,'#ff577f')
    }
    if (!launched) {
      rect(128,551,344,45,'#492586',12)
      label('Tap or press Space to launch',300,574,28)
    }
    dot(x+1,y+3,14,'#070b29')
    dot(x,y,12,'#c0ebff')
    dot(x,y+2,10,'#3477ae')
    dot(x-3,y-3,7,'#97e4ff')
    dot(x-4,y-5,4,'#fff')
    label(points+' PTS',110,29,33,'#9bfbff')
    label('ORBIT',300,29,38,'#fff')
    label('BALLS  '+balls,487,29,31,'#ffe583')
  }
  return { draw,update,key,tap(a){key(!launched?' ':a<300?'ArrowLeft':'ArrowRight')},
    controls:{ ArrowLeft:'Left', ' ':'Launch', ArrowRight:'Right' } }
}
