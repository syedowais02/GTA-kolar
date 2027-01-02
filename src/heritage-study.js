import * as T from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {heritageLandmark} from './heritage-temples.js'
import {pilot} from './pilot.js'
import {grade} from './antaragange.js'
import {init,nearby,gap,dist} from './roads.js'
import {buildRoadSurface} from './road-surface.js'
import {loadCityArt} from './city-art.js'

// Orbit the same authored exterior meshes, roof context and road surface
// builders used in the driving game. No separate concept image.
export async function heritageStudy(key){
 const [layout,[roads],art]=await Promise.all([fetch('./landmarks/heritage-temples.json').then(r=>r.json()),fetch('./kolar.json').then(r=>r.json()),loadCityArt()])
 init(roads)
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(38,1,.1,400),root=new T.Group(),site=layout[key]
 const focus=key==='someshwara'?[1269.5,-603.5]:[1331,-696]
 scene.background=new T.Color(0xb8d6e2);scene.add(root)
 root.position.set(-focus[0],-grade(...focus),-focus[1])
 const renderer=new T.WebGLRenderer({canvas:document.querySelector('#view'),antialias:true})
 renderer.setPixelRatio(Math.min(1.4,window.devicePixelRatio||1));renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
 root.add(heritageLandmark(layout,key,{high:true}))
 const other=key==='someshwara'?'kolaramma':'someshwara'
 root.add(heritageLandmark(layout,other,{high:false}))
 pilot(root,layout.context,new Set(),{},art)
 const context=nearby(focus,3).filter(s=>gap(focus,s)<125)
 for(const [name,g] of Object.entries(buildRoadSurface(context.filter(s=>gap(focus,s)<110),context))){
  if(!g.attributes.position.count)continue
  const mesh=new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));mesh.name=name;mesh.receiveShadow=true;root.add(mesh)
 }
 const floorG=new T.PlaneGeometry(280,250,112,100).rotateX(-Math.PI/2).translate(focus[0],0,focus[1]),p=floorG.attributes.position
 for(let i=0;i<p.count;i++)p.setY(i,grade(p.getX(i),p.getZ(i))-.045)
 floorG.computeVertexNormals();const floor=new T.Mesh(floorG,new T.MeshLambertMaterial({color:0xb4a68c}));floor.receiveShadow=true;root.add(floor)
 const sun=new T.DirectionalLight(0xfff1dd,2.9);sun.position.set(50,90,35);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048)
 Object.assign(sun.shadow.camera,{left:-80,right:80,top:80,bottom:-80,near:1,far:180});sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=.055
 scene.add(sun,new T.HemisphereLight(0xe7f3ff,0xb4a594,1.4))
 const ui=document.querySelector('#study');document.querySelector('main').hidden=true;ui.hidden=false;ui.replaceChildren()
 const a=document.createElement('a');a.href='./';a.textContent='Play game';ui.append(a)
 const h=document.createElement('strong');h.textContent=site.name;ui.append(h,document.createElement('br'))
 const tip=document.createElement('span');tip.textContent='Drag or pinch to inspect · photo-informed exterior estimates · source polygons and roads';ui.append(tip)
 const controls=new OrbitControls(camera,renderer.domElement);controls.enablePan=true;controls.minDistance=8;controls.maxDistance=175;controls.maxPolarAngle=Math.PI*.495
 const variant=new URLSearchParams(location.search).get('view')
 if(key==='someshwara'){
  if(variant==='front'){camera.position.set(69,13,19);controls.target.set(34,9,-.8)}
  else if(variant==='rear'){camera.position.set(-59,27,-38);controls.target.set(3,5,0)}
  else if(variant==='side'){camera.position.set(16,34,57);controls.target.set(3,4,0)}
  else {camera.position.set(60,41,44);controls.target.set(0,4,0)}
 }else{
  if(variant==='front'){camera.position.set(46,12,10);controls.target.set(12,3,0)}
  else if(variant==='rear'){camera.position.set(-35,19,-28);controls.target.set(-1,3,0)}
  else if(variant==='side'){camera.position.set(4,24,42);controls.target.set(0,2,0)}
  else {camera.position.set(48,32,30);controls.target.set(0,3,0)}
 }
 controls.update()
 function draw(){renderer.render(scene,camera)}
 function size(){renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;camera.fov=camera.aspect<.8?55:38;camera.updateProjectionMatrix();draw()}
 controls.addEventListener('change',draw);window.addEventListener('resize',size);size()
}
