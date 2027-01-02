const straight=[[1,0],[-1,0],[0,-1],[0,1]]
const diagonal=[[1,1],[1,-1],[-1,1],[-1,-1]]
const horse=[[1,2],[1,-2],[-1,2],[-1,-2],[2,1],[2,-1],[-2,1],[-2,-1]]
const side=p=>!p || p==='.'?0:p===p.toUpperCase()?1:-1
const name=turn=>turn===1?'Red':'Black'
const row=i=>Math.floor(i/9)
const inside=(x,y)=>x>=0 && x<9 && y>=0 && y<10
const crossed=(who,y)=>who===1?y<=4:y>=5
const palace=(who,x,y)=>x>=3 && x<=5 && (who===1?y>=7:y<=2)

export function initial(){
  const start='rheakaehr.........' + '.c.....c.' + 'p.p.p.p.p'
  return {board:[...start+'.'.repeat(18)+[...start].reverse().join('').toUpperCase()],turn:1}
}

function targets(board,from){
  const who=side(board[from]), type=board[from].toLowerCase()
  const x=from%9, y=row(from), choices=[]
  function add(a,b){
    const dest=b*9+a
    if(inside(a,b) && side(board[dest])!==who) choices.push(dest)
  }
  if(type==='p'){
    add(x,y-who)
    if(crossed(who,y)) {add(x+1,y); add(x-1,y)}
  } else if (type==='a' || type==='k') {
    for(const [dx,dy] of type==='a'?diagonal:straight) {
      if(palace(who,x+dx,y+dy)) add(x+dx,y+dy)
    }
    // An unobstructed file between the generals exposes both to check.
    if(type==='k') {
      for(let b=y-who;inside(x,b);b-=who){
        const piece=board[b*9+x]
        if(piece==='.')continue
        if(piece===(who===1?'k':'K'))add(x,b)
        break
      }
    }
  } else if(type==='e') {
    for(const [dx,dy] of diagonal) {
      if(!crossed(who,y+dy*2) && board[from+9*dy+dx]==='.')add(x+2*dx,y+2*dy)
    }
  } else if(type==='h') {
    for(const [dx,dy] of horse) {
      const leg=from+Math.trunc(dx/2)+Math.trunc(dy/2)*9
      if(board[leg]==='.')add(x+dx,y+dy)
    }
  } else {
    for(const [dx,dy] of straight) {
      let screen=false
      for(let a=x+dx,b=y+dy;inside(a,b);a+=dx,b+=dy){
        if(board[b*9+a]==='.') {
          if(!screen) add(a,b)
        } else if(type==='c' && !screen) {
          screen=true
        } else {
          add(a,b)
          break
        }
      }
    }
  }
  return choices
}

export function move(s,from,to) {
  const board=s.board.slice()
  board[to]=board[from]
  board[from]='.'
  return {board,turn:-s.turn}
}
export function check(s,who=s.turn){
  const king=s.board.indexOf(who===1?'K':'k')
  return king<0 || s.board.some((p,i)=>side(p)===-who && targets(s.board,i).includes(king))
}
export function legal(s,from){
  if (side(s.board[from])!==s.turn) return []
  return targets(s.board,from).filter(to=>!check(move(s,from,to),s.turn))
}
export function result(s) {
  if(!s.board.some((_,i)=>legal(s,i).length))
    return name(-s.turn)+' wins by '+(check(s)?'checkmate':'stalemate')
}

const values={k:10000,r:900,c:450,h:420,a:210,e:210,p:100,'.':0}
function evaluate(s) {
  let balance=0
  s.board.forEach((piece,i)=>{
    if(piece==='.')return
    const who=side(piece), type=piece.toLowerCase()
    const center=4-Math.abs(4-i%9)
    let value=values[type]
    if(type==='p')value+=crossed(who,row(i))?85+center*7:0
    if(type==='r' || type==='h' || type==='c')value+=center*3+(who===1?9-row(i):row(i))*2
    balance+=value*who
  })
  return balance*s.turn
}

// Search replies locally, trying captures first so alpha-beta can skip weaker lines.
export function chooseMove(s,depth=3){
  let best
  function search(pos,left,alpha,beta) {
    if(!left)return evaluate(pos)
    const choices=[]
    pos.board.forEach((piece,i)=>{
      for(const j of legal(pos,i))choices.push([i,j,values[pos.board[j].toLowerCase()]])
    })
    if(!choices.length)return -100000-left
    choices.sort((a,b)=>b[2]-a[2])
    for(const [from,to] of choices) {
      const value=-search(move(pos,from,to),left-1,-beta,-alpha)
      if(value>alpha) {
        alpha=value
        if(left===depth)best=[from,to]
      }
      if(alpha>=beta)break
    }
    return alpha
  }
  search(s,depth,-Infinity,Infinity)
  return best
}

const names={k:'General',a:'Advisor',e:'Elephant',h:'Horse',r:'Chariot',c:'Cannon',p:'Soldier'}
const marks={K:'帥',A:'仕',E:'相',H:'傌',R:'俥',C:'炮',P:'兵',k:'將',a:'士',e:'象',h:'馬',r:'車',c:'砲',p:'卒'}
const font='"Kaiti SC", KaiTi, "PingFang SC", "Noto Serif CJK SC", serif'
const X=i=>48+63*(i%9), Y=i=>39+58*row(i)

