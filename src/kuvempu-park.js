import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {dist,gap,mix,nearby} from './roads.js'
import {grade} from './antaragange.js'

// Actual OSM 485554988, rounded to game metres exactly as public/city.json.
// See docs/kuvempu-park.md for independent visual references and uncertainty.
export const parkBoundary=[[-144.8,-522.6],[30.4,-488.3],[-25.4,-447.3],[-64,-462.4],[-117.5,-420],[-145.7,-432.2],[-145.4,-501.4],[-144.8,-522.6]]
const parkRoadPaths=[
 [[-134.9,-459.8],[-106.5,-456.1],[-85.5,-453.2]],
 [[-101.2,-492.8],[-106.5,-456.1]],
 [[-140.5104,-521.7602],[-140.2,-500.5],[-101.2,-492.8],[7.3500,-471.3636]]
]
export const parkRoadView=[-93,-518.48]
export const parkView=[-91,-480]
// This directory-reported school point is an institutional location, not a
// verified entrance. The nearby source footprints are candidates, not an
// assignment of rooms or interior layouts.
export const schoolPoint=[-324.79,-501.51]
export const schoolRoadView=[-314.6,-558.7]
export const schoolContextIds=new Set([
 'overture:1a51b2d1-e60d-4b86-aaa7-d6d54299eed2',
 'overture:5a25011d-a0e1-40ab-8bef-15961b727c4c',
 'overture:faa1485b-3700-4835-b752-659f7f6bfc8f'
])
export const parkInside=(x,z)=>{
 let hit=false
 for(let i=1;i<parkBoundary.length;i++){
  const [a,b]=parkBoundary[i-1],[c,d]=parkBoundary[i]
  if((b>z)!==(d>z)&&x<a+(c-a)*(z-b)/(d-b))hit=!hit
 }
 return hit
}
const span=(a,b)=>({a,b,length:dist(a,b),angle:Math.atan2(b[0]-a[0],b[1]-a[1])})
const paths=parkRoadPaths.flatMap(points=>points.slice(1).map((b,i)=>span(points[i],b)))
const offset=(p,r,w)=>[p[0]+Math.cos(r)*w,p[1]-Math.sin(r)*w]
const inPark=(p,pad=0)=>parkInside(...p)&&(!pad||parkBoundary.slice(1).every((q,i)=>gap(p,span(parkBoundary[i],q))>=pad))
const pathGap=p=>Math.min(...paths.map(s=>gap(p,s)))
const containsRect=(p,r,w,l)=>[-1,1].every(u=>[-1,1].every(v=>{
 const q=offset([p[0]+Math.sin(r)*v*l/2,p[1]+Math.cos(r)*v*l/2],r,u*w/2)
 return inPark(q)
}))

// Bench types and low clipped hedges are visible in 2023/2025 public visuals;
// their exact count and coordinates are not documented. Only small path-side
// visual details are placed along independently mapped walking paths. Do not
// guess unlocated monuments, gates, fountain or playground geometry.
const furniture=[]
for(const [s,t,side] of [
 [paths[0],.45,1],[paths[1],.42,-1],[paths[2],.77,-1],
 [paths[3],.48,1],[paths[4],.32,1],[paths[5],.42,-1]
]){
 const p=offset(mix(s.a,s.b,t),s.angle,side*2.55)
 // Bench has its long side parallel to path and back farther from path.
 const r=s.angle-side*Math.PI/2
 if(inPark(p,1.6)&&pathGap(p)>1.75&&containsRect(p,r,2.05,.82))furniture.push({p,r})
}
export const parkBenches=furniture

