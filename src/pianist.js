import { portrait } from './portrait.js'
import * as T from 'three'
import { box, group, rod, wire, batch, canvasMap, mesh, oval, form, tau, v } from './model.js'

const skin=0xe0aa8a
const tee=0x282329, hem=0x191920, denim=0x30364c, cuff=0x242a3d
const white=0xd0d4db, shoe=0x22242d

function shirtPrint(torso) {
  const map=canvasMap(512,640,ctx=>{
    const ink='#312429',sand='#dfc28f'
    ctx.fillStyle=sand
    ctx.fillRect(12,14,488,612)
    ctx.fillStyle='#aa835d'
    for(let i=0;i<28;i++) {
      const x=(i*151)%480
      ctx.fillRect(x+12,160+(i*97)%190,5+i%9,50+i*4)
    }
    ctx.fillStyle=ink
    ctx.font='1000 92px Impact, Arial Black, sans-serif'
    ctx.textAlign='center'
    ctx.fillText('LINKIN PARK',256,119,470)
    ctx.fillRect(22,136,468,7)
    const silhouette=new Path2D('M245 273L170 211 54 177 144 244 202 266 107 280 168 302 223 292 214 338 161 391 86 431 131 438 202 406 258 368 293 430 292 482 332 484 328 411 288 329 308 280 373 310 399 290 319 235 281 235 254 254Z')
    ctx.fill(silhouette)
    ctx.beginPath();ctx.arc(285,207,29,0,tau);ctx.fill()
    ctx.lineWidth=10;ctx.strokeStyle=ink
    ctx.beginPath();ctx.moveTo(163,510);ctx.lineTo(456,202);ctx.stroke()
    ctx.fillRect(26,487,460,89)
    ctx.fillStyle=sand
    ctx.font='bold 39px monospace'
    ctx.fillText('H Y B R I D  T H E O R Y',256,544,421)
    // Worn screen print, fixed pattern across reloads.
    for(let i=0;i<5600;i++){
      const x=256+256*Math.sin(i*394.73), y=320+320*Math.sin(i*78.341)
      ctx.clearRect(x,y,i%8+1,i%4+1)
    }
  })
  // Fit the decal to the actual tapered front of the shirt.
  const geo=new T.PlaneGeometry(.269,.322,32,32)
  const pos=geo.attributes.position
  const sections=[[.668,.232,.161,-.203],[.734,.215,.146,-.202],[.863,.217,.146,-.18],
    [.941,.22,.152,-.167],[1.012,.242,.135,-.176],[1.065,.226,.111,-.187]]
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i), y=.876+pos.getY(i)
    const j=sections.findIndex(row=>row[0]>=y)
    const a=sections[j-1],b=sections[j]
    const t=(y-a[0])/(b[0]-a[0])
    const front=r=>r[3]+r[2]*Math.sqrt(1-(x/r[1])**2)
    pos.setZ(i,T.MathUtils.lerp(front(a),front(b),t)+.002)
  }
  geo.computeVertexNormals()
  mesh(torso,geo,new T.MeshStandardMaterial({map,alphaTest:.45}),0,.876,0)
}

