const routes=['Jump','Slide','Left','Right','Fork']
const actions={ArrowLeft:'Left',ArrowRight:'Right',ArrowUp:'Jump',ArrowDown:'Slide',' ':'Jump'}
const hair=[
  '....kkkkkk....','..kkrrrrrrkk..','.kroooooooork.','kroorrroorrrok',
  'krorrbbbbbrrrk','krbrbbbbrbbrrk','kbbbyyyyyybbbk','.kbyyrrrryybk.',
  '.kbbrrorrrbbk.','..kbrroorbbk..','...kbrorrbk...','....krrrbk....'
]
const vest=[
  '..kkttttkk..','.kvvtwwtvvk.','kvvvdttdvvvk','kppyyyyyyppk',
  '.kpyyywwypk.','.kpyywwyypk.','.kppywyvppk.','.kpppvvpppk.',
  '.kddddddddk.','.kyyyyyyyyk.','.kddkkkkddk.'
]
const dye={k:'#251e38',b:'#61263a',r:'#ab3a28',o:'#fa7b37',y:'#ffbe39',d:'#643654',
  w:'#fffaaf',p:'#692bb2',v:'#b56aff',t:'#29e7c7'}
const heart=['.rr.rr.','rwwrrrr','rwrrrrr','rrrrrrr','.rrrrr.','..rrr..','...r...']
const clamp=t=>Math.max(0,Math.min(1,t))
const turn=kind=>kind==='Left'?-1:kind==='Right'?1:0

