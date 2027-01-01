import * as T from 'three'
import { group, mesh, batch, oval, rod, form, box, wire, v, tau, canvasMap, paint } from './model.js'
import { lock } from './portrait.js'

const red=0xb91e33, rib=0x93172b, piping=0xde3744, dark=0x541221
const slate=0x474b54, charcoal=0x252830, skin=0xe4af88, hair=0x412a20
const smooth=T.MathUtils.smoothstep
const up=v(0,1,0)

// Open front, rolled hem and a darker reverse lining around the face.
function hood(head){
  const rows=[
    [-.236,.12,.139,-.017,.05],[-.196,.136,.151,-.02,.32],
    [-.139,.144,.156,-.025,.62],[-.083,.137,.161,-.019,.81],
    [-.01,.137,.168,-.014,.85],[.064,.136,.163,-.009,.79],
    [.113,.121,.149,-.006,.68],[.146,.092,.124,-.007,.51],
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

function face(head){
  form(head,new T.MeshStandardMaterial({color:skin,roughness:.86}),[
    [-.144,.034,.039,.057],[-.136,.052,.062,.046],[-.115,.073,.081,.03],
    [-.082,.086,.097,.016],[-.055,.094,.101,.011],[-.033,.099,.101,.007],
    [-.014,.099,.099,.004],[.009,.101,.11,.001],[.068,.1,.109],
    [.118,.086,.09],[.145,.059,.066],[.153,.027,.03]
  ],36)
  for(const s of [-1,1]){
    const eye=group(head,.04*s,-.014,.094)
    eye.rotation.y=.37*s
    oval(eye,0xe5d6c6,0,0,0,.02,.006,.005,16)
    oval(eye,0x583f29,-.002,-.001,.004,.006,.0056,.002)
    oval(eye,0x211b18,-.002,0,.006,.0037,.004,.001)
    oval(eye,0xffefc6,-.004,.001,.007,.0012,.0012,.0006,8)
    wire(eye,0x5a392b,[[-.02,0,0],[-.007,.005,.005],[.008,.006,.004],[.021,.001,0]],.0016)
    lock(eye,0x62412d,[[-s*.026,.014,.014],[-s*.008,.018,.014],[s*.016,.022,.01],[s*.031,.017,.004]],.005,.003)
    oval(head,0xd69978,.013*s,-.053,.114,.01,.007,.01)
    oval(head,0x754332,.012*s,-.057,.122,.004,.002,.002)
    lock(head,0xb46957,[[0,-.08,.114],[s*.008,-.079,.114],[s*.02,-.081,.11],[s*.026,-.083,.108]],.003,.003)
  }
  form(head,skin,[[-.06,.009,.008,.115],[-.053,.015,.016,.121],
    [-.044,.013,.016,.119],[-.018,.009,.01,.106],[.007,.012,.008,.105]],16)
  oval(head,0x512a24,0,-.084,.112,.023,.0045,.0035,16)
  oval(head,0xc37a63,0,-.09,.111,.021,.004,.005,16)
  oval(head,hair,0,.099,-.003,.108,.062,.124,20)
  for(let i=0;i<10;i++){
    const x=(i-4.5)*.019,z=.113-3*x*x
    lock(head,[hair,0x503326,0x604030][i%3],[
      [.034+x*.55,.145,.048],[x+.024,.112,z-.011],[x,.079,z],
      [x-.017,.048+.019*Math.sin(i*1.32)+.14*x,z-.003]
    ],.015,.009)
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
