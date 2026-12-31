import * as T from 'three'
import {modelParts} from './model-parts.js'
import {grade} from './antaragange.js'
import {nearby,gap,dist} from './roads.js'
import {motorcycle} from './traffic.js'

// Exterior overlays on independently sourced building edges along OSM
// 72102109 only. Jan 2023 route imagery informs typology (not surveyed tenant
// placement, inventories, colours or exact signs). No reference photo is used
// as game texture. No new building footprint is fabricated here.
const palettes=[
 [0xd0b482,0x9b8051,0x725a43,0xc1a37b],  // weathered ochre storefront
 [0xc7c2ab,0xafaaa0,0x815744,0xb69d7e], // faded cream old timber block
 [0xb5c3c1,0x547a83,0x754d42,0xd2c1aa], // pale blue workshop
 [0x86aaa1,0x4a827b,0x794e3e,0x8e9580], // teal street retail
 [0xd3c2a3,0xa7604b,0x773b32,0xba9a6f], // cream and maroon/red
 [0xcbc4ac,0x7f7968,0x644a38,0xaca49a]
]
const signs=[0x2e6d7a,0x465581,0x8c4233,0xd3b76e,0x586c4d,0xb6b29a]
const wood=[0x84603e,0xa27a50,0xc2a175,0x71533a]
const shopDark=0x35342e,shade=0x635745,metal=0x696a64,cream=0xe5d9bd
const letters=0xe9dec3
const colors=[0x9a4536,0x486d77,0xac944f,0x7e8a69,0xb5b5a0,0x824c70]
const GLYPHS={
 A:[14,17,17,31,17,17,17],B:[30,17,17,30,17,17,30],C:[15,16,16,16,16,16,15],D:[30,17,17,17,17,17,30],E:[31,16,16,30,16,16,31],F:[31,16,16,30,16,16,16],G:[15,16,16,23,17,17,15],H:[17,17,17,31,17,17,17],I:[31,4,4,4,4,4,31],J:[7,2,2,2,18,18,12],K:[17,18,20,24,20,18,17],L:[16,16,16,16,16,16,31],M:[17,27,21,21,17,17,17],N:[17,25,21,19,17,17,17],O:[14,17,17,17,17,17,14],P:[30,17,17,30,16,16,16],Q:[14,17,17,17,21,18,13],R:[30,17,17,30,20,18,17],S:[15,16,16,14,1,1,30],T:[31,4,4,4,4,4,4],U:[17,17,17,17,17,17,14],V:[17,17,17,17,17,10,4],W:[17,17,17,21,21,27,17],X:[17,17,10,4,10,17,17],Y:[17,17,10,4,4,4,4],Z:[31,1,2,4,8,16,31]
}
function rng(seed){return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)}
function hash(s){let n=17;for(const a of s)n=(Math.imul(n,33)+a.charCodeAt(0))>>>0;return n}
function roadClear(p,pad=.30){return nearby(p,2).every(s=>gap(p,s)>s.w/2+pad)}
function localPoint(f,u,v){const c=Math.cos(f.yaw),s=Math.sin(f.yaw);return [f.p[0]+c*u+s*v,f.p[1]-s*u+c*v]}

// Public smoke-test helper: test anchor, both end corners and intermediate
// strips. Tight, source-constrained façades are explicitly painted only.
export function bilalRouteClearance(layout){
 let tested=0,min=Infinity,violations=[]
 for(const f of layout.fronts){
  const n=Math.ceil(f.width/.75),depth=f.paintOnly?.014:f.depth
  for(let i=0;i<=n;i++)for(const v of [.012,depth*.5,depth]){
   const p=localPoint(f,-f.width/2+i*f.width/n,v)
   for(const seg of nearby(p,2)){
    const d=gap(p,seg)-seg.w/2;tested++;min=Math.min(min,d)
    if(d<(f.paintOnly?.03:.15))violations.push({id:f.building,p,d})
   }
  }
 }
 for(const q of layout.posts||[]){const p=q.p;for(const s of nearby(p,2)){const d=gap(p,s)-s.w/2;min=Math.min(min,d);tested++;if(d<.5)violations.push({id:'pole',p,d})}}
 return {tested,min,violations}
}

