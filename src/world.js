import {gangammaCollisions,gangammaReserved} from './gangamma-temple.js'
import {mbRoadsideSurface,mbRoadsideDetails} from './mb-roadside.js'
import {bilalCollisions,bilalMask} from './bilal.js'
import {amarapeteTempleCollisions,amarapeteTempleReserved} from './amarapete-temple.js'
import {bankSign,bankStreet,underBank} from './bank.js'
import {tankYard,yardCollisions,showroom} from './tankyard.js'
import {grade,slopeGround,terminalEdge,plantedMedian,additionalMedian} from './antaragange.js'
import {missionStreet,routeDetails} from './mission1.js'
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
import {width,height as bodyHeight,length as bodyLength,wheelRadius} from './vehicle.js'
import {prayerLane,clearFrontages} from './passage.js'
import {obstacles,scenery} from './clearance.js'
import {circle} from './circle.js'
import {pilot,trim} from './pilot.js'
import {junction} from './junction.js'
import {daylight} from './light.js'
import {cab} from './cab.js'
import {district,skyline,tower,prepare} from './places.js'
import {activity,lights} from "./approach.js"
import {crossing,deck,elevation} from './bridge.js'
import {street,footprints} from './street.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {water} from './water.js'
import {delta} from './drive.js'
import * as T from 'three'
import {landmarkStreaming} from './landmark-streaming.js'
import {makeGraphicsPolicy} from './graphics.js'
import {surfaceTextures} from './city-art.js'
import {facadeStreaming} from './facade-kit.js'
import {cell,nearby,gap,dist,mix} from './roads.js'
export function world(places,features,buildings,lots,data,pilotBuildings,canopy,[areas,,paths],stadiumLayout,busLayout,mountainData,mission,{mode='auto',onPhase=()=>{},context=null,art=null,rendererFactory=options=>new T.WebGLRenderer(options)}={}){
 const device={memory:navigator.deviceMemory??8,cores:navigator.hardwareConcurrency??8,mobile:matchMedia('(pointer: coarse)').matches}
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
 const landmarks=landmarkStreaming(scene,stadiumLayout,busLayout,mission,textures)
 circle(scene)
 tankYard(scene)
 bankSign(scene)
 prayerSites(scene)
 campusSign(scene)
 water(scene,features)
 const outerStream=footprints(scene,buildings.filter(([pts])=>pts.every(pt=>Math.hypot(...pt)>500)&&!busStandFootprint(pts)),{streamed:true})
 const shopIds=new Set([showroom,...mission.fronts.map(f=>f.building),...(mission.antar?.fronts||[]).map(f=>f.building),...(mission.amara?.fronts||[]).map(f=>f.building)])
 pilot(scene,pilotBuildings,shopIds,{...mission.styles,...mission.antar?.styles,...mission.amara?.styles},art)
 const facadeStream=facadeStreaming(scene,pilotBuildings,shopIds,{high:quality.shadows})
 scene.add(cam)
 const interior=cab(cam)
 const groundPatch=tunnelGround(scene)
 const terrainStream=slopeGround(scene,groundPatch.material,{streamed:true})
 function resize(){
 cam.aspect=innerWidth/innerHeight;cam.fov=cam.aspect<.85?78:62;cam.updateProjectionMatrix()
 renderer.setSize(...quality.size(innerWidth,innerHeight),false)
 renderer.shadowMap.enabled=quality.shadows
 renderer.shadowMap.needsUpdate=true
 }
 resize();window.addEventListener('resize',resize)
 const cube=new T.BoxGeometry(),mat=new T.MeshLambertMaterial()
 const city=new T.InstancedMesh(cube,mat,16000),auto=new T.Group()
 // Negative values mark dirt, positive values give asphalt width in metres.
 const surface=new T.InstancedBufferAttribute(new Float32Array(city.instanceMatrix.count),1)
 cube.setAttribute('surfaceWidth',surface)
 city.frustumCulled=false;scene.add(city,auto)
 const obj=new T.Object3D(),color=new T.Color()
 function box(x,y,z,w,h,l,c,a=0,pitch=0,solid=true,roadWidth=0,roll=0){
 if(city.count>=16000)return
 if(solid)scenery.box(x,y,z,w,h,l,a)
 obj.position.set(x,y,z);obj.rotation.set(pitch,a,roll,"YXZ");obj.scale.set(w,h,l);obj.updateMatrix()
 surface.setX(city.count,roadWidth)
 city.setMatrixAt(city.count,obj.matrix);city.setColorAt(city.count++,color.set(c))
 }
 const dark=0x20252b,yellow=0xffb514,green=0x008251
 const sx=width/1.70,sy=bodyHeight/2.06
 function part(x,y,z,w,h,l,c){
 w*=sx;h*=sy;x*=sx;y*=sy
 const m=new T.Mesh(new RoundedBoxGeometry(w,h,l,2,Math.min(.21,w/3,h/3,l/3)),new T.MeshLambertMaterial({color:c}))
 m.position.set(x,y,z);auto.add(m);return m
 }
 part(0,.67,0,1.46,.7,2.36,green)
 part(0,1.54,0,1.5,.99,2.26,yellow)
 part(0,1.49,1.11,1.24,.64,.16,0x17212b)
 part(0,1.49,1.16,1.16,.54,.09,0x46616d)
 part(0,1.54,1.19,.98,.035,.04,0x90b9b9)
 for(const i of [-1,1]){
  part(i*.47,1.39,1.201,.065,.29,.025,0x223544)
  part(i*.42,1.27,1.205,.29,.085,.025,0x293a42)
  part(i*.79,.44,.89,.12,.25,.63,0x142125)
 }
 part(0,1.11,1.132,1.36,.04,.04,0x1b2728)
 part(0,1.94,0,1.6,.24,2.46,0xf6a609)
 part(0,1.865,0,1.63,.056,2.49,0x30271d)
 part(0,.36,1.24,1.56,.12,.16,dark)
 part(0,.6,1.2,.63,.19,.06,yellow)
 const plate=document.createElement('canvas');plate.width=256;plate.height=64
 const pen=plate.getContext('2d');pen.fillStyle='#ffbe18';pen.fillRect(0,0,256,64)
 pen.fillStyle='#161b21';pen.font='bold 46px sans-serif';pen.fillText('KA 07  007',9,50,236)
 const tex=new T.CanvasTexture(plate);tex.colorSpace=T.SRGBColorSpace
 const number=new T.Mesh(new T.PlaneGeometry(.58*sx,.15*sy),new T.MeshBasicMaterial({map:tex}))
 number.position.set(0,.6*sy,1.235);auto.add(number)
 const lamps=[]
 const wheels=[]
 function wheel(x,z){
 const mesh=new T.Mesh(new T.CylinderGeometry(wheelRadius,wheelRadius,.15,16),new T.MeshLambertMaterial({color:dark}))
 mesh.geometry.rotateZ(Math.PI/2)
 mesh.position.set(x*sx,wheelRadius+.014,z);auto.add(mesh);wheels.push(mesh)
 }
 wheel(0,1.32+wheelRadius-bodyLength)
 for(let y=.8;y<1;y+=.06)part(0,y,1.19,.65,.025,.03,dark)
 part(0,1.02,1.2,1.42,.05,.03,0xffc747)
 for(const i of [-1,1]){
 wheel(i*.69,.79)
 lamps.push(part(i*.59,.72,1.17,.16,.3,.16,0xd82314))
 part(i*.59,.91,1.165,.15,.09,.16,0xffaa22)
 part(i*.76,1.39,-.16,.04,.68,1.59,dark)
 part(i*.86,1.42,-1,.16,.24,.1,dark)
 }
 const shadow=new T.Mesh(new T.CircleGeometry(1,24),new T.MeshBasicMaterial({color:0x151019,transparent:true,opacity:.47,depthWrite:false}))
 shadow.scale.set(1.13*sx,1.64,1);shadow.rotation.x=-Math.PI/2;shadow.position.set(.06,.066,.04);scene.add(shadow)
 const baseStreetMask=missionStreet(scene,{...mission,tileScale:quality.shadows?1:.5},{streamed:true,art})
 const antarMask=mission.antar?missionStreet(scene,mission.antar,{streamed:true,art}):()=>false
 const amaraMask=mission.amara?missionStreet(scene,mission.amara,{streamed:true,art}):()=>false
 const populate=street(scene,lots,box,lines,canopy.filter(clearFrontages),districts(scene,areas),(x,z)=>baseStreetMask(x,z)||antarMask(x,z)||amaraMask(x,z)||bilalMask(x,z)||amarapeteTempleReserved(x,z)||gangammaReserved(x,z),{high:quality.shadows})
 const light=daylight(scene,renderer,city,mat,groundPatch.material,fieldSurface(scene),textures)
 renderer.shadowMap.enabled=quality.shadows
 mbRoadsideSurface(scene,mission.mbRoadside,textures)
 const drawRoads=roadSurface(scene,textures)
 const animate=activity(scene)
 let last=''
 document.getElementById('lots').onchange=()=>{last=''}
 function build(p){
 last=cell(p)+''
 p=cell(p).map(v=>v*64+32)
 // Generate only the working set before collision/render. A teleport uses
 // the same path, so it never shows an empty landmark or misses its walls.
 for(const stream of [landmarks,outerStream,terrainStream,facadeStream,baseStreetMask.stream,antarMask.stream,amaraMask.stream])stream?.update(p)
 city.count=0
 scenery.clear()
 buildGround(p,box,groundPatch)
 const roads=nearby(p,3).filter(s=>gap(p,s)<198)

 // Source power points mix poles and towers without height or structure
 // tags. Preserve them in data, but don't turn them into unsupported giant
 // electrical props in the driving scene.
 // Paths are visual context only. They never enter auto routing.
 for(const [kind,pts] of paths)for(let i=1;i<pts.length;i++){
  const a=pts[i-1],b=pts[i],length=dist(a,b)
  if(!length||gap(p,{a,b,length})>175)continue
  const [x,z]=mix(a,b,.5)
  box(x,grade(x,z)-.004,z,kind==='track'?2.4:1.15,.005,length+.25,kind==='steps'?0x9a8978:0xb78057,Math.atan2(b[0]-a[0],b[1]-a[1]),0,false,kind==='steps'?0:-1)
 }
 district(p,box,lines)
 junction(p,box)
 yardCollisions(p,scenery)
 schoolGround(p,box)
 eidgahWalls(p,box,scenery.box)
 stadiumCollisions(p,stadiumLayout,scenery)
 parkCollisions(p,scenery)
 if(mission.bilal)bilalCollisions(p,mission.bilal,scenery)
 if(mission.temple)amarapeteTempleCollisions(p,scenery)
 if(mission.gangamma)gangammaCollisions(p,scenery,mission.gangamma)
 busStandCollisions(p,scenery)
 buildUnderpass(p,box)
 divider(p,box)
 routeDetails(p,box,{...mission,pavedAprons:true,realArt:!!art?.shops})
 mbRoadsideDetails(p,box,mission.mbRoadside,quality.shadows)
 if(mission.antar)routeDetails(p,box,{...mission.antar,realArt:!!art?.shops})
 if(mission.amara)routeDetails(p,box,{...mission.amara,realArt:!!art?.shops})
 bankStreet(p,box)
 terminalEdge(p,busLayout.boundary,box)
 plantedMedian(p,box)
 additionalMedian(p,box)
 if(dist(p,[-220,96])<420)lights(box)
 const surfaces=[]
 for(const s of roads){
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
 drawRoads(surfaces,roads,last)
 trim(p,box)
 populate(p)
 if(Math.hypot(...p)<165)tower(box)
 surface.needsUpdate=true;city.instanceMatrix.needsUpdate=true;city.instanceColor.needsUpdate=true
 }
 let cameraYaw,previous,previousSpeed=0,sway=0
 let introTime=matchMedia('(prefers-reduced-motion: reduce)').matches?0:2.4
 const revealFrom=new T.Vector3(),revealLook=new T.Quaternion(),normalPosition=new T.Vector3(),normalLook=new T.Quaternion()

 const draw=(driver,dt)=>{
 const {p,r,speed,steer,km,height}=driver
 const rebuilt=last!==cell(p)+''
 if(quality.sample(dt*1000))resize()
 if(rebuilt)build(p)
 if(previous!==driver)cameraYaw=r
 previous=driver
 cameraYaw+=delta(r,cameraYaw)*(1-Math.exp(-dt*6))
 shadow.position.set(p[0]+.08,height+.066,p[1]+.04);shadow.rotation.order='YXZ';shadow.rotation.y=r
 for(const light of lamps)light.material.emissive.set(speed<previousSpeed||speed===0?0xe22408:0x220000)
 previousSpeed=speed
 const moving=Math.min(1,Math.abs(speed)/5)
 auto.position.set(p[0],height+.012*moving*Math.sin(km*2),p[1])
 const pitch=Math.atan((elevation([p[0]-Math.sin(r),p[1]-Math.cos(r)],height)-elevation([p[0]+Math.sin(r),p[1]+Math.cos(r)],height))/2)
 auto.rotation.set(pitch,r,-steer*moving*.055,'YXZ')
 wheels.forEach(w=>w.rotation.x=-km/wheelRadius)
 const entering=driver.goal===prayerLane?Math.max(0,1-driver.km/9):0
 const underWeight=p[0]>0?Math.max(0,Math.min(1,(15-dist(p,underBank))/6)):Math.max(0,Math.min(1,-height/2.2))
 const arm=((cam.aspect<.85?6.4:5.9+moving*.7)+entering*1.5)*(1-underWeight)+4.3*underWeight
 const looking=driver.site?.heading!=null
 const viewing=looking&&['Dargah Mohalla · dargah','Dargah Mohalla · masjid'].includes(driver.site.name)
 const tankLook=looking&&driver.site.name==='MB Road · double tanks'
 const fieldLook=looking&&driver.site.name===fieldView
 const cameraHeight=fieldLook?16:3.03-.68*underWeight
 cam.position.set(p[0]+Math.sin(cameraYaw)*arm,height+cameraHeight,p[1]+Math.cos(cameraYaw)*arm)
 cam.lookAt(p[0]-Math.sin(r)*3,height+(cam.aspect<.85?.6:1.66)+entering*1.72+(viewing?3.38:0),p[1]-Math.cos(r)*3)
 if(tankLook)cam.lookAt(159,6+grade(159,-249),-249)
 if(looking&&driver.site.name==='MB Road · bank')cam.lookAt(219,4.25+grade(219,-365),-365)
 if(fieldLook)cam.lookAt(fieldCenter[0],-14,fieldCenter[1])
 const seated=interior(speed,steer)
 auto.visible=shadow.visible=!seated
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
 const visibility=fieldLook?1:Math.max(0,1-Math.min(dist(p,stadiumCenter),dist(p,eidgahPoint),Math.max(0,dist(p,fieldCenter)-90))/240)
 scene.fog.density=.0075-.0038*visibility
 light(p,cam,rebuilt)
 animate(p,dt)
 drawMountains(cam)
 renderer.render(scene,cam)
 }
 draw.skipIntro=()=>{introTime=0}
 draw.setQuality=mode=>{quality.change(mode);if(baseStreetMask.setTileScale(quality.shadows?1:.5))last="";resize()}
 draw.metrics=()=>({quality:quality.mode,resolution:quality.scale,shadows:quality.shadows,drawCalls:renderer.info.render.calls,triangles:renderer.info.render.triangles,geometries:renderer.info.memory.geometries,textures:renderer.info.memory.textures,landmarks:landmarks.stats(),facades:facadeStream.stats(),outer:outerStream.stats(),terrain:terrainStream.stats(),streets:[baseStreetMask.stream,antarMask.stream,amaraMask.stream].filter(Boolean).map(s=>s.stats())})
 return draw
}
