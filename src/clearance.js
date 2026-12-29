import {treeIsland} from './circle.js'
import {busStandFootprint} from './busstand.js'
import {grade} from './antaragange.js'
import {width,height as bodyHeight} from './vehicle.js'
const radius=width/2
import {cell,gap,dist} from './roads.js'
import {localPoint,worshipOutline,dargah,masjid,frontagePoint} from './passage.js'

// Contact shapes are derived from visible building, prop and shoreline geometry.
export function createCollisionIndex(){
 const cells=new Map()
 function add(x1,z1,x2,z2,hit){
  const [a,b]=cell([x1-1,z1-1]),[c,d]=cell([x2+1,z2+1])
  for(let x=a;x<=c;x++)for(let z=b;z<=d;z++){
   const key=x+','+z
   if(!cells.has(key))cells.set(key,[])
   cells.get(key).push(hit)
  }
 }
 function blocked(p,h,onRoad){return cells.get(cell(p)+'')?.some(test=>test(p,h,onRoad))||false}
 function box(x,y,z,w,height,l,angle=0){
  const top=y+height/2,bottom=y-height/2
  const base=grade(x,z)
  if((top<base+.32&&(bottom>=base-.4||height<.5))||bottom>base+8)return
  const r=Math.hypot(w,l)/2,c=Math.cos(angle),s=Math.sin(angle)
  add(x-r,z-r,x+r,z+r,([u,v],h)=>{
   if(top<h+.29||bottom>h+bodyHeight)return false
   const a=Math.abs((u-x)*c-(v-z)*s)-w/2,b=Math.abs((u-x)*s+(v-z)*c)-l/2
   return a<radius&&b<radius&&Math.max(a,0)**2+Math.max(b,0)**2<radius**2
  })
 }
 function outline(ring,water=false){
  for(let i=0;i<ring.length;i++){
   const a=ring[i],b=ring[(i+1)%ring.length],length=dist(a,b)
   if(!length)continue
   const edge={a,b,length}
   add(Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[0],b[0]),Math.max(a[1],b[1]),
    (p,h,onRoad)=>!(water&&onRoad)&&gap(p,edge)<(water?.13:radius))
  }
 }
 return {box,outline,blocked,clear:()=>cells.clear()}
}
const fixed=createCollisionIndex()
export function obstacles(pilot=[],buildings=[],features=[]){
 fixed.clear()
 fixed.box(treeIsland[0],1.2,treeIsland[1],.62,2.4,.62)
 for(const [id,height,[ring]] of pilot)if(height!==null&&id!==worshipOutline&&id!=='osm:way/510645556')fixed.outline(ring)
 for(const [ring] of buildings)if(ring.every(pt=>Math.hypot(...pt)>500)&&!busStandFootprint(ring)&&![[1361,-680.1],[705,936.4]].some(pt=>dist(pt,ring[0])<.3))fixed.outline(ring)
 for(const [kind,ring] of features)if(kind==='water')fixed.outline(ring,true)
 for(const site of [dargah,masjid]){
  const [x,z]=frontagePoint(site,0,-site.depth/2)
  fixed.box(x,2,z,site.width*site.scale,4,site.depth*site.scale,site.angle)
 }
 for(const x of [-3.34,3.34])for(const z of [-3.34,3.34]){
  const [u,v]=localPoint(x,z)
  fixed.box(u,2,v,.91,4,.91)
 }
}
export let scenery=createCollisionIndex()
export function publishScenery(next){
 const old=scenery
 scenery=next
 return old
}
export const blocked=(p,h,onRoad)=>fixed.blocked(p,h,onRoad)||scenery.blocked(p,h,onRoad)
