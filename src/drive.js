import {blocked} from './clearance.js'
import {prayerLane} from './passage.js'
import {rise,elevation} from './bridge.js'
import {cell,nearby,gap,dist,mix,route} from './roads.js'
const clamp=(v,n)=>Math.max(-n,Math.min(n,v))
const angle=(p,q)=>Math.atan2(p[0]-q[0],p[1]-q[1])
export const delta=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b))
export const home=[-29.6,9.1],station=[234,-546]
export class Driver {
 height=rise(home);p=home;r=-1.27;speed=0;steer=0;assist=true;path=[];km=0
 plan(to){
  this.goal=to
  this.path=route(this.p,to)
  this.end=this.path.at(-1)
  this.align=this.speed===0
  this.advance()
 }
 roads(){
  const key=cell(this.p)+''
  if(this.key!==key){this.local=nearby(this.p);this.key=key}
  return this.local
 }
 advance(){
  while(this.path.length>1 && dist(this.p,this.path[0])<2.4)this.path.shift()
 }
 get remaining(){
  return this.path.reduce((d,q,i)=>d+dist(i?this.path[i-1]:this.p,q),0)
 }
 step(dt,k){
  const input=Number(!!k.left)-Number(!!k.right)
  if(input||k.back){this.assist=false;this.align=false}
  this.advance()
  let target=input,limit=14
  if(this.assist){
   let ahead=2.5+Math.abs(this.speed)*.44,point=this.p
   for(const next of this.path){
    const d=dist(point,next)
    if(d>ahead){point=mix(point,next,ahead/d);break}
    point=next;ahead-=d
   }
   const error=delta(angle(this.p,point),this.r)
   if(this.align&&Math.abs(error)>.12){
    if(k.go)this.r+=clamp(error,2.1*dt)
    return false
   }
   this.align=false
   target=clamp(error*2,1)
   limit=Math.min(14/(1+Math.abs(error)*3),Math.sqrt(8*dist(this.p,this.end)))
  }
  this.steer+=(target-this.steer)*(1-Math.exp(-dt*9))
  if(this.goal===prayerLane)limit=Math.min(limit,6)
  if(this.onShoulder)limit=Math.min(limit,5)
  const desired=k.back?(this.speed>.1?0:-4):k.go?limit:0
  this.speed+=clamp(desired-this.speed,dt*(k.back?9:k.go?5:3.4))
  const yaw=this.steer*Math.sign(this.speed)*Math.min(1.8,Math.abs(this.speed)*.52)
  this.r+=yaw*dt
  const step=this.speed*dt
  const dx=-Math.sin(this.r)*step,dz=-Math.cos(this.r)*step
  const roads=this.roads()
  const tryMove=(x,z)=>{
   if(Math.abs(x)+Math.abs(z)<1e-7)return false
   const q=[this.p[0]+x,this.p[1]+z]
   const onRoad=roads.some(s=>gap(q,s)<s.w/2)
   const h=elevation(q,this.height)
   if(Math.abs(h-this.height)>.6||blocked(q,h,onRoad))return false
   this.onShoulder=!onRoad
   this.height=h;this.p=q;this.km+=Math.hypot(x,z)
   return true
  }
  if(Math.abs(step)>1e-7&&!tryMove(dx,dz)){
   // Slide along walls rather than cancelling forward motion on a glancing contact.
   if(tryMove(dx,0)||tryMove(0,dz))this.speed*=.93
   else {this.speed=0;if(this.assist)this.align=true}
  }
  if(!this.goal)return false
  return dist(this.p,this.end)<3 && dist(this.p,this.goal)<23
 }
}
