// Local X/Z in metres. The centre and yaw both follow the side road, OSM 1200999112.
export const mouth=[33.9,-28.4],bend=[20.4,-50.5]
export const gateway=mouth.map((v,i)=>v+.46*(bend[i]-v))
export const yaw=Math.atan2(mouth[0]-bend[0],mouth[1]-bend[1])
export const prayerLane=[-28.7,-90.8]
export function localPoint(u,v){
 return [gateway[0]+u*Math.cos(yaw)+v*Math.sin(yaw),gateway[1]-u*Math.sin(yaw)+v*Math.cos(yaw)]
}