export default function xiangqi({c,rect,dot,label,status,effect,end},solo) {
  let s=initial(), selected=-1, options=[], previous=[], cursor=-1, finished=false
  const seen=new Map()
  const announce=()=>{
    const id=s.turn+s.board.join('')
    seen.set(id,(seen.get(id)||0)+1)
    const outcome=result(s) || (seen.get(id)===3 && 'Draw · Repetition')
    if(outcome) {
      finished=true
      status(outcome)
      end(outcome)
    } else {
      status((solo && s.turn===-1?'Computer thinking…':name(s.turn)+' to move')+(check(s)?' · Check':''))
    }
  }
  announce()
  function play(from,to){
    const capture=s.board[to]!=='.'
    previous=[from,to]
    s=move(s,from,to)
    options=[]
    selected=-1
    effect(check(s)?'check':capture?'capture':'chess')
    announce()
  }
  function select(i){
    if(finished || solo && s.turn===-1)return
    if(options.includes(i))return play(selected,i)
    selected=side(s.board[i])===s.turn && selected!==i ? i:-1
    options=legal(s,selected)
    if(selected===-1) status(name(s.turn)+' to move'+(check(s)?' · Check':''))
    else status(name(s.turn)+' '+names[s.board[i].toLowerCase()]+' · '+options.length+(options.length===1?' move':' moves'))
  }
  function tap(x,y){
    const file=Math.round((x-48)/63),rank=Math.round((y-39)/58)
    cursor=-1
    if(inside(file,rank))select(file+9*rank)
  }
  function key(k){
    if(cursor<0)cursor=selected>=0?selected:s.turn===1?58:31
    if(k==='Enter' || k===' ')return select(cursor)
    const x=cursor%9+(k==='ArrowRight')-(k==='ArrowLeft')
    const y=row(cursor)+(k==='ArrowDown')-(k==='ArrowUp')
    if(inside(x,y))cursor=x+9*y
  }
  function line(x,y,a,b,width=2,color='#744021'){
    c.lineWidth=width
    c.strokeStyle=color
    c.beginPath()
    c.moveTo(x,y)
    c.lineTo(a,b)
    c.stroke()
  }
  function board(){
    rect(0,0,600,600,'#0e3937')
    rect(6,5,588,590,'#f4b854',12)
    rect(9,8,582,584,'#703921',11)
    const grain=c.createLinearGradient(0,0,590,460)
    grain.addColorStop(0,'#e8a760')
    grain.addColorStop(.4,'#ffe1a0')
    grain.addColorStop(.68,'#ffcf83')
    grain.addColorStop(1,'#df9356')
    rect(14,11,572,578,grain,9)
    for(let i=0;i<135;i++) rect(20+(i*67)%333,15+i*4.2,78+(i*53)%149,1,'#9e532115')
    rect(47,271,506,58,'#246660')
    for(let i=0;i<4;i++) {
      c.strokeStyle='#69b69475'
      c.lineWidth=2
      c.beginPath()
      for(let x=48;x<=552;x+=4)c.lineTo(x,282+12*i+Math.sin(x*.09+i)*5)
      c.stroke()
    }
    label('楚  河',167,302,35,'#ffefb8',font)
    label('漢  界',433,302,35,'#ffefb8',font)
    for(let j=0;j<10;j++)line(48,Y(j*9),552,Y(j*9))
    for(let i=0;i<9;i++){
      line(X(i),39,X(i),271)
      line(X(i),329,X(i),561)
    }
    for (const y of [39,445]) {
      line(X(3),y,X(5),y+116)
      line(X(5),y,X(3),y+116)
    }
    c.strokeStyle='#703921'
    c.lineWidth=4
    c.strokeRect(44,35,512,530)
    for(const i of [19,25,27,29,31,33,35,54,56,58,60,62,64,70]){
      const x=X(i),y=Y(i)
      for(const dx of [-1,1])for(const dy of [-1,1]) {
        if(i%9+dx<0 || i%9+dx>8)continue
        line(x+dx*5,y+dy*5,x+dx*14,y+dy*5)
        line(x+dx*5,y+dy*5,x+dx*5,y+dy*14)
      }
    }
  }
  function piece(p,x,y){
    const red=side(p)===1, ink=red?'#a01c2c':'#123a3c'
    dot(x+1,y+4,26,'#391b218c')
    dot(x,y+2,26,ink)
    dot(x,y,25,'#fff4a9')
    dot(x,y,23.5,ink)
    const glaze=c.createRadialGradient(x-9,y-11,1,x,y,24)
    glaze.addColorStop(0,red?'#fffad4':'#f2ffdb')
    glaze.addColorStop(.8,red?'#ffe0a4':'#b6e4c8')
    glaze.addColorStop(1,red?'#d39444':'#7bafa7')
    dot(x,y,21.5,glaze)
    c.textAlign='center'
    c.textBaseline='middle'
    c.font='bold 32px '+font
    c.fillStyle='#fff8cf'
    c.fillText(marks[p],x,y+3)
    c.fillStyle=ink
    c.fillText(marks[p],x,y+1)
  }
  function draw(){
    board()
    const threatened=check(s)
    s.board.forEach((p,i)=>{
      const x=X(i),y=Y(i)
      if(previous.includes(i))rect(x-28,y-28,56,56,'#fae54fe3',9)
      if(threatened && p===(s.turn===1?'K':'k'))rect(x-29,y-29,58,58,'#fb325c',9)
      if(i===selected || options.includes(i)){
        const outer=i===selected?'#372169':'#074d4f'
        const inner=i===selected?'#bc90ff':p==='.'?'#84ff74':'#ec5d25'
        dot(x,y,p==='.'?13:30,outer)
        dot(x,y,p==='.'?9:28,inner)
      }
      if(p!=='.')piece(p,x,y)
    })
    if(cursor>=0){
      c.lineWidth=4
      c.strokeStyle='#492479'
      c.strokeRect(X(cursor)-28,Y(cursor)-28,56,56)
    }
  }
  const botTurn=()=>solo && s.turn===-1 && !finished
  function think(){
    if(botTurn())play(...chooseMove(s))
  }
  return {tap,key,draw,botTurn,think}
}
