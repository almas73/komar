const tapsNeeded=5
const meals=3
const secondsPerMeal=3
const digestionSeconds=4

export function feeding(onBite) {
  const meter=document.querySelector('#blood')
  const bar=meter.querySelector('.blood-fill')
  const amount=meter.querySelector('output')
  const hint=document.querySelector('#feed-hint')
  const label=hint.querySelector('strong')
  const dots=hint.querySelector('.punctures')
  const button=document.querySelector('#touch-bite')
  const shortcut=document.querySelector('#bite')
  const pips=Array.from({length:tapsNeeded},()=>dots.appendChild(document.createElement('i')))
  const drops=[meter.querySelector('svg')]
  while(drops.length<meals){
    const drop=drops[0].cloneNode(true)
    drops.at(-1).after(drop)
    drops.push(drop)
  }
  let taps=0,deadline=0,fill=0,completed=0,remaining=0,stab=0
  let visible=false,phase='ready'
  function refresh(){
    const available=visible && phase==='ready'
    button.hidden=shortcut.hidden=!available
    hint.hidden=phase==='lost' || phase==='won' || (!visible && phase==='ready')
    label.textContent=phase==='digesting'?'Digesting · '+Math.ceil(remaining)+'s':
      phase==='full'?'Full · Take off':phase==='feeding'?'Feeding':'Bite'
    dots.hidden=!available
    pips.forEach((pip,i)=>pip.classList.toggle('filled',i<taps))
    drops.forEach((drop,i)=>drop.classList.toggle('filled',i<completed))
    meter.classList.toggle('drinking',phase==='feeding')
    meter.classList.toggle('full',fill===1)
    const percent=Math.floor(fill*100)
    amount.textContent=percent+'%'
    meter.setAttribute('aria-valuenow',percent)
    meter.setAttribute('aria-valuetext',percent+'% full, '+completed+' of '+meals+' feeds')
    bar.style.transform='scaleX('+fill+')'
  }
  function contact(onPianist){
    visible=onPianist
    if(!visible){
      taps=stab=0
      if(phase==='feeding')phase='ready'
    }
    refresh()
  }
  function takeOff(){
    if(phase!=='full')return
    remaining=digestionSeconds
    phase='digesting'
    refresh()
  }
  function tap(){
    if(!visible || phase!=='ready')return
    const now=performance.now()
    if(now>deadline)taps=0
    deadline=now+1150
    taps++
    stab=1
    if(taps===tapsNeeded){
      taps=0
      phase='feeding'
      onBite()
    }
    refresh()
  }
  function update(dt){
    stab=Math.max(0,stab-dt*7)
    if(phase==='feeding'){
      fill=Math.min(1,fill+dt/secondsPerMeal)
      if(fill===1){
        completed++
        phase=completed===meals?'won':'full'
      }
      refresh()
    }else if(phase==='digesting'){
      remaining=Math.max(0,remaining-dt)
      fill=remaining/digestionSeconds
      if(!remaining)phase='ready'
      refresh()
    }else if(taps && performance.now()>deadline){
      taps=0
      refresh()
    }
  }
  function reset(){
    fill=completed=remaining=0
    phase='ready'
    contact(false)
  }
  return {
    tap,contact,takeOff,update,reset,
    kill(){phase='lost';taps=stab=0;refresh()},
    get lost(){return phase==='lost'},
    get over(){return phase==='lost' || phase==='won'},
    get active(){return phase==='feeding'},
    get won(){return phase==='won'},
    get fill(){return fill},
    get stab(){return stab}
  }
}