function makeFacade(m,f,bikes){
 const [wall,trim,accent,shutter]=palettes[f.style%palettes.length],rand=rng(hash(f.building)),
  base=grade(...f.center),z0=f.paintOnly?.009:.045,W=f.width,h=Math.max(f.height,2.7),n=f.bays.length,step=W/n
 const M=new T.Matrix4().makeRotationY(f.yaw);M.setPosition(f.p[0],base,f.p[1])
 const max=f.paintOnly?.022:Math.min(f.depth,.58),deep=f.depth>.50&&!f.paintOnly
 const d=min=>Math.min(min,max-.005)
 function add(g,col){m.add(g.applyMatrix4(M),col)}
 function panel(x,y,z,w,hh,col){
  if(w<.008||hh<.008)return
  add(new T.PlaneGeometry(w,hh).translate(x,y,z),col)
 }
 function box(x,y,z,w,hh,dep,col,pitch=0){
  if(w<.005||hh<.005||dep<.005)return
  const q=new T.BoxGeometry(w,hh,dep)
  if(pitch)q.rotateX(pitch)
  q.translate(x,y,z);add(q,col)
 }
 function cyl(x,y,z,r1,r2,hh,col,seg=8){
  add(new T.CylinderGeometry(r1,r2,hh,seg).translate(x,y,z),col)
 }
 function signText(str,x,y,z,w,hh,col=letters){
  const t=str.toUpperCase(),size=Math.min(w/(t.length*6),hh/7)
  for(let k=0;k<t.length;k++){
   const rows=GLYPHS[t[k]];if(!rows)continue
   // horizontal runs reduce geometry used by signage; no text texture.
   for(let j=0;j<7;j++){
    let a=0
    while(a<5){
     if(!(rows[j]&(1<<(4-a)))){a++;continue}
     let b=a+1
     while(b<5&&(rows[j]&(1<<(4-b))))b++
     panel(x+(k*6+(a+b)/2-t.length*3)*size,y+(3-j)*size,z,(b-a)*size*.965,size*.95,col);a=b
    }
   }
  }
 }
 function sign(x,y,z,ww,hh,label,bg=signs[f.style%6]){
  panel(x,y,z,ww,hh,bg)
  for(const q of [-1,1]){
   panel(x,y+q*(hh/2-.022),z+.002,ww-.035,.018,cream)
   panel(x+q*(ww/2-.022),y,z+.002,.018,hh-.035,cream)
  }
  signText(label,x,y,z+.004,ww-.14,hh*.68,bg===0xd3b76e||bg===0xb6b29a?shopDark:letters)
 }
 function beam(x,y,w,hh,dep,col,z=d(.14)){
  if(f.paintOnly)panel(x,y,.016,w,hh,col)
  else box(x,y,z,w,hh,Math.min(dep,max),col)
 }
 function shutterPanel(x,y,w,hh,col){
  panel(x,y,z0+.015,w,hh,col)
  const lines=Math.min(22,Math.round(hh/.118))
  for(let i=0;i<lines;i++)panel(x,y-hh/2+(i+.5)*hh/lines,z0+.020,w-.04,.018,shade)
  panel(x,y-hh/2+.10,z0+.024,w,.07,0x827560)
  if(deep)box(x,y-hh*.32,d(.17),.13,.045,.075,shopDark)
 }
 // Grade-conforming walls and apron: every edge is tied to real source
 // geometry; underlying building shell remains independently streamed.
 const low=Math.min(...[-W/2,0,W/2].map(u=>grade(...localPoint(f,u,.015))-base))-.05
 const ground=Math.max(.06,grade(...f.p)-base+.08)
 const floor=Math.max(2.2,Math.min(3.05,h-(h>5.05?2.0:.28)))
 const plinth=ground+.12
 panel(0,(h+low)/2,z0,W,h-low,wall)
 beam(0,h-.14,W,.23,.16,trim,d(.11))
 beam(0,ground+.10,W,.16,.18,0x9f937e,d(.12))
 // Subtle patching and damp marks rather than identical freshly painted walls.
 for(let k=0;k<Math.min(20,Math.ceil(W*1.5));k++){
  const u=(rand()-.5)*W*.94,y=ground+.14+rand()*Math.min(.85,h*.20)
  panel(u,y,z0+.004,.06+rand()*.19,.04+rand()*.18,k%3===0?0xb2a38b:0xa0937d)
 }
 for(let j=0;j<=n;j++){
  const u=-W/2+j*step
  beam(u,ground+floor*.48,.14,Math.max(1.96,floor-.20),.16,trim,d(.105))
 }
 for(let i=0;i<n;i++){
  const b=f.bays[i],mode=b.mode,x=-W/2+(i+.5)*step,ww=step-.25,
   sh=floor-.67,sy=plinth+sh/2,z=z0+.012,
   tag=mode==='medical'?0x2e7f78:mode==='wood'||mode==='workshop'?0xd6ccab:mode==='hardware'?0xcab875:signs[(i+f.style)%signs.length]
  // Dark recessed opening behind projecting side reveals and a slim lintel.
  panel(x,sy,z,ww,sh,shopDark)
  beam(x,plinth+sh+.08,ww+.075,.15,.20,accent,d(.19))
  if(mode==='closed'){
   shutterPanel(x,sy,ww-.09,sh-.08,shutter)
  }else if(mode==='medical'||mode==='electronics'){
   panel(x,sy,z+.004,ww-.10,sh-.08,0x49605c)
   for(let k=0;k<3;k++)panel(x+(k-1)*(ww-.15)/3,sy,z+.010,.038,sh-.07,cream)
   for(let k=0;k<3;k++)panel(x,plinth+(k+1)*sh*.24,z+.012,ww-.16,.04,metal)
   // Rectangular glass-case merchandise, cabinet and counter reveal.
   for(let j=0;j<6;j++)for(let k=0;k<3;k++){
    const q=x+(j-2.5)*ww*.135,r=plinth+.34+k*.52
    panel(q,r,z+.013,ww*.096,.13+(j%2)*.06,colors[(j+k+i)%6])
   }
   beam(x+ww*.15,plinth+.47,ww*.48,.78,.21,0x83938a,d(.19))
   if(deep)box(x+ww*.15,plinth+.88,d(.27),ww*.50,.055,.27,cream)
  }else if(mode==='wood'||mode==='workshop'){
   // Characteristic Bamboo Bazar street: full-height timber panels, door
   // frames with empty centres, boards and planks propped against shutters.
   panel(x-ww*.25,sy,z+.005,ww*.38,sh-.08,0x5e4b36)
   for(let k=0;k<5;k++){
    const u=x-ww*.42+k*ww*.085,hh=sh*(.63+.055*(k%3))
    if(deep)box(u,plinth+hh/2,d(.25+k*.025),ww*.07,hh,.075,wood[k%4],-.10)
    else panel(u,plinth+hh/2,z+.014,ww*.07,hh,wood[k%4])
   }
   if(deep){
    const u=x+ww*.22,fh=Math.min(sh*.88,2.02),fw=Math.min(.84,ww*.54),v=d(.36)
    for(const j of [-1,1])box(u+j*fw*.50,plinth+fh/2,v,.074,fh,.085,wood[1],-.065)
    for(const jj of [.12,fh])box(u,plinth+jj,v,fw+.07,.071,.085,wood[2])
    if(f.depth>1.1)for(let k=0;k<3;k++)box(x-ww*.04,plinth+.13+k*.09,d(.50),ww*.61,.07,.29,wood[(i+k)%4])
   }else{
    const u=x+ww*.24,fw=ww*.40,fh=sh*.90
    for(const j of [-1,1])panel(u+j*fw/2,plinth+fh/2,z+.017,.065,fh,wood[2])
    for(const y of [.08,fh])panel(u,plinth+y,z+.017,fw,.064,wood[1])
   }
  }else if(mode==='textile'){
   for(let k=0;k<6;k++){
    const u=x+(k-2.5)*ww*.138,hh=sh*(.45+rand()*.22)
    if(deep)box(u,plinth+sh-.18-hh/2,d(.22),ww*.107,hh,.055,colors[(k+i)%6])
    else panel(u,plinth+sh-.18-hh/2,z+.015,ww*.107,hh,colors[(k+i)%6])
   }
   for(let k=0;k<3;k++)beam(x+ww*.18,plinth+.16+k*.11,ww*.48,.10,.23,colors[(k+2)%6],d(.23))
  }else if(mode==='hardware'){
   // Exterior hardware display: coils, buckets, sacks and stacked paint tubs.
   for(let k=0;k<3;k++){
    panel(x,plinth+.46+k*.48,z+.011,ww-.12,.07,wood[0])
    for(let j=0;j<6;j++)panel(x+(j-2.5)*ww*.13,plinth+.57+k*.48,z+.012,ww*.10,.17,colors[(j+k)%6])
   }
   if(deep){
    for(let j=0;j<3;j++){
     const u=x+(j-1)*ww*.25,rad=.14+(j%2)*.025
     cyl(u,plinth+.16,d(.31),rad,rad*.90,.28,j%2?0x568975:cream)
     cyl(u,plinth+.31,d(.31),rad+.012,rad+.012,.035,metal)
     if(j!==1&&f.depth>.90){
      const torus=new T.TorusGeometry(.21+j*.035,.027,5,14).translate(u,plinth+.32,d(.53))
      add(torus,j===0?0xab6a31:0x4b786b)
     }
    }
   }
  }else{
   // Narrow open provision counter and varied packet displays.
   for(let k=0;k<3;k++){
    panel(x,plinth+.35+k*.55,z+.012,ww-.11,.055,wood[0])
    for(let j=0;j<5;j++){
     const u=x+(j-2)*ww*.17,yy=plinth+.48+k*.55
     panel(u,yy,z+.014,ww*.12,.16+(j%2)*.06,colors[(j+k+i)%6])
    }
   }
   if(deep){
    box(x-ww*.20,plinth+.39,d(.25),ww*.43,.69,.30,0x897959)
    box(x-ww*.20,plinth+.75,d(.25),ww*.47,.06,.34,0xaea18a)
    for(let k=0;k<3;k++)box(x+ww*.25,plinth+.08+k*.17,d(.30),ww*.28,.15,.22,colors[(k+i)%6])
   }
  }
  const signH=mode==='wood'||mode==='workshop'?.44:.36+(i%3)*.045
  sign(x,ground+floor-.28+(i%3)*.025,z0+.029,ww+.10,signH,b.label,tag)
  // Select awnings rather than repeating each frontage. Corrugation strips
  // and cloth awnings stay under the conservative source road-clear band.
  if(deep&&mode!=='closed'&&((i+f.style)%3!==1)){
   const projection=Math.min(.62,f.depth*.63),zz=projection*.51
   box(x,ground+floor-.59,zz,ww+.04,.042,projection,mode==='wood'?0x908472:0x80715f,-.15)
   if((i+f.style)%2===0)for(let k=0;k<Math.ceil(ww/.22);k++)
    box(x-ww/2+.10+k*.22,ground+floor-.57,zz,.032,.036,projection-.015,k%4===0?0xb5a18a:0x9b9180,-.15)
   beam(x,ground+floor-.66,ww+.04,.11,.055,accent,projection-.04)
  }
 }
 // Low, often ornamental mixed-use upper balcony, grille and window rows.
 // Source heights determine number of levels; no extra fictitious floor.
 const remaining=h-ground-floor
 if(remaining>1.42){
  const levels=remaining>5.5?2:1,levelH=remaining/levels
  for(let l=0;l<levels;l++){
   const by=ground+floor+l*levelH
   beam(0,by+.07,W,.16,.21,trim,d(.17))
   if(deep)beam(0,by+.19,W,.13,.36,accent,d(.27))
   for(let i=0;i<n;i++){
    const u=-W/2+(i+.5)*step,ww=Math.min(1.7,step*.66),hh=Math.min(1.49,levelH*.60),y=by+levelH*.54
    panel(u,y,z0+.016,ww+.15,hh+.12,shade)
    panel(u,y,z0+.020,ww,hh,(i+f.style)%2?0x655a49:0x526260)
    for(const j of [-1,0,1])panel(u+j*ww*.23,y,z0+.022,.034,hh-.035,cream)
    panel(u,y+.02,z0+.025,ww,.031,metal)
    beam(u,y-hh/2-.055,ww+.23,.08,.14,cream,d(.12))
    if(deep&&f.zone!=='timber'){
     const zz=d(.39),railH=Math.min(.68,levelH*.37),lower=by+.28
     for(const yy of [lower,lower+railH])box(u,yy,zz,step-.10,.042,.05,metal)
     for(let k=0;k<6;k++)box(u-step*.40+k*step*.16,lower+railH/2,zz,.028,railH,.038,metal)
     // Some balconies show steel floral/curved grillwork; abstract repeated
     // motifs are original rather than copied metal pattern artwork.
     if(f.style===4||f.style===0)for(let k=0;k<3;k++){
      const g=new T.TorusGeometry(.10,.013,4,10).scale(.67,1,1).translate(u+(k-1)*step*.20,lower+railH*.52,zz)
      add(g,0x5d574d)
     }
    }
   }
  }
 }
 // Road-edge transition: irregular concrete threshold slabs and dusty
 // shoulder patches, terrain-sampled corners. No invented regular sidewalks.
 if(f.depth>.44&&!f.paintOnly){
  const apron=Math.min(f.depth-.05,1.15),segment=Math.ceil(W/1.55)
  for(let j=0;j<segment;j++){
   const a=-W/2+j*W/segment+.02,b=-W/2+(j+1)*W/segment-.02,v0=.075,v1=apron*(.64+rand()*.34),
    pts=[localPoint(f,a,v0),localPoint(f,b,v0),localPoint(f,b,v1),localPoint(f,a,v1)]
   if(!pts.every(p=>roadClear(p,.19)))continue
   const pos=[];for(const k of [0,1,2,0,2,3]){const q=pts[k];pos.push(q[0],grade(...q)+.018,q[1])}
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.computeVertexNormals()
   m.add(g,[0xb0a18d,0x9c9280,0xb5a793,0xaa9982][j%4])
  }
 }
 // Small, non-blocking parked bike where the mapped verge is deep enough.
 if(f.depth>=2.7&&W>=6&&hash(f.building)%3!==0){
  const u=(hash(f.building)%2?.28:-.26)*W,v=f.depth-1.05,q=localPoint(f,u,v)
  if([[-.5,-1],[-.5,1],[.5,-1],[.5,1]].every(([a,b])=>roadClear(localPoint(f,u+a,v+b),.35)))
   bikes.push({p:q,yaw:f.yaw+Math.PI+(rand()-.5)*.24})
 }
}

