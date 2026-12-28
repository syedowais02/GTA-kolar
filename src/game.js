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
import {init,nearby,gap} from './roads.js'
import {world} from './world.js'
const el=id=>document.getElementById(id)
async function start(){
 const [[roads,places,features,buildings],buffer,data,pilotBuildings,pins,samples,hidden,city,eidgahCanopy,stadiumCanopy,stadiumLayout,busLayout,mountainData,mission,stadiumContext,stadiumContextCanopy,parkCanopy,detailRoofs,detailFronts,detailCanopy,antarDetail,amarapeteDetail,bilalLayout,templeLayout]=await Promise.all([
 fetch('./kolar.json').then(r=>r.json()), fetch('./lots.bin').then(r=>r.arrayBuffer()),fetch("./places.json").then(r=>r.json()),
 fetch('./pilot/buildings.json').then(r=>r.json()),fetch('./pilot/pins.json').then(r=>r.json()),
 fetch('./pilot/canopy.json').then(r=>r.json()),fetch('./pilot/conflicts.json').then(r=>r.json()),fetch('./city.json').then(r=>r.json()),fetch('./landmarks/eidgah-canopy.json').then(r=>r.json()),fetch('./landmarks/stadium-canopy.json').then(r=>r.json()),fetch('./landmarks/stadium-layout.json').then(r=>r.json()),fetch('./landmarks/ksrtc-layout.json').then(r=>r.json()),fetch('./mountains.json').then(r=>r.ok?r.json():null).catch(()=>null),fetch("./mission1/street.json").then(r=>r.json()),fetch("./landmarks/stadium-context.json").then(r=>r.json()),fetch("./landmarks/stadium-context-canopy.json").then(r=>r.json()),fetch("./landmarks/kuvempu-canopy.json").then(r=>r.json()),fetch("./mission1/street-detail-roofs.json").then(r=>r.json()),fetch("./mission1/street-detail-fronts.json").then(r=>r.json()),fetch("./mission1/street-detail-canopy.json").then(r=>r.json()),fetch("./landmarks/antaragange-context.json").then(r=>r.json()),fetch("./landmarks/amarapete-context.json").then(r=>r.json()),fetch("./landmarks/bilal-layout.json").then(r=>r.json()),fetch("./landmarks/amarapete-temple.json").then(r=>r.json())
 ])
 // SHOP-024 has a dedicated model at the split-level entrance.
 mission.fronts=detailFronts.fronts.filter(f=>f.ref!=='SHOP-024')
 mission.styles=detailFronts.styles;mission.billboards=detailFronts.billboards
 mission.route=detailFronts.route;mission.corridorWidth=detailFronts.corridorWidth
 mission.buildings=mission.buildings.concat(detailRoofs.buildings)
 mission.antar={...antarDetail,median:[],billboards:[],tileScale:.5}
 mission.amara={...amarapeteDetail,median:[],billboards:[],tileScale:.5,pavedAprons:true}
 mission.bilal=bilalLayout;mission.temple=templeLayout
 const replaced=new Set([...antarDetail.replaceOuter,...amarapeteDetail.replaceOuter,...bilalLayout.replaceOuter])
 const outerBuildings=buildings.filter((_,i)=>!replaced.has(i))
 const bilalBuildings=bilalLayout.buildings.map(([id,h,r])=>[id,bilalLayout.renderOverrides?.[id]?.height_m??h,r]).concat((bilalLayout.visuallyCorroborated||[]).map(b=>[b.id,b.render_height_m,[b.ring]]))
 const streetBuildings=yardBuildings(pilotBuildings.concat(mission.buildings,stadiumContextBuildings(stadiumContext),antarDetail.buildings,amarapeteDetail.buildings,bilalBuildings))
 init(roads)
 const conflicts=new Set(hidden),canopy=samples.filter((sample,i)=>!conflicts.has(i)&&yardCanopy(sample)).concat(eidgahCanopy,stadiumCanopy.filter(p=>!onStadiumHardscape(p)),stadiumContextCanopy.filter(p=>!onStadiumHardscape(p,.5)),parkCanopy,detailCanopy,antarDetail.canopy,amarapeteDetail.canopy,bilalLayout.canopy)
 const draw=world(places,features,outerBuildings,new Int16Array(buffer),data,streetBuildings,canopy,city,stadiumLayout,busLayout,mountainData,mission),ctx=el('map').getContext('2d')
 const keys={}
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
 const landmarkMapBuildings=Object.values(bilalLayout.landmarks).map(b=>[b.id,b.height_m,[b.ring]]).concat([[templeLayout.buildingId,templeLayout.heightEstimateM,[templeLayout.ring]]])
 setupMap(roads,features,streetBuildings.concat(landmarkMapBuildings),pins,canopy,city,data,outerBuildings,()=>d,([name,p,target])=>{
  d=new Driver();d.p=p;d.r=Math.atan2(p[0]-target[0],p[1]-target[1])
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
  d.height=crossing.has(road.id)?rise(p):elevation(p,0)
  d.site={name,p,heading:forward+(Math.cos(forward-d.r)<0&&!road.oneway?Math.PI:0)}
  el('roam').click()
 })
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
  keys.go=false;keys.back=false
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
 const bindings={w:'go',s:'back',a:'left',d:'right',ArrowUp:'go',ArrowDown:'back',ArrowLeft:'left',ArrowRight:'right'}
 window.onkeydown=e=>{if(!e.repeat&&bindings[e.key])keys[bindings[e.key]]=true}
 window.onkeyup=e=>{keys[bindings[e.key]]=false}
 window.onblur=()=>{for(const k in keys)keys[k]=false}
 for(const b of document.querySelectorAll('[data-key]')){
 b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);keys[b.dataset.key]=true;b.classList.add('held')}
 b.onlostpointercapture=()=>{keys[b.dataset.key]=false;b.classList.remove('held')}
 }
 function move(dt){
 if(waiting||document.querySelector('dialog').open)return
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
 function map(){
 const {p,r,path}=d
 el('mode').textContent=d.assist?'Assisted':'Manual'
 if(!waiting&&!d.goal){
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
 for(const {a,b,w,id} of nearby(p,2))line([a,b],crossing.has(id)?'#e4ac77':'#547479',w*1.4)
 line([p,...path],'#ffca41',7);ctx.restore()
 ctx.fillStyle='white';ctx.beginPath();ctx.moveTo(128,110);ctx.lineTo(141,141);ctx.lineTo(128,136);ctx.lineTo(115,141);ctx.fill()
 }
 let last=performance.now(),updated=-500
 function frame(now){
 const dt=Math.min(.1,(now-last)/1000);move(dt);last=now
 if(now-updated>100){
 map();updated=now
 el('speed').textContent=Math.round(Math.abs(d.speed)*3.6)+' km/h'
 el('label').textContent=waiting?'KA-07 · AUTO CHACHA':!d.goal?'FREE DRIVE · ROAD WIDTH':d.assist?'HOLD GO · AUTO STEER':'MANUAL · STEER'
 }
 draw(d,dt);requestAnimationFrame(frame)
 }
 frame(last)
}
const study=new URLSearchParams(location.search).get('study')
if(study==='dargah')preview()
else if(['bilal','kalikamba'].includes(study))landmarkStudy(study).catch(e=>{console.error(e);document.querySelector('#study').textContent='Unable to load the landmark model.'})
else start().catch(e=>{console.error(e);el('task').textContent='Check connection and WebGL 2 support'})
