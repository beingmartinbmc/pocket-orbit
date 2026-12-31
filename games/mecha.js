const armor=[
  '...iiiiiiiii...',
  '..ihhhhhhhhhi..',
  '.ihhaaaaaaaabi.',
  'ihhaaaaiiiiiiii',
  'iaaaaaiiwwwwwwi',
  'ibbaaaiixxxxxxi',
  '.ibbbaaiiiiiii.',
  '..iiiibbaaii...',
  '.ihhhiiiiiiihhi',
  'ihaaaaawwhaaabi',
  'ihbbaawxxwaabbi',
  '.ibbbawxxwbbbi.',
  '..iibbbwwbbii..',
  '...iiiiiiiii...'
]
const ink='#110f31'
const shells=[
  ['#39d9f3','#356cca','#cdfff7','#8affe2'],
  ['#ff4869','#ae275f','#ffb38d','#fff158'],
  ['#be70ff','#5a3dc4','#efdbff','#ff7beb'],
  ['#ffb633','#cc492d','#fff4b0','#fc5422']
]
const rival=['','CRIMSON','VIOLET','SOLAR']
const clamp=x=>Math.min(534,Math.max(66,x))

export default function mecha({c,keys,sky,rect,dot,sprite,label,status,score,end,effect}) {
  let round=1, points=0, timer, hero, enemy, warning, wait, upper, charge, guard, transition=0
  let impact, t=0
  function begin() {
    const robot=x=>({x,hp:100,attack:0,reload:0,stun:0,heavy:false})
    hero=robot(140)
    enemy=robot(460)
    transition=0
    timer=45
    wait=1
    warning=charge=0
    impact=null
    guard=false
    report()
  }
  function report() { status('Bout '+round+' / 3 · '+points+' pts · '+hero.hp+' armor') }
  begin()
  function punch(bot,heavy) {
    if (transition>0 || bot.reload>0 || bot.stun>0) return
    bot.heavy=heavy
    bot.attack=heavy ? .36 : .22
    bot.reload=heavy ? .79 : .44
    effect('pass')
  }
  function hit(bot,other) {
    const player=bot===hero, parried=!player && guard
    if (enemy.x-hero.x>(bot.heavy ? 157 : 138)) return
    const damage=player ? (bot.heavy?20:11)+charge : (bot.heavy?13:9)+round*2
    if (parried) charge=15
    else {
      other.hp=Math.max(0,other.hp-damage)
      other.stun=bot.heavy ? .26 : .13
      other.attack=0
      if (player) {
        charge=0
        points+=damage*5
        score(points)
      }
    }
    const dir=player ? 1 : -1
    impact={x:other.x-dir*48,y:bot.heavy?296:342,age:0,msg:parried?'COUNTER!':'−'+damage}
    other.x=clamp(other.x+dir*(parried?6:bot.heavy?58:25))
    effect(parried?'power':player?'stomp':'hurt')
    report()
  }
  function update(dt) {
    t+=dt
    if (impact) impact.age+=dt
    if (transition>0) {
      transition-=dt
      if (transition<=0) { round++; begin() }
      return
    }
    timer-=dt
    guard=keys.has('ArrowDown') && hero.attack<=0 && hero.stun<=0
    if (!guard && hero.stun<=0) {
      const dir=Number(keys.has('ArrowRight'))-Number(keys.has('ArrowLeft'))
      hero.x=Math.min(enemy.x-95,clamp(hero.x+dir*dt*(hero.attack>0?108:255)))
    }
    wait-=dt
    if (warning>0) {
      warning-=dt
      if (warning<=0) {
        punch(enemy,upper)
        wait=1.15-round*.13
      }
    } else if (enemy.stun<=0 && enemy.attack<=0) {
      if (enemy.x-hero.x>118) enemy.x=Math.max(hero.x+95,enemy.x-dt*(92+round*30))
      else if (wait<=0) {
        upper=enemy.hp<55 || round===3
        warning=.52-round*.065
      }
    }
    for (const bot of [hero,enemy]) {
      bot.reload-=dt
      bot.stun-=dt
      if (bot.attack<=0) continue
      const contact=bot.heavy ? .18 : .12
      const before=bot.attack
      bot.attack-=dt
      if (before>contact && bot.attack<=contact) hit(bot,bot===hero ? enemy : hero)
    }
    if (hero.hp<=0 || (timer<=0 && hero.hp<=enemy.hp)) {
      effect('explosion')
      end('Knocked out · '+points,points)
    } else if (enemy.hp<=0 || timer<=0) {
      points+=500+hero.hp*5
      report()
      score(points)
      effect('cheer')
      if (round===3) end('Arena champion · '+points,points)
      else transition=1.25
    }
  }
  function fighter(bot,id) {
    const [a,b,h,x]=shells[id]
    const p={i:ink,a,b,h,x,w:'#fffde9'}
    const blocking=bot===hero && guard
    const swing=bot.attack>0 ? Math.sin(Math.PI*bot.attack/(bot.heavy ? .36 : .22)) : 0
    const lift=bot.heavy?swing*68:0
    const stride=Math.sin(t*6+id)*3
    c.save()
    c.translate(Math.round(bot.x),447)
    c.scale(id?-1:1,1)
    rect(-58,-6,116,12,'#0b062fb0',6)
    function plate(px,py,w,hgt) {
      px=Math.round(px); py=Math.round(py)
      rect(px-4,py-4,w+8,hgt+8,ink,6)
      rect(px,py,w,hgt,b)
      rect(px,py,w-5,hgt-8,a)
      rect(px+3,py+2,w-10,5,h)
    }
    for (const side of [-1,1]) {
      plate(side*26-15,-65,26,47)
      plate(side*40-16,-38,30,28)
      plate(side*40-19,-17,45,15)
    }
    c.translate((bot.stun>0?-12:swing*10),-53+Math.round(stride)+(blocking?12:0))
    plate(-34,-14,68,17)
    plate(20,-64,39,25)
    plate(37,-86,32,35)
    sprite(armor,p,1,-63,7)
    const fist=blocking?33:4+swing*88, y=blocking?-102:-55-lift
    plate(-58,-76,42,41)
    rect(-48,-63,22,8,x)
    for (let i=1;i<=4;i++) plate(-40+(fist+40)*i/4,-40+(y+40)*i/4,24,21)
    plate(fist,y-8,36,39)
    rect(fist+7,y+4,22,8,bot===hero && charge?'#ffec5d':x)
    if (blocking) {
      rect(64,-112,7,109,'#91ffef')
      rect(48,-102,24,89,'#8be8ff55')
    }
    if (bot.stun>0) rect(-49,-112,94,100,'#fff9')
    c.restore()
    if (bot===enemy && warning>0) label('!',bot.x,245,66,'#fff357')
  }
  function draw() {
    sky('#140d40','#663897','#fb6376','#fdb057')
    dot(300,217,92,'#ffb86b')
    for (let y=229;y<312;y+=13) rect(208,y,184,5,'#db517a')
    for (let i=0;i<17;i++) {
      const x=i*37, y=234+Math.sin(i*1.6)*54
      rect(x,y,35,400-y,'#271955')
      rect(x,y,6,400-y,'#482771')
      for(let j=0;j<6;j++) rect(x+10,y+9+j*17,17,5,(i+j)%3?'#614593':'#efa063')
    }
    rect(0,372,600,228,'#251948')
    for(let y=380;y<570;y+=28) rect(0,y,600,3,'#543777')
    for(let x=0;x<600;x+=38) rect(x,368,32,7,'#fa5d98')
    fighter(enemy,round)
    fighter(hero,0)
    if (impact && impact.age<.32) {
      for(let i=0;i<12;i++) {
        const r=19+impact.age*190
        rect(impact.x+r*Math.cos(i*.53),impact.y+r*Math.sin(i*.53),9,9,i%2?'#ffaf3c':'#fff')
      }
      label(impact.msg,impact.x,262-impact.age*130,38,'#ffeb68')
    }
    rect(0,0,600,87,ink)
    for(const [i,bot] of [hero,enemy].entries()) {
      const x=i?352:18
      label(i?rival[round]:'AZURE',x+115,25,32)
      rect(x,48,230,19,'#433065')
      rect(x,48,2.3*bot.hp,19,shells[i?round:0][0])
    }
    label(Math.max(0,Math.ceil(timer)),300,46,58,'#ffdf55')
    label(transition>0?'K.O.!':'BOUT 0'+round,300,131,43)
    rect(0,516,600,84,ink)
    label(charge?'COUNTER READY':guard?'GUARD':hero.reload>0?'RECOVERING':'READY',155,558,32,charge?'#ffdf55':'#58fbfa')
    label(points+' PTS',448,558,34)
  }
  return {draw,update,tap:()=>punch(hero,false),key(k) {
    if (k===' '||k==='ArrowUp') punch(hero,k==='ArrowUp')
  },controls:{ArrowLeft:'←',ArrowRight:'→',ArrowDown:'Guard',ArrowUp:'Rise',' ':'Hit'}}
}
