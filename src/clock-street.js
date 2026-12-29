import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {stop} from './junction.js'

// Illustrative street dressing at the existing shop and shelter edges.
// Positions are in local metres. Nothing here changes the navigable mesh.
export const shadeTrees=[[-25.7,-3.7,8,4.9],[-18,-6.8,7,3.7],[-15,16,8.2,4.2],[-32,21,9,5]]
export function clockStreet(scene){
 let seed=207
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const parts=[],up=new T.Vector3(0,1,0)
 function add(geometry,c){
  const g=geometry.index?geometry.toNonIndexed():geometry
  g.deleteAttribute('uv')
  const rgb=new T.Color(c),attr=new T.BufferAttribute(new Float32Array(g.attributes.position.count*3),3)
  for(let i=0;i<attr.count;i++)attr.setXYZ(i,rgb.r,rgb.g,rgb.b)
  g.setAttribute('color',attr);parts.push(g)
 }
 function rod(a,b,r,c,top=r){
  const start=new T.Vector3(...a),v=new T.Vector3(...b).sub(start)
  const mid=start.addScaledVector(v,.5)
  const shape=new T.CylinderGeometry(top,r,v.length(),6,1,true)
  shape.applyQuaternion(new T.Quaternion().setFromUnitVectors(up,v.normalize()))
  add(shape.translate(mid.x,mid.y,mid.z),c)
 }
 function box(x,y,z,w,h,d,c,r=.49){
  add(new T.BoxGeometry(w,h,d).rotateY(r).translate(x,y,z),c)
 }
 // Painted bilingual destination fascia, facing traffic from the bridge.
 const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=64
 const g=canvas.getContext('2d')
 g.fillStyle='#164052';g.fillRect(0,0,1024,64)
 g.fillStyle='#fff2cb';g.textAlign='center'
 g.font='bold 38px "Noto Sans Kannada",sans-serif';g.fillText('ಗಡಿಯಾರ ಗೋಪುರ',287,44,470)
 g.font='bold 34px sans-serif';g.fillText('CLOCK TOWER',760,45)
 const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace
 const fascia=new T.Mesh(new T.PlaneGeometry(8.58,.52),new T.MeshBasicMaterial({map:texture}))
 fascia.rotation.y=Math.PI+.49
 fascia.position.set(stop[0]-1.43*Math.sin(.49),2.83,stop[1]-1.43*Math.cos(.49))
 scene.add(fascia)
 // Low shuttered bays receding from the end of the existing bakery.
 for(let j=0;j<3;j++){
  const x=-23.96+j*3.64,z=-4.22-j*1.8
  function bay(u,y,v,w,h,d,c){box(x+.9*u+.44*v,y,z-.44*u+.9*v,w,h,d,c,.456)}
  bay(0,1.54,-1.45,4.04,3.08,2.84,[0xb58b64,0xc5ae87,0xd4bda2][j])
  bay(0,1.18,0,3.53,2.36,.09,j===1?0x332721:0x627377)
  for(let k=0;k<15;k++)bay(0,.15+k*.15,.063,3.52,.026,.03,j===1?0x5b4131:0x465052)
  bay(0,2.36,.66,4.08,.08,1.5,[0x915435,0xb68241,0x546863][j])
  bay(0,2.25,1.39,4.08,.17,.04,0x553b33)
  bay(0,2.79,.06,3.82,.52,.08,[0x993827,0x145950,0x535747][j])
  for(const side of [-1,1])bay(side*1.88,1.16,1.25,.052,2.32,.052,0x493f35)
 }
 const poles=[[-39,5.7],[-26,-1.48],[-12,-8.7],[8,-20],[28,-31]]
 for(const [i,[x,z]] of poles.entries()){
  rod([x,0,z],[x,8,z],.14,0x776e62,.095)
  box(x,7.45,z,.112,.114,1.84,0x413a32)
  box(x,3.8,z,.47,.63,.38,0x576363)
  for(let k=0;k<4;k++){
   const y=k===3?6.15:7.68,d=(k-1)*.58
   rod([x,7.45,z+d],[x,7.72,z+d],.06,0x32292a)
   if(!i)continue
   const [u,v]=poles[i-1]
   const point=t=>[u+(x-u)*t,y-(k===3?3.5:2.1)*t*(1-t),v+(z-v)*t+d]
   for(let n=0;n<8;n++)rod(point(n/8),point((n+1)/8),k===3?.033:.017,0x241e22)
  }
 }
 // Irregular leaf clusters, lit twigs and seed pods on spreading branches.
 const leaf=document.createElement('canvas');leaf.width=leaf.height=256
 const l=leaf.getContext('2d')
 for(let i=0;i<1350;i++){
  const a=random()*6.28,r=115*Math.sqrt(random())
  const x=128+r*Math.cos(a),y=128+r*Math.sin(a)
  l.fillStyle=['#233726','#314127','#475732','#6a7538','#82863b','#b19648'][Math.floor(random()*3+(256-y)/92)]
  l.beginPath();l.ellipse(x,y,3+random()*9,2+random()*3,random()*3,0,Math.PI*2);l.fill()
 }
 const leaves=new T.CanvasTexture(leaf);leaves.colorSpace=T.SRGBColorSpace
 const sprays=[]
 for(const [x,z,h,r] of shadeTrees){
  rod([x,0,z],[x+.22,h*.5,z],.29,0x483832,.175)
  for(let j=0;j<12;j++){
   const a=j*2.4,b=h*(.26+random()*.22),d=r*(.45+random()*.52)
   const u=x+Math.sin(a)*d,v=z+Math.cos(a)*d,y=h*(.76+random()*.31)
   const mid=[x+(u-x)*.54,b+(y-b)*.38,z+(v-z)*.54]
   rod([x+.15,b,z],mid,.14,0x493631,.086)
   rod(mid,[u,y,v],.09,0x4b3a2f,.025)
   for(let k=0;k<4;k++){
    const size=r*(.45+random()*.41)
    sprays.push(new T.PlaneGeometry(size*1.35,size).rotateX((random()-.5)*2.3).rotateY(a+k).translate(u+random()-.5,y+random()-.5,v+random()-.5))
   }
  }
 }
 scene.add(new T.Mesh(mergeGeometries(sprays),new T.MeshBasicMaterial({map:leaves,side:T.DoubleSide,alphaTest:.51})))
 scene.add(new T.Mesh(mergeGeometries(parts),new T.MeshLambertMaterial({vertexColors:true})))
}
