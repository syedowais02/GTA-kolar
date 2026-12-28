// The driver's local correction: leave the frontage of Visvesvaraya Stadium
// open instead of filling it with invented roadside houses. These are
// procedural-lot exclusion bands, NOT measured vacant-parcel boundaries.
// The northern baseline follows OSM Antaragange Road ways 792828022 and
// 795921000, while the east baseline is the stadium plot edge (496076065).
// Only the synthetic house renderer uses this predicate; mapped buildings,
// roads, stadium structures and measured canopy are unaffected.
const northRoad=[
 [-543.5,-611.2],[-526.6,-607.7],[-390.4,-579.8],
 [-382.2,-577.9],[-376.4,-570.5],[-369.8,-568.5],[-183.2,-535.4]
]
const eastA=[-347.7,-560.1],eastB=[-294.8,-415.4]
export function stadiumFrontageLot(x,z){
 // South/stadium side of the road; don't remove the opposite street row.
 if(x>=northRoad[0][0]&&x<=-320){
  for(let i=1;i<northRoad.length;i++){
   const [ax,az]=northRoad[i-1],[bx,bz]=northRoad[i]
   if(x<ax||x>bx)continue
   const center=az+(bz-az)*(x-ax)/(bx-ax)
   if(z>center&&z-center<16)return true
   break
  }
 }
 // Narrow strip immediately outside the east plot edge, where the
 // mapped stadium-side access approaches. Keep houses further away.
 const dx=eastB[0]-eastA[0],dz=eastB[1]-eastA[1],len=Math.hypot(dx,dz)
 const px=x-eastA[0],pz=z-eastA[1],along=(px*dx+pz*dz)/(len*len)
 const outside=(px*dz-pz*dx)/len
 return along>=0&&along<=1&&outside>0&&outside<15
}
