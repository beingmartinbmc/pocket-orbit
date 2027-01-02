const racer = [
  '.........hhhhhhhhhhhhhhh.........',
  '........rhbbbbbbbbbbbbbhr........',
  '.......rhndgggggggggdddnhr.......',
  '......rhnddnndddddddnnndnhr......',
  '.hrrrrrrrrrrrrrrrrrrrrrrrrrrrrrh.',
  '.rbbbbbbbbbbbbbbbbbbbbbbbbbbbbbr.',
  '..b..bbhdddddddddddddddddhbb..b..',
  '...rhbbnnnnnnnnnnnnnnnnnnnbbhr...',
  '..rhhrrhhhhhhhhhhhhhhhhhhhrrhhr..',
  '.rhrbbbbbbbbbbbbbbbbbbbbbbbbbrhr.',
  'brbbywwyywwyndddddddnywwyywwybbrb',
  'brbbyooyyooynbbnbbnbnyooyyooybbrb',
  'brbbywwyywwyndddddddnywwyywwybbrb',
  'brrbbbbbbbbbbbbbbbbbbbbbbbbbbbrrb',
  'brrrrrrrrrrrboowwwoobrrrrrrrrrrrb',
  'bmaaaaaaaaaabbbbbbbbbaaaaaaaaaamb',
  'bbmadeeeebbbbbbbbbbbbbbeeeedambb.',
  '.bbbdwbwbdbndndndndndbdbwbwdbbb..',
  '.bbbbddddbbbbbbbbbbbbbbbddddbbbb.',
  '.bbbbb.....................bbbbb.'
]
const coupe = [
  '.....hhhhhhhhhhh.....',
  '....hddggggggdddh....',
  '...hdddnnggggndddh...',
  '..rbbbbbbbbbbbbbbbr..',
  'bhhrrrrrrrrrrrrrrrhhb',
  'brbbbbyrrrrrrrybbbbrb',
  'bywwoybbbbbbbbbyowwyb',
  'brroorbwwwwwwwbroorrb',
  'brrrrrrrrrrrrrrrrrrrb',
  'bbbbbbbbbbbbbbbbbbbbb',
  '.bbb.............bbb.'
]
const van = [
  '..hhhhhhhhhhhhhhh..',
  '.hhrrrrrrrrrrrrrhh.',
  '.rbggggggrggggggbr.',
  '.rbdddddnrndddddbr.',
  '.rbnddddnrnddddnbr.',
  '.rbnnnnnnrnnnnnnbr.',
  'brbbbbbbbrbbbbbbbrb',
  '.rrrrrrrrbrrrrrrrr.',
  '.rrrbbrrrbrrrbbrrr.',
  '.yyrrrrrrbrrrrrryy.',
  '.oorrrrrrbrrrrrroo.',
  '.yyrrrbbwwbbrrrryy.',
  '.bbbbbbbbbbbbbbbbb.',
  '..bbb.........bbb..'
]
const palm = [
  '.....xxxx.........xxx.....',
  '...xx....xx.....xx...xx...',
  '.......xxxxxx..xx.x....x..',
  '..xxxxxx...xxxxxx.xxxx....',
  '.xxx..xxxxxxxxx....xxxxx..',
  'xx...xxxx..xxxxxxx....xxx.',
  'x...xxx..xxxx.xxx.xx....xx',
  '...xx.x.xx.xx..x.xxxx....x',
  '...x...xx..xx..x..xx.x....',
  '..x...xx....x......xx.....',
  '......x.............x.....'
]
const paint = ['#ff2349','#31e4f9','#ffba2c','#af85ff']
const metal = { b:'#140f27',n:'#261635',d:'#52375f',g:'#f98e85',a:'#bf1235',m:'#850d40',
  h:'#ff877a',w:'#fff4c1',y:'#ff361b',o:'#ffac61',e:'#9284a2' }

