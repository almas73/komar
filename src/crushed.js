import * as T from 'three'
import { batch, group, mesh, oval, rod, wire } from './model.js'

// Crushed silhouette in millimetres. Local Y is the struck surface's normal.
export function crushedMosquito(parent){
  const remains=group(parent,0,-.285,0)
  const shell=new T.MeshStandardMaterial({color:0x1c141c,roughness:.52,emissive:0x0a060a})
  const stripe=new T.MeshBasicMaterial({color:0xb9a788})
  const blood=new T.MeshStandardMaterial({color:0x99061a,roughness:.25,emissive:0x300208})
  const smear=new T.MeshBasicMaterial({color:0x610714,transparent:true,opacity:.81,depthWrite:false})
  const film=new T.MeshBasicMaterial({color:0xacc5ce,transparent:true,opacity:.53,side:T.DoubleSide,depthWrite:false})
  const rib=new T.MeshBasicMaterial({color:0x54636b})
  const pool=group(remains,.32,0,.74)

  // Directional impact streaks, with more spread after a full feed.
  for(let i=0;i<32;i++){
    const a=i*2.4,r=i<13?.44+(i%4)*.13:1.92+(i*7%11)*.246
    const size=i<13?.62+(i%3)*.13:.052+(i%5)*.033
    const spot=oval(pool,smear,Math.sin(a)*r+r*.24,.026,Math.cos(a)*r+r*.32,
      size,.018,size*(1.2+i%4*.43),10)
    spot.rotation.y=a
  }
  batch(pool)
  const pieces=group(remains)

  // Flattened thorax, skewed head and kinked mouthparts.
  oval(pieces,shell,-.15,.21,-.17,1.18,.19,.96,16).rotation.y=.53
  oval(pieces,shell,-.59,.16,-1.24,.77,.119,.51,12).rotation.y=-.54
  oval(pieces,shell,-1.25,.15,-1.13,.32,.13,.34)
  oval(pieces,shell,-.28,.21,-1.65,.35,.11,.24)
  wire(pieces,stripe,[[-.96,.32,-.42],[-.58,.39,-.21],[-.42,.39,.13]],.067)
  wire(pieces,stripe,[[.06,.385,-.54],[.44,.37,-.22],[.33,.35,.25]],.056)
  const limbs=[
    [[-.65,-.54],[-2.02,-1.52],[-1.81,-2.36],[-3.4,-2.72],[-3.74,-2.33]],
    [[-.74,.02],[-2.61,-.54],[-3.18,.42],[-4.15,.1],[-4.65,.49]],
    [[-.52,.44],[-2.15,1.1],[-1.48,2.96],[-2.08,3.66],[-1.55,4.17]],
    [[.49,-.63],[1.44,-1.93],[2.46,-1.81],[2.63,-3.18],[3.36,-3.68]],
    [[.77,-.06],[2.08,.42],[2.74,-.61],[4.5,-.3],[5.19,-1.02]],
    [[.42,.4],[1.97,1.98],[1.44,2.53],[2.9,3.79],[3.68,3.71]]
  ]
  function brokenLine(points,weight){
    for(let i=1;i<points.length;i++){
      const [x,z]=points[i-1],[u,w]=points[i]
      const width=weight*(1-i*.148)
      rod(pieces,shell,[x,.149,z],[u,.149,w],width,width*.76,7)
      if(i===2)rod(pieces,stripe,[x,.15,z],[x+(u-x)*.18,.15,z+(w-z)*.18],width*1.08,width,7)
    }
  }
  for(const limb of limbs)brokenLine(limb,.124)
  brokenLine([[-.8,-1.54],[-1.3,-2.6],[-.95,-3.04],[-1.51,-3.75]],.095)
  brokenLine([[-1.01,-1.44],[-1.62,-2],[-2.41,-1.95]],.048)
  brokenLine([[-.47,-1.59],[.27,-2.26],[.19,-2.78]],.048)

  // Offset, overlapping plates replace the round segmented abdomen.
  oval(pieces,blood,.77,.13,1.64,1.11,.105,1.42,17).rotation.y=.62
  for(const [x,z,width,angle] of [[.03,.54,.83,.72],[.49,.92,1.08,.45],
    [.93,1.38,.85,.26],[1.21,1.94,.96,-.28],[.94,2.41,.69,-.6],[.42,2.78,.57,-.84]]){
    const plate=group(pieces,x,.215,z)
    plate.rotation.y=angle
    oval(plate,shell,0,0,0,width,.09,.345)
    wire(plate,stripe,[[-width*.78,.042,.13],[0,.084,.21],[width*.59,.044,.18]],.038)
  }
  // Each wing has its own torn perimeter and folds along its central vein.
  function wing(outline,crease){
    const vertices=[]
    for(let i=0;i<outline.length;i++){
      const [x,z]=outline[i],[u,w]=outline[(i+1)%outline.length]
      const a=[x,.08+(i%3)*.059,z],b=[u,.08+((i+1)%3)*.059,w]
      vertices.push(...a,...b,...crease)
      rod(pieces,rib,a,b,.025)
      if(i%2===0)rod(pieces,rib,a,crease,.017)
    }
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
    geo.computeVertexNormals()
    mesh(pieces,geo,film)
  }
  wing([[-.5,0],[-2.8,-.26],[-4.74,.53],[-4.3,.67],[-5.15,1.06],[-4.39,1.54],[-3.2,1.32],[-2.87,.87],[-2.69,1.24]],[-2.68,.36,.56])
  wing([[.53,.21],[2.29,.24],[3.64,1.15],[3.11,1.31],[3.52,1.89],[2.35,1.53],[1.91,1.76]],[2.25,.48,.93])
  wing([[3.69,1.56],[4.91,2.06],[5.12,2.68],[4.34,2.46],[3.94,2.01]],[4.35,.17,2.11])
  batch(pieces)
  remains.traverse(m=>{m.castShadow=m.receiveShadow=false})
  remains.visible=false
  return {
    show(fill){
      pool.scale.setScalar(.72+.54*fill)
      remains.visible=true
    },
    hide(){remains.visible=false}
  }
}
