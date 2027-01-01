import { russianSpeech } from './russianSpeech.js'
import { makePiano } from './pianoSound.js'
import { practice } from './practice.js'

const recordings=import.meta.glob('./audio/*.wav',{eager:true,query:'?url',import:'default'})
const voiceURL=recordings['./audio/music-7.5s-c65857bdb757.wav'] ?? recordings['./audio/pianist.wav']
const lines=[
  {text:'Бля…',rate:.78,duration:.93},
  {text:'Сука.',rate:.95,duration:.93},
  {text:'Как же там?..',rate:.84,duration:1.78},
  {text:'Да бля…',rate:.84,duration:1.15},
  {text:'Сейчас, сейчас…',rate:1.04,duration:1.78},
  {text:'Да ё-моё…',rate:.87,duration:1.42},
  {text:'Так, ещё раз.',rate:.96,duration:1.55},
  {text:'Блин, почти получилось.',rate:.98,duration:2.06},
  {text:'Ну как так-то?!',rate:.91,duration:1.56},
]
const biteLines=[
  {text:'Ебучий комар!',rate:1.06,duration:1.52},
  {text:'Заебал!',spokenText:'Заеба́л!',rate:.96,duration:1.12},
  {text:'Иди на хуй!',rate:1.02,duration:1.42},
]
const slices=[[0,2.13],[2.13,2.38],[4.51,2.99]]

export function sound(camera) {
  let ctx,master,panner,piano,voice,muted=false
  const speech=russianSpeech()
  let pending=false,spoken=false
  function quiet(){
    pending=false
    speech?.stop()
  }
  const step=practice(lines),silentPractice=practice(lines)
  let bite=false, nextBite=0, lastBiteLine=null
  let lineAt=0,lineEnd=0,line=null,started=false
  const caption=document.createElement('output')
  caption.className='mutter'
  caption.hidden=true
  document.body.append(caption)
  function unlock(){
    speech?.unlock()
    if(!ctx){
      const Audio=window.AudioContext || window.webkitAudioContext
      if(!Audio)return
      ctx=new Audio()
      master=ctx.createGain()
      master.gain.value=0
      panner=ctx.createStereoPanner()
      panner.connect(master).connect(ctx.destination)
      piano=makePiano(ctx,panner)
      if(voiceURL)fetch(voiceURL).then(r=>r.arrayBuffer()).then(data=>ctx.decodeAudioData(data))
        .then(buffer=>voice=buffer).catch(()=>console.warn('Pianist voice unavailable'))
    }
    if(ctx.state!=='running')ctx.resume().catch(()=>{})
  }
  window.addEventListener('pointerdown',unlock)
  window.addEventListener('keydown',e=>{
    if(e.metaKey||e.ctrlKey||e.altKey||e.repeat)return
    unlock()
    if(e.code==='KeyB' && camera.userData.onPianist && ctx && ctx.currentTime>=nextBite)bite=true
    if(e.code==='KeyM'){
      muted=!muted
      if(muted)quiet()
    }
  })
  document.addEventListener('visibilitychange',()=>{
    if(!ctx)return
    if(document.hidden){
      quiet()
      ctx.suspend().catch(()=>{})
    }
    else unlock()
  })
  function mutter(index,now){
    const recorded=voice && slices[index]
    line=index===-1?lastBiteLine:lines[index]
    lineAt=now+.36
    lineEnd=lineAt+line.duration
    spoken=false
    pending=!recorded && !muted
    if(!recorded || muted)return
    const [offset,duration]=recorded
    const clip=ctx.createBufferSource()
    clip.buffer=voice
    const gain=ctx.createGain()
    gain.gain.setValueAtTime(0,now)
    gain.gain.linearRampToValueAtTime(1,now+.035)
    gain.gain.setValueAtTime(1,now+duration-.06)
    gain.gain.linearRampToValueAtTime(0,now+duration)
    clip.connect(gain).connect(panner)
    clip.start(now,offset,duration)
  }
  const state={event:null,now:0,talking:false}
  window.addEventListener('pagehide',quiet)
  if(import.meta.hot)import.meta.hot.dispose(()=>{
    quiet()
    ctx?.close()
  })
  return time=>{
    state.event=null
    if(!ctx || ctx.state!=='running'){
      if(!started){
        state.now=time
        state.event=silentPractice(time)
      }
      return state
    }
    started=true
    const now=ctx.currentTime
    const {x,y,z}=camera.position
    const distance=Math.hypot(x,y-.88,z)
    const volume=1/Math.max(1,distance*.41)
    const yaw=camera.rotation.y
    panner.pan.setTargetAtTime(.75*(z*Math.sin(yaw)-x*Math.cos(yaw))/Math.max(.5,distance),now,.05)
    master.gain.setTargetAtTime(muted?0:volume*.83,now,.04)
    const bitten=bite && now>=lineEnd
    bite=false
    if(bitten){
      nextBite=now+3
      const choices=biteLines.filter(reply=>reply!==lastBiteLine)
      lastBiteLine=choices[Math.floor(Math.random()*choices.length)]
      mutter(-1,now)
    }
    const event=step(now,bitten?lastBiteLine.duration+.65:0)
    if(event){
      if(event.bass){
        piano(event.bass,.44,event.bassDuration)
        piano(event.bass+12,.29,event.bassDuration)
      }
      piano(event.note,event.mistake?.52:event.accent?.4:.32,event.mistake?.28:1.05)
      if(event.melody)piano(event.melody,.52,1.33)
      if(event.line!==null)mutter(event.line,now)
    }
    if(pending && now>=lineAt){
      pending=false
      if(!muted && !document.hidden && now<lineEnd){
        speech?.say(line.spokenText ?? line.text,line.rate,volume)
      }
    }
    if(speech?.speaking)spoken=true
    state.event=event
    state.now=now
    state.talking=line!==null && now>=lineAt && now<lineEnd
    caption.hidden=!state.talking || (voice && slices[lines.indexOf(line)]) || spoken || now<lineAt+.18 || muted || distance>7
    if(!caption.hidden && caption.textContent!==line.text)caption.textContent=line.text
    return state
  }
}
