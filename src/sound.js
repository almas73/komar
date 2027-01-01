import { impactSound } from './impact.js'
import dialogue from './audio/lines.json'
import { russianSpeech } from './russianSpeech.js'
import { makePiano } from './pianoSound.js'
import { practice } from './practice.js'

const recordings=import.meta.glob('./audio/*.wav',{eager:true,query:'?url',import:'default'})
const voiceURL=recordings['./audio/music-7.5s-c65857bdb757.wav'] ?? recordings['./audio/pianist.wav']
const {practice:lines,bite:biteLines}=dialogue
const generated=import.meta.glob('./audio/generated/*.wav',{eager:true,query:'?url',import:'default'})
const slices=[[0,2.13],[2.13,2.38],[4.51,2.99]]

export function sound(camera) {
  let ctx,master,panner,piano,pianoGain,voice,shoutSource,muted=false
  let impactBuffer,impactSource
  const clips=new Map()
  const speech=russianSpeech()
  function loadLines(){
    for(const reply of [...lines,...biteLines,...dialogue.hoodieBite,dialogue.fall]){
      const url=generated[`./audio/generated/${reply.id}.wav`]
      if(!url)continue
      fetch(url).then(r=>r.arrayBuffer()).then(data=>ctx.decodeAudioData(data))
        .then(buffer=>{
          clips.set(reply.id,buffer)
          reply.duration=buffer.duration
        }).catch(()=>console.warn('Could not load voice line',reply.id))
    }
  }
  let hoodieSource=null,lastHoodieLine=null
  function hoodieBite(){
    if(!ctx || muted || document.hidden)return
    const choices=dialogue.hoodieBite.filter(reply=>reply!==lastHoodieLine && clips.has(reply.id))
    if(!choices.length)return
    lastHoodieLine=choices[Math.floor(Math.random()*choices.length)]
    hoodieSource?.stop()
    const source=ctx.createBufferSource()
    source.buffer=clips.get(lastHoodieLine.id)
    // The pianist's entire mix fades out if he falls first.
    const gain=ctx.createGain()
    gain.gain.value=.85
    source.connect(gain).connect(ctx.destination)
    source.onended=()=>{if(hoodieSource===source)hoodieSource=null}
    hoodieSource=source
    source.start(ctx.currentTime+.1)
  }
  let pending=false,spoken=false
  function quiet(){
    hoodieSource?.stop()
    hoodieSource=null
    pending=false
    speech?.stop()
  }
  const step=practice(lines),silentPractice=practice(lines)
  let bite=false, lastBiteLine=null
  let lineAt=0,lineEnd=0,line=null,started=false
  const caption=document.createElement('output')
  caption.className='mutter'
  caption.hidden=true
  document.body.append(caption)
  function syncAudioSession(){
    // On iOS, media playback follows media volume even in Silent Mode.
    const type=muted || document.hidden?'auto':'playback'
    try{
      const session=navigator.audioSession
      if(session && session.type!==type)session.type=type
    }catch{
      // Keep using normal Web Audio if the browser rejects the session type.
    }
  }
  function unlock(){
    syncAudioSession()
    speech?.unlock()
    if(!ctx){
      const Audio=window.AudioContext || window.webkitAudioContext
      if(!Audio)return
      ctx=new Audio()
      master=ctx.createGain()
      master.gain.value=0
      panner=ctx.createStereoPanner()
      panner.connect(master).connect(ctx.destination)
      pianoGain=ctx.createGain()
      pianoGain.connect(panner)
      piano=makePiano(ctx,pianoGain)
      loadLines()
      impactBuffer=impactSound(ctx)
      if(voiceURL)fetch(voiceURL).then(r=>r.arrayBuffer()).then(data=>ctx.decodeAudioData(data))
        .then(buffer=>voice=buffer).catch(()=>console.warn('Pianist voice unavailable'))
    }
    if(ctx.state!=='running')ctx.resume().catch(()=>{})
  }
  const mute=document.querySelector('#mute')
  function toggleMute(){
    muted=!muted
    syncAudioSession()
    mute.setAttribute('aria-pressed',String(muted))
    mute.setAttribute('aria-label',muted?'Unmute sound':'Mute sound')
    if(muted){
      cancelFall()
      lastVolume=0
      if(master)master.gain.setTargetAtTime(0,ctx.currentTime,.015)
    }
  }
  mute.onclick=toggleMute
  window.addEventListener('pointerdown',unlock)
  // iOS can defer AudioContext activation until the finger lifts.
  window.addEventListener('touchend',()=>{
    if(ctx?.state!=='running')unlock()
  },{passive:true})
  window.addEventListener('keydown',e=>{
    if(e.metaKey||e.ctrlKey||e.altKey||e.repeat)return
    unlock()
    if(e.code==='KeyM')toggleMute()
  })
  document.addEventListener('visibilitychange',()=>{
    if(!ctx)return
    if(document.hidden){
      syncAudioSession()
      quiet()
      ctx.suspend().catch(()=>{})
    }
    else unlock()
  })
  function mutter(index,now){
    line=index===-1?lastBiteLine:lines[index]
    const audio=clips.get(line.id)
    const recorded=audio ? [0,audio.duration] : voice && slices[index]
    lineAt=now+.36
    lineEnd=lineAt+line.duration
    spoken=!!recorded
    pending=!recorded && !muted
    if(!recorded || muted)return
    const [offset,duration]=recorded
    const clip=ctx.createBufferSource()
    clip.buffer=audio ?? voice
    const start=audio ? lineAt : now
    const gain=ctx.createGain()
    gain.gain.setValueAtTime(0,start)
    gain.gain.linearRampToValueAtTime(1,start+.015)
    gain.gain.setValueAtTime(1,start+duration-.06)
    gain.gain.linearRampToValueAtTime(0,start+duration)
    clip.connect(gain).connect(panner)
    clip.start(start,offset,duration)
  }
  const state={event:null,now:0,talking:false}
  let lastPan=NaN,lastVolume=NaN,lastPaused=false
  window.addEventListener('pagehide',quiet)
  if(import.meta.hot)import.meta.hot.dispose(()=>{
    quiet()
    ctx?.close()
  })
  function update(time,paused=false){
    state.event=null
    if(!ctx || ctx.state!=='running'){
      if(!started){
        state.now=time
        state.event=paused?null:silentPractice(time)
      }
      return state
    }
    started=true
    const now=ctx.currentTime
    const {x,y,z}=camera.position
    const distance=Math.hypot(x,y-.88,z)
    const volume=1/Math.max(1,distance*.41)
    const yaw=camera.rotation.y
    const pan=.75*(z*Math.sin(yaw)-x*Math.cos(yaw))/Math.max(.5,distance)
    const level=muted?0:volume*.83
    if(!Number.isFinite(lastPan) || Math.abs(pan-lastPan)>.002){
      panner.pan.setTargetAtTime(pan,now,.05)
      lastPan=pan
    }
    if(!Number.isFinite(lastVolume) || Math.abs(level-lastVolume)>.001){
      master.gain.setTargetAtTime(level,now,.04)
      lastVolume=level
    }
    const bitten=bite && now>=lineEnd
    if(bitten){
      bite=false
      const choices=biteLines.filter(reply=>reply!==lastBiteLine)
      lastBiteLine=choices[Math.floor(Math.random()*choices.length)]
      mutter(-1,now)
    }
    if(paused!==lastPaused){
      pianoGain.gain.setTargetAtTime(paused?0:1,now,.045)
      lastPaused=paused
    }
    const event=paused?null:step(now,bitten?lastBiteLine.duration+.65:0)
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
        speech?.say(line.text,line.rate,volume)
      }
    }
    if(speech?.speaking)spoken=true
    state.event=event
    state.now=now
    state.talking=line!==null && now>=lineAt && now<lineEnd
    const hide=!state.talking || spoken || now<lineAt+.18 || muted || distance>7
    if(caption.hidden!==hide)caption.hidden=hide
    if(!caption.hidden && caption.textContent!==line.text)caption.textContent=line.text
    return state
  }
  function stop(){
    quiet()
    bite=false
    line=null
    lineEnd=0
    caption.hidden=true
    lastVolume=0
    if(ctx)master.gain.setTargetAtTime(0,ctx.currentTime,.09)
  }
  function impact(){
    if(!ctx || muted || !impactBuffer)return
    const source=ctx.createBufferSource()
    source.buffer=impactBuffer
    const gain=ctx.createGain()
    gain.gain.value=.83
    source.connect(gain).connect(ctx.destination)
    source.onended=()=>{if(impactSource===source)impactSource=null}
    impactSource=source
    source.start()
  }
  function cancelFall(){
    quiet()
    if(impactSource){
      impactSource.stop()
      impactSource=null
    }
    if(shoutSource){
      shoutSource.stop()
      shoutSource=null
    }
  }
  function shout(){
    if(muted)return
    const {id,text,rate}=dialogue.fall
    const clip=clips.get(id)
    if(!clip){
      speech?.say(text,rate,1)
      return
    }
    // The piano bus has already faded out at the start of the fall.
    const source=ctx.createBufferSource()
    source.buffer=clip
    source.connect(ctx.destination)
    source.onended=()=>{if(shoutSource===source)shoutSource=null}
    shoutSource=source
    source.start()
  }
  function react(target){
    if(target==='hoodie')hoodieBite()
    else if(target==='pianist')bite=true
  }
  return {update,stop,shout,impact,cancelFall,bite:react}
}
