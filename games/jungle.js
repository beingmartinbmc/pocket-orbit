const runner=[
  '.....iiiiiii....',
  '....ihhhhhhhi...',
  '...ihgggggggi...',
  '...irrrrrrrri...',
  '..ihhhhhhhhhhhhi',
  '...ibbbssssbii..',
  '...ibbswsssis...',
  '...ibbswssssi...',
  '.iiiiibbbbbbii..',
  'irrrirrrrrrrri..',
  'igggibgghhgbi...',
  'igggiigghhgbi...',
  '.iiiibbgggibi...',
  '....ibbbbbbi....'
]
const drone=[
  'i...........i',
  'ri..iiiiii.ir',
  'yiiiwwwwwiiiy',
  '.irrbrrrbrri.',
  '..ibiyyyibi..',
  '..iiiwwwiii..',
  '...ibbbbbi...',
  '....ii.ii....'
]
const ink='#102337'
const palette={i:ink,h:'#fff083',g:'#c78a33',r:'#ff4646',b:'#593143',s:'#ffb678',w:'#fbffec',y:'#ffcb3e'}
const finish=4800, ground=474
const fences=[680,1110,1520,1840,2350,2670,3050,3500,3810,4210,4560]

export default function jungle({c,keys,rect,dot,sky,label,sprite,effect,status,score,end}) {
  let x=80,y=ground,vy=0,dir=1,t=0,camera=0,lives=5,hurt=0,reload=0,points=0,stride=0
  let bots=Array.from({length:16},(_,i)=>({x:415+272*i,y:315,wait:1+i%3*.26,hp:i<6?2:3}))
  let shots=[],sparks=[]
  function report(){status('Relay · '+Math.ceil((finish-x)/10)+' m · '+lives+' lives · '+points+' pts')}
  report()
  function shoot(){
    if (reload>0) return
    const target=bots.filter(b=>dir*(b.x-x)>0 && Math.abs(b.x-x)<460).sort((a,b)=>dir*(a.x-b.x))[0]
    const angle=target?Math.atan2(target.y-y+32,target.x-x):dir===1?0:Math.PI
    shots.push({x,y:y-32,vx:Math.cos(angle)*740,vy:Math.sin(angle)*740})
    reload=.19
    effect('gun')
  }
  function hit(){
    if (hurt>0) return
    hurt=1.35
    lives--
    effect('hurt')
  }
  function update(dt){
    t+=dt
    hurt-=dt; reload-=dt
    const move=Number(keys.has('ArrowRight'))-Number(keys.has('ArrowLeft'))
    if (move) {
      dir=move
      stride+=dt*18
      x=Math.max(34,Math.min(finish,x+move*193*dt))
    }
    camera=Math.max(0,Math.min(finish-445,x-182))
    vy+=dt*1440
    y=Math.min(ground,y+vy*dt)
    if (y===ground) vy=0
    if (keys.has(' ')) shoot()
    if (y>ground-55 && fences.some(f=>Math.abs(f-x)<30)) hit()
    for(const bot of bots){
      bot.y=335+Math.sin(t*2.6+bot.x)*51
      if(bot.x<camera || bot.x>camera+600) continue
      if (Math.abs(bot.x-x)<40 && Math.abs(bot.y-y+33)<45) hit()
      bot.wait-=dt
      if(bot.wait<=0){
        bot.wait=1.75
        const angle=Math.atan2(y-32-bot.y,x-bot.x)
        shots.push({hostile:true,x:bot.x,y:bot.y,vx:Math.cos(angle)*178,vy:Math.sin(angle)*178})
        effect('laser')
      }
    }
    shots=shots.filter(s=>{
      s.x+=s.vx*dt; s.y+=s.vy*dt
      if(s.x<camera-15 || s.x>camera+615 || s.y<0 || s.y>ground) return false
      if(s.hostile){
        if(Math.abs(s.x-x)>22 || Math.abs(s.y-y+34)>35) return true
        hit()
      } else {
        const bot=bots.find(b=>b.hp && Math.abs(b.x-s.x)<32 && Math.abs(b.y-s.y)<25)
        if(!bot) return true
        if(--bot.hp===0){
          points+=150
          score(points)
          effect('explosion')
          sparks.push({x:bot.x,y:bot.y,t})
        }
      }
      return false
    })
    sparks=sparks.filter(s=>t-s.t<.48)
    bots=bots.filter(b=>b.hp>0)
    report()
    if(lives<=0) end('Mission failed · '+points,points)
    else if(x>=finish){
      points+=500+lives*150
      report()
      effect('cheer')
      end('Relay online · '+points,points)
    }
  }
  function draw(){
    sky('#57e9ff','#baffae','#f8d368')
    dot(423,178,68,'#fff49c')
    for(let layer=1;layer<=3;layer++){
      const color=['','#81cc7d','#309f76','#176660'][layer]
      for(let i=-2;i<=7;i++){
        const px=i*129-(camera*layer*.17)%129,py=279+Math.sin(i*8+layer)*45+layer*32
        if(layer===3) {
          rect(px,0,31,ground,'#175856')
          rect(px+19,0,9,ground,'#267163')
          rect(px+51,0,4,py-132,color)
          for(let j=0;j<5;j++)rect(px+46+(j%2)*10,py-140-j*33,11,18,'#369a5a')
          dot(px,42,87,color)
          dot(px+31,68,43,color)
        }
        rect(px,py,140,ground-py,color)
        for(let j=0;j<3;j++)dot(px+j*52,py,57-j*7,color)
      }
    }
    c.save()
    c.translate(-Math.round(camera),0)
    rect(camera,ground,602,128,'#2c2631')
    for(let i=Math.floor(camera/52);i<camera/52+12;i++){
      const left=i*52
      rect(left,ground+14,49,31+i%3*8,'#763e35')
      rect(left,ground+14,38,24,'#ad5b36')
      rect(left,ground,52,18,'#64b43f')
      rect(left,ground,52,6,'#b7ef57')
      for(let j=0;j<3;j++) rect(left+17*j,ground+77+(i+j)%4*11,12,7,'#484138')
    }
    rect(finish,242,11,232,ink)
    rect(finish,249,119,52,'#09a7a1')
    label('RELAY',finish+62,275,35)
    dot(finish+5,235,13,'#fff26b')
    for(const f of fences){
      rect(f-21,ground-48,42,48,ink)
      for(let j=0;j<3;j++)rect(f-16,ground-41+j*15,32,7,'#ff7630')
      rect(f-19,ground-54,38,8,t%1<.5?'#ff3434':'#fff5bd')
    }
    for(const b of bots) {
      if(b.x<camera-42 || b.x>camera+642) continue
      sprite(drone,palette,b.x,b.y,5)
      for(let i of [-1,1]) rect(b.x+i*23-13,b.y-24,25,4,'#ddffeb')
      if(b.wait<.45) dot(b.x,b.y+14,9,'#ff3a4f')
    }
    c.save()
    c.translate(Math.round(x),Math.round(y))
    c.scale(dir,1)
    if(hurt>0 && Math.floor(t*12)%2) c.globalAlpha=.48
    const step=y<ground?8:Math.sin(stride)*9
    for(const side of [-1,1]){
      rect(-6+side*(9+step),-18,13,16,ink)
      rect(-6+side*(9+step),-7,19,7,ink)
    }
    sprite(runner,palette,0,-42,4)
    rect(0,-39,42,12,ink)
    rect(10,-36,25,4,'#60caca')
    rect(-5,-36,14,12,'#ffb678')
    if(reload>.14)dot(44,-33,9,'#ffec6a')
    c.restore()
    for(const s of shots){
      dot(s.x,s.y,s.hostile?10:7,s.hostile?'#fc3158':'#ffc435')
      dot(s.x,s.y,4,'#fff')
    }
    for(const s of sparks){
      const r=120*(t-s.t)
      for(let i=0;i<10;i++) rect(s.x+r*Math.sin(i*2.4),s.y+r*Math.cos(i*2.4),12,12,i%2?'#fff3ad':'#ff7537')
      label('+150',s.x,s.y-r,31,'#fff4b0')
    }
    c.restore()
    rect(0,0,600,58,ink)
    for(let i=0;i<5;i++)rect(16+i*29,15,24,25,i<lives?'#fa644b':'#475364')
    label(Math.ceil((finish-x)/10)+' m',300,29,36,'#f8f7bd')
    label(points+' PTS',493,29,32)
    rect(0,54,600*x/finish,6,'#46ffc8')
  }
  return {update,draw,tap:shoot,key(k){
    if(k===' ') shoot()
    if(k==='ArrowUp' && y===ground) {vy=-619; effect('jump')}
  },controls:{ArrowLeft:'←',ArrowRight:'→',ArrowUp:'Jump',' ':'Fire'}}
}
