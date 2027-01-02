import * as T from 'three'
import {grade} from './antaragange.js'
import {dist,nearby,gap} from './roads.js'
import {modelParts} from './model-parts.js'
import {jamiaAllRings} from './jamia-barline.js'

// Exterior scenery only. The footprints and provenance come from the
// licensed archive; visible architecture is interpreted from public road
// views. Wall stretches, trees and parked cars are representative artistic
// scenery, not a cadastral boundary, occupancy record or access map.
const WHITE=0xe3e0d6, LOWER=0xb8ae98, FRAME=0xcec8b6, WINDOW=0x53636a
const COL=[0xe4ddd1,0xe1ded5,0xe6e2d7]
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
const point=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]
const mean=ring=>ring.reduce((p,q)=>[p[0]+q[0]/ring.length,p[1]+q[1]/ring.length],[0,0])
const ringList=layout=>layout.blocks.flatMap(b=>b.bodyRings||b.rings)
function inside([x,z],r){
 let hit=false
 for(let i=0,j=r.length-1;i<r.length;j=i++){
  const a=r[i],b=r[j]
  if((a[1]>z)!==(b[1]>z)&&x<a[0]+(b[0]-a[0])*(z-a[1])/(b[1]-a[1]))hit=!hit
 }
 return hit
}
function ringDist(p,r){
 if(inside(p,r))return 0
 let d=Infinity
 for(let i=0;i<r.length;i++){
  const a=r[i],b=r[(i+1)%r.length],length=dist(a,b)
  if(length>.001)d=Math.min(d,gap(p,{a,b,length}))
 }
 return d
}
const roadClear=(p,pad=.6)=>nearby(p).every(s=>gap(p,s)>s.w*.5+pad)
export function quartersReserved(x,z,layout){
 if(!layout||x<793||x>1030||z<-942||z>-817)return false
 return x>=802&&x<=1008&&z>=frontagePoint(x)[1]-1.4&&z<=-829 || (x>793&&x<807&&z<-824&&z>-888)
}
export function quartersCanopyClear(layout){
 const rings=layout?ringList(layout):[]
 return p=>!rings.some(r=>inside([p[0],p[1]],r))
}
export function quartersBuildings(layout){return layout.blocks.flatMap(b=>(b.bodyRings||b.rings).map((r,i)=>[b.id+':'+i,b.height,[r]]))}
function oriented(m,x,y,z,w,h,d,yaw,col){
 if(Math.min(w,h,d)<.001)return
 m.add(new T.BoxGeometry(w,h,d).rotateY(yaw).translate(x,y,z),col)
}
function extrude(m,ring,bottom,height,col){
 const shape=new T.Shape(ring.map(([x,z])=>new T.Vector2(x,-z)))
 const g=new T.ExtrudeGeometry(shape,{depth:height,bevelEnabled:false})
 m.add(g.rotateX(-Math.PI/2).translate(0,bottom,0),col)
}
function edgeFrame(a,b,r){
 const L=dist(a,b),t=[(b[0]-a[0])/L,(b[1]-a[1])/L]
 let n=[-t[1],t[0]],mid=point(a,b,.5)
 if(inside([mid[0]+n[0]*.05,mid[1]+n[1]*.05],r))n=n.map(x=>-x)
 return {L,t,n,at:(u,v)=>[a[0]+t[0]*u+n[0]*v,a[1]+t[1]*u+n[1]*v],yaw:Math.atan2(-t[1],t[0])}
}
function house(m,b,index,rings,high){
 for(const r of b.rings){
  const center=mean(r),base=grade(...center),h=b.height,lower=b.floors===2?2.92:3.03
  extrude(m,r,base-.20,lower+.20,LOWER)
  extrude(m,r,base+lower,h-lower,COL[index%COL.length])
  extrude(m,r,base+h,.13,0xd0c9bb)
  for(let i=0;i<r.length;i++){
   const a=r[i],q=r[(i+1)%r.length],length=dist(a,q)
   if(length<.4)continue
   const f=edgeFrame(a,q,r),{L,at,yaw,n}=f
   const add=(u,y,v,w,hh,d,c)=>{const p=at(u,v);oriented(m,p[0],base+y,p[1],w,hh,d,yaw,c)}
   const panel=(u,y,v,w,hh,c)=>{const p=at(u,v);m.add(new T.PlaneGeometry(w,hh).rotateY(yaw).translate(p[0],base+y,p[1]),c)}
   // Distinct stepped outlines in the archive stay stepped, so the
   // repeated blocks do not become a single invented box.
   add(L/2,lower,.018,L,.085,.052,0xcac1ae)
   add(L/2,h+.18,-.05,L,.25,.15,WHITE)
   add(L/2,h+.31,-.05,L+.03,.06,.19,0xc8c3b7)
   if(L<2.45||rings.some(o=>o!==r&&ringDist(at(L/2,.30),o)<.25))continue
   const steps=Math.max(1,Math.floor((L-.65)/2.6))
   for(let j=0;j<steps;j++){
    const u=(j+.5)*L/steps
    if(rings.some(o=>o!==r&&ringDist(at(u,.28),o)<.22))continue
    for(let floor=0;floor<b.floors;floor++){
     const y=1.57+floor*(h-.23)/b.floors,wide=(index+j+floor)%5===0
     const w=wide?1.42:.93,hh=wide?.66:1.22
     panel(u,y,.045,w+.16,hh+.13,0xaca796)
     panel(u,y,.096,w,hh,FRAME)
     panel(u,y,.132,w-.125,hh-.12,WINDOW)
     panel(u,y-.025,.153,.045,hh-.09,0xc8c9c1)
     if(wide)for(let k=0;k<4;k++)panel(u,y-.23+k*.14,.154,w-.13,.027,0xb8bcb5)
     else if(high){panel(u,y+.09,.153,w-.125,.027,0xc8c9c1)}
     if(high)add(u,y-hh/2-.065,.10,w+.19,.075,.24,0xede8db)
     else panel(u,y-hh/2-.065,.154,w+.19,.075,0xede8db)
     // Shallow opaque balcony parapet motif on selected wider road-facing bays.
     // Not an actual balcony, floor plan, or access opening.
     if(n[1]<-.65&&j===Math.floor(steps/2)&&floor>0&&L>4.6){
      const bw=Math.min(2.15,L-.9)
      panel(u,y+.02,.19,bw,1.56,0x85867e)
      panel(u+.19,y+.09,.194,bw*.62,1.24,0x48565e)
      add(u,y-.72,.38,bw+.08,.16,.76,FRAME)
      add(u,y-.40,.72,bw+.06,.53,.12,WHITE)
      add(u-bw*.5,y-.4,.39,.13,.53,.64,WHITE)
      add(u+bw*.5,y-.4,.39,.13,.53,.64,WHITE)
      add(u,y+.77,.40,bw+.13,.095,.80,WHITE)
     }
    }
   }
  }
  if(inside(center,r)&&index%2===0){
   m.add(new T.CylinderGeometry(.58,.58,.84,12).translate(center[0],base+h+.55,center[1]),index%4?0x34434b:0x426e84)
   m.add(new T.SphereGeometry(.58,10,5,0,Math.PI*2,0,Math.PI/2).scale(1,.25,1).translate(center[0],base+h+.97,center[1]),0x3f535b)
  }
 }
}
// Place the hall along its source roof axis. The published place pin is at
// the public frontage; the hall mass itself sits behind the road.
function hallFrame(rings){
 const r=rings[0],edge=r.map((p,i)=>[p,r[(i+1)%r.length]]).reduce((best,e)=>dist(...e)>dist(...best)?e:best)
 const r0=edge[0],r1=edge[1],L=dist(r0,r1)
 let n=[(r1[0]-r0[0])/L,(r1[1]-r0[1])/L]
 if(n[1]>0)n=n.map(x=>-x)
 const t=[-n[1],n[0]],uv=r.map(p=>[p[0]*t[0]+p[1]*t[1],p[0]*n[0]+p[1]*n[1]])
 const u0=Math.min(...uv.map(p=>p[0])),u1=Math.max(...uv.map(p=>p[0]))
 const v0=Math.min(...uv.map(p=>p[1])),v1=Math.max(...uv.map(p=>p[1]))
 return {w:u1-u0,d:v1-v0,u0,u1,v0,v1,t,n,yaw:Math.atan2(-t[1],t[0]),at:(u,v)=>[t[0]*u+n[0]*v,t[1]*u+n[1]*v]}
}
function hall(m,b,root,high){
 const frame=hallFrame(b.rings),{w,d,u0,u1,v0,v1,t,n,at,yaw}=frame
 const c=at((u0+u1)/2,(v0+v1)/2),base=grade(...c),height=b.height
 for(const r of b.bodyRings||b.rings)extrude(m,r,base-.18,height+.18,0xdac7b9)
 // The stepped archive outline contains the exterior porch towards north.
 // The broad pale hall front, tall vertical piers and the symmetrical
 // public-facing staircase are interpreted from its dated exterior photos.
 // Keep all facade/stair proportions approximate.
 const front=v0+d*.69+.08,mid=(u0+u1)/2,frontW=w*.86,paint=0xe5cdbd,trim=0xc6a992
 const add=(du,v,y,ww,hh,dd,col)=>{const p=at(mid+du,v);oriented(m,p[0],base+y,p[1],ww,hh,dd,yaw,col)}
 // Barrel-capped roof: shape extruded along depth, photo supported.
 const radius=w*.475,profile=new T.Shape()
 profile.moveTo(-radius,0);for(let i=0;i<=16;i++){const x=-radius+i*radius/8;profile.lineTo(x,1.12*Math.sqrt(Math.max(0,1-(x/radius)**2)))}
 profile.lineTo(radius,0);profile.closePath()
 const g=new T.ExtrudeGeometry(profile,{depth:d*.62,bevelEnabled:false})
 // Local X=t, local +Z points toward -n (right-handed frame).
 g.translate(0,0,-d*.31).rotateY(yaw)
 const cp=at(mid,v0+d*.34);m.add(g.translate(cp[0],base+height,cp[1]),0xa8a9a5)
 add(0,front+.08,4.18,frontW,8.36,.28,paint)
 add(0,front+.24,8.10,frontW+.25,.48,.35,trim)
 for(const x of [-frontW*.47,-frontW*.16,frontW*.16,frontW*.47]){
  add(x,front+.45,4.21,.32,8.18,.60,0xdfc4ad)
  add(x,front+.45,.18,.54,.36,.75,trim)
  add(x,front+.45,7.95,.58,.25,.76,trim)
 }
 // Tall gridded windows, dark entrance doors and a central landing.
 for(const x of [-frontW*.34,-frontW*.22,frontW*.27,frontW*.41]){
  add(x,front+.28,5.38,1.38,1.98,.10,0xc9b6a5)
  add(x,front+.34,5.38,1.22,1.78,.05,0x394a50)
  add(x,front+.38,5.38,.045,1.76,.03,0xc4c3b8)
  add(x,front+.38,5.36,1.20,.045,.03,0xc4c3b8)
 }
 add(0,front+.30,4.52,2.56,2.02,.10,0x594237)
 add(0,front+.36,4.51,.045,1.97,.025,0xc1aa8e)
 add(0,front+.30,1.33,2.40,2.62,.1,0x4d463e)
 add(0,front+1.0,3.28,3.9,.25,1.65,0xb7b1a6)
 for(const s of [-1,1]){
  const count=14,span=frontW*.33,start=1.95,step=span/count
  const support=at(mid+s*(start+span/2),front+1.0)
  m.add(new T.BoxGeometry(Math.hypot(span,3.05),.28,1.36).rotateZ(-s*Math.atan2(3.05,span)).rotateY(yaw).translate(support[0],base+1.59,support[1]),0xd1c7b8)
  for(let i=0;i<count;i++){
   const y=3.28-(i+1)*3.05/count,x=s*(start+(i+.5)*step)
   add(x,front+1.0,y-.065,step+.028,.15,1.45,0xb2a99a)
   add(x,front+1.69,y+.10,step+.03,.055,.06,0xc9c4b7)
   if(high&&i%2===0)add(x,front+1.69,y+.47,.045,.84,.045,0x7a7972)
   if(i>0){
    const p=at(mid+s*(start+i*step),front+1.69),q=at(mid+s*(start+(i+1)*step),front+1.69)
    m.rod([p[0],base+y+.98,p[1]],[q[0],base+y+.98-3.05/count,q[1]],.033,0x89877e,.033,5)
   }
  }
 }
 // Pale paver apron in the public event hall exterior; keep it
 // outside the driveable lane and the opaque building core.
 for(let v=front+2.1;v<v1+1;v+=1.7){
  const a=at(mid-frontW*.52,v),q=at(mid+frontW*.52,v)
  if([a,q,point(a,q,.5)].every(p=>roadClear(p,1.3)))terrainStrip(m,a,q,1.65,Math.round(v)%3?0xb7b1a6:0xbcb7ad,.022)
 }
 // Original block-letter sign, readable in the actual browser AND
 // model exporter without a new canvas texture or a copied logo.
 add(0,front+.42,8.10,frontW*.74,.48,.055,0x435a89)
 const glyph={
  A:[14,17,17,31,17,17,17],B:[30,17,17,30,17,17,30],C:[14,17,16,16,16,17,14],
  E:[31,16,16,30,16,16,31],G:[14,17,16,23,17,17,14],H:[17,17,17,31,17,17,17],
  I:[31,4,4,4,4,4,31],L:[16,16,16,16,16,16,31],N:[17,25,21,19,17,17,17],
  O:[14,17,17,17,17,17,14],P:[30,17,17,30,16,16,16],R:[30,17,17,30,20,18,17],
  S:[15,16,16,14,1,1,30],T:[31,4,4,4,4,4,4],U:[17,17,17,17,17,17,14],
  V:[17,17,17,17,17,10,4]
 }
 const text='SHATHASHRUNGA POLICE BHAVANA',px=.052
 for(let k=0;k<text.length;k++)for(let row=0;row<7;row++)for(let col=0;col<5;col++)
  if((glyph[text[k]]?.[row]??0)&(1<<(4-col))){
   const du=-(k*6+col-(text.length*6-2)/2)*px,p=at(mid+du,front+.452)
   m.add(new T.PlaneGeometry(px*.92,px*.92).rotateY(yaw).translate(p[0],base+8.10+(3-row)*px,p[1]),0xefe7cf)
  }

}
// Outward wall segments roughly follow the frontage observed in road
// photos; kept clear of public traffic. These are not surveyed lot lines.
function frontagePoint(x){const a=x<871.8?[757.8,-877.2]:[871.8,-902.7],b=x<871.8?[871.8,-902.7]:[1004.8,-934.1];return [x,a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0])+6.4]}
export function quartersBoundaryPlan(layout){
 const rings=ringList(layout),result=[]
 for(const [lo,hi,h] of [[805,898,1.32],[916,970,1.32],[980,983,1.22],[989,1007,1.22]]){
  for(let x=lo;x<hi;x+=4){
   const a=frontagePoint(x),b=frontagePoint(Math.min(hi,x+4)),mid=point(a,b,.5)
   if([a,mid,b].every(p=>roadClear(p,.75)&&rings.every(r=>ringDist(p,r)>.65)))result.push({a,b,w:.25,h})
  }
 }
 // Continue the visual compound enclosure on the sides and rear of the
 // existing housing scenery. These short masonry spans are deliberately
 // interpretive, not surveyed perimeter, gates, or security information.
 for(const [a,b] of [[[813,-857],[813,-830]],[[813,-830],[821,-831.3]],[[821,-831.3],[849,-831.3]],[[849,-831.3],[850,-835]],[[850,-835],[899,-835]],[[899,-835],[905,-842]],[[905,-855],[905,-842]],[[917,-845],[966,-854]],[[966,-854],[974,-879]]]){
  const n=Math.ceil(dist(a,b)/4)
  for(let i=0;i<n;i++){
   const p=point(a,b,i/n),q=point(a,b,(i+1)/n),mid=point(p,q,.5)
   if([p,mid,q].every(v=>roadClear(v,.9)&&rings.every(r=>ringDist(v,r)>.9)))result.push({a:p,b:q,w:.25,h:1.32,rear:true})
  }
 }
 return result
}
// The Jan 2023 view also shows the divider continuing east of the
// mosque. Reuse the two mapped SH99 carriageways to keep the modeled
// median centrally aligned, split wherever a mapped junction requires it.
export function quartersMedianPlan(){
 const result=[]
 function centerAt(x){
  const segs=nearby([x,-900],3),z=[]
  for(const id of ['133159111','792443180']){
   const seg=segs.find(s=>s.id===id&&x>=Math.min(s.a[0],s.b[0])&&x<=Math.max(s.a[0],s.b[0]))
   if(!seg||Math.abs(seg.b[0]-seg.a[0])<.001)return null
   z.push(seg.a[1]+(seg.b[1]-seg.a[1])*(x-seg.a[0])/(seg.b[0]-seg.a[0]))
  }
  return [x,(z[0]+z[1])*.5]
 }
 for(let x=793.6,i=0;x<1027;x+=1.30,i++){
  const a=centerAt(x),b=centerAt(Math.min(1027,x+1.30))
  if(!a||!b)continue
  const p=point(a,b,.5)
  if(![a,p,b].every(q=>roadClear(q,.66)))continue
  result.push({a,b,p,i})
 }
 return result
}
function medianScene(m){
 const rows=quartersMedianPlan()
 for(const {a,b,p,i} of rows){
  const L=dist(a,b),y=grade(...p),yaw=Math.atan2(a[1]-b[1],b[0]-a[0])
  oriented(m,p[0],y+.22,p[1],L+.018,.44,.58,yaw,i%2?0x3a3937:0xc29a3c)
  oriented(m,p[0],y+.46,p[1],L+.018,.045,.62,yaw,0xada69a)
  if(i%24!==10)continue
  m.rod([p[0],y+.43,p[1]],[p[0],y+6.95,p[1]],.072,0x999b97,.048,7)
  for(const sign of [-1,1]){
   const n=[Math.sin(yaw),Math.cos(yaw)],arm=[p[0]+sign*n[0]*1.52,y+7.16,p[1]+sign*n[1]*1.52]
   m.rod([p[0],y+6.48,p[1]],arm,.039,0x969993,.036,6)
   oriented(m,arm[0],arm[1],arm[2],.23,.105,.46,yaw,0x4e5351)
  }
 }
}
function terrainStrip(m,a,b,w,col,offset=.02){
 const L=dist(a,b),n=[-(b[1]-a[1])/L,(b[0]-a[0])/L],vertices=[]
 for(const [p,s] of [[a,-1],[b,-1],[b,1],[a,1]]){const q=[p[0]+n[0]*w*.5*s,p[1]+n[1]*w*.5*s];vertices.push([q[0],grade(...q)+offset,q[1]])}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([0,1,2,0,2,3].flatMap(i=>vertices[i]),3));g.computeVertexNormals();m.add(g,col)
}
// Short lane seen between mosque and housing in Jan 2023. No OSM road
// geometry for this exact link; decorative ground strip only, never add
// a vehicle-routing or private compound access path.
const lane=[[799.5,-881.5],[798.9,-862.0],[796.1,-842.0],[796.0,-824.5]]
function laneScene(m){
 for(let i=1;i<lane.length;i++){
  const a=lane[i-1],b=lane[i],L=dist(a,b),n=[-(b[1]-a[1])/L,(b[0]-a[0])/L]
  const samples=Math.ceil(L/3)
  for(let j=0;j<samples;j++){
   const p=point(a,b,j/samples),q=point(a,b,(j+1)/samples)
   if([p,q].some(t=>jamiaAllRings.some(r=>ringDist(t,r)<2.2)))continue
   terrainStrip(m,p,q,3.0,0xb5a58b,.045)
   for(const s of [-1,1]){
    const shift=(v,d)=>[v[0]+n[0]*d*s,v[1]+n[1]*d*s]
    terrainStrip(m,shift(p,1.78),shift(q,1.78),.37,0x716a5d,.038)
    terrainStrip(m,shift(p,2.01),shift(q,2.01),.10,0xa29582,.072)
   }
  }
 }
 // Short raised curb at the beginning, only off public-road footprint.
}
function tree(m,p,seed,high){
 const y=grade(...p),h=3.5+(seed%4)*.45
 m.rod([p[0],y,p[1]],[p[0],y+h,p[1]],.12,0x75664f,.07,7)
 const col=[0x63784d,0x728647,0x536d44][seed%3],size=1.22+(seed%3)*.23
 for(let k=0;k<(high?4:2);k++){
  const vx=p[0]+Math.cos(k*2.4)*size*.52,vz=p[1]+Math.sin(k*2.4)*size*.52
  m.add(new T.IcosahedronGeometry(1,1).scale(size,1.1,size).translate(vx,y+h+.18+(k%2)*.40,vz),k%2?0x667f4c:col)
 }
}
function car(m,p,seed,yaw){
 const y=grade(...p),t=[Math.cos(yaw),-Math.sin(yaw)],n=[Math.sin(yaw),Math.cos(yaw)]
 const cs=[0xd5d5ce,0x65747b,0xa77964,0x9c9c92]
 const add=(u,v,h,w,hh,d,c)=>oriented(m,p[0]+u*t[0]+v*n[0],y+h,p[1]+u*t[1]+v*n[1],w,hh,d,yaw,c)
 add(0,0,.48,1.62,.60,3.65,cs[seed%4]);add(0,-.22,.96,1.40,.50,1.83,0x344951)
 add(0,-.22,1.22,1.33,.08,1.67,cs[seed%4])
 for(const u of [-.74,.74])for(const v of [-1.18,1.18]){
  const q=[p[0]+u*t[0]+v*n[0],p[1]+u*t[1]+v*n[1]]
  m.add(new T.CylinderGeometry(.30,.30,.15,10).rotateZ(Math.PI/2).rotateY(yaw).translate(q[0],y+.31,q[1]),0x353536)
 }
 for(const u of [-.57,.57]){add(u,1.84,.57,.27,.16,.04,0xffe9b3);add(u,-1.84,.48,.26,.13,.04,0xc1594c)}
}
// Deterministic, non-identifying representative parked cars/greenery on
// spacious interior verge, never an inventory of actual vehicles.
export function quartersSceneryPlan(layout){
 const rings=ringList(layout),walls=quartersBoundaryPlan(layout),trees=[],cars=[]
 const safe=(p,pad)=>roadClear(p,pad)&&rings.every(r=>ringDist(p,r)>pad)&&walls.every(({a,b})=>gap(p,{a,b,length:dist(a,b)})>pad)
 for(let x=809,i=0;x<970;x+=8.4,i++){
  const front=frontagePoint(x),p=[front[0],front[1]+2.2+(i%2)*.7]
  if(safe(p,1.48))trees.push({p,seed:i})
 }
 for(let x=839,i=0;x<968;x+=9.5,i++){
  const front=frontagePoint(x),p=[front[0],front[1]+5.1+(i%3)*.4]
  if(safe(p,2.35)&&trees.every(t=>dist(t.p,p)>3.4)&&cars.every(c=>dist(c.p,p)>5))cars.push({p,seed:i,yaw:Math.PI*.5+.23})
 }
 return {walls,trees,cars}
}
export function quartersLandmark(layout,{high=true}={}){
 const root=new T.Group();root.name='Barline housing frontage and Shathashrunga Police Bhavana'
 const m=modelParts(),rings=ringList(layout),sc=quartersSceneryPlan(layout)
 layout.blocks.forEach((b,i)=>b.kind==='hall'?hall(m,b,root,high):house(m,b,i,rings,high))
 for(const {a,b,w,h} of sc.walls){
  const p=point(a,b,.5),L=dist(a,b),yaw=Math.atan2(a[1]-b[1],b[0]-a[0]),base=grade(...p)
  oriented(m,p[0],base+(h-.16)/2-.04,p[1],L+.015,h+.24,w,yaw,0xe2e0d8)
  oriented(m,p[0],base+.11,p[1],L+.02,.18,w+.02,yaw,0xb7b2a5)
  oriented(m,p[0],base+h+.065,p[1],L+.03,.13,w+.08,yaw,0xcccac5)
 }
 for(const t of sc.trees)tree(m,t.p,t.seed,high)
 for(const c of sc.cars)car(m,c.p,c.seed,c.yaw)
 laneScene(m);medianScene(m)
 if(m.count()){const mesh=m.mesh();mesh.castShadow=mesh.receiveShadow=true;root.add(mesh)}
 return root
}
export function quartersEntries(layout,{high=true}={}){
 if(!layout)return []
 return [{key:'barline-quarters',bounds:[793,1010,-937,-817],loadRadius:high?290:230,keepRadius:high?400:330,build:()=>quartersLandmark(layout,{high})}]
}
export function quartersCollisions(p,scenery,layout){
 if(!layout||dist(p,[900,-877])>240)return
 for(const r of ringList(layout))scenery.outline(r)
 for(const {a,b,w,h} of quartersBoundaryPlan(layout)){
  const c=point(a,b,.5),yaw=Math.atan2(a[1]-b[1],b[0]-a[0])
  scenery.box(c[0],grade(...c)+h/2,c[1],dist(a,b),h,w,yaw)
 }
 for(const {a,b,p} of quartersMedianPlan()){
  const yaw=Math.atan2(a[1]-b[1],b[0]-a[0]);scenery.box(p[0],grade(...p)+.22,p[1],dist(a,b),.44,.58,yaw)
 }
 const plan=quartersSceneryPlan(layout)
 for(const t of plan.trees)scenery.box(t.p[0],grade(...t.p)+1.5,t.p[1],.24,3,.24)
 for(const c of plan.cars)scenery.box(c.p[0],grade(...c.p)+.66,c.p[1],1.62,1.32,3.65,c.yaw)
}