// Low masonry base and dark metal mesh were independently observed in 2023
// street-level park frontage and 2025 published photographs. The alignment
// follows OSM, with a small illustrative inset and a larger fixed setback
// on the west side where mapped residential streets overlap/approach the park
// polygon. It is not a measured fence line. Keep the source pedestrian access
// and all mapped vehicle roads clear, including the overlapping west edge.
export function parkFencePanels(){
 const panels=[]
 for(let i=1;i<parkBoundary.length;i++){
  const s=span(parkBoundary[i-1],parkBoundary[i])
  const setback=i===5||i===6?7.8:i===3?1.7:1.0
  const n=Math.ceil(s.length/2.3),l=s.length/n
  for(let j=0;j<n;j++){
   const a=offset(mix(s.a,s.b,j/n),s.angle,-setback)
   const b=offset(mix(s.a,s.b,(j+1)/n),s.angle,-setback)
   const p=mix(a,b,.5)
   if(!containsRect(p,s.angle,.50,l+.08))continue
   // Check the entire panel, not only its midpoint. The extra margin
   // retains collision clearance for both the road surface and auto body.
   const safe=Array.from({length:9},(_,k)=>mix(a,b,k/8)).every(q=>
    pathGap(q)>1.7&&nearby(q).every(r=>gap(q,r)>r.w/2+1.25))
   if(!safe)continue
   panels.push({p,a,b,r:s.angle,l,edge:i,index:j})
  }
 }
 return panels
}

function wireMesh(){
 const n=32,pixels=new Uint8Array(n*n*4)
 // Original repeating chain-link pattern, transparent between wires.
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const j=4*(y*n+x),a=(x+y)%n,b=(x-y+n)%n
  const wire=Math.min(a,n-a,b,n-b)<=1
  pixels[j]=84;pixels[j+1]=88;pixels[j+2]=81;pixels[j+3]=wire?255:0
 }
 const map=new T.DataTexture(pixels,n,n,T.RGBAFormat)
 map.wrapS=map.wrapT=T.RepeatWrapping;map.magFilter=T.NearestFilter
 map.minFilter=T.NearestMipmapNearestFilter;map.generateMipmaps=true
 map.colorSpace=T.SRGBColorSpace;map.needsUpdate=true
 return new T.MeshLambertMaterial({map,color:0xffffff,side:T.DoubleSide,alphaTest:.5})
}

function groundTexture(){
 // A unique, gently mottled ground texture for the whole park rather than a
 // repeated tile. Original deterministic value noise, not satellite imagery.
 const n=512,pixels=new Uint8Array(n*n*4)
 const hash=(x,y,seed)=>{let v=(Math.imul(x+17,73856093)^Math.imul(y+seed,19349663))>>>0;v^=v>>>16;v=Math.imul(v,0x7feb352d);return ((v^(v>>>15))>>>0)/4294967295}
 const smooth=t=>t*t*(3-2*t),lerp=(a,b,t)=>a+(b-a)*t
 function noise(x,y,scale,seed){
  x/=scale;y/=scale
  const a=Math.floor(x),b=Math.floor(y),u=smooth(x-a),v=smooth(y-b)
  return lerp(lerp(hash(a,b,seed),hash(a+1,b,seed),u),
              lerp(hash(a,b+1,seed),hash(a+1,b+1,seed),u),v)
 }
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const grass=smooth(Math.max(0,Math.min(1,(noise(x,y,56,7)*.72+noise(x,y,17,23)*.28-.24)/.58)))
  const fine=(hash(x,y,45)-.5)*13+(noise(x,y,5,83)-.5)*10
  const j=4*(y*n+x)
  const soil=[143,124,91],leaf=[111,132,77]
  for(let k=0;k<3;k++)pixels[j+k]=Math.round(lerp(soil[k],leaf[k],grass)+fine)
  pixels[j+3]=255
 }
 const map=new T.DataTexture(pixels,n,n,T.RGBAFormat)
 map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter
 map.generateMipmaps=true;map.colorSpace=T.SRGBColorSpace;map.needsUpdate=true
 return map
}
function parkFloor(){
 // Subdivide the mapped polygon's triangles so the new regional grade
 // does not leave a floating floor or hide the park's eastern footpath.
 const shape=new T.ShapeGeometry(new T.Shape(parkBoundary.slice(0,-1).map(([x,z])=>new T.Vector2(x,-z))))
 shape.rotateX(-Math.PI/2)
 const src=shape.index?shape.toNonIndexed():shape,v=src.attributes.position
 const points=[],uv=[]
 const minX=Math.min(...parkBoundary.map(p=>p[0])),maxX=Math.max(...parkBoundary.map(p=>p[0]))
 const minZ=Math.min(...parkBoundary.map(p=>p[1])),maxZ=Math.max(...parkBoundary.map(p=>p[1]))
 function tri(a,b,c){
  const lengths=[dist(a,b),dist(b,c),dist(c,a)]
  const len=Math.max(...lengths)
  if(len>8){
   if(lengths[0]===len){const m=mix(a,b,.5);tri(a,m,c);tri(m,b,c)}
   else if(lengths[1]===len){const m=mix(b,c,.5);tri(b,m,a);tri(m,c,a)}
   else {const m=mix(c,a,.5);tri(c,m,b);tri(m,a,b)}
   return
  }
  for(const [x,z] of [a,b,c]){
   points.push(x,grade(x,z)-.006,z)
   uv.push((x-minX)/(maxX-minX),(z-minZ)/(maxZ-minZ))
  }
 }
 for(let i=0;i<v.count;i+=3)tri(...[0,1,2].map(k=>[v.getX(i+k),v.getZ(i+k)]))
 if(src!==shape)src.dispose();shape.dispose()
 const floor=new T.BufferGeometry()
 floor.setAttribute('position',new T.Float32BufferAttribute(points,3))
 floor.setAttribute('uv',new T.Float32BufferAttribute(uv,2));floor.computeVertexNormals()
 return floor
}

