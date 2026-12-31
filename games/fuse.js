const dirs={ArrowLeft:-1,ArrowUp:-11,ArrowDown:11,ArrowRight:1}
const steps=Object.values(dirs)
const X=i=>60+48*(i%11),Y=i=>90+48*Math.floor(i/11)
const ink='#161533'
const raccoon=[
  '.ii.....ii.',
  '.ipi...ipi.',
  '.ibbbbbbbi.',
  'ibwwbbbbwbi',
  'iiiiibiiiii',
  'iiwiibiwiii',
  '.biwwiwwib.',
  '..iwwwwwi..',
  '..irrrrrii.',
  '.irrwwrribi',
  '..ib..ib.i.'
]
const robot=[
  '.....i.....',
  '....iyi....',
  '..iiiiiii..',
  '.iwhhhhaai.',
  'iaiiiiiiiai',
  'iaiyyiyyiai',
  '.aiiiiiiia.',
  '..iaahhai..',
  '.iaiyyiaai.',
  '..ii...ii..'
]
function valid(i,j){
  return j>=0 && j<121 && Math.abs((i%11)-(j%11))<=1
}

export default function fuse({keys,rect,dot,sky,label,sprite,score,status,effect,end}){
  const board=Array.from({length:121},(_,i)=>{
    const x=i%11,y=Math.floor(i/11)
    if(x%2 && y%2)return 'rock'
    if(Math.min(x,10-x)+Math.min(y,10-y)<=2)return ''
    return (x*3+y*7+x*y)%5<2?'crate':''
  })
  const hero={i:0,move:0,power:2}
  let bots=[10,120,110].map((i,n)=>({i,move:1+n*.25,power:2,id:n}))
  let points=0,t=0,queue
  const bombs=new Map(),fire=new Map(),stars=new Set()
  function report(){status(bots.length+' rivals · Blast range '+hero.power+' · '+points+' pts')}
  report()
  function blast(i,power){
    const cells=[i]
    for(const d of steps)for(let n=1;n<=power;n++){
      const j=i+d*n
      if(!valid(j-d,j) || board[j]==='rock')break
      cells.push(j)
      if(board[j]==='crate')break
    }
    return cells
  }
  function plant(who){
    if(bombs.has(who.i) || [...bombs.values()].some(b=>b.who===who))return
    bombs.set(who.i,{who,due:t+2})
    if(who===hero)effect('drop')
  }
  function explode(i){
    const {who}=bombs.get(i)
    bombs.delete(i)
    effect('explosion')
    for(const j of blast(i,who.power)){
      fire.set(j,t+.43)
      if(board[j]==='crate'){
        board[j]=''
        if(j%3===0)stars.add(j)
        if(who===hero)points+=25
      }
      if(bombs.has(j))explode(j)
    }
  }
  function free(i,j){
    return valid(i,j) && !board[j] && !bombs.has(j) && !fire.has(j)
  }
  function distance(i,j){
    return (Math.abs(X(i)-X(j))+Math.abs(Y(i)-Y(j)))/48
  }
  // Search nearby alleys for shelter first. With no hazard, chase or clear a path.
  function think(bot){
    const cells=blast(bot.i,bot.power)
    if(cells.includes(hero.i) || cells.some(i=>board[i]==='crate'))plant(bot)
    const danger=new Set()
    for(const [i,b] of bombs){
      // Rival fuses draw attention only in the last second. Trap a pursuer on a long straight.
      if(b.who!==bot && b.due-t>1-bot.id*.16)continue
      for(const j of blast(i,b.who.power))danger.add(j)
    }
    const seen=new Set([bot.i]),open=[{i:bot.i}],escape=danger.has(bot.i)
    let best=Infinity,target
    for(const {i,first} of open){
      if(!danger.has(i)){
        const cost=distance(i,hero.i)
        if(escape || cost<best){
          best=cost
          target=first
          if(escape || cost===1)break
        }
      }
      for(const d of steps){
        const j=i+d
        if(!free(i,j) || seen.has(j) || j===hero.i || bots.some(b=>b.i===j))continue
        if(!escape && danger.has(j))continue
        seen.add(j)
        open.push({i:j,first:first??j})
      }
    }
    if(target!==undefined)bot.i=target
    bot.move=.42+bot.id*.04
  }
  function update(dt){
    const before=points
    t+=dt
    for(const [i,until] of fire)if(t>=until)fire.delete(i)
    for(const [i,b] of bombs)if(t>=b.due)explode(i)
    hero.move-=dt
    const dir=queue || dirs[[...keys].reverse().find(k=>dirs[k])]
    if(dir && hero.move<=0){
      const j=hero.i+dir
      if(valid(hero.i,j) && !board[j] && !bombs.has(j) && !bots.some(b=>b.i===j) && !fire.has(hero.i)){
        hero.i=j
        hero.move=.18
        if(stars.delete(j)){
          hero.power=Math.min(5,hero.power+1)
          points+=100
          effect('power')
        }
      }
      queue=null
    }
    bots=bots.filter(b=>{
      if(fire.has(b.i)){
        points+=500
        effect('pop')
        return false
      }
      b.move-=dt
      if(b.move<=0)think(b)
      return true
    })
    if(!bots.length && !fire.has(hero.i))points+=1000
    if(points!==before){score(points); report()}
    if(fire.has(hero.i))end('Singed! · '+points,points)
    else if(!bots.length){
      effect('cheer')
      end('Last one standing · '+points,points)
    }
  }
  function draw(){
    sky('#28234d','#0b1639')
    label('RANGE '+hero.power,112,31,33,'#ffcb58')
    label(bots.length+' BOTS',300,31,33,'#fbabda')
    label(points+' PTS',487,31,33)
    rect(29,59,542,542,'#3c87a3',8)
    for(let i=0;i<121;i++){
      const x=X(i)-24,y=Y(i)-24
      rect(x,y,48,48,i%2?'#239a87':'#2aab8c')
      rect(x+6,y+7,6,4,'#6dc690')
      rect(x+13,y+4,4,5,'#6dc690')
      if(board[i]){
        const crate=board[i]==='crate',a=crate?'#ffbf5b':'#a1bdd2',b=crate?'#ae5436':'#475984'
        rect(x+1,y+1,46,46,ink,5)
        rect(x+3,y+3,42,41,b,4)
        rect(x+3,y+3,42,34,a,3)
        rect(x+7,y+4,34,4,crate?'#fff7ac':'#deeeff')
        rect(x+9,y+10,30,22,b)
        if(crate){
          for(let j=0;j<6;j++){
            rect(x+9+j*5,y+9+j*4,5,5,a)
            rect(x+9+j*5,y+29-j*4,5,5,a)
          }
        }else rect(x+10,y+12,29,21,'#7796b4')
      }
    }
    for(const i of stars){
      dot(X(i),Y(i),16,'#fff796')
      label('+',X(i),Y(i),42,'#e95839')
    }
    for(const [i,b] of bombs){
      const x=X(i),y=Y(i)
      dot(x,y,19,b.due-t<.65 && Math.floor(t*10)%2?'#f55155':ink)
      dot(x-7,y-7,4,'#bbc5e0')
      rect(x+4,y-23,6,8,'#de9c43')
      dot(x+10,y-21,4+Math.sin(23*t)*2,'#ffea66')
      label(Math.ceil(b.due-t),x+1,y+3,26)
    }
    for(const [i,until] of fire){
      const x=X(i),y=Y(i),r=Math.min(23,8+(until-t)*55)
      rect(x-r,y-r,2*r,2*r,'#ff5632',6)
      rect(x-r+5,y-r+5,2*r-10,2*r-10,'#ffb831',5)
      dot(x,y,r*.52,'#fff6b8')
    }
    for(const b of bots){
      const a=['#f05889','#9658da','#fb683f'][b.id]
      const h=['#ffb0b5','#e8aaf9','#ffb052'][b.id]
      sprite(robot,{i:ink,a,h,y:'#fff361',w:'#fff'},X(b.i),Y(b.i)-2+Math.sin(t*7+b.id)*3,4)
    }
    const y=Y(hero.i)-4-(hero.move>0?3:0)
    sprite(raccoon,{i:ink,b:'#a9b6d5',p:'#ff9898',r:'#ff4441',w:'#fff8dd'},X(hero.i),y,4)
    rect(X(hero.i)-16,y+24,32,4,'#fff673')
    if(bombs.has(hero.i))label('!',X(hero.i),y-29,32,'#fffc77')
  }
  function key(k){
    if(dirs[k])queue=dirs[k]
    if(k===' ')plant(hero)
  }
  return {draw,update,key,swipe:key,tap:()=>plant(hero),controls:{ArrowLeft:'←',ArrowUp:'↑',ArrowDown:'↓',ArrowRight:'→',' ':'Bomb'}}
}
