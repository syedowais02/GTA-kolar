import {dargah} from './passage.js'
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

export function shrine(){
 const parts=[],ivory=0xffefd4,teal=0x087d73,mint=0x5ad2be,gold=0xeab650,dark=0x073939
 function add(g,color,x,y,z){
  if(g.index)g=g.toNonIndexed()
  g.deleteAttribute('uv')
  const c=new T.Color(color),rgb=new Float32Array(g.attributes.position.count*3)
  for(let i=0;i<rgb.length;i+=3)c.toArray(rgb,i)
  g.setAttribute('color',new T.BufferAttribute(rgb,3))
  parts.push(g.translate(x,y,z))
 }
 const box=(x,y,z,w,h,d,c)=>add(new T.BoxGeometry(w,h,d),c,x,y,z)
 const post=(x,y,z,r,h,c)=>add(new T.CylinderGeometry(r,r,h,20),c,x,y,z)
 function rod(a,b,r,c){
  const v=b.clone().sub(a),m=a.clone().lerp(b,.5)
  const g=new T.CylinderGeometry(r,r,v.length(),5,1,true)
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v.normalize()))
  add(g,c,m.x,m.y,m.z)
 }
 function dome(x,y,z,r,striped){
  post(x,y-.2*r,z,r*.94,.42*r,ivory)
  for(let i=0;i<3;i++)post(x,y-i*.16*r,z,r*.99,.055*r,i===1?teal:gold)
  const profile=[[.89,0],[.98,.15],[1,.34],[.96,.51],[.88,.67],[.75,.82],[.58,.95],[.38,1.05],[.17,1.14],[0,1.27]]
  for(let j=1;j<profile.length;j++){
   const points=profile.slice(j-1,j+1).map(([a,b])=>new T.Vector2(a*r,b*r))
   add(new T.LatheGeometry(points,36),striped?0x157459:teal,x,y,z)
  }
  if(striped)for(const j of [1,3,5,7]){
   const [a,h]=profile[j],[b,k]=profile[j+1]
   const points=[0,.42].map(t=>new T.Vector2((a+(b-a)*t)*r+.012,(h+(k-h)*t)*r))
   add(new T.LatheGeometry(points,36),ivory,x,y,z)
  }
  if(!striped&&r>1)for(let i=0;i<24;i++){
   const a=i*Math.PI/12
   const path=profile.map(([u,v])=>new T.Vector3(x+r*u*Math.sin(a),y+r*v,z+r*u*Math.cos(a)))
   for(let j=1;j<path.length;j++)rod(path[j-1],path[j],.035,i%3?mint:gold)
  }
  post(x,y+1.46*r,z,.024*r,.55*r,gold)
  for(let i=0;i<3;i++)add(new T.SphereGeometry(r*(.105-i*.026),10,8),gold,x,y+r*(1.28+i*.16),z)
 }
 function arch(x,y,z,w,h,color){
  const sh=new T.Shape(),a=w/2
  sh.moveTo(-a,0);sh.lineTo(-a,h*.65)
  sh.bezierCurveTo(-a,h*.84,-a*.42,h*.87,0,h)
  sh.bezierCurveTo(a*.42,h*.87,a,h*.84,a,h*.65)
  sh.lineTo(a,0);sh.closePath()
  add(new T.ShapeGeometry(sh),color,x,y,z)
 }
 // Exterior references: Khutub_dargah.mp4 at 0–4 s and 10–11 s, plus the
 // full-height daytime photos. Dimensions and the unseen depth are estimates.
 const white=0xf6f2e8,jade=0x196955,sea=0x98d4bf,ink=0x22242d
 const vec=(x,y,z)=>new T.Vector3(x,y,z)
 function lattice(x,y,z,w,h,color,step){
  for(const sign of [-1,1])for(let t=-w+step;t<h;t+=step){
   const a=Math.max(0,-t),b=Math.min(w,h-t)
   if(b-a<.01)continue
   const point=u=>vec(x+sign*(u-w/2),y+t+u,z)
   rod(point(a),point(b),.019,color)
  }
 }
 function finial(x,y,z){
  post(x,y+.27,z,.034,.6,gold)
  add(new T.TorusGeometry(.16,.034,5,16,Math.PI*1.55).rotateZ(2.26),gold,x,y+.64,z)
 }
 function minaret(x,z){
  const drum=(y,r,h,c)=>add(new T.CylinderGeometry(r,r,h,8),c,x,y,z)
  drum(11.7,1.04,12.6,white)
  for(let i=0;i<22;i++)drum(10.25+i*.205,1.06,.205,[jade,ivory,0xcaa358,white][i%4])
  for(let j=0;j<8;j++){
   const r=(j+.5)*Math.PI/4
   for(const y of [9.56,15.12,20.15]){
    const px=x+Math.sin(r)*.975,pz=z+Math.cos(r)*.975
    add(new T.BoxGeometry(.61,1.08,.072).rotateY(r),y>19?dark:jade,px,y,pz)
    add(new T.SphereGeometry(.31,8,6),y>19?dark:jade,px,y+.5,pz)
   }
   post(x+Math.sin(r)*1.09,7.63,z+Math.cos(r)*1.09,.085,2.4,white)
  }
  post(x,17.9,z,.97,3.7,white)
  drum(20.26,1.04,1.6,ivory)
  for(const y of [6.46,8.95,15.97,19.32,21.1]){
   drum(y-.15,1.22,.22,ivory);drum(y,1.43,.13,jade);drum(y+.1,1.45,.11,white)
   if(y<21)for(let j=0;j<12;j++){
    const a=j*Math.PI/6
    post(x+1.31*Math.sin(a),y+.39,z+1.31*Math.cos(a),.047,.5,gold)
   }
  }
  dome(x,21.42,z,1.14,false)
  finial(x,23.31,z)
 }
 // Recessed shrine doors and metal screens. The sign is added separately.
 box(0,2.82,-5.6,12,5.64,8.8,white)
 box(0,4.44,-.57,12,2.44,1.4,sea)
 for(const k of [-1,1]){
  box(k*3.75,1.7,-.62,4.5,3.4,1.22,0x494038)
  box(k*3.75,.47,.09,4.4,.92,.16,jade)
  for(let i=0;i<4;i++)arch(k*(1.98+i*.98),.06,.19,.93,.88,0xd79c46)
  lattice(k*3.65,.95,.12,4.2,2.36,0xc0af80,.31)
  const leaf=new T.BoxGeometry(1.32,3.16,.075)
  add(leaf.rotateY(k*.54),jade,k*1.98,1.66,.44)
  lattice(k*1.98,.16,.83,1.05,3,gold,.32)
  box(k*5.75,1.86,0,.59,3.72,.63,teal)
  for(const y of [.48,1.58,2.68])box(k*5.75,y,0,.61,.47,.65,0xccac57)
  box(k*3.25,4.76,.12,3.65,1,.16,dark)
  lattice(k*3.25,4.26,.22,3.65,1,white,.36)
 }
 box(0,1.74,-1.15,3,3.46,.12,0x143c37)
 box(0,1.68,-1.04,2.23,3.15,.12,0x957547)
 for(let i=0;i<3;i++)box(0,.17-i*.07,.45+i*.32,3.05,.12,.48,ivory)
 box(0,3.79,.32,12.46,.86,.68,ink)
 arch(0,4.13,.38,2.7,1.7,ink)
 for(let j=-9;j<=9;j++)add(new T.OctahedronGeometry(.18),gold,j*.62,5.74,0)
 for(const x of [-5.62,5.62]){
  post(x,6.52,0,.28,4.84,white)
  for(const y of [5.6,7.6,8.76])post(x,y,0,.39,.18,jade)
  dome(x,9,0,.43,false);finial(x,9.66,0)
 }
 // A narrow striped dome on the left and a larger ribbed dome behind the link wall.
 dome(-2.54,6.5,-2.8,2.4,true)
 finial(-2.54,10.56,-2.8)
 minaret(1.35,-4.7)
 box(14,3,-6.65,16,6,10.7,0xc1e2d7)
 dome(8.92,6.98,-5.8,3.05,false)
 minaret(15.64,-4.6)
 for(const x of [8.9,18.44,20.77]){
  arch(x,.05,-1.23,2.7,5.43,white)
  arch(x,.05,-1.19,2.35,5.15,jade)
  arch(x,.05,-1.14,2.09,4.89,dark)
  if(x>17)box(x,1.59,-1.05,2.07,3.14,.16,0x673f30)
 }
 for(let j=0;j<16;j++){
  const x=6.5+j
  box(x,6.27,-1.22,.94,.7,.23,teal)
  arch(x,5.96,-1.08,.83,.85,ivory)
  post(x,6.86,-1.24,.046,.38,gold)
 }
 box(9,1.83,-.45,6,3.66,1,0x8acba9)
 box(9,.4,.08,6,.8,.08,0x945056)
 for(const x of [7.7,10.3]){
  box(x,2.5,.1,1.03,.71,.12,ink)
  lattice(x,2.16,.18,1,.68,0xd0bb8e,.22)
 }
 // Projecting mosque entrance with patterned gold double doors.
 box(14.65,3,-.67,5.3,6.05,1.82,ivory)
 arch(14.65,.02,.26,4.82,5.44,gold)
 arch(14.65,.02,.29,4.3,5.2,white)
 arch(14.65,.02,.32,3.95,5.04,0x16483e)
 for(const k of [-1,1]){
  const x=14.65+k*.92
  box(x,1.68,.37,1.79,3.35,.09,0xc48534)
  for(let j=0;j<3;j++){
   box(x,.58+j*1.06,.43,1.5,.89,.055,gold)
   add(new T.OctahedronGeometry(.24),0x98662d,x,.58+j*1.06,.46)
  }
 }
 for(const x of [12.26,17.04])box(x,2.8,.34,.45,5.6,.42,white)
 box(14.65,5.79,.43,5.68,.61,.52,ink)
 for(const x of [-4.15,4.15]){
  box(x,.47,2.65,4.6,.052,.06,0x575452)
  for(let j=-6;j<=6;j++)post(x+j*.37,.47,2.65,.024,.94,0x575452)
  box(x,.94,2.65,4.6,.052,.06,0x575452)
 }
 for(let i=0;i<28;i++)for(let j=0;j<6;j++)
  box(i-5.5,-.1,j+.5,.99,.12,.99,[0xc4b5a0,0xb6ab9f,0xcabdaa][(i+2*j)%3])
 for(let j=0;j<3;j++){
  const z=1.8+j*.17
  rod(vec(-6,8+j*.25,z),vec(7,7+j*.25,z),.016,ink)
  rod(vec(7,7+j*.25,z),vec(22,8.5+j*.25,z),.016,ink)
 }
 const model=new T.Mesh(mergeGeometries(parts),new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}))
 return model
}

