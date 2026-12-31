import * as T from 'three'
import {grade} from './antaragange.js'
import {dist} from './roads.js'
import {modelParts} from './model-parts.js'

// REVIEW CANDIDATE: white mixed-use building, east side of Tippu Sultan Road
// opposite / just north of Bilal Masjid, immediately north of the Gulpet lane.
// Jan 2023 Street View, pano LyPKHuRWyXaDQmHAVjWxkA, heading 85: four visible
// levels (ground shops; another row of shutters; two balcony levels).
// https://www.google.com/maps/@?api=1&map_action=pano&pano=LyPKHuRWyXaDQmHAVjWxkA&heading=85&pitch=10
// Satellite visually corroborates the building block, not precise dimensions.
// No accepted OR uncertain licensed Overture roof or named open POI covers
// its frontage. Envelope is an ORIGINAL APPROXIMATION from road adjacency
// (OSM 72102109/792116342 and side lane 792127899) + four-storefront scale,
// never traced from copyrighted imagery. Rear/depth/height not measured.
export const bilalApartmentId='reference:bilal-east-white-mixeduse-2023'
export const bilalApartmentCenter=[775,-1159]
export const bilalApartmentRoad=[754.8,-1156.7]
export const bilalApartment={w:21,d:19,yaw:-1.43,h:12.8,frontApron:2.75}
const world=(u,v)=>{
 const [x,z]=bilalApartmentCenter,{yaw}=bilalApartment,c=Math.cos(yaw),s=Math.sin(yaw)
 return [x+c*u+s*v,z-s*u+c*v]
}
export const bilalApartmentRing=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>world(a*bilalApartment.w/2,b*bilalApartment.d/2))
export const bilalApartmentApronRing=[[-1,0],[1,0],[1,1],[-1,1]].map(([a,b])=>world(a*(bilalApartment.w/2-.15),bilalApartment.d/2+b*bilalApartment.frontApron))
export function bilalApartmentReserved(x,z){
 const [cx,cz]=bilalApartmentCenter,{yaw,w,d,frontApron}=bilalApartment,c=Math.cos(yaw),s=Math.sin(yaw),dx=x-cx,dz=z-cz
 const u=c*dx-s*dz,v=s*dx+c*dz
 return Math.abs(u)<w/2+.10&&v>-d/2-.10&&v<d/2+frontApron+.10
}
export function bilalApartmentCollisions(p,scenery){
 const {w,d,yaw}=bilalApartment,[x,z]=bilalApartmentCenter
 if(dist(p,bilalApartmentCenter)<180)scenery.box(x,grade(x,z)+1.0,z,w,4,d,yaw)
}

const glyph={
 A:[14,17,17,31,17,17,17],B:[30,17,17,30,17,17,30],
 C:[15,16,16,16,16,16,15],D:[30,17,17,17,17,17,30],
 E:[31,16,16,30,16,16,31],F:[31,16,16,30,16,16,16],
 G:[14,17,16,23,17,17,14],H:[17,17,17,31,17,17,17],
 I:[14,4,4,4,4,4,14],J:[7,2,2,2,18,18,12],
 K:[17,18,20,24,20,18,17],L:[16,16,16,16,16,16,31],
 M:[17,27,21,21,17,17,17],N:[17,25,21,19,17,17,17],
 O:[14,17,17,17,17,17,14],P:[30,17,17,30,16,16,16],
 R:[30,17,17,30,20,18,17],S:[15,16,16,14,1,1,30],
 T:[31,4,4,4,4,4,4],U:[17,17,17,17,17,17,14],
 V:[17,17,17,17,17,10,4],W:[17,17,17,21,21,21,10],
 Y:[17,17,10,4,4,4,4]
}
function lettering(m,label,x,y,z,w,col){
 // Fictional generic categories; no real merchant name or trademark copied.
 const sz=Math.min(.033,w/(6*label.length))
 for(let i=0;i<label.length;i++)for(let j=0;j<7;j++)for(let k=0;k<5;k++)
  if((glyph[label[i]]?.[j]??0)&(1<<(4-k)))
   m.box(x+(i*6+k-(label.length*6-2)/2)*sz,y+(3-j)*sz,z,sz*.90,sz*.90,.018,col)
}

