// The school parcel is OSM way 496076060. The open playing area and name
// follow the local description. These are visual extents, not parcel lines.
import * as T from 'three'
import {dist,mix} from './roads.js'
export const fieldCenter=[-189,-21]
export const fieldView='Al Ameen · bridge view'
export const fieldEdge=[[-241,-76],[-136,-76],[-136,18],[-238,59],[-241,-76]]
export const campusBlocks=new Set([
 'overture:0a49aa64-bd95-4318-8ff5-9f37f6e259e1',
 'overture:8d565718-227d-410e-9fb9-a50032b0276a',
 'overture:f2bec91e-b814-4d70-b347-47f2badb6404',
 'overture:72a6779c-67a9-40d6-b950-cfd6c11e093b',
 'overture:6ff833a8-c554-4ea2-9f7d-b3baec065dd6'
])

export function fieldSurface(scene){
 const shape=new T.Shape(fieldEdge.slice(0,-1).map(([x,z])=>new T.Vector2(x,-z)))
 const geo=new T.ShapeGeometry(shape).rotateX(-Math.PI/2).translate(0,.035,0)
 const field=new T.Mesh(geo,new T.MeshLambertMaterial({color:0xcd945f}))
 field.receiveShadow=true
 scene.add(field)
 return field.material
}

export function schoolGround(p,box){
 if(dist(p,fieldCenter)>280)return
 // Low wall interrupted at the north end; the ground stays unobstructed.
 for(const [a,b] of [[[-244,-75],[-245,55]],[[-134,-44],[-131,17]]]){
  const r=Math.atan2(b[0]-a[0],b[1]-a[1]),l=dist(a,b),[x,z]=mix(a,b,.5)
  box(x,.72,z,.28,1.44,l,0xdabf94,r)
  box(x,1.45,z,.35,.12,l,0x965440,r)
  for(let j=0;j<=Math.ceil(l/5);j++){
   const [u,v]=mix(a,b,j/Math.ceil(l/5))
   box(u,.82,v,.44,1.64,.44,0xe9dabc,r)
  }
 }
}

// Generic campus identification facing SH99. Lettering and sign location are illustrative.
export function campusSign(scene){
 const canvas=document.createElement('canvas')
 canvas.width=1024;canvas.height=96
 const ctx=canvas.getContext('2d')
 ctx.fillStyle='#193d44';ctx.fillRect(0,0,1024,96)
 ctx.fillStyle='#ffebbd';ctx.font='bold 62px sans-serif';ctx.textAlign='center'
 ctx.fillText('AL AMEEN   ·   KOLAR',512,70,980)
 const map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace
 const panel=new T.Mesh(new T.PlaneGeometry(14,1.31),new T.MeshBasicMaterial({map}))
 const a=[-162.88,53.39],b=[-119.87,35.84]
 const [x,z]=mix(a,b,.5),angle=Math.atan2(a[1]-b[1],b[0]-a[0])
 panel.position.set(x+.58*Math.sin(angle),5.78,z+.58*Math.cos(angle))
 panel.rotation.y=angle
 scene.add(panel)
}