function frontage(){
 const model=shrine()
 for(const [name,x,y,z,width,height] of [['KHUTUB GHOWRI',0,3.79,.68,11.9,.82],['MASJID',14.65,5.79,.71,5.5,.57]]){
  const canvas=document.createElement('canvas')
  canvas.width=1024;canvas.height=96
  const ctx=canvas.getContext('2d')
  ctx.fillStyle='#20242b';ctx.fillRect(0,0,1024,96)
  ctx.fillStyle='#f6ddac';ctx.font='bold 60px serif';ctx.textAlign='center'
  ctx.fillText(name,512,69,910)
  for(const h of [4,90])ctx.fillRect(5,h,1014,2)
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace
  const sign=new T.Mesh(new T.PlaneGeometry(width,height),new T.MeshBasicMaterial({map:tex}))
  sign.position.set(x,y,z);model.add(sign)
 }
 return model
}

export function prayerSites(scene){
 const model=frontage()
 model.rotation.y=dargah.angle
 model.position.set(dargah.front[0],.026,dargah.front[1])
 scene.add(model)
}

export function preview(){
 const canvas=document.querySelector('#view')
 document.querySelector('main').hidden=true
 document.querySelector('#study').hidden=false
 const renderer=new T.WebGLRenderer({canvas,antialias:true})
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(36,1,.1,120)
 scene.background=new T.Color(0xb8d8dc)
 const sun=new T.DirectionalLight(0xffecd3,2.15)
 sun.position.set(-6,8,5)
 scene.add(frontage(),sun,new T.HemisphereLight(0xfff9eb,0xd5d7eb,1.84))
 let angle=.12,drag
 function draw(){
  renderer.setSize(innerWidth,innerHeight,false)
  camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()
  const d=Math.max(45,54/camera.aspect)
  camera.position.set(8+Math.sin(angle)*d,7,Math.cos(angle)*d)
  camera.lookAt(8,11,0);renderer.render(scene,camera)
 }
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=e.clientX}
 canvas.onpointermove=e=>{
  if(drag==null)return
  angle=T.MathUtils.clamp(angle+(drag-e.clientX)*1.6/innerWidth,-.68,.68)
  drag=e.clientX;draw()
 }
 canvas.onlostpointercapture=()=>{drag=null}
 window.addEventListener('resize',draw)
 draw()
}
