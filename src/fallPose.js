import * as T from 'three'
import { v } from './model.js'

const up=v(0,1,0)
const smooth=T.MathUtils.smoothstep

// The batched limb vertices are in the original seated coordinate frame.
// Rotate each around its proximal joint and keep the far joint connected.
function pivot(part,restJoint,joint){
  part.position.copy(restJoint).applyQuaternion(part.quaternion).negate().add(joint)
}

function connect(bone,a,b,length){
  const axis=b.clone().sub(a)
  bone.position.lerpVectors(a,b,.5)
  bone.scale.y=axis.length()/length
  bone.quaternion.setFromUnitVectors(up,axis.normalize())
}

export function fallPose(body,head,neck,legs,arms,keys){
  const pelvis=v(0,.538,-.241),neckBase=v(0,1.04,-.443)
  const headStart=head.position.clone(),neckLength=neck.geometry.parameters.height
  const headRotation=new T.Quaternion()
  const transform=point=>point.clone().applyQuaternion(body.quaternion).add(body.position)
  let captured=false
  return time=>{
    if(!captured){
      headRotation.copy(head.quaternion)
      for(const arm of arms){
        arm.wrist=arm.hand.position.clone()
        arm.palm=arm.hand.quaternion.clone()
        arm.curls=arm.fingers.map(f=>f.quaternion.clone())
      }
      captured=true
    }
    const drop=T.MathUtils.clamp((time-.43)/1.17,0,1)
    const turn=drop*drop
    const slide=smooth(time,.66,1.57)
    const bounce=Math.sin(Math.PI*smooth(time,1.6,1.81))
    const waist=pelvis.clone().lerp(v(-.42,.163,-.605),slide)
    waist.y=.538-.375*turn+.064*Math.sin(Math.PI*drop)+.022*bounce
    body.rotation.set(-1.23*turn+.045*bounce,0,.13*Math.sin(Math.PI*slide))
    pivot(body,pelvis,waist)
    for(const key of keys)key.position.y=key.userData.rest

    // The head lags the torso, then settles with one cheek turned aside.
    const settle=smooth(time,1.23,1.73)
    head.position.copy(transform(headStart)).lerp(v(-.42,.155,-1.309),settle)
    head.position.y+=.018*Math.sin(Math.PI*smooth(time,1.73,1.92))
    const finalHead=new T.Quaternion().setFromEuler(new T.Euler(-1.52,0,-.32,'ZXY'))
    head.quaternion.copy(body.quaternion).multiply(headRotation).slerp(finalHead,settle)
    const neckTop=transform(v(0,1.2,-.37)).lerp(v(-.42,.142,-1.25),settle)
    connect(neck,transform(neckBase),neckTop,neckLength)

    for(const {s,thigh,shin,hip,knee} of legs){
      const extend=smooth(time,.96,1.88+s*.055)
      const kick=Math.sin(Math.PI*smooth(time,.56,1.69))
      const joint=transform(hip)
      thigh.rotation.set(.16*extend-.44*kick,s*.085*extend,0,'YXZ')
      pivot(thigh,hip,joint)
      const bend=knee.clone().applyQuaternion(thigh.quaternion).add(thigh.position)
      shin.rotation.set(-1.62*extend-.38*kick,s*.12*extend,-s*.19*extend,'YXZ')
      pivot(shin,knee,bend)
    }

    for(const {s,base,fore,hand,fingers,shoulder,elbow,wrist,palm,curls,restLength} of arms){
      const reach=smooth(time,.48,1.6+s*.055)
      const spread=Math.sin(Math.PI*smooth(time,.45,1.66))
      const shoulderNow=transform(shoulder)
      const upper=elbow.clone().sub(shoulder)
      const relaxed=v(s*.16,-.105,.245).normalize()
      const finalArm=new T.Quaternion().setFromUnitVectors(upper.normalize(),relaxed)
      base.quaternion.identity().slerp(finalArm,reach)
      base.rotateZ(s*.46*spread)
      pivot(base,shoulder,shoulderNow)
      const joint=elbow.clone().applyQuaternion(base.quaternion).add(base.position)
      const lower=wrist.clone().sub(elbow)
      const release=smooth(time,.52,1.86-s*.07)
      const length=T.MathUtils.lerp(lower.length(),.253,release)
      lower.normalize().lerp(v(s*.57,-.055,.82),release)
      lower.y+=.52*spread
      const end=lower.setLength(length).add(joint)
      connect(fore,joint,end,restLength)
      hand.position.copy(end)
      hand.quaternion.copy(palm).slerp(new T.Quaternion().setFromEuler(new T.Euler(-.07,s*.56,s*.19)),release)
      fingers.forEach((f,i)=>f.quaternion.copy(curls[i]).slerp(
        new T.Quaternion().setFromEuler(new T.Euler(-.14,s*(i-2)*.09,0)),release))
    }
    if(time===0)captured=false
  }
}
