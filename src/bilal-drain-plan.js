// OSM waterway 496076066 (2020 v2), exact game centreline vertices.
// The short visual study preserves the rest of the existing city stream.
// Width, water level, bridge deck and bank depths are estimates informed by
// dated street-level references, not hydraulic or engineering measurements.
export const drainSource=[[537.1,-1155.5],[694,-1170.6],[775.3,-1184.5],[832.3,-1220.6],[882.2,-1236.8]]
export const drainLimits=[646,853]
export const drainBounds=[640,860,-1242,-1150]
export const bridgeRoad=[[752.4,-1168.6],[749.8,-1188]] // OSM 792116342
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
export const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t)}
export function drainCenter(x){
 const j=drainSource.findIndex((p,i)=>i>0&&x<=p[0]),i=j<0?drainSource.length-2:j-1,[a,b]=drainSource.slice(i,i+2)
 return a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0])
}
export function drainFade(x){return smooth((x-drainLimits[0])/17)*smooth((drainLimits[1]-x)/17)}
export function drainWidths(x){
 const f=drainFade(x),mosque=smooth((x-678)/15)*(1-smooth((x-726)/16))
 // The roof comes close to the south bank by Bilal. Keep that side narrower.
 const roadZ=-1174.9+(-1191.8+1174.9)*(x-651.8)/(749.8-651.8)
 // Do not undercut the mapped parallel north-bank carriageway 792162961.
 const northLimit=drainCenter(x)-roadZ-2.82-1.85
 const north= x<744 ? Math.min(1.6+f*4,Math.max(1.6,northLimit)) : 1.6+f*4
 // The south bank follows the independently sourced mosque's north roof
 // edge, rather than leaving a wide artificial dirt strip at its front.
 // Overture roof edge [698.41,-1166.93] -> [726.97,-1164.58]. The
 // 1.65m setback is visual clearance, not a surveyed property line.
 const mx=clamp(x,698.41,726.97),roofZ=-1166.93+(mx-698.41)*(2.35/28.56)
 const sourceSide=Math.max(2.75,roofZ-drainCenter(mx)-1.65)
 const adherence=smooth((x-689)/9.41)*(1-smooth((x-726.97)/9.0))
 const regular=3.4-1.35*mosque+1.6
 const south=regular+(sourceSide-regular)*adherence
 return {north,south:1.6+f*(south-1.6),water:1.6+f*(.68+.24*Math.sin(x*.147)+.13*Math.sin(x*.313+1.2))}
}
// Only visual terrain is excavated. Driving, buildings and mapped roads retain
// the normal ground-grade function, especially on the crossing's solid deck.
export function drainGroundOffset(x,z){
 if(x<drainLimits[0]||x>drainLimits[1]||z<drainBounds[2]||z>drainBounds[3])return 0
 const d=z-drainCenter(x),w=drainWidths(x),limit=d<0?w.north:w.south
 const f=drainFade(x),a=Math.abs(d)
 // A slight undercut makes the authored banks cover terrain interpolation.
 return -3.0*f*(1-smooth((a-limit+.65)/2.2))
}
export const bridgeCenter=(()=>{const [a,b]=bridgeRoad,lo=drainSource[1],hi=drainSource[2],m=(hi[1]-lo[1])/(hi[0]-lo[0]);const t=(lo[1]+m*(a[0]-lo[0])-a[1])/((b[1]-a[1])-m*(b[0]-a[0]));return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]})()
export const bridgeAxis=(()=>{const [a,b]=bridgeRoad,l=Math.hypot(b[0]-a[0],b[1]-a[1]);return [(b[0]-a[0])/l,(b[1]-a[1])/l]})()
export const bridgeSpan=15,bridgeHalfWidth=4.22
export function bridgePoint(s,u=0){const [dx,dz]=bridgeAxis;return [bridgeCenter[0]+dx*s-dz*u,bridgeCenter[1]+dz*s+dx*u]}
export function bridgeCoordinates(x,z){const [dx,dz]=bridgeAxis,a=x-bridgeCenter[0],b=z-bridgeCenter[1];return [a*dx+b*dz,-a*dz+b*dx]}
export function onDrainBridge(x,z,extra=0){const [s,u]=bridgeCoordinates(x,z);return Math.abs(s)<bridgeSpan/2+extra&&Math.abs(u)<bridgeHalfWidth+extra}
export function drainReserved(x,z){return Math.abs(drainGroundOffset(x,z))>.12||onDrainBridge(x,z,.45)}
// Split only the matching mapped waterway; never remove another stream.
export function replacedStreamPieces(a,b){
 if(a[0]===b[0]||![a,b].every(([x,z])=>x>=drainSource[0][0]&&x<=drainSource.at(-1)[0]&&Math.abs(z-drainCenter(x))<.06))return [[a,b]]
 const cuts=[0,1];for(const x of drainLimits){const t=(x-a[0])/(b[0]-a[0]);if(t>0&&t<1)cuts.push(t)}cuts.sort((u,v)=>u-v)
 const at=t=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]
 return cuts.slice(1).flatMap((t,i)=>{const u=cuts[i],x=at((u+t)/2)[0];return x>drainLimits[0]&&x<drainLimits[1]?[]:[[at(u),at(t)]]})
}

// Ground plan for the in-game map: same bank/water positions as the 3D mesh.
export function drainPlanRing(kind='bank'){
 const [a,b]=drainLimits,xs=Array.from({length:Math.ceil((b-a)/2)+1},(_,i)=>a+(b-a)*i/Math.ceil((b-a)/2));
 const side=q=>xs.map(x=>{const w=drainWidths(x),d=kind==='water'?w.water:q<0?w.north:w.south;return [x,drainCenter(x)+q*d]})
 return side(-1).concat(side(1).reverse())
}
export const bridgePlanRing=[bridgePoint(-bridgeSpan/2,-bridgeHalfWidth),bridgePoint(bridgeSpan/2,-bridgeHalfWidth),bridgePoint(bridgeSpan/2,bridgeHalfWidth),bridgePoint(-bridgeSpan/2,bridgeHalfWidth)]
