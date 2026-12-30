import { stadium } from './stadium.js'

// Targets are arcade medal thresholds, in seconds for races and metres otherwise.
export const events = [
  { name:'100 m sprint', race:100, gold:11 },
  { name:'400 m run', race:400, gold:46 },
  { name:'110 m hurdles', race:110, gold:14, hurdles:true },
  { name:'4 × 100 m relay', race:400, gold:44, relay:true },
  { name:'Long jump', gold:7 },
  { name:'Triple jump', gold:15, triple:true },
  { name:'High jump', gold:2.1, bar:1.5 },
  { name:'Pole vault', gold:5.5, bar:4, pole:true },
  { name:'Javelin', gold:76, launch:29 },
  { name:'Shot put', gold:19, launch:14, spin:true },
  { name:'Discus', gold:62, launch:25, spin:true },
  { name:'Hammer', gold:70, launch:27, spin:true }
]
const clamp = (n,lo,hi) => Math.max(lo,Math.min(n,hi))
const radians = degrees => degrees*Math.PI/180
const gold='#ffda52', mint='#6cffe2', ink='#101630', white='#fffbed'
const medals=['Finish','Bronze','Silver','Gold']
const medalColors=[white,'#ff9b70','#c7e3ff',gold]
const unit = event => event.race ? ' s' : ' m'
function medal(event,value) {
  const ratio = event.race ? event.gold/value : value/event.gold
  return ratio>=1 ? 3 : ratio>=.88 ? 2 : ratio>=.72 ? 1 : 0
}

