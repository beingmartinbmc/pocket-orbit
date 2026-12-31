const route={ArrowUp:-13,ArrowRight:1,ArrowDown:13,ArrowLeft:-1}
const steps=Object.values(route)
const col=i=>i%13, row=i=>Math.floor(i/13)
const X=i=>60+col(i)*40,Y=i=>85+row(i)*40
const ink='#171c35'
function inside(i,j){
  return j>=0 && j<169 && Math.abs(col(i)-col(j))<=1
}

export default function patrol({c,keys,rect,dot,sky,label,score,end,status,effect}){
  const hero={i:149,dir:-13,hp:5,move:0,reload:0}
  let bots,blocks,shots=[],sparks=[],wave=1,wait=0,points=0,shield=0,t=0,queue
  function start(){
    blocks=new Map()
    for(const corner of [14,22,66,74,118,126]) {
      for(const d of [0,1,2,13,15])blocks.set(corner+d,d===1?'brick':'steel')
    }
    for(const i of [30,34,56,60,82,86,108,112,134,138])blocks.set(i,'brick')
    bots=[6,0,12,52,64].slice(0,wave+2).map((i,n)=>({i,dir:13,move:.25+n*.2,reload:1+n*.2,hp:wave===3?2:1}))
    queue=null
    shield=1.4
    hero.hp=Math.min(5,hero.hp+1)
    hero.i=149; hero.dir=-13
    shots=[]
    report()
  }
  function report(){status('Wave '+wave+' / 3 · '+hero.hp+' armor · '+points+' pts')}
  start()
  function move(tank,dir){
    tank.dir=dir
    const j=tank.i+dir
    if(!inside(tank.i,j) || blocks.has(j) || hero.i===j || bots.some(b=>b.i===j))return
    tank.i=j
    tank.move=tank===hero ? .155 : .51-wave*.055
  }
  function fire(tank){
    if(tank.reload>0 || wait>0) return
    tank.reload=tank===hero ? .34 : 2.65-wave*.28
    shots.push({x:X(tank.i),y:Y(tank.i),dir:tank.dir,friendly:tank===hero})
    effect(tank===hero?'gun':'throw')
  }
  // Every tank follows the same flood of distances from the player's position.
  function distances(){
    const open=[hero.i],dist=[]
    dist[hero.i]=0
    for(const i of open)for(const d of steps){
      const j=i+d
      if(inside(i,j) && dist[j]===undefined && !blocks.has(j)){
        open.push(j)
        dist[j]=dist[i]+1
      }
    }
    return dist
  }
  function clearShot(b){
    for(const d of steps){
      for(let i=b.i+d;inside(i-d,i)&&!blocks.has(i);i+=d){
        if(i===hero.i) return d
        if(bots.some(other=>other.i===i))break
      }
    }
  }
  function update(dt){
    t+=dt
    shield-=dt
    hero.reload-=dt
    hero.move-=dt
    if(wait>0){
      wait-=dt
      if(wait<=0) {wave++; start()}
      return
    }
    const dir=queue || route[[...keys].reverse().find(k=>route[k])]
    if(dir && hero.move<=0){
      move(hero,dir)
      queue=null
    }
    if(keys.has(' '))fire(hero)
    let dist
    for(const bot of bots){
      bot.move-=dt
      bot.reload-=dt
      const aim=clearShot(bot)
      if(aim){
        bot.dir=aim
        fire(bot)
      }else if(bot.move<=0){
        dist??=distances()
        const step=steps.find(d=>inside(bot.i,bot.i+d) && dist[bot.i+d]<dist[bot.i] && !bots.some(b=>b.i===bot.i+d))
        if(step)move(bot,step)
        else bot.move=.18
      }
    }
    shots=shots.filter(s=>{
      const speed=dt*(s.friendly?475:235)
      if(Math.abs(s.dir)===1)s.x+=speed*s.dir
      else s.y+=speed*s.dir/13
      if(s.x<40 || s.y<65 || s.x>=560 || s.y>=585)return false
      const i=Math.floor((s.y-65)/40)*13+Math.floor((s.x-40)/40)
      if(blocks.has(i)){
        if(blocks.get(i)==='brick'){
          blocks.delete(i)
          effect('crash')
          sparks.push({i,t})
        }
        return false
      }
      if(s.friendly){
        const bot=bots.find(b=>b.i===i && b.hp)
        if(!bot) return true
        sparks.push({i,t})
        if(--bot.hp===0){
          points+=250
          score(points)
          effect('explosion')
          report()
        } else effect('crash')
      }else{
        if(hero.i!==i)return true
        if(shield<=0){
          hero.hp--
          shield=1.3
          sparks.push({i,t})
          effect('hurt')
          report()
        }
      }
      return false
    })
    bots=bots.filter(b=>b.hp>0)
    sparks=sparks.filter(s=>t-s.t<.29)
    if(!hero.hp) end('Hull breached · '+points,points)
    else if(!bots.length){
      points+=hero.hp*100
      report()
      score(points)
      effect('cheer')
      if(wave===3)end('Sector secured · '+points,points)
      else wait=1.4
    }
  }
  function tank(b,player){
    const accent=player?'#46ffcf':b.hp===2?'#fee066':'#ff6350'
    const shade=player?'#148993':b.hp===2?'#d07e33':'#a53048'
    c.save()
    c.translate(X(b.i),Y(b.i))
    c.rotate(steps.indexOf(b.dir)*Math.PI/2)
    rect(-18,-16,36,34,ink,5)
    for(const x of [-16,10]){
      rect(x,-14,6,30,'#50627a')
      for(let n=0;n<5;n++)rect(x,-14+n*6+(b.move>0?Math.floor(t*30)%4:0),6,2,'#afb7b8')
    }
    rect(-10,-14,20,29,shade)
    rect(-10,-14,20,21,accent)
    rect(-5,-24,10,25,ink)
    rect(-2,-22,4,21,accent)
    dot(0,2,10,ink)
    dot(0,2,8,shade)
    dot(-2,0,5,accent)
    rect(-5,-4,6,3,'#fff8dc')
    c.restore()
    if(player && shield>0){
      c.beginPath()
      c.arc(X(b.i),Y(b.i),24+Math.sin(t*17)*2,0,2*Math.PI)
      c.lineWidth=3
      c.strokeStyle='#65f6ff'
      c.stroke()
    }
  }
  function draw(){
    sky('#343f4a',ink)
    rect(33,58,534,534,'#677679',5)
    for(let i=0;i<169;i++){
      const x=X(i)-20,y=Y(i)-20
      rect(x,y,40,40,i%2?'#57674c':'#53634a')
      rect(x+3+i*7%23,y+6+i*11%19,5,4,'#808359')
      rect(x+9+i*7%23,y+3+i*11%19,3,6,'#445842')
      if(!blocks.has(i))continue
      rect(x,y,40,40,ink)
      if(blocks.get(i)==='brick'){
        for(let j=0;j<3;j++)for(let k=0;k<2;k++){
          rect(x+1+k*19,y+1+j*13,18,11,'#be633b')
          rect(x+1+k*19,y+1+j*13,18,3,'#ffc46c')
        }
      } else {
        rect(x+1,y+1,38,38,'#49506b')
        rect(x+1,y+1,35,33,'#818c99')
        rect(x+1,y+1,34,4,'#c7d3ce')
        for(let k of [7,29])for(let j of [9,27])dot(x+k,y+j,2,'#4a5162')
      }
    }
    for(const b of bots)tank(b,false)
    tank(hero,true)
    for(const s of shots){
      dot(s.x,s.y,7,s.friendly?'#1fcdec':'#ff403f')
      dot(s.x,s.y,4,'#fffabb')
    }
    for(const s of sparks){
      const r=(t-s.t)*128
      for(let j=0;j<8;j++) rect(X(s.i)+r*Math.cos(j*.78)-5,Y(s.i)+r*Math.sin(j*.78)-5,10,10,j%2?'#ff7831':'#ffef8b')
    }
    for(let i=0;i<5;i++)rect(32+26*i,15,21,24,i<hero.hp?'#56ffd7':'#22343b')
    label('WAVE 0'+wave,300,29,36,'#ffdf6d')
    label(points+' PTS',485,29,31)
    if(wait>0){
      rect(120,284,360,70,ink,8)
      label('WAVE CLEARED',300,319,46,'#ffdf6d')
    }
  }
  function key(k){
    if(k===' ')fire(hero)
    if(route[k]){
      queue=hero.dir=route[k]
    }
  }
  return {draw,update,key,swipe:key,tap:()=>fire(hero),controls:{ArrowLeft:'←',ArrowUp:'↑',ArrowDown:'↓',ArrowRight:'→',' ':'Fire'}}
}
