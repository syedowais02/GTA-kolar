// Geographically sourced Antaragange skyline. No physical colliders or road grades.
// Data: Copernicus DEM GLO-30, see public/mountains.json + docs/mountains.md.
import * as T from 'three'
import {hillOffset} from './hill-plan.js'
import {terrainBase} from './mb-terrain.js'
import {campusOffset} from './campus-terrain.js'
import {eastTerrainOffset} from './east-terrain.js'

const ANGLES=720, NEAR_LIMIT=3000, MIN_DISTANCE=450, STEP=30
const WEST_MAX=(78.115-78.12648)*108300  // western hills only; city stays flat
const MIN_TERRAIN_HEIGHT=25 // metres above Clock Tower DSM datum
const BASE_ANGLE=-.13, RADIUS=195 // backdrop within far=250 and sky radius=212
const NODATA=-32768
const TAU=Math.PI*2

export function decodeMountains(data){
 const {width,height,x0,z0,dx,dz,base_m,heights_base64}=data
 if(data.version!==1||!Number.isInteger(width)||!Number.isInteger(height)||
   width<2||height<2||width*height>1000000||![x0,z0,dx,dz,base_m].every(Number.isFinite)||dx<=0||dz<=0)
   throw new Error('Invalid mountains grid')
 const bytes=Uint8Array.from(atob(heights_base64), c=>c.charCodeAt(0))
 if(bytes.length!==width*height*2)throw new Error('Invalid mountains elevation buffer')
 const view=new DataView(bytes.buffer)
 const heights=new Int16Array(width*height)
 for(let i=0;i<heights.length;i++)heights[i]=view.getInt16(i*2,true)
 const xmin=x0,xmax=x0+dx*(width-1),zmin=z0,zmax=z0+dz*(height-1)
 const sample=(x,z)=>{
  const u=(x-x0)/dx,v=(z-z0)/dz
  if(u<0||v<0||u>width-1||v>height-1)return NaN
  const i=Math.min(width-2,Math.floor(u)),j=Math.min(height-2,Math.floor(v))
  const a=heights[j*width+i],b=heights[j*width+i+1],
   c=heights[(j+1)*width+i],d=heights[(j+1)*width+i+1]
  if(a===NODATA||b===NODATA||c===NODATA||d===NODATA)return NaN
  const f=u-i,g=v-j
  return (a+(b-a)*f)*(1-g)+(c+(d-c)*f)*g
 }
 return {xmin,xmax,zmin,zmax,base_m,sample}
}

function slab(x,d,min,max){
 if(Math.abs(d)<1e-8)return x<min||x>max?null:[-Infinity,Infinity]
 const a=(min-x)/d,b=(max-x)/d
 return [Math.min(a,b),Math.max(a,b)]
}

const directions=Array.from({length:ANGLES},(_,i)=>{
 const a=i*TAU/ANGLES
 return [Math.sin(a),Math.cos(a)]
})

// Project actual DEM heights onto sky by ray-marching at about native spacing.
// Near/far ridges are separated by actual distance, not procedural geometry.
export function mountainHorizon(grid,x,z,cameraHeight){
 const near=new Float32Array(ANGLES).fill(BASE_ANGLE)
 const far=new Float32Array(ANGLES).fill(BASE_ANGLE)
 const local=grid.sample(x,z)
 const observer=(Number.isFinite(local)?local:0)+cameraHeight
 for(let i=0;i<ANGLES;i++){
  const [sx,sz]=directions[i]
  const xs=slab(x,sx,grid.xmin,Math.min(WEST_MAX,grid.xmax))
  const zs=slab(z,sz,grid.zmin,grid.zmax)
  if(!xs||!zs)continue
  const start=Math.max(MIN_DISTANCE,xs[0],zs[0]),end=Math.min(xs[1],zs[1],12000)
  if(end<start)continue
  for(let d=start;d<=end;d+=STEP){
   const elevation=grid.sample(x+sx*d,z+sz*d)
   // Show the hills, not mapped building/vegetation-height bumps near city datum.
   // Do not fill unsampled areas or change measured peak height.
   if(!Number.isFinite(elevation)||elevation<MIN_TERRAIN_HEIGHT||elevation<=observer)continue
   const angle=Math.atan2(elevation-observer,d)
   const profile=d<NEAR_LIMIT?near:far
   if(angle>profile[i])profile[i]=angle
  }
 }
 return {near,far,observer}
}

