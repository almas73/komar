import { swatting } from './swat.js'
import { feeding } from './feeding.js'
import { ending } from './ending.js'
import { sound } from './sound.js'
import * as T from 'three'
import { forest } from './forest.js'
import { fireflies } from './fireflies.js'
import { hoodie } from './hoodie.js'
import { pianist } from './pianist.js'
import { piano, camp } from './gear.js'
import { flight } from './flight.js'
import { canvasMap } from './model.js'

const canvas=document.querySelector('#world')
const touch=matchMedia('(pointer: coarse)').matches || (navigator.maxTouchPoints>0 && matchMedia('(hover: none)').matches)
document.documentElement.classList.toggle('touch-ui',touch)
// A tablet may report a mouse as its primary pointer when a trackpad is connected.
if(!touch)window.addEventListener('pointerdown',e=>{
  if(e.pointerType==='touch')document.documentElement.classList.add('touch-ui')
},true)
for(const event of ['gesturestart','gesturechange','contextmenu']){
  document.addEventListener(event,e=>{
    if(document.documentElement.classList.contains('touch-ui'))e.preventDefault()
  },{passive:false})
}
const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'})
renderer.toneMapping=T.LinearToneMapping
renderer.toneMappingExposure=.76
renderer.shadowMap.enabled=true
renderer.shadowMap.autoUpdate=false
renderer.shadowMap.type=T.PCFShadowMap
const scene=new T.Scene()
scene.background=new T.Color(0x152d43)
scene.fog=new T.FogExp2(0x1c3d55,.093)
const camera=new T.PerspectiveCamera(54,1,.0008,68)
let width=0,height=0,resizeFrame=0
let renderScale=1,frameCount=0,frameTime=0,fastWindows=0
// Adjust only the 3D buffer, never the HUD or input coordinates. Wait for a
// sustained slowdown, and require more headroom before increasing resolution.
function adaptResolution(ms){
  if(ms<=0 || ms>150 || meal.over || swat.attacker)return
  frameCount++
  frameTime+=ms
  if(frameTime<1800)return
  const average=frameTime/frameCount
  frameTime=frameCount=0
  fastWindows=average<17.6?fastWindows+1:0
  let next=renderScale
  if(average>22.5)next=Math.max(.7,renderScale-.15)
  else if(fastWindows>=4)next=Math.min(1,renderScale+.075)
  if(next!==renderScale){
    renderScale=next
    fastWindows=0
    queueResize()
  }
}
function resize(){
  resizeFrame=0
  const w=Math.round(window.visualViewport?.width || innerWidth)
  const h=Math.round(window.visualViewport?.height || innerHeight)
  if(w<=0 || h<=0)return
  const ratio=renderScale*Math.min(devicePixelRatio||1,1.65,2200/Math.max(w,h),touch?Math.sqrt(1100000/(w*h)):Infinity)
  if(w===width && h===height && ratio===renderer.getPixelRatio())return
  width=w
  height=h
  document.body.style.width=w+'px'
  document.body.style.height=h+'px'
  camera.aspect=w/h
  camera.fov=Math.max(54,2*Math.atan(.47/camera.aspect)*180/Math.PI)
  camera.updateProjectionMatrix()
  renderer.setDrawingBufferSize(w,h,ratio)
}
function queueResize(){
  if(!resizeFrame)resizeFrame=requestAnimationFrame(resize)
}
for(const event of ['resize','pageshow','orientationchange'])window.addEventListener(event,queueResize)
window.visualViewport?.addEventListener('resize',queueResize)
document.addEventListener('fullscreenchange',queueResize)
resize()
const glow=canvasMap(128,128,c=>{
  const g=c.createRadialGradient(64,64,0,64,64,64)
  for(const [r,a] of [[0,1],[.08,.87],[.19,.5],[.38,.19],[.72,.04],[1,0]])g.addColorStop(r,'rgba(255,255,255,'+a+')')
  c.fillStyle=g;c.fillRect(0,0,128,128)
})
scene.add(new T.HemisphereLight(0xbad9ff,0x88707a,1.05))
const moon=new T.DirectionalLight(0x9ad9ff,2.29)
moon.position.set(-3.7,6,-4)
moon.castShadow=true
moon.shadow.mapSize.setScalar(touch?1024:2048)
Object.assign(moon.shadow.camera,{left:-4.8,right:4.8,bottom:-4.8,top:4.8,near:.2,far:21})
moon.shadow.normalBias=.005
moon.shadow.bias=-.00025
moon.shadow.radius=3
scene.add(moon)
const red=new T.PointLight(0xff2010,1.25,2.3,1.7)
red.position.set(.31,.57,.065)
scene.add(red)
const fill=new T.PointLight(0xffa468,1.37,3.8,1.5)
fill.position.set(1.6,1.9,1.65)
scene.add(fill)
const scenery=new T.Group()
const keyboard=new T.Group()
const person=new T.Group()
scene.add(scenery,keyboard,person)
forest(scenery,touch)
const chair=camp(scenery)
scene.attach(chair)
const {keys,syncKeys}=piano(keyboard,scenery)
const {play,fall,arms}=pianist(person,keys,glow)
const guest=hoodie(scene)
const performanceAudio=sound(camera)
const meal=feeding(performanceAudio.bite)
let swat
const finale=ending(camera,chair,keyboard,fall,performanceAudio,guest)
const player=flight(camera,canvas,scene,person,keyboard,scenery,chair,guest.root,meal,()=>{
  swat?.reset()
  finale.reset()
})
swat=swatting(arms,keys,player,meal,performanceAudio,camera,guest)

const updateFireflies=fireflies(scene,glow,touch?60:106)
let time=0,previous=performance.now(),nextShadow=0
document.addEventListener('visibilitychange',()=>{
  previous=performance.now()
  frameTime=frameCount=fastWindows=nextShadow=0
})
renderer.setAnimationLoop(now=>{
  if(document.hidden)return
  const ms=now-previous
  const dt=Math.max(0,Math.min(.05,ms/1000))
  previous=now
  adaptResolution(ms)
  time+=dt
  if(!meal.fallen)swat.update(dt)
  if(!meal.lost){
    if(!meal.dead('pianist')){
      const paused=swat.attacker==='pianist'
      const music=performanceAudio.update(time,paused)
      if(!paused)play(time,music)
    }
    if(!meal.dead('hoodie') && swat.attacker!=='hoodie')guest.update(dt)
    if(meal.fallen){
      player.update(dt)
      if(finale.update(dt,meal.fallen,meal.won)){
        meal.resume()
        player.launchFromStart()
      }
    }else{
      player.update(dt)
      if(meal.fallen){
        swat.reset()
        if(meal.fallen==='pianist')performanceAudio.stop()
      }
    }
  }
  updateFireflies(time)
  syncKeys()
  // Moonlight is fixed in world space. Refresh shadows at 30 Hz except
  // during fast arm movements and falls, when every pose matters.
  if(now>=nextShadow || swat.attacker || meal.fallen){
    renderer.shadowMap.needsUpdate=true
    nextShadow=now+31
  }
  renderer.render(scene,camera)
})