export default function relic({c,rect,dot,label,sky,sprite,status,effect,score,end}) {
  let time=0, index=0, hearts=3, gems=0, kind='Jump', choice='', previous='', last=''
  let distance=0, due=30, pace=12, bank=0, flash=0, response=0, reward=''
  const points=()=>Math.floor(distance)+gems*25
  const correct=()=>kind==='Fork' ? !!turn(choice) : choice===kind
  function report(){
    status('Gate '+(index+1)+' · '+kind+' · '+hearts+' HP · '+points()+' pts')
  }
  report()
  function key(k) {
    const action=actions[k]
    if(!action || (choice===action && response>0)) return
    choice=action
    response=.58
    effect(action==='Jump'?'jump':action==='Slide'?'slide':'pass')
  }
  function update(dt) {
    time+=dt
    flash=Math.max(0,flash-dt)
    response=Math.max(0,response-dt)
    bank*=Math.exp(-dt*4.7)
    distance+=dt*pace
    if(distance<due) return
    const ok=correct()
    previous=kind
    last=choice
    flash=.55
    if(!ok) {
      hearts--
      effect('hurt')
      reward='−1 HP'
      if (!hearts) {
        report()
        return end('Run over · '+Math.floor(distance)+' m · '+points()+' pts',points())
      }
    } else if(kind==='Fork' && choice==='Left' && hearts<3) {
      hearts++
      reward='+1 HP'
      effect('power')
    } else {
      const collected=kind==='Fork' && choice==='Right'?5:1
      gems+=collected
      reward='+'+collected+' GEM'+(collected===1?'':'S')
      effect(collected===5?'power':'coin')
    }
    bank=kind==='Fork'?turn(choice):turn(kind)
    score(points())
    index++
    // Start with one of each obstacle. Forks are regularly spaced recovery points.
    if(index<5) kind=routes[index]
    else if(index%5===4) kind='Fork'
    else {
      const options=routes.slice(0,4).filter(r=>r!==kind)
      kind=options[Math.floor(Math.random()*options.length)]
    }
    choice=''
    response=0
    pace=Math.min(21,12+index*.31)
    due+=30
    report()
  }

  function poly(color,...xy) {
    c.fillStyle=color
    c.beginPath()
    c.moveTo(xy[0],xy[1])
    for(let i=2;i<xy.length;i+=2)c.lineTo(xy[i],xy[i+1])
    c.closePath()
    c.fill()
  }
  function line(color,size,x,y,u,v){
    c.strokeStyle=color
    c.lineWidth=size
    c.beginPath()
    c.moveTo(x,y)
    c.lineTo(u,v)
    c.stroke()
  }
  function gem(x,y,r) {
    poly('#12344d',x,y-r*1.35,x+r,y-r*.2,x,y+r*1.35,x-r,y-r*.2)
    poly('#0fbbc4',x,y-r*1.12,x+r*.76,y-r*.2,x,y+r*1.11,x-r*.76,y-r*.2)
    poly('#affff1',x,y-r*1.12,x,y+r*.3,x-r*.76,y-r*.2)
    poly('#4afde5',x,y-r*1.12,x+r*.76,y-r*.2,x,y)
  }

  function valley() {
    sky('#3facc6','#ffebad','#82d586','#0c877a')
    c.save()
    c.translate(-bank*65,0)
    dot(372,111,78,'#fff5ae60')
    dot(372,111,60,'#fff6b8')
    for(let i=-2;i<14;i++) {
      const x=i*57,h=114+Math.cos(i*3)*30
      poly('#87ba91',x-100,200,x,h,x+120,205)
      dot(x,161+Math.sin(i)*25,52,'#439c7f')
    }
    for(let i=0;i<8;i++) {
      const w=53+i*25, y=90+i*13
      rect(300-w/2,y,w,19,'#597761')
      rect(300-w/2,y,w*.63,16,'#9b9c62')
      rect(296-w/2,y-2,w+8,5,'#edc562')
      rect(294-i*2,y,12+i*4,5,'#ffea8b')
    }
    rect(266,86,68,10,'#28574c')
    rect(271,79,58,9,'#dba448')
    rect(278,73,44,6,'#ffe575')
    rect(280,94,40,34,'#1b4e49')
    for(const s of [-1,1]){
      rect(294+s*23,94,11,33,'#f6c665')
      rect(294+s*23,95,4,30,'#fff09a')
    }
    gem(300,109,9)
    for(let i=-3;i<19;i++){
      const x=i*40,h=172+Math.sin(i*9)*15
      rect(x,h,42,365,'#1c6856')
      dot(x+15,h,25,'#268055')
      dot(x+10,h-10,17,'#64b953')
      rect(x+20,h+44,10,240,'#134e4c')
    }
    for(const start of [0,114,425,585]) {
      rect(start,158,68,360,'#4ec5bb')
      for(let i=0;i<6;i++) {
        const x=start+i*11
        rect(x,156,9,320,i%2?'#8ef5d8':'#67ded5')
        rect(x,160+(time*165+i*86)%185,5,43,'#eeffeb')
        dot(x,344+Math.sin(i+time*7)*6,16,'#b0f6da')
      }
    }
    c.restore()
    rect(0,350,600,250,'#0c847b')
    for(let i=0;i<36;i++) rect(i*67%600,350+(i*41+time*87)%240,26,3,'#38bbb0')
  }

  // The bend starts at the next marker. Near the corner the camera follows the curve.
  function project(z,side=turn(kind)){
    const scale=8/(8+z), corner=Math.max(0,z-(due-distance))
    const x=300+side*scale*corner*24+bank*188*(1-scale)
    return {x,y:151+319*scale,s:scale}
  }
  function strip(a,b,l,r,color) {
    poly(color,a.x+l*a.s,a.y,a.x+r*a.s,a.y,b.x+r*b.s,b.y+1,b.x+l*b.s,b.y+1)
  }
  function paving(a,b,i) {
    strip(a,b,-235,235,'#254947')
    for(let j=0;j<3;j++) {
      const u=j*130-195
      strip(a,b,u+3,u+129,(i+j)%2?'#b4b272':'#a6a86d')
      strip(a,b,u+3,u+9,'#d2ca85')
      if((i+2*j)%4===0)strip(a,b,u+88,u+108,'#9e9d60')
    }
    for(const s of [-1,1]) {
      strip(a,b,s*198,s*228,i%2?'#386b50':'#4b7e53')
      strip(a,b,s*197,s*204,'#ffdb70')
      strip(a,b,s*211,s*222,i%3?'#a8c65d':'#ebb745')
    }
    line('#334c40',Math.max(1,4*a.s),a.x-231*a.s,a.y,a.x+231*a.s,a.y)
  }

  function foliage(sign) {
    c.save()
    c.scale(sign,1)
    for(let i=0;i<8;i++) {
      const dx=60*Math.cos(i*.41), h=-15-90*Math.sin(i*.4)
      const x=dx*.45+11, y=h*.7
      poly(i%2?'#14533d':'#246d42',0,0,x-14,y,dx,h,x+8,y+6)
      poly(i%2?'#72bf42':'#3e9e36',0,0,x-14,y,dx,h,x,y)
    }
    for(let i=0;i<4;i++)dot(i*4-12,-30-Math.sin(i)*9,5,i%2?'#ff8f30':'#f6dd59')
    c.restore()
  }
  function pillar() {
    rect(-26,-154,52,156,'#183f3b')
    rect(-21,-152,31,150,'#387052')
    rect(-16,-155,10,146,'#608d54')
    for(const y of [-148,-52,-23]) {
      rect(-36,y,72,22,'#154335')
      rect(-34,y+2,68,10,'#e99730')
      rect(-34,y+2,54,5,'#ffe278')
    }
    rect(-20,-124,40,64,'#163d3c')
    gem(0,-93,16)
    rect(-34,-168,68,20,'#43843c')
    rect(-23,-179,48,10,'#79bd3e')
    dot(23,-150,10,'#629e3a')
  }
  function marker(type,z) {
    const p=project(z), t=turn(type)
    c.save()
    c.translate(p.x,p.y)
    c.scale(p.s,p.s)
    if(type==='Slide') {
      for(const sign of [-1,1]){
        line('#321f28',52,sign*199,0,sign*221,-312)
        line('#71362b',32,sign*200,0,sign*212,-307)
        line('#bc6037',8,sign*195,-7,sign*202,-282)
      }
      for (const [size,color,dy] of [[68,'#321f28',0],[56,'#6f3927',-2],[18,'#a76531',-14],[13,'#72b735',-27]]) {
        line(color,size,-245,-128+dy,4,-100+dy)
        line(color,size,2,-100+dy,255,-121+dy)
      }
      for(let i=-4;i<=4;i++) {
        const x=i*47, y=-134-Math.abs(i)*5
        dot(x,y,19,'#338a43')
        dot(x-7,y-10,13,'#89ca38')
        if(Math.abs(i)>1) rect(x,y,5,71+i*7,'#427d2b')
      }
      for(const x of [-125,0,125]) {
        line('#ffd662',10,x-14,-110,x,-95)
        line('#ffd662',10,x,-95,x+14,-110)
      }
    } else if(type==='Jump') {
      for(const a of [-110,0,110]) {
        line('#fede4c',12,a-25,-35,a,-62)
        line('#fede4c',12,a,-62,a+25,-35)
      }
    } else if(t) {
      for(let i=0;i<3;i++){
        const x=(i-1)*125
        rect(x-7,-96,14,96,'#3c342a')
        rect(x-49,-152,98,93,'#273737',10)
        rect(x-43,-146,86,81,'#ffba26',7)
        for(const s of [-1,1]) line('#42302a',15,x-17*t,-106+s*30,x+16*t,-106)
      }
    } else {
      for(const sign of [-1,1]) {
        rect(sign*123-54,-151,108,103,'#12372e',9)
        rect(sign*123-46,-143,92,87,'#287062',6)
        if(sign<0) sprite(heart,{r:'#fc5467',w:'#fff'},-123,-100,9)
        else gem(123,-101,27)
      }
    }
    c.restore()
  }
  function path(){
    const near=due-distance
    const base=Math.floor((distance-2)/2)
    const gapStart=kind==='Jump'?due:previous==='Jump'?due-30:null
    for(let i=base+34;i>=base;i--){
      const z=2*i-distance
      const gap=gapStart!==null && (2*i===gapStart || 2*i===gapStart-2)
      const sides=kind==='Fork' && z>=near ? [-1,1]:[turn(kind)]
      for (const sign of sides) {
        const a=project(z+2,sign), b=project(z,sign)
        if(!gap) paving(a,b,i)
        else if(2*i===gapStart) {
          const bottom={...a,y:a.y+78*a.s}
          strip(a,bottom,-232,232,'#1c403f')
          strip(a,{...a,y:a.y+11*a.s},-232,232,'#f07331')
        }
        if(i%2===0 && !gap) {
          for(const side of [-1,1]){
            c.save()
            c.translate(a.x+side*268*a.s,a.y)
            c.scale(a.s,a.s)
            if(i%6===0) pillar()
            foliage(side)
            c.restore()
          }
        }
      }
      if (i*2===due && near>-.1) marker(kind,near)
    }
    // Gems trace the route at running height, rising over gaps and dipping under vines.
    for(let i=0;i<3;i++){
      const z=near-i*3
      if(z<.6)continue
      const p=project(z)
      const h=kind==='Jump'?195-i*31:kind==='Slide'?36:85
      gem(p.x,p.y-(h+Math.sin(time*5+i)*6)*p.s,18*p.s)
    }
  }

  function runner(){
    const phase=distance*1.38
    const stride=Math.sin(phase)
    const left=(due-distance)/pace
    const prep=clamp(1-left/.52), after=clamp((flash-.09)/.46)
    const quick=Math.sin(Math.PI*response/.58)
    const lift=Math.max(choice==='Jump'?Math.max(prep,quick*.62):0, last==='Jump'?after:0)
    const low=Math.max(choice==='Slide'?Math.max(prep,quick):0, last==='Slide'?after:0)
    const lean=turn(choice)*(.25+prep*.75)+bank
    const x=300+lean*45
    const jump=lift*(2-lift)*111
    const roll=clamp(low*3)
    c.save()
    c.translate(x,468)
    c.fillStyle='#1b292d69'
    c.beginPath()
    c.ellipse(0,0,52-jump*.15,14,0,0,Math.PI*2)
    c.fill()
    c.translate(0,-jump-3*Math.abs(stride))
    c.rotate(.19*lean)
    c.scale(1,1-roll*.6)
    c.translate(0,-70)
    for (const sign of [-1,1]) {
      const leg=stride*sign
      const knee=sign*(13+jump*.07)
      const sole=69-27*Math.max(0,leg)-jump*.14
      const foot=sign*16+leg*10+roll*sign*35
      line('#231b35',22,sign*11,-1,knee,29-leg*8)
      line('#4e258d',14,sign*11,0,knee,29-leg*8)
      line('#241933',19,knee,26-leg*8,foot,sole-7)
      line('#8f46ca',11,knee,26-leg*8,foot,sole-7)
      rect(foot-12,sole-19,24,21,'#2a1732',4)
      rect(foot-9,sole-16,18,12,'#a25136')
      rect(foot-8,sole-7,16,5,'#fbb746')
      const elbow=sign*(33+lift*16), hand=sign*(30+lift*32)
      line('#251e38',21,sign*18,-34,elbow,-8)
      line('#ad68ff',13,sign*18,-34,elbow,-8)
      line('#251e38',18,elbow,-10,hand,11+leg*20-lift*42)
      line('#d9844e',10,elbow,-10,hand,11+leg*20-lift*42)
      dot(hand,11+leg*20-lift*42,9,'#522838')
    }
    sprite(vest,dye,0,-18,5)
    sprite(hair,dye,0,-65,5)
    for(let i=0;i<7;i++) {
      const x=Math.sin(phase*.5+i*.29)*i*3.7-lean*i*4
      const y=-57+i*7
      rect(x-10,y,20,10,'#4b1a2d')
      rect(x-7,y,14,9,'#b7452b')
      rect(x-6,y,4,6,'#e36d34')
    }
    rect(-11,-63,22,8,'#ffc338')
    c.restore()
  }

  function draw(){
    valley()
    path()
    runner()
    if(flash>0) {
      const y=241-(.55-flash)*100
      label(reward,302,y+3,40,'#232241')
      label(reward,300,y,40,reward==='−1 HP'?'#ffbac9':'#ffe867')
    }
    rect(14,14,572,50,'#102f36ee',10)
    for(let i=0;i<3;i++)sprite(heart,{r:i<hearts?'#ff4662':'#50656c',w:i<hearts?'#fff9da':'#50656c'},49+i*45,39,5)
    gem(258,39,14)
    label(gems,319,40,33,'#aeffef')
    label(Math.floor(distance)+' M',497,40,34,'#ffe278')
    const hints={Jump:'↑  JUMP',Slide:'↓  SLIDE',Left:'←  TURN LEFT',Right:'TURN RIGHT  →',Fork:'←  HEALTH    GEMS  →'}
    const x=kind==='Fork'?94:148, w=600-x*2
    rect(x,508,w,78,correct()?'#125345f5':'#102537f5',13)
    label(hints[kind],300,539,35,correct()?'#abffbc':'#fff5d7')
    rect(x+18,564,w-36,9,'#42605c',5)
    rect(x+18,564,(w-36)*clamp((due-distance)/30),9,correct()?'#7df99c':'#ffca53',5)
  }
  return {draw,update,key,swipe:key,tap:()=>key(' '),instantSwipe:true,
    controls:{ArrowLeft:'←',ArrowUp:'Jump',ArrowDown:'Slide',ArrowRight:'→'}}
}
