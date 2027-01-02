import * as T from 'three'
import {grade} from './antaragange.js'
import {nearby,gap,dist} from './roads.js'

// Decorative public-facing surroundings: original scenery, not a surveyed parcel,
// gate arrangement or operational campus layout. Keep all mapped carriageways open.
export const inGround=([x,z],r=[])=>{
 let hit=false
 for(let i=0,j=r.length-1;i<r.length;j=i++){
  const a=r[i],b=r[j]
  if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])hit=!hit
 }
 return hit
}
const clear=p=>nearby(p).every(s=>gap(p,s)>s.w/2+.65)
function segment(m,a,b,h,w,col,offset=0){
 const len=dist(a,b),x=(a[0]+b[0])/2,z=(a[1]+b[1])/2
 if(len<.05)return
 const y=(grade(...a)+grade(...b))/2+offset+h/2
 m.add(new T.BoxGeometry(len,h,w).rotateY(Math.atan2(a[1]-b[1],b[0]-a[0])).translate(x,y,z),col)
}
export function groundSurface(m,ring,color,h=.035){
 const pos=[]
 for(const tri of T.ShapeUtils.triangulateShape(ring.map(p=>new T.Vector2(...p)),[]))
  for(const i of tri){const p=ring[i];pos.push(p[0],grade(...p)+h,p[1])}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.computeVertexNormals();m.add(g,color)
}
function portalFrame(g){
 if(!g?.decorativePortal)return null
 let best=null
 for(const border of g.borders||[])for(let i=1;i<border.length;i++){
  const a=border[i-1],b=border[i],L=dist(a,b)
  if(L<6)continue
  const t=[(b[0]-a[0])/L,(b[1]-a[1])/L],raw=(g.decorativePortal[0]-a[0])*t[0]+(g.decorativePortal[1]-a[1])*t[1]
  const u=Math.max(2.7,Math.min(L-2.7,raw)),p=[a[0]+u*t[0],a[1]+u*t[1]],score=dist(p,g.decorativePortal)
  if(!best||score<best.score)best={a,b,u,p,t,score,yaw:Math.atan2(-t[1],t[0])}
 }
 return best
}
export function decorativeWallSpans(g){
 const spans=[],portal=portalFrame(g)
 for(const border of g?.borders||[])for(let i=0;i<border.length-1;i++){
  const a=border[i],b=border[i+1],L=dist(a,b)
  const ranges=portal&&portal.a===a&&portal.b===b?[[0,portal.u-2.45],[portal.u+2.45,L]]:[[0,L]]
  for(const [lo,hi] of ranges){
   const n=Math.max(1,Math.ceil((hi-lo)/4))
   for(let j=0;j<n;j++){
    const p=a.map((v,k)=>v+(b[k]-v)*(lo+(hi-lo)*j/n)/L),q=a.map((v,k)=>v+(b[k]-v)*(lo+(hi-lo)*(j+1)/n)/L)
    if([p,q,p.map((v,k)=>(v+q[k])/2)].every(clear))spans.push([p,q])
   }
  }
 }
 return spans
}
export function groundsCollisions(c,g,{school=false}={}){
 if(!c.box)return
 for(const [a,b] of decorativeWallSpans(g)){
  const x=(a[0]+b[0])/2,z=(a[1]+b[1])/2,h=school?1.1:1.45
  c.box(x,grade(x,z)+h/2,z,dist(a,b),h,.25,Math.atan2(a[1]-b[1],b[0]-a[0]))
 }
 const f=portalFrame(g)
 if(f)c.box(f.p[0],grade(...f.p)+1,f.p[1],5,2,.28,f.yaw)
}
export function grounds(m,g,{high=true,school=false}={}){
 if(!g)return
 for(const patch of g.surfaces)groundSurface(m,patch.ring,patch.color,patch.height??.045)
 for(const [p,q] of decorativeWallSpans(g)){
    const H=school?1.1:.55
    segment(m,p,q,H,.24,school?0xb4ac96:0xc9bda7)
    segment(m,p,q,.11,.36,0xe2d9c8,H)
    if(!school){
     for(const t of [.25,.85])segment(m,p,q,.07,.06,0x394848,H+t)
     const bars=Math.ceil(dist(p,q)/(high?.42:.85))
     for(let k=0;k<bars;k++){
      const v=p.map((x,l)=>x+(q[l]-x)*(k+.5)/bars)
      m.box(v[0],grade(...v)+H+.49,v[1],.045,.83,.045,0x394848)
     }
    }
    const y=grade(...p)
    m.box(p[0],y+H*.5+.20,p[1],.46,H+.4,.46,0xcfc3ad)
    m.box(p[0],y+H+.43,p[1],.54,.12,.54,0xe4dccc)
   }
 // A closed decorative gate motif is not a working entrance. No surveyed
 // gate/access arrangement is encoded; these are stylized scenery only.
 const portal=portalFrame(g)
 if(portal){
  const {p,t,yaw}=portal
  const part=(u,h,w,hh,d,color)=>{
   const x=p[0]+u*t[0],z=p[1]+u*t[1]
   m.add(new T.BoxGeometry(w,hh,d).rotateY(yaw).translate(x,grade(x,z)+h,z),color)
  }
  for(const x of [-2.4,2.4]){
   part(x,1.2,.55,2.4,.55,0xd4c6ae)
   part(x,2.45,.68,.16,.68,0xeee4ce)
  }
  for(const h of [.35,1.15,2.0])part(0,h,4.3,.075,.12,0x354448)
  for(let x=-2.0;x<=2.0;x+=high?.35:.65)part(x,1.18,.065,1.9,.065,0x354448)
 }
 for(const [i,p] of (g.trees||[]).entries()){
  if(!clear(p))continue
  const y=grade(...p),h=3.5+(i%3)*.55
  m.rod([p[0],y,p[1]],[p[0],y+h,p[1]],.18,0x756047,.085,6)
  for(let j=0;j<(high?3:2);j++){
   const a=j*2.4,r=1.45+(i%3)*.14
   m.add(new T.IcosahedronGeometry(r,high?1:0).scale(1,.75,1).translate(p[0]+Math.cos(a)*.7,y+h+.2+(j%2)*.32,p[1]+Math.sin(a)*.7),[0x567345,0x7b9258,0x637d48][j])
  }
 }
 for(const p of (g.planters||[])){
  const y=grade(...p)
  m.box(p[0],y+.13,p[1],2.15,.26,1.15,0xc9bea8)
  for(let i=-1;i<=1;i++)m.add(new T.IcosahedronGeometry(.53,high?1:0).scale(1,.67,.8).translate(p[0]+i*.62,y+.53,p[1]),0x647c46)
 }
}

