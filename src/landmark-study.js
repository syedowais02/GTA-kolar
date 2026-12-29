import * as T from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {grade} from './antaragange.js'
import {gangammaLandmark,gangammaCenter} from './gangamma-temple.js'
import {bilalLandmark,bilalTarget} from './bilal.js'
import {amarapeteTempleLandmark,amarapeteTempleCenter} from './amarapete-temple.js'

// Optional exterior-only study of the exact same source-anchored meshes
// used in the game. Surrounding streets/other roofs are deliberately
// hidden only in this inspect mode so the user can examine both domes.
export async function landmarkStudy(kind){
 const gangamma=kind==='gangamma',isTemple=kind==='kalikamba'||gangamma
 const canvas=document.querySelector('#view'),ui=document.querySelector('#study')
 document.querySelector('main').hidden=true;ui.hidden=false
 ui.replaceChildren()
 const link=document.createElement('a');link.href='./';link.textContent='Play game';ui.append(link)
 const headline=document.createElement('strong')
 headline.textContent=gangamma?'Shree Gangamma Temple · probable':isTemple?'Kalikamba · Kalamma Gudi':'Bilal Masjid & adjacent dargah'
 ui.append(headline,document.createElement('br'))
 const sub=document.createElement('small');sub.textContent='Source-anchored exterior model · Kolar';ui.append(sub)
 const tip=document.createElement('span');tip.textContent='Drag to orbit · scroll or pinch to zoom · approximate architecture · surroundings hidden in study';ui.append(tip)
 const layout=await fetch(gangamma?'./landmarks/gangamma-temple.json':isTemple?'./landmarks/amarapete-temple.json':'./landmarks/bilal-layout.json').then(r=>{if(!r.ok)throw Error('Could not load landmark');return r.json()})
 const renderer=new T.WebGLRenderer({canvas,antialias:true})
 renderer.setPixelRatio(Math.min(1.6,window.devicePixelRatio||1))
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(36,1,.1,400)
 scene.background=new T.Color(0xb8d6e2)
 const [x,z]=gangamma?gangammaCenter:isTemple?amarapeteTempleCenter:bilalTarget,base=grade(x,z)
 const origin=new T.Group();scene.add(origin);origin.position.set(-x,-base,-z)
 if(gangamma)gangammaLandmark(origin,layout);else if(isTemple)amarapeteTempleLandmark(origin,layout);else bilalLandmark(origin,layout)
 const side=isTemple?65:135
 const floorGeo=new T.PlaneGeometry(side,side,Math.ceil(side/2.5),Math.ceil(side/2.5));floorGeo.rotateX(-Math.PI/2).translate(x,0,z)
 const pos=floorGeo.attributes.position
 for(let i=0;i<pos.count;i++)pos.setY(i,grade(pos.getX(i),pos.getZ(i))-.04)
 floorGeo.computeVertexNormals()
 const floor=new T.Mesh(floorGeo,new T.MeshLambertMaterial({color:0xc9b49b}));floor.receiveShadow=true;origin.add(floor)
 const sun=new T.DirectionalLight(0xfff2db,2.7);sun.position.set(35,60,25);sun.castShadow=true
 sun.shadow.mapSize.set(1024,1024)
 Object.assign(sun.shadow.camera,{left:-45,right:45,top:45,bottom:-45,near:1,far:135});sun.shadow.camera.updateProjectionMatrix()
 sun.shadow.normalBias=.07;sun.shadow.bias=-.00015
 scene.add(sun,new T.HemisphereLight(0xe7f3ff,0xe8d5b6,1.6))
 const controls=new OrbitControls(camera,canvas)
 controls.target.set(isTemple?0:7,gangamma?5.7:isTemple?3.5:6.2,0)
 controls.minDistance=isTemple?8:17;controls.maxDistance=isTemple?57:155
 controls.maxPolarAngle=Math.PI*.48
 controls.enablePan=false;controls.rotateSpeed=.72;controls.zoomSpeed=.85
 function draw(){renderer.render(scene,camera)}
 function resize(){renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;camera.fov=camera.aspect<.78?55:isTemple?36:40;camera.updateProjectionMatrix();draw()}
 camera.position.set(gangamma?13:isTemple?12:78,gangamma?11:isTemple?10:35,gangamma?-22:isTemple?20:32)
 if(!isTemple&&innerWidth<innerHeight)camera.position.multiplyScalar(1.40)
 controls.update()
 controls.addEventListener('change',draw)
 window.addEventListener('resize',resize);resize()
}
