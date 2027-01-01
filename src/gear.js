import * as T from 'three'
import { box, group, rod, wire, paint, batch, canvasMap, mesh, oval } from './model.js'

const rubber=0x16161e, frame=paint(0x555761,.41,.63), silver=paint(0xcbced1,.33,.65)
const casing=paint(0x292933,.46,.15)

export function piano(scene,scenery) {
  // The base of the case sits on the thighs, rising slightly towards the knees.
  const lap=group(scene,0,.646,.177)
  lap.rotation.x=-.055
  const instrument=group(lap,0,-.621,-.374)
  const p=group(instrument)
  box(p,casing,0,.673,.374,1.408,.104,.342,.022)
  box(p,rubber,0,.698,.232,1.35,.029,.075,.005)
  box(p,casing,0,.723,.47,1.4,.052,.153,.012)
  // Keep per-key transforms for the fingers and mosquito. The renderer needs
  // only one shared geometry and one instance buffer for each key shape.
  const keys=[],banks=[]
  function bank(count,color,y,z,w,h,d,r){
    const key=box(instrument,color,0,y,z,w,h,d,r)
    key.visible=false
    const mesh=new T.InstancedMesh(key.geometry,key.material,count)
    mesh.castShadow=mesh.receiveShadow=true
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    instrument.add(mesh)
    const members=[]
    banks.push({mesh,members})
    return x=>{
      const proxy=members.length?key.clone():key
      proxy.position.x=x
      proxy.userData.rest=y
      proxy.userData.until=-1
      if(members.length)instrument.add(proxy)
      proxy.updateMatrix()
      mesh.setMatrixAt(members.length,proxy.matrix)
      members.push(proxy)
      keys.push(proxy)
    }
  }
  const white=bank(52,0xf5eedf,.724,.316,.0234-.0009,.032,.165,.0018)
  const black=bank(36,0x10111a,.751,.344,.0132,.029,.098,.002)
  const dx=.0234
  for(let i=0;i<52;i++){
    const x=(25.5-i)*dx
    white(x)
    if(i<51 && i%7!==1 && i%7!==4)black(x-dx/2)
  }
  for(const s of [-1,1]){
    box(p,casing,s*.653,.729,.297,.089,.048,.203,.009)
    box(p,0x14161b,s*.511,.749,.466,.281,.004,.111,.006)
    for(let i=0;i<41;i++)box(p,0x373741,s*.511+(i-20)*.0066,.751,.466,.002,.002,.104)
  }
  box(p,0x8d1f24,0,.746,.396,1.225,.008,.005)
  for(const s of [-1,1]) {
    for(let i=0;i<8;i++){
      const x=s*(.109+i*.026)
      for(const z of [.428,.455,.483])box(p,i===3 && z===.455?0xdf5237:0x686976,x,.753,z,.021,.009,.013,.002)
      box(p,0xbcc1cb,x,.75,.499,.01,.001,.0018)
    }
    rod(p,frame,[s*.334,.748,.455],[s*.334,.775,.455],.018)
    rod(p,rubber,[s*.334,.762,.455],[s*.334,.777,.455],.016)
  }
  box(p,rubber,0,.751,.457,.168,.009,.081,.004)
  const screen = canvasMap(256,96,ctx=>{
    ctx.fillStyle='#77c6d6';ctx.fillRect(0,0,256,96)
    ctx.fillStyle='#142e45';ctx.font='bold 30px monospace';ctx.fillText('01 GRAND',12,40)
    ctx.font='20px monospace';ctx.fillText('88    •    STEREO',14,76)
  })
  box(p,new T.MeshBasicMaterial({map:screen}),0,.756,.457,.125,.002,.05).rotation.y=Math.PI
  const logo=canvasMap(512,90,ctx=>{
    ctx.font='italic bold 76px Helvetica';ctx.fillStyle='#d5d5d7'
    ctx.textAlign='center';ctx.fillText('K O M A R',256,74)
  })
  mesh(p,new T.PlaneGeometry(.189,.033),new T.MeshStandardMaterial({map:logo,transparent:true}),-.51,.69,.5455)
  function syncKeys(){
    for(const {mesh,members} of banks){
      const buffer=mesh.instanceMatrix
      let changed=false
      for(let i=0;i<members.length;i++){
        const y=members[i].position.y
        if(members[i].userData.drawnY===y)continue
        members[i].userData.drawnY=y
        buffer.array[i*16+13]=y
        changed=true
      }
      if(changed)buffer.needsUpdate=true
    }
  }
  batch(p)
  const pedal=group(scenery)
  wire(pedal,rubber,[[.51,.7,.345],[.53,.51,.423],[.39,.07,.48],[.277,.009,.453],[.08,.007,.424],[-.05,.006,.325],[-.131,.009,.32]],.004)
  box(pedal,rubber,-.13,.018,.29,.075,.035,.156,.01)
  box(pedal,silver,-.13,.039,.291,.051,.012,.121,.004).rotation.x=-.085
  batch(pedal)
  return {keys,syncKeys}
}

