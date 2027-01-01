const plumage={ k:'#1d2649',n:'#15407f',b:'#137ac2',t:'#11d6d6',m:'#80fff2',w:'#fffce7',
  a:'#fb9539',y:'#ffdc4b',r:'#d53a2b',g:'#68433c' }
const pilot=[
  '.......kkkkkkk.....',
  '.....kkmmtttttkk...',
  '....kmttttttttttk..',
  '...kttttkkyyyyyykk.',
  '...ktttkyywwawwayk.',
  '...kgggywwkkwwkkyk.',
  '...kyyyaawkkwwkkak.',
  '...kbbbgaywwawwygk.',
  '..ktttttggggggggykk',
  '..kbaaaaaawwwwaaaak',
  '.kbbrrrrraaawwwwkk.',
  'kbtttbbwwwwwwwwk...',
  'knnnbbbbbwwwwwk....',
  'kkk.knnnbbbbkk.....',
  '.......kkkkk.......'
]
const wing=['kkkkkkk...','kmmttttkk.','.ktttttttk','kmbbbbbttk','.kbbbbbbtk','..knnnnbk.','....kkkk..']
const star=['....k....','...kyk...','...kwk...','kkywwwykk','kyywwyyyk','.kyaayyk.','..kyyyk..','.kyakayk.','.kk...kk.']
const birdX=145