function ribbon(scene,order,crest,haze){
 const positions=new Float32Array((ANGLES+1)*3*3)
 const colors=new Float32Array(positions.length)
 const indices=[]
 const top=new T.Color(crest),bottom=new T.Color(haze),middle=bottom.clone().lerp(top,.42)
 for(let i=0;i<=ANGLES;i++){
  bottom.toArray(colors,(i*3)*3);middle.toArray(colors,(i*3+1)*3);top.toArray(colors,(i*3+2)*3)
  if(i===ANGLES)continue
  const a=i*3,b=a+3
  indices.push(a,b,a+1,a+1,b,b+1,a+1,b+1,a+2,a+2,b+1,b+2)
 }
 const geometry=new T.BufferGeometry()
 geometry.setIndex(indices)
 geometry.setAttribute('position',new T.BufferAttribute(positions,3).setUsage(T.DynamicDrawUsage))
 geometry.setAttribute('color',new T.BufferAttribute(colors,3))
 const mesh=new T.Mesh(geometry,new T.MeshBasicMaterial({
  vertexColors:true,side:T.DoubleSide,fog:false,depthWrite:false,depthTest:false
 }))
 mesh.name='DEM skyline backdrop'
 mesh.frustumCulled=false
 mesh.castShadow=false
 mesh.receiveShadow=false
 mesh.renderOrder=order // sky uses -1; all opaque scenery is painted over the backdrop
 scene.add(mesh)
 function draw(profile){
  for(let i=0;i<=ANGLES;i++){
   const [sx,sz]=directions[i%ANGLES],beta=profile[i%ANGLES]
   const bands=[BASE_ANGLE,BASE_ANGLE+(beta-BASE_ANGLE)*.48,beta]
   for(let j=0;j<3;j++){
    const v=bands[j],r=RADIUS*Math.cos(v),k=(i*3+j)*3
    positions[k]=sx*r;positions[k+1]=RADIUS*Math.sin(v);positions[k+2]=sz*r
   }
  }
  geometry.attributes.position.needsUpdate=true
 }
 return {mesh,draw}
}

export function mountains(scene,data){
 if(!data)return ()=>{}
 let grid
 try{grid=decodeMountains(data)}catch(e){console.warn('Mountains skipped:',e);return ()=>{}}
 const distant=ribbon(scene,-.9,0x8e9998,0xf5d7b7)
 const closer=ribbon(scene,-.8,0x687b74,0xe8c7a8)
 let px=Infinity,pz=Infinity,py=Infinity
 return cam=>{
  const {x,y,z}=cam.position
  // Near-ground panorama only; an elevated overview is not the driving view.
  const hill=hillOffset(x,z)>2
  distant.mesh.visible=closer.mesh.visible=y<35||hill
  if(y>=35&&!hill)return
  // Camera-centred backdrop, not physical geometry in the playable city.
  // Recompute as the driver moves so the measured angular outline shifts.
  if(Math.hypot(x-px,z-pz)>15||Math.abs(y-py)>1.5){
   // The backdrop already samples the DSM beneath the camera. Remove
   // the playable low-frequency DEM component to avoid double counting.
   const {near,far}=mountainHorizon(grid,x,z,y-terrainBase(x,z)-campusOffset(x,z)-eastTerrainOffset(x,z)-hillOffset(x,z))
   distant.draw(far);closer.draw(near);px=x;pz=z;py=y
  }
  distant.mesh.position.copy(cam.position)
  closer.mesh.position.copy(cam.position)
 }
}
