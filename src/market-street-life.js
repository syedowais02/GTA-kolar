// Roadside scenery, not an inventory of current inhabitants, merchandise,
// drainage works or land boundaries. Existing MB Road route, roofs and
// identified businesses remain the only georeferenced anchors.
import * as T from 'three'
import {grade} from './antaragange.js'
import {nearby,gap,dist} from './roads.js'
import {pavedWidth} from './road-hierarchy.js'
import {spatialBuckets} from './streaming.js'
import {modelParts} from './model-parts.js'
const hash=i=>{const v=Math.sin(i*127.91+74.21)*43758.5453;return v-Math.floor(v)}
const add=(p,n,d)=>[p[0]+n[0]*d,p[1]+n[1]*d]
const mid=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2]
function inside(p,r){let hit=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const a=r[i],b=r[j];if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<a[0]+(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1]))hit=!hit}return hit}
function ringDist(p,r){if(inside(p,r))return 0;let d=Infinity;for(let i=0;i<r.length;i++){const a=r[i],b=r[(i+1)%r.length],length=dist(a,b);if(length>.01)d=Math.min(d,gap(p,{a,b,length}))}return d}
function roofLookup(roofs,layout){
 const s=24,cells=new Map(),rings=roofs.map(r=>r?.[2]?.[0]).filter(r=>r?.length>2)
 // No additional details inside the independent theatre estate or burial
 // scene; their local artists own those boundaries.
 rings.push(layout.theatre.ring)
 if(layout.burialGround?.ring)rings.push(layout.burialGround.ring)
 rings.push(...(layout.ksrtcRitiInfill?.reservedRings||[]))
 for(const r of rings){const xs=r.map(p=>p[0]),zs=r.map(p=>p[1]);for(let x=Math.floor((Math.min(...xs)-20)/s);x<=Math.floor((Math.max(...xs)+20)/s);x++)for(let z=Math.floor((Math.min(...zs)-20)/s);z<=Math.floor((Math.max(...zs)+20)/s);z++){const k=x+','+z;if(!cells.has(k))cells.set(k,[]);cells.get(k).push(r)}}
 return p=>{const r=cells.get(Math.floor(p[0]/s)+','+Math.floor(p[1]/s))||[];return r.reduce((d,r)=>Math.min(d,ringDist(p,r)),Infinity)}
}
// 2019 imagery predates 2023 temporal heights / 2024 source roofs.
 // Remove only canopy centers physically inside the 16 new roof polygons;
 // do not cull nearby crowns or change the historical source files.
