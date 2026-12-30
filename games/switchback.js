const racer = [
  '......rrrrrrrrrrrrr......',
  '.....rhbbbwwwwbbbbhr.....',
  '....rhbbbbbbbbwbbbbhr....',
  '.bbbbbbbbbbbbbbbbbbbbbbb.',
  '.bbrbrrrrrrrrrrrrrrrbrbb.',
  '..rbbrbbbbbbbbbbbbbrbbr..',
  '.rhhrrrrrrrrrrrrrrrrrhhr.',
  'brbbbbbbbbbbbbbbbbbbbbbrb',
  'brbywwwwybbbbbbbywwwwybrb',
  'brbrrrrrbbbhhhbbbrrrrrbrb',
  'bbrrrrrrrrrrrrrrrrrrrrrbb',
  'bdbbbbbbbbbbbbbbbbbbbbbdb',
  'bbbwbbwbbbddbddbbbwbbwbbb',
  '.bbbb...............bbbb.'
]
const palm = [
  '...xxx.......xx....',
  '......xx...xx......',
  '..xxxxxx..xx.xxxx..',
  'xx....xxxxxxx....xx',
  '....xxxxxxx.xxx....',
  '...xx...xx....xx...',
  '..xx....xxx....xx..',
  '..x......xx.....x..'
]
const cars = ['#ff2147','#28e6ff','#ffaa25','#cf78ff']

export default function switchback({rect, dot, label, sky, sprite, status, tone, end}) {
  let meters = 0, target = -1, lane = -1, coins = 0, next = 94, flash = 0
  let traffic = []
  const speed = () => 41 + meters / 105
  const points = () => Math.floor(meters) + coins * 60
  function populate() {
    while (next < Math.min(meters + 390, 2990)) {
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
    meters = Math.min(3000, meters + speed()*dt)
    lane += Math.max(-dt*11,Math.min(dt*11,target-lane))
    flash = Math.max(0,flash-dt)
    traffic = traffic.filter(car => car.z > meters-17)
    populate()
    for (const car of traffic) {
      const d = Math.abs(car.z-meters)
      if (d < 6 && Math.abs(car.side-lane) < 1.1) return end('Crash! · '+points()+' pts', points())
      if (!car.taken && d < 4 && Math.abs(car.side+lane) < .63) {
        car.taken = true
        coins++
        flash = .36
        tone(750,1400)
      }
    }
    if (meters===3000) end('Finish! · '+points()+' pts', points())
  }
  // Ground strips, road furniture and traffic share one moving vanishing point.
  const scale = distance => 46/(distance+46)
  const center = k => 300 + Math.sin(meters/135)*147*(1-k)**2
  const ground = k => 193 + 310*k
  function landscape() {
    sky('#692399','#f83877','#ffac49','#ffdb73')
    dot(384,145,81,'#ffde81')
    for (let i=0; i<9; i++) rect(300,111+i*10,167,1+i*.6,'#ff8561')
    for (let i=0; i<20; i++) rect((i*161)%603,58+(i*31)%99,17+i*3,3,'#ffb06175')
    for (let x=0; x<600; x+=6) {
      const ridge = 152+25*Math.sin(x/48)+11*Math.sin(x/13)+3*Math.sin(x/3)
      rect(x,ridge,6,210-ridge,'#702473')
      const h = 23+14*Math.sin(x/49)+8*Math.sin(x/24)
      rect(x,199-h,6,h+3,'#391459')
    }
    rect(0,197,600,403,'#361652')
    for (let i=0; i<10; i++) rect(0,197+i*3,600,2,'#c1427b')
    for (let y=222; y<602; y+=4) {
      const k = (y-193)/310, x = center(k), w = 228*k
      const z = meters + 46*(1/k-1)
      const stripe = Math.floor(z/7)%2
      rect(x-w*1.28,y,w*2.56,4.5,stripe ? '#732257' : '#a43467')
      rect(x-w*1.07,y,w*2.14,4.5,stripe ? '#ff6940' : '#ffe0a2')
      rect(x-w,y,w*2,4.5,stripe ? '#35214c' : '#38244f')
      if (stripe) rect(x-5*k,y,10*k,4.5,'#fff1cc')
      for (const side of [-1,1]) rect(x+side*w*.93,y,4*k,4.5,'#ecc2be')
    }
    for (let i=8; i>=0; i--) {
      const k = scale(39*i+23-meters%39)
      for (const side of [-1,1]) {
        const x = center(k)+side*292*k, y = ground(k)
        rect(x-8*k,y-190*k,16*k,190*k,'#211035')
        sprite(palm,{x:'#211035'},x,y-180*k,k*10)
      }
    }
  }
  function drawCar(x,y,k,color) {
    rect(x-75*k,y-13*k,150*k,16*k,'#160b2ab5',8)
    sprite(racer,{r:cars[color],h:color?'#dbffff':'#ff8888',w:'#fff6c3',y:'#ff7c35',b:'#160f26',d:'#685975'},
      x,y-37*k,k*5.6)
  }
  function draw() {
    landscape()
    const remaining = 3000-meters
    if (remaining<390) {
      const k = scale(remaining)
      for (let i=-10; i<10; i++) for (let j=0; j<2; j++) {
        rect(center(k)+i*22*k,ground(k)+j*11*k,22*k+1,11*k+1,(i+j)%2?'#fff':'#110d24')
      }
    }
    for (let i=traffic.length-1; i>=0; i--) {
      const car = traffic[i], k=scale(car.z-meters), x=center(k), y=ground(k)
      drawCar(x+car.side*113*k,y,k,car.color)
      if (!car.taken) {
        const cx = x-car.side*113*k, cy = y-35*k
        dot(cx,cy,23*k,'#ed7025')
        dot(cx,cy-3*k,21*k,'#ffdf37')
        dot(cx,cy-3*k,15*k,'#f8a117')
        rect(cx-4*k,cy-13*k,8*k,20*k,'#fff5a3')
      }
    }
    const x = 300+lane*113
    for (const side of [-1,1]) {
      const length = 19+6*Math.sin(meters)
      rect(x+side*39-8,490,16,length,'#ff5939')
      rect(x+side*39-3,490,6,length+9,'#ffec9b')
    }
    drawCar(x,503,1,0)
    if (flash>0) label('+60',x,360+flash*100,38,'#fff174')
    rect(18,18,161,43,'#170c30de',10)
    label(Math.round(speed()*3.6)+' KM/H',99,40,30)
    rect(482,18,100,43,'#170c30de',10)
    dot(508,39,11,'#ffce2e')
    label(coins,547,40,31,'#ffe974')
    rect(20,559,560,17,'#160c28',6)
    rect(24,563,Math.max(1,552*meters/3000),9,'#ffb04c',4)
    status(Math.floor(meters)+' / 3,000 m · '+points()+' pts')
  }
  return {key, update, draw, swipe:key, tap:()=>key(' '), controls:{ArrowLeft:'← Left', ArrowRight:'Right →'}}
}
