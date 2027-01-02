import * as T from 'three'
import {modelParts} from './model-parts.js'
import {grade} from './antaragange.js'
import {nearby,gap,dist,mix} from './roads.js'
import {groundSurface,inGround,facadeLabel} from './civic-grounds.js'

// OSM compound polygons are not roof footprints. Architecture is an exterior
// visual reconstruction informed by published photos, not a site survey.
const C={dark:0x514339,deep:0x675348,ochre:0xaa815d,brown:0xa27a57,mid:0xb29170,light:0xc5ad89,pale:0xd7c6a1,cream:0xd5c7a9,earth:0xa99879}
const warm=[0xcfbc97,0xd5c5a4,0xc9b695,0xd8c6a6,0xbfaa87]
const names=['someshwara','kolaramma'],point=(s,u,v)=>[s.gate[0]-v,s.gate[1]+u]
const clear=(p,pad=.65)=>nearby(p).every(s=>gap(p,s)>s.w/2+pad)
// Approximate relative exterior model masses. East facing, based on historical
// descriptions; actual individual building dimensions/positions unverified.
const bodies={
 someshwara:[
  [0,0,13,6.8,19.6,'gate'],[0,20,21.8,18.1,6,'hall'],[0,34.5,12.7,11.8,4.7,'annex'],
  [0,45.2,10.1,10.3,10.6,'shrine'],[19.2,65,14,12,5.4,'hall'],[-20.2,13.6,10.8,11.3,5,'hall'],[-12.5,59.7,9.2,11.4,8.1,'shrine']
 ],
 kolaramma:[
  [0,.2,8,3.1,4.9,'gate'],[-1,15.8,16.2,7.5,4.8,'hall'],[-5.5,28,12.2,17.5,6.9,'shrine'],
  [3.5,40.9,15.1,9.8,6.2,'shrine'],[12.3,30.5,2.9,15.4,3.4,'hall']
 ]
}
const rect=(s,[u,v,w,d])=>[point(s,u-w/2,v-d/2),point(s,u+w/2,v-d/2),point(s,u+w/2,v+d/2),point(s,u-w/2,v+d/2)]
export const templeBodyPlan=(layout,key)=>bodies[key].map(b=>({row:b,ring:rect(layout[key],b)}))
const edgeDistance=(p,r)=>Math.min(...r.map((a,i)=>{const b=r[(i+1)%r.length],length=dist(a,b);return length?gap(p,{a,b,length}):dist(a,p)}))
export function heritageReserved(x,z,layout){
 if(!layout)return false
 const p=[x,z]
 for(const key of names){const r=layout[key].ring;if(inGround(p,r)||edgeDistance(p,r)<5.8)return true}
 return layout.context.some(([,,[r]])=>inGround(p,r)||edgeDistance(p,r)<4.9)
}
export const heritageCanopyClear=layout=>p=>!layout||names.every(k=>!inGround(p,layout[k].ring))
export const heritageBuildings=layout=>layout?names.flatMap(key=>templeBodyPlan(layout,key).map((b,i)=>[layout[key].id+':visual:'+i,b.row[4],[b.ring]])):[]
export function templeWallSpans(layout,key){
 const s=layout[key],r=s.ring,out=[]
 for(let i=0;i<r.length;i++){
  const a=r[i],b=r[(i+1)%r.length],L=dist(a,b),n=Math.ceil(L/1.6)
  for(let j=0;j<n;j++){
   const p=mix(a,b,j/n),q=mix(a,b,(j+1)/n),mid=mix(p,q,.5)
   if(mid[0]>s.gate[0]&&[p,mid,q].some(k=>Math.abs(k[1]-s.gate[1])<(key==='someshwara'?4.2:3.4)))continue
   if([p,mid,q].every(k=>clear(k,.90)))out.push([p,q])
  }
 }
 return out
}
export function heritageCollisions(p,c,layout){
 if(!layout)return
 for(const key of names){
  const s=layout[key];if(dist(p,s.gate)>220)continue
  for(const [u,v,w,d,h,kind] of bodies[key]){
   if(kind==='gate'){const opening=key==='someshwara'?3.35:2.65,ww=(w-opening)/2;for(const side of [-1,1]){const a=point(s,u+side*(w-ww)/2,v);c.box(a[0],grade(...a)+2.1,a[1],d,4.2,ww)}}
   else{const a=point(s,u,v);c.box(a[0],grade(...a)+1.5,a[1],d,3,w)}
  }
  for(const [a,b] of templeWallSpans(layout,key)){const q=mix(a,b,.5),h=key==='someshwara'?2.05:1.72;c.box(q[0],grade(...q)+h/2,q[1],dist(a,b),h,.52,Math.atan2(a[1]-b[1],b[0]-a[0]))}
 }
}

