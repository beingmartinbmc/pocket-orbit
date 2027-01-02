const pads = [
  '...bbbbbb...', '..baaawwwb..', '.bwaaaaaaab.', '.baaaaaaaabb',
  'bwwwwwwwwwww', '..khhkhsssb.', '..kkkkksskb.', '..kssshssk..',
  '...kwwwwk...', '..kttwwttk..', '.ktatwwtatk.', '.ktawwwwatk.',
  '.ktatwwtatk.', '..katwwtak..', '...aaaaaa...', '...tttttt...'
]
const crowd=['#ce518c','#ffe185','#f6f8ff','#64c7f3','#684697']
const speeds=[1.65,1.52,1.72,1.34,1.55,1.28,1.57,1.32,1.42,1.19,1.62,1.16]
const zone=444
export default function six({c,rect,dot,sky,sprite,label,status,effect,end,read,write}) {
  const match=read?.('six-match',1) || 1
  const target=Math.min(48,24+2*(match-1))
  const history=[]
  let practice=false, runs=0, wickets=0, balls=0, clock=0, age=0, swing=0, stroke=''
  let pause=0, result='', earned=0, ballX=93, ballY=330, vx=0, vy=0
  const left=()=>Math.max(0,target-runs)
  function report() {
    status(practice?'Nets · '+runs+' runs off '+balls+' balls · '+wickets+' outs':
      'Match '+match+' · '+runs+'/'+wickets+' · Need '+left()+' off '+(12-balls))
  }
  report()

  function deliver() {
    age=swing=pause=0
    ballX=93
    ballY=330
    stroke=''
  }
  function resolve(points) {
    balls++
    earned=points
    history.push(points<0?'W':points)
    if (history.length>6) history.shift()
    pause=practice?.83:1.19
    if (points>=0) {
      runs+=points
      if (!practice && !left()) write?.('six-match',match+1)
      result=['BLOCK','SINGLE','2 RUNS','','FOUR!','','SIX!'][points]
      vx=-96-points*78
      vy=stroke==='drive'?-145:-100-points*84
      effect('bat')
      if (points>=4) effect('cheer')
    } else {
      wickets++
      result=stroke?'TOO EARLY!':'BOWLED!'
      ballX=540
      effect('hurt')
    }
    report()
  }
  function hit(type) {
    if (pause || swing>0) return
    stroke=type
    swing=.31
    effect('throw')
    const error=Math.abs(ballX-zone)
    // The aggressive stroke has a narrow sweet spot, a straight bat buys time.
    if (type==='block' && error<=84) resolve(error<25?1:0)
    else if (type==='drive' && error<=64) resolve(error<23?4:error<43?2:1)
    else if (error<=46) resolve(error<13?6:error<25?4:error<36?2:1)
  }
  function key(k) {
    if (k==='Enter') {
      if (!practice && !left()) return
      practice=!practice
      runs=wickets=balls=history.length=0
      deliver()
      report()
      effect('on')
    } else if (k===' ' || k==='ArrowUp') hit('loft')
    else if (k==='ArrowDown') hit('block')
    else if (k==='ArrowRight' || k==='ArrowLeft') hit('drive')
  }
  function update(dt) {
    clock+=dt
    swing=Math.max(0,swing-dt)
    if (pause>0) {
      pause=Math.max(0,pause-dt)
      if (earned>=0) {
        ballX+=vx*dt
        ballY+=vy*dt
        vy+=620*dt
        if (ballY>441) {ballY=441;vy*=-.44}
      }
      if (!pause) {
        if (!practice && (!left() || wickets===3 || balls===12)) {
          if (!left()) {
            effect('cheer')
            return end('Chase won! · '+runs+'/'+wickets,runs,'Next match')
          }
          return end((wickets===3?'All out':'Overs up')+' · '+runs+'/'+wickets,runs,'Retry match')
        }
        deliver()
      }
    } else {
      const delivery=(balls+(practice?0:(match-1)*5))%speeds.length
      const duration=speeds[delivery]-(practice?0:Math.min(.15,(match-1)*.018))
      const t=(age+=dt)/duration
      const bounce=.54+delivery%5*.045
      ballX=93+(zone-93)*t
      if (t<bounce) ballY=330+110*(t/bounce)**2
      else {
        if(t-dt/duration<bounce) effect('drop')
        const a=t-bounce
        ballY=440-(183+delivery%3*36)*a+236*a*a
      }
      if (ballX>zone+58) resolve(-1)
    }
  }
  function ground() {
    sky('#144585','#fd8291','#ffd08d')
    dot(415,105,40,'#ffca8a')
    for(let i=0;i<40;i++) {
      const x=i*15,y=134+(i*23)%51
      rect(x,y,15,210-y,'#504676')
      rect(x+4,y-7,3,10,'#504676')
      rect(x+3,y+4,4,8,'#ffbf79')
    }
    for(const x of [85,530]) {
      rect(x-5,98,10,125,'#2d2853')
      rect(x-49,82,98,41,'#262249')
      for(let i=0;i<24;i++) {
        const u=x-42+i%8*12, y=89+Math.floor(i/8)*11
        rect(u,y,8,8,'#ffffe3')
        dot(u+4,y+4,9,'#fffca528')
      }
    }
    rect(0,187,600,135,'#2c2750')
    rect(0,186,600,5,'#ffc65b')
    for(let j=0;j<6;j++) {
      for(let i=0;i<50;i++) {
        const u=i*12+j%2*5, y=196+j*16+Math.sin(i+j+clock*9)*(pause&&earned?5:2)
        rect(u,y+5,10,9,crowd[(i*3+j*2)%5])
        rect(u+2,y,6,6,(i+j)%3?'#ffce9f':'#b85b4a')
      }
    }
    rect(0,300,600,300,'#25895b')
    for(let i=0;i<7;i++) rect(0,310+41*i,600,21,'#34a961')
    rect(0,408,600,103,'#d0945e')
    rect(0,410,600,91,'#efbd7a')
    for(let i=0;i<35;i++) rect(i*17,414+((i*47)%82),11,3,'#d99062')
    rect(106,410,4,90,'white')
    rect(478,410,4,90,'white')
    rect(zone-64,411,122,88,'#53ddad42')
    rect(zone-46,411,92,88,'#23e9907d')
    rect(zone-12,411,24,88,'#bdfa8d9e')
    rect(zone-2,411,4,88,'#fffebd')
  }
  function cricketer(x,feet,batsman) {
    const color=batsman?'#29ceff':'#ff6349', dark=batsman?'#214ab0':'#b33054'
    c.save()
    c.translate(x,feet)
    if (!batsman) c.scale(-.86,.86)
    rect(-41,-5,83,10,'#562c485a',5)
    for(const dir of [-1,1]) {
      rect(dir*14-7,-48,17,47,dark)
      rect(dir*14-9,-33,17,30,'#fcf2da')
      rect(dir*14-5,-32,4,28,'#ddbda0')
      rect(dir*14-15,-7,22,8,'#191b41')
    }
    sprite(pads,{k:'#181e43',s:'#b65b3b',h:'#fdb66b',a:dark,b:dark,t:color,w:'#fff6e3'},0,-76,4)
    if(batsman) {
      c.translate(-18,-65)
      const progress=1-swing/.31
      const follow=stroke==='loft'?2.36:stroke==='drive'?1.54:.73
      const angle=swing?.52+follow*Math.sin(Math.PI*progress)-progress*.85:-.33
      c.rotate(angle)
      rect(-4,-7,8,34,'#a93838')
      rect(-10,20,20,68,'#763f33')
      rect(-8,21,16,63,'#fbe7b6')
      rect(-6,28,12,9,dark)
      rect(-7,-4,15,12,'#fff')
    } else {
      c.translate(-10,-69)
      c.rotate(age<.3?-.58-7*age:pause?-.3:-2.68)
      rect(-6,-40,13,45,'#c7714a',5)
      rect(-6,-31,13,9,'#fff')
    }
    c.restore()
  }
  function draw() {
    ground()
    const knocked=pause>0 && earned<0
    for(let i=0;i<3;i++) {
      const d=knocked?(1.19-pause)*i*18:0
      rect(541+i*9+d,367+d,5,90-d,'#5a3641')
      rect(541+i*9+d,367+d,3,90-d,'#fff7d6')
    }
    if(!knocked)rect(538,364,29,5,'#fff6d3')
    cricketer(pause?55:63+Math.min(1,age/.25)*10,444,false)
    cricketer(492,455,true)
    for(let i=3;i>=0;i--) dot(ballX-i*(pause&&earned>=0?-10:8),ballY,i?8-i:10,i?'#ed314c73':'#96132f')
    dot(ballX,ballY-2,8,'#fa2841')
    rect(ballX-6,ballY-5,12,3,'#fff8ca')
    rect(16,14,568,53,'#1d2049ed',10)
    label(runs+' / '+wickets,88,41,34,'#a7ff6b')
    label(practice?'NETS':'TARGET  '+target,296,42,28)
    label((practice?balls:12-balls)+' BALLS',496,42,28)
    for (let i=0;i<6;i++) {
      const n=history[i], x=200+i*40
      dot(x,93,18,'#201c42dd')
      if (n!==undefined) label(n,x,94,26,n==='W'?'#ff8296':n>=4?'#c7ff71':'white')
    }
    rect(24,526,552,58,'#172041ef',9)
    label(pause?stroke.toUpperCase()||'MISS':swing?'EARLY':'TIMING',108,557,27,'#ffe07d')
    rect(190,550,342,10,'#52607a')
    rect(422,544,101,22,'#178f85')
    rect(437,544,75,22,'#35c484')
    rect(464,544,21,22,'#d4ff63')
    if (!pause) rect(188+(ballX-93)*.81,538,5,33,'white')
    if(pause) {
      rect(151,195,298,73,'#171945ee',10)
      label(result,300,233,48,earned>=0?'#e0ff64':'#ff8174')
    }
  }
  return {draw,update,key,swipe:key,instantSwipe:true,tap:()=>hit('loft'),
    controls:{ArrowLeft:'Drive',' ':'Loft',ArrowDown:'Block',Enter:'Mode'}}
}