export function camp(scene) {
  const g=group(scene)
  // Unused X-stand a little beyond his shoes.
  const stand=group(g,-.09,0,.93)
  stand.rotation.y=-.12
  for(const s of [-1,1]){
    for(const z of [-.122,.122]){
      rod(stand,rubber,[s*.421,.029,z],[-s*.315,.607,z],.018)
    }
    for(const [x,y] of [[.423,.026],[.313,.608]]){
      rod(stand,rubber,[s*x,y,-.214],[s*x,y,.214],.019)
      for(const z of [-.228,.18])rod(stand,0x090a10,[s*x,y,z],[s*x,y,z+.055],.025)
    }
  }
  rod(stand,rubber,[0,.359,-.158],[0,.359,.158],.04)
  for(const z of [-.158,.158])rod(stand,silver,[0,.359,z-.005],[0,.359,z+.005],.015)
  const chair=group(scene,0,0,-.247)
  const fabric=0x22242b, seam=0x50515a
  for(const s of [-1,1]){
    const x=.267*s
    for(const t of [-1,1]){
      rod(chair,frame,[x,.028,t*.23],[x,.46,-t*.212],.012)
      rod(chair,frame,[x,.028,t*.215],[-x,.45,t*.215],.009)
      box(chair,rubber,x,.027,t*.23,.053,.043,.06,.007)
      box(chair,rubber,x,.45,t*.215,.052,.037,.049,.006)
    }
    rod(chair,silver,[x-.02,.245,0],[x+.02,.245,0],.02)
    rod(chair,frame,[x,.42,-.2],[x,1.157,-.383],.012)
    rod(chair,frame,[x,.452,.212],[x,.669,.215],.011)
    box(chair,fabric,x,.668,-.041,.068,.022,.537,.01)
    box(chair,seam,x*1.115,.668,-.041,.004,.018,.527)
  }
  box(chair,fabric,0,.45,0,.57,.036,.472,.016)
  const back=group(chair,0,.435,-.201)
  back.rotation.x=-.245
  box(back,fabric,0,.394,0,.579,.711,.043,.018)
  box(back,0x18191e,0,.351,.004,.45,.51,.047,.018)
  for(const s of [-1,1])rod(back,seam,[s*.285,.053,0],[s*.285,.74,0],.007)
  box(back,seam,0,.746,0,.564,.011,.044,.004)
  const cooler=group(g,1.14,0,-.78)
  cooler.rotation.y=.58
  box(cooler,0xb42b27,0,.184,0,.505,.363,.357,.032)
  box(cooler,0xe4dcc5,0,.37,0,.527,.084,.375,.029)
  box(cooler,0xa82322,0,.415,0,.495,.037,.343,.018)
  for(const s of [-1,1]){
    box(cooler,0xd6d1bb,s*.264,.375,.079,.026,.029,.267,.01).rotation.x=.48
    rod(cooler,silver,[s*.25,.402,.021],[s*.286,.402,.021],.02)
  }
  box(cooler,0xe9e0ce,0,.315,.199,.55,.032,.028,.011)
  box(cooler,0xf3edda,0,.242,.179,.11,.038,.004,.002)
  const stool=group(g,.778,0,-.399)
  stool.rotation.y=-.35
  for(const s of [-1,1])for(const t of [-1,1])
    rod(stool,frame,[s*.138,.01,t*.132],[-s*.138,.296,t*.132],.009)
  box(stool,0x932f23,0,.296,0,.312,.023,.309,.01)
  for(const [x,z] of [[.693,-.076],[-.58,-.232]]){
    rod(g,0xaf3a26,[x,.006,z],[x,.13,z],.034,.034,20)
    for(const y of [.004,.129])rod(g,silver,[x,y,z],[x,y+.005,z],.033,.033,20)
    oval(g,rubber,x,.134,z+.011,.009,.001,.011)
    rod(g,0xd7ad66,[x,.034,z],[x,.04,z],.0347)
  }
  batch(chair)
  batch(g)
  return chair
}
