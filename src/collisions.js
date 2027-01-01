import * as T from 'three'

// Broad phase for the stationary forest and campsite. Each cell stores only
// triangle offsets, even for meshes that batch thousands of leaves together.
const cellSize=.25
const cell=x=>Math.floor(x/cellSize)
const id=(x,z)=>x+128*z
const radius=.0035

export function solidWorld(root) {
  const cells=new Map()
  const triangles=[]
  const triangle=new T.Triangle()
  const {a,b,c}=triangle
  const bounds=new T.Box3(), sweep=new T.Box3()
  root.updateWorldMatrix(true,true)
  root.traverse(m=>{
    if(!m.isMesh)return
    const {index,attributes:{position}}=m.geometry
    const vertex=(v,i)=>v.fromBufferAttribute(position,index?index.getX(i):i).applyMatrix4(m.matrixWorld)
    for(let i=0;i<(index?.count??position.count);i+=3){
      vertex(a,i)
      vertex(b,i+1)
      vertex(c,i+2)
      bounds.setFromPoints([a,b,c])
      const {min,max}=bounds
      if(min.y>10.1 || min.x>12.1 || min.z>12.1 || max.x< -12.1 || max.z< -12.1)continue
      const offset=triangles.length
      triangles.push(min.x,min.y,min.z,max.x,max.y,max.z,a.x,a.y,a.z,b.x,b.y,b.z,c.x,c.y,c.z)
      for(let x=cell(min.x);x<=cell(max.x);x++){
        for(let z=cell(min.z);z<=cell(max.z);z++){
          const key=id(x,z)
          if(!cells.has(key))cells.set(key,[])
          cells.get(key).push(offset)
        }
      }
    }
  })
  const data=new Float32Array(triangles)
  triangles.length=0
  const candidates=new Set()
  function gather(start,end,padding){
    sweep.makeEmpty().expandByPoint(start).expandByPoint(end).expandByScalar(padding)
    const {min,max}=sweep
    candidates.clear()
    for(let x=cell(min.x);x<=cell(max.x);x++){
      for(let z=cell(min.z);z<=cell(max.z);z++){
        const list=cells.get(id(x,z))
        if(!list)continue
        for(const i of list){
          if(data[i]>max.x || data[i+1]>max.y || data[i+2]>max.z ||
            data[i+3]<min.x || data[i+4]<min.y || data[i+5]<min.z)continue
          candidates.add(i)
        }
      }
    }
  }
  function load(i){
    a.fromArray(data,i+6)
    b.fromArray(data,i+9)
    c.fromArray(data,i+12)
  }
  const next=new T.Vector3(),step=new T.Vector3(),safe=new T.Vector3()
  const closest=new T.Vector3(),normal=new T.Vector3()
  function removeInward(v){
    const inward=v.dot(normal)
    if(inward<0)v.addScaledVector(normal,-inward)
  }

  // Resolve a small sphere against both sides of the actual triangles.
  // Limit each step to less than a radius, even during a slow frame.
  function slide(start,travel,velocity){
    const distance=travel.length()
    if(distance<1e-8)return
    const count=Math.ceil(distance/(radius*.8))
    step.copy(travel).divideScalar(count)
    safe.copy(start)
    next.copy(start).add(travel)
    gather(start,next,radius*2)
    if(!candidates.size)return
    for(let n=0;n<count;n++){
      next.copy(safe).add(step)
      let clear=false,adjusted=false
      for(let pass=0;pass<5;pass++){
        clear=true
        for(const i of candidates){
          load(i)
          triangle.closestPointToPoint(next,closest)
          const gap=normal.subVectors(next,closest).length()
          if(gap>=radius)continue
          if(gap<1e-9){
            triangle.getNormal(normal)
            if(normal.dot(step)>0)normal.negate()
          }else normal.divideScalar(gap)
          next.addScaledVector(normal,radius-gap+.00001)
          removeInward(step)
          removeInward(velocity)
          clear=false
          adjusted=true
        }
        if(clear)break
      }
      if(!clear)break
      safe.copy(next)
      if(step.lengthSq()<1e-14)break
      // Sliding can carry us outside the original path's bounding box.
      if(adjusted){
        next.copy(safe).addScaledVector(step,count-n-1)
        gather(safe,next,radius*2)
      }
    }
    travel.subVectors(safe,start)
  }

  function blocked(start,end){
    gather(start,end,.002)
    const distance=start.distanceTo(end)
    const count=Math.max(1,Math.ceil(distance/.0015))
    for(const i of candidates){
      load(i)
      for(let j=1;j<=count;j++){
        next.lerpVectors(start,end,j/count)
        triangle.closestPointToPoint(next,closest)
        if(closest.distanceToSquared(next)<.002**2)return true
      }
    }
    return false
  }

  const ray=new T.Ray()
  function cameraDistance(origin,direction,limit){
    next.copy(origin).addScaledVector(direction,limit)
    gather(origin,next,0)
    ray.set(origin,direction)
    for(const i of candidates){
      load(i)
      if(ray.intersectTriangle(a,b,c,false,closest))
        limit=Math.min(limit,Math.max(.0015,origin.distanceTo(closest)-.0016))
    }
    return limit
  }
  return {slide,blocked,cameraDistance}
}