function material(color,texture){
 return new T.MeshLambertMaterial({color,...(texture?{map:texture}:{})})
}
function grain(colors,seed){
 // Original procedural texture, no imagery. Modest colour variation makes
 // the park's mixed grass and earth visible at street height.
 const n=128,bytes=new Uint8Array(n*n*4)
 function hash(x,y){let v=(Math.imul(x+17,73856093)^Math.imul(y+seed,19349663))>>>0;v^=v>>>16;v=Math.imul(v,0x7feb352d);return ((v^(v>>>15))>>>0)/4294967295}
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const m=hash(x,y),f=hash(x>>4,y>>4)*.75+.25*m
  const c=colors[f<.23?0:f<.6?1:2],j=(y*n+x)*4
  for(let k=0;k<3;k++)bytes[j+k]=Math.max(0,Math.min(255,Math.round(c[k]+(m-.5)*12)))
  bytes[j+3]=255
 }
 const g=new T.DataTexture(bytes,n,n,T.RGBAFormat)
 g.wrapS=g.wrapT=T.RepeatWrapping;g.repeat.set(.18,.18)
 g.magFilter=T.LinearFilter;g.minFilter=T.LinearMipmapLinearFilter;g.generateMipmaps=true
 g.colorSpace=T.SRGBColorSpace;g.needsUpdate=true
 return g
}
export function parkLandmark(scene){
 const group=new T.Group();group.name='Kuvempu Park · OSM 485554988'
 const ground=new T.Mesh(parkFloor(),material(0xffffff,groundTexture()));ground.name='Kuvempu Park ground';ground.receiveShadow=true;group.add(ground)
 const pathsMat=material(0xffffff,grain([[163,134,91],[169,146,106],[145,121,83]],31))
 const kerbMat=material(0xb2a48e),hedgeMat=material(0x66883e),hedgeTop=material(0x7f9a4b)
 const stoneMat=material(0xd3d1c2),shadeMat=material(0xb7b8ab)
 const fenceBase=material(0xb3aa98),fenceCap=material(0x9b9586)
 const metal=material(0x3e4640),meshMat=wireMesh()
 const parts=new Map()
 function add(geometry,mat,p,y,r=0){
  geometry.rotateY(r);geometry.translate(p[0],y+grade(...p),p[1])
  if(mat===pathsMat){
   const pos=geometry.attributes.position,uv=geometry.attributes.uv
   for(let i=0;i<pos.count;i++)uv.setXY(i,pos.getX(i),-pos.getZ(i))
  }
  if(!parts.has(mat))parts.set(mat,[])
  parts.get(mat).push(geometry)
 }
 function box(mat,p,y,w,h,l,r){add(new T.BoxGeometry(w,h,l),mat,p,y,r)}
 const strip=(s,p,w,l)=>containsRect(p,s.angle,w,l)
 // Road-facing low stone/plaster base with dark steel posts and wire mesh;
 // no unverified signs, gatehouse or high ornamental arches.
 const posts=new Set()
 for(const panel of parkFencePanels()){
  const {p,a,b,r,l}=panel
  box(fenceBase,p,.26,.35,.52,l+.015,r)
  box(fenceCap,p,.53,.41,.08,l+.025,r)
  for(const y of [.62,1.45])box(metal,p,y,.065,.052,l+.025,r)
  // The fence picture shows a restrained mesh panel, not a solid wall.
  const g=new T.PlaneGeometry(l,.82),uv=g.attributes.uv
  for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*l/.115,uv.getY(i)*.82/.115)
  add(g,meshMat,p,1.03,r-Math.PI/2)
  for(const q of [a,b]){
   const key=q.map(v=>v.toFixed(3)).join(',')
   if(!posts.has(key)){posts.add(key);box(metal,q,1.00,.095,1.02,.095,r)}
  }
 }

 // Mapped paths are clipped at the source park outline. Keep the existing
 // connecting walkway outside the boundary in the main world renderer.
 for(const s of paths){
  const n=Math.ceil(s.length/2),d=s.length/n
  for(let i=0;i<n;i++){
   const p=mix(s.a,s.b,(i+.5)/n)
   if(!strip(s,p,1.86,d+.02))continue
   // Thin worn curb, with a proper raised earthen pedestrian surface.
   box(kerbMat,p,.012,1.88,.054,d+.025,s.angle)
   box(pathsMat,p,.035,1.59,.035,d+.025,s.angle)
  }
  for(const p of [s.a,s.b])if(inPark(p,1.0)){
   add(new T.CylinderGeometry(.94,.94,.053,16),kerbMat,p,.012)
   add(new T.CylinderGeometry(.79,.79,.035,16),pathsMat,p,.035)
  }
 }
 // Small hedge strips alongside mapped paths. They are ornamental, not
 // additional geospatial polygons, and do not close path connections.
 for(const [s,start,end,side] of [[paths[0],.12,.78,-1],[paths[1],.16,.76,1],
   [paths[3],.18,.74,-1],[paths[4],.13,.61,-1],[paths[5],.18,.72,1]]){
  for(let t=start*s.length;t<end*s.length;t+=1.18){
   const p=offset(mix(s.a,s.b,t/s.length),s.angle,side*1.38)
   if(!inPark(p,.65)||pathGap(p)<1.2||furniture.some(b=>dist(b.p,p)<2.0))continue
   const top=new T.IcosahedronGeometry(1,1);top.scale(.7,.45,.72)
   const bottom=new T.IcosahedronGeometry(1,0);bottom.scale(.6,.44,.61)
   add(bottom,hedgeMat,p,.34,s.angle)
   add(top,hedgeTop,p,.67,s.angle)
  }
 }
 for(const {p,r} of furniture){
  const c=Math.cos(r),s=Math.sin(r)
  const local=(u,v)=>[p[0]+c*u+s*v,p[1]-s*u+c*v]
  // Cream cast stone/concrete bench with two solid supporting piers and
  // horizontal back; source photo shows this bench type.
  for(const u of [-.78,.78])box(shadeMat,local(u,0),.235,.24,.47,.57,r)
  box(stoneMat,p,.49,2.02,.095,.65,r)
  for(const u of [-.78,.78])box(shadeMat,local(u,-.31),.70,.21,.42,.14,r)
  box(stoneMat,local(0,-.33),.87,1.98,.29,.10,r)
 }
 for(const [mat,geos] of parts){
  const g=mergeGeometries(geos);geos.forEach(x=>x.dispose())
  const mesh=new T.Mesh(g,mat);mesh.castShadow=mat!==meshMat;mesh.receiveShadow=true;group.add(mesh)
 }
 scene.add(group);return group
}
export function parkCollisions(p,scenery){
 if(dist(p,parkView)>220)return
 for(const {p:[x,z],r} of furniture)
  scenery.box(x,grade(x,z)+.49,z,2.02,.98,.69,r)
 for(const {p:[x,z],r,l} of parkFencePanels())
  scenery.box(x,grade(x,z)+.755,z,.41,1.51,l+.025,r)
}
