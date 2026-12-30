// Distance is relative to a player's own start. 51–56 are the private home lane.
const track = []
for (let x=1; x<=5; x++) track.push([x,6])
for (let y=5; y>=0; y--) track.push([6,y])
track.push([7,0],[8,0])
for (let i=0; i<39; i++) {
  const [x,y] = track[i]
  track.push([14-y,x])
}
const safe = i => i%13===0 || i%13===8
const square = (side, distance) => (side*26+distance)%52
const colors = ['#ee4262','#3674ec']
const initial = () => Array(4).fill(-1)
export function moves(pawns, roll) {
  return pawns.flatMap((step,i) => (step<0 ? roll===6 : step+roll<=56) ? [i] : [])
}
function targets(distance, opponent) {
  if (distance>=51 || safe(distance)) return []
  return opponent.filter(p => p>=0 && p<51 && square(1,p)===distance)
}
export function choosePawn(pawns, opponent, roll) {
  // Reward real progress and captures, then discount exposed squares within one roll.
  function danger(d) {
    if (d<0 || d>=51 || safe(d)) return 0
    const from = square(1,d)
    return opponent.some(p => p>=0 && p<from && from-p<=6) ? 12+d/2 : 0
  }
  function rank(i) {
    const current=pawns[i], next=current<0 ? 0 : current+roll
    const capture = targets(next,opponent).reduce((sum,d) => sum+45+d,0)
    const progress = next===56 ? 100 : current<0 ? 24 : next>=51 && current<51 ? 35 : next/6
    return capture+progress+danger(current)-danger(next)+(next<51 && safe(next) ? 8 : 0)
  }
  return moves(pawns,roll).sort((a,b)=>rank(b)-rank(a))[0]
}
export default function ludo({c,rect,dot,label,status,effect,end}, solo) {
  const teams=[initial(),initial()]
  const names=['Red',solo?'Computer':'Blue']
  let turn=0, roll=0, last=0, note='', valid=[], cursor=-1
  const unit=34, left=45, top=12
  const point = ([x,y]) => [left+(x+.5)*unit,top+(y+.5)*unit]
  function position(side,i) {
    const d=teams[side][i]
    if (d<0) return point([1.5+i%2*2+side*9,1.5+Math.floor(i/2)*2+side*9])
    if (d>=51) return point([side===0?d-50:64-d,7])
    return point(track[square(side,d)])
  }
  function announce() {
    const action = roll ? ' · Pick a pawn' : ' · Roll the die'
    status((note ? note+' · ' : '')+names[turn]+(solo && turn===1?' thinking…':action))
  }
  announce()
  function toss() {
    if (roll) return
    effect?.('dice')
    roll=last=1+Math.floor(Math.random()*6)
    cursor=-1
    valid=moves(teams[turn],roll)
    note=names[turn]+' rolled '+roll
    if (!valid.length) {
      note+=' · No move'
      turn=1-turn
      roll=0
    }
    announce()
  }
  function play(i) {
    const team=teams[turn], other=teams[1-turn]
    const dest=team[i]<0 ? 0 : team[i]+roll
    team[i]=dest
    const captures=targets(dest,other)
    for (const p of captures) other[other.indexOf(p)]=-1
    note=captures.length ? names[turn]+' captured!' : dest===56 ? 'Home!' : ''
    effect?.(captures.length ? 'capture' : 'pawn')
    if (team.every(p=>p===56)) {
      status(names[turn]+' wins')
      end(names[turn]+' wins!')
      return
    }
    if (roll!==6) turn=1-turn
    roll=0
    valid=[]
    announce()
  }
  function tap(x,y) {
    if (!roll && y>=521) return toss()
    let nearest=-1, distance=26
    for (const i of valid) {
      const [px,py]=position(turn,i)
      const d=Math.hypot(x-px,y-py)
      if (d<distance) { nearest=i; distance=d }
    }
    if (nearest>=0) play(nearest)
  }
  function key(key) {
    if (key===' ' || key==='Enter') {
      if (!roll) toss()
      else if (valid.length===1 || cursor>=0) play(valid[Math.max(cursor,0)])
    } else if (valid.length && key.startsWith('Arrow')) {
      const next=key==='ArrowRight' || key==='ArrowDown' ? 1 : -1
      cursor=cursor<0 ? 0 : (cursor+next+valid.length)%valid.length
    }
  }
  function think() {
    if (!roll) toss()
    else play(choosePawn(teams[turn],teams[1-turn],roll))
  }
  const paints = [...colors,'#0ebb90','#f6ae20']
  const shadows = ['#a31551','#23339d','#00746a','#c05519']
  function pawn(x,y,size,side,count) {
    c.save()
    c.translate(x,y)
    c.scale(size,size)
    const color = paints[side], shade = shadows[side]
    const glow = c.createRadialGradient(-4,-10,1,0,-6,11)
    glow.addColorStop(0,'#fff2df')
    glow.addColorStop(.45,color)
    glow.addColorStop(1,shade)
    const base = new Path2D('M-12 10Q-6 5 -5 -4H5Q6 5 12 10V13Q0 17 -12 13Z')
    c.lineJoin='round'
    c.strokeStyle='#21163b'
    c.lineWidth=5
    c.stroke(base)
    c.fillStyle=shade
    c.fill(base)
    rect(-11,8,22,4,color,2)
    dot(0,-6,12,'#21163b')
    dot(0,-6,10.5,'#fff')
    dot(0,-6,9.5,glow)
    if (count>1) {
      dot(9,4,10,'#21163b')
      label(count,9,4,20)
    }
    c.restore()
  }
  function die() {
    c.save()
    c.translate(119,562)
    c.rotate(last ? 0 : -.15)
    rect(-23,-21,46,46,'#391747',9)
    rect(-22,-22,44,45,'#e1acce',8)
    rect(-22,-23,44,42,'#fff7de',8)
    rect(-17,-21,34,4,'#fff',2)
    const value = last || 6
    if (value%2) dot(0,-2,4,'#241639')
    for (const n of [-12,12]) {
      if (value>1) dot(n,n-2,4,'#241639')
      if (value>3) dot(n,-n-2,4,'#241639')
      if (value===6) dot(n,-2,4,'#241639')
    }
    c.restore()
  }
  function draw() {
    const velvet=c.createLinearGradient(0,0,600,600)
    velvet.addColorStop(0,'#492a81')
    velvet.addColorStop(.54,'#221541')
    velvet.addColorStop(1,'#632984')
    rect(0,0,600,600,velvet)
    for (const x of [19,581]) {
      for (let i=0;i<13;i++) {
        label(i%3===0?'✦':'·',x,29+44*i,22,'#dcb9ff95','sans-serif')
      }
    }
    rect(left-7,top-7,524,526,'#170c30',13)
    rect(left-5,top-5,520,520,'#ffcb74',11)
    rect(left,top,510,510,'#281944',8)
    function tile(coords,color) {
      const [x,y]=point(coords)
      rect(x-16,y-16,32,32,color,4)
      rect(x-16,y+10,32,6,'#43164929',3)
      rect(x-14,y-15,28,3,'#ffffff75',2)
    }
    ;[[0,0],[9,9],[9,0],[0,9]].forEach(([a,b],i)=>{
      const x=left+a*unit, y=top+b*unit
      const panel = c.createLinearGradient(x,y,x+80,y+200)
      panel.addColorStop(0,paints[i])
      panel.addColorStop(1,shadows[i])
      rect(x+2,y+2,200,200,panel,9)
      rect(x+6,y+5,192,5,'#ffffff5a',3)
      rect(x+29,y+32,146,148,shadows[i],22)
      rect(x+29,y+27,146,148,'#fff6e2',22)
      for (let j=0;j<4;j++) {
        const cx=x+68+j%2*68,cy=y+68+Math.floor(j/2)*68
        dot(cx,cy,25,shadows[i])
        dot(cx,cy+2,23,paints[i])
        dot(cx,cy+3,19,'#ffffff99')
        if (i>1) label('✦',cx,cy+3,23,paints[i],'sans-serif')
      }
      if (i===turn) {
        c.strokeStyle='#fff4a1'
        c.lineWidth=3
        c.strokeRect(x+12,y+12,180,180)
      }
    })
    track.forEach((cell,i)=>{
      tile(cell,i%13===0 ? paints[[0,2,1,3][i/13]] : '#fffcf1')
      if (safe(i)) label('★',...point(cell),24,i%13===0 ? '#fff' : '#76698c','sans-serif')
    })
    for (let i=1; i<=5; i++) {
      tile([i,7],colors[0])
      tile([14-i,7],colors[1])
      tile([7,i],paints[2])
      tile([7,14-i],paints[3])
    }
    c.save()
    c.translate(300,267)
    for (const side of [0,2,1,3]) {
      c.fillStyle=paints[side]
      c.fill(new Path2D('M-49 -48L-49 48L0 0Z'))
      c.rotate(Math.PI/2)
    }
    c.restore()
    dot(300,267,31,'#311b46')
    dot(300,267,27,'#ffab30')
    dot(300,265,23,'#ffdc4b')
    label('★',300,267,40,'#764123','sans-serif')
    label('★',300,264,40,'#fff9cb','sans-serif')
    for (const side of [1-turn,turn]) {
      teams[side].forEach((d,i)=>{
        const [x,y]=position(side,i)
        const count=d<0 ? 1 : teams[side].filter(v=>v===d).length
        const shared=d>=0 && d<51 && square(1,d)<51 && teams[1-side].includes(square(1,d))
        const px=shared ? x+(side?8:-8) : x
        const r=shared ? 10 : d<0 ? 19 : 14
        if (side===turn && valid[cursor]===i) dot(px,y,r+11,'#221530')
        if (side===turn && valid.includes(i)) {
          dot(px,y,r+7,'#30451a')
          dot(px,y,r+5,'#bdff3c')
        }
        pawn(px,y,r/15,side,count)
      })
    }
    rect(45,534,510,59,shadows[turn],13)
    rect(45,534,510,52,paints[turn],12)
    rect(50,536,500,4,'#ffffff6a',2)
    const prompt=roll?'Choose a pawn':solo && turn===1?'Computer…':'Roll die'
    label(prompt,318,564,37,shadows[turn])
    label(prompt,318,561,37)
    die()
  }
  return { draw,tap,key,think,botTurn:()=>turn===1 }
}
