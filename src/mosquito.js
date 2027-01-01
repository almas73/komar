import * as T from 'three'
import { group, rod, oval, wire, batch, mesh } from './model.js'

// Local dimensions are millimetres. The head points down the local -Z axis.
export function mosquito(scene) {
  const insect=group(scene)
  insect.scale.setScalar(.001)
  const body=group(insect)
  const shell=new T.MeshStandardMaterial({color:0x292129,roughness:.39,emissive:0x130e14})
  const markings=new T.MeshStandardMaterial({color:0xead5a5,emissive:0x473324})
  const eyes=new T.MeshStandardMaterial({color:0x342134,roughness:.18,emissive:0x260c1d})
  const empty=new T.Color(0x46333b), full=new T.Color(0xff1129)
  const tail=new T.MeshStandardMaterial({color:empty,roughness:.32,emissive:0xff0714,emissiveIntensity:0})
  const band=new T.MeshStandardMaterial({color:0x99847a,roughness:.5})
  oval(body,shell,0,0,0,.74,.82,1.09,16)
  oval(body,shell,0,.06,-1.25,.54,.5,.56,16)
  rod(body,shell,[0,-.05,-1.62],[0,-.69,-4.21],.093,.021,8)
  for(const s of [-1,1]){
    oval(body,eyes,s*.38,.09,-1.37,.31,.385,.37,14)
    wire(body,shell,[[s*.15,.24,-1.66],[s*.33,.56,-2.08],[s*1.01,.9,-2.86]],.032)
    wire(body,markings,[[s*.15,.63,-.56],[s*.32,.735,0],[s*.25,.52,.72]],.07)
    rod(body,shell,[s*.42,-.06,.34],[s*1.12,.03,1.04],.047,.032)
    oval(body,markings,s*1.12,.03,1.04,.084,.08,.104)
  }
  batch(body)

  // Keep the abdomen outside the static batch so it expands independently.
  const abdomen=group(body,0,0,.68)
  const radius=[.23,.32,.395,.43,.42,.365,.28,.07]
  for(let i=0;i<7;i++){
    const z=i*.584
    rod(abdomen,tail,[0,0,z],[0,0,z+.584],radius[i],radius[i+1],20)
    rod(abdomen,band,[0,0,z],[0,0,z+.051],radius[i]+.009,radius[i]+.015,20)
  }
  batch(abdomen)
  const pale=new T.Color(0x99847a), dark=new T.Color(0x8c0f22)

  const wings=[],legs=[]
  const film=new T.MeshBasicMaterial({color:0xcaedff,transparent:true,opacity:.38,depthWrite:false,side:T.DoubleSide})
  const vein=new T.MeshBasicMaterial({color:0x98b6bc,transparent:true,opacity:.74,depthWrite:false})
  const shape=new T.Shape()
  shape.moveTo(0,0)
  shape.bezierCurveTo(1,.47,5.95,1.3,6.25,.22)
  shape.bezierCurveTo(6.45,-.86,2.68,-1.14,0,0)
  for(const s of [-1,1]){
    const wing=group(insect,s*.41,.52,-.22)
    const blade=group(wing)
    blade.scale.x=s
    const surface=mesh(blade,new T.ShapeGeometry(shape),film)
    surface.rotation.x=-Math.PI/2
    const edge=shape.getPoints(16).map(p=>[p.x,0,-p.y])
    wire(blade,vein,edge,.022)
    for(const end of [-.49,.11,.51]){
      wire(blade,vein,[[0,0,0],[2,0,-.28],[3.75,0,end*.82],[5.48,0,end]],.014)
    }
    wings.push({wing,s})
    for(let i=0;i<3;i++){
      const leg=group(insect,s*.42,-.22,(i-1)*.48)
      const knee=[s*(1.65+i*.28),.48+i*.22,(i-1)*1.47]
      const ankle=[s*(2.16+i*.58),-1.75,(i-1)*(2.43+i*.64)]
      const toe=[s*(2.58+i*.67),-1.85,ankle[2]+(i-1)*.95]
      rod(leg,shell,[0,0,0],knee,.087,.062,7)
      rod(leg,shell,knee,ankle,.071,.041,7)
      rod(leg,shell,ankle,toe,.042,.024,6)
      const band=new T.Vector3(...knee).lerp(new T.Vector3(...ankle),.17)
      rod(leg,markings,knee,band.toArray(),.081,.07,7)
      oval(leg,markings,...ankle,.077,.073,.08,8)
      batch(leg)
      legs.push({leg,s,i})
    }
  }
  insect.traverse(m=>{m.castShadow=false;m.receiveShadow=false})
  let cycle=0,phase=0,fold=0,drinking=0
  function animate(dt,landed,speed,side,meal){
    imprint.visible=false
    fold=T.MathUtils.damp(fold,landed?1:0,24,dt)
    cycle+=dt*Math.min(60,speed*880)
    phase+=dt*104
    drinking=T.MathUtils.damp(drinking,meal.active?1:0,19,dt)
    const pulse=drinking*Math.sin(phase*.086)
    const swell=1+meal.fill*2.35+.058*pulse
    abdomen.scale.set(swell,swell,1+.22*meal.fill)
    tail.color.lerpColors(empty,full,Math.sqrt(meal.fill))
    tail.emissiveIntensity=meal.fill*.43+drinking*.065
    band.color.lerpColors(pale,dark,Math.sqrt(meal.fill))
    // Lower the proboscis to the surface with each stab and lift the abdomen.
    const dip=Math.max(meal.stab,drinking)
    body.rotation.x=.31*(1-fold)-.09*fold-.27*dip+.014*pulse
    body.position.y=-.064*dip
    body.rotation.z=T.MathUtils.damp(body.rotation.z,-side*.32*(1-fold),9,dt)
    for(const {wing,s} of wings){
      wing.rotation.order='YXZ'
      wing.rotation.y=-s*(.47+fold*.96-.49*drinking-.15*meal.fill)
      wing.rotation.z=s*((.25+Math.sin(phase)*.76)*(1-fold)+.12*fold)
      wing.rotation.x=-.07*fold
    }
    film.opacity=.35+.16*fold
    for(const {leg,s,i} of legs){
      const beat=cycle+(i+(s<0?1:0))*Math.PI
      const walk=fold*Math.min(1,speed*36)
      leg.rotation.x=-.49*(1-fold)+Math.sin(beat)*.24*walk
      leg.rotation.z=s*(-.21*(1-fold)+Math.max(0,Math.cos(beat))*.19*walk)
    }
  }
  // A broken contact shadow stays in the exact tangent plane of the hit.
  const imprint=group(insect)
  const stain=new T.MeshBasicMaterial({color:0x630e16,transparent:true,opacity:.65,depthWrite:false})
  oval(imprint,stain,0,-1.9,1.2,1.48,.045,2.28,18)
  for(let i=0;i<10;i++){
    const angle=i*2.4,r=1.6+(i%4)*.48
    const spot=oval(imprint,stain,Math.sin(angle)*r,-1.87,1.1+Math.cos(angle)*r,.09+.05*(i%3),.04,.14+.085*(i%4),8)
    spot.rotation.y=angle
  }
  batch(imprint)
  imprint.traverse(m=>{m.castShadow=m.receiveShadow=false})
  imprint.visible=false
  function flatten(){
    imprint.visible=true
    // Flatten along the contact normal, leaving the wing outlines visible.
    insect.scale.set(.00132,.00013,.0011)
    body.rotation.set(0,0,-.18)
    body.position.y=0
    for(const {wing,s} of wings){
      wing.rotation.set(-.04,-s*(s>0?.31:.71),s*.045,'YXZ')
    }
    for(const {leg,s,i} of legs){
      leg.rotation.set((i-1)*.36,s*(i-1)*.12,s*.19)
    }
    film.opacity=.74
  }
  return {insect,animate,flatten}
}