export default function puffwing({c,rect,dot,sky,label,sprite,status,effect,score,end}) {
  const gates=[{x:430,y:290,gap:110}]
  let y=300,vy=0,time=0,scroll=0,flying=false,passed=0,points=0,chain=0,flash=0
  status('Tap or press Space to flap')
  function flap() {
    if (!flying) status('0 gates · 0 pts')
    flying=true
    vy=-250
    effect('flap')
  }
  function update(dt) {
    time+=dt
    flash=Math.max(0,flash-dt)
    if (!flying) return
    // Integrate gravity exactly so the same tap rhythm works at different frame rates.
    y+=vy*dt+500*dt*dt
    vy+=1000*dt
    const dx=dt*Math.min(235,150+passed*3)
    scroll+=dx
    let hit=y<14 || y>586
    for(const gate of gates) {
      gate.x-=dx
      const distance=Math.abs(gate.x-birdX),offset=Math.abs(gate.y-y)
      if (Math.hypot(Math.max(0,distance-37),Math.max(0,gate.gap-offset))<14) hit=true
      if (!hit && !gate.passed && gate.x<=birdX) {
        gate.passed=true
        passed++
        chain=offset<=36?Math.min(5,chain+1):0
        points+=1+chain
        if (chain) flash=.52
        effect(chain?'coin':'on')
        score(points)
        status(passed+(passed===1?' gate':' gates')+' · '+points+' pts')
      }
    }
    if (hit) {
      effect('hurt')
      return end('Flight over · '+points+' pts',points)
    }
    if (gates[0].x< -42) gates.shift()
    const last=gates.at(-1)
    if (last.x<380) {
      const next=last.y+(Math.random()-.5)*Math.min(260,154+passed*5)
      gates.push({x:last.x+270,y:Math.max(160,Math.min(440,next)),gap:Math.max(76,110-passed*1.5)})
    }
  }

  function cloud(x,y,scale) {
    c.save()
    c.translate(x,y)
    c.scale(scale,scale)
    for(const [a,b,w] of [[-55,0,110],[-39,-9,72],[-19,-20,29],[14,-14,22]]) {
      rect(a,b,w,11,'#fff6de')
    }
    rect(-48,7,86,7,'#e3e5fa')
    rect(-17,14,41,4,'#e3e5fa')
    c.restore()
  }
  function island(x,y,size) {
    c.save()
    c.translate(x,y)
    c.scale(size,size)
    for(let i=0;i<7;i++) {
      rect(-60+i*7,i*9,120-i*14,10,'#786ca9')
      rect(-60+i*7,i*9,78-i*10,10,'#aa91bd')
    }
    rect(-60,-7,120,13,'#4f9da5')
    rect(-55,-12,99,10,'#92dcae')
    rect(-24,-19,54,9,'#a27ba0')
    for(const a of [-20,-2,16]) {
      rect(a,-50,10,32,'#e3b6a7')
      rect(a,-50,4,32,'#ffe3b2')
    }
    rect(-28,-55,60,7,'#f5c79b')
    for(let i=0;i<4;i++) rect(-30+i*7,-60-i*5,64-i*14,5,'#8b729f')
    for(const a of [-46,42]) {
      rect(a,-31,5,20,'#7e6690')
      dot(a,-34,11,'#55aca3')
      dot(a-4,-40,7,'#a7e7ab')
    }
    c.restore()
  }
  function landscape() {
    sky('#3866bc','#69cde6','#ffcf9d','#ed8d94')
    dot(286,170,92,'#ffe49635')
    dot(286,170,75,'#fff09455')
    dot(286,170,62,'#fff4b9')
    for(let i=0;i<7;i++) {
      const x=(i*293+810-(scroll*.13+time*6)%810)%810-105
      cloud(x,89+i*71%341,.5+(i%3)*.35)
    }
    for(let i=0;i<4;i++) {
      const x=(i*210+900-scroll*.31%840)%840-105
      island(x,390+Math.sin(i*7+time*.8)*9+i*107%122,.55+i%3*.25)
    }
    for(let i=0;i<10;i++) {
      const x=(i*95+950-scroll*.48%950)%950-155
      cloud(x,563+Math.sin(i*5)*34,2.3)
    }
  }
  function column(x,edge,sign) {
    c.save()
    c.translate(Math.round(x),Math.round(edge))
    c.scale(1,sign)
    const height=sign>0?600-edge:edge
    rect(-29,12,58,height,'#222550')
    rect(-25,15,50,height,'#625582')
    rect(-23,16,10,height,'#9387b4')
    rect(12,16,11,height,'#423d74')
    rect(-8,24,15,height,'#363464')
    for(let i=57;i<height;i+=64) {
      rect(-25,i,50,5,'#352955')
      rect(-25,i+5,50,3,'#9480a3')
      rect(-3,i+23,5,18,'#49e5d2')
    }
    rect(-37,0,74,29,'#231e4a',4)
    rect(-33,4,66,21,'#e08339')
    rect(-33,4,66,6,'#fff5a9')
    rect(-29,10,58,6,'#ffcb54')
    rect(-31,29,62,8,'#2b214b')
    rect(-27,29,54,4,'#ffca69')
    c.translate(0,22)
    c.rotate(Math.PI/4)
    rect(-15,-15,30,30,'#2b214b')
    rect(-12,-12,24,24,'#ffc363')
    rect(-9,-9,18,18,'#09688c')
    rect(-8,-8,13,13,'#13e2d5')
    rect(-7,-7,6,6,'#dcfff7')
    c.restore()
  }
  function swallow() {
    const angle=flying?Math.min(.95,vy/570):0
    c.save()
    c.translate(birdX,y+(flying?0:Math.sin(time*5)*6))
    c.rotate(angle)
    for(let i=11;i>0;i--) {
      const h=4+Math.round(Math.sin(time*17+i*.63)*4)
      rect(-11-i*3,h,4,9,'#b2393f')
      rect(-11-i*3,h,4,6,'#ff7934')
    }
    sprite(pilot,plumage,0,0,3)
    c.translate(-6,4)
    c.rotate(flying?Math.max(-.64,Math.min(.99,-vy/240)):Math.sin(time*9)*.65)
    sprite(wing,plumage,-14,-2,3)
    c.restore()
  }
  function draw() {
    landscape()
    for(const g of gates) {
      column(g.x,g.y-g.gap,-1)
      column(g.x,g.y+g.gap,1)
      if (!g.passed) {
        dot(g.x,g.y,24+Math.sin(time*6)*3,'#ffec776c')
        sprite(star,plumage,g.x,g.y,4)
      }
    }
    swallow()
    if(flash) {
      const r=54-flash*85
      for(let i=0;i<8;i++) {
        const a=i*Math.PI/4
        rect(birdX-r*1.4+r*Math.cos(a),y+r*Math.sin(a),6,6,'#ffec72')
      }
      label('+'+chain,birdX+11,y-34-r*.5,30,'#463055')
    }
    rect(193,16,214,51,'#212448ea',12)
    label(points,248,43,42)
    rect(295,27,3,29,'#6c6c88')
    sprite(star,plumage,325,41,3)
    label('×'+chain,368,43,33,'#ffe778')
    if(!flying) {
      rect(132,472,336,55,'#1a2148e8',10)
      label('Tap or Space to flap',300,501,35,'#fff7bf')
    }
  }
  return {draw,update,tap:flap,key(k){if(k===' ' || k==='ArrowUp') flap()},controls:{' ':'Flap'}}
}
