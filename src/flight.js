import * as T from 'three'
import { solidWorld } from './collisions.js'
import { mosquito } from './mosquito.js'
import { surfaceWalker } from './surface.js'

export function flight(camera,canvas,scene,person,keyboard,scenery,meal,onReset) {
  const {insect,animate,flatten}=mosquito(scene)
  const solids=solidWorld(scenery)
  const walker=surfaceWalker(person,keyboard,solids)
  const pilot=new T.Object3D()
  pilot.rotation.order='YXZ'
  const position=insect.position
  const right=new T.Vector3(),back=new T.Vector3(),offset=new T.Vector3()
  const frame=new T.Matrix4(),view=new T.Quaternion(),pitch=new T.Quaternion()
  const axisX=new T.Vector3(1,0,0),center=new T.Vector3(0,.8,-.19)
  let crawlPitch=-.67,launch=0,clock=0,armLength=.05,zoom=1
  let danger=0,pullback=0
  const actions=document.querySelector('#actions')
  const descend=actions.querySelector('[data-key="ShiftLeft"]')
  function mode(landed){
    camera.userData.landed=landed
    camera.userData.onPianist=walker.onPianist
    document.querySelector('#movement').textContent=landed?'Crawl':'Fly'
    document.querySelector('#lift').textContent=landed?'Take off':'Up'
    document.querySelector('#descend').hidden=landed
    actions.classList.toggle('landed',landed)
    if(landed)releaseControl(descend)
    descend.hidden=landed
    meal.contact(walker.onPianist)
    document.querySelector('[data-key="Space"]').setAttribute('aria-label',landed?'Take off':'Ascend')
  }
  const held=new Set()
  const stick=new T.Vector2(),move=new T.Vector3(),velocity=new T.Vector3()
  camera.rotation.order='YXZ'
  function reset(){
    clearInputs()
    onReset()
    meal.reset()
    danger=pullback=0
    zoom=1
    insect.scale.setScalar(.001)
    insect.visible=true
    walker.release()
    mode(false)
    launch=0
    armLength=.05
    position.set(1.77,1.76,1.11)
    camera.position.copy(position)
    camera.lookAt(.035,.91,-.23)
    pilot.quaternion.copy(camera.quaternion)
    insect.quaternion.copy(pilot.quaternion)
    velocity.setScalar(0)
  }
  function key(code,down){
    if(down && code==='KeyR')return reset()
    if(meal.over)return
    if(down && code==='KeyB' && !held.has(code))meal.tap()
    if(down && code==='Space' && walker.attached && !held.has(code)){
      // Push away from the contact, even when looking straight into an arm.
      meal.takeOff()
      launch=.16
      velocity.copy(walker.normal).multiplyScalar(.57)
      back.set(0,0,-1).applyQuaternion(camera.quaternion)
      if(Math.hypot(back.x,back.z)>.035)pilot.rotation.y=Math.atan2(-back.x,-back.z)
      pilot.rotation.x=T.MathUtils.clamp(Math.asin(T.MathUtils.clamp(back.y,-1,1)),-.62,.62)
      walker.release()
      mode(false)
    }
    if(down)held.add(code)
    else held.delete(code)
    for(const tag of document.querySelectorAll('kbd')){
      const label=tag.textContent
      const match=label.length===1?'Key'+label:label
      tag.classList.toggle('active',held.has(match)||(match==='Shift'&&(held.has('ShiftLeft')||held.has('ShiftRight'))))
    }
  }
  window.addEventListener('keydown',e=>{
    if(e.metaKey||e.ctrlKey||e.altKey)return
    if(e.code==='Space')e.preventDefault()
    if(!e.repeat)key(e.code,true)
  })
  window.addEventListener('keyup',e=>key(e.code,false))
  window.addEventListener('blur',clearInputs)
  window.addEventListener('pagehide',clearInputs)
  document.addEventListener('visibilitychange',()=>{if(document.hidden)clearInputs()})
  matchMedia('(orientation: portrait)').addEventListener('change',clearInputs)
  document.querySelector('#replay').onclick=reset
  const look=document.querySelector('#look')
  const locked=()=>document.pointerLockElement===canvas
  const rotate=(dx,dy,speed)=>{
    if(meal.over)return
    if(walker.attached){
      walker.forward.applyAxisAngle(walker.normal,-dx*speed)
      crawlPitch=T.MathUtils.clamp(crawlPitch-dy*speed,-1.4,-.12)
    }else{
      pilot.rotation.y-=dx*speed
      pilot.rotation.x=T.MathUtils.clamp(pilot.rotation.x-dy*speed,-1.56,1.56)
    }
  }
  let drag=null
  canvas.addEventListener('pointerdown',e=>{
    if(locked()||drag)return
    canvas.setPointerCapture(e.pointerId)
    const shortSide=Math.min(canvas.clientWidth,canvas.clientHeight)
    const speed=e.pointerType==='touch'?Math.PI/T.MathUtils.clamp(shortSide*1.55,470,770):.003
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,dist:0,speed}
  })
  canvas.addEventListener('pointermove',e=>{
    if(!drag||locked()||e.pointerId!==drag.id)return
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y
    drag.x=e.clientX;drag.y=e.clientY;drag.dist+=Math.abs(dx)+Math.abs(dy)
    rotate(dx,dy,drag.speed)
  })
  canvas.addEventListener('pointerup',e=>{
    if(e.pointerId!==drag?.id)return
    if(e.pointerType==='mouse'&&drag.dist<4&&canvas.requestPointerLock)
      canvas.requestPointerLock()?.catch(()=>{look.textContent='Drag to look'})
    drag=null
  })
  for(const type of ['pointercancel','lostpointercapture']){
    canvas.addEventListener(type,e=>{if(drag?.id===e.pointerId)drag=null})
  }
  document.addEventListener('mousemove',e=>{if(locked())rotate(e.movementX,e.movementY,.0022)})
  document.addEventListener('pointerlockchange',()=>look.textContent=locked()?'Look · Esc to release':'Click to look')
  const full=document.querySelector('#full')
  if(!document.fullscreenEnabled)full.hidden=true
  full.onclick=async()=>{
    try{
      if(document.fullscreenElement)await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    }catch{
      // Some embedded browsers advertise fullscreen but block the request.
      full.hidden=true
    }
  }
  document.querySelector('#reset-view').onclick=reset
  const pad=document.querySelector('#pad')
  const pointers=new Map()
  function joystick(e){
    const r=pad.getBoundingClientRect()
    const radius=r.width*.29
    stick.set(e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2).divideScalar(radius).clampLength(0,1)
    pad.firstElementChild.style.transform='translate('+stick.x*radius+'px,'+stick.y*radius+'px)'
    stick.setLength(Math.max(0,(stick.length()-.08)/.92))
  }
  function releaseControl(control){
    const id=pointers.get(control)
    if(id===undefined)return
    pointers.delete(control)
    if(control.hasPointerCapture(id))control.releasePointerCapture(id)
    if(control===pad){
      stick.set(0,0)
      pad.classList.remove('held')
      pad.firstElementChild.style.transform=''
    }else key(control.dataset.key,false)
  }
  function clearInputs(){
    if(drag && canvas.hasPointerCapture(drag.id))canvas.releasePointerCapture(drag.id)
    drag=null
    for(const control of pointers.keys())releaseControl(control)
    held.clear()
    velocity.setScalar(0)
    key('',false)
  }
  // Each control owns one finger independently of the camera drag.
  for(const control of [pad,...actions.querySelectorAll('button')]){
    control.onpointerdown=e=>{
      e.preventDefault()
      if(meal.over || pointers.has(control))return
      if(control.dataset.key==='KeyB')return meal.tap()
      control.setPointerCapture(e.pointerId)
      pointers.set(control,e.pointerId)
      if(control===pad){
        pad.classList.add('held')
        joystick(e)
      }else key(control.dataset.key,true)
    }
    for(const type of ['pointerup','pointercancel','lostpointercapture']){
      control.addEventListener(type,e=>{
        if(pointers.get(control)===e.pointerId)releaseControl(control)
      })
    }
  }
  pad.onpointermove=e=>{if(pointers.get(pad)===e.pointerId)joystick(e)}
  reset()
  function crush(){
    clearInputs()
    if(locked())document.exitPointerLock()
    right.crossVectors(walker.forward,walker.normal)
    frame.makeBasis(right,walker.normal,back.copy(walker.forward).negate())
    insect.quaternion.setFromRotationMatrix(frame)
    position.copy(walker.point).addScaledVector(walker.normal,.00032)
    flatten(meal.fill)
  }
  function update(dt){
    if(meal.won){
      position.y+=dt*.26
      position.z+=dt*.14
      animate(dt,false,.3,0,meal)
      return
    }
    pullback=T.MathUtils.damp(pullback,danger,12,dt)
    const dx=held.has('KeyD')-held.has('KeyA')+stick.x
    const dz=held.has('KeyS')-held.has('KeyW')+stick.y
    clock+=dt
    person.updateMatrixWorld()
    keyboard.updateMatrixWorld()
    const nearby=position.distanceToSquared(center)<1.7
    let speed=0
    if(!walker.attached){
      const range=position.distanceTo(center)
      const cruise=T.MathUtils.smoothstep(range,.31,1.32)
      move.set(dx,0,dz).applyQuaternion(pilot.quaternion)
      move.y+=held.has('Space')-(held.has('ShiftLeft')||held.has('ShiftRight'))
      move.clampLength(0,1).multiplyScalar(.34+1.22*cruise)
      if(launch>0)launch=Math.max(0,launch-dt)
      else velocity.lerp(move,1-Math.exp(-15*dt))
      const travel=move.copy(velocity).multiplyScalar(dt)
      solids.slide(position,travel,velocity)
      if(nearby && walker.land(position,travel,pilot.quaternion,launch>0)){
        launch=0
        velocity.setScalar(0)
        crawlPitch=-.67
        mode(true)
      }else{
        position.add(travel)
        const r=Math.hypot(position.x,position.z)
        if(r>12){position.x*=12/r;position.z*=12/r}
        position.y=Math.min(position.y,10)
        speed=velocity.length()
        insect.quaternion.slerp(pilot.quaternion,1-Math.exp(-19*dt))
        view.copy(pilot.quaternion)
      }
    }
    if(walker.attached){
      speed=meal.active?walker.crawl(0,0,dt):walker.crawl(dx,dz,dt)
      if(camera.userData.onPianist!==walker.onPianist)mode(true)
      const {normal,forward,point}=walker
      position.copy(point).addScaledVector(normal,.00206)
      right.crossVectors(forward,normal)
      frame.makeBasis(right,normal,back.copy(forward).negate())
      view.setFromRotationMatrix(frame)
      insect.quaternion.slerp(view,1-Math.exp(-28*dt))
      view.multiply(pitch.setFromAxisAngle(axisX,T.MathUtils.lerp(crawlPitch,-.47,pullback)))
    }
    meal.update(dt)
    animate(dt,walker.attached,speed,dx,meal)
    if(meal.won){
      clearInputs()
      walker.release()
      mode(false)
      if(locked())document.exitPointerLock()
      return
    }

    // A five-centimetre chase camera, eased into the local surface frame.
    camera.quaternion.slerp(view,1-Math.exp(-(walker.attached||launch?12:28)*dt))
    const bob=walker.attached?0:.00046*Math.sin(clock*8)
    // Widen the shot during the wind-up so the palm enters the frame.
    offset.set(0,.008+bob+.03*pullback,.049+.14*pullback).applyQuaternion(camera.quaternion)
    zoom=T.MathUtils.damp(zoom,meal.active && !danger ? .76 : 1,10,dt)
    offset.multiplyScalar(zoom)
    const desired=offset.length()
    offset.normalize()
    const clearance=solids.cameraDistance(position,offset,desired)
    const room=nearby?walker.cameraDistance(position,offset,clearance):clearance
    armLength=Math.min(room,T.MathUtils.damp(armLength,room,12,dt))
    camera.position.copy(position).addScaledVector(offset,armLength)
  }
  return {update,walker,insect,crush,warn(active){danger=active?1:0}}
}
