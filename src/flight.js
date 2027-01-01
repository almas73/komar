import * as T from 'three'
import { elevation } from './forest.js'

export function flight(camera,canvas) {
  const held=new Set()
  const stick=new T.Vector2(),move=new T.Vector3(),velocity=new T.Vector3()
  camera.rotation.order='YXZ'
  function reset(){
    camera.position.set(2.13,1.53,1.81)
    camera.lookAt(.005,.74,.055)
    velocity.setScalar(0)
  }
  reset()
  function key(code,down){
    if(down && code==='KeyR')reset()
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
  window.addEventListener('blur',()=>{
    held.clear();stick.set(0,0);velocity.setScalar(0)
    key('',false)
  })
  const look=document.querySelector('#look')
  const locked=()=>document.pointerLockElement===canvas
  const rotate=(dx,dy,speed)=>{
    camera.rotation.y-=dx*speed
    camera.rotation.x=T.MathUtils.clamp(camera.rotation.x-dy*speed,-1.56,1.56)
  }
  let drag=null
  canvas.addEventListener('pointerdown',e=>{
    if(locked()||drag)return
    canvas.setPointerCapture(e.pointerId)
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,dist:0}
  })
  canvas.addEventListener('pointermove',e=>{
    if(!drag||locked()||e.pointerId!==drag.id)return
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y
    drag.x=e.clientX;drag.y=e.clientY;drag.dist+=Math.abs(dx)+Math.abs(dy)
    rotate(dx,dy,e.pointerType==='touch'?.0045:.003)
  })
  canvas.addEventListener('pointerup',e=>{
    if(e.pointerId!==drag?.id)return
    if(e.pointerType==='mouse'&&drag.dist<4&&canvas.requestPointerLock)
      canvas.requestPointerLock()?.catch(()=>{look.textContent='Drag to look'})
    drag=null
  })
  canvas.addEventListener('lostpointercapture',()=>drag=null)
  document.addEventListener('mousemove',e=>{if(locked())rotate(e.movementX,e.movementY,.0022)})
  document.addEventListener('pointerlockchange',()=>look.textContent=locked()?'Look · Esc to release':'Click to look')
  const full=document.querySelector('#full')
  if(!document.fullscreenEnabled)full.hidden=true
  full.onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()
  for(const button of document.querySelectorAll('[data-key]')){
    button.onpointerdown=e=>{button.setPointerCapture(e.pointerId);key(button.dataset.key,true)}
    button.onlostpointercapture=()=>key(button.dataset.key,false)
  }
  const pad=document.querySelector('#pad')
  function joystick(e){
    const r=pad.getBoundingClientRect()
    stick.set(e.clientX-r.x-r.width/2,e.clientY-r.y-r.height/2).divideScalar(34).clampLength(0,1)
    pad.firstChild.style.transform='translate('+stick.x*34+'px,'+stick.y*34+'px)'
  }
  pad.onpointerdown=e=>{pad.setPointerCapture(e.pointerId);joystick(e)}
  pad.onpointermove=e=>{if(pad.hasPointerCapture(e.pointerId))joystick(e)}
  pad.onlostpointercapture=()=>{stick.set(0,0);pad.firstChild.style.transform=''}
  return dt=>{
    const dx=held.has('KeyD')-held.has('KeyA')+stick.x
    const dz=held.has('KeyS')-held.has('KeyW')+stick.y
    move.set(dx,0,dz).applyQuaternion(camera.quaternion)
    move.y+=held.has('Space')-(held.has('ShiftLeft')||held.has('ShiftRight'))
    move.clampLength(0,1).multiplyScalar(1.56)
    velocity.lerp(move,1-Math.exp(-14*dt))
    const p=camera.position.addScaledVector(velocity,dt)
    const radius=Math.hypot(p.x,p.z)
    if(radius>12){p.x*=12/radius;p.z*=12/radius}
    p.y=T.MathUtils.clamp(p.y,elevation(p.x,p.z)+.075,10)
  }
}
