import {buildRoadSurface} from './road-surface.js'

// Geometry depends on the complete junction neighbourhood. Transfer typed
// arrays rather than cloning the large vertex buffers on the render thread.
self.onmessage=({data:{id,segments,roads}})=>{
 const result={},transfer=[]
 for(const [key,g] of Object.entries(buildRoadSurface(segments,roads))){
  g.computeBoundingSphere()
  const attributes={}
  for(const [name,{array,itemSize}] of Object.entries(g.attributes)){
   attributes[name]={array,itemSize}
   transfer.push(array.buffer)
  }
  result[key]={attributes,sphere:g.boundingSphere}
 }
 self.postMessage({id,result},transfer)
}
