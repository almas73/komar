import { swatting } from './swat.js'
import { feeding } from './feeding.js'
import { ending } from './ending.js'
import { sound } from './sound.js'
import * as T from 'three'
import { forest, elevation } from './forest.js'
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
renderer.shadowMap.type=T.PCFShadowMap
const scene=new T.Scene()
scene.background=new T.Color(0x152d43)
scene.fog=new T.FogExp2(0x1c3d55,.093)
const camera=new T.PerspectiveCamera(54,1,.0008,68)
let width=0,height=0,resizeFrame=0
function resize(){
  resizeFrame=0
  const w=Math.round(window.visualViewport?.width || innerWidth)
  const h=Math.round(window.visualViewport?.height || innerHeight)
  if(w<=0 || h<=0)return
  const ratio=Math.min(devicePixelRatio||1,1.65,2200/Math.max(w,h),touch?Math.sqrt(1100000/(w*h)):Infinity)
  if(w===width && h===height && ratio===renderer.getPixelRatio())return
  width=w
  height=h
  document.body.style.width=w+'px'
  document.body.style.height=h+'px'
  camera.aspect=w/h
  camera.fov=Math.max(54,2*Math.atan(.47/camera.aspect)*180/Math.PI)
  camera.updateProjectionMatrix()
  if(renderer.getPixelRatio()!==ratio)renderer.setPixelRatio(ratio)
  renderer.setSize(w,h,false)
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
const keys=piano(keyboard,scenery)
const {play,fall,arms}=pianist(person,keys,glow)
const guest=hoodie(scene)
const performanceAudio=sound(camera)
const meal=feeding(id=>{if(id==='pianist')performanceAudio.bite()})
let swat
const finale=ending(camera,chair,keyboard,fall,performanceAudio,guest)
const player=flight(camera,canvas,scene,person,keyboard,scenery,chair,guest.root,meal,()=>{
  swat?.reset()
  finale.reset()
})
swat=swatting(arms,keys,player,meal,performanceAudio,camera,guest)

const flecks=[]
for(let i=0;i<(touch?60:106);i++){
  const angle=i*7.86+Math.sin(i), d=1.7+11*(i*.618%1)
  const x=Math.cos(angle)*d,z=Math.sin(angle)*d
  const y=elevation(x,z)+.32+2.8*(i*.837%1)
  const light=new T.Sprite(new T.SpriteMaterial({map:glow,color:0xffcf60,depthWrite:false,blending:T.AdditiveBlending}))
  const size=.055+.013*(i%6)
  light.scale.setScalar(size)
  const core=new T.Sprite(light.material.clone())
  core.scale.setScalar(.24)
  light.add(core)
  scene.add(light)
  flecks.push({x,y,z,light,core})
}
let time=0,previous=performance.now()
renderer.setAnimationLoop(now=>{
  const dt=Math.max(0,Math.min(.05,(now-previous)/1000))
  previous=now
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
  flecks.forEach(({x,y,z,light,core},i)=>{
    light.position.set(x+.22*Math.sin(.41*time+i),y+.13*Math.cos(.79*time+i*3.1),z+.23*Math.sin(time*.48+i*4))
    light.material.opacity=.35+.34*Math.sin(i+time*(.8+i%3*.38))
    core.material.opacity=light.material.opacity*2
  })
  renderer.render(scene,camera)
})