export default function switchback({rect, dot, label, sprite, status, effect, motor, score, end}) {
  let meters = 0, target = -1, lane = -1, coins = 0, next = 94, flash = 0
  let traffic = [], bend = 0, road = 0
  const speed = () => Math.min(78,41 + meters / 105)
  const points = () => Math.floor(meters) + coins * 60
  function populate() {
    while (next < meters + 390) {
      const side = next === 94 ? 1 : Math.random() < .5 ? 1 : -1
      traffic.push({z:next, side, color:1+Math.floor(Math.random()*3), taken:false})
      next += 75 + Math.random()*23
    }
  }
  populate()
  function key(input) {
    if (input === 'ArrowLeft') target = -1
    if (input === 'ArrowRight') target = 1
    if (input === ' ') target *= -1
  }
  function update(dt) {
    const stage=Math.floor(meters/3000)
    meters+=speed()*dt
    if (Math.floor(meters/3000)!==stage) {
      score?.(points())
      effect?.('cheer')
    }
    // The verge moves faster than the cars we're overtaking.
    road = meters*1.35
    bend = 115*Math.sin(meters/126)+32*Math.sin(meters/57)
    motor?.(Math.min(1,(speed()-41)/29))
    lane += Math.max(-dt*11,Math.min(dt*11,target-lane))
    flash = Math.max(0,flash-dt)
    traffic = traffic.filter(car => car.z > meters-17)
    populate()
    for (const car of traffic) {
      const d = Math.abs(car.z-meters)
      if (d < 6 && Math.abs(car.side-lane) < 1.1) {
        effect?.('crash')
        return end('Crash! · '+points()+' pts', points())
      }
      if (!car.taken && d < 4 && Math.abs(car.side+lane) < .63) {
        car.taken = true
        coins++
        flash = .36
        effect?.('pass')
        effect?.('coin')
      }
    }
  }
  // Ground strips, road furniture and traffic share one moving vanishing point.
  const scale = distance => 46/(distance+46)
  const center = k => 300 + bend*(1-k)**2
  const ground = k => 193 + 310*k
  function coast() {
    const sun = 392 + Math.round(bend*.2)
    rect(0,0,600,600,'#4a185c')
    for (const [i,color] of ['#56209d','#8624ae','#b52a9d','#da3087','#f04076','#fc5963','#ff725b','#ff9253','#ffac54','#ffc762'].entries()) {
      rect(0,i*20,600,20,color)
    }
    dot(sun,141,98,'#ffba542b')
    dot(sun,141,84,'#ffd04c52')
    dot(sun,141,75,'#ffe486')
    for (let j=0;j<7;j++) {
      const w=75*Math.sqrt(1-((j*11-25)/75)**2)
      rect(sun-w,116+j*11,w*2,j+1,'#ff8f57')
    }
    for (let i=0;i<21;i++) {
      const x=(i*143+800-road*.035)%730-100, y=52+(i*29)%84
      rect(x,y,58+i*2,3,'#ff9669aa')
      rect(x+27,y-4,12+i,4,'#ff826277')
    }
    for (let x=0;x<600;x+=4) {
      const t=x-bend*.45
      const ridge=139+27*Math.sin(t/49)+10*Math.sin(t/15)+4*Math.sin(t/3)
      rect(x,ridge,4,202-ridge,'#a93778')
      rect(x,ridge,4,3,'#e6596d')
      const hill=164+18*Math.sin(t/52)+9*Math.sin(t/13)+3*Math.sin(t/4)
      rect(x,hill,4,202-hill,'#542065')
    }
    for (let i=0;i<24;i++) {
      const x=12*i-68+Math.floor(.66*bend)
      const h=8+i**2%37+(i===17?35:0)
      rect(x,198-h,11,h,'#271447')
      rect(x+2,193-h,3,6,'#271447')
      for (let j=0;j<h-6;j+=7) rect(x+(i+j)%6+2,202-h+j,3,3,'#ff9a76')
    }
    rect(0,198,600,122,'#723070')
    for (let j=0;j<23;j++) {
      const w=20+(j*41+Math.floor(meters/2))%82
      rect(0,198+5*j,600,2,j<8?'#e45788':'#ad3d7d')
      rect(sun-w/2,198+5*j,w,3,j<9?'#ffcd77':'#fe806a')
      rect((j*73)%600,199+j*5,43,2,'#ff9178')
    }
  }
  function landscape() {
    coast()
    for (let y=218; y<602; y+=3) {
      const k=(y-193)/310, x=center(k), w=228*k
      const z=road+46*(1/k-1)
      const stripe=Math.floor(z/8)%2
      rect(x-w*1.3,y,w*2.6,3,'#562459')
      rect(x-w*1.21,y,w*2.42,3,'#291544')
      rect(x-w*1.09,y,w*2.18,3,stripe ? '#ff5261' : '#ffd194')
      rect(x-w,y,w*2,3,stripe ? '#332048' : '#39234d')
      rect(x-w*.8,y,w*1.6,3,'#ff817817')
      for (const side of [-1,1]) {
        rect(x+side*w*.94-3*k,y,6*k,3,'#ffc3ad')
        rect(x+side*w*.54-45*k,y,90*k,3,'#23113446')
      }
      if (stripe) rect(x-5*k,y,10*k,3,'#ffecca')
      // Glints of sunset on the far side of the asphalt.
      if (k<.8) rect(x-.93*w,y,w*1.86,3,'rgba(255,137,99,'+(.8-k)**2+')')
    }
    for (let i=9; i>=0; i--) {
      const k=scale(44*i+24-road%44), y=ground(k)
      for (const side of [-1,1]) {
        const x=center(k)+side*298*k
        rect(x-8*k,y-208*k,16*k,208*k,'#221036')
        rect(x-side*6*k,y-175*k,3*k,170*k,'#8b2853')
        sprite(palm,{x:'#210f36'},x,y-195*k,8*k)
      }
    }
    for (let i=22;i>=0;i--) {
      const k=scale(10*i-11-road%10), y=ground(k)
      for (const side of [-1,1]) {
        const x=center(k)+side*265*k
        rect(x-5*k,y-33*k,10*k,33*k,'#22123c')
        rect(x-6*k,y-33*k,12*k,9*k,'#ff654e')
        rect(x-4*k,y-32*k,8*k,4*k,'#fff7d0')
      }
    }
  }
  function drawCar(x,y,k,color) {
    const body=color===0?racer:color===2?van:coupe
    const unit=k*(color===0?5:7)
    rect(x-85*k,y-15*k,170*k,18*k,'#160b2ab5',8)
    sprite(body,{...metal,r:paint[color],h:color?'#fff8cd':metal.h},x,y-body.length*unit/2,unit)
    for (const side of [-1,1]) {
      const cx=x+side*(color===2?55:49)*k, cy=y-(color===0?44:32)*k
      dot(cx,cy,22*k,'#ff300024')
      rect(cx-31*k,cy,62*k,3*k,'#ffbe7b77')
      rect(cx-11*k,y+3*k,22*k,12*k,'#fc275520')
    }
  }
  function token(cx,cy,k) {
    const width=9+Math.abs(Math.cos(meters*.12))*11
    dot(cx,cy,30*k,'#ffb1203d')
    rect(cx-width*k,cy-16*k,width*2*k,34*k,'#f77b19')
    rect(cx-width*.82*k,cy-20*k,width*1.64*k,40*k,'#ffda32')
    rect(cx-width*.55*k,cy-14*k,width*1.1*k,28*k,'#fa971e')
    rect(cx-3*k,cy-10*k,6*k,20*k,'#fffba7')
    rect(cx-7*k,cy-3*k,14*k,6*k,'#fffba7')
  }
  function hud() {
    rect(16,14,173,55,'#13092ae8',9)
    label(Math.round(speed()*3.6),64,36,44)
    label('KM/H',142,39,24,'#f8b8df')
    for (let i=0;i<18;i++) rect(25+8.6*i,56,6,6,i>=speed()/70*18?'#50334e':i<14?'#61efdd':'#ff6962')
    rect(481,14,103,51,'#13092ae8',9)
    token(506,39,.66)
    label(coins,547,40,33,'#ffe974')
    rect(17,548,566,39,'#170c30ef',9)
    rect(31,562,404,12,'#513354')
    rect(31,562,Math.max(1,404*(meters%3000)/3000),12,'#ff684b')
    rect(31+404*(meters%3000)/3000,560,5,16,'#fff6aa')
    label(Math.floor(meters)+' M',509,568,29,'#fff7df')
    status('Stage '+(1+Math.floor(meters/3000))+' · '+Math.floor(meters)+' m · '+points()+' pts')
  }
  function draw() {
    landscape()
    const remaining = 3000-meters%3000
    if (remaining<390) {
      const k = scale(remaining)
      for (let i=-10; i<10; i++) for (let j=0; j<2; j++) {
        rect(center(k)+i*22*k,ground(k)+j*11*k,22*k+1,11*k+1,(i+j)%2?'#fff':'#110d24')
      }
    }
    for (let i=traffic.length-1; i>=0; i--) {
      const car=traffic[i], k=scale(car.z-meters), x=center(k), y=ground(k)
      drawCar(x+car.side*113*k,y,k,car.color)
      if (!car.taken) token(x-car.side*113*k,y-36*k,k)
    }
    const x=300+lane*113
    for (const side of [-1,1]) {
      const length=20+7*Math.sin(meters)
      rect(x+side*48-10,489,20,length,'#ff5939')
      rect(x+side*48-5,489,10,length+10,'#ffec9b')
    }
    drawCar(x,503+Math.sin(meters*.7),1,0)
    if (flash>0) label('+60',x,324+flash*100,40,'#fff174')
    hud()
  }
  return {key, update, draw, instantSwipe:true, swipe:key, tap:()=>key(' '), controls:{ArrowLeft:'← Left', ArrowRight:'Right →'}}
}