function sneakers(foot){
  // Curved rubber outsole, thick heel, dark mesh upper and a raised tongue.
  form(foot,0x393b42,[[.001,.058,.125,.054],[.012,.068,.153,.064],[.02,.069,.153,.066]],24)
  form(foot,white,[[.01,.067,.151,.064],[.022,.071,.161,.071],[.039,.072,.16,.07],
    [.055,.07,.131,.04],[.065,.063,.076,-.009]],24)
  form(foot,shoe,[[.035,.07,.156,.074],[.055,.071,.155,.074],[.074,.068,.146,.069],
    [.091,.066,.127,.054],[.12,.06,.091,.024],[.145,.06,.074,-.004]],24)
  oval(foot,0x30303a,0,.108,.1,.047,.016,.081).rotation.x=.43
  for(let k=0;k<6;k++){
    const y=.139-k*.008,z=.065+k*.017
    for(const s of [-1,1])rod(foot,0x454551,[s*.036,y,z],[-s*.036,y-.008,z+.016],.0032)
  }
  for(const s of [-1,1]){
    const points=[],indices=[]
    const ribbon=[[.128,.09,.001],[.136,.071,.007],[.124,.061,.012],[.101,.062,.012],[.062,.075,.009],[.004,.099,.005],[-.052,.121,.0005]]
    for(const [i,[z,y,half]] of ribbon.entries()){
      for(const edge of [-1,1]){
        const h=y+edge*half
        const x=.073-.095*(h-.06)-.94*(z-.067)**2
        points.push(s*x,h,z)
      }
      const k=i*2
      if(i)indices.push(k-2,k-1,k,k,k-1,k+1)
    }
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
    geo.setIndex(indices)
    geo.computeVertexNormals()
    mesh(foot,geo,new T.MeshStandardMaterial({color:0xb9c1cf,side:T.DoubleSide}))
    wire(foot,0x939bab,[[s*.057,.049,-.054],[s*.071,.039,.014],[s*.071,.021,.089]],.0025)
    for(let i=0;i<3;i++)rod(foot,0x7c848e,[s*.065,.012,.111+i*.018],[s*.066,.023,.117+i*.018],.0018)
  }
}
function legs(body){
  for(const s of [-1,1]){
    const x=s*.147, z=s===1?.105:.145
    rod(body,denim,[s*.111,.552,-.241],[x,.535,z],.115,.091,14)
    oval(body,denim,x,.52,z,.094,.094,.1)
    form(body,denim,[
      [.115,.064,.072,z-.028,x],[.15,.071,.076,z-.025,x],[.173,.065,.061,z-.025,x],
      [.205,.07,.072,z-.026,x],[.351,.084,.085,z-.032,x],[.423,.078,.079,z-.014,x],
      [.446,.085,.091,z-.009,x],[.49,.091,.095,z,x],[.533,.09,.092,z,x]
    ],12)
    rod(body,cuff,[x,.114,z-.026],[x,.148,z-.026],.071,.073)
    wire(body,0x41465a,[[s*.22,.535,-.21],[s*.236,.533,z],[s*.229,.369,z-.033],[s*.212,.164,z-.026]],.002)
    const foot=group(body,x,.002,z-.041)
    foot.rotation.y=.18*s
    sneakers(foot)
  }
}
function headModel(head) {
  portrait(head)
  form(head,0x451b21,[[.031,.145,.155,-.017],[.066,.147,.158,-.017]],36)
  for(const y of [.032,.059])form(head,0xca302b,[[y,.149,.159,-.017],[y+.006,.149,.159,-.017]],36)
  box(head,0x28252b,0,.049,.143,.091,.048,.033,.009)
  const lamp=group(head,0,.049,.157)
  lamp.rotation.x=.54
  rod(lamp,0x451f22,[0,0,-.012],[0,0,.032],.029,.026,20)
  rod(lamp,0xca2621,[0,0,.029],[0,0,.039],.027,.027,20)
  rod(lamp,new T.MeshBasicMaterial({color:0xfff7b0}),[0,0,.039],[0,0,.042],.021,.02,20)
}
function headlight(head,glow) {
  const light=new T.SpotLight(0xff2005,4.9,2.6,.85,.74,1.55)
  light.position.set(0,.02,.21)
  light.target.position.set(0,-.345,.852)
  head.add(light,light.target)
  const spill=new T.PointLight(0xff1002,.44,.95,1.6)
  spill.position.set(0,.026,.219)
  head.add(spill)
  const flare=new T.Sprite(new T.SpriteMaterial({map:glow,color:0xff1705,blending:T.AdditiveBlending,depthWrite:false}))
  flare.position.set(0,.026,.201)
  flare.scale.setScalar(.57)
  head.add(flare)
  const hot=flare.clone()
  hot.material=flare.material.clone()
  hot.material.color.set(0xff9740)
  hot.scale.setScalar(.124)
  head.add(hot)
}

