import * as T from 'three'

const smooth=T.MathUtils.smoothstep
const up=new T.Vector3(0,1,0)
const strikeAt=1
const returnAt=1.72

// Preserve the exact playing pose on the frame where the warning begins.
function raiseArm(arm){
  const {s,base,shoulder,elbow,fore,hand,fingers,restLength}=arm
  const wrist=hand.position.clone(),rest=hand.quaternion.clone()
  const curls=fingers.map(f=>f.quaternion.clone())
  const upper=elbow.clone().sub(shoulder)
  const upperLength=upper.length()
  const lowerLength=wrist.distanceTo(elbow)
  const reach=elbow.clone().sub(shoulder)
  const axis=new T.Vector3(),bend=new T.Vector3(),joint=new T.Vector3()
  const along=new T.Vector3(),across=new T.Vector3(),end=new T.Vector3()
  const palm=new T.Quaternion(),frame=new T.Matrix4()
  const open=fingers.map((_,i)=>new T.Quaternion().setFromEuler(
    new T.Euler(-.18,s*(i-2)*.105,0)))
  const restAxis=wrist.clone().sub(shoulder).normalize()
  const restBend=upper.clone().projectOnPlane(restAxis).normalize()
  const finishing=new T.Vector3(s*.87,-.51,.64)
  const lift=new T.Vector3(s*.052,.14,.048)
  function pose(t,point,normal){
    const outward=smooth(t,0,.64)
    const back=smooth(t,1.075,returnAt)
    const amount=outward*(1-back)
    const swing=smooth(t,.78,strikeAt)*(1-smooth(t,1.07,1.36))
    // The hand's local -Y is the palm. Leave room for its thickness,
    // with the fingers pointing across the contact surface.
    along.subVectors(point,shoulder).projectOnPlane(normal)
    if(along.lengthSq()<.001)along.set(-s,0,0).projectOnPlane(normal)
    if(along.lengthSq()<.001)along.set(0,0,1).projectOnPlane(normal)
    along.normalize()
    across.crossVectors(normal,along)
    palm.setFromRotationMatrix(frame.makeBasis(across,normal,along))
    hand.quaternion.copy(rest).slerp(palm,amount)
    for(let i=0;i<fingers.length;i++)fingers[i].quaternion.copy(curls[i]).slerp(open[i],amount)

    end.copy(point).addScaledVector(normal,.032+.19*(1-swing)).addScaledVector(along,-.052)
    end.lerp(wrist,1-amount).addScaledVector(lift,Math.sin(Math.PI*amount))
    // Two-link elbow solve. Bend outwards as the palm comes up.
    axis.subVectors(end,shoulder)
    const distance=Math.max(.001,axis.length())
    axis.normalize()
    const length=Math.max(lowerLength,distance-upperLength+.001)
    const projected=T.MathUtils.clamp((upperLength**2+distance**2-length**2)/(2*distance),-upperLength,upperLength)
    bend.copy(restBend).lerp(finishing,amount).projectOnPlane(axis)
    if(bend.lengthSq()<.0001)bend.set(0,0,1).projectOnPlane(axis)
    joint.copy(shoulder).addScaledVector(axis,projected)
      .addScaledVector(bend.normalize(),Math.sqrt(Math.max(0,upperLength**2-projected**2)))
    base.quaternion.setFromUnitVectors(reach.copy(upper).normalize(),bend.subVectors(joint,shoulder).normalize())
    base.position.copy(shoulder).applyQuaternion(base.quaternion).negate().add(shoulder)
    reach.subVectors(end,joint)
    fore.scale.y=reach.length()/restLength
    fore.position.lerpVectors(joint,end,.5)
    fore.quaternion.setFromUnitVectors(up,reach.normalize())
    hand.position.copy(end)
  }
  return pose
}

