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
  const completed={pianist:0,hoodie:0}
  const partial={pianist:0,hoodie:0}
  const rows=[...meter.querySelectorAll('[data-target]')]
  const drop=meter.querySelector('svg')
  for(const row of rows){
    while(row.querySelectorAll('svg').length<meals)row.append(drop.cloneNode(true))
  }
  let taps=0,deadline=0,fill=0,remaining=0,stab=0
  let target=null,fallen=null,phase='ready'
  const dead=id=>completed[id]===meals
  function refresh(){
    const available=target && phase==='ready'
    button.hidden=shortcut.hidden=!available
    hint.hidden=phase==='lost' || !!fallen || (!target && phase==='ready')
    label.textContent=phase==='digesting'?'Digesting · '+Math.ceil(remaining)+'s':
      phase==='full'?'Full · Take off':phase==='feeding'?'Feeding':'Bite'
    dots.hidden=!available
    pips.forEach((pip,i)=>pip.classList.toggle('filled',i<taps))
    for(const row of rows){
      const id=row.dataset.target
      row.classList.toggle('current',target===id)
      row.classList.toggle('down',dead(id))
      row.querySelectorAll('svg').forEach((icon,i)=>{
        icon.classList.toggle('filled',i<completed[id])
        icon.classList.toggle('next',i===completed[id])
      })
    }
    meter.classList.toggle('drinking',phase==='feeding')
    meter.classList.toggle('full',fill===1)
    const percent=Math.floor(fill*100)
    amount.textContent=percent+'%'
    meter.setAttribute('aria-valuenow',percent)
    meter.setAttribute('aria-valuetext',percent+'% full, Kirill '+completed.pianist+'/3, Iskander '+completed.hoodie+'/3')
    bar.style.transform='scaleX('+fill+')'
  }
  function contact(id){
    if(phase==='feeding'){
      partial[target]=fill
      phase='ready'
    }
    target=dead(id)?null:id
    taps=stab=0
    // Keep the belly visible in flight. Only switch progress on a live target.
    if(target && phase==='ready')fill=partial[target]
    refresh()
  }
  function takeOff(){
    if(phase!=='full')return
    remaining=digestionSeconds
    phase='digesting'
    refresh()
  }
  function tap(){
    if(!target || phase!=='ready')return
    const now=performance.now()
    if(now>deadline)taps=0
    deadline=now+1150
    taps++
    stab=1
    if(taps===tapsNeeded){
      taps=0
      phase='feeding'
      onBite(target)
    }
    refresh()
  }
  function update(dt){
    stab=Math.max(0,stab-dt*7)
    if(phase==='feeding'){
      fill=Math.min(1,fill+dt/secondsPerMeal)
      if(fill===1){
        partial[target]=0
        completed[target]++
        phase='full'
        if(dead(target))fallen=target
      }
      refresh()
    }else if(phase==='digesting'){
      remaining=Math.max(0,remaining-dt)
      fill=remaining/digestionSeconds
      if(!remaining){
        phase='ready'
        fill=partial[target] ?? 0
      }
      refresh()
    }else if(taps && performance.now()>deadline){
      taps=0
      refresh()
    }
  }
  function reset(){
    fill=completed.pianist=completed.hoodie=remaining=0
    partial.pianist=partial.hoodie=0
    fallen=null
    phase='ready'
    contact(null)
  }
  return {
    tap,contact,takeOff,update,reset,dead,
    resume(){fallen=null;takeOff()},
    get fallen(){return fallen},
    kill(){phase='lost';taps=stab=0;refresh()},
    get lost(){return phase==='lost'},
    get over(){return phase==='lost' || !!fallen},
    get active(){return phase==='feeding'},
    get won(){return dead('pianist') && dead('hoodie')},
    get fill(){return fill},
    get stab(){return stab}
  }
}
