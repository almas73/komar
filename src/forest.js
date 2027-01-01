import * as T from 'three'
import { v, tau } from './model.js'

const {sin,cos,max,min,hypot}=Math
const clamp=T.MathUtils.clamp
export function elevation(x,z){
  const r=hypot(x,z)
  const hill=.48+.34*sin(x*.86+z*.24)+.5*cos(z*.57-x*.13)+.23*sin(z*1.76+x*.5)+.14*sin(x*2.57+z)
  return clamp((r-1.55)/4,0,1)*hill+max(0,r-8)*.075+.018*sin(13*x)*sin(8*z)*min(1,max(0,r-1.5))
}

// Group nearby triangles for frustum culling. Keep high canopy separate so
// looking down at the keys can skip the treetops even within the same tile.
class Facets {
  constructor(tileSize=0){
    this.tileSize=tileSize
    this.tiles=new Map()
  }
  tri(a,b,c,col,light=1,bLight=light,cLight=light){
    const size=this.tileSize
    const id=size ? Math.floor(a.x/size)+64*Math.floor(a.z/size)+(a.y>6?4096:0) : 0
    let tile=this.tiles.get(id)
    if(!tile){
      tile={used:0,positions:new Float32Array(9216),colors:new Uint16Array(9216)}
      this.tiles.set(id,tile)
    }
    const i=tile.used
    if(i===tile.positions.length){
      const positions=new Float32Array(i*2), colors=new Uint16Array(i*2)
      positions.set(tile.positions)
      colors.set(tile.colors)
      tile.positions=positions
      tile.colors=colors
    }
    const p=tile.positions
    p[i]=a.x; p[i+1]=a.y; p[i+2]=a.z
    p[i+3]=b.x; p[i+4]=b.y; p[i+5]=b.z
    p[i+6]=c.x; p[i+7]=c.y; p[i+8]=c.z
    for(let j=0;j<9;j+=3){
      const scale=65535*(j===0?light:j===3?bLight:cLight)
      tile.colors[i+j]=Math.round(col.r*scale)
      tile.colors[i+j+1]=Math.round(col.g*scale)
      tile.colors[i+j+2]=Math.round(col.b*scale)
    }
    tile.used+=9
  }
  draw(scene,shadow=false){
    const material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
    for(const tile of this.tiles.values()){
      const geo=new T.BufferGeometry()
      geo.setAttribute('position',new T.BufferAttribute(tile.positions.subarray(0,tile.used),3))
      geo.setAttribute('color',new T.BufferAttribute(tile.colors.subarray(0,tile.used),3,true))
      geo.computeVertexNormals()
      geo.computeBoundingBox()
      geo.computeBoundingSphere()
      const mesh=new T.Mesh(geo,material)
      mesh.receiveShadow=true
      mesh.castShadow=shadow
      scene.add(mesh)
    }
    this.tiles.clear()
  }
}

