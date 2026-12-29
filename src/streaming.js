// Spatial working set for static scenery. Positions and collisions remain in
// world coordinates; the renderer builds only near-camera geometry. A wider
// retention radius avoids rebuilding immediately when crossing tile edges.
export function distanceToBounds([x,z],[l,r,t,b]){
 return Math.hypot(Math.max(l-x,0,x-r),Math.max(t-z,0,z-b))
}
export function spatialBuckets(items,point,size=128){
 const bins=new Map()
 for(const item of items){
  const [x,z]=point(item),u=Math.floor(x/size),v=Math.floor(z/size),key=u+','+v
  if(!bins.has(key))bins.set(key,{key,bounds:[u*size,(u+1)*size,v*size,(v+1)*size],items:[]})
  bins.get(key).items.push(item)
 }
 return [...bins.values()]
}
export function disposeGroup(group,{disposeMaterials=true}={}){
 const geometries=new Set(),materials=new Set(),textures=new Set()
 group.traverse(o=>{
  if(o.geometry)geometries.add(o.geometry)
  if(disposeMaterials&&o.material)for(const m of Array.isArray(o.material)?o.material:[o.material])materials.add(m)
 })
 for(const m of materials)for(const v of Object.values(m))if(v?.isTexture)textures.add(v)
 for(const g of geometries)g.dispose()
 for(const t of textures){if(t.userData?.sharedSceneTexture)continue;t.dispose();if(t.isCanvasTexture&&t.image){t.image.width=1;t.image.height=1}}
 for(const m of materials)m.dispose()
 group.removeFromParent()
}
export function createStreamer(scene,entries,{loadRadius=310,keepRadius=480,disposeMaterials=true}={}){
 const loaded=new Map()
 let builds=0,evictions=0
 // Driving drains these batches within the frame budget. A teleport or
 // standalone update still completes the entire working set synchronously.
 function update(p){for(const _ of batches(p)){}}
 function* batches(p){
  for(const entry of entries){
   const d=distanceToBounds(p,entry.bounds),radius=entry.loadRadius??loadRadius,keep=entry.keepRadius??keepRadius
   let group=loaded.get(entry.key)
   if(!group&&d<=radius){group=entry.build();if(group.parent!==scene)scene.add(group);loaded.set(entry.key,group);builds++;yield}
   if(group&&d>keep){disposeGroup(group,{disposeMaterials});loaded.delete(entry.key);evictions++;yield;continue}
   if(group)group.visible=d<=radius
  }
 }
 return {update,batches,stats:()=>({total:entries.length,resident:loaded.size,visible:[...loaded.values()].filter(g=>g.visible).length,builds,evictions}),dispose:()=>{for(const g of loaded.values())disposeGroup(g,{disposeMaterials});loaded.clear()}}
}
