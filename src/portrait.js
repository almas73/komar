import * as T from 'three'
import { form, group, mesh, oval, wire, v, tau } from './model.js'

const skin=0xe0aa8a, brow=0x634232, lip=0xbd7967
const umber=0x493126, chestnut=0x694834, straw=0x946b47

// Tapered locks with a flattened section, measured in the head's local frame.
export function lock(head,color,path,width,depth,normal=[0,0,1]){
  const curve=new T.CatmullRomCurve3(path.map(p=>v(...p)))
  const pos=[],idx=[],sides=8
  const steps=path.length*4
  const side=v(),out=v(),ref=v(...normal)
  for(let i=0;i<=steps;i++){
    const t=i/steps, p=curve.getPoint(t), along=curve.getTangent(t)
    side.crossVectors(ref,along).normalize()
    out.crossVectors(along,side)
    const scale=(.58+.54*Math.sin(Math.PI*t))*(1-t**4)+.015
    for(let j=0;j<sides;j++){
      const a=tau*j/sides
      const q=p.clone().addScaledVector(side,width*Math.cos(a)*scale).addScaledVector(out,depth*Math.sin(a)*scale)
      pos.push(q.x,q.y,q.z)
      const k=i*sides+j, l=i*sides+(j+1)%sides
      if(i)idx.push(k-sides,l-sides,k,l-sides,l,k)
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  mesh(head,geo,color)
}

function hair(head){
  // Long nape and a low left part, with the ends flicking away from the neck.
  form(head,umber,[
    [-.151,.081,.039,-.086],[-.116,.126,.071,-.08],[-.04,.126,.092,-.064],
    [.051,.129,.11,-.045],[.115,.113,.106,-.025],[.155,.072,.079,-.015],[.17,.025,.026,-.015]
  ],28)
  for(let i=0;i<13;i++){
    const a=(i/12-.5)*3.24, x=Math.sin(a), z=-Math.cos(a)
    lock(head,[chestnut,0x543b2d,0x765038,umber][i%4],[
      [-.035+.05*x,.152,.064*z],[.113*x,.091,.121*z-.024],
      [.123*x,.006,.136*z-.02],[.122*x,-.074,.134*z-.014],
      [.151*x,-.138+.015*Math.cos(4*i),.158*z-.022]
    ],.028,.016,[x,0,z])
  }
  for(const s of [-1,1]){
    for(let i=0;i<4;i++){
      const d=.018*i
      lock(head,[0x775138,0x5f402d,0x815938,0x4e3527][i],[
        [-.045,.136,.072-d],[s*.094,.099,.075-d],
        [s*(.108+d*.35),.026,.054-d],[s*(.111+d*.35),-.047,.04-d],
        [s*(.118+d*.4),-.096,.018-d],[s*(.146+d*.35),-.121-.009*i,-.012-d]
      ],.022,.014,[s,0,.28])
    }
  }
  for(let i=0;i<6;i++){
    const d=.01*i
    lock(head,[chestnut,straw,0x745239,0x80593b,0x5b4031,chestnut][i],[
      [-.056,.111+d*.48,.088-d*.55],[-.02,.103+d,.115-d*.58],
      [.048,.086+d,.112-d*.6],[.103,.077+d*.65,.067-d*.64],
      [.133,.032+d*.55,.001-d]
    ],.015,.011)
  }
  lock(head,straw,[[-.055,.119,.087],[-.09,.091,.08],[-.11,.025,.057],[-.115,-.05,.053],[-.133,-.112,.016]],.009,.007)
}

export function portrait(head) {
  // Shape the cheeks, eye sockets and lower jaw on a single continuous surface.
  const rows=[
    [-.148,.031,.042,.031],[-.141,.055,.067,.026],[-.129,.074,.081,.023],
    [-.113,.085,.087,.018],[-.094,.092,.094,.013],[-.071,.097,.099,.011],
    [-.046,.105,.106,.007],[-.031,.106,.106,.005],[-.016,.106,.105,.003],
    [.003,.107,.108,.004],[.024,.108,.11,.003],[.073,.108,.111,-.001],
    [.109,.098,.097,-.004],[.14,.07,.067,-.01],[.156,.026,.025,-.01]
  ]
  const face=form(head,new T.MeshStandardMaterial({vertexColors:true,roughness:.85}),rows,56)
  const p=face.geometry.attributes.position
  const colors=[], complexion=new T.Color(skin), shadow=new T.Color(0x765343)
  for(let i=0;i<p.count;i++){
    const x=Math.abs(p.getX(i)),y=p.getY(i),z=p.getZ(i)
    const eye=Math.exp(-(((x-.044)/.029)**2+((y+.019)/.015)**2))
    if(z>0) p.setZ(i,z-.007*eye+.004*Math.exp(-(((x-.056)/.028)**2+((y+.05)/.017)**2)))
    const shade=T.MathUtils.smoothstep(-y+.34*x,.094,.137)
    const tint=complexion.clone().lerp(shadow,shade*(.43+.07*Math.sin(i*74))+.13*eye)
    colors.push(tint.r,tint.g,tint.b)
  }
  face.geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  face.geometry.computeVertexNormals()
  for(const s of [-1,1]){
    oval(head,skin,s*.105,-.037,.002,.017,.035,.022)
    oval(head,lip,s*.117,-.037,.007,.008,.02,.013)
    const eye=group(head,s*.042,-.019,.096)
    eye.rotation.y=s*.39
    oval(eye,0xd8c6b2,0,0,0,.021,.0078,.0065,18)
    oval(eye,0x5b4733,-s*.001,-.001,.005,.0066,.0063,.002,16)
    oval(eye,0x211a17,-s*.001,-.001,.0066,.0034,.004,.001,12)
    oval(eye,0xfff1ce,-.002,.001,.0077,.0012,.001,.0006)
    wire(eye,0x744632,[[-.021,0,0],[-.01,.006,.005],[.005,.007,.006],[.021,.001,.001]],.0015)
    wire(eye,0xc38d73,[[-.02,-.001,.001],[0,-.007,.004],[.02,0,0]],.0016)
    lock(eye,brow,[[-s*.027,.017,.016],[-s*.01,.021,.013],[s*.011,.022,.01],[s*.034,.015,.006]],.0046,.003)
    oval(head,0xca8d72,s*.014,-.061,.113,.01,.0075,.011)
    oval(head,0x764635,s*.012,-.064,.122,.005,.0023,.0028)
    lock(head,0x835540,[[s*.002,-.074,.111],[s*.015,-.076,.11],[s*.028,-.082,.106],[s*.039,-.094,.1]],.0068,.0035)
    lock(head,lip,[[0,-.087,.11],[s*.009,-.086,.11],[s*.021,-.089,.107],[s*.031,-.092,.103]],.0037,.003)
  }
  form(head,skin,[[-.067,.008,.009,.114],[-.06,.015,.016,.12],[-.052,.016,.018,.12],
    [-.042,.013,.016,.117],[-.018,.009,.009,.109],[.006,.012,.007,.105]],16)
  oval(head,0xc48876,0,-.095,.106,.024,.005,.006,18)
  wire(head,0x6c4036,[[-.03,-.092,.103],[-.014,-.09,.111],[0,-.091,.112],[.014,-.09,.111],[.03,-.092,.103]],.0014)
  oval(head,0x99725c,0,-.107,.105,.011,.004,.002)
  hair(head)
}
