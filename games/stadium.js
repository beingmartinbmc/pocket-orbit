const flags = ['#fc4957','#ffb925','#19d4bc','#5192ff','#ea4d93']
const crowd = ['#fcbb3f','#fffce4','#62effd','#ff695e','#8685ff','#57ef9e','#ffee96']
const kits = [
  {a:'#009bb2', b:'#32f0e0', d:'#6344be', s:'#c35b43', h:'#ffab69', f:'#251b42', r:'#fb4761'},
  {a:'#f15b35', b:'#ffe84a', d:'#ce3149', s:'#833633', h:'#d97b48', f:'#231731', r:'#70f7ed'}
]
const face = [
  '..ffffff...',
  '.ffddffff..',
  'ffffffffff.',
  'ffaabbbbba.',
  'fffhhhhhh..',
  'fshshhffh..',
  '.fshhhhfh..',
  '..sshhhhhsh',
  '...sshhhs..',
  '..ssshhhs..'
]
const jersey = [
  '...fffff...',
  '..fbwwwwf..',
  '..fabbbbf..',
  '.faabwwwwf.',
  '.faawffwf..',
  '.faawffwf..',
  '.faawwwwf..',
  'fdaabbbaf..',
  'fdaabbaf...',
  'fwwwwwaf...',
  'fddddddf...',
  'fdddddddf..',
  '.fffffff...'
]

// Relative knee, foot, elbow and wrist positions over one stride.
// Contact, push-off, recovery and extension interpolate into the next contact.
const stride = [
  [10,-20, 8,-4,-9,-8, 5,-4],
  [5,-18,-4,-4,-4,-3,10,-9],
  [-5,-22,-17,-9,4,-6,17,-16],
  [-6,-23,-24,-20,10,-11,18,-24],
  [4,-25,-14,-33,14,-17,15,-32],
  [15,-32,0,-38,6,-8,17,-19],
  [19,-35,14,-19,-5,-5,9,-8],
  [16,-26,23,-10,-12,-11,0,-3]
]
function cycle(phase) {
  const t = ((phase * 4 / Math.PI) % 8 + 8) % 8
  const i = Math.floor(t)
  return stride[i].map((a,k)=>a+(stride[(i+1)%8][k]-a)*(t-i))
}