function arm(scene,s) {
  const base=group(scene)
  const elbow=[s*.283,.755,-.058]
  const shoulder=[s*.185,1.022,-.173]
  oval(base,tee,...shoulder,.092,.095,.097)
  rod(base,tee,shoulder,[s*.263,.849,-.092],.095,.081,14)
  rod(base,hem,[s*.26,.859,-.096],[s*.265,.839,-.09],.083,.082,14)
  rod(base,skin,[s*.231,.92,-.136],elbow,.068,.054,14)
  oval(base,skin,...elbow,.055,.054,.055)
  batch(base)
  const fore=rod(scene,skin,elbow,[s*.2,.812,.21],.055,.036,14)
  const hand=group(scene)
  oval(hand,skin,0,.001,0,.037,.034,.042)
  oval(hand,skin,0,-.004,.05,.052,.03,.068)
  hand.rotation.x=.168
  const fingers=[]
  for(let i=0;i<5;i++) {
    const thumb=i===0
    const digit=group(hand,s*(i-2)*.021,-.008,thumb?.04:.084)
    const length=[.046,.053,.06,.056,.04][i]
    const tip=[s*(i-2)*.002,-.031,length+.01]
    rod(digit,skin,[0,0,0],[0,-.006,length],.012,.009)
    rod(digit,skin,[0,-.006,length],tip,.009,.008)
    oval(digit,skin,...tip,.008,.009,.008,8)
    fingers.push(digit)
  }
  const wrist=v(),start=v(...elbow),direction=v(),up=v(0,1,0)
  const restLength=fore.geometry.parameters.height
  return (time,keys)=>{
    const beat=time*3.4+(s<0?.54:0)
    const dx=.049*Math.sin(time*1.41+s)+.019*Math.cos(time*3+s)
    wrist.set(s*.178+dx,.814+.003*Math.sin(beat*tau),.162+.009*Math.sin(beat*.8))
    hand.position.copy(wrist)
    direction.subVectors(wrist,start)
    fore.scale.y=direction.length()/restLength
    fore.position.lerpVectors(start,wrist,.5)
    fore.quaternion.setFromUnitVectors(up,direction.normalize())
    fingers.forEach((digit,i)=>{
      const phase=(beat+(s<0?i:4-i)*1.8)%3
      const press=Math.max(0,Math.sin(phase*Math.PI))
      digit.rotation.x=-.24+.34*press+(i===0?.17:0)
      const index=Math.round((wrist.x+digit.position.x)/.0234+25.5)
      keys[index].position.y=Math.min(keys[index].position.y,.724-.005*press)
    })
  }
}

export function pianist(scene,keys,glow) {
  const body=group(scene)
  legs(body)
  oval(body,denim,0,.548,-.219,.227,.118,.164)
  form(body,tee,[
    [.561,.232,.172,-.221],[.589,.237,.177,-.219],[.623,.226,.169,-.203],
    [.668,.232,.161,-.203],[.734,.215,.146,-.202],[.863,.217,.146,-.18],
    [.941,.22,.152,-.167],[1.012,.242,.135,-.176],[1.065,.226,.111,-.187],
    [1.107,.115,.098,-.188],[1.114,.096,.091,-.187]
  ],24)
  shirtPrint(body)
  rod(body,skin,[0,1.066,-.189],[0,1.235,-.138],.086,.073,16)
  oval(body,hem,0,1.103,-.178,.11,.022,.104)
  batch(body)
  const head=group(scene,0,1.254,-.123)
  headModel(head)
  batch(head)
  headlight(head,glow)
  const left=arm(scene,-1), right=arm(scene,1)
  return time=>{
    head.rotation.set(.316+Math.sin(time*2.68)*.029,Math.sin(time*1.16)*.109,Math.sin(time*1.6)*.022,'YXZ')
    for(const key of keys)key.position.y=.724
    left(time,keys)
    right(time,keys)
  }
}
