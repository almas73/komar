// Use the device's speech engine when the recorded voice pack is absent.
export function russianSpeech() {
  const synth=window.speechSynthesis
  if(!synth || !window.SpeechSynthesisUtterance)return null

  const male=/\b(yuri|yuriy|pavel|dmitry|dmitriy|maxim|aleksandr|alexander|male)\b|юрий|павел|дмитрий|александр|максим|мужской/i
  let selected,primed=false,current=null
  function choose(){
    const voices=synth.getVoices().filter(v=>/^ru([-_]|$)/i.test(v.lang))
    selected=voices.find(v=>male.test(v.name) && v.localService)
      ?? voices.find(v=>male.test(v.name))
      ?? voices.find(v=>v.localService) ?? voices[0]
  }
  choose()
  synth.addEventListener('voiceschanged',choose)

  function phrase(text){
    const u=new SpeechSynthesisUtterance(text)
    u.lang='ru-RU'
    if(selected)u.voice=selected
    return u
  }
  function unlock(){
    if(primed)return
    choose()
    // Initialize speech during the same user gesture as the piano.
    const warmup=phrase(' ')
    warmup.volume=0
    synth.speak(warmup)
    primed=true
  }
  function stop(){
    if(!current)return
    current=null
    synth.cancel()
  }
  function say(text,rate,volume){
    stop()
    if(!selected)choose()
    const utterance=phrase(text)
    const low=selected && male.test(selected.name)
    utterance.pitch=(low ? .80 : .57)+Math.random()*.07
    utterance.rate=rate+Math.random()*.065
    utterance.volume=volume*.82
    current=utterance
    utterance.onend=utterance.onerror=()=>{
      if(current===utterance)current=null
    }
    synth.speak(utterance)
  }
  return {unlock,say,stop,get speaking(){return !!current && synth.speaking}}
}
