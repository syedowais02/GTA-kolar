import {slopeRegions} from './antaragange.js'
import * as T from 'three'
import {dist,gap,mix} from './roads.js'
// Antaragange Road OSM 792828021, tunnel=yes/layer=-1. Connected
// segments from 40006691 / 792828022. Geometry follows OSM; depth and
// retaining wall/portal dimensions are illustrative, not surveyed.
export const tunnelWest=[-584.2,-614],tunnelEast=[-568.9,-613.4]
export const tunnelCenter=mix(tunnelWest,tunnelEast,.5)
export const tunnelStart=[-543.5,-611.2],tunnelEnd=[-596.1,-614.4]
const path=[tunnelEnd,tunnelWest,tunnelEast,tunnelStart]
const spans=path.slice(1).map((b,i)=>({a:path[i],b,length:dist(path[i],b),i}))
const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)}
const depth=-3.25
const widths=[6.2,5.5,5.5]
// Railway 1296006604 intersects the mapped tunnel near this point. The
// embankment is a modest visual estimate; no measured rail elevations.
// Ease back to grade before the separate residential crossing 495844895
// (~243 m down track), so its existing drivable road is not obstructed.
export const railCrossing=[-579.7,-613.82],railDeckHalfSpan=6.2,railLift=1.25
const railLen=Math.hypot(65.6,175.6)
const railX=65.6/railLen,railZ=175.6/railLen
const railAngle=Math.atan2(railX,railZ)
export function railChainage([x,z]){
 return (x-railCrossing[0])*railX+(z-railCrossing[1])*railZ
}
export function railElevation(p){
 const d=railChainage(p)
 if(Math.abs((p[0]-railCrossing[0])*railZ-(p[1]-railCrossing[1])*railX)>40)return 0
 return railLift*smooth((d+175)/130)*(1-smooth((d-130)/90))
}
const offset=(p,theta,d)=>[p[0]+Math.cos(theta)*d,p[1]-Math.sin(theta)*d]
const angle=(a,b)=>Math.atan2(b[0]-a[0],b[1]-a[1])
function hAt(i,t){return i===0?depth*smooth(t):i===1?depth:depth*(1-smooth(t))}
export function underpassDepth(p){
 if(dist(p,tunnelCenter)>45)return null
 let best=null,d=Infinity
 for(const span of spans){
  const q=gap(p,span)
  if(q<d){d=q;best=span}
 }
 if(!best||d>widths[best.i]/2+.65)return null
 const {a,b,length,i}=best
 const t=((p[0]-a[0])*(b[0]-a[0])+(p[1]-a[1])*(b[1]-a[1]))/length**2
 if((i===0&&t< -1e-9)||(i===2&&t>1+1e-9))return null
 return hAt(i,Math.max(0,Math.min(1,t)))||0
}
export function isUnderpassSegment(s){
 return spans.some(t=>(dist(t.a,s.a)<.08&&dist(t.b,s.b)<.08)||(dist(t.b,s.a)<.08&&dist(t.a,s.b)<.08))
}
const rims=[[],[]]
for(let i=0;i<path.length;i++){
 const a=path[Math.max(0,i-1)],b=path[Math.min(path.length-1,i+1)],r=angle(a,b)
 rims[0].push(offset(path[i],r,4.15));rims[1].push(offset(path[i],r,-4.15))
}
const cut=rims[0].concat([...rims[1]].reverse())
const bounds={x1:Math.min(...cut.map(p=>p[0]))-1,x2:Math.max(...cut.map(p=>p[0]))+1,z1:Math.min(...cut.map(p=>p[1]))-1,z2:Math.max(...cut.map(p=>p[1]))+1}
// The ground surface is truly cut out around the trench. No flat quad
// obscures the lower asphalt or bisects the car.
export function tunnelGround(scene){
 const {x1,x2,z1,z2}=bounds
 const ring=[[x1,z1],[x2,z1],[x2,z2],[x1,z2]]
 const xy=r=>r.map(([x,z])=>new T.Vector2(x,-z))
 const shape=new T.Shape(xy(ring));shape.holes.push(new T.Path(xy(cut)))
 const geom=new T.ShapeGeometry(shape);geom.rotateX(-Math.PI/2);geom.translate(0,-.025,0)
 const mesh=new T.Mesh(geom,new T.MeshLambertMaterial({color:0xa36e49,side:T.DoubleSide}));mesh.receiveShadow=true;scene.add(mesh)
 return mesh
}
export function buildGround(p,box,patch){
 const [x,z]=p,lo=x-300,hi=x+300,bottom=z-300,top=z+300
 const {x1,x2,z1,z2}=bounds
 function rawSlab(a,b,c,d){if(b>a&&d>c)box((a+b)/2,-.25,(c+d)/2,b-a,.45,d-c,0xa36e49,0,0,false,-1)}
 function slab(a,b,c,d,i=0){
  if(b<=a||d<=c)return
  if(i>=slopeRegions.length){rawSlab(a,b,c,d);return}
  const [sa,sb,sc,sd]=slopeRegions[i]
  const u=Math.max(a,sa),v=Math.min(b,sb),w=Math.max(c,sc),q=Math.min(d,sd)
  if(u>=v||w>=q){slab(a,b,c,d,i+1);return}
  slab(a,u,c,d,i+1);slab(v,b,c,d,i+1)
  slab(u,v,c,w,i+1);slab(u,v,q,d,i+1)
 }
 const use=x1>lo&&x2<hi&&z1>bottom&&z2<top
 patch.visible=use
 if(!use){slab(lo,hi,bottom,top);return}
 slab(lo,x1,bottom,top);slab(x2,hi,bottom,top);slab(x1,x2,bottom,z1);slab(x1,x2,z2,top)
}
export function buildUnderpass(p,box){
 if(dist(p,tunnelCenter)>245)return
 const level=railElevation(railCrossing)
 const roofBottom=level-.65
 for(const {a,b,length,i} of spans){
  const r=angle(a,b),n=Math.ceil(length/1.7),w=widths[i],d=length/n
  for(let j=0;j<n;j++){
   const t0=j/n,t1=(j+1)/n,q=mix(a,b,(t0+t1)/2),y0=hAt(i,t0),y1=hAt(i,t1),y=(y0+y1)/2
   const pitch=-Math.atan2(y1-y0,d),len=Math.hypot(d,y1-y0)
   // The floor fills the cut, the retaining walls follow the portal
   // grade and remain out of the traffic lanes.
   box(q[0],y-.12,q[1],8.24,.24,len+.08,0xb0a69a,r,pitch,false)
   box(q[0],y+.008,q[1],w,.035,len+.08,0x585556,r,pitch,false,w)
   for(const k of [-1,1]){
    const [x,z]=offset(q,r,k*(w/2+.11))
    box(x,y+.075,z,.22,.15,len+.07,0xb69f7f,r,pitch,false)
    if(i===1||j>0&&j<n-1||i===0&&j>0||i===2&&j<n-1){
     const [u,v]=offset(q,r,k*3.87)
     const wallTop=i===1?roofBottom:.78
     const wallHeight=wallTop-y
     box(u,y+wallHeight/2,v,.55,wallHeight,d+.11,0xcab9a5,r)
     if(i!==1)box(u,.79,v,.68,.14,d+.11,0xe6dcc7,r)
    }
    const [lx,lz]=offset(q,r,k*(w/2-.2))
    box(lx,y+.032,lz,.07,.009,len+.02,0xe3d8ac,r,pitch,false)
   }
   if(j%4<2)box(q[0],y+.033,q[1],.095,.008,len,0xf2e6b9,r,pitch,false)
  }
 }
 const r=angle(tunnelWest,tunnelEast),l=dist(tunnelWest,tunnelEast)
 // The roof remains over the cut and supports the elevated bridge slab
 // aligned with the actual crossing railway. Road floor/grade is unchanged.
 box(tunnelCenter[0],level-.4,tunnelCenter[1],8.3,.5,l,0xa49a8d,r,0,false)
 box(railCrossing[0],level-.21,railCrossing[1],4.5,.35,railDeckHalfSpan*2,
  0x918a82,railAngle,0,false)
 for(const end of [tunnelWest,tunnelEast]){
  box(end[0],level-.13,end[1],8.65,.75,.76,0xc9b7a2,r,0,false)
  for(const k of [-1,1]){
   const [x,z]=offset(end,r,k*3.87)
   const pillarTop=level-.505
   box(x,(depth+pillarTop)/2,z,.65,pillarTop-depth,.8,0xbcad9a,r)
  }
 }
 for(const t of [.22,.5,.78]){
  const q=mix(tunnelWest,tunnelEast,t)
  for(const k of [-1,1]){
   const [x,z]=offset(q,r,k*3.46)
   box(x,level-.8,z,.17,.11,.8,0xfad78c,r,0,false)
  }
 }
}
export function tunnelReserved(x,z){return dist([x,z],tunnelCenter)<40&&spans.some(a=>gap([x,z],a)<10)}
