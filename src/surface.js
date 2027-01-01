import * as T from 'three'

// Anchor to an actual triangle on the animated pianist. Reconstruct its world
// position and normal each frame, including the stretching forearm transforms.
export function surfaceWalker(person,keyboard,solids,guest) {
  const surfaces=[]
  person.traverse(m=>{
    if(m.isMesh && !m.material.transparent && !m.material.map)surfaces.push(m)
  })
  const owners=new Map(surfaces.map(m=>[m,'pianist']))
  guest.traverse(m=>{
    if(!m.isMesh || m.material.transparent)return
    owners.set(m,'hoodie')
    surfaces.push(m)
  })
  keyboard.traverse(m=>{
    if(m.isMesh && !m.material.transparent)surfaces.push(m)
  })
  const ray=new T.Raycaster()
  const hits=[]
  const normal=new T.Vector3(),point=new T.Vector3(),forward=new T.Vector3()
  const localPoint=new T.Vector3(),localNormal=new T.Vector3()
  const origin=new T.Vector3(),target=new T.Vector3(),dir=new T.Vector3()
  const previousNormal=new T.Vector3(),right=new T.Vector3()
  const normalMatrix=new T.Matrix3(),turn=new T.Quaternion()
  let anchor=null,ignored=null,landing=0
  const foot=new T.Vector3(),destination=new T.Vector3(),hitNormal=new T.Vector3()
  function canReach(hit,from){
    if(!hit)return false
    normalMatrix.getNormalMatrix(hit.object.matrixWorld)
    hitNormal.copy(hit.face.normal).applyNormalMatrix(normalMatrix)
    destination.copy(hit.point).addScaledVector(hitNormal,.00206)
    return !solids.blocked(from,destination)
  }
  function cast(from,direction,range){
    hits.length=0
    ray.set(from,direction)
    ray.far=range
    ray.intersectObjects(surfaces,false,hits)
    return ignored ? hits.find(hit=>!ignored.has(hit.object)) : hits[0]
  }
  function follow(){
    previousNormal.copy(normal)
    point.copy(localPoint).applyMatrix4(anchor.matrixWorld)
    normalMatrix.getNormalMatrix(anchor.matrixWorld)
    normal.copy(localNormal).applyNormalMatrix(normalMatrix)
    if(previousNormal.lengthSq()>.5){
      turn.setFromUnitVectors(previousNormal,normal)
      forward.applyQuaternion(turn).projectOnPlane(normal).normalize()
    }
  }
  function attach(hit){
    anchor=hit.object
    anchor.worldToLocal(localPoint.copy(hit.point))
    localNormal.copy(hit.face.normal)
    follow()
  }
  function land(position,travel,view,launching){
    const length=travel.length()
    let hit=null
    if(length>1e-7)hit=cast(position,dir.copy(travel).normalize(),length+.003)
    // A moving hand can also meet a hovering mosquito.
    if(!hit && !launching){
      for(const axis of axes){
        hit=cast(position,axis,.0032)
        if(hit)break
      }
    }
    if(!canReach(hit,position))return false
    landing++
    normal.setScalar(0)
    attach(hit)
    right.set(1,0,0).applyQuaternion(view).projectOnPlane(normal)
    if(right.lengthSq()>.05)forward.crossVectors(normal,right).normalize()
    else forward.set(0,0,-1).applyQuaternion(view).projectOnPlane(normal).normalize()
    return true
  }
  const backDown=new T.Vector3()
  const axes=[new T.Vector3(1,0,0),new T.Vector3(0,1,0),new T.Vector3(0,0,1)]
  axes.push(...axes.map(a=>a.clone().negate()))
  function crawl(dx,dz,dt){
    follow()
    if(!dx && !dz)return 0
    right.crossVectors(forward,normal)
    dir.copy(right).multiplyScalar(dx).addScaledVector(forward,-dz).clampLength(0,1)
    const speed=.076*dir.length()
    target.copy(point).addScaledVector(dir,.076*dt)
    foot.copy(point).addScaledVector(normal,.00206)
    dir.normalize()
    let hit=null
    // Bridge the sub-millimetre gaps and height changes between white
    // keys. Raised black keys have a taller face which we climb normally.
    if(anchor.userData.rest && normal.y>.94){
      for(const extra of [0,.0015,.003]){
        origin.copy(target).addScaledVector(dir,extra).addScaledVector(normal,.007)
        const keyHit=cast(origin,backDown.copy(normal).negate(),.014)
        if(!keyHit?.object.userData.rest || keyHit.face.normal.y<.9)continue
        hit=keyHit
        break
      }
    }
    if(!hit){
      origin.copy(point).addScaledVector(normal,.001)
      hit=cast(origin,dir,speed*dt+.0003)
    }
    if(!hit){
      origin.copy(target).addScaledVector(normal,.005)
      hit=cast(origin,dir.copy(normal).negate(),.011)
    }
    if(!hit){
      // Wrap over a sharp convex edge instead of stepping into empty space.
      origin.copy(target).addScaledVector(normal,-.002)
      hit=cast(origin,dir.subVectors(point,target).normalize(),.006)
    }
    if(!canReach(hit,foot))return 0
    attach(hit)
    return speed
  }
  return {
    normal,forward,point,land,crawl,
    get anchor(){return anchor},
    get landing(){return landing},
    ignore(meshes){ignored=meshes},
    get attached(){return !!anchor},
    get target(){return owners.get(anchor) ?? null},
    release(){anchor=null},
    cameraDistance(from,back,distance){
      const hit=cast(from,back,distance)
      return hit?Math.min(distance,Math.max(.0015,hit.distance-.0016)):distance
    }
  }
}