export function forest(scene,mobile=false){
  let seed=73
  function rand(min=0,max=1){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    return min+seed/4294967296*(max-min)
  }
  const pick=list=>list[Math.floor(rand(0,list.length))]
  const around=(p,a,r,h=0)=>v(p.x+sin(a)*r,p.y+h,p.z+cos(a)*r)
  const radial=(r,a=rand(0,tau))=>v(sin(a)*r,elevation(sin(a)*r,cos(a)*r),cos(a)*r)
  const colors=list=>list.map(c=>new T.Color(c))
  const bark=colors([0x4c3933,0x52443c,0x403431,0x564338,0x463833])
  const green=colors([0x45612f,0x4d682f,0x6e792f,0x395b33,0x759141,0x2c5335])
  const leaf=colors([0x1d4836,0x273f29,0x385832,0x2e583d,0x224634])
  const moss=colors([0x414932,0x344729,0x505533,0x323d29])
  const stones=colors([0x636260,0x575052,0x4c4746,0x393b3f])
  const earth=colors([0x584535,0x624c3c,0x514331,0x5b4a3c])
  const litter=colors([0x916434,0x987744,0x754229,0x934727,0xb88846,0x783d23])
  const ground=new Facets(),trees=new Facets(7),understory=new Facets(5.5),crowns=new Facets(10)
  const grid=i=>Math.sign(i)*(.133*Math.abs(i)+.000019*Math.abs(i)**3.5)
  let last
  for(let i=-60;i<=60;i++){
    const row=[]
    for(let j=-60;j<=60;j++){
      const x=grid(i),z=grid(j),r=hypot(x,z)
      const p=v(x,elevation(x,z),z)
      row.push(p)
      if(last && row.length>1) {
        const k=j+60
        const col=pick(r<rand(1.55,2.55)+.25*cos(5*x)?earth:moss)
        const light=rand(.82,1.06)*(.82+.18*cos(3*x+sin(5*z)))
        ground.tri(last[k-1],last[k],p,col,light)
        ground.tri(last[k-1],p,row[k-1],col,light*rand(.87,1.13))
      }
    }
    last=row
  }
  function branch(dest,a,b,r1,r2,col,sides=6) {
    const dir=b.clone().sub(a).normalize()
    const axis=v(0,0,1).cross(dir)
    if(axis.lengthSq()<.01)axis.set(1,0,0)
    axis.normalize()
    const across=dir.clone().cross(axis)
    let oldA,oldB
    for(let i=0;i<=sides;i++){
      const theta=tau*i/sides
      const d=axis.clone().multiplyScalar(cos(theta)).addScaledVector(across,sin(theta))
      const a1=a.clone().addScaledVector(d,r1),b1=b.clone().addScaledVector(d,r2)
      if(i){
        const k=rand(.7,1.12)
        dest.tri(oldA,a1,b1,col,k)
        dest.tri(oldA,b1,oldB,col,k)
      }
      oldA=a1;oldB=b1
    }
  }
  const rockGeo=new T.DodecahedronGeometry(1,0).attributes.position
  const shape=new T.Matrix4(),rotation=new T.Euler()
  const corners=[v(),v(),v()]
  function rock(dest,p,w,h,d,col,mossy=false){
    const yaw=rand(0,tau),pitch=rand(-.35,.35)
    shape.makeRotationFromEuler(rotation.set(pitch,yaw,0,'YXZ')).setPosition(p)
    for(let i=0;i<rockGeo.count;i+=3){
      for(let j=0;j<3;j++){
        const pt=corners[j].fromBufferAttribute(rockGeo,i+j)
        pt.set(pt.x*w,pt.y*h,pt.z*d).applyMatrix4(shape)
      }
      const onTop=mossy && (corners[0].y+corners[1].y+corners[2].y)/3>p.y+.35*h
      dest.tri(corners[0],corners[1],corners[2],onTop?pick(moss):col,rand(.73,1.16))
    }
  }
  function tree(p,r,height,near){
    const col=pick(bark)
    const base=p.clone();base.y-=.24
    const lean=rand(0,tau)
    const end=around(p,lean,rand(.15,1.45),height)
    const at=t=>p.clone().lerp(end,t)
    const dest=near?trees:crowns
    const n=near?10:6
    branch(dest,base,at(.09),1.68*r,r,col,n)
    branch(dest,at(.085),at(.53),r,.74*r,col,n)
    branch(dest,at(.52),end,.75*r,.06*r,col,n)
    if(near){
      for(let i=0;i<8;i++){
        const a=rand(0,tau)
        const foot=around(p,a,r*rand(2.1,5))
        foot.y=elevation(foot.x,foot.z)-.045
        branch(trees,foot,around(p,a,r*.72,r*rand(1.2,3.9)),r*.22,r*.62,col,5)
        const y=rand(.3,2)
        branch(trees,around(at(y/height),a,r*.96),around(at(.43),a,r*.76),r*rand(.04,.13),r*.029,pick(bark),4)
      }
    }
    for(let i=0;i<(near?9:5);i++){
      const t=rand(.19,.86), a=i*2.4+lean
      const fork=around(at(t),a,rand(.57,1.56),rand(.45,1.75))
      const tip=around(fork,a+.35,rand(.6,1.54),rand(.14,.94))
      branch(dest,at(t),fork,r*.42,r*.18,col,5)
      branch(dest,fork,tip,r*.19,r*.04,col,4)
      if(near)branch(dest,fork,around(fork,a-1,.8,.53),r*.16,.01,col,4)
      for(let k=0;k<3;k++){
        const center=around(tip,rand(0,tau),rand(.1,1.18),rand(-.15,.6))
        rock(crowns,center,rand(.89,1.8),rand(.55,1.05),rand(.9,1.5),pick(leaf))
      }
    }
    rock(crowns,end,2,1.7,2,pick(leaf))
  }
  for(const [x,z,r] of [[-3,.19,.34],[-2.3,2.8,.23],[.52,-3.26,.35],[3.28,-1.7,.25],[-3.52,-2.48,.21],[2.54,3.59,.27],[4.36,.36,.27]]){
    tree(v(x,elevation(x,z),z),r,rand(9,14),true)
  }
  for(let i=0;i<208;i++){
    const d=Math.sqrt(rand(18,680))
    tree(radial(d),rand(.1,.37),rand(7,16),d<10)
  }
  for(let i=0;i<104;i++){
    const p=radial(rand(2.25,13)),s=rand(.11,.84)
    rock(trees,p,s,s*rand(.55,1.43),s*rand(.62,1.45),pick(stones),true)
  }
  for(let i=0;i<460;i++){
    const p=radial(rand(.45,5.5)),s=rand(.008,.06)
    rock(ground,p,s,s*.45,s*.82,pick(stones))
  }
  for(let i=0;i<2900;i++){
    const p=radial(rand(.33,6.6))
    p.y+=rand(.005,.019)
    const a=rand(0,tau),l=rand(.018,.063),col=pick(litter)
    const tail=around(p,a,l,.005),tip=around(p,a,-l,rand(0,.024))
    ground.tri(tail,around(p,a+1.57,l*.42),tip,col)
    ground.tri(tip,around(p,a-1.57,l*.42),tail,col,.74)
  }
  for(let i=0;i<84;i++){
    const a=rand(0,tau), start=radial(rand(1.44,5.6))
    const end=around(start,a,rand(.16,.9))
    end.y=elevation(end.x,end.z)+.014
    start.y+=.02
    const mid=start.clone().lerp(end,.58)
    const r=rand(.007,.027)
    branch(ground,start,mid,r,r*.76,pick(bark))
    branch(ground,mid,end,r*.76,r*.29,pick(bark))
    branch(ground,mid,around(mid,a+.61,.2,.06),r*.67,.002,pick(bark),4)
  }
  // Thin decorative foliage on phones, keeping trees and solid obstacles identical.
  const grassCount=mobile?5600:9100
  const fernCount=mobile?75:124
  const shrubCount=mobile?210:310
  for(let i=0;i<grassCount;i++){
    const dist=rand(1.25,11)
    const p=radial(dist)
    if(dist<1.92 && rand()<.91) continue
    const scale=rand(.052,.28)*clamp((dist-1.1)*.71,.21,1.7)*(.73+.29*sin(p.x*3+p.z*5))
    const col=pick(green)
    for(let j=0;j<9;j++){
      const a=rand(0,tau), h=scale*rand(.53,1.52)
      const start=around(p,a,rand(0,.093),-.025)
      const w=rand(.006,.017)
      const tip=around(start,a,h*rand(.19,.82),h)
      const left=around(start,a+1.57,w),right=around(start,a-1.57,w)
      understory.tri(left,right,tip,col,.22,.36,rand(.85,1.6))
    }
  }
  function fern(p,size){
    for(let j=0;j<9;j++){
      const a=tau*j/9+rand(-.18,.18),l=size*rand(.52,1.12),rise=rand(.25,.78)
      const point=t=>around(p,a,l*t,l*(sin(t*2.77)*.44+t*rise))
      const col=pick(green)
      for(let i=1;i<=9;i++){
        const t=i/10,m=point(t),n=point(t+.14)
        const w=l*(1-t*.71)*.154
        for(const s of [-1,1]){
          const edge=around(m,a+s*1.13,w,.017)
          understory.tri(m,edge,n,col,t*.7+.18,t+.32,t+.09)
          understory.tri(m,point(t-.1),around(m,a+s*1.57,.008),col,.71)
        }
      }
    }
  }
  for(let i=0;i<fernCount;i++)fern(radial(rand(1.86,8.8)),rand(.21,.72))
  for(let i=0;i<shrubCount;i++){
    const p=radial(rand(2.2,13)),size=rand(.23,.9)
    const col=pick(leaf)
    for(let j=0;j<34;j++){
      const a=rand(0,tau)
      const root=around(p,a,rand(.01,.4)*size,rand(.11,.64)*size)
      const tip=around(root,a,.34*size,rand(.04,.4)*size)
      const mid=root.clone().lerp(tip,.46)
      for(const t of [-1,1])understory.tri(root,around(mid,a+t*1.57,.104*size,.04),tip,col,.35,1,1.21)
    }
  }
  ground.draw(scene)
  trees.draw(scene,true)
  understory.draw(scene)
  crowns.draw(scene)
}
