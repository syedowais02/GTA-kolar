// Resolution policy, separate from map geometry and vehicle physics.
export const modes=['auto','pc','phone','low']
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
export function recommendedMode({memory=8,cores=8,mobile=false}={}){
 return mobile||memory<=4||cores<=4?'phone':'pc'
}
export function graphicsSettings(mode,device={}){
 const resolved=mode==='auto'?recommendedMode(device):mode
 return resolved==='low'?{width:600,shadows:false,scale:.78}:resolved==='phone'?{width:800,shadows:false,scale:.88}:{width:mode==='pc'?1440:1000,shadows:true,scale:1}
}
export function makeGraphicsPolicy(mode='auto',device={}){
 let setting=modes.includes(mode)?mode:'auto',defaults=graphicsSettings(setting,device),scale=defaults.scale,elapsed=0,frames=0,slow=0,fast=0
 return {
  change(next){setting=modes.includes(next)?next:'auto';defaults=graphicsSettings(setting,device);scale=defaults.scale;elapsed=frames=slow=fast=0},
  sample(ms){
   if(setting!=='auto'||ms<=0||ms>1500)return false
   elapsed+=ms;frames++
   if(elapsed<1800)return false
   const average=elapsed/frames;elapsed=frames=0
   slow=average>37?slow+1:0;fast=average<21?fast+1:0
   const old=scale
   if(slow>=2){scale=clamp(scale-.12,.5,defaults.scale);slow=fast=0}
   if(fast>=4){scale=clamp(scale+.07,.5,defaults.scale);slow=fast=0}
   return old!==scale
  },
  get mode(){return setting},get scale(){return scale},get shadows(){return defaults.shadows&&scale>=.70},
  size(w,h){const ratio=Math.min(1,defaults.width/w)*scale;return [Math.max(1,Math.round(w*ratio)),Math.max(1,Math.round(h*ratio))]}
 }
}
