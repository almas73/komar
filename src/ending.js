import * as T from 'three'

export function ending(camera,person,chair,keyboard){
  const banner=document.querySelector('#victory')
  const start=new T.Vector3(),rotation=new T.Quaternion()
  const wide=new T.PerspectiveCamera()
  wide.position.set(2.34,1.34,.62)
  wide.lookAt(0,.52,-.59)
  const rearFoot=new T.Vector3(0,.028,-.477)
  const seat=chair.position.clone()
  let elapsed=0

  function reset(){
    if(!elapsed)return
    elapsed=0
    document.body.classList.remove('finished')
    banner.hidden=true
    person.rotation.x=chair.rotation.x=keyboard.rotation.x=0
    person.position.setScalar(0)
    chair.position.copy(seat)
    keyboard.position.setScalar(0)
  }
  function update(dt){
    if(!elapsed){
      start.copy(camera.position)
      rotation.copy(camera.quaternion)
      document.body.classList.add('finished')
    }
    elapsed+=dt
    const zoom=T.MathUtils.smoothstep(elapsed,0,.64)
    camera.position.lerpVectors(start,wide.position,zoom)
    camera.quaternion.slerpQuaternions(rotation,wide.quaternion,zoom)

    // Tip the chair and pianist together about the two rear feet.
    const t=T.MathUtils.clamp((elapsed-.42)/1.18,0,1)
    const impact=Math.max(0,elapsed-1.6)
    const angle=1.41*t*t-.075*Math.sin(Math.min(Math.PI,impact*13))
    if(elapsed<=2){
      person.rotation.x=chair.rotation.x=-angle
      person.position.copy(rearFoot).negate().applyQuaternion(person.quaternion).add(rearFoot)
      chair.position.copy(seat).sub(rearFoot).applyQuaternion(chair.quaternion).add(rearFoot)
      const slip=T.MathUtils.clamp((elapsed-.5)/1.08,0,1)
      keyboard.position.set(0,-.631*slip*slip,.51*slip)
      keyboard.rotation.x=.055*slip+.28*Math.sin(slip*Math.PI)
    }
    if(elapsed>=1.6 && banner.hidden)banner.hidden=false
  }
  return {reset,update}
}
