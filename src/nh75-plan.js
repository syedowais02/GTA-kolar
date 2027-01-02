import layout from './nh75-layout.json' with {type:'json'}
import {dist,gap,mix,nearby} from './roads.js'
// Existing mapped NH75 carriageways in this study only. Lane count=2 on
// each carriageway. Plan geometry is source data; elevation/profile is visual
// estimate based on public Street View, not an engineering survey.
const key=(a,b)=>[a.join(','),b.join(',')].sort().join('|')
const segmentKeys=new Set(layout.mainSegments.map(([id,a,b])=>id+':'+key(a,b)))
export const nh75Main=s=>!!s.a&&!!s.b&&segmentKeys.has(s.id+':'+key(s.a,s.b))
export const nh75Viaduct=s=>layout.bridgeIds.includes(s.id)
const service=new Set(layout.serviceIds)
export const nh75Service=s=>!!s.a&&!!s.b&&service.has(s.id)&&Math.min(s.a[0],s.b[0])>=-2163&&Math.max(s.a[0],s.b[0])<=-1075
const crossings=new Set(['793000649','1049927585','1296582175','792452692','792452703'])
export const nh75Lower=s=>!!s.a&&!!s.b&&crossings.has(s.id)&&Math.min(s.a[0],s.b[0])>=-1505&&Math.max(s.a[0],s.b[0])<=-1380&&Math.max(s.a[1],s.b[1])<810
export const nh75FuelRoof=layout.fuelRoof
export const nh75Paths=[layout.north,layout.south]
export const nh75Segments=layout.mainSegments.map(([id,a,b])=>({id,a,b,w:7,length:dist(a,b),oneway:true,type:'trunk'}))
const levels=[[-2055,0],[-1940,.28],[-1770,1.58],[-1647,2.95],[-1464,6.45],[-1389,6.45],[-1210,1.30],[-1076,0]]
const smooth=t=>{const q=Math.max(0,Math.min(1,t));return q*q*(3-2*q)}
export function nh75Lift(x){
 for(let i=1;i<levels.length;i++)if(x<=levels[i][0]&&x>=levels[i-1][0]){
  const [a,h]=levels[i-1],[b,k]=levels[i];return h+(k-h)*smooth((x-a)/(b-a))
 }
 return 0
}
export function nh75Nearest(p){
 if(p[0]<-2060||p[0]>-1070||p[1]<625||p[1]>1015)return null
 let best=null,d=Infinity
 for(const s of nh75Segments){const q=gap(p,s);if(q<d){d=q;best=s}}
 return best?{s:best,d,lift:nh75Lift(p[0])}:null
}
export const nh75Reserved=(x,z)=>{
 if(x< -2165||x> -990||z<570||z>1115)return false
 const p=[x,z],q=nh75Nearest(p)
 // Remove only procedural buildings intruding on the photographed frontage,
 // embankment, or open grade-separated junction. Source roofs stay intact.
 if(q&&(q.d<10.8||(nh75Viaduct(q.s)&&q.d<25)))return true
 if(x>-1712&&x<-1670&&z>788&&z<836)return true
 return nearby(p,2).some(s=>(nh75Service(s)||nh75Lower(s))&&gap(p,s)<(s.id==='249318778'&&x>-1810&&x<-1450?20:13))
}
export function nh75Elevation(p,previous,base){
 const q=nh75Nearest(p);if(!q||q.d>5.2)return null
 const h=base+q.lift
 // At grade separation, a vehicle below the structure remains below.
 // A vehicle on the raised deck retains its deck layer while driving.
 return Math.abs(previous-h)<.75||q.lift<.60?h:null
}
