// Run with node tools/mission1.mjs /path/to/KOLAR_M1_EVIDENCE
import fs from 'node:fs'
import {init,nearby,gap,dist,mix,route} from '../src/roads.js'
import {home,station} from '../src/drive.js'
const read=file=>JSON.parse(fs.readFileSync(file))
const [roads]=read('public/kolar.json')
init(roads)
const path=[home,...route(home,station)]
const pilot=new Map(read('public/pilot/buildings.json').map(b=>[b[0],b]))
const terminal=new Set(read('public/landmarks/ksrtc-layout.json').buildings.map(b=>b.id))
const round=n=>Math.round(n*100)/100
const project=([lon,lat])=>[round((lon-78.12648)*108300),round((13.1322-lat)*111200)]
function position([x,z]){
 let m=0,best=Infinity,result
 for(let i=1;i<path.length;i++){
  const a=path[i-1],b=path[i],l=dist(a,b),dx=(b[0]-a[0])/l,dz=(b[1]-a[1])/l
  const t=Math.max(0,Math.min(l,(x-a[0])*dx+(z-a[1])*dz))
  const q=mix(a,b,t/l),d=dist([x,z],q)
  if(d<best){
   best=d
   result={m:m+t,side:(z-q[1])*dx-(x-q[0])*dz>0?'right':'left',d,q}
  }
  m+=l
 }
 return result
}
const buildings=[],walls=[]
const source=process.argv[2]
for(const f of read(source+'/geometry/roof-selected-odbl.geojson').features){
 const {source_id:id,height_m_model:h,review_only}=f.properties
 if(review_only||terminal.has(id)||!h)continue
 const b=pilot.get(id)??[id,h,[f.geometry.coordinates[0].slice(0,-1).map(project)]]
 if(!b[1])continue
 const ring=b[2][0]
 if(!pilot.has(id)){
  if(ring.some((a,i)=>{
   const b=ring[(i+1)%ring.length]
   return Array.from({length:21},(_,j)=>mix(a,b,j/20)).some(p=>nearby(p).some(s=>gap(p,s)<s.w/2+.45))
  }))continue
  buildings.push(b)
 }
 if(b[1]<3)continue
 for(let i=0;i<ring.length;i++){
  const a=ring[i],b=ring[(i+1)%ring.length],l=dist(a,b)
  if(l<3.1)continue
  const n=Math.max(1,Math.floor(l/4.5))
  for(let j=0;j<n;j++){
   const p=mix(a,b,(j+.5)/n),{m,d,side,q}=position(p)
   if(m<95||m>790||d>34)continue
   let yaw=Math.atan2(a[1]-b[1],b[0]-a[0])
   const facing=((q[0]-p[0])*Math.sin(yaw)+(q[1]-p[1])*Math.cos(yaw))/d
   if(Math.abs(facing)<.65)continue
   if(facing<0)yaw+=Math.PI
   if(ring.some(v=>(v[0]-p[0])*Math.sin(yaw)+(v[1]-p[1])*Math.cos(yaw)>.25))continue
   walls.push({p,yaw,width:round(l/n),m,d,side,id})
  }
 }
}
const labels={restaurant:'RESTAURANT',indian_restaurant:'MEALS',shopping:'GENERAL STORE',hardware_store:'HARDWARE',financial_service:'FINANCE',clinic:'CLINIC',pharmacy:'MEDICAL STORE',atm:'ATM',bank:'BANK',florist:'FLOWERS',lodge:'LODGE',bank_or_credit_union:'BANK',agricultural_service:'AGRI SUPPLIES',credit_union:'CREDIT SOCIETY',property_management:'PROPERTY OFFICE'}
const rows=fs.readFileSync(source+'/shop-sequence.csv','utf8').trim().split(/\r?\n/).slice(1)
const fronts=[]
for(const row of rows){
 const [ref,,m,side,d,,,scope,category]=row.split(',')
 if(!labels[category]||!['left','right'].includes(side)||+d>30||+m<95||+m>790)continue
 if(fronts.some(f=>f.side===side&&Math.abs(f.metres-m)<3))continue
 const score=w=>Math.hypot(w.m-m,(w.d-d)*.65)
 const w=walls.filter(w=>w.side===side&&Math.abs(w.m-m)<14&&score(w)<16&&!fronts.some(f=>dist(f.p,w.p)<(f.width+w.width)/2-.05)).sort((a,b)=>score(a)-score(b))[0]
 if(!w)continue
 fronts.push({ref,metres:+m,side,label:labels[category],building:w.id,p:w.p.map(round),yaw:+w.yaw.toFixed(5),width:w.width})
}
// Fit low kerbs halfway between paired SH99 lines, splitting at every crossing.
const median=[]
const reverse=roads.find(r=>r[4]==='792443180')[1]
for(let i=1;i<path.length;i++){
 const a=path[i-1],b=path[i],length=dist(a,b)
 if(a[0]<110||a[0]>334)continue
 const n=Math.ceil(length/1.45)
 let prev
 for(let j=0;j<=n;j++){
  const p=mix(a,b,j/n)
  let best=Infinity,q
  for(let k=1;k<reverse.length;k++){
   const c=reverse[k-1],d=reverse[k],l=dist(c,d)
   const t=((p[0]-c[0])*(d[0]-c[0])+(p[1]-c[1])*(d[1]-c[1]))/(l*l)
   const point=mix(c,d,Math.max(0,Math.min(1,t)))
   if(dist(p,point)<best){best=dist(p,point);q=point}
  }
  const center=mix(p,q,.5).map(round)
  if(best>12||nearby(center).some(s=>gap(center,s)<s.w/2+(['133159111','792443180'].includes(s.id)?.7:3))){
   prev=null
   continue
  }
  if(prev&&dist(prev,center)<2)median.push([prev,center])
  prev=center
 }
}
console.log({buildings:buildings.length,fronts:fronts.length,median:median.length})
fs.writeFileSync('public/mission1/street.json',JSON.stringify({buildings,fronts,median})+'\n')