export function heritageLandmark(layout,key,{high=true}={}){
 const s=layout[key],large=key==='someshwara',root=new T.Group(),m=modelParts(),base=grade(...s.gate);root.name=s.name
 const add=(g,u,y,v,c,rot=0)=>m.add(g.rotateY(rot).translate(u,y,v).rotateY(-Math.PI/2).translate(s.gate[0],base,s.gate[1]),c)
 const B=(u,y,v,w,h,d,c,rot=0)=>add(new T.BoxGeometry(w,h,d),u,y,v,c,rot)
 const O=(u,y,v,w,h,d,c)=>add(new T.SphereGeometry(1,high?8:6,high?6:4).scale(w,h,d),u,y,v,c)
 function fr(u,y,v,w,d,wt,dt,h,c,rot=0){
  const a=[[-w/2,0,-d/2],[w/2,0,-d/2],[w/2,0,d/2],[-w/2,0,d/2],[-wt/2,h,-dt/2],[wt/2,h,-dt/2],[wt/2,h,dt/2],[-wt/2,h,dt/2]],pos=[]
  for(const f of [[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7],[4,5,6,7],[0,3,2,1]])for(const i of [f[0],f[1],f[2],f[0],f[2],f[3]])pos.push(...a[i])
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.computeVertexNormals();add(g,u,y,v,c,rot)
 }
 function plinth(u,v,w,d,H=1.05,pale=false){let y=0;for(const [i,t] of [.22,.16,.22,.14,.26].entries()){const h=H*t,z=[.80,.58,.43,.18,.05][i];B(u,y+h/2,v,w+z,h,d+z,(pale?[C.mid,C.light,C.ochre,C.pale]:[C.ochre,C.mid,C.deep,C.light])[i%4]);y+=h}}
 function cornice(u,y,v,w,d){B(u,y+.12,v,w,.24,d,C.ochre);fr(u,y+.24,v,w,d,w+.46,d+.46,.18,C.light);B(u,y+.46,v,w+.50,.10,d+.50,C.mid)}
 function pillar(u,v,y,h,w,ornate){
  B(u,y+.09,v,w*1.46,.18,w*1.46,C.deep);fr(u,y+.18,v,w*1.4,w*1.4,w,w,.18,C.light)
  B(u,y+.48,v,w,.25,w,C.mid);const shaft=h-.91
  add(new T.CylinderGeometry(w*.46,w*.54,shaft,ornate?(high?8:6):8),u,y+.63+shaft*.50,v,C.mid,Math.PI/8)
  if(ornate){
   for(const k of [.71,.94,h-.55])B(u,y+k,v,w*1.07,.10,w*1.07,C.deep)
   if(high)for(const side of [-1,1]){O(u,y+.98,v+side*w*.56,w*.19,.33,w*.11,C.light);B(u,y+.65,v+side*w*.56,w*.45,.13,.12,C.deep)}
  }
  B(u,y+h-.27,v,w*1.21,.19,w*1.21,C.light);fr(u,y+h-.18,v,w*1.18,w*1.18,w*1.55,w*1.55,.18,C.light)
 }
 // Abstract relief and miniature aedicule silhouettes, not exact sculpture.
 function relief(u,v,y,w,h,face,pale,detail){
  const r=face*Math.PI/2,c=pale?C.pale:C.mid,sh=pale?C.mid:C.deep
  const P=(a,b)=>[u+Math.cos(r)*a+Math.sin(r)*b,v-Math.sin(r)*a+Math.cos(r)*b]
  const b=(a,Y,z,W,H,D,col)=>{const p=P(a,z);B(p[0],Y,p[1],W,H,D,col,r)}
  if(!high){b(0,y+.12*h,0,w,.19*h,w*.27,sh);b(0,y+.48*h,.055*w,w*.68,h*.63,w*.25,c);b(0,y+.89*h,.06*w,w*.94,.18*h,w*.35,c);return}
  b(0,y+.10*h,0,w,.20*h,w*.26,sh);b(0,y+.52*h,-.02,w*.70,h*.65,w*.20,sh)
  for(const side of [-1,1]){b(side*w*.39,y+.51*h,.09*w,w*.12,h*.66,w*.17,c);b(side*w*.39,y+.83*h,.10*w,w*.20,.10*h,w*.28,c)}
  b(0,y+.93*h,.05*w,w*.97,.13*h,w*.40,c)
  const p=P(0,.08*w);fr(p[0],y+.99*h,p[1],w*.90,w*.34,w*.52,w*.24,.16*h,c,r)
  if(detail){
   const q=P(0,.20*w)
   O(q[0],y+h*.48,q[1],w*.14,h*.18,w*.12,c)
   O(q[0],y+h*.69,q[1],w*.10,h*.09,w*.10,c)
   // Restrained stylized shoulder/arm and lower ornamental drape.
   for(const k of [-1,1]){
    const a=P(k*w*.105,.18*w),b=P(k*w*.19,.18*w),A=point(s,a[0],a[1]),B0=point(s,b[0],b[1])
    m.rod([A[0],base+y+h*.57,A[1]],[B0[0],base+y+h*.36,B0[1]],w*.062,c,w*.052,5)
   }
   fr(q[0],y+h*.15,q[1],w*.29,w*.20,w*.18,w*.18,h*.22,c,r)
  }
 }
 function faces(u,v,w,d,y,h,pale=false){
  for(let f=0;f<4;f++){
   const r=f*Math.PI/2,L=f%2?d:w,D=f%2?w:d,n=Math.max(2,Math.round(L/1.45))
   for(let i=0;i<n;i++){const a=(i+.5-n/2)*L/n,pU=u+Math.cos(r)*a+Math.sin(r)*(D/2+.1),pV=v-Math.sin(r)*a+Math.cos(r)*(D/2+.1);relief(pU,pV,y,L/n*.80,h,f,pale,high||i%2===0)}
  }
 }
 function hall([u,v,w,d,h]){
  const ornate=large||w>5;plinth(u,v,w,d,.95,!large)
  for(let i=0;i<4;i++)B(u,(i+1)*.95/8,v-d/2-1.2+i*.30,w*.33,(i+1)*.95/4,.31+i*.55,[C.dark,C.mid,C.light,C.ochre][i])
  const top=h-.75,nr=Math.max(1,Math.round(w/3.6)),nc=Math.max(1,Math.round(d/3.6))
  for(let i=0;i<=nr;i++)for(let j=0;j<=nc;j++)if(i===0||i===nr||j===0||j===nc||(i%2===0&&j%2===0))pillar(u-w/2+.48+(w-.96)*i/nr,v-d/2+.48+(d-.96)*j/nc,.95,top-.95,large?.76:.59,ornate)
  if(w>5)B(u,.95+(top-.95)/2,v+d*.25,w*.49,top-.95,d*.35,C.deep)
  B(u,top+.15,v,w+.60,.30,d+.60,C.mid);fr(u,top+.30,v,w+1,d+1,w-.1,d-.1,.37,C.light);B(u,h-.03,v,w-.1,.13,d-.1,C.ochre)
 }
 function masonry(u,v,w,d,y,h,pilasters=true){
  for(let face=0;face<4;face++){
   const r=face*Math.PI/2,L=face%2?d:w,D=face%2?w:d
   const p=(a,b)=>[u+Math.cos(r)*a+Math.sin(r)*b,v-Math.sin(r)*a+Math.cos(r)*b]
   const part=(a,Y,W,H,depth,col)=>{const q=p(a,D/2+depth*.40);B(q[0],Y,q[1],W,H,depth,col,r)}
   for(let yy=y+.43;yy<y+h-.12;yy+=.44)part(0,yy,L,.025,.055,C.deep)
   if(pilasters)for(let a=-L/2+.65;a<L/2-.2;a+=1.65){
    part(a,y+h*.50,.30,h*.84,.21,C.light);part(a,y+.10,.44,.20,.28,C.ochre)
    part(a,y+h-.12,.52,.24,.34,C.mid);part(a,y+h-.35,.43,.12,.28,C.light)
    if(high)part(a,y+.42,.20,.20,.27,C.ochre)
   }
  }
 }
 function shrine([u,v,w,d,h]){
  const top=Math.min(4.7,h*.72),upper=h-top
  plinth(u,v,w,d,1.05,!large);B(u,(top+1.05)/2,v,w,top-1.05,d,C.brown)
  if(large)faces(u,v,w,d,1.19,top-1.65,false);else masonry(u,v,w,d,1.19,top-1.65,true);cornice(u,top-.42,v,w+.08,d+.08)
  if(large){
   for(let i=0;i<3;i++){const f=1-i*.21,yy=top+i*upper*.24,sw=w*.65*f,sd=d*.57*f,H=upper*.24;fr(u,yy,v,sw,sd,sw*.88,sd*.88,H*.68,C.pale);B(u,yy+H*.79,v,sw+.2,H*.18,sd+.2,C.mid);faces(u,v,sw*.88,sd*.88,yy+.06,H*.60,true)}
   const r=Math.min(w,d)*.21
   add(new T.SphereGeometry(1,high?14:9,7,0,Math.PI*2,0,Math.PI/2).scale(r,upper*.23,r),u,top+upper*.72,v,C.pale)
   add(new T.CylinderGeometry(.10,.25,.47,8),u,h-.12,v,C.ochre)
  }else{
   const W=w*.51,D=d*.52;B(u,top+.19,v,W,.37,D,C.light)
   for(let i=0;i<7;i++){const a=i/7,b=(i+1)/7;fr(u,top+.37+a*(upper-.37),v,W*Math.sqrt(1-a*a),D,Math.max(.1,W*Math.sqrt(1-b*b)),D,(b-a)*(upper-.37),i>3?0x8b8071:i%3?C.pale:C.ochre)}
   for(const side of [-1,1])relief(u,v+side*D/2,top+.34,W*.72,upper*.71,side===1?0:2,true,high)
  }
 }
 function gate([u,v,w,d]){
  const door=large?3.35:2.65,H=large?6.1:4.15,open=large?4.55:3.20
  for(const side of [-1,1]){
   const ww=(w-door)/2,a=u+side*(door+ww)/2
   plinth(a,v,ww,d,1.20);B(a,(1.2+H)/2,v,ww,H-1.2,d,C.brown)
   if(large)faces(a,v,ww,d,1.45,H-2.2,false);else masonry(a,v,ww,d,1.21,H-1.37,false)
   B(u+side*(door/2+.10),open/2,v,.30,open,d+.22,C.light)
   for(const k of [-1,1])B(u+side*(door/2+.28),open/2,v+k*(d/2+.18),.24,open,.28,C.ochre)
  }
  B(u,(open+H)/2,v,door+.055,H-open,d,C.brown);cornice(u,H-.10,v,w,d)
  for(const side of [-1,1])for(let j=large?-4:-2;j<=(large?4:2);j++)relief(u+j*.43,v+side*(d/2+.25),open+.11,.36,.46,side===1?0:2,false,high)
  if(!large){B(u,4.63,v,w+.5,.20,d+.45,C.light);for(let i=-3;i<=3;i++)B(u+i*1.02,4.82,v,.71,.19,d*.9,C.mid);return}
  let y=H+.48
  for(let i=0;i<5;i++){
   const l=1-i*.129,tw=w*l,td=d*(1-i*.1),hh=2.23-i*.10,win=door*.37*l,pier=(tw-win)/2
   for(const side of [-1,1])fr(u+side*(win+pier)/2,y,v,pier,td,pier*.93,td*.96,hh*.74,warm[i])
   B(u,y+hh*.79,v,tw,hh*.18,td,warm[i]);B(u,y+hh*.31,v,win,hh*.61,td*.25,C.dark)
   for(const side of [-1,1]){
    const f=side===1?0:2,n=Math.max(2,Math.round(tw/1.6))
    for(let j=0;j<n;j++){const a=(j+.5-n/2)*tw/n;if(Math.abs(a)<win/2+tw/n*.415+.13)continue;relief(u+a,v+side*(td/2+.06),y+.08,tw/n*.83,hh*.66,f,true,high)}
    const k=Math.max(2,Math.round(td/1.55))
    for(let j=0;j<k;j++)relief(u+side*(tw/2+.02),v+(j+.5-k/2)*td/k,y+.11,td/k*.79,hh*.65,side===1?1:3,true,high)
    if(high)for(const a of [-1,1]){O(u+a*(win/2+.22),y+hh*.45,v+side*(td/2+.11),.19,.47*l,.18,warm[i]);O(u+a*(win/2+.22),y+hh*.70,v+side*(td/2+.11),.13,.17,.13,C.pale)}
   }
   if(high)for(const side of [-1,1]){
    for(let a=-tw/2+.28;a<tw/2-.15;a+=.42)B(u+a,y+hh*.82,v+side*(td/2+.13),.21,.13,.21,C.light)
    for(let a=-td/2+.25;a<td/2-.15;a+=.42)B(u+side*(tw/2+.12),y+hh*.82,v+a,.20,.13,.21,C.light)
   }
   B(u,y+hh*.88,v,tw+.18,.14,td+.18,C.ochre);fr(u,y+hh*.93,v,tw+.20,td+.20,tw+.50,td+.50,.16,C.pale);B(u,y+hh+.08,v,tw+.51,.19,td+.51,C.light)
   y+=hh+.21
  }
  const W=w*.47,D=d*.59;B(u,y+.18,v,W,.36,D,C.pale)
  for(let i=0;i<6;i++){const a=i/6,b=(i+1)/6;fr(u,y+.36+a*.88,v,W,D*Math.sqrt(1-a*a),W,Math.max(.07,D*Math.sqrt(1-b*b)),.88/6,C.pale)}
  for(let i=-2;i<=2;i++){add(new T.CylinderGeometry(.11,.13,.32,6),u+i*W*.19,y+1.33,v,C.ochre);O(u+i*W*.19,y+1.51,v,.13,.16,.13,C.mid)}
 }
 // Stone floor with variation and clearances; no invented public roadway.
 groundSurface(m,s.ring,C.earth,.005)
 const xs=s.ring.map(p=>p[0]),zs=s.ring.map(p=>p[1]),size=high?1.75:2.8
 for(let x=Math.min(...xs)+.50,i=0;x<Math.max(...xs)-.4;x+=size,i++)for(let z=Math.min(...zs)+.5,j=0;z<Math.max(...zs)-.4;z+=size,j++){
  const p=[x+size/2,z+size/2],r=size/2-.045
  if(![[-1,-1],[-1,1],[1,-1],[1,1]].every(([a,b])=>inGround([p[0]+a*r,p[1]+b*r],s.ring))||!clear(p,size*.64))continue
  if(bodies[key].some(([u,v,w,d])=>Math.abs(p[1]-s.gate[1]-u)<w/2-.7&&Math.abs(s.gate[0]-p[0]-v)<d/2-.7))continue
  const grassy=(!large&&p[0]>s.gate[0]-13&&p[0]<s.gate[0]-4&&Math.abs(p[1]-s.gate[1])>10.5)||(large&&p[0]<s.gate[0]-56&&p[1]>s.gate[1]+7&&p[1]<s.gate[1]+11)
  m.add(new T.PlaneGeometry(size-.075,size-.075).rotateX(-Math.PI/2).translate(p[0],grade(...p)+.027,p[1]),grassy?[0x758749,0x839150,0x7e8850][(i+j)%3]:[0xb2a99d,0xa99c8e,0xb5a99a,0xa49a8e,0xc0b3a3][(i*19+j*17)%5])
 }
 const spans=templeWallSpans(layout,key),wall=[]
 for(const [a,b] of spans){
  const last=wall.at(-1)
  if(!high&&last&&dist(last[1],a)<.01&&Math.abs((last[1][0]-last[0][0])*(b[1]-a[1])-(last[1][1]-last[0][1])*(b[0]-a[0]))<.0001&&dist(last[0],b)<8)last[1]=b
  else wall.push([a,b])
 }
 for(const [a,b] of wall){
  const p=mix(a,b,.5),L=dist(a,b),rot=Math.atan2(a[1]-b[1],b[0]-a[0]),y=grade(...p),h=large?2.05:1.72
  const W=(y0,H,D,c)=>m.add(new T.BoxGeometry(L+.015,H,D).rotateY(rot).translate(p[0],y+y0,p[1]),c)
  W(.25,.50,.52,C.deep);W(h*.50+.17,h-.48,.43,C.mid);W(h-.045,.13,.59,C.light);W(.59,.07,.48,C.ochre)
 }
 for(const row of bodies[key]){const kind=row[5];if(kind==='gate')gate(row);else if(kind==='hall')hall(row);else if(kind==='shrine')shrine(row);else {const [u,v,w,d,h]=row;plinth(u,v,w,d,1.05);B(u,(1.05+h)/2,v,w,h-1.05,d,C.brown);faces(u,v,w,d,1.18,h-1.75,false);cornice(u,h-.15,v,w,d)}}
 const V=large?8.7:6.2,height=large?7.4:5.6
 B(0,.20,V,1.63,.40,1.55,C.deep);B(0,.51,V,1.30,.22,1.27,C.mid)
 add(new T.CylinderGeometry(.12,.20,height-.62,high?10:6),0,(height+.62)/2,V,C.light);B(0,height,V,.65,.16,.62,C.ochre)
 for(const [u,v,h,r] of large?[[-11.5,5.6,8.2,4.6],[9.1,6.4,7.4,4.2],[-22,49.8,7.7,4],[20,39.3,6.1,3.4],[22,49,7.3,4.3]]:[[-10.8,7.8,6.6,3.2],[10.5,9.4,5.9,3],[-11.1,46.2,6.3,3.2]]){
  const p=point(s,u,v),y=grade(...p);if(!inGround(p,s.ring)||!clear(p,r*.55))continue
  m.rod([p[0],y,p[1]],[p[0]+.23,y+h*.8,p[1]],.23,0x695a43,.10,7)
  for(let j=0;j<(high?8:5);j++){const a=j*2.399,rr=r*(.33+.32*(j%3)/2),x=p[0]+Math.sin(a)*rr,z=p[1]+Math.cos(a)*rr,Y=y+h*.82+(j%4)*.39;m.add(new T.IcosahedronGeometry(r*.58,high?1:0).scale(1,.70,.91).translate(x,Y,z),[0x4f6536,0x70864b,0x60763d,0x859257][j%4]);if(j%3===0)m.rod([p[0],y+h*.51,p[1]],[x,Y-.7,z],.10,0x695a43,.05,5)}
 }
 for(const u of [-5.6,5.6]){B(u,.53,8.2,2.1,.22,.64,C.light);for(const side of [-1,1])B(u+side*.72,.22,8.2,.3,.42,.60,C.deep)}
 const u=large?7.8:5.2,v=large?-3.7:-1.7,p=point(s,u,v)
 B(u,1.06,v,2.65,1.55,.16,0x536f87)
 const frame={L:2.65,yaw:Math.PI/2,t:[0,-1],n:[1,0],at:(t,off)=>[p[0]+off,p[1]+1.325-t]}
 facadeLabel(m,frame,base+1.26,large?'SOMESHWARA TEMPLE':'KOLARAMMA TEMPLE',2.38,.23,0xf5e8ca,.10)
 facadeLabel(m,frame,base+.86,'KOLAR',1.12,.20,0xf5e8ca,.10)
 const mesh=m.mesh();mesh.castShadow=true;mesh.receiveShadow=true;root.add(mesh);return root
}
export function heritageEntries(layout,{high=true}={}){
 if(!layout)return []
 return names.map(key=>{const r=layout[key].ring,x=r.map(p=>p[0]),z=r.map(p=>p[1]);return {key:'heritage-'+key,bounds:[Math.min(...x),Math.max(...x),Math.min(...z),Math.max(...z)],build:()=>heritageLandmark(layout,key,{high})}})
}
