import {grade} from './antaragange.js'
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {dist,mix,gap} from './roads.js'

// The place records suggest categories and order only. All graphics are original.
const colours=['#8b3324','#225959','#32648c','#944723','#29624f']
export function missionStreet(scene,{fronts,buildings}){
 const atlas=document.createElement('canvas')
 atlas.width=1024;atlas.height=Math.ceil(fronts.length/2)*224
 const g=atlas.getContext('2d'),planes=[]
 for(const [i,{p:[x,z],yaw,width,label}] of fronts.entries()){
  g.save();g.translate(i%2*512,Math.floor(i/2)*224)
  function rect(x,y,w,h,col){g.fillStyle=col;g.fillRect(x,y,w,h)}
  const office=['BANK','LODGE','FINANCE','CLINIC'].includes(label)
  rect(0,0,512,224,'#e3d3ae')
  rect(7,64,498,160,office?'#334f56':'#34292b')
  for(let j=0;j<4;j++){
   const u=12+j*124
   rect(u,66,5,158,'#ebdab8')
   if(office){
    rect(u+6,71,112,140,'#67838a')
    rect(u+6,120,112,9,'#cbdfd8')
    rect(u+6,76,112,22,'#354956')
   }else if(j===i%4){
    for(let y=69;y<224;y+=6)rect(u+6,y,116,5,'#858e89')
   }else{
    for(let y=116;y<180;y+=27){
     for(let k=0;k<8;k++)rect(u+10+k*14,y-11-(k+i)%6,10,16,['#cd692e','#d8b44b','#a4bfa9','#b23c2a'][(j+k+y+i)%4])
     rect(u+6,y,116,4,'#bc9360')
    }
    rect(u+6,181,116,43,'#a56b44')
    rect(u+6,181,116,5,'#fff2ce')
   }
  }
  rect(0,0,512,57,colours[i%5]);rect(6,51,500,2,'#f8be64')
  g.fillStyle='#fff7e5';g.font='bold 38px sans-serif';g.textAlign='center'
  g.fillText(label,256,41,478);g.restore()
  const plane=new T.PlaneGeometry(width-.12,3)
  const uv=plane.attributes.uv
  for(let j=0;j<uv.count;j++)uv.setXY(j,(i%2+uv.getX(j))/2,1-(Math.floor(i/2)+1-uv.getY(j))/Math.ceil(fronts.length/2))
  planes.push(plane.rotateY(yaw).translate(x+.09*Math.sin(yaw),1.53+grade(x,z),z+.09*Math.cos(yaw)))
 }
 const map=new T.CanvasTexture(atlas);map.colorSpace=T.SRGBColorSpace
 scene.add(new T.Mesh(mergeGeometries(planes),new T.MeshBasicMaterial({map})))
 // Suppress procedural lots where the corridor now has model footprints.
 const bounds=buildings.map(([,,[ring]])=>{
  const x=ring.map(p=>p[0]),z=ring.map(p=>p[1])
  return [Math.min(...x)-6,Math.max(...x)+6,Math.min(...z)-6,Math.max(...z)+6]
 })
 const streetEdge={a:[290,-467],b:[331,-515],length:Math.hypot(41,48)}
 return (x,z)=>gap([x,z],streetEdge)<8||Math.hypot(x-268,z+434)<8||
  Math.hypot(x-319.4,z+538.7)<18||bounds.some(([a,b,c,d])=>x>a&&x<b&&z>c&&z<d)
}

export function routeDetails(p,box,{fronts,median}){
 for(const [i,{p:point,yaw:r,width:w,label}] of fronts.entries()){
  if(dist(point,p)>156)continue
  const [x,z]=point,c=Math.cos(r),s=Math.sin(r)
  function part(u,y,v,width,h,d,col,pitch=0){
   box(x+c*u+s*v,y+grade(x,z),z-s*u+c*v,width,h,d,col,r,pitch,false)
  }
  part(0,.085,.49,w,.16,1,0xb69c7f)
  const colour=parseInt(colours[i%5].slice(1),16)
  for(let j=0;j<10;j++){
   const u=w*((j+.5)/10-.5),col=j%2&&i%2?0xf4e1b7:colour
   part(u,2.27,.76,w/10,.08,1.45,col,.17)
   part(u,2.08,1.46,w/10,.18,.055,col)
  }
  if(label==='FLOWERS'||label==='GENERAL STORE'){
   for(let j=-2;j<=2;j++){
    part(j*.58,.54,.91,.56,.7,.58,0x925733)
    part(j*.58,.94,.91,.53,.19,.54,[0xdf7434,0xf6bd3c,0xa73c44][(j+2)%3])
   }
  }
 }
 for(const [i,[a,b]] of median.entries()){
  if(dist(a,p)>195)continue
  const [x,z]=mix(a,b,.5),r=Math.atan2(b[0]-a[0],b[1]-a[1]),l=dist(a,b)
  box(x,.2,z,.52,.39,l+.02,i%2?0xd69f39:0x3e3c39,r)
  box(x,.41,z,.54,.05,l+.03,0xb7aa98,r)
  if(z< -390){
   // Paired round-top hoops on the MB Road divider.
   const s=Math.sin(r),c=Math.cos(r)
   box(x,.77,z,.036,.036,l+.04,0x4b4335,r)
   for(const side of [-1,1]){
    const v=side*l*.25,radius=l*.166
    for(const end of [-1,1]){
     const t=v+end*radius
     box(x+s*t,.755,z+c*t,.043,.69,.043,0x4b4335,r,0,false)
    }
    for(let k=0;k<5;k++){
     const a=(k+.5)*Math.PI/5,t=v-radius*Math.cos(a)
     box(x+s*t,1.1+radius*Math.sin(a),z+c*t,.041,.041,radius*.67,0xb28b45,r,a-Math.PI/2,false)
    }
   }
  }
 }
}
