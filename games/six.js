const pads = [
  '...bbbbbb...', '..baaawwwb..', '.bwaaaaaaab.', '.baaaaaaaabb',
  'bwwwwwwwwwww', '..khhkhsssb.', '..kkkkksskb.', '..kssshssk..',
  '...kwwwwk...', '..kttwwttk..', '.ktatwwtatk.', '.ktawwwwatk.',
  '.ktatwwtatk.', '..katwwtak..', '...aaaaaa...', '...tttttt...'
]
const crowd=['#ce518c','#ffe185','#f6f8ff','#64c7f3','#684697']
const speeds=[1.65,1.52,1.72,1.34,1.55,1.28,1.57,1.32,1.42,1.19,1.62,1.16]
const zone=444
export default function six({c,rect,dot,sky,sprite,label,status,effect,end}) {
  let runs=0, wickets=0, balls=0, clock=0, age=0, swing=0, played=false
  let pause=0, result='', earned=0, ballX=93, ballY=330, vx=0, vy=0
  const left=()=>Math.max(0,24-runs)
  const report = () => status(runs+'/'+wickets+' · Need '+left()+' off '+(12-balls)+' balls')
  report()
  function resolve(points) {
    balls++
    earned=points
    runs+=points
    pause=1.19
    if (points) {
      result=points===6?'SIX!':points===4?'FOUR!':points===2?'2 RUNS':'SINGLE'
      vx=-245-points*48
      vy=-120-points*80
      effect('stomp')
      if (points>=4) effect('cheer')
    } else {
      wickets++
      result=played?'TOO EARLY!':'BOWLED!'
      effect('hurt')
    }
  }
  function hit() {
    if (pause || played) return
    played=true
    swing=.41
    effect('throw')
    const error=Math.abs(ballX-zone)
    if(error<=46) resolve(error<12?6:error<24?4:error<35?2:1)
  }
  function update(dt) {
    clock+=dt
    swing=Math.max(0,swing-dt)
    if (pause>0) {
      pause=Math.max(0,pause-dt)
      if (earned) {
        ballX+=vx*dt
        ballY+=vy*dt
        vy+=540*dt
        if (ballY>441) {ballY=441;vy*=-.55}
      }
      if (pause<=0) {
        if(!left() || wickets===3 || balls===12) {
          effect(!left()?'cheer':'hurt')
          return end((!left()?'Chase won!':wickets===3?'All out':'Overs up')+' · '+runs+'/'+wickets,runs)
        }
        age=0
        played=false
        ballX=93
        ballY=330
      }
    } else {
      const duration=speeds[balls]
      const t=(age+=dt)/duration
      ballX=93+(zone-93)*t
      if (t<.63) ballY=330+110*(t/.63)**2
      else {
        if(t-dt/duration<.63) effect('drop')
        const a=t-.63
        ballY=440-227*a+300*a*a
      }
      if (ballX>zone+46) resolve(0)
    }
    report()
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
      const progress=1-swing/.41
      const angle=swing?2.15*Math.sin(Math.PI*progress)-.95:-.95
      c.rotate(angle)
      rect(-4,-7,8,34,'#a93838')
      rect(-10,20,20,68,'#763f33')
      rect(-8,21,16,63,'#fbe7b6')
      rect(-6,28,12,9,dark)
      rect(-7,-4,15,12,'#fff')
    } else {
      rect(-19,-72,30,9,'#c7714a')
      rect(-24,-79,10,14,'#fff')
    }
    c.restore()
  }
  function draw() {
    ground()
    const knocked=pause>0&&!earned
    for(let i=0;i<3;i++) {
      const d=knocked?(1.19-pause)*i*18:0
      rect(541+i*9+d,367+d,5,90-d,'#5a3641')
      rect(541+i*9+d,367+d,3,90-d,'#fff7d6')
    }
    if(!knocked)rect(538,364,29,5,'#fff6d3')
    cricketer(63,444,false)
    cricketer(492,455,true)
    for(let i=3;i>=0;i--) dot(ballX-i*(pause&&earned?-10:8),ballY,i?8-i:10,i?'#ed314c73':'#96132f')
    dot(ballX,ballY-2,8,'#fa2841')
    rect(ballX-6,ballY-5,12,3,'#fff8ca')
    rect(16,14,568,53,'#1d2049ed',10)
    label(runs+' / '+wickets,88,41,35,'#a7ff6b')
    label('TARGET  24',296,42,28)
    label((12-balls)+' BALLS',496,42,28)
    rect(42,531,516,48,'#172041ef',9)
    label('SWING',119,555,29,'#ffe07d')
    rect(190,550,333,10,'#52607a')
    rect(431,544,86,22,'#35c484')
    rect(463,544,22,22,'#d4ff63')
    if (!pause) rect(190+(ballX-93)*.81,538,5,33,'white')
    if(pause) {
      rect(151,195,298,73,'#171945ee',10)
      label(result,300,233,48,earned?'#e0ff64':'#ff8174')
    }
  }
  return {draw,update,key:k=>{if(k===' ')hit()},tap:hit,controls:{' ':'Swing'}}
}
