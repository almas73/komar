// One-shot collision sound. Render the transient and resonances together so
// the low end, crack and diffuse tail all start on the same audio sample.
export function impactSound(ctx){
  const rate=ctx.sampleRate
  const buffer=ctx.createBuffer(2,Math.ceil(rate*3.2),rate)
  const left=buffer.getChannelData(0),right=buffer.getChannelData(1)
  const tau=2*Math.PI
  let rumble=0,hiss=0
  for(let i=0;i<left.length;i++){
    const t=i/rate
    const noise=Math.random()*2-1
    rumble+=.04*(noise-rumble)
    hiss+=.48*(noise-hiss)
    const attack=Math.min(1,t/.003)
    const body=Math.sin(tau*(43*t+4.3*(1-Math.exp(-23*t))))
    const knock=Math.sin(tau*(94*t+1.7*(1-Math.exp(-47*t))))
    const thump=.66*body*Math.exp(-4.6*t)+.29*knock*Math.exp(-9*t)
    const crack=.55*hiss*Math.exp(-43*t)+.76*rumble*Math.exp(-3*t)
    const ring=(.118*Math.sin(tau*376*t)+.069*Math.sin(tau*595.7*t)+
      .038*Math.sin(tau*1021.3*t))*(1-Math.exp(-48*t))*Math.exp(-1.95*t)
    const dry=attack*Math.tanh(thump+crack+ring)
    const l=i-Math.floor(rate*.133),r=i-Math.floor(rate*.187)
    const fade=Math.min(1,(buffer.length-i)/(.08*rate))
    left[i]=fade*(dry+(l>=0?.28*right[l]:0))
    right[i]=fade*(dry+(r>=0?.25*left[r]:0))
  }
  return buffer
}
