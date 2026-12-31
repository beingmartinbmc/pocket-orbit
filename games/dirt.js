const finish = 5400
const rocks = [330, 825, 1380, 2050, 2460, 3160, 3690, 4140, 4780, 5150]
const hill = x => 420+44*Math.sin(x/166)+25*Math.cos(x/88)
const slope = x => Math.atan2(hill(x+29)-hill(x-29),58)
const helmet = [
  '...kkkkkk...', '..kwwwwwwk..', '.kwttttttkkk', 'kwttakkkkkkk',
  'kwttkwwqqb..', 'kattkqqqbk..', '.kaakbbbkkk.', '..kkkattttk.', '....kkkkkk..'
]

export default function dirt({c, rect, dot, label, sky, sprite, keys, status, effect, motor, end}) {
  let x=0, speed=195, rival=0, time=0, height=0, vy=0, spin=0, angle=slope(0)
  let lives=3, bonus=0, hurt=0, note='', flash=0, index=0, airborne=false
  const points = () => Math.floor(x/3)+bonus
  const report = () => status(Math.floor(x/3)+' / 1,800 m · '+points()+' pts')
  report()
  function jump() {
    if (airborne || hurt>.65) return
    airborne=true
    vy=555
    spin=0
    effect('jump')
  }
  function crash() {
    if (hurt>0) return
    lives--
    speed=44
    hurt=1.3
    effect('crash')
    if (!lives) end('Wipeout · '+points()+' pts',points())
  }
  function update(dt) {
    time+=dt
    hurt=Math.max(0,hurt-dt)
    flash=Math.max(0,flash-dt)
    speed=Math.min(254,speed+dt*106)
    motor?.(speed/310 + (airborne ? .16 : 0))
    x=Math.min(finish,x+speed*dt)
    rival+=dt*(226+12*Math.sin(time*1.75))
    if (airborne) {
      // Gravity acts relative to the world, not the slope under the wheels.
      height+=vy*dt-680*dt*dt+hill(x)-hill(x-speed*dt)
      vy-=1360*dt
      const lean=Number(keys.has('ArrowRight'))-Number(keys.has('ArrowLeft'))
      spin+=lean*dt*8.3
      angle+=dt*(lean*8.3+.36)
      if (height<=0) {
        airborne=false
        height=0
        if (Math.cos(angle-slope(x))<.6) crash()
        else if (Math.abs(spin)>5.4) {
          bonus+=250
          note='FLIP  +250'
          flash=.7
          effect('power')
        } else effect('stomp')
      }
    }
    if (!airborne) angle=slope(x)
    if (x>=rocks[index]-20 && height<31) {
      index++
      crash()
    } else if (x>rocks[index]+25) {
      index++
      bonus+=80
      note='CLEAR  +80'
      flash=.55
      effect('coin')
    }
    report()
    if (x===finish && lives) {
      const won=rival<finish
      effect(won?'cheer':'hurt')
      end((won?'Victory!':'Second place')+' · '+points()+' pts',points())
    }
  }
  function landscape(scroll) {
    sky('#493c9f','#ff7b73','#ffce72','#ffd688')
    dot(392,175,95,'#ffc16c60')
    dot(392,175,76,'#ffed97')
    for (let i=0;i<12;i++) {
      const left=(i*177+1600-scroll*.06)%785-145, y=112+(i*59)%85
      rect(left,y,112,4,'#ffbf8c')
      rect(left+31,y-4,57,4,'#ffcf90')
    }
    for (let i=0;i<600;i+=5) {
      const z=i+scroll*.15
      const ridge=240+47*Math.sin(z/86)+25*Math.sin(z/42)+5*Math.sin(z/4)
      rect(i,ridge,5,360-ridge,'#a85276')
      rect(i,ridge,5,4,'#e9847a')
      const pine=291+30*Math.sin((i+scroll*.36)/70)
      rect(i,pine,5,600-pine,'#573d68')
    }
    for (let j=-1;j<19;j++) {
      const n=j+Math.floor(scroll*.57/35)
      const u=j*35-scroll*.57%35, y=320+23*Math.sin(n*2)
      rect(u-3,y-60,6,140,'#272545')
      for (let i=0;i<12;i++) rect(u-i*2,y-82+i*7,4+i*4,9,'#2f2c50')
    }
    for (let i=0;i<600;i+=4) {
      const y=Math.round(hill(i+scroll))
      rect(i,y-15,4,615-y,'#49223d')
      rect(i,y-15,4,38,'#9f403b')
      rect(i,y-15,4,15,'#d85b36')
      rect(i,y,4,6,'#ffbb5d')
      rect(i,y+6,4,9,'#ef762e')
    }
    for (let i=0;i<45;i++) {
      const z=Math.ceil(scroll/14)*14+i*14
      rect(z-scroll,hill(z)+30+35*(1+Math.sin(z)),8,4,'#78313b')
    }
    const flag=finish-scroll
    if (flag<610) {
      rect(flag,hill(finish)-144,5,145,'#191839')
      for (let i=0;i<18;i++) rect(flag+5+i%6*10,hill(finish)-144+Math.floor(i/6)*10,10,10,i%2===Math.floor(i/6)%2?'#fff':'#25213e')
    }
    for (const z of rocks.slice(index)) {
      if (z-scroll>625) break
      const u=z-scroll,y=hill(z)
      rect(u-22,y-20,44,21,'#261933')
      rect(u-14,y-30,28,25,'#583750')
      rect(u-12,y-29,24,5,'#dca98e')
      for (let i=0;i<3;i++) rect(u-17+i*12,y-16,7,11,'#ffcf50')
      for (let i=-2;i<=2;i++) rect(u-3+i*6,y-58+Math.abs(i)*5,6,8,'#ffe050')
    }
  }
  function rider(u,y,pitch,tint,z) {
    c.save()
    c.translate(u,y)
    c.rotate(pitch)
    const black='#18132c'
    for (const side of [-1,1]) {
      const wx=side*31
      dot(wx,-16,19,black)
      dot(wx,-16,13,'#ada6bd')
      dot(wx,-16,10,'#382c53')
      for (let i=0;i<4;i++) {
        const a=z/16+i*Math.PI/2
        rect(wx+8*Math.cos(a)-2,-18+8*Math.sin(a),4,4,'#ede0dc')
      }
      dot(wx,-16,4,tint)
      for (let i=0;i<7;i++) rect(wx-side*i*2,-17-i*4,5,7,'#d8cbea')
    }
    rect(-28,-43,53,16,black)
    rect(-40,-47,26,8,tint)
    rect(-22,-40,42,10,tint)
    rect(-9,-32,20,13,'#463054')
    rect(14,-46,25,7,tint)
    rect(25,-42,8,5,'#fff4bc')
    rect(-16,-58,17,17,black)
    rect(-12,-67,17,19,tint)
    rect(-5,-62,16,6,'#f7f5dd')
    rect(6,-57,16,7,'#fe9954')
    rect(18,-55,7,9,black)
    rect(-13,-50,22,9,'#342960')
    rect(1,-47,9,18,black)
    rect(2,-35,15,7,'#fff6d8')
    sprite(helmet,{k:black,w:'#fff3eb',t:tint,a:'#4d4480',q:'#57f1ff',b:'#084986'},6,-76,3)
    c.restore()
  }
  function draw() {
    const scroll=x-152, y=hill(x)
    landscape(scroll)
    const distance=Math.min(...rocks.map(z=>Math.abs(z-rival)))
    if (Math.abs(rival-x)<500) rider(rival-scroll,hill(rival)-20-Math.max(0,90-distance*distance/120),slope(rival),'#ff5067',rival)
    rect(109,y-2,86,5,'#38143890')
    if (!airborne) for (let i=0;i<10;i++) {
      const age=(time*2.3+i/10)%1
      rect(101-age*98,y-age*(13+i*5),9+age*10,6+4*age,'#ffb46196')
    }
    if (!hurt || Math.floor(time*12)%2) rider(152,y-height,angle,'#27f0d1',x)
    rect(17,15,566,51,'#1a1333e6',9)
    label(x>=rival?'1ST':'2ND',68,42,36,'#39ffd7')
    rect(121,37,321,7,'#6e527e')
    for(const [z,color,dy] of [[rival,'#ff5067',-4],[x,'#27f0d1',4]]) dot(121+321*Math.min(z/finish,1),40+dy,7,color)
    for(let i=0;i<3;i++) dot(489+i*31,40,10,i<lives?'#ff5067':'#655379')
    if (flash>0) label(note,300,112,32,'#fff9aa')
    rect(151,543,298,39,'#21142fbf',8)
    label(Math.floor(x/3)+' M    '+points()+' PTS',300,564,28)
  }
  return {update,draw,tap:jump,key:k=>{if (k===' '||k==='ArrowUp') jump()}, controls:{ArrowLeft:'Lean ←',' ':'Jump',ArrowRight:'Lean →'}}
}
