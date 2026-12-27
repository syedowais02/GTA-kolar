import * as T from 'three'
import {gap,dist} from './roads.js'
export function water(scene,features){
 const faces=[],bounds=[]
 for(const [kind,points] of features){
  if(kind==='tower')continue
  if(kind==='stream'){
   for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i],length=dist(a,b)
    if(!length)continue
    const u=(b[1]-a[1])/length*1.6,v=(a[0]-b[0])/length*1.6
    const quad=[a,b,b,a].map(([x,z],j)=>[x+(j<2?u:-u),z+(j<2?v:-v)])
    polygon(quad)
   }
  }else polygon(points.slice(0,-1))
 }
 function polygon(pts){
  const x=pts.map(p=>p[0]),z=pts.map(p=>p[1])
  bounds.push([Math.min(...x),Math.max(...x),Math.min(...z),Math.max(...z),pts])
  for(const tri of T.ShapeUtils.triangulateShape(pts.map(([x,z])=>new T.Vector2(x,z)),[])){
   for(const i of tri)faces.push(pts[i][0],0,pts[i][1])
  }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(faces,3))
 scene.add(new T.Mesh(geo,new T.MeshBasicMaterial({color:0x369eb3,side:T.DoubleSide})))
 return (x,z)=>bounds.some(([l,r,t,b,pts])=>{
  if(x<l-6||x>r+6||z<t-6||z>b+6)return false
  let inside=false
  for(let i=0,j=pts.length-1;i<pts.length;j=i++){
   const a=pts[i],b=pts[j]
   if(gap([x,z],{a,b,length:dist(a,b)})<6)return true
   if((a[1]>z)!=(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])inside=!inside
  }
  return inside
 })
}
