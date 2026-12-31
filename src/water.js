import * as T from 'three'
import {gap,dist,mix} from './roads.js'
import {grade,slopeRegions} from './antaragange.js'
import {replacedStreamPieces,drainSource} from './bilal-drain-plan.js'
export function water(scene,features){
 const faces=[],colours=[],bounds=[]
 for(const [kind,points] of features){
  if(kind==='tower')continue
  if(kind==='stream'){
   const colour=points.some(p=>p[0]===drainSource[1][0]&&p[1]===drainSource[1][1])?0x58786b:0x369eb3
   for(let i=1;i<points.length;i++){
    for(const [a,b] of replacedStreamPieces(points[i-1],points[i])){
    const length=dist(a,b)
    if(!length)continue
    const u=(b[1]-a[1])/length*1.6,v=(a[0]-b[0])/length*1.6
    const quad=(p,q)=>[p,q,q,p].map(([x,z],j)=>[x+(j<2?u:-u),z+(j<2?v:-v)])
    const bounds=quad(a,b),xs=bounds.map(p=>p[0]),zs=bounds.map(p=>p[1])
    const affected=slopeRegions.some(([l,r,t,b])=>Math.max(...xs)>=l&&Math.min(...xs)<=r&&Math.max(...zs)>=t&&Math.min(...zs)<=b)
    // Preserve the mapped stream plan and the original estimated width.
    // Its water surface was previously placed at the game datum (0m),
    // which floats above the new DSM-backed valley. Drape only the
    // affected segments onto shared contextual terrain, subdivided like
    // the road surface so it never stretches up across the sky.
    // No water-level or channel depth survey exists; this is scene art.
    const n=affected?Math.ceil(length/2.5):1
    for(let j=0;j<n;j++)polygon(quad(mix(a,b,j/n),mix(a,b,(j+1)/n)),affected,colour)
    }
   }
  }else polygon(points.slice(0,-1))
 }
 function polygon(pts,graded=false,colour=0x369eb3){
  const c=new T.Color(colour)
  const x=pts.map(p=>p[0]),z=pts.map(p=>p[1])
  bounds.push([Math.min(...x),Math.max(...x),Math.min(...z),Math.max(...z),pts])
  for(const tri of T.ShapeUtils.triangulateShape(pts.map(([x,z])=>new T.Vector2(x,z)),[])){
   for(const i of tri){faces.push(pts[i][0],graded?grade(...pts[i])+.012:0,pts[i][1]);colours.push(c.r,c.g,c.b)}
  }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(faces,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(colours,3))
 scene.add(new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})))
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
