import * as T from 'three'
import {grade} from './antaragange.js'
import {dist,gap,mix,nearby} from './roads.js'
import {modelParts} from './model-parts.js'
import {hatchback,motorcycle} from './traffic.js'
import {tmPaths,tmSegments,tmBridgeIds,tmCustom,tmSpec,tmScope,tmMainLift,tmLift,tmHalf,tmNearest,clamp} from './tamaka-plan.js'

const C={asphalt:0x4d5354,wear:0x575b5a,shoulder:0x777970,white:0xe2dfd2,kerb:0xd9d6c7,black:0x42433d,cement:0xa5a39b,cap:0xc1bdb2,stain:0x807d70,steel:0x9da29d,post:0x707974,earth:0xb89e77,grass:0x8c965d,stone:0x918b80}
const norm=(a,b)=>{const l=dist(a,b);return [(b[1]-a[1])/l,(a[0]-b[0])/l]}
const shift=(p,n,d)=>[p[0]+n[0]*d,p[1]+n[1]*d]
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]
const V=(p,y)=>[p[0],y,p[1]]
const elevation=(s,p)=>grade(...p)+tmLift(s,p)
const paths=tmPaths.map((d,k)=>{
 const specs=tmSegments.filter(s=>s.path===k),out=[]
 for(let i=0;i<specs.length;i++){
  const s=specs[i],a=s.a,b=s.b,n=norm(a,b),N=Math.ceil(s.length/3.8)
  const miter=q=>{const v=[n[0]+q[0],n[1]+q[1]],d=dot(v,n);return d>.36?[v[0]/d,v[1]/d]:n}
  for(let j=0;j<N;j++)out.push({s,p:mix(a,b,j/N),n:j===0&&i?miter(norm(specs[i-1].a,a)):n,station:s.station+s.length*j/N})
  if(i===specs.length-1)out.push({s,p:b,n,station:s.station+s.length})
 }
 return out
})
const at=(q,d,h=0)=>V(shift(q.p,q.n,d),elevation(q.s,q.p)+h)
const roadHalf=q=>tmHalf(q.s,q.p)
const endFade=q=>q.s.path<2?clamp(Math.min(q.station,tmPaths[q.s.path].length-q.station)/35):clamp(Math.min(q.station,tmPaths[q.s.path].length-q.station)/22)
const shoulder=(q,sign)=>q.s.path<2?(sign===(q.s.path===0?-1:1)?.30:1.15)*endFade(q):.48*endFade(q)
const isInner=(q,k)=>q.s.path<2&&k===(q.s.path===0?-1:1)
const pairedCache=new WeakMap()
function paired(q){
 if(q.s.path>=2)return null
 if(pairedCache.has(q))return pairedCache.get(q)
 let best=null,d=Infinity
 for(const s of tmSegments)if(s.path===1-q.s.path){
  const n=gap(q.p,s);if(n<d){
   const u=clamp(((q.p[0]-s.a[0])*(s.b[0]-s.a[0])+(q.p[1]-s.a[1])*(s.b[1]-s.a[1]))/s.length**2)
   best={s,p:mix(s.a,s.b,u),n:norm(s.a,s.b),station:s.station+s.length*u};d=n
  }
 }
 pairedCache.set(q,best);return best
}
function medianDistance(q){
 const pair=paired(q);if(!pair)return Infinity
 return Math.max(2.9,Math.abs(dot([pair.p[0]-q.p[0],pair.p[1]-q.p[1]],q.n))/2)
}
function laneEdge(q,k){return k*(isInner(q,k)?Math.min(roadHalf(q),medianDistance(q)-.35):roadHalf(q))}
function surfaceEdge(q,k){const d=Math.abs(laneEdge(q,k))+shoulder(q,k);return k*(isInner(q,k)?Math.min(d,medianDistance(q)-.21):d)}
function needsCentral(q){
 const other=paired(q);return q.s.path<2&&(tmBridgeIds.has(q.s.id)||!!other&&tmBridgeIds.has(other.s.id)||medianDistance(q)<roadHalf(q)+.82)
}
const railOffset=(q,k)=>surfaceEdge(q,k)+k*.16
const medianCache=new WeakMap()
function medianRecord(a,b){
 if(medianCache.has(a))return medianCache.get(a)
 const result=computeMedian(a,b);medianCache.set(a,result);return result
}
function computeMedian(a,b){
 if(a.s.path!==0||endFade(a)<.10||endFade(b)<.10)return null
 const u=paired(a),v=paired(b);if(!u||!v)return null
 const A=V(mix(a.p,u.p,.5),(elevation(a.s,a.p)+elevation(u.s,u.p))/2),B=V(mix(b.p,v.p,.5),(elevation(b.s,b.p)+elevation(v.s,v.p))/2)
 return {A,B,u,v,barrier:needsCentral(a)||needsCentral(b)}
}
let texture
function asphaltTexture(){
 if(texture)return texture
 const size=128,bytes=new Uint8Array(size*size*4);let seed=18497
 for(let i=0;i<bytes.length;i+=4){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const f=185+(seed>>>24)%69;bytes[i]=bytes[i+1]=bytes[i+2]=f;bytes[i+3]=255}
 const t=new T.DataTexture(bytes,size,size,T.RGBAFormat);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.needsUpdate=true;t.userData.sharedSceneTexture=true;texture=t;return t
}
function quad(A,B,C,D){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([A,B,C,A,C,D].flat(),3));g.computeVertexNormals();return g}
function beam(m,A,B,w,h,col,dy=0){
 const L=Math.hypot(B[0]-A[0],B[2]-A[2]);if(L<.001)return
 m.add(new T.BoxGeometry(L,h,w).rotateZ(Math.atan2(B[1]-A[1],L)).rotateY(Math.atan2(A[2]-B[2],B[0]-A[0])).translate((A[0]+B[0])/2,(A[1]+B[1])/2+dy,(A[2]+B[2])/2),col)
}
function roadMesh(sections){
 const pos=[],rgb=[],uv=[],c=new T.Color()
 function emit(p,col){pos.push(...p);c.set(col);rgb.push(c.r,c.g,c.b);uv.push(p[0]/2.5,p[2]/2.5)}
 for(let i=1;i<sections.length;i++){
  const a=sections[i-1],b=sections[i],mid=mix(a.p,b.p,.5),color=[C.shoulder,C.asphalt,C.wear,C.asphalt,C.shoulder]
  const offsets=(q)=>[surfaceEdge(q,-1),laneEdge(q,-1),-roadHalf(q)*.45,roadHalf(q)*.45,laneEdge(q,1),surfaceEdge(q,1)]
  const r=(q,d)=>at(q,d,.040+.019*(1-Math.min(1,Math.abs(d)/roadHalf(q))))
  const x=offsets(a),y=offsets(b)
  for(let k=0;k<x.length-1;k++){const col=new T.Color(color[k]).multiplyScalar(.93+.08*Math.sin(mid[0]*.047+mid[1]*.059)**2);for(const p of [r(a,x[k]),r(a,x[k+1]),r(b,y[k+1]),r(a,x[k]),r(b,y[k+1]),r(b,y[k])])emit(p,col)}
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals()
 const m=new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true,map:asphaltTexture(),side:T.DoubleSide}));m.receiveShadow=true;return m
}
// Omit furniture at actual merging source road arms. The rail-priority
// clearance is also enforced for all support columns at ground level.
function edgeClear(p,q,margin=.9){
 const h=elevation(q.s,q.p)
 return !tmSegments.some(s=>s.path!==q.s.path&&gap(p,s)<tmHalf(s,p)+margin&&Math.abs(elevation(s,p)-h)<1.35)&&!nearby(p,2).some(s=>!tmCustom(s)&&gap(p,s)<s.w/2+margin&&h-grade(...p)<1.5)
}
function groundClear(p,pad=1.5){
 return nearby(p,2).every(s=>{const q=tmSpec(s);return q&&tmLift(q,p)>2.5||gap(p,s)>s.w/2+pad})
}
function interpolate(a,b,t){return {s:a.s,p:mix(a.p,b.p,t),n:mix(a.n,b.n,t),station:a.station+(b.station-a.station)*t}}
function paint(m,a,b,oa,ob,width=.055,color=C.white){m.add(quad(at(a,oa-width,.082),at(a,oa+width,.082),at(b,ob+width,.082),at(b,ob-width,.082)),color)}
function barrier(m,A,B,color){
 const L=Math.hypot(B[0]-A[0],B[2]-A[2]);if(L<.01)return
 const section=[[-.22,0],[.22,0],[.22,.18],[.12,.39],[.12,.85],[-.12,.85],[-.12,.39],[-.22,.18]],v=[]
 for(let i=0;i<section.length;i++){const [u,y]=section[i],[w,h]=section[(i+1)%section.length];v.push(-L/2,y,u,L/2,y,u,L/2,h,w,-L/2,y,u,L/2,h,w,-L/2,h,w)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.computeVertexNormals();g.rotateZ(Math.atan2(B[1]-A[1],L)).rotateY(Math.atan2(A[2]-B[2],B[0]-A[0])).translate((A[0]+B[0])/2,(A[1]+B[1])/2,(A[2]+B[2])/2);m.add(g,color)
}
const edgeCache=new WeakMap()
function edgeRecord(a,b,k){
 let r=edgeCache.get(a);if(!r){r=new Map();edgeCache.set(a,r)}
 if(r.has(k))return r.get(k)
 const value=computeEdge(a,b,k);r.set(k,value);return value
}
function computeEdge(a,b,k){
 if(endFade(a)<.14||endFade(b)<.14||isInner(a,k)&&(needsCentral(a)||needsCentral(b)))return null
 const oa=railOffset(a,k),ob=railOffset(b,k),A=shift(a.p,a.n,oa),B=shift(b.p,b.n,ob),p=mix(A,B,.5)
 if(!edgeClear(p,interpolate(a,b,.5),1.2))return null
 return {A:at(a,oa),B:at(b,ob),p,k,bridge:tmBridgeIds.has(a.s.id)}
}
function infrastructure(sections,high){
 const m=modelParts()
 for(let i=1;i<sections.length;i++){
  const a=sections[i-1],b=sections[i],mid=interpolate(a,b,.5),L=b.station-a.station,bridge=tmBridgeIds.has(a.s.id),lift=tmLift(mid.s,mid.p)
  if(L<=.001)continue
  // Direct current OSM tags show two lanes on each carriageway throughout.
  for(const sign of [-1,1])paint(m,a,b,laneEdge(a,sign)-sign*.09,laneEdge(b,sign)-sign*.09,.055)
  for(let d=Math.floor(a.station/10)*10;d<b.station;d+=10){
   const from=Math.max(d,a.station),to=Math.min(d+3.3,b.station)
   if(to<=from)continue
   const u=interpolate(a,b,(from-a.station)/L),v=interpolate(a,b,(to-a.station)/L)
   paint(m,u,v,0,0,.068)
  }
  const edgeA=[surfaceEdge(a,-1),surfaceEdge(a,1)],edgeB=[surfaceEdge(b,-1),surfaceEdge(b,1)]
  // Continuous elevated slab, with beams visible underneath the source
  // bridge (over the ground-level SH96 connector).
  if(bridge){
   m.add(quad(at(a,edgeA[0],-.70),at(a,edgeA[1],-.70),at(b,edgeB[1],-.70),at(b,edgeB[0],-.70)),C.cement)
   for(const j of [0,1]){m.add(quad(at(a,edgeA[j],.01),at(a,edgeA[j],-.70),at(b,edgeB[j],-.70),at(b,edgeB[j],.01)),C.cap);beam(m,at(a,edgeA[j],-.40),at(b,edgeB[j],-.40),.21,.17,C.stain)}
   for(const k of [-.68,0,.68])beam(m,at(a,roadHalf(a)*k,-.92),at(b,roadHalf(b)*k,-.92),.28,.43,C.stain)
  }else if(lift>.10){
   for(const k of [-1,1]){
    const e1=surfaceEdge(a,k),e2=surfaceEdge(b,k),p=shift(a.p,a.n,e1),q=shift(b.p,b.n,e2)
    const h1=elevation(a.s,a.p),h2=elevation(b.s,b.p)
    const sloping=(v,s,e)=>{let out=e;for(let d=Math.abs(e)+.50;d<Math.abs(e)+6.1;d+=.5){const p=shift(s.p,s.n,d*k);if(!groundClear(p,1.0))break;out=d*k}return shift(s.p,s.n,out)}
    const P=sloping(p,a,e1),Q=sloping(q,b,e2),retained=lift>2.2&&(dist(p,P)<2.7||dist(q,Q)<2.7||a.s.path<2)
    // Mapped embankment approaches; gray panel treatment is illustrative.
    const pa=retained?p:P,pb=retained?q:Q
    if(groundClear(mix(pa,pb,.5),.55)){
     const c=new T.Color(retained?C.stone:C.earth).lerp(new T.Color(retained?C.stain:C.grass),.12+.19*Math.sin(mid.p[0]*.12)**2)
     m.add(quad(V(p,h1-.01),V(pa,grade(...pa)-.02),V(pb,grade(...pb)-.02),V(q,h2-.01)),c)
     if(retained){beam(m,V(p,h1-.12),V(q,h2-.12),.14,.14,C.cap);for(let y=.9;y<lift-.3;y+=1.02){const P=V(p,grade(...p)+y),Q=V(q,grade(...q)+y);beam(m,P,Q,.035,.025,C.stain)}}
    }
   }
  }
  // Fill the true space between the independently mapped carriageways
  // once, not with disconnected half-median ribbons. When the source
  // centrelines narrow at the 3-lane overpass, inset the inside pavement
  // edge and use one center parapet instead of overlapping both roads.
  const median=medianRecord(a,b)
  if(median){
   const {A,B,u,v}=median
   m.add(quad(at(a,surfaceEdge(a,-1),-.032),at(u,surfaceEdge(u,1),-.032),at(v,surfaceEdge(v,1),-.032),at(b,surfaceEdge(b,-1),-.032)),median.barrier?C.cement:C.grass)
   if(median.barrier){barrier(m,A,B,(Math.floor(a.station/3.8)%2)?C.cement:C.cap);beam(m,A,B,.055,.075,C.steel,.91)}
  }
  for(const k of [-1,1]){
   const rec=edgeRecord(a,b,k);if(!rec)continue
   const {A,B}=rec
   if(bridge){barrier(m,A,B,(Math.floor(a.station/3.8)%2)?C.cement:C.cap);beam(m,A,B,.055,.075,C.steel,.91)}
   else{
    const len=dist([A[0],A[2]],[B[0],B[2]]),N=Math.max(1,Math.ceil(len/1.35))
    for(let j=0;j<N;j++){const u=mix(A,B,j/N),v=mix(A,B,(j+1)/N);beam(m,u,v,.24,.16,(Math.floor(a.station/1.35+j)%2)?C.black:C.kerb,.08)}
    beam(m,A,B,.13,.28,C.steel,.61)
    beam(m,A,B,.14,.055,C.post,.47)
    if(high||i%2===0)m.box(A[0],A[1]+.35,A[2],.095,.70,.10,C.post)
   }
  }
 }
 const mesh=m.mesh();mesh.castShadow=mesh.receiveShadow=true;return mesh
}
function supports(){
 const m=modelParts(),boxes=[]
 for(const k of [0,1]){
  const sections=paths[k].filter(q=>tmBridgeIds.has(q.s.id))
  // Piers and cross-beams are representative visual construction details,
  // not actual measured spacing. Never place columns on road/rail strips.
  for(let i=0;i<sections.length;i+=5){
   const q=sections[i],cols=[-3.3,0,3.3].map(d=>shift(q.p,q.n,d)).filter(p=>groundClear(p,2.10))
   for(const p of cols){
    const y=grade(...p),H=elevation(q.s,q.p)-y-1.05
    if(H<1)continue
    const r=Math.atan2(q.n[0],q.n[1]);m.add(new T.BoxGeometry(1.32,H,1.12).rotateY(r).translate(p[0],y+H/2,p[1]),C.cement)
    m.add(new T.BoxGeometry(1.54,.40,1.36).rotateY(r).translate(p[0],y+H-.10,p[1]),C.stain)
    boxes.push([p[0],y+H/2,p[1],1.32,H,1.12,r])
   }
   if(cols.length){
    const A=at(q,-4.6,-1.1),B=at(q,4.6,-1.1);beam(m,A,B,1.50,.48,C.cement)
   }
  }
 }
 return {mesh:m.count()?m.mesh():new T.Group(),boxes}
}
function lighting(){
 const m=modelParts()
 // Representative motorway lights follow the elevated embankment.
 // Representative positions only, no standalone power towers.
 for(const k of [0,1]){const deck=paths[k].filter(q=>tmLift(q.s,q.p)>2.7)
 for(let i=3;i<deck.length-2;i+=10){
  const q=deck[i]
  const sign=k===0?1:-1,d=railOffset(q,sign),p=shift(q.p,q.n,d),y=elevation(q.s,q.p)
  if(!edgeClear(p,q,1.5))continue
  m.rod([p[0],y+.83,p[1]],[p[0],y+6.9,p[1]],.065,C.post,.04,8)
  const top=shift(p,q.n,-sign*1.25);m.rod([p[0],y+6.7,p[1]],[top[0],y+6.92,top[1]],.038,C.steel,.034,8);m.box(top[0],y+6.9,top[1],.25,.11,.62,C.stain)
 }}
 return m.count()?m.mesh():new T.Group()
}
function lowerDetails(){
 const m=modelParts()
 // Mark the source two-way SH96 approach; the mapped one-way fork under
 // the deck gets edge markings, not fictitious two-way lane dividers.
 for(const s of nearby([3510,142],4).filter(s=>['160209521','1049891894','1049891895'].includes(s.id))){
  const n=norm(s.a,s.b)
  const y=p=>grade(...p)+.085
  if(s.id==='160209521'){
   for(let j=4;j+3<s.length-3;j+=10){
    const a=mix(s.a,s.b,j/s.length),b=mix(s.a,s.b,(j+2.8)/s.length)
    m.add(quad(V(shift(a,n,-.055),y(a)),V(shift(a,n,.055),y(a)),V(shift(b,n,.055),y(b)),V(shift(b,n,-.055),y(b))),C.white)
   }
  }
  for(const k of [-1,1]){
   if(s.length<6)continue
   const d=k*(s.w/2-.12),a=mix(s.a,s.b,Math.min(.22,1.6/s.length)),b=mix(s.a,s.b,1-Math.min(.22,1.6/s.length))
   m.add(quad(V(shift(a,n,d-.055),y(a)),V(shift(a,n,d+.055),y(a)),V(shift(b,n,d+.055),y(b)),V(shift(b,n,d-.055),y(b))),C.white)
  }
 }
 return m.count()?m.mesh():new T.Group()
}
const bounds=pts=>[Math.min(...pts.map(p=>p[0]))-11,Math.max(...pts.map(p=>p[0]))+11,Math.min(...pts.map(p=>p[1]))-11,Math.max(...pts.map(p=>p[1]))+11]
function scrubTile(items,{high=true}={}){
 const m=modelParts(),pos=[],rgb=[],uv=[],color=new T.Color()
 function emit(p,c){pos.push(...p);color.set(c);rgb.push(color.r,color.g,color.b);uv.push(p[0]/3,p[2]/3)}
 for(const [x,z,r,rz,seed] of items){
  const center=[x,grade(x,z)+.012,z],ring=[]
  for(let i=0;i<9;i++){const a=i*Math.PI*2/9,v=.83+.15*Math.sin(seed+i*3.73);const X=x+r*Math.cos(a)*v,Z=z+rz*Math.sin(a)*v;ring.push([X,grade(X,Z)+.013,Z])}
  const grass=new T.Color(C.earth).lerp(new T.Color(C.grass),.38+.40*Math.sin(seed*.67)**2)
  for(let i=0;i<ring.length;i++)for(const p of [center,ring[i],ring[(i+1)%ring.length]])emit(p,grass)
  // Sparse low scrub: representative only, no collision with driving.
  if(seed%4===0||high&&seed%3===0){
   const b=.38+(seed%7)*.07,Y=grade(x,z)
   m.add(new T.IcosahedronGeometry(1,0).scale(b*1.5,b*.72,b*1.1).translate(x,Y+b*.34,z),new T.Color(C.grass).lerp(new T.Color(0x626b41),.45))
  }
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals()
 const mesh=new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true,map:asphaltTexture(),side:T.DoubleSide}));mesh.receiveShadow=true
 const out=new T.Group();out.add(mesh);if(m.count()){const bushes=m.mesh();bushes.castShadow=bushes.receiveShadow=true;out.add(bushes)}return out
}
// Factory eaves, gabled sheet roofs and large exterior shutters belong to
// the public-facing silhouette. All dimensions are interpretations confined
// to accepted roof outlines; no industry-specific operations are modelled.
export function tmIndustrialStyles(data){return Object.fromEntries((data?.industrial||[]).map(v=>[v.id,{style:2,industrial:true,customStreetFacade:true}]))}
function industryTile(items,high){
 const m=modelParts(),palette={blue:0x527d9e,silver:0xb9c2c1,gray:0x899392,rust:0xa38165}
 for(const {rec:[id,h,[r]],def} of items){
  const center=r.reduce((a,b)=>[a[0]+b[0]/r.length,a[1]+b[1]/r.length],[0,0]),y=grade(...center)+h+.045,col=palette[def.color]||palette.silver
  let roof=r.slice()
  if(def.gable&&r.length===4){
   // Match the original four roof corners, long ridge through short sides.
   if(dist(roof[0],roof[1])>dist(roof[1],roof[2]))roof=[roof[1],roof[2],roof[3],roof[0]]
   const [a,b,c,d]=roof,L=Math.min(dist(a,b),dist(c,d)),ridge=Math.min(2.0,L*.13)
   const A=V(a,y),B=V(b,y),C0=V(c,y),D=V(d,y),u=V(mix(a,b,.5),y+ridge),v=V(mix(d,c,.5),y+ridge)
   m.add(quad(A,u,v,D),col);m.add(quad(u,B,C0,v),new T.Color(col).multiplyScalar(.86))
   for(const [P,Q,R] of [[A,B,u],[D,C0,v]]){
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([...P,...Q,...R],3));g.computeVertexNormals();m.add(g,0x9dacae)
   }
   beam(m,u,v,.13,.09,0xc5c8bd,.06)
   const n=Math.max(2,Math.ceil(dist(a,d)/(high?1.7:3.0)))
   for(let k=1;k<n;k++){const t=k/n,top=mix(u,v,t);beam(m,mix(A,D,t),top,.075,.042,0x9aa7b0,.015);beam(m,top,mix(B,C0,t),.075,.042,0x9aa7b0,.015)}
  }else{
   const pts=r.map(p=>new T.Vector2(...p))
   for(const tri of T.ShapeUtils.triangulateShape(pts,[])){
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(tri.map(k=>V(r[k],y)).flat(),3));g.computeVertexNormals();m.add(g,col)
   }
  }
  for(let i=0;i<r.length;i++){
   const a=r[i],b=r[(i+1)%r.length];if(dist(a,b)<.5)continue
   beam(m,V(a,y),V(b,y),.11,.10,0x69767b)
  }
  // A representative large roller door on the nearest public-facing
  // long edge, purpose and exact placement intentionally not asserted.
  let best=null,d=Infinity
  for(let i=0;i<r.length;i++){
   const a=r[i],b=r[(i+1)%r.length],p=mix(a,b,.5),l=dist(a,b)
   if(l<5)continue
   const near=nearby(p,1).filter(s=>!tmCustom(s));const n=near.length?Math.min(...near.map(s=>gap(p,s))):Infinity
   if(n<d){d=n;best={a,b,p,l}}
  }
  if(best&&d<35){const {a,b,p,l}=best,n=norm(a,b),sign=dot(n,[p[0]-center[0],p[1]-center[1]])>0?1:-1,q=shift(p,n,sign*.055),w=Math.min(4.5,l*.58),H=Math.min(3.35,h*.73),Y=grade(...center)
   const A=V(shift(q,[(b[0]-a[0])/l,(b[1]-a[1])/l],-w/2),Y+H/2),B=V(shift(q,[(b[0]-a[0])/l,(b[1]-a[1])/l],w/2),Y+H/2)
   beam(m,A,B,.08,H,0x657374)
   for(let v=.45;v<H;v+=.34)beam(m,[A[0],Y+v,A[2]],[B[0],Y+v,B[2]],.086,.025,0x9fa6a2)
  }
 }
 const mesh=m.mesh();mesh.castShadow=mesh.receiveShadow=true;return mesh
}
function fieldTile(items){
 const pos=[],rgb=[],uv=[],c=new T.Color()
 for(const [kind,r] of items){
  const pts=r.map(p=>new T.Vector2(...p)),color=kind==='industrial'?0xaf997f:kind==='crop'?0x75824d:0xa58c66
  for(const tri of T.ShapeUtils.triangulateShape(pts,[]))for(const i of tri){
   const p=r[i];pos.push(p[0],grade(...p)+(kind==='industrial'?.002:.011),p[1]);const band=.90+.09*Math.sin(p[0]*.07+p[1]*.036)**2;c.set(color).multiplyScalar(band);rgb.push(c.r,c.g,c.b);uv.push(p[0]/1.7,p[1]/1.7)
  }
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals()
 const mesh=new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true,map:asphaltTexture(),side:T.DoubleSide}));mesh.receiveShadow=true;return mesh
}
export function tmEntries({high=true,layoutData=null}={}){
 const result=[]
 for(let k=0;k<paths.length;k++)for(let i=0;i<paths[k].length-1;i+=32){
  const section=paths[k].slice(i,i+33)
  result.push({key:'tamaka:'+k+':'+i,bounds:bounds(section.map(s=>s.p)),build:()=>{const g=new T.Group();g.add(roadMesh(section),infrastructure(section,high));return g}})
 }
 result.push({key:'tamaka:supports',bounds:[3490,3570,105,180],build:()=>{const r=supports();r.mesh.castShadow=r.mesh.receiveShadow=true;return r.mesh}})
 result.push({key:'tamaka:lighting',bounds:[3260,3780,55,435],build:lighting})
 result.push({key:'tamaka:lower',bounds:[2950,3570,100,240],build:lowerDetails})
 const tiles=new Map()
 for(const q of layoutData?.scrub||[]){const key=Math.floor(q[0]/144)+':'+Math.floor(q[1]/144);if(!tiles.has(key))tiles.set(key,[]);tiles.get(key).push(q)}
 for(const [key,items] of tiles)result.push({key:'tamaka:scrub:'+key,bounds:bounds(items.map(q=>q.slice(0,2))),build:()=>scrubTile(items,{high})})
 const industrial=new Map((layoutData?.industrial||[]).map(v=>[v.id,v])),roofTiles=new Map()
 for(const rec of layoutData?.context||[]){const def=industrial.get(rec[0]);if(!def)continue;const q=rec[2][0][0],key=q.map(v=>Math.floor(v/144)).join(':');if(!roofTiles.has(key))roofTiles.set(key,[]);roofTiles.get(key).push({rec,def})}
 for(const [k,items] of roofTiles)result.push({key:'tamaka:industrial:'+k,bounds:bounds(items.flatMap(v=>v.rec[2][0])),build:()=>industryTile(items,high)})
 if(layoutData?.industrialGround?.length)result.push({key:'tamaka:industrial-ground',bounds:bounds(layoutData.industrialGround),build:()=>fieldTile([['industrial',layoutData.industrialGround]])})
 for(const [i,field] of (layoutData?.fields||[]).entries())result.push({key:'tamaka:field:'+i,bounds:bounds(field[1]),build:()=>fieldTile([field])})
 return result.map(e=>({...e,build:()=>{const o=e.build();o.traverse(m=>{if(m.isMesh)m.userData.tamaka=true});return o}}))
}
let cachedSupportBoxes
export function tmCollisions(p,index){
 if(!tmScope(p))return
 for(const sections of paths)for(let i=1;i<sections.length;i++){
  const a=sections[i-1],b=sections[i];if(dist(p,mix(a.p,b.p,.5))>220)continue
  const median=medianRecord(a,b);if(median?.barrier){const {A,B}=median,q=mix(A,B,.5);index.box(q[0],q[1]+.47,q[2],dist([A[0],A[2]],[B[0],B[2]]),.94,.44,Math.atan2(A[2]-B[2],B[0]-A[0]))}
  for(const k of [-1,1]){
   const rec=edgeRecord(a,b,k);if(!rec)continue
   const {A,B,p:q,bridge}=rec,len=dist([A[0],A[2]],[B[0],B[2]]),h=bridge?.94:.77
   index.box(q[0],(A[1]+B[1]+h)/2,q[1],len,h,.25,Math.atan2(A[2]-B[2],B[0]-A[0]))
  }
 }
 if(dist(p,[3526,145])<280){if(!cachedSupportBoxes){const o=supports();cachedSupportBoxes=o.boxes;o.mesh.geometry?.dispose();o.mesh.material?.dispose()}for(const box of cachedSupportBoxes)index.box(...box)}
}
export function tmTraffic(scene){
 const vehicles=[],car=hatchback(),bike=motorcycle()
 for(let k=0;k<2;k++)for(let j=0;j<6;j++){
  const model=(j%3===1?bike:car).clone();model.visible=false;scene.add(model);vehicles.push({k,j,model,offset:tmPaths[k].length*(j+.15*k)/6,speed:j%3===1?10:14})
 }
 function point(k,station,lane){
  const p=paths[k],L=tmPaths[k].length,s=k===0?station:L-station
  let i=1;while(i<p.length-1&&p[i].station<s)i++
  const a=p[i-1],b=p[i],q=interpolate(a,b,clamp((s-a.station)/(b.station-a.station)))
  return at(q,lane,.07)
 }
 let time=0
 return (p,dt)=>{
  time+=Math.min(dt,.1)
  for(const v of vehicles){const L=tmPaths[v.k].length,s=(v.offset+time*v.speed)%L,lane=v.j%2?1.6:-1.6,q=point(v.k,s,lane);v.model.visible=s>20&&s<L-20&&dist(p,[q[0],q[2]])<195;if(!v.model.visible)continue
   const a=point(v.k,Math.max(0,s-2),lane),b=point(v.k,Math.min(L,s+2),lane);v.model.position.set(...q);v.model.rotation.set(-Math.atan2(b[1]-a[1],4),Math.atan2(b[0]-a[0],b[2]-a[2]),0,'YXZ')
  }
 }
}