export function swatting(arms,keys,player,meal,audio,camera,guest){
  const {walker,insect}=player
  const warning=document.querySelector('#warning')
  const timer=warning.querySelector('i')
  const banner=document.querySelector('#victory')
  const normal=new T.Vector3(),point=new T.Vector3()
  const startView=new T.Quaternion(),closeView=new T.Quaternion()
  const startPos=new T.Vector3(),offset=new T.Vector3()
  const localX=new T.Vector3(1,0,0)
  const groups=arms.map(({base,fore,hand})=>{
    const meshes=new Set()
    for(const component of [base,fore,hand])component.traverse(m=>{if(m.isMesh)meshes.add(m)})
    return meshes
  })
  let attacker=null,pose=null,landing=-1,elapsed=0,wait=0,escaped=false,feeding=false,contact=false
  function warn(active){
    player.warn(active)
    warning.hidden=!active
    document.body.classList.toggle('danger',active)
  }
  function release(){
    if(pose)pose(0,point,normal)
    pose=null
    walker.ignore(null)
    warn(false)
  }
  function reset(){
    release()
    wait=0
    landing=-1
    feeding=false
    if(document.body.classList.contains('squashed')){
      document.body.classList.remove('finished','impact','squashed')
      banner.hidden=true
      audio.cancelFall()
    }
  }
  function begin(){
    elapsed=0
    escaped=contact=false
    point.copy(walker.point)
    normal.copy(walker.normal)
    attacker=walker.target
    if(attacker==='hoodie'){
      const strike=guest.strike(walker.anchor)
      walker.ignore(strike.meshes)
      pose=strike.pose
    }else{
      // Never try to slap a hand with itself.
      const occupied=groups.findIndex(set=>set.has(walker.anchor))
      const use=occupied>=0?1-occupied:Number(arms[1].shoulder.distanceToSquared(point)<arms[0].shoulder.distanceToSquared(point))
      walker.ignore(groups[use])
      pose=raiseArm(arms[use])
      for(const key of keys){
        key.userData.until=-1
        key.position.y=key.userData.rest
      }
    }
    timer.style.transform='scaleX(1)'
    warn(true)
  }
  function hit(){
    meal.kill()
    player.crush()
    audio.stop()
    audio.impact()
    startPos.copy(camera.position)
    startView.copy(camera.quaternion)
    document.body.classList.add('finished','impact','squashed')
    banner.hidden=false
  }
  function closeUp(){
    // Look back down the struck surface normal as the palm lifts away.
    const after=elapsed-strikeAt
    const zoom=smooth(after,.035,.44)
    const tilt=1.15+.24*smooth(after,.13,1.9)
    closeView.setFromAxisAngle(localX,-tilt).premultiply(insect.quaternion)
    offset.set(0,0,1).applyQuaternion(closeView)
    const distance=Math.max(.016,walker.cameraDistance(insect.position,offset,.028-.006*smooth(after,0,1.9)))
    offset.multiplyScalar(distance).add(insect.position)
    camera.position.lerpVectors(startPos,offset,zoom)
    camera.quaternion.slerpQuaternions(startView,closeView,zoom)
  }
  function update(dt){
    if(!pose){
      if(!walker.target || meal.dead(walker.target)){
        landing=-1
        feeding=false
        return
      }
      if(landing!==walker.landing){
        landing=walker.landing
        wait=2.8+Math.random()*4.2
        feeding=false
      }
      if(meal.active && !feeding)wait=Math.min(wait,.65+Math.random()*3.4)
      feeding=meal.active
      wait-=dt
      if(wait<=0)begin()
      return
    }
    if(meal.lost && elapsed>=strikeAt+2)return
    elapsed+=dt
    if(!contact){
      if(walker.target!==attacker || walker.landing!==landing)escaped=true
      if(!escaped && elapsed<.78){
        point.copy(walker.point)
        normal.copy(walker.normal)
      }
      timer.style.transform='scaleX('+Math.max(0,1-elapsed/strikeAt)+')'
      if(escaped)warn(false)
    }
    pose(elapsed,point,normal)
    if(!contact && elapsed>=strikeAt){
      contact=true
      warn(false)
      if(!escaped && walker.point.distanceToSquared(point)<.06**2)hit()
    }
    if(meal.lost){
      closeUp()
    }else if(elapsed>=returnAt){
      release()
      landing=-1
    }
  }
  return {update,reset,get attacker(){return pose?attacker:null}}
}
