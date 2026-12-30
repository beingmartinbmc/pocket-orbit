const fox = [
  '.........k......k..',
  '.........ko....ok..',
  '.........kwo..owk..',
  '.........krrooork..',
  '........kooooooook.',
  '........kooowokook.',
  '.......kokoooowokk.',
  '.......koowwwwwwwk.',
  '........kwwwwwwwk..',
  '.....ttttbbbbbbk...',
  '...tb..koottwwk....',
  '..bb..kooooowkk....',
  '.....krrrwwwk......',
  '......kkkkkk.......'
]
const tail = [
  '.kkk.....',
  'kwwwkk...',
  'kwwwookk.',
  '.kwoooook',
  '..kroooor',
  '...krrrok',
  '....kkkk.'
]
const slime = [
  '.....kkkkk.....',
  '...kkpppppkk...',
  '..kplllllllpk..',
  '.kplwwllllllpk.',
  '.kplllkllkllpk.',
  'kplllwkllkwllpk',
  'kplllllkkllllpk',
  '.kpppppppppppk.',
  '..kkkkkkkkkkk..'
]
const wasp = [
  '..wcc.....ccw..',
  '...wwc...cww...',
  '....wckkkcw....',
  '...kkyykyykk...',
  '..kwkkwywkkwk..',
  'kkyyykkykkyyykk',
  '..kookoyokook..',
  '...kkkyyykkk...',
  '......kkk......'
]
const star = ['...y...', '..yyy..','yyyyyyy','.yyyyy.', '..yyy..','.yy.yy.','.y...y.']
const palette = {
  k:'#311936',o:'#ff8924',r:'#d24b25',w:'#fff5dc',t:'#28f2d8',b:'#007f96',
  p:'#8b39ba',l:'#eb8dfc',y:'#fff066',c:'#7cdfef'
}
// Platform width, height from the top, gap to the next ledge, and encounter.
// Even the last climb fits the normal jump without needing an enemy bounce.
const worlds = [
  {
    name:'Clover Falls',
    sky:['#208ae4','#86dcff','#ecfff5'], ridges:['#79bfed','#4594c8','#23799b'],
    turf:['#d5ff57','#65d72e','#138553','#0e504d'], rock:['#ce8349','#ac5734','#7c3c3d','#45294a'],
    path:[[385,452,68,'star'],[235,412,76],[355,365,68,'slime'],[192,417,84],[385,452,75,'camp'],
      [202,395,88],[351,343,81,'slime'],[174,422,90],[280,371,77],[320,328,0]]
  },
  {
    name:'Ember Glade',
    sky:['#9455ce','#ff997e','#ffe09e'], ridges:['#d77a99','#a14e83','#653e80'],
    turf:['#fff593','#ffbc31','#e7592c','#8f2948'], rock:['#eb895a','#b95056','#79355a','#44224a'],
    path:[[352,460,84,'star'],[184,399,102],[341,338,74,'wasp'],[168,422,91],[156,373,92],[365,315,97,'camp'],
      [206,380,93],[332,443,91,'slime'],[172,379,106],[360,328,84,'wasp'],[317,372,0]]
  },
  {
    name:'Moonfrost Peak',
    sky:['#160f54','#684aba','#71d8f5'], ridges:['#8072ce','#494096','#272863'],
    turf:['#ffffff','#8cf6ff','#389cde','#343089'], rock:['#8f9cd7','#6364af','#48438a','#30225c'],
    path:[[354,458,90,'star'],[190,393,101],[157,323,107],[348,389,94,'slime'],[351,333,98,'wasp'],
      [152,416,106],[353,460,106,'camp'],[165,386,98],[174,310,102],[348,397,100,'wasp'],
      [363,339,114,'slime'],[156,403,102],[310,325,0]]
  }
]
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(n,hi))
const sin=Math.sin