// Photographed roadside utilities, simple concrete poles and sagging
// overhead wires. Pole locations are constrained illustrative anchors, not
// a claimed inventory of Doordarshan/electrical infrastructure. No cable
// projects into vehicle-height clearance.
function utilities(items,m){
 for(const u of items){
  const q=u.p,y=grade(...q),top=y+u.height
  if(!roadClear(q,.50))continue
  m.rod([q[0],y,q[1]],[q[0],top,q[1]],.11,0x898173,.077,7)
  m.box(q[0],y+.19,q[1],.26,.38,.26,0x7e7467)
  m.rod([q[0]-.55,top-.18,q[1]],[q[0]+.55,top-.18,q[1]],.042,0x57584e)
  for(const d of [-.42,0,.42])m.box(q[0]+d,top-.09,q[1],.07,.12,.07,0x696b5e)
 }
}
function cables(m,links){
 for(const [a,b] of links){
  if(!roadClear(a.p,.50)||!roadClear(b.p,.50))continue
  const D=dist(a.p,b.p);if(D>57||D<4)continue
  const l=Math.min(21,Math.ceil(D/2.5)),ay=grade(...a.p)+a.height-.21,by=grade(...b.p)+b.height-.21
  for(let wire=0;wire<3;wire++){
   const offset=(wire-1)*.23
   const pts=Array.from({length:l+1},(_,k)=>{
    const t=k/l,sag=Math.sin(Math.PI*t)*.40,w=[a.p[0]*(1-t)+b.p[0]*t+offset,a.p[1]*(1-t)+b.p[1]*t]
    const y=Math.max(grade(...w)+5.45,ay*(1-t)+by*t-sag+wire*.08)
    return new T.Vector3(w[0],y,w[1])
   })
   m.add(new T.TubeGeometry(new T.CatmullRomCurve3(pts),l,.016,4,false),0x55534c)
  }
 }
}
function bikesMesh(bikes){
 if(!bikes.length)return null
 const base=motorcycle(true),mesh=new T.InstancedMesh(base.geometry,base.material,bikes.length),obj=new T.Object3D()
 for(const [i,b] of bikes.entries()){
  obj.position.set(b.p[0],grade(...b.p)+.022,b.p[1]);obj.rotation.y=b.yaw;obj.updateMatrix()
  mesh.setMatrixAt(i,obj.matrix);mesh.setColorAt(i,new T.Color([0xffffff,0xcfd9df,0xdad1bb][i%3]))
 }
 mesh.computeBoundingSphere();mesh.castShadow=mesh.receiveShadow=true
 mesh.name='Parked motorcycles – illustrative road-safe verges'
 return mesh
}

