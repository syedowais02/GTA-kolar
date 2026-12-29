// Original generated texture atlases. These are generic material/art assets,
// not photographs, surveyed facades or real business records.
import * as T from 'three'
export async function loadCityArt(){
 const paths=['materials','shops','houses']
 const entries=await Promise.all(paths.map(async name=>{
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),5000)
  try{
   const r=await fetch('./art/'+name+'.webp',{signal:controller.signal})
   if(!r.ok)throw Error(r.status)
   return [name,await createImageBitmap(await r.blob())]
  }catch(e){console.warn('Optional material atlas unavailable:',name,e.message);return [name,null]}
  finally{clearTimeout(timer)}
 }))
 return Object.fromEntries(entries)
}
export function drawAtlasTile(ctx,atlas,tile,x=0,y=0,w=512,h=256){
 if(!atlas)return false
 const sw=atlas.width/2,sh=atlas.height/2
 ctx.drawImage(atlas,(tile%2)*sw,Math.floor(tile/2)*sh,sw,sh,x,y,w,h)
 return true
}
export function surfaceTextures(art={}){
 const textures={}
 for(const [i,key] of ['asphalt','pavers','plaster','soil'].entries()){
  if(!art.materials)continue
  const c=document.createElement('canvas');c.width=c.height=512
  drawAtlasTile(c.getContext('2d'),art.materials,i,0,0,512,512)
  const map=new T.CanvasTexture(c);map.name=key;map.userData.sharedSceneTexture=true;map.colorSpace=T.SRGBColorSpace
  map.wrapS=map.wrapT=T.MirroredRepeatWrapping;map.anisotropy=4
  if(key==='pavers')map.repeat.set(3.4,3.4)
  textures[key]=map
 }
 return textures
}

// Keep every landmark's authored colours and shape. Apply a subtle neutral
// material to bare pale masonry where no dedicated texture already exists.
export function finishLandmark(group,textures={}){
 if(!textures.plaster||!group)return group
 const visited=new Set()
 group.traverse(o=>{
  if(!o.isMesh||!o.geometry?.attributes?.uv)return
  for(const m of Array.isArray(o.material)?o.material:[o.material]){
   if(!m?.isMeshLambertMaterial||m.map||m.transparent||visited.has(m))continue
   visited.add(m)
   const c=m.color,lum=.2126*c.r+.7152*c.g+.0722*c.b
   if(lum<.42||Math.max(c.r,c.g,c.b)-Math.min(c.r,c.g,c.b)>.38)continue
   m.map=textures.plaster;m.color.lerp(new T.Color(0xffffff),.12);m.needsUpdate=true
  }
 })
 return group
}
