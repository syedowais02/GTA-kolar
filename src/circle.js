import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// Art direction from local references. All placements are approximate, in game metres.
import {gateway,yaw} from './passage.js'
export {gateway}
export const island=[34,-22.95]
export const treeIsland=[17.4,12.4]
export const lamp=[1.6,4.5]
export const mast=[23,-16.85]
export const approach=[58.3,-31.3]
export function circle(scene){
 const parts=[]
 const ivory=0xf9f4dc, brass=0xe9b046, green=0x097753, jade=0x124f38, mint=0x92c794
 const steel=0x68767c
 const vec=(...args)=>new T.Vector3(...args)
 function put(shape,c,x=0,y=0,z=0,rot=0){
  const g=shape.index?shape.toNonIndexed():shape
  g.deleteAttribute('uv')
  g.rotateY(rot);g.translate(x,y,z)
  const tint=new T.Color(c),rgb=new Float32Array(g.attributes.position.count*3)
  for(let i=0;i<rgb.length;i+=3)tint.toArray(rgb,i)
  g.setAttribute('color',new T.BufferAttribute(rgb,3))
  parts.push(g)
 }
 function rod(a,b,r,c,n=6){
  const v=b.clone().sub(a),p=a.clone().lerp(b,.5)
  const geo=new T.CylinderGeometry(r,r,v.length(),n,1,true)
  geo.applyQuaternion(new T.Quaternion().setFromUnitVectors(vec(0,1,0),v.normalize()))
  put(geo,c,p.x,p.y,p.z)
 }
 function post(x,y,z,r,h,c,n=12){put(new T.CylinderGeometry(r,r,h,n),c,x,y,z)}
 function block(x,y,z,w,h,l,c,r=0){put(new T.BoxGeometry(w,h,l),c,x,y,z,r)}
 function join(x,z,r=0){
  const g=mergeGeometries(parts.splice(0))
  const mesh=new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}))
  mesh.position.set(x,0,z);mesh.rotation.y=r;mesh.receiveShadow=mesh.castShadow=true
  scene.add(mesh)
 }
 function finial(x,y,z,s){
  post(x,y+.38*s,z,.055*s,s,brass)
  for(const [h,r] of [[.1,.21],[.39,.14],[.61,.09]])put(new T.SphereGeometry(r*s,10,6),brass,x,y+h*s,z)
 }
 // Four scalloped arches with a narrow raised moulding.
 const outline=[]
 for(let i=0;i<=64;i++){
  const t=i/64,dx=2*t-1
  outline.push([dx*3.35,5.82+2.12*(1-Math.pow(Math.abs(dx),.8))+.225*Math.abs(Math.sin(t*8*Math.PI))])
 }
 const arch=new T.Shape()
 arch.moveTo(-3.35,8.67)
 for(const [x,y] of outline)arch.lineTo(x,y)
 arch.lineTo(3.35,8.67);arch.closePath()
 for(let i=0;i<4;i++){
  const a=i*Math.PI/2
  const at=(x,y,z)=>vec(x,y,z).applyAxisAngle(vec(0,1,0),a)
  const geo=new T.ExtrudeGeometry(arch,{depth:.46,bevelEnabled:false})
  geo.translate(0,0,3.09)
  put(geo,green,0,0,0,a)
  for(let j=1;j<outline.length;j++){
   const [x,y]=outline[j-1],[u,v]=outline[j]
   rod(at(x,y,3.57),at(u,v,3.57),.102,ivory,5)
   rod(at(x,y+.13,3.58),at(u,v+.13,3.58),.037,brass,4)
  }
  for(let j=-8;j<=8;j++){
   const p=at(j*.378,8.98,3.64)
   put(new T.OctahedronGeometry(.178),ivory,p.x,p.y,p.z)
  }
 }
 for(const x of [-3.34,3.34])for(const z of [-3.34,3.34]){
  post(x,4.55,z,.41,9.1,jade)
  post(x,.68,z,.5,1.36,0x29252b)
  for(let i=0;i<8;i++){
   const a=i*Math.PI/4
   post(x+.407*Math.sin(a),3.34,z+.407*Math.cos(a),.026,3.88,brass,5)
  }
  for(const y of [1.36,4.87,5.45,5.75,8.56,9.2])post(x,y,z,.49,.12,ivory)
  for(let j=0;j<12;j++)post(x,6+j*.2,z,.43,.062,mint)
  post(x,9.38,z,.32,.67,green)
  put(new T.SphereGeometry(.323,12,8),green,x,9.78,z)
  finial(x,10.06,z,.88)
 }
 for(const [y,w,h,c] of [[8.61,7.45,.19,ivory],[8.93,7.22,.48,jade],[9.21,7.55,.15,ivory]])block(0,y,0,w,h,w,c)
 post(0,9.42,0,3.25,.33,brass,36)
 put(new T.SphereGeometry(3.18,36,14,0,Math.PI*2,0,Math.PI*.5).scale(1,.82,1),green,0,9.55,0)
 for(let i=0;i<20;i++){
  const a=i*Math.PI/10
  const rib=t=>vec(3.19*Math.cos(t)*Math.cos(a),9.55+2.62*Math.sin(t),3.19*Math.cos(t)*Math.sin(a))
  for(let j=0;j<10;j++)rod(rib(j*Math.PI/20),rib((j+1)*Math.PI/20),.027,brass,4)
 }
 finial(0,12.18,0,1.45)
 // Vendor's umbrella and cart beside the arch.
 block(5,1,4.8,2.3,.19,1.28,0x9a7653)
 post(5,1.89,4.8,.044,2.5,ivory)
 for(let j=0;j<10;j++)put(new T.ConeGeometry(1.65,.62,4,1,true,j*Math.PI/5,Math.PI/5),j%2?ivory:0x269968,5,2.91,4.8)
 for(const k of [-1,1])put(new T.TorusGeometry(.44,.052,5,18),0x222328,5+.52*k,.47,5.42)
 for(let i=0;i<32;i++)put(new T.IcosahedronGeometry(.132),i%3?0xb45165:0x9f3146,4.18+i%8*.23,1.16+.1*Math.sin(i),4.42+Math.floor(i/8)*.23)
 // Open-sided stalls leave the passage through the gateway clear.
 for(const side of [-1,1]){
  const x=side*6.18
  block(x,.57,.73,4.38,1.1,1.16,0x845d41)
  block(x,1.14,.73,4.54,.12,1.32,0xc5ab86)
  for(const k of [-1,1])post(x+2.12*k,1.47,.8,.06,2.94,0x42362c)
  for(let i=0;i<12;i++){
   const u=x-2.09+i*.38
   const fabric=i%2?0xf3d6a3:side===1?0x9b5234:0x386950
   block(u,2.94,.22,.39,.095,3.47,fabric)
   block(u,2.79,1.92,.39,.28,.08,fabric)
   block(u,1.31,.73,.32,.23+i%3*.08,.67,[0xa95639,0x587737,0xd79a40][i%3])
  }
 }
 join(...gateway,yaw)
 // High mast with radial luminaires.
 post(0,9,0,.12,18,steel)
 post(0,.62,0,.38,1.24,0x9b988a)
 put(new T.TorusGeometry(1.35,.065,5,24).rotateX(Math.PI/2),steel,0,17.77,0)
 for(let i=0;i<12;i++){
  const r=i*Math.PI/6,x=Math.sin(r),z=Math.cos(r)
  rod(vec(0,17.8,0),vec(x*1.35,17.8,z*1.35),.034,steel)
  block(x*1.35,17.82,z*1.35,.41,.23,.55,0x46525b,r)
  block(x*1.35,17.69,z*1.35,.36,.066,.47,0xffebaa,r)
 }
 join(...lamp)
 // Triangular communications mast, separate from the circular light.
 function corner(i,h){
  const a=i*2*Math.PI/3,r=.99-h*.022
  return vec(r*Math.sin(a),h,r*Math.cos(a))
 }
 for(let i=0;i<3;i++){
  rod(corner(i,0),corner(i,30),.066,steel)
  for(let h=0;h<30;h+=2){
   rod(corner(i,h),corner(i+1,h),.041,steel)
   rod(corner(i,h),corner(i+1,h+2),.037,steel)
   rod(corner(i+1,h),corner(i,h+2),.035,steel)
  }
 }
 post(0,30.8,0,.047,2.4,0xa25242)
 join(...mast)
 // Small planted refuge between the carriageways.
 for(const [y,w,d,c] of [[.14,1.68,5.8,0xb6a892],[.3,1.53,5.55,0x71883d]]){
  put(new T.CylinderGeometry(1,1,.24,24).scale(w,1,d),c,0,y,0)
 }
 for(let i=0;i<12;i++)put(new T.IcosahedronGeometry(.58,1),i%2?0x689535:0x537535,1.06*Math.sin(i*.524),.68,4.55*Math.cos(i*.524))
 join(...island,-1.09)

 // Planted splitter on the southeast fork, estimated from the January 2023 view.
 const corners=[[-5.6,.1],[.55,-5.5],[5.6,4.3]]
 const soil=new T.Shape(corners.map(([x,z])=>new T.Vector2(x,-z)))
 put(new T.ExtrudeGeometry(soil,{depth:.26,bevelEnabled:false}).rotateX(-Math.PI/2),0x906942)
 let stripe=0
 for(let i=0;i<3;i++){
  const [x,z]=corners[i],[u,v]=corners[(i+1)%3]
  const dx=u-x,dz=v-z,length=Math.hypot(dx,dz),count=Math.round(length/.74)
  for(let j=0;j<count;j++){
   const t=(j+.5)/count
   block(x+t*dx,.2,z+t*dz,length/count+.02,.4,.31,stripe++%2?0x383633:0xe5ad3c,Math.atan2(-dz,dx))
  }
 }
 const fork=vec(.08,2.32,-.14)
 rod(vec(0,.2,0),fork,.31,0x554232,9)
 for(let i=0;i<9;i++){
  const a=i*2.4,r=2.25+1.12*Math.sin(i*1.7)
  const tip=vec(r*Math.cos(a),5.95+.58*Math.cos(i*1.6),r*Math.sin(a))
  const elbow=vec(tip.x*.58,3.6+.4*Math.sin(i),tip.z*.58)
  rod(fork,elbow,.135,0x51402e)
  rod(elbow,tip,.084,0x604b36)
  put(new T.IcosahedronGeometry(1,1).scale(2.1,1.47,1.85),[0x49622e,0x637d39,0x364f2b][i%3],tip.x,tip.y,tip.z,a)
  put(new T.IcosahedronGeometry(1,1).scale(1.55,1.12,1.42),i%2?0x718a42:0x526d35,tip.x*.92,tip.y+.83,tip.z*.92,a)
 }
 join(...treeIsland)
}
