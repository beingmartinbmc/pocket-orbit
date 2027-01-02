const colors=['#fc5185','#ff8e55','#ffdc70','#7cf9a7','#56d6ff']
const px=i=>28+i%8*69
const py=i=>67+Math.floor(i/8)*33
const clamp=(x,min,max)=>Math.max(min,Math.min(max,x))

export default function brick({rect,dot,label,sky,keys,effect,score,status,end}) {
  const blocks=new Set(Array.from({length:40},(_,i)=>i))
  const trail=[], sparks=[], boosts=[]
  let level=1, paddle=300, width=112, lives=3, points=0, wide=0, time=0
  let x=300,y=529,vx=0,vy=0
  function report() {
    status('Level '+level+' · '+points+' pts · '+lives+' balls · '+(vy ? blocks.size+' bricks' : 'Tap or Space to serve'))
  }
  report()
  function aim(tx) {
    paddle=clamp(tx,16+width/2,584-width/2)
    if (!vy) x=paddle
  }
  function launch() {
    if (vy) return
    vx=paddle>300?-139:139
    vy=-340-Math.min(140,(level-1)*18)
    effect('jump')
    report()
  }
  function breakBrick(i) {
    const row=Math.floor(i/8)
    blocks.delete(i)
    points+=(5-row)*10
    if (i%7===3) boosts.push({x:px(i)+30,y:py(i)+12})
    for (let j=0;j<8;j++) sparks.push({x:px(i)+j*8,y:py(i)+12,t:0,dx:30*(j-4),dy:-50-(j*73)%118,color:colors[row]})
    effect('pop')
    score(points)
    report()
    if (blocks.size) return
    effect('cheer')
    level++
    lives=Math.min(3,lives+1)
    for (let n=0;n<40;n++) {
      if (level%3===1 || (n%8+Math.floor(n/8)*level)%5!==0) blocks.add(n)
    }
    boosts.length=trail.length=0
    wide=vx=vy=0
    x=paddle
    y=529
    report()
  }
  function step(dt) {
    const oldY=y
    x+=vx*dt
    y+=vy*dt
    if ((x<=24 && vx<0) || (x>=576 && vx>0)) vx*=-1
    if (y<46 && vy<0) vy*=-1
    if (vy>0 && y>=530 && oldY<530 && Math.abs(x-paddle)<=width/2+7) {
      const angle=clamp((x-paddle)/(width/2),-1,1)*1.12
      const speed=370+Math.min(110,(level-1)*18)+(40-blocks.size)*4
      vx=speed*Math.sin(angle)
      vy=-speed*Math.cos(angle)
      y=529
      effect('pawn')
    }
    if (y>608) {
      lives--
      effect('hurt')
      if (!lives) {
        status(points+' points · No balls left')
        return end('Out of balls · '+points,points)
      }
      x=paddle
      y=529
      vx=vy=wide=0
      boosts.length=trail.length=0
      report()
      return
    }
    if (y>240) return
    for (const i of blocks) {
      const a=px(i),b=py(i)
      // Expand the brick by the ball radius and reflect on the edge crossed.
      if (x<a-8 || x>a+69 || y<b-8 || y>b+33) continue
      if (oldY<=b-8 || oldY>=b+33) vy*=-1
      else vx*=-1
      breakBrick(i)
      break
    }
  }
  function update(dt) {
    time+=dt
    wide=Math.max(0,wide-dt)
    width=wide>0?180:112
    aim(paddle+(Number(keys.has('ArrowRight'))-Number(keys.has('ArrowLeft')))*dt*555)
    if (vy) {
      trail.push([x,y])
      if (trail.length>8) trail.shift()
      const steps=Math.ceil(dt*150)
      for (let k=0;k<steps && vy && lives && blocks.size;k++) step(dt/steps)
    }
    for (const p of sparks) {
      p.t+=dt
      p.x+=p.dx*dt
      p.y+=(p.dy+850*p.t)*dt
    }
    while (sparks[0]?.t>.4) sparks.shift()
    for (let i=boosts.length-1;i>=0;i--) {
      const b=boosts[i]
      b.y+=dt*165
      if (b.y>525 && b.y<555 && Math.abs(paddle-b.x)<width/2+15) {
        wide=9
        effect('power')
        boosts.splice(i,1)
      } else if (b.y>610) boosts.splice(i,1)
    }
  }
  function draw() {
    sky('#130f37','#3a1d72','#111339')
    for (let i=0;i<45;i++) {
      const size=2+Math.sin(i+time*2)
      rect(22+i*101%558,40+i*37%344,size,size,'#b1dcf9')
    }
    for (let i=-8;i<=8;i++) {
      const radius=10*Math.sqrt(82-i*i)
      rect(300-radius,335+i*10,2*radius,7-i*.2,i<0?'#ffac777d':'#f353947d')
    }
    for (let i=0;i<32;i++) {
      const x=i*19,h=24+(i*41)%74
      rect(x,422-h,18,h,'#150f37')
      rect(x,422-h,18,2,'#c056af')
      for (let j=0;j<3;j++) rect(x+4,427-h+j*7,4+(i%3)*2,3,'#744f95')
    }
    for (let i=-8;i<=8;i++) {
      for (let j=0;j<26;j++) rect(300+i*(36+j*3),422+j*7,3,5,'#493983')
    }
    for (const h of [0,8,20,39,68,109,166]) rect(0,422+h,600,2,'#563e95')
    for (const a of [5,584]) {
      rect(a,38,11,550,'#1e3264',4)
      rect(a+3,42,5,542,'#51e5ff',3)
    }
    rect(5,33,590,6,'#57e8ff',3)
    label(points+' PTS',93,18,24,'#f8f4ff')
    label('LEVEL '+level,300,18,25,'#ff9add')
    for (let i=0;i<lives;i++) dot(538-i*22,16,7,'#89fff1')
    for (const i of blocks) {
      const a=px(i),b=py(i),color=colors[(Math.floor(i/8)+level-1)%5]
      rect(a-2,b-2,65,32,'#100d2e',6)
      rect(a,b,61,27,color,5)
      rect(a,b+20,61,7,'#42164d70',3)
      rect(a+3,b+2,55,4,'#ffffffa8',2)
      rect(a+4,b+7,4,9,'#fff7',1)
      if (i%7===3) {
        rect(a+28,b+6,5,14,'#27183e')
        rect(a+23,b+11,15,5,'#27183e')
      }
    }
    for (const p of sparks) rect(p.x,p.y,5,5,p.color)
    for (const b of boosts) {
      rect(b.x-18,b.y-9,36,18,'#7affbc',7)
      label('↔',b.x,b.y,19,'#161939','sans-serif')
    }
    if (!vy) label('TAP TO SERVE',300,474,30,'#fff3c9')
    for (let i=0;i<trail.length;i++) dot(...trail[i],2+i*.7,'#83efff60')
    rect(paddle-width/2,538,width,19,'#ce3894',9)
    rect(paddle-width/2,538,width,14,wide?'#7affbc':'#f976cc',7)
    rect(paddle-width/2+8,539,width-16,4,'#ffffffaa',3)
    rect(paddle-16,538,32,18,'#effeff',4)
    if (wide) rect(paddle-width/2,563,width*wide/9,4,'#7affbc')
    dot(x,y,12,'#15e9ff5c')
    dot(x,y,8,'#7df5ff')
    dot(x-1,y-2,6,'#fff')
  }
  return {draw,update,aim,tap:launch,key(k){ if (k===' ' || k==='Enter') launch() },
    controls:{ArrowLeft:'←',' ':'Serve',ArrowRight:'→'}}
}
