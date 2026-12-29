import * as T from 'three'
import {dist,mix} from './roads.js'
import {grade,terrainBase} from './antaragange.js'

// SHOP-024. Use the street-facing end of the selected model footprint.
// The crossing below the entrance landing is a local interpretation.
export const bankFace=[218.82,-365.08]
export const bankYaw=1.31024
const c=Math.cos(bankYaw),s=Math.sin(bankYaw)
const at=(u,v)=>[bankFace[0]+c*u+s*v,bankFace[1]-s*u+c*v]
export const underBank=at(0,4.15)
export function bankSign(scene){
 const canvas=document.createElement('canvas')
 canvas.width=1024;canvas.height=128
 const g=canvas.getContext('2d')
 g.fillStyle='#bc431e';g.fillRect(0,0,1024,128)
 g.textAlign='center';g.fillStyle='#fff6d7';g.font='bold 76px sans-serif'
 g.fillText('BANK',512,90)
 g.font='bold 43px sans-serif'
 g.fillText('ATM',140,79);g.fillText('KOLAR',870,79)
 const t=new T.CanvasTexture(canvas);t.colorSpace=T.SRGBColorSpace
 const board=new T.Mesh(new T.PlaneGeometry(8.8,1.1),new T.MeshBasicMaterial({map:t}))
 const [x,z]=at(0,1.02)
 board.rotation.y=bankYaw;board.position.set(x,5.26+terrainBase(...bankFace),z)
 scene.add(board)
}
export function bankStreet(p,box){
 if(dist(p,bankFace)>210)return
 const red=0x903d3e,green=0x295b44,white=0xf1dfc5,steel=0x45464a,glass=0x30404a
 function part(u,y,v,w,h,l,col,solid=false,pitch=0){
  const [x,z]=at(u,v)
  box(x,y+terrainBase(...bankFace),z,w,h,l,col,bankYaw,pitch,solid)
 }
 part(0,5.65,.13,14.8,12.8,.39,white,true)
 // Extend the plinth to the lowered lane without widening the supports.
 part(0,-1.86,.1,14.8,3.35,.39,0xa4937c)
 part(0,1,.43,14.73,3.5,.28,glass)
 for(const side of [-1,1]){
  part(side*5.75,7.12,.49,3.26,9.97,.63,red)
  for(const y of [6.6,9.8]){
   part(side*5.72,y,.83,1.19,1.38,.08,white)
   part(side*5.72,y,.9,.99,1.17,.07,glass)
  }
 }
 part(4.57,7.12,.86,2.52,9.7,.23,green)
 for(let i=0;i<3;i++){
  const y=3.63+i*3.15
  part(0,y+.99,.62,8.9,.31,1.14,white)
  for(const u of [-2.34,.12,2.37,4.62]){
   part(u,y,.99,1.85,1.59,.08,glass)
   part(u,y,1.06,.056,1.6,.06,0xaaa59b)
  }
  if(i)for(const dy of [-.84,-.55])part(-.4,y+dy,1.15,7.55,.07,.08,steel)
 }
 part(0,12.17,0,8.49,.38,1.4,white)
 part(0,5.26,.86,8.94,1.15,.27,0xb74420)
 // From the showroom side the ground rises to the walkway. Avoid posts
 // in the service lane underneath, including on the angled approach.
 part(0,2.05,5.15,5.25,.26,10.3,0xc2ac96,true)
 for(const k of [-1,1]){
  part(k*2.54,2.78,5.12,.17,.16,10.28,white,true)
  for(let i=0;i<=24;i++)part(k*2.54,2.49,.4+i*.4,.085,.6,.085,white)
  part(k*2.45,3.3,.99,.31,2.61,.48,white,true)
  part(k*2.47,.98,9.8,.33,2,.54,0xb3967d,true)
  part(k*2.48,1.79,11.97,.066,.075,4,steel,true,.56)
 }
 for(let j=0;j<12;j++){
  const h=2.18*(12-j)/12
  part(0,h/2-.31,10.44+j*.28,5.18,h+.62,.287,0xd0b49b,true)
 }
 // Retaining edge between MB Road and the lower lorry stand. Leave
 // the fork, bank stairs and signal approach clear.
 const path=[[204.5,-300.7],[240.8,-370.8],[276.7,-441.4]]
 for(let i=1;i<path.length;i++){
  const a=path[i-1],b=path[i],n=Math.ceil(dist(a,b)/2),r=Math.atan2(b[0]-a[0],b[1]-a[1])
  for(let j=0;j<n;j++){
   const [x,z]=mix(a,b,(j+.5)/n),u=x+4.9*Math.cos(r),v=z-4.9*Math.sin(r)
   if(z< -389||dist([u,v],at(0,12))<5)continue
   const h=grade(u,v),top=terrainBase(u,v),l=dist(a,b)/n
   box(u,(h+top)*.5+.04,v,.37,.48+top-h,l+.03,0x97674e,r)
   box(u,top+.29,v,.43,.08,l+.02,0xbc937a,r,0,false)
  }
 }
}
