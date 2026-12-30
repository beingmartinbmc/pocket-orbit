const runner = [
  '....c..cc....',
  '...cccccctc..',
  '..ctttttttc..',
  '...ttttttt...',
  '...sbbbbbs...',
  '..yyyyyyyyy..',
  '..yoorrrroy..',
  '.yyowwwwwooy.',
  '.ysorororosyy',
  'ss.orrrrro.ss',
  '...yoooooy...',
  '...bbbbbbb...',
  '...pbb.bbp...'
]
const sliding = [
  '..ccccc.....',
  '.ctttttc....',
  '..sbbbs.....',
  '.yyyyyyybbbw',
  'yoorrrroyppw',
  'ssorrrrosbbb',
  '..oooooobbww'
]
const palette = {
  c:'#6cffff',t:'#00bfc9',b:'#180d37',s:'#ae5838',y:'#ffe550',o:'#f78624',
  r:'#c84128',w:'#fff6e5',p:'#692ca0'
}
const train = [
  '...ppppppppp...',
  '..ppppwwwpppp..',
  '.wwwwwwwwwwwww.',
  '.wbbbbbbbbbbbw.',
  'wbbccctbbbbbbbw',
  'wbccttbbbbbcbbw',
  'wbcttbbbbbccbbw',
  'pbbbbbbbbbbbbbp',
  'ppppppppppppppp',
  'pwwwpbbbbbpwwwp',
  'prrrpbbbbbprrrp',
  '.ppppppppppppp.',
  '..bbbbbbbbbbb..',
  '..bbb.....bbb..'
]
const arrow = ['..x..','.xxx.','xx.xx']

