const fox = [
  '.......o....o..',
  '.......ow..wo..',
  '.......oooooo..',
  '.......ooooooo.',
  '.......ooooowo.',
  'wwwo...oowowkwk',
  '.wwooo.wwwwwww.',
  '..oooorrrrrrr..',
  '...rooroooww...',
  '..rr..oooow....',
  '......kk..kk...',
]
const slime = [
  '...pppp...',
  '..pllllp..',
  '.plwwlllp.',
  '.pllllllp.',
  'pllkllkllp',
  'pllkllkllp',
  '.pppppppp.',
]
const palette = {o:'#ff8429',w:'#fff6df',r:'#019fb6',k:'#311b34',p:'#7039af',l:'#c989f4'}
// Each rise and gap fits inside the same jump arc, including the final climb.
const islands = [
  [0,460,305],[380,399,210],[685,345,145],[909,420,275],
  [1275,356,187],[1550,300,142],[1789,369,265],[2160,433,205],
  [2455,360,168],[2710,296,151],[2965,350,248],[3320,282,255]
]
const finish = islands.at(-1)[0]+170
const width = islands.at(-1)[0]+islands.at(-1)[2]
export default function hop({c,rect,dot,sky,sprite,label,keys,tone,status,end,score}) {
  let x=70, y=460, vy=0, facing=1, time=0, camera=0, lives=3, points=0
  let checkpoint=0, grounded=true, grace=.1, queued=0, invulnerable=0
  const coins=[], slimes=[]
  islands.forEach(([left,top,w],i) => {
    for (let j=-1;j<=1;j++) coins.push({ x:left+w/2+j*40, y:top-66+(j===0?-20:0) })
    if ([3,6,10].includes(i)) slimes.push({left, y:top, w, x:left+w/2})
  })
  function jump() { queued=.14 }
  function loseLife() {
    if (--lives===0) return end('Out of lives · '+points,points)
    tone(390,80,.29)
    const [left,top]=islands[checkpoint]
    x=left+46
    y=top
    vy=queued=0
    grace=.1
    invulnerable=1.2
    grounded=true
    camera=Math.max(0,x-165)
  }
  function update(dt) {
    time+=dt
    invulnerable-=dt
    if (grounded) grace=.1
    else grace-=dt
    if (queued>0 && grace>0) {
      vy=-640
      queued=grace=0
      tone(290,790,.13)
    }
    queued-=dt
    const dir=keys.has('ArrowRight')-keys.has('ArrowLeft')
    if (dir) facing=dir
    x=Math.max(24,Math.min(width-24,x+dir*254*dt))
    const oldY=y
    y+=vy*dt+750*dt*dt
    vy+=1500*dt
    grounded=false
    if (vy>=0) {
      islands.forEach(([left,top,w],i) => {
        if (x+13<left || x-13>left+w || oldY>top || y<top) return
        y=top
        grounded=true
        vy=0
        if (i===4 || i===8) checkpoint=i
      })
    }
    if (y>640) return loseLife()
    for (let i=slimes.length-1;i>=0;i--) {
      const s=slimes[i]
      s.x=s.left+s.w/2+Math.sin(time*1.8+s.left)*45
      if (Math.abs(s.x-x)>31 || y<s.y-28 || y>s.y+36 || invulnerable>0) continue
      if (oldY<=s.y-25 && vy>0) {
        slimes.splice(i,1)
        y=s.y-28
        vy=-510
        points+=100
        score(points)
        tone(180,590,.13)
      } else return loseLife()
    }
    for (let i=coins.length-1;i>=0;i--) {
      const coin=coins[i]
      if (Math.abs(x-coin.x)<28 && Math.abs(y-23-coin.y)<36) {
        coins.splice(i,1)
        points+=25
        score(points)
        tone(800,1400,.1)
      }
    }
    camera=Math.max(0,Math.min(width-600,x-175))
    if (x>=finish && grounded) {
      points+=lives*200
      end('Flag reached! · '+points,points)
    }
  }
  function draw() {
    sky('#3288ef','#64ddff','#f3fdff')
    dot(484,114,56,'#ffffae')
    for (let i=0;i<6;i++) {
      const u=((i*173-camera*.1+1000)%1000)-170, v=84+i%3*49
      rect(u,v,127,15,'#e6ffff')
      rect(u+18,v-14,84,17,'#e6ffff')
      rect(u+40,v-27,36,15,'#e6ffff')
    }
    for (let i=0;i<2;i++) {
      for (let j=0;j<76;j++) {
        const offset=Math.floor(camera*(.16+i*.19)/8)+j
        const h=Math.floor((Math.sin(offset*.11)*40+Math.sin(offset*.23)*18)/8)*8
        const top=336+99*i-h
        rect(j*8,top,8,600-top,i?'#409dc2':'#77bfe3')
        rect(j*8,top,8,15,i?'#58b5c4':'#dbf5fe')
      }
    }
    c.save()
    c.translate(-Math.round(camera),0)
    for (const [left,top,w] of islands) {
      if (left+w<camera || left>camera+600) continue
      rect(left,top,w,77,'#773a46')
      rect(left+16,top+65,w-32,31,'#5c3550')
      rect(left+39,top+93,w-78,18,'#423051')
      for (let i=0; i<w-16; i+=19) {
        rect(left+i,top+24+i%4*10,14,14,'#ac5c43')
        rect(left+i,top+10,15,12+i%13,'#258451')
      }
      rect(left,top,w,19,'#39b44c')
      rect(left,top,w,8,'#c0fc50')
      rect(left+19,top-12,5,12,'#409531')
      rect(left+14,top-20,15,10,'#fff2b4')
      rect(left+19,top-18,5,5,'#ff9a35')
    }
    rect(finish,145,7,137,'#4b4566')
    rect(finish+7,151,58,35,'#eb336c')
    rect(finish+22,162,12,12,'#ffebac')
    dot(finish+3,142,9,'#fff29e')
    for (const coin of coins) {
      if (coin.x<camera-20 || coin.x>camera+620) continue
      const py=coin.y+4*Math.sin(time*4+coin.x)
      dot(coin.x,py,14,'#cd7924')
      dot(coin.x,py-2,12,'#ffdc3d')
      rect(coin.x-3,py-10,6,14,'#fff8b9')
    }
    for (const s of slimes) sprite(slime,palette,s.x,s.y-14,4)
    c.translate(Math.round(x),Math.round(y))
    c.scale(facing,1)
    if (invulnerable>0) c.globalAlpha=.65
    const bob=grounded && (keys.has('ArrowLeft') || keys.has('ArrowRight')) ? Math.round(Math.sin(time*23)*2) : 0
    sprite(fox,palette,-8,-24+bob,4)
    if (!grounded) rect(-20,-7,11,6,palette.k)
    c.restore()
    rect(13,13,135,39,'#162752cf',11)
    rect(449,13,138,39,'#162752cf',11)
    label('LIVES  '+lives,80,34,29)
    label(points+' PTS',518,34,29,'#ffec76')
    status('Foxbound · '+points+' points · '+(lives===1 ? '1 life' : lives+' lives'))
  }
  return {
    controls:{ ArrowLeft:'←', ArrowRight:'→', ' ':'Jump' },
    key(key) { if (key==='ArrowUp'||key===' ') jump() },
    tap:jump, update, draw
  }
}
