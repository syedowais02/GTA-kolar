import {hillPedestrianOnly} from './hill-plan.js'
import {blocked} from './clearance.js'
import {prayerLane} from './passage.js'
import {rise,elevation} from './bridge.js'
import {cell,nearby,gap,dist,mix,route} from './roads.js'
const clamp=(v,n)=>Math.max(-n,Math.min(n,v))
const angle=(p,q)=>Math.atan2(p[0]-q[0],p[1]-q[1])
export const delta=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b))
export const home=[-29.6,9.1],station=[234,-546]
// Assisted braking looks ahead through bends. Straight roads have no
// cruise target. Speed follows the same engine model as manual driving.
function approachSpeed(p,path){
 let distance=0,limit=Infinity
 for(let i=0;i<path.length&&distance<45;i++){
  const q=path[i],next=path[i+1]
  distance+=dist(p,q)
  const turn=next?Math.abs(delta(angle(p,q),angle(q,next))):0
  if(!next||turn>.12){
   const corner=next?Math.max(3,5/turn):0
   limit=Math.min(limit,Math.sqrt(corner*corner+7*Math.max(0,distance-2.8)))
  }
  p=q
 }
 return limit
}

export class Driver {
 slope=0;braking=false
 // Game tuning in metres and seconds. Engine pull falls with speed,
 // and gravity follows the driven grade on every surface.
 accelerate(dt,k,limit){
  const v=Math.abs(this.speed),direction=Math.sign(this.speed)
  const braking=k.back&&this.speed>0||!k.back&&k.go&&this.speed<0
  const throttle=k.back?-1:k.go?1:0
  this.braking=!!braking
  if(braking){
   this.speed-=direction*Math.min(v,dt*6.4)
   return
  }
  const resistance=.29+.0036*v*v
  const gravity=9.81*this.slope
  if(!throttle){
   const coast=resistance+.54+.045*v+direction*gravity
   this.speed=direction*Math.max(0,v-dt*coast)
   return
  }
  const pull=throttle<0?2.1-.45*v:2.95/(1+.08*v)
  const drive=pull-resistance-throttle*gravity
  const steeringLoss=Math.abs(this.steer)*v*.16
  let acceleration=drive-steeringLoss
  if(throttle>0&&v>limit){
   this.braking=true
   acceleration=Math.min(acceleration,-Math.min(5.5,(v-limit)*4))
  }
  this.speed=throttle*Math.max(0,v+dt*acceleration)
 }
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
  let target=input,limit=Infinity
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
   limit=Math.min(approachSpeed(this.p,this.path),5/Math.max(.01,Math.abs(error)))
  }
  this.steer+=(target-this.steer)*(1-Math.exp(-dt*9))
  if(this.goal===prayerLane)limit=Math.min(limit,6)
  const roads=this.roads()
  this.accelerate(dt,k,limit)
  const v=Math.abs(this.speed)
  const yawRate=this.assist?1.8:Math.min(1.8,7.5/Math.max(1,v))
  const yaw=this.steer*Math.sign(this.speed)*Math.min(yawRate,v*.52)
  this.r+=yaw*dt
  const step=this.speed*dt
  const dx=-Math.sin(this.r)*step,dz=-Math.cos(this.r)*step
  const tryMove=(x,z)=>{
   if(Math.abs(x)+Math.abs(z)<1e-7)return false
   const q=[this.p[0]+x,this.p[1]+z]
   const onRoad=roads.some(s=>gap(q,s)<s.w/2)
   if(!onRoad&&hillPedestrianOnly(q))return false
   const h=elevation(q,this.height)
   if(Math.abs(h-this.height)>.6||blocked(q,h,onRoad))return false
   const distance=Math.hypot(x,z)
   const slope=clamp((h-this.height)*Math.sign(step)/distance,.12)
   this.slope+=(slope-this.slope)*(1-Math.exp(-distance/1.5))
   this.height=h;this.p=q;this.km+=distance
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
