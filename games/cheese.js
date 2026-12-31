const map = [
  '###############',
  '#o...o.#.o...o#',
  '#.##.#...#.##.#',
  '#....###.#....#',
  '#.##...o...##.#',
  '#o...#.#.#...o#',
  '###.##.#.##.###',
  '....o.....o....',
  '###.#.###.#.###',
  '#o..#..o..#..o#',
  '#.#.##.#.##.#.#',
  '#.#....#....#.#',
  '#.##.#...#.##.#',
  '#o...o.#.o...o#',
  '###############'
].join('')
const moves = { ArrowLeft:-1, ArrowUp:-15, ArrowDown:15, ArrowRight:1 }
function adjacent(p,d) {
  const n = p === 105 && d === -1 ? 119 : p === 119 && d === 1 ? 105 : p+d
  return !d || map[n] === '#' ? p : n
}

export default function cheese({ sky, rect, dot, sprite, label, effect, status, score, end }) {
  const wedges = new Set([...map].flatMap((v,i)=>v==='o'?[i]:[]))
  const target = wedges.size
  let hero, cats, dir, turn, tick, beat, active, time=0, freeze, bells=2, lives=3
  const points = () => 100*(target-wedges.size)
  function reset() {
    hero = 112
    cats = [16,208]
    dir = turn = tick = beat = freeze = 0
    active = false
    status(lives+' lives · '+wedges.size+' cheeses left')
  }
  reset()

  function key(k) {
    if (moves[k]) { turn=moves[k]; active=true }
    if (k===' ' && bells && !freeze) {
      bells--
      freeze=3
      effect('bell')
    }
  }

  // Distances through the pantry include the two linked side doors.
  function chase() {
    const cost = { [hero]:0 }, queue = [hero]
    for (const p of queue) {
      for (const d of Object.values(moves)) {
        const n = adjacent(p,d)
        if (cost[n] === undefined) { cost[n]=cost[p]+1; queue.push(n) }
      }
    }
    cats.forEach((cat,i)=>{
      let best=cat
      for (const d of Object.values(moves)) {
        const n=adjacent(cat,d)
        if (cost[n]<cost[best] && !cats.includes(n)) best=n
      }
      cats[i]=best
    })
  }

  function update(dt) {
    time+=dt
    if (!active) return
    freeze=Math.max(0,freeze-dt)
    tick+=dt
    if (tick<.15) return
    tick-=.15
    if (adjacent(hero,turn)!==hero) dir=turn
    hero=adjacent(hero,dir)
    if (!freeze && ++beat%2===0 && !cats.includes(hero)) chase()
    if (cats.includes(hero)) {
      effect('hurt')
      if (!--lives) return end('Caught · '+points()+' pts',points())
      return reset()
    }
    if (wedges.delete(hero)) {
      score(points())
      status(lives+' lives · '+wedges.size+' cheeses left')
      if (!wedges.size) { effect('cheer'); return end('Pantry cleared!',points()+lives*100) }
      effect('chomp')
    }
  }

  const mouse=['.gg...gg.','gppg.ggpg','gppgggppg','.ggggggg.','.gwgggwg.','.gkgggkg.','..wwpww..','.g.ww.wg.','..p...p..']
  const cat = ['o.......o','oo.....oo','opooooopo','ooooboooo','owwooowwo','owkoookwo','bowwpwwob','.wwbkbww.','..wwwww..']
  const food=['....y..','...yhy.','..yoyyy','.yyyyyy','yyooyoy','ooooooo']
  const x=p=>48+(p%15)*36, y=p=>66+Math.floor(p/15)*36
  function draw() {
    sky('#182444','#2c1936')
    rect(26,44,548,548,'#15152a',12)
    for (let i=0;i<map.length;i++) {
      const a=x(i), b=y(i)
      if (map[i]==='#') {
        rect(a-18,b-18,36,36,'#572e37',4)
        rect(a-17,b-17,34,28,'#a85638',4)
        rect(a-15,b-16,30,6,'#eb9760',3)
        rect(a-11,b-5,22,11,'#803e33',2)
        rect(a-6,b-3,12,3,'#efac62')
      } else {
        rect(a-18,b-18,36,36,i%2?'#252942':'#2c314d')
        if (wedges.has(i)) {
          dot(a,b,16,'#fabc2630')
          sprite(food,{ y:'#ffdc4a',h:'#fffba3',o:'#e78017' },a,b+2*Math.sin(time*4+i),4)
        }
      }
    }
    label('‹',14,318,42,'#69fbdf')
    label('›',586,318,42,'#69fbdf')
    for (const p of cats) {
      dot(x(p),y(p)+4,19,'#101120aa')
      sprite(cat,{o:freeze?'#76dfff':'#ff8a42',p:'#fa7392',w:'white',k:'#211a36',b:freeze?'#1687ce':'#c14c20'},x(p),y(p),4)
    }
    dot(x(hero),y(hero)+4,19,'#151522')
    sprite(mouse,{g:'#b8c6e0',w:'#fff',k:'#152134',p:'#fe8ea7'},x(hero),y(hero),4)
    label('LIVES  '+lives,96,24,29,'#ff9eb3')
    label(wedges.size+' LEFT',300,24,30,'#ffe170')
    label(freeze?'FROZEN  '+Math.ceil(freeze):'BELLS  '+bells,502,24,29,'#7cf0ff')
    if (!active) {
      rect(124,208,352,48,'#14172cf2',8)
      label('Swipe or press an arrow',300,234,32,'#fff0ac')
    }
  }
  return { draw,update,key,swipe:key,tap:()=>key(' '),
    controls:{ ArrowLeft:'←', ArrowUp:'↑', ArrowDown:'↓', ArrowRight:'→', ' ':'Bell' } }
}
