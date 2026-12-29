import * as T from 'three'
import {grade} from './antaragange.js'
import {nearby,gap,dist} from './roads.js'

// One merged mesh per material. Historical 10m land-cover has no surveyed
// boundary precision; it informs only the ground texture in open pockets.
export function mbRoadsideSurface(scene,layout,textures={}){
 if(!layout)return
 const groups=new Map(),palette={tree_ground:0xa4a47d,scrub:0xb5a579,grass:0x929e6c,crop_ground:0xa6a876,bare:0xb5a48b,paving:0xbdb4a5,concrete:0xb9b6a9}
 for(const patch of layout.patches){
  if(!groups.has(patch.kind))groups.set(patch.kind,{pos:[],uv:[],rgb:[]})
  const {pos,uv,rgb}=groups.get(patch.kind)
  for(let t=0;t<patch.triangles.length;t++){
   const tri=patch.triangles[t].slice(),[a,b,c]=tri
   if((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])>0)tri.reverse()
   const tint=new T.Color(palette[patch.kind]).multiplyScalar(.96+(t%4)*.027)
   for(const [x,z] of tri){pos.push(x,grade(x,z)+.014,z);uv.push(x/3.7,z/3.7);rgb.push(tint.r,tint.g,tint.b)}
  }
 }
 const hard=new Set(['paving','concrete'])
 for(const [kind,{pos,uv,rgb}] of groups){
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));geo.computeVertexNormals()
  const map=hard.has(kind)?textures.pavers:textures.soil
  const mat=new T.MeshLambertMaterial({vertexColors:true,...(map?{map}:{}),polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})
  const mesh=new T.Mesh(geo,mat);mesh.receiveShadow=true;mesh.name='MB first-row '+kind;scene.add(mesh)
 }
}

// A handful of small, explicitly illustrative street objects on the
// mapped facade-side apron. No new road collision or claimed dumps.
export function mbRoadsideDetails(p,box,layout,high=true){
 if(!layout)return
 for(const [i,record] of layout.pockets.entries()){
  const [x,z]=record.p;if(dist(p,[x,z])>150||record.type==='threshold')continue
  const r=record.yaw,c=Math.cos(r),s=Math.sin(r)
  const add=(u,v,h,w,ht,d,col,a=0)=>{
   const xx=x+c*u+s*v,zz=z-s*u+c*v
   if(nearby([xx,zz]).some(t=>gap([xx,zz],t)<t.w/2+1.05+Math.hypot(w,d)/2))return
   box(xx,grade(xx,zz)+h,zz,w,ht,d,col,r+a,0,false)
  }
  if(record.type==='litter'){
   // Scattered paper/packaging, not a heap or a geographic waste claim.
   for(let k=0;k<(high?9:4);k++)add(Math.sin(k*7.81+i)*.41,Math.cos(k*9.33)*.28,.025,.10+(k%3)*.04,.018,.07,[0xdfd5bc,0x948475,0xaab3ae,0xc7aa61][k%4],k*.8)
   add(.18,-.18,.075,.26,.12,.15,0x575550,.6)
  }else{
   const label=record.category
   if(/MEAL|GROCERY|GENERAL|SNACK|BAKERY|FLOWER|AGRI/.test(label)){
    // Low wooden/plastic crates and a varied goods display.
    for(let k=0;k<3;k++){add(-.38+k*.38,0,.18,.34,.32,.33,0x77725b);add(-.38+k*.38,0,.36,.33,.06,.32,[0x989e5d,0xc6a457,0x8b7758][k%3])}
    if(high)for(let k=0;k<6;k++)add(-.39+k*.15,0,.43,.11,.09,.12,[0xbe783f,0x959c58,0xc9b76d][k%3])
   }else{
    // Compact shop placard leaning at the edge of the frontage, not a
    // supposed real sign or new business record.
    add(0,1.0,0,.47,.71,.07,0xddd4bc);add(-.18,.43,0,.045,.85,.06,0x6a675d);add(.18,.43,0,.045,.85,.06,0x6a675d)
    for(let k=0;k<3;k++)add(0,1.22-k*.14,.042,.32,.035,.018,0x4c6267)
   }
  }
 }
}
