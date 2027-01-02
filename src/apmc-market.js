import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {modelParts} from './model-parts.js'
import {grade} from './antaragange.js'
import {dist,gap,nearby} from './roads.js'
import {inGround,facadeLabel} from './civic-grounds.js'
const C={dust:0xb4a085,pave:0xa89c89,concrete:0xc7c0ad,plinth:0x877b68,steel:0x4a5051,rust:0x8a4532,red:0xa75c45,grey:0xa4a7a3,blue:0x2b5671,green:0x355d44}
const cc=[0x426ca3,0xd6a133,0x487d50,0xcd7132,0x57739e],fc=[0xdf3528,0xe25326,0xb83322,0xd89136,0xe76432]
const bounds=pts=>[Math.min(...pts.map(p=>p[0])),Math.max(...pts.map(p=>p[0])),Math.min(...pts.map(p=>p[1])),Math.max(...pts.map(p=>p[1]))]
const clear=(p,pad=.7)=>nearby(p).every(s=>gap(p,s)>s.w/2+pad)
const edge=(p,r)=>Math.min(...r.map((a,i)=>{const b=r[(i+1)%r.length],length=dist(a,b);return length?gap(p,{a,b,length}):dist(a,p)}))
const footprint=(x,z,w,d,a)=>[[-w/2,-d/2],[w/2,-d/2],[w/2,d/2],[-w/2,d/2]].map(([u,v])=>[x+Math.cos(a)*u+Math.sin(a)*v,z-Math.sin(a)*u+Math.cos(a)*v])
export const apmcReserved=(x,z,l)=>!!l&&x>-1900&&x<-1350&&z>680&&z<1250&&(inGround([x,z],l.ring)||l.context.some(([,,[r]])=>inGround([x,z],r)||edge([x,z],r)<3))
export const apmcCanopyClear=l=>p=>!l||!inGround(p,l.ring)
export const apmcBuildings=l=>l?l.custom.map(r=>[r.id,r.height,[r.p.slice(0,-1)]]):[]
// Overture footprint shapes are the basis for these inscribed model masses.
// The unsurveyed building use, facade, entry and market activity are illustrative.
function local(m,x,z,a){
 const y=grade(x,z),p=(u,v)=>[x+Math.cos(a)*u+Math.sin(a)*v,z-Math.sin(a)*u+Math.cos(a)*v]
 const G=(g,u,h,v,c,r=0)=>m.add(g.rotateY(r).translate(u,h,v).rotateY(a).translate(x,y,z),c)
 const B=(u,h,v,w,H,d,c,r=0)=>G(new T.BoxGeometry(w,H,d),u,h,v,c,r)
 const R=(A,B,r,c,n=5)=>{const q=p(A[0],A[2]),s=p(B[0],B[2]);m.rod([q[0],y+A[1],q[1]],[s[0],y+B[1],s[1]],r,c,r,n)}
 const O=(u,h,v,w,H,d,c,high=false)=>G(new T.SphereGeometry(1,high?7:5,high?5:3).scale(w,H,d),u,h,v,c)
 return {G,B,R,O,p,y,a}
}
// Vented plastic crate with strengthening ribs and visible fruit. Merged geometry,
// no texture downloads or independent draws for each fruit / person / truck.
function crates(f,u,v,seed,high,levels=2){
 const {B,G}=f,c=cc[seed%cc.length],w=.59,d=.39,h=.30,H=levels*h,dark=new T.Color(c).multiplyScalar(.40)
 // A continuous stack with painted inset vents and actual separation bands;
 // only the top-most visible fruit is modelled, avoiding hidden box geometry.
 B(u,H*.5+.025,v,w,H-.013,d,c)
 for(const k of [-1,1]){
  G(new T.PlaneGeometry(w*.84,H-.075),u,H*.5+.025,v+k*(d/2+.002),dark)
  G(new T.PlaneGeometry(d*.82,H-.075),u+k*(w/2+.003),H*.5+.025,v,dark,Math.PI/2)
  for(let j=1;j<levels;j++){
   G(new T.PlaneGeometry(w,.046),u,j*h+.025,v+k*(d/2+.004),c)
   G(new T.PlaneGeometry(d,.045),u+k*(w/2+.005),j*h+.025,v,c,Math.PI/2)
  }
  for(let i=0;i<(high?4:2);i++)G(new T.PlaneGeometry(.024,H-.05),u-w*.30+i*w*.60/(high?3:1),H*.5+.025,v+k*(d/2+.007),c)
 }
 B(u,H+.024,v,w*.91,.052,d*.88,fc[seed%5])
 if(high)for(let i=0;i<6;i++){const col=i%3,row=Math.floor(i/3);G(new T.OctahedronGeometry(.075+((i+seed)%3)*.008,0),u+(col-1)*.16,H+.049+((i*7+seed)%3)*.01,v+(row-.5)*.15,(i+seed)%11===0?0xc3bb58:fc[(i+seed)%5])}
 else for(let i=0;i<5;i++){const col=i%3,row=Math.floor(i/3);G(new T.PlaneGeometry(.11,.12).rotateX(-Math.PI/2).rotateY(i*.8),u+(col-1)*.14,H+.053,v+(row-.5)*.14,fc[(i+seed)%5])}
}
function truck(f,seed,high){
 const {B,G}=f,paint=[0x426d85,0xac543a,0xc4a051,0x688265][seed%4]
 B(0,.54,0,7.3,.34,2.1,0x353636);G(high?new RoundedBoxGeometry(2.15,1.93,2.32,1,.16):new T.BoxGeometry(2.15,1.93,2.32),-2.4,1.37,0,paint)
 B(-3.49,1.69,0,.055,.84,1.94,0x3e535a);B(-3.51,1.29,0,.065,.10,2.06,0xc4bdac);B(-3.52,.99,0,.06,.34,1.12,0x34383a);for(let j=0;j<3;j++)B(-3.56,.89+j*.10,0,.025,.035,1.1,0x8c8d83);B(-3.53,1.55,0,.055,1.02,.06,0x303332);B(-2.45,2.35,0,2.22,.12,2.37,paint);B(-2.40,2.48,0,1.84,.13,2.27,0xd9c9a4);B(-3.25,1.24,0,.35,.095,2.30,0xe1ba57)
 for(const s of [-1,1]){
  B(-2.52,1.84,s*1.171,1.28,.80,.03,0x536a6d);B(-2.53,1.84,s*1.19,.045,.82,.025,0x2b3337);B(-2.4,1.01,s*1.17,1.37,.06,.04,0xddc04d);B(-1.83,1.3,s*1.18,.12,.06,.055,0x252525)
  B(-3.12,1.98,s*1.30,.2,.24,.06,0x303332)
  for(const u of [-2.45,1.45,2.52]){
   G(new T.CylinderGeometry(.50,.50,.26,high?12:8).rotateX(Math.PI/2),u,.52,s*1.05,0x272724)
   G(new T.CircleGeometry(.26,high?10:7),u,.52,s*1.199,0x8b8b81)
  }
  for(let j=0;j<4;j++)B(.86,.97+j*.25,s*1.13,4.85,.16,.09,paint);B(.86,1.01,s*1.19,4.75,.035,.025,0xe4ca79)
  for(let k=0;k<5;k++)B(-1.48+k*1.19,1.56,s*1.13,.095,1.45,.10,C.steel)
  B(-3.53,.90,s*.80,.07,.20,.34,0xf6dca7);B(3.37,.89,s*.86,.09,.15,.25,0xb83c25)
 }
 B(.85,.79,0,4.9,.16,2.18,C.plinth)
 for(let j=0;j<3;j++)B(3.35,1.05+j*.28,0,.10,.20,2.2,paint)
 for(let k=0;k<(high?7:4);k++)for(let s of [-1,1]){
  B(-.8+k*.59,1.30,s*.50,.55,.84,.55,cc[(k+seed)%5]);B(-.8+k*.59,1.75,s*.50,.50,.11,.50,fc[(k+seed)%5])
 }
 if(seed%4===3){
  B(.83,2.35,0,4.92,.08,2.18,0x55706b)
  for(const k of [-1,1]){B(.83,2.09,k*1.07,4.92,.48,.06,0x566e69);for(let u=-1.5;u<3;u+=1.2)B(u,2.1,k*1.105,.035,.49,.025,0x334c4b)}
 }
 B(-3.59,.62,0,.12,.18,2.35,0x55544e);B(-3.59,.78,0,.05,.18,.38,0xede2b3)
}
function worker(f,seed,high){
 const {B,R,O,G}=f,cloth=[0xd5d1c5,0xd5af6e,0x658486,0xa88b80,0xd8e6e4,0x497487,0x9b4a39,0x998b6d][seed%8],skin=[0x956746,0x845238,0xa57756,0x956d4e][seed%4],trouser=[0x595c58,0x474e56,0x77736a,0x8e8a7e][seed%4]
 const h=1.0+(seed%3)*.035,pose=seed%4
 G(new T.CylinderGeometry(.18,.145,.51,high?8:6),0,1.23*h,0,cloth)
 O(0,1.56*h,0,.125,.168,.12,skin,high);O(0,1.655*h,-.016,.126,.087,.12,seed%5===1?0xe4ddd0:0x2c2721,high)
 if(high)O(0,1.56*h,.106,.037,.039,.035,skin,high)
 for(const side of [-1,1]){
  const dx=pose===1?side*.10:side*.04
  if(high){R([side*.095,1.0*h,0],[side*.105,.55*h,dx],.082,trouser);R([side*.105,.55*h,dx],[side*.13,.14,dx*2],.065,trouser)}else R([side*.095,1.0*h,0],[side*.13,.14,dx*2],.076,trouser,4)
  G(high?new RoundedBoxGeometry(.16,.12,.24,1,.035):new T.BoxGeometry(.16,.12,.24),side*.13,.08,dx*2+.035,0x50463d)
  const elbow=[side*.26,1.15*h,pose===2?.17:.04],hand=[side*(pose===3?.40:.28),pose===2?1.27*h:pose===3?1.05*h:.91*h,pose===2?.33:.12]
  R([side*.17,1.42*h,0],elbow,.073,cloth,high?5:4);R(elbow,hand,.052,skin,high?5:4);if(high)O(...hand,.06,.07,.046,skin,high)
 }
 if(seed%6===1){ // scarf, not a uniform crowd of identical figures
  B(.15,1.15*h,-.115,.10,.48,.025,0xe2ded3)
 }
}
const cols=w=>Array.from({length:Math.max(2,Math.ceil(w/6)+1)},(_,i)=>-w/2+.36+i*(w-.72)/Math.max(1,Math.ceil(w/6)))
function roof(m,r,high){
 const [x,z,w,d,a]=r.rect,f=local(m,x,z,a),{B,G,R}=f,H=r.height,shed=r.kind==='shed',eave=shed?Math.max(3.6,H-1.10):H-.28,rise=shed?Math.min(1.6,d*.08):0
 B(0,.09,0,w-.12,.18,d-.12,C.pave)
 if(shed){
  for(const u of cols(w))for(const s of [-1,1]){B(u,.23,s*(d/2-.43),.54,.46,.54,C.plinth);B(u,eave/2,s*(d/2-.43),.21,eave,.21,C.steel)}
  for(const u of cols(w)){
   R([u,eave,-d/2+.3],[u,eave,d/2-.3],.08,C.steel)
   R([u,eave,-d/2+.3],[u,eave+rise,0],.07,C.steel);R([u,eave+rise,0],[u,eave,d/2-.3],.07,C.steel)
   for(const s of [-1,1]){if(high)R([u,eave,s*d*.25],[u,eave+rise,0],.045,C.steel);if(high)R([u,eave,s*d*.25],[u,eave+rise*.5,s*d*.25],.044,C.steel)}
  }
  const pitch=Math.atan2(rise,d/2),L=Math.hypot(d/2,rise)
  for(const s of [-1,1]){
   const c=r.id.includes('b2542736')?C.red:(r.id.charCodeAt(14)%3===0?C.grey:C.rust)
   G(new T.BoxGeometry(w,.14,L).rotateX(s*pitch),0,eave+rise/2,s*d/4,c)
   B(0,eave-.015,s*d/2,w,.20,.17,c)
   // Fade some roof sheets individually, with rust streaks along joins.
   for(let u=-w/2+1;u<w/2-1;u+=4.9){const tint=new T.Color(c).lerp(new T.Color(0xd1b4a0),.10+.22*Math.sin(u*.8)**2);G(new T.PlaneGeometry(3.0,L*.96).rotateX(-Math.PI/2+s*pitch),u,eave+rise/2+.082,s*d/4,tint)}
   for(let u=-w/2+2.4;u<w/2;u+=7.5)B(u,eave-.09,s*(d/2-.055),.085,.17,.2,0x574c43)

   for(let u=-w/2+.65;u<w/2;u+=high?1.1:2.8)G(new T.BoxGeometry(.036,.035,L).rotateX(s*pitch),u,eave+rise/2+.095,s*d/4,c===C.grey?0x777b77:0x925143)
  }
  B(0,eave+rise+.08,0,w,.17,.22,0x885547)
  // Produce rows extend down both sides of the covered auction shed;
  // central loading path remains open. Repeated stacks and a few workers convey
  // active wholesale trade rather than simply covering an empty parking lot.
  for(let u=-w/2+2.5;u<w/2-1.5;u+=w>80?9:11)for(const s of [-1,1]){
   const v=s*(d/2-2.0),seed=Math.floor(Math.abs(u))
   crates(f,u-.50,v,seed,high,4);crates(f,u+.16,v,seed+2,high,3);crates(f,u+.82,v,seed+1,high,2);if(high)crates(f,u+.20,v-s*.46,seed+4,high,2)
   if(w>80&&Math.floor((u+w/2)/9)%2===0){
    for(let k=0;k<3;k++)crates(f,u-1.6+k*.62,v-s*.90,seed+k+2,high,3+k%2)
    if(high)crates(f,u+.55,v-s*.90,seed,high,4)
    if(high||Math.floor((u+w/2)/9)%4===0){
     const q=f.p(u+1.55,v-s*1.55);worker(local(m,q[0],q[1],f.a+.6),seed%12,high)
    }
   }
   if(Math.floor(seed/3)%3===0){
    B(u+.15,.48,v-s*.75,1.45,.10,.58,C.steel)
    for(const q of [-1,1])B(u+.15+q*.59,.24,v-s*.75,.09,.48,.40,C.steel)
    B(u+.15,.57,v-s*.75,.43,.08,.38,0x899c9e)
    if(high){B(u+.16,.76,v-s*.96,.18,.28,.09,0x748487);B(u+.16,.80,v-s*1.015,.13,.09,.025,0x202d32)}
   }
  }

 }else{
  const color=r.kind==='hall'?0xd7d3c7:C.concrete
  B(0,eave/2,-d/2+.17,w-.14,eave,.32,color);B(0,eave-.52,-d/2-.01,w,.22,.065,0xa39a89);B(0,.55,-d/2+.015,w-.20,1.1,.04,C.plinth)
  for(const u of cols(w).slice(1,-1))B(u,eave*.76,-d/2+.006,.72,.28,.025,0x6a7169)
  for(const s of [-1,1]){
   B(s*(w/2-.17),eave/2,0,.32,eave,d-.25,color)
   B(s*(w/2-.03),.52,0,.055,1.04,d-.12,C.plinth)
   for(let v=-d/2+1.5;v<d/2-1;v+=2.8){B(s*(w/2-.002),eave*.74,v,.06,.44,1.05,0x4e5959);for(let j=-.35;j<=.36;j+=.23)B(s*(w/2+.035),eave*.74,v+j,.04,.43,.025,0x777e77)}
  }
  B(0,eave+.13,0,w,.26,d,color);
  for(const side of [-1,1]){
   B(0,eave+.42,side*(d/2-.12),w,.42,.22,color);B(side*(w/2-.12),eave+.42,0,.22,.42,d-.28,color)
   B(0,eave+.65,side*(d/2-.12),w,.08,.28,C.plinth)
  }
  B(0,.20,d/2-.19,w-.08,.39,.62,C.plinth);
B(0,eave-.48,d/2-.13,w,.70,.27,r.kind==='hall'?C.blue:0xc0beb3)
  for(let i=0;i<cols(w).length;i++){
   const u=cols(w)[i];B(u,eave/2,d/2-.26,.36,eave,.38,color);B(u,.52,d/2-.26,.42,1.04,.44,C.blue);B(u,eave-.39,d/2-.26,.44,.19,.45,C.plinth)
   if(i<cols(w).length-1){
    const v=(u+cols(w)[i+1])/2;B(v,.43,d/2-1.35,Math.min(2.8,w*.42),.56,.76,C.plinth)
    if(i%3===1){const sw=Math.max(.8,cols(w)[i+1]-u-.45);B(v,eave*.39,d/2-.7,sw,eave*.68,.09,0x798b8b);for(let j=.6;j<eave*.72;j+=high?.24:.44)B(v,j,d/2-.63,sw,.035,.04,0x536466)}
    crates(f,v-.30,d/2-1.5,i,high,4);
    if(i%3!==1){
     B(v,eave-.84,d/2+.01,Math.min(3.7,cols(w)[i+1]-u-.36),.35,.08,0xe3ddd0)
     const tint=[0x4f7080,0x6d785a,0xab6e42][i%3]
     B(v,eave-.86,d/2+.064,Math.min(3.30,cols(w)[i+1]-u-.60),.11,.02,tint)
     for(let j=0;j<3;j++)B(v-.63+j*.62,eave-.86,d/2+.081,.36,.042,.01,0xe3ddd0)
    }

   }
  }
  if(high)for(const s of [-1,1])B(s*(w/2-.11),eave*.68,0,.13,.24,Math.max(.3,d-.9),0x7e8d86)
 }
}
function gate(m,l,high){
 const [x,z]=l.gate,f=local(m,x,z,l.gateYaw),{B,p,y}=f
 for(const side of [-1,1]){
  B(side*5.25,.42,0,1.25,.84,1.25,C.plinth)
  B(side*5.25,2.55,0,.94,4.5,1.02,0xcac1a7)
  B(side*5.25,4.73,0,1.12,.24,1.16,0xb66c42)
  B(side*5.25,1.02,-.52,1.0,.92,.055,0x9c7052)
 }
 // Jan 2023 public Street View shows a low, broad burnt-orange beam on
 // cream piers. This is decorative architecture, not access control.
 B(0,5.05,0,12.0,.80,1.18,0xac5732)
 B(0,5.51,0,12.18,.14,1.25,0xd0955d)
 B(0,4.64,0,11.75,.14,1.15,0x775742)
 const t=[Math.cos(l.gateYaw),-Math.sin(l.gateYaw)],n=[-Math.sin(l.gateYaw),-Math.cos(l.gateYaw)]
 facadeLabel(m,{L:10.2,t,n,yaw:l.gateYaw+Math.PI,at:(u,v)=>p(u-5.1,-v)},y+4.98,'KOLAR APMC',8.4,.28,0xf6ead5,.605)
}
function entranceApron(m){
 const points=[[-1736.55,897.5,4.3],[-1737.0,902.3,5.05],[-1737.82,911,4.69],[-1738.4,918.2,4.9],[-1739.15,925.6,4.1],[-1739.55,929.7,3.0]]
 const color=[0x9a8d78,0x968a79,0x9a8e7b,0xa59783,0xaa9b85]
 for(let i=0;i<points.length-1;i++){
  const [x,z,w]=points[i],[X,Z,W]=points[i+1],dx=X-x,dz=Z-z,L=Math.hypot(dx,dz),nx=dz/L,nz=-dx/L
  const pairs=[[-1,-.75],[-.75,.75],[.75,1]]
  for(let k=0;k<pairs.length;k++){
   const [a,b]=pairs[k],A=[x+nx*w*a,z+nz*w*a],B=[x+nx*w*b,z+nz*w*b],C=[X+nx*W*b,Z+nz*W*b],D=[X+nx*W*a,Z+nz*W*a]
   const u=a===-1?.008:.057,v=b===1?.008:.057;const verts=[[A,u],[B,v],[C,v],[A,u],[C,v],[D,u]].flatMap(([q,h])=>[q[0],grade(...q)+h,q[1]])
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.computeVertexNormals();m.add(g,new T.Color(color[i]).multiplyScalar(k===1?1:.94))
  }
 }
}
function verge(m,l){
 // Soil/weed patches only on the observed public road-facing side of the wall.
 for(let i=0;i<l.wall.length;i+=2){
  const [a,b]=l.wall[i],dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz),x=(a[0]+b[0])/2,z=(a[1]+b[1])/2,nx=dz/L,nz=-dx/L
  for(let j=0;j<3;j++){
   const u=.7+j*.9,v=i*.37+j*.73,X=x+nx*u+Math.cos(v)*.6,Z=z+nz*u+Math.sin(v)*.6
   if(!clear([X,Z],1.3)||dist([X,Z],l.gate)<8)continue
   const R=.32+.40*Math.sin(v*2)**2,verts=[]
   for(let k=0;k<5;k++)for(const q of [[X,Z],[X+R*Math.cos(k*2*Math.PI/5),Z+R*.66*Math.sin(k*2*Math.PI/5)],[X+R*Math.cos((k+1)*2*Math.PI/5),Z+R*.66*Math.sin((k+1)*2*Math.PI/5)]])verts.push(q[0],grade(...q)+.021,q[1])
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.computeVertexNormals();m.add(g,j===0?0x827d55:0x9c8b6e)
  }
 }
}
function wall(m,segments){
 for(let i=0;i<segments.length;i++){
  const [a,b]=segments[i],x=(a[0]+b[0])/2,z=(a[1]+b[1])/2,w=dist(a,b),ang=Math.atan2(a[1]-b[1],b[0]-a[0]),f=local(m,x,z,ang),{B}=f
  const color=new T.Color(0xb2aa94).multiplyScalar(.86+.14*Math.sin(i*.51)**2)
  B(0,.18,0,w+.012,.36,.43,C.plinth);B(0,.75,0,w+.016,1.01,.29,color)
  B(0,1.29,0,w+.02,.10,.39,0x8e6b52);B(-w/2+.10,.76,0,.27,1.46,.41,0x99694e)
  B(-w/2+.1,1.49,0,.34,.11,.46,0xc1a58a)
 }
}
function prop(m,r,high){
 const [k,x,z,a,seed]=r,f=local(m,x,z,a)
 if(k==='truck')truck(f,seed,high)
 if(k==='worker')worker(f,seed,high)
 if(k==='bulk'){
  // Dense unloading stacks: market photos show colourful lots in rows, not one isolated crate.
  for(let j=0;j<(high?3:2);j++)for(let i=0;i<(high?5:4);i++){const u=(i-(high?2:1.5))*.70,v=(j-(high?1:.5))*.66;crates(f,u,v,(seed+i+j)%5,high,3+(i*3+j+seed)%4)}
 }
 if(k==='crates'){
  crates(f,-.68,-.34,seed,high,3+seed%3);crates(f,-.03,-.34,seed+1,high,3);crates(f,.62,-.34,seed+2,high,2+seed%3)
  if(high)crates(f,-.32,.25,seed+3,true,3)
 }
}
// Dust and worn concrete are a restrained, low-poly tonal pattern below
// the real road ribbons, not a painted replacement for the actual road mesh.
function yard(m,l){
 const triangles=T.ShapeUtils.triangulateShape(l.ring.map(p=>new T.Vector2(...p)),[])
 function emit(a,b,c){
  if(Math.max(dist(a,b),dist(b,c),dist(c,a))>18){
   const ab=[(a[0]+b[0])/2,(a[1]+b[1])/2],bc=[(b[0]+c[0])/2,(b[1]+c[1])/2],ca=[(c[0]+a[0])/2,(c[1]+a[1])/2]
   emit(a,ab,ca);emit(ab,b,bc);emit(ca,bc,c);emit(ab,bc,ca);return
  }
  const col=new T.Color(C.dust).multiplyScalar(.89+.13*(.5+.5*Math.sin(a[0]*.19+b[1]*.23)))
  const pos=[a,b,c].flatMap(p=>[p[0],grade(...p)+.006,p[1]])
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.computeVertexNormals();m.add(g,col)
 }
 for(const [a,b,c] of triangles)emit(l.ring[a],l.ring[b],l.ring[c])
}
// Cosmetic worn asphalt on internal market lanes, not physical holes.
function wear(m,l){
 for(const [x,z,w,d,a,seed] of l.wear||[]){
  const verts=[],p=(u,v)=>[x+Math.cos(a)*u+Math.sin(a)*v,z-Math.sin(a)*u+Math.cos(a)*v]
  const ring=Array.from({length:7},(_,i)=>{const t=i*2*Math.PI/7,r=.78+.21*Math.sin(i*2.7+seed)**2;return p(w*r*Math.cos(t),d*r*Math.sin(t))})
  for(let i=0;i<ring.length;i++)for(const q of [[x,z],ring[i],ring[(i+1)%ring.length]])verts.push(q[0],grade(...q)+.061,q[1])
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.computeVertexNormals();m.add(g,seed%3===0?0x67635c:0x736d65)
 }
}
// Shared original 128px weathering atlas. World-planar UVs give wall, roofs,
// ground and props consistent fine-grain dirt without adding draw calls.
let weather
function textured(m){
 const mesh=m.mesh(),g=mesh.geometry,p=g.attributes.position,n=g.attributes.normal,uv=new Float32Array(p.count*2)
 if(!weather){
   const data=new Uint8Array(128*128*4)
   let rng=124859;const rand=()=>((rng=Math.imul(1664525,rng)+1013904223|0)>>>0)/4294967295
   for(let y=0;y<128;y++)for(let x=0;x<128;x++){
    const i=(y*128+x)*4,v=Math.max(145,Math.min(255,231+13*Math.sin(x*.23)*Math.sin(y*.18)+8*Math.sin(x*.61+y*.4)+25*(rand()-.5)-(x%16===0?8:0)))
    data[i]=v;data[i+1]=v;data[i+2]=v;data[i+3]=255
   }
   weather=new T.DataTexture(data,128,128,T.RGBAFormat);weather.wrapS=weather.wrapT=T.RepeatWrapping;weather.magFilter=T.LinearFilter;weather.minFilter=T.LinearMipmapLinearFilter;weather.generateMipmaps=true;weather.colorSpace=T.SRGBColorSpace;weather.needsUpdate=true;weather.userData.sharedSceneTexture=true;weather.userData.apmcMarket=true
 }
 if(weather){for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i),a=Math.abs(n.getX(i)),b=Math.abs(n.getY(i)),d=Math.abs(n.getZ(i))
  uv[i*2]=(a>b&&a>d?z:x)*.36;uv[i*2+1]=(b>a&&b>d?z:y)*.36
 }g.setAttribute('uv',new T.BufferAttribute(uv,2));mesh.material.map=weather}
 return mesh
}
export function apmcEntries(l,{high=true}={}){
 if(!l)return []
 const cells=new Map()
 function add(p,key,r){const id=(key==='roof'?'structure':r[0]==='truck'?'vehicles':'activity')+':'+p.slice(0,2).map(v=>Math.floor(v/96)).join(',');if(!cells.has(id))cells.set(id,[]);cells.get(id).push([key,r])}
 for(const r of l.custom)add(r.rect,'roof',r);for(const r of l.props)add(r.slice(1,3),'prop',r)
 const entries=[{key:'apmc-gate',bounds:[l.gate[0]-14,l.gate[0]+14,l.gate[1]-3,l.gate[1]+3],build:()=>{const m=modelParts();gate(m,l,high);let a=textured(m);a.castShadow=a.receiveShadow=true;return a}}]
 for(const [id,items] of cells){
  const pts=items.flatMap(([k,r])=>k==='roof'?footprint(...r.rect):footprint(r[1],r[2],8,5,r[3]))
  entries.push({key:'apmc:'+id,bounds:bounds(pts),...(id.startsWith('activity:')?{loadRadius:high?195:110,keepRadius:high?330:220}:{}),build:()=>{const m=modelParts();for(const [k,r] of items){if(k==='roof')roof(m,r,high);else prop(m,r,high)}const a=textured(m);a.castShadow=a.receiveShadow=true;return a}})
 }
 if(l.wall?.length)entries.push({key:'apmc-wall',bounds:bounds(l.wall.flat()),build:()=>{const m=modelParts();wall(m,l.wall);verge(m,l);const a=textured(m);a.castShadow=a.receiveShadow=true;return a}})
 entries.push({key:'apmc-yard',bounds:bounds(l.ring),build:()=>{const m=modelParts();yard(m,l);wear(m,l);entranceApron(m);const a=textured(m);a.receiveShadow=true;return a}})
 return entries
}
export function apmcCollisions(p,c,l){
 if(!l)return
 for(const r of l.custom){
  const [x,z,w,d,a]=r.rect;if(dist(p,[x,z])>200+w/2)continue
  const q=(u,v)=>[x+Math.cos(a)*u+Math.sin(a)*v,z-Math.sin(a)*u+Math.cos(a)*v]
  const b=(u,v,W,D,H)=>{const k=q(u,v);c.box(k[0],grade(...k)+H/2,k[1],W,H,D,a)}
  if(r.kind==='shed'){for(const u of cols(w))for(const s of [-1,1])b(u,s*(d/2-.43),.54,.54,4);for(let u=-w/2+2.5;u<w/2-1.5;u+=w>80?9:11)for(const s of [-1,1]){b(u+.15,s*(d/2-2.35),1.95,1.4,1.02);if(w>80&&Math.floor((u+w/2)/9)%2===0)b(u,s*(d/2-2.9),3.8,1.3,1.45)}}
  else{b(0,-d/2+.17,w,.34,4);for(const s of [-1,1])b(s*(w/2-.17),0,.34,d,4);for(const u of cols(w))b(u,d/2-.26,.36,.38,4);const us=cols(w);for(let i=0;i<us.length-1;i++){b((us[i]+us[i+1])/2,d/2-1.35,Math.min(2.8,w*.42),.76,.85);if(i%3===1)b((us[i]+us[i+1])/2,d/2-.7,Math.max(.8,us[i+1]-us[i]-.45),.12,4)}}
 }
 for(const [k,x,z,a] of l.props){if(dist(p,[x,z])>200)continue;const [w,d,h]=k==='truck'?[7.3,2.35,2.5]:k==='crates'?[1.92,1.15,1.7]:k==='bulk'?[3.5,1.8,2.0]:[.55,.45,1.7];c.box(x,grade(x,z)+h/2,z,w,h,d,a)}
 const [x,z]=l.gate
 if(dist(p,l.gate)<200)for(const side of [-1,1]){const q=[x+side*5.25*Math.cos(l.gateYaw),z-side*5.25*Math.sin(l.gateYaw)];c.box(q[0],grade(...q)+2.5,q[1],1.3,5,1.25,l.gateYaw)}
 for(const [a,b] of l.wall||[]){const x=(a[0]+b[0])/2,z=(a[1]+b[1])/2;if(dist(p,[x,z])>200)continue;c.box(x,grade(x,z)+.78,z,dist(a,b)+.02,1.55,.46,Math.atan2(a[1]-b[1],b[0]-a[0]))}
}
