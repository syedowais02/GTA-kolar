// Local X/Z in metres. The centre and yaw both follow the side road, OSM 1200999112.
export const mouth=[33.9,-28.4],bend=[20.4,-50.5]
export const gateway=mouth.map((v,i)=>v+.46*(bend[i]-v))
export const yaw=Math.atan2(mouth[0]-bend[0],mouth[1]-bend[1])
// S5 is a road junction. S6 is a side branch, not a verified entrance.
export const prayerLane=[-28.9,-119.4]
export const worshipOutline='osm:way/868202183'
export const pinNotes={
 'overture:f58a6009-e70c-463f-8aed-0eed759903a0':'A · Likely same shrine as B. Entrance unknown.',
 'overture:e569bc48-cf59-4e4a-a8b6-353b64d64b9a':'B · Likely same shrine as A. Entrance unknown.',
 'overture:ca90fc10-906b-452b-85c2-b214401cff3d':'C · Masjid pin. Shared compound unconfirmed.'
}
export function localPoint(u,v){
 return [gateway[0]+u*Math.cos(yaw)+v*Math.sin(yaw),gateway[1]-u*Math.sin(yaw)+v*Math.cos(yaw)]
}

// Provisional street fronts based on the local description, measured along the
// winding lane from the arch. Local +Z points from each entrance toward the road.
export const dargah={front:[-29,-62],angle:1.84,scale:1,width:12,depth:10}
export const masjid={front:frontagePoint(dargah,14,0),angle:dargah.angle,scale:1,width:16,depth:12}
export function frontagePoint({front:[x,z],angle,scale},u,v){
 return [x+scale*(u*Math.cos(angle)+v*Math.sin(angle)),z+scale*(v*Math.cos(angle)-u*Math.sin(angle))]
}
export function clearFrontages([x,z,,r]){
 return [dargah,masjid].every(({front,angle,scale,width,depth})=>{
  const dx=x-front[0],dz=z-front[1],c=Math.cos(angle),s=Math.sin(angle)
  const across=dx*c-dz*s,out=dx*s+dz*c
  return Math.abs(across)>scale*width/2+r||out< -depth*scale-r||out>10+r
 })
}
