import {hillCollisions,hillAuxPath} from './hill-scene.js'
import {hillReserved,hillScope,hillPathReplaced} from './hill-plan.js'
import {tmCollisions,tmTraffic,tmIndustrialStyles} from './tamaka-highway.js'
import {tmReserved} from './tamaka-plan.js'
import {bpCollisions,bpTraffic} from './bangarpet-highway.js'
import {bpReserved} from './bangarpet-plan.js'
import {apmcReserved,apmcCollisions,apmcCanopyClear} from './apmc-market.js'
import {nh75Reserved} from './nh75-plan.js'
import {nh75Collisions,nh75Traffic} from './nh75-highway.js'
import {heritageReserved,heritageCollisions,heritageCanopyClear} from './heritage-temples.js'
import {oldStandReserved,oldStandCollisions,oldStandCanopyClear} from './old-bus-stand.js'
import {mekkeReserved,mekkeCollisions,mekkeCanopyClear,mekkeStyles} from './mekke-context.js'
import {rangaReserved,rangaCollisions,rangaCanopyClear} from './rangamandira.js'
import {baldwinReserved,baldwinCollisions,baldwinCanopyClear} from './baldwin-school.js'
import {miniVidhanaReserved,miniVidhanaCollisions,miniVidhanaCanopyClear} from './mini-vidhana.js'
import {immaculateReserved,immaculateCollisions,immaculateCanopyClear} from './immaculate-church.js'
import {bmsReserved,bmsCollisions,bmsCanopyClear} from './bms-school.js'
import {quartersReserved,quartersCollisions,quartersCanopyClear} from './barline-quarters.js'
import {boxTiles} from './box-tiles.js'
import {marketCollisions,theatreReserved,burialGroundReserved} from './market-corridor.js'
import {rightFrontages,roofSigns} from './right-frontage.js'
import {leftFrontages,leftRoadside} from './left-frontage.js'
import {gangammaCollisions,gangammaReserved} from './gangamma-temple.js'
import {gangammaMarketCollisions,gangammaMarketReserved,barlineMedianCollisions} from './gangamma-market.js'
import {jamiaCollisions,jamiaReserved} from './jamia-barline.js'
import {barlineInfillCollisions,barlineInfillReserved} from './barline-street.js'
import {mbRoadsideSurface,mbRoadsideDetails} from './mb-roadside.js'
import {clockStreet,shadeTrees} from './clock-street.js'
import {streetShade} from './street-shade.js'
import {bilalCollisions,bilalMask} from './bilal.js'
import {bilalApartmentCollisions,bilalApartmentReserved} from './bilal-route-apartments.js'
import {amarapeteTempleCollisions,amarapeteTempleReserved} from './amarapete-temple.js'
import {bankSign,bankStreet,underBank} from './bank.js'
import {tankYard,yardCollisions,showroom} from './tankyard.js'
import {grade,slopeGround,terminalEdge,plantedMedian,additionalMedian} from './antaragange.js'
import {missionStreet,detailBatches} from './mission1.js'
import {marketInfillCanopyClear} from './market-street-life.js'
import {fieldCenter,fieldView,schoolGround,campusSign,fieldSurface} from './alameen.js'
import {prayerSites} from './shrine.js'
import {mountains} from './mountains.js'
import {busStandCollisions,busStandFootprint,busStandInteriorRoad} from './busstand.js'
import {tunnelGround,buildGround,buildUnderpass,isUnderpassSegment} from './underpass.js'
import {stadiumCollisions,stadiumCenter} from './stadium.js'
import {parkCollisions} from './kuvempu-park.js'
import {eidgahWalls,eidgahPoint} from './eidgah.js'
import {divider} from './median.js'
import {districts} from './city.js'
import {roadSurface} from './road-surface.js'
import {height as bodyHeight,wheelRadius} from './vehicle.js'
import {prayerLane,clearFrontages} from './passage.js'
import {obstacles,createCollisionIndex,publishScenery} from './clearance.js'
import {circle} from './circle.js'
import {pilot,trim} from './pilot.js'
import {junction} from './junction.js'
import {daylight} from './light.js'
import {cab} from './cab.js'
import {district,skyline,tower,prepare} from './places.js'
import {activity,lights} from "./approach.js"
import {crossing,deck,elevation} from './bridge.js'
import {street,footprints} from './street.js'
import {rickshaw} from './rickshaw.js'
import {water} from './water.js'
import {bilalDrainCollisions} from './bilal-drain.js'
import {drainReserved} from './bilal-drain-plan.js'
import {delta} from './drive.js'
import * as T from 'three'
import {landmarkStreaming} from './landmark-streaming.js'
import {makeGraphicsPolicy} from './graphics.js'
import {surfaceTextures} from './city-art.js'
import {facadeStreaming} from './facade-kit.js'
import {nearby,gap,dist,mix,isVehicleRoad} from './roads.js'
export function world(places,features,buildings,lots,data,pilotBuildings,canopy,[areas,,paths],stadiumLayout,busLayout,mountainData,mission,{roads:trafficRoads=[],mode='auto',onPhase=()=>{},context=null,art=null,rendererFactory=options=>new T.WebGLRenderer(options)}={}){
 const device={memory:globalThis.navigator?.deviceMemory??8,cores:globalThis.navigator?.hardwareConcurrency??8,mobile:matchMedia('(pointer: coarse)').matches||!!globalThis.navigator?.maxTouchPoints}
 const quality=makeGraphicsPolicy(mode,device)
 const textures=surfaceTextures(art||{})
 const renderer=rendererFactory({canvas:document.querySelector('#view'),...(context?{context}:{}),antialias:!device.mobile,powerPreference:'high-performance'})
 renderer.setPixelRatio(1)
 renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();document.dispatchEvent(new Event('kolar-context-lost'))})
 renderer.domElement.addEventListener('webglcontextrestored',()=>document.dispatchEvent(new Event('kolar-context-restored')))
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(62,1,.1,250)
 let glance=0,drag=null
 const view=renderer.domElement
 view.addEventListener('pointerdown',e=>{
  view.setPointerCapture(e.pointerId)
  drag={x:e.clientX,id:e.pointerId,from:glance}
 })
 view.addEventListener('pointermove',e=>{
  if(drag?.id===e.pointerId)glance=drag.from+(e.clientX-drag.x)/innerWidth*4.5
 })
 view.onlostpointercapture=()=>{drag=null}
 onPhase('Indexing streets and buildings')
 obstacles(pilotBuildings,buildings,features)
 const lines=prepare(data)
 skyline(scene)
 const drawMountains=mountains(scene,mountainData)
 trafficRoads=trafficRoads.filter(isVehicleRoad)
 const landmarks=landmarkStreaming(scene,stadiumLayout,busLayout,mission,textures,pilotBuildings.concat(buildings.map(([ring,h],i)=>['outer-market:'+i,h,[ring]])),{high:quality.shadows})
 circle(scene)
 clockStreet(scene)
 tankYard(scene)
 bankSign(scene)
 prayerSites(scene)
 campusSign(scene)
 water(scene,features)
 const outerStream=footprints(scene,buildings.filter(([pts])=>pts.every(pt=>Math.hypot(...pt)>500)&&!busStandFootprint(pts)),{streamed:true})
 const routeFacadeIds=new Set(mission.bilalRoute?.sourceIds||[]),tamakaIndustrialIds=new Set((mission.tamaka?.industrial||[]).map(v=>v.id))
 const marketFacing=new Map()
 for(const f of mission.market?.fronts||[]){if(!marketFacing.has(f.building))marketFacing.set(f.building,[]);marketFacing.get(f.building).push(f)}
 const shopIds=new Set([showroom,...mission.fronts.map(f=>f.building),...(mission.antar?.fronts||[]).map(f=>f.building),...(mission.amara?.fronts||[]).map(f=>f.building),...routeFacadeIds,...(mission.market?.fronts||[]).map(f=>f.building)])
 pilot(scene,pilotBuildings,shopIds,{...mission.styles,...mission.antar?.styles,...mission.amara?.styles,...mission.market?.styles,...mekkeStyles(mission.mekke),...tmIndustrialStyles(mission.tamaka)},art)
 const facadeStream=facadeStreaming(scene,pilotBuildings.filter(b=>!routeFacadeIds.has(b[0])&&!tamakaIndustrialIds.has(b[0])),shopIds,{high:quality.shadows,streetFacing:marketFacing})
 scene.add(cam)
 const interior=cab(cam)
 const groundPatch=tunnelGround(scene)
 const terrainStream=slopeGround(scene,groundPatch.material,{streamed:true})
 function resize(){
 cam.aspect=innerWidth/innerHeight;cam.fov=cam.aspect<.85?78:62;cam.updateProjectionMatrix()
 renderer.setSize(...quality.size(innerWidth,innerHeight),false)
 }
 resize();window.addEventListener('resize',resize)
 const mat=new T.MeshLambertMaterial(),auto=new T.Group()
 const tiles=boxTiles(scene,mat);const city=tiles.group;scene.add(auto)
 const obj=new T.Object3D(),color=new T.Color()
 // Stage the next neighbourhood off-screen. Its geometry and contacts
 // become active together, so an unfinished build never blocks the auto.
 let scenery=createCollisionIndex()
 function box(x,y,z,w,h,l,c,a=0,pitch=0,solid=true,roadWidth=0,roll=0){
 if(solid)scenery.box(x,y,z,w,h,l,a)
 obj.position.set(x,y,z);obj.rotation.set(pitch,a,roll,"YXZ");obj.scale.set(w,h,l);obj.updateMatrix()
 tiles.add(x,z,obj.matrix,color.set(c),roadWidth)
 }
 const sy=bodyHeight/2.06
 const {shadow,wheels,lamps,mudguard}=rickshaw(auto,scene)
 const fronts=rightFrontages(leftFrontages(mission.fronts,mission.route),trafficRoads)
 mission={...mission,fronts,billboards:[...(mission.billboards??[]),...roofSigns(fronts)]}
 const roadside=leftRoadside(scene,mission.route,fronts)
 canopy=canopy.concat(roadside.trees,mission.market?.burialGround?.canopy||[],mission.mekke?.contextTrees||[]).filter(marketInfillCanopyClear(mission.market)).filter(quartersCanopyClear(mission.policeQuarters)).filter(bmsCanopyClear(mission.bms)).filter(immaculateCanopyClear(mission.immaculateChurch)).filter(oldStandCanopyClear(mission.oldStand)).filter(mekkeCanopyClear(mission.mekke)).filter(rangaCanopyClear(mission.rangamandira)).filter(baldwinCanopyClear(mission.baldwin)).filter(miniVidhanaCanopyClear(mission.miniVidhana)).filter(heritageCanopyClear(mission.heritage)).filter(q=>apmcCanopyClear(mission.apmc)(q)||mission.nh75?.trees?.includes(q)).concat(mission.apmc?.trees||[])
 const baseStreetMask=missionStreet(scene,{...mission,tileScale:quality.shadows?1:.5},{streamed:true,art})
 const antarMask=mission.antar?missionStreet(scene,mission.antar,{streamed:true,art}):()=>false
 const amaraMask=mission.amara?missionStreet(scene,mission.amara,{streamed:true,art}):()=>false
 const marketMask=mission.market?missionStreet(scene,{...mission.market,fronts:[]},{streamed:true,art}):()=>false
 const populate=street(scene,lots,box,lines,canopy.filter(q=>clearFrontages(q)&&!drainReserved(q[0],q[1])&&(!mission.market||!theatreReserved(q[0],q[1]))&&(!mission.bilalApartment||!bilalApartmentReserved(q[0],q[1]))),districts(scene,areas),(x,z)=>baseStreetMask(x,z)||antarMask(x,z)||amaraMask(x,z)||bilalMask(x,z)||marketMask(x,z)||burialGroundReserved(x,z,mission.market?.burialGround)||!!mission.market&&theatreReserved(x,z)||drainReserved(x,z)||!!mission.bilalApartment&&bilalApartmentReserved(x,z)||amarapeteTempleReserved(x,z)||gangammaReserved(x,z)||quartersReserved(x,z,mission.policeQuarters)||bmsReserved(x,z,mission.bms)||immaculateReserved(x,z,mission.immaculateChurch)||oldStandReserved(x,z,mission.oldStand)||mekkeReserved(x,z,mission.mekke)||rangaReserved(x,z,mission.rangamandira)||baldwinReserved(x,z,mission.baldwin)||miniVidhanaReserved(x,z,mission.miniVidhana)||heritageReserved(x,z,mission.heritage)||apmcReserved(x,z,mission.apmc)||nh75Reserved(x,z)||bpReserved(x,z,mission.bangarpet)||tmReserved(x,z,mission.tamaka)||hillReserved(x,z)||(x>-2150&&x<-990&&z>545&&z<1120&&mission.nh75?.context.some(([,,[ring]])=>{const xs=ring.map(p=>p[0]),zs=ring.map(p=>p[1]);return x>=Math.min(...xs)-4&&x<=Math.max(...xs)+4&&z>=Math.min(...zs)-4&&z<=Math.max(...zs)+4}))||!!mission.gangamma?.market&&gangammaMarketReserved(x,z)||!!mission.gangamma?.jamia&&(jamiaReserved(x,z)||barlineInfillReserved(x,z)),{high:quality.shadows})
 const light=daylight(scene,renderer,city,mat,groundPatch.material,fieldSurface(scene),textures)
 mbRoadsideSurface(scene,mission.mbRoadside,textures)
 const drawRoads=roadSurface(scene,textures,()=>new Worker(new URL('./road-worker.js',import.meta.url),{type:'module'}),streetShade(pilotBuildings,canopy.concat(shadeTrees)))
 const animate=activity(scene,trafficRoads),highwayTraffic=nh75Traffic(scene),bangarpetTraffic=bpTraffic(scene),tamakaTraffic=tmTraffic(scene)
 let centre=null,pending=null
 document.getElementById('lots').onchange=()=>{centre=null;pending=null}
 function* build(p,immediate){
 // A fixed travel radius avoids consecutive rebuilds across grid corners.
 centre=p=p.slice()
 for(const stream of [landmarks,outerStream,terrainStream,facadeStream,baseStreetMask.stream,antarMask.stream,amaraMask.stream,marketMask.stream]){
  if(stream)yield* stream.batches(p)
 }
 tiles.begin()
 scenery.clear()
 const patch={}
 buildGround(p,box,patch)
 const roads=nearby(p,3).filter(s=>gap(p,s)<198)

 // Source power points mix poles and towers without height or structure
 // tags. Preserve them in data, but don't turn them into unsupported giant
 // electrical props in the driving scene.
 // Paths are visual context only. They never enter auto routing.
 for(const [kind,pts] of paths)for(let i=1;i<pts.length;i++){
  const a=pts[i-1],b=pts[i],length=dist(a,b)
  if(!length||gap(p,{a,b,length})>175)continue
  if(hillPathReplaced(a,b))continue
  if(hillScope(mix(a,b,.5))){hillAuxPath(a,b,box,kind);continue}
  const [x,z]=mix(a,b,.5)
  box(x,grade(x,z)-.004,z,kind==='track'?2.4:1.15,.005,length+.25,kind==='steps'?0x9a8978:0xb78057,Math.atan2(b[0]-a[0],b[1]-a[1]),0,false,kind==='steps'?0:-1)
 }
 yield
 district(p,box,lines)
 yield
 junction(p,box)
 yardCollisions(p,scenery)
 schoolGround(p,box)
 eidgahWalls(p,box,scenery.box)
 yield
 stadiumCollisions(p,stadiumLayout,scenery)
 parkCollisions(p,scenery)
 if(mission.bilal){bilalCollisions(p,mission.bilal,scenery);bilalDrainCollisions(p,scenery)}
 if(mission.bilalApartment)bilalApartmentCollisions(p,scenery)
 if(mission.temple)amarapeteTempleCollisions(p,scenery)
 if(mission.gangamma){
  gangammaCollisions(p,scenery,mission.gangamma)
  if(mission.gangamma.market)gangammaMarketCollisions(p,scenery)
  if(mission.gangamma.jamia){jamiaCollisions(p,scenery,mission.gangamma.jamia);barlineMedianCollisions(p,scenery);barlineInfillCollisions(p,scenery)}
 }
 if(mission.market)marketCollisions(p,mission.market,scenery)
 quartersCollisions(p,scenery,mission.policeQuarters)
 bmsCollisions(p,scenery,mission.bms)
 immaculateCollisions(p,scenery,mission.immaculateChurch)
 oldStandCollisions(p,scenery,mission.oldStand)
 mekkeCollisions(p,scenery,mission.mekke)
 rangaCollisions(p,scenery,mission.rangamandira)
 baldwinCollisions(p,scenery,mission.baldwin)
 miniVidhanaCollisions(p,scenery,mission.miniVidhana)
 heritageCollisions(p,scenery,mission.heritage)
 apmcCollisions(p,scenery,mission.apmc)
 nh75Collisions(p,scenery);bpCollisions(p,scenery);tmCollisions(p,scenery);hillCollisions(p,scenery,mission.hill)
 busStandCollisions(p,scenery)
 buildUnderpass(p,box)
 yield
 divider(p,box)
 yield* detailBatches(p,box,{...mission,pavedAprons:true,realArt:!!art?.shops})
 mbRoadsideDetails(p,box,mission.mbRoadside,quality.shadows)
 if(mission.antar)yield* detailBatches(p,box,{...mission.antar,realArt:!!art?.shops})
 if(mission.amara)yield* detailBatches(p,box,{...mission.amara,realArt:!!art?.shops})
 bankStreet(p,box)
 yield
 terminalEdge(p,busLayout.boundary,box)
 plantedMedian(p,box)
 yield
 additionalMedian(p,box)
 if(dist(p,[-220,96])<420)lights(box)
 const surfaces=[]
 let processed=0
 for(const s of roads){
 if(++processed%64===0)yield
 if(isUnderpassSegment(s)||busStandInteriorRoad(s,busLayout))continue
 if(crossing.has(s.id)){deck(s,box);continue}
 const {a,b,angle:r,length:l}=s,[x,z]=mix(a,b,.5)
 // Preserve the gently rolling packed dirt access between the trucks.
 if(s.id==='133641655'&&a[0]>=143&&b[0]>=151){
  for(let j=0,n=Math.ceil(l/2.5);j<n;j++){
   const u=mix(a,b,j/n),v=mix(a,b,(j+1)/n),q=mix(u,v,.5)
   box(q[0],grade(...q)+.004,q[1],7.4,.033,l/n+.08,0xc6a273,r,-Math.atan2(grade(...v)-grade(...u),l/n),false,-1)
  }
  continue
 }
 surfaces.push(s)
 }
 yield
 drawRoads(surfaces,roads,immediate)
 yield* trim(p,box)
 yield* populate.prepare(p)
 yield
 populate.publish()
 if(Math.hypot(...p)<165)tower(box)
 scenery=publishScenery(scenery)
 groundPatch.visible=patch.visible
 tiles.publish()
 }
 let cameraYaw,previous,sway=0
 let introTime=matchMedia('(prefers-reduced-motion: reduce)').matches?0:2.4
 const revealFrom=new T.Vector3(),revealLook=new T.Quaternion(),normalPosition=new T.Vector3(),normalLook=new T.Quaternion()

 const draw=(driver,dt)=>{
 const {p,r,speed,steer,km,height}=driver
 const scenic=driver.site?.scenic,focus=scenic?.position||p
 if(quality.sample(dt*1000))resize()
 const immediate=previous!==driver
 if(immediate||(!pending&&(!centre||dist(centre,focus)>=48)))pending=build(focus,immediate)
 let rebuilt=false
 if(pending){
  const deadline=performance.now()+1.5
  do{
   if(pending.next().done){pending=null;rebuilt=true;break}
  }while(immediate||performance.now()<deadline)
 }
 if(previous!==driver)cameraYaw=r
 previous=driver
 cameraYaw+=delta(r,cameraYaw)*(1-Math.exp(-dt*6))
 shadow.position.set(p[0]+.15,height+.076,p[1]+.22);shadow.rotation.order='YXZ';shadow.rotation.y=r
 for(const light of lamps)light.material.emissive.set(driver.braking||speed===0?0xe22408:0x220000)
 const moving=Math.min(1,Math.abs(speed)/5)
 auto.position.set(p[0],height+.012*moving*Math.sin(km*2),p[1])
 const pitch=Math.atan((elevation([p[0]-Math.sin(r),p[1]-Math.cos(r)],height)-elevation([p[0]+Math.sin(r),p[1]+Math.cos(r)],height))/2)
 auto.rotation.set(pitch,r,-steer*moving*.055,'YXZ')
 wheels.forEach(w=>w.rotation.x=-km/wheelRadius)
 wheels[1].rotation.y=mudguard.rotation.y=steer*.53
 const entering=driver.goal===prayerLane?Math.max(0,1-driver.km/9):0
 const underWeight=p[0]>0?Math.max(0,Math.min(1,(15-dist(p,underBank))/6)):Math.max(0,Math.min(1,-height/2.2))
 const arm=((cam.aspect<.85?6.4:5.15+moving*.52)+entering*1.5)*(1-underWeight)+4.3*underWeight
 const looking=driver.site?.heading!=null
 const viewing=looking&&['Dargah Mohalla · dargah','Dargah Mohalla · masjid'].includes(driver.site.name)
 const tankLook=looking&&driver.site.name==='MB Road · double tanks'
 const fieldLook=looking&&driver.site.name===fieldView
 const cameraHeight=fieldLook?16:2.48-.36*underWeight
 cam.position.set(p[0]+Math.sin(cameraYaw)*arm,height+cameraHeight,p[1]+Math.cos(cameraYaw)*arm)
 cam.lookAt(p[0]-Math.sin(r)*3,height+(cam.aspect<.85?.6:1.52)+entering*1.72+(viewing?3.38:0),p[1]-Math.cos(r)*3)
 if(tankLook)cam.lookAt(159,6+grade(159,-249),-249)
 if(looking&&driver.site.name==='MB Road · bank')cam.lookAt(219,4.25+grade(219,-365),-365)
 if(fieldLook)cam.lookAt(fieldCenter[0],-14,fieldCenter[1])
 const seated=interior(speed,steer)
 auto.visible=shadow.visible=!seated&&!scenic
 sway+=(steer*moving-sway)*(1-Math.exp(-dt*5))
 if(seated){
  const yaw=r+sway*.05
  cam.position.set(p[0]-.58*Math.sin(r),height+1.55*sy+moving*.016*Math.sin(km*1.73),p[1]-.58*Math.cos(r))
  cam.rotation.set(pitch-.055,yaw,-sway*.035,'YXZ')
 }else cam.rotateZ(-sway*.022)
 if(!drag)glance*=Math.exp(-dt*5)
 if(Math.abs(glance)>.001){
  if(seated)cam.rotateY(glance)
  else{
   const yaw=cameraYaw+glance
   cam.position.set(p[0]+Math.sin(yaw)*arm,height+cameraHeight,p[1]+Math.cos(yaw)*arm)
   cam.lookAt(p[0],height+1.42,p[1])
  }
 }
 // A brief original, optional camera reveal of Kolar's Clock Tower.
 // It runs on the ordinary scene, never downloads a trailer or delays
 // interaction, and can be skipped on any input.
 if(introTime>0){
  introTime=Math.max(0,introTime-dt)
  const t=1-introTime/2.4,k=t*t*(3-2*t)
  normalPosition.copy(cam.position);normalLook.copy(cam.quaternion)
  revealFrom.set(-56,22,38);cam.position.copy(revealFrom);cam.lookAt(0,7,0);revealLook.copy(cam.quaternion)
  cam.position.lerp(normalPosition,k);cam.quaternion.copy(revealLook).slerp(normalLook,k)
 }
 // The large landmark needs a clear view across the entire oval/field.
 if(scenic){cam.position.set(scenic.position[0],grade(...scenic.position)+scenic.rise,scenic.position[1]);cam.lookAt(scenic.target[0],grade(...scenic.target)+scenic.lookRise,scenic.target[1])}
 const visibility=scenic||fieldLook?1:Math.max(0,1-Math.min(dist(p,stadiumCenter),dist(p,eidgahPoint),Math.max(0,dist(p,fieldCenter)-90))/240)
 scene.fog.density=.0075-.0038*visibility
 light(focus,cam,rebuilt,quality.shadows)
 roadside.update(p)
 animate(p,dt);highwayTraffic(p,dt);bangarpetTraffic(p,dt);tamakaTraffic(p,dt)
 drawMountains(cam)
 renderer.render(scene,cam)
 }
 draw.skipIntro=()=>{introTime=0}
 draw.setQuality=mode=>{quality.change(mode);if(baseStreetMask.setTileScale(quality.shadows?1:.5)){centre=null;pending=null};resize()}
 draw.metrics=()=>({quality:quality.mode,resolution:quality.scale,shadows:quality.shadows,drawCalls:renderer.info.render.calls,triangles:renderer.info.render.triangles,geometries:renderer.info.memory.geometries,textures:renderer.info.memory.textures,boxTiles:tiles.stats(cam),landmarks:landmarks.stats(),facades:facadeStream.stats(),outer:outerStream.stats(),terrain:terrainStream.stats(),streets:[baseStreetMask.stream,antarMask.stream,amaraMask.stream,marketMask.stream].filter(Boolean).map(s=>s.stats())})
 return draw
}