export default function meet(api) {
  const {rect,label,dot,c,effect,status,read,write} = api
  const {scene,athlete} = stadium(api)
  const records=read('meet-records',{})
  let selected=0, event, phase, prompt, best, result, message, resultDelay
  let time, distance, speed, energy, lastStep, jump, penalty, target, rival, handoffs
  let power, angle, aimTime, flight, duration, range, height, start, hops, landing
  const board=24
  function menu() {
    phase='menu'
    status('Choose an event · 12 disciplines')
  }
  menu()
  function prepare(i) {
    selected=i
    event=events[i]
    phase='ready'
    best=records[event.name]
    time=distance=speed=jump=penalty=rival=handoffs=power=angle=aimTime=flight=hops=landing=0
    height=range=duration=start=0
    energy=1
    lastStep=-1
    target=event.hurdles ? 13.7 : 100
    prompt=event.hurdles ? 'Jump just before each hurdle' :
      event.relay ? 'Pass the baton in each green zone' :
      event.race===400 ? 'Pace yourself to save energy' :
      event.race ? 'Tap repeatedly to outrun your rival' :
      event.spin ? 'Build power, then aim your throw' :
      event.launch ? 'Aim inside the green zone' :
      event.triple ? 'Jump in green, then at each landing' : 'Take off inside the green zone'
    status(event.name+' · '+prompt)
  }
  function finish(value, reason) {
    phase='result'
    resultDelay=.45
    result=value
    message=reason
    if (value>0) {
      const record=!best || (event.race ? value<best : value>best)
      if (record) {
        records[event.name]=best=value
        write('meet-records',records)
      }
      message=medals[medal(event,value)]+(record?' · New best':'')
      effect('cheer')
    } else effect('invalid')
    status(event.name+' · '+message+(value?' · '+value.toFixed(2)+unit(event):''))
  }
  function stride() {
    if (phase==='ready') {
      phase='run'
      speed=.32
      effect('gun')
    }
    if (phase!=='run' || time-lastStep<.075 || penalty>0) return
    lastStep=time
    speed=Math.min(1,speed+(event.spin ? .17 : .115))
    effect(event.spin?'pass':'step')
  }
  function takeOff() {
    const gap=board-distance
    if (!hops && !event.spin && gap>5) {
      status('Wait for the green zone · '+Math.ceil(gap)+' m to go')
      return
    }
    if (!hops) power=(.48+.52*speed)*(event.spin ? 1 : 1-gap*.048)
    if (event.launch) {
      if (event.spin && speed<.35) return
      phase='aim'
      angle=12
      status('Tap Throw near 45°')
      return
    }
    phase='flight'
    flight=0
    start=distance
    hops++
    if (event.bar) {
      height=power*(event.pole?6.1:2.37)
      range=2*(board+1.5-start)
      duration=event.pole?1.48:1.12
    } else {
      range=power*(event.triple ? [5.9,5.15,6.25][hops-1] : 8.4)
      duration=event.triple ? .78 : 1.13
      height=1.8
    }
    effect('jump')
  }
  function launch() {
    phase='flight'
    flight=0
    start=distance
    const velocity=event.launch*power
    const vy=velocity*Math.sin(radians(angle))
    duration=(vy+Math.sqrt(vy*vy+2*9.81*1.85))/9.81
    range=velocity*Math.cos(radians(angle))*duration
    effect('throw')
  }
  function action() {
    if (phase==='menu') return prepare(selected)
    if (phase==='result') return resultDelay<=0 && prepare(selected)
    if (phase==='ready') return stride()
    if (phase==='aim') return launch()
    if (phase==='landing') return takeOff()
    if (phase!=='run') return
    if (event.hurdles) {
      if (!jump && !penalty) { jump=.72; effect('jump') }
    } else if (event.relay) {
      if (handoffs<3 && distance>=target-9 && distance<=target) {
        handoffs++
        target+=100
        speed=1
        effect('coin')
      }
    } else if (!event.race) takeOff()
    else stride()
  }
  function key(k) {
    if (phase==='menu') {
      if (k===' ' || k==='Enter') return prepare(selected)
      const offset={ArrowRight:1,ArrowLeft:-1,ArrowUp:-2,ArrowDown:2}[k]
      if (offset) {
        selected=(selected+offset+events.length)%events.length
        status(events[selected].name+' · Space to select')
      }
    } else if (k==='ArrowUp') menu()
    else if (k===' ' || k==='Enter') action()
    else if (k==='ArrowLeft' || k==='ArrowRight') stride()
  }
  function tap(x,y) {
    if (phase==='menu') {
      const row=Math.floor((y-146)/72)
      if (row>=0 && row<6) prepare(row*2+Number(x>=300))
      return
    }
    if (x>465 && y<80) return menu()
    if (phase==='result') {
      if (resultDelay>0 || y<536 || y>586) return
      if (x>=15 && x<=290) menu()
      if (x>=310 && x<=585) prepare(selected)
      return
    }
    if (x>=300) action()
    else stride()
  }
  function advanceRace(dt) {
    jump=Math.max(0,jump-dt)
    penalty=Math.max(0,penalty-dt)
    if (event.race===400 && !event.relay) energy=clamp(energy+dt*(speed>.86?-.052:.09),0,1)
    const velocity=(3.7+7*speed)*(penalty>0 ? .3 : 1)*(energy===0 ? .57 : 1)
    distance+=velocity*dt
    rival=event.race*time/(event.gold*1.11)
    if (event.hurdles && distance>=target) {
      if (jump<.12 || jump>.63) { penalty=.62; speed=.35; effect('hurt') }
      target+=9.14
      if (target>97) target=Infinity
    }
    if (event.relay && handoffs<3 && distance>target) return finish(0,'Missed handoff')
    if (distance>=event.race) finish(time-(distance-event.race)/velocity)
  }
  function update(dt) {
    if (phase==='result') { resultDelay-=dt; return }
    if (phase==='menu' || phase==='ready') return
    time+=dt
    if (phase==='run') {
      speed=Math.max(0,speed-dt*(event.spin ? .4 : .27))
      if (event.race) advanceRace(dt)
      else if (!event.spin) {
        distance+=dt*(3.4+4.1*speed)
        if (distance>board) finish(0,'Foul · Over the line')
      }
    } else if (phase==='aim') {
      aimTime+=dt
      angle=12+Math.abs(Math.sin(aimTime*2.1))*61
    } else if (phase==='flight') {
      flight=Math.min(duration,flight+dt*(event.launch?1.75:1))
      if (!event.launch) distance=start+range*flight/duration
      if (flight<duration) return
      effect('stomp')
      if (event.triple && hops<3) {
        phase='landing'
        landing=.43
        status(hops===1?'Step now!':'Jump now!')
      } else if (event.bar) {
        if (height<event.bar) finish(0,'Bar down')
        else finish(height)
      } else finish(Math.max(.01,range+(event.spin?0:start-board)))
    } else if (phase==='landing') {
      landing-=dt
      if (landing<=0) finish(0,'Missed the next step')
    }
  }
  function button(x,y,w,h,color,text,size=31) {
    rect(x,y+4,w,h,ink,10)
    rect(x,y,w,h,color,10)
    label(text,x+w/2,y+h/2+2,size,color===ink?white:ink)
  }
  function drawMenu() {
    scene(0)
    athlete(503,128,'run',1.8)
    rect(0,133,600,467,ink)
    rect(0,129,600,5,gold)
    rect(16,16,413,97,'#101630ed',12)
    label('STADIUM STARS',222,54,61,white)
    label('CHOOSE YOUR EVENT',222,92,24,gold)
    events.forEach((e,i)=>{
      const x=16+(i%2)*289, y=146+Math.floor(i/2)*72, mark=records[e.name]
      const tint=e.race?mint:e.launch?'#ff995c':gold
      rect(x,y,278,63,i===selected?white:'#272f55',8)
      rect(x+7,y+7,7,49,tint,3)
      label(e.name,x+145,y+23,30,i===selected?ink:white)
      const record=mark ? 'Best '+mark.toFixed(2)+unit(e) : 'Gold '+e.gold+unit(e)
      label(record,x+145,y+47,21,i===selected?'#39436e':mark?medalColors[medal(e,mark)]:tint)
    })
  }
  function hurdle(x,y) {
    rect(x-9,y-43,6,43,ink)
    rect(x-17,y-4,30,4,white)
    rect(x-12,y-46,23,8,white)
    rect(x-6,y-46,10,8,'#1c58b4')
  }
  function equipment(x,y,tilt) {
    c.save()
    c.translate(x,y)
    c.rotate(tilt)
    if (event.name==='Javelin') {
      rect(-60,-2,124,4,ink)
      rect(-60,-2,113,2,gold)
      rect(-8,-2,19,4,'#f65439')
    } else if (event.name==='Discus') {
      rect(-14,-5,28,10,ink,5)
      rect(-12,-4,24,5,gold,2)
    } else {
      if (event.name==='Hammer' && phase!=='flight') {
        rect(0,-1,40,3,ink)
        c.translate(40,0)
      }
      dot(0,0,10,ink)
      dot(-2,-2,6,'#8aa7d2')
      dot(-4,-4,2,white)
    }
    c.restore()
  }
  function drawRace() {
    const scroll=distance*32
    const x=metres=>152+metres*32-scroll
    scene(scroll)
    const goal=x(event.race)
    if (goal<640) for (let i=0;i<18;i++) {
      rect(goal,294+10*i,20,10,white)
      rect(goal+(i%2)*10,294+10*i,10,10,ink)
    }
    const rx=x(rival)
    const lift=event.hurdles && rival<101 ? Math.max(0,Math.cos((rival-13.7)*Math.PI*2/9.14))*61 : 0
    athlete(clamp(rx,30,559),345-lift,'run',rival*1.95,true)
    if (rx<30 || rx>559) label((rx<30?'−':'+')+Math.abs(rival-distance).toFixed(0)+' m',clamp(rx,50,550),249,24,ink)
    if (event.hurdles) for(let i=0;i<10;i++) {
      const hx=x(13.7+9.14*i)
      if (hx>-25 && hx<625) { hurdle(hx,345); hurdle(hx,424) }
    }
    if (event.relay) {
      if (handoffs<3) {
        rect(x(target-9),385,288,85,'#56fbb48c')
        athlete(x(target),424,'ready',0)
      }
      rect(163,363,6,25,gold)
    }
    const y=424-78*Math.sin(Math.PI*jump/.72)
    athlete(152,y,phase==='ready'?'ready':penalty?'land':jump?'jump':'run',distance*1.95)
    label('YOU',152,y-98,23,mint)
    rect(20,66,560,10,ink,4)
    rect(20,66,560*Math.min(1,distance/event.race),10,mint,4)
  }
  function drawField() {
    const flying=phase==='flight' || (phase==='result' && result)
    const fraction=duration?flight/duration:0
    const travel=event.launch && flying ? range*fraction : 0
    const scroll=distance*32+travel*14
    const x=152-travel*14, line=152+board*32-scroll
    scene(scroll)
    if (!event.spin) {
      rect(line-160,385,160,84,'#4cf18e99')
      rect(line-7,384,10,86,white)
    }
    if (event.bar) {
      const barHeight=event.bar*(event.pole?32:76)
      rect(line+49,424-barHeight-24,7,barHeight+24,ink)
      rect(line+28,424-barHeight,64,6,gold)
      rect(line+78,415,260,37,'#325adc',5)
      rect(line+78,407,260,10,'#8bd3ff')
      if (event.pole && !flying) {
        c.save()
        c.translate(151,373)
        c.rotate(.26)
        rect(-68,-3,247,6,ink)
        rect(-68,-3,246,3,gold)
        c.restore()
      }
    } else if (!event.launch) {
      rect(line+10,385,620,84,'#ffcf79')
      for(let j=0;j<19;j++) rect(line+32*j,447,3,22,'#80432e')
    }
    const lift=flying && !event.launch ? height*4*fraction*(1-fraction)*(event.pole?32:76) : 0
    const pose=phase==='ready'?'ready':phase==='result'||phase==='landing'?'land':lift?'jump':event.launch?'throw':'run'
    athlete(x,424-lift,pose,(event.spin?time*11:distance*1.95))
    if (event.launch) {
      if (flying) {
        const vx=event.launch*power*Math.cos(radians(angle))
        const vy=event.launch*power*Math.sin(radians(angle))-9.81*flight
        const altitude=1.85+flight*(vy+4.905*flight)
        const scale=Math.min(21,255/(1.85+(event.launch*power*Math.sin(radians(angle)))**2/19.62))
        equipment(152,424-altitude*scale,-Math.atan2(vy,vx))
        rect(241,249,118,41,ink,8)
        label(travel.toFixed(1)+' m',300,271,30,gold)
      } else {
        equipment(139,352,phase==='aim'?-radians(angle):event.spin?time*10:-.14)
      }
    }
  }
  function draw() {
    if (phase==='menu') return drawMenu()
    if (event.race) drawRace()
    else drawField()
    rect(0,0,600,57,ink)
    label(event.name,138,29,34,white)
    label(event.race?time.toFixed(2)+' s':best?'PB '+best.toFixed(2)+' m':'Gold '+event.gold+' m',369,30,27,gold)
    button(474,9,115,36,white,'Events',25)
    rect(0,477,600,123,ink)
    if (phase==='result') {
      rect(69,112,462,165,'#101630f7',15)
      label(message,300,161,43,gold)
      label(result ? result.toFixed(2)+unit(event) : 'Try again',300,222,57,white)
      label(best?'Personal best  '+best.toFixed(2)+unit(event):'Gold target  '+event.gold+unit(event),300,510,28,white)
      button(15,537,275,48,white,'Events')
      button(310,537,275,48,mint,'Retry')
      return
    }
    let hint=prompt, right=event.launch?'Aim':event.relay?'Pass':event.hurdles||!event.race?'Jump':'Run'
    if (phase==='run') {
      if (event.race) {
        hint=event.hurdles && target-distance<5?'Jump now!':event.relay && handoffs<3 && target-distance<=9?'Pass now!':
          Math.max(0,Math.ceil(event.race-distance))+' m left'+(event.race===400 && !event.relay?'  ·  Energy '+Math.round(energy*100)+'%':'')
      } else if (!event.spin) hint=board-distance<=5?right+' now!':Math.ceil(board-distance)+' m to the line'
      else hint='Build power and tap Aim'
    }
    if (phase==='aim') {
      hint='Release near 45°    '+Math.round(angle)+'°'
      right='Throw'
    }
    if (phase==='landing') hint=hops===1?'Step now!':'Jump now!'
    if (phase==='flight') hint=event.triple && hops<3?'Tap Jump at landing':'In flight'
    rect(16,484,568,10,'#354071',4)
    if (phase==='aim') {
      rect(16+568*37/90,484,568*16/90,10,mint)
      rect(14+568*angle/90,480,6,18,white)
    } else rect(16,484,568*(phase==='landing'?landing/.43:speed),10,mint,4)
    label(hint,300,515,27,white)
    if (phase==='aim' || phase==='landing' || phase==='flight') {
      label(phase==='aim'?'Set angle':phase==='landing'?'Keep the rhythm':'',150,560,28,white)
      if (phase==='landing' && hops===1) right='Step'
      if (phase==='flight') return
    } else button(15,536,275,49,mint,event.spin?'Power':'Run')
    button(310,536,275,49,gold,right)
  }
  return {key,tap,draw,update}
}
