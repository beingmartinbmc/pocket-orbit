const directions = { ArrowLeft:-1, ArrowRight:1, ArrowUp:-17, ArrowDown:17 }

export default function coil({ c, rect, dot, label, sky, sprite, effect, status, score, end }) {
  const snake = [143,142,141,140,139], turns = []
  const ruins = new Set([54,55,71,64,65,82,206,223,224,217,233,234])
  const x = n => 60 + n%17*30, y = n => 80 + Math.floor(n/17)*30
  let dir = 1, elapsed = 0, time = 0, running = false, dash = 0
  let apple = 148, count = 0, points = 0, bonus = 0

  function key(k) {
    const d = directions[k]
    if (k === ' ') {
      if (!dash) { dash = .6; effect('pass') }
    } else if (d) {
      const last = turns.at(-1) || dir
      if (d === -last || turns.length === 2) return
      if (d !== last) turns.push(d)
    } else return
    running = true
  }

  function step() {
    dir = turns.shift() || dir
    const head = snake[0]
    let next = head+dir
    if (head === 136 && dir === -1) next = 152
    if (head === 152 && dir === 1) next = 136
    const offSide = Math.abs(dir) === 1 && Math.abs(next-head) === 1 && Math.floor(head/17) !== Math.floor(next/17)
    if (next < 0 || next >= 289 || offSide ||
        ruins.has(next) || snake.slice(0,-1).includes(next)) {
      effect('hurt')
      return end('Coiled up · '+points+' pts', points)
    }
    snake.unshift(next)
    if (next !== apple) { snake.pop(); return }
    count++
    points += bonus > 0 ? 300 : 100
    effect(bonus > 0 ? 'power' : 'chomp')
    score(points)
    if (count === 25) return end('Temple cleared · '+points+' pts', points)
    const free = []
    for (let i=0;i<289;i++) if (!snake.includes(i) && !ruins.has(i)) free.push(i)
    apple = free[Math.floor(Math.random()*free.length)]
    bonus = count%5 === 4 ? 5 : 0
  }

  function update(dt) {
    time += dt
    if (!running) return
    dash = Math.max(0,dash-dt)
    bonus = Math.max(0,bonus-dt)
    elapsed += dt*(dash ? 1.8 : 1)
    const interval = .205 - count*.004
    if (elapsed >= interval) { elapsed -= interval; step() }
    status(count+' / 25 apples · '+points+' pts')
  }

  function draw() {
    sky('#123441','#061921')
    rect(36,56,528,528,'#427566',13)
    rect(40,61,520,520,'#112e30',9)
    for (let i=0;i<289;i++) {
      const a=x(i), b=y(i)
      rect(a-15,b-15,30,30,i%2 ? '#195343' : '#1d5b49')
      if (i%7 === 3) {
        rect(a+5,b+3,3,5,'#26735b')
        rect(a+8,b,3,5,'#26735b')
      }
      if (ruins.has(i)) {
        rect(a-15,b-14,30,29,'#0b302d',4)
        rect(a-14,b-15,28,24,'#729188',4)
        rect(a-12,b-13,24,5,'#b5c39a')
        rect(a-6,b-6,12,11,'#365453')
        rect(a-2,b-2,4,5,'#a0d277')
        rect(a-15,b-15,8,10,'#72ae4b')
      }
    }
    for (const a of [38,562]) {
      rect(a-7,302,14,36,'#0c8184',5)
      rect(a-4,304,8,32,'#74ffff',4)
      label(a<100?'‹':'›',a<100?17:583,318,40,'#7efbfc')
    }
    const gold = bonus>0
    const ax = x(apple), ay = y(apple)+Math.sin(time*5)*2
    dot(ax,ay,19,gold ? '#ffd93d50':'#ff695d35')
    sprite(['....gg.','...bg..','.rr.rr.','rwwrrrr','rwrrrrd','rrrrrdd','.rdddd.','..d.d..'],
      {g:'#b0f856',b:'#50311a',w:'#fffab8',r:gold?'#ffd82b':'#ff475b',d:gold?'#ec810d':'#b11648'},ax,ay,4)
    for (let i=snake.length-1;i>=0;i--) {
      const a = x(snake[i]), b = y(snake[i])
      const skin = i%2 ? '#4ccb51':'#8cdc36'
      if (i && Math.abs(snake[i-1]-snake[i]) !== 16) {
        rect((a+x(snake[i-1]))/2-10,(b+y(snake[i-1]))/2-10,20,20,skin)
      }
      dot(a,b+2,i?14:17,'#07302c')
      dot(a,b,i?13:17,skin)
      dot(a-3,b-4,8,'#b2f949')
      if (i) { rect(a-4,b-2,8,6,'#ffde58',2); continue }
      c.save()
      c.translate(a,b)
      c.rotate(Math.atan2(Math.trunc(dir/17),dir%17))
      rect(13,-2,9,4,'#ff6386')
      for (const k of [-1,1]) {
        dot(5,k*9,7,'#fffde4')
        dot(7,k*9,4,'#152038')
        dot(8,k*9-1,1.5,'white')
      }
      c.restore()
    }
    label(count+' / 25',102,29,32,'#dfff87')
    label(points+' PTS',487,29,32,'#fff8ae')
    label(gold?'3×   '+Math.ceil(bonus)+'s':dash?'DASH!':'COIL QUEST',300,29,30,gold?'#ffce44':'#7af7e1')
    if (!running) {
      rect(132,414,336,55,'#0a2233ec',10)
      label('Swipe or press an arrow',300,442,31,'#fff4bb')
    }
  }
  status('Collect 25 apples')
  return { draw, update, key, swipe:key, tap:()=>key(' '),
    controls:{ ArrowLeft:'←', ArrowUp:'↑', ArrowDown:'↓', ArrowRight:'→', ' ':'Dash' } }
}
