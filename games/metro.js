const ink='#141933',cream='#fff6d5',gold='#ffca35'
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v))
const scale=d=>18/(18+d)
const base=s=>185+300*s
const lanes=[-1,0,1]

export default function metro({c,rect,dot,sky,label,status,score,effect,end}) {
  let z=0, lane=0, x=0, leap=0, roll=0, clock=0, magnet=0, shield=false, flash=0
  let coins=0, chain=0, bonus=0, last=-1, lastBonus=0, route=1, next=136
  const items=[], sparks=[]
  const points=()=>Math.floor(z)+bonus
  const combo=()=>Math.min(5,1+Math.floor(chain/8))
  function report() {
    last=Math.floor(z)
    const n=points()
    status(last+' m · '+coins+' coins · '+n+' pts')
    if (last%25===0 || lastBonus!==bonus) score(n)
    lastBonus=bonus
  }
  const add=(kind,lane,at)=>items.push({kind,lane,at})
  // The first stretch introduces each action before combining them.
  add('train',-1,17)
  add('jump',0,46)
  add('roll',0,76)
  add('train',0,106)
  for(let d=6;d<=81;d+=5) add('coin',0,d)
  for(let d=91;d<=111;d+=5) add(d===91?'shield':'coin',1,d)
  report()

  function extend() {
    // Leave at least 19 m after the end of a train. The marked route never
    // shifts by more than one lane and never asks for two simultaneous moves.
    const turn=Math.random()
    route=clamp(route+(turn<.38?-1:turn>.62?1:0),-1,1)
    const pattern=Math.random(), action=pattern<.38?'jump':pattern<.69?'roll':null
    const row=(next-136)/30
    for(const l of lanes) {
      if(l===route) {
        if (action) add(action,l,next)
      } else if(Math.random()<.48) add('train',l,next)
      else if(!action || Math.random()<.42) add(Math.random()<.5?'jump':'roll',l,next)
    }
    for(let d=-15;d<=5;d+=5) {
      const kind=d===-5 && row%5===0 ? (row%10===0?'magnet':'shield') : 'coin'
      add(kind,route,next+d)
    }
    next+=30
  }
  function key(k) {
    if(k==='ArrowLeft' || k==='ArrowRight') {
      const to=clamp(lane+(k==='ArrowLeft'?-1:1),-1,1)
      if (lane!==to) effect('pass')
      lane=to
    } else if(k==='ArrowDown') {
      leap=0
      roll=.77
      effect('slide')
    } else if((k==='ArrowUp' || k===' ') && leap<.08) {
      leap=.88
      roll=0
      effect('jump')
    }
  }
  const lift=()=>146*4*(leap/.88)*(1-leap/.88)
  function update(dt) {
    clock+=dt
    z+=dt*Math.min(29,15+z*.008)
    x+=clamp(lane-x,-dt*7.5,dt*7.5)
    leap=Math.max(0,leap-dt)
    roll=Math.max(0,roll-dt)
    flash=Math.max(0,flash-dt)
    magnet=Math.max(0,magnet-dt)
    if(next-z<125) extend()
    for(const p of sparks) p.age+=dt
    while(sparks[0]?.age>.29) sparks.shift()
    for (const item of items) {
      const d=item.at-z, gap=Math.abs(item.lane-x)
      if(item.taken) continue
      if(item.kind==='train' && d<4 && !item.sounded) {
        effect('rail')
        item.sounded=true
      }
      if(item.kind==='coin' || item.kind==='shield' || item.kind==='magnet') {
        if (d>(magnet && item.kind==='coin'?6:1)) continue
        if(gap<.55 || (magnet && item.kind==='coin')) {
          item.taken=true
          if(item.kind==='coin') {
            coins++
            chain++
            bonus+=10*combo()
            sparks.push({age:0,x:300+x*160,y:403-lift()})
            effect('coin')
          } else {
            effect('power')
            if(item.kind==='magnet') magnet=8
            else shield=true
          }
        } else if(d< -1) {
          item.taken=true
          if(item.kind==='coin') chain=0
        }
        continue
      }
      if(d>0 || (item.kind!=='train' && item.passed) || d< -11) continue
      item.passed=true
      if(gap>=.46 || (item.kind==='jump' && lift()>35) || (item.kind==='roll' && roll)) continue
      chain=0
      if(shield) {
        shield=false
        item.taken=true
        flash=.4
        effect('hurt')
      } else {
        report()
        effect('crash')
        return end(Math.floor(z)+' m · '+points()+' pts',points())
      }
    }
    if(Math.floor(z)!==last || lastBonus!==bonus) report()
    for(let i=items.length-1;i>=0;i--) if(items[i].taken || items[i].at<z-11) items.splice(i,1)
  }

  function poly(color,...xy) {
    c.fillStyle=color
    c.beginPath()
    c.moveTo(xy[0],xy[1])
    for(let i=2;i<xy.length;i+=2) c.lineTo(xy[i],xy[i+1])
    c.closePath()
    c.fill()
  }
  function backdrop() {
    sky('#5144a2','#ff847f','#ffda91','#237797','#40314f','#1e1c3b')
    dot(300,133,85,'#ffbd764a')
    dot(300,133,69,'#ffe88e')
    for(let i=0;i<4;i++) rect(233,147+i*9,134,i+2,'#ff9576')
    for(let i=0;i<12;i++) {
      const a=((i*153+800-clock*4%800)%800)-125,b=65+(i*29)%74
      rect(a,b,106,4,'#ffce9370')
      rect(a+19,b-5,58,5,'#ffce9370')
    }
    // Two parallax layers of rooftop tanks, antennas and lit windows.
    for(let layer=0;layer<2;layer++) {
      for(let i=0;i<24;i++) {
        const offset=(i*61)%337
        const x=300+(i%2?1:-1)*(39+((offset+z*(.04+layer*.13))%337))
        const w=layer?36:27, h=30+(i*73+layer*67)%108
        const y=220+layer*24-h*Math.min(1,Math.abs(x-300)/154)
        const color=layer?'#493f78':'#975388'
        rect(x-w/2,y,w,274-y,color)
        rect(x-w/3,y-8,w/2,8,color)
        rect(x-3,y-22,3,19,color)
        rect(x-3,y-22,3,4,'#ffb66b')
        rect(x+(x<300?w/2-4:-w/2),y,4,272-y,layer?'#f07c75':'#ffab7e')
        for(let j=0;j<8;j++) {
          const wx=x-w/2+6+j%2*(w/2-3)
          rect(wx,y+6+Math.floor(j/2)*12,7,5,(i+j)%3?'#ffce89':'#d57fa4')
        }
      }
    }
    // Reflections below the viaduct follow the passing skyline.
    const water=c.createLinearGradient(0,228,0,456)
    water.addColorStop(0,'#f58792')
    water.addColorStop(.21,'#885288')
    water.addColorStop(1,'#27376e')
    rect(0,228,600,360,water)
    for (let i=0;i<96;i++) {
      const x=(i*173+Math.sin(i+clock*3)*6)%600, d=i*97%183
      rect(x,228+d,9+d*.17,2+d*.013,i%3?'#fdac9554':'#4a39759d')
    }
    for (const side of [-1,1]) {
      for (let i=0;i<5;i++) {
        const s=scale(76-i*18-z%18),x=300+side*384*s
        if (s<=0 || s>1) continue
        const y=228+180*s
        rect(x-44*s,y-54*s,88*s,60*s,'#262648')
        rect(x-31*s,y-71*s,56*s,17*s,'#1a2445')
        for(let j=0;j<5;j++) rect(x+(-37+15*j)*s,y-43*s,9*s,9*s,'#ffbd5d')
      }
    }
  }
  function track() {
    function band(center,width,color) {
      const l=center-width/2,r=l+width
      poly(color,300,185,300+1.4*l,605,300+1.4*r,605)
    }
    band(0,535,'#644661')
    band(0,493,'#383651')
    for(let d=125-z%2.5;d> -5.2;d-=2.5) {
      const s=scale(d),y=base(s)
      rect(300-239*s,y,478*s,11*s,'#201e39')
      rect(300-239*s,y,478*s,5*s,'#786079')
    }
    for(const l of lanes) for(const sign of [-1,1]) {
      const rail=l*160+sign*41
      band(rail,16,'#1d1e36')
      band(rail,9,'#ada5c2')
      band(rail-2,4,'#ffe6be')
    }
    for (const sign of [-1,1]) {
      band(sign*249,13,'#f3a74b')
      band(sign*263,16,'#21233d')
      band(sign*276,12,'#76a5b6')
      poly('#1c2544',300,185,300+sign*358,605,300+sign*358,488)
      for(let d=120-z%8;d> -4;d-=8) {
        const s=scale(d),x=300+sign*264*s,y=base(s)
        rect(x-7*s,y-91*s,14*s,92*s,'#313552')
        rect(x-6*s,y-91*s,8*s,81*s,'#819aba')
        rect(x-8*s,y-94*s,16*s,12*s,'#ffbd5a')
      }
      poly('#74d8cb',300,185,300+sign*358,488,300+sign*358,497)
    }
    for(let d=126-z%42;d> -5;d-=42) {
      const s=scale(d),y=base(s)
      for(const sign of [-1,1]) {
        const a=300+sign*257*s
        rect(a-9*s,y-308*s,18*s,306*s,ink)
        rect(a-5*s,y-309*s,6*s,300*s,'#5383a3')
        rect(a-11*s,y-210*s,22*s,42*s,ink,5*s)
        dot(a,y-196*s,7*s,'#ff6547')
        dot(a,y-179*s,6*s,'#517383')
        rect(a-68*s*(sign===1?1:0),y-308*s,68*s,10*s,ink)
        rect(a-(sign===1?68:-25)*s,y-298*s,43*s,8*s,'#fff5a5')
      }
    }
  }

  function train(lane,d) {
    // Project the entire carriage: its tail is still solid as the cab passes.
    const near=scale(d),far=scale(d+11)
    if(lane) {
      const side=lane*90
      function panel(a,b,top,bottom,color) {
        poly(color,300+side*a,base(a)-top*a,300+side*b,base(b)-top*b,
          300+side*b,base(b)-bottom*b,300+side*a,base(a)-bottom*a)
      }
      panel(near,far,204,13,'#9593b5')
      panel(near,far,78,30,'#067484')
      panel(near,far,195,187,'#fde5d5')
      for(let i=0;i<4;i++) panel(scale(d+i*2.7+.3),scale(d+i*2.7+2.6),168,106,'#232349')
    }
    c.save()
    c.translate(300+lane*160*near,base(near))
    c.scale(near,near)
    rect(-63,-56,126,56,ink,8)
    rect(-72,-210,144,196,ink,18)
    rect(-67,-205,134,182,'#d7daed',16)
    rect(-62,-203,124,9,'#fffbe9',6)
    rect(-62,-188,124,98,'#232349',12)
    rect(-33,-182,66,18,ink)
    rect(-22,-177,44,7,'#f9af40')
    for(const s of [-1,1]) {
      const a=s*28
      rect(a-26,-157,52,58,'#345585',5)
      poly('#6994bb',a-24,-153,a+18,-153,a-20,-103,a-24,-103)
      rect(a-29,-64,58,50,'#098397')
    }
    rect(-67,-82,134,48,'#09bdbe')
    rect(-67,-43,134,16,'#08718a')
    for(const s of [-1,1]) {
      dot(s*46,-59,14,ink)
      dot(s*46,-59,10,'#ffe07e')
      dot(s*46,-59,6,'#fff')
      dot(s*46,-59,23,'#ffdd662e')
    }
    for(let i=0;i<3;i++) rect(-21,-68+i*8,42,4,'#18425a')
    rect(-37,-32,74,21,ink,4)
    rect(-19,-26,38,12,'#676081')
    c.restore()
  }

  function prize(kind) {
    if(kind==='coin') {
      dot(0,0,30,'#ffbe295c')
      c.scale(.64+.36*Math.cos(clock*7),1)
      dot(0,0,23,'#a9631c')
      dot(0,-2,22,'#fff6a2')
      dot(0,-2,19,gold)
      dot(0,-2,14,'#eb8d22')
      poly('#fff398',0,-15,9,-2,0,11,-9,-2)
    } else {
      dot(0,0,34,'#aae9ff55')
      dot(0,0,28,ink)
      if(kind==='shield') {
        poly('#69fbff',-19,-15,0,-21,19,-15,16,8,0,22,-16,8)
        poly('#3694eb',0,-14,13,-9,10,5,0,15)
      } else {
        c.strokeStyle='#ff4866'
        c.lineWidth=12
        c.beginPath()
        c.arc(0,1,13,0,Math.PI)
        c.stroke()
        for(const s of [-1,1]) {
          rect(s*13-6,-14,12,16,'#ff4866')
          rect(s*13-6,-16,12,7,cream)
        }
      }
    }
  }
  function barrier(low) {
    const y=low?-65:-162
    for(const x of [-65,52]) {
      rect(x,y+15,13,-y-15,ink)
      rect(x+4,y+15,5,-y-15,'#b1a7b3')
      rect(x-6,-10,25,10,ink)
    }
    rect(-75,y,150,61,ink,6)
    rect(-71,y+4,142,53,low?'#ff6a31':'#b34094',5)
    for(const dir of [-1,1]) {
      dot(dir*57,y,8,ink)
      dot(dir*57,y,5,gold)
      for(const dx of [24,47]) {
        const a=dir*dx
        poly(cream,a,y+10,a+dir*15,y+10,a+dir*2,y+51,a-dir*13,y+51)
      }
    }
    c.translate(0,y+31)
    c.scale(1,low?1:-1)
    dot(0,0,26,ink)
    poly('#fffacd',-17,-1,0,-18,17,-1,10,6,5,1,5,17,-5,17,-5,1,-10,6)
  }

  function courier() {
    const a=300+x*160, y=485-lift()
    c.save()
    c.translate(a,486)
    c.scale(1,.26)
    dot(0,0,46,'#0b1028a8')
    c.restore()
    c.save()
    c.translate(a,y)
    const stride=Math.sin(z*.99)
    if(shield) {
      dot(0,-70,86,'#27fffc28')
      c.strokeStyle='#97fff4'
      c.lineWidth=4
      c.beginPath()
      c.arc(0,-70,86,0,2*Math.PI)
      c.stroke()
    }
    if(roll) {
      c.translate(0,-35)
      c.rotate((1-roll/.77)*Math.PI*2)
      c.scale(.89,.46)
      c.translate(0,70)
    } else c.rotate((lane-x)*.12)
    // The trailing foot tucks toward the pack while the opposite arm swings.
    for(const sign of [-1,1]) {
      const step=leap?sign*.62:sign*stride
      const foot=leap?-16-step*14:-14+step*9
      const hip=sign*13
      rect(hip-10,-57,21,62+foot,ink,7)
      rect(hip-6,-53,10,48+foot,'#484286')
      rect(hip-12,foot-12,25,19,ink,6)
      rect(hip-9,foot-9,19,11,'#fb6237',3)
      rect(hip-9,foot-1,19,6,cream)
      const elbow=leap?-78+sign*11:-55-step*15
      c.save()
      c.translate(22*sign,-90)
      c.rotate(sign*(leap?1.05:.29))
      rect(-10,-5,20,elbow+94,ink,8)
      rect(-7,-4,14,elbow+88,'#16a4ab',6)
      dot(0,elbow+90,10,ink)
      dot(0,elbow+90,6,'#ffc27b')
      c.restore()
    }
    c.translate(0,-Math.abs(stride)*5)
    rect(-29,-105,58,61,ink,13)
    rect(-25,-99,50,51,'#0ad5be',9)
    rect(-23,-58,46,10,'#076982')
    // Wind-blown scarf.
    for(let i=0;i<15;i++) {
      const b=-98+Math.sin(clock*13-i*.31)*5+i*.96
      rect(-14-i*4,b,5,12,'#bb254e')
      rect(-14-i*4,b,5,7,'#ff5243')
    }
    rect(-29,-110,58,19,'#ef3642',7)
    rect(-26,-101,46,5,'#ff8961')
    rect(-31,-141,62,37,ink,12)
    rect(-23,-127,46,19,'#553244',6)
    rect(-35,-149,70,30,ink,13)
    rect(-31,-146,62,24,'#ff742d',12)
    rect(-12,-145,24,18,gold,6)
    rect(-36,-130,72,10,'#dd482b',5)
    rect(-13,-129,26,9,ink,4)
    rect(-8,-127,16,4,'#ffd06c')
    for(const sign of [-1,1]) {
      rect(sign*28-6,-123,12,17,ink,5)
      rect(sign*28-4,-120,8,11,'#54ece1',4)
    }
    c.translate(0,Math.cos(z*2)*3)
    rect(-22,-95,44,44,ink,9)
    rect(-18,-91,36,36,'#f9902f',6)
    rect(-14,-89,28,5,'#ffe486')
    rect(-15,-73,30,14,'#c44b34',5)
    poly(cream,0,-84,8,-84,3,-77,10,-77,-5,-60,-1,-72,-9,-72)
    c.restore()
  }

  function draw() {
    backdrop()
    track()
    for(const item of [...items].sort((a,b)=>b.at-a.at)) {
      const {kind,lane}=item,d=item.at-z
      if(d>120 || item.taken) continue
      if(kind==='train') { train(lane,d); continue }
      const s=scale(d)
      c.save()
      const pull=magnet && kind==='coin'?clamp((22-d)/16,0,1):0
      c.translate(300+(lane+(x-lane)*pull)*160*s,base(s)-lift()*pull)
      c.scale(s,s)
      if(kind==='jump' || kind==='roll') barrier(kind==='jump')
      else {
        c.translate(0,-76+5*Math.sin(clock*6+d))
        prize(kind)
      }
      c.restore()
    }
    courier()
    for(const p of sparks) {
      for(let i=0;i<8;i++) {
        const a=i*Math.PI/4+.17,r=18+p.age*185
        rect(p.x+Math.cos(a)*r,p.y+Math.sin(a)*r-70*p.age,9-p.age*26,9-p.age*26,i%2?gold:cream)
      }
    }
    if(flash) rect(0,0,600,600,'#9cffff44')
    rect(13,12,574,51,'#121632e9',13)
    label(Math.floor(z)+' m',99,39,31,cream)
    label(points()+' PTS',293,39,35)
    dot(436,37,13,gold)
    dot(436,37,8,'#ef8b20')
    label(coins,478,39,30,cream)
    label('×'+combo(),551,39,31,gold)
    if(magnet || shield) {
      const text=[shield?'SHIELD':'',magnet?'MAGNET '+Math.ceil(magnet)+'s':''].filter(Boolean).join('  ·  ')
      rect(165,72,270,36,'#131836da',9)
      label(text,300,91,25,'#89fff5')
    }
    let tip=''
    if(z<19) tip='FOLLOW THE GOLD'
    if(z>=35 && z<46) tip='SWIPE UP TO JUMP'
    if(z>=65 && z<76) tip='SWIPE DOWN TO ROLL'
    if(z>=79 && z<106) tip='SWIPE TO CHANGE LANE'
    if(tip) {
      rect(145,532,310,42,'#10152eda',10)
      label(tip,300,554,28,'#fff5b5')
    }
  }
  return {draw,update,key,swipe:key,instantSwipe:true,tap:()=>key('ArrowUp'),
    controls:{ArrowLeft:'←',ArrowUp:'Jump',ArrowDown:'Roll',ArrowRight:'→'}}
}
