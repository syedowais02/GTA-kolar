import * as T from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {grade,visualGround} from './antaragange.js'
import {gangammaLandmark,gangammaCenter} from './gangamma-temple.js'
import {gangammaMarketLandmark,barlineMedianLandmark} from './gangamma-market.js'
import {barlineStreetLandmark} from './barline-street.js'
import {buildRoadSurface} from './road-surface.js'
import {init,nearby,gap} from './roads.js'
import {jamiaLandmark,jamiaCenter} from './jamia-barline.js'
import {bilalLandmark,bilalTarget} from './bilal.js'
import {bilalDrainLandmark} from './bilal-drain.js'
import {bilalApartmentLandmark,bilalApartmentCenter} from './bilal-route-apartments.js'
import {amarapeteTempleLandmark,amarapeteTempleCenter} from './amarapete-temple.js'

// Optional exterior-only study of the exact same source-anchored meshes
// used in the game. Surrounding streets/other roofs are deliberately
// hidden only in this inspect mode so the user can examine both domes.
export async function landmarkStudy(kind){
 const apartment=kind==='bilal-apartment',gangamma=kind==='gangamma',jamia=kind==='jamia',street=kind==='gangamma-street',isTemple=kind==='kalikamba'||gangamma,barline=jamia||street,bilalStudy=!apartment&&!isTemple&&!barline
 const canvas=document.querySelector('#view'),ui=document.querySelector('#study')
 document.querySelector('main').hidden=true;ui.hidden=false
 ui.replaceChildren()
 const link=document.createElement('a');link.href='./';link.textContent='Play game';ui.append(link)
 const headline=document.createElement('strong')
 headline.textContent=apartment?'White mixed-use building opposite Bilal · approximate':street?'Gangamma Temple & Jamia Barline Masjid':jamia?'Jamia Barline Masjid':gangamma?'Shree Gangamma Temple':isTemple?'Kalikamba · Kalamma Gudi':'Bilal Masjid & adjacent dargah'
 ui.append(headline,document.createElement('br'))
 const sub=document.createElement('small');sub.textContent='Source-anchored exterior model · Kolar';ui.append(sub)
 const tip=document.createElement('span');tip.textContent=street||bilalStudy?'Drag to orbit · scroll or pinch to zoom · approximate architecture · local road and surroundings':'Drag to orbit · scroll or pinch to zoom · approximate architecture · surroundings hidden in study';ui.append(tip)
 const layout=apartment?{}:await fetch(gangamma||barline?'./landmarks/gangamma-temple.json':isTemple?'./landmarks/amarapete-temple.json':'./landmarks/bilal-layout.json').then(r=>{if(!r.ok)throw Error('Could not load landmark');return r.json()})
 const renderer=new T.WebGLRenderer({canvas,antialias:true})
 renderer.setPixelRatio(Math.min(1.6,window.devicePixelRatio||1))
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(36,1,.1,400)
 scene.background=new T.Color(0xb8d6e2)
 const rear=layout.jamia?.rearSections?.flatMap(s=>s.ring||[])||[]
 const barlineCenter=rear.length?[(Math.min(jamiaCenter[0],...rear.map(p=>p[0]))+Math.max(jamiaCenter[0],...rear.map(p=>p[0])))/2,(Math.min(jamiaCenter[1],...rear.map(p=>p[1]))+Math.max(jamiaCenter[1],...rear.map(p=>p[1])))/2]:jamiaCenter
 const [x,z]=apartment?bilalApartmentCenter:street?[(gangammaCenter[0]+barlineCenter[0])/2,(gangammaCenter[1]+barlineCenter[1])/2]:jamia?barlineCenter:gangamma?gangammaCenter:isTemple?amarapeteTempleCenter:bilalTarget,base=grade(x,z)
 const origin=new T.Group();scene.add(origin);origin.position.set(-x,-base,-z)
 if(apartment)bilalApartmentLandmark(origin);else if(street){
   gangammaLandmark(origin,layout);gangammaMarketLandmark(origin);jamiaLandmark(origin,layout.jamia);barlineMedianLandmark(origin)
   // The optional paired study also uses the real road meshes; no extra
   // request or geometry work on the main game entry point.
   const [roads]=await fetch('./kolar.json').then(r=>{if(!r.ok)throw Error('Could not load local roads');return r.json()})
   init(roads);barlineStreetLandmark(origin,layout)
   const context=nearby([x,z],2).filter(s=>gap([x,z],s)<100)
   const surfaces=buildRoadSurface(context.filter(s=>gap([x,z],s)<51),context)
   for(const [kind,geometry] of Object.entries(surfaces))if(geometry.attributes.position.count){const mesh=new T.Mesh(geometry,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));mesh.name=kind;mesh.receiveShadow=true;origin.add(mesh)}
 }else if(jamia)jamiaLandmark(origin,layout.jamia);else if(gangamma)gangammaLandmark(origin,layout);else if(isTemple)amarapeteTempleLandmark(origin,layout);else {
  bilalLandmark(origin,layout)
  // The Bilal orbit study must show the same bridge, channel, forecourt and
  // mapped street alignment, not imply the mosque sits in an empty plot.
  const [roads]=await fetch('./kolar.json').then(r=>{if(!r.ok)throw Error('Could not load Bilal roads');return r.json()})
  init(roads)
  bilalDrainLandmark(origin,{start:646,end:730,bridge:false});bilalDrainLandmark(origin,{start:730,end:790,bridge:true})
  const context=nearby([x,z],2).filter(s=>gap([x,z],s)<92)
  const shown=context.filter(s=>gap([x,z],s)<72&&[s.a,s.b].every(p=>Math.abs(p[0]-x)<82&&Math.abs(p[1]-z)<82))
  for(const [kind,geometry] of Object.entries(buildRoadSurface(shown,context)))if(geometry.attributes.position.count){const mesh=new T.Mesh(geometry,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));mesh.name=kind;mesh.receiveShadow=true;origin.add(mesh)}
 }
 const side=isTemple?65:bilalStudy?166:135,step=bilalStudy?1.25:2.5
 const floorGeo=new T.PlaneGeometry(side,side,Math.ceil(side/step),Math.ceil(side/step));floorGeo.rotateX(-Math.PI/2).translate(x,0,z)
 const pos=floorGeo.attributes.position
 for(let i=0;i<pos.count;i++)pos.setY(i,(bilalStudy?visualGround:grade)(pos.getX(i),pos.getZ(i))-.04)
 floorGeo.computeVertexNormals()
 const floor=new T.Mesh(floorGeo,new T.MeshLambertMaterial({color:0xc9b49b}));floor.receiveShadow=true;origin.add(floor)
 const sun=new T.DirectionalLight(0xfff2db,2.7);sun.position.set(35,60,25);sun.castShadow=true
 sun.shadow.mapSize.set(1024,1024)
 Object.assign(sun.shadow.camera,{left:-45,right:45,top:45,bottom:-45,near:1,far:135});sun.shadow.camera.updateProjectionMatrix()
 sun.shadow.normalBias=.07;sun.shadow.bias=-.00015
 scene.add(sun,new T.HemisphereLight(0xe7f3ff,0xe8d5b6,1.6))
 const controls=new OrbitControls(camera,canvas)
 controls.target.set(apartment||barline?0:isTemple?0:14,gangamma?5.7:barline||apartment?6.2:isTemple?3.5:6.2,0)
 controls.minDistance=isTemple?8:17;controls.maxDistance=isTemple?57:155
 controls.maxPolarAngle=Math.PI*.48
 controls.enablePan=false;controls.rotateSpeed=.72;controls.zoomSpeed=.85
 function draw(){renderer.render(scene,camera)}
 function resize(){renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;camera.fov=camera.aspect<.78?55:isTemple?36:40;camera.updateProjectionMatrix();draw()}
 camera.position.set(apartment?-42:street?12:jamia?34:gangamma?-13:isTemple?12:78,apartment?19:street?25:jamia?27:gangamma?11:isTemple?10:35,apartment?18:street?-102:jamia?-75:gangamma?-22:isTemple?20:32)
 if(!isTemple&&innerWidth<innerHeight)camera.position.multiplyScalar(1.40)
 controls.update()
 controls.addEventListener('change',draw)
 window.addEventListener('resize',resize);resize()
}
