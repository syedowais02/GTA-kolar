import * as T from 'three'
import {grade} from './antaragange.js'
import {dist,nearby,gap} from './roads.js'
import {modelParts} from './model-parts.js'
// Source roof: Overture Maps / Google Open Buildings 2024. Facade observed
// in two public April/August 2021 photographs; no interior or access model.
const C={wall:0xd8cbb6,trim:0xe4dbc9,shadow:0xb4a28a,glass:0x394d63,white:0xf4e9ce,wood:0x805436,roof:0xb97855,iron:0x393936,stone:0x9d9582,base:0xa9a8a1}
const center=[1041.175,-923.0435],t=[.998228,-.059509],n=[.059509,.998228]
const yaw=Math.atan2(-t[1],t[0])
const at=(u,v)=>[center[0]+u*t[0]+v*n[0],center[1]+u*t[1]+v*n[1]]
const coords=(p)=>[(p[0]-center[0])*t[0]+(p[1]-center[1])*t[1],(p[0]-center[0])*n[0]+(p[1]-center[1])*n[1]]
const inside=([x,z],r)=>{let hit=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const a=r[i],b=r[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])hit=!hit}return hit}
const point=(a,b,q)=>[a[0]+(b[0]-a[0])*q,a[1]+(b[1]-a[1])*q]
const roadClear=(p,pad=.4)=>nearby(p).every(s=>gap(p,s)>s.w/2+pad)
const apronRing=[at(-6.8,-7.1),at(6.8,-7.1),at(6.8,.05),at(-6.8,.05)]
const trees=[[8.7,-5.4],[-8.9,-1.4]]
export const immaculateBuildings=layout=>layout?[[layout.sourceId,layout.heightM,[layout.ring]]]:[]
export function immaculateReserved(x,z,layout){if(!layout)return false;const [u,v]=coords([x,z]);return inside([x,z],layout.ring)||(u>=-9.7&&u<=9.7&&v>-12.1&&v<2)}
export function immaculateCanopyClear(layout){return p=>!layout||!inside(p,layout.ring)&&!inside(p,apronRing)}
// Short garden-wall depiction facing MB Road. Wall spans follow the street
// frontage; gap merely represents the visible architectural portal.
export function immaculateWallPlan(){
 const rows=[]
 for(const [a,b] of [[-9.3,-3.3],[3.3,9.3]]){
  const p=at(a,-11.0+(a+9.3)*-.155),q=at(b,-11.0+(b+9.3)*-.155)
  const span=dist(p,q),count=Math.ceil(span/1.2)
  for(let j=0;j<count;j++){const i=point(p,q,j/count),k=point(p,q,(j+1)/count),mid=point(i,k,.5);if([i,k,mid].every(x=>roadClear(x,.6)))rows.push({a:i,b:k})}
 }
 return rows
}
function extrude(m,r,y,h,col){const shape=new T.Shape(r.map(([x,z])=>new T.Vector2(x,-z)));m.add(new T.ExtrudeGeometry(shape,{depth:h,bevelEnabled:false}).rotateX(-Math.PI/2).translate(0,y,0),col)}
export function immaculateLandmark(layout,{high=true}={}){
 const m=modelParts(),root=new T.Group(),base=grade(...at(0,8));root.name='Immaculate Heart of Mary Church'
 const pos=(u,y,v)=>{const p=at(u,v);return [p[0],base+y,p[1]]}
 const box=(u,y,v,w,h,d,col)=>{const p=pos(u,y,v);m.add(new T.BoxGeometry(w,h,d).rotateY(yaw).translate(...p),col)}
 function rod(a,b,r,col,r2=r,s=6){m.rod(pos(...a),pos(...b),r,col,r2,s)}
 function plane(pts,col){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pts.flatMap(p=>pos(...p)),3));g.computeVertexNormals();m.add(g,col)}
 function quad(a,b,c,d,col){plane([a,b,c,a,c,d],col)}
 function pointed(u,y,v,w,h,col){
  // Gothic pointed arch: narrow rectangular lower part; two curved pointed
  // shoulders with straight ridge on upper third; opaque colored glazing.
  const hw=w/2, spring=y+h*.56
  const outline=[[u-hw,y],[u+hw,y],[u+hw,spring]]
  for(let i=1;i<=6;i++){const a=i/6;outline.push([u+hw*(1-a*a),spring+(h*.44)*a])}
  for(let i=5;i>=0;i--){const a=i/6;outline.push([u-hw*(1-a*a),spring+(h*.44)*a])}
  const center2=[u,y+h*.38]
  for(let i=0;i<outline.length;i++){const p=outline[i],q=outline[(i+1)%outline.length];plane([[center2[0],center2[1],v],[p[0],p[1],v],[q[0],q[1],v]],col)}
  return outline
 }
 function gothic(u,y,v,w,h,side=1){
  pointed(u,y-.12,v,w+.28,h+.18,C.shadow)
  pointed(u,y,v-.035*side,w,h,C.glass)
  const vv=v-.06*side
  rod([u,y,vv],[u,y+h*.97,vv],.030,C.trim)
  rod([u-w*.49,y+h*.43,vv],[u+w*.49,y+h*.43,vv],.025,C.trim)
  rod([u-w*.44,y+h*.68,vv],[u+w*.44,y+h*.68,vv],.022,C.trim)
  for(const s of [-1,1])rod([u+s*w*.48,y+h*.91*.5,vv],[u,y+h*.84,vv],.024,C.trim)
 }
 function cross(u,y,v,h,col){box(u,y+h/2,v,.14,h,.16,col);box(u,y+h*.71,v,h*.55,.14,.16,col)}
 // Exact accepted roof envelope; smaller rectangular nave geometry is
 // nested in the same source silhouette, with source west projection.
 extrude(m,layout.ring,base-.28,.95,C.base)
 extrude(m,layout.ring,base+.67,7.0,C.wall)
 const w=6.42,d=32.72,e=7.66,r=9.48;
 // Red tiled roof is visible in aerial imagery. Facades are cream stucco.
 quad([-w,e,0],[0,r,0],[0,r,d],[-w,e,d],C.roof)
 quad([0,r,0],[w,e,0],[w,e,d],[0,r,d],0xc38865)
 plane([[-w,e,0],[w,e,0],[0,r,0]],C.wall)
 plane([[-w,e,d],[w,e,d],[0,r,d]],C.wall)
 for(const s of [-1,1]){
  rod([s*w,e,0],[s*w,e,d],.10,C.trim)
  for(let v=7;v<31;v+=4){
   // side elevation glazed pointed motifs are shallow closed panels.
   const u=s*(w+.012),yy=2.35,vv=v
   const q=1.3,h=2.85
   const panel=(a,b,c,col)=>plane([[u,a,vv-b],[u,a,vv+b],[u,c,vv]],col)
   // rectangle plus pointed crown.
   quad([u,yy,vv-q/2],[u,yy,vv+q/2],[u,yy+2.05,vv+q/2],[u,yy+2.05,vv-q/2],C.glass)
   panel(yy+2.05,q/2,yy+h,C.glass)
   rod([u,yy,vv],[u,yy+h-.1,vv],.028,C.trim)
   rod([u,yy+1.08,vv-q/2],[u,yy+1.08,vv+q/2],.028,C.trim)
   box(s*(w+.15),4.1,v-1.45,.24,6.9,.28,C.trim)
  }
  if(high)for(let v=2;v<d;v+=.6)rod([s*w,e+.023,v],[0,r+.028,v],.035,0xb77d59,.035,4)
 }
 // Low shallow front gable and two cross-topped square campanile towers.
 // Towers are not pointed steeples. Their tall slim arched windows and
 // small circular window above are present in April 2021 frontal evidence.
 for(const s of [-1,1]){
  const u=s*4.85,v=1.8
  box(u,5.98,v,2.80,11.95,3.25,C.wall)
  box(u,11.96,v,3.2,.19,3.65,C.trim)
  box(u,11.75,v,2.96,.24,3.36,C.shadow)
  gothic(u,8.00,.145,1.13,2.55)
  const p=pos(u,11.06,.11)
  m.add(new T.CircleGeometry(.34,high?18:10).rotateY(yaw).translate(...p),C.glass)
  for(let a=0;a<Math.PI*2;a+=Math.PI/3)rod([u,11.06,.08],[u+Math.cos(a)*.32,11.06+Math.sin(a)*.32,.08],.019,C.trim)
  cross(u,12.06,v,1.23,0x68413c)
 }
 box(0,8.18,-.04,7.5,.9,.30,C.wall)
 plane([[-4.18,8.46,-.195],[4.18,8.46,-.195],[0,9.64,-.195]],C.wall)
 rod([-4.30,8.48,-.35],[0,9.70,-.35],.115,C.trim)
 rod([0,9.70,-.35],[4.30,8.48,-.35],.115,C.trim)
 cross(0,9.7,-.15,1.36,0x934747)
 gothic(0,4.95,-.25,3.40,3.85)
 for(const s of [-1,1])gothic(s*3.11,5.05,-.25,1.02,1.85)
 // Statue on front ledge: a simplified cream-robed, red-mantle figure,
 // raised arms; original stylized geometry rather than image-based mesh.
 box(0,5.03,-.69,1.40,.20,.75,C.trim)
 const oval=(u,y,v,w,h,d,c)=>m.add(new T.SphereGeometry(1,high?12:8,high?7:5).scale(w,h,d).rotateY(yaw).translate(...pos(u,y,v)),c)
 const stat=(u,y,v,w1,w2,h,c)=>{m.add(new T.CylinderGeometry(w1,w2,h,high?12:8).translate(...pos(u,y,v)),c)}
 stat(0,5.89,-.76,.29,.52,1.46,0xe8e3d8)
 stat(0,6.54,-.76,.32,.37,.25,0xf2dfc5)
 oval(0,6.92,-.76,.23,.31,.23,0xc09878)
 for(const s of [-1,1]){
  rod([s*.22,6.39,-.77],[s*.55,6.75,-.78],.13,0xe5d9cb)
  rod([s*.55,6.75,-.78],[s*.74,7.21,-.78],.105,0xeae2d3,.08)
  oval(s*.74,7.25,-.78,.10,.16,.09,0xc09878)
  box(s*.305,5.95,-1.04,.17,1.32,.07,0xac4435)
 }
 // Projecting entrance porch fascia, three wood-glazed decorative doors,
 // broad low steps and front potted planting. Closed opaque exteriors.
 box(0,4.72,-1.60,12.85,.78,3.12,C.wall)
 box(0,5.15,-1.60,13.08,.13,3.28,C.trim)
 for(const u of [-6.03,-2.15,2.15,6.03]){
  box(u,2.64,-2.82,.52,3.70,.55,C.trim)
  box(u,1.03,-2.82,.68,.40,.70,C.shadow)
 }
 for(const u of [-3.97,0,3.97]){
  const dw=u===0?2.95:2.15;
  box(u,2.30,-.09,dw,3.22,.13,C.wood)
  box(u,2.30,-.172,dw-.24,2.94,.025,C.glass)
  for(const a of [-.32,0,.32])box(u+a*dw,2.33,-.20,.075,2.88,.025,C.wood)
  for(const yy of [1.16,2.22,2.95])box(u,yy,-.205,dw-.16,.08,.025,C.wood)
  rod([u-dw*.43,2.97,-.22],[u,3.65,-.22],.035,C.trim)
  rod([u+dw*.43,2.97,-.22],[u,3.65,-.22],.035,C.trim)
  rod([u-dw*.44,3.54,-.22],[u+dw*.40,2.99,-.22],.028,C.trim)
  rod([u+dw*.44,3.54,-.22],[u-dw*.40,2.99,-.22],.028,C.trim)
 }
 // Full staircase has broad tread surfaces and a simplified paved apron.
 // Box dimensions are modeled; public-photo stair count/height approximate.
 for(let i=0;i<5;i++)box(0,.075+i*.075,-4.5+i*.41,12.85,.15+i*.15,4.8-i*.82,0xb2b0a5)
 extrude(m,apronRing,grade(...at(0,-4))-.07,.10,0xbcb7aa)
 for(const u of [-2.0,2.0]){
  stat(u,.35,-3.4,.24,.16,.36,0xa56b49)
  oval(u,.7,-3.4,.38,.60,.36,0x6b8248)
 }
 // Stone pier and metal railing motif facing MB Road.
 for(const {a,b} of immaculateWallPlan()){
  const p=point(a,b,.5),L=dist(a,b),Y=grade(...p),rot=Math.atan2(a[1]-b[1],b[0]-a[0])
  m.add(new T.BoxGeometry(L+.02,.57,.38).rotateY(rot).translate(p[0],Y+.25,p[1]),C.stone)
  m.add(new T.BoxGeometry(L,.09,.44).rotateY(rot).translate(p[0],Y+.58,p[1]),C.trim)
  for(let j=0;j<Math.ceil(L/.24);j++){const q=point(a,b,(j+.5)/Math.ceil(L/.24));m.rod([q[0],grade(...q)+.58,q[1]],[q[0],grade(...q)+1.67,q[1]],.026,C.iron,.018,5)}
  for(const h of [.72,1.48])m.rod([a[0],grade(...a)+h,a[1]],[b[0],grade(...b)+h,b[1]],.038,C.iron,.038,5)
 }
 for(const u of [-3.3,3.3]){
  const p=at(u,-11.0+(u+9.3)*-.155);if(!roadClear(p,1.0))continue
  const Y=grade(...p)
  m.add(new T.BoxGeometry(.78,1.84,.62).rotateY(yaw).translate(p[0],Y+.92,p[1]),C.stone)
  m.add(new T.BoxGeometry(.86,.12,.70).rotateY(yaw).translate(p[0],Y+1.88,p[1]),C.trim)
 }
 // Decorative closed wrought-iron frontage seen in the 2021 photo.
 // This is an illustrative visual motif, not entrance/access specification.
 const gatePoint=u=>at(u,-11.0+(u+9.3)*-.155)
 const gateHeight=u=>1.85+.86*(1-Math.abs(u)/3.3)
 if([-3.3,0,3.3].every(u=>roadClear(gatePoint(u),.6))){
  for(let i=0;i<=26;i++){
   const u=-3.3+6.6*i/26,p=gatePoint(u),y=grade(...p)
   m.rod([p[0],y+.13,p[1]],[p[0],y+gateHeight(u),p[1]],.029,C.iron,.019,5)
  }
  for(let i=0;i<12;i++){
   const u=-3.3+6.6*i/12,w=-3.3+6.6*(i+1)/12,a=gatePoint(u),b=gatePoint(w)
   const A=grade(...a),B=grade(...b)
   for(const h of [.17,.65])m.rod([a[0],A+h,a[1]],[b[0],B+h,b[1]],.04,C.iron,.04,5)
   for(const h of [0,.65])m.rod([a[0],A+gateHeight(u)-h,a[1]],[b[0],B+gateHeight(w)-h,b[1]],.045,C.iron,.045,5)
  }
 }
 // Representative palm and conifer seen in the foreground photo.
 for(const [i,p0] of trees.entries()){
  const p=at(...p0);if(!roadClear(p,1.0))continue;const y=grade(...p)
  if(i===0){const q=[p[0]+.55,y+9.7,p[1]+.20];m.rod([p[0],y,p[1]],q,.21,0x897757,.14,8);for(let j=0;j<(high?13:8);j++){const a=j*2*Math.PI/(high?13:8),rr=2.8;const end=[q[0]+rr*Math.cos(a),q[1]-.68,q[2]+rr*Math.sin(a)],mid=[(q[0]+end[0])/2,q[1]+.35,(q[2]+end[2])/2];m.rod(q,mid,.10,0x526b35,.04,5);m.rod(mid,end,.19,0x5d7740,.018,5)}}
  else{m.rod([p[0],y,p[1]],[p[0],y+8,p[1]],.17,0x867358,.08,6);for(let j=0;j<6;j++)m.add(new T.ConeGeometry(1.6-j*.21,2.0,high?10:7).translate(p[0],y+2.6+j,p[1]),j%2?0x5d7650:0x536d49)}
 }

 const glyph={
  A:[14,17,17,31,17,17,17],B:[30,17,17,30,17,17,30],C:[14,17,16,16,16,17,14],
  E:[31,16,16,30,16,16,31],G:[14,17,16,23,17,17,14],H:[17,17,17,31,17,17,17],
  I:[31,4,4,4,4,4,31],L:[16,16,16,16,16,16,31],N:[17,25,21,19,17,17,17],
  O:[14,17,17,17,17,17,14],P:[30,17,17,30,16,16,16],R:[30,17,17,30,20,18,17],
  S:[15,16,16,14,1,1,30],T:[31,4,4,4,4,4,4],U:[17,17,17,17,17,17,14],
  V:[17,17,17,17,17,10,4],
  M:[17,27,21,21,17,17,17],F:[31,16,16,30,16,16,16],Y:[17,17,10,4,4,4,4]
 }
 const label='IMMACULATE HEART OF MARY CHURCH',px=.046
 for(let k=0;k<label.length;k++)for(let row=0;row<7;row++)for(let col=0;col<5;col++)if((glyph[label[k]]?.[row]??0)&(1<<(4-col))) {
  const u=-(k*6+col-(label.length*6-2)/2)*px
  m.add(new T.PlaneGeometry(px*.95,px*.95).rotateY(yaw+Math.PI).translate(...pos(u,4.72+(3-row)*px,-3.174)),0x493b31)
 }
 root.add(m.mesh())

 return root
}
export function immaculateEntries(layout,{high=true}={}){return layout?[{key:'immaculate-church',bounds:[1030,1055,-942,-889],loadRadius:high?250:190,keepRadius:high?400:310,build:()=>immaculateLandmark(layout,{high})}]:[]}
export function immaculateCollisions(p,scenery,layout){
 if(!layout||dist(p,center)>100)return
 scenery.outline(layout.ring)
 const walls=immaculateWallPlan()
 const gatePoint=u=>at(u,-11.0+(u+9.3)*-.155)
 if([-3.3,0,3.3].every(u=>roadClear(gatePoint(u),.6)))walls.push({a:gatePoint(-3.3),b:gatePoint(3.3)})
 for(const {a,b} of walls){const q=point(a,b,.5);scenery.box(q[0],grade(...q)+.83,q[1],dist(a,b),1.67,.4,Math.atan2(a[1]-b[1],b[0]-a[0]))}
}
