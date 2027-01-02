import {hillBase,hillViews} from './hill-plan.js'
import {tmSpec,tmLift,tmBridgeIds} from './tamaka-plan.js'
import {bpSpec,bpLift,bpBridgeIds} from './bangarpet-plan.js'
import {apmcBuildings} from './apmc-market.js'
import {nh75Main,nh75Lift} from './nh75-plan.js'
import {grade} from './antaragange.js'
import {heritageBuildings} from './heritage-temples.js'
import {heritageStudy} from './heritage-study.js'
import {oldStandBuildings} from './old-bus-stand.js'
import {mekkeBuildings,mekkeStyles} from './mekke-context.js'
import {rangaBuildings} from './rangamandira.js'
import {baldwinBuildings} from './baldwin-school.js'
import {miniVidhanaBuildings} from './mini-vidhana.js'
import {immaculateBuildings} from './immaculate-church.js'
import {bmsBuildings} from './bms-school.js'
import {quartersBuildings} from './barline-quarters.js'
import {onStadiumHardscape} from './stadium.js'
import {stadiumContextBuildings} from './stadium-frontage.js'
import {yardBuildings,yardCanopy} from './tankyard.js'
import {fork,signalTurn,lowerRoad,planDescent} from './antaragange.js'
import {preview} from './shrine.js'
import {landmarkStudy} from './landmark-study.js'
import {prayerLane} from './passage.js'
import {rise,elevation} from './bridge.js'
import {crossing,destination} from './bridge.js'
import {Driver,home,station} from './drive.js'
import {setupMap} from './map.js'
import {bilalContextRoofs} from './bilal.js'
import {init,nearby,gap,cell} from './roads.js'
import {world} from './world.js'
import {loadCityArt} from './city-art.js'
const el=id=>document.getElementById(id)
function drivingControls(){
 const keys={},held=new Map()
 const bindings={w:'go',s:'back',a:'left',d:'right',ArrowUp:'go',ArrowDown:'back',ArrowLeft:'left',ArrowRight:'right'}
 const buttons=document.querySelectorAll('[data-key]')
 function sync(){
  for(const b of buttons){
   const key=b.dataset.key
   keys[key]=[...held.values()].includes(key)
   b.classList.toggle('held',keys[key])
  }
 }
 function release(id){if(held.delete(id))sync()}
 function clear(){held.clear();sync()}
 window.addEventListener('keydown',e=>{
  const key=bindings[e.key]
  if(!key||e.repeat)return
  held.set(e.code||e.key,key);sync()
 })
 window.addEventListener('keyup',e=>release(e.code||e.key))
 for(const b of buttons){
  b.oncontextmenu=e=>e.preventDefault()
  b.onpointerdown=e=>{
   if(e.button!==0)return
   e.preventDefault()
   held.set(e.pointerId,b.dataset.key);sync()
   if(b.hasPointerCapture(e.pointerId)===false&&e.buttons)b.setPointerCapture(e.pointerId)
  }
 }
 // Capture can move while a finger is still down. Track the actual
 // release globally, independently for each finger and keyboard key.
 for(const type of ['pointerup','pointercancel'])window.addEventListener(type,e=>release(e.pointerId),true)
 window.addEventListener('blur',clear)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)clear()})
 return keys
}
const bootStart=performance.now(),stages={}
const phase=(text,percent)=>{el('boot-note').textContent=text;el('boot-bar').style.width=percent+'%'}
let mode='auto'
try{const saved=localStorage.getItem('kolar-graphics');if(['auto','pc','phone','low'].includes(saved))mode=saved}catch{}
el('boot-quality').value=el('quality').value=mode
function saveMode(value){mode=value;el('boot-quality').value=el('quality').value=value;try{localStorage.setItem('kolar-graphics',value)}catch{}}
el('boot-quality').onchange=e=>saveMode(e.target.value)
el('boot-retry').onclick=()=>location.reload()
const yieldFrame=()=>new Promise(resolve=>setTimeout(resolve,0))
function failure(message){el('boot').hidden=false;phase(message,0);el('boot-retry').hidden=false;el('task').textContent='Unable to start Kolar'}
async function start(){
 const gl=el('view').getContext('webgl2',{alpha:true,depth:true,stencil:false,antialias:!matchMedia('(pointer: coarse)').matches,powerPreference:'high-performance',preserveDrawingBuffer:false})
 if(!gl){failure('WebGL 2 is unavailable. Enable hardware acceleration in your browser, then reload.');return}
 let loaded=0,failed=false
 const count=26
 phase('Loading the map and terrain…',5)
 async function asset(path,kind='json'){
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),60000)
  try{
   const r=await fetch(path,{signal:controller.signal})
   if(!r.ok)throw Error('HTTP '+r.status)
   return await r[kind]()
  }catch(e){if(path!=='./mountains.json')failed=true;throw Error('Could not load '+path+': '+(e.name==='AbortError'?'timed out':e.message))}
  finally{clearTimeout(timer);loaded++;if(!failed)phase('Loading map data '+loaded+' / '+count,5+loaded/count*45)}
 }

 const artPromise=loadCityArt()
 // Local OFL Kannada font: preload alongside map assets so the first
 // generated storefront atlases contain actual Kannada glyphs even on
 // devices without a system Kannada font. Bounded optional wait.
 const localFont=typeof document.fonts?.load==='function'?Promise.race([document.fonts.load('700 16px KolarKannada','ಕೋಲಾರ').catch(()=>[]),new Promise(resolve=>setTimeout(resolve,2500))]):Promise.resolve()
 const [[roads,places,features,buildings],buffer,data,pilotBuildings,pins,samples,hidden,city,eidgahCanopy,stadiumCanopy,stadiumLayout,busLayout,mountainData,mission,stadiumContext,stadiumContextCanopy,parkCanopy,detailRoofs,detailFronts,detailCanopy,antarDetail,amarapeteDetail,bilalLayout,templeLayout,mbRoadside,gangammaLayout,marketLayout,quartersLayout,bmsLayout,churchLayout,miniVidhanaLayout,baldwinLayout,rangaLayout,mekkeLayout,oldStandLayout,heritageLayout,nh75Layout,apmcLayout,bangarpetLayout,tamakaLayout,hillLayout]=await Promise.all([
 asset('./kolar.json'), asset('./lots.bin','arrayBuffer'),asset('./places.json'),
 asset('./pilot/buildings.json'),asset('./pilot/pins.json'),
 asset('./pilot/canopy.json'),asset('./pilot/conflicts.json'),asset('./city.json'),asset('./landmarks/eidgah-canopy.json'),asset('./landmarks/stadium-canopy.json'),asset('./landmarks/stadium-layout.json'),asset('./landmarks/ksrtc-layout.json'),asset('./mountains.json').catch(()=>null),asset('./mission1/street.json'),asset('./landmarks/stadium-context.json'),asset('./landmarks/stadium-context-canopy.json'),asset('./landmarks/kuvempu-canopy.json'),asset('./mission1/street-detail-roofs.json'),asset('./mission1/street-detail-fronts.json'),asset('./mission1/street-detail-canopy.json'),asset('./landmarks/antaragange-context.json'),asset('./landmarks/amarapete-context.json'),asset('./landmarks/bilal-layout.json'),asset('./landmarks/amarapete-temple.json'),asset('./mission1/mb-roadside.json'),asset('./landmarks/gangamma-temple.json'),asset('./landmarks/market-corridor.json'),asset('./landmarks/police-quarters.json'),asset('./landmarks/bms-school.json'),asset('./landmarks/immaculate-church.json'),asset('./landmarks/mini-vidhana.json'),asset('./landmarks/baldwin-school.json'),asset('./landmarks/rangamandira.json'),asset('./landmarks/mekke-context.json'),asset('./landmarks/old-bus-stand.json'),asset('./landmarks/heritage-temples.json'),asset('./landmarks/nh75-context.json'),asset('./landmarks/apmc-market.json'),asset('./landmarks/bangarpet-highway.json'),asset('./landmarks/tamaka-highway.json'),asset('./landmarks/antaragange-hill.json')
 ])
 const [art]=await Promise.all([artPromise,localFont])
 stages.assetsMs=Math.round(performance.now()-bootStart)
 phase('Indexing map data and street geometry…',57);await yieldFrame()
 // SHOP-024 has a dedicated model at the split-level entrance.
 mission.fronts=detailFronts.fronts.filter(f=>f.ref!=='SHOP-024')
 mission.styles=detailFronts.styles;mission.billboards=detailFronts.billboards.concat(mbRoadside.boards);mission.mbRoadside=mbRoadside
 mission.route=detailFronts.route;mission.corridorWidth=detailFronts.corridorWidth
 mission.buildings=mission.buildings.concat(detailRoofs.buildings)
 mission.antar={...antarDetail,median:[],billboards:[],tileScale:.5}
 const customRear=new Set(gangammaLayout.jamia?.rearSections?.map(r=>r.id)||[])
 const quartersIds=new Set(quartersLayout.sourceIds||[])
 mission.policeQuarters=quartersLayout;mission.bms=bmsLayout;mission.immaculateChurch=churchLayout;mission.oldStand=oldStandLayout;mission.mekke=mekkeLayout;mission.mekke.styles=mekkeStyles(mekkeLayout);mission.rangamandira=rangaLayout;mission.baldwin=baldwinLayout;mission.miniVidhana=miniVidhanaLayout;mission.heritage=heritageLayout;mission.nh75=nh75Layout;mission.apmc=apmcLayout;mission.bangarpet=bangarpetLayout;mission.tamaka=tamakaLayout;mission.hill=hillLayout
 const bmsIds=new Set(bmsLayout.sourceIds),churchIds=new Set(churchLayout.sourceIds),oldStandIds=new Set(oldStandLayout.sourceIds),mekkeIds=new Set(mekkeLayout.sourceIds),rangaIds=new Set(rangaLayout.sourceIds),baldwinIds=new Set(baldwinLayout.sourceIds),miniVidhanaIds=new Set(miniVidhanaLayout.sourceIds)
 mission.bilalRoute=amarapeteDetail.bilalRoute||null
 mission.bilalApartment=amarapeteDetail.bilalApartment||null
 const apartmentReplacements=new Set(mission.bilalApartment?.replaceIds||[])
 const customRouteFronts=new Set(mission.bilalRoute?.sourceIds||[])
 const isGenericRoof=b=>!customRear.has(b[0])&&!apartmentReplacements.has(b[0])&&!quartersIds.has(b[0])&&!bmsIds.has(b[0])&&!churchIds.has(b[0])&&!oldStandIds.has(b[0])&&!mekkeIds.has(b[0])&&!rangaIds.has(b[0])&&!baldwinIds.has(b[0])&&!miniVidhanaIds.has(b[0])
 const amaraBuildings=amarapeteDetail.buildings.filter(isGenericRoof)
 const routeReview=mission.bilalRoute?.reviewBuildings||[]
 const routeStyles={...amarapeteDetail.styles,...gangammaLayout.contextStyles}
 for(const id of customRouteFronts)routeStyles[id]={...routeStyles[id],style:4,commercial:true}
 mission.amara={...amarapeteDetail,buildings:amaraBuildings.concat((gangammaLayout.context||[]).filter(isGenericRoof),routeReview),fronts:amarapeteDetail.fronts.filter(f=>!customRear.has(f.building)&&!apartmentReplacements.has(f.building)&&!customRouteFronts.has(f.building)).concat(gangammaLayout.contextFronts||[]),styles:routeStyles,median:[],billboards:[],tileScale:.5,pavedAprons:true}
 mission.bilal=bilalLayout;mission.temple=templeLayout;mission.gangamma=gangammaLayout;mission.market=marketLayout
 const marketRoofIds=new Set(marketLayout.fronts.map(f=>f.building))
 mission.amara.fronts=mission.amara.fronts.filter(f=>!marketRoofIds.has(f.building))
 mission.market={...marketLayout,styles:marketLayout.styles,pavedAprons:true}

 const replaced=new Set([...antarDetail.replaceOuter,...amarapeteDetail.replaceOuter,...bilalLayout.replaceOuter,...gangammaLayout.replaceOuter,...marketLayout.replaceOuter,...quartersLayout.replaceOuter,...bmsLayout.replaceOuter,...churchLayout.replaceOuter,...oldStandLayout.replaceOuter,...mekkeLayout.replaceOuter,...rangaLayout.replaceOuter,...baldwinLayout.replaceOuter,...miniVidhanaLayout.replaceOuter,...heritageLayout.replaceOuter,...nh75Layout.replaceOuter,...apmcLayout.replaceOuter,...bangarpetLayout.replaceOuter,...tamakaLayout.replaceOuter,...hillLayout.replaceOuter,...(mission.bilalRoute?.replaceOuter||[]),...(mission.bilalApartment?.replaceOuter||[])])
 const outerBuildings=buildings.filter((_,i)=>!replaced.has(i))
 const bilalBuildings=bilalContextRoofs(bilalLayout).filter(isGenericRoof).map(([id,h,r])=>[id,bilalLayout.renderOverrides?.[id]?.height_m??h,r]).concat((bilalLayout.visuallyCorroborated||[]).filter(b=>!apartmentReplacements.has(b.id)).map(b=>[b.id,b.render_height_m,[b.ring]]))
 const streetBuildings=yardBuildings(pilotBuildings.concat(mission.buildings,stadiumContextBuildings(stadiumContext),antarDetail.buildings,amaraBuildings,bilalBuildings,(gangammaLayout.context||[]).filter(isGenericRoof),routeReview,marketLayout.buildings,bmsLayout.context,baldwinLayout.context,mekkeBuildings(mekkeLayout),heritageLayout.context,nh75Layout.context,apmcLayout.context,bangarpetLayout.context,tamakaLayout.context,hillLayout.context,oldStandLayout.context.filter(b=>!mekkeIds.has(b[0])&&!quartersIds.has(b[0])&&!baldwinIds.has(b[0])&&!rangaIds.has(b[0])&&!miniVidhanaIds.has(b[0]))))
 init(roads)
 const conflicts=new Set(hidden),canopy=samples.filter((sample,i)=>!conflicts.has(i)&&yardCanopy(sample)).concat(eidgahCanopy,stadiumCanopy.filter(p=>!onStadiumHardscape(p)),stadiumContextCanopy.filter(p=>!onStadiumHardscape(p,.5)),parkCanopy,detailCanopy,antarDetail.canopy,amarapeteDetail.canopy,bilalLayout.canopy)
 phase('Preparing your starting neighbourhood…',70);await yieldFrame()
 const begin=performance.now()
 canopy.push(...nh75Layout.trees,...bangarpetLayout.trees,...tamakaLayout.trees)
 const draw=world(places,features,outerBuildings,new Int16Array(buffer),data,streetBuildings,canopy,city,stadiumLayout,busLayout,mountainData,mission,{roads,mode,context:gl,art,onPhase:message=>phase(message,75)}),ctx=el('map').getContext('2d')
 stages.worldMs=Math.round(performance.now()-begin)
 el('quality').onchange=e=>{saveMode(e.target.value);draw.setQuality(mode)}
 el('boot-quality').onchange=e=>{saveMode(e.target.value);draw.setQuality(mode)}
 let contextLost=false
 document.addEventListener('kolar-context-lost',()=>{contextLost=true;failure('Graphics context lost. Try Low or Phone mode, then reload.')})
 document.addEventListener('kolar-context-restored',()=>{contextLost=false;el('boot').hidden=true;el('boot-retry').hidden=true;last=performance.now();requestAnimationFrame(frame)})
 phase('Finishing the first street…',92);await yieldFrame()
 const perf=new URLSearchParams(location.search).has('perf')
 if(perf)el('perf').hidden=false
 // Local diagnostics only; not sent to a server.
 window.kolarPerformance=()=>({...stages,...draw.metrics()})

 const keys=drivingControls()
 const skipIntro=()=>draw.skipIntro()
 // Any gameplay input skips the camera reveal. No forced waits.
 document.addEventListener('pointerdown',skipIntro,{once:true})
 document.addEventListener('keydown',skipIntro,{once:true})

 let d,outbound,waiting,money=0
 try{money=Number(localStorage.chacha)||0}catch{}
 function panel(title,line,button){
 el('panel').hidden=false;el('chapter').textContent=title
 el('line').textContent=line;el('action').textContent=button
 el('cash').textContent='₹'+money
 }
 function reset(){
 d=new Driver();outbound=true;waiting=true;el('mode').hidden=false
 el('task').textContent='Clock Tower · Kolar'
 panel('01  /  EK CHAI, EK SAWAARI','“Chacha, bus stand chaloge?”','Pick up  ·  ₹60')
 }
 reset()
 el('roam').onclick=()=>{
  d.assist=false;d.path=[];d.goal=null;waiting=false
  el('mode').hidden=true
  el('panel').hidden=true
 }
 el('bridge').onclick=()=>{
  d=new Driver()
  d.p=[-8.2,3.6];d.height=0;d.r=Math.atan2(32,-18)
  d.plan(destination)
  el('panel').hidden=true
  waiting=false
 }
 el('reset').onclick=reset
 const landmarkMapBuildings=Object.values(bilalLayout.landmarks).map(b=>[b.id,b.height_m,[b.ring]]).concat([[templeLayout.buildingId,templeLayout.heightEstimateM,[templeLayout.ring]],[gangammaLayout.buildingId,gangammaLayout.heightEstimateM,[gangammaLayout.ring]]])
 for(const b of Object.values(bilalLayout.contextFeatures||{}))if(b?.ring)landmarkMapBuildings.push([b.id,b.render_height_m??b.height_m,[b.ring]])
 for(const j of [gangammaLayout.jamia,gangammaLayout.market,...(gangammaLayout.jamia?.rearSections||[]),...(gangammaLayout.marketInfill||[]),mission.bilalApartment])if(j?.ring)landmarkMapBuildings.push([j.buildingId||j.id,j.heightEstimateM,[j.ring]])
 landmarkMapBuildings.push(nh75Layout.fuelRoof)
 landmarkMapBuildings.push(...quartersBuildings(quartersLayout),...bmsBuildings(bmsLayout),...immaculateBuildings(churchLayout),...oldStandBuildings(oldStandLayout),...rangaBuildings(rangaLayout),...baldwinBuildings(baldwinLayout),...miniVidhanaBuildings(miniVidhanaLayout),...heritageBuildings(heritageLayout),...apmcBuildings(apmcLayout))
 landmarkMapBuildings.push([marketLayout.theatre.id,marketLayout.theatre.sourceHeight,[marketLayout.theatre.ring]])
 setupMap(roads,features,streetBuildings.concat(landmarkMapBuildings),pins,canopy,city,data,outerBuildings,()=>d,([name,p,target])=>{
  d=new Driver();d.p=p;d.r=Math.atan2(p[0]-target[0],p[1]-target[1])
  if(hillViews[name]){d.p=hillBase;d.height=grade(...hillBase);d.r=Math.atan2(hillBase[0]+2312.3,hillBase[1]+1021.7);d.site={name,p:hillBase,scenic:hillViews[name]};el('roam').click();return}
  if(p===fork||p===signalTurn){
   d.height=elevation(p);planDescent(d);waiting=false
   el('mode').hidden=false;el('panel').hidden=true
   return
  }
  if(name==='Green gumbaz'){
   d.height=0;d.plan(prayerLane);waiting=false
   el('mode').hidden=false;el('panel').hidden=true
   return
  }
  const road=d.roads().sort((a,b)=>gap(p,a)-gap(p,b))[0]
  const forward=road.angle+Math.PI
  const bp=bpSpec(road),tm=tmSpec(road)
  d.height=tm?grade(...p)+tmLift(tm,p):bp?grade(...p)+bpLift(bp,p):nh75Main(road)?grade(...p)+nh75Lift(p[0]):crossing.has(road.id)?rise(p):elevation(p,0)
  d.site={name,p,heading:forward+(Math.cos(forward-d.r)<0&&!road.oneway?Math.PI:0)}
  el('roam').click()
 },bilalLayout,marketLayout)
 el('mode').onclick=()=>{
  d.assist=!d.assist
  if(d.assist&&!waiting)d.plan(d.goal)
 }
 function navigate(){d.plan(outbound?station:home)}
 el('action').onclick=()=>{
 navigate();waiting=false;el('panel').hidden=true
 }
 function arrive(){
 if(d.goal===destination||d.goal===prayerLane||d.goal===lowerRoad){
  if(d.goal===prayerLane)d.site={name:'Dargah Mohalla',p:d.p}
  d.speed=0;d.goal=null;d.assist=false;d.path=[];el('mode').hidden=true
  return
 }
 waiting=true;d.speed=0;money+=60
 try{localStorage.chacha=money}catch{}
 el('task').textContent=outbound?'KSRTC Bus Station':'Clock Tower'
 outbound=!outbound
 panel('RIDE COMPLETE   + ₹60','Next passenger is waiting',outbound?'Ride to bus stand':'Ride to Clock Tower')
 }
 function move(dt){
 if(waiting||document.querySelector('dialog').open)return
 if(d.site?.scenic){if(!(keys.go||keys.back||keys.left||keys.right))return;const parked=new Driver();parked.p=d.p;parked.height=d.height;parked.r=d.r;parked.assist=false;d=parked}
 while(dt>1e-7){
 if(d.site?.heading!=null&&(keys.go||keys.back)){
  const error=d.site.heading-d.r
  const angle=Math.atan2(Math.sin(error),Math.cos(error))
  if(Math.abs(angle)>.025){
   d.r+=Math.sign(angle)*Math.min(Math.abs(angle),dt*3.4)
   break
  }
  d.site.heading=null
 }
 const step=Math.min(dt,1/60)
 if(d.step(step,keys)){arrive();break}
 dt-=step
 }
 }
 // Reuse the local street geometry across HUD updates while the auto moves.
 let mapCell,streetPaths
 function map(){
 const {p,r,path}=d
 el('mode').textContent=d.assist?'Assisted':'Manual'
 if(d.site?.scenic)el('task').textContent='Antaragange · View only · Drive to return to auto'
 else if(!waiting&&!d.goal){
  let closest,meters=Infinity
  for(const s of d.roads()){
   const m=gap(p,s)
   if(m<meters){closest=s;meters=m}
  }
  el('task').textContent=closest?(d.site&&Math.hypot(d.site.p[0]-p[0],d.site.p[1]-p[1])<50?d.site.name:closest.name||'Kolar')+' · '+(closest.source==='estimate'||closest.source==='lanes'?'≈':'')+closest.w+' m':'Kolar'
 }else if(!waiting)el('task').textContent=(d.goal===lowerRoad?'Antaragange Road':d.goal===prayerLane?'Dargah Mohalla':d.goal===destination?'SH99 bridge':outbound?'Bus stand':'Clock Tower')+' · '+Math.ceil(d.remaining)+' m'
 ctx.fillStyle='#183c41';ctx.fillRect(0,0,256,256)
 ctx.save();ctx.translate(128,128);ctx.rotate(r)
 function line(points,color,w){
 ctx.beginPath();for(const [x,z] of points)ctx.lineTo((x-p[0])*1.6,(z-p[1])*1.6)
 ctx.strokeStyle=color;ctx.lineWidth=w;ctx.stroke()
 }
 const key=cell(p).join(',')
 if(mapCell!==key){
  mapCell=key
  streetPaths=new Map()
  for(const {a,b,w,id} of nearby(p,2)){
   const bridge=crossing.has(id)||bpBridgeIds.has(id)||tmBridgeIds.has(id),style=bridge?-w:w
   if(!streetPaths.has(style))streetPaths.set(style,new Path2D())
   const segment=streetPaths.get(style)
   segment.moveTo(a[0],a[1]);segment.lineTo(b[0],b[1])
  }
 }
 ctx.save();ctx.scale(1.6,1.6);ctx.translate(-p[0],-p[1])
 for(const [style,segments] of streetPaths){
  ctx.strokeStyle=style<0?'#e4ac77':'#547479'
  ctx.lineWidth=Math.abs(style)*1.4/1.6;ctx.stroke(segments)
 }
 ctx.restore()
 line([p,...path],'#ffca41',7);ctx.restore()
 ctx.fillStyle='white';ctx.beginPath();ctx.moveTo(128,110);ctx.lineTo(141,141);ctx.lineTo(128,136);ctx.lineTo(115,141);ctx.fill()
 }
 let last=performance.now(),updated=-500,first=true
 function frame(now){
 if(contextLost)return
 if(!first&&(document.hidden||document.querySelector('dialog').open)){last=now;requestAnimationFrame(frame);return}
 const dt=Math.min(.1,Math.max(0,(now-last)/1000));move(dt);last=now
 if(now-updated>100){
 map();updated=now
 el('speed').textContent=Math.round(Math.abs(d.speed)*3.6)+' km/h'
 el('label').textContent=waiting?'KA-07 · AUTO CHACHA':!d.goal?'FREE DRIVE · ROAD WIDTH':d.assist?'HOLD GO · AUTO STEER':'MANUAL · STEER'
 }
 draw(d,dt)
 if(first){first=false;stages.firstFrameMs=Math.round(performance.now()-bootStart);phase('Ready',100);el('boot').hidden=true;console.info('Kolar startup',stages)}
 if(perf&&now-updated<18){const m=draw.metrics();el('perf').textContent=`Frame ${Math.round(dt*1000)} ms | ${m.drawCalls} draws | ${m.triangles} tris\n${m.textures} textures | ${m.geometries} geos | ${Math.round(m.resolution*100)}% scale\nStartup ${stages.firstFrameMs} ms | scenic boxes ${m.boxTiles.visibleInstances}/${m.boxTiles.instances} | landmarks ${m.landmarks.resident}/${m.landmarks.total}`}
 requestAnimationFrame(frame)
 }
 frame(last)
}
const study=new URLSearchParams(location.search).get('study')
if(study==='dargah')preview()
else if(['someshwara','kolaramma'].includes(study))heritageStudy(study).catch(e=>{console.error(e);document.querySelector('#study').textContent='Unable to load temple model.'})
else if(['bilal','kalikamba','gangamma','jamia','gangamma-street','bilal-apartment'].includes(study))landmarkStudy(study).catch(e=>{console.error(e);document.querySelector('#study').textContent='Unable to load the landmark model.'})
else start().catch(e=>{console.error(e);failure(e.message||'Check connection and WebGL 2 support')})
