import * as T from 'three'
import {grade} from './antaragange.js'
import {dist,gap,mix,nearby} from './roads.js'
import {nh75Main,nh75Paths,nh75Lift,nh75Segments,nh75Viaduct,nh75FuelRoof} from './nh75-plan.js'
import {modelParts} from './model-parts.js'
import {hatchback} from './traffic.js'
const C={road:0x54595b,wear:0x666968,shoulder:0x626666,white:0xd9d8c8,black:0x393c3b,kerb:0xcdc9b8,steel:0x979b98,steelDark:0x687170,earth:0xaa9070,grass:0x8f965b,concrete:0xbcb1a1,stain:0x8d8677}
const norm=(a,b)=>{const d=dist(a,b);return [(b[1]-a[1])/d,(a[0]-b[0])/d]}
const shifted=(p,n,d)=>[p[0]+n[0]*d,p[1]+n[1]*d]
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]
const elev=p=>grade(...p)+nh75Lift(p[0])
const widthAt=p=>Math.max(0,Math.min(1,(p[0]+2055)/50,(-1076-p[0])/50))
const outward=(side,p,n,d)=>shifted(p,n,d*side)
function samplePath(path,spacing=3){
 const sections=[];let station=0
 for(let i=1;i<path.length;i++){
  const a=path[i-1],b=path[i],L=dist(a,b),n=norm(a,b),N=Math.ceil(L/spacing)
  const joint=(other)=>{const sum=[n[0]+other[0],n[1]+other[1]],d=dot(sum,n);return d>.25?[sum[0]/d,sum[1]/d]:n}
  const start=i>1?joint(norm(path[i-2],a)):n,end=i<path.length-1?joint(norm(b,path[i+1])):n
  for(let j=0;j<N;j++){
   if(j===0&&i>1){/* shared source vertex already represented by previous endpoint */}
   sections.push({p:mix(a,b,j/N),n:j===0?start:n,s:station+L*j/N,bridge:nh75Segments.some(q=>nh75Viaduct(q)&&dist(q.a,a)<.05&&dist(q.b,b)<.05||nh75Viaduct(q)&&dist(q.b,a)<.05&&dist(q.a,b)<.05)})
  }
  station+=L
  if(i===path.length-1)sections.push({p:b,n:end,s:station,bridge:false})
 }
 return sections
}
const samples=nh75Paths.map(p=>samplePath(p))
const medianWidth=(p,side)=>{
 const other=nh75Paths[side===1?1:0]
 let d=Infinity
 for(let i=1;i<other.length;i++){const a=other[i-1],b=other[i];d=Math.min(d,gap(p,{a,b,length:dist(a,b)}))}
 return Math.max(0,Math.min(3.5,(d-7.8)/2))
}
const stripGeo=(A,B,C,D)=>{const g=new T.BufferGeometry();const v=[A,B,C,A,C,D].flat();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.computeVertexNormals();return g}
const V=(p,h)=>[p[0],h,p[1]]
const at=(sec,side,d,h=0)=>{const p=outward(side,sec.p,sec.n,d);return V(p,elev(sec.p)+h)}
let sharedTexture
function roadMesh(sections,side){
 const pos=[],rgb=[],uv=[]
 const c=new T.Color()
 const emit=(p,col)=>{pos.push(...p);c.set(col);rgb.push(c.r,c.g,c.b);uv.push(p[0]/2.4,p[2]/2.4)}
 function quad(A,B,C,D,color){for(const p of [A,B,C,A,C,D])emit(p,color)}
 for(let i=1;i<sections.length;i++){
  const a=sections[i-1],b=sections[i],mid=mix(a.p,b.p,.5),f=widthAt(mid)
  // Two source-reported 3.5m lanes; wider outer shoulder from photos,
  // descriptive dimensions only. Fade shoulder toward non-study pavement.
  const offsets=[-3.5-.40*f,-3.5,-1.75,0,1.75,3.5,3.5+1.30*f]
  const palette=[C.shoulder,C.road,C.wear,C.road,C.road,C.shoulder]
  const r=(s,d)=>at(s,side,d,.04+.025*(1-Math.min(1,Math.abs(d)/3.5))-.018*Math.max(0,Math.abs(d)-3.5))
  for(let k=0;k<offsets.length-1;k++)quad(r(a,offsets[k]),r(a,offsets[k+1]),r(b,offsets[k+1]),r(b,offsets[k]),new T.Color(palette[k]).multiplyScalar(.94+.07*Math.sin(mid[0]*.067+mid[1]*.1)**2))
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals()
 if(!sharedTexture){const size=128,data=new Uint8Array(size*size*4);let seed=178291
 for(let i=0;i<data.length;i+=4){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const f=188+((seed>>>24)%66);data[i]=data[i+1]=data[i+2]=f;data[i+3]=255}
 const tex=new T.DataTexture(data,size,size,T.RGBAFormat);tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.generateMipmaps=true;tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter;tex.needsUpdate=true
 sharedTexture=tex;sharedTexture.userData.sharedSceneTexture=true}
 const mesh=new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true,map:sharedTexture,side:T.DoubleSide}));mesh.receiveShadow=true;return mesh
}
function beam(m,a,b,w,h,c,dy=0){
 const l=Math.hypot(b[0]-a[0],b[2]-a[2]),mid=a.map((v,i)=>(v+b[i])/2)
 if(l<.01)return
 const q=new T.BoxGeometry(l,h,w).rotateZ(Math.atan2(b[1]-a[1],l)).rotateY(Math.atan2(a[2]-b[2],b[0]-a[0])).translate(mid[0],mid[1]+dy,mid[2]);m.add(q,c)
}
const lowerClear=(p,pad=1)=>nearby(p,2).every(q=>nh75Main(q)||gap(p,q)>q.w/2+pad)
const edgeConfig=(s,inner)=>{
 const f=widthAt(s.p);return inner?-3.5-.40*f:3.5+1.30*f
}
function safeBase(s,side,outer){
 // Leave the source service road and other local connectors unobstructed.
 let d=outer+.12
 for(let i=outer+.5;i<outer+6.2;i+=.5){
  const p=outward(side,s.p,s.n,i)
  if(!lowerClear(p,1.2))break;d=i
 }
 return d
}
function barrier(m,A,B,c){
 const L=Math.hypot(B[0]-A[0],B[2]-A[2]);if(L<.015)return
 const section=[[-.23,0],[.23,0],[.23,.18],[.12,.43],[.12,.82],[-.12,.82],[-.12,.43],[-.23,.18]],verts=[]
 for(let i=0;i<section.length;i++){const [u,v]=section[i],[w,h]=section[(i+1)%section.length];verts.push(-L/2,v,u,L/2,v,u,L/2,h,w,-L/2,v,u,L/2,h,w,-L/2,h,w)}
 const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(verts,3));g.computeVertexNormals();g.rotateZ(Math.atan2(B[1]-A[1],L)).rotateY(Math.atan2(A[2]-B[2],B[0]-A[0])).translate((A[0]+B[0])/2,(A[1]+B[1])/2,(A[2]+B[2])/2);m.add(g,c)
}
function kerb(m,A,B,c){const n=norm([A[0],A[2]],[B[0],B[2]]);const P=(v,o,y)=>[v[0]+n[0]*o,v[1]+y,v[2]+n[1]*o];const al=P(A,-.13,.16),ar=P(A,.13,.16),bl=P(B,-.13,.16),br=P(B,.13,.16);m.add(stripGeo(al,ar,br,bl),c);m.add(stripGeo(P(A,-.13,0),al,bl,P(B,-.13,0)),c);m.add(stripGeo(P(A,.13,0),ar,br,P(B,.13,0)),c)}
function stripeSegments(a,b,A,B,fn){const L=b.s-a.s;for(let d=Math.floor(a.s/1.12)*1.12;d<b.s;d+=1.12){const from=Math.max(a.s,d),to=Math.min(b.s,d+1.12);if(to-from<.001)continue;fn(mix(A,B,(from-a.s)/L),mix(A,B,(to-a.s)/L),Math.round(d/1.12)%2?C.black:C.kerb)}}
function infrastructure(sections,side,high){
 const m=modelParts()
 function paint(a,b,o,w,c){
  m.add(stripGeo(at(a,side,o-w,.073),at(a,side,o+w,.073),at(b,side,o+w,.073),at(b,side,o-w,.073)),c)
 }
 for(let i=1;i<sections.length;i++){
  const a=sections[i-1],b=sections[i],mid=mix(a.p,b.p,.5),f=widthAt(mid),bridge=a.bridge
  const h0=elev(a.p),h1=elev(b.p),h=(h0+h1)/2
  // White edge markings and lane dashes on each carriageway, with a
  // consistent source-chainage phase rather than restarted per OSM segment.
  if(f>.08){
   for(const o of [-3.45,3.45])paint(a,b,o,.055,C.white)
   const L=b.s-a.s
   for(let d=Math.floor(a.s/9)*9;d<b.s;d+=9){
    const start=Math.max(a.s,d),end=Math.min(b.s,d+3.0)
    if(end<=start)continue
    const frac=t=>(t-a.s)/L,section=t=>({p:mix(a.p,b.p,frac(t)),n:mix(a.n,b.n,frac(t)),s:t})
    paint(section(start),section(end),0,.067,C.white)
   }
  }
  if(f<.05)continue
  const ai=edgeConfig(a,true),bi=edgeConfig(b,true),ao=edgeConfig(a,false),bo=edgeConfig(b,false)
  // Raised concrete deck with weathered fascia and longitudinal beams.
  if(bridge){
   for(const [lo,hi] of [[ai,ao]]){
    m.add(stripGeo(at(a,side,lo,-.58),at(a,side,hi,-.58),at(b,side,hi,-.58),at(b,side,lo,-.58)),C.concrete)
    for(const [u,v] of [[ai,bi],[ao,bo]]){
     m.add(stripGeo(at(a,side,u,.015),at(a,side,u,-.58),at(b,side,v,-.58),at(b,side,v,.015)),C.concrete)
     beam(m,at(a,side,u,-.26),at(b,side,v,-.26),.20,.11,C.stain)
    }
    for(const o of [-2.5,0,2.5])beam(m,at(a,side,o,-.76),at(b,side,o,-.76),.27,.38,C.stain)
   }
  }else{
   // Inner planted median follows BOTH source carriageway separation.
   const ma=ai-medianWidth(a.p,side),mb=bi-medianWidth(b.p,side)
   m.add(stripGeo(at(a,side,ai,-.045),at(a,side,ma,-.06),at(b,side,mb,-.06),at(b,side,bi,-.045)),new T.Color(C.grass).multiplyScalar(.87+.12*Math.sin(mid[0]*.08)**2))
   // Outer grass/soil embankment slope instead of floating road ribbons.
   const da=safeBase(a,side,ao),db=safeBase(b,side,bo),p=outward(side,a.p,a.n,da),q=outward(side,b.p,b.n,db)
   const retained=h>3.8&&Math.min(da-ao,db-bo)<2.5
   const A=at(a,side,ao,.003),B=at(b,side,bo,.003),P=V(p,grade(...p)-.025),Q=V(q,grade(...q)-.025)
   m.add(stripGeo(A,P,Q,B),retained?C.concrete:new T.Color(C.earth).lerp(new T.Color(C.grass),.20+.22*Math.sin(mid[0]*.071)**2))
   // Original low-cost green/brown patches on slope, not extra props.
   if(!retained&&h>.25&&i%2===0){const blend=(u,v,t)=>mix(u,v,t).map((x,j)=>j===1?x+.012:x);const t=.15+.32*Math.sin(mid[0]*.19)**2,k=Math.min(.94,t+.23+.25*Math.sin(mid[1]*.11)**2);m.add(stripGeo(blend(A,P,t),blend(A,P,k),blend(B,Q,Math.min(.98,k+.07)),blend(B,Q,t+.09)),new T.Color(C.grass).lerp(new T.Color(C.earth),.25+.25*Math.sin(mid[0]*.16)**2))}

  }
  // Black/white low curb + galvanized crash rail along ordinary sections;
  // bridge changes to a wider weathered concrete barrier, visibly observed.
  for(const sideEdge of ['inner','outer']){
   const inner=sideEdge==='inner',sgn=inner?-1:1,oa=(inner?ai:ao)+sgn*.12,ob=(inner?bi:bo)+sgn*.12
   const A=at(a,side,oa),B=at(b,side,ob)
   if(bridge){
    stripeSegments(a,b,A,B,(u,v,c)=>barrier(m,u,v,c))
    beam(m,A,B,.19,.09,C.stain,.84);beam(m,A,B,.055,.06,C.steel,.99);if(high||i%2===0)m.box(A[0],A[1]+.93,A[2],.045,.19,.045,C.steelDark)
   }else{
    // Kerb alternation every ~3 m. Guardrails have continuous silver beams
    // and repeated posts, so the slab is no longer a strip painted on soil.
    stripeSegments(a,b,A,B,(u,v,c)=>kerb(m,u,v,c))
    const railOffset=inner?-.22:.21
    beam(m,at(a,side,oa+railOffset),at(b,side,ob+railOffset),.12,.32,C.steel,.61)
    beam(m,at(a,side,oa+railOffset),at(b,side,ob+railOffset),.14,.055,C.steelDark,.52)
    if(high||i%2===0){
     const q=outward(side,a.p,a.n,oa+railOffset),y=elev(a.p)
     m.box(q[0],y+.36,q[1],.095,.72,.10,C.steelDark)
    }
   }
  }
 }
 const mesh=m.mesh();mesh.castShadow=mesh.receiveShadow=true;return mesh
}
function supports(){
 const m=modelParts(),colliders=[]
 for(const s of nh75Segments.filter(nh75Viaduct)){
  const n=norm(s.a,s.b),yaw=Math.atan2(s.a[1]-s.b[1],s.b[0]-s.a[0])
  // Pier arrangement represents observed paired concrete deck supports.
  // Exact pier positions and clear height are not measured; avoid each
  // lower mapped travel lane with generous clearance.
  for(const t of [.06,.25,.72,.94]){
   const p=mix(s.a,s.b,t),H=elev(p)-grade(...p)
   const cols=[-2.15,2.15].map(o=>shifted(p,n,o))
   if(!cols.every(q=>lowerClear(q,1.9)))continue
   for(const q of cols){
    const y=grade(...q),h=Math.max(.5,H-1.0)
    m.add(new T.BoxGeometry(1.1,h,1.1).rotateY(yaw).translate(q[0],y+h/2,q[1]),C.concrete)
    m.add(new T.BoxGeometry(1.45,.55,1.4).rotateY(yaw).translate(q[0],y+h-.14,q[1]),C.stain)
    colliders.push([q[0],y+h/2,q[1],1.1,h,1.1,yaw])
   }
   const left=V(shifted(p,n,-3.85),elev(p)-.84),right=V(shifted(p,n,4.4),elev(p)-.84)
   beam(m,left,right,1.4,.53,C.concrete)
  }
 }
 return {mesh:m.mesh(),colliders}
}
function fuelCanopy(){
 const [id,H,[r]]=nh75FuelRoof,m=modelParts(),p=r.reduce((a,b)=>[a[0]+b[0]/r.length,a[1]+b[1]/r.length],[0,0])
 const [a,b,c]=r,d=dist(b,c),w=dist(a,b),yaw=Math.atan2(b[1]-c[1],c[0]-b[0]),y=grade(...p),h=4.8
 const q=(u,v)=>[p[0]+Math.cos(yaw)*u+Math.sin(yaw)*v,p[1]-Math.sin(yaw)*u+Math.cos(yaw)*v]
 const B=(u,v,w,h0,d,col,base)=>{const [x,z]=q(u,v);m.add(new T.BoxGeometry(w,h0,d).rotateY(yaw).translate(x,y+base,z),col)}
 // Open public-facing canopy with orange and blue fascia, identified by
 // Street View and public listing. Interior pump layout is not modeled.
 B(0,0,d,.23,w,0xd5d1c2,h)
 for(const s of [-1,1]){
  B(0,s*(w/2-.10),d,.36,.20,0xd96b27,h+.17)
  B(0,s*(w/2-.10),d,.085,.22,0x2e517d,h-.09)
  B(s*(d/2-.10),0,.20,.36,w,0xd96b27,h+.17)
  B(s*(d/2-.10),0,.22,.085,w,0x2e517d,h-.09)
 }
 for(const u of [-d*.32,0,d*.32])for(const v of [-w*.30,w*.30])B(u,v,.45,h-.10,.45,0xd4cfc1,(h-.10)/2)
 const mesh=m.mesh();mesh.castShadow=mesh.receiveShadow=true;return mesh
}
const bounds=pts=>[Math.min(...pts.map(p=>p[0]))-9,Math.max(...pts.map(p=>p[0]))+9,Math.min(...pts.map(p=>p[1]))-9,Math.max(...pts.map(p=>p[1]))+9]
export function nh75Entries({high=true}={}){
 const entries=[]
 for(let k=0;k<2;k++){
  const parts=samples[k],side=k===0?1:-1
  for(let start=0;start<parts.length-1;start+=40){
   const p=parts.slice(start,start+41);entries.push({key:'nh75:'+k+':'+start,bounds:bounds(p.map(q=>q.p)),build:()=>{
    const g=new T.Group();g.add(roadMesh(p,side),infrastructure(p,side,high));return g
   }})
  }
 }
 entries.push({key:'nh75:fuel-canopy',bounds:[-1710,-1673,790,834],build:fuelCanopy})
 entries.push({key:'nh75:viaduct-supports',bounds:[-1475,-1378,667,748],build:()=>{const {mesh}=supports();mesh.castShadow=mesh.receiveShadow=true;return mesh}})
 return entries
}
export function nh75Collisions(p,c){
 if(p[0]<-2350||p[0]>-800||p[1]<450||p[1]>1250)return
 for(let k=0;k<2;k++){
  const sections=samples[k],side=k===0?1:-1
  for(let i=1;i<sections.length;i++){
   const a=sections[i-1],b=sections[i],mid=mix(a.p,b.p,.5);if(dist(p,mid)>200||widthAt(mid)<.05)continue
   for(const inner of [true,false]){
    const sign=inner?-1:1,oa=edgeConfig(a,inner)+sign*.12+(a.bridge?0:sign*.20),ob=edgeConfig(b,inner)+sign*.12+(a.bridge?0:sign*.20)
    const A=outward(side,a.p,a.n,oa),B=outward(side,b.p,b.n,ob),q=mix(A,B,.5),h=a.bridge?1.0:.79
    c.box(q[0],(elev(a.p)+elev(b.p))/2+h/2,q[1],dist(A,B),h,.23,Math.atan2(A[1]-B[1],B[0]-A[0]))
   }
  }
 }
 if(dist(p,[-1692,812])<200){const [,H,[r]]=nh75FuelRoof,center=r.reduce((a,b)=>[a[0]+b[0]/r.length,a[1]+b[1]/r.length],[0,0]),d=dist(r[1],r[2]),w=dist(r[0],r[1]),yaw=Math.atan2(r[1][1]-r[2][1],r[2][0]-r[1][0]);for(const u of [-d*.32,0,d*.32])for(const v of [-w*.30,w*.30]){const x=center[0]+Math.cos(yaw)*u+Math.sin(yaw)*v,z=center[1]-Math.sin(yaw)*u+Math.cos(yaw)*v;c.box(x,grade(x,z)+2.35,z,.45,4.7,.45,yaw)}}
 if(dist(p,[-1426,708])<245){const s=supports();for(const row of s.colliders)c.box(...row);s.mesh.geometry.dispose();s.mesh.material.dispose()}
}
function lorry(){
 const m=modelParts(),{box,rod}=m,body=0xb44e31,glass=0x3e575c
 box(0,.63,0,2.3,.28,9.0,0x454946);box(0,1.66,3,2.35,2.05,2.2,body,.14)
 box(0,2.11,4.10,2.05,.72,.07,glass);box(0,2.73,3,2.36,.18,2.23,0xe5dac1)
 for(const s of [-1,1]){
  box(s*1.18,2.03,3.05,.05,.70,1.25,glass);box(s*1.37,1.92,3.9,.15,.27,.12,C.steelDark)
  for(const z of [-3.1,-1.9,2.8]){
   rod([s*1.16-.13,.5,z],[s*1.16+.13,.5,z],.49,0x282c2d,.49,10)
   rod([s*1.16-.14,.5,z],[s*1.16+.14,.5,z],.25,C.steel,.25,9)
  }
  box(s*.78,.92,4.13,.41,.22,.04,0xe8dfba);box(s*.87,.86,-4.56,.25,.19,.06,0xb52c20)
 }
 box(0,1.88,-1.18,2.45,2.29,6.48,0x4d6d83)
 for(const s of [-1,1])for(let j=-3.9;j<1.6;j+=.40)box(s*1.237,1.9,j,.045,2.2,.055,0x415e73)
 box(0,.79,4.15,2.46,.20,.20,C.steelDark);box(0,.77,-4.49,2.47,.2,.14,C.steelDark)
 box(0,1.42,-4.44,.05,1.28,.08,C.steel);return m.mesh()
}
export function nh75Traffic(scene){
 const routes=nh75Paths.map((p,i)=>i?p.slice().reverse():p)
 const paths=routes.map(points=>{const lengths=[0];for(let i=1;i<points.length;i++)lengths.push(lengths.at(-1)+dist(points[i-1],points[i]));return {points,lengths,L:lengths.at(-1)}})
 const car=hatchback(),truck=lorry(),vehicles=[]
 for(let side=0;side<2;side++)for(let i=0;i<5;i++){
  const model=(i%3===1?truck:car).clone();model.visible=false;scene.add(model)
  vehicles.push({model,side,offset:((i*.21+.15*side)%1)*paths[side].L,speed:i%3===1?12:17,lane:i%3===1?1.75:-1.75})
 }
 const point=(path,s,lane)=>{
  s=Math.max(0,Math.min(path.L,s));let i=1;while(i<path.lengths.length-1&&path.lengths[i]<s)i++
  const a=path.points[i-1],b=path.points[i],p=mix(a,b,(s-path.lengths[i-1])/dist(a,b)),n=norm(a,b),q=shifted(p,n,lane);return [q[0],elev(p)+.09,q[1]]
 }
 let time=0
 return (p,dt)=>{
  // Ambient traffic follows correct mapped direction in its own carriageway;
  // hide it away from the player and before loop endpoints.
  time+=Math.min(dt,.1)
  for(const v of vehicles){const path=paths[v.side],s=(v.offset+time*v.speed)%path.L,q=point(path,s,v.lane);v.model.visible=s>20&&s<path.L-20&&dist(p,[q[0],q[2]])<190;if(!v.model.visible)continue
   const a=point(path,s-2,v.lane),b=point(path,s+2,v.lane);v.model.position.set(...q);v.model.rotation.set(-Math.atan2(b[1]-a[1],4),Math.atan2(b[0]-a[0],b[2]-a[2]),0,'YXZ')}
 }
}
