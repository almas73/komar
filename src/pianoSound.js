// Cache one struck-string sample per pitch. The upper partials die away first,
// leaving two slightly detuned strings ringing under the next attack.
function strike(ctx, midi) {
  const rate=24000
  const f=440*2**((midi-69)/12)
  const bass=midi<50
  const buffer=ctx.createBuffer(1,rate*(bass?5:3),rate)
  const samples=buffer.getChannelData(0)
  const levels=bass?[.58,.75,.45,.35,.17,.18,.07,.09,.045,.025]:[1,.48,.2,.16,.07,.045,.06,.026,.014,.01]
  for(const [i,level] of levels.entries()){
    const harmonic=i+1
    const hz=f*harmonic*Math.sqrt(1+.00019*(harmonic*harmonic-1))
    const decay=Math.exp(-(1.18+hz*.001+harmonic*.22)/rate)
    for(const detune of [-.00083,.00083]){
      const angle=2*Math.PI*hz*(1+detune)/rate
      const factor=2*Math.cos(angle)*decay
      let prev=-Math.sin(angle)*level*.22, current=0
      for(let j=0;j<samples.length;j++){
        samples[j]+=current
        const next=factor*current-decay*decay*prev
        prev=current
        current=next
      }
    }
  }
  let hammer=0
  for(let i=0;i<samples.length;i++){
    const t=i/rate
    if(t<.08)hammer=.68*hammer+.32*(Math.random()-.5)
    samples[i]=(samples[i]+hammer*.15*Math.exp(-84*t))*Math.min(1,t/.0038)
  }
  return buffer
}

export function makePiano(ctx, output) {
  const samples=new Map()
  return (note,velocity,length)=>{
    if(!samples.has(note))samples.set(note,strike(ctx,note))
    const source=ctx.createBufferSource()
    source.buffer=samples.get(note)
    source.detune.value=Math.random()*1.3-.65
    const now=ctx.currentTime
    const envelope=ctx.createGain()
    const gain=velocity*(.92+.15*Math.random())
    envelope.gain.setValueAtTime(gain,now)
    envelope.gain.setTargetAtTime(.00001,now+length,.072)
    source.connect(envelope).connect(output)
    source.start(now)
    source.stop(now+length+.55)
  }
}
