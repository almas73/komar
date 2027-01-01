const meals=3
const secondsPerMeal=3
const digestionSeconds=4

export function feeding(onBite) {
  const meter=document.querySelector('#blood')
  const bar=meter.querySelector('.blood-fill')
  const amount=meter.querySelector('output')
  const hint=document.querySelector('#feed-hint')
  const label=hint.querySelector('strong')
  const button=document.querySelector('#touch-bite')
  const shortcut=document.querySelector('#bite')
  const completed={pianist:0,hoodie:0}
  const partial={pianist:0,hoodie:0}
  const rows=[...meter.querySelectorAll('[data-target]')]
  const drop=meter.querySelector('svg')
  for(const row of rows){
    while(row.querySelectorAll('svg').length<meals)row.append(drop.cloneNode(true))
  }
  let fill=0,remaining=0,stab=0
  let target=null,fallen=null,phase='ready'
  const dead=id=>completed[id]===meals
  let shownPercent=-1,shownSeconds=0
  function updateFill(){
    bar.style.transform='scaleX('+fill+')'
    const percent=Math.floor(fill*100)
    if(percent===shownPercent)return
    shownPercent=percent
    amount.textContent=percent+'%'
    meter.setAttribute('aria-valuenow',percent)
    meter.setAttribute('aria-valuetext',percent+'% full, Kirill '+completed.pianist+'/3, Iskander '+completed.hoodie+'/3')
  }
  function refresh(){
    shownSeconds=Math.ceil(remaining)
    const available=target && phase==='ready'
    button.hidden=shortcut.hidden=!available
    hint.hidden=phase==='lost' || !!fallen || (!target && phase==='ready')
    label.textContent=phase==='digesting'?'Digesting · '+shownSeconds+'s':
      phase==='full'?'Full · Take off':phase==='feeding'?'Feeding':'Bite'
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
    shownPercent=-1
    updateFill()
  }
  function contact(id){
    if(phase==='feeding'){
      partial[target]=fill
      phase='ready'
    }
    target=dead(id)?null:id
    stab=0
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
    stab=1
    phase='feeding'
    onBite(target)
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
        refresh()
      }else updateFill()
    }else if(phase==='digesting'){
      remaining=Math.max(0,remaining-dt)
      fill=remaining/digestionSeconds
      if(!remaining){
        phase='ready'
        fill=partial[target] ?? 0
      }
      if(Math.ceil(remaining)!==shownSeconds)refresh()
      else updateFill()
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
    kill(){phase='lost';stab=0;refresh()},
    get lost(){return phase==='lost'},
    get over(){return phase==='lost' || !!fallen},
    get active(){return phase==='feeding'},
    get won(){return dead('pianist') && dead('hoodie')},
    get fill(){return fill},
    get stab(){return stab}
  }
}