export function stadium({rect, sprite}) {
  function scene(scroll) {
    const wind = performance.now()/190
    rect(0,0,600,600,'#0876df')
    for (let i=0;i<10;i++) rect(0,14*i,600,14,'rgba(145,248,255,'+i*.09+')')
    for (let i=-1;i<5;i++) {
      const x=i*182-Math.round(scroll*.045)%182, y=50+(i+Math.floor(scroll*.045/182))%2*37
      rect(x,y+15,154,6,'#a9eafe')
      rect(x+16,y+8,105,9,'#ddfaff')
      rect(x+41,y-4,65,15,'#ddfaff')
      rect(x+56,y-13,31,10,'#fffeef')
      rect(x+41,y-4,43,5,'#fffeef')
      rect(x+10,y+8,32,5,'#fffeef')
      rect(x+130,y+2,28,4,'#ddfaff')
    }
    // Open skyline and floodlights behind the roof.
    for (let i=0;i<26;i++) {
      const x=i*24-Math.round(scroll*.11)%24, n=i+Math.floor(scroll*.11/24)
      const y=88+(n*19)%35
      rect(x,y,23,58,'#589acf')
      rect(x,y,6,48,'#88c8e9')
      rect(x+9,y-5,8,5,'#589acf')
      rect(x+10,y+6,10,5,'#76bad7')
    }
    for (let i=0;i<4;i++) {
      const x=i*273+71-Math.round(scroll*.17)%273
      rect(x-6,66,12,80,'#3f5791')
      rect(x-5,68,4,78,'#c4ddff')
      rect(x-41,42,82,32,'#364173')
      rect(x-40,41,80,3,'#eeeaff')
      for (let n=0;n<16;n++) rect(x-37+10*(n%8)-Math.floor(n/8)*4,47+12*Math.floor(n/8),8,9,'#fffdd1')
      rect(x-44,45,88,26,'#fff8bc25')
    }
    for (let i=0;i<9;i++) {
      const x=i*81+14-Math.round(scroll*.28)%81, n=i+Math.floor(scroll*.28/81)
      rect(x,89,3,41,'#e9fcff')
      for (let j=0;j<8;j++) {
        const y=90+Math.round(2.8*Math.sin(wind+n-j*.7))
        rect(x+3+j*4,y,4,18,flags[n%flags.length])
        rect(x+3+j*4,y+6,4,5,'#fff9d9')
      }
    }
    rect(0,127,600,111,'#1b3065')
    rect(0,126,600,5,'#fffddd')
    rect(0,131,600,4,'#66b8e0')
    for (let j=0;j<6;j++) {
      const y=138+j*13
      rect(0,y+5,600,6,'#305492')
      rect(0,y+11,600,2,'#4474bf')
      const shift=Math.floor(scroll*.34)+j%2*6
      for (let i=-1;i<52;i++) {
        const x=12*i-shift%12, n=Math.floor(shift/12)+i
        if ((n+50)%13===0) {
          rect(x,y+2,12,10,'#6f86bf')
          continue
        }
        const tint=crowd[Math.abs(n*17+j*3+Math.floor(n/3))%crowd.length]
        const cheer=Math.sin(wind+j+n*.6)>.56
        rect(x+1,y+(cheer?3:5),9,7,tint)
        rect(x+3,y-(cheer?2:0),5,5,(i+j)%3?'#ffc99b':'#d67956')
        if (cheer) {
          rect(x,y-1,2,6,tint)
          rect(x+9,y-2,2,6,tint)
        }
      }
    }
    rect(0,216,600,23,'#18235a')
    rect(0,216,600,3,'#f8efda')
    for (let i=-1;i<7;i++) {
      const x=104*i-Math.floor(scroll*.47)%104
      const color=(i+Math.floor(scroll*.47/104))%2?'#2c83dd':'#af3982'
      rect(x,220,102,17,color)
      for (let j=0;j<3;j++) {
        rect(x+13+j*8,222+j*4,44,4,'#f7f3d6')
        rect(x+75+j*4,224+j*3,9,4,'#ffe560')
      }
    }
    rect(0,239,600,57,'#27ad67')
    for (let i=-1;i<6;i++) {
      const x=154*i-Math.floor(scroll*.7)%154
      for (let j=0;j<10;j++) rect(x-j*2,239+j*6,77,6,'#44c65c')
    }
    rect(0,239,600,6,'#18765e')
    rect(0,255,600,3,'#deffba')
    rect(0,289,600,5,'#196b60')
    rect(0,294,600,183,'#e95538')
    rect(0,297,600,85,'#cf4633')
    rect(0,477,600,123,'#0b3654')
    for (const y of [294,378,470]) {
      rect(0,y,600,6,'#fff2c9')
      rect(0,y+6,600,3,'#a03635')
      rect(0,y+9,600,2,'#ff7248')
    }
    for (let i=-1;i<6;i++) {
      const x=i*142-Math.round(scroll)%142
      for (const y of [300,384]) {
        rect(x,y,5,11,'#fff5cd')
        rect(x+25,y+70,6,8,'#fff5cd')
        for (let j=0;j<14;j++) rect(x+(j*37)%142,y+12+(j*23)%57,3+j%5,2,j%2?'#fff2c42b':'#8e153c38')
      }
    }
  }
  function athlete(x,y,pose,phase,rival=false) {
    const p={...kits[+rival],w:'#fffce5'}
    let near=cycle(phase), far=cycle(phase+Math.PI)
    let hip=-38-Math.round(2.5*Math.cos(2*phase+1.3)), lean=3
    if (pose==='ready') {
      near=[16,-21,5,-4,5,-9,9,7]
      far=[-9,-13,-25,-4,-13,-17,-22,-22]
      hip=-28
      lean=9
    } else if (pose==='jump') {
      near=[19,-35,31,-18,-10,-12,-23,-8]
      far=[-6,-21,-25,-24,14,-24,18,-38]
      hip=-39
    } else if (pose==='land') {
      near=[19,-22,29,-5,16,-14,31,-17]
      far=[12,-20,19,-4,14,-19,28,-26]
      hip=-25
      lean=8
    } else if (pose==='throw') {
      near.splice(4,4,-12,-23,-13,-72-hip)
      lean=0
    }
    x=Math.round(x)
    y=Math.round(y)
    function segment(x1,y1,x2,y2,size,color) {
      const steps=Math.max(1,Math.ceil(Math.hypot(x2-x1,y2-y1)/2))
      for (let i=0;i<=steps;i++) {
        rect(x+2*Math.round((x1+(x2-x1)*i/steps)/2)-size/2,
          y+2*Math.round((y1+(y2-y1)*i/steps)/2)-size/2,size,size,color)
      }
    }
    function leg([k,h,u,v],front) {
      const skin=front?p.h:p.s
      segment(0,hip,k,h,10,p.f)
      segment(k,h,u,v,8,p.f)
      segment(0,hip,k,h,6,skin)
      segment(k,h,u,v,4,skin)
      segment(0,hip,k*.6,hip*.4+h*.6,8,front?p.d:p.f)
      const heel=v<-14 && u<k
      rect(x+u-5,y+v-4,heel?8:15,8,p.f)
      rect(x+u-4,y+v-3,heel?6:12,5,p.r)
      rect(x+u-3,y+v+1,heel?8:13,2,p.w)
    }
    function arm([,,,,e,f,h,k],front) {
      for (const size of [8,4]) {
        const shade=size===8?p.f:front?p.h:p.s
        segment(lean,hip-18,e,hip+f,size,shade)
        segment(e,hip+f,h,hip+k,size,shade)
      }
      rect(x+h-3,y+hip+k-3,6,6,front?p.h:p.s)
    }
    arm(far,false)
    leg(far,false)
    leg(near,true)
    sprite(jersey,p,x+lean,y+hip-10,2)
    sprite(face,p,x+lean*2,y+hip-32,2)
    arm(near,true)
  }
  return {scene,athlete}
}
