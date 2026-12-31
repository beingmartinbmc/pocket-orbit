const shirt = [
  '...kkkkkk...', '..kkbbbbkk..', '..kbkbkbkk..', '..ksshhssk..',
  '..shhkhhkh..', '...hhhhhsh..', '...kssssk...', '..tttwwttt..',
  '.qttttttttq.', '.htttwwttth.', '.s.qtwttq.s.', '...qtwttq...',
  '...wwwwww...', '...kkkkkk...'
]
const clamp=(v,lo,hi)=>Math.min(hi,Math.max(lo,v))
const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)

export default function strikers({c,rect,dot,label,sprite,keys,effect,status,end}) {
  const red={x:167,y:305,goals:0}, blue={x:435,y:201,goals:0}
  const ball={x:191,y:305,vx:0,vy:0}
  let owner=red, lock=0, held=0, time=0, celebration=0, target, last
  const report = () => status('You '+red.goals+' – '+blue.goals+' CPU · First to 3')
  report()
  function reset() {
    red.x=167
    blue.x=435
    red.y=blue.y=305
    owner=last===red?blue:red
    target=null
    held=0
    lock=.5
    ball.x=owner.x+(owner===red?24:-24)
    ball.y=owner.y
    ball.vx=ball.vy=0
  }
  function run(player,dx,dy,speed,dt) {
    const d=Math.hypot(dx,dy)
    player.walking=d>.5
    if (!player.walking) return
    const step=Math.min(1,speed*dt/d)
    player.x=clamp(player.x+step*dx,56,544)
    player.y=clamp(player.y+step*dy,109,504)
  }
  function kick(player) {
    if(celebration) return
    if(owner!==player) {
      // A well-timed challenge can hook a loose ball past a defender.
      if (gap(player,ball)>46) return effect('pass')
      ball.x=player.x
      ball.y=player.y
    }
    const human=player===red
    const aim=Number(keys.has('ArrowDown'))-Number(keys.has('ArrowUp'))
    const dy=human?305+aim*48-ball.y:(red.y>305?253:357)-ball.y
    const dx=(human?568:32)-ball.x
    const velocity=(human?555:333)/Math.hypot(dx,dy)
    ball.vx=dx*velocity
    ball.vy=dy*velocity
    owner=null
    lock=human ? .22 : .1
    effect('stomp')
  }
  function goal(player) {
    player.goals++
    last=player
    celebration=1.12
    effect(player===red?'cheer':'hurt')
    status('You '+red.goals+' – '+blue.goals+' CPU')
  }
  function update(dt) {
    time+=dt
    if (celebration>0) {
      celebration=Math.max(0,celebration-dt)
      if (celebration<=0) {
        if(last.goals===3) return end((last===red?'Victory!  ':'Defeat  ')+red.goals+' – '+blue.goals,red.goals*500)
        reset()
      }
      return
    }
    lock=Math.max(0,lock-dt)
    const dx=Number(keys.has('ArrowRight'))-Number(keys.has('ArrowLeft'))
    const dy=Number(keys.has('ArrowDown'))-Number(keys.has('ArrowUp'))
    if (dx||dy) target=null
    if (target) run(red,target.x-red.x,target.y-red.y,199,dt)
    else run(red,dx*199,dy*199,199,dt)
    // Chase possession, lead a loose ball, then cut away from the defender.
    const bx=owner===blue?55:ball.x+clamp((blue.x-ball.x)*.15,0,58)
    const by=owner===blue?(red.y>305?240:370):ball.y+ball.vy*.11
    run(blue,bx-blue.x,by-blue.y,110+red.goals*10,dt)
    if (owner) {
      held+=dt
      ball.x=owner.x+(owner===red?24:-24)
      ball.y=owner.y+Math.sin(time*19)*3
      if (owner===blue && (held>1.35 || blue.x<165)) kick(blue)
    } else {
      ball.x+=ball.vx*dt
      ball.y+=ball.vy*dt
      ball.vx*=Math.exp(-.34*dt)
      ball.vy*=Math.exp(-.34*dt)
      if (ball.y<95 || ball.y>514) {
        ball.y=clamp(ball.y,95,514)
        ball.vy*=-.82
        effect('drop')
      }
    }
    if (ball.x<=36 || ball.x>=564) {
      if (ball.y>235 && ball.y<375) return goal(ball.x>300?red:blue)
      ball.x=clamp(ball.x,36,564)
      ball.vx*=-.8
    }
    if (lock===0) {
      for (const player of [red,blue]) {
        if (player===owner || gap(player,ball)>28) continue
        owner=player
        ball.vx=ball.vy=held=0
        lock=.48
        effect('capture')
        break
      }
    }
    report()
  }
  function field() {
    rect(0,0,600,600,'#222651')
    for (let i=0;i<19;i++) rect(30+i*29,84,29,441,i%2?'#3cba72':'#34af6c')
    const lime='#cbffd2'
    rect(30,83,540,5,lime)
    rect(30,522,540,5,lime)
    rect(298,85,4,440,lime)
    for(const radius of [70,3]) {
      c.strokeStyle=lime
      c.lineWidth=4
      c.beginPath()
      c.arc(300,305,radius,0,Math.PI*2)
      c.stroke()
    }
    for(const side of [-1,1]) {
      const edge=300+side*268
      rect(edge-2,85,4,440,lime)
      for(const [w,h] of [[98,125],[41,84]]) {
        rect(edge-side*w,305-h,4,2*h,lime)
        for (const d of [-1,1]) rect(edge,305+d*h,-side*w,4,lime)
      }
      dot(edge-side*71,305,4,lime)
      rect(edge,235,side*30,140,side<0?'#ba355c':'#3372bd')
      for(let i=0;i<4;i++) rect(edge+side*i*9,235,2,140,'#ffffff91')
      for(let i=0;i<11;i++) rect(edge,235+14*i,side*28,2,'#fffab2')
      for (const y of [234,376]) dot(edge,y,6,'#fff')
    }
    for (const y of [61,530]) {
      for(let i=0;i<50;i++) {
        const x=i*12, bounce=2*Math.sin(i+10*time)
        rect(x,y+6+bounce,10,10,['#ffc139','#18cdcb','#ff647f','#9365ff','#eee7bb'][i%5])
        rect(x+2,y+bounce,6,7,i%3?'#ffbf87':'#b65b42')
      }
    }
    rect(0,80,600,3,'#ffd962')
    rect(0,527,600,3,'#ffd962')
  }
  function player(p) {
    const you=p===red
    const tint=you?'#fb3453':'#2d5ee7'
    const stride=p.walking ? Math.sin(time*19)*5 : 0
    const x=Math.round(p.x), y=Math.round(p.y)
    rect(x-19,y-1,39,10,'#08493480',5)
    for (const s of [-1,1]) {
      rect(x+s*8-4,y-13,8,12+s*stride,'#fffacd')
      rect(x+s*8-5,y-3+s*stride,12,7,'#232042')
    }
    sprite(shirt,{k:'#221837',b:'#503354',t:tint,q:you?'#ae2149':'#283386',s:'#b65c41',h:'#ffc27e',w:'#fffef1'},x,y-31-Math.abs(stride*.5),3)
    if (you) for(let i=0;i<4;i++) rect(x-10+i*2.5,y-69+i*3,20-i*5,3,'#fff056')
  }
  function draw() {
    field()
    player(red)
    player(blue)
    dot(ball.x+2,ball.y+4,11,'#10375588')
    dot(ball.x,ball.y,12,'#172042')
    dot(ball.x,ball.y,10,'#fff')
    dot(ball.x,ball.y,4,'#162135')
    for(let i=0;i<4;i++) {
      const a=(ball.x+ball.y)/14+i*Math.PI*.5
      dot(ball.x+9*Math.cos(a),ball.y+9*Math.sin(a),3,'#172042')
    }
    label('YOU',108,30,32,'#ff7685')
    label(red.goals+'  :  '+blue.goals,300,29,46)
    label('CPU',492,30,32,'#62d6ff')
    label('FIRST TO 3     •     ATTACK  →',300,572,29,'#fff3b4')
    if (celebration>0) {
      rect(112,262,376,81,'#18153edb',10)
      label(last===red?'GOOOAL!':'CPU SCORES',300,305,56,'#ffeb61')
    }
  }
  function shoot() { target=null; kick(red) }
  return {draw,update,key:k=>{if(k===' ')shoot()},aim:(x,y)=>target={x,y},swipe(){},tap:shoot,
    controls:{ArrowLeft:'←',ArrowUp:'↑',ArrowDown:'↓',ArrowRight:'→',' ':'Kick'}}
}