export function marketInfillCanopyClear(layout){
 const ids=new Set([...(layout?.ksrtcRitiInfill?.added_source_ids||[]),...(layout?.streetwallPass?.addedIds||[])])
 const rings=(layout?.buildings||[]).filter(b=>ids.has(b[0])).map(b=>b[2][0])
 const bounds=rings.map(r=>{const x=r.map(p=>p[0]),z=r.map(p=>p[1]);return [r,Math.min(...x),Math.max(...x),Math.min(...z),Math.max(...z)]})
 return p=>!bounds.some(([r,l,h,t,b])=>p[0]>=l&&p[0]<=h&&p[1]>=t&&p[1]<=b&&inside(p,r))
}
const roadClear=(p,pad=.22)=>nearby(p).every(s=>gap(p,s)>Math.max(s.w,pavedWidth(s))*.5+pad)
function local(p,yaw,u,v){return [p[0]+Math.cos(yaw)*u+Math.sin(yaw)*v,p[1]-Math.sin(yaw)*u+Math.cos(yaw)*v]}
function envelope(p,yaw,w,l){return [-.5,0,.5].flatMap(x=>[-.5,0,.5].map(z=>local(p,yaw,w*x,l*z)))}
const shops=f=>f.mode==='shutter'?'closed':/AUTO|REPAIR|HARDWARE/.test(f.label+' '+f.name)?'repair':/MEALS|HOTEL|BAKE|MEHFIL/.test(f.name+' '+f.label)?'food':/ELECTRIC|APPLIANCE|ELECTRONIC/.test(f.name+' '+f.label)?'electric':f.mode==='textile'?'textile':f.mode==='glass'?'glass':'market'
export function marketLifePlan(layout,roofs,edges,activity={bikes:[],poles:[]}){
 const roofDistance=roofLookup(roofs,layout),surfaces=[],props=[],grates=[]
 const reserved=activity.bikes.map(a=>({p:a.p,r:1.25})).concat(activity.poles.map(a=>({p:a.p,r:.65})))
 const safe=(q,pad=.3)=>roadClear(q,pad)&&roofDistance(q)>.28
 function place(type,p,yaw,w,l,seed,minClear=.3){const r=Math.hypot(w,l)*.5;if(reserved.some(a=>dist(a.p,p)<a.r+r+.18))return false
  const bounds=envelope(p,yaw,w,l);if(!bounds.every(q=>safe(q,minClear)))return false
  // All objects rest on sloping terrain/curbs without hanging across banks.
  const ys=bounds.map(q=>grade(...q));if(Math.max(...ys)-Math.min(...ys)>.32)return false
  props.push({type,p,yaw,w,l,seed});reserved.push({p,r});return true
 }
 // Fill actual safe spaces behind the varying width curb; not a single
 // giant concrete slab. Break naturally at side roads and roof polygons.
 // New material is intentionally below the existing doorstep aprons.
 for(const [i,e] of edges.entries()){
  const {a,b,n,offset:o,width:w}=e,start=o+.16+w,point=mid(a,b)
  const nearest=roofDistance(add(point,n,start+.65))
  // Fill the wider source-bounded setbacks of the first 400 m
  // without pretending that the full yard is a sidewalk or parcel.
  const infill=!!layout.ksrtcRitiInfill&&e.chain<405
  const yard=infill&&e.chain>245&&e.chain<305&&n[0]<-.35
  const max=infill?(nearest<19?Math.min(15,nearest+1.5):7.5):(nearest<9?Math.min(7,nearest+1.5):4)
  // Use larger cells in deep setbacks, where small paving seams aren't
  // visible; the graded boundary stays precise at the existing kerb.
  for(let d=0;d<max;){
   const step=d<3.4?.85:1.6,lo=start+d,hi=start+Math.min(max,d+step)
   d+=step
   if(hi-lo<.2)break
   const ring=[add(a,n,lo),add(b,n,lo),add(b,n,hi),add(a,n,hi)]
   const check=[...ring,mid(ring[0],ring[1]),mid(ring[1],ring[2]),mid(ring[2],ring[3]),mid(ring[3],ring[0]),mid(ring[0],ring[2])]
   if(!check.every(q=>safe(q,.24)))break
   const p=mid(ring[0],ring[2]),rd=roofDistance(p),section=Math.floor(e.chain/11)
   const type=!yard&&(rd<3.5||nearest<4.8||infill&&rd<6&&nearest<11)?'concrete':hash(section+e.side*367)<.53?'gravel':'earth'
   surfaces.push({p,ring,type,seed:i*13+d})
  }
  // Recessed-looking inspection covers rather than a continuous fabricated
  // sewer. Generic city furnishing, not measured drain positions.
  if(i%17===4&&w>.9){const p=add(point,n,o+.5),yaw=Math.atan2(n[0],n[1]);if(envelope(p,yaw,.65,.43).every(q=>safe(q,.25)))grates.push({p,yaw})}
 }
 // Activity is localized to compatible source-facing bays. Keep the
 // frontage centre open by placing merchandise next to one jamb.
 for(const [i,f] of layout.fronts.entries()){
  if(f.signature||f.unlabelled||!f.projection_clear||shops(f)==='closed'||hash(i+8)<.24)continue
  const k=shops(f),s=i+135
  let type=k==='repair'?'tyres':k==='food'?'tea':k==='electric'?'appliances':k==='textile'?'rack':k==='market'?'produce':hash(s)<.43?'board':'crates'
  const w=type==='tea'||type==='rack'?1.05: type==='appliances'?1.35:.87,l=type==='tea'?.82:type==='tyres'?.72:.6
  const u=(i%2?1:-1)*Math.max(.4,f.width*.32)
  for(const v of [.94,1.32,1.73,2.2]){
   const p=local(f.p,f.yaw,u,v)
   if(place(type,p,f.yaw,w,l,s))break
  }
 }
 // A few human-scaled parked cycles, handcarts and waiting pedestrians in
 // larger clearance-safe forecourts. A cart was visible in Jan 2023 imagery;
 // placements and people are illustrative and have no actual identities.
 for(const [i,e] of edges.entries()){
  const s=i+2000,block=Math.floor(e.chain/9)
  if(hash(s)>.21)continue
  const yaw=Math.atan2(e.n[0],e.n[1]),m=mid(e.a,e.b)
  const k=hash(s+1)
  if(k<.5&&e.width>=.95){
   // Centre over pavement, not over road. Keep a passage to the shop.
   const p=add(m,e.n,e.offset+.16+e.width*.62)
   if(props.filter(x=>x.type==='person').some(x=>dist(x.p,p)<8.0))continue
   place('person',p,yaw+(hash(s)*2-1)*.85,.46,.40,s,.45)
  }else if(k>.65){
   const type=k>.96?'cart':k>.90?'cycle':k>.80?'sacks':'planter'
   const w={cart:1.42,cycle:.64,sacks:.85,planter:.53}[type],l={cart:1.8,cycle:1.82,sacks:.60,planter:.53}[type]
   for(const d of [e.offset+.16+e.width+1.12,e.offset+.16+e.width+2.0]){
    const p=add(m,e.n,d);if(props.some(o=>o.type===type&&dist(o.p,p)<(type==='cart'?32:13)))continue
    if(place(type,p,yaw+Math.PI/2,w,l,s,.65))break
   }
  }
 }
 return {surfaces,props,grates}
}
function surfaceGeometry(items){
 const v=[],uv=[],colors=[],color=new T.Color()
 for(const a of items){const base={earth:0xb9a084,gravel:0xaa9d89,concrete:0xa7a49a}[a.type];color.setHex(base).multiplyScalar(.9+hash(a.seed)*.16)
  const ids=[0,1,2,0,2,3],ring=a.ring
  if((ring[1][0]-ring[0][0])*(ring[2][1]-ring[0][1])-(ring[1][1]-ring[0][1])*(ring[2][0]-ring[0][0])>0)ids.reverse()
  for(const i of ids){const p=ring[i];v.push(p[0],grade(...p)+.046,p[1]);uv.push(p[0]/3,p[1]/3);colors.push(color.r,color.g,color.b)}
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals()
 const data=new Uint8Array(64*64*4);for(let i=0;i<4096;i++){let t=197+Math.floor(55*hash(i)),j=i*4;data[j]=t;data[j+1]=t;data[j+2]=t;data[j+3]=255}
 const map=new T.DataTexture(data,64,64,T.RGBAFormat);map.wrapS=map.wrapT=T.RepeatWrapping;map.colorSpace=T.SRGBColorSpace;map.generateMipmaps=true;map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;map.needsUpdate=true
 const mesh=new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true,map,side:T.DoubleSide}));mesh.name='Grade-fitted market forecourts · mixed surfaces';mesh.receiveShadow=true;return mesh
}
function propGeometry(items,grates){
 const m=modelParts(),dark=0x45443e,steel=0x77786e,wood=0x847052
 for(const a of items){
  const {p,yaw,seed:s,type}=a,base=grade(...p)+(type==='person'?.105:.07)
  const P=(x,y,z)=>{const q=local(p,yaw,x,z);return [q[0],base+y,q[1]]}
  const B=(x,y,z,w,h,l,c)=>{const q=P(x,y,z);m.add(new T.BoxGeometry(w,h,l).rotateY(yaw).translate(...q),c)}
  const R=(u,v,r,c,t=r,n=5)=>{
   // All short rods are joined to other parts. Open cylinders save caps
   // hidden at the joints and a large amount of geometry on pedestrians.
   const a=new T.Vector3(...P(...u)),b=new T.Vector3(...P(...v)),dir=b.clone().sub(a)
   const g=new T.CylinderGeometry(t,r,dir.length(),n,1,true)
   g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize()))
   g.translate(...a.add(b).multiplyScalar(.5).toArray());m.add(g,c)
  }
  const S=(x,y,z,w,h,l,c)=>{const q=P(x,y,z);m.add(new T.SphereGeometry(1,6,3).scale(w,h,l).rotateY(yaw).translate(...q),c)}
  const wheel=(x,y,z,r,wide=.05)=>{const q=P(x,y,z);m.add(new T.TorusGeometry(r*.8,r*.20,5,12).rotateY(Math.PI*.5+yaw).translate(...q),dark);R([x-wide,y,z],[x+wide,y,z],r*.20,steel)}
  const crate=(x,y,z,c)=>{B(x,y+.095,z,.42,.19,.36,c);for(let k=0;k<3;k++)B(x-.15+k*.15,y+.14,z+.187,.025,.13,.016,dark)}
  if(type==='tyres'){
   for(let j=0;j<4;j++){const q=P(.05,.08+j*.13,0);m.add(new T.TorusGeometry(.235,.075,5,12).rotateX(Math.PI/2).translate(...q),j%2?0x353633:0x42433f)}
   B(-.35,.05,-.16,.24,.10,.23,0x615b4b)
  }else if(type==='tea'){
   B(0,.42,0,.98,.80,.57,0x6e7771);B(0,.85,0,1.04,.075,.66,0xa1a39b);B(0,.40,.30,.91,.57,.025,0x968364)
   R([-.30,.89,0],[-.30,1.10,0],.13,steel,.10);R([-.30,1.11,0],[-.30,1.15,0],.025,dark)
   for(let j=0;j<4;j++)R([-.03+j*.12,.89,.14],[-.03+j*.12,.97,.14],.038,0xbeb5a2,.043)
   B(.28,.98,-.13,.20,.19,.24,0x957450)
  }else if(type==='appliances'){
   B(-.32,.36,0,.60,.72,.52,0xbfc4bc);B(-.32,.46,.268,.47,.39,.025,0x7d8e8a);B(-.32,.70,.268,.52,.11,.028,0xd0d3c9);B(.31,.52,0,.54,1.04,.50,0xe2ddd0);B(.09,.66,.258,.032,.31,.032,steel);B(.31,.76,.258,.50,.018,.025,0xa9a79c)
  }else if(type==='rack'){
   for(const x of [-.46,.46]){R([x,.035,-.25],[x,.035,.25],.03,steel);R([x,.035,0],[x,1.62,0],.026,steel)}R([-.46,1.60,0],[.46,1.60,0],.024,steel)
   for(let j=0;j<5;j++){const x=-.35+j*.17,c=[0xac6661,0x486a9a,0xd9b66c,0x748f82,0x9c6797][(j+Math.floor(hash(s)*5))%5];B(x,1.10,.01,.14,.76,.055,c);B(x,1.43,.01,.19,.25,.05,c)}
  }else if(type==='produce'||type==='crates'){
   crate(-.20,0,-.10,wood);crate(.22,0,.05,0x776949);crate(-.19,.19,-.09,0x8e8856)
   if(type==='produce')for(let j=0;j<8;j++)S(-.33+(j%4)*.084,.415,-.20+Math.floor(j/4)*.16,.045,.05,.046,j%3?0xa99450:0x72824b)
  }else if(type==='board'){
   R([-.34,.03,-.21],[-.34,.83,0],.025,steel);R([.34,.03,-.21],[.34,.83,0],.025,steel);R([-.34,.03,.21],[-.34,.83,0],.025,steel);R([.34,.03,.21],[.34,.83,0],.025,steel)
   B(0,.48,0,.70,.66,.06,0xbeb5a2);B(0,.69,.037,.60,.12,.015,0x4b746e);for(let j=0;j<3;j++)B(0,.57-j*.12,.04,.49-j*.04,.045,.02,0x9b917c)
  }else if(type==='person'){
   const h=.88+hash(s+3)*.12,skin=[0x976d51,0x795440,0xb88b68,0xa27756][Math.floor(hash(s)*4)],shirt=[0x677b94,0xd0bda2,0xa65f59,0x6b8c72,0x9b7899,0xd8d5c3][Math.floor(hash(s+2)*6)],pants=hash(s+1)>.5?0x46566b:0x776c5c
   for(const x of [-.095,.095]){R([x,.10,0],[x,.85*h,0],.076,pants,.084);B(x,.043,.038,.16,.08,.24,dark)}
   S(0,1.10*h,0,.22,.36,.133,shirt);R([0,.82*h,0],[0,1.33*h,0],.15,shirt,.20)
   for(const x of [-1,1]){R([x*.19,1.27*h,0],[x*.25,1.05*h,.014],.06,shirt,.052);R([x*.25,1.05*h,.014],[x*.21,.82*h,.04],.046,skin,.04);S(x*.21,.80*h,.04,.045,.066,.045,skin)}
   R([0,1.32*h,0],[0,1.44*h,0],.071,skin);S(0,1.54*h,0,.109,.158,.105,skin);S(0,1.61*h,-.025,.111,.093,.105,0x35302b)
  }else if(type==='cycle'){
   for(const z of [-.62,.62])wheel(0,.31,z,.31,.04)
   const frame=0x687a74;R([0,.31,-.62],[0,.67,-.16],.026,frame);R([0,.31,-.62],[0,.32,.18],.023,frame);R([0,.32,.18],[0,.67,-.16],.026,frame);R([0,.32,.18],[0,.68,.45],.027,frame);R([0,.68,.45],[0,.31,.62],.025,steel);R([0,.67,-.16],[0,.68,.45],.026,frame);R([0,.68,.45],[0,.88,.53],.023,steel);R([-.24,.88,.53],[.24,.88,.53],.022,steel);B(0,.75,-.19,.23,.08,.24,dark)
  }else if(type==='cart'){
   for(const x of [-.59,.59])wheel(x,.34,0,.33,.06)
   B(0,.64,0,1.25,.15,1.35,wood);B(0,.76,-.59,1.25,.19,.07,0x80714d);for(const x of [-.60,.60])B(x,.78,0,.07,.22,1.22,0x78836e)
   for(let j=0;j<6;j++)crate(-.38+(j%2)*.51,.72,-.42+Math.floor(j/2)*.38,j%2?0x8b8052:0x857151)
   for(const x of [-.39,.39])R([x,.65,.58],[x,.84,.86],.031,wood)
   R([-.39,.84,.86],[.39,.84,.86],.032,wood)
  }else if(type==='sacks'){
   for(let j=0;j<3;j++)S(-.24+j*.24,.18,0,.19,.20,.23,j%2?0xa7a28b:0xb8a282)
  }else if(type==='planter'){
   R([0,.02,0],[0,.33,0],.17,0x8d6d56,.25,8);R([0,.335,0],[0,.36,0],.23,0x594d38)
   for(let j=0;j<5;j++){let x=(hash(j+s)-.5)*.22,z=(hash(j+s+16)-.5)*.22;R([0,.33,0],[x,.74,z],.018,0x586a42);S(x,.68,z,.12,.18,.10,j%2?0x6b7a4c:0x7c8751)}
  }
 }
 // Grade-conforming utility covers sit flush on the existing paver strip.
 for(const a of grates){const {p,yaw}=a,y=grade(...p)+.132
  function plate(x,z,w,l,c){const q=local(p,yaw,x,z);m.add(new T.BoxGeometry(w,.017,l).rotateY(yaw).translate(q[0],y,q[1]),c)}
  plate(0,0,.64,.42,0x777367);plate(0,0,.53,.33,0x393b39);for(let i=0;i<6;i++)plate(-.23+i*.09,0,.045,.32,0x85847a)
 }
 const root=new T.Group();root.name='Market stalls and human-scale roadside details'
 if(m.count()){const mesh=m.mesh();mesh.castShadow=mesh.receiveShadow=true;root.add(mesh)}return root
}
export function marketLifeEntries(layout,roofs,edges,activity){
 const {surfaces,props,grates}=marketLifePlan(layout,roofs,edges,activity),entries=[]
 for(const b of spatialBuckets(surfaces,x=>x.p,96))entries.push({...b,key:'market-forecourt-'+b.key,loadRadius:145,keepRadius:235,build:()=>surfaceGeometry(b.items)})
 for(const b of spatialBuckets(props.concat(grates),x=>x.p,96))entries.push({...b,key:'market-life-'+b.key,loadRadius:105,keepRadius:180,build:()=>propGeometry(b.items.filter(x=>x.type),b.items.filter(x=>!x.type))})
 return entries
}