// Synthetic lot centers only: prevent generic boxes masking recognizable façades.
export const clearFallback=(p,g)=>!!g?.fallbackClear?.some(q=>dist(p,q)<.3)

// Small vertex-painted lettering keeps signs readable without texture fetches,
// canvas dependencies or additional draw calls. The facade frame is in world space.
const GLYPH={
 A:[14,17,17,31,17,17,17],B:[30,17,17,30,17,17,30],C:[14,17,16,16,16,17,14],
 D:[30,17,17,17,17,17,30],E:[31,16,16,30,16,16,31],F:[31,16,16,30,16,16,16],
 G:[14,17,16,23,17,17,14],H:[17,17,17,31,17,17,17],I:[31,4,4,4,4,4,31],K:[17,18,20,24,20,18,17],
 L:[16,16,16,16,16,16,31],M:[17,27,21,21,17,17,17],N:[17,25,21,19,17,17,17],O:[14,17,17,17,17,17,14],
 P:[30,17,17,30,16,16,16],R:[30,17,17,30,20,18,17],S:[15,16,16,14,1,1,30],T:[31,4,4,4,4,4,4],
 U:[17,17,17,17,17,17,14],V:[17,17,17,17,17,10,4],W:[17,17,17,21,21,21,10],Y:[17,17,10,4,4,4,4]
}
export function facadeLabel(m,f,y,text,width,height,color,offset=.19){
 const px=Math.min(width/(text.length*6),height/7),flip=f.t[0]*f.n[1]-f.t[1]*f.n[0]<0?-1:1
 for(let i=0;i<text.length;i++)for(let j=0;j<7;j++)for(let k=0;k<5;k++){
  if(!((GLYPH[text[i]]?.[j]||0)&(1<<(4-k))))continue
  const p=f.at(f.L*.5+flip*(i*6+k-(text.length*6-2)/2)*px,offset)
  m.add(new T.PlaneGeometry(px*.92,px*.92).rotateY(f.yaw).translate(p[0],y+(3-j)*px,p[1]),color)
 }
}
