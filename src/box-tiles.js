import * as T from 'three'

// Dynamic scenery built by the existing frame-budgeted generator. Stage all
// boxes before publishing. Each tile has its own instance buffers and a
// real bounding sphere, so Three can cull off-screen geometry (including
// the shadow pass). There is no global 16,000-box cutoff.
export function boxTiles(scene,material,{size=64}={}){
 const group=new T.Group();group.name='Culled dynamic streetscape tiles';scene.add(group)
 const resident=new Map();let staged=new Map()
 const make=(capacity)=>{
  const geom=new T.BoxGeometry()
  geom.setAttribute('surfaceWidth',new T.InstancedBufferAttribute(new Float32Array(capacity),1))
  const mesh=new T.InstancedMesh(geom,material,capacity)
  mesh.name='Dynamic 64m streetscape tile';mesh.castShadow=mesh.receiveShadow=true
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.setColorAt(0,new T.Color(0xffffff));mesh.instanceColor.setUsage(T.DynamicDrawUsage)
  mesh.count=0;group.add(mesh);return mesh
 }
 const release=m=>{m.removeFromParent();m.geometry.dispose();m.dispose()}
 function begin(){staged=new Map()}
 function add(x,z,matrix,color,width){
  const key=Math.floor(x/size)+','+Math.floor(z/size)
  let a=staged.get(key);if(!a){a={matrices:[],colors:[],widths:[]};staged.set(key,a)}
  for(let i=0;i<16;i++)a.matrices.push(matrix.elements[i])
  a.colors.push(color.r,color.g,color.b);a.widths.push(width)
 }
 function publish(){
  for(const [key,mesh] of resident)if(!staged.has(key)){release(mesh);resident.delete(key)}
  for(const [key,a] of staged){
   const n=a.widths.length;let mesh=resident.get(key)
   if(!mesh||mesh.instanceMatrix.count<n){
    if(mesh)release(mesh)
    mesh=make(Math.max(32,2**Math.ceil(Math.log2(n))));resident.set(key,mesh)
   }
   mesh.count=n
   const slots=[[mesh.instanceMatrix,a.matrices],[mesh.instanceColor,a.colors],[mesh.geometry.getAttribute('surfaceWidth'),a.widths]]
   for(const [attribute,values] of slots){
    attribute.array.set(values);attribute.clearUpdateRanges();attribute.addUpdateRange(0,values.length);attribute.needsUpdate=true
   }
   // The transforms are in existing world coordinates; compute bounds
   // from the real transformed boxes, not guessed tile extents.
   mesh.computeBoundingSphere();mesh.computeBoundingBox()
  }
  staged.clear()
 }
 const stats=(camera)=>{
  const meshes=[...resident.values()],instances=meshes.reduce((s,m)=>s+m.count,0)
  let visible=meshes
  if(camera){camera.updateMatrixWorld(true);group.updateMatrixWorld(true);const frustum=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));visible=meshes.filter(m=>frustum.intersectsObject(m))}
  return {tiles:resident.size,instances,visibleTiles:visible.length,visibleInstances:visible.reduce((s,m)=>s+m.count,0),capacity:meshes.reduce((s,m)=>s+m.instanceMatrix.count,0)}
 }
 return {group,begin,add,publish,stats,dispose(){for(const m of resident.values())release(m);resident.clear();group.removeFromParent()}}
}
