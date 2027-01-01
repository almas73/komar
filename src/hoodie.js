import * as T from 'three'
import { group, mesh, batch, oval, rod, form, box, wire, v, tau, canvasMap, paint } from './model.js'
import { lock } from './portrait.js'

const red=0xb91e33, rib=0x93172b, piping=0xde3744, dark=0x541221
const slate=0x474b54, charcoal=0x252830, skin=0xdba489, hair=0x251c1c
const smooth=T.MathUtils.smoothstep
const up=v(0,1,0)

// Open front, rolled hem and a darker reverse lining around the face.
function hood(head){
  const rows=[
    [-.236,.12,.139,-.017,.05],[-.196,.136,.151,-.02,.32],
    [-.139,.144,.156,-.025,.69],[-.083,.137,.161,-.019,.98],
    [-.01,.137,.168,-.014,1.17],[.064,.136,.163,-.009,1.04],
    [.113,.124,.149,-.006,.88],[.146,.092,.124,-.007,.64],
    [.164,.055,.093,-.008,.28],[.179,.009,.04,-.018,0]
  ]
  const positions=[],indices=[],trim=[],n=28
  for(const [y,w,d,z,cut] of rows){
    const start=positions.length/3
    for(let j=0;j<=n;j++){
      const a=cut+(tau-2*cut)*j/n
      const r=1+.025*Math.sin(a*7+y*26)+.016*Math.sin(a*12-y*39)
      const p=[Math.sin(a)*w*r,y,z+Math.cos(a)*d*r]
      positions.push(...p)
      if(!j)trim.push(p)
      if(start && j){
        const k=start+j
        indices.push(k-n-2,k-n-1,k-1,k-n-1,k,k-1)
      }
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  mesh(head,geo,red)
  const lining=mesh(head,geo.clone(),new T.MeshStandardMaterial({color:dark,side:T.BackSide}))
  lining.scale.set(.97,.98,.965)
  for(const s of [-1,1]){
    wire(head,piping,trim.map(([x,y,z])=>[s*x,y,z]),.005)
    wire(head,rib,[[s*.09,-.18,-.125],[s*.124,-.104,-.09],[s*.13,.015,-.062],[s*.103,.096,-.068],[s*.04,.159,-.065]],.003)
  }
  oval(head,red,0,.158,-.019,.071,.026,.095)
  wire(head,rib,[[0,.149,.108],[0,.183,.008],[0,.157,-.11],[0,.046,-.177],[0,-.125,-.18]],.003)
}

// Horizontal sections in millimetres, from the chin to the crown.
const sections=[
  [-146,18,27,57],[-142,34,42,56],[-134,49,57,48],[-120,66,73,35],
  [-106,76,85,22],[-88,82,95,16],[-65,87,99,13],[-38,96,104,7],
  [-21,99,105,5],[3,99,105,4],[32,101,108,3],[67,100,107,1],
  [98,92,97,0],[121,75,79,-1],[143,46,49,-4],[150,16,24,-6]
]
function section(y){
  const i=Math.max(1,sections.findIndex(row=>row[0]>=y))
  const a=sections[i-1],b=sections[i]
  return a.map((n,k)=>T.MathUtils.lerp(n,b[k],(y-a[0])/(b[0]-a[0])))
}
const bell=x=>Math.exp(-x*x)
function relief(x,y){
  const side=Math.abs(x)
  const socket=bell((side-41)/24)*bell((y-5)/14)
  const cheek=bell((side-58)/29)*bell((y+24)/25)
  const brow=bell((side-42)/30)*bell((y-25)/10)
  const bridge=bell(x/12)*bell((y+18)/36)
  const nose=bell(x/16)*bell((y+41)/12)
  const nostril=bell((side-17)/8)*bell((y+47)/8)
  const chin=bell(x/32)*bell((y+124)/15)
  return 7*cheek+4*brow-6*socket+14*bridge+21*nose+12*nostril+4*chin
    -3*bell(x/21)*bell((y+105)/5)
}
function depth(x,y){
  const [,w,d,z]=section(y)
  return (z+d*Math.sqrt(Math.max(0,1-(x/w)**2))+relief(x,y))*.001
}

function complexion(head){
  const rows=[]
  for(let y=-146;y<=150;y+=4)rows.push(section(y).map(n=>n*.001))
  const face=form(head,new T.MeshStandardMaterial({vertexColors:true,roughness:.82}),rows,88)
  const pos=face.geometry.attributes.position,colors=[]
  const base=new T.Color(skin),shade=new T.Color(0x754639),beard=new T.Color(0x55403a)
  const flush=new T.Color(0xd58370),color=new T.Color()
  for(let i=0;i<pos.count;i++){
    const x=Math.abs(pos.getX(i))*1000,y=pos.getY(i)*1000,z=pos.getZ(i)*1000
    color.copy(base)
    if(z>0){
      pos.setZ(i,(z+relief(x,y)*smooth(z,0,46))*.001)
      const socket=bell((x-41)/27)*bell((y-6)/17)
      const cheek=bell((x-60)/23)*bell((y+29)/23)
      const jaw=smooth(-y+.78*x,103,129)
      const stubble=jaw+.47*bell(x/32)*bell((y+74)/8)
      color.lerp(flush,.48*cheek+.35*bell(x/25)*bell((y+44)/14))
        .lerp(shade,.42*socket+.16*bell(x/22)*bell((y+55)/7))
        .lerp(beard,stubble*(.29+.071*Math.sin(i*63.71)))
    }
    colors.push(color.r,color.g,color.b)
  }
  face.geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  face.geometry.computeVertexNormals()
}

function features(head,s){
  const eye=group(head,.041*s,.005+.001*s,depth(41,5)-.0007)
  eye.rotation.y=.40*s
  eye.rotation.z=.068*s
  oval(eye,0xe0d4c6,0,0,0,.0195,.0086,.0068,20)
  oval(eye,0x2c1b16,-s*.0008,0,.0052,.0086,.0085,.0023,18)
  oval(eye,0x533522,-s*.0008,0,.0063,.0072,.0072,.0018,16)
  oval(eye,0x160e0e,-s*.0008,.0003,.0077,.0046,.0048,.001,16)
  oval(eye,0xfff1d4,-.003,.003,.0087,.0015,.00135,.0007,8)
  lock(eye,0x56332b,[[-s*.02,-.002,-.001],[-s*.009,.007,.004],
    [s*.005,.009,.004],[s*.016,.005,.001],[s*.021,.001,-.001]],.0018,.0014)
  lock(eye,0xbf846c,[[-s*.019,-.002,0],[-s*.007,-.008,.004],
    [s*.009,-.007,.003],[s*.02,.001,-.002]],.0019,.0015)
  const line=(x,y,lift=1)=>[s*x*.001,y*.001,depth(x,y)+lift*.001]
  lock(head,0x945f50,[line(21,9),line(34,18),line(50,19),line(64,11)],.00135,.001)
  lock(head,0x442b24,[line(16,25),line(29,30),line(47,32),line(61,29),line(78,19)],.0047,.002)
  lock(head,0x604034,[line(18,30),line(38,35),line(57,33),line(70,26)],.002,.0014)
  oval(head,0x703e33,...line(16,-51,.2),.0054,.0024,.0026).rotation.z=s*.24
  lock(head,0xa75851,[line(0,-82),line(9,-80),line(21,-82),line(32,-83)],.0034,.0026)
  lock(head,0xc97d72,[line(0,-90),line(12,-89),line(23,-86),line(32,-83)],.0045,.003)
  lock(head,0x602d2b,[line(0,-85,3),line(12,-84,3),line(25,-83,2),line(33,-84)],.00165,.0012)
  const ear=group(head,s*.099,-.023,.002)
  oval(ear,skin,0,0,0,.015,.037,.019)
  oval(ear,0xae6a57,s*.008,.003,.009,.008,.024,.012)
  const white=paint(0xf7f5f1,.37)
  oval(ear,white,s*.003,-.014,.02,.012,.012,.014)
  rod(ear,white,[s*.007,-.013,.03],[s*.003,-.039,.035],.0056,.0046,12)
  oval(ear,0x555155,s*.009,-.014,.032,.003,.0018,.001,8)
}

function face(head){
  complexion(head)
  for(const s of [-1,1])features(head,s)
  // Layer the uneven bangs over a dark crown, leaving the temples exposed.
  oval(head,hair,0,.097,-.004,.111,.072,.125,24)
  for(let i=0;i<23;i++){
    const x=(i-11)*.009,z=.116-4.6*x*x
    const tip=.05+.011*Math.sin(i*2.34)+.009*Math.sin(i*.59)-2*x*x
    const sweep=.009*Math.sin(i*.37)-.004
    lock(head,[hair,0x362523,0x291e1d,0x40302b][i%4],[
      [.014+x*.52,.152,.05],[x*.88+.009,.119,z-.008],
      [x-sweep,.083,z+.002],[x+sweep,tip,z-.002]
    ],.009+.003*Math.cos(i*5),.007)
  }
  for(const s of [-1,1]){
    lock(head,hair,[[s*.076,.116,.049],[s*.1,.062,.032],[s*.1,.014,.021],[s*.096,-.015,.021]],.014,.008,[s,0,.4])
  }
  hood(head)
}

function clothes(body){
  form(body,rib,[[.873,.191,.137],[.916,.203,.144],[.947,.2,.139]],22)
  form(body,red,[[.919,.201,.142],[.936,.211,.15],[.953,.206,.153,.005],
    [1.007,.212,.159,.01],[1.036,.203,.151,.013],[1.112,.199,.15,.021],
    [1.222,.208,.146,.036],[1.331,.22,.153,.043],[1.39,.235,.135,.038],
    [1.434,.214,.119,.034],[1.481,.109,.098,.027]],24)
  for(const s of [-1,1]){
    wire(body,rib,[[.177*s,1.028,.101],[.142*s,1.066,.14],[.107*s,1.133,.155]],.005)
    wire(body,rib,[[.222*s,1.323,.046],[.199*s,1.379,.106],[.167*s,1.447,.083]],.004)
  }
  wire(body,rib,[[-.16,.95,.107],[0,.968,.165],[.151,.943,.114]],.004)
  rod(body,skin,[0,1.429,.048],[0,1.614,.079],.085,.068,18)
  oval(body,rib,0,1.473,.025,.163,.056,.141,18)
  box(body,rib,0,1.379,.187,.036,.164,.009,.003).rotation.x=-.18
  for(let i=0;i<3;i++)oval(body,0x35242a,0,1.434-i*.049,.18+i*.009,.009,.009,.005)
  const patch=group(body,.113,1.336,.173)
  patch.rotation.y=.42
  box(patch,dark,0,0,0,.052,.033,.005,.002)
  for(let i=0;i<3;i++)box(patch,0xe69779,.012*(i-1),0,.003,.006,.017-i*.004,.002).rotation.z=-.24
}

function trousers(legs){
  oval(legs,slate,0,.867,0,.192,.129,.133)
  for(const s of [-1,1]){
    const x=.163*s,z=.076*s
    form(legs,slate,[[.088,.058,.061,z,x],[.155,.065,.067,z,x],
      [.181,.075,.076,z,x],[.212,.067,.062,z,x],[.344,.082,.078,z-.018,x],
      [.446,.073,.074,z,x],[.473,.083,.086,z+.018,x],[.522,.082,.083,z+.026,x],
      [.572,.089,.088,z+.019,x*.92],[.737,.097,.112,z*.55,x*.75],
      [.853,.101,.127,0,x*.57],[.931,.09,.111,0,x*.54]],14)
    wire(legs,charcoal,[[s*.19,.887,.037],[s*.214,.809,.055],[s*.223,.769,.044]],.006)
    rod(legs,charcoal,[x,.097,z],[x,.157,z],.067,.065)
    const foot=group(legs,x,0,z)
    foot.rotation.y=s*.16
    form(foot,0x89878a,[[.002,.064,.143,.052],[.021,.072,.15,.052],[.042,.071,.15,.059]],18)
    form(foot,charcoal,[[.038,.072,.151,.059],[.065,.068,.147,.055],[.085,.067,.116,.029],[.125,.061,.078,0]],18)
    for(let i=0;i<4;i++)rod(foot,slate,[-.032,.121-i*.008,.057+i*.016],[.032,.121-i*.008,.057+i*.016],.003)
  }
}

function sleeve(parent,s){
  const shoulder=v(s*.212,1.386,.046)
  const upper=group(parent),fore=group(parent),hand=group(parent)
  for(const [part,a,b] of [[upper,.093,.072],[fore,.073,.05]]){
    form(part,red,[[0,a,a],[.065,a*.99,a],[.183,b+.009,b+.01],
      [.218,b+.004,b],[.237,b+.009,b+.009],[.26,b,b],[.295,b,b]],14)
    oval(part,red,0,0,0,a,a,a)
    batch(part)
  }
  rod(fore,rib,[0,.254,0],[0,.31,0],.057,.048,14)
  oval(hand,skin,0,0,.041,.046,.027,.058)
  wire(hand,skin,[[-s*.028,-.008,.026],[-s*.045,-.038,.058],[-s*.026,-.052,.074]],.012)
  for(let i=0;i<4;i++){
    const x=s*(i-1.5)*.021
    const points=s>0?[[x,0,.066],[x,-.01,.101],[x,-.045,.096],[x,-.052,.075]]:
      [[x,0,.066],[x,-.005,.105],[x,-.021,.125],[x,-.042,i===0?.16:.119]]
    wire(hand,skin,points,.0104)
    oval(hand,skin,...points.at(-1),.01,.01,.01,8)
  }
  // Mouthpiece at the index finger, with the other fingers wrapped around the pod.
  const tip=v(-.078,-.03,.073)
  if(s>0){
    box(hand,paint(0x435868,.31,.56),.002,-.03,.073,.119,.031,.032,.008)
    box(hand,0x191b22,-.066,-.03,.073,.026,.019,.022,.005)
    box(hand,0xb9c5c8,.05,-.03,.073,.006,.032,.033,.002)
  }
  batch(hand)
  const led=new T.MeshBasicMaterial({color:0x263944})
  if(s>0)oval(hand,led,.062,-.03,.073,.003,.007,.007)
  const meshes=new Set()
  for(const part of [upper,fore,hand])part.traverse(o=>{if(o.isMesh)meshes.add(o)})
  const axis=v(),bend=v(),elbow=v(),along=v()
  function fit(part,a,b){
    part.position.copy(a)
    along.subVectors(b,a)
    part.scale.y=along.length()/.3
    part.quaternion.setFromUnitVectors(up,along.normalize())
  }
  function reach(){
    axis.subVectors(hand.position,shoulder)
    const length=axis.length()
    axis.normalize()
    bend.set(.64*s,-1,-.24).projectOnPlane(axis).normalize()
    const projection=Math.min(.32,length*.5+.0062/Math.max(.08,length))
    elbow.copy(shoulder).addScaledVector(axis,projection)
      .addScaledVector(bend,Math.sqrt(Math.max(0,.32**2-projection**2)))
    fit(upper,shoulder,elbow)
    fit(fore,elbow,hand.position)
  }
  return {s,shoulder,hand,reach,meshes,tip,led}
}

function vapor(root){
  const texture=canvasMap(128,128,c=>{
    for(let i=0;i<56;i++){
      const d=32*Math.sin(i*23),x=64+d*Math.cos(i*8),y=64+d*Math.sin(i*8)
      const g=c.createRadialGradient(x,y,0,x,y,18+12*Math.cos(i*5))
      g.addColorStop(0,'rgba(255,255,255,.34)')
      g.addColorStop(1,'rgba(255,255,255,0)')
      c.fillStyle=g
      c.fillRect(0,0,128,128)
    }
  })
  const puffs=Array.from({length:16},()=> {
    const puff=new T.Sprite(new T.SpriteMaterial({map:texture,color:0xd9e6ee,depthWrite:false}))
    root.add(puff)
    return puff
  })
  return (age,mouth)=>{
    puffs.forEach((p,i)=>{
      const t=(age-.059*i)/2.38
      p.visible=t>0 && t<1
      if(!p.visible)return
      const distance=.59*(1-Math.exp(-4*t))
      p.position.copy(mouth)
      p.position.x+=-.32*distance+t*(.14*Math.sin(2.8*i+t*4)-.35*t)
      p.position.y+=.51*t*t-.11*distance+.11*t*Math.cos(i*1.8+6*t)
      p.position.z+=distance+t*.095*Math.cos(i)
      p.scale.setScalar(.046+t*(.68+.18*Math.cos(i*7)))
      p.material.rotation=i+2*t
      p.material.opacity=.43*smooth(t,0,.055)*(1-t)**1.7
    })
  }
}

export function hoodie(scene){
  const root=group(scene,-1.08,0,.38)
  root.rotation.y=1.82
  const legs=group(root),torso=group(root,0,.89,0),body=group(torso,0,-.89,0)
  trousers(legs)
  batch(legs)
  clothes(body)
  batch(body)
  const head=group(body,0,1.673,.088)
  face(head)
  batch(head)
  const free=sleeve(body,-1),vape=sleeve(body,1)
  const cloud=vapor(body),mouth=v(),idle=v(.143,1.125,.248),toLip=v()
  const low=new T.Quaternion().setFromEuler(new T.Euler(0,-1.28,-1.34,'YXZ'))
  const high=new T.Quaternion().setFromEuler(new T.Euler(0,-1.89,-.84,'YXZ'))
  let clock=0,dropStart=null
  function update(dt){
    clock+=dt
    const t=clock%8.6
    const raise=smooth(t,.6,1.55)*(1-smooth(t,2.78,3.67))
    const breath=Math.sin(clock*1.85)
    head.rotation.set(.27+.018*breath-.135*smooth(t,2.8,3.6)*(1-smooth(t,5,6.8)),
      -.12+.075*Math.sin(clock*.82),-.036,'YXZ')
    mouth.set(0,-.084,.117).applyQuaternion(head.quaternion).add(head.position)
    vape.hand.quaternion.copy(low).slerp(high,raise)
    toLip.copy(vape.tip).applyQuaternion(vape.hand.quaternion).negate().add(mouth)
    idle.y=1.125+.009*breath
    vape.hand.position.lerpVectors(idle,toLip,raise)
    vape.led.color.setHex(t>1.55 && t<2.78?0x80faff:0x263944)
    free.hand.position.set(-.162,1.132+.009*breath,.264)
    free.hand.rotation.set(.16,1.05,.08,'YXZ')
    free.reach()
    vape.reach()
    cloud(t-3.46,mouth)
  }
  function strike(anchor){
    const arm=free.meshes.has(anchor)?vape:free
    const {hand,shoulder}=arm
    const start=hand.position.clone(),rest=hand.quaternion.clone()
    const n=v(),p=v(),z=v(),x=v(),frame=new T.Matrix4(),palm=new T.Quaternion()
    const inverse=new T.Quaternion()
    // Fold at the hips to reach low bites instead of stretching an arm to the ground.
    const lowBite=legs.children.includes(anchor)
    let lean=0
    return {meshes:arm.meshes,pose(t,point,normal){
      const reach=smooth(t,0,.64)*(1-smooth(t,1.075,1.72))
      const slap=smooth(t,.78,1)*(1-smooth(t,1.07,1.36))
      if(lowBite){
        if(!t)lean=0
        else if(!lean)lean=1.94*(1-smooth(point.y,.05,.94))
        torso.rotation.set(lean*reach,0,.31*lean*reach,'ZXY')
      }
      body.getWorldQuaternion(inverse).invert()
      body.worldToLocal(p.copy(point))
      n.copy(normal).applyQuaternion(inverse)
      z.subVectors(p,shoulder).projectOnPlane(n).normalize()
      if(z.lengthSq()<.01)z.set(1,0,0).projectOnPlane(n).normalize()
      x.crossVectors(n,z)
      palm.setFromRotationMatrix(frame.makeBasis(x,n,z))
      hand.quaternion.copy(rest).slerp(palm,reach)
      p.addScaledVector(n,.038+.17*(1-slap)).addScaledVector(z,-.064)
      hand.position.lerpVectors(start,p,reach)
      hand.position.y+=.12*Math.sin(reach*Math.PI)
      arm.reach()
    }}
  }
  function fall(time){
    if(!dropStart){
      dropStart=[free,vape].map(({hand})=>({pos:hand.position.clone(),q:hand.quaternion.clone()}))
    }
    const buckle=smooth(time,.08,.91)*(1-smooth(time,.94,1.6))
    const tip=smooth(time,.48,1.67)
    const settle=smooth(time,1.6,1.93)
    root.rotation.set(0,1.82+.95*smooth(time,.06,1.23),0)
    root.rotateX(-1.57*tip-.32*buckle+.065*Math.sin(settle*Math.PI))
    root.position.y=.16*tip
    torso.rotation.x=.56*buckle+.042*tip
    head.rotation.x=.28*(1-tip)
    for(const arm of [free,vape]){
      const start=dropStart[arm===free?0:1]
      const t=smooth(time,0,1.48)
      arm.hand.position.set(arm.s*(.15+.32*t),1.13-.25*t,.25-.3*t+.23*buckle)
      const loose=smooth(time,.04,.68)
      arm.hand.position.lerp(start.pos,1-loose)
      arm.hand.rotation.set(1.3*t,-arm.s*1.24,0)
      arm.hand.quaternion.slerp(start.q,1-loose)
      arm.reach()
    }
    vape.led.color.setHex(0x263944)
    cloud(-1,mouth)
  }
  function reset(){
    root.rotation.set(0,1.82,0)
    dropStart=null
    torso.rotation.set(0,0,0)
    root.position.y=clock=0
    update(0)
  }
  reset()
  return {root,update,reset,fall,strike}
}
