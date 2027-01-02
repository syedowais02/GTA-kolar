import * as T from 'three'
import {inside} from './places.js'
import {mix} from './roads.js'
import {hillBounds} from './hill-plan.js'
import {grade} from './antaragange.js'

const grass={park:0x89a65c,stadium:0x91ad60,pitch:0x9eaf69,playground:0xabb870,farmland:0xb4b969,scrub:0x999c5f}
const paving={industrial:0xb2a796,railway:0xad9984,garages:0xb0a898,commercial:0xc8ad91}
export const landColor=kind=>grass[kind]?'#456f4b':paving[kind]?'#526063':'#816d53'
export function project(p,s){
 const t=((p[0]-s.a[0])*(s.b[0]-s.a[0])+(p[1]-s.a[1])*(s.b[1]-s.a[1]))/s.length**2
 return mix(s.a,s.b,Math.max(0,Math.min(1,t)))
}
export function districts(scene,areas){
 const positions=[],colors=[],limits=[]
 for(const [id,kind,,rings] of areas){
  const [outer,...holes]=rings.map(r=>r.slice(0,-1).map(([x,z])=>new T.Vector2(x,z)))
  const indices=T.ShapeUtils.triangulateShape(outer,holes),points=outer.concat(...holes)
  const color=new T.Color(grass[kind]||paving[kind]||0xcbbba2)
  // The graded ground and station apron supply these surfaces.
  // Clip only the bounded hill terrain replacement; preserve the original
  // land-use surface outside it (including the large scrub polygon).
  const [x0,x1,z0,z1]=hillBounds
  const clip=(ring,axis,bound,below)=>{
   const out=[];for(let i=0;i<ring.length;i++){
    const a=ring[i],b=ring[(i+1)%ring.length],av=a[axis],bv=b[axis],insideA=below?av<=bound:av>=bound,insideB=below?bv<=bound:bv>=bound
    if(insideA)out.push(a)
    if(insideA!==insideB){const t=(bound-av)/(bv-av);out.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t])}
   }return out
  }
  if(!['496076047','496076059'].includes(id))for(const tri of indices){
   const r=tri.map(i=>[points[i].x,points[i].y]),xs=r.map(p=>p[0]),zs=r.map(p=>p[1])
   let pieces=[r]
   if(Math.max(...xs)>x0&&Math.min(...xs)<x1&&Math.max(...zs)>z0&&Math.min(...zs)<z1){
    const middle=clip(clip(r,0,x0,false),0,x1,true)
    pieces=[clip(r,0,x0,true),clip(r,0,x1,false),clip(middle,1,z0,true),clip(middle,1,z1,false)]
   }
   for(const q of pieces)for(let i=1;i<q.length-1;i++)for(const [x,z] of [q[0],q[i],q[i+1]]){
    positions.push(x,grade(x,z)-.012,z);colors.push(color.r,color.g,color.b)
   }
  }
  const bounds=new T.Box2().setFromPoints(outer)
  limits.push({kind,rings,bounds})
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 // Ground polygons need upward normals for MeshLambert lighting.
 const normals=new Float32Array(positions.length)
 for(let i=1;i<normals.length;i+=3)normals[i]=1
 geo.setAttribute('normal',new T.BufferAttribute(normals,3))
 const mesh=new T.Mesh(geo,new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true}))
 mesh.receiveShadow=true
 scene.add(mesh)
 return (x,z)=>{
  for(const {kind,rings,bounds:{min,max}} of limits){
   if(x<min.x||x>max.x||z<min.y||z>max.y)continue
   if(inside(x,z,rings[0])&&!rings.slice(1).some(r=>inside(x,z,r)))return kind
  }
 }
}