// Stream in 70m slices. Both façades, fixtures and dirt threshold strips in
// each slice share one baked vertex-colour mesh; the parked motorcycles use
// one instanced mesh. No new material atlas or startup geometry allocations.
export function bilalRouteEntries(scene,layout){
 if(!layout?.fronts?.length)return []
 const bins=new Map(),key=p=>Math.floor((-p[1]-870)/70)
 const bin=k=>{if(!bins.has(k))bins.set(k,{fronts:[],posts:[],links:[]});return bins.get(k)}
 for(const f of layout.fronts)bin(key(f.p)).fronts.push(f)
 for(const p of layout.posts||[])bin(key(p.p)).posts.push(p)
 for(const side of ['east','west']){
  const ps=(layout.posts||[]).filter(p=>p.side===side).sort((a,b)=>b.p[1]-a.p[1])
  for(let i=0;i<ps.length-1;i++)bin(key([(ps[i].p[0]+ps[i+1].p[0])/2,(ps[i].p[1]+ps[i+1].p[1])/2])).links.push([ps[i],ps[i+1]])
 }
 return [...bins].sort((a,b)=>a[0]-b[0]).map(([k,items])=>{
  const all=items.fronts.flatMap(f=>[f.a,f.b]).concat(items.posts.map(p=>p.p),items.links.flatMap(l=>l.map(p=>p.p))),xs=all.map(p=>p[0]),zs=all.map(p=>p[1])
  return {key:'bilal-route-'+k,bounds:[Math.min(...xs)-3,Math.max(...xs)+3,Math.min(...zs)-3,Math.max(...zs)+3],
   build:()=>{
    const group=new T.Group(),m=modelParts(),bikes=[]
    group.name='Tippu Sultan Road · '+k+' · sourced roadside facades'
    for(const f of items.fronts)makeFacade(m,f,bikes)
    utilities(items.posts,m);cables(m,items.links)
    if(items.fronts.length||items.posts.length||items.links.length){
     const mesh=m.mesh();mesh.castShadow=false;mesh.receiveShadow=true;group.add(mesh)
    }
    const parked=bikesMesh(bikes);if(parked)group.add(parked)
    group.userData.sourceBuildingIds=items.fronts.map(f=>f.building)
    group.userData.illustrativeTrafficside=true
    return group
   }
  }
 })
}
