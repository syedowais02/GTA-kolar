import {dist,mix} from './roads.js'
import {grade} from './antaragange.js'

// Midway between the two SH99 carriageways. Width and ends are illustrative.
export const median=[[18,-14.2,1.6],[23,-16.85,3.6],[34,-22.95,3.5],[40,-26.1,1.2],[51,-32.25,1],[58,-36.2,1],[69,-43,1],[87,-55.8,1],[94,-61.3,1],[108,-75.2,1]]
export function divider(p,box){
 if(dist(p,[62,-39])>220)return
 // Paired lights on the narrow strip, with painted bases.
 for(const [x,z] of [median[4],median[6]]){
  box(x,4.66+grade(x,z),z,.14,8.8,.14,0x9c9b91)
  for(let j=0;j<4;j++)box(x,.55+j*.35+grade(x,z),z,.21,.35,.21,j%2?0x373738:0xe5aa39)
  for(const sign of [-1,1]){
   box(x+sign*.49,9+grade(x,z),z+sign*.77,.08,.08,1.89,0x8c8e86,.568,-sign*.24)
   box(x+sign*.98,9.2+grade(x,z),z+sign*1.54,.39,.13,.9,0x4e5356,.568)
   box(x+sign*.98,9.12+grade(x,z),z+sign*1.54,.33,.05,.8,0xffebbd,.568)
  }
 }
 let stripe=0
 for(let i=1;i<median.length;i++){
  const a=median[i-1],b=median[i],len=dist(a,b),n=Math.ceil(len/1.15)
  const r=Math.atan2(b[0]-a[0],b[1]-a[1]),c=Math.cos(r),s=Math.sin(r)
  const step=len/n
  for(let j=0;j<n;j++){
   const [x,z,width]=mix(a,b,(j+.5)/n)
   const paint=stripe++%2?0x353332:0xd6a449
   function part(u,y,w,h,l,color,solid=false){
    box(x+c*u,y+grade(x,z),z-s*u,w,h,l,color,r,0,solid)
   }
   part(0,.011,i<5?7.3:5.4,.014,step+.23,0x625d58)
   part(0,.18,width-.28,.31,step+.045,width>2?0x858148:0xae9066)
   for(const side of [-1,1]){
    const edge=side*(width/2-.095)
    part(edge,.22,.205,.41,step+.045,paint,true)
    part(edge,.435,.21,.024,step+.03,0xb9aa88)
    if(width>1.6){
     part(edge,.765,.044,.69,.045,0x564b40)
     for(const y of [.52,1.1])part(edge,y,.045,.045,step+.06,0x57473b)
     for(const v of [-.4,-.2,.2,.4])box(x+c*edge+s*v,.81+grade(x,z),z-s*edge+c*v,.023,.56,.023,0x564b40,r,0,false)
    }
   }
   if((i===1&&j===0)||(i===median.length-1&&j===n-1))part(0,.22,width,.4,step,paint,true)
  }
 }
}