export default function hop({c,rect,dot,sky,sprite,label,keys,effect,status,end,score}) {
  let x, y, vy, facing, camera, grounded, grace, queued, invulnerable, checkpoint
  let level=0, time=0, lives=3, points=0, shield=false, clear=0
  let world, islands, width, finish, coins, enemies, blocks, particles
  function spawn() {
    x=checkpoint.left+58
    y=checkpoint.top
    facing=1
    vy=queued=0
    grace=.11
    invulnerable=0
    grounded=true
    camera=Math.max(0,x-180)
  }
  function enter() {
    world=worlds[level]
    clear=0
    width=0
    coins=[]
    enemies=[]
    particles=[]
    blocks=[]
    islands=world.path.map(([w,top,gap,kind])=>{
      const left=width, center=left+w/2
      width+=w+gap
      if (kind==='star'||kind==='camp') blocks.push({x:center,y:top-143,used:false,bump:0})
      if (kind==='slime'||kind==='wasp') {
        enemies.push({kind,center,top,x:center,y:top})
      }
      if (gap) {
        for (let n=-1;n<=1;n++) coins.push({x:left+w+gap/2+46*n,y:top-130+24*n*n})
      }
      if (!kind) coins.push({x:center,y:top-30})
      return {left,top,w,kind}
    })
    finish=width-100
    checkpoint=islands[0]
    spawn()
  }
  enter()
  function reward(amount,sound) {
    points+=amount
    score(points)
    effect?.(sound)
  }
  function burst(px,py,color) {
    for (let i=0;i<10;i++) {
      const a=i*Math.PI/5
      particles.push({x:px,y:py,dx:Math.cos(a)*135,dy:sin(a)*145-90,color,life:.44})
    }
  }
  function hurt(fell) {
    effect?.('hurt')
    if (!fell && shield) {
      shield=false
      invulnerable=1.5
      vy=-340
      grounded=false
      burst(x,y-22,'#aaffff')
      return
    }
    shield=false
    if (--lives===0) return end('Out of lives · '+points,points)
    spawn()
  }
  function jump() { queued=.14 }
  function update(dt) {
    time+=dt
    for (const p of particles) {
      p.x+=p.dx*dt
      p.y+=p.dy*dt
      p.dy+=550*dt
      p.life-=dt
    }
    particles=particles.filter(p=>p.life>0)
    if (clear>0) {
      clear-=dt
      if (clear>0) return
      if (level===worlds.length-1) return end('All flags raised! · '+points,points)
      lives=Math.min(lives+1,3)
      level++
      enter()
      return
    }
    invulnerable-=dt
    if (grounded) grace=.11
    else grace-=dt
    if (queued>0 && grace>0) {
      vy=-640
      queued=grace=0
      effect?.('jump')
    }
    queued-=dt
    const dir=keys.has('ArrowRight')-keys.has('ArrowLeft')
    if (dir) facing=dir
    x=clamp(x+dir*254*dt,24,width-24)
    const oldY=y
    y+=vy*dt+750*dt*dt
    vy+=1500*dt
    grounded=false
    for (const b of blocks) {
      b.bump=Math.max(0,b.bump-dt)
      if (Math.abs(x-b.x)>36) continue
      if (oldY<=b.y-22 && y>=b.y-22 && vy>=0) {
        y=b.y-22
        grounded=true
        vy=0
      } else if (oldY-43>=b.y+22 && y-43<=b.y+22 && vy<0) {
        y=b.y+65
        vy=0
        b.bump=.22
        if (!b.used) {
          b.used=true
          shield=true
          burst(b.x,b.y-20,'#deffff')
          reward(150,'power')
        }
      }
    }
    if (vy>=0) {
      for (const island of islands) {
        const {left,top,w,kind}=island
        if (x+13<left || x-13>left+w || oldY>top || y<top) continue
        y=top
        grounded=true
        vy=0
        if (kind==='camp' && checkpoint!==island) {
          checkpoint=island
          burst(left+44,top-80,'#6affd7')
          reward(75,'power')
        }
      }
    }
    if (y>640) return hurt(true)
    for (let i=enemies.length-1;i>=0;i--) {
      const e=enemies[i]
      e.x=e.center+sin(time*1.75+e.center)*46
      e.y=e.top-(e.kind==='wasp'?43+sin(time*3)*16:0)
      if (Math.abs(e.x-x)>32 || y<e.y-27 || y>e.y+39 || invulnerable>0) continue
      if (oldY<=e.y-22 && vy>0) {
        enemies.splice(i,1)
        y=e.y-27
        grounded=false
        vy=-510
        burst(e.x,e.y-18,'#ffd7fc')
        reward(100,'stomp')
      } else return hurt(false)
    }
    for (let i=coins.length-1;i>=0;i--) {
      const coin=coins[i]
      if (Math.abs(x-coin.x)<26 && Math.abs(y-22-coin.y)<34) {
        coins.splice(i,1)
        burst(coin.x,coin.y,'#fff197')
        reward(25,'coin')
      }
    }
    camera=clamp(x-180,0,width-600)
    if (x>=finish && grounded) {
      clear=1.5
      burst(finish,y-145,'#ffef87')
      reward(lives*200,'warp')
    }
  }

  function backdrop() {
    sky(...world.sky)
    const sun=level===2?'#dcfcff':'#fff8ba'
    dot(468,121,77,sun+'22')
    dot(468,121,59,sun+'44')
    dot(468,121,47,sun)
    if (level===2) {
      for (let i=0;i<65;i++) rect(i*37%600,i*79%238,2,2,'#daf9ff')
      dot(458,134,11,'#bae0fc')
      dot(486,113,7,'#bae0fc')
    }
    for (let i=0;i<7;i++) {
      const u=(i*154+1200-camera*.10-time*4)%1080-196, v=91+i%4*46
      const color=level===2?'#9f8eea':level===1?'#ffe8af':'#edffff'
      rect(u,v,171,7,color)
      rect(u+23,v-9,129,10,color)
      rect(u+38,v-21,84,14,color)
      rect(u+52,v-34,42,14,color)
      rect(u+28,v+7,113,5,color+'99')
      rect(u+166,v-11,36,5,color+'bb')
    }
    world.ridges.forEach((color,i)=>{
      const offset=Math.floor(camera*(.14+i*.16)/6)
      for (let j=0;j<=100;j++) {
        const a=offset+j
        const p=Math.abs((a+i*16)%58-29)
        const h=173+93*i+Math.floor((p*5+sin(a*.43)*7+sin(a*2)*3)/5)*5
        rect(j*6,h,6,600-h,color)
        if (i<2 && p<9) rect(j*6,h,6,(9-p)*4+6,'#ffffff96')
        else if (i===2 && a%3===0) {
          rect(j*6,h-25,5,29,color)
          rect(j*6-6,h-15,17,18,color)
          rect(j*6-12,h-3,29,19,color)
        }
      }
    })
    for (let i=0;i<26;i++) {
      const px=(12000+i*137-camera*.54-time*12)%620
      rect(px,(time*(17+i%4*7)+i*163)%600,5,5,level===1?'#ffcc72':'#ffffffb0')
    }
  }
  function tree(tx,ty) {
    const {turf}=world
    rect(tx-10,ty-91,21,91,'#5c3646')
    rect(tx-6,ty-91,7,91,'#a25b48')
    for (const [dx,dy] of [[-32,-81],[21,-90],[-9,-115]]) {
      for (let row=-4;row<=4;row++) {
        const w=40-row*row*1.6
        rect(tx+dx-w,ty+dy+row*7,w*2,7,turf[row<-3?0:row<0?1:row<3?2:3])
      }
      rect(tx+dx-14,ty+dy-17,9,6,'#fff7b3')
      rect(tx+dx+6,ty+dy-9,8,7,'#fff7b3')
    }
  }
  function terrain({left,top,w,kind}) {
    const {turf,rock}=world
    if (w>300 && kind!=='camp') tree(left+w-75,top)
    if (!kind && w>160 && level===0) {
      rect(left+35,top+48,39,600,'#4ecff7')
      for (let i=0;i<6;i++) {
        const offset=(time*220+57*i)%260
        rect(left+36+i*6,top+52+offset,4,52,'#bdffff')
      }
    }
    rect(left,top+11,w,68,rock[3])
    rect(left+19,top+79,w-38,25,rock[3])
    rect(left+47,top+104,w-94,15,rock[3])
    for (let j=0;j<4;j++) {
      const inset=j*j*4
      for (let i=left+inset;i<left+w-inset-20;i+=22) {
        const py=top+21+j*20
        rect(i,py,21,19,rock[(i+j)%2+j%3])
        rect(i+2,py+2,13,4,'#ffffff25')
        rect(i+16,py+10,4,8,'#1f173737')
      }
    }
    rect(left,top,w,23,turf[3])
    for (let i=0;i<w-13;i+=14) {
      rect(left+i,top+10,13,12+i%17,turf[2])
      rect(left+i+3,top+7,10,8+i%12,turf[1])
      if (i%5===0) {
        rect(left+i+3,top-10,4,14,turf[2])
        rect(left+i,top-14,11,7,level===1?'#fc5774':'#fff5da')
        rect(left+i+4,top-13,4,5,'#ffab17')
      }
    }
    rect(left,top,w,12,turf[1])
    rect(left,top,w,5,turf[0])
  }
  function flag(px,py,raised,high) {
    rect(px-4,py,8,high,'#3a2353')
    rect(px-2,py,3,high,'#ffd49e')
    dot(px,py,8,'#ffcf38')
    const tint=raised?'#22e59c':'#f42f65'
    for(let i=0;i<10;i++) rect(px+4+i*6,py+8+3*sin(i*.55-time*6),6,32,tint)
    sprite(star,palette,px+31,py+23,3)
  }
  function draw() {
    backdrop()
    c.save()
    c.translate(-Math.round(camera),0)
    for (const island of islands) {
      if (island.left+island.w<camera || island.left>camera+600) continue
      terrain(island)
      if (island.kind==='camp') flag(island.left+43,island.top-96,island===checkpoint,96)
    }
    flag(finish,islands.at(-1).top-152,clear>0,152)
    for (const b of blocks) {
      const py=b.y-13*sin(b.bump*Math.PI/.22)
      rect(b.x-23,py-23,46,46,'#392150',6)
      rect(b.x-20,py-20,40,40,b.used?'#805777':'#df661a',4)
      rect(b.x-20,py-20,40,33,b.used?'#a87996':'#ffae21',4)
      rect(b.x-17,py-19,34,4,b.used?'#cca6b9':'#fff7ac')
      if (!b.used) sprite(star,palette,b.x,py-1,4)
    }
    for (const coin of coins) {
      if (coin.x<camera-20 || coin.x>camera+620) continue
      const py=coin.y+3*sin(time*4+coin.x)
      const cw=4+9*Math.abs(Math.cos(time*3+coin.x*.01))
      rect(coin.x-cw,py-14,cw*2,28,'#b95019',6)
      rect(coin.x-cw+2,py-13,cw*2-4,23,'#ffcf19',5)
      rect(coin.x-2,py-10,4,15,'#fffbab')
    }
    for (const e of enemies) {
      if (Math.abs(e.x-camera-300)>340) continue
      const flying=e.kind==='wasp'
      if (flying) {
        rect(e.x-31,e.y-22+7*sin(time*32),62,5,'#bbfbff')
      }
      sprite(flying?wasp:slime,palette,e.x,e.y-14,3)
    }
    for (const p of particles) rect(p.x,p.y,5,5,p.color)
    c.translate(Math.round(x),Math.round(y))
    c.scale(facing,1)
    if (shield) {
      dot(0,-23,39,'#c7ffffaf')
      dot(0,-23,35,'#22d8f399')
      rect(-22,-49,10,5,'#ffffff')
    }
    if (invulnerable>0) c.globalAlpha=.55+.35*sin(time*26)
    const running=keys.has('ArrowLeft') || keys.has('ArrowRight')
    const step=grounded?(running?Math.round(sin(time*24)*4):0):6
    sprite(tail,palette,-24,-17+4*sin(time*9),3)
    sprite(fox,palette,-7,-25+Math.abs(step)*.42,3)
    rect(-11-step,-7,10,7,palette.k)
    rect(4+step,-7,10,7,palette.k)
    c.restore()
    rect(12,12,576,42,'#161a40ea',11)
    label((level+1)+' / 3   '+world.name,140,34,27)
    for (let i=0;i<3;i++) {
      const tint=i<lives?'#ff718c':'#4a456e'
      const px=294+i*30
      rect(px,24,8,6,tint)
      rect(px+12,24,8,6,tint)
      rect(px,29,20,8,tint)
      rect(px+4,37,12,4,tint)
      rect(px+8,41,4,4,tint)
    }
    label(points+' PTS',495,34,29,'#ffec76')
    if (clear>0) {
      rect(80,207,440,90,'#1d143ade',14)
      label(world.name+' clear!',300,239,41)
      label('+'+lives*200+' points',300,275,27,'#f9eb7a')
    }
    status(world.name+' · '+points+' points · '+(lives===1?'1 life':lives+' lives')+(shield?' · Shield':''))
  }
  return {
    controls:{ ArrowLeft:'←', ArrowRight:'→', ' ':'Jump' },
    key(key) { if (key==='ArrowUp'||key===' ') jump() },
    tap:jump, update, draw
  }
}
