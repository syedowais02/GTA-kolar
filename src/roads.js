export const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
const graph=new Map(),grid=new Map()
export const cell=p=>p.map(v=>Math.floor(v/64))
export function nearby(p,r=1){
 const [x,z]=cell(p),out=new Set()
 for(let i=x-r;i<=x+r;i++)for(let j=z-r;j<=z+r;j++)
 for(const s of grid.get([i,j]+'')||[])out.add(s)
 return [...out]
}
export function init(roads){
 function link(a,b){
 if(!graph.has(a+''))graph.set(a+'',{p:a,links:[]})
 graph.get(a+'').links.push([b+'',dist(a,b)])
 }
 for(const [type,points,w,source,id,name,oneway] of roads)for(let i=1;i<points.length;i++){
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
 return dist(p,mix(a,b,Math.max(0,Math.min(1,t))))
}
export function route(p,target){
 // Seed both ends of the actual road under the auto. A nearby node
 // on the other side of a median can belong to a different street.
 let segment,best=Infinity
 for(const s of nearby(p)){
  const d=gap(p,s)
  if(d<best){segment=s;best=d}
 }
 if(!segment)return [p]
 const {a,b}=segment
 const prev=new Map(),cost=new Map([[a+'',dist(p,a)],[b+'',dist(p,b)]]),q=new Set(cost.keys())
 let end=a+''
 while(q.size){
 let u
 for(const k of q)if(u===undefined||cost.get(k)<cost.get(u))u=k
 q.delete(u)
 if(dist(graph.get(u).p,target)<dist(graph.get(end).p,target))end=u
 for(const [k,d] of graph.get(u).links)if(cost.get(u)+d<(cost.get(k)??Infinity)){
 cost.set(k,cost.get(u)+d);prev.set(k,u);q.add(k)
 }
 }
 const path=[]
 for(let k=end;k;k=prev.get(k))path.unshift(graph.get(k).p)
 return path
}
