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
export default function ludo({rect,dot,label,status,tone,end}, solo) {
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
    tone(230,560)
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
    tone(300,captures.length?100:700,.18)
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
  function draw() {
    rect(0,0,600,600,'#21183c')
    rect(left-4,top-4,518,518,'#17102a',12)
    rect(left,top,510,510,'#fff7df',8)
    function tile(coords,color) {
      const [x,y]=point(coords)
      rect(x-17,y-17,34,34,'#352549')
      rect(x-16,y-16,32,32,color,3)
    }
    const paints=[...colors,'#28bc91','#efa827']
    ;[[0,0],[9,9],[9,0],[0,9]].forEach(([a,b],i)=>{
      const x=left+a*unit, y=top+b*unit
      rect(x+2,y+2,200,200,paints[i],6)
      rect(x+30,y+30,144,144,'#fff6e2',14)
      for (let j=0;j<4;j++) {
        const cx=x+68+j%2*68,cy=y+68+Math.floor(j/2)*68
        dot(cx,cy,23,paints[i])
        dot(cx,cy,19,'#ffffffb0')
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
    rect(249,216,102,102,'#352549')
    label('★',300,268,48,'#ffe054','sans-serif')
    for (const side of [1-turn,turn]) {
      teams[side].forEach((d,i)=>{
        const [x,y]=position(side,i)
        const count=d<0 ? 1 : teams[side].filter(v=>v===d).length
        const shared=d>=0 && d<51 && square(1,d)<51 && teams[1-side].includes(square(1,d))
        const px=shared ? x+(side?8:-8) : x
        const r=shared ? 10 : 14
        if (side===turn && valid[cursor]===i) dot(px,y,r+10,'#221530')
        if (side===turn && valid.includes(i)) dot(px,y,r+6,'#c2ff52')
        dot(px,y+2,r+1,'#351d51')
        dot(px,y,r,'#fff')
        dot(px,y,r-2,colors[side])
        if (count>1) label(count,px,y+1,22)
        else dot(px-3,y-4,3,'#fff8')
      })
    }
    const color=colors[turn]
    rect(45,534,510,56,color,12)
    label(roll?'Choose a pawn':solo && turn===1?'Computer…':'Roll die',318,563,37)
    if (last) {
      rect(101,540,44,44,'#fff7de',7)
      if (last%2) dot(123,562,4,'#181232')
      if (last>1) for (const s of [-1,1]) dot(123+s*12,562+s*12,4,'#181232')
      if (last>3) for (const s of [-1,1]) dot(123+s*12,562-s*12,4,'#181232')
      if (last===6) for (const s of [-1,1]) dot(123+s*12,562,4,'#181232')
    }
  }
  return { draw,tap,key,think,botTurn:()=>turn===1 }
}
