import * as T from 'three'
import {grade,visualGround} from './antaragange.js'
import {modelParts} from './model-parts.js'
import {gap,nearby,dist} from './roads.js'
import {bridgeAxis,bridgeCenter,bridgeCoordinates,bridgeHalfWidth,bridgePoint,bridgeSpan,drainBounds,drainCenter,drainFade,drainLimits,drainWidths,onDrainBridge} from './bilal-drain-plan.js'

// Original low-cost geometry and procedural art, not copied source imagery.
// Reference: Jan 2023 Tippu Sultan Rd panorama j-0LRTd1vnLqGivxcHYU8Q;
// north bank qBdcNXgU2Opev4K70vtwNA. Dimensions and individual refuse are
// visual estimates; the centreline and road crossing are actual OSM geometry.
const concrete=0xb7ab91,dark=0x474745,rust=0x73594b,stone=0x837865,earth=0x625d43
const paper=[0xc7c5af,0xbab6ac,0x9b9b92,0x6c8593,0xa16063,0x8c9c69,0xada27f,0x586563]
const leaf=[0x62664b,0x4a5434,0x78805a,0x897f50,0x3b523b,0x6f7445,0x8e8957]
const yaw=Math.atan2(bridgeAxis[0],bridgeAxis[1])
const rand=(seed=3926)=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
const lerp=(a,b,t)=>a+(b-a)*t
const v3=(p,y)=>[p[0],y,p[1]]
const samples=(a,b,s)=>Array.from({length:Math.ceil((b-a)/s)+1},(_,i)=>lerp(a,b,i/Math.ceil((b-a)/s)))
const roadClear=(p,pad=.25)=>nearby(p,2).every(s=>gap(p,s)>=s.w/2+pad)
const bridgeY=(s,u)=>grade(...bridgePoint(s,u))
// A continuous, shallow inferred longitudinal water level rather than
// a literal DSM drape (the DSM includes roofs/canopy). Only fade into the
// existing low-detail stream at the two study limits; no surveyed flow rate.
export const drainWaterY=x=>lerp(grade(x,drainCenter(x))+.012,-14.30-.010*(x-663),drainFade(x))
export const drainBedY=x=>Math.min(grade(x,drainCenter(x))-.03-2.68*drainFade(x),drainWaterY(x)-.47*drainFade(x)-.03)
function buffer(){
 const pos=[],colors=[],uv=[]
 function vertex(p,c){pos.push(...p);const col=new T.Color(c);colors.push(col.r,col.g,col.b);uv.push(p[0]/4,p[2]/4)}
 function quad(a,b,c,d,col){for(const p of [a,b,c,a,c,d])vertex(p,col)}
 function tri(a,b,c,col){for(const p of [a,b,c])vertex(p,col)}
 function mesh(mat,name){const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.computeVertexNormals();const m=new T.Mesh(geo,mat);m.name=name;m.receiveShadow=true;return m}
 return {quad,tri,mesh}
}
function murkyMap(){
 // Seamless repeat with irregular current streaks and silver-green glints.
 // Small RGBA texture is made at runtime; zero network requests.
 const W=128,H=128,data=new Uint8Array(W*H*4),r=rand(12031)
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  const a=2*Math.PI*x/W,b=2*Math.PI*y/H,streak=Math.sin(3*a+16*b+Math.sin(a*3-b*2)*1.8),broad=Math.cos(a*2+b*3)+Math.sin(a-2*b),n=(r()-.5)*9
  const h=streak*.19+broad*.34+Math.sin(5*a+b)*.10,glint=h>.68?9:0,i=(y*W+x)*4
  data.set([Math.max(0,Math.min(255,65+19*h+glint+n)),Math.max(0,Math.min(255,83+20*h+glint+n)),Math.max(0,Math.min(255,66+17*h+glint+n)),255],i)
 }
 const map=new T.DataTexture(data,W,H,T.RGBAFormat);map.name='Bilal water: original procedural flow';map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;map.generateMipmaps=true;map.needsUpdate=true;return map
}
function soilMap(){
 const W=128,H=128,pixels=new Uint8Array(W*H*4),r=rand(246)
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  const a=x/W*Math.PI*2,b=y/H*Math.PI*2,n=(r()-.5)*46,patch=Math.sin(a*3+b*7)*Math.cos(a*5-b*4)*15+Math.sin(a*8+b*3)*7,v=Math.round(192+n+patch),i=(y*W+x)*4
  pixels.set([v,Math.max(0,v-7),Math.max(0,v-13),255],i)
 }
 const map=new T.DataTexture(pixels,W,H,T.RGBAFormat);map.name='Procedural damp soil and silt';map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;map.generateMipmaps=true;map.repeat.set(1.7,1.7);map.needsUpdate=true;return map
}
function bankPoint(x,side,t){
 const w=drainWidths(x),f=drainFade(x),inner=w.water,outer=side<0?w.north:w.south,d=lerp(inner,outer,t),z=drainCenter(x)+side*d
 // Lower muddy edge, then exposed rock/soil at upper bank. The water and
 // banks share exact local positions at every station so there is no gap.
 return [x,lerp(drainBedY(x)+.20*f,grade(x,z)-.025,Math.pow(t,.80)),z]
}
function box(m,p,y,w,h,l,c,angle=yaw){if(w<=0||h<=0||l<=0)return;m.add(new T.BoxGeometry(w,h,l).rotateY(angle).translate(p[0],y,p[1]),c)}
function beam(m,a,b,w,h,c){const A=new T.Vector3(...a),B=new T.Vector3(...b),v=B.clone().sub(A),mid=A.clone().add(B).multiplyScalar(.5);m.add(new T.BoxGeometry(w,h,v.length()).applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,0,1),v.normalize())).translate(...mid.toArray()),c)}
function fineWire(m,a,b){
 const A=new T.Vector3(...a),B=new T.Vector3(...b),v=B.clone().sub(A),mid=A.clone().add(B).multiplyScalar(.5)
 m.add(new T.CylinderGeometry(.0065,.0065,v.length(),3,1,true).applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v.normalize())).translate(...mid.toArray()),rust)
}
function wirePanel(m,a,b,baseA,baseB,height,step=.21){
 const n=dist(a,b);if(n<.2)return
 // Tiny chain-link diamonds, clipped to the panel. Batched geometry avoids
 // transparent sorting and renders correctly in the actual offline model.
 function point(x,y){const t=x/n;return [lerp(a[0],b[0],t),lerp(baseA,baseB,t)+y,lerp(a[1],b[1],t)]}
 for(const s of [-1,1])for(let k=-height;k<=n+height;k+=step){
  let x0=Math.max(0,Math.min(k,k+s*height)),x1=Math.min(n,Math.max(k,k+s*height));if(x1-x0<.035)continue
  const y0=(x0-k)/s,y1=(x1-k)/s
  fineWire(m,point(x0,y0),point(x1,y1))
 }
 beam(m,point(0,0),point(n,0),.035,.038,rust);beam(m,point(0,height),point(n,height),.045,.05,rust)
 box(m,a,baseA+height/2,.064,height+.06,.064,0x665d50,0)
 box(m,b,baseB+height/2,.064,height+.06,.064,0x665d50,0)
}
function roadsideLitter(m,p,y,r,count=1){
 for(let j=0;j<count;j++){
  const q=[p[0]+(r()-.5)*.58,p[1]+(r()-.5)*.58],col=paper[Math.floor(r()*paper.length)],v=.05+r()*.17
  if(r()<.25){m.add(new T.IcosahedronGeometry(1,0).scale(v,.025+r()*.085,v*.63).rotateY(r()*6.28).translate(q[0],y+.055,q[1]),col)}
  else {const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([q[0]-v,y+.012,q[1]-v*.5,q[0]+v*.6,y+.025,q[1]-v*.7,q[0]+v,y+.02,q[1]+v*.5,q[0]-v,y+.012,q[1]-v*.5,q[0]+v,y+.02,q[1]+v*.5,q[0]-v*.4,y+.045,q[1]+v*.7],3));g.computeVertexNormals();m.add(g,col)}
 }
}
function leafTexture(){
 const W=128,H=128,data=new Uint8Array(W*H*4),r=rand(6721)
 // Small original leaf silhouettes distributed around branching stems.
 // Alpha-tested cards give a twig/leaf mass without solid angular balls.
 const mixcol=[[57,75,46],[84,97,58],[108,114,67],[122,114,65],[73,90,54],[93,103,65]]
 const put=(x,y,c)=>{if(x>=0&&y>=0&&x<W&&y<H)data.set([...c,255],(y*W+x)*4)}
 function line(x1,y1,x2,y2){for(let i=0,N=Math.max(1,Math.ceil(Math.hypot(x2-x1,y2-y1)));i<=N;i++){const t=i/N,x=Math.round(lerp(x1,x2,t)),y=Math.round(lerp(y1,y2,t));put(x,y,[100,83,55]);put(x+1,y,[88,75,50])}}
 for(let k=0;k<20;k++){
  const x=16+r()*96,y=18+r()*98;line(64,8,x,y)
  for(let j=0;j<7;j++){
   const cx=x+(r()-.5)*44,cy=y+(r()-.5)*37,rx=2+r()*5,ry=3+r()*7,a=r()*6.28,c=mixcol[Math.floor(r()*mixcol.length)],ca=Math.cos(a),sa=Math.sin(a)
   if(cx<5||cx>123||cy<5||cy>123)continue
   for(let yy=Math.floor(cy-ry-rx);yy<=cy+ry+rx;yy++)for(let xx=Math.floor(cx-ry-rx);xx<=cx+rx+ry;xx++){
    const dx=xx-cx,dy=yy-cy;if(((dx*ca-dy*sa)/rx)**2+((dx*sa+dy*ca)/ry)**2<1)put(xx,yy,c)
   }
  }
 }
 const map=new T.DataTexture(data,W,H,T.RGBAFormat);map.name='Original scrub foliage cutout';map.colorSpace=T.SRGBColorSpace;map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;map.generateMipmaps=true;map.needsUpdate=true;return map
}
function cardBatch(){
 const pos=[],uv=[]
 function card(p,y,width,h,angle){
  const dx=Math.cos(angle)*width/2,dz=Math.sin(angle)*width/2,[x,z]=p
  const a=[x-dx,y,z-dz],b=[x+dx,y,z+dz],c=[x+dx,y+h,z+dz],d=[x-dx,y+h,z-dz]
  for(const [q,u,v] of [[a,0,0],[b,1,0],[c,1,1],[a,0,0],[c,1,1],[d,0,1]]){pos.push(...q);uv.push(u,v)}
 }
 function mesh(){if(!pos.length)return null;const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();const o=new T.Mesh(g,new T.MeshLambertMaterial({map:leafTexture(),alphaTest:.42,side:T.DoubleSide}));o.name='Crossed cutout bramble leaf clusters';o.receiveShadow=true;return o}
 return {card,mesh}
}
function brush(m,p,y,r,scale,cards){
 // Lean irregular branches and little leaves, not cloned spherical trees.
 const branchCount=2+Math.floor(r()*2),h=(.48+r()*.82)*scale
 // Four crossing textured twig/leaf planes are a small alpha-cutout
 // approximation of the dense bramble visible in Street View.
 const a=r()*Math.PI
 for(let k=0;k<4;k++){
  const xx=p[0]+(r()-.5)*h*.5,zz=p[1]+(r()-.5)*h*.5
  cards.card([xx,zz],y+.06*scale,(1.1+r()*.5)*scale,h*(.84+r()*.4),a+k*Math.PI/4)
 }
 for(let j=0;j<branchCount;j++){
  const q=[p[0]+(r()-.5)*h,y+h*(.46+r()*.58),p[1]+(r()-.5)*h]
  m.rod([p[0],y-.05,p[1]],q,.009*scale,0x76674a,.004*scale,3)
  for(let k=0;k<2;k++){
   const t=.35+r()*.65,x=lerp(p[0],q[0],t),v=lerp(y,q[1],t),z=lerp(p[1],q[2],t),w=(.08+r()*.17)*scale
   m.add(new T.OctahedronGeometry(1,0).scale(w,w*.47,w*.70).rotateY(r()*6.28).translate(x+(r()-.5)*.24,v,z+(r()-.5)*.24),leaf[Math.floor(r()*leaf.length)])
  }
 }
}
export function bilalDrainLandmark(scene,{start=drainLimits[0],end=drainLimits[1],bridge=true,detail=true}={}){
 const group=new T.Group();group.name=bridge?'Bilal drainage + Tippu Sultan Road bridge':'Bilal drainage channel bank'
 const solid=modelParts(),wire=modelParts(),veg=modelParts(),debris=modelParts(),cards=cardBatch(),banks=buffer(),water=buffer(),r=rand(Math.floor(start)*19)
 const xs=[...new Set([...samples(start,end,1.15),...([694,775.3,832.3].filter(x=>x>start&&x<end))])].sort((a,b)=>a-b)
 for(let i=1;i<xs.length;i++){
  const a=xs[i-1],b=xs[i],za=drainCenter(a),zb=drainCenter(b),wa=drainWidths(a).water,wb=drainWidths(b).water
  const y=drainWaterY(a),Y=drainWaterY(b),c=i%5===0?0xe0dad1:0xe8e9dd
  // Level across the channel with gentle source-aligned longitudinal grade.
  water.quad([a,y,za-wa],[a,y,za+wa],[b,Y,zb+wb],[b,Y,zb-wb],c)
  banks.quad([a,drainBedY(a),za-wa],[a,drainBedY(a),za+wa],[b,drainBedY(b),zb+wb],[b,drainBedY(b),zb-wb],0x514c3c)
  for(const q of [-1,1]){
   for(let j=0;j<4;j++){
    const t=j/4,u=(j+1)/4,col=j===0?0x555849:j===1?0x696552:j===2?(i%3?0x84785d:0x766c55):(i%3?0x8b7d64:0x958568)
    banks.quad(bankPoint(a,q,t),bankPoint(b,q,t),bankPoint(b,q,u),bankPoint(a,q,u),col)
   }
   const rim=x=>{const w=drainWidths(x),z=drainCenter(x)+q*((q<0?w.north:w.south)+2.75*drainFade(x));return [x,grade(x,z)-.032,z]}
   const ra=rim(a),rb=rim(b)
   banks.quad(bankPoint(a,q,1),bankPoint(b,q,1),rb,ra,0x897b62)
   // Close the excavated terrain seam even between sampled terrain vertices.
   // The cap stays below existing asphalt and cannot block travel.
   banks.quad(ra,rb,[rb[0],visualGround(rb[0],rb[2])-.32,rb[2]],[ra[0],visualGround(ra[0],ra[2])-.32,ra[2]],0x756750)
  }
 }
 const bankMaterial=new T.MeshLambertMaterial({vertexColors:true,map:soilMap(),side:T.DoubleSide}),waterMaterial=new T.MeshStandardMaterial({vertexColors:true,map:murkyMap(),roughness:.78,metalness:0,side:T.DoubleSide})
 const river=water.mesh(waterMaterial,'Opaque grey-green wastewater with moving surface streaks');river.userData.bilalWater=true;river.onBeforeRender=()=>{waterMaterial.map.offset.x=(performance.now()*.000025)%1};group.add(banks.mesh(bankMaterial,'Excavated bed and uneven damp banks'),river)
 // Brush and a limited number of illustrative small rocks/litter. Scope
 // only roughly 200m around the existing mosque, otherwise retain old data.
 if(detail)for(let x=start+1.0;x<end-1;x+=1.16){
  if(drainFade(x)<.2)continue
  for(const side of [-1,1]){
   const t=.18+r()*.66,p=bankPoint(x,side,t),q=[p[0],p[2]]
   if(onDrainBridge(...q,1))continue
   if(r()<.93&&roadClear(q,.18))brush(veg,q,p[1],r,.95+r()*.72,cards)
   if(r()<.42&&roadClear(q,.18))veg.add(new T.DodecahedronGeometry(1,0).scale(.17+r()*.26,.10+r()*.15,.14+r()*.24).rotateY(r()*6.28).translate(p[0],p[1]+.055,p[2]),r()<.5?0x746a55:0x8c836b)
   if(r()<.53)roadsideLitter(debris,q,p[1]+.025,r,2)
   if(r()<.40){const zz=drainCenter(x)+side*(drainWidths(x).water-.25),yy=drainWaterY(x);roadsideLitter(debris,[x,zz],yy+.008,r,2)}
  }
 }
 // Bank walkway fence from the confirmed Jan 2023 north-side panorama.
 // Work inside the gap between mapped parallel road and the actual stream.
 // Endpoints are illustrative; geometry cannot encroach on a public lane.
 const westStart=Math.max(start,670),westEnd=Math.min(end,746)
 for(let x=westStart;x<westEnd-.6;x+=2.1){
  const x2=Math.min(westEnd,x+2.1),p=[x,drainCenter(x)-drainWidths(x).north-.67],q=[x2,drainCenter(x2)-drainWidths(x2).north-.67]
  if(onDrainBridge(...p,.6)||onDrainBridge(...q,.6)||!roadClear(p,.42)||!roadClear(q,.42))continue
  const a=grade(...p),b=grade(...q),m=[(p[0]+q[0])/2,(p[1]+q[1])/2]
  beam(solid,v3(p,a+.18),v3(q,b+.18),.28,.35,concrete)
  beam(solid,v3(p,a+.375),v3(q,b+.375),.34,.065,stone)
  // Stone plinth mortar seams, rust-dark mesh fence with a top frame.
  for(const t of [.34,.67]){const n=[lerp(p[0],q[0],t),lerp(p[1],q[1],t)];box(solid,n,grade(...n)+.19,.036,.30,.29,0x6e6457,0)}
  wirePanel(wire,p,q,a+.40,b+.40,1.72,.23)
  if(r()<.92){brush(veg,m,grade(...m)+.32,r,1.43,cards);const off=[m[0]+.38,m[1]+.35];brush(veg,off,grade(...off)+.13,r,1.12,cards)}
 }
 if(bridge){
  const deck=buffer(),L=bridgeSpan/2,W=bridgeHalfWidth
  const sx=samples(-L,L,1.25)
  // Real solid deck supports the unchanged road ribbon and shoulder. A
  // cut terrain under the span leaves an actual open hydraulic passage.
  for(let i=1;i<sx.length;i++){
   const a=sx[i-1],b=sx[i],p=(s,u,h)=>v3(bridgePoint(s,u),bridgeY(s,u)+h)
   deck.quad(p(a,-W,-.028),p(b,-W,-.028),p(b,W,-.028),p(a,W,-.028),0x928b7b)
   deck.quad(p(a,-W,-.54),p(a,W,-.54),p(b,W,-.54),p(b,-W,-.54),0x74736a)
   for(const side of [-1,1]){
    const u=side*W,k=side*3.02
    deck.quad(p(a,u,-.54),p(b,u,-.54),p(b,u,-.022),p(a,u,-.022),0xa49b84)
    // raised worn concrete walkway outside the 5.5m travel width.
    deck.quad(p(a,k,.105),p(b,k,.105),p(b,u,.105),p(a,u,.105),0xb4a48b)
    deck.quad(p(a,k,.035),p(b,k,.035),p(b,k,.105),p(a,k,.105),0x827866)
   }
  }
  group.add(deck.mesh(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),'Bridge deck, walkway and underside'))
  // Low abutments on the banks rather than a fake beam across the water.
  for(const s of [-L,L]){const p=bridgePoint(s),y=bridgeY(s,0);box(solid,p,y-1.28,2*W,1.60,.65,0x837d6e);box(solid,p,y-.57,2*W,.22,.81,0xb0a38e)}
  for(const side of [-1,1]){
   const u=side*3.95
   // Concrete black/cream open rails at both sides, chain-link above. The
   // southern end has the distinctive weathered diagonal hazard-painted block.
   for(let s=-L;s<L-.3;s+=1.65){
    const t=Math.min(L,s+1.65),a=bridgePoint(s,u),b=bridgePoint(t,u),ya=bridgeY(s,u),yb=bridgeY(t,u),mid=bridgePoint((s+t)/2,u)
    if(t<-4.1){
     beam(solid,v3(a,ya+.46),v3(b,yb+.46),.31,.73,0xb7a384)
     // Angled black paint on the road-facing side, with paper rectangles
     // on one rail as visually observed. No real names or notices copied.
     for(let k=0;k<3;k++){
      const l=s+.08+k*(t-s)/3,rr=Math.min(t-.02,l+.26),h=.67,off=u-side*.21
      const q=(ss,yy)=>v3(bridgePoint(ss,off),bridgeY(ss,off)+yy)
      banks.quad(q(l,.12),q(rr,.12),q(Math.min(t,rr+.38),h),q(Math.min(t,l+.38),h),0x66604e)
     }
     if(side<0)for(let k=0;k<3;k++){const p=bridgePoint(s+.20+k*.36,u-side*.17);box(solid,p,grade(...p)+.69,.012,.19,.30,k%2?0xd5c6a4:0xd8d3ba)}
    }else{
     box(solid,a,ya+.55,.23,.89,.25,concrete);box(solid,b,yb+.55,.23,.89,.25,concrete)
     for(const [h,col] of [[.25,concrete],[.54,dark],[.82,concrete]])beam(solid,v3(a,ya+h),v3(b,yb+h),.21,.13,col)
    }
    wirePanel(wire,a,b,ya+.97,yb+.97,1.36,.185)
    if(roadClear(mid,.4)){const p=bridgePoint((s+t)/2,side*3.44);roadsideLitter(debris,p,grade(...p)+.12,r,5)}
   }
   // Concentrated refuse at north/east roadside, reference-based typology;
   // all scraps are tiny decorations outside the actual carriageway.
   for(let i=0;i<26;i++){
    const s=-L-2+r()*(bridgeSpan+4),p=bridgePoint(s,side*(3.3+r()*.46))
    if(!roadClear(p,.22))continue
    const y=onDrainBridge(...p)?grade(...p)+.13:grade(...p)+.02
    roadsideLitter(debris,p,y,r,3)
   }
  }
 }
 for(const [parts,name] of [[solid,'Weathered concrete rails, masonry and supports'],[wire,'Rusted chain-link fences'],[veg,'Bank brambles and vegetation'],[debris,'Small illustrative litter and debris']]){
  // Empty groups do not allocate a mesh or draw call.
  if(!parts.count())continue
  const m=parts.mesh();m.name=name;m.receiveShadow=true;m.castShadow=name.startsWith('Weathered');group.add(m)
 }
 const plant=cards.mesh();if(plant)group.add(plant);scene.add(group);return group
}
export const bilalDrainEntries=scene=>[
 {key:'bilal-drain-west',bounds:[646,730,-1190,-1150],build:()=>bilalDrainLandmark(scene,{start:646,end:730,bridge:false})},
 {key:'bilal-drain-crossing',bounds:[730,790,-1210,-1150],build:()=>bilalDrainLandmark(scene,{start:730,end:790,bridge:true})},
 {key:'bilal-drain-east',bounds:[790,853,-1242,-1180],build:()=>bilalDrainLandmark(scene,{start:790,end:853,bridge:false})}
]
export function bilalDrainCollisions(p,index){
 if(dist(p,bridgeCenter)>250)return
 const L=bridgeSpan/2
 for(const side of [-1,1])for(let s=-L+.45;s<L;s+=1.0){
  const q=bridgePoint(s,side*3.95),y=grade(...q)
  if(roadClear(q,.5))index.box(q[0],y+.85,q[1],.29,1.75,1.12,yaw)
 }
 // Block the exposed open bed if someone drives off-road; leave the
 // bridge carriageway and the mapped north-bank lane fully passable.
 for(let x=drainLimits[0]+5;x<drainLimits[1]-5;x+=1.8){
  if(drainFade(x)<.25)continue
  const q=[x,drainCenter(x)];if(onDrainBridge(...q,1.35))continue
  for(const side of [-1,1]){const z=q[1]+side*(side<0?drainWidths(x).north:drainWidths(x).south)*.71,p=[x,z];if(roadClear(p,.8))index.box(x,grade(x,z)+.15,z,1.6,.82,1.3,0)}
 }
}
