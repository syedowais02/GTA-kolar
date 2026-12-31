import * as T from 'three'
import {mergeGeometries,mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js'
import {grade} from './antaragange.js'
import {dist} from './roads.js'

// Original exterior based on the exact Barline Masjid public street view
// (panoid hAXy4xoc9XTlGoVZa90V6A, south-facing). The open source roof
// dataset has a detection gap here; the frontage envelope and heights are
// interpretive, not a survey or a replacement of an unrelated detected roof.
// Broad cream two-level mixed-use façade, central gated corridor, steps next
// to it, brown shutters, stainless balcony rails, white/green minaret tiers.
export const jamiaId='reference:jamia-barline-frontage'
export const jamiaRing=[[755.5,-869.5],[793,-877.9],[794.792,-869.898],[757.292,-861.498]]
export const jamiaCenter=jamiaRing.reduce((r,p)=>[r[0]+p[0]/4,r[1]+p[1]/4],[0,0])
export const jamiaRoad=[774,-880.8]

// Candidate rear building association: satellite view clearly shows a deep
// compound directly behind the commercial frontage and a round capped rear
// structure. Independent Overture roof records are retained verbatim where
// available; the east/south connectors are visual estimates, not surveyed.
export const jamiaRearSections=[
 {id:'reference:jamia-prayer-entry',kind:'connector',heightEstimateM:5.42,status:'provisional-aerial-supported-connecting-volume',ring:[[760.5,-863.1],[780,-867.3],[781.0,-860.0],[761.4,-858.0]]},
 {id:'overture:613fb751-972d-4417-87ad-5ae94adb4e92',kind:'main',heightEstimateM:5.16,status:'accepted-source-roof-probable-mosque',ring:[[771.83,-830.04],[764.97,-829.36],[762.01,-859.9],[777.51,-861.42],[780.58,-829.64],[775.38,-829.13],[771.95,-828.8]]},
 {id:'overture:3155291d-fd19-404f-bc89-feaaa0e2a452',kind:'west',heightEstimateM:5.73,status:'review-source-roof-visually-corroborated',ring:[[753.93,-858.46],[760.87,-859.33],[763.63,-836.96],[756.68,-836.09]]},
 {id:'overture:0d3ccc16-2e93-4680-8c4a-e74f3f986d22',kind:'west',heightEstimateM:5.07,status:'review-source-roof-visually-corroborated',ring:[[756.69,-836.08],[761.18,-836.65],[762.9,-822.66],[758.41,-822.09]]},
 {id:'overture:9677feca-934f-48df-bde9-020692816621',kind:'west',heightEstimateM:4.38,status:'review-source-roof-visually-corroborated',ring:[[761.08,-834.97],[764.22,-835.28],[765.26,-824.57],[762.12,-824.27]]},
 {id:'reference:jamia-east-wing',kind:'east',heightEstimateM:5.65,status:'provisional-aerial-supported-envelope',ring:[[780,-860],[788.4,-861],[792,-832],[783.2,-831]]},
 {id:'reference:jamia-south-gallery',kind:'south',heightEstimateM:4.72,status:'provisional-aerial-supported-envelope',ring:[[766.8,-829.2],[790.5,-831.8],[791.4,-824],[767.4,-821.8]]},
 {id:'overture:249cec11-6b2e-40c7-944a-8c3e47825e9d',kind:'dome',heightEstimateM:8.38,status:'review-source-roof-probable-dome-vestibule',ring:[[772.56,-823.97],[778.21,-824.67],[778.83,-819.66],[773.16,-818.96]]}
]
export const jamiaAllRings=[jamiaRing,...jamiaRearSections.map(s=>s.ring)]
function frame(ring){
 const center=ring.slice(0,4).reduce((r,p)=>[r[0]+p[0]/4,r[1]+p[1]/4],[0,0])
 const w=dist(ring[0],ring[1]),d=dist(ring[1],ring[2])
 // The local +Z wall faces north/north-east toward SH99; +X is west.
 const yaw=Math.PI+Math.atan2(ring[0][1]-ring[1][1],ring[1][0]-ring[0][0])
 return {center,w,d,yaw}
}
function roofFrame(ring){
 const [a,b]=ring.map((p,i)=>[p,ring[(i+1)%ring.length]]).reduce((best,e)=>dist(...e)>dist(...best)?e:best)
 const yaw=Math.atan2(a[1]-b[1],b[0]-a[0]),c=Math.cos(yaw),s=Math.sin(yaw)
 const ps=ring.map(([x,z])=>[c*x-s*z,s*x+c*z]),u0=Math.min(...ps.map(p=>p[0])),u1=Math.max(...ps.map(p=>p[0])),v0=Math.min(...ps.map(p=>p[1])),v1=Math.max(...ps.map(p=>p[1]))
 const u=(u0+u1)/2,v=(v0+v1)/2
 return {center:[c*u+s*v,-s*u+c*v],w:u1-u0,d:v1-v0,yaw}
}
const contains=(f,x,z,margin=0)=>{
 const {center,w,d,yaw}=f,c=Math.cos(yaw),s=Math.sin(yaw),u=x-center[0],v=z-center[1]
 return Math.abs(c*u-s*v)<w/2+margin && Math.abs(s*u+c*v)<d/2+margin
}
export function jamiaReserved(x,z){
 return contains(frame(jamiaRing),x,z,.45)||jamiaRearSections.some(s=>contains(roofFrame(s.ring),x,z,.12))
}
export function jamiaCollisions(p,scenery,layout){
 const frames=[frame(layout.ring),...jamiaRearSections.map(s=>roofFrame(s.ring))]
 for(const {center,w,d,yaw} of frames)if(dist(p,center)<180)scenery.box(center[0],grade(...center)+1.5,center[1],w-.04,3,d-.04,yaw)
}

// Original low-cost pixel lettering, geometry only: no photo, webfont or logo.
const GLYPHS={
 'A':['01110','10001','10001','11111','10001','10001','10001'],
 'B':['11110','10001','10001','11110','10001','10001','11110'],
 'C':['01111','10000','10000','10000','10000','10000','01111'],
 'D':['11110','10001','10001','10001','10001','10001','11110'],
 'E':['11111','10000','10000','11110','10000','10000','11111'],
 'F':['11111','10000','10000','11110','10000','10000','10000'],
 'G':['01111','10000','10000','10111','10001','10001','01111'],
 'H':['10001','10001','10001','11111','10001','10001','10001'],
 'I':['11111','00100','00100','00100','00100','00100','11111'],
 'J':['00111','00010','00010','00010','10010','10010','01100'],
 'K':['10001','10010','10100','11000','10100','10010','10001'],
 'L':['10000','10000','10000','10000','10000','10000','11111'],
 'M':['10001','11011','10101','10101','10001','10001','10001'],
 'N':['10001','11001','10101','10011','10001','10001','10001'],
 'O':['01110','10001','10001','10001','10001','10001','01110'],
 'P':['11110','10001','10001','11110','10000','10000','10000'],
 'Q':['01110','10001','10001','10001','10101','10010','01101'],
 'R':['11110','10001','10001','11110','10100','10010','10001'],
 'S':['01111','10000','10000','01110','00001','00001','11110'],
 'T':['11111','00100','00100','00100','00100','00100','00100'],
 'U':['10001','10001','10001','10001','10001','10001','01110'],
 'V':['10001','10001','10001','10001','10001','01010','00100'],
 'W':['10001','10001','10001','10101','10101','11011','10001'],
 'X':['10001','10001','01010','00100','01010','10001','10001'],
 'Y':['10001','10001','01010','00100','00100','00100','00100'],
 'Z':['11111','00001','00010','00100','01000','10000','11111']
}

// Procedural sign type masks from freely licensed DejaVu Sans and Noto Nastaliq Urdu.
// Run rectangles are batched into the same material geometry as painted lettering.
const SIGN_TYPE={"JAMIA MASJID BARLINE":[198,17,[88,0,3,1,11,1,4,1,20,1,4,1,29,1,4,1,43,1,4,1,58,1,4,1,67,1,4,1,76,1,4,1,86,1,7,1,107,1,8,1,125,1,8,1,140,1,4,1,149,1,8,1,176,1,4,1,189,1,8,2,10,2,5,1,42,2,5,1,75,2,5,1,85,2,8,1,107,2,10,1,125,2,9,1,139,2,5,1,149,2,9,1,20,2,5,2,58,2,5,2,176,2,5,2,113,3,4,1,28,2,5,3,66,2,5,3,10,3,6,2,42,3,6,2,75,3,6,2,85,3,3,2,125,3,3,2,131,3,3,2,139,3,6,2,189,3,3,2,20,4,6,1,58,4,6,1,114,4,4,1,149,3,3,3,155,3,3,3,176,4,6,2,13,5,3,1,24,5,2,1,27,5,6,1,45,5,3,1,62,5,2,1,65,5,6,1,78,5,3,1,85,5,6,1,125,5,9,1,142,5,3,1,86,6,7,1,125,6,8,1,184,1,2,7,9,5,3,3,41,5,3,3,74,5,3,3,138,5,3,3,189,5,8,3,14,6,3,2,24,6,5,2,46,6,3,2,62,6,5,2,79,6,3,2,143,6,3,2,149,6,8,2,180,6,3,2,87,7,7,1,125,7,9,1,115,5,3,4,8,8,9,1,40,8,9,1,73,8,9,1,90,8,4,1,131,8,4,1,137,8,9,1,149,8,4,1,154,8,3,1,160,1,3,9,107,3,3,7,25,8,3,2,63,8,3,2,181,8,5,2,189,8,3,2,91,9,3,1,114,9,4,1,132,9,3,1,125,8,3,3,8,9,10,2,40,9,10,2,73,9,10,2,137,9,10,2,155,9,3,2,26,10,1,1,64,10,1,1,85,10,2,1,90,10,4,1,107,10,10,1,131,10,4,1,182,10,4,2,7,11,4,1,15,11,3,1,39,11,4,1,47,11,3,1,72,11,4,1,80,11,3,1,85,11,8,1,107,11,9,1,125,11,9,1,136,11,4,1,144,11,3,1,35,1,3,12,101,1,3,12,170,1,3,12,20,5,3,8,58,5,3,8,30,6,3,7,68,6,3,7,176,6,3,7,149,9,3,4,160,10,8,3,189,10,8,3,156,11,3,2,7,12,3,1,16,12,3,1,39,12,3,1,48,12,3,1,72,12,3,1,81,12,3,1,86,12,7,1,107,12,8,1,125,12,8,1,136,12,3,1,145,12,3,1,183,12,3,1,2,1,3,13,96,1,3,13,0,14,5,1,94,14,5,1,0,15,4,1,94,15,4,1]],"جامع مسجد بارلین":[161,41,[32,1,1,2,106,3,2,1,105,4,4,1,104,5,5,1,103,6,7,1,102,7,7,1,31,3,2,6,96,8,1,1,101,8,8,1,52,9,1,1,96,9,3,1,100,9,8,1,146,9,1,1,31,9,1,2,92,10,10,1,84,11,4,1,91,11,10,1,136,11,2,1,83,12,18,1,135,12,3,1,51,10,1,4,145,10,1,4,81,13,19,1,134,13,5,1,80,14,15,1,96,14,3,1,121,14,5,1,133,14,6,1,24,14,1,2,80,15,2,1,86,15,5,1,120,15,7,1,132,15,7,1,79,16,2,1,119,16,8,1,131,16,7,1,30,11,2,7,23,16,2,2,78,17,2,1,120,17,7,1,130,17,8,1,22,18,5,1,29,18,2,1,78,18,1,1,121,18,5,1,129,18,2,1,135,18,1,1,21,19,10,1,78,19,2,1,121,19,9,1,152,19,5,1,18,20,13,1,72,20,2,1,77,20,11,1,120,20,9,1,45,20,1,2,150,20,10,2,18,21,12,1,119,21,3,1,124,21,4,1,77,21,10,2,18,22,4,1,23,22,7,1,44,22,2,1,124,22,3,1,149,22,11,1,72,21,1,3,118,22,2,2,18,23,3,1,24,23,5,1,44,23,1,1,77,23,9,1,149,23,2,1,155,23,4,1,50,14,2,11,144,14,2,11,3,24,1,1,9,24,2,1,18,24,2,1,25,24,3,1,43,24,2,1,58,24,1,1,84,24,2,1,148,24,2,1,156,24,2,1,71,24,3,2,117,24,2,2,2,25,2,1,42,25,3,1,50,25,3,1,57,25,2,1,81,25,4,1,144,25,3,1,148,25,1,1,154,25,3,1,42,26,2,1,50,26,9,1,70,26,14,1,144,26,13,1,8,25,4,3,2,26,1,2,41,27,3,1,70,27,13,1,144,27,12,1,116,26,2,3,50,27,8,2,9,28,2,1,40,28,3,1,69,28,13,1,137,28,1,1,144,28,11,1,17,25,2,5,38,29,5,1,50,29,7,1,67,29,4,1,72,29,9,1,115,29,3,1,136,29,2,1,144,29,10,1,37,30,5,1,51,30,6,1,66,30,4,1,72,30,8,1,136,30,1,1,145,30,8,1,1,28,2,4,16,30,2,2,115,30,4,2,36,31,5,1,52,31,4,1,64,31,6,1,73,31,5,1,135,31,2,1,146,31,5,1,0,32,3,1,15,32,3,1,35,32,4,1,63,32,4,1,115,32,5,1,133,32,3,1,0,33,4,1,14,33,3,1,34,33,2,1,81,33,2,1,115,33,6,1,132,33,4,1,0,34,5,1,12,34,5,1,22,34,1,1,25,34,3,1,116,34,7,1,129,34,6,1,155,34,2,1,0,35,16,1,21,35,7,1,116,35,18,1,80,34,4,3,1,36,15,1,20,36,8,1,54,36,2,1,116,36,17,1,154,35,4,3,1,37,14,1,20,37,4,1,25,37,2,1,81,37,2,1,117,37,15,1,2,38,12,1,21,38,2,1,118,38,13,1,155,38,2,1,53,37,4,3,2,39,11,1,119,39,11,1,4,40,7,1,54,40,2,1,121,40,7,1]],"FORTUNE HEALTH CARE":[202,14,[15,0,3,1,162,0,3,1,13,1,7,1,24,1,8,1,58,1,4,1,113,1,4,1,160,1,7,1,172,1,4,1,181,1,8,1,1,1,8,2,34,1,10,2,71,1,8,2,100,1,8,2,128,1,10,2,192,1,8,2,12,2,9,1,24,2,9,1,112,2,5,1,159,2,8,1,171,2,5,1,181,2,9,1,58,2,5,2,11,3,4,1,18,3,4,1,158,3,4,1,87,1,3,4,94,1,3,4,139,1,3,4,146,1,3,4,1,3,3,2,71,3,3,2,100,3,3,2,112,3,6,2,171,3,6,2,192,3,3,2,24,3,3,3,30,3,3,3,181,3,3,3,187,3,3,3,58,4,6,2,115,5,3,1,174,5,3,1,66,1,2,7,1,5,8,3,71,5,8,3,87,5,10,3,100,5,8,3,111,5,3,3,139,5,10,3,170,5,3,3,192,5,8,3,24,6,8,2,62,6,3,2,116,6,3,2,175,6,3,2,181,6,8,2,46,1,3,8,158,4,3,5,24,8,4,1,29,8,3,1,110,8,9,1,169,8,9,1,181,8,4,1,186,8,3,1,53,1,3,9,122,1,3,9,11,4,3,6,19,4,3,6,63,8,5,2,71,8,3,2,100,8,3,2,192,8,3,2,46,9,4,1,158,9,4,1,30,9,3,2,110,9,10,2,169,9,10,2,187,9,3,2,12,10,3,1,18,10,3,1,47,10,3,1,52,10,4,1,159,10,4,1,166,10,1,1,64,10,4,2,12,11,9,1,47,11,8,1,109,11,4,1,117,11,3,1,159,11,8,1,168,11,4,1,176,11,3,1,38,3,3,10,132,3,3,10,58,6,3,7,1,8,3,5,87,8,3,5,94,8,3,5,139,8,3,5,146,8,3,5,24,9,3,4,181,9,3,4,71,10,8,3,100,10,8,3,122,10,8,3,192,10,8,3,31,11,3,2,188,11,3,2,13,12,7,1,48,12,6,1,65,12,3,1,109,12,3,1,118,12,3,1,161,12,6,1,168,12,3,1,177,12,3,1]],"BAJAJ SPARES":[118,17,[56,0,3,1,111,0,3,1,1,1,8,1,16,1,4,1,33,1,4,1,54,1,7,1,64,1,8,1,77,1,4,1,86,1,8,1,109,1,7,1,97,1,8,2,1,2,9,1,15,2,5,1,32,2,5,1,53,2,8,1,64,2,9,1,76,2,5,1,86,2,9,1,108,2,8,1,1,3,3,2,7,3,3,2,15,3,6,2,32,3,6,2,53,3,3,2,76,3,6,2,97,3,3,2,108,3,3,2,64,3,3,3,70,3,4,3,86,3,3,3,92,3,3,3,1,5,9,1,18,5,3,1,35,5,3,1,53,5,6,1,79,5,3,1,108,5,6,1,1,6,8,1,54,6,7,1,109,6,7,1,14,5,3,3,31,5,3,3,75,5,3,3,97,5,8,3,19,6,3,2,36,6,3,2,64,6,9,2,80,6,3,2,86,6,8,2,1,7,9,1,55,7,7,1,110,7,7,1,7,8,4,1,13,8,9,1,30,8,9,1,58,8,4,1,64,8,7,1,74,8,9,1,86,8,4,1,91,8,3,1,113,8,4,1,97,8,3,2,8,9,3,1,59,9,3,1,114,9,3,1,1,8,3,3,13,9,10,2,30,9,10,2,74,9,10,2,92,9,3,2,7,10,4,1,53,10,2,1,58,10,4,1,108,10,2,1,113,10,4,1,1,11,9,1,12,11,4,1,20,11,3,1,29,11,4,1,37,11,3,1,53,11,8,1,73,11,4,1,81,11,3,1,108,11,8,1,64,9,3,4,86,9,3,4,97,10,8,3,93,11,3,2,1,12,8,1,12,12,3,1,21,12,3,1,29,12,3,1,38,12,3,1,54,12,7,1,73,12,3,1,82,12,3,1,109,12,7,1,25,1,3,13,42,1,3,13,23,14,5,1,40,14,5,1,23,15,4,1,40,15,4,1]],"K.J.C. TRADERS":[132,17,[34,0,3,1,125,0,3,1,8,1,3,1,32,1,7,1,63,1,8,1,78,1,4,1,87,1,8,1,110,1,8,1,123,1,7,1,52,1,10,2,99,1,8,2,7,2,3,1,31,2,8,1,63,2,9,1,77,2,5,1,87,2,10,1,110,2,9,1,122,2,8,1,1,1,3,3,6,3,3,1,30,3,4,1,93,3,4,1,77,3,6,2,99,3,3,2,122,3,3,2,1,4,7,1,94,4,4,1,63,3,3,3,69,3,3,3,110,3,3,3,116,3,3,3,80,5,3,1,122,5,6,1,123,6,7,1,1,5,6,3,76,5,3,3,99,5,8,3,63,6,8,2,81,6,3,2,110,6,8,2,124,7,7,1,30,4,3,5,95,5,3,4,1,8,7,1,63,8,4,1,68,8,3,1,75,8,9,1,110,8,4,1,115,8,3,1,127,8,4,1,87,3,3,7,99,8,3,2,5,9,4,1,30,9,4,1,94,9,4,1,128,9,3,1,69,9,3,2,75,9,10,2,116,9,3,2,6,10,4,1,31,10,4,1,38,10,1,1,87,10,10,1,122,10,2,1,127,10,4,1,7,11,4,1,31,11,8,1,74,11,4,1,82,11,3,1,87,11,9,1,122,11,8,1,56,3,3,10,1,9,3,4,63,9,3,4,110,9,3,4,13,10,3,3,24,10,3,3,41,10,3,3,99,10,8,3,70,11,3,2,117,11,3,2,8,12,4,1,33,12,6,1,74,12,3,1,83,12,3,1,87,12,8,1,123,12,7,1,19,1,3,13,17,14,5,1,17,15,4,1]],"SAP MOTORS":[114,14,[4,0,3,1,60,0,3,1,83,0,3,1,107,0,3,1,2,1,7,1,15,1,4,1,24,1,8,1,40,1,4,1,49,1,4,1,58,1,7,1,81,1,7,1,92,1,8,1,105,1,7,1,68,1,10,2,1,2,8,1,14,2,5,1,24,2,9,1,57,2,9,1,80,2,9,1,92,2,9,1,104,2,8,1,40,2,5,2,56,3,4,1,63,3,4,1,79,3,4,1,86,3,4,1,48,2,5,3,1,3,3,2,14,3,6,2,104,3,3,2,40,4,6,1,24,3,3,3,30,3,4,3,92,3,3,3,98,3,3,3,1,5,6,1,17,5,3,1,44,5,2,1,47,5,6,1,104,5,6,1,2,6,7,1,105,6,7,1,13,5,3,3,18,6,3,2,24,6,9,2,44,6,5,2,92,6,8,2,3,7,7,1,106,7,7,1,6,8,4,1,12,8,9,1,24,8,7,1,92,8,4,1,97,8,3,1,109,8,4,1,56,4,3,6,64,4,3,6,79,4,3,6,87,4,3,6,45,8,3,2,7,9,3,1,110,9,3,1,12,9,10,2,98,9,3,2,1,10,2,1,6,10,4,1,46,10,1,1,57,10,3,1,63,10,3,1,80,10,3,1,86,10,3,1,104,10,2,1,109,10,4,1,1,11,8,1,11,11,4,1,19,11,3,1,57,11,9,1,80,11,9,1,104,11,8,1,72,3,3,10,40,5,3,8,50,6,3,7,24,9,3,4,92,9,3,4,99,11,3,2,2,12,7,1,11,12,3,1,20,12,3,1,58,12,7,1,81,12,7,1,105,12,7,1]],"STAR TOOLS":[106,14,[4,0,3,1,65,0,3,1,78,0,3,1,99,0,3,1,2,1,7,1,24,1,4,1,33,1,8,1,63,1,7,1,76,1,7,1,97,1,7,1,11,1,10,2,49,1,10,2,1,2,8,1,23,2,5,1,33,2,9,1,62,2,9,1,75,2,9,1,96,2,8,1,61,3,4,1,68,3,4,1,74,3,4,1,81,3,4,1,1,3,3,2,23,3,6,2,96,3,3,2,33,3,3,3,39,3,3,3,1,5,6,1,26,5,3,1,96,5,6,1,2,6,7,1,97,6,7,1,22,5,3,3,27,6,3,2,33,6,8,2,3,7,7,1,98,7,7,1,6,8,4,1,21,8,9,1,33,8,4,1,38,8,3,1,101,8,4,1,87,1,3,9,61,4,3,6,69,4,3,6,74,4,3,6,82,4,3,6,7,9,3,1,102,9,3,1,21,9,10,2,39,9,3,2,1,10,2,1,6,10,4,1,62,10,3,1,68,10,3,1,75,10,3,1,81,10,3,1,96,10,2,1,101,10,4,1,1,11,8,1,20,11,4,1,28,11,3,1,62,11,9,1,75,11,9,1,96,11,8,1,15,3,3,10,53,3,3,10,33,9,3,4,87,10,8,3,40,11,3,2,2,12,7,1,20,12,3,1,29,12,3,1,63,12,7,1,76,12,7,1,97,12,7,1]],"AUTO PARTS":[106,14,[39,0,3,1,99,0,3,1,4,1,4,1,37,1,7,1,54,1,8,1,66,1,4,1,75,1,8,1,97,1,7,1,24,1,10,2,85,1,10,2,3,2,5,1,36,2,9,1,54,2,9,1,65,2,5,1,75,2,9,1,96,2,8,1,35,3,4,1,42,3,4,1,3,3,6,2,60,3,4,2,65,3,6,2,96,3,3,2,54,3,3,3,75,3,3,3,81,3,3,3,6,5,3,1,60,5,7,1,68,5,3,1,96,5,6,1,97,6,7,1,2,5,3,3,7,6,3,2,54,6,9,2,64,6,3,2,69,6,3,2,75,6,8,2,98,7,7,1,12,1,3,8,1,8,9,1,54,8,7,1,63,8,9,1,75,8,4,1,80,8,3,1,101,8,4,1,19,1,3,9,35,4,3,6,43,4,3,6,12,9,4,1,102,9,3,1,1,9,10,2,63,9,10,2,81,9,3,2,13,10,3,1,18,10,4,1,36,10,3,1,42,10,3,1,96,10,2,1,101,10,4,1,0,11,4,1,8,11,3,1,13,11,8,1,36,11,9,1,62,11,4,1,70,11,3,1,96,11,8,1,28,3,3,10,89,3,3,10,54,9,3,4,75,9,3,4,82,11,3,2,0,12,3,1,9,12,3,1,14,12,6,1,37,12,7,1,62,12,3,1,71,12,3,1,97,12,7,1]],"CLOTHING":[88,14,[5,0,3,1,25,0,3,1,80,0,4,1,3,1,7,1,23,1,7,1,63,1,4,1,78,1,8,1,33,1,10,2,2,2,8,1,22,2,9,1,77,2,9,1,63,2,5,2,1,3,4,1,21,3,4,1,28,3,4,1,76,3,4,1,85,3,1,1,45,1,3,4,52,1,3,4,63,4,6,2,82,6,4,1,71,1,2,7,45,5,10,3,67,6,3,2,82,7,5,1,1,4,3,5,76,4,3,5,83,8,4,1,12,1,3,9,21,4,3,6,29,4,3,6,68,8,5,2,1,9,4,1,76,9,4,1,84,9,3,1,2,10,4,1,9,10,1,1,22,10,3,1,28,10,3,1,77,10,4,1,83,10,4,1,69,10,4,2,2,11,8,1,22,11,9,1,77,11,10,1,58,1,3,12,37,3,3,10,63,6,3,7,45,8,3,5,52,8,3,5,12,10,8,3,4,12,6,1,23,12,7,1,70,12,3,1,79,12,7,1]],"TOOLS":[57,14,[15,0,3,1,28,0,3,1,50,0,3,1,13,1,7,1,26,1,7,1,48,1,7,1,0,1,10,2,12,2,9,1,25,2,9,1,47,2,8,1,11,3,4,1,18,3,4,1,24,3,4,1,31,3,4,1,47,3,3,2,47,5,6,1,48,6,7,1,49,7,7,1,52,8,4,1,37,1,3,9,11,4,3,6,19,4,3,6,24,4,3,6,32,4,3,6,53,9,3,1,12,10,3,1,18,10,3,1,25,10,3,1,31,10,3,1,47,10,2,1,52,10,4,1,12,11,9,1,25,11,9,1,47,11,8,1,4,3,3,10,37,10,8,3,13,12,7,1,26,12,7,1,48,12,7,1]],"HARDWARE":[99,13,[17,1,4,1,26,1,8,1,37,1,8,1,50,1,2,1,69,1,4,1,78,1,8,1,56,1,3,2,90,1,8,2,16,2,5,1,26,2,9,1,37,2,10,1,68,2,5,1,78,2,9,1,43,3,4,1,1,1,3,4,8,1,3,4,62,1,3,4,16,3,6,2,55,3,5,2,68,3,6,2,90,3,3,2,44,4,4,1,50,2,3,4,26,3,3,3,32,3,3,3,78,3,3,3,84,3,3,3,19,5,3,1,62,5,2,1,71,5,3,1,55,5,2,2,51,6,3,1,1,5,10,3,15,5,3,3,58,5,2,3,67,5,3,3,90,5,8,3,20,6,3,2,26,6,8,2,61,6,3,2,72,6,3,2,78,6,8,2,51,7,6,1,45,5,3,4,14,8,9,1,26,8,4,1,31,8,3,1,58,8,6,1,66,8,9,1,78,8,4,1,83,8,3,1,37,3,3,7,90,8,3,2,44,9,4,1,59,9,5,1,51,8,5,3,14,9,10,2,32,9,3,2,66,9,10,2,84,9,3,2,37,10,10,1,13,11,4,1,21,11,3,1,37,11,9,1,65,11,4,1,73,11,3,1,1,8,3,5,8,8,3,5,26,9,3,4,78,9,3,4,59,10,4,3,90,10,8,3,33,11,3,2,52,11,4,2,85,11,3,2,13,12,3,1,22,12,3,1,37,12,8,1,65,12,3,1,74,12,3,1]],"GENERAL":[80,14,[5,0,4,1,3,1,8,1,24,1,4,1,47,1,8,1,62,1,4,1,14,1,8,2,37,1,8,2,2,2,9,1,47,2,9,1,61,2,5,1,24,2,5,2,1,3,4,1,10,3,1,1,14,3,3,2,37,3,3,2,61,3,6,2,47,3,3,3,53,3,3,3,24,4,6,2,64,5,3,1,7,6,4,1,32,1,2,7,14,5,8,3,37,5,8,3,60,5,3,3,28,6,3,2,47,6,8,2,65,6,3,2,7,7,5,1,1,4,3,5,8,8,4,1,47,8,4,1,52,8,3,1,59,8,9,1,71,1,3,9,14,8,3,2,29,8,5,2,37,8,3,2,1,9,4,1,9,9,3,1,53,9,3,2,59,9,10,2,2,10,4,1,8,10,4,1,30,10,4,2,2,11,10,1,58,11,4,1,66,11,3,1,24,6,3,7,47,9,3,4,14,10,8,3,37,10,8,3,71,10,8,3,54,11,3,2,4,12,7,1,31,12,3,1,58,12,3,1,67,12,3,1]],"PARTS":[54,14,[47,0,3,1,1,1,8,1,14,1,4,1,22,1,8,1,45,1,7,1,33,1,10,2,1,2,9,1,13,2,5,1,22,2,9,1,44,2,8,1,13,3,6,2,44,3,3,2,1,3,3,3,7,3,4,3,22,3,3,3,28,3,3,3,16,5,3,1,44,5,6,1,45,6,7,1,12,5,3,3,1,6,9,2,17,6,3,2,22,6,8,2,46,7,7,1,1,8,7,1,11,8,9,1,22,8,4,1,27,8,3,1,49,8,4,1,50,9,3,1,11,9,10,2,28,9,3,2,44,10,2,1,49,10,4,1,22,9,3,3,10,11,4,1,18,11,3,1,44,11,8,1,37,3,3,10,1,9,3,4,29,11,3,2,10,12,3,1,19,12,6,1,45,12,7,1]],"SPARES":[66,14,[4,0,3,1,59,0,3,1,2,1,7,1,12,1,8,1,25,1,4,1,34,1,8,1,57,1,7,1,45,1,8,2,1,2,8,1,12,2,9,1,24,2,5,1,34,2,9,1,56,2,8,1,1,3,3,2,24,3,6,2,45,3,3,2,56,3,3,2,12,3,3,3,18,3,4,3,34,3,3,3,40,3,3,3,1,5,6,1,27,5,3,1,56,5,6,1,2,6,7,1,57,6,7,1,23,5,3,3,45,5,8,3,12,6,9,2,28,6,3,2,34,6,8,2,3,7,7,1,58,7,7,1,6,8,4,1,12,8,7,1,22,8,9,1,34,8,4,1,39,8,3,1,61,8,4,1,45,8,3,2,7,9,3,1,62,9,3,1,22,9,10,2,40,9,3,2,1,10,2,1,6,10,4,1,56,10,2,1,61,10,4,1,1,11,8,1,21,11,4,1,29,11,3,1,56,11,8,1,12,9,3,4,34,9,3,4,45,10,8,3,41,11,3,2,2,12,7,1,21,12,3,1,30,12,3,1,57,12,7,1]],"MOTORS":[74,14,[20,0,3,1,44,0,3,1,67,0,3,1,1,1,4,1,10,1,4,1,18,1,7,1,42,1,7,1,53,1,8,1,65,1,7,1,28,1,10,2,17,2,9,1,41,2,9,1,53,2,9,1,64,2,8,1,1,2,5,2,16,3,4,1,23,3,4,1,40,3,4,1,47,3,4,1,9,2,5,3,64,3,3,2,1,4,6,1,53,3,3,3,59,3,3,3,5,5,2,1,8,5,6,1,64,5,6,1,65,6,7,1,5,6,5,2,53,6,8,2,66,7,7,1,53,8,4,1,58,8,3,1,69,8,4,1,16,4,3,6,24,4,3,6,40,4,3,6,48,4,3,6,6,8,3,2,70,9,3,1,59,9,3,2,7,10,1,1,17,10,3,1,23,10,3,1,41,10,3,1,47,10,3,1,64,10,2,1,69,10,4,1,17,11,9,1,41,11,9,1,64,11,8,1,32,3,3,10,1,5,3,8,11,6,3,7,53,9,3,4,60,11,3,2,18,12,7,1,42,12,7,1,65,12,7,1]],"TRADERS":[80,14,[73,0,3,1,11,1,8,1,26,1,4,1,35,1,8,1,58,1,8,1,71,1,7,1,0,1,10,2,48,1,8,2,11,2,9,1,25,2,5,1,35,2,10,1,58,2,9,1,70,2,8,1,41,3,4,1,25,3,6,2,48,3,3,2,70,3,3,2,42,4,4,1,11,3,3,3,17,3,3,3,58,3,3,3,64,3,3,3,28,5,3,1,70,5,6,1,71,6,7,1,24,5,3,3,48,5,8,3,11,6,8,2,29,6,3,2,58,6,8,2,72,7,7,1,43,5,3,4,11,8,4,1,16,8,3,1,23,8,9,1,58,8,4,1,63,8,3,1,75,8,4,1,35,3,3,7,48,8,3,2,42,9,4,1,76,9,3,1,17,9,3,2,23,9,10,2,64,9,3,2,35,10,10,1,70,10,2,1,75,10,4,1,22,11,4,1,30,11,3,1,35,11,9,1,70,11,8,1,4,3,3,10,11,9,3,4,58,9,3,4,48,10,8,3,18,11,3,2,65,11,3,2,22,12,3,1,31,12,3,1,35,12,8,1,71,12,7,1]],"HEALTH CARE":[116,14,[76,0,3,1,27,1,4,1,74,1,7,1,86,1,4,1,95,1,8,1,14,1,8,2,42,1,10,2,106,1,8,2,26,2,5,1,73,2,8,1,85,2,5,1,95,2,9,1,72,3,4,1,1,1,3,4,8,1,3,4,53,1,3,4,60,1,3,4,14,3,3,2,26,3,6,2,85,3,6,2,106,3,3,2,95,3,3,3,101,3,3,3,29,5,3,1,88,5,3,1,1,5,10,3,14,5,8,3,25,5,3,3,53,5,10,3,84,5,3,3,106,5,8,3,30,6,3,2,89,6,3,2,95,6,8,2,72,4,3,5,24,8,9,1,83,8,9,1,95,8,4,1,100,8,3,1,36,1,3,9,14,8,3,2,106,8,3,2,72,9,4,1,24,9,10,2,83,9,10,2,101,9,3,2,73,10,4,1,80,10,1,1,23,11,4,1,31,11,3,1,73,11,8,1,82,11,4,1,90,11,3,1,46,3,3,10,1,8,3,5,8,8,3,5,53,8,3,5,60,8,3,5,95,9,3,4,14,10,8,3,36,10,8,3,106,10,8,3,102,11,3,2,23,12,3,1,32,12,3,1,75,12,6,1,82,12,3,1,91,12,3,1]],"AUTO ELECTRICAL":[155,14,[39,0,3,1,88,0,3,1,127,0,3,1,4,1,4,1,37,1,7,1,86,1,7,1,106,1,8,1,125,1,7,1,138,1,4,1,24,1,10,2,54,1,8,2,74,1,8,2,94,1,10,2,3,2,5,1,36,2,9,1,85,2,8,1,106,2,9,1,124,2,8,1,137,2,5,1,35,3,4,1,42,3,4,1,84,3,4,1,123,3,4,1,3,3,6,2,54,3,3,2,74,3,3,2,137,3,6,2,106,3,3,3,112,3,3,3,6,5,3,1,140,5,3,1,2,5,3,3,54,5,8,3,74,5,8,3,136,5,3,3,7,6,3,2,106,6,8,2,141,6,3,2,12,1,3,8,84,4,3,5,123,4,3,5,1,8,9,1,106,8,4,1,111,8,3,1,135,8,9,1,19,1,3,9,64,1,3,9,146,1,3,9,35,4,3,6,43,4,3,6,54,8,3,2,74,8,3,2,12,9,4,1,84,9,4,1,123,9,4,1,1,9,10,2,112,9,3,2,135,9,10,2,13,10,3,1,18,10,4,1,36,10,3,1,42,10,3,1,85,10,4,1,92,10,1,1,124,10,4,1,131,10,1,1,146,10,8,2,0,11,4,1,8,11,3,1,13,11,8,1,36,11,9,1,85,11,8,1,124,11,8,1,134,11,4,1,142,11,3,1,118,1,3,12,28,3,3,10,98,3,3,10,106,9,3,4,54,10,8,3,64,10,8,3,74,10,8,3,113,11,3,2,0,12,3,1,9,12,3,1,14,12,6,1,37,12,7,1,87,12,6,1,126,12,6,1,134,12,3,1,143,12,11,1]]}

export function jamiaLandmark(scene,layout){
 const {center,w,d,yaw}=frame(layout.ring)
 const group=new T.Group(),batches=new Map()
 group.position.set(center[0],grade(...center),center[1]);group.rotation.y=yaw
 group.name='Jamia Barline Masjid – reference frontage'
 const cream=0xd7c8ad,ivory=0xe6d9be,white=0xe8e5d6,wallShade=0xb3a181,sill=0x978b76,
   roof=0xa5a294,roadGrey=0x89847c,shadow=0x4c3f31,iron=0x423a33,steel=0xa5a6a2,
   dark=0x26332f,green=0x326b4e,greenDeep=0x25573d,greenLight=0x6b8b6c,gold=0xe1c890,
   tan=0x9e7450,shutter=0xa98058,shutterDark=0x6c6456,glass=0x4c605e,blue=0x456887,
   maroon=0x9c453a
 const W=w-.1,D=d-.1,front=D/2-.04,back=-D/2+.04
 const slab1=3.48,roofY=6.91,bays=10,step=W/bays
 const add=(g,color)=>{
  if(!batches.has(color))batches.set(color,[])
  batches.get(color).push(g)
 }
 const box=(x,y,z,a,h,b,col)=>{
  if(Math.min(a,h,b)<=0)return
  const g=new T.BoxGeometry(a,h,b);g.translate(x,y,z);add(g,col)
 }
 const quad=(x,y,z,a,h,col)=>{
  if(Math.min(a,h)<=0)return
  const g=new T.PlaneGeometry(a,h);g.translate(x,y,z);add(g,col)
 }
 const cyl=(x,y,z,r1,r2,h,col,n=12)=>{
  const g=new T.CylinderGeometry(r1,r2,h,n);g.translate(x,y,z);add(g,col)
 }
 function line(a,b,r,col,segments=6){
  const delta=new T.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]),len=delta.length()
  if(len<.001)return
  const g=new T.CylinderGeometry(r,r,len,segments) // local +Y axis
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize()))
  g.translate((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2);add(g,col)
 }
 function textLine(s,x,y,z,maxW,h,col){
  s=s.toUpperCase()
  const encoded=SIGN_TYPE[s]
  if(encoded){
   const [uw,uh,runs]=encoded,px=Math.min(maxW/uw,h/uh)
   for(let i=0;i<runs.length;i+=4){
    const [xx,yy,ww,hh]=runs.slice(i,i+4)
    quad(x+(xx+ww/2-uw/2)*px,y+(uh/2-yy-hh/2)*px,z,ww*px,hh*px,col)
   }
   return
  }
  const units=s.length*6-1,px=Math.min(maxW/units,h/7)
  const start=x-units*px/2
  for(let i=0;i<s.length;i++){
   const glyph=GLYPHS[s[i]]
   if(!glyph)continue
   for(let j=0;j<7;j++){
    const row=glyph[j];let k=0
    while(k<5){
     if(row[k]!=='1'){k++;continue}
     let end=k+1;while(end<5&&row[end]==='1')end++
     quad(start+(i*6+(end+k)/2)*px,y+(3-j)*px,z,(end-k)*px*.94,px*.95,col)
     k=end
    }
   }
  }
 }
 function sign(x,y,z,ww,hh,label,color,letters=ivory){
  box(x,y,z,ww,hh,.055,color)
  quad(x,y,z+.029,ww-.10,hh-.10,color)
  for(const q of [-1,1]){
   quad(x,y+q*(hh/2-.036),z+.031,ww-.04,.026,letters)
   quad(x+q*(ww/2-.036),y,z+.031,.027,hh-.04,letters)
  }
  textLine(label,x,y,z+.034,ww-.14,hh*.6,letters)
 }
 function rolling(x,y,z,ww,hh,col){
  box(x,y,z,ww+.13,hh+.10,.12,shadow)
  box(x,y,z+.07,ww,hh,.09,col)
  for(let i=1;i<Math.ceil(hh/.13);i++){
   quad(x,y-hh/2+i*.13,z+.12,ww-.05,.018,shadow)
  }
  box(x,y-hh/2+.09,z+.125,ww,.10,.055,tan)
 }
 function posts(x,z,y,h,ww=.22){
  box(x,y+h/2,z,ww,h,ww,ivory)
  box(x,y+.06,z,ww+.05,.12,ww+.05,wallShade)
  box(x,y+h-.06,z,ww+.055,.12,ww+.055,white)
 }
 function railing(x0,x1,y,z,h,col,spacing=1.4){
  for(let i=0,n=Math.ceil((x1-x0)/spacing);i<=n;i++){
   const x=x0+(x1-x0)*i/n;box(x,y+h/2,z,.045,h,.055,col)
  }
  for(const t of [.18,.42,.68,.92])box((x0+x1)/2,y+h*t,z,x1-x0,.035,.045,col)
 }
 function shutterScreen(x,y,z,ww,hh){
  box(x,y,z,ww,hh,.045,steel)
  for(let i=0;i<=Math.ceil(ww/.13);i++)quad(x-ww/2+i*.13,y,z+.024,.013,hh,shadow)
 }
 // Cream concrete shell. Front is made of open bays, not a full cuboid.
 box(0,.07,0,W,.28,D,sill)
 box(0,3.38,back+.11,W,6.71,.23,cream)
 for(const j of [-1,1])box(j*(W/2-.12),3.39,0,.24,6.72,D,cream)
 box(0,slab1,0,W,.31,D,ivory)
 box(0,slab1-.21,front-.08,W,.15,.24,wallShade)
 box(0,roofY,0,W,.32,D,ivory)
 box(0,roofY+.15,0,W-.13,.11,D-.13,roof)
 box(0,roofY-.16,front-.08,W,.105,.21,wallShade)
 const centerBay=4,stairBay=5,labels=['AUTO PARTS','TOOLS','STAR TOOLS','CLOTHING','','K.J.C. TRADERS','SAP MOTORS','HARDWARE','GENERAL','PARTS']
 const bg=[blue,maroon,greenDeep,blue,greenDeep,0xa78d56,blue,green,0x5c6256,maroon]
 const shutters=[tan,shutterDark,tan,shutter,shutterDark,shutter,tan,shutterDark,shutter,tan]
 for(let i=0;i<=bays;i++){
  const x=-W/2+i*step
  posts(x,front-.35,.18,slab1-.32,.34)
  box(x,slab1-.34,front-.45,.42,.18,.34,wallShade)
  box(x,roofY-.31,front-.55,.31,.20,.41,ivory)
  // Dark stained column feet and small paper notices. No copied advert art.
  if(i>0&&i<bays){
   quad(x,.50,front-.173,.26,.70,0x887b65)
   for(let k=0;k<3;k++)quad(x,(1.04+k*.29),front-.171,.23-(k%2)*.04,.16+(k%2)*.03,[0x435772,0xd8c9ae,0x746654][(i+k)%3])
  }
  posts(x,front-1.20,slab1+.14,roofY-slab1-.26,.31)
 }
 // Individual storefronts with recess, lintels, side partition and displays.
 for(let i=0;i<bays;i++){
  const x=-W/2+(i+.5)*step,ww=step-.40,z=front-.80
  if(i===centerBay){
   // Visible mosque corridor with genuinely open access, warm inner panels,
   // and recessed iron gates. Exterior model only; no playable interiors.
   box(x,.18,z-1.4,ww,.12,2.7,wallShade)
   box(x,1.7,z-2.7,ww,3.00,.16,ivory)
   box(x,1.22,z-2.6,ww*.52,2.02,.08,0xb19d79)
   quad(x,1.66,z-2.553,ww*.34,1.18,greenDeep)
   quad(x,1.66,z-2.55,ww*.24,.99,0xd8cfb8)
   box(x,.23,z-1.55,ww-.12,.06,1.92,0xaa937d)
   for(const j of [-1,1]){
    box(x+j*(ww/2-.07),1.77,z-.95,.14,3.14,2.15,cream)
    const gateWidth=ww*.30,gateX=x+j*(ww/2-gateWidth/2-.07),gz=z+.12
    // Narrow leaf bars and diagonal lower rhombus pattern.
    for(let k=0;k<=7;k++)box(gateX-gateWidth/2+k*gateWidth/7,1.55,gz,.023,2.37,.035,iron)
    for(const yy of [.37,1.28,1.73,2.73])box(gateX,yy,gz,gateWidth,.045,.065,iron)
    // Ornate upper finial panel on the real black & gold gate.
    for(let k=0;k<3;k++){
     const xx=gateX+(k-1)*gateWidth*.27
     cyl(xx,2.8,gz,.012,.032,.20,gold,6)
     const loop=new T.TorusGeometry(.096,.012,5,14);loop.scale(.65,1.15,1);loop.translate(xx,2.39,gz+.022);add(loop,gold)
     const small=new T.TorusGeometry(.047,.012,5,12);small.translate(xx,2.18,gz+.022);add(small,gold)
    }
    for(let k=0;k<4;k++){
     const q=gateX-gateWidth/2+k*gateWidth/4
     line([q,.39,gz+.02],[q+gateWidth/4,1.27,gz+.02],.014,iron)
     line([q+gateWidth/4,.39,gz+.02],[q,1.27,gz+.02],.014,iron)
    }
   }
   // The exact green nameplate above the walk-in gate.
   // Accurate bilingual wording and oversized real green nameplate.
   box(x,4.11,front-.02,ww+.20,.91,.065,greenDeep)
   for(const j of [-1,1]){
    quad(x,4.11+j*.422,front+.014,ww+.12,.032,gold)
    quad(x+j*(ww/2+.065),4.11,front+.014,.034,.87,gold)
   }
   textLine('جامع مسجد بارلین',x,4.29,front+.017,ww-.04,.41,gold)
   textLine('JAMIA MASJID BARLINE',x,3.94,front+.017,ww-.05,.20,ivory)
   for(let k=0;k<5;k++)quad(x-ww*.38+k*ww*.19,4.50,front+.018,.07,.036,gold)
   continue
  }
  if(i===stairBay){
   const stairsX=x+ww*.23,sw=ww*.40
   // Stairs ascend beside the gate toward the upper shop gallery.
   box(stairsX+sw/2+.065,1.60,z-1.45,.13,2.95,2.7,cream)
   box(stairsX-sw/2-.06,1.6,z-1.45,.12,3.02,2.7,wallShade)
   box(stairsX,1.59,z-2.83,sw,3.1,.12,shadow)
   for(let k=0;k<11;k++){
    const yy=.18+k*.22;box(stairsX,yy,z-.24-k*.23,sw,.22,.30,sill)
   }
   rolling(x-ww*.24,1.42,z+.04,ww*.43,2.47,shutter)
   sign(x,2.92,front-.01,ww,.51,'K.J.C. TRADERS',0xb38c58,greenDeep)
   continue
  }
  box(x,2.93,z-.05,ww,.34,.23,wallShade)
  const closed=i===9
  if(closed) rolling(x,1.37,z,ww,2.43,shutters[i])
  else{
   // Shadowed shop room with visible counter, shelves and compact merchandise.
   box(x,1.47,z-1.34,ww,2.55,.13,shadow)
   for(const yy of [.45,1.02,1.59,2.24])box(x,yy,z-.94,ww-.17,.075,.48,tan)
   for(let k=0;k<6;k++)for(let row=0;row<3;row++){
    const xx=x-ww*.41+k*ww*.157+(k%2)*.055,yy=.63+row*.59+(k%3)*.047
    const c=[0x8d5142,0x888979,0x334f57,0xc4a55e][(k+row+i)%4]
    box(xx,yy,z-.76,.16+(k%3)*.08,.19+(k%2)*.12,.18+(row%2)*.09,c)
   }
   // Variety of genuinely recessed displays; not identical blank kiosks.
   const side=i%2===0?-1:1
   box(x+side*ww*.27,.53,z+.12,ww*.34,.94,.55,i%3===0?tan:wallShade)
   box(x+side*ww*.27,1.02,z+.13,ww*.37,.075,.62,roof)
   for(let k=0;k<3;k++)box(x-side*ww*.35,.25+k*.27,z+.17,.42,.25,.40,[tan,blue,maroon][(i+k)%3])
   if(i===0||i===2||i===6||i===7){
    for(let k=0;k<3;k++){
     const tyre=new T.TorusGeometry(.23+k*.05,.072,6,15);tyre.translate(x-side*ww*.28,.48+k*.35,z+.20);add(tyre,iron)
    }
    for(let k=0;k<4;k++)cyl(x+(k-1.5)*.30,1.1+(k%2)*.07,z+.16,.065,.065,.27,steel,8)
   }
   if(i===3)for(let k=0;k<4;k++){
    const xx=x-ww*.24+k*.33
    box(xx,1.39,z+.18,.24,.81,.12,[maroon,green,blue,gold][k])
    box(xx,1.85,z+.18,.31,.14,.12,[maroon,green,blue,gold][k])
   }
  }
  const lowerBoardW=ww*(i===2?1.08:i===6?.91:.98)
  sign(x+(i%3-1)*.07,3.00+(i%3)*.045,front-.012,lowerBoardW,.39+(i%4===2?.20:0),labels[i],bg[i])
 }
 // Upper gallery: street photo shows roller shutters and dark entrance panes,
 // with an open stair well, metal rails and corrugated privacy panels.
 for(let i=0;i<bays;i++){
  const x=-W/2+(i+.5)*step,ww=step-.41,z=front-1.18
  if(i===stairBay){
   box(x,4.68,z-1.55,ww,2.57,.18,shadow)
   const stairUnderside=new T.BoxGeometry(ww*.80,.25,2.46)
   stairUnderside.rotateX(.64);stairUnderside.translate(x,5.08,z-1.08);add(stairUnderside,cream)
   continue
  }
  box(x,6.20,z-.14,ww,.61,.23,cream)
  if(i===centerBay){
   box(x,4.77,z-.12,ww,2.55,.18,shadow)
   box(x,4.38,z+.015,ww-.42,1.49,.09,glass)
   for(const j of [-1,1])box(x+j*(ww-.4)/2,4.36,z+.082,.063,1.52,.06,steel)
   for(const yy of [3.65,4.42,5.18])box(x,yy,z+.082,ww-.40,.052,.06,steel)
   box(x,5.57,z,ww-.4,.34,.09,tan)
  }else rolling(x,4.78,z,ww,2.20,shutters[i])
 }
 railing(-W/2+.18,W/2-.18,slab1+.15,front-.085,1.04,steel)
 for(const i of [0,1,6,7,9])shutterScreen(-W/2+(i+.5)*step,4.06,front-.11,step-.18,.91)
 sign(-W/2+3.5*step,6.22,front-.92,step+.05,.52,'FORTUNE HEALTH CARE',greenDeep)
 sign(-W/2+4.5*step,6.22,front-.92,step+.05,.53,'BAJAJ SPARES',blue)
 sign(-W/2+6.5*step,4.06,front+.015,step*.99,.86,'SAP MOTORS',blue,gold)
 sign(-W/2+7.55*step,4.04,front+.013,step*1.06,.69,'AUTO PARTS',0x6a8588)
 sign(-W/2+2.55*step,4.04,front+.013,step*1.11,.76,'TOOLS',blue)
 // Broad faded unbranded board corresponding to the large pale hoarding.
 box(-W/2+3.55*step,4.08,front+.018,step*1.04,.86,.06,0xc9c9b7)
 quad(-W/2+3.55*step,3.70,front+.050,step*1.03,.095,0x84a7a7)
 for(let i=0;i<3;i++)quad(-W/2+3.55*step,4.06+i*.11,front+.050,step*(.49+i*.09),.02,0x7f8c85)
 // Roof deck, open rails between substantial cream piers and subtle green trim.
 const roofRailZ=front-.12
 const piers=bays+1
 for(let i=0;i<=piers;i++){
  const x=-W/2+.22+i*(W-.44)/piers
  posts(x,roofRailZ,roofY+.19,.78,.30)
  // Raised green bordered cream arch panel as seen in street imagery.
  quad(x,roofY+.58,roofRailZ+.153,.19,.48,greenDeep)
  quad(x,roofY+.57,roofRailZ+.155,.125,.375,cream)
  line([x-.096,roofY+.805,roofRailZ+.156],[x,roofY+.855,roofRailZ+.156],.018,greenDeep)
  line([x,roofY+.855,roofRailZ+.156],[x+.096,roofY+.805,roofRailZ+.156],.018,greenDeep)
  if(i<piers){
   const next=-W/2+.22+(i+1)*(W-.44)/piers
   for(const yy of [.35,.67,.87])box((x+next)/2,roofY+yy,roofRailZ,next-x-.28,.045,.055,iron)
  }
 }
 for(const j of [-1,1]){
  const x=j*(W/2-.17)
  for(let k=0;k<=5;k++)posts(x,back+.2+k*(D-.4)/5,roofY+.18,.65,.22)
  for(const yy of [.36,.63,.78])box(x,roofY+yy,0,.052,.045,D-.27,iron)
 }
 // Small rooftop stair/utility bulkhead is visible behind centre-right.
 box(W*.10,roofY+1.13,-D*.23,3.25,1.85,2.75,cream)
 box(W*.10,roofY+2.11,-D*.23,3.46,.12,2.96,wallShade)
 box(W*.10,roofY+.91,-D*.23+1.39,.82,1.35,.055,shadow)
 // Distinct white/olive-green narrow minarets with stacked balcony rings and
 // cream caps; count/placement based on the four tips visible in the pano.
 function tower(x,z,height,scale=1){
  const bottom=roofY+.17,rs=scale
  box(x,bottom+.30,z,1.06*rs,.60,1.06*rs,cream)
  box(x,bottom+.64,z,1.18*rs,.15,1.18*rs,greenDeep)
  const y=bottom+.76,shaft=height-2.31
  cyl(x,y+shaft/2,z,.30*rs,.37*rs,shaft,white,12)
  // Slight surface variation at recessed shaft bands.
  for(let k=0;k<8;k++){const a=k*Math.PI/4;box(x+Math.cos(a)*.34*rs,y+shaft*.51,z+Math.sin(a)*.34*rs,.046,shaft*.91,.046,ivory)}
  for(const t of [.28,.68]){
   const yy=y+shaft*t
   cyl(x,yy-.09,z,.53*rs,.43*rs,.16,greenDeep,8)
   cyl(x,yy,z,.54*rs,.54*rs,.12,green,8)
   cyl(x,yy+.13,z,.43*rs,.49*rs,.14,white,8)
   for(let k=0;k<8;k++){
    const a=k*Math.PI/4
    cyl(x+Math.cos(a)*.38*rs,yy+.32,z+Math.sin(a)*.38*rs,.034,.034,.27,ivory,6)
   }
  }
  const top=y+shaft
  cyl(x,top+.09,z,.48*rs,.42*rs,.18,greenDeep,8)
  cyl(x,top+.23,z,.45*rs,.45*rs,.11,green,8)
  cyl(x,top+.59,z,.28*rs,.32*rs,.64,white,10)
  for(let k=0;k<8;k++){
   const a=k*Math.PI/4
   box(x+Math.cos(a)*.295*rs,top+.60,z+Math.sin(a)*.295*rs,.08,.33,.08,greenDeep)
  }
  cyl(x,top+.92,z,.39,.31,.15,green)
  const lathe=new T.LatheGeometry([
   new T.Vector2(.34,0),new T.Vector2(.39,.12),new T.Vector2(.37,.26),
   new T.Vector2(.26,.41),new T.Vector2(.10,.52),new T.Vector2(0,.61)
  ],16)
  lathe.scale(rs,rs,rs);lathe.translate(x,top+1.0,z);add(lathe,ivory)
  cyl(x,top+1.0+.7*rs,z,.019,.037,.29,gold,8)
 }
 tower(-W*.34,front-1.38,6.8,1.0)
 tower(-W*.385,back+1.35,5.0,.78)
 tower(-W*.47,back+1.2,3.95,.65)
 tower(W*.12,back+1.22,5.8,.84)
 tower(W*.37,front-1.34,4.7,.78)
 tower(W*.47,back+1.2,3.8,.62)
 // Painted concrete edge weathering, rain trails, exposed cable/fixture runs.
 // Sparse, deterministic geometric marks preserve the browser texture budget.
 let seed=1832
 const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 const aged=[0xb6a38b,0xc3b293,0xa69378,0x9d8a70]
 for(let i=0;i<70;i++){
  const x=(random()-.5)*(W-.18),yy=(i%2?roofY:slab1)-.105
  quad(x,yy,front+.041,.10+random()*.6,.015+random()*.04,aged[i%aged.length])
 }
 for(let i=0;i<bays+1;i++){
  const x=-W/2+i*step
  for(let k=0;k<3;k++){
   const dx=(random()-.5)*.20,hh=.09+random()*.28
   quad(x+dx,slab1-.30-hh/2,front-.173,.021+random()*.035,hh,aged[(k+i)%aged.length])
  }
 }
 // Utility electrical conduit and fluorescent light fixtures, tucked under
 // the balcony edge rather than floating across the carriageway.
 for(let i=0;i<bays;i++){
  const x=-W/2+(i+.5)*step
  if(i===4||i===3||i===6)box(x,slab1-.34,front-.48,1.15,.035,.13,ivory)
  line([x-step/2+.05,slab1-.34,front-.22],[x+step/2-.05,slab1-.40,front-.22],.014,iron)
 }
 line([-W*.32,roofY+.70,front-.1],[-W*.32,2.95,front-.1],.026,iron)

 // Rear mosque compound: source geometry extends south beyond the visible
 // commercial frontage. Only its silhouette, roof color relationships and
 // round rear feature are visible in satellite imagery (no street imagery in
 // side lanes). Rear external openings and detailing remain interpretive.
 const c=Math.cos(yaw),sn=Math.sin(yaw),ground=grade(...center)
 const local=([x,z])=>[c*(x-center[0])-sn*(z-center[1]),sn*(x-center[0])+c*(z-center[1])]
 const wr=(ring)=>ring.map(local)
 const centroid=ring=>ring.reduce((a,q)=>[a[0]+q[0]/ring.length,a[1]+q[1]/ring.length],[0,0])
 const inwardRing=(ring,f)=>{const p=centroid(ring);return ring.map(q=>[p[0]+(q[0]-p[0])*f,p[1]+(q[1]-p[1])*f])}
 function prism(ring,y,h,col){
  if(h<=0)return
  const pp=wr(ring),shape=new T.Shape(pp.map(([x,z])=>new T.Vector2(x,-z)))
  const raw=new T.ExtrudeGeometry(shape,{depth:h,bevelEnabled:false,curveSegments:1})
  raw.rotateX(-Math.PI/2);raw.translate(0,y,0)
  const g=mergeVertices(raw);raw.dispose();add(g,col)
 }
 function edgeObj(a,b,along,y,width,h,depth,col,offset=0){
  const A=local(a),B=local(b),dx=B[0]-A[0],dz=B[1]-A[1],len=Math.hypot(dx,dz)
  if(len<.01)return
  const t=along/len,xx=A[0]+dx*t,zz=A[1]+dz*t,nx=dz/len,nz=-dx/len
  const g=new T.BoxGeometry(width,h,depth)
  g.rotateY(Math.atan2(-dz,dx));g.translate(xx+nx*offset,y,zz+nz*offset);add(g,col)
 }
 function shell(section){
  const ring=section.ring,ctr=centroid(ring),base=grade(...ctr)-ground
  const h=section.heightEstimateM,roofColor=section.kind==='main'||section.kind==='connector'?0xc6c4b1:section.kind==='east'?0x62645d:section.kind==='west'?0x77746b:0xb4aa91
  // Deep main prayer hall and side buildings all retain their source ring.
  // Basement skirt covers the slope; wall height uses source estimate.
  prism(ring,base-.27,.52,wallShade)
  prism(inwardRing(ring,.985),base+.22,h-.39,cream)
  prism(ring,base+h-.17,.18,ivory)
  prism(inwardRing(ring,.97),base+h+.02,.085,roofColor)
  for(let i=0;i<ring.length;i++){
   const a=ring[i],b=ring[(i+1)%ring.length],len=dist(a,b)
   if(len<.7)continue
   // Roof rim and masonry course follow each actual building edge.
   edgeObj(a,b,len/2,base+h+.28,len,.46,.18,cream)
   edgeObj(a,b,len/2,base+h+.54,len+.06,.10,.24,ivory)
   edgeObj(a,b,len/2,base+.43,len,.13,.13,sill)
   edgeObj(a,b,len/2,base+h*.48,len,.12,.11,wallShade)
   if(len>3.8){
    const bays=Math.max(1,Math.floor(len/3.8)),dx=b[0]-a[0],dz=b[1]-a[1]
    // The street-side masonry palette is verified; these simple high-level
    // ventilation openings are conservative generic exterior interpretation.
    for(let k=0;k<bays;k++){
     const along=(k+.5)*len/bays
     edgeObj(a,b,along,base+h*.69,.82,.82,.115,wallShade,.025)
     edgeObj(a,b,along,base+h*.69,.67,.64,.13,dark,.044)
     for(let j=0;j<3;j++)edgeObj(a,b,along,base+h*.69+(j-1)*.17,.66,.028,.148,steel,.05)
     edgeObj(a,b,along,base+h*.69-.47,1.0,.11,.23,ivory,.05)
    }
   }
  }
  if(section.kind==='main'){
   // Distinct pale flat roof with the observed terracotta-looking
   // rectangular raised patch in the middle of the southern half.
   // Small relief roof geometry rather than any traced roof texture.
   const p=centroid(ring),roofPatch=ring.map(q=>[p[0]+(q[0]-p[0])*.58,p[1]+(q[1]-p[1])*.33+3.1])
   prism(roofPatch,base+h+.11,.16,0xa88a71)
   prism(inwardRing(roofPatch,.93),base+h+.28,.12,0xc3a38b)
   const f=roofFrame(ring),lc=local(f.center),rotate=f.yaw-yaw
   for(const j of [-1,1]) {
    const g=new T.BoxGeometry(.14,.34,Math.max(4,f.d*.54))
    g.rotateY(rotate);g.translate(lc[0]+j*1.8,base+h+.28,lc[1]+2.1);add(g,wallShade)
   }
  }
 }
 // Main source roof + west side source candidates + cautiously bounded
 // east and southern gallery shells. The front entrance joins the rear at
 // the open dataset gap; no detached fantasy building has been added.
 for(const section of jamiaRearSections)if(section.kind!=='dome')shell(section)
 const domeSection=jamiaRearSections.find(s=>s.kind==='dome')
 const dRing=domeSection.ring,dCtr=centroid(dRing),dl=local(dCtr),db=grade(...dCtr)-ground
 const drumY=db+4.85
 // Square rear vestibule capped by the pale rounded dome apparent from above.
 // Its exact architectural elevation/entrance orientation is not visible.
 prism(dRing,db-.20,.40,sill)
 prism(inwardRing(dRing,.975),db+.19,4.17,cream)
 prism(dRing,db+4.35,.20,ivory)
 prism(inwardRing(dRing,.94),db+4.56,.19,greenDeep)
 cyl(dl[0],drumY+.23,dl[1],1.88,2.11,.46,ivory,20)
 cyl(dl[0],drumY+.52,dl[1],2.10,2.10,.13,wallShade,20)
 const domeProfile=[
  [2.03,0],[2.20,.30],[2.22,.63],[2.13,1.02],[1.93,1.40],
  [1.63,1.75],[1.25,2.05],[.83,2.26],[.40,2.42],[.13,2.52],[0,2.55]]
 const domeGeo=new T.LatheGeometry(domeProfile.map(([r,h])=>new T.Vector2(r,h)),32)
 domeGeo.translate(dl[0],drumY+.61,dl[1]);add(domeGeo,ivory)
 for(let k=0;k<12;k++){
  const a=k*Math.PI/6
  line([dl[0]+Math.cos(a)*2.19,drumY+.92,dl[1]+Math.sin(a)*2.19],
   [dl[0]+Math.cos(a)*1.92,drumY+2.02,dl[1]+Math.sin(a)*1.92],.022,white,5)
 }
 cyl(dl[0],drumY+3.23,dl[1],.12,.25,.19,gold,10)
 cyl(dl[0],drumY+3.44,dl[1],.027,.055,.26,gold,8)
 // Interpretive rear portal with recessed arch-shaped green panel and
 // black gate, set within the actual candidate square, not on the lane.
 const rearA=dRing.reduce((best,q)=>q[1]>best[1]?q:best),rearB=dRing.filter(q=>q!==rearA).reduce((best,q)=>q[1]>best[1]?q:best)
 const [A,B]=[local(rearA),local(rearB)],mx=(A[0]+B[0])/2,mz=(A[1]+B[1])/2,angle=Math.atan2(-(B[1]-A[1]),B[0]-A[0])
 const toward=[mx-dl[0],mz-dl[1]],sl=Math.hypot(...toward),nx=toward[0]/sl,nz=toward[1]/sl
 // Use a true pointed arch silhouette over a contrasting cream stone trim.
 function portalShape(w,h){const q=new T.Shape();q.moveTo(-w/2,0);q.lineTo(w/2,0);q.lineTo(w/2,h*.56);q.quadraticCurveTo(w*.5,h*.83,0,h);q.quadraticCurveTo(-w*.5,h*.83,-w/2,h*.56);q.closePath();return q}
 function portal(w,h,dy,offset,col){
  const g=new T.ShapeGeometry(portalShape(w,h),22)
  // Ensure front of shape faces the outward rear direction.
  let yRot=angle
  if(Math.sin(yRot)*nx+Math.cos(yRot)*nz<0)yRot+=Math.PI
  g.rotateY(yRot);g.translate(mx+nx*offset,db+dy,mz+nz*offset);add(g,col)
 }
 portal(2.92,3.51,.25,.045,greenDeep)
 portal(2.55,3.26,.28,.055,ivory)
 portal(2.15,2.99,.30,.065,dark)
 const tx=(B[0]-A[0])/Math.hypot(B[0]-A[0],B[1]-A[1]),tz=(B[1]-A[1])/Math.hypot(B[0]-A[0],B[1]-A[1])
 for(let k=0;k<13;k++){
  const u=-.96+k*.16,xx=mx+tx*u+nx*.074,zz=mz+tz*u+nz*.074
  const hh=1.76+(1-Math.abs(u)/1.0)*.75
  line([xx,db+.31,zz],[xx,db+.31+hh,zz],.023,iron,5)
 }
 line([mx-tx,db+1.5,mz-tz],[mx+tx,db+1.5,mz+tz],.025,gold)
 for(const j of [-1,1]){
  const x=mx+tx*j*1.75,z=mz+tz*j*1.75
  cyl(x,db+1.85,z,.13,.17,2.85,greenLight,8)
  cyl(x,db+3.32,z,.24,.14,.19,greenDeep,8)
  cyl(x,db+.33,z,.25,.25,.18,wallShade,8)
 }
 // All opaque geometry uses one shared vertex-colour material. This keeps
 // detailed signs, weathering, side wings and rear dome in one draw call.
 const merged=[]
 for(const [color,geos] of batches){
  const g=mergeGeometries(geos)
  if(!g)throw Error('Jamia frontage material merge failed')
  const col=new T.Color(color),array=new Float32Array(g.attributes.position.count*3)
  for(let i=0;i<array.length;i+=3){array[i]=col.r;array[i+1]=col.g;array[i+2]=col.b}
  g.setAttribute('color',new T.BufferAttribute(array,3));merged.push(g)
  geos.forEach(p=>p.dispose())
 }
 const geometry=mergeGeometries(merged)
 if(!geometry)throw Error('Jamia compound geometry merge failed')
 merged.forEach(g=>g.dispose())
 const mesh=new T.Mesh(geometry,new T.MeshStandardMaterial({vertexColors:true,roughness:.91,metalness:0}))
 mesh.castShadow=mesh.receiveShadow=true;group.add(mesh)
 group.userData.sourceId=layout.buildingId||jamiaId
 group.userData.referenceStatus='visually corroborated frontage and rear dome silhouette; source roof associations and rear elevations provisional'
 group.userData.rearSections=jamiaRearSections
 scene.add(group)
 return group
}
