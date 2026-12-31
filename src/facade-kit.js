import * as T from 'three'
import {grade} from './antaragange.js'
import {createStreamer,spatialBuckets} from './streaming.js'
import {worshipOutline} from './passage.js'
import {schoolContextIds} from './kuvempu-park.js'
import {campusBlocks} from './alameen.js'
import {motherCampusIds} from './pilot.js'

const excluded=new Set([worshipOutline,'osm:way/510645556',...motherCampusIds,...schoolContextIds,...campusBlocks])
const hash=s=>Array.from(s).reduce((n,c)=>Math.imul(n,31)+c.charCodeAt(0)|0,0)>>>0
const colors=new Map()
const rgb=c=>{if(!colors.has(c))colors.set(c,new T.Color(c));return colors.get(c)}

// Batcher for shallow exterior-only architectural detail. Every component is
// attached to a known roof polygon edge. These are illustrative architectural
// features, not new footprint, room, or collision geometry.
export function facadeGeometry(records,shops=new Set(),streetFacing=new Map()){
 const positions=[],colours=[]
 let windows=0,sills=0
 function quad(a,b,c,d,color){
  const t=rgb(color)
  for(const p of [a,b,c,a,c,d]){positions.push(...p);colours.push(t.r,t.g,t.b)}
 }
 for(const [id,h,[rawRing]] of records){
  if(excluded.has(id)||h==null||h<2.5)continue
  const ring=rawRing.slice(),vectors=ring.map(([x,z])=>new T.Vector2(x,z))
  if(!T.ShapeUtils.isClockWise(vectors))ring.reverse()
  const center=ring.reduce((p,q)=>[p[0]+q[0]/ring.length,p[1]+q[1]/ring.length],[0,0]),base=grade(...center)
  const seed=hash(id),floors=Math.max(1,Math.round(h/3.4)),floor=h/floors
  for(let i=0;i<ring.length;i++){
   const a=ring[i],b=ring[(i+1)%ring.length],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz)
   if(len<2.5)continue
   const tx=dx/len,tz=dz/len,nx=-tz,nz=tx
   // Exact source-facing edges are supplied by detailed market frontages.
   // Leave the other three elevations intact instead of making the whole
   // shop a bare rectangular backside.
   const authored=streetFacing.get(id)
   if(authored?.some(f=>{
    const u=(f.p[0]-a[0])*tx+(f.p[1]-a[1])*tz,v=(f.p[0]-a[0])*nx+(f.p[1]-a[1])*nz
    return u>-.25&&u<len+.25&&Math.abs(v)<.35&&Math.abs(nx*Math.sin(f.yaw)+nz*Math.cos(f.yaw))>.94
   }))continue
   const pt=(u,y,v)=>[a[0]+tx*u+nx*v,base+y,a[1]+tz*u+nz*v]
   const rect=(u,y,w,hh,v,c)=>quad(pt(u-w/2,y-hh/2,v),pt(u+w/2,y-hh/2,v),pt(u+w/2,y+hh/2,v),pt(u-w/2,y+hh/2,v),c)
   const slab=(u,y,w,hh,d,c,top)=>{
    const u0=u-w/2,u1=u+w/2,y0=y-hh/2,y1=y+hh/2
    const A=pt(u0,y0,d),B=pt(u1,y0,d),C=pt(u1,y1,d),D=pt(u0,y1,d)
    quad(A,B,C,D,c)
    quad(D,C,pt(u1,y1,.008),pt(u0,y1,.008),top)
    quad(pt(u0,y0,.008),A,D,pt(u0,y1,.008),c)
    quad(B,pt(u1,y0,.008),pt(u1,y1,.008),C,c)
   }
   const bays=Math.max(1,Math.round(len/3.55)),width=len/bays
   const style=(seed+i*7)%4
   // Narrow masonry cap immediately above the source wall. Its small profile
   // is decorative and does not invent a new roof or extra storey.
   slab(len/2,h+.025,len,.085,.105,0xb4ab9b,0xd5cdb8)
   for(let f=shops.has(id)?1:0;f<floors;f++){
    const y=(f+.52)*floor,wh=Math.min(floor*.49,1.55),ww=Math.min(width*.51,1.64)
    for(let j=0;j<bays;j++){
     const u=(j+.5)*width
     // Thick, layered exterior window reveals, transparent-looking dark
     // glazing, varied grills and a dimensional concrete sill/shade.
     rect(u,y,ww+.12,wh+.12,.013,0x948a79)
     rect(u,y,ww,wh,.020,style===2?0x55483c:0x2f393c)
     rect(u,y-.015,ww*.85,wh*.83,.031,style===1?0x465859:style===2?0x403d35:0x394d50)
     rect(u,y+wh*.32,ww*.83,wh*.13,.035,0x647779)
     rect(u,y,ww*.052,wh*.90,.046,style===2?0x6f5c48:0x918d80)
     rect(u,y-wh*.09,ww*.90,.035,.050,0x77776d)
     if(style===0||style===2)for(const k of [-1,1])rect(u+k*ww*.25,y,.024,wh*.84,.051,0x504e44)
     slab(u,y-wh/2-.035,ww+.18,.095,.155,0x908779,0xc6baaa);sills++
     if(style===1||style===3)slab(u,y+wh/2+.08,ww+.24,.105,.15,0xa69e8e,0xd0c5af)
     windows++
    }
   }
  }
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('color',new T.Float32BufferAttribute(colours,3));g.computeVertexNormals()
 g.userData={windows,sills,exteriorOnly:true}
 return g
}
export function facadeStreaming(scene,buildings,shops,{high=true,streetFacing=new Map()}={}){
 const valid=buildings.filter(([id,h,[r]])=>!excluded.has(id)&&h>=2.5&&r.length>=4)
 const material=new T.MeshLambertMaterial({vertexColors:true,side:T.FrontSide})
 const entries=spatialBuckets(valid,b=>b[2][0][0],128).map(b=>({
  ...b,build:()=>{const m=new T.Mesh(facadeGeometry(b.items,shops,streetFacing),material);m.name='Layered facade windows';m.receiveShadow=true;return m}
 }))
 return createStreamer(scene,entries,{loadRadius:high?160:100,keepRadius:high?300:230,disposeMaterials:false})
}
