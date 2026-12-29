import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {grade} from './antaragange.js'

// One texture and one draw per site, released with the streamed landmark.
// Destination examples and fleet numbers are illustrative.
export function fleetSigns(){
 const planes=[],rows=new Map(),shadows=[]
 function shadow(x,z,yaw,w,l){
  const g=new T.PlaneGeometry(w*1.38,l*1.15,3,8)
  g.rotateX(-Math.PI/2).rotateY(yaw).translate(x,0,z)
  const a=g.attributes.position
  for(let i=0;i<a.count;i++)a.setY(i,grade(a.getX(i),a.getZ(i))+.051)
  shadows.push(g)
 }
 function sign(x,z,yaw,u,y,v,w,h,text,bg,ink){
  if(typeof document==='undefined')return
  if(!rows.has(text))rows.set(text,{index:rows.size,bg,ink})
  const c=Math.cos(yaw),s=Math.sin(yaw),a=x+c*u+s*v,b=z-s*u+c*v
  const g=new T.PlaneGeometry(w,h).rotateY(yaw).translate(a,grade(a,b)+y,b)
  const uv=g.attributes.uv,index=rows.get(text).index
  for(let j=0;j<uv.count;j++)uv.setY(j,1-(index+.96-.92*uv.getY(j))/32)
  planes.push(g)
 }
 function finish(parent){
  if(!planes.length)return
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=2048
  const g=canvas.getContext('2d')
  g.textAlign='center';g.font='bold 42px "Noto Sans Kannada",sans-serif'
  for(const [text,{index,bg,ink}] of rows){
   g.fillStyle=bg;g.fillRect(0,index*64,512,64)
   g.fillStyle=ink;g.fillText(text,256,index*64+45,480)
  }
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace
  const mesh=new T.Mesh(mergeGeometries(planes),new T.MeshBasicMaterial({map}))
  mesh.name='Fleet lettering';parent.add(mesh)
  // Soft contact shade shared by all parked vehicles without a shadow pass.
  const data=new Uint8Array(64*64*4)
  for(let i=0;i<4096;i++){
   const u=Math.abs((i%64-31.5)/32),v=Math.abs((Math.floor(i/64)-31.5)/32)
   data[i*4+3]=Math.round(175*Math.max(0,Math.min(1,(1-u)*2.65,(1-v)*4)))
  }
  const mask=new T.DataTexture(data,64,64)
  mask.magFilter=T.LinearFilter;mask.needsUpdate=true
  const shade=new T.Mesh(mergeGeometries(shadows),new T.MeshBasicMaterial({map:mask,transparent:true,depthWrite:false}))
  shade.name='Parked vehicle shade';parent.add(shade)
 }
 return {sign,finish,shadow}
}
