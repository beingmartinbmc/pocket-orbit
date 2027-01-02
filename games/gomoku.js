const axes=[1,15,14,16]
const col=i=>i%15, row=i=>Math.floor(i/15)
const pos=n=>34+n*38
const x=i=>pos(col(i)), y=i=>pos(row(i))
const near=(a,b)=>b>=0 && b<225 && Math.abs(col(a)-col(b))<=1

// Freestyle rules count five or more, even when the last move joins two runs.
export function winningLine(board,i) {
  const stone=board[i]
  if(!stone) return
  for(const d of axes) {
    const line=[i]
    for(let j=i;near(j,j-d) && board[j-d]===stone;j-=d) line.unshift(j-d)
    for(let j=i;near(j,j+d) && board[j+d]===stone;j+=d) line.push(j+d)
    if(line.length>=5) return line
  }
}

function threat(board,i,stone) {
  let points=0
  for(const step of axes) {
    let run=1,open=0
    for(const d of [step,-step]) {
      let j=i
      while(near(j,j+d) && board[j+d]===stone) { run++; j+=d }
      if(near(j,j+d) && !board[j+d]) open++
    }
    if(run>=5) return Infinity
    if(open) points+=[0,0,6,60,550][run]*(open===2?4:1)
  }
  return points
}

// Check an immediate win and mandatory blocks first. On the most promising
// moves, look one stone ahead for two distinct wins that cannot both be blocked.
export function chooseStone(board) {
  const moves=[]
  let block
  for(let i=0;i<225;i++) {
    if(board[i]) continue
    const attack=threat(board,i,2)
    if(attack===Infinity) return i
    const defend=threat(board,i,1)
    if(defend===Infinity) block=i
    const center=14-Math.abs(col(i)-7)-Math.abs(row(i)-7)
    moves.push({i,value:attack+defend*.92+center})
  }
  if(block!==undefined) return block
  const choices=moves.sort((a,b)=>b.value-a.value).slice(0,12)
  for(const candidate of choices) {
    for(const stone of [2,1]) {
      board[candidate.i]=stone
      let wins=0
      for(const {i} of moves) {
        if(!board[i] && threat(board,i,stone)===Infinity && ++wins===2) {
          candidate.value+=stone===2?20000:10000
          break
        }
      }
      board[candidate.i]=0
    }
  }
  return choices.sort((a,b)=>b.value-a.value)[0]?.i
}

export default function gomoku({c,rect,dot,label,status,effect,end},solo) {
  const board=new Int8Array(225), names=['','Black',solo?'Computer':'White']
  let turn=1, last=-1, cursor=-1, count=0, win
  const active=()=>!win && count<225
  const botTurn=()=>solo && turn===2 && active()
  function report() { status(names[turn]+' to move') }
  report()

  function move(i) {
    if(!active() || board[i]) return
    board[i]=turn
    count++
    last=i
    win=winningLine(board,i)
    if(!active()) {
      const message=win?names[turn]+' wins!':'Draw · board full'
      effect(win?'cheer':'check')
      status(message)
      return end(message)
    }
    effect(turn===1?'chess':'pawn')
    turn=3-turn
    report()
  }
  function tap(px,py) {
    if(botTurn()) return
    const a=Math.round((px-34)/38), b=Math.round((py-34)/38)
    if(a<0 || b<0 || a>14 || b>14) return
    cursor=-1
    move(a+15*b)
  }
  function key(k) {
    if(botTurn()) return
    if(cursor<0) cursor=last<0?112:last
    if(k==='Enter' || k===' ') return move(cursor)
    const step={ArrowUp:-15,ArrowDown:15,ArrowRight:1,ArrowLeft:-1}[k]
    if(near(cursor,cursor+step)) cursor+=step
  }
  function think() { if(botTurn()) move(chooseStone(board)) }

  function draw() {
    rect(0,0,600,600,'#39201c')
    rect(4,4,592,592,'#a1522e',12)
    rect(7,7,586,586,'#fbc878',10)
    rect(10,10,580,580,'#673b26',8)
    const wood=c.createLinearGradient(0,0,400,600)
    wood.addColorStop(0,'#edaa54')
    wood.addColorStop(.42,'#ffdb8a')
    wood.addColorStop(1,'#df904a')
    rect(13,13,574,574,wood,6)
    for(let i=0;i<15;i++) {
      const a=pos(i)
      rect(a-18,14,36,572,i%2?'#fff3a410':'#9e551411')
      for(let j=0;j<9;j++) {
        rect(a-15+j*4,18+(i*13+j*61)%267,j%2?1:2,115+(i*51+j*13)%180,'#914c1311')
      }
      rect(a-1,33,2,534,'#7d4629')
      rect(33,a-1,534,2,'#7d4629')
      label('ABCDEFGHIJKLMNO'[i],a,24,14,'#683922')
      label(15-i,23,a,14,'#683922')
    }
    for(const i of [48,56,112,168,176]) dot(x(i),y(i),i===112?6:5,'#562d22')
    board.forEach((stone,i)=>{
      if(!stone) return
      const a=x(i), b=y(i), white=stone===2
      dot(a+1,b+3,17.5,'#52291370')
      dot(a,b,17.5,white?'#946b51':'#15111e')
      const face=c.createRadialGradient(a-6,b-8,1,a-3,b-4,21)
      face.addColorStop(0,white?'#ffffff':'#83929c')
      face.addColorStop(.56,white?'#fff7e2':'#23273b')
      face.addColorStop(.9,white?'#d6c2a6':'#0d1023')
      face.addColorStop(1,white?'#eee7cc':'#444761')
      dot(a,b,16.5,face)
      dot(a-7,b-8,3,'#ffffff67')
      if(i===last) {
        dot(a,b,6,white?'#fff':'#15121e')
        dot(a,b,4.5,'#ff5536')
      }
    })
    if(win) {
      c.strokeStyle='#ff4545'
      c.lineWidth=6
      c.lineCap='round'
      c.beginPath()
      c.moveTo(x(win[0]),y(win[0]))
      c.lineTo(x(win.at(-1)),y(win.at(-1)))
      c.stroke()
    } else if(cursor>=0) {
      c.strokeStyle='#0b6757'
      c.lineWidth=4
      c.strokeRect(x(cursor)-17,y(cursor)-17,34,34)
    }
  }
  return {draw,tap,key,think,botTurn}
}
