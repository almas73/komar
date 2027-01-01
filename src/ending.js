import * as T from 'three'

const smooth=T.MathUtils.smoothstep
const contact=1.6

export function ending(camera,chair,keyboard,fall,audio,guest){
  const banner=document.querySelector('#victory')
  const replay=document.querySelector('#replay')
  let pianistDown=false
  const start=new T.Vector3(),rotation=new T.Quaternion()
  const wide=new T.PerspectiveCamera()
  const rearFoot=new T.Vector3(0,.028,-.477)
  const seat=chair.position.clone()
  let elapsed=0,poseTime=0,hitTime=null,shouted=false

  function finishShot(){
    replay.hidden=false
    elapsed=poseTime=0
    hitTime=null
    document.body.classList.remove('finished','impact')
    banner.hidden=true
    shouted=false
  }
  function reset(){
    finishShot()
    audio.cancelFall()
    if(pianistDown)fall(0)
    pianistDown=false
    guest.reset()
    chair.rotation.x=keyboard.rotation.x=0
    chair.position.copy(seat)
    keyboard.position.setScalar(0)
  }

  function frameShot(id){
    const pullback=smooth(elapsed,0,.64)
    const drift=1-Math.exp(-.45*Math.max(0,elapsed-.55))
    const after=hitTime===null?0:elapsed-hitTime
    const kick=Math.sin(42*after)*Math.exp(-10*after)
    // Rise into a tighter overhead shot without disturbing the flight FOV.
    if(id==='hoodie'){
      wide.position.set(.48-.35*drift,1.97+.36*drift+.08*kick,1.87+.45*drift)
      wide.lookAt(-1.33,.86-.68*smooth(poseTime,.65,1.58),1.16)
    }else{
      wide.position.set(-2.17+.76*drift,1.88+.35*drift+.09*kick,.29-.59*drift)
      wide.lookAt(-.17-.17*drift,.39-.13*drift,-.54)
    }
    wide.rotateZ(-.085*drift+.028*kick)
    camera.position.lerpVectors(start,wide.position,pullback)
    camera.quaternion.slerpQuaternions(rotation,wide.quaternion,pullback)
  }

  function update(dt,id,won){
    if(!elapsed){
      replay.hidden=!won
      if(id==='pianist')pianistDown=true
      start.copy(camera.position)
      rotation.copy(camera.quaternion)
      document.body.classList.add('finished')
    }
    elapsed+=dt
    // Slow the physical fall while the camera, voice and title run in real time.
    const settled=poseTime===2
    const speed=1-.65*smooth(poseTime,.96,1.56)
    poseTime=Math.min(2,poseTime+dt*speed)
    if(id==='pianist' && !shouted && poseTime>=.9){
      shouted=true
      audio.shout()
    }
    if(hitTime===null && poseTime>=contact){
      hitTime=elapsed
      audio.impact()
      document.body.classList.add('impact')
      banner.hidden=false
    }
    frameShot(id)
    if(!won && hitTime!==null && elapsed-hitTime>=1.85){
      finishShot()
      return true
    }
    if(id==='hoodie'){
      if(!settled)guest.fall(poseTime)
      return false
    }

    // The backrest tips to one side as the pianist slips off the other.
    if(!settled){
      const t=T.MathUtils.clamp((poseTime-.42)/1.18,0,1)
      const rebound=Math.max(0,poseTime-contact)
      const angle=1.41*t*t-.075*Math.sin(Math.min(Math.PI,rebound*13))
      fall(poseTime)
      chair.rotation.x=-angle
      chair.position.copy(seat).sub(rearFoot).applyQuaternion(chair.quaternion).add(rearFoot)
      chair.position.x=.46*smooth(poseTime,.73,1.69)
      const slip=T.MathUtils.clamp((poseTime-.5)/1.08,0,1)
      keyboard.position.set(0,-.631*slip*slip,.51*slip)
      keyboard.rotation.x=.055*slip+.28*Math.sin(slip*Math.PI)
    }
  }
  return {reset,update}
}
