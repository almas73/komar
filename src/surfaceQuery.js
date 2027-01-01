import * as T from 'three'

// The moving parts use rigid transforms (and some scale), never vertex
// deformation. Index their triangles once in local space. Adjacent triangles
// are usually from the same contour, finger, lock of hair or panel.
function indexGeometry(geometry){
  const {index,attributes:{position}}=geometry
  const vertex=(out,i)=>out.fromBufferAttribute(position,index?index.getX(i):i)
  const point=new T.Vector3()
  function build(first,end){
    const box=new T.Box3()
    if(end-first<=3*32){
      for(let i=first;i<end;i++)box.expandByPoint(vertex(point,i))
      return {box,first,end}
    }
    const mid=first+3*Math.floor((end-first)/6)
    const left=build(first,mid),right=build(mid,end)
    box.copy(left.box).union(right.box)
    return {box,left,right}
  }
  const root=build(0,index?.count??position.count)
  if(!geometry.boundingSphere)geometry.computeBoundingSphere()
  return {root,vertex}
}

// A cast only consumes the nearest hit. Reuse one result, with its point in
// world space and face normal in local space for attachment to moving limbs.
export function surfaceQuery(surfaces){
  const shared=new Map()
  const parts=surfaces.map(mesh=>{
    const geo=mesh.geometry
    if(!shared.has(geo))shared.set(geo,indexGeometry(geo))
    return {mesh,...shared.get(geo)}
  })
  const inverse=new T.Matrix4(),sphere=new T.Sphere()
  const ray=new T.Ray(),end=new T.Vector3(),segment=new T.Box3()
  const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),hit=new T.Vector3()
  const best={object:null,distance:0,point:new T.Vector3(),face:{normal:new T.Vector3()}}
  function trace(node,part,from){
    if(!segment.intersectsBox(node.box))return
    if(node.left){
      trace(node.left,part,from)
      trace(node.right,part,from)
      return
    }
    const {mesh,vertex}=part
    const side=mesh.material.side
    for(let i=node.first;i<node.end;i+=3){
      vertex(a,i)
      vertex(b,i+1)
      vertex(c,i+2)
      const found=side===T.BackSide ? ray.intersectTriangle(c,b,a,true,hit)
        : ray.intersectTriangle(a,b,c,side!==T.DoubleSide,hit)
      if(!found)continue
      hit.applyMatrix4(mesh.matrixWorld)
      const distance=from.distanceTo(hit)
      if(distance>best.distance || (distance===best.distance && best.object))continue
      best.distance=distance
      best.point.copy(hit)
      best.object=mesh
      T.Triangle.getNormal(a,b,c,best.face.normal)
    }
  }
  return (from,direction,range,ignored)=>{
    best.object=null
    best.distance=range
    for(const part of parts){
      const {mesh}=part
      if(ignored?.has(mesh))continue
      sphere.copy(mesh.geometry.boundingSphere).applyMatrix4(mesh.matrixWorld)
      if(sphere.center.distanceToSquared(from)>(sphere.radius+best.distance)**2)continue
      inverse.copy(mesh.matrixWorld).invert()
      ray.origin.copy(from).applyMatrix4(inverse)
      ray.direction.copy(direction).transformDirection(inverse)
      end.copy(from).addScaledVector(direction,best.distance).applyMatrix4(inverse)
      segment.min.copy(ray.origin).min(end)
      segment.max.copy(ray.origin).max(end)
      trace(part.root,part,from)
    }
    return best.object?best:null
  }
}