export function bilalApartmentLandmark(scene){
 const {w,d,yaw,h,frontApron}=bilalApartment,[cx,cz]=bilalApartmentCenter,base=grade(cx,cz)
 const group=new T.Group(),m=modelParts()
 group.position.set(cx,base,cz);group.rotation.y=yaw
 group.name='White mixed-use building opposite Bilal · probable visual match'
 group.userData={sourceId:bilalApartmentId,uncertainFootprint:true,observedLevels:4,observedDate:'Jan 2023',footprintStatus:'original approximate envelope; licensed roof absent',heightStatus:'visual engineering estimate, not surveyed'}
 const F=d/2-.13,back=-d/2+.15,b=m.box
 const cream=0xe6e0d3,ivory=0xeeeae1,white=0xe8e4dc,stone=0xbcb7ac,shadow=0x55534e,
 dark=0x343331,steel=0x383936,plinth=0x545554,step=0x46474a,beige=0xb89e82,beige2=0xc5af93,
 clay=0xb49371,tile=0xc0b5aa,glass=0x465253,door=0x55463d
 const floor=[.52,3.62,6.28,9.20,12.12]
 // The building rises from a substantial dark-gray plinth. Deepened foundation
 // accommodates local terrain grade without floating footings.
 b(0,-.47,0,w-.16,1.95,d-.12,stone)
 b(0,.32,0,w-.08,.40,d-.04,plinth)
 // Rear mass and both long sides; genuine open ground front / recessed balconies.
 b(0,6.04,-.67,w-.27,12.08,d-1.48,cream)
 b(0,6.16,back,w-.25,12.31,.3,white)
 for(const j of [-1,1])b(j*(w/2-.14),6.12,0,.26,12.24,d-.17,white)
 // Floor slabs have real depth, articulated projecting cornices.
 for(let k=1;k<floor.length;k++){
  const y=floor[k]
  b(0,y,0,w-.10,.28,d-.08,ivory)
  b(0,y+.03,F-.05,w-.09,.18,.28,ivory)
  b(0,y-.11,F-.04,w-.12,.09,.21,stone)
  b(0,y+.13,F-.05,w-.17,.08,.22,white)
 }
 // Four commercial bays, ivory piers with lower horizontal black/brown stone
 // cladding and separate lintels; ground level has two shuttered and two active.
 const bayW=(w-1.3)/4
 const centers=Array.from({length:4},(_,i)=>(i-1.5)*bayW)
 for(let k=0;k<=4;k++){
  const x=(k-2)*bayW
  b(x,2.06,F-.20,.60,3.1,.65,ivory)
  b(x,1.42,F+.018,.51,1.62,.06,tile)
  for(let q=0;q<8;q++)b(x,.68+q*.20,F+.059,.51,.024,.025,0x928c84)
  for(const y of [.61,.85,2.02,2.30])b(x,y,F+.073,.52,.18,.046,0x565955)
  b(x,4.96,F-.12,.60,2.54,.44,cream)
  b(x,4.21,F+.106,.55,1.0,.045,clay)
  for(let q=0;q<8;q++)b(x,3.77+q*.12,F+.13,.53,.015,.018,0x93785b)
 }
 function shutter(x,y,z,ww,hh,col){
  b(x,y,z-.052,ww+.17,hh+.18,.13,shadow)
  b(x,y,z,ww,hh,.065,col)
  for(let i=1;i<Math.round(hh/.093);i++)
   b(x,y-hh/2+i*.093,z+.045,ww-.03,.025,.035,(i%4===0?0xa08b70:0xb09b81))
  for(const side of [-1,1])b(x+side*(ww/2+.028),y,z+.025,.075,hh+.065,.095,stone)
  b(x,y+hh/2+.07,z+.01,ww+.20,.12,.14,stone)
  b(x,y-hh/2+.10,z+.053,.22,.055,.052,steel)
 }
 for(let i=0;i<4;i++){
  const x=centers[i],ww=bayW-.75
  b(x,2.05,F-.98,ww,2.75,.17,dark)
  if(i<2){
   shutter(x,1.99,F-.30,ww,2.73,i?beige2:beige)
  }else{
   // Open front with shaded interior and inventory typologies observed in photo.
   b(x,.59,F-.45,ww,.12,1.20,step)
   b(x,3.04,F-.20,ww,.15,.38,shadow)
   b(x-ww*.43,1.95,F-.46,.10,2.66,.09,steel)
   b(x+ww*.43,1.95,F-.46,.10,2.66,.09,steel)
   if(i===2){
    // Stacked cut timber planks, offset lengths, small shadow seams.
    let s=814
    const rnd=()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296)
    for(let stack=0;stack<3;stack++)for(let row=0;row<8-stack;row++){
     const xx=x-ww*.25+stack*.58,yy=.68+row*.205
     b(xx,yy,F-.74,.48+((row+stack)%2)*.10,.17,.95+rnd()*.48,[0xa7733d,0xc49256,0x92663f,0xb17a42][(row+stack)%4])
     b(xx,yy,F-.25,.46,.025,.06,0x705032)
    }
    for(let i=0;i<5;i++)b(x+ww*.24+i*.12,1.35,F-.81,.11,1.65,.25,0x9b764e)
   }else{
    // Hardware paint and goods, anonymized; shallow display shelves.
    for(let q=0;q<3;q++){
     b(x+ww*.24,.81+q*.57,F-.57,ww*.35,.065,.19,0x716d67)
     for(let k=0;k<5;k++)
      b(x+ww*.09+k*.23,.94+q*.57,F-.47,.18,.21,.19,[0xa4aa85,0xacc0c2,0xd0b073,0x9c5742,0xcfc6b1][(k+q)%5])
    }
    for(let k=0;k<4;k++){
     const xx=x-ww*.31+k*.41
     m.add(new T.CylinderGeometry(.18,.14,.30,10).translate(xx,.73,F-.30),[0x9e4d39,0xc8b263,0x43847d,0xd4c9a3][k])
     m.add(new T.CylinderGeometry(.19,.19,.038,10).translate(xx,.90,F-.30),ivory)
    }
   }
  }
  // Visible first upper commercial floor: four closed pale shutters framed in
  // smooth ivory render. Actual tenant occupancy is not asserted.
  shutter(x,4.92,F-.28,ww,2.15,i%2?beige2:beige)
 }
 // Ground signage reflects the visual palette but uses fictional category words.
 b(0,3.46,F+.015,w-.13,.40,.13,ivory)
 for(let i=0;i<4;i++){
  const yy=i<2?3.98:3.46
  const col=i===0?0xa4523d:i===1?0x353533:ivory
  b(centers[i],yy,F+.13,bayW-.07,i<2?.74:.35,.11,col)
  lettering(m,['SHOE MART','GENERAL','TIMBER DEPOT','HARDWARE'][i],centers[i],yy,F+.197,bayW-.28,i<2?0xf4dbc3:0x314e6f)
 }
 // Residential frontage: three balcony groups. The two side bays are compact;
 // the center is a wide double apartment balcony with a shallow arched lintel.
 const groups=[
  {x:-w*.365,width:w*.209},
  {x:0,width:w*.487},
  {x:w*.365,width:w*.209}
 ]
 function archSpandrel(cx,ww,spring,rise,ceiling,z){
  const half=ww/2,shape=new T.Shape()
  shape.moveTo(cx-half,spring)
  shape.quadraticCurveTo(cx,spring+rise*2,cx+half,spring)
  shape.lineTo(cx+half,ceiling);shape.lineTo(cx-half,ceiling);shape.closePath()
  m.add(new T.ExtrudeGeometry(shape,{depth:.24,bevelEnabled:false,curveSegments:12}).translate(0,0,z-.24),ivory)
  // Continuous light cornice under arch, not painted black aperture.
  const points=[]
  for(let i=0;i<=20;i++){
    const t=i/20,x=cx-half+ww*t,y=spring+4*rise*t*(1-t)
    points.push(new T.Vector3(x,y,z+.008))
  }
  m.add(new T.TubeGeometry(new T.CatmullRomCurve3(points),20,.035,5,false),stone)
 }
 function port(cx,yy,ww,hh,z){
  b(cx,yy,z,ww+.11,hh+.12,.105,door)
  b(cx,yy,z+.06,ww,hh,.036,glass)
  // Dark powder-coated metal security grill, broken horizontal window panel.
  for(let q=1;q<7;q++)b(cx-ww/2+q*ww/7,yy,z+.094,.028,hh,.034,steel)
  for(let q=1;q<5;q++)b(cx,yy-hh/2+q*hh/5,z+.094,ww,.022,.031,steel)
  b(cx,yy-hh/2-.04,z+.075,ww+.20,.09,.12,stone)
  b(cx,yy+hh/2+.03,z+.08,ww+.17,.09,.13,ivory)
 }
 function railing(cx,ww,yy,z,curve=false){
  const n=Math.ceil(ww/.35),hrail=.84
  const at=t=>[cx-ww/2+ww*t,yy,z+(curve?.20*Math.sin(t*Math.PI):0)]
  const row=(height,r)=>{
    const pts=[]
    for(let k=0;k<=n;k++){const p=at(k/n);pts.push(new T.Vector3(p[0],p[1]+height,p[2]))}
    m.add(new T.TubeGeometry(new T.CatmullRomCurve3(pts),n*2,r,5,false),steel)
  }
  row(.09,.037);row(.78,.045)
  for(let i=0;i<=n;i++){
   const p=at(i/n)
   m.rod([p[0],yy+.10,p[2]],[p[0],yy+.76,p[2]],.017,steel,.017,5)
   if(i<n){
    const a=at((i+.5)/n)
    const radius=Math.min(.12,ww/n*.36)
    m.add(new T.TorusGeometry(radius,.014,5,10).translate(a[0],yy+.43,a[2]),steel)
    m.rod([a[0]-radius,yy+.26,a[2]],[a[0]+radius,yy+.60,a[2]],.012,steel,.012,5)
    m.rod([a[0]+radius,yy+.26,a[2]],[a[0]-radius,yy+.60,a[2]],.012,steel,.012,5)
   }
  }
 }
 for(let k=2;k<4;k++){
  const y=floor[k]+.14,ceiling=floor[k+1]-.16
  for(let j=0;j<groups.length;j++){
   const {x,width}=groups[j],ww=width-.12,central=j===1
   b(x,y+.08,F-.35,ww,.18,.69,ivory)
   // Genuine recessed balcony wall. Independent windows rather than drawn panes.
   b(x,(y+ceiling)/2,F-.91,ww,ceiling-y,.13,cream)
   if(central){
    for(const sign of [-1,1])port(x+sign*ww*.25,y+1.11,ww*.32,1.88,F-.817)
    b(x,y+2.1,F-.83,.42,.25,.07,shadow)
   }else port(x,y+1.10,ww*.56,1.8,F-.817)
   // The observed upper bay arches have different shallow profiles.
   let rise=k===3?(central?.12:.34):central?.25:.17
   const spring=ceiling-.55
   archSpandrel(x,ww,spring,rise,ceiling,F+.04)
   railing(x,ww-.29,y+.17,F-.06,k===3&&!central)
   // Short return railing at either side avoids an implausibly floating panel.
   for(const side of [-1,1]){
    const xx=x+side*(ww/2-.13)
    m.rod([xx,y+.26,F-.70],[xx,y+.26,F-.06],.027,steel,.027,6)
    m.rod([xx,y+.95,F-.70],[xx,y+.95,F-.06],.029,steel,.029,6)
    for(let q=0;q<3;q++)m.rod([xx,y+.26,F-.62+q*.22],[xx,y+.95,F-.62+q*.22],.018,steel,.018,5)
   }
   if(k===3&&central){
    // Upper central colonnade: visible three pale circular shafts with capitals.
    for(const q of [-1,0,1]){
      const xx=x+q*ww*.32
      m.add(new T.CylinderGeometry(.104,.12,1.89,12).translate(xx,y+1.1,F-.08),ivory)
      b(xx,y+.13,F-.08,.28,.18,.29,white)
      b(xx,spring-.045,F-.08,.30,.15,.30,ivory)
      m.add(new T.CylinderGeometry(.15,.111,.13,12).translate(xx,spring-.17,F-.08),stone)
    }
   }
  }
  // White vertical pilasters divide the three balcony groups.
  const bars=[-w/2+.24,-w*.254,w*.254,w/2-.24]
  for(const x of bars){
   const ww=Math.abs(x)>w*.4?.44:.55
   b(x,(y+ceiling)/2,F-.10,ww,ceiling-y,.44,ivory)
   for(let q=1;q<=4;q++)b(x,y+q*(ceiling-y)/5,F+.125,ww-.045,.024,.025,stone)
  }
 }
 // White stepped classical cornice and the broad low center pediment.
 for(const [sy,hh,ext,col] of [[12.15,.15,.19,stone],[12.29,.12,.22,ivory],[12.43,.12,.25,white]])
  b(0,sy,F-.02,w-.07,hh,.26+ext,col)
 b(0,12.38,-d*.15,w-.07,.46,d*.68,cream)
 const pedW=w*.49,peaked=new T.Shape()
 peaked.moveTo(-pedW/2,12.45);peaked.lineTo(0,12.85);peaked.lineTo(pedW/2,12.45);peaked.closePath()
 m.add(new T.ExtrudeGeometry(peaked,{depth:.20,bevelEnabled:false}).translate(0,0,F-.20),ivory)
 m.rod([-pedW/2,12.47,F+.010],[0,12.85,F+.010],.049,stone,.049,6)
 m.rod([pedW/2,12.47,F+.010],[0,12.85,F+.010],.049,stone,.049,6)
 // Side/back exact plans unseen. Restrained masonry, offset upper openings,
 // simple parapet, no invented names, interior layouts or occupants.
 for(const side of [-1,1]){
  const x=side*(w/2-.07)
  for(let k=2;k<4;k++)for(let q=0;q<3;q++){
   const yy=floor[k]+1.36,zz=-d*.32+q*d*.22
   b(x,yy,zz,.13,1.00,1.04,ivory)
   b(x+side*.058,yy,zz,.045,.85,.86,glass)
   for(let j=1;j<6;j++)b(x+side*.09,yy,zz-.43+j*.86/6,.027,.82,.033,steel)
   b(x+side*.10,yy-.49,zz,.18,.09,1.10,stone)
  }
  m.rod([x,.12,back+.48],[x,11.91,back+.48],.052,0x8b8174,.052,6)
 }
 for(const side of [-1,1])for(let k=2;k<4;k++){
  const x=side*w*.28,y=floor[k]+1.38,z=-d/2+.04
  b(x,y,z,1.21,1.31,.13,ivory);b(x,y,z-.065,1.05,1.15,.04,glass)
  for(let j=-2;j<=2;j++)b(x+j*.18,y,z-.093,.022,1.12,.026,steel)
  b(x,y-.63,z-.03,1.23,.09,.20,stone)
 }
 b(0,12.39,back,w-.28,.50,.23,cream)

 // Local paved apron and shallow steps. Every forecourt vertex uses terrain
 // grade rather than assuming a level road. A safe margin remains before the
 // independently mapped road edges, and the eastward side lane is never used.
 const front=d/2
 const localY=(x,z)=>grade(...world(x,z))-base+.065
 const grout=0xb6aca0
 const paverColors=[0xb78f83,0xb89586,0xc3b6a4,0xb6aea3,0xc1a398]
 function flatTile(x0,x1,z0,z1,col,raise=0){
   const verts=[x0,localY(x0,z0)+raise,z0,x1,localY(x1,z0)+raise,z0,x1,localY(x1,z1)+raise,z1,x0,localY(x0,z1)+raise,z1]
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setIndex([0,2,1,0,3,2]);g.computeVertexNormals();m.add(g,col)
 }
 flatTile(-w/2+.18,w/2-.18,front+.03,front+frontApron,grout)
 // Long red/grey paver stripes visible in dated street scene, original pattern.
 const nx=66,nz=10
 const minx=-w/2+.24,maxx=w/2-.24,z0=front+.56,z1=front+frontApron-.08
 for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
   const xx=minx+(maxx-minx)*(i+(j%2?.42:0))/nx
   const xb=Math.min(maxx,xx+(maxx-minx)/nx-.012)
   const zz=z0+(z1-z0)*j/nz
   if(xb>xx+.02)flatTile(xx,xb,zz,zz+(z1-z0)/nz-.012,paverColors[Math.floor(i/3)%2===0?(i+j)%2:2+(i+j)%3],.019)
 }
 // Broad dark stone treads that link the four front-shops without road intrusion.
 for(let j=0;j<3;j++){
  const z=front+.14+j*.25
  // The road grade falls only moderately here; set shallow steps over grade.
  b(0,.45-j*.13,z,w-.29-j*.07,.16,.30,step)
  b(0,.53-j*.13,z+.025,w-.31-j*.07,.036,.29,stone)
 }
 // Thin decorative texture-like weathering strips and concrete stains.
 // Seeded, source-inspired detail rather than sampled image pixels.
 let seed=1514
 const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
 for(let i=0;i<42;i++){
  const xx=-w*.46+rnd()*w*.92,yy=(i%3===0?6.37:9.30)+rnd()*.31
  b(xx,yy,F+.103,.022+rnd()*.041,.09+rnd()*.27,.012,i%4?0xcfc9bd:0xb8ad9d)
 }
 for(const side of [-1,1])for(let i=0;i<36;i++){
   const xx=side*(w/2-.006),yy=.6+rnd()*11.3,zz=-d*.44+rnd()*d*.88
   b(xx,yy,zz,.012,.07+rnd()*.51,.025+rnd()*.12,i%4?0xd8d3c6:0xc3b9a9)
 }
 const mesh=m.mesh()
 mesh.castShadow=true;mesh.receiveShadow=true
 group.add(mesh);scene.add(group);return group
}
