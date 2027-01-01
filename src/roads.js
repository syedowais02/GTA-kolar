export const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
const graph=new Map(),grid=new Map()
export const cell=p=>p.map(v=>Math.floor(v/64))
const neighbourhoods=new Map()
export function nearby(p,r=1){
 const [x,z]=cell(p),key=x+","+z+","+r
 // Some callers sort their results. Keep the cached order immutable.
 if(neighbourhoods.has(key))return neighbourhoods.get(key).slice()
 const out=new Set()
 for(let i=x-r;i<=x+r;i++)for(let j=z-r;j<=z+r;j++)
 for(const s of grid.get([i,j]+'')||[])out.add(s)
 const result=[...out]
 if(neighbourhoods.size>=256)neighbourhoods.delete(neighbourhoods.keys().next().value)
 neighbourhoods.set(key,result)
 return result.slice()
}
// Source way 792961353 is mapped as a service road, but resident
// clarifies it is an internal cemetery footpath. Retain raw source in data
// while excluding it from all vehicle routing and road geometry.
export const isVehicleRoad=r=>r[4]!=='792961353'
export function init(roads){
 // Estimated bends from the tank yard references. Preserve every junction
 // and the narrow passage under the bank. The minimap uses this array too.
 const service=roads.find(r=>r[4]==='792925957')
 if(service&&service[1].length===6){
  const [join,,yard,cross,turn,fork]=service[1]
  service[1]=[join,[247.6,-422],[237.6,-402],[228.8,-380],[222.9,-364],
   [212.1,-344],[204.4,-329.3],[192,-306],[184.2,-292],yard,cross,turn,fork]
 }
 neighbourhoods.clear()
 graph.clear();grid.clear()
 function link(a,b){
 if(!graph.has(a+''))graph.set(a+'',{p:a,links:[]})
 graph.get(a+'').links.push([b+'',dist(a,b)])
 }
 for(const [type,points,w,source,id,name,oneway] of roads.filter(isVehicleRoad))for(let i=1;i<points.length;i++){
 const a=points[i-1],b=points[i],length=dist(a,b)
 if(!length)continue
 link(a,b);link(b,a)
 const s={a,b,w,source,id,name,oneway,type,length,angle:Math.atan2(b[0]-a[0],b[1]-a[1])}
 for(let t=0;t<=Math.ceil(length/30);t++){
 const key=cell(mix(a,b,t/Math.ceil(length/30)))+''
 if(!grid.has(key))grid.set(key,new Set())
 grid.get(key).add(s)
 }
 }
}
export const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t)
export function gap(p,{a,b,length}){
 const t=((p[0]-a[0])*(b[0]-a[0])+(p[1]-a[1])*(b[1]-a[1]))/(length*length)
 const u=Math.max(0,Math.min(1,t))
 return Math.hypot(p[0]-(a[0]+(b[0]-a[0])*u),p[1]-(a[1]+(b[1]-a[1])*u))
}
// Dijkstra frontier: a binary min-heap instead of a linear Set scan. Tie
// order follows insertion order, so equal-cost routes stay deterministic.
class MinHeap{
 data=[]
 less(a,b){return a.cost<b.cost||(a.cost===b.cost&&a.order<b.order)}
 push(entry){const a=this.data;let i=a.length;a.push(entry);while(i){const p=(i-1)>>1;if(!this.less(a[i],a[p]))break;[a[i],a[p]]=[a[p],a[i]];i=p}}
 pop(){const a=this.data,top=a[0],last=a.pop();if(a.length){a[0]=last;let i=0;while(true){const l=i*2+1,r=l+1;let next=i;if(l<a.length&&this.less(a[l],a[next]))next=l;if(r<a.length&&this.less(a[r],a[next]))next=r;if(next===i)break;[a[i],a[next]]=[a[next],a[i]];i=next}}return top}
 get size(){return this.data.length}
}
export function route(p,target){
 // Seed both ends of the actual road under the auto. A nearby node on the
 // other side of a median can belong to a different street.
 let segment,best=Infinity
 for(const s of nearby(p)){const d=gap(p,s);if(d<best){segment=s;best=d}}
 if(!segment)return [p]
 const {a,b}=segment,prev=new Map(),cost=new Map(),order=new Map(),q=new MinHeap()
 let serial=0,end=a+'',closest=dist(a,target)
 function queue(k,d){if(!order.has(k))order.set(k,serial++);cost.set(k,d);q.push({k,cost:d,order:order.get(k)})}
 queue(a+'',dist(p,a));queue(b+'',dist(p,b))
 while(q.size){
  const {k:u,cost:d}=q.pop();if(cost.get(u)!==d)continue
  const node=graph.get(u),targetDistance=dist(node.p,target)
  if(targetDistance<closest){end=u;closest=targetDistance;if(closest===0)break}
  for(const [k,w] of node.links)if(d+w<(cost.get(k)??Infinity)){prev.set(k,u);queue(k,d+w)}
 }
 const path=[]
 for(let k=end;k;k=prev.get(k))path.push(graph.get(k).p)
 return path.reverse()
}