export default function neonRush({rect,dot,sky,label,sprite,status,tone,end}) {
  let meters=0, lane=0, target=0, jump=0, slide=0, coins=0, sparkle=0
  let rows=[], next=46, count=0
  function populate() {
    while (next < meters+170) {
      const safe = Math.floor(Math.random()*3)-1
      // Full-width hurdles alternate with lanes that can always be crossed on foot.
      const hurdle = count%4===1 ? 'jump' : count%4===3 ? 'slide' : null
      const trainLane = count===0 ? 0 : safe===1 ? -1 : safe+1
      for (let side=-1; side<=1; side++) {
        const type = hurdle || (side===trainLane || (count>5 && side!==safe) ? 'train' : null)
        if (type) rows.push({z:next, side, type})
      }
      for (let j=1; j<=3; j++) rows.push({z:next+j*7, side:safe, type:'coin'})
      count++
      next+=37
    }
  }
  populate()
  function key(input) {
    if (input==='ArrowLeft') target=Math.max(-1,target-1)
    if (input==='ArrowRight') target=Math.min(1,target+1)
    if ((input==='ArrowUp'||input===' ') && !jump) {
      slide=0
      jump=.82
      tone(280,680,.18)
    }
    if (input==='ArrowDown' && !slide) {
      jump=0
      slide=.7
      tone(420,155,.13)
    }
  }
  const height = () => 137*Math.sin(Math.PI*jump/.82)
  const points = () => Math.floor(meters)+coins*25
  function update(dt) {
    meters+=dt*Math.min(34,16+meters/100)
    lane+=Math.max(-dt*8,Math.min(dt*8,target-lane))
    slide=Math.max(0,slide-dt)
    jump=Math.max(0,jump-dt)
    sparkle=Math.max(0,sparkle-dt)
    rows=rows.filter(item=>!item.done && item.z>meters-8)
    populate()
    for (const item of rows) {
      if (Math.abs(item.side-lane)>.53 || Math.abs(item.z-meters)>1.35) continue
      if (item.type==='coin') {
        item.done=true
        coins++
        sparkle=.24
        tone(800,1400)
      } else if (item.type==='train' || (item.type==='jump' && height()<47) || (item.type==='slide' && !slide)) {
        return end('Game over · '+points()+' pts', points())
      }
    }
  }
  const scale = d => 36/(36+d)
  const ground = k => 155+354*k
  function city() {
    sky('#321161','#f74192','#ffa366')
    dot(300,152,65,'#ffbe62')
    for (let y=154; y<214; y+=9) rect(234,y,132,3,'#ff8968')
    for (let i=0; i<20; i++) {
      const x=i*30, h=30+(i*67)%74+Math.abs(i-10)*8
      rect(x,220-h,30,h,'#422380')
      rect(x+12,204-h,3,18,'#fb65bc')
      for (let j=0;j<h-10;j+=13) rect(x+6,228-h+j,17,4,j%2?'#6c67bf':'#e059c0')
    }
    rect(0,216,600,384,'#1e1047')
    for (let y=216;y<601;y+=4) {
      const k=(y-155)/354, w=178*k
      const z=meters+36*(1/k-1)
      const seam=z%4<.35
      rect(300-1.5*w,y,3*w,4.5,seam?'#42206a':'#311866')
      for (let i=-1;i<=1;i++) {
        for (const edge of [-.36,.36]) rect(300+(i+edge)*w,y,6*k,4.5,'#654699')
      }
      for (const edge of [-1.5,-.5,.5,1.5]) {
        rect(300+edge*w-4*k,y,8*k,4.5,Math.abs(edge)>1?'#fb57d8':z%7<4?'#51ecff':'#7052b6')
      }
    }
    for (let i=7;i>=0;i--) {
      const k=scale(13+i*20-meters%20), y=ground(k)
      for (const sign of [-1,1]) {
        const x=300+sign*292*k
        rect(x-8*k,y-206*k,k*16,k*206,'#8b43d0')
        rect(x-5*k,y-201*k,k*10,k*157,'#42e7ff')
        rect(x-17*k,y-212*k,k*34,k*10,'#ff6ce8')
      }
    }
  }
  function obstacle(item) {
    const k=scale(item.z-meters), x=300+item.side*178*k, y=ground(k)
    if (item.type==='coin') {
      const cy=y-58*k
      dot(x,cy,23*k,'#f78327')
      dot(x,cy-3*k,19*k,'#ffdb23')
      rect(x-4*k,cy-14*k,8*k,21*k,'#fff6ae')
    } else if (item.type==='train') {
      sprite(train,palette,x,y-70*k,10*k)
    } else {
      const high=item.type==='slide', color=high?'#f03a9c':'#ff781c'
      for (const sign of [-1,1]) rect(x+sign*76*k-6*k,y-147*k,12*k,147*k,'#161338')
      const top=y-(high?163:52)*k
      rect(x-83*k,top,166*k,(high?92:52)*k,color)
      rect(x-83*k,top,166*k,6*k,high?'#ffa3e3':'#ffd650')
      for (const a of [-1,0,1]) sprite(high?arrow.slice().reverse():arrow,{x:'#fff'},x+48*k*a,top+(high?47:28)*k,8*k)
    }
  }
  function draw() {
    city()
    for (let i=rows.length-1;i>=0;i--) if (!rows[i].done) obstacle(rows[i])
    const x=300+lane*178, y=509-height()
    rect(x-46,497,92,17,'#100828a6',8)
    if (slide) sprite(sliding,palette,x,y-28,8)
    else {
      for (const sign of [-1,1]) {
        const stride=jump ? sign*8 : 9*Math.sin(meters*1.5)*sign
        rect(x+sign*15-8,y-36,16,27+stride,'#1c113e')
        rect(x+sign*15-11,y-15+stride,22,12,'#ff5098')
        rect(x+sign*15-11,y-7+stride,22,5,'#ffe2dd')
      }
      sprite(runner,palette,x,y-80,7)
    }
    if (sparkle>0) label('+25',x,y-170+sparkle*80,33,'#ffec89')
    rect(15,16,163,42,'#160b34df',9)
    label(Math.floor(meters)+' M',96,38,32)
    rect(475,16,110,42,'#160b34df',9)
    dot(500,37,11,'#ffd342')
    label(coins,543,38,31,'#ffeb77')
    status(points()+' pts · '+coins+' coins')
  }
  return {draw, update, key, swipe:key, controls:{ArrowLeft:'←',ArrowUp:'Jump',ArrowDown:'Slide',ArrowRight:'→'}}
}
