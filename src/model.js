import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

export const v = (x,y,z) => new T.Vector3(x,y,z)
export const tau = Math.PI * 2
const paints = new Map()
const plainPaints=new WeakSet()
const solidColors=new T.MeshStandardMaterial({roughness:.84,flatShading:true,vertexColors:true})
export function paint(color, roughness=.84, metalness=0) {
  if (color.isMaterial) return color
  const key = [color,roughness,metalness].join()
  if (!paints.has(key)){
    const material=new T.MeshStandardMaterial({color,roughness,metalness,flatShading:true})
    if(roughness===.84 && metalness===0)plainPaints.add(material)
    paints.set(key,material)
  }
  return paints.get(key)
}
export function group(parent,x=0,y=0,z=0) {
  const obj = new T.Group()
  obj.position.set(x,y,z)
  parent.add(obj)
  return obj
}
export function mesh(parent,geo,color,x=0,y=0,z=0) {
  const obj = new T.Mesh(geo,paint(color))
  obj.position.set(x,y,z)
  obj.castShadow = obj.receiveShadow = true
  parent.add(obj)
  return obj
}
export function box(parent,c,x,y,z,w,h,d,r=0) {
  return mesh(parent,r ? new RoundedBoxGeometry(w,h,d,1,r) : new T.BoxGeometry(w,h,d),c,x,y,z)
}
export function oval(parent,c,x,y,z,w,h,d,n=12) {
  const o = mesh(parent,new T.SphereGeometry(1,n,Math.max(6,n*.66|0)),c,x,y,z)
  o.scale.set(w,h,d)
  return o
}
export function rod(parent,c,a,b,r,s=r,n=10) {
  const start = v(...a), end = v(...b)
  const delta = end.clone().sub(start)
  const obj = mesh(parent,new T.CylinderGeometry(s,r,delta.length(),n),c)
  obj.position.lerpVectors(start,end,.5)
  obj.quaternion.setFromUnitVectors(v(0,1,0),delta.normalize())
  return obj
}
export function wire(parent,c,points,r) {
  const path = new T.CatmullRomCurve3(points.map(p=>v(...p)))
  return mesh(parent,new T.TubeGeometry(path,points.length*5,r,7,false),c)
}

// Each horizontal contour gives height, radii, and forward and lateral offsets.
export function form(parent,c,rows,n=16) {
  const pos=[], indices=[]
  rows.forEach(([y,w,d,z=0,x=0],j)=>{
    for(let i=0;i<n;i++) {
      const angle=tau*(i+.5)/n
      pos.push(x+w*Math.sin(angle),y,z+d*Math.cos(angle))
      if(j) {
        const a=(j-1)*n+i, b=(j-1)*n+(i+1)%n
        indices.push(a,b,a+n,b,b+n,a+n)
      }
    }
  })
  const top=(rows.length-1)*n
  for(let i=1;i<n-1;i++) indices.push(0,i+1,i,top,top+i,top+i+1)
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return mesh(parent,geo,c)
}
export function canvasMap(w,h,draw) {
  const el=document.createElement('canvas')
  el.width=w; el.height=h
  draw(el.getContext('2d'),w,h)
  const tex=new T.CanvasTexture(el)
  tex.colorSpace=T.SRGBColorSpace
  tex.anisotropy=4
  return tex
}

// Bake stationary pieces within a local coordinate system. Keep joints separate.
export function batch(root) {
  root.updateWorldMatrix(true,true)
  const inv=root.matrixWorld.clone().invert()
  const sets=new Map()
  root.traverse(o=>{
    if(!o.isMesh)return
    const geo=o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()
    geo.applyMatrix4(new T.Matrix4().multiplyMatrices(inv,o.matrixWorld))
    if(!o.material.map) geo.deleteAttribute('uv')
    // Different colors can share a draw call when their surface finish matches.
    let material=o.material
    if(plainPaints.has(material)){
      const colors=new Float32Array(geo.attributes.position.count*3)
      for(let i=0;i<colors.length;i+=3)material.color.toArray(colors,i)
      geo.setAttribute('color',new T.BufferAttribute(colors,3))
      material=solidColors
    }
    if(!sets.has(material))sets.set(material,[])
    sets.get(material).push(geo)
    o.geometry.dispose()
  })
  root.clear()
  for(const [mat,geos] of sets) mesh(root,mergeGeometries(geos),mat)
}
