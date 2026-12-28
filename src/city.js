import * as T from 'three'
import {inside} from './places.js'
import {mix} from './roads.js'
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
  if(!['496076047','496076059'].includes(id))for(const tri of indices)for(const i of tri){
   positions.push(points[i].x,grade(points[i].x,points[i].y)-.012,points[i].y)
   colors.push(color.r,color.g,color.b)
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

