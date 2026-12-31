const lap = 3600
const track = z => 300+91*Math.sin(z*Math.PI*4/lap)+42*Math.sin(z*Math.PI*10/lap)
const paint = ['#ff475c','#ffb82d','#aa6bff','#24d5ff']
const kart = [
  '.....aaaaaaa.....',
  '...kkawwwwwakk...',
  '.kkaaaaaaaabaakk.',
  '.kkakkggwwwkkakk.',
  '.kkakabbaaabkakk.',
  '..aakaawwwwakaab.',
  '...kaawwwwaabk...',
  '....kawwaaabk....',
  '..kkkbaaaabbkkk..',
  '.akkbkbbbbbkbbba.',
  'kkkkbaaakkkaakkkk',
  'kggkbaaawaaabkggk',
  'kbbkakbbbbbkakbbk',
  'kbbkakgsgsgkakbbk',
  'kbbkbkgsgsgkbkbbk',
  'kkkkbkkkkkkkbkkkk',
  '..wwwaaaaaaawww..',
  '..aaaaaaaaaaaaa..',
  '...kkk.....kkk...'
]
export default function karts({c,rect,dot,label,sprite,keys,status,end,effect,motor}) {
  const rivals=[1,2,3].map(i=>({id:i,z:i*82,pace:209+i*13}))
  let x=300,z=0,vx=0,speed=180,charge=1,boost=0,shield=0,place=4
  const offset = r => (r.id-2)*91+21*Math.sin(r.z/125+r.id)
  const report = () => status('Lap '+(z<lap?1:2)+' / 2 · Position '+place+' / 4')
  report()
  function turbo() {
    if (charge<1 || boost) return
    boost=1.45
    charge=0
    effect('power')
  }
  function update(dt) {
    const steer=Number(keys.has('ArrowRight'))-Number(keys.has('ArrowLeft'))
    vx+=(steer*275-vx)*Math.min(1,dt*13)
    x=Math.min(562,Math.max(38,x+vx*dt))
    const grass=Math.abs(x-track(z))>137
    const maximum=grass?108:boost>0?376:230
    speed+=(maximum-speed)*Math.min(1,dt*4)
    motor?.(speed/380)
    z=Math.min(lap*2,z+speed*dt)
    boost=Math.max(0,boost-dt)
    shield=Math.max(0,shield-dt)
    if (!boost) charge=Math.min(1,charge+dt*.245)
    const last=place
    for (const r of rivals) {
      r.z+=r.pace*dt
      const dx=x-track(r.z)-offset(r)
      if (!shield && Math.abs(z-r.z)<58 && Math.abs(dx)<57) {
        shield=.85
        if (boost) {
          r.z-=60
          effect('pass')
        } else {
          x+=dx<0?-32:32
          speed*=.62
          effect('stomp')
        }
      }
    }
    place=1+rivals.filter(r=>r.z>z).length
    if (place<last) effect('pass')
    report()
    if (z===lap*2) {
      const points=1000*(5-place)
      effect(place===1?'cheer':'hurt')
      end(['','Champion!','Second place','Third place','Fourth place'][place]+' · '+points+' pts',points)
    }
  }
  function tree(u,y) {
    dot(u+7,y+13,30,'#08625877')
    dot(u,y,29,'#0b6156')
    dot(u-5,y-8,25,'#169d4c')
    dot(u+11,y,15,'#0e874d')
    dot(u-9,y-17,14,'#6bcf42')
    rect(u-16,y-24,13,6,'#bded56')
  }
  function course() {
    rect(0,0,600,600,'#38bdbf')
    for(let y=0;y<600;y+=4) {
      const distance=z+466-y, u=track(distance)
      const stripe=Math.floor(distance/34)%2===0
      const coast=250+20*Math.sin(distance/62)
      rect(u-coast-9,y,coast*2+18,4,'#7cf3ce')
      rect(u-coast,y,coast*2,4,'#ffdc78')
      rect(u-coast+13,y,coast*2-26,4,stripe?'#66c441':'#70cc48')
      rect(u-166,y,332,4,'#223643')
      rect(u-162,y,324,4,stripe?'#fff5d8':'#f24b43')
      rect(u-148,y,296,4,'#445465')
      rect(u-139,y,278,4,'#596575')
      for(const side of [-1,1]) {
        rect(u+side*140-2,y,4,4,'#fff3c0')
        if (stripe) rect(u+side*47-2,y,4,4,'#bec2ac')
      }
      if (Math.abs(distance%lap-12)<12) {
        for(let j=-12;j<12;j++) rect(u+j*12,y,12,4,(Math.floor(distance/12)+j)%2?'#fff4d8':'#202638')
      }
    }
    for(let i=-1;i<8;i++) {
      const d=Math.floor((z+530)/94)*94-i*94, y=466+z-d, u=track(d)
      for (const side of [-1,1]) {
        const tx=u+side*197
        if (d%376!==0) tree(tx,y)
        else {
          rect(tx-23,y-26,46,52,'#223653')
          rect(tx-20,y-22,40,44,'#f4c841')
          const turn=track(d+144)>u?1:-1
          for(let j=-3;j<=3;j++) rect(tx+turn*(7-Math.abs(j)*5)-4,y+j*5,10,6,'#302645')
        }
        rect(tx+side*67,y,26,5,'#c0ffe1')
      }
    }
  }
  function driver(id,u,y,angle) {
    c.save()
    c.translate(u,y)
    c.rotate(angle)
    rect(-32,-27,70,73,'#18264180',14)
    if (!id && boost) for (const side of [-1,1]) {
      rect(side*17-7,31,14,35+Math.sin(z*.3)*9,'#ff6640')
      rect(side*17-4,31,8,23,'#ffff91')
    }
    sprite(kart,{a:paint[id],k:'#162038',w:'#fffbe0',b:'#402555',g:'#bab8d3',s:'#64627e'},0,0,4)
    c.restore()
  }
  function draw() {
    course()
    for(const r of rivals) {
      const y=466+z-r.z
      if (y>-60 && y<660) driver(r.id,track(r.z)+offset(r),y,Math.atan((track(r.z+32)-track(r.z-32))/64))
    }
    if (!shield || Math.floor(shield*15)%2) driver(0,x,466,vx/620)
    rect(14,14,572,54,'#11213ef0',10)
    label(['','1ST','2ND','3RD','4TH'][place],71,42,37,'#ffe275')
    label('LAP '+(z<lap?1:2)+' / 2',503,42,29)
    rect(143,36,240,10,'#425671')
    for(const r of rivals) dot(143+240*Math.min(1,r.z/(lap*2)),41,6,paint[r.id])
    dot(143+240*z/(lap*2),41,8,paint[0])
    rect(124,548,352,39,'#121935ee',9)
    label(boost?'TURBO!':charge===1?'READY':'BOOST',191,569,25,charge===1?'#fcf482':'#fff')
    for(let i=0;i<15;i++) rect(248+i*14,561,11,14,i<Math.floor((boost?boost/1.45:charge)*15)?'#3af4fd':'#546474')
  }
  return {update,draw,key:k=>{if(k===' ')turbo()},tap:turbo,controls:{ArrowLeft:'←',' ':'Boost',ArrowRight:'→'}}
}
